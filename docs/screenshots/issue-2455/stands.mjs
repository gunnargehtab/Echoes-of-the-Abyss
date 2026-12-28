/**
 * What stands at the foot of the walls on the two maps drawn worn, counted (#2455):
 * the groups, what is in them, their triangles, and how far off its floor and how
 * steep the ground is under each. Then the lights on each map without them and with
 * them, the most that reach one cell of the list a hull reads, and how near a
 * hazard's rim comes to a group.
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
  HIGH_GRAPHICS,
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
import {
  depthToWorldY,
  rockTopDepthM,
  seabedDepthAtM,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import {
  civicLamps,
  ERODED_MAPS,
  erodedGroundAtM,
  seabedSeed,
  ventEmbers,
} from '../../../packages/frontend/src/game/seabed.ts';
import {
  reefLights,
  sourceCells,
  worldLightsOf,
} from '../../../packages/frontend/src/game/worldLights.ts';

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

/** A map's lights as `PerspectiveView.standWorldLights` lists them, and those lists by the cell. */
function lit({ terrain, all }) {
  const [seed, rockTopM] = [seabedSeed(terrain), rockTopDepthM(terrain)];
  const groundY = (x, y) => depthToWorldY(seabedDepthAtM(terrain, seed, rockTopM, x, y, true));
  const sites = [
    ...ventEmbers(terrain, seed).map(({ xM, yM }) => ({
      family: 'vent',
      xM,
      yM,
      scale: HIGH_GRAPHICS.WORLD_LIGHT.EMBER_SHARE,
    })),
    ...civicLamps(terrain, seed).map(({ xM, yM }) => ({ family: 'civic', xM, yM })),
    ...all.flatMap(({ slug, xM, yM, scale, glow = 1, reef }) => {
      const family = propSpec(slug)?.worldLight ?? 'none';
      if (family === 'none' || glow === 0) return [];
      return [{ family, xM, yM, scale: scale * glow, ...(reef === undefined ? {} : { reef }) }];
    }),
  ];
  const lights = [...worldLightsOf(sites, groundY), ...reefLights(sites, groundY)];
  const { texture, cols, rows, cellM } = sourceCells(terrain, lights);
  // The first texels are the cells: where each one's run starts, and how long it is.
  const reach = Array.from({ length: cols * rows }, (_, i) => ({
    n: texture.image.data[i * 4 + 1],
    x: ((i % cols) + 0.5) * cellM,
    y: (Math.floor(i / cols) + 0.5) * cellM,
  }));
  return { lights: lights.length, reach };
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
  const [without, withThem] = [all.filter(({ reef }) => reef === undefined), all].map((props) =>
    lit({ terrain, all: props })
  );
  const cellAt = (x, y) => Math.floor(y / terrain.cellM) * cols + Math.floor(x / terrain.cellM);
  const byCliff = ({ x, y }) =>
    [1, -1, cols, -cols].some((off) => floor[cellAt(x, y)] - floor[cellAt(x, y) + off] >= 1000);
  const most = (reach) => Math.max(...reach.map(({ n }) => n));
  const pair = (of) => `${of(without)} without them, ${of(withThem)} with`;
  console.log(`  lights: ${pair(({ lights }) => lights)}`);
  console.log(`  the most that reach a cell: ${pair(({ reach }) => most(reach))}`);
  console.log(
    `  the most in the 250 m beside a cliff: ${pair(({ reach }) => most(reach.filter(byCliff)))}`
  );
  const hearts = stood.filter(({ reef }) => reef > 0);
  for (const slug of new Set(hearts.map((prop) => prop.slug))) {
    const [off, kind] = map.hazards
      .flatMap(({ x, y, radiusM, kind }) =>
        hearts
          .filter((heart) => heart.slug === slug)
          .map(({ xM, yM }) => [Math.abs(Math.hypot(xM - x, yM - y) - radiusM), kind])
      )
      .sort((a, b) => a[0] - b[0])[0];
    console.log(`  the hazard's rim nearest a group of ${slug}: ${kind}'s, ${off.toFixed(0)} m`);
  }
}
