/**
 * A navy's pale finishes fade toward neutral (docs/asset-prompts-3d.md, Block
 * 2b, "Chroma falls as value rises"): a cladding wears a share of its navy's
 * ink by the value its finish was authored at, and neutral for the rest at
 * the same luminance. Held here: the curve's two ends as the doc states them,
 * that the fade never moves the register in any palette,
 * that a real recolour gives alloy less ink than crystal and the same name
 * the same share whatever else is on the hull, and the doc's table against
 * every approved navy model: its pale row, its six palest inked finishes and
 * the empty band between, so a new finish between the two numbers is a call
 * made in the open rather than a colour nobody chose. And on the chart: the
 * livery a model sprite's pixel is inked in wears the same two shares, and
 * lightAndCompose pulls toward the livery it is handed, not the whole primary.
 *
 * And "A pale finish stands over the register" (#2158): a pale finish is
 * drawn at 1.5 times where the register puts it, by the fade's own measure of
 * pale, no other cladding moves, and every pale cladding the approved models
 * carry is its model's brightest, so each stands at 1.5 times the ceiling. The
 * chart's sprite has no register: a pixel is drawn by its own albedo's value,
 * normalised per model nowhere.
 *
 * And "The Knights' hull finish" (#2255): a pale metal that is
 * matte stands at 0.9 of the register and not at 1.5, by its own roughness, pale
 * growth keeps its lift however rough it is, and every pale finish the approved
 * models carry is on one side or the other.
 *
 * And "Grey plate wears less of the ink" (#2158): a finish authored grey
 * wears 0.45, by its own saturation, in both renderers; a finish that is pale
 * and grey wears the lesser share; and the doc's table against the approved
 * models, so a new finish between the two numbers shows up here.
 *
 * The owner accepted all three on 17 December 2026, on the named GPU's frames
 * (#2154), so their numbers are SPEC: each section prints its own as a table,
 * and the tables and this file's constants say the same thing both ways. On
 * 23 December 2026 they accepted the Knights' hull finish and the Directorate's
 * (#2248) the same way. Their sections print each finish as the models carry
 * it, and two of the matte metal's limits stay TUNABLE, which no frame shows.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial } from 'three';
import {
  Faction,
  GROUND_LIFT,
  StructureKind,
  TRIM_SHEET,
  UnitKind,
  YARD_LIFT,
} from '@echoes/shared';
import {
  GREY_FROM,
  GREY_TO,
  INK_SHARE,
  INK_SHARE_GREY,
  INK_SHARE_PALE,
  MATTE_FROM,
  MATTE_LIFT,
  MATTE_TO,
  METAL_FROM,
  PALE_FROM,
  PALE_LIFT,
  PALE_TO,
  byteLuminance,
  byteSaturation,
  claddingInk,
  inkShare,
  linearLuminance,
  linearSaturation,
  paleLift,
} from '../src/game/claddingInk.ts';
import { inkModelAlbedo, lightAndCompose } from '../src/game/bake.ts';
import { paintFloor } from '../src/game/coats.ts';
import { NAVY_YARD_SIZES } from '../src/game/navySurfaces.generated.ts';
import { CLADDING_CEILING, buildTemplate } from '../src/game/rosterModels.ts';
import { ACTIVE_PALETTE, PALETTES } from '../src/game/palette.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
const NAVIES = ['bathyarch', 'pelagia', 'directorate', 'hadron'] as const;
const FACTIONS = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];

const lum = (c: Color): number => linearLuminance(c.r, c.g, c.b);

/** A saturation no curve calls grey: what a finish authored in a colour carries. */
const COLOURED = 0.8;

/** The Knights' alloy as it was until #2255 and #2258, a near mirror, and as it is: metalness, roughness. */
const POLISHED = [0.85, 0.22] as const;
const SATIN = [0.4, 0.74] as const;

/** The Consortium's plate and its dark hull, as its module authors them. */
const IRON_GREY = 0x8c8378;
const HULL_BLACK = 0x0e1418;

const srgbToLinear = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const linearToSrgb = (c: number): number =>
  c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;

/** How far a colour stands off neutral, as a fraction of its own luminance: 0 is grey. */
function chroma(c: Color): number {
  return (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / lum(c);
}

/** A hull of named finishes, each a box, as a GLB's materials arrive. */
function hull(
  finishes: Record<string, number>,
  [metalness, roughness]: readonly [number, number]
): Group {
  const root = new Group();
  for (const [name, hex] of Object.entries(finishes)) {
    const material = new MeshStandardMaterial({ color: hex, metalness, roughness });
    material.name = name;
    root.add(new Mesh(new BoxGeometry(10, 2, 4), material));
  }
  return root;
}

function recoloured(
  finishes: Record<string, number>,
  faction: Faction,
  polish: readonly [number, number] = POLISHED,
  kind: { unit: UnitKind } | { structure: StructureKind } = { unit: UnitKind.Corvette }
): Map<string, Color> {
  const out = new Map<string, Color>();
  const model = hull(finishes, polish);
  buildTemplate(model, { ...kind, faction }).root.traverse((o) => {
    if (o instanceof Mesh && o.material instanceof MeshStandardMaterial)
      out.set(o.material.name, o.material.color);
  });
  return out;
}

interface Finish {
  file: string;
  name: string;
  lamp: boolean;
  authored: number;
  /** (max − min) / max of the base colour's linear channels. */
  saturation: number;
  metalness: number;
  roughness: number;
  /** The authored luminance of the brightest material on its model, which is what the register ranks by. */
  brightest: number;
}

/** Every material of every approved navy model: name, lamp or cladding, authored value and saturation. */
function approvedFinishes(): Finish[] {
  const out: Finish[] = [];
  for (const file of readdirSync(MODELS)) {
    if (!NAVIES.some((navy) => file.endsWith(`-${navy}.glb`))) continue;
    const bytes = readFileSync(new URL(file, MODELS));
    const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
    const model: Finish[] = [];
    for (const m of json.materials ?? []) {
      const [r, g, b] = m.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1];
      model.push({
        file,
        name: m.name as string,
        lamp: m.emissiveFactor !== undefined,
        authored: linearLuminance(r, g, b),
        saturation: linearSaturation(r, g, b),
        metalness: m.pbrMetallicRoughness?.metallicFactor ?? 1,
        roughness: m.pbrMetallicRoughness?.roughnessFactor ?? 1,
        brightest: 0,
      });
    }
    const brightest = Math.max(...model.map((f) => f.authored));
    for (const f of model) out.push({ ...f, brightest });
  }
  return out;
}

describe('the share of ink a cladding wears', () => {
  it('is 0.70 up to 0.55 of authored luminance and 0.20 from 0.80, as Block 2b states', () => {
    assert.deepEqual([INK_SHARE, INK_SHARE_PALE, PALE_FROM, PALE_TO], [0.7, 0.2, 0.55, 0.8]);
    for (const authored of [0, 0.051, 0.51, PALE_FROM])
      assert.equal(inkShare(authored, COLOURED), 0.7);
    for (const authored of [PALE_TO, 0.815, 1])
      assert.ok(Math.abs(inkShare(authored, COLOURED) - 0.2) < 1e-12);
  });

  it('only falls as the finish gets paler', () => {
    let last = inkShare(0, COLOURED);
    for (let authored = 0.01; authored <= 1; authored += 0.01) {
      const share = inkShare(authored, COLOURED);
      assert.ok(share <= last + 1e-12, `the share rose at ${authored.toFixed(2)}`);
      last = share;
    }
  });

  it('reads an encoded pixel as the mesh reads its material', () => {
    // The Knights' alloy white and the Consortium's hazard amber, as bytes.
    assert.ok(Math.abs(byteLuminance(0xe6, 0xe9, 0xf2) - 0.8151) < 5e-4);
    assert.ok(Math.abs(byteLuminance(0xf2, 0xb2, 0x33) - 0.5096) < 5e-4);
  });

  it('moves chroma and never the register, in every palette', () => {
    for (const palette of Object.values(PALETTES))
      for (const faction of FACTIONS) {
        const ink = new Color(palette.faction[faction].primary);
        for (const authored of [0, 0.3, 0.6, 0.7, 0.9])
          for (const saturation of [0.1, 0.5, COLOURED]) {
            const got = claddingInk(new Color(), ink, authored, saturation, CLADDING_CEILING);
            const what = `${palette.name} ${Faction[faction]} at ${authored}, ${saturation}`;
            assert.ok(Math.abs(lum(got) - CLADDING_CEILING) < 1e-9, `${what}: the register moved`);
            // The ink's own chroma, by the share: nothing else is mixed in.
            const share = inkShare(authored, saturation);
            assert.ok(Math.abs(chroma(got) - share * chroma(ink)) < 1e-9, what);
          }
      }
  });

  it('gives no chroma to an ink that has none', () => {
    const got = claddingInk(new Color(), new Color(0x000000), 0.2, COLOURED, 0.1);
    assert.deepEqual([got.r, got.g, got.b], [0.1, 0.1, 0.1]);
  });
});

describe('the share of ink a grey finish wears', () => {
  it('is 0.45 up to 0.40 of authored saturation and what its value gives from 0.65, as Block 2b states', () => {
    assert.deepEqual([INK_SHARE_GREY, GREY_TO, GREY_FROM], [0.45, 0.4, 0.65]);
    for (const saturation of [0, 0.284, GREY_TO])
      assert.ok(Math.abs(inkShare(0.232, saturation) - 0.45) < 1e-12);
    for (const saturation of [GREY_FROM, 0.699, 1]) assert.equal(inkShare(0.232, saturation), 0.7);
  });

  it('only falls as the finish gets greyer', () => {
    let last = inkShare(0.2, 1);
    for (let saturation = 0.99; saturation >= 0; saturation -= 0.01) {
      const share = inkShare(0.2, saturation);
      assert.ok(share <= last + 1e-12, `the share rose at ${saturation.toFixed(2)}`);
      last = share;
    }
  });

  it('gives a finish that is pale and grey the lesser share, not the product', () => {
    // The Knights' alloy as authored: the greyest finish any navy carries.
    const [r, g, b] = [0xe6, 0xe9, 0xf2] as const;
    assert.ok(Math.abs(byteSaturation(r, g, b) - 0.109) < 5e-4);
    assert.ok(Math.abs(inkShare(byteLuminance(r, g, b), byteSaturation(r, g, b)) - 0.2) < 1e-12);
    // And one neither curve has finished with takes whichever asks for less.
    for (const [authored, saturation] of [
      [0.6, 0.5],
      [0.75, 0.45],
      [0.7, 0.62],
    ] as const)
      assert.equal(
        inkShare(authored, saturation),
        Math.min(inkShare(authored, COLOURED), inkShare(0, saturation))
      );
  });

  it('reads no hue in black, and the same saturation through a grey sheet', () => {
    assert.equal(linearSaturation(0, 0, 0), 0);
    // A sheet multiplies every channel alike, so the ratio is the finish's.
    const iron = linearSaturation(0.2, 0.24, 0.28);
    for (const sheet of [1, 0.6, 0.2])
      assert.ok(Math.abs(linearSaturation(0.2 * sheet, 0.24 * sheet, 0.28 * sheet) - iron) < 1e-12);
  });
});

describe('the lift of a pale finish', () => {
  it('is 1 up to 0.55 of authored luminance and 1.5 from 0.80, as Block 2b states', () => {
    assert.equal(PALE_LIFT, 1.5);
    for (const authored of [0, 0.051, 0.51, PALE_FROM])
      assert.equal(paleLift(authored, ...POLISHED), 1);
    for (const authored of [PALE_TO, 0.815, 1])
      assert.ok(Math.abs(paleLift(authored, ...POLISHED) - 1.5) < 1e-12);
  });

  it('is 0.9 for a matte metal: whole up to 0.5 of roughness, gone at 0.74, and nothing under pale moves', () => {
    assert.equal(MATTE_LIFT, 0.9);
    for (const roughness of [0, 0.22, MATTE_FROM])
      assert.ok(Math.abs(paleLift(0.815, 0.4, roughness) - PALE_LIFT) < 1e-12, `${roughness}`);
    for (const roughness of [MATTE_TO, 1])
      assert.ok(Math.abs(paleLift(0.815, 0.4, roughness) - MATTE_LIFT) < 1e-12, `${roughness}`);
    let last = paleLift(0.815, 0.4, 0);
    for (let roughness = 0; roughness <= 1; roughness += 0.01) {
      const at = paleLift(0.815, 0.4, roughness);
      assert.ok(at <= last + 1e-12, `rougher and brighter at ${roughness.toFixed(2)}`);
      last = at;
      assert.equal(paleLift(PALE_FROM, 0.4, roughness), 1);
      // What is no metal hid nothing, and keeps its lift.
      assert.equal(paleLift(0.821, 0.05, roughness), paleLift(0.821, 0.05, 0));
    }
  });

  it('rises by the measure the share falls by, so a finish cannot gain value and keep its ink', () => {
    for (let authored = 0; authored <= 1; authored += 0.01) {
      const lifted = (paleLift(authored, ...POLISHED) - 1) / (PALE_LIFT - 1);
      const faded = (INK_SHARE - inkShare(authored, COLOURED)) / (INK_SHARE - INK_SHARE_PALE);
      assert.ok(Math.abs(lifted - faded) < 1e-12, `the two part at ${authored.toFixed(2)}`);
    }
  });
});

describe('the recolour of a navy', () => {
  const ink = new Color(ACTIVE_PALETTE.faction[Faction.Hadron].primary);

  it("draws the Knights' alloy nearer neutral than their crystal", () => {
    const got = recoloured(
      { pale_alloy: 0xe6e9f2, resonance_crystal: 0x8b5cf6, shadow_indigo: 0x3b2e5a },
      Faction.Hadron
    );
    const alloy = chroma(got.get('pale_alloy')!);
    const crystal = chroma(got.get('resonance_crystal')!);
    assert.ok(Math.abs(alloy - 0.2 * chroma(ink)) < 1e-6, `alloy wears ${alloy / chroma(ink)}`);
    assert.ok(Math.abs(crystal - 0.7 * chroma(ink)) < 1e-6);
    assert.ok(Math.abs(chroma(got.get('shadow_indigo')!) - crystal) < 1e-6);
  });

  it('draws polished alloy at 1.5 times the register and moves nothing else on its model', () => {
    // The Clarion's three claddings as the owner accepted them on 17 December
    // 2026. Block 2b: alloy at 0.24, its crystal still at 0.090, so 2.7 times
    // over it where it stood 1.8. No model wears it polished now (#2258).
    const clarion = { pale_alloy: 0xe6e9f2, resonance_crystal: 0x8b5cf6, shadow_indigo: 0x3b2e5a };
    const got = recoloured(clarion, Faction.Hadron);
    const alloy = lum(got.get('pale_alloy')!);
    const crystal = lum(got.get('resonance_crystal')!);
    assert.ok(Math.abs(alloy - 1.5 * CLADDING_CEILING) < 1e-6, `alloy at ${alloy}`);
    assert.ok(Math.abs(alloy - 0.24) < 1e-6);
    assert.ok(Math.abs(crystal - 0.09) < 5e-4, `crystal at ${crystal}`);
    assert.ok(Math.abs(alloy / crystal - 2.7) < 0.05);
    assert.ok(Math.abs(alloy / PALE_LIFT / crystal - 1.8) < 0.05);
    assert.ok(lum(got.get('shadow_indigo')!) < crystal);
  });

  it("draws a hull's satin alloy at 0.9 of the register, its crystal where it was", () => {
    // The Clarion's three claddings since #2255: the same values, matte.
    const clarion = { satin_alloy: 0xe6e9f2, satin_crystal: 0x8b5cf6, satin_indigo: 0x3b2e5a };
    const got = recoloured(clarion, Faction.Hadron, SATIN);
    const alloy = lum(got.get('satin_alloy')!);
    const crystal = lum(got.get('satin_crystal')!);
    assert.ok(Math.abs(alloy - 0.9 * CLADDING_CEILING) < 1e-6, `alloy at ${alloy}`);
    assert.ok(Math.abs(crystal - 0.09) < 5e-4, `crystal at ${crystal}`);
    // Still the brightest finish on the hull, and still the least violet.
    assert.ok(alloy / crystal > 1.55);
    assert.ok(Math.abs(chroma(got.get('satin_alloy')!) - 0.2 * chroma(ink)) < 1e-6);
  });

  it("leaves a navy with no pale finish on the ceiling: the Directorate's horn", () => {
    const got = recoloured({ horn_pale: 0xa89a97, shell_black: 0x0a0710 }, Faction.Directorate);
    assert.ok(Math.abs(lum(got.get('horn_pale')!) - CLADDING_CEILING) < 1e-6);
  });

  it("draws the Directorate's yards a quarter over its ships in the same finishes, and no other navy's (#2258)", () => {
    // Whatever it is clad in: the shell, the horn that sets its level, and the steel.
    const finishes = { shell_violet: 0x2d1b3d, shell_black: 0x0a0710, horn_pale: 0xa89a97 };
    for (const faction of FACTIONS) {
      const ship = recoloured(finishes, faction);
      const base = recoloured(finishes, faction, POLISHED, { structure: StructureKind.Bastion });
      const by = faction === Faction.Directorate ? 1.25 : 1;
      for (const [name, color] of ship) {
        const { r, g, b } = base.get(name)!;
        for (const [got, want] of [
          [r, color.r],
          [g, color.g],
          [b, color.b],
        ] as const)
          assert.ok(Math.abs(got - by * want) < 1e-6, `${Faction[faction]} ${name}`);
      }
    }
    assert.deepEqual(YARD_LIFT, { [Faction.Directorate]: 1.25 });
  });

  it("draws the rock the Directorate's Vent Tap stands on at 0.65 of the yard's own black (#2258)", () => {
    // One hex under two names, so one ink, and the level alone parts them.
    const finishes = { shell_black: 0x0a0710, ground_black: 0x0a0710, horn_pale: 0xa89a97 };
    const kind = { structure: StructureKind.VentTap };
    const tap = recoloured(finishes, Faction.Directorate, POLISHED, kind);
    const [rock, shell] = [tap.get('ground_black')!, tap.get('shell_black')!];
    for (const channel of ['r', 'g', 'b'] as const)
      assert.ok(Math.abs(rock[channel] - 0.65 * shell[channel]) < 1e-6, channel);
    assert.ok(Math.abs(lum(rock) - 0.055) < 5e-4, `the rock at ${lum(rock)}`);
    assert.deepEqual(GROUND_LIFT, { ground_black: 0.65 });
  });

  it("keeps a hull's brightest finish in its ink when that finish is not pale", () => {
    // The Directorate's red was the brightest thing on its hulls until #2248 and
    // on its yards until #2258, at 0.051: a fade by rank on the model greys it.
    const got = recoloured({ chitin_red: 0x7a1b2e, trench_black: 0x0a0710 }, Faction.Directorate);
    const red = new Color(ACTIVE_PALETTE.faction[Faction.Directorate].primary);
    assert.ok(Math.abs(chroma(got.get('chitin_red')!) - 0.7 * chroma(red)) < 1e-6);
  });

  it("draws the Consortium's iron grey at 0.45 of the amber its hazard paint wears at 0.70", () => {
    // The Caisson's plate and paint as authored: before #2158 both wore 0.70.
    const amber = new Color(ACTIVE_PALETTE.faction[Faction.Bathyarch].primary);
    const caisson = { iron_grey: IRON_GREY, hazard_amber: 0xf2b233, hull_black: HULL_BLACK };
    const got = recoloured(caisson, Faction.Bathyarch);
    const plate = chroma(got.get('iron_grey')!) / chroma(amber);
    const paint = chroma(got.get('hazard_amber')!) / chroma(amber);
    assert.ok(Math.abs(plate - 0.45) < 1e-6, `plate wears ${plate}`);
    assert.ok(Math.abs(paint - 0.7) < 1e-6, `paint wears ${paint}`);
    // Its register is where the recolour put it: the share moves chroma alone.
    const ratio = lum(new Color(IRON_GREY)) / lum(new Color(0xf2b233));
    assert.ok(
      Math.abs(lum(got.get('iron_grey')!) - CLADDING_CEILING * (0.42 + 0.58 * ratio)) < 1e-6
    );
  });

  it('greys one name alike whatever else its hull carries', () => {
    const alone = recoloured({ iron_grey: IRON_GREY }, Faction.Bathyarch);
    const beside = recoloured({ iron_grey: IRON_GREY, hazard_amber: 0xf2b233 }, Faction.Bathyarch);
    assert.ok(Math.abs(chroma(alone.get('iron_grey')!) - chroma(beside.get('iron_grey')!)) < 1e-6);
  });

  it('fades one name alike whatever else its hull carries', () => {
    // Beside the spore token, which no cladding is authored in since #2280.
    const alone = recoloured({ algae_membrane: 0x1fa67a }, Faction.Pelagia);
    const beside = recoloured({ algae_membrane: 0x1fa67a, spore_pale: 0xe8f0a3 }, Faction.Pelagia);
    assert.ok(
      Math.abs(chroma(alone.get('algae_membrane')!) - chroma(beside.get('algae_membrane')!)) < 1e-6
    );
    assert.ok(chroma(beside.get('spore_pale')!) < chroma(beside.get('algae_membrane')!) / 3);
  });
});

describe("the chart's sprite", () => {
  /** The two calls lightAndCompose makes of a 2D context, kept rather than swallowed. */
  function context(): { ctx: CanvasRenderingContext2D; drawn: () => Uint8ClampedArray } {
    let drawn: Uint8ClampedArray = new Uint8ClampedArray(0);
    const ctx = {
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (image: { data: Uint8ClampedArray }) => void (drawn = image.data),
    } as unknown as CanvasRenderingContext2D;
    return { ctx, drawn: () => drawn };
  }

  it("inks a model sprite's alloy and crystal pixels at the two shares", () => {
    // The Knights' two finishes as authored, and their primary, #8B5CF6: the
    // mix is the primary and a grey, so blue over red is the share of the ink.
    const model = Uint8ClampedArray.of(0xe6, 0xe9, 0xf2, 255, 0x8b, 0x5c, 0xf6, 255);
    const mask = Uint8Array.of(255, 255);
    const { albedo, livery } = inkModelAlbedo(model, model, mask, Faction.Hadron);
    const share = (j: number): number => (livery[j + 2]! - livery[j]!) / (0xf6 - 0x8b);
    assert.ok(Math.abs(share(0) - INK_SHARE_PALE) < 0.02, `alloy wears ${share(0)}`);
    assert.ok(Math.abs(share(4) - INK_SHARE) < 0.02, `crystal wears ${share(4)}`);
    // The relief's albedo is the same livery, scaled by the pixel's own value.
    assert.ok(albedo[0]! < livery[0]! && albedo[4]! < albedo[0]!);
  });

  it("inks a sprite's iron grey pixel at 0.45, bare and under a trim sheet's multiply", () => {
    // The Consortium's primary is #F2B233: red over blue is the share of the ink.
    const share = (albedo: readonly number[], finish: readonly number[]): number => {
      const { livery } = inkModelAlbedo(
        Uint8ClampedArray.of(...albedo, 255),
        Uint8ClampedArray.of(...finish, 255),
        Uint8Array.of(255),
        Faction.Bathyarch
      );
      return (livery[0]! - livery[2]!) / (0xf2 - 0x33);
    };
    const plate = [IRON_GREY >> 16, (IRON_GREY >> 8) & 0xff, IRON_GREY & 0xff];
    const bare = share(plate, plate);
    assert.ok(Math.abs(bare - INK_SHARE_GREY) < 0.02, `plate wears ${bare}`);
    // A sheet at 0.7 in linear light, which is where the albedo pass
    // multiplies; the finish map beside it is the plate bare.
    const under = plate.map((c) => Math.round(255 * linearToSrgb(0.7 * srgbToLinear(c / 255))));
    assert.equal(share(under, plate), bare);
    const amber = [0xf2, 0xb2, 0x33];
    assert.ok(Math.abs(share(amber, amber) - INK_SHARE) < 0.02);
  });

  it("reads a pixel's share off its finish and its value off its albedo, sheet and all", () => {
    // The Knights' alloy, and a seam of their sheet over it at 0.45 in linear
    // light, where the albedo pass multiplies: too dark there to read as pale.
    const alloy = [0xe6, 0xe9, 0xf2] as const;
    const seam = alloy.map((c) => Math.round(255 * linearToSrgb(0.45 * srgbToLinear(c / 255))));
    const finish = Uint8ClampedArray.of(...alloy, 255);
    const albedo = Uint8ClampedArray.of(seam[0]!, seam[1]!, seam[2]!, 255);
    const mask = Uint8Array.of(255);
    const share = (ink: { livery: Uint8ClampedArray }): number =>
      (ink.livery[2]! - ink.livery[0]!) / (0xf6 - 0x8b);
    const read = inkModelAlbedo(albedo, finish, mask, Faction.Hadron);
    assert.ok(Math.abs(share(read) - INK_SHARE_PALE) < 0.02, `the seam wears ${share(read)}`);
    // Read off the albedo, as the sprite did before the finish map, the seam
    // wears the ink a mid-grey steel does.
    const off = inkModelAlbedo(albedo, albedo, mask, Faction.Hadron);
    assert.ok(share(off) > 0.4, `off the albedo the seam wears ${share(off)}`);
    // The seam is still drawn darker than bare alloy: the plates read.
    const bare = inkModelAlbedo(finish, finish, mask, Faction.Hadron);
    assert.ok(read.albedo[2]! / read.livery[2]! < bare.albedo[2]! / bare.livery[2]! - 0.05);
  });

  it("draws a pixel by its own albedo's value, alloy at 0.49 and the Directorate's red at 0.29", () => {
    // No model is put on a register here, so pale alloy already stands 1.7
    // times over a dark navy's brightest finish and takes no lift (#2158).
    const value = (hex: number, faction: Faction): number => {
      const model = Uint8ClampedArray.of(hex >> 16, (hex >> 8) & 0xff, hex & 0xff, 255);
      const { albedo, livery } = inkModelAlbedo(model, model, Uint8Array.of(255), faction);
      return albedo[2]! / livery[2]!;
    };
    const alloy = value(0xe6e9f2, Faction.Hadron);
    const red = value(0x7a1b2e, Faction.Directorate);
    assert.ok(Math.abs(alloy - 0.49) < 0.01, `alloy at ${alloy}`);
    assert.ok(Math.abs(red - 0.29) < 0.01, `red at ${red}`);
    assert.ok(Math.abs(alloy / red - 1.7) < 0.05);
  });

  it('pulls a pixel toward its own livery, not the whole primary, when it is handed one', () => {
    // One flat pixel at the top of the relief, so no rim light and one `lit`.
    const mask = Uint8Array.of(255);
    const albedo = Uint8ClampedArray.of(100, 100, 100, 255);
    const height = Float32Array.of(1);
    const bake = (livery?: Uint8ClampedArray): Uint8ClampedArray => {
      const { ctx, drawn } = context();
      lightAndCompose(ctx, 1, 1, mask, albedo, height, Faction.Hadron, 1, livery);
      return drawn();
    };
    const grey = bake(Uint8ClampedArray.of(120, 120, 120, 255));
    const whole = bake();
    // The albedo is neutral, so what chroma there is came from the pull. The
    // specular term is 235:240:245, three counts of blue over red at most.
    assert.ok(grey[2]! - grey[0]! <= 3, `a grey livery left ${grey[2]! - grey[0]!} of blue`);
    // The Knights' primary is #8B5CF6: the old pull put its blue on every pixel.
    assert.ok(whole[2]! - whole[1]! > 20, 'no livery should still pull toward the primary');
  });
});

describe('the approved models against Block 2b', () => {
  const finishes = approvedFinishes();

  it('reads every navy model', () => assert.ok(finishes.length > 400, `${finishes.length}`));

  it("carries one pale cladding, the Knights' alloy, and none between the two numbers", () => {
    const cladding = finishes.filter((f) => !f.lamp);
    const pale = new Set(cladding.filter((f) => f.authored >= PALE_TO).map((f) => f.name));
    assert.deepEqual([...pale], ['satin_alloy']);
    const between = cladding.filter((f) => f.authored > PALE_FROM && f.authored < PALE_TO);
    assert.deepEqual(
      between.map((f) => `${f.file} ${f.name}`),
      [],
      'a cladding sits on the fade: say in Block 2b what it wears'
    );
  });

  it("fades no navy's primary: the Commune's bone is the palest inked finish, under 0.55", () => {
    // Block 2b's 0.70 row, palest first, each name at one value (rule 3).
    const inked = new Map<string, number>();
    for (const f of finishes) if (!f.lamp && f.authored < PALE_TO) inked.set(f.name, f.authored);
    const palest = [...inked].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 9);
    assert.deepEqual(
      palest.map(([name, authored]) => `${name} ${authored.toFixed(3)}`),
      [
        'growth_ridge 0.539',
        'spore_pod 0.539',
        'hazard_amber 0.510',
        'satin_table 0.469',
        'horn_pale 0.337',
        'algae_membrane 0.290',
        'iron_grey 0.232',
        'satin_crystal 0.198',
        'chitin_hull 0.177',
      ]
    );
    assert.ok(palest[0]![1] < PALE_FROM);
    // The four primaries, as Block 2 gives them: none is pale.
    for (const hex of [0xf2b233, 0x1fa67a, 0x8b5cf6, 0x7a1b2e]) {
      const [r, g, b] = [hex >> 16, (hex >> 8) & 0xff, hex & 0xff] as const;
      assert.equal(inkShare(byteLuminance(r, g, b), byteSaturation(r, g, b)), INK_SHARE);
    }
  });

  it("puts one lamp's base on the fade, the Veil's haze at 0.61 and 1.09 times as bright", () => {
    const between = finishes.filter(
      (f) => f.lamp && f.authored > PALE_FROM && f.authored < PALE_TO
    );
    assert.deepEqual([...new Set(between.map((f) => f.name))], ['spore_haze']);
    assert.ok(Math.abs(inkShare(between[0]!.authored, between[0]!.saturation) - 0.61) < 5e-3);
    const { authored, metalness, roughness } = between[0]!;
    assert.ok(Math.abs(paleLift(authored, metalness, roughness) - 1.09) < 5e-3);
  });

  it('carries the greys, steels and near-blacks of the grey table, each at one share', () => {
    // Block 2b's table: every cladding under 0.65 of saturation, greyest
    // first, with the share its saturation asks for. Rule 3 holds a name to
    // one value, so one line a name.
    const grey = new Map<string, Finish>();
    for (const f of finishes) if (!f.lamp && f.saturation < GREY_FROM) grey.set(f.name, f);
    const rows = [...grey.values()].sort(
      (a, b) => a.saturation - b.saturation || a.name.localeCompare(b.name)
    );
    assert.deepEqual(
      rows.map(
        (f) => `${f.name} ${f.saturation.toFixed(3)} ${inkShare(0, f.saturation).toFixed(2)}`
      ),
      [
        'satin_alloy 0.109 0.45',
        'horn_pale 0.210 0.45',
        'baffle_foam 0.274 0.45',
        'iron_grey 0.284 0.45',
        'growth_ridge 0.332 0.45',
        'spore_pod 0.332 0.45',
        'dull_steel 0.382 0.45',
        'grown_steel 0.459 0.48',
        'hull_black 0.519 0.57',
        'brim_black 0.590 0.66',
        'ground_black 0.590 0.66',
        'shell_black 0.590 0.66',
        'satin_steel 0.607 0.68',
        'satin_table 0.619 0.69',
      ]
    );
    // The pale one wears 0.20 by value, the lesser share.
    for (const f of rows.filter((f) => f.authored >= PALE_TO))
      assert.ok(Math.abs(inkShare(f.authored, f.saturation) - 0.2) < 1e-12, f.name);
    // The rows on the ease are dark, 0.026 linear luminance or under, but for a cut stone's
    // table (#2272), whose share the ease moves by 0.01.
    for (const f of rows.filter((f) => f.saturation > GREY_TO && f.authored < PALE_TO))
      if (f.name === 'satin_table') assert.ok(inkShare(0, f.saturation) > INK_SHARE - 0.012);
      else assert.ok(f.authored <= 0.0265, `${f.name} at ${f.authored}`);
  });

  it("greys no lamp's base and no colour: the rest start at 0.699", () => {
    // Every lamp base and every cladding off the table above: none is under
    // 0.699, so 0.65 sits under them all.
    const rest = finishes.filter((f) => f.lamp || f.saturation >= GREY_FROM);
    const least = rest.reduce((a, b) => (b.saturation < a.saturation ? b : a));
    assert.ok(Math.abs(least.saturation - 0.699) < 5e-4, `${least.name} ${least.saturation}`);
    assert.ok(finishes.filter((f) => f.lamp).every((f) => f.saturation >= GREY_FROM));
  });

  it('puts the pale edge on every Directorate hull and yard, so the hulls share one shell level and the yards another (#2248, #2258)', () => {
    // The register is by rank, so the edge is what puts the shell where it is:
    // a model without one would draw its plates twice as bright as the next.
    const clad = finishes.filter((f) => f.file.endsWith('-directorate.glb') && !f.lamp);
    const files = new Set(clad.map((f) => f.file));
    assert.equal(files.size, 22, [...files].join(' '));
    const edge = clad.find((f) => f.name === 'horn_pale')!.authored;
    // A finish is a draw call more, and three models earn a black with no ribs: the Thurible for
    // its smooth brim (#2268), and two yards for the ground and the rock they stand on (#2258).
    const plain: Record<string, string[]> = {
      'thurible-directorate.glb': ['brim_black'],
      'bio-reactor-directorate.glb': ['brim_black'],
      'vent-tap-directorate.glb': ['ground_black'],
    };
    for (const file of files) {
      const worn = clad.filter((f) => f.file === file);
      const names = new Set(worn.map((f) => f.name));
      for (const name of ['shell_violet', 'shell_black', 'horn_pale'])
        assert.ok(names.has(name), `${file} carries no ${name}`);
      for (const f of worn) assert.equal(f.brightest, edge, `${file}: ${f.name}`);
      // No plate is red, and none wears an older finish.
      const own = ['shell_violet', 'shell_black', 'horn_pale', 'dull_steel', 'biolight_unlit'];
      const others = [...names].filter((name) => !own.includes(name));
      assert.deepEqual(others, plain[file] ?? [], file);
    }
    const drawn = (name: string): number => {
      const { authored } = clad.find((f) => f.name === name)!;
      return CLADDING_CEILING * (0.42 + (0.58 * authored) / edge);
    };
    assert.ok(Math.abs(drawn('shell_violet') - 0.072) < 5e-4);
    assert.ok(Math.abs(drawn('shell_black') - 0.068) < 5e-4);
    // A yard's stand over them by the quarter, which the test of `YARD_LIFT` above holds to the recolour.
    const quarter = YARD_LIFT[Faction.Directorate]!;
    assert.ok(Math.abs(quarter * drawn('shell_violet') - 0.09) < 5e-4);
    assert.ok(Math.abs(quarter * drawn('shell_black') - 0.085) < 5e-4);
  });

  it('leaves nothing glossy on any model of any navy, plate or lamp glass, so with its lights out none burns (#2297, #2323, #2329, #2333)', () => {
    // Seen from low, a flat face mirrors the rig's rim light, which stands 17 degrees up. Shells at
    // 0.5, a pale edge at 0.62 and the lamp glass of all four navies, at 0.4 and under, burned white
    // there with every light out. At `MATTE_TO`, 0.74, a flat plate burns from no side. A lamp's
    // glass is no glossier than its navy's glossiest plate either, so a dark lamp is as dark as what
    // it stands on.
    const models = new Set<string>();
    for (const navy of ['bathyarch', 'pelagia', 'directorate', 'hadron']) {
      const own = finishes.filter((f) => f.file.endsWith(`-${navy}.glb`));
      const files = new Set(own.map((f) => f.file));
      const plate = Math.min(...own.filter((f) => !f.lamp).map((f) => f.roughness));
      const lamps = own.filter((f) => f.lamp);
      assert.deepEqual(new Set(lamps.map((f) => f.file)), files, `${navy}: a model with no lamp`);
      for (const f of own)
        assert.ok(f.roughness >= MATTE_TO, `${f.file} ${f.name}: ${f.roughness}`);
      for (const f of lamps)
        assert.ok(f.roughness >= plate, `${f.file} ${f.name}: ${f.roughness} over ${plate}`);
      for (const file of files) models.add(file);
    }
    assert.equal(models.size, 106);
  });

  it("draws every Commune model's skin at one level, for each carries the pale (#2280)", () => {
    // By rank again: the rings and the seeds are what put the skin where it is.
    const clad = finishes.filter((f) => f.file.endsWith('-pelagia.glb') && !f.lamp);
    const pale = clad.filter((f) => ['growth_ridge', 'spore_pod'].includes(f.name));
    const [{ authored: bone }] = pale as [Finish];
    for (const f of pale) assert.equal(f.authored, bone, `${f.file} ${f.name}`);
    assert.equal(new Set(pale.map((f) => f.file)).size, 28);
    // The Veil's haze is a lamp on its own light, and the one base over the bone.
    for (const f of clad)
      if (!f.file.startsWith('spore-veil')) assert.equal(f.brightest, bone, f.file);
    // Under where pale starts, so it stands on the register: no lift, and bone.
    assert.ok(bone < PALE_FROM);
    const drawn = (name: string, lift = 1): number => {
      const { authored } = clad.find((f) => f.name === name)!;
      return CLADDING_CEILING * (0.42 + (0.58 * authored) / bone) * lift;
    };
    assert.ok(Math.abs(drawn('growth_ridge') - 0.16) < 1e-9);
    // And a skin under the zones by what they take back.
    const { pelagia: lift } = TRIM_SHEET.LIFT;
    assert.ok(Math.abs(drawn('chitin_hull', lift) - 0.1855) < 5e-4);
    assert.ok(Math.abs(drawn('algae_membrane', lift) - 0.2224) < 5e-4);
    assert.ok(Math.abs(drawn('deep_chlorophyll', lift) - 0.1323) < 5e-4);
    assert.ok(Math.abs(drawn('algae_hull', lift) - 0.161) < 5e-4);
  });

  it('leaves no gloss and no metal on what the Commune grew', () => {
    const clad = finishes.filter((f) => f.file.endsWith('-pelagia.glb') && !f.lamp);
    const fitted = clad.filter((f) => f.metalness > 0);
    assert.deepEqual([...new Set(fitted.map((f) => f.name))], ['grown_steel']);
    for (const f of clad) assert.ok(f.roughness >= MATTE_TO, `${f.file} ${f.name}: ${f.roughness}`);
  });

  it('carries the pale cladding as the brightest finish on each model that wears it, matte at 0.144', () => {
    const pale = finishes.filter((f) => !f.lamp && f.authored >= PALE_TO);
    // Every Knights hull and yard (#2258), so a base stands at its ships' level.
    assert.equal(new Set(pale.map((f) => f.file)).size, 28);
    for (const f of pale) {
      assert.equal(f.authored, f.brightest, `${f.file} ${f.name}`);
      assert.ok(f.metalness >= METAL_FROM && f.roughness >= MATTE_TO, `${f.file} sits on the ease`);
      const drawn = CLADDING_CEILING * paleLift(f.authored, f.metalness, f.roughness);
      assert.ok(Math.abs(drawn - 0.144) < 1e-12, f.name);
    }
    // A polished one would stand at 0.24, and nothing in the roster is polished pale metal.
    assert.ok(Math.abs(CLADDING_CEILING * PALE_LIFT - 0.24) < 1e-12);
    assert.ok(Math.abs(paleLift(0.815, 0.85, MATTE_FROM) - PALE_LIFT) < 1e-12);
  });

  it("clads every one of the Knights' hulls and yards in satin, and nothing in anything else (#2258)", () => {
    const knights = finishes.filter((f) => !f.lamp && f.file.endsWith('-hadron.glb'));
    assert.equal(new Set(knights.map((f) => f.file)).size, 28);
    for (const f of knights) {
      assert.match(f.name, /^satin_/, `${f.file} wears ${f.name}`);
      // Matte enough that no flat plate of any of them mirrors a light, dark ones and all.
      assert.ok(f.roughness >= MATTE_TO, `${f.file} ${f.name} at ${f.roughness}`);
    }
  });
});

describe("Block 2b's numbers, as SPEC", () => {
  const finishes = approvedFinishes();
  const doc = readFileSync(new URL('../../../docs/asset-prompts-3d.md', import.meta.url), 'utf8');
  const HELD: Record<string, number> = {
    INK_SHARE,
    INK_SHARE_PALE,
    PALE_FROM,
    PALE_TO,
    PALE_LIFT,
    INK_SHARE_GREY,
    GREY_FROM,
    GREY_TO,
    MATTE_LIFT,
    MATTE_FROM,
    MATTE_TO,
    METAL_FROM,
  };
  // Each section's heading, and the constants its table prints.
  const SECTIONS = [
    [
      '### Chroma falls as value rises — SPEC (#2151)',
      ['INK_SHARE', 'INK_SHARE_PALE', 'PALE_FROM', 'PALE_TO'],
    ],
    ['### A pale finish stands over the register — SPEC (#2158)', ['PALE_LIFT']],
    [
      '### Grey plate wears less of the ink — SPEC (#2158)',
      ['INK_SHARE_GREY', 'GREY_FROM', 'GREY_TO'],
    ],
    [
      "### The Knights' hull finish — SPEC (#2255)",
      ['MATTE_LIFT', 'MATTE_FROM', 'MATTE_TO', 'METAL_FROM'],
    ],
  ] as const;

  /** The rows under one heading of the table that opens with `head`, cell by cell. */
  function table(heading: string, head: string): string[][] {
    const from = doc.indexOf(heading);
    assert.ok(from >= 0, `asset-prompts-3d.md lost "${heading}"`);
    const to = doc.indexOf('\n### ', from + heading.length);
    const lines = doc.slice(from, to).split('\n');
    const at = lines.findIndex((line) => line.startsWith(head));
    assert.ok(at >= 0, `"${heading}" prints no table`);
    const rows: string[][] = [];
    for (const line of lines.slice(at + 2)) {
      if (!line.startsWith('|')) break;
      rows.push(
        line
          .split('|')
          .slice(1, -1)
          .map((cell) => cell.trim().replace(/`/g, ''))
      );
    }
    return rows;
  }

  const printed = (heading: string): [string, number][] =>
    table(heading, '| What | Constant | Value |').map(([, constant, value]) => [
      constant!,
      Number(value),
    ]);

  for (const [heading, owned] of SECTIONS) {
    it(`prints ${owned.join(', ')} as the constants hold them`, () => {
      const rows = printed(heading);
      assert.deepEqual(rows.map(([name]) => name).sort(), [...owned].sort());
      for (const [name, value] of rows)
        assert.equal(value, HELD[name], `${name}: the doc and the constant disagree`);
    });
  }

  it("prints what stands under the Consortium's coats, every number the constant holds (#2296)", () => {
    const COATS = TRIM_SHEET.COATS.bathyarch!;
    const held = (keys: string): (number | string)[] => {
      if (keys.endsWith(' over PAINT')) return [paintFloor(COATS)];
      const [, finish, names] = keys.match(/^(?:FINISH\.(\w+) )?(.+)$/)!;
      const from = (finish ? COATS.FINISH[finish] : COATS) as unknown as Record<string, number>;
      return names!.split(', ').map((name) => from[name]!);
    };
    const rows = table("### The Consortium's hull finish — SPEC (#2296)", '| What |');
    for (const [what, keys, value] of rows) assert.equal(held(keys!).join(', '), value, what);
    // And none it holds is missing, but a stain of nothing and what a finish is or is not.
    const all = rows.flatMap(([, keys]) => held(keys!));
    const { FINISH, ...over } = COATS;
    const numbers = [over, ...Object.values(FINISH)].flatMap((level) => Object.values(level));
    for (const number of numbers) {
      if (number === 0 || typeof number === 'boolean') continue;
      const at = all.indexOf(number);
      assert.ok(at >= 0, `the table is short of ${number}`);
      all.splice(at, 1);
    }
    assert.deepEqual(all, [paintFloor(COATS)]);
  });

  it("prints what a yard's surface and its claddings are drawn at as the constants hold them (#2258)", () => {
    const rows = table("### The yards in their ships' finish — SPEC (#2258)", '| What |');
    assert.deepEqual(
      rows.map(([, name, value]) => [name, value]),
      [
        ["yards in the navy's SURFACE", '3⅓'],
        ['YARD_LIFT', String(YARD_LIFT[Faction.Directorate])],
        ['GROUND_LIFT', String(GROUND_LIFT.ground_black)],
      ]
    );
    assert.deepEqual([...new Set(Object.values(NAVY_YARD_SIZES))], [10 / 3]);
  });

  it("prints the lift under the Commune's sheet as the constant holds it", () => {
    assert.deepEqual(printed("### The Commune's hull finish — SPEC (#2280)"), [
      ['TRIM_SHEET.LIFT.pelagia', TRIM_SHEET.LIFT.pelagia],
    ]);
    // No other navy's sheet takes enough to be given back.
    assert.deepEqual(Object.keys(TRIM_SHEET.LIFT), ['pelagia']);
  });

  /** Every polish one navy's models carry a finish at, as the doc prints it. */
  const worn = (navy: string, name: string): string[] => [
    ...new Set(
      finishes
        .filter((f) => f.name === name && f.file.endsWith(`-${navy}.glb`))
        .map((f) => `${f.metalness}, ${f.roughness}`)
    ),
  ];

  it("prints the Knights' five finishes as the models carry them, and none they replaced is left", () => {
    const rows = table("### The Knights' hull finish — SPEC (#2255)", '| Finish |');
    // The sixth is a cut stone's table: its own section prints it.
    const satin = new Set(finishes.map((f) => f.name).filter((name) => name.startsWith('satin_')));
    assert.ok(satin.delete('satin_table'));
    assert.deepEqual(rows.map(([name]) => name).sort(), [...satin].sort());
    for (const [name, polish, replaced] of rows) {
      assert.deepEqual(worn('hadron', name!), [polish], name);
      const old = [...replaced!.matchAll(/([a-z]+(?:_[a-z]+)+) [\d.]+, [\d.]+/g)].map((m) => m[1]!);
      assert.ok(old.length > 0, `${name} says nothing of what it replaced`);
      for (const gone of old) assert.deepEqual(worn('hadron', gone), [], `${gone} is back`);
    }
  });

  it("prints a cut stone's table as the hulls that wear it carry it (#2272)", () => {
    const from = doc.indexOf("### The Knights' cut — SPEC (#2272)");
    const cut = doc.slice(from, doc.indexOf('\n### ', from + 1)).replace(/\s+/g, ' ');
    const said = cut.match(
      /`satin_table`: the crystal-glow hex .* at metalness ([\d.]+) and roughness ([\d.]+)\./
    );
    assert.ok(said, 'the section no longer says how the table is finished');
    assert.deepEqual(worn('hadron', 'satin_table'), [`${said[1]}, ${said[2]}`]);
    // The token's hex, and no light: the glow is a lamp's alone (gate 3).
    const { r, g, b } = new Color('#C9A6FF');
    for (const f of finishes.filter((f) => f.name === 'satin_table')) {
      assert.equal(f.lamp, false, f.file);
      assert.ok(Math.abs(f.authored - linearLuminance(r, g, b)) < 1e-3, f.file);
    }
  });

  /** Each `name | base colour | polish` row, against what the navy's models carry. */
  const holds = (navy: string, rows: string[][]) => {
    for (const [name, base, polish] of rows) {
      assert.deepEqual(worn(navy, name!), [polish], name);
      const { r, g, b } = new Color(base);
      const { authored } = finishes.find(
        (f) => f.name === name && f.file.endsWith(`-${navy}.glb`)
      )!;
      assert.ok(Math.abs(authored - linearLuminance(r, g, b)) < 1e-3, `${name} at ${authored}`);
    }
  };

  it("prints the Directorate's four finishes as the models carry them", () => {
    const rows = table("### The Directorate's hull finish — SPEC (#2248)", '| Finish |');
    assert.deepEqual(
      rows.map(([name]) => name),
      ['shell_violet', 'shell_black', 'horn_pale', 'dull_steel']
    );
    holds('directorate', rows);
  });

  it("prints the glass of three navies' lamps, every one their models carry (#2329, #2333)", () => {
    // The Consortium's stands in its finish table, below. The Directorate's prints a dark lamp too.
    for (const [navy, heading, dark] of [
      ['directorate', "### The Directorate's hull finish — SPEC (#2248)", ['biolight_unlit']],
      ['pelagia', "### The Commune's hull finish — SPEC (#2280)", []],
      ['hadron', "### The Knights' hull finish — SPEC (#2255)", []],
    ] as [string, string, string[]][]) {
      const rows = table(heading, "| A lamp's glass |");
      const lamps = finishes.filter((f) => f.lamp && f.file.endsWith(`-${navy}.glb`));
      assert.deepEqual(
        rows.map(([name]) => name).sort(),
        [...new Set(lamps.map((f) => f.name)), ...dark].sort()
      );
      holds(navy, rows);
    }
  });

  it("prints the Commune's ten finishes, every cladding its models carry", () => {
    const rows = table("### The Commune's hull finish — SPEC (#2280)", '| Finish |');
    const clad = finishes.filter((f) => !f.lamp && f.file.endsWith('-pelagia.glb'));
    assert.deepEqual(
      rows.map(([name]) => name).sort(),
      [...new Set(clad.map((f) => f.name))].sort()
    );
    holds('pelagia', rows);
  });

  it("prints the Consortium's finishes and its lamps' glass, every one its models carry (#2323)", () => {
    const rows = table("### The Consortium's hull finish — SPEC (#2296)", '| Finish |');
    const own = finishes.filter((f) => f.file.endsWith('-bathyarch.glb'));
    assert.deepEqual(
      rows.map(([name]) => name).sort(),
      [...new Set(own.map((f) => f.name))].sort()
    );
    holds('bathyarch', rows);
  });
});
