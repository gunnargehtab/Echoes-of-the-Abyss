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
import { closedLathe, loft, ventWellhead } from '../kit.mjs';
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

test('a ring told to stand clear of its body does near an end, and the outline is the same', () => {
  // A ring stands over a back by a share of the body's girth, so the small one here would
  // stand 0.14 m, which the skin's facets come through (#2280). The others stand clear already.
  const stand = { least: 0.25, body: 0.62, inset: 0.15 };
  const reach = ({ parts }, k) =>
    parts.map(({ positions }) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const level = { ...OPTS, wobble: 0 };
  const [was, now] = [rings(level), rings({ ...level, stand })];
  assert.deepEqual(reach(now, 2), reach(was, 2), 'a ring moved at the beam');
  const crowns = OPTS.stations.map(([, r]) => r + OPTS.tube);
  reach(now, 1).forEach((top, i) => {
    const over = top - stand.body * (crowns[i] + stand.inset);
    assert.ok(over > stand.least - 1e-6, `ring ${i} stands ${over.toFixed(3)} m`);
    if (i > 0) assert.ok(Math.abs(top - crowns[i] * OPTS.squash) < 1e-6, `ring ${i} was raised`);
  });
  assert.ok(now.parts.every((part) => isClosed(part) && !windingFault(part)));
});

test('no committed model carries an open growth ring', () => {
  const open = [];
  for (const file of readdirSync(MODELS).filter((f) => f.endsWith('.glb')))
    for (const part of readGlb(join(MODELS, file)).parts)
      if (/^growth_ring_/.test(part.name) && !isClosed(part)) open.push(`${file} ${part.name}`);
  assert.deepEqual(open, []);
});

/*
 * kit.mjs `ventWellhead` lathes the Vent Tap's clamp and manifold the same
 * way, and lathed them open the same way: every navy's `clamp_ring` and
 * `manifold_ring` was a band with no underside. From above the manifold
 * hides the clamp and the band's face hides its own inside, so no hull map
 * showed it; from 35° up a ray-cast found about 200 m² of the clamp's
 * inside and 95 m² of the manifold's in each view, culled (#2193).
 */
const WELLHEAD = {
  clamp: { r: 16, crown: 19, halfWidth: 3 },
  manifold: { r: 14.5, crown: 19.5, halfWidth: 1.2 },
};

function wellhead(facets) {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial();
  ventWellhead(
    root,
    { rock: mat, mouth: mat, steel: mat },
    { clamp: { ...WELLHEAD.clamp, facets }, manifold: { ...WELLHEAD.manifold, facets } }
  );
  root.updateMatrixWorld(true);
  const { parts } = sceneParts(root);
  return ['clamp', 'manifold'].map((ring) => {
    const mesh = root.getObjectByName(`${ring}_ring`);
    const { r, crown, halfWidth } = WELLHEAD[ring];
    const twin = new THREE.Mesh(
      loft(
        [
          [-halfWidth, r],
          [0, crown],
          [halfWidth, r],
        ],
        mesh.geometry.parameters.segments,
        mesh.geometry.parameters.phiStart
      )
    );
    twin.applyMatrix4(mesh.matrixWorld);
    return {
      ring,
      part: parts.find((p) => p.name === `${ring}_ring`),
      band: sceneParts(new THREE.Group().add(twin)).parts[0],
    };
  });
}

// The counts the four navies' rule cuts, odd and even; 16 is also the kit's own.
const WELLHEAD_COUNTS = [16, 15, 14, 12];

test("a Vent Tap's clamp and manifold are closed solids that face out", () => {
  for (const facets of WELLHEAD_COUNTS)
    for (const { ring, part } of wellhead(facets)) {
      assert.ok(isClosed(part), `${ring}_ring at ${facets} is open`);
      assert.equal(windingFault(part), null, `${ring}_ring at ${facets} faces in`);
    }
});

test("a Vent Tap ring's face keeps the open band's corners and normals", () => {
  for (const facets of WELLHEAD_COUNTS)
    for (const { ring, part, band } of wellhead(facets)) {
      assert.deepEqual(
        [...corners(part)].sort(),
        [...corners(band)].sort(),
        `${ring}_ring at ${facets}: corners moved`
      );
      const is = corners(part, true);
      const lost = [...corners(band, true)].filter((c) => !is.has(c));
      assert.deepEqual(lost, [], `${ring}_ring at ${facets}: corners lost the band's normal`);
    }
});

test('no committed Vent Tap carries an open clamp or manifold ring', () => {
  const open = [];
  const seen = [];
  for (const file of readdirSync(MODELS).filter((f) => /^vent-tap-.*\.glb$/.test(f)))
    for (const part of readGlb(join(MODELS, file)).parts)
      if (/^(clamp|manifold)_ring$/.test(part.name)) {
        seen.push(part.name);
        if (!isClosed(part)) open.push(`${file} ${part.name}`);
      }
  // Four navies, two rings each: a rename must not pass this by finding none.
  assert.equal(seen.length, 8);
  assert.deepEqual(open, []);
});

/*
 * pelagia.mjs `bayHatches` lathes the Verger's muscle rings upright in each
 * hatch's own frame, from a foot inside the skin out to a lip that draws in,
 * and lathed them open too: a view into a mouth from low on the beam saw up
 * to 0.97 m² of the far wall's inside under the lip, culled (#2193). kit.mjs
 * `closedLathe` is `closedRidge` about Y, and closes a face whose ends stand
 * at two radii with a cone.
 */
// The rank's own ring on the Verger: foot, swell, crown, lip.
const MUSCLE = [
  [-1.6, 3.01],
  [0, 3.01],
  [0.72, 3.31],
  [1.28, 3.47],
  [1.6, 3.5],
  [1.82, 3.29],
  [2, 2.75],
];

function muscle(facets) {
  const solid = new THREE.Mesh(closedLathe(MUSCLE, facets));
  const open = new THREE.Mesh(
    new THREE.LatheGeometry(
      MUSCLE.map(([h, r]) => new THREE.Vector2(r, h)),
      facets
    )
  );
  const [part, band] = [solid, open].map((mesh) => {
    const root = new THREE.Group().add(mesh);
    root.updateMatrixWorld(true);
    return sceneParts(root).parts[0];
  });
  return { part, band };
}

test('a ring that draws in from its foot to its lip closes as a solid that faces out', () => {
  for (const facets of WELLHEAD_COUNTS) {
    const { part, band } = muscle(facets);
    assert.equal(isClosed(band), false, `the band at ${facets} is closed: the test reads nothing`);
    assert.ok(isClosed(part), `the ring at ${facets} is open`);
    assert.equal(windingFault(part), null, `the ring at ${facets} faces in`);
    assert.deepEqual([...corners(part)].sort(), [...corners(band)].sort(), 'corners moved');
    const is = corners(part, true);
    const lost = [...corners(band, true)].filter((c) => !is.has(c));
    assert.deepEqual(lost, [], `the ring at ${facets}: corners lost the band's normal`);
  }
});

test('no committed model carries an open ring, but the two half rings on the Refinery', () => {
  // `roof_ring_0` and `_1` on the Commune's Refinery are half toruses over a
  // half drum. Their cut ends lie on the crusher house's top face, and no
  // view from over the seabed sees into them: 0 m² through, measured (#2193).
  const HALF = ['refinery-pelagia.glb roof_ring_0', 'refinery-pelagia.glb roof_ring_1'];
  const open = [];
  let seen = 0;
  let hatches = 0;
  for (const file of readdirSync(MODELS).filter((f) => f.endsWith('.glb')))
    for (const part of readGlb(join(MODELS, file)).parts)
      if (/(^|_)rings?(_|$)/.test(part.name)) {
        seen++;
        if (/^hatch_[sp]\d_ring$/.test(part.name)) hatches++;
        if (!isClosed(part)) open.push(`${file} ${part.name}`);
      }
  // A rename must not pass this by finding none: the Verger's four hatches,
  // and the library's count is far past them.
  assert.equal(hatches, 4);
  assert.ok(seen > 200, `${seen} ring parts read`);
  assert.deepEqual(open, HALF);
});
