/**
 * Floor-following — docs/systems-depth.md §2 "Steering along the ground".
 *
 * Since #1132 there is no order to follow the floor: a move onto the ground is
 * one. A move whose depth is within `FOLLOW_FLOOR.ENGAGE_WITHIN_M` of the floor
 * at its point engages it; a move into open water, a depth alone, an attack and
 * a harvest end it. Once engaged the promises are the old standing order's: it
 * holds the clearance, follows the ground down at a dive's rate and loudness
 * (and breaks Silent Running the way a dive does), rides the ground back up,
 * and disengages at the hull's PR edge rather than feeding it into crush.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEPTH,
  Faction,
  FOLLOW_FLOOR,
  ResourceKind,
  SIM,
  StructureKind,
  UnitKind,
} from '@echoes/shared';
import { removeEntity } from 'bitecs';
import { Match } from '../src/sim/match.ts';
import { SOLID, Terrain } from '../src/sim/terrain.ts';
import { spawnResourceNode, spawnStructure, spawnUnit } from '../src/sim/world.ts';
import {
  Acoustic,
  DepthOrder,
  Health,
  MoveOrder,
  Position,
  Posture,
  Pressure,
  SilentRunning,
} from '../src/sim/components.ts';
import {
  MAPS,
  MISSION_MAPS,
  VENTFRONT_DIVIDE,
  mapById,
  missionMapById,
  terrainFor,
  type MapDefinition,
} from '../src/sim/maps/index.ts';
import { Rng } from '../src/sim/rng.ts';

type Four = [number, number, number, number];
const STEP_MS = 1000 / SIM.TICK_HZ;
const MAP_M = 8000;
const EPS = DEPTH.ARRIVAL_EPSILON_M + 1;

const PLAIN: MapDefinition = { ...VENTFRONT_DIVIDE, id: 'test-follow', regions: [], hazards: [] };

function match(floorM: number): Match {
  return new Match(PLAIN, {
    fauna: false,
    seed: 33,
    terrain: new Terrain(MAP_M, MAP_M, 250, { floorM }),
  });
}

/** A match on ground of the test's own, the base out of its way in the far corner. */
function plainMatch(terrain: Terrain): Match {
  const spawns = [{ x: 3400, y: 3400, foundryOffsetX: 0, foundryOffsetY: 0 }];
  const m = new Match({ ...PLAIN, spawns }, { fauna: false, seed: 9, terrain });
  m.addPlayer(0, Faction.Directorate);
  return m;
}

function advance(m: Match, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * SIM.TICK_HZ); i++) m.update(STEP_MS);
}

/** A Bathyarch corvette: PR 2 through the faction baseline — Mid-Water is
 * theirs, the Abyssal is not, which is what the disengage test needs. */
function seat(m: Match, depth: number): number {
  return spawnUnit(m.world, {
    kind: UnitKind.Corvette,
    slot: 0,
    faction: Faction.Bathyarch,
    x: 1000,
    y: 4000,
    depth,
  });
}

/** A click on the ground under the hull: a move to where it stands, at the floor. */
function onTheGround(m: Match, eid: number, floorM: number): void {
  m.orderMove(0, eid, Position.x[eid]!, Position.y[eid]!, false, floorM);
}

describe('floor-following', () => {
  it('keeps an explicit near-floor destination fixed across mixed hulls and queued legs', () => {
    const m = match(1000);
    const shallow = seat(m, 300);
    const deep = seat(m, 500);
    m.orderMoves(0, [shallow, deep], 1500, 4000, false, 950, true);
    for (const eid of [shallow, deep]) {
      assert.equal(DepthOrder.follow[eid], 0);
      assert.equal(DepthOrder.targetM[eid], 950);
    }
    m.orderMoves(0, [shallow], 2000, 4000, true, 975, true);
    advance(m, 60);
    assert.equal(DepthOrder.follow[shallow], 0);
    assert.ok(Math.abs(Position.depth[shallow]! - 975) <= EPS);
    assert.ok(Math.abs(Position.x[shallow]! - 2000) <= 5);
  });

  it('refuses invalid fixed endpoints without replacing the active course or queue', () => {
    const m = match(1000);
    const eid = seat(m, 300);
    m.orderMove(0, eid, 1500, 4000, false, 600);
    m.orderMove(0, eid, 2000, 4000, true, 700);
    m.world.terrain.fillGround(3000, 3000, 250, 250, { floorM: 500, ceilingM: 500 });
    for (const [x, y, depth] of [
      [-1, 4000, 600],
      [MAP_M, 4000, 600],
      [3000, 4000, 1001],
      [3000, 3000, 500],
      [3000, 4000, undefined],
    ]) {
      m.orderMoves(0, [eid], x!, y!, false, depth, true);
      assert.equal(MoveOrder.x[eid], 1500);
      assert.equal(DepthOrder.targetM[eid], 600);
      assert.equal(m.world.orderQueues.get(eid)?.length, 1);
    }
  });

  it('rechecks a queued fixed endpoint if the ground changes before it begins', () => {
    const m = match(1000);
    const eid = seat(m, 300);
    m.orderMoves(0, [eid], 1500, 4000, false, 600, true);
    m.orderMoves(0, [eid], 2000, 4000, true, 950, true);
    m.world.terrain.fillGround(2000, 4000, 250, 250, { floorM: 800 });
    advance(m, 60);
    assert.equal(DepthOrder.follow[eid], 0);
    assert.ok(Math.abs(Position.x[eid]! - 1500) <= 5);
    assert.ok(Math.abs(Position.depth[eid]! - 600) <= EPS);
    assert.equal(m.world.orderQueues.get(eid), undefined);
  });

  it('is engaged by a move onto the ground, and settles at the clearance', () => {
    const m = match(1000);
    const eid = seat(m, 300);
    onTheGround(m, eid, 1000);
    assert.equal(DepthOrder.follow[eid], 1, 'the move is the engagement');
    advance(m, 20); // (970 − 300) / 45 ≈ 15 s of descent
    assert.ok(Math.abs(Position.depth[eid]! - (1000 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS);
    // Settled means settled: no order churn once on station.
    assert.equal(DepthOrder.active[eid], 0);
  });

  it('counts a move within ENGAGE_WITHIN_M of the floor as the ground, and no further', () => {
    const m = match(1000);
    const near = seat(m, 300);
    const far = seat(m, 300);
    m.orderMove(0, near, 1000, 4000, false, 1000 - FOLLOW_FLOOR.ENGAGE_WITHIN_M + 1);
    m.orderMove(0, far, 1000, 4000, false, 1000 - FOLLOW_FLOOR.ENGAGE_WITHIN_M - 1);
    assert.equal(DepthOrder.follow[near], 1, 'just inside the band follows the floor');
    assert.equal(DepthOrder.follow[far], 0, 'just outside it is open water');
    assert.equal(DepthOrder.targetM[far], 1000 - FOLLOW_FLOOR.ENGAGE_WITHIN_M - 1);
  });

  it('is ended by a move into open water, which holds that move’s depth', () => {
    const m = match(1000);
    const eid = seat(m, 300);
    onTheGround(m, eid, 1000);
    advance(m, 20);
    m.orderMove(0, eid, 3000, 4000, false, 600);
    assert.equal(DepthOrder.follow[eid], 0, 'the newer instruction wins');
    advance(m, 60);
    assert.ok(Math.abs(Position.x[eid]! - 3000) <= 5, `reached the order, at x ${Position.x[eid]}`);
    assert.ok(Math.abs(Position.depth[eid]! - 600) <= EPS, 'and held the depth it was given');
  });

  it('keeps following under a move that is a place alone', () => {
    // The commander's walks and a mission's beats name no depth; the mode the
    // hull is in is not theirs to end.
    const m = match(1000);
    const eid = seat(m, 970);
    onTheGround(m, eid, 1000);
    m.orderMove(0, eid, 3000, 4000);
    assert.equal(DepthOrder.follow[eid], 1);
  });

  it('follows the ground down as a dive — loud, whatever the posture', () => {
    const m = match(1000);
    const eid = seat(m, 300);
    onTheGround(m, eid, 1000);
    advance(m, 20);
    m.setSilentRunning(0, eid, true);
    advance(m, 1);
    assert.equal(SilentRunning.active[eid], 1, 'silent while on station');

    // The ground falls away beneath the hull — a mission collapse does this.
    m.world.terrain.fillGround(0, 0, MAP_M, MAP_M, { floorM: 1600 });
    advance(m, 2);
    assert.equal(DepthOrder.descending[eid], 1, 'mid-dive, and the flag says so');
    assert.equal(Acoustic.sig[eid], DEPTH.DESCENT_SIG, 'as loud as any dive');
    // Asked for since the order, so the newer instruction, and no order made this dive (#2573).
    assert.equal(SilentRunning.active[eid], 1, 'and the silence it was told to keep is kept');
    advance(m, 18);
    assert.ok(Math.abs(Position.depth[eid]! - (1600 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS);
  });

  it('keeps a silence asked for on the way down, for when the dive ends (#2573)', () => {
    // A dive that was ordered breaks the silence once, as it is given. One that followed the
    // floor broke it on every tick, so asking for it back on the way down did nothing, unsaid.
    for (const [how, dive] of [
      ['ordered', (m: Match, eid: number) => m.orderDepth(0, eid, 970)],
      ['following the floor', (m: Match, eid: number) => onTheGround(m, eid, 1000)],
    ] as const) {
      const m = match(1000);
      const eid = seat(m, 300);
      m.setSilentRunning(0, eid, true);
      dive(m, eid);
      advance(m, 5);
      assert.equal(SilentRunning.active[eid], 0, `${how}: a dive breaks the silence it finds`);
      m.setSilentRunning(0, eid, true);
      advance(m, 5);
      assert.equal(DepthOrder.descending[eid], 1, `${how}: the premise: still on its way down`);
      assert.equal(Acoustic.sig[eid], DEPTH.DESCENT_SIG, `${how}: and as loud as any dive`);
      advance(m, 10);
      assert.equal(DepthOrder.descending[eid], 0, `${how}: the premise: down`);
      assert.equal(SilentRunning.active[eid], 1, `${how}: the press was dropped`);
      assert.ok(Acoustic.sig[eid]! < 10, `${how}: at SIG ${Acoustic.sig[eid]}`);
    }
  });

  it('rides the ground back up, at the ascent rate', () => {
    const m = match(1600);
    const eid = seat(m, 300);
    onTheGround(m, eid, 1600);
    advance(m, 35);
    assert.ok(Math.abs(Position.depth[eid]! - (1600 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS);

    m.world.terrain.fillGround(0, 0, MAP_M, MAP_M, { floorM: 1000 });
    // (1570 − 970) / 15 = 40 s of ascent.
    advance(m, 45);
    assert.ok(Math.abs(Position.depth[eid]! - (1000 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS);
  });

  it('disengages at the PR edge instead of riding into crush', () => {
    const m = match(2600); // Abyssal ground; a PR-2 hull is not rated for it
    const eid = seat(m, 300);
    onTheGround(m, eid, 2600);
    advance(m, 5);
    assert.equal(DepthOrder.follow[eid], 0, 'the mode stood down');
    assert.ok(Math.abs(Position.depth[eid]! - 300) <= EPS, 'and the hull held its depth');
    assert.equal(Pressure.unhealable[eid], 0, 'not one metre of crush was spent for it');
  });

  describe('crosses ground too deep for it on its way (#2419)', () => {
    /** A Corvette on an 1,100 m floor; east of it a 2,600 m pocket, a 700 m terrace, a deep. */
    function overThePocket(x = 1000, depth = 600) {
      const terrain = new Terrain(8000, 1000, 250, { floorM: 1100 });
      terrain.fillGround(2000, 0, 1000, 1000, { floorM: 2600 });
      terrain.fillGround(6000, 0, 2000, 1000, { floorM: 2600 });
      terrain.fillGround(4000, 0, 2000, 1000, { floorM: 700 });
      const m = plainMatch(terrain);
      // The Consortium's: the Directorate's is rated for the pocket.
      const corvette = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Bathyarch };
      const eid = spawnUnit(m.world, { ...corvette, x, y: 500, depth });
      return { m, eid, terrain };
    }

    it('holding its depth there, and following again behind it', () => {
      const { m, eid, terrain } = overThePocket();
      m.orderMove(0, eid, 5000, 500, false, 700);
      let overM = 0;
      for (let t = 0; t < 200 && MoveOrder.active[eid]; t += 1 / SIM.TICK_HZ) {
        m.update(STEP_MS);
        if (terrain.floorAt(Position.x[eid]!, Position.y[eid]!) === 2600) {
          overM = Math.max(overM, Position.depth[eid]!);
        }
      }
      assert.equal(MoveOrder.active[eid], 0, `it stands at ${Position.depth[eid]!.toFixed(0)} m`);
      assert.ok(overM > 0 && overM <= 1100 - FOLLOW_FLOOR.CLEARANCE_M + EPS, `down to ${overM} m`);
      assert.equal(Pressure.unhealable[eid], 0, 'and no crush was spent on the way');
      assert.equal(DepthOrder.follow[eid], 1);
      advance(m, 30);
      assert.ok(Math.abs(Position.depth[eid]! - 670) <= EPS, 'it lies on its terrace');
    });

    it('and comes up its terrace, however deep it is as it comes to the pocket', () => {
      // On its dive to the floor it meets the pocket within metres of the terrace's height.
      // It stood down there, a metre under the edge, and stood at the terrace for good.
      const short: string[] = [];
      for (let depth = 690; depth <= 710; depth += 1) {
        const { m, eid } = overThePocket(1990, depth);
        m.orderMove(0, eid, 5000, 500, false, 700);
        advance(m, 120);
        const endsM = Position.depth[eid]!;
        if (MoveOrder.active[eid] || Math.abs(endsM - 670) > EPS) {
          short.push(`${depth}: x ${Position.x[eid]!.toFixed(0)}, ${endsM.toFixed(0)} m`);
        }
      }
      assert.deepEqual(short, [], 'each lies on its terrace');
    });

    it('and over its terrace into a deep it may not follow down, where it stands down', () => {
      const short: string[] = [];
      for (let depth = 690; depth <= 710; depth += 2) {
        const { m, eid } = overThePocket(1990, depth);
        m.orderMove(0, eid, 7000, 500, false, 2600);
        for (let t = 0; t < 240 && MoveOrder.active[eid]; t++) advance(m, 1);
        advance(m, 1);
        if (MoveOrder.active[eid] || DepthOrder.follow[eid] || Pressure.unhealable[eid]! > 0) {
          short.push(
            `${depth}: x ${Position.x[eid]!.toFixed(0)}, follows ${DepthOrder.follow[eid]}`
          );
        }
      }
      assert.deepEqual(short, [], 'each arrives uncrushed, and follows no more');
    });

    it('and through a stop on the way that is not its end: a fight, or a mission’s hold', () => {
      for (const how of ['fight', 'hold'] as const) {
        const { m, eid } = overThePocket();
        if (how === 'fight') {
          const foe = { kind: UnitKind.Corvette, slot: 1, faction: Faction.Pelagia };
          const at = { x: 2900, y: 500, depth: 1000 };
          const target = spawnUnit(m.world, { ...foe, ...at, weaponsCold: true });
          Health.hp[target] = Health.max[target] = 1e9;
          m.orderAttackMove(0, eid, 5000, 500, false, 700);
        } else m.orderMove(0, eid, 5000, 500, false, 700);
        for (let t = 0; t < 60 && Position.x[eid]! < 2100; t += 0.1) advance(m, 0.1);
        if (how === 'hold') {
          m.world.movementHeld.add(eid);
          MoveOrder.active[eid] = 0;
        }
        advance(m, 10);
        assert.equal(MoveOrder.active[eid], 0, `the premise: stopped by the ${how}`);
        assert.equal(m.world.terrain.floorAt(Position.x[eid]!, 500), 2600, 'over the pocket');
        assert.equal(DepthOrder.follow[eid], 1, `it stood down in the ${how}`);
      }
    });

    it('but where it is stopped there, it stands down', () => {
      const { m, eid } = overThePocket();
      m.orderMove(0, eid, 5000, 500, false, 700);
      for (let t = 0; t < 60 && Position.x[eid]! < 2400; t++) advance(m, 1);
      m.orderStop(0, eid);
      advance(m, 1);
      assert.equal(DepthOrder.follow[eid], 0);
    });

    it('and so does one stopped at the very depth it would follow at, already past its rating', () => {
      for (const depth of [2569, 2570.5, 2571, 2572, 2573]) {
        const { m, eid } = overThePocket(2500, depth);
        m.orderMove(0, eid, 5000, 500, false, 700);
        m.orderStop(0, eid);
        advance(m, 1);
        assert.equal(DepthOrder.follow[eid], 0, `from ${depth} m`);
      }
    });

    it('and one past its rating climbs onto ground that is past it too', () => {
      // Rated to 400 m, under a roof at 700 with a 900 m terrace, which it holds at 870.
      const terrain = new Terrain(4000, 1000, 250, { floorM: 1800 });
      terrain.fillGround(0, 0, 2000, 1000, { floorM: 1800, ceilingM: 700 });
      terrain.fillGround(2000, 0, 2000, 1000, { floorM: 900, ceilingM: 700 });
      const m = plainMatch(terrain);
      const scout = { kind: UnitKind.LightScout, slot: 0, faction: Faction.Pelagia };
      const eid = spawnUnit(m.world, { ...scout, x: 1000, y: 500, depth: 1026 });
      Health.hp[eid] = Health.max[eid] = 1e9;
      m.orderMove(0, eid, 3000, 500, false, 900);
      for (let t = 0; t < 120 && MoveOrder.active[eid]; t++) advance(m, 1);
      assert.equal(MoveOrder.active[eid], 0, `it stands at x ${Position.x[eid]!.toFixed(0)}`);
    });
  });

  it('stops where a depth order stops: DEPTH.MAX_M, still engaged (#1179)', () => {
    // Ground deeper than the deepest orderable depth. A click on it orders
    // DEPTH.MAX_M, which is on the ground there by the rule's own reading, and
    // a hull rated for the Abyssal band follows it down to 3,000 m and holds,
    // as a depth order to 3,000 m would — rather than riding on to the floor
    // less the clearance, the water every mission map below 3,000 m says
    // nothing reaches.
    const m = match(4000);
    const eid = spawnUnit(m.world, {
      kind: UnitKind.AbyssalSubmersible,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 1000,
      y: 4000,
      depth: 2600,
    });
    onTheGround(m, eid, DEPTH.MAX_M);
    assert.equal(DepthOrder.follow[eid], 1, 'MAX_M over deeper ground is the ground');
    advance(m, 30); // (3000 − 2600) / 45 ≈ 9 s of descent, then station
    assert.ok(Math.abs(Position.depth[eid]! - DEPTH.MAX_M) <= EPS, 'held at DEPTH.MAX_M');
    assert.equal(DepthOrder.follow[eid], 1, 'and still following, not disengaged');
    assert.equal(Pressure.unhealable[eid], 0, 'with no crush spent on the way');
  });

  it('refuses a move whose depth is outside the column, place and all', () => {
    const m = match(1000);
    const eid = seat(m, 300);
    m.orderMove(0, eid, 3000, 4000, false, DEPTH.MAX_M + 1);
    m.orderMove(0, eid, 3000, 4000, false, Number.NaN);
    assert.equal(MoveOrder.active[eid], 0, 'no half of the order ran');
    assert.equal(DepthOrder.active[eid], 0);
    assert.equal(DepthOrder.follow[eid], 0);
  });

  it('decides a queued leg’s depth as the leg begins', () => {
    const m = match(1000);
    const eid = seat(m, 300);
    m.orderMove(0, eid, 1500, 4000, false, 600);
    m.orderMove(0, eid, 2000, 4000, true, 1000);
    assert.equal(DepthOrder.follow[eid], 0, 'the queued leg has not begun');
    advance(m, 60);
    assert.ok(Math.abs(Position.x[eid]! - 2000) <= 5, `walked both legs, at x ${Position.x[eid]}`);
    assert.equal(DepthOrder.follow[eid], 1, 'and the second, on the ground, follows it');
    assert.ok(Math.abs(Position.depth[eid]! - (1000 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS);
  });

  it('drops a leg in flight that is not its own when it engages', () => {
    // A dive to the seabed has just been ordered when a click lands on the
    // ground under a hull still at the clearance. The mode retargets only past
    // the arrival epsilon and the hull has not moved, so without the drop the
    // dive runs on — loud — until the hull has sunk that far into the
    // clearance. With it, nothing runs at all.
    const m = match(1000);
    const eid = seat(m, 1000 - FOLLOW_FLOOR.CLEARANCE_M);
    m.orderDepth(0, eid, 1000);
    onTheGround(m, eid, 1000);
    let descended = false;
    for (let tick = 0; tick < 12; tick++) {
      m.update(STEP_MS);
      if (DepthOrder.descending[eid] === 1) descended = true;
    }
    assert.equal(descended, false, 'not one tick at a dive’s SIG');
    assert.equal(Position.depth[eid], 1000 - FOLLOW_FLOOR.CLEARANCE_M, 'held where it stood');
    assert.equal(DepthOrder.follow[eid], 1);
  });

  it('climbs out of a pit it followed into, toward where it is ordered (#1193)', () => {
    // Ground at 1,700 m with a 1,750 m pit. A follower in the pit holds
    // 1,720 m, which the ground beside it refuses; ordered out, it reads the
    // ground ahead, rises to that ground's clearance before the edge, and
    // crosses — "up for free" (docs/systems-depth.md §2). Before #1193 it
    // was stopped at the pit's edge, holding 1,720 m.
    const m = match(1700);
    m.world.terrain.fillGround(1000, 3750, 500, 500, { floorM: 1750 });
    const eid = seat(m, 1720);
    Position.x[eid] = 1250;
    Position.y[eid] = 4000;
    onTheGround(m, eid, 1750);
    advance(m, 5);
    assert.ok(Math.abs(Position.depth[eid]! - (1750 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS);
    m.orderMove(0, eid, 2250, 4000, false, 1700);
    advance(m, 120);
    assert.ok(Math.abs(Position.x[eid]! - 2250) <= 5, `reached the order, at x ${Position.x[eid]}`);
    assert.ok(Math.abs(Position.depth[eid]! - (1700 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS);
    assert.equal(DepthOrder.follow[eid], 1, 'still following');
  });

  it('reads the ground on its route, not on the line to the order, and stays silent (#1193)', () => {
    // A 1,000 m ridge across 1,700 m ground, between the hull and its order.
    // The route at 1,670 m goes round the ridge's end, over 1,700 m ground the
    // whole way, so a follower holds 1,670 m and never dives. Reading the
    // straight line to the order instead lifted it beside the ridge and dived
    // it back, breaking Silent Running over ground it never crossed.
    const m = match(1700);
    m.world.terrain.fillGround(2750, 2500, 500, 3000, { floorM: 1000 });
    const eid = seat(m, 1670);
    onTheGround(m, eid, 1700);
    m.setSilentRunning(0, eid, true);
    advance(m, 1);
    m.orderMove(0, eid, 5000, 4000, false, 1700);
    let shallowest = Position.depth[eid]!;
    for (let s = 0; s < 600 && Math.abs(Position.x[eid]! - 5000) > 5; s++) {
      advance(m, 1);
      shallowest = Math.min(shallowest, Position.depth[eid]!);
    }
    assert.ok(Math.abs(Position.x[eid]! - 5000) <= 5, `reached the order, at x ${Position.x[eid]}`);
    assert.ok(shallowest >= 1670 - EPS, `held 1,670 m round the ridge, rose to ${shallowest}`);
    assert.equal(SilentRunning.active[eid], 1, 'and never dived, so never broke silence');
  });

  it('holds under a roof ahead, not over it (#1193)', () => {
    // A corridor of 1,700 m ground walled with rock north and south, with
    // one roofed cell across it (ceiling 1,665 m, floor 1,690 m): the only way
    // east. A follower at 1,670 m fits under that roof. Reading the roofed
    // cell's floor alone would lift it to 1,660 m before the cell, above the
    // roof, where the cell refuses it for good; it holds at the roof instead,
    // passes under it, and reaches the order.
    const m = match(1700);
    for (const y of [2500, 3500]) {
      m.world.terrain.fillGround(0, y, MAP_M, 500, { floorM: 100, ceilingM: 200 });
    }
    m.world.terrain.fillGround(3000, 3000, 250, 500, { floorM: 1690, ceilingM: 1665 });
    const eid = seat(m, 1670);
    Position.x[eid] = 2125;
    Position.y[eid] = 3250;
    onTheGround(m, eid, 1700);
    advance(m, 2);
    m.orderMove(0, eid, 4125, 3250, false, 1700);
    advance(m, 240);
    assert.ok(Math.abs(Position.x[eid]! - 4125) <= 5, `reached the order, at x ${Position.x[eid]}`);
    assert.ok(Math.abs(Position.depth[eid]! - (1700 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS);
  });

  it('is replaced by a depth alone — the newer instruction wins', () => {
    const m = match(1000);
    const eid = seat(m, 300);
    onTheGround(m, eid, 1000);
    advance(m, 5);
    m.orderDepth(0, eid, 400);
    assert.equal(DepthOrder.follow[eid], 0);
    advance(m, 15);
    assert.ok(Math.abs(Position.depth[eid]! - 400) <= EPS, 'the depth order is what ran');
  });

  it('is ended by an attack, whatever its handle names, and the leg in flight is finished', () => {
    // A handle no contact answers to: the attack is refused further in, and
    // the floor is let go of before that, so whether a hull stops following
    // says nothing about what the handle named.
    const m = match(1000);
    const eid = seat(m, 300);
    onTheGround(m, eid, 1000);
    advance(m, 5); // mid-descent, on the mode's own leg to 970 m
    assert.ok(Position.depth[eid]! > 300 + EPS, 'the descent had begun');
    m.orderAttackContact(0, eid, 987_654);
    assert.equal(DepthOrder.follow[eid], 0, 'an attack keeps a depth of its own');
    advance(m, 20);
    assert.ok(
      Math.abs(Position.depth[eid]! - (1000 - FOLLOW_FLOOR.CLEARANCE_M)) <= EPS,
      'the descent it was on is finished, and held'
    );
  });

  it('is ended by a harvest, whose loop orders its own depth', () => {
    const m = match(1000);
    const node = spawnResourceNode(m.world, 1200, 4000);
    const eid = spawnUnit(m.world, {
      kind: UnitKind.Harvester,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 1000,
      y: 4000,
      depth: 300,
    });
    onTheGround(m, eid, 1000);
    assert.equal(DepthOrder.follow[eid], 1);
    m.orderHarvest(0, eid, node);
    assert.equal(DepthOrder.follow[eid], 0);
  });

  it('is left standing by stop and by hold position', () => {
    const m = match(1000);
    const eid = seat(m, 970);
    onTheGround(m, eid, 1000);
    m.orderStop(0, eid);
    assert.equal(DepthOrder.follow[eid], 1, 'stop halts the course, not the station');
    m.orderHold(0, eid, true);
    assert.equal(DepthOrder.follow[eid], 1, 'and so does hold position');
  });
});

/** One hull on the floor of a shipped map, alone, sent by an ordinary click. */
function sent(
  mapId: string,
  kind: UnitKind,
  from: readonly [number, number],
  to: readonly [number, number],
  past: { building?: [StructureKind, number, number]; current?: MapDefinition['hazards'][0] } = {}
) {
  const map = (mapById(mapId) ?? missionMapById(mapId))!;
  const hazards = past.current === undefined ? map.hazards : [...map.hazards, past.current];
  const m = new Match({ ...map, hazards }, { fauna: false, seed: 9 });
  m.addPlayer(0, Faction.Directorate);
  if (past.building !== undefined) {
    const [work, x, y] = past.building;
    const own = { slot: 0, faction: Faction.Directorate, prebuilt: true };
    spawnStructure(m.world, { kind: work, x, y, ...own });
  }
  return followed(m, kind, from, to);
}

/** The trip of one hull on the floor, sent by an ordinary click: whether it ends in 600 s. */
function followed(
  m: Match,
  kind: UnitKind,
  from: readonly [number, number],
  to: readonly [number, number]
) {
  const { terrain } = m.world;
  const eid = spawnUnit(m.world, {
    kind,
    slot: 0,
    faction: Faction.Directorate,
    x: from[0],
    y: from[1],
    depth: terrain.floorAt(...from) - FOLLOW_FLOOR.CLEARANCE_M,
  });
  // The trip is the subject, not what the deep does to a hull rated short of it.
  Health.hp[eid] = Health.max[eid] = 1e9;
  m.orderMove(0, eid, ...to, false, terrain.floorAt(...to));
  // A dive is over 20 m: beside a wall a follower rises and settles a few (#2385).
  let dives = 0;
  let fromM = Position.depth[eid]!;
  let counted = false;
  let highestM = fromM;
  for (let t = 0; MoveOrder.active[eid] === 1 && t < 600; t += 1 / SIM.TICK_HZ) {
    m.update(STEP_MS);
    const depthM = Position.depth[eid]!;
    highestM = Math.min(highestM, depthM);
    if (DepthOrder.descending[eid] !== 1) {
      fromM = depthM;
      counted = false;
    } else if (depthM - fromM > 20 && !counted) {
      dives++;
      counted = true;
    }
  }
  const offM = Math.hypot(Position.x[eid]! - to[0], Position.y[eid]! - to[1]);
  return { arrived: MoveOrder.active[eid] === 0, dives, highestM, offM };
}

describe('a climb is kept, and so is the way it opens (#2391)', () => {
  it('takes a hull out of one basin of the Rift and into the next, over the shelf between', () => {
    // It used to dive back at the wall between them 69 times in 750 s.
    const trip = sent('abyssal-rift-corridor', UnitKind.Cruiser, [2955, 2415], [7299, 2837]);
    assert.ok(trip.arrived, `still under way after 600 s, with ${trip.dives} dives begun`);
    assert.ok(trip.dives <= 3, `it began ${trip.dives} dives`);
    // The shelf is at 1,400 m, and the wall it climbed at, over the layer, at 380.
    assert.ok(trip.highestM > 1300, `it was up at ${trip.highestM.toFixed(0)} m`);
  });

  it('brings one home up its terrace by a way that at first only leads nearer it', () => {
    // From the Ventfront's northern deep. No route reaches the terrace until the hull
    // is up it: level with the 2,600 m ground, one ends at a better place to climb.
    const trip = sent('ventfront-divide', UnitKind.LightScout, [1771, 134], [711, 2459]);
    assert.ok(trip.arrived, `still under way after 600 s, with ${trip.dives} dives begun`);
    assert.equal(trip.dives, 0, `it began ${trip.dives} dives on the way up`);
  });

  it('keeps the climb while a current pushes the hull along the wall', () => {
    // The first trip again, with a cold current laid along the wall it climbs at.
    const current = { kind: 'cold-shock', x: 3112, y: 2838, radiusM: 700, flowDeg: 90 } as const;
    const [from, to] = [[2955, 2415] as const, [7299, 2837] as const];
    const trip = sent('abyssal-rift-corridor', UnitKind.Cruiser, from, to, { current });
    assert.ok(trip.arrived, `still under way after 600 s, with ${trip.dives} dives begun`);
    assert.ok(trip.dives <= 3, `it began ${trip.dives} dives`);
  });

  it('keeps the climb while its own Foundry pushes the hull along the wall', () => {
    const trip = sent('ventfront-divide', UnitKind.Cruiser, [3094, 414], [1659, 7215]);
    assert.ok(trip.arrived, `still under way after 600 s, with ${trip.dives} dives begun`);
    assert.ok(trip.dives <= 3, `it began ${trip.dives} dives`);
  });

  // A route ends at a cell's centre, and a hull held off that never began its climb.
  for (const [where, mapId, kind, from, to, building] of [
    [
      // Level with the 1,400 m ground its route ends one cell nearer, at the turret.
      'beside the last of its way',
      'abyssal-rift-corridor',
      UnitKind.Harvester,
      [2982, 2894],
      [1836, 3618],
      [StructureKind.SentinelTurret, 2144, 3648],
    ],
    [
      'over all of it, so the hull stays a cell away',
      'ventfront-divide',
      UnitKind.Corvette,
      [4373, 4203],
      [891, 2691],
      [StructureKind.VentTap, 1375, 2875],
    ],
  ] as const) {
    it(`climbs where a building holds it off: ${where}`, () => {
      const trip = sent(mapId, kind, from, to, { building: [...building] });
      assert.ok(trip.arrived, `still under way after 600 s, up at ${trip.highestM.toFixed(0)} m`);
      assert.ok(trip.offM < 10, `it ended ${trip.offM.toFixed(0)} m short`);
    });
  }

  /**
   * How far from the turret its route ends at a Corvette stands, a minute on. It holds its
   * depth, and so it stops where its route ends: beside the turret.
   */
  function offTurretM(
    mapId: string,
    turret: readonly [number, number],
    from: readonly [number, number, number],
    to: readonly [number, number],
    held: { cutAtS: number } | { refineryAt: readonly [number, number] }
  ): number {
    const m = new Match(mapById(mapId), { fauna: false, seed: 9 });
    const own = { slot: 0, faction: Faction.Bathyarch };
    m.addPlayer(0, own.faction);
    const build = (kind: StructureKind, x: number, y: number) =>
      spawnStructure(m.world, { kind, x, y, ...own, prebuilt: true });
    build(StructureKind.SentinelTurret, ...turret);
    if ('refineryAt' in held) build(StructureKind.Refinery, ...held.refineryAt);
    const [x, y, depth] = from;
    const eid = spawnUnit(m.world, { kind: UnitKind.Corvette, x, y, depth, ...own });
    m.orderMove(0, eid, ...to);
    if ('cutAtS' in held) {
      advance(m, held.cutAtS);
      m.setEngineOff(0, eid, true);
      advance(m, 3);
      m.setEngineOff(0, eid, false);
    }
    advance(m, 60);
    return Math.hypot(Position.x[eid]! - turret[0], Position.y[eid]! - turret[1]);
  }

  it('and only there: one held up on the way sails on to that building', () => {
    const home = ['ventfront-divide', [1375, 875], [3100, 950, 1682], [1272, 1642]] as const;
    const basin = ['abyssal-rift-corridor', [2625, 3625], [2172, 3099, 2870], [544, 5664]] as const;
    const held = [
      ['its engine cut for 3 s, 1.6 km off', offTurretM(...home, { cutAtS: 1 })],
      ['its engine cut for 3 s, 440 m off', offTurretM(...basin, { cutAtS: 3 })],
      ['another building on the way', offTurretM(...home, { refineryAt: [2700, 933] })],
    ] as const;
    for (const [by, offM] of held) {
      assert.ok(offM < 200, `${by}: it stands ${offM.toFixed(0)} m from the turret`);
    }
  });

  for (const mapId of ['abyssal-rift-corridor', 'ventfront-divide']) {
    it(`brings every lone hull where it is sent along the floor: ${mapId}`, () => {
      const map = mapById(mapId)!;
      const terrain = terrainFor(map);
      const rng = new Rng(2391);
      const place = (fits: (floorM: number) => boolean): [number, number] => {
        for (;;) {
          const x = 300 + rng.next() * (map.widthM - 600);
          const y = 300 + rng.next() * (map.heightM - 600);
          const byBase = map.spawns.some((s) => Math.hypot(x - s.x, y - s.y) < 900);
          if (terrain.ceilingAt(x, y) === 0 && !byBase && fits(terrain.floorAt(x, y)))
            return [x, y];
        }
      };
      const deep = (floorM: number) => floorM >= 2500;
      const kinds = [UnitKind.LightScout, UnitKind.Corvette, UnitKind.Cruiser];
      const lost: string[] = [];
      for (let i = 0; i < 24; i++) {
        const from = place(deep);
        // Every other one home, up onto the ground the bases stand on.
        const to = place(i % 2 === 0 ? deep : (floorM) => floorM === 700);
        const trip = sent(mapId, kinds[i % 3]!, from, to);
        if (trip.arrived) continue;
        lost.push(`${from.map(Math.round)} to ${to.map(Math.round)}: ${trip.dives} dives`);
      }
      assert.deepEqual(lost, [], `${lost.length} of 24 never arrive`);
    });
  }
});

describe('a follower climbs and dives where its way does (#2409)', () => {
  // On each of these the straight line to the order misses where the way climbs or dives, and
  // the hull stood beside the rock for good.
  for (const [what, mapId, kind, from, to] of [
    ['over a sill to one side', 'fourth-trench', UnitKind.LightScout, [879, 177], [458, 3857]],
    ['down under a roof', 'holding-underworks', UnitKind.Corvette, [1785, 1365], [794, 2165]],
    ['up between two terraces', 'fourth-foot', UnitKind.LightScout, [1298, 1881], [2988, 3558]],
    ['round the end of a shelf', 'anholt-furrow', UnitKind.LightScout, [2699, 451], [345, 615]],
  ] as const) {
    it(`${what}: ${mapId}`, () => {
      const trip = sent(mapId, kind, from, to);
      assert.ok(trip.arrived, `still under way after 600 s, up at ${trip.highestM.toFixed(0)} m`);
      assert.ok(trip.dives <= 4, `it began ${trip.dives} dives`);
    });
  }

  it('and comes up to its rating first, where it was sent from below it', () => {
    // A Corvette 1,370 m under its rating, in the Ventfront's middle deep. On a first leg
    // down there it stopped following the floor, and stood at the wall for good.
    const m = new Match(mapById('ventfront-divide')!, { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Hadron);
    const { terrain } = m.world;
    const corvette = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Hadron };
    const eid = spawnUnit(m.world, { ...corvette, x: 5560, y: 1883, depth: 2570 });
    Health.hp[eid] = Health.max[eid] = 1e9;
    m.orderMove(0, eid, 1416, 1942, false, terrain.floorAt(1416, 1942));
    advance(m, 300);
    assert.equal(MoveOrder.active[eid], 0, `it is at ${Position.depth[eid]!.toFixed(0)} m`);
    assert.equal(DepthOrder.follow[eid], 1, 'it no longer follows the floor');
  });

  it('and is routed level again once it is given a depth of its own', () => {
    // Off the Rift's shelf, sent up onto its terrace.
    const m = new Match(mapById('abyssal-rift-corridor')!, { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Directorate);
    const { terrain } = m.world;
    const scout = { kind: UnitKind.LightScout, slot: 0, faction: Faction.Directorate };
    const eid = spawnUnit(m.world, { ...scout, x: 2448, y: 1160, depth: 1370 });
    m.orderMove(0, eid, 1027, 3037, false, terrain.floorAt(1027, 3037));
    for (let t = 0; t < 60 && !m.world.paths.get(eid)?.throughDepths; t++) advance(m, 1);
    const plan = m.world.paths.get(eid)!;
    assert.ok(plan.throughDepths && plan.depths.length > 0, 'the premise: it climbs or dives');
    m.orderDepth(0, eid, Position.depth[eid]! - 100);
    advance(m, 0.1);
    const now = m.world.paths.get(eid)!;
    assert.ok(!now.throughDepths && now.depths.length === 0, 'it still flies the old route');
  });

  it('and stays in water its next leg fits, however it gets there', () => {
    // On its dive to a roofed passage a Cruiser passed the corner of a cell too shallow for
    // the passage, was sent back out of it, and in again, 1,386 times in 600 s.
    const trip = sent('holding-underworks', UnitKind.Cruiser, [3713, 392], [3917, 2454.5]);
    assert.ok(trip.arrived, `still under way after 600 s, with ${trip.dives} dives begun`);
    assert.ok(trip.dives <= 3, `it began ${trip.dives} dives`);
  });
});

describe('a click home brings a hull up its own terrace (#2382)', () => {
  // Out by one click on the ground and back by another. Each stood at the terrace's foot.
  for (const [mapId, faction, kind, home, out] of [
    ['abyssal-rift-corridor', Faction.Bathyarch, UnitKind.Harvester, [558, 3378], [1064, 1169]],
    ['abyssal-rift-corridor', Faction.Bathyarch, UnitKind.Cruiser, [647, 2918], [119, 5296]],
    ['kelp-labyrinth', Faction.Hadron, UnitKind.LightScout, [1259, 557], [2185, 3780]],
    ['kelp-labyrinth', Faction.Hadron, UnitKind.Cruiser, [920, 527], [2993, 2933]],
  ] as const) {
    it(`${mapId}: ${UnitKind[kind]}, from ${out.join(', ')}`, () => {
      const m = new Match(mapById(mapId)!, { fauna: false, seed: 9 });
      m.addPlayer(0, faction);
      const { terrain } = m.world;
      const [x, y] = home;
      const eid = spawnUnit(m.world, { kind, slot: 0, faction, x, y, depth: 600 });
      for (const [tx, ty] of [out, home]) {
        m.orderMove(0, eid, tx, ty, false, terrain.floorAt(tx, ty));
        for (let t = 0; t < 300 && MoveOrder.active[eid]; t++) advance(m, 1);
      }
      const offM = Math.hypot(Position.x[eid]! - x, Position.y[eid]! - y);
      assert.ok(offM < 60, `${offM.toFixed(0)} m off, at ${Position.depth[eid]!.toFixed(0)} m`);
      assert.equal(terrain.floorAt(Position.x[eid]!, Position.y[eid]!), 700, 'on its terrace');
    });
  }
});

describe('a silent hull keeps its silence on a way that asks no dive of it (#2385)', () => {
  /** A hull lying at the clearance, running silent, sent along the floor. */
  function sentSilent(
    mapId: string,
    [faction, kind]: readonly [Faction, UnitKind],
    [x, y]: readonly [number, number],
    [tx, ty]: readonly [number, number]
  ) {
    const m = new Match(mapById(mapId)!, { fauna: false, seed: 9 });
    m.addPlayer(0, faction);
    const { terrain } = m.world;
    const depth = terrain.floorAt(x, y) - FOLLOW_FLOOR.CLEARANCE_M;
    const eid = spawnUnit(m.world, { kind, slot: 0, faction, x, y, depth });
    m.setSilentRunning(0, eid, true);
    m.orderMove(0, eid, tx, ty, false, terrain.floorAt(tx, ty));
    for (let t = 0; t < 200 && MoveOrder.active[eid]; t++) advance(m, 1);
    assert.equal(MoveOrder.active[eid], 0, 'the premise: it arrives');
    return SilentRunning.active[eid] === 1;
  }
  const scout = [Faction.Directorate, UnitKind.LightScout] as const;
  const corvette = [Faction.Pelagia, UnitKind.Corvette] as const;

  for (const [what, mapId, hull, from, to] of [
    ['past a wall’s corner', 'kelp-labyrinth', corvette, [2423, 1199], [4166, 3858]],
    ['past a wall’s corner', 'abyssal-rift-corridor', corvette, [7183, 2023], [5997, 3086]],
    ['past a wall’s corner', 'ventfront-divide', scout, [5673, 6556], [7389, 4544]],
    ['over a deep to its own level', 'abyssal-rift-corridor', scout, [1616, 4199], [3233, 1623]],
    ['over a corridor, wall to wall', 'kelp-labyrinth', scout, [1962, 4288], [3536, 6054]],
  ] as const) {
    it(`${what}: ${mapId}`, () => {
      assert.ok(sentSilent(mapId, hull, from, to), 'it lost its silence on the way');
    });
  }

  it('nor climbs and dives between floors closer together than its clearance', () => {
    // Floors 20 m apart, with walls among them. A hull rose for the clearance over one, a way
    // opened that was shut to it lower down, it turned and sank back, and that way shut again:
    // one in ten began five dives or more here, and one in a hundred never arrived.
    const rng = new Rng(2385);
    const bobbed: string[] = [];
    for (let ground = 0; ground < 4; ground++) {
      const terrain = new Terrain(3000, 3000, 250, { floorM: 1400 });
      for (let i = 0; i < 144; i++) {
        const floorM = [1400, 1380, 1360, 1340, 700][Math.floor(rng.next() * 5)]!;
        const [x, y] = [250 * (i % 12), 250 * Math.floor(i / 12)];
        if (rng.next() < 0.7) terrain.fillGround(x, y, 250, 250, { floorM });
      }
      for (let order = 0; order < 25; order++) {
        const [x, y, tx, ty] = Array.from({ length: 4 }, () => 50 + rng.next() * 2900) as Four;
        const m = plainMatch(terrain);
        const own = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate };
        const depth = terrain.floorAt(x, y) - FOLLOW_FLOOR.CLEARANCE_M;
        const eid = spawnUnit(m.world, { ...own, x, y, depth });
        m.orderMove(0, eid, tx, ty, false, terrain.floorAt(tx, ty));
        let dives = 0;
        let diving = 0;
        for (let t = 0; t < 300 && MoveOrder.active[eid]; t += 1 / SIM.TICK_HZ) {
          m.update(STEP_MS);
          if (DepthOrder.descending[eid] === 1 && diving === 0) dives++;
          diving = DepthOrder.descending[eid]!;
        }
        if (dives > 4 || MoveOrder.active[eid]) bobbed.push(`${ground}.${order}: ${dives} dives`);
      }
    }
    assert.deepEqual(bobbed, [], `${bobbed.length} of 100`);
  });

  it('nor rises past the depth of its place and dives back to it', () => {
    // It rises for the second floor, and that opens a straighter way over the third, which it
    // is to rise for too. Level with its place at 1,350 m it is let by, and rises no further:
    // on to 1,330 m, it had 20 m to dive again.
    const terrain = new Terrain(3000, 3000, 250, { floorM: 1400 });
    for (const [col, floorM] of [
      [1, 1380],
      [2, 1360],
      [6, 1380],
    ] as const) {
      terrain.fillGround(250 * col, 0, 250, 250, { floorM });
    }
    const m = plainMatch(terrain);
    const own = { kind: UnitKind.LightScout, slot: 0, faction: Faction.Directorate };
    const eid = spawnUnit(m.world, { ...own, x: 200, y: 125, depth: 1370 });
    m.setSilentRunning(0, eid, true);
    m.orderMove(0, eid, 1625, 125, false, 1380);
    let shallowest = 1370;
    for (let t = 0; t < 120 && MoveOrder.active[eid]; t += 1 / SIM.TICK_HZ) {
      m.update(STEP_MS);
      shallowest = Math.min(shallowest, Position.depth[eid]!);
    }
    assert.equal(MoveOrder.active[eid], 0, 'the premise: it arrives');
    assert.equal(shallowest, 1350);
    assert.equal(SilentRunning.active[eid], 1, 'it dived on the way');
  });

  it('and stopped over a deep it only crossed, it goes down to it, and is heard', () => {
    const m = new Match(mapById('abyssal-rift-corridor')!, { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Directorate);
    const own = { kind: UnitKind.LightScout, slot: 0, faction: Faction.Directorate };
    const eid = spawnUnit(m.world, { ...own, x: 1616, y: 4199, depth: 1370 });
    m.setSilentRunning(0, eid, true);
    m.orderMove(0, eid, 3233, 1623, false, m.world.terrain.floorAt(3233, 1623));
    advance(m, 14);
    assert.equal(m.world.terrain.floorAt(Position.x[eid]!, Position.y[eid]!), 2900, 'the premise');
    assert.equal(SilentRunning.active[eid], 1);
    assert.ok(Math.abs(Position.depth[eid]! - 1370) <= EPS, 'over it at its own depth');
    m.orderStop(0, eid);
    advance(m, 60);
    assert.ok(Math.abs(Position.depth[eid]! - 2870) <= EPS, `at ${Position.depth[eid]} m`);
    assert.equal(SilentRunning.active[eid], 0);
  });

  it('but a place that lies deeper is dived to, and heard', () => {
    assert.ok(!sentSilent('abyssal-rift-corridor', scout, [1616, 4199], [2900, 3500]));
  });

  it('and ground it has sunk under since is still risen to', () => {
    // Sinking off a 1,750 m shelf towards 2,400 m, with a 2,150 m bank across a straight way.
    const m = new Match(missionMapById('banding-ground')!, { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Directorate);
    const own = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate };
    const eid = spawnUnit(m.world, { ...own, x: 1633, y: 189, depth: 1720 });
    m.orderMove(0, eid, 653, 2873, false, 2400);
    let t = 0;
    for (; t < 100 && MoveOrder.active[eid]; t++) advance(m, 1);
    assert.ok(t < 45, `it went round the bank, in ${t} s`);
  });
});

/**
 * docs/systems-depth.md §2: an order that dives a hull ends the silence it was in, and one
 * asked for since is newer. One click over terraced ground is a dive at every drop, and each
 * of them ended the silence again, unsaid: *Exposure*'s survey landed quiet on its first
 * terrace and went to SIG 72 at the next (#2573).
 */
describe('a silence asked for since the order holds through every dive it makes (#2573)', () => {
  const crew = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate } as const;

  it('on every map, whenever on the way it is asked for, and buys no quiet by it', () => {
    let broken = 0;
    let after = 0;
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const rng = new Rng(2573);
      const terrain = terrainFor(map);
      const spot = (deeperThan: number): [number, number] | null => {
        for (let i = 0; i < 200; i++) {
          const x = 200 + rng.next() * (terrain.widthM - 400);
          const y = 200 + rng.next() * (terrain.heightM - 400);
          const floor = terrain.floorAt(x, y);
          const wet = terrain.ceilingAt(x, y) < floor - 100 && floor <= DEPTH.MAX_M;
          if (wet && floor > deeperThan) return [x, y];
        }
        return null;
      };
      for (let n = 0; n < 5; n++) {
        const from = spot(0)!;
        const to = spot(terrain.floorAt(...from) + 60);
        if (to === null) continue;
        const m = new Match(map, { fauna: false, seed: 9 });
        const depth = terrain.floorAt(...from) - FOLLOW_FLOOR.CLEARANCE_M;
        const eid = spawnUnit(m.world, { ...crew, x: from[0], y: from[1], depth });
        m.setSilentRunning(0, eid, true);
        m.orderMove(0, eid, ...to, false, terrain.floorAt(...to));
        const pressAt = Math.round(rng.next() * 20 * SIM.TICK_HZ);
        let pressed = false;
        let wasDiving = false;
        for (let t = 0; t < 90 * SIM.TICK_HZ && MoveOrder.active[eid] === 1; t++) {
          if (t === pressAt) {
            m.setSilentRunning(0, eid, true);
            pressed = true;
          }
          m.update(STEP_MS);
          const diving = DepthOrder.descending[eid] === 1;
          const at: string = `${map.id}, from ${from} to ${to}, pressed at tick ${pressAt}, tick ${t}`;
          if (diving && !wasDiving && !pressed) {
            assert.equal(SilentRunning.active[eid], 0, `a dive ends the silence it finds: ${at}`);
            broken++;
          }
          if (diving && !wasDiving && pressed) after++;
          if (diving) assert.ok(Acoustic.sig[eid]! >= DEPTH.DESCENT_SIG, `loud as any: ${at}`);
          if (pressed) assert.equal(SilentRunning.active[eid], 1, `the press was dropped: ${at}`);
          wasDiving = diving;
        }
      }
    }
    assert.ok(broken > 20 && after > 20, `the premise: ${broken} dives before, ${after} since`);
  });

  /** Steps of 250 m going down to the east, a scout of the Directorate's silent on the first. */
  function terraces(): { m: Match; eid: number } {
    const terrain = new Terrain(4000, 4000, 250, { floorM: 1800 });
    terrain.fillGround(0, 0, 1000, 4000, { floorM: 900 });
    terrain.fillGround(1000, 0, 500, 4000, { floorM: 1200 });
    terrain.fillGround(1500, 0, 1000, 4000, { floorM: 1500 });
    const m = plainMatch(terrain);
    const eid = spawnUnit(m.world, { ...crew, x: 800, y: 1000, depth: 870 });
    m.setSilentRunning(0, eid, true);
    return { m, eid };
  }
  const passing = (m: Match, eid: number, x: number): void => {
    for (let t = 0; t < 60 * SIM.TICK_HZ && Position.x[eid]! < x; t++) m.update(STEP_MS);
    assert.ok(Position.x[eid]! >= x, `the premise: past ${x} m, not at ${Position.x[eid]}`);
  };

  it('but a newer order that dives ends it, as its first dive begins', () => {
    const { m, eid } = terraces();
    m.orderMove(0, eid, 1400, 1000, false, 1200);
    m.setSilentRunning(0, eid, true);
    passing(m, eid, 1350);
    assert.equal(SilentRunning.active[eid], 1, 'the premise: kept down the first step');
    m.orderMove(0, eid, 3000, 1000, false, 1800);
    passing(m, eid, 1700);
    assert.equal(SilentRunning.active[eid], 0);
  });

  it('and holds through the legs queued before it, and not through one queued after', () => {
    for (const [asked, kept] of [
      ['after both', 1],
      ['between them', 0],
    ] as const) {
      const { m, eid } = terraces();
      m.orderMove(0, eid, 1250, 1000, false, 1200);
      if (asked === 'between them') m.setSilentRunning(0, eid, true);
      m.orderMove(0, eid, 3000, 1000, true, 1800);
      if (asked === 'after both') m.setSilentRunning(0, eid, true);
      passing(m, eid, 1200);
      assert.equal(SilentRunning.active[eid], 1, `${asked}: down the first leg`);
      passing(m, eid, 2700);
      assert.equal(SilentRunning.active[eid], kept, `${asked}: down the second`);
    }
  });

  it('and holds where the leg behind it has nothing left to do', () => {
    // A moot leg orders nothing, so it is no newer order. It began as one, and the landing of
    // the order before it went on with a silence to spend: here, a field mined out meanwhile.
    const terrain = new Terrain(6000, 4000, 250, { floorM: 900 });
    terrain.fillGround(1500, 0, 4000, 4000, { floorM: 1800 });
    const m = plainMatch(terrain);
    const barge = { ...crew, kind: UnitKind.Harvester };
    const eid = spawnUnit(m.world, { ...barge, x: 1300, y: 1000, depth: 870 });
    const field = spawnResourceNode(m.world, 2600, 1000, 100, ResourceKind.Nodule, 1800);
    m.orderMove(0, eid, 1530, 1000, false, 1800);
    for (let t = 0; t < 60 * SIM.TICK_HZ && DepthOrder.descending[eid] !== 1; t++) {
      m.update(STEP_MS);
    }
    m.setSilentRunning(0, eid, true);
    m.orderHarvest(0, eid, field, true);
    removeEntity(m.world, field);
    for (let t = 0; t < 60 * SIM.TICK_HZ && MoveOrder.active[eid] === 1; t++) m.update(STEP_MS);
    assert.equal(DepthOrder.descending[eid], 1, 'the premise: it is over the place, still landing');
    advance(m, 5);
    assert.equal(SilentRunning.active[eid], 1, 'a leg to a field that is gone ended the silence');
  });

  it('and holds on the way to a carrier that goes deeper than the hull', () => {
    const m = match(2000);
    const own = { slot: 0, faction: Faction.Bathyarch } as const;
    const carrier = spawnUnit(m.world, {
      ...own,
      kind: UnitKind.Freighter,
      x: 2600,
      y: 4000,
      depth: 500,
    });
    const eid = seat(m, 300);
    m.setSilentRunning(0, eid, true);
    m.orderEmbark(0, eid, carrier);
    advance(m, 1);
    assert.equal(SilentRunning.active[eid], 0, 'the dive to it ends the silence it finds');
    m.setSilentRunning(0, eid, true);
    m.orderDepth(0, carrier, 900);
    advance(m, 10);
    assert.ok(Position.depth[eid]! > 560, 'the premise: it is sent deeper after it');
    assert.equal(SilentRunning.active[eid], 1, 'and each new depth of the carrier did it again');
  });
});

describe('big hulls of a fleet get past a turn they stand round (#2395)', () => {
  it('and climb home, where three Cruisers used to hold each other 75 m off it for good', () => {
    // On the floor of the Rift's eastern basin, sent up onto the terrace beyond it. The
    // route ends in the basin's water nearest that, and the climb begins there.
    const m = new Match(mapById('abyssal-rift-corridor'), { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Directorate);
    const { terrain } = m.world;
    const cruiser = { kind: UnitKind.Cruiser, slot: 0, faction: Faction.Directorate };
    // From three sides of it at once, each as far off as the others.
    const fleet = [
      [7525, 2625],
      [7875, 2975],
      [7875, 2275],
    ].map(([x, y]) => spawnUnit(m.world, { ...cruiser, x: x!, y: y!, depth: 2870 }));
    for (const eid of fleet) Health.hp[eid] = Health.max[eid] = 1e9;
    m.orderMoves(0, fleet, 9013, 1861, false, terrain.floorAt(9013, 1861));
    advance(m, 300);
    for (const eid of fleet) {
      const [x, y, depth] = [Position.x[eid]!, Position.y[eid]!, Position.depth[eid]!];
      const at = `at ${x.toFixed(0)}, ${y.toFixed(0)}, ${depth.toFixed(0)} m`;
      assert.ok(depth < 700, `one Cruiser is ${at} after 300 s, and never climbed`);
      assert.ok(Math.hypot(x - 9013, y - 1861) < 400, `one is ${at}, short of its terrace`);
    }
  });
});

describe('no climb ends under a roof (#2394)', () => {
  /**
   * The tops of the walls round one of a map's roofed ways through them, and a deep
   * place on either side. Some of the nearest water to each is under the roof.
   */
  for (const [mapId, columns, rows, starts] of [
    [
      'ventfront-divide',
      [2375, 2625, 2875],
      [3625, 4375],
      [
        [5868, 2378],
        [1945, 7106],
      ],
    ],
    [
      'kelp-labyrinth',
      [2125, 2375, 2625, 2875],
      [2125, 2375, 2625, 2875],
      [
        [3000, 1300],
        [4100, 4100],
      ],
    ],
  ] as const) {
    it(`a click takes a hull onto each wall top beside one: ${mapId}`, () => {
      const terrain = terrainFor(mapById(mapId)!);
      const tops: [number, number][] = [];
      for (const x of columns) {
        for (const y of rows) if (terrain.floorAt(x, y) < 520) tops.push([x, y]);
      }
      assert.ok(tops.length >= 6, 'the premise: the walls stand round it');
      const lost: string[] = [];
      for (const [i, top] of tops.entries()) {
        const trip = sent(mapId, UnitKind.Corvette, starts[i % 2]!, top);
        if (!trip.arrived) lost.push(`${top} from ${starts[i % 2]}: up at ${trip.highestM} m`);
      }
      assert.deepEqual(lost, [], `${lost.length} of ${tops.length} never arrive`);
    });
  }

  /** A hull in the Ventfront's west tunnel, sent over the wall it runs through. */
  function inTheTunnel(depth: number, ...over: [] | [number]) {
    const m = new Match(mapById('ventfront-divide'), { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Directorate);
    const corvette = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate };
    const eid = spawnUnit(m.world, { ...corvette, x: 2625, y: 4000, depth });
    Health.hp[eid] = Health.max[eid] = 1e9;
    m.orderMove(0, eid, 2625, 3600, false, ...over);
    advance(m, 60);
    const at = () => `at ${Position.x[eid]}, ${Position.y[eid]}, ${Position.depth[eid]} m`;
    return { m, eid, at };
  }

  it('one told to rise over the wall leaves the tunnel to do it', () => {
    const { eid, at } = inTheTunnel(1000, 250);
    assert.equal(MoveOrder.active[eid], 0, `it is ${at()} after a minute`);
  });

  it('and so does one told to rise once it stands at the wall', () => {
    const { m, eid, at } = inTheTunnel(540);
    assert.equal(MoveOrder.active[eid], 1, 'the premise: at its own depth it cannot get there');
    assert.ok(m.world.terrain.ceilingAt(Position.x[eid]!, Position.y[eid]!) === 520, at());
    m.orderDepth(0, eid, 250);
    advance(m, 60);
    assert.equal(MoveOrder.active[eid], 0, `it is ${at()} a minute after`);
  });

  it('one told to rise to a depth between the roof and the wall’s top gets to that depth', () => {
    // Fourteen presses of the rise key from the Ventfront's deep floor, on the way to a wall
    // whose top is at 380 m. The nearest water to it is in the tunnel, roofed at 520 m.
    const m = new Match(mapById('ventfront-divide'), { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Directorate);
    const corvette = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate };
    const eid = spawnUnit(m.world, { ...corvette, x: 5868, y: 2378, depth: 2570 });
    Health.hp[eid] = Health.max[eid] = 1e9;
    m.orderMove(0, eid, 2625, 3625, false, 380);
    m.update(STEP_MS);
    for (let press = 0; press < 14; press++) m.offsetDepth(0, eid, -DEPTH.CONTROL_STEP_M);
    advance(m, 240);
    const at = `at ${Position.x[eid]}, ${Position.y[eid]}, ${Position.depth[eid]} m`;
    assert.equal(Position.depth[eid], 470, `it is ${at} after four minutes`);
  });

  it('one its fleet shoves under the roof, after its last search, comes out again', () => {
    // Two Corvettes for a place on the Ventfront's wall, 15 m from its tunnel.
    const m = new Match(mapById('ventfront-divide'), { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Directorate);
    const corvette = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate };
    const pair = [3200, 3300].map((y) =>
      spawnUnit(m.world, { ...corvette, x: 4400, y, depth: 2570 })
    );
    for (const eid of pair) Health.hp[eid] = Health.max[eid] = 1e9;
    m.orderMoves(0, pair, 5650, 3735, false, 380);
    advance(m, 300);
    for (const eid of pair) {
      const at = `at ${Position.x[eid]}, ${Position.y[eid]}, ${Position.depth[eid]} m`;
      assert.equal(MoveOrder.active[eid], 0, `one is ${at} after 300 s`);
    }
  });

  /** A Corvette on an 1,800 m floor, sent by a click onto a 450 m wall beside an overhang. */
  function onto(
    [wall, overhang]: readonly (readonly [number, number, number, number])[],
    from: readonly [number, number],
    to: readonly [number, number]
  ) {
    const terrain = new Terrain(3500, 3500, 250, { floorM: 1800 });
    terrain.fillGround(...wall!, { floorM: 450 });
    terrain.fillGround(...overhang!, { floorM: 1800, ceilingM: 520 });
    return followed(plainMatch(terrain), UnitKind.Corvette, from, to);
  }

  it('one that slides under an overhang as it climbs beside it comes out again', () => {
    // The overhang is along the edge of a terrace, and the place on it is behind that.
    const edge = [
      [0, 0, 3500, 1000],
      [1000, 1000, 500, 250],
    ] as const;
    const trip = onto(edge, [1625, 3100], [1250, 850]);
    assert.ok(trip.arrived, `still under way after 600 s, up at ${trip.highestM.toFixed(0)} m`);
  });

  /**
   * Two cells of water in 450 m ground, one of them under a 520 m overhang. A hull climbs
   * there first, as the nearer to its order, and can leave by the other alone.
   */
  function pit(): Terrain {
    const terrain = new Terrain(3500, 3500, 250, { floorM: 450 });
    terrain.fillGround(1000, 1500, 500, 250, { floorM: 1800 });
    terrain.fillGround(1250, 1500, 250, 250, { floorM: 1800, ceilingM: 520 });
    return terrain;
  }

  for (const [which, from, to] of [
    ['as its way on passes the corner beside the roof', [1065, 1684], [1559, 2069]],
    ['as no place suits its way on', [1011, 1631], [2364, 1492]],
  ] as const) {
    it(`nor in a pit, with open water beside the roof: ${which}`, () => {
      const trip = followed(plainMatch(pit()), UnitKind.Corvette, from, to);
      assert.ok(trip.arrived, `still under way after 600 s, up at ${trip.highestM.toFixed(0)} m`);
    });
  }

  it('nor in that pit where it is told to rise, short of the depth it was given', () => {
    const m = plainMatch(pit());
    const corvette = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate };
    const eid = spawnUnit(m.world, { ...corvette, x: 1011, y: 1631, depth: 1770 });
    m.orderMove(0, eid, 2364, 1492, false, 450);
    m.update(STEP_MS);
    m.orderDepth(0, eid, 300);
    advance(m, 180);
    assert.equal(Position.depth[eid], 300, 'three minutes on');
  });

  it('nor from one place under it to the next, for good, where a deeper roof is ahead', () => {
    // A 450 m top, with a 520 m roof along its north face and an 800 m one along its west.
    const terrain = new Terrain(3500, 3500, 250, { floorM: 1800 });
    terrain.fillGround(1500, 1000, 1000, 750, { floorM: 450 });
    terrain.fillGround(1000, 750, 1000, 250, { floorM: 1800, ceilingM: 520 });
    terrain.fillGround(1250, 1000, 250, 750, { floorM: 1800, ceilingM: 800 });
    const trip = followed(plainMatch(terrain), UnitKind.Corvette, [1125, 2900], [1625, 1200]);
    assert.ok(trip.arrived, `still under way after 600 s, up at ${trip.highestM.toFixed(0)} m`);
  });

  it('nor beside rock, where a place it can climb from is in reach', () => {
    // The place is on a 450 m shelf in a corner of rock. The nearest water to it is behind
    // the rock, and the shelf is open to the west.
    const terrain = new Terrain(3500, 3500, 250, { floorM: 1800 });
    terrain.fillGround(1000, 1000, 1000, 500, { floorM: 450 });
    terrain.fillGround(1000, 1500, 1250, 250, SOLID);
    terrain.fillGround(2000, 750, 250, 750, SOLID);
    const trip = followed(plainMatch(terrain), UnitKind.Corvette, [2900, 2900], [1900, 1400]);
    assert.ok(trip.arrived, `still under way after 600 s, up at ${trip.highestM.toFixed(0)} m`);
  });

  it('climbs there for the first ground in its way, though a roof is over the water behind it', () => {
    // A basin, a 700 m ledge out of it, and the place on a 450 m shelf beside the ledge. The
    // way straight there crosses the shelf's corner, and a cell's length on it is under the
    // roof of a tunnel's mouth.
    const terrain = new Terrain(3500, 3500, 250, { floorM: 100 });
    terrain.fillGround(0, 0, 1250, 750, { floorM: 1800 });
    terrain.fillGround(500, 750, 250, 750, { floorM: 700 });
    terrain.fillGround(0, 1250, 500, 750, { floorM: 450 });
    terrain.fillGround(250, 1500, 500, 500, { floorM: 1800, ceilingM: 800 });
    const trip = followed(plainMatch(terrain), UnitKind.Corvette, [625, 250], [202, 1760]);
    assert.ok(trip.arrived, `still under way after 600 s, up at ${trip.highestM.toFixed(0)} m`);
  });

  it('climbs there though its own way on passes beside that ground', () => {
    // Rock across the map with one gate in it, its sill at 1,500 m and a cell out on either
    // side. The line from the place beside the gate clips the sill by 39 m. The hull's own
    // line on from there missed it, and it sailed off along the rock and stood there.
    const terrain = new Terrain(3500, 3500, 250, { floorM: 1600 });
    terrain.fillGround(0, 2000, 3500, 250, SOLID);
    terrain.fillGround(1750, 1750, 250, 750, { floorM: 1500, ceilingM: 1300 });
    const trip = followed(plainMatch(terrain), UnitKind.Corvette, [950, 635], [1186, 2481]);
    assert.ok(trip.arrived, `still under way after 600 s, up at ${trip.highestM.toFixed(0)} m`);
  });

  it('is searched for once a second while a roof holds it, and at no other time for that', () => {
    // A room 2 km long and a cell wide with a 520 m roof, or a part of one. The place is on
    // the wall beside it, at 450 m, so no route from under the roof reaches it.
    const searchesIn3s = (
      { roofM, x = 1625, riseM }: { roofM: number; x?: number; riseM?: number },
      depth: number,
      afterS: number
    ): number => {
      const terrain = new Terrain(3500, 3500, 250, { floorM: 1800 });
      terrain.fillGround(500, 750, 2500, 750, { floorM: 450 });
      terrain.fillGround(750, 1000, 2000, 250, { floorM: 1800 });
      if (roofM > 0) terrain.fillGround(750, 1000, roofM, 250, { floorM: 1800, ceilingM: 520 });
      const m = plainMatch(terrain);
      const corvette = { kind: UnitKind.Corvette, slot: 0, faction: Faction.Directorate };
      const eid = spawnUnit(m.world, { ...corvette, x: 900, y: 1125, depth });
      m.orderMove(0, eid, x, 1350);
      if (riseM !== undefined) m.orderDepth(0, eid, riseM);
      advance(m, afterS);
      let searches = 0;
      for (let i = 0, last = m.world.paths.get(eid)!.tick; i < 180; i++) {
        m.update(1000 / 60);
        const { tick } = m.world.paths.get(eid)!;
        if (tick !== last) searches++;
        last = tick;
      }
      return searches;
    };
    const held = searchesIn3s({ roofM: 2000, riseM: 300 }, 700, 60);
    assert.equal(held, 3, 'held at the roof, with no way out from under it');
    assert.equal(searchesIn3s({ roofM: 2000 }, 520, 60), 0, 'at the roof, at the depth it holds');
    const under = searchesIn3s({ roofM: 1750, x: 2625, riseM: 300 }, 520, 4);
    assert.equal(under, 0, 'on its way along the roof to where it can climb');
    const climbing = searchesIn3s({ roofM: 0, riseM: 500 }, 1500, 60);
    assert.ok(climbing <= 1, `climbing in the open: ${climbing} searches in 3 s, not one for 50 m`);
  });

  it('nor takes an end for nearer because it has risen past a roof', () => {
    // The overhang is along the far face. From above its depth it is no roof but rock,
    // so an end of the route over there counts again, and nearer. The climb opened no
    // way to it: the hull dived for it, lost it, and climbed again, for good (#2391).
    const farFace = [
      [1000, 1500, 1250, 750],
      [1000, 1250, 1250, 250],
    ] as const;
    const trip = onto(farFace, [1625, 3100], [1625, 1625]);
    assert.ok(trip.arrived, `still under way after 600 s, with ${trip.dives} dives begun`);
    assert.equal(trip.dives, 0);
  });

  it('nor dives before a sill that its way crosses by the corner (#2391)', () => {
    // A 450 m wall with a step in it, and in the step the one way through, a cell wide and
    // 1,400 m down. A leg over that passes its corner, and lies on the deep floor both sides.
    const terrain = new Terrain(3500, 3500, 250, { floorM: 1800 });
    terrain.fillGround(0, 1750, 1750, 250, { floorM: 450 });
    terrain.fillGround(2000, 1500, 1500, 250, { floorM: 450 });
    terrain.fillGround(1750, 1500, 250, 250, { floorM: 1400 });
    const trip = followed(plainMatch(terrain), UnitKind.Corvette, [3000, 3000], [375, 625]);
    assert.ok(trip.arrived, `still under way after 600 s, with ${trip.dives} dives begun`);
    assert.ok(trip.dives <= 1, `it began ${trip.dives} dives`);
  });
});

describe('an order ends over its place’s own ground (#2428)', () => {
  /** A lone hull at the clearance, sent along the floor: the match and the hull, its order ended. */
  function ended(
    mapId: string,
    kind: UnitKind,
    [x, y]: readonly [number, number],
    [tx, ty]: readonly [number, number],
    how: { silent?: boolean; attack?: boolean; each?: (m: Match, eid: number) => void } = {}
  ) {
    const m = new Match((mapById(mapId) ?? missionMapById(mapId))!, { fauna: false, seed: 9 });
    m.addPlayer(0, Faction.Directorate);
    const { terrain } = m.world;
    const depth = terrain.floorAt(x, y) - FOLLOW_FLOOR.CLEARANCE_M;
    const eid = spawnUnit(m.world, { kind, slot: 0, faction: Faction.Directorate, x, y, depth });
    // Where it ends is the subject, not what the deep does to a hull rated short of it.
    Health.hp[eid] = Health.max[eid] = 1e9;
    if (how.silent === true) m.setSilentRunning(0, eid, true);
    if (how.attack === true) m.orderAttackMove(0, eid, tx, ty, false, terrain.floorAt(tx, ty));
    else m.orderMove(0, eid, tx, ty, false, terrain.floorAt(tx, ty));
    for (let t = 0; t < 600 && (MoveOrder.active[eid] || Posture.engage[eid]);) {
      m.update(STEP_MS);
      how.each?.(m, eid);
      t += 1 / SIM.TICK_HZ;
    }
    assert.equal(MoveOrder.active[eid], 0, 'its order is still open');
    const endsM = terrain.floorAt(Position.x[eid]!, Position.y[eid]!);
    return { m, eid, endsM, placeM: terrain.floorAt(tx, ty) };
  }

  it('a Cruiser sent up onto a shelf’s edge ends on the shelf, not over the deep at its foot', () => {
    const from = [4930, 2513] as const;
    const { m, eid, endsM } = ended('ventfront-divide', UnitKind.Cruiser, from, [2251, 4373]);
    assert.equal(endsM, 380);
    advance(m, 60);
    assert.ok(Math.abs(Position.depth[eid]! - 350) <= EPS, `at ${Position.depth[eid]} m`);
  });

  const scout = UnitKind.LightScout;
  // From one 1,400 m shelf of the Rift to 2 m inside the next, with 2,900 m of water between.
  const rift = 'abyssal-rift-corridor';
  const [from, to] = [[2976, 1898] as const, [3071, 3502] as const];

  it('a silent scout level with its shelf reaches it over the deep, and stays silent', () => {
    const { m, eid, endsM } = ended(rift, scout, from, to, { silent: true });
    assert.equal(endsM, 1400);
    advance(m, 60);
    assert.ok(Math.abs(Position.depth[eid]! - 1370) <= EPS, `at ${Position.depth[eid]} m`);
    assert.equal(SilentRunning.active[eid], 1, 'it sank beside the shelf, and was heard');
  });

  /** Whether the hull is within the arrival distance of its place, and not over its ground. */
  const shortOfIt = (m: Match, eid: number): boolean => {
    const [x, y] = [Position.x[eid]!, Position.y[eid]!];
    return Math.hypot(x - to[0], y - to[1]) <= 5 && m.world.terrain.floorAt(x, y) !== 1400;
  };

  it('and so does an attack-move, though a fight stops it a metre short', () => {
    let stopped = false;
    const each = (m: Match, eid: number): void => {
      if (stopped || !shortOfIt(m, eid)) return;
      stopped = true;
      MoveOrder.active[eid] = 0; // as `combatSystem` halts a hull in range
    };
    const { endsM } = ended(rift, scout, from, to, { attack: true, each });
    assert.ok(stopped, 'the premise: it was stopped over the deep');
    assert.equal(endsM, 1400);
  });

  it('but a hull held in the last metres does not keep its order open', () => {
    let cutTick = 0;
    const each = (m: Match, eid: number): void => {
      if (cutTick !== 0 || !shortOfIt(m, eid)) return;
      cutTick = m.world.tick;
      m.setEngineOff(0, eid, true);
    };
    const { m, endsM } = ended(rift, scout, from, to, { each });
    assert.notEqual(cutTick, 0, 'the premise: its engine was cut over the deep');
    assert.equal(endsM, 2900);
    const seconds = (m.world.tick - cutTick) / SIM.TICK_HZ;
    assert.ok(seconds < 60, `it took ${seconds.toFixed(0)} s to end`);
  });

  it('nor an attack-move, shoved over its ground but off its place, its engine cut', () => {
    let near = 0;
    const each = (m: Match, eid: number): void => {
      if (near === 2 || !shortOfIt(m, eid) || ++near < 2) return;
      Position.y[eid] = to[1] + 8;
      m.setEngineOff(0, eid, true);
    };
    const { m, eid, endsM } = ended(rift, scout, from, to, { attack: true, each });
    assert.equal(near, 2, 'the premise: it was shoved');
    assert.equal(endsM, 1400);
    advance(m, 1);
    assert.equal(MoveOrder.active[eid], 0, 'combat sent it off again');
  });

  it('nor one shoved off on the first tick of its order, given within 5 m of the place', () => {
    let ticks = 0;
    const each = (m: Match, eid: number): void => {
      if (++ticks > 1) return;
      assert.ok(shortOfIt(m, eid) && MoveOrder.active[eid], 'the premise: it is to be carried');
      Position.y[eid] = to[1] - 30;
      m.setEngineOff(0, eid, true);
    };
    const { m } = ended(rift, scout, [to[0], to[1] - 4], to, { each });
    assert.ok(m.world.tick < 10, `it took ${m.world.tick} ticks to end`);
  });

  for (const [mapId, kind, at, place] of [
    [rift, scout, [372, 1682], [899.4, 1754.3]],
    [rift, UnitKind.Cruiser, [4146, 3104], [3253, 3619.5]],
    ['ventfront-divide', UnitKind.Cruiser, [1842, 2724], [2252.2, 3334.5]],
    ['ventfront-divide', UnitKind.Cruiser, [7046, 4289], [6803.7, 5002.6]],
  ] as const) {
    it(`nor does one stopped at its place as its fleet arrives: ${UnitKind[kind]} to ${place}`, () => {
      for (const order of ['orderMove', 'orderAttackMove'] as const) {
        const m = new Match(mapById(mapId)!, { fauna: false, seed: 9 });
        m.addPlayer(0, Faction.Directorate);
        const { terrain } = m.world;
        const fleet = [-90, 0, 90].map((dx) => {
          const [x, y] = [at[0] + dx, at[1]];
          const depth = terrain.floorAt(x, y) - FOLLOW_FLOOR.CLEARANCE_M;
          const own = { slot: 0, faction: Faction.Directorate, x, y, depth };
          const eid = spawnUnit(m.world, { kind, ...own });
          Health.hp[eid] = Health.max[eid] = 1e9;
          m[order](0, eid, place[0], place[1], false, terrain.floorAt(place[0], place[1]));
          return eid;
        });
        const offM = (eid: number) =>
          Math.hypot(Position.x[eid]! - place[0], Position.y[eid]! - place[1]);
        // The first to come within 5 m of the place is cut there, as the others come up.
        let first: number | undefined;
        for (let t = 0; t < 200 && first === undefined; t += 1 / SIM.TICK_HZ) {
          m.update(STEP_MS);
          first = fleet.find((eid) => offM(eid) <= 5);
        }
        assert.ok(first !== undefined && MoveOrder.active[first], 'the premise: it is under way');
        m.setEngineOff(0, first, true);
        advance(m, 60);
        assert.ok(offM(first) <= 5, 'its fleet must not shove it off');
        assert.equal(MoveOrder.active[first], 0, `its ${order} is still open`);
        assert.equal(Posture.engage[first], 0, `its ${order} is still open`);
      }
    });
  }

  for (const mapId of ['ventfront-divide', rift, 'kelp-labyrinth', 'banding-ground']) {
    it(`wherever a lone hull is sent just inside an edge: ${mapId}`, () => {
      const map = (mapById(mapId) ?? missionMapById(mapId))!;
      const terrain = terrainFor(map);
      const { cellM } = terrain;
      const rng = new Rng(2428);
      const inMap = (x: number, y: number) =>
        Math.min(x, y, map.widthM - x, map.heightM - y) > cellM && terrain.ceilingAt(x, y) === 0;
      const kinds = [UnitKind.LightScout, UnitKind.Corvette, UnitKind.Cruiser];
      const off: string[] = [];
      for (let sent = 0; sent < 20;) {
        // A place 0.5 to 4.5 m inside one side of a cell, whose neighbour there is deeper or
        // shallower, and a start anywhere in the half of the map's water beyond that side.
        const cell = [rng.next() * terrain.cols, rng.next() * terrain.rows].map(Math.floor);
        const across = Math.floor(rng.next() * 2);
        const sign = rng.next() < 0.5 ? 1 : -1;
        const place = cell.map((c) => (c + rng.next()) * cellM);
        const edgeM = (cell[across]! + (sign > 0 ? 1 : 0)) * cellM;
        place[across] = edgeM - sign * (0.5 + 4 * rng.next());
        const beside = [...place];
        beside[across] = edgeM + sign;
        const bearing = rng.next() * 2 * Math.PI;
        const farM = 300 + 2000 * rng.next();
        const start = [place[0]! + farM * Math.cos(bearing), place[1]! + farM * Math.sin(bearing)];
        if (sign * (start[across]! - edgeM) < 0) continue;
        const [px, py] = place as [number, number];
        const [sx, sy] = start as [number, number];
        if (!inMap(px, py) || !inMap(sx, sy) || !inMap(beside[0]!, beside[1]!)) continue;
        if (terrain.floorAt(px, py) === terrain.floorAt(beside[0]!, beside[1]!)) continue;
        const kind = kinds[sent++ % 3]!;
        const { endsM, placeM } = ended(mapId, kind, [sx, sy], [px, py]);
        if (endsM === placeM) continue;
        off.push(`${UnitKind[kind]} ${start.map(Math.round)} to ${place}: over ${endsM} m`);
      }
      assert.deepEqual(off, [], `${off.length} of 20 end over other ground`);
    });
  }
});
