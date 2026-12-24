/**
 * A navy's trim sheet is attached at load to the materials a model script
 * tagged for it, and the conn view keeps it through everything it does to
 * a model (docs/art-direction.md "UV layout and trim sheets — SPEC"): the
 * recolour writes the faction's ink into `color` and the sheet into `map`,
 * one shared texture for the navy, never a lamp's; the merge buckets a
 * material's parts under the one material that carries it; and Sorrowgate's
 * laminate patch chains onto a mapped material rather than replacing it, so
 * a Commune hull in the tutorial wears both. The loader cannot decode an
 * image here, so the sheet's texture is made and cached without one, and
 * what is held is ownership, not pixels.
 *
 * The Consortium's sheet is coats and not a colour (#2296), so its finishes wear a
 * texture each, mixed in the palette's inks, and `color` says nothing. What the mix
 * draws is coats.test.mjs's.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BoxGeometry,
  DataTexture,
  Group,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import { Faction, TRIM_SHEET, UnitKind } from '@echoes/shared';
import { buildTemplate } from '../src/game/rosterModels.ts';
import { NAVY_COATS } from '../src/game/navyCoats.generated.ts';
import { ACTIVE_PALETTE, PALETTES, type Palette } from '../src/game/palette.ts';
import { INK_SHARE_GREY, linearLuminance } from '../src/game/claddingInk.ts';
import { TRIM_SHEET_NAMES, coatSheet, trimSheet } from '../src/game/trimSheets.ts';

/** Two plates and a lamp, the plates on one material tagged as a laid-out GLB's is. */
function hull(tag: string): Group {
  const root = new Group();
  const plate = new MeshStandardMaterial({ color: 0x8c8378 });
  plate.name = 'iron_grey';
  plate.userData.trim = tag;
  const a = new Mesh(new BoxGeometry(60, 10, 30), plate);
  const b = new Mesh(new BoxGeometry(20, 4, 10), plate);
  b.position.y = 7;
  const lamp = new MeshStandardMaterial({ color: 0x1a1408, emissive: 0xf2b233 });
  lamp.name = 'amber_lamp';
  const c = new Mesh(new BoxGeometry(2, 1, 2), lamp);
  c.position.y = 10;
  root.add(a, b, c);
  return root;
}

const materialsOf = (root: Group): MeshStandardMaterial[] => {
  const out: MeshStandardMaterial[] = [];
  root.traverse((o) => {
    if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) out.push(o.material);
  });
  return out;
};

describe('the trim sheet on a roster model', () => {
  it('filters every sheet at four taps', () => assert.equal(TRIM_SHEET.ANISOTROPY, 4));

  /** The sheets that are one grey channel, read as the file is. */
  const GREY = TRIM_SHEET_NAMES.filter((name) => NAVY_COATS[name] === undefined);

  it('is three grey sheets and one of coats', () => {
    assert.deepEqual([...GREY].sort(), ['directorate', 'hadron', 'pelagia']);
    assert.deepEqual(Object.keys(NAVY_COATS), ['bathyarch']);
    assert.ok(TRIM_SHEET_NAMES.includes('bathyarch'));
    assert.deepEqual(Object.keys(TRIM_SHEET.COATS), Object.keys(NAVY_COATS));
    // Shares of light, rust and wear are no colour, so nobody is handed the file as one.
    assert.equal(trimSheet('bathyarch'), null);
  });

  for (const name of GREY)
    it(`ships ${name}, once, as a repeating sRGB texture`, () => {
      const sheet = trimSheet(name);
      assert.ok(sheet);
      assert.equal(trimSheet(name), sheet, 'a second ask made a second texture');
      assert.equal(sheet.colorSpace, SRGBColorSpace);
      assert.equal(sheet.wrapS, RepeatWrapping);
      // v 0 is the sheet's first row, as the layout and glTF have it.
      assert.equal(sheet.flipY, false);
      // Four taps, so a deck seen edge-on keeps its plates.
      assert.equal(sheet.anisotropy, TRIM_SHEET.ANISOTROPY);
      assert.equal(trimSheet('no-such-navy'), null);
    });

  it('keeps Directorate trim shared across templates and separate from lamps and other navies', () => {
    const key = { unit: UnitKind.LightScout, faction: Faction.Directorate };
    const bare = materialsOf(buildTemplate(hull('no-such-navy'), key).root);
    const first = materialsOf(buildTemplate(hull('directorate'), key).root);
    const second = materialsOf(buildTemplate(hull('directorate'), key).root);
    assert.equal(first.length, bare.length, 'trim added a material bucket');
    first.forEach((m, i) => {
      assert.deepEqual(m.color, bare[i].color, 'trim changed the palette ink');
      assert.deepEqual(m.emissive, bare[i].emissive);
      assert.equal(m.emissiveIntensity, bare[i].emissiveIntensity);
      assert.equal(m.emissiveMap, bare[i].emissiveMap);
      assert.equal(m.map, second[i].map, 'a second template uploaded another sheet');
      assert.equal(m.map, m.name === 'iron_grey' ? trimSheet('directorate') : null);
    });
    assert.equal(new Set(GREY.map(trimSheet)).size, GREY.length, 'two navies share a sheet');
  });

  it('stands a finish over the register by what its sheet takes, and moves no hue (#2280)', () => {
    const key = { unit: UnitKind.Corvette, faction: Faction.Pelagia };
    const [bare] = materialsOf(buildTemplate(hull('no-such-navy'), key).root);
    for (const name of GREY) {
      const lift = TRIM_SHEET.LIFT[name] ?? 1;
      assert.equal(lift > 1, name === 'pelagia', name);
      const [plate, lamp] = materialsOf(buildTemplate(hull(name), key).root);
      for (const c of ['r', 'g', 'b'] as const)
        assert.ok(Math.abs(plate!.color[c] - lift * bare!.color[c]) < 1e-9, `${name} ${c}`);
      // A lamp wears no sheet, so nothing under one is lifted (gate 3).
      assert.equal(lamp!.map, null);
    }
  });

  it('attaches the tagged material to its sheet, under the faction ink, and never a lamp', () => {
    const template = buildTemplate(hull('directorate'), {
      unit: UnitKind.Corvette,
      faction: Faction.Directorate,
    });
    const materials = materialsOf(template.root);
    // One draw for the two plates, one for the lamp: the merge kept the bucket.
    assert.equal(materials.length, 2);
    const plate = materials.find((m) => m.name === 'iron_grey');
    const lamp = materials.find((m) => m.name === 'amber_lamp');
    assert.ok(plate && lamp);
    assert.equal(plate.map, trimSheet('directorate'), 'the plate did not take the sheet');
    assert.equal(lamp.map, null, 'the lamp took one');
    // Hue is the palette's: what the plate holds over its neutral share, a
    // grey finish's (claddingInk.ts), has the primary's chromaticity.
    const ink = ACTIVE_PALETTE.faction[Faction.Directorate].primary;
    const primary = new MeshStandardMaterial({ color: ink }).color;
    const sum = primary.r + primary.g + primary.b;
    const { r, g, b } = plate.color;
    const neutral = (1 - INK_SHARE_GREY) * linearLuminance(r, g, b);
    const got = r + g + b - 3 * neutral;
    for (const c of ['r', 'g', 'b'] as const)
      assert.ok(Math.abs((plate.color[c] - neutral) / got - primary[c] / sum) < 1e-6, `hue ${c}`);
    assert.ok(lamp.emissiveIntensity > 0);
  });

  it("lays the Consortium's coats on a finish as its whole colour, and never on a lamp (#2296)", () => {
    const key = { unit: UnitKind.Bulwark, faction: Faction.Bathyarch };
    const built = (palette: Palette) =>
      materialsOf(buildTemplate(hull('bathyarch'), key, 'standard', palette).root);
    const [plate, lamp, ...more] = built(ACTIVE_PALETTE);
    assert.deepEqual([plate!.name, lamp!.name, more], ['iron_grey', 'amber_lamp', []]);
    const coats = coatSheet('bathyarch', 'iron_grey', Faction.Bathyarch, ACTIVE_PALETTE);
    assert.equal(plate!.map, coats, 'the plate did not take its coats');
    assert.deepEqual(plate!.color.toArray(), [1, 1, 1], 'a second colour lies over the coats');
    assert.equal(lamp!.map, null, 'the lamp took them');
    assert.ok(lamp!.emissiveIntensity > 0);

    // One texture a finish and a palette, whatever the models: a second hull uploads nothing.
    assert.equal(built(ACTIVE_PALETTE)[0]!.map, coats);
    const wearers = Object.keys(TRIM_SHEET.COATS.bathyarch!.FINISH).flatMap((finish) =>
      Object.values(PALETTES).map((p) => coatSheet('bathyarch', finish, Faction.Bathyarch, p))
    );
    assert.equal(new Set(wearers).size, wearers.length, 'two finishes or two palettes share one');
    assert.notEqual(built(PALETTES.deuteranopia)[0]!.map, coats);
  });

  it("lights a number by the hull's lamps in the ink its palette paints it (#2309)", () => {
    const key = { unit: UnitKind.Bulwark, faction: Faction.Bathyarch };
    for (const palette of Object.values(PALETTES)) {
      const [plate] = materialsOf(buildTemplate(hull('bathyarch'), key, 'standard', palette).root);
      const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
      plate!.onBeforeCompile(shader as never, null as never);
      const { uFigurePaint } = shader.uniforms as { uFigurePaint: { value: number[] } };
      const [r, g, b] = uFigurePaint.value as [number, number, number];
      const { PAINT } = TRIM_SHEET.COATS.bathyarch!;
      assert.ok(Math.abs(linearLuminance(r, g, b) - PAINT) < 1e-9, palette.name);
      const ink = new MeshStandardMaterial({ color: palette.faction[Faction.Bathyarch].primary });
      const { r: inkR, g: inkG, b: inkB } = ink.color;
      const scale = PAINT / linearLuminance(inkR, inkG, inkB);
      for (const [got, want] of [
        [r, inkR],
        [g, inkG],
        [b, inkB],
      ] as const)
        assert.ok(Math.abs(got - want * scale) < 1e-4, `${palette.name}: another ink`);
    }
  });

  it('is read as every sheet is, and is plain plate until the file is', () => {
    const coats = coatSheet('bathyarch', 'hull_black', Faction.Bathyarch, ACTIVE_PALETTE);
    assert.ok(coats instanceof DataTexture);
    assert.equal(coats.colorSpace, SRGBColorSpace);
    assert.equal(coats.wrapS, RepeatWrapping);
    assert.equal(coats.flipY, false);
    assert.equal(coats.anisotropy, TRIM_SHEET.ANISOTROPY);
    assert.equal(coats.generateMipmaps, true);
    const { width, height, data } = coats.image as {
      width: number;
      height: number;
      data: Uint8Array;
    };
    const { bathyarch: sheet } = NAVY_COATS;
    assert.deepEqual(
      [width, height, data.length],
      [sheet!.width, sheet!.height, 4 * width * height]
    );
    const bare = [...data.subarray(0, 4)];
    assert.ok(Math.min(...bare.slice(0, 3)) > 0, `${bare}`);
    assert.ok(data.every((byte, i) => byte === bare[i % 4]));
  });

  it('has no coats for a finish the navy left bare, nor for another navy', () => {
    for (const [sheet, finish] of [
      ['bathyarch', 'baffle_foam'],
      ['bathyarch', 'amber_lamp_unlit'],
      ['bathyarch', 'ground_rust'],
      ['directorate', 'iron_grey'],
      ['no-such-navy', 'iron_grey'],
    ] as const)
      assert.equal(coatSheet(sheet, finish, Faction.Bathyarch, ACTIVE_PALETTE), null, finish);
  });

  it('keeps the sheet under the Sorrowgate laminate on a Commune hull', () => {
    const template = buildTemplate(
      hull('pelagia'),
      { unit: UnitKind.Reed, faction: Faction.Pelagia },
      'sorrowgate'
    );
    const plate = materialsOf(template.root).find((m) => m.name === 'iron_grey');
    assert.ok(plate);
    assert.equal(plate.map, trimSheet('pelagia'));
    assert.match(plate.customProgramCacheKey(), /sorrowgate-laminate-1$/);
  });
});
