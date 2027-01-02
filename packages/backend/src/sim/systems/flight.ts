/**
 * The flight — docs/systems-combat.md §15, docs/units.md "The carriers"
 * (wave 8 of docs/roster-plan.md, #838).
 *
 * A carrier is a hull with a deck and no gun; a flight is what the deck
 * builds. This system is the whole mechanism except its ending: the rebuild
 * clock, the launch and its noise, and what a craft in the water does with
 * itself. The ending is in `Match.reap`, beside the hold's, because the flight
 * dies with its carrier for the same reason the load does — guidance is the
 * carrier's — and a death has to be made real in one place.
 *
 * The inversion is worth stating once, because the two mechanisms read alike
 * and do opposite things: **a hold takes hulls out of the water and a deck
 * puts them in.** A carried hull loses its `Position`, which is what removes
 * it from every system; a craft has one from the moment it launches and is an
 * ordinary hull to every system there is. It is heard by the Echo pass, shot
 * at by guns and eaten by fauna with no special case anywhere — and §15 says
 * why that must stay true: the hidden information a carrier holds is *where
 * the carrier is*, which its flight does not answer. The one pair that is
 * special is a craft and its own carrier, and only in water rather than in
 * sound (#863): a craft steers round that hull in `movementSystem`, and
 * `separationSystem` moves only the craft when the two overlap.
 *
 * What this system does not do, deliberately:
 *
 * - **Aim.** A craft is armed, so `combatSystem` acquires and shoots for it
 *   exactly as it does for a Corvette. All this does is hand the craft its
 *   carrier's ordered target, which is what "they attack the carrier's target"
 *   means in a simulation that already has ordered targets.
 * - **Move it in any special way.** A craft takes plain `MoveOrder`s and is
 *   routed and heard like anything else under way. Going round its own
 *   carrier is the exception, above, and it lives in the two systems that
 *   move hulls rather than here: the launch ring below is world-frame, so a
 *   craft launched astern would otherwise shove the carrier into the gun.
 * - **Refuse it orders.** `Match.owns` does that, by the component: a craft
 *   takes no order of its own, exactly as a hull in a hold does not.
 */

import { addComponent, hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  DIRECTIONAL_SIGNATURE,
  FLIGHT,
  Faction,
  MOVEMENT,
  SelfEventKind,
  faunaStatsFor,
  statsFor,
  unitRadiusM,
  type FaunaSpecies,
  type UnitKind,
} from '@echoes/shared';
import {
  Craft,
  Fauna,
  Flightdeck,
  Health,
  Heading,
  MoveOrder,
  Ordnance,
  Owner,
  Position,
  SilentRunning,
  Spared,
  StaticEmitter,
  Unit,
  UnderConstruction,
  Velocity,
  Weapon,
} from '../components.ts';
import { applyFiringSpike } from './acoustics.ts';
import { clearQueue, waitsOnPhantom } from './orderQueue.ts';
import { orderTarget } from './chase.ts';
import { inWork } from './separation.ts';
import { raiseSelfEvent, spawnUnit } from '../world.ts';
import type { SimWorld } from '../world.ts';

const decks = defineQuery([Flightdeck, Position, Owner, Health, Unit]);
const flying = defineQuery([Craft, Position, Owner, Health, Unit]);
const targetables = defineQuery([Position, Owner, Health]);

/**
 * How close to its station a craft has to be before it stops steering for it.
 *
 * A craft that re-aimed at the ring every tick would never have `MoveOrder`
 * off, and a hull with a live move order does not stop to brawl on its own
 * (`combatSystem`) — so the tolerance is what lets a stationed flight return
 * fire at all. Generous, because the ring is a screen and not a formation.
 */
const STATION_TOLERANCE_M = 70;

/** Take a craft out of its carrier's flight, on its death or its carrier's. */
export function forgetCraft(world: SimWorld, eid: number): void {
  if (!hasComponent(world, Craft, eid)) return;
  const flight = world.flights.get(Craft.carrier[eid]!);
  if (flight === undefined) return;
  const at = flight.indexOf(eid);
  if (at >= 0) flight.splice(at, 1);
}

/**
 * Is this enemy something a deck should open for?
 *
 * The same filters `combatSystem`'s auto-acquire applies, and for the same
 * reasons: a mine is its enemy's to listen for or to ping, and a shoal is a
 * tell that guns are not to spend unasked. What is left — hulls, structures, and
 * the creatures that commit — is what §15's "a live enemy within the tether"
 * means.
 */
function worthLaunchingAt(world: SimWorld, eid: number): boolean {
  if (hasComponent(world, Ordnance, eid)) return false;
  if (hasComponent(world, StaticEmitter, eid)) return false;
  // A party its mission says is never fought (§4, #1239), as for a gun.
  if (hasComponent(world, Spared, eid)) return false;
  if (
    hasComponent(world, Fauna, eid) &&
    !Number.isFinite(faunaStatsFor(Fauna.species[eid] as FaunaSpecies).commit)
  ) {
    return false;
  }
  return true;
}

/** Is this point inside the hull's own cone? The Lance's gate (§5, §15). */
function insideCone(world: SimWorld, carrier: number, x: number, y: number): boolean {
  if (!hasComponent(world, Heading, carrier)) return false;
  const bearing = Math.atan2(y - Position.y[carrier]!, x - Position.x[carrier]!);
  let off = bearing - Heading.rad[carrier]!;
  off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
  return off <= (DIRECTIONAL_SIGNATURE.CONE_HALF_ANGLE_DEG * Math.PI) / 180;
}

/** Flat distance between two entities that both have a position. */
function rangeM(a: number, b: number): number {
  return Math.hypot(Position.x[b]! - Position.x[a]!, Position.y[b]! - Position.y[a]!);
}

/**
 * Has this carrier an order its flight can take: on a hull that lives, or on a phantom, shown inside
 * the tether?
 *
 * By the point its slot was shown and never by the hull's own place, as the chase itself goes
 * (docs/systems-combat.md §7). So a ping's lies and its true returns open the same deck and send the
 * same craft (docs/systems-echo.md §3). Read off the hull, with no hull behind a phantom, one right
 * click sorted the two: craft left their ring for the truth and stood by for the lie.
 */
function orderInReach(world: SimWorld, carrier: number): boolean {
  if (!hasComponent(world, Weapon, carrier)) return false;
  const target = Weapon.orderedTargetEid[carrier]!;
  const stands =
    target === 0
      ? waitsOnPhantom(world, carrier)
      : hasComponent(world, Health, target) &&
        Health.hp[target]! > 0 &&
        hasComponent(world, Position, target);
  const offX = Weapon.chaseX[carrier]! - Position.x[carrier]!;
  const offY = Weapon.chaseY[carrier]! - Position.y[carrier]!;
  return stands && Math.hypot(offX, offY) <= FLIGHT.TETHER_M;
}

/**
 * The nearest enemy inside the tether that this deck may launch at, or 0.
 *
 * Bounded by `FLIGHT.TETHER_M`, which is the one figure doing both of §15's
 * jobs: the reach a deck opens over is the reach its craft may operate at, so
 * a carrier can never put a craft somewhere it could not have launched at.
 */
function triggerFor(world: SimWorld, carrier: number, coneGated: boolean): number {
  const slot = Owner.slot[carrier]!;
  const candidates = targetables(world);
  let best = 0;
  let bestD: number = FLIGHT.TETHER_M;
  for (let i = 0; i < candidates.length; i++) {
    const other = candidates[i]!;
    // Counted where `combatSystem` counts its own walk, and for its reason:
    // the walk is the cost, whether or not the pair survives a filter.
    world.stepWork.acquisitionPairs++;
    if (Owner.slot[other] === slot || Health.hp[other]! <= 0) continue;
    if (!worthLaunchingAt(world, other)) continue;
    const d = rangeM(carrier, other);
    if (d > bestD) continue;
    if (coneGated && !insideCone(world, carrier, Position.x[other]!, Position.y[other]!)) continue;
    bestD = d;
    best = other;
  }
  return best;
}

/** Reused across craft and ticks: `Terrain.openPlace` writes here. */
const place = { x: 0, y: 0 };

/**
 * Put `place` where this craft stands on its carrier's ring, or on the nearest of it
 * that is water at the craft's depth (`Terrain.openPlace`, #2390) and no building's
 * (#2398), and return its bearing. One in the rock or in a footprint is one a craft
 * never reaches: it would be under a move order for good, and a hull that is does not
 * open fire on its own. So it is still where the carrier has left the craft's band for
 * ground that refuses it all round.
 */
function toStation(
  world: SimWorld,
  carrier: number,
  station: number,
  places: number,
  depthM: number
): number {
  const angle = (station / Math.max(1, places)) * Math.PI * 2;
  const x = Position.x[carrier]!;
  const y = Position.y[carrier]!;
  const radiusM = unitRadiusM(statsFor(Unit.kind[carrier] as UnitKind).flight!.craft);
  const free = (px: number, py: number) => !inWork(world, px, py, radiusM, depthM);
  return world.terrain.openPlace(x, y, FLIGHT.STATION_RING_M, angle, depthM, place, free);
}

/**
 * One craft into the water, off this carrier's ring and at its depth.
 *
 * The ring index is `Flightdeck.launched` rather than anything random: where a
 * craft enters the water has to be a function of the simulation's own history
 * or two runs of one match diverge, which `stateHash.ts` exists to catch.
 */
function launch(world: SimWorld, carrier: number): void {
  const deck = statsFor(Unit.kind[carrier] as UnitKind).flight!;
  const places = deck.capacity;
  const station = Flightdeck.launched[carrier]! % places;
  const ring = unitRadiusM(Unit.kind[carrier] as UnitKind) * FLIGHT.LAUNCH_RING_RADII;
  const depthM = Position.depth[carrier]!;
  // On its station's own bearing, so that it need not go round its carrier to it.
  const bearing = toStation(world, carrier, station, places, depthM);
  const angle = Number.isNaN(bearing) ? (station / places) * Math.PI * 2 : bearing;
  world.terrain.openPlace(Position.x[carrier]!, Position.y[carrier]!, ring, angle, depthM, place);

  const eid = spawnUnit(world, {
    kind: deck.craft,
    slot: Owner.slot[carrier]!,
    faction: Owner.faction[carrier] as Faction,
    x: place.x,
    y: place.y,
    // The band the carrier is holding, and the only one this craft will ever
    // have: §15's depth rule is the hull having no drive for the column, so
    // the depth it is launched into is the depth it dies at.
    depth: depthM,
    heading: hasComponent(world, Heading, carrier) ? Heading.rad[carrier]! : 0,
  });

  addComponent(world, Craft, eid);
  Craft.carrier[eid] = carrier;
  Craft.enduranceRemainingS[eid] = FLIGHT.ENDURANCE_S;
  Craft.station[eid] = station;

  let flight = world.flights.get(carrier);
  if (flight === undefined) {
    flight = [];
    world.flights.set(carrier, flight);
  }
  flight.push(eid);

  Flightdeck.aboard[carrier] = Flightdeck.aboard[carrier]! - 1;
  Flightdeck.launched[carrier] = Flightdeck.launched[carrier]! + 1;
  Flightdeck.launchRemainingS[carrier] = FLIGHT.LAUNCH_INTERVAL_S;

  // The deck opening, and the one loud thing a carrier ever does. On the hull
  // and never on the craft (§15), through the same path a discharge takes — so
  // an ordered launch out of Silent Running breaks that silence at the usual
  // +40, exactly as an ordered shot does.
  if (applyFiringSpike(carrier, FLIGHT.LAUNCH_SIG)) {
    raiseSelfEvent(world, { kind: SelfEventKind.BreakSilence, eid: carrier });
  }
}

export function flightSystem(world: SimWorld, destroyed: number[]): void {
  const dt = world.dt;

  // The craft first, so a cell that runs out this tick frees its place on the
  // deck this tick: the rebuild clock below reads what is actually in the
  // water, and a deck that waited a tick to notice would drift one launch
  // behind its own losses over a long match.
  const craft = flying(world);
  for (let i = 0; i < craft.length; i++) {
    const eid = craft[i]!;
    if (Health.hp[eid]! <= 0) continue;

    Craft.enduranceRemainingS[eid] = Craft.enduranceRemainingS[eid]! - dt;
    if (Craft.enduranceRemainingS[eid]! <= 0) {
      // Not a kill: nobody is credited, no residue is laid, and the Drift is
      // not billed for it. The cell simply stops (§15).
      Health.hp[eid] = 0;
      forgetCraft(world, eid);
      destroyed.push(eid);
      continue;
    }

    const carrier = Craft.carrier[eid]!;
    // A carrier that is gone takes its flight with it in `Match.reap`, on the
    // tick it dies. Anything else here is a carrier mid-death this tick, and
    // the craft simply holds its course until reap makes both deaths real.
    if (!hasComponent(world, Position, carrier) || Health.hp[carrier]! <= 0) continue;

    // A target the carrier has left behind is not the flight's business: the
    // tether bounds what a flight may be sent at, not only where it may go, so
    // the two halves of §15's one figure cannot disagree.
    const inReach = orderInReach(world, carrier);

    if (rangeM(eid, carrier) > FLIGHT.TETHER_M) {
      // Recalled. Whatever it was doing is dropped — the craft is outside the
      // water its carrier can guide it in, and coming back is the only order
      // it has.
      if (hasComponent(world, Weapon, eid)) Weapon.orderedTargetEid[eid] = 0;
      MoveOrder.x[eid] = Position.x[carrier]!;
      MoveOrder.y[eid] = Position.y[carrier]!;
      MoveOrder.active[eid] = 1;
      continue;
    }

    if (inReach) {
      // Chased to the point the carrier's slot was shown, as the carrier
      // would chase it (#1247).
      const ordered = Weapon.orderedTargetEid[carrier]!;
      const x = Weapon.chaseX[carrier]!;
      const y = Weapon.chaseY[carrier]!;
      if (hasComponent(world, Weapon, eid)) {
        orderTarget(eid, ordered, x, y, Weapon.chaseHeard[carrier] === 1);
      }
      // Behind a phantom there is nobody for `combatSystem` to chase, so the
      // craft is moved there, and lies there as one does that lost the truth.
      if (ordered === 0) {
        const offM = Math.hypot(x - Position.x[eid]!, y - Position.y[eid]!);
        MoveOrder.x[eid] = x;
        MoveOrder.y[eid] = y;
        MoveOrder.active[eid] = offM > MOVEMENT.ARRIVAL_EPSILON_M ? 1 : 0;
      }
      continue;
    }

    // Nothing ordered: the craft is released to fight what it can reach on its
    // own (`combatSystem` auto-acquires for it, as for any armed hull) and to
    // stand on its ring otherwise.
    if (hasComponent(world, Weapon, eid)) Weapon.orderedTargetEid[eid] = 0;
    const places = statsFor(Unit.kind[carrier] as UnitKind).flight?.capacity ?? 1;
    toStation(world, carrier, Craft.station[eid]!, places, Position.depth[eid]!);
    if (Math.hypot(place.x - Position.x[eid]!, place.y - Position.y[eid]!) > STATION_TOLERANCE_M) {
      MoveOrder.x[eid] = place.x;
      MoveOrder.y[eid] = place.y;
      MoveOrder.active[eid] = 1;
    } else if (MoveOrder.active[eid] === 1) {
      // On station. The order is dropped rather than left running, because a
      // hull with a live move order does not return fire on its own.
      MoveOrder.active[eid] = 0;
      Velocity.x[eid] = 0;
      Velocity.y[eid] = 0;
      clearQueue(world, eid);
      world.paths.delete(eid);
    }
  }

  const carriers = decks(world);
  for (let i = 0; i < carriers.length; i++) {
    const eid = carriers[i]!;
    if (Health.hp[eid]! <= 0) continue;
    // A hull still on the ways has no deck crew yet — the half-built turret's
    // rule, and it can only be reached by a mission seating one.
    if (hasComponent(world, UnderConstruction, eid)) continue;

    // A carrier has no gun, so `combatSystem` never rules on its order as it
    // rules on a gun's: a target dead or aboard a transport is let go here
    // (#1318). Held, the order kept any plan behind it waiting for good and
    // sent the flight after the hull again the moment it landed.
    if (hasComponent(world, Weapon, eid)) {
      const ordered = Weapon.orderedTargetEid[eid]!;
      if (
        ordered !== 0 &&
        (!hasComponent(world, Health, ordered) ||
          Health.hp[ordered]! <= 0 ||
          !hasComponent(world, Position, ordered))
      ) {
        Weapon.orderedTargetEid[eid] = 0;
      }
    }

    const deck = statsFor(Unit.kind[eid] as UnitKind).flight!;
    const flight = world.flights.get(eid);
    const alive = flight === undefined ? 0 : flight.length;

    // The rebuild clock. `capacity` counts the shed and the water together, so
    // a full flight builds nothing and a craft lost starts the clock.
    if (Flightdeck.aboard[eid]! + alive < deck.capacity) {
      if (Flightdeck.rebuildRemainingS[eid]! <= 0) {
        Flightdeck.rebuildRemainingS[eid] = deck.rebuildS;
      } else {
        Flightdeck.rebuildRemainingS[eid] = Flightdeck.rebuildRemainingS[eid]! - dt;
        if (Flightdeck.rebuildRemainingS[eid]! <= 0) {
          Flightdeck.aboard[eid] = Flightdeck.aboard[eid]! + 1;
          Flightdeck.rebuildRemainingS[eid] = 0;
        }
      }
    } else {
      Flightdeck.rebuildRemainingS[eid] = 0;
    }

    if (Flightdeck.launchRemainingS[eid]! > 0) {
      Flightdeck.launchRemainingS[eid] = Math.max(0, Flightdeck.launchRemainingS[eid]! - dt);
      continue;
    }
    if (Flightdeck.aboard[eid]! <= 0) continue;

    const coneGated = deck.coneGatedLaunch === true;
    if (
      orderInReach(world, eid) &&
      (!coneGated || insideCone(world, eid, Weapon.chaseX[eid]!, Weapon.chaseY[eid]!))
    ) {
      launch(world, eid);
      continue;
    }

    // Unordered, the deck opens on its own — unless the hull is running
    // silent, which is `combatSystem`'s rule for guns applied to the hull that
    // has none: a silent hull volunteers nothing, and an order overrides it.
    const silent = hasComponent(world, SilentRunning, eid) && SilentRunning.active[eid] === 1;
    if (silent) continue;
    // Nor does a spared party's deck, until somebody fires on it (§4, #1239).
    if (hasComponent(world, Spared, eid)) continue;
    if (triggerFor(world, eid, coneGated) !== 0) launch(world, eid);
  }
}
