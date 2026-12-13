/**
 * A navy's pale finishes fade toward neutral (docs/asset-prompts-3d.md, Block
 * 2b, "Chroma falls as value rises"): a cladding wears a share of its navy's
 * ink by the value its finish was authored at, and neutral for the rest at
 * the same luminance. Held here: the curve's two ends as the doc states them,
 * that the fade never moves the register in any palette,
 * that a real recolour gives alloy less ink than crystal and the same name
 * the same share whatever else is on the hull, and the doc's table against
 * every approved model, so a new finish between the two numbers is a call
 * made in the open rather than a colour nobody chose.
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
  PALE_TO,
  byteLuminance,
  claddingInk,
  inkShare,
  linearLuminance,
} from '../src/game/claddingInk.ts';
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

/** Every material of every approved navy model: name, lamp or cladding, authored luminance. */
function approvedFinishes(): { file: string; name: string; lamp: boolean; authored: number }[] {
  const out = [];
  for (const file of readdirSync(MODELS)) {
    if (!NAVIES.some((navy) => file.endsWith(`-${navy}.glb`))) continue;
    const bytes = readFileSync(new URL(file, MODELS));
    const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
    for (const m of json.materials ?? []) {
      const [r, g, b] = m.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1];
      out.push({
        file,
        name: m.name as string,
        lamp: m.emissiveFactor !== undefined,
        authored: linearLuminance(r, g, b),
      });
    }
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
    // The register is still the rank's: the alloy is the model's brightest.
    assert.ok(Math.abs(lum(got.get('pale_alloy')!) - CLADDING_CEILING) < 1e-6);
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

  it("leaves every navy's own colour whole: hazard amber is the palest, under 0.55", () => {
    const inked = finishes.filter((f) => !f.lamp && f.authored < PALE_TO);
    const palest = inked.reduce((a, b) => (b.authored > a.authored ? b : a));
    assert.equal(palest.name, 'hazard_amber');
    assert.ok(Math.abs(palest.authored - 0.51) < 1e-3 && palest.authored < PALE_FROM);
  });

  it("puts one lamp's base on the fade, the Veil's haze at 0.61", () => {
    const between = finishes.filter(
      (f) => f.lamp && f.authored > PALE_FROM && f.authored < PALE_TO
    );
    assert.deepEqual([...new Set(between.map((f) => f.name))], ['spore_haze']);
    assert.ok(Math.abs(inkShare(between[0]!.authored) - 0.61) < 5e-3);
  });
});
