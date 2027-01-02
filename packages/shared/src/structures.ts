/**
 * Prototype structure roster — the base-building half of the classic RTS loop.
 *
 * Structures follow the same acoustic law as units: everything that pays is
 * loud (docs/economy.md §4 puts the refinery at 55-75 SIG *sustained*, the
 * loudest permanent thing a player owns). A base is therefore not a safe rear
 * area but a broadcast tower — which is the whole design.
 *
 * SIG figures marked SPEC come from docs/economy.md; the rest are TUNABLE
 * prototype numbers in the same spirit as units.ts.
 */

import { COMMUNE_ECONOMY, THERMAL_DRAW } from './constants.js';
import { Biome, Faction, StructureKind, UnitKind } from './types.js';
import { unitAvailableTo } from './units.js';

export interface StructureStats {
  kind: StructureKind;
  name: string;
  /** Sustained acoustic signature once commissioned and idle. */
  sigIdle: number;
  /** Sustained signature while working (refining runs always; producing counts). */
  sigActive: number;
  /** Passive listening sensitivity. Structures are anchored hydrophone arrays. */
  hyd: number;
  maxHp: number;
  cost: number;
  /**
   * Resonance Crystal cost, when the thing is crystal-locked.
   *
   * The four faction signature structures are exactly the "upper tech tier"
   * docs/economy.md §2 says every faction gates behind crystal — one per navy,
   * and each is the structure that expresses that navy's doctrine.
   */
  crystalCost?: number;
  /**
   * Biomass cost, for a structure the cohort programme grows rather than
   * builds — docs/habitats.md has Sufficiency heated and lit from Biomass the
   * way its hulls are grown. Nothing in this roster is priced in it yet; the
   * column is here so the price of a structure and the price of a hull are
   * the same three accounts, read by the same functions (economy.ts).
   */
  biomassCost?: number;
  buildTimeS: number;
  /** Footprint radius in metres, for placement checks and rendering. */
  radiusM: number;
  /**
   * Derived from the models, not TUNABLE — metres from where the structure
   * stands to its top: the tallest
   * of its navies' committed models at canonical scale, rounded up, and held
   * to them by packages/frontend/test/structureHeight.test.mjs. Read only on
   * volumetric ground, where it blocks as far up the column as the model is
   * drawn, `heightM / DEPTH_VISUAL_M_PER_M`, and a hull clear above that passes
   * over the footprint (docs/free-water-slice.md §9); every shipped map but the
   * Kelp Labyrinth (#2370) blocks at all depths.
   */
  heightM: number;
  /** Harvesters may dock and deposit here. */
  acceptsDeposits: boolean;
  /** May be queued for construction. The Bastion deliberately cannot. */
  constructible: boolean;
  /**
   * Faction signature structures: only this faction may build it. Absent on
   * the core four, which every navy fields (docs/units.md).
   */
  faction?: Faction;
  /** Armed structures only (the Sentinel Turret). */
  attackDamage?: number;
  attackRangeM?: number;
  attackCooldownS?: number;
  /** Additive SIG burst while firing, same contract as UnitStats. */
  sigFiringBurst?: number;
  /**
   * Thermal Draw this structure produces, per docs/economy.md §2.
   *
   * Only the vent tap produces. A rate, not a stockpile: it counts while the
   * structure is alive and stops the moment it is not.
   */
  drawCapacity?: number;
  /**
   * Thermal Draw this structure consumes.
   *
   * Kept to a small, legible set. The Bastion demands nothing on purpose — a
   * player whose power fails should be slowed, never bricked, and a base that
   * needed power to accept deposits would be exactly that.
   */
  drawDemand?: number;
  /** Buildable only on this biome, when set. The vent tap is the only one. */
  requiresBiome?: Biome;
}

export const STRUCTURE_STATS: Record<StructureKind, StructureStats> = {
  [StructureKind.Bastion]: {
    kind: StructureKind.Bastion,
    name: 'Bastion',
    // TUNABLE — a settlement hums; it can never be silent-run.
    sigIdle: 35,
    sigActive: 35,
    // A base mounts the largest fixed arrays a faction owns.
    hyd: 60,
    maxHp: 5000,
    cost: 0, // Never purchased; you start with exactly one, and it is the stake.
    buildTimeS: 0,
    radiusM: 220,
    heightM: 128,
    acceptsDeposits: true,
    constructible: false,
    /**
     * The settlement's own plant.
     *
     * docs/economy.md §2 places Thermal Draw in "Thermal Veins, Shelf and
     * Mid-Water" — the vein is the concentrated source, not the only one, and
     * a bastion sits on working ground. Sized to cover the opening kit exactly
     * (a pre-built Foundry at 4 plus a first Refinery at 2), so a player is
     * never starved for existing and the *first expansion* is the decision.
     *
     * Without this the pre-built Foundry starts every match in deficit, which
     * would make a vent tap a compulsory opening rather than a choice — and
     * would be unplayable on a map with no vein terrain at all.
     */
    drawCapacity: 6,
  },
  [StructureKind.Refinery]: {
    kind: StructureKind.Refinery,
    name: 'Nodule Refinery',
    // SPEC — docs/economy.md §4: refining is 55-75 SIG sustained. A refinery
    // is loud whether or not a harvester is docked; that is its identity.
    sigIdle: 65,
    sigActive: 65,
    hyd: 30,
    maxHp: 1500,
    cost: 300,
    buildTimeS: 45,
    radiusM: 140,
    heightM: 209,
    acceptsDeposits: true,
    constructible: true,
    drawDemand: 2,
  },
  [StructureKind.Foundry]: {
    kind: StructureKind.Foundry,
    name: 'Foundry',
    // TUNABLE — construction is loud (docs/systems-echo.md §2); an idle line
    // merely hums.
    sigIdle: 25,
    sigActive: 55,
    hyd: 30,
    maxHp: 2000,
    cost: 400,
    buildTimeS: 60,
    radiusM: 160,
    heightM: 136,
    acceptsDeposits: false,
    constructible: true,
    // The largest consumer, and the one whose starvation the player feels:
    // production is what a deficit slows down.
    drawDemand: 4,
  },
  [StructureKind.SentinelTurret]: {
    kind: StructureKind.SentinelTurret,
    name: 'Sentinel Turret',
    // TUNABLE — a turret is an ambush predator: near-silent until it fires,
    // then a firing spike like any other weapon.
    sigIdle: 12,
    sigActive: 12,
    hyd: 55,
    maxHp: 1000,
    cost: 250,
    buildTimeS: 30,
    radiusM: 60,
    heightM: 102,
    acceptsDeposits: false,
    constructible: true,
    // Solved from docs/systems-combat.md §9's band: a turret takes about
    // eighteen seconds to kill a Corvette. It deters and punishes; it does
    // not delete, which is what keeps static defence a wall rather than a
    // trap. The cycle is ×1.5 what it was, with the whole roster (#463).
    attackDamage: 50,
    attackRangeM: 700,
    attackCooldownS: 2.25,
    sigFiringBurst: 30,
  },
  [StructureKind.BaffleBarge]: {
    kind: StructureKind.BaffleBarge,
    name: 'Baffle Barge',
    // SPEC — docs/units.md: SIG 30 idle / 40 active; HYD 40; cost 600; build
    // 120 s. The Consortium's answer to being the loudest navy afloat: it does not
    // get quieter, it buys a bubble where loudness carries less.
    sigIdle: 30,
    sigActive: 40,
    hyd: 40,
    maxHp: 1400,
    cost: 600,
    crystalCost: 120,
    buildTimeS: 120,
    radiusM: 90,
    heightM: 75,
    acceptsDeposits: false,
    constructible: true,
    faction: Faction.Bathyarch,
  },
  [StructureKind.Cantor]: {
    kind: StructureKind.Cantor,
    name: 'Cantor',
    // SPEC — docs/units.md: SIG 35 idle; cost 300; build 80 s. The dome's
    // +25 HYD (cap 95) aura is in STRUCTURE_AURAS.
    sigIdle: 35,
    sigActive: 35,
    // The dome itself is one of the fixed arrays it grants everyone else.
    hyd: 80,
    maxHp: 1200,
    cost: 300,
    crystalCost: 120,
    buildTimeS: 80,
    radiusM: 80,
    heightM: 110,
    acceptsDeposits: false,
    constructible: true,
    faction: Faction.Directorate,
  },
  [StructureKind.SoundingSpire]: {
    kind: StructureKind.SoundingSpire,
    name: 'Sounding Spire',
    // SPEC — docs/units.md: SIG 80 when active (directional); cost 750;
    // build 150 s. Idle hum is TUNABLE — the doc authors only the active
    // figure. Active means projecting depth access (any allied unit riding
    // the PR aura), which is why deep play under a spire is never quiet.
    sigIdle: 30,
    sigActive: 80,
    hyd: 45,
    maxHp: 1800,
    cost: 750,
    crystalCost: 120,
    buildTimeS: 150,
    radiusM: 70,
    heightM: 265,
    acceptsDeposits: false,
    constructible: true,
    faction: Faction.Hadron,
  },
  [StructureKind.SporeVeil]: {
    kind: StructureKind.SporeVeil,
    name: 'Spore Veil',
    // SPEC — docs/units.md: SIG 20 idle; cost 450; build 90 s. The cloud's
    // symmetric quiet-and-blind effect is in STRUCTURE_AURAS.
    sigIdle: 20,
    sigActive: 20,
    // The bed's own hydrophones sit inside its own cloud — blind by design.
    hyd: 30,
    maxHp: 900,
    cost: 450,
    crystalCost: 120,
    buildTimeS: 90,
    radiusM: 85,
    heightM: 85,
    acceptsDeposits: false,
    constructible: true,
    faction: Faction.Pelagia,
  },
  [StructureKind.Slipway]: {
    kind: StructureKind.Slipway,
    name: 'Slipway',
    /**
     * SPEC — docs/units.md, the Slipway: "30 idle / 70 while the line runs —
     * louder than a Foundry's 55, and the loudest line in the base." A navy
     * building its upper tier is audibly building it: the ambition is heard
     * before the hull is (docs/economy.md §1 applied to tech).
     */
    sigIdle: 30,
    sigActive: 70,
    hyd: 30,
    maxHp: 2500,
    /**
     * Nodules only, and that is a correction rather than a discount.
     *
     * It carried a signature structure's 120 crystal on the reasoning that it
     * was "the same kind of decision: the deep, spent on a building". The
     * decision it actually made was the opposite one. docs/economy.md §8 names
     * the crystal-locked producibles exactly — "the four faction signature
     * structures ... cost 120 crystal each, and the Abyssal Submersible costs
     * 80. That is one crystal-locked producible per navy plus the hull built
     * to live where the crystal is" — and this yard is in neither group: it is
     * shared, and #461 added the price beyond what the doc specifies.
     *
     * The consequence was circular. Crystal sits at 2,400 m, which needs PR-3;
     * the only navy whose harvester has it is the Directorate; and of the
     * three PR-granting sources in the game the Commune's is a hull *this yard
     * builds* while the Consortium has none at all. So two of the four navies
     * needed the rung to reach the crystal that bought the rung, and neither
     * ever built one (#467, #491). Priced in nodules, the yard is what §2 says
     * an upper tier is — expensive — and the crystal stays where §8 puts it,
     * on what the yard lets you *field*.
     */
    cost: 600,
    buildTimeS: 120,
    // TUNABLE — a yard for the roster's heaviest hulls, a little wider than
    // the Foundry's 160.
    radiusM: 170,
    heightM: 56,
    acceptsDeposits: false,
    constructible: true,
    // A line is a line: the Foundry's demand, for the Foundry's reason.
    drawDemand: 4,
  },
  [StructureKind.VentTap]: {
    kind: StructureKind.VentTap,
    name: 'Vent Tap',
    // SPEC — docs/economy.md §2: "55-75 sustained at the tap". A tap is never
    // quiet, and that is the deal: the best masking terrain in the game
    // (PF 0.45) becomes worth holding, and holding it makes you audible.
    sigIdle: 55,
    sigActive: 75,
    // A tap is machinery bolted to a vent, not a listening post.
    hyd: 20,
    // Deliberately fragile. A power source planted in the most contested
    // terrain on the map should be a raid target, not a bunker.
    maxHp: 900,
    cost: 250,
    buildTimeS: 35,
    radiusM: 90,
    heightM: 45,
    acceptsDeposits: false,
    constructible: true,
    drawCapacity: THERMAL_DRAW.CAPACITY_PER_TAP,
    requiresBiome: Biome.ThermalVein,
  },
  [StructureKind.BioReactor]: {
    kind: StructureKind.BioReactor,
    name: 'Bio-Reactor',
    // TUNABLE — a reactor with nothing to render is machinery ticking over,
    // pitched at the Foundry's idle hum. It is the *working* figure that is
    // spec'd, and the gap between the two is the tell: a reactor going quiet
    // is a bed that has been stripped bare.
    sigIdle: 25,
    // SPEC — docs/systems-flora.md §2 and §7: "sustained SIG 50 while
    // running", inside the 45-60 band docs/economy.md §2 has always specified
    // for a harvest, and beside the Refinery in the register of loud
    // permanent things you own.
    sigActive: 50,
    // Plant, not a listening post — the Vent Tap's figure, for the same
    // reason.
    hyd: 20,
    // Deliberately fragile, exactly as the tap is: an income planted in the
    // one biome built for hiding should be a raid target, and it spends its
    // own concealment as it runs.
    maxHp: 900,
    // TUNABLE — the tap's price. The two are the same shape of decision: a
    // claim on a piece of ground that pays while you hold it.
    cost: 250,
    buildTimeS: 35,
    radiusM: 90,
    heightM: 68,
    acceptsDeposits: false,
    constructible: true,
    // No Thermal Draw demand, deliberately. §2 prices a reactor in *cover* —
    // it eats the canopy it stands in — and a second dependency would make
    // the first flora structure a two-decision purchase before the balance
    // harness has ever read the first. TUNABLE, and easy to add later.
    requiresBiome: Biome.KelpForest,
  },
};

/**
 * The signature structure each navy adds to the core four. Together they
 * cover the detection formula's four levers: PF (Barge), HYD (Cantor),
 * PR (Spire), and SIG itself (Veil) — docs/units.md, faction structures.
 */
export const FACTION_STRUCTURE: Partial<Record<Faction, StructureKind>> = {
  [Faction.Bathyarch]: StructureKind.BaffleBarge,
  [Faction.Pelagia]: StructureKind.SporeVeil,
  [Faction.Directorate]: StructureKind.Cantor,
  [Faction.Hadron]: StructureKind.SoundingSpire,
};

/**
 * Whether a number off the wire names a structure at all.
 *
 * Derived from the table rather than written out, for `MAX_STRUCTURE_RADIUS_M`'s
 * reason: an eleventh structure must not be able to add a row on one reader and
 * miss it on the other. `structureStatsFor` is a plain `Record` index and
 * returns `undefined` outside the enum, so every caller that takes its argument
 * from a client has to ask this first — and only one does (`Match.build`).
 * Everything else passes a literal or a `Structure.kind` the world wrote.
 */
export function isStructureKind(kind: number): kind is StructureKind {
  return Object.prototype.hasOwnProperty.call(STRUCTURE_STATS, kind);
}

export function structureStatsFor(kind: StructureKind): StructureStats {
  return STRUCTURE_STATS[kind];
}

/**
 * What a commissioned structure emits, for the navy that owns it —
 * docs/economy.md §4 and §6.
 *
 * The roster is faction-blind and stays that way; this is the one place a
 * doctrine bends it, and it bends exactly one row. §6 gives the Commune
 * "organic refineries that run at 30–40 instead of 55–75", which is the other
 * half of the sentence their harvest figure opens: the navy whose income is
 * quiet is quiet at both ends of the chain, and a 65-SIG refinery standing
 * over a Commune plateau undid the whole doctrine at the loudest permanent
 * thing they own.
 *
 * Only the refinery. §6 names no other structure, and inventing a general
 * "Commune buildings are quieter" rule here would be a doctrine change
 * wearing a transcription's clothes — the objection the flora economy raised
 * against giving the bio-reactor a second faction rate.
 */
export function structureSigFor(faction: Faction, kind: StructureKind, active: boolean): number {
  if (faction === Faction.Pelagia && kind === StructureKind.Refinery) {
    return COMMUNE_ECONOMY.REFINERY_SIG;
  }
  const stats = STRUCTURE_STATS[kind];
  return active ? stats.sigActive : stats.sigIdle;
}

/**
 * The widest footprint in the table, for broadphase queries that have to
 * catch every structure a hull could be overlapping without knowing which.
 * Derived rather than written so a new structure cannot fall outside it.
 */
export const MAX_STRUCTURE_RADIUS_M = Math.max(
  ...Object.values(STRUCTURE_STATS).map((stats) => stats.radiusM)
);

/**
 * What each structure kind is allowed to produce — the classic tech split:
 * the Bastion can always rebuild an economy; combat hulls need a Foundry; the
 * rung's hulls need the rung. Shared because the server validates against it
 * and the client's command bar renders from it; two copies would eventually
 * disagree.
 *
 * This is the *building* half of the question only. Whether a given navy may
 * build a hull it has a yard for is `unitAvailableTo` in units.ts, and both
 * readers ask both — the Clarion is listed here and is still refused to three
 * of the four navies, and each Slipway row is one navy's for the same reason.
 *
 * The Slipway "produces each navy's second exclusive hull, and nothing the
 * Foundry already builds" (docs/units.md), so the two rows are disjoint on
 * purpose.
 */
export const PRODUCIBLE: Partial<Record<StructureKind, readonly UnitKind[]>> = {
  [StructureKind.Bastion]: [UnitKind.Harvester],
  [StructureKind.Foundry]: [
    UnitKind.LightScout,
    UnitKind.Corvette,
    UnitKind.Cruiser,
    UnitKind.AbyssalSubmersible,
    UnitKind.Chorister,
    UnitKind.Clarion,
    UnitKind.Harvester,
    UnitKind.Tender,
    UnitKind.Spinner,
    UnitKind.Precentor,
    UnitKind.Cantus,
    // The transports (docs/units.md, #501): three openings, and the Antiphon
    // behind the rung.
    UnitKind.Freighter,
    UnitKind.Drifter,
    UnitKind.Verger,
    // The scouts (docs/units.md, #506): all four at the Foundry, because a
    // scout that arrives behind the rung has missed the part of the match it
    // was bought for.
    UnitKind.Beacon,
    UnitKind.Glider,
    UnitKind.Acolyte,
    UnitKind.Herald,
    // The Weaver alone of the ordnance hulls (docs/units.md, #507): a screen is
    // an opening decision, and the other three are things the crystal buys.
    UnitKind.Weaver,
    // The two line hulls (docs/units.md, #509). A line hull is an opening or it
    // is nothing — a navy that reached the rung before it had a line to hold
    // the water has already lost the minutes the rung was bought with.
    UnitKind.Caisson,
    UnitKind.Reed,
    // The mid-tier (docs/units.md, #531). At the Foundry for the line hulls'
    // reason and one of their own: the role is the step *between* the line and
    // the rung, so a hull that arrived behind the rung would be a step up from
    // nothing — and the entries these replace were on the composition from the
    // opening.
    UnitKind.Derrick,
    UnitKind.Responsory,
  ],
  [StructureKind.Slipway]: [
    UnitKind.Bulwark,
    UnitKind.Sower,
    UnitKind.Dredge,
    UnitKind.Reciter,
    UnitKind.Antiphon,
    // The ordnance hulls behind the rung (#507). The Slipway's line is shared
    // with the five refits (docs/systems-progression.md §1), which is a cost
    // these three doctrines pay knowingly.
    UnitKind.Broadside,
    UnitKind.Thurible,
    UnitKind.Lance,
    // The siege hulls (#508). All four behind the rung, sharing its line with
    // the five refits: a navy building its siege hull is a navy not refitting
    // its fleet (docs/systems-progression.md §1), and that tension is the point.
    UnitKind.Furnace,
    UnitKind.Blight,
    UnitKind.Lure,
    UnitKind.Tocsin,
    // The Commune's heavy, which is not a heavy (#509): the swarm's anchor,
    // behind the rung because a mobile Spore Veil is what the crystal buys.
    UnitKind.Bower,
    // The carriers (docs/units.md, "The carriers"; #838). All four behind the
    // rung, and at the Slipway for a reason the Foundry settles: three navies'
    // Foundry pages already hold twelve, which is the card (docs/ui-ux.md §9).
    // The argument agrees with the arithmetic — a hull that fights by building
    // hulls is what a second yard is for. The craft are in no row at all: a
    // deck builds them, and `launchedFrom` is what says so.
    UnitKind.Gantry,
    UnitKind.Rootstock,
    UnitKind.Succentor,
    UnitKind.Offertory,
  ],
};

/**
 * Every structure with a production line, in the order the command card pages
 * them (docs/ui-ux.md §9, "The production card is a page per yard").
 *
 * The order is **`StructureKind`'s**, not this file's: integer-like object keys
 * enumerate in ascending numeric order whatever order they were written in. The
 * Bastion leads because `StructureKind.Bastion` is 0, and that is what places
 * the Harvester — built on the Bastion's line as well as the Foundry's — on the
 * page of the line that never has to be built, taking the Foundry's thirteen
 * down to twelve. So reordering the entries above changes nothing and
 * renumbering the enum would move the Harvester; `units.test.ts` pins both the
 * lead and the placement rather than leaving that to a reader.
 */
export const PRODUCTION_LINES: readonly StructureKind[] = Object.keys(PRODUCIBLE).map(
  Number
) as StructureKind[];

/**
 * The yards: the production lines a commander has to build, and so the ones
 * the command card gives a tab of their own. Derived from `PRODUCTION_LINES`
 * so a third yard could not be added to one reader and not the other.
 *
 * The Bastion is a depot rather than a yard, and needs no tab for its page to
 * be reachable: it always stands, so selecting it always opens that page —
 * which is the route §9 gives every page.
 */
export const YARDS: readonly StructureKind[] = PRODUCTION_LINES.filter(
  (kind) => kind !== StructureKind.Bastion
);

/**
 * The line whose page a hull's production button sits on: the first in
 * `PRODUCTION_LINES` that builds it.
 *
 * Only the Harvester is built on two lines, and the rule is written for it
 * (docs/ui-ux.md §9). It is on the Bastion's line as well as the Foundry's,
 * and because the Bastion always stands it "belongs to the page of the yard
 * that never has to be built" — which is what takes the Foundry's thirteen
 * down to twelve and gives the Derrick and the Reed their cells back (#820).
 *
 * Where a hull is *produced* is a different question and is unchanged: the
 * server still accepts a Harvester ordered at a Foundry, and the bar still
 * routes one there when no yard is selected.
 */
export function productionPageFor(kind: UnitKind): StructureKind | undefined {
  return PRODUCTION_LINES.find((line) => PRODUCIBLE[line]?.includes(kind));
}

/**
 * One page's roster: the line's own hulls, less whatever belongs to another
 * navy and less whatever pages to an earlier line.
 *
 * The command card calls this, and so does the test that pins §9's per-faction
 * figures — one filter, so the table cannot certify something the card does not
 * draw. The navy filter is not decoration: the Clarion is the Order's and the
 * server refuses it to anyone else, so offering it would be the bar lying about
 * the rules.
 */
export function productionPage(line: StructureKind, faction: Faction): readonly UnitKind[] {
  return (PRODUCIBLE[line] ?? []).filter(
    (kind) => productionPageFor(kind) === line && unitAvailableTo(kind, faction)
  );
}
