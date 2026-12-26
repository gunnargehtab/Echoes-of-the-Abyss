/**
 * High on a placed mission (litApron.ts; docs/world-map.md §7.4 and §7.6,
 * docs/graphics-standards.md gate 6, #2369): the session's ground and the ring
 * round it are lit, and the board and its flights are not.
 */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import type { Mesh, MeshBasicMaterial } from 'three';
import { Biome, WORLD } from '@echoes/shared';
import { MISSION_MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import {
  LIT_BORDER_FADE,
  LIT_BORDER_VEIL,
  lightsPastEdge,
  rimShadeTexture,
  writeRimShade,
} from '../src/game/litApron.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { WORLD_LAYER } from '../src/game/highFrame.ts';
import type { WorldLight } from '../src/game/worldLights.ts';
import { WORLD_REGIONS, type WorldRegion } from '@echoes/shared';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';

type Quality = 'low' | 'high';
const probe = () =>
  (
    globalThis as unknown as {
      window: {
        __perspectiveProbe: () => {
          graphicsQuality: { drawn: string };
          world: { borderStrength: number; groundLeaving: boolean };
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

function mounted(quality: Quality): PerspectiveView {
  const view = new PerspectiveView('standard', region);
  views.push(view);
  const gl = new HeadlessWebGLRenderer();
  const host = createHost(1280, 720) as unknown as HTMLElement;
  assert.equal(
    view.mount(host, () => gl.asRenderer(), gl.environment),
    true
  );
  view.setGraphicsQuality(quality);
  view.setActive(true);
  pumpAnimationFrames();
  return view;
}

const apronOf = (view: PerspectiveView) =>
  (view as unknown as { apron: { mesh: Mesh | null; lit: unknown } | null }).apron;
const overviewOf = (view: PerspectiveView) =>
  (view as unknown as { overview: { mesh: Mesh; ready: boolean } }).overview;

describe('High on a placed mission (#2369)', () => {
  it('comes on with the session’s ground, border and all, and is refused on the board', () => {
    const view = mounted('high');
    assert.match(probe().graphicsQuality.drawn, /^unavailable: the campaign map is a chart/);
    view.setTerrain(ground());
    pumpAnimationFrames();
    assert.equal(probe().graphicsQuality.drawn, 'high', 'a mission draws High');
    assert.equal(probe().world.borderStrength, 1, 'its border whole from its first frame');
    const { mesh, lit } = apronOf(view)!;
    assert.ok(mesh !== null && lit !== null, 'the ring round it is lit');
    assert.equal(mesh.layers.mask, 1 << WORLD_LAYER, 'and the world pass draws it');
    const key = (mesh.material as MeshBasicMaterial).customProgramCacheKey();
    assert.match(key, /:lit-ground-\d+:lit-border-1$/, 'in the lit ground’s own chain');
    assert.equal(overviewOf(view).mesh.visible, false, 'with no unlit world beside it');
  });

  it('leaves Low’s ring as it was, and stands each again when the choice changes', () => {
    const view = mounted('low');
    view.setTerrain(ground());
    pumpAnimationFrames();
    const key = () => (apronOf(view)!.mesh!.material as MeshBasicMaterial).customProgramCacheKey();
    assert.equal(key(), 'echoes-world-border-7', 'Low’s own shading');
    assert.equal(apronOf(view)!.mesh!.layers.mask, 1);
    assert.equal(probe().world.borderStrength, 0, 'and Low ramps the border in as it did');
    view.setGraphicsQuality('high');
    assert.match(key(), /:lit-border-1$/);
    view.setGraphicsQuality('low');
    assert.equal(key(), 'echoes-world-border-7', 'and Low again is Low’s');
    assert.equal(apronOf(view)!.lit, null, 'holding nothing of High’s');
  });

  it('holds the lit frame on a return until the board can take its place, in one cut', async () => {
    const view = mounted('high');
    view.setTerrain(ground());
    view.applySnapshot(cannedSnapshot(400));
    pumpAnimationFrames();
    let gone = 0;
    view.onGroundGone = () => gone++;
    view.resetForNewMatch();
    view.releaseGround();
    pumpAnimationFrames();
    // The baseline is not built yet: nothing has moved, and the shell waits.
    assert.equal(probe().graphicsQuality.drawn, 'high');
    assert.equal(probe().world.borderStrength, 1);
    assert.equal(view.borderSettled, false, 'the travel does not start under it');
    for (let i = 0; i < 4000 && gone === 0; i++) {
      await new Promise((resolve) => setTimeout(resolve, 1));
      pumpAnimationFrames();
    }
    assert.equal(gone, 1, 'the baseline took its place');
    assert.match(probe().graphicsQuality.drawn, /^unavailable: /, 'and the light went with it');
    assert.equal(probe().world.borderStrength, 0);
    assert.equal(view.borderSettled, true, 'so the travel may start');
    const overview = overviewOf(view);
    assert.equal(overview.mesh.visible, overview.ready, 'with the world drawn in that same frame');
    // The next mission on the same view is lit again.
    view.setTerrain(ground());
    pumpAnimationFrames();
    assert.equal(probe().graphicsQuality.drawn, 'high');
  });

  it('fades by the border’s one curve, light and transmittance alike', () => {
    // graphics-standards: the composite adds the water by what alpha lost, so
    // a fade that moved the light alone would end the ground in black.
    assert.match(
      LIT_BORDER_FADE,
      /if \( fogColor\.r < 0\.0 \) gl_FragColor \*= mix\( 1\.0, echoesExteriorFade\( vLitWorld\.xz \), uBorderStrength \);/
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
