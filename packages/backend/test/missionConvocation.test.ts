/**
 * The walk, the restart, the Holdfast and the bell — docs/mission-convocation.md
 * §4 and §8, against a live match, plus the literal against the document.
 *
 * `missions.test.ts` holds the format's conventions; this file drives the three
 * mechanisms the document asked for and the campaign did not have. The claims
 * worth a simulated run are the ones neither a literal nor a pure function can
 * make:
 *
 * - **A row turns for a quiet hull and not for a loud one.** §4's whole
 *   argument is a ceiling of 26 sitting two above a moving tender and two below
 *   a Corvette, and the only proof of it is a Corvette standing on a row that
 *   then does not turn — with nothing else about the run changed.
 * - **A hull that is not the plateau's stalls the row by standing there.** It
 *   does not have to fire. It has to be there, and the counter has to stop.
 * - **The walk returns altered, and the bells ring.** The first mechanic in this
 *   game that takes progress back: the counter falls from one to none, and the
 *   row that had turned is audibly loud at the authored figure while it does.
 *   A bell that did not sound would make the mission's central reversal silent.
 * - **The act is one act.** It hastens the player's own hulls inside its radius,
 *   lifts Silent Running's speed penalty and not its floor, rings every bell,
 *   collapses the remaining circuit — and is refused the second time it is
 *   asked for, which is the whole of "usable once per match".
 * - **The Holdfast is taken by standing in it.** Sixty continuous seconds in the
 *   authored region fails the keystone and closes the mission on the count as it
 *   stands, and a hull that is merely nearby does nothing at all.
 *
 * Synthetic missions on `marr-plateau`, in the idiom `missionSoundings.test.ts`
 * sets: the authored figures are the document's shape with the clocks shortened,
 * because what is under test is what the rules *do* rather than how long the
 * real ones are. The authored mission's own numbers are asserted separately, at
 * the bottom, against the prose that states them.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { defineQuery, hasComponent } from 'bitecs';
import {
  BellCall,
  COMMANDER_ABILITY,
  Faction,
  MISSION,
  MissionOutcome,
  ObjectiveStatus,
  SIM,
  UnitKind,
  Biome,
  DRIFT,
  FaunaSpecies,
  PROPAGATION_FACTOR,
  type BellsRung,
  type EchoSnapshot,
  type MissionView,
} from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { missionMapById } from '../src/sim/maps/index.ts';
import {
  Acoustic,
  Fauna,
  Health,
  Owner,
  Position,
  Spared,
  StaticEmitter,
  Unit,
} from '../src/sim/components.ts';
import { SEEDING_CONVOCATION, SEEDING_TEND } from '../src/sim/missions/index.ts';
import type { MissionDefinition } from '../src/sim/missions/index.ts';
import { wakeSpared } from '../src/sim/systems/spared.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const SEED = 47;
const PLAYER = 0;
const CONCERN = 2;
/** The tide turns at 19:00 (§9). */
const T_END = 19 * 60 * SIM.TICK_HZ;

/** §4's ceiling, and the two hulls the document picks it to sit between. */
const CEILING_SIG = 26;
/** The bell's authored figure — §4.4's SIG 70. */
const BELL_SIG = 70;
/** Shortened clocks. The rule under test is what turns and what does not. */
const HOLD_S = 2;
const STALL_S = 4;
const BELL_S = 4;
const ACT_S = 4;

/** Two rows in the plateau's own water, far enough apart to drive between. */
const ROW_A = { x: 2600, y: 400 };
const ROW_B = { x: 2600, y: 1000 };
const ROW_RADIUS_M = 200;
/** Off both rows by more than the radius, and out of everybody's way. */
const OFF_ROW = { x: 3600, y: 400 };
/** The far corner: outside every row, and out of everybody's way. */
const FAR = { x: 200, y: 200 };
const PLATEAU_DEPTH_M = 240;

const staticEmitters = defineQuery([StaticEmitter, Acoustic, Position]);
const movers = defineQuery([Unit, Owner, Position]);

/**
 * The walk and the act, with nothing else in the mission.
 *
 * Every hull is weapons-cold, including the concern's: what is under test is a
 * hull *standing* somewhere, and a firefight would end the run before the rule
 * did. §6's assertion is armed in the authored literal for its own reason.
 */
const WALK_MISSION: MissionDefinition = {
  ...SEEDING_TEND,
  id: 'test-walk-mission',
  doc: 'docs/mission-convocation.md §4 — the test authoring',
  playerSlot: PLAYER,
  courtSlot: 1,
  fauna: false,
  sigBudget: CEILING_SIG,
  silenceCeilingSig: 100,
  debtCapS: 0,
  escortRadiusM: 0,
  // Tend's tide runs to its end, and this walk closes on its last row.
  runsItsLength: undefined,
  regions: [],
  lifts: [],
  sweep: undefined,
  walk: {
    holdTicks: HOLD_S * SIM.TICK_HZ,
    ceilingSig: CEILING_SIG,
    stallTicks: STALL_S * SIM.TICK_HZ,
    bell: { sig: BELL_SIG, ticks: BELL_S * SIM.TICK_HZ, depthM: PLATEAU_DEPTH_M },
    note: 'Two rows, in order',
    rows: [
      { id: 'a', x: ROW_A.x, y: ROW_A.y, radiusM: ROW_RADIUS_M, note: 'The first row' },
      { id: 'b', x: ROW_B.x, y: ROW_B.y, radiusM: ROW_RADIUS_M, note: 'The second' },
    ],
  },
  commanderAbility: {
    id: 'convocation',
    label: 'ring every bell',
    description: 'Every row at once.',
    x: ROW_A.x,
    y: ROW_A.y,
    depthM: PLATEAU_DEPTH_M,
    radiusM: 1200,
    durationTicks: ACT_S * SIM.TICK_HZ,
    speedMultiplier: COMMANDER_ABILITY.CONVOCATION_SPEED_MULTIPLIER,
    silentRunningImmunity: true,
    sig: BELL_SIG,
    collapsesWalk: true,
    note: 'Both halves',
  },
  markers: [],
  parties: [
    {
      slot: PLAYER,
      faction: Faction.Pelagia,
      note: 'One quiet hull and one loud one',
      units: [
        {
          tag: 'quiet',
          kind: UnitKind.Harvester,
          x: ROW_A.x,
          y: ROW_A.y,
          depthM: PLATEAU_DEPTH_M,
          role: 'tender',
          pressureRating: 1,
          note: 'Under the ceiling standing still, and over it on its way',
        },
        {
          tag: 'loud',
          kind: UnitKind.Corvette,
          x: OFF_ROW.x,
          y: OFF_ROW.y,
          depthM: PLATEAU_DEPTH_M,
          role: 'guns',
          pressureRating: 1,
          note: 'Two over the ceiling by itself, which is the mission',
        },
      ],
    },
    {
      slot: CONCERN,
      faction: Faction.Bathyarch,
      note: 'The assertion, standing off until it is asked to stand on something',
      units: [
        {
          tag: 'foreign',
          kind: UnitKind.Corvette,
          x: FAR.x,
          y: FAR.y,
          depthM: PLATEAU_DEPTH_M,
          note: 'It does not have to fire',
        },
      ],
    },
  ],
  locks: [],
  objectives: [
    {
      id: 'walk',
      text: 'The walk wants somebody standing on it, and it wants it quiet.',
      stands: {
        turning: { text: 'Turning.', gloss: 'Stay.' },
        loud: { text: 'One of ours is louder.', gloss: 'Quiet it.' },
        taken: { text: "They're on the row.", gloss: 'Move them.' },
        again: { text: "That's still turning.", gloss: 'From the first row.' },
        rung: { text: 'Every bell.', gloss: 'All of them.' },
        rungLoud: { text: 'Every bell, and one of ours.', gloss: 'Quiet it.' },
        rungTaken: { text: "Every bell, and they're on it.", gloss: 'Move them.' },
      },
      initial: ObjectiveStatus.Pending,
      terminal: true,
      predicate: { kind: 'walk', count: 2 },
    },
  ],
  beats: [],
  epilogue: {
    [MissionOutcome.Complete]: 'It came back with nothing new in it.',
    [MissionOutcome.Partial]: "We're still turning it.",
    [MissionOutcome.Lost]: 'Nothing turned.',
  },
};

/** The Holdfast, and one hull of somebody else's that walks into it. */
const HOLD_MISSION: MissionDefinition = {
  ...WALK_MISSION,
  id: 'test-hold-mission',
  doc: 'docs/mission-convocation.md §8 — the test authoring',
  walk: undefined,
  commanderAbility: undefined,
  runsItsLength: true,
  regions: [
    {
      id: 'home',
      x: 2250,
      y: 250,
      widthM: 750,
      heightM: 500,
      note: "Home, and the mission's stake",
    },
  ],
  holds: [
    {
      id: 'held',
      region: 'home',
      ticks: HOLD_S * SIM.TICK_HZ,
      objectiveId: 'holdfast',
      closes: true,
      reading: { text: "They're on it.", gloss: 'Get them off.' },
      note: 'Standing on the ground is the attack',
    },
  ],
  objectives: [
    {
      id: 'holdfast',
      text: 'Home is behind you.',
      initial: ObjectiveStatus.Pending,
      terminal: true,
      keystone: true,
      predicate: { kind: 'endure', ticks: 60 * SIM.TICK_HZ },
    },
  ],
};

interface Harness {
  match: Match;
  step(): void;
  settle(seconds: number): void;
  view(): MissionView | null;
  own(): EchoSnapshot | null;
  progress(id: string): number;
  status(id: string): ObjectiveStatus | undefined;
  eidOf(tag: 'quiet' | 'loud'): number;
  bellSigAt(x: number, y: number): number;
  driveTo(tag: 'quiet' | 'loud', x: number, y: number, seconds: number): void;
}

function harness(mission: MissionDefinition): Harness {
  const map = missionMapById(mission.mapId)!;
  const match = new Match(map, { mission, fauna: false, seed: SEED });
  let last: EchoSnapshot | null = null;
  let view: MissionView | null = null;

  const step = (): void => {
    const own = match.update(STEP_MS)?.get(PLAYER);
    if (own !== undefined) last = own;
    const next = match.takeMissionView();
    if (next !== null) view = next;
  };

  // The player's own hulls, in authored order — the same order the party
  // lists them, which is how a test names one without a tag registry.
  const eidOf = (tag: 'quiet' | 'loud'): number => {
    const units = last?.units ?? [];
    const index = tag === 'quiet' ? 0 : 1;
    return units[index]?.id ?? 0;
  };

  return {
    match,
    step,
    settle: (seconds) => {
      for (let tick = 0; tick < SIM.TICK_HZ * seconds; tick++) step();
    },
    view: () => view,
    own: () => last,
    progress: (id) => view?.objectives.find((o) => o.id === id)?.progress?.done ?? -1,
    status: (id) => view?.objectives.find((o) => o.id === id)?.status,
    eidOf,
    // The bells are entities this runtime placed for itself, so a test finds
    // one the way the water does: by where it is and how loud it is.
    // The loudest of them, because the commander's act hangs its own emitter
    // at an authored point that a row may share — this test's does.
    bellSigAt: (x, y) => {
      let sig = 0;
      for (const eid of staticEmitters(match.world)) {
        if (Math.hypot(Position.x[eid]! - x, Position.y[eid]! - y) > 1) continue;
        if (Acoustic.sig[eid]! > sig) sig = Acoustic.sig[eid]!;
      }
      return sig;
    },
    driveTo: (tag, x, y, seconds) => {
      for (let tick = 0; tick < SIM.TICK_HZ * seconds; tick++) {
        if (tick % 60 === 0) match.orderMove(PLAYER, eidOf(tag), x, y, false);
        step();
      }
    },
  };
}

/** Both hulls standing on the first row: the ceiling, with nothing else changed. */
const CEILING_MISSION: MissionDefinition = {
  ...WALK_MISSION,
  id: 'test-ceiling-mission',
  walk: { ...WALK_MISSION.walk!, rows: [WALK_MISSION.walk!.rows[0]!] },
  objectives: [{ ...WALK_MISSION.objectives[0]!, predicate: { kind: 'walk', count: 1 } }],
  parties: WALK_MISSION.parties.map((party) =>
    party.slot !== PLAYER
      ? party
      : {
          ...party,
          units: party.units.map((unit) =>
            unit.tag === 'loud' ? { ...unit, x: ROW_A.x + 60, y: ROW_A.y } : unit
          ),
        }
  ),
};

/** The same walk with a marker on each row, for the one that moves. */
const MARKED_MISSION: MissionDefinition = {
  ...WALK_MISSION,
  id: 'test-marked-mission',
  walk: {
    ...WALK_MISSION.walk!,
    rows: WALK_MISSION.walk!.rows.map((row) => ({ ...row, markerId: row.id })),
  },
  markers: [
    { id: 'a', label: 'The first row.', x: ROW_A.x, y: ROW_A.y, radiusM: ROW_RADIUS_M },
    { id: 'b', label: 'The second.', x: ROW_B.x, y: ROW_B.y, radiusM: ROW_RADIUS_M },
  ],
};

/** The concern's hull standing on the second row from the first tick. */
const STALL_MISSION: MissionDefinition = {
  ...WALK_MISSION,
  id: 'test-stall-mission',
  parties: WALK_MISSION.parties.map((party) =>
    party.slot === PLAYER
      ? party
      : {
          ...party,
          units: party.units.map((unit) => ({ ...unit, x: ROW_B.x + 80, y: ROW_B.y })),
        }
  ),
};

describe('the walk, as docs/mission-convocation.md §4 states it', () => {
  it('turns a row for a quiet hull, and does not turn one for a Corvette standing on it', () => {
    const h = harness(CEILING_MISSION);
    // Both hulls on the row. The tender alone would turn it; a Corvette at 28
    // breaks the ceiling by itself, silent or not, and that is §4's entire
    // argument rendered as a rule the player's hands find in ninety seconds.
    h.settle(HOLD_S + 1);
    assert.equal(h.progress('walk'), 0, 'the row turned with a Corvette standing on it');
    assert.equal(
      h.view()?.objectives.find((o) => o.id === 'walk')?.text,
      'One of ours is louder.',
      'the panel did not read the stall back to the player'
    );

    // One fact changed: the guns leave, and the row turns around the hull that
    // was standing there all along.
    h.driveTo('loud', OFF_ROW.x, OFF_ROW.y, 30);
    h.settle(HOLD_S + 2);
    assert.equal(
      h.match.missionOver?.outcome,
      MissionOutcome.Complete,
      'the row would not turn once the water was quiet'
    );
  });

  it('stalls a row for a hull that is not the plateau’s, and rings the bells on the restart', () => {
    const h = harness(STALL_MISSION);
    // The first row turns around the tender standing on it. The second is
    // already occupied by somebody who is not the plateau's, and who does not
    // fire and is not asked to.
    h.settle(HOLD_S + 1);
    assert.equal(h.progress('walk'), 1, 'the first row did not turn');
    assert.equal(h.bellSigAt(ROW_A.x, ROW_A.y), 0, 'a bell rang with nothing to ring about');

    // Ninety seconds of stall, here four: the circuit returns altered. Sampled
    // on the pass it happens, because a bell is a ring and not a state.
    let rangAtRestart = 0;
    for (let tick = 0; tick < SIM.TICK_HZ * (STALL_S + 3); tick++) {
      h.step();
      if (h.progress('walk') === 0) {
        rangAtRestart = h.bellSigAt(ROW_A.x, ROW_A.y);
        if (rangAtRestart > 0) break;
      }
    }
    assert.equal(h.progress('walk'), 0, 'the walk did not return altered');
    assert.ok(
      rangAtRestart > 0,
      'the walk restarted in silence — the restart is entirely made of bells'
    );
  });

  it('rings every bell, hastens the plateau and collapses the circuit, exactly once', () => {
    const h = harness(WALK_MISSION);
    h.settle(HOLD_S + 1);
    assert.equal(h.progress('walk'), 1, 'the first row did not turn');
    assert.equal(h.view()?.ability?.available, true, 'the act was not offered');

    assert.equal(h.match.commanderAbility(PLAYER), true, 'the act was refused the first time');
    assert.equal(
      h.match.commanderAbility(PLAYER),
      false,
      'the act was granted twice — there is one of these'
    );
    h.settle(1);

    // Every bell, not every unwalked one: a plateau does not announce half of
    // itself.
    assert.ok(h.bellSigAt(ROW_A.x, ROW_A.y) > 0, 'the first row did not ring');
    assert.ok(h.bellSigAt(ROW_B.x, ROW_B.y) > 0, 'the second row did not ring');

    // The fifteen seconds, on the player's own hulls inside the radius.
    const quiet = h.eidOf('quiet');
    assert.equal(
      h.match.world.commanderHaste.get(quiet),
      COMMANDER_ABILITY.CONVOCATION_SPEED_MULTIPLIER,
      'a hull inside the radius is not carrying the act'
    );
    assert.ok(
      h.match.world.commanderSilentImmune.has(quiet),
      "Silent Running's speed penalty was not lifted"
    );
    assert.equal(h.view()?.ability?.spent, true, 'the panel still offers the act');

    // It expires: fifteen seconds, not a standing condition.
    h.settle(ACT_S + 1);
    assert.equal(
      h.match.world.commanderHaste.size,
      0,
      'the act outlived its duration — a bonus that never ends is not a decision'
    );

    // And the circuit has stopped being a queue: the second row turns without
    // the walk having had to arrive at it in sequence.
    h.driveTo('quiet', ROW_B.x, ROW_B.y, 40);
    h.settle(HOLD_S + 2);
    assert.equal(
      h.match.missionOver?.outcome,
      MissionOutcome.Complete,
      'the remaining row did not turn'
    );
  });

  it('says how the row stands, and runs the clock it stands under (#2596)', () => {
    // Three runs of the real mission were lost under one line. A row that was turning read like one
    // nobody was on, and a player's own guard read like a stranger, with no clock on either.
    const row = (h: Harness) => h.view()!.objectives.find((o) => o.id === 'walk')!;
    const leftS = (h: Harness) => (row(h).endsAtTick! - h.match.world.tick) / SIM.TICK_HZ;

    const alone = harness({ ...WALK_MISSION, commanderAbility: undefined });
    alone.settle(0.5);
    assert.equal(row(alone).text, 'Turning.');
    const turnsAt = row(alone).endsAtTick!;
    while (alone.progress('walk') === 0) alone.step();
    const offS = (alone.match.world.tick - turnsAt) / SIM.TICK_HZ;
    assert.ok(Math.abs(offS) <= 0.2, `the row turned ${offS} s off its clock`);
    // Handed on to a row nobody is on: its own reading, and nothing to count down to.
    assert.equal(row(alone).text, WALK_MISSION.objectives[0]!.text);
    assert.equal(row(alone).endsAtTick, undefined);

    // The player's own noise, and then a stranger, each with the time there is to end it.
    const loud = harness(CEILING_MISSION);
    loud.settle(1);
    assert.equal(row(loud).text, 'One of ours is louder.');
    assert.ok(leftS(loud) > 2 && leftS(loud) < STALL_S, `${leftS(loud)} s`);

    const taken = harness(STALL_MISSION);
    taken.settle(HOLD_S + 1);
    assert.equal(row(taken).text, "They're on the row.", 'nobody of the plateau’s is there');
    const restartsAt = row(taken).endsAtTick!;
    while (taken.progress('walk') === 1) taken.step();
    const lateS = (taken.match.world.tick - restartsAt) / SIM.TICK_HZ;
    assert.ok(Math.abs(lateS) <= 0.2, `the walk started over ${lateS} s off its clock`);
    // The tender left standing on the first row is turning it again. Away from it, the row says
    // that the walk has started over, until one turns.
    assert.equal(row(taken).text, 'Turning.');
    taken.driveTo('quiet', OFF_ROW.x, OFF_ROW.y, 12);
    assert.equal(row(taken).text, "That's still turning.");
    assert.equal(row(taken).endsAtTick, undefined);
  });

  it('tells the player their own noise before anybody else’s hull (#2596)', () => {
    // It is theirs to put right, and the other is told only where a quiet row would have told it.
    const both = harness({
      ...CEILING_MISSION,
      parties: CEILING_MISSION.parties.map((party) =>
        party.slot === PLAYER
          ? party
          : { ...party, units: party.units.map((u) => ({ ...u, x: ROW_A.x - 90, y: ROW_A.y })) }
      ),
    });
    const text = () => both.view()!.objectives.find((o) => o.id === 'walk')!.text;
    both.settle(1);
    assert.equal(text(), 'One of ours is louder.');
    both.driveTo('loud', OFF_ROW.x, OFF_ROW.y, 12);
    assert.equal(text(), "They're on the row.");
  });

  it('rings every row left once the bell has rung, and counts down to the next (#2596)', () => {
    const h = harness(MARKED_MISSION);
    const row = () => h.view()!.objectives.find((o) => o.id === 'walk')!;
    const rings = () => h.view()!.markers.map((marker) => marker.id);
    h.settle(0.5);
    assert.deepEqual(rings(), ['a'], 'the circuit is not on the wire before the act');
    h.match.commanderAbility(PLAYER);
    h.settle(0.5);
    assert.deepEqual(rings(), ['a', 'b'], 'every row at once, and one of them drawn');
    // And named by the row, since the chart draws no ring that no open row names.
    assert.deepEqual([row().markerId, row().alsoMarkerIds], ['a', ['b']]);
    assert.equal(row().text, 'Every bell.');
    const turnsAt = row().endsAtTick!;
    while (h.progress('walk') === 0) h.step();
    assert.ok(Math.abs(h.match.world.tick - turnsAt) <= 0.2 * SIM.TICK_HZ);
    assert.deepEqual(rings(), ['b'], 'a row that has turned is no longer asked for');
    assert.equal(row().endsAtTick, undefined, 'and nobody stands on the other');
  });

  it('says what stops a ring once the bell has rung and no row turns (#2596)', () => {
    // The winning run had a quiet hull beside a stranger for seven minutes, under *wherever one of
    // us is standing quiet, it's turning*.
    const h = harness(STALL_MISSION);
    const row = () => h.view()!.objectives.find((o) => o.id === 'walk')!;
    const [foreign] = [...movers(h.match.world)].filter((eid) => Owner.slot[eid] === CONCERN);
    const place = (eid: number, x: number, y: number) => {
      [Position.x[eid], Position.y[eid]] = [x, y];
      h.settle(0.4);
    };
    h.settle(0.5);
    h.match.commanderAbility(PLAYER);
    h.settle(0.4);
    assert.equal(row().text, 'Every bell.', 'one turns, and its clock is the news');
    assert.ok(row().endsAtTick !== undefined);
    h.settle(HOLD_S);
    assert.equal(h.progress('walk'), 1);
    // The other has a stranger in it and nobody of the plateau's: nothing of that is told.
    assert.equal(row().text, 'Every bell.');
    assert.equal(row().endsAtTick, undefined);
    place(h.eidOf('quiet'), ROW_B.x - 60, ROW_B.y);
    assert.equal(row().text, "Every bell, and they're on it.");
    place(h.eidOf('loud'), ROW_B.x, ROW_B.y + 90);
    assert.equal(row().text, 'Every bell, and one of ours.', 'their own noise first');
    place(h.eidOf('loud'), OFF_ROW.x, OFF_ROW.y);
    place(foreign!, FAR.x, FAR.y);
    assert.equal(row().text, 'Every bell.');
    assert.ok(row().endsAtTick !== undefined, 'and it turns');
  });

  it('reads a walk that closed and was not read as closed (#2596)', () => {
    const { Partial } = MissionOutcome;
    const unread = {
      ...WALK_MISSION,
      runsItsLength: true as const,
      regions: [{ id: 'edge', x: 250, y: 250, widthM: 250, heightM: 250, note: '' }],
      objectives: [
        ...WALK_MISSION.objectives,
        {
          id: 'count',
          text: 'The count goes to the edge.',
          after: 'walk',
          initial: ObjectiveStatus.Pending,
          terminal: true as const,
          predicate: { kind: 'extract' as const, role: 'guns', region: 'edge', count: 1 },
        },
        {
          id: 'home',
          text: 'Home is behind you.',
          initial: ObjectiveStatus.Pending,
          terminal: true as const,
          predicate: { kind: 'endure' as const, ticks: 1 },
        },
      ],
      beats: [{ atTick: 9 * SIM.TICK_HZ, kind: 'resolve' as const, note: '' }],
      epilogueOnceMet: { objectiveId: 'walk', epilogue: { [Partial]: 'It came back, unread.' } },
    };
    for (const [turned, reading] of [
      [1, "We're still turning it."],
      [2, 'It came back, unread.'],
    ] as const) {
      const h = harness(unread);
      h.settle(HOLD_S + 1);
      if (turned === 2) {
        [Position.x[h.eidOf('quiet')], Position.y[h.eidOf('quiet')]] = [ROW_B.x, ROW_B.y];
      }
      h.settle(8);
      assert.equal(h.match.missionOver?.outcome, Partial);
      assert.equal(h.progress('walk'), turned);
      assert.ok(h.match.missionOver.epilogue.startsWith(reading), h.match.missionOver.epilogue);
    }
  });

  it('reads no count before there is one (#2596)', () => {
    // The seventh row hands the count to the edge (§4). A watch hull already there counted from
    // 00:20, and the card said the count was read over a walk with two rows turned.
    const h = harness({
      ...WALK_MISSION,
      runsItsLength: true,
      regions: [{ id: 'edge', x: 3500, y: 250, widthM: 250, heightM: 250, note: '' }],
      objectives: [
        ...WALK_MISSION.objectives,
        {
          id: 'count',
          text: 'The count goes to the edge.',
          after: 'walk',
          initial: ObjectiveStatus.Pending,
          terminal: true,
          predicate: { kind: 'extract', role: 'guns', region: 'edge', count: 1 },
        },
      ],
    });
    h.settle(HOLD_S + 1);
    const loud = h.own()!.units.find(({ id }) => id === h.eidOf('loud'))!;
    assert.ok(loud.x >= 3500 && loud.y >= 250, 'the premise: it stands at the edge already');
    assert.equal(h.status('count'), ObjectiveStatus.Pending);
    assert.equal(h.progress('count'), 0);
    // Placed rather than sailed: arriving is loud for longer than these shortened clocks allow.
    [Position.x[h.eidOf('quiet')], Position.y[h.eidOf('quiet')]] = [ROW_B.x, ROW_B.y];
    h.settle(HOLD_S + 1);
    assert.equal(h.progress('walk'), 2);
    assert.equal(h.status('count'), ObjectiveStatus.Met, 'and is read as the walk closes');
  });

  it('sends the camera to the row the walk is standing on, and only that one', () => {
    const h = harness(MARKED_MISSION);
    h.settle(1);
    assert.deepEqual(
      h.view()?.markers.map((marker) => marker.id),
      ['a'],
      'the whole circuit went on the wire before the walk reached it'
    );
    assert.equal(
      h.view()?.objectives.find((o) => o.id === 'walk')?.markerId,
      'a',
      'the walk names no marker, so the panel has nowhere honest to send the camera'
    );

    // The question moves, and the marker moves with it.
    h.settle(HOLD_S + 2);
    assert.deepEqual(
      h.view()?.markers.map((marker) => marker.id),
      ['b']
    );
    assert.equal(h.view()?.objectives.find((o) => o.id === 'walk')?.markerId, 'b');
  });

  it('grants no act in a mission that authors none', () => {
    const h = harness(HOLD_MISSION);
    h.settle(1);
    assert.equal(h.view()?.ability, undefined, 'a mission with no act shipped one');
    assert.equal(h.match.commanderAbility(PLAYER), false, 'an act nobody authored was granted');
  });

  it('delivers Marr’s command and attributed aside together, only on an accepted act', () => {
    const h = harness({
      ...WALK_MISSION,
      commanderAbility: {
        ...WALK_MISSION.commanderAbility!,
        lines: SEEDING_CONVOCATION.commanderAbility!.lines,
      },
    });
    h.settle(1);
    assert.deepEqual(h.match.takeMissionLines(), []);
    assert.equal(h.match.commanderAbility(CONCERN), false);
    assert.deepEqual(h.match.takeMissionLines(), []);

    const tick = h.match.world.tick;
    assert.equal(h.match.commanderAbility(PLAYER), true);
    assert.equal(h.match.world.tick, tick, 'speech must not advance or wait on the clock');
    assert.deepEqual(h.match.takeMissionLines(), [
      {
        tick,
        speaker: 'Tidespeaker Ysolde Marr',
        text: 'All of them. Now, please.',
        voice: 'plateaus',
        speakerId: 'marr',
      },
      {
        tick,
        speaker: 'Tidespeaker Ysolde Marr, quietly, to nobody',
        text: 'It was always going to be a tide like this one. I used to think that meant I’d know.',
        voice: 'plateaus',
        speakerId: 'marr',
      },
    ]);
    assert.equal(h.match.commanderAbility(PLAYER), false);
    assert.deepEqual(h.match.takeMissionLines(), []);
    h.settle(1);
    assert.ok(h.match.world.tick > tick, 'the mission must keep running after the aside');
    assert.deepEqual(h.match.takeMissionLines(), [], 'the aside must not repeat next tick');
  });
});

describe('the bells, told to the plateau that rang them (§7, #2464)', () => {
  /** Every telling in `seconds` of a match, with the tick it was told on. */
  const toldIn = (h: Harness, seconds: number): (BellsRung & { tick: number })[] => {
    const told: (BellsRung & { tick: number })[] = [];
    let seen = h.own();
    for (let tick = 0; tick < SIM.TICK_HZ * seconds; tick++) {
      h.step();
      const own = h.own();
      if (own === seen) continue;
      seen = own;
      if (own?.bells !== undefined) told.push({ tick: own.tick, ...own.bells });
    }
    return told;
  };

  it('tells the opening bell on the first snapshot of the match, and it is one bell', () => {
    const h = harness(SEEDING_CONVOCATION);
    const told = toldIn(h, 5);
    assert.equal(told.length, 1, `told ${told.length} times`);
    assert.equal(told[0]!.tick, SIM.TICK_HZ / SIM.ECHO_HZ, 'late for the tick it rang on');
    const home = SEEDING_CONVOCATION.walk!.rows.find((row) => row.id === 'row-six')!;
    assert.equal(told[0]!.call, BellCall.Convened);
    assert.deepEqual(told[0]!.rows, [{ x: home.x, y: home.y, depth: PLATEAU_DEPTH_M }]);
    // And the water hears the one the player does. All seven at once is the act's, and
    // §4 says nobody has rung it.
    for (const row of SEEDING_CONVOCATION.walk!.rows) {
      const heard = h.bellSigAt(row.x, row.y);
      assert.equal(heard > 0, row.id === 'row-six', `${row.id} stands at SIG ${heard}`);
    }
  });

  it('tells a restart one bell for each row that had turned, in the order they turned', () => {
    const [first, second] = STALL_MISSION.walk!.rows;
    // Five rows on the tender's own ground and the sixth with somebody else on it, so the
    // walk stands at five when it comes back.
    const rows = [
      ...[0, 40, 80, 120, 160].map((dx) => ({ ...first!, id: `turned-${dx}`, x: ROW_A.x + dx })),
      second!,
    ];
    const h = harness({
      ...STALL_MISSION,
      walk: { ...STALL_MISSION.walk!, rows },
      objectives: [
        { ...STALL_MISSION.objectives[0]!, predicate: { kind: 'walk', count: rows.length } },
      ],
    });
    let before = 0;
    let told: BellsRung | undefined;
    let after = -1;
    for (let tick = 0; tick < SIM.TICK_HZ * 60 && told === undefined; tick++) {
      before = h.progress('walk');
      h.step();
      told = h.own()?.bells;
      after = h.progress('walk');
    }
    assert.equal(before, 5, 'the premise: five had turned');
    assert.equal(after, 0, 'told before the walk went back, or after');
    assert.equal(told?.call, BellCall.Altered);
    assert.deepEqual(
      told?.rows,
      rows.slice(0, 5).map(({ x, y }) => ({ x, y, depth: PLATEAU_DEPTH_M }))
    );
    // Its SIG is written by the acoustics pass, on the step after it is struck.
    h.step();
    assert.ok(
      told!.rows.every(({ x, y }) => h.bellSigAt(x, y) > 0),
      'the player was told of a bell nobody else could hear'
    );
  });

  it('says nothing of a walk that comes back with no row turned', () => {
    // Somebody on the first row from the start: ninety seconds, and nothing to ring.
    const onFirst = STALL_MISSION.parties.map((party) => ({
      ...party,
      units: party.units.map((unit) => (party.slot === PLAYER ? unit : { ...unit, ...ROW_A })),
    }));
    const h = harness({ ...STALL_MISSION, parties: onFirst });
    assert.deepEqual(toldIn(h, 2 * STALL_S + 2), []);
    assert.equal(h.progress('walk'), 0, 'the premise: no row turned');
  });

  it('tells the act on the next snapshot, every row at once, and tells it once', () => {
    const h = harness(WALK_MISSION);
    h.settle(HOLD_S + 1);
    const rungAt = h.match.world.tick;
    assert.equal(h.match.commanderAbility(PLAYER), true);
    h.match.commanderAbility(PLAYER);
    const told = toldIn(h, ACT_S + 2);
    assert.equal(told.length, 1, `told ${told.length} times`);
    assert.ok(told[0]!.tick - rungAt <= SIM.TICK_HZ / SIM.ECHO_HZ, 'a snapshot late');
    assert.equal(told[0]!.call, BellCall.Every);
    assert.deepEqual(
      told[0]!.rows,
      [ROW_A, ROW_B].map((row) => ({ ...row, depth: PLATEAU_DEPTH_M }))
    );
  });
});

describe('the Holdfast, as docs/mission-convocation.md §8 states it', () => {
  it('is taken by standing in it, and not by standing near it', () => {
    const h = harness(HOLD_MISSION);
    // The concern's hull opens in the far corner. Long enough for the hold to
    // have completed twice over if proximity counted.
    h.settle(HOLD_S + 3);
    assert.equal(h.status('holdfast'), ObjectiveStatus.Pending, 'the plateau was held from afar');
    const early = h.match.missionOver;
    assert.equal(early, null, 'the mission closed with nobody on the Holdfast');

    // Into it, and stood in it. Nothing is fired.
    for (let tick = 0; tick < SIM.TICK_HZ * 120; tick++) {
      if (tick % 60 === 0) h.match.orderMove(CONCERN, concernEid(h), 2625, 500, false);
      h.step();
      if (h.match.missionOver !== null) break;
    }
    assert.equal(h.status('holdfast'), ObjectiveStatus.Failed, 'the Holdfast was not taken');
    assert.equal(
      h.match.missionOver?.outcome,
      MissionOutcome.Lost,
      'an unmet keystone did not read the count as Lost'
    );
  });

  it('says so for the whole minute, with the minute’s own clock (#2596)', () => {
    // campaign.md §10 wants a failure told sixty seconds out. The row read the same on the last
    // second of a lost day as on any other, and its only clock was the tide's.
    const h = harness(HOLD_MISSION);
    const row = () => h.view()!.objectives.find((o) => o.id === 'holdfast')!;
    h.settle(0.5);
    const tide = row().endsAtTick;
    while (row().text !== "They're on it.") {
      if (h.match.world.tick % 60 === 0)
        h.match.orderMove(CONCERN, concernEid(h), 2625, 500, false);
      h.step();
      assert.equal(h.match.missionOver, null, 'the Holdfast fell, and nothing had said so');
    }
    assert.equal(row().gloss, 'Get them off.');
    const fallsAt = row().endsAtTick!;
    assert.ok(fallsAt - h.match.world.tick > (HOLD_S - 0.5) * SIM.TICK_HZ);
    // Off it again, and the row is its own, with the tide's clock.
    Position.x[concernEid(h)] = FAR.x;
    Position.y[concernEid(h)] = FAR.y;
    h.match.orderStop(CONCERN, concernEid(h));
    h.settle(0.5);
    assert.equal(row().text, 'Home is behind you.');
    assert.equal(row().endsAtTick, tide);
  });
});

/**
 * The concern's one hull, by entity id.
 *
 * Found through the world rather than through a snapshot, because there is no
 * snapshot for a scripted party — that is the whole point of `observe`. A test
 * may look; the mission may not, and `foreignPresence` is the only thing in the
 * runtime that does.
 */
function concernEid(h: Harness): number {
  for (const eid of movers(h.match.world)) {
    if (Owner.slot[eid] === CONCERN) return eid;
  }
  return 0;
}

describe('the Convocation literal, against its document', () => {
  const walk = SEEDING_CONVOCATION.walk!;

  it("walks §11's seven rows, in the document's order and at its coordinates", () => {
    assert.deepEqual(
      walk.rows.map((row) => [row.x, row.y]),
      [
        [1625, 500],
        [750, 875],
        [500, 1125],
        [1125, 1625],
        [1875, 1250],
        [2625, 625],
        [3375, 1000],
      ]
    );
    for (const row of walk.rows) assert.equal(row.radiusM, 400, `${row.id}: §11 authors 400 m`);
  });

  it('holds a row for sixty seconds under a ceiling of 26, and waits ninety before it restarts', () => {
    // §4: the ceiling is two above a moving tender's 18 and two below a
    // Corvette's 28, and it is the mission.
    assert.equal(walk.ceilingSig, 26);
    assert.equal(walk.holdTicks, 60 * SIM.TICK_HZ);
    assert.equal(walk.stallTicks, 90 * SIM.TICK_HZ);
    // §9 states the budget as the same ceiling, measured at the turning row —
    // the first budget in the campaign that is a place rather than a force.
    assert.equal(SEEDING_CONVOCATION.sigBudget, walk.ceilingSig);
  });

  it('rings at SIG 70 — the figure construction broadcasts at (§4.4)', () => {
    assert.equal(walk.bell.sig, 70);
    assert.equal(SEEDING_CONVOCATION.commanderAbility?.sig, 70);
  });

  it("carries characters.md's Convocation, both halves", () => {
    const act = SEEDING_CONVOCATION.commanderAbility!;
    assert.equal(act.radiusM, COMMANDER_ABILITY.CONVOCATION_RADIUS_M);
    assert.equal(act.speedMultiplier, COMMANDER_ABILITY.CONVOCATION_SPEED_MULTIPLIER);
    assert.equal(act.durationTicks, COMMANDER_ABILITY.CONVOCATION_DURATION_S * SIM.TICK_HZ);
    assert.equal(act.silentRunningImmunity, true, 'the immunity half is missing');
    // §13: "Build both halves or neither — a Convocation that made hulls fast
    // and did nothing to the vote is a speed buff in a mission about a vote."
    assert.equal(act.collapsesWalk, true, 'the bell does not collapse the circuit');
  });

  it('loses the plateau to sixty continuous seconds in the Holdfast, and closes there', () => {
    const hold = SEEDING_CONVOCATION.holds?.[0];
    assert.equal(hold?.region, 'holdfast');
    assert.equal(hold?.ticks, MISSION.FAILURE_TELEGRAPH_S * SIM.TICK_HZ);
    assert.equal(hold?.closes, true, '§9 resolves the mission at 14:00 if the Holdfast is held');
    const keystone = SEEDING_CONVOCATION.objectives.find((o) => o.id === hold?.objectiveId);
    assert.equal(keystone?.keystone, true, 'the one real failure is not the count’s keystone');
  });

  it('hands over active sonar and withholds only construction (§3, §4)', () => {
    const locked = SEEDING_CONVOCATION.locks.map((lock) => lock.ability);
    assert.deepEqual(locked, ['construction']);
  });

  it('reuses Tend’s map literal unchanged, which §11 chose it for', () => {
    assert.equal(SEEDING_CONVOCATION.mapId, SEEDING_TEND.mapId);
  });

  it("seeds the West Lane's clusters Tend re-seated, and row 3 alone is quiet on its own", () => {
    // §11: "the Tetherjelly clusters the player re-seated in Tend are here" —
    // the same three beats, not a retyping, so the two missions cannot drift
    // apart about where the lane's masking is.
    const clusters = (mission: MissionDefinition) =>
      mission.beats.filter(
        (beat) => beat.kind === 'creature' && beat.species === FaunaSpecies.Tetherjelly
      );
    assert.equal(clusters(SEEDING_CONVOCATION).length, 3);
    assert.deepEqual(clusters(SEEDING_CONVOCATION), clusters(SEEDING_TEND));

    // §13: the −0.10 PF the third row leans on is theirs, and no other row's.
    const h = harness(SEEDING_CONVOCATION);
    h.settle(1);
    const kelp = PROPAGATION_FACTOR[Biome.KelpForest];
    for (const row of walk.rows) {
      const pf = h.match.world.terrain.propagationAt(row.x, row.y);
      const expected = row.id === 'row-three' ? kelp - DRIFT.JELLY_PF_DELTA : kelp;
      assert.ok(
        Math.abs(pf - expected) < 1e-6,
        `${row.id} reads ${pf}; §11 has row 3 masked by one cluster and every other row bare`
      );
    }
  });

  it('closes at 19:00 as a conclusion — a tide turning is not a timer', () => {
    const resolve = SEEDING_CONVOCATION.beats.find((beat) => beat.kind === 'resolve');
    assert.equal(resolve?.atTick, 19 * 60 * SIM.TICK_HZ);
    assert.equal(resolve?.kind === 'resolve' && resolve.conclusion, true);
  });
});

describe('the assertion, left alone — docs/mission-convocation.md §5, §6 (#1289)', () => {
  it('fires on nothing, and nothing on the terrace volunteers fire on it', () => {
    // §6: "Nothing in the concern's force fires first on a row, a berth or a
    // tender". Armed and unmarked, its guns auto-acquired like any slot's: in
    // an idle run on seed 77 the corvettes killed both Draymaws inside four
    // minutes, the Cruiser killed watch-one and tender-one from the Holdfast
    // at 13:49, and gun-one then killed the Cruiser. Spared, and waiting at
    // 300 m rather than in the pack's water at 550 m, every hull and the pack
    // §5 hears "all mission" are whole when the Holdfast is taken.
    const map = missionMapById(SEEDING_CONVOCATION.mapId)!;
    const match = new Match(map, { mission: SEEDING_CONVOCATION, fauna: false, seed: 77 });
    const world = match.world;
    const seated = defineQuery([Owner, Health])(world).filter(
      (eid) =>
        hasComponent(world, Unit, eid) ||
        (hasComponent(world, Fauna, eid) && Fauna.species[eid] === FaunaSpecies.Draymaw)
    );
    const full = new Map(seated.map((eid) => [eid, Health.hp[eid]!]));
    // The creatures are beats, and beats fire on the first Echo tick.
    for (let tick = 0; tick < SIM.TICK_HZ; tick++) match.update(STEP_MS);
    for (const eid of defineQuery([Fauna, Health])(world)) {
      if (Fauna.species[eid] === FaunaSpecies.Draymaw) full.set(eid, Health.hp[eid]!);
    }
    assert.equal(
      [...full.keys()].filter((eid) => hasComponent(world, Fauna, eid)).length,
      2,
      'the premise: the pack is two Draymaws'
    );
    assert.equal(full.size, 14, 'the premise: nine hulls, three of the concern, two Draymaws');

    while (world.tick < T_END && match.missionOver === null) {
      match.update(STEP_MS);
      match.takeMissionView();
      match.takeMissionLines();
    }
    // An idle plateau loses the Holdfast to the Cruiser: §8's one failure,
    // taken by standing, which is the mission's point.
    assert.equal(match.missionOver?.outcome, MissionOutcome.Lost, 'the premise: the Holdfast fell');
    const hurt = [...full].filter(
      ([eid, hp]) => !hasComponent(world, Health, eid) || Health.hp[eid]! < hp
    );
    assert.equal(
      hurt.length,
      0,
      `${hurt.length} hulls or creatures were hurt or lost by the close`
    );
  });
});

describe('the tide, played on its own words (#2596)', () => {
  const ROW = new Set(SEEDING_CONVOCATION.walk!.rows.map(({ markerId }) => markerId));
  const isRow = (marker: { id: string }): boolean => ROW.has(marker.id);

  /** The authored mission, and a player who is handed the panel, the chart and the contacts. */
  function played(
    play: (at: {
      match: Match;
      own: EchoSnapshot;
      view: MissionView;
      row: (id: string) => MissionView['objectives'][number];
      send: (id: number, x: number, y: number) => void;
      hulls: (kind: UnitKind) => EchoSnapshot['units'];
    }) => void,
    until = T_END
  ) {
    const map = missionMapById(SEEDING_CONVOCATION.mapId)!;
    const match = new Match(map, { mission: SEEDING_CONVOCATION, fauna: false, seed: 77 });
    const said: string[] = [];
    let view: MissionView | null = null;
    while (match.world.tick < until && match.missionOver === null) {
      const own = match.update(STEP_MS)?.get(PLAYER);
      view = match.takeMissionView() ?? view;
      for (const { text } of match.takeMissionLines()) said.push(text);
      if (own === undefined || view === null || match.missionOver !== null) continue;
      const seen = view;
      play({
        match,
        own,
        view: seen,
        row: (id) => seen.objectives.find((o) => o.id === id)!,
        send: (id, x, y) => match.orderMove(PLAYER, id, x, y, false),
        hulls: (kind) => own.units.filter((unit) => unit.kind === kind),
      });
    }
    return { match, said, over: match.missionOver };
  }

  /** Sinks a scripted hull, or the player's own, without a shot. */
  const sink = (match: Match, slot: number, kind: UnitKind): void => {
    for (const eid of movers(match.world)) {
      if (Owner.slot[eid] === slot && Unit.kind[eid] === kind) Health.hp[eid] = 0;
    }
  };

  it('is won by a player who does what the rows say, as they say it', () => {
    // A quiet hull to each ring as it is drawn, the bell when a row is taken, the count once there
    // is one, and the Corvettes onto whoever stands on the Holdfast. Three plays without these
    // words were lost at 14:32, and so was one that had turned every row.
    const sent = new Map<number, string>();
    const told = new Set<string>();
    const { said, over } = played(({ match, own, view, row, send, hulls }) => {
      const walk = row('walk');
      told.add(walk.text);
      if (/^They're on the row/.test(walk.text) && view.ability?.available) {
        match.commanderAbility(PLAYER);
      }
      const rings = view.markers.filter(isRow);
      const quiet = [...hulls(UnitKind.Harvester), ...hulls(UnitKind.LightScout)];
      if (walk.status === ObjectiveStatus.Pending) {
        const busy = new Set(
          rings.flatMap(({ id }) => quiet.find((u) => sent.get(u.id) === id)?.id ?? [])
        );
        for (const ring of rings) {
          if (quiet.some(({ id }) => sent.get(id) === ring.id)) continue;
          const offM = (u: { x: number; y: number }) => Math.hypot(u.x - ring.x, u.y - ring.y);
          const next = quiet.filter(({ id }) => !busy.has(id)).sort((a, b) => offM(a) - offM(b))[0];
          if (next === undefined) continue;
          busy.add(next.id);
          sent.set(next.id, ring.id);
          send(next.id, ring.x, ring.y);
        }
      } else if (row('count').status === ObjectiveStatus.Pending) {
        const edge = view.markers.find(({ id }) => id === 'watch-edge')!;
        const [scout] = hulls(UnitKind.LightScout);
        if (scout !== undefined && sent.get(scout.id) !== edge.id) {
          sent.set(scout.id, edge.id);
          send(scout.id, edge.x, edge.y);
        }
      }
      if (!/^They're on the Holdfast/.test(row('holdfast').text)) return;
      const home = view.markers.find(({ id }) => id === 'holdfast')!;
      const there = own.contacts.find(
        (c) => c.kind !== undefined && Math.hypot(c.x - home.x, c.y - home.y) <= home.radiusM + 150
      );
      for (const { id } of there === undefined ? [] : hulls(UnitKind.Corvette)) {
        match.orderAttackContact(PLAYER, id, there!.id);
      }
    });
    assert.ok(over !== null, 'the tide turned');
    assert.equal(over.outcome, MissionOutcome.Complete, over.epilogue);
    assert.match(over.epilogue, /The count was read at the edge/);
    assert.match(over.epilogue, /we had to fire to arrange that/);
    const { rungTaken } = SEEDING_CONVOCATION.objectives[0]!.stands!;
    assert.ok(told.has(rungTaken.text), 'one waited beside a stranger, and was told so');
    // The bell was rung and the walk had closed, so nobody offers the one or asks for the other.
    assert.ok(said.some((text) => /^I'm not going to argue/.test(text)));
    for (const late of [
      /Ring it or don't/,
      /^There's a bell for all of this/,
      /take it to the edge/,
    ]) {
      assert.ok(!said.some((text) => late.test(text)), `said anyway: ${late}`);
    }
  });

  it('reads a day somebody fired on as one where somebody fired', () => {
    // Nine hulls were sunk in the first play of it, and the card said that nobody was hurt and that
    // it was done without firing. Every gun on the terrace holds until one is ordered to fire.
    let fired = false;
    let held = 0;
    let after = 0;
    const { over } = played(({ match, own, hulls }) => {
      const theirs = own.contacts.filter(({ faction }) => faction === Faction.Bathyarch);
      assert.ok(
        theirs.every(({ tier }) => tier >= 3),
        'the premise: named is classified'
      );
      if (!fired) held += theirs.filter(({ gunsHold }) => gunsHold).length;
      else if (match.world.tick > 5 * 60 * SIM.TICK_HZ) {
        after += theirs.length;
        assert.ok(
          theirs.every(({ gunsHold }) => gunsHold === undefined),
          'it woke them all'
        );
      }
      assert.ok(own.contacts.every((c) => c.gunsHold === undefined || c.tier >= 3));
      if (match.world.tick < 4 * 60 * SIM.TICK_HZ || fired) return;
      const [nearest] = theirs.filter(({ kind }) => kind === UnitKind.Corvette);
      if (nearest === undefined) return;
      for (const { id } of hulls(UnitKind.Corvette)) {
        match.orderAttackContact(PLAYER, id, nearest.id);
      }
      fired = [...movers(match.world)].some(
        (eid) => Owner.slot[eid] === CONCERN && !hasComponent(match.world, Spared, eid)
      );
      // And then nobody is left to keep the Cruiser off the Holdfast.
      if (fired) sink(match, PLAYER, UnitKind.Corvette);
    });
    assert.ok(held > 0 && after > 0, `${held} held on, and ${after} seen after`);
    assert.equal(over?.outcome, MissionOutcome.Lost);
    assert.match(over.epilogue, /^They're on the Holdfast, and we fired first\./);
    assert.doesNotMatch(over.epilogue, /[Nn]obody was hurt|without firing/);
  });

  it('says nothing of a hull that is gone, and offers a bell while there is one', () => {
    const HEAVY = [/^That's the big one over the lip/, /^The heavy's off the row line/];
    const idle = played(() => {});
    assert.equal(idle.over?.outcome, MissionOutcome.Lost);
    assert.match(
      idle.over.epilogue,
      /^They're on the Holdfast\. Nobody was hurt/,
      'and nobody was'
    );
    for (const line of HEAVY)
      assert.ok(
        idle.said.some((text) => line.test(text)),
        `${line}`
      );

    const sunk = played(({ match }) => {
      if (match.world.tick > 8 * 60 * SIM.TICK_HZ) sink(match, CONCERN, UnitKind.Cruiser);
    });
    // Home was kept, and nobody fired: a card that said somebody had was read over it.
    assert.equal(sunk.over?.outcome, MissionOutcome.Partial);
    assert.match(sunk.over.epilogue, /we did not have to shoot anybody to arrange that/);
    for (const line of HEAVY) assert.ok(!sunk.said.some((text) => line.test(text)), `${line}`);
    for (const line of [/Ring it or don't/, /^There's a bell for all of this/]) {
      assert.ok(
        sunk.said.some((text) => line.test(text)),
        `unrung, and not offered: ${line}`
      );
    }
  });

  it('says nothing over hulls that were fired on, or are gone (#2596)', () => {
    const LANE = /^Three on the lane/;
    const NOTICE = /Nothing will be fired upon/;
    const ROWS = /^They've been on our rows for eleven minutes/;
    const BELL = /^There's a bell for all of this/;
    const idle = played(() => {}, 4 * 60 * SIM.TICK_HZ);
    for (const line of [LANE, NOTICE]) {
      assert.ok(
        idle.said.some((text) => line.test(text)),
        `the control: ${line}`
      );
    }
    const { said } = played(
      ({ match }) => {
        for (const eid of movers(match.world)) {
          if (Owner.slot[eid] === CONCERN) wakeSpared(match.world, eid, PLAYER);
        }
        const all = [UnitKind.Cruiser, UnitKind.Corvette];
        if (match.world.tick > 8 * 60 * SIM.TICK_HZ)
          for (const kind of all) sink(match, CONCERN, kind);
      },
      16 * 60 * SIM.TICK_HZ
    );
    for (const line of [LANE, NOTICE, ROWS]) {
      assert.ok(!said.some((text) => line.test(text)), `said anyway: ${line}`);
    }
    assert.ok(
      said.some((text) => BELL.test(text)),
      'and the walk still turns, so the bell is still offered'
    );
  });

  it('asks for no scout once both are lost (#2596)', () => {
    let row: MissionView['objectives'][number] | undefined;
    played((at) => {
      if (at.match.world.tick > SIM.TICK_HZ) sink(at.match, PLAYER, UnitKind.LightScout);
      row = at.row('count');
    }, 5 * SIM.TICK_HZ);
    assert.equal(row?.status, ObjectiveStatus.Failed);
    assert.match(row.gloss!, /^Both Light Scouts are lost/);
  });

  it('nor has Marr ask at 17:00 for somebody to carry the count, with nobody left to', () => {
    const ASKS = /somebody take it to the edge/;
    /** To 17:00, with nobody there to take the Holdfast and close the day at 14:00. */
    const asked = (scouts: boolean): boolean =>
      played(
        ({ match }) => {
          if (match.world.tick < SIM.TICK_HZ) return;
          for (const kind of [UnitKind.Cruiser, UnitKind.Corvette]) sink(match, CONCERN, kind);
          if (!scouts) sink(match, PLAYER, UnitKind.LightScout);
        },
        17 * 60 * SIM.TICK_HZ + SIM.TICK_HZ
      ).said.some((text) => ASKS.test(text));
    assert.equal(asked(true), true, 'the control: she asks while there is somebody');
    assert.equal(asked(false), false);
  });
});
