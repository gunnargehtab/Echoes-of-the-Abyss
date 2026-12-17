/**
 * Navy dress, drawn — docs/ui-ux.md §12.5, docs/style-neon-noir.md "Navy dress".
 *
 * One kit per dress, each answering the same eight questions: how a panel, a
 * band, a key, a chip, a track, the SIG housing, the scope's bezel and the
 * ladder's tube are drawn. `EchoRenderer` asks the active kit and never names
 * a material, so a fifth dress is a fifth kit and no edit to the HUD.
 *
 * Three rules hold over every recipe here, and they are §12.5's:
 *
 * - **Inside the box.** A recipe draws within the rect it is handed. A lobe or
 *   a chamfer is cut *from* the panel, never added to it, so no dress costs
 *   more water than the Console's layout already spends.
 * - **No light.** Material is flat fills and hairlines. Nothing here takes a
 *   halo except a toggled key and the plate VI bevel, which are information
 *   and the port's own recipe.
 * - **Flat shapes only.** No gradients and no textures: a rail is three 1 px
 *   bands of its ramp. The HUD's Graphics are rebuilt every frame, and a
 *   `FillGradient` would be a texture per frame per panel.
 *
 * The ramps beside each kit are the dress's material table in the style guide,
 * beyond the twelve role inks `hudDress.ts` carries.
 */

import type { Graphics } from 'pixi.js';
import { HUD_DRESS, type DressInk, type HudDress, type HudDressName } from './hudDress.ts';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PanelOpts {
  /** Height of the header band, where the panel has a title. */
  headerH?: number;
  /** A block inside the console: it sits on the console's band, not on water. */
  quiet?: boolean;
  /** The rule under the header, where a navy's accent replaces the dress's own. */
  rule?: number;
  /** The title's drawn width, for a header shaped round its title. */
  titleW?: number;
}

export interface KeyState {
  /** Toggled on, or the tab on show. */
  active: boolean;
  /** False for a greyed control. */
  enabled: boolean;
  /** A tab on the console's top row, rather than a command cell. */
  tab?: boolean;
  /**
   * Lit because it waits on the player's next click: an order to aim, a
   * structure to place. Set with `active`; it is lit in what asks, where a
   * toggle is lit in what tells.
   */
  armed?: boolean;
}

export interface DressKit {
  dress: HudDress;
  /** Where a panel's title stands, from the panel's top-left. */
  titleAt: { x: number; y: number };
  /** Title letter-spacing, px. */
  titleSpacing: number;
  /**
   * A full-width band: the top strip or the console. `edge` faces the water.
   * `plainTo` is the x the strip's meter column ends at: a dress whose free
   * edge is shaped keeps it plain that far, under the readouts that stand on
   * the band's last pixels.
   */
  band(g: Graphics, box: Box, edge: 'top' | 'bottom', plainTo?: number): void;
  /** A panel with an optional header. */
  panel(g: Graphics, box: Box, opts?: PanelOpts): void;
  /** A command cell or a tab. */
  key(g: Graphics, box: Box, state: KeyState): void;
  /** The ink a key's label takes in `state`. */
  keyInk(state: KeyState): number;
  /**
   * The colour that label stands on: the key's face in `state`, composited
   * over the panel where the face is seen through. Rule 3 is measured on it.
   */
  keyFace(state: KeyState): number;
  /** A fleet chip: a hull in hand or a control group. */
  chip(g: Graphics, box: Box, on: boolean, hurt: number | null): void;
  /** An empty track: a production line, a hull bar. The caller fills it. */
  track(g: Graphics, box: Box): void;
  /** The SIG meter's housing, drawn under the bar. `stops` are 0 to 1. */
  housing(g: Graphics, bar: Box, stops: readonly number[]): void;
  /** What the housing lays over the bar: segment joints, stop marks. */
  housingOver(g: Graphics, bar: Box, stops: readonly number[]): void;
  /** The scope's bezel, round its square. */
  bezel(g: Graphics, box: Box): void;
  /** The depth ladder's tube, under its bands. */
  tube(g: Graphics, box: Box): void;
  /** The tube's frame, over its bands. */
  tubeOver(g: Graphics, box: Box): void;
  /** Rule 5's diagonal texture, at this alpha; 0 for a dress with none. */
  grainAlpha: number;
}

/** `over` laid on `under` at `alpha`, as one flat colour. */
const laid = (under: number, over: number, alpha: number): number => {
  const channel = (shift: number): number =>
    Math.round(((under >> shift) & 0xff) * (1 - alpha) + ((over >> shift) & 0xff) * alpha);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
};

const fill = (g: Graphics, x: number, y: number, w: number, h: number, color: number, alpha = 1) =>
  g.rect(x, y, w, h).fill({ color, alpha });

const outline = (g: Graphics, b: Box, inset: number, color: number, alpha = 1, width = 1) =>
  g
    .rect(b.x + inset + 0.5, b.y + inset + 0.5, b.w - inset * 2 - 1, b.h - inset * 2 - 1)
    .stroke({ width, color, alpha });

/** The four corners of a box, `inset` in from each. */
function corners(b: Box, inset: number): Array<[number, number]> {
  return [
    [b.x + inset, b.y + inset],
    [b.x + b.w - inset, b.y + inset],
    [b.x + inset, b.y + b.h - inset],
    [b.x + b.w - inset, b.y + b.h - inset],
  ];
}

// --- Plate VI ----------------------------------------------------------------

/**
 * The plate VI card, as numbers — docs/style-neon-noir.md "UI chrome".
 *
 * The section is an anatomy and the match HUD had never implemented it: panels
 * were a hairline box on near-black, which is most of what "the HUD looks
 * underwhelming" turned out to mean (docs/concept-art/hud-mockups/). These are
 * that anatomy's six rules with the numbers the section gives.
 */
export const PLATE_VI = {
  /** Rule 2 — a 1px bevel in the chrome voice, dimmed to 40% when inactive. */
  BEVEL_ALPHA: 0.62,
  QUIET_BEVEL_ALPHA: 0.35,
  /**
   * The halo of the glow recipe: the same colour, low alpha, greater width.
   * Exactly one per plate — the recipe's budget is two halo layers per element
   * and forbids them stacking on neighbours, and a console of touching blocks
   * is precisely where bloom-everything would happen.
   */
  HALO_WIDTH: 3,
  HALO_ALPHA: 0.18,
  /** Rule 4 — corner registration ticks, the survey marks, instead of a radius. */
  TICK: 7,
  /** Rule 3 — the thin cyan rule under a header band. */
  HEADER_RULE_ALPHA: 0.45,
} as const;

function plateKit(): DressKit {
  const dress = HUD_DRESS.plate;
  const ink = dress.ink;
  /** A key's face over its panel: glass when lit, a dark well when not. */
  const face = (state: KeyState): { color: number; alpha: number } => ({
    color: state.active ? ink.ground : 0x000000,
    alpha: (state.enabled ? 1 : 0.35) * (state.active ? 0.9 : 0.45),
  });
  /**
   * Glass, one bevel with one halo, corner registration ticks, and the thin
   * cyan rule under a header band. The halo is drawn before the bevel so the
   * 1px core sits on top of its own bloom rather than under it; `quiet` is the
   * section's inactive state, which keeps the glass and drops the halo rather
   * than greying out. Ticks are eight short rects rather than a rounded rect,
   * because the survey marks are the point: the style guide caps a radius at
   * 4px and asks for registration marks instead.
   */
  const panel = (g: Graphics, b: Box, opts: PanelOpts = {}): void => {
    const quiet = opts.quiet === true;
    const { x, y, w, h } = b;
    g.rect(x, y, w, h).fill({
      color: ink.ground,
      alpha: quiet ? dress.quietFillAlpha : dress.fillAlpha,
    });
    if (!quiet) {
      g.rect(x, y, w, h).stroke({
        width: PLATE_VI.HALO_WIDTH,
        color: ink.frame,
        alpha: PLATE_VI.HALO_ALPHA,
      });
    }
    g.rect(x, y, w, h).stroke({
      width: 1,
      color: ink.frame,
      alpha: quiet ? PLATE_VI.QUIET_BEVEL_ALPHA : PLATE_VI.BEVEL_ALPHA,
    });
    if (opts.headerH !== undefined) {
      g.rect(x, y + opts.headerH, w, 1).fill({
        color: opts.rule ?? ink.tells,
        alpha: PLATE_VI.HEADER_RULE_ALPHA,
      });
    }
    const t = PLATE_VI.TICK;
    for (const [cx, cy, sx, sy] of [
      [x, y, 1, 1],
      [x + w, y, -1, 1],
      [x, y + h, 1, -1],
      [x + w, y + h, -1, -1],
    ] as const) {
      g.rect(sx > 0 ? cx : cx - t, sy > 0 ? cy : cy - 1, t, 1).fill({ color: ink.frame });
      g.rect(sx > 0 ? cx : cx - 1, sy > 0 ? cy : cy - t, 1, t).fill({ color: ink.frame });
    }
  };
  return {
    dress,
    titleAt: { x: 8, y: 4 },
    titleSpacing: 2,
    band: (g, b) => panel(g, b),
    panel,
    key(g, b, state) {
      const alpha = state.enabled ? 1 : 0.35;
      // Neon is edges, never fills (docs/style-neon-noir.md): activeness lives
      // in the bevel's brightness; inactive bevels dim to 40 %.
      g.roundRect(b.x, b.y, b.w, b.h, 6).fill(face(state));
      g.roundRect(b.x, b.y, b.w, b.h, 6).stroke({
        width: 1,
        color: ink.frame,
        alpha: alpha * (state.active ? 1 : 0.4),
      });
    },
    keyInk: (state) => (state.enabled ? ink.text : ink.textDim),
    // An armed key needs no ink of its own here: the card's bevel is already
    // what asks, and a lit key's bevel is at full strength.
    keyFace: (state) => laid(ink.ground, face(state).color, face(state).alpha),
    chip(g, b, on, hurt) {
      g.rect(b.x, b.y, b.w, b.h).fill({ color: ink.ground, alpha: on ? 0.85 : 0.4 });
      g.rect(b.x, b.y, b.w, b.h).stroke({
        width: 1,
        color: hurt ?? ink.tells,
        alpha: on ? 0.55 : 0.16,
      });
    },
    track(g, b) {
      g.rect(b.x, b.y, b.w, b.h).fill({ color: 0x000000, alpha: 0.5 });
      g.rect(b.x, b.y, b.w, b.h).stroke({ width: 1, color: ink.frame, alpha: 0.35 });
    },
    housing(g, b) {
      g.rect(b.x, b.y, b.w, b.h).fill({ color: 0x000000, alpha: 0.5 });
    },
    housingOver() {},
    bezel() {},
    tube(g, b) {
      g.rect(b.x, b.y, b.w, b.h).fill({ color: ink.ground, alpha: 0.85 });
    },
    tubeOver(g, b) {
      g.rect(b.x, b.y, b.w, b.h).stroke({
        width: PLATE_VI.HALO_WIDTH,
        color: ink.frame,
        alpha: PLATE_VI.HALO_ALPHA,
      });
      g.rect(b.x, b.y, b.w, b.h).stroke({
        width: 1,
        color: ink.frame,
        alpha: PLATE_VI.BEVEL_ALPHA,
      });
    },
    grainAlpha: 0.035,
  };
}

// --- Brass Bathysphere -------------------------------------------------------

/** The brass ramp, light to shadow, and the dress's other materials. */
const BRASS = {
  specCap: 0xf6e2ae,
  brassHi: 0xe8c98a,
  brass: 0xb08d57,
  brassLow: 0x5a4527,
  engraving: 0x2a1f10,
  recess: 0x1a130a,
  verdigris: 0x3e8e7e,
  enamelHi: 0x8a2d33,
  glassDeep: 0x061517,
  litLabel: 0xc4ede2,
  /** A dead key's face: pewter, dark enough to hold the label ink at 4.5:1. */
  offLow: 0x37342f,
  /** How strongly a lit key's face takes its light. */
  LIT_ALPHA: 0.28,
} as const;

function brassKit(): DressKit {
  const dress = HUD_DRESS.brass;
  const ink = dress.ink;
  /** A key's face: bakelite, or pewter when dead. */
  const face = (state: KeyState): number => (state.enabled ? ink.well : BRASS.offLow);
  /** What lights a key from within: verdigris toggled, rose armed, nothing idle. */
  const light = (state: KeyState): number | null =>
    !state.active || !state.enabled ? null : state.armed ? ink.asks : BRASS.verdigris;
  /** A horizontal rail, five pixels of the ramp over an engraved line. */
  const rail = (g: Graphics, x: number, y: number, w: number): void => {
    fill(g, x, y, w, 1, BRASS.specCap);
    fill(g, x, y + 1, w, 1, BRASS.brassHi);
    fill(g, x, y + 2, w, 2, BRASS.brass);
    fill(g, x, y + 4, w, 1, BRASS.brassLow);
    fill(g, x, y + 5, w, 1, BRASS.engraving);
  };
  /** A domed rivet: a brass cap with its own speck of light. */
  const rivet = (g: Graphics, x: number, y: number): void => {
    g.circle(x, y, 2.5).fill({ color: BRASS.brassLow });
    g.circle(x, y, 1.8).fill({ color: BRASS.brassHi });
    g.circle(x - 0.6, y - 0.6, 0.7).fill({ color: BRASS.specCap });
  };
  /** A frame of the ramp, four hairlines deep, over a verdigris inner line. */
  const frame = (g: Graphics, b: Box): void => {
    outline(g, b, 0, BRASS.engraving);
    outline(g, b, 1, BRASS.brassHi);
    outline(g, b, 2, BRASS.brass);
    outline(g, b, 3, BRASS.brassLow);
    outline(g, b, 4, BRASS.verdigris, 0.55);
  };
  return {
    dress,
    titleAt: { x: 22, y: 5 },
    titleSpacing: 2,
    band(g, b, edge) {
      fill(g, b.x, b.y, b.w, b.h, BRASS.glassDeep, 0.94);
      if (edge === 'bottom') {
        // The strip's second row of readouts runs to its last pixels: the
        // loud count's feet stand on the row above the edge. So the rail is
        // one line here. A second would run through those feet, and brass is
        // close enough to the label's ink to swallow them.
        fill(g, b.x, b.y + b.h - 1, b.w, 1, BRASS.brassHi);
        return;
      }
      rail(g, b.x, b.y, b.w);
      // One pinstripe inside the rail, the lintel's engraved line.
      fill(g, b.x, b.y + 8, b.w, 1, BRASS.verdigris, 0.45);
    },
    panel(g, b, opts = {}) {
      fill(g, b.x, b.y, b.w, b.h, ink.ground, opts.quiet ? dress.quietFillAlpha : dress.fillAlpha);
      if (opts.headerH !== undefined) {
        const hh = opts.headerH;
        // The header rail: polished brass, lit along its top, engraved below.
        fill(g, b.x + 4, b.y + 4, b.w - 8, hh - 4, BRASS.brass);
        fill(g, b.x + 4, b.y + 4, b.w - 8, 1, BRASS.specCap);
        fill(g, b.x + 4, b.y + 5, b.w - 8, 2, BRASS.brassHi);
        fill(g, b.x + 4, b.y + hh - 2, b.w - 8, 2, BRASS.brassLow);
        // The oxblood cartouche behind the title, pointed at both ends.
        const cw = Math.min(b.w - 20, (opts.titleW ?? 60) + 28);
        const cx = b.x + 8;
        const top = b.y + 6;
        const bottom = b.y + hh - 3;
        const mid = (top + bottom) / 2;
        const point = 7;
        const lozenge = (pad: number): number[] => [
          cx + point + pad,
          top + pad,
          cx + cw - point - pad,
          top + pad,
          cx + cw - pad * 1.4,
          mid,
          cx + cw - point - pad,
          bottom - pad,
          cx + point + pad,
          bottom - pad,
          cx + pad * 1.4,
          mid,
        ];
        g.poly(lozenge(0)).fill({ color: BRASS.engraving });
        g.poly(lozenge(1)).fill({ color: ink.head });
        fill(g, cx + point + 1, top + 1, cw - point * 2 - 2, 1, BRASS.enamelHi);
        // Engraved pinstripes run the rest of the rail.
        const px = cx + cw + 6;
        const pw = b.x + b.w - 10 - px;
        if (pw > 12) {
          fill(g, px, mid - 2, pw, 1, BRASS.engraving, 0.55);
          fill(g, px, mid + 1, pw, 1, BRASS.engraving, 0.55);
        }
        fill(g, b.x + 4, b.y + hh, b.w - 8, 1, opts.rule ?? BRASS.engraving);
      }
      frame(g, b);
      for (const [x, y] of corners(b, 7)) rivet(g, x, y);
    },
    key(g, b, state) {
      // Black bakelite in a brass collar. Toggled, the collar goes to
      // verdigris and the face is lit from within; armed, both are rose;
      // greyed, it is pewter.
      const lit = light(state);
      const collar = !state.enabled ? ink.off : (lit ?? BRASS.brass);
      const r = state.tab ? 4 : 7;
      g.roundRect(b.x, b.y, b.w, b.h, r).fill({ color: BRASS.engraving });
      g.roundRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, r - 1).fill({ color: collar });
      fill(
        g,
        b.x + r,
        b.y + 1,
        b.w - r * 2,
        1,
        state.enabled ? (state.active ? BRASS.litLabel : BRASS.specCap) : ink.off,
        state.enabled ? 0.8 : 0.4
      );
      g.roundRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6, Math.max(2, r - 3)).fill({
        color: face(state),
      });
      if (lit !== null) {
        g.roundRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6, Math.max(2, r - 3)).fill({
          color: lit,
          alpha: BRASS.LIT_ALPHA,
        });
      }
    },
    keyInk: (state) =>
      !state.enabled
        ? ink.textDim
        : state.active && state.armed !== true
          ? BRASS.litLabel
          : ink.text,
    keyFace: (state) => {
      const lit = light(state);
      return lit === null ? face(state) : laid(face(state), lit, BRASS.LIT_ALPHA);
    },
    chip(g, b, on, hurt) {
      fill(g, b.x, b.y, b.w, b.h, on ? ink.well : BRASS.glassDeep, on ? 0.95 : 0.6);
      outline(g, b, 0, BRASS.engraving);
      outline(g, b, 1, hurt ?? (on ? BRASS.brass : BRASS.brassLow), 1, on ? 2 : 1);
    },
    track(g, b) {
      fill(g, b.x - 1, b.y - 1, b.w + 2, b.h + 2, BRASS.brassLow);
      fill(g, b.x, b.y, b.w, b.h, BRASS.recess);
    },
    housing(g, b, stops) {
      // A sight glass in a brass bezel, its two stops notched into the brass.
      fill(g, b.x - 4, b.y - 4, b.w + 8, b.h + 8, BRASS.engraving);
      fill(g, b.x - 3, b.y - 3, b.w + 6, b.h + 6, BRASS.brass);
      fill(g, b.x - 3, b.y - 3, b.w + 6, 1, BRASS.specCap);
      fill(g, b.x - 3, b.y + b.h + 2, b.w + 6, 1, BRASS.brassLow);
      fill(g, b.x - 1, b.y - 1, b.w + 2, b.h + 2, BRASS.recess);
      for (const stop of stops) {
        const sx = Math.round(b.x + b.w * stop);
        fill(g, sx - 1, b.y - 3, 2, 2, BRASS.engraving);
        fill(g, sx - 1, b.y + b.h + 1, 2, 2, BRASS.engraving);
      }
    },
    housingOver() {},
    bezel(g, b) {
      const o: Box = { x: b.x - 5, y: b.y - 5, w: b.w + 10, h: b.h + 10 };
      outline(g, o, 0, BRASS.engraving);
      outline(g, o, 1, BRASS.brassHi);
      outline(g, o, 2, BRASS.brass, 1, 2);
      outline(g, o, 4, BRASS.brassLow);
      for (const [x, y] of corners(o, 2.5)) rivet(g, x, y);
    },
    tube(g, b) {
      fill(g, b.x, b.y, b.w, b.h, BRASS.glassDeep, 0.92);
    },
    tubeOver(g, b) {
      outline(g, { x: b.x - 1, y: b.y, w: b.w + 2, h: b.h }, 0, BRASS.brass);
      // Brass caps close the glass at both ends.
      for (const y of [b.y - 5, b.y + b.h]) {
        fill(g, b.x - 3, y, b.w + 6, 5, BRASS.brass);
        fill(g, b.x - 3, y, b.w + 6, 1, BRASS.specCap);
        fill(g, b.x - 3, y + 4, b.w + 6, 1, BRASS.brassLow);
      }
    },
    grainAlpha: 0,
  };
}

// --- Living Reef -------------------------------------------------------------

/**
 * How deep a lobe is cut into a shell's free edge, and how wide one is. The
 * strip's are shallow because its second row of readouts stands in its last
 * twelve pixels, and a deep valley would run its rim through them.
 */
const REEF_LOBE = { DEPTH: 7, STRIP_DEPTH: 3, PITCH: 46 } as const;

/** How opaque a key's membrane is over its shell, live and greyed. */
const REEF_KEY = { FACE: 0.78, FACE_OFF: 0.4 } as const;

function reefKit(): DressKit {
  const dress = HUD_DRESS.reef;
  const ink = dress.ink;
  /** A key's membrane over its shell. */
  const face = (state: KeyState): { color: number; alpha: number } => ({
    color: ink.well,
    alpha: state.enabled ? REEF_KEY.FACE : REEF_KEY.FACE_OFF,
  });
  /**
   * A band's free edge, lobed: points along a row of half-ellipses bulging
   * toward the water, so the shell is one polygon and its alpha never stacks.
   */
  const lobes = (x: number, y: number, w: number, toward: 1 | -1, depth: number): number[] => {
    const points: number[] = [];
    const count = Math.max(1, Math.round(w / REEF_LOBE.PITCH));
    const pitch = w / count;
    const STEPS = 6;
    for (let i = 0; i < count; i++) {
      for (let s = 0; s <= STEPS; s++) {
        const t = s / STEPS;
        points.push(x + (i + t) * pitch, y - toward * Math.sin(t * Math.PI) * depth);
      }
    }
    return points;
  };
  return {
    dress,
    titleAt: { x: 14, y: 4 },
    titleSpacing: 1,
    band(g, b, edge, plainTo = b.x) {
      // The lobes are cut from the band's own depth: the edge it is handed is
      // the lobes' crest, and the shell's body starts a lobe below it.
      const toward = edge === 'bottom' ? -1 : 1;
      const depth = edge === 'bottom' ? REEF_LOBE.STRIP_DEPTH : REEF_LOBE.DEPTH;
      // The crest stops a stroke short of the edge, and the rim a stroke short
      // of each side, so the rim's own width stays inside the box.
      const lip = 1.25;
      const base = edge === 'bottom' ? b.y + b.h - depth - lip : b.y + depth + lip;
      const far = edge === 'bottom' ? b.y : b.y + b.h;
      // A plain lip first, under the SIG column: a lobe's valley there would
      // run the rim through the loud count that stands on the strip's foot.
      const crest = base - toward * depth;
      const from = Math.max(b.x + lip, plainTo);
      const rim = [
        b.x + lip,
        crest,
        ...lobes(from, base, b.x + b.w - lip - from, toward, depth).map((v, i) =>
          i === 1 ? crest : v
        ),
      ];
      g.poly([...rim, b.x + b.w - lip, far, b.x + lip, far]).fill({ color: ink.well, alpha: 0.72 });
      g.moveTo(rim[0]!, rim[1]!);
      for (let i = 2; i < rim.length; i += 2) g.lineTo(rim[i]!, rim[i + 1]!);
      g.stroke({ width: 1.5, color: ink.frame, alpha: 0.42, join: 'round' });
      // The nacre's sheen: one violet line inside the console's rim. The
      // strip has no room for it under its readouts.
      if (edge === 'top') fill(g, b.x, base + 4, b.w, 1, ink.frameHi, 0.22);
    },
    panel(g, b, opts = {}) {
      const r = Math.min(16, b.h / 4);
      g.roundRect(b.x, b.y, b.w, b.h, r).fill({
        color: ink.ground,
        alpha: opts.quiet ? dress.quietFillAlpha : dress.fillAlpha,
      });
      // Pearl rim, then the two sheens inside it. Pearl carries no light.
      g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, r).stroke({
        width: 1.5,
        color: ink.frame,
        alpha: 0.5,
      });
      g.roundRect(b.x + 3.5, b.y + 3.5, b.w - 7, b.h - 7, Math.max(2, r - 3)).stroke({
        width: 1,
        color: ink.frameHi,
        alpha: 0.26,
      });
      // A radiolarian lattice in the far corner: three rings and their spokes.
      const cx = b.x + b.w - 20;
      const cy = b.y + b.h - 20;
      for (const radius of [5, 10, 15]) {
        g.circle(cx, cy, radius).stroke({ width: 1, color: ink.frameLo, alpha: 0.1 });
      }
      if (opts.headerH !== undefined) {
        fill(
          g,
          b.x + 12,
          b.y + opts.headerH,
          b.w - 24,
          1,
          opts.rule ?? ink.frame,
          opts.rule ? 1 : 0.2
        );
      }
    },
    key(g, b, state) {
      const r = state.tab ? 8 : Math.min(b.h / 2, 18);
      g.roundRect(b.x, b.y, b.w, b.h, r).fill(face(state));
      if (state.active && state.enabled) {
        // A toggled key is information, so it is the one thing here that
        // glows: in what tells, or in what asks while it waits on a click.
        const lit = state.armed ? ink.asks : ink.tells;
        g.roundRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4, Math.max(2, r - 2)).stroke({
          width: 4,
          color: lit,
          alpha: 0.16,
        });
        g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, r).stroke({
          width: 1.5,
          color: lit,
          alpha: 0.9,
        });
      } else {
        g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, r).stroke({
          width: 1,
          color: state.enabled ? ink.frame : ink.off,
          alpha: state.enabled ? 0.38 : 0.22,
        });
      }
    },
    keyInk: (state) =>
      !state.enabled ? ink.off : !state.active ? ink.text : state.armed ? ink.asks : ink.tells,
    keyFace: (state) => laid(ink.ground, face(state).color, face(state).alpha),
    chip(g, b, on, hurt) {
      const r = Math.min(b.h / 2, 14);
      g.roundRect(b.x, b.y, b.w, b.h, r).fill({ color: ink.well, alpha: on ? 0.85 : 0.45 });
      g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, r).stroke({
        width: on ? 1.5 : 1,
        color: hurt ?? (on ? ink.tells : ink.frame),
        alpha: on ? 0.8 : 0.22,
      });
    },
    track(g, b) {
      g.roundRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, (b.h + 2) / 2).fill({
        color: ink.well,
        alpha: 0.9,
      });
      g.roundRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2, (b.h + 2) / 2).stroke({
        width: 1,
        color: ink.frame,
        alpha: 0.28,
      });
    },
    housing(g, b, stops) {
      // A membrane tube, wide enough that the bar's corners stay inside its ends.
      const t: Box = { x: b.x - 7, y: b.y - 4, w: b.w + 14, h: b.h + 8 };
      g.roundRect(t.x, t.y, t.w, t.h, t.h / 2).fill({ color: ink.well, alpha: 0.85 });
      g.roundRect(t.x + 0.5, t.y + 0.5, t.w - 1, t.h - 1, t.h / 2).stroke({
        width: 1.5,
        color: ink.frame,
        alpha: 0.5,
      });
      // A pearl bead on the rim over each stop.
      for (const stop of stops) {
        g.circle(b.x + b.w * stop, t.y + 0.5, 2.5).fill({ color: ink.frame, alpha: 0.9 });
      }
    },
    housingOver() {},
    bezel(g, b) {
      g.roundRect(b.x - 4.5, b.y - 4.5, b.w + 9, b.h + 9, 12).stroke({
        width: 1.5,
        color: ink.frame,
        alpha: 0.5,
      });
      g.roundRect(b.x - 1.5, b.y - 1.5, b.w + 3, b.h + 3, 9).stroke({
        width: 1,
        color: ink.frameHi,
        alpha: 0.3,
      });
      // Beads at the four bearings, the lattice's nodes.
      for (const [x, y] of [
        [b.x + b.w / 2, b.y - 4.5],
        [b.x + b.w + 4.5, b.y + b.h / 2],
        [b.x + b.w / 2, b.y + b.h + 4.5],
        [b.x - 4.5, b.y + b.h / 2],
      ] as const) {
        g.circle(x, y, 2.5).fill({ color: ink.frame, alpha: 0.85 });
      }
    },
    tube(g, b) {
      g.roundRect(b.x - 1, b.y - 6, b.w + 2, b.h + 12, (b.w + 2) / 2).fill({
        color: ink.well,
        alpha: 0.85,
      });
    },
    tubeOver(g, b) {
      g.roundRect(b.x - 1.5, b.y - 6.5, b.w + 3, b.h + 13, (b.w + 3) / 2).stroke({
        width: 1.5,
        color: ink.frame,
        alpha: 0.45,
      });
    },
    grainAlpha: 0,
  };
}

// --- Abyssal CIC -------------------------------------------------------------

/** The gunmetal ramp and the glass it holds back. */
const CIC = {
  gun950: 0x0a0e12,
  gun900: 0x12171d,
  gun700: 0x2a333e,
  gun600: 0x3a4552,
  portEdge: 0x2f7e78,
  /** A panel's chamfer, and a key's. */
  CHAMFER: 10,
  /** The SIG pod's segments: twenty, so 30 and 65 fall near joints 6 and 13. */
  SEGMENTS: 20,
} as const;

function cicKit(): DressKit {
  const dress = HUD_DRESS.cic;
  const ink = dress.ink;
  /** A key's cap: dead gunmetal, live gunmetal, or the glass over its backlight. */
  const cap = (state: KeyState): number =>
    !state.enabled ? CIC.gun900 : state.active ? ink.well : CIC.gun700;
  /** A box with its top-right and bottom-left corners cut. */
  const chamfered = (b: Box, c: number, inset = 0): number[] => [
    b.x + inset,
    b.y + inset,
    b.x + b.w - c - inset * 0.4,
    b.y + inset,
    b.x + b.w - inset,
    b.y + c + inset * 0.4,
    b.x + b.w - inset,
    b.y + b.h - inset,
    b.x + c + inset * 0.4,
    b.y + b.h - inset,
    b.x + inset,
    b.y + b.h - c - inset * 0.4,
  ];
  /** A cap screw: the family motif, a bolted pressure port. */
  const screw = (g: Graphics, x: number, y: number): void => {
    g.circle(x, y, 2.4).fill({ color: CIC.gun600 });
    g.circle(x, y, 2.4).stroke({ width: 1, color: CIC.gun950 });
    fill(g, x - 1.5, y - 0.5, 3, 1, CIC.gun950);
  };
  return {
    dress,
    titleAt: { x: 12, y: 3 },
    titleSpacing: 2,
    band(g, b, edge) {
      fill(g, b.x, b.y, b.w, b.h, CIC.gun900, 0.96);
      // The one titanium edge that runs the whole console. One line on the
      // strip, whose loud count stands on the row above it and is inked close
      // to titanium; three and a shadow line on the console, which has the room.
      if (edge === 'bottom') {
        fill(g, b.x, b.y + b.h - 1, b.w, 1, ink.frameHi, 0.85);
        return;
      }
      fill(g, b.x, b.y, b.w, 1, ink.frameHi, 0.85);
      fill(g, b.x, b.y + 1, b.w, 2, ink.frame, 0.55);
      fill(g, b.x, b.y + 3, b.w, 1, CIC.gun950);
    },
    panel(g, b, opts = {}) {
      const c = Math.min(CIC.CHAMFER, b.h / 4);
      g.poly(chamfered(b, c)).fill({
        color: ink.ground,
        alpha: opts.quiet ? dress.quietFillAlpha : dress.fillAlpha,
      });
      const hh = opts.headerH ?? 0;
      // The well: water-tinted glass below the header, behind a port edge.
      const well: Box = { x: b.x + 5, y: b.y + hh + 4, w: b.w - 10, h: b.h - hh - 9 };
      if (well.h > 8) {
        fill(g, well.x, well.y, well.w, well.h, ink.well, 0.72);
        outline(g, well, 0, CIC.portEdge, 0.42);
      }
      if (opts.headerH !== undefined) {
        // The title plate: an engraved gunmetal tab, chamfered like its panel.
        const tw = Math.min(b.w - 30, (opts.titleW ?? 60) + 22);
        g.poly([
          b.x + 5,
          b.y + 3,
          b.x + 5 + tw,
          b.y + 3,
          b.x + 5 + tw + 6,
          b.y + 9,
          b.x + 5 + tw + 6,
          b.y + hh - 1,
          b.x + 5,
          b.y + hh - 1,
        ]).fill({ color: ink.head });
        fill(g, b.x + 5, b.y + 3, tw, 1, ink.frame, 0.5);
        fill(g, b.x + 5, b.y + hh, b.w - 10, 1, opts.rule ?? CIC.gun950);
      }
      // Inset, so a mitred corner's stroke stays inside the box.
      g.poly(chamfered(b, c, 0.75)).stroke({ width: 1, color: CIC.gun600 });
      // Lit along the top and the left, where the room's light falls.
      fill(g, b.x + 1, b.y + 1, b.w - c - 2, 1, ink.frameHi, 0.4);
      fill(g, b.x + 1, b.y + 1, 1, b.h - c - 2, ink.frameHi, 0.22);
      screw(g, b.x + b.w - 7, b.y + b.h - 7);
      screw(g, b.x + 7, b.y + b.h - 7 - (b.h > 60 ? 0 : 2));
    },
    key(g, b, state) {
      // A recessed cap. Toggled, it sits lit over its own backlight: cyan
      // tells, and magenta asks while the order waits on a click.
      g.roundRect(b.x, b.y, b.w, b.h, 2).fill({ color: CIC.gun950 });
      g.roundRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 2).fill({ color: cap(state) });
      if (!state.enabled) return;
      fill(g, b.x + 2, b.y + 1, b.w - 4, 1, ink.frameHi, state.active ? 0.2 : 0.38);
      fill(g, b.x + 1, b.y + 2, 1, b.h - 4, ink.frameHi, 0.18);
      if (state.active) {
        const lit = state.armed ? ink.asks : ink.tells;
        g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 2).stroke({
          width: 1,
          color: lit,
          alpha: 0.75,
        });
        fill(g, b.x + 3, b.y + b.h - 4, b.w - 6, 2, lit, 0.9);
      }
    },
    // A dead cap keeps its label in the label ink: gunmetal on gunmetal was
    // 1.85:1, and a greyed order still has to be read to be asked about.
    keyInk: (state) => (state.enabled ? ink.text : ink.textDim),
    keyFace: cap,
    chip(g, b, on, hurt) {
      fill(g, b.x, b.y, b.w, b.h, on ? CIC.gun700 : CIC.gun900);
      outline(g, b, 0, hurt ?? (on ? ink.frame : CIC.gun600), on ? 0.9 : 0.7);
      if (on) fill(g, b.x + 2, b.y + b.h - 3, b.w - 4, 2, hurt ?? ink.tells, 0.85);
    },
    track(g, b) {
      fill(g, b.x - 1, b.y - 1, b.w + 2, b.h + 2, CIC.gun950);
      fill(g, b.x, b.y, b.w, b.h, CIC.gun900);
    },
    housing(g, b) {
      const pod: Box = { x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 };
      fill(g, pod.x, pod.y, pod.w, pod.h, CIC.gun950);
      outline(g, pod, 0, CIC.gun600);
      fill(g, pod.x + 1, pod.y + 1, pod.w - 2, 1, ink.frameHi, 0.35);
    },
    housingOver(g, b, stops) {
      // Segment joints over the bar, and the two stops cut full height.
      const step = b.w / CIC.SEGMENTS;
      for (let i = 1; i < CIC.SEGMENTS; i++) {
        fill(g, Math.round(b.x + i * step), b.y, 1, b.h, CIC.gun950);
      }
      for (const stop of stops) {
        fill(g, Math.round(b.x + b.w * stop) - 1, b.y - 3, 2, b.h + 6, ink.frame);
      }
    },
    bezel(g, b) {
      const o: Box = { x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 };
      outline(g, o, 0, CIC.gun600, 1, 2);
      outline(g, o, 2, CIC.gun950);
      // A tick at each bearing, cut into the bezel.
      fill(g, b.x + b.w / 2 - 1, o.y, 2, 4, ink.frameHi);
      fill(g, b.x + b.w / 2 - 1, o.y + o.h - 4, 2, 4, ink.frame);
      fill(g, o.x, b.y + b.h / 2 - 1, 4, 2, ink.frame);
      fill(g, o.x + o.w - 4, b.y + b.h / 2 - 1, 4, 2, ink.frame);
    },
    tube(g, b) {
      fill(g, b.x - 2, b.y - 2, b.w + 4, b.h + 4, CIC.gun950);
      fill(g, b.x, b.y, b.w, b.h, ink.well, 0.95);
    },
    tubeOver(g, b) {
      outline(g, { x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 4 }, 0, CIC.gun600);
      fill(g, b.x - 1, b.y - 1, 1, b.h + 2, ink.frameHi, 0.4);
    },
    grainAlpha: 0.03,
  };
}

// --- Cyanotype Atlas ---------------------------------------------------------

/** The paper's own inks, beyond its roles. */
const ATLAS = {
  card: 0x163454,
  cardLit: 0x1e4268,
  /** How much of a filed (greyed) card shows over its sheet. */
  CARD_OFF: 0.45,
  /** The SIG scale's minor divisions: one every ten. */
  DIVISIONS: 10,
} as const;

function atlasKit(): DressKit {
  const dress = HUD_DRESS.atlas;
  const ink = dress.ink;
  /** A key's card over its sheet: lit when on, mostly filed away when greyed. */
  const face = (state: KeyState): { color: number; alpha: number } => ({
    color: state.active ? ATLAS.cardLit : ATLAS.card,
    alpha: state.enabled ? 1 : ATLAS.CARD_OFF,
  });
  /** A brass pin holding a sheet's corner. */
  const pin = (g: Graphics, x: number, y: number): void => {
    g.circle(x, y, 2.6).fill({ color: ink.frameLo });
    g.circle(x, y, 2).fill({ color: ink.frameHi });
  };
  /** A sheet's ruled border: one firm rule and a faint one inside it. */
  const ruled = (g: Graphics, b: Box): void => {
    outline(g, b, 0, ink.frame, 0.62);
    outline(g, b, 3, ink.frame, 0.26);
  };
  return {
    dress,
    titleAt: { x: 12, y: 3 },
    titleSpacing: 1.5,
    band(g, b, edge) {
      // The desk under the sheets: the darker of the paper's two blues.
      fill(g, b.x, b.y, b.w, b.h, ink.well, dress.fillAlpha);
      if (edge === 'bottom') {
        // One rule: the strip's readouts stand where a second would run.
        fill(g, b.x, b.y + b.h - 1, b.w, 1, ink.frame, 0.7);
        return;
      }
      fill(g, b.x, b.y, b.w, 1, ink.frame, 0.7);
      fill(g, b.x, b.y + 3, b.w, 1, ink.frame, 0.3);
    },
    panel(g, b, opts = {}) {
      fill(g, b.x, b.y, b.w, b.h, ink.ground, opts.quiet ? dress.quietFillAlpha : dress.fillAlpha);
      // The emulsion's brushed fringe: a darker band inside the top edge.
      fill(g, b.x + 1, b.y + 1, b.w - 2, 3, ink.frameLo, 0.35);
      ruled(g, b);
      if (opts.headerH !== undefined) {
        const y = b.y + opts.headerH;
        fill(g, b.x + 8, y, b.w - 16, 1, opts.rule ?? ink.frame, opts.rule ? 1 : 0.5);
        // The engraver's diamond closes the rule.
        const dx = b.x + b.w - 14;
        g.poly([dx, y - 3, dx + 3, y + 0.5, dx, y + 4, dx - 3, y + 0.5]).fill({
          color: opts.rule ?? ink.frame,
          alpha: 0.9,
        });
      }
      pin(g, b.x + b.w - 7, b.y + 7);
      pin(g, b.x + 7, b.y + b.h - 7);
    },
    key(g, b, state) {
      // An index card, its top-right corner dog-eared.
      const ear = state.tab ? 0 : 7;
      const cut = (inset: number): number[] => [
        b.x + inset,
        b.y + inset,
        b.x + b.w - ear - inset * 0.4,
        b.y + inset,
        b.x + b.w - inset,
        b.y + ear + inset * 0.4,
        b.x + b.w - inset,
        b.y + b.h - inset,
        b.x + inset,
        b.y + b.h - inset,
      ];
      (ear > 0 ? g.poly(cut(0)) : g.rect(b.x, b.y, b.w, b.h)).fill(face(state));
      // What a lit card is ruled in: the paper's tells ink, or what asks
      // while the order waits on a click.
      const lit = state.armed ? ink.asks : ink.tells;
      // Inset, so a mitred corner's stroke stays inside the cell. A tab has no
      // ear, and a cut of nothing would be two points on one corner.
      const edge = {
        width: 1,
        color: state.active && state.enabled ? lit : ink.frame,
        alpha: !state.enabled ? 0.22 : state.active ? 1 : 0.5,
      };
      if (ear > 0) g.poly(cut(0.75)).stroke(edge);
      else g.rect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1).stroke(edge);
      if (ear > 0 && state.enabled) {
        g.moveTo(b.x + b.w - ear, b.y + 1)
          .lineTo(b.x + b.w - ear, b.y + ear)
          .lineTo(b.x + b.w - 1, b.y + ear)
          .stroke({ width: 1, color: ink.frame, alpha: 0.4 });
      }
      // The card's head rule, as on a filed index card.
      if (state.enabled) {
        fill(g, b.x + 4, b.y + 4, b.w - 8 - ear, 1, state.active ? lit : ink.frame, 0.3);
      }
    },
    // A filed card keeps its label in the label ink: the unlit-lamp blue was
    // 3.36:1 on the faded card.
    keyInk: (state) => (state.enabled ? ink.text : ink.textDim),
    keyFace: (state) => laid(ink.ground, face(state).color, face(state).alpha),
    chip(g, b, on, hurt) {
      fill(g, b.x, b.y, b.w, b.h, on ? ATLAS.card : ink.well, on ? 1 : 0.7);
      outline(g, b, 0, hurt ?? ink.frame, on ? 0.7 : 0.25);
    },
    track(g, b) {
      fill(g, b.x, b.y, b.w, b.h, ink.well);
      outline(g, { x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 }, 0, ink.frame, 0.4);
    },
    housing(g, b, stops) {
      // An engraved scale bar: a rule under the bar, a division every ten,
      // and the two stops cut longer.
      fill(g, b.x, b.y, b.w, b.h, ink.well);
      outline(g, { x: b.x - 1, y: b.y - 1, w: b.w + 2, h: b.h + 2 }, 0, ink.frame, 0.55);
      for (let i = 0; i <= ATLAS.DIVISIONS; i++) {
        fill(
          g,
          Math.round(b.x + (b.w * i) / ATLAS.DIVISIONS) - (i === ATLAS.DIVISIONS ? 1 : 0),
          b.y - 4,
          1,
          3,
          ink.frame,
          0.5
        );
      }
      for (const stop of stops) {
        fill(g, Math.round(b.x + b.w * stop), b.y - 6, 1, 5, ink.frame, 0.95);
      }
    },
    housingOver(g, b, stops) {
      for (const stop of stops) {
        fill(g, Math.round(b.x + b.w * stop), b.y, 1, b.h, ink.frame, 0.8);
      }
    },
    bezel(g, b) {
      const o: Box = { x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 };
      outline(g, o, 0, ink.frame, 0.62);
      outline(g, o, 2, ink.frame, 0.26);
      // A compass card's ticks: eight to a side, the cardinal one longer.
      for (let i = 1; i < 8; i++) {
        // The cardinal tick reaches 7 px from the scope, the margin rule 1 gives.
        const long = i === 4 ? 4 : 2;
        const t = i / 8;
        fill(g, b.x + b.w * t, o.y - long + 1, 1, long, ink.frame, 0.6);
        fill(g, b.x + b.w * t, o.y + o.h - 1, 1, long, ink.frame, 0.6);
        fill(g, o.x - long + 1, b.y + b.h * t, long, 1, ink.frame, 0.6);
        fill(g, o.x + o.w - 1, b.y + b.h * t, long, 1, ink.frame, 0.6);
      }
    },
    tube(g, b) {
      fill(g, b.x - 3, b.y - 3, b.w + 6, b.h + 6, ink.ground, dress.fillAlpha);
      fill(g, b.x, b.y, b.w, b.h, ink.well);
    },
    tubeOver(g, b) {
      outline(g, { x: b.x - 3, y: b.y - 3, w: b.w + 6, h: b.h + 6 }, 0, ink.frame, 0.6);
      outline(g, b, 0, ink.frame, 0.3);
    },
    grainAlpha: 0,
  };
}

/** Built once: a kit is closures over its dress and allocates nothing per frame. */
const KITS: Record<HudDressName, DressKit> = {
  plate: plateKit(),
  brass: brassKit(),
  reef: reefKit(),
  cic: cicKit(),
  atlas: atlasKit(),
};

export function kitFor(name: HudDressName): DressKit {
  return KITS[name];
}

/** A dress's inks, for a caller that has the kit and wants a role. */
export function inkOf(kit: DressKit): DressInk {
  return kit.dress.ink;
}
