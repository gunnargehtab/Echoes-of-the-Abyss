/**
 * The flight — docs/systems-combat.md §15, docs/units.md "The carriers"
 * (wave 8 of docs/roster-plan.md, #838).
 *
 * The four carriers and the mechanism they share, held to §15's own sentences:
 * a deck opens on an enemy inside the tether and is heard doing it; a craft is
 * launched into the band its carrier holds and never leaves it; the flight
 * takes the carrier's target, is recalled at the tether, expires on its own
 * cell, and dies with the hull that guides it. Plus the two refusals that make
 * it a carrier rather than a squadron: a craft takes no order, and a deck does
 * not fit in a hold.
 *
 * Observations are taken from the components, because every claim here is
 * about the world rather than about what a player is told — with one
 * exception, the launch transient, which is a claim about what the water
 * carries and is read off the carrier's live SIG.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hasComponent } from 'bitecs';
import {
  DEPTH,
  FLIGHT,
  Faction,
  SIM,
  UnitKind,
  statsFor,
  unitRadiusM,
  type EchoSnapshot,
  type UnitStats,
} from '@echoes/shared';
import { mapById } from '../src/sim/maps/index.ts';
import { Match } from '../src/sim/match.ts';
import { spawnUnit } from '../src/sim/world.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { hashWorld } from '../src/sim/stateHash.ts';
import {
  Acoustic,
  Craft,
  Flightdeck,
  Health,
  Heading,
  MoveOrder,
  Position,
  SilentRunning,
  Unit,
  Weapon,
} from '../src/sim/components.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;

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
function water(faction: Faction, enemy = Faction.Directorate, seed = 838): Match {
  const match = new Match(undefined, {
    fauna: false,
    seed,
    terrain: new Terrain(12000, 12000, 250, { floorM: 3200 }),
  });
  match.addPlayer(0, faction);
  match.addPlayer(1, enemy);
  return match;
}

function hull(
  match: Match,
  slot: number,
  faction: Faction,
  kind: UnitKind,
  x: number,
  y: number,
  depth?: number
): number {
  return spawnUnit(match.world, {
    kind,
    slot,
    faction,
    x,
    y,
    ...(depth !== undefined ? { depth } : {}),
  });
}

/** The craft this carrier has in the water, read off the world rather than a component. */
function flightOf(match: Match, carrier: number): number[] {
  return [...(match.world.flights.get(carrier) ?? [])];
}

/** The handle slot 0 holds for `eid`, once the Echo pass has resolved it. */
function handleFor(match: Match, eid: number, seconds = 4): number {
  let handle = 0;
  const steps = Math.ceil((seconds * 1000) / STEP_MS);
  for (let i = 0; i < steps && handle === 0; i++) {
    const out = match.update(STEP_MS);
    const snapshot = out?.get(0);
    if (snapshot === undefined) continue;
    for (const contact of snapshot.contacts) {
      if (match.echo.entityForHandle(0, contact.id) === eid) handle = contact.id;
    }
  }
  return handle;
}

/** Every carrier in the roster, with its deck — the table these tests walk. */
const CARRIERS: readonly UnitStats[] = Object.values(UnitKind)
  .filter((k): k is UnitKind => typeof k === 'number')
  .map((kind) => statsFor(kind))
  .filter((stats) => stats.flight !== undefined);

describe('the deck — when a carrier launches, and what it costs to', () => {
  it('opens on an enemy inside the tether and not before', () => {
    const match = water(Faction.Bathyarch);
    const gantry = hull(match, 0, Faction.Bathyarch, UnitKind.Gantry, 6000, 6000);
    const far = hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000, 6000 + 2400);

    advance(match, 6);
    assert.equal(flightOf(match, gantry).length, 0, 'nothing to launch at yet');
    assert.equal(
      Flightdeck.aboard[gantry],
      statsFor(UnitKind.Gantry).flight!.capacity,
      'and the deck left the yard full'
    );

    // Inside the tether. One craft, then the next after the interval — a deck
    // is not a volley (§15).
    Position.y[far] = 6000 + FLIGHT.TETHER_M - 200;
    advance(match, 0.5);
    assert.equal(flightOf(match, gantry).length, 1, 'one away');
    advance(match, FLIGHT.LAUNCH_INTERVAL_S - 1);
    assert.equal(flightOf(match, gantry).length, 1, 'and the deck waits its interval');
    advance(match, 1.5);
    assert.equal(flightOf(match, gantry).length, 2, 'then the second');

    // Capacity counts the water and the shed together, so a full flight is
    // the end of it however long the fight lasts.
    advance(match, 20);
    assert.equal(flightOf(match, gantry).length, 2, 'and the deck is empty');
    assert.equal(Flightdeck.aboard[gantry], 0);
  });

  it('is heard opening, on the hull and never on the craft', () => {
    const match = water(Faction.Pelagia);
    const rootstock = hull(match, 0, Faction.Pelagia, UnitKind.Rootstock, 6000, 6000);
    hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000, 6000 + 1100);
    const quiet = statsFor(UnitKind.Rootstock).sigIdle;

    advance(match, 0.5);
    const craft = flightOf(match, rootstock);
    assert.equal(craft.length, 1, 'a craft is away');
    assert.ok(
      Acoustic.sig[rootstock]! >= quiet + FLIGHT.LAUNCH_SIG - 1,
      `the deck opening is +${FLIGHT.LAUNCH_SIG} on the hull, and it read ${Acoustic.sig[rootstock]}`
    );
    assert.ok(
      Acoustic.sig[craft[0]!]! <= statsFor(UnitKind.Runner).sigCruise + 1,
      'and nothing of it is on the craft'
    );

    // The transient is transient: the hull is back to what it is doing. Past
    // the deck's own capacity first — every launch spikes, so the hull is not
    // quiet again until it has nothing left to launch.
    advance(match, statsFor(UnitKind.Rootstock).flight!.capacity * FLIGHT.LAUNCH_INTERVAL_S + 12);
    assert.ok(Acoustic.sig[rootstock]! < quiet + FLIGHT.LAUNCH_SIG, 'the deck is shut again');
  });

  it('keeps a silent carrier’s deck shut unless the player orders the attack', () => {
    const match = water(Faction.Bathyarch);
    const gantry = hull(match, 0, Faction.Bathyarch, UnitKind.Gantry, 6000, 6000);
    const enemy = hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000, 6000 + 1100);
    match.setSilentRunning(0, gantry, true);

    advance(match, 8);
    assert.equal(SilentRunning.active[gantry], 1, 'still silent');
    assert.equal(flightOf(match, gantry).length, 0, 'a silent hull volunteers nothing');

    // An order overrides it, as an order always does — and the launch breaks
    // the silence, exactly as an ordered shot would.
    const handle = handleFor(match, enemy);
    assert.notEqual(handle, 0, 'the Corvette resolved');
    match.orderAttackContact(0, gantry, handle);
    advance(match, 1);
    assert.equal(flightOf(match, gantry).length, 1, 'ordered, the deck opens');
    assert.equal(SilentRunning.active[gantry], 0, 'and the silence is spent');
  });

  it('refuses the Offertory a launch at anything it is not facing', () => {
    const match = water(Faction.Hadron);
    const offertory = hull(match, 0, Faction.Hadron, UnitKind.Offertory, 6000, 6000);
    // Astern: the hull faces due east (+x) by default, and the enemy is west.
    const enemy = hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000 - 700, 6000);

    advance(match, 6);
    assert.equal(flightOf(match, offertory).length, 0, 'the cone refuses a bearing astern');

    // Turn the hull onto it. The arc it launches through is the arc it is
    // loudest in, which is the trade the hull is for.
    Heading.rad[offertory] = Math.PI;
    advance(match, 1);
    assert.equal(flightOf(match, offertory).length, 1, 'facing it, the deck opens');
    assert.ok(Position.x[enemy]! < Position.x[offertory]!, 'and the enemy is where it was');
  });

  it('rebuilds a craft it lost, on the deck’s own clock', () => {
    const match = water(Faction.Pelagia);
    const rootstock = hull(match, 0, Faction.Pelagia, UnitKind.Rootstock, 6000, 6000);
    hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000, 6000 + 1100);
    const deck = statsFor(UnitKind.Rootstock).flight!;

    advance(match, deck.capacity * FLIGHT.LAUNCH_INTERVAL_S + 2);
    assert.equal(flightOf(match, rootstock).length, deck.capacity, 'the whole flight is out');
    assert.equal(Flightdeck.aboard[rootstock], 0, 'and the shed is empty');

    // Kill one. The deck is short, so the clock starts — and only then.
    const lost = flightOf(match, rootstock)[0]!;
    Health.hp[lost] = 0;
    advance(match, 0.5);
    assert.ok(!hasComponent(match.world, Unit, lost), 'the craft is gone');
    assert.equal(Flightdeck.aboard[rootstock], 0, 'and the replacement is not free');

    advance(match, deck.rebuildS + 1);
    assert.equal(
      flightOf(match, rootstock).length + Flightdeck.aboard[rootstock]!,
      deck.capacity,
      'the deck is back at capacity, in the water or in the shed'
    );
  });
});

describe('the craft — the three bounds §15 puts on one', () => {
  it('holds the band it was launched into, and takes no depth order', () => {
    const match = water(Faction.Directorate, Faction.Bathyarch);
    const deep = 2400;
    const succentor = hull(match, 0, Faction.Directorate, UnitKind.Succentor, 6000, 6000, deep);
    hull(match, 1, Faction.Bathyarch, UnitKind.Corvette, 6000, 6600, deep);

    advance(match, 1);
    const treble = flightOf(match, succentor)[0]!;
    assert.ok(treble !== undefined, 'a Treble is away');
    assert.equal(Position.depth[treble], deep, 'launched into its carrier’s band');

    // A craft has no depth drive, so the order is refused outright — the same
    // refusal a hull in a hold gets, and from the same gate.
    assert.equal(match.orderDepth(0, treble, 300), false, 'and refuses the column');
    advance(match, 10);
    assert.equal(Position.depth[treble], deep, 'still where it was launched');
    // Nor does a move onto the ground, which is how a hull is told to follow
    // the floor since #1132: `owns` refuses a craft before either half runs.
    match.orderMove(0, treble, 6000, 6000, false, DEPTH.MAX_M);
    advance(match, 10);
    assert.equal(Position.depth[treble], deep, 'and the floor, too');
  });

  it('takes the carrier’s ordered target, and nothing of its own', () => {
    const match = water(Faction.Bathyarch);
    const gantry = hull(match, 0, Faction.Bathyarch, UnitKind.Gantry, 6000, 6000);
    const enemy = hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000, 6000 + 900);

    const handle = handleFor(match, enemy);
    assert.notEqual(handle, 0, 'the Corvette resolved');
    match.orderAttackContact(0, gantry, handle);
    advance(match, FLIGHT.LAUNCH_INTERVAL_S + 2);

    const craft = flightOf(match, gantry);
    assert.ok(craft.length >= 1, 'the flight is away');
    for (const eid of craft) {
      assert.equal(Weapon.orderedTargetEid[eid], enemy, 'every craft holds the carrier’s target');
    }
    // And the carrier itself never fires: the deck is fire control, the hull
    // has no gun, and the damage on the board is the flight's.
    const before = Health.hp[enemy]!;
    advance(match, 12);
    assert.ok(Health.hp[enemy]! < before, 'the flight is shooting');
    assert.equal(statsFor(UnitKind.Gantry).attackDamage, 0, 'and the carrier has nothing to');
  });

  it('is recalled at the tether', () => {
    const match = water(Faction.Bathyarch);
    const gantry = hull(match, 0, Faction.Bathyarch, UnitKind.Gantry, 6000, 6000);
    hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000, 6600);

    advance(match, 1);
    const spark = flightOf(match, gantry)[0]!;
    // Put it outside the tether the only way a test can: a craft takes no
    // order, so the water is moved rather than the craft.
    Position.x[spark] = Position.x[gantry]! + FLIGHT.TETHER_M + 400;
    advance(match, 0.2);

    assert.equal(Weapon.orderedTargetEid[spark], 0, 'it drops what it was doing');
    assert.equal(MoveOrder.active[spark], 1, 'and is coming back');
    const wasX = Position.x[spark]!;
    advance(match, 6);
    assert.ok(Position.x[spark]! < wasX, 'closing on its carrier');
  });

  it('runs out of cell and stops, and nobody is credited for it', () => {
    const match = water(Faction.Pelagia);
    const rootstock = hull(match, 0, Faction.Pelagia, UnitKind.Rootstock, 6000, 6000);
    hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000, 6000 + 1100);

    advance(match, 1);
    const runner = flightOf(match, rootstock)[0]!;
    assert.ok(
      Craft.enduranceRemainingS[runner]! > FLIGHT.ENDURANCE_S - 2,
      'a full cell at launch, less the second it has been flying'
    );

    // Wound the cell rather than waiting two minutes of wall clock: the claim
    // is what happens at zero, and the countdown is one subtraction a tick.
    Craft.enduranceRemainingS[runner] = 0.2;
    const marksBefore = match.world.marks.count;
    advance(match, 0.5);
    assert.ok(!hasComponent(match.world, Unit, runner), 'the craft is gone');
    assert.equal(
      match.world.marks.count,
      marksBefore,
      'and nothing about it was written into the water'
    );
  });

  it('tells its owner which carrier launched each craft', () => {
    // docs/ui-ux.md §9 (#2495): a click on a craft picks its carrier, and two
    // decks of a class are in the water, so the kind does not say which. A
    // kilometre apart, and both inside their tethers of the one enemy.
    for (const carrier of CARRIERS) {
      const faction = carrier.faction!;
      const enemy = faction === Faction.Directorate ? Faction.Bathyarch : Faction.Directorate;
      const match = water(faction, enemy);
      const decks = [5500, 6500].map((x) => hull(match, 0, faction, carrier.kind, x, 6000));
      hull(match, 1, enemy, UnitKind.Corvette, 6000, 6600);
      // The Offertory launches only into its bow's cone.
      for (const eid of decks) {
        Heading.rad[eid] = Math.atan2(6600 - Position.y[eid]!, 6000 - Position.x[eid]!);
      }
      const seen = advance(match, 3)!;
      const { units } = seen.get(0)!;
      const craft = units.filter((unit) => unit.kind === carrier.flight!.craft);
      assert.deepEqual(
        [...new Set(craft.map((unit) => unit.launchedBy))].sort((a, b) => a! - b!),
        decks,
        `${carrier.name}: both decks opened, and each is named`
      );
      for (const unit of units) {
        const owner = decks.find((eid) => flightOf(match, eid).includes(unit.id));
        assert.equal(unit.launchedBy, owner, `${statsFor(unit.kind).name} ${unit.id}`);
      }
      // The enemy is told nothing of it (docs/systems-echo.md §3).
      assert.ok(!JSON.stringify(seen.get(1)!.contacts).includes('launchedBy'));
    }
  });

  it('takes no order of its own, whoever gives it', () => {
    const match = water(Faction.Bathyarch);
    const gantry = hull(match, 0, Faction.Bathyarch, UnitKind.Gantry, 6000, 6000);
    const enemy = hull(match, 1, Faction.Directorate, UnitKind.Corvette, 6000, 6600);
    advance(match, 1);
    const spark = flightOf(match, gantry)[0]!;

    const handle = handleFor(match, enemy);
    match.orderMove(0, spark, 9000, 9000);
    assert.notEqual(MoveOrder.x[spark], 9000, 'a craft is not steered by the player');
    match.orderAttackMove(0, spark, 9000, 9000);
    assert.notEqual(MoveOrder.x[spark], 9000, 'nor attack-moved');
    match.orderHold(0, spark, true);
    match.setSilentRunning(0, spark, true);
    assert.equal(SilentRunning.active[spark], 0, 'nor hushed');
    if (handle !== 0) {
      Weapon.orderedTargetEid[spark] = 0;
      match.orderAttackContact(0, spark, handle);
      assert.equal(Weapon.orderedTargetEid[spark], 0, 'nor aimed');
    }
  });
});

describe('the flight and its carrier', () => {
  it('dies with it, on the tick it dies', () => {
    const match = water(Faction.Directorate, Faction.Bathyarch);
    const succentor = hull(match, 0, Faction.Directorate, UnitKind.Succentor, 6000, 6000);
    hull(match, 1, Faction.Bathyarch, UnitKind.Corvette, 6000, 6000 + 1100);

    advance(match, 3 * FLIGHT.LAUNCH_INTERVAL_S);
    const flight = flightOf(match, succentor);
    assert.ok(flight.length >= 2, 'a flight is in the water');

    Health.hp[succentor] = 0;
    advance(match, 1 / SIM.TICK_HZ);
    assert.ok(!hasComponent(match.world, Unit, succentor), 'the carrier is gone');
    for (const eid of flight) {
      assert.ok(!hasComponent(match.world, Unit, eid), 'and its flight went with it');
    }
    assert.equal(match.world.flights.get(succentor), undefined, 'and the list went too');
  });

  it('cannot be put in a hold — a deck does not fit in one', () => {
    const match = water(Faction.Bathyarch);
    const freighter = hull(match, 0, Faction.Bathyarch, UnitKind.Freighter, 6000, 6000);
    const gantry = hull(match, 0, Faction.Bathyarch, UnitKind.Gantry, 6000, 6100);

    match.orderEmbark(0, gantry, freighter);
    advance(match, 8);
    assert.ok(hasComponent(match.world, Position, gantry), 'the carrier is still in the water');
  });

  /**
   * One carrier ordered onto a Corvette 1,000 m out on `bearing`, plus
   * `sideways` metres across that line. Held in place, or with `crossing`
   * sent 600 m across the line instead.
   *
   * Reads the three things #863 is about: how far the carrier was moved, the
   * deepest any of its own craft ever sat inside it, and whether the craft on
   * its second station got round it to the target.
   */
  function flown(
    carrier: UnitStats,
    bearing: number,
    sideways: number,
    crossing = false
  ): { drift: number; deepest: number; launched: boolean; roundIt: boolean } {
    const faction = carrier.faction!;
    const enemyFaction = faction === Faction.Bathyarch ? Faction.Pelagia : Faction.Bathyarch;
    const match = water(faction, enemyFaction);
    const eid = hull(match, 0, faction, carrier.kind, 6000, 6000);
    const across = { x: -Math.sin(bearing), y: Math.cos(bearing) };
    const enemy = hull(
      match,
      1,
      enemyFaction,
      UnitKind.Corvette,
      6000 + Math.cos(bearing) * 1000 + across.x * sideways,
      6000 + Math.sin(bearing) * 1000 + across.y * sideways
    );
    if (crossing) match.orderMove(0, eid, 6000 + across.x * 600, 6000 + across.y * 600);
    else match.orderHold(0, eid, true);
    const handle = handleFor(match, enemy);
    assert.notEqual(handle, 0, `${carrier.name}: the Corvette resolved`);
    match.orderAttackContact(0, eid, handle);

    const clear = unitRadiusM(carrier.kind) + unitRadiusM(carrier.flight!.craft);
    const gap = (a: number): number =>
      Math.hypot(Position.x[enemy]! - Position.x[a]!, Position.y[enemy]! - Position.y[a]!);
    let second = 0;
    let roundIt = false;
    let drift = 0;
    let deepest = 0;
    for (let i = 0; i < SIM.TICK_HZ * 20; i++) {
      match.update(STEP_MS);
      drift = Math.max(drift, Math.hypot(Position.x[eid]! - 6000, Position.y[eid]! - 6000));
      for (const craft of flightOf(match, eid)) {
        const d = Math.hypot(
          Position.x[craft]! - Position.x[eid]!,
          Position.y[craft]! - Position.y[eid]!
        );
        deepest = Math.max(deepest, clear - d);
        if (second === 0 && Craft.station[craft] === 1) second = craft;
      }
      if (second !== 0 && hasComponent(match.world, Position, second) && gap(second) < gap(eid)) {
        roundIt = true;
      }
    }
    return { drift, deepest, launched: second !== 0, roundIt };
  }

  it('goes round its carrier to the target, and never moves it (#863)', () => {
    // Before #863 a craft launched astern chased straight through, and
    // separation — which moves both hulls of an overlapping pair — shoved the
    // carrier along the craft's course: an Offertory holding 993 m off a
    // Cruiser was pushed inside the 900 m gun and sunk. §15's carrier is a
    // kilometre away and quiet.
    //
    // Every carrier, holding position, with its target on the bearing
    // exactly opposite its second station — so its second craft is launched
    // astern with the target on the far side of the hull that launched it.
    // Dead in line is the one geometry with no side to slide to; 40 m off it
    // is the issue's second case, where the craft slid past on its own but
    // nudged the carrier on the way.
    for (const carrier of CARRIERS) {
      const bearing = (1 / carrier.flight!.capacity) * Math.PI * 2 + Math.PI;
      for (const sideways of [0, 40, -40]) {
        const at = `${carrier.name}, ${sideways} m off the line`;
        const run = flown(carrier, bearing, sideways);
        assert.ok(run.launched, `${at}: a craft was launched astern`);
        assert.ok(run.drift < 1, `${at}: the carrier did not move (${run.drift.toFixed(1)} m)`);
        assert.ok(run.roundIt, `${at}: and the craft got round it to the target`);
      }
    }
  });

  it('never sits inside its carrier when the carrier is the one under way (#863)', () => {
    // Steering round a carrier is the craft's half. The carrier's half is a
    // carrier driving across its own flight's course, where only separation
    // decides who moves: the craft does, always, and in one step. Leftover
    // overlap is under 0.5 mm, the f32 spacing at x = 6,000; the centimetre is
    // margin over that, not room for a slow push.
    //
    // Every bearing, because which ones meet depends on speeds and stations:
    // before this rule, 8 to 14 of these 24 bearings per carrier overlapped by
    // 0.55–1.10 m. Not the Offertory: its deck opens only on what its bow
    // faces (§15), and a hull driving across the line faces neither end of it.
    for (const carrier of CARRIERS.filter((c) => c.flight!.coneGatedLaunch !== true)) {
      for (let degrees = 0; degrees < 360; degrees += 15) {
        const at = `${carrier.name}, bearing ${degrees}`;
        const run = flown(carrier, (degrees * Math.PI) / 180, 0, true);
        assert.ok(run.drift > 500, `${at}: the carrier went across (${run.drift.toFixed(0)} m)`);
        assert.ok(
          run.deepest < 0.01,
          `${at}: no craft sat inside it (deepest ${run.deepest.toFixed(3)} m)`
        );
      }
    }
  });

  it('comes to its station though a hull lies there, and may return fire (#2547)', () => {
    // Held beside a parked Freighter it was under way for good, and a craft under way does not
    // answer what is near it (`flightSystem`).
    const match = water(Faction.Bathyarch);
    const eid = hull(match, 0, Faction.Bathyarch, UnitKind.Gantry, 6000, 6000);
    const enemy = hull(match, 1, Faction.Directorate, UnitKind.Harvester, 6700, 6000);
    Health.hp[enemy] = 1e9;
    hull(match, 0, Faction.Bathyarch, UnitKind.Freighter, 6260, 6000);
    advance(match, 20);
    const flight = flightOf(match, eid);
    assert.ok(flight.length > 0, 'the premise: it has craft out');
    const free = new Set<number>();
    for (let tick = 0; tick < 20 * SIM.TICK_HZ; tick++) {
      match.update(STEP_MS);
      for (const craft of flight) if (!MoveOrder.active[craft]) free.add(craft);
    }
    assert.equal(free.size, flight.length, 'one was under way all of 20 s');
  });

  it('and hardly moves one that lies by its station, which it can hold about (#2547)', () => {
    const match = water(Faction.Bathyarch);
    hull(match, 0, Faction.Bathyarch, UnitKind.Gantry, 6000, 6000);
    const enemy = hull(match, 1, Faction.Directorate, UnitKind.Harvester, 6700, 6000);
    Health.hp[enemy] = 1e9;
    const eid = hull(match, 0, Faction.Bathyarch, UnitKind.Freighter, 6220, 6000);
    advance(match, 40);
    // Launched about the carrier, a craft begins inside it, and the two part.
    const movedM = Math.hypot(Position.x[eid]! - 6220, Position.y[eid]! - 6000);
    assert.ok(movedM < 20, `it was moved ${movedM.toFixed(0)} m`);
  });

  it('leaves the same fingerprint twice, flight and all', () => {
    // A launch ring taken from a random bearing would pass every test above
    // and diverge a replay, which is the failure `stateHash` exists to catch.
    const run = (): number => {
      const match = water(Faction.Hadron, Faction.Bathyarch, 4242);
      const offertory = hull(match, 0, Faction.Hadron, UnitKind.Offertory, 6000, 6000);
      hull(match, 1, Faction.Bathyarch, UnitKind.Corvette, 6000 + 600, 6000);
      hull(match, 0, Faction.Hadron, UnitKind.Clarion, 6000, 6200);
      void offertory;
      advance(match, 25);
      return hashWorld(match.world);
    };
    assert.equal(run(), run(), 'two runs of one match must agree bit for bit');
  });
});

describe('every carrier in the roster', () => {
  it('launches its own craft, at its own depth, and charges nothing for it', () => {
    // The table walk: whatever a later wave adds to the Carrier row, it does
    // these four things or it is not a carrier.
    for (const carrier of CARRIERS) {
      const faction = carrier.faction!;
      const match = water(
        faction,
        faction === Faction.Bathyarch ? Faction.Pelagia : Faction.Bathyarch
      );
      const eid = hull(match, 0, faction, carrier.kind, 6000, 6000, 900);
      const enemy = hull(
        match,
        1,
        faction === Faction.Bathyarch ? Faction.Pelagia : Faction.Bathyarch,
        UnitKind.Corvette,
        6000 + 1100,
        6000,
        900
      );
      void enemy;
      const berthsBefore = match.berthsFor(0).used;
      advance(match, 2);

      const flight = flightOf(match, eid);
      assert.equal(flight.length, 1, `${carrier.name} launched one craft`);
      const craft = flight[0]!;
      assert.equal(Unit.kind[craft], carrier.flight!.craft, `${carrier.name} launched its own`);
      assert.equal(Position.depth[craft], 900, `${carrier.name}'s craft holds the band`);
      assert.equal(
        match.berthsFor(0).used,
        berthsBefore,
        `${carrier.name}'s flight was charged when the hull was, and not again`
      );
    }
  });
});

describe('a deck beside a wall (#2390)', () => {
  // A craft has no depth drive, but the ground lifts what stands in it, and a craft
  // still under way opens fire on nothing of its own.
  for (const [where, mapId, x, y, depth, facing] of [
    ['50 m off a cliff', 'abyssal-rift-corridor', 6200, 3625, 600, Math.PI],
    ['hard in a corner of two walls', 'kelp-labyrinth', 5255, 5745, 600, -Math.PI / 4],
    ['at a wall by the map’s edge', 'kelp-labyrinth', 1756, 125, 1770, 0],
    [
      'with open water on one side at the launch and the other at station',
      'ventfront-divide',
      5500.4,
      5195.6,
      600,
      0,
    ],
  ] as const) {
    it(`launches no craft into the rock, and each comes to its station: ${where}`, () => {
      for (const carrier of CARRIERS) {
        const faction = carrier.faction!;
        const enemy = faction === Faction.Bathyarch ? Faction.Pelagia : Faction.Bathyarch;
        const match = new Match(mapById(mapId), { fauna: false, seed: 838 });
        match.addPlayer(0, faction);
        match.addPlayer(1, enemy);
        const eid = hull(match, 0, faction, carrier.kind, x, y, depth);
        // Facing its enemy, for the one deck that opens only ahead of its hull.
        Heading.rad[eid] = facing;
        const foe = [x + Math.cos(facing) * 1000, y + Math.sin(facing) * 1000] as const;
        hull(match, 1, enemy, UnitKind.Corvette, ...foe, depth);
        const { terrain } = match.world;
        let launched = 0;
        const seconds = FLIGHT.LAUNCH_INTERVAL_S * carrier.flight!.capacity + 10;
        for (let step = 0; step < seconds * SIM.TICK_HZ; step++) {
          match.update(STEP_MS);
          for (const craft of flightOf(match, eid).slice(launched)) {
            launched++;
            const [cx, cy] = [Position.x[craft]!, Position.y[craft]!];
            const which = `${carrier.name}'s craft ${launched} at ${cx.toFixed(0)}, ${cy.toFixed(0)}`;
            assert.ok(terrain.admits(cx, cy, depth), `${which} was launched into the rock`);
          }
        }
        assert.equal(launched, carrier.flight!.capacity, `the premise: ${carrier.name}'s deck`);
        flightOf(match, eid).forEach((craft, i) => {
          const [cx, cy] = [Position.x[craft]!, Position.y[craft]!];
          const which = `${carrier.name}'s craft ${i + 1} at ${cx.toFixed(0)}, ${cy.toFixed(0)}`;
          assert.equal(Position.depth[craft], depth, `${which} left its band`);
          assert.ok(terrain.admits(cx, cy, depth), `${which} is in the rock`);
          assert.equal(MoveOrder.active[craft], 0, `${which} never came to its station`);
        });
      }
    });
  }

  it('comes round to its stations when the carrier drives up to a wall with its craft out', () => {
    // The deck is emptied in open water, and then the carrier is sent up to the wall. A
    // station turns across it from its craft there, and one way round is rock.
    for (const [mapId, kind, from, to] of [
      ['ventfront-divide', UnitKind.Offertory, [3025, 3859], [2674, 3367]],
    ] as const) {
      const faction = statsFor(kind).faction!;
      const enemy = faction === Faction.Bathyarch ? Faction.Pelagia : Faction.Bathyarch;
      const match = new Match(mapById(mapId), { fauna: false, seed: 838 });
      match.addPlayer(0, faction);
      match.addPlayer(1, enemy);
      const eid = hull(match, 0, faction, kind, ...from, 600);
      const foe = hull(match, 1, enemy, UnitKind.Corvette, from[0], from[1] + 700, 600);
      Heading.rad[eid] = Math.PI / 2;
      advance(match, FLIGHT.LAUNCH_INTERVAL_S * statsFor(kind).flight!.capacity + 1);
      const flight = flightOf(match, eid);
      assert.equal(
        flight.length,
        statsFor(kind).flight!.capacity,
        'the premise: the deck is empty'
      );
      // Nothing left to chase: stations are the subject.
      Position.x[foe] = 200;
      Position.y[foe] = 7800;
      match.orderMove(0, eid, ...to);
      advance(match, 75);
      for (const craft of flight) {
        const [dx, dy] = [
          Position.x[craft]! - Position.x[eid]!,
          Position.y[craft]! - Position.y[eid]!,
        ];
        const which = `a craft ${dx.toFixed(0)}, ${dy.toFixed(0)} m off its carrier`;
        assert.equal(MoveOrder.active[craft], 0, `${which} never came to its station`);
      }
    }
  });

  // Rock or the map's edge beside a carrier, on the way its craft go round it. In the last
  // both ways are open, and the first turn of the route is now on one side, now on the other.
  for (const [where, map, from, at] of [
    ['along a wall', 'abyssal-rift-corridor', [6820.2, 2182.1], [6787.7, 3039.1]],
    ['along the map’s edge', undefined, [40, 6000], [40, 6900]],
    ['past a corner of rock', 'ventfront-divide', [4317.8, 6253.5], [4246, 5360]],
    ['to the back of a wall, past its end', 'ventfront-divide', [2775, 5228.5], [1834.6, 5197.7]],
    ['either way', 'ventfront-divide', [2328.5, 2897.2], [2183.5, 3776.6]],
    // Its own Bastion is beside it, and a craft was held between the two (#2399).
    ['past a building', 'ventfront-divide', [947, 1321], [947, 821]],
  ] as const) {
    it(`sends every craft at its target, round its own carrier: ${where}`, () => {
      const kind = UnitKind.Offertory;
      const { capacity, craft: craftKind } = statsFor(kind).flight!;
      const open = { terrain: new Terrain(12000, 12000, 250, { floorM: 3200 }) };
      const match = new Match(map && mapById(map), {
        fauna: false,
        seed: 838,
        ...(map === undefined ? open : {}),
      });
      match.addPlayer(0, Faction.Hadron);
      match.addPlayer(1, Faction.Bathyarch);
      const eid = hull(match, 0, Faction.Hadron, kind, from[0], from[1], 600);
      Heading.rad[eid] = Math.atan2(at[1] - from[1], at[0] - from[0]);
      match.orderHold(0, eid, true);
      const foe = { kind: UnitKind.Corvette, slot: 1, faction: Faction.Bathyarch, depth: 600 };
      const target = spawnUnit(match.world, { ...foe, x: at[0], y: at[1], weaponsCold: true });
      Health.hp[target] = Health.max[target] = 1e6;
      match.orderAttackContact(0, eid, handleFor(match, target));
      const nearest = new Map<number, number>();
      for (let t = 0; t < FLIGHT.LAUNCH_INTERVAL_S * capacity + 20; t += 1 / SIM.TICK_HZ) {
        match.update(STEP_MS);
        for (const craft of flightOf(match, eid)) {
          const [dx, dy] = [Position.x[craft]! - at[0], Position.y[craft]! - at[1]];
          nearest.set(craft, Math.min(nearest.get(craft) ?? Infinity, Math.hypot(dx, dy)));
        }
      }
      assert.equal(nearest.size, capacity, 'the premise: the whole deck went');
      const reachM = statsFor(craftKind).attackRangeM;
      for (const awayM of nearest.values()) {
        assert.ok(awayM <= reachM, `a craft came no nearer than ${awayM.toFixed(0)} m`);
      }
    });
  }

  it('sends every craft at its target, round a carrier that sails on, by the side it lies on now', () => {
    // Open water. The carrier sails across the way to the target, and as it does the target
    // comes to lie on its other side. A craft that kept to its first side flew beside the
    // hull and round its bow, 19.5 s to its gun's reach where 11 do.
    const kind = UnitKind.Succentor;
    const { capacity, craft: craftKind } = statsFor(kind).flight!;
    const match = water(Faction.Directorate, Faction.Bathyarch);
    const eid = hull(match, 0, Faction.Directorate, kind, 6000, 6000, 600);
    const foe = { kind: UnitKind.Corvette, slot: 1, faction: Faction.Bathyarch, depth: 600 };
    const target = spawnUnit(match.world, { ...foe, x: 6300, y: 6950, weaponsCold: true });
    Health.hp[target] = Health.max[target] = 1e6;
    match.orderMove(0, eid, 6900, 6700);
    match.orderAttackContact(0, eid, handleFor(match, target));
    const launchedS = new Map<number, number>();
    const cameS = new Map<number, number>();
    const reachM = statsFor(craftKind).attackRangeM;
    for (let t = 0; t < FLIGHT.LAUNCH_INTERVAL_S * capacity + 20; t += 1 / SIM.TICK_HZ) {
      match.update(STEP_MS);
      for (const craft of flightOf(match, eid)) {
        if (!launchedS.has(craft)) launchedS.set(craft, t);
        const awayM = Math.hypot(Position.x[craft]! - 6300, Position.y[craft]! - 6950);
        if (awayM <= reachM && !cameS.has(craft)) cameS.set(craft, t);
      }
    }
    assert.equal(cameS.size, capacity, 'the premise: the whole deck went, and came');
    for (const [craft, t] of cameS) {
      const tookS = t - launchedS.get(craft)!;
      assert.ok(tookS < 15, `a craft took ${tookS.toFixed(1)} s`);
    }
  });

  it('and beside rock too, where its route has a turn (#2408)', () => {
    // A craft kept its first side while it steered for a turn of its route, though the
    // carrier had sailed on, and flew round its bow: 26.8 s to its gun's reach.
    const kind = UnitKind.Succentor;
    const match = new Match(mapById('abyssal-rift-corridor'), { fauna: false, seed: 838 });
    match.addPlayer(0, Faction.Directorate);
    match.addPlayer(1, Faction.Bathyarch);
    const eid = hull(match, 0, Faction.Directorate, kind, 6678.6, 4032.4, 600);
    const [x, y] = [6230.2, 3805.3];
    const foe = { kind: UnitKind.Corvette, slot: 1, faction: Faction.Bathyarch, depth: 600 };
    const target = spawnUnit(match.world, { ...foe, x, y, weaponsCold: true });
    Health.hp[target] = Health.max[target] = 1e6;
    match.orderMove(0, eid, 6283.3, 4673.3);
    match.orderAttackContact(0, eid, handleFor(match, target));
    const reachM = statsFor(statsFor(kind).flight!.craft).attackRangeM;
    let launchedS = NaN;
    let cameS = NaN;
    for (let t = 0; t < 60 && Number.isNaN(cameS); t += 1 / SIM.TICK_HZ) {
      match.update(STEP_MS);
      const [first] = flightOf(match, eid);
      if (first === undefined) continue;
      if (Number.isNaN(launchedS)) launchedS = t;
      if (Math.hypot(Position.x[first]! - x, Position.y[first]! - y) <= reachM) cameS = t;
    }
    const tookS = cameS - launchedS;
    assert.ok(tookS < 15, `the first craft took ${tookS.toFixed(1)} s`);
  });

  it('gives no craft a station inside a building (#2398)', () => {
    // Beside the player's own Bastion and Foundry, whose footprints take a place or two
    // of the ring. At the depth this navy's craft are rated for.
    const match = new Match(mapById('ventfront-divide'), { fauna: false, seed: 838 });
    match.addPlayer(0, Faction.Pelagia);
    match.addPlayer(1, Faction.Bathyarch);
    const [x, y, depth] = [1458, 1098, 300];
    const eid = hull(match, 0, Faction.Pelagia, UnitKind.Rootstock, x, y, depth);
    // Something to launch at, that shoots none of them down.
    const foe = { kind: UnitKind.Corvette, slot: 1, faction: Faction.Bathyarch };
    spawnUnit(match.world, { ...foe, x: x + 900, y, depth, weaponsCold: true });
    const { capacity } = statsFor(UnitKind.Rootstock).flight!;
    advance(match, FLIGHT.LAUNCH_INTERVAL_S * capacity + 15);
    const flight = flightOf(match, eid);
    assert.equal(flight.length, capacity, 'the premise: the deck is empty');
    for (const craft of flight) {
      const [dx, dy] = [Position.x[craft]! - x, Position.y[craft]! - y];
      const which = `a craft ${dx.toFixed(0)}, ${dy.toFixed(0)} m off its carrier`;
      assert.equal(MoveOrder.active[craft], 0, `${which} never came to its station`);
    }
  });
});

describe('what a flight costs the 60 Hz step', () => {
  it('stays inside the acquisition budget on a board full of decks', () => {
    // A deck scans for something to launch at, and that scan is all-pairs like
    // `combatSystem`'s — so it is counted into the same budget and asserted
    // against the same figure separation.test.ts pins (invariant 10). Two
    // things keep it cheap and both are properties of the code rather than of
    // this board: the scan runs only when a deck is *ready* — a craft aboard
    // and the interval spent — and a flight in the water is ordinary hulls
    // that were already going to be walked.
    const ACQUISITION_BUDGET = 45_000;
    const match = new Match(undefined, {
      fauna: false,
      seed: 77,
      terrain: new Terrain(12000, 12000, 250, { floorM: 3200 }),
    });
    const navies = [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron];
    for (let slot = 0; slot < 4; slot++) match.addPlayer(slot, navies[slot]!);

    // Every navy's carrier, twice, in one another's water — 8 decks, 26 craft
    // at capacity — with a crowd of line hulls around them to walk.
    const decks: number[] = [];
    for (const carrier of CARRIERS) {
      const slot = navies.indexOf(carrier.faction!);
      for (let n = 0; n < 2; n++) {
        decks.push(
          hull(match, slot, carrier.faction!, carrier.kind, 5600 + slot * 140, 5600 + n * 200, 900)
        );
      }
    }
    for (let i = 0; i < 80; i++) {
      hull(
        match,
        i % 4,
        navies[i % 4]!,
        UnitKind.Corvette,
        5200 + ((i * 37) % 900),
        5200 + ((i * 53) % 900),
        900
      );
    }

    for (let i = 0; i < 600; i++) match.update(STEP_MS);
    const work = match.worstStepWork;
    assert.ok(
      work.acquisitionPairs <= ACQUISITION_BUDGET,
      `combat and the decks considered ${work.acquisitionPairs} candidates in the worst tick, ` +
        `budget ${ACQUISITION_BUDGET}`
    );
    // And the flights actually happened, or the budget above measured nothing.
    // Counted as launches rather than as survivors: this is a brawl, and most
    // of what the decks put in the water is dead by the time it is read.
    const launched = decks.reduce((n, eid) => n + (Flightdeck.launched[eid] ?? 0), 0);
    assert.ok(launched >= 8, `only ${launched} craft ever reached the water`);
    console.log(
      `      eight decks and ${launched} craft: ${work.acquisitionPairs} acquisition candidates`
    );
  });
});
