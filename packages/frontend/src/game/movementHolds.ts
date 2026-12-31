/**
 * The mission's movement holds, as the shell reads them.
 *
 * A mission may hold one of the player's own hulls still — the court's tenders
 * do not move before they are loaded, and do not move at all without an escort
 * close enough to hear for them (docs/mission-sorrowgate.md §8). The server has
 * always refused those orders; what it did not do was say so, and a hull that
 * silently declines every order does not read as held, it reads as broken
 * (#478).
 *
 * Pure, and its own module for the reason `readability.ts` is: the renderer it
 * serves needs a GL context to instantiate and this does not, so the rule the
 * player actually meets — which hulls of a mixed selection go, and which
 * sentence the hint bar gets — is testable without one.
 */

import {
  MovementHoldReason,
  UnitKind,
  type EscortEars,
  type MovementHold,
  type OwnUnit,
} from '@echoes/shared';

/**
 * The shell's words for each hold, in the `disabled — silent running` form
 * docs/ui-ux.md §7 sets for a withheld affordance.
 *
 * Here and not on the wire: the two rules are the engine's, so the payload
 * carries the code and the terminal says it — the same division that lets
 * `CRUSHING at 2,400m` and `SOUR · 4s of grace` be the shell's sentences about
 * facts the server sent as numbers. A mission's *own* words still come from the
 * literal and are still rendered verbatim (`AbilityLock.reason`).
 */
const HOLD_TEXT: Record<MovementHoldReason, string> = {
  [MovementHoldReason.Unreleased]: 'held — not released yet',
  [MovementHoldReason.Unescorted]: 'held — no ears in range',
};

/** Why the mission will not move this hull, or null while it will. */
export function holdReasonFor(holds: readonly MovementHold[], unitId: number): string | null {
  const hold = holds.find((entry) => entry.unitId === unitId);
  return hold === undefined ? null : HOLD_TEXT[hold.reason];
}

/** In the court only, every Harvester is a tender and every Light Scout an escort. */
export function rescueHint(
  selection: readonly OwnUnit[],
  holds: readonly MovementHold[],
  ears: EscortEars | null
): string {
  const tenders = selection.filter((unit) => unit.kind === UnitKind.Harvester);
  const held = tenders.find((unit) => holdReasonFor(holds, unit.id) !== null);
  if (held !== undefined) {
    const help = ears?.unitIds.includes(held.id)
      ? `  ·  bring a Light Scout within ${ears.radiusM} m`
      : '';
    const move = selection.some((unit) => holdReasonFor(holds, unit.id) === null)
      ? '  ·  RMB moves free hulls'
      : '';
    return `${held.callsign ?? 'Tender'} ${holdReasonFor(holds, held.id)}${help}${move}`;
  }

  const name = tenders.length === 1 ? (tenders[0]!.callsign ?? 'Tender') : 'Both tenders';
  if (ears === null || !tenders.every((tender) => ears.unitIds.includes(tender.id))) return name;
  // A cyan ring can be supplied by a scout the order would leave behind.
  const unpaired = tenders.find(
    (tender) =>
      !selection.some(
        (unit) =>
          unit.kind === UnitKind.LightScout &&
          Math.hypot(unit.x - tender.x, unit.y - tender.y) <= ears.radiusM
      )
  );
  if (unpaired !== undefined) {
    return `${unpaired.callsign ?? name}  ·  Shift-click a Light Scout within ${ears.radiusM} m`;
  }
  return `${name} + escort  ·  Click tender in Orders  ·  RMB Concourse to move together`;
}

/**
 * Baffle's convoy, where the one Harvester is the plant and every Cruiser and
 * Corvette an escort (docs/mission-baffle.md §8, #2568).
 *
 * A hull on a plain move does not fire back (docs/systems-combat.md §4), and the
 * line used to offer the convoy nothing else, so it says which order does what
 * before either is given. With the plant in hand the attack-move comes first and
 * says who it is for: the bar is trimmed from its end on a narrow screen, and an
 * attack-move given to all four sends the plant into the fight with them.
 * `engage` is the key the attack-move is on, and `standing` the clauses that
 * send nobody anywhere.
 */
export function convoyHint(
  selection: readonly OwnUnit[],
  fleet: readonly OwnUnit[],
  holds: readonly MovementHold[],
  ears: EscortEars,
  { engage, standing }: { engage: string; standing: string }
): string {
  const escort = (unit: OwnUnit): boolean =>
    unit.kind === UnitKind.Cruiser || unit.kind === UnitKind.Corvette;
  const plant = selection.find((unit) => unit.kind === UnitKind.Harvester);
  if (plant === undefined) {
    const escorts = selection.length === 1 ? '1 escort' : `${selection.length} escorts`;
    return `${escorts}  ·  ${engage}, then click: advance and fight  ·  RMB move does not fire back  ·  ${standing}`;
  }
  if (!fleet.some(escort)) return 'Plant stranded  ·  No escorts left  ·  Writ closes at T+20:00';
  const near = `within ${ears.radiusM} m`;
  const hold = holds.find((entry) => entry.unitId === plant.id);
  if (hold !== undefined) {
    // Only a plant stopped on its way has a route: one held before it was sent was
    // refused, and has to be asked again.
    return hold.resumes === true
      ? `Plant held  ·  Bring an escort ${near} and its route goes on`
      : `Plant held  ·  Bring an escort ${near}, then order both together`;
  }
  const covered = selection.some(
    (unit) => escort(unit) && Math.hypot(unit.x - plant.x, unit.y - plant.y) <= ears.radiusM
  );
  if (!covered) return `Plant  ·  Shift-click a Cruiser or Corvette ${near}`;
  return `Plant + escort  ·  Escorts first: select them alone, ${engage}, then click  ·  RMB moves all together, no return fire`;
}

/**
 * The shell's words for a hull the mission has struck from its count — Thin
 * Water's closure (docs/mission-thin-water.md §8, #1281). Not a hold: the hull
 * still moves, and nothing refuses its orders, so it never reaches the hint
 * bar. It is continuous state about the hull, which is the inspector's.
 */
export const STRUCK_TEXT = 'struck from the count';

/**
 * The inspector's mission line for one hull: its hold, its strike, both, or
 * null. Both is a real case — a struck tender left without an escort is held
 * as well — and the hold leads, because it is the one the player can act on.
 */
export function missionLineFor(
  holds: readonly MovementHold[],
  struck: readonly number[],
  unitId: number
): string | null {
  const hold = holdReasonFor(holds, unitId);
  if (!struck.includes(unitId)) return hold;
  return hold === null ? STRUCK_TEXT : `${hold} · ${STRUCK_TEXT}`;
}

/**
 * The one hold a selection is *wholly* under, or null while any of it would go.
 *
 * The steady-state half of the same rule, and the reason it is whole-selection
 * rather than any-of is `movableIn` directly above: docs/ui-ux.md §10.5 keeps a
 * mixed selection moving, so a flight with one tender in it still has every
 * movement affordance it had. Only when nothing in the selection can move is a
 * movement affordance genuinely dead — and §10.5 wants a dead one to say why
 * *before* the press, because "a refusal delivered afterwards teaches nothing".
 *
 * What that cost before it existed: a held tender's inspector line read `held —
 * not released yet` while the hint bar under it read `RMB node/move`, and the
 * player believed the bar (#708).
 */
export function heldWholly(holds: readonly MovementHold[], ids: readonly number[]): string | null {
  if (holds.length === 0 || ids.length === 0) return null;
  let reason: string | null = null;
  for (const id of ids) {
    const hold = holdReasonFor(holds, id);
    if (hold === null) return null;
    reason ??= hold;
  }
  return reason;
}

/** What a movement order does with a selection the mission is partly holding. */
export interface MovableSelection {
  /** The hulls the server would actually move. */
  ids: number[];
  /** The first reason it would not move one of the rest, or null when it would. */
  refused: string | null;
}

/**
 * Split a selection into the hulls that will go and the reason the others will
 * not.
 *
 * Filtered rather than refused whole, because a selection is usually mixed: the
 * flight and the tender it is escorting are one right-click, and dropping the
 * escort's order too would punish the player for the hold. The order the
 * reasons are read in is the selection's own, so a repeated press says the same
 * thing rather than cycling through the hulls it refused.
 */
export function movableIn(
  holds: readonly MovementHold[],
  ids: readonly number[]
): MovableSelection {
  if (holds.length === 0) return { ids: [...ids], refused: null };
  const free: number[] = [];
  let refused: string | null = null;
  for (const id of ids) {
    const reason = holdReasonFor(holds, id);
    if (reason === null) free.push(id);
    else refused ??= reason;
  }
  return { ids: free, refused };
}
