/**
 * How often the view draws a hull off its depth on the Kelp Labyrinth, or on
 * another map drawn worn, on the plain ground and on the worn one (#2417). The
 * view lifts a hull the drawn ground would cover (`PerspectiveView.place`), so
 * ground drawn over water a hull may sail shows as a hull that hops.
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2417/lift.mjs <work|deep|floor> [seeds] [map]
 *
 * 24 Corvettes sail to random open places over the map's middle for 240 s, a new
 * order a minute, by the simulation's own routes: `work` at 600 m, `deep` between
 * 900 m and a little off the map's floor, `floor` along the ground. Each is read
 * once a second, and one track is read against both grounds, so the two differ by
 * the drawing alone. On a map with Abyssal ground they are the Directorate's, which
 * it does not crush (`WATERS`, #2449). It does
 * so from `seeds` seeds, 12 unless given, and prints the mean and each seed's
 * own share, and what does the lifting: the bumps of the cell the hull is over, or
 * a wall that is drawn into it. Last come the hulls that lay still inside a drawn
 * wall, the longest first. The tracks are the simulation's at the commit it runs on, so a
 * change to how a hull moves moves them: quote the commit beside the counts.
 */
import {
  DEPTH_VISUAL_M_PER_M,
  Faction,
  SIM,
  UnitKind,
} from '../../../packages/shared/dist/index.js';
import { Position } from '../../../packages/backend/src/sim/components.ts';
import { mapById, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';
import { Match } from '../../../packages/backend/src/sim/match.ts';
import { Rng } from '../../../packages/backend/src/sim/rng.ts';
import { spawnUnit } from '../../../packages/backend/src/sim/world.ts';
import {
  rockTopDepthM,
  seabedDepthAtM,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../../../packages/frontend/src/game/seabed.ts';

const which = process.argv[2] ?? 'work';
const seeds = Number(process.argv[3] ?? 12);
const mapId = process.argv[4] ?? 'kelp-labyrinth';

/** How deep `deep` goes on a map, metres, and the navy that sails it. */
const WATERS = {
  'kelp-labyrinth': { deepM: 1600, faction: Faction.Bathyarch },
  'ventfront-divide': { deepM: 2400, faction: Faction.Directorate },
};
const { deepM, faction } = WATERS[mapId];
const map = mapById(mapId);
const terrain = terrainFor(map).serialize();
const [seed, rockTopM] = [seabedSeed(terrain), rockTopDepthM(terrain)];
const cell = (x, y) => Math.floor(y / terrain.cellM) * terrain.cols + Math.floor(x / terrain.cellM);

/** As `PerspectiveView.place`: 4 world metres over the drawn ground at the least. */
const CLEAR_M = 4;
const FAR_M = 25;
/** Ground this far over its cell's own floor is a wall's, metres of depth: no relief stands so high. */
const WALL_M = 150;
const GROUNDS = { plain: false, worn: true };

/** By ground, the readings over each kind: how many are lifted, the most, and by which hulls over `FAR_M`. */
const by = Object.fromEntries(
  Object.keys(GROUNDS).map((name) => [
    name,
    { bumps: { lifted: 0, most: 0, far: new Set() }, wall: { lifted: 0, most: 0, far: new Set() } },
  ])
);

/** By ground, the hulls that lay still inside a drawn wall: for how long, where, and how far off at most. */
const rests = Object.fromEntries(Object.keys(GROUNDS).map((name) => [name, new Map()]));

/** One seed's tracks: how far each reading is lifted on each ground, world metres. */
function sail(orders) {
  const rng = new Rng(orders);
  const between = (from, to) => from + rng.next() * (to - from);
  const match = new Match(map, { fauna: false, seed: 5 });
  const hulls = Array.from({ length: 24 }, (_, i) =>
    spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction,
      x: 700 + 60 * (i % 6),
      y: 700 + 60 * Math.floor(i / 6),
      depth: 600,
    })
  );
  const order = (hull) => {
    for (let tries = 0; tries < 60; tries++) {
      const [x, y] = [between(1200, 6800), between(1200, 6800)];
      const floor = terrain.floor[cell(x, y)];
      const depth = which === 'floor' ? floor : which === 'deep' ? between(900, deepM) : 600;
      if (depth > floor || terrain.ceiling[cell(x, y)] >= depth) continue;
      match.orderMove(0, hull, x, y, false, depth);
      return;
    }
  };
  const lifts = { plain: [], worn: [] };
  hulls.forEach(order);
  for (let tick = 1; tick <= 240 * SIM.TICK_HZ; tick++) {
    match.update(1000 / SIM.TICK_HZ);
    if (tick % (60 * SIM.TICK_HZ) === 0) hulls.forEach(order);
    if (tick % SIM.TICK_HZ !== 0) continue;
    for (const hull of hulls) {
      const [x, y, depth] = [Position.x[hull], Position.y[hull], Position.depth[hull]];
      for (const [name, worn] of Object.entries(GROUNDS)) {
        const ground = seabedDepthAtM(terrain, seed, rockTopM, x, y, worn, false);
        const lift = Math.max(0, (depth - ground) * DEPTH_VISUAL_M_PER_M + CLEAR_M);
        lifts[name].push(lift);
        if (lift <= 0.5) continue;
        const kind = by[name][terrain.floor[cell(x, y)] - ground > WALL_M ? 'wall' : 'bumps'];
        if (kind === by[name].wall) {
          const id = `${orders}:${hull}`;
          const at = `${id}:${Math.round(x)},${Math.round(y)}`;
          const rest = rests[name].get(at) ?? { id, x, y, seconds: 0, most: 0 };
          rests[name].set(at, rest);
          rest.seconds++;
          rest.most = Math.max(rest.most, lift);
        }
        kind.lifted++;
        kind.most = Math.max(kind.most, lift);
        if (lift > FAR_M) kind.far.add(`${orders}:${hull}`);
      }
    }
  }
  return lifts;
}

const runs = Array.from({ length: seeds }, (_, i) => sail(i + 1));
const share = (lifts, over) => (100 * lifts.filter((m) => m > over).length) / lifts.length;
const mean = (all) => all.reduce((sum, v) => sum + v, 0) / all.length;
for (const name of Object.keys(GROUNDS)) {
  const [any, far] = [0.5, FAR_M].map((over) => runs.map((run) => share(run[name], over)));
  console.log(
    `${which} ${name}: lifted ${mean(any).toFixed(2)} %, by over ${FAR_M} m ${mean(far).toFixed(2)} %;`,
    `by seed ${any.map((v) => v.toFixed(2)).join(' ')}`
  );
  for (const [kind, { lifted, most, far: hulls }] of Object.entries(by[name])) {
    console.log(
      `  by ${kind === 'wall' ? 'a wall drawn into its cell' : "its own ground's bumps"}: ${lifted} readings,`,
      `the most ${most.toFixed(0)} m, by over ${FAR_M} m ${hulls.size} of ${24 * seeds} hulls`
    );
  }
  const still = [...rests[name].values()].filter(({ seconds }) => seconds >= 10);
  still.sort((a, b) => b.seconds - a.seconds);
  const shown = still
    .slice(0, 5)
    .map(
      ({ x, y, seconds, most }) =>
        `${seconds} s at ${x.toFixed(0)},${y.toFixed(0)} to ${most.toFixed(0)} m`
    );
  console.log(
    `  still inside a drawn wall for 10 s or more: ${new Set(still.map(({ id }) => id)).size} hulls; ${shown.join('; ')}`
  );
}
