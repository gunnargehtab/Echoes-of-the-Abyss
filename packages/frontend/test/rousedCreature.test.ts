/**
 * A creature that has turned, on the chart — docs/bestiary.md §3, "The turn"
 * (#2235), through the real renderer.
 *
 * docs/audio-direction.md §11 makes an audible fact with no visual half a bug, so
 * the row, the mark and what the mix is handed are held to one rule here. What the
 * mix makes of it is contactMixer.test.ts and contactThump.test.ts.
 */
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import type { Container, Graphics } from 'pixi.js';
import { DRIFT, FaunaSpecies, ResolutionTier, SIM, type Contact } from '@echoes/shared';
import type { ContactAudioFrame } from '../src/audio/contactMixer.ts';
import { ROUSED_WAIT } from '../src/audio/contactVoice.ts';
import type { ContactLogEntry } from '../src/game/EchoRenderer.ts';
import { FAUNA_COLOR, TIER_STYLE } from '../src/game/palette.ts';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { boot } from './support/rendererSmoke.ts';

const ECHO_TICKS = SIM.TICK_HZ / SIM.ECHO_HZ;
const ID = 950;

/** The chart with one creature on it, on a clock the test holds. */
async function water() {
  const world = await boot();
  const real = performance.now.bind(performance);
  let skew = 0;
  const clock = mock.method(performance, 'now', () => real() + skew);
  let tick = 360;
  world.frame(3);
  return {
    /** `seconds` on, one snapshot with the creature as `over` has it, or without it. */
    after(seconds: number, over: Partial<Contact> | null): void {
      skew += seconds * 1000;
      tick += Math.max(ECHO_TICKS, seconds * SIM.TICK_HZ);
      const snapshot = cannedSnapshot(tick);
      const creature: Contact = {
        id: ID,
        tier: ResolutionTier.Classification,
        x: 2000,
        y: 2000,
        depth: 900,
        fauna: FaunaSpecies.Draymaw,
        tick,
        ...over,
      };
      snapshot.contacts = over === null ? [] : [creature];
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
    },
    wait(seconds: number): void {
      skew += seconds * 1000;
      world.frame(1);
    },
    rows: (): ContactLogEntry[] =>
      world.log.calls
        .filter((call) => call.name === 'onContactEvent')
        .map((call) => call.args[0] as ContactLogEntry)
        .filter((row) => row.label.includes('roused')),
    /** What the mix was last told of the creature. */
    told() {
      const frames = world.log.calls.filter((call) => call.name === 'onContactAudio');
      const frame = frames.at(-1)!.args[0] as ContactAudioFrame;
      return frame.entries.find((entry) => entry.id === ID);
    },
    /** The alpha its hackles are drawn at, or null where there are none. */
    hackles(): number | null {
      const overlay = world.app.stage.children[0] as Container;
      const symbol = (overlay.children[5] as Container).children.at(-1) as Graphics;
      const stroke = symbol.context.instructions.find(
        ({ action, data }) =>
          action === 'stroke' && (data.style as { color: number }).color === FAUNA_COLOR
      );
      return stroke === undefined ? null : (stroke.data.style as { alpha: number }).alpha;
    },
    teardown(): void {
      clock.mock.restore();
      world.teardown();
    },
  };
}

describe('a creature that has turned (docs/bestiary.md §3)', () => {
  it('is a row, a voice and a mark, and none of them says on whom', async () => {
    const chart = await water();
    try {
      chart.after(0, {});
      chart.wait(1);
      assert.deepEqual(chart.rows(), []);
      assert.equal(chart.told()!.roused, undefined);
      assert.equal(chart.hackles(), null, 'a creature at rest has its hackles down');

      chart.after(0.2, { roused: true });
      const [row, ...others] = chart.rows();
      assert.equal(others.length, 0);
      assert.equal(row!.label, 'Draymaw roused — after a noise');
      assert.equal(row!.tier, ResolutionTier.Classification);
      assert.ok(row!.bearingDeg !== undefined && row!.focusX === 2000, 'and it says where');
      assert.ok(chart.told()!.turned && chart.told()!.roused);

      // §2: the ear before the eye, so the strokes come in behind the voice.
      chart.wait(0);
      assert.equal(chart.hackles(), null);
      for (let i = 0; i < 5; i++) chart.after(0.2, { roused: true });
      chart.wait(0);
      assert.ok(chart.hackles()! > 0.9 * TIER_STYLE[ResolutionTier.Classification].alpha);
    } finally {
      chart.teardown();
    }
  });

  it('is news once a turn, and a turn is a new one when it has lost interest between', async () => {
    const chart = await water();
    try {
      chart.after(0, { roused: true });
      for (let i = 0; i < 20; i++) chart.after(0.2, { roused: true });
      assert.equal(chart.rows().length, 1, 'a row a snapshot buries the log');
      assert.equal(chart.told()!.turned, undefined);
      assert.ok(chart.told()!.roused, 'it is still at it');

      // Lets go of what it bit, and takes hold of the next.
      chart.after(1, {});
      assert.equal(chart.told()!.roused, undefined);
      chart.after(1, { roused: true });
      assert.equal(chart.rows().length, 1);
      // No news, and still a mark that comes up: §2 has it fade in behind the voice.
      // It waits as long as the thump may, which contactThump.test.ts holds.
      for (let t = 0; t < ROUSED_WAIT.LEAST_S - 1e-9; t += 0.2) chart.after(0.2, { roused: true });
      chart.wait(0);
      assert.equal(chart.hackles(), null, 'the eye had it first');
      for (let i = 0; i < 5; i++) chart.after(0.2, { roused: true });
      chart.wait(0);
      assert.notEqual(chart.hackles(), null);

      for (let i = 0; i <= DRIFT.COOL_AFTER_S; i++) chart.after(1, {});
      chart.after(1, { roused: true });
      assert.equal(chart.rows().length, 2);
    } finally {
      chart.teardown();
    }
  });

  it('is told again of one that went unclassified for as long as that', async () => {
    // Under Tier 3 the server says nothing of it, so whether it lost interest is not
    // known. §3 would have a turn told twice before one that was never told.
    const chart = await water();
    try {
      const under = { tier: ResolutionTier.Bearing };
      chart.after(0, { roused: true });
      for (let i = 0; i < DRIFT.COOL_AFTER_S - 5; i++) chart.after(1, under);
      chart.after(1, { roused: true });
      assert.equal(chart.rows().length, 1, 'inside the 30 s it is the same turn');
      for (let i = 0; i <= DRIFT.COOL_AFTER_S; i++) chart.after(1, under);
      chart.after(1, { roused: true });
      assert.equal(chart.rows().length, 2);
      assert.ok(chart.told()!.turned, 'and the voice says it with the row');
    } finally {
      chart.teardown();
    }
  });

  it('is not said of a ghost, which is where one was', async () => {
    const chart = await water();
    try {
      for (let i = 0; i < 6; i++) chart.after(0.2, { roused: true });
      chart.wait(0);
      assert.notEqual(chart.hackles(), null);
      chart.after(1, null);
      chart.wait(0);
      assert.ok(chart.told() !== undefined, 'the ghost itself is still on the chart');
      assert.equal(chart.told()!.roused, undefined);
      assert.equal(chart.hackles(), null);
    } finally {
      chart.teardown();
    }
  });

  it('is nothing below Tier 3, whatever the payload carries', async () => {
    // The server never sends it there. Said anyway, it would tell a creature from a
    // hull at the two tiers where nothing may.
    const chart = await water();
    try {
      chart.after(0, { tier: ResolutionTier.Bearing, roused: true });
      chart.wait(1);
      assert.deepEqual(chart.rows(), []);
      assert.equal(chart.told()!.roused, undefined);
      assert.equal(chart.hackles(), null);
    } finally {
      chart.teardown();
    }
  });
});
