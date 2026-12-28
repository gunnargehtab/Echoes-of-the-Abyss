/**
 * What stands at the foot of the walls on the two maps drawn worn, counted (#2455):
 * the groups, what is in them, their triangles, and how far off its floor and how
 * steep the ground is under each.
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2455/stands.mjs
 *
 * `digest` prints instead one line a map, every shipped one, every mission and the
 * study's two: its props, and a digest of their places at High. Two trees that print
 * the same line stand the same props there. A second digest leaves out what stands
 * at a wall's foot.
 */
import { createHash } from 'node:crypto';
import {
  Biome,
  BLOOM_SHARE,
  CRYSTAL,
  DEPTH_VISUAL_M_PER_M,
  ECONOMY,
  GARDEN_MAPS,
  ResourceKind,
} from '../../../packages/shared/dist/index.js';
import {
  FREE_WATER_DUEL,
  FREE_WATER_SLICE,
} from '../../../packages/backend/src/sim/maps/freeWaterSlice.ts';
import {
  KELP_LABYRINTH,
  MAPS,
  MISSION_MAPS,
  terrainFor,
  VENTFRONT_DIVIDE,
} from '../../../packages/backend/src/sim/maps/index.ts';
import { kelpBeds, placeProps, propSpec } from '../../../packages/frontend/src/game/environment.ts';
import { rockTopDepthM } from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { ERODED_MAPS, erodedGroundAtM } from '../../../packages/frontend/src/game/seabed.ts';

/** A map's ground, its floor as High draws it, and every prop High stands on it. */
function dress(map) {
  const terrain = terrainFor(map).serialize();
  const rockTopM = rockTopDepthM(terrain);
  const floorM = (x, y) => erodedGroundAtM(terrain, rockTopM, x, y).floorM;
  const fields = map.resources.map((node, i) => ({
    id: i + 1,
    x: node.x,
    y: node.y,
    depth: 0,
    kind: node.kind,
    initialAmount:
      node.amount ??
      (node.kind === ResourceKind.ResonanceCrystal
        ? CRYSTAL.FIELD_STARTING_AMOUNT
        : ECONOMY.NODE_STARTING_AMOUNT),
  }));
  const beds = kelpBeds([
    ...map.hazards,
    ...(map.blooms ?? []).map(({ x, y }) => ({
      x,
      y,
      radiusM: BLOOM_SHARE.TEND_RADIUS_M,
      kind: 'kelp-entanglement',
    })),
  ]);
  const study = map.id.startsWith('free-water');
  const look = study ? 'free-water' : map.id === 'sorrowgate' ? 'sorrowgate' : 'standard';
  const all = placeProps(terrain, undefined, look, fields, [], {
    beds,
    garden: GARDEN_MAPS.has(map.id),
    high: true,
    floorM: study || ERODED_MAPS.has(map.id) ? floorM : undefined,
  });
  return { terrain, floorM, all };
}

if (process.argv[2] === 'digest') {
  const digest = (props) =>
    createHash('sha1').update(JSON.stringify(props)).digest('hex').slice(0, 10);
  for (const map of [...MAPS, ...MISSION_MAPS, FREE_WATER_SLICE, FREE_WATER_DUEL]) {
    const { all } = dress(map);
    const loose = all.filter(({ reef }) => reef === undefined);
    console.log(map.id.padEnd(26), all.length, digest(all), loose.length, digest(loose));
  }
  process.exit();
}

for (const map of [VENTFRONT_DIVIDE, KELP_LABYRINTH]) {
  const { terrain, floorM, all } = dress(map);
  const { biomes, cols, floor } = terrain;
  const stood = all.filter(({ reef }) => reef !== undefined);
  console.log(`\n${map.id}: ${all.length} props, ${stood.length} of them at a wall's foot`);
  for (const slug of new Set(stood.map((prop) => prop.slug))) {
    const spec = propSpec(slug);
    const of = stood.filter((prop) => prop.slug === slug);
    const [offs, slopes] = [[], []];
    for (const { xM, yM, scale, cellIndex } of of) {
      const at = floorM(xM, yM);
      // Its own cell is the floor it stands before, or one beside it where the
      // drawn wall has given way into the wall's.
      const feet = [0, 1, -1, cols, -cols]
        .map((off) => cellIndex + off)
        .filter((cell) => biomes[cell] === Biome.OpenWater || biomes[cell] === Biome.ThermalVein);
      offs.push(Math.min(...feet.map((cell) => Math.abs(floor[cell] - at))));
      const r = (spec.footprintM * scale) / 2;
      const rise = Math.hypot(
        floorM(xM + r, yM) - floorM(xM - r, yM),
        floorM(xM, yM + r) - floorM(xM, yM - r)
      );
      slopes.push((Math.atan((rise * DEPTH_VISUAL_M_PER_M) / (2 * r)) * 180) / Math.PI);
    }
    const groups = of.filter(({ reef }) => reef > 0).length;
    console.log(
      `  ${slug}: ${of.length} in ${groups} groups, ${of.length * spec.triBudget} triangles; ` +
        `${Math.max(...offs).toFixed(0)} m off its floor at most, ` +
        `the ground under it up to ${Math.max(...slopes).toFixed(0)} degrees, ` +
        `over 35 under ${slopes.filter((deg) => deg > 35).length}`
    );
  }
}
