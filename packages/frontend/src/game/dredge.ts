/**
 * Which of the player's own hulls dredge, and which fight, as the shell reads
 * them.
 *
 * The shell used to answer both from one field: a `throttle` meant a
 * harvester, and its absence meant a hull that fights. A mission can now seat a
 * Harvester hull with its dredge struck — *Shift Change*'s crew barges,
 * "Harvester hull, dredge struck, berths rigged" (docs/mission-shift-change.md
 * §3, #1283) — which the server sends with no throttle, so the one field read
 * the unarmed barges into the army: `0` gathered the crew and ENGAGE lit for
 * them. Dredging is still the throttle, because that is what the server takes
 * a harvest order for; fighting is the hull's kind, which a refit cannot change.
 *
 * Pure, and its own module for `movementHolds.ts`'s reason: the renderer needs
 * a GL context to instantiate and this does not.
 */

import { UnitKind, statsFor, type OwnUnit } from '@echoes/shared';

/** The shell's words for a struck dredge, in docs/ui-ux.md §7's form. */
export const DREDGE_STRUCK_TEXT = 'dredge struck';

/** A Harvester hull the server sent without its harvest loop. */
export function dredgeStruck(unit: OwnUnit): boolean {
  return unit.kind === UnitKind.Harvester && unit.throttle === undefined;
}

/**
 * In `0`'s army and lights ENGAGE (docs/ui-ux.md §9): never a Harvester hull,
 * and never a deck's craft, which fights and takes no order. Its carrier is in
 * the army and takes them (#2495).
 */
export function fights(unit: OwnUnit): boolean {
  return unit.kind !== UnitKind.Harvester && !isCraft(unit);
}

/**
 * Carries the noisemaker suite and can be told to use it: a hull with a gun,
 * `spawnUnit`'s `attackDamage > 0` (docs/systems-combat.md §5), that its
 * mission did not seat weapons-cold (#2218), and not a deck's craft, which has
 * the suite and takes no order (`Match.owns`, §15, #2283). Not `fights`:
 * a Weaver or a tender is in the army and has no gun. A missing
 * `decoyCooldownS` read as "ready" for both, so DECOY lit for a hull the server
 * refuses without a word (#1363). The gun is read by kind, as `fights` is,
 * since no refit arms a hull.
 */
export function carriesDecoy(unit: OwnUnit): boolean {
  return statsFor(unit.kind).attackDamage > 0 && unit.weaponsCold !== true && !isCraft(unit);
}

/**
 * Launched from a carrier's deck rather than built in a yard. The server refuses
 * one every order (`Match.owns`), so the selection never holds one.
 */
export function isCraft(unit: OwnUnit): boolean {
  return statsFor(unit.kind).launchedFrom !== undefined;
}

/**
 * The hint bar's words for a DECOY, a MINE or a CHARGE that no selected hull can
 * serve though one of them has a gun (docs/ui-ux.md §7): its mission seated it
 * weapons-cold. Null where that is not so. Its own reason: *no armed hull
 * selected* sends the player looking for a gun, and the hull in hand is of a
 * class that has one.
 */
export function gunRefusal(
  order: 'DECOY' | 'MINE' | 'CHARGE',
  units: readonly OwnUnit[]
): string | null {
  return units.some((unit) => unit.weaponsCold === true)
    ? `${order}: no hull selected is armed in this mission`
    : null;
}

/** The hint bar's words for a DECOY no selected hull can drop (docs/ui-ux.md §7). */
export const NO_DECOY_TEXT = 'DECOY: no armed hull selected — only a gun carries the suite';

/** The same for a CHARGE, which comes off the same suite (`dropDepthCharge`). */
export const NO_CHARGE_TEXT = 'CHARGE: no armed hull selected — only a gun carries the suite';
