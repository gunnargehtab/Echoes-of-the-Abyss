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
import { CUT, SURFACE, bladeBody, finAndKeel, spine, wings } from '../factions/hadron.mjs';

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

/** Every hull in the repository that wears the cut, told by its body: a pressed spar is an open lathe. */
const shipped = readdirSync(MODELS)
  .filter((file) => file.endsWith('-hadron.glb'))
  .map((file) => [file, readGlb(join(MODELS, file)).parts])
  .filter(([, parts]) => parts.some((part) => part.name === 'blade_hull' && isClosed(part)));
/** What the cut draws on one: the horn, the drive and every lamp are other builders'. */
const CUT_PARTS =
  /^(blade_hull|blade_spine|spine_(inlay|table)_\d+|wing(_edge)?_[sp]|canard_[sp]|dorsal_fin|keel)$/;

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
      const twin = part.name.endsWith('_s')
        ? parts.find(({ name }) => name === part.name.replace(/_s$/, '_p'))
        : part.name.endsWith('_p')
          ? null
          : part;
      if (twin) assert.deepEqual(corners(part, 1), corners(twin, -1), `${from}: ${part.name}`);
    }
  };
  judge(hull().parts, 'the fixture');
  for (const [file, parts] of shipped)
    judge(
      parts.filter(({ name }) => CUT_PARTS.test(name)),
      file
    );
});

test('no crease stands near the angle a pale line starts at, so none comes and goes', () => {
  // The client grinds its line on a crease that turns more than `deg` (groundEdge.ts). The
  // mock-up's shoulder turned 16 to 25.1°, and its line broke four times along the back.
  assert.ok(shipped.length >= 1);
  for (const [file, parts] of shipped) {
    const { min, max } = boundsOf(parts);
    // Where a blade closes to its point its section goes, and its edges fade with it.
    const stern = min[0] + 0.2 * (max[0] - min[0]);
    for (const part of parts.filter(({ name }) => CUT_PARTS.test(name))) {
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
    for (const stone of parts.filter(({ name }) => /^spine_inlay_\d+$/.test(name))) {
      seen += 1;
      const { min, max } = boundsOf(stone);
      const [mid, side] = [(min[0] + max[0]) / 2, max[2]];
      const over = (x, z) => topAt(parts, x, z);
      // Just off each side and each point, what is seen from above is the setting.
      for (const [x, z] of [
        [mid, side + 0.2],
        [mid, -side - 0.2],
        [min[0] - 0.12, 0],
        [max[0] + 0.12, 0],
      ])
        assert.equal(over(x, z)?.part.name, 'blade_spine', `${file} ${stone.name} at ${x}, ${z}`);
      // The wall under the crown facets: the widest the stone is, over the setting beside it.
      const widest = triangles(stone)
        .flat()
        .filter(([, , z]) => z > side - 1e-3);
      const girdle = Math.max(...widest.map(([, y]) => y));
      const wall = girdle - over(mid, side + 0.05).point[1];
      assert.ok(wall < 0.25, `${file} ${stone.name} shows ${wall.toFixed(2)} m of wall`);
    }
  }
  assert.ok(seen >= 5, 'no hull is set with stones');
});

test('a wing ends inside its tip stone, from above and from below', () => {
  // The stone was cut to the wing's section at the tip, and its inner wall stands further in,
  // where a swept wing is thicker already: a corner of pale plate stood up in the violet.
  const turned = (part) => ({
    ...part,
    positions: part.positions.map((v, i) => (i % 3 === 1 ? -v : v)),
  });
  let seen = 0;
  for (const [file, parts] of shipped)
    for (const stone of parts.filter(({ name }) => /^wing_edge_[sp]$/.test(name))) {
      const wing = parts.find(({ name }) => name === stone.name.replace('_edge', ''));
      const { min, max } = boundsOf(stone);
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

test('a fin and a keel rake aft: neither edge leans toward the bow on its way out', () => {
  for (const [file, parts] of [['the fixture', hull().parts], ...shipped])
    for (const blade of parts.filter(({ name }) => name === 'dorsal_fin' || name === 'keel')) {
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
          there < here,
          `${file} ${blade.name}: its ${edge} edge runs from x ${here.toFixed(1)} to ${there.toFixed(1)}`
        );
      }
    }
});

test('nothing hangs off a hull that wears the cut', () => {
  for (const [file, parts] of shipped) {
    const met = new Map(parts.map(({ name }) => [name, new Set()]));
    for (const [a, b] of contactsOf(parts)) {
      met.get(a).add(b);
      met.get(b).add(a);
    }
    const held = new Set(['blade_hull']);
    for (const name of held) for (const next of met.get(name)) held.add(next);
    // The Clarion's emitter stands free in its horn's mouth, as the approved export had it.
    const loose = [...met.keys()].filter((name) => !held.has(name) && !/^emitter_/.test(name));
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
  // What no hull has asked a ground wing for yet.
  assert.throws(
    at((root) =>
      wings(root, mats, { ground: true, outline: WING, y: 0.65, lamp: { size: [1, 1, 1] } })
    ),
    /lamp/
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
