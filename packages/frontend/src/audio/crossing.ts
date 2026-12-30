/**
 * The hull in hand crossing the thermocline — docs/audio-direction.md §9, "Crossing the
 * layer" (#2463).
 *
 * A *whoomp*: water closing round the hull, with no edge to it. Each ear has noise of its
 * own, so it is all round and nowhere, and it is the same going down as coming up.
 */

import { panned, strikeNoise, type Burst } from './selfVoice.ts';

/** Seconds the rest of the mix stands back for one, and before which another is not begun. TUNABLE. */
export const CROSSING_S = 0.9;

/**
 * What it is made of: the weight of it, and the breath over that. TUNABLE.
 *
 * Both swell where a blow, a loss and a charge strike, which is what tells this one from
 * them. Neither slides, since falling is the Lid's *dive* and
 * rising is owed to the crush cue (§4), and both stand over the contacts' band (§10).
 */
const PARTS: readonly Omit<Burst, 'toHz' | 'bendS'>[] = [
  { type: 'bandpass', hz: 240, q: 0.9, peak: 2.3, attackS: 0.14, decayS: 0.17 },
  { type: 'bandpass', hz: 560, q: 0.6, peak: 0.7, attackS: 0.18, decayS: 0.12 },
];

export function playCrossing(context: AudioContext, destination: AudioNode, at: number): void {
  for (const side of [-1, 1]) {
    const ear = panned(context, destination, side);
    for (const part of PARTS) strikeNoise(context, ear, at, { ...part, toHz: part.hz, bendS: 0.1 });
  }
}
