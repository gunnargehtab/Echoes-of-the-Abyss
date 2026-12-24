/**
 * What #2280's finish left where it was, read off the Commune's 28 committed models beside the
 * same files at a revision.
 *
 *   node docs/screenshots/issue-2280/step-1/held.mjs e7e58db8a [model,model]
 *
 * For each model: the parts added, and the parts dropped; the parts it kept whose corners moved;
 * the lamps that moved, by every corner, normal and strength; the light they show from above, as
 * area times strength at 40 cells a metre, before and after; the plan it lost or gained from
 * above, in square metres; its box; its triangles; its bytes; and the area two finishes share in
 * one plane (tools/hull-models/coplanar.mjs, #2251). Under two minutes for the navy.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sharedFaces } from '../../../../tools/hull-models/coplanar.mjs';
import { boundsOf, readGlb, topDown } from '../../../../tools/hull-models/glb.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const [rev, only] = process.argv.slice(2);
if (!rev) throw new Error('usage: held.mjs <revision> [model,model]');
const MODELS = readdirSync(join(root, 'docs/concept-art/models'))
  .filter((file) => file.endsWith('-pelagia.glb'))
  .map((file) => file.replace('.glb', ''))
  .filter((model) => !only || only.split(',').some((name) => model.startsWith(name)));

const isLit = (part) => (part.finish?.emissive ?? []).some((c) => c > 0);
const same = (a, b, by) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= by);
const held = (a, b) => same(a.positions, b.positions, 1e-5);
const lampHeld = (a, b) =>
  a.material === b.material &&
  a.finish.strength === b.finish.strength &&
  held(a, b) &&
  same(a.normals, b.normals, 1e-5);

const CELL = 1 / 40;
/** Each triangle of a model as its three corners, with the part it is of. */
const trianglesOf = (parts) =>
  parts.flatMap((part, id) =>
    Array.from({ length: part.tris }, (_, t) => ({
      id,
      at: [0, 1, 2].map((k) => [0, 1, 2].map((n) => part.positions[9 * t + 3 * k + n])),
    }))
  );
/** What a model's lamps show straight up: area times strength, summed over its lit parts. */
function light(parts) {
  const all = trianglesOf(parts).map((tri) => ({
    ...tri,
    x: [Math.min(...tri.at.map((p) => p[0])), Math.max(...tri.at.map((p) => p[0]))],
    z: [Math.min(...tri.at.map((p) => p[2])), Math.max(...tri.at.map((p) => p[2]))],
  }));
  let sum = 0;
  parts.forEach((part, id) => {
    if (!isLit(part)) return;
    const mine = all.filter((tri) => tri.id === id);
    const [x0, z0] = ['x', 'z'].map((n) => Math.min(...mine.map((tri) => tri[n][0])));
    const [x1, z1] = ['x', 'z'].map((n) => Math.max(...mine.map((tri) => tri[n][1])));
    // A lamp as long as its hull is read coarser, at no more than four million cells.
    const step = Math.max(CELL, Math.sqrt(((x1 - x0) * (z1 - z0)) / 4e6));
    const [w, h] = [Math.ceil((x1 - x0) / step), Math.ceil((z1 - z0) / step)];
    const top = new Float32Array(w * h).fill(-Infinity);
    const own = new Int32Array(w * h).fill(-1);
    for (const { id: of, at, x, z } of all) {
      if (x[1] < x0 || x[0] > x1 || z[1] < z0 || z[0] > z1) continue;
      const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = at;
      const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(area) < 1e-12) continue;
      const [i0, i1] = [
        Math.max(0, Math.floor((x[0] - x0) / step)),
        Math.min(w - 1, Math.floor((x[1] - x0) / step)),
      ];
      const [j0, j1] = [
        Math.max(0, Math.floor((z[0] - z0) / step)),
        Math.min(h - 1, Math.floor((z[1] - z0) / step)),
      ];
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const [px, pz] = [x0 + (i + 0.5) * step, z0 + (j + 0.5) * step];
          const u = ((bx - px) * (cz - pz) - (cx - px) * (bz - pz)) / area;
          const v = ((cx - px) * (az - pz) - (ax - px) * (cz - pz)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const y = u * ay + v * by + (1 - u - v) * cy;
          if (y > top[j * w + i]) [top[j * w + i], own[j * w + i]] = [y, of];
        }
    }
    let cells = 0;
    for (const of of own) if (of === id) cells++;
    sum += cells * step * step * (part.finish.strength ?? 1);
  });
  return sum;
}
/**
 * Which cells of the plan a model covers. Not a whole number of cells a metre: an edge drawn at
 * 45 degrees on whole metres would run through cell middles, where a rounding decides.
 */
const planOf = (parts, size) => topDown(parts, size > 200 ? 6.37 : 19.37);

const scratch = mkdtempSync(join(tmpdir(), 'held-'));
console.log(
  '| Model | Added | Dropped | Re-cut | Lamps moved | Light from above | Plan, m² | Box | Triangles | kB | Shared, m² |'
);
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const model of MODELS) {
  const file = `docs/concept-art/models/${model}.glb`;
  const old = join(scratch, `${model}.glb`);
  const bytes = execFileSync('git', ['show', `${rev}:${file}`], { cwd: root, maxBuffer: 1 << 28 });
  writeFileSync(old, bytes);
  const was = readGlb(old).parts;
  const now = readGlb(join(root, file)).parts;
  // A name a model repeats is told apart by its turn.
  const byName = (parts) => {
    const seen = new Map();
    return new Map(
      parts.map((part) => {
        const n = seen.get(part.name) ?? 0;
        seen.set(part.name, n + 1);
        return [`${part.name}#${n}`, part];
      })
    );
  };
  const [before, after] = [byName(was), byName(now)];
  const added = [...after].filter(([name]) => !before.has(name)).map(([, part]) => part);
  const dropped = [...before].filter(([name]) => !after.has(name)).map(([, part]) => part);
  const kept = [...after].filter(([name]) => before.has(name));
  const cut = kept.filter(([name, part]) => !held(before.get(name), part));
  const lamps = kept.filter(([name, part]) => isLit(part) && !lampHeld(before.get(name), part));
  if ([...added, ...dropped].some(isLit)) throw new Error(`${model}: a lamp came or went`);
  const [a, b] = [was, now].map(boundsOf);
  const long = Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]);
  // A face on the highest fin lifts the box by its own five centimetres and moves nothing else.
  const flat = ([x, , z]) => [x, z];
  const box = same(flat(a.min), flat(b.min), 1e-4) && same(flat(a.max), flat(b.max), 1e-4);
  const taller = Math.max(a.min[1] - b.min[1], b.max[1] - a.max[1]);
  let off = 0;
  const [p, q] = [planOf(was, long), planOf(now, long)];
  if (p.owner.length === q.owner.length)
    p.owner.forEach((o, i) => {
      if (o >= 0 !== q.owner[i] >= 0) off++;
    });
  const shine = [was, now].map(light);
  const tris = [was, now].map((parts) => parts.reduce((sum, part) => sum + part.tris, 0));
  const shared = [was, now].map((parts) => sharedFaces(parts).reduce((sum, { m2 }) => sum + m2, 0));
  const size = [bytes.length, readFileSync(join(root, file)).length].map((n) =>
    Math.round(n / 1000)
  );
  console.log(
    `| ${model.replace('-pelagia', '')} | ${added.length || 'none'} | ${dropped.length || 'none'} ` +
      `| ${cut.map(([name]) => name.split('#')[0]).join(' ') || 'none'} | ${lamps.length || 'none'} ` +
      `| ${shine.map((m2) => m2.toFixed(1)).join(' to ')}, ${((100 * shine[1]) / shine[0]).toFixed(1)} % ` +
      `| ${p.owner.length !== q.owner.length ? 'BOX' : off ? (off * p.cellArea).toFixed(2) : 'held'} ` +
      `| ${box ? 'held' : 'MOVED'}${taller > 1e-4 ? `, ${(100 * taller).toFixed(1)} cm taller` : ''} | ${tris.join(' to ')} | ${size.join(' to ')} ` +
      `| ${shared.map((m2) => (m2 < 1e-4 ? '0' : m2.toFixed(m2 < 0.1 ? 3 : 1))).join(' to ')} |`
  );
}
rmSync(scratch, { recursive: true });
