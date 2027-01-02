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
 * only the mover yields, as a craft does against its own carrier, while it has
 * a way round (`leansOn`). The result reads as a fleet keeping station, which
 * is all the design asks for, and it cannot inject energy into the simulation
 * the way an impulse model can.
 *
 * This runs on the 60 Hz budget, unlike detection which has its own 2 ms at
 * 5 Hz — so it reuses the existing SpatialHash rather than comparing all
 * pairs, and does no square roots on pairs that are not actually overlapping.
 */

import { hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  DEPTH,
  DEPTH_VISUAL_M_PER_M,
  FOLLOW_FLOOR,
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
} from '../components.ts';
import { localIdOf, type SimWorld } from '../world.ts';
import type { MetHull, MetWork, PathPlan } from '../pathfinding.ts';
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
function settle(world: SimWorld, eid: number, toX: number, toY: number): void {
  const [x, y, depthM] = [Position.x[eid]!, Position.y[eid]!, Position.depth[eid]!];
  world.terrain.resolveStep(x, y, toX, toY, depthM, settled);
  // Nor is one that dives to a leg pushed onto ground too shallow for that: along a building it slid
  // onto a wall's top, could get no deeper there, went back, and slid up there again (#2547).
  if (legDepthM(world, eid) > depthM) keepToLeg(world, eid, toX, toY, settled);
  Position.x[eid] = settled.x;
  Position.y[eid] = settled.y;
}

/** The depth of the leg a hull is on, or NaN where that has none of its own. */
function legDepthM(world: SimWorld, eid: number): number {
  return world.paths.get(eid)?.routeDepthM ?? NaN;
}

/**
 * A hull on its way to the depth of a leg stays in water that has room for that depth: `to` is
 * where its step towards (toX, toY) takes it.
 *
 * A leg is searched at its own depth, and may pass the corner of a cell that refuses it
 * there. Still on the dive, the hull is not refused: it sailed into that cell, was sent
 * back out by its next search, and in again, for good (#2409). So the step it takes is one
 * it could take at the leg's depth as well, or none.
 */
export function keepToLeg(
  world: SimWorld,
  eid: number,
  toX: number,
  toY: number,
  to: { x: number; y: number }
): void {
  const { terrain } = world;
  const [x, y] = [Position.x[eid]!, Position.y[eid]!];
  const legM = legDepthM(world, eid);
  if (Number.isNaN(legM) || terrain.admits(to.x, to.y, legM)) return;
  if (!terrain.admits(x, y, legM)) return;
  terrain.resolveStep(x, y, toX, toY, legM, to);
  if (!terrain.admits(to.x, to.y, Position.depth[eid]!)) [to.x, to.y] = [x, y];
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
  const { volumetric, unitGrid: grid, separationBuffer: buffer } = world;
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
        settle(world, b, bx + nx * overlap, by + ny * overlap);
        notePutOut(world, b, false);
        continue;
      }
      if (craft === a) {
        settle(world, a, ax - nx * overlap, ay - ny * overlap);
        notePutOut(world, a, false);
        continue;
      }

      const share = sharePlace(world, a, b, minD);
      if (share || liesOnPlace(world, a, b, minD)) noteCrowd(world, a);
      if (share || liesOnPlace(world, b, a, minD)) noteCrowd(world, b);
      noteHull(world, a, b, clearD);
      noteHull(world, b, a, clearD);

      // Splitting the correction to a step carries a parked hull along for
      // the whole voyage. Leave the step to the hull that took it. Two at
      // rest still have to unstack after a launch, and a hull with no way
      // round is given room: shut in by its own parked fleet, it could not
      // leave (`leansOn`, #2547). So is one that has dived a good way into
      // another. In the midst of its own packed fleet it had nowhere to go,
      // and lay in one of them for 20 s.
      const mover = loneMover(world, a, b);
      const still = mover === a ? b : a;
      const deepIn = volumetric && overlap > SEPARATION.DEEP_IN * minD;
      if (mover !== 0 && !deepIn && !leansOn(world, mover, still)) {
        const away = mover === b ? 1 : -1;
        giveWay(world, mover, still, clearD, overlap, nx * away, ny * away);
        continue;
      }

      // On separate courses each gives up only the part of its step into
      // the other. An overtaken hull contributes nothing; head-on, the two
      // slides break the tie on opposite sides of the line of centres.
      if (movingA && !share) {
        const intoA = Math.max(0, Velocity.x[a]! * nx + Velocity.y[a]! * ny);
        const intoB = Math.max(0, -Velocity.x[b]! * nx - Velocity.y[b]! * ny);
        const closing = intoA + intoB;
        if (intoA > 0 && intoB > 0 && areOpposed(a, b)) {
          noteHeadOn(world, a, b);
          noteHeadOn(world, b, a);
        }
        if (closing > 0) {
          const perSpeed = Math.min(world.dt, overlap / closing);
          if (intoA > 0) {
            settle(world, a, ax - nx * intoA * perSpeed, ay - ny * intoA * perSpeed);
            if (orderBeyond(a, bx, by, clearD)) slideOffAxis(world, a, bx, by);
          }
          if (intoB > 0) {
            settle(world, b, bx + nx * intoB * perSpeed, by + ny * intoB * perSpeed);
            if (orderBeyond(b, ax, ay, clearD)) slideOffAxis(world, b, ax, ay);
          }
          overlap -= closing * perSpeed;
          if (overlap <= 0) continue;
        }
      }
      // Where one lay deep in the other as it began to lean, they part at that ease as well.
      const mostM = mover === 0 ? Infinity : SEPARATION.EASE_OUT_MPS * world.dt;
      const push = Math.min(overlap * SEPARATION.STIFFNESS * 0.5, mostM);
      settle(world, a, Position.x[a]! - nx * push, Position.y[a]! - ny * push);
      settle(world, b, Position.x[b]! + nx * push, Position.y[b]! + ny * push);
    }
  }
}

/**
 * Which of two that touch alone moves into the other, or 0 where neither or both do: the one under
 * way, and of two at rest on volumetric ground the one still on a climb or a dive. A hull that had
 * ended its move beside a parked one pushed that along as it sank to its own depth (#2547).
 */
function loneMover(world: SimWorld, a: number, b: number): number {
  const [movesA, movesB] = [underWay(a), underWay(b)];
  if (movesA !== movesB) return movesA ? a : b;
  if (movesA || !world.volumetric) return 0;
  const [divesA, divesB] = [changesDepth(world, a), changesDepth(world, b)];
  if (divesA === divesB) return 0;
  return divesA ? a : b;
}

/** Whether a hull is not yet as deep as it comes to lie where it is. */
function changesDepth(world: SimWorld, eid: number): boolean {
  const endsM = liesAtM(world, eid, Position.x[eid]!, Position.y[eid]!);
  return Math.abs(endsM - Position.depth[eid]!) > DEPTH.ARRIVAL_EPSILON_M;
}

/**
 * Put a hull clear of one that stays where it is: `overlapM` along (nx, ny), which leads from that
 * one to it, `clearD` the distance at which they are clear.
 *
 * What it has entered since its last tick is taken back whole. What it lay in before that it leaves
 * at its ease: put clear at once, a hull launched on another sprang 104 m in a tick (#2547).
 */
function giveWay(
  world: SimWorld,
  eid: number,
  other: number,
  clearD: number,
  overlapM: number,
  nx: number,
  ny: number
): void {
  const [x, y] = [Position.x[eid]!, Position.y[eid]!];
  const [otherX, otherY] = [Position.x[other]!, Position.y[other]!];
  const { fromX, fromY } = world.paths.get(eid) ?? { fromX: x, fromY: y };
  const layInM = clearD - Math.hypot(fromX - otherX, fromY - otherY);
  const outM = overlapM - Math.max(0, layInM - SEPARATION.EASE_OUT_MPS * world.dt);
  if (outM > 0) settle(world, eid, x + nx * outM, y + ny * outM);
  if (orderBeyond(eid, otherX, otherY, clearD)) slideOffAxis(world, eid, otherX, otherY);
}

/**
 * How far off in the plan two hulls keep each other: their radii together, `minD`, and less on
 * volumetric ground where they lie `apartM` apart in depth, down to 0 where they are drawn clear.
 */
function keptOffM(world: SimWorld, minD: number, apartM: number): number {
  if (!world.volumetric) return minD;
  const dz = apartM * DEPTH_VISUAL_M_PER_M;
  return Math.sqrt(Math.max(0, minD * minD - dz * dz));
}

/** An order with the engine cut is not a step. */
export function underWay(eid: number): boolean {
  return Velocity.x[eid] !== 0 || Velocity.y[eid] !== 0;
}

/**
 * Whether hull `eid` leans on `other` for room (`PathPlan.leans`). Never on a transport it
 * boards, which it is there to come alongside.
 */
function leansOn(world: SimWorld, eid: number, other: number): boolean {
  if (!MoveOrder.active[eid] || world.paths.get(eid)?.leans !== true) return false;
  return !hasComponent(world, Embarking, eid) || Embarking.carrier[eid] !== other;
}

/**
 * Tell a hull's route that another put it out this tick. Where that one has come to lie on the
 * next turn of its way round, it looks for another: sent on to a turn under a hull it goes
 * round and round that hull, at the slowest slide there is (#2547). Not one that leans, whose
 * way leads through them.
 */
function noteHull(world: SimWorld, eid: number, other: number, keepM: number): void {
  const plan = MoveOrder.active[eid] ? world.paths.get(eid) : undefined;
  if (plan === undefined) return;
  plan.putOutTick = world.tick;
  if (underWay(other)) return;
  noteMet(plan, eid, other);
  const { detour } = plan;
  if (detour.length === 0 || plan.leans) return;
  const offM = Math.hypot(detour[0]! - Position.x[other]!, detour[1]! - Position.y[other]!);
  if (offM < keepM) plan.held = true;
}

/** Whether two hulls under way are on opposing courses. */
function areOpposed(a: number, b: number): boolean {
  return Velocity.x[a]! * Velocity.x[b]! + Velocity.y[a]! * Velocity.y[b]! < 0;
}

/**
 * Tell a hull's route which one it presses on head-on, and since when (`PathPlan.headOnEid`). One at
 * a time, for as long as the two touch: of several by turns none would be it for long.
 */
function noteHeadOn(world: SimWorld, eid: number, other: number): void {
  const plan = MoveOrder.active[eid] ? world.paths.get(eid) : undefined;
  if (plan === undefined) return;
  const { tick } = world;
  const lately = tick - plan.headOnTick <= MOVEMENT.ROUTE_STALL_TICKS;
  if (lately && plan.headOnEid !== other) return;
  if (!lately) plan.headOnSince = tick;
  plan.headOnEid = other;
  plan.headOnTick = tick;
}

/** Whether a hull and another have pressed on each other head-on for as long as five searches take. */
function isHeadOn(world: SimWorld, { headOnEid, headOnSince, headOnTick }: PathPlan, b: number) {
  const second = MOVEMENT.ROUTE_STALL_TICKS;
  if (headOnEid !== b || world.tick - headOnTick > second) return false;
  return world.tick - headOnSince >= MOVEMENT.NO_WAY_TRIES * second;
}

/**
 * Remember a hull of another navy's that this one has run into on its order, where it lay
 * (`PathPlan.metHulls`). Its player may not have heard what lies farther on, and a way round it
 * would show them (#2547). Kept to the end of the order: of two that hold a hull by turns, a
 * search that had forgotten the first led back to it.
 */
function noteMet({ metHulls }: PathPlan, eid: number, other: number): void {
  if (Owner.slot[eid] === Owner.slot[other]) return;
  const radiusM = unitRadiusM(Unit.kind[other] as UnitKind);
  const [x, y, depthM] = [Position.x[other]!, Position.y[other]!, Position.depth[other]!];
  const at = metHulls.findIndex((it) => it.eid === other);
  metHulls[at === -1 ? metHulls.length : at] = { eid: other, x, y, depthM, radiusM };
}

/** Whether building `s` is the one that a hull ran into: it stands at the same place. */
function isAt(s: number, { x, y }: MetWork): boolean {
  return Position.x[s] === x && Position.y[s] === y;
}

/** Whether a hull that another has run into has left the place it lay at, or is leaving it. */
function hasLeft(world: SimWorld, { eid, x, y }: MetHull): boolean {
  if (!hasComponent(world, Position, eid) || underWay(eid)) return true;
  return Math.hypot(Position.x[eid]! - x, Position.y[eid]! - y) > MOVEMENT.HELD_SPOT_M;
}

/**
 * Whether two hulls of a navy were sent to places nearer each other than they can lie, so
 * that no more than one of them gets to its own (#2400). A hull that has got there keeps
 * the place it was sent to.
 */
export function sharePlace(world: SimWorld, a: number, b: number, minD: number): boolean {
  if (Owner.slot[a] !== Owner.slot[b]) return false;
  const [x, y] = [MoveOrder.x[b]!, MoveOrder.y[b]!];
  return isOnPlace(world, a, x, y, world.volumetric ? liesAtM(world, b, x, y) : 0, minD);
}

/**
 * Whether hull `b` lies where `a` was sent, whatever its own orders are. One that a building
 * pins there cannot be pushed off, and held `a` a few metres short for good.
 */
export function liesOnPlace(world: SimWorld, a: number, b: number, minD: number): boolean {
  return isOnPlace(world, a, Position.x[b]!, Position.y[b]!, Position.depth[b]!, minD);
}

/**
 * Whether one at (x, y) and `depthM` keeps hull `a` off the place it was sent to, `minD` their radii
 * together. As deep as `a` comes to lie there, and not as it is on its way: a climb that ends beside
 * another takes it past none, and waiting for it a hull bobbed at a shelf's edge (#2547).
 */
function isOnPlace(
  world: SimWorld,
  a: number,
  x: number,
  y: number,
  depthM: number,
  minD: number
): boolean {
  const [toX, toY] = [MoveOrder.x[a]!, MoveOrder.y[a]!];
  const keepM = keptOffM(world, minD, world.volumetric ? depthM - liesAtM(world, a, toX, toY) : 0);
  const [dx, dy] = [toX - x, toY - y];
  return dx * dx + dy * dy < keepM * keepM;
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
      // On volumetric ground a structure is as tall as its model is drawn, not
      // a column to the surface (docs/free-water-slice.md §9): a hull drawn
      // clear of the roof passes over the footprint, and one drawn clear of its
      // foot passes under it, where it hangs over deep water. Not one whose
      // depth order would take it into the work or through it: that one belongs
      // beside it, and is eased there rather than let in and thrown out as it
      // rises. The depth system holds it clear until it is out (`holdOffWorks`).
      const { radiusM, heightM } = stats;
      const standsM = Position.depth[s]!;
      const side = volumetric ? sideOfWork(Position.depth[a]!, ra, standsM, heightM) : 0;
      if (side !== 0 && orderSide(terrain, a, ra, standsM, heightM, side) === side) continue;
      const met = MoveOrder.active[a] ? world.paths.get(a)?.metWorks : undefined;
      if (met !== undefined && Owner.slot[s] !== Owner.slot[a] && !met.some((it) => isAt(s, it))) {
        met.push({ x: sx, y: sy, standsM, radiusM, heightM });
      }
      const d = Math.sqrt(d2);
      const outM = side === 0 ? minD : Math.min(minD, d + SEPARATION.EASE_OUT_MPS * world.dt);

      if (d2 < SEPARATION.COINCIDENT_EPSILON_M * SEPARATION.COINCIDENT_EPSILON_M) {
        // Dead centre of a footprint: leave along +X, deterministically.
        if (!held) {
          held = true;
          firstX = 1;
          firstY = 0;
        } else wedged ||= wedgedBetween(a, firstX, firstY, 1, 0);
        settle(world, a, sx + outM, Position.y[a]!);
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
      settle(world, a, sx + (dx / d) * outM, sy + (dy / d) * outM);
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
 * neither leaves it any course to slide along (#1361). `Match.build` allows
 * footprints closer than a hull is wide, so two can close the water between
 * them so. Most hulls have a way round the pair, and take it (`Detour`, #2405);
 * the move of one ordered into the gap itself ends there.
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

/** Where a move was ordered to, and whether a work stands there, so that it ends at the edge. */
export interface OrderedEnd {
  x: number;
  y: number;
  onWork: boolean;
}

/** An end the systems have put somewhere else, by where they put it. */
export interface MovedEnd {
  x: number;
  y: number;
  ordered: OrderedEnd;
}

/** Put a move's end at (x, y), the edge of a work that has it, remembering where it was ordered to. */
function moveEnd(world: SimWorld, eid: number, x: number, y: number): void {
  const ordered = { ...orderedTo(world, eid), onWork: true };
  MoveOrder.x[eid] = x;
  MoveOrder.y[eid] = y;
  // Read back, since the component holds fewer digits than the sum that made the point.
  world.movedEnds.set(eid, { x: MoveOrder.x[eid]!, y: MoveOrder.y[eid]!, ordered });
}

/** Where a hull's last move was ordered to, whatever a work has made of it since. */
export function orderedTo(world: SimWorld, eid: number): OrderedEnd {
  const [x, y] = [MoveOrder.x[eid]!, MoveOrder.y[eid]!];
  const moved = world.movedEnds.get(eid);
  return moved?.x === x && moved.y === y ? moved.ordered : { x, y, onWork: false };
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
  const standsM = Position.depth[s]!;
  if (sideOfWork(hereM, ra, standsM, heightM) === 0) return false;
  if (!MoveOrder.active[a]) return true;
  const thereM = orderEndsM(terrain, a, MoveOrder.x[a]!, MoveOrder.y[a]!);
  return sideOfWork(thereM, ra, standsM, heightM) !== 0;
}

/** The side of the work the hull's depth order ends on, or `side`, the one it is on, for none. */
function orderSide(
  terrain: Terrain,
  a: number,
  ra: number,
  standsM: number,
  heightM: number,
  side: number
): number {
  if (DepthOrder.active[a] !== 1) return side;
  const endsM = orderEndsM(terrain, a, Position.x[a]!, Position.y[a]!);
  return sideOfWork(endsM, ra, standsM, heightM);
}

/** The depth the hull's order ends at over (x, y), as far as the ground there lets it go. */
function orderEndsM(terrain: Terrain, a: number, x: number, y: number): number {
  return Math.min(Math.max(DepthOrder.targetM[a]!, terrain.ceilingAt(x, y)), terrain.floorAt(x, y));
}

/** How deep a hull comes to lie at (x, y): over the ground there, as it was told, or as it is. */
export function liesAtM(world: SimWorld, eid: number, x: number, y: number): number {
  const { terrain } = world;
  if (hasComponent(world, DepthOrder, eid)) {
    if (DepthOrder.follow[eid] === 1) {
      // As `followTheFloor` holds it: no deeper than an order reaches, and under a roof.
      const holdM = Math.min(terrain.floorAt(x, y) - FOLLOW_FLOOR.CLEARANCE_M, DEPTH.MAX_M);
      return Math.max(holdM, terrain.ceilingAt(x, y));
    }
    if (DepthOrder.active[eid] === 1) return orderEndsM(terrain, eid, x, y);
  }
  return Position.depth[eid]!;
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
    const side = world.volumetric ? sideOfWork(depthM, ra, Position.depth[s]!, stats.heightM) : 0;
    if (side === 0) return true;
  }
  return false;
}

/**
 * What within `reachM` would put a hull out, as far as its navy knows: buildings into `works`,
 * and hulls at rest into `hulls`, where each is and how far off it keeps the hull's centre.
 * A work the hull's order lies in goes into `within`, since that is where the hull is going:
 * but not one that has the edge of another the order was moved to (`moveEnd`). Through
 * each of two such works in turn a way led to the edge of the other (#2547). Nor is the transport
 * it boards in its way.
 *
 * Its own navy's, and what it has run into of another's (`noteMet`), until it is beside where
 * that was and finds it gone or leaving. A hull under way is gone by the time this one is there.
 * But where this one has been about one spot since `heldFrom`, one that touches it and has been
 * about its own for as long is in its way too, and goes into `moving`: two that meet head-on in a
 * gap each wait for the other to clear it. So is one that it has pressed on head-on for as long,
 * wherever they have got to: two turned about each other at a corner of rock till the clock ended
 * their moves (#2547). One of a stream that passes is not.
 *
 * False where the hull is at such a work already: it is as near its order as it gets.
 */
export function inWayAbout(
  world: SimWorld,
  eid: number,
  reachM: number,
  heldFrom: number,
  works: number[],
  hulls: number[],
  moving: number[],
  within: number[]
): boolean {
  works.length = 0;
  hulls.length = 0;
  moving.length = 0;
  within.length = 0;
  const ra = unitRadiusM(Unit.kind[eid] as UnitKind);
  const slot = Owner.slot[eid];
  const x = Position.x[eid]!;
  const y = Position.y[eid]!;
  const depthM = Position.depth[eid]!;
  const plan = world.paths.get(eid);
  const { metWorks = [], metHulls = [] } = plan ?? {};
  const [toX, toY] = [MoveOrder.x[eid]!, MoveOrder.y[eid]!];
  const toEdge = orderedTo(world, eid).onWork;
  const boards = hasComponent(world, Embarking, eid) ? Embarking.carrier[eid] : 0;
  let there = false;
  const noteWork = ({ x: wx, y: wy, standsM, radiusM, heightM }: MetWork): void => {
    const keepM = ra + radiusM;
    const side = world.volumetric ? sideOfWork(Position.depth[eid]!, ra, standsM, heightM) : 0;
    if (side !== 0 && orderSide(world.terrain, eid, ra, standsM, heightM, side) === side) return;
    const goesTo = !toEdge && Math.hypot(toX - wx, toY - wy) < keepM;
    (goesTo ? within : works).push(wx, wy, keepM);
    there ||= goesTo && Math.hypot(x - wx, y - wy) < keepM + MOVEMENT.ARRIVAL_EPSILON_M;
  };
  const near = world.structureGrid
    .queryRadius(x, y, reachM, world.separationBuffer)
    .filter((s) => hasComponent(world, Structure, s));
  for (const s of near) {
    if (Owner.slot[s] !== slot) continue;
    const { radiusM, heightM } = structureStatsFor(Structure.kind[s] as StructureKind);
    const standsM = Position.depth[s]!;
    noteWork({ x: Position.x[s]!, y: Position.y[s]!, standsM, radiusM, heightM });
  }
  // Another navy's as they were run into, and not as they are: that one has been lost since may
  // not show in a course that is nowhere near it.
  for (let i = metWorks.length - 1; i >= 0; i--) {
    const it = metWorks[i]!;
    const beside = Math.hypot(x - it.x, y - it.y) < ra + it.radiusM + MOVEMENT.MET_BESIDE_M;
    if (beside && !near.some((s) => isAt(s, it))) metWorks.splice(i, 1);
    else noteWork(it);
  }
  // Only searched for once the ordinary slide has failed, on the detour's budget.
  const grid = world.unitGrid;
  const probed = grid.cellsVisited;
  const others = grid.queryRadius(x, y, reachM, world.separationBuffer);
  world.stepWork.separationCells += grid.cellsVisited - probed;
  for (let i = 0; i < others.length; i++) {
    const b = others[i]!;
    if (b === eid || b === boards) continue;
    // Aboard a transport since the grid was made, it is out of the water.
    if (!hasComponent(world, Unit, b) || !hasComponent(world, Position, b)) continue;
    const known = Owner.slot[b] === slot && !underWay(b);
    const stands =
      underWay(b) &&
      ((world.paths.get(b)?.spotTick ?? Infinity) <= heldFrom ||
        (plan !== undefined && isHeadOn(world, plan, b)));
    if (!known && !stands) continue;
    world.stepWork.separationPairs++;
    const minD = ra + unitRadiusM(Unit.kind[b] as UnitKind);
    const keepM = keptOffM(world, minD, Position.depth[b]! - depthM);
    const [bx, by] = [Position.x[b]!, Position.y[b]!];
    const touches = Math.hypot(x - bx, y - by) < keepM + MOVEMENT.ARRIVAL_EPSILON_M;
    if (keepM > 0 && (known || touches)) (known ? hulls : moving).push(bx, by, keepM);
  }
  for (let i = metHulls.length - 1; i >= 0; i--) {
    const it = metHulls[i]!;
    const keepM = keptOffM(world, ra + it.radiusM, it.depthM - depthM);
    const beside = Math.hypot(x - it.x, y - it.y) < keepM + MOVEMENT.MET_BESIDE_M;
    if (beside && hasLeft(world, it)) metHulls.splice(i, 1);
    else if (keepM > 0) hulls.push(it.x, it.y, keepM);
  }
  return !there;
}

/**
 * Which side of a structure that stands at `standsM` a hull of radius `ra` at `depthM` is drawn clear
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
export function sideOfWork(
  depthM: number,
  ra: number,
  standsM: number,
  heightM: number
): -1 | 0 | 1 {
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
/** How many places round a footprint's edge a hull is taken to, where it cannot lie at the first. */
const EDGE_PLACES = 64;

/**
 * A hull put out of a footprint that its order point lies inside is sent for
 * the footprint's edge nearest that point, and the move ends on arriving there
 * (#1214). An attack-move's destination is moved the same way, since combat
 * sends a hull back to it and `busy()` holds the queue until it is reached.
 * Not every edge is reachable: one within a hull's width of a neighbouring
 * footprint ends the move in the notch between them (`PathPlan.ends`).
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
  if (
    MoveOrder.active[eid] &&
    nearestEdge(world, eid, sx, sy, minD, MoveOrder.x[eid]!, MoveOrder.y[eid]!)
  ) {
    moveEnd(world, eid, edge.x, edge.y);
  }
  if (
    hasComponent(world, Posture, eid) &&
    Posture.engage[eid] &&
    nearestEdge(world, eid, sx, sy, minD, Posture.engageX[eid]!, Posture.engageY[eid]!)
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
 *
 * It is the nearest to that round the edge at which the hull comes to lie as deep as at the
 * point itself, so that a move onto a work ends over its place's own ground as any other does
 * (#2428); or with none the nearest that is on the map and has water for it. Without either the
 * hull stops where it is: sent to a point in rock, it stood beside that under way for good (#2547).
 */
function nearestEdge(
  world: SimWorld,
  eid: number,
  sx: number,
  sy: number,
  minD: number,
  tx: number,
  ty: number
): boolean {
  const hx = Position.x[eid]!;
  const hy = Position.y[eid]!;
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
  const { terrain } = world;
  const pointM = liesAtM(world, eid, tx, ty);
  let found = false;
  edge.x = hx;
  edge.y = hy;
  for (let i = 0; i < EDGE_PLACES; i++) {
    // 0, 1, -1, 2, -2 and so on, all the way round.
    const turn = ((i % 2 === 1 ? i + 1 : -i) * Math.PI) / EDGE_PLACES;
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const x = sx + (wx * c - wy * s) * reach;
    const y = sy + (wx * s + wy * c) * reach;
    const liesM = liesAtM(world, eid, x, y);
    if (!terrain.hasWater(x, y, liesM)) continue;
    if (!found || liesM === pointM) [edge.x, edge.y] = [x, y];
    if (liesM === pointM) break;
    found = true;
  }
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
  settle(world, eid, sx + rx * c - ry * s, sy + rx * s + ry * c);
}
