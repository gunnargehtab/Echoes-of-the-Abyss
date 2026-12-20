/**
 * pelagia.mjs `ridgeRing`, which lathes every Commune growth ring. It lathed
 * shoulder, crown, shoulder and stopped: a band with no underside, in a
 * single-sided material. A ring is an ellipse round a hull that is not one,
 * so where it stood off the skin a camera under its shoulder looked through
 * it: 44 growth rings on 12 models were open (#2189). Here a ring is a
 * closed solid that faces out at every count the rule cuts, its face is the
 * band's, corner for corner and normal for normal, and no committed model
 * carries an open growth ring.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { loft } from '../kit.mjs';
import { growthRings } from '../factions/pelagia.mjs';
import { isClosed, readGlb, sceneParts, windingFault } from '../glb.mjs';

const MODELS = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/concept-art/models');

// Three radii a metre apart and more, so the rule cuts each on its own
// count; a wobble, so the test reads rings off square as the Harvester's are.
const OPTS = {
  stations: [
    [0, 1.6],
    [6, 3.4],
    [12, 6.2],
  ],
  squash: 0.72,
  tube: 0.7,
  wobble: 0.08,
  ring: { rise: 0.45 },
  phase: -Math.PI / 2,
};

function rings(opts = OPTS) {
  const root = new THREE.Group();
  growthRings(root, new THREE.MeshStandardMaterial(), opts);
  root.updateMatrixWorld(true);
  return { meshes: root.children, parts: sceneParts(root).parts };
}

/** The open band `ridgeRing` lathed before #2189, cut and placed as `mesh` is. */
function band(mesh, i) {
  const crown = OPTS.stations[i][1] + OPTS.tube;
  const shoulder = crown - OPTS.ring.rise;
  const { segments, phiStart } = mesh.geometry.parameters;
  const profile = [
    [-OPTS.tube, shoulder],
    [0, crown],
    [OPTS.tube, shoulder],
  ];
  const twin = new THREE.Mesh(loft(profile, segments, phiStart));
  twin.applyMatrix4(mesh.matrixWorld);
  return sceneParts(new THREE.Group().add(twin)).parts[0];
}

// Positions are float32 once read: keys round to the millimetre.
const key = (x, y, z) =>
  [x, y, z].map((n) => (Math.round(n * 1000) / 1000 || 0).toFixed(3)).join(',');

/** Every corner a part draws, by its position, or by its position and its normal. */
function corners({ positions: p, normals: n }, withNormal = false) {
  const out = new Set();
  for (let k = 0; k < p.length; k += 3) {
    const at = key(p[k], p[k + 1], p[k + 2]);
    out.add(withNormal ? `${at} ${key(n[k], n[k + 1], n[k + 2])}` : at);
  }
  return out;
}

test('a growth ring is a closed solid that faces out, at every count the rule cuts', () => {
  const { meshes, parts } = rings();
  const counts = new Set(meshes.map((m) => m.geometry.parameters.segments));
  assert.ok(
    counts.size > 1,
    `the rule cut every ring alike (${[...counts]}): the test reads one count`
  );
  for (const part of parts) {
    assert.ok(isClosed(part), `${part.name} is open`);
    assert.equal(windingFault(part), null, `${part.name} faces in`);
  }
});

test("a ring's crown and shoulders stand where the open band's did", () => {
  const { meshes, parts } = rings();
  meshes.forEach((mesh, i) => {
    const was = corners(band(mesh, i));
    const is = corners(parts[i]);
    // Closed shoulder to shoulder, the underside adds no corner of its own:
    // the band's corners are the ring's, every one and no more.
    assert.deepEqual([...is].sort(), [...was].sort(), `ring ${OPTS.stations[i][0]}: corners moved`);
  });
});

test("a ring's face keeps the band's normals, hard at each shoulder and smooth at the crown", () => {
  const { meshes, parts } = rings();
  meshes.forEach((mesh, i) => {
    const is = corners(parts[i], true);
    // A profile closed on four stations would round the far shoulder into
    // the underside: its corners would be here, under a normal between the
    // slope's and the axis's, and the band's own would be gone.
    const lost = [...corners(band(mesh, i), true)].filter((c) => !is.has(c));
    assert.deepEqual(lost, [], `ring ${OPTS.stations[i][0]}: corners lost the band's normal`);
  });
});

test('no committed model carries an open growth ring', () => {
  const open = [];
  for (const file of readdirSync(MODELS).filter((f) => f.endsWith('.glb')))
    for (const part of readGlb(join(MODELS, file)).parts)
      if (/^growth_ring_/.test(part.name) && !isClosed(part)) open.push(`${file} ${part.name}`);
  assert.deepEqual(open, []);
});
