/**
 * A creature that has turned — docs/bestiary.md §3, "The turn" (#2235).
 *
 * The server says that a classified creature is after something it heard, and
 * never what. This is the client's one rule for when that is news, which the log's
 * row and the mix both take, and the mark that stands for as long as it is so.
 */

import type { Graphics } from 'pixi.js';
import { DRIFT, SIM } from '@echoes/shared';

/**
 * Whether a creature found roused at `tick` has turned, or is still at it.
 * `lastTick` is the last tick it was held roused, or null while it never has been.
 *
 * Once for each turn, and a turn is a new one when it has been off for the time a
 * creature takes to lose interest (docs/bestiary.md §2). It lets go and takes hold
 * again in a moment: when what it bit dies, when a hull boards a carrier, and
 * whenever its contact is lost and found. One lost for so long that its ghost has gone
 * is a contact the chart no longer knows, and is told afresh. So is one held under
 * Tier 3 for the 30 s: the server says nothing of it there, and a second turn missed
 * costs a player more than one told twice. Counted in three
 * skirmishes, two in five of the times the flag came up were inside the 30 s.
 */
export function hasTurned(lastTick: number | null, tick: number): boolean {
  return lastTick === null || tick - lastTick > DRIFT.COOL_AFTER_S * SIM.TICK_HZ;
}

/**
 * What the log says of it after the creature's name (docs/ui-ux.md §10). A noise and
 * not *your* noise: the server does not say whose it was, and a row may not guess.
 */
export const ROUSED_ROW = ' roused — after a noise';

/**
 * Strokes in the mark. They start half a step off the vertical, so none stands under the
 * middle of a tracked one's health bar. The bar is in metres and these have a floor in
 * pixels, so at some heights the upper two cross it, and it is drawn over them.
 */
export const HACKLES = 8;

/**
 * The mark's shape: where the strokes start, in half-lengths of the animal, how long
 * they are against that, and the least of each on screen, px. TUNABLE.
 *
 * Clear of the widest shape a species has here, the Rasp's ring at 1.1. The floor is
 * the glyph's argument (`GLYPH_MIN_PX`): a Draymaw is 12 m long, and from where a
 * player watches a fight its dots are one smudge.
 */
const MARK = { FROM: 1.45, LENGTH: 0.6, LEAST_FROM_PX: 11, LEAST_LENGTH_PX: 5 } as const;

/** How far the mark reaches from the animal's middle, metres. */
export function hacklesReachM(halfLengthM: number, inverseScale: number): number {
  const { from, length } = spanM(halfLengthM, inverseScale);
  return from + length;
}

function spanM(halfLengthM: number, inverseScale: number): { from: number; length: number } {
  return {
    from: Math.max(halfLengthM * MARK.FROM, MARK.LEAST_FROM_PX * inverseScale),
    length: Math.max(halfLengthM * MARK.LENGTH, MARK.LEAST_LENGTH_PX * inverseScale),
  };
}

/**
 * Its hackles up: short strokes standing out all round the animal —
 * docs/map-visuals.md §8.
 *
 * Strokes that point outward. Nothing else a creature wears does: it has its dots, a
 * lock's corners and a health bar, and the hue is the fauna's own, so the shape has
 * to say it alone.
 * They hold still, which an agent's ink does (faunaAgentStipple.ts) and reduced
 * motion asks, and they stand evenly all round, since the wire says nothing of
 * which way the animal is going.
 */
export function drawHackles(
  g: Graphics,
  halfLengthM: number,
  color: number,
  alpha: number,
  inverseScale: number
): void {
  const { from, length } = spanM(halfLengthM, inverseScale);
  for (let i = 0; i < HACKLES; i++) {
    const angle = ((i + 0.5) / HACKLES) * Math.PI * 2;
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    g.moveTo(x * from, y * from).lineTo(x * (from + length), y * (from + length));
  }
  g.stroke({ width: 1.5 * inverseScale, color, alpha });
}
