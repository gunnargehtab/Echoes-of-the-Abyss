/**
 * How often the view draws a hull off its depth on the Kelp Labyrinth, on the
 * plain ground and on the worn one (#2417). The view lifts a hull the drawn
 * ground would cover (`PerspectiveView.place`), so ground drawn over water a
 * hull may sail shows as a hull that hops.
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2417/lift.mjs <work|deep|floor> [seed]
 *
 * 24 Corvettes sail to random open places over the maze for 240 s, a new order
 * a minute, by the simulation's own routes: `work` at 600 m, `deep` at 900 to
 * 1,600 m, `floor` along the ground. Each is read once a second, and one track
 * is read against both grounds, so the two differ by the drawing alone.
 */
import {
  DEPTH_VISUAL_M_PER_M,
  Faction,
  SIM,
  UnitKind,
} from '../../../packages/shared/dist/index.js';
import { Position } from '../../../packages/backend/src/sim/components.ts';
import { KELP_LABYRINTH, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';
import { Match } from '../../../packages/backend/src/sim/match.ts';
import { Rng } from '../../../packages/backend/src/sim/rng.ts';
import { spawnUnit } from '../../../packages/backend/src/sim/world.ts';
import {
  rockTopDepthM,
  seabedDepthAtM,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../../../packages/frontend/src/game/seabed.ts';

const which = process.argv[2] ?? 'work';
const rng = new Rng(Number(process.argv[3] ?? 11));
const between = (from, to) => from + rng.next() * (to - from);

const terrain = terrainFor(KELP_LABYRINTH).serialize();
const [seed, rockTopM] = [seabedSeed(terrain), rockTopDepthM(terrain)];
const cell = (x, y) => Math.floor(y / terrain.cellM) * terrain.cols + Math.floor(x / terrain.cellM);

const match = new Match(KELP_LABYRINTH, { fauna: false, seed: 5 });
const hulls = Array.from({ length: 24 }, (_, i) =>
  spawnUnit(match.world, {
    kind: UnitKind.Corvette,
    slot: 0,
    faction: Faction.Bathyarch,
    x: 700 + 60 * (i % 6),
    y: 700 + 60 * Math.floor(i / 6),
    depth: 600,
  })
);
const order = (hull) => {
  for (let tries = 0; tries < 60; tries++) {
    const [x, y] = [between(1200, 6800), between(1200, 6800)];
    const floor = terrain.floor[cell(x, y)];
    const depth = which === 'floor' ? floor : which === 'deep' ? between(900, 1600) : 600;
    if (depth > floor || terrain.ceiling[cell(x, y)] >= depth) continue;
    match.orderMove(0, hull, x, y, false, depth);
    return;
  }
};

/** As `PerspectiveView.place`: 4 world metres over the drawn ground at the least. */
const CLEAR_M = 4;
const FAR_M = 25;
const read = { plain: [], worn: [] };
hulls.forEach(order);
for (let tick = 1; tick <= 240 * SIM.TICK_HZ; tick++) {
  match.update(1000 / SIM.TICK_HZ);
  if (tick % (60 * SIM.TICK_HZ) === 0) hulls.forEach(order);
  if (tick % SIM.TICK_HZ !== 0) continue;
  for (const hull of hulls) {
    const [x, y, depth] = [Position.x[hull], Position.y[hull], Position.depth[hull]];
    for (const [name, worn] of [
      ['plain', false],
      ['worn', true],
    ]) {
      const ground = seabedDepthAtM(terrain, seed, rockTopM, x, y, worn, false);
      read[name].push(Math.max(0, (depth - ground) * DEPTH_VISUAL_M_PER_M + CLEAR_M));
    }
  }
}
for (const [name, lifts] of Object.entries(read)) {
  const share = (over) =>
    `${((100 * lifts.filter((m) => m > over).length) / lifts.length).toFixed(2)} %`;
  console.log(
    which,
    name,
    `${lifts.length} readings, lifted ${share(0.5)}, by over ${FAR_M} m ${share(FAR_M)}`
  );
}
