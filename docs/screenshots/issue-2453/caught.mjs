/**
 * Where a hull that is in the ground itself is drawn, and how far over its own depth: where a
 * mission's rock closes over one, Sorrowgate's arch first, and near the side of any higher
 * ground on every shipped map, where a vent's blast may throw one (#2453).
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2453/caught.mjs
 *
 * "Left where it is" lifts the hull over the ground at its own place, as the view did before.
 * The way it goes aside is from where the ground before had it drawn to where the new one does.
 * A crossing sails straight through the rock from one side to the other, half a metre at a
 * time, on lines 50 m apart both ways: how far the most of those steps moves what is drawn.
 */
import { FOLLOW_FLOOR } from '../../../packages/shared/dist/index.js';
import { MAPS, MISSION_MAPS, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';
import {
  LEDGER_ASSET_RECOVERY,
  PROLOGUE_SORROWGATE,
} from '../../../packages/backend/src/sim/missions/index.ts';
import { standBesideWall } from '../../../packages/frontend/src/game/besideWall.ts';
import {
  buildHeightGrid,
  depthToWorldY,
  onTriangles,
  rockTopDepthM,
  seabedDepthAtM,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { ERODED_MAPS, seabedSeed } from '../../../packages/frontend/src/game/seabed.ts';

/** As `PerspectiveView.place`: 4 world metres over the drawn ground at the least. */
const CLEAR_M = 4;
const FAR_M = 25;

/** A ground as the view draws it: its mesh, and how far it lifts a hull at a place, metres as drawn. */
function groundOf(terrain, worn) {
  const grid = worn
    ? buildHeightGrid(terrain, undefined, undefined, true, false, true)
    : buildHeightGrid(terrain);
  const [seed, topM] = [seabedSeed(terrain), rockTopDepthM(terrain)];
  const under = (x, y) =>
    worn
      ? onTriangles(grid, grid.y, x, y)
      : depthToWorldY(seabedDepthAtM(terrain, seed, topM, x, y));
  return {
    drawn: (x, y, depthM) => {
      const at = { x, y };
      standBesideWall(grid, at, depthToWorldY(depthM));
      return at;
    },
    lift: (x, y, depthM) => Math.max(0, under(x, y) + CLEAR_M - depthToWorldY(depthM)),
  };
}
const part = (sorted, share) => sorted[Math.floor(share * (sorted.length - 1))].toFixed(0);
const sort = (all) => all.sort((a, b) => a - b);

// What a mission closes over open water, on a lattice of 10 m, before the change and after it.
function closes({ mapId, beats, regions }, closings) {
  const water = terrainFor(MISSION_MAPS.find(({ id }) => id === mapId));
  for (const [region, depths] of closings) {
    const before = groundOf(structuredClone(water.serialize()), false);
    const area = regions.find(({ id }) => id === region);
    const { atTick } = beats.find((beat) => beat.kind === 'ground' && beat.region === region);
    const [endX, endY] = [area.x + area.widthM, area.y + area.heightM];
    const places = [];
    for (const depthM of depths) {
      for (let y = area.y + 5; y < endY; y += 10) {
        for (let x = area.x + 5; x < endX; x += 10) {
          if (water.admits(x, y, depthM)) places.push({ x, y, depthM });
        }
      }
    }
    for (const beat of beats.filter((at) => at.kind === 'ground' && at.atTick === atTick)) {
      const { x, y, widthM, heightM } = regions.find(({ id }) => id === beat.region);
      water.fillGround(x, y, widthM, heightM, beat);
    }
    const after = groundOf(structuredClone(water.serialize()), false);
    for (const depthM of depths) {
      const caught = places.filter(
        (at) => at.depthM === depthM && !water.admits(at.x, at.y, depthM)
      );
      const [lifts, now, ways] = [[], [], []];
      for (const { x, y } of caught) {
        const [was, is] = [before.drawn(x, y, depthM), after.drawn(x, y, depthM)];
        lifts.push(after.lift(x, y, depthM));
        now.push(after.lift(is.x, is.y, depthM));
        ways.push(Math.hypot(is.x - was.x, is.y - was.y));
      }
      for (const all of [lifts, now, ways]) sort(all);
      // Through rock alone: a line that leaves it for water and comes back is two crossings.
      const steps = { far: 0, x: 0, y: 0 };
      const cross = (line) => {
        let last = null;
        for (const { x, y } of line) {
          const at = water.admits(x, y, depthM) ? null : after.drawn(x, y, depthM);
          const far = at === null || last === null ? 0 : Math.hypot(at.x - last.x, at.y - last.y);
          if (far > steps.far) Object.assign(steps, { far, x, y });
          last = at;
        }
      };
      const half = (length) => Array.from({ length: length * 2 }, (_, k) => k / 2 + 0.25);
      for (let x = area.x + 25; x < endX; x += 50) {
        cross(half(area.heightM).map((along) => ({ x, y: area.y + along })));
      }
      for (let y = area.y + 25; y < endY; y += 50) {
        cross(half(area.widthM).map((along) => ({ x: area.x + along, y })));
      }
      const up = now.filter((m) => m > FAR_M).length;
      console.log(
        `${mapId}, ${region} at ${depthM} m, ${caught.length} places: left where it is, up ${part(lifts, 0.5)} m;`,
        `drawn beside the rock, up by over ${FAR_M} m at ${up}, ${part(now, 1)} m at most,`,
        `and ${part(ways, 0.5)} m aside in the middle, ${part(ways, 1)} m at most;`,
        `crossing, ${steps.far.toFixed(0)} m in one step at ${steps.x.toFixed(0)}, ${steps.y.toFixed(0)}`
      );
    }
  }
}
closes(PROLOGUE_SORROWGATE, [['arch-span', [600, 1000, 1450]]]);
closes(LEDGER_ASSET_RECOVERY, [
  ['fall-stage', [1000, 1120]],
  ['face', [1000, 1120]],
]);

// 20 and 80 m into any ground that stands 25 m and more over water beside it, as drawn.
const total = { places: 0, left: 0, now: 0 };
for (const map of [...MAPS, ...MISSION_MAPS]) {
  const terrain = terrainFor(map).serialize();
  const { cols, rows, cellM, floor, ceiling } = terrain;
  const topM = (cell) => (ceiling[cell] > floor[cell] ? rockTopDepthM(terrain) : floor[cell]);
  for (const worn of ERODED_MAPS.has(map.id) ? [false, true] : [false]) {
    const ground = groundOf(terrain, worn);
    const [left, now] = [[], []];
    for (let cell = 0; cell < cols * rows; cell++) {
      const [col, line] = [cell % cols, Math.floor(cell / cols)];
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const beside = (line + dy) * cols + col + dx;
        if (col + dx < 0 || col + dx >= cols || line + dy < 0 || line + dy >= rows) continue;
        if (ceiling[beside] > floor[beside]) continue;
        const low = floor[beside] - FOLLOW_FLOOR.CLEARANCE_M;
        for (const depthM of [(ceiling[beside] + low) / 2, low]) {
          if (depthToWorldY(topM(cell)) - depthToWorldY(depthM) < FAR_M) continue;
          for (const into of [20, 80]) {
            for (const along of [-60, 60]) {
              const x = (col + 0.5) * cellM + dx * (cellM / 2 - into) + (dx === 0 ? along : 0);
              const y = (line + 0.5) * cellM + dy * (cellM / 2 - into) + (dy === 0 ? along : 0);
              const at = ground.drawn(x, y, depthM);
              left.push(ground.lift(x, y, depthM));
              now.push(ground.lift(at.x, at.y, depthM));
            }
          }
        }
      }
    }
    if (left.length === 0) continue;
    const far = (all) => all.filter((m) => m > FAR_M).length;
    total.places += left.length;
    total.left += far(left);
    total.now += far(now);
    console.log(
      `${map.id}${worn ? ', worn' : ''}: ${left.length} places in higher ground; up by over ${FAR_M} m:`,
      `left where it is ${far(left)}, drawn beside it ${far(now)}`
    );
  }
}
console.log(total);
