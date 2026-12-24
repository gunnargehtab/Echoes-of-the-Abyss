/**
 * What #2255's finish left where it was, read off the twenty hulls at one revision beside the
 * same files at another, or beside the working tree's.
 *
 *   node docs/screenshots/issue-2255/step-1/held.mjs 237d37798 939ccdd34
 *
 * The second is where step 1 merged. Step 2 cuts hulls again, which changes their parts, and
 * ../step-2/held.mjs reads those.
 *
 * For each hull: the parts whose corners moved; the lamps that moved, by every corner, normal
 * and strength; the plan it lost or gained from above, in square metres; its box; its triangles;
 * and the area two finishes shared in one plane (tools/hull-models/coplanar.mjs, #2251).
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sharedFaces } from '../../../../tools/hull-models/coplanar.mjs';
import { boundsOf, readGlb, topDown } from '../../../../tools/hull-models/glb.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const [rev, later] = process.argv.slice(2);
if (!rev) throw new Error('usage: held.mjs <revision> [<later revision>]');
const HULLS = (
  'light-scout corvette harvester chorister cruiser clarion cantus reciter responsory lance ' +
  'tocsin offertory antiphon herald abyssal-submersible versicle verger acolyte thurible lure'
).split(' ');

const isLit = (part) => (part.finish?.emissive ?? []).some((c) => c > 0);
const same = (a, b, by) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= by);
const held = (a, b) => same(a.positions, b.positions, 1e-6);
const lampHeld = (a, b) =>
  a.material === b.material &&
  a.finish.strength === b.finish.strength &&
  held(a, b) &&
  same(a.normals, b.normals, 1e-6);
/**
 * Which cells of the plan a hull covers. Not a whole number of cells a metre: an edge drawn
 * at 45 degrees on whole metres would run through cell middles, where a rounding decides.
 */
const plan = (parts) => topDown(parts, 19.37);

const scratch = mkdtempSync(join(tmpdir(), 'held-'));
console.log('| Hull | Parts re-cut | Lamps moved | Plan, m² | Box | Triangles | Shared, m² |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
for (const hull of HULLS) {
  const file = `docs/concept-art/models/${hull}-hadron.glb`;
  const at = (revision) => {
    const copy = join(scratch, `${hull}-${revision}.glb`);
    const show = ['show', `${revision}:${file}`];
    writeFileSync(copy, execFileSync('git', show, { cwd: root, maxBuffer: 1 << 28 }));
    return readGlb(copy).parts;
  };
  const was = at(rev);
  const now = later ? at(later) : readGlb(join(root, file)).parts;
  if (was.map((p) => p.name).join() !== now.map((p) => p.name).join())
    throw new Error(`${hull}: a part was added, dropped, renamed or moved in the order`);
  const cut = now.filter((part, i) => !held(was[i], part));
  const lamps = now.filter((part, i) => isLit(part) && !lampHeld(was[i], part));
  const [before, after] = [plan(was), plan(now)];
  if (before.owner.length !== after.owner.length) throw new Error(`${hull}: its plan's box moved`);
  let off = 0;
  before.owner.forEach((o, i) => {
    if (o >= 0 !== after.owner[i] >= 0) off++;
  });
  const [a, b] = [was, now].map(boundsOf);
  const box = same(a.min, b.min, 1e-5) && same(a.max, b.max, 1e-5);
  const tris = [was, now].map((parts) => parts.reduce((sum, part) => sum + part.tris, 0));
  const shared = [was, now].map((parts) => sharedFaces(parts).reduce((sum, { m2 }) => sum + m2, 0));
  console.log(
    `| ${hull} | ${cut.map((part) => part.name).join(' ') || 'none'} ` +
      `| ${lamps.length || 'none'} | ${off ? (off * before.cellArea).toFixed(2) : 'held'} ` +
      `| ${box ? 'held' : 'MOVED'} | ${tris[0] === tris[1] ? tris[0] : tris.join(' to ')} ` +
      `| ${shared.map((m2) => (m2 < 1e-4 ? '0' : m2.toFixed(m2 < 0.1 ? 3 : 1))).join(' to ')} |`
  );
}
rmSync(scratch, { recursive: true });
