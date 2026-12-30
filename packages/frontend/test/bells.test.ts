/**
 * The bells of a convocation (#2464) — docs/audio-direction.md §4, "The bells of a
 * convocation", and docs/mission-convocation.md §7: the sound at the nodes, the strokes the
 * mix asks for, and the row a muted player has instead (docs/ui-ux.md §11).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BellCall, SIM, type BellsRung } from '@echoes/shared';
import {
  HeadlessAudioContext,
  type StubBiquadFilterNode,
  type StubGainNode,
  type StubOscillatorNode,
  type StubStereoPannerNode,
} from './support/headlessAudio.ts';
import { quietChart } from './support/quietChart.ts';
import { BELL_FAR_M, TOLL_S, bellsHeard, playBell, strokesFor } from '../src/audio/bells.ts';
import { lcg } from '../src/audio/menuBed.ts';

const AT = 2;
const ONE = { level: 1, cents: 0 };

function struck(near: number, pan = 0, stroke = ONE) {
  const context = new HeadlessAudioContext();
  const bus = context.createGain();
  bus.connect(context.destination);
  const from = context.nodes.length;
  playBell(
    context as unknown as AudioContext,
    bus as unknown as AudioNode,
    AT,
    { pan, near },
    stroke
  );
  const made = <T>(kind: string): T[] =>
    context.nodes.slice(from).filter((node) => node.kind === kind) as unknown as T[];
  const peak = Math.max(
    ...made<StubGainNode>('GainNode').flatMap(({ gain }) => gain.writes.map(({ value }) => value))
  );
  return { made, peak };
}

describe('one bell (§4)', () => {
  it('is on one note, and slides neither up nor down', () => {
    const { made } = struck(1);
    const tones = made<StubOscillatorNode>('OscillatorNode');
    assert.ok(tones.length > 0, 'no note in it at all');
    assert.equal(new Set(tones.map(({ frequency }) => frequency.value)).size, 1);
    for (const { frequency } of tones) {
      assert.ok(frequency.writes.every(({ value }) => value === frequency.value));
    }
  });

  it('is on its own side, and duller and quieter the farther off, but never by half', () => {
    const [beside, off, far] = [struck(1, -0.6), struck(0.5, 0.4), struck(0)];
    assert.deepEqual(
      [beside, off].map(({ made }) => made<StubStereoPannerNode>('StereoPannerNode')[0]!.pan.value),
      [-0.6, 0.4]
    );
    const opensTo = [beside, off, far].map(
      ({ made }) => made<StubBiquadFilterNode>('BiquadFilterNode')[0]!.frequency.value
    );
    assert.ok(opensTo[0]! > opensTo[1]! && opensTo[1]! > opensTo[2]!, `${opensTo}`);
    assert.ok(beside.peak > off.peak && off.peak > far.peak);
    assert.ok(far.peak > beside.peak / 2, `${far.peak} of ${beside.peak}`);
  });
});

describe('the strokes of what rang (docs/mission-convocation.md §7)', () => {
  it('is one for each bell, apart enough to count and never on a beat', () => {
    const strokes = strokesFor(BellCall.Altered, 6, lcg(1));
    assert.equal(strokes.length, 6);
    assert.equal(strokes[0]!.lagS, 0, 'the first waits');
    const gaps = strokes.slice(1).map(({ lagS }, i) => lagS - strokes[i]!.lagS);
    assert.ok(
      gaps.every((gap) => gap >= TOLL_S.GAP && gap <= TOLL_S.GAP + TOLL_S.STRAY),
      `${gaps}`
    );
    for (let i = 1; i < gaps.length; i++) {
      assert.ok(Math.abs(gaps[i]! - gaps[i - 1]!) > 0.01, `two waits alike: ${gaps}`);
    }
  });

  it('is every one at once for the act, and that is more than one bell and not seven', () => {
    const strokes = strokesFor(BellCall.Every, 7, lcg(1));
    assert.equal(strokes.length, 7);
    assert.ok(strokes.at(-1)!.lagS < TOLL_S.GAP / 4, 'it can be counted');
    // Seven that are not in step add by the root of their powers.
    const together = Math.hypot(...strokes.map(({ level }) => level));
    assert.ok(together > 1.1 && together < 2, `${together} of one bell`);
    assert.equal(new Set(strokes.map(({ cents }) => cents)).size, 7, 'two are in step');
  });

  it('is told however far off, and in the order it rang', () => {
    const rung: BellsRung = {
      call: BellCall.Altered,
      rows: [
        { x: 0, y: 0, depth: 240 },
        { x: BELL_FAR_M / 2, y: 0, depth: 240 },
        { x: 9 * BELL_FAR_M, y: 0, depth: 240 },
      ],
    };
    const heard = bellsHeard(rung, ({ x }) => ({ rangeM: x, pan: x / BELL_FAR_M }));
    assert.equal(heard.call, BellCall.Altered);
    assert.deepEqual(
      heard.bells.map(({ near }) => near),
      [1, 0.5, 0]
    );
  });
});

describe('what a muted player has of the bells (docs/ui-ux.md §5, §11)', () => {
  const row = (x: number, y: number) => ({ x, y, depth: 240 });

  it('is one row that counts them, says what for, and goes to the middle of them', async () => {
    const world = await quietChart();
    try {
      world.send(1);
      world.rows.length = 0;
      world.send(2, { bells: { call: BellCall.Convened, rows: [row(2600, 600)] } });
      world.send(3);
      const turned = [
        row(1600, 500),
        row(700, 800),
        row(500, 1100),
        row(1200, 1600),
        row(1000, 1000),
      ];
      world.send(4, { bells: { call: BellCall.Altered, rows: turned } });
      world.send(5);
      world.send(6, { bells: { call: BellCall.Every, rows: [...turned, row(0, 0), row(0, 0)] } });
      assert.deepEqual(
        world.rows.map(({ label, own, tick }) => [label, own, tick]),
        [
          ['Bell rang — work stops', true, 2],
          ['5 bells rang — the walk starts over', true, 4],
          ['7 bells rang — the rows left turn together', true, 6],
        ].map(([label, own, step]) => [label, own, (Number(step) * SIM.TICK_HZ) / SIM.ECHO_HZ])
      );
      assert.deepEqual([world.rows[0]!.focusX, world.rows[0]!.focusY], [2600, 600]);
      assert.deepEqual([world.rows[1]!.focusX, world.rows[1]!.focusY], [1000, 1000]);
      // And the mix was handed them on the snapshot that wrote the row, and on no other.
      assert.deepEqual(
        world.heard.slice(-5).map(({ bells }) => bells?.bells.length ?? 0),
        [1, 0, 5, 0, 7]
      );
    } finally {
      world.chart.destroy();
    }
  });
});
