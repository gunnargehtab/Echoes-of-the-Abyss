/**
 * Depth system — the vertical half of movement, and the game's commitment clock.
 *
 * docs/systems-depth.md §2 states the rule this system exists to enforce:
 * **descent is fast and deafening, ascent is slow and silent.** That asymmetry
 * is not flavour. It is what makes a deep push a bet rather than a manoeuvre —
 * you announce yourself on the way down and cannot leave in a hurry, so the
 * question "is what's down there worth what it costs to get back" is always on
 * the table (§5).
 *
 * This system owns the travel, and the one rule that turns a move's depth into
 * an order — follow the floor, or hold a depth (`orderDepthAt`). Two
 * consequences are enforced elsewhere, deliberately:
 *   - the *noise* of a descent is applied by the acoustics system, which reads
 *     the `descending` flag written here — SIG is derived state and has exactly
 *     one author;
 *   - the *cost* of arriving below your Pressure Rating is applied by the
 *     pressure system, which was until now unreachable in a normal match:
 *     nothing ever changed a unit's depth after spawn, and spawning is careful
 *     never to place a hull below its rating.
 *
 * Note what is *not* checked here: a unit may be ordered below its Pressure
 * Rating, and the order is accepted. Renting depth you are not rated for is the
 * mechanic, not a mistake to be prevented.
 */

import { hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  crushAttritionPerSecond,
  DEPTH,
  FOLLOW_FLOOR,
  MAX_STRUCTURE_RADIUS_M,
  onTheGround,
  refitSpeedFactor,
  SEPARATION,
  structureStatsFor,
  unitRadiusM,
  type StructureKind,
  type UnitKind,
} from '@echoes/shared';
import {
  DepthOrder,
  MoveOrder,
  Owner,
  Position,
  Posture,
  Pressure,
  SilentRunning,
  Structure,
  Unit,
} from '../components.ts';
import type { SimWorld } from '../world.ts';
import { wayAdmits } from '../detour.ts';
import { targetOf } from './chase.ts';
import { footLineM, roofLineM } from './separation.ts';

// Hulls only: `spawnUnit` is the one place a DepthOrder is added, and every
// hull it spawns has an Owner, which is what the Drive Refit is looked up by.
const diving = defineQuery([Position, DepthOrder]);

/**
 * The navy's Drive Refit on the vertical (docs/systems-progression.md §2):
 * "+10% speed, descent and ascent rates included". One integer compare until
 * somebody has bought a refit, as on the horizontal in `movementSystem`.
 */
function driveFactor(world: SimWorld, eid: number): number {
  return world.refits.size === 0 ? 1 : refitSpeedFactor(world.refits.get(Owner.slot[eid]!));
}

export function depthSystem(world: SimWorld): void {
  const dt = world.dt;
  const entities = diving(world);

  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;

    // The standing order retargets before the travel below reads the order,
    // so a follow leg moves on the same tick the ground changed under it.
    if (DepthOrder.follow[eid] === 1) followTheFloor(world, eid);

    const wasAtM = Position.depth[eid]!;

    // On volumetric ground a route may hold the hull at a depth of its own for
    // a leg (docs/free-water-slice.md §9). It is travelled here, at the same
    // rates and with the same `descending` flag, so a route's dive is exactly
    // as loud as an ordered one; the order's own target is left alone, and the
    // route's final leg hands the hull back to it.
    if (world.volumetricRoutes) {
      const routeM = routeDepthOf(world, eid);
      if (!Number.isNaN(routeM)) {
        travelTo(world, eid, dt, wasAtM, routeM);
        continue;
      }
    }

    if (!DepthOrder.active[eid]) {
      DepthOrder.descending[eid] = 0;
      holdAgainstGround(world, eid, dt, wasAtM);
      continue;
    }

    const current = wasAtM;
    const remaining = DepthOrder.targetM[eid]! - current;

    if (Math.abs(remaining) <= DEPTH.ARRIVAL_EPSILON_M) {
      // Snap rather than drift: an order that has arrived should leave the hull
      // at exactly the depth asked for, not epsilon short of it forever.
      Position.depth[eid] = DepthOrder.targetM[eid]!;
      DepthOrder.active[eid] = 0;
      DepthOrder.descending[eid] = 0;
      holdAgainstGround(world, eid, dt, wasAtM);
      continue;
    }

    const descending = remaining > 0;
    const rate =
      (descending ? DEPTH.DESCENT_RATE_MPS : DEPTH.ASCENT_RATE_MPS) * driveFactor(world, eid);
    // Never overshoot within a single step.
    const step = Math.min(rate * dt, Math.abs(remaining));

    Position.depth[eid] = current + (descending ? step : -step);
    DepthOrder.descending[eid] = descending ? 1 : 0;
    holdAgainstGround(world, eid, dt, wasAtM);
  }
}

/** The depth a volumetric route holds this hull at now, or NaN for none. */
function routeDepthOf(world: SimWorld, eid: number): number {
  if (!MoveOrder.active[eid]) return NaN;
  return world.paths.get(eid)?.routeDepthM ?? NaN;
}

/**
 * A route's leg: travel toward `toM` without touching the order. A dive breaks
 * Silent Running as an ordered one does (`setDepthTarget`), since the descent
 * is the noise whoever chose it; a climb keeps its silence.
 */
function travelTo(world: SimWorld, eid: number, dt: number, wasAtM: number, toM: number): void {
  const remaining = toM - wasAtM;
  if (Math.abs(remaining) <= DEPTH.ARRIVAL_EPSILON_M) {
    Position.depth[eid] = toM;
    DepthOrder.descending[eid] = 0;
  } else {
    const descending = remaining > 0;
    const rate =
      (descending ? DEPTH.DESCENT_RATE_MPS : DEPTH.ASCENT_RATE_MPS) * driveFactor(world, eid);
    const step = Math.min(rate * dt, Math.abs(remaining));
    Position.depth[eid] = wasAtM + (descending ? step : -step);
    if (descending) breakSilence(world, eid);
    DepthOrder.descending[eid] = descending ? 1 : 0;
  }
  holdAgainstGround(world, eid, dt, wasAtM);
}

/**
 * The silence a dive ends as it begins, whoever chose the dive: an ordered one, the floor's, a
 * route's, or a carrier's a hull is boarding. An order ends the silence it found, and once: one
 * click over terraced ground is a dive at every drop, and a silence asked for since the click
 * is the newer instruction (`DepthOrder.breaksSilence`, #2573). It buys nothing by it, since a
 * descent is loud whatever the posture (`acousticsSystem`). The harvest loop never asks: its
 * descents are as loud and leave the posture as it was.
 */
export function breakSilence(world: SimWorld, eid: number): void {
  if (DepthOrder.breaksSilence[eid] !== 1) return;
  DepthOrder.breaksSilence[eid] = 0;
  if (hasComponent(world, SilentRunning, eid)) SilentRunning.active[eid] = 0;
}

/**
 * The depth half of a move — docs/systems-depth.md §2, "Steering along the
 * ground" (#1132).
 *
 * A move carries a depth, and the one question here is whether that depth is
 * on the ground. Within `FOLLOW_FLOOR.ENGAGE_WITHIN_M` of the floor at the
 * order's point — the floor read no deeper than `DEPTH.MAX_M`, since that is
 * as deep as a click there can order — the move follows the floor. Anywhere
 * else it holds the depth it was given, and following ends.
 *
 * One function for both places a move gets its depth: `Match` as the order is
 * given, and the order queue as a leg begins. So a queued leg is decided by
 * the rule an immediate one is, against the ground as it stands when the leg
 * starts. Validation is the caller's: `depthM` is finite and inside the map.
 */
export function orderDepthAt(
  world: SimWorld,
  eid: number,
  x: number,
  y: number,
  depthM: number,
  fixedDepth = false
): void {
  if (!hasComponent(world, DepthOrder, eid)) return;
  if (fixedDepth || !onTheGround(world.terrain.floorAt(x, y), depthM)) {
    setDepthTarget(world, eid, depthM);
    return;
  }
  // Already following: the leg in flight is the mode's own, and dropping it
  // would stall the descent for a tick every time a walk is re-given.
  if (DepthOrder.follow[eid] === 1) return;
  DepthOrder.follow[eid] = 1;
  // A leg that is not the mode's is dropped. The mode retargets only past the
  // arrival epsilon, so a dive under way to some other depth would otherwise
  // run on until the hull had drifted that far — a few ticks, but a few ticks
  // descending are a few ticks at a dive's SIG, for a dive nobody now wants.
  DepthOrder.active[eid] = 0;
  DepthOrder.descending[eid] = 0;
}

/** A numeric destination is refused, never moved into a neighbouring column. */
export function fixedDepthFits(world: SimWorld, x: number, y: number, depth?: number): boolean {
  const terrain = world.terrain;
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= 0 &&
    y >= 0 &&
    x < terrain.widthM &&
    y < terrain.heightM &&
    depth !== undefined &&
    Number.isFinite(depth) &&
    depth >= DEPTH.MIN_M &&
    depth <= DEPTH.MAX_M &&
    terrain.ceilingAt(x, y) < terrain.floorAt(x, y) &&
    terrain.admits(x, y, depth)
  );
}

/**
 * A depth of the hull's own: go to `depthM` and hold it. It ends
 * floor-following, because the newer instruction is the player's current mind
 * (docs/systems-depth.md §2). A dive is not something done quietly, for the
 * reason a ping is not — the descent itself is the noise — so ordering one
 * breaks Silent Running (`breakSilence`); a climb keeps its silence.
 */
export function setDepthTarget(world: SimWorld, eid: number, depthM: number): void {
  DepthOrder.targetM[eid] = depthM;
  DepthOrder.active[eid] = 1;
  DepthOrder.follow[eid] = 0;
  if (depthM > Position.depth[eid]!) breakSilence(world, eid);
}

/**
 * End floor-following for a task that keeps a depth of its own: an attack,
 * which chases at the depth the hull is on, and a harvest, whose loop orders
 * its own legs (docs/systems-depth.md §2). The leg in flight is kept, so the
 * hull finishes the climb or descent it is on and holds there rather than
 * hanging wherever the order caught it.
 */
export function leaveFloor(world: SimWorld, eid: number): void {
  if (hasComponent(world, DepthOrder, eid)) DepthOrder.follow[eid] = 0;
}

/**
 * The standing half of docs/systems-depth.md §2, "Steering along the ground":
 * hold the hull a fixed clearance above whatever ground is under it — and,
 * under way, the ground one cell ahead toward where it is steering, so it
 * rises before an edge (#1193), and on a level route only towards the depth its
 * order's own ground asks for (#2385) — by rewriting its depth order each tick and
 * letting the ordinary travel below do the moving — same rates, same
 * `descending` flag, and therefore exactly a dive's loudness when the ground
 * falls away.
 *
 * Two rules from the doc, enforced here because this is the only writer:
 *
 * - **Ground below the hull's rating is not followed, and disengages the mode**
 *   once the hull is no longer on its way (`underWay`). A standing order
 *   that rode into crush attrition would be the seabed spending the player's
 *   hull on their behalf — the exact thing this file's other half exists to
 *   prevent. The hull holds its depth and the mode switches off; the payload
 *   flag disappearing is how the card says why it stopped.
 * - **A follow descent is a dive.** It breaks Silent Running the way an
 *   ordered dive does (`breakSilence`), because the move onto the ground was
 *   the player's commitment and its dives are exactly as loud as dives are.
 *
 * In a roofed passage the clearance may not fit; the hull holds at the
 * ceiling rather than above it, because above it is rock. And it never goes
 * deeper than `DEPTH.MAX_M`, the line a depth order stops at.
 */
function followTheFloor(world: SimWorld, eid: number): void {
  const terrain = world.terrain;
  const x = Position.x[eid]!;
  const y = Position.y[eid]!;
  const ceiling = terrain.ceilingAt(x, y);
  let hold = terrain.floorAt(x, y) - FOLLOW_FLOOR.CLEARANCE_M;

  // Read the ground ahead too (#1193). Movement refuses a step onto ground
  // shallower than the hull, and terrain only lifts a hull already over such
  // ground, so a follower holding the clearance in a pit was stopped at its
  // edge for good — "up for free" never came. Holding the clearance over the
  // shallower of this cell and the next one toward where the hull is steering
  // lets it rise before the edge instead, which is the promise.
  //
  // Toward the steering point, not the order: the next waypoint of a route
  // built at this depth, else the order once the waypoints run out (which is
  // where `steerPoint` aims too, so a route sealed at a pit's edge still looks
  // over the rim). Reading the straight line to the order instead made a hull
  // routed round a ridge rise beside it and dive back, loud, over ground it
  // never crossed. Only water counts, and at its own ceiling: rock ahead is
  // ground no clearance fits over, and a roof ahead is held under, not over.
  if (MoveOrder.active[eid]) {
    let tx = MoveOrder.x[eid]!;
    let ty = MoveOrder.y[eid]!;
    const plan = world.paths.get(eid);
    if (plan !== undefined && plan.index < plan.waypoints.length >> 1) {
      tx = plan.waypoints[2 * plan.index]!;
      ty = plan.waypoints[2 * plan.index + 1]!;
    }
    const dx = tx - x;
    const dy = ty - y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0) {
      const step = Math.min(terrain.cellM, distance);
      const ax = x + (dx / distance) * step;
      const ay = y + (dy / distance) * step;
      const aheadFloor = terrain.floorAt(ax, ay);
      const aheadCeiling = terrain.ceilingAt(ax, ay);
      const depthM = Position.depth[eid]!;
      const level =
        !world.volumetricRoutes && plan !== undefined && !plan.exhausted && !plan.throughDepths;
      // Ground that refused the hull at the depth its level route was made for is not on the
      // route, but the corner of a wall it goes round (#2385). What it has sunk under since is,
      // and it rises.
      const corner = level && aheadFloor < plan!.depthM;
      if (aheadCeiling < aheadFloor && !corner) {
        hold = Math.min(hold, Math.max(aheadCeiling, aheadFloor - FOLLOW_FLOOR.CLEARANCE_M));
      }
      // On such a route a hull goes one way alone, to the depth its order's ground asks for:
      // it neither dives where it would have to climb out again, nor climbs, while the ground
      // lets it by, where it would have to dive again. Each dive is loud, and between floors
      // closer together than the clearance the two never ended.
      if (level) {
        const endM =
          terrain.floorAt(MoveOrder.x[eid]!, MoveOrder.y[eid]!) - FOLLOW_FLOOR.CLEARANCE_M;
        const fitsM = Math.min(terrain.floorAt(x, y), corner ? Infinity : aheadFloor);
        if (endM < depthM) hold = Math.min(hold, depthM);
        else if (fitsM >= depthM) hold = Math.min(Math.max(hold, depthM), endM);
      }
    }
    // A route that climbs and dives says the depth each leg of it needs (#2409).
    if (plan !== undefined && !Number.isNaN(plan.routeDepthM)) hold = plan.routeDepthM;
    // On any other a way round something is one at the depth it was found at. Out over the deep
    // beside a shelf a hull sank on it, and the rest of it, over the shelf, was shut (#2547). But
    // one that attacks sinks where the rest has water for that: it has to come down to fire.
    else if (!world.volumetricRoutes && plan !== undefined && plan.detour.length > 0) {
      const sinks = targetOf(world, eid) !== 0 && wayAdmits(terrain, plan.detour, x, y, hold);
      if (!sinks) hold = Math.min(hold, Position.depth[eid]!);
    }
  }

  // Never deeper than a depth order may go (#1179): the mode follows ground
  // the player could have ordered the hull to, and ground below `DEPTH.MAX_M`
  // is ground no order reaches, so the hull holds there, still following, as
  // a depth order to that line would.
  const target = Math.max(ceiling, Math.min(hold, DEPTH.MAX_M));

  if (hasComponent(world, Pressure, eid)) {
    const rating = Pressure.rating[eid]! + Pressure.bonus[eid]!;
    // A climb is let through: rising never costs crush.
    const climbs = target < Position.depth[eid]! - DEPTH.ARRIVAL_EPSILON_M;
    if (!climbs && crushAttritionPerSecond(rating, target) > 0) {
      DepthOrder.active[eid] = 0;
      if (!underWay(world, eid)) DepthOrder.follow[eid] = 0;
      return;
    }
  }

  // Retarget only past the arrival epsilon: the travel below snaps and clears
  // `active` on arrival, and re-arming it every tick for a station the hull
  // already keeps would flicker the order in the player's own payload. A climb or a dive
  // begun for ground that no longer asks for it ends here, though, and not at its old end: a
  // hull let by at its place's depth climbed on past it and had to dive back (#2385).
  if (Math.abs(target - Position.depth[eid]!) <= DEPTH.ARRIVAL_EPSILON_M) {
    if (DepthOrder.active[eid] === 1) DepthOrder.targetM[eid] = target;
    return;
  }

  DepthOrder.targetM[eid] = target;
  DepthOrder.active[eid] = 1;
  if (target > Position.depth[eid]!) breakSilence(world, eid);
}

/**
 * Whether a hull is on its way somewhere: moving, stopped to fight on an attack-move, or held
 * by a mission. Over ground too deep for it such a hull holds its depth and still follows
 * (#2419). Stood down for good there, it came to the foot of the next terrace a metre under
 * the edge, climbed no more, and kept its order for ever.
 */
function underWay(world: SimWorld, eid: number): boolean {
  if (MoveOrder.active[eid] === 1 || world.movementHeld.has(eid)) return true;
  return hasComponent(world, Posture, eid) && Posture.engage[eid] === 1;
}

/**
 * The seabed's veto: **terrain may raise a hull, never lower one**
 * (docs/systems-depth.md §2).
 *
 * Runs whether or not the hull is under a depth order, because it is not
 * always the hull that moved — hazard knockback writes positions outright and
 * can put a hull over ground shallower than it is (separation used to as well,
 * and now steps through `resolveStep` like movement does).
 *
 * `DepthOrder.targetM` is deliberately left alone. The order is not cancelled
 * and not rewritten; the ground simply holds the hull above where it asked to
 * be, and lets it carry on down when the ground falls away. That keeps a
 * single author for that field — `harvest.ts` is the other writer — and it is
 * what makes an order across a plateau into a detour rather than a refusal.
 *
 * It lifts and never dives. Ascent is the slow, silent direction, so terrain
 * lifting a hull spends its time and nothing else; a descent is loud and, past
 * a hull's Pressure Rating, fatal — so the ground must never be able to spend
 * that on the player's behalf. A passage roofed below the depth a hull holds is
 * therefore enterable only by someone who chose to dive into it.
 */
function holdAgainstGround(world: SimWorld, eid: number, dt: number, wasAtM: number): void {
  if (world.volumetric) holdOffWorks(world, eid, wasAtM);
  holdUnderRoof(world, eid, wasAtM);
  const depth = Position.depth[eid]!;
  const floor = world.terrain.floorAt(Position.x[eid]!, Position.y[eid]!);
  if (depth <= floor) return;

  // A ceiling on this tick's depth, not a correction applied after the fact.
  // Lifting *after* the order had already dived would just be a tug of war the
  // order wins 45 m/s to 15: the hull would sink through the seabed at the
  // difference. So the ground caps where the hull may end up.
  //
  // The cap is the shallower of the floor and one ascent step above where the
  // hull started. For a hull the order is trying to push through the seabed
  // that is the floor itself, which stops it dead. For a hull that was already
  // too deep — hazard knockback writes positions without asking —
  // it is a steady rise at the hull's own ascent rate, a Drive Refit's
  // included, rather than a jump, because a hull teleporting 2 km upward is
  // not something a player can be asked to read.
  const cap = Math.max(floor, wasAtM - DEPTH.ASCENT_RATE_MPS * driveFactor(world, eid) * dt);
  if (depth > cap) Position.depth[eid] = cap;

  // Held is not descending. SIG has exactly one author and it reads this flag;
  // a hull pressed against the seabed is not blowing ballast, and should not
  // sound like it is.
  if (Position.depth[eid]! <= wasAtM) DepthOrder.descending[eid] = 0;
}

/**
 * The roof's half of the same veto: **a roof holds a climb** (docs/systems-depth.md
 * §2, #1334). A hull fits only between the ceiling and the floor (§1), so one
 * rising under a roof stops at the ceiling, and its order, left alone as the
 * seabed leaves it, carries it on up once it is out from under the roof. It
 * used to rise straight through into the rock, where `resolveStep` lets a hull
 * step anywhere so that closing ground cannot entomb it — and a tunnel could
 * be left through its roof.
 *
 * Only a hull that started the tick in the water is held. One already inside
 * the rock, because a span closed over it, stays where it is: holding it would
 * mean pushing it down to the water below, and terrain never lowers a hull.
 */
function holdUnderRoof(world: SimWorld, eid: number, wasAtM: number): void {
  const ceiling = world.terrain.ceilingAt(Position.x[eid]!, Position.y[eid]!);
  if (Position.depth[eid]! < ceiling && wasAtM >= ceiling) Position.depth[eid] = ceiling;
}

/** Clear of a line by more than a depth's own rounding, metres: `Position.depth` is an f32. */
const OFF_WORK_M = 0.01;

/**
 * A work's half of it, on volumetric ground alone (docs/systems-depth.md §2,
 * #2370): **a work holds a hull in depth as rock does.** One under its foot
 * climbs no higher than the foot leaves it, and one over its roof sinks no
 * lower, for as long as it is in the footprint; its order is left alone and
 * carries it on once it is out. It used to rise into the work, and separation
 * then put it out sideways in one tick.
 *
 * In the footprint, and not at its edge: a hauler waiting beside its depot
 * steers at the depot's centre, so it is a step inside when this runs and is
 * put back a moment later. Held there it would never rise to the depot. A step
 * is what separation eases a hull by in a tick.
 *
 * Read off the grid separation built last tick, so a work raised since is met a
 * tick late, as every other correction meets it. Asked only on the tick a hull
 * meets the foot or the roof of some work on the map: a crowd changing depth
 * would otherwise walk the grid whole every tick, on the 60 Hz step's budget.
 */
function holdOffWorks(world: SimWorld, eid: number, wasAtM: number): void {
  const ra = unitRadiusM(Unit.kind[eid] as UnitKind);
  if (!meetsWorkLevel(world.workLevels, ra, wasAtM, Position.depth[eid]!)) return;
  const grid = world.structureGrid;
  const probed = grid.cellsVisited;
  const near = grid.queryRadius(
    Position.x[eid]!,
    Position.y[eid]!,
    ra + MAX_STRUCTURE_RADIUS_M,
    world.separationBuffer
  );
  world.stepWork.separationCells += grid.cellsVisited - probed;
  for (let i = 0; i < near.length; i++) {
    const s = near[i]!;
    if (!hasComponent(world, Structure, s)) continue;
    const stats = structureStatsFor(Structure.kind[s] as StructureKind);
    const dx = Position.x[eid]! - Position.x[s]!;
    const dy = Position.y[eid]! - Position.y[s]!;
    const withinM = ra + stats.radiusM - SEPARATION.EASE_OUT_MPS * world.dt;
    world.stepWork.separationPairs++;
    if (dx * dx + dy * dy >= withinM * withinM) continue;
    const foot = footLineM(ra, Position.depth[s]!);
    const roof = roofLineM(ra, Position.depth[s]!, stats.heightM);
    if (wasAtM >= foot && Position.depth[eid]! < foot) Position.depth[eid] = foot + OFF_WORK_M;
    else if (wasAtM <= roof && Position.depth[eid]! > roof) Position.depth[eid] = roof - OFF_WORK_M;
    else continue;
    // Pressed against it is not diving, as against the seabed (below).
    if (Position.depth[eid]! <= wasAtM + OFF_WORK_M) DepthOrder.descending[eid] = 0;
  }
}

/** Whether going from `wasAtM` to `depthM` meets the foot or the roof of a work at any of `levels`. */
function meetsWorkLevel(levels: number[], ra: number, wasAtM: number, depthM: number): boolean {
  if (depthM === wasAtM) return false;
  for (let i = 0; i < levels.length; i += 2) {
    const foot = footLineM(ra, levels[i]!);
    if (wasAtM >= foot && depthM < foot) return true;
    const roof = roofLineM(ra, levels[i]!, levels[i + 1]!);
    if (wasAtM <= roof && depthM > roof) return true;
  }
  return false;
}
