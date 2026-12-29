/**
 * How far apart Low and High draw the same hull beside a wall, on the maps High draws worn: each
 * quality goes by the wall it draws (#2453). Every other map has one ground at both.
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2453/apart.mjs [pitch]
 *
 * Asked of every place on a lattice, 35 m unless given, at two depths in open water and 30 m off
 * the floor as a hull that follows it is kept, wherever either quality draws the hull aside.
 */
import { MAPS, MISSION_MAPS, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';
import { homeCellIndex, isRock } from '../../../packages/frontend/src/game/authoredFloor.ts';
import { standBesideWall } from '../../../packages/frontend/src/game/besideWall.ts';
import {
  buildHeightGrid,
  depthToWorldY,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { ERODED_MAPS } from '../../../packages/frontend/src/game/seabed.ts';

const PITCH_M = Number(process.argv[2] ?? 35);
const FLOOR_M = 30;

const maps = [...MAPS, ...MISSION_MAPS];
for (const map of maps.filter(({ id }) => ERODED_MAPS.has(id))) {
  const terrain = terrainFor(map).serialize();
  const { cols, rows, cellM, floor, ceiling } = terrain;
  const low = buildHeightGrid(terrain);
  const high = buildHeightGrid(terrain, undefined, undefined, true, false, true);
  const drawn = (grid, x, y, worldY) => {
    const at = { x, y };
    standBesideWall(grid, at, worldY);
    return at;
  };
  const apart = [];
  for (let y = PITCH_M / 2; y < rows * cellM; y += PITCH_M) {
    for (let x = PITCH_M / 2; x < cols * cellM; x += PITCH_M) {
      const cell = homeCellIndex(terrain, x, y);
      if (isRock(terrain, cell)) continue;
      const [top, bottom] = [ceiling[cell], Math.max(ceiling[cell], floor[cell] - FLOOR_M)];
      for (const share of [0.4, 0.8, 1]) {
        const worldY = depthToWorldY(top + (bottom - top) * share);
        const [a, b] = [drawn(low, x, y, worldY), drawn(high, x, y, worldY)];
        if (a.x === x && a.y === y && b.x === x && b.y === y) continue;
        apart.push(Math.hypot(a.x - b.x, a.y - b.y));
      }
    }
  }
  apart.sort((a, b) => a - b);
  const at = (part) => apart[Math.floor(part * (apart.length - 1))].toFixed(0);
  console.log(
    `${map.id}: ${apart.length} places by a wall; apart ${at(0.5)} m in the middle,`,
    `${at(0.9)} m for one in ten, ${at(1)} m at most`
  );
}
console.log(`${maps.length - ERODED_MAPS.size} of ${maps.length} maps draw one ground at both`);
