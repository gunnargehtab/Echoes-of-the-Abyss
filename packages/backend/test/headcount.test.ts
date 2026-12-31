/** The number a close says out loud (docs/mission-thin-water.md §8, #2471). */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { inWords } from '../src/sim/missions/headcount.ts';

describe('a number in words', () => {
  it('is said as it is spoken', () => {
    const said: [number, string][] = [
      [0, 'zero'],
      [1, 'one'],
      [12, 'twelve'],
      [19, 'nineteen'],
      [20, 'twenty'],
      [31, 'thirty-one'],
      [40, 'forty'],
      [50, 'fifty'],
      [68, 'sixty-eight'],
      [99, 'ninety-nine'],
    ];
    for (const [n, words] of said) assert.equal(inWords(n), words);
  });

  it('is a different word for every number it has, and refuses the rest', () => {
    const all = Array.from({ length: 100 }, (_, n) => inWords(n));
    assert.equal(new Set(all).size, 100);
    for (const word of all) assert.match(word, /^[a-z]+(-[a-z]+)?$/);
    for (const n of [-1, 1.5, 100, Number.NaN]) assert.throws(() => inWords(n), RangeError);
  });
});
