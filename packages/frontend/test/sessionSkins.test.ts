/**
 * A board launch's ground, baked before its room is joined — docs/world-map.md
 * §7.6 step 2 (#2402). The join held the page while it shaded the mission's
 * skin and its ring's, and shaded both again as the match started.
 *
 * The real view, over the ground the server paints: what the join bakes is
 * read from the view's own count, and what it draws from the pixels.
 */

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import type { DataTexture, Mesh, MeshBasicMaterial } from 'three';
import {
  BANDING_GROUND_GROUND,
  BANDING_GROUND_REGION,
  SORROWGATE_GROUND,
  SORROWGATE_REGION,
  WORLD_REGIONS,
  detailGround,
  paintGround,
  type WorldRegion,
} from '@echoes/shared';
import { createHost, HeadlessWebGLRenderer } from './support/headless.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { ERODED_MAPS } from '../src/game/seabed.ts';
import { sameTerms } from '../src/game/sessionSkins.ts';
import type { WorldLook } from '../src/game/tutorialLook.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';

interface Placed {
  region: WorldRegion;
  look: WorldLook;
  ground: () => TerrainPayload & { region: string };
}

const placed = (
  region: WorldRegion,
  look: WorldLook,
  literal: Parameters<typeof paintGround>[0]
): Placed => ({
  region,
  look,
  ground: () => {
    const cells = paintGround(literal);
    return {
      region: region.id,
      cols: cells.cols,
      rows: cells.rows,
      cellM: cells.cellM,
      biomes: Array.from(cells.biomes),
      floor: Array.from(cells.floor),
      ceiling: Array.from(cells.ceiling),
    };
  },
});

// The prologue's masonry seats no stone; a standard look's stones scour its skin.
const PILOT = placed(SORROWGATE_REGION, 'sorrowgate', SORROWGATE_GROUND);
const INTAKE = placed(BANDING_GROUND_REGION, 'standard', BANDING_GROUND_GROUND);

const views: PerspectiveView[] = [];
afterEach(() => {
  for (const view of views.splice(0)) view.destroy();
});

function mount(
  { region, look }: Placed,
  quality: 'low' | 'high',
  gl = new HeadlessWebGLRenderer()
): PerspectiveView {
  const view = new PerspectiveView(look, region);
  views.push(view);
  const host = createHost(1280, 720) as unknown as HTMLElement;
  assert.equal(
    view.mount(host, () => gl.asRenderer(), gl.environment),
    true
  );
  view.setGraphicsQuality(quality);
  // The room names its map before it sends the ground.
  view.setMap(region.mapId);
  return view;
}

type Internals = {
  ahead: { skins: unknown } | null;
  skinsBaked: number;
  stones: readonly unknown[];
  terrainMesh: Mesh | null;
  seabedCanvas: HTMLCanvasElement;
  litSurface: { albedo: DataTexture; relief: DataTexture } | null;
  apron: {
    mesh: Mesh;
    lit: { surface: { albedo: DataTexture; relief: DataTexture } } | null;
  };
};
const internals = (view: PerspectiveView) => view as unknown as Internals;

/** Skins shaded whole while `run` runs: the mission's and its ring's count one each. */
function baked(view: PerspectiveView, run: () => void): number {
  const before = internals(view).skinsBaked;
  run();
  return internals(view).skinsBaked - before;
}

const canvasPixels = (canvas: HTMLCanvasElement) =>
  Buffer.from(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data);
const texels = (texture: DataTexture) => Buffer.from(texture.image.data as Uint8Array);

/** Every pixel the session's ground and its ring are drawn from. */
function drawn(view: PerspectiveView): Record<string, Buffer> {
  const { seabedCanvas, litSurface, apron } = internals(view);
  const skin = { skin: canvasPixels(seabedCanvas) };
  if (litSurface === null) {
    const { map } = apron.mesh.material as MeshBasicMaterial;
    return { ...skin, ring: canvasPixels(map!.image as HTMLCanvasElement) };
  }
  const ring = apron.lit!.surface;
  return {
    ...skin,
    albedo: texels(litSurface.albedo),
    relief: texels(litSurface.relief),
    ringAlbedo: texels(ring.albedo),
    ringRelief: texels(ring.relief),
  };
}

describe("a launch's ground, baked before the join (§7.6 step 2, #2402)", () => {
  for (const [name, mission] of [
    ['the prologue', PILOT],
    ['Intake', INTAKE],
  ] as const) {
    for (const quality of ['low', 'high'] as const) {
      it(`joins ${name} at ${quality} on the skins it would have baked, and shades none`, async () => {
        const { region, look, ground } = mission;
        // The control, an entry with no board: one bake a join, and none again.
        const direct = mount(mission, quality);
        assert.equal(
          baked(direct, () => direct.setTerrain(ground())),
          2,
          'the mission and its ring'
        );
        assert.equal(
          baked(direct, () => direct.setTerrain(ground())),
          0,
          'the match starts on the ground that stands'
        );
        assert.equal(internals(direct).stones.length > 0, look === 'standard', 'the premise');

        const launched = mount(mission, quality);
        await launched.prepareGround({ region, look, high: quality === 'high' });
        assert.equal(
          baked(launched, () => {
            launched.setTerrain(ground());
            launched.setTerrain(ground());
          }),
          0,
          'nothing is shaded on the join'
        );
        assert.equal(internals(launched).ahead, null, 'the ground took them');
        const [own, taken] = [drawn(direct), drawn(launched)];
        assert.deepEqual(Object.keys(taken), Object.keys(own));
        for (const [what, pixels] of Object.entries(own)) {
          assert.ok(taken[what]!.equals(pixels), `${what}: the same to the byte`);
        }
      });
    }
  }

  it('bakes its own where the ground, the quality or the region is another', async () => {
    const { region, look, ground } = PILOT;
    const terms = { region, look, high: true };
    const view = mount(PILOT, 'high');
    const join = async (asked: typeof terms, terrain: ReturnType<typeof ground>) => {
      await view.prepareGround(asked);
      assert.ok(internals(view).ahead?.skins, 'the premise: skins are held');
      const count = baked(view, () => view.setTerrain(terrain));
      assert.equal(internals(view).ahead, null, 'and none is held once a session has begun');
      view.clearTerrain();
      return count;
    };
    assert.equal(await join(terms, ground()), 0, 'the premise: these fit');
    const moved = ground();
    // A biome, which leaves the seed alone: the seed reads the floor only.
    moved.biomes[0] = moved.biomes[0] === 0 ? 1 : 0;
    assert.equal(await join(terms, moved), 2, 'another state of the map');
    assert.equal(await join({ ...terms, high: false }, ground()), 2, 'another quality');
    assert.equal(await join({ ...terms, region: INTAKE.region }, ground()), 2, 'another region');
    // A look is told apart as a region is, by the terms alone.
    assert.equal(sameTerms(terms, { ...terms }), true);
    assert.equal(sameTerms(terms, { ...terms, look: 'standard' }), false, 'another look');
  });

  it("bakes Low's on a display that refuses High, and joins on them", async () => {
    const { region, look, ground } = PILOT;
    const gl = new HeadlessWebGLRenderer();
    gl.extensionNames.delete('EXT_color_buffer_float');
    const view = mount(PILOT, 'high', gl);
    await view.prepareGround({ region, look, high: true });
    assert.equal(
      baked(view, () => view.setTerrain(ground())),
      0
    );
    assert.equal(internals(view).litSurface, null, 'the premise: drawn at Low');
  });

  it('holds one launch at a time, and nothing once the launch is off', async () => {
    const { region, look } = PILOT;
    const view = mount(PILOT, 'high');
    const terms = { region, look, high: true };
    const first = view.prepareGround(terms);
    assert.equal(view.prepareGround({ ...terms }), first, 'asked again, the same bake');
    const second = view.prepareGround({ region: INTAKE.region, look: INTAKE.look, high: true });
    await first;
    assert.equal(internals(view).ahead!.skins, null, 'the first is let go, not held');
    await second;
    assert.ok(internals(view).ahead!.skins);
    view.dropPrepared();
    assert.equal(internals(view).ahead, null);
    const off = view.prepareGround(terms);
    view.dropPrepared();
    await off;
    assert.equal(internals(view).ahead, null, 'and a bake let go midway lands nowhere');
  });

  it('builds a placed ground again once the mission has written on it', () => {
    const view = mount(PILOT, 'high');
    view.setTerrain(PILOT.ground());
    const { terrainMesh } = internals(view);
    view.setTerrain(PILOT.ground());
    assert.equal(internals(view).terrainMesh === terrainMesh, true, 'the same ground is kept');
    const { floor, ceiling, biomes } = PILOT.ground();
    const cell = { index: 0, floorM: floor[0]! + 50, ceilingM: ceiling[0]!, biome: biomes[0]! };
    view.applyGround([cell]);
    // A reconnection sends the opening ground, then what the match wrote (#1496).
    view.setTerrain(PILOT.ground());
    assert.equal(internals(view).terrainMesh === terrainMesh, false, 'built on the opening ground');
  });

  it('covers every placed region: each has a ground, and none is drawn on worn ground', () => {
    for (const region of WORLD_REGIONS) {
      assert.ok(detailGround(region), region.id);
      assert.equal(ERODED_MAPS.has(region.mapId), false, region.id);
    }
  });
});
