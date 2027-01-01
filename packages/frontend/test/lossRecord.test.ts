/**
 * What the screen says of a loss (#2233) — docs/ui-ux.md §5, §10 and §11.
 *
 * The cue is one sound however many went, and names nothing. So every fact of it is
 * here: which hull, what took it where the player may be told, and where.
 */
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import type { Graphics } from 'pixi.js';
import {
  LossCause,
  SelfEventKind,
  StructureKind,
  UnitKind,
  type Loss,
  type SelfEvent,
} from '@echoes/shared';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { quietChart } from './support/quietChart.ts';

async function boot() {
  const { app, chart, rows, send } = await quietChart();
  return {
    chart,
    rows,
    send: (step: number, selfEvents: SelfEvent[] = []) => send(step, { selfEvents }),
    /** Where on the scope every stroke of its overlay stands that is two lines crossed. */
    crosses(): [number, number][] {
      app.frame();
      const { minimapOverlayG } = chart as unknown as { minimapOverlayG: Graphics };
      return minimapOverlayG.context.instructions.flatMap((instruction) => {
        if (instruction.action !== 'stroke') return [];
        type Step = { action: string; data: number[] };
        const steps = (instruction.data as { path: { instructions: Step[] } }).path.instructions;
        if (steps.map(({ action }) => action).join() !== 'moveTo,lineTo,moveTo,lineTo') return [];
        const [from, to] = [steps[0]!.data, steps[1]!.data];
        return [[(from[0]! + to[0]!) / 2, (from[1]! + to[1]!) / 2]];
      });
    },
  };
}

/** A loss as the server tells it. The id is of something no list has, which is the point. */
const lost = (loss: Partial<Loss>, unitId = 900): SelfEvent => ({
  kind: SelfEventKind.Lost,
  unitId,
  loss: { x: 1200, y: 800, ...loss },
});

describe('a loss, on the screen (§5, §10)', () => {
  it('names the hull or the building, and what took it, and goes to where it was', async () => {
    const world = await boot();
    try {
      world.send(1);
      world.rows.length = 0;
      world.send(2, [
        lost({ kind: UnitKind.Corvette }, 901),
        lost({ structure: StructureKind.Refinery }, 902),
        lost({ kind: UnitKind.Harvester, cause: LossCause.Eruption }, 903),
      ]);
      assert.deepEqual(
        world.rows.map((row) => row.label),
        ['Corvette lost', 'Nodule Refinery lost', 'Harvester lost — eruption']
      );
      for (const row of world.rows) {
        assert.deepEqual([row.focusX, row.focusY, row.own], [1200, 800, true]);
        assert.ok(row.rangeM !== undefined && row.bearingDeg !== undefined);
      }
    } finally {
      world.chart.destroy();
    }
  });

  it('calls a hull what its card did, so the row says which of several is gone (§9, #2600)', async () => {
    const { chart, rows, send } = await quietChart();
    try {
      const units = cannedSnapshot().units.slice(0, 2);
      const [sower, tender] = units.map((unit, i) => ({
        ...unit,
        kind: UnitKind.Harvester,
        callsign: ['Sower', 'Tender Two'][i]!,
      }));
      send(1, { units: [sower!, tender!] });
      rows.length = 0;
      const loss = { kind: UnitKind.Harvester, cause: LossCause.Crush };
      send(2, { units: [tender!], selfEvents: [lost(loss, sower!.id)] });
      assert.deepEqual(
        rows.map(({ label }) => label),
        ['Sower lost — crushed']
      );
    } finally {
      chart.destroy();
    }
  });

  it('has a word for every cause', async () => {
    const world = await boot();
    try {
      const causes = Object.values(LossCause).filter(
        (each): each is LossCause => typeof each === 'number'
      );
      world.send(1);
      world.rows.length = 0;
      world.send(
        2,
        causes.map((cause, i) => lost({ kind: UnitKind.Corvette, cause }, 900 + i))
      );
      assert.equal(world.rows.length, causes.length);
      const words = new Set(world.rows.map((row) => row.label));
      assert.equal(words.size, causes.length, 'and no two the same');
      for (const label of words) {
        assert.match(label, /^Corvette lost — [a-z ]+$/);
        assert.doesNotMatch(label, /undefined/);
      }
    } finally {
      world.chart.destroy();
    }
  });

  it('marks the place on the scope with a cross for each, for eight seconds', async () => {
    let now = 50_000;
    const clock = mock.method(performance, 'now', () => now);
    const world = await boot();
    try {
      world.send(1);
      assert.deepEqual(world.crosses(), []);
      world.send(2, [
        lost({ kind: UnitKind.Corvette }, 901),
        lost({ kind: UnitKind.Reed, x: 2400, y: 3200 }, 902),
      ]);
      const [near, far] = world.crosses();
      // The scope is the map drawn small, so the two stand as the two places do.
      const pxPerM = near![0] / 1200;
      assert.ok(pxPerM > 0);
      const [x, y] = [far![0] / pxPerM, far![1] / pxPerM];
      assert.ok(Math.abs(near![1] / pxPerM - 800) < 1, `${near![1] / pxPerM} m down, not 800`);
      assert.ok(Math.abs(x - 2400) < 1 && Math.abs(y - 3200) < 1, `at ${x}, ${y}, not 2400, 3200`);

      now += 7_900;
      assert.equal(world.crosses().length, 2);
      now += 200;
      assert.deepEqual(world.crosses(), []);
    } finally {
      world.chart.destroy();
      clock.mock.restore();
    }
  });

  it('starts a new match with no crosses of the last one on the scope', async () => {
    const world = await boot();
    try {
      world.send(1);
      world.send(2, [lost({ kind: UnitKind.Corvette })]);
      assert.equal(world.crosses().length, 1);
      world.chart.resetForNewMatch();
      world.send(1);
      assert.deepEqual(world.crosses(), []);
    } finally {
      world.chart.destroy();
    }
  });
});
