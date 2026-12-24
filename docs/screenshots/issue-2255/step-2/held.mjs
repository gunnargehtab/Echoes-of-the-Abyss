/**
 * What the cut left where it was on a Knights hull, and what it moved, read off the committed
 * model beside the same file at a revision (#2255, step 2).
 *
 *   node docs/screenshots/issue-2255/step-2/held.mjs fa651d433 clarion
 *
 * For each hull named: its parts, triangles and finishes; the lamps, by every corner and by
 * strength; the plan from above, as the overlap of the two and the square metres lost and
 * gained; then, from above and from three cameras, the lit area that shows and the size of the
 * whole hull to the eye. A lamp behind the new back would read here and in no other check, so the
 * lamps that show a twentieth less from a camera than they did are named, each on its own. A
 * lamp a later band lights (`satin_seam`) is read from above alone.
 * Last, how far the back's creases turn, since a pale line wants more than 25 degrees
 * (packages/frontend/src/game/groundEdge.ts), and the parts that touch nothing.
 *
 * The three cameras are the target's near and low (../capture.mjs) and one low and square
 * abeam, drawn without perspective at 10 cells a metre.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contactsOf } from '../../../../tools/hull-models/contacts.mjs';
import { isClosed, readGlb } from '../../../../tools/hull-models/glb.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const [rev, ...slugs] = process.argv.slice(2);
if (!rev || slugs.length === 0) throw new Error('usage: held.mjs <revision> <hull> [hull ...]');

const CELLS = 10;
/** Where the eye stands: degrees round from starboard toward the bow, and up. */
const CAMERAS = { above: [0, 90], near: [0, 55], low: [38, 24], abeam: [0, 14] };

const UNLIT = 'satin_seam';
const isLit = (part) => (part.finish?.emissive ?? []).some((c) => c > 0);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const corners = ({ positions: v }) =>
  Array.from({ length: v.length / 9 }, (_, t) =>
    [0, 3, 6].map((k) => [v[9 * t + k], v[9 * t + k + 1], v[9 * t + k + 2]])
  );

/** Every cell a hull covers from a camera, with whether a lamp is what shows there. */
function drawn(parts, [yaw, pitch]) {
  const [y, p] = [yaw, pitch].map((deg) => (deg * Math.PI) / 180);
  const eye = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const right = [Math.cos(y), 0, -Math.sin(y)];
  const up = cross(eye, right);
  const cells = new Map();
  for (const part of parts) {
    const lit = isLit(part);
    for (const tri of corners(part)) {
      const at = tri.map((c) => [dot(c, right) * CELLS, dot(c, up) * CELLS, dot(c, eye)]);
      const [a, b, c] = at;
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(area) < 1e-9) continue;
      const [us, vs] = [0, 1].map((k) => at.map((q) => q[k]));
      for (let u = Math.floor(Math.min(...us)); u <= Math.max(...us); u++)
        for (let v = Math.floor(Math.min(...vs)); v <= Math.max(...vs); v++) {
          // Off the cell's middle by an odd share, so an edge on whole metres runs through none.
          const [s, t] = [u + 0.4871, v + 0.5133];
          const w1 = ((s - a[0]) * (c[1] - a[1]) - (t - a[1]) * (c[0] - a[0])) / area;
          const w2 = ((b[0] - a[0]) * (t - a[1]) - (b[1] - a[1]) * (s - a[0])) / area;
          if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
          const depth = a[2] + w1 * (b[2] - a[2]) + w2 * (c[2] - a[2]);
          const key = `${u},${v}`;
          const there = cells.get(key);
          if (there === undefined || depth > there.depth)
            cells.set(key, { depth, lit, name: part.name, material: part.material });
        }
    }
  }
  return cells;
}
const area = (cells, of = () => true) => [...cells.values()].filter(of).length / CELLS ** 2;

/** What a cut hull's back is: a blade, or the first of the Chorister's two alloy segments. */
const SKIN = /^(blade_hull|segment_[02])$/;

/** The back's two long creases, starboard, by where their ends stand: degrees. */
function creases(parts) {
  const blade = parts.find(({ name }) => SKIN.test(name));
  const sides = new Map();
  // The corners of a flank or a belly face: the chine's, or the top of a hold's wall. An end's do not count.
  const edge = new Set();
  const key = (q) => q.map((v) => Math.round(v * 1e4)).join();
  for (const tri of corners(blade)) {
    const n = cross(sub(tri[1], tri[0]), sub(tri[2], tri[0]));
    const size = Math.hypot(...n);
    if (size < 1e-9) continue;
    if (n[1] / size < 1e-6 && Math.abs(n[0] / size) < 0.9) for (const a of tri) edge.add(key(a));
    tri.forEach((a, k) => {
      const b = tri[(k + 1) % 3];
      const id = [key(a), key(b)].sort().join('|');
      if (!sides.has(id)) sides.set(id, []);
      sides.get(id).push({ a, b, n: n.map((v) => v / size) });
    });
  }
  const ends = corners(blade).flat();
  const reach = [Math.min, Math.max].map((pick) => pick(...ends.map(([x]) => x)));
  const points = new Set(ends.filter(([x]) => reach.includes(x)).map(key));
  const long = [...sides.values()]
    .filter((pair) => pair.length === 2)
    .map(([{ a, b, n }, other]) => ({
      deg: (Math.acos(Math.max(-1, Math.min(1, dot(n, other.n)))) * 180) / Math.PI,
      run: Math.abs(a[0] - b[0]),
      up: n[1] > 0 && other.n[1] > 0,
      crown: [a, b].every(([, , z]) => Math.abs(z) < 1e-3),
      // Both ends off the edge and off the keel line, where a twisted facet's own diagonal has one, but
      // for the point a hull closes to. A flat facet's diagonal there turns under 3 degrees.
      shoulder:
        [a, b].every((q) => !edge.has(key(q)) && (q[2] > 1e-3 || points.has(key(q)))) &&
        [a, b].some((q) => q[2] > 1e-3),
    }))
    .filter(({ run, deg, up }) => up && run > 1 && deg > 3);
  const range = (list) => {
    const degs = list.map(({ deg }) => deg);
    return degs.length ? `${Math.min(...degs).toFixed(1)} to ${Math.max(...degs).toFixed(1)}` : '-';
  };
  return {
    crown: range(long.filter(({ crown }) => crown)),
    shoulder: range(long.filter(({ shoulder }) => shoulder)),
  };
}

/** The parts no chain of contacts joins to the hull. */
function loose(parts) {
  const met = new Map(parts.map(({ name }) => [name, []]));
  for (const [a, b] of contactsOf(parts)) {
    met.get(a)?.push(b);
    met.get(b)?.push(a);
  }
  const held = new Set([parts.find(({ name }) => SKIN.test(name)).name]);
  for (const name of held) for (const next of met.get(name) ?? []) held.add(next);
  return [...met.keys()].filter((name) => !held.has(name));
}

const scratch = mkdtempSync(join(tmpdir(), 'held-'));
try {
  for (const slug of slugs) {
    const path = `docs/concept-art/models/${slug.replace(/-hadron$/, '')}-hadron.glb`;
    const was = join(scratch, 'before.glb');
    writeFileSync(was, execFileSync('git', ['show', `${rev}:${path}`], { cwd: root }));
    const [before, now] = [readGlb(was).parts, readGlb(join(root, path)).parts];
    const row = (what, a, b) => console.log(`| ${what} | ${a} | ${b} |`);
    console.log(`\n| ${slug} | At ${rev} | Now |\n| --- | --- | --- |`);
    const count = (parts) => parts.reduce((sum, { positions }) => sum + positions.length / 9, 0);
    row('Parts', before.length, now.length);
    row('Triangles', count(before), count(now));
    row(
      'Finishes',
      ...[before, now].map((parts) => new Set(parts.map(({ material }) => material)).size)
    );
    const lamps = [before, now].map(
      (parts) => new Map(parts.filter(isLit).map((p) => [p.name, p]))
    );
    const moved = [...new Set([...lamps[0].keys(), ...lamps[1].keys()])].filter((name) => {
      const [a, b] = lamps.map((all) => all.get(name));
      return (
        !a ||
        !b ||
        a.finish.strength !== b.finish.strength ||
        a.positions.length !== b.positions.length ||
        a.positions.some((v, i) => Math.abs(v - b.positions[i]) > 1e-5)
      );
    });
    row(
      'Lamps, and those that moved',
      lamps[0].size,
      `${lamps[1].size}, ${moved.length || 'none'} moved`
    );
    const dimmer = [];
    for (const [name, camera] of Object.entries(CAMERAS)) {
      const [a, b] = [before, now].map((parts) => drawn(parts, camera));
      for (const lamp of lamps[0].keys()) {
        const [then, still] = [a, b].map((cells) => area(cells, (cell) => cell.name === lamp));
        if (still < 0.95 * then)
          dimmer.push(`\`${lamp}\` from ${name}, ${((100 * still) / then).toFixed(0)} %`);
      }
      const unlit = [a, b].map((cells) => area(cells, (cell) => cell.material === UNLIT));
      if (name === 'above' && unlit[0] + unlit[1] > 0)
        row('Unlit lamps that show from above, m²', unlit[0].toFixed(1), unlit[1].toFixed(1));
      if (name === 'above') {
        const both = [...a.keys()].filter((key) => b.has(key)).length;
        const either = a.size + b.size - both;
        const lost = ((a.size - both) / CELLS ** 2).toFixed(2);
        const gained = ((b.size - both) / CELLS ** 2).toFixed(2);
        row('Plan, m²', area(a).toFixed(1), area(b).toFixed(1));
        row(
          'Plan overlap',
          '-',
          `${((100 * both) / either).toFixed(2)} %, ${lost} m² lost, ${gained} gained`
        );
      }
      const lit = [a, b].map((cells) => area(cells, (cell) => cell.lit));
      row(`Light that shows from ${name}, m²`, lit[0].toFixed(1), lit[1].toFixed(1));
      if (name !== 'above')
        row(
          `Hull to the eye from ${name}, m²`,
          area(a).toFixed(0),
          `${area(b).toFixed(0)}, ${((100 * area(b)) / area(a)).toFixed(0)} %`
        );
    }
    row('Lamps that show less than they did', '-', dimmer.join('; ') || 'none');
    const [c0, c1] = [creases(before), creases(now)];
    row('The crown turns, degrees', c0.crown, c1.crown);
    row('The shoulder turns, degrees', c0.shoulder, c1.shoulder);
    row(
      'Unlit parts that are open shells',
      ...[before, now].map((parts) => parts.filter((p) => !isLit(p) && !isClosed(p)).length)
    );
    row(
      'Parts that touch nothing',
      ...[before, now].map((parts) => loose(parts).join(', ') || 'none')
    );
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
