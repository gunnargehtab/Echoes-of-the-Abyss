/**
 * kit.mjs `proudCorner` and the plate builders that refuse on it (#2141):
 * `seat` lays a plate on the one facet under its station, so a plate that
 * runs past a fold lifts a corner off the hull, which the Harvester's, the
 * Bulwark's and the Abyssal Submersible's plates did unseen (#2119, #2141).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { add, box, cyl, proudCorner } from '../kit.mjs';
import { deckPlates } from '../factions/bathyarch.mjs';

const amber = new THREE.MeshStandardMaterial();

// A ridge along x: a four-sided drum of radius 4 laid on its side, a vertex
// up, so its crest runs along z 0 at y 4 and each facet falls 45° from it.
function ridge() {
  const root = new THREE.Group();
  root.name = 'root';
  add(root, 'ridge', cyl(4, 4, 20, 4, 0), amber, [0, 0, 0], [0, 0, Math.PI / 2]);
  root.updateMatrixWorld(true);
  return root;
}

// A slab 10 by 10 with its top at y 2: past each edge of its top the fold
// is a right angle, which a corner reads as a tie between two facets.
function slab() {
  const root = new THREE.Group();
  root.name = 'root';
  add(root, 'slab', box(10, 2, 10), amber, [0, 1, 0]);
  root.updateMatrixWorld(true);
  return root;
}

const lay = (root, on, station, size, extra = {}) =>
  deckPlates(
    root,
    { amber },
    { on, t: 0.1, plates: [['plate', 'amber', size, station]], ...extra }
  );
const refused = (on) => new RegExp(`deckPlates: plate stands a corner [\\d.]+ mm off ${on}`);

test('a plate wholly on one facet is laid', () => {
  const root = ridge();
  lay(root, 'ridge', [0, 1.5], [2, 0.5]);
  const plate = root.getObjectByName('plate');
  assert.ok(proudCorner(root, 'ridge', plate, [2, 0.1, 0.5]) <= 1e-4);
});

test('a plate across the crest is refused, naming it and the part', () => {
  for (const z of [0.3, -0.3])
    assert.throws(() => lay(ridge(), 'ridge', [0, z], [2, 1.2]), refused('ridge'));
});

test('a plate hanging off a slab edge is refused, on every side', () => {
  for (const station of [
    [4.7, 0],
    [-4.7, 0],
    [0, 4.7],
    [0, -4.7],
  ])
    assert.throws(() => lay(slab(), 'slab', station, [1, 1]), refused('slab'), `at ${station}`);
  lay(slab(), 'slab', [4.4, 0], [1, 1]);
});

test('a millimetre is a metre’s thousandth on a root scaled after its plates', () => {
  // 0.4 mm over the edge in units of a metre each, and 20 mm in units of
  // fifty metres each, about the Bastion's drawn scale.
  lay(slab(), 'slab', [4.5004, 0], [1, 1]);
  assert.throws(() => lay(slab(), 'slab', [4.5004, 0], [1, 1], { metre: 1 / 50 }), refused('slab'));
  lay(slab(), 'slab', [4.4996, 0], [1, 1], { metre: 1 / 50 });
});

test('a corner sunk into the part reads negative', () => {
  const root = slab();
  const plate = add(root, 'sunk', box(2, 0.2, 1), amber, [0, 2.05, 0]);
  assert.ok(Math.abs(proudCorner(root, 'slab', plate, [2, 0.2, 1]) + 0.05) < 1e-6);
});
