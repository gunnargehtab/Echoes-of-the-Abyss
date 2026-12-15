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
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial } from 'three';
import { Faction, UnitKind } from '@echoes/shared';
import {
  INK_SHARE,
  INK_SHARE_PALE,
  PALE_FROM,
  PALE_LIFT,
  PALE_TO,
  byteLuminance,
  claddingInk,
  inkShare,
  linearLuminance,
  paleLift,
} from '../src/game/claddingInk.ts';
import { inkModelAlbedo, lightAndCompose } from '../src/game/bake.ts';
import { CLADDING_CEILING, buildTemplate } from '../src/game/rosterModels.ts';
import { ACTIVE_PALETTE, PALETTES } from '../src/game/palette.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
const NAVIES = ['bathyarch', 'pelagia', 'directorate', 'hadron'] as const;
const FACTIONS = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];

const lum = (c: Color): number => linearLuminance(c.r, c.g, c.b);

/** How far a colour stands off neutral, as a fraction of its own luminance: 0 is grey. */
function chroma(c: Color): number {
  return (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / lum(c);
}

/** A hull of named finishes, each a box, as a GLB's materials arrive. */
function hull(finishes: Record<string, number>): Group {
  const root = new Group();
  for (const [name, hex] of Object.entries(finishes)) {
    const material = new MeshStandardMaterial({ color: hex });
    material.name = name;
    root.add(new Mesh(new BoxGeometry(10, 2, 4), material));
  }
  return root;
}

function recoloured(finishes: Record<string, number>, faction: Faction): Map<string, Color> {
  const out = new Map<string, Color>();
  buildTemplate(hull(finishes), { unit: UnitKind.Corvette, faction }).root.traverse((o) => {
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
  /** The authored luminance of the brightest material on its model, which is what the register ranks by. */
  brightest: number;
}

/** Every material of every approved navy model: name, lamp or cladding, authored luminance. */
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
    for (const authored of [0, 0.051, 0.51, PALE_FROM]) assert.equal(inkShare(authored), 0.7);
    for (const authored of [PALE_TO, 0.815, 1])
      assert.ok(Math.abs(inkShare(authored) - 0.2) < 1e-12);
  });

  it('only falls as the finish gets paler', () => {
    let last = inkShare(0);
    for (let authored = 0.01; authored <= 1; authored += 0.01) {
      const share = inkShare(authored);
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
        for (const authored of [0, 0.3, 0.6, 0.7, 0.9]) {
          const got = claddingInk(new Color(), ink, authored, CLADDING_CEILING);
          const what = `${palette.name} ${Faction[faction]} at ${authored}`;
          assert.ok(Math.abs(lum(got) - CLADDING_CEILING) < 1e-9, `${what}: the register moved`);
          // The ink's own chroma, by the share: nothing else is mixed in.
          assert.ok(Math.abs(chroma(got) - inkShare(authored) * chroma(ink)) < 1e-9, what);
        }
      }
  });

  it('gives no chroma to an ink that has none', () => {
    const got = claddingInk(new Color(), new Color(0x000000), 0.2, 0.1);
    assert.deepEqual([got.r, got.g, got.b], [0.1, 0.1, 0.1]);
  });
});

describe('the lift of a pale finish', () => {
  it('is 1 up to 0.55 of authored luminance and 1.5 from 0.80, as Block 2b states', () => {
    assert.equal(PALE_LIFT, 1.5);
    for (const authored of [0, 0.051, 0.51, PALE_FROM]) assert.equal(paleLift(authored), 1);
    for (const authored of [PALE_TO, 0.815, 1])
      assert.ok(Math.abs(paleLift(authored) - 1.5) < 1e-12);
  });

  it('rises by the measure the share falls by, so a finish cannot gain value and keep its ink', () => {
    for (let authored = 0; authored <= 1; authored += 0.01) {
      const lifted = (paleLift(authored) - 1) / (PALE_LIFT - 1);
      const faded = (INK_SHARE - inkShare(authored)) / (INK_SHARE - INK_SHARE_PALE);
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

  it("draws the Clarion's alloy at 1.5 times the register and moves nothing else on it", () => {
    // The Clarion's three claddings as authored. Block 2b: alloy at 0.24, its
    // crystal still at 0.090, so 2.7 times over it where it stood 1.8.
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

  it("leaves a navy with no pale finish on the ceiling: the Directorate's red", () => {
    const got = recoloured({ chitin_red: 0x7a1b2e, trench_black: 0x0a0710 }, Faction.Directorate);
    assert.ok(Math.abs(lum(got.get('chitin_red')!) - CLADDING_CEILING) < 1e-6);
  });

  it("keeps a hull's brightest finish in its ink when that finish is not pale", () => {
    // The Directorate's red is the brightest thing on every shell it has, at
    // 0.051: a fade by rank on the model would grey it.
    const got = recoloured({ chitin_red: 0x7a1b2e, trench_black: 0x0a0710 }, Faction.Directorate);
    const red = new Color(ACTIVE_PALETTE.faction[Faction.Directorate].primary);
    assert.ok(Math.abs(chroma(got.get('chitin_red')!) - 0.7 * chroma(red)) < 1e-6);
  });

  it('fades one name alike whatever else its hull carries', () => {
    const alone = recoloured({ algae_membrane: 0x1fa67a }, Faction.Pelagia);
    const beside = recoloured({ algae_membrane: 0x1fa67a, spore_pod: 0xe8f0a3 }, Faction.Pelagia);
    assert.ok(
      Math.abs(chroma(alone.get('algae_membrane')!) - chroma(beside.get('algae_membrane')!)) < 1e-6
    );
    assert.ok(chroma(beside.get('spore_pod')!) < chroma(beside.get('algae_membrane')!) / 3);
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
    const { albedo, livery } = inkModelAlbedo(model, Uint8Array.of(255, 255), Faction.Hadron);
    const share = (j: number): number => (livery[j + 2]! - livery[j]!) / (0xf6 - 0x8b);
    assert.ok(Math.abs(share(0) - INK_SHARE_PALE) < 0.02, `alloy wears ${share(0)}`);
    assert.ok(Math.abs(share(4) - INK_SHARE) < 0.02, `crystal wears ${share(4)}`);
    // The relief's albedo is the same livery, scaled by the pixel's own value.
    assert.ok(albedo[0]! < livery[0]! && albedo[4]! < albedo[0]!);
  });

  it("draws a pixel by its own albedo's value, alloy at 0.49 and the Directorate's red at 0.29", () => {
    // No model is put on a register here, so pale alloy already stands 1.7
    // times over a dark navy's brightest finish and takes no lift (#2158).
    const value = (hex: number, faction: Faction): number => {
      const model = Uint8ClampedArray.of(hex >> 16, (hex >> 8) & 0xff, hex & 0xff, 255);
      const { albedo, livery } = inkModelAlbedo(model, Uint8Array.of(255), faction);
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

  it('carries three pale claddings and none between the two numbers', () => {
    const cladding = finishes.filter((f) => !f.lamp);
    const pale = new Set(cladding.filter((f) => f.authored >= PALE_TO).map((f) => f.name));
    assert.deepEqual([...pale].sort(), ['alloy_white', 'pale_alloy', 'spore_pod']);
    const between = cladding.filter((f) => f.authored > PALE_FROM && f.authored < PALE_TO);
    assert.deepEqual(
      between.map((f) => `${f.file} ${f.name}`),
      [],
      'a cladding sits on the fade: say in Block 2b what it wears'
    );
  });

  it("fades no navy's primary: hazard amber is the palest inked finish, under 0.55", () => {
    // Block 2b's 0.70 row, palest first, each name at one value (rule 3).
    const inked = new Map<string, number>();
    for (const f of finishes) if (!f.lamp && f.authored < PALE_TO) inked.set(f.name, f.authored);
    const palest = [...inked].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6);
    assert.deepEqual(
      palest.map(([name, authored]) => `${name} ${authored.toFixed(3)}`),
      [
        'hazard_amber 0.510',
        'algae_hull 0.290',
        'algae_membrane 0.290',
        'alloy_dim 0.277',
        'iron_grey 0.232',
        'resonance_crystal 0.198',
      ]
    );
    assert.ok(palest[0]![1] < PALE_FROM);
    // The four primaries, as Block 2 gives them: none is pale.
    for (const hex of [0xf2b233, 0x1fa67a, 0x8b5cf6, 0x7a1b2e])
      assert.equal(inkShare(byteLuminance(hex >> 16, (hex >> 8) & 0xff, hex & 0xff)), INK_SHARE);
  });

  it("puts one lamp's base on the fade, the Veil's haze at 0.61 and 1.09 times as bright", () => {
    const between = finishes.filter(
      (f) => f.lamp && f.authored > PALE_FROM && f.authored < PALE_TO
    );
    assert.deepEqual([...new Set(between.map((f) => f.name))], ['spore_haze']);
    assert.ok(Math.abs(inkShare(between[0]!.authored) - 0.61) < 5e-3);
    assert.ok(Math.abs(paleLift(between[0]!.authored) - 1.09) < 5e-3);
  });

  it('carries every pale cladding as the brightest finish on its model, so each stands at 0.24', () => {
    const pale = finishes.filter((f) => !f.lamp && f.authored >= PALE_TO);
    assert.ok(pale.length > 40, `${pale.length}`);
    for (const f of pale) assert.equal(f.authored, f.brightest, `${f.file} ${f.name}`);
    assert.ok(Math.abs(CLADDING_CEILING * PALE_LIFT - 0.24) < 1e-12);
  });
});
