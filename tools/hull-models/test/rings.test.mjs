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
import { boundsOf, isClosed, readGlb, sceneParts, windingFault } from '../glb.mjs';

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

// A ring has corners under it now that the band never had, the clamp's
// throat and the manifold's sleeve (#2195), so the band's are looked for
// among the ring's rather than matched against them.
test("a Vent Tap ring's face keeps the open band's corners and normals", () => {
  for (const facets of WELLHEAD_COUNTS)
    for (const { ring, part, band } of wellhead(facets)) {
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
 * `closedLathe` is `closedRidge` about Y. Closed with a cone from lip to
 * foot the ring was a plug: the cone stood 0.6 m inside the crown, over the
 * inner half of the lit rim and the outer band of the door. So the bore
 * follows the face a wall inside it, and a ring is no thicker than that.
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
// `bayHatches`' wall, and its bore: the lip's shoulder, the crown, the skin, the foot.
const WALL = 0.06;
const BORE = [5, 4, 1, 0].map((k) => [MUSCLE[k][0], MUSCLE[k][1] - WALL]);

function muscle(facets, bore = BORE) {
  const solid = new THREE.Mesh(closedLathe(MUSCLE, facets, 0, bore));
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

/** A part's surface area, and the volume it encloses if it is closed and faces out. */
function measure({ positions: p }) {
  let area = 0;
  let volume = 0;
  for (let u = 0; u < p.length; u += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => [p[u + k], p[u + k + 1], p[u + k + 2]]);
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0],
    ];
    area += Math.hypot(...n) / 2;
    volume += (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) / 6;
  }
  return { area, volume };
}

/** A closed ring's mean thickness: its volume over half its surface, a face and a bore. */
const thickness = (part) => {
  const { area, volume } = measure(part);
  return volume / (area / 2);
};

test('a ring that draws in from its foot to its lip closes as a solid that faces out', () => {
  for (const facets of WELLHEAD_COUNTS)
    for (const bore of [BORE, []]) {
      const { part, band } = muscle(facets, bore);
      assert.equal(
        isClosed(band),
        false,
        `the band at ${facets} is closed: the test reads nothing`
      );
      assert.ok(isClosed(part), `the ring at ${facets} is open`);
      assert.equal(windingFault(part), null, `the ring at ${facets} faces in`);
      const is = corners(part, true);
      const lost = [...corners(band, true)].filter((c) => !is.has(c));
      assert.deepEqual(lost, [], `the ring at ${facets}: corners lost the band's normal`);
    }
});

test('a hatch ring whose bore follows its face is a wall thick, where a cone is a plug', () => {
  for (const facets of WELLHEAD_COUNTS) {
    const walled = thickness(muscle(facets).part);
    const plugged = thickness(muscle(facets, []).part);
    assert.ok(walled > 0.5 * WALL && walled < 1.5 * WALL, `at ${facets}: ${walled} m thick`);
    assert.ok(plugged > 4 * WALL, `at ${facets}: the cone is ${plugged} m thick, no plug`);
  }
});

test('no committed hatch ring is a plug', () => {
  const { parts } = readGlb(join(MODELS, 'verger-pelagia.glb'));
  const rings = parts.filter((p) => /^hatch_[sp]\d_ring$/.test(p.name));
  assert.equal(rings.length, 4);
  for (const ring of rings) {
    const t = thickness(ring);
    assert.ok(t > 0.5 * WALL && t < 1.5 * WALL, `${ring.name} is ${t.toFixed(3)} m thick`);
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

/*
 * A ring inside the body it rings draws nothing and is paid for all the
 * same. Thirty-five were: every `lobe_ring_*` on the Commune's Slipway, two
 * of three `bladder_ring_*` on each of its Vent Tap's bladders, both on the
 * Sower's, and the Foundry's `stern_ring`, 0 m² of any from 37 views
 * (#2193). Parity on three rays off the axes, two of three deciding: a ray
 * straight up from a ring's crown passes through its orb's pole, which a
 * lathe leaves a pinhole (contacts.test.mjs).
 */
const RAYS = [
  [0.3713, 0.8427, 0.3901],
  [-0.5241, 0.6113, 0.5931],
  [0.2113, -0.4471, 0.8691],
];

/** How many of `b`'s triangles the ray from `o` along `d` crosses (Möller–Trumbore). */
function crossings(b, o, d) {
  let n = 0;
  for (let u = 0; u < b.length; u += 9) {
    const e1 = [b[u + 3] - b[u], b[u + 4] - b[u + 1], b[u + 5] - b[u + 2]];
    const e2 = [b[u + 6] - b[u], b[u + 7] - b[u + 1], b[u + 8] - b[u + 2]];
    const p = [
      d[1] * e2[2] - d[2] * e2[1],
      d[2] * e2[0] - d[0] * e2[2],
      d[0] * e2[1] - d[1] * e2[0],
    ];
    const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
    if (Math.abs(det) < 1e-14) continue;
    const t = [o[0] - b[u], o[1] - b[u + 1], o[2] - b[u + 2]];
    const s = (t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) / det;
    if (s < 0 || s > 1) continue;
    const q = [
      t[1] * e1[2] - t[2] * e1[1],
      t[2] * e1[0] - t[0] * e1[2],
      t[0] * e1[1] - t[1] * e1[0],
    ];
    const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
    if (v < 0 || s + v > 1) continue;
    if ((e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det > 0) n++;
  }
  return n;
}

/** Whether every corner of `ring` is inside the closed part `body`. */
function buried(ring, body) {
  const a = ring.positions;
  for (let i = 0; i < a.length; i += 3) {
    const at = [a[i], a[i + 1], a[i + 2]];
    if (RAYS.filter((d) => crossings(body.positions, at, d) % 2 === 1).length < 2) return false;
  }
  return true;
}

test('a ring sunk whole in an orb reads as buried, and one that stands proud does not', () => {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial();
  const named = (name, geo, scale = 1) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.scale.setScalar(scale);
    root.add(mesh);
  };
  named('orb', new THREE.SphereGeometry(9, 16, 16));
  // Crown at 7.2 and at 9.4 m, about X, on an orb of 9 the two rings straddle.
  for (const [name, crown] of [
    ['sunk', 7.2],
    ['proud', 9.4],
  ])
    named(
      name,
      closedLathe(
        [
          [-0.8, crown - 0.7],
          [0, crown],
          [0.8, crown - 0.7],
        ],
        16
      ).rotateZ(-Math.PI / 2)
    );
  root.updateMatrixWorld(true);
  const { parts } = sceneParts(root);
  const part = (name) => parts.find((p) => p.name === name);
  assert.equal(buried(part('sunk'), part('orb')), true);
  assert.equal(buried(part('proud'), part('orb')), false);
});

test('no committed ring stands wholly inside one closed part', () => {
  const under = [];
  let seen = 0;
  for (const file of readdirSync(MODELS).filter((f) => f.endsWith('.glb'))) {
    const { parts } = readGlb(join(MODELS, file));
    const closed = parts.filter(isClosed).map((p) => [p, boundsOf(p)]);
    for (const ring of parts.filter((p) => /(^|_)rings?(_|$)/.test(p.name))) {
      seen++;
      const box = boundsOf(ring);
      for (const [body, wider] of closed)
        if (
          body !== ring &&
          box.min.every((c, k) => c >= wider.min[k] - 1e-6) &&
          box.max.every((c, k) => c <= wider.max[k] + 1e-6) &&
          buried(ring, body)
        )
          under.push(`${file} ${ring.name} in ${body.name}`);
    }
  }
  assert.ok(seen > 200, `${seen} ring parts read`);
  assert.deepEqual(under, []);
});
