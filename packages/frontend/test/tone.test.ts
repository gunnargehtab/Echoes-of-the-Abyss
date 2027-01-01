/**
 * A sounding held by a hull of the player's (#2465): the tone at the nodes —
 * docs/audio-direction.md §4, "A held tone" — and what a muted player has instead
 * (docs/ui-ux.md §5 and §11). `selfMix.test.ts` holds what the mix asks for, and when.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Text } from 'pixi.js';
import { SelfEventKind, type OwnUnit, type SelfEvent, type ToneEnd } from '@echoes/shared';
import {
  HeadlessAudioContext,
  type StubGainNode,
  type StubOscillatorNode,
} from './support/headlessAudio.ts';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { quietChart } from './support/quietChart.ts';
import {
  REPLY_PARTS,
  TONE,
  TONE_BASE_HZ,
  TONE_PARTS,
  ToneBed,
  playReply,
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

const hz = (parts: Readonly<Record<number, number>>): number[] =>
  Object.keys(parts).map((n) => Number(n) * TONE_BASE_HZ);

describe('the tone (§4)', () => {
  it('is a fifth and its octaves, clear of the contacts’ band, and slides nowhere', () => {
    assert.deepEqual(hz(TONE_PARTS), [220, 330, 440, 660, 880]);
    const { ctx, out, oscillators } = rig();
    const bed = new ToneBed(ctx, out);
    for (let i = 0; i < 100; i++) bed.update(0.1 + i / 500, null, i / 5);
    bed.update(0, 'held', 20);
    playReply(ctx, out, 21);
    for (const { frequency } of oscillators()) {
      assert.equal(frequency.value, TONE_BASE_HZ);
      assert.deepEqual(frequency.writes, []);
    }
    // The same notes back, and none of them lower.
    assert.ok(Math.min(...hz(REPLY_PARTS)) > Math.min(...hz(TONE_PARTS)));
    const notes = new Set(hz(TONE_PARTS).map((note) => Math.log2(note / 55) % 1));
    for (const note of hz(REPLY_PARTS)) assert.ok(notes.has(Math.log2(note / 55) % 1), `${note}`);
  });

  /** The bed's one level, and how it was moved. */
  function level(ctx: AudioContext, out: AudioNode) {
    const bed = new ToneBed(ctx, out);
    const { gain } = (bed as unknown as { out: { level: StubGainNode } }).out.level;
    return { bed, gain };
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
    const { ctx, context, bus, out } = rig();
    const bed = new ToneBed(ctx, out);
    const [middle] = context.nodes.filter(({ kind }) => kind === 'OscillatorNode');
    assert.ok(!middle!.reaches(bus));
    const built = context.nodes.length;
    for (let i = 0; i < 50; i++) bed.update(0.3, null, i / 5);
    assert.equal(context.nodes.length, built);
    assert.ok(middle!.reaches(bus));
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
      send();
      assert.ok(!('tone' in heard.at(-1)!));
      assert.equal(heard.at(-1)!.plantSig, 20);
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
