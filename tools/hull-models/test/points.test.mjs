/**
 * A Directorate hull draws each light as three small points where one square
 * pad stood (#2248; factions/directorate.mjs `pointRank`). A hull's lamps are
 * its SIG (docs/graphics-standards.md gate 3), so splitting one may not make
 * the hull louder or quieter to look at, and a searchlight that starts at a
 * lamp by name must still find it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THREE, lightAudit } from '../kit.mjs';
import { boundsOf, readGlb, topAt } from '../glb.mjs';
import {
  bodyHalfBeam,
  lappedPlates,
  lappedShell,
  limbs,
  photophores,
  plantedLimbs,
  plateEdgePhotophores,
  pointRank,
  pressureHatches,
  trebleBody,
} from '../factions/directorate.mjs';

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
    // One point, where a rank will not lie, is the same light again.
    const lone = pointRank({ size, depth, strength, count: 1 });
    assert.ok(Math.abs((lone.side ** 2 * lone.strength) / pad - 1) < 1e-12);
  }
  assert.throws(() => pointRank({ size: 1, count: 2 }), /1 point or 3/);
});

/** A flat deck to lay lights on: `lay(name, pad, spot)` answers where the three points went. */
function onDeck() {
  const root = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 60));
  deck.name = 'deck';
  root.add(deck);
  root.updateMatrixWorld(true);
  const lamp = new THREE.MeshStandardMaterial();
  return (name, pad, spot) => {
    photophores(root, lamp, { spots: [[name, ...spot]], points: pointRank(pad), rest: ['deck'] });
    return ['', '_mid', '_aft'].map((end) => root.getObjectByName(`${name}${end}`)?.position);
  };
}

test('a light keeps its name on its foremost point, and lies along the pad it replaces', () => {
  const lay = onDeck();
  const square = lay('square', { size: 1.4 }, [5, 4, -9]);
  assert.ok(square[0].x > square[1].x && square[1].x > square[2].x, 'the name is not foremost');
  assert.ok(Math.abs(square[1].x - 5) < 1e-9 && square.every((at) => Math.abs(at.z + 9) < 1e-9));
  const long = lay('long', { size: 1.1, depth: 2.2 }, [5, 4, 9]);
  assert.ok(
    long.every((at) => Math.abs(at.x - 5) < 1e-9),
    'a rank ran across its pad'
  );
  assert.equal(new Set(long.map((at) => at.z.toFixed(3))).size, 3);
});

test('a rank runs along the plate under it, so its points stand at one tilt', () => {
  const lay = onDeck();
  const shell = lappedShell({ segments: [[0, 10, 6, 20]] });
  const pad = { size: 1.4, shell };
  const pitch = pointRank(pad).pitch;
  // How far out on the plate a point lies, of the plate's own beam at its station.
  const outOn = ({ x, z }) => Math.abs(shell.over(x, z).t);
  for (const [k, side] of [1, -1].entries()) {
    const rank = lay(`flank_${k}`, pad, [4, 6, side * 8]);
    for (const end of [rank[0], rank[2]]) {
      // Run straight, the outer two lie 0.055 or more off the middle's share.
      assert.ok(Math.abs(outOn(end) - outOn(rank[1])) < 0.02, 'off its share of the beam');
      assert.ok(Math.abs(end.distanceTo(rank[1]) - pitch) < 1e-6, 'not its pitch from the middle');
    }
    assert.ok(rank[0].x > rank[1].x && rank[1].x > rank[2].x, 'the name is not foremost');
  }
  const tail = lay('tail', { ...pad, across: ['tail'] }, [0, 6, 8]);
  assert.ok(
    tail.every((at) => Math.abs(at.x) < 1e-9),
    'a light named athwart ran along'
  );
});

test('a row of lights is refused where one answers another across the keel', () => {
  const row = (port, apart) => {
    const root = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial();
    const shell = lappedShell({ segments: [[0, 10, 6, 20]] });
    lappedPlates(root, { violet: skin, black: skin, lip: skin }, shell);
    root.updateMatrixWorld(true);
    const points = pointRank({ size: 1.3, pitch: 0.85, shell });
    const starboard = { count: 1, start: 0, pitch: 0.4 };
    plateEdgePhotophores(root, skin, { starboard, port, points, apart });
  };
  assert.throws(
    () => row({ count: 1, start: 0.09, pitch: 0.4 }),
    /mirror/,
    'points pair, lights do not'
  );
  assert.throws(() => row({ count: 1, start: 0.1, pitch: 0.4, z: 0.4 }, 1.5), /a pair from above/);
  assert.doesNotThrow(() => row({ count: 1, start: 0.2, pitch: 0.4, z: 0.5 }, 1.5));
});

test('a builder that seats parts on the shell says so when it is handed none', () => {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial();
  assert.throws(() => limbs(root, skin, { xs: [0], y: 0 }), /limbs: `rim` is missing/);
  assert.throws(
    () => plantedLimbs(root, { steel: skin, black: skin, red: skin }, { limbs: [{ side: 's', x: 0 }] }),
    /plantedLimbs: `flank` is missing/
  );
  assert.throws(
    () => pressureHatches(root, { collar: skin, door: skin, rim: skin, black: skin }, { hatches: [{ side: 's', x: 0 }] }),
    /pressureHatches: `flank` is missing/
  );
  const bare = pointRank({ size: 1.3 });
  assert.throws(() => plateEdgePhotophores(root, skin, { points: bare }), /missing its shell/);
  assert.equal(root.children.length, 0, 'a refused builder left a part behind');
});

test('a shell that is not lapped is refused by what would lay lights on it or cut a berth to it', () => {
  const orbs = [[0, 10, 6, 20]];
  assert.throws(() => pointRank({ size: 1.3, shell: orbs }), /not a `lappedShell`/);
  const { lapped, ...body } = trebleBody;
  assert.ok(lapped);
  assert.throws(() => bodyHalfBeam(body, 0), /not in lapped plates/);
});

// Read at the points' middles. A corner may reach over the next part: the Corvette's
// `photophore_s2_aft` and the Succentor's `photophore_rim_s6` do, by 0.03 m² at most.
test("on every hull in the game, a light's three points stand on one part", () => {
  const models = new URL('../../../docs/concept-art/models/', import.meta.url);
  const isLit = (part) => part.finish?.emissive.some((c) => c > 0) && part.finish.strength > 0;
  const middle = (part) => {
    const { min, max } = boundsOf(part);
    return min.map((v, i) => (v + max[i]) / 2);
  };
  let ranks = 0;
  for (const file of readdirSync(models).filter((name) => name.endsWith('-directorate.glb'))) {
    const { parts } = readGlb(fileURLToPath(new URL(file, models)));
    const byName = new Map(parts.map((part) => [part.name, part]));
    const shell = parts.filter((part) => !isLit(part));
    for (const part of parts.filter((one) => isLit(one) && byName.has(`${one.name}_mid`))) {
      const under = ['', '_mid', '_aft'].map((end) => {
        const [x, , z] = middle(byName.get(`${part.name}${end}`));
        return topAt(shell, x, z)?.part.name;
      });
      assert.equal(new Set(under).size, 1, `${file}: ${part.name} lies on ${under.join(', ')}`);
      ranks++;
    }
  }
  assert.ok(ranks > 90, `read ${ranks} ranks`);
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
