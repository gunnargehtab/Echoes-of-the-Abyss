/**
 * The size a hull or structure draws at (#882) — the roster's half of #876.
 *
 * Intake sizes a file by three's loose `Box3.setFromObject` over its parts as
 * delivered (.claude/skills/hull-intake/scripts/page.html): yaw a Z-long file
 * onto X, scale its X to the design length, centre it. So the conn view must
 * draw every committed roster model at that scale and about that centre. The
 * vertex extent, which is what the merge leaves to measure, is tighter
 * wherever a part is yawed or leaned, and drew the Pelagia Spore Veil 1.145×
 * the size intake reviewed.
 *
 * These are the committed files, parsed by three's own loader and built by the
 * real template code; only the GL context is missing, and nothing here needs
 * it. The design lengths are intake's own table, not the runtime's.
 *
 * Plain JS, and in `.mjs` on purpose: that table is `tools/hull-maps/models.mjs`,
 * which has no types for the package's TypeScript program to check against.
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Box3, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// A baked model's occlusion map (#1002) is an image three's loader can decode
// only in a browser; nothing here measures it, so the parse goes without it.
import { stripImages } from '../../../tools/hull-models/images.mjs';
import {
  CONSTRUCTION,
  Faction,
  StructureKind,
  structureStatsFor,
  UnitKind,
  unitAvailableTo,
} from '@echoes/shared';

import { STRUCTURES, UNITS } from '../../../tools/hull-maps/models.mjs';
import { buildTemplate, slugFor, standingY } from '../src/game/rosterModels.ts';
import { depthToWorldY } from '../src/game/perspectiveTerrain.ts';
import { MAX_HULL_SCALE } from '../src/game/readability.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);

const kinds = (e) => Object.values(e).filter((v) => typeof v === 'number');

/** Every key the runtime can ask for whose file is committed. */
const KEYS = kinds(Faction).flatMap((faction) =>
  [
    ...kinds(UnitKind).map((unit) => ({ unit, faction })),
    ...kinds(StructureKind).map((structure) => ({ structure, faction })),
  ].filter((key) => existsSync(new URL(`${slugFor(key)}.glb`, MODELS)))
);

/**
 * Every key a navy can field or build, committed or not: the units
 * `unitAvailableTo` admits and the structures whose faction lock lets it build
 * them, the rule `Match` enforces. The Bastion is not constructible but every
 * navy opens with one, so it counts. `KEYS` starts from the files that exist, so
 * on its own it cannot see a hull that was never made (#1442).
 */
const FIELDED = kinds(Faction).flatMap((faction) => [
  ...kinds(UnitKind)
    .filter((unit) => unitAvailableTo(unit, faction))
    .map((unit) => ({ unit, faction })),
  ...kinds(StructureKind)
    .filter((structure) => (structureStatsFor(structure).faction ?? faction) === faction)
    .map((structure) => ({ structure, faction })),
]);

/**
 * The fielded pairs still on the recoloured sprite, each with the issue that
 * builds its model (graphics-standards.md, gate 1). The list only shrinks: a
 * variant that lands must leave it, and a gap not listed fails.
 */
const PENDING = new Map();

/** Intake's design length for a file, by the table the bake reads. */
const LENGTH_M = new Map([...UNITS, ...STRUCTURES].map((row) => [row.model, row.lengthM]));

async function parse(file) {
  const bytes = readFileSync(new URL(file, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
}

/**
 * Where intake puts a file's vertices, as page.html canonicalises it: yaw by
 * the parts' boxes, scale their X to the design length, centre on them.
 */
function intakeDrawn(scene, lengthM) {
  const probe = scene.clone(true);
  const raw = new Box3().setFromObject(probe).getSize(new Vector3());
  if (raw.z > raw.x) probe.rotation.y = Math.PI / 2;
  const parts = new Box3().setFromObject(probe);
  const k = lengthM / parts.getSize(new Vector3()).x;
  const centre = parts.getCenter(new Vector3());
  const vertices = new Box3().setFromObject(probe, true);
  return new Box3(
    vertices.min.clone().sub(centre).multiplyScalar(k),
    vertices.max.clone().sub(centre).multiplyScalar(k)
  );
}

const close = (actual, expected, what) =>
  assert.ok(
    Math.abs(actual - expected) <= 1e-4 * Math.max(1, Math.abs(expected)),
    `${what}: ${actual} against ${expected}`
  );

describe('roster coverage', () => {
  it('has a model for every hull and structure a navy can field, or names its issue', () => {
    const missing = FIELDED.map((key) => `${slugFor(key)}.glb`)
      .filter((file) => !existsSync(new URL(file, MODELS)))
      .sort();
    assert.deepEqual(missing, [...PENDING.keys()].sort());
  });
});

describe('roster scale', () => {
  it('covers every committed hull and structure intake reviews', () => {
    const files = KEYS.map((key) => `${slugFor(key)}.glb`).sort();
    assert.deepEqual(files, [...LENGTH_M.keys()].sort());
  });

  for (const key of KEYS) {
    const file = `${slugFor(key)}.glb`;
    it(`${file} draws at the scale and centre intake reviewed`, async () => {
      const scene = await parse(file);
      const expected = intakeDrawn(scene, LENGTH_M.get(file));
      const template = buildTemplate(scene, key);
      const drawn = new Box3().setFromObject(template.root, true);
      for (const axis of ['x', 'y', 'z']) {
        close(drawn.min[axis], expected.min[axis], `${file} min ${axis}`);
        close(drawn.max[axis], expected.max[axis], `${file} max ${axis}`);
      }
      const size = drawn.getSize(new Vector3());
      close(template.lengthM, size.x, `${file} lengthM`);
      close(template.beamM, size.z, `${file} beamM`);
      close(template.heightM, size.y, `${file} heightM`);
      // A sphere about the root holds every vertex (#1928): a searchlight's
      // lamp leaves a model out of its shadow's pass by that sphere, and half
      // the extents' own diagonal fell 1.25 m short on the Sentinel turret.
      const ends = [drawn.min, drawn.max];
      const far = Math.max(
        ...ends.flatMap((x) => ends.flatMap((y) => ends.map((z) => Math.hypot(x.x, y.y, z.z))))
      );
      // To a millimetre: the vertices are single precision.
      assert.ok(far <= template.boundM + 1e-3, `${file} reaches ${far} m of ${template.boundM}`);
    });
  }
});

/**
 * Where a file's own y 0 lands under intake's canonicalisation, relative to
 * the centre it draws about: yaw is about Y and leaves it, the scale does not.
 */
function intakeGround(scene, lengthM) {
  const probe = scene.clone(true);
  const raw = new Box3().setFromObject(probe).getSize(new Vector3());
  if (raw.z > raw.x) probe.rotation.y = Math.PI / 2;
  const parts = new Box3().setFromObject(probe);
  return (-parts.getCenter(new Vector3()).y * lengthM) / parts.getSize(new Vector3()).x;
}

/**
 * docs/art-direction.md "A structure stands on its depth" (#955): the model's
 * own y 0, where it meets the seabed, at the depth it was built at, and on the
 * seabed where that is higher, at every scale the far-zoom factor draws it.
 * Hung by its box centre, #947's Refinery put its plates, head, belt and
 * hopper under any floor shallower than about 900 m. Every committed
 * structure, built by the real template code and stood by the function the
 * conn view calls.
 */
describe('structure seating', () => {
  const depthY = depthToWorldY(CONSTRUCTION.WORKING_DEPTH_M);
  const grounds = [
    ['a floor 100 m under its depth', depthToWorldY(CONSTRUCTION.WORKING_DEPTH_M + 100), depthY],
    ['a floor 50 m over its depth', depthToWorldY(CONSTRUCTION.WORKING_DEPTH_M - 50), null],
  ];
  for (const key of KEYS.filter((k) => 'structure' in k)) {
    const file = `${slugFor(key)}.glb`;
    it(`${file} stands its own y 0 on its depth, or on a higher floor`, async () => {
      const scene = await parse(file);
      const ground = intakeGround(scene, LENGTH_M.get(file));
      const template = buildTemplate(scene, key);
      for (const draw of [1, MAX_HULL_SCALE]) {
        for (const [where, groundY, expected] of grounds) {
          const y = standingY(template.groundM, draw, depthY, groundY) + ground * draw;
          close(y, expected ?? groundY, `${file} at ×${draw} over ${where}`);
        }
      }
    });
  }
});
