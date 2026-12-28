/**
 * Ground that is coming down — docs/audio-direction.md §9 (#2232).
 *
 * Sorrowgate's dome and Asset Recovery's fall each end their mission, and their
 * documents have both complain before they go. This is that complaint: a bed and
 * not a cue, because it is a state and lasts for up to eighteen minutes.
 *
 * It is friction, so it is made as the hull's own creak is (`selfVoice.ts`,
 * CREAK): a stick and a slip many times a second, through the resonances of what
 * is slipping. What keeps the two apart is that this one never quite stops, and
 * that a hull's creak is over in two seconds and always eases downward.
 *
 * Three things it may not do. It may not **slide** up or down, because §4 has a
 * rise mean *rise* and a fall mean *dive*, so its register climbs only by one
 * level fading out under the next. It may not **keep time**, because a beat is
 * the Consortium's (§8), so everything that moves in it is on a random walk. And
 * it may not go under 160 Hz, which is the contacts' (§10).
 */

import type { ComplaintLevel } from '@echoes/shared';
import { Layer, perBlock } from './layer.ts';
import { BUTTERWORTH_DB, createDrift, createWideNoise, noiseLift } from './noise.ts';

export interface ComplaintVoicing {
  /** Level on the bus, linear. What it measures is in §12's table. */
  level: number;
  /** Slips a second, about which the rate walks by `SLIP_SPAN` either way. */
  slipHz: number;
  /** What it speaks through: centre, Hz, and how loud. No chord, and nobody's note. */
  rock: readonly (readonly [hz: number, level: number])[];
  /** The groans coming and going: how often it turns, a second, and how deep, 0-1. */
  swell: { hz: number; depth: number };
  /** Shoring splitting, torn noise over the top. Only where it is giving way. */
  splitting?: number;
}

/** The lowest rock's resonances. The two above it are these, a fifth up and two. */
const ROCK = [
  [211, 1],
  [317, 0.8],
  [467, 0.5],
] as const;
const upBy = (fifths: number): (readonly [number, number])[] =>
  ROCK.map(([hz, level]) => [hz * Math.pow(1.5, fifths), level] as const);

/** One voicing a level. TUNABLE throughout. */
export const COMPLAINT: Record<ComplaintLevel, ComplaintVoicing> = {
  1: { level: 0.9, slipHz: 19, rock: upBy(0), swell: { hz: 0.4, depth: 0.85 } },
  2: { level: 1.25, slipHz: 27, rock: upBy(1), swell: { hz: 0.6, depth: 0.65 } },
  3: { level: 1.6, slipHz: 41, rock: upBy(2), swell: { hz: 0.9, depth: 0.3 }, splitting: 0.12 },
};

/** The corner of the cut under it, which keeps it clear of the contacts' 40-160 Hz (§10). */
export const COMPLAINT_FLOOR_HZ = 175;

/** How sharply the rock rings: enough to have a note, too little to be a bell. TUNABLE. */
const ROCK_Q = 11;
/** How far the slip rate walks, as a share of itself. TUNABLE. */
const SLIP_SPAN = 0.35;
/** The rock moving under the slips. A little: more of it than of them is wind. TUNABLE. */
const RUBBLE = 0.3;
/**
 * How far apart the two ears' rock is tuned, as a share. Two of nearly the same
 * thing have width and no side, which is what a sound that is nowhere may have:
 * one down the middle would be standing where Tier 1 does (§3). TUNABLE.
 */
const SIDES_APART = 0.017;
/** Seconds from one level to the next, as time constants: in, and out under it. */
const CROSS_S = { IN: 0.6, OUT: 0.8 } as const;

export class ComplaintBed {
  private readonly layers = new Map<ComplaintLevel, Layer>();
  private readonly sources: (AudioBufferSourceNode | OscillatorNode)[] = [];
  private at: ComplaintLevel | null = null;
  private stopped = false;

  constructor(
    private readonly context: AudioContext,
    destination: AudioNode
  ) {
    const { out: noise, sources } = createWideNoise(context);
    this.sources.push(...sources);
    const lifted = this.gain(noiseLift(context));
    noise.connect(lifted);
    for (const level of [1, 2, 3] as const) {
      this.layers.set(level, this.build(COMPLAINT[level], lifted, destination));
    }
  }

  private build(voicing: ComplaintVoicing, noise: AudioNode, destination: AudioNode): Layer {
    const layer = new Layer(this.context, destination);
    // Two corners and not one: a slip is a click, and a click is every pitch.
    const floor = this.filter('highpass', COMPLAINT_FLOOR_HZ, BUTTERWORTH_DB);
    const under = this.filter('highpass', COMPLAINT_FLOOR_HZ, BUTTERWORTH_DB);
    floor.connect(under).connect(layer.level);

    const { swell } = voicing;
    const groan = this.gain(1 - swell.depth / 2);
    this.wander(swell.hz, swell.depth / 2, groan.gain);
    groan.connect(floor);

    const slip = this.context.createOscillator();
    slip.type = 'sawtooth';
    slip.frequency.value = voicing.slipHz;
    this.wander(1.7, voicing.slipHz * SLIP_SPAN, perBlock(slip.frequency));
    slip.start();
    this.sources.push(slip);

    for (const side of [-1, 1]) {
      const ear = this.context.createStereoPanner();
      ear.pan.value = side;
      ear.connect(groan);
      for (const [hz, level] of voicing.rock) {
        const rock = this.filter('bandpass', hz * (1 + (side * SIDES_APART) / 2), ROCK_Q);
        slip.connect(rock).connect(this.gain(level)).connect(ear);
      }
    }
    const [lowest] = voicing.rock;
    noise
      .connect(this.filter('bandpass', lowest![0], 1.4))
      .connect(this.gain(RUBBLE))
      .connect(groan);

    if (voicing.splitting !== undefined) {
      const torn = this.gain(voicing.splitting / 2);
      this.wander(9, voicing.splitting / 2, torn.gain);
      noise
        .connect(this.filter('bandpass', 1500, 1.1))
        .connect(torn)
        .connect(floor);
    }
    return layer;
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

  /** Let a parameter walk about where it was set, by up to `depth` either way. */
  private wander(hz: number, depth: number, param: AudioParam): void {
    const drift = createDrift(this.context, hz);
    if (drift === null) return;
    drift.connect(this.gain(depth)).connect(param);
    this.sources.push(drift);
  }

  /** The level sounding, or null while the ground is holding. */
  get level(): ComplaintLevel | null {
    return this.at;
  }

  /** Take the ground to `level`, or to nothing. Told on every tick, and does nothing on most. */
  update(level: ComplaintLevel | null, now: number): void {
    if (this.stopped || level === this.at) return;
    this.at = level;
    for (const [each, layer] of this.layers) {
      if (each === level) layer.aim(COMPLAINT[each].level, now, CROSS_S.IN);
      else layer.aim(0, now, CROSS_S.OUT);
    }
  }

  stop(now: number): void {
    if (this.stopped) return;
    this.update(null, now);
    this.stopped = true;
    for (const source of this.sources) {
      try {
        source.stop(now + 1.5);
      } catch {
        // Already stopped.
      }
    }
  }
}
