/**
 * A Directorate hull draws each light as three small points where one square
 * pad stood (#2248; factions/directorate.mjs `pointRank`). A hull's lamps are
 * its SIG (docs/graphics-standards.md gate 3), so splitting one may not make
 * the hull louder or quieter to look at, and a searchlight that starts at a
 * lamp by name must still find it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THREE, lightAudit } from '../kit.mjs';
import { photophores, pointRank } from '../factions/directorate.mjs';

/** The pads the hulls had, as `[size, depth, strength]`: the Thurible's to the Corvette's. */
const PADS = [
  [1.4, 1.4, 1],
  [1.3, 1.3, 1],
  [1.1, 1.1, 1],
  [0.93, 0.93, 1],
  [1.1, 2.2, 1],
  [1.5, 0.9, 2.6],
  [1.6, 1.6, 2.2],
  [1.6, 1.4, 6],
];

test('three points give out the light of the pad they stand for', () => {
  for (const [size, depth, strength] of PADS) {
    const points = pointRank({ size, depth, strength });
    const pad = size * depth * strength;
    const light = 3 * points.side ** 2 * points.strength;
    assert.ok(Math.abs(light / pad - 1) < 1e-12, `${size} x ${depth} at ${strength}: ${light}`);
    // Small: each is under the pad on both sides, and no lamp is turned down.
    assert.ok(points.side < Math.min(size, depth), `a point ${points.side} m across`);
    assert.ok(points.strength >= strength);
    // A rank and not a bar: open shell between each two.
    assert.ok(points.pitch > points.side, `${points.pitch} apart, ${points.side} across`);
  }
});

test('a light keeps its name on its foremost point, and lies along the pad it replaces', () => {
  const root = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 60));
  deck.name = 'deck';
  root.add(deck);
  root.updateMatrixWorld(true);
  const lamp = new THREE.MeshStandardMaterial();
  const lay = (name, pad) => {
    photophores(root, lamp, {
      spots: [[name, 5, 4, name === 'long' ? 9 : -9]],
      points: pointRank(pad),
      rest: ['deck'],
    });
    return ['', '_mid', '_aft'].map((end) => root.getObjectByName(`${name}${end}`).position);
  };
  const square = lay('square', { size: 1.4 });
  assert.ok(square[0].x > square[1].x && square[1].x > square[2].x, 'the name is not foremost');
  assert.ok(Math.abs(square[1].x - 5) < 1e-9 && square.every((at) => Math.abs(at.z + 9) < 1e-9));
  const long = lay('long', { size: 1.1, depth: 2.2 });
  assert.ok(long.every((at) => Math.abs(at.x - 5) < 1e-9), 'a rank ran across its pad');
  assert.equal(new Set(long.map((at) => at.z.toFixed(3))).size, 3);
});

test('a rank with no shell under it is refused, not left in open water', () => {
  assert.throws(
    () =>
      photophores(new THREE.Group(), new THREE.MeshStandardMaterial(), {
        spots: [['photophore_s0', 0, 0, 1]],
        points: pointRank({ size: 1 }),
      }),
    /needs `rest`/
  );
});

test('the light audit reads a rank as one lamp, and still names a point that is covered', () => {
  // Three points of 0.12 m² each: under the audit's 0.25 one by one, over it as one light.
  const scene = (roof) => {
    const root = new THREE.Group();
    const lamp = new THREE.MeshStandardMaterial({ emissive: 0xc2465e });
    const put = (name, size, at, material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.name = name;
      mesh.position.set(...at);
      root.add(mesh);
    };
    const shell = new THREE.MeshStandardMaterial();
    put('deck', [20, 1, 20], [0, 0, 0], shell);
    ['', '_mid', '_aft'].forEach((end, k) =>
      put(`photophore_s0${end}`, [0.35, 0.1, 0.35], [2 - k, 0.55, 3], lamp)
    );
    put('photophore_s1', [0.24, 0.1, 0.24], [-6, 0.55, 3], lamp);
    if (roof) put('roof', [0.9, 0.1, 0.9], [0.1, 1.5, 3], shell);
    return root;
  };
  assert.deepEqual(lightAudit(scene(false)).hidden, ['photophore_s1'], 'a lone point is a lamp');
  assert.deepEqual(lightAudit(scene(true)).hidden, ['photophore_s0_aft', 'photophore_s1']);
});
