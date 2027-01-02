/**
 * A sounding held by a hull of the player's, as sound — docs/audio-direction.md §4,
 * "A held tone" (#2465).
 *
 * One tone, in the place of the plant of the hull that is holding it. It is a fifth and
 * its octaves, on the notes crystal country already rings on (§9), so it is in tune with
 * the ground it is played to. A mission that plays a name plays the interval it resolves to,
 * on the same lower note (#2571). What tells a hold that broke from one that was finished is
 * the end of it: the first is cut off and the second rings.
 */

import type { ToneInterval } from '@echoes/shared';
import { Layer, perBlock } from './layer.ts';
import { createDrift } from './noise.ts';
import { panned } from './selfVoice.ts';

/** What of a hull's hold the mix is told, off `OwnUnit.sounding`. */
export interface ToneHeard {
  /** The SIG it is held at. */
  sig: number;
  /** How much of it is done, 0-1. */
  share: number;
  /** Which interval it is, where its mission says. */
  interval?: ToneInterval;
}

/** How a hold stopped on this snapshot, where one did. */
export type ToneStop = 'held' | 'broken' | null;

/** The figures are SPEC where §4 gives them, and TUNABLE otherwise. */
export const TONE = {
  /** The level of a hold at SIG 80 as it ends, linear: as loud as the full plant it stands for. */
  LEVEL: 0.18,
  /** SPEC: decibels for each SIG either way of 80. */
  DB_PER_SIG: 0.15,
  /** SPEC: how far under its level it starts, decibels. */
  SWELL_DB: 4,
  /** Time constants, seconds: coming in, being cut off, and ringing. */
  IN_S: 0.08,
  CUT_S: 0.02,
  RING_S: 0.35,
  /** How long it is gone for where one of several was cut off, or a name follows its own, seconds. */
  GAP_S: 0.35,
} as const;

/** How loud the tone is, linear. Nothing where nobody is holding one. */
export function toneGainFor(tone: ToneHeard | undefined): number {
  if (tone === undefined) return 0;
  const db = (tone.sig - 80) * TONE.DB_PER_SIG - TONE.SWELL_DB * (1 - tone.share);
  return TONE.LEVEL * 10 ** (db / 20);
}

/** SPEC — §4 and docs/mission-nineteen.md §6: the two notes of each interval, in whole numbers. */
const INTERVALS: Readonly<Record<ToneInterval, readonly [upper: number, lower: number]>> = {
  third: [5, 4],
  fourth: [4, 3],
  fifth: [3, 2],
  sixth: [5, 3],
  octave: [2, 1],
};

/** SPEC — §4: what a tone is where its mission says nothing. */
const PLAIN: ToneInterval = 'fifth';

/** SPEC — §4: the lower note of all of them, Hz: the Fields' root (§9), two octaves down. */
export const LOWER_HZ = 220;

/** One of something for each interval. */
function each<T>(make: (interval: ToneInterval) => T): Readonly<Record<ToneInterval, T>> {
  const intervals = Object.keys(INTERVALS) as ToneInterval[];
  return Object.fromEntries(intervals.map((name) => [name, make(name)])) as Record<ToneInterval, T>;
}

/** An interval for an oscillator to play: what its partials are multiples of, and their shares. */
export interface Voicing {
  baseHz: number;
  parts: Readonly<Record<number, number>>;
}

/** How much there is of each of the two notes, and then of each octave over it. */
interface Shares {
  lower: readonly number[];
  upper: readonly number[];
}

/**
 * An interval over a lower note of `lowerHz`. Where its two notes meet on a partial, as an octave's
 * do, they add in power, or that interval would be nearly 2 dB over the rest.
 */
function voicing(interval: ToneInterval, lowerHz: number, { lower, upper }: Shares): Voicing {
  const [over, under] = INTERVALS[interval];
  const parts: Record<number, number> = {};
  for (const [note, shares] of [
    [under, lower],
    [over, upper],
  ] as const) {
    for (const [octave, share] of shares.entries()) {
      const partial = note * 2 ** octave;
      parts[partial] = Math.hypot(parts[partial] ?? 0, share);
    }
  }
  return { baseHz: lowerHz / under, parts };
}

/**
 * SPEC — §4: both notes, with two octaves over the lower one and one over the upper. How much
 * there is of each is TUNABLE.
 */
const TONE_SHARES: Shares = { lower: [0.5, 0.34, 0.07], upper: [0.4, 0.16] };
/** The reply: the same notes, higher and softer. TUNABLE. */
const REPLY_SHARES: Shares = { lower: [0.4, 0.22], upper: [0.3, 0.1] };

/** Every interval as it is held, and as crystal answers it: an octave up. */
export const TONES = each((interval) => voicing(interval, LOWER_HZ, TONE_SHARES));
export const REPLIES = each((interval) => voicing(interval, 2 * LOWER_HZ, REPLY_SHARES));

/** Waves, built once a context, and kept by which voicing they are of. */
const WAVES = new WeakMap<AudioContext, Map<Voicing, PeriodicWave | null>>();

function waveFor(context: AudioContext, voicing: Voicing): PeriodicWave | null {
  let waves = WAVES.get(context);
  if (waves === undefined) WAVES.set(context, (waves = new Map()));
  let wave = waves.get(voicing);
  if (wave === undefined) {
    const partials = Object.entries(voicing.parts).map(([n, share]) => [Number(n), share] as const);
    const imag = new Float32Array(1 + Math.max(...partials.map(([n]) => n)));
    for (const [n, share] of partials) imag[n] = share;
    try {
      wave = context.createPeriodicWave(new Float32Array(imag.length), imag, {
        disableNormalization: true,
      });
    } catch {
      wave = null;
    }
    waves.set(voicing, wave);
  }
  return wave;
}

function voice(context: AudioContext, voicing: Voicing): OscillatorNode {
  const osc = context.createOscillator();
  const wave = waveFor(context, voicing);
  const { baseHz, parts } = voicing;
  // A bare sine on the lowest partial where there are no waves: poorer, and still a tone.
  osc.frequency.value =
    wave === null ? baseHz * Math.min(...Object.keys(parts).map(Number)) : baseHz;
  if (wave !== null) osc.setPeriodicWave(wave);
  return osc;
}

/** How far the copies at the sides wander, cents, and how often they turn. The first is SPEC. */
const SIDES = { CENTS: 4, TURNS_HZ: 0.4, LEVEL: 0.45 } as const;

/**
 * The tone. Built once with the graph, all five of it, and each moved by one gain, so a tick builds
 * nothing (§12), and none is rendered while nobody is holding it (`layer.ts`).
 */
export class ToneBed {
  private readonly tones: Readonly<Record<ToneInterval, Layer>>;
  /** Standing back for a cue on its bus, as the plant does — `SelfBed.giveWay`. */
  private readonly way: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private given = 1;
  /** The one being held. Another may still be ringing off under it. */
  private sounding: ToneInterval | null = null;
  /** Whether its mission gave it that interval, so that it is somebody's name. */
  private named = false;
  /** What it was last aimed at. */
  private gain = 0;
  /** When it may come in again after a cut. */
  private backAt = 0;
  private stopped = false;

  constructor(context: AudioContext, destination: AudioNode) {
    this.way = context.createGain();
    this.way.connect(destination);
    // One walk a side for all five to wander by: two are heard together only as one rings off.
    const sides = [-1, 1].map((side) => {
      const drift = createDrift(context, SIDES.TURNS_HZ);
      const cents = context.createGain();
      cents.gain.value = SIDES.CENTS;
      if (drift !== null) {
        drift.connect(cents);
        this.sources.push(drift);
      }
      return { side, cents };
    });
    this.tones = each((interval) => {
      const tone = new Layer(context, this.way);
      const play = (): OscillatorNode => {
        const osc = voice(context, TONES[interval]);
        osc.start();
        this.sources.push(osc);
        return osc;
      };
      play().connect(tone.level);
      // A fainter copy in each ear, wandering: still in the middle, and never a test signal.
      for (const { side, cents } of sides) {
        const copy = play();
        const level = context.createGain();
        level.gain.value = SIDES.LEVEL;
        copy.connect(level).connect(panned(context, tone.level, side));
        cents.connect(perBlock(copy.detune));
      }
      return tone;
    });
  }

  /**
   * Aim the tone at `gain`. One that stops is cut off unless it was held to its end: a
   * hull lost while it held is cut off too. Where another hull holds on past a break, the
   * tone is cut and comes in again, or nobody would hear that one of them had failed.
   *
   * A name is a tone of its own (§4, "Two names are two tones"), so it stops when its hull does
   * though another holds on. The next comes in at once, or after a gap where it is the same
   * interval, which would otherwise be one tone going on. Two that are nobody's name are one
   * tone.
   *
   * It is stopped once. Every tick after says there is no tone and not how the last one
   * ended, and taken for a new stop it would cut a ring off 0.2 s into it.
   */
  update(gain: number, stop: ToneStop, now: number, interval?: ToneInterval): void {
    if (this.stopped) return;
    const next = interval ?? PLAIN;
    const { sounding } = this;
    const same = gain > 0 && next === sounding;
    // A hold only swells, so a name that has fallen is another hull's, and the first was lost.
    const over = this.named && (stop === 'held' || gain < this.gain);
    if (sounding !== null && (!same || stop === 'broken' || over)) {
      this.tones[sounding].aim(0, now, stop === 'held' ? TONE.RING_S : TONE.CUT_S);
      this.sounding = null;
      this.backAt = same || stop === 'broken' ? now + TONE.GAP_S : now;
    }
    // On the first tick past the gap, and never set down ahead: a hold that ended inside
    // the gap would leave the tone to come back with nobody holding it.
    if (gain === 0 || now < this.backAt) return;
    this.sounding = next;
    this.named = interval !== undefined;
    this.gain = gain;
    this.tones[next].aim(gain, now, TONE.IN_S);
  }

  giveWay(gain: number, now: number): void {
    if (this.stopped || gain === this.given) return;
    this.way.gain.setTargetAtTime(gain, now, gain < this.given ? 0.02 : 0.35);
    this.given = gain;
  }

  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const tone of Object.values(this.tones)) tone.aim(0, now, 0.15);
    for (const source of this.sources) {
      try {
        source.stop(now + 1);
      } catch {
        // Already stopped.
      }
    }
  }
}

/** SPEC — §4: how long after a hold is finished the crystal answers, seconds. */
export const REPLY_LAG_S = 0.9;
/** Seconds the rest of the mix stands back for the reply. */
export const REPLY_S = 2.4;
/** TUNABLE: its level, how it comes up, how it dies away, and how far apart its two halves are. */
const REPLY = { PEAK: 0.24, RISE_S: 0.3, DECAY_S: 0.7, CENTS: 4, WIDE: 0.7 } as const;

/**
 * The crystal answering, in the interval it was played: soft at the front, since nothing
 * struck it.
 */
export function playReply(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  interval: ToneInterval = PLAIN
): void {
  for (const side of [-1, 1]) {
    const osc = voice(context, REPLIES[interval]);
    const gain = context.createGain();
    osc.detune.value = side * REPLY.CENTS;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(REPLY.PEAK, at + REPLY.RISE_S);
    gain.gain.setTargetAtTime(0, at + REPLY.RISE_S, REPLY.DECAY_S);
    osc.connect(gain).connect(panned(context, destination, side * REPLY.WIDE));
    osc.start(at);
    osc.stop(at + REPLY.RISE_S + 6 * REPLY.DECAY_S);
  }
}
