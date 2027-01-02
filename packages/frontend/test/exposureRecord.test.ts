/**
 * The exposure record (#623) — docs/ui-ux.md §3 and §10.
 *
 * §3: "when a unit crosses into the red band, the meter flashes once and the
 * contact log records it. Players must be able to answer *why did they find
 * me?* after the fact." §10: "post-match analysis of *when did they hear me*
 * is a real activity this game should support."
 *
 * Both halves are rows, so what this file holds is what a row is allowed to
 * *claim* — the rule `missionPanel.test.ts` and `matchFeeds.test.ts` are
 * written to. The pixels stay the screenshot gates in
 * docs/graphics-standards.md, and the flash is already there.
 *
 * The renderer is booted for real against the canned match and only the two
 * rasterisers are stand-ins, exactly as `rendererSmoke.test.ts` does it.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  Faction,
  ObjectiveStatus,
  PERSISTENCE,
  PROLOGUE_SORROWGATE_HEADER,
  ResolutionTier,
  SelfEventKind,
  SIM,
  type EchoSnapshot,
  type ExposureReport,
} from '@echoes/shared';
import { createHost, HeadlessApplication, type StubElement } from './support/headless.ts';
import { cannedMap, cannedNodes, cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';
import {
  EchoRenderer,
  type ContactLogEntry,
  type RendererCallbacks,
} from '../src/game/EchoRenderer.ts';
import { detail } from '../src/game/ContactLog.tsx';

const ECHO_STEP_TICKS = SIM.TICK_HZ / SIM.ECHO_HZ;

interface Booted {
  chart: EchoRenderer;
  rows: ContactLogEntry[];
  /** Feed one Echo snapshot, at the tick the Echo pass would have sent it. */
  send(step: number, patch: Partial<EchoSnapshot>): void;
  teardown(): void;
}

/**
 * Boot the chart alone — no conn view, because nothing here draws the world.
 *
 * The callbacks are a proxy for the same reason `support/rendererSmoke.ts` uses
 * one: the interface is a list of notifications with no return values, so a
 * hand-written double adds nothing but a maintenance burden. Contact rows are
 * pulled out of it because they are the whole subject.
 */
async function boot(): Promise<Booted> {
  const app = new HeadlessApplication();
  const host: StubElement = createHost(1280, 720);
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
  await chart.init(host as unknown as HTMLElement);
  chart.setTerrain(cannedTerrain());
  chart.setMap(cannedMap());
  chart.setNodes(cannedNodes());
  chart.setIdentity(0, Faction.Bathyarch);

  return {
    chart,
    rows,
    send: (step, patch) => {
      // Contacts, marks, hazards and the canned self-events are stripped, and
      // each test puts back only what it is about. The others write their own rows
      // on their own rules (§10, "an entry is written when a contact is first
      // heard and again whenever its tier changes"), and leaving them in would
      // make every assertion here a count of somebody else's feed — the canned
      // match is replayed once per Echo step, so its own events would arrive
      // again on every one of them.
      chart.applySnapshot({
        ...cannedSnapshot(step * ECHO_STEP_TICKS),
        contacts: [],
        marks: [],
        hazards: [],
        selfEvents: [],
        ...patch,
      });
    },
    teardown: () => chart.destroy(),
  };
}

const exposureAt = (tier: ResolutionTier, trackedCount = 1): ExposureReport => ({
  tier,
  trackedCount,
});

/** Every row the log was handed, in order, by label. */
const labels = (rows: ContactLogEntry[]): string[] => rows.map((row) => row.label);

/** How many Echo snapshots a tier must hold for before the log claims it. */
const SETTLE_STEPS = PERSISTENCE.EXPOSURE_SETTLE_S * SIM.ECHO_HZ;

describe('a hull in a line its own commander raised (#2657)', () => {
  it('is said to be in it, and not under fire, and neither news swallows the other', async () => {
    // docs/mission-standing-wave.md §4: two Corvettes died beside the Spires they had raised, and
    // the log said they were under fire, with nobody in the water to shoot at them.
    const world = await boot();
    try {
      world.rows.length = 0;
      const line = { kind: SelfEventKind.Damaged, unitId: 11, ownLine: true } as const;
      const gun = { kind: SelfEventKind.Damaged, unitId: 11 } as const;
      world.send(1, { selfEvents: [line] });
      world.send(2, { selfEvents: [gun] });
      world.send(3, { selfEvents: [line] });
      assert.deepEqual(labels(world.rows), ['Corvette in your own line', 'Corvette under fire']);
    } finally {
      world.teardown();
    }
  });
});

describe('the red-band crossing row', () => {
  it('names the hull that crossed, and is focusable', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      world.send(1, {
        // Unit 11 is the canned Corvette. The row must be about *it* and not
        // about the fleet: `peakSig` is a max, and the whole reason this is a
        // server event is that a max cannot say which hull moved (#623).
        selfEvents: [{ kind: SelfEventKind.WentLoud, unitId: 11 }],
      });

      assert.equal(world.rows.length, 1, 'one event, one row');
      const row = world.rows[0]!;
      assert.match(row.label, /went loud$/, 'the row states what happened');
      assert.match(row.label, /^Corvette /, 'and names the hull it happened to');
      assert.equal(row.tier, ResolutionTier.Silent, 'own-force rows sit under the `---` tier');
      assert.ok(row.focusX !== undefined && row.focusY !== undefined, 'a hull is a place');
      // The hull is the player's own, so its range is fact: §10 prints it
      // exact and untilded (`1,050 m`), never as a contact's `~1,100 m` (#1937).
      assert.ok(row.rangeM !== undefined, 'the row measures the hull from the scope anchor');
      assert.equal(
        detail(row)[1],
        `${Math.round(row.rangeM).toLocaleString('en-US')} m`,
        'an own-force row prints its range exact'
      );
    } finally {
      world.teardown();
    }
  });

  it('writes one row per hull, not one for the loudest', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      world.send(1, {
        selfEvents: [
          { kind: SelfEventKind.WentLoud, unitId: 11 },
          { kind: SelfEventKind.WentLoud, unitId: 13 },
        ],
      });
      // The defect a client-side edge detector on `peakSig` would have had:
      // the second hull is quieter than the first, so the bar never moves for
      // it and its crossing would have gone unrecorded.
      assert.equal(world.rows.length, 2);
      assert.match(world.rows[0]!.label, /^Corvette /);
      assert.match(world.rows[1]!.label, /^Harvester /);
    } finally {
      world.teardown();
    }
  });
});

describe('the passive exposure rows', () => {
  it('records being heard, and being lost again, once each', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      // Held for the settle window and one step past it.
      for (let step = 1; step <= SETTLE_STEPS + 2; step++) {
        world.send(step, { exposure: exposureAt(ResolutionTier.Bearing) });
      }
      assert.deepEqual(labels(world.rows), ['they have your bearing'], 'one row, not one per tick');

      for (let step = SETTLE_STEPS + 3; step <= SETTLE_STEPS * 2 + 5; step++) {
        world.send(step, { exposure: exposureAt(ResolutionTier.Silent, 0) });
      }
      assert.deepEqual(labels(world.rows), ['they have your bearing', 'they lost you']);
    } finally {
      world.teardown();
    }
  });

  it('says nothing about who, where, or how far', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      for (let step = 1; step <= SETTLE_STEPS + 2; step++) {
        world.send(step, { exposure: exposureAt(ResolutionTier.Track, 3) });
      }
      const row = world.rows[0]!;
      // §10.5's rule holding on the one channel that points the other way: the
      // report is a tier and a count, so a row that carried a bearing or a
      // range would be inventing a listener the Echo Layer never resolved.
      assert.equal(row.label, 'they have you tracked');
      assert.equal(row.bearingDeg, undefined);
      assert.equal(row.rangeM, undefined);
      assert.equal(row.focusX, undefined);
      assert.ok(!/\d/.test(row.label), 'and never the count, which the TRACKED label carries live');
    } finally {
      world.teardown();
    }
  });

  it('prints no detail on any of its five rows, as §10 prints them', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      let step = 1;
      for (const tier of [
        ResolutionTier.Contact,
        ResolutionTier.Bearing,
        ResolutionTier.Classification,
        ResolutionTier.Track,
        ResolutionTier.Silent,
      ]) {
        for (let held = 0; held <= SETTLE_STEPS + 1; held++, step++) {
          world.send(step, { exposure: exposureAt(tier, tier === ResolutionTier.Silent ? 0 : 1) });
        }
      }
      assert.deepEqual(labels(world.rows), [
        'you were heard',
        'they have your bearing',
        'they have you classified',
        'they have you tracked',
        'they lost you',
      ]);
      // §10's sample row is `T+04:02  ---  they have your bearing` and no
      // more. The report never had a bearing to be unknown: `bearing unknown`
      // is what a Tier-1 contact prints, whose bearing exists but was not
      // resolved (#1966).
      for (const row of world.rows) assert.deepEqual(detail(row), [], row.label);
    } finally {
      world.teardown();
    }
  });

  it('ignores a tier that does not hold, so a hull on a threshold writes nothing', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      // The failure mode the settle window exists for: the Echo pass recomputes
      // the tier from scratch at 5 Hz, so a hull parked on a detection
      // threshold flickers at exactly that rate. §10 — "not every 5 Hz tick,
      // which would bury the events that matter".
      for (let step = 1; step <= SETTLE_STEPS * 4; step++) {
        world.send(step, {
          exposure: exposureAt(
            step % 2 === 0 ? ResolutionTier.Contact : ResolutionTier.Silent,
            step % 2
          ),
        });
      }
      assert.deepEqual(labels(world.rows), [], 'neither side of the flicker ever settles');
    } finally {
      world.teardown();
    }
  });

  it('records each tier it settles on as the exposure deepens', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      let step = 1;
      for (const tier of [
        ResolutionTier.Contact,
        ResolutionTier.Bearing,
        ResolutionTier.Classification,
      ]) {
        for (let held = 0; held <= SETTLE_STEPS + 1; held++, step++) {
          world.send(step, { exposure: exposureAt(tier) });
        }
      }
      assert.deepEqual(labels(world.rows), [
        'you were heard',
        'they have your bearing',
        'they have you classified',
      ]);
    } finally {
      world.teardown();
    }
  });

  it('leaves the ping row alone — a ping is an event, not a tier', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      // Active sonar arrives as its own self-event with its own row, and does
      // not wait on the settle window: the exposure it announces is a fact
      // about one instant, and the tier it may or may not leave behind is a
      // different claim.
      //
      // Bearing 0 deliberately — due +x, which is 90 degrees on the compass the
      // log prints. It is a real bearing and a falsy number, so a guard written
      // on truthiness rather than on `undefined` loses the row entirely.
      world.send(1, {
        selfEvents: [{ kind: SelfEventKind.Exposed, unitId: 11, bearing: 0 }],
        exposure: exposureAt(ResolutionTier.Track, 1),
      });
      assert.deepEqual(labels(world.rows), ['you were pinged']);
      assert.equal(world.rows[0]!.bearingDeg, 90, 'at the fidelity sent: a bearing, no range');
      assert.equal(world.rows[0]!.rangeM, undefined);
    } finally {
      world.teardown();
    }
  });
});

describe('the ping row, with one bearing per ping (#1290)', () => {
  it('writes one row with no bearing for a tick that carries none', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      // A fallback the server no longer sends (#1300). These hulls are told
      // they were lit, once, as the mix strikes once for them, and the row
      // says no more than the events did: no bearing was sent.
      world.send(1, {
        selfEvents: [
          { kind: SelfEventKind.Exposed, unitId: 11 },
          { kind: SelfEventKind.Exposed, unitId: 12 },
        ],
        exposure: exposureAt(ResolutionTier.Track, 1),
      });
      assert.deepEqual(labels(world.rows), ['you were pinged']);
      assert.equal(world.rows[0]!.bearingDeg, undefined, 'the log prints "bearing unknown"');
    } finally {
      world.teardown();
    }
  });

  it('writes only the bearing row on a tick that carries the bearing', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      // The bearing last, as the server may send it: it rides on whichever
      // lit hull is nearest, wherever that falls in the list.
      world.send(1, {
        selfEvents: [
          { kind: SelfEventKind.Exposed, unitId: 12 },
          { kind: SelfEventKind.Exposed, unitId: 11, bearing: Math.PI },
        ],
        exposure: exposureAt(ResolutionTier.Track, 1),
      });
      assert.deepEqual(labels(world.rows), ['you were pinged']);
      assert.equal(world.rows[0]!.bearingDeg, 270);
    } finally {
      world.teardown();
    }
  });
});

describe("the Sounder's call, for a player with the sound off (#2231)", () => {
  it('keeps the flight at the arch for the first call but warns it away on the return', async () => {
    const world = await boot();
    try {
      const station = (status: ObjectiveStatus) =>
        world.chart.setMissionMarkers({
          missionId: PROLOGUE_SORROWGATE_HEADER.id,
          tick: 0,
          objectives: [{ id: 'station', text: 'Hold', markerId: 'arch', status }],
          markers: [
            { id: 'arch', name: 'The arch', label: 'The arch', x: 1000, y: 1000, radiusM: 350 },
          ],
          locks: [],
          held: [],
          sigBudget: 20,
          debtS: 0,
        });
      station(ObjectiveStatus.Pending);
      for (let step = 1; step <= SETTLE_STEPS + 1; step++) {
        world.send(step, { exposure: exposureAt(ResolutionTier.Track) });
      }
      assert.match(world.rows[0]!.label, /tracked.*quiet/);
      world.send(SETTLE_STEPS + 2, {
        selfEvents: [{ kind: SelfEventKind.WentLoud, unitId: 12 }],
      });
      assert.match(world.rows[1]!.label, /Light Scout went loud.*diving/);
      world.rows.length = 0;
      world.send(SETTLE_STEPS + 3, { sounderCall: true });
      station(ObjectiveStatus.Met);
      world.send(SETTLE_STEPS + 4, { sounderCall: true });
      assert.deepEqual(labels(world.rows), [
        'something is coming — hold at the arch',
        'something is coming — get clear',
      ]);
      for (const row of world.rows) {
        assert.equal(row.focusX, undefined);
        assert.deepEqual(detail(row), ['bearing unknown']);
      }
    } finally {
      world.teardown();
    }
  });

  it('writes one row, which says what to do and gives nothing away', async () => {
    const world = await boot();
    try {
      world.rows.length = 0;
      world.send(1, { sounderCall: true });
      world.send(2, {});
      assert.deepEqual(labels(world.rows), ['something is coming — get clear']);
      const row = world.rows[0]!;
      assert.equal(row.tier, ResolutionTier.Silent, 'it is no detection');
      assert.equal(row.focusX, undefined, 'there is nowhere to send the camera');
      // docs/audio-direction.md §5: nothing of where, how far or what.
      assert.deepEqual(detail(row), ['bearing unknown']);
    } finally {
      world.teardown();
    }
  });
});
