/**
 * Shared domain types for Echoes of the Abyss.
 *
 * These describe the wire contract between the authoritative simulation
 * (packages/backend) and the renderer (packages/frontend).
 */

import type { FaunaSpecies } from './fauna.js';

/** The four powers. See docs/factions.md. */
export enum Faction {
  Bathyarch = 0,
  Pelagia = 1,
  Directorate = 2,
  Hadron = 3,
}

/**
 * Detection is graded, not binary. See docs/systems-echo.md §4.
 *
 * Tiers run 0-4, ending at Track: it reveals everything the Echo Layer
 * models, so there is nothing above it. The glossary agrees since the
 * tier-count resolution (issue #34); an earlier draft listed a fifth tier.
 */
export enum ResolutionTier {
  /** Not detected. Nothing is shown. */
  Silent = 0,
  /** "Something is out there." Directionless smudge on the minimap. */
  Contact = 1,
  /** Direction and rough distance, blurred to +/-15% of true position. */
  Bearing = 2,
  /** Unit type and count estimate. */
  Classification = 3,
  /** Full resolution: exact unit, health, facing. */
  Track = 4,
}

/** Terrain biomes, which set the PropagationFactor. See docs/environments.md. */
export enum Biome {
  OpenWater = 0,
  ThermalVein = 1,
  KelpForest = 2,
  AbyssalTrench = 3,
  ResonanceField = 4,
  CoralRuins = 5,
}

/** Vertical bands. Value increases with depth, so does cost. docs/systems-depth.md §1. */
export enum DepthBand {
  Shelf = 0,
  MidWater = 1,
  Abyssal = 2,
}

/**
 * Which side of the thermocline a depth sits on — docs/systems-echo.md §3.
 *
 * Contiguous 0/1/2 on purpose: it indexes the pair-factor table, and a gap or
 * a reorder there silently reads the wrong multiplier.
 */
export enum ThermoclineZone {
  Above = 0,
  Duct = 1,
  Below = 2,
}

/**
 * Extractable resources. docs/economy.md §2 lists four; two are modelled.
 *
 * The pair here is deliberate: Nodule is the bulk resource that funds the
 * ordinary game, and Resonance Crystal is "the reason anybody goes deep at
 * all" (§2) — the tech gate, and almost entirely Abyssal (§7). Thermal Draw
 * is a rate rather than a stockpile and Biomass needs the Drift, so both wait
 * for their own systems.
 */
export enum ResourceKind {
  Nodule = 0,
  ResonanceCrystal = 1,
}

/** Prototype unit roster. Stats live in units.ts. See docs/units.md. */
export enum UnitKind {
  LightScout = 0,
  Corvette = 1,
  Cruiser = 2,
  AbyssalSubmersible = 3,
  Harvester = 4,
  /**
   * The cohort hull — the roster's one Biomass-priced entry (issue #352).
   * Appended rather than slotted beside the Submersible because the value
   * crosses the wire and sits in replays; renumbering would relabel every
   * recorded hull.
   */
  Chorister = 5,
  /**
   * The Order's own hull — the roster's first faction-locked one (issue #401).
   * Appended for the Chorister's reason: the value crosses the wire and sits
   * in replays, so renumbering would relabel every recorded hull.
   */
  Clarion = 6,
  /**
   * The rung's roster — two hulls a navy, one at the Foundry and one behind
   * the Slipway (docs/units.md, "The rung, and two hulls a navy"; #461).
   * Appended in the doc's own transcription order, for the Chorister's
   * reason: the value crosses the wire and sits in replays.
   */
  /** Consortium, Foundry: the repair hull. */
  Tender = 7,
  /** Consortium, Slipway: the heavy. */
  Bulwark = 8,
  /** Commune, Foundry: the mine-layer. */
  Spinner = 9,
  /** Commune, Slipway: the terraformer — rented depth on a hull. */
  Sower = 10,
  /** Directorate, Foundry: the ears on the move. */
  Precentor = 11,
  /** Directorate, Slipway: the PR-4 hull for the floor of the map. */
  Dredge = 12,
  /** Knights, Foundry: the Spire's grant on a hull. */
  Cantus = 13,
  /** Knights, Slipway: the long lance. */
  Reciter = 14,
  /**
   * The transports — one a navy, and a hold (docs/units.md, "The transports";
   * wave 1 of docs/roster-plan.md, #501). Appended, for the same reason.
   */
  /** Consortium, Foundry: the armoured hold, six berths. */
  Freighter = 15,
  /** Commune, Foundry: the quiet way in, two berths. */
  Drifter = 16,
  /** Directorate, Foundry: the cohort's way down, four berths at PR-3. */
  Verger = 17,
  /** Knights, Slipway: three berths, and what it lands, lands with +1 PR. */
  Antiphon = 18,
  /**
   * The scouts — one a navy, and the two states a scout needs (docs/units.md,
   * "The scouts"; wave 2 of docs/roster-plan.md, #506). Appended, for the same
   * reason: the value crosses the wire and sits in replays.
   */
  /** Consortium, Foundry: the picket that pings on a cadence. */
  Beacon = 19,
  /** Commune, Foundry: the hull that cuts its drive and coasts. */
  Glider = 20,
  /** Directorate, Foundry: the ears that sit still. */
  Acolyte = 21,
  /** Knights, Foundry: the cone hull that scouts by leaving. */
  Herald = 22,
  /**
   * The ordnance hulls — one a navy, each on its doctrine's corner of the
   * weapon triangle (docs/units.md, "The ordnance hulls"; wave 3 of
   * docs/roster-plan.md, #507). Appended, for the same reason.
   */
  /** Consortium, Slipway: four tubes and a magazine of four. */
  Broadside = 23,
  /** Commune, Foundry: three decoys, laid on the move. */
  Weaver = 24,
  /** Directorate, Slipway: the hull that bombs upward. */
  Thurible = 25,
  /** Knights, Slipway: one torpedo, and only at what it faces. */
  Lance = 26,
  /**
   * The siege hulls — one a navy, and four answers to a wall (docs/units.md,
   * "The siege hulls"; wave 4 of docs/roster-plan.md, #508). Appended, for the
   * same reason: the value crosses the wire and sits in replays.
   */
  /** Consortium, Slipway: thermal cutters turned on plate. */
  Furnace = 27,
  /** Commune, Slipway: a spore, and silence. */
  Blight = 28,
  /** Directorate, Slipway: a song, and the Drift. */
  Lure = 29,
  /** Knights, Slipway: a bell, and 1,400 m of reach. */
  Tocsin = 30,
  /**
   * The line hulls and the anchor — the two navies that were still fighting
   * with a hull nobody owns, and the Commune's heavy, which is not a heavy
   * (docs/units.md, "The line hulls, and the anchor"; wave 5 of
   * docs/roster-plan.md, #509). Appended, for the same reason.
   */
  /** Consortium, Foundry: always over the Klaxon's line. */
  Caisson = 31,
  /** Commune, Foundry: quieter under way, and thinner everywhere. */
  Reed = 32,
  /** Commune, Slipway: a Spore Veil with a drive. */
  Bower = 33,
  /** Consortium, Foundry: the gun that acquires by loudness. */
  Derrick = 34,
  /** Knights, Foundry: the gun paid by how loud its target is. */
  Responsory = 35,
  /**
   * The carriers and their craft — the eighth wave (docs/units.md, "The
   * carriers"; docs/roster-plan.md wave 8, #838). Appended in the doc's own
   * order, carriers first, for the Chorister's reason: the value crosses the
   * wire and sits in replays, so renumbering would relabel every recorded
   * hull.
   *
   * A carrier carries no gun; what it carries is a flight
   * (docs/systems-combat.md §15). A craft is nobody's to build — it has no
   * price, no yard and no cell on the command card — and carries
   * `launchedFrom` instead, which is what every reader that walks the roster
   * asks to tell the two apart.
   */
  /** Consortium, Slipway: the loud deck. */
  Gantry = 36,
  /** Commune, Slipway: the flight nothing hears arrive. */
  Rootstock = 37,
  /** Directorate, Slipway: the deck rated for the Hadal band. */
  Succentor = 38,
  /** Knights, Slipway: two craft, launched into the cone. */
  Offertory = 39,
  /** The Gantry's craft: over the Klaxon's line, and meant to be. */
  Spark = 40,
  /** The Rootstock's craft: SIG 4, and the quietest thing in the water. */
  Runner = 41,
  /** The Succentor's craft: PR-4, and the slowest gun in the game. */
  Treble = 42,
  /** The Offertory's craft: the hardest craft, on the energy class. */
  Versicle = 43,
}

/** Prototype structure roster. Stats live in structures.ts. See docs/units.md. */
export enum StructureKind {
  /**
   * The command bastion — HQ. Commissions new structures, accepts harvester
   * deposits, and is the match's stake: lose it and you are eliminated.
   */
  Bastion = 0,
  /** Deposit point for harvesters. Loudest permanent thing you own. */
  Refinery = 1,
  /** Unit production. Loud while the line is running. */
  Foundry = 2,
  /** Static defence. Quiet listener until it fires. */
  SentinelTurret = 3,
  /** Consortium only: noise-masking support — a PF bubble for loud armies. */
  BaffleBarge = 4,
  /** Directorate only: listening dome — raises allied HYD under it. */
  Cantor = 5,
  /** Hadron only: resonance node — projects depth access (PR+1) around it. */
  SoundingSpire = 6,
  /** Pelagia only: living spore cloud — quiets and deafens everything inside. */
  SporeVeil = 7,
  /**
   * Vent tap — Thermal Draw capacity, buildable only on Thermal Vein terrain.
   *
   * The structure that gives the game's best masking terrain (PF 0.45) a
   * reason to be contested. It is loud precisely where the ground is quiet:
   * a tap turns your best hiding place into a beacon, which is the tension
   * the whole resource exists to create (docs/economy.md §2).
   */
  VentTap = 8,
  /**
   * The Slipway — the second yard, and the rung (docs/units.md; #461). Every
   * navy's, priced in Nodules alone (#491), and the only place its Slipway hull
   * is built. Louder than a Foundry while its line runs and grants the
   * Foundry's eight berths: a navy that wants forty berths has to want the rung.
   */
  Slipway = 9,
  /**
   * The bio-reactor — Biomass, and the only structure that consumes the map
   * to make it (docs/systems-flora.md §2).
   *
   * Buildable only on Kelp Forest ground, where it renders the standing crop
   * around itself into hulls. It is the Vent Tap's argument turned inside
   * out: a tap makes the quietest ground audible, and a reactor *removes the
   * quiet* — the canopy it eats is the map's cover, so a mature reactor
   * stands in a hole of its own making, loudly, with nothing left to hide
   * behind. The crop is the cover, and this is the thing that spends it.
   */
  BioReactor = 10,
}

/**
 * The refits — fleet-wide upgrades, bought once each, on the Slipway's line
 * (docs/systems-progression.md §2).
 *
 * §2's five, in its table's order, and no sixth: "five refits is the list. A
 * sixth is a design change to this document, not a constant." The values cross
 * the wire and sit in replays, so a new one would be appended rather than
 * slotted in, for the reason `UnitKind` gives.
 */
export enum RefitKind {
  /**
   * **+1 PR, fleet-wide** — the depth gate, bought. The Consortium's whole
   * doctrine line ("Buys access") and the only route to the Abyssal band a
   * navy can purchase rather than position (#517).
   */
  Pressure = 0,
  /** **+15% max hull**, and more mass pushes more water: +3 SIG at cruise. */
  Plate = 1,
  /** **+10% speed**, descent and ascent included, at +4 SIG idle and cruise. */
  Drive = 2,
  /** **Torpedo magazines 2 → 3**, and nothing on the hull: the torpedo is loud already. */
  Magazine = 3,
  /** **Holds +20%** at every throttle, and the hum is what it costs. */
  Hold = 4,
}

/**
 * Ordnance — things a weapon puts in the water rather than damage it applies.
 * docs/systems-combat.md §2, the weapon triangle.
 *
 * Deliberately *not* UnitKind. Ordnance carries Position, Acoustic, Owner and
 * Health like a hull, so the Echo Layer resolves it with no special case — a
 * running torpedo is a contact because nothing marks it out as anything else,
 * and the defender hears it coming (§1, rule 2). What separates it from a hull
 * is that nobody steers it: it has no MoveOrder, and its seeker is its own.
 */
export enum OrdnanceKind {
  /** §5 — physical, homing, scarce. Emits SIG 60 its whole run. */
  Torpedo = 0,
  /** §6 — silent, patient, positional. A listener that waits for you to be loud. */
  Mine = 1,
  /** §5 — a decoy that saves the hull by being louder than it. */
  Noisemaker = 2,
  /** §8 — the weapon that crosses depth bands. */
  DepthCharge = 3,
}

/**
 * Harvester throttle — the economy's central decision surface: how loud am I
 * willing to be paid. docs/economy.md §3.
 */
export enum HarvestThrottle {
  Idle = 0,
  Trickle = 1,
  Standard = 2,
  Overburden = 3,
}

/**
 * One resolved enemy contact, as delivered to a single player.
 *
 * The server sends only what the listener earned at their tier: low tiers
 * deliberately omit fields rather than sending them for the client to hide.
 * A client that never receives the data cannot maphack it.
 */
export interface Contact {
  /** Stable per-match id for this contact, so the client can track/decay it. */
  id: number;
  tier: ResolutionTier;
  /** World position in metres. Blurred at Tier 2, exact at Tier 3+. */
  x: number;
  y: number;
  /**
   * Depth in whole metres, floored (#1294), and only present at Tier 3+. A
   * phantom's is drawn in whole metres, so a fraction would sort the truth
   * from it. The floor keeps every band edge, the Lid and the Directorate's
   * shallows on their side; the thermocline's lower edge it does not, since
   * `thermoclineZone` counts below it from past 1,300 m, so a hull at
   * 1,300.4 m reports the duct's 1,300.
   */
  depth?: number;
  /** Only known at Tier 3+ (classification). Exactly one of kind/structure. */
  kind?: UnitKind;
  structure?: StructureKind;
  faction?: Faction;
  /**
   * Fauna species, at Tier 3+ only.
   *
   * docs/bestiary.md §3: "At Tier 1 and Tier 2 there is no marker, colour, or
   * sound that distinguishes fauna from an army. Classification at Tier 3 is
   * the moment you find out, and it is a genuine relief or a genuine problem."
   *
   * So this field appears at exactly the tier that names a *unit*, and never
   * before. A creature and a cruiser are the same smudge until then, which is
   * the whole reason fauna are worth having.
   */
  fauna?: FaunaSpecies;
  /**
   * Set while a creature is after something it heard, at Tier 3+ only and beside
   * `fauna` (docs/bestiary.md §3, "The turn", #2235). Absent rather than false.
   *
   * It says that the creature has turned and never on whom: whoever holds the
   * contact is told, whether or not it is theirs that was heard. Never set on a
   * Hollow, whose coil is not to be heard, nor on a Sounder, which has a call
   * of its own (`sounderCall`).
   */
  roused?: true;
  /**
   * Ordnance kind, at Tier 3+ only — the same wall `kind` and `fauna` sit
   * behind, for the same reason.
   *
   * docs/systems-combat.md §1 requires that a torpedo be audible its whole
   * run, not that it be *identifiable*: at Tier 1 a closing contact could be a
   * torpedo or a scout, and the seconds spent deciding which are the mechanic.
   * Classification is the moment you find out, and by then it is close.
   */
  ordnance?: OrdnanceKind;
  /**
   * The name this sound goes by, at Tier 3+ only and beside none of the four
   * above (docs/ui-ux.md §10.5, docs/systems-echo.md §4).
   *
   * An authored sound is no hull, structure or creature, so classifying one
   * names nothing. There are two exceptions, both for sounds of the player's
   * own navy (`missions.test.ts` holds each). One is the voice of a place the
   * mission sends the player to, such as Baffle's yard by its failing plant:
   * the orders name that place from the first tick (#2567). The other is a
   * sound the mission calls by a name of its own, such as an item of Item
   * Nine's agenda, which no marker shows and which is named only as it is
   * heard (#2585). It carries no `hp`, because it is nobody to shoot.
   */
  place?: string;
  /**
   * Set while none of the observer's guns will volunteer fire on this hull or structure, at Tier 3+
   * only: its mission spares the party, and nobody has fired on it (docs/systems-combat.md §4).
   * Absent rather than false.
   *
   * It is the observer's own standing order and not a reading of the other side, which is why it
   * may be told where a cold gun of somebody else's may not (`OwnUnit.weaponsCold`). Without it an
   * attack-move came to rest beside a hull and did nothing, unsaid, and the click that would open
   * fire read as a move (docs/ui-ux.md §7, #2596).
   */
  gunsHold?: true;
  /** Only known at Tier 4 (track). */
  hp?: number;
  maxHp?: number;
  heading?: number;
  /**
   * A hull's rank, 1 to 3, at Tier 4 only and absent at rank 0
   * (docs/systems-progression.md §3). A phantom claims none, so a ranked
   * return is plainly a hull, as a hurt one is (docs/systems-echo.md §3):
   * both were earned under fire the map already heard. Absent rather than 0
   * so a rank-0 return carries exactly the fields a phantom does.
   */
  rank?: number;
  /** Server tick this contact was resolved on, for ghost-marker decay. */
  tick: number;
}

/**
 * Kinds of acoustic residue — docs/systems-echo.md §7.
 *
 * Deliberately coarse. A mark reports that this water was recently violent,
 * or that someone has been working here; it never reports whose, or what was
 * lost. The scouting economy is built on the player doing that inference,
 * and a mark that named its owner would do the interesting half for them.
 */
export enum EchoMarkKind {
  /** A fight happened here. ~90 s. */
  Battle = 0,
  /** Something was destroyed here. ~3 minutes. */
  DestroyedStructure = 1,
  /** Someone is working here. Intensity tracks throughput. */
  IndustrialHum = 2,
  /**
   * A torpedo ran through here — docs/systems-combat.md §12.
   *
   * The faintest and shortest-lived residue in the game, and the most
   * *directional* information any of it carries: a line of wake marks says
   * which way ordnance flew, and therefore roughly where it was launched from
   * and what it was aimed at. A scout that arrives late reads the geometry of
   * a fight it did not see.
   */
  TorpedoWake = 3,
}

/**
 * One piece of residue, as the player who read it receives it.
 *
 * Resolved server-side against the listener's HYD, so a client only ever
 * holds marks its own units could actually hear — the same rule as contacts,
 * for the same reason.
 */
export interface EchoMarkInfo {
  /** Stable per-match id, so a client can watch one mark decay. */
  id: number;
  x: number;
  y: number;
  kind: EchoMarkKind;
  /** 0-1. For the hum this is the thing worth reading: it tracks throughput. */
  intensity: number;
}

/**
 * Environmental hazards — docs/hazards.md.
 *
 * Eight are specified; two are implemented. The rest are listed in the doc
 * with a status marker so the next contributor knows what exists.
 */
export type HazardKind =
  | 'geothermal-eruption'
  | 'toxic-brine'
  | 'kelp-entanglement'
  | 'cold-shock'
  | 'pressure-zone'
  | 'resonance-storm';

/**
 * Where a hazard is in its cycle.
 *
 * The **warning** phase is not decoration and not optional. `CLAUDE.md` fixes
 * the target emotion as "dread, not confusion", and an unannounced instant
 * kill is confusion: the player learns that the map is arbitrary rather than
 * that the map is dangerous. Every hazard therefore telegraphs before it acts,
 * and the telegraph is long enough to leave.
 */
export enum HazardPhase {
  /** Quiet. Visible as a site, doing nothing. */
  Dormant = 0,
  /** Telegraphing. Nothing is damaged yet. */
  Warning = 1,
  /** Acting. */
  Active = 2,
  /** Subsiding — effects taper rather than stop dead. */
  Decay = 3,
}

/**
 * A hazard, as every client sees it.
 *
 * Deliberately **public**, unlike almost everything else in this game.
 * docs/maps.md's core principles require hazard telegraphing — "players must
 * see danger before entering" — and a telegraph only one player can read is
 * not a telegraph. Hazards are terrain that moves, and terrain is public.
 * The one addition is a Hadron slot's own early warning on a vent it is
 * listening to (docs/hazards.md §1), which only that slot is sent.
 */
export interface HazardState {
  id: number;
  kind: HazardKind;
  x: number;
  y: number;
  radiusM: number;
  phase: HazardPhase;
  /**
   * 0-1 through the current phase, so the client can animate a countdown.
   * Zero on a dormant vent, whose clock a Consortium hull can move
   * (docs/hazards.md §1, #1303).
   */
  progress: number;
  /**
   * Seconds left in the current phase — the number the HUD can show. Zero on
   * a dormant vent, for the same reason.
   */
  remainingS: number;
  /**
   * Which way a current flows, in radians, for `cold-shock` hazards.
   *
   * Public, like everything else on a hazard: docs/hazards.md §8 makes the
   * direction a learnable property of the map rather than something a player
   * discovers by losing their line to it. Absent for every other kind.
   */
  flowRad?: number;
}

/**
 * Thermal Draw — a rate, never a stockpile. docs/economy.md §2.
 *
 * "Consumed continuously rather than stockpiled." That is the whole point and
 * it is why this is a report rather than a balance: a stockpile lets a player
 * save up and spend at a moment of their choosing, while a rate means capacity
 * is a standing commitment tied to a place on the map — a vent tap you have to
 * hold, that is loud the entire time it is producing.
 *
 * Surplus is simply lost. Anything that banked it would turn this back into a
 * stockpile with extra steps.
 */
export interface DrawReport {
  /** Units of draw your taps are producing. */
  capacity: number;
  /** Units your structures are asking for. */
  demand: number;
  /**
   * 0-1: how much of demand capacity covers.
   *
   * Below 1 everything that needs power runs slower. Recoverable by building a
   * tap or losing a consumer — a deficit is a setback, never a spiral.
   */
  satisfaction: number;
}

/**
 * Where a room is in its life — docs/tech-stack.md.
 *
 * The room used to have no phases at all: it began simulating the moment it
 * was created and handed out identity by arrival order. That meant the first
 * player got a head start proportional to how long their friend took to load,
 * and nobody chose their navy — in a game whose four factions are its entire
 * asymmetry axis.
 */
export enum MatchPhase {
  /** Choosing factions and readying up. The simulation is not running. */
  Lobby = 0,
  /** Simulating. */
  Playing = 1,
  /** Resolved. A result stands, and a rematch can be called. */
  Ended = 2,
}

/**
 * How well an AI opponent is being commanded.
 *
 * **Decision quality, and nothing else.** A harder commander reacts sooner,
 * masses before it commits, and manages its own loudness; it never hears
 * anything a weaker one did not. Lives in shared rather than beside the AI
 * because it is a lobby-level fact — the other commander is entitled to know
 * what they agreed to play against.
 */
export enum AiDifficulty {
  /** Slow to react, fights with what it has, ignores its own exposure. */
  Recruit = 0,
  /** Reacts on the tick, masses before committing, manages loudness. */
  Veteran = 1,
}

/** Lobby-level facts a client needs, all of them public by nature. */
export interface LobbyPlayerView {
  sessionId: string;
  name: string;
  slot: number;
  faction: Faction;
  ready: boolean;
  connected: boolean;
  /** True for a seat driven by the skirmish AI rather than by a person. */
  isAi: boolean;
  /** Meaningful only when `isAi`. */
  difficulty: AiDifficulty;
}

/**
 * What a room tells the world about itself, before anyone is in it.
 *
 * The water and the seat count, and nothing else — not who is in there, not
 * which navies they hold, not their names. The ready room negotiates factions
 * among the people already in it; a public listing that named them would let a
 * fourth player counter-pick a match before joining, and one that named
 * commanders would let anyone choose who to avoid or who to hunt. This is a
 * game about hidden information, and a lobby list is the easiest place to give
 * it away by accident (docs/tech-stack.md, "Finding a match").
 *
 * Lives in shared because the room writes it and the browser reads it, and a
 * listing whose two halves disagreed would be a browser sending players at
 * rooms that are not there.
 */
export interface MatchListingMetadata {
  mapId: string;
  mapName: string;
  seats: number;
  /**
   * Seats taken, counting AI. Colyseus's own client count reports only
   * sockets, so a room holding one commander and two AI seats would advertise
   * three free chairs and refuse two of them on arrival.
   */
  filled: number;
}

/** One row of the match browser: a listing, plus the id needed to join it. */
export interface MatchListing extends MatchListingMetadata {
  roomId: string;
}

/** A unit the player owns. Always full detail — it is theirs. */
export interface OwnUnit {
  id: number;
  kind: UnitKind;
  x: number;
  y: number;
  depth: number;
  hp: number;
  maxHp: number;
  heading: number;
  /** Live acoustic signature, 0-100. Drives the HUD meter. */
  sig: number;
  silentRunning: boolean;
  /**
   * The drive is cut — the posture below Silent Running
   * (docs/systems-echo.md §6). Its own field rather than a third value on
   * `silentRunning`, for the reason the wire keeps them as two messages: they
   * are two orders, and a HUD showing one toggle with three positions would be
   * inventing a state machine the server does not have.
   */
  engineOff: boolean;
  /**
   * Depth the unit has been ordered to, when a depth change is in progress.
   * Absent once it arrives. The player's own order coming back to them, so
   * the HUD can draw where a hull is headed as well as where it is.
   */
  depthOrder?: number;
  /**
   * True while the hull is following the floor — engaged by a move onto the
   * ground (docs/systems-depth.md §2, #1132). The player's own mode coming
   * back to them: the ribbon marker reports where the hull is, this explains
   * why that keeps changing.
   */
  followFloor?: boolean;
  /**
   * Seconds of sour exposure accrued in the Lid, present while any is
   * (docs/systems-depth.md §2). Up to LID.GRACE_S the card counts the grace
   * down; at the cap the hull is bleeding. Own information only — it says
   * nothing about anyone else's water.
   */
  sourS?: number;
  /**
   * The hull's own Pressure Rating: its band or the navy's baseline, then
   * whatever the navy bought (docs/systems-progression.md §2) or a mission
   * seated it with. The server's number, because the client cannot rebuild
   * it: `effectivePressureRating` knows the roster and not the refit, so a
   * refitted hull read one band low until #1245. Own hulls only.
   */
  pressureRating: number;
  /**
   * Pressure Rating currently granted by an aura, on top of the hull's own
   * (docs/systems-depth.md §3, the Sounding Spire). Sent so the HUD can show
   * a rented rating as rented — it vanishes the moment the unit leaves.
   */
  pressureBonus: number;
  /**
   * Hull permanently lost to depth, in HP — crush attrition below the hull's
   * Pressure Rating, and, for the Directorate, shallow water above the Shelf
   * line (docs/systems-depth.md §2, §3). Distinct from ordinary damage because
   * no repair may ever refill it (docs/ui-ux.md §8), so the health bar has to
   * draw it differently.
   */
  unhealableDamage: number;
  /**
   * The hull's rank, 1 to 3, absent at rank 0 (docs/systems-progression.md
   * §3). Own-force information: the owner draws it as chevrons beside the
   * health bar, and its hull is already in `maxHp`.
   */
  rank?: number;
  /**
   * The hull's name in its mission — *The First*, *Tender Three* — which the
   * selection card prints before the class (docs/ui-ux.md §9, "The card names
   * a mission's hull"). Absent in a skirmish and on every hull its mission does
   * not name.
   *
   * Own-force only, like everything on this type: a mission names only its
   * player party's hulls, so nothing here can tell the owner which of another
   * party's hulls is which. It exists because a gloss that says *keep the First
   * afloat* points at nothing when four Corvettes all read `CORVETTE` (#1886).
   */
  callsign?: string;
  /**
   * Orders waiting behind the current one, oldest first.
   *
   * Each carries the position it was issued at rather than a live one. For a
   * queued attack that matters: the player is entitled to where they saw the
   * contact when they gave the order, not to where it is now.
   */
  queuedOrders?: QueuedOrderView[];
  /**
   * Present while the hull holds a mission's sounding, and gone on the snapshot the hold
   * breaks or is finished on (docs/mission-aptitude.md §4). Seconds held, seconds asked
   * for, and the SIG it is held at.
   *
   * Sent because `sig` cannot say it: other work stands at 80 and at 45 too, and nothing
   * else tells the player that turning now would cost them the whole of it (#2465). Of two
   * a hull is holding at once it is the one nearer its end. `doing` is the mission's own word
   * for the work, where that is not a tone: *sowing* (#2600).
   */
  sounding?: { heldS: number; ofS: number; sig: number; doing?: string };
  /** Holding position (docs/ui-ux.md §9): fires at what comes, chases nothing. */
  holding?: boolean;
  /**
   * The attack-move the hull is on, when it is on one — where it is bound,
   * fighting whatever it meets on the way. Present while the posture stands,
   * including while the hull has stopped to fight.
   */
  engaging?: { x: number; y: number };
  /** Harvesters only: cargo aboard, what it is, and the throttle setting. */
  cargo?: number;
  cargoKind?: ResourceKind;
  throttle?: HarvestThrottle;
  /**
   * Harvesters only: present while the hull has run out of work, and why
   * (docs/ui-ux.md §5). The `HarvesterIdle` event marks the moment it
   * happened; this is the state that lets the scope keep a marker on the
   * hull until it works again. Absent for a harvester the player throttled
   * to Idle — a chosen quiet is not a stall.
   */
  idle?: HarvestIdleReason;
  /**
   * Harvesters only: true while the hull has a field to work — bound for it,
   * cutting it, or hauling the cut home. Absent while it has none: a yard
   * launches a harvester with the rally move and no field, and a move order
   * parks one. The skirmish orders panel reads it to tell a harvester that is
   * earning from one waiting for a field (#1589).
   */
  harvesting?: boolean;
  /**
   * Torpedoes aboard, for hulls that carry them.
   *
   * Sent because scarcity is the class identity (docs/systems-combat.md §5):
   * the gun never runs dry and the torpedo always might, and a player who
   * cannot see the count cannot make the decision that fact exists to force.
   */
  torpedoes?: number;
  /** Seconds until the next torpedo is aboard, while rearming at a depot. */
  rearmRemainingS?: number;
  /**
   * Seconds until the decoy suite can fire again, a decoy or a depth charge.
   * Absent when it is ready.
   *
   * Sent for the same reason the magazine is: a countermeasure the player
   * cannot see the state of is one they will reach for at the moment it is
   * not there (docs/systems-combat.md §5).
   */
  decoyCooldownS?: number;
  /**
   * Present on a hull whose class has a gun and which its mission seated
   * weapons-cold: no gun, no tubes and no countermeasure suite, so the server
   * drops its decoy, its mine and its depth charge. Absent on every armed hull, and on a class
   * with no gun, whose kind already says so.
   *
   * Sent because `kind` cannot say it, and docs/ui-ux.md §7 wants DECOY, MINE
   * and CHARGE greyed with a reason before the press rather than dropped after
   * it (#2218, #2283). Own hulls only: which of another party's hulls is unarmed is
   * nothing a listener has resolved.
   */
  weaponsCold?: true;
  /**
   * Decoys left in a laying hull's magazine, and the seconds until the next lay
   * (docs/systems-combat.md §5, "A screen, laid"). Absent on every hull without
   * a rack, which is every hull but the Weaver.
   *
   * Separate from `decoyCooldownS`, which is the countermeasure suite, and only
   * a hull with a gun carries one. A Weaver has no gun, so only its rack is
   * sent.
   */
  decoys?: number;
  decoyLayCooldownS?: number;
  /**
   * Mines aboard, for a hull that carries a grown magazine — the Spinner
   * (docs/units.md). Absent for the roster's one-mine hulls, whose count is
   * the decoy's story rather than the torpedo's: they either have it or they
   * have just used it.
   *
   * Sent for the same reason `torpedoes` is. A magazine that regrows only at
   * a nursery (`HULL_EFFECTS.SPINNER`) is a supply line, and a player who
   * cannot see how much of it is left cannot decide whether the next mine
   * goes in the wall or is worth walking home for.
   */
  mines?: number;
  /**
   * Seconds until the hull has finished laying its last mine and can lay the
   * next, from a gun's rack or a grown magazine. Absent when it is not laying.
   *
   * Sent because the server lays nothing for it until then, and docs/ui-ux.md
   * §7 wants MINE greyed with that reason before the press (#2494). Own hulls
   * only: of an enemy's laying a listener gets what it hears and no clock.
   */
  layingS?: number;
  /**
   * A transport's hold: the berths it can carry and the berths aboard
   * (docs/units.md, "The transports"; docs/systems-echo.md §3, "A hull in a
   * hold"). Absent on every hull without one.
   *
   * Sent to the owner and to nobody else. The load is a fact the owner has
   * to plan around — a hold with two berths left takes a scout and not a
   * Corvette — and the rule that what is aboard is heard only as SIG is a
   * rule about *other* listeners; the contact a carrier makes on an enemy's
   * scope carries none of this.
   */
  hold?: { berths: number; used: number };
  /**
   * The id of the carrier this hull is aboard. Present only while carried.
   *
   * A carried hull is still the owner's, and the owner is told where it is
   * — the carrier's position, which is where the `x`, `y` and `depth` above
   * are read from — but it is not in the water: no order but the carrier's
   * disembark reaches it, and the client draws it as cargo, not as a hull.
   */
  aboard?: number;
  /** The id of the carrier this hull has been ordered to board, while it closes on it. */
  embarking?: number;
  /**
   * The id of the carrier whose deck launched this craft (docs/systems-combat.md
   * §15). Present on every craft and on nothing else.
   *
   * Sent because a craft takes no order and its carrier does, so a click on the
   * one picks the other (docs/ui-ux.md §9, #2495), and with two decks of a class
   * in the water neither the craft's kind nor its place says which. Own hulls
   * only: whose deck an enemy's craft left is nothing a listener has resolved.
   */
  launchedBy?: number;
  /**
   * Seconds left on the Pressure Rating grant a landing gave this hull —
   * the Antiphon's (docs/units.md): +1 PR for 20 s after it is disembarked.
   * Absent when no clock runs. Sent because it is a countdown the player has
   * to act inside: what was landed below its rating has this long.
   */
  landingGrantS?: number;
}

/**
 * A piece of the player's own ordnance in the water.
 *
 * Sent in full, like `OwnUnit`, and for the same reason: it is theirs, so
 * sending it leaks nothing. The enemy's view of the same torpedo is a
 * `Contact`, resolved by the Echo Layer exactly as a hull is — which is what
 * makes "you always hear it coming" a fact about the simulation rather than a
 * promise the renderer keeps.
 */
export interface OwnOrdnance {
  id: number;
  kind: OrdnanceKind;
  x: number;
  y: number;
  depth: number;
  /** Radians. Where it is pointing, which for a seeker is where it is going. */
  heading: number;
  /** Live acoustic signature, 0-100 — a running torpedo is loud. */
  sig: number;
  /** Seconds of run, lifetime or decoy life left. */
  remainingS: number;
}

/** One pending order, as much of it as the client needs to draw the plan. */
export interface QueuedOrderView {
  kind: 'move' | 'attackMove' | 'attack' | 'harvest';
  /** Where the order pointed when it was given. */
  x: number;
  y: number;
  /**
   * The depth a queued move or attack-move was given (#1132), so the plan is
   * drawn where each leg asked to go. Absent for a leg that is a place alone.
   */
  depth?: number;
}

/** A structure the player owns. Always full detail — it is theirs. */
export interface OwnStructure {
  id: number;
  kind: StructureKind;
  x: number;
  y: number;
  depth: number;
  hp: number;
  maxHp: number;
  /** Live acoustic signature, 0-100. */
  sig: number;
  /** 0-1. Below 1 the structure is still being commissioned — loudly. */
  buildProgress: number;
  /** Unit kinds queued at this structure; index 0 is in production. */
  queue: UnitKind[];
  /** 0-1 progress of queue[0]. Meaningless when the queue is empty. */
  queueProgress: number;
  /**
   * The refit this yard's line is currently running, and how far through it is
   * (docs/systems-progression.md §2). Absent on a yard running hulls or
   * nothing — a refit takes the line *instead* of a hull, which is the whole
   * decision it exists to create, so the two are never both present.
   */
  refit?: { kind: RefitKind; progress: number };
  /** Where this yard sends a hull the tick it launches, when it has been told. */
  rally?: { x: number; y: number };
  /** It hears nothing itself: a dome a mission lends the player (#2612). Absent hears at its rating. */
  deaf?: true;
}

/**
 * A nodule field, sent once on join. Node *positions* are map data, exactly
 * like terrain — every commander has the same survey charts. What is NOT
 * broadcast is depletion: how much a node has left changes only through
 * someone mining it, and mining is information you earn by hearing it.
 */
export interface ResourceNodeInfo {
  id: number;
  x: number;
  y: number;
  kind: ResourceKind;
  /**
   * Depth of the field in metres. Crystal sits in the Abyssal band, so this is
   * what tells a commander a field cannot be worked without committing to the
   * descent (docs/economy.md §7).
   */
  depth: number;
  /** Units of the field's resource at match start. */
  initialAmount: number;
}

/** Payload pushed to each client on every Echo Layer tick. */
/**
 * Something that happened to *your own* force, which the mix must react to.
 *
 * These exist because the alternative is the client inferring them, and every
 * inference available to it is sometimes wrong. A SIG jump could be a broken
 * silence, a weapon discharge or a descent; "am I being pinged" cannot be read
 * off own-SIG at all. docs/audio-direction.md §5 makes the exposure cue the
 * loudest event in the game, and a cue that loud must never fire on a guess.
 *
 * Everything here is resolved information about the player's own units, so
 * sending it leaks nothing — the same reason `OwnUnit` is sent in full.
 */
export enum SelfEventKind {
  /** One of your units transmitted on active sonar. */
  Ping = 0,
  /** One of your units broke Silent Running to fire. */
  BreakSilence = 1,
  /** An enemy active sonar resolved one of your units. */
  Exposed = 2,
  /**
   * Violence landed on one of your units — a gun, ordnance, or fauna.
   *
   * Never crush attrition, the Directorate's shallow bleed, or the Lid's:
   * docs/ui-ux.md §8 gives permanence its own channel (the hatched health
   * bar), and an attrition tick is a cost being paid, not an attack being
   * made. Hazards are likewise excluded — a hazard announces itself with its
   * warning phase. Sour exposure gets `SourBleed` below rather than a share
   * of this one, and for the reason stated there: what it announces is the
   * moment the ledger opens, not the hull coming off it.
   */
  Damaged = 3,
  /**
   * A harvester ran out of work — docs/ui-ux.md §5, the idle notice.
   *
   * Only ever the two starvations the simulation can actually reach: every
   * field mined out, or no yard left to land the load. A harvester the player
   * *throttled* to Idle raises nothing, because a chosen quiet is not a
   * stall.
   */
  HarvesterIdle = 4,
  /**
   * A hull's sour grace ran out and the Lid began to bleed it —
   * docs/systems-depth.md §2, docs/audio-direction.md §4 "The Lid".
   *
   * The one exception to `Damaged`'s exclusion of attrition, and it is an
   * exception about *timing* rather than about violence. The exclusion holds
   * because attrition is a cost being paid rather than an attack being made,
   * and a per-tick cost has no moment to announce. Sour exposure has exactly
   * one: the instant the grace is spent, the hull crosses from paying nothing
   * to paying unhealable hull, and it does so on a clock the player started.
   * That edge is news; the bleeding either side of it is state, which the
   * card and the ribbon already carry.
   *
   * Raised on the crossing edge only, so a hull bleeding for a minute raises
   * this once. Recovering below the grace re-arms it, because a hull that
   * dived, recovered and climbed back has spent its grace twice.
   */
  SourBleed = 5,
  /**
   * One of your units crossed up into SIG_BANDS.RED — docs/ui-ux.md §3, "when
   * a unit crosses into the red band, the meter flashes once and the contact
   * log records it".
   *
   * The flash was always drawable from the snapshot the client already had;
   * the *record* was not, and that asymmetry is why this member exists. The
   * client sees `peakSig`, a max — so a second hull going loud under a louder
   * one moves nothing on the bar, and a client-derived row would have missed
   * it and named the wrong hull besides. A crossing is a fact about one hull,
   * and the loop that computes every hull's SIG is the only place that knows
   * which (#623).
   *
   * Raised on the crossing edge only, exactly as `SourBleed` is: falling back
   * below the stop re-arms it, so a hull that went loud, quietened and went
   * loud again is entitled to be told twice. Units only — a structure cannot
   * be told to be quieter, which is the same reason #623 took structures out
   * of `peakSig`.
   */
  WentLoud = 6,
  /**
   * One of your guns fired — a hull's or a turret's, point defence included
   * (#1511, docs/art-direction.md "Animation Style": "heavy recoil" on siege
   * subs). Carries `bearing` toward the point its owner was shown of the
   * target, when they were shown one.
   *
   * An event and not something the client could read off the state. A
   * `Battle` mark needs a HYD 40 listener and never names an owner
   * (docs/systems-echo.md §7), and a cooldown field sampled at 5 Hz folds two
   * shots inside one tick into one. A hull's own shot is its own information.
   */
  Fired = 7,
  /**
   * One of your hulls or buildings is gone — docs/ui-ux.md §5, "A loss is said
   * once and named".
   *
   * Raised where the simulation makes a death real, once for each thing lost,
   * whatever killed it. The client is told rather than left to notice an id
   * missing from the roster and to guess at why.
   *
   * Never for a deck's craft, which its carrier builds again
   * (docs/systems-combat.md §15), and never for what is scuttled when a commander
   * is out: that is the end of the match for them, and not thirty losses.
   */
  Lost = 8,
  /**
   * A hull of yours has stopped holding a mission's sounding: it held it to the end, or
   * it broke it — docs/audio-direction.md §4, "A held tone".
   *
   * An event because the state cannot say which. `OwnUnit.sounding` goes on the same
   * snapshot either way, and the last count it carried is short of the whole in both.
   * Never for a hull that was lost while it held: `Lost` says that.
   */
  ToneEnded = 9,
}

/** How a held tone ended. It was held to the end where `heldS` is `ofS`. */
export interface ToneEnd {
  /** Seconds it was held for. */
  heldS: number;
  /** Seconds the sounding asks for. */
  ofS: number;
  /** Present on one held to the end over crystal, which answers. */
  answered?: true;
  /** The mission's own word for it, where that is not a tone (`OwnUnit.sounding`). */
  doing?: string;
}

export interface SelfEvent {
  kind: SelfEventKind;
  /** The entity of yours this happened to. */
  unitId: number;
  /**
   * `Fired`: bearing in radians from your gun toward the point you were shown
   * of what it fired at — the Echo layer's `firingSolution`, the same point a
   * torpedo is aimed at (docs/systems-combat.md §7) — and only when your slot
   * holds that target at Bearing or better. A gun can be shooting at a Tier-1
   * return or a Tier-2 ghost, so its true aim would be a fix the slot never
   * earned; below Bearing the event carries no bearing, and the client draws
   * the shot along the hull's own heading.
   *
   * `Exposed`: bearing in radians from your unit toward the emitter that
   * lit it — on one lit unit per ping, the nearest of those the ping lights
   * on its first pass, and on no other (#1290). A unit the ping reaches later
   * gets no `Exposed` at all (#1300). Every lit unit used to carry its own, and
   * two bearings are two rays that meet on the pinger.
   *
   * A bearing and not a position, deliberately. docs/audio-direction.md §11
   * asks for a screen-edge flash "on the bearing of the pinging emitter", and
   * a bearing carries no range — so this hands over a direction, not a
   * location. That distinction matters: a ping resolves by hard radius while
   * the pinger's own self-reveal travels by propagation, so in a masking biome
   * you can be lit by someone you cannot hear back. Sending their position
   * would be the server closing a gap the design left open on purpose.
   */
  bearing?: number;
  /**
   * `HarvesterIdle` only: why the harvester has nothing to do. The reason is
   * the server's to give — the client could see the mode but never the cause,
   * and every inference available to it is sometimes wrong (see above).
   */
  idleReason?: HarvestIdleReason;
  /** `Lost` only: what it was, where, and what took it where that may be told. */
  loss?: Loss;
  /** `ToneEnded` only: how long it was held, of how long, and whether it is answered. */
  tone?: ToneEnd;
  /**
   * `Ping` only, and only when true: the hull's own set went round on its
   * cadence, with nobody at the button (docs/systems-echo.md §5, "A ping a hull
   * fires itself").
   *
   * Sent because the client cannot tell. The hull's SIG looks as though it would
   * do, 80 for a cadence and 95 for the button, and is one of the inferences that
   * is sometimes wrong: kelp and a current add to what a pinging hull is heard at
   * and a Spore Veil takes from it, so a picket in kelp would be the commander's
   * own ping, and the commander's own beside a veil a picket's (#2229).
   */
  routine?: boolean;
  /**
   * `Damaged` only, and only when true: what bites is a Standing Wave's line the hull's own
   * commander raised, and nobody is shooting (docs/mission-standing-wave.md §4, #2657). Somebody
   * else's says nothing of itself: that two Spires of theirs hold this water is for the Echo Layer
   * to tell.
   */
  ownLine?: true;
}

/**
 * One thing of the player's own that is gone, told whole.
 *
 * By the snapshot that carries it the thing is in no list, and the one before may
 * not have it either: of 592 losses counted, one was a building begun and gone inside a
 * single Echo pass (#2233). So the event says what it was and where, and nobody has to
 * look it up.
 */
export interface Loss {
  /** What a hull was. One of this and `structure` is always there. */
  kind?: UnitKind;
  /** What a building was. */
  structure?: StructureKind;
  /** Where it went down, metres. A hull in a hold goes down where its carrier does. */
  x: number;
  y: number;
  /**
   * What took it, when that was the water, the depth or the hull it was aboard.
   * Absent for a weapon, a creature or a mission's own beat. The first two are
   * somebody's, and no cue points back at them (docs/ui-ux.md §5). The absence claims
   * nothing, not even that there was a gun: a spore eats a building in silence
   * (docs/systems-combat.md §9), and a word for every loss but that one would be the
   * tell it is built not to give.
   */
  cause?: LossCause;
}

/** What took a hull or a building, where the owner may be told (`Loss.cause`). */
export enum LossCause {
  /** Deeper than its rating for longer than it had hull (docs/systems-depth.md §2). */
  Crush = 0,
  /** The Lid's sour water (docs/systems-depth.md §2). */
  Sour = 1,
  /** A vent going off under it (docs/hazards.md §1). */
  Eruption = 2,
  /** A resonance storm standing over it (docs/hazards.md §5). */
  Storm = 3,
  /** In the hold of a carrier that sank (docs/systems-echo.md §3). */
  Aboard = 4,
  /** In a Standing Wave's line its own commander raised (docs/mission-standing-wave.md §4). */
  OwnLine = 5,
}

/**
 * Why a harvester went idle without being told to (docs/ui-ux.md §5).
 *
 * These are the only two starvations `harvestSystem` can reach: there is no
 * "unreachable" — a route the ground seals off is walked to the reachable
 * cell nearest the order rather than refused (sim/pathfinding.ts), and depth
 * is a cost rather than a wall.
 */
export enum HarvestIdleReason {
  /** No live resource node anywhere on the map. */
  MinedOut = 0,
  /** No completed own depot accepts deposits — the yards are gone. */
  NoDepot = 1,
}

/**
 * What other players currently know about you.
 *
 * The continuous half of the same idea as `SelfEvent`: not an event, a state.
 * Deliberately says nothing about *who* holds the resolution or where they
 * are — only how well you are being seen.
 */
export interface ExposureReport {
  /** Best tier any other player currently holds on any entity of yours. */
  tier: ResolutionTier;
  /** How many of your entities are resolved at Bearing or better. */
  trackedCount: number;
}

/**
 * The commander's berths (docs/economy.md §10): hulls afloat and queued
 * against what the standing base grants. Own information; the HUD's top bar
 * reads it and the yard's buttons grey on it.
 */
export interface BerthReport {
  used: number;
  granted: number;
}

/**
 * The silence order's own reading — the number the court is enforcing, and the
 * ceiling it is enforcing it against (docs/mission-sorrowgate.md §4, #623).
 *
 * `peakSig` beside it is a different set on purpose: the meter is a fleet
 * instrument with docs/ui-ux.md §3's fixed stops, measured over everything the
 * player owns, and a mission's order binds one named role — Sorrowgate's
 * `escort`, Attendance's `shift`, the Dome's `watch`. Those are the ledger's
 * ids rather than prose; what a court *calls* that set on screen is a
 * separate authored word, and is `setName` below. In Sorrowgate the two sets
 * genuinely differ, because the court's two tenders sit inside the player's
 * own party block so the dome's grant reaches the flight: the meter reads
 * their 18 while the order reads the flight's 6. A panel that printed the ceiling with no
 * reading beside it left the player with no way to check the one rule the
 * mission is enforcing, and the instrument nearest to hand measured a set the
 * rule does not bind.
 *
 * Absent in a skirmish and in every mission that lends no array: no ledger, no
 * rule in force, and a ceiling drawn against nothing would be exactly the note
 * in the margin turned into a rule that `MissionDefinition.sigBudget` warns
 * about.
 *
 * It leaks nothing. The figures are a max over the player's own hulls, each of
 * whose `sig` is already on this payload per unit; the word beside them was
 * authored before the match existed, so there is nothing it could be carrying
 * a figure about (docs/invariants.md row 24 makes the same argument for a
 * gloss).
 */
export interface BoundSig {
  /**
   * The loudest hull the order binds, rounded **up**.
   *
   * Up rather than to nearest, and here rather than in the client, because the
   * comparison the player makes against the ceiling has to come out the same
   * way the ledger's does. Every `silenceCeilingSig` is a whole number, so
   * `ceil(peak) > ceiling` and `peak > ceiling` agree on every input — a flight
   * at 25.4 under a ceiling of 25 reads 26 and is in breach, and one at 24.6
   * reads 25 and is not. Rounding to nearest would show a compliant 25 over a
   * flight the court is already charging for.
   *
   * That "every ceiling is whole" is a **premise**, and it is held rather than
   * assumed: `silenceReadout.test.ts` asserts it over the mission registry, so
   * a ceiling of 7.5 authored next month fails there rather than quietly
   * putting a breach on screen over a flight nobody is charging for.
   *
   * Integral on the wire is also why the delta fires when the *reading* moves
   * rather than every time a hull's SIG wobbles in the third decimal.
   */
  peak: number;
  /** `MissionDefinition.silenceCeilingSig` — the ceiling actually enforced. */
  ceiling: number;
  /**
   * What the mission calls the set this reading is over, where it has
   * authored a word for it — `MissionDefinition.silenceSetName`.
   *
   * It rides here rather than on `MissionView` so that the name cannot
   * arrive without the numbers it qualifies, or outlive them: the reading and
   * the word for it are one thing the player reads in one glance, and the
   * static `ceiling` is already here on the same argument.
   *
   * Absent is a court that has not been worded, and the panel then draws
   * §3's bare form. The mission's `silenceRole` never travels — it is the
   * ledger's index, not prose (docs/ui-ux.md §10.5).
   */
  setName?: string;
}

/** Why a plateau's bells rang — docs/mission-convocation.md §7. */
export enum BellCall {
  /** One, off-tide: the plateau has convened, and stops work. */
  Convened = 0,
  /** One for each row that had turned: the walk has returned altered and starts over. */
  Altered = 1,
  /** Every one at once: the commander's act. */
  Every = 2,
}

/**
 * Which of the player's own rows rang, and for what.
 *
 * It says nothing about anybody else. The rows are the player's own ground, and the
 * hulls that stalled a walk are no part of why it is sent.
 */
export interface BellsRung {
  call: BellCall;
  /** Where each hangs, metres, in the order the walk goes. Never empty. */
  rows: { x: number; y: number; depth: number }[];
}

export interface EchoSnapshot {
  tick: number;
  units: OwnUnit[];
  structures: OwnStructure[];
  /** The player's own ordnance in the water — torpedoes, mines, decoys. */
  ordnance: OwnOrdnance[];
  contacts: Contact[];
  /** Loudest SIG across the player's units — the headline HUD number. */
  peakSig: number;
  /**
   * What a mission's silence order reads and what it is held to, when one is
   * in force. Absent is no order — see `BoundSig`.
   */
  boundSig?: BoundSig;
  /** The player's nodule stockpile — the C&C-style spendable pool. */
  nodules: number;
  /** Resonance Crystal stockpile. Everything crystal-locked is bought here. */
  crystal: number;
  /**
   * Biomass — rendered fauna (docs/economy.md §2).
   *
   * The Directorate's channel at full rate; everyone else sells remains
   * through Consortium rendering contracts at a fraction.
   */
  biomass: number;
  /** Hulls afloat and queued against the base's grant (docs/economy.md §10). */
  berths: BerthReport;
  /**
   * The fleet-wide refits this navy has bought (docs/systems-progression.md
   * §2). Own information, and cheap: a refit is bought once, so this list is
   * at most five long and is usually empty.
   *
   * On the wire because a refit changes what the player's own hulls *are* —
   * the Pressure Refit is a band of depth every hull now owns — and the shell
   * has to grey the button that would buy it a second time. The commander
   * reads the same field for the same reason: after it, the crystal field is
   * ground rather than a raid.
   */
  refits: RefitKind[];
  /** What the rest of the map currently knows about you. */
  exposure: ExposureReport;
  /** Discrete things that happened to your own force on this tick. */
  selfEvents: SelfEvent[];
  /**
   * The Sounder's answering call (docs/audio-direction.md §5): sent to the
   * player it has turned on, or to a mission's player when a beat drives one,
   * on the one snapshot it happens on.
   *
   * Not a `SelfEvent`, because every one of those names an entity, and which
   * hull was heard is where the call came from by another road. §5's call says
   * nothing of where, how far or what, so there is nothing here but that it was
   * made (#2231).
   */
  sounderCall?: true;
  /**
   * The bells of the player's own convocation, on the one snapshot they are struck on
   * (docs/mission-convocation.md §7, #2464). Absent is nothing rang.
   *
   * Not a contact, because a bell is the player's own and own noise is none: nothing is
   * plotted or tracked. And not a `SelfEvent`, because every one of those names a hull or
   * a building, and a bell is neither.
   */
  bells?: BellsRung;
  /** Thermal Draw, as a rate. Never accumulates — see DrawReport. */
  draw: DrawReport;
  /**
   * Drift Health per region, 0-100, row-major over a DRIFT.HEALTH_REGIONS grid.
   *
   * Public, like terrain and hazards: docs/bestiary.md §6 makes killing a
   * region a strategic act available to everyone, and an act nobody can see is
   * not one. A dead region is quieter, more legible and worth less — which
   * helps exactly one faction.
   */
  driftHealth: number[];
  /** Every hazard on the map, in whatever phase it is in. Public. */
  hazards: HazardState[];
  /**
   * Acoustic residue this player's units can currently read.
   *
   * Empty for a force with no listener at HYD >= 40, which is the point: the
   * past is a stat you buy, and it is the only thing HYD is a hard wall for.
   */
  marks: EchoMarkInfo[];
  /**
   * Every Lampfry shoal on the map, and whether it is scattered. Public, like
   * hazards and Drift Health: a shoal's glow is light, not sound, and the
   * scatter tell is the one disclosure the design *wants* every commander to
   * read (docs/bestiary.md §4). It says something is within 300 m of the glow
   * — never what, whose, or exactly where.
   */
  shoals: ShoalTell[];
  /**
   * Every living Tetherjelly cluster. Public for the chart-data reason the
   * type gives; a lane burned through a field is visibly burned for everyone.
   */
  jellies: JellyCluster[];
}

/**
 * One Lampfry shoal, as every player sees it.
 *
 * Deliberately not a `Contact`: a contact is the resolved product of
 * listening, per player, and a shoal is a public landmark. The id is the public
 * layers' own (`Match.tellIds`, #1297), shared with `JellyCluster`: minted the
 * first time the creature is listed, never reused, and counting only shoals and
 * jellies. It used to be the match-local id, and every spawn in the match draws
 * on that counter, so the gap between two shoals counted every navy's launches.
 */
export interface ShoalTell {
  id: number;
  x: number;
  y: number;
  depth: number;
  /** True while dispersed — the tell itself. */
  scattered: boolean;
}

/**
 * One Tetherjelly cluster — living terrain, public chart data like biomes and
 * hazards (docs/bestiary.md §4): a mask you cannot see is confusion, not
 * dread. Position only; the −0.10 PF and 250 m radius are constants the
 * client already holds. Its id is drawn from the same public ids as
 * `ShoalTell`'s.
 */
export interface JellyCluster {
  id: number;
  x: number;
  y: number;
  depth: number;
}

/** Broadcast once when the match resolves. Elimination is public. */
export interface GameOverPayload {
  /** The one commander left standing, or -1 where the last of them went out on one step. */
  winnerSlot: number;
}
