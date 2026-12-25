/**
 * Navy dress, drawn — docs/ui-ux.md §12.5, docs/style-neon-noir.md "Navy dress".
 *
 * One kit per dress, each answering the same questions: how a panel, a band,
 * a key, a chip, a track, the SIG housing, the scope's bezel and the ladder's
 * tube are drawn. `EchoRenderer` asks the active kit and never names a
 * material, so a dress is a kit and no edit to the HUD.
 *
 * Two kits: the plate VI card, for a HUD with no seat, and the glass the four
 * navies share, drawn from each one's tokens. Three rules hold over both:
 *
 * - **Inside the box.** A recipe draws within the rect it is handed, so no
 *   dress costs more water than the Console's layout already spends.
 * - **No light.** Nothing here takes a halo except a toggled key and the plate
 *   VI bevel, which are information and that card's own recipe.
 * - **Flat shapes only.** No gradients and no textures: the HUD's Graphics are
 *   rebuilt every frame, and a `FillGradient` would be a texture per frame per
 *   panel. The glass's gradients are the glass layer's, in the DOM, built once.
 */

import type { Graphics } from 'pixi.js';
import {
  fieldOver,
  HUD_DRESS,
  KEY_FACE,
  laid,
  TINT_STOPS,
  TUBE,
  type DressInk,
  type GlassSpec,
  type HudDress,
  type HudDressName,
} from './hudDress.ts';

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
  /** A tab in the command card's head, or MENU, rather than a command cell. */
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
  /**
   * How far a block's words keep from its edge, px: on glass the rim band,
   * which no text stands on (§12.5 rule 3). A painter keeps its own padding
   * where that is wider.
   */
  inset: number;
  /** A block's header, from its top to the rule under the title. */
  headH: number;
  /** Title letter-spacing, px. */
  titleSpacing: number;
  /**
   * A tab's word in the title face, px: the frames set 13 at each navy's own
   * scale, so the two wide faces are 12 (docs/ui-ux.md §12.5, "The tabs and
   * MENU").
   */
  tabWord: { px: number; spacing: number };
  /** Where a tab's pill stands in the command card's head, from the block's top: over the rule. */
  tabAt: { y: number; h: number };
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
  /** A command cell no order fills: a faint well, so the grid keeps its shape. */
  slot(g: Graphics, box: Box): void;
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
    inset: 0,
    headH: 22,
    titleSpacing: 2,
    tabWord: { px: 13, spacing: 0.78 },
    tabAt: { y: 2, h: 18 },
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
    slot(g, b) {
      g.roundRect(b.x, b.y, b.w, b.h, 6).fill({ color: 0x000000, alpha: 0.12 });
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

// --- Glass -------------------------------------------------------------------

/** The frames' tab words, their `titleSpacing` in px. */
const TAB_WORD: Record<Exclude<HudDressName, 'plate'>, DressKit['tabWord']> = {
  bronze: { px: 13, spacing: 0.78 },
  seaglass: { px: 12, spacing: 0.48 },
  slate: { px: 13, spacing: 0.91 },
  cyanotype: { px: 12, spacing: 0.48 },
};

/**
 * The four navies' kit, one recipe over each glass's tokens.
 *
 * The pane itself, its lens, field, rim and shadow, is the glass layer's
 * (`glassLayer.ts`), under this canvas: a panel and a band draw nothing but
 * the rule under a title. What is drawn here is what stands on the field: a
 * key's face, a chip, a groove, the SIG tube. Each is a well in the glass, a
 * breath of white or of an ink, and none carries light but a toggled key,
 * which is information (rule 2).
 */
function glassKit(name: Exclude<HudDressName, 'plate'>): DressKit {
  const dress = HUD_DRESS[name];
  const spec = dress.glass as GlassSpec;
  const ink = dress.ink;
  /** A well's corners: the navy's own, never rounder than 14 px. */
  const corner = Math.min(spec.radius[0], 14);
  /** The brightest field the cap lets the glass show: rule 3 is measured on it. */
  const brightest = fieldOver(spec, dress.cap, 0xffffff, TINT_STOPS[0]);
  const face = (state: KeyState): { color: number; alpha: number } => {
    // A tab off show is its word alone on the card's field, and MENU on its capsule's.
    if (state.tab === true) return { color: 0xffffff, alpha: state.active ? KEY_FACE.tab : 0 };
    if (!state.enabled) return { color: 0xffffff, alpha: KEY_FACE.off };
    if (state.active && state.armed) return { color: ink.asks, alpha: KEY_FACE.armed };
    if (state.active) return { color: ink.tells, alpha: KEY_FACE.lit };
    return { color: 0xffffff, alpha: KEY_FACE.live };
  };
  const rule = (g: Graphics, x: number, y: number, w: number, color: number): void => {
    g.rect(x, y, w, 1).fill({ color, alpha: 0.55 });
    if (spec.doubleRule) g.rect(x, y + 3, w, 1).fill({ color, alpha: 0.3 });
  };
  return {
    dress,
    // The frames' padding: the title three pixels inside the field, and its
    // rule 21 under that (docs/concept-art/hud-liquid-glass/build.mjs).
    titleAt: { x: spec.band + 4, y: spec.band + 3 },
    inset: spec.band,
    headH: spec.band + 21,
    titleSpacing: 1.5,
    tabWord: TAB_WORD[name],
    // The field between the rim and the rule, less a unit each side.
    tabAt: { y: spec.band + 1, h: 19 },
    band() {},
    panel(g, b, opts = {}) {
      if (opts.headerH === undefined) return;
      const inset = spec.band + 2;
      rule(g, b.x + inset, b.y + opts.headerH, b.w - inset * 2, opts.rule ?? ink.frame);
    },
    key(g, b, state) {
      const f = face(state);
      if (state.tab === true) {
        // The page on show is a white pill on the title line, and lit in
        // nothing: it is a place, not an order that is on.
        if (!state.active) return;
        const r = b.h / 2;
        g.roundRect(b.x, b.y, b.w, b.h, r).fill(f);
        // Its white line, along the top and a little way round each end.
        const reach = Math.PI / 4;
        g.moveTo(b.x + r - (r - 0.5) * Math.SQRT1_2, b.y + r - (r - 0.5) * Math.SQRT1_2)
          .arc(b.x + r, b.y + r, r - 0.5, -Math.PI / 2 - reach, -Math.PI / 2)
          .arc(b.x + b.w - r, b.y + r, r - 0.5, -Math.PI / 2, -Math.PI / 2 + reach)
          .stroke({ width: 1, color: 0xffffff, alpha: 0.55 });
        return;
      }
      const r = corner;
      g.roundRect(b.x, b.y, b.w, b.h, r).fill(f);
      const edge = !state.enabled
        ? { color: ink.frame, alpha: 0.08 }
        : state.active && state.armed
          ? { color: ink.asks, alpha: 0.45 }
          : state.active
            ? { color: ink.tells, alpha: 0.62 }
            : { color: ink.frame, alpha: 0.16 };
      g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, r).stroke({ width: 1, ...edge });
      if (state.enabled) {
        // The glint along the top: a reflection in white, not a light.
        g.rect(b.x + r, b.y + 1, Math.max(0, b.w - r * 2), 1).fill({
          color: 0xffffff,
          alpha: 0.18,
        });
      }
    },
    keyInk: (state) => {
      if (state.tab === true) return state.active ? ink.text : ink.textDim;
      if (!state.enabled) return ink.off;
      return state.active ? (state.armed ? ink.asks : ink.tells) : ink.text;
    },
    keyFace: (state) => laid(brightest, face(state).color, face(state).alpha),
    chip(g, b, on, hurt) {
      // A fleet chip is a key: live while it holds a hull or a group, and
      // greyed-faint while it is empty, as the frames draw it.
      g.roundRect(b.x, b.y, b.w, b.h, corner).fill({
        color: 0xffffff,
        alpha: on ? KEY_FACE.live : KEY_FACE.off,
      });
      g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, corner).stroke({
        width: 1,
        color: hurt ?? ink.frame,
        alpha: hurt !== null ? 0.5 : on ? 0.16 : 0.09,
      });
    },
    slot(g, b) {
      g.roundRect(b.x, b.y, b.w, b.h, corner).fill({ color: 0x000000, alpha: 0.12 });
      g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, corner).stroke({
        width: 1,
        color: ink.frame,
        alpha: 0.06,
      });
    },
    track(g, b) {
      g.roundRect(b.x, b.y, b.w, b.h, Math.min(b.h / 2, corner)).fill({
        color: ink.well,
        alpha: 0.45,
      });
    },
    housing(g, b) {
      // Dark glass, the tube the liquid stands in (§3's 240 by 12 px).
      g.roundRect(b.x, b.y, b.w, b.h, b.h / 2).fill(TUBE);
    },
    housingOver(g, b, stops) {
      // The stops cut through the glass full height, and marked above it.
      for (const stop of stops) {
        const x = Math.round(b.x + b.w * stop);
        g.rect(x - 1, b.y, 2, b.h).fill({ color: ink.well, alpha: 0.65 });
        g.poly([x - 4, b.y - 7, x + 4, b.y - 7, x, b.y - 1]).fill({
          color: ink.frame,
          alpha: 0.75,
        });
      }
      g.roundRect(b.x + 8, b.y + 2, Math.max(0, b.w - 16), 2.5, 1.2).fill({
        color: 0xffffff,
        alpha: 0.22,
      });
      g.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, b.h / 2).stroke({
        width: 1,
        color: ink.frame,
        alpha: 0.45,
      });
    },
    bezel(g, b) {
      g.roundRect(b.x - 0.5, b.y - 0.5, b.w + 1, b.h + 1, corner / 2).stroke({
        width: 1,
        color: ink.frame,
        alpha: 0.35,
      });
    },
    // One tube for all four, round-ended as the frames draw it (§12.5, "The
    // depth ladder"): a sheen down its left and a shade down its right, flat
    // strips where the frames run a gradient across it.
    tube(g, b) {
      g.roundRect(b.x, b.y, b.w, b.h, b.w / 2).fill(TUBE);
    },
    tubeOver(g, b) {
      const end = b.w / 2;
      g.rect(b.x + 1, b.y + end, 2, b.h - end * 2).fill({ color: 0xffffff, alpha: 0.12 });
      g.rect(b.x + b.w - 5, b.y + end, 4, b.h - end * 2).fill({ color: 0x000000, alpha: 0.18 });
    },
    grainAlpha: 0,
  };
}

/** Built once: a kit is closures over its dress and allocates nothing per frame. */
const KITS: Record<HudDressName, DressKit> = {
  plate: plateKit(),
  bronze: glassKit('bronze'),
  seaglass: glassKit('seaglass'),
  slate: glassKit('slate'),
  cyanotype: glassKit('cyanotype'),
};

export function kitFor(name: HudDressName): DressKit {
  return KITS[name];
}

/** A dress's inks, for a caller that has the kit and wants a role. */
export function inkOf(kit: DressKit): DressInk {
  return kit.dress.ink;
}
