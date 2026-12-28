/**
 * What the ribs do not move (#2424): the Kelp Labyrinth's drawn ground, the
 * shader every other lit ground compiles, and the ground Low draws.
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2424/same.mjs [tree]
 *
 * Prints a hash of each, for the tree whose root is given, this one unless
 * given. Run it on this change and on `b9be66270`, the walls as #2417 left
 * them, and the two print the same.
 */
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MAPS, terrainFor } from '../../../packages/backend/src/sim/maps/index.ts';

const root = resolve(process.argv[2] ?? new URL('../../../', import.meta.url).pathname);
const game = (file) => import(pathToFileURL(`${root}/packages/frontend/src/game/${file}`).href);
const { buildHeightGrid, rockTopDepthM } = await game('perspectiveTerrain.ts');
const { seabedRange, seabedSeed, shadeSeabed } = await game('seabed.ts');
const { LIT_GROUND_GLSL } = await game('litGround.ts');

const hash = (...parts) => {
  const sum = createHash('sha1');
  for (const part of parts)
    sum.update(typeof part === 'string' ? part : new Uint8Array(part.buffer));
  return sum.digest('hex').slice(0, 12);
};
const ground = (id) => terrainFor(MAPS.find((map) => map.id === id)).serialize();

const maze = ground('kelp-labyrinth');
const grid = buildHeightGrid(maze, seabedSeed(maze), rockTopDepthM(maze), true, false);
console.log(
  'drawn ground, the Labyrinth at High  ',
  hash(grid.y, grid.floor, grid.coast, grid.biomes)
);
console.log('lit ground shader, every other ground', hash(LIT_GROUND_GLSL));
for (const id of ['kelp-labyrinth', 'ventfront-divide']) {
  const cells = ground(id);
  const all = { col0: 0, row0: 0, col1: cells.cols - 1, row1: cells.rows - 1 };
  const { data } = shadeSeabed(cells, seabedSeed(cells), seabedRange(cells), all);
  console.log(`Low's bake, ${id}`.padEnd(37), hash(data));
}
