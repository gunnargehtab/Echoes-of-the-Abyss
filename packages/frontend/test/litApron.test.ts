/**
 * The lit frame on a placed mission (litApron.ts; docs/world-map.md §7.4 and
 * §7.6, docs/graphics-standards.md gate 6, #2369): the session's ground and the
 * ring round it are lit, and the board and its flights are not.
 */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import type { Mesh, MeshBasicMaterial } from 'three';
import { Biome, WORLD } from '@echoes/shared';
import { MISSION_MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import {
  apronSilt,
  LIT_BORDER_FADE,
  LIT_BORDER_VEIL,
  lightsPastEdge,
  patchApronSilt,
  rimShadeTexture,
  writeRimShade,
} from '../src/game/litApron.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { WORLD_LAYER } from '../src/game/highFrame.ts';
import type { WorldLight } from '../src/game/worldLights.ts';
import { WORLD_REGIONS, type WorldRegion } from '@echoes/shared';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';

const probe = () =>
  (
    globalThis as unknown as {
      window: {
        __perspectiveProbe: () => {
          passes: string[];
          high: { on: boolean };
          world: { overviewDrawn: boolean; groundLeaving: boolean };
        };
      };
    }
  ).window.__perspectiveProbe();

const views: PerspectiveView[] = [];
afterEach(() => {
  for (const view of views.splice(0)) view.destroy();
});

const region: WorldRegion = WORLD_REGIONS.find((r) => r.id === 'marr-plateau')!;
function ground(): TerrainPayload & { region?: string } {
  const map = MISSION_MAPS.find((m) => m.id === 'marr-plateau')!;
  return { ...terrainFor(map).serialize(), region: region.id };
}

function mounted(home: WorldRegion = region, gl = new HeadlessWebGLRenderer()): PerspectiveView {
  const view = new PerspectiveView('standard', home);
  views.push(view);
  const host = createHost(1280, 720) as unknown as HTMLElement;
  assert.equal(
    view.mount(host, () => gl.asRenderer(), gl.environment),
    true
  );
  view.setActive(true);
  pumpAnimationFrames();
  return view;
}

const apronOf = (view: PerspectiveView) =>
  (view as unknown as { apron: { mesh: Mesh | null; lit: unknown } | null }).apron;
/** The Workings: a mission whose ring holds cells of another biome than its edge. */
function workingsRing() {
  const home = WORLD_REGIONS.find((r) => r.id === 'ninefold-workings')!;
  const ground = terrainFor(MISSION_MAPS.find((m) => m.id === home.id)!).serialize();
  const view = mounted(home);
  view.setTerrain({ ...ground, region: home.id });
  pumpAnimationFrames();
  const { apron } = view as unknown as {
    apron: {
      terrain: TerrainPayload;
      pads: { west: number; north: number };
      lit: { silt: ReturnType<typeof apronSilt> };
      mesh: Mesh;
    };
  };
  return { view, ground, ...apron };
}
const overviewOf = (view: PerspectiveView) =>
  (view as unknown as { overview: { mesh: Mesh; ready: boolean } }).overview;

describe('the lit frame on a placed mission (#2369)', () => {
  it('gives each cell of the ring its own silt and its own cracks', () => {
    // Read on from the mission's edge, the Workings' vein cracked 68 cells of
    // open silt round it (docs/art-direction.md, "Long ridges and cracked
    // basalt": the cracks end within half a cell of the biome's edge).
    const { ground, terrain, pads, lit, mesh } = workingsRing();
    const { basalt, strength, cells } = lit.silt;
    const { cols, rows, cellM } = ground;
    let own = 0;
    for (let i = 0; i < terrain.biomes.length; i++) {
      const open = terrain.ceiling[i]! <= terrain.floor[i]!;
      const vein = open && terrain.biomes[i] === Biome.ThermalVein;
      assert.equal(basalt[i], vein ? 255 : 0, `cell ${i} cracks by another's biome`);
      const col = Math.min(cols - 1, Math.max(0, (i % terrain.cols) - pads.west));
      const row = Math.min(rows - 1, Math.max(0, Math.floor(i / terrain.cols) - pads.north));
      const edge = (row + pads.north) * terrain.cols + col + pads.west;
      if (terrain.biomes[edge] !== terrain.biomes[i]) own++;
    }
    assert.ok(own > 60, `the premise: ${own} cells of the ring are not their edge cell's biome`);
    assert.ok(strength.some((byte) => byte > 0));
    // The padded cells lie their pads to the north-west of the mission's first.
    assert.deepEqual(cells.fromM, [-pads.west * cellM, -pads.north * cellM]);
    assert.deepEqual(cells.sizeM, [terrain.cols * cellM, terrain.rows * cellM]);
    const key = (mesh.material as MeshBasicMaterial).customProgramCacheKey();
    assert.match(key, /:seabed-detail-\d+-window:/, 'and the shader reads them there');
  });

  it('rewrites the silt of the cells a ground delta reaches', () => {
    const map = MISSION_MAPS.find((m) => m.id === 'ninefold-workings')!;
    const ground = terrainFor(map).serialize();
    const silt = apronSilt(ground, { west: 0, north: 0 });
    const at = ground.biomes.findIndex((biome) => biome === Biome.ThermalVein);
    assert.equal(silt.basalt[at], 255);
    ground.biomes[at] = Biome.CoralRuins;
    const [col, row] = [at % ground.cols, Math.floor(at / ground.cols)];
    const versions = [silt.basaltTexture.version, silt.strengthTexture.version];
    patchApronSilt(silt, ground, { col0: col, row0: row, col1: col, row1: row });
    assert.equal(silt.basalt[at], 0, 'the cell still cracks');
    assert.deepEqual(silt.strength, apronSilt(ground, { west: 0, north: 0 }).strength);
    assert.ok(silt.basaltTexture.version > versions[0]!);
    assert.ok(silt.strengthTexture.version > versions[1]!);
  });

  it('patches the ring’s cracks where a ground delta reaches the mission’s edge', () => {
    const { view, ground, terrain, pads, lit } = workingsRing();
    const row = Array.from({ length: ground.rows }, (_, r) => r).find(
      (r) => ground.biomes[r * ground.cols] === Biome.ThermalVein
    )!;
    const at = (row + pads.north) * terrain.cols + pads.west;
    const { basalt, basaltTexture } = lit.silt;
    assert.equal(basalt[at], 255, 'the premise: the west edge cell cracks');
    const { version } = basaltTexture;
    const index = row * ground.cols;
    view.applyGround([
      {
        index,
        floorM: ground.floor[index]!,
        ceilingM: ground.ceiling[index]!,
        biome: Biome.CoralRuins,
      },
    ]);
    assert.equal(basalt[at], 0, 'the ring still draws the fallen cell cracked');
    assert.ok(basaltTexture.version > version, 'and the texture goes up again');
  });

  it('comes on with the session’s ground, and leaves the board a chart', () => {
    const view = mounted();
    assert.equal(probe().high.on, false, 'the board is a chart');
    assert.deepEqual(probe().passes.slice(0, 1), ['canvas'], 'drawn straight to the canvas');
    const { backdrop } = view as unknown as { backdrop: { mesh: Mesh } };
    assert.equal(backdrop.mesh.visible, true, 'over the backdrop’s water');
    view.setTerrain(ground());
    pumpAnimationFrames();
    assert.equal(probe().high.on, true, 'a mission is lit');
    assert.equal(probe().passes[0], 'high-world');
    assert.equal(backdrop.mesh.visible, false, 'and its water is the composite’s');
    const { mesh, lit } = apronOf(view)!;
    assert.ok(mesh !== null && lit !== null, 'the ring round it is lit');
    assert.equal(mesh.layers.mask, 1 << WORLD_LAYER, 'and the world pass draws it');
    const key = (mesh.material as MeshBasicMaterial).customProgramCacheKey();
    assert.match(key, /:lit-ground-\d+:lit-border-\d+$/, 'in the lit ground’s own chain');
    assert.equal(overviewOf(view).mesh.visible, false, 'with no unlit world beside it');
  });

  it('holds the lit frame on a return until the board can take its place, in one cut', async () => {
    const view = mounted();
    view.setTerrain(ground());
    view.applySnapshot(cannedSnapshot(400));
    pumpAnimationFrames();
    let gone = 0;
    view.onGroundGone = () => gone++;
    view.resetForNewMatch();
    view.releaseGround();
    pumpAnimationFrames();
    // The baseline is not built yet: nothing has moved, and the shell waits.
    assert.equal(probe().high.on, true);
    assert.equal(view.leavingGround, true, 'the travel does not start under it');
    for (let i = 0; i < 4000 && gone === 0; i++) {
      await new Promise((resolve) => setTimeout(resolve, 1));
      pumpAnimationFrames();
    }
    assert.equal(gone, 1, 'the baseline took its place');
    assert.equal(probe().high.on, false, 'and the light went with it');
    assert.equal(view.leavingGround, false, 'so the travel may start');
    const overview = overviewOf(view);
    assert.equal(overview.mesh.visible, overview.ready, 'with the world drawn in that same frame');
    // The next mission on the same view is lit again.
    view.setTerrain(ground());
    pumpAnimationFrames();
    assert.equal(probe().high.on, true);
  });

  it('goes back to the chart when a mission ends under a lost context (#2427)', () => {
    // The loss turned the light off already, so the ground's going cannot be what
    // tells the view to put the mission's own away: the restore is.
    const gl = new HeadlessWebGLRenderer();
    const view = mounted(region, gl);
    const { backdrop } = view as unknown as { backdrop: { mesh: Mesh } };
    view.setTerrain(ground());
    pumpAnimationFrames();
    gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
    pumpAnimationFrames();
    assert.deepEqual(probe().passes, [], 'nothing is drawn under a lost context');
    view.clearTerrain();
    gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
    pumpAnimationFrames();
    assert.equal(probe().high.on, false);
    assert.equal(probe().passes[0], 'canvas');
    assert.equal(backdrop.mesh.visible, true, 'the chart has its water back');
    view.setTerrain(ground());
    pumpAnimationFrames();
    assert.equal(probe().passes[0], 'high-world', 'and the next mission is lit');
  });

  it('fades by the border’s one curve, light and transmittance alike', () => {
    // graphics-standards: the composite adds the water by what alpha lost, so
    // a fade that moved the light alone would end the ground in black.
    assert.match(
      LIT_BORDER_FADE,
      /if \( fogColor\.r < 0\.0 \) gl_FragColor \*= echoesExteriorFade\( vLitWorld\.xz \);/
    );
    assert.match(LIT_BORDER_VEIL, /mix\( uExteriorFloor, gRim, gLeft \)/, 'from the edge’s shade');
  });

  it('takes the glow of a light whose pool reaches past the edge, and of no other', () => {
    const light = (x: number, z: number): WorldLight => ({
      family: 'vent',
      x,
      y: 0,
      z,
      r: 1,
      g: 0.4,
      b: 0.1,
      radiusM: 300,
      heightM: 40,
    });
    const past = lightsPastEdge(
      [light(100, 2000), light(2000, 2000), light(3900, 2000), light(2000, 3950)],
      { widthM: 4000, heightM: 4000 },
      { xM: 2500, zM: 2500 }
    );
    assert.deepEqual(
      past.map(({ x, z }) => [x, z]),
      [
        [2600, 4500],
        [6400, 4500],
        [4500, 6450],
      ],
      'in the padded ground’s own metres'
    );
  });

  it('reads the veil at the mission’s edge cells alone', () => {
    const texture = rimShadeTexture(6, 5);
    const asked: string[] = [];
    writeRimShade(texture, 250, (xM, yM) => {
      asked.push(`${Math.floor(xM / 250)},${Math.floor(yM / 250)}`);
      return { r: 0.5, g: 0.25, b: 0 };
    });
    assert.equal(asked.length, 2 * 6 + 2 * 3, 'the rim, once');
    assert.ok(
      asked.every((at) => /^[05],|,[04]$/.test(at)),
      asked.join(' ')
    );
    const data = texture.image.data as Uint8Array;
    assert.deepEqual([...data.slice(0, 3)], [128, 64, 0]);
    assert.deepEqual([...data.slice((2 * 6 + 2) * 4, (2 * 6 + 2) * 4 + 3)], [255, 255, 255]);
  });

  it('fades out inside the ring it is drawn on', () => {
    assert.ok(WORLD.FADE_M < WORLD.DETAIL_SURROUND_M, 'or its end is a wall');
    assert.ok(
      ground().biomes.some((biome) => biome === Biome.KelpForest),
      'the premise: real ground'
    );
  });
});
