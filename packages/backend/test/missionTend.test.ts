/**
 * The Second Seeding 1, running — docs/mission-tend.md, against a live match.
 *
 * `missions.test.ts` reads the literal; this file lets the tide run. The
 * claims worth sixteen simulated minutes each:
 *
 * - **Tend cannot be failed** (§8). An untouched day resolves at 16:00 as a
 *   conclusion — the turning's reading always lands first — and is read with
 *   Marr's spent-day sentence, never as a loss. An idle plateau is not quiet
 *   enough: the sweep passes twice and files it.
 * - **The four minutes are the player's** (§6, #2587). Nothing is filed before
 *   the first pass, nor after either, so a plateau that stops, goes silent
 *   while the sweep is on the lane and works the rest of the tide comes home
 *   unfiled with every job done, wherever the day had sent its hulls. The row
 *   that asks for it says what the player's own hulls are doing, and only the
 *   card says what the sweep made of it.
 * - **A load says where it stands** (§3, #2587), and only a share counts as one.
 * - **The sweep files a working garden** (§6, §8): a tender parked on the
 *   drop lane during a pass latches *filed*, and the reading arrives with the
 *   tide — both sentences, because filed and unfiled cross with the work
 *   freely. And both passes run, the pair out of the pack's reach at the
 *   plateau's own depth (§6, #1284).
 * - **Silence stops the work** (§3; systems-echo.md §6): a carrier that goes
 *   silent mid-lift drops out of the authored floor and accrues nothing, and
 *   the cut resumes with the button. A drive cut stops it the same way (§6,
 *   #1237).
 * - **The ground stands where it stood** (§11, #1148): drawn in shapes, every
 *   seat, marker, row, garden node, creature, order and mission region of
 *   both missions on the map, Tend's and Convocation's, is pinned to the
 *   §11 region under it.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  Biome,
  DRIFT,
  FaunaSpecies,
  MARR_PLATEAU_FILED,
  MissionOutcome,
  ObjectiveStatus,
  PROPAGATION_FACTOR,
  SIM,
  TETHERJELLY_KELP_BAND,
  UnitKind,
  faunaStatsFor,
  type EchoSnapshot,
} from '@echoes/shared';
import { defineQuery, hasComponent } from 'bitecs';
import { Match } from '../src/sim/match.ts';
import { missionMapById, terrainFor } from '../src/sim/maps/index.ts';
import { SEEDING_CONVOCATION, SEEDING_TEND } from '../src/sim/missions/index.ts';
import type { MissionDefinition } from '../src/sim/missions/index.ts';
import { Pathfinder } from '../src/sim/pathfinding.ts';
import { shapeContains } from '../src/sim/terrain.ts';
import { Fauna, Health, Owner, Position, Unit } from '../src/sim/components.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const PLAYER = SEEDING_TEND.playerSlot;
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

/** On the drop lane, in the first pass's path, at the plateau's own depth. */
const ON_THE_LANE = { x: 2000, y: 2000 };
/** Inside the West Lane, where the jelly re-seat runs. */
const IN_THE_LANE = { x: 750, y: 1400 };

function tendMatch(seed: number): Match {
  const map = missionMapById(SEEDING_TEND.mapId)!;
  return new Match(map, { mission: SEEDING_TEND, fauna: false, seed });
}

const MAP = missionMapById(SEEDING_TEND.mapId)!;
const TERRAIN = terrainFor(MAP);

/**
 * The §11 region that painted the cell under a point: the last whose shape
 * holds the cell's centre. Asked of the cell, never the point, because a
 * point inside a polygon's bounds can stand in a cell the polygon does not
 * claim (terrain.ts, `shapeContains`).
 */
function regionAt(x: number, y: number): string {
  const cx = (Math.floor(x / MAP.cellM) + 0.5) * MAP.cellM;
  const cy = (Math.floor(y / MAP.cellM) + 0.5) * MAP.cellM;
  let name = '';
  for (const region of MAP.regions) {
    if (shapeContains(region, cx, cy)) name = region.note!.split(' — ')[0]!;
  }
  return name;
}

/** Stopped, and in Silent Running, for each pass and no longer: §6's times, a breath either side. */
function stillForThePasses(
  match: Match,
  tick: number,
  own: EchoSnapshot,
  silenced: Set<number>
): void {
  const passing =
    (tick >= T(10, 10) && tick <= T(10, 36)) || (tick >= T(11, 38) && tick <= T(11, 51));
  for (const unit of own.units) {
    if (passing === silenced.has(unit.id)) continue;
    if (passing) match.orderStop(PLAYER, unit.id);
    match.setSilentRunning(PLAYER, unit.id, passing);
    if (passing) silenced.add(unit.id);
    else silenced.delete(unit.id);
  }
}

/** A click on the ground: the move the client sends, which follows the floor. */
const goTo = (match: Match, eid: number, x: number, y: number): void =>
  match.orderMove(PLAYER, eid, x, y, false, TERRAIN.floorAt(x, y));

const byName = (own: EchoSnapshot, name: string): number =>
  own.units.find((unit) => unit.callsign === name)!.id;

type Point = { x: number; y: number };
const ringOf = (id: string) => SEEDING_TEND.markers.find((marker) => marker.id === id)!;

/**
 * The whole day's work, at the pace of a player who starts at once: three loads, the jellies, the
 * bread, and everybody home by 04:50, but for the watch, which stays where it worked, and for the
 * bread's tender when it is left where it was taken.
 */
function theDaysWork(
  match: Match,
  {
    watch = ringOf('west-lane'),
    bread = ringOf('landing'),
    breadHome = true,
  }: { watch?: Point; bread?: Point; breadHome?: boolean } = {}
): (tick: number, own: EchoSnapshot) => void {
  const tenders = ['Tender One', 'Tender Two', 'Tender Three'];
  const steps: [number, (own: EchoSnapshot) => void][] = [
    [
      T(0, 2),
      (own) => {
        tenders.forEach((name, i) => goTo(match, byName(own, name), 1085 + i * 40, 625));
        goTo(match, byName(own, 'Watch One'), watch.x, watch.y);
      },
    ],
    [T(2, 30), (own) => tenders.forEach((name) => goTo(match, byName(own, name), 2625, 375))],
    [T(3, 10), (own) => goTo(match, byName(own, 'Tender Three'), 2375, 375)],
    [T(3, 20), (own) => goTo(match, byName(own, 'Tender Three'), bread.x, bread.y)],
    [T(4, 20), (own) => goTo(match, byName(own, 'Tender Three'), 2625, 375)],
  ];
  if (!breadHome) steps.pop();
  return (tick, own) => {
    while (steps[0] !== undefined && tick >= steps[0][0]) steps.shift()![1](own);
  };
}

function runOut(
  match: Match,
  drive?: (tick: number, own: EchoSnapshot | undefined) => void
): {
  outcome: MissionOutcome;
  epilogue: string;
  scenes: readonly string[];
  resolvedAtTick: number;
} {
  let last: EchoSnapshot | undefined;
  for (let tick = 0; tick <= T(16, 30); tick++) {
    const own = match.update(STEP_MS)?.get(PLAYER);
    if (own !== undefined) last = own;
    drive?.(tick, last);
    match.takeMissionView();
    if (match.missionOver !== null) break;
  }
  const over = match.missionOver;
  assert.ok(over !== null, 'the tide never ended');
  return {
    outcome: over.outcome,
    epilogue: over.epilogue,
    scenes: over.scenes,
    resolvedAtTick: match.world.tick,
  };
}

describe('the tide, run out untouched — docs/mission-tend.md §8', () => {
  it('ends as a conclusion, read as a spent day and never as a loss', () => {
    const { outcome, epilogue, resolvedAtTick } = runOut(tendMatch(29));
    // The turning's terminal reading lands at fifteen-fifty whatever the day
    // did, so the count can never read zero — Tend cannot be failed.
    assert.equal(outcome, MissionOutcome.Partial, 'an untouched day read as something else');
    assert.match(epilogue, /Less came in than the bloom offered/);
    // And the sharp half of §6: a plateau that never pressed the button is
    // *not* still. The tenders idle at eighteen — the figure the hum is —
    // and the sweep's fifty is "enough to read a working garden", so a day
    // that ignored the stillness is filed. The custom is load-bearing, not
    // decorative: the reading arrives with both sentences.
    assert.match(epilogue, /The sweep heard us/, 'a plateau that never went still passed unheard');
    const closeS = resolvedAtTick / SIM.TICK_HZ;
    assert.ok(Math.abs(closeS - 16 * 60) <= 1, `the tide ended at ${closeS.toFixed(1)}s`);
  });

  it('passes unheard when the plateau goes still for both passes', () => {
    // The stillness, practised: every hull silent through each window, work
    // resumed between them — §9's day, minus the work. Unfiled is earnable,
    // or the mission's lesson would be a lie.
    const match = tendMatch(41);
    const silenced = new Set<number>();
    const { epilogue } = runOut(match, (tick, own) => {
      if (own === undefined) return;
      stillForThePasses(match, tick, own, silenced);
    });
    assert.doesNotMatch(epilogue, /The sweep heard us/, 'a still plateau was filed anyway');
  });
});

describe('the sweep — docs/mission-tend.md §6, §8', () => {
  it("runs both passes out of the pack's reach, so both happen", () => {
    // The pack below the lane pursues as shallow as about 500 m and bites
    // 160 m in three dimensions. Seated at 550 m the pair was in reach, and in
    // an idle run the pack killed both at the lane's west end before 07:00,
    // so the second pass never ran (#1284): the hull and east checks are what
    // fail there. At the plateau's own 300 m (§6) both run, each ending where
    // the sweep's ears bent it rather than on its authored point.
    const match = tendMatch(77);
    const world = match.world;
    const survey = SEEDING_TEND.parties.find((party) =>
      party.units.some((unit) => unit.tag === 'sweep-one')
    )!;
    const hulls = defineQuery([Unit, Owner, Health])(world);
    const sweep = survey.units.map((seat) => {
      const eid = hulls.find(
        (e) =>
          Owner.slot[e] === survey.slot &&
          Math.hypot(Position.x[e]! - seat.x, Position.y[e]! - seat.y) < 1
      );
      assert.ok(eid !== undefined, `${seat.tag} is seated where the literal puts it`);
      return { tag: seat.tag, eid, full: Health.hp[eid]! };
    });
    const west = new Set<string>();
    const east = new Set<string>();
    runOut(match, (tick) => {
      for (const hull of sweep) {
        if (!hasComponent(world, Health, hull.eid)) continue;
        const x = Position.x[hull.eid]!;
        if (tick < T(11, 30) && x < 1000) west.add(hull.tag);
        if (tick >= T(11, 30) && x > 2800) east.add(hull.tag);
      }
    });
    for (const hull of sweep) {
      const whole = hasComponent(world, Health, hull.eid) && Health.hp[hull.eid]! >= hull.full;
      assert.ok(whole, `${hull.tag} was hurt or lost on the lane`);
    }
    assert.deepEqual(
      [...west].sort(),
      ['sweep-one', 'sweep-two'],
      'the first pass reached the west end'
    );
    assert.deepEqual(
      [...east].sort(),
      ['sweep-one', 'sweep-two'],
      'the second pass came back east'
    );
  });

  it('files a garden that forgets itself, and the reading arrives with the tide', () => {
    // One tender is parked on the drop lane just before the first pass and
    // left there — the one sound on a charted lane. The day is read with both
    // sentences: the spent-day reading and the ledger's.
    const match = tendMatch(31);
    let tender = 0;
    const { epilogue } = runOut(match, (tick, own) => {
      if (own === undefined) return;
      if (tender === 0) {
        tender = own.units.find((u) => u.kind === UnitKind.Harvester)?.id ?? 0;
      }
      if (tender !== 0 && tick % (10 * SIM.TICK_HZ) === 0 && tick < T(8)) {
        match.orderMove(PLAYER, tender, ON_THE_LANE.x, ON_THE_LANE.y);
      }
    });
    assert.match(epilogue, /Less came in/, 'the base reading was replaced rather than appended');
    assert.match(epilogue, /The sweep heard us/, 'a working hull on the lane went unfiled');
  });

  it('names the scene it filed, and names it only when the reading is given', () => {
    // docs/campaign.md §1 (#378). The scene id is the machine-readable half of
    // the sentence above it, so the two are latched together or not at all —
    // a resolution that carried the scene without the reading would be the
    // client remembering something the player was never shown, and one that
    // gave the reading without the scene would leave *Thin Water* cold.
    const match = tendMatch(31);
    let tender = 0;
    const filed = runOut(match, (tick, own) => {
      if (own === undefined) return;
      if (tender === 0) {
        tender = own.units.find((u) => u.kind === UnitKind.Harvester)?.id ?? 0;
      }
      if (tender !== 0 && tick % (10 * SIM.TICK_HZ) === 0 && tick < T(8)) {
        match.orderMove(PLAYER, tender, ON_THE_LANE.x, ON_THE_LANE.y);
      }
    });
    assert.match(filed.epilogue, /The sweep heard us/);
    assert.deepEqual(filed.scenes, [MARR_PLATEAU_FILED]);
  });

  it('witnesses nothing on a day the sweep never heard', () => {
    // The stillness practised, as above — and a completed, quiet Tend leaves
    // the pair's later briefings exactly as they were authored. This is the
    // assertion that makes the set scene-keyed rather than mission-keyed.
    const match = tendMatch(41);
    const silenced = new Set<number>();
    const unfiled = runOut(match, (tick, own) => {
      if (own === undefined) return;
      stillForThePasses(match, tick, own, silenced);
    });
    assert.doesNotMatch(unfiled.epilogue, /The sweep heard us/);
    assert.deepEqual(unfiled.scenes, []);
  });
});

describe('the four minutes, and the row that asks for them — docs/mission-tend.md §6, §8, #2587', () => {
  /** A day, with what its stillness row said on the way and the row on its card. */
  function aDay(seed: number, still: boolean) {
    const match = tendMatch(seed);
    const work = theDaysWork(match);
    const silenced = new Set<number>();
    const said: string[] = [];
    const spoken: string[] = [];
    let last: EchoSnapshot | undefined;
    for (let tick = 0; tick <= T(16, 30) && match.missionOver === null; tick++) {
      last = match.update(STEP_MS)?.get(PLAYER) ?? last;
      spoken.push(...match.takeMissionLines().map((line) => line.text));
      if (last !== undefined) {
        work(tick, last);
        if (still) stillForThePasses(match, tick, last, silenced);
      }
      const row = match.takeMissionView()?.objectives.find(({ id }) => id === 'stillness');
      if (row === undefined || match.missionOver !== null) continue;
      const word = row.status === ObjectiveStatus.Met ? 'kept' : row.standsDown ? 'open' : 'broken';
      const until = row.endsAtTick === undefined ? '' : ` to ${row.endsAtTick / SIM.TICK_HZ}`;
      if (said.at(-1) !== word + until) said.push(word + until);
    }
    const over = match.missionOver!;
    const card = over.objectives.find(({ id }) => id === 'stillness')!;
    return { over, said, spoken, card, closeS: match.world.tick / SIM.TICK_HZ };
  }

  it('brings a day home unfiled that is still for the two passes and no longer', () => {
    const { over, said, card } = aDay(41, true);
    assert.equal(over.outcome, MissionOutcome.Complete, 'the work was not done');
    assert.match(over.epilogue, /quiet, fed, unfiled/);
    assert.doesNotMatch(over.epilogue, /The sweep heard us/);
    assert.equal(card.status, ObjectiveStatus.Met, 'the card reads the stillness as broken');
    // The call at 06:00 counts down to 10:12 and the pass to its end. Nobody calls the second.
    assert.deepEqual(said, [
      'open to 612',
      'kept to 612',
      'kept to 635',
      'kept',
      'open',
      'open to 700',
      'kept to 700',
      'kept to 710',
      'open',
    ]);
  });

  it('ends a finished day at 16:00 too, with the sentence Marr should not say aloud', () => {
    // Every row a result counts is met at 15:50, and the day used to close on the last of them.
    const { spoken, closeS } = aDay(41, true);
    assert.ok(Math.abs(closeS - 16 * 60) <= 1, `a finished day ended at ${closeS.toFixed(1)} s`);
    assert.match(spoken.at(-1) ?? '', /nobody had to be brave in it/);
  });

  it('files the same day left idle, and says so on the card and not before it', () => {
    const { over, said, card } = aDay(41, false);
    assert.equal(over.outcome, MissionOutcome.Complete, 'the work was not done');
    assert.doesNotMatch(over.epilogue, /unfiled/, 'a filed day was called unfiled');
    assert.match(over.epilogue, /^Everything the tide had in it came home.* The sweep heard us/);
    assert.notEqual(card.status, ObjectiveStatus.Met, 'the card keeps a stillness nobody kept');
    // Broken is the player's own hulls while the sweep is on the lane. Past the last pass the
    // row says nothing of what was heard, which is the ledger's to keep until the tide ends.
    assert.deepEqual(said, [
      'open to 612',
      'broken to 635',
      'open',
      'open to 700',
      'broken to 710',
      'open',
    ]);
  });

  it('hears nobody stopped and silent anywhere in the rings the day sends them to', () => {
    // The hulls rest on the rims nearest the sweep, where their own rows had sent them, and are
    // still from well before each pass to well after it. Two versions of this filed such a day
    // with its row at KEPT 5 of 5 throughout: the bread's tender, whose landing the pair lies
    // beside, and then Watch One, over half of the ring the West Lane had.
    const rim = (id: string, degrees: number) => {
      const { x, y, radiusM } = ringOf(id);
      const [a, r] = [(degrees * Math.PI) / 180, 0.98 * radiusM];
      return { x: x + r * Math.cos(a), y: y + r * Math.sin(a) };
    };
    const isStill = (tick: number) =>
      (tick >= T(9, 50) && tick <= T(10, 36)) || (tick >= T(11, 34) && tick <= T(12, 10));
    for (const [lane, landing, sentAt] of [
      [90, 180, null],
      [45, 164, null],
      [135, 155, T(10, 50)],
      [0, 196, T(11, 20)],
    ] as const) {
      const match = tendMatch(41);
      const bread = rim('landing', landing);
      const work = theDaysWork(match, {
        watch: rim('west-lane', lane),
        bread,
        breadHome: sentAt !== null,
      });
      let away = sentAt === null;
      let still = false;
      let broken = false;
      const { epilogue } = runOut(match, (tick, own) => {
        if (own === undefined) return;
        work(tick, own);
        if (!away && tick >= sentAt!) {
          goTo(match, byName(own, 'Tender Three'), bread.x, bread.y);
          away = true;
        }
        if (still !== isStill(tick)) {
          still = isStill(tick);
          for (const { id } of own.units) {
            if (still) match.orderStop(PLAYER, id);
            match.setSilentRunning(PLAYER, id, still);
          }
        }
        const row = match.missionView?.objectives.find(({ id }) => id === 'stillness');
        if (still && tick % T(0, 1) === 0 && row !== undefined && tick > T(9, 52)) {
          broken ||= row.status !== ObjectiveStatus.Met && !row.standsDown;
        }
      });
      const day = `the watch at ${lane}° of its ring, the bread at ${landing}° of its own`;
      assert.ok(!broken, `${day}: the premise, a stillness kept`);
      assert.match(epilogue, /quiet, fed, unfiled/, day);
    }
  });

  it('asks the same of the watch, which the sweep hears on the West Lane', () => {
    // Watch One resting where the jellies were: SIG 6, and about 920 m from the lane.
    const match = tendMatch(41);
    const work = theDaysWork(match);
    const tenders = new Set<number>();
    let broken = false;
    let keeping = '';
    const { epilogue } = runOut(match, (tick, own) => {
      if (own === undefined) return;
      work(tick, own);
      if (tick < T(9, 58)) return;
      for (const unit of own.units) {
        if (unit.kind !== UnitKind.Harvester || tenders.has(unit.id)) continue;
        tenders.add(unit.id);
        match.setSilentRunning(PLAYER, unit.id, true);
      }
      const row = match.missionView?.objectives.find(({ id }) => id === 'stillness');
      if (row?.status === ObjectiveStatus.Met || row?.standsDown === true) return;
      broken = true;
      keeping = `${row?.progress?.done} of ${row?.progress?.of}`;
    });
    assert.match(epilogue, /The sweep heard us/);
    assert.ok(broken, 'the row kept a stillness the watch was not part of');
    // The hull that is not still is rarely the one on the screen, so the row counts them.
    assert.equal(keeping, '3 of 5');
  });
});

describe('a load says where it stands — docs/mission-tend.md §3; docs/ui-ux.md §10.5, #2587', () => {
  it('runs, stops for a silence, waits for the hull to come back, and is aboard', () => {
    const match = tendMatch(41);
    const said: string[] = [];
    let last: EchoSnapshot | undefined;
    let tender = 0;
    const steps: [number, () => void][] = [
      [T(0, 2), () => goTo(match, tender, 1125, 625)],
      [T(1), () => match.setSilentRunning(PLAYER, tender, true)],
      [T(1, 10), () => match.setSilentRunning(PLAYER, tender, false)],
      [T(1, 20), () => match.setEngineOff(PLAYER, tender, true)],
      [T(1, 30), () => match.setEngineOff(PLAYER, tender, false)],
      [T(1, 40), () => goTo(match, tender, 2000, 625)],
      [T(2), () => goTo(match, tender, 1125, 625)],
    ];
    for (let tick = 0; tick <= T(4); tick++) {
      last = match.update(STEP_MS)?.get(PLAYER) ?? last;
      if (last !== undefined) {
        tender = byName(last, 'Tender One');
        while (steps[0] !== undefined && tick >= steps[0][0]) steps.shift()![1]();
      }
      const load = match
        .takeMissionView()
        ?.loads?.find(({ callsign }) => callsign === 'Tender One');
      if (load === undefined) continue;
      assert.equal(load.objectiveId, 'share', 'a share load is counted by no row');
      const stands = `${load.phase}${load.by === undefined ? '' : ` by ${load.by}`}`;
      if (said.at(-1) !== stands) said.push(stands);
    }
    assert.deepEqual(said, [
      'waiting',
      'working',
      'stopped by silent',
      'working',
      'stopped by drive',
      'working',
      'away',
      'working',
      'aboard',
    ]);
  });

  it('gives a row with one load its clock, and the bread the moment it is aboard', () => {
    const match = tendMatch(41);
    const work = theDaysWork(match);
    let last: EchoSnapshot | undefined;
    let clock = 0;
    let bread = 0;
    for (let tick = 0; tick <= T(4); tick++) {
      last = match.update(STEP_MS)?.get(PLAYER) ?? last;
      if (last !== undefined) work(tick, last);
      const view = match.takeMissionView();
      const row = view?.objectives.find(({ id }) => id === 'jellies');
      if (row?.endsAtTick !== undefined) clock = row.endsAtTick - tick;
      assert.ok(clock === 0 || clock <= T(1, 31), 'the clock runs longer than the work');
      if (view?.loads?.some(({ done, phase }) => done === 'Bread aboard' && phase === 'aboard')) {
        bread ||= tick;
      }
    }
    assert.ok(clock > 0, 'the jellies ran with no clock');
    // By the ovens on the way out at the start, and on the way home from the Gardens.
    assert.ok(bread > 0 && bread < T(3, 20), 'nothing said the bread was aboard');
  });

  it('counts a share load as one, and the bread as none', () => {
    const match = tendMatch(41);
    let last: EchoSnapshot | undefined;
    let sent = 0;
    let most = 0;
    let aboard = false;
    for (let tick = 0; tick <= T(1); tick++) {
      last = match.update(STEP_MS)?.get(PLAYER) ?? last;
      if (last === undefined) continue;
      const tender = byName(last, 'Tender Three');
      if (sent === 0 && tick >= T(0, 1)) {
        sent = 1;
        goTo(match, tender, 2375, 375);
      } else if (sent === 1 && tick >= T(0, 20)) {
        sent = 2;
        goTo(match, tender, 2700, 400);
      }
      const view = match.takeMissionView();
      aboard ||= view?.loads?.some(({ done }) => done === 'Bread aboard') === true;
      most = Math.max(most, view?.objectives.find(({ id }) => id === 'share')?.progress?.done ?? 0);
    }
    assert.ok(aboard, 'the bread was never picked up');
    assert.equal(most, 0, 'bread was brought home as a share of the bloom');
  });
});

describe('silence stops the work — docs/mission-tend.md §3; systems-echo.md §6', () => {
  // And a drive cut stops it as silence does (systems-echo.md §6, #1237).
  const postures = [
    {
      what: 'runs silent',
      set: (match: Match, eid: number, on: boolean) => match.setSilentRunning(PLAYER, eid, on),
    },
    {
      what: 'cuts its drive',
      set: (match: Match, eid: number, on: boolean) => match.setEngineOff(PLAYER, eid, on),
    },
  ];

  for (const { what, set } of postures) {
    it(`pauses a cut and lifts its floor while the carrier ${what}`, () => {
      // The jelly lift is the legible case: the watch scout idles at six and
      // cuts at forty-five, so the floor is visible on its own meter — and the
      // button drops it to single digits, which is §3's sentence on the wire.
      const match = tendMatch(37);
      let scout = 0;
      let cuttingSig = 0;
      let quietSig = 100;
      let resumedSig = 0;
      let toggledOn = false;
      let toggledOff = false;

      // Sampled over windows rather than at exact ticks, because the snapshot
      // lands on the Echo cadence and the cut has its own arrival time. The
      // scout is ordered in on the first snapshot; the cut needs ninety held
      // seconds, so every window below sits inside it.
      for (let tick = 0; tick <= T(3); tick++) {
        const own = match.update(STEP_MS)?.get(PLAYER);
        match.takeMissionView();
        if (own === undefined) continue;
        if (scout === 0) {
          scout = own.units.find((u) => u.kind === UnitKind.LightScout)?.id ?? 0;
          if (scout !== 0) match.orderMove(PLAYER, scout, IN_THE_LANE.x, IN_THE_LANE.y);
          continue;
        }
        const unit = own.units.find((u) => u.id === scout);
        if (unit === undefined) continue;
        if (tick >= T(1) && tick <= T(1, 15)) cuttingSig = Math.max(cuttingSig, unit.sig);
        if (tick > T(1, 15) && !toggledOn) {
          toggledOn = true;
          set(match, scout, true);
        }
        if (tick >= T(1, 35) && tick <= T(1, 50)) quietSig = Math.min(quietSig, unit.sig);
        if (tick > T(1, 50) && !toggledOff) {
          toggledOff = true;
          set(match, scout, false);
        }
        if (tick >= T(2, 10) && tick <= T(2, 25)) resumedSig = Math.max(resumedSig, unit.sig);
      }

      assert.ok(cuttingSig >= 45, `mid-cut the scout read ${cuttingSig}, under the authored 45`);
      assert.ok(
        quietSig < 10,
        `as the carrier ${what}, the scout still read ${quietSig} — the floor held through it`
      );
      assert.ok(resumedSig >= 45, `the cut did not resume with the button — ${resumedSig}`);
    });
  }
});

describe("the plateau's own Drift — docs/mission-tend.md §11; docs/bestiary.md §4", () => {
  /** Convocation's row 3 — the head's cluster sits on it to the metre. */
  const LANE_HEAD = { x: 500, y: 1125 };
  /** Convocation's row 4 — the lane's foot, outside every cluster's reach. */
  const LANE_FOOT = { x: 1125, y: 1625 };

  function drift(match: Match): { species: FaunaSpecies; eid: number }[] {
    const out: { species: FaunaSpecies; eid: number }[] = [];
    for (let eid = 0; eid <= match.world.maxEid; eid++) {
      if (!hasComponent(match.world, Fauna, eid)) continue;
      out.push({ species: Fauna.species[eid] as FaunaSpecies, eid });
    }
    return out;
  }

  it('seeds shoals through the Gardens and clusters along the West Lane, each in its band', () => {
    const match = tendMatch(41);
    // The 00:00 beats fire on the first step; a second is more than enough.
    for (let tick = 0; tick < SIM.TICK_HZ; tick++) match.update(STEP_MS);

    const shoals = drift(match).filter((c) => c.species === FaunaSpecies.Lampfry);
    const clusters = drift(match).filter((c) => c.species === FaunaSpecies.Tetherjelly);
    assert.equal(shoals.length, 4, '§11: four shoals on the farm rows');
    assert.equal(clusters.length, 3, "§11: three clusters along the lane's head");

    const shelf = faunaStatsFor(FaunaSpecies.Lampfry);
    for (const { eid } of shoals) {
      assert.equal(
        regionAt(Position.x[eid]!, Position.y[eid]!),
        'The Gardens',
        'a shoal outside the Gardens'
      );
      assert.ok(
        Math.abs(Position.depth[eid]! - shelf.workingDepthM) <= shelf.seedSpreadM,
        `§4: a shoal at ${Position.depth[eid]} m is outside the Shelf band`
      );
    }
    // The clusters rest in the *Kelp Forest* band, the one this map names —
    // 250 m ±50 m — and never the duct's 1,200 m, which this plateau does not
    // have. `homeDepth` is what the runtime holds a released animal at, so it
    // is the number that decides where a cluster actually lives.
    for (const { eid } of clusters) {
      assert.equal(
        regionAt(Position.x[eid]!, Position.y[eid]!),
        'The West Lane',
        'a cluster off the lane'
      );
      assert.ok(
        Math.abs(Position.depth[eid]! - TETHERJELLY_KELP_BAND.workingDepthM) <=
          TETHERJELLY_KELP_BAND.seedSpreadM,
        `§4: a cluster at ${Position.depth[eid]} m is outside the Kelp Forest band`
      );
      assert.equal(
        Fauna.homeDepth[eid],
        TETHERJELLY_KELP_BAND.workingDepthM,
        'a cluster whose home is the duct, on a map with no duct'
      );
    }
  });

  it("lowers the lane's PF by exactly one cluster at the head, and none at the foot", () => {
    const match = tendMatch(43);
    const kelp = PROPAGATION_FACTOR[Biome.KelpForest];
    for (let tick = 0; tick < SIM.TICK_HZ; tick++) match.update(STEP_MS);

    // Measurable, which the doc's "the lane is quieter for every day after"
    // requires and which a placed cluster used not to be: nothing rebuilt the
    // PF grid for a birth, so a mission's clusters masked nothing until an
    // unrelated rebuild happened along.
    const head = match.world.terrain.propagationAt(LANE_HEAD.x, LANE_HEAD.y);
    assert.ok(
      Math.abs(kelp - head - DRIFT.JELLY_PF_DELTA) < 1e-6,
      `§4: the head reads ${head} against a kelp baseline of ${kelp}; expected one −0.10`
    );
    // Convocation's row 4 is "the row the concern holds longest" because no
    // cluster reaches it: row 3 is the one row that is quiet on its own.
    const foot = match.world.terrain.propagationAt(LANE_FOOT.x, LANE_FOOT.y);
    assert.ok(Math.abs(foot - kelp) < 1e-6, `the foot reads ${foot}: a cluster reaches row 4`);
  });

  it('holds a released cluster in its Kelp Forest band rather than sending it to the duct', () => {
    const match = tendMatch(47);
    for (let tick = 0; tick < 10 * SIM.TICK_HZ; tick++) match.update(STEP_MS);
    for (const { eid } of drift(match).filter((c) => c.species === FaunaSpecies.Tetherjelly)) {
      // Ten seconds is 120 m of vertical travel at the Drift's speed: a
      // cluster homing on 1,200 m would already be on the lane's 300 m floor.
      assert.equal(
        Position.depth[eid],
        TETHERJELLY_KELP_BAND.workingDepthM,
        `a cluster drifted to ${Position.depth[eid]} m after release`
      );
    }
  });
});

describe('the pack at the foot of the drop — docs/mission-tend.md §7; docs/bestiary.md §4', () => {
  it('holds its 900 m all day and lets go of what it can never bite', () => {
    // §7's pack is "audible all day, physically unable to climb". Before
    // #1288 an idle run had both Draymaws on a survey hull at 300 m from
    // their 00:20 release to the close, held at their band's 500 m edge and
    // trailing it from x 578 to x 3,190: unable to climb, but never letting go.
    const match = tendMatch(77);
    const world = match.world;
    const { workingDepthM, depthBandM, attackRangeM } = faunaStatsFor(FaunaSpecies.Draymaw);
    let heard = 0;
    let outOfReach = 0;
    let shallowest = Number.POSITIVE_INFINITY;
    let west = Number.POSITIVE_INFINITY;
    let east = Number.NEGATIVE_INFINITY;
    runOut(match, (tick) => {
      if (tick < T(0, 20)) return;
      for (let eid = 0; eid <= world.maxEid; eid++) {
        if (!hasComponent(world, Fauna, eid) || Fauna.species[eid] !== FaunaSpecies.Draymaw) {
          continue;
        }
        heard++;
        const target = Fauna.targetEid[eid]!;
        if (
          target !== 0 &&
          Math.abs(Position.depth[target]! - Fauna.homeDepth[eid]!) > depthBandM + attackRangeM
        ) {
          outOfReach++;
        }
        shallowest = Math.min(shallowest, Position.depth[eid]!);
        west = Math.min(west, Position.x[eid]!);
        east = Math.max(east, Position.x[eid]!);
      }
    });
    assert.ok(heard > 0, 'no Draymaw was in the water after its release');
    assert.equal(outOfReach, 0, 'the pack held a target beyond its band and its bite');
    assert.equal(shallowest, workingDepthM, `the pack climbed to ${shallowest} m`);
    assert.ok(east - west < 500, `the pack ranged ${Math.round(east - west)} m along the drop`);
  });
});

describe('the ground both missions stand on — §11, drawn in shapes (#1148)', () => {
  // Marr Plateau is played by Tend and by Convocation, so this block pins both
  // missions' authored ground to §11's regions. Every point is read off the
  // mission literals and the map rather than retyped; what is stated here is
  // only the region each kind of point stands on.
  const MISSIONS_ON_MARR = [SEEDING_TEND, SEEDING_CONVOCATION];
  /** §11's floor under each region. No region on the plateau has a ceiling. */
  const FLOOR: Record<string, number> = {
    'The Terrace': 320,
    'The Gardens': 250,
    'The Holdfast': 280,
    'The West Lane': 300,
    'The Drop': 900,
    'The Face': 600,
    "Teel's Landing": 400,
  };
  const groundAt = (x: number, y: number) => [
    regionAt(x, y),
    TERRAIN.floorAt(x, y),
    TERRAIN.ceilingAt(x, y),
  ];
  const on = (region: string) => [region, FLOOR[region], 0];
  /**
   * Where each mission's markers, rows and regions stand: Tend's §11 prose and
   * regions, and Convocation's §11 row table, which puts the watch's edge in
   * the Face's north row, trench like the Drop around it.
   */
  const MARKED: Record<string, Record<string, string>> = {
    [SEEDING_TEND.id]: {
      holdfast: 'The Holdfast',
      'west-lane': 'The West Lane',
      landing: "Teel's Landing",
      gardens: 'The Gardens',
      ovens: 'The Holdfast',
    },
    [SEEDING_CONVOCATION.id]: {
      'row-one': 'The Gardens',
      'row-two': 'The Gardens',
      'row-three': 'The West Lane',
      'row-four': 'The West Lane',
      'row-five': 'The Terrace',
      'row-six': 'The Holdfast',
      'row-seven': 'The Terrace',
      'watch-edge': 'The Face',
      holdfast: 'The Holdfast',
    },
  };
  /** The Drift's three species, each in the water §11 places it. */
  const HOME: Partial<Record<FaunaSpecies, string>> = {
    [FaunaSpecies.Draymaw]: 'The Drop',
    [FaunaSpecies.Lampfry]: 'The Gardens',
    [FaunaSpecies.Tetherjelly]: 'The West Lane',
  };

  type Place = { what: string; x: number; y: number; depthM?: number; region: string };
  type Leg = { what: string; from: Place; to: Place; depthM?: number };
  /** Every authored point of a mission and every leg its beats drive, in order. */
  function authored(mission: MissionDefinition): {
    places: Place[];
    player: Place[];
    others: Place[];
    legs: Leg[];
  } {
    const marked = MARKED[mission.id]!;
    const player: Place[] = [];
    const others: Place[] = [];
    const legs: Leg[] = [];
    const last = new Map<string, Place>();
    for (const party of mission.parties) {
      const mine = party.slot === mission.playerSlot;
      for (const unit of party.units) {
        // The player's hulls seat at the Holdfast, Teel's guns east of it on the
        // open terrace; every other party waits on the drop.
        const region = !mine ? 'The Drop' : unit.role === 'guns' ? 'The Terrace' : 'The Holdfast';
        const place = { what: unit.tag, x: unit.x, y: unit.y, depthM: unit.depthM, region };
        (mine ? player : others).push(place);
        last.set(unit.tag, place);
      }
    }
    for (const marker of mission.markers) {
      player.push({
        what: `marker ${marker.id}`,
        x: marker.x,
        y: marker.y,
        region: marked[marker.id]!,
      });
    }
    for (const row of mission.walk?.rows ?? []) {
      player.push({ what: row.id, x: row.x, y: row.y, region: marked[row.id]! });
    }
    const ability = mission.commanderAbility;
    if (ability !== undefined) {
      player.push({
        what: ability.id,
        x: ability.x,
        y: ability.y,
        depthM: ability.depthM,
        region: 'The Holdfast',
      });
    }
    for (const beat of mission.beats) {
      if (beat.kind !== 'creature' && beat.kind !== 'move') continue;
      const when = `${beat.tag}@${beat.atTick / SIM.TICK_HZ / 60}`;
      if (beat.kind === 'creature') {
        const region = HOME[beat.species!]!;
        if (beat.spawnAt !== undefined) {
          const spawn = { what: `${when} spawn`, ...beat.spawnAt, region };
          others.push(spawn);
          last.set(beat.tag, spawn);
        }
        const from = last.get(beat.tag)!;
        const to = { what: `${when} drive`, x: beat.driveTo.x, y: beat.driveTo.y, region };
        others.push(to);
        legs.push({ what: when, from, to, depthM: from.depthM });
        last.set(beat.tag, { ...to, depthM: from.depthM });
      } else {
        // Convocation's orders all end on a row or on the Holdfast (§9); Tend's
        // are the sweep's two passes along the drop lane (§6).
        const ends = [...mission.markers, ...(mission.walk?.rows ?? [])].find(
          (at) => at.x === beat.x && at.y === beat.y
        );
        const from = last.get(beat.tag)!;
        const depthM = beat.depthM ?? from.depthM;
        const to = {
          what: `${when} order`,
          x: beat.x,
          y: beat.y,
          depthM,
          region: ends === undefined ? 'The Drop' : marked[ends.id]!,
        };
        others.push(to);
        legs.push({ what: when, from, to, depthM: from.depthM === depthM ? depthM : undefined });
        last.set(beat.tag, to);
      }
    }
    const spawn = MAP.spawns[0]!;
    player.push(
      { what: 'the spawn', x: spawn.x, y: spawn.y, region: 'The Holdfast' },
      {
        what: 'its Foundry',
        x: spawn.x + spawn.foundryOffsetX,
        y: spawn.y + spawn.foundryOffsetY,
        region: 'The Holdfast',
      },
      ...(MAP.blooms ?? []).map((bloom) => ({
        what: `the garden node at ${bloom.x},${bloom.y}`,
        x: bloom.x,
        y: bloom.y,
        region: 'The Gardens',
      }))
    );
    return { places: [...player, ...others], player, others, legs };
  }
  /** Every cell centre a mission region holds. */
  function cellsOf(mission: MissionDefinition, id: string): [number, number][] {
    const region = mission.regions.find((r) => r.id === id)!;
    const cells: [number, number][] = [];
    for (let y = MAP.cellM / 2; y < MAP.heightM; y += MAP.cellM) {
      for (let x = MAP.cellM / 2; x < MAP.widthM; x += MAP.cellM) {
        if (shapeContains(region, x, y)) cells.push([x, y]);
      }
    }
    return cells;
  }
  const along = (ax: number, ay: number, bx: number, by: number, n = 200): [number, number][] =>
    Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n]);

  it('stands every authored point of both missions on the §11 ground it stood on', () => {
    // 34 of Tend's own, the Gardens' marker (#1886) and the ovens' (#1923)
    // among them, 47 of Convocation's, and the spawn, its Foundry and the three
    // garden nodes under each.
    const counts = MISSIONS_ON_MARR.map((mission) => authored(mission).places.length);
    assert.deepEqual(counts, [39, 52], 'an authored point appeared or dropped out');
    for (const mission of MISSIONS_ON_MARR) {
      for (const place of authored(mission).places) {
        assert.deepEqual(
          groundAt(place.x, place.y),
          on(place.region),
          `${mission.id}: ${place.what} at ${place.x},${place.y}`
        );
        if (place.depthM !== undefined) {
          assert.ok(
            TERRAIN.admits(place.x, place.y, place.depthM),
            `${mission.id}: ${place.what} is in rock at ${place.depthM} m`
          );
        }
      }
    }
  });

  it('keeps every cell of every mission region on the region §11 paints under it', () => {
    const sizes: number[] = [];
    for (const mission of MISSIONS_ON_MARR) {
      let cells = 0;
      for (const region of mission.regions) {
        for (const [x, y] of cellsOf(mission, region.id)) {
          cells++;
          const expected = MARKED[mission.id]![region.id]!;
          assert.deepEqual(
            groundAt(x, y),
            on(expected),
            `${mission.id}: ${region.id} at ${x},${y}`
          );
        }
      }
      sizes.push(cells);
    }
    assert.deepEqual(sizes, [36, 8], "a mission region's cells grew or shrank");
  });

  it('drives every authored leg over the grounds it crossed in rectangles', () => {
    // The order of grounds along each leg that goes anywhere. A leg at one
    // depth also admits that depth all the way: the sweep at 300 m, the pack
    // at 890 m.
    const CROSSES: Record<string, string> = {
      'pack-a@0': 'The Drop',
      'pack-b@0': 'The Drop',
      'sweep-one@10': 'The Drop > The Face > The Drop',
      'sweep-two@10': 'The Drop',
      'sweep-one@11.5': 'The Drop > The Face > The Drop',
      'sweep-two@11.5': 'The Drop',
      'assert-one@3.5': 'The Drop > The West Lane > The Gardens',
      'assert-two@3.5': 'The Drop > The West Lane',
      'assert-one@6': 'The Gardens > The West Lane',
      'assert-two@7.5': 'The West Lane > The Terrace',
      'assert-heavy@9': 'The Drop > The Face > The Drop > The Terrace > The West Lane',
      'assert-one@11': 'The West Lane > The Terrace',
      'assert-two@11': 'The Terrace',
      'assert-heavy@13': 'The West Lane > The Terrace > The Holdfast',
    };
    const seen: string[] = [];
    for (const mission of MISSIONS_ON_MARR) {
      for (const leg of authored(mission).legs) {
        if (leg.from.x === leg.to.x && leg.from.y === leg.to.y) continue;
        seen.push(leg.what);
        const grounds: string[] = [];
        for (const [x, y] of along(leg.from.x, leg.from.y, leg.to.x, leg.to.y)) {
          if (grounds[grounds.length - 1] !== regionAt(x, y)) grounds.push(regionAt(x, y));
          if (leg.depthM !== undefined) {
            assert.ok(TERRAIN.admits(x, y, leg.depthM), `${leg.what} meets rock at ${x},${y}`);
          }
        }
        assert.equal(grounds.join(' > '), CROSSES[leg.what], `${mission.id}: ${leg.what}`);
      }
    }
    assert.equal(seen.length, 16, "the missions' authored legs grew or shrank");
    assert.deepEqual(new Set(seen), new Set(Object.keys(CROSSES)));
  });

  /** The three cells the reshape moved, with the region each is painted now. */
  const MOVED = [
    [125, 1875, 'The Terrace'],
    [125, 2125, 'The Terrace'],
    [2375, 1875, 'The Drop'],
  ] as const;
  const key = (x: number, y: number) => `${Math.floor(x / MAP.cellM)},${Math.floor(y / MAP.cellM)}`;
  const movedCells = new Set(MOVED.map(([x, y]) => key(x, y)));

  it('keeps the cells whose biome moved off every line from the player to another party', () => {
    // Two cells went from drop to terrace: the west edge column, the two rows
    // below the West Lane's foot. No line from a place either mission seats,
    // sends or holds the player to another party's authored position crosses
    // them. The Face's old corner is trench either way, and lines do cross it.
    for (const [x, y, region] of MOVED) assert.deepEqual(groundAt(x, y), on(region), `${x},${y}`);
    const kelpNow = new Set(
      MOVED.filter(([, , r]) => r === 'The Terrace').map(([x, y]) => key(x, y))
    );
    for (const mission of MISSIONS_ON_MARR) {
      const { player, others } = authored(mission);
      const from: (readonly [number, number])[] = [
        ...player.map((p) => [p.x, p.y] as const),
        ...mission.regions.flatMap((region) => cellsOf(mission, region.id)),
      ];
      for (const [ax, ay] of from) {
        for (const to of others) {
          for (const [x, y] of along(ax, ay, to.x, to.y, 400)) {
            assert.ok(
              !kelpNow.has(key(x, y)),
              `${mission.id}: ${ax},${ay} to ${to.what} crosses ${key(x, y)}`
            );
          }
        }
      }
    }
    // §11's biome budget: two cells of trench became kelp, and nothing else
    // changed biome.
    let kelp = 0;
    for (let y = MAP.cellM / 2; y < MAP.heightM; y += MAP.cellM) {
      for (let x = MAP.cellM / 2; x < MAP.widthM; x += MAP.cellM) {
        if (TERRAIN.biomeAt(x, y) === Biome.KelpForest) kelp++;
      }
    }
    assert.equal(kelp, 118, "the plateau's Kelp Forest grew or shrank");
  });

  it('keeps every scripted leg’s pathfinder route out of the cells that moved', () => {
    // A leg whose straight segment the ground refuses is played as a
    // `Pathfinder` route, which ends at the reachable cell closest to the goal
    // when the goal is out of reach, so a reshape can move a route whose
    // segment it never touched. Probed from points along each leg, every
    // 25 m down from the shallower of its two depths, and at the deeper one.
    //
    // None enters one. Convocation's 03:30 order to row two used to, probed
    // at 315 m on its climb from 550 m: the concern now waits at 300 m, out
    // of the pack's reach (#1289), so no leg of it is probed below 300 m.
    const ENTERS: string[] = [];
    const entered = new Set<string>();
    const pathfinder = new Pathfinder(MAP.widthM / MAP.cellM, MAP.heightM / MAP.cellM);
    const route: number[] = [];
    let probes = 0;
    for (const mission of MISSIONS_ON_MARR) {
      for (const leg of authored(mission).legs) {
        const a = leg.from.depthM!;
        const b = leg.to.depthM ?? a;
        const depths: number[] = [];
        for (let depth = Math.min(a, b); depth < Math.max(a, b); depth += 25) depths.push(depth);
        depths.push(Math.max(a, b));
        for (const depth of depths) {
          for (const [x, y] of along(leg.from.x, leg.from.y, leg.to.x, leg.to.y, 16)) {
            probes++;
            const points: [number, number][] = [[x, y]];
            if (!TERRAIN.segmentAdmits(x, y, leg.to.x, leg.to.y, depth)) {
              pathfinder.findPath(TERRAIN, x, y, leg.to.x, leg.to.y, depth, route);
              for (let i = 0; i < route.length; i += 2) points.push([route[i]!, route[i + 1]!]);
            }
            points.push([leg.to.x, leg.to.y]);
            for (let i = 1; i < points.length; i++) {
              const [px, py] = points[i - 1]!;
              const [qx, qy] = points[i]!;
              for (const [sx, sy] of along(px, py, qx, qy, 64)) {
                if (movedCells.has(key(sx, sy))) {
                  entered.add(`${mission.id} ${leg.what} ${depth} m ${key(sx, sy)}`);
                }
              }
            }
          }
        }
      }
    }
    // About 630 since the concern's legs start at 300 m rather than 550 m
    // (#1289): a climb of 60 m is probed at four depths, where 310 m was fourteen.
    assert.ok(probes > 500, `only ${probes} probes`);
    assert.deepEqual([...entered], ENTERS, 'a scripted route enters a cell the reshape moved');
  });
});
