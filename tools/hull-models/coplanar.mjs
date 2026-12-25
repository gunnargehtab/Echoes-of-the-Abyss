/**
 * Two finishes in one plane: every pair of a model's parts whose faces lie on
 * each other, look the same way and wear different finishes (#2251).
 *
 *   node tools/hull-models/coplanar.mjs                 # every navy's models
 *   node tools/hull-models/coplanar.mjs lance-hadron    # one model, by file name
 *   node tools/hull-models/coplanar.mjs old/lance.glb   # or a file, by its path
 *
 * The depth buffer cannot order two faces in one plane, so which finish shows
 * there is a pixel's rounding, and it flickers as the camera moves. A strip
 * laid along a plate's edge and cut to the plate's own outline does it along
 * the whole rim, which is how eleven Order hulls carried their violet strips.
 *
 * Read as one plane: normals within a degree and planes within 1.5 mm, a step
 * of the depth buffer 500 m from the conn view's eye. A step is 19 mm at
 * 1,800 m, so two faces a few millimetres apart can still flicker from there,
 * where the pair is under a pixel wide.
 * Two faces that look at each other, a lamp's foot on its plate, are a seat and
 * not a fault: neither is seen. Two of one finish are not one either, since
 * either draws the same pixel. The area is the overlap itself, each triangle of
 * the one clipped by the other's, so a strip half off its plate counts half.
 *
 * Most are undersides or lie inside the model, where they are nobody's fault to find,
 * so each pair says how much of it the game's camera can see: a line from the face to
 * open water at some bearing and some pitch the conn view turns to.
 *
 * `test/coplanar.test.mjs` holds the Knights' hulls to none, but for one lamp's
 * foot on the Submersible, and their yards (#2258) and the Consortium's models (#2296)
 * to none in sight.
 * The Commune's Refinery and its Sower still show some (#2251).
 */
import { existsSync, readdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { occludes, readGlb } from './glb.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const MODELS = resolve(here, '../../docs/concept-art/models');

/** Planes this close are one plane to a depth buffer, metres. */
const NEAR_M = 0.0015;
/** The cosine two normals agree to. */
const ALIKE = Math.cos(Math.PI / 180);
/** Overlap under this is a sliver where two edges cross, square metres. */
const SLIVER_M2 = 1e-4;
/** Where the camera looks from, as directions to it: 10 to 88 degrees over the water (PerspectiveView.ts). */
const LOOKS = [10, 22, 38, 55, 88].flatMap((pitch) =>
  Array.from({ length: 12 }, (_, k) => {
    const [up, round] = [(pitch * Math.PI) / 180, (k * Math.PI) / 6];
    return [Math.cos(up) * Math.cos(round), Math.sin(up), Math.cos(up) * Math.sin(round)];
  })
);

/**
 * A part's triangles with a plane each: `{ corners, n, d }`, none without
 * area. A mirrored part's winding runs backwards, so its planes are turned
 * back to face out (glb.mjs `readGlb`).
 */
function planes({ positions, tris, mirrored }) {
  const out = [];
  for (let t = 0; t < tris; t++) {
    const corners = [0, 3, 6].map((k) => Array.from(positions.slice(t * 9 + k, t * 9 + k + 3)));
    if (mirrored) corners.reverse();
    const [a, b, c] = corners;
    const u = b.map((v, i) => v - a[i]);
    const w = c.map((v, i) => v - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const size = Math.hypot(...n);
    if (size < 2 * SLIVER_M2) continue;
    const unit = n.map((v) => v / size);
    out.push({ corners, n: unit, d: unit[0] * a[0] + unit[1] * a[1] + unit[2] * a[2] });
  }
  return out;
}

const boxOf = (corners) =>
  [0, 1, 2].map((i) => [
    Math.min(...corners.map((c) => c[i])),
    Math.max(...corners.map((c) => c[i])),
  ]);

/** What two triangles of one plane share, one clipped by the other's three sides: `{ m2, at }`, or null. */
function overlap(p, q) {
  // Drop the axis the plane faces most: areas come back by that component.
  const axis = p.n.map(Math.abs).indexOf(Math.max(...p.n.map(Math.abs)));
  const [i, j] = [0, 1, 2].filter((k) => k !== axis);
  const flat = (t) => t.corners.map((c) => [c[i], c[j]]);
  const area = (poly) => {
    let s = 0;
    for (let k = 0; k < poly.length; k++) {
      const [x0, y0] = poly[k];
      const [x1, y1] = poly[(k + 1) % poly.length];
      s += x0 * y1 - x1 * y0;
    }
    return s / 2;
  };
  let poly = flat(p);
  const by = flat(q);
  if (area(by) < 0) by.reverse();
  for (let k = 0; k < 3 && poly.length > 0; k++) {
    const [ax, ay] = by[k];
    const [bx, by1] = by[(k + 1) % 3];
    const side = ([x, y]) => (bx - ax) * (y - ay) - (by1 - ay) * (x - ax);
    const next = [];
    for (let m = 0; m < poly.length; m++) {
      const from = poly[m];
      const to = poly[(m + 1) % poly.length];
      const sf = side(from);
      const st = side(to);
      if (sf >= 0) next.push(from);
      if (sf > 0 !== st > 0 && sf !== st) {
        const at = sf / (sf - st);
        next.push([from[0] + at * (to[0] - from[0]), from[1] + at * (to[1] - from[1])]);
      }
    }
    poly = next;
  }
  if (poly.length < 3) return null;
  const at = [0, 0, 0];
  at[i] = poly.reduce((sum, c) => sum + c[0], 0) / poly.length;
  at[j] = poly.reduce((sum, c) => sum + c[1], 0) / poly.length;
  at[axis] = (p.d - p.n[i] * at[i] - p.n[j] * at[j]) / p.n[axis];
  return { m2: Math.abs(area(poly)) / Math.abs(p.n[axis]), at };
}

/** Whether a line from `at`, 2 cm off a face that looks along `n`, meets no face on its way to the camera from some bearing. */
function inSight(faces, at, n) {
  const from = at.map((c, k) => c + 0.02 * n[k]);
  const meets = (look, { n: m, d, corners }) => {
    const slope = m[0] * look[0] + m[1] * look[1] + m[2] * look[2];
    if (Math.abs(slope) < 1e-9) return false;
    const far = (d - m[0] * from[0] - m[1] * from[1] - m[2] * from[2]) / slope;
    if (far < 1e-3) return false;
    const hit = from.map((c, k) => c + far * look[k]);
    // On one side of all three edges, by the axis the face looks along most.
    const axis = m.map(Math.abs).indexOf(Math.max(...m.map(Math.abs)));
    const [i, j] = [0, 1, 2].filter((k) => k !== axis);
    let turn = 0;
    for (let k = 0; k < 3; k++) {
      const [a, b] = [corners[k], corners[(k + 1) % 3]];
      const side = (b[i] - a[i]) * (hit[j] - a[j]) - (b[j] - a[j]) * (hit[i] - a[i]);
      if (side * turn < 0) return false;
      turn = side || turn;
    }
    return true;
  };
  return LOOKS.some(
    (look) =>
      n[0] * look[0] + n[1] * look[1] + n[2] * look[2] > 0.05 &&
      !faces.some((face) => meets(look, face))
  );
}

/**
 * Every pair of `parts` that shares a plane under two finishes, widest first:
 * `{ a, b, m2, seen }`, the parts' names, the area they share and how much of it the
 * camera can see. A part that does not occlude, a haze, is no surface and shares nothing.
 */
export function sharedFaces(parts, { near = NEAR_M } = {}) {
  const solid = parts
    .filter((part) => occludes(part.finish))
    .map((part) => ({ part, faces: planes(part).map((f) => ({ ...f, box: boxOf(f.corners) })) }));
  const every = solid.flatMap(({ faces }) => faces);
  const out = [];
  for (let i = 0; i < solid.length; i++)
    for (let j = i + 1; j < solid.length; j++) {
      const [a, b] = [solid[i], solid[j]];
      if (a.part.material === b.part.material) continue;
      let [m2, seen] = [0, 0];
      for (const p of a.faces)
        for (const q of b.faces) {
          if (p.n[0] * q.n[0] + p.n[1] * q.n[1] + p.n[2] * q.n[2] < ALIKE) continue;
          if (p.box.some(([lo, hi], k) => lo > q.box[k][1] + near || q.box[k][0] > hi + near))
            continue;
          // Each corner of the one on the other's plane: two planes a degree apart part with distance.
          if (
            q.corners.some(
              (c) => Math.abs(p.n[0] * c[0] + p.n[1] * c[1] + p.n[2] * c[2] - p.d) > near
            )
          )
            continue;
          const shared = overlap(p, q);
          if (shared === null) continue;
          m2 += shared.m2;
          if (shared.m2 > SLIVER_M2 && inSight(every, shared.at, p.n)) seen += shared.m2;
        }
      if (m2 > SLIVER_M2) out.push({ a: a.part.name, b: b.part.name, m2, seen });
    }
  return out.sort((x, y) => y.m2 - x.m2);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2);
  const files = asked.length
    ? asked.map((one) => (one.endsWith('.glb') ? resolve(one) : join(MODELS, `${one}.glb`)))
    : readdirSync(MODELS)
        .filter((f) => f.endsWith('.glb') && !f.startsWith('env-'))
        .map((f) => join(MODELS, f));
  const missing = files.filter((file) => !existsSync(file));
  if (missing.length > 0) {
    console.error(`no model at ${missing.join(', ')}`);
    process.exit(1);
  }
  for (const file of files) {
    const pairs = sharedFaces(readGlb(file).parts);
    if (pairs.length === 0) {
      if (asked.length) console.log(`${basename(file)}: none`);
      continue;
    }
    const total = pairs.reduce((sum, { m2 }) => sum + m2, 0);
    const seen = pairs.reduce((sum, pair) => sum + pair.seen, 0);
    console.log(
      `${basename(file)}: ${total.toFixed(2)} m² under two finishes, ${seen.toFixed(2)} in sight`
    );
    pairs.sort((x, y) => y.seen - x.seen || y.m2 - x.m2);
    for (const pair of asked.length ? pairs : pairs.slice(0, 3))
      console.log(
        `  ${pair.seen.toFixed(2).padStart(7)} of ${pair.m2.toFixed(2)} m²  ${pair.a} · ${pair.b}`
      );
  }
}
