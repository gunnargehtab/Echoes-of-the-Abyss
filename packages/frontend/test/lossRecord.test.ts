/**
 * What the screen says of a loss (#2233) — docs/ui-ux.md §5, §10 and §11.
 *
 * The cue is one sound however many went, and names nothing. So every fact of it is
 * here: which hull, what took it where the player may be told, and where. The chart is
 * booted for real against the canned match, as `exposureRecord.test.ts` does it.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Graphics } from 'pixi.js';
import {
  Faction,
  LossCause,
  ResolutionTier,
  SelfEventKind,
  SIM,
  StructureKind,
  UnitKind,
  type EchoSnapshot,
  type Loss,
  type SelfEvent,
} from '@echoes/shared';
import { createHost, HeadlessApplication } from './support/headless.ts';
import { cannedMap, cannedNodes, cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';
import {
  EchoRenderer,
  type ContactLogEntry,
  type RendererCallbacks,
} from '../src/game/EchoRenderer.ts';

const STEP = SIM.TICK_HZ / SIM.ECHO_HZ;

async function boot() {
  const app = new HeadlessApplication();
  const rows: ContactLogEntry[] = [];
  const callbacks = new Proxy(
    {},
    {
      get:
        (_target, property) =>
        (...args: unknown[]): void => {
          if (property === 'onContactEvent') rows.push(args[0] as ContactLogEntry);
        },
    }
  ) as RendererCallbacks;
  const chart = new EchoRenderer(callbacks, app.asApplication());
  await chart.init(createHost(1280, 720) as unknown as HTMLElement);
  chart.setTerrain(cannedTerrain());
  chart.setMap(cannedMap());
  chart.setNodes(cannedNodes());
  chart.setIdentity(0, Faction.Bathyarch);
  // The canned match with every other writer of rows taken out of it.
  const quiet = (step: number): EchoSnapshot => ({
    ...cannedSnapshot(step * STEP),
    contacts: [],
    marks: [],
    selfEvents: [],
    exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
  });
  return {
    chart,
    rows,
    send: (step: number, selfEvents: SelfEvent[] = []) =>
      chart.applySnapshot({ ...quiet(step), selfEvents }),
    /** Every stroke on the scope's overlay that is two lines crossed. */
    crosses(): number {
      app.frame();
      const { minimapOverlayG } = chart as unknown as { minimapOverlayG: Graphics };
      return minimapOverlayG.context.instructions.filter((instruction) => {
        if (instruction.action !== 'stroke') return false;
        const steps = (instruction.data as { path: { instructions: { action: string }[] } }).path
          .instructions;
        return steps.map(({ action }) => action).join() === 'moveTo,lineTo,moveTo,lineTo';
      }).length;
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

  it('marks the place on the scope with a cross for each', async () => {
    const world = await boot();
    try {
      world.send(1);
      assert.equal(world.crosses(), 0);
      world.send(2, [lost({ kind: UnitKind.Corvette }, 901), lost({ kind: UnitKind.Reed }, 902)]);
      assert.equal(world.crosses(), 2);
    } finally {
      world.chart.destroy();
    }
  });
});
