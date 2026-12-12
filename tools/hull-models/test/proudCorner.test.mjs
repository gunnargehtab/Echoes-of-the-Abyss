/**
 * kit.mjs `proudCorner` and the plate builders that refuse on it (#2141):
 * `seat` lays a plate on the one facet under its station, so a plate that
 * runs past a fold lifts a corner off the hull, which the Harvester's, the
 * Bulwark's and the Abyssal Submersible's plates did unseen (#2119).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { add, box, cyl, proudCorner } from '../kit.mjs';
import { deckPlates } from '../factions/bathyarch.mjs';

// A ridge along x: a four-sided drum of radius 4 laid on its side, a vertex
// up, so its crest runs along z 0 at y 4 and each facet falls 45° from it.
function ridge() {
  const root = new THREE.Group();
  root.name = 'root';
  add(
    root,
    'ridge',
    cyl(4, 4, 20, 4, 0),
    new THREE.MeshStandardMaterial(),
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  root.updateMatrixWorld(true);
  return root;
}

const amber = new THREE.MeshStandardMaterial();

test('a plate wholly on one facet is laid', () => {
  const root = ridge();
  deckPlates(
    root,
    { amber },
    { on: 'ridge', t: 0.1, plates: [['flush', 'amber', [2, 0.5], [0, 1.5]]] }
  );
  const plate = root.getObjectByName('flush');
  assert.ok(proudCorner(root, 'ridge', plate, [2, 0.1, 0.5]) <= 1e-4);
});

test('a plate across the crest is refused, naming it and the part', () => {
  const root = ridge();
  assert.throws(
    () =>
      deckPlates(
        root,
        { amber },
        { on: 'ridge', t: 0.1, plates: [['astride', 'amber', [2, 1.2], [0, 0.3]]] }
      ),
    /deckPlates: astride stands a corner [\d.]+ mm off ridge/
  );
});

test('a corner sunk into the part reads negative', () => {
  const root = new THREE.Group();
  add(root, 'slab', box(10, 2, 10), amber, [0, 1, 0]);
  const plate = add(root, 'sunk', box(2, 0.2, 1), amber, [0, 2.05, 0]);
  assert.ok(Math.abs(proudCorner(root, 'slab', plate, [2, 0.2, 1]) + 0.05) < 1e-6);
});
