/**
 * What the screen says of a vent, and what it hands the mix (#2234) — docs/ui-ux.md §5,
 * §10 and §11, and docs/audio-direction.md §4, "An eruption".
 *
 * `ventWatch.test.ts` holds which vents are the player's business. This holds that the
 * chart asks it, says the answer as a row a player can act on, and puts each sound where
 * the vent is on the picture.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HAZARDS, HazardPhase, UnitKind, type HazardState, type OwnUnit } from '@echoes/shared';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { quietChart } from './support/quietChart.ts';
import { BURST_EARSHOT_M } from '../src/audio/eruption.ts';

const { WARNING_S, ACTIVE_S } = HAZARDS.ERUPTION;
const [first] = cannedSnapshot().units;

const hull = (id: number, x: number, y: number): OwnUnit => ({
  ...first!,
  id,
  kind: UnitKind.Harvester,
  x,
  y,
});
const vent = (x: number, y: number, over: Partial<HazardState> = {}): HazardState => ({
  id: 1,
  kind: 'geothermal-eruption',
  x,
  y,
  radiusM: 700,
  phase: HazardPhase.Warning,
  progress: 0,
  remainingS: WARNING_S,
  ...over,
});
const bang = (x: number, y: number): HazardState =>
  vent(x, y, { phase: HazardPhase.Active, remainingS: ACTIVE_S });

describe('a vent, on the screen and in the ear', () => {
  it('names the hull over it and the time it has, and goes to the hull', async () => {
    const { chart, rows, send } = await quietChart();
    try {
      const units = [hull(1, 1500, 1500)];
      send(1, { units, hazards: [vent(1300, 1500, { phase: HazardPhase.Dormant })] });
      rows.length = 0;
      send(2, { units, hazards: [vent(1300, 1500)] });
      send(3, { units, hazards: [vent(1300, 1500, { progress: 0.01 })] });
      send(4, { units, hazards: [bang(1300, 1500)] });
      assert.deepEqual(
        rows.map((row) => row.label),
        [
          `Harvester over a waking vent — ${WARNING_S} s to clear`,
          'Harvester caught in an eruption',
        ]
      );
      for (const row of rows) {
        assert.deepEqual([row.focusX, row.focusY, row.own], [1500, 1500, true]);
      }
    } finally {
      chart.destroy();
    }
  });

  it('starts a new match with no memory of the last one’s vents', async () => {
    const { chart, rows, send } = await quietChart();
    try {
      const over = { units: [hull(1, 1500, 1500)], hazards: [vent(1300, 1500)] };
      send(1, over);
      send(2, over);
      assert.equal(rows.length, 1);
      chart.resetForNewMatch();
      send(1, over);
      assert.equal(rows.length, 2);
    } finally {
      chart.destroy();
    }
  });

  it('counts hulls where there are several, and goes to the vent', async () => {
    const { chart, rows, send } = await quietChart();
    try {
      const units = [1, 2, 3].map((id) => hull(id, 1200 + id * 100, 1500));
      send(1, { units, hazards: [vent(1300, 1600, { phase: HazardPhase.Dormant })] });
      rows.length = 0;
      send(2, { units, hazards: [vent(1300, 1600)] });
      assert.deepEqual(
        rows.map((row) => row.label),
        [`3 hulls over a waking vent — ${WARNING_S} s to clear`]
      );
      assert.deepEqual([rows[0]!.focusX, rows[0]!.focusY], [1300, 1600]);
    } finally {
      chart.destroy();
    }
  });

  it('hands the mix the vent under a hull, on the side of the picture it is on', async () => {
    const { chart, heard, send } = await quietChart();
    try {
      // With no conn view the ear is at the map's origin, facing north: x is to the right.
      for (const [x, side] of [
        [1300, 1],
        [-1300, -1],
      ] as const) {
        heard.length = 0;
        chart.resetForNewMatch();
        const units = [hull(1, x, 100)];
        send(1, { units, hazards: [vent(x, 100, { phase: HazardPhase.Dormant })] });
        send(2, { units, hazards: [vent(x, 100)] });
        send(3, { units, hazards: [vent(x, 100, { progress: 0.5 })] });
        send(4, { hazards: [vent(x, 100, { progress: 0.6 })], units: [hull(1, x, 1000)] });
        assert.deepEqual(
          heard.map(({ vent: under }) => under && [under.progress, under.news]),
          [undefined, [0, true], [0.5, false], undefined]
        );
        assert.equal(Math.sign(heard[1]!.vent!.pan), side);
      }
    } finally {
      chart.destroy();
    }
  });

  it('hands it a burst nobody is over only from within earshot, and one under a hull always', async () => {
    const { chart, heard, send } = await quietChart();
    try {
      const far = BURST_EARSHOT_M + 100;
      const cases: [number, boolean, number | undefined][] = [
        [BURST_EARSHOT_M / 4, false, 0.75],
        [far, false, undefined],
        [far, true, 0],
      ];
      for (const [x, over, near] of cases) {
        chart.resetForNewMatch();
        const units = over ? [hull(1, x, 0)] : [];
        send(1, { units, hazards: [vent(x, 0, { progress: 0.99 })] });
        send(2, { units, hazards: [bang(x, 0)] });
        const { bursts } = heard.at(-1)!;
        // East of the ear, which faces north: every one of them is to the right.
        assert.deepEqual(
          bursts?.map((burst) => [burst.near, burst.caught, Math.sign(burst.pan)]),
          near === undefined ? [] : [[near, over, 1]],
          `${x} m off, ${over ? 'over a hull' : 'over nobody'}`
        );
      }
    } finally {
      chart.destroy();
    }
  });
});
