import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import { terrainFor, KELP_LABYRINTH } from '../../backend/src/sim/maps/index.ts';
import { FREE_WATER_SLICE } from '../../backend/src/sim/maps/freeWaterSlice.ts';
import {
  decorationMatrix,
  decorationPose,
  freeWaterPlacements,
} from '../src/game/freeWaterDecoration.ts';
import {
  ENVIRONMENT_PROPS,
  placeProps,
  propSpec,
  type PropPlacement,
} from '../src/game/environment.ts';
import { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import { buildTemplate } from '../src/game/environmentModels.ts';
import {
  DEPTH_VISUAL_M_PER_M,
  depthToWorldY,
  rockTopDepthM,
  seabedDepthAtM,
} from '../src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../src/game/seabed.ts';
import { CONN_FOV_DEG } from '../src/game/readability.ts';
import { CONSOLE_HEIGHT, TOP_BAR_HEIGHT } from '../src/game/uiScale.ts';
import {
  Biome,
  DEPTH_BANDS,
  DepthBand,
  depthBandFor,
  Faction,
  FaunaSpecies,
  FREE_WATER_HIGH_LIFE,
  FREE_WATER_HIGH_VENTS,
  HIGH_GRAPHICS,
  LID,
  ResolutionTier,
  UnitKind,
} from '@echoes/shared';
import { Match } from '../../backend/src/sim/match.ts';
import { spawnFauna, spawnUnit } from '../../backend/src/sim/world.ts';

// A plant's plan outline where the layer draws it: half its length on the
// template's own x and half its width on its z, off the GLB normalised to its
// footprint as the layer builds it, turned by the placement's yaw about +y.
const outlineOf = async (slug: string) => {
  const bytes = readFileSync(
    new URL(`../../../docs/concept-art/models/${slug}.glb`, import.meta.url)
  );
  const parsed = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    ''
  );
  const spec = propSpec(slug)!;
  const box = new Box3();
  for (const { geometry } of buildTemplate(parsed.scene, spec.footprintM, spec.swayM, 'free-water')
    .parts) {
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox!);
  }
  const a = Math.max(-box.min.x, box.max.x);
  const b = Math.max(-box.min.z, box.max.z);
  // The plan point a share of the way out along the outline's length and width.
  const at = (p: PropPlacement, u: number, v: number) => {
    const turned = new Vector3(u * a, 0, v * b).applyMatrix4(new Matrix4().makeRotationY(p.yawRad));
    return [p.xM + turned.x, p.yM + turned.z] as const;
  };
  return {
    at,
    corners: (p: PropPlacement) => [at(p, 1, 1), at(p, 1, -1), at(p, -1, -1), at(p, -1, 1)],
  };
};

// Two convex outlines overlap unless an edge normal of one separates them.
const outlinesOverlap = (
  p: readonly (readonly [number, number])[],
  q: readonly (readonly [number, number])[]
) => {
  for (const shape of [p, q]) {
    for (let k = 0; k < shape.length; k++) {
      const [ax, ay] = shape[k]!;
      const [bx, by] = shape[(k + 1) % shape.length]!;
      const normal = [by - ay, ax - bx] as const;
      const span = (s: typeof p) => s.map(([x, y]) => x * normal[0] + y * normal[1]);
      if (Math.max(...span(p)) <= Math.min(...span(q))) return false;
      if (Math.max(...span(q)) <= Math.min(...span(p))) return false;
    }
  }
  return true;
};

// §5, No rows: how far the middle plant of a triple stands from the line
// through the outer two, when it lies between them, at least a fifth of the
// way in from each, and within 260 m of both; otherwise null.
const offRow = (a: PropPlacement, b: PropPlacement, c: PropPlacement): number | null => {
  if (Math.hypot(b.xM - a.xM, b.yM - a.yM) > 260 || Math.hypot(b.xM - c.xM, b.yM - c.yM) > 260) {
    return null;
  }
  const acx = c.xM - a.xM;
  const acy = c.yM - a.yM;
  const ac2 = acx * acx + acy * acy;
  const t = ((b.xM - a.xM) * acx + (b.yM - a.yM) * acy) / ac2;
  if (t < 0.2 || t > 0.8) return null;
  return Math.abs(acx * (b.yM - a.yM) - acy * (b.xM - a.xM)) / Math.sqrt(ac2);
};

// How far a swimmer reaches above and below its own axis, rendered metres: a
// body of Block 4's height and its footprint across, rolled by §5's bank about
// an axis `axisM` over its origin. Exact above the ray's axis, whose high
// wingtip is its highest and outermost point at once; below it, and for any
// other body, a bound.
const BLOCK_4_HEIGHT_M: Record<string, number> = {
  'env-rim-crab': 0.6,
  'env-shoal-fry': 0.15,
  'env-outer-fish': 1.69,
  'env-deep-fish': 0.84,
  'env-rim-ray': 4.05,
  'env-drift-jelly': 4.11,
  'env-rim-manta': 2.04,
  'env-comb-jelly': 5.0,
};
const bankedReach = (p: PropPlacement) => {
  const m = p.motion!;
  const bank = ((m.bankDeg ?? 0) * Math.PI) / 180;
  const half = propSpec(p.slug)!.footprintM / 2;
  return {
    above: (BLOCK_4_HEIGHT_M[p.slug]! - m.axisM) * Math.cos(bank) + half * Math.sin(bank),
    below: m.axisM * Math.cos(bank) + half * Math.sin(bank),
  };
};

// The share of the tread's 1,750 m an east-west line meets in outlines.
const lineCover = (y: number, outlines: readonly (readonly (readonly [number, number])[])[]) => {
  const spans: [number, number][] = [];
  for (const shape of outlines) {
    const xs: number[] = [];
    for (let k = 0; k < shape.length; k++) {
      const [ax, ay] = shape[k]!;
      const [bx, by] = shape[(k + 1) % shape.length]!;
      if ((ay - y) * (by - y) <= 0 && ay !== by) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    if (xs.length >= 2) spans.push([Math.min(...xs), Math.max(...xs)]);
  }
  spans.sort((u, v) => u[0] - v[0]);
  let total = 0;
  let open: [number, number] | null = null;
  for (const [a, b] of spans) {
    if (open === null || a > open[1]) {
      if (open !== null) total += open[1] - open[0];
      open = [a, b];
    } else open[1] = Math.max(open[1], b);
  }
  if (open !== null) total += open[1] - open[0];
  return total / 1750;
};

describe('authored public decoration', () => {
  const ground = () => terrainFor(FREE_WATER_SLICE).serialize();
  it('places every commissioned instance without scatter, scale jitter or truncation', async () => {
    const placements = freeWaterPlacements(ground());
    const counts: Record<string, number> = {};
    const plants = placements.filter((p) => p.motion === undefined);
    const outline = {
      'env-kelp-stand': await outlineOf('env-kelp-stand'),
      'env-kelp-cluster': await outlineOf('env-kelp-cluster'),
    } as Record<string, Awaited<ReturnType<typeof outlineOf>>>;
    for (const p of placements) {
      counts[p.slug] = (counts[p.slug] ?? 0) + 1;
      assert.equal(p.scale, 1);
      if (p.motion === undefined) {
        // §5: a plant turns at most 45 degrees from the current, its +x.
        assert.ok(Math.abs(p.yawRad) <= Math.PI / 4 + 1e-9, `${p.slug} turned ${p.yawRad}`);
        // §3: outlines, not origins, stay out of the clearing, swaying tips
        // included. The shader carries a tip up to 1.35 swayM along the
        // plant's own x and 0.4 swayM across it (environmentModels.ts), so the
        // reach north or south turns with the plant's heading.
        const ys = outline[p.slug]!.corners(p).map(([, y]) => y);
        const { swayM } = propSpec(p.slug)!;
        const reach =
          swayM * (1.35 * Math.abs(Math.sin(p.yawRad)) + 0.4 * Math.abs(Math.cos(p.yawRad)));
        assert.ok(
          Math.max(...ys) + reach <= 1000 || Math.min(...ys) - reach >= 1250,
          `${p.slug} at ${p.xM},${p.yM}: clearing stays clear`
        );
      }
    }
    // §5: no two plant outlines overlap.
    for (const a of plants) {
      for (const b of plants) {
        if (a === b) continue;
        assert.ok(
          !outlinesOverlap(outline[a.slug]!.corners(a), outline[b.slug]!.corners(b)),
          `${a.slug} at ${a.xM},${a.yM} overlaps ${b.slug} at ${b.xM},${b.yM}`
        );
      }
    }
    // §5: a stand's whole outline lies where every surrounding cell centre is
    // the garden's 400 m tread, so the view's interpolation never puts a ramp
    // under it; and the rendered floor, eroded, stays within a stand's height
    // of its root across that outline, sampled every eighth of its length and
    // every quarter of its width.
    const terrain = ground();
    const seed = seabedSeed(terrain);
    const rockTop = rockTopDepthM(terrain);
    const stands = plants.filter((p) => p.slug === 'env-kelp-stand');
    const standOutline = outline['env-kelp-stand']!;
    for (const p of stands) {
      for (const [x, y] of standOutline.corners(p)) {
        for (const col of [Math.floor(x / 250 - 0.5), Math.ceil(x / 250 - 0.5)]) {
          for (const row of [Math.floor(y / 250 - 0.5), Math.ceil(y / 250 - 0.5)]) {
            const i = row * terrain.cols + col;
            assert.equal(terrain.floor[i], 400, `${p.xM},${p.yM} reaches a ramp`);
            assert.equal(terrain.biomes[i], Biome.KelpForest);
          }
        }
      }
      const root = seabedDepthAtM(terrain, seed, rockTop, p.xM, p.yM, true);
      for (let u = -4; u <= 4; u++) {
        for (let v = -2; v <= 2; v++) {
          const [x, y] = standOutline.at(p, u / 4, v / 2);
          const floor = seabedDepthAtM(terrain, seed, rockTop, x, y, true);
          assert.ok(
            Math.abs(floor - root) <= 40,
            `${p.xM},${p.yM}: floor ${floor} from root ${root}`
          );
        }
      }
    }
    // §5: 46 stands on the north flank's tread and 10 on the south flank's,
    // the owner's split.
    assert.equal(stands.filter((p) => p.yM < 1000).length, 46);
    assert.equal(stands.filter((p) => p.yM > 1250).length, 10);
    // §5: the clusters' fringe, where a turned cluster's 9.9 m reach stays on
    // the garden's cells and north of every stand.
    for (const p of plants.filter((q) => q.slug === 'env-kelp-cluster')) {
      assert.ok(p.xM >= 1011 && p.xM <= 2989 && p.yM >= 511 && p.yM <= 614, `${p.xM},${p.yM}`);
    }
    assert.deepEqual(counts, {
      'env-kelp-stand': 56,
      'env-kelp-cluster': 16,
      'env-rim-crab': 32,
      'env-shoal-fry': 144,
      'env-outer-fish': 16,
      'env-deep-fish': 26,
      'env-rim-ray': 1,
    });
    assert.ok(placements.reduce((n, p) => n + propSpec(p.slug)!.triBudget, 0) <= 600000);
    const control = terrainFor(KELP_LABYRINTH).serialize();
    assert.deepEqual(
      placeProps(control),
      placeProps(
        control,
        ENVIRONMENT_PROPS.filter(
          (p) =>
            ![
              'env-kelp-stand',
              'env-rim-crab',
              'env-shoal-fry',
              'env-outer-fish',
              'env-deep-fish',
              'env-rim-ray',
            ].includes(p.slug)
        )
      )
    );
  });

  it('stands no three plants in a row, opens no lane and breaks the south band', async () => {
    // §5, No rows (#1773). Roots stand on one floor, and the camera maps a
    // plane through a homography, which keeps a line a line: three roots in
    // line in plan are in line in the garden-close and survey frames alike.
    const plants = freeWaterPlacements(ground()).filter((p) => p.motion === undefined);
    for (const slug of ['env-kelp-stand', 'env-kelp-cluster']) {
      const kind = plants.filter((p) => p.slug === slug);
      for (const a of kind) {
        for (const b of kind) {
          for (const c of kind) {
            if (a === b || b === c || a === c) continue;
            const off = offRow(a, b, c);
            assert.ok(
              off === null || off >= 10,
              `${slug} at ${b.xM},${b.yM} stands ${off?.toFixed(1)} m off the line from ` +
                `${a.xM},${a.yM} to ${c.xM},${c.yM}`
            );
          }
        }
      }
    }
    // Every east-west line across the north flank meets stands over a
    // quarter of the tread, sampled every 5 m, so no lane runs between them.
    const outline = await outlineOf('env-kelp-stand');
    const north = plants
      .filter((p) => p.slug === 'env-kelp-stand' && p.yM < 1000)
      .map((p) => outline.corners(p));
    for (let y = 650; y <= 970; y += 5) {
      const share = lineCover(y, north);
      assert.ok(share >= 0.25, `the line y=${y} meets stands over ${(share * 100).toFixed(0)}%`);
    }
    // The south flank, one stand deep, leaves four gaps of 60 m or more
    // between its outlines along its length, so it breaks into clumps.
    const spans = plants
      .filter((p) => p.slug === 'env-kelp-stand' && p.yM > 1250)
      .map((p) => {
        const xs = outline.corners(p).map(([x]) => x);
        return [Math.min(...xs), Math.max(...xs)] as const;
      })
      .sort((u, v) => u[0] - v[0]);
    const gaps: number[] = [];
    for (let k = 1, end = spans[0]![1]; k < spans.length; k++) {
      if (spans[k]![0] - end >= 60) gaps.push(Math.round(spans[k]![0] - end));
      end = Math.max(end, spans[k]![1]);
    }
    assert.ok(gaps.length >= 4, `the south band opens ${gaps.length} gaps of 60 m: ${gaps}`);
  });

  it('holds whole loops inside their authored patches and places the body axis at depth', () => {
    for (const p of freeWaterPlacements(ground(), false, true)) {
      if (p.motion === undefined) continue;
      const m = p.motion;
      const start = decorationPose(p, 0, () => -88);
      const end = decorationPose(p, m.periodS * 1000, () => -88);
      assert.deepEqual(end, start);
      for (let step = 0; step < 100; step++) {
        const pose = decorationPose(p, m.periodS * 10 * step, () => -88);
        // A body the eddy over the bowl carries keeps and wanders as far outside
        // its loop's line as its own numbers say (#1859; farBloom.test.ts).
        const reach =
          m.eddy === undefined
            ? 0
            : Math.abs(m.eddy.acrossM) * (1 + m.eddy.spread) + m.eddy.wanderM;
        assert.ok(Math.hypot(pose.x - p.xM, pose.z - p.yM) <= m.radiusM + reach + 1e-8);
        if (m.depthM !== null) {
          const bodyDepth = -(pose.y + m.axisM) / DEPTH_VISUAL_M_PER_M;
          assert.ok(Math.abs(bodyDepth - m.depthM) <= m.depthSwingM + 1e-8);
        } else assert.equal(pose.y, -88);
      }
    }
  });

  // The drawn floor, eroded as the study draws it, in world units.
  const drawnGround = (terrain: ReturnType<typeof ground>) => {
    const seed = seabedSeed(terrain);
    const rockTop = rockTopDepthM(terrain);
    return (x: number, y: number) =>
      -seabedDepthAtM(terrain, seed, rockTop, x, y, true) * DEPTH_VISUAL_M_PER_M;
  };

  it('keeps every swimmer above the drawn floor all loop long', () => {
    // §5 checks paths against public ground. The slot guard reads the literal
    // cell floors, and the drawn floor blends between cell centres, so a patch
    // beside a ramp, as the deep fish along the pocket's north edge stand, is
    // held here against the floor the view draws, nose and tail included. A
    // banked body's low wing reaches under its level origin (`bankedReach`).
    const terrain = ground();
    const groundY = drawnGround(terrain);
    for (const p of freeWaterPlacements(terrain, false, true)) {
      if (p.motion === undefined || p.motion.depthM === null) continue;
      const half = propSpec(p.slug)!.footprintM / 2;
      const { below } = bankedReach(p);
      for (let step = 0; step < 48; step++) {
        const pose = decorationPose(p, (p.motion.periodS * 1000 * step) / 48, groundY);
        for (const [dx, dz] of [
          [0, 0],
          [half, 0],
          [-half, 0],
          [0, half],
          [0, -half],
        ] as const) {
          assert.ok(
            pose.y + p.motion.axisM - below > groundY(pose.x + dx, pose.z + dz),
            `${p.slug} of ${p.xM},${p.yM} meets the floor`
          );
        }
      }
    }
  });

  it('banks the ray into its turn about its own axis, from its authored start', () => {
    // §5: the ray circles clockwise seen from above, stands at (765, 2,158) when
    // the match starts, and rolls 30 degrees into its turn, starboard wing low,
    // about its body axis, so the axis keeps the path and depth a level body has.
    const ray = freeWaterPlacements(ground()).find((p) => p.slug === 'env-rim-ray')!;
    const m = ray.motion!;
    assert.equal(m.bankDeg, 30);
    const start = decorationPose(ray, 0, () => -88);
    assert.ok(Math.hypot(start.x - 765, start.z - 2158) < 0.5, `starts at ${start.x},${start.z}`);
    const matrix = new Matrix4();
    for (let step = 0; step < 24; step++) {
      const ms = (m.periodS * 1000 * step) / 24;
      const pose = decorationPose(ray, ms, () => -88);
      decorationMatrix(pose, m.axisM, 1, matrix);
      const axis = new Vector3(0, m.axisM, 0).applyMatrix4(matrix);
      assert.ok(axis.distanceTo(new Vector3(pose.x, pose.y + m.axisM, pose.z)) < 1e-9);
      const back = new Vector3(0, 1, 0).transformDirection(matrix);
      const toCentre = new Vector3(ray.xM - pose.x, 0, ray.yM - pose.z).normalize();
      assert.ok(Math.abs(back.y - Math.cos(Math.PI / 6)) < 1e-9, 'banked 30 degrees');
      assert.ok(Math.abs(back.dot(toCentre) - 0.5) < 1e-9, 'its back turned into the turn');
      const later = decorationPose(ray, ms + 1000, () => -88);
      const heading = new Vector3(later.x - pose.x, 0, later.z - pose.z).normalize();
      const nose = new Vector3(1, 0, 0).transformDirection(matrix);
      assert.ok(nose.dot(heading) > 0.999, 'nose along its path');
      assert.ok(new Vector3().crossVectors(heading, toCentre).y < 0, 'clockwise from above');
    }
  });

  it("shows the opening's eye the ray's back through the match's first minute", () => {
    // §5, Life in the frames: level, the ray showed §9's opening eye about a
    // third of its plan down a 21 degree sightline. Banked, and started on the
    // far side of its loop from that eye, it shows 0.63 to 0.75 of its plan
    // through the first minute, where reduced motion also holds it.
    const ray = freeWaterPlacements(ground()).find((p) => p.slug === 'env-rim-ray')!;
    const m = ray.motion!;
    const yaw = (-34 * Math.PI) / 180;
    const pitch = (15 * Math.PI) / 180;
    const eye = new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch)
    )
      .multiplyScalar(1200)
      .add(new Vector3(709, -300 * DEPTH_VISUAL_M_PER_M, 1710));
    const matrix = new Matrix4();
    // The share of its plan the eye sees: its back's normal on the line to the eye.
    const shown = (ms: number, bankDeg: number) => {
      const pose = decorationPose({ ...ray, motion: { ...m, bankDeg } }, ms, () => -88);
      decorationMatrix(pose, m.axisM, 1, matrix);
      const axis = new Vector3(0, m.axisM, 0).applyMatrix4(matrix);
      return new Vector3(0, 1, 0).transformDirection(matrix).dot(eye.clone().sub(axis).normalize());
    };
    for (let s = 0; s <= 60; s += 5) {
      const banked = shown(s * 1000, m.bankDeg!);
      assert.ok(banked >= 0.62 && banked <= 0.76, `${s} s in, it shows ${banked} of its plan`);
      assert.ok(shown(s * 1000, 0) < 0.4, `${s} s in, level, the same path shows a third`);
    }
  });

  it('stands the life §5 adds for the opening, garden close and the low pose in those frames all loop long', () => {
    // §5, Life in the frames: §9's poses through the conn camera's field at
    // 1,440 × 900, the eye where the orbit puts it, a body counted only between
    // the strip's foot and the console's top edge, at 100% UI scale, and only
    // where no drawn ground or rock stands between it and the eye. Both edges are
    // read off the HUD's own geometry: written here as numbers they outlived two
    // moves of it (#2182, #2365).
    const waterTop = TOP_BAR_HEIGHT;
    const waterFoot = 900 - CONSOLE_HEIGHT;
    const terrain = ground();
    const groundY = drawnGround(terrain);
    const focal = 450 / Math.tan((CONN_FOV_DEG / 2) * (Math.PI / 180));
    const pose = (
      x: number,
      z: number,
      dolly: number,
      yawDeg: number,
      pitchDeg: number,
      focusDepthM: number
    ) => {
      const yaw = (yawDeg * Math.PI) / 180;
      const pitch = (pitchDeg * Math.PI) / 180;
      const focus = new Vector3(x, -focusDepthM * DEPTH_VISUAL_M_PER_M, z);
      const eye = new Vector3(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch)
      )
        .multiplyScalar(dolly)
        .add(focus);
      const forward = focus.clone().sub(eye).normalize();
      const right = forward
        .clone()
        .cross(new Vector3(0, 1, 0))
        .normalize();
      const up = right.clone().cross(forward);
      // The body's distance from the eye if the frame shows it, else null.
      return (at: { x: number; y: number; z: number }): number | null => {
        const d = new Vector3(at.x, at.y, at.z).sub(eye);
        const ahead = d.dot(forward);
        if (ahead <= 1) return null;
        const sx = 720 + (d.dot(right) / ahead) * focal;
        const sy = 450 - (d.dot(up) / ahead) * focal;
        if (sx < 0 || sx >= 1440 || sy < waterTop || sy >= waterFoot) return null;
        for (let i = 1; i < 100; i++) {
          const q = eye.clone().addScaledVector(d, i / 100);
          if (q.y < groundY(q.x, q.z) && d.length() * (1 - i / 100) > 3) return null;
        }
        return d.length();
      };
    };
    const gardenClose = pose(1875, 1125, 250, 90, 12, 275);
    const low = pose(2000, 2000, 1600, 0, 12, 850);
    const opening = pose(709, 1710, 1200, -34, 15, 300);
    const placements = freeWaterPlacements(terrain);
    // Each patch §5 adds, the frame it is for, and the farthest §5 places it from
    // that frame's eye: 65 to 140 m, 185 to 385 m, 220 to 395 m, about 2 km, and
    // the ray's 810 to 930 m.
    const rows = [
      [
        'env-shoal-fry',
        [
          [2035, 1120],
          [2010, 1160],
        ],
        gardenClose,
        140,
      ],
      [
        'env-outer-fish',
        [
          [1900, 1150],
          [1780, 1080],
        ],
        gardenClose,
        385,
      ],
      [
        'env-rim-crab',
        [
          [1900, 1060],
          [1880, 1165],
          [1800, 1110],
          [1760, 1200],
        ],
        gardenClose,
        395,
      ],
      [
        'env-deep-fish',
        [
          [1950, 1640],
          [2150, 1630],
          [2350, 1650],
        ],
        low,
        2100,
      ],
      ['env-rim-ray', [[735, 2210]], opening, 930],
    ] as const;
    for (const [slug, centres, frame, reachM] of rows) {
      const bodies = placements.filter(
        (p) => p.slug === slug && centres.some(([x, y]) => p.xM === x && p.yM === y)
      );
      assert.ok(bodies.length >= centres.length, `${slug}: every patch §5 lists stands`);
      for (const p of bodies) {
        for (let step = 0; step < 48; step++) {
          const at = decorationPose(p, (p.motion!.periodS * 1000 * step) / 48, groundY);
          const distance = frame(at);
          assert.ok(distance !== null, `${slug} of ${p.xM},${p.yM} leaves its frame`);
          assert.ok(distance <= reachM, `${slug} of ${p.xM},${p.yM} at ${distance} m`);
        }
      }
    }
  });

  it("holds every patch inside §5's plan radius and depth band, the whole body included", () => {
    // §5's placement table, row by row: how far from its centre a body may
    // stand and the depths it may span. A school's fish hold station off its
    // loop, so a path's own radius no longer says the row's bound holds. The
    // body's extent comes from Block 4's heights and §5's body axes and banks.
    const at = (x: number, y: number) => (p: { xM: number; yM: number }) =>
      p.xM === x && p.yM === y;
    const rows: {
      slug: string;
      of: (p: { xM: number; yM: number }) => boolean;
      radiusM: number;
      band: readonly [number, number] | null;
    }[] = [
      { slug: 'env-rim-crab', of: () => true, radiusM: 25, band: null },
      { slug: 'env-shoal-fry', of: (p) => p.yM === 875, radiusM: 25, band: [250, 300] },
      { slug: 'env-shoal-fry', of: at(2035, 1120), radiusM: 25, band: [105, 160] },
      { slug: 'env-shoal-fry', of: at(2010, 1160), radiusM: 25, band: [120, 170] },
      {
        slug: 'env-outer-fish',
        of: (p) => p.yM === 1750 || p.yM === 2500,
        radiusM: 40,
        band: [700, 1000],
      },
      {
        slug: 'env-outer-fish',
        of: (p) => at(1900, 1150)(p) || at(1780, 1080)(p),
        radiusM: 45,
        band: [200, 300],
      },
      { slug: 'env-deep-fish', of: () => true, radiusM: 25, band: [1900, 2100] },
      { slug: 'env-rim-ray', of: () => true, radiusM: 70, band: [200, 300] },
    ];
    for (const p of freeWaterPlacements(ground())) {
      if (p.motion === undefined) continue;
      const matching = rows.filter((row) => row.slug === p.slug && row.of(p));
      assert.equal(matching.length, 1, `${p.slug} of ${p.xM},${p.yM} has one §5 row`);
      const row = matching[0]!;
      const m = p.motion;
      assert.ok(m.radiusM + propSpec(p.slug)!.footprintM / 2 <= row.radiusM, `${p.slug} plan`);
      if (row.band === null || m.depthM === null) continue;
      const { above, below } = bankedReach(p);
      const deepest = m.depthM + m.depthSwingM + below / DEPTH_VISUAL_M_PER_M;
      const shallowest = m.depthM - m.depthSwingM - above / DEPTH_VISUAL_M_PER_M;
      assert.ok(deepest <= row.band[1], `${p.slug} of ${p.xM},${p.yM} reaches ${deepest} m`);
      assert.ok(shallowest >= row.band[0], `${p.slug} of ${p.xM},${p.yM} rises to ${shallowest} m`);
    }
  });

  it('a public delta invalidates only placements whose envelopes touch its cells', () => {
    // §5: a slot need not keep its envelope in its own cell, so a change
    // takes every placement whose registry footprint, swept along any loop,
    // reaches the changed cell, from whichever cell its slot stands in, and
    // nothing whose footprint's bounding square stays clear of it.
    const terrain = ground();
    const before = freeWaterPlacements(terrain, true);
    const [row, col] = [3, 6];
    terrain.ceiling[row * 16 + col] = 3000;
    const after = freeWaterPlacements(terrain, true);
    assert.equal(before.length, after.length);
    let removed = 0;
    let fromNeighbours = 0;
    after.forEach((p, i) => {
      const reach = (p.motion?.radiusM ?? 0) + propSpec(p.slug)!.footprintM / 2;
      const dx = Math.max(col * 250 - p.xM, 0, p.xM - (col + 1) * 250);
      const dy = Math.max(row * 250 - p.yM, 0, p.yM - (row + 1) * 250);
      const discReaches = Math.hypot(dx, dy) < reach;
      const squareReaches = dx <= reach && dy <= reach;
      if (p.disabled === true) {
        removed++;
        if (p.cellIndex !== row * 16 + col) fromNeighbours++;
        assert.ok(squareReaches, `${p.slug} at ${p.xM},${p.yM} lies clear of the change`);
      } else {
        assert.ok(!discReaches, `${p.slug} at ${p.xM},${p.yM} reaches the change`);
        assert.deepEqual(p, before[i]);
      }
    });
    assert.ok(removed > 0);
    assert.ok(fromNeighbours > 0, 'a slot in a neighbouring cell whose footprint reaches it goes');
  });

  it('is byte-identical with hidden opposition and a server-only Hollow', () => {
    const baseline = new Match(FREE_WATER_SLICE, { fauna: false, seed: 1713 });
    const variant = new Match(FREE_WATER_SLICE, { fauna: false, seed: 1713 });
    try {
      baseline.addPlayer(0, Faction.Pelagia);
      variant.addPlayer(0, Faction.Pelagia);
      variant.addPlayer(1, Faction.Directorate);
      spawnUnit(variant.world, {
        kind: UnitKind.LightScout,
        slot: 1,
        faction: Faction.Directorate,
        x: 2375,
        y: 2375,
        depth: 2000,
      });
      spawnFauna(variant.world, { species: FaunaSpecies.Hollow, x: 2375, y: 2125, depth: 2000 });
      for (let i = 0; i < 120; i++) {
        baseline.update(1000 / 60);
        const snapshots = variant.update(1000 / 60);
        if (snapshots !== null) {
          assert.equal(snapshots.get(0)!.units.length, 3);
          for (const contact of snapshots.get(0)!.contacts) {
            assert.ok(contact.tier < ResolutionTier.Classification);
            assert.equal(contact.fauna, undefined);
            assert.equal(contact.kind, undefined);
          }
          assert.equal(snapshots.get(1)!.units.length, 1, 'only the deep observer is seated');
        }
      }
      const read = (match: Match) =>
        freeWaterPlacements(match.world.terrain.serialize()).map((p) => ({
          ...p,
          pose: decorationPose(p, 2000, () => -88),
        }));
      assert.equal(JSON.stringify(read(baseline)), JSON.stringify(read(variant)));
    } finally {
      baseline.dispose();
      variant.dispose();
    }
  });

  it('stands High’s own life after Low’s list, and moves none of it (#1837)', () => {
    // §5, "High's own life": behind the Graphics quality setting the fixture
    // stands more, and Low's slots keep their order and their indices, so the
    // frame Low draws does not move.
    const terrain = ground();
    const low = freeWaterPlacements(terrain, true);
    const high = freeWaterPlacements(terrain, true, true);
    assert.deepEqual(high.slice(0, low.length), low);
    const own = high.slice(low.length);
    const { FRY_STREAM, OUTER_STREAM, BACKLIT_STREAM } = FREE_WATER_HIGH_LIFE;
    // A stream's slug, its row's name in §5, and its numbers.
    const streams = [
      ['env-shoal-fry', 'Rim fry', FRY_STREAM],
      ['env-outer-fish', 'Rim outer fish', OUTER_STREAM],
      ['env-outer-fish', 'Backlit outer fish', BACKLIT_STREAM],
    ] as const;
    const counts: Record<string, number> = {};
    for (const p of own) counts[p.slug] = (counts[p.slug] ?? 0) + 1;
    assert.deepEqual(counts, {
      'env-shoal-fry': FRY_STREAM.SCHOOLS * FRY_STREAM.COUNT,
      'env-outer-fish':
        OUTER_STREAM.SCHOOLS * OUTER_STREAM.COUNT + BACKLIT_STREAM.SCHOOLS * BACKLIT_STREAM.COUNT,
      // The five by the fleet, and the far bloom's river (#1859; farBloom.test.ts).
      'env-drift-jelly':
        FREE_WATER_HIGH_LIFE.JELLIES.SLOTS.length + FREE_WATER_HIGH_LIFE.BLOOM.COUNT,
      'env-vent-chimney': FREE_WATER_HIGH_VENTS.CHIMNEYS.length,
      'env-vent-basalt': FREE_WATER_HIGH_VENTS.BASALT.length,
      'env-rim-manta': 1,
      // The deep bodies, under the Shelf's line (#1858).
      'env-comb-jelly': FREE_WATER_HIGH_LIFE.COMBS.SLOTS.length,
    });
    // Slots, not scatter: none is refused by the public ground it stands
    // over, none is scaled, and a second call draws the same list.
    for (const p of own) {
      assert.notEqual(p.disabled, true, `${p.slug} of ${p.xM},${p.yM} is refused`);
      assert.equal(p.scale, 1);
    }
    assert.deepEqual(freeWaterPlacements(terrain, true, true), high);

    for (const [slug, name, stream] of streams) {
      const [x, y] = stream.at;
      // Two streams are outer fish: a stream's are the ones on its own loop.
      const fish = own.filter((p) => p.slug === slug && p.xM === x && p.yM === y);
      assert.equal(fish.length, stream.SCHOOLS * stream.COUNT, name);
      // A stream is schools evenly round one loop: every fish keeps within
      // its school's station of a point `SCHOOLS` of which divide the lap.
      const lap = (Math.PI * 2) / stream.SCHOOLS;
      const reach = stream.STATION.alongM / stream.MOTION.radiusM;
      // Its first school stands at the authored phase when the match starts,
      // which is where reduced motion holds it.
      const first = (stream.startDeg * Math.PI) / 180;
      assert.ok(Math.abs(fish[0]!.motion!.phase - first) <= reach + 1e-9);
      for (const p of fish) {
        assert.deepEqual([p.xM, p.yM], [x, y]);
        const m = p.motion!;
        assert.ok(Math.abs(m.radiusM - stream.MOTION.radiusM) <= stream.STATION.acrossM);
        assert.ok(Math.abs(m.depthM! - stream.MOTION.depthM) <= stream.STATION.depthM);
        assert.equal(m.periodS, stream.MOTION.periodS);
        const turn = (((m.phase - first) % lap) + lap) % lap;
        assert.ok(
          Math.min(turn, lap - turn) <= reach + 1e-9,
          `${slug}: a fish stands ${turn} rad off every school`
        );
      }
      // Seeded by the school's number, so no two schools are one formation
      // turned a quarter lap.
      const shape = (school: number) =>
        fish
          .slice(school * stream.COUNT, (school + 1) * stream.COUNT)
          .map((p) => p.motion!.radiusM.toFixed(3))
          .join(',');
      assert.notEqual(shape(0), shape(1));
      // Over the outside rim alone, clear of the crater's lip: §3's routes
      // run the rim at 300 m, and no body here is a blocker either way.
      for (const p of fish) {
        for (let step = 0; step < 24; step++) {
          const pose = decorationPose(p, (p.motion!.periodS * 1000 * step) / 24, () => 0);
          const cell =
            Math.floor(pose.z / terrain.cellM) * terrain.cols + Math.floor(pose.x / terrain.cellM);
          assert.equal(terrain.biomes[cell], Biome.CoralRuins);
          assert.equal(terrain.floor[cell], 600);
        }
      }
    }

    // The drifting bodies: each jelly alone on its own loop, at its authored
    // depth and start, over the outside rim.
    const { JELLIES } = FREE_WATER_HIGH_LIFE;
    const jellies = own.filter((p) => p.slug === 'env-drift-jelly' && p.far !== true);
    assert.deepEqual(
      jellies.map((p) => [
        p.xM,
        p.yM,
        p.motion!.depthM,
        Math.round((p.motion!.phase * 180) / Math.PI),
      ]),
      JELLIES.SLOTS.map((slot) => [...slot])
    );
    for (const p of jellies) {
      const { phase: _phase, depthM: _depthM, ...motion } = p.motion!;
      assert.deepEqual(motion, { ...JELLIES.MOTION });
      const cell =
        Math.floor(p.yM / terrain.cellM) * terrain.cols + Math.floor(p.xM / terrain.cellM);
      assert.equal(terrain.floor[cell], 600);
    }

    // The deep bodies (#1858): each comb jelly alone on its own loop, at its
    // authored depth and start, its whole loop over the outside rim's 600 m
    // floor, and no loop within a body's width of another's.
    const { COMBS } = FREE_WATER_HIGH_LIFE;
    const combs = own.filter((p) => p.slug === 'env-comb-jelly');
    assert.deepEqual(
      combs.map((p) => [
        p.xM,
        p.yM,
        p.motion!.depthM,
        Math.round((p.motion!.phase * 180) / Math.PI),
      ]),
      COMBS.SLOTS.map((slot) => [...slot])
    );
    // After every slot #1837 to #1867 stood, which keep their indices, and
    // before the far bloom, which stays the last of the list.
    const firstComb = high.indexOf(combs[0]!);
    assert.equal(high[firstComb - 1]!.slug, 'env-rim-manta');
    assert.deepEqual(high.slice(firstComb, firstComb + combs.length), combs);
    assert.equal(high[firstComb + combs.length]!.far, true);
    for (const p of combs) {
      const { phase: _phase, depthM: _depthM, ...motion } = p.motion!;
      assert.deepEqual(motion, { ...COMBS.MOTION });
      for (let step = 0; step < 24; step++) {
        const pose = decorationPose(p, (p.motion!.periodS * 1000 * step) / 24, () => 0);
        const cell =
          Math.floor(pose.z / terrain.cellM) * terrain.cols + Math.floor(pose.x / terrain.cellM);
        assert.equal(terrain.biomes[cell], Biome.CoralRuins);
        assert.equal(terrain.floor[cell], 600);
      }
      for (const q of combs) {
        if (q === p) continue;
        const apart = Math.hypot(p.xM - q.xM, p.yM - q.yM);
        assert.ok(
          apart > 2 * COMBS.MOTION.radiusM + propSpec(p.slug)!.footprintM,
          `comb jellies at ${p.xM},${p.yM} and ${q.xM},${q.yM} share water`
        );
      }
    }

    // §5 prints each stream as the constants hold it.
    const doc = readFileSync(new URL('../../../docs/free-water-slice.md', import.meta.url), 'utf8');
    const numbers = (text: string) =>
      [...text.replace(/,(?=\d{3})/g, '').matchAll(/\d+(?:\.\d+)?/g)].map(Number);
    // And each comb jelly's slot, a row a body.
    COMBS.SLOTS.forEach((slot, i) => {
      const row = doc.split('\n').find((line) => line.startsWith(`| Comb ${i + 1} | `));
      assert.ok(row, `§5 lost comb jelly ${i + 1}`);
      assert.deepEqual(numbers(row.split('|').slice(2).join(' ')), [...slot]);
    });
    // And each jelly's slot, a row a jelly.
    JELLIES.SLOTS.forEach((slot, i) => {
      const row = doc.split('\n').find((line) => line.startsWith(`| ${i + 1} | `));
      assert.ok(row, `§5 lost jelly ${i + 1}`);
      assert.deepEqual(numbers(row.split('|').slice(2).join(' ')), [...slot]);
    });
    for (const [slug, name, stream] of streams) {
      const row = doc.split('\n').find((line) => line.startsWith(`| ${name}, \`${slug}\` |`));
      assert.ok(row, `§5 lost the stream of ${name}`);
      const [, , loop, depth, schools, station] = row.split('|').map((cell) => cell.trim());
      assert.deepEqual(numbers(loop!), [
        ...stream.at,
        stream.MOTION.radiusM,
        stream.MOTION.periodS,
      ]);
      assert.deepEqual(numbers(depth!), [stream.MOTION.depthM, stream.MOTION.depthSwingM]);
      assert.deepEqual(numbers(schools!), [stream.SCHOOLS, stream.COUNT]);
      assert.deepEqual(numbers(station!), [
        stream.STATION.alongM,
        stream.STATION.acrossM,
        stream.STATION.depthM,
      ]);
    }
  });

  it('glides High’s manta before the Close eye, its belly turned to it (#1867)', () => {
    // §5, "A manta before the Close eye": one body on one loop whose centre
    // lies beyond it as the target's Close camera sees it, so its bank turns
    // its belly to that eye on the loop's near side.
    const terrain = ground();
    const low = freeWaterPlacements(terrain, true);
    const high = freeWaterPlacements(terrain, true, true);
    const { MANTA } = FREE_WATER_HIGH_LIFE;
    // High alone stands it, once, in the last slot before the comb jellies'
    // (#1858) and the far bloom's (#1859): every slot before it keeps its
    // index, and Low's list has none.
    assert.equal(low.filter((p) => p.slug === 'env-rim-manta').length, 0);
    assert.equal(high.filter((p) => p.slug === 'env-rim-manta').length, 1);
    const manta = high.filter((p) => p.far !== true && p.slug !== 'env-comb-jelly').at(-1)!;
    assert.equal(manta.slug, 'env-rim-manta');
    assert.notEqual(manta.disabled, true);
    assert.equal(manta.scale, 1);
    assert.deepEqual([manta.xM, manta.yM], [...MANTA.at]);
    const { phase, ...motion } = manta.motion!;
    assert.deepEqual(motion, { ...MANTA.MOTION });
    assert.ok(Math.abs(phase - (MANTA.startDeg * Math.PI) / 180) < 1e-12);
    // The rim ray is not it, and did not move.
    assert.deepEqual(
      high.find((p) => p.slug === 'env-rim-ray'),
      low.find((p) => p.slug === 'env-rim-ray')
    );

    // docs/screenshots/issue-1799/README.md, Cameras: the Close eye, 420 m
    // back from its focus at 2 degrees of pitch.
    const yaw = (-60 * Math.PI) / 180;
    const pitch = (2 * Math.PI) / 180;
    const eye = {
      x: 542 + Math.sin(yaw) * 420 * Math.cos(pitch),
      y: depthToWorldY(300) + 420 * Math.sin(pitch),
      z: 1958 + Math.cos(yaw) * 420 * Math.cos(pitch),
    };
    // What that eye sees of the belly: the cosine between the belly's own
    // normal, as the pose's matrix turns it, and the line to the eye.
    const matrix = new Matrix4();
    const seen = (matchMs: number) => {
      const pose = decorationPose(manta, matchMs, () => 0);
      decorationMatrix(pose, manta.motion!.axisM, 1, matrix);
      const belly = new Vector3(0, -1, 0).transformDirection(matrix);
      const axis = new Vector3(0, manta.motion!.axisM, 0).applyMatrix4(matrix);
      const to = new Vector3(eye.x, eye.y, eye.z).sub(axis);
      const flatM = Math.hypot(to.x, to.z);
      return { share: belly.dot(to.clone().normalize()), flatM, upM: -to.y, pose };
    };
    const laps = MANTA.MOTION.periodS;
    const lap = Array.from({ length: laps }, (_, s) => seen(s * 1000));
    // The eye is outside the loop and under the body, all lap long.
    const centreM = Math.hypot(MANTA.at[0] - eye.x, MANTA.at[1] - eye.z);
    assert.ok(centreM > MANTA.MOTION.radiusM + 80);
    for (const at of lap) assert.ok(at.upM > 10 && at.upM < 20, `${at.upM} m over the eye`);
    // Its near side passes 95 m out, and there the eye has 0.75 of its plan,
    // where a level body would show 0.15.
    const near = lap.reduce((a, b) => (b.flatM < a.flatM ? b : a));
    assert.ok(Math.abs(near.flatM - 95) < 1, `${near.flatM} m at its nearest`);
    assert.ok(Math.abs(near.share - 0.75) < 0.01, `${near.share} of its plan`);
    assert.ok(Math.sin(Math.atan2(near.upM, near.flatM)) < 0.16);
    // It starts short of that point and coming on, 100 m out.
    const start = lap[0]!;
    assert.ok(Math.abs(start.flatM - 100) < 1 && start.share > 0.65);
    assert.ok(lap[5]!.flatM < start.flatM);
    // The eye sees half its plan or more for 52 s of the lap, and at the
    // far side its back.
    assert.equal(lap.filter((at) => at.share >= 0.5).length, 52);
    const far = lap.reduce((a, b) => (b.flatM > a.flatM ? b : a));
    assert.ok(Math.abs(far.flatM - 235) < 1 && far.share < 0);
    // Over the outside rim alone, clear of every jelly's loop by a span.
    for (const at of lap) {
      const cell =
        Math.floor(at.pose.z / terrain.cellM) * terrain.cols +
        Math.floor(at.pose.x / terrain.cellM);
      assert.equal(terrain.biomes[cell], Biome.CoralRuins);
      assert.equal(terrain.floor[cell], 600);
    }
    for (const [x, y] of FREE_WATER_HIGH_LIFE.JELLIES.SLOTS) {
      const pathM = Math.abs(Math.hypot(MANTA.at[0] - x, MANTA.at[1] - y) - MANTA.MOTION.radiusM);
      assert.ok(
        pathM - FREE_WATER_HIGH_LIFE.JELLIES.MOTION.radiusM >= 17.5,
        `the manta's path passes ${pathM} m from a jelly's loop centre`
      );
    }
    // Banked, its whole body spans 131 to 199 m deep.
    const reach = bankedReach(manta);
    const tipM = (propSpec('env-rim-manta')!.footprintM / 2) * Math.sin((40 * Math.PI) / 180);
    assert.ok(Math.abs(tipM - 5.8) < 0.05);
    assert.ok(reach.above < tipM + 1 && reach.below < tipM + 1);
    assert.equal(
      Math.round(MANTA.MOTION.depthM - MANTA.MOTION.depthSwingM - tipM / DEPTH_VISUAL_M_PER_M),
      131
    );
    assert.equal(
      Math.round(MANTA.MOTION.depthM + MANTA.MOTION.depthSwingM + tipM / DEPTH_VISUAL_M_PER_M),
      199
    );

    // §5 prints its row as the constants hold it.
    const doc = readFileSync(new URL('../../../docs/free-water-slice.md', import.meta.url), 'utf8');
    const numbers = (text: string) =>
      [...text.replace(/,(?=\d{3})/g, '').matchAll(/\d+(?:\.\d+)?/g)].map(Number);
    const row = doc.split('\n').find((line) => line.startsWith('| `env-rim-manta` | `('));
    assert.ok(row, '§5 lost the manta’s row');
    assert.deepEqual(numbers(row.split('|').slice(2).join(' ')), [
      ...MANTA.at,
      MANTA.MOTION.radiusM,
      MANTA.MOTION.periodS,
      MANTA.MOTION.depthM,
      MANTA.MOTION.depthSwingM,
      MANTA.MOTION.bankDeg,
      MANTA.startDeg,
    ]);
  });

  it('mills High’s backlit school between the Close eye and the vent stand’s light (#1856)', () => {
    // §5, "A school before the vent's light": every body of the third stream
    // stands before the stand's light as the target's Close camera sees it,
    // all lap long, which is what reads it dark against lit water.
    const terrain = ground();
    const low = freeWaterPlacements(terrain, true);
    const high = freeWaterPlacements(terrain, true, true);
    const { BACKLIT_STREAM } = FREE_WATER_HIGH_LIFE;
    const { MOTION, STATION } = BACKLIT_STREAM;
    const count = BACKLIT_STREAM.SCHOOLS * BACKLIT_STREAM.COUNT;
    // The last slots #1856 stood, so every slot #1837 stood keeps its place
    // in the list; the one after them is the manta's (#1867), then the comb
    // jellies' (#1858), and the far bloom's follow those (#1859).
    const fish = high
      .filter((p) => p.far !== true && p.slug !== 'env-comb-jelly')
      .slice(-count - 1, -1);
    for (const p of fish) {
      assert.equal(p.slug, 'env-outer-fish');
      assert.deepEqual([p.xM, p.yM], [...BACKLIT_STREAM.at]);
    }
    assert.ok(!low.some((p) => p.xM === BACKLIT_STREAM.at[0] && p.yM === BACKLIT_STREAM.at[1]));

    // docs/screenshots/issue-1799/README.md, Cameras: Close's focus on the
    // fleet's centroid at the hulls' 300 m, a 420 m dolly, 60 degrees east of
    // north, 2 degrees of pitch.
    const yaw = (-60 * Math.PI) / 180;
    const pitch = (2 * Math.PI) / 180;
    const eye = new Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch)
    )
      .multiplyScalar(420)
      .add(new Vector3(542, -300 * DEPTH_VISUAL_M_PER_M, 1958));
    // The stand is one source (worldLights.ts `worldLightsOf`): its chimneys'
    // mean, the vent family's height over the rim's 600 m floor.
    const { CHIMNEYS, BASALT } = FREE_WATER_HIGH_VENTS;
    const vent = HIGH_GRAPHICS.WORLD_LIGHT.vent;
    const light = new Vector3(
      (CHIMNEYS[0][0] + CHIMNEYS[1][0]) / 2,
      -600 * DEPTH_VISUAL_M_PER_M + vent.HEIGHT_M,
      (CHIMNEYS[0][1] + CHIMNEYS[1][1]) / 2
    );
    const toLight = light.clone().sub(eye);
    // Home's eye, the study's opening pose: 1,200 m back from a focus at 709 /
    // 1,710, 34 degrees east of north, 15 degrees of pitch.
    const homeYaw = (-34 * Math.PI) / 180;
    const homePitch = (15 * Math.PI) / 180;
    const home = new Vector3(
      Math.sin(homeYaw) * Math.cos(homePitch),
      Math.sin(homePitch),
      Math.cos(homeYaw) * Math.cos(homePitch)
    )
      .multiplyScalar(1200)
      .add(new Vector3(709, -300 * DEPTH_VISUAL_M_PER_M, 1710));
    // The loop's centre is on the eye's line to the light, in plan, 300 m out.
    const [x, y] = BACKLIT_STREAM.at;
    const centre = new Vector3(x - eye.x, 0, y - eye.z);
    const plan = new Vector3(toLight.x, 0, toLight.z).normalize();
    assert.ok(Math.abs(centre.dot(plan) - 300) < 1, `${centre.dot(plan)} m out`);
    assert.ok(centre.clone().addScaledVector(plan, -centre.dot(plan)).length() < 1);

    const focal = 540 / Math.tan((CONN_FOV_DEG / 2) * (Math.PI / 180));
    const length = propSpec('env-outer-fish')!.footprintM;
    let [nearest, farthest, widest] = [Infinity, 0, 0];
    let [shallowest, deepest] = [Infinity, 0];
    let [homeNearest, homeFarthest] = [Infinity, 0];
    for (let step = 0; step < 72; step++) {
      const ms = (MOTION.periodS * 1000 * step) / 72;
      let nearTheCentre = 0;
      for (const p of fish) {
        const pose = decorationPose(p, ms, () => 0);
        const body = new Vector3(pose.x, pose.y + MOTION.axisM, pose.z);
        const sight = body.clone().sub(eye);
        const out = sight.length();
        sight.normalize();
        // Before the light: the eye meets the body, then the light's centre.
        const along = toLight.dot(sight);
        assert.ok(out < along, `a body ${out} m out stands behind the light`);
        const miss = toLight.clone().addScaledVector(sight, -along).length();
        widest = Math.max(widest, miss);
        if (miss <= 40) nearTheCentre++;
        nearest = Math.min(nearest, out);
        farthest = Math.max(farthest, out);
        homeNearest = Math.min(homeNearest, body.distanceTo(home));
        homeFarthest = Math.max(homeFarthest, body.distanceTo(home));
        const depthM = -body.y / DEPTH_VISUAL_M_PER_M;
        shallowest = Math.min(shallowest, depthM);
        deepest = Math.max(deepest, depthM);
      }
      // 57 to 72 of the 120 within 40 m of the line to the light's centre.
      assert.ok(nearTheCentre >= 57 && nearTheCentre <= 72, `${nearTheCentre} at ${ms} ms`);
    }
    // 265 to 338 m out, a 4 m body 18 to 22 px long at 1,920 by 1,080.
    assert.ok(nearest >= 264 && farthest <= 339, `${nearest} to ${farthest} m`);
    assert.equal(Math.round((length * focal) / farthest), 18);
    assert.equal(Math.round((length * focal) / nearest), 22);
    // From Home's eye 760 to 825 m off, a body 7 to 8 px.
    assert.ok(homeNearest >= 759 && homeFarthest <= 825, `${homeNearest} to ${homeFarthest} m`);
    assert.equal(Math.round((length * focal) / homeFarthest), 7);
    assert.equal(Math.round((length * focal) / homeNearest), 8);
    // Its sight lines pass within 58 m of the light's centre, inside its reach.
    assert.ok(widest <= 58 && widest < vent.RADIUS_M, `${widest} m wide of the light`);
    // 318 to 392 m deep: under the hulls' 300 m, over the rim's 600 m floor.
    assert.ok(shallowest >= 318 && deepest <= 392, `${shallowest} to ${deepest} m deep`);
    // 51 m short of the stand's nearest basalt, and 135 m from the Corvette's start.
    const reach = MOTION.radiusM + STATION.acrossM;
    const clear = ([px, py]: readonly [number, number, ...number[]]) =>
      Math.hypot(px - x, py - y) - reach;
    assert.equal(Math.floor(Math.min(...[...CHIMNEYS, ...BASALT].map(clear))), 51);
    const corvette = FREE_WATER_SLICE.openingFleet!.find((u) => u.kind === UnitKind.Corvette)!;
    assert.equal(Math.floor(clear([corvette.x, corvette.y])), 135);
    // A ribbon 40 m long: the four fill 160 m of the loop's 214 m.
    assert.equal(Math.round(2 * Math.PI * MOTION.radiusM), 214);
    assert.equal(BACKLIT_STREAM.SCHOOLS * 2 * STATION.alongM, 160);
  });

  it('keeps each of High’s bodies in one depth band, and none in the Lid (#1858)', () => {
    // §5, "Life by depth band": a body's axis keeps to one of
    // docs/systems-depth.md §1's bands all lap and never rises into the Lid's
    // top 150 m, and a lantern stays on the Shelf, so its hue says the water
    // by it is over 400 m. A body's `depthM` is its axis (#1713), and it
    // swings `depthSwingM` either way of it.
    const terrain = ground();
    const low = freeWaterPlacements(terrain, true);
    const high = freeWaterPlacements(terrain, true, true);
    const span = (p: PropPlacement) => {
      const m = p.motion!;
      return [m.depthM! - m.depthSwingM, m.depthM! + m.depthSwingM] as const;
    };
    const shelf = DEPTH_BANDS[DepthBand.Shelf].max;
    const own = high.slice(low.length).filter((p) => p.motion?.depthM != null);
    assert.ok(own.length > 0);
    for (const p of own) {
      const [shallowest, deepest] = span(p);
      const name = `${p.slug} of ${p.xM},${p.yM} at ${shallowest}..${deepest} m`;
      assert.ok(shallowest >= LID.DEPTH_M, `${name} rises into the Lid`);
      assert.equal(depthBandFor(shallowest), depthBandFor(deepest), `${name} crosses a band`);
      if (p.slug === 'env-drift-jelly')
        assert.ok(deepest < shelf, `${name}, a lantern off the Shelf`);
      // And a comb jelly stays under it: the two hues never share a band.
      if (p.slug === 'env-comb-jelly')
        assert.ok(shallowest >= shelf, `${name}, a comb jelly on the Shelf`);
    }
    assert.equal(
      own.filter((p) => p.slug === 'env-comb-jelly').length,
      FREE_WATER_HIGH_LIFE.COMBS.SLOTS.length
    );
    // The rim's outer fish are the one stream under the line, all of it.
    const [x, y] = FREE_WATER_HIGH_LIFE.OUTER_STREAM.at;
    const rim = own.filter((p) => p.slug === 'env-outer-fish' && p.xM === x && p.yM === y);
    assert.equal(
      rim.length,
      FREE_WATER_HIGH_LIFE.OUTER_STREAM.SCHOOLS * FREE_WATER_HIGH_LIFE.OUTER_STREAM.COUNT
    );
    for (const p of rim) assert.ok(span(p)[0] >= shelf, `a rim fish at ${span(p)[0]} m`);
    // Low is unchanged, and High draws Low's list whole, so Low's two fry
    // schools over the clearing are the rule's one known exception, 2 km from
    // the Close eye.
    const inLid = low.filter((p) => p.motion?.depthM != null && span(p)[0] < LID.DEPTH_M);
    assert.deepEqual(
      [...new Set(inLid.map((p) => `${p.slug} ${p.xM},${p.yM}`))],
      ['env-shoal-fry 2035,1120', 'env-shoal-fry 2010,1160']
    );
  });

  it('stands High’s one vent stand on the outside rim, and none at Low (#1837)', () => {
    // §5, "High's own vents": props by authored slots on the rim's own cells,
    // so no floor, PF or route moves; Low stands none of it.
    const terrain = ground();
    const vents = (list: readonly PropPlacement[]) =>
      list.filter((p) => p.slug === 'env-vent-chimney' || p.slug === 'env-vent-basalt');
    assert.equal(vents(freeWaterPlacements(terrain, true)).length, 0);
    const stand = vents(freeWaterPlacements(terrain, true, true));
    const { CHIMNEYS, BASALT } = FREE_WATER_HIGH_VENTS;
    assert.deepEqual(
      stand.map((p) => [p.slug, p.xM, p.yM, Math.round((p.yawRad * 180) / Math.PI)]),
      [
        ...CHIMNEYS.map(([x, y, yaw]) => ['env-vent-chimney', x, y, yaw]),
        ...BASALT.map(([x, y, yaw]) => ['env-vent-basalt', x, y, yaw]),
      ]
    );
    for (const p of stand) {
      assert.notEqual(p.disabled, true, `${p.slug} at ${p.xM},${p.yM} is refused`);
      assert.equal(p.scale, 1);
      assert.equal(p.motion, undefined);
      // Its whole footprint on the rim's cells: Coral Ruins at 600 m, open.
      const half = propSpec(p.slug)!.footprintM / 2;
      for (const [dx, dy] of [
        [-half, -half],
        [half, -half],
        [-half, half],
        [half, half],
      ] as const) {
        const cell =
          Math.floor((p.yM + dy) / terrain.cellM) * terrain.cols +
          Math.floor((p.xM + dx) / terrain.cellM);
        assert.equal(terrain.biomes[cell], Biome.CoralRuins);
        assert.equal(terrain.floor[cell], 600);
        assert.equal(terrain.ceiling[cell], 0);
      }
    }
    // One source, not two: both chimneys in one cell of the vent family's
    // 80 m lattice (worldLights.ts `worldLightsOf`).
    const cells = new Set(CHIMNEYS.map(([x, y]) => `${Math.floor(x / 80)}:${Math.floor(y / 80)}`));
    assert.equal(cells.size, 1);
    // The stand is the vent family's light at High, and no light at Low: the
    // layer names a chimney's site only while the view draws a world pass.
    const layer = new EnvironmentLayer('free-water');
    const family = (sites: ReturnType<EnvironmentLayer['worldLightSites']>) =>
      sites.filter((site) => site.family === 'vent').map((site) => [site.xM, site.yM]);
    assert.deepEqual(family(layer.worldLightSites(terrain)), []);
    layer.setWorldPass(true);
    assert.deepEqual(
      family(layer.worldLightSites(terrain)),
      CHIMNEYS.map(([x, y]) => [x, y])
    );
    layer.destroy();

    // §5 prints each slot as the constants hold it.
    const doc = readFileSync(new URL('../../../docs/free-water-slice.md', import.meta.url), 'utf8');
    const numbers = (text: string) =>
      [...text.replace(/,(?=\d{3})/g, '').matchAll(/[−-]?\d+/g)].map((m) =>
        Number(m[0].replace('−', '-'))
      );
    for (const [slug, slots] of [
      ['env-vent-chimney', CHIMNEYS],
      ['env-vent-basalt', BASALT],
    ] as const) {
      const row = doc.split('\n').find((line) => line.startsWith(`| \`${slug}\` |`));
      assert.ok(row, `§5 lost ${slug}'s slots`);
      assert.deepEqual(numbers(row.split('|')[2]!), slots.flat());
    }
  });

  it('loads the approved bodies without emission and preserves six named photophore seats', async () => {
    for (const slug of [
      'env-kelp-stand',
      'env-rim-crab',
      'env-shoal-fry',
      'env-outer-fish',
      'env-deep-fish',
      'env-rim-ray',
      'env-drift-jelly',
      'env-rim-manta',
      'env-comb-jelly',
    ]) {
      const bytes = readFileSync(
        new URL(`../../../docs/concept-art/models/${slug}.glb`, import.meta.url)
      );
      const parsed = await new GLTFLoader().parseAsync(
        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
        ''
      );
      const spec = propSpec(slug)!;
      const template = buildTemplate(parsed.scene, spec.footprintM, spec.swayM, 'free-water');
      assert.equal(template.trianglesPerInstance, spec.triBudget);
      for (const { material } of template.parts) {
        assert.ok(material instanceof MeshStandardMaterial);
        if (spec.worldLight === 'none') assert.equal(material.emissive.getHex(), 0);
      }
      // Six named seats on the deep fish and on the jelly (#1837), three a
      // side on each, and none on any other body.
      const seated = slug === 'env-deep-fish' || slug === 'env-drift-jelly';
      assert.equal(template.photophores!.length, seated ? 6 : 0);
      if (seated) {
        assert.equal(new Set(template.photophores!.map((p) => p.toArray().join(','))).size, 6);
        assert.equal(template.photophores!.filter((p) => p.z > 0).length, 3);
        assert.equal(template.photophores!.filter((p) => p.z < 0).length, 3);
      }
    }
  });
});
