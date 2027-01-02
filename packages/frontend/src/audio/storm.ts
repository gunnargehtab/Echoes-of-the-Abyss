/**
 * A resonance storm on a hull of the player's, as sound — docs/audio-direction.md §4,
 * "A storm" (#2262).
 *
 * It gathers as arcs: short runs of dry snaps, apart from one another, and more of them as
 * the ring on the chart closes. Then it sets in, and the gaps between them fill with one
 * torn sheet of noise that stands at one level for as long as the storm does. That is the
 * difference from a vent, which swells to a bang and is over. Nothing here goes off,
 * because after a bang a player waits, and every second a hull waits in a storm costs it.
 *
 * It stops when the hull is clear, as the stir does, and like the stir it has no note, no
 * beat and no part that slides (`eruption.ts` says why for each).
 */

import { HazardPhase } from '@echoes/shared';
import type { StirInput } from './eruption.ts';
import { Layer } from './layer.ts';
import { lcg } from './menuBed.ts';
import { BUTTERWORTH_DB, createDrift, createNoiseSource, startNoise } from './noise.ts';
import { panned } from './selfVoice.ts';

export interface StormMix {
  /** Level, linear. Zero with no hull in a storm. */
  gain: number;
  /** Arcs a second. */
  rateHz: number;
  /** How much of the sheet stands between them, 0-1: none until the storm has set in. */
  sheet: number;
}

/** TUNABLE throughout. */
export const STORM = {
  LEVEL: 1.3,
  /** The level at the first of the warning, as a share of the storm's own. */
  FIRST: 0.7,
  /** And at the last of its subsiding, where it still takes hull and so is still heard. */
  LAST: 0.4,
  /** Arcs a second at the first of the warning and once it stands: the lightning's too (game/stormTime.ts). */
  RATE_HZ: [1.6, 6],
  /** Seconds to go once the hull is clear: the sound stopping is the all-clear. */
  AWAY_S: 0.6,
  /** The sheet, linear. */
  SHEET: 0.2,
} as const;

const NOTHING: StormMix = { gain: 0, rateHz: 0, sheet: 0 };

/** How the storm sounds, from the phase and how far through it the storm is. */
export function stormMixFor(storm: StirInput | undefined): StormMix {
  if (storm === undefined || storm.phase === HazardPhase.Dormant) return NOTHING;
  const { phase, progress } = storm;
  const [slow, fast] = STORM.RATE_HZ;
  if (phase === HazardPhase.Warning) {
    return {
      gain: STORM.LEVEL * (STORM.FIRST + (1 - STORM.FIRST) * progress),
      rateHz: slow + (fast - slow) * progress,
      sheet: 0,
    };
  }
  // Level for the whole of the thirty seconds: one that swelled would promise an end.
  const left = phase === HazardPhase.Decay ? 1 - progress : 1;
  return {
    gain: STORM.LEVEL * (STORM.LAST + (1 - STORM.LAST) * left),
    rateHz: slow + (fast - slow) * left,
    sheet: left,
  };
}

/** Where a snap may ring, Hz, a voice apiece, and how far from that any one may be. TUNABLE. */
const SNAPS_HZ = [620, 820, 1080, 1430, 1900] as const;
const ANY_PITCH = 0.14;

/** A dry snap and no ring to it, which is what keeps it from the crystal's (§9). */
export const SNAP_Q = 1.6;

/** Snaps to an arc, and seconds between two of them. TUNABLE. */
const ARC = { SNAPS: [2, 6], APART_S: [0.012, 0.05] } as const;

/** How far ahead of the tick arcs are placed, seconds: over a page held up for one (`eruption.ts`). */
const HORIZON_S = 1.2;

/** The first of it, and the setting in: arcs all but together. */
const BREATH = { SNAPS: 22, OVER_S: 0.5, HARD: 1.9 } as const;

/** Seconds the rest of the mix stands back for that. */
export const STORM_NEWS_S = 0.6;

/**
 * The storm. Built once with the graph and moved by parameters, so a tick builds nothing
 * (§12), and not rendered while nobody is in one (`layer.ts`).
 */
export class StormBed {
  private readonly out: Layer;
  private readonly panner: StereoPannerNode;
  private readonly snaps: { gives: GainNode; rings: BiquadFilterNode; hz: number }[] = [];
  private readonly sheet: GainNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly chance = lcg(2262);
  private nextAt = 0;
  private breathUntil = 0;
  private stopped = false;

  constructor(
    private readonly context: AudioContext,
    destination: AudioNode
  ) {
    this.panner = panned(context, destination, 0);
    this.out = new Layer(context, this.panner);
    // Over the vent's boil and well over the contacts (§10): it is dry where that is wet.
    const floor = this.filter('highpass', 430, BUTTERWORTH_DB);
    floor.connect(this.out.level);

    const noise = createNoiseSource(context);
    if (noise !== null) {
      startNoise(noise);
      this.sources.push(noise);
    }
    for (const hz of SNAPS_HZ) {
      const gives = this.gain(0);
      const rings = this.filter('bandpass', hz, SNAP_Q);
      noise?.connect(gives);
      gives.connect(rings).connect(this.gain(1.4)).connect(floor);
      this.snaps.push({ gives, rings, hz });
    }

    // What stands between the arcs once it has set in: about where they ring, so that the
    // storm is no higher for having come, and torn rather than smooth. The Lid's texture
    // is an octave up, narrow and even (`selfNoise.ts`), and asks for something else.
    this.sheet = this.gain(0);
    this.sheet.connect(floor);
    const torn = this.gain(0.7);
    torn.connect(this.sheet);
    noise?.connect(this.filter('bandpass', 1000, 0.6)).connect(torn);
    const drift = createDrift(context, 13);
    if (drift !== null) {
      drift.connect(this.gain(0.45)).connect(torn.gain);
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

  private between([least, most]: readonly [number, number]): number {
    return least + (most - least) * this.chance();
  }

  private snap(at: number, hard: number): void {
    const { gives, rings, hz } = this.snaps[Math.floor(this.chance() * this.snaps.length)]!;
    // As it is struck and at no other time: no snap slides.
    rings.frequency.setValueAtTime(hz * (1 + ANY_PITCH * (2 * this.chance() - 1)), at);
    gives.gain.setTargetAtTime(hard, at, 0.0006);
    gives.gain.setTargetAtTime(0, at + 0.004, 0.005);
  }

  /** Aim the storm at `mix`, on the side `pan`, breaking out first where it is news. */
  update(mix: StormMix, pan: number, news: boolean, now: number): void {
    if (this.stopped) return;
    if (news) this.breathUntil = now + BREATH.OVER_S;
    // In at once for the whole of a breath, for the stir's reason (`eruption.ts`).
    const tau = mix.gain > 0 && now < this.breathUntil ? 0.01 : STORM.AWAY_S / 3;
    this.out.aim(mix.gain, now, tau);
    if (mix.gain === 0) return;
    this.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), now, 0.05);
    this.sheet.gain.setTargetAtTime(STORM.SHEET * mix.sheet, now, 0.2);

    if (news) {
      // One size of breath whatever the level it is told at.
      const hard = BREATH.HARD * Math.min(1, (STORM.LEVEL * STORM.FIRST) / mix.gain);
      for (let i = 0; i < BREATH.SNAPS; i++) {
        const way = i / BREATH.SNAPS;
        const at = now + BREATH.OVER_S * (way + this.chance() / BREATH.SNAPS);
        this.snap(at, hard * (1 - 0.6 * way));
      }
      this.nextAt = Math.max(this.nextAt, now + BREATH.OVER_S);
    }
    // Never evenly: a beat is the Consortium's (§8).
    if (this.nextAt < now) this.nextAt = now;
    while (this.nextAt < now + HORIZON_S) {
      let at = this.nextAt;
      const hard = 0.5 + 0.5 * this.chance();
      for (let left = Math.round(this.between(ARC.SNAPS)); left > 0; left--) {
        this.snap(at, hard * (0.6 + 0.4 * this.chance()));
        at += this.between(ARC.APART_S);
      }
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
