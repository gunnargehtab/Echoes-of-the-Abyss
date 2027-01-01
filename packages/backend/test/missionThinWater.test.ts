/**
 * The Second Seeding 2, read and run — docs/mission-thin-water.md.
 *
 * `missions.test.ts` holds every mission to §10's conventions; this file holds
 * Thin Water to the things only its own document claims. Five of them are
 * worth the fourteen simulated minutes each:
 *
 * - **The escort hold is the teaching load** (§4). Ten tenders stop when the
 *   escorts leave, and they stop without a beat, a line or a status change —
 *   which is the mission's own argument that leaving is an action with a cost.
 * - **The count is hulls and the reading is people** (§8). The souls are
 *   authored per hull and the terminal predicate does not look at them, so six
 *   home is thirty-one people or fifty and the count is the same in both runs.
 *   The close says which, off the hulls the count was taken from (#2471).
 * - **The countdown is made of sounds stopping** (§7). Seven housings, ends
 *   thirty seconds apart from the east, and the last one sixty seconds before
 *   the closure — campaign.md §10 paid by subtraction rather than by an alarm,
 *   which the generic telegraph test cannot see because it measures `loud`
 *   creature beats and this mission has none.
 * - **§8's three results are three results** (§8), including the Partial rung
 *   that a single terminal row could not have produced.
 * - **The challenge is fired by being heard** (§6, §9), and — the row §13 got
 *   wrong and this PR corrects — by the corridor entire rather than by its
 *   escort alone. The frame's turrets listen, and they out-hear the Corvettes
 *   standing off it.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  Biome,
  MISSION,
  MissionOutcome,
  ObjectiveStatus,
  PROPAGATION_FACTOR,
  ResolutionTier,
  SIM,
  UnitKind,
  detectionRatio,
  type EchoSnapshot,
} from '@echoes/shared';
import { defineQuery, hasComponent } from 'bitecs';
import { Health, MoveOrder, Owner, Position, Structure, Unit } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { KELL_SHOULDER, mapById, missionMapById } from '../src/sim/maps/index.ts';
import {
  MissionRuntime,
  SEEDING_THIN_WATER,
  type MissionCommandSink,
  type MissionDefinition,
} from '../src/sim/missions/index.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { createSimWorld } from '../src/sim/world.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const PLAYER = SEEDING_THIN_WATER.playerSlot;
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

/** §11 — the extraction region's middle, where the count is taken. */
const THE_GATE = { x: 750, y: 125 };
/**
 * The south road, clear of the frame's guns.
 *
 * §5 stands two Sentinel Turrets on the tension frame at y = 1,500 and a
 * turret reaches 700 m, so a column that runs west along y ≈ 2,100 is inside
 * their envelope for two kilometres and loses most of itself crossing. These
 * two legs hold 900 m and better off the frame, which is the mission being
 * played rather than driven through.
 */
const THE_SOUTH_ROAD = [
  { x: 2100, y: 2400 },
  { x: 800, y: 2100 },
];
/**
 * Rell speaks four times and three of them are procedure on the clock (§5).
 * Only the challenge is on the open channel, so the speaker is what tells the
 * condition-fired beat apart from the scheduled ones.
 */
const CHALLENGER = 'Corridor Warden Anse Rell, on the open channel';

/**
 * The literal for a world with no hull in it, where the count would be read at once: there is
 * nobody left who could come (§8).
 */
const UNATTENDED = { ...SEEDING_THIN_WATER, lastCall: undefined };

/** Nothing on this mission's conditional list gives an order, so nothing lands here. */
const SINK: MissionCommandSink = {
  applyMove: () => {},
  applyDepth: () => true,
  applySilent: () => {},
  applyPing: () => {},
};

const tenderTags = (): string[] =>
  SEEDING_THIN_WATER.parties
    .filter((party) => party.slot === PLAYER)
    .flatMap((party) => party.units)
    .filter((unit) => unit.role === 'tender')
    .map((unit) => unit.tag);

function thinWaterMatch(seed = 11): Match {
  const map = missionMapById(SEEDING_THIN_WATER.mapId)!;
  return new Match(map, { mission: SEEDING_THIN_WATER, fauna: false, seed });
}

interface Run {
  outcome: MissionOutcome;
  epilogue: string;
  resolvedAtTick: number;
  lines: string[];
  lastSnapshot: EchoSnapshot;
}

/**
 * Run the mission out, letting `drive` give orders on the Echo ticks it wants.
 *
 * Orders go in on Echo ticks rather than every sim tick because that is the
 * cadence the player's own snapshot arrives at, and driving off a snapshot the
 * server has not sent yet would be a test playing a game nobody can play.
 */
function runOut(match: Match, drive?: (own: EchoSnapshot, match: Match) => void): Run {
  let last: EchoSnapshot | undefined;
  const lines: string[] = [];
  for (let tick = 0; tick <= T(14, 30); tick++) {
    const snapshots = match.update(STEP_MS);
    const own = snapshots?.get(PLAYER);
    if (own !== undefined) {
      last = own;
      drive?.(own, match);
    }
    match.takeMissionView();
    for (const line of match.takeMissionLines()) lines.push(line.speaker);
    if (match.missionOver !== null) break;
  }
  const over = match.missionOver;
  assert.ok(over !== null, 'the count was never read');
  assert.ok(last !== undefined, 'the column never resolved');
  return {
    outcome: over.outcome,
    epilogue: over.epilogue,
    resolvedAtTick: match.world.tick,
    lines,
    lastSnapshot: last,
  };
}

/**
 * A player snapshot holding nothing but the one fact the `tolerance` predicate
 * reads: how well somebody else currently has the force.
 */
function heardAs(tick: number, tier: ResolutionTier): EchoSnapshot {
  return {
    tick,
    units: [],
    structures: [],
    ordnance: [],
    contacts: [],
    peakSig: 0,
    berths: { used: 0, granted: 0 },
    refits: [],
    nodules: 0,
    crystal: 0,
    biomass: 0,
    exposure: { tier, trackedCount: tier >= ResolutionTier.Bearing ? 1 : 0 },
    selfEvents: [],
    draw: { rate: 0, sources: [] },
    driftHealth: [],
    marks: [],
  } as unknown as EchoSnapshot;
}

/** Order every hull the player still holds along a route, once. */
function sendAll(
  own: EchoSnapshot,
  match: Match,
  route: readonly { x: number; y: number }[]
): void {
  for (const unit of own.units) {
    route.forEach((leg, index) => match.orderMove(PLAYER, unit.id, leg.x, leg.y, index > 0));
  }
}

/**
 * Play the mission the way §4 says it has to be played: the escorts keep
 * station on the column instead of outrunning it.
 *
 * A Corvette makes 85 m/s and a loaded Harvester 40, so a single order to a
 * far waypoint separates them inside twenty seconds and the hold strands the
 * freight — which is the previous test, and is also why a drive that wants to
 * reach the gate has to re-order the escorts onto the column every pass.
 * `carry` is which tenders are going, by load-out order from zero; the rest
 * are left where the mission seated them.
 */
function shepherd(
  route: readonly { x: number; y: number }[],
  carry: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
): (own: EchoSnapshot, match: Match) => void {
  let leg = 0;
  // The carried hulls are chosen once, by id. Re-picking "the first three
  // Harvesters" every pass would silently promote a tender left at the face
  // into the column the moment one of the three died, and the escorts would
  // turn round to keep station on a hull that was never going.
  let carried: Set<number> | null = null;
  return (own, match) => {
    if (carried === null) {
      carried = new Set(
        own.units
          .filter((unit) => unit.kind === UnitKind.Harvester)
          .filter((_, index) => carry.includes(index))
          .map((unit) => unit.id)
      );
    }
    const tenders = own.units.filter((unit) => carried!.has(unit.id));
    const escorts = own.units.filter((unit) => unit.kind === UnitKind.Corvette);
    if (tenders.length === 0) return;
    const cx = tenders.reduce((a, unit) => a + unit.x, 0) / tenders.length;
    const cy = tenders.reduce((a, unit) => a + unit.y, 0) / tenders.length;
    const here = route[Math.min(leg, route.length - 1)]!;
    if (leg < route.length - 1 && Math.hypot(cx - here.x, cy - here.y) < 250) leg += 1;
    const target = route[Math.min(leg, route.length - 1)]!;
    for (const tender of tenders) match.orderMove(PLAYER, tender.id, target.x, target.y, false);
    // The escorts hold the column's own water. Forward of it is §4's first
    // decision and not a test's to make.
    for (const escort of escorts) match.orderMove(PLAYER, escort.id, cx, cy, false);
  };
}

describe('the Kell Shoulder, as docs/mission-thin-water.md §11 paints it', () => {
  it('is thin water, and that is the whole argument', () => {
    // §1's table is arithmetic over a shipped constant rather than a proposal:
    // the shoulder is Open Water, Open Water is PF 1.0, and a loaded tender at
    // 18 therefore reaches a listener as 18 rather than as the 9.9 the
    // Commune's entire economy is quoted at. Asserted against the constant so
    // that a biome re-tune would fail here, where the mission's argument is,
    // rather than silently change what the mission is about.
    const shoulder = KELL_SHOULDER.regions[0]!;
    assert.equal(shoulder.biome, Biome.OpenWater, '§11: the Shoulder is painted first, and bare');
    assert.equal(PROPAGATION_FACTOR[Biome.OpenWater], 1.0, '§1: nothing is taken back');
    assert.equal(PROPAGATION_FACTOR[Biome.KelpForest], 0.55, "§1: the gardens' 45%");
    assert.equal(
      18 * PROPAGATION_FACTOR[Biome.KelpForest],
      9.9,
      '§1: the number home is quoted at'
    );
  });

  it('transcribes §11 row for row, on the cell grid, in the table order', () => {
    // The document's table, verbatim, in the order it reads — painting order is
    // load-bearing (`terrainFor` writes later regions over earlier ones), and
    // §11 says the Shoulder is painted first and everything else is cut into it.
    assert.deepEqual(
      KELL_SHOULDER.regions.map((region) => [
        region.x,
        region.y,
        region.widthM,
        region.heightM,
        region.biome,
        region.floorM,
      ]),
      [
        [0, 0, 5000, 3000, Biome.OpenWater, 340],
        [0, 1250, 5000, 500, Biome.OpenWater, 420],
        [0, 2500, 5000, 500, Biome.AbyssalTrench, 900],
        [1750, 1750, 1000, 750, Biome.ThermalVein, 620],
        [3750, 1750, 1250, 750, Biome.KelpForest, 300],
        [0, 250, 2000, 750, Biome.KelpForest, 280],
        [250, 0, 1000, 250, Biome.KelpForest, 260],
      ]
    );
    for (const region of KELL_SHOULDER.regions) {
      for (const metres of [region.x, region.y, region.widthM, region.heightM]) {
        assert.equal(metres % KELL_SHOULDER.cellM, 0, `${region.note}: off the 250 m cell grid`);
      }
    }
    assert.equal(KELL_SHOULDER.floorM, 340, '§11: base floor 340');
    assert.deepEqual(
      KELL_SHOULDER.spawns.map((s) => [s.x, s.y]),
      [[4375, 2125]],
      '§11: one spawn'
    );
    assert.deepEqual(KELL_SHOULDER.resources, [], '§11: no nodule fields and no crystal');
    assert.deepEqual(KELL_SHOULDER.hazards, [], '§11: the weather is other people');
  });

  it('keeps the quiet way below the corridor rather than beside it', () => {
    // §11's Vent Under-run is the map's one mask and its whole point is that
    // it is a *detour in depth*: 0.45 water, 280 m below the shoulder's own
    // floor, and 200 m below the spur it runs under. A vent painted level with
    // the corridor would be a free route rather than a priced one.
    const spurFloor = KELL_SHOULDER.regions[1]!.floorM!;
    const ventFloor = KELL_SHOULDER.regions[3]!.floorM!;
    assert.equal(KELL_SHOULDER.regions[3]!.biome, Biome.ThermalVein);
    assert.equal(PROPAGATION_FACTOR[Biome.ThermalVein], 0.45, "§1: the map's one mask");
    assert.equal(ventFloor - KELL_SHOULDER.floorM!, 280, '§11: 280 m down off the shoulder');
    assert.ok(ventFloor > spurFloor, '§11: the quiet way is the deep way');
  });

  it('is a mission map and is not in the public catalogue', () => {
    assert.equal(KELL_SHOULDER.seats, 1, '§11: one seat, not balanced');
    assert.equal(mapById('kell-shoulder'), undefined, 'the skirmish screen would offer it');
    assert.equal(missionMapById('kell-shoulder'), KELL_SHOULDER, 'resolved by mission id only');
  });
});

describe('the column, as docs/mission-thin-water.md §3 loads it', () => {
  const player = SEEDING_THIN_WATER.parties.find((party) => party.slot === PLAYER)!;

  it('carries sixty-eight people in ten uneven parcels', () => {
    const souls = player.units
      .filter((unit) => unit.role === 'tender')
      .map((unit) => unit.souls ?? 0);
    assert.deepEqual(souls, [4, 6, 9, 5, 7, 3, 11, 6, 8, 9], '§3, in the document’s order');
    assert.equal(
      souls.reduce((a, b) => a + b, 0),
      68,
      '§9, 01:30: ten hulls, sixty-eight aboard, and you do not round it'
    );
  });

  it('prices six hulls at thirty-one people or at fifty, which is the order of march', () => {
    // §8's argument for the whole arrangement, as arithmetic: the terminal
    // count is six *hulls* and does not read `souls` at all, so the same
    // result is two different evenings. If this ever came out equal, the
    // mission would have become a scoreboard.
    const souls = player.units
      .filter((unit) => unit.role === 'tender')
      .map((unit) => unit.souls ?? 0);
    const ascending = [...souls].sort((a, b) => a - b);
    const worst = ascending.slice(0, 6).reduce((a, b) => a + b, 0);
    const best = ascending.slice(4).reduce((a, b) => a + b, 0);
    assert.equal(worst, 31, '§8: six hulls out is thirty-one people');
    assert.equal(best, 50, '§8: or it is fifty');
  });

  it('grows two hulls that can shoot, and arms nothing else', () => {
    const armed = player.units.filter((unit) => unit.armed === true);
    assert.deepEqual(
      armed.map((unit) => unit.tag),
      ['escort-one', 'escort-two'],
      '§3: two escorts, and the whole of what the Commune fields as armament'
    );
    for (const escort of armed) {
      assert.equal(escort.kind, UnitKind.Corvette, '§3: a Corvette hull, Commune-grown');
      assert.equal(escort.pressureRating, 2, '§3: PR-2');
    }
    for (const tender of player.units.filter((unit) => unit.role === 'tender')) {
      assert.equal(tender.kind, UnitKind.Harvester, '§3: the harvester hull');
      assert.equal(tender.pressureRating, 1, '§3: PR-1, so the vent is a price and not a mask');
    }
  });

  it('gives the watch no role at all, because §8 declines to grade it', () => {
    // Two Light Scouts sent east to be heard is §4's fourth decision and an
    // unhinted one. A role would put them in a counter — `escort` would let
    // them satisfy the hold and delete §4 outright, `tender` would put them in
    // the count — so they carry neither, and no objective names them.
    const watch = player.units.filter((unit) => unit.kind === UnitKind.LightScout);
    assert.equal(watch.length, 2, '§3: two watch scouts');
    for (const scout of watch) assert.equal(scout.role, undefined, '§8: graded in no direction');
  });

  it('leaves Silent Running present and unfenced, and locks the ping', () => {
    // §3: the button works, it works perfectly, and it is simply not what is
    // being asked. Fencing it would make the mission's point for the player.
    const locked = new Set(SEEDING_THIN_WATER.locks.map((lock) => lock.ability));
    assert.ok(locked.has('activeSonar'), 'campaign.md §10 withholds the ping until mission 3');
    assert.ok(locked.has('construction'), '§3: nothing to build with and nothing to build it on');
    assert.ok(!locked.has('weapons'), '§3: the escorts are armed');
    assert.equal(
      SEEDING_THIN_WATER.silenceCeilingSig,
      100,
      '§3: nobody lends this column an order'
    );
    assert.equal(SEEDING_THIN_WATER.arrayTag, undefined, 'no array, so no ledger');
    assert.equal(SEEDING_THIN_WATER.sigBudget, 30, '§4 and §9: thirty, a ceiling');
  });
});

describe('the objective, as docs/mission-thin-water.md §8 chooses it', () => {
  const byId = (id: string) => SEEDING_THIN_WATER.objectives.find((o) => o.id === id)!;

  it('counts hulls at the gate, and counts nothing else', () => {
    const column = byId('column');
    assert.deepEqual(column.predicate, {
      kind: 'extract',
      role: 'tender',
      region: 'holdfast-gate',
      count: 6,
    });
    // §8, three times over: no `loaded` flag, no `deliver` row, and no lift
    // anywhere in the mission. A tender that arrives empty is a tender that
    // arrived, and what the column banked is never a rung on the ladder.
    assert.equal(SEEDING_THIN_WATER.lifts, undefined, '§8: the harvest is not counted at all');
    for (const objective of SEEDING_THIN_WATER.objectives) {
      const predicate = objective.predicate;
      assert.notEqual(predicate.kind, 'deliver', '§8: the stockpile predicate is not used');
      if (predicate.kind === 'extract') {
        assert.equal(
          predicate.loaded,
          undefined,
          '§8: no loaded flag, or the harvest is the mission'
        );
      }
    }
  });

  it('authors the middle rung §8 tabulates, which one terminal row cannot reach', () => {
    // `runtime.ts` reads the ladder off how many *terminal* objectives were
    // met: all of them is Complete, none is Lost, and some is Partial. §8's
    // Results table has three rows — six or more, one to five, none — so it
    // needs two terminal rows, exactly as Sorrowgate's count of fourteen needs
    // its two. The ask the player is given is still six.
    const terminal = SEEDING_THIN_WATER.objectives.filter((o) => o.terminal === true);
    assert.deepEqual(
      terminal.map((o) => (o.predicate.kind === 'extract' ? o.predicate.count : NaN)),
      [6, 1],
      '§8: six is the column, and one is the floor of the middle rung'
    );
    for (const objective of terminal) {
      assert.notEqual(objective.keystone, true, '§8 names no identity: any six will do');
    }
  });

  it('hangs both further readings off their own non-terminal objectives', () => {
    const allTen = byId('all-ten');
    const escorts = byId('escorts');
    assert.notEqual(allTen.terminal, true, '§8: unmet in almost every run, and decides nothing');
    assert.notEqual(escorts.terminal, true, '§8: the escorts exist to be spent');
    assert.deepEqual(escorts.predicate, { kind: 'survive', role: 'escort', count: 2 });
    for (const objective of [allTen, escorts]) {
      assert.ok(
        objective.reading !== undefined,
        `${objective.id}: prints nothing beneath the count`
      );
      assert.ok(objective.reading.met.trim().length > 0);
      assert.ok(objective.reading.unmet.trim().length > 0);
    }
    // True of one lost as of two, whenever it was (#2591).
    assert.match(
      escorts.reading!.unmet,
      /didn’t bring both of them home/,
      '§8: the line it is about'
    );
  });

  it('reads all three of Marr’s results, and never calls the middle one a failure', () => {
    assert.match(SEEDING_THIN_WATER.epilogue[MissionOutcome.Complete], /^Six was the number/);
    assert.match(SEEDING_THIN_WATER.epilogue[MissionOutcome.Partial], /^Fewer than we agreed/);
    assert.match(SEEDING_THIN_WATER.epilogue[MissionOutcome.Partial], /This is a result/);
    assert.match(SEEDING_THIN_WATER.epilogue[MissionOutcome.Lost], /^The count is nobody/);
  });
});

describe('the countdown, as docs/mission-thin-water.md §7 builds it', () => {
  const housings = SEEDING_THIN_WATER.parties.flatMap((party) => party.emitters ?? []);

  it('is seven housings going out from the east, one at a time', () => {
    assert.equal(housings.length, 7, '§7: seven pump housings along the corridor');
    // East to west, in authored order, and each one ends thirty seconds after
    // the one before it — §9's "09:00-11:30, at a walking pace".
    const xs = housings.map((emitter) => emitter.x);
    assert.deepEqual(xs, [4800, 4200, 3600, 3000, 2400, 1800, 1200], '§7: east to west');
    assert.deepEqual(
      housings.map((emitter) => emitter.untilTick),
      [T(9), T(9, 30), T(10), T(10, 30), T(11), T(11, 30), T(12)],
      '§9: the first at 09:00 and one every thirty seconds after it'
    );
    for (const emitter of housings) {
      assert.equal(emitter.fromTick, undefined, '§7: from 00:00 the player hears the corridor');
    }
    // §7: "struck on its own schedule". Emitters have no per-emitter phase, so
    // seven housings on one period would sound as one machine, and the rhythm
    // that runs east to west would be a single beat instead.
    assert.ok(
      new Set(housings.map((emitter) => emitter.periodTicks)).size > 1,
      '§7: seven machines on one schedule is one machine'
    );
  });

  it('pays campaign.md §10’s sixty seconds by subtraction rather than by an alarm', () => {
    // The generic telegraph test in `missions.test.ts` measures the gap between
    // the last `loud` creature beat and the close, and this mission closes as a
    // conclusion with no loud beat at all — §8: "the mission is not failed on a
    // timer and does not end on one". The failure it *does* have is the closure
    // at 13:00, and its warning is a machine stopping. So §10 is measured here,
    // where this mission actually spends it.
    const last = SEEDING_THIN_WATER.parties
      .flatMap((party) => party.emitters ?? [])
      .reduce((latest, emitter) => Math.max(latest, emitter.untilTick ?? 0), 0);
    const closure = SEEDING_THIN_WATER.beats.find(
      (beat) =>
        beat.kind === 'say' && beat.speaker.startsWith('Corridor Warden') && beat.atTick === T(13)
    );
    assert.ok(closure !== undefined, '§9: the corridor closes at 13:00');
    assert.equal(last, T(12), '§9: the last housing before the crossing goes quiet at 12:00');
    assert.equal(
      (closure.atTick - last) / SIM.TICK_HZ,
      MISSION.FAILURE_TELEGRAPH_S,
      '§8: sixty seconds, and that is the whole warning'
    );
    // Nothing announces it, which is the other half of §7's claim: no beat
    // fires at the same tick as the last housing's silence.
    assert.ok(
      !SEEDING_THIN_WATER.beats.some((beat) => beat.kind === 'say' && beat.atTick === T(12)),
      '§7: nothing announces it and nothing labels it'
    );
  });

  it('closes as a conclusion, because every one of §8’s results is a reading', () => {
    const resolve = SEEDING_THIN_WATER.beats.find((beat) => beat.kind === 'resolve')!;
    assert.equal(resolve.atTick, T(14), '§9: the count is read at 14:00');
    assert.equal(resolve.conclusion, true, '§8: the mission does not end on a timer');
    for (const beat of SEEDING_THIN_WATER.beats) {
      if (beat.kind !== 'creature') continue;
      assert.equal(
        beat.loud,
        false,
        '§9: the pack arrives after the exchange, not before the close'
      );
    }
  });
});

describe('the challenge, and who is actually listening — §6, §9, §13', () => {
  it('is four minutes of Bearing, cumulative, and closes nothing', () => {
    const heard = (SEEDING_THIN_WATER.conditionalBeats ?? []).filter(
      ({ when }) => when.kind === 'tolerance'
    );
    assert.equal(heard.length, 1, '§9: one beat fired by exposure rather than by the clock');
    const challenge = heard[0]!;
    assert.equal(challenge.kind, 'say', '§12: Rell asks a bearing for an asset number');
    assert.deepEqual(challenge.when, {
      kind: 'tolerance',
      ticks: T(4),
      tier: ResolutionTier.Bearing,
    });
    assert.match(
      challenge.kind === 'say' ? challenge.text : '',
      /second time of asking/,
      '§12, verbatim'
    );
  });

  it('is heard by the corridor entire, which is what makes the literal honest', () => {
    // §13 used to say the `tolerance` condition was honest "only because the
    // corridor's escort is the only listener authored on this map". It never
    // was: `spawnStructure` grants `Acoustic`, `echoLayer.ts` queries
    // [Position, Acoustic, Owner, Health], and §5 stands two Sentinel Turrets
    // on the tension frame. What is true — and what §13 now says — is that
    // every listener on this map belongs to the corridor, so "heard" and
    // "heard by the corridor" are the same fact.
    const scripted = SEEDING_THIN_WATER.parties.filter((party) => party.slot !== PLAYER);
    assert.ok(scripted.length > 0);
    for (const party of scripted) {
      assert.equal(
        party.faction,
        SEEDING_THIN_WATER.parties.find((p) => p.slot !== PLAYER)!.faction,
        'a second navy on this map would make the condition mean something else'
      );
      assert.notEqual(party.faction, SEEDING_THIN_WATER.playerFaction);
    }
    const turrets = scripted.flatMap((party) => party.structures ?? []);
    assert.equal(turrets.length, 2, '§5: two Sentinel Turrets on the tension frame');
  });

  it('is answered by the frame before the hulls standing off it', () => {
    // The measurement §13's correction rests on. Through PF 1.0, a loaded
    // tender at SIG 18 stands at Bearing to a turret's HYD 55 further out than
    // to a Corvette's HYD 50 — so the works party's turrets, which sit *on*
    // the corridor rather than off it, are the corridor's first ears.
    const bearingRange = (hyd: number): number => {
      let low = 1;
      let high = 20000;
      for (let i = 0; i < 60; i++) {
        const mid = (low + high) / 2;
        if (detectionRatio(18, 1.0, mid, hyd) >= 1.5) low = mid;
        else high = mid;
      }
      return Math.round(low);
    };
    const turret = bearingRange(55);
    const corvette = bearingRange(50);
    const cruiser = bearingRange(65);
    assert.equal(turret, 1663, 'the frame hears a loaded tender at Bearing to 1,663 m');
    assert.equal(corvette, 1566, 'a Corvette to 1,566 m');
    assert.equal(cruiser, 1846, 'the Cruiser to 1,846 m');
    assert.ok(turret > corvette, '§13: the turrets out-hear the Corvettes standing off the frame');
  });

  it('does not fire on a column that stays out of the corridor’s ears', () => {
    // The condition is the player's own exposure tally and not a trigger
    // volume (§9), so a column that never moves is never challenged — and the
    // literal opens with nothing on the map holding it at Bearing, which is
    // what keeps the beat a fact about how the mission was played.
    //
    // Bearing, not Silent, and the bar is a measurement now rather than a
    // consequence of nobody listening: since #323 the Echo pass resolves for
    // the three scripted parties, and the corridor's Cruiser at (2100, 450)
    // holds an idle Corvette at the muster at Tier 1 from 2,600 m — a smudge,
    // which §6 says is free. It was this test that found the second element
    // parked 1,945 m from the muster, inside its own Bearing range.
    const match = thinWaterMatch();
    for (let tick = 0; tick <= T(5); tick++) {
      const own = match.update(STEP_MS)?.get(PLAYER);
      if (own === undefined) continue;
      assert.ok(
        own.exposure.tier < ResolutionTier.Bearing,
        `held at ${ResolutionTier[own.exposure.tier]} at rest, on tick ${tick}`
      );
      match.takeMissionView();
      const spoke = match.takeMissionLines().map((line) => line.speaker);
      assert.ok(!spoke.includes(CHALLENGER), 'Rell challenged a column nobody had heard');
    }
  });

  it('fires in a live match, off the exposure the corridor’s own ears resolve (#323)', () => {
    // The half the runtime-driven test below cannot assert: that a scripted
    // party's hearing reaches `EchoSnapshot.exposure` at all. It did not
    // before #323 — `MissionRuntime.install` seated only the player, the Echo
    // Layer materialised exposure for seated slots alone, and this beat was
    // authored against a number that could never leave zero.
    //
    // The escorts are sent to stand a kilometre south of the frame's eastern
    // turret: inside its HYD 55 ears — a Corvette at 28 is Bearing to 2,191 m
    // — and outside its 700 m guns, so the column is heard and nothing is
    // shot. Four minutes of that is the challenge, at the corridor's cadence
    // and nobody else's.
    const match = thinWaterMatch();
    const post = { x: 2150, y: 2500 };
    let sent = false;
    let heardAt = -1;
    let challengedAt = -1;
    for (let tick = 0; tick <= T(6); tick++) {
      const own = match.update(STEP_MS)?.get(PLAYER);
      if (own === undefined) continue;
      if (!sent) {
        sent = true;
        for (const unit of own.units) {
          if (unit.kind === UnitKind.Corvette) match.orderMove(PLAYER, unit.id, post.x, post.y);
        }
      }
      if (heardAt < 0 && own.exposure.tier >= ResolutionTier.Bearing) heardAt = tick;
      match.takeMissionView();
      if (match.takeMissionLines().some((line) => line.speaker === CHALLENGER)) {
        challengedAt = tick;
        break;
      }
    }
    assert.ok(heardAt >= 0, 'the frame never resolved the escorts standing under it');
    assert.ok(heardAt < T(1), `the escorts were first heard at Bearing on tick ${heardAt}`);
    assert.ok(challengedAt > 0, 'four minutes at Bearing and Rell said nothing');
    // The tally counts the pass that first hears them, so the 1,200th pass at
    // Bearing — four minutes at 5 Hz — falls one Echo interval short of
    // `heardAt + T(4)`, and any pass the corridor loses them pushes it later.
    const interval = SIM.TICK_HZ / SIM.ECHO_HZ;
    assert.ok(
      challengedAt >= heardAt + T(4) - interval,
      `challenged early, on tick ${challengedAt} after first being heard on ${heardAt}`
    );
    assert.ok(challengedAt <= heardAt + T(4, 5), `challenged late, on tick ${challengedAt}`);
  });

  it('fires on the pass that enters the two hundred and fortieth second', () => {
    // Driven at the runtime, the way `missionExposure.test.ts` drives the same
    // mechanism, because this is the tick-precise half: that Rell's challenge
    // is keyed to four minutes of Bearing and arrives on the pass that spends
    // the last of them, not one pass late. The live-match half — that the
    // corridor's hearing reaches the tally at all — is the test above, and it
    // is a separate test because it was a separate bug (#323).
    const runtime = new MissionRuntime(UNATTENDED);
    const world = createSimWorld(Terrain.demo(), 1 / SIM.TICK_HZ, 3);
    const interval = SIM.TICK_HZ / SIM.ECHO_HZ;
    const passes = T(4) / interval;
    const lines: string[] = [];
    let firedOn = -1;
    for (let pass = 1; pass <= passes + 5; pass++) {
      world.tick = pass * interval;
      runtime.tick(world, SINK, heardAs(world.tick, ResolutionTier.Bearing));
      for (const line of runtime.takeLines()) {
        if (line.speaker !== CHALLENGER) continue;
        lines.push(line.text);
        if (firedOn < 0) firedOn = pass;
      }
    }
    assert.equal(lines.length, 1, '§9: the challenge is an event, and it happens once');
    assert.equal(
      firedOn,
      passes,
      'the challenge did not land on the pass that spent the fourth minute'
    );
    assert.match(lines[0]!, /asset number and a charter reference/, '§12, verbatim');
  });

  it('does not fire for a column heard only as a smudge', () => {
    // §6 is precise that the corridor's reading is Tier 2 and that the
    // challenge is what a bearing inside a closure buys. A column the corridor
    // can hear and cannot place is not challenged.
    const runtime = new MissionRuntime(UNATTENDED);
    const world = createSimWorld(Terrain.demo(), 1 / SIM.TICK_HZ, 3);
    const interval = SIM.TICK_HZ / SIM.ECHO_HZ;
    for (let pass = 1; pass <= (T(4) / interval) * 2; pass++) {
      world.tick = pass * interval;
      runtime.tick(world, SINK, heardAs(world.tick, ResolutionTier.Contact));
      const spoke = runtime.takeLines().filter((line) => line.speaker === CHALLENGER);
      assert.deepEqual(spoke, [], 'a smudge was challenged');
    }
  });
});

describe('withdrawal under contact, run out — docs/mission-thin-water.md §4, §8', () => {
  it('stops the tenders the moment the escorts are out of radius', () => {
    // §4, and the lesson lands as a UI event rather than as a line of
    // dialogue: the tenders are ordered to the same place as everybody else,
    // the escorts outrun them at 85 m/s against 40, and ten hulls quietly stop.
    const match = thinWaterMatch();
    let sent = false;
    let frozen: { x: number; y: number }[] = [];
    let moved = 0;
    for (let tick = 0; tick <= T(3); tick++) {
      const own = match.update(STEP_MS)?.get(PLAYER);
      if (own === undefined) continue;
      if (!sent && own.tick > SIM.TICK_HZ) {
        sendAll(own, match, [THE_GATE]);
        sent = true;
      }
      match.takeMissionView();
      const tenders = own.units.filter((unit) => unit.kind === UnitKind.Harvester);
      const escorts = own.units.filter((unit) => unit.kind === UnitKind.Corvette);
      if (escorts.length === 0 && tenders.length > 0) {
        const here = tenders.map((unit) => ({ x: unit.x, y: unit.y }));
        if (frozen.length === tenders.length) {
          moved += here.filter(
            (position, index) =>
              Math.hypot(position.x - frozen[index]!.x, position.y - frozen[index]!.y) > 1
          ).length;
        }
        frozen = here;
      }
    }
    assert.ok(frozen.length > 0, 'the escorts never left the column behind');
    assert.equal(moved, 0, '§4: a tender moves only while an escort is within the radius');
  });

  it('reads the column home, and closes the moment the last of it is', () => {
    const run = runOut(thinWaterMatch(), shepherd([...THE_SOUTH_ROAD, THE_GATE]));
    assert.equal(run.outcome, MissionOutcome.Complete, '§8: six or more through the gate');
    assert.match(run.epilogue, /^Six was the number/);
    assert.ok(run.resolvedAtTick < T(14), '§8: nobody else can come, so nobody waits for 14:00');
  });

  it('reads a short count as a result, on the Partial rung §8 names', () => {
    // Five tenders and both escorts go; the other five cannot follow, because
    // §4's rule is what strands them — five is one short of the column, so the
    // run reaches 14:00 and Marr reads the
    // middle row: a result, and the mission says so out loud.
    const going = tenderTags().slice(0, 5);
    assert.equal(going.length, 5, 'five of ten go, and §4 is what strands the rest');
    const run = runOut(thinWaterMatch(), shepherd([...THE_SOUTH_ROAD, THE_GATE], [0, 1, 2, 3, 4]));
    assert.equal(run.outcome, MissionOutcome.Partial, '§8: one to five is some of the column');
    assert.match(run.epilogue, /This is a result/);
    assert.match(
      run.epilogue,
      /call it enough\. Five tenders at the gate and thirty-one people aboard, and we don't round it\.\n/
    );
    assert.equal(run.resolvedAtTick, T(14), '§9: the count is read at 14:00');
  });

  // The two evenings of §8, sailed. Both saved six and both read alike until #2471.
  for (const { carry, people } of [
    { carry: [0, 1, 3, 4, 5, 7], people: 'thirty-one' },
    { carry: [1, 2, 4, 6, 8, 9], people: 'fifty' },
  ]) {
    it(`says six tenders home were ${people} people`, () => {
      const run = runOut(thinWaterMatch(), shepherd([...THE_SOUTH_ROAD, THE_GATE], carry));
      assert.equal(run.outcome, MissionOutcome.Complete);
      const { reading } = SEEDING_THIN_WATER.headcount!.exactly!.find(({ hulls }) => hulls === 6)!;
      const line = `Six tenders at the gate and ${people} people aboard, and we don't round it.`;
      assert.ok(run.epilogue.startsWith(`${reading} ${line}\n`), run.epilogue);
      const doc = readFileSync(new URL('../../../docs/mission-thin-water.md', import.meta.url));
      assert.ok(doc.includes(line), '§8 has the sentence');
      assert.ok(doc.includes(reading), '§8 has the reading');
    });
  }

  it('reads a column that never left as nobody, and still reads it aloud', () => {
    const run = runOut(thinWaterMatch());
    assert.equal(run.outcome, MissionOutcome.Lost, '§8: no tender at the gate');
    assert.match(run.epilogue, /^The count is nobody/);
    assert.equal(run.resolvedAtTick, T(14));
    // Even the empty count is a reading rather than a fail screen — the whole
    // reason the close is authored as a conclusion.
    assert.match(run.epilogue, /sit with the names until morning/);
  });
});

/**
 * The column laid out north of the corridor, clear of every gun, and what the player is told.
 * `out` is how many tenders are left standing 1,500 m south of it, out of everybody’s ears and of the guns.
 */
function atTheGate(mission: MissionDefinition = SEEDING_THIN_WATER, out = 0) {
  const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 11 });
  const told = {} as { own: EchoSnapshot };
  const lines: { atS: number; speaker: string; text: string }[] = [];
  const run = (seconds: number) => {
    const end = match.world.tick + seconds * SIM.TICK_HZ;
    while (match.world.tick < end && match.missionOver === null) {
      told.own = match.update(STEP_MS)?.get(PLAYER) ?? told.own;
      match.takeMissionView();
      for (const { speaker, text } of match.takeMissionLines()) {
        lines.push({ atS: match.world.tick / SIM.TICK_HZ, speaker, text });
      }
    }
  };
  run(1);
  const tenders = () => told.own.units.filter(({ kind }) => kind === UnitKind.Harvester);
  const left = new Set(
    tenders()
      .slice(10 - out)
      .map(({ id }) => id)
  );
  told.own.units.forEach((unit, i) => {
    const [x, y] = left.has(unit.id) ? [700, 2250] : [570, 760];
    Position.x[unit.id] = x + 60 * (i % 7);
    Position.y[unit.id] = y + 90 * Math.floor(i / 7);
  });
  // A pass for the escort rule to see them there, or it refuses the order.
  run(1);
  const ids = told.own.units.map(({ id }) => id).filter((id) => !left.has(id));
  /** A click on the ground there, or to a depth of `fixedM`. */
  const send = (x: number, y: number, fixedM?: number) => {
    const depthM = fixedM ?? match.world.terrain.floorAt(x, y);
    match.orderMoves(PLAYER, ids, x, y, false, depthM, fixedM !== undefined);
  };
  const row = (id = 'all-ten') => match.missionView!.objectives.find((o) => o.id === id);
  const escorts = () => told.own.units.filter(({ kind }) => kind === UnitKind.Corvette);
  const over = () => match.missionOver;
  return { match, told, lines, run, send, row, tenders, escorts, over };
}

describe('who is at the gate — docs/ui-ux.md §10.5 (#2595)', () => {
  it('counts the whole column for a click anywhere in the gate’s ring', () => {
    // The gate's water ends at y 250 and its ring at y 250. Fourteen hulls sent to one point
    // lie round it, so a click in the ring's lower half left up to six of the ten uncounted.
    // Told a depth they lie on both sides of the line, and on the floor mostly in the gate's own
    // water, which is 20 m shallower than that beside it.
    const gate = SEEDING_THIN_WATER.markers.find(({ id }) => id === 'holdfast-gate')!;
    for (const fixedM of [200, undefined]) {
      let acrossTheLine = 0;
      for (const degrees of [15, 40, 65, 90, 115, 140, 165]) {
        const [a, r] = [(degrees * Math.PI) / 180, 0.95 * gate.radiusM];
        const [x, y] = [gate.x + r * Math.cos(a), gate.y + r * Math.sin(a)];
        // To its length, so the close does not come between a hull and its being counted.
        const { run, send, row, tenders } = atTheGate({
          ...SEEDING_THIN_WATER,
          runsItsLength: true,
        });
        send(x, y, fixedM);
        run(45);
        const past = tenders().filter((unit) => unit.y > 250).length;
        if (past > 0) acrossTheLine++;
        const where = `${degrees}° round the ring: ${past} lie past the line`;
        assert.equal(row()!.status, ObjectiveStatus.Met, where);
      }
      if (fixedM !== undefined) assert.ok(acrossTheLine > 3, `the premise: ${acrossTheLine} of 7`);
    }
  });

  it('counts nobody who is still on the way in, however close the column sails', () => {
    const { match, run, send, row, tenders } = atTheGate({
      ...SEEDING_THIN_WATER,
      runsItsLength: true,
    });
    // Packed first, as it lies after any stop, so it sails hull to hull.
    send(700, 1000);
    run(30);
    send(800, 180);
    const sailing = () => tenders().every(({ id }) => MoveOrder.active[id] === 1);
    let near = 0;
    for (run(1); sailing(); run(0.2)) {
      const inside = tenders().filter((unit) => unit.y <= 250).length;
      near = Math.max(near, tenders().filter((u) => Math.hypot(u.x - 800, u.y - 180) < 250).length);
      assert.equal(row()!.progress!.done, inside, `at ${match.world.tick / SIM.TICK_HZ} s`);
    }
    assert.ok(near > 1, 'the premise: some came within a crowd’s reach before anyone lay there');
  });

  it('counts nobody who was stopped short of it', () => {
    const { match, run, send, row, tenders } = atTheGate();
    send(750, 125);
    while (tenders().every((unit) => unit.y > 340)) run(0.2);
    for (const unit of tenders()) match.orderStop(PLAYER, unit.id);
    run(3);
    const near = tenders().filter(
      (unit) => unit.y > 250 && Math.hypot(unit.x - 750, unit.y - 125) < 240
    );
    assert.ok(near.length > 0, 'the premise: some lie within a crowd’s reach of the point');
    const inside = tenders().filter((unit) => unit.y <= 250).length;
    assert.equal(row()!.progress!.done, inside);
  });
});

describe('when the count is read — docs/mission-thin-water.md §8 (#2591)', () => {
  const RINGS = ['south-road', 'crossing', 'holdfast-gate'].map((id) =>
    SEEDING_THIN_WATER.markers.find((marker) => marker.id === id)!
  );

  it('brings the column home on its own three rings, wherever in them the clicks fall', () => {
    // The way the Orders name: one selection, and a click in each ring in turn. A straight click on
    // the gate or on the corridor lost the first hull at 00:57 and the last by 01:50. And by the
    // time they name: until 06:30 the south road is under nobody's guns. South is a case of its
    // own, since the Kell Slope starts there, and a click on it took both Corvettes 870 m down.
    const SOUTH = Math.PI / 2;
    for (const [angle, off, from] of [
      [0, 0, T(0, 15)],
      [0.8, 0.9, T(0, 15)],
      [SOUTH, 0.98, T(0, 15)],
      [2.4, 0.9, T(0, 15)],
      [3.9, 0.9, T(0, 15)],
      [5.5, 0.9, T(0, 15)],
      [0, 0, T(5)],
      [SOUTH, 0.98, T(5)],
    ] as const) {
      const match = thinWaterMatch();
      let sent = false;
      const run = runOut(match, (own) => {
        if (sent || own.tick < from) return;
        sent = true;
        RINGS.forEach(({ x, y, radiusM }, leg) => {
          const at = [
            x + Math.cos(angle) * radiusM * off,
            y + Math.sin(angle) * radiusM * off,
          ] as const;
          const ids = own.units.map(({ id }) => id);
          match.orderMoves(PLAYER, ids, ...at, leg > 0, match.world.terrain.floorAt(...at));
        });
      });
      const home = /^Six was the number and (six is|you brought)/;
      assert.equal(run.outcome, MissionOutcome.Complete, `clicks ${off} r out at ${angle} rad`);
      assert.match(run.epilogue, home);
      assert.ok(run.resolvedAtTick < from + T(5), 'and nobody is kept waiting once it is home');
    }
  });

  it('says how long the south road is clear, and when it is not', () => {
    // Two Corvettes come down beside it at 06:30 and stay. A column that left at 05:45 lost seven.
    const column = SEEDING_THIN_WATER.objectives.find(({ id }) => id === 'column')!;
    assert.match(column.gloss!, /^Leave by T\+05:00 /);
    const pass = SEEDING_THIN_WATER.beats.filter(
      (beat) => beat.kind === 'move' && beat.atTick === T(6, 30)
    );
    assert.equal(pass.length, 2, 'the premise: the first pass is two hulls at 06:30');
    const said = SEEDING_THIN_WATER.beats.filter(
      (beat) => beat.kind === 'say' && /south road/.test(beat.text)
    );
    assert.deepEqual(
      said.map(({ atTick }) => atTick),
      [T(0, 10), T(6, 30)]
    );
  });

  it('gives every tender ears at the load-out', () => {
    const match = thinWaterMatch();
    for (let tick = 0; tick < SIM.TICK_HZ; tick++) match.update(STEP_MS);
    assert.deepEqual(match.missionView!.held, [], 'the last two could not move from the start');
  });

  it('waits a minute for those who cannot come, and for as long as somebody goes back', () => {
    const { match, told, lines, run, send, row, escorts, tenders, over } = atTheGate(undefined, 3);
    send(750, 125);
    run(30);
    assert.equal(over(), null, 'it was read on the sixth, with three still out');
    const call = row('last-call');
    assert.ok(call !== undefined, 'nobody says the count is about to be read');
    assert.match(call.gloss!, /^Send a Corvette back within 450 m of the Harvesters still out/);
    const leftS = () => (row('last-call')!.endsAtTick! - match.world.tick) / SIM.TICK_HZ;
    assert.ok(leftS() > 20 && leftS() <= 60, `${leftS()} s are left`);
    assert.equal(match.missionView!.objectives[0]!.id, 'last-call');
    const marr = lines.filter(({ speaker }) => speaker === 'Tidespeaker Ysolde Marr');
    assert.deepEqual(marr.length, 1);
    assert.match(marr[0]!.text, /^That's the column\./);

    // One Corvette goes back, and the clock goes with it: past the minute, and with no end.
    const fetch = escorts()[0]!;
    match.orderMoves(PLAYER, [fetch.id], 800, 2200, false, 310);
    run(2);
    assert.equal(row('last-call'), undefined, 'an escort on its way back stops the clock');
    run(70);
    assert.equal(over(), null);
    const out = tenders().filter((unit) => unit.y > 1000);
    assert.equal(out.length, 3);
    assert.ok(out.every(({ id }) => !match.missionView!.held.some(({ unitId }) => unitId === id)));
    const all = [fetch.id, ...out.map(({ id }) => id)];
    match.orderMoves(PLAYER, all, 750, 1250, false, match.world.terrain.floorAt(750, 1250));
    match.orderMoves(PLAYER, all, 750, 125, true, match.world.terrain.floorAt(750, 125));
    run(90);
    const read = over();
    assert.ok(read !== null, 'and the last one in closes it');
    assert.match(read.epilogue, /Ten tenders at the gate and sixty-eight people/);
    assert.ok(!read.objectives.some(({ id }) => id === 'last-call'));
    assert.equal(told.own.units.length, 14);
  });

  it('reads it after that minute when nobody goes', () => {
    const { match, run, send, row, over } = atTheGate(undefined, 4);
    send(750, 125);
    run(30);
    const readsAt = row('last-call')!.endsAtTick!;
    run(75);
    const read = over();
    assert.ok(read !== null, 'whoever will not go back is kept waiting');
    assert.ok(Math.abs(match.world.tick - readsAt) < SIM.TICK_HZ);
    assert.match(read.epilogue, /^Six was the number and six is .*Six tenders at/s);
    // The panel's last view and the card list the same rows (docs/invariants.md, 83).
    assert.deepEqual(
      match.missionView!.objectives.map(({ id }) => id),
      read.objectives.map(({ id }) => id)
    );
  });

  it('says who is at the gate now, and reads nobody home who has been called back out', () => {
    // The column is still in the player's hand when the last call comes, so a click for the rest
    // takes it out of the gate again. The row stayed `MET`, and the close read six home to nobody.
    const { run, send, row, tenders, over } = atTheGate(undefined, 4);
    send(750, 125);
    run(30);
    assert.equal(row('column')!.status, ObjectiveStatus.Met);
    assert.ok(row('last-call') !== undefined, 'the premise: the count waits for the other four');
    send(700, 1100);
    run(60);
    assert.equal(tenders().filter(({ y }) => y <= 250).length, 0, 'the premise: the gate is empty');
    assert.equal(row('column')!.status, ObjectiveStatus.Pending, 'six are home, and none is there');
    assert.equal(row('column')!.progress!.done, 0);
    assert.equal(row('last-call'), undefined);
    assert.equal(over(), null, 'it was read over an empty gate');
    send(750, 125);
    run(40);
    assert.equal(row('column')!.status, ObjectiveStatus.Met, 'and six home again are six home');
  });

  it('asks nobody to go back where there is no Corvette to send', () => {
    const { lines, run, send, row, escorts, over } = atTheGate(undefined, 3);
    send(750, 125);
    run(30);
    assert.match(row('last-call')!.gloss!, /^Send a Corvette back/, 'the premise');
    for (const { id } of escorts()) Health.hp[id] = 0;
    run(2);
    assert.match(row('last-call')!.text, /^Nobody else is coming in/);
    assert.match(row('last-call')!.gloss!, /^No Harvester still out can reach/);
    assert.match(lines.at(-1)!.text, /^Nobody else is coming in/);
    assert.equal(row('all-ten')!.status, ObjectiveStatus.Failed);
    run(65);
    assert.equal(over()!.outcome, MissionOutcome.Complete, 'seven were home when it was read');
  });

  it('says that nobody else can come, and reads what there is, with both escorts lost', () => {
    const { lines, run, send, row, escorts, over } = atTheGate(undefined, 8);
    send(750, 125);
    run(30);
    for (const { id } of escorts()) Health.hp[id] = 0;
    run(2);
    for (const id of ['column', 'all-ten']) {
      assert.equal(row(id)!.status, ObjectiveStatus.Failed, id);
    }
    assert.match(row('column')!.gloss!, /^Fewer than 6 Harvesters can still come/);
    assert.match(row('last-call')!.text, /^Nobody else is coming in/);
    assert.match(lines.at(-1)!.text, /^Nobody else is coming in/);
    run(65);
    const read = over();
    assert.ok(read !== null, 'twelve minutes of held hulls, and nothing said so');
    assert.equal(read.outcome, MissionOutcome.Partial);
    assert.match(read.epilogue, /Two tenders at the gate/);
  });

  it('counts ten hulls while there are ten, and the last of the green where it is', () => {
    const match = thinWaterMatch();
    let sent = false;
    let firstLoss = Infinity;
    let past = Infinity;
    const at = new Map<string, number>();
    for (let tick = 0; tick < T(2); tick++) {
      const own = match.update(STEP_MS)?.get(PLAYER);
      match.takeMissionView();
      for (const { text } of match.takeMissionLines()) at.set(text.slice(0, 12), tick);
      if (own === undefined) continue;
      if (!sent) {
        const ids = own.units.map(({ id }) => id);
        match.orderMoves(PLAYER, ids, THE_GATE.x, THE_GATE.y, false, 260);
        sent = true;
      }
      const tenders = own.units.filter(({ kind }) => kind === UnitKind.Harvester);
      if (tenders.length < 10) firstLoss = Math.min(firstLoss, tick);
      if (tenders.some(({ x }) => x <= 3750)) past = Math.min(past, tick);
    }
    assert.ok(Number.isFinite(firstLoss), 'the premise: a straight run is under the guns');
    assert.ok(at.get('Two turrets ')! < firstLoss, 'the reach of them is said first');
    assert.ok(at.get('Ten hulls. S')! < firstLoss, 'ten hulls were counted over fewer');
    assert.ok(Math.abs(at.get("That's the l")! - past) <= SIM.TICK_HZ, 'the green ended elsewhere');
  });
});

describe('the closure, left alone — docs/mission-thin-water.md §5, §13 (#1269)', () => {
  it('never fights itself, and leaves the second element to the closure', () => {
    // "One closure under one order" (§13), so one slot. On three, the three
    // took each other for enemies: the second element and the corridor's
    // second Corvette traded fire from 00:01.9 and were dead by 00:10, and
    // the corridor and the frame's turrets fought out the rest by 04:45.
    // Held whole and unhurt to 13:00: the element, which §5 says is never
    // engaged, comes inside the column's escorts' guns at 09:05 and is spared,
    // and the corridor's 06:30 pass stops well short of them.
    const match = thinWaterMatch(77);
    const world = match.world;
    const closure = defineQuery([Owner, Health])(world).filter(
      (eid) =>
        Owner.slot[eid] !== PLAYER &&
        (hasComponent(world, Unit, eid) || hasComponent(world, Structure, eid))
    );
    assert.ok(closure.length >= 8, `the premise: the closure is seated (${closure.length})`);
    // The element stands north of the spur, the only hulls seated there.
    const element = closure.filter(
      (eid) => hasComponent(world, Unit, eid) && Position.y[eid]! < 400
    );
    assert.equal(element.length, 2, 'the premise: the second element is two hulls');
    const full = new Map(closure.map((eid) => [eid, Health.hp[eid]!]));
    const run = (until: number) => {
      while (world.tick < until && match.missionOver === null) {
        match.update(STEP_MS);
        match.takeMissionView();
        match.takeMissionLines();
      }
    };

    run(T(13));
    assert.equal(world.tick, T(13), 'the premise: the shift ran to 13:00');
    // A lost hull is reaped, so presence is read before hull.
    const unhurt = (eid: number) =>
      hasComponent(world, Health, eid) && Health.hp[eid]! >= full.get(eid)!;
    for (const eid of element) {
      assert.ok(unhurt(eid), '§5: the second element is never engaged, and took fire');
    }
    const hurt = closure.filter((eid) => !unhurt(eid));
    assert.equal(hurt.length, 0, `${hurt.length} of the closure were hurt or lost by 13:00`);
  });
});

describe('the closure strikes the count — docs/mission-thin-water.md §8 (#1281)', () => {
  /**
   * Runs an idle column to `until`, then puts every tender at the gate, as a
   * column at the crossing would be by 14:00. A placement rather than a drive,
   * because the case is about the count and not about the route: since #1270
   * the spared element holds its guns, so nothing at the west end stops a
   * tender that is close enough.
   */
  function gateAfter(until: number): { run: Run; struck: readonly number[] } {
    const match = thinWaterMatch();
    let struck: readonly number[] = [];
    let placed = false;
    const run = runOut(match, (own, m) => {
      const view = m.missionView;
      if (view?.struck !== undefined) struck = view.struck;
      if (placed || own.tick < until) return;
      for (const unit of own.units.filter((u) => u.kind === UnitKind.Harvester)) {
        Position.x[unit.id] = THE_GATE.x;
        Position.y[unit.id] = THE_GATE.y;
      }
      placed = true;
    });
    return { run, struck };
  }

  it('strikes every tender not across the corridor, and the gate does not count them', () => {
    const { run, struck } = gateAfter(T(13, 5));
    assert.equal(struck.length, 10, '§8: an idle column is south of the spur at 13:00');
    assert.equal(
      run.outcome,
      MissionOutcome.Lost,
      '§8: their share of the count fails on the beat'
    );
    assert.equal(run.resolvedAtTick, T(14), '§9: the count is still read at 14:00');
    assert.doesNotMatch(run.epilogue, /people aboard/, 'and nobody is what it reads');
  });

  it('leaves a tender already across the corridor in the count', () => {
    // The region's north edge is the spur's (§11): a tender a hundred metres
    // north of it is out of the corridor and is not cut off.
    const match = thinWaterMatch();
    let struck: readonly number[] = [];
    let across = 0;
    runOut(match, (own, m) => {
      const view = m.missionView;
      if (view?.struck !== undefined) struck = view.struck;
      if (across !== 0 || own.tick < T(12, 50)) return;
      across = own.units.find((u) => u.kind === UnitKind.Harvester)!.id;
      Position.x[across] = 750;
      Position.y[across] = 1150;
    });
    assert.equal(struck.length, 9, 'nine left behind, one across');
    assert.ok(!struck.includes(across), 'the tender across the spur still counts');
  });

  it('counts the same column when it is home before the closure', () => {
    // The positive control: the placement itself is not what fails the count.
    const { run, struck } = gateAfter(T(12, 50));
    assert.equal(struck.length, 0, 'nothing is struck before 13:00');
    assert.equal(run.outcome, MissionOutcome.Complete);
    assert.ok(run.resolvedAtTick < T(13));
    assert.match(run.epilogue, /^Six was the number and you brought us all ten\./);
    assert.match(run.epilogue, /Ten tenders at the gate and sixty-eight people aboard/);
    assert.doesNotMatch(run.epilogue, /the ones who didn't/, 'nobody did not come back');
    // §9: *today it cost us people in open water*, over a day that cost nobody.
    assert.ok(!run.lines.includes('Bloomwright Sefa Anholt'));
  });

  /** Where a case puts a tender: 600 m south of the gate is across the corridor, never struck. */
  const PLACES = { home: THE_GATE.y, aside: THE_GATE.y + 600, behind: 2000 } as const;

  /** Puts tenders where a case says on the ticks it names, or sinks them. */
  function placing(
    steps: readonly { at: number; tender: number; to: keyof typeof PLACES | 'lost' }[]
  ): Run {
    let tenders: number[] | null = null;
    let next = 0;
    return runOut(thinWaterMatch(), (own) => {
      tenders ??= own.units.filter((u) => u.kind === UnitKind.Harvester).map((u) => u.id);
      for (; next < steps.length && own.tick >= steps[next]!.at; next++) {
        const { tender, to } = steps[next]!;
        const id = tenders[tender]!;
        if (to === 'lost') Health.hp[id] = 0;
        else {
          Position.x[id] = THE_GATE.x;
          Position.y[id] = PLACES[to];
        }
      }
    });
  }

  it('lets a minute already running at the closure run out', () => {
    // Six home with both Corvettes at 12:40, so four are out of ears and the clock says 13:40. The
    // strike took the row away at 13:00 without a word, and the count was read at 14:00.
    const match = thinWaterMatch();
    let placed = false;
    let readsAt = 0;
    const run = runOut(match, (own, m) => {
      const call = m.missionView?.objectives.find(({ id }) => id === 'last-call');
      if (call !== undefined) readsAt = call.endsAtTick!;
      if (placed || own.tick < T(12, 40)) return;
      placed = true;
      const tenders = own.units.filter(({ kind }) => kind === UnitKind.Harvester).slice(0, 6);
      const escorts = own.units.filter(({ kind }) => kind === UnitKind.Corvette);
      for (const { id } of [...tenders, ...escorts]) {
        Position.x[id] = THE_GATE.x;
        Position.y[id] = THE_GATE.y;
      }
    });
    assert.ok(readsAt > T(13) && readsAt < T(14), `the premise: the clock says ${readsAt}`);
    assert.equal(run.outcome, MissionOutcome.Complete);
    assert.ok(Math.abs(run.resolvedAtTick - readsAt) < SIM.TICK_HZ, `${run.resolvedAtTick}`);
    // Her words at the count are said when it is read, and that was before 14:00 (#2604).
    assert.equal(run.lines.filter((who) => who === 'Bloomwright Sefa Anholt').length, 1);
  });

  it('says what the day cost only over a day that cost somebody', () => {
    // Six home at 05:00 and the other four where they lay, afloat and not yet cut off: *today it cost
    // us people in open water*, over sixty-eight alive.
    const match = thinWaterMatch();
    let placed = false;
    let afloat = 0;
    const run = runOut(match, (own) => {
      afloat = own.units.filter(({ kind }) => kind === UnitKind.Harvester).length;
      if (placed || own.tick < T(5)) return;
      placed = true;
      const tenders = own.units.filter(({ kind }) => kind === UnitKind.Harvester).slice(0, 6);
      const escorts = own.units.filter(({ kind }) => kind === UnitKind.Corvette);
      for (const { id } of [...tenders, ...escorts]) {
        Position.x[id] = THE_GATE.x;
        Position.y[id] = THE_GATE.y;
      }
    });
    assert.equal(run.outcome, MissionOutcome.Complete);
    assert.ok(
      run.resolvedAtTick < T(13) && afloat === 10,
      'the premise: read early, and all afloat'
    );
    assert.ok(!run.lines.includes('Bloomwright Sefa Anholt'));
    // And one lost is enough, with the rest of the ten home.
    const short = placing([
      { at: T(4), tender: 9, to: 'lost' },
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((tender) => ({ at: T(5), tender, to: 'home' as const })),
    ]);
    assert.ok(short.lines.includes('Bloomwright Sefa Anholt'));
  });

  it('leaves a struck tender’s people out of the number', () => {
    // The third, with 9 aboard, is home in time. The seventh, with 11, is struck first.
    const run = placing([
      { at: T(12, 50), tender: 2, to: 'home' },
      { at: T(13, 5), tender: 6, to: 'home' },
    ]);
    assert.equal(run.outcome, MissionOutcome.Partial);
    assert.match(run.epilogue, /One tender at the gate and nine people aboard, and we don't/);
  });

  // Each came to the gate, so the crossing row stays met whatever became of it after.
  for (const { what, to } of [
    { what: 'left', to: 'aside' },
    { what: 'went back and was struck', to: 'behind' },
    { what: 'was lost', to: 'lost' },
  ] as const) {
    it(`says nobody aboard a tender that came to the gate and ${what}`, () => {
      const alone = placing([
        { at: T(12, 40), tender: 2, to: 'home' },
        { at: T(12, 50), tender: 2, to },
      ]);
      assert.equal(alone.outcome, MissionOutcome.Partial);
      assert.match(alone.epilogue, /^Fewer than we agreed/);
      assert.doesNotMatch(alone.epilogue, /people aboard/, 'an empty gate has no number');

      const withAnother = placing([
        { at: T(12, 40), tender: 2, to: 'home' },
        { at: T(12, 40), tender: 0, to: 'home' },
        { at: T(12, 50), tender: 2, to },
      ]);
      assert.match(withAnother.epilogue, /One tender at the gate and four people aboard/);
    });
  }
});
