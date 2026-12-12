/**
 * tools/hull-maps/outlines.mjs writes a model that mirrors an outline that
 * mirrors (#2136). It did not: all ten shipped hulls whose vertices mirror
 * carried a lopsided outline, and three steps each broke it alone — the
 * running median at a side's two-station ends, the simplifier walking the
 * two sides in opposite directions, and the rounding of a half. The first
 * three plates below each trip one of them and the fourth two at once, and
 * every plate is mirrored by construction, so the answer is known on paper;
 * the last test holds the same property on every shipped hull whose
 * vertices mirror.
 *
 * It lives here and not beside the tool because `npm run test:hull-models`
 * globs this directory, and tools/hull-maps has no suite of its own.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlb } from '../glb.mjs';
import { canonicalUnits, planOutline } from '../../hull-maps/outlines.mjs';

const models = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/concept-art/models');

/**
 * A flat plate from the starboard half of its plan, `[x, z]` in metres from
 * bow to stern, each span a quad to the keel and every triangle laid down
 * with its mirror: a model that mirrors to the vertex, whose cut at any
 * station is the plan's own beam there.
 */
function plate(half) {
  const positions = [];
  for (let i = 0; i + 1 < half.length; i++) {
    const [x0, z0] = half[i];
    const [x1, z1] = half[i + 1];
    for (const s of [1, -1])
      positions.push(x0, 0, 0, x0, 0, s * z0, x1, 0, s * z1, x0, 0, 0, x1, 0, s * z1, x1, 0, 0);
  }
  return { parts: [{ positions }], lengthM: half[0][0] - half.at(-1)[0] };
}

/** The outline's points with no twin across the keel line. */
function lopsided(outline) {
  const seen = new Set(outline.map(([x, y]) => `${x},${y}`));
  return outline.filter(([x, y]) => !seen.has(`${x},${-y + 0}`));
}

const outlineOf = ({ parts, lengthM }, opts) => planOutline(parts, lengthM, opts);

test('a stern that narrows keeps the same beam a side at its last station', () => {
  // The lip's corner at x −50 is narrower than the station ahead of it, so
  // the two-station window at the stern holds two different beams, and the
  // median has to pick the same one on both sides.
  const outline = outlineOf(
    plate([
      [50, 0],
      [40, 5],
      [10, 5],
      [0, 10],
      [-40, 10],
      [-50, 0],
    ])
  );
  assert.deepEqual(lopsided(outline), []);
  assert.deepEqual(outline[0], [0.5, 0], 'the bow sits on the keel line');
});

test('a flat run keeps the same two ends a side', () => {
  // Every station of a run parallel to the keel is as far from the chord as
  // the next, and the simplifier keeps the first it meets: the forward end
  // walking aft, the after end walking forward.
  const outline = outlineOf(
    plate([
      [50, 1],
      [30, 8],
      [-30, 8],
      [-50, 1],
    ])
  );
  assert.deepEqual(lopsided(outline), []);
});

test('a beam that rounds on a half rounds the same way a side', () => {
  // 20.75 m on 100 m is 0.2075 of the length, to starboard and to port.
  const outline = outlineOf(
    plate([
      [50, 20.75],
      [-50, 20.75],
    ]),
    { smooth: 1, tolerance: 0 }
  );
  assert.deepEqual(lopsided(outline), []);
  assert.ok(
    outline.some(([, y]) => y === 0.208) && outline.some(([, y]) => y === -0.208),
    `expected ±0.208, got ${JSON.stringify(outline)}`
  );
});

test('a bell with blades at its lip mirrors, bow to stern', () => {
  // The Tocsin's plan in seven spans: a collar wider than its barrel, a
  // flare that steepens, blades wider than the lip. It trips the median and
  // the simplifier at once.
  const outline = outlineOf(
    plate([
      [50, 3],
      [48, 2.4],
      [18, 2.4],
      [8, 6],
      [-16, 6.5],
      [-40, 15],
      [-44, 30],
      [-52.5, 24],
    ])
  );
  assert.deepEqual(lopsided(outline), []);
});

test('every shipped hull whose vertices mirror has an outline that mirrors', () => {
  const mirrors = (parts) => {
    const key = (x, y, z) => [x, y, z].map((v) => Math.round(v * 1000) + 0).join(',');
    const seen = new Set();
    for (const { positions: p } of parts)
      for (let i = 0; i < p.length; i += 3) seen.add(key(p[i], p[i + 1], p[i + 2]));
    for (const { positions: p } of parts)
      for (let i = 0; i < p.length; i += 3)
        if (!seen.has(key(p[i], p[i + 1], -p[i + 2]))) return false;
    return true;
  };
  const held = [];
  for (const u of canonicalUnits()) {
    const { parts } = readGlb(join(models, u.model));
    if (!mirrors(parts)) continue;
    held.push(u.slug);
    assert.deepEqual(lopsided(planOutline(parts, u.lengthM)), [], u.slug);
  }
  // Ten when this was written, every one of them the Order's. None would
  // mean the test above read nothing.
  assert.ok(held.includes('tocsin'), `the Tocsin mirrors to the vertex; held: ${held.join(' ')}`);
});
