/**
 * Movement system — fixed-step, frame-rate independent.
 *
 * Speed is scaled by Silent Running, which is where the Echo Layer reaches
 * into movement: going quiet costs 45% of your speed (only 20% for Pelagia).
 * docs/systems-echo.md §6, docs/factions.md.
 *
 * Depth reaches in here too, and only for one faction: the Directorate lose 20%
 * of their speed above the Shelf line, because shallow water poisons them
 * (docs/systems-depth.md §3). That is the whole of their documented weakness on
 * this side; the hull half of it lives in the pressure system, where the rest of
 * the game's depth attrition already is.
 *
 * Ground reaches in twice (docs/systems-depth.md §2). A hull whose straight
 * course crosses ground that will not admit it at its depth follows a route
 * around it (`steerPoint`, sim/pathfinding.ts); and every step, routed or not,
 * is then resolved against the water column and slides along ground it grazes.
 */

import { hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  DEPTH,
  DEPTH_BANDS,
  DIRECTORATE_SHALLOW,
  FOLLOW_FLOOR,
  Faction,
  MAX_STRUCTURE_RADIUS_M,
  MOVEMENT,
  type DepthBand,
  silentSpeedMultiplierFor,
  inDirectorateShallows,
  refitSpeedFactor,
  statsFor,
  unitRadiusM,
  type UnitKind,
} from '@echoes/shared';
import {
  Craft,
  DepthOrder,
  Heading,
  MoveOrder,
  Owner,
  Position,
  Posture,
  Pressure,
  EngineOff,
  SilentRunning,
  Unit,
  Velocity,
  Weapon,
} from '../components.ts';
import { setDepthTarget } from './depth.ts';
import { currentModifiers, kelpModifiers, stormModifiers } from './hazards.ts';
import { inWork } from './separation.ts';
import type { PathPlan } from '../pathfinding.ts';
import type { Terrain } from '../terrain.ts';
import type { SimWorld } from '../world.ts';

const movable = defineQuery([Position, Velocity, MoveOrder, Unit, SilentRunning, EngineOff, Owner]);

/** Reused across hulls and ticks: resolveStep writes here rather than allocating. */
const step = { x: 0, y: 0 };
/** Where the hull steers this tick — its order, or the next waypoint on the way to it. */
const aim = { x: 0, y: 0 };

/**
 * Pick the point a hull steers at on its way to (tx, ty), routing around
 * ground that will not admit it (#431; docs/systems-depth.md §2).
 *
 * The common case costs nothing: a hull with a clear segment to its order
 * holds a "straight" plan with no waypoints and re-checks it on the Echo beat.
 * Only a hull whose segment crosses refusing ground searches, and the search
 * is `Pathfinder.findPath` over the terrain's cells at the hull's depth.
 *
 * A plan is revisited when the order moves by more than a creep, when the
 * ground changes (terrain revision), when the hull's depth has moved enough
 * to change what admits it, or on the revalidation cadence — except that a
 * plan whose goal was unreachable is off that cadence, because re-searching a
 * sealed goal five times a second is the one way routing could become a
 * per-tick cost. It waits for the ground, the depth or an order to rise, or
 * for a second in which the hull was held off its next turn (`stalledAtTurn`)
 * or stood at a roof (`heldAtRoof`).
 */
function steerPoint(
  world: SimWorld,
  eid: number,
  px: number,
  py: number,
  tx: number,
  ty: number,
  depthM: number,
  speedMps: number
): void {
  const terrain = world.terrain;
  const volumetric = world.volumetricRoutes;
  const tick = world.tick;
  let plan = world.paths.get(eid);

  if (plan !== undefined) {
    const shiftX = plan.targetX - tx;
    const shiftY = plan.targetY - ty;
    const shift2 = shiftX * shiftX + shiftY * shiftY;
    if (shift2 > MOVEMENT.ROUTE_RETARGET_M * MOVEMENT.ROUTE_RETARGET_M) {
      // A new order. Keep the object, drop everything it knew, except a depth
      // a route already owes: a retarget here is the hull's own order moving
      // its point (a chase, a queued leg, a harvest loop), and the hull it
      // dived is still owed back. A player's immediate order drops the plan
      // in `Match` instead, which drops the debt with it. A craft half way
      // round its carrier, to a turn, goes on round it (`roundSide`).
      plan.waypoints.length = 0;
      if (!plan.owesHold) plan.holdDepthM = depthM;
      plan.riseM = NaN;
      plan.index = 0;
      plan.tick = -MOVEMENT.ROUTE_REVALIDATE_TICKS;
      plan.exhausted = false;
    } else if (shift2 > 0) {
      // The order crept — a pursued hull moving. The route to where it was
      // is still the route to where it is; only the final leg bends.
      plan.targetX = tx;
      plan.targetY = ty;
    }
  }

  const groundMoved = plan !== undefined && plan.revision !== terrain.revision;
  // A volumetric route already says where the hull's depth goes, so the hull
  // moving down it is no reason to search again; only a sealed one waits on it.
  const depthMoved =
    plan !== undefined &&
    (!volumetric || plan.exhausted) &&
    Math.abs(depthM - plan.depthM) > MOVEMENT.ROUTE_DEPTH_TOLERANCE_M;
  const due =
    plan !== undefined && !plan.exhausted && tick - plan.tick >= MOVEMENT.ROUTE_REVALIDATE_TICKS;

  const level = plan !== undefined && plan.exhausted && depthM <= plan.levelM;
  // A route that climbs for itself, on volumetric ground, needs none of what follows.
  const orders = !volumetric && hasComponent(world, DepthOrder, eid);
  const follows = orders && DepthOrder.follow[eid] === 1;
  const rising = orders && DepthOrder.active[eid] === 1 && DepthOrder.targetM[eid]! < depthM;
  const risesToM = follows ? 0 : rising ? DepthOrder.targetM[eid]! : Infinity;
  const toldToRise = plan !== undefined && plan.exhausted && plan.risesToM > risesToM;
  const stalled = plan !== undefined && plan.exhausted && stalledAtTurn(plan, px, py, speedMps);
  const atRoof =
    plan !== undefined && risesToM < depthM && heldAtRoof(terrain, plan, px, py, depthM, tick);
  const heldOffX = stalled ? plan!.waypoints[2 * plan!.index] : undefined;
  const heldOffY = stalled ? plan!.waypoints[2 * plan!.index + 1] : undefined;
  // What the last search left, read before this one overwrites it.
  const sealedAtM = plan !== undefined && plan.exhausted ? plan.depthM : NaN;
  const shortBy = plan === undefined ? 0 : plan.shortBy;

  const held = stalled || atRoof;
  if (plan === undefined || groundMoved || depthMoved || due || level || held || toldToRise) {
    if (plan === undefined) {
      plan = {
        targetX: tx,
        targetY: ty,
        revision: 0,
        depthM,
        tick,
        waypoints: [],
        depths: [],
        routeDepthM: NaN,
        holdDepthM: depthM,
        owesHold: false,
        riseM: NaN,
        levelM: NaN,
        index: 0,
        exhausted: false,
        shortBy: 0,
        climbForM: Infinity,
        risesToM,
        nearestM: Infinity,
        heldTicks: 0,
        roundSide: 0,
      };
      world.paths.set(eid, plan);
    }
    plan.targetX = tx;
    plan.targetY = ty;
    plan.revision = terrain.revision;
    plan.depthM = depthM;
    plan.tick = tick;
    plan.index = 0;
    plan.risesToM = risesToM;
    plan.nearestM = Infinity;
    if (terrain.segmentAdmits(px, py, tx, ty, depthM)) {
      plan.waypoints.length = 0;
      plan.depths.length = 0;
      plan.exhausted = false;
      plan.shortBy = 0;
      plan.climbForM = Infinity;
    } else if (volumetric) {
      // A depth the player gave is what is owed at the end, and stays owed
      // once reached: only a move with none returns the hull to its start.
      if (DepthOrder.active[eid] || DepthOrder.follow[eid]) {
        plan.holdDepthM = DepthOrder.targetM[eid]!;
      }
      plan.exhausted = !world.pathfinder.findPath3d(
        terrain,
        px,
        py,
        depthM,
        tx,
        ty,
        owedDepthM(eid, plan.holdDepthM),
        deepestRouteM(eid, depthM, plan.holdDepthM),
        { speedMps, descentMps: DEPTH.DESCENT_RATE_MPS, ascentMps: DEPTH.ASCENT_RATE_MPS },
        plan.waypoints,
        plan.depths
      );
      for (let i = 0; i < plan.depths.length; i++) {
        if (plan.depths[i] !== plan.holdDepthM) plan.owesHold = true;
      }
    } else {
      // The climb to its ordered depth, or the one it keeps for ground, has met a roof.
      const unfinished = follows ? plan.riseM < depthM : risesToM < depthM;
      const climbMetRoof = unfinished && depthM <= terrain.ceilingAt(px, py);
      plan.exhausted = !world.pathfinder.findPath(
        terrain,
        px,
        py,
        tx,
        ty,
        depthM,
        plan.waypoints,
        risesToM,
        climbMetRoof
      );
      plan.shortBy = world.pathfinder.shortBy;
      plan.climbForM = world.pathfinder.climbForM;
    }
    if (stalled && plan.exhausted && plan.waypoints.length === 2) {
      // Held off the end of its route, and the same place named again. Where a building
      // stands on it, and the hull is beside that and not held by something on the way,
      // this is as near as it gets, so its route ends here (#2391).
      const [x, y] = plan.waypoints as [number, number];
      const ra = unitRadiusM(Unit.kind[eid] as UnitKind);
      const same = x === heldOffX && y === heldOffY;
      const beside = Math.hypot(px - x, py - y) < 2 * (ra + MAX_STRUCTURE_RADIUS_M);
      if (same && beside && inWork(world, x, y, ra, depthM)) plan.index = 1;
    }
    plan.levelM = follows && plan.exhausted ? terrain.nextGroundUp(depthM) : NaN;
    if (follows) keepTheWay(terrain, plan, px, py, sealedAtM, shortBy);
  }

  // Follow: consume every waypoint already inside reach, then steer at the
  // next one. Past the last, the final leg is straight at the order — the
  // step every leg used to be, slide included.
  const waypoints = plan.waypoints;
  const count = waypoints.length >> 1;
  const reach2 = MOVEMENT.WAYPOINT_REACH_M * MOVEMENT.WAYPOINT_REACH_M;
  while (plan.index < count) {
    const wx = waypoints[2 * plan.index]!;
    const wy = waypoints[2 * plan.index + 1]!;
    if ((px - wx) * (px - wx) + (py - wy) * (py - wy) > reach2) break;
    plan.index++;
    plan.nearestM = Infinity;
  }
  if (plan.index < count) {
    aim.x = waypoints[2 * plan.index]!;
    aim.y = waypoints[2 * plan.index + 1]!;
    // Only a volumetric plan carries depths; `depthSystem` holds the hull at
    // the leg's depth until the final leg hands it back to the order's.
    plan.routeDepthM = plan.index < plan.depths.length ? plan.depths[plan.index]! : NaN;
  } else {
    aim.x = tx;
    aim.y = ty;
    plan.routeDepthM = NaN;
    handBack(world, eid, plan, depthM);
  }
}

/**
 * Whether a hull under way has stopped getting nearer the turn it steers at (#2395).
 *
 * A fleet steers at one turn, and separation holds its hulls apart: three Cruisers
 * round it stand 75 m off, outside `WAYPOINT_REACH_M`, and none ever reached it. A
 * route that finds its order is searched again on the beat, from where the hull is,
 * and sees past such a turn. One that does not find it is searched here, so that a
 * hull in the last cell of its route is at the end of it and not on its way there.
 *
 * Counted, and not read off the clock: a hull that stops to fight or cuts its engine is
 * held by nothing, and sails on to the same turn.
 */
function stalledAtTurn(plan: PathPlan, px: number, py: number, speedMps: number): boolean {
  if (speedMps === 0 || plan.index >= plan.waypoints.length >> 1) return false;
  const wx = plan.waypoints[2 * plan.index]!;
  const wy = plan.waypoints[2 * plan.index + 1]!;
  const awayM = Math.hypot(px - wx, py - wy);
  if (awayM < plan.nearestM - 1) {
    plan.nearestM = awayM;
    plan.heldTicks = 0;
  } else {
    plan.heldTicks++;
  }
  return plan.heldTicks >= MOVEMENT.ROUTE_STALL_TICKS;
}

/**
 * Whether a hull that rises stands at a roof, a second after the last search (#2394).
 *
 * Its route can end under one where no place in reach suits its climb. Its fleet can also
 * shove it under one, and the foot of a wall lead it there, since it steers on at its
 * order as it climbs. A hull held at a roof changes its depth no more, so nothing else
 * would have its route searched again.
 */
function heldAtRoof(
  terrain: Terrain,
  plan: PathPlan,
  px: number,
  py: number,
  depthM: number,
  tick: number
): boolean {
  return (
    plan.exhausted &&
    plan.index >= plan.waypoints.length >> 1 &&
    tick - plan.tick >= MOVEMENT.ROUTE_STALL_TICKS &&
    depthM <= terrain.ceilingAt(px, py)
  );
}

/**
 * Keep the way a floor-follower's climb has opened (docs/systems-depth.md §2,
 * #2391). Asked after every search, with the depth the last one was made at if it did
 * not reach the order, and how far short that one ended.
 *
 * The way out of a basin lies over its sill, and sets out over the basin's own
 * floor. A hull that read that floor dived, sealed the way under itself, went back
 * to the wall and climbed again, for good. So on such a way it holds its clearance
 * over the shallowest ground still ahead.
 *
 * A climb has opened a way where the route reaches the order now, or ends nearer it, and
 * crosses ground shallower than the depth of that last search. Each such way needs
 * shallower ground than the one before it, and a map has only so many, so no hull goes
 * round. An end can come nearer with no such ground: from above a roof's own depth the
 * roof is rock, and no climb is stopped by it (#2394). A search that did no better leaves
 * the climb begun at the end of the route alone (`followTheFloor`), wherever a current or
 * a work has moved the hull meanwhile.
 */
function keepTheWay(
  terrain: Terrain,
  plan: PathPlan,
  px: number,
  py: number,
  sealedAtM: number,
  shortBy: number
): void {
  const nearer = plan.depthM < sealedAtM && plan.shortBy < shortBy;
  if (!nearer && (plan.exhausted || Number.isNaN(plan.riseM))) return;
  const { waypoints: points, depthM } = plan;
  let floorM = Infinity;
  let x = px;
  let y = py;
  for (let i = 0; i < points.length; i += 2) {
    floorM = Math.min(floorM, terrain.shallowestAlong(x, y, points[i]!, points[i + 1]!, depthM));
    x = points[i]!;
    y = points[i + 1]!;
  }
  // From the end of a sealed route on there is ground the hull does not fit.
  if (!plan.exhausted) {
    floorM = Math.min(floorM, terrain.shallowestAlong(x, y, plan.targetX, plan.targetY, depthM));
  }
  if (nearer && floorM >= sealedAtM) return;
  plan.riseM = floorM - FOLLOW_FLOOR.CLEARANCE_M;
}

/**
 * The end of a route that moved a hull with no depth of its own: the route
 * costed its way back to the depth the order found it at, so it flies that way
 * back too, as an ordinary depth order the depth system owns. Called on the
 * final leg and on arrival, since a route's last waypoint can be the order's
 * own point and the move then ends on the tick it is reached.
 */
function handBack(world: SimWorld, eid: number, plan: PathPlan, depthM: number): void {
  if (
    plan.owesHold &&
    DepthOrder.active[eid] === 0 &&
    DepthOrder.follow[eid] === 0 &&
    Math.abs(depthM - plan.holdDepthM) > DEPTH.ARRIVAL_EPSILON_M
  ) {
    setDepthTarget(world, eid, plan.holdDepthM);
  }
}

/**
 * Whether a hull with no move under way still has an order that will move it
 * again: an ordered target it is in range of, or an attack-move stopped to
 * fight. Either resumes its chase or its course, and the route with it.
 */
function stillOrdered(world: SimWorld, eid: number): boolean {
  if (hasComponent(world, Weapon, eid) && Weapon.orderedTargetEid[eid] !== 0) return true;
  return hasComponent(world, Posture, eid) && Posture.engage[eid] === 1;
}

/**
 * Drop a hull's route at the end of an order the player did not replace, and
 * fly back any depth it owes (`handBack`). A player's own new order drops the
 * plan in `Match` without this: the newer instruction is their current mind.
 */
export function dropPlan(world: SimWorld, eid: number): void {
  const plan = world.paths.get(eid);
  if (plan === undefined) return;
  handBack(world, eid, plan, Position.depth[eid]!);
  world.paths.delete(eid);
}

/**
 * The depth a volumetric route is costed to reach at its end: the order's, or
 * floor-following's, and for a move with neither, the depth the hull held when
 * it was given (`PathPlan.holdDepthM`).
 */
function owedDepthM(eid: number, holdDepthM: number): number {
  return DepthOrder.active[eid] || DepthOrder.follow[eid] ? DepthOrder.targetM[eid]! : holdDepthM;
}

/**
 * The deepest a volumetric route may take a hull (docs/free-water-slice.md §9):
 * a metre short of the band its Pressure Rating does not cover, so a route
 * never spends crush on the player's behalf. Never shallower than where the
 * hull already is, or than the depth the player ordered: past its rating, that
 * is the player's own call, and the route goes no deeper than it.
 */
function deepestRouteM(eid: number, depthM: number, holdDepthM: number): number {
  const rating = Pressure.rating[eid]! + Pressure.bonus[eid]!;
  const rated =
    rating >= 3 ? DEPTH.MAX_M : DEPTH_BANDS[(Math.max(1, rating) - 1) as DepthBand].max - 1;
  return Math.max(rated, owedDepthM(eid, holdDepthM), depthM);
}

/** What a gap beside a carrier is wider than the craft's own path through it, metres. */
const GAP_M = 1;

/**
 * Whether a craft can go round its carrier on this side, `clear` off its centre, from
 * where it is to where it is bound: whether no rock at its depth, nor the map's edge,
 * is in the way. Side 1 leaves the carrier to port, so the bearing the craft is seen on
 * falls; -1 leaves it to starboard.
 *
 * Rock is asked for once, where it comes nearest the carrier, and shuts the side that
 * passes that bearing. Looking along the way itself gave another answer as the craft
 * moved, so near a corner of rock one turned about every tick and went nowhere (#2390).
 *
 * But not where the craft's leg passes behind that rock, round the end of a wall: the
 * craft is off its carrier's side long before that bearing. Rock is a cell thick, and a
 * leg cuts at most a quarter of one off a corner (`Terrain.segmentAdmits`), so half of
 * one tells behind it from through it.
 */
function roundsClear(
  world: SimWorld,
  eid: number,
  carrier: number,
  clear: number,
  side: number
): boolean {
  const { terrain } = world;
  const { cellM } = terrain;
  const x = Position.x[carrier]!;
  const y = Position.y[carrier]!;
  const depthM = Position.depth[eid]!;
  const turn = Math.PI * 2;
  const from = Math.atan2(Position.y[eid]! - y, Position.x[eid]! - x);
  /** How far round from the craft, on this side, a bearing from the carrier lies. */
  const past = (dx: number, dy: number): number =>
    ((((from - Math.atan2(dy, dx)) * side) % turn) + turn) % turn;
  const px = Position.x[eid]! - x;
  const py = Position.y[eid]! - y;
  const ax = aim.x - x;
  const ay = aim.y - y;
  const sweep = past(ax, ay);
  /** How far out the craft's leg to its aim crosses a bearing, 0 where it does not. */
  const legCrossesM = (dx: number, dy: number): number => {
    const p = px * dy - py * dx;
    const a = ax * dy - ay * dx;
    if (p * a >= 0) return 0;
    const t = p / (p - a);
    return ((px + (ax - px) * t) * dx + (py + (ay - py) * t) * dy) / Math.hypot(dx, dy);
  };

  const cx = Math.floor(x / cellM);
  const cy = Math.floor(y / cellM);
  const shut = (i: number, j: number): boolean =>
    i < 0 || j < 0 || i >= terrain.cols || j >= terrain.rows || !terrain.admitsCell(i, j, depthM);
  // `clear` is under a cell, so only the eight cells about the carrier's come that near.
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      if ((i === 0 && j === 0) || !shut(cx + i, cy + j)) continue;
      // Beside another shut cell a corner one is no nearer: the wall goes on.
      if (i !== 0 && j !== 0 && (shut(cx + i, cy) || shut(cx, cy + j))) continue;
      // To the nearest point of that cell. On the edge itself it still has a bearing.
      const dx = i === 0 ? 0 : (i < 0 ? cx : cx + 1) * cellM - x + i * 1e-6;
      const dy = j === 0 ? 0 : (j < 0 ? cy : cy + 1) * cellM - y + j * 1e-6;
      const nearM = Math.hypot(dx, dy);
      if (nearM >= clear + GAP_M || past(dx, dy) >= sweep) continue;
      if (legCrossesM(dx, dy) < nearM + cellM / 2) return false;
    }
  }
  return true;
}

/**
 * A craft goes round its own carrier, never through it (#863;
 * docs/systems-combat.md §15).
 *
 * A craft enters the water on a world-frame ring, so it can launch astern of
 * a carrier whose target is ahead, and its course to that target then runs
 * through the hull that launched it. Separation resolved the overlap by moving
 * both, which put the carrier on the craft's course: measured, an Offertory
 * holding 993 m off a Cruiser was shoved inside the 900 m gun and sunk. §15's
 * carrier is "a kilometre away and quiet", and a flight that delivers it to
 * the gun is the one outcome the whole mechanism is priced against.
 *
 * So when the leg to `aim` crosses the disk separation would push the pair
 * apart at, the craft steers along the tangent on the side the aim lies —
 * counter-clockwise when the three points are exactly in line, which is the
 * case that found this and the one a ring angle of pi lands on to the metre.
 * Where rock is on the way round that side and not on the other it takes the
 * other: a carrier against a wall pinned a craft between the two (#2390).
 * On the way to a turn of its route it keeps to the side it has taken until
 * the carrier is out of its way. The route is searched again as it goes, and
 * near a wall its first turn can jump to the carrier's other side, and back when
 * the craft follows it. Straight for its order it takes the side the leg leans
 * to now: a carrier under way brings the aim over to its other side, and a craft
 * that kept to the old one flew beside the hull and round its bow.
 * A craft already touching its carrier (the carrier drove into it) slides
 * round it instead, and `separationSystem` puts it clear without moving the
 * carrier. An aim inside the disk is left alone: nothing sends a craft there
 * on purpose, and orbiting it would never arrive.
 *
 * Only the craft's own carrier, and deliberately: any other hull a craft meets
 * is separation's ordinary business, and a craft brushing an escort aside is
 * the fleet keeping station, not a flight moving the hull it exists to hide.
 */
function roundOwnCarrier(world: SimWorld, eid: number, px: number, py: number): void {
  const carrier = Craft.carrier[eid]!;
  const plan = world.paths.get(eid)!;
  const kept = plan.index < plan.waypoints.length >> 1 ? plan.roundSide : 0;
  plan.roundSide = 0;
  if (!hasComponent(world, Position, carrier)) return;
  const cx = Position.x[carrier]! - px;
  const cy = Position.y[carrier]! - py;
  const ax = aim.x - px;
  const ay = aim.y - py;
  const leg = Math.hypot(ax, ay);
  if (leg === 0) return;

  const clear =
    unitRadiusM(Unit.kind[carrier] as UnitKind) + unitRadiusM(Unit.kind[eid] as UnitKind);
  const clear2 = clear * clear;
  // Aim inside the disk: see above.
  if ((aim.x - Position.x[carrier]!) ** 2 + (aim.y - Position.y[carrier]!) ** 2 < clear2) return;

  // How far along the leg the carrier's centre falls. Behind the craft, the
  // leg leads away from it and there is nothing to go round.
  const along = (cx * ax + cy * ay) / leg;
  if (along <= 0) return;

  const d2 = cx * cx + cy * cy;
  if (d2 === 0) return;
  const touching = d2 <= clear2;
  // Clear of it: does the leg pass inside the disk before the aim?
  if (!touching && (along >= leg || d2 - along * along >= clear2)) return;

  // Which side of the carrier to pass: the one kept to a turn, else the leg's own.
  const cross = cx * ay - cy * ax;
  let side = kept !== 0 ? kept : cross < 0 ? -1 : 1;
  if (!roundsClear(world, eid, carrier, clear, side)) {
    if (roundsClear(world, eid, carrier, clear, -side)) side = -side;
  }
  plan.roundSide = side;

  const d = Math.sqrt(d2);
  let dirX: number;
  let dirY: number;
  if (touching) {
    // Touching: slide along the hull, perpendicular to the line of centres
    // and on the same side the tangent below would take.
    dirX = (-cy / d) * side;
    dirY = (cx / d) * side;
  } else {
    const bearing = Math.atan2(cy, cx) + side * Math.asin(clear / d);
    dirX = Math.cos(bearing);
    dirY = Math.sin(bearing);
  }
  aim.x = px + dirX * leg;
  aim.y = py + dirY * leg;
}

/**
 * The speed of the hull this one was sent with, or Infinity for its own pace
 * (`MoveOrder.paceEid`; docs/mission-sorrowgate.md §8, #1594).
 *
 * The tender's own speed with every condition on it, so a flight sent with a
 * tender creeping on Silent Running creeps too. Its speed and not its motion:
 * a tender stopped by the escort hold is stopped *because* no escort is near,
 * and an escort that waited for the tender to move would wait beside nothing.
 * Read only while the hull's order still names the point it was paced to, and
 * only while the pace hull is still the same side's hull: an id recycled to
 * somebody else's hull is not the tender this move was given with. One case it
 * does not catch: a tender that dies mid-order and whose id goes to a new hull
 * of the same side, which then sets the pace at its own kind's speed until the
 * order ends.
 */
function paceOf(world: SimWorld, eid: number): number {
  const pace = MoveOrder.paceEid[eid]!;
  if (pace === 0) return Infinity;
  if (MoveOrder.x[eid] !== MoveOrder.paceX[eid] || MoveOrder.y[eid] !== MoveOrder.paceY[eid]) {
    return Infinity;
  }
  if (!hasComponent(world, Unit, pace) || Owner.slot[pace] !== Owner.slot[eid]) return Infinity;
  return statsFor(Unit.kind[pace] as UnitKind).speed * speedMultiplier(world, pace);
}

function speedMultiplier(world: SimWorld, eid: number): number {
  // Storm interference stacks with silent running rather than replacing it
  // (docs/hazards.md §5, "Bathyarch machinery malfunctions"): a Consortium
  // hull creeping through a storm is slow for two separate reasons.
  //
  // A cold shock current stacks the same way (docs/hazards.md §8): cold water
  // is a separate reason to be slow from a storm rattling your machinery, and
  // from creeping. Only the speed term is read here — the SIG term belongs to
  // the acoustics pass, which runs after this one and so sees a fresh heading.
  // Kelp is a third, independent reason to be slow (docs/hazards.md §4), and
  // it stacks like the others: a Hadron hull creeping through a storm in the
  // maze core is slow three times over, which is the correct answer.
  const weather =
    stormModifiers(world, eid).speed *
    currentModifiers(world, eid).speed *
    kelpModifiers(world, eid).speed;

  // Shallow water poisons the Directorate (docs/factions.md, docs/systems-depth.md
  // §3): above the Shelf line their hulls run at 80%. Unlike the three above it
  // this one is not weather — it is where the hull *is*, and it follows the hull
  // rather than the map, so a Directorate fleet cannot outrun it by leaving a
  // site. It stacks multiplicatively for the same reason the others do: being
  // in the wrong water is not the same fact as being in a storm, and a hull
  // that is both should pay for both.
  const water =
    weather *
    (inDirectorateShallows(Owner.faction[eid] as Faction, Position.depth[eid]!)
      ? DIRECTORATE_SHALLOW.SPEED_MULTIPLIER
      : 1);

  // A mission commander's one authored act, while it runs
  // (`MissionCommanderAbility`; docs/characters.md). Stacks multiplicatively
  // with everything above it for the reason the three weather terms stack with
  // each other: a plateau that convened while a storm was rattling its hulls
  // has two separate facts true about it, and neither cancels the other. Empty
  // in every skirmish, and the read is gated on that.
  const act = water * (world.commanderHaste.size === 0 ? 1 : (world.commanderHaste.get(eid) ?? 1));

  // The navy's Drive Refit (docs/systems-progression.md §2): "+10% speed", a
  // bigger drive on every hull, and so on every leg — cruising, creeping and
  // coasting alike, because what the refit bought is the drive and not a
  // posture. A multiplier like the terms above, and gated the same way: until
  // somebody buys a refit the map is empty and this is one integer compare.
  const driven =
    act * (world.refits.size === 0 ? 1 : refitSpeedFactor(world.refits.get(Owner.slot[eid]!)));

  // The drive is cut (docs/systems-echo.md §6). Checked before Silent
  // Running's multiplier because the two are exclusive postures, and checked
  // last among the terms above because weather still applies to a hull that is
  // coasting: a Glider gliding into a cold shock current is carried by it.
  //
  // Every hull without `glideSpeedFraction` stops dead here. The Glider keeps a
  // third of its speed, and is the only thing in the roster still under way at
  // its acoustic floor — the one line that separates a doctrine from a parked
  // hull.
  if (EngineOff.active[eid]) {
    return driven * (statsFor(Unit.kind[eid] as UnitKind).glideSpeedFraction ?? 0);
  }

  if (!SilentRunning.active[eid]) return driven;
  // Immunity is to the **speed** penalty and to nothing else — the SIG floor
  // stays, per docs/mission-convocation.md §4: "A convocation makes the plateau
  // fast; it does not make it inaudible, and an ability that did both would be
  // the one mechanic in this game that is not an argument about sound." The
  // floor lives in acoustics and this function cannot reach it, which is the
  // structural version of the same promise.
  //
  // For the Commune this is the whole of the ability: their multiplier is 0.8
  // against everybody else's 0.55, so removing it and adding the bonus reads
  // 0.8 → 1.0 → 1.25 — fifteen seconds of a hull that moves half again as fast
  // as it was moving and is still silent.
  if (world.commanderSilentImmune.has(eid)) return driven;
  return driven * silentSpeedMultiplierFor(Owner.faction[eid] as Faction);
}

export function movementSystem(world: SimWorld): void {
  const dt = world.dt;
  const entities = movable(world);

  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;

    if (!MoveOrder.active[eid]) {
      Velocity.x[eid] = 0;
      Velocity.y[eid] = 0;
      // An attack whose chase a route dived, ended by its target dying or
      // going unheard: the order is over, so the depth it owed is flown back.
      // A chase stopped in range before its last leg pays nothing here until
      // it ends (docs/free-water-slice.md §9).
      if (world.volumetricRoutes) {
        const plan = world.paths.get(eid);
        if (plan !== undefined && plan.owesHold && !stillOrdered(world, eid)) dropPlan(world, eid);
      }
      continue;
    }

    const dx = MoveOrder.x[eid]! - Position.x[eid]!;
    const dy = MoveOrder.y[eid]! - Position.y[eid]!;
    const distance = Math.hypot(dx, dy);

    if (distance <= MOVEMENT.ARRIVAL_EPSILON_M) {
      MoveOrder.active[eid] = 0;
      Velocity.x[eid] = 0;
      Velocity.y[eid] = 0;
      const plan = world.paths.get(eid);
      if (plan !== undefined) handBack(world, eid, plan, Position.depth[eid]!);
      world.paths.delete(eid);
      continue;
    }

    const stats = statsFor(Unit.kind[eid] as UnitKind);
    const speed = Math.min(stats.speed * speedMultiplier(world, eid), paceOf(world, eid));
    const fromX = Position.x[eid]!;
    const fromY = Position.y[eid]!;

    // The course is to the next waypoint of a route around ground the hull
    // does not fit through (#431), and to the order itself in open water —
    // which is most water, most of the time, and costs one segment test on
    // the Echo beat.
    steerPoint(
      world,
      eid,
      fromX,
      fromY,
      MoveOrder.x[eid]!,
      MoveOrder.y[eid]!,
      Position.depth[eid]!,
      speed
    );
    if (hasComponent(world, Craft, eid)) roundOwnCarrier(world, eid, fromX, fromY);
    const ax = aim.x - fromX;
    const ay = aim.y - fromY;
    const leg = Math.hypot(ax, ay);
    // Never overshoot the point being steered at within a single step: a
    // waypoint is landed on and consumed next tick, the order is arrived at.
    const travel = Math.min(speed * dt, leg);
    const nx = leg > 0 ? ax / leg : dx / distance;
    const ny = leg > 0 ? ay / leg : dy / distance;

    // Ground still has the last word on the step itself (docs/systems-depth.md
    // §2). A hull too deep for the water ahead does not drive into it;
    // resolveStep slides it along the edge instead, and depthSystem lifts it
    // until it fits. The route above keeps that from being the whole story —
    // a slide is a graze off a route's edge now, not a fleet pinned in a bay —
    // but the AI still has no depth command, so ground that merely blocked
    // would still strand every hull that met it below a plateau.
    world.terrain.resolveStep(
      fromX,
      fromY,
      fromX + nx * travel,
      fromY + ny * travel,
      Position.depth[eid]!,
      step
    );
    Position.x[eid] = step.x;
    Position.y[eid] = step.y;
    Velocity.x[eid] = nx * speed;
    Velocity.y[eid] = ny * speed;
    // The bow, written here and deliberately never cleared — the two branches
    // above zero `Velocity` when a hull stops and leave this alone, which is
    // the whole point of the component (docs/systems-echo.md §8: a stopped hull
    // holds the last course it had).
    //
    // The *ordered* course rather than the travelled one, matching `Velocity`
    // directly above: `resolveStep` may slide a hull along ground it cannot
    // enter, and a hull scraping down a ridge is still pointed where it was
    // told to go. Taking the realised step instead would swing a Knight's cone
    // by whatever the terrain did to it, which is a bow nobody ordered.
    Heading.rad[eid] = Math.atan2(ny, nx);
  }
}
