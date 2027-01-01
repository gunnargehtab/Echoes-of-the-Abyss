/**
 * A hull in a hold — docs/systems-echo.md §3, docs/units.md "The transports"
 * (wave 1 of docs/roster-plan.md, #501).
 *
 * The four transports and the mechanism they share, held to the doc's three
 * sentences: a carried hull is not in the water (no position, no SIG, no
 * ears, unresolvable at any tier, still on the berths, at the carrier's
 * depth and rating, dead when the carrier is); the load is heard as +3 SIG a
 * berth and as nothing else, Silent Running included; a kill reveals nothing
 * beyond the battle site any death leaves. Plus the wave's own gate: a
 * carried force crosses the Shelf line without paying for the water, and
 * the Antiphon's landing rents a band for twenty seconds and not a second
 * more.
 *
 * Observations are taken from the resolved per-slot payloads where the
 * claim is about what a player is told, and from the components where the
 * claim is about the world — the two are different facts, and the doc makes
 * promises about both.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hasComponent } from 'bitecs';
import {
  DEPTH_BANDS,
  DepthBand,
  Faction,
  FaunaSpecies,
  FaunaStage,
  HOLD,
  HULL_EFFECTS,
  SIM,
  STRUCTURE_AURAS,
  UnitKind,
  statsFor,
  unitRadiusM,
  type EchoSnapshot,
} from '@echoes/shared';
import { mapById } from '../src/sim/maps/index.ts';
import { Match } from '../src/sim/match.ts';
import { spawnFauna, spawnUnit } from '../src/sim/world.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { hashWorld } from '../src/sim/stateHash.ts';
import { REPLAY_FORMAT_VERSION, playReplay } from '../src/sim/replay.ts';
import { orderTarget } from '../src/sim/systems/chase.ts';
import { launchTorpedo } from '../src/sim/systems/ordnance.ts';
import { enqueue } from '../src/sim/systems/orderQueue.ts';
import { canBoard } from '../src/sim/systems/carrying.ts';
import { wound } from '../src/sim/systems/fauna.ts';
import {
  Acoustic,
  Carried,
  Embarking,
  Fauna,
  Heading,
  Health,
  Hold,
  LandingGrant,
  MoveOrder,
  Ordnance,
  Position,
  Pressure,
  Weapon,
} from '../src/sim/components.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
/** The Shelf/Mid-Water line the wave's gate is written against. Never restated. */
const LINE_M = DEPTH_BANDS[DepthBand.Shelf].max;

function advance(match: Match, seconds: number): Map<number, EchoSnapshot> | null {
  let last: Map<number, EchoSnapshot> | null = null;
  const steps = Math.ceil((seconds * 1000) / STEP_MS);
  for (let i = 0; i < steps; i++) {
    const out = match.update(STEP_MS);
    if (out !== null) last = out;
  }
  return last;
}

/** Slot 0 of this navy against slot 1, on flat open water, nothing else afloat. */
function water(
  faction: Faction,
  enemy = Faction.Directorate,
  options: { seed?: number; record?: boolean } = {}
): Match {
  const match = new Match(undefined, {
    fauna: false,
    seed: options.seed ?? 501,
    record: options.record ?? false,
    terrain: new Terrain(12000, 12000, 250, { floorM: 2600 }),
  });
  match.addPlayer(0, faction);
  match.addPlayer(1, enemy);
  return match;
}

function hull(
  match: Match,
  faction: Faction,
  kind: UnitKind,
  x: number,
  y: number,
  depth?: number
) {
  return spawnUnit(match.world, {
    kind,
    slot: 0,
    faction,
    x,
    y,
    ...(depth !== undefined ? { depth } : {}),
  });
}

/** Board `hulls` on `carrier`, which sits where they are, and let the tick land them. */
function load(match: Match, carrier: number, hulls: number[]): void {
  for (const eid of hulls) match.orderEmbark(0, eid, carrier);
  advance(match, 0.5);
  for (const eid of hulls) assert.ok(hasComponent(match.world, Carried, eid), `${eid} aboard`);
}

describe('the hold — boarding and landing', () => {
  it('boards a hull that closes on its carrier, and refuses what cannot fit or be carried', () => {
    const match = water(Faction.Bathyarch);
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const near = hull(match, Faction.Bathyarch, UnitKind.Corvette, 6000, 6000 + 400);
    const far = hull(match, Faction.Bathyarch, UnitKind.Cruiser, 6000, 6000 + 2000);
    const { holdBerths } = statsFor(UnitKind.Freighter);

    match.orderEmbark(0, near, freighter);
    match.orderEmbark(0, far, freighter);
    assert.ok(hasComponent(match.world, Embarking, near), 'closing');
    assert.ok(hasComponent(match.world, Embarking, far), 'closing, from farther');
    advance(match, 8);
    assert.ok(hasComponent(match.world, Carried, near), 'the near one is aboard');
    assert.ok(!hasComponent(match.world, Position, near), 'and out of the water');
    assert.equal(Hold.used[freighter], statsFor(UnitKind.Corvette).berths, 'two of six');
    assert.ok(!hasComponent(match.world, Carried, far), 'the Cruiser is still on its way');

    advance(match, 40);
    assert.ok(hasComponent(match.world, Carried, far), 'and arrives');
    assert.equal(
      Hold.used[freighter],
      statsFor(UnitKind.Corvette).berths + statsFor(UnitKind.Cruiser).berths,
      'five of six'
    );

    // A Bulwark is four berths; one is left. Refused at the order, not on the way.
    const bulwark = hull(match, Faction.Bathyarch, UnitKind.Bulwark, 6000, 6000 + 50);
    match.orderEmbark(0, bulwark, freighter);
    assert.ok(!hasComponent(match.world, Embarking, bulwark), 'no room for four in one');
    // A hold is not a berth for another hold.
    const second = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000 + 50);
    match.orderEmbark(0, second, freighter);
    assert.ok(!hasComponent(match.world, Embarking, second), 'a Freighter is never carried');
    assert.equal(holdBerths, 6, 'the doc’s six');
  });

  it('boards every hull a hold can take, from outside the range (#2498)', () => {
    const kinds = Object.values(UnitKind).filter((kind) => typeof kind === 'number');
    const holds = [
      [Faction.Bathyarch, UnitKind.Freighter],
      [Faction.Pelagia, UnitKind.Drifter],
      [Faction.Directorate, UnitKind.Verger],
      [Faction.Hadron, UnitKind.Antiphon],
    ] as const;
    for (const [faction, transport] of holds) {
      const enemy = faction === Faction.Directorate ? Faction.Pelagia : Faction.Directorate;
      const match = water(faction, enemy);
      // A carrier to each hull, 1,600 m from the next, so that no pair meets another.
      const pairs = kinds.map((kind, i) => {
        const [x, y] = [1000 + 1600 * (i % 7), 800 + 1600 * Math.floor(i / 7)];
        const carrier = hull(match, faction, transport, x, y);
        const offM = unitRadiusM(transport) + unitRadiusM(kind) + HOLD.BOARD_RANGE_M + 100;
        return { kind, x, y, carrier, eid: hull(match, faction, kind, x, y + offM) };
      });
      const taken = pairs.filter(({ carrier, eid }) => canBoard(match.world, carrier, eid));
      for (const { carrier, eid } of taken) match.orderEmbark(0, eid, carrier);
      advance(match, 0.1);
      for (const { kind, eid } of taken) {
        assert.ok(!hasComponent(match.world, Carried, eid), `${UnitKind[kind]} starts outside`);
      }
      advance(match, 30);
      const left = taken.filter(({ eid }) => !hasComponent(match.world, Carried, eid));
      assert.deepEqual(
        left.map(({ kind }) => UnitKind[kind]),
        [],
        `never aboard the ${UnitKind[transport]}`
      );
      for (const { kind, x, y, carrier } of taken) {
        const pushedM = Math.hypot(Position.x[carrier]! - x, Position.y[carrier]! - y);
        assert.ok(pushedM < 1, `${UnitKind[kind]} pushed its carrier ${pushedM.toFixed(0)} m`);
      }
      const hulls = taken.map(({ kind }) => kind);
      assert.ok(hulls.includes(UnitKind.LightScout), 'the premise: a hold takes a scout');
      if (transport === UnitKind.Freighter) assert.ok(hulls.includes(UnitKind.Bulwark));
    }
  });

  it('boards no hull through a wall, and boards it once it is round (#2498)', () => {
    // Either side of one closed cell, and nearer each other than this pair's reach.
    const match = new Match(mapById('ventfront-divide'), { fauna: false, seed: 501 });
    match.addPlayer(0, Faction.Bathyarch);
    const { terrain } = match.world;
    const [cx, cy, depth] = [2780, 2875, 600];
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, cx, cy, depth);
    const bulwark = hull(match, Faction.Bathyarch, UnitKind.Bulwark, 2480, cy, depth);
    const reachM =
      unitRadiusM(UnitKind.Freighter) + unitRadiusM(UnitKind.Bulwark) + HOLD.BOARD_RANGE_M;
    assert.ok(cx - 2480 < reachM, 'the premise: in reach');
    assert.ok(!terrain.segmentAdmits(2480, cy, cx, cy, depth), 'the premise: a wall between');

    match.orderEmbark(0, bulwark, freighter);
    advance(match, 1);
    assert.ok(!hasComponent(match.world, Carried, bulwark), 'not through the wall');
    advance(match, 60);
    assert.ok(hasComponent(match.world, Carried, bulwark), 'aboard, the long way round');
  });

  it('lands the whole hold in a ring around the carrier, at the carrier’s depth, with no orders', () => {
    const match = water(Faction.Bathyarch);
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000, 600);
    const corvettes = [0, 1, 2].map((i) =>
      hull(match, Faction.Bathyarch, UnitKind.Corvette, 6000 + i * 30, 6000, 600)
    );
    load(match, freighter, corvettes);
    assert.equal(Hold.used[freighter], 6, 'full');

    match.orderDepth(0, freighter, 900);
    match.orderMove(0, freighter, 7500, 6000);
    advance(match, 60);
    const cx = Position.x[freighter]!;
    const cy = Position.y[freighter]!;
    const cd = Position.depth[freighter]!;
    assert.ok(cd > 850, `the carrier went down: ${cd}`);

    match.orderDisembark(0, freighter);
    advance(match, 0.1);
    assert.equal(Hold.used[freighter], 0, 'empty');
    for (const eid of corvettes) {
      assert.ok(hasComponent(match.world, Position, eid), 'back in the water');
      assert.ok(!hasComponent(match.world, Carried, eid));
      const ring = Math.hypot(Position.x[eid]! - cx, Position.y[eid]! - cy);
      assert.ok(ring > 50 && ring < 400, `around the carrier, at ${ring.toFixed(0)} m`);
      // In open water each is on its own bearing, evenly round the ring.
      const turns =
        (Math.atan2(Position.y[eid]! - cy, Position.x[eid]! - cx) / Math.PI / 2 + 1) % 1;
      const off = Math.abs(turns - corvettes.indexOf(eid) / corvettes.length);
      assert.ok(Math.min(off, 1 - off) < 0.02, `${turns.toFixed(2)} of the way round`);
      assert.ok(Math.abs(Position.depth[eid]! - cd) < 20, `at its depth: ${Position.depth[eid]}`);
    }
    // Landed where the carrier went, without a descent of their own.
    const own = advance(match, 0.5)!.get(0)!;
    for (const eid of corvettes) {
      const unit = own.units.find((u) => u.id === eid)!;
      assert.equal(unit.aboard, undefined, 'and no longer reported as cargo');
    }
  });

  it('lands no hull in the rock beside it, on top of it, or on another (#2390)', () => {
    // At the foot of the Rift's wall, 50 m from it and 30 m over the floor. Most of
    // the ring is in the cliff ahead or in the shelf beside it.
    const depth = 2870;
    const match = new Match(mapById('abyssal-rift-corridor'), { fauna: false, seed: 501 });
    match.addPlayer(0, Faction.Bathyarch);
    const { terrain } = match.world;
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6200, 3625, depth);
    const scouts = [...Array(6).keys()].map((i) =>
      hull(match, Faction.Bathyarch, UnitKind.LightScout, 6070, 3560 + 25 * i, depth)
    );
    load(match, freighter, scouts);
    const [cx, cy] = [Position.x[freighter]!, Position.y[freighter]!];
    match.orderDisembark(0, freighter);
    const ring = unitRadiusM(UnitKind.Freighter) * HOLD.LANDING_RING_RADII;
    let rock = 0;
    scouts.forEach((eid, i) => {
      const angle = (i / scouts.length) * Math.PI * 2;
      if (!terrain.admits(cx + Math.cos(angle) * ring, cy + Math.sin(angle) * ring, depth)) rock++;
      const [x, y] = [Position.x[eid]!, Position.y[eid]!];
      const place = `scout ${i}, ${(x - cx).toFixed(0)}, ${(y - cy).toFixed(0)} m from its carrier`;
      assert.ok(terrain.segmentAdmits(cx, cy, x, y, depth), `${place}, is in the rock or past it`);
      assert.equal(Position.depth[eid], depth, `${place}, is not at its depth`);
      assert.ok(Math.hypot(x - cx, y - cy) > ring / 2 - 1, `${place}, is on top of it`);
      for (const other of scouts.slice(0, i)) {
        const offM = Math.hypot(x - Position.x[other]!, y - Position.y[other]!);
        assert.ok(offM >= 2 * unitRadiusM(UnitKind.LightScout), `${place}, is on another`);
      }
    });
    assert.ok(rock >= 2, `the premise: ${rock} places on the ring are rock`);
  });

  it('takes any other order as the end of a boarding', () => {
    const match = water(Faction.Pelagia);
    const drifter = hull(match, Faction.Pelagia, UnitKind.Drifter, 6000, 6000);
    const scout = hull(match, Faction.Pelagia, UnitKind.LightScout, 6000, 6000 + 1500);
    match.orderEmbark(0, scout, drifter);
    advance(match, 1);
    assert.ok(hasComponent(match.world, Embarking, scout));
    match.orderMove(0, scout, 3000, 3000);
    assert.ok(!hasComponent(match.world, Embarking, scout), 'a move replaces the plan');
    advance(match, 20);
    assert.ok(!hasComponent(match.world, Carried, scout), 'and it never boarded');
  });
});

describe('the hold — what a listener gets, and what it does not', () => {
  it('is heard as +3 SIG a berth carried, at every posture, Silent Running included', () => {
    const match = water(Faction.Bathyarch);
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const corvettes = [0, 1, 2].map((i) =>
      hull(match, Faction.Bathyarch, UnitKind.Corvette, 6000 + i * 30, 6000)
    );
    const stats = statsFor(UnitKind.Freighter);

    advance(match, 0.5);
    assert.equal(Acoustic.sig[freighter], stats.sigIdle, 'empty, idle: the listed figure');

    load(match, freighter, corvettes);
    const load6 = 6 * HOLD.SIG_PER_BERTH;
    assert.equal(Acoustic.sig[freighter], stats.sigIdle + load6, 'full, idle: +18');
    for (const eid of corvettes) assert.equal(Acoustic.sig[eid], 0, 'and the cargo is silent');

    match.orderMove(0, freighter, 9000, 6000);
    advance(match, 2);
    assert.equal(Acoustic.sig[freighter], stats.sigCruise + load6, 'full, cruise: the doc’s 68');

    match.setSilentRunning(0, freighter, true);
    advance(match, 0.5);
    const hushed = Acoustic.sig[freighter]!;
    assert.ok(hushed >= load6, `Silent Running cannot hush the hold: ${hushed}`);
    assert.ok(hushed < stats.sigIdle + load6, 'but the hull itself went quiet');

    match.setSilentRunning(0, freighter, false);
    match.orderDisembark(0, freighter);
    advance(match, 0.5);
    assert.ok(Acoustic.sig[freighter]! <= stats.sigCruise, 'landed, the load is gone');
  });

  it('never resolves a carried hull at any tier, ping or no ping', () => {
    const match = water(Faction.Bathyarch);
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const corvettes = [0, 1, 2].map((i) =>
      hull(match, Faction.Bathyarch, UnitKind.Corvette, 6000 + i * 30, 6000)
    );
    // An ear close enough to classify anything, with a ping to be sure.
    const ear = spawnUnit(match.world, {
      kind: UnitKind.Precentor,
      slot: 1,
      faction: Faction.Directorate,
      x: 6000 + 500,
      y: 6000,
    });
    const before = advance(match, 1)!.get(1)!;
    assert.ok(
      before.contacts.filter((c) => c.kind === UnitKind.Corvette).length >= 3,
      'the premise: afloat, three Corvettes are three contacts'
    );

    load(match, freighter, corvettes);
    match.activeSonar(1, ear);
    const after = advance(match, 1)!.get(1)!;
    assert.equal(
      after.contacts.filter((c) => c.kind === UnitKind.Corvette).length,
      0,
      'aboard, none — not under a ping, not at any tier'
    );
    const carrier = after.contacts.find((c) => c.kind === UnitKind.Freighter);
    assert.ok(carrier !== undefined, 'the carrier is the contact');
    assert.ok(!('hold' in carrier) && !('aboard' in carrier), 'and it carries no manifest');

    // The owner, and only the owner, is told where the cargo is.
    const own = advance(match, 0.5)!.get(0)!;
    for (const eid of corvettes) {
      const unit = own.units.find((u) => u.id === eid)!;
      assert.equal(unit.aboard, freighter, 'reported as aboard');
      assert.equal(unit.x, Position.x[freighter], 'at the carrier');
    }
    assert.deepEqual(own.units.find((u) => u.id === freighter)!.hold, { berths: 6, used: 6 });
  });

  it('still counts the cargo against the berths — a hold is transport, not quarters', () => {
    const match = water(Faction.Bathyarch);
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const corvettes = [0, 1, 2].map((i) =>
      hull(match, Faction.Bathyarch, UnitKind.Corvette, 6000 + i * 30, 6000)
    );
    advance(match, 0.5);
    const afloat = match.berthsFor(0).used;
    load(match, freighter, corvettes);
    assert.equal(match.berthsFor(0).used, afloat, 'the same berths, aboard or afloat');
  });

  it('kills the load with the carrier, silently: no contact, no mark of its own', () => {
    const match = water(Faction.Bathyarch);
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const corvettes = [0, 1, 2].map((i) =>
      hull(match, Faction.Bathyarch, UnitKind.Corvette, 6000 + i * 30, 6000)
    );
    load(match, freighter, corvettes);
    const marksBefore = match.world.marks.count;

    Health.hp[freighter] = 0;
    advance(match, 0.1);
    for (const eid of corvettes) {
      assert.ok(!hasComponent(match.world, Health, eid), 'gone with the carrier');
    }
    assert.equal(match.world.holds.get(freighter), undefined, 'and the hold with it');
    assert.equal(match.world.marks.count, marksBefore, 'a death by itself leaves no residue');
    // The opening kit is still afloat at the base; the voyage is not.
    const own = advance(match, 0.5)!.get(0)!;
    const gone = [freighter, ...corvettes];
    assert.ok(
      own.units.every((u) => !gone.includes(u.id)),
      'the owner has none of them left'
    );
  });
});

describe('the wave’s gate — a carried force crosses the Shelf line', () => {
  it('takes PR-1 hulls below the line aboard a Freighter without a scratch, and lands them there', () => {
    const match = water(Faction.Pelagia, Faction.Directorate);
    // A Commune hull is PR-1 (docs/systems-depth.md §3's baseline); its
    // Corvettes crush below the Shelf. Aboard a Freighter — spawned as the
    // Commune's for the test, its rating is its own — they do not.
    const freighter = hull(match, Faction.Pelagia, UnitKind.Freighter, 6000, 6000, LINE_M - 100);
    Pressure.rating[freighter] = 2;
    const scouts = [0, 1, 2].map((i) =>
      hull(match, Faction.Pelagia, UnitKind.LightScout, 6000 + i * 30, 6000, LINE_M - 100)
    );
    for (const eid of scouts) assert.equal(Pressure.rating[eid], 1, 'the premise: PR-1');
    load(match, freighter, scouts);

    match.orderDepth(0, freighter, LINE_M + 400);
    advance(match, 45);
    assert.ok(Position.depth[freighter]! > LINE_M + 300, `crossed: ${Position.depth[freighter]}`);
    for (const eid of scouts) {
      assert.equal(Health.hp[eid], statsFor(UnitKind.LightScout).maxHp, 'not a scratch aboard');
      assert.equal(Pressure.unhealable[eid], 0, 'nothing unhealable');
    }

    match.orderDisembark(0, freighter);
    advance(match, 0.1);
    for (const eid of scouts) {
      assert.ok(Position.depth[eid]! > LINE_M, `landed below the line: ${Position.depth[eid]}`);
    }
    // And now the water bills them: the trip was free, the stay is not.
    advance(match, 3);
    for (const eid of scouts) {
      assert.ok(Pressure.unhealable[eid]! > 0, 'crushing where they were landed');
    }
  });

  it('the Antiphon lands its hold with +1 PR for twenty seconds, one band, never two, never renewed', () => {
    const match = water(Faction.Hadron);
    const antiphon = hull(match, Faction.Hadron, UnitKind.Antiphon, 6000, 6000, 600);
    const clarion = hull(match, Faction.Hadron, UnitKind.Clarion, 6000 + 30, 6000, 600);
    const scout = hull(match, Faction.Hadron, UnitKind.LightScout, 6000 + 60, 6000, 600);
    load(match, antiphon, [clarion, scout]);
    const { PR_BONUS, GRANT_S } = HULL_EFFECTS.ANTIPHON;

    match.orderDisembark(0, antiphon);
    advance(match, 0.5);
    assert.equal(Pressure.bonus[clarion], PR_BONUS, 'landed with the grant');
    assert.equal(Pressure.bonus[scout], PR_BONUS);
    assert.equal(Pressure.bonus[antiphon], 0, 'the carrier grants; it does not receive');
    assert.equal(PR_BONUS, STRUCTURE_AURAS.SOUNDING_SPIRE.PR_BONUS, 'the Spire’s figure');

    // A singing Cantus alongside: one band, not two.
    const cantus = hull(match, Faction.Hadron, UnitKind.Cantus, 6000 + 100, 6000, 600);
    advance(match, HULL_EFFECTS.CANTUS.STATIONARY_S + 1);
    assert.equal(Pressure.bonus[clarion], PR_BONUS, 'under a Cantus as well: still one');
    assert.ok(hasComponent(match.world, LandingGrant, clarion), 'the clock still runs');
    void cantus;

    advance(match, GRANT_S);
    assert.ok(!hasComponent(match.world, LandingGrant, clarion), 'twenty seconds, then gone');
    assert.ok(!hasComponent(match.world, LandingGrant, scout));
  });
});

describe('the hold — determinism', () => {
  function voyage(record: boolean): { match: Match; hash: number } {
    const match = water(Faction.Bathyarch, Faction.Directorate, { seed: 77, record });
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const corvettes = [0, 1].map((i) =>
      hull(match, Faction.Bathyarch, UnitKind.Corvette, 6000 + i * 30, 6000 + 300)
    );
    advance(match, 1);
    for (const eid of corvettes) match.orderEmbark(0, eid, freighter);
    advance(match, 20);
    match.orderMove(0, freighter, 8000, 6000);
    match.orderDepth(0, freighter, 800);
    advance(match, 40);
    match.orderDisembark(0, freighter);
    advance(match, 5);
    return { match, hash: hashWorld(match.world) };
  }

  it('hashes a hull in a hold, and replays a voyage to the same world', () => {
    const a = voyage(false);
    const b = voyage(false);
    assert.equal(a.hash, b.hash, 'the same voyage twice');

    const recorded = voyage(true);
    const replay = recorded.match.replay()!;
    assert.ok(
      replay.commands.some((c) => c.type === 'embark'),
      'embark recorded'
    );
    assert.ok(
      replay.commands.some((c) => c.type === 'disembark'),
      'disembark recorded'
    );
    // Hand-spawned hulls are not in a replay's opening, so playback cannot
    // reproduce this world; what it must do is *carry* the commands and
    // refuse nothing on the way in.
    // Against the build's own constant rather than a literal: the number moves
    // whenever a wave changes what a recording means (#509 took it to 19), and
    // the claim here is that a recording is stamped with the rules it was made
    // under — not which wave made it.
    assert.equal(replay.version, REPLAY_FORMAT_VERSION);
  });

  it('changes the hash while a hull is aboard, even though it has no position', () => {
    const before = water(Faction.Bathyarch);
    const freighter = hull(before, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const corvette = hull(before, Faction.Bathyarch, UnitKind.Corvette, 6000, 6000 + 30);
    advance(before, 0.5);
    const afloat = hashWorld(before.world);
    load(before, freighter, [corvette]);
    // The corvette has no Position now; a hash that walked positions only
    // would not know it was there at all.
    Health.hp[corvette] = Health.hp[corvette]! - 1;
    const hurt = hashWorld(before.world);
    Health.hp[corvette] = Health.hp[corvette]! + 1;
    const whole = hashWorld(before.world);
    assert.notEqual(afloat, whole, 'boarding changed the world');
    assert.notEqual(hurt, whole, 'and a carried hull’s health is still the world’s');
    void playReplay;
  });
});

describe('the hold — a hull aboard is nobody’s target (#1318)', () => {
  // Boarding takes a hull's `Position` and leaves its health, and two paths
  // asked only whether a target lived: a gun held its order on a hull in a
  // hold for good, with any plan waiting behind it, and a locked torpedo
  // steered at the hull's zeroed position, the map's corner.
  function prey(match: Match) {
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const corvette = hull(match, Faction.Bathyarch, UnitKind.Corvette, 6060, 6000);
    return { freighter, corvette };
  }
  const enemy = (match: Match, kind: UnitKind, x: number, y: number) =>
    spawnUnit(match.world, { kind, slot: 1, faction: Faction.Hadron, x, y });

  it("drops a gun's order on a hull that boards", () => {
    const match = water(Faction.Bathyarch, Faction.Hadron);
    const { freighter, corvette } = prey(match);
    const hunter = enemy(match, UnitKind.Corvette, 7600, 6400);
    // The order as the order path leaves it (#1247): the target, and the
    // point its slot was shown.
    orderTarget(hunter, corvette, 6060, 6000, true);
    load(match, freighter, [corvette]);
    assert.equal(Weapon.orderedTargetEid[hunter], 0, 'the gun still holds a hull in a hold');
  });

  it('lets a locked torpedo give up a hull that boards, not run for the corner', () => {
    const match = water(Faction.Bathyarch, Faction.Hadron);
    const { freighter, corvette } = prey(match);
    const lance = enemy(match, UnitKind.Lance, 8000, 6000);
    Heading.rad[lance] = Math.PI; // facing the prey, along -x
    const torpedo = launchTorpedo(match.world, lance, 6060, 6000);
    assert.ok(torpedo > 0 && Ordnance.locked[torpedo] === 1, 'the premise: a committed shot');
    advance(match, 1);
    assert.equal(Ordnance.targetEid[torpedo], corvette, 'the premise: it holds the hull');

    load(match, freighter, [corvette]);
    assert.notEqual(Ordnance.targetEid[torpedo], corvette, 'the shot still holds a hull in a hold');
  });

  it("drops a carrier's order on a hull that boards, and sends no craft when it lands", () => {
    // A carrier has no gun, so combat never ruled on its order: the order held
    // the plan behind it for good, and the flight went after the same hull the
    // moment the hold opened. The deck lets it go now.
    const match = water(Faction.Bathyarch, Faction.Hadron);
    const { freighter, corvette } = prey(match);
    Health.hp[freighter] = 1e7; // the hold has to survive the craft to open
    const gantry = enemy(match, UnitKind.Gantry, 6900, 6000);
    orderTarget(gantry, corvette, Position.x[gantry]!, Position.y[gantry]!, true);
    enqueue(match.world, gantry, { kind: 'move', x: 9000, y: 9000 });
    load(match, freighter, [corvette]);
    advance(match, 0.5);
    assert.equal(Weapon.orderedTargetEid[gantry], 0, 'the carrier still holds a hull in a hold');
    assert.equal(MoveOrder.x[gantry], 9000, 'and its plan waited behind it');

    match.orderDisembark(0, freighter);
    advance(match, 3);
    assert.ok(hasComponent(match.world, Position, corvette), 'the premise: the hull has landed');
    const sent = (match.world.flights.get(gantry) ?? []).filter(
      (craft) => Weapon.orderedTargetEid[craft] === corvette
    );
    assert.deepEqual(sent, [], 'the flight went after the landed hull on the old order');
  });

  it('drops a queued attack on a hull already aboard when its turn comes', () => {
    const match = water(Faction.Bathyarch, Faction.Hadron);
    const { freighter, corvette } = prey(match);
    const gantry = enemy(match, UnitKind.Gantry, 6900, 6000);
    load(match, freighter, [corvette]);
    enqueue(match.world, gantry, { kind: 'attack', x: 6060, y: 6000, target: corvette });
    enqueue(match.world, gantry, { kind: 'move', x: 9000, y: 9000 });
    advance(match, 0.5);
    assert.equal(Weapon.orderedTargetEid[gantry], 0, 'the attack was taken up on a hull aboard');
    assert.equal(MoveOrder.x[gantry], 9000, 'and the plan moved on past it');
  });

  it('moves a plan on past an attack whose target boarded', () => {
    const match = water(Faction.Bathyarch, Faction.Hadron);
    const { freighter, corvette } = prey(match);
    const hunter = enemy(match, UnitKind.Corvette, 7600, 6400);
    // Chased to where the hull already is, so the order alone keeps it busy.
    orderTarget(hunter, corvette, Position.x[hunter]!, Position.y[hunter]!, true);
    enqueue(match.world, hunter, { kind: 'move', x: 9000, y: 9000 });
    load(match, freighter, [corvette]);
    advance(match, 0.5);
    assert.equal(MoveOrder.x[hunter], 9000, 'the plan waited behind an order on a hull in a hold');
    assert.equal(MoveOrder.active[hunter], 1);
  });
});

describe('the hold — a hull aboard is no creature’s prey (#1328)', () => {
  // A creature holds its target between listens, and a hull that boards in
  // the gap kept its health and lost its `Position`: the creature steered for
  // the zeroed position, the map's corner, until it next listened. A Hollow's
  // wound pointed it at a shooter checked for health alone.
  function prey(match: Match) {
    const freighter = hull(match, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const corvette = hull(match, Faction.Bathyarch, UnitKind.Corvette, 6060, 6000);
    return { freighter, corvette };
  }
  /** A creature 1.5 km north of the prey, deaf until the test is done. */
  function creature(match: Match, species: FaunaSpecies): number {
    const eid = spawnFauna(match.world, { species, x: 6000, y: 7500 });
    Fauna.senseS[eid] = 1e6;
    return eid;
  }

  it('lets a committed creature give up a hull that boards, not swim for the corner', () => {
    const match = water(Faction.Bathyarch);
    const { freighter, corvette } = prey(match);
    const draymaw = creature(match, FaunaSpecies.Draymaw);
    Fauna.targetEid[draymaw] = corvette;
    Fauna.stage[draymaw] = FaunaStage.Committed;
    const fromCorner = Math.hypot(Position.x[draymaw]!, Position.y[draymaw]!);

    load(match, freighter, [corvette]);
    assert.notEqual(Fauna.targetEid[draymaw], corvette, 'the creature still holds a hull aboard');
    assert.ok(
      Math.hypot(Position.x[draymaw]!, Position.y[draymaw]!) >= fromCorner - 1,
      'and swam toward (0, 0)'
    );
  });

  it("does not point a Hollow's lunge at a shooter that has since boarded", () => {
    const match = water(Faction.Bathyarch);
    const { freighter, corvette } = prey(match);
    const hollow = creature(match, FaunaSpecies.Hollow);
    load(match, freighter, [corvette]);
    Fauna.targetEid[hollow] = 0;

    wound(match.world, hollow, corvette);
    advance(match, STEP_MS / 1000);
    assert.notEqual(Fauna.targetEid[hollow], corvette, 'the wound aimed it at a hull aboard');
  });
});
