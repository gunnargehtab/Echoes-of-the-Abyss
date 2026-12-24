/**
 * The Knights' cut (#2272; factions/hadron.mjs, "The cut"): a back with a ridge
 * down it, wings ground to an edge, and long crystal cut as stones. The owner
 * picked that shape from a frame and a hull script says it in tables, so what
 * the shape owes is held here and not by eye: a crease's pale line is whole,
 * a stone lies low in an even dark rim, nothing hangs off the hull, no part is
 * a shell, and the plan is the one the hull was drawn to.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THREE } from '../kit.mjs';
import { boundsOf, isClosed, readGlb, sceneParts, topAt, windingFault } from '../glb.mjs';
import { contactsOf } from '../contacts.mjs';
import {
  CUT,
  SURFACE,
  bladeBody,
  finAndKeel,
  resonatorRing,
  spine,
  wings,
} from '../factions/hadron.mjs';

const MODELS = fileURLToPath(new URL('../../../docs/concept-art/models', import.meta.url));
const DOC = fileURLToPath(new URL('../../../docs/asset-prompts-3d.md', import.meta.url));

/** The press the rung's spars were laid to, and a line hull's stations and plans. */
const FLAT = [0.55, 1.5];
const BODY = [
  [-45, 0.2],
  [-38, 2.6],
  [-16, 5.6],
  [4, 4.8],
  [20, 3.4],
  [30, 2.6],
];
const RIDGE = [
  [-42, 0.2],
  [-28, 1.4],
  [16, 1.4],
  [29, 0.8],
];
const INLAY = [
  [-24, 0.5],
  [12, 0.5],
];
const WING = [
  [-22, 3],
  [-6, 3],
  [-28, 17],
  [-36, 15],
];
const BOXES = {
  fin: { x: -32, y: 4.7, length: 12, height: 5 },
  keel: { x: -17, y: -4, length: 22, height: 3 },
  t: 0.8,
};

/** Named as the finishes are, since the crease rule asks which one wears a pale line. */
const skin = (name) => new THREE.MeshStandardMaterial({ name });
const alloy = skin('satin_alloy');
const mats = {
  alloy,
  ridge: skin('satin_indigo'),
  crystal: skin('satin_crystal'),
  table: skin('satin_table'),
};
const body = (root, opts = {}) =>
  bladeBody(root, alloy, { profile: BODY, facets: 4, flat: FLAT, ground: true, ...opts });
const stones = (root, on, opts = {}) =>
  spine(root, mats, {
    on,
    profile: RIDGE,
    flat: [0.7, 1],
    inlay: { profile: INLAY },
    stones: [5, 7, 9, 7, 5],
    ...opts,
  });

/** One hull with everything the cut draws, from the tables above. */
function hull() {
  const root = new THREE.Group();
  const on = body(root);
  stones(root, on);
  wings(root, mats, { ground: true, outline: WING, t: 0.9, y: 0.65 });
  finAndKeel(root, alloy, { on, ...BOXES });
  return { on, parts: sceneParts(root).parts };
}

/** What a cut hull's back is: a blade, or the Chorister's two alloy segments. */
const SKIN = /^(blade_hull|segment_[02])$/;
/** Every hull in the repository that wears the cut, told by its body: a pressed spar is an open lathe. */
const shipped = readdirSync(MODELS)
  .filter((file) => file.endsWith('-hadron.glb'))
  .map((file) => [file, readGlb(join(MODELS, file)).parts])
  .filter(([, parts]) => parts.some((part) => SKIN.test(part.name) && isClosed(part)));
/**
 * What other builders draw on one: its lamps, its drive, its seams, and the instruments that make it
 * the hull it is. Every part not named here is the cut's, and is judged.
 */
const OTHERS = new RegExp(
  `^(${[
    'array_|horn_seam_|emitter_|bow_prism$|stern_mark$|nav_(bow$|mark_)',
    'drive_(prism$|ring$|seam$|duct$|hub$|vane_)|wing_lamp_|deck_seam_',
    'rail_|torpedo|muzzle|lance', // the Lance's spike, and the Reciter's needle
    'ring_(?!arm_)|cradle_|resonator_ring|deck_ring', // the Responsory's rings; an arm is the cut's
    'node_|seam_|listening_dome$|dome_crown$|pressure_rib_|hatch_|ballast_pod_',
    'landing_deck$|flight_deck$|bay_floor_|launch_sill_|cage_',
  ].join('|')})`
);
/** A part the cut draws on every other hull, and that one hull keeps as its own. */
const KEPT = { 'verger-hadron.glb': ['keel'] }; // its heavy keel, a spar sunk along the belly
const cutParts = (parts, file) =>
  parts.filter(({ name }) => !OTHERS.test(name) && !KEPT[file]?.includes(name));

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** A part's triangles, three corners each. */
function triangles({ positions: v }) {
  const at = (i) => [v[i], v[i + 1], v[i + 2]];
  return Array.from({ length: v.length / 9 }, (_, t) => [0, 3, 6].map((k) => at(9 * t + k)));
}
const key = (p) => p.map((v) => Math.round(v * 1e4)).join();
/** A part turned over, so what `topAt` finds on it is its underside. */
const turned = (part) => ({
  ...part,
  positions: part.positions.map((v, i) => (i % 3 === 1 ? -v : v)),
});
/** A triangle's own normal, and its area. */
function facing([a, b, c]) {
  const n = cross(sub(b, a), sub(c, a));
  const size = Math.hypot(...n);
  return { n: n.map((v) => v / size), area: size / 2 };
}
/** What the hulls call the plates that carry their beam. */
const PLATE = /^(wing|guard_wing|guard_blade|guard|canard|tine)_[sp]$/;
/** What is rooted under the skin as a plate is: every plate, and the arm under a ring's cradle (#2314). */
const ROOTED = (name) => PLATE.test(name) || /^ring_arm_[sp]$/.test(name);

/** The convex creases of a part: degrees turned, length, and the middle. */
function edges(part) {
  const sides = new Map();
  for (const tri of triangles(part)) {
    const n = cross(sub(tri[1], tri[0]), sub(tri[2], tri[0]));
    const size = Math.hypot(...n);
    if (size < 1e-9) continue;
    const normal = n.map((v) => v / size);
    tri.forEach((a, k) => {
      const b = tri[(k + 1) % 3];
      const id = [key(a), key(b)].sort().join('|');
      if (!sides.has(id)) sides.set(id, []);
      sides.get(id).push({ a, b, normal, apex: tri[(k + 2) % 3] });
    });
  }
  return [...sides.values()]
    .filter(([one, two]) => two && dot(sub(two.apex, one.a), one.normal) < -1e-6)
    .map(([{ a, b, normal }, two]) => ({
      deg: (Math.acos(Math.min(1, Math.max(-1, dot(normal, two.normal)))) * 180) / Math.PI,
      length: Math.hypot(...sub(a, b)),
      mid: a.map((v, i) => (v + b[i]) / 2),
    }));
}

/**
 * What the home camera sees of a stone's setting, along one line across the hull at `x`: metres of
 * lit rim nearer than the stone, of dark wall under it, and of lit rim beyond the stone. The camera
 * stands abeam at 55°, so a place shows if it stands higher on the screen than all that is nearer.
 */
function settingSeen(parts, x, step = 0.005) {
  const [flat, tall] = [Math.sin, Math.cos].map((f) => f((55 * Math.PI) / 180));
  const seen = { near: 0, wall: 0, far: 0 };
  let highest = -Infinity;
  let last = null;
  for (let z = 4; z > -4; z -= step) {
    const hit = topAt(parts, x, z);
    if (hit === null) continue;
    const y = hit.point[1];
    const up = y * tall - z * flat;
    if (last && up > highest && hit.part.name.startsWith('blade_spine')) {
      const level = Math.abs(y - last.y) / step < 0.25;
      const side = level ? (z > 0 ? 'near' : 'far') : 'wall';
      seen[side] += up - Math.max(highest, last.up);
    }
    highest = Math.max(highest, up);
    last = { y, up };
  }
  return seen;
}

test('the back is a ridge: the skin falls from the crown to a knife chine on both sides', () => {
  const { on } = hull();
  for (let x = -40; x <= 28; x += 4) {
    const half = on.halfBeam(x);
    const across = [0, 0.2, 0.4, 0.6, 0.8, 0.98].map((share) => on.height(x, share * half));
    for (let i = 1; i < across.length; i++)
      assert.ok(across[i] < across[i - 1], `x ${x}: the skin does not fall at ${i}`);
    assert.ok(Math.abs(on.height(x, half - 1e-6)) < 1e-3, `x ${x}: the chine is not on the axis`);
    assert.equal(on.height(x, half), on.height(x, -half));
    assert.ok(on.belly(x, 0) < on.belly(x, half * 0.6), `x ${x}: the belly is no V`);
  }
});

test('the plan is the pressed spar’s own, station for station', () => {
  const root = new THREE.Group();
  const on = body(root);
  const pressed = new THREE.Group();
  bladeBody(pressed, alloy, { profile: BODY, facets: 4, flat: FLAT });
  const [cut, spar] = [root, pressed].map((group) => boundsOf(sceneParts(group).parts));
  for (const axis of [0, 2])
    for (const end of ['min', 'max'])
      assert.ok(Math.abs(cut[end][axis] - spar[end][axis]) < 1e-5, `${end} ${axis}`);
  for (const [x, r] of BODY)
    assert.ok(Math.abs(on.halfBeam(x) - r * FLAT[1] * Math.SQRT1_2) < 1e-9, `x ${x}`);
  for (const tri of triangles(sceneParts(root).parts[0]))
    for (const [x, , z] of tri)
      assert.ok(Math.abs(z) <= on.halfBeam(x) + 1e-5, `a corner at x ${x} stands outside the plan`);
});

test('every part is one closed solid that faces out, and port is starboard turned over', () => {
  const judge = (parts, from) => {
    // Corners and not triangles: a flat face may be split along either diagonal.
    const corners = (part, sgn) =>
      [
        ...new Set(triangles(part).flatMap((tri) => tri.map(([x, y, z]) => key([x, y, sgn * z])))),
      ].sort();
    for (const part of parts) {
      assert.ok(isClosed(part), `${from}: ${part.name} is a shell`);
      assert.equal(windingFault(part), null, `${from}: ${part.name}`);
      // A side's letter ends the name, or stands before a number: `wing_s`, `panel_seam_s0`. A part
      // with neither is its own twin.
      if (/_p\d*$/.test(part.name)) continue;
      const port = part.name.replace(/_s(\d*)$/, '_p$1');
      const twin = parts.find(({ name }) => name === port);
      assert.ok(twin, `${from}: ${part.name} has no twin to port`);
      assert.deepEqual(corners(part, 1), corners(twin, -1), `${from}: ${part.name}`);
    }
  };
  judge(hull().parts, 'the fixture');
  for (const [file, parts] of shipped) judge(cutParts(parts, file), file);
});

test('no crease stands near the angle a pale line starts at, so none comes and goes', () => {
  // The client grinds its line on a crease that turns more than `deg` (groundEdge.ts). The
  // mock-up's shoulder turned 10.8 to 25.5°, and its line broke twice along the back.
  assert.ok(shipped.length >= 1);
  for (const [file, parts] of shipped) {
    const { min, max } = boundsOf(parts);
    // Where a blade closes to its point its section goes, and its edges fade with it.
    const stern = min[0] + 0.2 * (max[0] - min[0]);
    for (const part of cutParts(parts, file)) {
      const rule = SURFACE.edges[part.material];
      if (rule === undefined) continue;
      for (const { deg, length, mid } of edges(part)) {
        const tapers = part.name === 'blade_hull' && mid[0] < stern;
        if (length < 0.1 || tapers) continue;
        assert.ok(
          deg <= rule.deg - 2 || deg >= rule.deg + 1,
          `${file} ${part.name}: ${deg.toFixed(1)}° at x ${mid[0].toFixed(1)}`
        );
      }
    }
  }
});

test('a stone lies low in an even dark rim, and its table wears the pale ring', () => {
  assert.deepEqual(SURFACE.edges.satin_table, SURFACE.edges.satin_crystal);
  let seen = 0;
  for (const [file, parts] of shipped) {
    // Each facet is drawn: a crease the pale line leaves out joins two facets into one smooth bar.
    // The Chorister's middle segment is a stone too, one the size of the hull.
    for (const stone of parts.filter(({ name }) => /^(spine_inlay_\d+|segment_1)$/.test(name))) {
      const least = SURFACE.edges.satin_crystal.deg + 0.5;
      const widest = boundsOf(stone).max[2] - 1e-3;
      const girdle = Math.min(
        ...triangles(stone)
          .flat()
          .filter(([, , z]) => z > widest)
          .map(([, y]) => y)
      );
      const dull = edges(stone).filter(
        ({ deg, mid }) => mid[1] > girdle - 1e-3 && deg > 0.5 && deg < least
      );
      assert.deepEqual(dull, [], `${file} ${stone.name} reads smooth`);
    }
    for (const stone of parts.filter(({ name }) => /^spine_inlay_\d+$/.test(name))) {
      seen += 1;
      // The metres here are the Clarion's, at 90 m. A shorter hull owes them at its own size, but for
      // a dark line under a pixel wide, which is no band: the nearest camera gives a metre six.
      const whole = boundsOf(parts);
      const size = Math.min(1, (whole.max[0] - whole.min[0]) / 90);
      const pixel = 1 / 6;
      const { min, max } = boundsOf(stone);
      const [mid, side] = [(min[0] + max[0]) / 2, max[2]];
      const over = (x, z) => topAt(parts, x, z);
      // Just off each side and each point, what is seen from above is the setting. The Offertory's
      // deck cuts its spine in two, and its stones lie in the after one, `blade_spine_aft`.
      for (const [x, z] of [
        [mid, side + 0.2 * size],
        [mid, -side - 0.2 * size],
        [min[0] - 0.12 * size, 0],
        [max[0] + 0.12 * size, 0],
      ])
        assert.match(
          over(x, z)?.part.name ?? 'nothing',
          /^blade_spine/,
          `${file} ${stone.name} at ${x}, ${z}`
        );
      // The wall under the crown facets: the widest the stone is, over the setting beside it.
      const widest = triangles(stone)
        .flat()
        .filter(([, , z]) => z > side - 1e-3);
      const girdle = Math.max(...widest.map(([, y]) => y));
      const wall = girdle - over(mid, side + 0.05 * size).point[1];
      assert.ok(
        wall < Math.max(0.25 * size, pixel),
        `${file} ${stone.name} shows ${wall.toFixed(2)} m of wall`
      );
      // From the home camera the target shows a lit rim on both sides and a thin dark line.
      const { near, wall: dark, far } = settingSeen(parts, mid, 0.005 * size);
      const read = `${file} ${stone.name}: lit ${near.toFixed(2)} m, dark ${dark.toFixed(2)}, far ${far.toFixed(2)}`;
      // The Versicle's far rims are 2.1 to 2.3 cm for the 2.4 its size owes: a seventh of a pixel
      // from the nearest camera, so it is let off that much, by name.
      const beyond = file === 'versicle-hadron.glb' ? 0.08 : 0.1;
      assert.ok(near > 0.2 * size && far > beyond * size, `${read} — the rim is not lit all round`);
      assert.ok(
        dark < Math.max(0.4 * size, pixel),
        `${read} — a black band stands under the stone`
      );
    }
  }
  assert.ok(seen >= 5, 'no hull is set with stones');
});

test('the channel clears the ridge at every station, stones or none', () => {
  // `cutSpine` added a station at the crown's first knot and dropped the rest: the ridge stood
  // 1.6 cm under one setting's top where the others clear it by 8, and through another hull's channel.
  const clears = (parts, from, least) => {
    const skins = parts.filter(({ name }) => SKIN.test(name));
    // A channel, or the Chorister's rail over its three segments.
    const channels = parts.filter(({ name }) => /^(blade_spine|spine_(fore|aft)$)/.test(name));
    assert.ok(channels.length > 0, `${from} has no channel`);
    for (const channel of channels) {
      const { min, max } = boundsOf(channel);
      for (let x = min[0] + 0.05; x < max[0] - 0.05; x += 0.1) {
        const [top, crown] = [[channel], skins].map((some) => topAt(some, x, 0)?.point[1]);
        if (top === undefined || crown === undefined) continue;
        assert.ok(
          top - crown > least,
          `${from} ${channel.name}: ${(100 * (top - crown)).toFixed(1)} cm over the ridge at x ${x.toFixed(1)}`
        );
      }
    }
  };
  for (const [file, parts] of shipped) clears(parts, file, 0.04);
  clears(hull().parts, 'the fixture', 0.04);
  // A plain channel over a crown with several knots under it, which only its two ends are given for.
  const root = new THREE.Group();
  const on = body(root);
  stones(root, on, {
    stones: [],
    inlay: null,
    profile: [
      [-36, 1.2],
      [26, 1.2],
    ],
  });
  clears(sceneParts(root).parts, 'a plain channel', 0.1);
});

test('a wing ends inside its tip stone, from above and from below', () => {
  // The stone was cut to the wing's section at the tip, and its inner wall stands further in,
  // where a swept wing is thicker already: a corner of pale plate stood up in the violet.
  let seen = 0;
  for (const [file, parts] of shipped)
    for (const stone of cutParts(parts, file).filter(({ name }) => /_edge_[sp]$/.test(name))) {
      const { min, max } = boundsOf(stone);
      // The plate it covers: the one that carries this side's beam, whatever the hull calls it.
      const wing = parts.find(
        ({ name }) =>
          PLATE.test(name) && !name.startsWith('canard') && name.endsWith(stone.name.slice(-2))
      );
      for (const [from, [top, plate]] of Object.entries({
        above: [stone, wing],
        below: [turned(stone), turned(wing)],
      }))
        for (let x = min[0] + 0.025; x < max[0]; x += 0.05)
          for (let z = min[2] + 0.025; z < max[2]; z += 0.05) {
            if (topAt([top], x, z) === null) continue;
            seen += 1;
            assert.equal(
              topAt([top, plate], x, z).part,
              top,
              `${file} ${wing.name} stands out of ${stone.name} from ${from} at ${x.toFixed(2)}, ${z.toFixed(2)}`
            );
          }
    }
  assert.ok(seen > 1000, 'no hull has a tip stone');
});

test('a wing is rooted inside the hull: its closed end does not show over the skin', () => {
  // The flank of a pressed spar stood upright and buried a root that a ground flank falls away from
  // (#2273): the Lance's guard hung its front corner 0.42 m over the hull, with a pale line round it.
  // The Chorister's guard keeps a corner in open water, where the plate had it: its root runs on
  // past the point of the segment it stands on, and carried in it would widen the plan.
  let seen = 0;
  for (const [file, parts] of shipped) {
    for (const wing of cutParts(parts, file).filter(({ name }) => ROOTED(name))) {
      // What may hide it: the hull, and the strips that sheathe this side's plate.
      const covers = parts
        .filter(
          ({ name }) =>
            SKIN.test(name) ||
            (/_(edge|seam)_[sp]$/.test(name) && name.slice(-2) === wing.name.slice(-2))
        )
        .map((part) => [[part], [turned(part)]]);
      const inboard = wing.name.endsWith('_s') ? -1 : 1;
      let shown = 0;
      for (const tri of triangles(wing)) {
        const { n, area } = facing(tri);
        if (!(n[2] * inboard > 0.9)) continue; // Only its root faces the keel.
        seen += 1;
        const cuts = 24;
        for (let i = 0; i < cuts; i++)
          for (let j = 0; j < cuts - i; j++) {
            const [u, v] = [(i + 1 / 3) / cuts, (j + 1 / 3) / cuts];
            const p = [0, 1, 2].map((k) => tri[0][k] * (1 - u - v) + tri[1][k] * u + tri[2][k] * v);
            const hidden = covers.some(([up, down]) => {
              const [top, low] = [up, down].map((one) => topAt(one, p[0], p[2])?.point[1]);
              return top !== undefined && p[1] < top + 1e-3 && -p[1] < low + 1e-3;
            });
            if (!hidden) shown += (2 * area) / (cuts * (cuts + 1));
          }
      }
      const most = file === 'chorister-hadron.glb' && wing.name.startsWith('guard') ? 0.25 : 0.1;
      assert.ok(shown < most, `${file} ${wing.name}: ${shown.toFixed(2)} m² of its root shows`);
    }
  }
  assert.ok(seen > 0, 'no hull has a wing');
});

test('no edge of a wing lies in a face of the strip that covers it', () => {
  // Two finishes in one plane flicker (#2251), and an edge in a face does as a face does: the pale
  // line of the Lance's guard came through the front wall of its sheath as a row of dashes.
  for (const [file, parts] of shipped)
    for (const wing of cutParts(parts, file).filter(({ name }) => PLATE.test(name))) {
      const stem = wing.name.replace(/_[sp]$/, '');
      const side = wing.name.slice(-2);
      const strips = parts.filter(
        ({ name }) =>
          name.startsWith(stem.split('_')[0]) &&
          /_(edge|seam)_[sp]$/.test(name) &&
          name.endsWith(side)
      );
      const rims = new Map();
      for (const tri of triangles(wing))
        tri.forEach((a, k) =>
          rims.set([key(a), key(tri[(k + 1) % 3])].sort().join('|'), [a, tri[(k + 1) % 3]])
        );
      for (const strip of strips)
        for (const face of triangles(strip)) {
          const { n, area } = facing(face);
          if (!(area > 1e-3)) continue;
          for (const [a, b] of rims.values()) {
            // Three places along the edge: all in the face's plane, and on the face, is a shared line.
            const inFace = [0.2, 0.5, 0.8].filter((t) => {
              const p = a.map((v, i) => v + (b[i] - v) * t);
              if (Math.abs(dot(sub(p, face[0]), n)) > 2e-3) return false;
              return face.every(
                (c, i) => dot(cross(sub(face[(i + 1) % 3], c), sub(p, c)), n) > -1e-6
              );
            });
            assert.ok(
              inFace.length < 2,
              `${file} ${wing.name}: its edge at ${a.map((v) => v.toFixed(1))} lies in a face of ${strip.name}`
            );
          }
        }
    }
});

test('a fin and a keel rake aft: neither edge leans toward the bow on its way out', () => {
  // A hull may keep the upright box it has: the rake is the Clarion's (issue-2255/README.md).
  for (const [file, parts] of [['the fixture', hull().parts], ...shipped])
    for (const blade of cutParts(parts, file).filter(({ name }) =>
      /^(dorsal_fin|keel)$/.test(name)
    )) {
      const out = blade.name === 'keel' ? -1 : 1;
      const points = triangles(blade).flat();
      const far = Math.max(...points.map(([, y]) => out * y));
      const tip = points.filter(([, y]) => out * y > far - 1e-3);
      const root = points.filter(([, y]) => out * y <= far - 1e-3);
      for (const [edge, end] of [
        ['leading', Math.max],
        ['trailing', Math.min],
      ]) {
        const [there, here] = [tip, root].map((ring) => end(...ring.map(([x]) => x)));
        assert.ok(
          there < here + 1e-3,
          `${file} ${blade.name}: its ${edge} edge runs from x ${here.toFixed(1)} to ${there.toFixed(1)}`
        );
      }
    }
});

/**
 * What stood free of a hull before the cut, and still does. The Responsory's rings did, each on a
 * cradle beside the hull, until #2314 gave each cradle an arm: they are held like any part.
 */
const FREE = {
  'clarion-hadron.glb': /^emitter_/, // in its horn's mouth (#2305)
  'cantus-hadron.glb': /^cradle_foot_/, // 2 cm short of its strut
  'chorister-hadron.glb': /^rail_[sp]$/, // the spine-gun's, either side of the spine
};
test('nothing hangs off a hull that wears the cut', () => {
  for (const [file, parts] of shipped) {
    const met = new Map(parts.map(({ name }) => [name, new Set()]));
    for (const [a, b] of contactsOf(parts)) {
      met.get(a).add(b);
      met.get(b).add(a);
    }
    const held = new Set([parts.find(({ name }) => SKIN.test(name)).name]);
    for (const name of held) for (const next of met.get(name)) held.add(next);
    const loose = [...met.keys()].filter((name) => !held.has(name) && !FREE[file]?.test(name));
    assert.deepEqual(loose, [], file);
  }
});

test('a builder refuses what would ship as a fault, and its remedy mends it', () => {
  const on = () => body(new THREE.Group());
  const at = (cutIt) => () => cutIt(new THREE.Group());
  // A section whose creases straddle the pale line.
  assert.throws(
    at((root) => body(root, { ground: { slope: [38, 12.4] } })),
    /turns 2\d\.\d° between a join|between a join's/
  );
  // Stones that do not fit the run, and a run long enough.
  assert.throws(
    at((root) => stones(root, on(), { stones: [9, 9, 9, 9] })),
    /shorten a stone or lengthen the inlay/
  );
  assert.doesNotThrow(at((root) => stones(root, on(), { stones: [8, 8, 8, 8] })));
  // A slim stone with points as long as the Clarion's turns 21° at its spokes, and shows no facet.
  const slim = (stone) => (root) => stones(root, on(), { stone });
  assert.throws(at(slim({ aspect: 0.22 })), /shorten its `nose`/);
  assert.doesNotThrow(at(slim({ aspect: 0.22, nose: 0.21 })));
  // A station the settings would replace: it was dropped in silence, and the Versicle's channel
  // closed to 0.12 m just ahead of its stones.
  const ahead = (x) => (root) =>
    stones(root, on(), { profile: [...RIDGE.slice(0, 2), [x, 1.4], ...RIDGE.slice(2)] });
  assert.throws(at(ahead(12.5)), /move it under -24\.5 or over 12\.5, or leave it out/);
  assert.doesNotThrow(at(ahead(12.6)));
  // A channel wider than the back it lies in.
  assert.throws(
    at((root) =>
      stones(root, on(), {
        stones: [],
        inlay: null,
        profile: [
          [-42, 4],
          [20, 1.4],
        ],
      })
    ),
    /draw the spine in/
  );
  // A ring's arm (#2314). Each remedy is asked what it mends: that the cradle is held. The
  // fixture's chine is 5.22 m out on the ring's station, and over it the flank falls inboard, so a
  // cradle 0.3 m inside the chine in plan still stands in open water.
  const rings = { shadow: mats.ridge, alloy, crystal: mats.crystal };
  const ring = (z, arm) => (root) => {
    const on = body(root);
    resonatorRing(root, rings, {
      ...{ x: 1, y: 3.4, z, r: 5.8, cant: 0.42 },
      arm: arm && { on, chord: [7, 5.6], y: 1, ground: { rise: 0.085 }, ...arm },
    });
    return contactsOf(sceneParts(root).parts).map((pair) => pair.join(' '));
  };
  const faceAt = (z) => (z + 2.61) / 0.72; // Where a ring stands for its cradle's face to stand at z.
  const borne = (met) =>
    ['blade_hull ring_arm_s', 'ring_cradle_s ring_arm_s'].every((pair) => met.includes(pair));
  assert.ok(borne(ring(13.5, {})(new THREE.Group())), 'an arm meets the hull and its cradle');
  // A cradle the flank bears needs no arm, and without one it is held.
  assert.throws(at(ring(faceAt(4.4), {})), /draw the ring without one/);
  assert.ok(ring(faceAt(4.4), null)(new THREE.Group()).includes('blade_hull ring_cradle_s'));
  // One in the chine's plan and clear of the flank, and one 0.1 m off the chine, were told to go
  // without an arm, and floated. The remedy is the ring moved in, above, or out.
  assert.ok(!ring(faceAt(4.9), null)(new THREE.Group()).includes('blade_hull ring_cradle_s'));
  for (const face of [4.9, 5.32])
    assert.throws(at(ring(faceAt(face), {})), /move the ring in until the skin at that face/);
  // At 0.5 m of water this fixture's short arm has a crease on the line, which is its own refusal.
  assert.ok(borne(ring(faceAt(6), {})(new THREE.Group())));
  // An end that stops at the cradle's face bears nothing, and was built in silence.
  assert.throws(at(ring(13.5, { bed: 0 })), /give `bed` 0\.05 m or more/);
  assert.ok(borne(ring(13.5, { bed: 0.05 })(new THREE.Group())));
  // An end longer than the cradle that covers it, one under the cradle's floor, and one that passes
  // the cradle's face and stands into the lip where it overhangs.
  assert.throws(at(ring(13.5, { chord: [10.5, 10.2] })), /shorten `chord`/);
  assert.throws(at(ring(13.5, { y: 0.9 })), /at the cradle's inboard face.* move `y`/);
  assert.throws(at(ring(13.5, { y: 1.61 })), /at the lip's inboard edge.* move `y`/);
  assert.ok(borne(ring(13.5, { y: 1.6 })(new THREE.Group())));
  // A fin over the edge of the hull.
  assert.throws(
    at((root) => finAndKeel(root, alloy, { on: on(), ...BOXES, fin: { ...BOXES.fin, x: -44 } })),
    /runs off the hull/
  );
  // A tip stone too thin for the wing that ends in it, and one thick enough.
  const strip = {
    outline: [
      [-36, 15],
      [-28, 17],
      [-27.5, 16],
      [-35, 14],
    ],
    y: 0.85,
  };
  const tipped = (t) => (root) =>
    wings(root, mats, { ground: true, outline: WING, y: 0.65, edge: { ...strip, t } });
  assert.throws(at(tipped(0.4)), /thicken the edge's `t`/);
  assert.doesNotThrow(at(tipped(1.7)));
  // The Verger's, once its walls are let stand: a lens's crest turns by a different angle on each
  // run, so one of its creases can come near the line, and it is held as a blade is.
  assert.throws(
    at((root) =>
      wings(root, mats, {
        ground: true,
        outline: [
          [-38, 2],
          [-12, 2],
          [-24, 21],
          [-33, 20],
        ],
        y: 0.4,
        edge: {
          outline: [
            [-33, 20],
            [-24, 21],
            [-23.6, 19.9],
            [-32.2, 18.9],
          ],
          t: 1.7,
        },
      })
    ),
    /between a join's/
  );
  // What no hull has asked a ground wing for yet.
  assert.throws(
    at((root) =>
      wings(root, mats, { ground: true, outline: WING, y: 0.65, lamp: { size: [1, 1, 1] } })
    ),
    /lamp/
  );
  // The Responsory's call gives four numbers in place of an outline.
  assert.throws(
    at((root) => wings(root, mats, { ground: true, aft: -20, fwd: -4, inner: 3, outer: 14 })),
    /an `outline` of four corners, and none was given/
  );
});

test('the numbers the doc prints are the ones the cut takes', () => {
  const doc = readFileSync(DOC, 'utf8');
  const section = doc.slice(doc.indexOf("### The Knights' cut"));
  const rows = section
    .slice(0, section.indexOf('**Who wears it.**'))
    .split('\n')
    .filter((line) => line.startsWith('| ') && line.includes('`'))
    .filter((line) => !line.includes('Name in `CUT`'));
  assert.ok(rows.length >= 10, `${rows.length} rows`);
  for (const row of rows) {
    const [, , names, printed] = row.split('|').map((cell) => cell.trim());
    const values = [...printed.matchAll(/(\d+)\/(\d+)|\d+(?:\.\d+)?/g)].map(
      ([text, over, under]) => (under ? Number(over) / Number(under) : Number(text))
    );
    let group = '';
    const held = [...names.matchAll(/`([\w.]+)`/g)].flatMap(([, name]) => {
      if (name.includes('.')) group = name.slice(0, name.indexOf('.') + 1);
      const path = name.includes('.') ? name : `${group}${name}`;
      const value = path.split('.').reduce((at, step) => at?.[step], CUT);
      assert.notEqual(value, undefined, `CUT has no ${path}`);
      return value;
    });
    assert.deepEqual(values, held, row);
  }
});
