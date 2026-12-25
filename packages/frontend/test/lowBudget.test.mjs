/**
 * What one navy's own models ask of a frame at Low — docs/graphics-standards.md
 * gate 6, "A mixed fleet" (#2319), over the committed roster models.
 *
 * A template draws in one call a finish however many entities wear it
 * (rosterBatches.ts), so the calls follow the kinds in the water and not the
 * hulls. The gate was read on forty hulls of one kind, and a look that gave ten
 * of a navy's models one more finish each went past it, which only a roster staged
 * by hand showed: no match in the suite holds every kind, and the probe counts what
 * is there. So the share is added up here, off the files, over every kind a navy
 * can have.
 *
 * Counted work, never a stopwatch: the calls are the headless renderer's count
 * of what the real batches put in a scene (test/support/headless.ts). Plain JS
 * in .mjs, as rosterBatches.test.mjs is: it reads the GLBs off disk.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { PerspectiveCamera, Scene } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  Faction,
  LOW_GRAPHICS,
  StructureKind,
  structureStatsFor,
  UnitKind,
  unitAvailableTo,
} from '@echoes/shared';

// A baked model's occlusion map is an image three's loader can decode only in a
// browser; no call depends on it, so the parse goes without it.
import { stripImages } from '../../../tools/hull-models/images.mjs';
import { buildTemplate, instantiate, slugFor } from '../src/game/rosterModels.ts';
import { RosterBatches } from '../src/game/rosterBatches.ts';
import { HeadlessWebGLRenderer } from './support/headless.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
const GATES = readFileSync(
  new URL('../../../docs/graphics-standards.md', import.meta.url),
  'utf8'
).replace(/\s+/g, ' ');

const kinds = (e) => Object.values(e).filter((v) => typeof v === 'number');

/** The hulls a navy can have: what its yards build, and the craft its carrier flies. */
const hullsOf = (faction) =>
  kinds(UnitKind)
    .filter((unit) => unitAvailableTo(unit, faction))
    .map((unit) => ({ unit, faction }));

const structuresOf = (faction) =>
  kinds(StructureKind)
    .filter((structure) => (structureStatsFor(structure).faction ?? faction) === faction)
    .map((structure) => ({ structure, faction }));

/** The model Low draws for a key: no `high`, so every part of it stays on the canvas. */
async function template(key) {
  const bytes = readFileSync(new URL(`${slugFor(key)}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const raw = (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
  return buildTemplate(raw, key);
}

/** The calls a frame spends on `each` of every model named, all of it in view. */
async function callsOf(keys, each = 1) {
  const batches = new RosterBatches();
  for (const key of keys) {
    const built = await template(key);
    for (let i = 0; i < each; i++) batches.attach(instantiate(built));
  }
  const renderer = new HeadlessWebGLRenderer();
  const scene = new Scene();
  scene.add(batches.group);
  renderer.render(scene, new PerspectiveCamera());
  const { calls } = renderer.ledger;
  batches.dispose();
  return calls;
}

describe("a navy's share of Low's draw calls (#2319)", () => {
  for (const faction of kinds(Faction)) {
    it(`holds everything the ${Faction[faction]} navy can have inside it`, async () => {
      const [hulls, structures] = [hullsOf(faction), structuresOf(faction)];
      assert.ok(hulls.length >= 14, `${hulls.length} kinds of hull is no whole navy`);
      assert.equal(structures.length, 8, 'the eight kinds of structure the gate counts');
      const calls = await callsOf([...hulls, ...structures]);
      assert.ok(
        calls <= LOW_GRAPHICS.NAVY_CALLS,
        `${calls} calls of ${LOW_GRAPHICS.NAVY_CALLS}: a finish is a call. Use one the model wears already, or take the gate to the owner`
      );
    });
  }

  it('asks a call a finish however many hulls wear it', async () => {
    const beacon = [{ unit: UnitKind.Beacon, faction: Faction.Bathyarch }];
    assert.equal(await callsOf(beacon, 40), await callsOf(beacon));
  });

  it('is the number the gate prints, with the whole frame it is a share of', () => {
    const { FRAME_CALLS, FRAME_TRIANGLES, NAVY_CALLS } = LOW_GRAPHICS;
    const limits = `**≤ ${FRAME_CALLS} draw calls** and **≤ ${FRAME_TRIANGLES / 1000} k triangles**`;
    assert.ok(GATES.includes(limits), `gate 6 does not say ${limits}`);
    const share = `may ask ${NAVY_CALLS} of the ${FRAME_CALLS}`;
    assert.ok(GATES.includes(share), `gate 6 does not say a navy's models ${share}`);
  });
});
