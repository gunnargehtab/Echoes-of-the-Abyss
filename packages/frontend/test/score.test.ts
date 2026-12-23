/**
 * The in-match score's composition and its input rule (#1599).
 *
 * docs/audio-direction.md §10, "The score", makes four promises a listener
 * could only check with the right speakers and a lot of patience: nothing in
 * the contact band, nothing within 60 cents of the Fields' tuned bed, a swell
 * that follows §4's bands, and only the pedal under Silent Running. The piece
 * is data, so each is asserted against the data. The engine half — that the
 * score waits for the first own-force frame and builds nothing on the tick —
 * is audioEngine.test.ts's.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GRID_MS, MUSIC_BAND, PHRASE_MS } from '../src/audio/menuBed.ts';
import {
  LAYER_LEVEL,
  LOWEST_REACH,
  OVERHANG_MS,
  PEDAL_LEVEL,
  SCORE_LAYERS,
  SCORE_PARTIALS_HZ,
  SCORE_PEDAL_HZ,
  SCORE_SONORITIES,
  SONORITIES_A_PHRASE,
  TUNED_CLEARANCE_CENTS,
  scoreMixFor,
  scorePhrase,
  sonorityAt,
} from '../src/audio/score.ts';
import { BED_HZ } from '../src/audio/tunedBed.ts';
import { SELF_BANDS, selfMixFor } from '../src/audio/selfNoise.ts';
import { PING_RETURN_HZ } from '../src/audio/selfVoice.ts';
import { longestRun, pitchesOf, sounding } from './support/heldNotes.ts';

const PHRASES = Array.from({ length: 32 }, (_, i) => scorePhrase(i));
const ALL = PHRASES.flat();

/** Distance in cents between two frequencies, unsigned. */
function cents(a: number, b: number): number {
  return Math.abs(1200 * Math.log2(a / b));
}

describe('the score: where it may sound', () => {
  it('never puts a note in the contact band', () => {
    for (const hz of SCORE_PEDAL_HZ) {
      assert.ok(hz < MUSIC_BAND.subMaxHz, `pedal ${hz} Hz is not under the sub ceiling`);
    }
    for (const partial of ALL) {
      assert.ok(partial.hz > MUSIC_BAND.airMinHz, `${partial.hz} Hz is inside the contact band`);
    }
  });

  it('leaves a ping’s echo a note of its own', () => {
    // It was the crystal's root (#2229). And it is not enough to choose it once: a set of
    // partials written again under it can put one a quarter of a tone away.
    for (const hz of [PING_RETURN_HZ, 2 * PING_RETURN_HZ]) {
      const [root, third, fifth] = [BED_HZ.root, BED_HZ.third, BED_HZ.fifth];
      const taken = [...SCORE_PARTIALS_HZ, root, third, fifth, 2 * root, 2 * third, 2 * fifth];
      const nearest = Math.min(...taken.map((note) => cents(hz, note)));
      assert.ok(nearest > 90, `${hz} Hz is ${nearest.toFixed(0)} cents from somebody else's note`);
    }
  });

  it('leaves the tuned bed alone, and its octaves with it', () => {
    // §9: the score "must leave the fifth alone". Imported from the bed rather
    // than copied, so a bed retuned moves this test with it.
    for (const hz of SCORE_PARTIALS_HZ) {
      for (const [voice, bed] of Object.entries(BED_HZ)) {
        for (let octave = -1; octave <= 3; octave++) {
          const target = bed * 2 ** octave;
          assert.ok(
            cents(hz, target) >= TUNED_CLEARANCE_CENTS,
            `${hz} Hz is ${cents(hz, target).toFixed(0)} cents from the ${voice} at ${target} Hz`
          );
        }
      }
    }
  });

  it('has no semitone in its set, so no two partials can grind', () => {
    for (const a of SCORE_PARTIALS_HZ) {
      for (const b of SCORE_PARTIALS_HZ) {
        if (a === b) continue;
        assert.ok(cents(a, b) > 150, `${a} and ${b} Hz are a semitone apart`);
      }
    }
  });

  it('draws only from the authored set, and lands on the 5 Hz grid', () => {
    const allowed = new Set<number>(SCORE_PARTIALS_HZ);
    for (const partial of ALL) {
      assert.ok(allowed.has(partial.hz), `${partial.hz} Hz is not in the set`);
      assert.equal(partial.atMs % GRID_MS, 0, `${partial.atMs} ms is off the grid`);
      assert.ok(partial.atMs >= 0 && partial.atMs < PHRASE_MS);
      assert.ok(partial.gain > 0 && partial.gain <= 0.05, `${partial.gain} is too loud for a bed`);
    }
  });

  it('is the same piece every launch, and a different phrase every loop', () => {
    assert.deepEqual(scorePhrase(0), scorePhrase(0));
    const signature = (phrase: ReturnType<typeof scorePhrase>) =>
      phrase.map((p) => `${p.atMs}:${p.hz}:${p.layer}`).join('|');
    assert.equal(new Set(PHRASES.map(signature)).size, PHRASES.length, 'two phrases repeat');
  });
});

describe('the score: four layers, one per band', () => {
  it('writes every layer into every phrase', () => {
    for (const [index, phrase] of PHRASES.entries()) {
      for (let layer = 0; layer < SCORE_LAYERS; layer++) {
        assert.ok(
          phrase.some((p) => p.layer === layer),
          `phrase ${index} has nothing in layer ${layer}`
        );
      }
    }
  });

  it('reaches higher and holds shorter as the layers climb', () => {
    // §10's table: the lowest layer is the six lowest partials, long; full plant
    // adds the top of the set, shortest.
    const lowest = new Set(ALL.filter((p) => p.layer === 0).map((p) => p.hz));
    assert.deepEqual(
      [...lowest].sort((a, b) => a - b),
      SCORE_PARTIALS_HZ.slice(0, LOWEST_REACH)
    );
    assert.ok(
      ALL.some((p) => p.layer === SCORE_LAYERS - 1 && p.hz === SCORE_PARTIALS_HZ.at(-1)),
      'the top layer never reaches the top of the set'
    );
    const mean = (layer: number) => {
      const own = ALL.filter((p) => p.layer === layer);
      return own.reduce((sum, p) => sum + p.durationMs, 0) / own.length;
    };
    for (let layer = 1; layer < SCORE_LAYERS; layer++) {
      assert.ok(mean(layer) < mean(layer - 1), `layer ${layer} holds as long as the one below`);
    }
    for (const p of ALL.filter((q) => q.layer === 0)) {
      assert.ok(p.durationMs >= 3000 && p.durationMs < 6000, `${p.durationMs} ms in layer 0`);
    }
  });
});

describe('the score: that it goes somewhere (#2229)', () => {
  /** What a player whose fleet never leaves `band` is given, phrase after phrase. */
  const heardAt = (band: number) =>
    PHRASES.flatMap((phrase, i) =>
      phrase
        .filter((p) => p.layer <= band)
        .map((p) => ({ at: i * PHRASE_MS + p.atMs, ms: p.durationMs, hz: p.hz }))
    ).sort((a, b) => a.at - b.at);

  const pitches = (band: number) => pitchesOf(heardAt(band), PHRASES.length * PHRASE_MS);

  it('holds no note, in any band', () => {
    // The old one went where it went over a note that did not: three pitches for the
    // quietest player, any two pairs of which share one, so D sounded for seven
    // minutes in ten and was held for up to half a minute at a time.
    for (let band = 0; band < SCORE_LAYERS; band++)
      for (const [hz, level] of pitches(band)) {
        const on = sounding(level);
        const share = on.filter(Boolean).length / on.length;
        assert.ok(share < 0.36, `band ${band}: ${hz} Hz sounds ${(100 * share).toFixed(0)}% of it`);
        const held = longestRun(on);
        assert.ok(held < 16, `band ${band}: ${hz} Hz is held for ${held.toFixed(1)} s`);
      }
  });

  it('carries no note of the quietest player’s over a change', () => {
    const low = (nth: number) =>
      SCORE_SONORITIES[sonorityAt(nth)]!.filter((place) => place < LOWEST_REACH);
    const passed = new Array<number>(SCORE_SONORITIES.length).fill(0);
    for (let nth = 0; nth < 400; nth++) {
      const next = low(nth + 1);
      assert.ok(!low(nth).some((place) => next.includes(place)), `${nth}: a note is carried over`);
      assert.ok(next.length >= 2, 'a sonority of one note is that note, struck until it ends');
      passed[sonorityAt(nth)]!++;
    }
    // And none of them is home.
    for (const [i, times] of passed.entries())
      assert.ok(times > 24 && times < 120, `sonority ${i} comes round ${times} times in 400`);
  });

  it('lets each sonority end before the next, give or take a second', () => {
    // No two neighbours share a note down here, so which of them a note belongs to can
    // be told from the note.
    const notes = heardAt(0);
    const belongs = (nth: number, hz: number) =>
      SCORE_SONORITIES[sonorityAt(nth)]!.some((place) => SCORE_PARTIALS_HZ[place] === hz);
    let nth = 0;
    let begun = 0;
    for (const [i, { at, hz }] of notes.entries()) {
      if (belongs(nth, hz) && !(at >= begun + 16_000)) continue;
      nth++;
      begun = at;
      assert.ok(belongs(nth, hz), `${hz} Hz at ${at} ms is in neither sonority`);
      const over = Math.max(...notes.slice(0, i).map((note) => note.at + note.ms)) - at;
      assert.ok(over <= OVERHANG_MS, `the last goes on ${over} ms into the next`);
    }
    assert.ok(nth > 3 * PHRASES.length, 'the premise: it passes through them');
  });

  it('goes on from each of them, and round in no circle for long', () => {
    // Free to turn round, two pairs of notes take turns for a minute and a half at a time,
    // and with two ways on from each there is a round of five to be caught in for four.
    const way = Array.from({ length: 300 }, (_, nth) => sonorityAt(nth));
    for (let nth = 2; nth < way.length; nth++) assert.notEqual(way[nth], way[nth - 2]);
    for (let round = 3; round <= 12; round++) {
      let [run, longest] = [0, 0];
      for (let nth = round; nth < way.length; nth++) {
        longest = Math.max(longest, (run = way[nth] === way[nth - round] ? run + 1 : 0));
      }
      assert.ok(longest <= round, `a round of ${round} is taken ${1 + longest / round} times over`);
    }
  });

  it('breathes between them, and leaves no hole', () => {
    // At hull creak it is all the music there is. Drawn on its own chance alone it
    // fell silent for up to 27 s, which nobody hears as rest.
    for (let band = 0; band < SCORE_LAYERS; band++) {
      const all = new Float64Array((PHRASES.length * PHRASE_MS) / 100);
      for (const level of pitches(band).values()) level.forEach((power, k) => (all[k]! += power));
      const quiet = [...all].map((power) => power < 0.01);
      const longest = longestRun(quiet);
      assert.ok(longest < 5, `band ${band}: ${longest.toFixed(1)} s of nothing`);
      if (band === 0) assert.ok(longest > 2, 'it never draws breath');
    }
  });

  it('changes when it is ready, and not on a clock', () => {
    // The quietest layer opens every sonority, so its first note in each is where
    // the change was. Twelve seconds to the step, for a match, is a pulse.
    const waits = PHRASES.map((phrase) => {
      const starts = phrase.filter((p) => p.layer === 0).map((p) => p.atMs);
      const quarter = PHRASE_MS / SONORITIES_A_PHRASE;
      return starts.reduce((best, at) =>
        Math.abs(at - quarter) < Math.abs(best - quarter) ? at : best
      );
    });
    assert.ok(new Set(waits).size > 6, `it changes at ${[...new Set(waits)].join(', ')} ms`);
  });
});

describe('the score: what it follows', () => {
  it('is in the same band as the self bed at every SIG', () => {
    for (let sig = 0; sig <= 100; sig++) {
      const band = scoreMixFor(sig, false).band;
      assert.equal(
        SELF_BANDS[band]!.label,
        selfMixFor(sig, false).label,
        `SIG ${sig}: the score and the bed disagree`
      );
    }
  });

  it('swells by density, height and level as the band climbs', () => {
    let previousSounding = 0;
    let previousLevel = 0;
    for (let band = 0; band < SELF_BANDS.length; band++) {
      const mix = scoreMixFor(SELF_BANDS[band]!.maxSig, false);
      const open = mix.layers.filter((g) => g > 0).length;
      assert.equal(open, band + 1, `band ${band} opens ${open} layers`);
      const sounding = ALL.filter((p) => mix.layers[p.layer]! > 0).length;
      assert.ok(sounding > previousSounding, `band ${band} is no denser than the one below`);
      const level = Math.max(...mix.layers);
      assert.ok(level > previousLevel, `band ${band} is no louder than the one below`);
      assert.equal(level, LAYER_LEVEL[band]);
      assert.equal(mix.pedal, PEDAL_LEVEL[band]);
      previousSounding = sounding;
      previousLevel = level;
    }
    // §10: −7 dB at the bottom, 0 at the top.
    assert.ok(Math.abs(20 * Math.log10(LAYER_LEVEL[0]) + 7) < 0.05);
    assert.equal(LAYER_LEVEL.at(-1), 1);
  });

  it('keeps only the pedal under Silent Running, at its lowest', () => {
    // At full plant too: running silent is a commitment of the whole fleet,
    // and the score answers the commitment, not the number underneath it.
    for (const sig of [5, 50, 95]) {
      const mix = scoreMixFor(sig, true);
      assert.equal(mix.band, -1);
      assert.ok(
        mix.layers.every((g) => g === 0),
        `SIG ${sig}: a layer stayed open`
      );
      assert.equal(mix.pedal, PEDAL_LEVEL[0]);
    }
  });
});
