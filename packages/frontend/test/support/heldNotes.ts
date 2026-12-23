/**
 * How long a composition holds each of its pitches, read off its notes (#2229).
 *
 * The score and the port are data, so what a listener would complain of first, one
 * note that never lets go, can be asserted rather than listened for.
 */
import { GLASS_TAIL } from '../../src/audio/glass.ts';

export interface Note {
  /** Milliseconds from the start of the piece. */
  at: number;
  ms: number;
  hz: number;
}

/** The step everything here is read at, milliseconds. */
const STEP_MS = 100;

/**
 * How much of each pitch there is at every step, its tail included: power over a
 * note's own peak, rising for a third of its length and falling for the rest of it
 * as `Glass` has it.
 */
export function pitchesOf(notes: readonly Note[], lastsMs: number): Map<number, Float64Array> {
  const by = new Map<number, Float64Array>();
  for (const note of notes) {
    const level = by.get(note.hz) ?? new Float64Array(lastsMs / STEP_MS);
    by.set(note.hz, level);
    for (const { lagS, gain, stretch } of [{ lagS: 0, gain: 1, stretch: 1 }, ...GLASS_TAIL]) {
      const [from, ms] = [note.at + lagS * 1000, note.ms * stretch];
      for (let k = Math.ceil(from / STEP_MS); k * STEP_MS < from + ms && k < level.length; k++) {
        const x = (k * STEP_MS - from) / ms;
        level[k]! += (gain * Math.min(x / 0.35, (1 - x) / 0.65)) ** 2;
      }
    }
  }
  return by;
}

/** The longest unbroken run of `on`, in seconds. */
export function longestRun(on: readonly boolean[]): number {
  let [longest, run] = [0, 0];
  for (const is of on) longest = Math.max(longest, (run = is ? run + 1 : 0));
  return (longest * STEP_MS) / 1000;
}

/** Whether a pitch is sounding, step by step: within 12 dB of a note's own peak. */
export function sounding(level: Float64Array): boolean[] {
  return [...level].map((power) => power > 10 ** -1.2);
}
