/**
 * kit.mjs `ventWellhead` and `ventDrawArm`, the skeleton all four Vent Taps
 * share. The approved files stood the wellhead's parts near each other and
 * on nothing: the clamp ring four metres clear of the chimney it clamps,
 * the manifold 0.8 m over the clamp, and each draw pipe's inner end 3.3 m
 * short of the rock, in the water (#2195). Here each bears on what is under
 * it, at every count a navy's rule cuts and in every committed file, and a
 * caller whose numbers would stand one clear again is refused.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { radialSeries, ventDrawArm, ventWellhead } from '../kit.mjs';
import { readGlb, sceneParts } from '../glb.mjs';
import { contactsOf } from '../contacts.mjs';

const MODELS = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/concept-art/models');

const mat = () => new THREE.MeshStandardMaterial();

/** A tap on the kit's numbers, its chimney and its rings cut to the counts given. */
function tap({ chimney, rings } = {}) {
  const root = new THREE.Group();
  root.name = 'tap';
  ventWellhead(
    root,
    { rock: mat(), mouth: mat(), steel: mat() },
    {
      ...(chimney && { chimney: { facets: chimney } }),
      ...(rings && { clamp: { facets: rings }, manifold: { facets: rings } }),
    }
  );
  radialSeries({ count: 4, phase: Math.PI / 4 }, (a) =>
    ventDrawArm(
      root,
      { rock: mat(), steel: mat(), deck: mat(), lamp: mat(), flood: mat() },
      { bearing: a }
    )
  );
  root.updateMatrixWorld(true);
  return sceneParts(root).parts;
}

/** What the clamp, the manifold and the pipes meet of each other and the chimney, sorted. */
function bearings(parts) {
  const of = /^(clamp_ring|manifold_ring|draw_pipe|vent_chimney)$/;
  return contactsOf(parts, { part: of, withPart: of })
    .map((pair) =>
      pair
        .map((label) => label.replace(/ #\d+$/, ''))
        .sort()
        .join(' · ')
    )
    .sort();
}

const BEARS = [
  'clamp_ring · manifold_ring',
  'clamp_ring · vent_chimney',
  'draw_pipe · vent_chimney',
  'draw_pipe · vent_chimney',
  'draw_pipe · vent_chimney',
  'draw_pipe · vent_chimney',
];

// The kit's own ten and sixteen, then each navy's rule: the Commune's
// sixteen all round, the Directorate's fifteen, the Consortium's fourteen,
// the Order's twelve.
const COUNTS = [{}, ...[16, 15, 14, 12].map((n) => ({ chimney: n, rings: n }))];

test('a clamp bears on its chimney, a manifold on its clamp and a draw pipe on the rock', () => {
  for (const counts of COUNTS)
    assert.deepEqual(bearings(tap(counts)), BEARS, `at ${JSON.stringify(counts)}`);
});

test('every committed Vent Tap bears the same way', () => {
  const files = readdirSync(MODELS).filter((f) => /^vent-tap-.*\.glb$/.test(f));
  assert.equal(files.length, 4);
  for (const file of files)
    assert.deepEqual(bearings(readGlb(join(MODELS, file)).parts), BEARS, file);
});

test('a wellhead that would stand its clamp or its manifold clear is refused', () => {
  const build = (opts) => () =>
    ventWellhead(new THREE.Group(), { rock: mat(), mouth: mat(), steel: mat() }, opts);
  assert.doesNotThrow(build({}));
  // A clamp lifted over the chimney's lip, and a chimney whose lip is as wide as the clamp.
  assert.throws(build({ clamp: { y: 40 } }), /is not inside the clamp/);
  assert.throws(
    build({
      chimney: {
        profile: [
          [-6, 0.2],
          [24, 16],
        ],
      },
    }),
    /is not inside the clamp/
  );
  // A sleeve too short to reach the throat, one wider than the clamp's
  // shoulder, and one with no wall where it leaves the manifold's foot.
  const sleeve = { flare: 1.1, bore: 0.6, sink: 1.4 };
  assert.throws(build({ manifold: { sleeve: { ...sleeve, sink: 0.2 } } }), /is not seated/);
  assert.throws(build({ manifold: { sleeve: { ...sleeve, flare: 2 } } }), /is not seated/);
  assert.throws(build({ manifold: { sleeve: { ...sleeve, bore: 0 } } }), /is not seated/);
});
