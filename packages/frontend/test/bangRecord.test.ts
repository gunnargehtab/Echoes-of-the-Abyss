/**
 * What the log says of an own mine or charge going off (#2512) — docs/ui-ux.md §5 and §11.
 *
 * The sound is one bang however many went, and says neither which nor how many. So the row
 * does, and it is all a player who hears nothing has of one that no hull was near.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ORDNANCE, OrdnanceKind, type OwnOrdnance } from '@echoes/shared';
import { quietChart } from './support/quietChart.ts';

const RINGS: Partial<Record<OrdnanceKind, number>> = {
  [OrdnanceKind.Mine]: ORDNANCE.MINE.SIG_DETONATION,
  [OrdnanceKind.DepthCharge]: ORDNANCE.DEPTH_CHARGE.SIG_DETONATION,
};
const gone = (id: number, kind: OrdnanceKind, x = 1200, y = 800): OwnOrdnance => ({
  id,
  kind,
  x,
  y,
  depth: 600,
  heading: 0,
  sig: RINGS[kind] ?? 100,
  remainingS: 0,
});

describe('an own mine or charge going off, in the log (§5)', () => {
  it('names it and goes to where it was, and says it once', async () => {
    const world = await quietChart();
    try {
      world.send(1, { ordnance: [] });
      world.rows.length = 0;
      const mine = gone(1, OrdnanceKind.Mine);
      world.send(2, { ordnance: [mine] });
      // It rings through the snapshots after it, and another goes off beside it.
      world.send(3, { ordnance: [mine, gone(2, OrdnanceKind.DepthCharge, 2000, 900)] });
      world.send(4, { ordnance: [] });
      assert.deepEqual(
        world.rows.map(({ label, focusX, focusY, own }) => [label, focusX, focusY, own]),
        [
          ['Mine went off', 1200, 800, true],
          ['Depth Charge went off', 2000, 900, true],
        ]
      );
      assert.ok(world.rows.every((row) => row.rangeM !== undefined));
      // And each of them was handed to the mix on the snapshot that wrote its row.
      assert.deepEqual(
        world.heard.slice(-4).map((frame) => frame.bangs!.length),
        [0, 1, 1, 0]
      );
    } finally {
      world.chart.destroy();
    }
  });

  it('is one row for all of a kind that go on one snapshot, in the middle of them', async () => {
    const world = await quietChart();
    try {
      world.send(1, { ordnance: [] });
      world.rows.length = 0;
      world.send(2, {
        ordnance: [
          gone(1, OrdnanceKind.Mine, 1000, 800),
          gone(2, OrdnanceKind.Mine, 1100, 800),
          gone(3, OrdnanceKind.Mine, 1500, 1100),
          gone(4, OrdnanceKind.DepthCharge, 3000, 900),
          gone(5, OrdnanceKind.DepthCharge, 3200, 900),
        ],
      });
      assert.deepEqual(
        world.rows.map(({ label, focusX, focusY }) => [label, focusX, focusY]),
        [
          ['3 mines went off', 1200, 900],
          ['2 depth charges went off', 3100, 900],
        ]
      );
    } finally {
      world.chart.destroy();
    }
  });

  it('says it again of a rematch’s piece that has a spent one’s id', async () => {
    const world = await quietChart();
    try {
      world.send(1, { ordnance: [gone(1, OrdnanceKind.Mine)] });
      world.chart.resetForNewMatch();
      world.rows.length = 0;
      world.send(1, { ordnance: [gone(1, OrdnanceKind.Mine)] });
      assert.deepEqual(
        world.rows.map(({ label }) => label),
        ['Mine went off']
      );
    } finally {
      world.chart.destroy();
    }
  });

  it('says nothing of a torpedo, a decoy or a live piece', async () => {
    const world = await quietChart();
    try {
      world.send(1, { ordnance: [] });
      world.rows.length = 0;
      const live = { ...gone(1, OrdnanceKind.Mine), sig: ORDNANCE.MINE.SIG_ARMED };
      const [torpedo, decoy] = [OrdnanceKind.Torpedo, OrdnanceKind.Noisemaker];
      world.send(2, { ordnance: [live, gone(2, torpedo), gone(3, decoy)] });
      // Swept, or run out: it only leaves.
      world.send(3, { ordnance: [] });
      assert.deepEqual(world.rows, []);
    } finally {
      world.chart.destroy();
    }
  });
});
