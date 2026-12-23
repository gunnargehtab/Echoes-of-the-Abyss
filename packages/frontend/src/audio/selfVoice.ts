/**
 * The self bus, as sound — docs/audio-direction.md §4 and §5.
 *
 * Two things live here because they share a bus and a reason: everything the
 * player's own force does to the mix. A continuous bed that tracks SIG, and
 * the discrete events — transmit, return, exposure, broken silence — that the
 * server reports rather than the client infers.
 *
 * The events are one-shots built on demand and left to expire. That is the
 * right shape for them: §5 says the lock-alike cues "must feel like slamming a
 * door", and a door is not a loop. The bed is the opposite — one graph, built
 * once, whose parameters move.
 */

import { Layer } from './layer.ts';
import { lcg } from './menuBed.ts';
import { BUTTERWORTH_DB, createDrift, createNoiseSource, noiseLift, startNoise } from './noise.ts';
import {
  BREAK_SILENCE_S,
  SILENT_MIX,
  SOUR_BITE_S,
  SOUR_MIX,
  type SelfMix,
  type SourMix,
} from './selfNoise.ts';

/** SPEC — §5. The outgoing sweep is 1.5 s and the returns arrive over 3 s. */
export const PING_TRANSMIT_S = 1.5;
export const PING_RETURN_WINDOW_S = 3;

/** SPEC — §5. "A hard, close, panned strike, followed by a two-second tail." */
export const EXPOSURE_TAIL_S = 2;

/**
 * One stroke of the machinery: how far it lifts the tone over the band's own
 * level, and its shape in seconds. TUNABLE.
 */
const STROKE = { LIFT: 1.8, RISE_S: 0.008, HOLD_S: 0.042, DECAY_S: 0.08 } as const;

/**
 * How far ahead of the caller the strokes are placed, seconds.
 *
 * `contactVoice.ts`'s `EVENT_HORIZON_S` and its whole argument, one bus over
 * (#2229). A stroke placed only when the tick happened to ask landed on the
 * tick: 2.2 Hz rendered at 1.67 and 3.4 at 2.5, on a live client at whatever
 * the network made of it, and the plant ran slower than the table says it does.
 */
const STROKE_HORIZON_S = 0.3;

/** SPEC — §4's "low harmonic". The plant's fundamental, Hz. */
export const TONE_HZ = 44;

/**
 * The plant tone's partials — §11's speaker profile, applied to the bed.
 *
 * The bed used to be a bare 44 Hz sine, and #663 is what that sounds like on a
 * phone. 44 Hz is below anything a phone speaker radiates: the driver answers
 * it with excursion instead of sound, and the excursion comes back as
 * intermodulation across the bands that *do* carry information. Measured, the
 * bed was 97% sub-60 Hz at the drive-hum band (tools/audio-meter) — so almost
 * the whole of the loudest continuous layer in the mix was energy the reporting
 * device could only turn into distortion.
 *
 * §11 already names the answer for the contact band and it is the same answer
 * here: "adding harmonics rather than relying on fundamentals no laptop can
 * reproduce". The fundamental stays at 44 Hz and stays *present* — the pitch of
 * the plant is a spec'd fact — but the level moves up the series, where a small
 * speaker is efficient and where the self bus's low cut (engine.ts
 * SELF_LOW_CUT_HZ) leaves it alone. The ear reconstructs 44 Hz from 88 and 132
 * without being sent it, which is how a phone reproduces bass at all.
 *
 * Index n is harmonic n+1. Amplitudes, not decibels, and summing to a peak of
 * 1.3 — the tone gain above scales them, and `disableNormalization` keeps them
 * meaning what they say rather than whatever peak the browser would rescale to.
 */
export const TONE_PARTIALS = [0.3, 0.55, 0.3, 0.15] as const;

/**
 * The plant tone's waveform, as a `PeriodicWave`.
 *
 * Built per context and cached: a wave is immutable and every bed in a context
 * wants the same one. Sine phase — the imaginary coefficients — because the
 * real ones would put the partials in cosine phase and stack their peaks at
 * t=0, which costs headroom for nothing audible.
 */
const TONE_WAVE_BY_CONTEXT = new WeakMap<AudioContext, PeriodicWave>();

function toneWave(context: AudioContext): PeriodicWave | null {
  const cached = TONE_WAVE_BY_CONTEXT.get(context);
  if (cached !== undefined) return cached;
  try {
    const real = new Float32Array(TONE_PARTIALS.length + 1);
    const imag = new Float32Array(TONE_PARTIALS.length + 1);
    for (let n = 0; n < TONE_PARTIALS.length; n++) imag[n + 1] = TONE_PARTIALS[n]!;
    const wave = context.createPeriodicWave(real, imag, { disableNormalization: true });
    TONE_WAVE_BY_CONTEXT.set(context, wave);
    return wave;
  } catch {
    // No createPeriodicWave: the oscillator keeps its sine, which is the old
    // behaviour rather than silence. Worse on a phone, and still a plant.
    return null;
  }
}

/** Loose plates, each with a note of its own: centre, Hz, and how sharply it rings. TUNABLE. */
const PLATES = [
  [643, 18],
  [931, 22],
  [1274, 20],
] as const;

/**
 * The hull settling — §4's "hull creak". TUNABLE.
 *
 * Steel giving a little at a time, so it is a stick and a slip many times a
 * second through the resonances of what it slips against. Two things it may not
 * do, and both are §4's: it may not **rise**, because a crush cue is owed the
 * rising gesture and this is not one, so every creak eases downward; and it may
 * not come more often the deeper the hull is, because then it would be that cue.
 */
const CREAK = {
  /** Slips a second at the start of a creak, and the range it is drawn from. */
  SLIP_HZ: 17,
  SLIP_SPAN_HZ: 7,
  LENGTH_S: 0.9,
  LENGTH_SPAN_S: 0.8,
  /** Seconds from one to the next: never soon, and never when expected. */
  GAP_S: 9,
  GAP_SPAN_S: 14,
  LEVEL: 0.5,
  /** The steel it speaks through: centre, Hz; how sharply; how loud. */
  STEEL: [
    [238, 14, 1],
    [391, 16, 0.8],
    [644, 18, 0.45],
    [1020, 18, 0.2],
  ],
} as const;

/**
 * The continuous own-noise bed.
 *
 * §4's table as layers: water along the hull, the drive's tone, the machinery's
 * stroke, and at full plant the cavitation and the rattle, over a hull that
 * creaks when none of them is running. It is deliberately *not* a per-unit
 * sound: §4 keys the bed to peak SIG across the whole force, because the
 * question it answers is "how loud am I", not "how loud is this hull".
 *
 * Everything is built once and moved by parameters, creaks included, so a tick
 * builds nothing (§12), and what a band does not use is not rendered while it
 * is in it (`layer.ts`).
 */
export class SelfBed {
  private readonly out: GainNode;
  /** The bed's own way of giving ground to a cue on its bus — see `giveWay`. */
  private readonly way: GainNode;
  private readonly filter: BiquadFilterNode;
  private readonly water: GainNode;
  private readonly tone: OscillatorNode;
  private readonly toneGain: GainNode;
  /** Each stroke's own envelope, and the layer it is heard through. */
  private readonly stroke: GainNode;
  private readonly strokes: Layer;
  private readonly cavitation: Layer;
  private readonly rattle: Layer;
  private readonly slip: OscillatorNode;
  /** The same pair, for the creaks. */
  private readonly creak: GainNode;
  private readonly creaks: Layer;
  private readonly sources: (OscillatorNode | AudioBufferSourceNode)[] = [];
  private mix: SelfMix | null = null;
  private nextStrokeAt = 0;
  private nextCreakAt = 0;
  private given = 1;
  private stopped = false;

  constructor(
    private readonly context: AudioContext,
    destination: AudioNode
  ) {
    this.out = this.gain(0);
    this.way = this.gain(1);
    this.out.connect(this.way).connect(destination);

    this.filter = this.biquad('lowpass', 220, BUTTERWORTH_DB);
    this.filter.connect(this.out);

    this.tone = context.createOscillator();
    this.tone.frequency.value = TONE_HZ;
    const wave = toneWave(context);
    if (wave === null) this.tone.type = 'sine';
    else this.tone.setPeriodicWave(wave);
    this.toneGain = this.gain(0);
    this.tone.connect(this.toneGain).connect(this.filter);
    this.tone.start();
    this.sources.push(this.tone);

    this.water = this.gain(0);
    this.water.connect(this.filter);
    this.cavitation = new Layer(context, this.out);
    this.rattle = new Layer(context, this.out);
    this.strokes = new Layer(context, this.out);
    this.stroke = this.gain(0);
    this.stroke.connect(this.strokes.level);
    this.creaks = new Layer(context, this.out);
    this.creak = this.gain(0);
    this.creak.connect(this.creaks.level);

    const noise = createNoiseSource(context);
    if (noise !== null) {
      noise.connect(this.water);
      noise.connect(this.biquad('bandpass', 420, 0.9)).connect(this.stroke);
      // Cavitation is hiss shredded: the bubbles come off in gusts.
      const torn = this.gain(0.7);
      this.wander(13, 0.5, torn.gain);
      noise
        .connect(this.biquad('bandpass', 2300, 0.7))
        .connect(torn)
        .connect(this.cavitation.level);
      for (const [hz, q] of PLATES) {
        // Each plate comes and goes on its own, which is what says "loose".
        const shaken = this.gain(0.5);
        this.wander(5, 0.7, shaken.gain);
        noise
          .connect(this.biquad('bandpass', hz, q))
          .connect(shaken)
          .connect(this.rattle.level);
      }
      startNoise(noise);
      this.sources.push(noise);
    }

    this.slip = context.createOscillator();
    this.slip.type = 'sawtooth';
    this.slip.frequency.value = CREAK.SLIP_HZ;
    for (const [hz, q, level] of CREAK.STEEL) {
      this.slip
        .connect(this.biquad('bandpass', hz, q))
        .connect(this.gain(level))
        .connect(this.creak);
    }
    this.slip.start();
    this.sources.push(this.slip);
  }

  private gain(value: number): GainNode {
    const node = this.context.createGain();
    node.gain.value = value;
    return node;
  }

  private biquad(type: BiquadFilterType, hz: number, q: number): BiquadFilterNode {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz;
    node.Q.value = q;
    return node;
  }

  private wander(hz: number, depth: number, param: AudioParam): void {
    const drift = createDrift(this.context, hz);
    if (drift === null) return;
    drift.connect(this.gain(depth)).connect(param);
    this.sources.push(drift);
  }

  /** Apply a mix. Cheap enough for every Echo tick. */
  update(mix: SelfMix, now: number): void {
    if (this.stopped) return;
    if (mix.label !== this.mix?.label) this.enter(mix, now);
    else if (mix.selfGain !== this.mix.selfGain) this.lean(mix, now);
    this.mix = mix;
    if (mix.rateHz > 0) this.placeStrokes(mix, now);
    if (mix.layers.creaks && now >= this.nextCreakAt) {
      this.settle(now);
      this.nextCreakAt = now + CREAK.GAP_S + CREAK.GAP_SPAN_S * turnOf(now, 3.77);
    }
  }

  /**
   * Cross into a band, over Silent Running's 600 ms: fast enough to feel like a
   * decision, slow enough to hear the world open up behind it.
   *
   * On the change and not on every tick, because the strokes are already on the
   * clock ahead of the caller and a write here would land on top of them.
   */
  private enter(mix: SelfMix, now: number): void {
    const { layers } = mix;
    const ramp = SILENT_MIX.RAMP_S / 3;
    this.toneGain.gain.cancelScheduledValues(now);
    this.stroke.gain.cancelScheduledValues(now);
    this.nextStrokeAt = now;
    this.lean(mix, now);
    this.water.gain.setTargetAtTime(layers.water, now, ramp);
    this.toneGain.gain.setTargetAtTime(layers.tone, now, ramp);
    this.stroke.gain.setTargetAtTime(0, now, ramp);
    this.strokes.aim(mix.rateHz > 0 ? 1 : 0, now, ramp);
    // A hull that has just gone quiet settles before it speaks, and one that has
    // just started up is not heard creaking over its own drive: a creak under way
    // fades with the layer it is in. It is not cancelled, because cancelling a
    // straight ramp puts a parameter back to where the ramp began, and a creak
    // that was dying away got up again.
    this.creaks.aim(layers.creaks ? 1 : 0, now, ramp);
    this.nextCreakAt = mix.layers.creaks ? now + CREAK.GAP_S : 0;
  }

  /** How loud and how open the plant is, and how much of its roar there is: what moves inside a band. */
  private lean(mix: SelfMix, now: number): void {
    const ramp = SILENT_MIX.RAMP_S / 3;
    this.out.gain.setTargetAtTime(mix.selfGain, now, ramp);
    this.filter.frequency.setTargetAtTime(mix.cutoffHz, now, ramp);
    this.cavitation.aim(mix.layers.cavitation, now, ramp);
    this.rattle.aim(mix.layers.rattle, now, ramp);
  }

  /** Every stroke owed between the caller's clock and the horizon. */
  private placeStrokes(mix: SelfMix, now: number): void {
    if (this.nextStrokeAt < now) this.nextStrokeAt = now;
    const { tone, stroke } = mix.layers;
    while (this.nextStrokeAt < now + STROKE_HORIZON_S) {
      const at = this.nextStrokeAt;
      // Both anchored to the band's own level, never to what the parameter
      // reads: a stroke that settled back onto the last one's tail would climb.
      this.toneGain.gain.setTargetAtTime(tone * STROKE.LIFT, at, STROKE.RISE_S);
      this.toneGain.gain.setTargetAtTime(tone, at + STROKE.HOLD_S, STROKE.DECAY_S);
      this.stroke.gain.setTargetAtTime(stroke, at, STROKE.RISE_S);
      this.stroke.gain.setTargetAtTime(0, at + STROKE.HOLD_S, STROKE.DECAY_S);
      this.nextStrokeAt = at + 1 / mix.rateHz;
    }
  }

  /** One creak: leaning on the steel, and the steel giving. */
  private settle(now: number): void {
    const length = CREAK.LENGTH_S + CREAK.LENGTH_SPAN_S * turnOf(now, 2.9);
    const slips = CREAK.SLIP_HZ + CREAK.SLIP_SPAN_HZ * turnOf(now, 5.3);
    const rate = this.slip.frequency;
    rate.setValueAtTime(slips * 1.25, now);
    rate.linearRampToValueAtTime(slips, now + length * 0.5);
    rate.linearRampToValueAtTime(slips * 0.62, now + length);
    const level = this.creak.gain;
    level.setValueAtTime(0, now);
    level.linearRampToValueAtTime(CREAK.LEVEL, now + length * 0.3);
    level.linearRampToValueAtTime(CREAK.LEVEL * 0.6, now + length * 0.65);
    level.linearRampToValueAtTime(0, now + length);
  }

  /**
   * Stand back while a cue on this bus sounds — §13's `self` cell, which had no
   * node to be true of (#2229).
   *
   * §13 leaves the self *bus* alone on purpose: the exposure strike and the ping
   * ride it, and ducking it would duck them. The bed is not the bus. It is the
   * one thing on it that is atmosphere, and at full plant it measured louder
   * than the strike it was sounding under, so a player who had been lit while
   * loud was told by nothing they could hear.
   */
  giveWay(gain: number, now: number): void {
    if (this.stopped || gain === this.given) return;
    // Out of the way at once; back over about a second.
    this.way.gain.setTargetAtTime(gain, now, gain < this.given ? 0.02 : 0.35);
    this.given = gain;
  }

  /** The plant run down to nothing, held ready: the next mix starts it again. */
  windDown(now: number, rampS: number): void {
    if (this.stopped) return;
    this.mix = null;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setTargetAtTime(0, now, rampS);
  }

  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setTargetAtTime(0, now, 0.15);
    for (const source of this.sources) {
      try {
        source.stop(now + 0.5);
      } catch {
        // Already stopped.
      }
    }
  }
}

/** A figure between 0 and 1 that this instant fixes and the next one does not repeat. */
function turnOf(now: number, rate: number): number {
  return (now * rate) % 1;
}

/**
 * The Lid, as a continuous texture — docs/audio-direction.md §4, "The Lid".
 *
 * A second bed on the self bus rather than a change to the first, because the
 * two are independent facts: a silent hull can be souring and a screaming one
 * can be in clean water. Folding sour into `SelfBed` would have made one of
 * those inaudible whenever the other was loud.
 *
 * Band-passed noise, high and thin, so it sits clear of the plant bed's low
 * band — which is also the band the doc reserves for a crush cue that does not
 * exist yet. Nothing here descends into it.
 */
export class SourBed {
  private readonly out: Layer;
  private readonly filter: BiquadFilterNode;
  private readonly noise: AudioBufferSourceNode | null;
  private readonly pulse: GainNode;
  private nextPulseAt = 0;
  private stopped = false;

  constructor(context: AudioContext, destination: AudioNode) {
    this.out = new Layer(context, destination);

    this.filter = context.createBiquadFilter();
    this.filter.type = 'bandpass';
    this.filter.Q.value = 2.4;
    this.filter.frequency.value = SOUR_MIX.CENTRE_HZ;

    this.pulse = context.createGain();
    this.pulse.gain.value = 1;

    this.noise = createNoiseSource(context);
    if (this.noise !== null) {
      this.noise.connect(this.filter).connect(this.pulse).connect(this.out.level);
      startNoise(this.noise);
    }
  }

  update(mix: SourMix, now: number): void {
    if (this.stopped) return;
    // Ramped, never set: §4 makes the souring texture *state*, and a level
    // that stepped on the 5 Hz Echo tick would have an onset — which is the
    // one thing the doc says this sound must not have.
    this.out.aim(mix.gain, now, SOUR_MIX.RAMP_S / 3);
    if (!this.out.rendered) return;

    if (mix.rateHz <= 0) {
      // Leaving the bleed leaves the pulse open rather than mid-dip, so the
      // texture fades out at full width instead of stuttering as it goes.
      this.pulse.gain.cancelScheduledValues(now);
      this.pulse.gain.setTargetAtTime(1, now, 0.2);
      this.nextPulseAt = 0;
      return;
    }
    // Ahead of the tick, as the strokes above are: §4 pins this rate at 0.6 Hz,
    // and waiting for a tick to notice rendered it at 0.56.
    if (this.nextPulseAt < now) this.nextPulseAt = now;
    while (this.nextPulseAt < now + STROKE_HORIZON_S) {
      const at = this.nextPulseAt;
      // A soft attack, deliberately: the bleed is being paid, not landing.
      // 40 ms in is far too slow to read as a transient and still slow enough
      // to feel like a pulse rather than a tremolo.
      this.pulse.gain.setTargetAtTime(1, at, 0.013);
      this.pulse.gain.setTargetAtTime(0.45, at + 0.04, 0.18);
      this.nextPulseAt = at + 1 / mix.rateHz;
    }
  }

  stop(now: number): void {
    if (this.stopped) return;
    this.stopped = true;
    this.out.aim(0, now, 0.15);
    try {
      this.noise?.stop(now + 0.5);
    } catch {
      // Already stopped.
    }
  }
}

/** One struck tone: where it starts, where it goes, how hard and for how long. */
interface Tone {
  type?: OscillatorType;
  hz: number;
  /** Where the pitch bends to, and over how long; absent is a tone that holds. */
  toHz?: number;
  bendS?: number;
  peak: number;
  attackS: number;
  /** Time constant of the decay, seconds: a fall to a third in this long. */
  decayS: number;
}

/** One burst of noise through a filter, on `Tone`'s terms. */
export interface Burst extends Omit<Tone, 'type'> {
  type: 'bandpass' | 'lowpass';
  toHz: number;
  bendS: number;
  /** A ratio for a bandpass and decibels for a lowpass (`noise.ts`, BUTTERWORTH_DB). */
  q: number;
}

/** Time constants to sound for after the attack: -52 dB, which is gone. */
const DECAYS_HEARD = 6;

/**
 * The envelope every one-shot here has: up in a straight line, down on a curve.
 *
 * A time constant and not a ramp to 0.0001. An exponential ramp to nearly zero
 * falls 80 dB in the time it is given, so it is 20 dB gone a quarter of the way
 * through, and a strike written as 0.4 s was heard as 0.1 (#2229). A constant says
 * how long a thing rings, which is what §5 describes.
 */
function shape(param: AudioParam, at: number, tone: Pick<Tone, 'peak' | 'attackS' | 'decayS'>) {
  param.setValueAtTime(0, at);
  param.linearRampToValueAtTime(tone.peak, at + tone.attackS);
  param.setTargetAtTime(0, at + tone.attackS, tone.decayS);
}

function endOf(at: number, tone: Pick<Tone, 'attackS' | 'decayS'>): number {
  return at + tone.attackS + tone.decayS * DECAYS_HEARD;
}

function strikeTone(context: AudioContext, destination: AudioNode, at: number, tone: Tone): void {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = tone.type ?? 'sine';
  osc.frequency.setValueAtTime(tone.hz, at);
  if (tone.toHz !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(tone.toHz, at + (tone.bendS ?? endOf(0, tone)));
  }
  shape(gain.gain, at, tone);
  osc.connect(gain).connect(destination);
  osc.start(at);
  osc.stop(endOf(at, tone));
}

export function strikeNoise(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  burst: Burst
): void {
  const noise = createNoiseSource(context);
  if (noise === null) return;
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  filter.type = burst.type;
  filter.Q.value = burst.q;
  filter.frequency.setValueAtTime(burst.hz, at);
  filter.frequency.exponentialRampToValueAtTime(burst.toHz, at + burst.bendS);
  shape(gain.gain, at, burst);
  noise.connect(filter).connect(gain).connect(destination);
  startNoise(noise, at);
  noise.stop(endOf(at, burst));
}

export function panned(
  context: AudioContext,
  destination: AudioNode,
  pan: number
): StereoPannerNode {
  const panner = context.createStereoPanner();
  panner.pan.value = Math.max(-1, Math.min(1, pan));
  panner.connect(destination);
  return panner;
}

/**
 * The bite — the moment sour grace runs out (§4, "The Lid").
 *
 * The only transient the Lid gets while the hull lives, and it **descends**,
 * because the answer to it is to dive. The doc reserves the opposite gesture for
 * a crush cue: if the bottom of the column is ever voiced it must rise, and a
 * player who cannot resolve a cue into a direction has been spent rather than told.
 *
 * Thin and high where the under-fire knock is low and dull, and the quietest of
 * the alarms (§5's order): losing grace on a clock you started is not being lit.
 */
export function playSourBite(context: AudioContext, destination: AudioNode, at: number): void {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(SOUR_MIX.CENTRE_HZ, at);
  osc.frequency.exponentialRampToValueAtTime(420, at + SOUR_BITE_S);

  // Band-passed with the bed, so the bite audibly comes out of the texture
  // that has been tightening for twenty seconds rather than arriving over it.
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.6;
  filter.frequency.setValueAtTime(SOUR_MIX.CENTRE_HZ, at);
  filter.frequency.exponentialRampToValueAtTime(500, at + SOUR_BITE_S);

  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.3, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + SOUR_BITE_S);

  osc.connect(filter).connect(gain).connect(destination);
  osc.start(at);
  osc.stop(at + SOUR_BITE_S + 0.05);
}

/**
 * Transmit — "a commitment sound: it must feel like slamming a door" (§5).
 *
 * So the door comes first: a shut, heavy thud and the air it moves, and then the
 * sweep going out from it. It was the sweep alone, which is a departure with
 * nothing behind it.
 *
 * A descending sweep rather than a rising one. Rising reads as a question;
 * this is an announcement, and the player has just told everything within
 * 2,400 m exactly where they are.
 */
export function playPingTransmit(context: AudioContext, destination: AudioNode, at: number): void {
  strikeTone(context, destination, at, {
    hz: 150,
    toHz: 62,
    bendS: 0.14,
    peak: 0.5,
    attackS: 0.004,
    decayS: 0.1,
  });
  strikeNoise(context, destination, at, {
    type: 'lowpass',
    hz: 2600,
    toHz: 300,
    bendS: 0.2,
    q: BUTTERWORTH_DB,
    peak: 0.42,
    attackS: 0.002,
    decayS: 0.045,
  });

  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(1400, at);
  osc.frequency.exponentialRampToValueAtTime(180, at + PING_TRANSMIT_S);

  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 3;
  filter.frequency.setValueAtTime(1400, at);
  filter.frequency.exponentialRampToValueAtTime(200, at + PING_TRANSMIT_S);

  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.29, at + 0.03);
  gain.gain.setTargetAtTime(0, at + 0.25, 0.3);

  osc.connect(filter).connect(gain).connect(destination);
  osc.start(at);
  osc.stop(at + PING_TRANSMIT_S + 0.05);
}

/**
 * A picket's set going round — docs/systems-echo.md §5's cadence ping, on the
 * hull that carries it. TUNABLE.
 *
 * The top of the same sweep, short and well under it, with no door: this is
 * equipment working and not a decision being made.
 */
export function playRoutinePing(context: AudioContext, destination: AudioNode, at: number): void {
  strikeTone(context, destination, at, {
    hz: 1400,
    toHz: 900,
    bendS: 0.3,
    peak: 0.07,
    attackS: 0.02,
    decayS: 0.08,
  });
}

/**
 * A return's pitch, Hz.
 *
 * It was 880, which is the root the Fields ring at (§9, "Tuned water"), so in
 * crystal country a ping's returns were the water's own note played louder. This is
 * nobody's: a tone over that root, and a semitone from either of the score's two
 * lowest partials.
 */
export const PING_RETURN_HZ = 988;

/**
 * One return, scheduled by range.
 *
 * §5: "echoes arriving over the following 3 s, ordered by range so near
 * contacts return first. The player literally hears the sweep resolve the
 * map." `near` is 1 at the hull that pinged and 0 at the edge of what it
 * reveals: a near return is louder and harder, and a far one arrives soft.
 *
 * Returns the panner it stands in, so it can be moved until it lands.
 */
export function playPingReturn(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  pan: number,
  near: number
): StereoPannerNode {
  const out = panned(context, destination, pan);
  strikeTone(context, out, at, {
    hz: PING_RETURN_HZ,
    peak: 0.08 + 0.12 * near,
    attackS: 0.006 + 0.012 * (1 - near),
    decayS: 0.12,
  });
  strikeTone(context, out, at, {
    hz: PING_RETURN_HZ * 2,
    peak: 0.04 * near,
    attackS: 0.004,
    decayS: 0.05,
  });
  return out;
}

/**
 * What a hull rings at when a pulse hits it: Hz, how hard, and for how long.
 * TUNABLE. A plate's modes are not a harmonic series, which is what makes this
 * steel and not a chord, and none of them is a note the score or the crystal owns.
 */
const HULL_MODES = [
  [418, 0.33, 0.8],
  [662, 0.3, 0.65],
  [1013, 0.33, 0.44],
  [1487, 0.29, 0.32],
  [2231, 0.2, 0.21],
] as const;

/**
 * Exposure — the loudest event in the game (§5, §12).
 *
 * "A hard, close, panned strike, followed by a two-second tail. There is no
 * visual equivalent that arrives sooner. **If you have been lit, you know.**"
 *
 * Somebody's pulse striking your plating: the crack of it, the hull ringing at
 * its own modes, and two seconds of that dying away. It used to be the quietest
 * alarm in the game: 10 dB under a broken silence and 7 under your own ping
 * (#2229).
 *
 * Panned, because the server sent a bearing and this is the one cue entitled
 * to use it: the strike came *from* somewhere and the player felt it.
 */
export function playExposure(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  pan: number,
  level = 1
): void {
  const out = panned(context, destination, pan);
  strikeNoise(context, out, at, {
    type: 'bandpass',
    hz: 2300,
    toHz: 600,
    bendS: 0.5,
    q: 0.7,
    peak: 2.1 * level,
    attackS: 0.003,
    decayS: 0.17,
  });
  for (const [hz, peak, decayS] of HULL_MODES) {
    strikeTone(context, out, at, { hz, peak: peak * level, attackS: 0.003, decayS });
  }
  strikeTone(context, out, at, {
    type: 'triangle',
    hz: 310,
    toHz: 120,
    bendS: EXPOSURE_TAIL_S,
    peak: 0.42 * level,
    attackS: 0.02,
    decayS: EXPOSURE_TAIL_S / 3.3,
  });
}

/**
 * Breaking silence to fire.
 *
 * A hard transient and not a volume change, because that is what it is: the
 * +40 SIG spike announces an ambush to the whole map, and the mix should make
 * the player wince rather than merely notice a meter move.
 */
export function playBreakSilence(context: AudioContext, destination: AudioNode, at: number): void {
  strikeNoise(context, destination, at, {
    type: 'lowpass',
    hz: 1500,
    toHz: 200,
    bendS: 0.35,
    q: BUTTERWORTH_DB,
    peak: 0.45,
    attackS: 0.002,
    decayS: 0.07,
  });
  // The square is what makes it a machine starting and not a drum; its top is
  // what made it louder than being lit.
  const dull = context.createBiquadFilter();
  dull.type = 'lowpass';
  dull.Q.value = BUTTERWORTH_DB;
  dull.frequency.setValueAtTime(1800, at);
  dull.frequency.exponentialRampToValueAtTime(260, at + 0.5);
  dull.connect(destination);
  strikeTone(context, dull, at, {
    type: 'square',
    hz: 240,
    toHz: 70,
    bendS: BREAK_SILENCE_S,
    peak: 0.4,
    attackS: 0.004,
    decayS: BREAK_SILENCE_S / 5,
  });
}

/**
 * A blow landing on your own plating — the audible half of docs/ui-ux.md §5's
 * under-fire alert, once per engagement (the mixer holds the window).
 *
 * Dull and close where the exposure strike is bright and directional: this is
 * the hull carrying the hit to you, not the water carrying a ping. Unpanned
 * for the same reason the break-silence transient is — it is *your* hull, and
 * the scope pulse says which one. Under the exposure strike, and over the
 * plant: a hit has to be heard by the player least able to hear it.
 */
export function playUnderFire(context: AudioContext, destination: AudioNode, at: number): void {
  // The knock.
  strikeTone(context, destination, at, {
    hz: 190,
    toHz: 58,
    bendS: 0.18,
    peak: 0.6,
    attackS: 0.004,
    decayS: 0.11,
  });
  strikeNoise(context, destination, at, {
    type: 'lowpass',
    hz: 900,
    toHz: 220,
    bendS: 0.3,
    q: BUTTERWORTH_DB,
    peak: 0.4,
    attackS: 0.004,
    decayS: 0.08,
  });
  // The rattle: plates further along the hull taking it up one after another.
  for (const [hz, peak, lagS] of [
    [347, 0.13, 0.03],
    [559, 0.1, 0.065],
    [871, 0.06, 0.1],
  ] as const) {
    strikeTone(context, destination, at + lagS, { hz, peak, attackS: 0.003, decayS: 0.11 });
  }
}

/**
 * How a hull comes apart: when each part of it goes, how hard, and which of the
 * frames below it goes through. TUNABLE.
 *
 * Three rules, and all of them are §4's. The parts are out of order, and end on the
 * frame they began on, so the whole neither falls, which is the Lid's *dive*, nor
 * climbs, which is owed to the crush cue's *rise*: nothing is left to do about a
 * hull that is gone, and a cue that pointed anywhere would be an order nobody can
 * carry out. They are no beat, which is the Consortium's (§8). And each has rung out
 * in a fifth of a second, so nothing here is a tone.
 */
const BREAKING = [
  [0, 0.9, 1],
  [0.17, 0.62, 3],
  [0.36, 0.76, 0],
  [0.47, 0.42, 2],
  [0.76, 0.5, 0],
  [0.97, 0.46, 3],
  [1.13, 0.42, 1],
] as const;

/**
 * The frames, Hz, and what the plate on any of them rings at: over it by how much, and
 * how sharply. The higher, the sooner it is over, as in any plate. TUNABLE.
 */
const FRAMES = [231, 338, 517, 749] as const;
const MODES = [
  [1, 38],
  [1.58, 32],
  [2.45, 22],
  [3.31, 20],
] as const;

/** How long the rest of the mix stands back for it, seconds. */
export const LOSS_S = 1.5;

/**
 * One part going: steel folds a crease at a time, most of them small and closer together
 * as it gives, and lets go on the last. Seconds from the first of them, and how hard.
 *
 * Never the same twice, in one loss or from one to the next. Struck once each, seven
 * parts were seven drums, and folded all the same way they were one drum seven times.
 */
function creases(chance: () => number): [number, number][] {
  const small = Array.from({ length: 5 + Math.floor(5 * chance()) }, () => 0.15 + chance() ** 2);
  // They come to the same however many they are, so no part is louder for its creases.
  const even = Math.sqrt(0.9 / small.reduce((sum, hard) => sum + hard ** 2, 0));
  const lasts = 0.06 + 0.07 * chance();
  let at = 0;
  return [...small.map((hard) => hard * even), 1].map((hard, i) => {
    const crease: [number, number] = [at, hard];
    at += (lasts / small.length) * (0.3 + 1.4 * chance()) * (1.5 - i / small.length);
    return crease;
  });
}

/**
 * One of your hulls or buildings is gone — docs/audio-direction.md §4, "A loss".
 *
 * A hull breaking up, heard through the water: bulkheads folding one after another,
 * each through steel that rings for a moment after, and the air going out of it. The
 * blow is one knock and is over; this is several, and goes on.
 *
 * What rings the steel is half of it a push and half the noise of the plate tearing. On
 * the noise alone there are no creases to be heard in it, only a wash, and that is
 * static; on the push alone it is seven clean knocks, and that is a drum.
 *
 * Unpanned, for the blow's reason: the log and the scope say which, and where.
 */
export function playLoss(context: AudioContext, destination: AudioNode, at: number): void {
  const biquad = (type: BiquadFilterType, hz: number, q: number): BiquadFilterNode => {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    return filter;
  };
  const level = (value: number): GainNode => {
    const gain = context.createGain();
    gain.gain.value = value;
    return gain;
  };
  // No two alike, or the tenth of a match is a recording.
  const chance = lcg(Math.round(at * 1000));
  const turn = 0.94 + 0.12 * chance();
  const ends = at + LOSS_S + 0.3;
  const push = context.createConstantSource();
  push.offset.value = 1.5;
  push.start(at);
  push.stop(ends);
  const tearing = level(0.55 * noiseLift(context));
  const noise = createNoiseSource(context);
  if (noise !== null) {
    startNoise(noise, at);
    noise.stop(ends);
    noise.connect(tearing);
  }
  // Water takes the top off whatever comes through this much of it, and a push has all
  // of the bottom in it, where the contacts are heard (§10).
  const water = biquad('lowpass', 2400, BUTTERWORTH_DB);
  water.connect(biquad('highpass', 215, BUTTERWORTH_DB)).connect(destination);
  // The fold itself, under the ringing: plate, and no one frame's.
  const fold = biquad('bandpass', 700 * turn, 0.5);
  fold.connect(water);
  const ringing = level(12);
  ringing.connect(water);
  const frames = FRAMES.map((hz) => {
    const gives = level(0);
    push.connect(gives);
    tearing.connect(gives);
    gives.connect(fold);
    for (const [over, sharp] of MODES) {
      gives.connect(biquad('bandpass', hz * over * turn, sharp)).connect(ringing);
    }
    return gives.gain;
  });
  for (const [lagS, weight, through] of BREAKING) {
    const from = at + lagS * (0.92 + 0.16 * chance());
    const folds = creases(chance);
    for (const [i, [creaseS, hard]] of folds.entries()) {
      const rings = i === folds.length - 1 ? 0.02 + 0.04 * chance() : 0.004 + 0.006 * chance();
      frames[through]!.setTargetAtTime(weight * hard, from + creaseS, 0.0003);
      frames[through]!.setTargetAtTime(0, from + creaseS + 0.002, rings);
    }
  }
  // The air. It holds its place too: bubbles thin out and do not slide.
  strikeNoise(context, water, at + 0.15, {
    type: 'bandpass',
    hz: 520 * turn,
    toHz: 520 * turn,
    bendS: 0.1,
    q: 0.7,
    peak: 0.45 * noiseLift(context),
    attackS: 0.3,
    decayS: 0.26,
  });
}

/**
 * Own guns — the recoil, felt through the hull (§5, "Your guns").
 *
 * Low, round and short, with a crack at the front of it: a gun is noise you are
 * making (§1's third law), not news, so it takes no rung and moves nothing out of
 * its way. `guns` is how many went off together: a battery is louder than a gun,
 * and no louder than two and a half of them.
 */
export function playOwnGuns(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  guns: number
): void {
  const weight = Math.min(1.6, Math.sqrt(guns));
  // No two alike, or a battery is a machine and the beat is the Consortium's.
  const turn = 0.9 + 0.2 * turnOf(at, 7.13);
  strikeTone(context, destination, at, {
    hz: 128 * turn,
    toHz: 56,
    bendS: 0.12,
    peak: 0.42 * weight,
    attackS: 0.006,
    decayS: 0.085,
  });
  // Open at the top for as long as a crack takes, which is what says it is a gun. A
  // contact's thump is low, round and short as well, and stands in the middle too until
  // the contact has a bearing (#2229).
  strikeNoise(context, destination, at, {
    type: 'lowpass',
    hz: 6000 * turn,
    toHz: 190,
    bendS: 0.12,
    q: BUTTERWORTH_DB,
    peak: 0.42 * weight,
    attackS: 0.006,
    decayS: 0.09,
  });
}

/**
 * A notice in the interface's own voice — the idle-harvester chore
 * (docs/ui-ux.md §5). Two soft descending taps, short and quiet: a chore is
 * spoken once and never dramatised, and it is the first sound the ui bus has
 * ever carried, so it sets that bus's register — confirmations, never events.
 */
export function playNotice(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  lift = 1
): void {
  for (const [offset, freq] of [
    [0, 620],
    [0.11, 430],
  ] as const) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at + offset);
    gain.gain.setValueAtTime(0, at + offset);
    gain.gain.linearRampToValueAtTime(0.16 * lift, at + offset + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + offset + 0.09);
    osc.connect(gain).connect(destination);
    osc.start(at + offset);
    osc.stop(at + offset + 0.12);
  }
}
