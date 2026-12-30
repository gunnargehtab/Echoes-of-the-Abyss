/**
 * Combat system — direct-fire weapons for units and the Sentinel Turret.
 *
 * Two behaviours, both classic RTS:
 *   - an ordered attack chases its target until in range, then holds and fires;
 *   - anything armed and otherwise unoccupied returns fire at the nearest
 *     enemy inside weapon range.
 *
 * Auto-engagement deliberately ignores the Echo Layer's resolution tiers:
 * weapon ranges (400-900 m) sit far inside the distances at which any combat
 * hull is passively audible, so "in weapon range" implies "heard". Running
 * silent is the exception — a silent unit holds its fire rather than
 * volunteering the +40 break-silence spike, unless the player orders the shot.
 *
 * Every discharge goes through applyFiringSpike: firing is loud, and the first
 * shot of an ambush is the loudest (docs/systems-echo.md §6).
 */

import { hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  EchoMarkKind,
  Faction,
  ORDNANCE,
  OrdnanceKind,
  SelfEventKind,
  damageMultiplierFor,
  faunaStatsFor,
  firingSigFor,
  rankGunFactor,
  statsFor,
  structureStatsFor,
  type FaunaSpecies,
  type StructureKind,
  type UnitKind,
  MOVEMENT,
} from '@echoes/shared';
import {
  Acoustic,
  Fauna,
  Health,
  MoveOrder,
  Ordnance,
  Owner,
  Position,
  SilentRunning,
  Spared,
  StaticEmitter,
  Structure,
  Velocity,
  UnderConstruction,
  Unit,
  Veterancy,
  Weapon,
  Posture,
} from '../components.ts';
import { applyFiringSpike } from './acoustics.ts';
import { dropPlan, offGroundOf } from './movement.ts';
import { creditWound, isDriven, wound } from './fauna.ts';
import { wakeSpared } from './spared.ts';
import { isInterceptable } from './ordnance.ts';
import { creditDealt, creditTaken, removedHull } from './rank.ts';
import { raiseSelfEvent } from '../world.ts';
import type { SimWorld } from '../world.ts';

/**
 * Battle-site intensity added per discharge.
 *
 * TUNABLE. Sized so a brief exchange leaves a faint mark and a sustained fight
 * saturates one: roughly a dozen shots on the same ground reads as a full
 * battle site. Residue should reward a scout for arriving, not for existing.
 */
const BATTLE_MARK_PER_SHOT = 0.09;

const shooters = defineQuery([Weapon, Position, Owner, Health]);
const targetables = defineQuery([Position, Owner, Health]);
/** Ordnance a gun could engage — the point-defence candidate set. */
const interceptable = defineQuery([Ordnance, Position, Owner, Health]);

/**
 * Below this speed a hull counts as stationary for a gun gated on standing
 * still. The same figure acoustics uses to tell idle from cruise, so "quiet
 * because it stopped" and "able to fire because it stopped" agree about what
 * stopped means.
 */
const STATIONARY_EPSILON_MPS = 0.01;

interface WeaponProfile {
  damage: number;
  /**
   * What this weapon does to a *structure* (docs/systems-combat.md §9, "One
   * weapon, two numbers").
   *
   * Carried beside `damage` rather than resolved at the call site, because
   * `profileFor` is the single place a damage number is produced and the two
   * faction traits that bend one bend both — a Consortium Furnace cutting at
   * SIG 75 has the Klaxon's +12% on its cutters, and it would be strange for it
   * not to.
   */
  structureDamage: number;
  rangeM: number;
  cooldownS: number;
  firingSig: number;
  /**
   * Auto-acquire takes the loudest live enemy in range rather than the nearest
   * (docs/systems-combat.md §11.5, the Derrick).
   *
   * On the profile rather than read from the stat block at the loop, because
   * the loop runs once per candidate per shooter and this is a property of the
   * shooter: hoisting it keeps one branch out of the pair test that
   * `stepWork.ts` counts.
   */
  byLoudness: boolean;
  /**
   * Perceived loudness above which this weapon's damage is multiplied
   * (§11.5, the Responsory), or `undefined` for every other gun in the game.
   */
  loudTargetSig?: number;
  /** The multiplier above that threshold; 1 where there is no threshold. */
  loudTargetMultiplier: number;
}

/**
 * What this shooter's weapon does, doctrine included.
 *
 * The single place a damage number and a firing signature are produced, which
 * is why the two faction traits that bend them belong here rather than at the
 * call sites (docs/systems-combat.md §11):
 *
 *   - the **Klaxon** reads the hull's live SIG, so the Consortium switches its
 *     own bonus on by being loud rather than by owning a stat;
 *   - the **energy class** replaces the hull's kinetic burst outright for the
 *     Knights, because §3 lists the two as different weapons rather than as a
 *     discount on one.
 *
 * Structures take the same doctrine as the navy that built them: a Consortium
 * Sentinel Turret is a Consortium gun.
 *
 * A hull's rank multiplies its gun here too (docs/systems-progression.md §3),
 * both numbers, as the Klaxon does: "+5% gun damage" a rank, and the two
 * compound, which is §3's Consortium row. Only here, because only a gun
 * passes through here — "torpedo damage is untouched". A turret has no rank.
 */
function profileFor(world: SimWorld, eid: number): WeaponProfile {
  const faction = Owner.faction[eid] as Faction;
  const doctrine = damageMultiplierFor(faction, Acoustic.sig[eid] ?? 0);

  if (hasComponent(world, Unit, eid)) {
    const stats = statsFor(Unit.kind[eid] as UnitKind);
    const multiplier = doctrine * rankGunFactor(Veterancy.rank[eid] ?? 0);
    return {
      damage: stats.attackDamage * multiplier,
      // A hull that says nothing about walls hits one exactly as hard as it
      // hits a hull, which is every hull outside the siege row.
      structureDamage: (stats.attackDamageStructure ?? stats.attackDamage) * multiplier,
      rangeM: stats.attackRangeM,
      cooldownS: stats.attackCooldownS,
      firingSig: firingSigFor(faction, stats.sigFiringBurst),
      // The two rules of the mid-tier (docs/systems-combat.md §11.5). Both are
      // per-hull and absent everywhere else, so every other gun is untouched.
      byLoudness: stats.acquiresByLoudness === true,
      loudTargetSig: stats.loudTargetSigThreshold,
      loudTargetMultiplier: stats.loudTargetDamageMultiplier ?? 1,
    };
  }
  const stats = structureStatsFor(Structure.kind[eid] as StructureKind);
  return {
    damage: (stats.attackDamage ?? 0) * doctrine,
    // No structure in the roster is a siege engine, so a turret shoots a wall
    // with the same shell it shoots a hull with.
    structureDamage: (stats.attackDamage ?? 0) * doctrine,
    rangeM: stats.attackRangeM ?? 0,
    cooldownS: stats.attackCooldownS ?? 1,
    firingSig: firingSigFor(faction, stats.sigFiringBurst ?? 0),
    // No structure in the roster carries either mid-tier rule: a turret is a
    // Corvette bolted down, and both rules are a hull's argument.
    byLoudness: false,
    loudTargetMultiplier: 1,
  };
}

/**
 * Whether a gun may still hold this as its ordered target.
 *
 * The ordnance clause is a fog-of-war fix as much as a combat rule, and it
 * lives *here* rather than in `Match.orderAttackContact` for that reason.
 *
 * Only ordnance with a hull to shoot off may be engaged: a torpedo has 40 HP
 * and point defence is a real answer to it, while a mine has none and a
 * minefield you could delete with gunfire would stop being a wall you route
 * around (docs/systems-combat.md §5). That much was always the intent.
 *
 * Refusing it at the *order* was the mistake. The refusal returned before the
 * plan was touched, so accepting and refusing left the ordering player's own
 * hull in visibly different states — plan wiped or plan intact — and that
 * difference is published straight back to them in `queuedOrders`. It answered
 * "is this ordnance without a hull?" for free, at Tier 1 or 2, when the Echo
 * Layer does not attach `contact.ordnance` until Tier 3. The sharpest case is
 * the Noisemaker: SIG 70, as loud as a cruising Cruiser and meant to be
 * mistaken for one, unmasked by a single attack order costing nothing.
 *
 * Declining here instead makes the order behave exactly like any other, and
 * the target simply reads as no longer valid — the same thing the player sees
 * when a contact dies or slips away. The gun falls through to auto-acquire.
 */
function targetAlive(world: SimWorld, eid: number): boolean {
  if (eid === 0 || !hasComponent(world, Health, eid) || Health.hp[eid]! <= 0) return false;
  // Aboard a transport: alive, but out of the water (systems/carrying.ts), so
  // no gun can reach it. Held, the order held the gun on nothing for good,
  // since an ordered target overrides acquisition (#1318).
  if (!hasComponent(world, Position, eid)) return false;
  if (hasComponent(world, Ordnance, eid) && !isInterceptable(Ordnance.kind[eid] as OrdnanceKind)) {
    return false;
  }
  return true;
}

/**
 * Distance from a shooter to a target, **including depth**.
 *
 * Guns used to measure on the map alone, and the consequence was not subtle:
 * a hull could shoot something 1,400 m below it as easily as something
 * alongside, because the water column simply was not in the arithmetic. That
 * made docs/systems-combat.md §8 false in its most load-bearing sentence — "the
 * Directorate below is safe from guns, not from ordnance that falls" — and left
 * depth charges answering a problem that did not exist.
 *
 * The Echo Layer still resolves on horizontal distance alone, and that
 * asymmetry is deliberate rather than an oversight: depth is a commitment timer
 * in the acoustic model and a real distance in the physical one. Hearing
 * something is not the same as being able to shoot it, and this is the line
 * between those two facts.
 */
function engagementRangeM(shooter: number, target: number): number {
  return Math.hypot(
    Position.x[target]! - Position.x[shooter]!,
    Position.y[target]! - Position.y[shooter]!,
    Position.depth[target]! - Position.depth[shooter]!
  );
}

/**
 * The nearest interceptable piece of enemy ordnance inside terminal range, or 0.
 *
 * Bounded by the *smaller* of the weapon's own reach and the point-defence
 * range: a Cruiser's 900 m gun does not get a 900 m anti-torpedo umbrella, and
 * a short-ranged hull cannot reach further at ordnance than it can at a ship.
 * §5 is explicit that this is a terminal engagement — the last quarter
 * kilometre, not an escort screen.
 *
 * `inbound` is the tick's list, built once by `combatSystem` rather than
 * re-derived here. Since #617 every armed hull reaches this scan instead of
 * only the idle ones, which multiplies the list's length by the shooter count
 * on the 60 Hz path; the kind and liveness filters are properties of the round
 * rather than of the gun, so they are paid once per round up there instead of
 * once per (shooter, round) pair down here. What is left is the walk itself,
 * and that is counted, exactly as the hull loop's is.
 */
function nearestInboundOrdnance(
  world: SimWorld,
  shooter: number,
  slot: number,
  weaponRangeM: number,
  inbound: readonly number[]
): number {
  const reach = Math.min(weaponRangeM, ORDNANCE.POINT_DEFENCE.RANGE_M);
  let best = 0;
  let bestD = reach;

  for (let i = 0; i < inbound.length; i++) {
    const other = inbound[i]!;
    world.stepWork.acquisitionPairs++;
    if (Owner.slot[other] === slot) continue;
    const d = engagementRangeM(shooter, other);
    if (d > bestD) continue;
    bestD = d;
    best = other;
  }
  return best;
}

export function combatSystem(world: SimWorld, destroyed: number[]): void {
  const dt = world.dt;
  const entities = shooters(world);
  const candidates = targetables(world);

  // Point defence's candidate list for this tick, and the gate on the whole
  // scan: an empty list costs every shooter nothing at all, which is the
  // ordinary case, because most ticks of most matches have no ordnance in the
  // water. Mines are what the kind filter removes here — they are ordnance and
  // they are never interceptable (§5: a mine is not inbound, it is *there*) —
  // and a wall of them is exactly the board where paying that filter once per
  // gun per tick would have hurt.
  const inbound: number[] = [];
  const ordnanceInWater = interceptable(world);
  for (let i = 0; i < ordnanceInWater.length; i++) {
    const oid = ordnanceInWater[i]!;
    if (Health.hp[oid]! <= 0) continue;
    if (!isInterceptable(Ordnance.kind[oid] as OrdnanceKind)) continue;
    inbound.push(oid);
  }

  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;
    // A half-built turret has no live fire control yet.
    if (hasComponent(world, UnderConstruction, eid)) continue;

    if (Weapon.cooldownRemainingS[eid]! > 0) {
      Weapon.cooldownRemainingS[eid] = Math.max(0, Weapon.cooldownRemainingS[eid]! - dt);
    }

    const profile = profileFor(world, eid);
    // A siege hull's hull figure can be tiny and its wall figure large, so a
    // gate on the first alone would have switched the Furnace's cutters off.
    if (profile.damage <= 0 && profile.structureDamage <= 0) continue;

    // A gun gated on standing still (docs/units.md, the Tocsin). Read from
    // velocity rather than from an order, for acoustics' reason: what matters
    // is whether the hull is actually moving, not what it was told to do.
    if (
      hasComponent(world, Unit, eid) &&
      statsFor(Unit.kind[eid] as UnitKind).firesOnlyStationary === true
    ) {
      if (Math.hypot(Velocity.x[eid] ?? 0, Velocity.y[eid] ?? 0) > STATIONARY_EPSILON_MPS) {
        continue;
      }
    }

    const slot = Owner.slot[eid]!;
    const isMobile = hasComponent(world, MoveOrder, eid);
    const silent = hasComponent(world, SilentRunning, eid) && SilentRunning.active[eid] === 1;
    // A spared party volunteers nothing either (§4, #1239): its guns hold until
    // somebody fires on it, point defence included, as silence holds it — or
    // a torpedo fired at the party would be shot down and never land, and the
    // party never wake (#1254). `wakeSpared` lifts the tag when a blow lands.
    const spared = hasComponent(world, Spared, eid);
    const posture = hasComponent(world, Posture, eid);
    // Attack-move (#435): bound somewhere, and fighting whatever it meets on
    // the way. Hold position: fighting whatever comes, and going nowhere.
    const engaging = posture && Posture.engage[eid] === 1;
    const holding = posture && Posture.hold[eid] === 1;

    let target = Weapon.orderedTargetEid[eid]!;
    let ordered = targetAlive(world, target);
    // Held, with its ordered target out of reach: the order stands — the
    // hull will take the shot if the target comes close — but a held gun's
    // job is what is in range now, so it acquires like an idle one meanwhile.
    const orderStands = ordered && holding && engagementRangeM(eid, target) > profile.rangeM;
    if (orderStands) {
      ordered = false;
      target = 0;
    }
    // Point defence first, and only inside the terminal range
    // (docs/systems-combat.md §5, §11.5). A gun with an inbound torpedo 250 m
    // away has something better to shoot than the hull that launched it — but
    // the choice is the mechanic, not a shield: this consumes the same cooldown
    // as any other shot, so a saturation volley still gets through and the
    // launcher gets a free cycle out of every torpedo it spends.
    //
    // Above the ordered branch rather than inside it (#617). It used to sit
    // under `if (!ordered)`, so a hull holding a live ordered target never ran
    // the scan — not losing a contention, never looking — and §2's leg of the
    // weapon triangle was unavailable to precisely the hull most likely to be
    // torpedoed. §11.5's "an ordered target still overrides" is about
    // acquisition, and a round already in the water is not an acquisition.
    //
    // Unlike the hull loop below, ordnance here is not a detection problem:
    // a torpedo runs at SIG 60, which is louder than most of the roster's
    // cruise, and at 250 m it is not merely audible but deafening. The
    // header's "in range implies heard" licence holds here for real.
    const intercept =
      !silent && !spared && inbound.length > 0
        ? nearestInboundOrdnance(world, eid, slot, profile.rangeM, inbound)
        : 0;
    // A gun choosing, not a mode switch: the order is not cancelled, and on
    // the next cycle the hull goes back to shelling the launcher. It is also
    // not a *movement* act, under any order: the halt below is for a hull, so
    // a hull chasing a distant ordered target, or crossing water on an
    // attack-move, keeps its course the tick it intercepts (#991).
    const pdOverride = ordered && intercept !== 0;

    if (!ordered) {
      if (!orderStands) Weapon.orderedTargetEid[eid] = 0;
      target = intercept;
      // Auto-acquire: nearest live enemy in range. Silent hulls hold fire, and
      // units already travelling somewhere do not stop to brawl on their own —
      // unless they were told to: an attack-move is the order to do exactly
      // that, and is the one order that lets a force advance into water it
      // cannot see, which in this game is most of it.
      const busy = isMobile && MoveOrder.active[eid] === 1 && !engaging;

      if (target === 0 && !silent && !spared && !busy) {
        let bestDistance = profile.rangeM;
        // Below every hull's SIG floor, so the first candidate that survives
        // the filters always beats it — a Derrick with one silent enemy in
        // range still shoots it.
        let bestSig = -1;
        const byLoudness = profile.byLoudness;
        for (let j = 0; j < candidates.length; j++) {
          const other = candidates[j]!;
          // Counted before the filters, because the walk itself is the cost
          // this budget is watching: every shooter reaching this loop touches
          // every targetable entity on the map whether or not the pair
          // survives a single test. See sim/stepWork.ts.
          world.stepWork.acquisitionPairs++;
          if (Owner.slot[other] === slot || Health.hp[other]! <= 0) continue;
          // Ordnance is never auto-acquired by a gun.
          //
          // The header's licence for ignoring resolution tiers is that weapon
          // ranges sit inside the distance at which any combat *hull* is
          // audible, so "in range" implies "heard". Ordnance breaks that: a
          // mine sits at SIG 2 and is inaudible at any range, so a turret that
          // swung onto one would be shooting something it could not possibly
          // have detected — a maphack expressed as gunfire. Engaging a torpedo
          // is point defence, and point defence is a deliberate act
          // (docs/systems-combat.md §5), so it gets its own path rather than
          // falling out of the auto-acquire loop.
          if (hasComponent(world, Ordnance, other)) continue;
          // Nor is an authored static emitter — the mine's argument again:
          // between strikes the taps sit at SIG 0 and are inaudible at any
          // range, so a gun that swung onto one would be shooting something it
          // could not possibly have detected. An *ordered* shot at its resolved
          // contact still lands — the emitter carries authored hp and a player
          // may spend shells on struck iron — and refusing the order instead
          // would unmask it, the Noisemaker lesson above.
          if (hasComponent(world, StaticEmitter, other)) continue;
          // Nor is a party its mission says is never fought (§4, #1239): the
          // watch that only counts, the column that only moves, the rim that
          // only attends, the element that is never engaged (#1269).
          // Hostility is the slot, so without this a gun swung onto them of
          // its own accord and ended them with no order given. An ordered
          // attack still lands, and wakes the party: shooting one is the
          // player's decision.
          if (hasComponent(world, Spared, other)) continue;
          // Nor is a harmless ambient creature — the mine's argument a third
          // time. A Lampfry shoal glows at SIG 4 and is inaudible to any gun
          // at any range it could shoot from, so a turret swinging onto one
          // is firing on something it never heard. It is also the tell layer:
          // guns sweeping shoals by default would quietly delete §4's scatter
          // mechanic and bill Drift Health for it. An *ordered* shot at a
          // resolved shoal still lands — burning a region's tells is a choice
          // the design prices (docs/bestiary.md §6), not one it makes for you.
          if (
            hasComponent(world, Fauna, other) &&
            !Number.isFinite(faunaStatsFor(Fauna.species[other] as FaunaSpecies).commit)
          ) {
            continue;
          }
          const d = engagementRangeM(eid, other);
          // The Derrick's rule (docs/systems-combat.md §11.5): the loudest in
          // range, not the nearest. The range bound and every filter above are
          // untouched — what changes is only which of the survivors wins.
          //
          // `Acoustic.sig` and not the hull's listed figure, because listed is
          // not what anything is: the posture chain, a hold's load, a Veil's
          // cut and the Klaxon's own line are all already in it by the time
          // this runs (`acousticsSystem` writes it every tick, before this).
          // So a hull that just fired is loud here, and one running silent is
          // not, which is the whole of what the gun is for.
          //
          // A tie goes to the candidate met first, since `>` keeps the one it
          // holds, where the distance rule's `<=` hands its ties to the one met
          // last. "First" is query order: the order entities entered the
          // query, a removal moving the last into its gap — not entity id. The
          // same match builds the same order, so a replay agrees with itself.
          //
          // The nearest-first branch gets its range bound from `bestDistance`
          // starting at the gun's reach; this one has to say it (#1219).
          // Without it the loudest enemy on the map won, out of reach, and an
          // unordered gun does not chase, so the Derrick held it and fired at
          // nothing while an enemy stood inside its range.
          if (byLoudness) {
            if (d > profile.rangeM) continue;
            const sig = Acoustic.sig[other]!;
            if (sig > bestSig) {
              bestSig = sig;
              target = other;
            }
          } else if (d <= bestDistance) {
            bestDistance = d;
            target = other;
          }
        }
      }
    } else if (pdOverride) {
      target = intercept;
    }
    if (target === 0) {
      // Nothing to fight: an attack-move that stopped to fight resumes its
      // course, and one that has reached it is spent.
      if (engaging && isMobile && MoveOrder.active[eid] === 0) {
        const toX = Posture.engageX[eid]!;
        const toY = Posture.engageY[eid]!;
        const dx = toX - Position.x[eid]!;
        const dy = toY - Position.y[eid]!;
        const there = dx * dx + dy * dy <= MOVEMENT.ARRIVAL_EPSILON_M * MOVEMENT.ARRIVAL_EPSILON_M;
        // Reached as `movementSystem` reads it: over the ground of its point as well (#2428).
        if (!there || offGroundOf(world, eid, toX, toY)) {
          MoveOrder.x[eid] = toX;
          MoveOrder.y[eid] = toY;
          MoveOrder.active[eid] = 1;
        } else {
          Posture.engage[eid] = 0;
        }
      }
      continue;
    }

    const distance = engagementRangeM(eid, target);

    // A siege hull at work is loud for as long as the work lasts, not only on
    // the tick a cycle lands (docs/units.md, the Furnace's cutters at 75 and
    // the Tocsin's bell at 88). Written as a floor for acoustics to read, the
    // same arrangement `liftCutSig` and `soundingSig` use and for the same
    // reason: the system that knows the hull is engaged is not the system that
    // computes SIG, and this pass runs before that one.
    //
    // "Engaged and in range" rather than "fired", because a cutter between
    // cycles is still cutting — the two-second gap is a reload, not a pause in
    // the noise.
    if (distance <= profile.rangeM && hasComponent(world, Unit, eid)) {
      const working = statsFor(Unit.kind[eid] as UnitKind).sigWorking;
      if (working !== undefined) world.siegeWorkSig.set(eid, working);
    }

    if (distance > profile.rangeM) {
      // Only an explicit order chases; auto-acquired targets were in range by
      // construction. Turrets have no MoveOrder and simply wait, and so does
      // a hull holding position — it was told to.
      //
      // To where the slot was shown the target, never to the target (#1247):
      // the ghost at Tier 2, the truth at Tier 3 and above, and nowhere newer
      // once the slot stops hearing it (`orderTarget`, chase.ts). Chasing
      // `Position` steered a hull at a fix its slot never had.
      if (ordered && isMobile && !holding) {
        // Arrived at a point no pass has shown the target at since: the chase
        // ends here and finds water, as a phantom's leg does, and the plan
        // moves on (#1381). Ahead of `movementSystem`, by its own test, so a
        // leg on a lost truth ends on the very tick one on a lie would; an
        // order that stood until the target died held the plan behind the
        // truth and sorted the two for the price of a trip.
        if (
          Weapon.chaseHeard[eid] === 0 &&
          Math.hypot(
            Weapon.chaseX[eid]! - Position.x[eid]!,
            Weapon.chaseY[eid]! - Position.y[eid]!
          ) <= MOVEMENT.ARRIVAL_EPSILON_M
        ) {
          Weapon.orderedTargetEid[eid] = 0;
          MoveOrder.active[eid] = 0;
          // Through `dropPlan`, so a hull a route dived on the way is owed
          // back to its depth (docs/free-water-slice.md §9).
          dropPlan(world, eid);
          continue;
        }
        MoveOrder.x[eid] = Weapon.chaseX[eid]!;
        MoveOrder.y[eid] = Weapon.chaseY[eid]!;
        MoveOrder.active[eid] = 1;
      }
      continue;
    }

    if (target !== intercept && (ordered || engaging) && isMobile && MoveOrder.active[eid] === 1) {
      // In range: hold position to shoot. An attack-move keeps its course in
      // `Posture` and takes it up again when there is nothing left to fight.
      //
      // A round in the water is not a fight (#991). An attack-move that
      // stopped for one sat still until the round was gone, so a Corvette
      // under two torpedoes took the second, where the same hull on a plain
      // move kept it chasing until the gun came round again. Nor does an
      // intercept start a hull that stopped for a hull: only the branch above,
      // with nothing left to shoot, resumes the course.
      MoveOrder.active[eid] = 0;
    }

    if (Weapon.cooldownRemainingS[eid]! > 0) continue;
    Weapon.cooldownRemainingS[eid] = profile.cooldownS;
    if (applyFiringSpike(eid, profile.firingSig)) {
      raiseSelfEvent(world, { kind: SelfEventKind.BreakSilence, eid });
    }
    // The owner sees their own gun fire (#1511): one event a shot. Every
    // gun's cooldown is over the 0.2 s between Echo passes, so the drain's
    // one-per-entity-and-kind never folds two shots of one gun together. The
    // target goes with it, not a bearing: a gun may be shooting at a Tier-1
    // return or a Tier-2 ghost, so the drain aims the bearing at what the
    // owner was shown of it, which only the Echo layer knows.
    raiseSelfEvent(world, {
      kind: SelfEventKind.Fired,
      eid,
      target,
      fromX: Position.x[eid]!,
      fromY: Position.y[eid]!,
    });
    // Residue, laid down at the target rather than the shooter: a scout that
    // finds a battle site should find where the fighting *was*, and the losing
    // side is the one that stayed still (docs/systems-echo.md §7).
    //
    // A small increment per discharge, merged by the layer, so intensity ends
    // up meaning "how much shooting happened here" rather than "shooting
    // happened here" — a skirmish and a massacre read differently.
    world.marks.add(
      EchoMarkKind.Battle,
      Position.x[target]!,
      Position.y[target]!,
      Position.depth[target]!,
      BATTLE_MARK_PER_SHOT
    );
    // A creature under a mission beat gives no hull to a shell. The shot is
    // real — fired, loud, residue laid — and the colossus does not care: an
    // authored transit happens when its document says it does, and twelve
    // idle guns at a muster are not the document (`isDriven`, #349).
    if (isDriven(world, target)) continue;
    // One weapon, two numbers, chosen by what it hit (§9). A wall and a hull
    // are different target classes and always were; until wave 4 no weapon had
    // an opinion about which it was shooting.
    // The Responsory's rule (docs/systems-combat.md §11.5): paid by how loud
    // the target is. `Acoustic.sig` again, and for the same reason the
    // Derrick reads it — it is the loudness the shooter actually hears, so a
    // Veil, the layer and terrain PF are all defences against this gun rather
    // than a stat the other player simply loses to.
    //
    // Structures are in it deliberately. A refinery hums at 55-75 and a
    // running foundry at 55, so a yard is exactly the kind of loud thing this
    // gun is written to punish, and exempting it would make the one rule paid
    // by loudness blind to the loudest things on the map.
    const loudBonus =
      profile.loudTargetSig !== undefined && Acoustic.sig[target]! > profile.loudTargetSig
        ? profile.loudTargetMultiplier
        : 1;
    const hpBefore = Health.hp[target]!;
    Health.hp[target] =
      hpBefore -
      (hasComponent(world, Structure, target) ? profile.structureDamage : profile.damage) *
        loudBonus;
    // Experience, both halves, in the hull the shell removed (§3): the gun's
    // own, and half of it to a target still afloat. A point-defence shot
    // credits nothing — `creditDealt` refuses ordnance, and ordnance has no
    // rank to be credited.
    const removed = removedHull(hpBefore, hpBefore - Health.hp[target]!);
    creditDealt(world, eid, target, removed);
    creditTaken(world, target, removed);
    // Damage is a sound: a creature that gave hull is told what shot it, and
    // the Hollow answers a gun that outranges its trigger (`wound`, #353).
    wound(world, target, eid);
    // And the shot is a claim: whoever fired renders what they kill
    // (docs/systems-flora.md §5).
    creditWound(world, target, Owner.slot[eid]!);
    // And a spared party that has been shot answers (§4, #1239).
    wakeSpared(world, target, Owner.slot[eid]!);
    // The victim's owner is told a blow landed (docs/ui-ux.md §5). An event,
    // not an inference: a client watching its own hp could not tell a shell
    // from crush attrition, and §8 keeps those on different channels.
    //
    // Hulls only. Point defence shoots *ordnance*, and a torpedo is not one of
    // your units — telling its owner their plating was struck would be a cue
    // with nothing behind it, and would quietly report that somebody's unseen
    // gun engaged their fish.
    if (!hasComponent(world, Ordnance, target)) {
      raiseSelfEvent(world, { kind: SelfEventKind.Damaged, eid: target });
    }
    if (Health.hp[target]! <= 0 && !destroyed.includes(target)) {
      destroyed.push(target);
    }
  }
}
