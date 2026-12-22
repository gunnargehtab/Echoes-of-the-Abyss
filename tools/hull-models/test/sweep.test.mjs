/**
 * kit.mjs `sweep` carries one section along X. A section drawn symmetric
 * about the keel must sweep into a body whose port side is the starboard's
 * mirror, triangle for triangle (#2117). A quad between two stations whose
 * half-beam and half-height change by different ratios is not flat, so the
 * diagonal it is cut on decides where its surface stands; cut every quad on
 * the same diagonal and the mirrored side, which walks round the other way,
 * is cut on the opposite one.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sweep, CHINE } from '../kit.mjs';

// Positions are float32: keys round to the millimetre.
const key = ([x, y, z]) =>
  [x, y, z].map((n) => (Math.round(n * 1000) / 1000 || 0).toFixed(3)).join(',');

/** Each triangle as a sorted key of its corners, so winding and start corner do not matter. */
function triangles(geo, mirror = false) {
  const a = geo.attributes.position.array;
  const out = [];
  for (let t = 0; t < a.length; t += 9) {
    const corners = [0, 3, 6].map((o) => [
      a[t + o],
      a[t + o + 1],
      (mirror ? -1 : 1) * a[t + o + 2],
    ]);
    out.push(corners.map(key).sort().join(' | '));
  }
  return out.sort();
}

/** Six times the volume the triangles enclose; positive when they face out. */
function signedVolume(geo) {
  const a = geo.attributes.position.array;
  let six = 0;
  for (let t = 0; t < a.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = a.subarray(t, t + 9);
    six += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return six;
}

// The issue's pair: beam narrows 10 → 6 m while height holds at 5 m, so every
// side quad off the centreline is twisted.
const TWISTED = [
  [0, 10, 5],
  [10, 6, 5],
];

test('a symmetric section sweeps into a body mirrored about the keel', () => {
  for (const stations of [
    TWISTED,
    [[-4, 0, 0], ...TWISTED, [14, 3, 2, 1], [18, 0, 0, 1]],
    // Bow first, x falling: the order CHINE faces out in. The mirror holds either way.
    [...TWISTED].reverse(),
  ]) {
    const geo = sweep(stations, CHINE);
    assert.deepEqual(triangles(geo, true), triangles(geo), JSON.stringify(stations));
  }
});

test('the mirrored half keeps the winding: bow-first CHINE still faces out', () => {
  // "Bow first" is the bow's station first, so x falls along the list.
  const geo = sweep([[14, 0, 0], ...[...TWISTED].reverse(), [-4, 0, 0]], CHINE);
  assert.ok(signedVolume(geo) > 0, 'a bow-first sweep of CHINE encloses positive volume');
});

test('a sweep faces out whichever way its stations run', () => {
  // The Verger's keel listed its stations stern first, x rising, and shipped
  // inside out whole (#2187). sweep now takes its wind from the volume it
  // encloses, so both orders face out. They are not one body on a twisted
  // quad: the stations' order picks its diagonal too, which is why the fix
  // swaps corners rather than reversing the Verger's list.
  const keel = Array.from({ length: 8 }, (_, k) => [
    Math.sin((2 * Math.PI * k) / 8),
    Math.cos((2 * Math.PI * k) / 8),
  ]);
  const sternFirst = [[-4, 0, 0], ...TWISTED, [14, 0, 0]];
  const bowFirst = [...sternFirst].reverse();
  for (const section of [CHINE, keel]) {
    const stern = sweep(sternFirst, section);
    const bow = sweep(bowFirst, section);
    assert.ok(signedVolume(stern) > 0, 'stern first faces out');
    assert.ok(signedVolume(bow) > 0, 'bow first faces out');
  }
});

test('the port side stands where the starboard does at x 6.5', () => {
  // The issue's reading: the two sides stood 0.80 m apart in height at
  // x 6.5, z ±7. Read the highest deck-side point each side at that station.
  const geo = sweep(TWISTED, CHINE);
  const a = geo.attributes.position.array;
  const crossings = { port: [], starboard: [] };
  for (let t = 0; t < a.length; t += 9) {
    const c = [0, 3, 6].map((o) => [a[t + o], a[t + o + 1], a[t + o + 2]]);
    // Where the plane x = 6.5 cuts this triangle, sample its edge points.
    for (let e = 0; e < 3; e++) {
      const [p, q] = [c[e], c[(e + 1) % 3]];
      if ((p[0] - 6.5) * (q[0] - 6.5) >= 0 || p[0] === q[0]) continue;
      const s = (6.5 - p[0]) / (q[0] - p[0]);
      const pt = [6.5, p[1] + s * (q[1] - p[1]), p[2] + s * (q[2] - p[2])];
      // A point on the keel line is both sides' and neither's.
      if (Math.abs(pt[2]) > 1e-4) (pt[2] < 0 ? crossings.port : crossings.starboard).push(pt);
    }
  }
  const profile = (pts, sign) => pts.map(([, y, z]) => key([0, y, sign * z])).sort();
  assert.deepEqual(profile(crossings.port, -1), profile(crossings.starboard, 1));
});

test('an edge across the keel is its own mirror and cut flat', () => {
  // factions/bathyarch.mjs `chinedHull`'s shape: a flat crown and keel, each one
  // edge from port to starboard. Its quad's corners mirror each other, so it is
  // a flat trapezoid on either diagonal: a triangle with no mirror lies there.
  const section = [
    [-0.4, 1],
    [0.4, 1],
    [1, 0.45],
    [1, -0.45],
    [0.4, -1],
    [-0.4, -1],
    [-1, -0.45],
    [-1, 0.45],
  ];
  const geo = sweep(
    [
      [10, 6, 5],
      [0, 10, 3],
    ],
    section
  );
  const mirrored = new Set(triangles(geo, true));
  const a = geo.attributes.position.array;
  let unmatched = 0;
  for (let t = 0; t < a.length; t += 9) {
    const c = [0, 3, 6].map((o) => [a[t + o], a[t + o + 1], a[t + o + 2]]);
    if (mirrored.has(c.map(key).sort().join(' | '))) continue;
    unmatched++;
    const u = c[1].map((n, k) => n - c[0][k]);
    const v = c[2].map((n, k) => n - c[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    assert.ok(Math.abs(n[2]) / Math.hypot(...n) < 1e-5, `triangle ${t / 9} leans athwartships`);
  }
  // Crown and keel, two triangles each, and the end caps are fans and mirror.
  assert.equal(unmatched, 4);
});
