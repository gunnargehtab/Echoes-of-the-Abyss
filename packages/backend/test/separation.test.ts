/**
 * Hull separation (#113).
 *
 * The headline requirement is that a fleet under one move order arrives as a
 * formation rather than as a point — but the reason it matters is acoustic: a
 * stack of hulls at one coordinate is one acoustic position, and the Echo
 * Layer would report it as such.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defineQuery } from 'bitecs';
import {
  Faction,
  OrdnanceKind,
  SEPARATION,
  SIM,
  StructureKind,
  statsFor,
  UnitKind,
  structureStatsFor,
  unitRadiusM,
} from '@echoes/shared';
import { KELP_LABYRINTH, mapById } from '../src/sim/maps/index.ts';
import { Match } from '../src/sim/match.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { spawnOrdnance, spawnStructure, spawnUnit } from '../src/sim/world.ts';
import { orderedTo, roomToLie } from '../src/sim/systems/separation.ts';
import {
  Acoustic,
  Health,
  MoveOrder,
  Ordnance,
  Position,
  Posture,
  SilentRunning,
  Velocity,
  Weapon,
} from '../src/sim/components.ts';

const liveOrdnance = defineQuery([Ordnance, Health]);

const STEP_MS = 1000 / SIM.TICK_HZ;

function advance(match: Match, seconds: number): void {
  const steps = Math.ceil((seconds * 1000) / STEP_MS);
  for (let i = 0; i < steps; i++) match.update(STEP_MS);
}

function spread(eids: number[]): number {
  let worst = 0;
  for (let i = 0; i < eids.length; i++) {
    for (let j = i + 1; j < eids.length; j++) {
      const d = Math.hypot(
        Position.x[eids[i]!]! - Position.x[eids[j]!]!,
        Position.y[eids[i]!]! - Position.y[eids[j]!]!
      );
      if (worst === 0 || d < worst) worst = d;
    }
  }
  return worst;
}

describe('room to lie at a place (docs/ui-ux.md §10.5, #2622)', () => {
  const at = { x: 3000, y: 3000, depthM: 1000 };
  const ground = () => {
    const terrain = new Terrain(8000, 8000, 250, { floorM: 2600 });
    const match = new Match(undefined, { fauna: false, seed: 21, terrain });
    const mover = spawnUnit(match.world, {
      kind: UnitKind.Harvester,
      slot: 0,
      faction: Faction.Pelagia,
      x: 1000,
      y: 1000,
    });
    const room = () => roomToLie(match.world, mover, at.x, at.y, at.depthM);
    assert.ok(room(), 'the premise: open water');
    return { match, room };
  };

  it('has none where a hull of its own navy is parked, and some once that is under way', () => {
    const { match, room } = ground();
    const own = { kind: UnitKind.Cruiser, slot: 0, faction: Faction.Pelagia, x: 3060, y: 3000 };
    const parked = spawnUnit(match.world, own);
    assert.equal(room(), false);
    match.orderMove(0, parked, 6000, 3000);
    match.update(STEP_MS);
    assert.ok(room());
  });

  it('says nothing of a hull or a building that is not its own', () => {
    // Asked of those, where a click ends would say where they lie.
    const { match, room } = ground();
    const theirs = { slot: 1, faction: Faction.Bathyarch, x: 3000, y: 3000 };
    spawnUnit(match.world, { ...theirs, kind: UnitKind.Cruiser });
    spawnStructure(match.world, { ...theirs, kind: StructureKind.Refinery, prebuilt: true });
    assert.ok(room());
    spawnStructure(match.world, {
      kind: StructureKind.Refinery,
      slot: 0,
      faction: Faction.Pelagia,
      x: 3100,
      y: 3000,
      prebuilt: true,
    });
    assert.equal(room(), false, 'the control: its own');
  });
});

describe('separation', () => {
  describe('a hull gives way instead of pushing another along its course', () => {
    function scouts(...xs: number[]) {
      const terrain = new Terrain(8000, 8000, 250, { floorM: 2600 });
      const match = new Match(undefined, { fauna: false, seed: 21, terrain });
      const own = { kind: UnitKind.LightScout, slot: 0, faction: Faction.Pelagia };
      const hulls = xs.map((x) => spawnUnit(match.world, { ...own, x, y: 3000 }));
      return { match, hulls };
    }

    for (const first of [true, false]) {
      it(`goes round a parked scout head-on, mover spawned ${first ? 'first' : 'last'}`, () => {
        const { match, hulls } = first ? scouts(2800, 3000) : scouts(3000, 2800);
        if (!first) hulls.reverse();
        const [mover, parked] = hulls as [number, number];
        match.orderMove(0, mover, 3400, 3000);
        for (let tick = 0; tick < 10 * SIM.TICK_HZ; tick++) {
          match.update(STEP_MS);
          assert.equal(Position.x[parked], 3000);
          assert.equal(Position.y[parked], 3000);
          assert.ok(spread(hulls) >= 2 * unitRadiusM(UnitKind.LightScout) - 0.01);
        }
        assert.equal(MoveOrder.active[mover], 0);
        assert.ok(Math.hypot(Position.x[mover]! - 3400, Position.y[mover]! - 3000) < 10);
      });
    }

    it('ends beside an occupied point and starts the next leg without moving its occupant', () => {
      const { match, hulls } = scouts(2800, 3000);
      const [mover, parked] = hulls as [number, number];
      match.orderMove(0, mover, 3000, 3000);
      match.orderMove(0, mover, 2500, 3000, true);
      advance(match, 10);
      assert.equal(Position.x[parked], 3000);
      assert.equal(Position.y[parked], 3000);
      assert.ok(Math.abs(Position.x[mover]! - 2500) < 10);
      assert.equal(MoveOrder.active[mover], 0);
    });

    it('keeps the occupant in place as a column of four scouts comes to rest', () => {
      const { match, hulls } = scouts(3000, 2800, 2740, 2680, 2620);
      const parked = hulls[0]!;
      const fleet = hulls.slice(1);
      match.orderMoves(0, fleet, 3000, 3000);
      advance(match, 30);
      assert.equal(Position.x[parked], 3000);
      assert.equal(Position.y[parked], 3000);
      assert.ok(fleet.every((eid) => !MoveOrder.active[eid]));
      assert.ok(spread(hulls) >= 2 * unitRadiusM(UnitKind.LightScout) - 0.01);
    });

    it('finds a way past two parked hulls that close the gap between them', () => {
      const { match, hulls } = scouts(2800, 3000, 3000);
      const [mover, left, right] = hulls as [number, number, number];
      Position.y[left] = 2960;
      Position.y[right] = 3040;
      match.orderMove(0, mover, 3400, 3000);
      advance(match, 20);
      assert.deepEqual([Position.x[left], Position.y[left]], [3000, 2960]);
      assert.deepEqual([Position.x[right], Position.y[right]], [3000, 3040]);
      assert.ok(Math.hypot(Position.x[mover]! - 3400, Position.y[mover]! - 3000) < 10);
      assert.equal(MoveOrder.active[mover], 0);
    });

    for (const target of [2600, 3900]) {
      it(`passes a slower cruiser ${target < 3000 ? 'head-on' : 'from behind'}`, () => {
        const { match, hulls } = scouts(2800);
        const scout = hulls[0]!;
        const cruiser = spawnUnit(match.world, {
          kind: UnitKind.Cruiser,
          slot: 0,
          faction: Faction.Pelagia,
          x: 3000,
          y: 3000,
        });
        match.orderMove(0, scout, 3400, 3000);
        match.orderMove(0, cruiser, target, 3000);
        advance(match, 10);
        const along = (Position.x[cruiser]! - 3000) * Math.sign(target - 3000);
        assert.ok(along > 0 && along <= statsFor(UnitKind.Cruiser).speed * 10 + 1);
        advance(match, 20);
        assert.ok(Math.hypot(Position.x[scout]! - 3400, Position.y[scout]! - 3000) < 10);
        assert.ok(Math.hypot(Position.x[cruiser]! - target, Position.y[cruiser]! - 3000) < 10);
      });
    }
  });

  it('spreads a fleet given one move order instead of stacking it', () => {
    const match = new Match(undefined, { fauna: false, seed: 4 });
    match.addPlayer(0, Faction.Bathyarch);
    advance(match, 0.5);

    const fleet: number[] = [];
    for (let i = 0; i < 6; i++) {
      fleet.push(
        spawnUnit(match.world, {
          kind: UnitKind.Corvette,
          slot: 0,
          faction: Faction.Bathyarch,
          // Deliberately near-coincident: the worst case for a solver.
          x: 3000 + i * 2,
          y: 3000,
        })
      );
    }

    for (const eid of fleet) match.orderMove(0, eid, 3400, 3400);
    advance(match, 12);

    const closest = spread(fleet);
    const minimum = unitRadiusM(UnitKind.Corvette) * 2;
    assert.ok(
      closest >= minimum * 0.9,
      `hulls must keep station, closest pair ${closest.toFixed(1)}m vs ${minimum}m`
    );
  });

  it('corrects a hull against every neighbour it overlaps, not just the last one', () => {
    // A hull wedged between two others is the ordinary case in any formation,
    // and it is the case the pass used to get wrong: it read the hull's
    // position once per visit and then wrote an *absolute* correction per
    // overlapping pair, so every push but the last was silently overwritten.
    // The symptom was a hull that separated cleanly along one axis and stayed
    // buried along the other — still sharing an acoustic position with a
    // neighbour, which is the one thing this system exists to prevent.
    //
    // On open ground, and that has to be said: a push is a step now (#431),
    // and on the Ventfront Divide the cell west of this spot is a 380 m
    // plateau a 600 m hull cannot be pushed onto — which would read here as
    // the solver ignoring a neighbour when it is the ground refusing one.
    const match = new Match(undefined, {
      fauna: false,
      seed: 21,
      terrain: new Terrain(8000, 8000, 250, { floorM: 2600 }),
    });

    const radius = unitRadiusM(UnitKind.Corvette);
    // Comfortably inside a hull diameter, so both pairs genuinely overlap.
    const gap = 30;
    assert.ok(gap < radius * 2, 'the scenario only means anything if the hulls overlap');

    const originX = 3000;
    const originY = 3000;
    const hull = (x: number, y: number): number =>
      spawnUnit(match.world, {
        kind: UnitKind.Corvette,
        slot: 0,
        faction: Faction.Bathyarch,
        x,
        y,
      });

    // Spawned first, so it holds the lowest id. Each pair is resolved from the
    // lower id, which is what puts *both* of this hull's corrections inside one
    // visit — and one visit is where they used to collide.
    const wedged = hull(originX, originY);
    const eastward = hull(originX + gap, originY);
    const southward = hull(originX, originY + gap);
    assert.ok(
      wedged < eastward && wedged < southward,
      'the wedged hull must own both pairs, or this never reaches the multi-neighbour path'
    );

    // One tick, deliberately: given a second the solver gets there either way,
    // and the claim under test is that a single pass answers both neighbours.
    advance(match, 1 / SIM.TICK_HZ);

    assert.ok(
      Position.x[wedged]! < originX - 1,
      `wedged hull ignored the neighbour on its x axis: x=${Position.x[wedged]!.toFixed(2)}, ` +
        `spawned at ${originX}`
    );
    assert.ok(
      Position.y[wedged]! < originY - 1,
      `wedged hull ignored the neighbour on its y axis: y=${Position.y[wedged]!.toFixed(2)}, ` +
        `spawned at ${originY}`
    );
  });

  it('separates hulls stacked at exactly the same point', () => {
    const match = new Match(undefined, { fauna: false, seed: 5 });
    match.addPlayer(0, Faction.Bathyarch);
    advance(match, 0.5);

    const a = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 2000,
      y: 2000,
    });
    const b = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 2000,
      y: 2000,
    });
    advance(match, 6);

    const d = Math.hypot(Position.x[a]! - Position.x[b]!, Position.y[a]! - Position.y[b]!);
    assert.ok(d > 0, 'exactly-coincident hulls must find an axis to separate along');
    assert.ok(d >= unitRadiusM(UnitKind.Cruiser) * 2 * 0.9, `pushed to ${d.toFixed(1)}m`);
  });

  it('keeps a corner-stacked pair in the water instead of throwing one off the map', () => {
    // Two hulls on one coordinate have no axis to separate along, so the pass
    // invents one — and an invented axis knows nothing about where the map
    // ends. Rallied into the north-west corner, that bearing is a coin flip
    // that always loses: each hull is displaced a full hull radius from the
    // shared spawn, and the walls here are 5 m away, so whatever bearing comes
    // out, one of the pair is pushed through one of them.
    //
    // Off the map is not a cosmetic state in this game. The hull is still
    // simulated and still radiating, so it goes on feeding the Echo Layer
    // contacts from water no order can reach and no torpedo can answer — an
    // emitter the player can hear and never silence. That is why every
    // position write now goes through terrain.clampXM/clampYM; this is the
    // separation write-back's half of that bargain.
    const match = new Match(undefined, { fauna: false, seed: 25 });
    const { widthM, heightM } = match.world.terrain;

    const radius = unitRadiusM(UnitKind.Cruiser);
    // Hard into the corner: nearer both walls than the distance the tie-break
    // is about to move each hull, so no bearing exists that keeps them both in
    // the water on its own.
    const x = 5;
    const y = 5;
    assert.ok(
      x < radius && y < radius,
      'the spawn must be tighter into the corner than the push it is about to take'
    );

    const pair = Array.from({ length: 2 }, () =>
      spawnUnit(match.world, {
        kind: UnitKind.Cruiser,
        slot: 0,
        faction: Faction.Bathyarch,
        x,
        y,
      })
    );
    advance(match, 4);

    for (const eid of pair) {
      const px = Position.x[eid]!;
      const py = Position.y[eid]!;
      assert.ok(
        px >= 0 && px <= widthM && py >= 0 && py <= heightM,
        `hull ${eid} was pushed out of the map to ${px.toFixed(2)},${py.toFixed(2)}`
      );
    }

    // The clamp must not buy that by leaving them stacked. A hull pinned
    // against the wall is still a separate acoustic position from the one
    // beside it, which is the entire point of the pass.
    const closest = spread(pair);
    assert.ok(
      closest >= radius * 2 * 0.9,
      `corner-pinned hulls stayed on top of one another, ${closest.toFixed(1)}m apart`
    );
  });

  it('unstacks a nine-hull crowd rather than jittering in place', () => {
    // A whole production run rallied onto one coordinate is the pathological
    // input for a steering solver: no axis to separate along, and every
    // correction feeding the next one. It has to actually converge — a crowd
    // that oscillates forever reads as a contact that pulses, and a pulsing
    // contact teaches the player nothing about how large the force is.
    //
    // A smoke test, and only that: it pins none of the #149 write-back fixes.
    // Ten seconds is 600 passes, and the last-write-wins bug cost the solver
    // iterations rather than the lattice it converged on, so this crowd came
    // apart the same way before the fix as after it. The single-pass claim is
    // the wedged-hull test above; the map-bounds claim is the corner test.
    const match = new Match(undefined, { fauna: false, seed: 22 });

    const x = 2800;
    const y = 5600;
    const crowd = Array.from({ length: 9 }, () =>
      spawnUnit(match.world, {
        kind: UnitKind.Corvette,
        slot: 0,
        faction: Faction.Bathyarch,
        x,
        y,
      })
    );
    advance(match, 10);

    const closest = spread(crowd);
    const minimum = unitRadiusM(UnitKind.Corvette) * 2;
    assert.ok(
      closest >= minimum * 0.85,
      `the stack must come apart, closest pair ${closest.toFixed(1)}m vs ${minimum}m`
    );

    // Finiteness, because a crowd is where a division by a distance of zero
    // would surface if the coincident branch ever stopped catching a stacked
    // pair — one NaN position and the hull is nowhere, undrawable and
    // undetectable. The map-bounds check that used to sit here has moved to
    // the corner test above: this crowd settles some 2,200 m from the nearest
    // edge, so asserting it stayed on an 8,000 m map proved nothing.
    for (const eid of crowd) {
      const px = Position.x[eid]!;
      const py = Position.y[eid]!;
      assert.ok(Number.isFinite(px) && Number.isFinite(py), `hull ${eid} ended up at ${px},${py}`);
    }
  });

  it('keeps hulls out of structure footprints', () => {
    const match = new Match(undefined, { fauna: false, seed: 6 });
    match.addPlayer(0, Faction.Bathyarch);
    advance(match, 0.5);

    const refinery = spawnStructure(match.world, {
      kind: StructureKind.Refinery,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 5000,
      y: 5000,
      prebuilt: true,
    });
    const intruder = spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 5000,
      y: 5000,
    });

    // Ordered straight at the middle of the building; it must not get there.
    match.orderMove(0, intruder, 5000, 5000);
    advance(match, 6);

    const d = Math.hypot(
      Position.x[intruder]! - Position.x[refinery]!,
      Position.y[intruder]! - Position.y[refinery]!
    );
    const clear =
      unitRadiusM(UnitKind.LightScout) + structureStatsFor(StructureKind.Refinery).radiusM;
    assert.ok(d > 0, 'the hull left the centre of the footprint');
    assert.ok(
      d >= clear * 0.85,
      `hull sits ${d.toFixed(1)}m out, needs about ${clear.toFixed(0)}m`
    );
  });

  it('pushes a hull out of a structure even when it is the only hull left', () => {
    // The test above with the fleet taken away. The pair guard used to sit on
    // the whole system rather than on the pair pass, so a commander down to
    // their last hull got no structure correction at all: order it onto your
    // own refinery and it parked inside the footprint until you built a second
    // hull. Losing a rule because you are losing the match is the worst
    // possible time for the rule to go.
    //
    // No addPlayer here on purpose — a starting base ships three escorts, and
    // three escorts are exactly what kept the pair guard satisfied.
    const match = new Match(undefined, { fauna: false, seed: 24 });

    const refinery = spawnStructure(match.world, {
      kind: StructureKind.Refinery,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 5000,
      y: 5000,
      prebuilt: true,
    });
    const lone = spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 5000,
      y: 5000,
    });

    match.orderMove(0, lone, 5000, 5000);
    advance(match, 6);

    const d = Math.hypot(
      Position.x[lone]! - Position.x[refinery]!,
      Position.y[lone]! - Position.y[refinery]!
    );
    const clear =
      unitRadiusM(UnitKind.LightScout) + structureStatsFor(StructureKind.Refinery).radiusM;
    assert.ok(d > 0, 'a solitary hull is still evicted from the middle of a footprint');
    assert.ok(
      d >= clear * 0.85,
      `lone hull sits ${d.toFixed(1)}m out, needs about ${clear.toFixed(0)}m`
    );
  });

  describe('a move whose point lies inside a footprint (#1214)', () => {
    // A structure holds a hull out at any depth: separation reads plan distance
    // alone. So a point over a footprint is water the hull cannot reach, and a
    // move to it used to steer in and be pushed back out every tick, never
    // within `ARRIVAL_EPSILON_M`, holding every leg queued behind it. In open
    // water, since the default ground refuses the north of (5000, 5000) at the
    // depths used here.
    const SITE = { x: 2500, y: 6500 };

    function setup(seed: number, kind: UnitKind = UnitKind.LightScout) {
      const match = new Match(undefined, { fauna: false, seed });
      match.addPlayer(0, Faction.Bathyarch);
      advance(match, 0.5);
      const refinery = spawnStructure(match.world, {
        kind: StructureKind.Refinery,
        slot: 0,
        faction: Faction.Bathyarch,
        x: SITE.x,
        y: SITE.y,
        prebuilt: true,
      });
      const hull = spawnUnit(match.world, {
        kind,
        slot: 0,
        faction: Faction.Bathyarch,
        x: SITE.x - 1200,
        y: SITE.y,
      });
      const clear = unitRadiusM(kind) + structureStatsFor(StructureKind.Refinery).radiusM;
      return { match, refinery, hull, clear };
    }

    /** Put the hull 1,200 m south of the site, 40 m off its axis. */
    function fromTheSouth(hull: number): void {
      Position.x[hull] = SITE.x + 40;
      Position.y[hull] = SITE.y + 1200;
    }

    function outFrom(hull: number, refinery: number): number {
      return Math.hypot(
        Position.x[hull]! - Position.x[refinery]!,
        Position.y[hull]! - Position.y[refinery]!
      );
    }

    it('ends at the footprint edge, at whatever depth the point was ordered', () => {
      const { match, refinery, hull, clear } = setup(31);
      // 494 m is not the refinery's 600 m, which is the point: the edge is
      // the same at every depth, so the order is not one that reaches.
      match.orderMove(0, hull, SITE.x, SITE.y, false, 494);
      advance(match, 60);

      assert.equal(MoveOrder.active[hull], 0, 'the move ended rather than circling the footprint');
      const d = outFrom(hull, refinery);
      assert.ok(
        d >= clear * 0.85 && d <= clear + 15,
        `hull stopped ${d.toFixed(1)}m out, at the edge, which is about ${clear.toFixed(0)}m`
      );
      assert.ok(Position.x[hull]! < SITE.x, 'on the side it came from');
    });

    it('goes round to the edge nearest the point, not the one it met first', () => {
      // The Fifth's "home" point lies inside the works' Bastion, and the six
      // are counted on the far side of it: a hull stopped at first contact
      // would be on the wrong one. Off the axis by 40 m, so the slide round
      // the footprint has a side to take.
      const { match, refinery, hull, clear } = setup(34);
      fromTheSouth(hull);
      match.orderMove(0, hull, SITE.x, SITE.y - 100);
      advance(match, 40);

      assert.equal(MoveOrder.active[hull], 0, 'the move ended');
      const d = outFrom(hull, refinery);
      assert.ok(
        d >= clear * 0.85 && d <= clear + 15,
        `hull stopped ${d.toFixed(1)}m out, at the edge, which is about ${clear.toFixed(0)}m`
      );
      assert.ok(
        Position.y[hull]! < SITE.y - clear * 0.8,
        `on the side the point is on, not the side it came from (y=${Position.y[hull]!.toFixed(0)})`
      );
    });

    it('goes round when its course runs dead through the centre to the point', () => {
      // Straight through the middle: the push out and the course cancel, and
      // the hull sat pinned at the near edge with its move active. `setup`
      // puts the hull exactly on the axis, so there is no side to slide to
      // until the tie is broken (`SEPARATION.OPPOSITE_TIE_RAD`).
      const { match, refinery, hull, clear } = setup(35);
      match.orderMove(0, hull, SITE.x + 60, SITE.y);
      advance(match, 60);

      assert.equal(MoveOrder.active[hull], 0, 'the move ended');
      assert.ok(
        Position.x[hull]! > SITE.x + clear * 0.8,
        `on the far side, where the point is (x=${Position.x[hull]!.toFixed(0)})`
      );
      const d = outFrom(hull, refinery);
      assert.ok(d >= clear * 0.85 && d <= clear + 15, `at the edge, ${d.toFixed(1)}m out`);
    });

    it('goes round to open water beyond when its course runs dead through the centre (#1413)', () => {
      // A point beyond the footprint is never rewritten, so `nearestEdge`'s
      // tie-break never reached it: on the axis the push out cancelled the
      // whole course, and the hull sat on the near edge at 120 s.
      const { match, hull } = setup(38);
      const point = { x: SITE.x + 1200, y: SITE.y };
      match.orderMove(0, hull, point.x, point.y);
      advance(match, 60);

      assert.equal(MoveOrder.active[hull], 0, 'the move ended');
      const left = Math.hypot(Position.x[hull]! - point.x, Position.y[hull]! - point.y);
      assert.ok(left < 10, `the hull arrived, ${left.toFixed(1)}m from its point`);
    });

    for (const lean of [5, -5]) {
      it(`rounds on the side a course ${lean} m off the axis leans to (#1413)`, () => {
        // Inside the tie but off it: the slide takes the hull's own side, so
        // a hull a few metres north goes round the north.
        const { match, hull, refinery } = setup(39);
        Position.y[hull] = SITE.y + lean;
        const point = { x: SITE.x + 1200, y: SITE.y + lean };
        match.orderMove(0, hull, point.x, point.y);
        let passed = false;
        for (let tick = 0; tick < 60 * SIM.TICK_HZ && MoveOrder.active[hull]; tick++) {
          match.update(STEP_MS);
          if (Math.abs(Position.x[hull]! - Position.x[refinery]!) < 10) {
            passed = true;
            assert.equal(Math.sign(Position.y[hull]! - SITE.y), Math.sign(lean), 'its own side');
          }
        }
        assert.ok(passed, 'it went round');
        const left = Math.hypot(Position.x[hull]! - point.x, Position.y[hull]! - point.y);
        assert.ok(left < 10, `the hull arrived, ${left.toFixed(1)}m from its point`);
      });
    }

    it('begins the leg queued behind it', () => {
      const { match, hull } = setup(32);
      const next = { x: SITE.x + 1200, y: SITE.y + 200 };
      fromTheSouth(hull);
      match.orderMove(0, hull, SITE.x, SITE.y - 100, false, 494);
      match.orderMove(0, hull, next.x, next.y, true);
      // About 2.7 km at 120 m/s is 23 s. Not much longer: a parked hull drifts
      // after a minute or two of standing, which is no part of this test.
      advance(match, 45);

      const left = Math.hypot(Position.x[hull]! - next.x, Position.y[hull]! - next.y);
      assert.ok(left < 10, `the queued leg ran to its point, ${left.toFixed(0)}m short`);
    });

    it('carries an attack-move to the edge as well, and begins the leg behind it', () => {
      // Combat sends an attack-moving hull back to its destination whenever
      // the move is idle, and `busy()` holds the queue until it is reached: a
      // move rewritten and a destination left inside the footprint was the
      // same fault again, one order over.
      const { match, hull } = setup(36, UnitKind.Corvette);
      const next = { x: SITE.x + 1000, y: SITE.y + 200 };
      fromTheSouth(hull);
      match.orderAttackMove(0, hull, SITE.x, SITE.y - 100);
      match.orderMove(0, hull, next.x, next.y, true);
      advance(match, 90);

      assert.equal(Posture.engage[hull], 0, 'the attack-move was spent');
      const left = Math.hypot(Position.x[hull]! - next.x, Position.y[hull]! - next.y);
      assert.ok(left < 10, `the queued leg ran to its point, ${left.toFixed(0)}m short`);
    });

    it('leaves an order a system keeps re-asserting steering as it did', () => {
      // A harvester's run to its depot points at the depot's exact centre,
      // every tick, from `harvestSystem`. Nothing here may end it or zero the
      // hull's velocity: the acoustics pass reads that velocity, and a hauler
      // pinned at its depot's edge must read as under way, not as idle.
      const { match, hull, clear } = setup(37);
      Position.x[hull] = SITE.x - clear - 5;
      Position.y[hull] = SITE.y;
      for (let tick = 0; tick < 3 * SIM.TICK_HZ; tick++) {
        MoveOrder.x[hull] = SITE.x;
        MoveOrder.y[hull] = SITE.y;
        MoveOrder.active[hull] = 1;
        match.update(STEP_MS);
        assert.equal(MoveOrder.active[hull], 1, `tick ${tick}: the order was ended`);
        assert.ok(
          Math.hypot(Velocity.x[hull]!, Velocity.y[hull]!) > 0,
          `tick ${tick}: the hull's velocity was zeroed`
        );
      }
    });

    it('still reaches a point just outside the footprint', () => {
      // The control: the rule moves only points the footprint makes
      // unreachable, so a point a hull's width clear of it is still arrived at.
      const { match, hull, clear } = setup(33);
      const point = { x: SITE.x - clear - 40, y: SITE.y };
      match.orderMove(0, hull, point.x, point.y);
      advance(match, 60);

      const left = Math.hypot(Position.x[hull]! - point.x, Position.y[hull]! - point.y);
      assert.ok(left < 10, `the hull arrived, ${left.toFixed(1)}m from its point`);
    });
  });

  describe('a move between two footprints closer than a hull is wide (#1361)', () => {
    // `Match.build` allows a 40 m gap, and a Light Scout is 60 m across, so
    // the two clearances overlap and close the water between them into a
    // notch on each side. A hull ordered into the gap from the north was
    // pinned in the north notch, its move active at 120 s; from the south the
    // move ended at 10 s.
    const A = { x: 2500, y: 6500 };

    function pair(seed: number, gapM: number, fromY: number) {
      const match = new Match(undefined, { fauna: false, seed });
      match.addPlayer(0, Faction.Bathyarch);
      advance(match, 0.5);
      const r = structureStatsFor(StructureKind.Refinery).radiusM;
      const b = { x: A.x + 2 * r + gapM, y: A.y };
      const refineries = [A, b].map((at) =>
        spawnStructure(match.world, {
          kind: StructureKind.Refinery,
          slot: 0,
          faction: Faction.Bathyarch,
          x: at.x,
          y: at.y,
          prebuilt: true,
        })
      );
      const hull = spawnUnit(match.world, {
        kind: UnitKind.LightScout,
        slot: 0,
        faction: Faction.Bathyarch,
        x: A.x + 100,
        y: fromY,
      });
      const clear = unitRadiusM(UnitKind.LightScout) + r;
      return { match, refineries, hull, clear, gapX: (A.x + b.x) / 2 };
    }

    /** Seconds until the move ends, or Infinity if it is still under way at `limit`. */
    function untilEnded(match: Match, hull: number, limit: number): number {
      for (let tick = 0; tick < limit * SIM.TICK_HZ; tick++) {
        if (!MoveOrder.active[hull]) return tick / SIM.TICK_HZ;
        match.update(STEP_MS);
      }
      return Infinity;
    }

    for (const [side, fromY] of [
      ['north', A.y - 1200],
      ['south', A.y + 1200],
    ] as const) {
      it(`ends the move from the ${side}, held out of both footprints`, () => {
        const { match, refineries, hull, clear } = pair(41, 40, fromY);
        match.orderMove(0, hull, A.x + 100, A.y + 1);

        const ended = untilEnded(match, hull, 60);
        assert.ok(ended < 20, `the move ended, at ${ended}s`);
        for (const s of refineries) {
          const d = Math.hypot(
            Position.x[hull]! - Position.x[s]!,
            Position.y[hull]! - Position.y[s]!
          );
          assert.ok(d >= clear * 0.95, `out of each footprint, ${d.toFixed(1)}m from its centre`);
        }
        assert.ok(
          Math.sign(Position.y[hull]! - A.y) === Math.sign(fromY - A.y),
          `held on the side it came from (y=${Position.y[hull]!.toFixed(0)})`
        );
        // The end was moved to the hull, and a mission counting who came still has to know where
        // it was sent (docs/ui-ux.md §10.5, #2595).
        const { x, y } = orderedTo(match.world, hull);
        assert.deepEqual([x, y], [A.x + 100, A.y + 1]);
        match.orderMove(0, hull, A.x + 100, fromY);
        assert.equal(orderedTo(match.world, hull).y, fromY, 'a new order is its own');
      });
    }

    it('begins the leg queued behind it', () => {
      const { match, hull } = pair(42, 40, A.y - 1200);
      const next = { x: A.x - 600, y: A.y - 900 };
      match.orderMove(0, hull, A.x + 100, A.y + 1);
      match.orderMove(0, hull, next.x, next.y, true);
      advance(match, 30);

      const left = Math.hypot(Position.x[hull]! - next.x, Position.y[hull]! - next.y);
      assert.ok(left < 10, `the queued leg ran to its point, ${left.toFixed(0)}m short`);
    });

    it('goes round the pair to a place aimed at past it, out of the notch (#2405)', () => {
      // Aimed south-west beyond the pair from the north-east, the course
      // presses into the western footprint and away from the eastern one: the
      // hull slides along the eastern one into the notch. Its move ended there, with the
      // way round the outside open.
      const { match, hull } = pair(44, 40, A.y - 1200);
      Position.x[hull] = 3377;
      Position.y[hull] = 5746;
      match.orderMove(0, hull, 2230, 6861);

      const ended = untilEnded(match, hull, 90);
      const left = Math.hypot(Position.x[hull]! - 2230, Position.y[hull]! - 6861);
      assert.ok(left < 10, `the move ended at ${ended} s, ${left.toFixed(0)} m short`);
    });

    it('still runs through a gap a hull is narrower than', () => {
      // The control: 80 m is wider than the Scout's 60, so there is no notch,
      // and a point beyond the gap is arrived at, not stopped short of.
      const { match, hull, gapX } = pair(43, 80, A.y - 1200);
      const point = { x: gapX, y: A.y + 600 };
      match.orderMove(0, hull, point.x, point.y);
      advance(match, 40);

      const left = Math.hypot(Position.x[hull]! - point.x, Position.y[hull]! - point.y);
      assert.ok(left < 10, `the hull went through and arrived, ${left.toFixed(1)}m short`);
    });
  });

  describe('a hull that a building holds goes round by the open side', () => {
    /** A Foundry with three neighbours as near it as a player may build them. */
    const PACKED_YARD = [
      [StructureKind.Foundry, 4651, 1523],
      [StructureKind.SentinelTurret, 4755, 1206],
      [StructureKind.SentinelTurret, 4943, 1499],
      [StructureKind.Refinery, 4945, 1768],
    ] as const;
    /** One hull at 600 m, sent past buildings of its own: how far short of its place its move ends. */
    function past(
      kind: UnitKind,
      from: readonly [number, number],
      to: readonly [number, number],
      buildings: readonly (readonly [StructureKind, number, number])[],
      seconds: number
    ) {
      const match = new Match(mapById('ventfront-divide'), { fauna: false, seed: 9 });
      match.addPlayer(0, Faction.Bathyarch);
      const own = { slot: 0, faction: Faction.Bathyarch };
      for (const [work, x, y] of buildings) {
        spawnStructure(match.world, { ...own, kind: work, x, y, prebuilt: true });
      }
      const eid = spawnUnit(match.world, { ...own, kind, x: from[0], y: from[1], depth: 600 });
      match.orderMove(0, eid, to[0], to[1]);
      let turns = 0;
      for (let t = 0; t < seconds && MoveOrder.active[eid]; t += 1 / SIM.TICK_HZ) {
        match.update(STEP_MS);
        // Asked with care, so that on a build without such ways a test fails by what the hull does.
        turns += match.world.paths.get(eid)?.detour?.length ?? 0;
      }
      const shortM = Math.hypot(Position.x[eid]! - to[0], Position.y[eid]! - to[1]);
      return { ended: MoveOrder.active[eid] === 0, shortM, turns };
    }

    it('from the edge of a base, and home (#2399)', () => {
      // Eight buildings round the player's own Bastion and Refinery. The Cruiser slid round
      // one until the next was in its way, and stood there with the other side open.
      const base = [
        [StructureKind.Slipway, 745, 828],
        [StructureKind.SentinelTurret, 874, 1294],
        [StructureKind.Slipway, 1441, 644],
        [StructureKind.Foundry, 1297, 1634],
        [StructureKind.Refinery, 553, 1170],
        [StructureKind.BioReactor, 1134, 852],
        [StructureKind.SentinelTurret, 1145, 630],
        [StructureKind.Bastion, 754, 1621],
      ] as const;
      const trip = past(UnitKind.Cruiser, [4358.7, 3535.6], [381.2, 841.5], base, 300);
      assert.ok(trip.ended, `still under way after 300 s, ${trip.shortM.toFixed(0)} m short`);
      assert.ok(trip.shortM < 10, `the move ended ${trip.shortM.toFixed(0)} m short`);
      assert.ok(trip.turns > 0, 'the premise: it was given a way round');
    });

    it('out of a yard with three neighbours, for its rally point (#2405)', () => {
      const trip = past(UnitKind.Cruiser, [4595, 1736], [7045, 1535], PACKED_YARD, 240);
      assert.ok(trip.shortM < 10, `the move ended ${trip.shortM.toFixed(0)} m short`);
    });

    it('and a harvester wedged at its work keeps no other hull from its turn', () => {
      // The player's own harvester is wedged between two of these buildings on its rounds, and
      // is sent afresh every tick. It had every search there is, and the Corvette stood at
      // 1,341, 1,759 for good.
      const base = [
        [StructureKind.Refinery, 1314, 766],
        [StructureKind.BioReactor, 1376, 1634],
        [StructureKind.Foundry, 789, 992],
        [StructureKind.Slipway, 1141, 1823],
        [StructureKind.BioReactor, 745, 1357],
        [StructureKind.BioReactor, 1691, 891],
        [StructureKind.Bastion, 971, 526],
        [StructureKind.Refinery, 1753, 1541],
      ] as const;
      const trip = past(UnitKind.Corvette, [901.2, 7158.9], [1327.1, 409.3], base, 300);
      assert.ok(trip.ended, `still under way after 300 s, ${trip.shortM.toFixed(0)} m short`);
      assert.ok(trip.shortM < 10, `the move ended ${trip.shortM.toFixed(0)} m short`);
    });

    it('and where a building fills the only way, its move ends there', () => {
      // A Bastion in a channel 500 m wide, with rock on both sides: 8 m short of a hull's width.
      const terrain = new Terrain(9000, 9000, 250, { floorM: 1800 });
      terrain.fillGround(3000, 0, 1000, 9000, { floorM: 300 });
      terrain.fillGround(3000, 4250, 1000, 500, { floorM: 1800 });
      const match = new Match(undefined, { fauna: false, seed: 3, terrain });
      match.addPlayer(0, Faction.Bathyarch);
      const own = { slot: 0, faction: Faction.Bathyarch };
      const bastion = { kind: StructureKind.Bastion, x: 3500, y: 4500, prebuilt: true };
      spawnStructure(match.world, { ...own, ...bastion });
      const hull = { kind: UnitKind.Corvette, x: 2500, y: 4400, depth: 600 };
      const eid = spawnUnit(match.world, { ...own, ...hull });
      match.orderMove(0, eid, 5000, 4500);
      match.orderMove(0, eid, 2000, 4500, true);
      advance(match, 60);
      const offM = Math.hypot(Position.x[eid]! - 2000, Position.y[eid]! - 4500);
      assert.ok(offM < 10, `the leg queued behind it ends ${offM.toFixed(0)} m off`);
    });

    it('and so does that of one boxed in, though it never lies still', () => {
      // Between four buildings a Light Scout is thrown to and fro, 12 m in a second.
      const box = [
        [StructureKind.Foundry, 5854, 5343],
        [StructureKind.Bastion, 5411, 5347],
        [StructureKind.Bastion, 6051, 5736],
        [StructureKind.Refinery, 5933, 5002],
      ] as const;
      const trip = past(UnitKind.LightScout, [5675.8, 5213.9], [3983.3, 5260.5], box, 60);
      assert.ok(trip.ended, 'still under way after 60 s, with no way out');
    });

    it('and one that slides round by itself is left to it', () => {
      const bastion = [[StructureKind.Bastion, 4200, 4500]] as const;
      const trip = past(UnitKind.Corvette, [3400, 4450], [5000, 4500], bastion, 120);
      assert.ok(trip.shortM < 10, `the move ended ${trip.shortM.toFixed(0)} m short`);
      assert.equal(trip.turns, 0, 'it was given a way round that it did not need');
    });
  });

  describe('a fleet arrives together (#2400)', () => {
    /** `count` hulls in open water, sent 1,500 m by one click, and then on by a second. */
    function fleet(kind: UnitKind, count: number, then?: readonly [number, number]) {
      const terrain = new Terrain(9000, 9000, 250, { floorM: 1800 });
      const match = new Match(undefined, { fauna: false, seed: 3, terrain });
      match.addPlayer(0, Faction.Bathyarch);
      const own = { kind, slot: 0, faction: Faction.Bathyarch, depth: 600 };
      const hulls = [...Array(count).keys()].map((i) => {
        return spawnUnit(match.world, { ...own, x: 5000 + (i % 4) * 90, y: 5000 + (i >> 2) * 90 });
      });
      match.orderMoves(0, hulls, 6500, 5400);
      if (then !== undefined) for (const eid of hulls) match.orderMove(0, eid, ...then, true);
      return { match, hulls };
    }

    for (const [name, kind, count] of [
      ['eight Cruisers', UnitKind.Cruiser, 8],
      ['eight Corvettes', UnitKind.Corvette, 8],
      ['three Cruisers', UnitKind.Cruiser, 3],
    ] as const) {
      it(`every move ends, near its place, and the fleet falls quiet: ${name}`, () => {
        const { match, hulls } = fleet(kind, count);
        advance(match, 120);
        const under = hulls.filter((eid) => MoveOrder.active[eid] === 1);
        assert.equal(under.length, 0, `${under.length} of ${count} are still under way`);
        const packedM = unitRadiusM(kind) * Math.sqrt(count / 0.6);
        for (const eid of hulls) {
          const offM = Math.hypot(Position.x[eid]! - 6500, Position.y[eid]! - 5400);
          // It may be shoved a little farther out by those that come after it.
          assert.ok(offM < packedM * 1.5, `one lies ${offM.toFixed(0)} m off its place`);
          assert.equal(Acoustic.sig[eid], statsFor(kind).sigIdle, 'a hull that lies there is loud');
        }
      });
    }

    it('and every hull begins the leg queued behind the first', () => {
      const { match, hulls } = fleet(UnitKind.Cruiser, 8, [3000, 7000]);
      advance(match, 180);
      for (const eid of hulls) {
        const offM = Math.hypot(Position.x[eid]! - 3000, Position.y[eid]! - 7000);
        assert.ok(offM < 600, `one is ${offM.toFixed(0)} m from where the second leg ends`);
      }
    });

    it('and so does that of a hull whose place another lies on, and cannot leave', () => {
      // A Harvester at the foot of a cliff, held there by a turret on each side, and
      // no orders. A Light Scout sent there pressed on it for good, a few metres short.
      const terrain = new Terrain(9000, 9000, 250, { floorM: 1800 });
      terrain.fillGround(4500, 0, 500, 9000, { floorM: 300 });
      const match = new Match(undefined, { fauna: false, seed: 3, terrain });
      match.addPlayer(0, Faction.Bathyarch);
      const own = { slot: 0, faction: Faction.Bathyarch, depth: 600 };
      const harvester = unitRadiusM(UnitKind.Harvester);
      const lies = { kind: UnitKind.Harvester, x: 4495, y: 5000 };
      spawnUnit(match.world, { ...own, ...lies });
      // Two turrets keep it from sliding up or down the wall.
      const offM = harvester + structureStatsFor(StructureKind.SentinelTurret).radiusM;
      for (const y of [5000 - offM, 5000 + offM]) {
        const turret = { kind: StructureKind.SentinelTurret, x: 4495, y, prebuilt: true };
        spawnStructure(match.world, { slot: 0, faction: Faction.Bathyarch, ...turret });
      }
      const eid = spawnUnit(match.world, { ...own, kind: UnitKind.LightScout, x: 3500, y: 5000 });
      match.orderMove(0, eid, 4470, 5000);
      match.orderMove(0, eid, 3000, 6000, true);
      advance(match, 90);
      const left = Math.hypot(Position.x[eid]! - 3000, Position.y[eid]! - 6000);
      assert.ok(left < 10, `the leg queued behind it ends ${left.toFixed(0)} m off`);
    });

    it('but a hull sent off a companion it lies against sets out', () => {
      // Its new place is nearer the companion's than they can lie, and clear of the companion.
      const { match, hulls } = fleet(UnitKind.Cruiser, 2);
      advance(match, 90);
      const off = (eid: number) => Math.hypot(Position.x[eid]! - 6500, Position.y[eid]! - 5400);
      const [a, b] = hulls.sort((p, q) => off(p) - off(q)) as [number, number];
      const [dx, dy] = [Position.x[a]! - Position.x[b]!, Position.y[a]! - Position.y[b]!];
      const apartM = Math.hypot(dx, dy);
      const touchM = 2 * unitRadiusM(UnitKind.Cruiser);
      assert.ok(apartM < touchM + 5, 'the premise: they touch');
      const x = Position.x[a]! + (dx / apartM) * 60;
      const y = Position.y[a]! + (dy / apartM) * 60;
      assert.ok(Math.hypot(x - 6500, y - 5400) < touchM, 'the premise: near the other’s place');
      // Not quite parted yet, as two that have just arrived are not.
      Position.x[b] = Position.x[b]! + (dx / apartM) * 2;
      Position.y[b] = Position.y[b]! + (dy / apartM) * 2;
      match.orderMove(0, a, x, y);
      advance(match, 20);
      const offM = Math.hypot(Position.x[a]! - x, Position.y[a]! - y);
      assert.ok(offM < 10, `it was sent 60 m, and is ${offM.toFixed(0)} m off its place`);
    });

    it('but a hull goes on past companions that lie short of the place', () => {
      // Parked by an earlier order 700 m out, on the way of one more that is sent there.
      const { match, hulls } = fleet(UnitKind.Corvette, 2);
      const [parked, sent] = hulls as [number, number];
      match.orderMove(0, parked, 5800, 5215);
      advance(match, 60);
      assert.equal(MoveOrder.active[sent], 0);
      const offM = Math.hypot(Position.x[sent]! - 6500, Position.y[sent]! - 5400);
      assert.ok(offM < 10, `it stopped ${offM.toFixed(0)} m short`);
    });
  });

  for (const [mapId, from, to] of [
    ['abyssal-rift-corridor', [6025, 3625], [6875, 3475]],
    ['ventfront-divide', [5725, 2625], [6225, 2275]],
  ] as const) {
    it(`never shoves a hull into the rock beside its fleet: ${mapId} (#2389)`, () => {
      // Eight hulls over deep ground, sent by one ordinary click along a cliff.
      // The ones behind press the ones in front along its edge.
      const match = new Match(mapById(mapId), { fauna: false, seed: 9 });
      match.addPlayer(0, Faction.Directorate);
      const { terrain } = match.world;
      const fleet = [...Array(8).keys()].map((i) => {
        const x = from[0] + (i % 4) * 60 - 90;
        const y = from[1] + (i >> 2) * 60 - 30;
        const depth = terrain.floorAt(x, y) - 30;
        const hull = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate };
        return spawnUnit(match.world, { ...hull, x, y, depth });
      });
      match.orderMoves(0, fleet, to[0], to[1], false, terrain.floorAt(to[0], to[1]));
      const inRock = new Set<number>();
      let worstM = 0;
      for (let t = 0; t < 20; t += 1 / SIM.TICK_HZ) {
        match.update(STEP_MS);
        for (const eid of fleet) {
          const floorM = terrain.floorAt(Position.x[eid]!, Position.y[eid]!);
          const underM = Position.depth[eid]! - floorM;
          if (underM <= 0) continue;
          inRock.add(eid);
          worstM = Math.max(worstM, underM);
        }
      }
      assert.equal(
        inRock.size,
        0,
        `${inRock.size} of 8 in the rock, up to ${worstM.toFixed(0)} m under its top`
      );
    });
  }

  it('does not change what movement was already for', () => {
    // Separation is a correction, not a replacement: a lone unit must still
    // arrive exactly where it was sent, and silent running must still be slow.
    const match = new Match(undefined, { fauna: false, seed: 7 });
    match.addPlayer(0, Faction.Bathyarch);
    advance(match, 0.5);

    const lone = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 1500,
      y: 6500,
    });
    match.orderMove(0, lone, 2500, 6500);
    advance(match, 20);
    assert.ok(
      Math.hypot(Position.x[lone]! - 2500, Position.y[lone]! - 6500) < 10,
      'an unobstructed hull still arrives where it was sent'
    );

    const quiet = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 1500,
      y: 500,
    });
    SilentRunning.active[quiet] = 1;
    match.orderMove(0, quiet, 7000, 500);
    advance(match, 5);
    const travelled = Position.x[quiet]! - 1500;
    const full = statsFor(UnitKind.Corvette).speed * 5;
    assert.ok(travelled < full * 0.7, 'silent running still costs speed');
  });

  it('stays inside the 60 Hz per-tick work budget with a crowd', () => {
    // Counted work, not wall clock — and this assertion used to be the second
    // kind. It read `perTick < 8` over 300 steps, which is the exact pattern
    // the Echo pass's budget in match.test.ts abandoned after an eightfold
    // spread on identical work failed CI once. A crowd of 200 hulls on a
    // shared runner is the noisiest place in the suite to take that sample,
    // and a stopwatch cannot tell a busy runner from a broadphase that quietly
    // stopped pruning. The second is the failure worth catching, and the
    // counters in sim/stepWork.ts are what catch it.
    const HULLS = 200;
    const match = new Match(undefined, { fauna: false, seed: 8 });
    for (let slot = 0; slot < 4; slot++) match.addPlayer(slot, slot as Faction);
    // Deliberately clustered so separation has real work to do.
    for (let i = 0; i < HULLS; i++) {
      spawnUnit(match.world, {
        kind: (i % 5) as UnitKind,
        slot: i % 4,
        faction: (i % 4) as Faction,
        x: 3600 + ((i * 37) % 800),
        y: 3600 + ((i * 53) % 800),
      });
    }
    for (let i = 0; i < 120; i++) match.update(STEP_MS);

    const started = performance.now();
    const steps = 300;
    for (let i = 0; i < steps; i++) match.update(STEP_MS);
    const perTick = (performance.now() - started) / steps;
    const work = match.worstStepWork;

    // Every hull against every other is 19,900 pairs a tick before a single
    // structure is counted. Measured worst tick: 4,349. The budget is headroom
    // over that for ordinary tuning of SEPARATION.CELL_M, and nowhere near
    // enough to hide the grid going away.
    const PAIR_BUDGET = 8_000;
    assert.ok(
      work.separationPairs <= PAIR_BUDGET,
      `separation did ${work.separationPairs} pair tests in its worst tick, ` +
        `budget ${PAIR_BUDGET} (all-pairs would be ${(HULLS * (HULLS - 1)) / 2})`
    );
    assert.ok(
      work.separationPairs < (HULLS * (HULLS - 1)) / 2,
      'the broadphase must prune something — this is all-pairs or worse'
    );

    // The cheap half, and the one that catches a cell size that has drifted
    // away from the radii it is queried at: a grid too fine walks a rectangle
    // of empty water per hull, and neither failure moves the pair count.
    // Measured worst tick: 2,768.
    const CELL_BUDGET = 6_000;
    assert.ok(
      work.separationCells <= CELL_BUDGET,
      `separation probed ${work.separationCells} cells in its worst tick, budget ${CELL_BUDGET}`
    );

    // Target acquisition genuinely *is* all-pairs today — every shooter walks
    // every targetable entity — so this budget pins the current design rather
    // than proving a broadphase. That is still worth asserting: it is by far
    // the largest counted number in a crowded step (measured worst tick:
    // 38,528, against 8,619 for the whole of separation), so it is where the
    // 60 Hz step will run out of room first, and a change that walks the
    // candidates more than once per shooter fails here instead of arriving as
    // a frame-rate report.
    const ACQUISITION_BUDGET = 45_000;
    assert.ok(
      work.acquisitionPairs <= ACQUISITION_BUDGET,
      `combat considered ${work.acquisitionPairs} candidates in its worst tick, ` +
        `budget ${ACQUISITION_BUDGET}`
    );

    // The clock is still worth seeing, and still not worth failing on.
    console.log(
      `      separation crowd, ${HULLS} hulls: ${work.separationPairs} pair tests, ` +
        `${work.separationCells} cell probes, ${work.acquisitionPairs} acquisition candidates, ` +
        `worst tick ${match.worstStepMsCost.toFixed(3)} ms (${perTick.toFixed(3)} ms/tick mean)`
    );
  });

  it('stays inside it where a work holds hulls in depth, with the whole crowd diving', () => {
    // On the Kelp Labyrinth the depth system asks what is over and under a hull
    // that changes depth (docs/systems-depth.md §2, #2370). Asked every tick, the
    // crowd probed 6,798 cells; asked on the tick a hull meets a work's own foot
    // or roof, 4,408.
    const HULLS = 200;
    const match = new Match(KELP_LABYRINTH, { fauna: false, seed: 8 });
    for (let slot = 0; slot < 4; slot++) match.addPlayer(slot, slot as Faction);
    for (let i = 0; i < 24; i++) {
      spawnStructure(match.world, {
        kind: StructureKind.SentinelTurret,
        slot: i % 4,
        faction: (i % 4) as Faction,
        x: 3500 + (i % 6) * 200,
        y: 3500 + Math.floor(i / 6) * 250,
        prebuilt: true,
      });
    }
    const crowd = Array.from({ length: HULLS }, (_, i) => {
      const eid = spawnUnit(match.world, {
        kind: (i % 5) as UnitKind,
        slot: i % 4,
        faction: (i % 4) as Faction,
        x: 3600 + ((i * 37) % 800),
        y: 3600 + ((i * 53) % 800),
      });
      // Turrets among them, and this counts a crowd rather than a fight.
      Health.max[eid] = Health.hp[eid] = 1e7;
      return eid;
    });
    for (let i = 0; i < 420; i++) {
      if (i % 200 === 0) {
        for (const [k, eid] of crowd.entries()) match.orderDepth(k % 4, eid, i % 400 ? 500 : 2300);
      }
      match.update(STEP_MS);
    }
    const { separationPairs, separationCells } = match.worstStepWork;
    assert.ok(separationPairs <= 8_000, `${separationPairs} pair tests in the worst tick`);
    assert.ok(separationCells <= 6_000, `${separationCells} cells probed in the worst tick`);
  });

  it('does not raise the acquisition worst case by giving ordered guns point defence', () => {
    // #617 hoisted the point-defence scan above the ordered branch, so every
    // armed hull now walks the inbound list where only idle ones used to. The
    // owner's decision asked for that cost to be measured against the budget
    // above — "a saturation volley is the case to measure, not a quiet board".
    //
    // Measured here, 200 hulls with a 48-round volley fired into them from
    // standoff (44 alive at the peak), worst tick inside the volley window:
    //
    // | Hulls under an attack order | before #617 | after |
    // | --- | --- | --- |
    // | none | 49,557 | 49,557 |
    // | half | 27,538 | 30,810 |
    // | all  |  3,840 | 11,520 |
    //
    // The shape of that table is the argument, and it is not a coincidence of
    // this board. Acquisition work is *monotone decreasing* in the number of
    // hulls under an order, before and after alike, because an ordered shooter
    // skips the auto-acquire walk over every targetable entity on the map —
    // two hundred candidates here — and the inbound list it now walks instead
    // is a few dozen. So the maximum over every mix of orders is the all-idle
    // arm, and this change leaves that arm byte-identical. Hoisting the scan
    // cannot raise the worst case; it can only fill in the cheap end.
    //
    // The all-idle figure is over the 45,000 budget, and that is a finding
    // rather than a regression: it is the same 49,557 on `main`, it is the
    // idle scan that has always been there, and it is all-pairs against
    // ordnance exactly as the hull walk is all-pairs against hulls. It is not
    // asserted here, because pinning it would be recording a known overrun as
    // acceptable, and it is not #617's to fix. What is asserted is the part
    // this change is answerable for: the arm it adds cost to fits, and no arm
    // costs more than the idle one it is bounded by.
    const HULLS = 200;
    const VOLLEY = 48;

    const worstOverVolley = (orderedFraction: number): { work: number; live: number } => {
      const match = new Match(undefined, { fauna: false, seed: 8 });
      for (let slot = 0; slot < 4; slot++) match.addPlayer(slot, slot as Faction);
      const hulls: number[] = [];
      for (let i = 0; i < HULLS; i++) {
        hulls.push(
          spawnUnit(match.world, {
            kind: (i % 5) as UnitKind,
            slot: i % 4,
            faction: (i % 4) as Faction,
            x: 3600 + ((i * 37) % 800),
            y: 3600 + ((i * 53) % 800),
          })
        );
      }
      for (let i = 0; i < 120; i++) match.update(STEP_MS);

      // Standoff, and deliberately not seeking: a seeker inside a crowd this
      // dense detonates within a tick or two, which measures a board with
      // three rounds in the water rather than a saturation volley. Pointed
      // outward for the same reason. What is under test is the cost of the
      // scan, and the scan does not care why the round is where it is.
      const depth = Position.depth[hulls[0]!]!;
      for (let i = 0; i < VOLLEY; i++) {
        const bearing = (i * 2 * Math.PI) / VOLLEY;
        spawnOrdnance(match.world, {
          kind: OrdnanceKind.Torpedo,
          slot: 0,
          faction: Faction.Bathyarch,
          x: 4000 + 760 * Math.cos(bearing),
          y: 4000 + 760 * Math.sin(bearing),
          depth,
          heading: bearing,
          pressureRating: 2000,
          seekerHyd: 0,
        });
      }

      let work = 0;
      let live = 0;
      for (let t = 0; t < 120; t++) {
        // Re-applied every tick, and written to the field rather than ordered
        // through `Match`, for the reason countermeasures.test.ts gives: what
        // is under test is the state `combatSystem` reads. Re-applied because
        // hulls die in a crowd this dense and a lapsed order would quietly
        // turn an ordered arm back into an idle one.
        for (let i = 0; i < Math.round(HULLS * orderedFraction); i++) {
          const eid = hulls[i]!;
          const foe = hulls[(i + 1) % HULLS]!;
          if (Health.hp[eid]! > 0 && Health.hp[foe]! > 0) Weapon.orderedTargetEid[eid] = foe;
        }
        match.update(STEP_MS);
        work = Math.max(work, match.stepWorkLastTick.acquisitionPairs);
        let alive = 0;
        const inWater = liveOrdnance(match.world);
        for (let j = 0; j < inWater.length; j++) if (Health.hp[inWater[j]!]! > 0) alive++;
        live = Math.max(live, alive);
      }
      return { work, live };
    };

    const idle = worstOverVolley(0);
    const half = worstOverVolley(0.5);
    const ordered = worstOverVolley(1);

    const ACQUISITION_BUDGET = 45_000;
    assert.ok(
      ordered.work <= ACQUISITION_BUDGET,
      `every hull under an order considered ${ordered.work} candidates in its worst tick ` +
        `with ${ordered.live} rounds in the water, budget ${ACQUISITION_BUDGET}`
    );
    // The bound, and the reason the worst case cannot move: whatever an ordered
    // gun now spends on the inbound list, it was already saving on a candidate
    // walk that is longer. If this ever inverts, the scan has stopped being
    // bounded by the thing it replaced and the budget conversation is real.
    assert.ok(
      ordered.work <= half.work && half.work <= idle.work,
      `acquisition work must fall as orders are added, not rise: ` +
        `idle ${idle.work}, half ${half.work}, ordered ${ordered.work}`
    );

    console.log(
      `      saturation volley, ${HULLS} hulls, ${idle.live} rounds in the water: ` +
        `${idle.work} acquisition candidates idle, ${half.work} half-ordered, ` +
        `${ordered.work} all ordered (budget ${ACQUISITION_BUDGET}; the idle arm is the ` +
        `pre-existing all-pairs scan and is unchanged by #617)`
    );
  });

  it('counts the same work twice from one seed', () => {
    // The counters are only a budget if they are a property of the algorithm
    // rather than of the run. Two identical matches must agree exactly —
    // otherwise a threshold set from one machine's figure means nothing on
    // another, which is the whole complaint against the stopwatch above.
    const run = (): string => {
      const match = new Match(undefined, { fauna: false, seed: 21 });
      for (let slot = 0; slot < 2; slot++) match.addPlayer(slot, slot as Faction);
      for (let i = 0; i < 24; i++) {
        spawnUnit(match.world, {
          kind: (i % 5) as UnitKind,
          slot: i % 2,
          faction: (i % 2) as Faction,
          x: 3600 + ((i * 37) % 400),
          y: 3600 + ((i * 53) % 400),
        });
      }
      for (let i = 0; i < 180; i++) match.update(STEP_MS);
      return JSON.stringify(match.worstStepWork);
    };

    assert.equal(run(), run(), 'counted work must not depend on the run');
  });

  it('is deterministic', () => {
    const run = () => {
      const match = new Match(undefined, { fauna: false, seed: 9 });
      match.addPlayer(0, Faction.Bathyarch);
      advance(match, 0.5);
      const fleet = Array.from({ length: 8 }, (_, i) =>
        spawnUnit(match.world, {
          kind: UnitKind.Corvette,
          slot: 0,
          faction: Faction.Bathyarch,
          x: 4000,
          y: 4000 + i,
        })
      );
      advance(match, 5);
      return fleet.map((e) => `${Position.x[e]!.toFixed(6)},${Position.y[e]!.toFixed(6)}`);
    };
    assert.deepEqual(run(), run(), 'the coincident-hull tie-break must not vary between runs');
  });

  it('picks the same tie-break axis for a second match in the same process', () => {
    // The test above proves one match replays itself; this one proves a match
    // does not depend on what the *process* did before it. Two hulls on exactly
    // the same coordinate have no axis to separate along, so the pass invents
    // one — and it has to invent it from match-local ids. bitecs hands out
    // entity ids from a counter that keeps climbing for the life of the server,
    // so seeding the angle from those meant the fiftieth match of the day
    // unstacked a rally point differently from the first, and a replay taken
    // from one refused to reproduce in the other.
    const stackedPair = () => {
      const match = new Match(undefined, { fauna: false, seed: 23 });
      const x = 2200;
      const y = 2600;
      // Exactly the same coordinate, or the coincident branch never runs and
      // this test quietly stops testing anything.
      const pair = Array.from({ length: 2 }, () =>
        spawnUnit(match.world, {
          kind: UnitKind.Cruiser,
          slot: 0,
          faction: Faction.Bathyarch,
          x,
          y,
        })
      );
      advance(match, 4);
      // Relative to the shared spawn, so the comparison is about the axis the
      // tie-break chose and nothing else.
      return pair.map((eid) => ({ dx: Position.x[eid]! - x, dy: Position.y[eid]! - y }));
    };

    const first = stackedPair();
    const second = stackedPair();
    assert.ok(
      Math.hypot(first[0]!.dx, first[0]!.dy) > 0,
      'the pair must actually be separated for there to be an axis to compare'
    );
    assert.deepEqual(second, first, 'the tie-break must not notice how many matches preceded it');
  });

  it('leaves SEPARATION.STIFFNESS in a range that settles rather than oscillates', () => {
    assert.ok(SEPARATION.STIFFNESS > 0 && SEPARATION.STIFFNESS < 1);
  });
});
