/**
 * The held mark: two upright bars on a tender the escort rule keeps still
 * (docs/mission-sorrowgate.md §8, #2476).
 *
 * The ring round a tender says how far an escort may stand, and Thin Water
 * opens with ten of them overlapping, so which tender is asking had to be
 * traced back along a line. The bars answer that at the hull. They are the
 * pause sign, since the hold is a pause and gives the route back.
 *
 * Shape rather than hue carries it, so it survives every colour-vision palette
 * (docs/ui-ux.md §11). It is still, flat and unlit: a hold is a state and not
 * an event, and glow on this chart means noise.
 */

import type { Graphics } from 'pixi.js';

/**
 * Screen pixels at 100% UI scale: a bar's width and height, the gap between
 * the two, and the dark edge round each. The edge is the health bar's track by
 * another shape: magenta over kelp is told by hue alone, and black is not.
 */
export const HELD_MARK_PX = { bar: 4, height: 12, gap: 3, edge: 1.5 } as const;

/**
 * How far over the hull's centre the mark's own centre stands, as a share of
 * the figure's radius. On the hull rather than over its collar: Thin Water's
 * rows open with their collars touching, and in a low view one row stands
 * behind the other, so a mark any higher sits as near the next hull as its own.
 */
export const HELD_MARK_RISE = 0.4;

/** One bar: left, top, width, height. */
export type HeldBar = readonly [number, number, number, number];

/**
 * The two bars, in the symbol's local space, centred over the hull. `unit` is
 * a screen pixel at the player's UI scale, in local units.
 */
export function heldBars(radius: number, unit: number): readonly [HeldBar, HeldBar] {
  const { bar, height, gap } = HELD_MARK_PX;
  const top = -radius * HELD_MARK_RISE - (height / 2) * unit;
  return [
    [-(gap / 2 + bar) * unit, top, bar * unit, height * unit],
    [(gap / 2) * unit, top, bar * unit, height * unit],
  ];
}

/** Fill the two bars into `g`, each on its dark edge. */
export function drawHeldMark(
  g: Graphics,
  radius: number,
  unit: number,
  color: number,
  alpha: number
): void {
  const bars = heldBars(radius, unit);
  const edge = HELD_MARK_PX.edge * unit;
  for (const [x, y, w, h] of bars) g.rect(x - edge, y - edge, w + 2 * edge, h + 2 * edge);
  g.fill({ color: 0x000000, alpha: 0.6 });
  for (const [x, y, w, h] of bars) g.rect(x, y, w, h);
  g.fill({ color, alpha });
}
