/**
 * The decorative life of a skirmish map (#2367) — docs/map-visuals.md §8,
 * "Decorative life on a skirmish map", under docs/bestiary.md §3's licence.
 *
 * These hold what lets lit animals swim in a hidden-information game: the list
 * reads public map data alone, no body can be taken for an animal that is a
 * tell, each keeps clear of the ground and of the lines of depth a player reads,
 * and no other map and no other quality draws one. How it looks is a frame's.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  Biome,
  BLOOM_SHARE,
  FaunaSpecies,
  FAUNA_STATS,
  MAP_LIFE,
  ResourceKind,
  type ResourceNodeInfo,
} from '@echoes/shared';
import { MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import type { MapDefinition } from '../../backend/src/sim/maps/types.ts';
import { kelpBeds, propSpec, type PropPlacement } from '../src/game/environment.ts';
import { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import {
  buildTemplate,
  primeEnvTemplate,
  resetEnvironmentModels,
} from '../src/game/environmentModels.ts';
import { decorationPose } from '../src/game/freeWaterDecoration.ts';
import { LIFE_SEEN_M, mapLife, places } from '../src/game/mapLife.ts';
import { depthToWorldY, rockTopDepthM, seabedDepthAtM } from '../src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../src/game/seabed.ts';

/** What a room publishes of a map, as the client hands it to the layer. */
function published(map: MapDefinition) {
  const beds = kelpBeds([
    ...map.hazards,
    ...(map.blooms ?? []).map(({ x, y }) => ({
      x,
      y,
      radiusM: BLOOM_SHARE.TEND_RADIUS_M,
      kind: 'kelp-entanglement',
    })),
  ]);
  const fields: ResourceNodeInfo[] = map.resources.map((node, i) => ({
    id: i + 1,
    x: node.x,
    y: node.y,
    kind: node.kind,
    depth: 600,
    initialAmount: 1500,
  }));
  return { terrain: terrainFor(map).serialize(), beds, fields };
}

const lists = MAPS.map((map) => {
  const { terrain, beds, fields } = published(map);
  return { map, terrain, beds, fields, life: mapLife(terrain, beds, fields) };
});

/** The deepest and shallowest a body's axis goes in a lap, metres. */
const axis = ({ motion }: PropPlacement) =>
  [motion!.depthM! - motion!.depthSwingM, motion!.depthM! + motion!.depthSwingM] as const;

describe('the animals of a skirmish map', () => {
  it('stand by public map data alone: the same list each time, another map another list', () => {
    for (const { terrain, beds, fields, life } of lists) {
      assert.deepEqual(mapLife(terrain, beds, fields), life);
      // A field's id is the match's entity number, and what is left in it is heard.
      const other = fields.map((field) => ({ ...field, id: field.id + 40 }));
      assert.deepEqual(mapLife(terrain, beds, other), life, 'the list read a match’s own id');
    }
    assert.notDeepEqual(lists[0]!.life, lists[1]!.life);
  });

  it('gives every skirmish map animals near and far', () => {
    for (const { map, life } of lists) {
      assert.ok(life.length > 400, `${map.id} holds ${life.length}`);
      assert.ok(life.filter((p) => p.far === true).length >= 2 * MAP_LIFE.RIVER.COUNT, map.id);
      assert.ok(
        life.some((p) => p.slug === 'env-rim-manta'),
        `${map.id} has no manta`
      );
    }
  });

  it('keeps every body out of the Lid, over 2,700 m, and on one side of each line', () => {
    // docs/systems-depth.md §1's bands, and docs/bestiary.md §4's empty water.
    for (const { map, life } of lists) {
      for (const p of life) {
        if (p.motion!.depthM === null) continue;
        const [top, bottom] = axis(p);
        for (const line of MAP_LIFE.LINES_M) {
          assert.ok(
            bottom < line || top > line,
            `${map.id}: ${p.slug} crosses ${line} m, ${top.toFixed(0)} to ${bottom.toFixed(0)}`
          );
        }
        assert.ok(top > 150, `${map.id}: ${p.slug} in the Lid`);
        assert.ok(bottom < 2700, `${map.id}: ${p.slug} where nothing lives`);
      }
    }
  });

  it('never stands a school in the Lampfry’s water, nor a light on the wrong side of the Shelf', () => {
    // docs/bestiary.md §3: a shoal over 400 m is always a Lampfry's. The
    // Labyrinth's walls top out at 450 m, and outer fish milled over them at 280.
    const schools = new Set(['env-shoal-fry', 'env-outer-fish', 'env-deep-fish']);
    const lampfry = FAUNA_STATS[FaunaSpecies.Lampfry];
    assert.ok(lampfry.workingDepthM + lampfry.seedSpreadM <= 400, 'the Lampfry left the Shelf');
    for (const { map, life } of lists) {
      for (const p of life) {
        if (p.motion!.depthM === null) continue;
        const [top, bottom] = axis(p);
        const where = `${map.id}: ${p.slug} at ${top.toFixed(0)}`;
        if (schools.has(p.slug)) assert.ok(top > 400, `${where} among the Lampfry`);
        // The crater's rule (docs/free-water-slice.md §5): a hue says which side.
        if (p.slug === 'env-drift-jelly') assert.ok(bottom < 400, `${where} under the Shelf`);
        if (p.slug === 'env-comb-jelly') assert.ok(top > 400, `${where} on the Shelf`);
      }
    }
  });

  it('hangs comb jellies down a trench as deep as anything lives, where a hull at the bottom sees them', () => {
    for (const { map, terrain, life } of lists) {
      const trenches = places(terrain).filter((at) => at.biome === Biome.AbyssalTrench);
      assert.ok(trenches.length > 0, `${map.id} has no trench`);
      for (const at of trenches) {
        const column = life.filter(
          (p) =>
            p.slug === 'env-comb-jelly' &&
            Math.hypot(p.xM - at.x, p.yM - at.y) <= MAP_LIFE.COMBS.SPREAD_M
        );
        const where = `${map.id}: the trench at ${at.x},${at.y}`;
        const deep = column.filter((p) => p.motion!.depthM! > 1800);
        assert.ok(deep.length >= 6, `${where} has ${deep.length} under the Mid-Water's floor`);
        // To the foot of the column: 2,690 m, or the least water a loop keeps under it.
        const cell =
          Math.floor(at.y / terrain.cellM) * terrain.cols + Math.floor(at.x / terrain.cellM);
        const foot = Math.min(
          MAP_LIFE.COMBS.DEEP.DEPTH_M[1],
          terrain.floor[cell]! - MAP_LIFE.CLEAR_M
        );
        const deepest = Math.max(...deep.map((p) => p.motion!.depthM!));
        assert.ok(foot - deepest < 300, `${where} ends at ${deepest.toFixed(0)} m of ${foot}`);
        assert.ok(column.length - deep.length >= 10, `${where} has a bare Mid-Water`);
      }
    }
  });

  it('leaves a Resonance Field bare', () => {
    for (const { map, terrain, life, fields } of lists) {
      const silent = places(terrain).filter((at) => at.biome === Biome.ResonanceField);
      const fieldLife = new Set(['env-rim-manta', 'env-drift-jelly']);
      for (const at of silent) {
        const near = life.filter(
          (p) => !fieldLife.has(p.slug) && Math.hypot(p.xM - at.x, p.yM - at.y) < 200
        );
        assert.equal(near.length, 0, `${map.id}: ${near[0]?.slug} at ${at.x},${at.y}`);
      }
      const crystals = fields.filter((field) => field.kind === ResourceKind.ResonanceCrystal);
      for (const at of crystals) {
        const near = life.filter((p) => p.far !== true && p.xM === at.x && p.yM === at.y);
        assert.equal(near.length, 0, `${map.id}: ${near[0]?.slug} over the crystal`);
      }
    }
  });

  it('swims clear of the drawn ground, of rock and of every roof, all lap long', () => {
    for (const { map, terrain, life } of lists) {
      const seed = seabedSeed(terrain);
      const rockTop = rockTopDepthM(terrain);
      const groundY = (x: number, y: number) =>
        depthToWorldY(seabedDepthAtM(terrain, seed, rockTop, x, y));
      for (const p of life) {
        // A crab walks on it. A school is one loop: a fish in twenty speaks for it.
        if (p.motion!.depthM === null) continue;
        if (p.slug === 'env-shoal-fry' && Math.round(p.motion!.phase * 1e6) % 20 !== 0) continue;
        for (let k = 0; k < 8; k++) {
          const at = decorationPose(p, (k / 8) * p.motion!.periodS * 1000, groundY);
          const cell =
            Math.floor(at.z / terrain.cellM) * terrain.cols + Math.floor(at.x / terrain.cellM);
          const where = `${map.id}: ${p.slug} at ${at.x.toFixed(0)},${at.z.toFixed(0)}`;
          assert.equal(terrain.ceiling[cell], 0, `${where} in rock or under a roof`);
          assert.ok(at.y - groundY(at.x, at.z) > 1, `${where} in the ground`);
        }
      }
    }
  });
});

describe('where the animals are drawn', () => {
  const { terrain, beds, fields, life } = lists[0]!;
  const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
  const RAY = 'env-rim-ray';

  /** A layer on the Ventfront Divide with the ray's High template ready, and no other's. */
  async function stood(
    set: (layer: EnvironmentLayer) => void,
    read: (rays: InstancedMesh[], layer: EnvironmentLayer) => void
  ): Promise<void> {
    const bytes = readFileSync(new URL(`${RAY}.glb`, MODELS));
    const { scene } = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      ''
    );
    const spec = propSpec(RAY)!;
    primeEnvTemplate(
      RAY,
      buildTemplate(scene, spec.footprintM, spec.swayM, 'standard', true),
      'standard',
      true
    );
    const layer = new EnvironmentLayer();
    try {
      layer.setBeds(beds);
      layer.setFields(fields);
      set(layer);
      layer.rebuild(terrain, () => depthToWorldY(2600));
      read(
        layer.group.children.filter(
          (child): child is InstancedMesh => child instanceof InstancedMesh && child.name === RAY
        ),
        layer
      );
    } finally {
      layer.destroy();
      resetEnvironmentModels();
    }
  }

  it('is a skirmish map at High, and never Low or a mission', async () => {
    const drawn = async (set: (layer: EnvironmentLayer) => void) => {
      let meshes = 0;
      await stood(set, (rays) => (meshes = rays.length));
      return meshes;
    };
    const skirmishHigh = await drawn((layer) => {
      layer.setLife(true);
      layer.setWorldPass(true);
    });
    assert.ok(skirmishHigh > 0, 'positive control: no ray on a skirmish map at High');
    assert.equal(await drawn((layer) => layer.setLife(true)), 0, 'Low drew one');
    assert.equal(await drawn((layer) => layer.setWorldPass(true)), 0, 'a mission’s map drew one');
  });

  it('is as far as a body reads, each where the clock alone puts it', async () => {
    const rays = life.filter((p) => p.slug === RAY);
    assert.equal(rays.length, beds.length, 'a ray a bed');
    LIFE_SEEN_M[RAY] = 900;
    try {
      await stood(
        (layer) => {
          layer.setLife(true);
          layer.setWorldPass(true);
        },
        (meshes, layer) => {
          const near = rays[0]!;
          const eye = new Vector3(near.xM, depthToWorldY(near.motion!.depthM!), near.yM);
          const matrix = new Matrix4();
          const at = new Vector3();
          for (const matchMs of [0, 61_000]) {
            layer.tick(1000, undefined, matchMs, eye);
            for (const mesh of meshes) assert.equal(mesh.count, 1, 'a ray 7 km off was drawn');
            meshes[0]!.getMatrixAt(0, matrix);
            at.setFromMatrixPosition(matrix);
            const pose = decorationPose(near, matchMs, () => 0);
            assert.ok(Math.hypot(at.x - pose.x, at.z - pose.z) < 1, `at ${matchMs} ms`);
          }
          layer.tick(1000, undefined, 0, new Vector3(4000, 0, 40_000));
          for (const mesh of meshes) assert.equal(mesh.count, 0, 'one was drawn from 30 km');
        }
      );
    } finally {
      delete LIFE_SEEN_M[RAY];
    }
  });
});
