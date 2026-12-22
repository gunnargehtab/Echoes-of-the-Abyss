/**
 * glb.mjs `windingFault`, which check.mjs runs on every committed part
 * (#2187). `isClosed` counts an edge's triangles and not their direction,
 * so fourteen parts on five models read closed while facing in, and the
 * material they wear is single-sided. Here the rule is shown each fault it
 * must name, and the two things it must not: an open part, which has no
 * inside, and a mirrored node, whose flip three undoes when it draws.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlb, windingFault } from '../glb.mjs';

const MODELS = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/concept-art/models');

/** A part as `readGlb` gives one: world-space corner triples, flat. */
const part = (tris, { mirrored = false, at = [0, 0, 0] } = {}) => ({
  positions: Float32Array.from(tris.flatMap((t) => t.flatMap((p) => p.map((v, i) => v + at[i])))),
  mirrored,
});

// The unit corner tetrahedron, wound outward: a sixth of a cube.
const [A, B, C, D] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const TETRA = [
  [A, C, B],
  [A, B, D],
  [A, D, C],
  [B, C, D],
];
const flip = ([a, b, c]) => [a, c, b];

test('a closed part wound outward has no fault, wherever it stands', () => {
  assert.equal(windingFault(part(TETRA)), null);
  // readGlb's positions are world space: the volume is taken about the
  // origin, which a closed surface encloses the same from anywhere.
  assert.equal(windingFault(part(TETRA, { at: [120, -40, 35] })), null);
});

test('a part wound inside out whole is named, with the volume it encloses', () => {
  assert.match(windingFault(part(TETRA.map(flip))), /wound inside out, enclosing -0\.167 m³/);
});

test('one facet turned inward is named by the edges it runs the wrong way', () => {
  const [first, ...rest] = TETRA;
  assert.match(
    windingFault(part([flip(first), ...rest])),
    /^3 edges run twice the same way: a facet faces in$/
  );
});

test('a shell inside out beside a larger one facing out is named', () => {
  // The part's whole sum is positive here (8/6 − 1/6), so only a shell-by-
  // shell sign sees the small one.
  const big = TETRA.map((t) => t.map((p) => p.map((v) => 2 * v)));
  const small = TETRA.map(flip).map((t) => t.map(([x, y, z]) => [x + 5, y, z]));
  assert.match(
    windingFault(part([...big, ...small])),
    /^1 of 2 shells wound inside out, the first of 4 triangles enclosing -0\.167 m³$/
  );
  const apart = TETRA.map((t) => t.map(([x, y, z]) => [x + 5, y, z]));
  assert.equal(windingFault(part([...big, ...apart])), null);
});

test('a mirrored node is judged as three draws it', () => {
  // A negative determinant makes three cull the other face, so the winding
  // a mirrored part carries faces out when it encloses negative volume.
  assert.equal(windingFault(part(TETRA.map(flip), { mirrored: true })), null);
  assert.match(windingFault(part(TETRA, { mirrored: true })), /wound inside out/);
});

test('an open part is not judged, and a pole collapsed to a line is skipped', () => {
  assert.equal(windingFault(part(TETRA.slice(1).map(flip))), null);
  // A capsule's or a lathe's pole fan leaves zero-area triangles over a real
  // edge; counted, they would read every such part open or misrun.
  assert.equal(windingFault(part([...TETRA, [A, A, B]])), null);
});

test('every closed part of every committed model faces out', () => {
  // check.mjs prints these to the author; this holds the property for
  // docs/invariants.md, over the files the game loads, so a model is held
  // the day it lands.
  const faults = readdirSync(MODELS)
    .filter((f) => f.endsWith('.glb'))
    .flatMap((file) =>
      readGlb(join(MODELS, file))
        .parts.map((p) => [p.name, windingFault(p)])
        .filter(([, fault]) => fault)
        .map(([name, fault]) => `${file} ${name}: ${fault}`)
    );
  assert.deepEqual(faults, []);
});
