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
 * it does not crush (`WATERS`, #2449). `work` and `floor` take any shipped map, and `deep`
 * any with water under 900 m, which Marr Plateau and Kell Shoulder have not; on a campaign
 * map they start at random open places too (#2453). It does
 * so from `seeds` seeds, 12 unless given, and prints the mean and each seed's
 * own share, and what does the lifting: the bumps of the cell the hull is over, or
 * a wall that is drawn into it. Last come the hulls that lay still inside a drawn
 * wall, the longest first. The tracks are the simulation's at the commit it runs on, so a
 * change to how a hull moves moves them: quote the commit beside the counts.
 *
 * Since #2453 the view draws such a hull beside the wall (besideWall.ts). The last line of
 * each ground reads the same tracks so: how far a hull is lifted there and how much of that
 * is a wall's, how far off its own place it is drawn, and, read every tick, how often it
 * is set over at a stroke. Everything above it is what the view did before.
 */
import {
  DEPTH_VISUAL_M_PER_M,
  Faction,
  FOLLOW_FLOOR,
  SIM,
  UnitKind,
} from '../../../packages/shared/dist/index.js';
import { Position } from '../../../packages/backend/src/sim/components.ts';
import { MAPS, MISSION_MAPS, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';
import { Match } from '../../../packages/backend/src/sim/match.ts';
import { Rng } from '../../../packages/backend/src/sim/rng.ts';
import { spawnUnit } from '../../../packages/backend/src/sim/world.ts';
import { standBesideWall } from '../../../packages/frontend/src/game/besideWall.ts';
import {
  buildHeightGrid,
  depthToWorldY,
  onTriangles,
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
  'abyssal-rift-corridor': { deepM: 2400, faction: Faction.Directorate },
};
const map = [...MAPS, ...MISSION_MAPS].find(({ id }) => id === mapId);
const terrain = terrainFor(map).serialize();
const [widthM, heightM] = [terrain.cols * terrain.cellM, terrain.rows * terrain.cellM];
const { deepM, faction } = WATERS[mapId] ?? {
  deepM: Math.max(...terrain.floor),
  faction: Faction.Directorate,
};
const [seed, rockTopM] = [seabedSeed(terrain), rockTopDepthM(terrain)];
const cell = (x, y) => Math.floor(y / terrain.cellM) * terrain.cols + Math.floor(x / terrain.cellM);

/** As `PerspectiveView.place`: 4 world metres over the drawn ground at the least. */
const CLEAR_M = 4;
const FAR_M = 25;
const FLOOR_M = FOLLOW_FLOOR.CLEARANCE_M;
/** Ground this far over its cell's own floor is a wall's, metres of depth: no relief stands so high. */
const WALL_M = 150;
const GROUNDS = { plain: false, worn: true };
/** Each ground as the view meshes it, and by ground what standing beside a wall gives. */
const meshes = Object.fromEntries(
  Object.entries(GROUNDS).map(([name, worn]) => [
    name,
    buildHeightGrid(terrain, seed, rockTopM, worn, false, worn),
  ])
);
const beside = Object.fromEntries(
  Object.keys(GROUNDS).map((name) => [
    name,
    { most: 0, byWall: 0, far: new Set(), off: [], readings: 0, strokes: 0, longest: 0 },
  ])
);
/** A tick's change of how far off its place a hull is drawn that reads as a stroke, metres. */
const STROKE_M = 10;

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
  /** A random open place over the map's middle, as deep as `which` sails. */
  const somewhere = () => {
    for (let tries = 0; tries < 60; tries++) {
      const [x, y] = [widthM, heightM].map((size) => between(0.15 * size, 0.85 * size));
      const floor = terrain.floor[cell(x, y)];
      const depth = which === 'floor' ? floor : which === 'deep' ? between(900, deepM) : 600;
      if (depth <= floor && terrain.ceiling[cell(x, y)] < depth) return { x, y, depth };
    }
    throw new Error(`no open water ${which} on ${mapId}`);
  };
  const hulls = Array.from({ length: 24 }, (_, i) => {
    const home = { x: 700 + 60 * (i % 6), y: 700 + 60 * Math.floor(i / 6), depth: 600 };
    const start = mapId in WATERS ? home : somewhere();
    // Off the floor, as a hull that follows it is kept.
    start.depth = Math.min(start.depth, terrain.floor[cell(start.x, start.y)] - FLOOR_M);
    return spawnUnit(match.world, { kind: UnitKind.Corvette, slot: 0, faction, ...start });
  });
  const order = (hull) => {
    const { x, y, depth } = somewhere();
    match.orderMove(0, hull, x, y, false, depth);
  };
  const lifts = { plain: [], worn: [] };
  const offs = { plain: new Map(), worn: new Map() };
  hulls.forEach(order);
  for (let tick = 1; tick <= 240 * SIM.TICK_HZ; tick++) {
    match.update(1000 / SIM.TICK_HZ);
    if (tick % (60 * SIM.TICK_HZ) === 0) hulls.forEach(order);
    for (const hull of hulls) {
      const [x, y, depth] = [Position.x[hull], Position.y[hull], Position.depth[hull]];
      for (const name of Object.keys(GROUNDS)) {
        const at = { x, y };
        standBesideWall(meshes[name], at, depthToWorldY(depth));
        const off = [at.x - x, at.y - y];
        const was = offs[name].get(hull) ?? off;
        offs[name].set(hull, off);
        const change = Math.hypot(off[0] - was[0], off[1] - was[1]);
        if (change > STROKE_M) beside[name].strokes++;
        beside[name].longest = Math.max(beside[name].longest, change);
      }
    }
    if (tick % SIM.TICK_HZ !== 0) continue;
    for (const hull of hulls) {
      const [x, y, depth] = [Position.x[hull], Position.y[hull], Position.depth[hull]];
      for (const [name, worn] of Object.entries(GROUNDS)) {
        const ground = seabedDepthAtM(terrain, seed, rockTopM, x, y, worn, false);
        const lift = Math.max(0, (depth - ground) * DEPTH_VISUAL_M_PER_M + CLEAR_M);
        lifts[name].push(lift);
        const [offX, offY] = offs[name].get(hull);
        const at = { x: x + offX, y: y + offY };
        // On the worn ground the view reads the mesh itself under a hull, steep as its faces are.
        const under = worn
          ? onTriangles(meshes[name], meshes[name].y, at.x, at.y)
          : depthToWorldY(seabedDepthAtM(terrain, seed, rockTopM, at.x, at.y, worn, false));
        const left = Math.max(0, under - depthToWorldY(depth) + CLEAR_M);
        const now = beside[name];
        now.readings++;
        now.most = Math.max(now.most, left);
        const bare = onTriangles(meshes[name], meshes[name].bare, at.x, at.y);
        now.byWall = Math.max(now.byWall, bare - depthToWorldY(depth) + CLEAR_M);
        if (left > FAR_M) now.far.add(`${orders}:${hull}`);
        if (offX !== 0 || offY !== 0) now.off.push(Math.hypot(offX, offY));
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
  const now = beside[name];
  now.off.sort((a, b) => a - b);
  const at = (part) => (now.off[Math.floor(part * (now.off.length - 1))] ?? 0).toFixed(0);
  console.log(
    `  drawn beside its wall: the most ${now.most.toFixed(1)} m up, ${now.byWall.toFixed(1)} m by a wall, by over ${FAR_M} m ${now.far.size} of ${24 * seeds} hulls;`,
    `${((100 * now.off.length) / now.readings).toFixed(1)} % of readings drawn aside, by ${at(0.5)} m in the middle, the most ${at(1)} m;`,
    `set over by over ${STROKE_M} m in a tick ${now.strokes} times, ${now.longest.toFixed(0)} m at most`
  );
}
