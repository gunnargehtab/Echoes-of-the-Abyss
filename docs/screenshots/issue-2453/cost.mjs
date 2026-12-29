/**
 * What one question costs: where a hull is drawn (`standBesideWall`, #2453).
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2453/cost.mjs
 *
 * Asked of every place on a lattice of 35 m over the three skirmish maps, 30 m off the floor
 * as a hull that follows it is kept, and told apart by whether a wall is drawn over the place.
 * The best of 25 passes, since a slower one timed the machine.
 */
import { MAPS, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';
import { homeCellIndex, isRock } from '../../../packages/frontend/src/game/authoredFloor.ts';
import { BESIDE_WALL, standBesideWall } from '../../../packages/frontend/src/game/besideWall.ts';
import {
  buildHeightGrid,
  depthToWorldY,
  onTriangles,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { ERODED_MAPS } from '../../../packages/frontend/src/game/seabed.ts';

const [PITCH_M, FLOOR_M, PASSES] = [35, 30, 25];

for (const map of MAPS) {
  const terrain = terrainFor(map).serialize();
  const { cols, rows, cellM, floor } = terrain;
  for (const worn of ERODED_MAPS.has(map.id) ? [false, true] : [false]) {
    const grid = worn
      ? buildHeightGrid(terrain, undefined, undefined, true, false, true)
      : buildHeightGrid(terrain);
    const places = { wall: [], clear: [] };
    for (let y = PITCH_M / 2; y < rows * cellM; y += PITCH_M) {
      for (let x = PITCH_M / 2; x < cols * cellM; x += PITCH_M) {
        const cell = homeCellIndex(terrain, x, y);
        if (isRock(terrain, cell)) continue;
        const worldY = depthToWorldY(floor[cell] - FLOOR_M);
        const over = onTriangles(grid, grid.bare, x, y) - worldY > BESIDE_WALL.OVER_M;
        places[over ? 'wall' : 'clear'].push([x, y, worldY]);
      }
    }
    const microseconds = (list) => {
      const at = { x: 0, y: 0 };
      let best = Infinity;
      for (let pass = 0; pass < PASSES; pass++) {
        const start = performance.now();
        for (const [x, y, worldY] of list) {
          at.x = x;
          at.y = y;
          standBesideWall(grid, at, worldY);
        }
        best = Math.min(best, performance.now() - start);
      }
      return ((1000 * best) / list.length).toFixed(2);
    };
    console.log(
      `${map.id}, ${worn ? 'worn' : 'plain'}: under a wall ${microseconds(places.wall)} µs`,
      `(${places.wall.length} places), elsewhere ${microseconds(places.clear)} µs (${places.clear.length})`
    );
  }
}
