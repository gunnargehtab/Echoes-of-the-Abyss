/**
 * An own blast in time (docs/art-direction.md, "UI FX"; #2512): what its light, its front,
 * its gas and its silt are doing so many seconds after it, as numbers a test can hold.
 * `ownBlast.ts` keeps the blasts alive and writes these for the three programs that draw
 * them, and `blastMatter.ts` lets its bubbles go by them. Nothing here reads a clock.
 */

import { DEPTH_VISUAL_M_PER_M, HIGH_GRAPHICS } from '@echoes/shared';

const { BLAST } = HIGH_GRAPHICS;

const [SWELL_1, SWELL_2, SWELL_3] = BLAST.GAS.SWELLS_S;
/** When the gas falls in, twice, and when its last swell starts to tear, seconds. */
export const GAS_FALLS_S = [SWELL_1, SWELL_1 + SWELL_2] as const;
export const GAS_TEARS_S = SWELL_1 + SWELL_2 + SWELL_3 / 2;
/** When none of the gas is left: it is all in the column. */
export const GAS_GONE_S = GAS_TEARS_S + BLAST.GAS.TEARS_S;
/** When a blast has given its last light. The composite reads it until then. */
export const BLAST_LIT_S = BLAST.FLASH.OUT_S;
/** When nothing of a blast is left to draw. */
export const BLAST_LIFE_S = Math.max(
  BLAST_LIT_S,
  BLAST.SILT.LIFE_S,
  GAS_GONE_S +
    BLAST.COLUMN.LETS_GO_S +
    BLAST.COLUMN.LIFE_S[1] * Math.max(...BLAST.COLUMN.KINDS.map(({ LASTS }) => LASTS))
);

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (from: number, to: number, x: number): number => {
  const t = clamp01((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** A stable 0–1 from a number and a salt. */
export function blastHash(i: number, salt: number): number {
  let h = Math.imul((i + 1) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
}

/** The gas at one moment. */
export interface Gas {
  /** Its radius, as a share of its largest. */
  r: number;
  /** How lumpy its skin is, and how much of it is torn away, 0–1. */
  lump: number;
  tear: number;
  /** How much of its climb it has made. */
  rise: number;
}

/**
 * The gas `s` seconds after the blast. It swells smooth, falls in, swells again smaller and
 * rougher, and the third swell never falls: it tears into the column. It climbs in jerks,
 * most as it falls in.
 */
export function gasAt(s: number): Gas {
  const [first, second] = GAS_FALLS_S;
  const rise =
    0.3 * smooth(first * 0.6, first * 1.15, s) +
    0.3 * smooth(second - (second - first) * 0.4, second + 0.05, s) +
    0.4 * smooth(second, GAS_GONE_S, s);
  const [whole, again, last] = BLAST.GAS.SWELLS;
  const swell = (u: number): number => Math.pow(Math.max(0, 4 * u * (1 - u)), 0.42);
  if (s <= 0 || s >= GAS_GONE_S) return { r: 0, lump: 0, tear: 0, rise };
  if (s < first) {
    const u = s / first;
    return { r: whole * swell(u), lump: 0.1 + 0.3 * u * u * u, tear: 0, rise };
  }
  if (s < second) {
    const u = (s - first) / (second - first);
    return { r: again * swell(u), lump: 0.26 + 0.25 * u * u, tear: 0.12 + 0.2 * u, rise };
  }
  if (s < GAS_TEARS_S) {
    const u = (s - second) / (GAS_TEARS_S - second);
    return { r: last * swell(u / 2), lump: 0.4, tear: 0.3, rise };
  }
  const v = (s - GAS_TEARS_S) / (GAS_GONE_S - GAS_TEARS_S);
  return {
    r: last * (1 + 0.7 * v) * (1 - smooth(0.75, 1, v)),
    lump: 0.4 + 0.15 * v,
    tear: 0.3 + 0.7 * v,
    rise,
  };
}

/** The three flashes of a blast, seconds after it: the blast's own and one each time the gas falls in. */
export const BLAST_FLASHES_S = [0, ...GAS_FALLS_S] as const;
/** Which of the three may be white. */
export type Whites = readonly [boolean, boolean, boolean];

/** A blast's light at one moment, each a share of `BLAST.FLASH`'s. */
export interface BlastLightNow {
  white: number;
  /** In the navy's glow. */
  glow: number;
  /** What the gas keeps after, which lights nothing else. */
  ember: number;
}

/**
 * The light `s` seconds after the blast. Each fall of the gas gives some of it back,
 * but not under reduced motion, where there is no gas and the glow fades evenly.
 */
export function lightAt(s: number, whites: Whites, still = false): BlastLightNow {
  if (s < 0 || s >= BLAST_LIT_S) return { white: 0, glow: 0, ember: 0 };
  const { WHITE_S, GLOW, GLOW_S, EMBER, EMBER_S, HELD } = BLAST.FLASH;
  const { AGAIN, AGAIN_WHITE, AGAIN_S } = BLAST.GAS;
  const up = Math.min(1, s / 0.015);
  let white = whites[0] ? up * Math.exp(-s / WHITE_S) : 0;
  let glow = (whites[0] ? 1 : HELD) * up * GLOW * Math.exp(-s / GLOW_S);
  (still ? [] : GAS_FALLS_S).forEach((falls, k) => {
    const since = s - falls + 0.02;
    if (since <= 0) return;
    const comes = Math.min(1, since / 0.02);
    if (whites[k + 1]) white += AGAIN_WHITE[k]! * comes * Math.exp(-since / AGAIN_S[0]);
    glow += AGAIN[k]! * comes * (whites[k + 1] ? 1 : HELD) * Math.exp(-since / AGAIN_S[1]);
  });
  // Out by the end, so the frame the composite stops reading it changes nothing.
  const left = 1 - smooth(BLAST_LIT_S * 0.6, BLAST_LIT_S, s);
  return { white: white * left, glow: glow * left, ember: EMBER * Math.exp(-s / EMBER_S) * left };
}

/** The pressure front at one moment. */
export interface Front {
  /** Where its lip stands, metres from the blast in plan. */
  standsM: number;
  /** What is left of it, 0–1. */
  left: number;
  /** How far the water it has churned trails behind it, metres. */
  wakeM: number;
}

/**
 * The front `s` seconds after a blast that does harm out to `reachM`: fast, slowing, a beat
 * at the reach, and out. Reduced motion (docs/ui-ux.md §11) stands it at the reach from the
 * first and lets it fade there, which says the same thing and moves nothing.
 */
export function frontAt(s: number, reachM: number, still: boolean): Front {
  const { RUNS_S, STANDS_S, STILL_S, THICK_M, WAKE_M } = BLAST.FRONT;
  if (still) {
    if (s < 0 || s >= STILL_S) return { standsM: 0, left: 0, wakeM: 1 };
    return { standsM: reachM, left: 1 - s / STILL_S, wakeM: THICK_M };
  }
  if (s <= 0 || s >= RUNS_S + STANDS_S) return { standsM: 0, left: 0, wakeM: 1 };
  if (s < RUNS_S) {
    const togo = 1 - s / RUNS_S;
    const standsM = reachM * (1 - Math.pow(togo, 2.4));
    return {
      standsM,
      left: 0.6 + 0.4 * Math.pow(togo, 0.7),
      wakeM: Math.min(WAKE_M, standsM * 0.7 + THICK_M),
    };
  }
  const v = (s - RUNS_S) / STANDS_S;
  return {
    standsM: reachM,
    left: 0.6 * Math.pow(1 - v, 1.1),
    wakeM: WAKE_M + (THICK_M - WAKE_M) * smooth(0, 0.8, v),
  };
}

/** The box round a skirt, against how far out its lip stands: a heap may lie past that. */
export const SKIRT_BOX = 1.62;
/**
 * How far from a blast the ground may be that its silt lies on, against the blast's reach and
 * with depth at its true length: all of it to the first, none past the second. What is thrown
 * rolls on a little, but not up a wall to its top, nor down to a floor the blast never touched.
 */
export const SILT_LIES = [1.1, 1.3] as const;

/** The skirt of silt under a blast, as it was laid when it went off. */
export interface Skirt {
  /** How far out its lip comes to stand, metres. */
  reachM: number;
  /** How near the floor the blast was, 0–1: 1 on it, and no skirt at 0. */
  near: number;
  /** The lowest and the highest any of it can be, world Y. */
  lowY: number;
  highY: number;
}

/**
 * The silt a blast at `y` throws off the ground under it, or none where the ground is past
 * its reach. The front is a lens, so it meets the floor out to where the lens does, and the
 * silt goes that far: less, the higher the blast stood over it.
 */
export function laySkirt(
  x: number,
  y: number,
  z: number,
  reachM: number,
  groundAt: (x: number, z: number) => number
): Skirt | null {
  const gapM = (y - groundAt(x, z)) / DEPTH_VISUAL_M_PER_M;
  const near = Math.sqrt(Math.max(0, 1 - (gapM / reachM) ** 2));
  if (near <= 0) return null;
  const out = reachM * BLAST.SILT.OUT * Math.min(1, near * 1.2);
  // The ground it may lie on, read on a spiral: the box round the skirt must hold it all.
  let [lowY, highY] = [Infinity, -Infinity];
  for (let i = 0; i < 49; i++) {
    const r = out * SKIRT_BOX * Math.sqrt(i / 48);
    const groundY = groundAt(x + Math.cos(i * 2.39996) * r, z + Math.sin(i * 2.39996) * r);
    const off = Math.hypot(r, (y - groundY) / DEPTH_VISUAL_M_PER_M);
    if (off > reachM * SILT_LIES[1]) continue;
    lowY = Math.min(lowY, groundY);
    highY = Math.max(highY, groundY);
  }
  return {
    reachM: out,
    near,
    lowY: lowY - 4,
    highY: highY + BLAST.SILT.HEIGHT_M * 1.8 + 4,
  };
}
/** The silt at one moment. */
export interface SiltNow {
  /** Where its lip stands, metres out. */
  lipM: number;
  /** How high it stands at the lip, world units. */
  heightM: number;
  /** What it sends on of the light on it. */
  strength: number;
  /** How far its churn has rolled, metres. */
  churnM: number;
  /** How far its clods have joined into one cloud, 0–1. */
  joined: number;
}

/**
 * The skirt `s` seconds after the blast: it races out as clods that join and thicken into one
 * cloud as it slows, creeps and hangs, then settles. Its churn rolls with the lip and after
 * that only sinks.
 */
export function siltAt(s: number, skirt: Skirt): SiltNow {
  const { LAG_S, LIFE_S, RUNS_PER_S, HEIGHT_M, ALBEDO, THICKENS_S, STARTS } = BLAST.SILT;
  const age = s - LAG_S;
  const t = clamp01(age / (LIFE_S - LAG_S));
  if (age <= 0 || t >= 1) return { lipM: 0, heightM: 0, strength: 0, churnM: 0, joined: 0 };
  const gone = (1 - Math.exp(-age * RUNS_PER_S)) * (0.9 + 0.1 * t);
  const lipM = Math.max(4, skirt.reachM * gone);
  const joined = smooth(0, THICKENS_S, age);
  return {
    lipM,
    heightM: HEIGHT_M * (0.45 + 0.55 * gone) * (1 - 0.45 * smooth(0.3, 1, t)),
    strength:
      ALBEDO *
      (0.4 + 0.6 * skirt.near) *
      smooth(0, 0.1, age) *
      (STARTS + (1 - STARTS) * joined) *
      Math.pow(1 - t, 1.5),
    churnM: 0.75 * lipM + 1.2 * age,
    joined,
  };
}

/**
 * The limit on white flashes (docs/ui-ux.md §11): no second of play holds more than
 * `BLAST.WHITES_PER_S`, one blast's or a whole minefield's. Asked in the order they come.
 */
export class WhiteFlashes {
  private readonly shown: number[] = [];

  /** Whether the flash at `atMs` may be white. One that may is counted. */
  ask(atMs: number): boolean {
    if (this.shown.length === BLAST.WHITES_PER_S) {
      if (atMs - this.shown[0]! < 1000) return false;
      this.shown.shift();
    }
    this.shown.push(atMs);
    return true;
  }
}
