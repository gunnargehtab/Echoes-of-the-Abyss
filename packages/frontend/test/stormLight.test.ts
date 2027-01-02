/**
 * What a resonance storm adds to a pixel (stormLight.ts, stormBank.ts, stormBodies.ts):
 * docs/art-direction.md "A storm", "Two layers, two laws"; #2643.
 *
 * Every pixel here is the shipped programs' own text, run (support/glslRun.ts): that with no
 * storm in it the composite gives what the ordinary one gives; that the storm ends at the rim
 * it takes hull within; that its charge lies on the floor and on no hull; that no mark is bent;
 * that its bank stands along the edge, leaves a hull in it a shape, and states no current; and
 * that its debris hangs where it is.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';
import {
  type BufferGeometry,
  Matrix4,
  type Mesh,
  PerspectiveCamera,
  type ShaderMaterial,
  Vector3,
  Vector4,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  HazardPhase,
  HAZARDS,
  HIGH_GRAPHICS,
  type HazardState,
  statsFor,
  type UnitKind,
} from '@echoes/shared';
import { WhiteFlashes } from '../src/game/blastTime.ts';
import { propSpec } from '../src/game/environment.ts';
import { buildTemplate } from '../src/game/environmentModels.ts';
import { HighFrame } from '../src/game/highFrame.ts';
import { HULL_LENGTH_M } from '../src/game/silhouettes.ts';
import { STORM_BANK_FRAGMENT } from '../src/game/stormBank.ts';
import { GREATS, SHARD_VERTEX } from '../src/game/stormBodies.ts';
import { STORM_UNIFORMS, stormLattice } from '../src/game/stormLight.ts';
import { CRYSTAL_TALL_M, STORM_SHAKE_GLSL } from '../src/game/stormShake.ts';
import { Storms, type StormView } from '../src/game/storms.ts';
import { glslProgram, type GlslSampler, type GlslValue } from './support/glslRun.ts';

const { BANK, CHARGE, HOME_PX_PER_M, RING, SHARDS, STRIKE } = HIGH_GRAPHICS.STORM;
const { WARNING_S, ACTIVE_S, DECAY_S } = HAZARDS.STORM;
const FLOOR_Y = -308;
const R = 900;
const MIDDLE = new Vector3(3000, FLOOR_Y, 3000);
const MAP_M: [number, number] = [10_000, 6_000];

/** The storm's own noise as a card reads it: between eight texels, past the lattice's end round again. */
const LATTICE = stormLattice();
const SIDE = Math.round(Math.cbrt(LATTICE.length));
const noise: GlslSampler = (at) => {
  const p = at.map((c) => c * SIDE - 0.5);
  const i = p.map(Math.floor);
  const f = p.map((c, k) => c - i[k]!);
  const texel = (...c: number[]): number =>
    LATTICE[c.reduceRight((sum, v, k) => sum * SIDE + ((((i[k]! + v) % SIDE) + SIDE) % SIDE), 0)]! /
    255;
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const plane = (z: number): number =>
    mix(
      mix(texel(0, 0, z), texel(1, 0, z), f[0]!),
      mix(texel(0, 1, z), texel(1, 1, z), f[0]!),
      f[1]!
    );
  return [mix(plane(0), plane(1), f[2]!), 0, 0, 1];
};

const ABOVE = new Vector3(MIDDLE.x, MIDDLE.y + 1900, MIDDLE.z + 700);
const LOW = new Vector3(MIDDLE.x + 1300, MIDDLE.y + 210, MIDDLE.z + 900);

const looking = (eye: Vector3, at: Vector3 = MIDDLE): PerspectiveCamera => {
  const camera = new PerspectiveCamera(50, 16 / 9, 1, 60_000);
  camera.position.copy(eye);
  camera.lookAt(at);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
};

type Bolt = Mesh<BufferGeometry, ShaderMaterial>;

/** Crystal stands, metres from the middle: four well apart. */
const APART = [
  [-420, 60],
  [-120, -330],
  [180, 260],
  [390, -140],
];

/** One storm over a level floor, `t` seconds after it began to gather, written as a frame is. */
function storm(
  t: number,
  {
    still = false,
    crystals = APART,
    may = true,
    view = { camera: looking(ABOVE), heightPx: 760, perPx: 1, reachM: 0 } as StormView,
  } = {}
): Storms {
  const flashes = new WhiteFlashes();
  flashes.ask = () => may;
  const storms = new Storms(flashes);
  storms.setReducedMotion(still);
  const stands = crystals.map(([dx, dz]) => ({
    xM: MIDDLE.x + dx!,
    yM: MIDDLE.z + dz!,
    scale: 1,
  }));
  storms.stand(stands, () => FLOOR_Y, ...MAP_M);
  const [phase, progress] =
    t < WARNING_S
      ? [HazardPhase.Warning, t / WARNING_S]
      : t < WARNING_S + ACTIVE_S
        ? [HazardPhase.Active, (t - WARNING_S) / ACTIVE_S]
        : [HazardPhase.Decay, (t - WARNING_S - ACTIVE_S) / DECAY_S];
  const hazard: HazardState = {
    id: 1,
    kind: 'resonance-storm',
    x: MIDDLE.x,
    y: MIDDLE.z,
    radiusM: R,
    phase,
    progress,
    remainingS: 1,
  };
  storms.hear([hazard], 1000);
  storms.tick(1000, view);
  assert.equal(storms.count, 1);
  return storms;
}

/** A uniform as the runner takes it. */
const bound = (value: unknown): GlslValue | GlslValue[] => {
  if (typeof value === 'number') return value;
  if (Array.isArray(value)) return value.map(bound) as GlslValue[];
  if (value instanceof Matrix4) return value.elements;
  const { toArray } = (value ?? {}) as { toArray?: () => number[] };
  return toArray === undefined ? 0 : toArray.call(value);
};
const boundAll = (uniforms: Record<string, { value: unknown }>) =>
  Object.fromEntries(Object.entries(uniforms).map(([name, { value }]) => [name, bound(value)]));

/** Where a point of the frame looks, and how deep the level floor lies there. */
function floorUnder(camera: PerspectiveCamera, [u, v]: number[]) {
  const ray = new Vector3(u! * 2 - 1, v! * 2 - 1, 0.5)
    .unproject(camera)
    .sub(camera.position)
    .normalize();
  if (ray.y >= -1e-4) return { at: null, depth: 1 };
  const far = (FLOOR_Y - camera.position.y) / ray.y;
  const at = camera.position.clone().addScaledVector(ray, far);
  return { at, depth: at.clone().project(camera).z * 0.5 + 0.5 };
}

/**
 * A composite's own text over that floor, seen from `eye`, with no bank before it. The water
 * between has left `spared` of the floor's light, which the world pass writes to alpha.
 */
function composite(which: 'material' | 'stormMaterial', eye: Vector3, at = MIDDLE, spared = 0.8) {
  const material = (new HighFrame() as unknown as Record<string, ShaderMaterial>)[which]!;
  const { fragmentShader, uniforms } = material;
  const program = glslProgram(fragmentShader.slice(0, fragmentShader.indexOf('void main() {')));
  const camera = looking(eye, at);
  const unproject = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
  const project = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  return (uv: number[]) =>
    program({
      ...boundAll(uniforms),
      tWorld: (at) => {
        const left = floorUnder(camera, at).at === null ? 0 : spared;
        return [0.025 * spared, 0.03 * spared, 0.0275 * spared, left];
      },
      tDepth: (at) => [floorUnder(camera, at).depth, 0, 0, 1],
      tScatter: () => [0, 0, 0, 1],
      tOcclusion: () => [1, 1, 1, 1],
      tWaterHue: () => [0.1, 0.4, 0.5, 1],
      tStorm: () => [0, 0, 0, 1],
      tStormNoise: noise,
      uWorldTexel: [1 / 1280, 1 / 760],
      uWaterMapM: MAP_M,
      uInvViewProj: unproject.elements,
      uStormViewProj: project.elements,
      uEye: eye.toArray(),
      uReachM: 2400,
      vUv: uv,
      vFarPoint: new Vector4(uv[0]! * 2 - 1, uv[1]! * 2 - 1, 1, 1)
        .applyMatrix4(unproject)
        .toArray(),
    });
}
const pixel = (of: ReturnType<typeof composite>, uv: number[]) => {
  const { call, out } = of(uv);
  const world = call.echoesHighLight!() as number[];
  return { world, water: out().medium as number[], depth: out().depth as number };
};

const sum = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0);
/** Points of the frame, corner to corner. */
const GRID = Array.from({ length: 49 }, (_, i) => [
  0.05 + 0.15 * (i % 7),
  0.05 + 0.15 * ((i / 7) | 0),
]);
/** Every sixth of a turn round the storm, a little off the axes. */
const TURNS = Array.from({ length: 24 }, (_, i) => 0.1 + (i / 24) * Math.PI * 2);
const round = (turn: number, r: number, up = 0): number[] => [
  MIDDLE.x + Math.cos(turn) * r,
  FLOOR_Y + up,
  MIDDLE.z + Math.sin(turn) * r,
];

describe('a storm in the composite', () => {
  afterEach(() => {
    STORM_UNIFORMS.uStorms.value = STORM_UNIFORMS.uStormArcs.value = 0;
    STORM_UNIFORMS.uStormRings.value = 0;
  });

  it('gives what the ordinary composite gives with no storm in the frame', () => {
    for (const eye of [ABOVE, LOW]) {
      const [plain, storms] = [composite('material', eye), composite('stormMaterial', eye)];
      for (const uv of GRID) assert.deepEqual(pixel(storms, uv), pixel(plain, uv), `${uv}`);
    }
  });

  it('adds light to the floor, and hands the marks the depth they had', () => {
    for (const t of [3, 13.4, 20, 31]) {
      storm(t);
      for (const eye of [ABOVE, LOW]) {
        const [plain, storms] = [composite('material', eye), composite('stormMaterial', eye)];
        let added = 0;
        for (const uv of GRID) {
          const [was, is] = [pixel(plain, uv), pixel(storms, uv)];
          assert.equal(is.depth, was.depth, `${t} s at ${uv}: what the marks are drawn over`);
          for (const c of [...is.world, ...is.water]) assert.ok(Number.isFinite(c), `${t} s`);
          // On a level floor of one colour a bent line reads the same colour.
          assert.ok(sum(is.world) >= sum(was.world) - 1e-9, `${t} s at ${uv}`);
          added += sum(is.world) - sum(was.world);
        }
        assert.ok(added > 0, `${t} s: it does light it`);
      }
    }
  });

  /** What the storm throws on a place, as its own half of the composite has it. */
  let program: ReturnType<typeof composite> | undefined;
  const thrown = (at: number[], { facing = [0, 1, 0], spared = 1, pale = 1 } = {}): number => {
    const { call } = (program ??= composite('stormMaterial', ABOVE))([0.5, 0.5]);
    const lit = [0.02, 0.024, 0.022].map((c) => c * pale * spared);
    return sum(call.echoesStormOnWorld!(lit, spared, at, facing) as number[]);
  };

  it('reaches the eye through the water between, as the floor’s own light does', () => {
    storm(20);
    // By its veins, a pool and a strike, on a floor that is heard and on one drained to a tenth.
    for (const at of [
      [MIDDLE.x + 180, FLOOR_Y, MIDDLE.z + 260],
      round(1.3, R * 0.6),
      round(4, 200),
    ]) {
      for (const pale of [1, 0.1]) {
        const near = thrown(at, { pale });
        assert.ok(near > 0);
        for (const spared of [0.8, 0.4, 0.1, 0.018]) {
          const left = thrown(at, { pale, spared }) / near;
          assert.ok(
            Math.abs(left - spared) < 0.02 * spared,
            `${left} of it where ${spared} is left`
          );
        }
      }
    }
    // And through the whole composite, which reads that share off the world pass.
    const added = (spared: number): number => {
      const [plain, storms] = (['material', 'stormMaterial'] as const).map((which) =>
        composite(which, ABOVE, MIDDLE, spared)
      );
      const seen = (of: ReturnType<typeof composite>, uv: number[]) => sum(pixel(of, uv).world);
      return GRID.reduce((all, uv) => all + seen(storms!, uv) - seen(plain!, uv), 0);
    };
    const whole = added(1);
    assert.ok(whole > 0);
    for (const spared of [0.8, 0.4, 0.1, 0.018]) {
      const left = added(spared) / whole;
      assert.ok(Math.abs(left - spared) < 0.02 * spared, `${left} of it where ${spared} is left`);
    }
  });

  it('charges its floor to its rim, and not a metre past it', () => {
    storm(20);
    STORM_UNIFORMS.uStormArcs.value = STORM_UNIFORMS.uStormRings.value = 0;
    STORM_UNIFORMS.uStormFlood.value[0]!.z = 0;
    const at = (r: number): number[] => TURNS.map((turn) => thrown(round(turn, r)));
    assert.ok(sum(at(R * 0.6)) > 0, 'its floor is charged');
    assert.ok(
      at(R * 0.985).every((light) => light > 0),
      'all the way round, its edge is lit'
    );
    for (const past of [1, 20, 400]) assert.equal(sum(at(R + past)), 0, `${past} m past the rim`);
  });

  it('comes up out of nothing as it gathers, and goes to nothing, at a crystal’s foot too', () => {
    // A stand's pool lies there, the brightest of the charge (docs/art-direction.md "A storm").
    const foot = [MIDDLE.x + 180, FLOOR_Y, MIDDLE.z + 260];
    for (const still of [false, true]) {
      const lit = (t: number): number => {
        storm(t, { still });
        STORM_UNIFORMS.uStormArcs.value = STORM_UNIFORMS.uStormRings.value = 0;
        STORM_UNIFORMS.uStormFlood.value[0]!.z = 0;
        return thrown(foot);
      };
      const how = still ? 'under reduced motion' : 'in full motion';
      // A stand beats in full motion, so the standing storm is read over two seconds of it.
      const stands = Math.max(...Array.from({ length: 21 }, (_, i) => lit(20 + i / 10)));
      assert.ok(stands > 0);
      for (const t of [0.02, 49.98]) assert.ok(lit(t) < 0.02 * stands, `${t} s, ${how}: ${lit(t)}`);
      if (!still) continue;
      const rises = [0.02, 2, 4, 8, 11, 20].map(lit);
      const falls = [20, 44, 46, 48, 49.98].map(lit);
      for (const [i, now] of rises.entries()) assert.ok(i === 0 || now > rises[i - 1]!, `${rises}`);
      for (const [i, now] of falls.entries()) assert.ok(i === 0 || now < falls[i - 1]!, `${falls}`);
    }
  });

  it('runs one crystal’s light into the next one’s, with no edge between two that beat apart', () => {
    // 80 m apart, as the rift's stand: three to six of them within 150 m of one another.
    const line = Array.from({ length: 161 }, (_, i) => [MIDDLE.x - 80 + i, FLOOR_Y, MIDDLE.z]);
    let apart = 0;
    for (let t = 20; t < 23; t += 0.25) {
      storm(t, {
        crystals: [
          [-40, 0],
          [40, 0],
        ],
      });
      STORM_UNIFORMS.uStormArcs.value = STORM_UNIFORMS.uStormRings.value = 0;
      STORM_UNIFORMS.uStormFlood.value[0]!.z = STORM_UNIFORMS.uStormNow.value[0]!.z = 0;
      const lit = line.map((at) => thrown(at));
      const most = Math.max(...lit);
      const steps = lit.slice(1).map((now, i) => Math.abs(now - lit[i]!) / most);
      assert.ok(Math.max(...steps) < 0.04, `${t} s: a step of ${Math.max(...steps)} in a metre`);
      apart = Math.max(apart, Math.abs(lit[40]! - lit[120]!) / most);
    }
    assert.ok(apart > 0.3, 'and the two do beat apart');
  });

  it('charges its floor, and no hull over it', () => {
    storm(20);
    STORM_UNIFORMS.uStormArcs.value = STORM_UNIFORMS.uStormRings.value = 0;
    STORM_UNIFORMS.uStormFlood.value[0]!.z = 0;
    for (const turn of TURNS) {
      assert.equal(thrown(round(turn, R * 0.95, CHARGE.UP_M[1] + 1)), 0);
    }
  });

  it('lights a hull by its strikes, and the more the nearer', () => {
    // The moment one floods it.
    const moments = Array.from({ length: 300 }, (_, i) => WARNING_S + i / 15);
    const strikes = moments.filter((t) => {
      storm(t);
      return STORM_UNIFORMS.uStormFlood.value[0]!.z > 0.6;
    });
    assert.ok(strikes.length > 3);
    storm(strikes[0]!);
    const { x, y: z } = STORM_UNIFORMS.uStormFlood.value[0]!;
    const [near, far] = [60, 800].map((m) => thrown([x + m, FLOOR_Y + 50, z]));
    assert.ok(near! > far! * 3, `${near} beside it and ${far} far off`);
    assert.ok(far! > 0);
  });

  it('lights no more of the page by what does not ask the limit than it does from home', () => {
    // So no small bolt is a wide flash, at any zoom or in any window: on film they cover under a
    // quarter of ten degrees of sight at the worst (docs/screenshots/issue-2643/, "White flashes").
    const { call } = composite('stormMaterial', ABOVE)([0.5, 0.5]);
    /** How far out a strike of this reach lights a quarter as bright as at its line, metres. */
    const litM = (reachM: number): number => {
      let [near, far] = [0, reachM];
      for (let i = 0; i < 30; i++) {
        const mid = (near + far) / 2;
        if ((call.echoesArcFall!(mid, reachM) as number) > 0.25) near = mid;
        else far = mid;
      }
      return near;
    };
    /** How much of the page that is round a line so long, at so many pixels to a metre. */
    const area = (reachM: number, longM: number, pxPerM: number): number => {
      const r = litM(reachM);
      return (2 * r * longM + Math.PI * r * r) * pxPerM ** 2;
    };
    const [whole] = STRIKE.REACH_M;
    const down = (55 / 180) * Math.PI;
    const seen = (awayM: number, heightPx: number, perPx: number): number => {
      const eye = new Vector3(0, Math.sin(down), Math.cos(down)).multiplyScalar(awayM);
      const camera = looking(eye.add(MIDDLE));
      const onPage = (0.5 * heightPx * camera.projectionMatrix.elements[5]!) / perPx;
      let [lights, least] = [0, Infinity];
      for (let t = WARNING_S; t < WARNING_S + 8; t += 0.1) {
        storm(t, { may: false, view: { camera, heightPx, perPx, reachM: 0 } });
        assert.equal(STORM_UNIFORMS.uStormGreats.value, 0);
        for (let i = 0; i < STORM_UNIFORMS.uStormArcs.value; i++) {
          const from = STORM_UNIFORMS.uStormArcA.value[i]!;
          const to = STORM_UNIFORMS.uStormArcB.value[i]!;
          const ends = [from, to].map(({ x, y, z }) => new Vector3(x, y, z));
          const longM = ends[0]!.distanceTo(ends[1]!);
          const pxPerM = onPage / Math.min(...ends.map((end) => end.distanceTo(camera.position)));
          const [here, home] = [area(to.w, longM, pxPerM), area(whole, longM, HOME_PX_PER_M)];
          const from_ = `from ${awayM} m on ${heightPx / perPx} px: ${here} px of ${home}`;
          assert.ok(here < home * 1.03, from_);
          // Nor is that a wide flash by itself, as a great strike's would be: refused, it lights nothing.
          assert.ok(here < (341 * 256) / 4, `${from_}, and a quarter of ten degrees of sight`);
          lights++;
          least = Math.min(least, to.w);
        }
      }
      assert.ok(lights > 20, 'and it does light it');
      return least;
    };
    for (const [heightPx, perPx] of [
      [760, 1],
      [1440, 1],
      [1620, 1.5],
    ] as const) {
      for (const awayM of [250, 400, 900, 2600]) seen(awayM, heightPx, perPx);
    }
    assert.equal(seen(2600, 760, 1), whole, 'and from far off its light is whole');
  });

  it('draws a small bolt’s light in where the picture holds it small, and cuts none of it', () => {
    const { call } = composite('stormMaterial', ABOVE)([0.5, 0.5]);
    const fall = (d: number, reach: number): number => call.echoesArcFall!(d, reach) as number;
    const [whole, great] = STRIKE.REACH_M;
    for (const share of [0.15, 0.4, 0.8]) {
      for (const out of [0, 0.1, 0.3, 0.6, 0.95, 1]) {
        const [held, free] = [fall(out * whole * share, whole * share), fall(out * whole, whole)];
        assert.ok(Math.abs(held - free) < 1e-9, `${held} and ${free}, ${out} of the way`);
      }
    }
    // A great one's goes on further, and is no wider at its heart.
    assert.ok(fall(50, great) < 0.5 && fall(50, great) > fall(50, whole));
  });

  it('bends the floor under a ring of sound, and no hull, and nothing at its rim', () => {
    const bend = (at: number[]): number => {
      const { call } = composite('stormMaterial', ABOVE)([0.5, 0.5]);
      return Math.hypot(...(call.echoesStormBend!(at) as number[]));
    };
    storm(20);
    // One ring, near the edge: it dies short of the rim, so it never draws the edge inward.
    STORM_UNIFORMS.uStormRings.value = 1;
    STORM_UNIFORMS.uStormRing.value[0]!.set(MIDDLE.x + 500, MIDDLE.z, 200, 1);
    const on = (r: number, up = 0): number[] => [
      MIDDLE.x + 500 + Math.cos(2) * r,
      FLOOR_Y + up,
      MIDDLE.z + Math.sin(2) * r,
    ];
    assert.ok(bend(on(190)) > 1e-4, 'its crest bends the floor');
    assert.equal(bend(on(190, CHARGE.UP_M[1] + 1)), 0, 'and no hull over it');
    assert.equal(bend(on(200 + RING.WAVE_M * 2)), 0, 'nor what it has not come to');
    for (const past of [RING.DIES[1], 1, 1.2]) {
      STORM_UNIFORMS.uStormRing.value[0]!.set(MIDDLE.x + R * past - 190, MIDDLE.z, 200, 1);
      assert.equal(bend([MIDDLE.x + R * past, FLOOR_Y, MIDDLE.z]), 0, `at ${past} of the radius`);
    }
  });

  it('draws a ring of sound no larger on the page than it is from home, its bend and its light', () => {
    storm(20);
    STORM_UNIFORMS.uStormArcs.value = 0;
    STORM_UNIFORMS.uStormFlood.value[0]!.z = STORM_UNIFORMS.uStormNow.value[0]!.z = 0;
    for (const stand of STORM_UNIFORMS.uStormStand.value) stand.z = 0;
    STORM_UNIFORMS.uStormRings.value = 1;
    STORM_UNIFORMS.uStormRing.value[0]!.set(MIDDLE.x, MIDDLE.z, 200, 1);
    /** How much of the page its first crest lights half as bright as its brightest, and how far it bends, from so far over it. */
    const onPagePx = (awayM: number, heightPx: number): { wide: number; bends: number } => {
      const crest = new Vector3(MIDDLE.x + 200, FLOOR_Y, MIDDLE.z);
      const eye = crest.clone().add(new Vector3(0, awayM, awayM / 2));
      const onPage = 0.5 * heightPx * looking(eye).projectionMatrix.elements[5]!;
      STORM_UNIFORMS.uStormPagePx.value = onPage;
      const { call } = composite('stormMaterial', eye, crest)([0.5, 0.5]);
      const line = Array.from({ length: 480 }, (_, i) => [
        MIDDLE.x + 170 + i / 8,
        FLOOR_Y,
        MIDDLE.z,
      ]);
      const lit = line.map((at) =>
        sum(call.echoesStormOnWorld!([0.02, 0.024, 0.022], 1, at, [0, 1, 0]) as number[])
      );
      const bent = line.map((at) => {
        const [across, down] = call.echoesStormBend!(at) as number[];
        return Math.hypot(across! * (16 / 9), down!) * heightPx;
      });
      const most = Math.max(...lit);
      assert.ok(most > 0);
      const half = lit.filter((light) => light >= most / 2).length / 8;
      return { wide: (half * onPage) / awayM, bends: Math.max(...bent) };
    };
    const home = onPagePx(900, 760);
    assert.ok(
      home.wide > 4 && home.wide < RING.WAVE_M * HOME_PX_PER_M,
      `${home.wide} px from home`
    );
    assert.ok(home.bends > 10, `${home.bends} px from home`);
    for (const [awayM, heightPx] of [
      [250, 760],
      [250, 1440],
      [900, 1440],
    ] as const) {
      const near = onPagePx(awayM, heightPx);
      const from = `from ${awayM} m in ${heightPx}`;
      assert.ok(near.wide < home.wide * 1.2, `${near.wide} px ${from}, ${home.wide} from home`);
      assert.ok(near.bends < home.bends * 1.2, `${near.bends} px ${from}, ${home.bends} from home`);
    }
    const far = onPagePx(2600, 760);
    assert.ok(
      far.wide < home.wide / 2 && far.bends < home.bends / 2,
      'and from far off it is itself'
    );
  });
});

describe('the bank along a storm’s edge', () => {
  const program = glslProgram(`uniform vec4 gl_FragCoord;\n${STORM_BANK_FRAGMENT}`);
  /** What the bank's own program draws at a point of the frame, over the level floor. */
  const bank = (storms: Storms, camera: PerspectiveCamera, uv: number[], read = noise) => {
    const unproject = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
    const { call, out } = program({
      ...boundAll(storms.bank.material.uniforms),
      tDepth: (at) => [floorUnder(camera, at).depth, 0, 0, 1],
      tStormNoise: read,
      tSearchGround: () => [FLOOR_Y, 0, 0, 1],
      uSearchMap: MAP_M,
      uInvViewProj: unproject.elements,
      uEye: camera.position.toArray(),
      uReachM: 0,
      vUv: uv,
      gl_FragCoord: [uv[0]! * 640, uv[1]! * 380, 0, 1],
    });
    call.main!();
    const [r, g, b, through] = out().gl_FragColor as number[];
    return { light: r! + g! + b!, through: through! };
  };
  /** Straight down on a place of the storm. */
  const over = (storms: Storms, at: number[], read = noise) => {
    const camera = looking(new Vector3(at[0]!, FLOOR_Y + 900, at[2]! + 0.5), new Vector3(...at));
    return bank(storms, camera, [0.5, 0.5], read);
  };

  it('stands along the edge, over clear water, and ends with the storm', () => {
    const storms = storm(20, { still: true });
    const at = (r: number): number[] => TURNS.map((turn) => over(storms, round(turn, r)).through);
    for (const through of at(R * (BANK.FROM[0] - 0.05))) assert.equal(through, 1, 'clear water');
    const stands = at(R * 0.94);
    assert.ok(stands.filter((through) => through < 0.9).length > TURNS.length * 0.6, `${stands}`);
    for (const past of [1, 15, 300]) {
      for (const through of at(R + past)) assert.equal(through, 1, `${past} m past the rim`);
    }
  });

  it('leaves what stands in it a shape, from every side', () => {
    const storms = storm(20, { still: true });
    let least = 1;
    for (const eye of [ABOVE, LOW, new Vector3(...round(0.4, R * 0.94, 40))]) {
      for (const uv of GRID) {
        const { light, through } = bank(storms, looking(eye), uv);
        assert.ok(Number.isFinite(light) && light >= 0, `${uv}`);
        assert.ok(through <= 1);
        least = Math.min(least, through);
      }
    }
    assert.ok(least >= BANK.THROUGH - 1e-6 && least < BANK.THROUGH + 0.05, `${least} let through`);
  });

  it('boils where it stands, and states no current', () => {
    /** Every place its noise is read at, back out of the turn it is read through. */
    const reads = (t: number): number[][] => {
      const at: number[][] = [];
      const storms = storm(t);
      STORM_UNIFORMS.uStormArcs.value = 0;
      over(storms, round(1, R * 0.94), (uvw) => {
        const [x, y, z] = uvw.map((c) => c * SIDE);
        at.push([0.36 * x! - 0.8 * y! + 0.48 * z!, -0.8 * x! + 0.6 * z!]);
        return [0.6, 0, 0, 1];
      });
      return at;
    };
    const [now, later] = [reads(20), reads(23)];
    assert.ok(now.length > 10 && now.length === later.length);
    // The smoothing inside a texel moves a read by under one of them, whichever way it climbs.
    for (const [i, [x, z]] of now.entries()) {
      assert.ok(Math.hypot(x! - later[i]![0]!, z! - later[i]![1]!) < 1.2, `read ${i}`);
    }
  });
});

describe('a crystal stand in a storm', () => {
  afterEach(() => {
    STORM_UNIFORMS.uStorms.value = 0;
  });
  const program = glslProgram(STORM_SHAKE_GLSL);
  const shaken = (at: number[], stands: number[]): number[] => {
    const { uStormAt, uStormNow, uStorms, uStormShake } = STORM_UNIFORMS;
    return program(boundAll({ uStormAt, uStormNow, uStorms, uStormShake })).call.echoesStormShaken!(
      at,
      stands
    ) as number[];
  };

  it('shakes at its tip and stands on its foot, inside a storm and nowhere else', () => {
    const [within, without] = [
      [MIDDLE.x + 300, MIDDLE.z],
      [MIDDLE.x + R + 1, MIDDLE.z],
    ];
    const tip = [1, CRYSTAL_TALL_M, 2];
    let most = 0;
    for (let t = 20; t < 21; t += 1 / 60) {
      storm(t);
      const [x, y, z] = shaken(tip, within);
      most = Math.max(most, Math.abs(x! - tip[0]!), Math.abs(z! - tip[2]!));
      assert.equal(y, tip[1]);
      assert.deepEqual(shaken([1, 0, 2], within), [1, 0, 2], 'its foot');
      assert.deepEqual(shaken(tip, without), tip, 'past the rim');
    }
    const { SHAKE_M } = HIGH_GRAPHICS.STORM;
    assert.ok(most > 0.95 * SHAKE_M && most <= SHAKE_M, `${most} m`);
    STORM_UNIFORMS.uStorms.value = 0;
    assert.deepEqual(shaken(tip, within), tip, 'with no storm in the frame');
  });

  it('is as tall as its file has it, so a bolt leaves its tip', async () => {
    const slug = 'env-resonance-crystal';
    const file = new URL(`../../../docs/concept-art/models/${slug}.glb`, import.meta.url);
    const { buffer, byteOffset, byteLength } = readFileSync(file);
    const bytes = buffer.slice(byteOffset, byteOffset + byteLength) as ArrayBuffer;
    const { scene } = await new GLTFLoader().parseAsync(bytes, '');
    const { footprintM, swayM } = propSpec(slug)!;
    const { heightM } = buildTemplate(scene, footprintM, swayM, 'standard', 'stand');
    assert.ok(Math.abs(heightM - CRYSTAL_TALL_M) < 0.5, `${heightM} m`);
  });
});

describe('a bolt', () => {
  it('is told whether it may flash, and a small one never may', () => {
    for (const may of [true, false]) {
      let [greats, others] = [0, 0];
      for (let t = WARNING_S; t < WARNING_S + 6; t += 0.1) {
        const { mesh } = (storm(t, { may }).bodies as unknown as { bolts: { mesh: Bolt } }).bolts;
        const told = mesh.material.uniforms.uBoltLight!.value as Float32Array;
        for (let slot = 0; slot < told.length / 2; slot++) {
          if (told[slot * 2]! <= 0) continue;
          const great = slot < GREATS;
          const most = great && may ? STRIKE.PX_PER_M : HOME_PX_PER_M;
          assert.equal(told[slot * 2 + 1], Math.fround(most));
          if (great) greats++;
          else others++;
        }
      }
      assert.ok(greats > 5 && others > 20);
    }
  });

  it('is a line at any distance, thinner where it may not flash', () => {
    const storms = storm(20);
    const bolts = storms.bodies.group.children.find(({ name }) => name === 'storm-bolts') as Bolt;
    const program = glslProgram(
      [
        'attribute vec3 position;',
        'uniform mat4 viewMatrix;',
        'uniform mat4 projectionMatrix;',
        bolts.material.vertexShader,
      ].join('\n')
    );
    const camera = looking(ABOVE);
    /** How far from a bolt's middle to the side of its heart, drawn so large at the most, in the canvas's pixels. */
    const heartPx = (awayM: number, heightPx: number, most: number): number => {
      const { call, out } = program({
        ...boundAll(bolts.material.uniforms),
        uBoltLight: [[1, most]],
        uPxPerM: 0.5 * heightPx * camera.projectionMatrix.elements[5]!,
        viewMatrix: new Matrix4().elements,
        projectionMatrix: camera.projectionMatrix.elements,
        position: [0, 0, -awayM],
        aPrev: [-4, 0, -awayM],
        aNext: [4, 0, -awayM],
        aLine: [1, STRIKE.WIDE_M, 1],
        aSlot: 0,
      });
      call.main!();
      const [, y, , w] = out().gl_Position as number[];
      return (Math.abs(y! / w!) * heightPx) / 2 / (out().vGlow as number);
    };
    const thin = STRIKE.THIN_PX;
    const perM = 0.5 * 760 * camera.projectionMatrix.elements[5]!;
    for (const most of [HOME_PX_PER_M, STRIKE.PX_PER_M]) {
      const wide = STRIKE.WIDE_M * most;
      for (const heightPx of [760, 1440, 2160]) {
        const px = [30, 120, 250, 900, 2600, 9000].map((awayM) => heartPx(awayM, heightPx, most));
        for (const one of px) assert.ok(one > thin - 1e-6 && one < wide + 1e-6, `${px}`);
        assert.ok(Math.abs(px[0]! - wide) < 1e-6 && Math.abs(px[5]! - thin) < 1e-6, `${px}`);
      }
      // From home it is as wide as it is.
      assert.ok(Math.abs(heartPx(910, 760, most) - (STRIKE.WIDE_M * perM) / 910) < 1e-6);
    }
  });
});

describe('the debris in a storm', () => {
  const program = glslProgram(
    [
      'attribute vec3 position;',
      'attribute vec3 normal;',
      'uniform mat4 viewMatrix;',
      'uniform mat4 projectionMatrix;',
      SHARD_VERTEX,
    ].join('\n')
  );
  /** The middle of each of the first storm's pieces, or null where one is not there. */
  const pieces = (t: number, level = 1) => {
    const storms = storm(t);
    STORM_UNIFORMS.uStormAt.value[0]!.w = level;
    const debris = storms.bodies.group.children.find(({ name }) => name === 'storm-shards') as Mesh<
      BufferGeometry,
      ShaderMaterial
    >;
    const [own, of] = ['aShard', 'aStorm'].map((name) => debris.geometry.getAttribute(name)!);
    const uniforms = boundAll(debris.material.uniforms);
    return Array.from({ length: SHARDS.EACH }, (_, i) => {
      const { call, out } = program({
        ...uniforms,
        position: [0, 0, 0],
        normal: [0, 1, 0],
        viewMatrix: new Matrix4().elements,
        projectionMatrix: new Matrix4().elements,
        tSearchGround: () => [FLOOR_Y, 0, 0, 1],
        uSearchMap: MAP_M,
        aShard: [own!.getX(i), own!.getY(i), own!.getZ(i), own!.getW(i)],
        aStorm: of!.getX(i),
      });
      call.main!();
      const clip = out().gl_Position as number[];
      const nowhere = clip.every((c, k) => c === [2, 2, 2, 1][k]);
      return nowhere ? null : { at: out().vAt as number[], sizeM: own!.getW(i) };
    });
  };

  it('hangs where it is, and goes nowhere', () => {
    const [now, ...later] = [14, 17.3, 25, 38].map((t) => pieces(t));
    assert.ok(now!.filter((piece) => piece !== null).length > SHARDS.EACH * 0.8);
    for (const other of later) {
      for (const [i, piece] of now!.entries()) {
        if (piece === null) continue;
        const [x, , z] = other[i]!.at;
        const gone = Math.hypot(x! - piece.at[0]!, z! - piece.at[2]!);
        assert.ok(gone < 3 * SHARDS.STARTS_M, `piece ${i} went ${gone} m`);
      }
    }
  });

  it('comes up off the floor as the storm gathers, and out of nowhere else', () => {
    const seen = new Set<number>();
    for (let level = 0.02; level <= 1; level += 0.02) {
      for (const [i, piece] of pieces(6, level).entries()) {
        if (piece === null || seen.has(i)) continue;
        seen.add(i);
        assert.ok(piece.at[1]! - FLOOR_Y < 10, `piece ${i} began ${piece.at[1]! - FLOOR_Y} m up`);
      }
    }
    assert.ok(seen.size > SHARDS.EACH * 0.8);
  });

  it('hangs inside the storm, and nothing big enough to hide a hull hangs high', () => {
    // The smallest a player orders: a deck's craft go where their carrier sends them.
    const kinds = Object.keys(HULL_LENGTH_M).map(Number) as UnitKind[];
    const craft = new Set(kinds.map((kind) => statsFor(kind).flight?.craft));
    const hulls = kinds.filter((kind) => !craft.has(kind));
    const smallest = Math.min(...hulls.map((kind) => HULL_LENGTH_M[kind]));
    for (const piece of pieces(20)) {
      if (piece === null) continue;
      const [x, y, z] = piece.at;
      assert.ok(Math.hypot(x! - MIDDLE.x, z! - MIDDLE.z) < R * 0.95);
      if (y! - FLOOR_Y > 60) {
        assert.ok(piece.sizeM < smallest / 3, `${piece.sizeM} m beside a hull of ${smallest}`);
      }
    }
  });
});
