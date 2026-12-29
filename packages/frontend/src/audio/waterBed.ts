/**
 * The water's own sound — docs/audio-direction.md §9, "The water itself".
 *
 * §12 has always drawn the world bus as "ambience, biome beds, fauna", and
 * until #2229 it carried residue and crystal and nothing else: open water with
 * nothing detected in it rendered as digital silence. That cost §4 its best
 * moment. Silent Running "opens the world bus +6 dB ... the map audibly fills
 * with things that were always there", and there was nothing there to fill it.
 *
 * So the ocean has a noise floor, and it is six floors, because §9's table is
 * six waters. What it must not be is information the player could mistake for a
 * contact, and four rules see to that:
 *
 * - **It stays out of 40–160 Hz.** §10 gives that band to contacts for good,
 *   and a noise floor in it would be the mix masking its own primary channel.
 * - **It has no onsets.** Everything that moves in it moves on a random walk
 *   (`noise.ts`, `createDrift`), and slowly: a swell arrives the way weather
 *   does. A vent's churn is the one quick thing, and it is no more regular. §6's
 *   rule for residue, for §6's reason.
 * - **It is wide and nowhere.** The two sides are different noise, which has no
 *   direction to hear, where a pan would be a bearing nobody resolved. It is
 *   also what makes §3's Tier-1 voice stand out: that one is mono, dead centre,
 *   and now the only thing there.
 * - **It says only what the chart already shows.** The shares it is mixed from
 *   are the public terrain around the ear, the same sweep the tuned bed reads.
 *
 * What a region puts in it keeps them all but for three things, each of them named where it
 * is made: the works' beat, the indraught's end and the walls' lean (`regionBed.ts`).
 *
 * It rides the world bus, so everything the bus does reaches it: your own noise
 * drowns it (§4), a contact arriving hushes it (§13), and going quiet brings it up.
 *
 * Everything here is pure except `WaterBed`, for the reason `tunedBed.ts` gives.
 */

import { Biome } from '@echoes/shared';
import { Layer, perBlock } from './layer.ts';
import { BUTTERWORTH_DB, createDrift, createWideNoise } from './noise.ts';
import type { RegionMix } from './region.ts';
import { RegionBed, Shadow, WORKS } from './regionBed.ts';

/** One water, as synthesis. TUNABLE throughout, except where §9 is quoted. */
export interface WaterVoicing {
  /** Level against open water, dB. §9 pins one: the vent's +12. */
  levelDb: number;
  /** Bottom of the body, Hz. Above the contact band, always. */
  lowHz: number;
  /** Middle of the body's fall, Hz. The sea is dull: it loses 6 dB an octave through here. */
  fallHz: number;
  /** A current moving through it: where it sits, how far it wanders, how narrow and how loud. */
  current: { hz: number; spanHz: number; q: number; gain: number };
  /** The slow rise and fall of the whole: how often it turns, a second, and how deep, 0-1. */
  swell: { hz: number; depth: number };
  /** Turbulence on top of the swell, where the water is being torn rather than moved. */
  churn?: { hz: number; depth: number };
  /** Grain above 2 kHz, linear. Absent where §9 has the water absorb it. */
  air?: number;
  /** A comb, for the waters §9 gives one: seconds between reflections, and what each keeps of the last. */
  comb?: { delayS: number; keeps: number };
}

/** How faint a comb's last reflection is, linear. Under this there is no hearing it end. */
const COMB_FLOOR = 0.1;

export const WATER: Record<Biome, WaterVoicing> = {
  // The reference. Neutral, slow, and mostly distance.
  [Biome.OpenWater]: {
    levelDb: 0,
    lowHz: 190,
    fallHz: 520,
    current: { hz: 560, spanHz: 260, q: 1.4, gain: 1.4 },
    swell: { hz: 0.13, depth: 0.6 },
    air: 0.1,
  },
  // SPEC — §9: "Broadband vent roar raises the noise floor +12 dB ... you can
  // hear that you cannot hear." It is the loudest water in the game and the one that
  // could cover a contact, so its current sits round 700 Hz, well clear of a thump.
  [Biome.ThermalVein]: {
    levelDb: 12,
    lowHz: 190,
    fallHz: 520,
    current: { hz: 700, spanHz: 220, q: 0.9, gain: 0.7 },
    swell: { hz: 0.45, depth: 0.3 },
    churn: { hz: 11, depth: 0.34 },
    air: 0.05,
  },
  // "Everything sounds close and dead": no top at all, and the whole of it rising
  // and sinking, as the strands do.
  [Biome.KelpForest]: {
    levelDb: -2,
    lowHz: 190,
    fallHz: 280,
    current: { hz: 340, spanHz: 120, q: 1.2, gain: 1.4 },
    swell: { hz: 0.3, depth: 0.8 },
  },
  // The lowest. Broad on purpose: a narrow band down here is a moan, and a moan is
  // a presence the chart does not show.
  [Biome.AbyssalTrench]: {
    levelDb: -3,
    lowHz: 180,
    fallHz: 280,
    current: { hz: 330, spanHz: 110, q: 2, gain: 2.2 },
    swell: { hz: 0.07, depth: 0.8 },
  },
  // "Comb filtering, slow phase drift." The comb is an octave under the tuned
  // bed's root, so its teeth stand on 880 and 1,320 and the water is heard
  // leaning on the pitches the crystal rings at. Quiet, because the crystal
  // itself is the sound here (`tunedBed.ts`).
  [Biome.ResonanceField]: {
    levelDb: -14,
    lowHz: 260,
    fallHz: 900,
    current: { hz: 900, spanHz: 200, q: 0.8, gain: 0.8 },
    swell: { hz: 0.09, depth: 0.5 },
    comb: { delayS: 1 / 440, keeps: 0.72 },
  },
  // "Strong early reflections": water among standing walls, hollow and close.
  [Biome.CoralRuins]: {
    levelDb: -3,
    lowHz: 220,
    fallHz: 800,
    current: { hz: 700, spanHz: 240, q: 1.8, gain: 1.25 },
    swell: { hz: 0.17, depth: 0.55 },
    air: 0.16,
    comb: { delayS: 0.023, keeps: 0.4 },
  },
};

/** The biomes in the order the shares are given in: the enum's own. */
const BIOMES = Object.keys(WATER).map((key) => Number(key) as Biome);

/**
 * Open water's level on the world bus, linear. TUNABLE.
 *
 * Under the hull at rest, by about 2 dB at the output, and over it once the
 * player goes quiet: Silent Running's +6 dB with the plant's own drop turns that
 * round. That crossing is the whole of what this level is for.
 */
export const WATER_LEVEL = 0.12;

/** Seconds to reach a new balance of waters. Slow: crossing into a kelp bed is not an event. */
const RAMP_S = 2.5;

/**
 * How fast the water stands back for a voice, and comes up again after it, as time
 * constants — `giveWay`. The chain's own two for this bus (`selfMixer.ts`), and unequal
 * for its reason: a roar that rushed back in the instant a line ended would be an onset.
 */
const WAY_S = { AWAY: 0.1, BACK: 1.2 } as const;

/**
 * How far the water stands back in a settlement that keeps its quiet, dB (`region.ts`). TUNABLE.
 *
 * It is only ever heard on the way in, and cut stone is louder water than the trench it
 * opens on: at 8 the galleries were two or three under the axis, and that is no hush.
 */
export const HUSH_DB = 13;

/**
 * Each biome's level, from its share of the water around the ear.
 *
 * Square-root shares, the sum law for sources that are not in phase, so a
 * boundary is as loud as either side of it rather than a dip between two.
 */
export function waterMixFor(shares: readonly number[]): number[] {
  return BIOMES.map((biome) => {
    const share = Math.min(1, Math.max(0, shares[biome] ?? 0));
    return WATER_LEVEL * Math.pow(10, WATER[biome].levelDb / 20) * Math.sqrt(share);
  });
}

/**
 * The Web Audio side: two noise readers, six waters filtered out of them, held
 * for the match and moved only by `update`. Built with the graph, so a tick
 * writes levels and builds nothing, and rendered only where the ear is.
 */
export class WaterBed {
  private readonly waters: Layer[] = [];
  private readonly sources: AudioBufferSourceNode[] = [];
  /** The waters' one way out, how much of it they have, and what they come to together. */
  private readonly way: GainNode;
  private readonly region: RegionBed;
  private readonly shadow: Shadow;
  private given = 1;
  private level = 0;
  private stopped = false;

  constructor(
    private readonly context: AudioContext,
    destination: AudioNode
  ) {
    this.way = this.gain(1);
    this.way.connect(destination);
    const { out: wide, sources, ears } = createWideNoise(context);
    this.sources.push(...sources);
    this.shadow = new Shadow(context, sources, ears);
    this.region = new RegionBed(context, wide, this.way);
    for (const biome of BIOMES) this.waters.push(this.build(WATER[biome], wide, this.way));
  }

  private build(water: WaterVoicing, noise: AudioNode, destination: AudioNode): Layer {
    const layer = new Layer(this.context, destination);

    const swell = this.gain(1 - water.swell.depth / 2);
    this.wander(water.swell.hz, water.swell.depth / 2, swell.gain);
    if (water.churn !== undefined) this.wander(water.churn.hz, water.churn.depth, swell.gain);

    const body = this.filter('highpass', water.lowHz, BUTTERWORTH_DB);
    // Two real poles set far apart rather than a corner: -12 dB of Q spreads
    // this filter's bend over four octaves, which is a slope and not an edge.
    const fall = this.filter('lowpass', water.fallHz, -12);
    noise.connect(body).connect(fall).connect(swell);

    const current = this.filter('bandpass', water.current.hz, water.current.q);
    this.wander(0.09, water.current.spanHz, perBlock(current.frequency));
    noise.connect(current).connect(this.gain(water.current.gain)).connect(swell);

    if (water.air !== undefined) {
      const above = this.filter('highpass', 2200, BUTTERWORTH_DB);
      const below = this.filter('lowpass', 5200, BUTTERWORTH_DB);
      noise.connect(above).connect(below).connect(this.gain(water.air)).connect(swell);
    }

    // A second floor under everything the branches above add: a current's skirt
    // reaches further down than the body does, and the band under it is not ours.
    const floor = this.filter('highpass', water.lowHz, BUTTERWORTH_DB);
    swell.connect(floor).connect(layer.level);

    if (water.comb !== undefined) {
      // Each reflection written out, and not one delay fed back into itself. A loop
      // cannot be shorter than the block a browser renders in, so one of 1/440 s
      // would come round in 237 samples where it asked for 109: at 202 Hz, on nobody's
      // note, and on another pitch again at another sample rate.
      const { delayS, keeps } = water.comb;
      for (let n = 1, level = 1; level >= COMB_FLOOR; n++, level *= keeps) {
        const reflection = this.context.createDelay(n * delayS);
        reflection.delayTime.value = n * delayS;
        floor.connect(reflection).connect(this.gain(level)).connect(layer.level);
      }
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

  /** Aim every water at its level in `mix`, in `Biome` order, and at whose it is. */
  update(mix: readonly number[], region: Readonly<RegionMix>, now: number): void {
    if (this.stopped) return;
    const quiet = Math.pow(10, (-HUSH_DB * region.hush) / 20);
    this.level = Math.hypot(...mix.map((level) => level * quiet), WORKS.AS_WATER * region.works);
    this.waters.forEach((water, i) => water.aim((mix[i] ?? 0) * quiet, now, RAMP_S / 3));
    this.region.update(region, now);
    this.shadow.update(region, now);
  }

  /**
   * Take a roar down to open water while somebody is speaking — §13: "a line sits over
   * the player's own noise and the water".
   *
   * Over a vent it would not. The roar is 12 dB over the sea, and running silent lifts
   * it by six more just as the line drops to a whisper. Every other water is at open
   * water's level, to within a decibel, or under it, and is left alone. A gain of its
   * own and not the bus's, because the bus carries more than the water, and what that is
   * may not be buried for a voice.
   */
  giveWay(speaking: boolean, now: number): void {
    const to = speaking ? WATER_LEVEL / Math.max(this.level, WATER_LEVEL) : 1;
    if (this.stopped || to === this.given) return;
    this.way.gain.setTargetAtTime(to, now, to < this.given ? WAY_S.AWAY : WAY_S.BACK);
    this.given = to;
  }

  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const water of this.waters) water.aim(0, now, 0.4);
    this.region.stop(now, now + 1.5);
    this.shadow.stop(now + 1.5);
    for (const source of this.sources) {
      try {
        source.stop(now + 1.5);
      } catch {
        // Already stopped.
      }
    }
  }
}
