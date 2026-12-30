/**
 * The bells of a convocation, as sound — docs/audio-direction.md §4, "The bells of a
 * convocation" (#2464).
 *
 * One bell, wherever it hangs: every row's is the same one, so what tells one ring from
 * another is how many strokes there are and whether they come together. They do not climb
 * or fall from row to row either, since a fall is the Lid's *dive* and a rise is owed to
 * *rise* (§4).
 */

import { BellCall, type BellsRung } from '@echoes/shared';
import { BUTTERWORTH_DB } from './noise.ts';
import { panned, strikeNoise } from './selfVoice.ts';

/** One bell as the ear has it. */
export interface BellHeard {
  /** Where across the picture it is, −1 to 1. */
  pan: number;
  /** 1 at the ear and 0 at `BELL_FAR_M` and past it. */
  near: number;
}

/** What rang on one snapshot, the bells in the walk's order. */
export interface BellsHeard {
  call: BellCall;
  bells: BellHeard[];
}

/** How far from the ear one is as dull and as quiet as it gets, metres. TUNABLE. */
export const BELL_FAR_M = 3000;
/** What of its level is left there. It is the player's own, and told wherever it hangs. TUNABLE. */
const FAR_LEVEL = 0.8;
/** Seconds the rest of the mix stands back for a stroke: the stroke, and not what rings on. */
export const BELL_S = 0.9;

/**
 * SPEC — §4: how far apart the strokes of a walk that has come back are, seconds. Never
 * nearer than can be counted, and never the same twice, since a beat is the Consortium's (§8).
 */
export const TOLL_S = { GAP: 0.5, STRAY: 0.25 } as const;

/** How far apart the bells of the act are, seconds: struck by hand, and heard as one. TUNABLE. */
const TOGETHER_S = 0.012;
/** How far each of those stands off the one before, cents, so that seven do not cancel. TUNABLE. */
const APART_CENTS = 5;
/** How much more of it there is than of one bell, whatever the number. TUNABLE. */
const TOGETHER_LEVEL = 1.2;

/** The note it is struck on, Hz. Clear of the tuned water's (§9) and the Order's (§13). TUNABLE. */
export const BELL_HZ = 350;

/**
 * A bell's partials, in tenths of the note it is struck on, and each one's share: what
 * hums on under it, and what goes with the stroke. The minor third is what says *bell*.
 * TUNABLE.
 */
const HUM = { partials: { 5: 0.25, 10: 0.7 }, peak: 0.36, decayS: 0.75 } as const;
const STROKE = {
  partials: { 12: 0.55, 15: 0.3, 20: 0.65, 27: 0.3, 30: 0.2 },
  peak: 0.38,
  decayS: 0.24,
} as const;
const ATTACK_S = 0.004;

/** One stroke: when, how hard, and how far off the note. */
export interface Stroke {
  lagS: number;
  level: number;
  cents: number;
}

/**
 * The strokes of `call`, one for each of `count` bells.
 *
 * The act's come together, and together are over one bell and not seven times it. The
 * rest come one at a time, so that they can be counted.
 */
export function strokesFor(call: BellCall, count: number, stray: () => number): Stroke[] {
  if (call === BellCall.Every) {
    return Array.from({ length: count }, (_, i) => ({
      lagS: i * TOGETHER_S,
      level: count > 1 ? TOGETHER_LEVEL / Math.sqrt(count) : 1,
      cents: (i - (count - 1) / 2) * APART_CENTS,
    }));
  }
  let lagS = 0;
  return Array.from({ length: count }, (_, i) => {
    if (i > 0) lagS += TOLL_S.GAP + stray() * TOLL_S.STRAY;
    return { lagS, level: 1, cents: 0 };
  });
}

/** What rang, from where the ear is. */
export function bellsHeard(
  rung: BellsRung,
  fromEar: (at: BellsRung['rows'][number]) => { rangeM: number; pan: number }
): BellsHeard {
  return {
    call: rung.call,
    bells: rung.rows.map((row) => {
      const { rangeM, pan } = fromEar(row);
      return { pan, near: Math.max(0, 1 - rangeM / BELL_FAR_M) };
    }),
  };
}

/** The two halves as waves, built once a context: a wave is immutable and every bell is one bell. */
const WAVES = new WeakMap<AudioContext, (PeriodicWave | null)[]>();

function wavesFor(context: AudioContext): (PeriodicWave | null)[] {
  let waves = WAVES.get(context);
  if (waves === undefined) {
    waves = [HUM, STROKE].map(({ partials }) => {
      const imag = new Float32Array(31);
      for (const [n, share] of Object.entries(partials)) imag[Number(n)] = share;
      try {
        return context.createPeriodicWave(new Float32Array(imag.length), imag, {
          disableNormalization: true,
        });
      } catch {
        // A plain tone on the note then: a poorer bell, and still a stroke to count.
        return null;
      }
    });
    WAVES.set(context, waves);
  }
  return waves;
}

export function playBell(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  { pan, near }: BellHeard,
  { level, cents }: Pick<Stroke, 'level' | 'cents'>
): void {
  // The rows between take the top of it, as they do a voice's: the stroke first, the hum last.
  const far = context.createBiquadFilter();
  far.type = 'lowpass';
  far.frequency.value = 800 + 4200 * near ** 1.5;
  far.Q.value = BUTTERWORTH_DB;
  far.connect(panned(context, destination, pan));

  const struck = level * (FAR_LEVEL + (1 - FAR_LEVEL) * near);
  const waves = wavesFor(context);
  for (const [i, { peak, decayS }] of [HUM, STROKE].entries()) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    const wave = waves[i]!;
    osc.frequency.value = wave === null ? BELL_HZ : BELL_HZ / 10;
    if (wave !== null) osc.setPeriodicWave(wave);
    osc.detune.value = cents;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak * struck, at + ATTACK_S);
    gain.gain.setTargetAtTime(0, at + ATTACK_S, decayS);
    osc.connect(gain).connect(far);
    osc.start(at);
    osc.stop(at + ATTACK_S + 6 * decayS);
  }
  // What it is struck with.
  strikeNoise(context, far, at, {
    type: 'bandpass',
    hz: 1500,
    toHz: 1500,
    bendS: 0.1,
    q: 0.8,
    peak: 0.8 * struck,
    attackS: 0.001,
    decayS: 0.012,
  });
}
