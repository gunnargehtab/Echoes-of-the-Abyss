/**
 * Separation — hulls stop occupying the same water.
 *
 * Movement steers every unit straight at its order, which meant a fleet under
 * one move order collapsed into a single point. That was never only cosmetic:
 * **a stack of six hulls at one coordinate is one acoustic position**, so it
 * distorted the spatial hash, the detection pass, and every judgement a player
 * made about how large a contact was. Formation is information in this game.
 *
 * Deliberately steering rather than physics. There is no momentum, no
 * restitution and no solver — overlapping hulls are pushed apart along the
 * axis between them, a fraction of the overlap per tick. Against a parked hull
 * only the mover yields, as a craft does against its own carrier. The result reads as
 * a fleet keeping station, which is all the design asks for, and it cannot
 * inject energy into the simulation the way an impulse model can.
 *
 * This runs on the 60 Hz budget, unlike detection which has its own 2 ms at
 * 5 Hz — so it reuses the existing SpatialHash rather than comparing all
 * pairs, and does no square roots on pairs that are not actually overlapping.
 */

import { hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  DEPTH_VISUAL_M_PER_M,
  MAX_STRUCTURE_RADIUS_M,
  MAX_UNIT_RADIUS_M,
  MOVEMENT,
  SEPARATION,
  structureStatsFor,
  unitRadiusM,
  type StructureKind,
  type UnitKind,
} from '@echoes/shared';
import {
  Craft,
  DepthOrder,
  Embarking,
  MoveOrder,
  Owner,
  Position,
  Posture,
  Structure,
  Unit,
  Velocity,
  Weapon,
} from '../components.ts';
import { localIdOf, type SimWorld } from '../world.ts';
import type { PathPlan } from '../pathfinding.ts';
import type { Terrain } from '../terrain.ts';

const movable = defineQuery([Position, Unit]);
const blockers = defineQuery([Position, Structure]);

export function separationSystem(world: SimWorld): void {
  const units = movable(world);
  if (units.length === 0) return;

  // Both grids' probe counters are zeroed here rather than by the grids
  // themselves: a grid has no idea what a tick is, and the pair below is read
  // back into `world.stepWork` at the end of the system.
  world.unitGrid.cellsVisited = 0;
  world.structureGrid.cellsVisited = 0;

  // The pair guard belongs to the pair pass, not to the system. It used to
  // guard both, so a player down to a single hull got no structure correction
  // at all: order that hull onto your own refinery and it sat inside the
  // footprint until you built a second one.
  if (units.length > 1) separateHulls(world, units);
  separateFromStructures(world, units);

  world.stepWork.separationCells += world.unitGrid.cellsVisited + world.structureGrid.cellsVisited;
}

/** Reused across hulls and ticks: `resolveStep` writes here rather than allocating. */
const settled = { x: 0, y: 0 };

/**
 * Land a correction where the ground allows it.
 *
 * Separation used to write positions outright, and the depth system was left
 * to lift whatever a shove had put over shallower ground. That was a slow
 * loophole while hulls only ever met walls head-on; routing (#431) parks a
 * refused hull at the *corner* nearest its order, and a crowd of escorts
 * shoving it there can push it across the corner into ground it does not
 * fit — after which `resolveStep`'s inside-ground clause lets it drive on
 * through the rock it was pushed into, toward wherever it was sent. A push is
 * a step like any other now: it slides along ground it cannot enter and the
 * map edge alike, and a hull is only ever inside ground the ground closed
 * over it.
 */
function settle(terrain: Terrain, eid: number, toX: number, toY: number): void {
  terrain.resolveStep(Position.x[eid]!, Position.y[eid]!, toX, toY, Position.depth[eid]!, settled);
  Position.x[eid] = settled.x;
  Position.y[eid] = settled.y;
}

function separateHulls(world: SimWorld, units: ArrayLike<number>): void {
  const grid = world.unitGrid;

  grid.clear();
  for (let i = 0; i < units.length; i++) {
    const eid = units[i]!;
    grid.insert(eid, Position.x[eid]!, Position.y[eid]!);
  }

  // Resolve the moving formation first. Otherwise the tail can push its
  // leader back into a parked hull after that pair was already settled.
  separatePairs(world, units, true);
  separatePairs(world, units, false);
}

function separatePairs(world: SimWorld, units: ArrayLike<number>, movingA: boolean): void {
  const { terrain, volumetric, unitGrid: grid, separationBuffer: buffer } = world;
  for (let i = 0; i < units.length; i++) {
    const a = units[i]!;
    if (underWay(a) !== movingA) continue;
    const ra = unitRadiusM(Unit.kind[a] as UnitKind);
    const spawnedA = localIdOf(world, a) ?? -1;

    const neighbours = grid.queryRadius(
      Position.x[a]!,
      Position.y[a]!,
      ra + MAX_UNIT_RADIUS_M,
      buffer
    );

    for (let j = 0; j < neighbours.length; j++) {
      const b = neighbours[j]!;
      // Each pair is resolved once, by the parked hull or, on a tie, the hull spawned first.
      // Without this the pair would be pushed apart twice per tick, at
      // double the intended stiffness. Spawned first, not lower id (#1279):
      // the hull that resolves a pair is the order corrections land in, and
      // on recycled ids the lower id is whichever was freed first.
      const movingB = underWay(b);
      if (movingA && !movingB) continue;
      if (movingA === movingB) {
        const spawnedB = localIdOf(world, b) ?? -1;
        if (spawnedB < spawnedA || (spawnedB === spawnedA && b <= a)) continue;
      }

      // Both positions are re-read per pair rather than hoisted. A hull in a
      // crowd is corrected once per overlapping neighbour, and each correction
      // has to start from where the previous one left it: computed from a
      // stale position, every write but the last is simply discarded, so a
      // hull overlapping three neighbours separated from exactly one of them.
      const ax = Position.x[a]!;
      const ay = Position.y[a]!;
      const bx = Position.x[b]!;
      const by = Position.y[b]!;
      const dx = bx - ax;
      const dy = by - ay;
      const minD = ra + unitRadiusM(Unit.kind[b] as UnitKind);
      const d2 = dx * dx + dy * dy;
      // On volumetric ground the pair is two spheres as the view draws them
      // (docs/free-water-slice.md §9): models at full scale over a column at
      // DEPTH_VISUAL_M_PER_M, so their depth apart counts at that scale and a
      // hull may hold station over another once it is drawn clear of it. The
      // owner chose this on #1754, as for a structure's roof. Zero elsewhere,
      // which leaves the planar test exactly as it was.
      const dz = volumetric ? (Position.depth[b]! - Position.depth[a]!) * DEPTH_VISUAL_M_PER_M : 0;
      world.stepWork.separationPairs++;
      if (d2 + dz * dz >= minD * minD) continue;
      // The push stays in the plan, so depth keeps one owner (depthSystem, with
      // its rates and its noise): the plan distance that clears the pair at
      // this depth difference, which is the radii when they share a depth.
      const clearD = dz === 0 ? minD : Math.sqrt(minD * minD - dz * dz);

      let nx: number;
      let ny: number;
      let overlap: number;
      if (d2 < SEPARATION.COINCIDENT_EPSILON_M * SEPARATION.COINCIDENT_EPSILON_M) {
        // Exactly stacked — spawned on the same spot, or pushed there. There
        // is no axis to separate along, so pick one from the ids.
        //
        // Match-local ids, never the bitecs entity ids: those count from
        // wherever the process happens to be, so the same match replayed in a
        // fresh process picks different axes and every hull in the stack ends
        // up somewhere else. The state hash and the fauna sense stagger were
        // both bitten by this (world.ts, stateHash.ts); a tie-break is the
        // quietest place for it to hide, since only a stacked crowd reaches it.
        const la = localIdOf(world, a) ?? 0;
        const lb = localIdOf(world, b) ?? 0;
        const angle = ((la * 2654435761 + lb) % 628) / 100;
        nx = Math.cos(angle);
        ny = Math.sin(angle);
        overlap = clearD;
      } else {
        const d = Math.sqrt(d2);
        nx = dx / d;
        ny = dy / d;
        overlap = clearD - d;
      }

      // A craft and the carrier that launched it: the carrier does not move.
      // Split evenly, a craft driving into its carrier shoved it along the
      // craft's course — into the gun it was a kilometre from (#863;
      // docs/systems-combat.md §15). `movementSystem` steers a craft round its
      // own carrier; this is the half that holds when the carrier is the one
      // under way. The craft is put clear in one step, a structure's rule and
      // for its reason: only one of the pair moves, so there is nothing to
      // oscillate against.
      const craft = ownCraftOf(world, a, b);
      if (craft === b) {
        settle(terrain, b, bx + nx * overlap, by + ny * overlap);
        notePutOut(world, b, false);
        continue;
      }
      if (craft === a) {
        settle(terrain, a, ax - nx * overlap, ay - ny * overlap);
        notePutOut(world, a, false);
        continue;
      }

      const share = sharePlace(a, b, minD);
      if (share || liesOnPlace(a, b, minD)) noteCrowd(world, a);
      if (share || liesOnPlace(b, a, minD)) noteCrowd(world, b);
      noteHull(world, a, b, clearD);
      noteHull(world, b, a, clearD);
      // One that no search found a way for is given room by whoever is in its way, at rest or
      // not: shut in by its own parked fleet, a hull could not leave it (#2547).
      const leansA = leansOn(world, a, b);
      const leansB = leansOn(world, b, a);
      const leans = leansA || leansB;

      // Splitting the correction to a step carries a parked hull along for
      // the whole voyage. Leave the step to the hull that took it. Two at
      // rest still have to unstack after a launch or a change of depth.
      if (!movingA && movingB && !leans) {
        // What it has entered since its last tick is taken back whole. What it lay in before
        // that it leaves at its ease: put clear at once, a hull launched on another sprang
        // 104 m in a tick (#2547).
        const { fromX, fromY } = world.paths.get(b) ?? { fromX: bx, fromY: by };
        const layInM = clearD - Math.hypot(fromX - ax, fromY - ay);
        const outM = overlap - Math.max(0, layInM - SEPARATION.EASE_OUT_MPS * world.dt);
        if (outM > 0) settle(terrain, b, bx + nx * outM, by + ny * outM);
        if (orderBeyond(b, ax, ay, clearD)) slideOffAxis(world, b, ax, ay);
        continue;
      }

      // On separate courses each gives up only the part of its step into
      // the other. An overtaken hull contributes nothing; head-on, the two
      // slides break the tie on opposite sides of the line of centres.
      if (movingA && !share && !leans) {
        const intoA = Math.max(0, Velocity.x[a]! * nx + Velocity.y[a]! * ny);
        const intoB = Math.max(0, -Velocity.x[b]! * nx - Velocity.y[b]! * ny);
        const closing = intoA + intoB;
        if (closing > 0) {
          const perSpeed = Math.min(world.dt, overlap / closing);
          if (intoA > 0) {
            settle(terrain, a, ax - nx * intoA * perSpeed, ay - ny * intoA * perSpeed);
            if (orderBeyond(a, bx, by, clearD)) slideOffAxis(world, a, bx, by);
          }
          if (intoB > 0) {
            settle(terrain, b, bx + nx * intoB * perSpeed, by + ny * intoB * perSpeed);
            if (orderBeyond(b, ax, ay, clearD)) slideOffAxis(world, b, ax, ay);
          }
          overlap -= closing * perSpeed;
          if (overlap <= 0) continue;
        }
      }
      const push = overlap * SEPARATION.STIFFNESS * 0.5;
      settle(terrain, a, Position.x[a]! - nx * push, Position.y[a]! - ny * push);
      settle(terrain, b, Position.x[b]! + nx * push, Position.y[b]! + ny * push);
      // And goes round them as they make it, or it would take the first along on its course.
      if (leansA && orderBeyond(a, Position.x[b]!, Position.y[b]!, clearD)) {
        slideOffAxis(world, a, Position.x[b]!, Position.y[b]!);
      }
      if (leansB && orderBeyond(b, Position.x[a]!, Position.y[a]!, clearD)) {
        slideOffAxis(world, b, Position.x[a]!, Position.y[a]!);
      }
    }
  }
}

/** An order with the engine cut is not a step. */
export function underWay(eid: number): boolean {
  return Velocity.x[eid] !== 0 || Velocity.y[eid] !== 0;
}

/**
 * Whether a hull is in the way for now: at rest, or under way and held at one spot by others
 * for a second (`PathPlan.spotTick`). A jam of hulls that all press on is one no search sees
 * a way out of only if it sees the jam (#2547).
 */
function stands(world: SimWorld, eid: number): boolean {
  if (!underWay(eid)) return true;
  const plan = world.paths.get(eid);
  return plan !== undefined && world.tick - plan.spotTick >= MOVEMENT.ROUTE_STALL_TICKS;
}

/**
 * Whether hull `eid` leans on `other` for room (`PathPlan.leans`). Never on the hull it was
 * sent to, which it is there to come alongside: a transport it boards, a target.
 */
function leansOn(world: SimWorld, eid: number, other: number): boolean {
  if (!MoveOrder.active[eid] || world.paths.get(eid)?.leans !== true) return false;
  if (hasComponent(world, Embarking, eid) && Embarking.carrier[eid] === other) return false;
  return !hasComponent(world, Weapon, eid) || Weapon.orderedTargetEid[eid] !== other;
}

/**
 * Tell a hull's route that another put it out this tick. Where that one has come to lie on the
 * next turn of its way round, it looks for another: sent on to a turn under a hull it goes
 * round and round that hull, at the slowest slide there is (#2547).
 */
function noteHull(world: SimWorld, eid: number, other: number, keepM: number): void {
  const plan = MoveOrder.active[eid] ? world.paths.get(eid) : undefined;
  if (plan === undefined) return;
  plan.putOutTick = world.tick;
  if (!stands(world, other)) return;
  noteMet(plan, eid, other, keepM, true);
  const { detour } = plan;
  if (detour.length === 0) return;
  const offM = Math.hypot(detour[0]! - Position.x[other]!, detour[1]! - Position.y[other]!);
  if (offM < keepM) plan.held = true;
}

/**
 * Remember something of another navy's that a hull has run into on this order, where it lay
 * (`PathPlan.met`). Its player may not have heard what lies farther on, and a way round it
 * would show them (#2547). Kept to the end of the order: of two that hold a hull by turns, a
 * search that had forgotten the first led back to it.
 */
function noteMet(plan: PathPlan, eid: number, other: number, keepM: number, isHull: boolean): void {
  if (Owner.slot[eid] === Owner.slot[other]) return;
  const { met } = plan;
  const x = Position.x[other]!;
  const y = Position.y[other]!;
  let at = 0;
  while (at < met.length && Math.hypot(met[at]! - x, met[at + 1]! - y) > MOVEMENT.HELD_SPOT_M) {
    at += 4;
  }
  met[at] = x;
  met[at + 1] = y;
  met[at + 2] = keepM;
  met[at + 3] = isHull ? 1 : 0;
}

/**
 * Whether two hulls of a navy were sent to places nearer each other than they can lie, so
 * that no more than one of them gets to its own (#2400). A hull that has got there keeps
 * the place it was sent to.
 */
export function sharePlace(a: number, b: number, minD: number): boolean {
  if (Owner.slot[a] !== Owner.slot[b]) return false;
  const dx = MoveOrder.x[a]! - MoveOrder.x[b]!;
  const dy = MoveOrder.y[a]! - MoveOrder.y[b]!;
  return dx * dx + dy * dy < minD * minD;
}

/**
 * Whether hull `b` lies where `a` was sent, whatever its own orders are. One that a building
 * pins there cannot be pushed off, and held `a` a few metres short for good.
 */
export function liesOnPlace(a: number, b: number, minD: number): boolean {
  const dx = MoveOrder.x[a]! - Position.x[b]!;
  const dy = MoveOrder.y[a]! - Position.y[b]!;
  return dx * dx + dy * dy < minD * minD;
}

/** Whether a hull that stands lies where `eid` was sent. */
export function placeTaken(world: SimWorld, eid: number): boolean {
  const ra = unitRadiusM(Unit.kind[eid] as UnitKind);
  const near = world.unitGrid.queryRadius(
    MoveOrder.x[eid]!,
    MoveOrder.y[eid]!,
    ra + MAX_UNIT_RADIUS_M,
    world.separationBuffer
  );
  return near.some((b) => {
    if (b === eid || !hasComponent(world, Unit, b) || !hasComponent(world, Position, b))
      return false;
    return stands(world, b) && liesOnPlace(eid, b, ra + unitRadiusM(Unit.kind[b] as UnitKind));
  });
}

/** Tell a hull's route that one in the way of its place pressed on it this tick (`crowdedOut`). */
function noteCrowd(world: SimWorld, eid: number): void {
  const plan = MoveOrder.active[eid] ? world.paths.get(eid) : undefined;
  if (plan !== undefined) plan.crowdTick = world.tick;
}

/**
 * Whichever of an overlapping pair is a craft launched by the other, or 0.
 * Asked only of pairs that overlap, so it costs nothing on the rest.
 */
function ownCraftOf(world: SimWorld, a: number, b: number): number {
  if (hasComponent(world, Craft, b) && Craft.carrier[b] === a) return b;
  if (hasComponent(world, Craft, a) && Craft.carrier[a] === b) return a;
  return 0;
}

/**
 * Structures are immovable, so the whole correction lands on the hull. A
 * half-built site counts: the footprint is already claimed ground, which is
 * why Match.build reserves clearance around it at placement time.
 */
function separateFromStructures(world: SimWorld, units: ArrayLike<number>): void {
  const terrain = world.terrain;
  const structures = blockers(world);
  world.workLevels.length = 0;
  if (structures.length === 0) return;

  // Every hull against every structure was fine at one Bastion and a Foundry,
  // and 8,000 pair tests a tick at a late-game four-seat match's 200 hulls
  // and 40 structures, nearly all of them on opposite sides of the map. The
  // grid is rebuilt from the structures rather than the hulls because there
  // are far fewer of them and a hull's query then reads only the footprints
  // it could actually be standing in. Candidates come back in grid order,
  // which is a fixed function of the query order — deterministic, which is
  // all a replay needs.
  const volumetric = world.volumetric;
  const grid = world.structureGrid;
  grid.clear();
  for (let j = 0; j < structures.length; j++) {
    const s = structures[j]!;
    grid.insert(s, Position.x[s]!, Position.y[s]!);
    if (volumetric) noteLevel(world.workLevels, s);
  }
  const buffer = world.separationBuffer;

  for (let i = 0; i < units.length; i++) {
    const a = units[i]!;
    const ra = unitRadiusM(Unit.kind[a] as UnitKind);
    const near = grid.queryRadius(
      Position.x[a]!,
      Position.y[a]!,
      ra + MAX_STRUCTURE_RADIUS_M,
      buffer
    );

    // The first footprint to put this hull out this tick, by the direction it
    // pushed, and whether a later one closed the notch on it (`wedgedBetween`).
    let held = false;
    let firstX = 0;
    let firstY = 0;
    let wedged = false;

    for (let j = 0; j < near.length; j++) {
      const s = near[j]!;
      const sx = Position.x[s]!;
      const sy = Position.y[s]!;
      const dx = Position.x[a]! - sx;
      const dy = Position.y[a]! - sy;
      const stats = structureStatsFor(Structure.kind[s] as StructureKind);
      const minD = ra + stats.radiusM;
      const d2 = dx * dx + dy * dy;
      world.stepWork.separationPairs++;
      if (d2 >= minD * minD) continue;
      const plan = MoveOrder.active[a] ? world.paths.get(a) : undefined;
      if (plan !== undefined) noteMet(plan, a, s, minD, false);
      // On volumetric ground a structure is as tall as its model is drawn, not
      // a column to the surface (docs/free-water-slice.md §9): a hull drawn
      // clear of the roof passes over the footprint, and one drawn clear of its
      // foot passes under it, where it hangs over deep water. Not one whose
      // depth order would take it into the work or through it: that one belongs
      // beside it, and is eased there rather than let in and thrown out as it
      // rises. The depth system holds it clear until it is out (`holdOffWorks`).
      const side = volumetric ? sideOfWork(Position.depth[a]!, ra, s, stats.heightM) : 0;
      if (side !== 0 && orderSide(terrain, a, ra, s, stats.heightM, side) === side) continue;
      const d = Math.sqrt(d2);
      const outM = side === 0 ? minD : Math.min(minD, d + SEPARATION.EASE_OUT_MPS * world.dt);

      if (d2 < SEPARATION.COINCIDENT_EPSILON_M * SEPARATION.COINCIDENT_EPSILON_M) {
        // Dead centre of a footprint: leave along +X, deterministically.
        if (!held) {
          held = true;
          firstX = 1;
          firstY = 0;
        } else wedged ||= wedgedBetween(a, firstX, firstY, 1, 0);
        settle(terrain, a, sx + outM, Position.y[a]!);
        if (!boundClear(world, a, ra, s, stats.heightM)) reachFootprintEdge(world, a, sx, sy, minD);
        continue;
      }
      if (!held) {
        held = true;
        firstX = dx / d;
        firstY = dy / d;
      } else wedged ||= wedgedBetween(a, firstX, firstY, dx / d, dy / d);
      // Pushed clear in one step rather than a fraction of it: a hull inside a
      // structure is a state the player can see is wrong, and easing out of it
      // looks like the building is chewing the hull.
      //
      // Where the two constraints disagree, bounds win. Match.build keeps a
      // footprint a full radius clear of the edge, but the push target is
      // radius + hull, so a structure at the closest legal placement to a wall
      // aims the hull just past it and the clamp brings it back overlapping.
      // That is stable rather than oscillating, and it is the better of the
      // two failures: a hull pinned against a wall is reachable, and a hull
      // pushed off the map is not. Sliding along the boundary instead is real
      // contact resolution, which is terrain passability's problem (#150).
      // Read before `reachFootprintEdge`, which moves a point inside the
      // footprint just outside it: only a point that was beyond it to begin
      // with is one the hull has to get round to.
      const beyond = orderBeyond(a, sx, sy, minD);
      settle(terrain, a, sx + (dx / d) * outM, sy + (dy / d) * outM);
      if (!boundClear(world, a, ra, s, stats.heightM)) reachFootprintEdge(world, a, sx, sy, minD);
      if (beyond) slideOffAxis(world, a, sx, sy);
    }
    if (held) notePutOut(world, a, wedged);
  }
}

/**
 * Whether a hull pushed out of two footprints along (ax, ay) and (bx, by),
 * both unit, is steering into the notch between them: its course reversed
 * lies between the two pushes, so each push sends it into the other and
 * neither leaves it any course to slide along (#1361).
 *
 * Into the notch, not merely into both footprints: a course aimed past the
 * pair at a slant presses into one and away from the other, and is held all
 * the same, since the first push turns it into the second. Measured: a Light
 * Scout ordered south-west past two Refineries 40 m apart slid along one into
 * the notch and was still under way at 120 s. A course out of the notch has
 * its reverse outside the two pushes and is left alone.
 */
function wedgedBetween(eid: number, ax: number, ay: number, bx: number, by: number): boolean {
  const wx = -Velocity.x[eid]!;
  const wy = -Velocity.y[eid]!;
  if (wx === 0 && wy === 0) return false;
  // The pushes' order round the turn, and the course reversed on the same
  // side of each. Pushes dead opposite have no notch between them.
  const turn = ax * by - ay * bx;
  if (turn === 0) return false;
  return (ax * wy - ay * wx) * turn >= 0 && (wx * by - wy * bx) * turn >= 0;
}

/**
 * Tell a hull's route that a work or a parked hull put it out, or its own carrier a craft, and
 * whether two works did into the notch where their clearances overlap (`wedgedBetween`).
 * `movementSystem` looks for a way round once the hull stands (`heldByWork`).
 */
function notePutOut(world: SimWorld, eid: number, wedged: boolean): void {
  const plan = MoveOrder.active[eid] ? world.paths.get(eid) : undefined;
  if (plan === undefined) return;
  plan.putOutTick = world.tick;
  plan.wedged ||= wedged;
}

/**
 * End the move of a hull in the notch between two footprints with no way round them (#1361).
 *
 * `Match.build` allows footprints closer than a hull's width, so two of them
 * can close the water between them into a notch. Out of one footprint a hull
 * slides round, since the push leaves the part of its course along the edge;
 * in the notch each push sends it into the other, and nothing is left to
 * slide on. Most have a way round the pair, and take it (`Detour`, #2405). One ordered
 * into the gap itself has none: a Light Scout sent between two Refineries 40 m apart
 * was still under way at 120 s.
 *
 * So the move point, and an attack-move's destination, are put where the hull
 * is, and `movementSystem` ends the move the ordinary way next tick. Like
 * `reachFootprintEdge` it only writes the point: an order a system re-asserts
 * every tick (a hauler's run to its depot) is set again ahead of the next
 * movement step and steers as it did.
 */
export function endIfWedged(world: SimWorld, eid: number): void {
  if (MoveOrder.active[eid]) {
    MoveOrder.x[eid] = Position.x[eid]!;
    MoveOrder.y[eid] = Position.y[eid]!;
  }
  if (hasComponent(world, Posture, eid) && Posture.engage[eid]) {
    Posture.engageX[eid] = Position.x[eid]!;
    Posture.engageY[eid] = Position.y[eid]!;
  }
}

/** Add the level a work stands at and the height it is drawn to `levels`, once each. */
function noteLevel(levels: number[], s: number): void {
  const standsM = Position.depth[s]!;
  const { heightM } = structureStatsFor(Structure.kind[s] as StructureKind);
  for (let i = 0; i < levels.length; i += 2) {
    if (levels[i] === standsM && levels[i + 1] === heightM) return;
  }
  levels.push(standsM, heightM);
}

/**
 * On volumetric ground, a hull whose depth order ends clear of the structure is
 * on its way over or under it: the climb or dive that will clear it is under
 * way, so its order point stays where the player put it rather than being moved
 * to the edge for good (docs/free-water-slice.md §9). Until it clears, it is
 * put out like any hull.
 *
 * Read where the ground lets the order end, and not at the depth that was asked
 * for: over a 700 m shelf a dive to 820 m ends on the shelf, beside the work's
 * foot and never under it. At the hull as well as at the order's own point,
 * since a work can overhang deep water from the shelf beside it. A point kept on
 * either's word alone held the hull and every leg queued behind it for good
 * (#2370).
 */
function boundClear(world: SimWorld, a: number, ra: number, s: number, heightM: number): boolean {
  if (!world.volumetric || DepthOrder.active[a] !== 1) return false;
  const { terrain } = world;
  const hereM = orderEndsM(terrain, a, Position.x[a]!, Position.y[a]!);
  if (sideOfWork(hereM, ra, s, heightM) === 0) return false;
  if (!MoveOrder.active[a]) return true;
  const thereM = orderEndsM(terrain, a, MoveOrder.x[a]!, MoveOrder.y[a]!);
  return sideOfWork(thereM, ra, s, heightM) !== 0;
}

/** The side of the work the hull's depth order ends on, or `side`, the one it is on, for none. */
function orderSide(
  terrain: Terrain,
  a: number,
  ra: number,
  s: number,
  heightM: number,
  side: number
): number {
  if (DepthOrder.active[a] !== 1) return side;
  const endsM = orderEndsM(terrain, a, Position.x[a]!, Position.y[a]!);
  return sideOfWork(endsM, ra, s, heightM);
}

/** The depth the hull's order ends at over (x, y), as far as the ground there lets it go. */
function orderEndsM(terrain: Terrain, a: number, x: number, y: number): number {
  return Math.min(Math.max(DepthOrder.targetM[a]!, terrain.ceilingAt(x, y)), terrain.floorAt(x, y));
}

/**
 * Whether a hull of radius `ra` standing at (x, y) at `depthM` would be in a work's
 * footprint, and be put out of it. Read off the grid this system last built, so a work
 * raised since is met a tick late, as `holdOffWorks` meets it.
 */
export function inWork(world: SimWorld, x: number, y: number, ra: number, depthM: number): boolean {
  const grid = world.structureGrid;
  const probed = grid.cellsVisited;
  const near = grid.queryRadius(x, y, ra + MAX_STRUCTURE_RADIUS_M, world.separationBuffer);
  world.stepWork.separationCells += grid.cellsVisited - probed;
  for (let i = 0; i < near.length; i++) {
    const s = near[i]!;
    if (!hasComponent(world, Structure, s)) continue;
    const stats = structureStatsFor(Structure.kind[s] as StructureKind);
    world.stepWork.separationPairs++;
    if (Math.hypot(x - Position.x[s]!, y - Position.y[s]!) >= ra + stats.radiusM) continue;
    if (!world.volumetric || sideOfWork(depthM, ra, s, stats.heightM) === 0) return true;
  }
  return false;
}

/**
 * What within `reachM` would put a hull out, as far as its navy knows: buildings into `works`,
 * and hulls that stand into `hulls`, where each is and how far off it keeps the hull's centre.
 * A work the hull's order lies in is left out, since that is where the hull is going.
 *
 * Its own navy's, and what it has run into of another's (`noteMet`).
 *
 * False where the hull is at such a work already: it is as near its order as it gets.
 */
export function inWayAbout(
  world: SimWorld,
  eid: number,
  reachM: number,
  works: number[],
  hulls: number[]
): boolean {
  works.length = 0;
  hulls.length = 0;
  const ra = unitRadiusM(Unit.kind[eid] as UnitKind);
  const slot = Owner.slot[eid];
  const x = Position.x[eid]!;
  const y = Position.y[eid]!;
  let there = false;
  const addWork = (sx: number, sy: number, keepM: number): void => {
    if (Math.hypot(MoveOrder.x[eid]! - sx, MoveOrder.y[eid]! - sy) >= keepM)
      works.push(sx, sy, keepM);
    else there ||= Math.hypot(x - sx, y - sy) < keepM + MOVEMENT.ARRIVAL_EPSILON_M;
  };
  const near = world.structureGrid.queryRadius(x, y, reachM, world.separationBuffer);
  for (let i = 0; i < near.length; i++) {
    const s = near[i]!;
    if (!hasComponent(world, Structure, s) || Owner.slot[s] !== slot) continue;
    const stats = structureStatsFor(Structure.kind[s] as StructureKind);
    if (world.volumetric) {
      const side = sideOfWork(Position.depth[eid]!, ra, s, stats.heightM);
      if (side !== 0 && orderSide(world.terrain, eid, ra, s, stats.heightM, side) === side)
        continue;
    }
    addWork(Position.x[s]!, Position.y[s]!, ra + stats.radiusM);
  }
  // Only searched for once the ordinary slide has failed, on the detour's budget.
  const grid = world.unitGrid;
  const probed = grid.cellsVisited;
  const others = grid.queryRadius(x, y, reachM, world.separationBuffer);
  world.stepWork.separationCells += grid.cellsVisited - probed;
  for (let i = 0; i < others.length; i++) {
    const b = others[i]!;
    // Aboard a transport since the grid was made, it is out of the water.
    if (b === eid || Owner.slot[b] !== slot || !hasComponent(world, Position, b)) continue;
    if (!hasComponent(world, Unit, b) || !stands(world, b)) continue;
    world.stepWork.separationPairs++;
    const minD = ra + unitRadiusM(Unit.kind[b] as UnitKind);
    const dz = world.volumetric
      ? (Position.depth[b]! - Position.depth[eid]!) * DEPTH_VISUAL_M_PER_M
      : 0;
    if (Math.abs(dz) >= minD) continue;
    hulls.push(Position.x[b]!, Position.y[b]!, dz === 0 ? minD : Math.sqrt(minD * minD - dz * dz));
  }
  const met = world.paths.get(eid)?.met ?? [];
  for (let i = 0; i < met.length; i += 4) {
    if (met[i + 3] === 1) hulls.push(met[i]!, met[i + 1]!, met[i + 2]!);
    else addWork(met[i]!, met[i + 1]!, met[i + 2]!);
  }
  return !there;
}

/**
 * Which side of structure `s` a hull of radius `ra` at `depthM` is drawn clear
 * on: -1 above its roof, 1 below its foot, 0 for neither. The view draws depth
 * at `DEPTH_VISUAL_M_PER_M` and both models at full scale, so the roof stands
 * `heightM / 0.22` metres of water above the depth the structure stands on, and
 * the hull reaches `ra / 0.22` above and below its centre: a Bastion's 128 m
 * blocks about 580 m. The owner chose this on #1754 over a roof at the model's
 * true metres, which drew a hull passing over it inside the model. The foot is
 * #2370's: a work built over a deep corridor hangs at its working depth with
 * open water under it. On the crater a Bastion stands on the floor, so a hull is
 * below one only where its footprint overhangs a pit. Depth is positive downward.
 */
export function sideOfWork(depthM: number, ra: number, s: number, heightM: number): -1 | 0 | 1 {
  const standsM = Position.depth[s]!;
  if (depthM <= roofLineM(ra, standsM, heightM)) return -1;
  return depthM >= footLineM(ra, standsM) ? 1 : 0;
}

/** The deepest a hull of radius `ra` is drawn clear over the roof of a work standing at `standsM`. */
export function roofLineM(ra: number, standsM: number, heightM: number): number {
  return standsM - (ra + heightM) / DEPTH_VISUAL_M_PER_M;
}

/** The shallowest a hull of radius `ra` is drawn clear under the foot of a work standing at `standsM`. */
export function footLineM(ra: number, standsM: number): number {
  return standsM + ra / DEPTH_VISUAL_M_PER_M;
}

/** Reused across hulls and ticks: `nearestEdge` writes here rather than allocating. */
const edge = { x: 0, y: 0 };

/**
 * A hull put out of a footprint that its order point lies inside is sent for
 * the footprint's edge nearest that point, and the move ends on arriving there
 * (#1214). An attack-move's destination is moved the same way, since combat
 * sends a hull back to it and `busy()` holds the queue until it is reached.
 * Not every edge is reachable: one against the map's edge can still hold the
 * hull off its point, and one within a hull's width of a neighbouring
 * footprint ends the move in the notch between them (`endIfWedged`).
 *
 * On ground that is not volumetric the footprint holds a hull out at every
 * depth: it is a column, whatever height the art draws it at
 * (docs/asset-prompts-3d.md, "A Bastion is low as well as wide", is the view's
 * scale, not a sim number). So there a point in the water over a structure is
 * not reachable. Only volumetric ground reads the structure's `heightM`: there a
 * hull whose order ends clear of the work, as deep as the ground lets it end,
 * keeps its point (`boundClear`), and any other comes here, one drawn clear and
 * being eased out beside the work among them. `movementSystem` ends a move only
 * within `ARRIVAL_EPSILON_M` of the point in plan: left alone, the hull steered in
 * and was pushed out every tick, the move never cleared, and `busy()` in
 * `orderQueue.ts` held every leg queued behind it. The depth order is not touched;
 * the hull goes on to it from the edge.
 *
 * The edge *nearest the point*, not the one the hull met first. Stopping at
 * first contact strands a hull on the wrong side of the building: the Fifth's
 * "home" point lies inside the works' Bastion, and the six it is counted from
 * reach the Gallery side only by sliding round the footprint toward it.
 *
 * Only a point inside `minD` is touched, and only where it reads: nothing is
 * ended and no velocity or route is cleared here. An order a system re-asserts
 * every tick (a harvester's run to its depot, a chase) is set again by
 * `harvestSystem` or `combatSystem` ahead of the next movement step, so the
 * hull steers exactly as it did, and a hauler pinned at its depot's edge still
 * reads as under way to the acoustics pass.
 */
function reachFootprintEdge(
  world: SimWorld,
  eid: number,
  sx: number,
  sy: number,
  minD: number
): void {
  const hx = Position.x[eid]!;
  const hy = Position.y[eid]!;
  if (
    MoveOrder.active[eid] &&
    nearestEdge(sx, sy, minD, MoveOrder.x[eid]!, MoveOrder.y[eid]!, hx, hy)
  ) {
    MoveOrder.x[eid] = edge.x;
    MoveOrder.y[eid] = edge.y;
  }
  if (
    hasComponent(world, Posture, eid) &&
    Posture.engage[eid] &&
    nearestEdge(sx, sy, minD, Posture.engageX[eid]!, Posture.engageY[eid]!, hx, hy)
  ) {
    Posture.engageX[eid] = edge.x;
    Posture.engageY[eid] = edge.y;
  }
}

/**
 * Where on the footprint's edge a hull ordered to (tx, ty) should be taken, in
 * `edge`; false when the point is outside `minD` and needs nothing.
 *
 * The point sits half the arrival tolerance beyond `minD`, the distance a
 * hull's centre is held at, so a hull held at the edge is within
 * `ARRIVAL_EPSILON_M` of it and arrives the ordinary way.
 *
 * Two points have no nearer side. The exact centre: the hull's own side is
 * taken, and it is already there. And a point dead opposite the hull, straight
 * through the centre, where the push out cancels the course and the hull would
 * sit pinned for ever: it is turned until it is `SEPARATION.OPPOSITE_TIE_RAD`
 * off opposite, further to the side it already leans and counter-clockwise
 * when it leans neither. Further off than that the push leaves part of the
 * course, and the slide round grows from it.
 */
function nearestEdge(
  sx: number,
  sy: number,
  minD: number,
  tx: number,
  ty: number,
  hx: number,
  hy: number
): boolean {
  const px = tx - sx;
  const py = ty - sy;
  const p2 = px * px + py * py;
  if (p2 >= minD * minD) return false;

  // From the centre toward the hull, which `settle` has just put on the edge.
  const hdx = hx - sx;
  const hdy = hy - sy;
  const hd = Math.sqrt(hdx * hdx + hdy * hdy);
  const ux = hd > 0 ? hdx / hd : 1;
  const uy = hd > 0 ? hdy / hd : 0;

  let wx = ux;
  let wy = uy;
  if (p2 >= SEPARATION.COINCIDENT_EPSILON_M * SEPARATION.COINCIDENT_EPSILON_M) {
    const p = Math.sqrt(p2);
    wx = px / p;
    wy = py / p;
    const cross = ux * wy - uy * wx;
    const off = Math.PI - Math.abs(Math.atan2(cross, ux * wx + uy * wy));
    if (off < SEPARATION.OPPOSITE_TIE_RAD) {
      const turn = (cross < 0 ? -1 : 1) * (Math.PI - SEPARATION.OPPOSITE_TIE_RAD);
      wx = ux * Math.cos(turn) - uy * Math.sin(turn);
      wy = ux * Math.sin(turn) + uy * Math.cos(turn);
    }
  }
  const reach = minD + MOVEMENT.ARRIVAL_EPSILON_M / 2;
  edge.x = sx + wx * reach;
  edge.y = sy + wy * reach;
  return true;
}

/** Whether `eid` is under way to a point outside the footprint at (sx, sy). */
function orderBeyond(eid: number, sx: number, sy: number, minD: number): boolean {
  if (!MoveOrder.active[eid]) return false;
  const px = MoveOrder.x[eid]! - sx;
  const py = MoveOrder.y[eid]! - sy;
  return px * px + py * py >= minD * minD;
}

/**
 * A hull steering for open water beyond a footprint, its course within
 * `SEPARATION.OPPOSITE_TIE_RAD` of dead through the centre, is slid along the
 * edge as if its course were that far off (#1413).
 *
 * Off the axis the push out leaves the part of the course along the edge, and
 * the hull slides round on it; the further round, the larger that part grows.
 * Dead on the axis there is no such part: the push cancels the whole course,
 * and the hull sat on the near edge with its move active, holding every leg
 * queued behind it, as #1214's point inside a footprint did. `nearestEdge`
 * breaks that tie by turning the point, but a point beyond the footprint is
 * one the hull can reach and is never rewritten, so the tie is broken here,
 * on the slide itself: further to the side the course already leans, and
 * counter-clockwise when it leans neither.
 *
 * Only for a point beyond the footprint. A harvester's run to its depot
 * points at the centre every tick; nudged, it would circle the depot for ever
 * instead of waiting at its edge.
 */
function slideOffAxis(world: SimWorld, eid: number, sx: number, sy: number): void {
  const vx = Velocity.x[eid]!;
  const vy = Velocity.y[eid]!;
  const speed = Math.hypot(vx, vy);
  if (speed === 0) return;
  const rx = Position.x[eid]! - sx;
  const ry = Position.y[eid]! - sy;
  const r = Math.hypot(rx, ry);
  if (r === 0) return;

  // The angle between the outward normal and the course; dead in is pi.
  const cross = rx * vy - ry * vx;
  const off = Math.PI - Math.abs(Math.atan2(cross, rx * vx + ry * vy));
  if (off >= SEPARATION.OPPOSITE_TIE_RAD) return;

  // The slide the course would have left at the tie angle, less what it left.
  const arc = speed * world.dt * (Math.sin(SEPARATION.OPPOSITE_TIE_RAD) - Math.sin(off));
  const turn = ((cross < 0 ? -1 : 1) * arc) / r;
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  settle(world.terrain, eid, sx + rx * c - ry * s, sy + rx * s + ry * c);
}
