/**
 * What a contact leaves in the water it is in — docs/audio-direction.md §9, "The tails".
 *
 * The *Space* column of §9's table. `biome.ts` is the rest of it, what the water does to
 * the contact while it sounds, and has the trench's second arrival and one reflection in
 * the ruins, which are the contact itself again and were all there was until #2239.
 *
 * **Written out, and not reverberated.** What a reverb gives back for a blow this short
 * is noise under an envelope, so that is what is played: a noise that is always running,
 * and one gain that opens and falls. A `ConvolverNode` with open water's two and a half
 * seconds in it costs the audio thread three times what eight of these do together, and
 * there would have to be one for each water (§12).
 *
 * One to a voice and not one to a water, because each is placed with its contact (§3,
 * "Panning is information"), and because one contact's may not be cut off by another's.
 */

import { Biome } from '@echoes/shared';
import { perBlock } from './layer.ts';
import { lcg } from './menuBed.ts';
import { BUTTERWORTH_DB, ensureNoiseBuffer } from './noise.ts';

/** A fall of 60 dB, which is what a tail's length is given as, in time constants. */
export const SIXTY_DB = Math.log(1000);

export interface TailVoicing {
  /** Seconds to fall 60 dB, once the water has let go of it. */
  lastsS: number;
  /** When that is, seconds after the strike. */
  heldS: number;
  /** What it does until then: when it makes for how much of its level, and how fast. */
  answers: readonly (readonly [atS: number, share: number, tauS: number])[];
  /**
   * Its level against open water's, dB. Not how loud it is: it comes through its
   * contact's own low-pass, and the ruins let through a third of what the open does.
   */
  levelDb: number;
  /** How far from what is written each wait between `answers` may stray, and each level, 0-1. */
  torn?: number;
  /** Whether it comes from all round, and not from where its contact is. */
  nowhere?: true;
}

/**
 * §9's table. SPEC: open water's 2.5 s and the kelp's 0.8 s, the trench's 180-400 ms and
 * the character of each. TUNABLE: everything else.
 */
export const TAILS: Record<Biome, TailVoicing> = {
  // "Medium tail, ~2.5 s." Behind the thump and not on it, so the wash has said which
  // side the contact is on first.
  [Biome.OpenWater]: {
    lastsS: 2.5,
    heldS: 0.4,
    answers: [[0.06, 1, 0.06]],
    levelDb: 0,
  },
  // "Short, chaotic." In gusts, as uneven as written and strayed from besides: evenly
  // spaced they were six a second, and a beat is the Consortium's (§8).
  [Biome.ThermalVein]: {
    lastsS: 1.2,
    heldS: 0.46,
    answers: [
      [0.04, 1, 0.012],
      [0.09, 0.12, 0.015],
      [0.12, 0.9, 0.012],
      [0.18, 0.1, 0.015],
      [0.31, 0.8, 0.012],
      [0.35, 0.1, 0.015],
      [0.38, 0.7, 0.012],
    ],
    levelDb: 3,
    torn: 0.35,
  },
  // "Very short tail, ~0.8 s. Everything sounds close and dead."
  [Biome.KelpForest]: {
    lastsS: 0.8,
    heldS: 0.12,
    answers: [[0.05, 1, 0.03]],
    levelDb: -5,
  },
  // "Long delay taps along the axis, 180-400 ms." `biome.ts` has the thump again, at
  // 260. This is all that comes back round it.
  [Biome.AbyssalTrench]: {
    lastsS: 2.5,
    heldS: 0.4,
    answers: [[0.18, 1, 0.07]],
    levelDb: 0,
  },
  // "Diffuse, unlocatable."
  [Biome.ResonanceField]: {
    lastsS: 2.5,
    heldS: 0.4,
    answers: [[0.05, 1, 0.05]],
    levelDb: -2,
    nowhere: true,
  },
  // "Strong early reflections", off walls that are not all as far. They do not move, so
  // it is the same four each time.
  [Biome.CoralRuins]: {
    lastsS: 1.2,
    heldS: 0.2,
    answers: [
      [0.021, 1.8, 0.002],
      [0.029, 0.1, 0.005],
      [0.052, 1.4, 0.002],
      [0.06, 0.1, 0.005],
      [0.094, 1.1, 0.002],
      [0.102, 0.1, 0.006],
      [0.147, 0.8, 0.002],
      [0.155, 0.45, 0.008],
    ],
    levelDb: 6,
  },
};

/**
 * Open water's level under the contact's own, linear. TUNABLE.
 *
 * At its height it is about 13 dB under the thump of a contact arriving. The strike
 * itself is hardly louder for it, and a second later the contact is still there.
 */
const TAIL_LEVEL = 0.45;

/**
 * The bottom of it, Hz. TUNABLE; that it is clear of the contacts' 40-160 is SPEC (§10).
 * At 24 dB an octave, 22 dB of it are gone where that band ends.
 */
export const TAIL_FLOOR_HZ = 300;

/**
 * As bright as one gets, Hz, however near and well made out its contact is. TUNABLE.
 *
 * The same envelope is six decibels louder on a track beside the ear than on a bearing a
 * kilometre off, for the noise its open low-pass lets by. Eight of those came to within
 * half a decibel of being lit, which §12 keeps as the loudest cue.
 */
export const TAIL_TOP_HZ = 1800;

/** How far its top comes down as it falls, and how much more slowly. Water takes the top first. */
const DULLS = { TO: 1 / 2, SLOWER: 2 } as const;

/** Seconds, as a time constant, to follow its contact across the picture. The voice's own. */
const PAN_S = 0.12;

/** How far down a tail is let out of the graph, dB: 58 or more under the thump it is of. */
const GONE_DB = 45;

const NOISE_BY_CONTEXT = new WeakMap<AudioContext, AudioBuffer>();

/** Take everything under `hz` out of `loop`, in place, at 24 dB an octave. */
function cutBelow(loop: Float32Array, hz: number, sampleRate: number): void {
  const w = (2 * Math.PI * hz) / sampleRate;
  const [sin, cos] = [Math.sin(w), Math.cos(w)];
  // The end of it runs through first, so that the filter comes to the start as it leaves
  // the end. Begun from rest it left a step where the loop comes round.
  const lead = Math.round(sampleRate / 20);
  // The two sections of a fourth-order Butterworth, by their Q, as a ratio.
  for (const q of [0.541, 1.307]) {
    const alpha = sin / (2 * q);
    const pass = (1 + cos) / 2 / (1 + alpha);
    const back1 = (-2 * cos) / (1 + alpha);
    const back2 = (1 - alpha) / (1 + alpha);
    const end = loop.slice(-lead);
    let x1 = 0;
    let x2 = 0;
    let y1 = 0;
    let y2 = 0;
    for (let i = -lead; i < loop.length; i++) {
      const x = i < 0 ? end[lead + i]! : loop[i]!;
      const y = pass * (x - 2 * x1 + x2) - back1 * y1 - back2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      if (i >= 0) loop[i] = y;
    }
  }
}

/**
 * What tails are made of: noise with a side for each ear and nothing of the contacts'
 * band in it. Cut here once and not in the graph, where a filter is most of what a tail
 * costs.
 *
 * Halves of the one buffer everything here is made of (`noise.ts`), so it is as loud on
 * one device as on another. Made with the graph.
 */
export function ensureTailNoise(context: AudioContext): AudioBuffer | null {
  const cached = NOISE_BY_CONTEXT.get(context);
  if (cached !== undefined) return cached;
  const noise = ensureNoiseBuffer(context);
  if (noise === null) return null;
  try {
    const half = Math.floor(noise.length / 2);
    const buffer = context.createBuffer(2, half, context.sampleRate);
    for (const ear of [0, 1]) {
      const side = buffer.getChannelData(ear);
      side.set(noise.getChannelData(0).subarray(ear * half, (ear + 1) * half));
      cutBelow(side, TAIL_FLOOR_HZ, context.sampleRate);
    }
    NOISE_BY_CONTEXT.set(context, buffer);
    return buffer;
  } catch {
    return null;
  }
}

/** The tail of one contact's voice, which holds it, tells it where it is and strikes it. */
export class Tail {
  private readonly noise: AudioBufferSourceNode | null = null;
  private readonly ring: GainNode;
  private readonly top: BiquadFilterNode;
  private readonly side: StereoPannerNode;
  /** What a torn water strays by. Its own, so a contact's waits do not turn on its water. */
  private readonly draw: () => number;

  private water: TailVoicing | null = null;
  private pan = 0;
  /** Whether it is in the graph, and when it will have rung out. */
  private joined = false;
  private goneAt = Number.NEGATIVE_INFINITY;
  /** Strikes on the clock that have not sounded, in order. */
  private due: number[] = [];

  /** `turn` is the voice's own share of everything the voices divide between them, 0-1. */
  constructor(
    private readonly context: AudioContext,
    private readonly destination: AudioNode,
    turn: number
  ) {
    this.draw = lcg(Math.floor(turn * 2 ** 31) + 1);
    this.ring = context.createGain();
    this.ring.gain.value = 0;
    this.top = context.createBiquadFilter();
    this.top.type = 'lowpass';
    this.top.Q.value = BUTTERWORTH_DB;
    this.side = context.createStereoPanner();
    for (const param of [this.top.frequency, this.side.pan]) perBlock(param);
    this.ring.connect(this.top).connect(this.side);

    const buffer = ensureTailNoise(context);
    if (buffer === null) return;
    this.noise = context.createBufferSource();
    this.noise.buffer = buffer;
    this.noise.loop = true;
    this.noise.connect(this.ring);
    this.noise.start(0, turn * buffer.duration);
  }

  /** Where its contact is: in whose water, or null where it may have no tail, and which side. */
  stand(biome: Biome | null, pan: number, now: number): void {
    this.water = biome === null ? null : TAILS[biome];
    this.pan = this.water?.nowhere === true ? 0 : pan;
    while (this.due.length > 0 && this.due[0]! <= now) this.due.shift();
    if (!this.joined) return;
    if (now > this.goneAt) {
      this.side.disconnect();
      this.joined = false;
    } else {
      this.side.pan.setTargetAtTime(this.pan, now, PAN_S);
    }
  }

  /**
   * The tail of one strike, at `at`: of a contact as loud as `level`, whose own low-pass
   * stands at `topHz`. Parameters on nodes it already has, so a strike builds nothing.
   */
  strike(at: number, level: number, topHz: number): void {
    const water = this.water;
    if (water === null || level <= 0) return;
    if (!this.joined) {
      // At once. Nothing is sounding, so there is nowhere to glide from.
      this.side.pan.setValueAtTime(this.pan, this.context.currentTime);
      this.side.connect(this.destination);
      this.joined = true;
    }
    const height = level * TAIL_LEVEL * 10 ** (water.levelDb / 20);
    const falls = water.lastsS / SIXTY_DB;
    const strays = (): number => 1 + (water.torn ?? 0) * (2 * this.draw() - 1);
    const { gain } = this.ring;
    // The waits stray and not the times, so a gust never loses the lull that ends it.
    let when = at;
    let written = 0;
    for (const [atS, share, tauS] of water.answers) {
      when += (atS - written) * strays();
      written = atS;
      gain.setTargetAtTime(height * share * strays(), when, tauS);
    }
    const letGo = when + water.heldS - written;
    gain.setTargetAtTime(0, letGo, falls);
    const opensHz = Math.min(topHz, TAIL_TOP_HZ);
    this.top.frequency.setValueAtTime(opensHz, at);
    this.top.frequency.setTargetAtTime(opensHz * DULLS.TO, letGo, falls * DULLS.SLOWER);
    this.goneAt = letGo + (water.lastsS * GONE_DB) / 60;
    this.due.push(at);
  }

  /**
   * Unmake the tails of strikes that are taken back before they sound, and of no other:
   * one that has sounded has its answer still to come, in a trench for 400 ms.
   */
  takeBack(now: number): void {
    const first = this.due.find((at) => at > now);
    this.due = [];
    if (first === undefined) return;
    this.ring.gain.cancelScheduledValues(first);
    this.top.frequency.cancelScheduledValues(first);
    this.ring.gain.setTargetAtTime(0, first, (this.water?.lastsS ?? 1) / SIXTY_DB);
  }

  /** Go with the voice, which is out of the graph by `end`. */
  stop(now: number, end: number): void {
    this.ring.gain.cancelScheduledValues(now);
    this.ring.gain.setTargetAtTime(0, now, 0.12);
    try {
      this.noise?.stop(end);
    } catch {
      // Already stopped; nothing to do.
    }
  }

  release(): void {
    for (const node of [this.noise, this.ring, this.top, this.side]) node?.disconnect();
  }
}
