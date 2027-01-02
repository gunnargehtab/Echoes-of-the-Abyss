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
import { defineQuery, inSpawnOrder } from '../query.ts';
import {
  DEPTH,
  DEPTH_BANDS,
  DIRECTORATE_SHALLOW,
  ECONOMY,
  FOLLOW_FLOOR,
  Faction,
  MAX_STRUCTURE_RADIUS_M,
  MAX_UNIT_RADIUS_M,
  MOVEMENT,
  SEPARATION,
  SIM,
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
  Embarking,
  HarvestMode,
  Harvester,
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
import { targetOf } from './chase.ts';
import { setDepthTarget } from './depth.ts';
import { currentModifiers, kelpModifiers, stormModifiers } from './hazards.ts';
import {
  inWayAbout,
  keepToLeg,
  liesAtM,
  liesOnPlace,
  orderedTo,
  sharePlace,
  underWay,
} from './separation.ts';
import { STATION_TOLERANCE_M } from './flight.ts';
import { allWater, hits, type Seeker } from '../detour.ts';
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
    const toEdge = orderedTo(world, eid).onWork;
    if (!toEdge && shift2 > MOVEMENT.ROUTE_RETARGET_M * MOVEMENT.ROUTE_RETARGET_M) {
      // A new order. Keep the object, drop everything it knew, except a depth
      // a route already owes: a retarget here is the hull's own order moving
      // its point (a chase, a queued leg, a harvest loop), and the hull it
      // dived is still owed back. A player's immediate order drops the plan
      // in `Match` instead, which drops the debt with it. A craft half way
      // round its carrier, to a turn, goes on round it (`roundSide`).
      plan.waypoints.length = 0;
      if (!plan.owesHold) plan.holdDepthM = depthM;
      plan.throughDepths = false;
      plan.climbs = false;
      plan.detour.length = 0;
      plan.noWay = 0;
      plan.waits = 0;
      plan.leans = false;
      plan.metWorks.length = 0;
      plan.metHulls.length = 0;
      plan.held = false;
      plan.heldX = NaN;
      plan.heldY = NaN;
      plan.nearestOrderM = Infinity;
      plan.edgeDepthM = NaN;
      plan.edgeTicks = 0;
      plan.index = 0;
      plan.tick = -MOVEMENT.ROUTE_REVALIDATE_TICKS;
      plan.exhausted = false;
    } else if (shift2 > 0) {
      // The order crept — a pursued hull moving. The route to where it was
      // is still the route to where it is; only the final leg bends.
      plan.targetX = tx;
      plan.targetY = ty;
      // Moved to the edge of a building it can have gone farther than that. What the hull has
      // run into since its order it still knows: it went from one to the next for good (#2547).
      if (toEdge) plan.revision = -1;
    }
  }

  const groundMoved = plan !== undefined && plan.revision !== terrain.revision;
  // A volumetric route already says where the hull's depth goes, so the hull
  // moving down it is no reason to search again; only a sealed one waits on it.
  const movedM = plan === undefined ? 0 : Math.abs(depthM - plan.depthM);
  const depthMoved =
    plan !== undefined &&
    (plan.throughDepths ? false : !volumetric || plan.exhausted) &&
    movedM > MOVEMENT.ROUTE_DEPTH_TOLERANCE_M;
  // A level one that found no way is searched again once the climb or the dive is done, however
  // short that was: 20 m down a tunnel began, and the hull stood beside it for good (#2547).
  const level = plan !== undefined && !volumetric && !plan.throughDepths;
  const settled = level && plan!.exhausted && movedM > 0 && depthM === plan!.fromDepthM;
  // One that climbs and dives is kept to (`wayThroughDepths`): of two ways as good, a search
  // on the beat took now the one and now the other, and the hull went nowhere. And so is any while
  // the hull climbs or dives beside a turn that is shut: searched again, it led to that turn (#2547).
  if (plan !== undefined && depthM === plan.fromDepthM) plan.climbs = false;
  const keptTo = plan !== undefined && (plan.exhausted || plan.throughDepths || plan.climbs);
  const due = plan !== undefined && !keptTo && tick - plan.tick >= MOVEMENT.ROUTE_REVALIDATE_TICKS;

  // A route that climbs for itself, on volumetric ground, needs none of what follows.
  const orders = !volumetric && hasComponent(world, DepthOrder, eid);
  const follows = orders && DepthOrder.follow[eid] === 1;
  const rising =
    orders && !follows && DepthOrder.active[eid] === 1 && DepthOrder.targetM[eid]! < depthM;
  const risesToM = rising ? DepthOrder.targetM[eid]! : Infinity;
  const toldToRise = plan !== undefined && plan.exhausted && plan.risesToM > risesToM;
  // On its way round something it steers at no turn of its route.
  const stalled =
    keptTo && plan!.detour.length === 0 && stalledAtTurn(plan!, px, py, depthM, speedMps);
  const atRoof =
    plan !== undefined && risesToM < depthM && heldAtRoof(terrain, plan, px, py, depthM, tick);

  const held = stalled || atRoof;
  // Given a depth of its own on the way, it follows the floor no more, and nor does its route.
  const left = plan !== undefined && plan.throughDepths && !follows;
  const again = groundMoved || depthMoved || settled || due || held || toldToRise || left;
  if (plan === undefined || again) {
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
        throughDepths: false,
        fromX: px,
        fromY: py,
        fromDepthM: depthM,
        index: 0,
        exhausted: false,
        risesToM,
        nearestM: Infinity,
        heldTicks: 0,
        roundSide: 0,
        roundX: 0,
        roundY: 0,
        putOutTick: -Infinity,
        jostledTick: -Infinity,
        wedged: false,
        held: false,
        heldX: NaN,
        heldY: NaN,
        noWay: 0,
        waits: 0,
        tries: 0,
        leastLeftM: Infinity,
        mostLeftM: 0,
        noNearerTicks: 0,
        ends: false,
        leans: false,
        clears: false,
        metWorks: [],
        metHulls: [],
        spotX: px,
        spotY: py,
        spotTick: tick,
        standsX: px,
        standsY: py,
        standsTick: tick,
        crowdTick: -Infinity,
        nearestOrderM: Infinity,
        nearestOrderTick: tick,
        // Ordered from so near, it has been at its place already (`isDone`).
        edgeDepthM: Math.hypot(tx - px, ty - py) <= MOVEMENT.ARRIVAL_EPSILON_M ? depthM : NaN,
        edgeTicks: 0,
        detour: [],
        endsBeside: false,
        goesOnAt: 0,
        climbs: false,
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
    plan.throughDepths &&= follows;
    // A depth the player gave is what is owed at the end, and stays owed once reached: only a
    // move with none returns the hull to its start. Noted on a straight way as well, since going
    // round a hull can leave rock in it once the climb is done (#2547).
    if (volumetric && (DepthOrder.active[eid] || DepthOrder.follow[eid])) {
      plan.holdDepthM = DepthOrder.targetM[eid]!;
    }
    if (!plan.throughDepths && terrain.segmentAdmits(px, py, tx, ty, depthM)) {
      plan.waypoints.length = 0;
      plan.depths.length = 0;
      plan.exhausted = false;
    } else if (volumetric) {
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
      plan.depths.length = 0;
      if (!plan.throughDepths) {
        plan.exhausted = !world.pathfinder.findPath(
          terrain,
          px,
          py,
          tx,
          ty,
          depthM,
          plan.waypoints,
          risesToM,
          // The climb to its ordered depth has met a roof.
          rising && depthM <= terrain.ceilingAt(px, py)
        );
      }
      if (follows && (plan.throughDepths || plan.exhausted)) {
        wayThroughDepths(world, eid, plan, px, py, depthM, speedMps);
      }
    }
    if (groundMoved) plan.detour.length = 0;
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
    goOnAt(plan, plan.index + 1);
  }
  if (plan.index < count) {
    aim.x = waypoints[2 * plan.index]!;
    aim.y = waypoints[2 * plan.index + 1]!;
    // Only a route that climbs and dives carries depths; `depthSystem` holds the hull
    // at the leg's depth until the final leg hands it back to the order's.
    plan.routeDepthM = plan.index < plan.depths.length ? plan.depths[plan.index]! : NaN;
  } else {
    aim.x = tx;
    aim.y = ty;
    plan.routeDepthM = NaN;
    handBack(world, eid, plan, depthM);
  }
  plan.held ||= heldByWork(plan, px, py, tick, speedMps);
  // One can slide to and fro beside a building as well, off a turn that lies under that (#2547).
  plan.held ||= stalled;
  // One that is given room looks each second whether it needs it still.
  if ((plan.held || plan.leans) && world.detour.grants(eid, tick)) {
    goRoundWorks(world, eid, plan, px, py, depthM);
  }
  steerRound(terrain, plan, px, py, depthM);
  plan.fromX = px;
  plan.fromY = py;
  plan.fromDepthM = depthM;
}

/**
 * Whether a hull stands because a building or another hull put it out, or a craft because its
 * carrier did (#2399): a second in which one did, and the hull got less than half as far as
 * the slowest slide round one takes it (`SEPARATION.OPPOSITE_TIE_RAD`). At once in the notch
 * between two buildings, where there is nothing to slide on (#1361).
 *
 * One on a way round that others hold off it stands as well, and drops that way.
 * `noWay` counts the searches that found none from the one spot.
 */
function heldByWork(
  plan: PathPlan,
  px: number,
  py: number,
  tick: number,
  speedMps: number
): boolean {
  const second = MOVEMENT.ROUTE_STALL_TICKS;
  const putOut = tick - plan.putOutTick <= second;
  const { HELD_SPOT_M: spotM } = MOVEMENT;
  if (!putOut || speedMps === 0 || Math.hypot(px - plan.spotX, py - plan.spotY) > spotM) {
    plan.spotX = px;
    plan.spotY = py;
    plan.spotTick = tick;
    plan.noWay = 0;
    // Once it has waited so long that others make room it need not again: a crowd shoves it from spot
    // to spot.
    plan.waits = Math.min(plan.waits, MOVEMENT.ROOM_TRIES);
    plan.tries = 0;
    if (!putOut || speedMps === 0) plan.leans = false;
  }
  if (plan.wedged) return true;
  if (speedMps > 0 && (putOut || plan.detour.length > 0) && tick - plan.standsTick < second) {
    return false;
  }
  const slideM = (speedMps * second * Math.sin(SEPARATION.OPPOSITE_TIE_RAD)) / SIM.TICK_HZ;
  const stands = Math.hypot(px - plan.standsX, py - plan.standsY) < slideM / 2;
  // Between three of them it can be thrown to and fro by metres, and stand nowhere: then it
  // is known by the spot, which the slowest slide leaves in half this time.
  const jostled = (tick - plan.spotTick) * slideM > 2 * spotM * second;
  const counted = tick - plan.standsTick === second;
  plan.standsX = px;
  plan.standsY = py;
  plan.standsTick = tick;
  if (!counted || !(stands || jostled)) return false;
  if (!putOut) plan.detour.length = 0;
  return putOut;
}

/**
 * Reused across hulls and ticks: the works and the hulls about one, the works it goes to, and
 * its route from here.
 */
const works: number[] = [];
const hulls: number[] = [];
const moving: number[] = [];
const within: number[] = [];
const ahead: number[] = [];

/**
 * Whether a hull is sent afresh each tick by what it is doing, and not by an order that can
 * end: a craft, a hull boarding, a hauler at work and one on an ordered target.
 */
function sentAfresh(world: SimWorld, eid: number): boolean {
  if (hasComponent(world, Craft, eid) || hasComponent(world, Embarking, eid)) return true;
  if (hasComponent(world, Harvester, eid) && Harvester.mode[eid] !== HarvestMode.Idle) return true;
  return targetOf(world, eid) !== 0;
}

/**
 * From how far off its point what a hull is sent to do can be done, metres, or 0 where it has to
 * come to that: a hauler mines from beside its field, and a craft holds about its station. What a
 * craft hunts is in its range from farther off than that.
 */
function doneFromM(world: SimWorld, eid: number): number {
  if (hasComponent(world, Craft, eid)) return STATION_TOLERANCE_M;
  const mines = hasComponent(world, Harvester, eid) && Harvester.mode[eid] === HarvestMode.ToNode;
  return mines ? ECONOMY.MINING_RANGE_M : 0;
}

/**
 * Send a hull that buildings or other hulls hold round by the side that is open (`Detour`).
 *
 * Where hulls at rest leave it no way round, they make room (`PathPlan.leans`). One under way that
 * touches it and comes against it makes none, and is gone round like a building, or waited for a
 * while (docs/systems-depth.md §2, #2547).
 *
 * Where the turn at which its route climbs or dives is shut, or the last of one that stops short of
 * its order, it goes on with that from as near as it gets (#2391). In a notch with no way round the
 * move ends (#1361), and so it does anywhere else once a few searches in a row found none: but not
 * with a climb or a dive to finish, since there can be a way at the depth it ends at.
 */
function goRoundWorks(
  world: SimWorld,
  eid: number,
  plan: PathPlan,
  px: number,
  py: number,
  depthM: number
): void {
  const { terrain } = world;
  const { wedged, waypoints, depths, detour } = plan;
  // One that is held by nothing now, and has been given room so far, keeps the way it is on.
  const { held } = plan;
  const keeps = held ? null : [...detour];
  // Those it has pushed onto its place make room as well: it moved them, and ended short of that. Not
  // for one of a fleet: pressing on, the last pushed the first 75 m off, which had got there (#2547).
  const packedM = packAtPlace(world, eid);
  const clears = plan.clears && !atPlace.some((b) => wereSentTogether(world, eid, b));
  plan.held = false;
  plan.wedged = false;
  plan.leans = false;
  plan.clears = false;
  detour.length = 0;
  const legM = plan.routeDepthM;
  // Short of the depth of its leg it looks for none yet, since that is mostly what it stands for.
  // One that a building above it keeps from that depth ends with the clock (`givesUp`).
  if (Math.abs(depthM - legM) > DEPTH.ARRIVAL_EPSILON_M) return;

  // Every work that reaches into the square the search looks at.
  const squareM = (MOVEMENT.DETOUR_CELLS + 1) * terrain.cellM * Math.SQRT2;
  const aboutM = squareM + MAX_STRUCTURE_RADIUS_M + MAX_UNIT_RADIUS_M;
  const stuck = ++plan.tries > MOVEMENT.NO_WAY_TRIES;
  const others = inWayAbout(world, eid, aboutM, works, hulls, moving, within);
  if (hasComponent(world, Craft, eid)) {
    const carrier = Craft.carrier[eid]!;
    if (hasComponent(world, Position, carrier)) {
      const keepM =
        unitRadiusM(Unit.kind[carrier] as UnitKind) + unitRadiusM(Unit.kind[eid] as UnitKind);
      works.push(Position.x[carrier]!, Position.y[carrier]!, keepM);
    }
  }
  // As far as it is flown at one depth: the turns of this leg, and the order past the last. But
  // the last is a turn at which it climbs or dives as well, where its place asks another depth.
  ahead.length = 0;
  const count = waypoints.length >> 1;
  let i = plan.index;
  for (; i < count && (depths.length === 0 || depths[i] === legM); i++) {
    ahead.push(waypoints[2 * i]!, waypoints[2 * i + 1]!);
  }
  let nextM = i < count ? depths[i]! : liesAtM(world, eid, plan.targetX, plan.targetY);
  // And where its route stops short of the order, which has no water at this depth: it gets on with
  // its climb from there.
  const endsShort = plan.exhausted && plan.index < count;
  if (endsShort) nextM = Math.min(plan.risesToM, depthM);
  const toPlace = !endsShort && i === count && !(Math.abs(nextM - legM) > DEPTH.ARRIVAL_EPSILON_M);
  if (toPlace) ahead.push(plan.targetX, plan.targetY);
  const mayEnd = toPlace ? besideSuits(world, eid, plan, clears) : null;
  // As deep as its route was found at: a metre short of its climb, or sinking back from it on the
  // last stretch, it saw the shelf that it had climbed for as shut (#2547).
  const routeM = world.volumetricRoutes && !plan.exhausted ? plan.depthM : depthM;
  const heldM = pastHeldM(plan, px, py);
  if (heldM === 0) [plan.heldX, plan.heldY] = [px, py];
  const seeker: Seeker = {
    x: px,
    y: py,
    depthM: Number.isNaN(legM) ? routeM : legM,
    route: ahead,
    toPlace,
    nextM,
    pastM: heldM,
    mayEnd,
    within,
    packedM,
    doneM: toPlace ? doneFromM(world, eid) : 0,
    stuck,
    givenRoom: givenRoom(world, eid, plan),
  };
  // One under way makes no room, and a way leads round it. Where there is none, the hull waits for it
  // to sail on first: nobody at rest makes room for that, nor is a climb begun far from where its
  // route has it. But those at rest can hold them both, so after some searches they do make room,
  // and the one under way counts as one of them.
  const waited = plan.waits >= MOVEMENT.ROOM_TRIES;
  const inWay = waited ? works : [...works, ...moving];
  if (waited) hulls.push(...moving);
  let way = others ? world.detour.find(terrain, inWay, hulls, seeker, detour) : 'none';
  const shut = way === 'none' || (way === 'through' && !waited);
  const patient = plan.waits < MOVEMENT.WAIT_TRIES;
  const waits = patient && shut && moving.length > 0;
  if (waits) {
    way = 'none';
    detour.length = 0;
  }
  const looked = plan.endsBeside;
  plan.endsBeside = way === 'beside';
  if (way === 'on' && keeps !== null) {
    detour.splice(0, Infinity, ...keeps);
    plan.noWay = 0;
    return;
  }
  plan.goesOnAt = plan.index + world.detour.passes;
  // One that is sent afresh has no move to end.
  const ends = !sentAfresh(world, eid);
  // As near as it gets to a turn where it climbs or dives, it goes on with that. But one whose route
  // stops short has no way there, and its next route may have one.
  if (!toPlace && (way === 'there' || (way === 'none' && !endsShort && !waits))) {
    goOnAt(plan, i);
    plan.climbs = true;
    return;
  }
  if (way === 'there') {
    if (!ends || mayPass(world, eid, plan)) return;
    // Who lies on its place may be about to leave, so it stays there and looks again in a second.
    if (looked) plan.ends = true;
    else detour.push(px, py);
    plan.endsBeside = true;
    return;
  }
  if (way === 'on' || way === 'beside') {
    plan.noWay = 0;
    return;
  }
  const settled = isSettled(world, eid, plan);
  // One that comes on as the others make room is not held by them. And while one under way touches
  // it, it learns nothing of what those at rest do.
  const jostled = world.tick - plan.jostledTick <= MOVEMENT.ROUTE_STALL_TICKS;
  const behind = waits || (patient && way === 'through' && jostled);
  if (!held || behind) plan.noWay = 0;
  else if (settled) plan.noWay++;
  if (held && behind) plan.waits++;
  if (way === 'through') {
    plan.leans = true;
    plan.clears = clears || !hits(hulls, plan.targetX, plan.targetY);
  }
  const inNotch = wedged && settled && way === 'none' && !waits;
  if (plan.noWay >= MOVEMENT.NO_WAY_TRIES || inNotch) plan.ends = ends;
}

/** Let a hull steer at the turn `index` of its route and as deep, or past the last at its order. */
function goOnAt(plan: PathPlan, index: number): void {
  plan.index = index;
  plan.routeDepthM = plan.depths[index] ?? NaN;
  plan.nearestM = Infinity;
}

/**
 * Where a hull may end its move beside its place, others lying on that; null for one that is sent
 * afresh, which has no move to end, or that those make room for (`clears`).
 *
 * Beside its place it has to come to lie as deep as over it: on the same ground where it follows
 * the floor, and else at the depth it was told. One that attacks a ship that it hears stops beside
 * that where its gun reaches it: come up against one in the deep from the shelf beside, it stood at
 * the edge of that, 1,100 m over it (#2547).
 */
function besideSuits(
  world: SimWorld,
  eid: number,
  plan: PathPlan,
  clears: boolean
): Seeker['mayEnd'] {
  if (hearsTarget(world, eid)) return (x, y) => reachesTarget(world, eid, x, y);
  if (clears || sentAfresh(world, eid)) return null;
  const placeM = liesAtM(world, eid, plan.targetX, plan.targetY);
  return (x, y) => liesAtM(world, eid, x, y) === placeM;
}

/**
 * Whether a hull has no climb or dive under way. One that the ground or a roof stops keeps its
 * order for the water beyond, and is as deep as it gets here: a move that waited for the order
 * to be done never ended (#2547).
 */
function isSettled(world: SimWorld, eid: number, plan: PathPlan): boolean {
  if (!hasComponent(world, DepthOrder, eid) || DepthOrder.active[eid] === 0) return true;
  return Position.depth[eid] === plan.fromDepthM;
}

/**
 * Whether the climb or dive a hull is on can yet take it over or under those in its way. Not where
 * one that it knows lies on its place as deep as it is to lie there (`liesOnPlace`), and so never on
 * planar ground, where hulls keep each other off at every depth.
 */
function mayPass(world: SimWorld, eid: number, plan: PathPlan): boolean {
  if (isSettled(world, eid, plan)) return false;
  packAtPlace(world, eid);
  return !atPlace.some((b) => {
    const own = Owner.slot[b] === Owner.slot[eid];
    return !underWay(b) && (own || plan.metHulls.some((it) => it.eid === b));
  });
}

/**
 * Whether those at rest in a hull's way make room for it. Not where its route does not lead to its
 * order at the depth it is at: at the foot of a shelf that it had to climb to, one pushed two that
 * were parked there aside, and waited (#2547). But under a roof that stops its climb it has to come
 * out first, as far as that route leads. And one that is sent afresh does what it is there for from
 * short of its point: told to fire on a ship up on a shelf, it never left its berth. But not where
 * it does no good to come nearer (`nearsInVain`).
 */
function givenRoom(world: SimWorld, eid: number, plan: PathPlan): boolean {
  if (nearsInVain(world, eid, plan)) return false;
  if (!plan.exhausted || sentAfresh(world, eid)) return true;
  return plan.risesToM < Infinity && isSettled(world, eid, plan);
}

/** Whether a hull was told to attack what its navy hears now, and goes to where that was shown. */
function hearsTarget(world: SimWorld, eid: number): boolean {
  return targetOf(world, eid) !== 0 && Weapon.chaseHeard[eid] === 1;
}

/**
 * Whether a hull at (x, y), as deep as it comes to lie there, has what it attacks in its gun's
 * range. Following the floor, over ground deeper than it is rated for it keeps the depth it has
 * (`followTheFloor`).
 */
function reachesTarget(world: SimWorld, eid: number, x: number, y: number): boolean {
  const [dx, dy] = [MoveOrder.x[eid]! - x, MoveOrder.y[eid]! - y];
  const [liesM, depthM] = [liesAtM(world, eid, x, y), Position.depth[eid]!];
  const keeps = DepthOrder.follow[eid] === 1 && liesM > Math.max(ratedToM(eid), depthM);
  const dz = Position.depth[targetOf(world, eid)]! - (keeps ? depthM : liesM);
  return Math.hypot(dx, dy, dz) <= statsFor(Unit.kind[eid] as UnitKind).attackRangeM;
}

/**
 * Whether it does a hull no good to come nearer the ship it attacks: that is in its gun's range in
 * the plan, and the depth between them is too much from right over it as well, or will not be once
 * the climb or dive that the hull is on is done. Sent after one in the middle of a parked fleet, it
 * pushed the others aside, and could not fire from there (#2547).
 */
function nearsInVain(world: SimWorld, eid: number, plan: PathPlan): boolean {
  if (!hearsTarget(world, eid)) return false;
  const [toX, toY] = [MoveOrder.x[eid]!, MoveOrder.y[eid]!];
  const [x, y] = [Position.x[eid]!, Position.y[eid]!];
  const near = Math.hypot(toX - x, toY - y) <= statsFor(Unit.kind[eid] as UnitKind).attackRangeM;
  const comes = !isSettled(world, eid, plan) && reachesTarget(world, eid, x, y);
  return near && (comes || !reachesTarget(world, eid, toX, toY));
}

/** How long a hull's route is from where it is, past the turns ahead to its order, metres. */
function wayLeftM(plan: PathPlan, px: number, py: number): number {
  let [x, y, leftM] = [px, py, 0];
  for (let i = 2 * plan.index; i < plan.waypoints.length; i += 2) {
    leftM += Math.hypot(plan.waypoints[i]! - x, plan.waypoints[i + 1]! - y);
    [x, y] = [plan.waypoints[i]!, plan.waypoints[i + 1]!];
  }
  return leftM + Math.hypot(plan.targetX - x, plan.targetY - y);
}

/**
 * How far along the way `ahead` a hull comes nearest the place it has been held at, metres: 0
 * where it leaves that behind. Asked of the place, since the way left there was no measure: a
 * chase or a new route made it longer, and then no way led far enough on (#2547).
 */
function pastHeldM(plan: PathPlan, px: number, py: number): number {
  const { heldX, heldY } = plan;
  let [x, y, alongM, pastM, leastM] = [px, py, 0, 0, Infinity];
  for (let i = 0; i < ahead.length; i += 2) {
    const [dx, dy] = [ahead[i]! - x, ahead[i + 1]! - y];
    const legM = Math.hypot(dx, dy);
    const alongLeg = legM === 0 ? 0 : ((heldX - x) * dx + (heldY - y) * dy) / legM;
    const atM = Math.min(legM, Math.max(0, alongLeg));
    const part = legM === 0 ? 0 : atM / legM;
    const offM = Math.hypot(heldX - x - dx * part, heldY - y - dy * part);
    if (offM < leastM) [leastM, pastM] = [offM, alongM + atM];
    alongM += legM;
    [x, y] = [ahead[i]!, ahead[i + 1]!];
  }
  return pastM;
}

/** Whether a hull is at the end of a way to free water beside its place, or beside a turn. */
function atLastTurnBeside(plan: PathPlan, px: number, py: number): boolean {
  const { detour, endsBeside } = plan;
  if (!endsBeside || detour.length !== 2) return false;
  return Math.hypot(px - detour[0]!, py - detour[1]!) <= MOVEMENT.DETOUR_TURN_M;
}

/**
 * Steer at the next turn of a hull's way round what holds it, and past the last search its route.
 *
 * Near a turn it goes on to the one after as soon as there is nothing but water to that. It cut
 * the corner of the rock that it turned at, and slid back along it to where it had come from.
 */
function steerRound(
  terrain: Terrain,
  plan: PathPlan,
  px: number,
  py: number,
  depthM: number
): void {
  const { detour } = plan;
  // There it stays until it is told whether that is as near as it gets.
  const waits = atLastTurnBeside(plan, px, py);
  plan.held ||= waits;
  while (detour.length > 0) {
    const [x, y, nextX, nextY] = detour as [number, number, number?, number?];
    const near = Math.hypot(px - x, py - y) <= MOVEMENT.DETOUR_TURN_M;
    const goesOn = nextX === undefined || allWater(terrain, px, py, nextX, nextY!, depthM);
    if (waits || !near || !goesOn) {
      aim.x = x;
      aim.y = y;
      return;
    }
    detour.splice(0, 2);
    if (detour.length > 0) continue;
    // A route through the depths is kept to, and any other searched again: that knows no
    // buildings, and led back into the same gap between two for good (#2547).
    if (plan.throughDepths) goOnAt(plan, plan.goesOnAt);
    else plan.revision = -1;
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
function stalledAtTurn(
  plan: PathPlan,
  px: number,
  py: number,
  depthM: number,
  speedMps: number
): boolean {
  if (speedMps === 0 || plan.index >= plan.waypoints.length >> 1) return false;
  const wx = plan.waypoints[2 * plan.index]!;
  const wy = plan.waypoints[2 * plan.index + 1]!;
  // On a leg with a depth of its own a hull gets nearer by its climb or its dive as well.
  const legM = plan.depths[plan.index];
  const awayM = Math.hypot(px - wx, py - wy) + (legM === undefined ? 0 : Math.abs(depthM - legM));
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
 * The way of a floor-follower that no route at its own depth takes to its order: one
 * that climbs and dives as the ground asks (docs/systems-depth.md §2, #2409).
 *
 * It climbs over a sill or dives under a roof wherever the way is, off the straight line
 * to the order as well as on it. Each leg holds the depth it was searched at, so the hull
 * keeps its height over a basin whose way out lies over a sill, and does not follow the
 * floor down between (#2391). The order keeps such a route to its end, since the next one
 * is searched from the hull's place and depth on it, and so is what is left of it.
 *
 * Never below the hull's rating: a follower does not go there (`followTheFloor`). One that is
 * already comes up to it first, and stays deeper only where nothing else leads on.
 */
function wayThroughDepths(
  world: SimWorld,
  eid: number,
  plan: PathPlan,
  px: number,
  py: number,
  depthM: number,
  speedMps: number
): void {
  const { terrain } = world;
  const { targetX, targetY } = plan;
  const endsM = terrain.floorAt(targetX, targetY) - FOLLOW_FLOOR.CLEARANCE_M;
  const reaches = (deepestM: number): boolean => {
    return world.pathfinder.findPath3d(
      terrain,
      px,
      py,
      depthM,
      targetX,
      targetY,
      endsM,
      deepestM,
      { speedMps, descentMps: DEPTH.DESCENT_RATE_MPS, ascentMps: DEPTH.ASCENT_RATE_MPS },
      plan.waypoints,
      plan.depths,
      true
    );
  };
  plan.throughDepths = true;
  const ratedM = ratedToM(eid);
  plan.exhausted = !reaches(ratedM) && (depthM <= ratedM || !reaches(depthM));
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
  return Math.max(ratedToM(eid), owedDepthM(eid, holdDepthM), depthM);
}

/** The deepest a hull goes without crush: a metre short of the band its rating does not cover. */
function ratedToM(eid: number): number {
  const rating = Pressure.rating[eid]! + Pressure.bonus[eid]!;
  return rating >= 3 ? DEPTH.MAX_M : DEPTH_BANDS[(Math.max(1, rating) - 1) as DepthBand].max - 1;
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
 * the carrier is out of its way, or has sailed on from where it stood then. The
 * route is searched again as it goes, and near a wall its first turn can jump to
 * the carrier's other side, and back when the craft follows it. Straight for its
 * order, or round a carrier that sails, it takes the side the leg leans to now: a
 * carrier under way brings the aim over to its other side, and a craft that kept
 * to the old one flew beside the hull and round its bow (#2408).
 * A craft already touching its carrier (the carrier drove into it) slides
 * round it instead, and `separationSystem` puts it clear without moving the
 * carrier. An aim inside the disk is left alone: nothing sends a craft there
 * on purpose, and orbiting it would never arrive.
 *
 * Only the craft's own carrier: any other hull a craft meets is separation's
 * ordinary business.
 */
function roundOwnCarrier(world: SimWorld, eid: number, px: number, py: number): void {
  const carrier = Craft.carrier[eid]!;
  const plan = world.paths.get(eid)!;
  const was = plan.roundSide;
  plan.roundSide = 0;
  if (!hasComponent(world, Position, carrier)) return;
  const carrierX = Position.x[carrier]!;
  const carrierY = Position.y[carrier]!;
  const sailed =
    Math.hypot(carrierX - plan.roundX, carrierY - plan.roundY) > MOVEMENT.CARRIER_STANDS_M;
  const kept = plan.index < plan.waypoints.length >> 1 && !sailed ? was : 0;
  const cx = carrierX - px;
  const cy = carrierY - py;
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
  if (side !== was || sailed) {
    plan.roundX = carrierX;
    plan.roundY = carrierY;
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

/**
 * Whether a hull under way has pressed at the crowd round its place for a second and got no
 * nearer. It may press on for seconds more, to climb onto the ground its place is on
 * (`crowdedOut`). A mission counting who has come does not wait for that (docs/ui-ux.md §10.5).
 */
export function pressesAtItsPlace(world: SimWorld, eid: number): boolean {
  const plan = world.paths.get(eid);
  return (
    plan !== undefined &&
    world.tick - plan.crowdTick <= MOVEMENT.CROWD_JOSTLE_TICKS &&
    world.tick - plan.nearestOrderTick >= MOVEMENT.ROUTE_STALL_TICKS
  );
}

/**
 * Whether a hull is as near the place it was sent to as its fleet lets it lie (#2400).
 *
 * One click sends a whole group to one point, and only one hull lies on it. The rest pressed
 * in on it for good, at cruise SIG, with every leg queued behind the first held. So a move
 * ends short where a hull bound for the same place is in the way: one nearer it that has
 * ended its own move, or any, once a second of pressing has brought this one no nearer. A
 * hull that lies on the place, with whatever orders, counts as one that presses. But
 * no farther off than the group lies packed about the point: outside that a hull goes on
 * round the others, and they do not trail out in a line behind the first to stop. Nor where
 * it would not lie as deep as at its place, while there is a way to water beside where it does.
 *
 * Asked of a plain order alone. A craft, a hauler at work, a hull boarding and one on an
 * ordered target are sent afresh each tick by what they are doing.
 */
function crowdedOut(world: SimWorld, eid: number, distanceM: number): boolean {
  const plan = world.paths.get(eid);
  if (plan === undefined) return false;
  const { tick, terrain } = world;
  const [x, y] = [Position.x[eid]!, Position.y[eid]!];
  const [toX, toY] = [MoveOrder.x[eid]!, MoveOrder.y[eid]!];
  // Out of the crowd for a moment, or with a climb to finish first, it is not pressing yet.
  const pressed = tick - plan.crowdTick <= MOVEMENT.CROWD_JOSTLE_TICKS;
  const free = pressed && terrain.segmentAdmits(x, y, toX, toY, Position.depth[eid]!);
  if (!free || distanceM < plan.nearestOrderM - 1) {
    plan.nearestOrderM = distanceM;
    plan.nearestOrderTick = tick;
  }
  if (!free || plan.detour.length > 0 || sentAfresh(world, eid)) return false;

  const ra = unitRadiusM(Unit.kind[eid] as UnitKind);
  // One that follows the floor would sink back from the edge of the ground its place is on,
  // so it is given longer to press on until all of it is there.
  const floorM = terrain.floorAt(toX, toY);
  const level =
    DepthOrder.follow[eid] !== 1 ||
    [-ra, ra].every((d) => {
      return terrain.floorAt(x + d, y) === floorM && terrain.floorAt(x, y + d) === floorM;
    });
  const stalls = level ? 1 : MOVEMENT.CROWD_EDGE_STALLS;
  const pressing = tick - plan.nearestOrderTick >= stalls * MOVEMENT.ROUTE_STALL_TICKS;
  const packedM = packAtPlace(world, eid);
  let there = false;
  let beside = false;
  for (let i = 0; i < atPlace.length; i++) {
    const b = atPlace[i]!;
    const rb = unitRadiusM(Unit.kind[b] as UnitKind);
    const share = sharePlace(world, eid, b, ra + rb);
    const onPlace = liesOnPlace(world, eid, b, ra + rb);
    const contactM = ra + rb + MOVEMENT.ARRIVAL_EPSILON_M;
    const touches = Math.hypot(x - Position.x[b]!, y - Position.y[b]!) < contactM;
    if (onPlace && touches && !underWay(b)) {
      // Two alone touch outside the disk they fill when packed.
      beside ||= share && pressing && distanceM <= contactM;
      // Along one it was not sent with it slides on for as long as that brings it nearer, and then
      // looks for the water beside. So it does not go round and round that one.
      const gains = tick - plan.nearestOrderTick <= MOVEMENT.CROWD_JOSTLE_TICKS;
      if (!share && !gains && !plan.leans) plan.held = true;
    }
    // One that lies farther off its place than this hull is not in its way.
    const nearer = Math.hypot(toX - Position.x[b]!, toY - Position.y[b]!) < distanceM;
    if (!share || !nearer || MoveOrder.active[b]) continue;
    if (touches) there = true;
  }
  const ends = beside || (((there && level) || pressing) && distanceM <= packedM);
  if (!ends || liesAtM(world, eid, x, y) === liesAtM(world, eid, toX, toY)) return ends;
  plan.held = true;
  return false;
}

/** Reused across hulls and ticks: who a hull shares its place with, and who else lies on it. */
const atPlace: number[] = [];

/**
 * How far from its place a hull's fleet lies once it is packed about it, with those of its navy
 * that lie there already (`MOVEMENT.CROWD_PACKED`), metres; 0 for a hull sent alone, which has
 * no fleet to lie among. Leaves those no farther off than it is in `atPlace`.
 *
 * Another navy's are in `atPlace` and not in the disk: a hull that stopped farther off for a
 * hidden one on its place would show its player that one (#2547).
 */
function packAtPlace(world: SimWorld, eid: number): number {
  const [x, y] = [MoveOrder.x[eid]!, MoveOrder.y[eid]!];
  const reachM = Math.hypot(x - Position.x[eid]!, y - Position.y[eid]!) + 2 * MAX_UNIT_RADIUS_M;
  const near = world.unitGrid.queryRadius(x, y, reachM, world.separationBuffer);
  const ra = unitRadiusM(Unit.kind[eid] as UnitKind);
  let area = ra * ra;
  let alone = true;
  atPlace.length = 0;
  for (let i = 0; i < near.length; i++) {
    const b = near[i]!;
    if (b === eid || !hasComponent(world, MoveOrder, b) || !hasComponent(world, Position, b))
      continue;
    const rb = unitRadiusM(Unit.kind[b] as UnitKind);
    const share = sharePlace(world, eid, b, ra + rb);
    if (!share && !liesOnPlace(world, eid, b, ra + rb)) continue;
    atPlace.push(b);
    alone &&= !share;
    if (Owner.slot[b] === Owner.slot[eid]) area += rb * rb;
  }
  return alone ? 0 : Math.sqrt(area / MOVEMENT.CROWD_PACKED);
}

/** Whether two hulls of a navy were sent to one point, as one order sends a fleet. */
function wereSentTogether(world: SimWorld, a: number, b: number): boolean {
  const [to, other] = [orderedTo(world, a), orderedTo(world, b)];
  return Owner.slot[a] === Owner.slot[b] && to.x === other.x && to.y === other.y;
}

/**
 * Whether a hull that follows the floor is over other ground than (x, y) is on (#2428).
 *
 * Such a hull lies at the depth of the ground it stops over. A few metres short of a
 * shelf's edge that is the deep beside it, however near its place it is in the plan.
 */
export function offGroundOf(world: SimWorld, eid: number, x: number, y: number): boolean {
  if (!hasComponent(world, DepthOrder, eid) || DepthOrder.follow[eid] !== 1) return false;
  const { terrain } = world;
  return terrain.floorAt(Position.x[eid]!, Position.y[eid]!) !== terrain.floorAt(x, y);
}

/**
 * Whether a move is done: the hull is within `ARRIVAL_EPSILON_M` of its place, and one that
 * follows the floor over its place's ground as well, to which it is carried the last metres
 * (docs/systems-depth.md §2, #2428).
 *
 * Not carried where no way leads there: that move ends beside its place. Nor for longer than
 * a hull at an edge presses on in a crowd, but for the time it climbs or dives, or a current
 * could hold the move open for good. And one whose engine is cut once it has been that near
 * is done where it lies, though its fleet has shoved it off again: it goes nowhere.
 */
function isDone(world: SimWorld, eid: number, distanceM: number, speedMps: number): boolean {
  const near = distanceM <= MOVEMENT.ARRIVAL_EPSILON_M;
  const plan = world.paths.get(eid);
  if (!near) return speedMps === 0 && plan !== undefined && !Number.isNaN(plan.edgeDepthM);
  if (!offGroundOf(world, eid, MoveOrder.x[eid]!, MoveOrder.y[eid]!)) return true;
  if (speedMps === 0) return true;
  if (plan === undefined) return false;
  if (plan.exhausted) return true;
  const depthM = Position.depth[eid]!;
  if (depthM === plan.edgeDepthM) plan.edgeTicks++;
  plan.edgeDepthM = depthM;
  return plan.edgeTicks >= MOVEMENT.CROWD_EDGE_STALLS * MOVEMENT.ROUTE_STALL_TICKS;
}

/**
 * Whether a hull's move ends where the hull is: its search found none to end it at
 * (`goRoundWorks`), or for five minutes more than its way takes it has come no nearer its order
 * (`MOVEMENT.NO_NEARER_TICKS`; docs/systems-depth.md §2, #2547).
 *
 * The second is asked of the clock and not of the searches, since one that slides to and fro
 * beside a building, or is stopped short of the depth its route asks for, makes none. Only once
 * something has put the hull out: one that waits at rock for the ground to open waits on.
 *
 * Not of one that is sent afresh, whose point moves on with what it does.
 */
function givesUp(world: SimWorld, eid: number, speedMps: number): boolean {
  const plan = world.paths.get(eid);
  if (plan === undefined) return false;
  if (plan.ends) return true;
  if (speedMps === 0 || sentAfresh(world, eid)) return false;
  if (++plan.noNearerTicks % MOVEMENT.ROUTE_STALL_TICKS !== 0) return false;
  const leftM = wayLeftM(plan, Position.x[eid]!, Position.y[eid]!);
  plan.mostLeftM = Math.max(plan.mostLeftM, leftM);
  if (leftM < plan.leastLeftM - MOVEMENT.HELD_SPOT_M) {
    plan.leastLeftM = leftM;
    plan.mostLeftM = leftM;
    plan.noNearerTicks = 0;
  }
  const wayTicks = (plan.mostLeftM / speedMps) * SIM.TICK_HZ;
  const putOut = plan.putOutTick !== -Infinity;
  return putOut && plan.noNearerTicks >= MOVEMENT.NO_NEARER_TICKS + wayTicks;
}

/** An attack-move that ended short of its point is over: combat sends a hull back to one left open. */
function endAttackMove(world: SimWorld, eid: number): void {
  if (!hasComponent(world, Posture, eid) || !Posture.engage[eid]) return;
  Posture.engageX[eid] = Position.x[eid]!;
  Posture.engageY[eid] = Position.y[eid]!;
}

export function movementSystem(world: SimWorld): void {
  const dt = world.dt;
  const entities = inSpawnOrder(world, movable(world));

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

    const crowded = crowdedOut(world, eid, distance);
    const stats = statsFor(Unit.kind[eid] as UnitKind);
    const speed = Math.min(stats.speed * speedMultiplier(world, eid), paceOf(world, eid));
    const stops = crowded || givesUp(world, eid, speed);
    if (stops || isDone(world, eid, distance, speed)) {
      const short = stops || distance > MOVEMENT.ARRIVAL_EPSILON_M;
      if (short || offGroundOf(world, eid, MoveOrder.x[eid]!, MoveOrder.y[eid]!)) {
        endAttackMove(world, eid);
      }
      MoveOrder.active[eid] = 0;
      Velocity.x[eid] = 0;
      Velocity.y[eid] = 0;
      const plan = world.paths.get(eid);
      if (plan !== undefined) handBack(world, eid, plan, Position.depth[eid]!);
      world.paths.delete(eid);
      continue;
    }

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
    // On a way round a building its carrier is part of what it goes round.
    if (hasComponent(world, Craft, eid) && world.paths.get(eid)!.detour.length === 0) {
      roundOwnCarrier(world, eid, fromX, fromY);
    }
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
    const toX = fromX + nx * travel;
    const toY = fromY + ny * travel;
    world.terrain.resolveStep(fromX, fromY, toX, toY, Position.depth[eid]!, step);
    keepToLeg(world, eid, toX, toY, step);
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
