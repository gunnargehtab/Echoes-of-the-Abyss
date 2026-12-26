/**
 * The mission border in the continuous world — docs/world-map.md §7.4 (#1461).
 *
 * Three rules share one rectangle: the focus is clamped to it and the eye is
 * not; only the exterior fades; the exterior takes no orders. These hold the
 * pilot view to each, the apron's data to the seam it promises, and a view
 * drawn alone to everything it did before.
 */

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { DoubleSide, Mesh, MeshBasicMaterial, ShaderLib } from 'three';
import {
  Biome,
  Faction,
  SORROWGATE_GROUND,
  SORROWGATE_REGION,
  WORLD,
  detailGround,
  detailOwner,
  detailRect,
  exteriorFade,
  paintGround,
} from '@echoes/shared';
import {
  createHost,
  HeadlessApplication,
  HeadlessWebGLRenderer,
  pumpAnimationFrames,
} from './support/headless.ts';
import { cannedMap, cannedSnapshot } from './support/cannedMatch.ts';
import { EchoRenderer, type RendererCallbacks } from '../src/game/EchoRenderer.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { buildHeightGrid } from '../src/game/perspectiveTerrain.ts';
import { VEIL_FLOOR_RGB } from '../src/game/acousticVeil.ts';
import {
  DETAIL_OWNER_GLSL,
  EXTERIOR_FADE_GLSL,
  assignRivals,
  detailRival,
  installOverviewShading,
  stepBorderStrength,
  apronFrame,
  apronMesh,
  missionCells,
  paddedTerrain,
} from '../src/game/worldBorder.ts';
import { overviewSkin } from '../src/game/worldOverview.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';

/**
 * Sorrowgate's size, 20 × 16 cells of 250 m, with a trench along the south,
 * as its room sends it: naming its region (#1460).
 */
function pilotTerrain(): TerrainPayload & { region?: string } {
  const cols = 20;
  const rows = 16;
  const biomes = new Array<number>(cols * rows).fill(Biome.CoralRuins);
  const floor = new Array<number>(cols * rows).fill(1600);
  const ceiling = new Array<number>(cols * rows).fill(0);
  for (let col = 0; col < cols; col++) {
    for (let row = 12; row < rows; row++) {
      biomes[row * cols + col] = Biome.AbyssalTrench;
      floor[row * cols + col] = 2400;
    }
    floor[col] = 340;
  }
  return { cols, rows, cellM: 250, biomes, floor, ceiling, region: 'sorrowgate' };
}

const probe = () =>
  (
    globalThis as unknown as {
      window: {
        __perspectiveProbe: () => {
          focus: { xM: number; zM: number };
          eye: { xM: number; zM: number; depthM: number };
        };
      };
    }
  ).window.__perspectiveProbe();

const views: PerspectiveView[] = [];
function mountView(placed: boolean): { view: PerspectiveView; gl: HeadlessWebGLRenderer } {
  const gl = new HeadlessWebGLRenderer();
  const view = new PerspectiveView('sorrowgate', placed ? SORROWGATE_REGION : null);
  views.push(view);
  const host = createHost(1280, 720) as unknown as HTMLElement;
  assert.equal(
    view.mount(host, () => gl.asRenderer(), gl.environment),
    true
  );
  view.setTerrain(pilotTerrain());
  view.setActive(true);
  pumpAnimationFrames();
  return { view, gl };
}

afterEach(() => {
  for (const view of views.splice(0)) view.destroy();
});

describe("the apron: the region's authored surround (#1457)", () => {
  it("is §7.3's detail rectangle, ten cells round Sorrowgate", () => {
    const { rect, pads } = apronFrame(SORROWGATE_REGION, 250);
    assert.deepEqual(rect, { x: -2_500, y: -2_500, widthM: 10_000, heightM: 9_000 });
    assert.deepEqual(pads, { west: 10, north: 10, east: 10, south: 10 });
    const surround = detailGround(SORROWGATE_REGION)!;
    assert.equal(surround.cols, 40);
    assert.equal(surround.rows, 36);
  });

  it('pastes the live mission into the surround, and never writes the surround', () => {
    const mission = pilotTerrain();
    const pads = { west: 10, north: 10, east: 10, south: 10 };
    const surround = detailGround(SORROWGATE_REGION)!;
    const baseline = Array.from(surround.floor);
    const padded = paddedTerrain(mission, pads, surround)!;
    assert.equal(padded.cols, 40);
    assert.equal(padded.rows, 36);
    for (let row = 0; row < padded.rows; row++) {
      for (let col = 0; col < padded.cols; col++) {
        const to = row * 40 + col;
        const inside = row >= 10 && row < 26 && col >= 10 && col < 30;
        const from = (row - 10) * mission.cols + col - 10;
        assert.equal(padded.floor[to], inside ? mission.floor[from] : surround.floor[to]);
        assert.equal(padded.biomes[to], inside ? mission.biomes[from] : surround.biomes[to]);
        assert.equal(padded.ceiling[to], inside ? mission.ceiling[from] : surround.ceiling[to]);
      }
    }
    assert.deepEqual(Array.from(surround.floor), baseline, 'the baseline is as it was');
    assert.equal(
      paddedTerrain(mission, { ...pads, west: 9 }, surround),
      null,
      'a grid that does not fit is refused, not cropped'
    );
  });

  it("cuts the mission back out whole: the map's baseline from its region's detail (#1491)", () => {
    const mission = pilotTerrain();
    const pads = { west: 10, north: 10, east: 10, south: 10 };
    const cut = missionCells(paddedTerrain(mission, pads, detailGround(SORROWGATE_REGION)!)!, pads);
    assert.deepEqual(
      [cut.cols, cut.rows, cut.cellM, cut.biomes, cut.floor, cut.ceiling],
      [mission.cols, mission.rows, mission.cellM, mission.biomes, mission.floor, mission.ceiling]
    );
    const detail = detailGround(SORROWGATE_REGION)!;
    const map = paintGround(SORROWGATE_GROUND);
    const baseline = missionCells(
      {
        ...detail,
        biomes: [...detail.biomes],
        floor: [...detail.floor],
        ceiling: [...detail.ceiling],
      },
      apronFrame(SORROWGATE_REGION, detail.cellM).pads
    );
    assert.deepEqual(
      [baseline.cols, baseline.rows, baseline.biomes, baseline.floor, baseline.ceiling],
      [map.cols, map.rows, [...map.biomes], [...map.floor], [...map.ceiling]],
      "the map's own cells, the ground its session opens on"
    );
  });

  it('meets the mission mesh on its edge exactly, and draws nothing inside it', () => {
    const mission = pilotTerrain();
    const pads = { west: 10, north: 10, east: 10, south: 10 };
    const padded = paddedTerrain(mission, pads, detailGround(SORROWGATE_REGION)!)!;
    const missionGrid = buildHeightGrid(mission);
    const mesh = apronMesh(buildHeightGrid(padded), missionGrid, pads, 250);
    // 160 × 144 quads in the detail rectangle, less the mission's 80 × 64.
    assert.equal(mesh.triangles, (160 * 144 - 80 * 64) * 2);
    const at = (i: number) => ({
      x: mesh.positions[i * 3]!,
      y: mesh.positions[i * 3 + 1]!,
      z: mesh.positions[i * 3 + 2]!,
    });
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const [a, b, c] = [at(mesh.indices[t]!), at(mesh.indices[t + 1]!), at(mesh.indices[t + 2]!)];
      const cx = (a.x + b.x + c.x) / 3;
      const cz = (a.z + b.z + c.z) / 3;
      assert.ok(cx < 0 || cx > 5_000 || cz < 0 || cz > 4_000, `triangle inside at ${cx}, ${cz}`);
    }
    // Every vertex on the mission's edge carries the mission grid's own height.
    let seam = 0;
    for (let i = 0; i < mesh.positions.length / 3; i++) {
      const { x, y, z } = at(i);
      const onEdge = (x === 0 || x === 5_000 || z === 0 || z === 4_000) && x >= 0 && x <= 5_000;
      if (!onEdge || z < 0 || z > 4_000) continue;
      const ix = Math.round(x / missionGrid.stepM);
      const iz = Math.round(z / missionGrid.stepM);
      assert.equal(y, missionGrid.y[iz * missionGrid.vertsX + ix], `seam at ${x}, ${z}`);
      seam++;
    }
    assert.equal(seam, 2 * 81 + 2 * 63, 'the whole perimeter, once per vertex');
  });

  it('states the fade in GLSL at the same W the contract holds', () => {
    assert.match(
      EXTERIOR_FADE_GLSL,
      new RegExp(`smoothstep\\(0\\.0, ${WORLD.FADE_M}\\.0, echoesExteriorDistance\\(p\\)\\)`)
    );
    assert.match(
      EXTERIOR_FADE_GLSL,
      /return length\(max\(max\(lo - p, p - hi\), vec2\(0\.0\)\)\);/
    );
    // GLSL's smoothstep is 3t² − 2t³, which is the contract's curve.
    const glsl = (d: number) => {
      const t = Math.min(1, Math.max(0, d / WORLD.FADE_M));
      return 1 - t * t * (3 - 2 * t);
    };
    for (const d of [0, 250, 1_000, 1_999, 2_000, 4_000]) assert.equal(glsl(d), exteriorFade(d));
  });
});

/**
 * Two details drawn together (#1528, docs/world-map.md §7.3): each mesh
 * discards the cells the other owns by place, so every shared cell is drawn
 * once, by the region `detailOwner` names.
 */
describe('two details sharing cells', () => {
  const east = {
    id: 'east',
    mapId: 'sorrowgate',
    x: 24_000,
    y: 41_000,
    widthM: 4_000,
    heightM: 3_000,
  };
  const over = { ...east, id: 'over', x: 21_500 };

  /** `DETAIL_OWNER_GLSL`'s predicate, read off one mesh's uniforms, in scene metres. */
  function rivalOwns(rival: ReturnType<typeof detailRival>, x: number, y: number): boolean {
    if (rival.uRival.value < 0.5) return false;
    const cell = WORLD.DETAIL_CELL_M;
    const c = [(Math.floor(x / cell) + 0.5) * cell, (Math.floor(y / cell) + 0.5) * cell];
    const [rx, ry, rw, rh] = rival.uRivalDetailRect.value;
    if (c[0]! < rx! || c[1]! < ry!) return false;
    if (c[0]! >= rx! + rw! || c[1]! >= ry! + rh!) return false;
    const distance = ([x0, y0, w, h]: number[]) =>
      Math.hypot(
        Math.max(x0! - c[0]!, 0, c[0]! - (x0! + w!)),
        Math.max(y0! - c[1]!, 0, c[1]! - (y0! + h!))
      );
    const own = distance(rival.uOwnMapRect.value);
    const theirs = distance(rival.uRivalMapRect.value);
    return theirs < own || (theirs === own && rival.uRival.value > 1.5);
  }

  for (const [name, other] of [
    ['two surrounds', east],
    ['a patch over a patch', over],
  ] as const) {
    it(`draws every shared cell once, by its owner: ${name}`, () => {
      const home = SORROWGATE_REGION;
      const drawn = [
        { region: home, rival: detailRival() },
        { region: other, rival: detailRival() },
      ];
      assignRivals(drawn, home);
      const a = detailRect(home);
      const b = detailRect(other);
      let shared = 0;
      const cell = WORLD.DETAIL_CELL_M;
      for (
        let y = Math.max(a.y, b.y) + cell / 2;
        y < Math.min(a.y + a.heightM, b.y + b.heightM);
        y += cell
      ) {
        for (
          let x = Math.max(a.x, b.x) + cell / 2;
          x < Math.min(a.x + a.widthM, b.x + b.widthM);
          x += cell
        ) {
          const owner = detailOwner([home, other], { x, y })!;
          const keeps = drawn.filter((d) => !rivalOwns(d.rival, x - home.x, y - home.y));
          assert.deepEqual(
            keeps.map((d) => d.region.id),
            [owner.id],
            `cell at ${x}, ${y}`
          );
          shared++;
        }
      }
      assert.ok(shared > 0, 'the pair shares cells');
    });
  }

  it('leaves a detail drawn alone whole, and states the rule in GLSL', () => {
    const alone = { region: SORROWGATE_REGION, rival: detailRival() };
    assignRivals([alone], SORROWGATE_REGION);
    assert.equal(alone.rival.uRival.value, 0);
    assert.deepEqual(alone.rival.uOwnMapRect.value, [0, 0, 5_000, 4_000]);
    assert.match(DETAIL_OWNER_GLSL, /return rival < own \|\| \(rival == own && uRival > 1\.5\);/);
    assert.match(DETAIL_OWNER_GLSL, new RegExp(`floor\\(p / ${WORLD.DETAIL_CELL_M}\\.0\\)`));
  });
});

/**
 * The session's ground on its region (#1460, docs/world-map.md §7.1, §7.3):
 * the room names where its ground stands, a live change is the session's
 * overlay and never the atlas's, and the overlay goes when the session does.
 */
describe("the session's ground on its region (#1460)", () => {
  type Internals = {
    apron: { mesh: Mesh | null; terrain: TerrainPayload } | null;
    surround: { floor: Uint16Array } | null;
    terrainMesh: Mesh | null;
    overview: { holes: string } | null;
    scene: { children: unknown[] };
  };
  const internals = (view: PerspectiveView) => view as unknown as Internals;
  /**
   * Three cells of the arch's row (row 8) gone to rock as the beat writes it:
   * a ceiling below the floor admits nothing (`backend/src/sim/terrain.ts`).
   */
  const LIVE_FLOOR_M = 1_000;
  const COLLAPSE = [165, 166, 167].map((index) => ({
    index,
    floorM: LIVE_FLOOR_M,
    ceilingM: LIVE_FLOOR_M + 1,
    biome: Biome.CoralRuins,
  }));
  /** A padded index for a mission cell: ten cells of surround on every side. */
  const padded = (index: number) => (Math.floor(index / 20) + 10) * 40 + (index % 20) + 10;

  it('pastes the ground into the region only when the room names that region', () => {
    const { view } = mountView(true);
    assert.equal(Boolean(internals(view).apron?.mesh), true, 'named: the surround is drawn');
    for (const region of [undefined, 'elsewhere']) {
      view.setTerrain({ ...pilotTerrain(), region });
      pumpAnimationFrames();
      // Booleans, not the objects: a failure would print a whole scene graph.
      assert.equal(internals(view).apron === null, true, `region ${String(region)}: no surround`);
      // Still the mission's own metres: the room's ground is drawn, just not placed.
      assert.equal(internals(view).terrainMesh !== null, true);
    }
    view.setTerrain(pilotTerrain());
    pumpAnimationFrames();
    assert.equal(Boolean(internals(view).apron?.mesh), true, 'named again: drawn again');
  });

  it('carries a collapse into the session overlay, never into the baseline', () => {
    const { view } = mountView(true);
    const baseline = Array.from(detailGround(SORROWGATE_REGION)!.floor);
    view.applyGround(COLLAPSE);
    pumpAnimationFrames();
    const apron = internals(view).apron!;
    for (const { index } of COLLAPSE) {
      assert.equal(
        apron.terrain.floor[padded(index)],
        LIVE_FLOOR_M,
        'the overlay has the live cell'
      );
      assert.notEqual(baseline[padded(index)], LIVE_FLOOR_M, 'the atlas has its own');
    }
    assert.deepEqual(Array.from(internals(view).surround!.floor), baseline, "the view's baseline");
    assert.deepEqual(Array.from(detailGround(SORROWGATE_REGION)!.floor), baseline, 'the atlas');
  });

  it('lets the session ground go whole, and takes the live ground back from the room', () => {
    const { view } = mountView(true);
    view.applyGround(COLLAPSE);
    pumpAnimationFrames();
    const before = internals(view).scene.children.length;
    assert.notEqual(internals(view).overview!.holes, '[]', 'the session cut its detail out');
    const mission = internals(view).terrainMesh;
    const apron = internals(view).apron!.mesh;
    view.clearTerrain();
    pumpAnimationFrames();
    const scene = internals(view).scene.children;
    assert.equal(internals(view).terrainMesh === null, true, 'the mission mesh is gone');
    assert.equal(internals(view).apron === null, true, 'and its surround');
    assert.ok(!scene.includes(mission) && !scene.includes(apron), 'neither mesh is drawn');
    assert.ok(scene.length < before, 'the scene is smaller by them');
    assert.equal(internals(view).overview!.holes, '[]', 'the overview is whole again');
    // A reconnection after the fall: the room re-sends the live ground, and
    // that is what is drawn, never the atlas's arch.
    const live = pilotTerrain();
    for (const cell of COLLAPSE) {
      live.floor[cell.index] = cell.floorM;
      live.ceiling[cell.index] = cell.ceilingM;
    }
    view.setTerrain(live);
    pumpAnimationFrames();
    for (const { index } of COLLAPSE) {
      assert.equal(internals(view).apron!.terrain.floor[padded(index)], LIVE_FLOOR_M);
    }
  });

  it('reads a click in mission metres, placed or not', () => {
    const placed = mountView(true).view;
    const alone = mountView(false).view;
    for (const view of [placed, alone]) {
      view.home();
      view.focusWorld(2_500, 2_000, 3_000);
      pumpAnimationFrames();
      const at = view.projectPoint(1_250, 1_500, null);
      const ground = view.resolveGround(at.x, at.y);
      assert.ok(Math.hypot(ground.x - 1_250, ground.y - 1_500) < 30, `${ground.x}, ${ground.y}`);
    }
  });
});

describe('the ramp: §7.4 fades the border in over 0.8 s', () => {
  it('comes in and goes out linearly, and at once under reduced motion', () => {
    assert.equal(WORLD.FADE_RAMP_S, 0.8);
    assert.equal(stepBorderStrength(0, 1, 400, false), 0.5);
    assert.equal(stepBorderStrength(0.5, 1, 400, false), 1);
    assert.equal(stepBorderStrength(1, 1, 5_000, false), 1, 'and holds');
    assert.equal(stepBorderStrength(1, 0, 200, false), 0.75);
    assert.equal(stepBorderStrength(0.1, 0, 800, false), 0);
    assert.equal(stepBorderStrength(0, 1, 16, true), 1, 'a cut under reduced motion');
    assert.equal(stepBorderStrength(1, 0, 16, true), 0);
  });
});

describe('the pilot view at its border', () => {
  it('draws the apron with the fade, keeps the rim and drops the skirt', () => {
    const placed = mountView(true).view;
    const alone = mountView(false).view;
    const skirt = (view: PerspectiveView) =>
      (
        view as unknown as { terrainDressing: { children: unknown[] } }
      ).terrainDressing.children.some(
        (child) =>
          child instanceof Mesh &&
          child.material instanceof MeshBasicMaterial &&
          child.material.side === DoubleSide &&
          child.material.color.getHex() === 0x040a12
      );
    assert.equal(skirt(placed), false, 'the pilot has no wall');
    assert.equal(skirt(alone), true, 'a mission drawn alone keeps its skirt');
    const apron = (view: PerspectiveView) =>
      (view as unknown as { apron: { mesh: Mesh | null } | null }).apron?.mesh ?? null;
    const mesh = apron(placed);
    assert.ok(mesh !== null, 'the exterior is drawn');
    assert.equal(apron(alone), null);
    // The fade's program, with the tutorial's ground surface chained after it,
    // then the distance grade the tutorial's ground ships with (#2265).
    assert.equal(
      (mesh.material as MeshBasicMaterial).customProgramCacheKey(),
      'echoes-world-border-7:sorrowgate-ground-2:arch-distance-grade-1'
    );
  });

  it('holds the focus inside the mission under every verb', () => {
    const { view } = mountView(true);
    const inside = () => {
      const { focus } = probe();
      assert.ok(focus.xM >= 0 && focus.xM <= 5_000, `focus x ${focus.xM}`);
      assert.ok(focus.zM >= 0 && focus.zM <= 4_000, `focus z ${focus.zM}`);
    };
    const camera = (
      globalThis as unknown as {
        window: { __perspectiveCamera: (x: number, z: number, d?: number) => void };
      }
    ).window.__perspectiveCamera;
    const verbs: Array<[string, () => void]> = [
      ['focusWorld past the west', () => view.focusWorld(-9_000, 2_000)],
      ['focusWorld past the south-east', () => view.focusWorld(12_000, 15_000, 900)],
      ['drag far east', () => view.panBy(-1e5, 0)],
      ['drag far north', () => view.panBy(0, 1e5)],
      ['zoom about a corner', () => view.zoomAt(0, 0, 0.4)],
      ['orbit', () => view.orbitBy(400, -80)],
      ['raise the focus', () => view.raiseFocusBy(800)],
      ['the probe', () => camera(-5_000, 9_000, 800)],
      ['home', () => view.home()],
      ['fit', () => view.fitToMap()],
    ];
    for (const [, verb] of verbs) {
      verb();
      pumpAnimationFrames();
      inside();
    }
  });

  it('lets the eye orbit out over the apron, clear of its ground', () => {
    const { view } = mountView(true);
    // The focus on the trench floor at the south edge (2,400 m), the eye low and
    // 600 m out over the surround's districts (1,600 m), west of the Commit's
    // basin, 800 m higher: clearance read off the mission's edge cell would
    // leave the eye in rock.
    const camera = (
      globalThis as unknown as {
        window: {
          __perspectiveCamera: (x: number, z: number, d: number, aim: { pitchDeg: number }) => void;
        };
      }
    ).window.__perspectiveCamera;
    camera(750, 3_990, 600, { pitchDeg: 10 });
    pumpAnimationFrames();
    const { eye, focus } = probe();
    assert.ok(focus.zM <= 4_000, 'the focus is on mission ground');
    assert.ok(eye.zM > 4_200, `the eye is out over the apron, at z ${eye.zM}`);
    const ground = view.seabedDepthAt(eye.xM, eye.zM);
    assert.ok(ground < 2_000, `the ground under it is the apron's, ${ground} m`);
    // 25 m of clearance, less the metre the probe's rounding of the eye costs.
    assert.ok(eye.depthM <= ground - 24, `eye at ${eye.depthM} m, apron ground at ${ground} m`);
  });

  it('refuses a click past the edge, and only in the pilot', () => {
    const placed = mountView(true).view;
    placed.home();
    placed.focusWorld(2_500, 3_000, 4_000);
    pumpAnimationFrames();
    const out = placed.projectPoint(2_500, 4_900, null);
    const inn = placed.projectPoint(2_500, 2_000, null);
    assert.ok(out.visible && inn.visible, 'both points are on screen');
    assert.equal(placed.refusesPick(out.x, out.y), true, 'the exterior takes no orders');
    assert.equal(placed.refusesPick(inn.x, inn.y), false, 'the mission does');

    // At every tilt: under level the test for empty water used to answer first,
    // and a click on ground past the edge ordered onto mission ground behind it.
    for (const pitchDeg of [8, 4, 0]) {
      placed.aimFrame(
        { xM: 2_500, yM: 3_800, distanceM: 400, yawDeg: 180, pitchDeg },
        placed.seabedDepthAt(2_500, 3_800) - 300
      );
      pumpAnimationFrames();
      assert.equal(placed.looksPastGround, true);
      // On the surround's own trench floor, past the focus plane from the eye.
      const past = placed.projectPoint(2_500, 4_450, 2_400);
      assert.ok(past.visible, `the premise: ground past the edge is in view at ${pitchDeg}`);
      assert.equal(placed.refusesPick(past.x, past.y), true, `it takes an order at ${pitchDeg}`);
    }

    const alone = mountView(false).view;
    alone.home();
    alone.focusWorld(2_500, 3_000, 4_000);
    pumpAnimationFrames();
    const past = alone.projectPoint(2_500, 4_900, null);
    assert.equal(alone.refusesPick(past.x, past.y), false, 'a view drawn alone still clamps');
  });

  it('gives no order for a right click past the edge, and one inside it', async () => {
    const { view } = mountView(true);
    const orders: string[] = [];
    const callbacks = new Proxy(
      {},
      {
        get: (_target, name) => (): void => {
          if (String(name).endsWith('Order')) orders.push(String(name));
        },
      }
    ) as RendererCallbacks;
    const app = new HeadlessApplication();
    const chart = new EchoRenderer(callbacks, app.asApplication());
    await chart.init(createHost(1280, 720) as unknown as HTMLElement);
    try {
      chart.setConn(view);
      chart.setTerrain(pilotTerrain());
      chart.setMap(cannedMap());
      chart.setIdentity(0, Faction.Bathyarch);
      view.setIdentity(0, Faction.Bathyarch);
      const snapshot = cannedSnapshot();
      chart.applySnapshot(snapshot);
      view.applySnapshot(snapshot);
      const frame = () => {
        pumpAnimationFrames();
        app.frame();
      };
      const canvas = app.canvas;
      const click = (button: 0 | 2, at: { x: number; y: number }) => {
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button,
            buttons: type === 'pointerdown' ? (button === 2 ? 2 : 1) : 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
          });
        }
        frame();
      };
      const hull = snapshot.units[0]!;
      chart.focusOn(hull.x, hull.y);
      frame();
      click(0, view.projectPoint(hull.x, hull.y, hull.depth));
      // Look at the south edge, with ground on both sides of it on screen.
      view.focusWorld(2_500, 3_000, 4_000);
      frame();
      click(2, view.projectPoint(2_500, 4_900, null));
      assert.deepEqual(orders, [], 'the exterior takes no orders');
      click(2, view.projectPoint(2_500, 2_500, null));
      assert.ok(orders.length > 0, 'and the mission still does');
    } finally {
      chart.destroy();
    }
  });

  it("fades to the backdrop along each ray, from the backdrop's own anchor", async () => {
    const { view } = mountView(true);
    const internals = view as unknown as {
      apron: { mesh: Mesh };
      overview: { mesh: Mesh };
      backdrop: { focusDepthUniform: { value: number } };
    };
    const compile = (material: MeshBasicMaterial) => {
      const shader = {
        uniforms: {} as Record<string, unknown>,
        vertexShader: ShaderLib.basic.vertexShader,
        fragmentShader: ShaderLib.basic.fragmentShader,
      };
      material.onBeforeCompile(shader as never, undefined as never);
      return shader;
    };
    const shader = compile(internals.apron.mesh.material as MeshBasicMaterial);
    const seamOn = shader.uniforms.uSeamOn as { value: number };
    // The skin lands a task after the view mounts, never inside it.
    assert.equal(seamOn.value, 0, 'before the skin has landed');
    await overviewSkin();
    assert.equal(
      shader.uniforms.uFocusDepthM,
      internals.backdrop.focusDepthUniform,
      'the same uniform object the backdrop draws with, not a copy'
    );
    assert.match(shader.fragmentShader, /uFocusDepthM - borderRay\.y \* 2200\.0/);
    assert.match(shader.fragmentShader, /linearToOutputTexel\( vec4\( borderDark/);
    const fog = shader.fragmentShader.indexOf('#include <fog_fragment>');
    assert.ok(fog > 0 && shader.fragmentShader.indexOf('borderFade', fog) > fog, 'after the fog');
    // The surface hook asks the apron's own cell reader, offset into the padded grid.
    assert.match(shader.fragmentShader, /surveyCellAt\(vSurveyXZ\)/);
    assert.match(shader.fragmentShader, /\+ ivec2\( uApronPad \)/);
    // Until the overview's skin lands nothing is drawn past the apron, so its
    // last 500 m go to the backdrop whatever the ramp is doing (#1461); the
    // skin's landing takes the feather off, and the overview never has one.
    assert.match(shader.fragmentShader, /smoothstep\( 2000\.0, 2500\.0, echoesExteriorDistance/);
    assert.match(shader.fragmentShader, /borderFade \*= mix\( borderFeather, 1\.0, uSeamOn \);/);
    const overviewShader = compile(internals.overview.mesh.material as MeshBasicMaterial);
    assert.doesNotMatch(overviewShader.fragmentShader, /borderFeather/);
    assert.match(
      shader.fragmentShader,
      /vec3 seamOverview = texture2D\( uOverviewMap, seamUV \)\.rgb \* diffuse;\s*outgoingLight = mix\( outgoingLight, seamOverview, echoesSeamWeight\( vBorderWorld\.xz \) \* uSeamOn \);\s*#include <opaque_fragment>/
    );
    assert.equal(
      (shader.uniforms.uOverviewMap as { value: unknown }).value,
      (internals.overview.mesh.material as MeshBasicMaterial).map,
      "the overview's own skin, so the two are one colour on the seam"
    );
    assert.equal(seamOn.value, 1, 'once it has landed');
  });

  it('ramps in over real frames, and lands at detach', () => {
    const { view } = mountView(true);
    const strength = () =>
      (view as unknown as { border: { uBorderStrength: { value: number } } }).border.uBorderStrength
        .value;
    view.setReducedMotion(false);
    view.applySnapshot(cannedSnapshot());
    pumpAnimationFrames();
    const start = Date.now();
    while (Date.now() - start < 120) pumpAnimationFrames();
    const part = strength();
    assert.ok(part > 0 && part < 1, `part-way in after a moment, not cut: ${part}`);
    view.detach();
    assert.equal(
      (view as unknown as { borderStrength: number }).borderStrength,
      1,
      'detached, the ramp lands on its target: nothing was drawn to ramp'
    );
  });

  it('ramps the fade in on the first state, for the apron and the snow alike', () => {
    const { view } = mountView(true);
    type Internals = {
      border: { uBorderStrength: { value: number } } | null;
      snow: { points: { material: { uniforms: { uBorderStrength: { value: number } } } } };
    };
    const internals = view as unknown as Internals;
    const snow = (v: Internals) => v.snow.points.material.uniforms.uBorderStrength.value;
    pumpAnimationFrames(3);
    assert.equal(internals.border!.uBorderStrength.value, 0, 'no state yet, no border');
    assert.equal(snow(internals), 0);
    view.setReducedMotion(true);
    view.applySnapshot(cannedSnapshot());
    pumpAnimationFrames();
    assert.equal(internals.border!.uBorderStrength.value, 1, 'cut in under reduced motion');
    assert.equal(snow(internals), 1);
    view.resetForNewMatch();
    pumpAnimationFrames();
    assert.equal(internals.border!.uBorderStrength.value, 0, 'and out with the mission state');

    const alone = mountView(false).view;
    alone.applySnapshot(cannedSnapshot());
    pumpAnimationFrames(3);
    assert.equal(snow(alone as unknown as Internals), 0, 'no border on a view drawn alone');
  });

  it('drains the exterior to the veil floor along the fade while anyone listens (#1532)', () => {
    // docs/world-map.md §7.4: the exterior drains to the veil's floor by W,
    // so at the edge it is as clear as the mission's ground. The floor is the
    // fade's uniform, in display terms; the materials' own colour stays white,
    // since a linear tint flat from the edge drew the surround below the
    // backdrop.
    const { view } = mountView(true);
    const mesh = (name: 'apron' | 'overview') =>
      (view as unknown as Record<string, { mesh: Mesh }>)[name]!.mesh.material as MeshBasicMaterial;
    const floor = () =>
      (view as unknown as { border: { uExteriorFloor: { value: number[] } } }).border.uExteriorFloor
        .value;
    view.setVeilIntensity(1);
    view.applySnapshot(cannedSnapshot());
    pumpAnimationFrames();
    const heard = floor();
    for (const [i, want] of [VEIL_FLOOR_RGB.r, VEIL_FLOOR_RGB.g, VEIL_FLOOR_RGB.b].entries()) {
      assert.ok(Math.abs(heard[i]! - want) < 1e-9, `channel ${i}: ${heard[i]} for ${want}`);
    }
    assert.equal(mesh('apron').color.getHex(), 0xffffff, 'no tint on the apron itself');
    assert.equal(mesh('overview').color.getHex(), 0xffffff, 'nor on the overview');
    view.resetForNewMatch();
    pumpAnimationFrames();
    assert.deepEqual(floor(), [1, 1, 1], 'nobody listening: the field is clear and so is it');
    view.applySnapshot(cannedSnapshot());
    view.setVeilIntensity(0);
    pumpAnimationFrames();
    assert.deepEqual(floor(), [1, 1, 1], 'the veil turned off');
  });

  it('drains by the fade factor in the shader, after the output transform', () => {
    const material = new MeshBasicMaterial();
    installOverviewShading(
      material,
      {
        uBorderRect: { value: [0, 0, 5000, 4000] },
        uBorderStrength: { value: 1 },
        uFocusDepthM: { value: 1500 },
        uExteriorFloor: { value: [0.3, 0.38, 0.62] },
      },
      2200
    );
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: ShaderLib.basic.vertexShader,
      fragmentShader: ShaderLib.basic.fragmentShader,
    };
    material.onBeforeCompile(shader as never, undefined as never);
    const drain = shader.fragmentShader.indexOf(
      'gl_FragColor.rgb *= mix( uExteriorFloor, vec3( 1.0 ), borderFade );'
    );
    assert.ok(drain > shader.fragmentShader.indexOf('#include <colorspace_fragment>'));
    assert.ok(drain < shader.fragmentShader.indexOf('gl_FragColor.rgb = mix( borderDark'));
    material.dispose();
  });
});
