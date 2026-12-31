/**
 * The number a close says out loud, in words: docs/mission-thin-water.md §8 (#2471).
 *
 * In words because a voice reads it: nobody in the Rift speaks a digit, and the objective
 * rows beside it carry the digits.
 */

import type { MissionHeadcount } from './types.ts';

const ONES =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' '
  );
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');

/**
 * A whole number under a hundred, as it is spoken. `missions.test.ts` holds every
 * headcount's own people under that.
 */
export function inWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 99) throw new RangeError(`${n} is not said here`);
  if (n < 20) return ONES[n]!;
  const tens = TENS[Math.floor(n / 10) - 2]!;
  return n % 10 === 0 ? tens : `${tens}-${ONES[n % 10]!}`;
}

/** The mission's sentence with its two numbers in it. */
export function headcountLine(
  { oneHull, manyHulls, people: aboard }: MissionHeadcount,
  hulls: number,
  people: number
): string {
  const line = `${inWords(hulls)} ${hulls === 1 ? oneHull : manyHulls} ${inWords(people)} ${aboard}`;
  return line.charAt(0).toUpperCase() + line.slice(1);
}
