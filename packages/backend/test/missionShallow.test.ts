/**
 * The Attending 4, read and run — docs/mission-shallow.md.
 *
 * `missions.test.ts` holds every mission to campaign.md §10's conventions;
 * this file holds Shallow to the things only its own document claims, and to
 * the two places the literal had to disagree with it:
 *
 * - **The system is the water** (§4, §13). The Directorate's shallow-water
 *   penalty is built and this is the first mission to fire it: every hull is
 *   seated inside `inDirectorateShallows` at tick zero, the speed table is
 *   ×0.8 composed multiplicatively with Silent Running, and the hull table is
 *   `DIRECTORATE_SHALLOW.HULL_FLOOR` on a roster that adds to 3,840.
 * - **Silent Running's SIG is the hull's, not the band's** (§13, "the one
 *   place a reader is most likely to mis-derive this document"). Re-derived
 *   here from `SILENT_RUNNING` rather than read off `acoustics.ts`, and then
 *   spent on §3's four readings at the seat.
 * - **None of the ten rows at Tier 2 from the slope** (§4, §7, §13). §13 asks
 *   for this "by re-deriving it rather than by copying these numbers", so the
 *   slope is swept against all ten rows through `pathPropagation` and the
 *   assertion is the tier, not the figure.
 * - **The transcript is a walk** (§7, §8): two stations 325 m apart, five rows
 *   each and six between them, and nothing audible from the seat.
 * - **The three askings are ordered by arithmetic** (§9, §13), because
 *   `tolerance` counts ticks at its tier *or better* and `choiceGroup` retires
 *   siblings rather than sequencing them.
 * - **The concern is one slot** (§2, and the literal's header), which this
 *   file justifies by measuring the frame's guns against the escort's seats.
 * - **The escort's eastern leg is x 2,750** (§9's x 2,800, corrected), which
 *   this file justifies by measuring a Consortium Cruiser's gun against the
 *   Chorister seat through the water column — and then by running a column
 *   that never moves out to the tide's turn and finding it whole.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hasComponent } from 'bitecs';

import {
  DEPTH_BANDS,
  DIRECTORATE_SHALLOW,
  DIRECTORATE_SHALLOW_BLEED_PER_S,
  DepthBand,
  Faction,
  FaunaSpecies,
  MISSION,
  MissionOutcome,
  ObjectiveStatus,
  ResolutionTier,
  SILENT_RUNNING,
  SIM,
  StructureKind,
  TIER_THRESHOLD_MULTIPLIER,
  UnitKind,
  damageMultiplierFor,
  depthBandFor,
  detectionRatio,
  faunaStatsFor,
  inDirectorateShallows,
  requiredPressureRating,
  statsFor,
  structureStatsFor,
  type EchoSnapshot,
} from '@echoes/shared';
import { KELL_SHOULDER, mapById, missionMapById, terrainFor } from '../src/sim/maps/index.ts';
import {
  ATTENDING_SHALLOW,
  MissionRuntime,
  PROLOGUE_SORROWGATE,
  SEEDING_THIN_WATER,
  dueConditionalBeats,
  exposedAtLeast,
  type MissionCommandSink,
  type MissionDefinition,
} from '../src/sim/missions/index.ts';
import { Match } from '../src/sim/match.ts';
import { objectiveViews, type MissionState } from '../src/sim/missions/view.ts';
import { Health, Owner, Position, SilentRunning, Unit } from '../src/sim/components.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { createSimWorld } from '../src/sim/world.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const ECHO_TICK_INTERVAL = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);
const PLAYER = ATTENDING_SHALLOW.playerSlot;
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

const CHORISTER = statsFor(UnitKind.Chorister);
const SUBMERSIBLE = statsFor(UnitKind.AbyssalSubmersible);
const CRUISER = statsFor(UnitKind.Cruiser);
const CORVETTE = statsFor(UnitKind.Corvette);
const TURRET = structureStatsFor(StructureKind.SentinelTurret);
const DRAYMAW = faunaStatsFor(FaunaSpecies.Draymaw);

/** The map's own terrain, so every ratio below runs the path the mission runs. */
const terrain = terrainFor(KELL_SHOULDER);

interface Point {
  x: number;
  y: number;
}

/** §3, §11 — the westmost Chorister's seat, and the metre §7 measures the corridor from. */
const CHORISTER_SEAT: Point = { x: 3350, y: 2200 };
/** §3 — the western submersible's seat. §7's "a submersible at the seat". */
const EARS_SEAT: Point = { x: 3400, y: 2350 };
/** §3 — the Cruiser hull's, and the loudest thing the column owns. */
const CRUISER_SEAT: Point = { x: 3525, y: 2325 };
/** §7 — the two standings on the strip that each hold five of Marr's six rows. */
const STATION_WEST: Point = { x: 900, y: 1850 };
const STATION_EAST: Point = { x: 1225, y: 1850 };

/**
 * §7's arithmetic, as the document does it: `SIG × PF × HYD ÷ 7.35 × (100/d)^1.6`
 * with PF the path mean over the terrain grid. Nothing here is the Echo
 * Layer's own code path — it is `detectionRatio` over `pathPropagation`, which
 * is what the document measured with.
 */
function ratio(sig: number, from: Point, to: Point, hyd: number): number {
  const pf = terrain.pathPropagation(from.x, from.y, to.x, to.y);
  return detectionRatio(sig, pf, Math.hypot(to.x - from.x, to.y - from.y), hyd);
}

const rangeM = (from: Point, to: Point): number => Math.hypot(to.x - from.x, to.y - from.y);

/**
 * §13's formula, restated from the prose rather than from the implementation:
 * "`3 + 5 x min(1, sigIdle / 60)`", written out of `SILENT_RUNNING`'s own two
 * ends so a retune of the band moves this with it. `acoustics.ts`'
 * `silentRunningSig` is private and deliberately not imported: the two arrive
 * at the same answer by different arithmetic or one of them is wrong.
 */
function silentSig(idleSig: number): number {
  const t = Math.min(1, Math.max(0, idleSig / 60));
  return SILENT_RUNNING.SIG_MIN + (SILENT_RUNNING.SIG_MAX - SILENT_RUNNING.SIG_MIN) * t;
}

/** Rounded the way §1, §3, §5 and §7 print their figures. */
const to2 = (value: number): number => Math.round(value * 100) / 100;
const to1 = (value: number): number => Math.round(value * 10) / 10;

const player = ATTENDING_SHALLOW.parties.find((party) => party.slot === PLAYER)!;
const concern = ATTENDING_SHALLOW.parties.find(
  (party) => party.slot !== PLAYER && (party.structures ?? []).length > 0
)!;
const voices = ATTENDING_SHALLOW.parties.find((party) => (party.emitters ?? []).length > 0)!;
const byId = (id: string) => ATTENDING_SHALLOW.objectives.find((o) => o.id === id)!;
const unit = (tag: string) =>
  ATTENDING_SHALLOW.parties.flatMap((party) => party.units).find((u) => u.tag === tag)!;
const emitter = (tag: string) =>
  ATTENDING_SHALLOW.parties.flatMap((party) => party.emitters ?? []).find((e) => e.tag === tag)!;

/** The ten attendable rows and the two bells, in authored order. */
const attendable = (voices.emitters ?? []).filter((e) => e.reading !== undefined);
const bells = (voices.emitters ?? []).filter((e) => e.reading === undefined);

describe('the Kell Shoulder, reused across campaigns — docs/mission-shallow.md §11', () => {
  it('resolves to the same literal Thin Water plays on, unrepainted', () => {
    // §11: "Reused unchanged, literal for literal". The sharp form of that
    // claim is not a table of rectangles — `missionThinWater.test.ts` already
    // holds those — it is that both missions resolve to the *same object*, so
    // a repaint for one is a repaint for the other and neither can drift.
    assert.equal(ATTENDING_SHALLOW.mapId, SEEDING_THIN_WATER.mapId, '§11: the same rock');
    assert.equal(missionMapById(ATTENDING_SHALLOW.mapId), KELL_SHOULDER);
    assert.equal(mapById('kell-shoulder'), undefined, 'the skirmish screen would offer it');
    assert.equal(KELL_SHOULDER.seats, 1, '§11: one seat, not balanced');
    assert.equal(KELL_SHOULDER.floorM, 340, '§11: base floor 340');
  });

  it('puts only the corridor, the under-run and the slope under the four-hundred-metre line', () => {
    // §1 and §4, as terrain rather than as prose: the Shoulder's floor is
    // 340 m, the Marr Approach's 280 and the Holdfast Gate's 260 — all Shelf,
    // all inside the penalty — and the only water on this map a Directorate
    // hull can stand in without paying is the spur at 420, the under-run at 620 and the slope at 900.
    const shelfFloors = KELL_SHOULDER.regions
      .map((region) => region.floorM!)
      .filter((floor) => depthBandFor(floor) === DepthBand.Shelf);
    assert.deepEqual(
      shelfFloors.sort((a, b) => a - b),
      [260, 280, 300, 340]
    );
    const under = KELL_SHOULDER.regions
      .filter((region) => depthBandFor(region.floorM!) !== DepthBand.Shelf)
      .map((region) => region.floorM!)
      .sort((a, b) => a - b);
    assert.deepEqual(under, [420, 620, 900], '§11: the spur, the under-run and the slope');
    assert.equal(DEPTH_BANDS[DepthBand.Shelf].max, 400, '§4: the line is at four hundred');
  });

  it('seats the frame, the closure and the pack exactly where Thin Water does', () => {
    // §11's "same rock, same closure, same warden, same turrets, same pack",
    // measured against the other campaign's literal rather than against a
    // number copied out of this one's document. Nothing but a shared literal
    // could make these agree, which is the whole of what the reuse claims.
    const thinFrame = SEEDING_THIN_WATER.parties.flatMap((party) => party.structures ?? []);
    for (const turret of concern.structures ?? []) {
      const twin = thinFrame.find((candidate) => candidate.tag === turret.tag)!;
      assert.deepEqual(
        [turret.x, turret.y, turret.depthM, turret.kind],
        [twin.x, twin.y, twin.depthM, twin.kind],
        `${turret.tag}: the frame moved between campaigns`
      );
    }
    for (const tag of ['element-one', 'element-two']) {
      const mine = unit(tag);
      const theirs = SEEDING_THIN_WATER.parties
        .flatMap((party) => party.units)
        .find((candidate) => candidate.tag === tag)!;
      // The seats are Thin Water's *west-end* coordinates, which that mission
      // reaches by a beat at 13:00 and this one starts from (§5).
      const walk = SEEDING_THIN_WATER.beats.filter(
        (beat) => beat.kind === 'move' && beat.tag === tag
      );
      const last = walk[walk.length - 1]!;
      assert.equal(theirs.kind, mine.kind, `${tag}: a different hull`);
      assert.deepEqual(
        [mine.x, mine.y],
        [last.kind === 'move' ? last.x : NaN, last.kind === 'move' ? last.y : NaN],
        `${tag}: not where Thin Water left it`
      );
    }
    const packHere = ATTENDING_SHALLOW.beats.filter((beat) => beat.kind === 'creature');
    const packThere = SEEDING_THIN_WATER.beats.filter((beat) => beat.kind === 'creature');
    assert.equal(packHere.length, 2, '§9: two Draymaws, and nothing else alive');
    assert.deepEqual(
      packHere.map((beat) => (beat.kind === 'creature' ? [beat.spawnAt!.x, beat.spawnAt!.y] : [])),
      packThere.map((beat) => (beat.kind === 'creature' ? [beat.spawnAt!.x, beat.spawnAt!.y] : [])),
      "§9: Thin Water's own points"
    );
  });
});

describe('the column, as docs/mission-shallow.md §2 and §3 seat it', () => {
  it('is eleven hulls in two roles, armed, and already above the line', () => {
    assert.equal(
      player.units.length,
      11,
      '§2: one Cruiser hull, two submersibles, eight Choristers'
    );
    const cohort = player.units.filter((u) => u.role === 'cohort');
    const ears = player.units.filter((u) => u.role === 'ears');
    assert.equal(
      cohort.length,
      8,
      '§3: the cohort hull, fielded above the line for the first time'
    );
    assert.equal(ears.length, 3, '§3: the two submersibles and the Cruiser hull');
    assert.deepEqual(
      ears.map((u) => u.kind).sort(),
      [UnitKind.Cruiser, UnitKind.AbyssalSubmersible, UnitKind.AbyssalSubmersible].sort()
    );
    for (const hull of player.units) {
      assert.equal(hull.armed, true, '§3: all eleven are armed');
      assert.equal(hull.depthM, 340, '§3: seated on the shoulder at 340 m');
      assert.equal(hull.pressureRating, undefined, '§11: the roster’s rating, no refit');
      assert.ok(
        statsFor(hull.kind).pressureRating >= requiredPressureRating(hull.depthM),
        `${hull.tag}: not rated for the water it is seated in`
      );
      // §4's first movement, and the reason the mission needs no beat to
      // deliver its own system: every hull is inside the penalty at tick zero.
      assert.equal(
        inDirectorateShallows(Faction.Directorate, hull.depthM),
        true,
        `${hull.tag}: seated below the line, and the mission is about being above it`
      );
    }
    assert.equal(player.structures, undefined, '§3: no structures, no production, no repair');
    assert.equal(player.emitters, undefined);
  });

  it('stands the eight Choristers in fifty-metre steps between the frame and the Kell face', () => {
    const seats = player.units.filter((u) => u.role === 'cohort').map((u) => [u.x, u.y] as const);
    assert.deepEqual(
      seats,
      [3350, 3400, 3450, 3500, 3550, 3600, 3650, 3700].map((x) => [x, 2200] as const),
      '§3: (3350, 2200) to (3700, 2200) in fifty-metre steps'
    );
    assert.deepEqual(
      player.units.filter((u) => u.kind === UnitKind.AbyssalSubmersible).map((u) => [u.x, u.y]),
      [
        [3400, 2350],
        [3650, 2350],
      ]
    );
    assert.deepEqual([unit('cruiser-hull').x, unit('cruiser-hull').y], [3525, 2325]);
  });

  it('withholds the yard and the ordnance and leaves the ping on the panel', () => {
    // §3: active sonar is carried, live and unlocked — the mission refuses
    // nothing and prices it instead. Construction, mines and depth charges are
    // the three it does strike, each with the column's own reason attached.
    const locked = new Set(ATTENDING_SHALLOW.locks.map((lock) => lock.ability));
    assert.ok(locked.has('construction'), '§3: nothing is built on somebody else’s shoulder');
    assert.ok(locked.has('mines'), '§3: nothing is left in water the plateaus tend');
    assert.ok(locked.has('depthCharges'));
    assert.ok(!locked.has('activeSonar'), '§3: the button buys nothing and is not fenced');
    assert.ok(!locked.has('weapons'), '§3: weapons, torpedoes and noisemakers are live');
    assert.ok(!locked.has('torpedoes'));
    assert.ok(!locked.has('noisemakers'));
    for (const lock of ATTENDING_SHALLOW.locks) {
      assert.ok(lock.reason.trim().length > 0, `${lock.ability} is refused without a reason`);
    }
    // §9: no silence order. The ledger never runs — the plateaus' hush at the
    // watch-edge is courtesy, and enforcing it would price somebody else's
    // manners as the Directorate's law (§2, §13).
    assert.equal(ATTENDING_SHALLOW.silenceCeilingSig, 100);
    assert.equal(ATTENDING_SHALLOW.debtCapS, 0);
    assert.equal(ATTENDING_SHALLOW.arrayTag, undefined, '§2: no lent array');
    assert.equal(ATTENDING_SHALLOW.escortRadiusM, 0, '§3: no held freight');
    assert.equal(ATTENDING_SHALLOW.fauna, false, '§10: the pack is authored, and it is all of it');
  });
});

describe('altitude, as a cost — docs/mission-shallow.md §4', () => {
  it('reads §4’s speed table off the two multipliers, composed', () => {
    // §4's second movement: ×0.8 follows the hull rather than the map and
    // stacks multiplicatively with Silent Running's ×0.55. Derived here so a
    // retune of either constant moves the table rather than breaking it.
    const above = (speed: number) => to1(speed * DIRECTORATE_SHALLOW.SPEED_MULTIPLIER);
    const silent = (speed: number) =>
      to1(speed * DIRECTORATE_SHALLOW.SPEED_MULTIPLIER * SILENT_RUNNING.SPEED_MULTIPLIER);
    assert.equal(CHORISTER.speed, 40, '§3: among the slowest combat hulls in the game');
    assert.deepEqual([above(CHORISTER.speed), silent(CHORISTER.speed)], [32, 17.6]);
    assert.deepEqual([above(SUBMERSIBLE.speed), silent(SUBMERSIBLE.speed)], [48, 26.4]);
    assert.deepEqual([above(CRUISER.speed), silent(CRUISER.speed)], [36, 19.8]);
    // "A Consortium Corvette crosses the shoulder at eighty-five and pays
    // nothing while a Chorister crosses it at thirty-two."
    assert.equal(CORVETTE.speed, 85);
    assert.equal(inDirectorateShallows(Faction.Bathyarch, 340), false, '§4: the penalty is theirs');
  });

  it('reads §4’s hull table off the floor, and finishes the bleed in twenty seconds', () => {
    const floored = (hp: number) => Math.round(hp * DIRECTORATE_SHALLOW.HULL_FLOOR);
    assert.deepEqual(
      [floored(CHORISTER.maxHp), floored(SUBMERSIBLE.maxHp), floored(CRUISER.maxHp)],
      [170, 442, 1020],
      '§4: fifteen in a hundred, once'
    );
    const whole = 8 * CHORISTER.maxHp + 2 * SUBMERSIBLE.maxHp + CRUISER.maxHp;
    assert.equal(whole, 3840, '§4: the column entire');
    assert.equal(floored(whole), 3264, '§4: and thereafter');
    // §4, §13: 0.75% of maximum hull per second, derived as (1 − 0.85) / 20,
    // so retuning the twenty seconds retunes the rate and nothing else.
    assert.equal(to2(DIRECTORATE_SHALLOW_BLEED_PER_S * 1000) / 10, 0.75);
    assert.equal(
      (1 - DIRECTORATE_SHALLOW.HULL_FLOOR) / DIRECTORATE_SHALLOW_BLEED_PER_S,
      20,
      '§9: the stalls say so at 00:20'
    );
  });

  it('gives the speed back inside the posted closure and refunds nothing else', () => {
    // §4's most uncomfortable single fact: the spur's floor is 420 m, which is
    // Mid-Water, which is not the Shelf — so a Chorister standing in the
    // closure walks at forty again against thirty-two on the rock above it,
    // and the fifteen per cent is already spent and does not come back.
    const spur = KELL_SHOULDER.regions.find((region) => region.floorM === 420)!;
    assert.equal(depthBandFor(spur.floorM!), DepthBand.MidWater);
    assert.equal(inDirectorateShallows(Faction.Directorate, spur.floorM!), false);
    assert.equal(inDirectorateShallows(Faction.Directorate, KELL_SHOULDER.floorM!), true);
    assert.equal(
      to1(CHORISTER.speed) - to1(CHORISTER.speed * DIRECTORATE_SHALLOW.SPEED_MULTIPLIER),
      8,
      '§4: eight metres a second, bought with a descent'
    );
  });

  it('sets the budget at one Chorister under way', () => {
    // §4: "SIG budget: 24 — one Chorister under way, and the figure is the
    // hull's own cruise number", against a Cruiser hull that idles at more
    // than twice it. Metadata, never a live threshold (types.ts, `sigBudget`).
    assert.equal(ATTENDING_SHALLOW.sigBudget, CHORISTER.sigCruise);
    assert.equal(ATTENDING_SHALLOW.sigBudget, 24);
    assert.ok(CRUISER.sigIdle > 2 * ATTENDING_SHALLOW.sigBudget, '§4: the ears travel silent');
  });
});

describe("Silent Running's SIG is the hull's, not the band's — §13", () => {
  it('sits every hull in the 3–8 band by its own idle figure', () => {
    assert.equal(to1(silentSig(CHORISTER.sigIdle)), 4.3, '§1: a Chorister runs silent at 4.3');
    assert.equal(to1(silentSig(SUBMERSIBLE.sigIdle)), 4.8);
    assert.equal(to1(silentSig(CRUISER.sigIdle)), 7.6);
    assert.equal(to1(silentSig(CORVETTE.sigIdle)), 5.3);
    // "...and only a hull idling at 60 reaches the eight."
    assert.equal(silentSig(60), SILENT_RUNNING.SIG_MAX);
    assert.ok(silentSig(CRUISER.sigIdle) < SILENT_RUNNING.SIG_MAX, '§13: not the ceiling');
    // §13: taking the eight would inflate a Chorister's silent ranges by 1.85
    // and put the seat at Contact when the model says nothing.
    assert.equal(to2(SILENT_RUNNING.SIG_MAX / silentSig(CHORISTER.sigIdle)), 1.85);
  });

  it('reads the seat as nothing in every ear on the map, and the seat awake as a book', () => {
    // §3's four figures, through the real paths. This is the mission's opening
    // position stated as arithmetic: lying quiet is not a posture in the prose,
    // it is four numbers under 1.00.
    const corvette: Point = { x: 2500, y: 1550 };
    const escort: Point = { x: 2400, y: 1500 };
    assert.equal(Math.round(rangeM(CHORISTER_SEAT, corvette)), 1070, '§3: 1,070 m off');
    const quiet = [
      to2(ratio(silentSig(CHORISTER.sigIdle), CHORISTER_SEAT, corvette, CORVETTE.hyd)),
      to2(ratio(silentSig(CHORISTER.sigIdle), CHORISTER_SEAT, escort, CRUISER.hyd)),
      to2(ratio(silentSig(CRUISER.sigIdle), CRUISER_SEAT, corvette, CORVETTE.hyd)),
      to2(ratio(silentSig(CRUISER.sigIdle), CRUISER_SEAT, escort, CRUISER.hyd)),
    ];
    assert.deepEqual(quiet, [0.66, 0.74, 0.87, 0.99], '§3: nothing, in every ear on the map');
    for (const reading of quiet) {
      assert.ok(reading < TIER_THRESHOLD_MULTIPLIER.CONTACT, `${reading} is not nothing`);
    }
    // And the same seat, merely idle: Bearing, Classification, and Track.
    const awake = [
      to2(ratio(CHORISTER.sigIdle, CHORISTER_SEAT, corvette, CORVETTE.hyd)),
      to2(ratio(CHORISTER.sigIdle, CHORISTER_SEAT, escort, CRUISER.hyd)),
      to2(ratio(CRUISER.sigIdle, CRUISER_SEAT, corvette, CORVETTE.hyd)),
      to2(ratio(CRUISER.sigIdle, CRUISER_SEAT, escort, CRUISER.hyd)),
    ];
    assert.deepEqual(awake, [2.45, 2.73, 6.29, 7.17]);
    assert.ok(awake[0]! >= TIER_THRESHOLD_MULTIPLIER.BEARING);
    assert.ok(awake[1]! >= TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION);
    assert.ok(awake[3]! >= TIER_THRESHOLD_MULTIPLIER.TRACK, '§3: exact hull and facing');
  });
});

describe('what is heard — docs/mission-shallow.md §7', () => {
  it('hands the column the corridor from the first tick, and no row at all', () => {
    // §7: the escort idling at the frame is Track to a submersible at the seat
    // before anybody moves, which is why this mission can be about a decision;
    // the frame is Bearing; and the nearest of Marr's six is under Contact, so
    // the transcript has to be walked to.
    const escort: Point = { x: 2400, y: 1500 };
    assert.equal(Math.round(rangeM(EARS_SEAT, escort)), 1312);
    const heard = to2(ratio(CRUISER.sigIdle, escort, EARS_SEAT, SUBMERSIBLE.hyd));
    assert.equal(heard, 10.34, '§7: Track, exact hull and facing');
    const turret: Point = { x: 2150, y: 1500 };
    assert.equal(Math.round(rangeM(EARS_SEAT, turret)), 1512);
    assert.equal(to2(ratio(TURRET.sigIdle, turret, EARS_SEAT, SUBMERSIBLE.hyd)), 1.66);
    const nearestRow = emitter('marr-row-six');
    assert.equal(Math.round(rangeM(EARS_SEAT, nearestRow)), 2398);
    const row = to2(ratio(nearestRow.sig, nearestRow, EARS_SEAT, SUBMERSIBLE.hyd));
    assert.equal(row, 0.82);
    assert.ok(row < TIER_THRESHOLD_MULTIPLIER.CONTACT, '§7: from the seat, nothing');
  });

  it('holds five rows from either station, six from both, and three with a Chorister', () => {
    // §7's argument for bringing the ears up the slope, and §8's "the
    // transcript is a walk, not a vigil" — the two things reading the table
    // cannot establish, because both are a property of the propagation model
    // over this map's own grid.
    const rows = attendable.filter((e) => e.tag.startsWith('marr-row-'));
    assert.equal(rows.length, 6);
    const bearingFrom = (station: Point, hyd: number) =>
      rows.filter((r) => ratio(r.sig, r, station, hyd) >= TIER_THRESHOLD_MULTIPLIER.BEARING);
    const west = bearingFrom(STATION_WEST, SUBMERSIBLE.hyd);
    const east = bearingFrom(STATION_EAST, SUBMERSIBLE.hyd);
    assert.deepEqual(
      west.map((r) => r.tag),
      ['marr-row-one', 'marr-row-two', 'marr-row-three', 'marr-row-four', 'marr-row-five'],
      '§7: rows one to five from (900, 1850)'
    );
    assert.deepEqual(
      east.map((r) => r.tag),
      ['marr-row-two', 'marr-row-three', 'marr-row-four', 'marr-row-five', 'marr-row-six'],
      '§7: rows two to six from (1225, 1850)'
    );
    assert.equal(
      new Set([...west, ...east].map((r) => r.tag)).size,
      6,
      '§7: both stations are six'
    );
    assert.equal(Math.round(rangeM(STATION_WEST, STATION_EAST)), 325, '§7: 325 m apart');
    // "The geometry being symmetric about whichever row it stands under" — the
    // outer two of either five are the same figure at the same range.
    const figures = west.map((r) => to2(ratio(r.sig, r, STATION_WEST, SUBMERSIBLE.hyd)));
    assert.deepEqual(figures, [1.55, 1.75, 1.83, 1.75, 1.55]);
    assert.equal(Math.round(rangeM(STATION_WEST, west[0]!)), 1498);
    assert.equal(Math.round(rangeM(STATION_WEST, west[4]!)), 1498);
    // "A Chorister standing in the same water holds three."
    assert.equal(bearingFrom(STATION_WEST, CHORISTER.hyd).length, 3);
    assert.equal(bearingFrom(STATION_EAST, CHORISTER.hyd).length, 3);
  });

  it('prints the distance on the sixth row, and it is inside a gun', () => {
    // §7: "The mission never says not to. It prints the distance." A Chorister
    // standing directly beneath `marr-row-six` reads it at Bearing and stands
    // 351 m from the western turret, at Classification, inside a 700 m gun.
    const row = emitter('marr-row-six');
    const under: Point = { x: row.x, y: 1850 };
    assert.equal(to2(ratio(row.sig, row, under, CHORISTER.hyd)), 1.62);
    const west = (concern.structures ?? []).find((s) => s.tag === 'frame-turret-west')!;
    assert.equal(Math.round(rangeM(under, west)), 351);
    assert.ok(
      ratio(silentSig(CHORISTER.sigIdle), under, west, TURRET.hyd) >=
        TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION,
      '§7: at Classification even silent'
    );
    assert.equal(TURRET.attackRangeM, 700, '§5: seven hundred metres either side of the frame');
    assert.ok(rangeM(under, west) < TURRET.attackRangeM!, '§7: inside the gun');
  });

  it('masks the under-run at the path mean and not at the biome figure', () => {
    // §7: a silent Chorister at (2250, 2400) reads 0.53 to the Corvette 886 m
    // away at the frame's east — nothing, through a path mean of 0.59 rather
    // than through Thermal Vein's own 0.45, because `pathPropagation` walks
    // the cells between the two and most of them are open water.
    const hull: Point = { x: 2250, y: 2400 };
    const corvette: Point = { x: 2500, y: 1550 };
    assert.equal(Math.round(rangeM(hull, corvette)), 886);
    assert.equal(to2(terrain.pathPropagation(hull.x, hull.y, corvette.x, corvette.y)), 0.59);
    assert.equal(to2(ratio(silentSig(CHORISTER.sigIdle), hull, corvette, CORVETTE.hyd)), 0.53);
  });

  it('shoots a hull in the under-run that nobody hears, once it is in the Cruiser’s reach', () => {
    // §7: "unheard is not out of reach" (#2505). Played rather than derived:
    // the silent Chorister is stood on each point and the concern's own record
    // of it is read on every tick it lives.
    const stoodAt = (at: Point): { shot: boolean; heard: boolean } => {
      const match = new Match(missionMapById(ATTENDING_SHALLOW.mapId)!, {
        mission: ATTENDING_SHALLOW,
        fauna: false,
        seed: 5,
      });
      match.addPlayer(PLAYER, Faction.Directorate);
      // Past the first mission pass, which is what puts the column to silence.
      for (let i = 0; i < SIM.TICK_HZ; i++) match.update(STEP_MS);
      let hull = 0;
      for (let eid = 0; eid <= match.world.maxEid && hull === 0; eid++) {
        if (!hasComponent(match.world, Unit, eid) || Owner.slot[eid] !== PLAYER) continue;
        if (Unit.kind[eid] === UnitKind.Chorister) hull = eid;
      }
      assert.equal(SilentRunning.active[hull], 1, '§9: seated silent');
      Position.x[hull] = at.x;
      Position.y[hull] = at.y;
      Position.depth[hull] = terrain.floorAt(at.x, at.y);
      const whole = Health.hp[hull]!;
      let heard = false;
      for (let i = 0; i < 10 * SIM.TICK_HZ && Health.hp[hull]! > 0; i++) {
        match.update(STEP_MS);
        if (match.echo.tierFor(concern.slot, hull) > ResolutionTier.Silent) heard = true;
      }
      // The shallows' bleed is under a fifth of a hull; the gun takes all of it.
      return { shot: Health.hp[hull]! < whole / 2, heard };
    };
    const reach = (at: Point): number =>
      Math.hypot(at.x - 2400, at.y - 1500, terrain.floorAt(at.x, at.y) - 400);
    const north: Point = { x: 2250, y: 2300 };
    const route: Point = { x: 2250, y: 2400 };
    assert.equal(Math.round(reach(north)), 843, '§7');
    assert.ok(reach(route) > CRUISER.attackRangeM && CRUISER.attackRangeM === 900, '§7');
    assert.deepEqual(stoodAt(north), { shot: true, heard: false }, 'in reach, and unheard');
    assert.deepEqual(stoodAt(route), { shot: false, heard: false }, 'the route itself is clear');
  });

  it('measures §7’s strip table to the nearer of the closure’s two Corvettes', () => {
    // The document's finding, re-derived rather than restated. §7's table and
    // its "band that is quiet in both directions runs from x 426 to x 1,244,
    // and it is eight hundred metres wide" are measured to `element-one` at
    // (300, 1400) alone — every figure in the table reproduces exactly against
    // that hull — but §5 seats `element-two` 150 m south at (300, 1550), which
    // is nearer to every metre of y 1,850. The table is therefore optimistic
    // by a whole tier at the western end, and the band is 171 m rather than
    // 818. Asserted here so the correction is a measurement and not a comment.
    const one: Point = { x: 300, y: 1400 };
    const two: Point = { x: 300, y: 1550 };
    const gate = (x: number) =>
      Math.max(
        ratio(silentSig(CHORISTER.sigIdle), { x, y: 1850 }, one, CORVETTE.hyd),
        ratio(silentSig(CHORISTER.sigIdle), { x, y: 1850 }, two, CORVETTE.hyd)
      );
    for (const x of [375, 650, 900, 1225, 1550]) {
      assert.ok(
        rangeM({ x, y: 1850 }, two) < rangeM({ x, y: 1850 }, one),
        `x ${x}: §7 measures to the further Corvette`
      );
    }
    // §7's own five rows, reproduced against `element-one` — the proof that the
    // table was measured to that hull and not mis-derived some other way.
    assert.deepEqual(
      [375, 650, 900, 1225, 1550].map((x) =>
        to2(ratio(silentSig(CHORISTER.sigIdle), { x, y: 1850 }, one, CORVETTE.hyd))
      ),
      [2.6, 1.82, 1.17, 0.71, 0.47],
      '§7: the printed table, against (300, 1400)'
    );
    // And against the nearer hull, which is what the water actually holds.
    assert.ok(
      gate(375) >= TIER_THRESHOLD_MULTIPLIER.TRACK,
      `§7 reads x 375 as Classification; the nearer Corvette holds it at ${gate(375).toFixed(2)}`
    );
    // The corrected band: the gate lets go west of the turret's own reach
    // rather than eight hundred metres short of it.
    const gateEndsAt = (() => {
      for (let x = 300; x <= 2000; x++) if (gate(x) < TIER_THRESHOLD_MULTIPLIER.CONTACT) return x;
      return -1;
    })();
    const turretWest = (concern.structures ?? []).find((s) => s.tag === 'frame-turret-west')!;
    const gunReachesTo = Math.round(
      turretWest.x - Math.sqrt(TURRET.attackRangeM! ** 2 - (1850 - turretWest.y) ** 2)
    );
    assert.equal(gunReachesTo, 1244, '§7: the western turret’s own boundary is right');
    assert.ok(
      gateEndsAt > 1000 && gateEndsAt < gunReachesTo,
      `§7's band is x ${gateEndsAt}–${gunReachesTo}, not x 426–1,244`
    );
    assert.equal(gunReachesTo - gateEndsAt, 171, '§7: 171 m wide, not eight hundred');
    // The design survives the correction, which is why this is a finding and
    // not a move: the eastern five-row station is inside the corrected band,
    // and the western one is at Contact and outside a Corvette's gun — through
    // the water column, which is what `engagementRangeM` measures.
    assert.ok(
      gate(STATION_EAST.x) < TIER_THRESHOLD_MULTIPLIER.CONTACT,
      '§7: (1225, 1850) is quiet'
    );
    assert.ok(
      gate(STATION_WEST.x) >= TIER_THRESHOLD_MULTIPLIER.CONTACT &&
        gate(STATION_WEST.x) < TIER_THRESHOLD_MULTIPLIER.BEARING,
      '§7: (900, 1850) is Contact and nothing more'
    );
    const gunRange = Math.hypot(STATION_WEST.x - two.x, STATION_WEST.y - two.y, 340 - 400);
    assert.ok(
      gunRange > CORVETTE.attackRangeM,
      `(900, 1850) is ${gunRange.toFixed(0)} m off, inside a ${CORVETTE.attackRangeM} m gun`
    );
  });
});

describe('none of the ten rows at Tier 2 from the slope — §4, §7, §13', () => {
  it('re-derives the mission’s central claim over the whole withdrawal region', () => {
    // §13 asks for exactly this: "`missionShallow.test.ts` should assert it by
    // re-deriving it rather than by copying these numbers". So the slope is
    // swept metre-band by metre-band against all ten authored rows, through
    // the shipped propagation model, and what is asserted is the *tier* — the
    // column cannot go down and listen, which is why the withdrawal in §8 is
    // a separate objective from the transcript.
    const slope = ATTENDING_SHALLOW.regions.find((region) => region.id === 'kell-slope')!;
    let bestSub = 0;
    let bestChorister = 0;
    let bestGate = 0;
    for (let x = slope.x; x <= slope.x + slope.widthM; x += 50) {
      for (let y = slope.y; y <= slope.y + slope.heightM; y += 50) {
        const standing: Point = { x, y };
        for (const row of attendable) {
          const sub = ratio(row.sig, row, standing, SUBMERSIBLE.hyd);
          const chorister = ratio(row.sig, row, standing, CHORISTER.hyd);
          bestSub = Math.max(bestSub, sub);
          bestChorister = Math.max(bestChorister, chorister);
          if (row.tag.startsWith('gate-row-')) bestGate = Math.max(bestGate, sub);
        }
      }
    }
    assert.ok(
      bestSub < TIER_THRESHOLD_MULTIPLIER.BEARING,
      `§4: the best a submersible on the slope can do is ${bestSub.toFixed(2)}, and Bearing is ` +
        `${TIER_THRESHOLD_MULTIPLIER.BEARING}`
    );
    assert.ok(bestChorister < bestSub, '§7: the ears out-hear the cohort, and both fail');
    assert.ok(bestChorister < TIER_THRESHOLD_MULTIPLIER.CONTACT, '§4: and a Chorister hears none');
    assert.ok(bestGate < bestSub, "§4: the Holdfast's rows are the furthest of the ten");
    // The document's own figures, kept as a description of what the sweep
    // found rather than as the assertion: a retune of the model moves these
    // and the tier claims above are what has to survive it.
    assert.equal(to2(bestSub), 1.03);
    assert.equal(to2(bestChorister), 0.91);
    assert.equal(to2(bestGate), 0.72);
  });
});

describe('the rows and the bells — docs/mission-shallow.md §6', () => {
  it('authors ten attendable sounds and two that cannot be counted', () => {
    assert.equal((voices.emitters ?? []).length, 12);
    assert.equal(attendable.length, 10, '§6: ten sounds are attendable');
    assert.equal(bells.length, 2, '§6: and two are not, and which is which is the whole design');
    assert.deepEqual(
      bells.map((b) => b.tag),
      ['bell-kell', 'bell-teel']
    );
    assert.notEqual(voices.slot, PLAYER, 'the one slot that could never hear them');
    assert.equal(voices.faction, Faction.Pelagia, '§2: the Shelf’s voices');
    assert.equal(voices.units.length, 0, '§5: sounds and no hulls');
    for (const row of attendable) {
      assert.equal(row.sig, 12, '§6: all at twelve');
      assert.equal(row.periodTicks, row.onTicks, '§6: all sustained');
      assert.equal(row.periodTicks, 20 * SIM.TICK_HZ, '§6: twenty seconds');
      assert.equal(row.hp, 5000);
    }
  });

  it('windows Marr’s six against the tide and the Holdfast’s four against the corridor', () => {
    for (const row of attendable.filter((e) => e.tag.startsWith('marr-row-'))) {
      assert.deepEqual([row.fromTick, row.untilTick], [T(1), T(16)], '§9: 01:00 → 16:00');
      assert.equal(row.depthM, 260);
      assert.equal(row.y, 500);
    }
    for (const row of attendable.filter((e) => e.tag.startsWith('gate-row-'))) {
      assert.deepEqual([row.fromTick, row.untilTick], [T(10), T(13)], '§9: 10:00 → 13:00');
      assert.equal(row.depthM, 250);
      assert.equal(row.y, 125);
    }
    assert.deepEqual(
      [emitter('bell-kell').fromTick, emitter('bell-kell').untilTick],
      [T(6), T(6, 20)]
    );
    assert.deepEqual(
      [emitter('bell-teel').fromTick, emitter('bell-teel').untilTick],
      [T(11), T(11, 20)]
    );
  });

  it('words every reading to survive all three of Convocation’s outcomes', () => {
    // §6: "a plateau that closed its count is turning a neighbour's question,
    // a plateau still turning is turning its own, and a plateau that was held
    // is being asked again. The sound does not say which, and neither does the
    // record." The clause that does that work is asserted here, because it is
    // the continuity and not the prose.
    for (const row of attendable.filter((e) => e.tag.startsWith('marr-row-'))) {
      assert.match(row.reading!.entered, /at the pace of a turning/);
      assert.match(row.reading!.entered, /because the sound does not say/);
    }
    // §6 numbers the readings and §12 prints two of them verbatim, so the
    // ordinal is the assertion and not a `\w+`. The tag counts — `marr-row-one`
    // … `marr-row-six` — and deriving the sentence from the tag's own word is
    // the economy that produces "Marr's three outer row", which is a sentence
    // no register speaks and which a loose pattern would pass.
    assert.deepEqual(
      attendable.filter((e) => e.tag.startsWith('marr-row-')).map((e) => e.reading!.gap),
      [
        'Not entered: the first row.',
        'Not entered: the second row.',
        'Not entered: the third row.',
        'Not entered: the fourth row.',
        'Not entered: the fifth row.',
        'Not entered: the sixth row.',
      ],
      '§6: "Not entered: the [ordinal] row."'
    );
    assert.equal(
      emitter('marr-row-five').reading!.gap,
      'Not entered: the fifth row.',
      '§12, "Objective readings, in play", verbatim'
    );
    assert.ok(
      emitter('marr-row-three').reading!.entered.startsWith(
        "Entered: Marr's third outer row, at twelve, at the pace of a turning."
      ),
      '§12, "Objective readings, in play", verbatim'
    );
    assert.deepEqual(
      attendable
        .filter((e) => e.tag.startsWith('marr-row-'))
        .map((e) => e.reading!.entered.slice("Entered: Marr's ".length).split(' ')[0]),
      ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'],
      '§6: "Entered: Marr\'s [first…sixth] outer row"'
    );
    for (const row of attendable.filter((e) => e.tag.startsWith('gate-row-'))) {
      assert.match(row.reading!.entered, /the stalls had to stand in the concern's corridor/);
      assert.match(row.reading!.gap, /The corridor was not stood in, or not long enough/);
    }
  });

  it('rings the two loudest things on the map for exactly nothing', () => {
    // §6's mechanism, as the missing field it is: an emitter with no `reading`
    // cannot be counted by `attend` (`runtime.ts`, `applyAttendance`), so a
    // transcript that could be filled by standing still under a bell is not
    // reachable. Both bells are Tier 2 or better from ground the mission sends
    // the player to, which is what makes the withholding cost something.
    for (const one of bells) {
      assert.equal(one.reading, undefined, `${one.tag}: a bell does not need entering`);
      assert.equal(one.sig, 70, '§6: the loudest sound on the map');
      assert.ok(one.sig > Math.max(...attendable.map((row) => row.sig)) * 5);
    }
    const kell = emitter('bell-kell');
    assert.ok(
      ratio(kell.sig, kell, STATION_WEST, CHORISTER.hyd) >= TIER_THRESHOLD_MULTIPLIER.BEARING,
      '§6: Bearing to a Chorister on the strip, and worth nothing'
    );
    const slopeMiddle: Point = { x: 2500, y: 2750 };
    assert.ok(
      ratio(kell.sig, kell, slopeMiddle, SUBMERSIBLE.hyd) >= TIER_THRESHOLD_MULTIPLIER.TRACK,
      "§6: Track over the slope's middle — heard everywhere, entered nowhere"
    );
    const teel = emitter('bell-teel');
    assert.ok(
      ratio(teel.sig, teel, STATION_WEST, CHORISTER.hyd) >= TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION
    );
    // And the count's bound is the ten and never the twelve: `attend.count` is
    // held to the emitters that carry a reading (`missions.test.ts`), so §8's
    // eight of ten is reachable and a run that stood under both bells all tide
    // has banked nothing.
    const whole = byId('the-whole').predicate;
    assert.ok(whole.kind === 'attend' && whole.count <= attendable.length);
    assert.ok(
      whole.kind === 'attend' && whole.count > (voices.emitters ?? []).length - bells.length - 3
    );
  });
});

describe('the objective, as docs/mission-shallow.md §8 chooses it', () => {
  it('decides the count by the transcript, the slope and the ears, and by nothing else', () => {
    assert.deepEqual(
      ATTENDING_SHALLOW.objectives.map((o) => o.id),
      ['the-transcript', 'the-slope', 'the-ears', 'the-record', 'the-whole'],
      '§8: five rows, in the document’s order'
    );
    const terminal = ATTENDING_SHALLOW.objectives.filter((o) => o.terminal === true);
    assert.deepEqual(
      terminal.map((o) => o.id),
      ['the-transcript', 'the-slope', 'the-ears'],
      '§8: three of them terminal'
    );
    assert.deepEqual(byId('the-transcript').predicate, { kind: 'attend', count: 5 });
    assert.deepEqual(byId('the-slope').predicate, {
      kind: 'extract',
      role: 'cohort',
      region: 'kell-slope',
      count: 6,
    });
    assert.deepEqual(byId('the-ears').predicate, {
      kind: 'extract',
      role: 'ears',
      region: 'kell-slope',
      count: 2,
    });
    assert.deepEqual(byId('the-record').predicate, {
      kind: 'tolerance',
      ticks: 60 * SIM.TICK_HZ,
      tier: ResolutionTier.Classification,
    });
    assert.deepEqual(byId('the-whole').predicate, { kind: 'attend', count: 8 });
    // §8: "No keystone, and the omission is the argument." A column that
    // entered ten rows and left three hulls on the shoulder and a column that
    // came down whole with four rows read as the same sentence.
    for (const objective of ATTENDING_SHALLOW.objectives) {
      assert.notEqual(objective.keystone, true, `${objective.id}: the Directorate does not rank`);
    }
    // §8: read out and never ranked, and in the order the close prints them.
    assert.deepEqual(
      ATTENDING_SHALLOW.objectives.filter((o) => o.reading !== undefined).map((o) => o.id),
      ['the-record', 'the-whole'],
      '§8: the-record’s pair first, then the-whole’s'
    );
  });

  it('splits the withdrawal into two rows because a role is one string', () => {
    // §8, §13: `MissionUnit.role` is singular, so "the column came down" over
    // eleven hulls of two kinds is two predicates and not one — and the
    // document wants the counts separately anyway. Six of eight and two of
    // three, against the roster this mission actually places.
    const cohort = player.units.filter((u) => u.role === 'cohort').length;
    const ears = player.units.filter((u) => u.role === 'ears').length;
    assert.deepEqual([6, cohort], [6, 8], '§8: six of eight on the slope is a column');
    assert.deepEqual([2, ears], [2, 3], '§8: two of three ears on the slope');
    assert.equal(
      new Set(player.units.map((u) => u.role)).size,
      2,
      '§13: two roles for one withdrawal count'
    );
  });

  it('asks for the slope and the ears from the first tick, and reads them at the close (#2626)', () => {
    // §8: they were revealed at 18:00 because an `extract` latches, and two of the three things that
    // decide the result were on no panel until sixty seconds before it was read. `standing` is what
    // the latch wanted.
    for (const id of ['the-slope', 'the-ears']) {
      assert.equal(byId(id).revealAtTick, undefined, `${id}: from the first tick`);
      assert.equal(byId(id).standing, true, `${id}: and not latched`);
      assert.equal(byId(id).markerId, 'slope');
    }
    // §8: the seconds classified are "neither good nor bad", and no budget to keep.
    assert.equal(byId('the-record').record, true);
    assert.ok(
      ATTENDING_SHALLOW.beats.some((beat) => beat.atTick === T(18) && beat.kind === 'say'),
      '§9: the stalls still call the slope at 18:00'
    );
    const at = Object.fromEntries(
      ATTENDING_SHALLOW.markers.map(({ id, x, y, radiusM }) => [id, [x, y, radiusM]])
    );
    assert.deepEqual(at, {
      slope: [2500, 2750, 250],
      'west-end': [820, 1835, 45],
      'east-end': [1060, 1870, 60],
      'west-slope': [1100, 2800, 125],
      rock: [560, 2390, 75],
      rows: [950, 300, 75],
      'north-east': [3900, 500, 75],
      'east-shoulder': [3850, 2400, 75],
      closure: [1020, 1335, 75],
    });
  });

  it('reads all three of Korrin’s results, in the register', () => {
    assert.match(ATTENDING_SHALLOW.epilogue[MissionOutcome.Complete], /^The Shelf was listened to/);
    assert.match(ATTENDING_SHALLOW.epilogue[MissionOutcome.Partial], /^You were sufficient/);
    assert.match(ATTENDING_SHALLOW.epilogue[MissionOutcome.Lost], /^The Shelf was not entered/);
    assert.match(
      ATTENDING_SHALLOW.epilogue[MissionOutcome.Complete],
      /it does not come back/,
      '§8: the fifteen is entered against the shoulder, which does not keep accounts'
    );
    assert.match(byId('the-record').reading!.met, /the book has a third page/);
    assert.match(
      byId('the-whole').reading!.unmet,
      /^Fewer than eight\. Gaps are entered as gaps\.$/
    );
  });
});

describe('the mission runs its length — docs/mission-shallow.md §9, §13', () => {
  /** The sink is required and never reached in these fixtures. */
  const SINK: MissionCommandSink = {
    applyMove: () => {},
    applyDepth: () => true,
    applySilent: () => {},
    applyPing: () => {},
  };

  /** One rule, the `missionIntake.test.ts` fixture idiom. */
  function fixture(overrides: Partial<MissionDefinition>): MissionDefinition {
    return {
      ...PROLOGUE_SORROWGATE,
      id: 'test-shallow-row',
      arrayTag: undefined,
      sweep: undefined,
      lifts: undefined,
      regions: [],
      markers: [],
      parties: [],
      conditionalBeats: undefined,
      beats: [{ atTick: ECHO_TICK_INTERVAL * 8, kind: 'resolve', note: '' }],
      ...overrides,
    };
  }

  function empty(tick: number): EchoSnapshot {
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
      exposure: { tier: ResolutionTier.Silent, trackedCount: 0 },
      selfEvents: [],
      draw: { capacity: 0, demand: 0, satisfaction: 1 },
      driftHealth: [],
      shoals: [],
      jellies: [],
      hazards: [],
      marks: [],
    };
  }

  function closesOn(definition: MissionDefinition, passes: number): number {
    const runtime = new MissionRuntime(definition);
    const world = createSimWorld(Terrain.demo(), 1 / SIM.TICK_HZ, 3);
    for (let pass = 1; pass <= passes; pass++) {
      world.tick = pass * ECHO_TICK_INTERVAL;
      if (runtime.tick(world, SINK, empty(world.tick)) !== null) return pass;
    }
    return -1;
  }

  it('would close the tide as soon as five were heard and the column was down, without the flag', () => {
    // §13's row, in the terms this mission needs it: all three terminal rows
    // can be true together at four minutes past the hour, and a close there
    // would end the tide on a column that went down early. `endure` at zero ticks stands in
    // for "true already" — the shape `the-slope` has when six
    // Choristers are on the slope with five rows banked.
    const revealed = [0, 1, 2].map((n) => ({
      id: `row-${n}`,
      text: '',
      initial: ObjectiveStatus.Pending,
      terminal: true as const,
      revealAtTick: ECHO_TICK_INTERVAL * 4,
      predicate: { kind: 'endure' as const, ticks: 0 },
    }));
    assert.equal(closesOn(fixture({ objectives: revealed }), 8), 4, 'the court stops sitting');
    assert.equal(
      closesOn(fixture({ objectives: revealed, runsItsLength: true }), 8),
      8,
      '§9: the tide turns at 19:00 whatever the count stands at'
    );
    assert.equal(ATTENDING_SHALLOW.runsItsLength, true);
  });

  it('spends the sixty seconds the flag buys on the telegraph', () => {
    // §8, §9: the close is a resolve and not a conclusion, because this
    // mission can be lost — so campaign.md §10's sixty seconds are measured,
    // and what pays them is the pack at 17:30 rather than a `say`.
    const resolve = ATTENDING_SHALLOW.beats.find((beat) => beat.kind === 'resolve')!;
    assert.equal(resolve.atTick, T(19), '§9: the tide turns');
    assert.equal(
      resolve.kind === 'resolve' ? resolve.conclusion : true,
      undefined,
      '§8: not a conclusion'
    );
    const loud = ATTENDING_SHALLOW.beats.filter((beat) => beat.kind === 'creature' && beat.loud);
    assert.equal(loud.length, 2, '§9: the pack, and it is the telegraph');
    assert.equal(loud[0]!.atTick, T(17, 30));
    const leadS = (resolve.atTick - loud[0]!.atTick) / SIM.TICK_HZ;
    assert.equal(leadS, 90);
    assert.ok(leadS >= MISSION.FAILURE_TELEGRAPH_S, '§10, and half again');
    assert.equal((resolve.atTick - T(18)) / SIM.TICK_HZ, 60, '§9: the slope is called at 18:00');
  });
});

describe('the three askings, ordered by arithmetic — docs/mission-shallow.md §9, §13', () => {
  const conditionals = ATTENDING_SHALLOW.conditionalBeats ?? [];
  const first = conditionals.filter((beat) => beat.choiceGroup === 'first');
  const third = conditionals.filter((beat) => beat.choiceGroup === 'third');
  const second = conditionals.filter((beat) => beat.choiceGroup === undefined);

  it('authors three ways into the first asking, one second, and twelve effects on the third', () => {
    assert.equal(first.length, 3, '§9: two `extract` forms and the tally');
    assert.equal(second.length, 1, '§9: the second asking retires nothing');
    assert.equal(third.length, 12, '§13: a say, the escort, and five silents and five moves');
    for (const beat of first) {
      assert.equal(beat.kind, 'say');
      assert.match(beat.kind === 'say' ? beat.text : '', /This is the first time of asking/);
    }
    assert.deepEqual(first.map((beat) => beat.when.kind).sort(), [
      'extract',
      'extract',
      'tolerance',
    ]);
    assert.deepEqual(
      first
        .filter((beat) => beat.when.kind === 'extract')
        .map((beat) => (beat.when.kind === 'extract' ? [beat.when.role, beat.when.region] : [])),
      [
        ['cohort', 'grid-spur'],
        ['ears', 'grid-spur'],
      ],
      '§9: the two forms literally inside the closure'
    );
    // §13: the third asking is the first time a mission un-silences and moves
    // a scripted party by a condition. Five hulls, five silents, five moves.
    const unsilenced = third.filter((beat) => beat.kind === 'silent');
    const moved = third.filter((beat) => beat.kind === 'move' && beat.tag.startsWith('holding-'));
    assert.equal(unsilenced.length, 5);
    assert.equal(moved.length, 5);
    for (const beat of unsilenced) assert.equal(beat.kind === 'silent' ? beat.active : true, false);
    for (const beat of moved) {
      assert.deepEqual(
        beat.kind === 'move' ? [beat.x, beat.y] : [],
        [2500, 1100],
        '§9: east along y 1,100'
      );
    }
    // And every effect on the third shares one condition, which is what makes
    // the group legal (types.ts, `choiceGroup`).
    assert.equal(new Set(third.map((beat) => JSON.stringify(beat.when))).size, 1);
  });

  it('buys the order in the numbers, because the tier counts upward', () => {
    // §13's finding, restated from the prose: `tolerance` counts ticks at its
    // tier *or better*, so a force's Bearing tally is always at least its
    // Classification tally, and a first asking authored above the second's
    // threshold could fire after it. Twenty sits under thirty by ten.
    const byTier: number[] = [];
    byTier[ResolutionTier.Classification] = 30 * SIM.TICK_HZ;
    assert.equal(
      exposedAtLeast(byTier, ResolutionTier.Bearing),
      exposedAtLeast(byTier, ResolutionTier.Classification),
      '§9: thirty seconds of Classification is thirty seconds of Bearing as well'
    );
    const tolerances = conditionals
      .filter((beat) => beat.when.kind === 'tolerance')
      .map((beat) => (beat.when.kind === 'tolerance' ? beat.when : null)!);
    assert.deepEqual(
      tolerances.map((when) => [when.ticks / SIM.TICK_HZ, when.tier]),
      [
        [20, ResolutionTier.Bearing],
        [30, ResolutionTier.Classification],
        ...Array.from({ length: 12 }, () => [90, ResolutionTier.Classification]),
      ],
      '§9: twenty at Bearing, thirty at Classification, ninety at Classification'
    );
  });

  it('fires them in order over a column standing at Classification, and retires the siblings', () => {
    // The mechanism, driven: a party held at Classification accrues one Echo
    // interval of sim ticks per mission pass (`applyTolerance`), so the pass a
    // threshold falls on is its tick count divided by that interval. The two
    // unfired `extract` forms of the first asking leave the list on the pass
    // the tally form fires, which is why Rell asks once.
    const fired = new Set<number>();
    const firedOnPass = new Map<number, number>();
    for (let pass = 1; pass * ECHO_TICK_INTERVAL <= 120 * SIM.TICK_HZ; pass++) {
      const exposed = pass * ECHO_TICK_INTERVAL;
      const due = dueConditionalBeats(
        conditionals,
        fired,
        (beat) => beat.when.kind === 'tolerance' && exposed >= beat.when.ticks
      );
      for (const index of due) {
        fired.add(index);
        firedOnPass.set(index, pass);
      }
      // The choice-group sweep is the runtime's, and this reference drive does
      // not have it — so it is applied here the way `fireConditionalBeats`
      // applies it: after everything due on the pass has fired.
      if (due.length > 0) {
        const closed = new Set(
          due.map((index) => conditionals[index]!.choiceGroup).filter((g) => g !== undefined)
        );
        conditionals.forEach((beat, index) => {
          if (beat.choiceGroup !== undefined && closed.has(beat.choiceGroup)) fired.add(index);
        });
      }
    }
    const passOf = (predicate: (beat: (typeof conditionals)[number]) => boolean) =>
      firedOnPass.get(conditionals.findIndex(predicate));
    const firstPass = passOf(
      (beat) => beat.choiceGroup === 'first' && beat.when.kind === 'tolerance'
    );
    const secondPass = passOf((beat) => beat.choiceGroup === undefined);
    const thirdPass = passOf((beat) => beat.choiceGroup === 'third');
    assert.equal(
      firstPass,
      Math.ceil((20 * SIM.TICK_HZ) / ECHO_TICK_INTERVAL),
      '§9: twenty seconds'
    );
    assert.equal(secondPass, Math.ceil((30 * SIM.TICK_HZ) / ECHO_TICK_INTERVAL));
    assert.equal(thirdPass, Math.ceil((90 * SIM.TICK_HZ) / ECHO_TICK_INTERVAL));
    assert.ok(firstPass! < secondPass! && secondPass! < thirdPass!, '§13: bought in the numbers');
    // The two `extract` forms never fired — the group retired them — and every
    // effect of the third asking fired on one pass.
    for (const beat of first) {
      if (beat.when.kind !== 'extract') continue;
      assert.equal(firedOnPass.get(conditionals.indexOf(beat)), undefined, '§9: asked once');
    }
    assert.equal(
      new Set(third.map((beat) => firedOnPass.get(conditionals.indexOf(beat)))).size,
      1,
      '§9: twelve effects, one condition, one pass'
    );
  });
});

describe('the concern — docs/mission-shallow.md §5, and why it is one slot', () => {
  it('seats the frame inside its own gun of the escort it is posted with', () => {
    // The literal's first authoring decision, measured. Hostility here is
    // `Owner.slot` (`combat.ts`) and a prebuilt Sentinel Turret is spawned
    // armed (`world.ts`), so §2's four separately owned Consortium parties
    // would have the closure open fire on Rell's escort at tick zero. Every
    // hull of the escort is inside `frame-turret-east`'s 700 m.
    const east = (concern.structures ?? []).find((s) => s.tag === 'frame-turret-east')!;
    const escort = ['corridor-cruiser', 'corridor-corvette-one', 'corridor-corvette-two'].map(unit);
    for (const hull of escort) {
      const d = Math.hypot(hull.x - east.x, hull.y - east.y, hull.depthM - east.depthM);
      assert.ok(
        d < TURRET.attackRangeM!,
        `${hull.tag} stands ${d.toFixed(0)} m from the frame, inside its ${TURRET.attackRangeM} m gun`
      );
    }
    // So they are one party, and the format's own rules are still paid: one
    // slot, no role on it, and not the court's.
    const scripted = ATTENDING_SHALLOW.parties.filter((party) => party.slot !== PLAYER);
    assert.deepEqual(
      scripted.map((party) => party.slot).sort((a, b) => a - b),
      [2, 6],
      '§2: the concern, and the Shelf’s voices'
    );
    assert.equal(concern.units.length, 10, '§8: three Cruisers and seven Corvettes');
    assert.equal((concern.structures ?? []).length, 2, '§5: two turret mounts');
    for (const party of scripted) {
      assert.notEqual(party.slot, ATTENDING_SHALLOW.courtSlot, 'the court is not a party');
      for (const hull of party.units) assert.equal(hull.role, undefined);
    }
    assert.equal(ATTENDING_SHALLOW.courtSlot, 1, '§2: slot 1, reserved and empty');
  });

  it('never takes the escort below the closure’s southern edge', () => {
    // §5: "Rell discharges a closure at the closure's edge and does not hunt
    // anybody down a slope", which is the restraint Thin Water gave him and
    // the reason §8's withdrawal is survivable. Every authored leg, clocked
    // and conditional alike.
    const escortTags = new Set([
      'corridor-cruiser',
      'corridor-corvette-one',
      'corridor-corvette-two',
    ]);
    const legs = [
      ...ATTENDING_SHALLOW.beats.filter((beat) => beat.kind === 'move' && escortTags.has(beat.tag)),
      ...(ATTENDING_SHALLOW.conditionalBeats ?? []).filter(
        (beat) => beat.kind === 'move' && escortTags.has(beat.tag)
      ),
    ];
    assert.ok(legs.length > 0);
    for (const leg of legs) {
      if (leg.kind !== 'move') continue;
      assert.ok(leg.y < 1750, `the escort walks to y ${leg.y}, below the closure's southern edge`);
    }
  });

  it('stands the eastern leg off outside a Consortium Cruiser’s gun', () => {
    // The literal's second authoring decision, measured — and pinned, so a
    // later "correction" back to §9's x 2,800 fails here rather than in a
    // playthrough. `engagementRangeM` measures through the water column, so
    // the depth between a corridor at 400 m and a seat at 340 is in it.
    const legs = ATTENDING_SHALLOW.beats.filter(
      (beat) => beat.kind === 'move' && beat.tag === 'corridor-cruiser'
    );
    const east = legs.find((beat) => beat.kind === 'move' && beat.x > 2400)!;
    assert.equal(east.atTick, T(13), '§9: the escort walks east at 13:00');
    assert.equal(east.kind === 'move' ? east.x : NaN, 2750);
    const gunRangeTo = (x: number) =>
      Math.min(
        ...player.units
          .filter((u) => u.role === 'cohort')
          .map((u) => Math.hypot(u.x - x, u.y - 1500, u.depthM - 400))
      );
    assert.ok(
      gunRangeTo(2750) > CRUISER.attackRangeM,
      `§3: at x 2,750 the seat is ${gunRangeTo(2750).toFixed(0)} m off, outside a ${CRUISER.attackRangeM} m gun`
    );
    assert.ok(
      gunRangeTo(2800) < CRUISER.attackRangeM,
      "§9's x 2,800 is inside the gun, which is the finding this file reports"
    );
    // And both of §9's acoustic readings survive the fifty metres.
    const station: Point = { x: 2750, y: 1500 };
    assert.ok(
      ratio(silentSig(CHORISTER.sigIdle), CHORISTER_SEAT, station, CRUISER.hyd) >=
        TIER_THRESHOLD_MULTIPLIER.CONTACT,
      '§9: Contact to a silent hull still sitting in it'
    );
    assert.ok(
      ratio(CHORISTER.sigIdle, CHORISTER_SEAT, station, CRUISER.hyd) >=
        TIER_THRESHOLD_MULTIPLIER.TRACK,
      '§9: and Track to a loud one'
    );
  });
});

describe('the fight, priced and not asked — docs/mission-shallow.md §8', () => {
  it('reads §8’s table off the roster and off the Klaxon', () => {
    const dps = (damage: number, cooldown: number) => damage / cooldown;
    assert.equal(to1(dps(CRUISER.attackDamage, CRUISER.attackCooldownS)), 40);
    assert.equal(
      to1(
        dps(
          CRUISER.attackDamage * damageMultiplierFor(Faction.Bathyarch, CRUISER.sigCruise + 10),
          CRUISER.attackCooldownS
        )
      ),
      44.8,
      '§8: 45 in the Klaxon band'
    );
    assert.equal(to1(dps(CORVETTE.attackDamage, CORVETTE.attackCooldownS)), 27.8);
    assert.equal(to1(dps(TURRET.attackDamage!, TURRET.attackCooldownS!)), 22.2);
    // The column's eleven together, which is the other half of §8's table.
    const column =
      8 * dps(CHORISTER.attackDamage, CHORISTER.attackCooldownS) +
      2 * dps(SUBMERSIBLE.attackDamage, SUBMERSIBLE.attackCooldownS) +
      dps(CRUISER.attackDamage, CRUISER.attackCooldownS);
    assert.equal(Math.round(column), 206, '§8: the column’s eleven together');
    // And the sentence the pricing exists for: a Chorister at 170 dies to one
    // Corvette in 6.1 s instead of 7.2, because the shallows took the thirty.
    const bled = CHORISTER.maxHp * DIRECTORATE_SHALLOW.HULL_FLOOR;
    assert.equal(to1(bled / dps(CORVETTE.attackDamage, CORVETTE.attackCooldownS)), 6.1);
    assert.equal(to1(CHORISTER.maxHp / dps(CORVETTE.attackDamage, CORVETTE.attackCooldownS)), 7.2);
  });

  it('drives the pack at the depth §11 authors rather than at the species’ own', () => {
    // The trap `types.ts` names: a driven creature holds its species'
    // `workingDepthM` unless the commitment carries a depth, and a Draymaw's
    // is 900 — the slope's floor — against §11's authored 880.
    assert.equal(DRAYMAW.workingDepthM, 900);
    const pack = ATTENDING_SHALLOW.beats.filter((beat) => beat.kind === 'creature');
    for (const beat of pack) {
      if (beat.kind !== 'creature') continue;
      assert.equal(beat.species, FaunaSpecies.Draymaw);
      assert.equal(beat.spawnAt!.depthM, 880, '§11: the pack, spawned');
      assert.equal(beat.driveTo.depthM, 880, "and held there rather than at the species' 900");
      assert.equal(beat.untilTick, T(18, 30));
      assert.equal(beat.loud, true, '§9: the telegraph');
    }
    // §8: the order that gets a hull under the line fastest is the order that
    // calls the animals — a descending hull is heard at the dive's SIG floor.
    assert.ok(DRAYMAW.workingDepthM <= 900, "the slope's floor admits the pack");
  });
});

describe('the beats, as docs/mission-shallow.md §9 tables them', () => {
  it('seats sixteen hulls quiet at tick zero and says so once', () => {
    const silent = ATTENDING_SHALLOW.beats.filter((beat) => beat.kind === 'silent');
    assert.equal(silent.length, 16, '§9: the column’s eleven and the Holding’s five');
    for (const beat of silent) {
      assert.equal(beat.atTick, 0);
      assert.equal(beat.kind === 'silent' ? beat.active : false, true);
    }
    const quieted = new Set(silent.map((beat) => (beat.kind === 'silent' ? beat.tag : '')));
    for (const hull of player.units) assert.ok(quieted.has(hull.tag), `${hull.tag} wakes up loud`);
    for (const hull of concern.units.filter((u) => u.tag.startsWith('holding-'))) {
      assert.ok(quieted.has(hull.tag), `${hull.tag}: the Holding is a smudge all tide`);
    }
    for (const hull of concern.units.filter((u) => !u.tag.startsWith('holding-'))) {
      assert.ok(
        !quieted.has(hull.tag),
        `${hull.tag}: the corridor is audible, and that is the point`
      );
    }
  });

  it('runs §9’s spoken table in its order', () => {
    const said = ATTENDING_SHALLOW.beats
      .filter((beat) => beat.kind === 'say')
      .map((beat) => [beat.atTick / SIM.TICK_HZ, beat.kind === 'say' ? beat.speaker : '']);
    assert.deepEqual(said, [
      [0, 'Undermarshal Setha Korrin'],
      [20, 'The stalls'],
      // §8: the corridor's posted walk, which the rows then name by the hour.
      [40, 'The stalls'],
      [60, 'Mara Tessen, 4th Trench Cohort'],
      [180, 'The stalls'],
      [360, 'The stalls'],
      [390, "The watch at Kell's edge"],
      [600, 'The stalls'],
      [660, 'The stalls'],
      [1080, 'The stalls'],
      [1140, 'Undermarshal Setha Korrin'],
    ]);
    // §12: Korrin closes on one sentence she should not say aloud, for the
    // fourth consecutive Directorate mission, and nobody responds to it.
    const last = ATTENDING_SHALLOW.beats.filter((beat) => beat.kind === 'say').pop()!;
    assert.match(
      last.kind === 'say' ? last.text : '',
      /It was written by people who had never lost the fifteen/
    );
  });

  it('opens on §12’s first paragraph, which is the briefing’s own first paragraph', () => {
    // §9's 00:00 row names the speaker and the section — "Korrin assigns, from
    // Sufficiency (§12)" — and does not quote a line, so the beat carries
    // §12's opening paragraph and the public header carries all five. Intake's
    // idiom, and the assertion is that the two do not drift: a briefing edited
    // in shared and a beat left behind would have Korrin open a mission with a
    // sentence the entry screen no longer says.
    const opening = ATTENDING_SHALLOW.beats.find(
      (beat) => beat.atTick === 0 && beat.kind === 'say'
    );
    assert.ok(opening?.kind === 'say');
    assert.equal(opening.speaker, 'Undermarshal Setha Korrin', '§12: she assigns and is not there');
    const briefing = ATTENDING_SHALLOW.briefing;
    assert.ok(briefing !== null && briefing !== undefined, '§12: the briefing is not withheld');
    assert.equal(briefing.length, 5, '§12: five paragraphs');
    assert.equal(opening.text, briefing[0], '§12: the in-water line is the briefing’s own');
    assert.match(briefing[1]!, /^The shallows take a fifth of the way a hull moves/, '§4, §12');
    assert.match(
      briefing[3]!,
      /Five of ten is sufficiency\. The Undermarshalcy does not round up\.$/
    );
    assert.match(
      briefing[4]!,
      /^The column is asked to be under the line at the tide's turn\./,
      '§12: and it is not asked to be anywhere else'
    );
    // §2, §12: no formula at the opening, for the second time in the campaign —
    // the Cantorate does not attend a shoulder, so Ossary is never in the water.
    for (const beat of ATTENDING_SHALLOW.beats) {
      if (beat.kind !== 'say') continue;
      assert.ok(!beat.speaker.includes('Ossary'), '§2: the Cantorate does not attend a shoulder');
    }
  });

  it('walks the corridor and the closure on §9’s clock', () => {
    const legs = (tag: string) =>
      ATTENDING_SHALLOW.beats
        .filter((beat) => beat.kind === 'move' && beat.tag === tag)
        .map((beat) => [beat.atTick / SIM.TICK_HZ, beat.kind === 'move' ? beat.x : NaN]);
    assert.deepEqual(legs('corridor-cruiser'), [
      [300, 1200],
      [540, 2400],
      [780, 2750],
      [960, 2400],
    ]);
    assert.deepEqual(legs('element-one'), [
      [840, 2500],
      [990, 4500],
    ]);
    assert.deepEqual(legs('element-two'), [
      [840, 2500],
      [990, 4500],
    ]);
    // The corvettes keep the station they were seated in relative to the
    // Cruiser, so the formation the player heard at 00:00 is the one that
    // arrives (§5).
    const cruiserSeat = unit('corridor-cruiser');
    for (const tag of ['corridor-corvette-one', 'corridor-corvette-two']) {
      const seat = unit(tag);
      const offset = seat.x - cruiserSeat.x;
      for (const [tick, x] of legs(tag)) {
        const at = legs('corridor-cruiser').find(([t]) => t === tick)!;
        assert.equal(x, at[1]! + offset, `${tag}: broke station at ${tick}s`);
      }
    }
  });
});

describe('the tide, run out — docs/mission-shallow.md §3, §8', () => {
  it('leaves a column that never moves whole, and reads the count as Nobody’s', () => {
    // §3: "while the column holds still the corridor does not have it at all",
    // and §8: the fight "is not compulsory. It is a consequence." Both are
    // claims about nineteen minutes of simulation rather than about the table,
    // so they are run. Nothing is ordered: the eleven sit where they were
    // seated, silent from the sixteen beats at tick zero, and the corridor
    // walks its whole authored round beside them — including §9's 16:30 leg,
    // which crosses the seat the column started in.
    const match = new Match(missionMapById(ATTENDING_SHALLOW.mapId)!, {
      mission: ATTENDING_SHALLOW,
      fauna: false,
      seed: 4,
    });
    let last: EchoSnapshot | undefined;
    let first: EchoSnapshot | undefined;
    let loudest = 0;
    let worstAfterTheSeam = ResolutionTier.Silent;
    let bearingTicks = 0;
    const lines: string[] = [];
    for (let tick = 0; tick <= T(19, 30); tick++) {
      const snapshots = match.update(STEP_MS);
      const own = snapshots?.get(PLAYER);
      if (own !== undefined) {
        if (first === undefined) first = own;
        else {
          last = own;
          loudest = Math.max(loudest, own.peakSig);
          worstAfterTheSeam = Math.max(worstAfterTheSeam, own.exposure.tier);
        }
        if (own.exposure.tier >= ResolutionTier.Bearing) bearingTicks += ECHO_TICK_INTERVAL;
      }
      for (const line of match.takeMissionLines()) lines.push(line.speaker);
      if (match.missionOver !== null) break;
    }
    const over = match.missionOver;
    assert.ok(over !== null && last !== undefined && first !== undefined, 'the tide never turned');
    assert.equal(match.world.tick, T(19), '§9: the tide turns at 19:00');

    // The format's own seam, stated rather than papered over: a beat authored
    // at tick zero fires on the first *mission* pass, which is one Echo
    // interval in, so the column stands at its idle figures for a fifth of a
    // second before the sixteen `silent` beats land — and at idle the seat is
    // Track to the escort's Cruiser (§3's 7.17). One interval, against the
    // first asking's twenty seconds.
    assert.equal(first!.tick, ECHO_TICK_INTERVAL);
    assert.equal(first!.peakSig, CRUISER.sigIdle, '§3: the loudest thing the column owns');
    assert.equal(first!.exposure.tier, ResolutionTier.Track);
    assert.ok(ECHO_TICK_INTERVAL * 50 <= 20 * SIM.TICK_HZ, 'under a fiftieth of the first asking');

    // And from the pass after it, for the whole of the rest of the tide, the
    // column is the Cruiser hull's own silent figure and nothing louder.
    assert.equal(to2(loudest), to2(silentSig(CRUISER.sigIdle)), `the column peaked at ${loudest}`);
    // §9's 16:30 leg is the only thing all tide that reads the seat above
    // Contact, and it is the closure passing over it: about eleven seconds of
    // Bearing, six hundred and forty-eight ticks against the first asking's
    // twelve hundred, so Rell never opens his book on a column that sat still.
    assert.equal(worstAfterTheSeam, ResolutionTier.Bearing, '§9: the closure, going over');
    assert.ok(
      bearingTicks < 20 * SIM.TICK_HZ,
      `§9: ${(bearingTicks / SIM.TICK_HZ).toFixed(1)}s at Bearing, against the first asking's twenty`
    );
    assert.ok(!lines.includes('Corridor Warden Anse Rell'), '§8: the askings are a consequence');

    // Whole. Every hull that went up is at the floor and no lower: nothing on
    // this map fired at a column that did nothing, which is what §8 prices and
    // what the escort's eastern leg is stood off to keep true.
    assert.equal(last!.units.length, 11, '§3: the corridor does not have it at all');
    for (const hull of last!.units) {
      assert.equal(
        Math.round(hull.hp),
        Math.round(hull.maxHp * DIRECTORATE_SHALLOW.HULL_FLOOR),
        '§4: fifteen in a hundred, and not a point more'
      );
    }

    // §8's third reading: none of the three, and the register says so without
    // calling it a failure of the column.
    assert.equal(over!.outcome, MissionOutcome.Lost);
    assert.match(over!.epilogue, /^The Shelf was not entered and the column did not come down\./);
    assert.match(over!.epilogue, /The column was heard and not held/, '§8: the-record, unmet');
    assert.ok(over!.epilogue.includes('Fewer than eight. Gaps are entered as gaps.'));
    // The transcript's ten gap lines, in authored order, beneath the reading.
    for (const row of attendable) {
      assert.ok(over!.epilogue.includes(row.reading!.gap), `${row.tag}: no gap entered`);
    }
    assert.deepEqual(
      over!.objectives.filter((o) => o.status === ObjectiveStatus.Met).map((o) => o.id),
      [],
      '§8: nothing was entered and nothing came down'
    );
  });
});

/**
 * The rows, obeyed as they read — docs/mission-shallow.md §8 and §12 (#2626).
 *
 * The first playthrough did what the briefing suggests, sent everybody north, and lost eleven hulls
 * in sixty-five seconds. So each line is played by the click a player gives: on the ground, inside
 * the ring that the line names.
 */
describe('the rows, obeyed as they read — docs/mission-shallow.md §8, §12 (#2626)', () => {
  const ring = (id: string) => ATTENDING_SHALLOW.markers.find((marker) => marker.id === id)!;
  /** A place in a ring: `turn` radians round it, `out` of its radius from the middle. */
  const inRing = (id: string, turn = 0, out = 0): Point => {
    const { x, y, radiusM } = ring(id);
    return { x: x + Math.cos(turn) * out * radiusM, y: y + Math.sin(turn) * out * radiusM };
  };

  function day(seed = 4) {
    const match = new Match(missionMapById(ATTENDING_SHALLOW.mapId)!, {
      mission: ATTENDING_SHALLOW,
      fauna: false,
      seed,
    });
    let own: EchoSnapshot | undefined;
    const lines: { speaker: string; text: string; tick: number }[] = [];
    const until = (tick: number, done?: () => boolean): void => {
      while (match.world.tick < tick && match.missionOver === null && done?.() !== true) {
        own = match.update(STEP_MS)?.get(PLAYER) ?? own;
        for (const { speaker, text } of match.takeMissionLines())
          lines.push({ speaker, text, tick: match.world.tick });
      }
    };
    until(ECHO_TICK_INTERVAL * 5);
    const of = (...kinds: UnitKind[]) =>
      own!.units.filter(({ kind }) => kinds.length === 0 || kinds.includes(kind));
    const send = (hulls: readonly { id: number }[], ...way: Point[]): void => {
      for (const [leg, { x, y }] of way.entries()) {
        const depthM = Math.min(terrain.floorAt(x, y), 3000);
        match.orderMoves(
          PLAYER,
          hulls.map(({ id }) => id),
          x,
          y,
          leg > 0,
          depthM
        );
      }
    };
    const hush = (hulls: readonly { id: number }[], silent = true): void => {
      for (const { id } of hulls) match.setSilentRunning(PLAYER, id, silent);
    };
    /** Until these lie still at one depth, which is when a dive is over. */
    const settle = (limit: number, ...kinds: UnitKind[]): void => {
      let was = '';
      while (match.world.tick < limit && match.missionOver === null) {
        until(match.world.tick + SIM.TICK_HZ);
        const now = of(...kinds)
          .map(({ x, y, depth }) => [x, y, depth].map(Math.round).join())
          .join(' ');
        if (now === was) return;
        was = now;
      }
    };
    return {
      match,
      until,
      of,
      send,
      hush,
      settle,
      lines,
      snapshot: () => own!,
      subs: () => of(UnitKind.AbyssalSubmersible),
      row: (id: string) => match.missionView!.objectives.find((o) => o.id === id)!,
      rings: () => match.missionView!.markers.map(({ id }) => id),
    };
  }
  type Day = ReturnType<typeof day>;

  const gloss = (d: Day, id: string): string => d.row(id).gloss!;
  const UP_TO_THE_ROCK = /go silent and send the Submersibles on the western slope up to the rock/;
  const asked = (d: Day): boolean => d.lines.some(({ text }) => /the order is enforced/.test(text));
  const still = (d: Day): void => d.settle(d.match.world.tick + T(3), UnitKind.AbyssalSubmersible);
  /** One Submersible to each end of the strip, by a click in each ring. */
  const split = (d: Day, turn: number, out: number): void => {
    assert.match(
      gloss(d, 'the-transcript'),
      /^Send one Submersible, silent, to the strip's west end/
    );
    const [one, other] = d.subs();
    d.send([one!], inRing('west-end', turn, out));
    d.send([other!], inRing('east-end', turn + 1, out));
    still(d);
  };
  /** From the seat to the rock by the rows: round by the west, silent once the dive is over, and up. */
  const toTheRock = (d: Day, turn: number, out: number, silent = true): void => {
    assert.match(gloss(d, 'the-transcript'), /^Send only the 2 Submersibles to the western slope/);
    d.send(d.subs(), inRing('west-slope', turn, out));
    still(d);
    assert.match(gloss(d, 'the-transcript'), UP_TO_THE_ROCK);
    if (silent) d.hush(d.subs());
    d.send(d.subs(), inRing('rock', turn + 2, out));
    still(d);
  };
  /** And home again: down by the western slope, and on along it into the ring. */
  const home = (d: Day, turn: number, out: number): void => {
    assert.match(
      gloss(d, 'the-ears'),
      /^Bring any Submersible in the strip (to the western slope now|home by the western slope)/
    );
    d.send(d.subs(), inRing('west-slope', turn, out));
    still(d);
    assert.match(
      gloss(d, 'the-ears'),
      /^Take any Submersible on the western slope, or short of the Kell Slope, on to/
    );
    d.hush(d.subs());
    d.send(d.subs(), inRing('slope', turn, out));
    still(d);
  };
  const heard = (d: Day, id = 'the-transcript'): boolean =>
    d.row(id).status === ObjectiveStatus.Met;
  const whole = (d: Day): boolean =>
    d.of().length === 11 &&
    d.of().every(({ hp, maxHp }) => Math.round(hp) === Math.round(maxHp * 0.85));

  /**
   * The rows as the panel has them in a state: the view is a function of the mission, its state and
   * the player's own hulls, so a state can be read that no day has been played to.
   */
  function reader() {
    const d = day();
    const own = d.snapshot();
    const [west, east] = d.subs();
    const cruiser = d.of(UnitKind.Cruiser)[0]!;
    const cohort = d.of(UnitKind.Chorister);
    return (now: {
      tick: number;
      heard: number;
      asked?: number | undefined;
      /** The Submersibles that are left, and where; the Cruiser; and one of the Choristers. */
      at: readonly Point[];
      cruiser?: Point;
      chorister?: Point;
      /** Where the other seven lie, if not where they began. */
      others?: Point;
    }) => {
      const { tick, heard, asked, at } = now;
      const subs = [west!, east!].slice(0, at.length).map((sub, i) => ({ ...sub, ...at[i]! }));
      const exposed = new Array<number>(ResolutionTier.Track + 1).fill(0);
      if (asked !== undefined) exposed[ResolutionTier.Classification] = 90 * SIM.TICK_HZ;
      const state = {
        statuses: new Map(ATTENDING_SHALLOW.objectives.map(({ id, initial }) => [id, initial])),
        startedAt: new Map(),
        roleIds: new Map([
          ['ears', new Set([west!.id, east!.id, cruiser.id])],
          ['cohort', new Set(cohort.map(({ id }) => id))],
        ]),
        loadedIds: new Set(),
        loadedByLift: new Map(),
        attended: heard,
        firedGroups: new Map(asked === undefined ? [] : [['third', asked]]),
        sounded: new Set<string>(),
        exposedByTier: exposed,
        hullsByTier: exposed,
        paired: new Set(),
        held: [],
        sunk: new Set(at.length === 0 ? ['submersible-west', 'submersible-east'] : []),
        debtS: 0,
      } as unknown as MissionState;
      const units = [
        ...subs,
        { ...cruiser, ...now.cruiser },
        ...cohort.map((hull, i) => ({ ...hull, ...(i === 0 ? now.chorister : now.others) })),
      ];
      const views = objectiveViews(ATTENDING_SHALLOW, state, { ...own, tick, units } as never);
      return new Map(views.map((view) => [view.id, view]));
    };
  }

  it('reads by place, hour, what is heard and when it was asked, over the whole table', () => {
    // §8, §12, one cell at a time and every one of them.
    //
    // Every line whole, with its rings, the way first. A row's own place is where no reading moves it.
    type Said = readonly [words: string, via: string | undefined, at: string | undefined];
    const upTo = (then: string): string =>
      `Once they have stopped diving, go silent and send the Submersibles on the western slope up to the rock, ${then}.`;
    const split = (then: string): string =>
      `Send one Submersible, silent, to the strip's west end and one to its east end: together they hear 5, ${then}.`;
    const hold = (then: string): string =>
      `Hold one Submersible silent in the west end and one in the east end until 5 are heard: ${then}.`;
    const alone = (then: string): string =>
      `One Submersible alone hears 5: hold it silent in the west end or the east end until 4 are heard, then in the other for the 5th, ${then}.`;
    const onTheRock = (until: string): string =>
      `Until ${until} keep any Submersible on the rock in its ring, silent: corridor guns come over the strip's west end and its east end.`;
    const overTheRows = (until: string): string =>
      `Until ${until} keep any Submersible near the rows in the ring over them, silent: corridor guns come between there and the strip.`;
    const OUT: Said = [
      "Guns come: take any Submersible in or just south of the strip to the rock, any in the closure or near the rows to the rows' ring, not silent.",
      'rows',
      'rock',
    ];
    const OFF: Said = [
      'Guns come: take any Submersible on the rock, east of its ring, down to the western slope, not silent, and go silent there.',
      undefined,
      'west-slope',
    ];
    const ON_THE_SHOULDER: Said = [
      "Take any Submersible on the shoulder, south of the corridor, to the eastern shoulder's ring, silent: no gun reaches it there.",
      undefined,
      'east-shoulder',
    ];
    const BY_THE_EAST: Said = [
      "Bring any Submersible in the corridor's east, or north of it, home by the north-east and the eastern shoulder, silent, clear of every gun.",
      'north-east',
      'east-shoulder',
    ];
    const TRANSCRIPT: Record<string, Said> = {
      '-': [
        "Hear 5 of the 10 plateau sounds from the strip's west end and east end; each counts once your contact log shows it with a bearing.",
        undefined,
        'west-end',
      ],
      S: [
        "Send only the 2 Submersibles to the western slope, silent after the dive, on the way to the strip's west end: corridor guns reach 900 m.",
        'west-slope',
        'west-end',
      ],
      b: [
        'Send the Submersible that is still short of the western slope to it, silent after the dive: corridor guns cover every shorter way to the strip.',
        undefined,
        'west-slope',
      ],
      U: [upTo("on the way to the strip's west end"), 'rock', 'west-end'],
      W: [upTo('and keep them there until T+09:15'), undefined, 'rock'],
      w: [upTo('and keep them there until T+13:15'), undefined, 'rock'],
      P: [split('and are out by T+05:00'), 'east-end', 'west-end'],
      p: [split('before T+16:00'), 'east-end', 'west-end'],
      H: [hold('corridor guns come to both at T+05:00'), 'east-end', 'west-end'],
      h: [hold('the sounds stop at T+16:00'), 'east-end', 'west-end'],
      I: [alone('and be out by T+05:00'), 'east-end', 'west-end'],
      i: [alone('before T+16:00'), 'east-end', 'west-end'],
      G: [onTheRock('T+09:15'), undefined, 'rock'],
      g: [onTheRock('T+13:15'), undefined, 'rock'],
      R: [
        'Until T+16:00 keep any Submersible on the rock in its ring, silent: corridor guns come over the strip, and no more is heard from it.',
        undefined,
        'rock',
      ],
      O: OUT,
      Q: OFF,
      D: ON_THE_SHOULDER,
      N: [
        'Take any Submersible in the closure or near the rows north of it to the ring over the rows, silent, and hold it there: it hears 5, out of every corridor gun.',
        undefined,
        'rows',
      ],
      F: [
        'Take any Submersible far to the east, north of the corridor, west to the ring over the rows, silent, and hold it there: it hears 5, out of every gun.',
        undefined,
        'rows',
      ],
      E: BY_THE_EAST,
      C: [
        'Corridor guns come over the strip until the sounds stop at T+16:00: no more is heard, so keep the Submersibles silent where they are.',
        undefined,
        undefined,
      ],
      L: [
        'The sounds stop at T+16:00: a Submersible not on its way to the strip by now hears no more of them, and any on its way goes on.',
        undefined,
        undefined,
      ],
      X: [
        "No Submersible is left to hear the rest: keep the Choristers and the Cruiser silent where they began, out of the corridor's guns.",
        undefined,
        undefined,
      ],
    };
    const EARS: Record<string, Said> = {
      '-': [
        'Have 2 of your 3 listeners, Submersibles and Cruiser, on the Kell Slope at T+19:00, and leave the Cruiser silent where it began until T+16:00.',
        undefined,
        'slope',
      ],
      e: [
        'Bring any Submersible in the strip to the western slope now, and go silent there: corridor guns come by T+05:00 and leave at T+09:00.',
        undefined,
        'west-slope',
      ],
      w: [
        'Bring any Submersible in the strip home by the western slope, and go silent there: straight east to the Kell Slope is under corridor guns.',
        'west-slope',
        'slope',
      ],
      c: [
        "Bring any Submersible over the rows, or south of them, to the strip's east end, silent: straight to the Kell Slope is under corridor guns.",
        'east-end',
        'slope',
      ],
      d: [
        'Bring any Submersible over the rows, or south of them, to the rock, silent: straight on to the Kell Slope it is under corridor guns.',
        'rock',
        'slope',
      ],
      f: [
        'Take any Submersible in the closure or near the rows to the ring over them first, silent: other ways to the Kell Slope are under corridor guns.',
        'rows',
        'slope',
      ],
      a: [
        "Take any Submersible on the western slope, or short of the Kell Slope, on to the Kell Slope's ring, silent, and keep it there until T+19:00.",
        undefined,
        'slope',
      ],
      z: [
        'Send 2 of your 3 listeners, the Submersibles and the Cruiser, to the Kell Slope now: they have to be on it at T+19:00.',
        undefined,
        'slope',
      ],
      x: [
        "It is too late to go by the western slope: send any Submersible in the strip straight to the Kell Slope's ring now, under corridor guns.",
        undefined,
        'slope',
      ],
      k: [
        "Send any Submersible on the rock down to the Kell Slope's ring now, and go silent there: it has to be on the slope at T+19:00.",
        undefined,
        'slope',
      ],
      l: [
        'Leave any Submersible near the rows there, silent, out of corridor guns, and send the others to the Kell Slope now.',
        undefined,
        'slope',
      ],
      1: [overTheRows('T+09:15'), undefined, 'rows'],
      2: [overTheRows('T+13:15'), undefined, 'rows'],
      3: [overTheRows('T+16:15'), undefined, 'rows'],
      O: OUT,
      Q: OFF,
      E: BY_THE_EAST,
      D: ON_THE_SHOULDER,
    };
    const WHOLE: Record<string, Said> = {
      '-': ["Hear 8 of the 10, the Holdfast's among them.", undefined, undefined],
      r: [
        "For the Holdfast's, hold a Submersible on the rock, silent, to T+09:15.",
        'rock',
        undefined,
      ],
      2: ["For the Holdfast's, send a Submersible up to the rock first.", 'rock', undefined],
      3: ["For the Holdfast's, send a Submersible to the east end first.", 'east-end', undefined],
      4: [
        "For the Holdfast's, hold a Submersible, silent, in the closure's ring.",
        'closure',
        undefined,
      ],
      5: ["For the Holdfast's, hold a Submersible, silent, over the rows.", 'rows', undefined],
    };

    // Each place is §11's rectangle, or what is left of it beside another, and is read at every one of
    // its corners. By one point to a place, seven rectangles moved a hundred metres went unnoticed.
    type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
    const AT: Record<string, Rect[]> = {
      seat: [
        [2001, 1751, 2699, 2499],
        [2701, 2301, 4999, 2499],
        [3301, 2201, 4999, 2299],
        [1901, 2501, 4999, 2999],
      ],
      slope: [[301, 2501, 1899, 2999]],
      rock: [[301, 2251, 699, 2499]],
      'short of it': [[301, 2001, 1049, 2249]],
      'east of it': [
        [1051, 2001, 1699, 2249],
        [701, 2251, 1699, 2499],
      ],
      strip: [[1, 1751, 1899, 1999]],
      closure: [
        [1, 701, 799, 1749],
        [1201, 701, 1699, 1749],
      ],
      lane: [[801, 701, 1199, 1749]],
      rows: [
        [1, 1, 799, 549],
        [1201, 1, 1699, 549],
      ],
      'the ring over them': [[801, 1, 1199, 549]],
      'west of the lane': [[1, 701, 799, 1749]],
      'east of the lane': [[1201, 701, 1699, 1749]],
      'the western rows': [[1, 1, 799, 549]],
      'the eastern rows': [[1201, 1, 1699, 549]],
      'by the frame': [
        [1701, 1, 2599, 699],
        [1701, 701, 2349, 1749],
      ],
      'far east': [[2601, 1, 4999, 699]],
      'corridor east': [[2351, 701, 4999, 1749]],
      shoulder: [
        [2701, 1751, 4999, 2199],
        [2701, 2201, 3299, 2299],
      ],
    };
    const corners = (place: string): Point[] =>
      AT[place]!.flatMap(([x0, y0, x1, y1]) => [
        { x: x0, y: y0 },
        { x: x1, y: y0 },
        { x: x0, y: y1 },
        { x: x1, y: y1 },
      ]);
    // Every hour a reading turns at, and each span between two of them is read at both its ends.
    const TURNS = [T(0, 1), T(3, 30), T(4), T(9), T(9, 15), T(10, 15), T(11, 30), T(12, 10)];
    TURNS.push(T(13), T(13, 15), T(14, 15), T(15, 25), T(16), T(16, 15), T(17, 25), T(19));
    // A column to a span: from 0, 3:30, 4, 9, 9:15, 10:15, 11:30, 12:10 | 13, 13:15, 14:15, 15:25 |
    // 16, 16:15 and 17:25. The transcript is closed by 16:00. A dot is before the asking, or after
    // the row is over. Two places are one Submersible each, in whichever of the two it is.
    type Table = { heard: number; asked?: number; cells: Record<string, string> };
    const ROWS: Record<string, { said: Record<string, Said>; tables: Table[] }> = {
      'the-transcript': {
        said: TRANSCRIPT,
        tables: [
          {
            heard: 0,
            cells: {
              'seat, seat': 'SSSSSSSSLLLL',
              'slope, slope': 'UUWWUUUUUULL',
              'rock, rock': 'PPGGpppppppL',
              'short of it, short of it': 'PPOOpppppppL',
              'east of it, east of it': 'PPQQpppppppL',
              'east of it, strip': 'PPOOppppppph',
              'strip, strip': 'HHOOhhhhhhhh',
              'closure, closure': 'NNOO----NNNN',
              'lane, lane': 'NNOO----NNNN',
              'rows, rows': 'NNNNNNNNNNNN',
              'the ring over them, the ring over them': 'NNNNNNNNNNNN',
              'by the frame, by the frame': 'NNNNNNNNNNNN',
              'far east, far east': 'FFFFFFFFFFEE',
              'corridor east, corridor east': 'EEEEEEEEEEEE',
              'shoulder, shoulder': 'DDDDDDDDDDDD',
              'slope, seat': 'bbbbbbbbUULL',
              'rock, seat': 'bbbbbbbbiiiL',
              'strip, seat': 'bbOObbbbiiii',
              'closure, seat': 'NNOObbbbNNNN',
              'rows, seat': 'NNNNbbbbNNNN',
              'rock, slope': 'UUWWUUUUUUiL',
              'strip, slope': 'UUOOUUUUUUii',
              'strip, rock': 'PPOOppppppph',
              'closure, rock': 'NNOO----NNNN',
              'closure, strip': 'NNOO----NNNN',
              'rows, strip': 'NNOONNNNNNNN',
              'closure, rows': 'NNOO----NNNN',
              'far east, seat': 'FFFFFFFFFFEE',
              'far east, rock': 'FFFFFFFFiiiE',
              'far east, strip': 'FFOOFFFFiiii',
              'corridor east, seat': 'EEEEEEEEEEEE',
              'corridor east, slope': 'EEEEEEEEUUEE',
              'corridor east, rock': 'EEEEEEEEiiiE',
              'corridor east, rows': 'EEEEEEEENNNN',
              'shoulder, seat': 'DDDDDDDDDDDD',
              'shoulder, slope': 'DDDDDDDDUUDD',
              'shoulder, rock': 'DDDDDDDDiiiD',
              'shoulder, strip': 'DDOODDDDiiii',
              'shoulder, corridor east': 'EEEEEEEEEEEE',
              'shoulder, far east': 'FFFFFFFFFFEE',
              seat: 'bbbbbbbbLLLL',
              slope: 'UUWWUUUUUULL',
              rock: 'IIGGiiiiiiiL',
              strip: 'IIOOiiiiiiii',
              closure: 'NNOO----NNNN',
              rows: 'NNNNNNNNNNNN',
              'far east': 'FFFFFFFFFFEE',
              '': 'XXXXXXXXXXXX',
            },
          },
          {
            heard: 4,
            asked: T(0, 1),
            cells: {
              'seat, seat': 'SSSSSSSSLLLL',
              'slope, slope': 'WWWWUUUUUULL',
              'rock, rock': 'GGGGpppppppL',
              'short of it, short of it': 'OOOOpppppppL',
              'east of it, east of it': 'QQQQpppppppL',
              'strip, strip': 'OOOOhhhhhhhh',
              'closure, closure': 'OOOO----NNNN',
              'rows, rows': 'NNNNNNNNNNNN',
              'by the frame, by the frame': 'OOOONNNNNNNN',
              'far east, far east': 'EEEEEEEEEEEE',
              'corridor east, corridor east': 'EEEEEEEEEEEE',
              'shoulder, shoulder': 'DDDDDDDDDDDD',
              'slope, seat': 'bbbbbbbbUULL',
              'rock, seat': 'bbbbbbbbiiiL',
              'strip, seat': 'OOOObbbbiiii',
              'rows, rock': 'NNNNNNNNNNNN',
              'far east, by the frame': 'OOOOEEEENNNN',
              'far east, rock': 'EEEEEEEEiiiE',
            },
          },
          {
            heard: 4,
            asked: T(9) - 1,
            cells: {
              'strip, strip': '...Ohhhhhhhh',
              'rock, rock': '...GpppppppL',
              'by the frame, by the frame': '...ONNNNNNNN',
            },
          },
          {
            heard: 4,
            asked: T(9),
            cells: {
              'seat, seat': '...SSSSSLLLL',
              'slope, slope': '...WwwwwwULL',
              'rock, rock': '...GgggggppL',
              'short of it, short of it': '...OOOOOOppL',
              'east of it, east of it': '...QQQQQQppL',
              'shoulder, shoulder': '...DDDDDDDDD',
              'strip, strip': '...OOOOOOhhh',
              'closure, closure': '...OOOOOONNN',
              'rows, rows': '...NNNNNNNNN',
              'by the frame, by the frame': '...OOOOOONNN',
              'far east, far east': '...EEEEEEEEE',
              'slope, seat': '...bbbbbwULL',
              'rock, seat': '...bbbbbgiiL',
              'strip, seat': '...OOOOOOiii',
              'closure, rock': '...OOOOOONNN',
              'far east, rock': '...EEEEEgiiE',
            },
          },
          {
            heard: 4,
            asked: T(13) - 1,
            cells: { 'strip, strip': '........Ohhh', 'slope, slope': '........wULL' },
          },
          {
            heard: 4,
            asked: T(13),
            cells: {
              'seat, seat': '........CCCC',
              'slope, slope': '........CCCC',
              'rock, rock': '........RRRR',
              'short of it, rock': '........OOOO',
              'east of it, rock': '........QQQQ',
              'shoulder, seat': '........DDDD',
              'rock, seat': '........RRRR',
              'rock, slope': '........RRRR',
              'strip, strip': '........OOOO',
              'strip, rock': '........OOOO',
              'closure, seat': '........OOOO',
              'rows, rock': '........NNNN',
              'by the frame, rows': '........OOOO',
              'far east, seat': '........EEEE',
              'far east, rock': '........RRRR',
            },
          },
        ],
      },
      'the-ears': {
        said: EARS,
        tables: [
          {
            heard: 0,
            cells: {
              'seat, seat': '------------zzz',
              'slope, slope': '------------aaa',
              'rock, rock': '------------kkk',
              'strip, strip': '------------wwx',
              'west of the lane, west of the lane': '------------ddd',
              'east of the lane, east of the lane': '------------fff',
              'lane, lane': '------------ddd',
              'the western rows, the western rows': '------------ddd',
              'the eastern rows, the eastern rows': '------------fff',
              'the ring over them, the ring over them': '------------ddd',
              'by the frame, by the frame': '------------fff',
              'far east, far east': '------------EEE',
              'corridor east, seat': '------------EEE',
            },
          },
          {
            heard: 5,
            cells: {
              'seat, seat': 'aaaaaaaaaaaazzz',
              'slope, slope': 'aaaaaaaaaaaaaaa',
              'rock, rock': '------------kkk',
              'rock, seat': 'aaaaaaaaaaaakkk',
              'short of it, short of it': '--OO--------kkk',
              'east of it, east of it': '--QQ--------kkk',
              'strip, strip': 'eeOOwwwwwwwwwwx',
              'west of the lane, west of the lane': 'ffOO----ffddddd',
              'east of the lane, east of the lane': 'ffOO----fffffff',
              'lane, lane': 'ccOO----ccddddd',
              'the western rows, the western rows': 'f111----ffddddd',
              'the eastern rows, the eastern rows': 'f111----fffffff',
              'the ring over them, the ring over them': 'c111----ccddddd',
              'by the frame, by the frame': 'f111----fffffff',
              'far east, far east': 'EEEEEEEEEEEEEEE',
              'corridor east, corridor east': 'EEEEEEEEEEEEEEE',
              'shoulder, shoulder': 'DDDDDDDDDDDDDDD',
              'lane, west of the lane': 'ffOO----ffddddd',
              'lane, east of the lane': 'ffOO----fffffff',
              'lane, the western rows': 'f1OO----ffddddd',
              'lane, the eastern rows': 'f1OO----fffffff',
              'lane, by the frame': 'f1OO----fffffff',
              'the ring over them, by the frame': 'f111----fffffff',
              'west of the lane, strip': 'ffOO----ffddddd',
              'east of the lane, strip': 'ffOO----fffffff',
              'the western rows, strip': 'f1OO----ffddddd',
              'the eastern rows, strip': 'f1OO----fffffff',
              'strip, slope': 'eeOOwwwwwwwwwwx',
              'slope, seat': 'aaaaaaaaaaaaaaa',
              'far east, strip': 'EEOOEEEEEwwwwwx',
              'far east, rock': 'EEEEEEEEEEEEkkk',
              'far east, lane': 'EEOOEEEEccddddd',
              strip: 'eeOOwwwwwwwwwwx',
            },
          },
          {
            heard: 8,
            cells: {
              'west of the lane, west of the lane': 'ffOOffffffddddd',
              'east of the lane, east of the lane': 'ffOOfffffffffff',
              'lane, slope': 'ccOOccccccddddd',
              'the ring over them, slope': 'c111ccccccddddd',
              'strip, strip': 'eeOOwwwwwwwwwwx',
            },
          },
          {
            heard: 5,
            asked: T(0, 1),
            cells: {
              'strip, strip': 'OOOOwwwwwwwwwwx',
              'short of it, short of it': 'OOOO--------kkk',
              'east of it, east of it': 'QQQQ--------kkk',
              'west of the lane, west of the lane': 'OOOO----ffddddd',
              'east of the lane, east of the lane': 'OOOO----fffffff',
              'the western rows, the western rows': '1111----ffddddd',
              'the eastern rows, the eastern rows': '1111----fffffff',
              'by the frame, by the frame': 'OOOO----fffffff',
              'far east, the western rows': 'EEEEEEEEffddddd',
              'far east, the eastern rows': 'EEEEEEEEfffffff',
              'slope, slope': 'aaaaaaaaaaaaaaa',
            },
          },
          {
            heard: 5,
            asked: T(9),
            cells: {
              'strip, strip': '...OOOOOOwwwwwx',
              'west of the lane, west of the lane': '...OOOOOOfddddd',
              'east of the lane, east of the lane': '...OOOOOOffffff',
              'the western rows, the western rows': '...1----2fddddd',
              'the eastern rows, the eastern rows': '...1----2ffffff',
              'by the frame, by the frame': '...OOOOOOffffff',
              'far east, far east': '...EEEEEEEEEEEE',
              'slope, slope': '...aaaaaaaaaaaa',
              'rock, rock': '...---------kkk',
              'short of it, short of it': '...OOOOOO---kkk',
              'short of it, slope': '...OOOOOOaaakkk',
              'east of it, slope': '...QQQQQQaaakkk',
            },
          },
          {
            heard: 8,
            asked: T(9),
            cells: { 'the ring over them, seat': '...122222cddddd' },
          },
          {
            heard: 5,
            asked: T(13),
            cells: {
              'strip, strip': '........OOOOOwx',
              'west of the lane, west of the lane': '........OOOOOdd',
              'east of the lane, east of the lane': '........OOOOOff',
              'the western rows, the western rows': '........33333dd',
              'the eastern rows, the eastern rows': '........33333ff',
              'by the frame, the western rows': '........OOOOOff',
              'by the frame, the eastern rows': '........OOOOOff',
              'short of it, short of it': '........OOOOOkk',
              'east of it, east of it': '........QQQQQkk',
              'short of it, slope': '........OOOOOkk',
              'short of it, far east': '........OOOOOkk',
              'rock, rows': '........3333kkk',
              'far east, the western rows': '........EEEE3dd',
              'far east, the eastern rows': '........EEEE3ff',
            },
          },
          {
            heard: 0,
            asked: T(13),
            cells: {
              'strip, strip': '........----Owx',
              'west of the lane, west of the lane': '........----Odd',
              'east of the lane, east of the lane': '........----Off',
              'the western rows, the western rows': '........----3dd',
              'the eastern rows, the eastern rows': '........----3ff',
            },
          },
          {
            // §9: the nine dive as they come down, and it is made then in most days.
            heard: 5,
            asked: T(16),
            cells: {
              'strip, strip': '............OOO',
              'short of it, slope': '............OOO',
              'east of it, slope': '............QQQ',
              'lane, slope': '............OOO',
              'rows, slope': '............lll',
              'by the frame, slope': '............OOO',
              'far east, rows': '............EEE',
              'slope, slope': '............aaa',
              'rock, rock': '............kkk',
              'rock, rows': '............kkk',
            },
          },
        ],
      },
      'the-whole': {
        said: WHOLE,
        tables: [
          {
            heard: 0,
            cells: {
              'seat, seat': '---------------',
              'slope, slope': '----2----------',
              'rock, rock': '----33---------',
              'strip, strip': '----444--------',
              'lane, lane': '----4444-------',
              'rows, rows': '55555555-------',
              'by the frame, by the frame': '55555555-------',
              'far east, far east': '---------------',
            },
          },
          {
            heard: 5,
            cells: {
              'seat, seat': '---------------',
              'slope, slope': '----2----------',
              'rock, rock': 'rrrr33---------',
              'strip, strip': 'rrrr444--------',
              'lane, lane': '----4444-------',
              'lane, strip': 'rrrr4444-------',
              'the ring over them, strip': '55555555-------',
            },
          },
          {
            heard: 5,
            asked: T(0, 1),
            cells: {
              'slope, slope': '----2----------',
              'rock, rock': '----33---------',
              'strip, strip': '----444--------',
              'rows, rows': '55555555-------',
            },
          },
          {
            heard: 5,
            asked: T(9),
            cells: {
              'slope, slope': '...------------',
              'rock, rock': '...------------',
              'strip, strip': '...------------',
              'lane, lane': '...------------',
              'rows, rows': '...55555-------',
            },
          },
        ],
      },
    };

    const rows = reader();
    /** What a row reads, with the Submersibles in these places and the Cruiser in that one. */
    const cell = (
      row: string,
      at: Point[],
      cruiser: Point,
      tick: number,
      { heard, asked }: Table
    ) => rows({ at, cruiser, tick, heard, asked }).get(row)!;
    const thirds = [inRing('east-shoulder'), inRing('west-slope'), inRing('slope')];
    let read = 0;
    for (const [row, { said, tables }] of Object.entries(ROWS))
      for (const table of tables)
        for (const [places, cells] of Object.entries(table.cells))
          for (const [i, code] of [...cells].entries()) {
            if (code === '.') continue;
            const ways = places
              .split(', ')
              .filter((place) => place !== '')
              .map(corners);
            const reach = Math.max(1, ...ways.map(({ length }) => length));
            for (let corner = 0; corner < reach; corner++) {
              const both = ways.map((way) => way[corner % way.length]!);
              for (const at of [both, [...both].reverse()])
                for (const tick of [TURNS[i]!, TURNS[i + 1]! - 1]) {
                  const third = thirds[read % thirds.length]!;
                  const { gloss, viaMarkerId, markerId } = cell(row, at, third, tick, table);
                  const where = `${row}: ${places} at ${(tick / SIM.TICK_HZ).toFixed(1)} s, ${table.heard} heard, asked ${table.asked}, ${JSON.stringify(at)}`;
                  const [words, via, marker] = said[code]!;
                  assert.equal(gloss, words, `${where}: not ${code}`);
                  assert.deepEqual([viaMarkerId, markerId], [via, marker], `${where}: its rings`);
                  read++;
                }
            }
          }
    assert.ok(read > 20_000, `${read} readings`);
  });

  it('has the way home for the nine too, from the first tick and by where a click has taken them', () => {
    // §8: at 16:00 they were sent straight down from wherever they lay. All eleven taken round by the
    // east in the first minute came down two strong by who then did as every line said.
    const rows = reader();
    const BY_THE_EAST = [
      'Bring any Chorister, or the Cruiser, north of the corridor or in its east home by the north-east and the eastern shoulder, silent, clear of every gun.',
      'north-east',
      'east-shoulder',
    ];
    const BY_THE_ROWS = [
      'Take any Chorister, or the Cruiser, in the closure or near the rows to the ring over them first, silent: other ways home are under corridor guns.',
      undefined,
      'rows',
    ];
    const BY_THE_WEST = [
      'Bring any Chorister, or the Cruiser, in the strip or on the rock home by the western slope, silent: straight east to the Kell Slope is under corridor guns.',
      'west-slope',
      'slope',
    ];
    const STAY = [
      'Keep any Chorister, or the Cruiser, in the closure or near the rows in the ring over them, silent: no gun reaches it there, as they do on most ways home.',
      undefined,
      'rows',
    ];
    const OUT_NOW = [
      'Guns come: bring any Chorister, or the Cruiser, in the strip or on the rock to the Kell Slope by the western slope now, awake.',
      'west-slope',
      'slope',
    ];
    // Whoever is up there, the eight that are still on the shoulder are sent first from 16:00.
    const THE_EIGHT = [
      "Send the Choristers on the shoulder to the Kell Slope now: 6 of your 8 have to be on it, the map's southern 500 m, at T+19:00.",
      undefined,
      'slope',
    ];
    const LEAVE = [
      "Have 6 of your 8 Choristers on the Kell Slope, the map's southern 500 m, at T+19:00, and leave them silent where they began until T+16:00.",
      undefined,
      'slope',
    ];
    const DOWN = [
      "Send the Choristers to the Kell Slope now, and the Cruiser with them: 6 of your 8 have to be on it, the map's southern 500 m, at T+19:00.",
      undefined,
      'slope',
    ];
    const ALL_DOWN =
      'Send 2 of your 3 listeners, the Submersibles and the Cruiser, to the Kell Slope now: they have to be on it at T+19:00.';
    /** And the Cruiser's own way with it, under each of those lines. */
    const two = (way: string): string =>
      `Send 2 of your 3 listeners to the Kell Slope now, for T+19:00, the Cruiser ${way}.`;
    const CRUISER_BY = new Map<readonly (string | undefined)[], string>([
      [BY_THE_EAST, two('by the north-east and the eastern shoulder')],
      [BY_THE_ROWS, two('by the rows, the north-east and the eastern shoulder')],
      [BY_THE_WEST, two('by the western slope')],
      [OUT_NOW, two('by the western slope')],
      [STAY, two('only if a Submersible is lost, past corridor guns')],
    ]);
    const at = [inRing('slope'), inRing('slope', 1, 0.5)];
    for (const [place, free, asked] of [
      [{ x: 3500, y: 560 }, BY_THE_EAST, BY_THE_EAST],
      [{ x: 4000, y: 1200 }, BY_THE_EAST, BY_THE_EAST],
      [{ x: 950, y: 300 }, BY_THE_EAST, STAY],
      [{ x: 1020, y: 1335 }, BY_THE_ROWS, STAY],
      // On that way home already: it was called back to the rows from here, and never came.
      [{ x: 1750, y: 330 }, BY_THE_EAST, STAY],
      [{ x: 2100, y: 300 }, BY_THE_EAST, STAY],
      [{ x: 2550, y: 480 }, BY_THE_EAST, STAY],
      [{ x: 2100, y: 620 }, BY_THE_ROWS, STAY],
      [{ x: 2000, y: 720 }, BY_THE_ROWS, STAY],
      [{ x: 1060, y: 1870 }, BY_THE_WEST, OUT_NOW],
      [{ x: 560, y: 2390 }, BY_THE_WEST, OUT_NOW],
      [{ x: 100, y: 2100 }, BY_THE_WEST, OUT_NOW],
      [{ x: 3400, y: 2160 }, LEAVE, LEAVE],
      [{ x: 2500, y: 2750 }, LEAVE, LEAVE],
    ] as const)
      for (const who of ['chorister', 'cruiser'] as const)
        for (const tick of [T(0, 1), T(5), T(12), T(15, 59), T(16, 1), T(18, 59)]) {
          for (const askedAt of [undefined, T(0, 1)]) {
            const now = rows({ tick, heard: 0, asked: askedAt, at, [who]: place });
            const here = `${who} at ${place.x}, ${place.y}, ${tick / SIM.TICK_HZ} s, asked ${askedAt}`;
            // Awake where the escort is on its way or over it, which unasked is from 04:00 to 09:00.
            const comes = askedAt === undefined && free === BY_THE_WEST && tick === T(5);
            const line = comes ? OUT_NOW : askedAt === undefined ? free : asked;
            const { gloss, viaMarkerId, markerId } = now.get('the-slope')!;
            const late = tick >= T(16);
            const want = late && line === LEAVE ? DOWN : late ? THE_EIGHT : line;
            assert.deepEqual([gloss, viaMarkerId, markerId], want, here);
            // And the row under it does not send the Cruiser straight down from there.
            if (!late) continue;
            const own = who === 'cruiser' ? CRUISER_BY.get(line) : undefined;
            assert.equal(now.get('the-ears')!.gloss, own ?? ALL_DOWN, here);
          }
        }
    // With the eight on the slope the one that is away has its own line again.
    const alone = rows({
      tick: T(16, 30),
      heard: 0,
      at,
      others: inRing('slope'),
      chorister: { x: 2100, y: 300 },
    });
    assert.equal(alone.get('the-slope')!.gloss, BY_THE_EAST[0]);
  });

  it('sends no hull past a gun that sinks it, from any place none reaches, at any hour', () => {
    // §8, §9: every line of three rows, read over a grid of the whole map in each leg of the
    // corridor's, asked and not, and the way it orders walked against the guns that stand then. Four
    // reviews each found a place beside those that had been tried (#2626).
    interface Gun extends Point {
      depthM: number;
      reachM: number;
      hpPerS: number;
    }
    const concern = ATTENDING_SHALLOW.parties.filter(({ slot }) => slot !== PLAYER);
    const gun = (stats: {
      attackRangeM: number;
      attackDamage: number;
      attackCooldownS: number;
    }) => ({ reachM: stats.attackRangeM, hpPerS: stats.attackDamage / stats.attackCooldownS });
    const scheduled = ATTENDING_SHALLOW.beats.filter((beat) => beat.kind === 'move');
    const once = (ATTENDING_SHALLOW.conditionalBeats ?? []).filter((beat) => beat.kind === 'move');
    /** Who stands where, a minute and more after whatever moved them. The Holding's hold their fire till asked. */
    const gunsAt = (tick: number, asked?: number): Gun[] => [
      ...concern
        .flatMap(({ structures }) => structures ?? [])
        .filter(({ kind }) => kind === StructureKind.SentinelTurret)
        .map(({ x, y, depthM }) => ({ x, y, depthM, ...gun(TURRET as never) })),
      ...concern
        .flatMap(({ units }) => units)
        .filter(({ tag }) => asked !== undefined || !tag.startsWith('holding'))
        .map(({ tag, kind, x, y, depthM }) => {
          const moved = [
            ...scheduled.filter((beat) => beat.tag === tag && beat.atTick <= tick),
            ...once
              .filter((beat) => beat.tag === tag && asked !== undefined)
              .map((beat) => ({ ...beat, atTick: asked! })),
          ].sort((one, other) => other.atTick - one.atTick)[0];
          return { x: moved?.x ?? x, y: moved?.y ?? y, depthM, ...gun(statsFor(kind)) };
        }),
    ];
    const deep = ({ x, y }: Point): number => terrain.floorAt(x, y) - 30;
    const inReach = (hull: Point, { x, y, depthM, reachM }: Gun): boolean =>
      Math.hypot(hull.x - x, hull.y - y, deep(hull) - depthM) < reachM;
    /** The hull points a walk costs, straight from ring to ring along the ground. */
    const fire = (
      way: readonly Point[],
      guns: readonly Gun[],
      silent: boolean,
      speedMps: number
    ): number => {
      let hp = 0;
      way.slice(1).forEach((to, leg) => {
        const from = way[leg]!;
        const lengthM = rangeM(from, to);
        for (let wentM = 0; wentM < lengthM;) {
          const at = {
            x: from.x + ((to.x - from.x) * wentM) / lengthM,
            y: from.y + ((to.y - from.y) * wentM) / lengthM,
          };
          const shallow = inDirectorateShallows(Faction.Directorate, deep(at))
            ? DIRECTORATE_SHALLOW.SPEED_MULTIPLIER
            : 1;
          const speed = speedMps * shallow * (silent ? SILENT_RUNNING.SPEED_MULTIPLIER : 1);
          wentM += speed * 0.5;
          for (const each of guns) if (inReach(at, each)) hp += each.hpPerS * 0.5;
        }
      });
      return hp;
    };
    // What a line orders, for whom it names and not for whom it is read: by what ground its words say.
    type Ground = readonly [x0: number, y0: number, x1: number, y1: number];
    const STRIP: Ground = [0, 1750, 2000, 2000];
    const ROCK: Ground = [300, 2000, 1700, 2500];
    const NORTH_WEST: Ground = [0, 0, 2350, 1750];
    const HOME: Ground = [0, 2000, 5000, 3000];
    const ANYWHERE: Ground = [0, 0, 5000, 3000];
    type Order = readonly [
      line: RegExp,
      who: readonly Ground[],
      way: readonly string[],
      silent: boolean,
    ];
    const ORDERS: readonly Order[] = [
      [/^Send only the 2 Submersibles to the western/, [ANYWHERE], ['west-slope'], false],
      [
        /^Send the Submersible that is still short/,
        [[1900, 1750, 5000, 3000]],
        ['west-slope'],
        false,
      ],
      [/up to the rock, /, [[0, 2500, 1900, 3000]], ['rock'], true],
      [
        /^(Send|Hold) one Submersible,? silent|^One Submersible alone/,
        [STRIP, ROCK],
        ['east-end'],
        true,
      ],
      [/keep any Submersible on the rock in its ring/, [ROCK], ['rock'], true],
      [/^Until .* keep any Submersible near the rows/, [[0, 0, 2350, 700]], ['rows'], true],
      [
        /^Guns come: take any Submersible in or just south/,
        [STRIP, [0, 2000, 1050, 2250]],
        ['rock'],
        false,
      ],
      [/^Guns come: take any Submersible in or just south/, [NORTH_WEST], ['rows'], false],
      [
        /^Guns come: take any Submersible on the rock, east/,
        [
          [1050, 2000, 1900, 2250],
          [700, 2250, 1900, 2500],
        ],
        ['west-slope'],
        false,
      ],
      [/^Take any Submersible in the closure or near the rows/, [NORTH_WEST], ['rows'], true],
      [/^Take any Submersible far to the east/, [[2600, 0, 5000, 700]], ['rows'], true],
      [
        /^Bring any Submersible in the corridor's east, or north/,
        [
          [2350, 700, 5000, 1750],
          [2600, 0, 5000, 700],
        ],
        ['north-east', 'east-shoulder'],
        true,
      ],
      [
        /^Take any Submersible on the shoulder/,
        [[2700, 1750, 5000, 2200]],
        ['east-shoulder'],
        true,
      ],
      [/^Bring any Submersible in the strip/, [STRIP], ['west-slope'], false],
      [/^Bring any Submersible over the rows.* to the strip/, [NORTH_WEST], ['east-end'], true],
      [/^Bring any Submersible over the rows.* to the rock/, [NORTH_WEST], ['rock'], true],
      [
        /^Take any Submersible on the western slope, or short/,
        [
          [300, 2500, 1900, 3000],
          [1900, 1750, 5000, 3000],
        ],
        ['slope'],
        true,
      ],
      [/^Send any Submersible on the rock down/, [ROCK], ['slope'], false],
      [/^Send 2 of your 3 listeners/, [ANYWHERE], ['slope'], false],
      [/^Leave any Submersible near the rows/, [HOME], ['slope'], false],
      // The nine's.
      [
        /north of the corridor or in its east home by/,
        [
          [0, 0, 5000, 550],
          [2350, 0, 5000, 1750],
        ],
        ['north-east', 'east-shoulder'],
        true,
      ],
      [/^(Take|Keep) any Chorister.* in the closure or near/, [NORTH_WEST], ['rows'], true],
      [/^Bring any Chorister.* in the strip or on the rock/, [STRIP, ROCK], ['west-slope'], true],
      [
        /^Guns come: bring any Chorister.* in the strip or on/,
        [STRIP, ROCK],
        ['west-slope'],
        false,
      ],
      [
        /^Take any Chorister.* north of the eastern/,
        [[2700, 1750, 5000, 2090]],
        ['east-shoulder'],
        true,
      ],
      [/^Send the Choristers/, [[2700, 1750, 5000, 3000]], ['slope'], true],
    ];
    const within = ({ x, y }: Point, [x0, y0, x1, y1]: Ground): boolean =>
      x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const HOURS: readonly (readonly [tick: number, asked?: number])[] = [
      [T(1, 30)],
      [T(3, 45)],
      [T(6)],
      [T(10, 30)],
      [T(13, 20)],
      [T(14, 40)],
      [T(16, 20)],
      [T(17, 5)],
      [T(2), T(1)],
      [T(6, 30), T(5, 20)],
      [T(9, 45), T(2)],
      [T(10, 30), T(9, 30)],
      [T(13, 45), T(9, 30)],
      [T(14, 40), T(13, 30)],
      [T(16, 20), T(15)],
      [T(17, 10), T(16, 10)],
    ];
    const rows = reader();
    const sunk: string[] = [];
    let walked = 0;
    let hit = 0;
    const home = inRing('slope');
    HOURS.forEach(([tick, asked], i) => {
      const guns = gunsAt(tick, asked);
      const under = (at: Point): boolean => guns.some((each) => inReach(at, each));
      const follow = (
        row: string,
        gloss: string,
        hull: Point,
        where: string,
        { speed, maxHp }: { speed: number; maxHp: number } = SUBMERSIBLE
      ): void => {
        for (const [line, who, way, silent] of ORDERS) {
          if (!line.test(gloss) || !who.some((ground) => within(hull, ground))) continue;
          const { x, y, radiusM } = ring(way.at(-1)!);
          if (rangeM(hull, { x, y }) <= radiusM) return;
          const hp = fire([hull, ...way.map((id) => inRing(id))], guns, silent, speed);
          walked++;
          if (hp > 0) hit++;
          if (hp >= maxHp * DIRECTORATE_SHALLOW.HULL_FLOOR) {
            sunk.push(`${row} at ${where}: "${gloss.slice(0, 60)}"`);
          }
          return;
        }
      };
      // A cell of 200 m, and another one of its places at each hour.
      for (let x = 25 + 50 * (i % 4); x < 5000; x += 200)
        for (let y = 25 + 50 * ((i >> 2) % 4); y < 3000; y += 200) {
          const hull = { x, y };
          if (under(hull)) continue;
          // §9: until 14:00 the closure's own two stand here and from 16:54 there, at the map's two
          // edges. No line sends anybody to either, and who lay there all day is between their guns.
          if (x < 400 && y > 1200 && y < 1750 && tick > T(14)) continue;
          if (x > 4700 && y > 700 && y < 2100 && tick > T(16, 54)) continue;
          const where = `${x}, ${y} at ${tick / SIM.TICK_HZ} s, asked ${asked}`;
          for (const heard of [0, 5, 8])
            for (const other of [
              undefined,
              home,
              inRing('rock'),
              inRing('rows'),
              inRing('east-end'),
            ]) {
              if (other !== undefined && under(other)) continue;
              const view = rows({ tick, heard, asked, at: [hull, other ?? { x: x + 20, y }] });
              for (const row of ['the-transcript', 'the-ears']) {
                const gloss = view.get(row)!.gloss!;
                follow(
                  row,
                  gloss,
                  hull,
                  `${where}, ${heard} heard, the other ${JSON.stringify(other)}`
                );
              }
            }
          for (const who of ['chorister', 'cruiser'] as const) {
            const view = rows({ tick, heard: 0, asked, at: [home, home], [who]: hull });
            // At its own speed and with its own hull: walked as a Submersible, a Chorister that was sunk
            // by its line passed (#2626).
            const stats = who === 'chorister' ? CHORISTER : CRUISER;
            follow('the-slope', view.get('the-slope')!.gloss!, hull, `${where}, a ${who}`, stats);
          }
        }
    });
    assert.deepEqual(sunk, []);
    assert.ok(walked > 30_000, `${walked} ways walked`);
    assert.ok(hit < 20, `${hit} of ${walked} ways pass a gun`);
  });

  /** A hull somewhere else: at rest on the ground there, and silent. */
  const put = (d: Day, { id }: { id: number }, at: Point): void => {
    Position.x[id] = at.x;
    Position.y[id] = at.y;
    Position.depth[id] = terrain.floorAt(at.x, at.y) - 30;
    d.match.orderStop(PLAYER, id);
    d.match.setSilentRunning(PLAYER, id, true);
  };
  const lives = (d: Day, { id }: { id: number }): boolean => d.of().some((hull) => hull.id === id);

  it('sends one on the shoulder down to its ring, and not north through the guns again', () => {
    for (const [place, hour] of [
      [{ x: 3400, y: 2160 }, T(13, 30)],
      [{ x: 4100, y: 2000 }, T(17, 5)],
    ] as const) {
      const there = (): readonly [Day, { id: number }] => {
        const d = day();
        d.until(hour);
        const [hull] = d.subs();
        put(d, hull!, place);
        d.until(d.match.world.tick + T(0, 1));
        return [d, hull!];
      };
      const row = hour < T(16) ? 'the-transcript' : 'the-ears';
      const [d, hull] = there();
      assert.match(
        gloss(d, row),
        /^Take any Submersible on the shoulder, south of the corridor, to the eastern shoulder's ring/
      );
      assert.equal(d.row(row).markerId, 'east-shoulder');
      d.send([hull], inRing('east-shoulder', 2, 0.9));
      d.until(d.match.world.tick + T(1, 30));
      assert.ok(whole(d), `${place.x}, ${place.y}: nobody fires`);
      const [old, same] = there();
      old.send([same], inRing('north-east'), inRing('east-shoulder'));
      old.until(old.match.world.tick + T(2));
      assert.ok(
        !lives(old, same),
        'the premise: by the north-east, as the line had it, it is sunk'
      );
    }
  });

  it('takes one beside the way home over the rows first, whoever lies in the way itself', () => {
    // The line to the one in it, *over the rows, or south of them*, names the other as well. Of fifty
    // pairs 45 were fired on so, and 13 hulls sunk.
    const both = (): readonly [Day, { id: number }, { id: number }] => {
      const d = day();
      d.until(T(0, 10));
      const [one, other] = d.subs();
      for (const hull of d.subs()) put(d, hull, inRing('rows', hull.id, 0.5));
      d.until(T(4), () => heard(d));
      assert.ok(heard(d), 'the premise: five are heard');
      d.until(T(13, 20));
      put(d, one!, { x: 1020, y: 1000 });
      put(d, other!, { x: 400, y: 500 });
      d.until(d.match.world.tick + T(0, 1));
      return [d, one!, other!];
    };
    const [d] = both();
    assert.match(
      gloss(d, 'the-ears'),
      /^Take any Submersible in the closure or near the rows to the ring over them first, silent/
    );
    d.send(d.subs(), inRing('rows', 1, 0.5));
    still(d);
    assert.match(
      gloss(d, 'the-ears'),
      /^Bring any Submersible over the rows, or south of them, to the strip's east end/
    );
    d.send(d.subs(), inRing('east-end', 1, 0.5));
    still(d);
    home(d, 2, 0.5);
    assert.ok(whole(d), 'both are home');
    const [old] = both();
    old.send(old.subs(), inRing('east-end'));
    old.until(old.match.world.tick + T(1, 30));
    assert.ok(!whole(old), 'the premise: straight from beside it one is fired on');
  });

  it('takes one on the rock east of its ring down and away, and not along under the guns', () => {
    const there = (): readonly [Day, { id: number }] => {
      const d = day();
      d.until(T(5, 40));
      const [hull] = d.subs();
      put(d, hull!, { x: 1575, y: 2325 });
      d.until(d.match.world.tick + T(0, 1));
      return [d, hull!];
    };
    const [d, hull] = there();
    assert.match(
      gloss(d, 'the-transcript'),
      /^Guns come: take any Submersible on the rock, east of its ring, down to the western slope/
    );
    assert.equal(d.row('the-transcript').markerId, 'west-slope');
    d.hush([hull], false);
    d.send([hull], inRing('west-slope', 1, 0.5));
    d.until(d.match.world.tick + T(1));
    assert.ok(whole(d));
    const [old, same] = there();
    old.hush([same], false);
    old.send([same], inRing('rock'));
    old.until(old.match.world.tick + T(1));
    assert.ok(!whole(old), 'the premise: to the rock it is fired on all the way');
  });

  it('brings all eleven home from the east, where the first click of the first day took them', () => {
    // All of them by one click round the guns at 00:10. Who then did as every line said had two left
    // at the close, for nothing spoke to the nine until 16:00, and then it sent them straight down.
    const d = day();
    d.until(T(0, 10));
    d.send(d.of(), { x: 3500, y: 560 });
    d.settle(T(3));
    assert.ok(whole(d), 'the premise: round by the east nobody fires');
    assert.match(
      gloss(d, 'the-slope'),
      /^Bring any Chorister, or the Cruiser, north of the corridor or in its east home by the/
    );
    const { viaMarkerId, markerId } = d.row('the-slope');
    assert.deepEqual([viaMarkerId, markerId], ['north-east', 'east-shoulder']);
    const nine = d.of(UnitKind.Chorister, UnitKind.Cruiser);
    d.send(nine, inRing('north-east', 1, 0.5), inRing('east-shoulder', 2, 0.5));
    d.settle(T(6), UnitKind.Chorister, UnitKind.Cruiser);
    d.hush(nine);
    assert.match(gloss(d, 'the-slope'), /^Have 6 of your 8 Choristers on the Kell Slope/);
    d.until(T(16, 5));
    assert.match(gloss(d, 'the-slope'), /^Send the Choristers to the Kell Slope now/);
    d.send(nine, inRing('slope'));
    d.until(T(18, 59));
    assert.equal(d.of(UnitKind.Chorister).length, 8);
    assert.equal(d.of(UnitKind.Cruiser).length, 1);
    assert.equal(d.row('the-slope').status, ObjectiveStatus.Met);
  });

  it('holds five from any place in the two rings, outside every gun and clear of the closure', () => {
    // §7, §11: the first row at the west end, the second to the fifth at the east end.
    const rows = attendable.filter(({ tag }) => tag.startsWith('marr'));
    const holds = (at: Point): string =>
      rows
        .map((row, i) =>
          ratio(row.sig, row, at, SUBMERSIBLE.hyd) >= TIER_THRESHOLD_MULTIPLIER.BEARING ? i + 1 : ''
        )
        .join('');
    const gate = unit('element-two');
    for (let turn = 0; turn < 6.28; turn += 0.35) {
      for (const out of [0, 0.5, 0.9]) {
        const west = inRing('west-end', turn, out);
        const east = inRing('east-end', turn, out);
        assert.match(holds(west), /1/, `west, by ${turn.toFixed(1)}, ${out}: ${holds(west)}`);
        assert.match(holds(east), /2345/, `east, by ${turn.toFixed(1)}, ${out}: ${holds(east)}`);
        for (const at of [west, east]) {
          assert.ok(
            Math.hypot(rangeM(at, gate), 90) > CORVETTE.attackRangeM!,
            'the gate reaches it'
          );
          assert.ok(
            rangeM(at, { x: 1850, y: 1500 }) > TURRET.attackRangeM!,
            'the turret reaches it'
          );
          assert.ok(at.y > 1785, '§11: and the closure, 80 m deeper, is no near miss');
        }
      }
    }
  });

  it('loses the whole column to the briefing’s own way, says so, and reads it a minute later', () => {
    // "It is in kelp, and it is north of a corridor": all eleven, silent, one click there at 00:03.
    const d = day();
    d.until(T(0, 3));
    d.send(d.of(), { x: 1700, y: 900 });
    d.until(T(1, 20), () => d.of().length === 0);
    assert.equal(d.of().length, 0, `the premise: ${d.of().length} left`);
    d.until(d.match.world.tick + SIM.TICK_HZ);
    for (const id of ['the-transcript', 'the-slope', 'the-ears'])
      assert.equal(d.row(id).status, ObjectiveStatus.Failed, `${id} can still be met`);
    assert.match(gloss(d, 'the-transcript'), /^Fewer than 5 of the 10 sounds were heard/);
    d.until(T(19, 1));
    assert.equal(d.match.missionOver?.outcome, MissionOutcome.Lost);
    assert.ok(d.match.world.tick < T(2, 30), `and not at ${d.match.world.tick / SIM.TICK_HZ} s`);
  });

  it('counts a surviving class by itself, where the day is read early', () => {
    // types.ts, `hull`: a Cruiser left of three ears is not one of two Submersibles. No mission asks
    // for a class to survive yet, and its readings do, so the count has to mean one thing.
    const match = new Match(missionMapById(ATTENDING_SHALLOW.mapId)!, {
      mission: {
        ...ATTENDING_SHALLOW,
        objectives: ATTENDING_SHALLOW.objectives
          .filter(({ id }) => id === 'the-ears')
          .map((row) => ({
            id: row.id,
            text: row.text,
            gloss: row.gloss,
            initial: row.initial,
            terminal: true,
            predicate: {
              kind: 'survive' as const,
              role: 'ears' as const,
              hull: UnitKind.AbyssalSubmersible,
              count: 2,
            },
          })),
      },
      fauna: false,
      seed: 4,
    });
    let own: EchoSnapshot | undefined;
    const until = (tick: number): void => {
      while (match.world.tick < tick && match.missionOver === null)
        own = match.update(STEP_MS)?.get(PLAYER) ?? own;
    };
    until(T(0, 5));
    Health.hp[own!.units.find(({ kind }) => kind === UnitKind.AbyssalSubmersible)!.id] = 0;
    until(T(3));
    assert.ok(match.missionOver !== null, 'it stood open over a Cruiser and one Submersible');
  });

  it('hears five by any click in the rings, comes home by the rows, and nobody is fired on', () => {
    for (const [turn, out] of [
      [0, 0],
      [0.5, 0.9],
      [2, 0.9],
      [3.5, 0.9],
      [5, 0.9],
    ] as const) {
      const d = day();
      d.until(T(0, 10));
      toTheRock(d, turn, out);
      // One order to them at a time: nothing says to come home while there is something to hear.
      assert.ok(!heard(d), 'the premise');
      assert.match(gloss(d, 'the-ears'), /^Have 2 of your 3 listeners/);
      split(d, turn + 3, out);
      d.until(T(4), () => heard(d));
      assert.ok(heard(d), `${d.row('the-transcript').progress?.done} of 5, by ${turn}, ${out}`);
      home(d, turn + 4, out);
      d.until(T(6));
      assert.ok(whole(d), `by ${turn}, ${out}: ${d.of().map(({ hp }) => Math.round(hp))}`);
    }
  });

  it('goes by the rock because an awake one sent straight up from the slope is sunk', () => {
    // It walks twice as fast and climbs no faster, so its way takes the low ground by the vents.
    const straight = day();
    straight.until(T(0, 10));
    straight.send(straight.subs(), inRing('west-slope'));
    still(straight);
    straight.send(straight.subs(), inRing('east-end'));
    straight.until(straight.match.world.tick + T(1, 30));
    assert.ok(!whole(straight), 'the premise: the turret is not passed');

    const d = day();
    d.until(T(0, 10));
    toTheRock(d, 0, 0.9, false);
    assert.ok(
      d.subs().every(({ y }) => y > 2300 && y < 2480),
      'the rock is reached'
    );
    split(d, 0, 0.9);
    assert.ok(whole(d), 'and the strip');
  });

  it('keeps them on the rock while the escort stands over the strip, and sends them up after', () => {
    // The control: a pair that stays is fired on as the escort arrives.
    const stays = day();
    stays.until(T(0, 10));
    toTheRock(stays, 0, 0);
    split(stays, 0, 0);
    stays.until(T(5, 30));
    assert.ok(!whole(stays), 'the premise: nobody fired');

    // One that set out late reads it on the slope already, and the rock is out of the escort's reach.
    const d = day();
    d.until(T(3, 30));
    d.send(d.subs(), inRing('west-slope'));
    still(d);
    // And silent up to it: the guards' line stood here alone once, and nobody was told. Awake on the
    // climb and on the rock, the third asking came while a listener was in the closure (9 of 24 days).
    const { gloss: up, viaMarkerId, markerId } = d.row('the-transcript');
    assert.match(up!, UP_TO_THE_ROCK);
    assert.match(up!, /, and keep them there until T\+09:15\.$/);
    assert.deepEqual([viaMarkerId, markerId], [undefined, 'rock']);
    d.hush(d.subs());
    d.send(d.subs(), inRing('rock', 0, 0.9));
    still(d);
    assert.match(gloss(d, 'the-transcript'), /^Until T\+09:15 keep any Submersible on the rock/);
    d.until(T(9, 16));
    assert.ok(whole(d), 'on the rock');
    assert.ok(!asked(d), 'and nobody was classified for long');
    split(d, 0, 0);
    d.until(T(11), () => heard(d));
    assert.ok(heard(d));
    assert.ok(whole(d));
  });

  it('brings the column home by the lines, whole, and reads it complete', () => {
    const d = day();
    d.until(T(0, 10));
    toTheRock(d, 1, 0.5);
    split(d, 1, 0.5);
    d.until(T(4), () => heard(d));
    home(d, 1, 0.5);
    d.until(T(15, 59));
    assert.match(gloss(d, 'the-slope'), /leave them silent where they began until T\+16:00\.$/);
    assert.ok(whole(d), 'and they were');
    d.until(T(16, 2));
    assert.match(gloss(d, 'the-slope'), /^Send the Choristers to the Kell Slope now/);
    d.send(d.of(UnitKind.Chorister), inRing('slope', 3, 0.9));
    assert.match(gloss(d, 'the-ears'), /^Send 2 of your 3 listeners, the Submersibles and/);
    d.send(d.of(UnitKind.Cruiser), inRing('slope', 1, 0.9));
    d.until(T(19, 1));
    assert.equal(d.match.missionOver?.outcome, MissionOutcome.Complete);
    assert.ok(whole(d));
  });

  it('takes them on along the slope, because the pack comes up where they came down', () => {
    // §9: at 17:30, at the slope's west end. The way home ended there, and a dive leaves a hull
    // awake: every pair that lay down where the row had brought it was bitten at 18:31.
    const lies = day();
    const on = day();
    for (const d of [lies, on]) {
      d.until(T(15));
      d.send(d.subs(), inRing('west-slope'));
      still(d);
      d.until(T(16, 1));
      assert.match(gloss(d, 'the-ears'), /^Take any Submersible on the western slope, or short of/);
    }
    on.hush(on.subs());
    on.send(on.subs(), inRing('slope'));
    for (const d of [lies, on]) d.until(T(18, 50));
    assert.ok(!whole(lies), 'the premise: the pack left them alone');
    assert.ok(whole(on));
  });

  it('counts nobody at the close who went down early and came up again', () => {
    // Why the rows were late. Latched, this column was *under the line at the tide's turn*.
    const d = day();
    const nine = () => d.of(UnitKind.Chorister, UnitKind.Cruiser);
    d.until(T(3));
    d.send(nine(), inRing('slope'));
    d.until(T(5));
    assert.equal(d.row('the-slope').progress?.done, 6, 'the premise: it was down');
    d.send(nine(), { x: 3550, y: 2250 });
    d.until(T(19, 1));
    const slope = d.match.missionOver!.objectives.find(({ id }) => id === 'the-slope')!;
    assert.notEqual(slope.status, ObjectiveStatus.Met);
  });

  it('hears eight by the optional row’s own way, and nobody fires', () => {
    for (const turn of [0, 2, 4]) {
      const d = day();
      d.until(T(0, 10));
      toTheRock(d, turn, 0.5);
      split(d, turn, 0.5);
      d.until(T(4), () => heard(d));
      // The rock, and not the slope again: every dive is heard, and ninety seconds bring the escort.
      assert.match(gloss(d, 'the-whole'), /hold a Submersible on the rock, silent, to T\+09:15/);
      d.send(d.subs(), inRing('rock', turn, 0.9));
      d.until(T(9, 20));
      assert.ok(whole(d), `on the rock, by ${turn}`);
      assert.match(gloss(d, 'the-whole'), /send a Submersible to the east end first/);
      d.send(d.subs(), inRing('east-end', turn, 0.9));
      d.until(T(10, 1));
      assert.match(gloss(d, 'the-whole'), /hold a Submersible, silent, in the closure's ring/);
      d.send(d.subs(), inRing('closure', turn, 0.9));
      still(d);
      d.hush(d.subs());
      d.until(T(12), () => heard(d, 'the-whole'));
      assert.ok(heard(d, 'the-whole'), `by ${turn}`);
      // Home by the strip, and not straight: that way is round by the vents, under the turret.
      assert.match(gloss(d, 'the-ears'), /, to the strip's east end, silent: straight to the Kell/);
      d.send(d.subs(), inRing('east-end', turn + 3, 0.9));
      still(d);
      home(d, turn, 0.9);
      d.until(T(15));
      assert.ok(whole(d), `home, by ${turn}`);
    }
  });

  it('is sunk by the three short ways the rows never name', () => {
    // From the seat to the rock it is the corridor's own ground. From the western slope into the
    // closure, and from there to the slope, it is the vents: the rock between is 80 m too shallow.
    for (const [from, to] of [
      ['seat', 'rock'],
      ['west-slope', 'closure'],
      ['closure', 'slope'],
    ] as const) {
      const d = day();
      d.until(T(9, 30));
      if (from !== 'seat') {
        d.send(d.subs(), inRing('west-slope'));
        still(d);
        d.hush(d.subs());
      }
      if (from === 'closure') {
        for (const place of ['rock', 'east-end', 'closure']) {
          d.send(d.subs(), inRing(place));
          still(d);
        }
      }
      assert.ok(whole(d), 'the premise: nobody has fired yet');
      d.send(d.subs(), inRing(to));
      d.until(d.match.world.tick + T(1, 30));
      assert.ok(!whole(d), `${from} to ${to} is a way`);
    }
  });

  it('says that it is too late at the last moment that is not, and calls back nobody on the way', () => {
    // §8: set out from each place at its hour, by a player who reads for a while, five are heard.
    const late =
      /^The sounds stop at T\+16:00: a Submersible not on its way to the strip by now hears/;
    const wait = (d: Day): void => d.until(d.match.world.tick + T(0, 10));
    const legs = ['west-slope', 'rock'] as const;
    for (const [from, hour] of [
      ['seat', T(13)],
      ['west-slope', T(14, 15)],
      ['rock', T(15, 25)],
    ] as const) {
      const d = day();
      d.until(T(9, 20));
      const way = from === 'seat' ? [] : legs.slice(0, legs.indexOf(from) + 1);
      for (const place of way) {
        d.send(d.subs(), inRing(place));
        still(d);
        d.hush(d.subs());
      }
      d.until(hour - SIM.TICK_HZ);
      assert.doesNotMatch(gloss(d, 'the-transcript'), late, `${from}, a second before`);
      d.until(hour + SIM.TICK_HZ);
      assert.match(gloss(d, 'the-transcript'), late, `${from}, a second after`);
      assert.match(gloss(d, 'the-transcript'), /any on its way goes on\.$/);
      assert.deepEqual(d.row('the-transcript').viaMarkerId, undefined);
      // Set out now, and read each line for ten seconds: nobody is told to turn round.
      for (const place of legs.slice(way.length)) {
        d.send(d.subs(), inRing(place));
        still(d);
        wait(d);
        d.hush(d.subs());
        assert.match(
          gloss(d, 'the-transcript'),
          /up to the rock|^Send one Submersible, silent|any on its way/
        );
      }
      const [one, other] = d.subs();
      d.send([one!], inRing('west-end'));
      d.send([other!], inRing('east-end'));
      d.until(T(16, 1), () => heard(d));
      assert.ok(heard(d), `from the ${from}: ${d.row('the-transcript').progress?.done} of 5`);
    }
    const seat = day();
    seat.until(T(16, 1));
    assert.equal(seat.row('the-transcript').status, ObjectiveStatus.Failed);
    assert.equal(seat.row('the-slope').status, ObjectiveStatus.Pending, 'the nine can still do it');
  });

  it('brings one out of the closure by the strip, whoever else is where', () => {
    // The line of the one in the strip sent both by the western slope, and the one still in the
    // closure went round by the vents: a hull lost in twenty days of twenty.
    const into = (d: Day): readonly [number, number] => {
      d.until(T(0, 10));
      toTheRock(d, 1, 0.5);
      split(d, 1, 0.5);
      d.until(T(4), () => heard(d));
      d.send(d.subs(), inRing('rock'));
      d.until(T(9, 20));
      d.send(d.subs(), inRing('east-end', 2, 0.5));
      d.until(T(10, 1));
      const [inside, outside] = d.subs();
      d.send([inside!], inRing('closure'));
      d.settle(d.match.world.tick + T(0, 20), UnitKind.AbyssalSubmersible);
      d.hush([inside!]);
      return [inside!.id, outside!.id];
    };
    const d = day();
    const [inside] = into(d);
    // Until eight are heard it is there for the Holdfast's, and nothing calls it home.
    if (!heard(d, 'the-whole')) assert.match(gloss(d, 'the-ears'), /^Have 2 of your 3 listeners/);
    d.until(T(12), () => heard(d, 'the-whole'));
    d.until(d.match.world.tick + SIM.TICK_HZ);
    assert.match(
      gloss(d, 'the-ears'),
      /^Bring any Submersible over the rows, or south of them, to the strip's east end/
    );
    assert.equal(d.row('the-ears').viaMarkerId, 'east-end');
    d.send(
      d.subs().filter(({ id }) => id === inside),
      inRing('east-end', 4, 0.5)
    );
    still(d);
    home(d, 2, 0.5);
    d.until(T(14));
    assert.ok(whole(d), 'both are home');

    const control = day();
    into(control);
    control.until(T(12), () => heard(control, 'the-whole'));
    control.send(control.subs(), inRing('west-slope'));
    control.until(control.match.world.tick + T(1, 30));
    assert.ok(!whole(control), 'the premise: by the western slope from there, one is fired on');
  });

  it('reads for the one behind before the one ahead, at every hour it can be in time', () => {
    // It said *up to the rock* to both, and from 04:00 *on the rock*: from the seat that way is the
    // corridor's, and 6 of 10 sent so were sunk. The line names the one that is short of the slope.
    const BEHIND = /^Send the Submersible that is still short of the western slope to it, silent/;
    for (const hour of [T(0, 40), T(3, 30), T(9, 20)]) {
      const d = day();
      d.until(hour);
      const [ahead, behind] = d.subs();
      d.send([ahead!], inRing('west-slope'));
      still(d);
      d.hush([ahead!]);
      // Left at the seat until the row has turned, where it does.
      d.until(Math.max(d.match.world.tick + T(0, 1), hour === T(3, 30) ? T(4, 10) : 0));
      assert.match(gloss(d, 'the-transcript'), BEHIND, `at ${hour / SIM.TICK_HZ}`);
      assert.match(d.row('the-transcript').text, /^The ears go together, and one is behind\.$/);
      assert.equal(d.row('the-transcript').markerId, 'west-slope');
      d.send([behind!], inRing('west-slope', 1, 0.5));
      still(d);
      assert.match(gloss(d, 'the-transcript'), UP_TO_THE_ROCK);
      d.hush(d.subs());
      d.send(d.subs(), inRing('rock'));
      still(d);
      assert.ok(whole(d), `both there, from ${hour / SIM.TICK_HZ}`);
    }
  });

  it('leaves one that is too late where it is, and lets the one ahead hear all five', () => {
    // From 13:00 the one behind is not sent any more, and *one to each end* was an order to it as
    // well: straight from the seat, under the corridor's guns. Either end gives one hull four.
    const d = day();
    d.until(T(12, 30));
    const ahead = d.subs()[0]!.id;
    const it = () => d.subs().filter(({ id }) => id === ahead);
    for (const place of ['west-slope', 'rock']) {
      d.send(it(), inRing(place));
      still(d);
      d.hush(it());
    }
    d.until(T(13, 20));
    const ALONE = /^One Submersible alone hears 5: hold it silent in the west end or the east end/;
    assert.match(gloss(d, 'the-transcript'), ALONE);
    for (const [end, heardThere] of [
      ['east-end', 4],
      ['west-end', 5],
    ] as const) {
      assert.match(gloss(d, 'the-transcript'), ALONE);
      d.send(it(), inRing(end));
      still(d);
      d.until(T(15, 59), () => d.row('the-transcript').progress!.done >= heardThere);
      assert.equal(d.row('the-transcript').progress!.done, heardThere, `by the ${end}`);
    }
    assert.ok(heard(d));
    assert.ok(whole(d));

    // And it is the same line for the one that is left of two, which used to lie in one end for good.
    const one = day();
    one.until(T(0, 10));
    Health.hp[one.subs()[1]!.id] = 0;
    one.until(T(0, 11));
    assert.match(gloss(one, 'the-transcript'), /^Send the Submersible that is still short of the/);
    assert.match(
      one.row('the-transcript').text,
      /^The Shelf is not heard from here/,
      'none is ahead'
    );
    for (const place of ['west-slope', 'rock']) {
      one.send(one.subs(), inRing(place));
      still(one);
      one.hush(one.subs());
    }
    assert.match(gloss(one, 'the-transcript'), ALONE);
    for (const end of ['west-end', 'east-end']) {
      one.send(one.subs(), inRing(end));
      still(one);
      one.until(one.match.world.tick + T(0, 15));
    }
    assert.ok(heard(one), `${one.row('the-transcript').progress!.done} of 5`);
  });

  it('calls them out of the strip and the closure as the escort sets out for it', () => {
    // §9: the third asking, made while a listener is in the closure for the Holdfast's. Nothing said
    // so, and the line that stood took both to the strip's east end, under the escort: 6 of 6 lost one.
    const into = (silent: boolean): Day => {
      const d = day();
      d.until(T(2));
      for (const place of ['west-slope', 'rock', 'east-end']) {
        if (place === 'east-end') d.until(T(9, 16));
        d.send(d.subs(), inRing(place));
        still(d);
        d.hush(d.subs(), silent || place !== 'east-end');
      }
      d.send(d.subs().slice(0, 1), inRing('closure'));
      still(d);
      d.hush(d.subs(), silent);
      d.until(T(12), () => asked(d));
      return d;
    };
    const d = into(false);
    assert.ok(asked(d), 'the premise: awake there, it is made');
    d.until(d.match.world.tick + SIM.TICK_HZ);
    const row = heard(d) ? 'the-ears' : 'the-transcript';
    const { gloss: out, viaMarkerId, markerId } = d.row(row);
    assert.match(
      out!,
      /^Guns come: take any Submersible in or just south of the strip to the rock, any in the/
    );
    assert.match(out!, / any in the closure or near the rows to the rows' ring, not silent\.$/);
    assert.deepEqual([viaMarkerId, markerId], ['rows', 'rock']);
    const stays = d.match.world.tick;
    // Each by its own half of it, the one in the closure first.
    const [inside, outside] = d.subs();
    d.until(stays + T(0, 5));
    d.send([inside!], inRing('rows', 1, 0.9));
    d.until(stays + T(0, 17));
    d.send([outside!], inRing('rock'));
    still(d);
    assert.ok(whole(d), 'and they were out of it in time');
    d.hush(d.subs());
    d.until(T(13, 10));
    assert.ok(whole(d), 'on the rock and over the rows');
    // §7: and up there it hears all the rest.
    assert.ok(heard(d, 'the-whole'), `${d.row('the-whole').progress?.done} heard over the rows`);

    // §8: later than that it is fired on, and afloat yet.
    const slow = into(false);
    const late = slow.subs()[0]!;
    slow.until(slow.match.world.tick + T(0, 18));
    slow.send([late], inRing('rows'));
    slow.until(slow.match.world.tick + T(0, 50));
    assert.ok(
      slow.subs().some(({ id }) => id === late.id),
      'by the north, 18 s late'
    );

    const control = into(false);
    control.until(stays + T(0, 40));
    assert.ok(!whole(control), 'the premise: nobody came');
    assert.ok(!asked(into(true)), 'and a silent pair is never asked');
  });

  it('names one that is on its way up from the rock, and it is not under the guns', () => {
    // It read *on the rock*, and went on: with the other in the closure 9 of 24 walked in under them.
    const into = (): readonly [Day, number] => {
      const d = day();
      d.until(T(9, 20));
      for (const place of ['west-slope', 'rock']) {
        d.send(d.subs(), inRing(place));
        still(d);
        d.hush(d.subs());
      }
      const [one, other] = d.subs();
      d.send([one!], inRing('east-end'), inRing('closure'));
      still(d);
      d.send([other!], inRing('east-end'));
      d.until(d.match.world.tick + T(0, 11));
      assert.ok(d.subs()[1]!.y > 2000, 'the premise: it is short of the strip yet');
      for (const { id } of d.of()) d.match.setSilentRunning(PLAYER, id, false);
      d.until(T(13), () => asked(d));
      return [d, other!.id];
    };
    const [d, other] = into();
    d.until(d.match.world.tick + SIM.TICK_HZ);
    const row = heard(d) ? 'the-ears' : 'the-transcript';
    assert.match(
      gloss(d, row),
      /^Guns come: take any Submersible in or just south of the strip to the rock, any/
    );
    d.until(d.match.world.tick + T(0, 10));
    d.send(
      d.subs().filter(({ id }) => id === other),
      inRing('rock')
    );
    d.send(
      d.subs().filter(({ id }) => id !== other),
      inRing('rows')
    );
    still(d);
    d.until(T(12, 30));
    assert.ok(whole(d));
  });

  it('has who went north hear all ten over the rows, out of every gun, and brings it home', () => {
    // North of the closure, where the sounds are. It was called back to the strip at every hour but
    // the Holdfast's, from the edge of the closure under the asked Cruiser, and by the gate.
    const d = day();
    d.until(T(0, 10));
    toTheRock(d, 0, 0);
    const [one, other] = d.subs();
    d.send([other!], inRing('rock', 1, 0.5));
    d.send([one!], inRing('east-end'), { x: 1200, y: 640 });
    still(d);
    d.hush(d.subs());
    const up = (): { id: number }[] => d.subs().filter(({ id }) => id === one!.id);
    if (!heard(d)) {
      assert.match(gloss(d, 'the-transcript'), /^Take any Submersible in the closure or near the/);
      assert.equal(d.row('the-transcript').markerId, 'rows');
    }
    d.send(up(), inRing('rows', 2, 0.9));
    d.until(T(3, 50), () => heard(d));
    assert.ok(heard(d), 'five of them, in the day before the escort');
    d.until(T(5, 30));
    assert.match(gloss(d, 'the-ears'), /^Until T\+09:15 keep any Submersible near the rows in the/);
    assert.equal(d.row('the-ears').markerId, 'rows');
    assert.match(gloss(d, 'the-whole'), /hold a Submersible, silent, over the rows\.$/);
    d.until(T(9, 20));
    assert.ok(whole(d), 'nobody came for it');
    assert.match(gloss(d, 'the-ears'), /^Have 2 of your 3 listeners/, 'and it stays for the rest');
    d.until(T(12), () => heard(d, 'the-whole'));
    assert.ok(heard(d, 'the-whole'), 'the Holdfast’s too, from there');
    d.until(d.match.world.tick + SIM.TICK_HZ);
    assert.match(
      gloss(d, 'the-ears'),
      /^Bring any Submersible over the rows, or south of them, to/
    );
    d.send(up(), inRing('east-end', 1, 0.5));
    still(d);
    assert.match(gloss(d, 'the-ears'), /^Bring any Submersible in the strip home by the western/);
    d.send(up(), inRing('west-slope'));
    still(d);
    d.hush(up());
    d.until(T(15));
    assert.ok(whole(d), 'and is home');
  });

  it('brings one home from the rows by the rock once the closure’s own two have walked east', () => {
    // §9: they leave its west end at 14:00, and were all that stood between. By the strip it was one
    // stop more, and a slow reader was in it at 17:25, with no way home but the one under the guns.
    for (const leaves of [T(14, 16), T(16, 40)]) {
      const d = day();
      d.until(T(9, 20));
      for (const place of ['west-slope', 'rock', 'east-end', 'rows']) {
        d.send(d.subs(), inRing(place));
        still(d);
        d.hush(d.subs());
      }
      d.until(leaves);
      assert.ok(heard(d), 'the premise: five are heard');
      assert.match(
        gloss(d, 'the-ears'),
        /^Bring any Submersible over the rows, or south of them, to/
      );
      assert.deepEqual(
        [d.row('the-ears').viaMarkerId, d.row('the-ears').markerId],
        ['rock', 'slope']
      );
      d.send(d.subs(), inRing('rock', 2, 0.9));
      still(d);
      d.hush(d.subs());
      d.until(T(16, 1));
      assert.match(
        gloss(d, 'the-ears'),
        /^Send any Submersible on the rock down to the Kell Slope/
      );
      d.send(d.subs(), inRing('slope', 1, 0.9));
      still(d);
      assert.ok(whole(d), `left the rows at ${leaves / SIM.TICK_HZ} s`);
      assert.ok(d.subs().every(({ y }) => y >= 2500) && d.match.world.tick < T(19));
    }
  });

  it('loses nobody over the rows, whenever the third asking is made and whoever stands where', () => {
    // §9, §11: the ring is where three lines have a hull wait, so no gun may reach any of it: from a
    // stand of the escort's, the asked Cruiser's, the closure's two or the Holding's five.
    const rows = ring('rows');
    const concern = ATTENDING_SHALLOW.parties.filter(({ slot }) => slot !== PLAYER);
    const seats = concern.flatMap(({ units }) => units);
    const stands = [...ATTENDING_SHALLOW.beats, ...(ATTENDING_SHALLOW.conditionalBeats ?? [])]
      .filter((beat) => beat.kind === 'move')
      .map(({ tag, x, y }) => ({ tag, x, y }));
    let asked = 0;
    for (const { tag, kind, x: seatX, y: seatY } of seats) {
      const range = statsFor(kind).attackRangeM;
      // The Holding's column is silent in its seat, and holds its fire there.
      const at = stands.filter((stand) => stand.tag === tag);
      if (!tag.startsWith('holding')) at.push({ tag, x: seatX, y: seatY });
      for (const { x, y } of at) {
        const clear = rangeM({ x, y }, rows) - rows.radiusM - range;
        assert.ok(clear > 150, `${tag} at ${x},${y} is ${clear.toFixed(0)} m short of it`);
        asked++;
      }
    }
    for (const { tag, kind, x, y } of concern.flatMap(({ structures }) => structures ?? [])) {
      const range = structureStatsFor(kind).attackRangeM;
      if (range === undefined) continue;
      const clear = rangeM({ x, y }, rows) - rows.radiusM - range;
      assert.ok(clear > 150, `${tag} is ${clear.toFixed(0)} m short of it`);
      asked++;
    }
    assert.ok(asked > 14, `${asked} stands`);
  });

  it('takes who went round by the east to the rows, and home by the north-east once it is asked', () => {
    // The first playthrough's next idea, after its first. The row sent it to the western slope,
    // through every gun there is: 24 of 24 lost a hull.
    const into = (): Day => {
      const d = day();
      d.until(T(0, 10));
      d.send(d.subs(), { x: 3500, y: 560 });
      still(d);
      assert.ok(whole(d), 'the premise: round by the east nobody fires');
      return d;
    };
    const d = into();
    assert.match(gloss(d, 'the-transcript'), /^Take any Submersible far to the east, north of the/);
    assert.deepEqual(
      [d.row('the-transcript').viaMarkerId, d.row('the-transcript').markerId],
      [undefined, 'rows']
    );
    d.send(d.subs(), inRing('rows', 1, 0.9));
    d.until(T(4), () => heard(d));
    assert.ok(heard(d), 'and five are heard there');
    d.until(T(6));
    assert.ok(whole(d));

    const late = into();
    for (const { id } of late.of()) late.match.setSilentRunning(PLAYER, id, false);
    late.until(T(4), () => asked(late));
    assert.ok(asked(late), 'the premise: a loud column is asked');
    for (const { id } of late.of()) late.match.setSilentRunning(PLAYER, id, true);
    late.until(late.match.world.tick + T(0, 10));
    const { gloss: home, viaMarkerId, markerId } = late.row('the-transcript');
    assert.match(
      home!,
      /^Bring any Submersible in the corridor's east, or north of it, home by the/
    );
    assert.deepEqual([viaMarkerId, markerId], ['north-east', 'east-shoulder']);
    late.send(late.subs(), inRing('north-east', 1, 0.9), inRing('east-shoulder', 2, 0.9));
    still(late);
    assert.ok(whole(late), 'whole, by the edge of the map');
    assert.match(
      gloss(late, 'the-transcript'),
      /^Send only the 2 Submersibles to the western slope/
    );

    const control = into();
    control.send(control.subs(), inRing('west-slope'));
    control.until(control.match.world.tick + T(2));
    assert.ok(!whole(control), 'the premise: the old line was a way through the guns');
  });

  it('calls out who has heard five as well, before the escort’s hour and after the last row', () => {
    // §9: *corridor guns come by T+05:00* stood over the strip where the third asking had them fire in
    // 32 s. And made after 16:00, by the nine who dive as they come down, no line knew of it.
    const early = day();
    early.until(T(0, 10));
    toTheRock(early, 0, 0);
    split(early, 0, 0);
    early.until(T(3), () => heard(early));
    assert.ok(heard(early), 'the premise: five are heard');
    for (const { id } of early.of()) early.match.setSilentRunning(PLAYER, id, false);
    early.until(T(3, 50), () => asked(early));
    assert.ok(asked(early), 'and it is made before the escort’s own hour');
    early.until(early.match.world.tick + T(0, 1));
    assert.match(
      gloss(early, 'the-ears'),
      /^Guns come: take any Submersible in or just south of the strip to/
    );
    early.until(early.match.world.tick + T(0, 12));
    early.send(early.subs(), inRing('rock'));
    still(early);
    early.until(T(5));
    assert.ok(whole(early));

    const into = (): Day => {
      const d = day();
      d.until(T(14));
      for (const place of ['west-slope', 'rock', 'east-end', 'closure']) {
        d.send(d.subs(), inRing(place));
        still(d);
        d.hush(d.subs());
      }
      d.until(T(16, 1));
      assert.ok(!asked(d), 'the premise: nobody has asked yet');
      for (const { id } of d.of()) d.match.setSilentRunning(PLAYER, id, false);
      d.until(T(18), () => asked(d));
      assert.ok(asked(d), 'the premise: and then somebody does');
      d.until(d.match.world.tick + T(0, 1));
      return d;
    };
    const late = into();
    assert.match(
      gloss(late, 'the-ears'),
      /^Guns come: take any Submersible in or just south of the strip to/
    );
    late.until(late.match.world.tick + T(0, 5));
    late.send(late.subs(), inRing('rows'));
    late.until(late.match.world.tick + T(1));
    assert.ok(whole(late), 'out of the closure in time');
    assert.match(
      gloss(late, 'the-ears'),
      /^Leave any Submersible near the rows there, silent, out/
    );

    const control = into();
    control.until(control.match.world.tick + T(0, 5));
    control.hush(control.subs());
    control.send(control.subs(), inRing('east-end'));
    control.until(control.match.world.tick + T(1));
    assert.ok(
      !whole(control),
      'the premise: silent to the strip, as it read, is under the Cruiser'
    );
  });

  it('sends nobody into the strip once both Submersibles are lost', () => {
    const d = day();
    d.until(T(0, 10));
    for (const { id } of d.subs()) Health.hp[id] = 0;
    d.until(T(0, 12));
    assert.match(
      gloss(d, 'the-transcript'),
      /^No Submersible is left to hear the rest: keep the Chor/
    );
    // And rings nowhere: its place is the strip, and the Choristers would be the ones to go.
    const { markerId, viaMarkerId } = d.row('the-transcript');
    assert.deepEqual([markerId, viaMarkerId], [undefined, undefined]);
    d.until(T(16, 2));
    d.send(d.of(UnitKind.Chorister), inRing('slope'));
    d.until(T(19, 1));
    assert.equal(d.match.missionOver?.outcome, MissionOutcome.Partial, 'the column came down');
    // One click where the row's own line rings, which is what it used to show them.
    const sent = day();
    sent.until(T(0, 10));
    for (const { id } of sent.subs()) Health.hp[id] = 0;
    sent.send(sent.of(UnitKind.Chorister), inRing('west-end'));
    sent.until(T(2, 30));
    assert.ok(sent.of(UnitKind.Chorister).length < 6, 'the premise: it is sunk there');
  });

  it('keeps them on the rock once the third asking has brought the escort over the strip', () => {
    // §9: ninety seconds classified, whatever the hour. One that never went silent again is told so.
    const d = day();
    d.until(T(0, 10));
    toTheRock(d, 0, 0, false);
    d.until(T(3, 50), () => asked(d));
    assert.ok(asked(d), 'the premise: awake on the rock, it is made');
    d.until(d.match.world.tick + SIM.TICK_HZ);
    assert.match(gloss(d, 'the-transcript'), /^Until T\+09:15 keep any Submersible on the rock/);
    d.until(T(9, 10));
    assert.ok(whole(d));

    // Asked that early it ends with the escort's own leg at 09:00, and is not 13:15 ever after.
    d.until(T(9, 16));
    assert.match(
      gloss(d, 'the-transcript'),
      /^Send one Submersible, silent, to the strip's west end/
    );

    // Made after 13:00 it stands over the strip until the rows stop: the strip is closed for good.
    const late = day();
    late.until(T(12, 30));
    late.send(late.subs(), inRing('west-slope'));
    still(late);
    late.send(late.subs(), inRing('rock'));
    for (const { id } of late.of()) late.match.setSilentRunning(PLAYER, id, false);
    late.until(T(15), () => asked(late));
    assert.ok(asked(late) && late.match.world.tick > T(13), 'the premise: it is made late');
    late.until(late.match.world.tick + SIM.TICK_HZ);
    assert.match(
      gloss(late, 'the-transcript'),
      /^Until T\+16:00 keep any Submersible on the rock in its ring, silent: .* heard from it\.$/
    );
    assert.equal(late.row('the-transcript').markerId, 'rock');
    late.until(T(15, 50));
    assert.ok(whole(late), 'out of it, nobody is fired on');

    // And from the seat it is still the western slope first: straight to the rock is sunk.
    const seat = day();
    seat.until(T(0, 10));
    for (const { id } of seat.of()) seat.match.setSilentRunning(PLAYER, id, false);
    seat.until(T(3, 50), () => asked(seat));
    assert.ok(asked(seat), 'the premise: a loud column at the seat is asked as well');
    seat.until(seat.match.world.tick + SIM.TICK_HZ);
    assert.match(
      gloss(seat, 'the-transcript'),
      /^Send only the 2 Submersibles to the western slope/
    );
  });
});
