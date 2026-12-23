/**
 * One cold partial, and the space it hangs in — docs/audio-direction.md §10.
 *
 * The score and the port are both made of these. A partial used to be a bare
 * sine under an envelope, which is a test tone with manners: nothing in it
 * moves, it comes from exactly the middle of the head, and it stops where it
 * stops. Three things are added, and each is a copy of the partial or a
 * parameter of it, so none of them can put a sound where §10 keeps music out.
 *
 * - **Its octave and its double octave**, faintly. Never the twelfth: a D's is
 *   3,524 Hz, which is the Fields' own A two octaves up, and §10 holds the score
 *   60 cents clear of that.
 * - **A tail, written out.** Two later, longer, quieter copies, one to each
 *   side. For a tone this slow that is what a reverb would have produced, less
 *   the part where a reverb of random noise gives every pitch a different level
 *   and every launch a different one again: §10 wants the same music each time.
 * - **Unsteadiness.** Each copy's pitch wanders a few cents on a walk of its
 *   own, so the three lean against each other and the sound is never quite
 *   still, as glass is not.
 *
 * Width and not position: the copies are a pair, one either side, so a partial
 * is wide and is not *over there*. A pan would be a bearing (§3).
 */

import { perBlock } from './layer.ts';
import { createDrift } from './noise.ts';

/** Amplitude of each harmonic, from the fundamental up. TUNABLE; the third is 0 for good. */
export const GLASS_HARMONICS = [1, 0.14, 0, 0.04] as const;

/** The tail's copies. TUNABLE. */
export const GLASS_TAIL = [
  { lagS: 0.35, gain: 0.5, cents: 2.5, pan: -0.85, stretch: 1.5, turnHz: 1.1 },
  { lagS: 0.8, gain: 0.36, cents: -3.5, pan: 0.85, stretch: 1.9, turnHz: 0.8 },
] as const;

/** How far a copy's pitch wanders, cents. Inside the clearance §10 keeps from the crystal. */
const WANDER_CENTS = 4;

/** Slow in, slower out, no sustain: a partial that held would be a note, and a note a melody. */
const ATTACK_SHARE = 0.35;

const WAVE_BY_CONTEXT = new WeakMap<AudioContext, PeriodicWave>();

function glassWave(context: AudioContext): PeriodicWave {
  const cached = WAVE_BY_CONTEXT.get(context);
  if (cached !== undefined) return cached;
  const imag = new Float32Array(GLASS_HARMONICS.length + 1);
  for (let n = 0; n < GLASS_HARMONICS.length; n++) imag[n + 1] = GLASS_HARMONICS[n]!;
  const wave = context.createPeriodicWave(new Float32Array(imag.length), imag, {
    disableNormalization: true,
  });
  WAVE_BY_CONTEXT.set(context, wave);
  return wave;
}

/** One partial to sound: `hz` at `peak`, from `at`, for `seconds` before its tail. */
export interface GlassPartial {
  hz: number;
  peak: number;
  at: number;
  seconds: number;
}

export class Glass {
  private readonly walks: (AudioBufferSourceNode | null)[];
  private readonly wander: (GainNode | null)[];
  /** Oscillators still sounding, so a stop can end them. They leave as they finish. */
  private readonly sounding = new Set<OscillatorNode>();
  /** Partials asked for whose time is not near yet. */
  private owed: { out: AudioNode; partial: GlassPartial }[] = [];
  /** The pair of sides standing in front of each place a partial has been sent. */
  private readonly sides = new Map<AudioNode, StereoPannerNode[]>();

  constructor(private readonly context: AudioContext) {
    this.walks = GLASS_TAIL.map((copy) => createDrift(context, copy.turnHz));
    this.wander = this.walks.map((walk) => {
      if (walk === null) return null;
      const depth = context.createGain();
      depth.gain.value = WANDER_CENTS;
      walk.connect(depth);
      return depth;
    });
  }

  /** Oscillators built and not yet ended. */
  get size(): number {
    return this.sounding.size;
  }

  /** Ask for one partial into `out`. `pump` builds it when its time is near. */
  play(out: AudioNode, partial: GlassPartial): void {
    this.owed.push({ out, partial });
  }

  /**
   * Build every partial due between `now` and `until`.
   *
   * Not on being asked for: a phrase is forty-eight seconds and arrives whole,
   * and an oscillator is rendered from the moment it is built, so laying a
   * phrase down in one go kept a hundred and twenty-five of them running to
   * have thirteen heard (#2229). One whose moment has already gone, because a
   * throttled timer woke late, is let go: starting it now would start it in the
   * middle of its rise.
   *
   * Throws where the context has closed under the caller, which is the caller's
   * to stop at: every later partial would too.
   */
  pump(now: number, until: number): void {
    const due = this.owed.filter(({ partial }) => partial.at < until);
    this.owed = this.owed.filter(({ partial }) => partial.at >= until);
    for (const { out, partial } of due) if (partial.at >= now) this.build(out, partial);
  }

  private build(out: AudioNode, partial: GlassPartial): void {
    this.sound(out, partial, 0, null);
    const sides = this.sidesOf(out);
    GLASS_TAIL.forEach((copy, i) => {
      this.sound(
        sides[i]!,
        {
          hz: partial.hz,
          peak: partial.peak * copy.gain,
          at: partial.at + copy.lagS,
          seconds: partial.seconds * copy.stretch,
        },
        copy.cents,
        this.wander[i] ?? null
      );
    });
  }

  private sidesOf(out: AudioNode): StereoPannerNode[] {
    const built = this.sides.get(out);
    if (built !== undefined) return built;
    const sides = GLASS_TAIL.map((copy) => {
      const side = this.context.createStereoPanner();
      side.pan.value = copy.pan;
      side.connect(out);
      return side;
    });
    this.sides.set(out, sides);
    return sides;
  }

  private sound(
    out: AudioNode,
    { hz, peak, at, seconds }: GlassPartial,
    cents: number,
    wander: GainNode | null
  ): void {
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.setPeriodicWave(glassWave(this.context));
    osc.frequency.value = hz;
    osc.detune.value = cents;
    wander?.connect(perBlock(osc.detune));
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + seconds * ATTACK_SHARE);
    gain.gain.linearRampToValueAtTime(0, at + seconds);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + seconds + 0.05);
    this.sounding.add(osc);
    osc.addEventListener('ended', () => {
      this.sounding.delete(osc);
      try {
        // The wander feeds every copy there has ever been until it is told.
        wander?.disconnect(osc.detune);
        gain.disconnect();
        osc.disconnect();
      } catch {
        // Already gone with the context.
      }
    });
  }

  /** End everything at `at`, heard or still queued. */
  stop(at: number): void {
    this.owed = [];
    try {
      for (const osc of this.sounding) osc.stop(at);
      for (const walk of this.walks) walk?.stop(at);
    } catch {
      // A context already closing refuses these.
    }
    this.sounding.clear();
  }
}
