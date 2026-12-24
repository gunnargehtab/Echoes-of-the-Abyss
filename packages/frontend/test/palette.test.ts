/**
 * The four palettes of docs/ui-ux.md §11, checked the only way a palette can
 * honestly be checked: by simulating the deficiency each one exists for and
 * measuring whether the colours that must stay apart actually stay apart.
 *
 * A test that only asserted "the table has four factions in it" would pass on
 * any four hexes, including four that a deuteranope sees as one. So this file
 * carries a dichromat simulation and a CIE76 ΔE, and every threshold below is
 * a perceptual distance rather than a shape assertion. The simulation is the
 * standard LMS projection: Viénot, Brettel & Mollon (1999) for the red-green
 * pair, and Brettel, Viénot & Mollon (1997) for tritanopia.
 *
 * ΔE76 rules of thumb: under 2 is invisible, ~10 is "a shade of the same
 * colour", 25+ is unambiguously a different colour at a glance. The floors here
 * are set from what these palettes actually achieve with margin, and the
 * baseline every one of them beats is the *standard* palette measured under the
 * same deficiency — which is the whole claim: these tables are not a different
 * aesthetic, they are a measurable improvement for the eye they are for.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Biome, Faction, ResolutionTier, ResourceKind, TERRAIN_LIFT } from '@echoes/shared';
import {
  BIOME_COLOR,
  depthShade,
  COMB_LIGHT,
  JELLY_LANTERN,
  PALETTE_LABEL,
  PALETTE_NAMES,
  PALETTES,
  paletteFor,
  setActivePalette,
  reliefShade,
  reliefTextureGain,
  scaleRgb,
  TIER_STYLE,
  UI,
  WORLD_LIGHT,
  sigColor,
  type Palette,
  type PaletteName,
  type WorldLightFamily,
} from '../src/game/palette.ts';
import {
  BIOME_RELIEF,
  detailM,
  ROCK_RELIEF,
  SEABED_PX_PER_CELL,
  seabedSeed,
} from '../src/game/seabed.ts';

// --- The simulation ---------------------------------------------------------

type Deficiency = 'deuteranopia' | 'protanopia' | 'tritanopia' | 'none';

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

type Rgb = [number, number, number];

const linearOf = (hex: number): Rgb => [
  srgbToLinear(((hex >> 16) & 0xff) / 255),
  srgbToLinear(((hex >> 8) & 0xff) / 255),
  srgbToLinear((hex & 0xff) / 255),
];

/** The display's white as cone responses: the rows of `simulateLinear`'s matrix, summed. */
const WHITE_LMS: Rgb = [
  17.8824 + 43.5161 + 4.11935,
  3.45565 + 27.1554 + 3.86714,
  0.0299566 + 0.184309 + 1.46709,
];

/**
 * One half of a tritanope's world, as `S = a·L + b·M`: the plane through the
 * neutral axis and one hue this eye sees as a trichromat does.
 *
 * Brettel, Viénot & Mollon (1997) fold the missing cone onto two half-planes
 * hinged on the neutral axis, each through an anchor: 485 nm, a blue-green,
 * and 660 nm, a red. The 1999 paper's one plane serves the red-green pair
 * because their two halves are nearly one. A tritanope's are not, and it
 * gives none for this eye. The neutral axis is the display's white here, as
 * it is for the two planes below, so a grey stays a grey.
 *
 * The argument is the CIE 1931 observer's response at the anchor's wavelength, and
 * the cone responses are Smith and Pokorny's fundamentals as the 1999 paper
 * scales them, the ones its display matrix below is built from. Only the
 * ratios matter: the plane passes through black.
 */
function tritanHalf([X, Y, Z]: Rgb): readonly [number, number] {
  const L = 0.15514 * X + 0.54312 * Y - 0.03286 * Z;
  const M = -0.15514 * X + 0.45684 * Y + 0.03286 * Z;
  const S = 0.01608 * Z;
  const [wl, wm, ws] = WHITE_LMS;
  // The plane's normal is white × anchor; solved for S.
  const nS = wl * M - wm * L;
  return [-(wm * S - ws * M) / nS, -(ws * L - wl * S) / nS];
}
/** The half that holds the reds and yellows: less M to its L than white has. */
const TRITAN_LONG = tritanHalf([0.1649, 0.061, 0]);
/** The half that holds the greens and blues. */
const TRITAN_SHORT = tritanHalf([0.05795, 0.1693, 0.6162]);

/**
 * What a dichromat sees, as linear RGB.
 *
 * Convert to LMS, put the missing cone's response where the other two say a
 * colour this eye can see would have it, convert back. The red-green pair is
 * Viénot, Brettel & Mollon (1999), on its display matrix; tritanopia is the
 * 1997 paper's two half-planes in the same cone space (#1905).
 */
function simulateLinear([r, g, b]: Rgb, kind: Deficiency): Rgb {
  let L = 17.8824 * r + 43.5161 * g + 4.11935 * b;
  let M = 3.45565 * r + 27.1554 * g + 3.86714 * b;
  let S = 0.0299566 * r + 0.184309 * g + 1.46709 * b;

  if (kind === 'protanopia') L = 2.02344 * M - 2.52581 * S;
  else if (kind === 'deuteranopia') M = 0.494207 * L + 1.24827 * S;
  else if (kind === 'tritanopia') {
    const [perL, perM] = M * WHITE_LMS[0] < L * WHITE_LMS[1] ? TRITAN_LONG : TRITAN_SHORT;
    S = perL * L + perM * M;
  }

  return [
    0.0809444479 * L + -0.130504409 * M + 0.116721066 * S,
    -0.0102485335 * L + 0.0540193266 * M + -0.113614708 * S,
    -0.000365296938 * L + -0.00412161469 * M + 0.693511405 * S,
  ];
}

const simulate = (hex: number, kind: Deficiency): Rgb => simulateLinear(linearOf(hex), kind);

/** CIELAB, D65. */
function lab(linear: [number, number, number]): [number, number, number] {
  const [r, g, b] = linear.map((c) => Math.min(1, Math.max(0, c))) as [number, number, number];
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}

/** How far apart two inks look to an eye with `kind`. */
function deltaE(a: number, b: number, kind: Deficiency): number {
  const [l1, a1, b1] = lab(simulate(a, kind));
  const [l2, a2, b2] = lab(simulate(b, kind));
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/** Perceived lightness, for the "nothing disappears into the water" check. */
function lightness(hex: number, kind: Deficiency): number {
  return lab(simulate(hex, kind))[0];
}

/** WCAG contrast ratio between two inks, as the eye `kind` receives them. */
function contrast(a: number, b: number, kind: Deficiency): number {
  const y = (hex: number) => {
    const [r, g, bl] = simulate(hex, kind).map((c) => Math.min(1, Math.max(0, c))) as [
      number,
      number,
      number,
    ];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [y(a), y(b)].sort((m, n) => n - m) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// --- What the palettes hold -------------------------------------------------

const FACTIONS = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
const FACTION_NAME: Record<Faction, string> = {
  [Faction.Bathyarch]: 'Bathyarch',
  [Faction.Pelagia]: 'Pelagia',
  [Faction.Directorate]: 'Directorate',
  [Faction.Hadron]: 'Hadron',
};
const TIERS = [
  ResolutionTier.Contact,
  ResolutionTier.Bearing,
  ResolutionTier.Classification,
  ResolutionTier.Track,
] as const;

/** Which eye each palette is drawn for. */
const FOR: Record<PaletteName, Deficiency> = {
  standard: 'none',
  deuteranopia: 'deuteranopia',
  protanopia: 'protanopia',
  tritanopia: 'tritanopia',
};

/**
 * Every pair the palette is *responsible* for, as (label, a, b).
 *
 * Deliberately not "every pair of colours in the table". Three pairs are
 * identical or near-identical by design and asserting on them would be
 * asserting the design is wrong:
 *
 * - **Nodules and Bathyarch's primary are the same ink** in every palette. Ore
 *   is what the Consortium is about; the standard palette makes them equal too.
 * - **Threat and the Tier-4 track ink** are both the hot end of the same ramp,
 *   and a track is drawn with one as fill and the other as outline.
 * - **Fauna and Bathyarch's accent** are both deliberately neutral — the accent
 *   is iron cladding, and it is only ever a hairline stroke around a hull whose
 *   fill is the faction's primary.
 */
function pairsOf(p: Palette): Array<[string, number, number]> {
  const out: Array<[string, number, number]> = [];

  for (let i = 0; i < FACTIONS.length; i++) {
    for (let j = i + 1; j < FACTIONS.length; j++) {
      const a = p.faction[FACTIONS[i]!]!;
      const b = p.faction[FACTIONS[j]!]!;
      const names = `${FACTION_NAME[FACTIONS[i]!]}/${FACTION_NAME[FACTIONS[j]!]}`;
      out.push([`faction ${names} primary`, a.primary, b.primary]);
      out.push([`faction ${names} accent`, a.accent, b.accent]);
    }
  }
  for (let i = 0; i < TIERS.length - 1; i++) {
    out.push([`tier ${i + 1}->${i + 2}`, p.tier[TIERS[i]!].color, p.tier[TIERS[i + 1]!].color]);
  }
  out.push(['tier 1 vs tier 4', p.tier[TIERS[0]!].color, p.tier[TIERS[3]!].color]);
  out.push(['sig low/mid', p.ui.sigLow, p.ui.sigMid]);
  out.push(['sig mid/high', p.ui.sigMid, p.ui.sigHigh]);
  out.push(['sig low/high', p.ui.sigLow, p.ui.sigHigh]);
  out.push([
    'nodule/crystal',
    p.resource[ResourceKind.Nodule],
    p.resource[ResourceKind.ResonanceCrystal],
  ]);
  out.push(['friendly/threat', p.ui.friendly, p.ui.threat]);
  for (const faction of FACTIONS) {
    out.push([`fauna/${FACTION_NAME[faction]}`, p.fauna, p.faction[faction]!.primary]);
  }
  return out;
}

/** The floor each kind of pair has to clear, by label prefix. */
function floorFor(label: string): number {
  if (label.startsWith('faction')) return 30;
  if (label === 'tier 1 vs tier 4') return 60;
  // Adjacent tiers are allowed to be close, and are: the standard palette puts
  // Tier 1 and Tier 2 17.5 dE apart to a normal eye, on purpose. The scale is
  // read from size, alpha and edge hardness before colour, so this floor only
  // has to catch a step collapsing to nothing — and every replacement palette
  // in fact widens these to 20-23.
  if (label.startsWith('tier')) return 15;
  if (label.startsWith('sig')) return 25;
  if (label === 'nodule/crystal') return 40;
  if (label === 'friendly/threat') return 40;
  // Fauna against a navy. The standard palette only just clears this — its cold
  // organic green sits 16.2 dE from Pelagia's algae teal to a *normal* eye, and
  // closer than that to every dichromat one — which is why the module's claim
  // that fauna is "distinct from every faction palette" leans on the organic
  // silhouette rather than on the hue. The three replacement palettes clear it
  // by 25 or more, which is the improvement this file exists to hold in place.
  return 15;
}

// --- The tests --------------------------------------------------------------

/**
 * The simulation itself, held to what a dichromat is. Every floor below is
 * only as good as the eye that measures it: until #1905 the tritanope here
 * could not tell red from green, which is the one axis that eye keeps.
 */
describe('the simulated eyes', () => {
  const EYES = ['deuteranopia', 'protanopia', 'tritanopia'] as const;
  /** The cone each eye lacks, as the linear-RGB step that moves that cone alone. */
  const MISSING: Record<(typeof EYES)[number], Rgb> = {
    protanopia: [0.0809444479, -0.0102485335, -0.000365296938],
    deuteranopia: [-0.130504409, 0.0540193266, -0.00412161469],
    tritanopia: [0.116721066, -0.113614708, 0.693511405],
  };
  /** A spread of colours inside the display's gamut, greys among them. */
  const SAMPLES: Rgb[] = [];
  for (const r of [0.05, 0.4, 0.9]) {
    for (const g of [0.05, 0.4, 0.9]) {
      for (const b of [0.05, 0.4, 0.9]) SAMPLES.push([r, g, b]);
    }
  }
  const apart = (p: Rgb, q: Rgb) => Math.max(...p.map((c, i) => Math.abs(c - q[i]!)));

  it('a tritanope keeps red from green, the axis that eye has left (#1905)', () => {
    const [redR, redG] = simulate(0xff0000, 'tritanopia');
    const [greenR, greenG] = simulate(0x00ff00, 'tritanopia');
    assert.ok(redR - redG > 0.5, `red reaches a tritanope as r ${redR}, g ${redG}`);
    assert.ok(greenG - greenR > 0.5, `green reaches a tritanope as r ${greenR}, g ${greenG}`);
  });

  it('each eye loses its own cone and nothing else', () => {
    for (const eye of EYES) {
      for (const sample of SAMPLES) {
        const seen = simulateLinear(sample, eye);
        // What the eye sees, it sees the same when shown it again.
        assert.ok(apart(simulateLinear(seen, eye), seen) < 1e-4, `${eye} moves ${sample} twice`);
        // Two lights that differ only in the missing cone are one light.
        const twin = sample.map((c, i) => c + 0.2 * MISSING[eye][i]!) as Rgb;
        assert.ok(apart(simulateLinear(twin, eye), seen) < 1e-4, `${eye} tells ${sample} apart`);
      }
      // And a grey is a grey: the neutral axis is every plane's hinge.
      for (const grey of [0.02, 0.2, 0.5, 1]) {
        const seen = simulateLinear([grey, grey, grey], eye);
        assert.ok(apart(seen, [grey, grey, grey]) < 1e-4, `${eye} tints a ${grey} grey`);
      }
    }
  });
});

describe('the palette tables', () => {
  it('ships exactly the four palettes §11 names, each labelled', () => {
    assert.deepEqual([...PALETTE_NAMES], ['standard', 'deuteranopia', 'protanopia', 'tritanopia']);
    for (const name of PALETTE_NAMES) {
      assert.equal(PALETTES[name].name, name, `${name} knows its own name`);
      assert.ok(PALETTE_LABEL[name].length > 0, `${name} has a label for the settings screen`);
    }
  });

  it('defines every ink, as a 24-bit colour', () => {
    for (const name of PALETTE_NAMES) {
      const p = PALETTES[name];
      const inks: Array<[string, number]> = [
        ...FACTIONS.flatMap((f): Array<[string, number]> => [
          [`${FACTION_NAME[f]}.primary`, p.faction[f].primary],
          [`${FACTION_NAME[f]}.accent`, p.faction[f].accent],
          [`${FACTION_NAME[f]}.glow`, p.faction[f].glow],
          [`${FACTION_NAME[f]}.consoleAccent`, p.faction[f].consoleAccent],
        ]),
        ...TIERS.map((t): [string, number] => [`tier ${t}`, p.tier[t].color]),
        ['nodule', p.resource[ResourceKind.Nodule]],
        ['crystal', p.resource[ResourceKind.ResonanceCrystal]],
        ['fauna', p.fauna],
        ['lantern', p.lantern],
        ['comb', p.comb],
        ...Object.entries(p.worldLight).map(([k, v]): [string, number] => [`worldLight.${k}`, v]),
        ...Object.entries(p.ui).map(([k, v]): [string, number] => [`ui.${k}`, v]),
      ];
      for (const [what, ink] of inks) {
        assert.ok(
          Number.isInteger(ink) && ink >= 0 && ink <= 0xffffff,
          `${name}.${what} is a colour, got ${String(ink)}`
        );
      }
    }
  });

  it('never re-encodes a tier — only its ink moves', () => {
    // The fidelity encoding is size, alpha and edge hardness, and it is what
    // makes the whole scale survive any colour vision deficiency in the first
    // place. A palette that touched it would be changing the Asymmetric
    // Fidelity Law rather than recolouring it.
    for (const name of PALETTE_NAMES) {
      for (const tier of TIERS) {
        const mine = PALETTES[name].tier[tier];
        const standard = PALETTES.standard.tier[tier];
        assert.equal(mine.alpha, standard.alpha, `${name} tier ${tier} alpha`);
        assert.equal(mine.radius, standard.radius, `${name} tier ${tier} radius`);
        assert.equal(mine.label, standard.label, `${name} tier ${tier} label`);
      }
    }
  });

  it('keeps chrome identical across all four — a bevel is not information', () => {
    for (const name of PALETTE_NAMES) {
      const { ui } = PALETTES[name];
      for (const key of [
        'background',
        'glass',
        'glassStroke',
        'accent',
        'text',
        'textDim',
      ] as const) {
        assert.equal(ui[key], PALETTES.standard.ui[key], `${name} moved chrome ${key}`);
      }
    }
  });
});

describe('what each palette is for', () => {
  // None, in any palette. Tritanopia's tables were drawn against an eye with
  // no red-green axis (#1905), and the eye that replaced it found the ore's
  // bone white 37.8 dE from the crystal's blue, under their 40. The crystal
  // moved to the nearest blue on an even-valued grid that clears it by 1 dE
  // or more, at 41.2 (#1914). The slot stays, so a miss a palette has to keep
  // is pinned here by name.
  const PAIR_MISSES: Partial<Record<PaletteName, string[]>> = {};
  for (const name of PALETTE_NAMES) {
    const kind = FOR[name];

    it(`${name}: every pair it owns stays apart under ${kind}, bar the recorded misses`, () => {
      const under: string[] = [];
      const measured: string[] = [];
      for (const [label, a, b] of pairsOf(PALETTES[name])) {
        const d = deltaE(a, b, kind);
        const floor = floorFor(label);
        if (d >= floor) continue;
        under.push(label);
        measured.push(`${label} is ${d.toFixed(1)} dE under ${kind}, needs ${floor}`);
      }
      assert.deepEqual(under, PAIR_MISSES[name] ?? [], `${name}: ${measured.join('; ')}`);
    });
  }

  // docs/style-neon-noir.md, "Life's own light at High": a drifting jelly's
  // lantern is world light, and the first world light a palette owned, because
  // one pink cannot stand clear of every navy for every eye (#1837). To the
  // eye its palette serves it is no navy's ink, no contact tier, neither of
  // the chrome's neons and not the violet the doc reserves for the
  // unresolved, by the floor an information ink keeps.
  const LANTERN_FLOOR = 25;
  /** `neon-violet`, docs/style-neon-noir.md: the Mouth's, drawn by the menu's CSS token. */
  const NEON_VIOLET = 0x8b5cf6;
  /** The inks life's own light stands clear of: a palette's agents, tiers and neons. */
  const agentsOf = (p: Palette): Array<[string, number]> => [
    ...FACTIONS.flatMap((f): Array<[string, number]> => [
      [`${FACTION_NAME[f]} primary`, p.faction[f].primary],
      [`${FACTION_NAME[f]} accent`, p.faction[f].accent],
      [`${FACTION_NAME[f]} glow`, p.faction[f].glow],
      [`${FACTION_NAME[f]} console accent`, p.faction[f].consoleAccent],
    ]),
    ...TIERS.map((t): [string, number] => [`tier ${t}`, p.tier[t].color]),
    ['neon magenta', p.ui.glassStroke],
    ['neon cyan', p.ui.accent],
    ['neon violet', NEON_VIOLET],
  ];
  for (const name of PALETTE_NAMES) {
    const kind = FOR[name];
    it(`${name}: a jelly's lantern is no navy's, no contact's and no neon under ${kind}`, () => {
      const p = PALETTES[name];
      for (const [what, ink] of agentsOf(p)) {
        const d = deltaE(p.lantern, ink, kind);
        assert.ok(
          d >= LANTERN_FLOOR,
          `${name}: the lantern is ${d.toFixed(1)} dE from ${what} under ${kind}, needs ${LANTERN_FLOOR}`
        );
      }
    });
  }

  it('tritanopia’s lantern is the orchid and no violet: its first violet, and the red-green pair’s, fall under the floor (#1913)', () => {
    // The violet this palette first wore was chosen against the eye #1905
    // replaced. To the one here it and protanopia's violet are greys, on
    // Bathyarch's cladding, and deuteranopia's a dull blue on a Tier 1 contact.
    const p = PALETTES.tritanopia;
    const bathyarch = p.faction[Faction.Bathyarch].accent;
    const tier1 = p.tier[ResolutionTier.Contact].color;
    assert.ok(deltaE(0x8026d9, bathyarch, 'tritanopia') < 16);
    assert.ok(deltaE(PALETTES.deuteranopia.lantern, tier1, 'tritanopia') < 10);
    assert.ok(deltaE(PALETTES.protanopia.lantern, bathyarch, 'tritanopia') < 10);
    // The token is the standard orchid moved to the floor, and no further.
    assert.ok(deltaE(PALETTES.standard.lantern, bathyarch, 'tritanopia') < LANTERN_FLOOR);
    assert.ok(deltaE(p.lantern, PALETTES.standard.lantern, 'none') < 5);
  });

  it('the first cut’s one pink would be a contact or a navy to a red-green eye', () => {
    // Why the lantern is a palette's own: the measurements that refused one
    // token. To a tritanope that pink is no ink's, and stands 19.5 dE from
    // Bathyarch's cladding at the nearest: under the floor, by 5.5.
    const FIRST_CUT = 0xcc7ad4;
    const bearing = PALETTES.deuteranopia.tier[ResolutionTier.Bearing].color;
    assert.ok(deltaE(FIRST_CUT, bearing, 'deuteranopia') < 5);
    const pelagia = PALETTES.protanopia.faction[Faction.Pelagia].primary;
    assert.ok(deltaE(FIRST_CUT, pelagia, 'protanopia') < 10);
  });

  // docs/style-neon-noir.md, "Life's own light at High": the comb jelly's
  // token is the second hue of the crater's life, so a hue tells depth
  // (#1858). It keeps the lantern's floor from the same inks, and stands as
  // far from its own palette's lantern, to the eye that palette serves.
  for (const name of PALETTE_NAMES) {
    const kind = FOR[name];
    it(`${name}: a comb jelly's light is no navy's, no contact's, no neon and no lantern under ${kind}`, () => {
      const p = PALETTES[name];
      for (const [what, ink] of [...agentsOf(p), ['the lantern', p.lantern] as [string, number]]) {
        const d = deltaE(p.comb, ink, kind);
        assert.ok(
          d >= LANTERN_FLOOR,
          `${name}: the comb light is ${d.toFixed(1)} dE from ${what} under ${kind}, needs ${LANTERN_FLOOR}`
        );
      }
    });
  }

  it('the comb light is a palette’s own: the standard lime is Bathyarch’s amber to a red-green eye, and a pink to a tritanope', () => {
    // Why one lime cannot serve: the measurements that refuse it.
    const LIME = PALETTES.standard.comb;
    for (const name of ['deuteranopia', 'protanopia'] as const) {
      const amber = PALETTES[name].faction[Faction.Bathyarch].primary;
      assert.ok(deltaE(LIME, amber, name) < LANTERN_FLOOR, `${name} tells the lime from amber`);
    }
    // The pair shares one yellow, as it shares its world-light tokens.
    assert.equal(PALETTES.deuteranopia.comb, PALETTES.protanopia.comb);
    // A tritanope has no yellow: the lime and the pair's yellow both fall on
    // an ink of that palette, so its token is dark and tells by lightness.
    const p = PALETTES.tritanopia;
    for (const yellow of [LIME, PALETTES.deuteranopia.comb]) {
      const nearest = Math.min(...agentsOf(p).map(([, ink]) => deltaE(yellow, ink, 'tritanopia')));
      assert.ok(
        nearest < 10,
        `a tritanope sees ${yellow.toString(16)} ${nearest.toFixed(1)} dE off an ink`
      );
    }
    assert.ok(lightness(p.lantern, 'tritanopia') - lightness(p.comb, 'tritanopia') > 20);
  });

  // docs/style-neon-noir.md, "Rule 5 in the colour-vision palettes" (#1854):
  // the five world-light families are a palette's own too. To the eye its
  // palette serves, a family's token is no navy's primary, accent or glow,
  // no contact tier, neither of the chrome's neons and not the reserved
  // violet, by the floor fauna keeps from a navy. The console accents are the
  // console's and are left out, with the inks the lantern's floor leaves out.
  const WORLD_FLOOR = 15;
  const FAMILIES: readonly WorldLightFamily[] = ['vent', 'flora', 'crystal', 'ore', 'civic'];
  /** The inks a world light is held from: what is drawn in the world, and the neons. */
  const worldDrawn = (p: Palette): Array<[string, number]> => [
    ...FACTIONS.flatMap((f): Array<[string, number]> => [
      [`${FACTION_NAME[f]} primary`, p.faction[f].primary],
      [`${FACTION_NAME[f]} accent`, p.faction[f].accent],
      [`${FACTION_NAME[f]} glow`, p.faction[f].glow],
    ]),
    ...TIERS.map((t): [string, number] => [`tier ${t}`, p.tier[t].color]),
    ['neon magenta', p.ui.glassStroke],
    ['neon cyan', p.ui.accent],
    ['neon violet', NEON_VIOLET],
  ];
  /** Each family's nearest held ink in `p`, as `kind` sees `tokens`. */
  const nearestHeld = (p: Palette, tokens: Record<WorldLightFamily, number>, kind: Deficiency) =>
    FAMILIES.map((family) => {
      const [what, d] = worldDrawn(p)
        .map(([label, ink]): [string, number] => [label, deltaE(tokens[family], ink, kind)])
        .sort((a, b) => a[1] - b[1])[0]!;
      return { family, what, d };
    });

  // One family cannot hold it: no green at the biolight's luminance stands
  // 15 dE clear for a tritanope, below. Pinned exactly, so a second miss fails.
  const WORLD_MISSES: Partial<Record<PaletteName, WorldLightFamily[]>> = { tritanopia: ['flora'] };
  for (const name of PALETTE_NAMES) {
    const kind = FOR[name];
    it(`${name}: no world light is a navy's, a contact's or a neon's under ${kind}, bar the recorded miss`, () => {
      const p = PALETTES[name];
      const under = nearestHeld(p, p.worldLight, kind).filter(({ d }) => d < WORLD_FLOOR);
      assert.deepEqual(
        under.map(({ family }) => family),
        WORLD_MISSES[name] ?? [],
        `${name}: ${under.map(({ family, what, d }) => `${family} is ${d.toFixed(1)} dE from ${what}`).join('; ')} under ${kind}, needs ${WORLD_FLOOR}`
      );
    });
  }

  // docs/graphics-standards.md gate 4 (#2296): the Consortium's rust is the one second ink a
  // navy's plate wears. It names nobody, so it is no other navy's and no light's.
  it('the Consortium’s rust is no other navy’s, no light’s and no paint of its own, and the standard palette’s alone', () => {
    const { rust, primary } = PALETTES.standard.faction[Faction.Bathyarch];
    assert.ok(rust !== undefined);
    const off = (ink: number, kind: Deficiency = 'none'): number => deltaE(rust, ink, kind);
    const others = (p: Palette): Array<[string, number]> =>
      FACTIONS.filter((f) => f !== Faction.Bathyarch).flatMap((f): Array<[string, number]> => [
        [`${FACTION_NAME[f]} primary`, p.faction[f].primary],
        [`${FACTION_NAME[f]} accent`, p.faction[f].accent],
        [`${FACTION_NAME[f]} glow`, p.faction[f].glow],
      ]);
    for (const [what, ink] of others(PALETTES.standard))
      assert.ok(off(ink) >= 40, `the rust is ${off(ink).toFixed(1)} dE from ${what}`);
    for (const family of FAMILIES)
      assert.ok(off(PALETTES.standard.worldLight[family]) >= WORLD_FLOOR, `the rust is ${family}`);
    for (const t of TIERS) assert.ok(off(PALETTES.standard.tier[t].color) >= 30, `it is tier ${t}`);
    assert.ok(off(primary) >= 30, 'the rust is the paint');

    // Why it moves nowhere: to each eye the other three are for, it is inside the floor two navies
    // keep, and an ink of the Directorate's. So there the plate rusts in its own primary.
    for (const name of PALETTE_NAMES.filter((n) => n !== 'standard')) {
      const [what, d] = others(PALETTES[name])
        .map(([label, ink]): [string, number] => [label, off(ink, FOR[name])])
        .sort((a, b) => a[1] - b[1])[0]!;
      assert.ok(d < floorFor('faction') && what.startsWith('Directorate'), `${name}: ${what} ${d}`);
    }
    for (const name of PALETTE_NAMES)
      for (const faction of FACTIONS)
        assert.equal(
          PALETTES[name].faction[faction].rust !== undefined,
          name === 'standard' && faction === Faction.Bathyarch,
          `${name}: ${FACTION_NAME[faction]}`
        );
  });

  it('the standard families would be a navy’s to a red-green eye', () => {
    // Why the families move: the measurement that refused one token for
    // every eye. Three of the five fall under the floor under deuteranopia
    // and four under protanopia, and the lamp alone clears both by a margin.
    const standard = PALETTES.standard.worldLight;
    for (const name of ['deuteranopia', 'protanopia'] as const) {
      const under = nearestHeld(PALETTES[name], standard, name)
        .filter(({ d }) => d < WORLD_FLOOR)
        .map(({ family }) => family);
      assert.deepEqual(
        under,
        name === 'deuteranopia' ? ['vent', 'flora', 'ore'] : ['vent', 'flora', 'crystal', 'ore']
      );
    }
    // The worst of them: a kelp tip in Bathyarch's cladding grey.
    const bathyarch = PALETTES.protanopia.faction[Faction.Bathyarch];
    assert.ok(deltaE(standard.flora, bathyarch.accent, 'protanopia') < 5);
    // One table serves both eyes, as one SIG ramp does, and the lamp did not move.
    assert.deepEqual(PALETTES.deuteranopia.worldLight, PALETTES.protanopia.worldLight);
    assert.equal(PALETTES.deuteranopia.worldLight.civic, standard.civic);
  });

  it('moves a family’s hue and never its luminance, so its levels are every palette’s', () => {
    // Rule 2's order, the exports' strengths and High's powers are written
    // against the standard tokens' luminance. A palette that lifted a token
    // would be re-pricing them; the doc holds each within 1.5%.
    const y = (hex: number) =>
      0.2126 * srgbToLinear(((hex >> 16) & 0xff) / 255) +
      0.7152 * srgbToLinear(((hex >> 8) & 0xff) / 255) +
      0.0722 * srgbToLinear((hex & 0xff) / 255);
    for (const name of PALETTE_NAMES) {
      for (const family of FAMILIES) {
        const ratio =
          y(PALETTES[name].worldLight[family]) / y(PALETTES.standard.worldLight[family]);
        assert.ok(
          Math.abs(ratio - 1) <= 0.015,
          `${name}: ${family} draws at ${ratio.toFixed(3)} of its standard luminance`
        );
      }
    }
  });

  it('tritanopia moves its ember and its biolight, and the biolight to its reach (#1854)', () => {
    // The eye #1905 gave this file clears the standard seam, trace and lamp,
    // and leaves the standard ember on the Directorate's accent and the
    // standard biolight 9.1 dE from Hadron's.
    const standard = PALETTES.standard.worldLight;
    const p = PALETTES.tritanopia;
    const held = (tokens: Record<WorldLightFamily, number>) =>
      Object.fromEntries(
        nearestHeld(p, tokens, 'tritanopia').map(({ family, d }) => [family, d])
      ) as Record<WorldLightFamily, number>;
    assert.deepEqual(
      FAMILIES.filter((family) => held(standard)[family] < WORLD_FLOOR),
      ['vent', 'flora']
    );
    for (const family of ['crystal', 'ore', 'civic'] as const)
      assert.equal(p.worldLight[family], standard[family]);
    // The ember holds the floor with the red-green pair's margin.
    assert.ok(held(p.worldLight).vent >= 18);
    // The biolight cannot. A tritanope's cool side at this luminance holds
    // Pelagia's primary, Hadron's accent, a Tier 1 contact and the reserved
    // violet, and the token stands as far from all four as a green can: 11.0
    // to 11.3 dE from each, where the standard teal stood 9.1 from the nearest.
    const cool: Array<[string, number]> = [
      ['Pelagia primary', p.faction[Faction.Pelagia].primary],
      ['Hadron accent', p.faction[Faction.Hadron].accent],
      ['neon violet', NEON_VIOLET],
      ['tier 1', p.tier[ResolutionTier.Contact].color],
    ];
    for (const [what, ink] of cool) {
      const d = deltaE(p.worldLight.flora, ink, 'tritanopia');
      assert.ok(d >= 10.9 && d < 11.5, `the biolight is ${d.toFixed(1)} dE from ${what}`);
    }
    assert.ok(held(p.worldLight).flora > held(standard).flora + 1.5);
  });

  for (const name of ['deuteranopia', 'protanopia', 'tritanopia'] as const) {
    it(`${name}: beats the standard palette's worst pair under the same eye`, () => {
      // The claim these tables exist to make. The standard palette is measured
      // through the same simulation, so this compares like with like: whatever
      // its weakest pair collapses to for this eye, the replacement's weakest
      // pair must be further apart.
      const worst = (p: Palette) =>
        pairsOf(p).reduce(
          (acc, [label, a, b]) => {
            const d = deltaE(a, b, name);
            return d < acc.d ? { label, d } : acc;
          },
          { label: '', d: Infinity }
        );
      const mine = worst(PALETTES[name]);
      const standard = worst(PALETTES.standard);
      assert.ok(
        mine.d > standard.d,
        `${name}'s worst (${mine.label} ${mine.d.toFixed(1)}) must beat the standard palette's ` +
          `worst under the same eye (${standard.label} ${standard.d.toFixed(1)})`
      );
    });
  }

  it('the standard palette hides fauna inside the Commune for every deficiency', () => {
    // Not a complaint about the art direction — a statement of the problem the
    // three palettes are for. If this ever stops being true the fauna colour has
    // changed, and the note in style-neon-noir.md about it needs changing too.
    for (const kind of ['deuteranopia', 'protanopia', 'tritanopia'] as const) {
      const d = deltaE(
        PALETTES.standard.fauna,
        PALETTES.standard.faction[Faction.Pelagia].primary,
        kind
      );
      assert.ok(d < 15, `standard fauna vs Pelagia under ${kind} is ${d.toFixed(1)} dE`);
    }
  });

  it('never lets an ink sink into the water it is drawn on', () => {
    // "It may not make anything invisible to make something else clearer."
    // Everything in the game is drawn over abyss-void, so every information ink
    // has to stay well clear of it for the eye its palette is for.
    for (const name of PALETTE_NAMES) {
      const p = PALETTES[name];
      const kind = FOR[name];
      const ground = lightness(p.ui.background, kind);
      const inks: Array<[string, number]> = [
        ...FACTIONS.map((f): [string, number] => [
          `${FACTION_NAME[f]} primary`,
          p.faction[f].primary,
        ]),
        ...TIERS.map((t): [string, number] => [`tier ${t}`, p.tier[t].color]),
        ['fauna', p.fauna],
        ['threat', p.ui.threat],
        ['friendly', p.ui.friendly],
      ];
      for (const [what, ink] of inks) {
        assert.ok(
          lightness(ink, kind) - ground >= 15,
          `${name}: ${what} is only ${(lightness(ink, kind) - ground).toFixed(1)} L* above the water`
        );
      }
    }
  });
});

describe('the ground palette', () => {
  // Rec. 709 on the encoded bytes: the seafloor is authored as hexes and read
  // off screenshots, and both of those live in the encoded space.
  const encodedLuminance = (c: number) =>
    (0.2126 * ((c >> 16) & 0xff) + 0.7152 * ((c >> 8) & 0xff) + 0.0722 * (c & 0xff)) / 255;

  it('keeps every enterable biome fill inside the documented 5–10% band', () => {
    // docs/style-neon-noir.md §"Colour-vision palettes": "The seafloor is
    // deliberately desaturated to 5–10 % luminance." This is the assertion the
    // sentence never had, and four of the six fills had drifted to 12.2–13.9%
    // without it — which is most of a frame, since the seabed is most of a
    // frame. depthShade and reliefShade only ever darken, and every texture is
    // centred on what they leave (#1103), so an authored fill is the brightest
    // that biome's ground averages: checking the constants checks the band.
    // A lit pixel may pass it by TERRAIN_LIFT.MAX, which the ladder tests weigh.
    for (const [biome, fill] of Object.entries(BIOME_COLOR)) {
      if (Number(biome) === Biome.AbyssalTrench) continue;
      const lum = encodedLuminance(fill);
      assert.ok(
        lum >= 0.05 && lum <= 0.1,
        `biome ${biome} fills at ${(lum * 100).toFixed(1)}%, outside the 5–10% band`
      );
    }
  });

  it('leaves the trench below the band, where the art direction puts it', () => {
    // The one exception, and a deliberate one: "dark -> darker -> pitch black"
    // ends somewhere, and the Abyssal Trench is where. A test that folded it
    // into the band would be asking for the trench to be lit.
    assert.ok(
      encodedLuminance(BIOME_COLOR[Biome.AbyssalTrench]) < 0.05,
      'the trench has come up into the band with the rest of the seabed'
    );
  });

  it('darkens no ground below the trench, and the trench not at all (#1532)', () => {
    // docs/map-visuals.md §6: the trench fill is where "pitch black" ends, so
    // depth has nothing left to take from it. Shaded like the rest, a basin at
    // the foot of a map's range drew at a third of the water over it: a hole.
    const trench = BIOME_COLOR[Biome.AbyssalTrench];
    assert.equal(depthShade(trench, 2400, 340, 2400), trench, 'the basin keeps its fill');
    for (const [biome, fill] of Object.entries(BIOME_COLOR)) {
      if (Number(biome) === Biome.AbyssalTrench) continue;
      // Every other fill still reaches its 0.55 deep end, which stands above it.
      assert.equal(depthShade(fill, 2400, 340, 2400), scaleRgb(fill, 0.55), `biome ${biome}`);
      assert.ok(encodedLuminance(scaleRgb(fill, 0.55)) > encodedLuminance(trench));
    }
  });
});

describe('the active palette', () => {
  it('swaps every table at once, and back', () => {
    try {
      setActivePalette('tritanopia');
      assert.equal(UI.sigMid, PALETTES.tritanopia.ui.sigMid);
      assert.equal(TIER_STYLE[ResolutionTier.Track].color, PALETTES.tritanopia.tier[4].color);
      assert.equal(sigColor(90), PALETTES.tritanopia.ui.sigHigh);
      assert.equal(sigColor(10), PALETTES.tritanopia.ui.sigLow);
      assert.equal(JELLY_LANTERN, PALETTES.tritanopia.lantern);
      assert.equal(COMB_LIGHT, PALETTES.tritanopia.comb);
      setActivePalette('protanopia');
      assert.equal(WORLD_LIGHT, PALETTES.protanopia.worldLight);
      assert.notEqual(WORLD_LIGHT.vent, PALETTES.standard.worldLight.vent);
    } finally {
      setActivePalette('standard');
    }
    assert.equal(WORLD_LIGHT, PALETTES.standard.worldLight);
    assert.equal(JELLY_LANTERN, PALETTES.standard.lantern);
    assert.equal(COMB_LIGHT, PALETTES.standard.comb);
    assert.equal(UI.sigMid, PALETTES.standard.ui.sigMid);
    assert.equal(sigColor(90), PALETTES.standard.ui.sigHigh);
  });

  it('refuses to be set to something that is not a palette', () => {
    // This value comes out of localStorage, which anything on the origin may
    // write. A junk record costs the player their palette, never the renderer.
    for (const junk of [undefined, null, 42, 'monochrome', {}, '']) {
      assert.equal(paletteFor(junk).name, 'standard', `paletteFor(${String(junk)})`);
    }
    try {
      setActivePalette('deuteranopia');
      setActivePalette('nonsense');
      assert.equal(UI.sigMid, PALETTES.standard.ui.sigMid);
    } finally {
      setActivePalette('standard');
    }
  });
});

/**
 * The seabed's relief pass. These are the invariants that let it run over every
 * cell of every map without anyone having to look at the result each time —
 * the shading is a lighting model, so it is checked against the light rather
 * than against a screenshot.
 */
describe('reliefShade', () => {
  const FILL = 0x0e2a22; // kelp forest, the brightest biome fill

  it('leaves flat ground exactly as depth shaded it', () => {
    // Most cells of most maps are flat, so an identity that is merely close
    // would tint the whole seabed off its authored fill.
    assert.equal(reliefShade(FILL, 0, 0), FILL);
  });

  it('never returns anything brighter than it was given', () => {
    // An authored step is shape, not texture: a slope facing the light would
    // read as shallower ground, the rule depthShade darkens-only for. The
    // texture inside it lifts (reliefTextureGain); the step does not.
    for (let dropX = -2000; dropX <= 2000; dropX += 125) {
      for (let dropY = -2000; dropY <= 2000; dropY += 125) {
        const shaded = reliefShade(FILL, dropX, dropY);
        for (const shift of [16, 8, 0]) {
          assert.ok(
            ((shaded >> shift) & 0xff) <= ((FILL >> shift) & 0xff),
            `channel ${shift} lifted at drop ${dropX},${dropY}`
          );
        }
      }
    }
  });

  it('shadows the face that turns away from the key light', () => {
    // Light is upper-left (bake.ts). Ground deepening toward +x and +y is a
    // surface descending right and down, whose normal turns away from it.
    const away = reliefShade(FILL, 900, 900);
    const toward = reliefShade(FILL, -900, -900);
    assert.ok((away & 0xff) < (toward & 0xff), 'the far face is not darker');
    assert.equal(toward, FILL, 'the lit face is clamped to the authored fill');
  });

  it('scales with the size of the step, rather than saturating at the first one', () => {
    // Without a reference scale a 300 m shelf edge throws the same shadow as a
    // 1,900 m trench wall, and the map loses the difference between them.
    const shelf = reliefShade(FILL, 300, 0) & 0xff;
    const wall = reliefShade(FILL, 1900, 0) & 0xff;
    const flat = FILL & 0xff;
    assert.ok(wall < shelf && shelf < flat, `expected wall ${wall} < shelf ${shelf} < ${flat}`);
  });

  it('keeps the biome hue, moving only luminance', () => {
    // Hue belongs to the biome because the biome is what sound is priced by.
    const shaded = reliefShade(FILL, 800, 400);
    const ratio = (c: number, shift: number) => ((c >> shift) & 0xff) / ((FILL >> shift) & 0xff);
    assert.ok(Math.abs(ratio(shaded, 8) - ratio(shaded, 0)) < 0.05, 'channels drifted apart');
  });
});

/**
 * The relief's texture, centred on the authored step (#1103,
 * docs/art-direction.md "Reading the Sea Floor"). The step keeps reliefShade's
 * darken-only shade; the detail field under it lifts and darkens about it.
 */
describe('reliefTextureGain', () => {
  const SEED = seabedSeed({ cols: 32, rows: 32, floor: new Array(32 * 32).fill(2600) });
  const mPerPx = 250 / SEABED_PX_PER_CELL;
  const dropScale = SEABED_PX_PER_CELL / 2;
  const STEPS: readonly [number, number][] = [
    [0, 0],
    [-300, -300],
    [-900, 0],
    [300, 300],
    [900, 900],
  ];

  /** The gain over a patch of a biome's own detail field, on an authored step. */
  function sample(relief: (typeof BIOME_RELIEF)[Biome], [fx, fy]: readonly [number, number]) {
    const h = (x: number, y: number) =>
      detailM(x, y, SEED, relief.amplitudeM, relief.roughness, relief.blockiness);
    const gains: number[] = [];
    for (let i = 0; i < 200; i++) {
      for (let j = 0; j < 200; j++) {
        const x = i * 23.7 + 3;
        const y = j * 19.3 + 5;
        gains.push(
          reliefTextureGain(
            fx,
            fy,
            fx + (h(x + mPerPx, y) - h(x - mPerPx, y)) * dropScale,
            fy + (h(x, y + mPerPx) - h(x, y - mPerPx)) * dropScale
          )
        );
      }
    }
    return gains;
  }

  it("is the step's own darken-only shade where there is no texture", () => {
    for (let dropX = -2000; dropX <= 2000; dropX += 250) {
      for (let dropY = -2000; dropY <= 2000; dropY += 250) {
        const gain = reliefTextureGain(dropX, dropY, dropX, dropY);
        assert.ok(gain <= 1, `an authored step lifted to ${gain} at ${dropX},${dropY}`);
        assert.equal(scaleRgb(0x0e2a22, gain), reliefShade(0x0e2a22, dropX, dropY));
      }
    }
  });

  it('lifts no pixel past the bake share of the cap', () => {
    for (const relief of [...Object.values(BIOME_RELIEF), ROCK_RELIEF]) {
      for (const step of STEPS) {
        const most = Math.max(...sample(relief, step));
        assert.ok(most <= 1 + TERRAIN_LIFT.BAKE + 1e-12, `lifted to ${most}`);
      }
    }
    // And a lit face does lift: the texture is not darken-only any more.
    assert.ok(Math.max(...sample(BIOME_RELIEF[Biome.ThermalVein], [0, 0])) > 1.04);
  });

  it('averages to the fill or under it, and near the step it sits on', () => {
    for (const relief of [...Object.values(BIOME_RELIEF), ROCK_RELIEF]) {
      for (const step of STEPS) {
        const gains = sample(relief, step);
        const mean = gains.reduce((a, b) => a + b, 0) / gains.length;
        const base = reliefTextureGain(step[0], step[1], step[0], step[1]);
        // Within a thousandth (invariant row 46): on a lit step the light's
        // curvature leaves the mean a few ten-thousandths either side of the fill.
        assert.ok(mean <= 1 + 1e-3, `texture over ${step} averages ${mean}, over the fill`);
        // On a step turned from the light the curvature leaves it a hair over
        // the step's own shadow, never near the fill.
        assert.ok(
          Math.abs(mean - base) < 0.012,
          `texture over ${step} averages ${mean}, off ${base}`
        );
      }
    }
  });
});

/**
 * The console accent — docs/style-neon-noir.md "Console accent, per
 * colour-vision palette", the ink of docs/ui-ux.md §12.5's doctrine marks and
 * the two rule lines that are their legend.
 *
 * Each accent sits on the console beside information inks, so it must not be
 * mistaken for one: the floors are the doc's, which are this file's own SIG
 * and faction floors, measured for the eye each palette is for. The
 * Consortium's grey misses three, and the doc keeps it and records them,
 * because every grey that clears them is too close to read as another colour.
 * Tritanopia's Directorate and Knights miss one more each, for good (#1914):
 * they were chosen against an eye with no red-green axis (#1905), and to the
 * eye that replaced it no ink but the Commune's cyan corner clears every
 * floor, so the doc keeps them and records the misses. All five are pinned
 * here exactly, so a sixth miss fails rather than hiding among them.
 */
describe('the console accent', () => {
  const RECORDED_MISSES = [
    'deuteranopia Bathyarch vs friendly',
    'deuteranopia Bathyarch vs chrome glassStroke',
    'protanopia Bathyarch vs friendly',
    'tritanopia Directorate vs nodule',
    'tritanopia Hadron vs sigLow',
  ];

  it('clears the inks it sits beside, the other navies and the glass, bar the recorded misses', () => {
    const misses: string[] = [];
    for (const name of PALETTE_NAMES) {
      const p = PALETTES[name];
      const kind = FOR[name];
      // The red-green pair's floor is a step higher in the doc (26), because
      // two of its accents would otherwise sit exactly on 25.
      const infoFloor = name === 'deuteranopia' || name === 'protanopia' ? 26 : 25;
      const info: Array<[string, number]> = [
        ['sigLow', p.ui.sigLow],
        ['sigMid', p.ui.sigMid],
        ['sigHigh', p.ui.sigHigh],
        ['threat', p.ui.threat],
        ['track', p.tier[ResolutionTier.Track].color],
        ['nodule', p.resource[ResourceKind.Nodule]],
        ['friendly', p.ui.friendly],
      ];
      for (const faction of FACTIONS) {
        const ink = p.faction[faction].consoleAccent;
        const who = `${name} ${FACTION_NAME[faction]}`;
        for (const [label, other] of info) {
          if (deltaE(ink, other, kind) < infoFloor) misses.push(`${who} vs ${label}`);
        }
        for (const key of ['accent', 'glassStroke', 'textDim'] as const) {
          if (deltaE(ink, p.ui[key], kind) < 15) misses.push(`${who} vs chrome ${key}`);
        }
        // Each pair of navies once, named from the earlier of the two.
        for (const peer of FACTIONS.slice(FACTIONS.indexOf(faction) + 1)) {
          if (deltaE(ink, p.faction[peer].consoleAccent, kind) < 30) {
            misses.push(`${who} vs the ${FACTION_NAME[peer]} accent`);
          }
        }
        // Against the fill the console's plates draw, not the doc's
        // abyss-panel: the rule and the marks are drawn on glass.
        const c = contrast(ink, p.ui.glass, kind);
        assert.ok(c >= 3, `${who} holds ${c.toFixed(2)}:1 on the glass, needs 3`);
      }
    }
    assert.deepEqual(misses.sort(), [...RECORDED_MISSES].sort());
  });
});
