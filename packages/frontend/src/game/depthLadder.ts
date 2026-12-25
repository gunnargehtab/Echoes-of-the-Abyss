/**
 * The depth ladder's marks as the glass frames draw them (docs/ui-ux.md §12.5,
 * "The depth ladder", #2182), as numbers and as shapes in HUD units.
 *
 * The renderer strokes and fills what these return. They hold no Pixi and no
 * match, so where a name stands in a short window and where a hatch meets the
 * tube's round end are testable without either.
 */

import { DEPTH, THERMOCLINE } from '@echoes/shared';

export interface Tube {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The marks, in HUD units. Seats, sizes and alphas are §12.5's tables. What
 * the tables leave out is read off the frames' own script
 * (docs/concept-art/hud-liquid-glass/build.mjs): the strokes of the rings and
 * the thermocline, a hull's well and the names' letter-spacing. A hull's light
 * has the glow recipe's form (docs/style-neon-noir.md) and numbers of its own.
 */
export const LADDER = {
  /** How far a band's bound runs past the tube, each side. */
  bound: { past: 4, alpha: 0.65 },
  lid: { pitch: 5, width: 1.8, alpha: 0.85 },
  /** `clear` is the water left each side of the thermocline, whose ink the hatch shares. */
  duct: { pitch: 4, width: 1.4, alpha: 0.9, clear: 2.5 },
  /** The thermocline's line: how far past the tube, then its dash and gap. */
  layer: { past: 2, height: 1.2, on: 3, off: 2 },
  /** `well` is the frames' two wells laid together, 0.7 and 0.55. */
  bead: { ring: 8.5, stroke: 2, dot: 3.5, well: 0.86 },
  /** The light round the lead hull's ring, two strokes: the glow recipe's cap. */
  glow: [
    { width: 7, alpha: 0.18 },
    { width: 12, alpha: 0.08 },
  ],
  order: { ring: 8, stroke: 1.3, on: 3, off: 2.4, alpha: 0.9 },
  /** The hairline from a hull's ring to its order's. */
  way: { alpha: 0.45 },
  /** The depth ordered: its middle under its ring's, and its size. */
  figure: { drop: 12, px: 12, arrow: '\u2192 ' },
  /** The names' size, and the least between two middles. */
  name: { px: 12, spacing: 0.96, apart: 13 },
  /** The least tube drawn: in a shorter one `SHELF` and `MID` stand under `name.apart` apart. */
  least: 75,
  /** The Directorate's line past a word: the least from its middle, and the water left each side. */
  line: { clear: 8, gap: 4 },
} as const;

/** The names beside the tube, by the depth each stands at (§12.5). */
export const LADDER_NAMES = ['lid', 'shelf', 'mid', 'abyss', 'duct'] as const;
export type LadderName = (typeof LADDER_NAMES)[number];

/**
 * Where each name's middle stands. `LID` and `SHELF` are at the middle of
 * their water; `MID` stands above the duct and `ABYSS` at its band's middle,
 * as the frames place them. `DUCT` is `DUCT_RISE` over the thermocline.
 */
const NAME_DEPTH_M = { lid: 75, shelf: 275, mid: 800, abyss: 2400 } as const;
const DUCT_RISE = 16;

/** Screen y for a depth on the tube. */
export function ladderY(depthM: number, tube: Tube): number {
  return tube.y + tube.h * Math.max(0, Math.min(1, depthM / DEPTH.MAX_M));
}

/**
 * The names' middles. Where the window is too short to keep them `apart`, the
 * two that crowd a band's name give way to it: `LID` up, `DUCT` down.
 */
export function nameMiddles(tube: Tube): Record<LadderName, number> {
  const { apart } = LADDER.name;
  const shelf = ladderY(NAME_DEPTH_M.shelf, tube);
  const mid = ladderY(NAME_DEPTH_M.mid, tube);
  return {
    lid: Math.min(ladderY(NAME_DEPTH_M.lid, tube), shelf - apart),
    shelf,
    mid,
    abyss: ladderY(NAME_DEPTH_M.abyss, tube),
    duct: Math.max(ladderY(THERMOCLINE.DEPTH_M, tube) - DUCT_RISE, mid + apart),
  };
}

/**
 * Where the depth ordered stands: `drop` under its ring's middle, or the
 * nearest place to that which is `apart` from every name that stands.
 *
 * `lineY` is the Directorate's 400 m line, for that navy alone. An order above
 * the line that would be written on it or past it is written over it, `clear`
 * off it, where the names leave the room: from 872 units of HUD height up (the
 * owner's call, 23 December 2026, #2182). So the line stays whole there, and
 * the order reads on its own side of it.
 */
export function figureMiddle(
  ringY: number,
  names: readonly number[],
  lineY: number | null = null
): number {
  const wanted = ringY + LADDER.figure.drop;
  const { apart } = LADDER.name;
  const clear = (y: number): boolean => names.every((name) => Math.abs(name - y) >= apart - 1e-9);
  const places = clear(wanted)
    ? [wanted]
    : names.flatMap((name) => [name - apart, name + apart]).filter(clear);
  const at = places.reduce((best, y) =>
    Math.abs(y - wanted) < Math.abs(best - wanted) ? y : best
  );
  if (lineY === null || ringY >= lineY) return at;
  const over = lineY - LADDER.line.clear;
  return at > over && clear(over) ? over : at;
}

/**
 * The Directorate's 400 m line across the water from `from` to `to`, broken
 * round every word that stands on it, which none does where `figureMiddle` has
 * the room over it. In a shorter window it breaks and the word stays: at 768 px
 * an order at 250 m reads 16 units from its ring, and moved off the line it
 * would read 28, under the line it is above (docs/ui-ux.md §12.5).
 */
export function lineParts(
  y: number,
  from: number,
  to: number,
  words: ReadonlyArray<{ x: number; w: number; middle: number }>
): Array<[number, number]> {
  const { clear, gap } = LADDER.line;
  const on = words
    .filter(({ middle }) => Math.abs(middle - y) < clear - 1e-9)
    .sort((a, b) => a.x - b.x);
  const parts: Array<[number, number]> = [];
  let at = from;
  for (const { x, w } of on) {
    parts.push([at, Math.min(to, x - gap)]);
    at = Math.max(at, x + w + gap);
  }
  parts.push([at, to]);
  // Under one dash is a speck.
  return parts.filter(([x0, x1]) => x1 - x0 >= 2);
}

/** The hairline's two ends, ring to ring, or null where the rings touch. */
export function wayBetween(hullY: number, orderY: number): [number, number] | null {
  const { bead, order } = LADDER;
  const down = Math.sign(orderY - hullY);
  const from = hullY + down * (bead.ring + bead.stroke / 2);
  const to = orderY - down * (order.ring + order.stroke / 2);
  if ((to - from) * down <= 0) return null;
  return down > 0 ? [from, to] : [to, from];
}

/** Half the tube's width `d` in from a round end. */
function halfWidth(d: number, r: number): number {
  return d >= r ? r : Math.sqrt(Math.max(0, r * r - (r - d) * (r - d)));
}

/**
 * The tube's water between two heights, as a polygon: a band's own shape, so
 * the first and the last follow the tube's round ends.
 */
export function tubeSlice(tube: Tube, y0: number, y1: number): number[] {
  const r = tube.w / 2;
  const cx = tube.x + r;
  const foot = tube.y + tube.h;
  const from = Math.max(y0, tube.y);
  const to = Math.min(y1, foot);
  if (to <= from) return [];
  const heights = new Set([from, to]);
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    // Even in angle, so the arc's shoulder is as smooth as its crown.
    const d = r * (1 - Math.cos((i / steps) * (Math.PI / 2)));
    for (const y of [tube.y + d, foot - d]) if (y > from && y < to) heights.add(y);
  }
  const ys = [...heights].sort((a, b) => a - b);
  const half = (y: number): number => halfWidth(Math.min(y - tube.y, foot - y), r);
  return [
    ...ys.flatMap((y) => [cx + half(y), y]),
    ...ys.reverse().flatMap((y) => [cx - half(y), y]),
  ];
}

/**
 * A hatch at 45° across the tube between two heights, as its lines' ends:
 * `fall` 1 falls to the right and -1 to the left, which is how the duct's and
 * the Lid's are told apart without their inks (docs/ui-ux.md §11).
 */
export function tubeHatch(
  tube: Tube,
  y0: number,
  y1: number,
  pitch: number,
  fall: 1 | -1
): Array<[number, number, number, number]> {
  const r = tube.w / 2;
  const foot = tube.y + tube.h;
  const lines: Array<[number, number, number, number]> = [];
  // A line's height at the tube's left side; it crosses `w` more by the right.
  const first = fall === 1 ? y0 - tube.w : y0;
  const last = fall === 1 ? y1 : y1 + tube.w;
  const step = pitch * Math.SQRT2;
  for (let c = first + step / 2; c < last; c += step) {
    // The tube is convex, so a line meets it in one stretch: from the first of
    // its parts it enters to the last it leaves.
    let from = Infinity;
    let to = -Infinity;
    const take = (a: number, b: number): void => {
      from = Math.min(from, a, b);
      to = Math.max(to, a, b);
    };
    const at = (y: number): number => (y - c) * fall;
    const sides = [at(tube.y + r), at(foot - r)].sort((a, b) => a - b) as [number, number];
    if (sides[0] < tube.w && sides[1] > 0) {
      take(Math.max(0, sides[0]), Math.min(tube.w, sides[1]));
    }
    for (const cy of [tube.y + r, foot - r]) {
      const d = c - cy;
      const b = -r + fall * d;
      const disc = b * b - 2 * d * d;
      if (disc > 0) take((-b - Math.sqrt(disc)) / 2, (-b + Math.sqrt(disc)) / 2);
    }
    const span = [at(y0), at(y1)].sort((a, b) => a - b) as [number, number];
    from = Math.max(from, span[0]);
    to = Math.min(to, span[1]);
    // A stub at a round end reads as a speck, not as a stripe.
    if (to - from < 2) continue;
    lines.push([tube.x + from, c + fall * from, tube.x + to, c + fall * to]);
  }
  return lines;
}

/** A dashed ring's arcs, as start and end angles: whole dashes, evenly round it. */
export function ringDashes(radius: number, on: number, off: number): Array<[number, number]> {
  const count = Math.max(1, Math.round((2 * Math.PI * radius) / (on + off)));
  const turn = (2 * Math.PI) / count;
  return Array.from({ length: count }, (_, i) => [i * turn, (i + on / (on + off)) * turn]);
}
