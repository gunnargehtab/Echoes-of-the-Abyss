/**
 * What each navy's models ask of a frame at Low: a call a finish (rosterModels.ts `mergeByMaterial`),
 * over the hulls its yards build, the craft its carrier flies and its eight kinds of structure.
 *
 *   cd packages/frontend && node --import tsx --import ./test/support/viteAssets.mjs \
 *     ../../docs/screenshots/issue-2319/finishes.mjs [out.json]
 *
 * Builds each template as the client does at Low, from the committed files. "Merged" is what a navy
 * would ask with a model's cladding drawn as one mesh, its lamps left as they are: the option #2319
 * did not take. `packages/frontend/test/lowBudget.test.mjs` holds each navy to its share.
 * The file it writes holds each kind's calls and triangles, which matches.mjs reads.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { GLTFLoader } from '../../../packages/frontend/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import {
  Faction,
  STRUCTURE_STATS,
  StructureKind,
  UnitKind,
  unitAvailableTo,
} from '../../../packages/shared/dist/index.js';
import { ACTIVE_PALETTE } from '../../../packages/frontend/src/game/palette.ts';
import { buildTemplate, slugFor } from '../../../packages/frontend/src/game/rosterModels.ts';
import { stripImages } from '../../../tools/hull-models/images.mjs';

const kinds = (of) => Object.values(of).filter((kind) => typeof kind === 'number');
const root = new URL('../../../', import.meta.url);

/** A model's calls, lamps and triangles, or null where the navy has no file for the kind. */
async function read(key) {
  const file = new URL(`docs/concept-art/models/${slugFor(key)}.glb`, root);
  if (!existsSync(file)) return null;
  const bytes = readFileSync(file);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene } = await new GLTFLoader().parseAsync(stripImages(buffer), '');
  const template = buildTemplate(scene, key, 'standard', ACTIVE_PALETTE, false);
  const lit = new Set(template.emissives.map(({ material }) => material));
  const sum = { calls: 0, lamps: 0, triangles: 0 };
  template.root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    sum.calls++;
    if (lit.has(mesh.material)) sum.lamps++;
    sum.triangles += (mesh.geometry.index ?? mesh.geometry.attributes.position).count / 3;
  });
  return sum;
}

const add = (rows, of) => rows.reduce((total, row) => total + row[of], 0);
const say = (rows) => {
  // One mesh for a model's cladding, and one a lamp as today.
  const merged = add(rows, 'lamps') + rows.length;
  return `${rows.length} kinds, ${add(rows, 'calls')} calls (${merged} merged), at most ${Math.max(...rows.map(({ calls }) => calls))} a model, ${add(rows, 'triangles')} triangles`;
};
const costs = {};
for (const faction of kinds(Faction)) {
  const [hulls, theirs, yards] = [[], [], []];
  for (const unit of kinds(UnitKind)) {
    const row = await read({ unit, faction });
    if (row === null) continue;
    costs[`unit:${unit}:${faction}`] = { calls: row.calls, triangles: row.triangles };
    // The Directorate's four locked hulls keep a file in every navy (#1582), and no yard builds one.
    (unitAvailableTo(unit, faction) ? hulls : theirs).push(row);
  }
  for (const structure of kinds(StructureKind)) {
    const { faction: lock } = STRUCTURE_STATS[structure];
    if (lock !== undefined && lock !== faction) continue;
    const row = await read({ structure, faction });
    costs[`structure:${structure}:${faction}`] = { calls: row.calls, triangles: row.triangles };
    yards.push(row);
  }
  console.log(`${Faction[faction]}\n  hulls: ${say(hulls)}\n  structures: ${say(yards)}`);
  if (theirs.length > 0) console.log(`  files no yard of theirs builds: ${say(theirs)}`);
}
if (process.argv[2]) writeFileSync(process.argv[2], `${JSON.stringify(costs)}\n`);
