/**
 * Where the beam of a hull beside a wall starts at High, when the hull's bow lamp is in that
 * wall: straight up from the lamp, as every start in the ground was lifted, and at the nearest
 * place over the ground, up or back along the hull (searchlights.ts `hangAt`, #2453).
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2453/lamps.mjs
 *
 * Asked of every hull that a wall sets aside on a lattice of 60 m, 30 m off the floor, at eight
 * headings, with its lamp 40 m ahead of its middle.
 */
import { HIGH_GRAPHICS } from '../../../packages/shared/dist/index.js';
import { MAPS, MISSION_MAPS, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';
import { homeCellIndex, isRock } from '../../../packages/frontend/src/game/authoredFloor.ts';
import { standBesideWall } from '../../../packages/frontend/src/game/besideWall.ts';
import {
  buildHeightGrid,
  depthToWorldY,
  onTriangles,
  rockTopDepthM,
  seabedDepthAtM,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { searchlightsOf } from '../../../packages/frontend/src/game/searchlights.ts';
import { ERODED_MAPS, seabedSeed } from '../../../packages/frontend/src/game/seabed.ts';

const { LAMP_CLEAR_M, GAIN_SIG_CAP } = HIGH_GRAPHICS.SEARCHLIGHT;
const [PITCH_M, AHEAD_M] = [60, 40];
const maps = ['ventfront-divide', 'kelp-labyrinth', 'abyssal-rift-corridor'];

for (const map of [...MAPS, ...MISSION_MAPS].filter(({ id }) => maps.includes(id))) {
  const worn = ERODED_MAPS.has(map.id);
  const terrain = terrainFor(map).serialize();
  const { cols, rows, cellM, floor, ceiling } = terrain;
  const grid = worn
    ? buildHeightGrid(terrain, undefined, undefined, true, false, true)
    : buildHeightGrid(terrain);
  const [seed, topM] = [seabedSeed(terrain), rockTopDepthM(terrain)];
  const groundY = (x, z) => depthToWorldY(seabedDepthAtM(terrain, seed, topM, x, z, worn, !worn));
  let hulls = 0;
  const [up, nearest] = [[], []];
  for (let z = PITCH_M / 3; z < rows * cellM; z += PITCH_M) {
    for (let x = PITCH_M / 3; x < cols * cellM; x += PITCH_M) {
      const cell = homeCellIndex(terrain, x, z);
      if (isRock(terrain, cell)) continue;
      const at = { x, y: z };
      const y = depthToWorldY(Math.max(ceiling[cell], floor[cell] - 30));
      standBesideWall(grid, at, y);
      if (at.x === x && at.y === z) continue;
      const under = worn ? onTriangles(grid, grid.y, at.x, at.y) : groundY(at.x, at.y);
      const hullY = Math.max(y, under + 4);
      for (let k = 0; k < 8; k++) {
        const heading = (k / 8) * Math.PI * 2;
        const bow = {
          x: at.x + Math.cos(heading) * AHEAD_M,
          y: hullY,
          z: at.y + Math.sin(heading) * AHEAD_M,
        };
        if (bow.x < 0 || bow.z < 0 || bow.x > cols * cellM || bow.z > rows * cellM) continue;
        hulls++;
        const lift = groundY(bow.x, bow.z) + LAMP_CLEAR_M - bow.y;
        if (lift <= 0) continue;
        const hull = { id: 1, x: at.x, z: at.y, heading, sig: GAIN_SIG_CAP, lamps: 1, work: false };
        const of = { ...hull, seats: { bow }, caster: 0, fittingM: 0 };
        const [beam] = searchlightsOf([of], 0xffffff, { x: 0, z: 0 }, groundY).lights;
        up.push(lift);
        nearest.push(Math.hypot(beam.x - bow.x, beam.y - bow.y, beam.z - bow.z));
      }
    }
  }
  const at = (all, share) => {
    all.sort((a, b) => a - b);
    return all[Math.floor(share * (all.length - 1))].toFixed(0);
  };
  const say = (all) =>
    `${at(all, 0.5)} m in the middle, ${at(all, 0.9)} m for one in ten, ${at(all, 1)} m at most`;
  console.log(
    `${map.id}: ${up.length} of ${hulls} hulls by a wall have the lamp in the ground; the beam starts`,
    `off it by ${say(up)} straight up, and by ${say(nearest)} at the nearest place`
  );
}
