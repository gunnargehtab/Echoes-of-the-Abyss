/**
 * Prototype unit roster, transcribed from docs/units.md.
 *
 * SIG is a triple (idle / cruise / firing burst) because a unit's loudness is a
 * function of what it is doing, not what it is — that is the whole premise of
 * the Echo Layer.
 *
 * The `hyd` figures are SPEC — authored per unit in docs/units.md (issue #35),
 * alongside the design note there settling that HYD is a flat hull property
 * (Silent Running changes SIG, never hearing) and that the Directorate's
 * listening doctrine is carried by these numbers rather than a special case.
 */

import { Faction, UnitKind } from './types.js';
import { DEPTH, FACTION_COMBAT, FACTION_PRESSURE_BASELINE, HULL_EFFECTS } from './constants.js';

/**
 * A carrier's deck — docs/systems-combat.md §15.
 *
 * SPEC: every figure is authored in docs/units.md's stat block for the hull
 * that carries it, because what a deck holds and how fast it rebuilds *is* the
 * difference between the four carriers. The shared figures are in `FLIGHT`.
 */
export interface FlightDeck {
  /** The craft this deck builds, and the only kind it ever launches. */
  craft: UnitKind;
  /**
   * Craft the deck holds, counted across both states at once: aboard, and
   * alive in the water. A deck at capacity builds nothing.
   */
  capacity: number;
  /** Seconds to rebuild one craft, run whenever the deck is short. */
  rebuildS: number;
  /**
   * The launch is refused outside the hull's own forward cone — the
   * Offertory alone, on the Lance's gate (docs/systems-combat.md §5). Absent
   * on the other three decks, which launch at anything inside the tether.
   */
  coneGatedLaunch?: boolean;
}

export interface UnitStats {
  kind: UnitKind;
  name: string;
  /**
   * What the hull does, in plain words: the hint line reads it after the name
   * and the price while the pointer rests on the hull's cell (docs/ui-ux.md §9).
   * Copied from docs/units.md, "The role line", and held to it by
   * `units.test.ts`. The doc's own `Role:` entries are arguments for why a hull
   * exists — *The lie*, *The song* — and a newcomer reading `WVR 150` needed
   * what it is for (#1886). Its figures are the stat block's, never its own.
   */
  role: string;
  /** Acoustic signature when powered but stationary. */
  sigIdle: number;
  /** Acoustic signature at cruise speed. */
  sigCruise: number;
  /** Additive burst while firing. */
  sigFiringBurst: number;
  /** Hydrophone rating — passive listening sensitivity. PROTOTYPE VALUE. */
  hyd: number;
  /** Pressure rating; below this depth the unit takes crush attrition. */
  pressureRating: number;
  maxHp: number;
  /** Metres per second. */
  speed: number;
  /**
   * Hull length in metres.
   *
   * Lives here rather than in the renderer because both sides need to agree:
   * the client draws the silhouette at this length, and the simulation keeps
   * hulls from occupying the same water using half of it as a radius. A hull
   * that looked one size and collided at another would be a bug nobody could
   * see.
   */
  hullLengthM: number;
  cost: number;
  /**
   * Resonance Crystal cost, when the hull is crystal-locked. The Abyssal
   * Submersible is: it is the hull built to live where the crystal is, so it
   * is the one the crystal pays for (docs/economy.md §2, §7).
   */
  crystalCost?: number;
  /**
   * Biomass cost, when the hull is a cohort's — grown rather than built.
   *
   * The Directorate's account (docs/economy.md §2, §6): its cohorts are
   * "cheapest per unit, scaling with the map's health", which is a sentence
   * about a hull priced in the one resource whose yield rises and falls with
   * Drift Health. The third column of a price beside `cost` and
   * `crystalCost`, refused and debited on the same path as the other two and
   * never traded for them — see economy.ts, and docs/economy.md §8.
   *
   * The Chorister was the one hull that carried it (issue #352) and is no
   * longer: the Acolyte (#506), the Precentor and the Dredge (#461) and the
   * Verger (#501) are all priced in it too, which is the cohort programme
   * spreading across the roster rather than an exception to it. The Abyssal
   * Submersible is the crystal-locked deep hull and stays priced as one.
   */
  biomassCost?: number;
  buildTimeS: number;
  /**
   * Berths the hull's crew occupies on the base (docs/economy.md §10) — the
   * population cap, in tonnage rather than in hulls. SPEC, transcribed from
   * docs/units.md. Counted from the moment the hull is queued.
   */
  berths: number;
  /**
   * The one navy allowed to build this hull, when the hull is one navy's.
   *
   * Absent on every generic hull, which is the roster's default and stays it:
   * the Light Scout and the Abyssal Submersible carry a faction in their
   * *names* and no lock in their stats, and the Chorister is the Directorate's
   * by its price rather than by a rule (docs/units.md, design notes). Since
   * #1582 it is the only Biomass-priced hull left without a lock.
   *
   * The Clarion is the exception and the first one. Its listed SIG is a *cone*
   * figure and only means anything under the directional term, and that term
   * is gated on the owner being Hadron (docs/systems-echo.md §8's first
   * exclusion — "one navy's doctrine, not physics", `directional.ts`). Another
   * navy's Clarion would emit its cone figure in every direction: the loudest
   * hull in the game with nothing bought for it. That is not a balance
   * concern, it is a stat line that cannot be read, so the lock is the same
   * instrument the four signature structures use and is enforced the same way
   * — server-side in `Match.produce`, mirrored by the command bar.
   */
  faction?: Faction;
  /**
   * Weapon stats.
   *
   * TUNABLE, but **within the time-to-kill bands of docs/systems-combat.md §9**,
   * which are SPEC. The bands fix what a fight feels like — a Corvette falls to
   * another in eight to ten seconds, an anchor does not fall to chip damage —
   * and these numbers are solved from them rather than chosen. There is a test
   * that holds every band, including under the Consortium's Klaxon bonus, which
   * is the constraint that decided the Corvette's figure: at any more than 51,
   * a loud Consortium Corvette kills a Cruiser inside the 25 s floor §9 sets.
   *
   * A damage of 0 means unarmed.
   */
  attackDamage: number;
  attackRangeM: number;
  attackCooldownS: number;
  /**
   * Does this hull carry torpedo tubes? docs/systems-combat.md §5.
   *
   * A stat rather than a list in the ordnance system, because "which hulls can
   * launch" is a roster fact the design bible owns — and because a list kept
   * beside the weapon would be the second place the roster is written down.
   *
   * The Light Scout does not: docs/units.md gives it a sensor suite for a hull
   * and says it "finds things, it does not fight them", and a scout that could
   * one-shot a Corvette from a Tier-2 bearing would be doing both.
   */
  carriesTorpedoes: boolean;
  /**
   * SIG while the hull's effect runs, for the three hulls whose work is
   * neither moving nor shooting (docs/units.md, the rung's roster): the
   * Tender welding, the Sower seeded, the Cantus singing. Applied by
   * acoustics as a floor over the idle/cruise chain, the way descent is —
   * working never makes an already-louder hull quieter — and the hulls that
   * carry it are the hulls `spawnUnit` gives a `HullEffect` clock.
   */
  sigWorking?: number;
  /**
   * Grown mines aboard, for a hull that carries more than the roster's one —
   * the Spinner (docs/units.md). A magazine the way torpedoes are one: the
   * player's cap still binds, this is what the hull can lay before it has to
   * go home and regrow.
   */
  mineMagazine?: number;
  /**
   * Berths of hull this hull can carry — a transport's hold (docs/units.md,
   * "The transports"; docs/systems-echo.md §3, "A hull in a hold"). Tonnage
   * carried, in the same unit the population cap counts: a hold of six takes
   * three Corvettes or six scouts, and what it carries keeps its own berths
   * on the base. SPEC, transcribed. The hulls that carry it are the hulls
   * `spawnUnit` gives a `Hold`, and a hull with a hold can never itself be
   * carried. Absent on every other hull.
   */
  holdBerths?: number;
  /**
   * Seconds from the start of one ping this hull fires on its own to the start
   * of the next, for a hull that carries a picket set beside the commander's
   * button (docs/systems-echo.md §5, "A ping a hull fires itself"). The figures
   * the ping is heard at are the mechanism's and live in `CADENCE_PING`;
   * this is the hull's cycle, which is the part that differs per hull and the
   * part an enemy can learn. The Beacon is the first to carry it.
   */
  pingCadenceS?: number;
  /**
   * Fraction of its speed this hull keeps with the drive cut, for a hull built
   * to coast (docs/systems-echo.md §6, "Engine off"). Absent on every other
   * hull, which is what makes engine off a full stop for them: the Glider is
   * the only thing in the roster still under way at its acoustic floor.
   */
  glideSpeedFraction?: number;
  /**
   * Hydrophone rating while stationary, for a hull whose listening is its
   * posture rather than its dome (docs/units.md, "The scouts"). The Acolyte
   * hears at 85 parked and 60 under way; the step is worth about a resolution
   * tier at the ranges a chokepoint watch is set at, which is the sketch
   * roster-plan.md §3 asked for, written as a figure the Echo pass can read
   * rather than as a special case in the tier ladder. Absent means `hyd` holds
   * at every speed, which is every other hull.
   */
  hydStationary?: number;
  /**
   * Torpedoes aboard, when the hull carries more or fewer than the roster's
   * two (docs/systems-combat.md §5, "Ammunition"). The Broadside's four and
   * the Lance's one are the two ends of the same argument: scarcity is the
   * class identity, and a hull that changes the number is buying or selling
   * exactly that. Absent means `ORDNANCE.TORPEDO.MAGAZINE`.
   */
  torpedoMagazine?: number;
  /**
   * A torpedo that holds the solution it launched with, for a hull whose tubes
   * are cone-gated (docs/units.md, the Lance). Two behaviours, and they are one
   * thing: the launch is refused outside the hull's own cone, and the weapon
   * that results never re-acquires. That is what a *locked* solution means —
   * you spent the shot on something you were facing, and it goes there.
   *
   * It is also the triangle's missing edge (docs/systems-combat.md §2, §5): a
   * decoy works by being the loudest thing now, and this is the one weapon that
   * is not listening. The price is that it can only ever be fired forward, from
   * a hull that is loudest forward.
   */
  coneLockedTorpedo?: boolean;
  /**
   * Decoys aboard, for a hull that lays them as a screen rather than carrying
   * one as a countermeasure (docs/systems-combat.md §5, "A screen, laid"). The
   * Weaver is the only hull with a magazine of them. Absent means the hull has
   * the general countermeasure and nothing more.
   */
  decoyMagazine?: number;
  /**
   * Seconds between depth charges for a hull whose rack is its weapon
   * (docs/units.md, the Thurible), against the general
   * `ORDNANCE.DEPTH_CHARGE.COOLDOWN_S`. Every armed hull can drop one; this is
   * the hull that does it for a living.
   */
  depthChargeCooldownS?: number;
  /**
   * What this weapon does to a *structure*, when that differs from what it does
   * to a hull (docs/systems-combat.md §9, "One weapon, two numbers").
   *
   * The triangle's one-damage-number-per-weapon stays true **per target
   * class**: this is a second figure on the same weapon, not a second weapon.
   * It exists because until wave 4 every hull was an equally bad wall-breaker,
   * and a roster with no siege in it makes a base a timer rather than an
   * objective.
   *
   * Absent means the hull hits a wall exactly as hard as it hits a hull, which
   * is every hull outside the siege row.
   */
  attackDamageStructure?: number;
  /**
   * This gun fires only while the hull is stationary (docs/units.md, the
   * Tocsin). Standing still to work already exists — a Sower seeds and a Cantus
   * sings that way — but a *gun* gated on it is the hull's whole argument:
   * nothing outranges it, and anything that reaches it kills it.
   */
  firesOnlyStationary?: boolean;
  /**
   * This gun auto-acquires the **loudest** live enemy in range rather than the
   * nearest (docs/systems-combat.md §11.5, the Derrick).
   *
   * SIG decides detection, resolution, aggro and lock speed, and until #531 no
   * gun in the roster was aimed by it: a torpedo seeker and a committed
   * creature were the only two things that took the loudest. This puts that
   * rule on a hull a player builds. The range bound and every filter the
   * acquire loop already applies are untouched — an ordered target still
   * overrides, because an order always does.
   */
  acquiresByLoudness?: boolean;
  /**
   * Perceived-loudness threshold above which this gun's damage is multiplied
   * by `loudTargetDamageMultiplier` (docs/systems-combat.md §11.5, the
   * Responsory).
   *
   * The Consortium's +12% is the only rule in the game paid by the *shooter's*
   * SIG; this is the first paid by the target's, and it reads the same 60. It
   * is the loudness the shooter actually hears — after the Veil's cut, the
   * thermocline and terrain PF — which is what leaves the other player a
   * defence rather than a stat to lose to.
   */
  loudTargetSigThreshold?: number;
  /** Multiplier applied above `loudTargetSigThreshold`. */
  loudTargetDamageMultiplier?: number;
  /**
   * The deck this hull carries — docs/units.md, "The carriers";
   * docs/systems-combat.md §15 (wave 8 of docs/roster-plan.md, #838).
   *
   * A carrier's weapon is its flight, and the three figures here are what the
   * four carriers differ in; everything a flight shares — the tether, the
   * launch transient, the launch interval, the endurance — is `FLIGHT` in
   * constants.ts. The hulls that carry this are the hulls `spawnUnit` gives a
   * `Flightdeck`, and the ones it gives a `Weapon` to despite having no gun:
   * a carrier's fire control is the only thing its weapon is for.
   *
   * `capacity` counts across **both** states a craft can be in, aboard and in
   * the water, so a full flight rebuilds nothing and a craft lost starts the
   * clock. `berths` is priced for it — three for the hull and one per craft —
   * which is what keeps the population cap a bound on entities.
   */
  flight?: FlightDeck;
  /**
   * The carrier whose deck builds this hull — a **craft**, and nobody's to
   * build (docs/units.md, "The craft").
   *
   * The one field that tells a craft from a hull, and every reader that walks
   * the roster asks it: a craft is in no `PRODUCIBLE` row, holds no cell on
   * the command card, takes no order of its own (`Match.owns`), and is refused
   * a depth order because it has no depth drive. Its `cost` is 0 and means
   * *unbuyable* rather than free — the carrier's price is what paid for it.
   */
  launchedFrom?: UnitKind;
}

/** Half a hull's length: the radius the simulation keeps clear around it. */
export function unitRadiusM(kind: UnitKind): number {
  return UNIT_STATS[kind].hullLengthM / 2;
}

export const UNIT_STATS: Record<UnitKind, UnitStats> = {
  [UnitKind.LightScout]: {
    kind: UnitKind.LightScout,
    name: 'Light Scout',
    role: 'Fast, quiet scout with a light gun.',
    sigIdle: 6,
    sigCruise: 12,
    sigFiringBurst: 15,
    hyd: 70,
    pressureRating: 1,
    maxHp: 180,
    speed: 120,
    hullLengthM: 60,
    cost: 50,
    buildTimeS: 12,
    berths: 1,
    // Every gun cycle in the roster is ×1.5 what it was (#463): §9's bands
    // were lengthened by stretching the cooldown and leaving damage-per-shot
    // alone, so every "n cycles" claim in docs/units.md still holds and only
    // the seconds moved. The Scout's own gun is unbanded and simply scaled
    // with the rest, so it did not become relatively deadlier by accident.
    attackDamage: 18,
    attackRangeM: 400,
    attackCooldownS: 1.5,
    carriesTorpedoes: false,
  },
  [UnitKind.Corvette]: {
    kind: UnitKind.Corvette,
    name: 'Corvette',
    role: 'Line warship: a 550 m gun and torpedoes.',
    sigIdle: 28,
    sigCruise: 28,
    sigFiringBurst: 25,
    hyd: 50,
    pressureRating: 2,
    maxHp: 420,
    speed: 85,
    hullLengthM: 80,
    cost: 120,
    buildTimeS: 30,
    berths: 2,
    // The centre of §9: a duel of 12-15 s, a Light Scout in ≤ 6 s, and ≥ 37 s
    // on a Cruiser alone — the last of which holds under the Klaxon only at
    // 50 damage or less, which is why the figure is 50 and not 55
    // (ttkBands.test.ts). 1.8 s is 1.2 × 1.5, the #463 stretch.
    attackDamage: 50,
    attackRangeM: 550,
    attackCooldownS: 1.8,
    carriesTorpedoes: true,
  },
  [UnitKind.Cruiser]: {
    kind: UnitKind.Cruiser,
    name: 'Cruiser',
    role: 'Slow, tough warship: a 900 m gun and torpedoes.',
    sigIdle: 55,
    sigCruise: 65,
    sigFiringBurst: 30,
    // "Heavy sensors" per docs/units.md — the roster's best listener.
    hyd: 65,
    pressureRating: 2,
    maxHp: 1200,
    speed: 45,
    hullLengthM: 130,
    cost: 420,
    buildTimeS: 90,
    berths: 3,
    // §9: kills a Corvette in ~8 s — three shots, two cycles of 3.75 s.
    attackDamage: 150,
    attackRangeM: 900,
    attackCooldownS: 3.75,
    carriesTorpedoes: true,
  },
  [UnitKind.AbyssalSubmersible]: {
    kind: UnitKind.AbyssalSubmersible,
    name: 'Abyssal Submersible',
    role: 'Deep warship: PR 3, with a gun and torpedoes.',
    sigIdle: 22,
    sigCruise: 28,
    sigFiringBurst: 20,
    // Directorate are "The Listeners" — best HYD by a wide margin.
    hyd: 85,
    pressureRating: 3,
    maxHp: 520,
    speed: 60,
    hullLengthM: 95,
    cost: 260,
    crystalCost: 80,
    buildTimeS: 45,
    berths: 2,
    attackDamage: 80,
    attackRangeM: 650,
    attackCooldownS: 2.7,
    carriesTorpedoes: true,
  },
  [UnitKind.Chorister]: {
    kind: UnitKind.Chorister,
    name: 'Chorister',
    role: 'Cheap hull, built in numbers to picket and screen.',
    // The floor of the 16-35 band every Directorate hull sits in
    // (docs/habitats-art-brief.md): grown chitin has no engine to speak of.
    // Quiet alone and loud in company — four idling in one Drift cell sum
    // past the ledger's HEALTH_SIG_THRESHOLD (60), so a cohort massed on the
    // ground that pays for it wears that ground. That is docs/economy.md §9's
    // guard-rail written into the hull rather than bolted on beside it.
    sigIdle: 16,
    sigCruise: 24,
    sigFiringBurst: 15,
    // A cohort is a listener first: above the Scout, below the Submersible,
    // and the Cantor's +25 takes it to the 95 cap.
    hyd: 75,
    /**
     * SPEC — docs/units.md: PR-2 on the hull, and the Directorate's PR-3
     * baseline lifts it to 3 for nothing (`effectivePressureRating`).
     *
     * Not 3 on the hull, deliberately. A PR-3 hull at 30 Nodules would sell
     * the Abyssal band to any navy with a rendering contract, and
     * docs/economy.md §7 makes going deep a decision somebody pays for. The
     * baseline is what "born to it" buys the Directorate and nobody else.
     */
    pressureRating: 2,
    maxHp: 200,
    // Among the slowest combat hulls in the roster: "very many, cheap, slow".
    speed: 40,
    // The shortest hull in the roster, and 45 m under DRIFT.TRANSIT_MIN_HULL_M:
    // a Sounder grinds Submersibles and ignores these.
    hullLengthM: 50,
    // The cheapest hull in the game in Nodules — docs/economy.md §6's
    // "cheapest per unit" — and the only one priced in Biomass. Twenty is one
    // Draymaw's rendering at full rate, a third of one through a contract;
    // the faction-blind price and the faction-specific rate are the whole of
    // how the hull is the Directorate's without a lock (docs/units.md,
    // design notes).
    cost: 30,
    biomassCost: 20,
    buildTimeS: 10,
    berths: 1,
    // Roster arithmetic rather than a §9 band, and ttkBands.test.ts holds it:
    // a Corvette kills one inside the Scout's ≤ 6 s, a Chorister duel lasts
    // as long as a Corvette duel, one alone needs thirty seconds against a
    // Corvette. "Expendable" is a sum.
    attackDamage: 20,
    attackRangeM: 450,
    attackCooldownS: 1.5,
    carriesTorpedoes: false,
  },
  [UnitKind.Clarion]: {
    kind: UnitKind.Clarion,
    name: 'Clarion',
    role: 'Line warship: a 700 m gun and torpedoes, loudest ahead.',
    /**
     * SPEC — docs/systems-echo.md §8's balance clause, solved rather than
     * chosen. The listed figure is the hull's loudness *in the cone*; over the
     * compass the term takes it to `62 × 0.45 = 27.9`, which is the Corvette's
     * 28. "A Knight hull is an ordinary hull with its loudness moved, not a
     * quiet one" — so the Clarion is the Corvette with its noise aimed, and
     * `units.test.ts` holds the arithmetic against
     * `DIRECTIONAL_COMPASS_AVERAGE` rather than against the number 62.
     *
     * Flat idle-to-cruise for the Corvette's reason: the plant, not the
     * screw, is most of what a hull this size radiates.
     */
    sigIdle: 62,
    sigCruise: 62,
    /**
     * Not 2.2× anything. The Order fights with energy, and §11's class
     * replaces a hull's burst outright rather than scaling it
     * (`firingSigFor`), so the number a Clarion actually discharges at is the
     * faction's and is read from it here rather than transcribed beside it.
     * The 2.2× is about what the *hull* radiates; the weapon is the navy's.
     */
    sigFiringBurst: FACTION_COMBAT.ENERGY.FIRING_SIG,
    /**
     * The Corvette's ears exactly, and deliberately. §8: the term "changes
     * what a Knight emits and never what a Knight hears" — so the whole of
     * what this hull buys is on the emitting side, and the trade is entirely
     * positional.
     */
    hyd: 50,
    /**
     * PR-2, which is the Hadron baseline, so the hull grants nothing.
     * The Order rents depth from the Sounding Spire's +1 (docs/factions.md,
     * "projects access"); a deep Knight hull would buy for 180 nodules what
     * the doctrine charges 750 for.
     */
    pressureRating: 2,
    maxHp: 420,
    // Longer and slower than the Corvette it is scaled against: a finer hull
    // built around a bow array, which is also why it reaches further.
    speed: 75,
    hullLengthM: 90,
    /**
     * Two Clarions cost what three Corvettes cost, which is the choice a
     * Knight commander makes at the yard: numbers, or facing. No crystal —
     * the Order's Resonance goes into the Spire (docs/economy.md §2), and the
     * Abyssal Submersible remains the roster's crystal-locked hull.
     */
    cost: 180,
    buildTimeS: 40,
    berths: 2,
    faction: Faction.Hadron,
    /**
     * A bow lance: more alpha and a third more reach than a Corvette, on a
     * slower cycle, so sustained damage lands just under it (26.7 against
     * 27.8). Solved inside docs/systems-combat.md §9's bands exactly as the
     * rest of the roster is, and `ttkBands.test.ts` holds all four: it kills
     * a Light Scout in 4.5 s, duels another Clarion in 13.5 s, and needs
     * 42.75 s to bring down a Cruiser alone.
     */
    attackDamage: 60,
    attackRangeM: 700,
    attackCooldownS: 2.25,
    carriesTorpedoes: true,
  },
  [UnitKind.Harvester]: {
    kind: UnitKind.Harvester,
    name: 'Harvester',
    role: 'Gathers resources and carries them to a Refinery or your Bastion.',
    sigIdle: 18,
    // Mining is loud: economy is a noise source by design.
    sigCruise: 40,
    sigFiringBurst: 0,
    hyd: 30,
    /**
     * SPEC — docs/units.md gives the Harvester "PR: 1-2 (variant)", and this
     * has to be the 2.
     *
     * Nodule fields sit at 600 m, which is Mid-Water, which requires PR-2. At
     * PR-1 the standard worker took 4 HP/s of unhealable crush the entire time
     * it stood on the standard working ground, and died after seventy-five
     * seconds of doing its job — so every economy in every match collapsed at
     * about the two-minute mark, on both sides, without anything having
     * happened. docs/economy.md §7 calls Mid-Water "standard refits, standard
     * risk"; a band that eats the hull that works it is neither.
     *
     * PR-2 still leaves the crystal gate exactly where §7 wants it: the
     * Abyssal band is 1,800 m down and needs PR-3, so a Harvester cannot
     * follow the crystal, and going deep stays a decision somebody makes.
     */
    pressureRating: 2,
    maxHp: 300,
    speed: 40,
    hullLengthM: 75,
    cost: 80,
    buildTimeS: 20,
    berths: 1,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },

  // --- The rung's roster: two hulls a navy (docs/units.md, #461) -----------
  //
  // Every figure below is SPEC, transcribed from the hull's stat block in
  // docs/units.md, "The rung, and two hulls a navy". Hull lengths are the one
  // number the doc does not author and are TUNABLE, sized against the seven
  // hulls above so each reads at a glance beside them.

  [UnitKind.Tender]: {
    kind: UnitKind.Tender,
    name: 'Tender',
    role: 'Repairs one of your hulls within 300 m at 15 HP/s.',
    /**
     * SPEC — docs/units.md, Tender: "48 / 55 / — (no weapon). +12 while
     * working". A floating workshop is pumps, welding and hull plate, and a
     * force that is healing is a force that is heard.
     */
    sigIdle: 48,
    sigCruise: 55,
    sigFiringBurst: 0,
    // The doc's "+12" on the idle figure: a Tender welds alongside a hull
    // that has stopped for it, so this is what a working Tender is heard at.
    sigWorking: 48 + 12,
    hyd: 40,
    pressureRating: 2,
    maxHp: 900,
    speed: 45,
    hullLengthM: 85,
    cost: 320,
    buildTimeS: 50,
    berths: 2,
    /**
     * The repair rate is the Klaxon's other half — a navy built to survive
     * being heard needs the thing that makes surviving cumulative — and a
     * Commune Tender would be the quietest repair in the game bolted onto the
     * navy that never stands still to use it (docs/units.md).
     */
    faction: Faction.Bathyarch,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Bulwark]: {
    kind: UnitKind.Bulwark,
    name: 'Bulwark',
    role: 'Very tough, slow warship: an 800 m gun to hold a line.',
    /**
     * SPEC — docs/units.md, Bulwark: "70 / 75 / +30 — the loudest hull in the
     * game, and the Klaxon is never off it": +12% damage while SIG > 60 is a
     * Bulwark's resting state, not a choice.
     */
    sigIdle: 70,
    sigCruise: 75,
    sigFiringBurst: 30,
    hyd: 35,
    pressureRating: 2,
    /**
     * §9: "survives one torpedo, dies to two" is the Cruiser's band; a Bulwark
     * survives three. "Armour that makes surviving the torpedo the plan"
     * (docs/systems-combat.md §11) is this hull's stat line.
     */
    maxHp: 2400,
    // The slowest hull in the roster.
    speed: 30,
    // Longer than the Cruiser it out-weighs: the roster's longest hull, and
    // the one `MAX_UNIT_RADIUS_M` is now sized by.
    hullLengthM: 150,
    cost: 700,
    buildTimeS: 120,
    // A Cruiser and a third, in tonnage, which is what makes a Bulwark line
    // the Consortium's whole grant.
    berths: 4,
    /**
     * "Few, heavy, tough" is the navy, and a hull that is loud by construction
     * in a navy that is punished for being loud would be a Corvette with a
     * worse price (docs/units.md).
     */
    faction: Faction.Bathyarch,
    /**
     * "220 damage at 800 m, 6.0 s cycle (36.7/s)". Outranges a Sentinel
     * Turret's 700 m, which is the point. `ttkBands.test.ts` holds the doc's
     * bands: a Corvette in two cycles, a Bastion alone in ~135 s, and it dies
     * to Corvette guns in ≥ 82 s — an anchor that does not fall to chip
     * damage, §9's rule for the Cruiser applied twice over.
     */
    attackDamage: 220,
    attackRangeM: 800,
    attackCooldownS: 6,
    // The torpedo-eater carries tubes of its own, as the Cruiser does.
    carriesTorpedoes: true,
  },
  [UnitKind.Spinner]: {
    kind: UnitKind.Spinner,
    name: 'Spinner',
    role: 'Carries 4 mines and lays them silently.',
    /**
     * SPEC — docs/units.md, Spinner: "8 / 14 / — no weapon; a Spinner is
     * quieter running than a Light Scout idling". Laying is silent too: the
     * mine is grown aboard and dropped, not built in the water.
     */
    sigIdle: 8,
    sigCruise: 14,
    sigFiringBurst: 0,
    hyd: 55,
    pressureRating: 1,
    maxHp: 260,
    speed: 80,
    hullLengthM: 55,
    cost: 150,
    buildTimeS: 25,
    berths: 1,
    /**
     * The Commune's mine cap (18 against 12) is the doctrine and this hull is
     * the way to reach it; the Consortium with Spinners would be the loud navy
     * laying the quiet navy's wall (docs/units.md).
     */
    faction: Faction.Pelagia,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    mineMagazine: HULL_EFFECTS.SPINNER.MAGAZINE,
  },
  [UnitKind.Sower]: {
    kind: UnitKind.Sower,
    name: 'Sower',
    role: 'After 20 s stopped, gives your hulls within 400 m +1 PR.',
    /**
     * SPEC — docs/units.md, Sower: "20 / 26 / — (no weapon). 45 while
     * seeding" — the bloom is a chemical roar, and a Commune force that has
     * made the deep habitable has told the map where.
     */
    sigIdle: 20,
    sigCruise: 26,
    sigFiringBurst: 0,
    sigWorking: 45,
    hyd: 60,
    // The only Commune hull above PR-1, grown for the water it plants.
    pressureRating: 2,
    maxHp: 500,
    speed: 55,
    hullLengthM: 90,
    /**
     * Nodules only. It was crystal-locked "like the Submersible, for the same
     * reason: it is the hull built to live where the crystal is" — but the
     * Submersible *works* the crystal and this hull is what makes the crystal
     * workable, so the same reason points the other way. A key priced in the
     * thing it unlocks is not a price, it is a wall: the Commune could not
     * seed the field without the crystal it could not reach without seeding it
     * (#467, #491).
     *
     * Symmetry with the Order settles it. The Cantus grants the same +1 PR by
     * standing still, is built at the Foundry, and costs 400 nodules and no
     * crystal — so the Knights open the deep whenever they choose to pay for
     * it. This is the Commune's answer to the same water and it is priced the
     * same way; docs/economy.md §8's crystal-locked list names neither.
     */
    cost: 380,
    buildTimeS: 70,
    berths: 2,
    /**
     * The entry is a bloom, and the Directorate would use it to be somewhere
     * it was already born to be (docs/units.md).
     */
    faction: Faction.Pelagia,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Precentor]: {
    kind: UnitKind.Precentor,
    name: 'Precentor',
    role: 'Gives your hulls within 500 m +10 HYD, so they hear further.',
    // SPEC — docs/units.md, Precentor: "12 / 18 / — (no weapon)".
    sigIdle: 12,
    sigCruise: 18,
    sigFiringBurst: 0,
    // The cap, mobile: the best ears in the game, on a hull that is only
    // ears. Its dome is HULL_EFFECTS.PRECENTOR, applied by the auras system.
    hyd: 95,
    /**
     * PR-2 on the hull, the Directorate's baseline lifting it to 3 — the
     * Chorister's rule, and for the Chorister's reason.
     */
    pressureRating: 2,
    maxHp: 220,
    speed: 50,
    hullLengthM: 60,
    // Grown: the cohort programme's account beside the Nodules.
    cost: 200,
    biomassCost: 30,
    buildTimeS: 30,
    berths: 1,
    /**
     * A 95-HYD hull is the Listening made a ship; the Consortium with
     * Precentors would hear what its doctrine says it does not need to
     * (docs/units.md).
     */
    faction: Faction.Directorate,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Dredge]: {
    kind: UnitKind.Dredge,
    name: 'Dredge',
    role: 'PR 4 warship: survives at the crystal field, 2,400 m down.',
    /**
     * SPEC — docs/units.md, Dredge: "40 / 52 / +25 — loud for a Directorate
     * hull, on purpose: a Dredge at the field is the tell that the field is
     * held".
     */
    sigIdle: 40,
    sigCruise: 52,
    sigFiringBurst: 25,
    hyd: 70,
    // The only PR-4 entry in the roster. Nothing below the Abyssal floor
    // crushes it.
    pressureRating: 4,
    maxHp: 1400,
    speed: 35,
    hullLengthM: 120,
    // Three accounts: the first hull priced in all of them.
    cost: 450,
    biomassCost: 60,
    crystalCost: 40,
    buildTimeS: 80,
    berths: 3,
    /**
     * A PR-4 hull sold to any navy with a rendering contract would sell the
     * bottom of the map, and docs/economy.md §7 makes the deep a thing
     * somebody pays for (docs/units.md).
     */
    faction: Faction.Directorate,
    /**
     * "120 damage at 650 m, 3.0 s cycle (40/s)". `ttkBands.test.ts` holds the
     * doc's bands: a Corvette in ~12 s and a Cruiser in ~30 s; it dies to
     * Corvette guns in ~50 s.
     */
    attackDamage: 120,
    attackRangeM: 650,
    attackCooldownS: 3,
    carriesTorpedoes: true,
  },
  [UnitKind.Cantus]: {
    kind: UnitKind.Cantus,
    name: 'Cantus',
    role: 'After 10 s stopped, gives your hulls within 300 m +1 PR, and is loud while it does.',
    /**
     * SPEC — docs/units.md, Cantus: "10 / 10 / — moving; 80 while singing —
     * the Spire's figure, for the Spire's reason: rented depth is never
     * quiet". The 80 is emitted in every quarter — a resonance node is
     * omnidirectional by construction, so a singing Cantus is the one Knight
     * hull `hasBow` refuses the directional term to (docs/systems-echo.md §8,
     * the ping's exemption). Its listed idle is therefore a plain figure and
     * not a cone one, unlike the Clarion's and the Reciter's.
     */
    sigIdle: 10,
    sigCruise: 10,
    sigFiringBurst: 0,
    sigWorking: 80,
    hyd: 50,
    pressureRating: 2,
    maxHp: 600,
    speed: 55,
    hullLengthM: 80,
    /**
     * A Spire's grant at a third of the price and none of the crystal, so two
     * Clarions and a Cantus can raid the field in the opening — the Order's
     * early tempo tool (docs/units.md; docs/economy.md §9).
     */
    cost: 400,
    buildTimeS: 60,
    berths: 2,
    /**
     * The entry is the Spire's term on a hull, and the Spire's term is one
     * navy's crystal (docs/units.md).
     */
    faction: Faction.Hadron,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Reciter]: {
    kind: UnitKind.Reciter,
    name: 'Reciter',
    role: 'Fragile 1,000 m gun, very loud toward what it faces.',
    /**
     * SPEC — docs/units.md, Reciter: "90 / 90 / +10 — cone figures, like the
     * Clarion's: 90 ahead, 31.5 on the beam, 9 astern, 40.5 over the compass".
     * `units.test.ts` holds the compass average against
     * `DIRECTIONAL_COMPASS_AVERAGE` rather than against 40.5, as it does the
     * Clarion's: louder than a Corvette and quieter than a Cruiser on average,
     * and the loudest thing on the map from the front.
     */
    sigIdle: 90,
    sigCruise: 90,
    // The Clarion's reason: the Order fights with energy, and the discharge
    // figure is the navy's (`firingSigFor`), read from it rather than beside
    // it.
    sigFiringBurst: FACTION_COMBAT.ENERGY.FIRING_SIG,
    hyd: 50,
    pressureRating: 2,
    // A glass cannon: the whole hull is the lance.
    maxHp: 300,
    speed: 70,
    hullLengthM: 100,
    cost: 260,
    buildTimeS: 45,
    berths: 2,
    /**
     * The Clarion's reason exactly: a cone figure is unreadable without the
     * term, and another navy's Reciter would emit 90 in every direction
     * (docs/units.md).
     */
    faction: Faction.Hadron,
    /**
     * "140 damage at 1,000 m, 4.5 s cycle (31.1/s) — outranges the Cruiser's
     * 900." `ttkBands.test.ts` holds the doc's bands: a Corvette in ~14 s, a
     * Light Scout in two cycles, and it dies to a Corvette in ~11 s if the
     * Corvette gets there. The trade is the whole hull.
     */
    attackDamage: 140,
    attackRangeM: 1000,
    attackCooldownS: 4.5,
    // No tubes. The hull is the lance and nothing else: a 300 HP hull that
    // also carried two Corvette-killing torpedoes would be an ambush kit on
    // the navy whose doctrine is the fight it arranged, and §5's magazine
    // stays with the hulls built to close.
    carriesTorpedoes: false,
  },

  // --- The transports: one a navy, and a hold (docs/units.md, #501) --------
  //
  // Every figure below is SPEC, transcribed from the hull's stat block in
  // docs/units.md, "The transports". Every SIG is the *empty* figure: the
  // load is heard as HOLD.SIG_PER_BERTH a berth carried, added by acoustics
  // at every posture (docs/systems-echo.md §3). None carries a weapon.
  [UnitKind.Freighter]: {
    kind: UnitKind.Freighter,
    name: 'Freighter',
    role: 'Tough, loud transport that carries 6 berths of hulls.',
    /**
     * SPEC — docs/units.md, Freighter: "30 / 50 / — (no weapon), empty; 48 /
     * 68 full". A loaded Freighter under way is louder than a Cruiser under
     * way — 68 against 65 — and it stays that loud under Silent Running.
     */
    sigIdle: 30,
    sigCruise: 50,
    sigFiringBurst: 0,
    hyd: 35,
    pressureRating: 2,
    maxHp: 1800,
    speed: 30,
    // The roster's longest hull, past the Bulwark's 150: six berths of hold
    // have to read as volume at RTS distance. MAX_UNIT_RADIUS_M follows it.
    hullLengthM: 160,
    cost: 260,
    buildTimeS: 60,
    berths: 3,
    /** "Six berths — three Corvettes, or two Cruisers, or a Bulwark and two scouts." */
    holdBerths: 6,
    /**
     * Eighteen SIG of load on a hull that runs at 68 is only readable inside
     * a doctrine that plans to be heard; a Commune Freighter would be a hull
     * the Veil could never sail quietly and never afford to lose
     * (docs/units.md).
     */
    faction: Faction.Bathyarch,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Drifter]: {
    kind: UnitKind.Drifter,
    name: 'Drifter',
    role: 'Quiet, fast transport that carries 2 berths of hulls.',
    /**
     * SPEC — docs/units.md, Drifter: "4 / 10 / — (no weapon), empty; 10 / 16
     * full". A full Drifter at cruise is a Light Scout at idle.
     */
    sigIdle: 4,
    sigCruise: 10,
    sigFiringBurst: 0,
    hyd: 45,
    // The Commune baseline, and the hull's own: a horizontal argument.
    pressureRating: 1,
    maxHp: 300,
    speed: 90,
    // A hair longer than the Light Scout, which stays the roster's shortest.
    hullLengthM: 62,
    cost: 90,
    buildTimeS: 30,
    berths: 1,
    /** "Two berths — one Corvette, or two scouts." */
    holdBerths: 2,
    /**
     * SIG 10 at 90 m/s is the Veil's floor written onto a drive, and a Klaxon
     * Drifter would be the quietest hull on a navy whose doctrine is to be
     * heard (docs/units.md).
     */
    faction: Faction.Pelagia,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Verger]: {
    kind: UnitKind.Verger,
    name: 'Verger',
    role: 'PR 3 transport that carries 4 berths of hulls deep.',
    /** SPEC — docs/units.md, Verger: "14 / 26 / — (no weapon), empty; 26 / 38 full". */
    sigIdle: 14,
    sigCruise: 26,
    sigFiringBurst: 0,
    hyd: 60,
    // "On the hull, not lent by the baseline": what it carries crosses the
    // layer at this rating.
    pressureRating: 3,
    maxHp: 800,
    speed: 40,
    hullLengthM: 100,
    // The Precentor's price shape: the cohort programme's account beside the
    // Nodules (docs/economy.md §6).
    cost: 140,
    biomassCost: 30,
    buildTimeS: 45,
    berths: 2,
    /**
     * A descent saved is worth something only to the navy that lives below
     * the layer. Locked by its price alone until #1582, which left the Commune,
     * earning Biomass by bloom-share, a second way in (docs/units.md, design
     * notes).
     */
    faction: Faction.Directorate,
    /** "Four berths — four Choristers, or two Corvettes." */
    holdBerths: 4,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Antiphon]: {
    kind: UnitKind.Antiphon,
    name: 'Antiphon',
    role: 'Transport for 3 berths; hulls it lands get +1 PR for 20 s.',
    /**
     * SPEC — docs/units.md, Antiphon: "12 / 35 / — (no weapon), empty; 21 /
     * 44 full — and the figures are cone figures, as every Order hull's are".
     * The term applies at the listener (directional.ts), as it does to the
     * Clarion and the Reciter; the load is added before it.
     */
    sigIdle: 12,
    sigCruise: 35,
    sigFiringBurst: 0,
    hyd: 50,
    // The Hadron baseline. The grant is what it carries, not what it is.
    pressureRating: 2,
    maxHp: 700,
    speed: 60,
    hullLengthM: 110,
    // A Slipway hull, so a decision the crystal buys.
    cost: 300,
    crystalCost: 40,
    buildTimeS: 70,
    berths: 2,
    /** "Three berths — a Clarion and a scout, or three scouts." */
    holdBerths: 3,
    /**
     * The cone figure fails the Clarion test the way the Clarion does, and
     * the grant (HULL_EFFECTS.ANTIPHON) is the Spire's, which is the Order's
     * (docs/units.md).
     */
    faction: Faction.Hadron,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },

  /**
   * The scouts — one a navy (docs/units.md, "The scouts"; wave 2 of
   * docs/roster-plan.md, #506). None of the four carries a gun: the Light
   * Scout is the scout that also shoots, and each of these is a sensor
   * argument instead. Two of them are the wave's mechanisms made into hulls.
   */
  [UnitKind.Beacon]: {
    kind: UnitKind.Beacon,
    name: 'Beacon',
    role: 'Pings active sonar every 20 s by itself. Loud.',
    // SPEC — docs/units.md, Beacon: "30 / 42 / — (no weapon)". Loud at rest
    // for a scout, which is the Klaxon's whole account of scouting: this hull
    // was never going to sneak.
    sigIdle: 30,
    sigCruise: 42,
    sigFiringBurst: 0,
    // Mediocre ears on purpose. The Beacon does not listen its way to a
    // contact, it pings and reads the return; a good hydrophone would make the
    // cadence redundant and the hull incoherent.
    hyd: 55,
    pressureRating: 1,
    maxHp: 260,
    speed: 60,
    hullLengthM: 70,
    cost: 110,
    buildTimeS: 22,
    berths: 1,
    /**
     * A picket that pings every twenty seconds is only legible inside a navy
     * whose doctrine is being heard (docs/factions.md, the Klaxon). Anywhere
     * else it is a hull that reveals its owner on a clock for no compensating
     * argument — the Clarion test, failed the same way.
     */
    faction: Faction.Bathyarch,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    /**
     * The cycle. Twenty seconds is long enough that the schedule is a real
     * gift to a patient enemy (docs/systems-echo.md §5) and short enough that
     * the hull is genuinely holding a picket rather than decorating one.
     */
    pingCadenceS: 20,
  },
  [UnitKind.Glider]: {
    kind: UnitKind.Glider,
    name: 'Glider',
    role: 'Fast scout that can coast with its engine off, near silent.',
    // SPEC — docs/units.md, Glider: "8 / 16 / — (no weapon)". The figures that
    // matter are not these: with the drive cut it sits at 1.8, half its Silent
    // Running figure, and it is the only hull that is still moving there.
    sigIdle: 8,
    sigCruise: 16,
    sigFiringBurst: 0,
    /**
     * Deliberately poor. The Veil's scout is built to be *not heard* rather
     * than to hear — it finds things by being able to go and look at them, and
     * a Glider that also had ears would be the Acolyte with a better engine.
     */
    hyd: 45,
    pressureRating: 1,
    maxHp: 200,
    speed: 105,
    hullLengthM: 55,
    cost: 70,
    buildTimeS: 16,
    berths: 1,
    /**
     * A floor no other economy could stand behind (docs/roster-plan.md §3).
     * The Commune can field a hull that spends most of its life not moving
     * usefully because the Commune fields many of everything; a navy of few
     * heavy hulls cannot buy a scout that is switched off half the time.
     */
    faction: Faction.Pelagia,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    /**
     * Steerage with the drive cut — 35 m/s of the hull's 105. The one thing
     * that separates engine off from parking, and the reason this hull is a
     * doctrine rather than a stat line (docs/systems-echo.md §6).
     */
    glideSpeedFraction: 1 / 3,
  },
  [UnitKind.Acolyte]: {
    kind: UnitKind.Acolyte,
    name: 'Acolyte',
    role: 'Listening hull that hears best while stopped: HYD 85.',
    // SPEC — docs/units.md, Acolyte: "10 / 20 / — (no weapon)".
    sigIdle: 10,
    sigCruise: 20,
    sigFiringBurst: 0,
    // Ordinary ears under way; see hydStationary for the ones it was built
    // for. The gap between the two figures is the hull.
    hyd: 60,
    hydStationary: 85,
    /**
     * PR-2 on the hull, the Directorate's baseline lifting it to 3 — the
     * Chorister's rule, and for the Chorister's reason.
     */
    pressureRating: 2,
    maxHp: 200,
    speed: 40,
    hullLengthM: 58,
    // Grown, in the cohort programme's account (docs/economy.md §8).
    cost: 90,
    biomassCost: 15,
    buildTimeS: 20,
    berths: 1,
    /**
     * The tier it gains sitting still is the Listening; under another flag it
     * is a slow Light Scout. Locked by its price alone until #1582
     * (docs/units.md, design notes).
     */
    faction: Faction.Directorate,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Herald]: {
    kind: UnitKind.Herald,
    name: 'Herald',
    role: 'Fast scout: quiet moving away, loud toward what it faces.',
    // SPEC — docs/units.md, Herald: "14 / 45 / — (no weapon)". The cruise
    // figure is the loudest of the four scouts and means the least: it is a
    // cone figure, and the Order emits it forward (docs/systems-echo.md §8).
    sigIdle: 14,
    sigCruise: 45,
    sigFiringBurst: 0,
    hyd: 55,
    pressureRating: 1,
    maxHp: 240,
    speed: 100,
    hullLengthM: 65,
    cost: 100,
    buildTimeS: 20,
    berths: 1,
    /**
     * The cone term is gated on the owner being Hadron — "one navy's doctrine,
     * not physics" (docs/systems-echo.md §8, directional.ts), the same
     * exclusion that locks the Clarion. Another navy's Herald would emit 45 in
     * every direction: a scout as loud as a Cruiser at cruise, with nothing
     * bought for it. The lock is the stat line being readable at all.
     */
    faction: Faction.Hadron,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },

  /**
   * The ordnance hulls — one a navy (docs/units.md, "The ordnance hulls"; wave
   * 3 of docs/roster-plan.md, #507). Each sits on one corner of
   * docs/systems-combat.md §2's triangle and argues its navy's relationship to
   * the weapon: the Consortium spends everything at once, the Commune lies, the
   * Directorate bombs upward out of water it owns, the Order fires once at
   * something it is looking at.
   */
  [UnitKind.Broadside]: {
    kind: UnitKind.Broadside,
    name: 'Broadside',
    role: 'No gun: 4 torpedoes, then rearm at a Bastion or Foundry.',
    // SPEC — docs/units.md, Broadside: "42 / 58 / — (no gun)". The burst that
    // matters is not here: four launches at ORDNANCE.TORPEDO.LAUNCH_SIG apiece,
    // on a hull already in the sixties.
    sigIdle: 42,
    sigCruise: 58,
    sigFiringBurst: 0,
    hyd: 45,
    pressureRating: 2,
    maxHp: 700,
    speed: 40,
    hullLengthM: 120,
    cost: 400,
    buildTimeS: 70,
    berths: 3,
    /**
     * Four tubes on one hull is the Klaxon's alpha strike and nobody else's
     * (docs/factions.md). A navy that plans to be quiet cannot spend its whole
     * ordnance in twelve seconds and then sail home for ninety, which is what
     * this magazine costs: the hull is useless for the length of a rearm, and
     * the Consortium is the only navy whose doctrine already pays that bill.
     */
    faction: Faction.Bathyarch,
    // No gun at all. Every tube is a torpedo tube; the hull that spends its
    // ordnance has nothing left, which is the decision the magazine is for.
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: true,
    torpedoMagazine: 4,
  },
  [UnitKind.Weaver]: {
    kind: UnitKind.Weaver,
    name: 'Weaver',
    role: 'Lays 3 decoys that sound like a hull at SIG 45 for 25 s.',
    // SPEC — docs/units.md, Weaver: "12 / 22 / — (no weapon)". The hull is
    // quiet and the things it leaves behind are not, which is the whole trick.
    sigIdle: 12,
    sigCruise: 22,
    sigFiringBurst: 0,
    hyd: 50,
    pressureRating: 1,
    maxHp: 320,
    speed: 75,
    hullLengthM: 70,
    cost: 150,
    buildTimeS: 32,
    berths: 2,
    /**
     * Only the Veil prices its decoys against a Veil (docs/roster-plan.md §3).
     * A navy that is already the loudest thing in the water gains nothing by
     * adding three more contacts to its own picture; a navy that is normally
     * four quiet hulls gains an army that is not there.
     */
    faction: Faction.Pelagia,
    // Unarmed, and that is the argument rather than an omission: the Spinner is
    // the Commune's mine hull and this is its other silent weapon. A Weaver
    // that could also shoot would be a Corvette that lies.
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    decoyMagazine: 3,
  },
  [UnitKind.Thurible]: {
    kind: UnitKind.Thurible,
    name: 'Thurible',
    role: 'PR 3 hull whose depth charges burst above it, at hulls overhead.',
    // SPEC — docs/units.md, Thurible: "16 / 28 / 85 firing". The firing figure
    // is the charge's own detonation, heard a band away.
    sigIdle: 16,
    sigCruise: 28,
    sigFiringBurst: 0,
    hyd: 65,
    /**
     * PR-3 on the hull, which is the weapon's precondition and not a bonus: a
     * hull that bombs upward has to be under something first.
     */
    pressureRating: 3,
    maxHp: 620,
    speed: 42,
    // Grown, the cohort programme's account again. Only the Directorate lives
    // deep enough for "up" to be where the enemy is, which is the lock
    // (#1582; docs/units.md, design notes).
    cost: 300,
    biomassCost: 40,
    faction: Faction.Directorate,
    hullLengthM: 105,
    buildTimeS: 60,
    berths: 3,
    // A modest gun, and it earns its place twice: the hull is not helpless
    // between racks, and `spawnUnit` hangs the charge rack off being armed at
    // all (docs/systems-combat.md §5, "any combat hull can deploy one").
    attackDamage: 45,
    attackRangeM: 500,
    attackCooldownS: 3,
    carriesTorpedoes: false,
    // Half the general rack. The Thurible does this for a living; every other
    // hull does it once and goes back to its own weapon.
    depthChargeCooldownS: 6,
  },
  [UnitKind.Lance]: {
    kind: UnitKind.Lance,
    name: 'Lance',
    role: '1 torpedo, fired only at what the hull is facing.',
    // SPEC — docs/units.md, Lance: "20 / 50 / —", and the figures are cone
    // figures like every Order hull's (docs/systems-echo.md §8): 50 ahead, 17.5
    // on the beam, 5 astern. The hull is loudest exactly where it can shoot.
    sigIdle: 20,
    sigCruise: 50,
    sigFiringBurst: 0,
    hyd: 50,
    pressureRating: 2,
    maxHp: 380,
    speed: 65,
    hullLengthM: 95,
    cost: 320,
    // A Slipway hull, so the crystal is the decision (docs/economy.md §8).
    crystalCost: 40,
    buildTimeS: 60,
    berths: 2,
    /**
     * The cone term is one navy's doctrine and not physics
     * (docs/systems-echo.md §8), and this hull's whole weapon is built on it:
     * a launch is refused outside the bearing the hull is loudest in. Under any
     * other flag the gate would be a rule with nothing behind it — a tube that
     * refuses shots for no reason its own signature can explain.
     */
    faction: Faction.Hadron,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: true,
    torpedoMagazine: 1,
    coneLockedTorpedo: true,
  },

  /**
   * The siege hulls — one a navy (docs/units.md, "The siege hulls"; wave 4 of
   * docs/roster-plan.md, #508). Nothing in the roster killed a structure well,
   * and the superweapons are sites rather than hulls (docs/factions.md), so
   * these four are each navy's answer to a wall. Only one of them is a gun.
   */
  [UnitKind.Furnace]: {
    kind: UnitKind.Furnace,
    name: 'Furnace',
    role: 'Siege hull: cuts structures at 320 m; weak against hulls.',
    // SPEC — docs/units.md, Furnace: "40 / 55 / 75 cutting".
    sigIdle: 40,
    sigCruise: 55,
    sigFiringBurst: 0,
    hyd: 40,
    pressureRating: 2,
    maxHp: 900,
    speed: 32,
    hullLengthM: 115,
    cost: 380,
    buildTimeS: 68,
    berths: 3,
    /**
     * Thermal cutters are the Consortium's tool (docs/hazards.md §4 — the same
     * gear that opens kelp), and a hull that must stand at 320 m of a wall for
     * half a minute at SIG 75 is only fieldable by a navy that brings a Bulwark
     * to stand in front of it. Every other doctrine would be buying a siege it
     * cannot escort.
     */
    faction: Faction.Bathyarch,
    /**
     * Nine. Floored deliberately low so a Corvette out-trades it four to one
     * (§9's ≥ 90 s band): the cutter is a tool, and a siege hull that could
     * also fight would be the best line hull in the game.
     */
    attackDamage: 9,
    // 15 cycles on a 1,500 HP Refinery at 2 s a cycle — 30 s, inside §9's
    // 25–40 s band, which is long enough that the defender can arrive.
    attackDamageStructure: 100,
    /**
     * 320, not the 200 the sketch asked for (docs/roster-plan.md §3), and the
     * difference is the separation system rather than a balance opinion.
     *
     * Hulls are held off a structure's footprint: measured, a Refinery holds
     * one at 198 m, a Foundry at 218 and a **Bastion at 278**. A 200 m cutter
     * can therefore reach exactly nothing — it walks to the ring, sits 18 m
     * outside its own range and cuts air, forever, which is what the first
     * draft of this hull did. Anything that besieges has to out-reach the ring
     * around the biggest wall in the game, and the Bastion is the one a siege
     * exists for.
     */
    attackRangeM: 320,
    attackCooldownS: 2,
    carriesTorpedoes: false,
    // The cutters, while they run. Above every cruise SIG in the roster and
    // below a ping: a siege you can hear being prepared.
    sigWorking: 75,
  },
  [UnitKind.Blight]: {
    kind: UnitKind.Blight,
    name: 'Blight',
    role: 'Siege hull: silently rots a structure from 350 m.',
    // SPEC — docs/units.md, Blight: "10 / 20 / — (no weapon)". The hull is
    // quiet and what it leaves behind makes no sound at all.
    sigIdle: 10,
    sigCruise: 20,
    sigFiringBurst: 0,
    hyd: 45,
    pressureRating: 1,
    maxHp: 340,
    speed: 60,
    hullLengthM: 80,
    cost: 300,
    // The spore is a Deepbloom strain, so the crystal pays for it
    // (docs/economy.md §2, §7) — the one siege hull priced in the deep's own
    // account rather than in tonnage.
    crystalCost: 60,
    buildTimeS: 55,
    berths: 2,
    /**
     * A wall that falls in silence is the Veil's argument and nobody else's.
     * Under any other flag the strain would be a damage-over-time with no
     * doctrine behind it — and the Commune is the navy whose whole case is
     * that you do not hear it coming.
     */
    faction: Faction.Pelagia,
    // Unarmed. The spore is the weapon, and a Blight that could also shoot
    // would have a reason to be seen.
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Lure]: {
    kind: UnitKind.Lure,
    name: 'Lure',
    role: 'Siege hull: for 60 s, fauna hear all within 500 m twice as loud.',
    // SPEC — docs/units.md, Lure: "14 / 24 / 55 singing".
    sigIdle: 14,
    sigCruise: 24,
    sigFiringBurst: 0,
    hyd: 60,
    /** PR-3 on the hull, the Listening's own water. */
    pressureRating: 3,
    maxHp: 560,
    speed: 40,
    cost: 280,
    // Grown. The Drift it calls renders into the account only the Directorate
    // earns at full rate, so the song pays the navy that sang it — the lock
    // since #1582 (docs/units.md, design notes).
    biomassCost: 50,
    faction: Faction.Directorate,
    hullLengthM: 100,
    buildTimeS: 58,
    berths: 3,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    // The song, while it runs. Loud enough to be the reason the fauna came.
    sigWorking: 55,
  },
  [UnitKind.Tocsin]: {
    kind: UnitKind.Tocsin,
    name: 'Tocsin',
    role: 'Siege gun with 1,400 m reach; fires only when stopped.',
    // SPEC — docs/units.md, Tocsin: "22 / 55 / 88 firing", and the hull
    // figures are cone figures like every Order hull's.
    sigIdle: 22,
    sigCruise: 55,
    sigFiringBurst: 0,
    hyd: 45,
    pressureRating: 2,
    maxHp: 340,
    speed: 55,
    hullLengthM: 105,
    cost: 340,
    crystalCost: 40,
    buildTimeS: 62,
    berths: 2,
    /**
     * The bell. A gun that only fires standing still, at the loudest sustained
     * figure in the roster, is a hull that announces its navy's position for
     * as long as it works — which is the Order's doctrine stated as a weapon
     * and would be an unpriced liability under any other.
     */
    faction: Faction.Hadron,
    // 6 cycles on a Corvette at 5 s — 30 s, twice a Corvette's own duel band,
    // so nothing mistakes this for a line hull.
    attackDamage: 70,
    // 5 cycles on a 1,000 HP turret — 25 s, inside §9's 20–35 s band.
    attackDamageStructure: 200,
    attackRangeM: 1400,
    attackCooldownS: 5,
    carriesTorpedoes: false,
    firesOnlyStationary: true,
    // Standing and firing. Above the Furnace's cutters and below a ping: §9's
    // "the loudest thing in the water short of a ping".
    sigWorking: 88,
  },
  [UnitKind.Caisson]: {
    kind: UnitKind.Caisson,
    name: 'Caisson',
    role: 'Tough line warship, as loud stopped as moving.',
    /**
     * SPEC — docs/units.md, Caisson: "64 / 64 / +25 — flat, like the
     * Corvette's, because there is nothing aboard to throttle."
     *
     * Four above `FACTION_COMBAT.KLAXON.SIG_THRESHOLD`, which is the hull:
     * the Consortium's +12% reads *live* SIG, so every other hull in the navy
     * buys the bonus by descending, working or standing in a storm and this
     * one simply has it. Silent Running still drops it under the line, which
     * is the trade — the quiet or the 12%, never both.
     */
    sigIdle: 64,
    sigCruise: 64,
    sigFiringBurst: 25,
    hyd: 45,
    pressureRating: 2,
    maxHp: 560,
    speed: 70,
    hullLengthM: 90,
    cost: 170,
    buildTimeS: 38,
    berths: 2,
    /**
     * The Clarion test, failed the way the Clarion fails it: a hull whose
     * whole argument is one navy's damage rule reads as a slow, loud,
     * overpriced Corvette to the other three (docs/units.md).
     */
    faction: Faction.Bathyarch,
    /**
     * A Corvette's gun, unchanged, and that is the entry. Under the Klaxon it
     * lands 56, so §9's bands are 8 cycles on a Corvette (12.6 s) against the
     * Corvette's own 9, and 12 cycles the other way (19.8 s).
     */
    attackDamage: 50,
    attackRangeM: 550,
    attackCooldownS: 1.8,
    carriesTorpedoes: true,
  },
  [UnitKind.Reed]: {
    kind: UnitKind.Reed,
    name: 'Reed',
    role: 'Fast, quiet line warship with a 420 m gun.',
    /**
     * SPEC — docs/units.md, Reed: "12 / 20 / +25 — 20 at 100 m/s against the
     * Corvette's 28 at 85", which is the Veil's argument written out as one
     * row.
     */
    sigIdle: 12,
    sigCruise: 20,
    sigFiringBurst: 25,
    // The baseline listener's ears, unchanged: this hull's difference is where
    // it is, not what it hears.
    hyd: 50,
    /**
     * PR-1, one below the Corvette it replaces. "They don't survive the deep;
     * they terraform it" (docs/factions.md) — the Commune's line hull cannot
     * follow a fight under the Shelf, and the Sower stays the navy's only hull
     * above the baseline.
     */
    pressureRating: 1,
    maxHp: 340,
    speed: 100,
    hullLengthM: 70,
    cost: 105,
    buildTimeS: 26,
    berths: 2,
    /**
     * 20 under way is unreadable outside a navy whose economy is built to be
     * poor and unheard; any other doctrine buying this has bought a Corvette
     * that dies faster (docs/units.md).
     */
    faction: Faction.Pelagia,
    /**
     * The Corvette's gun, 130 m shorter. §9: 9 cycles on a Corvette (14.4 s,
     * the Corvette's own duel band) and 7 cycles the other way (10.8 s).
     */
    attackDamage: 50,
    attackRangeM: 420,
    attackCooldownS: 1.8,
    carriesTorpedoes: true,
  },
  [UnitKind.Bower]: {
    kind: UnitKind.Bower,
    name: 'Bower',
    role: 'After 30 s stopped, grows a 175 m cloud that hides and deafens all inside.',
    /**
     * SPEC — docs/units.md, Bower: "10 / 16 / — , and 45 while it is grown
     * out". The working figure is the Sower's, because a bloom is a bloom —
     * and it is *heard* at 18, because the cloud suppresses everything inside
     * it and the hull is inside it. Nothing here special-cases that: the veil
     * pass in systems/auras.ts is symmetric and always was.
     */
    sigIdle: 10,
    sigCruise: 16,
    sigFiringBurst: 0,
    sigWorking: 45,
    // 40 under way, and 5 while grown out — its own cloud blinds it exactly as
    // it blinds everyone else. The anchor is a deaf place, for both sides.
    hyd: 40,
    pressureRating: 1,
    maxHp: 620,
    speed: 40,
    hullLengthM: 105,
    /**
     * Nodules only, for the Sower's reason (#491): a hull that makes a field
     * workable may not be priced in what the field yields, or the navy needs
     * the crystal to buy the key to the crystal.
     */
    cost: 360,
    buildTimeS: 66,
    berths: 3,
    /**
     * It is a Spore Veil with a drive, and only the Commune has a Spore Veil
     * (docs/units.md).
     */
    faction: Faction.Pelagia,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
  },
  [UnitKind.Derrick]: {
    kind: UnitKind.Derrick,
    name: 'Derrick',
    role: 'Heavy 700 m gun that fires at the loudest enemy in range.',
    /**
     * SPEC — docs/units.md, "The mid-tier". Under the Klaxon's line at rest
     * and over it the moment the drive turns, which is the figure that is a
     * decision: this hull buys §11's +12% by being *in* the fight, where the
     * Caisson owns it by never dropping below 60 at all.
     */
    sigIdle: 58,
    sigCruise: 66,
    sigFiringBurst: 30,
    /** A Corvette's, and the best on any Consortium gun. For its player: the
     * gun takes the loudest hull in its range, heard or not. */
    hyd: 50,
    pressureRating: 2,
    maxHp: 1050,
    speed: 50,
    hullLengthM: 120,
    cost: 330,
    buildTimeS: 60,
    berths: 3,
    /**
     * 35 damage a second against the Cruiser's 40 at 420 nodules. The cheaper
     * hull and the weaker gun; what the difference buys is the trigger below.
     */
    attackDamage: 105,
    attackRangeM: 700,
    attackCooldownS: 3.0,
    carriesTorpedoes: false,
    acquiresByLoudness: true,
    faction: Faction.Bathyarch,
  },
  [UnitKind.Responsory]: {
    kind: UnitKind.Responsory,
    name: 'Responsory',
    role: 'Gun that deals 1.5× damage to targets louder than SIG 60.',
    /**
     * SPEC — docs/systems-echo.md §8's balance clause, and cone figures like
     * every Order hull's: 78 ahead, 27.3 on the beam, 7.8 astern, and 35.1
     * over the compass against the Clarion's 27.9 and the Reciter's 40.5. It
     * idles at the Clarion's compass figure and is louder under way, which is
     * the shape every Order hull has (quiet stopped, loud moving, the heading
     * the lever).
     */
    sigIdle: 60,
    sigCruise: 78,
    /**
     * The Order's, not the hull's. Energy replaces a burst outright rather
     * than scaling it (`firingSigFor`), so this is read from the faction like
     * the Clarion's and the Reciter's instead of being listed beside them.
     */
    sigFiringBurst: FACTION_COMBAT.ENERGY.FIRING_SIG,
    /** The baseline listener's. §8's term "changes what a Knight emits and
     * never what a Knight hears". */
    hyd: 50,
    pressureRating: 2,
    maxHp: 460,
    speed: 62,
    hullLengthM: 95,
    cost: 230,
    buildTimeS: 46,
    berths: 2,
    /**
     * 27 damage a second against the quiet and 40 against the loud — the
     * Clarion's base rate, and the Reciter's when the target is over the line.
     */
    attackDamage: 70,
    attackRangeM: 750,
    attackCooldownS: 2.6,
    carriesTorpedoes: false,
    /** The Klaxon's own threshold, read from the other side of the water. */
    loudTargetSigThreshold: FACTION_COMBAT.KLAXON.SIG_THRESHOLD,
    loudTargetDamageMultiplier: 1.5,
    faction: Faction.Hadron,
  },
  [UnitKind.Gantry]: {
    kind: UnitKind.Gantry,
    name: 'Gantry',
    role: 'Carrier: launches 2 loud Spark craft.',
    /**
     * SPEC — docs/units.md, Gantry: "52 / 66, and +35 at every launch". Over
     * the Klaxon's line under way, which is where every Consortium hull that
     * matters lives; the launch transient is `FLIGHT.LAUNCH_SIG` and is the
     * same for all four decks.
     */
    sigIdle: 52,
    sigCruise: 66,
    /** No gun. The deck is what this hull fires (docs/systems-combat.md §15). */
    sigFiringBurst: 0,
    hyd: 45,
    pressureRating: 2,
    maxHp: 1500,
    speed: 38,
    hullLengthM: 140,
    cost: 520,
    buildTimeS: 95,
    /** Three for the hull and one for each craft the deck holds. */
    berths: 5,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    flight: { craft: UnitKind.Spark, capacity: 2, rebuildS: 45 },
    faction: Faction.Bathyarch,
  },
  [UnitKind.Rootstock]: {
    kind: UnitKind.Rootstock,
    name: 'Rootstock',
    role: 'Carrier: launches 4 near-silent Runner craft.',
    /** SPEC — docs/units.md, Rootstock: "8 / 16, and +35 at every launch". */
    sigIdle: 8,
    sigCruise: 16,
    sigFiringBurst: 0,
    hyd: 45,
    /** The Commune baseline, and so the ceiling on the band its flight holds. */
    pressureRating: 1,
    maxHp: 620,
    speed: 55,
    hullLengthM: 115,
    cost: 340,
    buildTimeS: 70,
    berths: 7,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    flight: { craft: UnitKind.Runner, capacity: 4, rebuildS: 30 },
    faction: Faction.Pelagia,
  },
  [UnitKind.Succentor]: {
    kind: UnitKind.Succentor,
    name: 'Succentor',
    role: 'PR 4 carrier: launches 5 Treble craft in deep water.',
    /** SPEC — docs/units.md, Succentor: "20 / 30, and +35 at every launch". */
    sigIdle: 20,
    sigCruise: 30,
    sigFiringBurst: 0,
    /** The office's ears, and the reason the deep is worth this navy holding. */
    hyd: 60,
    /**
     * The Hadal band — the Dredge's water (docs/units.md, Succentor). The
     * second PR-4 hull in the roster and the first whose *flight* is rated for
     * the band with it: a craft holds the band it was launched into, so a
     * Treble that was not PR-4 would crush on the tick it left the deck.
     */
    pressureRating: 4,
    maxHp: 900,
    speed: 34,
    hullLengthM: 130,
    cost: 300,
    /** A Treble is a cohort that does not come home (docs/economy.md §6). */
    biomassCost: 60,
    buildTimeS: 84,
    berths: 8,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    flight: { craft: UnitKind.Treble, capacity: 5, rebuildS: 24 },
    faction: Faction.Directorate,
  },
  [UnitKind.Offertory]: {
    kind: UnitKind.Offertory,
    name: 'Offertory',
    role: 'Carrier: launches 2 Versicle craft toward what it faces.',
    /**
     * SPEC — docs/units.md, Offertory: "18 / 48 cone figures, as every Order
     * entry's are" (docs/systems-echo.md §8).
     */
    sigIdle: 18,
    sigCruise: 48,
    sigFiringBurst: 0,
    /** The baseline listener's: §8's term moves what a Knight emits, not hears. */
    hyd: 50,
    pressureRating: 2,
    maxHp: 520,
    speed: 58,
    hullLengthM: 120,
    cost: 420,
    crystalCost: 40,
    buildTimeS: 88,
    berths: 5,
    attackDamage: 0,
    attackRangeM: 0,
    attackCooldownS: 0,
    carriesTorpedoes: false,
    /**
     * The Lance's gate spent on craft instead of a torpedo: a launch is
     * refused outside the hull's own cone, so an Offertory launching is an
     * Offertory facing the fight, at its loudest.
     */
    flight: { craft: UnitKind.Versicle, capacity: 2, rebuildS: 60, coneGatedLaunch: true },
    faction: Faction.Hadron,
  },
  [UnitKind.Spark]: {
    kind: UnitKind.Spark,
    name: 'Spark',
    role: "The Gantry's craft: a loud, short-range gun.",
    /**
     * SPEC — docs/units.md, "The craft": 40 / 62. Over the Klaxon's 60 under
     * way, so a Spark's gun carries the +12% and a Spark is what a seeker
     * aimed at its carrier takes instead (docs/systems-combat.md §5, §15).
     */
    sigIdle: 40,
    sigCruise: 62,
    sigFiringBurst: 12,
    /** A craft hears poorly and hears for its owner: a flight is four listening
     * posts inside the tether, and that is as far as a carrier ever scouts. */
    hyd: 20,
    pressureRating: 2,
    maxHp: 120,
    speed: 70,
    hullLengthM: 20,
    /** Unbuyable rather than free: the Gantry's 520 is what paid for it. */
    cost: 0,
    buildTimeS: 0,
    /** The deck's berths are the carrier's, charged when the carrier is queued. */
    berths: 0,
    attackDamage: 22,
    attackRangeM: 350,
    attackCooldownS: 2.0,
    carriesTorpedoes: false,
    launchedFrom: UnitKind.Gantry,
    faction: Faction.Bathyarch,
  },
  [UnitKind.Runner]: {
    kind: UnitKind.Runner,
    name: 'Runner',
    role: "The Rootstock's craft: near silent, with a light gun.",
    /**
     * SPEC — docs/units.md, "The craft": 4 / 9. Under the Glider's floor, and
     * under every threshold in docs/systems-echo.md §3 at the ranges a fight
     * happens at — the Veil's economy written as a craft.
     */
    sigIdle: 4,
    sigCruise: 9,
    sigFiringBurst: 10,
    hyd: 20,
    pressureRating: 1,
    maxHp: 70,
    speed: 95,
    hullLengthM: 14,
    cost: 0,
    buildTimeS: 0,
    berths: 0,
    attackDamage: 14,
    attackRangeM: 300,
    attackCooldownS: 2.0,
    carriesTorpedoes: false,
    launchedFrom: UnitKind.Rootstock,
    faction: Faction.Pelagia,
  },
  [UnitKind.Treble]: {
    kind: UnitKind.Treble,
    name: 'Treble',
    role: "The Succentor's craft: PR 4, with a light gun.",
    /** SPEC — docs/units.md, "The craft": 8 / 14. */
    sigIdle: 8,
    sigCruise: 14,
    sigFiringBurst: 10,
    /** The Listening's, even in a craft: the flight is why the deep is worth holding. */
    hyd: 30,
    /** PR-4 like the hull that built it — a craft holds its carrier's band. */
    pressureRating: 4,
    maxHp: 90,
    speed: 45,
    hullLengthM: 16,
    cost: 0,
    buildTimeS: 0,
    berths: 0,
    attackDamage: 12,
    attackRangeM: 320,
    attackCooldownS: 2.2,
    carriesTorpedoes: false,
    launchedFrom: UnitKind.Succentor,
    faction: Faction.Directorate,
  },
  [UnitKind.Versicle]: {
    kind: UnitKind.Versicle,
    name: 'Versicle',
    role: "The Offertory's craft: tough, with a heavy gun.",
    /** SPEC — docs/units.md, "The craft": 20 / 50, cone figures like every
     * Order entry's (docs/systems-echo.md §8). */
    sigIdle: 20,
    sigCruise: 50,
    /**
     * The Order's, not the hull's — energy replaces a burst outright rather
     * than scaling it (`firingSigFor`), which is why the Clarion, the Reciter
     * and the Responsory all read theirs from `FACTION_COMBAT` too.
     */
    sigFiringBurst: FACTION_COMBAT.ENERGY.FIRING_SIG,
    hyd: 20,
    pressureRating: 2,
    maxHp: 150,
    speed: 80,
    hullLengthM: 22,
    cost: 0,
    buildTimeS: 0,
    berths: 0,
    /** 17.3 damage a second each, so the pair is the roster's strongest flight
     * — bought with a 60 s rebuild and a deck that holds two. */
    attackDamage: 45,
    attackRangeM: 500,
    attackCooldownS: 2.6,
    carriesTorpedoes: false,
    launchedFrom: UnitKind.Offertory,
    faction: Faction.Hadron,
  },
};

export function statsFor(kind: UnitKind): UnitStats {
  return UNIT_STATS[kind];
}

/**
 * May this navy build this hull?
 *
 * One rule with two readers, for `PRODUCIBLE`'s reason: the server validates
 * production against it and the command bar renders the yard's roster from
 * it, and two copies would eventually disagree about which navy owns which
 * hull. The seven generic hulls are nobody's; the rung's eight are each one
 * navy's — see `UnitStats.faction`.
 */
export function unitAvailableTo(kind: UnitKind, faction: Faction): boolean {
  const locked = UNIT_STATS[kind].faction;
  return locked === undefined || locked === faction;
}

/**
 * The escort each navy opens with, beside its Harvester. TUNABLE — the docs
 * fix that the opening kit is self-sufficient (docs/economy.md §8), not what
 * sails in it.
 *
 * Keyed per navy so that a navy's own scout and line hull can take the
 * commons' place in its opening the day they exist, without
 * `Match.spawnStartingBase` learning anything new (docs/roster-plan.md §4,
 * wave 0). Wave 5 is that day for the escort: every navy now has a line hull —
 * the Caisson, the Reed, the Chorister by price and the Clarion — so the two
 * Corvettes are gone and each navy opens in its own (#509). The scout stays a
 * Light Scout for now; the commons' fate is wave 6's decision, and moving that
 * slot is part of it.
 *
 * **A scout and a pair, for everybody.** The kit's *shape* is the rule the
 * swap is held to (`packages/shared/test/units.test.ts`) — it is the shape the
 * kit has always had — and what a navy's pair is worth is its doctrine: the
 * Order's two Clarions cost three times the Directorate's two Choristers and
 * the Consortium's two Caissons carry a third more plate than anybody's.
 *
 * Equal *tonnage* was the other candidate and was measured and rejected. Four
 * berths of escort each gives the Directorate four one-berth Choristers, which
 * is its doctrine on paper — "very many, cheap, slow" — and in a game about
 * hidden information it is not a tonnage change at all: it is four sets of the
 * best ears in the roster against everyone else's two, from tick zero. Over
 * thirty matches it took that navy from 56% to 74% while nothing else in its
 * row moved, and it cost the Echo pass a third more path integrals for the
 * privilege. The opening is a starting picture rather than a budget.
 *
 * This moves the baseline, which is why the replay format bumps with it.
 * Every entry must pass `unitAvailableTo` for its own navy; the shared tests
 * hold that, so a kit can never open with a hull its yard would refuse.
 */
export const OPENING_ESCORT: Record<Faction, readonly UnitKind[]> = {
  [Faction.Bathyarch]: [UnitKind.LightScout, UnitKind.Caisson, UnitKind.Caisson],
  [Faction.Pelagia]: [UnitKind.LightScout, UnitKind.Reed, UnitKind.Reed],
  [Faction.Directorate]: [UnitKind.LightScout, UnitKind.Chorister, UnitKind.Chorister],
  [Faction.Hadron]: [UnitKind.LightScout, UnitKind.Clarion, UnitKind.Clarion],
};

/**
 * The largest radius in the roster, for sizing separation queries.
 *
 * Derived from the roster rather than written down: separation queries a
 * broadphase for neighbours within `ownRadius + this`, so a hull longer than
 * the hardcoded figure would simply not be found by the hulls it was
 * overlapping — a collision bug that reads as an unrelated formation glitch.
 */
export const MAX_UNIT_RADIUS_M =
  Math.max(...Object.values(UNIT_STATS).map((stats) => stats.hullLengthM)) / 2;

/**
 * The Pressure Rating a hull of this kind actually carries for this faction.
 *
 * The hull's own rating or its navy's baseline, whichever is greater
 * (docs/systems-depth.md §3). Every reader of a unit's rating should come
 * through here rather than `statsFor(kind).pressureRating`, which is the
 * roster number and not what the hull in the water has.
 *
 * Aura grants — the Sounding Spire's +1 — are *on top* of this and live in
 * `Pressure.bonus`, because a rented rating has to be able to evaporate and a
 * baseline never does.
 */
export function effectivePressureRating(kind: UnitKind, faction: Faction): number {
  return Math.max(UNIT_STATS[kind].pressureRating, FACTION_PRESSURE_BASELINE[faction]);
}

/**
 * The depth a hull rated `rating` is delivered at when its spawn names none
 * (`DEPTH.DELIVERED_SHELF_M`, `DEPTH.DELIVERED_M`). `spawnUnit` delivers at
 * it, and a phantom return claims it (#1294): one rule, so the depth a phantom
 * claims for a kind cannot drift from the depth `spawnUnit` delivers an
 * unrefitted hull of that kind at.
 */
export function deliveryDepthM(rating: number): number {
  return rating >= 2 ? DEPTH.DELIVERED_M : DEPTH.DELIVERED_SHELF_M;
}
