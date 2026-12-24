/**
 * What #2296's finish left where it was, read off the Consortium's 28 committed models beside the
 * same files at a revision.
 *
 *   node docs/screenshots/issue-2296/step-1/held.mjs origin/main [model,model]
 *
 * For each model: whether its parts are the ones it had; the parts painted, as `hazard_amber` now
 * and something else before; the parts cut, with more triangles on the surface they had, which is
 * where a number is; the parts moved, by their box or their area; the lamps that moved, by every
 * corner, normal and strength; the light they show from above, as area times strength at 40 cells
 * a metre, before and after; the plan it lost or gained from above, in square metres; its box; its
 * triangles; its bytes; and the area two finishes share in a plane the camera can see
 * (tools/hull-models/coplanar.mjs, #2251). A model takes seconds and the navy under two minutes.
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
  .filter((file) => file.endsWith('-bathyarch.glb'))
  .map((file) => file.replace('.glb', ''))
  .filter((model) => !only || only.split(',').some((name) => model.startsWith(name)));

const isLit = (part) => (part.finish?.emissive ?? []).some((c) => c > 0);
const same = (a, b, by) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= by);
const lampHeld = (a, b) =>
  a.material === b.material &&
  a.finish.strength === b.finish.strength &&
  same(a.positions, b.positions, 1e-5) &&
  same(a.normals, b.normals, 1e-5);
/** A part's area in square metres: a cut splits a face and leaves the sum. */
const areaOf = ({ positions: p, tris }) => {
  let sum = 0;
  for (let t = 0; t < tris; t++) {
    const [u, w] = [3, 6].map((k) => [0, 1, 2].map((i) => p[t * 9 + k + i] - p[t * 9 + i]));
    sum += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]); // prettier-ignore
  }
  return sum / 2;
};
const boxHeld = (a, b) => {
  const [p, q] = [boundsOf([a]), boundsOf([b])];
  return same(p.min, q.min, 1e-4) && same(p.max, q.max, 1e-4);
};
const stands = (a, b) => boxHeld(a, b) && Math.abs(areaOf(a) - areaOf(b)) < 1e-4 * areaOf(a) + 1e-6;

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
  '| Model | Parts | Painted | Cut for a number | Moved | Lamps moved | Light from above | Plan, m² | Box | Triangles | kB | Shared in sight, m² |'
);
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const model of MODELS) {
  const file = `docs/concept-art/models/${model}.glb`;
  const old = join(scratch, `${model}.glb`);
  const bytes = execFileSync('git', ['show', `${rev}:${file}`], { cwd: root, maxBuffer: 1 << 28 });
  writeFileSync(old, bytes);
  const was = readGlb(old).parts;
  const now = readGlb(join(root, file)).parts;
  if (was.length !== now.length || was.some(({ name }, i) => name !== now[i].name))
    throw new Error(`${model}: its parts are not the parts it had`);
  const pairs = was.map((part, i) => [part, now[i]]);
  const names = (list) => [...new Set(list.map(([part]) => part.name))].join(' ') || 'none';
  const painted = pairs.filter(
    ([a, b]) => b.material === 'hazard_amber' && a.material !== 'hazard_amber'
  );
  const others = pairs.filter(
    ([a, b]) => a.material !== b.material && b.material !== 'hazard_amber'
  );
  if (others.length > 0) throw new Error(`${model}: ${names(others)} changed finish unpainted`);
  const moved = pairs.filter(([a, b]) => !stands(a, b));
  const cut = pairs.filter(([a, b]) => a.tris !== b.tris && stands(a, b));
  const lamps = pairs.filter(([a, b]) => (isLit(a) || isLit(b)) && !lampHeld(a, b));
  const [a, b] = [was, now].map(boundsOf);
  const long = Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2]);
  const box = same(a.min, b.min, 1e-4) && same(a.max, b.max, 1e-4);
  let off = 0;
  const [p, q] = [planOf(was, long), planOf(now, long)];
  if (p.owner.length === q.owner.length)
    p.owner.forEach((o, i) => {
      if (o >= 0 !== q.owner[i] >= 0) off++;
    });
  const shine = [was, now].map(light);
  const tris = [was, now].map((parts) => parts.reduce((sum, part) => sum + part.tris, 0));
  const shared = [was, now].map((parts) =>
    sharedFaces(parts).reduce((sum, { seen }) => sum + seen, 0)
  );
  const size = [bytes.length, readFileSync(join(root, file)).length].map((n) =>
    Math.round(n / 1000)
  );
  console.log(
    `| ${model.replace('-bathyarch', '')} | ${now.length} | ${painted.length} | ${names(cut)} ` +
      `| ${names(moved)} | ${lamps.length || 'none'} ` +
      `| ${shine.map((m2) => m2.toFixed(1)).join(' to ')}, ${((100 * shine[1]) / shine[0]).toFixed(1)} % ` +
      `| ${p.owner.length !== q.owner.length ? 'BOX' : off ? (off * p.cellArea).toFixed(2) : 'held'} ` +
      `| ${box ? 'held' : 'MOVED'} | ${tris.join(' to ')} | ${size.join(' to ')} ` +
      `| ${shared.map((m2) => (m2 < 1e-3 ? '0' : m2.toFixed(m2 < 0.1 ? 2 : 1))).join(' to ')} |`
  );
}
rmSync(scratch, { recursive: true });
