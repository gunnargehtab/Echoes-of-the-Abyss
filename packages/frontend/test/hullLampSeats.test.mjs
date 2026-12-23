/**
 * The lamp each searchlight starts at (#2177; docs/art-direction.md, "A beam
 * starts at a drawn lamp").
 *
 * A beam starts at a lit part of its hull's own model, named a navy's class
 * at a time in docs/asset-prompts-3d.md, "The lamp each beam starts at". The
 * owner asked for that list first, so the table is read here and
 * `HULL_LAMP_PARTS` is held to it, a cell a beam. Then every name is held to
 * the committed file: parsed by three's own loader and built by the real
 * template code, as test/rosterScale.test.mjs builds them, so a hull that is
 * rebuilt without the part a beam names fails here and not as a beam that
 * quietly stops.
 *
 * Plain JS, in `.mjs`, for the reason rosterScale.test.mjs gives: the loader
 * needs `tools/hull-models/images.mjs`, which has no types.
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// A baked model's occlusion map (#1002) is an image three's loader can decode
// only in a browser; nothing here measures it, so the parse goes without it.
import { stripImages } from '../../../tools/hull-models/images.mjs';
import {
  Faction,
  HIGH_GRAPHICS,
  statsFor,
  StructureKind,
  UnitKind,
  unitAvailableTo,
} from '@echoes/shared';

import {
  HULL_LAMP_PARTS,
  HULL_LAMPS,
  NOT_A_LAMP,
  WORK_LAMP,
  lightOf,
} from '../src/game/hullLampSeats.ts';
import { ACTIVE_PALETTE } from '../src/game/palette.ts';
import { buildTemplate, slugFor } from '../src/game/rosterModels.ts';
import { hullLamps, isWorkLit, searchlightsOf } from '../src/game/searchlights.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
const DOC = new URL('../../../docs/asset-prompts-3d.md', import.meta.url);

const kinds = (e) => Object.values(e).filter((v) => typeof v === 'number');

/** Every hull a navy can field, by the rule `Match` enforces. */
const FIELDED = kinds(Faction).flatMap((faction) =>
  kinds(UnitKind)
    .filter((unit) => unitAvailableTo(unit, faction))
    .map((unit) => ({ unit, faction }))
);

/** The navy a row of the doc's table names, by the word it uses. */
const NAVY = new Map([
  ['Consortium', Faction.Bathyarch],
  ['Commune', Faction.Pelagia],
  ['Directorate', Faction.Directorate],
  ['Knights', Faction.Hadron],
]);

/** How far under its model's highest lamp a mast lamp may stand, in metres: a tie's width. */
const MAST_UNDER_M = 1;

/** A beam's place in the count a class was given: the bow's is the first, a flood's the fourth. */
const NEEDS = { bow: 1, mast: 2, port: 4, starboard: 4 };

/**
 * The lamps #1845 gave a class, by its idle SIG, which the list is written to.
 * A hull throws one beam since #2186 (`hullLamps`) and the list keeps the rest,
 * so the counts are held here, and the list to them.
 */
const given = (unit) => {
  const { sigIdle, launchedFrom } = statsFor(unit);
  return launchedFrom !== undefined || sigIdle <= 15 ? 1 : sigIdle <= 35 ? 2 : 4;
};

async function parse(slug) {
  const bytes = readFileSync(new URL(`${slug}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
}

/** The doc's table, a row a hull model: its slug and the four cells as written. */
function written() {
  const doc = readFileSync(DOC, 'utf8');
  const from = doc.indexOf('#### The lamp each beam starts at');
  assert.ok(from >= 0, 'docs/asset-prompts-3d.md lost "The lamp each beam starts at"');
  const classes = new Map(kinds(UnitKind).map((unit) => [statsFor(unit).name, unit]));
  return doc
    .slice(from, doc.indexOf('\n## ', from))
    .split('\n')
    .filter((line) => line.startsWith('| ') && !line.startsWith('| ---'))
    .slice(1)
    .map((line) => {
      const [navy, name, ...cells] = line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim());
      assert.ok(NAVY.has(navy), `no navy is written "${navy}"`);
      assert.ok(classes.has(name), `no class is named "${name}"`);
      assert.equal(cells.length, HULL_LAMPS.length, `${navy} ${name}: a cell a beam`);
      return { slug: slugFor({ unit: classes.get(name), faction: NAVY.get(navy) }), cells };
    });
}

describe('the lamp each searchlight starts at (#2177)', () => {
  it('lists every hull a navy fields, once, and nothing else', () => {
    const fielded = FIELDED.map(slugFor).sort();
    assert.deepEqual(Object.keys(HULL_LAMP_PARTS).sort(), fielded);
    for (const slug of fielded) {
      assert.ok(existsSync(new URL(`${slug}.glb`, MODELS)), `${slug}.glb is not committed`);
    }
  });

  it('names what the prompt kit writes, a cell a beam', () => {
    const rows = written();
    assert.deepEqual(rows.map((row) => row.slug).sort(), Object.keys(HULL_LAMP_PARTS).sort());
    for (const { slug, cells } of rows) {
      const { unit } = FIELDED.find((key) => slugFor(key) === slug);
      HULL_LAMPS.forEach((lamp, i) => {
        const part = HULL_LAMP_PARTS[slug][lamp];
        // A lamp the class was never given is a dash; one it was given that
        // the model does not draw is written out, so the gap is on the page.
        const expected =
          given(unit) < NEEDS[lamp] ? '—' : part === undefined ? 'none' : `\`${part}\``;
        assert.equal(cells[i], expected, `${slug}, the ${lamp} beam`);
      });
    }
  });

  it('throws one beam a model, its bow lamp\u2019s, and none with no bow lamp (#2186)', () => {
    // docs/art-direction.md, "A beam from each lamp": the owner's call of
    // 18 December 2026, over every model a navy fields. The one that throws
    // none is the one the prompt kit names.
    const thrown = new Map();
    for (const key of FIELDED) {
      const slug = slugFor(key);
      const hull = {
        id: 1,
        x: 0,
        z: 0,
        heading: 0,
        sig: 45,
        lamps: hullLamps(key.unit),
        work: isWorkLit(key.unit),
        caster: 1,
        seats: Object.fromEntries(
          Object.keys(HULL_LAMP_PARTS[slug]).map((lamp) => [lamp, { x: 0, y: 0, z: 0 }])
        ),
      };
      const { lights } = searchlightsOf([hull], 0xffffff, { x: 0, z: 0 }, () => -100);
      assert.ok(lights.length <= 1, `${slug} throws ${lights.length} beams`);
      thrown.set(slug, lights[0]?.lamp ?? 'none');
    }
    const others = [...thrown].filter(([, lamp]) => lamp !== 'bow');
    assert.deepEqual(others, [['light-scout-hadron', 'none']]);
  });

  it('hangs a work lamp on every Harvester and on nothing else (#2197)', () => {
    for (const key of FIELDED) {
      const slug = slugFor(key);
      assert.equal(HULL_LAMP_PARTS[slug].bow === WORK_LAMP, isWorkLit(key.unit), slug);
    }
  });

  it('names no more lamps than a class was given, a lamp a beam, a flood pair whole', () => {
    for (const key of FIELDED) {
      const slug = slugFor(key);
      const parts = HULL_LAMP_PARTS[slug];
      const count = given(key.unit);
      for (const lamp of HULL_LAMPS) {
        if (parts[lamp] !== undefined) {
          assert.ok(
            count >= NEEDS[lamp],
            `${slug} names a ${lamp} lamp past its count of ${count}`
          );
        }
      }
      const names = HULL_LAMPS.map((lamp) => parts[lamp]).filter((name) => name !== undefined);
      assert.equal(new Set(names).size, names.length, `${slug} throws two beams from one lamp`);
      assert.equal(
        parts.port === undefined,
        parts.starboard === undefined,
        `${slug} names one flood of a pair`
      );
    }
  });

  it('seats every beam on a lamp of its committed model, where that beam looks from', async () => {
    for (const key of FIELDED) {
      const slug = slugFor(key);
      const scene = await parse(slug);
      const lit = new Set();
      // How high each lit part stands, by the middle of its box, in the file's
      // own units: read before the template merges the parts away.
      const heights = [];
      scene.updateMatrixWorld(true);
      scene.traverse((part) => {
        if (!(part instanceof Mesh) || !(part.material.emissive?.getHex() > 0)) return;
        lit.add(part.name);
        const y = new Box3().setFromObject(part, true).getCenter(new Vector3()).y;
        heights.push({ name: part.name, y });
      });
      const template = buildTemplate(scene, key, 'standard', ACTIVE_PALETTE, true);
      const seats = template.hullLamps;
      assert.ok(seats !== null, `${slug}: a High hull template holds its seats`);
      const half = new Vector3(template.lengthM, template.heightM, template.beamM)
        .multiplyScalar(0.5 / template.baseScale)
        .addScalar(1e-3);
      for (const lamp of HULL_LAMPS) {
        const name = HULL_LAMP_PARTS[slug][lamp];
        if (name === undefined) {
          assert.equal(seats[lamp], undefined, `${slug}: an unnamed ${lamp} beam has a seat`);
          continue;
        }
        assert.ok(lit.has(name), `${slug}: "${name}" is no lit part of the file`);
        assert.ok(!NOT_A_LAMP.test(name), `${slug}: "${name}" is exhaust, and no lamp`);
        const seat = seats[lamp];
        assert.ok(seat !== undefined, `${slug}: "${name}" seats no ${lamp} beam`);
        // On the model: inside the box its own vertices fill, about its centre.
        assert.ok(
          Math.abs(seat.x) <= half.x && Math.abs(seat.y) <= half.y && Math.abs(seat.z) <= half.z,
          `${slug}: the ${lamp} seat stands off the model`
        );
      }
      // The mast lamp is the highest lamp the model draws: no lit part that is
      // neither of the bow's light nor exhaust stands a metre over it, at the
      // class's design length. Where that is on the hull is the model's to say.
      const { bow, mast } = HULL_LAMP_PARTS[slug];
      if (mast !== undefined) {
        const lamps = heights.filter(
          (part) => lightOf(part.name) !== lightOf(bow) && !NOT_A_LAMP.test(part.name)
        );
        const top = lamps.reduce((a, b) => (b.y > a.y ? b : a));
        const own = Math.max(...lamps.filter((part) => part.name === mast).map((part) => part.y));
        assert.ok(
          (top.y - own) * template.baseScale <= MAST_UNDER_M,
          `${slug}: "${top.name}" stands over the mast lamp "${mast}"`
        );
      }
      // The bow lamp is ahead of amidships and each flood is on its own flank
      // (bow on +x, starboard on +z: tools/hull-models/kit.mjs).
      if (seats.bow !== undefined) assert.ok(seats.bow.x > 0, `${slug}: bow lamp abaft amidships`);
      if (seats.port !== undefined) assert.ok(seats.port.z < 0, `${slug}: port flood to starboard`);
      if (seats.starboard !== undefined) {
        assert.ok(seats.starboard.z > 0, `${slug}: starboard flood to port`);
      }
    }
  });

  it('hangs each work lamp clear of its hull, whole cone over the floor (#2197)', async () => {
    // docs/art-direction.md, "A Harvester's work light": the beam leaves the
    // underside of the lamp and the hull cuts none of it. Rays down the beam's
    // axis and round its outer edge, as a hull on station aims it, past the
    // lamp's housing.
    const { DEPRESSION_DEG } = HIGH_GRAPHICS.LAMPS.WORK;
    const down = (DEPRESSION_DEG[1] * Math.PI) / 180;
    const edge = (HIGH_GRAPHICS.SEARCHLIGHT.OUTER_DEG * Math.PI) / 180;
    const aim = new Vector3(Math.cos(down), -Math.sin(down), 0);
    const side = new Vector3(0, 0, 1);
    const up = new Vector3().crossVectors(side, aim);
    for (const key of FIELDED.filter(({ unit }) => isWorkLit(unit))) {
      const slug = slugFor(key);
      const scene = await parse(slug);
      const template = buildTemplate(scene, key, 'standard', ACTIVE_PALETTE, true);
      const seat = template.hullLamps.bow;
      // The kit writes its files in metres, bow on +x: the template turned nothing.
      const bare = await parse(slug);
      bare.position.sub(new Box3().setFromObject(bare).getCenter(new Vector3()));
      bare.updateMatrixWorld(true);
      const plate = [];
      bare.traverse((part) => {
        if (!(part instanceof Mesh) || part.material.emissive?.getHex() > 0) return;
        part.material = new MeshBasicMaterial({ side: DoubleSide });
        plate.push(part);
      });
      const housing = HIGH_GRAPHICS.LAMPS.FITTING_M / template.baseScale;
      // Three hang on the keel line; the Consortium's on a boom beside its bow,
      // where it shows from above (the owner's call of 20 December 2026), and
      // still inside the hull's beam.
      assert.ok(seat.x > 0, `${slug}: at the bow`);
      const half = new Box3().setFromObject(bare).getSize(new Vector3()).z / 2;
      if (slug === 'harvester-bathyarch')
        assert.ok(Math.abs(seat.z) > 4 && Math.abs(seat.z) < half, `${slug}: beside the bow`);
      else assert.ok(Math.abs(seat.z) < 0.1, `${slug}: under the bow, on the keel line`);
      const above = new Raycaster(seat, new Vector3(0, 1, 0)).intersectObjects(plate, false);
      if (slug === 'harvester-bathyarch') {
        // "Where it shows from above": the outboard strip of its top sees open water.
        const lamp = new Box3().setFromObject(bare.getObjectByName(WORK_LAMP), true);
        const top = new Vector3(
          (lamp.min.x + lamp.max.x) / 2,
          lamp.max.y + 1e-3,
          seat.z > 0 ? lamp.max.z - 0.2 : lamp.min.z + 0.2
        );
        const over = new Raycaster(top, new Vector3(0, 1, 0)).intersectObjects(plate, false);
        assert.equal(over.length, 0, `${slug}: its lamp shows from above`);
      } else assert.ok(above.length > 0, `${slug}: the hull is over its work lamp`);
      for (const off of [0, edge / 2, edge]) {
        for (let turn = 0; turn < 16; turn++) {
          const at = (turn / 8) * Math.PI;
          const ray = aim
            .clone()
            .multiplyScalar(Math.cos(off))
            .addScaledVector(side, Math.sin(off) * Math.cos(at))
            .addScaledVector(up, Math.sin(off) * Math.sin(at));
          const [hit] = new Raycaster(seat, ray, housing).intersectObjects(plate, false);
          assert.equal(hit?.object.name, undefined, `${slug}: the hull stands in its work light`);
        }
      }
    }
  });

  it('seats nothing on the template Low draws, nor on a structure', async () => {
    const hull = { unit: UnitKind.Corvette, faction: Faction.Bathyarch };
    assert.equal(buildTemplate(await parse(slugFor(hull)), hull).hullLamps, null);
    const yard = { structure: StructureKind.Bastion, faction: Faction.Bathyarch };
    const high = buildTemplate(await parse(slugFor(yard)), yard, 'standard', ACTIVE_PALETTE, true);
    assert.equal(high.hullLamps, null);
  });
});
