/**
 * A resonance storm in time (docs/art-direction.md, "A storm"; #2643): how much of it there
 * is so many seconds after it began to gather, when each of its arcs strikes and where, and
 * how bright each is by now, as numbers a test can hold. `storms.ts` keeps the storms and
 * writes these for the programs that draw them. Nothing here reads a clock.
 *
 * All of it comes of the storm's public phase, its id and the map, so every player sees one
 * storm: the same veins, the same bolts at the same moments. It answers nothing a player does.
 */

import { HAZARDS, HazardPhase, HIGH_GRAPHICS, type HazardState } from '@echoes/shared';
import { STORM as SOUND } from '../audio/storm.ts';
import { blastHash as hash } from './blastTime.ts';

const { CHARGE, RING, SPARK, STRIKE } = HIGH_GRAPHICS.STORM;
const { LONG_M } = STRIKE;
const { WARNING_S, ACTIVE_S, DECAY_S } = HAZARDS.STORM;

/** When a storm sets in, when it starts to die down and when it is over, seconds after it began to gather. */
export const STORM_STANDS_S = WARNING_S;
export const STORM_DIES_S = WARNING_S + ACTIVE_S;
export const STORM_OVER_S = WARNING_S + ACTIVE_S + DECAY_S;

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (from: number, to: number, x: number): number => {
  const t = clamp01((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const between = ([from, to]: readonly [number, number], share: number): number =>
  from + (to - from) * share;

/** Seconds since this storm began to gather, by its public phase, or -1 while it sleeps. */
export function stormClock({ phase, progress }: HazardState): number {
  if (phase === HazardPhase.Warning) return progress * WARNING_S;
  if (phase === HazardPhase.Active) return STORM_STANDS_S + progress * ACTIVE_S;
  if (phase === HazardPhase.Decay) return STORM_DIES_S + progress * DECAY_S;
  return -1;
}

/**
 * How much of a storm there is, 0–1: it builds as it gathers, stands at one level for as long
 * as its sound does, since one that swelled would promise an end, and dies away.
 */
export function stormLevel(t: number): number {
  if (t <= 0 || t >= STORM_OVER_S) return 0;
  if (t < STORM_STANDS_S) return smooth(0, STORM_STANDS_S, t);
  return 1 - smooth(STORM_DIES_S, STORM_OVER_S, t);
}

/** The charge on a storm's floor at one moment. */
export interface Charge {
  /** How far it has run from each crystal stand, metres. */
  runM: number;
  /** How much of it there is, 0–1, and of the pool each stand keeps. */
  whole: number;
  pool: number;
  /** How far the band at the storm's edge has closed, 0–1. */
  band: number;
}

export function chargeAt(t: number): Charge {
  const out = smooth(0, STORM_STANDS_S - CHARGE.EARLY_S, t);
  const back = smooth(STORM_DIES_S, STORM_OVER_S, t);
  const [from, by] = CHARGE.CLOSES_S;
  const closes = smooth(STORM_STANDS_S + from, STORM_STANDS_S + by, t);
  const goes = smooth(STORM_DIES_S, STORM_DIES_S + CHARGE.GOES_S, t);
  const runM = between(CHARGE.RUNS_M, out * (1 - back));
  const [least] = CHARGE.RUNS_M;
  return {
    runM,
    pool: clamp01((runM - least) / (CHARGE.POOL_BY_M - least)),
    whole: (CHARGE.HALF + (1 - CHARGE.HALF) * closes) * Math.sqrt(stormLevel(t)),
    band: (CHARGE.OPEN + (1 - CHARGE.OPEN) * closes) * (1 - goes),
  };
}

/** How bright a stand's pool beats at `t`, of its brightest at 1, by the stand's own turn, 0–1. */
export function beatAt(t: number, turn: number): number {
  const swing = Math.sin(t * between(CHARGE.BEATS_RAD_S, turn) + 40 * turn);
  return 1 - CHARGE.BEATS + CHARGE.BEATS * swing;
}

// ------------------------------------------------------------- when it strikes

/** Arcs a second as it starts to gather and once it stands: its sound's own (audio/storm.ts). */
const [SLOW_HZ, FAST_HZ] = SOUND.RATE_HZ;
const GATHERED = ((SLOW_HZ + FAST_HZ) / 2) * WARNING_S;
const STOOD = GATHERED + FAST_HZ * ACTIVE_S;
const ENDED = STOOD + ((SLOW_HZ + FAST_HZ) / 2) * DECAY_S;
/** How many arcs a whole storm strikes. */
export const STORM_ARCS = Math.floor(ENDED);

/** How many arcs a storm has struck by `t`, a count that grows smoothly between two of them. */
export function arcsBy(t: number): number {
  if (t <= 0) return 0;
  if (t < STORM_STANDS_S) return SLOW_HZ * t + ((FAST_HZ - SLOW_HZ) * t * t) / (2 * WARNING_S);
  if (t < STORM_DIES_S) return GATHERED + FAST_HZ * (t - STORM_STANDS_S);
  const u = Math.min(DECAY_S, t - STORM_DIES_S);
  return STOOD + FAST_HZ * u - ((FAST_HZ - SLOW_HZ) * u * u) / (2 * DECAY_S);
}

/** When that count reaches `n`. */
export function arcAt(n: number): number {
  if (n < GATHERED) {
    const a = (FAST_HZ - SLOW_HZ) / (2 * WARNING_S);
    return (-SLOW_HZ + Math.sqrt(SLOW_HZ * SLOW_HZ + 4 * a * n)) / (2 * a);
  }
  if (n < STOOD) return STORM_STANDS_S + (n - GATHERED) / FAST_HZ;
  const a = (FAST_HZ - SLOW_HZ) / (2 * DECAY_S);
  const left = Math.max(0, FAST_HZ * FAST_HZ - 4 * a * (n - STOOD));
  return STORM_DIES_S + (FAST_HZ - Math.sqrt(left)) / (2 * a);
}

/** How many arcs back one may still be seen, or its ring of sound: the most that strike in that long. */
const BACK = Math.ceil(FAST_HZ * RING.RUNS_S) + 2;

/** Where a storm stands, as the view finds it. */
export interface StormPlace {
  id: number;
  /** Its middle, plan metres, and how far it takes hull. */
  x: number;
  z: number;
  radiusM: number;
  /** The drawn floor at its middle, world Y. */
  floorY: number;
  /** The crystal stands in it, by their tips. */
  stands: readonly Spot[];
  /** The drawn floor anywhere, and how far the map goes. */
  groundAt: (x: number, z: number) => number;
  widthM: number;
  heightM: number;
}

/** World units: plan metres, and drawn metres up. */
export interface Spot {
  x: number;
  y: number;
  z: number;
}

/** What an arc is: a stand's own crackle, a snap, or a great strike, which lights the field. */
export type ArcKind = 'spark' | 'snap' | 'great';

export interface StormArc {
  /** Its own number, over every storm: what its line is thrown from. */
  key: number;
  kind: ArcKind;
  /** When it strikes, on the storm's clock, and for how long it is seen. */
  struckS: number;
  lastsS: number;
  from: Spot;
  to: Spot;
  /** A point its line bows through. */
  mid: Spot | null;
  /** How far its line is thrown about, as a share of its length. */
  wild: number;
  /** One of the few whose light goes a long way, over the field and through the bank. */
  floods: boolean;
}

/** A storm's own run of arc numbers, so that two storms on a map never throw one bolt. */
const OWN_KEYS = 8192;
/** Sparks are numbered past every arc. */
const SPARK_KEYS = 1e6;

const spot = (x: number, y: number, z: number): Spot => ({ x, y, z });

/** A place on the storm's floor: inside the storm, and on the map. */
function onFloor(at: StormPlace, x: number, z: number): Spot {
  const [dx, dz] = [x - at.x, z - at.z];
  const out = Math.max(1, Math.hypot(dx, dz) / (at.radiusM * 0.96));
  const [px, pz] = [
    Math.min(at.widthM - 30, Math.max(30, at.x + dx / out)),
    Math.min(at.heightM - 30, Math.max(30, at.z + dz / out)),
  ];
  return spot(px, at.groundAt(px, pz) + 2, pz);
}

/** A place on the floor between the two of `longM` from another, by the draw's own number. */
function beside(
  at: StormPlace,
  from: Spot,
  n: number,
  salt: number,
  longM: readonly [number, number]
): Spot {
  const turn = hash(n, salt) * Math.PI * 2;
  const r = between(longM, hash(n, salt + 1));
  return onFloor(at, from.x + Math.cos(turn) * r, from.z + Math.sin(turn) * r);
}

/** How long an arc lasts, by which of `LASTS_S` it is and its own number, 0–1. */
function lasts(which: number, dice: number): number {
  const [least, spread] = STRIKE.LASTS_S[which]!;
  return least + spread * dice;
}

/**
 * The `n`th arc a storm strikes, with the snaps that answer it. One in `GREAT_EVERY` is a
 * great strike: up into the water, over to another stand, or a long way along the floor.
 */
export function strikeOf(at: StormPlace, n: number): StormArc[] {
  const key = n + OWN_KEYS * (at.id - 1);
  const { stands } = at;
  const struckS = arcAt(n + STRIKE.LATE * hash(key, 10));
  // Not the first of all: a storm gathers, and does not open with its loudest.
  const kind: ArcKind = n > 0 && n % STRIKE.GREAT_EVERY === 0 ? 'great' : 'snap';
  const level = stormLevel(struckS);
  const floods =
    kind === 'great' &&
    struckS >= STORM_STANDS_S &&
    struckS < STORM_DIES_S &&
    hash(key, 80) < STRIKE.FLOODS;
  const lastsS = lasts(floods ? 2 : kind === 'great' ? 1 : 0, hash(key, 11));
  const which = Math.floor(hash(key, 13) * stands.length);
  const other = (share: number): Spot =>
    stands[(which + 1 + Math.floor(share * (stands.length - 1))) % stands.length]!;
  let from: Spot;
  if (stands.length > 0 && hash(key, 12) < STRIKE.OFF_STANDS) from = stands[which]!;
  else {
    const turn = hash(key, 14) * Math.PI * 2;
    const r = at.radiusM * 0.95 * Math.sqrt(hash(key, 15));
    from = onFloor(at, at.x + Math.cos(turn) * r, at.z + Math.sin(turn) * r);
  }
  let to: Spot;
  let mid: Spot | null = null;
  let wild = 0.34;
  const way = hash(key, 21);
  if (kind === 'snap') {
    // Off a stand to the floor beside it, or a short way up.
    to = beside(at, from, key, 26, LONG_M.SNAP);
    if (hash(key, 28) < 0.35) to.y += 18 + 50 * hash(key, 29);
  } else if (way < STRIKE.WAYS[0] || stands.length < 2) {
    // Up into the water: the taller, the more of the storm has gathered.
    to = beside(at, from, key, 22, LONG_M.UP);
    to.y = at.floorY + Math.max(50, level * STRIKE.CLIMBS * (0.55 + 0.45 * hash(key, 24)));
    wild = 0.2;
  } else if (way < STRIKE.WAYS[1]) {
    // Over to another stand, in a bow.
    to = other(hash(key, 25));
    const along = 0.4 + 0.2 * hash(key, 27);
    const span = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    const bow = Math.min(STRIKE.CLIMBS * 0.5, 18 + span * 0.16) * (0.4 + 0.6 * level);
    mid = spot(
      from.x + (to.x - from.x) * along,
      from.y + (to.y - from.y) * along + bow,
      from.z + (to.z - from.z) * along
    );
    wild = 0.26;
  } else {
    to = beside(at, from, key, 30, LONG_M.ALONG);
  }
  const arcs: StormArc[] = [{ key, kind, struckS, lastsS, from, to, mid, wild, floods }];
  // Other stands answer a great strike.
  for (let k = 0; kind === 'great' && k < STRIKE.ANSWERS && stands.length > 2; k++) {
    const stand = other(hash(key, 40 + k));
    const ends = beside(at, stand, key, 44 + 2 * k, LONG_M.ANSWER);
    if (k === 0) ends.y += 15 + 40 * hash(key, 48);
    arcs.push({
      key: key * 8 + k + 1,
      kind: 'snap',
      struckS,
      lastsS: lasts(3, hash(key, 42 + k)),
      from: stand,
      to: ends,
      mid: null,
      wild: 0.34,
      floods: false,
    });
  }
  return arcs;
}

/** What each stand crackles with on one beat of its own: nothing, or a spark beside it. */
export function sparksOf(at: StormPlace, beat: number): StormArc[] {
  const struckS = beat / SPARK.BEATS_HZ;
  const chance = between(SPARK.CHANCE, stormLevel(struckS));
  const sparks: StormArc[] = [];
  at.stands.forEach((stand, k) => {
    const own = OWN_KEYS * 4 * (at.id - 1) + beat * 16 + k;
    if (hash(own, 70) > chance) return;
    const to = beside(at, stand, own, 71, SPARK.LONG_M);
    if (hash(own, 73) < 0.5) to.y += 10 + 34 * hash(own, 74);
    sparks.push({
      key: SPARK_KEYS + own,
      kind: 'spark',
      struckS,
      lastsS: 1 / SPARK.BEATS_HZ,
      from: stand,
      to,
      mid: null,
      wild: 0.34,
      floods: false,
    });
  });
  return sparks;
}

/**
 * How bright an arc is `age` seconds after it struck, 0–1. It is there at once and only ever
 * less after, in shelves, so a strike is one flash and no more (docs/ui-ux.md §11).
 */
export function arcPower({ kind, lastsS }: Pick<StormArc, 'kind' | 'lastsS'>, age: number): number {
  const u = age / lastsS;
  if (u < 0 || u >= 1) return 0;
  const struck = Math.min(1, age / 0.012);
  if (kind === 'spark') return SPARK.LIGHT * (1 - u);
  if (kind === 'snap') return struck * Math.pow(1 - u, 1.4);
  const shelves = u + Math.sin(u * 8 * Math.PI) / (8 * Math.PI);
  return struck * Math.pow(Math.max(0, 1 - shelves), 1.8);
}

/** A ring of sound at one moment. */
export interface Ring {
  /** How far out its first crest stands, metres, and what is left of it, 0–1. */
  runM: number;
  left: number;
}

/** The ring that leaves a great strike, `age` seconds after it. */
export function ringAt(age: number, level: number): Ring {
  const gone = age / RING.RUNS_S;
  if (gone <= 0 || gone >= 1) return { runM: 0, left: 0 };
  const left = Math.min(1, gone * 10) * Math.pow(1 - gone, 1.5) * (0.3 + 0.7 * level);
  return { runM: between(RING.RUNS_M, gone), left };
}

/**
 * A storm's arcs as it goes: each made once, when it strikes, and let go once neither it nor
 * its ring can be seen. What it holds at a moment is the same however it came there.
 */
export class StormArcs {
  private readonly struck = new Map<number, StormArc[]>();
  private beat = -1;
  private sparks: StormArc[] = [];

  /** Everything alive on a storm at `t`, and the great strikes whose rings still run. */
  at(place: StormPlace, t: number): { alive: StormArc[]; ringing: StormArc[] } {
    const alive: StormArc[] = [];
    const ringing: StormArc[] = [];
    const by = Math.min(STORM_ARCS - 1, Math.floor(arcsBy(t)));
    for (const n of this.struck.keys()) if (n > by || n < by - BACK) this.struck.delete(n);
    for (let n = Math.max(0, by - BACK); n <= by; n++) {
      let arcs = this.struck.get(n);
      if (arcs === undefined) this.struck.set(n, (arcs = strikeOf(place, n)));
      for (const arc of arcs) {
        const age = t - arc.struckS;
        if (age < 0) continue;
        if (age < arc.lastsS) alive.push(arc);
        if (arc.kind === 'great' && age < RING.RUNS_S) ringing.push(arc);
      }
    }
    const beat = Math.floor(t * SPARK.BEATS_HZ);
    if (beat !== this.beat) this.sparks = sparksOf(place, (this.beat = beat));
    alive.push(...this.sparks);
    return { alive, ringing };
  }
}
