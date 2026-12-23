/**
 * An eruption, as sound — docs/audio-direction.md §4, "An eruption".
 *
 * Two sounds. The **stir** is a vent working up under a hull of the player's, and it
 * is state: it comes in when the hull is over the vent, swells for as long as the ring
 * on the chart is closing, and stops when the hull is out of it, which is the answer
 * it asks for. The **burst** is the vent going off, and is an event.
 *
 * It swells and does not rise. §4 owes the rising gesture to a crush cue, so what grows
 * is how much of it there is: water coming to the boil, and no higher at the end of it.
 *
 * Neither has a note in it. A bubble is a push through a small resonance, the way a
 * hull's frame is in `playLoss`, at a pitch of its own, and the rest is noise.
 */

import { HazardPhase } from '@echoes/shared';
import { Layer } from './layer.ts';
import { lcg } from './menuBed.ts';
import { BUTTERWORTH_DB, createDrift, createNoiseSource, noiseLift, startNoise } from './noise.ts';
import { panned, strikeNoise, type Burst } from './selfVoice.ts';

/** The vent a hull of the player's is over, as the mix is told of it. */
export interface StirInput {
  phase: HazardPhase;
  /** 0-1 through that phase, the server's own. */
  progress: number;
  /** Where across the picture the vent is, -1 to 1. */
  pan: number;
  /** Whether it is the first the player hears of it. */
  news: boolean;
}

/** A vent going off, as the mix is told of it. */
export interface BurstHeard {
  pan: number;
  /** 1 at the vent and 0 at the end of its earshot. */
  near: number;
  /** Whether a hull of the player's is over it. */
  caught: boolean;
}

export interface StirMix {
  /** Level, linear. Zero with no hull over a vent. */
  gain: number;
  /** How near to the boil it is, 0-1. */
  boil: number;
  /** Bubbles a second. */
  rateHz: number;
}

/** TUNABLE throughout. */
export const STIR = {
  LEVEL: 3.1,
  /** The level at the first of the warning, as a share of the last of it. */
  FIRST: 0.6,
  /** Bubbles a second at the first of the warning and at the end of it. */
  RATE_HZ: [8, 24],
  /** Seconds to go once the hull is clear: the sound stopping is the all-clear. */
  AWAY_S: 0.6,
  /** What the bubbles stand on when it boils, linear. */
  SIMMER: 0.16,
} as const;

const NOTHING: StirMix = { gain: 0, boil: 0, rateHz: 0 };

/**
 * How the stir sounds, from the phase and how far through it the vent is.
 *
 * Pure, and read off the snapshot and nothing else, so the sound and the closing ring
 * are one countdown.
 */
export function stirMixFor(vent: StirInput | undefined): StirMix {
  if (vent === undefined || vent.phase === HazardPhase.Dormant) return NOTHING;
  const { phase, progress } = vent;
  // It subsides through the last phase as the damage does, and from there to nothing.
  if (phase === HazardPhase.Decay) return mixAt(1 - progress, 0);
  return mixAt(phase === HazardPhase.Warning ? progress : 1, STIR.FIRST);
}

function mixAt(boil: number, first: number): StirMix {
  const [slow, fast] = STIR.RATE_HZ;
  return {
    gain: STIR.LEVEL * (first + (1 - first) * boil),
    boil,
    rateHz: slow + (fast - slow) * boil,
  };
}

/**
 * What a bubble rings at by its size, Hz, and how far from that any one of them may be,
 * which is halfway to the next. TUNABLE.
 *
 * So there is no size that comes round again. At seven fixed ones a warning was seven
 * notes in no order, twenty-five seconds of them, and that is a tune nobody wrote.
 */
const BUBBLES_HZ = [228, 286, 356, 441, 549, 684, 846] as const;
const ANY_SIZE = 0.11;

/** How sharply one rings: a blip in the water, and not a bell. */
export const BUBBLE_Q = 11;

/**
 * How far ahead of the tick bubbles are placed, seconds. Over a page that stalls for a
 * whole one: the boil stopping is the all-clear, and a stutter may not give it.
 */
const HORIZON_S = 1.2;

/** The first of it: bubbles all but together, the ground letting go of a breath. */
const BREATH = { BUBBLES: 14, OVER_S: 0.5, HARD: 2.2 } as const;

/** Seconds the rest of the mix stands back for that breath. */
export const STIR_NEWS_S = 0.6;

/**
 * The stir. Built once with the graph and moved by parameters, so a tick builds
 * nothing (§12), and not rendered while nobody is over a vent (`layer.ts`).
 */
export class StirBed {
  private readonly out: Layer;
  private readonly panner: StereoPannerNode;
  private readonly bubbles: { gives: GainNode; rings: BiquadFilterNode; hz: number }[] = [];
  private readonly simmer: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly chance = lcg(2234);
  private nextAt = 0;
  private breathUntil = 0;
  private stopped = false;

  constructor(
    private readonly context: AudioContext,
    destination: AudioNode
  ) {
    this.panner = panned(context, destination, 0);
    this.out = new Layer(context, this.panner);

    // None of it in the contacts' band or under that (§10): a bubble is a push, and a
    // push has all of the bottom in it.
    const floor = this.filter('highpass', 215, BUTTERWORTH_DB);
    floor.connect(this.out.level);
    const top = this.filter('lowpass', 1500, BUTTERWORTH_DB);
    top.connect(floor);

    const push = context.createConstantSource();
    push.start();
    this.sources.push(push);
    const noise = createNoiseSource(context);
    // Some of the noise in every bubble and not much, or no two breaths are as loud as
    // each other, and the first of a warning is the part that has to be heard.
    const rough = this.gain(0.4 * noiseLift(context));
    if (noise !== null) {
      noise.connect(rough);
      startNoise(noise);
      this.sources.push(noise);
    }
    for (const hz of BUBBLES_HZ) {
      const gives = this.gain(0);
      const rings = this.filter('bandpass', hz, BUBBLE_Q);
      push.connect(gives);
      rough.connect(gives);
      gives.connect(rings).connect(this.gain(6)).connect(top);
      this.bubbles.push({ gives, rings, hz });
    }

    // What so many of them come to: a simmer, turning over and never evenly.
    this.simmer = this.gain(0);
    this.simmer.connect(floor);
    const churn = this.gain(0.6 * noiseLift(context));
    churn.connect(this.simmer);
    noise?.connect(this.filter('bandpass', 400, 0.8)).connect(churn);
    const drift = createDrift(context, 9);
    if (drift !== null) {
      drift.connect(this.gain(0.4 * noiseLift(context))).connect(churn.gain);
      this.sources.push(drift);
    }
  }

  private gain(value: number): GainNode {
    const node = this.context.createGain();
    node.gain.value = value;
    return node;
  }

  private filter(type: BiquadFilterType, hz: number, q: number): BiquadFilterNode {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    return node;
  }

  private bubble(at: number, hard: number): void {
    const { gives, rings, hz } = this.bubbles[Math.floor(this.chance() * this.bubbles.length)]!;
    // As it is struck and at no other time: no bubble slides.
    rings.frequency.setValueAtTime(hz * (1 + ANY_SIZE * (2 * this.chance() - 1)), at);
    gives.gain.setTargetAtTime(hard, at, 0.0015);
    gives.gain.setTargetAtTime(0, at + 0.007, 0.012);
  }

  /** Aim the stir at `mix`, on the side `pan`, breathing out first where it is news. */
  update(mix: StirMix, pan: number, news: boolean, now: number): void {
    if (this.stopped) return;
    if (news) this.breathUntil = now + BREATH.OVER_S;
    // In at once for the whole of a breath, and not only on the tick that is news: a page
    // that was held up reads two snapshots together, and the second of them is none.
    const at = mix.gain > 0 && now < this.breathUntil ? 0.01 : STIR.AWAY_S / 3;
    this.out.aim(mix.gain, now, at);
    if (mix.gain === 0) return;
    this.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.05);
    this.simmer.gain.setTargetAtTime(STIR.SIMMER * mix.boil ** 2, now, 0.2);

    if (news) {
      // One size of breath however far on the ring is, or the last to sail in would be told
      // louder than the vent goes off. It goes down with a vent that is subsiding, which is
      // nearly nothing at the end of it, and to make that up would be louder than either.
      const hard = BREATH.HARD * Math.min(1, (STIR.LEVEL * STIR.FIRST) / mix.gain);
      for (let i = 0; i < BREATH.BUBBLES; i++) {
        const way = i / BREATH.BUBBLES;
        const at = now + BREATH.OVER_S * (way + this.chance() / BREATH.BUBBLES);
        this.bubble(at, hard * (1 - 0.6 * way));
      }
      this.nextAt = Math.max(this.nextAt, now + BREATH.OVER_S);
    }
    // Never evenly: a beat is the Consortium's (§8), and one that quickened would be
    // a fuse, which is a machine.
    if (this.nextAt < now) this.nextAt = now;
    while (this.nextAt < now + HORIZON_S) {
      this.bubble(this.nextAt, 0.5 + 0.5 * this.chance());
      this.nextAt += (0.3 + 1.4 * this.chance()) / mix.rateHz;
    }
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

/** What goes up: the front of it, the ground, what is thrown, and the steam behind. TUNABLE. */
const BLAST: readonly (Omit<Burst, 'toHz' | 'bendS'> & { lagS: number })[] = [
  { lagS: 0, type: 'lowpass', hz: 3200, q: BUTTERWORTH_DB, peak: 1, attackS: 0.003, decayS: 0.045 },
  { lagS: 0, type: 'bandpass', hz: 290, q: 0.7, peak: 3.06, attackS: 0.012, decayS: 0.5 },
  { lagS: 0, type: 'bandpass', hz: 760, q: 0.5, peak: 0.99, attackS: 0.05, decayS: 0.3 },
  { lagS: 0.15, type: 'bandpass', hz: 480, q: 0.5, peak: 0.4, attackS: 0.4, decayS: 1.3 },
];

/** Seconds the rest of the mix stands back for a burst under a hull of the player's. */
export const BURST_S = 1.2;

/**
 * Where a vent going off has come to nothing, metres from the ear. TUNABLE. For the last
 * few hundred of them it is already under the open water.
 */
export const BURST_EARSHOT_M = 2400;

/** A burst nobody of the player's is over, against one that has them in it. */
const WEATHER = 0.5;

/**
 * How hard a burst is struck. With a hull of the player's over it, whole, wherever they
 * are looking, because it is heard through the hull. Any other is weather, at half that
 * and less with every metre.
 *
 * `water` is what the water's own bus stands at (§4). Silent Running opens it by 6 dB,
 * which is just what weather is down by, and somebody else's vent may not be as loud as
 * the one that has a hull in it.
 */
export function burstLevelFor({ near, caught }: BurstHeard, water: number): number {
  return caught ? 1 : (WEATHER * near) / Math.max(1, water);
}

/**
 * A vent going off, as hard as `level`. `near` is how much of the top of it gets here: 1
 * at the vent and 0 at the end of its earshot.
 *
 * No part of it slides, up or down, and the whole of it keeps its height. The ground
 * outlasts what is thrown up over it, or the burst would climb as it died.
 */
export function playEruption(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  pan: number,
  near: number,
  level: number
): void {
  const far = context.createBiquadFilter();
  far.type = 'lowpass';
  far.frequency.value = 500 + 2700 * near;
  far.Q.value = BUTTERWORTH_DB;
  far.connect(panned(context, destination, pan));
  for (const { lagS, peak, ...part } of BLAST) {
    strikeNoise(context, far, at + lagS, {
      ...part,
      peak: peak * level * noiseLift(context),
      toHz: part.hz,
      bendS: 0.1,
    });
  }
}
