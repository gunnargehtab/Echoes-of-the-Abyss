/**
 * What #2248's finish left where it was, read off the fourteen committed models beside
 * the same files at a revision.
 *
 *   node docs/screenshots/issue-2248/step-1/held.mjs 9b57c5d94
 *
 * For each hull: the unlit parts that moved, by every triangle's corners in metres; the
 * unlit parts it gained; the lights that moved and the farthest of them, by the middle of a
 * light in plan; the light that shows from above, plan area by its lamp's strength and
 * colour, as a share of what showed; and its materials, a draw call each.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boundsOf, readGlb, topDown } from '../../../../tools/hull-models/glb.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const rev = process.argv[2];
if (!rev) throw new Error('usage: held.mjs <revision>');
const HULLS = (
  'light-scout chorister treble corvette acolyte harvester cruiser lure thurible verger ' +
  'abyssal-submersible dredge precentor succentor'
).split(' ');

const isLit = (part) => (part.finish?.emissive ?? []).some((c) => c > 0);
const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/**
 * The light that shows from above: what a deck or a lip covers is not counted. At forty
 * cells a metre, since a point is half a metre across: at twenty the Corvette's reads 3 % high.
 */
function light(parts) {
  const { owner, cellArea } = topDown(parts, 40);
  let sum = 0;
  for (const i of owner) {
    if (i < 0 || !isLit(parts[i])) continue;
    sum += cellArea * parts[i].finish.strength * luminance(parts[i].finish.emissive);
  }
  return sum;
}

/** Where each light stands in plan. A light drawn as three points stands where its middle one does. */
function stations(parts) {
  const at = new Map();
  for (const part of parts.filter(isLit)) {
    if (/_aft$/.test(part.name)) continue;
    const { min, max } = boundsOf(part);
    at.set(part.name, [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2]);
  }
  for (const name of [...at.keys()].filter((one) => one.endsWith('_mid'))) {
    at.set(name.slice(0, -4), at.get(name));
    at.delete(name);
  }
  return at;
}
const place = (part) => Array.from(part.positions, (n) => n.toFixed(4)).join(' ');

const scratch = mkdtempSync(join(tmpdir(), 'held-'));
console.log('| Hull | Unlit parts moved | Gained | Lights moved | Light from above | Materials |');
console.log('| --- | --- | --- | --- | --- | --- |');
for (const hull of HULLS) {
  const file = `docs/concept-art/models/${hull}-directorate.glb`;
  const old = join(scratch, `${hull}.glb`);
  writeFileSync(
    old,
    execFileSync('git', ['show', `${rev}:${file}`], { cwd: root, maxBuffer: 1 << 28 })
  );
  const was = readGlb(old).parts;
  const now = readGlb(join(root, file)).parts;
  const before = new Map(was.map((p) => [p.name, p]));
  const unlit = now.filter((p) => !isLit(p));
  const moved = unlit.filter((p) => before.has(p.name) && place(p) !== place(before.get(p.name)));
  const gone = was.filter((p) => !now.some((q) => q.name === p.name));
  const gained = unlit.filter((p) => !before.has(p.name));
  const kinds = new Set(gained.map((p) => p.name.replace(/\d+$/, 'N')));
  const stood = stations(was);
  const shifts = [...stations(now)]
    .filter(([name]) => stood.has(name))
    .map(([name, [x, z]]) => Math.hypot(x - stood.get(name)[0], z - stood.get(name)[1]))
    .filter((metres) => metres > 0.1);
  const materials = (parts) => new Set(parts.map((p) => `${p.material} ${p.finish.strength}`)).size;
  console.log(
    `| ${hull} | ${[...moved, ...gone].map((p) => p.name).join(' ') || 'none'} ` +
      `| ${gained.length ? `${gained.length} ${[...kinds].join(' ')}` : 'none'} ` +
      `| ${shifts.length ? `${shifts.length}, to ${Math.max(...shifts).toFixed(1)} m` : 'none'} ` +
      `| ${((100 * light(now)) / light(was)).toFixed(1)} % ` +
      `| ${materials(was)} to ${materials(now)} |`
  );
}
rmSync(scratch, { recursive: true });
