/**
 * Navy dress — docs/ui-ux.md §12.5, docs/style-neon-noir.md "Navy dress".
 *
 * What a navy's console is made of: its material inks, its two type faces and
 * how opaque its panels are. Nothing here is information. The SIG bands, the
 * threat red, the friendly teal, the tier and resource inks stay `palette.ts`'s
 * and follow the colour-vision palette; a dress owns only the chrome those
 * are drawn on, which is why none of these tokens is re-derived per palette.
 *
 * Pure data, so the DOM panels (App.css, through `data-dress`) and the canvas
 * HUD (`hudDressKit.ts`) read one table. The drawing lives in the kit, since
 * that half needs Pixi and this half is what `hudDress.test.ts` measures.
 */

import { Faction } from '@echoes/shared';

/** The four dresses, and the plate VI card the port and an unseated match wear. */
export type HudDressName = 'plate' | 'brass' | 'reef' | 'cic' | 'atlas';

/**
 * A dress's role inks. Every dress fills every role, so a draw site names the
 * role and never the material.
 */
export interface DressInk {
  /** A panel's body, before its alpha. */
  ground: number;
  /** Inset wells: a key's face, a meter's groove, the band behind the blocks. */
  well: number;
  /** The frame's own material. */
  frame: number;
  /** The frame where light catches it. */
  frameHi: number;
  /** The frame in shadow, and anything engraved into it. */
  frameLo: number;
  /** A header's ground: the enamel, the title plate, the slip. */
  head: number;
  /** Title type, on `head`. */
  title: number;
  /** Body type and values. */
  text: number;
  /** Labels and captions. */
  textDim: number;
  /** Passive readouts: the role `neon-cyan` plays on the port's chrome. */
  tells: number;
  /** Anything interactive and armed: the role `neon-magenta` plays there. */
  asks: number;
  /** A greyed control's material. */
  off: number;
}

export interface HudDress {
  name: HudDressName;
  /** The direction's name in docs/concept-art/hud-materials/. */
  label: string;
  ink: DressInk;
  /** Panel opacity: glass is seen through, paper is not. */
  fillAlpha: number;
  /** A block inside the console, which sits on the console's own band. */
  quietFillAlpha: number;
  /** Title face, with the fallback stack an unloaded file falls to. */
  fontDisplay: string;
  /** The tabular data face: every digit the same width (§3). */
  fontData: string;
  /** The weight the display file was vendored at. */
  displayWeight: '400' | '600' | '700';
  /** What `document.fonts.load` asks for, since a canvas label demands no face. */
  fontFaces: readonly string[];
}

const MONO_FALLBACK = 'ui-monospace, Consolas, monospace';

/**
 * The port's chrome, and a match's before its seat is assigned: the plate VI
 * card of docs/style-neon-noir.md "UI chrome", cyan and magenta on glass.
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
    textDim: 0x6f8a9c,
    tells: 0x35e0ff,
    asks: 0xff3da6,
    off: 0x6f8a9c,
  },
  fillAlpha: 0.86,
  quietFillAlpha: 0.8,
  fontDisplay: "'Big Shoulders Display', 'Arial Narrow', 'Helvetica Neue', Impact, sans-serif",
  fontData: MONO_FALLBACK,
  displayWeight: '600',
  fontFaces: ['700 32px "Big Shoulders Display"'],
};

/** Consortium: a riveted bathysphere's instrument panel. */
const BRASS: HudDress = {
  name: 'brass',
  label: 'Brass Bathysphere',
  ink: {
    ground: 0x0e2a2e,
    well: 0x141819,
    frame: 0xb08d57,
    frameHi: 0xe8c98a,
    frameLo: 0x2a1f10,
    head: 0x6b1f24,
    title: 0xe9dec4,
    text: 0xe9dec4,
    textDim: 0xa89e88,
    tells: 0xa8d0e0,
    asks: 0xe0609a,
    off: 0x8a857a,
  },
  fillAlpha: 0.92,
  quietFillAlpha: 0.9,
  fontDisplay: "'Federo', 'Big Shoulders Display', 'Arial Narrow', sans-serif",
  fontData: `'IBM Plex Mono', ${MONO_FALLBACK}`,
  displayWeight: '400',
  fontFaces: ['400 16px "Federo"', '500 12px "IBM Plex Mono"'],
};

/** Commune: nacre shells grown on the screen's edge. */
const REEF: HudDress = {
  name: 'reef',
  label: 'Living Reef',
  ink: {
    ground: 0x0c1433,
    well: 0x070b1f,
    frame: 0xe8eef5,
    frameHi: 0x9b7bff,
    frameLo: 0xf4a9d6,
    head: 0x0c1433,
    title: 0xd6e6f0,
    text: 0xd6e6f0,
    textDim: 0x8798b4,
    tells: 0x4ff0e0,
    asks: 0xff6fc0,
    off: 0x7e8aa4,
  },
  fillAlpha: 0.84,
  quietFillAlpha: 0.82,
  fontDisplay: "'Fraunces', Georgia, 'Times New Roman', serif",
  fontData: `'DM Mono', ${MONO_FALLBACK}`,
  displayWeight: '600',
  fontFaces: ['600 16px "Fraunces"', '500 12px "DM Mono"'],
};

/** Directorate: a deep-strike fleet's combat information centre. */
const CIC: HudDress = {
  name: 'cic',
  label: 'Abyssal CIC',
  ink: {
    ground: 0x1b222b,
    well: 0x0b1b20,
    frame: 0x8a96a3,
    frameHi: 0xc9d3dc,
    frameLo: 0x0a0e12,
    head: 0x2a333e,
    title: 0xd6e6f0,
    text: 0xd6e6f0,
    textDim: 0x8e9fad,
    tells: 0x35e0ff,
    asks: 0xff3da6,
    off: 0x3a4552,
  },
  fillAlpha: 0.95,
  quietFillAlpha: 0.94,
  fontDisplay:
    "'Big Shoulders Stencil Display', 'Big Shoulders Display', 'Arial Narrow', sans-serif",
  fontData: `'JetBrains Mono', ${MONO_FALLBACK}`,
  displayWeight: '700',
  fontFaces: ['700 16px "Big Shoulders Stencil Display"', '500 12px "JetBrains Mono"'],
};

/** Knights: a surveyor's cyanotype sheets, pinned round the chart. */
const ATLAS: HudDress = {
  name: 'atlas',
  label: 'Cyanotype Atlas',
  ink: {
    ground: 0x102843,
    well: 0x0c1f36,
    frame: 0xd6e6f0,
    frameHi: 0xc9a45c,
    frameLo: 0x163f6e,
    head: 0x102843,
    title: 0xd6e6f0,
    text: 0xd6e6f0,
    textDim: 0xa8c2dc,
    tells: 0x7fb8d8,
    asks: 0xe04bb0,
    off: 0x5e7fa6,
  },
  fillAlpha: 0.97,
  quietFillAlpha: 0.97,
  fontDisplay: "'IM Fell English SC', Georgia, 'Times New Roman', serif",
  fontData: `'Courier Prime', 'Courier New', ${MONO_FALLBACK}`,
  displayWeight: '400',
  fontFaces: ['400 16px "IM Fell English SC"', '400 12px "Courier Prime"'],
};

export const HUD_DRESS: Record<HudDressName, HudDress> = {
  plate: PLATE,
  brass: BRASS,
  reef: REEF,
  cic: CIC,
  atlas: ATLAS,
};

/**
 * Which dress a navy wears — docs/ui-ux.md §12.5's table. Each follows the
 * navy's own Visual Identity (docs/factions.md): riveted and repaired, grown
 * rather than built, a regimented command, a surveyor's order.
 */
export const FACTION_DRESS: Record<Faction, Exclude<HudDressName, 'plate'>> = {
  [Faction.Bathyarch]: 'brass',
  [Faction.Pelagia]: 'reef',
  [Faction.Directorate]: 'cic',
  [Faction.Hadron]: 'atlas',
};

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
