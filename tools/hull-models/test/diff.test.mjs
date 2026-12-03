/**
 * diff.mjs `triangleDiff` reads what a port did to a part's triangles: re-cut
 * at the same vertices, or the same triangle wound the other way. What a
 * reviewer relies on: a file read against itself reports neither, since no
 * triangle can have turned (#2035); a part that carries one triangle in both
 * windings, a zero-thickness slab, is not one triangle reversed; and a
 * triangle that really did turn still reads as reversed, so the first rule
 * was not bought by going blind.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { triangleDiff } from '../diff.mjs';
import { readGlb } from '../glb.mjs';

const models = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/concept-art/models');

/** A part from triangles given as corner triples. */
const part = (...tris) => ({ positions: new Float32Array(tris.flat(2)) });

const A = [0, 0, 0];
const B = [1, 0, 0];
const C = [0, 0, 1];
const D = [1, 0, 1];

test('a slab carrying a triangle in both windings is not reversed against itself', () => {
  // The arch's heaps: the top face and the bottom face at one height (#2035).
  const slab = part([A, B, C], [A, C, B], [B, D, C], [B, C, D]);
  assert.deepEqual(
    (({ recut, reversed }) => ({ recut, reversed }))(triangleDiff(slab, slab)),
    { recut: 0, reversed: 0 }
  );
});

test('a triangle that turned still reads as reversed', () => {
  const before = part([A, B, C], [B, D, C]);
  const after = part([A, C, B], [B, D, C]);
  assert.equal(triangleDiff(before, after).reversed, 1);
  // One face of a slab turned leaves the slab one-sided: two copies of one winding.
  const slab = part([A, B, C], [A, C, B]);
  const turned = part([A, B, C], [A, B, C]);
  assert.equal(triangleDiff(slab, turned).reversed, 1);
});

test('a triangle whose corners merged has no winding to reverse', () => {
  // Two corners 1 mm apart merge under the 5 mm match; either rotation of the
  // cycle is the same degenerate triangle.
  const E = [0.001, 0, 0];
  assert.equal(triangleDiff(part([A, E, B]), part([E, B, A])).reversed, 0);
});

test('every committed model read against itself reports no re-cut and no reversal', () => {
  const found = [];
  for (const file of readdirSync(models).filter((f) => f.endsWith('.glb'))) {
    for (const p of readGlb(join(models, file)).parts) {
      const t = triangleDiff(p, p);
      if (t.recut || t.reversed) found.push(`${file} ${p.name} ${t.recut}/${t.reversed}`);
    }
  }
  assert.deepEqual(found, []);
});
