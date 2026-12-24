/**
 * A Commune fin is a leaf (#2280; factions/pelagia.mjs): the plate it always was, in the
 * navy's pale, and a veined face let into its top. What a reader of a frame relies on: the
 * face closes its hole edge to edge, so nothing shows between the two; nothing of the plate
 * lies under it, so no zoom lets the one fight the other; its midrib runs down its middle; a
 * lit fin stays the one lamp it was, and a lit vein stands on a leaf as it stood on the plate;
 * and a pair wears two leaves and not one twice.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import * as pelagia from '../factions/pelagia.mjs';
import { readGlb, sceneParts, topDown } from '../glb.mjs';
import { leafUv } from '../trim.mjs';
import { repo } from '../sheets.mjs';

const { algaeMembrane, bioVein, growthRidge, sensorFrillLit } = pelagia.ink;
const FACE = /_face(_[sp])?$/;
const plateOf = (name) => name.replace(FACE, '');

/** A flat fin to starboard, or to port, built alone. */
function fin(mats, opts = {}) {
  const root = new THREE.Group();
  const { side = 1, ...rest } = opts;
  pelagia.leafFin(root, mats, {
    name: 'fin',
    root: [0, 0, side],
    tip: [-20, 14 * side],
    width: 9,
    stalk: { width: 1.9, length: 0.2 },
    t: 0.4,
    bevel: 0.15,
    ...rest,
  });
  const { parts } = sceneParts(root);
  return { parts, part: (name) => parts.find((p) => p.name === name) };
}

/** The mean `v` of a part's layout: which leaf of the sheet it lies on. */
const leafOf = (part) => {
  const v = [...part.uv0].filter((_, i) => i % 2 === 1);
  return v.reduce((a, b) => a + b, 0) / v.length < 0.75 ? 0 : 1;
};

/** Every leaf the navy wears: `[file, face, plate, faces]`, `faces` all that lie in one plate. */
function leaves() {
  const models = join(repo, 'docs/concept-art/models');
  return readdirSync(models)
    .filter((f) => f.endsWith('-pelagia.glb'))
    .flatMap((file) => {
      const { parts } = readGlb(join(models, file));
      const faces = parts.filter((p) => FACE.test(p.name));
      return faces.map((face) => {
        const own = plateOf(face.name);
        const plate = parts.find((p) => p.name === own);
        assert.ok(plate, `${file} ${face.name} lies in nothing`);
        return [`${file} ${face.name}`, face, plate, faces.filter((p) => plateOf(p.name) === own)];
      });
    });
}
/** A part's edges, each way round its triangles, by the places they join. */
function edgesOf(part) {
  const at = (i) => [0, 1, 2].map((k) => part.positions[3 * i + k].toFixed(4)).join();
  const edges = [];
  for (let i = 0; i < 3 * part.tris; i += 3)
    for (const [a, b] of [
      [i, i + 1],
      [i + 1, i + 2],
      [i + 2, i],
    ])
      edges.push([at(a), at(b)]);
  return edges;
}

test('a leaf closes the hole cut for it, edge to edge, on every built model', () => {
  const all = leaves();
  assert.ok(all.length >= 48, `${all.length} leaves`);
  for (const [name, face, plate] of all) {
    assert.equal(plate.material, 'growth_ridge', name);
    assert.equal(face.material, 'algae_membrane', name);
    // An edge only one of the leaf's triangles has is its margin, and the plate has to run
    // the same edge the other way: the same two places, or a pixel falls between them.
    const mine = new Set(edgesOf(face).map((edge) => edge.join('|')));
    const rim = edgesOf(face).filter(([a, b]) => !mine.has(`${b}|${a}`));
    const its = new Set(edgesOf(plate).map((edge) => edge.join('|')));
    assert.ok(rim.length >= 4, `${name} has no margin`);
    for (const [a, b] of rim)
      assert.ok(its.has(`${b}|${a}`), `${name} parts from its rim between ${a} and ${b}`);
  }
});

test('nothing of the plate lies just under a leaf, so no zoom shows it through', () => {
  for (const [name, face, plate] of leaves()) {
    const plan = topDown([face, plate], 10);
    const alone = topDown([{ ...face, tris: 0, positions: [] }, plate], 10);
    // The two plans are cut on one box, the plate's own: the leaf is inside it.
    assert.deepEqual([plan.w, plan.h], [alone.w, alone.h], name);
    const { w, owner, height } = plan;
    let least = Infinity;
    owner.forEach((of, i) => {
      // Inside the leaf: on its margin a cell is as much the rim's as the leaf's.
      if (of !== 0 || [i - 1, i + 1, i - w, i + w].some((k) => owner[k] !== 0)) return;
      if (alone.owner[i] === 1) least = Math.min(least, height[i] - alone.height[i]);
    });
    // A fifth of a metre is over the depth buffer's step out to 5,700 m (coplanar.mjs), and
    // what is under a leaf there is the plate's own far side, which faces away.
    assert.ok(least > 0.2, `${name}: ${least.toFixed(3)} m over its plate`);
  }
});

test("a leaf's midrib runs down its middle, on every built model", () => {
  for (const [name, face] of leaves()) {
    const which = leafOf(face);
    // `t` of each corner, -1 and 1 at the leaf's own margins and 0 on its midrib.
    const [, foot] = leafUv(which, 0, -1);
    const [, head] = leafUv(which, 0, 1);
    const t = [...face.uv0]
      .filter((_, i) => i % 2 === 1)
      .map((v) => (2 * (v - foot)) / (head - foot) - 1);
    const [least, most] = [Math.min(...t), Math.max(...t)];
    assert.ok(least < -0.5 && most > 0.5, `${name}: ${least.toFixed(2)} to ${most.toFixed(2)}`);
  }
});

test('a lit fin stays one lamp, whole', () => {
  const { parts } = fin({ membrane: sensorFrillLit(0.9), ridge: growthRidge() });
  assert.deepEqual(
    parts.map((p) => [p.name, p.material]),
    [['fin', 'sensor_frill_lit']]
  );
});

test('a vein and a ring stand on a leaf as they stood on the plate', () => {
  const opts = { vein: { r: 0.14, inset: 0.35 }, rings: [{ at: 0.6 }] };
  const built = (membrane) =>
    fin({ membrane, ridge: growthRidge(), vein: bioVein(0.2) }, opts).part;
  // The lit plate has no leaf in it, so what stands on it stands on a top in one piece.
  const [leaf, bare] = [built(algaeMembrane()), built(sensorFrillLit())];
  for (const name of ['fin_vein', 'fin_ring_0'])
    assert.deepEqual(leaf(name).positions, bare(name).positions, name);
});

test('port wears the second leaf, and a swallow tail one a lobe', () => {
  const mats = { membrane: algaeMembrane(), ridge: growthRidge() };
  assert.equal(leafOf(fin(mats).part('fin_face')), 0);
  assert.equal(leafOf(fin(mats, { side: -1 }).part('fin_face')), 1);
  const tail = (shape) => {
    const root = new THREE.Group();
    pelagia.tailFluke(root, mats, { span: 14, stock: 1.6, ...shape });
    return sceneParts(root).parts.filter((p) => FACE.test(p.name));
  };
  const forked = tail({ at: -21, tip: -30, cleft: -24 });
  assert.deepEqual(forked.map((p) => p.name).sort(), ['tail_fluke_face_p', 'tail_fluke_face_s']);
  assert.deepEqual(new Set(forked.map(leafOf)), new Set([0, 1]));
  assert.deepEqual(
    tail({ at: -31, tip: -36, cleft: -40 }).map((p) => p.name),
    ['tail_fluke_face']
  );
});
