/**
 * How tall a structure stands, as the sim reads it on volumetric ground
 * (docs/free-water-slice.md §9, "Structures with a height"; #1754).
 *
 * A structure there blocks hulls from the depth it stands on up to its top,
 * and `structureStatsFor(kind).heightM` is that top: the tallest of its navies'
 * committed models, at canonical scale, rounded up to the metre. The sim has no
 * model to measure, so the number lives in shared; this is what keeps it the
 * model's. A remodel that grows a structure past its number fails here.
 *
 * The top is measured the way the conn view stands the model (`standingY`):
 * the file's own y 0 sits on the depth, so the height is `groundM` plus the
 * drawn box's top. Draw scale 1, the canonical size, not a zoom's readability
 * scale. Plain `.mjs` for the reason rosterScale.test.mjs gives.
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Box3, Mesh, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { stripImages } from '../../../tools/hull-models/images.mjs';
import { Faction, StructureKind, structureStatsFor } from '@echoes/shared';
import { buildTemplate, slugFor } from '../src/game/rosterModels.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
const kinds = (e) => Object.values(e).filter((v) => typeof v === 'number');

async function parse(file) {
  const bytes = readFileSync(new URL(file, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
}

/** Metres from where the model stands to its top, at canonical scale. */
async function standingHeightM(key) {
  const template = buildTemplate(await parse(`${slugFor(key)}.glb`), key);
  return template.groundM + new Box3().setFromObject(template.root, true).max.y;
}

describe('structure heights', () => {
  for (const structure of kinds(StructureKind)) {
    const name = StructureKind[structure];
    it(`${name}'s heightM is its tallest model's top, to the metre`, async () => {
      const tops = [];
      for (const faction of kinds(Faction)) {
        const key = { structure, faction };
        if (existsSync(new URL(`${slugFor(key)}.glb`, MODELS)))
          tops.push(await standingHeightM(key));
      }
      assert.ok(tops.length > 0, `${name} has no committed model to measure`);
      const tallest = Math.max(...tops);
      assert.equal(
        structureStatsFor(structure).heightM,
        Math.ceil(tallest),
        `${name}: tallest model stands ${tallest.toFixed(2)} m`
      );
    });
  }
});

describe('a structure reaches the ground it stands on (#2356)', () => {
  // `standingY` puts a model's own y 0 at its working depth, or on the seabed
  // where that is higher, and never its lowest vertex, so that an anchor can
  // sink. A model drawn clear of its y 0 hangs over such a seabed by that
  // much, and no other test holds it (`contacts.mjs` prints it, advisory):
  // the Directorate's turret stood 3.06 m up, a gap its export drew. A
  // millimetre is the float rounding of a part seated on y 0 exactly.
  const CLEAR_M = 0.001;
  for (const structure of kinds(StructureKind)) {
    const name = StructureKind[structure];
    it(`${name} touches its y 0 in every navy's model`, async () => {
      for (const faction of kinds(Faction)) {
        const key = { structure, faction };
        const slug = slugFor(key);
        if (!existsSync(new URL(`${slug}.glb`, MODELS))) continue;
        const template = buildTemplate(await parse(`${slug}.glb`), key);
        const lowest = template.groundM + new Box3().setFromObject(template.root, true).min.y;
        assert.ok(lowest <= CLEAR_M, `${slug}: lowest point ${lowest.toFixed(2)} m over its y 0`);
      }
    });
  }
});

describe('a structure lights its approach (#1929)', () => {
  it('seats each navy’s five yard lights on drawn emissive metal; Low has none', async () => {
    for (const structure of [
      StructureKind.Bastion,
      StructureKind.Foundry,
      StructureKind.Refinery,
      StructureKind.Slipway,
      StructureKind.VentTap,
    ]) {
      for (const faction of kinds(Faction)) {
        const key = { structure, faction };
        const slug = slugFor(key);
        const raw = await parse(`${slug}.glb`);
        assert.equal(buildTemplate(raw, key).structureLamp, null, `${slug} at Low`);
        const high = buildTemplate(raw, key, 'standard', undefined, true);
        assert.ok(high.structureLamp, `a fixture on ${slug}`);
        const at = high.root.localToWorld(high.structureLamp.clone());
        assert.ok(at.y + high.groundM > 0, `${slug}: underground on flat ground`);
        const outward = at.clone().setY(0).normalize();
        const ray = new Raycaster(at.clone().addScaledVector(outward, 1), outward.negate());
        high.root.updateMatrixWorld(true);
        const lamps = [];
        high.root.traverse((part) => {
          if (
            part instanceof Mesh &&
            high.emissives.some((lamp) => lamp.material === part.material)
          )
            lamps.push(part);
        });
        const hit = ray.intersectObjects(lamps, false)[0];
        assert.ok(hit && hit.point.distanceTo(at) < 0.001, `${slug}: beam must leave a drawn lamp`);
      }
    }
    const key = { structure: StructureKind.BioReactor, faction: Faction.Bathyarch };
    const reactor = buildTemplate(
      await parse(`${slugFor(key)}.glb`),
      key,
      'standard',
      undefined,
      true
    );
    assert.ok(
      reactor.emissives.length > 0 && reactor.structureLamp === null,
      'a crown is not a flood'
    );
  });
});
