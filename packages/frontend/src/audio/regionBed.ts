/**
 * The regions' own sound — docs/audio-direction.md §9, "The regions".
 *
 * `region.ts` says which of these a listener has round them. The works and the indraught are
 * in the water, and the shadow is something done to all of it. The fourth, a settlement's
 * hush, is water that is not there, and `waterBed.ts` only has to play less.
 *
 * All of it is the water's, and keeps the water's rules (`waterBed.ts`): out of 40-160 Hz,
 * nothing with a start to it, no period, and in no direction. Three things break one each,
 * because it is what they are. The works have a beat, an indraught stops dead, and a wall
 * leans the sea to the other ear.
 */

import { Layer, perBlock } from './layer.ts';
import { lcg } from './menuBed.ts';
import { BUTTERWORTH_DB, createDrift, createWideNoise } from './noise.ts';
import type { RegionMix } from './region.ts';

/**
 * How wide the ear's own filter is at `hz`, in Hz: its equivalent rectangular bandwidth
 * (Glasberg and Moore, 1990). Noise narrower than that is heard as a note.
 */
export function earWidthHz(hz: number): number {
  return 24.7 * ((4.37 * hz) / 1000 + 1);
}

/**
 * The West Wall's works. "The wall hums — vents, pumps, freight screws" (docs/world-map.md),
 * and *hum* is the word this mix was reported in, three times (#663, #2229).
 *
 * So there is no note in it. A pump here is two bands of noise that turn together, each wider
 * than the ear's own filter, and turning together is what makes one thing of them.
 *
 * It does have a beat, where no other water may, because the Wall is the Consortium's and a
 * beat is theirs (§8). Drawn afresh for each turn it would be heard no less. But every thump
 * draws its wait (§3), so with §8's families off, as they are unless asked for, a steady beat
 * is what no contact has. With them on, a pulse that never repeats is the Commune's, and drawn
 * as widely as a torpedo's screw all four run into some contact's interval, where a steady one
 * fits between them (§8.1). They are four at once besides, in no direction, over the band a
 * thump is in, and each comes and goes. TUNABLE.
 */
export const WORKS = {
  /** Linear, on the world bus. */
  LEVEL: 0.7,
  /**
   * What the works at their height come to as water, on `WATER_LEVEL`'s scale: 6 dB over
   * the open sea. A level on a few bands is not to be compared with one on a broad one, so
   * this is off the meter, and is what a voice has them stand back by (§13).
   */
  AS_WATER: 0.24,
  /** How often each turns, a second, and its bands: centre, Hz, and how loud. */
  PUMPS: [
    [1.9, [215, 1], [540, 0.75]],
    [2.9, [270, 1], [670, 0.65]],
    [5.5, [340, 0.95], [820, 0.5]],
    [7.1, [430, 0.8], [1000, 0.4]],
  ],
  /** How much wider than the ear's filter a band is. */
  WIDE: 1.1,
  /** How much of it each turn takes away, and how far off its rate it strays, 0-1. */
  TURN: 0.8,
  STRAYS: 0.03,
  /** How often each comes and goes, a second, about; and how far down it goes, 0-1. */
  COMES_HZ: 0.06,
  DEPTH: 0.8,
} as const;

/**
 * The drowned city's walls. A low-pass on each ear, open or shut and seldom between, and
 * the two of them in no step: "acoustic shadows are sharp — one step sideways restores a
 * contact" (§9). Slower to fall than a second or two, it was only a current. TUNABLE.
 */
export const SHADOW = {
  /** Where an ear stands half shut, Hz, and how far either way it goes, cents. */
  HALF_HZ: 1000,
  SPAN_CENTS: 1200,
  /** Where it stands with no walls about: over everything the water has. */
  OPEN_HZ: 9000,
  /** How often one may fall or lift, a second, about. */
  TURNS_HZ: 0.16,
  /** How sharp its edge is. */
  EDGE: 9,
} as const;

/**
 * The Mouth. It "returns sonar pings before they should arrive" (docs/world-map.md), so here
 * the water rings before and not after: it draws in for some seconds, faster and faster and
 * brighter, and stops, and nothing was struck.
 *
 * It is not *the return*. That is a thing a mission sounds, that the chart marks and an
 * objective enters, and this is only what the water does there. TUNABLE.
 */
export const INDRAUGHT = {
  LEVEL: 0.12,
  /** Seconds one takes to come, and seconds of nothing between two, each drawn. */
  COMES_S: [5, 9],
  WAITS_S: [12, 28],
  /** How far under its height it starts, and where its top opens from and to, Hz. */
  FROM_DB: 50,
  OPENS_HZ: [260, 1300],
  /** It stops, but it is not cut: a click would be a contact. */
  STOPS_S: 0.045,
} as const;

/** How far ahead of the clock the next one is written, seconds. A tick is 0.2. */
const AHEAD_S = 1;

/** Seconds, as a time constant, to follow the ear from place to place. The water's own. */
const RAMP_TAU_S = 2.5 / 3;

/** The bottom of all of it, Hz: clear of the contacts' 40-160 (§10). */
const FLOOR_HZ = 185;

/** The width of noise a pump's level is given for, Hz, so that a wide band is no louder. */
const LOUD_AS_HZ = 50;

export class RegionBed {
  private readonly works: Layer;
  private readonly indraught: Layer;
  private readonly ring: GainNode;
  private readonly top: BiquadFilterNode;
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly draw = lcg(2239);
  private nextAt = 0;

  constructor(
    private readonly context: AudioContext,
    noise: AudioNode,
    destination: AudioNode
  ) {
    this.works = new Layer(context, destination);
    // Noise of its own: off the sea's, it would only have been more of the sea.
    const { out: own, sources } = createWideNoise(context);
    this.sources.push(...sources);
    const floor = this.filter('highpass', FLOOR_HZ, BUTTERWORTH_DB);
    const under = this.filter('highpass', FLOOR_HZ, BUTTERWORTH_DB);
    floor.connect(under).connect(this.works.level);
    for (const [turnsHz, ...bands] of WORKS.PUMPS) {
      const turning = this.gain(1 - WORKS.TURN / 2);
      const turn = context.createOscillator();
      turn.frequency.value = turnsHz;
      turn.connect(this.gain(WORKS.TURN / 2)).connect(perBlock(turning.gain));
      turn.start();
      this.sources.push(turn);
      this.wander(0.3, turnsHz * WORKS.STRAYS, perBlock(turn.frequency));
      const comes = this.gain(1 - WORKS.DEPTH / 2);
      const each = WORKS.COMES_HZ * (0.75 + 0.5 * this.draw());
      this.wander(each, WORKS.DEPTH / 2, perBlock(comes.gain));
      for (const [hz, level] of bands) {
        const width = WORKS.WIDE * earWidthHz(hz);
        // A band of noise is as loud as it is wide, and the wider ones are higher up.
        const even = this.gain(level * Math.sqrt(LOUD_AS_HZ / width));
        own
          .connect(this.filter('bandpass', hz, hz / width))
          .connect(even)
          .connect(turning);
      }
      turning.connect(comes).connect(floor);
    }

    this.indraught = new Layer(context, destination);
    this.ring = this.gain(0);
    this.top = this.filter('lowpass', INDRAUGHT.OPENS_HZ[0], BUTTERWORTH_DB);
    perBlock(this.top.frequency);
    noise
      .connect(this.filter('highpass', FLOOR_HZ, BUTTERWORTH_DB))
      .connect(this.ring)
      .connect(this.top)
      .connect(this.filter('highpass', FLOOR_HZ, BUTTERWORTH_DB))
      .connect(this.indraught.level);
  }

  update({ works, indraught }: Readonly<RegionMix>, now: number): void {
    this.works.aim(WORKS.LEVEL * works, now, RAMP_TAU_S);
    this.indraught.aim(INDRAUGHT.LEVEL * indraught, now, RAMP_TAU_S);
    if (indraught <= 0 || now + AHEAD_S < this.nextAt) return;
    const between = ([least, most]: readonly [number, number]): number =>
      least + this.draw() * (most - least);
    const from = Math.max(now, this.nextAt);
    const at = from + between(INDRAUGHT.COMES_S);
    const { gain } = this.ring;
    gain.setValueAtTime(10 ** (-INDRAUGHT.FROM_DB / 20), from);
    gain.exponentialRampToValueAtTime(1, at);
    gain.setTargetAtTime(0, at, INDRAUGHT.STOPS_S);
    this.top.frequency.setValueAtTime(INDRAUGHT.OPENS_HZ[0], from);
    this.top.frequency.exponentialRampToValueAtTime(INDRAUGHT.OPENS_HZ[1], at);
    this.nextAt = at + between(INDRAUGHT.WAITS_S);
  }

  stop(now: number, end: number): void {
    this.works.aim(0, now, 0.4);
    this.indraught.aim(0, now, 0.4);
    for (const source of this.sources) source.stop(end);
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
}

/**
 * The walls, one before each ear of the noise the water is made of. In the graph only where
 * there are any, since anywhere else it would be two filters doing nothing (§12).
 */
export class Shadow {
  private readonly walls: BiquadFilterNode[] = [];
  private readonly spans: GainNode[] = [];
  private readonly drifts: AudioScheduledSourceNode[] = [];
  private standing = false;

  /** `sources` are what the ears hear, a side each, and `ears` where each of them goes in. */
  constructor(
    context: AudioContext,
    private readonly sources: readonly AudioNode[],
    private readonly ears: readonly AudioNode[]
  ) {
    // Open or shut, and quickly from one to the other: a wall has an edge, and drawn
    // straight from the walk it would have been a current.
    const edge = new Float32Array(257).map((_, i) => Math.tanh(SHADOW.EDGE * (i / 128 - 1)));
    for (let ear = 0; ear < ears.length; ear++) {
      const wall = context.createBiquadFilter();
      wall.type = 'lowpass';
      wall.Q.value = BUTTERWORTH_DB;
      wall.frequency.value = SHADOW.OPEN_HZ;
      perBlock(wall.detune);
      const span = context.createGain();
      span.gain.value = 0;
      this.walls.push(wall);
      this.spans.push(span);
      const drift = createDrift(context, SHADOW.TURNS_HZ);
      if (drift === null) continue;
      const sharp = context.createWaveShaper();
      sharp.curve = edge;
      drift.connect(sharp).connect(span).connect(wall.detune);
      this.drifts.push(drift);
    }
  }

  update({ shadow }: Readonly<RegionMix>, now: number): void {
    if (shadow <= 0 && !this.standing) return;
    if (!this.standing) {
      this.standing = true;
      for (const [ear, wall] of this.walls.entries()) {
        this.sources[ear]!.disconnect();
        this.sources[ear]!.connect(wall).connect(this.ears[ear]!);
      }
    }
    const hz = SHADOW.OPEN_HZ * (SHADOW.HALF_HZ / SHADOW.OPEN_HZ) ** shadow;
    for (const wall of this.walls) wall.frequency.setTargetAtTime(hz, now, RAMP_TAU_S);
    for (const span of this.spans) {
      span.gain.setTargetAtTime(SHADOW.SPAN_CENTS * shadow, now, RAMP_TAU_S);
    }
  }

  stop(end: number): void {
    for (const drift of this.drifts) drift.stop(end);
  }
}
