/**
 * How near one another the hulls of a fleet are drawn in the Kelp Labyrinth's corridors, one
 * cell wide, now that each is drawn beside the walls (#2453).
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2453/fleet.mjs [seeds]
 *
 * Eight Corvettes, 40 m apart, sail the corridors' floor together for 150 s, a new order every
 * 50 s, from 24 seeds unless given. Each pair within 150 m of one another is read three times
 * a second: how near they are in the water, and how near they are drawn, before and now.
 */
import { Faction, SIM, UnitKind } from '../../../packages/shared/dist/index.js';
import { Position } from '../../../packages/backend/src/sim/components.ts';
import { mapById, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';
import { Match } from '../../../packages/backend/src/sim/match.ts';
import { Rng } from '../../../packages/backend/src/sim/rng.ts';
import { spawnUnit } from '../../../packages/backend/src/sim/world.ts';
import { standBesideWall } from '../../../packages/frontend/src/game/besideWall.ts';
import {
  buildHeightGrid,
  depthToWorldY,
  onTriangles,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';

const seeds = Number(process.argv[2] ?? 24);
const [NEAR_M, PAIR_M, CLEAR_M, FLOOR_M, DEPTH_M] = [30, 150, 4, 1800, 1770];
const map = mapById('kelp-labyrinth');
const terrain = terrainFor(map).serialize();
const { cols, cellM } = terrain;
const GRIDS = {
  Low: buildHeightGrid(terrain),
  High: buildHeightGrid(terrain, undefined, undefined, true, false, true),
};
const corridors = terrain.floor.flatMap((floor, cell) =>
  floor === FLOOR_M && terrain.ceiling[cell] === 0 ? [cell] : []
);
const read = Object.fromEntries(
  Object.keys(GRIDS).map((name) => [name, { pairs: 0, water: 0, before: 0, now: 0 }])
);

const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** A hull where it is, where the view lifted it to, and where it is drawn now, world metres. */
function places(grid, [x, y, depth]) {
  const worldY = depthToWorldY(depth);
  const over = (px, py) => Math.max(worldY, onTriangles(grid, grid.y, px, py) + CLEAR_M);
  const at = { x, y };
  standBesideWall(grid, at, worldY);
  return { water: [x, worldY, y], before: [x, over(x, y), y], now: [at.x, over(at.x, at.y), at.y] };
}

for (let seed = 1; seed <= seeds; seed++) {
  const rng = new Rng(seed);
  const match = new Match(map, { fauna: false, seed: 5 });
  const somewhere = () => {
    const cell = corridors[Math.floor(rng.next() * corridors.length)];
    return [((cell % cols) + 0.5) * cellM, (Math.floor(cell / cols) + 0.5) * cellM];
  };
  const [homeX, homeY] = somewhere();
  const hulls = Array.from({ length: 8 }, (_, i) =>
    spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: homeX - 60 + 40 * (i % 4),
      y: homeY - 20 + 40 * Math.floor(i / 4),
      depth: DEPTH_M,
    })
  );
  for (let tick = 0; tick < 150 * SIM.TICK_HZ; tick++) {
    if (tick % (50 * SIM.TICK_HZ) === 0) {
      const [x, y] = somewhere();
      for (const hull of hulls) match.orderMove(0, hull, x, y, false, FLOOR_M);
    }
    match.update(1000 / SIM.TICK_HZ);
    if (tick % 20 !== 0) continue;
    for (const [name, grid] of Object.entries(GRIDS)) {
      const fleet = hulls.map((hull) =>
        places(grid, [Position.x[hull], Position.y[hull], Position.depth[hull]])
      );
      fleet.forEach((a, i) => {
        for (const b of fleet.slice(i + 1)) {
          if (apart(a.water, b.water) > PAIR_M) continue;
          read[name].pairs++;
          for (const way of ['water', 'before', 'now'])
            if (apart(a[way], b[way]) < NEAR_M) read[name][way]++;
        }
      });
    }
  }
}
for (const [name, { pairs, water, before, now }] of Object.entries(read)) {
  const share = (count) => `${((100 * count) / pairs).toFixed(2)} %`;
  console.log(
    `${name}: ${pairs} readings of a pair; under ${NEAR_M} m apart in the water ${share(water)},`,
    `as drawn before ${share(before)}, as drawn now ${share(now)}`
  );
}
