/**
 * Navy dress — docs/ui-ux.md §12.5, docs/style-neon-noir.md "Navy dress".
 *
 * A match's console is one glass, tinted for the navy the player commands
 * (#2182): this file holds the glass's tokens, its five inks and each navy's
 * two faces. Nothing here is information. The SIG bands, the threat red, the
 * friendly teal, the tier and resource inks stay `palette.ts`'s and follow the
 * colour-vision palette; a dress owns only the glass those are read on, which
 * is why none of these tokens is re-derived per palette.
 *
 * Pure data and arithmetic, so the glass layer (`glassLayer.ts`), the canvas
 * HUD (`hudDressKit.ts`) and the DOM panels (App.css, through `data-dress`)
 * read one table, and `hudDress.test.ts` can measure it without a browser.
 */

import { Faction } from '@echoes/shared';
import { PALETTES } from './palette.ts';

/** The four navies' glasses, and the plate VI card the canvas HUD wears until a match is heard. */
export type HudDressName = 'plate' | 'bronze' | 'seaglass' | 'slate' | 'cyanotype';

/**
 * A dress's role inks. Every dress fills every role, so a draw site names the
 * role and never the material.
 */
export interface DressInk {
  /** A panel's body, before its alpha. On glass, the field's veil. */
  ground: number;
  /** Inset wells: a key's face, a meter's groove. */
  well: number;
  /** The frame's own colour: the glass's rim. */
  frame: number;
  /** The frame where light catches it. */
  frameHi: number;
  /** The frame in shadow, and anything engraved into it. */
  frameLo: number;
  /** A header's ground. */
  head: number;
  /** Title type, on `head`. */
  title: number;
  /** Body type and values. */
  text: number;
  /** A tag's words: the selection card's pressure rating. */
  chip: number;
  /** Labels and captions: the style guide's `label`. */
  textDim: number;
  /** Passive readouts and a toggle that is on. */
  tells: number;
  /** Anything interactive and armed. */
  asks: number;
  /** A greyed control's words. */
  off: number;
}

/** Four corners, clockwise from the top left, as the style guide lists them. */
export type Corners = readonly [number, number, number, number];

/**
 * One navy's glass: docs/style-neon-noir.md, "The pane", its table and its
 * ornament. Lengths are px at a UI scale of 100 %.
 */
export interface GlassSpec {
  /** The stain. */
  tint: number;
  tintAlpha: number;
  /** The rim's colour, and the ornament's where it has one. */
  rim: number;
  /** Corner radii; a chamfered corner takes its radius from `chamfer`. */
  radius: Corners;
  /** A 45° cut at a corner, or 0 for none. */
  chamfer: Corners;
  /** The rim band: the clear edge the water bends across. */
  band: number;
  /** The displacement's scale: an offset of half this at full swing. */
  bend: number;
  /** How much the pane magnifies the water about its centre. */
  mag: number;
  /** The field's blur, px. */
  frost: number;
  /** The veil's alpha over the field. */
  veil: number;
  /** Two bolts (Consortium) or two pins (Knights) at a pane's top corners. */
  studs: 'bolts' | 'pins' | null;
  /** The Directorate's titanium edge along each pane's top. */
  titanium: boolean;
  /** The Knights' ruled staff at a tall pane's foot. */
  staff: boolean;
  /** The rule line under a title is doubled (Knights). */
  doubleRule: boolean;
}

export interface HudDress {
  name: HudDressName;
  /** The glass's name in docs/concept-art/hud-liquid-glass/. */
  label: string;
  ink: DressInk;
  /** The glass, or null for the plate VI card, which is opaque. */
  glass: GlassSpec | null;
  /** The field's cap, 0 to 1 per sRGB channel: see `solveCap`. */
  cap: number;
  /** The contact log's, on its deeper veil. */
  logCap: number;
  /** Panel opacity on the plate VI card; 0 on glass, whose field is the glass layer's. */
  fillAlpha: number;
  /** A block inside the console. */
  quietFillAlpha: number;
  /** Title face, with the fallback stack an unloaded file falls to. */
  fontDisplay: string;
  /** The tabular data face: every digit the same width (§3). */
  fontData: string;
  /** Labels, a key's words and prose. */
  fontBody: string;
  /** The weight the display file was vendored at. */
  displayWeight: '400' | '600' | '700';
  /** What `document.fonts.load` asks for, since a canvas label demands no face. */
  fontFaces: readonly string[];
}

const MONO_FALLBACK = 'ui-monospace, Consolas, monospace';
const BODY = "'Saira', 'Arial Narrow', 'Helvetica Neue', sans-serif";

/**
 * The glass's own seven inks, one set for all four navies (style-neon-noir.md,
 * "Inks").
 */
export const GLASS_INK = {
  text: 0xeef4f7,
  title: 0xdce6ec,
  chip: 0xf7fafc,
  label: 0xb4c4cf,
  off: 0x9aa8b2,
  tells: 0x40e0ff,
  asks: 0xff4fd8,
} as const;

/** The field's veil, under the tint: `rgba(4, 9, 14, veil)`. */
export const VEIL_INK = 0x04090e;

/**
 * The tint's vertical gradient over the field, as multiples of its alpha:
 * strongest at the top, thinnest at six tenths, then back to the tint.
 */
export const TINT_STOPS = [1.25, 0.7, 1] as const;

/**
 * What a key's face lays over the field, white or an ink at this alpha. Flat,
 * since the canvas HUD draws no gradient (`hudDressKit.ts`). The cap is solved
 * against these, so a key's words hold their floor over the brightest water.
 */
export const KEY_FACE = {
  /** A live key: a breath of white. */
  live: 0.06,
  /** A greyed key: less. */
  off: 0.02,
  /** A toggle that is on, in tells. */
  lit: 0.11,
  /** An armed key, in asks. */
  armed: 0.07,
  /** The tab on show, in white: the mean of the frames' 0.2 at its top and 0.06 at its foot. */
  tab: 0.13,
} as const;

/** A tag, such as the selection card's `PR2`: a dark well its words stand on. */
export const TAG_WELL = { color: 0x000000, alpha: 0.2 } as const;

/** The depth readout's bead, its ring round a dark well: `rgba(6, 20, 24, 0.6)`, the frames'. */
export const BEAD_WELL = { color: 0x061418, alpha: 0.6 } as const;

/** The SIG tube and the ladder's: dark glass, `rgba(2, 6, 10, 0.55)`. */
export const TUBE = { color: 0x02060a, alpha: 0.55 } as const;

/**
 * Each band's own water in the ladder's tube (docs/ui-ux.md §12.5, "The depth
 * ladder"), over `TUBE`. It carries no reading, so it is one set in every
 * colour-vision palette: a bound and a name say where a band is. The Lid's is
 * the palette's threat ink at `lid`.
 */
export const LADDER_WATER = {
  lid: 0.1,
  shelf: { color: 0x4696aa, alpha: 0.42 },
  mid: { color: 0x28608c, alpha: 0.46 },
  abyss: { color: 0x162c56, alpha: 0.6 },
} as const;

/** The contact log's field (style-neon-noir.md "The pane"): a deeper veil, a thinner tint. */
export const LOG_FIELD = { veil: 0.26, tintScale: 0.6 } as const;

/** `over` laid on `under` at `alpha`, as one flat colour. */
export function laid(under: number, over: number, alpha: number): number {
  const channel = (shift: number): number =>
    Math.round(((under >> shift) & 0xff) * (1 - alpha) + ((over >> shift) & 0xff) * alpha);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** `water` with each channel held at or under `cap` (0 to 1): the field's darken layer. */
export function capped(water: number, cap: number): number {
  const top = Math.round(cap * 255);
  const channel = (shift: number): number => Math.min((water >> shift) & 0xff, top);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/**
 * What a pane's field shows over `water` (already frosted and dimmed): held
 * under the cap, veiled, then tinted at the gradient stop `stop`.
 */
export function fieldOver(
  spec: GlassSpec,
  cap: number,
  water: number,
  stop: number,
  field: { veil: number; tintScale: number } = { veil: spec.veil, tintScale: 1 }
): number {
  const veiled = laid(capped(water, cap), VEIL_INK, field.veil);
  return laid(veiled, spec.tint, spec.tintAlpha * field.tintScale * stop);
}

/**
 * The floors §12.5 rule 3 sets, as the ground each ink is read on: every
 * pair the glass puts on its field. A key's words are read on the key's face.
 */
export function floorsOn(ground: number): Array<[string, number, number, number]> {
  const face = (over: number, alpha: number) => laid(ground, over, alpha);
  return [
    ['text', GLASS_INK.text, ground, 7],
    ['a title', GLASS_INK.title, ground, 7],
    ['label', GLASS_INK.label, ground, 4.5],
    ['tells', GLASS_INK.tells, ground, 3],
    ['asks', GLASS_INK.asks, ground, 3],
    ['a live key', GLASS_INK.text, face(0xffffff, KEY_FACE.live), 7],
    ["a live key's line", GLASS_INK.label, face(0xffffff, KEY_FACE.live), 4.5],
    // §7's warning on a live key whose press ends the silence (#2182).
    ["a live key's warning", GLASS_INK.asks, face(0xffffff, KEY_FACE.live), 3],
    ['a greyed key', GLASS_INK.off, face(0xffffff, KEY_FACE.off), 4.5],
    ['a toggled key', GLASS_INK.tells, face(GLASS_INK.tells, KEY_FACE.lit), 3],
    ['an armed key', GLASS_INK.asks, face(GLASS_INK.asks, KEY_FACE.armed), 3],
    ['the tab on show', GLASS_INK.text, face(0xffffff, KEY_FACE.tab), 7],
    ["a tag's words", GLASS_INK.chip, face(TAG_WELL.color, TAG_WELL.alpha), 7],
  ];
}

/** The plate VI card's panel ground, which the information floor is measured against. */
const PLATE_GROUND = 0x0d1c28;

/**
 * Every information ink the glass may carry, in every colour-vision palette:
 * the SIG bands, threat, friendly, the tiers and the resources. A dress owns
 * none of them (§12.5); the field still has to leave each one legible.
 */
export function informationInks(): number[] {
  const inks = new Set<number>();
  for (const p of Object.values(PALETTES)) {
    for (const c of [p.ui.friendly, p.ui.sigLow, p.ui.sigMid, p.ui.sigHigh, p.ui.threat])
      inks.add(c);
    for (const t of Object.values(p.tier)) inks.add(t.color);
    for (const c of Object.values(p.resource)) inks.add(c);
  }
  return [...inks];
}

/**
 * Rule 3's floor for an information ink: 3:1, or four fifths of the contrast
 * the plate VI card gives it where that card gives it less than 3.75:1. A
 * colour-vision palette's darkest band ink cannot reach 3:1 on any glass, and
 * the card it was chosen on is the floor it never sank under.
 */
export function informationFloor(ink: number): number {
  return Math.min(3, 0.8 * contrast(ink, PLATE_GROUND));
}

/**
 * The field's cap: the brightest grey the field may show the water as and
 * still hold every floor of rule 3 on the field as it is finally seen, its
 * veil and its tint's gradient included: the glass's inks and a key's words
 * (`floorsOn`), and every information ink (`informationFloor`).
 *
 * Derived rather than chosen, as `BASE_THRESHOLD` is: rule 3 asks the floors
 * to hold over the brightest water the game draws, a lamp's core included,
 * and a grey water at this level is the worst the field can then show.
 */
export function solveCap(spec: GlassSpec, log = false): number {
  const field = log ? LOG_FIELD : { veil: spec.veil, tintScale: 1 };
  const info = informationInks();
  const holds = (level: number): boolean => {
    const grey = level * 0x010101;
    return TINT_STOPS.every((stop) => {
      const ground = fieldOver(spec, 1, grey, stop, field);
      return (
        floorsOn(ground).every(([, ink, on, floor]) => contrast(ink, on) >= floor) &&
        info.every((ink) => contrast(ink, ground) >= informationFloor(ink))
      );
    });
  };
  let level = 0;
  while (level < 255 && holds(level + 1)) level++;
  return level / 255;
}

/**
 * `solve`, run when it is first asked for: a cap takes some milliseconds a
 * glass, and the port's screens load this table before any navy's is worn.
 */
function once(solve: () => number): () => number {
  let value: number | undefined;
  return () => (value ??= solve());
}

/** The ink set every glass shares, with its rim for the frame roles. */
function glassInk(rim: number): DressInk {
  return {
    ground: VEIL_INK,
    well: 0x000000,
    frame: rim,
    frameHi: rim,
    frameLo: 0x000000,
    head: VEIL_INK,
    title: GLASS_INK.title,
    text: GLASS_INK.text,
    chip: GLASS_INK.chip,
    textDim: GLASS_INK.label,
    tells: GLASS_INK.tells,
    asks: GLASS_INK.asks,
    off: GLASS_INK.off,
  };
}

function glassDress(
  name: Exclude<HudDressName, 'plate'>,
  label: string,
  glass: GlassSpec,
  faces: { display: string; displayWeight: '400' | '700'; data: string; dataWeights: string[] }
): HudDress {
  const cap = once(() => solveCap(glass));
  const logCap = once(() => solveCap(glass, true));
  return {
    name,
    label,
    ink: glassInk(glass.rim),
    glass,
    get cap() {
      return cap();
    },
    get logCap() {
      return logCap();
    },
    fillAlpha: 0,
    quietFillAlpha: 0,
    fontDisplay: `'${faces.display}', ${BODY}`,
    fontData: `'${faces.data}', ${MONO_FALLBACK}`,
    fontBody: BODY,
    displayWeight: faces.displayWeight,
    fontFaces: [
      `${faces.displayWeight} 16px "${faces.display}"`,
      ...faces.dataWeights.map((w) => `${w} 12px "${faces.data}"`),
      '400 12px "Saira"',
      '600 12px "Saira"',
    ],
  };
}

/**
 * The canvas HUD's until the room's first snapshot (§12.5 rule 5): the plate VI
 * card of docs/style-neon-noir.md "UI chrome", cyan and magenta on a dark card.
 * The menus' is `PORT_DRESS`, below.
 */
const PLATE: HudDress = {
  name: 'plate',
  label: 'Plate VI',
  ink: {
    ground: 0x0d1c28,
    well: 0x000000,
    frame: 0xff3da6,
    frameHi: 0xff3da6,
    frameLo: 0xff3da6,
    head: 0x0d1c28,
    title: 0x35e0ff,
    text: 0xd6e6f0,
    chip: 0x6f8a9c,
    textDim: 0x6f8a9c,
    tells: 0x35e0ff,
    asks: 0xff3da6,
    off: 0x6f8a9c,
  },
  glass: null,
  cap: 1,
  logCap: 1,
  fillAlpha: 0.86,
  quietFillAlpha: 0.8,
  fontDisplay: "'Big Shoulders Display', 'Arial Narrow', 'Helvetica Neue', Impact, sans-serif",
  fontData: MONO_FALLBACK,
  fontBody: MONO_FALLBACK,
  displayWeight: '600',
  fontFaces: ['700 32px "Big Shoulders Display"'],
};

const NO_CHAMFER: Corners = [0, 0, 0, 0];

/** Consortium: smoked bronze, a bolt in each top corner. */
const BRONZE = glassDress(
  'bronze',
  'Smoked bronze',
  {
    tint: 0x967042,
    tintAlpha: 0.16,
    rim: 0xffe4be,
    radius: [12, 12, 12, 12],
    chamfer: NO_CHAMFER,
    band: 12,
    bend: 210,
    mag: 1.16,
    frost: 1.2,
    veil: 0.18,
    studs: 'bolts',
    titanium: false,
    staff: false,
    doubleRule: false,
  },
  { display: 'Oxanium', displayWeight: '700', data: 'Share Tech Mono', dataWeights: ['400'] }
);

/** Commune: sea glass, the most liquid, lobed at the bottom right. */
const SEAGLASS = glassDress(
  'seaglass',
  'Sea glass',
  {
    tint: 0x409e80,
    tintAlpha: 0.15,
    rim: 0xd6ffec,
    radius: [24, 24, 40, 24],
    chamfer: NO_CHAMFER,
    band: 13,
    bend: 300,
    mag: 1.22,
    frost: 1.5,
    veil: 0.18,
    studs: null,
    titanium: false,
    staff: false,
    doubleRule: false,
  },
  { display: 'Audiowide', displayWeight: '400', data: 'Space Mono', dataWeights: ['400', '700'] }
);

/** Directorate: slate water glass, chamfered, one titanium edge. */
const SLATE = glassDress(
  'slate',
  'Slate water glass',
  {
    tint: 0x606284,
    tintAlpha: 0.17,
    rim: 0xe2e4ff,
    radius: [5, 5, 5, 5],
    chamfer: [14, 0, 14, 0],
    band: 11,
    bend: 180,
    mag: 1.14,
    frost: 1,
    veil: 0.18,
    studs: null,
    titanium: true,
    staff: false,
    doubleRule: false,
  },
  {
    display: 'Saira Stencil One',
    displayWeight: '400',
    data: 'Kode Mono',
    dataWeights: ['400', '600'],
  }
);

/** Knights: cyanotype, a ruled staff and two pins. */
const CYANOTYPE = glassDress(
  'cyanotype',
  'Cyanotype',
  {
    tint: 0x3460aa,
    tintAlpha: 0.17,
    rim: 0xe8f0ff,
    radius: [8, 8, 8, 8],
    chamfer: NO_CHAMFER,
    band: 10,
    bend: 160,
    mag: 1.12,
    frost: 0.6,
    veil: 0.18,
    studs: 'pins',
    titanium: false,
    staff: true,
    doubleRule: true,
  },
  { display: 'Bruno Ace SC', displayWeight: '400', data: 'Geist Mono', dataWeights: ['400', '600'] }
);

export const HUD_DRESS: Record<HudDressName, HudDress> = {
  plate: PLATE,
  bronze: BRONZE,
  seaglass: SEAGLASS,
  slate: SLATE,
  cyanotype: CYANOTYPE,
};

/** Which glass a navy's console is: docs/ui-ux.md §12.5's table. */
export const FACTION_DRESS: Record<Faction, Exclude<HudDressName, 'plate'>> = {
  [Faction.Bathyarch]: 'bronze',
  [Faction.Pelagia]: 'seaglass',
  [Faction.Directorate]: 'slate',
  [Faction.Hadron]: 'cyanotype',
};

/**
 * What a pane of the page is cut and stained from: a navy's dress, or the
 * port's, which no canvas HUD wears.
 */
export type PaneDress = Pick<HudDress, 'glass' | 'cap' | 'logCap'> & { name: string };

/**
 * The port's glass: docs/ui-ux.md §12.5 rule 5. The menus wear the HUD's one
 * material, and the port belongs to no navy, so its tint is water's own and it
 * carries no ornament. It is no entry of `HUD_DRESS`, since the canvas HUD
 * never stands in the port. Its titles keep the logo's face (docs/naming.md)
 * and its readouts the port's monospace; labels, keys and prose are the body
 * face every glass shares.
 */
const PORT_GLASS: GlassSpec = {
  tint: 0x3a78a0,
  tintAlpha: 0.15,
  rim: 0xd8f1ff,
  radius: [18, 18, 18, 18],
  chamfer: NO_CHAMFER,
  band: 12,
  bend: 240,
  mag: 1.18,
  frost: 1.2,
  veil: 0.18,
  studs: null,
  titanium: false,
  staff: false,
  doubleRule: false,
};

const portCap = once(() => solveCap(PORT_GLASS));
const portLogCap = once(() => solveCap(PORT_GLASS, true));

export const PORT_DRESS = {
  name: 'port',
  label: 'Clear glass',
  glass: PORT_GLASS,
  get cap() {
    return portCap();
  },
  get logCap() {
    return portLogCap();
  },
  fontDisplay: PLATE.fontDisplay,
  fontData: MONO_FALLBACK,
  fontBody: BODY,
  displayWeight: PLATE.displayWeight,
} satisfies PaneDress & Partial<Omit<HudDress, 'name'>>;

/** The dress for a seat: the navy's, or the plate VI card before one is assigned. */
export function dressFor(faction: Faction | null): HudDress {
  return faction === null ? PLATE : HUD_DRESS[FACTION_DRESS[faction]];
}

// --- The active dress --------------------------------------------------------
//
// Live bindings, as `palette.ts` keeps `UI`: the canvas HUD reads `CHROME` at
// draw time, so a seat assigned mid-frame dresses the next one whole.

export let DRESS: HudDress = PLATE;
export let CHROME: DressInk = PLATE.ink;

/** Put a dress on the canvas HUD. Returns the one now in force. */
export function setHudDress(name: HudDressName): HudDress {
  DRESS = HUD_DRESS[name];
  CHROME = DRESS.ink;
  return DRESS;
}

/** WCAG relative luminance of an sRGB ink. */
export function luminance(color: number): number {
  const channel = (byte: number): number => {
    const c = byte / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel((color >> 16) & 0xff) +
    0.7152 * channel((color >> 8) & 0xff) +
    0.0722 * channel(color & 0xff)
  );
}

/** WCAG contrast ratio between two inks, 1 to 21. */
export function contrast(a: number, b: number): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
