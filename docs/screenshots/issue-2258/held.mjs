/**
 * What #2258's finish left where it was, on a navy's eight committed yards beside the same files at a
 * revision.
 *
 *   node docs/screenshots/issue-2258/held.mjs <hadron|directorate> <revision>
 *
 * For each yard: its parts and how many stand anywhere else, corner by corner; its lamps and how many
 * moved, by corner, normal, finish and strength; the parts in another cladding; its materials, which are
 * the draws it costs; its bytes; and the area two finishes share in a plane the camera can see
 * (tools/hull-models/coplanar.mjs). A model whose parts are not the parts it had stops the run.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const from = (path) => import(pathToFileURL(resolve(path)).href);
const { readGlb } = await from('tools/hull-models/glb.mjs');
const { sharedFaces } = await from('tools/hull-models/coplanar.mjs');
const { STRUCTURES } = await from('tools/hull-maps/models.mjs');
const [navy, rev] = process.argv.slice(2);
if (!rev) throw new Error('usage: held.mjs <hadron|directorate> <revision>');
const DIR = 'docs/concept-art/models';
const yards = STRUCTURES.map(({ model }) => model).filter((file) => file.endsWith(`-${navy}.glb`));
const lit = (part) => (part.finish?.emissive ?? []).some((c) => c > 0);
const same = (a, b, by = 1e-4) =>
  a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= by);
const scratch = mkdtempSync(join(tmpdir(), 'held-'));

console.log(
  '| Yard | Parts, moved | Lamps, moved | Parts in another cladding | Draws | kB | Shared in sight, m² |'
);
console.log('| --- | --- | --- | --- | --- | --- | --- |');
for (const file of yards) {
  const old = join(scratch, file);
  writeFileSync(
    old,
    execFileSync('git', ['show', `${rev}:${DIR}/${file}`], { maxBuffer: 1 << 28 })
  );
  const [was, now] = [old, join(DIR, file)].map((path) => readGlb(path).parts);
  if (was.length !== now.length || was.some(({ name }, i) => name !== now[i].name))
    throw new Error(`${file}: its parts are not the parts it had`);
  const pairs = was.map((part, i) => [part, now[i]]);
  const moved = pairs.filter(([a, b]) => !same(a.positions, b.positions)).length;
  const lamps = pairs.filter(([a, b]) => lit(a) || lit(b));
  const shifted = lamps.filter(
    ([a, b]) =>
      a.material !== b.material ||
      !same(a.positions, b.positions) ||
      !same(a.normals, b.normals) ||
      JSON.stringify(a.finish) !== JSON.stringify(b.finish)
  ).length;
  const dressed = pairs.filter(([a, b]) => !lit(a) && a.material !== b.material).length;
  const draws = [was, now].map((parts) => new Set(parts.map((part) => part.material)).size);
  const size = [old, join(DIR, file)].map((path) => Math.round(readFileSync(path).length / 1000));
  const shared = sharedFaces(now)
    .reduce((sum, { seen }) => sum + seen, 0)
    .toFixed(2);
  console.log(
    `| ${file.replace(`-${navy}.glb`, '')} | ${was.length}, ${moved} | ${lamps.length}, ${shifted} | ` +
      `${dressed} | ${draws.join(' to ')} | ${size.join(' to ')} | ${shared} |`
  );
}
rmSync(scratch, { recursive: true });
