/**
 * plans.mjs reads a plan the way docs/factions.md, "The bands, and how each
 * is read", says (#2025). Every plan here is drawn from shapes whose answer
 * is known on paper — an ellipse mirrors exactly, a fin on one side halves
 * what it adds, three discs on a stem pinch to the stem — so a measure that
 * drifts from the law's sentence fails here before it misreads the roster.
 * The keel is set apart from the map's middle wherever it can be, because a
 * reading taken about the middle is the trap the law names.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readGlb } from '../glb.mjs';
import { UNITS } from '../../hull-maps/models.mjs';
import {
  LAW,
  accentsOf,
  bakeBox,
  bodyOf,
  canonical,
  evenPlan,
  fill,
  flankLimbs,
  footprint,
  glbJson,
  judge,
  keelOf,
  lappedParts,
  limbs,
  mirror,
  overlap,
  reach,
  waists,
} from '../plans.mjs';

/**
 * A plan drawn from `solid(x, z)` in metres — x along the hull, bow +x, z to
 * starboard — over `[x0, x1] × [z0, z1]` at `ppm`, sampled at pixel centres.
 * The map's top edge is `z0`, so the keel is `−z0 · ppm` rows down, as the
 * bake puts it.
 */
function draw(solid, { x0, x1, z0, z1, ppm = 4 }) {
  const w = Math.round((x1 - x0) * ppm);
  const h = Math.round((z1 - z0) * ppm);
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      m[y * w + x] = solid(x0 + (x + 0.5) / ppm, z0 + (y + 0.5) / ppm) ? 1 : 0;
  return { w, h, m, keel: -z0 * ppm, ppm };
}

const ellipse = (cx, cz, a, b) => (x, z) => ((x - cx) / a) ** 2 + ((z - cz) / b) ** 2 <= 1;
const box = (xa, xb, za, zb) => (x, z) => x >= xa && x <= xb && z >= za && z <= zb;
const any =
  (...fs) =>
  (x, z) =>
    fs.some((f) => f(x, z));

test('an ellipse on its keel mirrors at 1 and fills π/4 of its box', () => {
  const plan = draw(ellipse(0, 0, 30, 8), { x0: -30, x1: 30, z0: -8, z1: 8 });
  assert.ok(mirror(plan) > 0.995, `mirror ${mirror(plan)}`);
  assert.ok(Math.abs(fill(plan) - Math.PI / 4) < 0.01, `fill ${fill(plan)}`);
});

test('a fin on one side reads about the keel, not about the map’s middle', () => {
  // A 60 × 10 m body on the keel, and a 10 × 10 m fin off its starboard flank
  // alone: the map runs from z −5 to 15, so its middle is 5 m off the keel.
  const body = box(-30, 30, -5, 5);
  const fin = box(-5, 5, 5, 15);
  const plan = draw(any(body, fin), { x0: -30, x1: 30, z0: -5, z1: 15 });
  // Shared is the body, 600 m²; either is the body and the fin both ways, 800.
  assert.ok(Math.abs(mirror(plan) - 600 / 800) < 0.01, `mirror ${mirror(plan)}`);
  // About the map's middle the same plan reads otherwise, which is the trap.
  const middle = { ...plan, keel: plan.h / 2 };
  assert.ok(Math.abs(mirror(middle) - mirror(plan)) > 0.1);
});

test('the keel row comes from the box the bake centres, corners and all', () => {
  // One triangle under a node turned 45° about Y: its vertices reach z ±0.71,
  // but three's non-precise box turns the accessor's corners and reaches
  // z 1.41, and the bake centres on that.
  const r = Math.SQRT1_2;
  const json = {
    scene: 0,
    scenes: [{ nodes: [0, 1] }],
    nodes: [
      { mesh: 0, rotation: [0, Math.sin(Math.PI / 8), 0, Math.cos(Math.PI / 8)] },
      { mesh: 1, translation: [0, 0, 0] },
    ],
    meshes: [
      { primitives: [{ attributes: { POSITION: 0 } }] },
      { primitives: [{ attributes: { POSITION: 1 } }] },
    ],
    accessors: [
      { min: [-1, 0, 0], max: [1, 0, 1] },
      { min: [-10, 0, -0.5], max: [10, 1, 0.5] },
    ],
  };
  const b = bakeBox(json);
  assert.ok(Math.abs(b.max[2] - 2 * r) < 1e-9, `max z ${b.max[2]}`);
  assert.ok(Math.abs(b.min[2] + r) < 1e-9, `min z ${b.min[2]}`);
  // At 40 m the 20 m box doubles: the map is 160 px by ceil(2.12·2·4) = 17,
  // and z 0 sits 0.71 of 2.12 down it.
  const k = keelOf(b, 40);
  assert.equal(k.width, 160);
  assert.equal(k.height, Math.ceil((2 * r + r) * 2 * 4));
  assert.ok(Math.abs(k.fraction - r / (3 * r)) < 1e-9);
  // A model wider than long is yawed by the bake and has no keel on its map.
  assert.throws(() => keelOf({ min: [-1, 0, -5], max: [1, 0, 5] }, 10));
});

test('a stem with buds pinches deep, and the Commune reads it as a stem', () => {
  // Three 24 m discs on a 9.6 m stem, 120 m long: each pinch is 60 % of a bud.
  const buds = [-36, 0, 36].map((cx) => ellipse(cx, 0, 12, 12));
  const plan = draw(any(...buds, box(-60, 60, -4.8, 4.8)), { x0: -60, x1: 60, z0: -13, z1: 12 });
  const found = waists(plan);
  assert.equal(found.length, 2);
  for (const n of found) assert.ok(Math.abs(n.share - 0.6) < 0.03, `share ${n.share}`);
  const r = {
    slug: 'stem',
    lengthM: 120,
    mirror: 1,
    fill: 0.5,
    waists: found,
    accents: ['a leaf'],
  };
  assert.deepEqual(judge({ ...r, reach: 0, limbs: { port: [], starboard: [] } }, 'pelagia'), []);
});

test('a segmented body notches shallow, and the Directorate counts its joins', () => {
  // Five overlapping 30 × 20 m plates 16 m apart, 94 m long: each join is
  // 1 − √(1 − (8/15)²), 15 %, narrower than the plates either side, and all
  // four fall inside the middle 70 %.
  const plates = [-32, -16, 0, 16, 32].map((cx) => ellipse(cx, 0, 15, 10));
  const plan = draw(any(...plates), { x0: -47, x1: 47, z0: -11, z1: 10 });
  const found = waists(plan);
  assert.equal(found.length, 4, JSON.stringify(found));
  for (const n of found) {
    assert.ok(Math.abs(n.share - 0.154) < 0.03, `share ${n.share}`);
    assert.ok(n.share >= LAW.segment[0] && n.share <= LAW.segment[1]);
  }
  const r = { slug: 'plates', lengthM: 94, mirror: 1, fill: 0.7, waists: found, accents: ['claw'] };
  const out = judge(
    { ...r, reach: 0.12, limbs: { port: [5, 5, 5], starboard: [5, 5, 5] } },
    'directorate'
  );
  assert.deepEqual(out, []);
  // The same plates read as a Commune body break its one-smooth-body rule.
  assert.match(
    judge({ ...r, reach: 0, limbs: { port: [], starboard: [] } }, 'pelagia').join(),
    /< 40 %/
  );
});

test('waists are read the same at any resolution: the strip is a share of the length', () => {
  const plates = [-32, -16, 0, 16, 32].map((cx) => ellipse(cx, 0, 15, 10));
  const at = (ppm) => waists(draw(any(...plates), { x0: -47, x1: 47, z0: -11, z1: 10, ppm }));
  const coarse = at(2);
  const fine = at(8);
  assert.equal(coarse.length, fine.length);
  coarse.forEach((n, i) => assert.ok(Math.abs(n.share - fine[i].share) < 0.03));
});

test('the strip has a floor: a disc under a pixel in radius strips nothing (#2082)', () => {
  // A 4 m beam and a rostrum one pixel wide, 2 m out on the keel. At 4 px a
  // metre the disc is 0.96 px in radius on 16 m and 1.02 px on 17 m.
  const tipIsBody = (lengthM) => {
    const plan = draw(any(box(0, lengthM - 2, -2, 2), box(lengthM - 2, lengthM, 0, 0.2)), {
      x0: 0,
      x1: lengthM,
      z0: -2.5,
      z1: 2.5,
    });
    return bodyOf(plan)[plan.keel * plan.w + plan.w - 1];
  };
  assert.equal(tipIsBody(16), 1);
  assert.equal(tipIsBody(17), 0);
});

test('a fork reaches ahead of the head with water on the keel; splayed legs do not', () => {
  // A 60 m body and two 1.5 m claws 4 m off the keel, 12 m ahead of its bow:
  // the plan is 72 m long and forked over 12 of them, 17 %.
  const body = ellipse(0, 0, 30, 10);
  const claws = any(box(25, 42, -5.5, -4), box(25, 42, 4, 5.5));
  const forkPlan = draw(any(body, claws), { x0: -30, x1: 42, z0: -11, z1: 11 });
  assert.ok(Math.abs(reach(forkPlan) - 12 / 72) < 0.02, `reach ${reach(forkPlan)}`);
  // A rostrum between them, thinner than the strip, keeps the fork.
  const rostrum = box(25, 38, -0.4, 0.4);
  const withRostrum = draw(any(body, claws, rostrum), { x0: -30, x1: 42, z0: -11, z1: 11 });
  assert.ok(reach(withRostrum) > 0.15, `reach ${reach(withRostrum)}`);
  // Legs off both flanks of a head on the keel are not a fork.
  const head = box(20, 42, -3, 3);
  const legs = any(box(36, 37, -9, -3), box(36, 37, 3, 9));
  const legPlan = draw(any(body, head, legs), { x0: -30, x1: 42, z0: -11, z1: 11 });
  assert.equal(reach(legPlan), 0);
});

test('limbs are the thin parts down each flank, by how far each stands clear', () => {
  // A 100 × 16 m body; three 1 m legs to port standing 6 m clear, and to
  // starboard two of 6 m and one of 2 m.
  const body = box(-50, 50, -8, 8);
  const legs = [-30, 0, 30].map((x) => box(x, x + 1, -14, -8));
  const right = [box(-30, -29, 8, 14), box(0, 1, 8, 14), box(30, 31, 8, 10)];
  const plan = draw(any(body, ...legs, ...right), { x0: -50, x1: 50, z0: -15, z1: 15 });
  const found = limbs(plan, bodyOf(plan));
  const clear = (side) => found[side].filter((m) => m >= LAW.limbM);
  assert.equal(clear('port').length, 3);
  assert.equal(clear('starboard').length, 2);
  for (const m of clear('port')) assert.ok(Math.abs(m - 6) < 0.5, `reach ${m}`);
  const r = { slug: 'legs', lengthM: 100, mirror: 0.9, fill: 0.5, accents: ['claw'], reach: 0.2 };
  assert.match(
    judge({ ...r, waists: [], limbs: found }, 'directorate').join(),
    /2 starboard limbs < 3/
  );
});

test('a drawn corner of a lapped shell is no limb, and a limb stands clear of it (#2268)', () => {
  // A 100 × 16 m body whose plate draws a corner 5 m out on each flank, 1.5 m thick, and a
  // limb 6 m out: one pair abreast of the corners, 1 m past them, and one in open water.
  const body = box(-50, 50, -8, 8);
  const corners = [box(-1, 0.5, -13, -8), box(-1, 0.5, 8, 13)];
  const legs = [2, 30].flatMap((x) => [box(x, x + 1, -14, -8), box(x, x + 1, 8, 14)]);
  const frame = { x0: -50, x1: 50, z0: -15, z1: 15 };
  const plan = draw(any(body, ...corners, ...legs), frame);
  const count = (found) =>
    ['port', 'starboard'].map((s) => found[s].filter((m) => m >= LAW.limbM).length);
  assert.deepEqual(count(limbs(plan, bodyOf(plan))), [3, 3], 'the corners read as limbs');
  const shell = draw(any(body, ...corners), frame).m;
  const found = limbs(plan, bodyOf(plan), shell);
  assert.deepEqual(
    count(found),
    [1, 1],
    'a corner is still a limb, or a limb is measured from the keel'
  );
  assert.equal(found.port.length, 2, 'the limb abreast of a corner is gone, not near');
});

/** Every shipped hull in lapped plates, with the plan of any of its parts drawn on the map its whole box bakes to. */
function* lappedHulls() {
  const models = new URL('../../../docs/concept-art/models/', import.meta.url);
  for (const file of readdirSync(models).filter((name) => name.endsWith('-directorate.glb'))) {
    const path = fileURLToPath(new URL(file, models));
    const { parts } = readGlb(path);
    const shell = lappedParts(parts);
    if (!shell.length) continue;
    const { lengthM } = UNITS.find(({ model }) => model === file);
    const hull = bakeBox(glbJson(path));
    const { width: w, height: h, fraction } = keelOf(hull, lengthM);
    const blank = { w, h, keel: fraction * h, ppm: w / lengthM };
    const planned = (which) => ({ ...blank, m: footprint(which, hull, lengthM)(blank) });
    yield { file, parts, shell, lengthM, planned, shellPlan: planned(shell).m };
  }
}

test('the waists the law counts on a hull in lapped plates are its plates’ own (#2269)', () => {
  // A limb's root beside a lip makes a dip of its own, and the Light Scout's fourth waist was one.
  const own = ({ parts, shell, planned }) => waists(planned(parts), bodyOf(planned(shell)));
  let read = 0;
  for (const hull of lappedHulls()) {
    const counted = own(hull).filter(({ share }) => share >= 0.1 && share <= 0.35).length;
    const need = hull.lengthM > LAW.longM ? 3 : 2;
    assert.ok(counted >= need, `${hull.file}: ${counted} of the ${need} waists are its plates'`);
    // Its plates run into one tube, with every limb where it was, the hull has none.
    const tube = hull.shell.filter(({ name }) => /^tergite_(shade_)?0$/.test(name));
    assert.equal(
      own({ ...hull, shell: tube }).length,
      0,
      `${hull.file}: one plate alone reads a waist`
    );
    read++;
  }
  assert.ok(read > 0, 'no hull in lapped plates');
});

test('with every limb taken off a shipped hull in lapped plates, none is counted (#2268)', () => {
  // What reaches off a flank and is not named a limb: the Precentor's boom, with the comb and the
  // tips on it, the Dredge's claw to port and its boom to starboard, and the Harvester's skirts and oars.
  const LIMB = /^(limb_|array_boom|hydrophone_|boom_tip_|claw_|dredge_(boom|tooth)|skirt_|oar_)/;
  let read = 0;
  for (const { file, parts, shell, lengthM, planned, shellPlan } of lappedHulls()) {
    const seen = (which) => {
      const plan = planned(which);
      const found = limbs(plan, bodyOf(plan), shellPlan);
      return Math.min(
        ...['port', 'starboard'].map((s) => found[s].filter((m) => m >= LAW.limbM).length)
      );
    };
    if (lengthM > LAW.longM) assert.ok(seen(parts) >= LAW.limbs, `${file} reads ${seen(parts)}`);
    assert.equal(
      seen(parts.filter(({ name }) => !LIMB.test(name))),
      0,
      `${file} without its limbs`
    );
    read++;
  }
  assert.ok(read > 0, 'no hull in lapped plates');
});

test('a thin part on the keel is neither flank’s limb (#2098)', () => {
  // Two 45 × 16 m blocks on the keel and a 0.5 m bar between them across a
  // 10 m slot: the strip takes the bar, whose middle stands 5 m clear of
  // both. Its centre falls on the keel itself, which once read it to
  // starboard, as the Knights' Corvette read its blade's point.
  const blocks = [box(-50, -5, -8, 8), box(5, 50, -8, 8)];
  const bar = box(-5, 5, -0.25, 0.25);
  const legs = [box(-20, -19, -14, -8), box(-20, -19, 8, 14)];
  const plan = draw(any(...blocks, bar, ...legs), { x0: -50, x1: 50, z0: -15, z1: 15 });
  const found = limbs(plan, bodyOf(plan));
  const clear = (side) => found[side].filter((m) => m >= LAW.limbM).length;
  assert.deepEqual([clear('port'), clear('starboard')], [1, 1]);
});

test('a mirrored plan reads equal limbs though its bake differs by an edge pixel (#2098)', () => {
  // A 100 × 16 m body and one 1 m leg a flank, each tip row 4 m clear. The
  // bake's phase leaves the port tip at 120 alpha and the starboard tip at
  // 140, so the map as cut reads 3.75 m to port and 4 m to starboard.
  const body = box(-50, 50, -8, 8);
  const legs = [box(-0.5, 0.5, -12.125, -8), box(-0.5, 0.5, 8, 12.125)];
  const plan = draw(any(body, ...legs), { x0: -50, x1: 50, z0: -15, z1: 15 });
  plan.a = Uint8Array.from(plan.m, (v) => v * 255);
  const rows = [];
  for (let i = 0; i < plan.m.length; i++) if (plan.m[i]) rows.push(Math.floor(i / plan.w));
  const [top, bottom] = [Math.min(...rows), Math.max(...rows)];
  for (let x = 0; x < plan.w; x++) {
    if (plan.m[top * plan.w + x]) [plan.a[top * plan.w + x], plan.m[top * plan.w + x]] = [120, 0];
    if (plan.m[bottom * plan.w + x]) plan.a[bottom * plan.w + x] = 140;
  }
  const count = (found) =>
    ['port', 'starboard'].map((s) => found[s].filter((m) => m >= LAW.limbM).length);
  assert.deepEqual(count(limbs(plan, bodyOf(plan))), [0, 1], 'the uneven map, as cut');
  assert.ok(evenPlan(plan), 'a seam a pixel thick is the bake’s, not the model’s');
  assert.deepEqual(count(flankLimbs(plan)), [1, 1]);

  // The control: a leg to starboard alone is the model's, and stays one.
  const oneSided = draw(any(body, legs[1]), { x0: -50, x1: 50, z0: -15, z1: 15 });
  assert.equal(evenPlan(oneSided), null);
  assert.deepEqual(count(flankLimbs(oneSided)), [0, 1]);

  // A keel between rows is moved onto a row's edge, and the plan read even.
  const off = draw(any(body, ...legs), { x0: -50, x1: 50, z0: -15.1, z1: 15.2 });
  const even = evenPlan(off);
  assert.ok(even && Number.isInteger(2 * even.keel), `keel ${even?.keel}`);
  for (let y = 0; y < even.h; y++)
    for (let x = 0; x < even.w; x++)
      assert.equal(even.m[y * even.w + x], even.m[(2 * even.keel - 1 - y) * even.w + x]);
  assert.deepEqual(count(flankLimbs(off)), [1, 1]);
});

test('overlap scales two plans to one length and takes the better orientation', () => {
  const body = box(-30, 30, -5, 5);
  const fin = (sign) => (sign > 0 ? box(-5, 5, 5, 15) : box(-5, 5, -15, -5));
  const frame = { x0: -30, x1: 30, z0: -15, z1: 15 };
  const starboard = canonical(draw(any(body, fin(1)), frame));
  const port = canonical(draw(any(body, fin(-1)), frame));
  // The same plan with its fin on the other side is the same plan.
  assert.ok(overlap(starboard, port) > 0.98);
  // Drawn at half the size, the same shape is the same plan.
  const half = (x, z) => any(body, fin(1))(2 * x, 2 * z);
  const small = canonical(draw(half, { x0: -15, x1: 15, z0: -7.5, z1: 7.5 }));
  assert.ok(overlap(starboard, small) > 0.97);
  // Without the fin, shared is the body and either is the body and the fin.
  const bare = canonical(draw(body, frame));
  assert.ok(Math.abs(overlap(starboard, bare) - 600 / 700) < 0.02);
});

test('an accent is a line of the script header that starts Accent:', () => {
  const header = `/**\n * The Corvette.\n *\n * Accent: the crusher claw, to starboard.\n * Accent: an unpaired photophore\n */\nconst x = 1; // Accent: not in the header\n`;
  assert.deepEqual(accentsOf(header), [
    'the crusher claw, to starboard.',
    'an unpaired photophore',
  ]);
  assert.deepEqual(accentsOf('/**\n * The Reed, its accent a leaf.\n */'), []);
  const r = {
    slug: 'x',
    lengthM: 60,
    mirror: 1,
    fill: 0.7,
    waists: [],
    reach: 0,
    limbs: { port: [], starboard: [] },
  };
  assert.deepEqual(judge({ ...r, accents: [] }, 'bathyarch'), []);
  assert.deepEqual(judge({ ...r, accents: ['crane'] }, 'hadron'), ['names an accent']);
  assert.deepEqual(judge({ ...r, accents: [] }, 'pelagia'), ['no accent named']);
});

test('the Reed and the Rootstock are exempt from the mirror band by name', () => {
  const r = { lengthM: 70, mirror: 0.3, fill: 0.5, waists: [], reach: 0, accents: ['a leaf'] };
  const limbsNone = { port: [], starboard: [] };
  assert.deepEqual(judge({ ...r, slug: 'reed', limbs: limbsNone }, 'pelagia'), []);
  assert.deepEqual(judge({ ...r, slug: 'rootstock', limbs: limbsNone }, 'pelagia'), []);
  assert.match(judge({ ...r, slug: 'glider', limbs: limbsNone }, 'pelagia').join(), /mirror/);
});
