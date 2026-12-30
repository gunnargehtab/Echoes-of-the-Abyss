/**
 * The player's own mine or depth charge going off, as sound — docs/audio-direction.md §4,
 * "Your own charge going off" (#2512).
 *
 * A crack, and then the gas: the water it threw back falls in on it and is thrown back
 * again, twice, each a softer thud than the one before, and what is left goes up in
 * bubbles. The two thuds fall when the gas in the picture falls in (blastTime.ts reads
 * the same swells), so at High the ear and the eye have one blast.
 *
 * It is told wherever it goes off: on its side of the picture, and duller the farther.
 */

import { HIGH_GRAPHICS } from '@echoes/shared';
import { BUTTERWORTH_DB } from './noise.ts';
import { panned, strikeNoise, type Burst } from './selfVoice.ts';

/** One blast as the ear has it. */
export interface BangHeard {
  /** Where across the picture it is, −1 to 1. */
  pan: number;
  /** 1 at the ear and 0 at `BANG_FAR_M` and past it. */
  near: number;
}

/** How far from the ear one is as dull and as quiet as it gets, metres. TUNABLE. */
export const BANG_FAR_M = 2400;
/**
 * What of its level is left there. TUNABLE: the water takes 3 dB more by then, and §4 has
 * the two together leave over half, since it is the player's own.
 */
const FAR_LEVEL = 0.8;
/** Seconds the rest of the mix stands back for one: to the end of the second thud. */
export const BANG_S = 1.1;
/** SPEC — §4: another is not begun inside this many seconds of the last. */
export const BANG_GAP_S = 0.3;

const [SWELL_1, SWELL_2] = HIGH_GRAPHICS.BLAST.GAS.SWELLS_S;
/** SPEC — §4: when the gas falls in, seconds after the crack. */
export const THUDS_S = [SWELL_1, SWELL_1 + SWELL_2] as const;

/**
 * What it is made of: the crack, the water thrown back and the weight under it, the two
 * thuds, and the bubbles. Every part keeps its height, and both thuds are as high as the
 * first, so nothing in it falls or climbs. TUNABLE.
 */
const PARTS: readonly (Omit<Burst, 'toHz' | 'bendS'> & { lagS: number })[] = [
  {
    lagS: 0,
    type: 'lowpass',
    hz: 5200,
    q: BUTTERWORTH_DB,
    peak: 1.4,
    attackS: 0.002,
    decayS: 0.03,
  },
  { lagS: 0, type: 'bandpass', hz: 620, q: 0.6, peak: 1.85, attackS: 0.006, decayS: 0.12 },
  { lagS: 0, type: 'bandpass', hz: 215, q: 0.8, peak: 5.2, attackS: 0.012, decayS: 0.2 },
  { lagS: THUDS_S[0], type: 'bandpass', hz: 215, q: 0.8, peak: 2.4, attackS: 0.02, decayS: 0.13 },
  { lagS: THUDS_S[1], type: 'bandpass', hz: 215, q: 0.8, peak: 1.3, attackS: 0.02, decayS: 0.12 },
  { lagS: 1, type: 'bandpass', hz: 980, q: 0.5, peak: 0.22, attackS: 0.45, decayS: 0.6 },
];

/** How hard one is struck. */
export function bangLevelFor({ near }: Pick<BangHeard, 'near'>): number {
  return FAR_LEVEL + (1 - FAR_LEVEL) * Math.min(1, Math.max(0, near));
}

export function playBang(
  context: AudioContext,
  destination: AudioNode,
  at: number,
  pan: number,
  near: number
): void {
  // The water between takes the top of it: the crack first, and the thuds last.
  const far = context.createBiquadFilter();
  far.type = 'lowpass';
  far.frequency.value = 900 + 5100 * near ** 1.5;
  far.Q.value = BUTTERWORTH_DB;
  far.connect(panned(context, destination, pan));
  const level = bangLevelFor({ near });
  for (const { lagS, peak, ...part } of PARTS) {
    strikeNoise(context, far, at + lagS, {
      ...part,
      peak: peak * level,
      toHz: part.hz,
      bendS: 0.1,
    });
  }
}
