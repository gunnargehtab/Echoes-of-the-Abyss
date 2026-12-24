/**
 * Colour language, transcribed from docs/art-direction.md and the four palette
 * tables in docs/style-neon-noir.md.
 *
 * Kept in one module so the renderer never hardcodes a hex value: the art
 * direction is a design document, and the code should be diffable against it.
 *
 * ## Why the exported tables are mutable
 *
 * docs/ui-ux.md §11 ships three colour-vision palettes beside the standard
 * one, and a palette is a *global rendering choice* rather than a per-call
 * argument: every hex on screen belongs to exactly one of the four tables at
 * any moment, and there is exactly one renderer alive per page (GameCanvas
 * mounts one and tears it down on exit). So `setActivePalette` swaps the
 * bindings and every importer follows, rather than threading a palette
 * parameter through the renderer, both bakes, the silhouettes and the lobby.
 *
 * Two things this costs, and how each is paid:
 *
 * - **Values captured at import time go stale.** Nothing here may be copied
 *   into a module constant elsewhere; read `UI.threat` at draw time, never
 *   `const THREAT = UI.threat`.
 * - **Baked textures go stale.** `hullTextures.ts` and `structureTextures.ts`
 *   cache by faction, so their keys carry `ACTIVE_PALETTE.name` too — a
 *   palette change bakes a new sprite instead of showing the old ink.
 */

import {
  Biome,
  Faction,
  ResolutionTier,
  ResourceKind,
  SIG_BANDS,
  TERRAIN_LIFT,
} from '@echoes/shared';

/** The four palettes of docs/ui-ux.md §11. */
export type PaletteName = 'standard' | 'deuteranopia' | 'protanopia' | 'tritanopia';

export const PALETTE_NAMES: readonly PaletteName[] = [
  'standard',
  'deuteranopia',
  'protanopia',
  'tritanopia',
];

/** What the settings screen calls each one. */
export const PALETTE_LABEL: Record<PaletteName, string> = {
  standard: 'Standard',
  deuteranopia: 'Deuteranopia',
  protanopia: 'Protanopia',
  tritanopia: 'Tritanopia',
};

export interface FactionInk {
  primary: number;
  accent: number;
  glow: number;
  /**
   * The navy's ink on the console's chrome — docs/ui-ux.md §12.5 "Doctrine
   * marks" and docs/style-neon-noir.md "Console accent, per colour-vision
   * palette". Not `glow`: two navies' glows sit on ink the console already
   * speaks in (the Consortium's amber is the price and SIG-mid ink, the
   * Directorate's crimson reads as threat), and each colour-vision palette
   * moves its own four for the eye it is for.
   */
  consoleAccent: number;
  /**
   * The second ink a navy's own plate wears: the Consortium's rust (#2296), the one
   * hue on a hull that is not its navy's primary (docs/graphics-standards.md gate 4). It
   * names nobody, so it stands 40 dE clear of every other navy's inks and as far from
   * a world light as those lights stand from a navy (palette.test.ts). Absent where a
   * colour-vision palette has no room for it, since the red-green pair ink the
   * Directorate brown, and the plate then rusts in a darker shade of `primary`.
   */
  rust?: number;
}

/** Only the colours that carry information. Chrome is shared — see `CHROME`. */
export interface UiInk {
  background: number;
  glass: number;
  glassStroke: number;
  accent: number;
  text: number;
  textDim: number;
  friendly: number;
  sigLow: number;
  sigMid: number;
  sigHigh: number;
  threat: number;
}

export type ContactTier = Exclude<ResolutionTier, ResolutionTier.Silent>;

export interface TierStyle {
  color: number;
  alpha: number;
  radius: number;
  label: string;
}

export interface Palette {
  name: PaletteName;
  faction: Record<Faction, FactionInk>;
  tier: Record<ContactTier, TierStyle>;
  resource: Record<ResourceKind, number>;
  /**
   * Life in the water. A classified creature wears it only from Tier 3, and
   * always as its species' shape in dots (faunaAgentStipple.ts) — the colour
   * makes it findable, the shape identifies it. Public life, a Tetherjelly
   * field or a Lampfry shoal, is drawn in it too (faunaStipple.ts).
   */
  fauna: number;
  /**
   * A drifting jelly's own light at the High graphics quality
   * (`jelly-lantern`, docs/style-neon-noir.md "World light", accepted
   * with #1939): its bell, its seats and the beads of its strands
   * (jellyLight.ts). A palette's own, as a navy's inks are, because one pink
   * cannot stand clear of every ink for every eye: to a deuteranope the first
   * cut's was a Tier 2 contact. The floor is 25 dE from every navy's inks,
   * every contact tier, the chrome's two neons and the reserved
   * `neon-violet`, as the eye its palette serves sees them. All four hold it
   * (palette.test.ts). The red-green pair's are saturated violets; a
   * tritanope sees those as a grey or a dull blue, on Bathyarch's cladding or
   * a Tier 1 contact, so tritanopia's is the standard orchid moved to its
   * floor (#1913).
   */
  lantern: number;
  /**
   * A comb jelly's own light at the High graphics quality (`comb-light`,
   * docs/style-neon-noir.md "World light", accepted with #1939): the
   * deep body's skin and its eight comb rows (combLight.ts). The second hue
   * of the crater's life, so a hue tells depth: the lantern lives over the
   * Shelf's 400 m line and this under it. A palette's own, and held to the
   * lantern's floor, 25 dE from every navy's inks, every contact tier, the
   * chrome's two neons and `neon-violet`, and as far from its own palette's
   * lantern, as the eye its palette serves sees them (palette.test.ts). The
   * standard palette's is a sulphur lime. A red-green eye sees that lime as
   * Bathyarch's amber, so the pair's is the yellow at the gamut's corner. A
   * tritanope sees that lime and that yellow as a pink, the lantern's own,
   * and no colour that holds both floors for that eye is light, so
   * tritanopia's is a dark umber and tells depth by lightness.
   */
  comb: number;
  /**
   * The five world-light families' tokens (docs/style-neon-noir.md "Rule 5 in
   * the colour-vision palettes", #1854). A palette's own, as the lantern is:
   * to a red-green eye the standard biolight is Bathyarch's cladding and the
   * standard ember the Directorate's glow. Each stands 15 dE or more from
   * every navy's primary, accent and glow, every contact tier, the chrome's
   * two neons and `neon-violet`, to the eye its palette serves, and keeps its
   * standard luminance, so every level a family is drawn at is every
   * palette's (palette.test.ts). One token cannot: no green at the biolight's
   * luminance stands 15 dE clear for a tritanope, so tritanopia's stands at
   * that eye's reach, 11.0 dE, and the test pins it (#1854).
   */
  worldLight: Record<WorldLightFamily, number>;
  ui: UiInk;
}

/** The five families of docs/style-neon-noir.md "World light". */
export type WorldLightFamily = 'vent' | 'flora' | 'crystal' | 'ore' | 'civic';

/**
 * The families' tokens as the "World light" table gives them (SPEC): the
 * standard palette's, and what every prop's file carries, which intake checks.
 * Vent ember is deliberately redder than Bathyarch's #F2B233 hazard amber so
 * a vent field never reads as somebody's base lights; the civic lamp is
 * tallow, yellower than the ember and greyer than every faction's warm glow,
 * so a terminus lamp reads as the city's and never as a Bathyarch hull at
 * rest on it (#1533).
 */
const STANDARD_WORLD_LIGHT: Record<WorldLightFamily, number> = {
  vent: 0xe06a2b,
  flora: 0x2e8c74,
  crystal: 0x5b4a8c,
  ore: 0x7a5634,
  civic: 0xb8875a,
};

/**
 * The red-green pair's (SPEC, #1854), shared as their SIG ramp is: the
 * nearest colour to each standard token, at its luminance and in its hue,
 * that stands 18 dE clear for both eyes. The lamp clears as it stands.
 */
const RED_GREEN_WORLD_LIGHT: Record<WorldLightFamily, number> = {
  vent: 0xcc7656,
  flora: 0x4e8b4c,
  crystal: 0x584996,
  ore: 0x7a5643,
  civic: 0xb8875a,
};

/**
 * Tritanopia's (SPEC, #1854): its seam, trace and lamp clear as they stand.
 * The ember is the nearest colour to the standard token, at its luminance and
 * in its hue, that stands 18 dE clear of the Directorate's accent, which the
 * standard orange sat on. The biolight is the nearest green at the furthest a
 * green reaches for this eye, 11.0 dE: Pelagia's primary, Hadron's accent and
 * a Tier 1 contact hold the cool side of a tritanope's one hue axis already.
 * The owner took it under the floor over a token that left the family's hue
 * or its luminance.
 */
const TRITANOPIA_WORLD_LIGHT: Record<WorldLightFamily, number> = {
  vent: 0xca782d,
  flora: 0x3d8c6b,
  crystal: 0x5b4a8c,
  ore: 0x7a5634,
  civic: 0xb8875a,
};

/**
 * The fidelity encoding, identical in every palette.
 *
 * Size, alpha and edge hardness are how a tier is read *before* colour is
 * consulted at all (docs/ui-ux.md §11), which is what lets the palettes below
 * move hue so freely. A palette that touched these numbers would be re-encoding
 * the Asymmetric Fidelity Law rather than recolouring it, so they live here,
 * once, and the tables supply only ink.
 */
export const TIER_SHAPE: Record<ContactTier, Omit<TierStyle, 'color'>> = {
  [ResolutionTier.Contact]: { alpha: 0.18, radius: 90, label: 'contact' },
  [ResolutionTier.Bearing]: { alpha: 0.32, radius: 46, label: 'bearing' },
  [ResolutionTier.Classification]: { alpha: 0.55, radius: 26, label: 'classified' },
  [ResolutionTier.Track]: { alpha: 0.9, radius: 16, label: 'track' },
};

function tiers(ink: Record<ContactTier, number>): Record<ContactTier, TierStyle> {
  return {
    [ResolutionTier.Contact]: {
      color: ink[ResolutionTier.Contact],
      ...TIER_SHAPE[ResolutionTier.Contact],
    },
    [ResolutionTier.Bearing]: {
      color: ink[ResolutionTier.Bearing],
      ...TIER_SHAPE[ResolutionTier.Bearing],
    },
    [ResolutionTier.Classification]: {
      color: ink[ResolutionTier.Classification],
      ...TIER_SHAPE[ResolutionTier.Classification],
    },
    [ResolutionTier.Track]: {
      color: ink[ResolutionTier.Track],
      ...TIER_SHAPE[ResolutionTier.Track],
    },
  };
}

/**
 * Chrome — the panel voice, shared by all four palettes.
 *
 * "Cyan tells you, magenta asks you" survives every deficiency §11 names: under
 * the red-green palettes both sit on the preserved blue axis, and under
 * tritanopia cyan reads cool while magenta reads warm. A bevel is not
 * information, so it does not move (docs/style-neon-noir.md).
 */
const CHROME = {
  background: 0x03080e,
  glass: 0x0d1c28,
  /** Panel bevel: the "chrome voice". An edge colour, never a fill. */
  glassStroke: 0xff3da6,
  /** Interface voice: headers, holographic linework, readout names. */
  accent: 0x35e0ff,
  text: 0xd6e6f0,
  textDim: 0x6f8a9c,
} as const;

/**
 * Standard — docs/art-direction.md "Faction Art Styles" and
 * docs/style-neon-noir.md "Core palette".
 *
 * `glow` is the colour a faction's lights burn: bioluminescence, deck lamps,
 * crystal shine. It equals `accent` except for Bathyarch, whose accent is
 * iron grey — cladding, not light. Their lamps are hazard amber (factions.md);
 * a grey glow would read as dirt on the hull.
 */
const STANDARD: Palette = {
  name: 'standard',
  faction: {
    [Faction.Bathyarch]: {
      primary: 0xf2b233,
      accent: 0x8c8378,
      glow: 0xf2b233,
      consoleAccent: 0x8c8378,
      rust: 0x9f5914,
    },
    [Faction.Pelagia]: {
      primary: 0x1fa67a,
      accent: 0x8fe36b,
      glow: 0x8fe36b,
      consoleAccent: 0x8fe36b,
    },
    [Faction.Directorate]: {
      primary: 0x7a1b2e,
      accent: 0xc2465e,
      glow: 0xc2465e,
      consoleAccent: 0x7a5a9e,
    },
    [Faction.Hadron]: {
      primary: 0x8b5cf6,
      accent: 0xc9a6ff,
      glow: 0xc9a6ff,
      consoleAccent: 0xc9a6ff,
    },
  },
  tier: tiers({
    [ResolutionTier.Contact]: 0x4a7a8c,
    [ResolutionTier.Bearing]: 0x6fa8bf,
    [ResolutionTier.Classification]: 0xa8d0e0,
    [ResolutionTier.Track]: 0xff6b5b,
  }),
  resource: {
    [ResourceKind.Nodule]: 0xf2b233,
    [ResourceKind.ResonanceCrystal]: 0xb98cff,
  },
  fauna: 0x5fa88a,
  lantern: 0xc56bc7,
  comb: 0xd2dc28,
  worldLight: STANDARD_WORLD_LIGHT,
  ui: {
    ...CHROME,
    friendly: 0x5fd0c0,
    sigLow: 0x3fa86a,
    sigMid: 0xf2b233,
    sigHigh: 0xe0452f,
    threat: 0xff3b30,
  },
};

/**
 * Deuteranopia — blue and amber; nothing is green, nothing is red.
 *
 * The SIG ramp runs cool -> warm rather than green -> red, so the meter still
 * reads as a temperature; its band label and its number sit beside it either
 * way, which is why colour is free to move this far on that one element.
 * Pelagia's biolight becomes a sky blue, the Directorate takes the dark end of
 * the amber axis, and fauna goes neutral rather than claiming a fifth hue this
 * deficiency does not have.
 */
const DEUTERANOPIA: Palette = {
  name: 'deuteranopia',
  faction: {
    [Faction.Bathyarch]: {
      primary: 0xf5c542,
      accent: 0x8c8378,
      glow: 0xf5c542,
      consoleAccent: 0x8c8378,
    },
    [Faction.Pelagia]: {
      primary: 0x2e9bd6,
      accent: 0x9be0ff,
      glow: 0x9be0ff,
      consoleAccent: 0x247c98,
    },
    [Faction.Directorate]: {
      primary: 0x5e3a0f,
      accent: 0xa8701c,
      glow: 0xa8701c,
      consoleAccent: 0x845c2c,
    },
    [Faction.Hadron]: {
      primary: 0x2323a0,
      accent: 0x6660d8,
      glow: 0x6660d8,
      consoleAccent: 0x6454d8,
    },
  },
  tier: tiers({
    [ResolutionTier.Contact]: 0x3e6e8a,
    [ResolutionTier.Bearing]: 0x63a2c6,
    [ResolutionTier.Classification]: 0xafd6ec,
    [ResolutionTier.Track]: 0xff8c26,
  }),
  resource: {
    [ResourceKind.Nodule]: 0xf5c542,
    [ResourceKind.ResonanceCrystal]: 0x7fa0f5,
  },
  fauna: 0x6e8c84,
  lantern: 0x7f00ff,
  comb: 0xffff00,
  worldLight: RED_GREEN_WORLD_LIGHT,
  ui: {
    ...CHROME,
    friendly: 0x5fd0c0,
    sigLow: 0x2f8fd6,
    sigMid: 0xb87e1a,
    sigHigh: 0xffd94a,
    threat: 0xd94010,
  },
};

/**
 * Protanopia — the same axis as deuteranopia, with every hot colour lifted.
 *
 * Deliberately near-identical to the table above: both are red-green
 * deficiencies and both are solved on the blue-amber axis. They diverge only
 * where red was carrying luminance — protanopia dims long wavelengths outright,
 * so the track ink, the SIG high band, the threat colour and the Directorate's
 * ochre all rise. Inventing more difference than that would be decoration.
 */
const PROTANOPIA: Palette = {
  name: 'protanopia',
  faction: {
    [Faction.Bathyarch]: {
      primary: 0xffcf5c,
      accent: 0x8c8378,
      glow: 0xffcf5c,
      consoleAccent: 0x8c8378,
    },
    [Faction.Pelagia]: {
      primary: 0x2e9bd6,
      accent: 0x9be0ff,
      glow: 0x9be0ff,
      consoleAccent: 0xa0acd0,
    },
    [Faction.Directorate]: {
      primary: 0x7a5218,
      accent: 0xc98a2e,
      glow: 0xc98a2e,
      consoleAccent: 0xbcac70,
    },
    [Faction.Hadron]: {
      primary: 0x2323a0,
      accent: 0x6660d8,
      glow: 0x6660d8,
      consoleAccent: 0x6660d8,
    },
  },
  tier: tiers({
    [ResolutionTier.Contact]: 0x3e6e8a,
    [ResolutionTier.Bearing]: 0x63a2c6,
    [ResolutionTier.Classification]: 0xafd6ec,
    [ResolutionTier.Track]: 0xffb84d,
  }),
  resource: {
    [ResourceKind.Nodule]: 0xffcf5c,
    [ResourceKind.ResonanceCrystal]: 0x7fa0f5,
  },
  fauna: 0x6e8c84,
  lantern: 0x9900ff,
  comb: 0xffff00,
  worldLight: RED_GREEN_WORLD_LIGHT,
  ui: {
    ...CHROME,
    friendly: 0x5fd0c0,
    sigLow: 0x2f8fd6,
    sigMid: 0xb87e1a,
    sigHigh: 0xffd94a,
    threat: 0xe06a00,
  },
};

/**
 * Tritanopia — red and green, no yellow, no violet.
 *
 * Nearly the inverse of the two above: this deficiency confuses blue with green
 * and yellow with pink while leaving the red-green axis intact, so crimson and
 * algae teal are already correct and do not move. Bathyarch's sodium lamps go
 * pale rather than saturated (a saturated amber reads pink, and stands under
 * the jelly lantern's floor), and Hadron's resonance violet becomes a deep
 * instrument blue (this eye sees the violet as a dull blue-grey, on the
 * Consortium's cladding), with Resonance Crystal following it into a cold blue
 * — the resource and the faction made of it should read as the same substance.
 */
const TRITANOPIA: Palette = {
  name: 'tritanopia',
  faction: {
    [Faction.Bathyarch]: {
      primary: 0xf0e0c8,
      accent: 0x8c8378,
      glow: 0xf0e0c8,
      consoleAccent: 0x8c8378,
    },
    [Faction.Pelagia]: {
      primary: 0x1fa67a,
      accent: 0x8fe36b,
      glow: 0x8fe36b,
      consoleAccent: 0x00ffff,
    },
    [Faction.Directorate]: {
      primary: 0xa02030,
      accent: 0xe0566b,
      glow: 0xe0566b,
      consoleAccent: 0xe8ccfc,
    },
    [Faction.Hadron]: {
      primary: 0x0a3348,
      accent: 0x1f6ea0,
      glow: 0x1f6ea0,
      consoleAccent: 0x04749c,
    },
  },
  tier: tiers({
    [ResolutionTier.Contact]: 0x2e6a72,
    [ResolutionTier.Bearing]: 0x4fa6a8,
    [ResolutionTier.Classification]: 0xa6e0e4,
    [ResolutionTier.Track]: 0xff4a4a,
  }),
  resource: {
    [ResourceKind.Nodule]: 0xf0e0c8,
    [ResourceKind.ResonanceCrystal]: 0x70b4fc,
  },
  fauna: 0x7a7a88,
  lantern: 0xcb68c3,
  comb: 0x6a422a,
  worldLight: TRITANOPIA_WORLD_LIGHT,
  ui: {
    ...CHROME,
    friendly: 0x5fd0c0,
    sigLow: 0x3fa8a0,
    sigMid: 0x9c4634,
    sigHigh: 0xff3b30,
    threat: 0xff3b30,
  },
};

export const PALETTES: Record<PaletteName, Palette> = {
  standard: STANDARD,
  deuteranopia: DEUTERANOPIA,
  protanopia: PROTANOPIA,
  tritanopia: TRITANOPIA,
};

/** Coerce anything (a stored setting, a query string) to a palette. */
export function paletteFor(name: unknown): Palette {
  return typeof name === 'string' && name in PALETTES
    ? PALETTES[name as PaletteName]
    : PALETTES.standard;
}

// --- The active palette ------------------------------------------------------
//
// Live bindings, reassigned together. See the module header for why these are
// mutable and what that costs.

export let ACTIVE_PALETTE: Palette = STANDARD;

/** Faction palettes — docs/art-direction.md "Faction Art Styles". */
export let FACTION_PALETTE: Record<Faction, FactionInk> = STANDARD.faction;

/**
 * How each resolution tier renders.
 *
 * Fidelity is the whole point: the visual precision of a contact must match the
 * informational precision the player actually earned. A crisp dot for a Tier-1
 * smudge would be a lie the UI tells on the server's behalf.
 */
export let TIER_STYLE: Record<ContactTier, TierStyle> = STANDARD.tier;

/**
 * Resource field colours.
 *
 * Nodules take the amber of ordinary industry; Resonance Crystal takes the
 * Hadron violet the art direction reserves for resonance itself. They must be
 * distinguishable at scope size, because "can I even reach that field" is a
 * different question from "is that field worth the trip" (docs/economy.md §7).
 */
export let RESOURCE_COLOR: Record<ResourceKind, number> = STANDARD.resource;

/**
 * Fauna get a colour of their own: a contact only from Tier 3, and public life
 * always, because every player already holds it (docs/map-visuals.md §8).
 *
 * Distinct from every faction palette and from the threat red a track wears:
 * once you know it is an animal, you should know instantly, and you should
 * never mistake it for someone's navy.
 */
export let FAUNA_COLOR: number = STANDARD.fauna;

/**
 * A drifting jelly's own light at the High graphics quality, in the active
 * palette (`Palette.lantern`). World light, and still a palette's: the
 * environment layer reads it each frame, so a lantern follows a palette
 * changed mid-match as a mark does.
 */
export let JELLY_LANTERN: number = STANDARD.lantern;

/**
 * A comb jelly's own light at the High graphics quality, in the active
 * palette (`Palette.comb`). Read each frame by the environment layer, as the
 * lantern's is, so it follows a palette changed mid-match.
 */
export let COMB_LIGHT: number = STANDARD.comb;

/**
 * The five world-light families' tokens in the active palette
 * (`Palette.worldLight`): what an ember, a lamp, a chimney's steam and a
 * prop's licensed emissive are drawn in at both graphics qualities, and what
 * pools on the ground and scatters in the water at High (worldLights.ts).
 * Read at draw time like every ink here, never copied into a constant. What
 * holds a token between frames is laid again when the palette changes: a
 * prop's emissive and the arch's lamps by the layer (environmentLayer.ts
 * `wearWorldLight`), High's pools and volumes by the view (PerspectiveView.ts
 * `standWorldLights`).
 */
export let WORLD_LIGHT: Record<WorldLightFamily, number> = STANDARD.worldLight;

/**
 * HUD chrome — neon-noir, transcribed from docs/style-neon-noir.md.
 * Cyan tells you, magenta asks you, red warns you.
 */
export let UI: UiInk = STANDARD.ui;

/**
 * The two type voices — docs/style-neon-noir.md "Typography". Pixi text
 * cannot read CSS custom properties, so these transcribe the same stacks
 * index.css declares as `--font-data` / `--font-display`; if either moves,
 * both places move.
 */
export const FONT_DATA = 'ui-monospace, Consolas, monospace';
export const FONT_DISPLAY =
  "'Big Shoulders Display', 'Arial Narrow', 'Helvetica Neue', Impact, sans-serif";

/**
 * Swap every ink at once. Returns the palette now in force.
 *
 * The shell applies the stored choice before its first render and again
 * whenever the store changes, so the port's screens are in it before any match
 * opens; a match applies it again as it mounts, so a palette can be judged from
 * inside the water rather than from a menu — the same rule the rebinder follows.
 */
export function setActivePalette(name: unknown): Palette {
  const palette = paletteFor(name);
  ACTIVE_PALETTE = palette;
  FACTION_PALETTE = palette.faction;
  TIER_STYLE = palette.tier;
  RESOURCE_COLOR = palette.resource;
  FAUNA_COLOR = palette.fauna;
  JELLY_LANTERN = palette.lantern;
  COMB_LIGHT = palette.comb;
  WORLD_LIGHT = palette.worldLight;
  UI = palette.ui;
  return palette;
}

/**
 * Biome fills. Deliberately low-contrast and desaturated: terrain must read as
 * depth and fog, and never compete with contacts for attention. "RTS
 * readability > realism."
 *
 * Shared by all four palettes on purpose (docs/style-neon-noir.md): these sit
 * at 5–10% luminance and carry no hue-only meaning — propagation is read from
 * the overlay and the numbers, never from the tint.
 *
 * They sit there now. Four of the six had drifted to 12.2–13.9% (Rec. 709 on
 * the encoded bytes, which is what a screenshot gate measures), against a
 * sentence in this very comment and §"Colour-vision palettes" in the style
 * guide that both say 5–10%. The doc is the source of the number, so the code
 * moved: one gain of 0.719 across the whole ground palette — the fills, the
 * rock ramp below — which lands the palest fill on the band's 10% ceiling and
 * leaves every relationship between them untouched, including the value
 * ordering the colour-vision palettes lean on when the hue goes.
 *
 * The band's floor is `depthShade`'s business and falls out of it: these are
 * the *shallow* end and nothing is drawn brighter, so the deep end of a map
 * lands at 0.55 × these, or 3.7–5.5%. Only the Abyssal Trench sits outside the
 * band, at 2.3%, and that is the one biome the art direction asks for in pitch
 * black rather than in dark water.
 */
export const BIOME_COLOR: Record<Biome, number> = {
  [Biome.OpenWater]: 0x07131e,
  [Biome.ThermalVein]: 0x2c130a,
  [Biome.KelpForest]: 0x0a1e18,
  [Biome.AbyssalTrench]: 0x040609,
  [Biome.ResonanceField]: 0x1a132a,
  [Biome.CoralRuins]: 0x111a1e,
};

/**
 * Shade a biome fill by how deep the water is over it.
 *
 * docs/art-direction.md: "use gradients to show depth: dark -> darker -> pitch
 * black", and the sea floor section applies that to the map itself. The biome
 * keeps its hue — a plateau in kelp is still kelp-green, only paler — because
 * hue belongs to the biome and the biome is what sound is priced by. Only the
 * luminance moves, which is the same trick the hull bake uses to keep a shared
 * shape asset out of any one faction's palette.
 *
 * `shallowest` and `deepest` bracket the map's own range rather than the
 * ruleset's, so a shallow map still reads as terrain instead of as one flat
 * wash of near-black.
 */
export function depthShade(color: number, floorM: number, shallowest: number, deepest: number) {
  const span = deepest - shallowest;
  // A flat map has nothing to say about depth, so it says nothing.
  if (span <= 0) return color;
  const t = Math.min(1, Math.max(0, (floorM - shallowest) / span));
  // Darkens only. The authored biome fill is the *shallow* end and nothing is
  // ever drawn brighter than it: those fills are deliberately low-contrast and
  // desaturated so terrain never competes with a contact, and a shading pass
  // that lifted them would be quietly overruling that decision — which it did,
  // in the first version of this, turning a kelp plateau into the loudest thing
  // on screen. Deep ground is pushed down toward black without reaching it,
  // because pure black reads as a hole in the map rather than as deep water.
  //
  // And never below the trench's own fill, the "pitch black" the gradient ends
  // on (docs/map-visuals.md §6). The trench is authored there already, so depth
  // has nothing left to darken it by: shaded at 0.55 like the rest, a basin at
  // the foot of a map's range drew at a third of the water over it, and read
  // as a hole rather than as the deepest floor (#1532). Every other fill's deep
  // end stands above it, so this binds the trench alone.
  const gain = Math.max(1 - t * 0.45, Math.min(1, PITCH_BLACK_LUMINANCE / encodedLuminance(color)));
  return scaleRgb(color, gain);
}

/** Rec. 709 on the encoded bytes, the space the fills are authored and read in. */
function encodedLuminance(color: number): number {
  return (
    (0.2126 * ((color >> 16) & 0xff) + 0.7152 * ((color >> 8) & 0xff) + 0.0722 * (color & 0xff)) /
    255
  );
}

/** The darkest ground the depth shade draws: the trench's fill, unshaded. */
const PITCH_BLACK_LUMINANCE = encodedLuminance(BIOME_COLOR[Biome.AbyssalTrench]);

/** Multiply a packed RGB by a gain. Shared by the terrain shading passes. */
export function scaleRgb(color: number, gain: number): number {
  const r = Math.min(255, Math.round(((color >> 16) & 0xff) * gain));
  const g = Math.min(255, Math.round(((color >> 8) & 0xff) * gain));
  const b = Math.min(255, Math.round((color & 0xff) * gain));
  return (r << 16) | (g << 8) | b;
}

/**
 * The key light, shared with the hull and structure bake (`bake.ts`): upper
 * left, viewer straight above. There is one lighting model in this game and
 * the seabed is not exempt from it — a floor lit from a different quarter than
 * the hulls standing on it reads as two pictures pasted together.
 */
const LIGHT_X = -0.45;
const LIGHT_Y = -0.6;
const LIGHT_Z = 0.66;

/** The same key light, for the shaders that shade the ground after the bake. */
export const KEY_LIGHT = { x: LIGHT_X, y: LIGHT_Y, z: LIGHT_Z } as const;

/**
 * TUNABLE. Metres of floor change across one cell that count as a full-strength
 * face. Without it every authored step saturates alike and a 300 m shelf edge
 * throws the same shadow as a 1,900 m trench wall.
 */
export const RELIEF_REFERENCE_M = 550;

/**
 * The Lid's glow, docs/style-neon-noir.md "World light" (SPEC by token): the
 * light the ground takes from above at the High graphics quality
 * (litGround.ts). It is the colour of the rig's cold ambient,
 * `MODEL_LIGHTING.AMBIENT_COLOR`, so the ground under the Lid and the hulls in
 * it stand in one colour of light; its level is the ground's own.
 */
export const LID_GLOW = 0x5a6b80;

/**
 * Life's own light at the High graphics quality, docs/style-neon-noir.md
 * "World light" (`life-glint`, accepted with #1837 and, on the seats, #1857): the one point a
 * schooling fry of the crater's decorative life carries, and the one on each
 * of a deep fish's six photophore seats (lifeGlow.ts, #1857). A pale
 * bone white with no neon's chroma: warmer than every contact tier's blue,
 * greyer than the civic lamp's tallow, and no navy's glow.
 */
export const LIFE_GLINT = 0xb9bfa2;

/**
 * The water's hue over each biome at the High graphics quality,
 * docs/style-neon-noir.md "World light", the water hues (SPEC by token,
 * accepted with High's first step, #1801): the biome fill's own hue at one
 * luminance, its chroma eased, so water tells what the ground under it does
 * (docs/art-direction.md "Reading the Water"). The brightness is not these:
 * it is the ramp's (water.ts), and only their chromaticity is drawn
 * (waterMedium.ts). Identical across the four accessibility palettes, as the
 * fills are.
 */
export const WATER_HUE: Record<Biome, number> = {
  [Biome.OpenWater]: 0x2b4157,
  [Biome.ThermalVein]: 0x5d3529,
  [Biome.KelpForest]: 0x28453c,
  [Biome.AbyssalTrench]: 0x37404c,
  [Biome.ResonanceField]: 0x443961,
  [Biome.CoralRuins]: 0x334148,
};

/**
 * The stone ramp, docs/style-neon-noir.md "The stone" (SPEC): ground that
 * admits no water renders hue-neutral, because rock has no propagation factor
 * for a hue to encode. `ROCK_FACE` is the ramp's fill, which a lit crag lifts
 * by at most `TERRAIN_LIFT.BAKE` and the silt detail by the rest of the cap —
 * lifted, still below the palest biome fill, so ground you can enter always
 * speaks louder than ground you cannot — and `ROCK_SHADOW` is where the
 * darken-only passes land at cliff lips and shadowed bases. Terrain colours,
 * like `BIOME_COLOR`, are identical across all four accessibility palettes:
 * the seafloor carries no hue-only meaning to move. Both moved with the fills,
 * by the same 0.719, so "below the palest biome fill" holds by the margin it
 * always had rather than by a new one.
 */
export const ROCK_FACE = 0x0c1014;
export const ROCK_SHADOW = 0x06090d;

/** TUNABLE. How much of a cell's colour the deepest shadow may take. */
export const RELIEF_DEPTH = 0.42;

/**
 * Shade a cell by the *shape* of the ground, after `depthShade` has said how
 * deep it is.
 *
 * Depth alone renders a map as flat colour blocks with visible right-angle
 * seams where the authored regions meet: the trench wall and the shelf edge
 * read as a change of fill rather than as ground that drops away. This is the
 * standard hillshade — the surface normal of the floor heightfield against the
 * key light above.
 *
 * `dropX`/`dropY` are the central-difference change in floor depth per cell, in
 * metres. Depth counts downward, so a floor that deepens toward +x is a surface
 * descending to the right, whose normal tilts right: n = (dfloor/dx, dfloor/dy, 1).
 *
 * Darkens only. An authored step is shape, not texture (docs/art-direction.md
 * "Reading the Sea Floor"): a shelf edge turned to the light and drawn above
 * its fill would read as shallower ground, and luminance is depth. A ridge
 * reads by the shadow it throws, which is enough, and it keeps the seabed
 * quieter than any contact. The texture inside a step lifts, centred on it:
 * `reliefTextureGain`.
 */
export function reliefShade(color: number, dropX: number, dropY: number): number {
  return scaleRgb(
    color,
    1 - RELIEF_DEPTH * (1 - Math.min(1, Math.max(0, lightShade(dropX, dropY))))
  );
}

/**
 * The key light's diffuse term on a slope, over flat ground's: 1 on the flat,
 * above 1 turned to the light, below it turned away. Unclamped.
 */
function lightShade(dropX: number, dropY: number): number {
  const nx = dropX / RELIEF_REFERENCE_M;
  const ny = dropY / RELIEF_REFERENCE_M;
  const length = Math.hypot(nx, ny, 1);
  // Flat ground is the reference, not full brightness: normalising by LIGHT_Z
  // is what makes an unsloped cell come back untouched.
  return (nx * LIGHT_X + ny * LIGHT_Y + LIGHT_Z) / length / LIGHT_Z;
}

/**
 * The relief's gain with its texture centred on the authored step (#1103).
 *
 * `floor*` is the drop of the authored floor alone and `total*` of the floor
 * with the detail field under it. The step keeps `reliefShade`'s darken-only
 * shade; the detail adds what it changes about the light, signed. Its slopes
 * are a stationary noise's, so they average to nothing, and what is left is
 * the light's curvature: on flat ground it averages a shade under the fill,
 * on a lit step within a few ten-thousandths of it either way, and on a step
 * turned from the light a hair over the step's own shadow, never near the
 * fill. A lit face lifts by at most `TERRAIN_LIFT.BAKE`, the bake's share of
 * the cap.
 */
export function reliefTextureGain(
  floorX: number,
  floorY: number,
  totalX: number,
  totalY: number
): number {
  const authored = lightShade(floorX, floorY);
  const shade = Math.max(
    0,
    Math.min(1, Math.max(0, authored)) + lightShade(totalX, totalY) - authored
  );
  return Math.min(1 + TERRAIN_LIFT.BAKE, 1 - RELIEF_DEPTH * (1 - shade));
}

/**
 * The SIG meter's colour, snapped at §3's stops and never blended.
 *
 * The stops are `SIG_BANDS` and not literals here since #623: the server has
 * to raise a crossing event on the red one, and a threshold spelled out in two
 * packages is the arrangement CLAUDE.md sends to shared. Nothing about the
 * mapping changed — docs/ui-ux.md §3's "0-29 green, 30-64 amber, 65-100 red",
 * still snapping rather than interpolating, which is the section's own
 * "Transition" row: a threshold crossing is an event and must read as one.
 */
export function sigColor(sig: number): number {
  if (sig < SIG_BANDS.AMBER) return UI.sigLow;
  if (sig < SIG_BANDS.RED) return UI.sigMid;
  return UI.sigHigh;
}
