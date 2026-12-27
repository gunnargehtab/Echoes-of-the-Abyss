/**
 * Volumetric ground: the crater's three lifted limits (docs/free-water-slice.md
 * §9, "Toward a vertical multiplayer match"; #1754), and the two the Kelp
 * Labyrinth takes (docs/systems-depth.md §2, #2370). Every claim is made twice:
 * once where the limit is lifted, once on ground where the old rule holds.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSTRUCTION,
  DEPTH_VISUAL_M_PER_M,
  Faction,
  MOVEMENT,
  ResourceKind,
  SEPARATION,
  SIM,
  StructureKind,
  structureStatsFor,
  UnitKind,
  unitRadiusM,
} from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { FREE_WATER_DUEL, FREE_WATER_SLICE } from '../src/sim/maps/freeWaterSlice.ts';
import { Pathfinder } from '../src/sim/pathfinding.ts';
import { KELP_LABYRINTH, MAPS, MISSION_MAPS, terrainFor } from '../src/sim/maps/index.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { spawnStructure, spawnUnit } from '../src/sim/world.ts';
import {
  DepthOrder,
  Health,
  MoveOrder,
  Owner,
  Position,
  ResourceNode,
  SilentRunning,
  Structure,
} from '../src/sim/components.ts';
import { defineQuery } from '../src/sim/query.ts';
import { orderTarget } from '../src/sim/systems/chase.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;

function advance(match: Match, seconds: number): void {
  const steps = Math.ceil((seconds * 1000) / STEP_MS);
  for (let i = 0; i < steps; i++) match.update(STEP_MS);
}

/** Over the deep pocket: 2,400 m of open water, nothing to hold a hull up. */
const POCKET_X = 2125;
const POCKET_Y = 2125;

function crater(seed: number): Match {
  return new Match(FREE_WATER_SLICE, { fauna: false, seed });
}

/**
 * The same water as the pocket on a map without the flag: a flat 2,400 m
 * floor. The flag is the map literal's, so the crater's literal would carry it.
 */
function planarGround(seed: number): Match {
  return new Match(undefined, {
    fauna: false,
    seed,
    terrain: new Terrain(4000, 4000, 250, { floorM: 2400 }),
  });
}

function corvette(match: Match, x: number, y: number, depth: number): number {
  return hull(match, UnitKind.Corvette, x, y, depth);
}

function hull(match: Match, kind: UnitKind, x: number, y: number, depth: number): number {
  return spawnUnit(match.world, {
    kind,
    slot: 0,
    faction: Faction.Pelagia,
    x,
    y,
    depth,
  });
}

function planGap(a: number, b: number): number {
  return Math.hypot(Position.x[a]! - Position.x[b]!, Position.y[a]! - Position.y[b]!);
}

/** How far apart the view draws two hulls: depth counts at the column's 0.22. */
function drawnGap(a: number, b: number): number {
  return Math.hypot(
    Position.x[a]! - Position.x[b]!,
    Position.y[a]! - Position.y[b]!,
    (Position.depth[a]! - Position.depth[b]!) * DEPTH_VISUAL_M_PER_M
  );
}

/** Depth is an f32 component, so a depth is compared to the precision it holds. */
function assertDepth(eid: number, expected: number): void {
  assert.ok(Math.abs(Position.depth[eid]! - expected) < 0.01, `at ${Position.depth[eid]} m`);
}

describe('volumetric ground: separation in three dimensions', () => {
  const radius = unitRadiusM(UnitKind.Corvette);
  /**
   * How far apart in depth two Corvettes must be to be drawn clear of each
   * other: the column is drawn at 0.22 and the models at full scale.
   */
  const DRAWN_CLEAR_M = (2 * radius) / DEPTH_VISUAL_M_PER_M;

  it('is set on the crater and on no ground without the flag', () => {
    assert.equal(crater(1).world.volumetric, true);
    assert.equal(crater(1).world.volumetricRoutes, true);
    // A test terrain does not make a map volumetric; the map literal does.
    assert.equal(new Match(undefined, { fauna: false, seed: 1 }).world.volumetric, false);
  });

  it('lets a hull hold station directly over another one', () => {
    const match = crater(1754);
    const deep = corvette(match, POCKET_X, POCKET_Y, 900);
    const shallow = corvette(match, POCKET_X, POCKET_Y, 900 - DRAWN_CLEAR_M * 1.5);
    advance(match, 3);
    assert.equal(planGap(deep, shallow), 0, 'a pair clear in depth is not pushed in plan');
    assert.equal(Position.depth[deep], 900);
    assertDepth(shallow, 900 - DRAWN_CLEAR_M * 1.5);
  });

  it('pushes an overlapping stacked pair apart in plan only, until it is drawn clear', () => {
    const match = crater(1755);
    // Drawn a radius apart, under the 2r the pair needs, so the spheres overlap.
    const dz = radius / DEPTH_VISUAL_M_PER_M;
    const deep = corvette(match, POCKET_X, POCKET_Y, 900);
    const shallow = corvette(match, POCKET_X, POCKET_Y, 900 - dz);
    advance(match, 6);
    // Depth has one owner, and it is not separation.
    assert.equal(Position.depth[deep], 900);
    assertDepth(shallow, 900 - dz);
    const needed = Math.sqrt((2 * radius) ** 2 - (dz * DEPTH_VISUAL_M_PER_M) ** 2);
    const plan = planGap(deep, shallow);
    assert.ok(plan >= needed * 0.9, `pushed ${plan.toFixed(1)} m in plan, needs ${needed}`);
    // Only as far as the depth difference requires, not the full planar 2r.
    assert.ok(plan < 2 * radius * 0.95, `pushed ${plan.toFixed(1)} m, the planar rule's distance`);
    assert.ok(drawnGap(deep, shallow) >= 2 * radius * 0.9);
  });

  it('keeps the planar rule on ground without the flag', () => {
    const match = planarGround(1754);
    const deep = corvette(match, POCKET_X, POCKET_Y, 900);
    const shallow = corvette(match, POCKET_X, POCKET_Y, 900 - DRAWN_CLEAR_M * 1.5);
    advance(match, 6);
    const plan = planGap(deep, shallow);
    assert.ok(plan >= 2 * radius * 0.9, `a stack is pushed apart in plan: ${plan.toFixed(1)} m`);
  });
});

describe('volumetric ground: structures with a height', () => {
  const radius = unitRadiusM(UnitKind.Corvette);
  const bastion = structureStatsFor(StructureKind.Bastion);
  /** On the bowl's 1,500 m floor, clear of the pocket and the garden. */
  const BOWL_X = 1250;
  const BOWL_Y = 2250;
  const FLOOR_M = 1500;
  /**
   * The deepest a Corvette's centre may sit and be drawn clear of the roof:
   * the model and the keel are drawn at full scale over a column drawn at
   * 0.22, so both count `/ DEPTH_VISUAL_M_PER_M` metres of water. About 736 m.
   */
  const ROOF_M = FLOOR_M - (bastion.heightM + radius) / DEPTH_VISUAL_M_PER_M;

  function base(match: Match): number {
    return spawnStructure(match.world, {
      kind: StructureKind.Bastion,
      slot: 1,
      faction: Faction.Bathyarch,
      x: BOWL_X,
      y: BOWL_Y,
      depth: FLOOR_M,
      prebuilt: true,
    });
  }

  it('lets a hull whose keel clears the roof hold station over the footprint', () => {
    const match = crater(1756);
    assert.equal(match.world.terrain.floorAt(BOWL_X, BOWL_Y), FLOOR_M);
    base(match);
    const over = corvette(match, BOWL_X + 40, BOWL_Y, ROOF_M - 1);
    advance(match, 1);
    assert.equal(Position.x[over], BOWL_X + 40);
    assert.equal(Position.y[over], BOWL_Y);
  });

  it('still puts out a hull below the roof', () => {
    const match = crater(1757);
    base(match);
    const inside = corvette(match, BOWL_X + 40, BOWL_Y, ROOF_M + 20);
    advance(match, 1);
    const d = Math.hypot(Position.x[inside]! - BOWL_X, Position.y[inside]! - BOWL_Y);
    assert.ok(d >= bastion.radiusM + radius - 0.01, `held ${d.toFixed(1)} m from the centre`);
  });

  it('lets a hull ordered over the roof climb out and keep its point over the base', () => {
    const match = crater(1758);
    match.addPlayer(0, Faction.Pelagia);
    base(match);
    // Beside the base, below its roof, sent to a point over its centre at a
    // depth that clears the roof.
    const climber = corvette(match, BOWL_X + bastion.radiusM + radius + 20, BOWL_Y, 1450);
    const overM = ROOF_M - 20;
    match.orderMove(0, climber, BOWL_X, BOWL_Y, false, overM);
    advance(match, 90);
    const d = Math.hypot(Position.x[climber]! - BOWL_X, Position.y[climber]! - BOWL_Y);
    assert.ok(d < 5, `stands ${d.toFixed(1)} m off the point over the base`);
    // Depth is an f32 component, so to the precision it holds.
    assert.ok(Math.abs(Position.depth[climber]! - overM) < 0.01, `at ${Position.depth[climber]} m`);
  });

  it('keeps the column at every depth on ground without the flag', () => {
    const match = planarGround(1756);
    spawnStructure(match.world, {
      kind: StructureKind.Bastion,
      slot: 1,
      faction: Faction.Bathyarch,
      x: BOWL_X,
      y: BOWL_Y,
      depth: 2400,
      prebuilt: true,
    });
    const over = corvette(match, BOWL_X + 40, BOWL_Y, 300);
    advance(match, 1);
    const d = Math.hypot(Position.x[over]! - BOWL_X, Position.y[over]! - BOWL_Y);
    assert.ok(d >= bastion.radiusM + radius - 0.01, `held ${d.toFixed(1)} m from the centre`);
  });
});

describe('volumetric ground: routes that climb and dive', () => {
  // From the pocket's south rim to the exit pool, both 300 m, with the
  // southern wall between: around it over the 600 m rim, or under it through
  // the roofed cut, whose water runs from 800 m to 1,500 m. The wall spans
  // x 1,000 to 3,000 m, so the way round passes outside that. The way round
  // is about eleven cells and the cut three, but the cut costs a 500 m dive
  // and the 500 m climb back at a third of the speed, which a hull's own
  // speed prices: from this start a Cruiser is just on the cut's side of it.
  const FROM = { x: 1875, y: 2875 };
  const TO = { x: 2125, y: 3625 };
  const CUT = { x0: 1750, x1: 2250, y0: 3000, y1: 3500 };

  interface Track {
    deepest: number;
    throughCut: boolean;
    roundTheWall: boolean;
    arrived: boolean;
    endDepth: number;
  }

  function sail(kind: UnitKind, depthM: number | undefined, seconds: number): Track {
    const match = crater(1760);
    match.addPlayer(0, Faction.Pelagia);
    const eid = hull(match, kind, FROM.x, FROM.y, 300);
    match.orderMove(0, eid, TO.x, TO.y, false, depthM);
    const track: Track = {
      deepest: 0,
      throughCut: false,
      roundTheWall: false,
      arrived: false,
      endDepth: 0,
    };
    const steps = Math.ceil((seconds * 1000) / STEP_MS);
    for (let i = 0; i < steps; i++) {
      match.update(STEP_MS);
      const x = Position.x[eid]!;
      const y = Position.y[eid]!;
      track.deepest = Math.max(track.deepest, Position.depth[eid]!);
      if (x > CUT.x0 && x < CUT.x1 && y > CUT.y0 && y < CUT.y1) track.throughCut = true;
      if (x < 1000 || x > 3000) track.roundTheWall = true;
    }
    track.arrived = Math.hypot(Position.x[eid]! - TO.x, Position.y[eid]! - TO.y) < 30;
    track.endDepth = Position.depth[eid]!;
    return track;
  }

  it('dives a slow hull under the roof when that is faster than the way round', () => {
    // A Cruiser at 45 m/s: the dive to 800 m and the climb back cost it less
    // time than the way round.
    const track = sail(UnitKind.Cruiser, 300, 240);
    assert.ok(track.throughCut, 'the Cruiser goes through the cut');
    assert.ok(!track.roundTheWall);
    assert.ok(track.deepest >= 800 && track.deepest < 1500, `deepest ${track.deepest} m`);
    assert.ok(track.arrived, 'and arrives');
    assert.equal(track.endDepth, 300, 'back at the depth it was ordered to');
  });

  it('sends a fast hull round when the climb back would cost more than the detour', () => {
    // A Corvette at 85 m/s covers the detour in less time than 500 m of climb.
    const track = sail(UnitKind.Corvette, 300, 240);
    assert.ok(!track.throughCut, 'the Corvette does not dive the cut');
    assert.ok(track.roundTheWall, 'it goes round the wall');
    assert.ok(track.deepest <= 300 + 1, `deepest ${track.deepest} m`);
    assert.ok(track.arrived);
  });

  it('dives the same Corvette under the roof when its order is deep anyway', () => {
    const track = sail(UnitKind.Corvette, 1000, 240);
    assert.ok(track.throughCut, 'an order to 1,000 m pays for the dive either way');
    assert.ok(track.arrived);
    assert.equal(track.endDepth, 1000);
  });

  it('returns a hull it dived with no depth order to the depth it held', () => {
    // An attack's chase moves a hull this way, and a chase is at the depth the
    // hull is on (docs/systems-depth.md §2): the route that dives it under a
    // roof brings it back up on the far side.
    const track = sail(UnitKind.Cruiser, undefined, 240);
    assert.ok(track.throughCut, 'costed with the climb back, the cut still wins for a Cruiser');
    assert.ok(track.arrived);
    assert.equal(track.endDepth, 300);
  });

  it('owes a chase it dived under the roof its depth back when the attack ends', () => {
    // A Corvette at 700 m with no depth order is sent after a target in the
    // exit pool. 100 m down into the cut and back is cheaper than the way
    // round, so its chase dives to 800 m, and it stops in range under the
    // roof to fire. The target then dies: the order is over, and the hull is
    // owed the 700 m it was given at, which the roof holds at 800 m until it
    // leaves the cut (systems-depth.md §2).
    const match = crater(1761);
    match.addPlayer(0, Faction.Pelagia);
    const chaser = hull(match, UnitKind.Corvette, 2125, 2875, 700);
    const target = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Hadron,
      x: 2125,
      y: 3875,
      depth: 700,
    });
    orderTarget(chaser, target, 2125, 3875, true);
    let dived = false;
    let paused = false;
    for (let i = 0; i < 60 * SIM.TICK_HZ && !paused; i++) {
      match.update(STEP_MS);
      dived ||= Position.depth[chaser]! >= 800;
      paused = MoveOrder.active[chaser] === 0;
    }
    assert.ok(dived && paused, 'the chase dives the cut and stops in range under the roof');
    Health.hp[target] = 0;
    advance(match, 2);
    assert.equal(match.world.paths.get(chaser), undefined, 'the order and its route are over');
    assert.equal(DepthOrder.active[chaser], 1);
    assert.equal(DepthOrder.targetM[chaser], 700, 'the depth it was given at is owed back');
    assertDepth(chaser, 800);
  });

  /**
   * A Cruiser on a move with no depth order of its own, caught mid-dive on its
   * way under the roof: the route owes it 300 m and its last leg is still
   * ahead. The three cases below each end that state another way.
   */
  function midDive(seed: number): { match: Match; cruiser: number } {
    const match = crater(seed);
    match.addPlayer(0, Faction.Pelagia);
    const cruiser = hull(match, UnitKind.Cruiser, FROM.x, FROM.y, 300);
    match.orderMove(0, cruiser, TO.x, TO.y, false);
    for (let i = 0; i < 60 * SIM.TICK_HZ; i++) {
      match.update(STEP_MS);
      const plan = match.world.paths.get(cruiser);
      if (
        plan?.owesHold === true &&
        DepthOrder.active[cruiser] === 0 &&
        Position.depth[cruiser]! >= 700
      ) {
        return { match, cruiser };
      }
    }
    throw new Error('the Cruiser never dived for the cut');
  }

  function enemy(match: Match, x: number, y: number, depth: number): number {
    return spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Hadron,
      x,
      y,
      depth,
    });
  }

  it('keeps a chase stopped in range before its last leg deep until the attack ends', () => {
    const { match, cruiser } = midDive(1762);
    // Combat's stop in range: an ordered target within the gun, the move off.
    const target = enemy(
      match,
      Position.x[cruiser]!,
      Position.y[cruiser]! + 300,
      Position.depth[cruiser]!
    );
    orderTarget(cruiser, target, Position.x[target]!, Position.y[target]!, true);
    MoveOrder.active[cruiser] = 0;
    advance(match, 1);
    assert.equal(MoveOrder.active[cruiser], 0, 'still stopped to fire');
    assert.equal(DepthOrder.active[cruiser], 0, 'a stop in range pays nothing');
    assert.notEqual(match.world.paths.get(cruiser), undefined);
    Health.hp[target] = 0;
    advance(match, 1);
    assert.equal(match.world.paths.get(cruiser), undefined, 'the attack is over');
    assert.equal(DepthOrder.active[cruiser], 1);
    assert.equal(DepthOrder.targetM[cruiser], 300, 'and the depth is owed back');
  });

  it('pays the debt when a chase reaches a point its target was last heard at', () => {
    const { match, cruiser } = midDive(1763);
    // A target far off and unheard, last placed where the hull already is:
    // combat ends the chase there and drops its route.
    const target = enemy(match, 3875, 1875, 300);
    orderTarget(cruiser, target, Position.x[cruiser]!, Position.y[cruiser]!, false);
    advance(match, 0.5);
    assert.equal(match.world.paths.get(cruiser), undefined);
    assert.equal(DepthOrder.active[cruiser], 1);
    assert.equal(DepthOrder.targetM[cruiser], 300);
  });

  it('keeps the debt when a chase moves its point', () => {
    const { match, cruiser } = midDive(1764);
    // Far enough off the move's point (over `MOVEMENT.ROUTE_RETARGET_M`) to
    // retarget the plan rather than bend its last leg.
    const target = enemy(match, 2625, 3875, 300);
    orderTarget(cruiser, target, 2625, 3875, true);
    advance(match, 0.5);
    const plan = match.world.paths.get(cruiser)!;
    // The chase point is where the slot last heard the target, so not 2,625
    // exactly; far enough from the move's own point is what retargets.
    assert.ok(
      Math.hypot(plan.targetX - TO.x, plan.targetY - TO.y) > MOVEMENT.ROUTE_RETARGET_M,
      'the plan was retargeted'
    );
    assert.equal(plan.owesHold, true);
    assert.equal(plan.holdDepthM, 300, 'still owed the depth the move was given at');
  });

  it('never routes a hull below the deepest it is allowed', () => {
    const terrain = terrainFor(FREE_WATER_SLICE);
    const path = new Pathfinder(terrain.cols, terrain.rows);
    const out: number[] = [];
    const depths: number[] = [];
    // A crawl, so the cut would win on time wherever it is open.
    const cost = { speedMps: 5, descentMps: 45, ascentMps: 15 };
    path.findPath3d(terrain, FROM.x, FROM.y, 300, TO.x, TO.y, 300, 1500, cost, out, depths);
    assert.ok(Math.max(...depths) >= 800, 'the cut is the way when it may be taken');
    path.findPath3d(terrain, FROM.x, FROM.y, 300, TO.x, TO.y, 300, 799, cost, out, depths);
    assert.ok(Math.max(...depths) <= 799, `deepest leg ${Math.max(...depths)} m`);
    assert.ok(
      out.some((v, i) => i % 2 === 0 && (v < 1000 || v > 3000)),
      'with the cut out of its depth the route goes round the wall'
    );
  });

  it('keeps planning at the current depth on ground without the flag', () => {
    const match = planarGround(1760);
    match.addPlayer(0, Faction.Pelagia);
    const eid = hull(match, UnitKind.Cruiser, FROM.x, FROM.y, 300);
    match.orderMove(0, eid, TO.x, TO.y, false, 300);
    advance(match, 2);
    const plan = match.world.paths.get(eid);
    assert.ok(plan === undefined || plan.depths.length === 0);
    assert.ok(plan === undefined || Number.isNaN(plan.routeDepthM));
  });
});

describe('the Kelp Labyrinth: hulls over and under each other, routes in the plane (#2370)', () => {
  const radius = unitRadiusM(UnitKind.Corvette);
  /** Between the outer wall's middle and the inner wall: 1,800 m of open water. */
  const CORRIDOR = { x: 3125, y: 2625 };
  /** North of the outer wall, over the ring, in line with the corridor above. */
  const RING = { x: 3125, y: 1125 };
  const WALL_TOP_M = 450;
  /** What a structure built on a skirmish map stands at (CONSTRUCTION.WORKING_DEPTH_M). */
  const STANDS_AT_M = CONSTRUCTION.WORKING_DEPTH_M;

  function labyrinth(seed: number): Match {
    const match = new Match(KELP_LABYRINTH, { fauna: false, seed });
    match.addPlayer(0, Faction.Pelagia);
    return match;
  }

  it('is the one shipped map that lifts a planar limit, and it lifts two of the three', () => {
    // The skirmish catalogue and the campaign's: every ground a player can stand on.
    const shipped = [...MAPS, ...MISSION_MAPS];
    assert.equal(new Set(shipped.map((map) => map.id)).size, shipped.length);
    assert.ok(MISSION_MAPS.length > 0);
    for (const map of shipped) {
      const { volumetric, volumetricRoutes } = new Match(map, { fauna: false, seed: 1 }).world;
      assert.deepEqual(
        { volumetric, volumetricRoutes },
        { volumetric: map.id === KELP_LABYRINTH.id, volumetricRoutes: false },
        `${map.id} plays by another rule than systems-depth.md §2 gives it`
      );
    }
  });

  it('lets one fleet hold station over another in a corridor', () => {
    const match = labyrinth(2370);
    const clearM = (2 * radius) / DEPTH_VISUAL_M_PER_M;
    const deep = corvette(match, CORRIDOR.x, CORRIDOR.y, 1100);
    const shallow = corvette(match, CORRIDOR.x, CORRIDOR.y, 1100 - clearM - 5);
    advance(match, 3);
    assert.equal(planGap(deep, shallow), 0, 'a pair drawn clear is pushed apart in plan');
  });

  it('passes a hull under a work that hangs, over one with water above it, and holds it between', () => {
    // How far a Corvette set 10 m off a work's centre ends up from it.
    const standoff = (kind: StructureKind, depthM: number): number => {
      const match = labyrinth(2371);
      assert.equal(match.world.terrain.floorAt(CORRIDOR.x, CORRIDOR.y), 1800);
      const work = spawnStructure(match.world, {
        kind,
        slot: 0,
        faction: Faction.Pelagia,
        ...CORRIDOR,
        prebuilt: true,
      });
      assert.equal(Position.depth[work], STANDS_AT_M, 'the premise: it hangs at its working depth');
      const eid = corvette(match, CORRIDOR.x + 10, CORRIDOR.y, depthM);
      advance(match, 1);
      return Math.hypot(Position.x[eid]! - CORRIDOR.x, Position.y[eid]! - CORRIDOR.y);
    };
    const footM = STANDS_AT_M + radius / DEPTH_VISUAL_M_PER_M;
    const roofM = (kind: StructureKind): number =>
      STANDS_AT_M - (structureStatsFor(kind).heightM + radius) / DEPTH_VISUAL_M_PER_M;
    const heldOff = (kind: StructureKind): number => structureStatsFor(kind).radiusM + radius;

    for (const kind of [StructureKind.SentinelTurret, StructureKind.VentTap]) {
      assert.equal(standoff(kind, footM + 1), 10, 'a hull drawn clear under it was put out');
      assert.ok(standoff(kind, footM - 5) >= heldOff(kind) - 0.01, 'its foot holds nothing out');
      assert.ok(standoff(kind, STANDS_AT_M) >= heldOff(kind) - 0.01);
    }
    // The Vent Tap is low enough to leave water over it. The turret is drawn to
    // the surface, so it holds a hull out all the way up.
    assert.ok(roofM(StructureKind.VentTap) > 200, 'the premise: water over it, below the Lid');
    assert.equal(standoff(StructureKind.VentTap, roofM(StructureKind.VentTap) - 1), 10);
    assert.ok(
      standoff(StructureKind.VentTap, roofM(StructureKind.VentTap) + 5) >=
        heldOff(StructureKind.VentTap) - 0.01
    );
    assert.ok(roofM(StructureKind.SentinelTurret) < 0);
    assert.ok(
      standoff(StructureKind.SentinelTurret, 250) >= heldOff(StructureKind.SentinelTurret) - 0.01
    );
  });

  it('keeps the point of a hull ordered to dive under a hanging work', () => {
    const match = labyrinth(2372);
    spawnStructure(match.world, {
      kind: StructureKind.SentinelTurret,
      slot: 0,
      faction: Faction.Pelagia,
      ...CORRIDOR,
      prebuilt: true,
    });
    const clear = structureStatsFor(StructureKind.SentinelTurret).radiusM + radius + 20;
    const diver = corvette(match, CORRIDOR.x + clear, CORRIDOR.y, STANDS_AT_M);
    match.orderMove(0, diver, CORRIDOR.x, CORRIDOR.y, false, 1150);
    advance(match, 60);
    const gap = Math.hypot(Position.x[diver]! - CORRIDOR.x, Position.y[diver]! - CORRIDOR.y);
    assert.ok(gap < 5, `stands ${gap.toFixed(1)} m off the point under it`);
    assertDepth(diver, 1150);
  });

  /** One move from the ring to the corridor behind the wall, step by step. */
  function cross(depthM: number | undefined): {
    match: Match;
    eid: number;
    shallowest: number;
    deepest: number;
    sailedM: number;
    arrived: boolean;
  } {
    const match = labyrinth(2373);
    const eid = corvette(match, RING.x, RING.y, 600);
    match.setSilentRunning(0, eid, true);
    match.orderMove(0, eid, CORRIDOR.x, CORRIDOR.y, false, depthM);
    const track = { shallowest: 600, deepest: 600, sailedM: 0 };
    let [x, y] = [RING.x, RING.y];
    for (let i = 0; i < 240 * SIM.TICK_HZ; i++) {
      match.update(STEP_MS);
      track.sailedM += Math.hypot(Position.x[eid]! - x, Position.y[eid]! - y);
      [x, y] = [Position.x[eid]!, Position.y[eid]!];
      track.shallowest = Math.min(track.shallowest, Position.depth[eid]!);
      track.deepest = Math.max(track.deepest, Position.depth[eid]!);
    }
    const arrived = Math.hypot(x - CORRIDOR.x, y - CORRIDOR.y) < 30;
    return { match, eid, ...track, arrived };
  }
  const LINE_M = CORRIDOR.y - RING.y;

  it('takes a plain order round the wall at the depth it was given, and keeps its silence', () => {
    // The crater's router would climb the wall here and dive behind it: SIG 72,
    // and Silent Running broken by a dive nobody ordered.
    const { eid, shallowest, deepest, sailedM, arrived } = cross(undefined);
    assert.ok(arrived, 'the hull never got there');
    assert.deepEqual([shallowest, deepest], [600, 600], 'the route moved the hull in depth');
    assert.equal(SilentRunning.active[eid], 1, 'the route broke a silence the player chose');
    assert.ok(sailedM > LINE_M * 1.35, `${sailedM.toFixed(0)} m: the wall was no wall`);
  });

  it('takes it over the wall when its player orders it up, and silent all the way', () => {
    const { eid, shallowest, sailedM, arrived } = cross(WALL_TOP_M - 30);
    assert.ok(arrived, 'the hull never got there');
    assertDepth(eid, WALL_TOP_M - 30);
    assert.ok(shallowest >= 400, `${shallowest} m: the way over the wall is the Shelf`);
    assert.ok(sailedM < LINE_M * 1.25, `${sailedM.toFixed(0)} m for a ${LINE_M} m line`);
    assert.equal(SilentRunning.active[eid], 1, 'a climb is silent');
  });

  // The three below were found by the review of #2370: an order point kept over a
  // work the hull could never get under, so its move, and every leg queued
  // behind it, waited for good. #1214's fault, by another way in.
  it('ends a move at a work’s edge when the ground stops its dive beside the foot', () => {
    const match = labyrinth(2374);
    const { x, y } = KELP_LABYRINTH.spawns[0]!;
    assert.equal(match.world.terrain.floorAt(x, y), 700, 'the premise: a shelf under the Bastion');
    // Out along the terrace, away from the Foundry.
    const diver = corvette(match, x + 380, y - 420, STANDS_AT_M);
    // A click on the ground at the seat's own Bastion, then the dive key once:
    // 820 m over a 700 m floor.
    match.orderMove(0, diver, x, y, false, 700);
    advance(match, 0.25);
    match.offsetDepth(0, diver, 150);
    assert.equal(DepthOrder.targetM[diver], 820, 'the premise: ordered under the shelf');
    match.orderMove(0, diver, x + 700, y - 700, true, STANDS_AT_M);
    advance(match, 40);
    const gap = Math.hypot(Position.x[diver]! - x, Position.y[diver]! - y);
    assert.ok(gap > 700, `the queued leg never began: ${gap.toFixed(0)} m from the Bastion`);
  });

  it('and where the work overhangs deep water from the shelf the hull is on', () => {
    // The order's point lies over deep water and ends clear of the foot. The hull
    // never gets there: its own shelf stops the dive beside the work.
    const match = labyrinth(2376);
    const { terrain } = match.world;
    const [x, y] = [2060, 800];
    spawnStructure(match.world, {
      kind: StructureKind.Refinery,
      slot: 0,
      faction: Faction.Pelagia,
      x,
      y,
      prebuilt: true,
    });
    const diver = corvette(match, 1500, 700, STANDS_AT_M);
    assert.equal(terrain.floorAt(1500, 700), 700, 'the premise: the hull is over a shelf');
    assert.ok(terrain.floorAt(x, y) > 1500, 'the premise: the work’s centre is not');
    match.orderMove(0, diver, x, y, false, terrain.floorAt(x, y));
    advance(match, 0.25);
    match.offsetDepth(0, diver, 150);
    match.orderMove(0, diver, 2700, 500, true, STANDS_AT_M);
    advance(match, 90);
    const gap = Math.hypot(Position.x[diver]! - 2700, Position.y[diver]! - 500);
    assert.ok(gap < 60, `the queued leg never began: ${gap.toFixed(0)} m from its end`);
  });

  it('and on the crater, where a Bastion stands on the bowl’s own floor', () => {
    const match = new Match(FREE_WATER_DUEL, { fauna: false, seed: 2 });
    match.addPlayer(0, Faction.Bathyarch);
    match.addPlayer(1, Faction.Hadron);
    const enemy = [...defineQuery([Position, Structure])(match.world)].find(
      (e) => Owner.slot[e] === 1
    )!;
    const [x, y] = [Position.x[enemy]!, Position.y[enemy]!];
    const sub = spawnUnit(match.world, {
      kind: UnitKind.AbyssalSubmersible,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 2625,
      y: 2250,
      depth: 1450,
    });
    match.orderMove(0, sub, x, y, false, 1500);
    match.offsetDepth(0, sub, 150);
    match.offsetDepth(0, sub, 150);
    match.orderMove(0, sub, x, y - 500, true, 1450);
    advance(match, 45);
    assert.ok(Position.y[sub]! < y - 300, 'the queued leg never began');
  });

  /** The furthest any one step of `match` moves `eid` in plan, over `seconds`. */
  function longestStep(match: Match, eid: number, seconds: number): number {
    let longest = 0;
    let [x, y] = [Position.x[eid]!, Position.y[eid]!];
    for (let i = 0; i < seconds * SIM.TICK_HZ; i++) {
      match.update(STEP_MS);
      longest = Math.max(longest, Math.hypot(Position.x[eid]! - x, Position.y[eid]! - y));
      [x, y] = [Position.x[eid]!, Position.y[eid]!];
    }
    return longest;
  }
  /** A tick of the easing, the hull's own way on top, and a hair for rounding. */
  const EASED_M = (SEPARATION.EASE_OUT_MPS + 60) / SIM.TICK_HZ + 0.1;

  it('eases a hull out beside a work it is ordered to rise into, and never throws it', () => {
    for (const [kind, fromM, toM] of [
      [StructureKind.SentinelTurret, 1000, STANDS_AT_M],
      [StructureKind.Refinery, 1000, STANDS_AT_M],
      // And over one low enough to be over, ordered down into it.
      [StructureKind.VentTap, 205, STANDS_AT_M],
      // Clear at both ends, and through the work on the way.
      [StructureKind.VentTap, 1000, 205],
    ] as const) {
      const match = labyrinth(2375);
      spawnStructure(match.world, {
        kind,
        slot: 0,
        faction: Faction.Pelagia,
        ...CORRIDOR,
        prebuilt: true,
      });
      const eid = corvette(match, CORRIDOR.x + 10, CORRIDOR.y, fromM);
      match.orderDepth(0, eid, toM);
      const longest = longestStep(match, eid, 70);
      const what = `${StructureKind[kind]}, ${fromM} m to ${toM} m`;
      assert.ok(longest <= EASED_M, `${what}: thrown ${longest.toFixed(1)} m in one tick`);
      assertDepth(eid, toM);
      const gap = Math.hypot(Position.x[eid]! - CORRIDOR.x, Position.y[eid]! - CORRIDOR.y);
      const beside = structureStatsFor(kind).radiusM + radius;
      assert.ok(gap >= beside - 0.1, `${what}: ends ${gap.toFixed(0)} m from its centre`);
    }
  });

  it('brings a follower home up a terrace past a work on its rim, silent and with no dive', () => {
    // The Refinery hangs over the foot of the terrace, where the Consortium's
    // commander puts its first. The hull is on the ring's floor, sent home by
    // the ordinary click: a point on the ground, which follows the floor.
    const match = labyrinth(2377);
    spawnStructure(match.world, {
      kind: StructureKind.Refinery,
      slot: 0,
      faction: Faction.Pelagia,
      x: 1124,
      y: 1563,
      prebuilt: true,
    });
    const { terrain } = match.world;
    assert.equal(terrain.floorAt(1125, 1250), 700, 'the premise: home is on the terrace');
    const eid = corvette(match, 1125, 2125, terrain.floorAt(1125, 2125) - 30);
    match.setSilentRunning(0, eid, true);
    match.orderMove(0, eid, 1125, 1250, false, 700);
    let dives = 0;
    let seconds = 0;
    for (let was = 0; MoveOrder.active[eid] === 1 && seconds < 150; seconds += 1 / SIM.TICK_HZ) {
      match.update(STEP_MS);
      if (DepthOrder.descending[eid]! > was) dives++;
      was = DepthOrder.descending[eid]!;
    }
    assert.ok(seconds < 150, `not home in 150 s, at ${Position.depth[eid]!.toFixed(0)} m`);
    const gap = Math.hypot(Position.x[eid]! - 1125, Position.y[eid]! - 1250);
    assert.ok(gap < 60, `the move ended ${gap.toFixed(0)} m short of home`);
    assert.equal(dives, 0, 'it dived on the way up');
    assert.equal(SilentRunning.active[eid], 1, 'and broke its silence');
  });

  /**
   * Send a Consortium hull over the bare map by the ordinary click, and watch how
   * high it goes while it is more than `farM` from its point.
   */
  function sent(
    kind: UnitKind,
    from: [number, number, number],
    to: [number, number],
    farM = 0,
    silent = false
  ) {
    const match = new Match(KELP_LABYRINTH, { fauna: false, seed: 9 });
    match.addPlayer(0, Faction.Bathyarch);
    const [x, y, depth] = from;
    const eid = spawnUnit(match.world, {
      kind,
      slot: 0,
      faction: Faction.Bathyarch,
      x,
      y,
      depth,
    });
    if (silent) match.setSilentRunning(0, eid, true);
    match.orderMove(0, eid, ...to, false, match.world.terrain.floorAt(...to));
    const gapM = () => Math.hypot(Position.x[eid]! - to[0], Position.y[eid]! - to[1]);
    let highestM = depth;
    for (let t = 0; MoveOrder.active[eid] === 1 && t < 300; t += 1 / SIM.TICK_HZ) {
      match.update(STEP_MS);
      if (gapM() > farM) highestM = Math.min(highestM, Position.depth[eid]!);
    }
    return {
      highestM,
      gapM: gapM(),
      depthM: Position.depth[eid]!,
      silent: SilentRunning.active[eid] === 1,
    };
  }

  it('keeps a follower on the floor past a wall its route goes round', () => {
    // From the ring north of the outer wall to the far side of the map. The route
    // brushes the wall, so one cell ahead is wall for a few ticks, and the way
    // over it is a depth order.
    const { highestM, gapM } = sent(UnitKind.Cruiser, [3533, 854, 1770], [991, 6224]);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short`);
    assert.ok(highestM > 1700, `it climbed to ${highestM.toFixed(0)} m for a wall it went round`);
  });

  it('looks for its route again out of a pocket, and takes no wall on the way for its end', () => {
    // Rated for the central pocket's floor and sent home from it. Until it is up
    // its route ends at the rim, and from there the inner wall is on the line home.
    const from: [number, number, number] = [3518, 3768, 2570];
    const { highestM, gapM } = sent(UnitKind.AbyssalSubmersible, from, [713, 365], 2000);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short of home`);
    assert.ok(highestM > 1700, `it was up at ${highestM.toFixed(0)} m, over 2 km from home`);
  });

  it('begins no second climb on the route that ended at a pocket’s rim', () => {
    // Out of a corner pocket and onto the outer wall's own top, across the map.
    // The wall beside the pocket's rim is as high, and the route goes round it.
    const from: [number, number, number] = [2037, 5960, 2570];
    const { highestM, gapM } = sent(UnitKind.AbyssalSubmersible, from, [6018, 5411], 1000);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short`);
    assert.ok(highestM > 1700, `it was up at ${highestM.toFixed(0)} m, over 1 km from its point`);
  });

  it('nor on one searched under the ground it is over, however it came to be there', () => {
    // Beside the central pocket and 59 m down in the rock, where a fleet used to
    // shove a hull (#2389). The ground lifts it out, past the depth it last
    // searched at, with no climb of its own to end.
    const from: [number, number, number] = [4504, 4147, 1859];
    const { highestM, gapM } = sent(UnitKind.AbyssalSubmersible, from, [7105, 6950], 1000);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short of home`);
    assert.ok(highestM > 1700, `it was up at ${highestM.toFixed(0)} m, over 1 km from home`);
  });

  it('nor while it is still in the rock, for a wall one cell ahead', () => {
    // 73 m down in the rock beside the same pocket, and the inner wall one cell on. A
    // climb begun in there would take the hull over that wall, but for the search as it
    // comes level with the ground.
    const from: [number, number, number] = [4513, 4485, 1873];
    const { highestM, gapM } = sent(UnitKind.AbyssalSubmersible, from, [6234, 7091], 1000);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short of home`);
    assert.ok(highestM > 1700, `it was up at ${highestM.toFixed(0)} m, over 1 km from home`);
  });

  it('looks again as soon as it is up, so a silent hull stays silent past that wall', () => {
    // Out of the central pocket and onto the outer wall. Left on the old route it
    // makes for the inner wall, rises for it and sinks back, which is a dive.
    const from: [number, number, number] = [3886, 3700, 2570];
    const { gapM, silent } = sent(UnitKind.AbyssalSubmersible, from, [3169, 2487], 0, true);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short`);
    assert.ok(silent, 'a dive on the way broke its silence');
  });

  it('sees the way out of a pocket when it is level with it, and dives back to none', () => {
    // Home out of a corner pocket. Looked for every 50 m of the climb, the way over
    // the rim was found a few metres past it, and settling onto it is a dive.
    const from: [number, number, number] = [1771, 1700, 2570];
    const { gapM, silent } = sent(UnitKind.AbyssalSubmersible, from, [1537, 947], 0, true);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short`);
    assert.ok(silent, 'a dive on the way broke its silence');
  });

  it('climbs no wall beside a corner pocket on its way to another as high (#2391)', () => {
    // Onto the outer wall's top, 3 km off along its inside. The wall beside the
    // pocket is as high, and from down there no route leads anywhere.
    const from: [number, number, number] = [5688, 6067, 2570];
    const { highestM, gapM } = sent(UnitKind.AbyssalSubmersible, from, [2586, 6215], 1000);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short`);
    assert.ok(highestM > 1700, `it was up at ${highestM.toFixed(0)} m, over 1 km from its point`);
  });

  it('keeps no climb for ground shallower than its order’s own', () => {
    // Out of a corner pocket and across the map to the ring's own floor. From the
    // pocket no route gets out, and the way over the outer wall is on the line.
    const from: [number, number, number] = [2428, 1909, 2570];
    const { highestM, gapM } = sent(UnitKind.AbyssalSubmersible, from, [7486, 1813]);
    assert.ok(gapM < 60, `the move ended ${gapM.toFixed(0)} m short`);
    assert.ok(highestM > 1700, `it climbed to ${highestM.toFixed(0)} m on its way to 1,800 m`);
  });

  it('dives no hull on over a pocket for the ground beyond it', () => {
    // At its working depth, over a corner pocket, on its way home to a terrace.
    const { gapM, depthM } = sent(UnitKind.Corvette, [2460, 1824, 600], [657, 204]);
    assert.ok(
      gapM < 60,
      `held ${gapM.toFixed(0)} m short of home, at ${depthM.toFixed(0)} m, under its own terrace`
    );
  });

  it('brings a hauler up beside a depot that hangs over a corridor, and it delivers', () => {
    const match = labyrinth(2376);
    spawnStructure(match.world, {
      kind: StructureKind.Refinery,
      slot: 0,
      faction: Faction.Pelagia,
      ...CORRIDOR,
      prebuilt: true,
    });
    const crystal = [...defineQuery([Position, ResourceNode])(match.world)].find(
      (n) => ResourceNode.kind[n] === ResourceKind.ResonanceCrystal
    )!;
    const hauler = hull(match, UnitKind.Harvester, CORRIDOR.x + 300, CORRIDOR.y, STANDS_AT_M);
    // The crystal is under this navy's rating: the haul is the subject, not the crush.
    Health.max[hauler] = 1e6;
    Health.hp[hauler] = 1e6;
    match.orderHarvest(0, hauler, crystal);
    const before = match.world.economies.get(0)!.crystal;
    const longest = longestStep(match, hauler, 420);
    assert.ok(longest <= EASED_M, `thrown ${longest.toFixed(1)} m in one tick`);
    assert.ok(match.world.economies.get(0)!.crystal > before, 'nothing was ever delivered');
  });
});
