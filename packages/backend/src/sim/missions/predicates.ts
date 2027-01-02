/**
 * The only place in this codebase that turns world state into a number the
 * client is shown, and the only thing standing between an objective counter and
 * a maphack written as arithmetic.
 *
 * **The guarantee: nothing here can report on anything the observer does not
 * own, because nothing here is given anything the observer does not own.** The
 * parameter list is the enforcement. `own` is the resolved `EchoSnapshot` this
 * slot is being sent on this very tick, so every number returned is one the
 * client could have computed for itself; `roleIds` and `loadedIds` name hulls
 * of the player's own party; `attended` counts what this observer's own ears
 * resolved, `sounded` what its own hulls finished and `turned` how far the
 * plateau's own question has got; `regionById` and `predicate` are authored map data
 * that shipped with the mission. There is no world, no ECS, no second snapshot and no slot
 * argument, so "three of five hostiles remaining" is not refused here — it
 * cannot be asked for.
 *
 * Its shortness is the argument. If this file ever needs a second page, the
 * thing being added is a leak, and the right answer is to change what the
 * mission asks the player to do.
 */

import {
  SIM,
  STANDING_WAVE,
  structureStatsFor,
  type EchoSnapshot,
  type ResolutionTier,
  type UnitKind,
} from '@echoes/shared';
import type { MissionPredicate, MissionRegion, MissionRole } from './types.ts';

export interface Progress {
  done: number;
  of: number;
}

/**
 * The player's own hulls in a role, by id exactly as `own.units` reports it.
 *
 * A function rather than a map, so the caller cannot hand this file a table it
 * has not filtered by owner.
 */
export type RoleIds = (role: MissionRole) => ReadonlySet<number>;

/** The hulls a `quiet` rule binds: a role's, or with none named every hull the player has. */
export function boundBy(
  role: MissionRole | undefined,
  own: EchoSnapshot,
  roleIds: RoleIds
): ReadonlySet<number> {
  return role === undefined ? new Set(own.units.map(({ id }) => id)) : roleIds(role);
}

export type RegionById = (id: string) => MissionRegion | undefined;

/**
 * The player's own hulls that have come to rest in the crowd round the point they were sent to,
 * and that point (docs/ui-ux.md §10.5, #2595). Own-force state: an order the player gave.
 */
export type SentTo = ReadonlyMap<number, { x: number; y: number }>;

/**
 * The player's snapshot as the rows count it, with where each hull that is under way was last sent
 * (`orBound`, types.ts).
 */
export type OwnForce = EchoSnapshot & { sentTo?: SentTo; boundFor?: SentTo };

/**
 * The player's own hulls currently carrying a completed lift, by id exactly as
 * `own.units` reports it — all of them for no argument, the carriers of the
 * loads named for a lift id or several. A function like `RoleIds`, for its reason: the caller
 * cannot hand this file a table it has not filtered by owner. Own-force
 * information and nothing else: a lift is assigned to a player-party hull by
 * the literal (`missions.test.ts` holds it to that), so no set this returns
 * can name a hull the observer does not own.
 *
 * The named form exists because one hull may carry several loads — Tend's
 * third tender brings a share load home and then carries the gift — and "the
 * gift reached the landing" is a fact about *that* load, not about the hull
 * being loaded at all (docs/mission-tend.md §5).
 */
export type LoadedIds = (lift?: string | readonly string[]) => ReadonlySet<number>;

/**
 * Sim ticks the observer's own force has spent resolved at a given tier *or
 * better* by anybody else — the tolerance's tally (docs/mission-aptitude.md §5).
 *
 * A function of the tier for `RoleIds`' reason turned around: the predicate
 * carries the tier it enforces, and asking for it here means the number this
 * file compares is the number the runtime accrued under the same rule, rather
 * than a total accrued under some other one and trusted to match.
 *
 * Own-force information, like everything else in this list. It comes off
 * `EchoSnapshot.exposure`, which reports the best tier anybody holds on this
 * player and deliberately nothing about who holds it — so a tally over it can
 * say how loudly the party has been heard and can never say by whom. Over the
 * party's hulls alone where the predicate asks for those (`hulls`).
 */
export type ExposedTicks = (tier: ResolutionTier, hulls?: true) => number;

/**
 * The observer's own structures that are holding a Standing Wave interval, by
 * id exactly as `own.structures` reports them — the pairing pass's output,
 * handed in as a set for `LoadedIds`' reason: the runtime asks
 * `pairedNodesOf` about `definition.playerSlot` and has no second slot to ask
 * about, so no set this file is given can name a node the observer did not
 * raise. Which of *my* nodes are paired is the same kind of own-force fact as
 * the hp the snapshot already carries for each of them.
 */
export type PairedIds = ReadonlySet<number>;

/** How many authored soundings are done, or how many of these (types.ts, `sound`). */
const soundedOf = (sounded: ReadonlySet<string>, of: readonly string[] | undefined): number =>
  of === undefined ? sounded.size : of.filter((id) => sounded.has(id)).length;

export function progressOf(
  predicate: MissionPredicate,
  own: OwnForce,
  roleIds: RoleIds,
  regionById: RegionById,
  startedTick: number,
  loadedIds: LoadedIds,
  attended: number,
  exposed: ExposedTicks,
  sounded: ReadonlySet<string>,
  turned: number,
  paired: PairedIds
): Progress {
  switch (predicate.kind) {
    case 'extract': {
      const region = regionById(predicate.region);
      if (region === undefined) return { done: 0, of: predicate.count };
      if (predicate.sown === true && !(region.pressureBonus! > 0)) {
        return { done: 0, of: predicate.count };
      }
      const ids = roleIds(predicate.role);
      const loaded =
        predicate.loaded === undefined
          ? undefined
          : loadedIds(predicate.loaded === true ? undefined : predicate.loaded);
      const inside = own.units.filter(
        (u) =>
          ids.has(u.id) &&
          ofClass(u, predicate.hull) &&
          (predicate.callsign === undefined || u.callsign === predicate.callsign) &&
          (loaded === undefined || loaded.has(u.id)) &&
          (predicate.depthM === undefined || u.depth >= predicate.depthM) &&
          (standsIn(region, u, own.sentTo) ||
            (predicate.orBound === true && isBoundFor(region, u.id, own.boundFor)))
      );
      // Capped, so a third hull arriving cannot render "2 of 1". The count
      // is what the court reads out, and a court does not over-count.
      return { done: Math.min(inside.length, predicate.count), of: predicate.count };
    }
    case 'beyond': {
      const { role, x, y, radiusM, count } = predicate;
      const ids = roleIds(role);
      const past = (at: { x: number; y: number }): boolean =>
        Math.hypot(at.x - x, at.y - y) > radiusM;
      const out = own.units.filter(
        (u) => ids.has(u.id) && past(u) && past(own.sentTo?.get(u.id) ?? u)
      );
      return { done: Math.min(out.length, count), of: count };
    }
    case 'survive': {
      const ids = roleIds(predicate.role);
      // A hull the player has lost is simply absent from their own snapshot,
      // which is why survival needs no death bookkeeping to read correctly.
      const afloat = own.units.filter((u) => ids.has(u.id) && ofClass(u, predicate.hull));
      return { done: afloat.length, of: predicate.count };
    }
    case 'quiet': {
      // Measured over the hulls the order actually binds, never `own.peakSig`.
      //
      // That field is the peak across everything the player owns, structures
      // included — and in the prologue the loudest thing on the player's slot
      // is the court's own array, which sits there only so `aurasSystem` will
      // grant it (docs/mission-sorrowgate.md §4). Reading it would have the
      // court telling a faultless flight it was shoving, and then telling it
      // it had complied at the moment the colossus destroyed the array.
      const peak = peakSigOf(own, boundBy(predicate.role, own, roleIds));
      // Past its last pass the row claims nothing: the close reads it (types.ts, `during`).
      const over = predicate.during !== undefined && own.tick > predicate.during.at(-1)!.untilTick;
      return { done: !over && peak <= predicate.ceilingSig ? 1 : 0, of: 1 };
    }
    case 'attend':
      // A count of the observer's own resolutions, handed in as a number for
      // the reason every other parameter here is what it is: this file is
      // given nothing it could turn into somebody else's position. Capped so
      // a tenth arrival could not render "10 of 9".
      return { done: Math.min(attended, predicate.count), of: predicate.count };
    case 'sound':
      // A count of what the observer's own hulls finished, handed in as a
      // number for `attend`'s reason: this file is given nothing it could turn
      // into somebody else's position, and a completed sounding is a fact about
      // a player hull standing at an authored point. Capped, like the rest.
      // And one short of itself without the one it has to have in it.
      return {
        done: Math.min(
          soundedOf(sounded, predicate.of),
          predicate.including === undefined || sounded.has(predicate.including)
            ? predicate.count
            : predicate.count - 1
        ),
        of: predicate.count,
      };
    case 'working':
    case 'worn': {
      // Off the hull's own card, both of them: what it is at, and what it has left.
      const hull = own.units.find(({ callsign }) => callsign === predicate.callsign);
      const working = hull?.sounding !== undefined;
      const holds =
        predicate.kind === 'working'
          ? working
          : hull !== undefined && !working && hull.hp < predicate.underHp;
      return { done: holds ? 1 : 0, of: 1 };
    }
    case 'walk':
      // How far the plateau's own question has got, handed in as a number for
      // `sound`'s reason: this file is given nothing it could turn into
      // somebody else's position. Capped like every other counter — a circuit
      // that has closed does not read eight of seven.
      //
      // The one counter in this union that can go *down*. A walk that stalls
      // for its authored patience returns altered and this reads none of seven
      // again (types.ts, `walk`); the status it feeds stays monotone because
      // the walk is only ever met at the full count.
      return { done: Math.min(turned, predicate.count), of: predicate.count };
    case 'endure':
      return { done: Math.max(0, own.tick - startedTick), of: predicate.ticks };
    case 'tolerance':
      // In ticks, which is what the union stores and what `isMet` has to
      // compare: the seconds of §12's reading are `view.ts`' arithmetic, and
      // doing them here would put a rounding step between the tally and the
      // threshold it is measured against.
      //
      // Capped for `attend` and `extract`'s reason — the reading is what the
      // chapter reads out, and a chapter does not over-count. §5 gives the
      // party thirty seconds and no interest in the thirty-first.
      return {
        done: Math.min(exposed(predicate.tier, predicate.hulls), predicate.ticks),
        of: predicate.ticks,
      };
    case 'deliver':
      // The observer's own stockpile, read off the snapshot the player is
      // being sent this very tick: the named account is the figure their own
      // HUD carries, so an open row's counter and the readout cannot disagree by
      // a delivery; a met row keeps its count (view.ts, `metForGood`). The
      // snapshot carries all three accounts already, which is why Biomass
      // needed a query and not a wire change. Capped, like every counter — the
      // register does not over-count.
      return { done: Math.min(own[predicate.account], predicate.amount), of: predicate.amount };
    case 'build': {
      // The observer's own structures, off the snapshot their own HUD draws
      // from — completed ones only, because a site is a promise and the
      // predicate asks about a thing that stands. `paired` and `detuned` are
      // both narrowings of the same own-force list: which of my nodes hold an
      // interval, and which of those are going flat. Capped, like every
      // counter: a fourth node does not read "4 of 3".
      //
      // A row's `states` may count the promise too, by place, and where it comes in time
      // (types.ts, `rising`, `region`, `by`).
      const { by = Infinity } = predicate;
      const standsAt = (s: (typeof own.structures)[number]): number =>
        own.tick + (1 - s.buildProgress) * structureStatsFor(s.kind).buildTimeS * SIM.TICK_HZ;
      const place = predicate.region === undefined ? undefined : regionById(predicate.region);
      if (predicate.region !== undefined && place === undefined) {
        return { done: 0, of: predicate.count };
      }
      const standing = own.structures.filter(
        (s) =>
          s.kind === predicate.structure &&
          (s.buildProgress >= 1 || (predicate.rising === true && standsAt(s) <= by)) &&
          (place === undefined || inRegion(place, s.x, s.y)) &&
          (predicate.paired === undefined || paired.has(s.id)) &&
          (predicate.detuned === undefined || s.hp < STANDING_WAVE.DETUNE_HP_FRACTION * s.maxHp)
      );
      return { done: Math.min(standing.length, predicate.count), of: predicate.count };
    }
  }
}

export function isMet(
  predicate: MissionPredicate,
  own: OwnForce,
  roleIds: RoleIds,
  regionById: RegionById,
  startedTick: number,
  loadedIds: LoadedIds,
  attended: number,
  exposed: ExposedTicks,
  sounded: ReadonlySet<string>,
  turned: number,
  paired: PairedIds
): boolean {
  const { done, of } = progressOf(
    predicate,
    own,
    roleIds,
    regionById,
    startedTick,
    loadedIds,
    attended,
    exposed,
    sounded,
    turned,
    paired
  );
  return done >= of;
}

/**
 * Whether this predicate states a *standing condition* rather than an
 * achievement — something that is true or false right now, and can stop being
 * true.
 *
 * Objective statuses are monotone by design: reaching the Concourse or running
 * out a clock is a thing that happened, and un-happening it would rewrite the
 * player's history. A silence order is not that. It is in force or it is not,
 * and latching it at the first tick had the court reading "met" beside its own
 * words "The flight owes the court a silence", while it was actively
 * withdrawing the array over the breach — a status pill contradicting the row
 * it labels.
 */
export function isStanding(predicate: MissionPredicate): boolean {
  // `survive` is the same shape as the silence order: "nine are mustered" is
  // a sentence about now, and a count that latched Met on the first pass —
  // when twelve hulls are trivially at least nine — stayed Met through every
  // loss after it. docs/mission-intake.md §8 is the row that found it: the
  // muster is a terminal count read at the close, and a colossus that took
  // four hulls at 18:00 left the panel reading "met" beside a muster of eight.
  // Aptitude's six voices and Thin Water's two escorts carry the same row and
  // now read the same way.
  return predicate.kind === 'quiet' || predicate.kind === 'survive';
}

/**
 * The loudest of a named set of the player's own hulls.
 *
 * Shared by the `quiet` predicate and the runtime's silence ledger so the
 * number the court enforces and the number it reads out are the same one. An
 * empty set is silent rather than loud: a rule with nothing left to bind
 * cannot be broken.
 */
export function peakSigOf(own: EchoSnapshot, ids: ReadonlySet<number>): number {
  let peak = 0;
  for (const unit of own.units) {
    if (ids.has(unit.id) && unit.sig > peak) peak = unit.sig;
  }
  return peak;
}

/** How many of a set of the player's own hulls are at or under a ceiling, out of those in it. */
export function quietOf(own: EchoSnapshot, ids: ReadonlySet<number>, ceilingSig: number): Progress {
  const bound = own.units.filter(({ id }) => ids.has(id));
  return { done: bound.filter(({ sig }) => sig <= ceilingSig).length, of: bound.length };
}

/**
 * Ticks spent at `tier` **or better**, out of a tally kept per observed tier.
 *
 * Shared by the runtime's accumulator and this file's `tolerance` case for
 * `peakSigOf`'s reason: the number the mission enforces and the number it reads
 * out must be the same one, computed once. "Or better" is the whole of §5's
 * rule — Tier 1 and Tier 2 are free all mission, Tier 3 is an entry, and Tier 4
 * is an entry for the same reason Tier 3 is — so it is summed upward rather
 * than read off a single bucket.
 */
export function exposedAtLeast(byTier: readonly number[], tier: ResolutionTier): number {
  let total = 0;
  for (let t = Math.max(0, tier); t < byTier.length; t++) total += byTier[t] ?? 0;
  return total;
}

/**
 * Whether a hull is in a region as a row counts it: it lies there, or it has come to rest in the
 * crowd round a point of the region it was sent to (docs/ui-ux.md §10.5, #2595).
 */
export function standsIn(
  region: MissionRegion,
  unit: { id: number; x: number; y: number },
  sentTo?: SentTo
): boolean {
  const sent = sentTo?.get(unit.id);
  return (
    inRegion(region, unit.x, unit.y) || (sent !== undefined && inRegion(region, sent.x, sent.y))
  );
}

/** Whether a hull is on its way to a region by the player's own order. */
const isBoundFor = (region: MissionRegion, id: number, boundFor?: SentTo): boolean => {
  const to = boundFor?.get(id);
  return to !== undefined && inRegion(region, to.x, to.y);
};

/** Whether a hull is of the class a count is narrowed to, or it is not narrowed (`hull`, types.ts). */
const ofClass = ({ kind }: { kind: UnitKind }, hull: UnitKind | undefined): boolean =>
  hull === undefined || kind === hull;

/** Inclusive of the edges: a hull on the concourse line is on the concourse. */
export function inRegion(region: MissionRegion, x: number, y: number): boolean {
  return (
    x >= region.x &&
    x <= region.x + region.widthM &&
    y >= region.y &&
    y <= region.y + region.heightM
  );
}
