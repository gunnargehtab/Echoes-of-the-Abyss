/**
 * A sounding held by a hull of the player's (#2465): the tone at the nodes —
 * docs/audio-direction.md §4, "A held tone" — and what a muted player has instead
 * (docs/ui-ux.md §5 and §11). `selfMix.test.ts` holds what the mix asks for, and when.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Text } from 'pixi.js';
import {
  SelfEventKind,
  type OwnUnit,
  type SelfEvent,
  type ToneEnd,
  type ToneInterval,
} from '@echoes/shared';
import {
  HeadlessAudioContext,
  type StubGainNode,
  type StubOscillatorNode,
} from './support/headlessAudio.ts';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { quietChart } from './support/quietChart.ts';
import {
  LOWER_HZ,
  REPLIES,
  TONE,
  TONES,
  ToneBed,
  playReply,
  type Voicing,
} from '../src/audio/tone.ts';

function rig() {
  const context = new HeadlessAudioContext();
  const bus = context.createGain();
  bus.connect(context.destination);
  const from = context.nodes.length;
  return {
    context,
    ctx: context as unknown as AudioContext,
    bus,
    out: bus as unknown as AudioNode,
    oscillators: (): StubOscillatorNode[] =>
      context.nodes
        .slice(from)
        .filter((node) => node.kind === 'OscillatorNode') as unknown as StubOscillatorNode[],
  };
}

/** What a voicing sounds, in hertz, and how much of each. */
const sounds = ({ baseHz, parts }: Voicing): [hz: number, share: number][] =>
  Object.entries(parts).map(([n, share]) => [Number(n) * baseHz, share]);
const hz = (voicing: Voicing): number[] => sounds(voicing).map(([note]) => note);

const ALL = Object.keys(TONES) as ToneInterval[];

describe('the tone (§4)', () => {
  it('is the fifth and its octaves where the mission says nothing, and slides nowhere', () => {
    // What every mission but Nineteen is played, to the share (#2571).
    assert.deepEqual(sounds(TONES.fifth), [
      [220, 0.5],
      [330, 0.4],
      [440, 0.34],
      [660, 0.16],
      [880, 0.07],
    ]);
    assert.deepEqual(sounds(REPLIES.fifth), [
      [440, 0.4],
      [660, 0.3],
      [880, 0.22],
      [1320, 0.1],
    ]);
    const { ctx, bus, out, oscillators } = rig();
    const bed = new ToneBed(ctx, out);
    for (let i = 0; i < 100; i++) bed.update(0.1 + i / 500, null, i / 5);
    const held = oscillators().filter((osc) => osc.reaches(bus));
    assert.equal(held.length, 3, 'the one in the middle and a copy a side');
    for (const { frequency } of held) assert.equal(frequency.value, TONES.fifth.baseHz);
    bed.update(0, 'held', 20);
    const before = oscillators().length;
    playReply(ctx, out, 21);
    const answer = oscillators().slice(before);
    assert.equal(answer.length, 2);
    for (const { frequency } of answer) assert.equal(frequency.value, REPLIES.fifth.baseHz);
    for (const { frequency } of oscillators()) assert.deepEqual(frequency.writes, []);
  });

  /** The bed's levels, one for each interval, and how each was moved. */
  function levels(ctx: AudioContext, out: AudioNode) {
    const bed = new ToneBed(ctx, out);
    const { tones } = bed as unknown as { tones: Record<ToneInterval, { level: StubGainNode }> };
    return { bed, gainOf: (interval: ToneInterval) => tones[interval].level.gain };
  }
  /** The one of them a mission that says nothing is played. */
  function level(ctx: AudioContext, out: AudioNode) {
    const { bed, gainOf } = levels(ctx, out);
    return { bed, gain: gainOf('fifth') };
  }

  it('is cut off where it broke and rings where it was held', () => {
    const falls = (['broken', null, 'held'] as const).map((stop) => {
      const { ctx, out } = rig();
      const { bed, gain } = level(ctx, out);
      bed.update(0.3, null, 1);
      bed.update(0, stop, 5);
      const { value, at, timeConstant } = gain.writes.at(-1)!;
      assert.deepEqual([value, at], [0, 5], 'on the snapshot it stopped on');
      return timeConstant!;
    });
    assert.equal(falls[0], falls[1], 'a hull lost with it is cut off as well');
    assert.ok(falls[0]! * 4 < 0.2, 'inside the snapshot it broke on');
    assert.ok(falls[2]! * 4 > 1, 'and the other is heard to ring');
  });

  it('goes on ringing through the ticks after, which say only that there is no tone', () => {
    const { ctx, out } = rig();
    const { bed, gain } = level(ctx, out);
    bed.update(0.3, null, 1);
    bed.update(0, 'held', 5);
    const written = gain.writes.length;
    for (let i = 1; i < 10; i++) bed.update(0, null, 5 + i / 5);
    assert.equal(gain.writes.length, written);
    assert.equal(gain.writes.at(-1)!.timeConstant, TONE.RING_S);
  });

  it('is cut and comes in again where another hull holds on past a break', () => {
    const { ctx, out } = rig();
    const { bed, gain } = level(ctx, out);
    bed.update(0.3, null, 1);
    const before = gain.writes.length;
    bed.update(0.3, 'broken', 5);
    for (const at of [5.2, 5.4, 5.6]) bed.update(0.3, null, at);
    const [cut, ...back] = gain.writes.slice(before);
    assert.deepEqual([cut!.value, cut!.at], [0, 5]);
    assert.ok(back.length > 0 && back.every(({ at }) => at >= 5 + TONE.GAP_S));
  });

  it('stays gone where the other hold ends inside that gap', () => {
    const { ctx, out } = rig();
    const { bed, gain } = level(ctx, out);
    bed.update(0.3, null, 1);
    bed.update(0.3, 'broken', 5);
    bed.update(0, 'held', 5.2);
    for (const at of [5.4, 5.6, 5.8]) bed.update(0, null, at);
    const { value, at } = gain.writes.at(-1)!;
    assert.deepEqual([value, at], [0, 5]);
  });

  it('builds nothing on a tick, and is not rendered while nobody holds one', () => {
    const { ctx, context, bus, out, oscillators } = rig();
    const bed = new ToneBed(ctx, out);
    const sounding = (): number => oscillators().filter((osc) => osc.reaches(bus)).length;
    assert.equal(sounding(), 0);
    const built = context.nodes.length;
    for (let i = 0; i < 50; i++) bed.update(0.3, null, i / 5);
    assert.equal(context.nodes.length, built);
    assert.equal(sounding(), 3);
    // Nor any voice on the tick that brings in another interval.
    const voices = oscillators().length;
    for (const [i, interval] of ALL.entries()) bed.update(0.3, 'held', 20 + i, interval);
    assert.equal(oscillators().length, voices);
  });

  describe('a name’s own interval (#2571)', () => {
    it('is two notes in whole numbers over the one 220 Hz, and no two are alike', () => {
      // docs/mission-nineteen.md §6: what two different numbers no greater than five can write,
      // up to the octave.
      const writable = new Set<number>();
      for (let lower = 1; lower <= 5; lower++) {
        for (let upper = lower + 1; upper <= 5; upper++) {
          if (upper <= 2 * lower) writable.add(upper / lower);
        }
      }
      const ratios = ALL.map((interval) => {
        const { baseHz, parts } = TONES[interval];
        const [lower, upper] = Object.keys(parts).map(Number);
        assert.ok(Math.abs(lower! * baseHz - LOWER_HZ) < 1e-9, `${interval}: the lower note`);
        return upper! / lower!;
      });
      assert.deepEqual(new Set(ratios), writable);
      assert.equal(ratios.length, writable.size);
      // And each as the document has it.
      const upper = (interval: ToneInterval): number => Math.round(hz(TONES[interval])[1]!);
      assert.deepEqual(Object.fromEntries(ALL.map((interval) => [interval, upper(interval)])), {
        third: 275,
        fourth: 293,
        fifth: 330,
        sixth: 367,
        octave: 440,
      });
    });

    it('is as loud as the fifth, and clear of the contacts’ band', () => {
      const power = (voicing: Voicing): number =>
        sounds(voicing).reduce((sum, [, share]) => sum + share ** 2, 0);
      for (const voicings of [TONES, REPLIES]) {
        for (const interval of ALL) {
          const ratio = power(voicings[interval]) / power(voicings.fifth);
          assert.ok(Math.abs(ratio - 1) < 1e-9, `${interval}: ${ratio}`);
          assert.ok(Math.min(...hz(voicings[interval])) > 160, interval);
        }
      }
    });

    it('comes back from crystal as the same notes, and none of them lower', () => {
      const octaves = (a: number, b: number): number => Math.log2(a / b);
      for (const interval of ALL) {
        const [played, answered] = [hz(TONES[interval]), hz(REPLIES[interval])];
        assert.ok(Math.min(...answered) > Math.min(...played), interval);
        for (const note of answered) {
          const apart = played.map((each) => octaves(note, each));
          const whole = apart.some((each) => Math.abs(each - Math.round(each)) < 1e-9);
          assert.ok(whole, `${interval}: ${note}`);
        }
        const { ctx, out, oscillators } = rig();
        playReply(ctx, out, 1, interval);
        for (const { frequency } of oscillators()) {
          assert.ok(Math.abs(frequency.value - REPLIES[interval].baseHz) < 1e-4, interval);
        }
      }
    });

    it('rings one off as the next comes in, and touches no other', () => {
      const { ctx, out } = rig();
      const { bed, gainOf } = levels(ctx, out);
      bed.update(0.3, null, 1, 'sixth');
      // The first is finished, and another hull holds on.
      bed.update(0.2, 'held', 5, 'octave');
      const [off, on] = [gainOf('sixth').writes.at(-1)!, gainOf('octave').writes.at(-1)!];
      assert.deepEqual([off.value, off.at, off.timeConstant], [0, 5, TONE.RING_S]);
      assert.deepEqual([on.value, on.at, on.timeConstant], [0.2, 5, TONE.IN_S]);
      // The ring is let ring.
      const written = gainOf('sixth').writes.length;
      for (let i = 1; i < 10; i++) bed.update(0.2, null, 5 + i / 5, 'octave');
      assert.equal(gainOf('sixth').writes.length, written);
      for (const interval of ['third', 'fourth', 'fifth'] as const) {
        assert.deepEqual(gainOf(interval).writes, [], interval);
      }
    });

    it('is cut off where it broke, and the other’s comes in after the same gap', () => {
      const { ctx, out } = rig();
      const { bed, gainOf } = levels(ctx, out);
      bed.update(0.3, null, 1, 'third');
      bed.update(0.2, 'broken', 5, 'fourth');
      for (const at of [5.2, 5.4, 5.6]) bed.update(0.2, null, at, 'fourth');
      const cut = gainOf('third').writes.at(-1)!;
      assert.deepEqual([cut.value, cut.at, cut.timeConstant], [0, 5, TONE.CUT_S]);
      const [back] = gainOf('fourth').writes;
      assert.ok(back!.at! >= 5 + TONE.GAP_S, `${back!.at} s`);
      // A hull lost with its tone is no break of the other's, which waits for nothing.
      bed.update(0.3, null, 9, 'octave');
      const [lost, next] = [gainOf('fourth').writes.at(-1)!, gainOf('octave').writes.at(-1)!];
      assert.deepEqual([lost.value, lost.at, lost.timeConstant], [0, 9, TONE.CUT_S]);
      assert.deepEqual([next.value, next.at], [0.3, 9]);
    });

    it('is cut off with its hull though another holds the same one, and no other tone is', () => {
      for (const [interval, lost] of [
        ['sixth', true],
        [undefined, false],
      ] as const) {
        const { ctx, out } = rig();
        const { bed, gainOf } = levels(ctx, out);
        bed.update(0.3, null, 1, interval);
        bed.update(0.31, null, 1.2, interval);
        // No event of the tone's: what says it is another's is that a hold only swells.
        for (const at of [5, 5.2, 5.4, 5.6]) bed.update(0.2, null, at, interval);
        const [first, ...rest] = gainOf(interval ?? 'fifth').writes.slice(2);
        const { value, at, timeConstant } = first!;
        assert.deepEqual(
          [value, at, timeConstant],
          lost ? [0, 5, TONE.CUT_S] : [0.2, 5, TONE.IN_S]
        );
        assert.ok(rest.every((write) => write.value === 0.2 && write.at! >= (lost ? 5.35 : 5)));
      }
    });

    it('plays two hulls on one surname as two tones, where two on no name are one', () => {
      // docs/mission-nineteen.md §6: "the Order does not play one tone for four people, it plays
      // four tones". The fifth is a Tessaly's and every other mission's, so it is asked as both.
      const played = (interval?: ToneInterval) => {
        const { ctx, out } = rig();
        const { bed, gainOf } = levels(ctx, out);
        bed.update(0.3, null, 1, interval);
        bed.update(0.2, 'held', 5, interval);
        for (const at of [5.2, 5.4, 5.6]) bed.update(0.2, null, at, interval);
        return gainOf(interval ?? 'fifth').writes.slice(1);
      };
      for (const interval of ALL) {
        const [rung, ...back] = played(interval);
        assert.deepEqual(
          [rung!.value, rung!.at, rung!.timeConstant],
          [0, 5, TONE.RING_S],
          interval
        );
        assert.ok(back.length > 0 && back.every(({ value }) => value === 0.2), interval);
        assert.ok(back[0]!.at >= 5 + TONE.GAP_S, `${interval}: back at ${back[0]!.at} s`);
      }
      const plain = played();
      assert.equal(plain.length, 4);
      assert.ok(
        plain.every(({ value, timeConstant }) => value === 0.2 && timeConstant === TONE.IN_S)
      );
    });
  });
});

describe('a held tone with the mix muted (docs/ui-ux.md §5)', () => {
  async function boot() {
    const { app, chart, rows, heard, send } = await quietChart();
    const { units } = cannedSnapshot();
    const [hull] = units;
    const inside = chart as unknown as {
      bandLabel: Text;
      cardStateWords: Text;
      cardStateGloss: Text;
      selected: Set<number>;
    };
    let step = 1;
    return {
      hull: hull!,
      chart,
      rows,
      heard,
      strip: () => inside.bandLabel.text,
      card: () => inside.cardStateWords.text + inside.cardStateGloss.text,
      select: () => inside.selected.add(hull!.id),
      /** A snapshot on which the first hull holds what it is told to, and the rest nothing. */
      send: (sounding?: OwnUnit['sounding'], tone?: ToneEnd): void => {
        send(step++, {
          units: units.map((unit) =>
            unit.id === hull!.id && sounding !== undefined
              ? { ...unit, sig: sounding.sig, sounding }
              : { ...unit, sig: 20 }
          ),
          peakSig: sounding?.sig ?? 20,
          selfEvents:
            tone === undefined ? [] : [{ kind: SelfEventKind.ToneEnded, unitId: hull!.id, tone }],
        });
        app.frame();
      },
    };
  }

  it('counts the seconds down on the strip, and on the card of the hull', async () => {
    const { chart, strip, card, select, send } = await boot();
    try {
      select();
      send({ heldS: 0.2, ofS: 20, sig: 80 });
      assert.match(strip(), /^TONE 20 s .*masking$/);
      send({ heldS: 8.4, ofS: 20, sig: 80 });
      assert.match(strip(), /^TONE 12 s /);
      assert.equal(card(), 'TONE — 12 s to go · turning away breaks it');
      send({ heldS: 19.8, ofS: 20, sig: 80 });
      assert.match(strip(), /^TONE 1 s /, 'never 0 while it stands');
      send();
      assert.doesNotMatch(strip() + card(), /TONE/);
    } finally {
      chart.destroy();
    }
  });

  it('has a row for how it ended, and none for one that broke as it began', async () => {
    const { chart, rows, send, hull } = await boot();
    try {
      send();
      rows.length = 0;
      send(undefined, { heldS: 20, ofS: 20, answered: true });
      send(undefined, { heldS: 30, ofS: 30 });
      send(undefined, { heldS: 12.6, ofS: 20 });
      send(undefined, { heldS: 0.8, ofS: 20 });
      assert.deepEqual(
        rows.map(({ label }) => label.replace(/^.*? (?=held|broke)/, '')),
        [
          'held its tone for 20 s — the crystal answers',
          'held its tone for 30 s',
          'broke its tone at 12 s of 20',
        ]
      );
      assert.ok(rows.every(({ focusX, focusY }) => focusX === hull.x && focusY === hull.y));
    } finally {
      chart.destroy();
    }
  });

  it('says the mission’s own word for the work wherever it says a tone (#2600)', async () => {
    const { chart, rows, strip, card, select, send } = await boot();
    try {
      select();
      send({ heldS: 15.2, ofS: 60, sig: 45, doing: 'sowing' });
      assert.match(strip(), /^SOWING 45 s/);
      assert.equal(card(), 'SOWING — 45 s to go · turning away breaks it');
      rows.length = 0;
      send(undefined, { heldS: 12.6, ofS: 60, doing: 'sowing' });
      send(undefined, { heldS: 60, ofS: 60, doing: 'sowing' });
      assert.deepEqual(
        rows.map(({ label }) => label.replace(/^.*? (?=stopped|finished)/, '')),
        ['stopped sowing at 12 s of 60', 'finished sowing']
      );
    } finally {
      chart.destroy();
    }
  });

  it('hands the mix the tone, and the plant of the hulls that are not holding', async () => {
    const { chart, heard, send } = await boot();
    try {
      send({ heldS: 5, ofS: 20, sig: 80 });
      const { fleetSig, plantSig, tone } = heard.at(-1)!;
      assert.deepEqual([fleetSig, plantSig, tone], [80, 20, { sig: 80, share: 0.25 }]);
      // And which interval it is, where the mission says (#2571).
      send({ heldS: 5, ofS: 20, sig: 80, interval: 'sixth' });
      assert.deepEqual(heard.at(-1)!.tone, { sig: 80, share: 0.25, interval: 'sixth' });
      send();
      assert.ok(!('tone' in heard.at(-1)!));
      assert.equal(heard.at(-1)!.plantSig, 20);
    } finally {
      chart.destroy();
    }
  });

  it('hands it the one nearest its end, where two hulls hold different intervals (#2571)', async () => {
    const { chart, heard, send } = await quietChart();
    try {
      const { units } = cannedSnapshot();
      const holds = new Map<number, OwnUnit['sounding']>([
        [units[0]!.id, { heldS: 5, ofS: 20, sig: 80, interval: 'sixth' }],
        [units[1]!.id, { heldS: 12, ofS: 20, sig: 80, interval: 'octave' }],
      ]);
      const holding = (): OwnUnit[] =>
        units.map((unit) => {
          const sounding = holds.get(unit.id);
          return sounding === undefined ? { ...unit, sig: 20 } : { ...unit, sig: 80, sounding };
        });
      send(1, { units: holding() });
      assert.deepEqual(heard.at(-1)!.tone, { sig: 80, share: 0.6, interval: 'octave' });
      holds.delete(units[1]!.id);
      send(2, { units: holding() });
      assert.deepEqual(heard.at(-1)!.tone, { sig: 80, share: 0.25, interval: 'sixth' });
    } finally {
      chart.destroy();
    }
  });

  it('never hands it a tone’s own SIG as plant, though another hull holds on past it', async () => {
    const { chart, heard, send } = await quietChart();
    try {
      const { units } = cannedSnapshot();
      const [first, second] = units;
      const holds = { heldS: 5, ofS: 20, sig: 80 };
      for (const heldS of [20, 7]) {
        for (const goesOn of [true, false]) {
          const at = heard.length * 3;
          const snapshot = (step: number, firstSig: number, over: object, events: object[] = []) =>
            send(at + step, {
              units: units.map((unit) => {
                if (unit.id === first!.id) return { ...unit, sig: firstSig, ...over };
                if (unit.id !== second!.id || !goesOn) return { ...unit, sig: 20 };
                return { ...unit, sig: 80, sounding: holds };
              }),
              selfEvents: events as SelfEvent[],
            });
          const end = {
            kind: SelfEventKind.ToneEnded,
            unitId: first!.id,
            tone: { heldS, ofS: 20 },
          };
          const from = heard.length;
          snapshot(1, 80, { sounding: holds });
          // Its SIG is the tone's on the snapshot it ends on, and on one more if it was held.
          snapshot(2, 80, {}, [end]);
          snapshot(3, heldS === 20 ? 80 : 30, {});
          assert.deepEqual(
            heard.slice(from).map(({ plantSig }) => plantSig),
            [20, 20, 20],
            `held ${heldS} s, and another ${goesOn ? 'goes on' : 'is not'}`
          );
          snapshot(4, 30, {});
          assert.equal(heard.at(-1)!.plantSig, 30, 'and then its own plant is back');
        }
      }
    } finally {
      chart.destroy();
    }
  });
});
