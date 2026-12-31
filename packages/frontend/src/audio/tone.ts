/**
 * A sounding held by a hull of the player's, as sound — docs/audio-direction.md §4,
 * "A held tone" (#2465).
 *
 * One tone, in the place of the plant of the hull that is holding it. It is a fifth and
 * its octaves, on the notes crystal country already rings on (§9), so it is in tune with
 * the ground it is played to. What tells a hold that broke from one that was finished is
 * the end of it: the first is cut off and the second rings.
 */

import { Layer, perBlock } from './layer.ts';
import { createDrift } from './noise.ts';
import { panned } from './selfVoice.ts';

/** What of a hull's hold the mix is told, off `OwnUnit.sounding`. */
export interface ToneHeard {
  /** The SIG it is held at. */
  sig: number;
  /** How much of it is done, 0-1. */
  share: number;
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
  /** How long it is gone for where one of several was cut off, seconds. */
  GAP_S: 0.35,
} as const;

/** How loud the tone is, linear. Nothing where nobody is holding one. */
export function toneGainFor(tone: ToneHeard | undefined): number {
  if (tone === undefined) return 0;
  const db = (tone.sig - 80) * TONE.DB_PER_SIG - TONE.SWELL_DB * (1 - tone.share);
  return TONE.LEVEL * 10 ** (db / 20);
}

/** What the partials are multiples of, Hz. It has none on it itself: the lowest is 220. */
export const TONE_BASE_HZ = 110;
/** SPEC — §4: 220 and 330, with 440, 660 and 880 over them. The shares are TUNABLE. */
export const TONE_PARTS = { 2: 0.5, 3: 0.4, 4: 0.34, 6: 0.16, 8: 0.07 } as const;
/** The reply: the same notes, higher and softer. TUNABLE. */
export const REPLY_PARTS = { 4: 0.4, 6: 0.3, 8: 0.22, 12: 0.1 } as const;

type Parts = Readonly<Record<number, number>>;

/** Waves, built once a context, and kept by which partials they are of. */
const WAVES = new WeakMap<AudioContext, Map<Parts, PeriodicWave | null>>();

function waveFor(context: AudioContext, parts: Parts): PeriodicWave | null {
  let waves = WAVES.get(context);
  if (waves === undefined) WAVES.set(context, (waves = new Map()));
  let wave = waves.get(parts);
  if (wave === undefined) {
    const imag = new Float32Array(13);
    for (const [n, share] of Object.entries(parts)) imag[Number(n)] = share;
    try {
      wave = context.createPeriodicWave(new Float32Array(imag.length), imag, {
        disableNormalization: true,
      });
    } catch {
      wave = null;
    }
    waves.set(parts, wave);
  }
  return wave;
}

function voice(context: AudioContext, parts: Parts): OscillatorNode {
  const osc = context.createOscillator();
  const wave = waveFor(context, parts);
  // A bare sine on the lowest partial where there are no waves: poorer, and still a tone.
  osc.frequency.value =
    wave === null ? TONE_BASE_HZ * Math.min(...Object.keys(parts).map(Number)) : TONE_BASE_HZ;
  if (wave !== null) osc.setPeriodicWave(wave);
  return osc;
}

/** How far the copies at the sides wander, cents, and how often they turn. The first is SPEC. */
const SIDES = { CENTS: 4, TURNS_HZ: 0.4, LEVEL: 0.45 } as const;

/**
 * The tone. Built once with the graph and moved by one gain, so a tick builds nothing
 * (§12), and not rendered while nobody is holding (`layer.ts`).
 */
export class ToneBed {
  private readonly out: Layer;
  /** Standing back for a cue on its bus, as the plant does — `SelfBed.giveWay`. */
  private readonly way: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private given = 1;
  private sounding = false;
  /** When it may come in again after a cut. */
  private backAt = 0;
  private stopped = false;

  constructor(context: AudioContext, destination: AudioNode) {
    this.way = context.createGain();
    this.way.connect(destination);
    this.out = new Layer(context, this.way);

    const middle = voice(context, TONE_PARTS);
    middle.connect(this.out.level);
    middle.start();
    this.sources.push(middle);
    // A fainter copy in each ear, wandering: still in the middle, and never a test signal.
    for (const side of [-1, 1]) {
      const copy = voice(context, TONE_PARTS);
      const level = context.createGain();
      level.gain.value = SIDES.LEVEL;
      copy.connect(level).connect(panned(context, this.out.level, side));
      const drift = createDrift(context, SIDES.TURNS_HZ);
      if (drift !== null) {
        const cents = context.createGain();
        cents.gain.value = SIDES.CENTS;
        drift.connect(cents).connect(perBlock(copy.detune));
        this.sources.push(drift);
      }
      copy.start();
      this.sources.push(copy);
    }
  }

  /**
   * Aim the tone at `gain`. One that stops is cut off unless it was held to its end: a
   * hull lost while it held is cut off too. Where another hull holds on past a break, the
   * tone is cut and comes in again, or nobody would hear that one of them had failed.
   *
   * It is stopped once. Every tick after says there is no tone and not how the last one
   * ended, and taken for a new stop it would cut a ring off 0.2 s into it.
   */
  update(gain: number, stop: ToneStop, now: number): void {
    if (this.stopped) return;
    if (this.sounding && (gain === 0 || stop === 'broken')) {
      this.out.aim(0, now, stop === 'held' ? TONE.RING_S : TONE.CUT_S);
      this.sounding = false;
      this.backAt = stop === 'broken' ? now + TONE.GAP_S : now;
    }
    // On the first tick past the gap, and never set down ahead: a hold that ended inside
    // the gap would leave the tone to come back with nobody holding it.
    if (gain === 0 || now < this.backAt) return;
    this.sounding = true;
    this.out.aim(gain, now, TONE.IN_S);
  }

  giveWay(gain: number, now: number): void {
    if (this.stopped || gain === this.given) return;
    this.way.gain.setTargetAtTime(gain, now, gain < this.given ? 0.02 : 0.35);
    this.given = gain;
  }

  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    this.out.aim(0, now, 0.15);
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

/** The crystal answering: soft at the front, since nothing struck it. */
export function playReply(context: AudioContext, destination: AudioNode, at: number): void {
  for (const side of [-1, 1]) {
    const osc = voice(context, REPLY_PARTS);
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
