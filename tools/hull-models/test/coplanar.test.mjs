/**
 * coplanar.mjs reads where two finishes lie in one plane, and only there: two
 * faces that look at each other are a seat, two of one finish draw one pixel,
 * and a strip half off its plate shares half of itself (#2251). And the
 * Knights' hulls, whose edge strips were the fault, share nothing since #2255,
 * and the Consortium's models nothing the camera can see since #2296, nor the
 * Commune's since its Refinery's maw and its Sower's stem light stood proud.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { MODELS, sharedFaces } from '../coplanar.mjs';
import { rebate } from '../factions/hadron.mjs';
import { readGlb, sceneParts } from '../glb.mjs';

const finish = (name) => Object.assign(new THREE.MeshStandardMaterial(), { name });
const [ALLOY, CRYSTAL] = [finish('alloy'), finish('crystal')];

/** Boxes by name, size, place and finish, as sceneParts reads them. */
function scene(boxes) {
  const root = new THREE.Group();
  for (const { name, size, at, mat, flip = false } of boxes) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
    mesh.name = name;
    mesh.position.set(...at);
    if (flip) mesh.scale.z = -1;
    root.add(mesh);
  }
  return sceneParts(root).parts;
}
/** A strip 2 m wide let into a 10 by 4 m plate, its rim in the plate's own at z 2. */
const strip = (over = {}) => ({
  name: 'strip',
  size: [4, 1, 2],
  at: [0, 0, 1],
  mat: CRYSTAL,
  ...over,
});
const plate = { name: 'plate', size: [10, 0.6, 4], at: [0, 0, 0], mat: ALLOY };

test('a strip in its plate shares the rim the two have in common, by the metre', () => {
  // Rims at z 2: the strip's is 4 by 1, the plate's 10 by 0.6. They share 4 by 0.6.
  const [pair, ...rest] = sharedFaces(scene([plate, strip()]));
  assert.deepEqual(rest, []);
  assert.deepEqual([pair.a, pair.b].sort(), ['plate', 'strip']);
  assert.ok(Math.abs(pair.m2 - 2.4) < 1e-6, `${pair.m2}`);
  // Half off the plate's end, it shares half.
  const [half] = sharedFaces(scene([plate, strip({ at: [5, 0, 1] })]));
  assert.ok(Math.abs(half.m2 - 1.2) < 1e-6, `${half.m2}`);
  // A mirrored part is read by the way it faces and not by its winding.
  const [port] = sharedFaces(scene([plate, strip({ flip: true })]));
  assert.ok(Math.abs(port.m2 - 2.4) < 1e-6, `${port.m2}`);
});

test('no fault is read where none shows', () => {
  const none = (boxes, why) => assert.deepEqual(sharedFaces(scene(boxes)), [], why);
  none([plate, strip({ mat: ALLOY })], 'one finish draws one pixel');
  none([plate, strip({ at: [0, 0, 1.05] })], 'a strip that stands 5 cm proud');
  none([plate, strip({ at: [0, 0, 0.95] })], 'a strip that stands 5 cm in');
  // On the plate's top, looking up at nothing and down at the plate.
  none([plate, strip({ at: [0, 0.8, 0] })], 'a foot on its plate');
});

test('a rebate steps the plate in under its strip and nowhere else', () => {
  const outline = [
    [0, 0],
    [10, 0],
    [10, 4],
    [0, 4],
  ];
  // Along the middle of the far side: the rim steps in 5 cm, and out again.
  const cut = rebate(outline, [
    [3, 4],
    [7, 4],
    [7, 3],
    [3, 3],
  ]);
  const round = ([x, z]) => [+x.toFixed(6), +z.toFixed(6)];
  assert.deepEqual(cut.map(round), [
    [0, 0],
    [10, 0],
    [10, 4],
    [7, 4],
    [7, 3.95],
    [3, 3.95],
    [3, 4],
    [0, 4],
  ]);
  // Along the whole of it, the strip's own ends lie on the plate's two ends too.
  const whole = rebate(outline, [
    [0, 4],
    [10, 4],
    [10, 3],
    [0, 3],
  ]);
  assert.deepEqual(whole.map(round), [
    [0, 0],
    [10, 0],
    [10, 3],
    [9.95, 3],
    [9.95, 3.95],
    [0.05, 3.95],
    [0.05, 3],
    [0, 3],
  ]);
  // Wound the other way it steps in still, and a strip on no side is a mistake in the script.
  assert.ok(
    rebate([...outline].reverse(), [
      [0, 4],
      [10, 4],
      [5, 3],
    ]).every(([, z]) => z <= 3.95 + 1e-9)
  );
  assert.throws(
    () =>
      rebate(outline, [
        [2, 1],
        [8, 1],
        [5, 2],
      ]),
    /lies on no side/
  );
});

const STRUCTURES =
  /^(bastion|bio-reactor|foundry|refinery|sentinel-turret|slipway|sounding-spire|vent-tap)-/;

test("no Knights hull has two finishes in one plane, and one lamp's foot aside", () => {
  const hulls = readdirSync(MODELS).filter((f) => f.endsWith('-hadron.glb') && !STRUCTURES.test(f));
  assert.equal(hulls.length, 20);
  const shared = hulls.flatMap((file) =>
    sharedFaces(readGlb(join(MODELS, file)).parts).map(({ a, b, m2 }) => ({ file, a, b, m2 }))
  );
  // The Submersible's core seam crosses the end of its ridge: a palm's breadth, as it was before.
  assert.deepEqual(
    shared.map(({ file, a, b }) => `${file} ${a} ${b}`),
    ['abyssal-submersible-hadron.glb core_seam core_ridge']
  );
  assert.ok(shared[0].m2 < 0.01, `${shared[0].m2}`);
});

test('no Knights yard shows two finishes in one plane (#2258)', () => {
  // What two of them share is under a plinth's foot, on the seabed, or inside the crusher.
  const files = readdirSync(MODELS).filter((f) => f.endsWith('-hadron.glb') && STRUCTURES.test(f));
  assert.equal(files.length, 8);
  const seen = files.flatMap((file) =>
    sharedFaces(readGlb(join(MODELS, file)).parts)
      .filter((pair) => pair.seen > 0)
      .map((pair) => `${file} ${pair.a} ${pair.b} ${pair.seen.toFixed(2)} m²`)
  );
  assert.deepEqual(seen, []);
});

test('a shared plane is in sight only from over the model, and only where nothing covers it', () => {
  const slab = { name: 'slab', size: [10, 1, 10], at: [0, 0, 0], mat: ALLOY };
  const [over, below] = [0.25, -0.25].map((y) =>
    strip({ name: y > 0 ? 'over' : 'below', size: [4, 0.5, 4], at: [0, y, 0] })
  );
  const read = (...boxes) =>
    sharedFaces(scene(boxes))
      .map(({ b, m2, seen }) => [b, Math.round(m2), Math.round(seen)])
      .sort();
  // An underside is a seat on the seabed or a keel over it, and no camera is down there.
  assert.deepEqual(read(slab, over, below), [
    ['below', 16, 0],
    ['over', 16, 16],
  ]);
  const awning = { name: 'awning', size: [60, 0.05, 60], at: [0, 0.6, 0], mat: ALLOY };
  assert.deepEqual(read(slab, over, awning), [['over', 16, 0]]);
});

test('no Consortium model shows two finishes in one plane (#2251)', () => {
  const files = readdirSync(MODELS).filter((f) => f.endsWith('-bathyarch.glb'));
  assert.equal(files.length, 28);
  const seen = files.flatMap((file) =>
    sharedFaces(readGlb(join(MODELS, file)).parts)
      // A palm's breadth is what two bolts make.
      .filter((pair) => pair.seen > 0.01)
      .map((pair) => `${file} ${pair.a} ${pair.b} ${pair.seen.toFixed(2)} m²`)
  );
  assert.deepEqual(seen, []);
});

test('no Commune model shows two finishes in one plane (#2251)', () => {
  // The Refinery's maw ended in its roof's end and the Sower's stem light was its keel's width.
  const files = readdirSync(MODELS).filter((f) => f.endsWith('-pelagia.glb'));
  assert.equal(files.length, 28);
  const seen = files.flatMap((file) =>
    sharedFaces(readGlb(join(MODELS, file)).parts)
      .filter((pair) => pair.seen > 0)
      .map((pair) => `${file} ${pair.a} ${pair.b} ${pair.seen.toFixed(2)} m²`)
  );
  assert.deepEqual(seen, []);
});
