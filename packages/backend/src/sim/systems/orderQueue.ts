/**
 * Order queue — the plan a unit is working through.
 *
 * Queued orders are simulation state rather than a client convenience, for
 * the usual reason: the client is a terminal. If the queue lived in the
 * renderer, a reconnecting player would lose their plan, and a second client
 * watching the same slot would disagree about what the fleet was doing.
 *
 * It matters more here than in most RTS games. A queued route through a kelp
 * bed is a *plan about sound* — the player is buying quiet with travel time —
 * and being able to express that without babysitting each leg is a real part
 * of the skill the design is asking for (docs/ui-ux.md §9).
 *
 * The queue advances only when the unit is genuinely idle. Depth changes and
 * Silent Running deliberately do not count as busy: those are states a hull
 * holds *while* it carries out its orders, not orders themselves, so toggling
 * silent mid-route must not eat the rest of the plan.
 */

import { hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  DepthOrder,
  Flightdeck,
  Harvester,
  HarvestMode,
  Health,
  MoveOrder,
  Position,
  Posture,
  ResourceNode,
  Unit,
  Weapon,
} from '../components.ts';
import type { SimWorld } from '../world.ts';
import { fixedDepthFits, leaveFloor, orderDepthAt } from './depth.ts';
import { OnNobody, orderTarget } from './chase.ts';

// `Position`, so a hull in a hold (systems/carrying.ts) never pops a leg it
// cannot walk; its queue is cleared when it boards, and this is the backstop.
const ordered = defineQuery([Unit, MoveOrder, Position]);

/**
 * One pending order. `x`/`y` are where it pointed when it was issued, and a
 * move's `depth` the depth it was given (#1132) — absent for a place alone.
 * An attack's `target` is 0 for a phantom, which has no entity behind it, and
 * for a sound its mission calls the player's own side's, which is `ownSide`.
 */
export type QueuedOrder =
  /**
   * `pace`: the tender this leg keeps pace with, by entity (#1594). Carried on
   * the leg rather than bound when it is queued, because a hull has one pace
   * slot and the leg under way is still using it. Server-side only: the
   * snapshot copies a queued leg's place and depth and nothing else.
   */
  (
    | { kind: 'move'; x: number; y: number; depth?: number; pace?: number; fixedDepth?: boolean }
    | { kind: 'attackMove'; x: number; y: number; depth?: number }
    | { kind: 'attack'; x: number; y: number; target: number; ownSide?: true }
    | { kind: 'harvest'; x: number; y: number; node: number }
  ) & {
    /** The hull was told to run silent after this leg was queued (`keepSilence`). */
    keepsSilence?: true;
  };

/**
 * Is this hull still working on something?
 *
 * Anything that would make popping the next order interrupt the current one.
 */
function busy(world: SimWorld, eid: number): boolean {
  if (MoveOrder.active[eid] === 1) return true;
  // Held by a mission's escort hold: waiting, not done. The hold zeroes the
  // leg every pass, and read as idle that popped the next leg into the hold
  // each time, until only the last was left to give back (#1322).
  if (world.movementHeld.has(eid)) return true;
  // An attack-move that has stopped to fight is still on its way.
  if (hasComponent(world, Posture, eid) && Posture.engage[eid] === 1) return true;

  if (hasComponent(world, Weapon, eid)) {
    // On its post under an order on nobody, it waits as one under an order on a
    // true return does. Read as idle, it let the plan run on behind a phantom
    // alone, which sorted the ping's lies from the truth (#2666).
    const held = hasComponent(world, Posture, eid) && Posture.hold[eid] === 1;
    if (held && Weapon.onNobody[eid] !== OnNobody.No) return true;
    if (waitsOnPhantom(world, eid)) return true;
    const target = Weapon.orderedTargetEid[eid]!;
    // A target aboard a transport is out of reach, so the plan moves on
    // (#1318). Combat lets a gun's order go and the deck a carrier's
    // (flight.ts); this backs both up, and moves a stationary-only gun's plan
    // on the tick it stops, one tick before combat rules on it.
    if (
      target !== 0 &&
      hasComponent(world, Health, target) &&
      Health.hp[target]! > 0 &&
      hasComponent(world, Position, target)
    ) {
      return true;
    }
  }

  if (hasComponent(world, Harvester, eid) && Harvester.mode[eid] !== HarvestMode.Idle) return true;

  return false;
}

/**
 * Under an order on a phantom that takes it nowhere. A carrier has no gun to bring to bear: its deck
 * opens from where it lies (`flight.ts`), and ordered onto a hull in the water it stays, with its plan
 * waiting behind the order. So it does on a lie, or the click sorts the two (#2666).
 */
export const waitsOnPhantom = (world: SimWorld, eid: number): boolean =>
  hasComponent(world, Flightdeck, eid) && Weapon.onNobody[eid] === OnNobody.Phantom;

/**
 * An attack order with nobody to shoot behind it, as it begins: a phantom, or a
 * sound its mission calls the player's own side's (docs/systems-combat.md §4).
 * It becomes what it looks like from the outside, a move to where the contact
 * was reported (#1264, #2641). A hull on hold stays on its post, and keeps the
 * order, as it does under one on a real one (docs/ui-ux.md §7); `takeUpNobody`
 * is how it goes once the hold is off. A carrier stays too (`waitsOnPhantom`).
 *
 * The player's own side is a place on the ground, with a voice. So the hull
 * stays there: the course of an attack-move it was on is not taken up again
 * from it. And from below that ground it climbs to it, as a click on the water
 * there has it do; at its own depth it pressed on the terrace's face for good.
 * The depth is the one it is bound for: one still diving to the trench read as
 * above that ground, and dived on under it.
 */
export function goToNobody(
  world: SimWorld,
  eid: number,
  { x, y }: { x: number; y: number },
  ownSide: boolean
): void {
  orderTarget(eid, 0, x, y, false);
  if (!hasComponent(world, MoveOrder, eid)) return;
  Weapon.onNobody[eid] = ownSide ? OnNobody.OwnSide : OnNobody.Phantom;
  if (waitsOnPhantom(world, eid)) return;
  if (hasComponent(world, Posture, eid)) {
    if (Posture.hold[eid] === 1) return;
    if (ownSide) Posture.engage[eid] = 0;
  }
  MoveOrder.x[eid] = x;
  MoveOrder.y[eid] = y;
  MoveOrder.active[eid] = 1;
  const floorM = world.terrain.floorAt(x, y);
  const boundM = DepthOrder.active[eid] === 1 ? DepthOrder.targetM[eid]! : Position.depth[eid]!;
  if (ownSide && boundM > floorM) orderDepthAt(world, eid, x, y, floorM);
}

/** Off its hold: a true return is gone after from this tick, and so the other is gone to. */
export function takeUpNobody(world: SimWorld, eid: number): void {
  if (!hasComponent(world, Weapon, eid)) return;
  const nobody = Weapon.onNobody[eid]!;
  if (nobody === OnNobody.No) return;
  const at = { x: Weapon.chaseX[eid]!, y: Weapon.chaseY[eid]! };
  goToNobody(world, eid, at, nobody === OnNobody.OwnSide);
}

/** Start an order that has reached the front of the queue. */
function begin(world: SimWorld, eid: number, order: QueuedOrder): void {
  // An order as an unqueued one is, and as old as its click. Said where a leg is taken up and not
  // before: one that is moot orders nothing, and armed the break all the same, so that the landing
  // of the order before it ended a silence asked for since (docs/systems-depth.md §2, #2573).
  const taken = (): void => {
    DepthOrder.breaksSilence[eid] = order.keepsSilence === true ? 0 : 1;
  };
  // The leg before it is done, and an order on nobody with it.
  if (hasComponent(world, Weapon, eid)) Weapon.onNobody[eid] = OnNobody.No;
  switch (order.kind) {
    case 'move':
      if (order.fixedDepth && !fixedDepthFits(world, order.x, order.y, order.depth)) return;
      taken();
      MoveOrder.x[eid] = order.x;
      MoveOrder.y[eid] = order.y;
      MoveOrder.active[eid] = 1;
      // The leg's own pace, bound to its own point as an unqueued move binds
      // it (Match.applyMove): a leg queued without one runs at the hull's own.
      MoveOrder.paceEid[eid] = order.pace ?? 0;
      MoveOrder.paceX[eid] = order.x;
      MoveOrder.paceY[eid] = order.y;
      // A queued move is the player parking the hull, exactly as an immediate
      // one is (Match.applyMove) — so a stalled harvester stops being stalled
      // the moment its leg begins, rather than driving the player's order with
      // an idle marker still breathing on it.
      if (hasComponent(world, Harvester, eid)) {
        Harvester.mode[eid] = HarvestMode.Idle;
        Harvester.idleReason[eid] = 0;
      }
      // Decided as the leg begins, by the rule an immediate move is
      // (docs/systems-depth.md §2), against the ground as it stands now.
      if (order.depth !== undefined)
        orderDepthAt(world, eid, order.x, order.y, order.depth, order.fixedDepth);
      break;
    case 'attackMove':
      taken();
      MoveOrder.x[eid] = order.x;
      MoveOrder.y[eid] = order.y;
      MoveOrder.active[eid] = 1;
      Posture.engage[eid] = 1;
      Posture.engageX[eid] = order.x;
      Posture.engageY[eid] = order.y;
      Posture.hold[eid] = 0;
      if (order.depth !== undefined) orderDepthAt(world, eid, order.x, order.y, order.depth);
      break;
    case 'attack':
      // An attack keeps a depth of its own (docs/systems-depth.md §2), and the
      // leg ends floor-following whatever its target turns out to be, so the
      // hull's depth says nothing about whether the handle named anything.
      leaveFloor(world, eid);
      if (order.target === 0) {
        // A phantom: `Match.orderAttackContact` queues one with no entity
        // behind it (eid 0 is burned, world.ts). A leg that set nothing left
        // the hull idle and the plan moving straight on, while a true return's
        // leg went after it, so the queue sorted the lies from the truth
        // (#1264, docs/systems-echo.md §3). It begins as the unqueued order
        // does: a move to where the contact was reported, and it finds water.
        taken();
        goToNobody(world, eid, order, order.ownSide === true);
        break;
      }
      // The target may have died, or boarded a transport, while the order
      // waited its turn. Dropping it is right: a queue is a plan, and part of
      // a plan becoming moot is ordinary rather than exceptional.
      if (
        hasComponent(world, Health, order.target) &&
        Health.hp[order.target]! > 0 &&
        hasComponent(world, Position, order.target)
      ) {
        // Chased from the anchor, the point the slot was shown when the order
        // was queued, until a pass shows it again (#1247). Unheard until then:
        // the anchor is an old fix, and a leg that reaches it with nothing
        // newer ends there, as a phantom's does (#1381).
        taken();
        orderTarget(eid, order.target, order.x, order.y, false);
      }
      break;
    case 'harvest':
      if (hasComponent(world, ResourceNode, order.node)) {
        taken();
        Harvester.nodeEid[eid] = order.node;
        Harvester.mode[eid] = HarvestMode.ToNode;
        Harvester.idleReason[eid] = 0;
        // The loop orders its own descents and climbs from here.
        leaveFloor(world, eid);
      }
      break;
  }
}

export function orderQueueSystem(world: SimWorld): void {
  if (world.orderQueues.size === 0) return;

  const entities = ordered(world);
  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;
    const queue = world.orderQueues.get(eid);
    if (queue === undefined || queue.length === 0) continue;
    if (busy(world, eid)) continue;

    // Drain rather than pop-once: an order that is already moot (a dead
    // target, a mined-out field) must not stall the rest of the plan behind
    // it for a tick each.
    while (queue.length > 0) {
      const next = queue.shift()!;
      begin(world, eid, next);
      if (busy(world, eid)) break;
    }
    if (queue.length === 0) world.orderQueues.delete(eid);
  }
}

/** Queue view for the snapshot: the plan, as the player is entitled to see it. */
export function queueView(world: SimWorld, eid: number): QueuedOrder[] | undefined {
  const queue = world.orderQueues.get(eid);
  return queue !== undefined && queue.length > 0 ? queue : undefined;
}

/**
 * A silence asked for now is newer than the order under way and than every leg behind it, so
 * no dive of theirs ends it (docs/systems-depth.md §2, #2573).
 */
export function keepSilence(world: SimWorld, eid: number): void {
  DepthOrder.breaksSilence[eid] = 0;
  for (const order of world.orderQueues.get(eid) ?? []) order.keepsSilence = true;
}

/** Drop everything pending. Any unqueued order replaces the whole plan. */
export function clearQueue(world: SimWorld, eid: number): void {
  world.orderQueues.delete(eid);
}

/** Append to the plan. */
export function enqueue(world: SimWorld, eid: number, order: QueuedOrder): void {
  const queue = world.orderQueues.get(eid);
  if (queue === undefined) world.orderQueues.set(eid, [order]);
  else if (queue.length < MAX_QUEUED_ORDERS) queue.push(order);
}

/** A plan longer than this is a misclick, not an intention. */
export const MAX_QUEUED_ORDERS = 24;

/** Where a hull will be once its plan is done, as far as the plan says: where a new leg starts. */
export function planEnd(world: SimWorld, eid: number): { x: number; y: number } {
  const last = world.orderQueues.get(eid)?.at(-1);
  if (last !== undefined) return orderAnchor(last);
  const moving = MoveOrder.active[eid] === 1;
  return moving
    ? { x: MoveOrder.x[eid]!, y: MoveOrder.y[eid]! }
    : { x: Position.x[eid]!, y: Position.y[eid]! };
}

/** Where a queued order pointed, for drawing. */
export function orderAnchor(order: QueuedOrder): { x: number; y: number } {
  return { x: order.x, y: order.y };
}
