/**
 * Match — owns the world and drives the fixed-step simulation.
 *
 * Two clocks run here, deliberately:
 *   - the simulation steps at SIM.TICK_HZ (60 Hz) in fixed increments, so
 *     behaviour does not vary with server load or wall-clock jitter;
 *   - the Echo Layer resolves at SIM.ECHO_HZ (5 Hz), because detection is the
 *     expensive pass and players cannot perceive 60 Hz changes in a sonar
 *     contact anyway.
 *
 * The match itself is the classic RTS loop with the Echo Layer underneath it:
 * mine nodules, build structures, produce units, and destroy the enemy
 * Bastion. Losing your Bastion is elimination; the last commander with a
 * Bastion standing wins.
 */

import { addComponent, deleteWorld, getAllEntities, hasComponent, removeEntity } from 'bitecs';
import { defineQuery } from './query.ts';
import {
  ACTIVE_SONAR,
  HULL_EFFECTS,
  BERTHS,
  BLOOM_SHARE,
  type BerthReport,
  CONCESSION,
  CONSTRUCTION,
  CRYSTAL,
  DEPTH,
  ECONOMY_ACCOUNTS,
  FOLLOW_FLOOR,
  Faction,
  HarvestThrottle,
  type HarvestIdleReason,
  OPENING_ESCORT,
  PRODUCIBLE,
  refitTermsFor,
  RefitKind,
  refitLineTimeS,
  refitOfferedTo,
  refitPriceFor,
  ResourceKind,
  SIM,
  StructureKind,
  UnitKind,
  statsFor,
  isStructureKind,
  siteRefusal,
  structureStatsFor,
  unitAvailableTo,
  affords,
  charge,
  priceOf,
  Biome,
  DRIFT,
  DRIFT_ROSTER,
  EchoMarkKind,
  FaunaSpecies,
  faunaStatsFor,
  HazardPhase,
  LossCause,
  OrdnanceKind,
  depthBandFor,
  onTheGround,
  depthChargeCarries,
  mineCapFor,
  ResolutionTier,
  SelfEventKind,
  type MissionAbility,
  type MissionView,
  type EchoSnapshot,
  type Loss,
  type SelfEvent,
  type GameOverPayload,
  type OwnOrdnance,
  type OwnStructure,
  type JellyCluster,
  type OwnUnit,
  type ResourceNodeInfo,
  type ShoalTell,
} from '@echoes/shared';
import {
  Acoustic,
  ActivePing,
  DecoyMagazine,
  EngineOff,
  Carried,
  Countermeasure,
  Craft,
  DepthOrder,
  Embarking,
  Fauna,
  Harvester,
  HarvestMode,
  Heading,
  Health,
  Hold,
  LandingGrant,
  Laying,
  Magazine,
  MineMagazine,
  MoveOrder,
  Ordnance,
  Owner,
  Position,
  Posture,
  Pressure,
  ResourceNode,
  Seeder,
  SilentRunning,
  StaticEmitter,
  Structure,
  UnderConstruction,
  Unit,
  Veterancy,
  Weapon,
} from './components.ts';
import { EchoLayer } from './systems/echoLayer.ts';
import { cadencePingSystem } from './systems/cadencePing.ts';
import { seedSpore, siegeSystem, startSong } from './systems/siege.ts';
import { acousticsSystem } from './systems/acoustics.ts';
import { aurasSystem } from './systems/auras.ts';
import { rankSystem } from './systems/rank.ts';
import { standingWaveSystem } from './systems/standingWave.ts';
import { combatSystem } from './systems/combat.ts';
import { OnNobody, orderTarget } from './systems/chase.ts';
import { constructionSystem } from './systems/construction.ts';
import {
  depthSystem,
  fixedDepthFits,
  leaveFloor,
  orderDepthAt,
  setDepthTarget,
} from './systems/depth.ts';
import { separationSystem } from './systems/separation.ts';
import {
  clearQueue,
  enqueue,
  goToNobody,
  keepSilence,
  orderQueueSystem,
  planEnd,
  queueView,
  takeUpNobody,
  waitsOnPhantom,
} from './systems/orderQueue.ts';
import {
  canBoard,
  cancelEmbark,
  carryingSystem,
  forgetCarried,
  landHold,
} from './systems/carrying.ts';
import { flightSystem, forgetCraft } from './systems/flight.ts';
import { harvestSystem } from './systems/harvest.ts';
import { hullEffectsSystem } from './systems/hullEffects.ts';
import { movementSystem } from './systems/movement.ts';
import {
  deployNoisemaker,
  layDecoy,
  dropDepthCharge,
  launchTorpedo,
  layMine,
  ordnanceSystem,
} from './systems/ordnance.ts';
import { pressureSystem } from './systems/pressure.ts';
import { productionSystem } from './systems/production.ts';
import { grantRefit } from './systems/refit.ts';
import { randomSeed, type Rng } from './rng.ts';
import { handleKeyForSeed, randomHandleKey } from './handleKey.ts';
import { ReplayRecorder, type Replay, type ReplayCommand } from './replay.ts';
import { hashWorld } from './stateHash.ts';
import { accumulateWorst, newStepWork, resetStepWork, type StepWork } from './stepWork.ts';
import { Terrain } from './terrain.ts';
import { VENTFRONT_DIVIDE, terrainFor, type MapDefinition } from './maps/index.ts';
import { MissionRuntime } from './missions/runtime.ts';
import { fieldDefinition } from './missions/roster.ts';
import type { MissionDefinition } from './missions/types.ts';
import { worksRuleOf } from './missions/works.ts';
import type { MissionLine, MissionResolution } from './missions/runtime.ts';
import type { ToneLeg } from './missions/sounding.ts';
import { countFauna, countFaunaOf, DRIFT_SLOT, faunaSystem } from './systems/fauna.ts';
import {
  dormantSecondsFor,
  hazardStates,
  hazardStatesFor,
  hazardsSystem,
  isPermanent,
  isSimulated,
  phaseFor,
  rebuildPropagation,
  standingCropOf,
  type Hazard,
} from './systems/hazards.ts';
import { drawFor, thermalSystem } from './systems/thermal.ts';
import { titheSystem } from './systems/tithe.ts';
import { bloomShareSystem } from './systems/bloomShare.ts';
import { bioReactorSystem, sowingSystem, startSowing } from './systems/flora.ts';
import {
  ambientBandFor,
  createSimWorld,
  economyFor,
  compareSpawnOrder,
  localIdOf,
  spawnResourceNode,
  spawnFauna,
  spawnStructure,
  spawnUnit,
  type SimWorld,
  raiseSelfEvent,
} from './world.ts';

/** Construction options for a match. Both default to "a normal live match". */
export interface MatchOptions {
  /** Fixed seed, for reproducing a match. Omitted means pick one and record it. */
  seed?: number;
  /** Capture a replay as the match runs. */
  record?: boolean;
  /**
   * Populate the Drift. On by default — a normal match has fauna.
   *
   * Tests of other subsystems turn it off, for the same reason they pass a
   * flat terrain: a world full of animals is noise when the thing under test
   * is a harvester round trip.
   */
  fauna?: boolean;
  /**
   * Override the terrain the map would paint.
   *
   * For tests only, and specifically for the ones that want a blank or
   * hand-built grid so the thing under test is not also being asked to survive
   * an authored map's biomes. A match started this way still takes its spawns
   * and resource fields from the map.
   */
  terrain?: Terrain;
  /**
   * Run this match as an authored mission (docs/campaign.md).
   *
   * Installed here rather than by the room, and that placement is the whole
   * trick: `playReplay` rebuilds a match from its seed and its commands by
   * constructing a `Match`, so a mission installed in the constructor is
   * reproduced on playback for free, while one deployed room-side would
   * replay as an empty map.
   */
  mission?: MissionDefinition;
  /**
   * Drift Health this map is already carrying — docs/campaign.md §2 rule 5.
   *
   * A grid the *client* presented, so it is validated (`validDriftCarry`) by
   * the room before it gets here. Constructor-side for `mission`'s reason: a
   * replay rebuilds a `Match` from its options, and a carry installed
   * room-side would replay on a map that opens at the biome defaults.
   */
  driftCarry?: readonly number[] | null;
  /**
   * Cadre ids of the player's hulls the campaign has already spent
   * (docs/campaign.md §7 row 3; `missions/roster.ts`). A mission that fields
   * one of them seats nobody under it, and its counts read over what came.
   *
   * Here beside `mission` for `mission`'s reason: the fielding happens in the
   * constructor, so a replay that records the set (`Replay.spent`) rebuilds
   * the same short party rather than the literal's full one. Already bounded
   * by the room (`validateSpent`) by the time it reaches this option; the
   * constructor trusts it the way it trusts `mission`. Omitted is nothing
   * spent, which is every skirmish and every mission outside the Knights'.
   */
  spent?: ReadonlySet<string>;
  /**
   * The 128-bit secret contact and mark handles are keyed by, as 32 hex digits
   * (#1959, `handleKey.ts`). Omitted means follow the seed when one was named
   * and draw a fresh key when it was not, which is every live room. Named by a
   * replay, so playback mints the handles its recorded orders name.
   */
  handleKey?: string;
}

const FIXED_DT = 1 / SIM.TICK_HZ;
/**
 * Simulation ticks between Echo passes.
 *
 * The pass used to be driven by an accumulator of wall-clock `deltaMs`, which
 * made *when* detection happened a function of how the server was being called
 * rather than of simulation time. That is fine for a live match and fatal for a
 * replay: `stepOnce` drives the tick loop directly and never touched the
 * accumulator, so playback resolved the Echo Layer exactly zero times. Every
 * command gated on a contact — a torpedo launch needs Tier 2 (§7) — was
 * therefore refused on playback while having been accepted live, and the replay
 * reported a clean run because the divergence fell between two checkpoints.
 *
 * Tick-driven, both paths resolve on the same ticks. For the common
 * `update(1000 / 60)` call this is exactly the old cadence, one pass every
 * twelve ticks; it only differs where the old code was already wrong.
 */
const ECHO_TICK_INTERVAL = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);

/**
 * Room for every `SelfEventKind` in the low part of the drain's key, however many
 * there come to be. It was three bits until the ninth kind: one more would have
 * folded two events on neighbouring entities into one. A numeric enum lists each
 * member twice, by name and by value, so this is always past the last of them.
 */
const SELF_EVENT_STRIDE = Object.keys(SelfEventKind).length;
/**
 * Cap on steps per update. Without it, a long stall makes the next update try
 * to catch up in one go, which takes even longer — the classic spiral of death.
 * Past this we accept simulation time slipping behind wall-clock instead.
 */
const MAX_STEPS_PER_UPDATE = 5;

/** Longest production queue a single structure will accept. */
const MAX_QUEUE_LENGTH = 8;

/**
 * The colossus — docs/bestiary.md §4's Megafauna heading, which holds exactly
 * one row. §6's Strained band closes a region to it entirely.
 */
const MEGAFAUNA: ReadonlySet<FaunaSpecies> = new Set([FaunaSpecies.Sounder]);

/**
 * How finely `searchFauna` walks the map looking for ground a species may
 * stand on.
 *
 * 50 m because that is the resolution #578 and #591 both measured the
 * admissible fraction at — 7.4% of the Ventfront Divide for the colossus, 3.0%
 * to 11.4% for the rest of the roster — so the search sees the same map the
 * bug reports do. Finer would find pockets narrower than the largest animal is
 * long (60-90 m, docs/bestiary.md §4); coarser could miss a legitimate one.
 */
const FAUNA_SEARCH_STEP_M = 50;

/**
 * How far inside the map's edge the Drift puts anything — the box
 * `placeFauna` draws in, and the one `searchFauna` and `groundRegions` walk.
 *
 * One figure for all three: a walk over a wider box than the sampler draws in
 * would find ground no draw can reach, and the census would wait on it.
 */
const FAUNA_EDGE_MARGIN_M = 400;

/**
 * Is this a depth an order may name? The ruleset's column, not the map's
 * floor: a depth below the seabed is water the move then follows the floor to
 * (docs/systems-depth.md §2), while one outside the column is not water at all.
 */
function depthInMap(depthM: number): boolean {
  return Number.isFinite(depthM) && depthM >= DEPTH.MIN_M && depthM <= DEPTH.MAX_M;
}

export class Match {
  readonly world: SimWorld;
  /** Public for bench/echo-pass.mjs, which times the pass in isolation. */
  readonly echo: EchoLayer;
  private readonly slots: number[] = [];
  /**
   * Slots the Echo pass resolves for beyond the seated commanders — a
   * mission's scripted parties (#323).
   *
   * Kept apart from `slots` deliberately, because that list is not only the
   * Echo Layer's observer roster: `resolveVictory` ends a two-plus-slot match,
   * `checkConcessions` scuttles stalled ones, and `resolveEcho` builds a
   * snapshot per entry. A scripted party must be *heard for* — otherwise the
   * player's `ExposureReport` can never rise and every `tolerance` predicate
   * is inert — without becoming a roster entry any of those rules can see.
   */
  private readonly scriptedObservers: number[] = [];
  /** Scratch for the seated-plus-scripted union handed to `EchoLayer.run`. */
  private readonly observerScratch: number[] = [];
  private readonly eliminated = new Set<number>();
  private readonly destroyedScratch: number[] = [];
  /** Hulls that boarded a carrier this tick, for the Echo Layer to forget. */
  private readonly boardedScratch: number[] = [];
  /**
   * Every entity that can die, for `reap`'s zero-HP backstop. Held on the
   * instance because a bitecs query caches its result set per world.
   */
  private readonly healthQuery = defineQuery([Health, Owner]);
  private readonly nodes: ResourceNodeInfo[] = [];
  /**
   * What the scuttling rule remembers between checks, per slot.
   *
   * `lastRiseTick` is the last time a stockpile of theirs went up **in an
   * account the way back is priced in** — mining, the Hadron tithe, a
   * salvaged hull. Spending is not a fall the rule cares about, so each field
   * is compared against the previous sample rather than accumulated.
   *
   * The qualifier is the whole of it, and it was learned from a bio-reactor.
   * A reactor is income with no hull and no harvester behind it: it renders
   * kelp on its own, forever, for a navy that has nothing left. Counted as
   * "still earning", that made a beaten commander immortal — the stall streak
   * below can never close while a number somewhere is going up. And Biomass
   * cannot buy a Harvester, so it was never a way back out of the position
   * this rule is about; it was only a way to keep the clock running. Measured
   * as six of thirty matches that stopped resolving at all.
   *
   * `stalledSince` is when the position first became one nothing can come out
   * of, or -1 while it is not. It is the streak that has to survive
   * CONCESSION.WINDOW_S, and any single check that fails resets it.
   */
  private readonly concession = new Map<
    number,
    {
      nodules: number;
      crystal: number;
      biomass: number;
      lastRiseTick: number;
      stalledSince: number;
    }
  >();
  private readonly unitOwners = defineQuery([Unit, Owner]);
  private readonly structureOwners = defineQuery([Structure, Owner]);
  /**
   * The rest of the reads that used to walk every entity id from 0 to
   * `maxEid` (#430). That walk never shrinks — `maxEid` only rises — so on a
   * long match with ordnance churn it grew for the whole match, and it ran
   * three times per slot on every Echo pass and once per 60 Hz tick in
   * `driftTick`. A query is proportional to what actually exists.
   *
   * Wire lists are still emitted in a fixed order (`inSpawnOrder`): bitecs
   * returns a query in insertion order, which diverges from spawn order the
   * moment an entity leaves one, and the order of a snapshot's `units` is
   * something tests and the client have always been allowed to rely on. It
   * was ascending id until #1279, which is the same order only on fresh ids.
   */
  private readonly owners = defineQuery([Owner]);
  private readonly emitters = defineQuery([Acoustic, Owner, Position]);
  private readonly faunaQuery = defineQuery([Fauna, Health, Position]);
  /**
   * Match-local id -> the id a shoal or jelly cluster goes out under on the
   * public tell layers (#1297).
   *
   * They went out under their match-local id, and every spawn in the match
   * draws on that counter — hulls, torpedoes, decoys — so the gap between a
   * restocked shoal and the last one counted what every navy had spawned in
   * between, on a layer every player reads. A counter of their own counts only
   * what the layers already show. Minted the first time a creature is listed,
   * so the order is the deterministic one the collectors walk in.
   */
  private readonly tellIds = new Map<number, number>();
  private nextTellId = 0;
  private readonly ordnanceOwners = defineQuery([Ordnance, Owner]);
  private readonly armedOwners = defineQuery([Weapon, Owner]);
  /** Scratch for `inSpawnOrder`, so an Echo pass sorts into one array it already owns. */
  private readonly spawnOrderScratch: number[] = [];
  /**
   * Faction per seated slot, recorded at `addPlayer`. `factionOf` used to
   * find it by scanning for any entity the slot owned; the map answers the
   * question a seat already knew the answer to, and the scan stays only as
   * the fallback for a slot seated by a mission runtime rather than a player.
   */
  private readonly factionBySlot = new Map<number, Faction>();
  private accumulator = 0;
  /** Set by `dispose`; the world is gone and nothing may step it. */
  private disposed = false;
  /** Snapshots produced by an Echo pass inside `step`, collected by `update`. */
  private pendingSnapshots: Map<number, EchoSnapshot> | null = null;
  /** Rolling worst-case Echo pass cost, for budget checks. */
  private worstEchoMs = 0;
  /**
   * Rolling worst-case cost of a whole simulation step, and of the three
   * systems that move things within it.
   *
   * The Echo pass has had a measured budget since it was written, and the
   * 60 Hz step has had none — so a regression on the tick path was only ever
   * visible as a test that got slower, on a machine somebody happened to be
   * watching. Movement, depth and separation are timed as a group because
   * they are the part of the step that scales with the fleet.
   */
  private worstStepMs = 0;
  /**
   * What the Drift was seeded to hold, per species — the carrying capacity
   * `repopulate` refills toward and never exceeds (docs/bestiary.md §6).
   *
   * Empty for a match seeded without fauna, which is what makes the whole
   * repopulate path free for every test and every mission that opens with
   * `fauna: false`.
   */
  private readonly complement = new Map<FaunaSpecies, number>();
  /** Seconds of match owed to the Drift, toward its next replacement. */
  private repopulateCreditS = 0;
  /**
   * Per species, the regions that hold any ground it may stand on, 1 or 0 —
   * built by `groundRegions`, and kept only while the terrain is the one it
   * was walked over (`groundRevision`).
   */
  private readonly groundCensus = new Map<FaunaSpecies, Uint8Array>();
  /** The `Terrain.revision` the census was walked at; −1 before any walk. */
  private groundRevision = -1;
  private worstPhysicsMs = 0;
  /**
   * The same rolling worst case, counted instead of timed.
   *
   * Both are kept because they answer different questions and only one of them
   * can be asserted on. The milliseconds above say whether this machine kept up
   * and are worth printing; the counts say whether the *algorithm* changed, and
   * are the same on a loaded CI runner as on an idle laptop. sim/stepWork.ts
   * records why the distinction cost a red build to learn.
   */
  private readonly worstWork = newStepWork();
  private matchResult: GameOverPayload | null = null;
  /** `matchResult` as the last Echo pass found it: see `resultLastPass`. */
  private resultAtPass: GameOverPayload | null = null;
  /**
   * The mission, running, or null for a skirmish.
   *
   * Its result is kept apart from `matchResult` on purpose. A mission has no
   * winner — it reaches an authored outcome, and one of those outcomes is
   * "nine of the fourteen" — so folding it into a payload whose only field is
   * `winnerSlot` would make both client consumers, which derive win and loss
   * from slot equality, say something untrue about an evacuation.
   */
  private readonly missionRuntime: MissionRuntime | null;
  private missionResult: MissionResolution | null = null;

  /** Non-null while this match is being recorded. */
  private readonly recorder: ReplayRecorder | null;
  readonly seed: number;
  /**
   * What this match's handles are keyed by. Drawn at random when the match
   * draws its own seed, as every live room's does, because a 32-bit seed fit a
   * known-plaintext search from a client's own handles (docs/threat-model.md
   * TM-001). A match given a seed derives it from that seed instead, since a
   * named seed is no secret (`handleKeyForSeed`). It never crosses the wire,
   * and the replay records it beside the seed.
   */
  readonly handleKey: string;

  /**
   * The authored map this match is being played on.
   *
   * Everything that used to be arithmetic over `widthM`/`heightM` — spawn
   * corners, resource fields — now reads from here. That arithmetic assumed a
   * square map with four usable corners, which stopped being true the moment
   * a corridor map existed.
   */
  readonly map: MapDefinition;

  constructor(map: MapDefinition = VENTFRONT_DIVIDE, options: MatchOptions = {}) {
    this.map = map;
    this.seed = options.seed ?? randomSeed();
    this.handleKey =
      options.handleKey ??
      (options.seed === undefined ? randomHandleKey() : handleKeyForSeed(options.seed));
    this.echo = new EchoLayer(this.handleKey);
    this.world = createSimWorld(
      options.terrain ?? terrainFor(map),
      FIXED_DT,
      this.seed,
      options.driftCarry
    );
    // Before anything is seeded or placed: where an ambient species rests is
    // the map's to say (docs/bestiary.md §4), and the Drift and the mission
    // runtime both read it from the world rather than from the literal.
    this.world.ambientBands = map.ambientBands ?? {};
    this.world.volumetric = map.volumetric !== undefined;
    this.world.volumetricRoutes = map.volumetric === 'routes';
    this.recorder =
      options.record === true
        ? new ReplayRecorder(
            this.seed,
            this.handleKey,
            map.id,
            options.fauna !== false,
            options.mission?.id ?? null,
            options.driftCarry ?? null,
            [...(options.spent ?? [])]
          )
        : null;
    this.seedResourceNodes();
    this.seedHazards();
    // After the authored sites, so a bed's id continues the map's own run and
    // a garden is the last thing seeded rather than the first.
    this.seedBlooms();
    if (options.fauna !== false) this.seedFauna();
    // Last, so the authored forces are placed into a world whose nodes,
    // hazards and Drift already exist — and after the seeded systems have
    // drawn from `world.rng`, so installing a mission cannot shift anybody
    // else's stream. The runtime never touches the RNG at all.
    //
    // Fielded through the record first: a hull the campaign has spent is not
    // in the party the runtime installs, so nothing downstream — roles,
    // soundings, the six named rows — ever learns it was authored.
    const fielded =
      options.mission === undefined
        ? undefined
        : fieldDefinition(options.mission, options.spent ?? new Set());
    this.missionRuntime = fielded === undefined ? null : new MissionRuntime(fielded);
    // What a phantom may claim in this mission: the seats as fielded, never
    // the live hulls (#1319, docs/systems-echo.md §3). Fielded, so a spent
    // hull is no more claimable than it is seated.
    if (fielded !== undefined) {
      this.echo.seatOrderOfBattle(
        fielded.parties.flatMap((party, index) =>
          party.units.map((unit) => ({
            slot: party.slot,
            faction: party.faction,
            kind: unit.kind,
            depthM: unit.depthM,
            ...(party.spared === true ? { truce: index } : {}),
          }))
        )
      );
    }
    this.missionRuntime?.install(
      this.world,
      (slot) => {
        if (!this.slots.includes(slot)) this.slots.push(slot);
      },
      (slot) => {
        if (!this.scriptedObservers.includes(slot)) this.scriptedObservers.push(slot);
      }
    );
  }

  /**
   * The replay of this match so far, or null when it is not being recorded.
   * Safe to call mid-match; the recording keeps going.
   */
  replay(): Replay | null {
    return this.recorder?.finish(this.world.tick) ?? null;
  }

  /** Skips the work entirely when nothing is recording. */
  private recordCommand(command: ReplayCommand): void {
    this.recorder?.record(command);
  }

  /**
   * Match-local id for an entity, for the replay log.
   *
   * -1 for an entity this world never spawned, which is what a malformed or
   * hostile command carries. It survives the round trip as "no such entity"
   * and gets rejected on replay exactly as it was rejected live.
   */
  private localId(eid: number): number {
    return localIdOf(this.world, eid) ?? -1;
  }

  get tick(): number {
    return this.world.tick;
  }

  /**
   * Give the world back (#1278). The room calls this when it is disposed and
   * before a rematch builds the next world. The balance harness needs no call:
   * it runs each match in a process of its own (`balance/batch.ts`).
   *
   * bitecs keeps every world in a module-global list, and an id returns to
   * its queue only when its entity is removed. A room that merely dropped its
   * Match kept the whole world reachable and spent its ids for good: for a
   * two-second two-player match, 1.4 MB and about 68 ids, so past id 100,000
   * `addEntity` threw "max entities reached" in every room of the process
   * within some 1,470 such matches, and sooner with real ones. So every
   * entity is removed, which queues its id for a later match, and the world
   * leaves the list. Recycled ids are routine from here, which is what
   * docs/invariants.md's "A spawn writes every field of its component" is
   * for; #1273 is where hulls and creatures broke it. Where an id sorts is
   * the other half: every read that orders entities orders them by spawn,
   * never by raw id, so a match on recycled ids reads as on fresh (#1279).
   *
   * Id 0 is never handed back: the process's first world burned it as the
   * "none" sentinel, so no later world may be given it. A later world's
   * burned id is ordinary and goes back with the rest. Read anything the room
   * logs before calling this; the world's fields go with it.
   */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const eid of getAllEntities(this.world)) {
      if (eid !== 0) removeEntity(this.world, eid);
    }
    deleteWorld(this.world);
  }

  get worstEchoPassMs(): number {
    return this.worstEchoMs;
  }

  /** Worst-case cost of a full simulation step, against the 60 Hz budget. */
  get worstStepMsCost(): number {
    return this.worstStepMs;
  }

  /** Worst-case cost of movement + depth + separation within a step. */
  get worstPhysicsMsCost(): number {
    return this.worstPhysicsMs;
  }

  /**
   * Counted work the most recent fixed step did on the paths that scale.
   *
   * The 60 Hz counterpart to `contactPathWalksLastPass`, and asserted the same
   * way — see sim/stepWork.ts for why a count and not a stopwatch.
   */
  get stepWorkLastTick(): Readonly<StepWork> {
    return this.world.stepWork;
  }

  /** The same counters, at their worst over every step of this match so far. */
  get worstStepWork(): Readonly<StepWork> {
    return this.worstWork;
  }

  /**
   * Worst-case cost of the residue read, which is a slice of the pass above.
   *
   * Reported separately because it is the newest thing inside the 2 ms budget
   * and therefore the first suspect when that budget starts slipping.
   */
  get worstMarkCostMs(): number {
    return this.echo.worstMarkCostMs;
  }

  /** Path integrals the residue read did on the most recent Echo pass. */
  get markPathWalksLastPass(): number {
    return this.echo.markPathWalksLastPass;
  }

  /** Path integrals the contact pass did on the most recent Echo pass. */
  get contactPathWalksLastPass(): number {
    return this.echo.contactPathWalksLastPass;
  }

  /** Non-null once fewer than two commanders stand, in a match that seated two or more. */
  get result(): GameOverPayload | null {
    return this.matchResult;
  }

  /**
   * `result` as it stood at the most recent Echo pass, and the one the room announces:
   * that pass's snapshots hold every loss behind it. A late server runs several steps in
   * one update, and a Bastion that falls on one after the pass is in no snapshot yet, so
   * `result` would name the winner over a loss nobody has been told of (#2233).
   */
  get resultLastPass(): GameOverPayload | null {
    return this.resultAtPass;
  }

  /**
   * Non-null once the mission has reached its authored outcome.
   *
   * Separate from `result` because a mission has no winner to name. A
   * skirmish never sets this and a mission never sets `result`: the mission
   * seats one slot, and `resolveVictory` needs two, so the two-roster rule
   * stays exactly as written and simply stops being the only way a match can
   * end.
   */
  get missionOver(): MissionResolution | null {
    return this.missionResult;
  }

  /** The mission view for the player, or null when nothing changed. */
  takeMissionView(): MissionView | null {
    return this.missionRuntime?.takeView() ?? null;
  }

  /** The mission view as it stands, for a client that has just (re)joined. */
  get missionView(): MissionView | null {
    return this.missionRuntime?.currentView ?? null;
  }

  /** Authored lines a `say` beat produced since the last drain. */
  takeMissionLines(): MissionLine[] {
    return this.missionRuntime?.takeLines() ?? [];
  }

  /** Rolling worst-case cost of the mission pass, reported beside the others. */
  get worstMissionMsCost(): number {
    return this.missionRuntime?.worstMsCost ?? 0;
  }

  /**
   * Drive the mission one Echo tick.
   *
   * The runtime is given the *unrecorded* halves of the command methods, so a
   * beat cannot reach the replay recorder: beats re-fire on playback because
   * this runs inside `step`, and recording them too would apply each one
   * twice.
   */
  private tickMission(): void {
    const runtime = this.missionRuntime;
    if (runtime === null || this.missionResult !== null) return;
    const own = this.pendingSnapshots?.get(runtime.definition.playerSlot);
    if (own === undefined) return;
    const resolution = runtime.tick(
      this.world,
      {
        applyMove: (slot, eid, x, y, queued) => this.applyMove(slot, eid, x, y, queued),
        applyDepth: (slot, eid, depthM) => this.applyDepth(slot, eid, depthM),
        applySilent: (slot, eid, active) => this.applySilent(slot, eid, active),
        applyPing: (slot, eid) => this.applyPing(slot, eid),
      },
      own,
      // Pre-bound to the player's own slot: the runtime may ask what *this*
      // observer resolved and has no way to ask about anybody else.
      (eid) => this.echo.tierFor(runtime.definition.playerSlot, eid)
    );
    // The silence order's own reading, onto the snapshot it was taken from
    // (#623 criterion 8). Here rather than on `MissionView` because the view
    // is edge-gated on a JSON of itself and a live number would fire that edge
    // every Echo tick; and after `runtime.tick` rather than before, because the
    // ledger is what computes the figure — reading it first would publish the
    // previous pass's number beside this pass's hulls.
    //
    // The player's own slot only. The runtime is built for one seat and the
    // other slots' snapshots are other observers' — a reading over a set the
    // mission never assigned them would be a number about nothing.
    const bound = runtime.boundSig;
    if (bound !== null) own.boundSig = bound;
    // A beat that drives a Sounder is heard on the snapshot of its own tick, by
    // the same road: a creature the beat has just put in the water cannot resolve
    // until the next pass, and docs/audio-direction.md §5 has the call come first.
    if (this.world.sounderCalls.delete(runtime.definition.playerSlot)) own.sounderCall = true;
    // And the plateau's own bells, which no contact will ever carry to it (#2464).
    const bells = runtime.takeBells();
    if (bells !== null) own.bells = bells;
    if (resolution !== null) this.missionResult = resolution;
  }

  /** Public map data: where the nodule fields are. Sent once on join. */
  get resourceNodes(): readonly ResourceNodeInfo[] {
    return this.nodes;
  }

  /**
   * What the roster asked for and what the map actually held, per species.
   *
   * For the balance harness, and it is the measurement #578 was invisible
   * without: the report printed Drift Health but never the complement, so a
   * third of the baseline's matches ran with no colossus and nothing said so.
   * A shortfall here is a statement about the map rather than a fault — a map
   * with no vent ground cannot seat an Ashgrazer and should not pretend to —
   * which is precisely why it wants printing rather than asserting. That
   * reading only became true in #591: until the walk backed every species,
   * these lines were short on all three shipping maps because twelve draws
   * missed ground the map had thousands of cells of, and the report read that
   * as the water's fault.
   */
  get faunaComplement(): readonly { species: FaunaSpecies; asked: number; seeded: number }[] {
    return DRIFT_ROSTER.map(({ species, count }) => ({
      species,
      asked: count,
      seeded: this.complement.get(species) ?? 0,
    }));
  }

  /**
   * Nodule fields are map data, like terrain: a home field off each starting
   * corner, and two richer contested fields in the middle — the expansion
   * bait every C&C map is built around.
   */
  private seedResourceNodes(): void {
    for (const node of this.map.resources) {
      const amount =
        node.amount ??
        (node.kind === ResourceKind.ResonanceCrystal ? CRYSTAL.FIELD_STARTING_AMOUNT : undefined);
      this.addNode(node.x, node.y, amount, node.kind, node.depthM);
    }
  }

  /**
   * Hazards from the map's authored sites.
   *
   * Staggered so a map's vents do not all erupt on the same beat, which would
   * turn a hazard into a metronome the player tunes out. The offset is derived
   * from the site's own position rather than drawn from the RNG: hazard timing
   * has to be identical across a replay, and position is already identical.
   */
  private seedHazards(): void {
    let id = 1;
    for (const site of this.map.hazards) {
      if (!isSimulated(site.kind)) continue;
      const stagger = (Math.abs(Math.round(site.x * 7 + site.y * 13)) % 97) / 97;
      const pinned = site.activeAtS === undefined ? undefined : phaseFor(site.kind, site.activeAtS);
      this.world.hazards.push({
        id: id++,
        kind: site.kind,
        x: site.x,
        y: site.y,
        radiusM: site.radiusM,
        // Kelp has no cycle to wait in — it begins the match gripping
        // (docs/hazards.md §4). Everything else telegraphs first.
        phase: isPermanent(site.kind) ? HazardPhase.Active : (pinned?.phase ?? HazardPhase.Dormant),
        // Every bed starts with its canopy whole (docs/systems-flora.md §1).
        // Full crop is the no-op case throughout — no PF modifier is listed
        // and the grip is the one §4 always specified — so a map nobody
        // harvests behaves exactly as it did before beds had a crop.
        crop: 1,
        // Scaled by *this kind's* dormancy, not the eruption's. `elapsedS` is
        // wait already spent, so a site with a large stagger fires sooner —
        // and a span borrowed from another kind bunches every hazard of the
        // longer-waiting kinds into the back half of their own cycle.
        // A pinned site takes its place in the cycle from the beat it serves.
        elapsedS: pinned?.elapsedS ?? stagger * dormantSecondsFor(site.kind),
        // Authored in degrees and stored in radians: docs/hazards.md §8 makes a
        // current's direction map data, and the per-tick path should never pay
        // for the conversion. A site that forgets it does not flow at all,
        // which maps.test.ts refuses rather than silently shipping still water.
        flowRad: ((site.flowDeg ?? 0) * Math.PI) / 180,
        stabilisedS: 0,
        suppressedS: 0,
        burnedS: 0,
        burnHeld: false,
        sownRemaining: 0,
      });
    }
  }

  /**
   * Bloom-share gardens — docs/systems-flora.md §2.
   *
   * A bloom node **is a bed**: the map authors a position, and what stands
   * there is an ordinary kelp field with a standing crop, seeded here rather
   * than in the map literal so one authored fact stays one fact. That fold is
   * the whole of wave 6 — it is what gives a garden all three readings of a
   * crop at once (it masks, it grips, it pays) instead of a payout with no
   * supply behind it, and it is why a raid on a Commune plateau now takes
   * their income and their concealment in the same act.
   *
   * The bed's radius is the tend radius, because a garden is the ground you
   * stand in: any wider and there would be kelp no hull could earn from, any
   * narrower and the share would be paid from outside the field paying it.
   *
   * `world.blooms` holds the beds themselves, not copies — `bloomShareSystem`
   * has to read the crop the cutter and the reactor write, or "the interest,
   * never the principal" is a rule about a different object.
   */
  private seedBlooms(): void {
    let id = this.world.hazards.length + 1;
    for (const bloom of this.map.blooms ?? []) {
      const bed: Hazard = {
        id: id++,
        kind: 'kelp-entanglement',
        x: bloom.x,
        y: bloom.y,
        radiusM: BLOOM_SHARE.TEND_RADIUS_M,
        // Kelp begins the match gripping, and every bed begins it whole
        // (docs/systems-flora.md §1) — so a garden nobody has cut masks at
        // its biome's own figure and lists no PF modifier at all.
        phase: HazardPhase.Active,
        crop: 1,
        elapsedS: 0,
        flowRad: 0,
        stabilisedS: 0,
        suppressedS: 0,
        burnedS: 0,
        burnHeld: false,
        sownRemaining: 0,
      };
      this.world.hazards.push(bed);
      this.world.blooms.push(bed);
    }
  }

  /**
   * Populate the Drift.
   *
   * Placed deterministically from the seeded RNG, and capped hard at
   * `DRIFT.MAX_POPULATION`. Fauna are entities in the Echo pass, which owns a
   * 2 ms budget #90 had to fight for, so the cap is what turns "should be fine"
   * into a guarantee — the PR reports the measured cost at the cap.
   *
   * Species are placed where the doc puts them: Ashgrazers on the vent fields
   * they feed in, Draymaws in open mid-water where they can shadow industry,
   * and a single Sounder, because there is only ever one colossus.
   *
   * Every species is placed by twelve rejection draws and then, if those all
   * miss, by a walk over the map (`searchFauna`). #578 found the draws losing
   * the colossus in a third of Ventfront Divide matches and gave megafauna the
   * walk; #591 found the same defect on the other six rows, where it showed as
   * a partial herd rather than an absence and so went unnoticed for longer.
   *
   * The arithmetic is the whole argument. Twelve draws against an admissible
   * fraction p seat one animal with probability 1 − (1 − p)¹², which for the
   * Ashgrazer's 11.4% of the Ventfront Divide is 77% — so sixteen asked seated
   * twelve, and the predicted figure matched the measured median on all three
   * skirmish maps for all seven species. None of that was the map refusing the
   * ground: the tightest row in the catalogue is 400 admissible 50 m cells for
   * one animal, and most have thousands.
   *
   * So a roster line is a **target the map must seat**, not a ceiling the
   * sampler may fall short of (docs/bestiary.md §4). Left as draws alone the
   * shortfall was an unauthored cross-map asymmetry — 68%, 88% and 77% of the
   * same roster on the three maps — and it silently understated megafauna
   * Biomass, Drift Health pressure and the acoustic clutter every navy hunts
   * through, on every map and in every stored baseline.
   *
   * The draws still come first, so a seed that already places an animal places
   * it in exactly the same water it did before; the walk only supplies what
   * the draws missed.
   */
  private seedFauna(): void {
    const rng = this.world.rng.fork('drift');
    // Where the walk may put each species, built the first time that species
    // needs it and kept for the rest of its roster line. One walk is ~21,000
    // terrain probes, so building it per *placement* would pay for a herd of
    // sixteen sixteen times over; per species it is 40-57 ms for the whole
    // roster, once, at seed time. Safe to hold across the seeding because
    // nothing `faunaGroundAdmits` reads changes while it runs: Drift Health is
    // still uniform, and placing a creature does not close ground to the next.
    const ground = new Map<FaunaSpecies, { x: number; y: number }[]>();
    for (const { species, count } of DRIFT_ROSTER) {
      for (let i = 0; i < count; i++) {
        if (countFauna(this.world) >= DRIFT.MAX_POPULATION) break;
        if (!this.placeFauna(species, rng) && !this.searchFauna(species, ground)) continue;
        // What the map proved it can hold, which is what the Drift refills
        // toward. Still counted from placements rather than from the roster's
        // ask, because absence has to stay possible and stay a statement about
        // the map: a map with no vent ground genuinely cannot seat an
        // Ashgrazer, and a Drift that spent every later attempt trying to put
        // one there would be refilling a herd this water has never held. What
        // changed in #591 is that a shortfall now means the walk found nowhere
        // rather than that twelve darts missed, so the two readings agree.
        this.complement.set(species, (this.complement.get(species) ?? 0) + 1);
      }
    }
    // Walked here rather than on the first restock, so the 60 Hz path never
    // pays for it on a map whose ground stays as it was authored.
    for (const species of this.complement.keys()) this.groundRegions(species);
    rebuildPropagation(this.world);
  }

  /**
   * Put one creature on ground it belongs on, or fail having placed nothing.
   *
   * Shared by the seeding and by `repopulate`, because the rules about where a
   * creature may be are the same whether the match is two seconds or twenty
   * minutes old: habitat, working depth, a living region, and never on
   * somebody's doorstep. A handful of tries; if the map has no such ground,
   * the herd simply does not appear there.
   */
  private placeFauna(
    species: FaunaSpecies,
    rng: Rng,
    admitted?: (x: number, y: number) => boolean
  ): boolean {
    const { widthM, heightM } = this.world.terrain;
    for (let attempt = 0; attempt < 12; attempt++) {
      const x = rng.range(FAUNA_EDGE_MARGIN_M, widthM - FAUNA_EDGE_MARGIN_M);
      const y = rng.range(FAUNA_EDGE_MARGIN_M, heightM - FAUNA_EDGE_MARGIN_M);
      if (!this.faunaGroundAdmits(species, x, y)) continue;
      // Last, and only for ground that has already passed every other test:
      // the caller's rule may spend a draw, and a draw spent on water the
      // species could never have lived in would make how fast a region breeds
      // depend on how much of the map is wrong for it.
      if (admitted !== undefined && !admitted(x, y)) continue;
      spawnFauna(this.world, { species, x, y });
      return true;
    }
    return false;
  }

  /**
   * Whether a point is ground this species may stand on.
   *
   * Split out of `placeFauna` for `searchFauna`, which walks these same four
   * tests over the map rather than throwing darts at them. One copy, because a
   * search that admitted ground the sampler rejects would place a creature
   * somewhere the roster's own rules say it cannot be.
   */
  private faunaGroundAdmits(species: FaunaSpecies, x: number, y: number): boolean {
    // Per species since #655: Collapsing water is closed to everything except
    // §6's scavengers, and closed to them is not the same as closed.
    return this.faunaGroundFits(species, x, y) && this.world.drift.spawnsAllowed(x, y, species);
  }

  /**
   * The three of `faunaGroundAdmits`' tests that read the ground rather than
   * the band — habitat, working depth, doorstep.
   *
   * Split out for `groundRegions`, which has to know where a species could
   * live once its water heals, so it must not ask how the water is now.
   */
  private faunaGroundFits(species: FaunaSpecies, x: number, y: number): boolean {
    const wantVein = species === FaunaSpecies.Ashgrazer;
    const onVein = this.world.terrain.biomeAt(x, y) === Biome.ThermalVein;
    if (wantVein !== onVein) return false;
    // Deep enough for the species to live there. A Sounder seeded over a
    // 700 m plateau would be a colossus in a puddle, and the roster's
    // habitats are the reason the depths exist at all (bestiary.md §4).
    // Against the band the species rests in *here*: a map that re-homed
    // its Tetherjelly to the canopy has ground for it at 300 m.
    if (this.world.terrain.floorAt(x, y) < ambientBandFor(this.world, species).workingDepthM) {
      return false;
    }
    // Never on someone's doorstep: see DRIFT.SPAWN_EXCLUSION_M.
    return !this.map.spawns.some((s) => Math.hypot(s.x - x, s.y - y) < DRIFT.SPAWN_EXCLUSION_M);
  }

  /**
   * Seat one creature by walking the map, and fail only if the map has nowhere
   * to put one.
   *
   * The fallback behind `placeFauna`'s twelve draws, for every species since
   * #591 and for the colossus alone before it. It is what makes a roster line
   * a target the map fills rather than a number twelve darts aim at: absence
   * now means the map genuinely admits nowhere, which is a statement about the
   * map that a test can hold it to.
   *
   * Cost is a grid of terrain probes, paid once per species per match at seed
   * time and never on the 60 Hz path — `repopulate` keeps sampling
   * deliberately, because its rate test is *meant* to spend a draw so that
   * Strained water breeds more slowly rather than searching harder inside
   * itself.
   */
  private searchFauna(
    species: FaunaSpecies,
    ground: Map<FaunaSpecies, { x: number; y: number }[]>
  ): boolean {
    let admissible = ground.get(species);
    if (admissible === undefined) {
      admissible = [];
      const { widthM, heightM } = this.world.terrain;
      const edge = FAUNA_EDGE_MARGIN_M;
      for (let y = edge; y <= heightM - edge; y += FAUNA_SEARCH_STEP_M) {
        for (let x = edge; x <= widthM - edge; x += FAUNA_SEARCH_STEP_M) {
          if (this.faunaGroundAdmits(species, x, y)) admissible.push({ x, y });
        }
      }
      ground.set(species, admissible);
    }
    if (admissible.length === 0) return false;

    // Its own stream, for the reason `repopulate` gives for having one: the
    // twelve draws above are spent either way, so a search that drew from the
    // shared stream would shift every species placed after it. Off this one, a
    // seed that used to miss keeps every animal the draws did find exactly
    // where it had them and gains the ones they missed, which is the whole
    // delta. `fork` memoises, so a herd walking sixteen times draws sixteen
    // different positions rather than the same one sixteen times.
    const pick = this.world.rng.fork('drift-search').int(admissible.length);
    const cell = admissible[pick]!;
    // Drawn without replacement, which the colossus never needed and a herd
    // does: sixteen Ashgrazers over the Kelp Labyrinth's 636 admissible cells
    // would otherwise stack two on one point about a tenth of the time. It
    // also keeps "the map ran out of ground" an honest outcome rather than one
    // the sampler can paper over by seating a second animal on the first's
    // exact position.
    admissible[pick] = admissible[admissible.length - 1]!;
    admissible.pop();
    spawnFauna(this.world, { species, x: cell.x, y: cell.y });
    return true;
  }

  /**
   * Which Drift Health regions hold ground this species may stand on (#993).
   *
   * `breedsAnywhere` asks each region's band, but the band is per region and
   * ground is per point: an Ashgrazer needs Thermal Vein, and on the Ventfront
   * Divide every vein cell is in the middle eight regions. Worn to Failing,
   * those eight left the band open only where the Ashgrazer cannot stand, so
   * its deficit held the queue while eight Healthy regions bred nothing.
   *
   * The same 50 m grid and the same box as `searchFauna`, for the reason that
   * constant gives, and the ground tests alone: the band moves every tick and
   * `breedsAnywhere` reads it live. A region stops probing at its first hit,
   * so only regions holding none of a species' ground are walked in full:
   * 64,500 to 74,000 probes for the whole roster on each skirmish map, three
   * to four of `searchFauna`'s walks, once.
   *
   * Walked at seed time for the whole complement. A mission beat that repaints
   * ground bumps `Terrain.revision`, and the next restock walks the census
   * again, since a beat can move a vein or lift a floor under a species.
   */
  private groundRegions(species: FaunaSpecies): Uint8Array {
    const terrain = this.world.terrain;
    if (terrain.revision !== this.groundRevision) {
      this.groundCensus.clear();
      this.groundRevision = terrain.revision;
    }
    let regions = this.groundCensus.get(species);
    if (regions !== undefined) return regions;
    const drift = this.world.drift;
    regions = new Uint8Array(drift.regionCount);
    const edge = FAUNA_EDGE_MARGIN_M;
    for (let y = edge; y <= terrain.heightM - edge; y += FAUNA_SEARCH_STEP_M) {
      for (let x = edge; x <= terrain.widthM - edge; x += FAUNA_SEARCH_STEP_M) {
        const region = drift.regionIndex(x, y);
        if (regions[region] === 0 && this.faunaGroundFits(species, x, y)) regions[region] = 1;
      }
    }
    this.groundCensus.set(species, regions);
    return regions;
  }

  private addNode(
    x: number,
    y: number,
    amount?: number,
    kind = ResourceKind.Nodule,
    depthM?: number
  ): void {
    const eid = spawnResourceNode(this.world, x, y, amount, kind, depthM);
    this.nodes.push({
      id: eid,
      x,
      y,
      kind,
      depth: Position.depth[eid]!,
      initialAmount: ResourceNode.remaining[eid]!,
    });
  }

  addPlayer(slot: number, faction: Faction): void {
    this.recorder?.addPlayer(slot, faction);
    if (!this.slots.includes(slot)) this.slots.push(slot);
    this.factionBySlot.set(slot, faction);
    economyFor(this.world, slot);
    if (this.map.openingFleet === undefined) {
      this.spawnStartingBase(slot, faction);
    } else if (this.map.spawns[slot] !== undefined) {
      for (const unit of this.map.openingFleet) {
        if (unit.seat === undefined || unit.seat === slot) {
          spawnUnit(this.world, { ...unit, slot, faction });
        }
      }
      if (this.map.openingBastion === true) {
        const spawn = this.map.spawns[slot]!;
        spawnStructure(this.world, {
          kind: StructureKind.Bastion,
          slot,
          faction,
          x: spawn.x,
          y: spawn.y,
          // On the seabed, so it stands where the crater's roof rule reads it
          // from (docs/free-water-slice.md §9), not hanging at 600 m in a bowl.
          depth: this.world.terrain.floorAt(spawn.x, spawn.y),
          prebuilt: true,
        });
      }
    }
  }

  // There is deliberately no `removePlayer`. It spliced a slot out of the
  // roster with nothing recorded, and it had no caller anywhere in src/, test/
  // or the frontend — a mutating entry point outside the replay stream, kept
  // alive by nothing but the symmetry of its name against `addPlayer` (#620).
  // A slot that leaves goes through `resign`, which resolves it as an
  // elimination and is recorded; quietly dropping it from the roster is the
  // thing `resign`'s own comment explains must not happen.

  /**
   * The classic opening: a Bastion and a Foundry pre-built, a harvester
   * already rolling toward the home field, and a token escort. Everything
   * else is earned.
   */
  private spawnStartingBase(slot: number, faction: Faction): void {
    // A map's spawn list *is* its player count. A slot past the end has
    // nowhere legal to start, so it gets no base rather than one placed by
    // guesswork somewhere off the authored ground.
    const spawn = this.map.spawns[slot];
    if (spawn === undefined) return;

    const baseX = spawn.x;
    const baseY = spawn.y;

    // The escort deploys *perpendicular* to the Foundry and spreads *along*
    // it — the axis the Foundry occupies is the one with room, and the axis it
    // does not is where a hull can sit clear of both footprints.
    //
    // Derived from the authored offset rather than from which half of the map
    // the slot is in, which is what the old corner arithmetic did and what
    // stops being meaningful on a map that is not a square.
    const length = Math.hypot(spawn.foundryOffsetX, spawn.foundryOffsetY) || 1;
    const alongX = spawn.foundryOffsetX / length;
    const alongY = spawn.foundryOffsetY / length;
    let awayX = -alongY;
    let awayY = alongX;
    // ...and point that perpendicular into the map rather than at the wall.
    if (awayX * (this.map.widthM / 2 - baseX) + awayY * (this.map.heightM / 2 - baseY) < 0) {
      awayX = -awayX;
      awayY = -awayY;
    }

    spawnStructure(this.world, {
      kind: StructureKind.Bastion,
      slot,
      faction,
      x: baseX,
      y: baseY,
      prebuilt: true,
    });
    spawnStructure(this.world, {
      kind: StructureKind.Foundry,
      slot,
      faction,
      x: baseX + spawn.foundryOffsetX,
      y: baseY + spawn.foundryOffsetY,
      prebuilt: true,
    });

    // The navy's own kit, centred on the perpendicular whatever its length,
    // so a navy that opens with four hulls one day spreads them the same way.
    const escort = OPENING_ESCORT[faction];
    escort.forEach((kind, i) => {
      const along = (i - (escort.length - 1) / 2) * 180;
      spawnUnit(this.world, {
        kind,
        slot,
        faction,
        x: baseX + alongX * along + awayX * 350,
        y: baseY + alongY * along + awayY * 350,
      });
    });

    const harvester = spawnUnit(this.world, {
      kind: UnitKind.Harvester,
      slot,
      faction,
      x: baseX + awayX * 250,
      y: baseY + awayY * 250,
    });
    // Income from second zero: the harvester self-assigns the nearest field.
    Harvester.mode[harvester] = HarvestMode.ToNode;
    Harvester.idleReason[harvester] = 0;
  }

  // --- Commands ------------------------------------------------------------

  /** Commands are validated against ownership here; never trust the client. */
  private owns(slot: number, eid: number): boolean {
    // A hull in a hold is still the player's and still counts against their
    // berths, but it takes no order of its own: it is not in the water, and
    // the one thing that reaches it is its carrier's disembark
    // (docs/systems-echo.md §3; systems/carrying.ts).
    return (
      hasComponent(this.world, Owner, eid) &&
      Owner.slot[eid] === slot &&
      !hasComponent(this.world, Carried, eid) &&
      // A craft is the player's and takes no order of its own either: it is
      // flown from its carrier's deck, and the order that reaches it is the
      // attack order given to the carrier (docs/systems-combat.md §15,
      // systems/flight.ts). You order the carrier.
      !hasComponent(this.world, Craft, eid)
    );
  }

  /**
   * True when the running mission withholds `ability` from this slot.
   *
   * Always false in a skirmish, so the gates on the order methods cost one
   * null check there. The client is told which abilities are locked, and why,
   * before it can reach for them — a refusal here is the server keeping its
   * word rather than the player's first news of the rule.
   */
  private missionDenies(slot: number, ability: MissionAbility): boolean {
    return this.missionRuntime?.denies(slot, ability) === true;
  }

  /**
   * One move given to several hulls at once — the room's `move`, which names
   * every hull the player had selected. The same as `orderMove` on each, with
   * two additions. A hull sent with a mission's tender keeps the tender's pace
   * (docs/mission-sorrowgate.md §8, #1594), which only a move that knows its
   * whole party can decide. Decided once, before any of them is applied, so
   * the answer does not depend on which hull was ordered first. And a hull
   * clicked inside its own tone ring goes to hold the tone (`toneLegs`), and where that ring is a
   * stand the rest of the squad keeps clear of it (`besideStand`).
   */
  orderMoves(
    slot: number,
    eids: readonly number[],
    x: number,
    y: number,
    queued = false,
    depthM?: number,
    fixedDepth = false
  ): void {
    const pace = this.missionRuntime?.paceFor(slot, eids) ?? 0;
    const beside = fixedDepth ? null : (this.missionRuntime?.besideStand(slot, eids, x, y) ?? null);
    for (const eid of eids) {
      const own = eid === pace ? 0 : pace;
      const legs = this.toneLegs(slot, eid, x, y, queued, depthM, fixedDepth);
      if (legs === null) {
        const to = beside?.({ x: Position.x[eid]!, y: Position.y[eid]! });
        if (to === undefined) this.orderMove(slot, eid, x, y, queued, depthM, own, fixedDepth);
        // On the ground there, and not at the depth of the ground under the click.
        else {
          const floorM = Math.min(this.world.terrain.floorAt(to.x, to.y), DEPTH.MAX_M);
          this.orderMove(slot, eid, to.x, to.y, queued, floorM, own);
        }
      }
      legs?.forEach(({ x, y, dives }, i) => {
        // No deeper than an order may be, as a click there is (`onTheGround`): over the lip's 3,100 m
        // the leg was refused and the hull lay where it was (docs/mission-second-seeding.md, #2610).
        const floorM = this.world.terrain.floorAt(x, y);
        const downM = dives ? floorM - FOLLOW_FLOOR.CLEARANCE_M : floorM;
        const toM = Math.min(downM, DEPTH.MAX_M);
        this.orderMove(slot, eid, x, y, queued || i > 0, toM, own, dives);
      });
    }
  }

  /**
   * Where a click on the ground inside a hull's own tone ring sends it (`MissionRuntime.toneLegs`),
   * or null for any other click. Settled here, before the order is recorded, so a replay plays the
   * legs the hull was given and needs no rule of its own. A click into open water names a depth
   * the player chose, and is left alone.
   */
  private toneLegs(
    slot: number,
    eid: number,
    x: number,
    y: number,
    queued: boolean,
    depthM: number | undefined,
    fixedDepth: boolean
  ): ToneLeg[] | null {
    if (this.missionRuntime === null || fixedDepth || !this.owns(slot, eid)) return null;
    if (depthM === undefined || !onTheGround(this.world.terrain.floorAt(x, y), depthM)) return null;
    const from = queued ? planEnd(this.world, eid) : { x: Position.x[eid]!, y: Position.y[eid]! };
    return this.missionRuntime.toneLegs(slot, eid, x, y, from);
  }

  /**
   * Go there — and, with a depth, go there in three dimensions (#1132): a
   * click is a point in the water (docs/ui-ux.md §9), and a move onto the
   * ground follows it (docs/systems-depth.md §2). Without one the move is a
   * place alone and the hull keeps its depth, which is how the commander walks
   * and a mission's beats move.
   */
  orderMove(
    slot: number,
    eid: number,
    x: number,
    y: number,
    queued = false,
    depthM?: number,
    paceEid = 0,
    fixedDepth = false
  ): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'move',
      slot,
      unit: this.localId(eid),
      x,
      y,
      queued,
      ...(depthM === undefined ? {} : { depth: depthM }),
      ...(paceEid === 0 ? {} : { pace: this.localId(paceEid) }),
      ...(fixedDepth ? { fixedDepth: true } : {}),
    });
    // A mission may be holding this hull still — the court's tenders do not
    // move before they are loaded, and do not move at all without an escort
    // close enough to hear for them. Refused after the recording, like every
    // other refusal on this path.
    if (this.missionRuntime?.holdsMovement(slot, eid) === true) return;
    this.applyMove(slot, eid, x, y, queued, depthM, paceEid, fixedDepth);
  }

  /**
   * Attack-move (#435; docs/ui-ux.md §9): go there, and fight whatever you
   * meet on the way. The order a force advances into unheard water on.
   */
  orderAttackMove(
    slot: number,
    eid: number,
    x: number,
    y: number,
    queued = false,
    depthM?: number
  ): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'attackMove',
      slot,
      unit: this.localId(eid),
      x,
      y,
      queued,
      ...(depthM === undefined ? {} : { depth: depthM }),
    });
    if (this.missionRuntime?.holdsMovement(slot, eid) === true) return;
    if (this.missionDenies(slot, 'weapons')) {
      // Weapons struck: the order falls through to the move it can still be,
      // exactly as a refused attack does at the client (docs/ui-ux.md §7).
      this.applyMove(slot, eid, x, y, queued, depthM);
      return;
    }
    if (!this.owns(slot, eid) || !hasComponent(this.world, MoveOrder, eid)) return;
    if (!hasComponent(this.world, Weapon, eid)) {
      // A hull with nothing to fight with can only go there.
      this.applyMove(slot, eid, x, y, queued, depthM);
      return;
    }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (depthM !== undefined && !depthInMap(depthM)) return;
    x = this.world.terrain.clampXM(x);
    y = this.world.terrain.clampYM(y);

    if (queued) {
      enqueue(
        this.world,
        eid,
        depthM === undefined
          ? { kind: 'attackMove', x, y }
          : { kind: 'attackMove', x, y, depth: depthM }
      );
      return;
    }
    this.replacePlan(eid);
    MoveOrder.x[eid] = x;
    MoveOrder.y[eid] = y;
    MoveOrder.active[eid] = 1;
    Posture.engage[eid] = 1;
    Posture.engageX[eid] = x;
    Posture.engageY[eid] = y;
    Posture.hold[eid] = 0;
    Weapon.orderedTargetEid[eid] = 0;
    if (hasComponent(this.world, Harvester, eid)) {
      Harvester.mode[eid] = HarvestMode.Idle;
      Harvester.idleReason[eid] = 0;
    }
    cancelEmbark(this.world, eid);
    if (depthM !== undefined) orderDepthAt(this.world, eid, x, y, depthM);
  }

  /**
   * An unqueued order replaces the whole plan, its route with it. It is newer than the silence
   * the hull is in too, so its first dive ends that one (docs/systems-depth.md §2, #2573).
   */
  private replacePlan(eid: number): void {
    clearQueue(this.world, eid);
    this.world.paths.delete(eid);
    DepthOrder.breaksSilence[eid] = 1;
    if (hasComponent(this.world, Weapon, eid)) Weapon.onNobody[eid] = OnNobody.No;
  }

  /**
   * Stop: drop the plan, the route, the chase and the posture, and stand
   * where you are. Depth is left alone — a depth order is a commitment
   * (docs/systems-depth.md §2), and stopping the hull's course is not the
   * same decision as stopping its climb.
   */
  orderStop(slot: number, eid: number): void {
    this.recordCommand({ tick: this.world.tick, type: 'stop', slot, unit: this.localId(eid) });
    if (!this.owns(slot, eid) || !hasComponent(this.world, MoveOrder, eid)) return;
    clearQueue(this.world, eid);
    this.missionRuntime?.dropHeldRoute(eid);
    this.world.paths.delete(eid);
    MoveOrder.active[eid] = 0;
    Posture.engage[eid] = 0;
    Posture.hold[eid] = 0;
    if (hasComponent(this.world, Weapon, eid)) {
      Weapon.orderedTargetEid[eid] = 0;
      Weapon.onNobody[eid] = OnNobody.No;
    }
    if (hasComponent(this.world, Harvester, eid)) {
      Harvester.mode[eid] = HarvestMode.Idle;
      Harvester.idleReason[eid] = 0;
    }
    cancelEmbark(this.world, eid);
  }

  /**
   * Hold position: fire at what comes into range, chase nothing, go nowhere.
   * Any move order releases it. An ordered target is kept — a held hull told
   * to attack a contact shoots it if it comes close, which is the whole use.
   * So is an order on a phantom, or the two are told apart (`Weapon.onNobody`).
   */
  orderHold(slot: number, eid: number, active: boolean): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'hold',
      slot,
      unit: this.localId(eid),
      active,
    });
    if (!this.owns(slot, eid) || !hasComponent(this.world, MoveOrder, eid)) return;
    const held = Posture.hold[eid] === 1;
    Posture.hold[eid] = active ? 1 : 0;
    if (!active) {
      if (held) takeUpNobody(this.world, eid);
      return;
    }
    // It has been there by now, and that order is done. A carrier never went.
    const there = !held && MoveOrder.active[eid] === 0 && !waitsOnPhantom(this.world, eid);
    if (there && hasComponent(this.world, Weapon, eid)) Weapon.onNobody[eid] = OnNobody.No;
    clearQueue(this.world, eid);
    this.missionRuntime?.dropHeldRoute(eid);
    this.world.paths.delete(eid);
    MoveOrder.active[eid] = 0;
    Posture.engage[eid] = 0;
    if (hasComponent(this.world, Harvester, eid)) {
      Harvester.mode[eid] = HarvestMode.Idle;
      Harvester.idleReason[eid] = 0;
    }
    cancelEmbark(this.world, eid);
  }

  /**
   * A yard's rally point: where every hull it launches goes first. Only a
   * structure that produces anything takes one; the rest have nothing to
   * send. Recorded by structure, like `produce`.
   */
  setRally(slot: number, structureEid: number, x: number, y: number): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'rally',
      slot,
      structure: this.localId(structureEid),
      x,
      y,
    });
    if (!this.owns(slot, structureEid)) return;
    if (!hasComponent(this.world, Structure, structureEid)) return;
    if (PRODUCIBLE[Structure.kind[structureEid] as StructureKind] === undefined) return;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    this.world.rallies.set(structureEid, {
      x: this.world.terrain.clampXM(x),
      y: this.world.terrain.clampYM(y),
    });
  }

  /**
   * The unrecorded half of `orderMove`, for the mission runtime.
   *
   * A mission's beats are re-issued on playback, because the runtime lives
   * inside `step()` rather than beside it — so recording them as commands too
   * would apply every one of them twice, and none of these is idempotent.
   * Splitting the method is what makes that mistake unavailable: the runtime is
   * handed a sink of `apply*` and has no path to the recorder at all.
   */
  private applyMove(
    slot: number,
    eid: number,
    x: number,
    y: number,
    queued: boolean,
    depthM?: number,
    paceEid = 0,
    fixedDepth = false
  ): void {
    if (!this.owns(slot, eid) || !hasComponent(this.world, MoveOrder, eid)) return;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (fixedDepth && !fixedDepthFits(this.world, x, y, depthM)) return;
    // The depth half is refused rather than clamped, as `orderDepth` refuses
    // one, and it takes the place with it: a half-applied order is a worse
    // answer than none (`isValidClientMessage`). Unlike the place — a click
    // past the edge still says which way to go — a depth outside the map
    // names water that is not there.
    if (depthM !== undefined && !depthInMap(depthM)) return;

    // Clamped rather than rejected, unlike orderDepth. A click past the edge
    // of the map is a legible instruction — go as far that way as the water
    // goes — where a depth below the sea floor names a place that is not
    // there. Clamping here also keeps a move order from being the one way to
    // walk a hull off the map under its own power.
    // Runs after recordCommand, so a replay re-derives the clamp rather than
    // inheriting it, and the validation path is exercised on playback too.
    x = this.world.terrain.clampXM(x);
    y = this.world.terrain.clampYM(y);

    if (queued) {
      // The pace rides the leg and is bound when the queue begins it
      // (`orderQueue.ts`), so the leg under way keeps its own (#1594).
      enqueue(this.world, eid, {
        kind: 'move',
        x,
        y,
        ...(depthM === undefined ? {} : { depth: depthM }),
        ...(paceEid === 0 ? {} : { pace: paceEid }),
        ...(fixedDepth ? { fixedDepth: true } : {}),
      });
      return;
    }

    // Bound to the point, so any later order elsewhere lets it lapse without
    // being cleared (`MoveOrder`); a move with no tender runs at its own.
    MoveOrder.paceEid[eid] = paceEid;
    MoveOrder.paceX[eid] = x;
    MoveOrder.paceY[eid] = y;

    // An unqueued order replaces the whole plan, not just its current leg.
    this.replacePlan(eid);
    MoveOrder.x[eid] = x;
    MoveOrder.y[eid] = y;
    MoveOrder.active[eid] = 1;
    // A manual move overrides standing behaviour: stop chasing, stop the
    // loop, and drop the posture — a plain move is neither an attack-move
    // nor a hold.
    Posture.engage[eid] = 0;
    Posture.hold[eid] = 0;
    if (hasComponent(this.world, Weapon, eid)) Weapon.orderedTargetEid[eid] = 0;
    if (hasComponent(this.world, Harvester, eid)) {
      Harvester.mode[eid] = HarvestMode.Idle;
      // Chosen, not stalled: a move order is the player parking the hull.
      Harvester.idleReason[eid] = 0;
    }
    cancelEmbark(this.world, eid);
    // After the plan, so the floor the rule reads is the clamped point's.
    if (depthM !== undefined) orderDepthAt(this.world, eid, x, y, depthM, fixedDepth);
  }

  /**
   * Board a friendly transport — docs/systems-echo.md §3, "A hull in a hold".
   *
   * Given to the hull, not the carrier: the hull closes on its carrier and
   * boards when it gets there (systems/carrying.ts), so a Freighter can load
   * while it moves and a hull that cannot reach it never pretends to. The
   * carrier is an own entity id, never a contact handle — a player boards
   * their own hulls and nobody else's. Refused for a hull that cannot be
   * carried (a hold, a structure, a hull already aboard) and for a hold
   * with no room *now*; a hold that fills on the way refuses at the door.
   * Recorded before any of that, like every order.
   */
  orderEmbark(slot: number, eid: number, carrierEid: number): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'embark',
      slot,
      unit: this.localId(eid),
      carrier: this.localId(carrierEid),
    });
    if (this.missionRuntime?.holdsMovement(slot, eid) === true) return;
    if (!this.owns(slot, eid) || !this.owns(slot, carrierEid)) return;
    if (!canBoard(this.world, carrierEid, eid)) return;

    // Replaces the plan the way a move does: the harvest loop, the chase,
    // the posture and the queue all end, and the closing begins.
    this.replacePlan(eid);
    Posture.engage[eid] = 0;
    Posture.hold[eid] = 0;
    if (hasComponent(this.world, Weapon, eid)) Weapon.orderedTargetEid[eid] = 0;
    if (hasComponent(this.world, Harvester, eid)) {
      Harvester.mode[eid] = HarvestMode.Idle;
      Harvester.idleReason[eid] = 0;
    }
    addComponent(this.world, Embarking, eid);
    Embarking.carrier[eid] = carrierEid;
  }

  /**
   * Land a transport's whole hold around it, at its depth. Given to the
   * carrier. What lands lands with no orders — and, from an Antiphon, with
   * the Spire's grant for twenty seconds (docs/units.md). Not a movement
   * order, so a mission's movement hold does not refuse it: a held carrier
   * may still open its doors.
   */
  orderDisembark(slot: number, carrierEid: number): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'disembark',
      slot,
      unit: this.localId(carrierEid),
    });
    if (!this.owns(slot, carrierEid) || !hasComponent(this.world, Hold, carrierEid)) return;
    if (!hasComponent(this.world, Position, carrierEid)) return;
    landHold(this.world, carrierEid);
  }

  /** Attack a contact the player has actually heard, by its opaque handle. */
  orderAttackContact(slot: number, eid: number, contactHandle: number, queued = false): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'attack',
      slot,
      unit: this.localId(eid),
      contact: contactHandle,
      queued,
    });
    if (this.missionDenies(slot, 'weapons')) return;
    // The seventh path, and the one that hid the longest: an ordered target is
    // a movement order, because `combat.ts` chases one. Only an *ordered*
    // target chases — an auto-acquired one "was in range by construction" —
    // so refusing the order here leaves a held hull shooting whatever comes to
    // it while never going to look, which is the right reading of a hold: it
    // is a movement rule, and a mission that wants the guns cold has
    // `denies(slot, 'weapons')` for that. The same carve-out the chase already
    // makes for a hull holding position, which "was told to".
    //
    // Refused on this path rather than clamped in the chase, because the chase
    // is on the 60 Hz budget and this is not. Measured before the guard: a
    // Corvette the mission was still reporting as held walked 1,565 m in
    // twenty seconds on one right-click (#708).
    if (this.missionRuntime?.holdsMovement(slot, eid) === true) return;
    if (!this.owns(slot, eid) || !hasComponent(this.world, Weapon, eid)) return;
    // An attack keeps a depth of its own: it chases at the depth the hull is on
    // rather than down the seabed after its target (docs/systems-depth.md §2).
    // Before the target is resolved, not after the refusals below, so whether
    // the hull stops following says nothing about what the handle named.
    // Queued, the leg ends it as it begins (`orderQueue.ts`).
    if (!queued) leaveFloor(this.world, eid);
    const target = this.echo.entityForHandle(slot, contactHandle);
    // A phantom's handle names no entity by construction, and refusing it here
    // was the same leak, one terrain over. The Fields' whole charge for the
    // ping is that one to three of the returns are lies you cannot sort from
    // the truth (docs/systems-echo.md §3); a refusal that returns before the
    // plan is touched publishes the sort straight back to the only player who
    // was lied to, in `queuedOrders`, for nothing. So a phantom handle is
    // taken like any other and aimed at the point that slot was shown — the
    // only point an order on a lie can honestly go to. `targetAlive` declines
    // entity 0 at combat.ts, so the gun falls through to auto-acquire exactly
    // as it does for a contact that died between the resolve and the click.
    const phantom =
      target === undefined ? this.echo.resolvePhantom(slot, contactHandle) : undefined;
    // What the slot holds on the target, which is all an order on it may use.
    let shown: { x: number; y: number } | undefined;
    // Where a hull goes that has nobody to shoot there: a phantom, or a sound its mission calls the
    // player's own side's (docs/systems-combat.md §4, #2641). From Classification the shell reads the
    // click on such a sound as a move. At Bearing it is a return like any other, so the order comes,
    // and hulls sent to hear a sleeping cohort stopped at gun range and fired on it.
    let nobody: { x: number; y: number } | undefined = phantom;
    let ownSide = false;
    if (target === undefined) {
      if (phantom === undefined) return;
    } else {
      if (!hasComponent(this.world, Owner, target) || Owner.slot[target] === slot) return;
      if (!hasComponent(this.world, Health, target) || Health.hp[target]! <= 0) return;
      // docs/systems-combat.md §7: no attack order below Bearing, the torpedo
      // path's gate and for its reason — a Tier-1 smudge is reported at the
      // listener's own position, so there is nowhere honest to send the hull.
      // A handle the slot no longer resolves at all is refused the same way:
      // its target is wherever it went since, which the slot was never told
      // (#1247). Neither refusal says anything the client was not shown: it
      // holds each contact's tier, and sees a contact leave its picture.
      const solution = this.echo.firingSolution(slot, target);
      if (solution === undefined || solution.tier < ResolutionTier.Bearing) return;
      shown = solution;
      if (hasComponent(this.world, StaticEmitter, target) && StaticEmitter.place[target] !== 0) {
        nobody = solution;
        ownSide = true;
      }
    }
    // Deliberately NOT refused here when the target is ordnance with no hull to
    // shoot off. That check lives in combat.ts's `targetAlive`, because
    // refusing at the order leaks: this path returns before the plan is
    // touched, so accepting and refusing leave the player's own hull in
    // visibly different states and `queuedOrders` reports which. That answered
    // "is this a mine or a decoy?" for free, two tiers before the Echo Layer
    // is willing to say. The order is accepted like any other; the gun then
    // finds the target is not one it can engage.

    if (queued) {
      // The anchor is where the contact was *reported*, which is what the
      // player just resolved and acted on — the ghost at Tier 2, the scattered
      // bearing in the Fields — and never the truth: `queuedOrders` draws this
      // point back to the client, so anchoring at `Position` would hand a
      // player who queued an attack on a lie the one thing the lie withheld.
      // It is never refreshed afterwards, so the drawn plan cannot become a
      // live feed of an enemy position either. A handle that has outlived its
      // resolution is refused above rather than anchored at the truth, which
      // located a once-heard target on demand, re-sent for each new fix (#1247).
      if (nobody !== undefined) {
        // Its leg begins as the unqueued order below does, a move to the
        // anchor (`orderQueue.ts`, #1264).
        enqueue(this.world, eid, {
          kind: 'attack',
          x: nobody.x,
          y: nobody.y,
          target: 0,
          ...(ownSide ? { ownSide } : {}),
        });
        return;
      }
      enqueue(this.world, eid, { kind: 'attack', x: shown!.x, y: shown!.y, target: target! });
      return;
    }
    this.replacePlan(eid);
    cancelEmbark(this.world, eid);
    // A real ordered target is chased: combat.ts moves the hull to where its
    // slot was last shown the target, every tick it is out of range. A hull
    // that simply stood still would be the same tell in another field, so
    // the order becomes what it looks like from the outside — go to where
    // the contact was reported. It gets there and finds water.
    if (nobody !== undefined) goToNobody(this.world, eid, nobody, ownSide);
    else orderTarget(eid, target!, shown!.x, shown!.y, true);
  }

  /**
   * Launch a torpedo at a contact the player has heard.
   *
   * By opaque handle, exactly like `orderAttackContact`, and for the same
   * reason: the handle is the proof that this slot resolved this emitter. A
   * client cannot guess its way to a firing solution on something it never
   * detected, which is the whole of the acoustic fog of war applied to the
   * weapon that would most reward cheating it.
   *
   * Returns the ordnance entity, or 0 when the shot is refused — the room
   * ignores the result, the tests do not.
   */
  orderLaunchTorpedo(slot: number, eid: number, contactHandle: number): number {
    this.recordCommand({
      tick: this.world.tick,
      type: 'torpedo',
      slot,
      unit: this.localId(eid),
      contact: contactHandle,
    });
    if (this.missionDenies(slot, 'torpedoes')) return 0;
    if (!this.owns(slot, eid) || !hasComponent(this.world, Magazine, eid)) return 0;
    const target = this.echo.entityForHandle(slot, contactHandle);
    // A phantom is launched at, and the fish is spent — docs/systems-echo.md
    // §3. Refusing it kept the *cheap* half of the leak `orderAttackContact`
    // closed and left the expensive half open: `Magazine.torpedoes` is
    // published back to its owner in the own-unit payload, so a count that
    // moved on a true return and not on a lie sorted the two with certainty,
    // at one fish per return probed. A difference in price, not in kind. The
    // shot goes to the point the slot was shown, which is the only point an
    // order on a lie can honestly go to, and the seeker finds water there.
    const phantom =
      target === undefined ? this.echo.resolvePhantom(slot, contactHandle) : undefined;
    if (target === undefined) {
      if (phantom === undefined) return 0;
      // Straight to the launch, and deliberately past the tier gate below: a
      // phantom is Tier 4 by construction (a ping resolves everything it
      // touches to Track), so the gate would pass it anyway and asking would
      // only invent a way for it to answer differently. `launchTorpedo` still
      // decides the rest — an empty magazine and a cone-locked tube refuse a
      // lie exactly as they refuse a truth.
      return launchTorpedo(this.world, eid, phantom.x, phantom.y);
    }
    if (!hasComponent(this.world, Owner, target) || Owner.slot[target] === slot) return 0;
    if (!hasComponent(this.world, Health, target) || Health.hp[target]! <= 0) return 0;

    // docs/systems-combat.md §7 — resolution tier is the firing solution.
    //
    // Below Tier 2 there is no launch: a Tier-1 contact is a directionless
    // smudge reported at the *listener's* own position, so a torpedo aimed at
    // it would be aimed at your own hull. The gate is not a balance choice, it
    // is the only honest reading of what the player was told.
    //
    // At Tier 2 the aim point is the blurred ghost, which lies by up to 15% of
    // range. The torpedo swims at the lie and the seeker has the run to find
    // the truth. At Tier 3 and above the solution is exact.
    const solution = this.echo.firingSolution(slot, target);
    if (solution === undefined || solution.tier < ResolutionTier.Bearing) return 0;

    return launchTorpedo(this.world, eid, solution.x, solution.y);
  }

  /**
   * Drop a noisemaker — docs/systems-combat.md §5.
   *
   * No target and no handle, unlike a launch: a decoy is a reflex, aimed at
   * nothing and thrown behind you. It needs no information gate for the same
   * reason, since it reveals only where you already were.
   *
   * Returns the decoy entity, or 0 when the suite is still cold.
   */
  deployNoisemaker(slot: number, eid: number): number {
    this.recordCommand({
      tick: this.world.tick,
      type: 'noisemaker',
      slot,
      unit: this.localId(eid),
    });
    if (this.missionDenies(slot, 'noisemakers')) return 0;
    if (!this.owns(slot, eid)) return 0;
    return deployNoisemaker(this.world, eid);
  }

  /**
   * Lay one decoy from a hull's magazine — the screen, not the countermeasure
   * (docs/systems-combat.md §5, "A screen, laid").
   *
   * Behind the same mission lock as the countermeasure, and deliberately: a
   * mission that has taken a player's decoys away has taken the emitter away,
   * and the second order is the same emitter used differently.
   *
   * Returns the decoy, or 0 when the magazine is empty or the interval is
   * still running.
   */
  layDecoy(slot: number, eid: number): number {
    this.recordCommand({
      tick: this.world.tick,
      type: 'layDecoy',
      slot,
      unit: this.localId(eid),
    });
    if (this.missionDenies(slot, 'noisemakers')) return 0;
    if (!this.owns(slot, eid)) return 0;
    return layDecoy(this.world, eid);
  }

  /**
   * Lay a mine at the hull's own position — docs/systems-combat.md §6.
   *
   * No target and no handle, like a decoy: a mine is aimed at nobody. What it
   * costs is the ten seconds of construction-grade noise the laying hull pays
   * while it arms, which is the counter-play the doc asks for — you cannot see
   * a minefield, but you can hear one being built.
   *
   * Returns the mine entity, or 0 when the player is at their cap or the hull
   * is still laying the last one.
   */
  layMine(slot: number, eid: number): number {
    this.recordCommand({
      tick: this.world.tick,
      type: 'mine',
      slot,
      unit: this.localId(eid),
    });
    if (this.missionDenies(slot, 'mines')) return 0;
    if (!this.owns(slot, eid)) return 0;
    return layMine(this.world, eid, mineCapFor(this.factionOf(slot)));
  }

  /**
   * Drop a depth charge set to detonate at `depthM` — docs/systems-combat.md §8.
   *
   * A depth and no target: you are bombing water, not a contact, so there is
   * nothing to have resolved first. The information gate arrives sideways
   * instead — a contact's depth is only sent at Tier 3 and above, so a
   * commander who has not classified what is under them is guessing at the one
   * number the weapon needs.
   *
   * The depth is refused rather than clamped when it names water that is not
   * there, matching `orderDepth`: a client asking for the impossible is told
   * no, not quietly given something else.
   */
  orderDepthCharge(slot: number, eid: number, depthM: number): number {
    this.recordCommand({
      tick: this.world.tick,
      type: 'depthcharge',
      slot,
      unit: this.localId(eid),
      depth: depthM,
    });
    if (this.missionDenies(slot, 'depthCharges')) return 0;
    if (!this.owns(slot, eid)) return 0;
    if (!Number.isFinite(depthM)) return 0;
    if (depthM < DEPTH.MIN_M || depthM > DEPTH.MAX_M) return 0;
    // It must cross a band. §8 calls this "a pattern dropped (or floated) into
    // the band above or below", and the fall is the weapon's entire cost — the
    // defender hears it coming and has that time to move.
    //
    // Without this a charge set to the launcher's own depth arrived on the tick
    // it was dropped: `blast` skips the owner's own slot, so it was a free,
    // instant, uncounterable 200-damage area attack centred on a hull that
    // could not be hurt by it. Refused rather than clamped, matching orderDepth.
    if (depthBandFor(depthM) === depthBandFor(Position.depth[eid]!)) return 0;
    // And it must arrive. A charge carries its dropper's rating (§8), so one
    // set past that rating imploded on the way, having spent the rack, the
    // launch burst and Silent Running on nothing (#1268). `Pressure.rating`
    // counts a bought refit and not a rented aura, which is what the charge
    // itself carries (`dropDepthCharge`).
    if (!depthChargeCarries(Pressure.rating[eid]!, Position.depth[eid]!, depthM)) return 0;
    return dropDepthCharge(this.world, eid, depthM);
  }

  /** Send a harvester to a specific nodule field. */
  orderHarvest(slot: number, eid: number, nodeEid: number, queued = false): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'harvest',
      slot,
      unit: this.localId(eid),
      node: this.localId(nodeEid),
      queued,
    });
    // A harvest order is a movement order wearing an economy's clothes: it
    // walks the hull to the field. So the same hold refuses it, and this was
    // the one movement path that did not check — the hole that made the rule
    // porous rather than merely late. `harvestSystem` re-asserts `MoveOrder`
    // every tick at 60 Hz while `applyMovementHolds` clamps at 5, so a held
    // hull given a harvest order was not walked twelve ticks and stopped, it
    // was walked for good: measured at 659 m in twenty seconds on a *Shift
    // Change* barge that the mission still reported as held (#708). Every
    // held hull in that mission is a Harvester carrying the crew the whole
    // mission is about, so the clock its bells keep was optional.
    if (this.missionRuntime?.holdsMovement(slot, eid) === true) return;
    if (!this.owns(slot, eid) || !hasComponent(this.world, Harvester, eid)) return;
    if (!hasComponent(this.world, ResourceNode, nodeEid)) return;

    if (queued) {
      enqueue(this.world, eid, {
        kind: 'harvest',
        x: Position.x[nodeEid]!,
        y: Position.y[nodeEid]!,
        node: nodeEid,
      });
      return;
    }
    this.replacePlan(eid);
    Harvester.nodeEid[eid] = nodeEid;
    Harvester.mode[eid] = HarvestMode.ToNode;
    Harvester.idleReason[eid] = 0;
    cancelEmbark(this.world, eid);
    // The loop orders its own descents and climbs from here
    // (docs/systems-depth.md §2; `systems/harvest.ts`).
    leaveFloor(this.world, eid);
  }

  /** docs/economy.md §3 — how loud am I willing to be paid. */
  setThrottle(slot: number, eid: number, throttle: HarvestThrottle): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'throttle',
      slot,
      unit: this.localId(eid),
      throttle,
    });
    if (!this.owns(slot, eid) || !hasComponent(this.world, Harvester, eid)) return;
    if (!(throttle in HarvestThrottle)) return;
    Harvester.throttle[eid] = throttle;
  }

  setSilentRunning(slot: number, eid: number, active: boolean): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'silent',
      slot,
      unit: this.localId(eid),
      active,
    });
    this.applySilent(slot, eid, active);
  }

  /** The unrecorded half of `setSilentRunning` — see `applyMove`. */
  private applySilent(slot: number, eid: number, active: boolean): void {
    if (!this.owns(slot, eid) || !hasComponent(this.world, SilentRunning, eid)) return;
    SilentRunning.active[eid] = active ? 1 : 0;
    if (!active) return;
    // Exclusive postures (docs/systems-echo.md §6): a hull told to run silent
    // is being told to run.
    EngineOff.active[eid] = 0;
    keepSilence(this.world, eid);
  }

  /** Cut or restart the drive. docs/systems-echo.md §6, "Engine off". */
  setEngineOff(slot: number, eid: number, active: boolean): void {
    this.recordCommand({
      tick: this.world.tick,
      type: 'engineOff',
      slot,
      unit: this.localId(eid),
      active,
    });
    this.applyEngineOff(slot, eid, active);
  }

  /** The unrecorded half of `setEngineOff` — see `applyMove`. */
  private applyEngineOff(slot: number, eid: number, active: boolean): void {
    if (!this.owns(slot, eid) || !hasComponent(this.world, EngineOff, eid)) return;
    // The third posture displaces the second rather than stacking with it.
    //
    // The move order is deliberately **kept**. Movement multiplies the hull's
    // speed by its `glideSpeedFraction`, which is zero for everything but the
    // Glider, so an ordinary hull stops dead without the order having to be
    // torn up — and restarting its drive resumes the course it was on, which
    // is what a player who cut the engine to listen expects. Dropping the
    // order here would also have left the one hull built to coast with nothing
    // to coast along, which is how it was found.
    EngineOff.active[eid] = active ? 1 : 0;
    if (active) SilentRunning.active[eid] = 0;
  }

  /**
   * Order a depth change. docs/systems-depth.md §2.
   *
   * Deliberately absent: any check that the unit is *rated* for the depth it
   * is being sent to. Renting depth you cannot survive is the mechanic — the
   * pressure system bills for it — so the order is accepted and the hull pays.
   *
   * Returns false when the order is refused, so the caller can tell "rejected"
   * from "accepted"; the room ignores the result, but the tests do not.
   */
  orderDepth(slot: number, eid: number, depthM: number): boolean {
    this.recordCommand({
      tick: this.world.tick,
      type: 'depth',
      slot,
      unit: this.localId(eid),
      depth: depthM,
    });
    // The same hold as `orderMove`. Without it the vertical half of the route
    // is flyable while the tender is still being loaded and with no escort in
    // range — and the run north is a climb, so that is most of the journey.
    if (this.missionRuntime?.holdsMovement(slot, eid) === true) return false;
    return this.applyDepth(slot, eid, depthM);
  }

  /** Resolve against the server's target so rapid presses cannot lose an offset. */
  offsetDepth(slot: number, eid: number, metres: number): boolean {
    // Refuse before recording when no owned, finite absolute target can be resolved.
    if (!this.owns(slot, eid) || !hasComponent(this.world, DepthOrder, eid)) return false;
    if (!Number.isFinite(metres)) return false;
    const from = DepthOrder.active[eid] ? DepthOrder.targetM[eid]! : Position.depth[eid]!;
    return this.orderDepth(slot, eid, Math.max(DEPTH.MIN_M, Math.min(DEPTH.MAX_M, from + metres)));
  }

  /** The unrecorded half of `orderDepth` — see `applyMove`. */
  private applyDepth(slot: number, eid: number, depthM: number): boolean {
    if (!this.owns(slot, eid) || !hasComponent(this.world, DepthOrder, eid)) return false;
    // Rejected rather than clamped: a client asking for the impossible is told
    // no, instead of quietly being given something it did not ask for.
    if (!depthInMap(depthM)) return false;
    // A depth alone ends floor-following, as a move into open water does: the
    // newer instruction is the player's current mind (docs/systems-depth.md §2).
    DepthOrder.breaksSilence[eid] = 1;
    setDepthTarget(this.world, eid, depthM);
    return true;
  }

  /** The big red button. docs/systems-echo.md §5. */
  activeSonar(slot: number, eid: number): void {
    this.recordCommand({ tick: this.world.tick, type: 'ping', slot, unit: this.localId(eid) });
    // A mission may withhold the array entirely (docs/campaign.md §10 withholds
    // active sonar until mission 3). Refused after the recording, like every
    // other refusal on this path, so a build that later stops refusing shows up
    // as a replay divergence rather than as silence.
    if (this.missionDenies(slot, 'activeSonar')) return;
    this.applyPing(slot, eid);
  }

  /**
   * The commander's one authored act — docs/characters.md's *Commander
   * ability*, and the first thing in this file a mission *grants* rather than
   * withholds.
   *
   * Recorded like every other order and before every refusal, on this path's
   * standing rule: a build that later stops refusing shows up as a replay
   * divergence rather than as silence. The refusals themselves are the
   * runtime's — there is one of these per match, and whether it has been spent
   * is mission state, not the room's.
   *
   * Takes no unit, unlike every order above it. An act is the commander's and
   * not a hull's: `MissionCommanderAbility` measures its radius from an
   * authored point, so there is nothing here for a selection to name.
   */
  commanderAbility(slot: number): boolean {
    this.recordCommand({ tick: this.world.tick, type: 'ability', slot });
    return this.missionRuntime?.fireAbility(slot) === true;
  }

  /**
   * Seed a structure with the Blight's strain — docs/units.md, the Blight.
   *
   * By handle, like a torpedo launch: the handle is the proof this slot
   * resolved this structure. Unlike a launch there is no tier floor beyond
   * having a handle at all, because the weapon needs no firing solution — you
   * are touching a wall, not leading a moving target.
   *
   * Returns false when the target is not a structure, is out of reach, already
   * carries a strain, or the seeder is still cold.
   */
  seedSpore(slot: number, eid: number, contactHandle: number): boolean {
    this.recordCommand({
      tick: this.world.tick,
      type: 'seedSpore',
      slot,
      unit: this.localId(eid),
      contact: contactHandle,
    });
    if (!this.owns(slot, eid) || !hasComponent(this.world, Unit, eid)) return false;
    if (statsFor(Unit.kind[eid] as UnitKind).kind !== UnitKind.Blight) return false;
    if (!hasComponent(this.world, Seeder, eid) || Seeder.cooldownS[eid]! > 0) return false;

    const target = this.echo.entityForHandle(slot, contactHandle);
    if (target === undefined) return false;
    if (!hasComponent(this.world, Structure, target)) return false;
    if (Owner.slot[target] === slot) return false;
    if (!hasComponent(this.world, Health, target) || Health.hp[target]! <= 0) return false;

    const reach = HULL_EFFECTS.BLIGHT.RANGE_M;
    const dx = Position.x[target]! - Position.x[eid]!;
    const dy = Position.y[target]! - Position.y[eid]!;
    if (dx * dx + dy * dy > reach * reach) return false;

    if (!seedSpore(this.world, target, slot)) return false;
    Seeder.cooldownS[eid] = HULL_EFFECTS.BLIGHT.COOLDOWN_S;
    return true;
  }

  /**
   * Sing — docs/units.md, the Lure. The Drift is called to where the hull is
   * standing, which is why there is nothing to name and nothing to resolve.
   *
   * Returns false while the hull is still cold or already singing.
   */
  sing(slot: number, eid: number): boolean {
    this.recordCommand({ tick: this.world.tick, type: 'sing', slot, unit: this.localId(eid) });
    if (!this.owns(slot, eid)) return false;
    return startSong(this.world, eid);
  }

  /**
   * Sow — docs/systems-flora.md §2. The bed the hull is standing in, which is
   * why there is nothing to name and nothing to resolve.
   *
   * Returns false when the hull is not a live Commune hull, neither silent nor
   * engine-off, over a standing bed, or is already sowing. Refusal is silent, like the Lure's:
   * the client learns the answer from the hull's own SIG a tick later.
   */
  sow(slot: number, eid: number): boolean {
    this.recordCommand({ tick: this.world.tick, type: 'sow', slot, unit: this.localId(eid) });
    if (!this.owns(slot, eid)) return false;
    return startSowing(this.world, eid);
  }

  /** The unrecorded half of `activeSonar` — see `applyMove`. */
  private applyPing(slot: number, eid: number): void {
    if (!this.owns(slot, eid) || !hasComponent(this.world, Unit, eid)) return;
    if (!hasComponent(this.world, ActivePing, eid)) {
      addComponent(this.world, ActivePing, eid);
    }
    ActivePing.remainingS[eid] = ACTIVE_SONAR.REVEAL_DURATION_S;
    ActivePing.emitterSig[eid] = ACTIVE_SONAR.EMITTER_SIG;
    ActivePing.revealRadiusM[eid] = ACTIVE_SONAR.REVEAL_RADIUS_M;
    raiseSelfEvent(this.world, { kind: SelfEventKind.Ping, eid });
    // Pinging breaks silence by definition — and a hull cannot ping with its
    // drive cut either: transmitting is the loudest thing a picket does, and
    // the posture below silence is the one where it is doing nothing at all.
    SilentRunning.active[eid] = 0;
    EngineOff.active[eid] = 0;
  }

  /**
   * Commission a structure. Placement is C&C base-creep: the site must fall
   * within build radius of something the player already owns, and clear of
   * every existing footprint and nodule field.
   */
  build(slot: number, kind: StructureKind, x: number, y: number): boolean {
    this.recordCommand({ tick: this.world.tick, type: 'build', slot, kind, x, y });
    // A mission with no economy refuses this outright rather than leaving the
    // cost check to do it by accident. The difference matters: refused-on-cost
    // is a number that could change, and a mission that handed the player a
    // stockpile for some other reason would quietly let them build a refinery
    // in the middle of somebody else's court.
    if (this.missionDenies(slot, 'construction')) return false;
    // The kind is a number a client chose, and `structureStatsFor` is a plain
    // record index — so this is the range check every other enum off the wire
    // already has (`setThrottle`'s `in HarvestThrottle`, the lobby's
    // `FACTION_ORDER.includes`), and the one place that needs it. Without it
    // the dereference below threw a TypeError out of an unwrapped Colyseus
    // handler, which the default process hook turns into an exit — one message
    // ending every match on the box.
    if (!isStructureKind(kind)) return false;
    const stats = structureStatsFor(kind);
    if (!stats.constructible) return false;
    // Faction signature structures are exactly that — another navy's order
    // for one is rejected server-side no matter what the client asked.
    if (stats.faction !== undefined && stats.faction !== this.factionOf(slot)) return false;
    // A mission that withholds the base leaves the navy's own structure, and nothing else
    // (docs/mission-standing-wave.md §3, #2657).
    if (stats.faction === undefined && this.missionDenies(slot, 'base')) return false;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;

    const economy = economyFor(this.world, slot);
    // Three accounts, one answer (economy.ts). Crystal-locked structures are
    // the faction signatures — the upper tech tier the deep pays for
    // (docs/economy.md §2) — and one priced in Biomass is refused on that
    // account the same way, by the function the bar greys its button with.
    const price = priceOf(stats);
    if (!affords(economy, price)) return false;

    // Everything its own commander can know against the site, by the rule the
    // client words (shared, `siteRefusal`): the chart's edge, ground that does
    // not admit it, the one biome a vent tap works on, the build radius, a
    // field or a structure of theirs in the way, and the mission's own rules.
    //
    // A structure cannot rise the way a hull can, so ground that does not admit
    // it at its working depth is a refusal rather than a detour. Authored maps
    // are held to this by maps.test.ts; this is the same rule for the
    // structures a player puts down mid-match.
    const { terrain } = this.world;
    const works = this.missionRuntime?.definition.works;
    const at = (eid: number) => ({ x: Position.x[eid]!, y: Position.y[eid]! });
    const placed = [...this.structureOwners(this.world)];
    const refusal = siteRefusal({
      kind,
      x,
      y,
      chart: {
        widthM: terrain.widthM,
        heightM: terrain.heightM,
        biome: terrain.biomeAt(x, y),
        admits: terrain.admits(x, y, CONSTRUCTION.WORKING_DEPTH_M),
      },
      // Only a mission asks for a hull beside the site, and a skirmish has hundreds.
      hulls:
        works?.hullRadiusM === undefined
          ? []
          : [...this.unitOwners(this.world)]
              .filter((eid) => Owner.slot[eid] === slot && Health.hp[eid]! > 0)
              .map(at),
      structures: placed
        .filter((eid) => Owner.slot[eid] === slot)
        .map((eid) => ({ ...at(eid), kind: Structure.kind[eid] as StructureKind })),
      nodes: this.nodes.filter((node) => hasComponent(this.world, ResourceNode, node.id)),
      works: this.missionRuntime ? worksRuleOf(this.missionRuntime.definition) : undefined,
    });
    if (refusal !== null) return false;

    // And what only the server knows: somebody else's structure in the way. Refused without a
    // word, because the word would be a fix on it (`isValidClientMessage`, wire.ts).
    for (const eid of placed) {
      if (Owner.slot[eid] === slot) continue;
      const d = Math.hypot(Position.x[eid]! - x, Position.y[eid]! - y);
      const otherRadius = structureStatsFor(Structure.kind[eid] as StructureKind).radiusM;
      if (d < stats.radiusM + otherRadius + CONSTRUCTION.CLEARANCE_M) return false;
    }

    charge(economy, price);
    spawnStructure(this.world, {
      kind,
      slot,
      faction: this.factionOf(slot),
      x,
      y,
      // On the floor where it is placed, when the mission says so, rather
      // than at the working depth every skirmish structure sits at. Not a
      // global change, and the reason is the thermocline: the three skirmish
      // maps seat every structure at 600 m over floors of 1,400–2,900 m with
      // the layer between, so a structure that sat on its floor there would
      // cross the duct and re-price every pair in every match. A mission whose
      // ground is all below the layer says so and gets ground-seated works.
      ...(works?.onFloor === true ? { depth: this.world.terrain.floorAt(x, y) } : {}),
    });
    return true;
  }

  /** Queue a unit at a production structure. Cost is paid on enqueue. */
  produce(slot: number, structureEid: number, kind: UnitKind): boolean {
    this.recordCommand({
      tick: this.world.tick,
      type: 'produce',
      slot,
      structure: this.localId(structureEid),
      kind,
    });
    // The same lock as `build`: a mission that has taken construction away has
    // taken hull production with it. The Prologue owns no yard to produce from,
    // so this is belt to that brace — and it is the brace that would matter the
    // day a mission lends the player a Foundry it does not want used.
    if (this.missionDenies(slot, 'construction') || this.missionDenies(slot, 'base')) return false;
    if (!this.owns(slot, structureEid)) return false;
    if (!hasComponent(this.world, Structure, structureEid)) return false;
    if (hasComponent(this.world, UnderConstruction, structureEid)) return false;
    const allowed = PRODUCIBLE[Structure.kind[structureEid] as StructureKind];
    if (allowed === undefined || !allowed.includes(kind)) return false;
    // ...and the faction half of the same question. A hull that is one navy's
    // is refused to the other three server-side, exactly as a signature
    // structure is above — the command bar greys the button, and this is what
    // makes the greying true rather than decorative.
    if (!unitAvailableTo(kind, this.factionOf(slot))) return false;

    const economy = economyFor(this.world, slot);
    const stats = statsFor(kind);
    let line = this.world.production.get(structureEid);
    if (line === undefined) {
      line = { queue: [], remainingS: 0 };
      this.world.production.set(structureEid, line);
    }
    if (line.queue.length >= MAX_QUEUE_LENGTH) return false;
    // The berths (docs/economy.md §10), before the price: a hull the base has
    // no crew for is refused whatever the stockpile says, and it is refused
    // at the queue, because that is when the crew is called up. Same path as
    // the price so the command bar's greying is true rather than decorative.
    const berths = this.berthsFor(slot);
    if (berths.used + stats.berths > berths.granted) return false;
    // All three accounts on the one path the shell prices from (economy.ts):
    // a hull short in Biomass alone is refused here exactly as one short in
    // Nodules is, and the button that showed it greyed showed the same sum.
    const price = priceOf(stats);
    if (!affords(economy, price)) return false;

    charge(economy, price);
    line.queue.push(kind);
    if (line.queue.length === 1) line.remainingS = stats.buildTimeS;
    return true;
  }

  /**
   * Buy a fleet-wide refit (docs/systems-progression.md §2).
   *
   * The same shape as `produce`, because it is the same yard-time: the price
   * is paid on purchase through the same three accounts, and the line is
   * taken for the duration. What differs is what comes off it — nothing.
   * "A navy refitting is audibly refitting, and a navy refitting is a navy
   * *not* building its second hull."
   *
   * The Knights are the carve-out §2 writes into the table itself: their
   * Pressure Refit has no Nodules and no line time, so it has no line. It is
   * struck at the Bastion instead, and it is *sounded* — an instant refit
   * that emitted nothing would be the quiet tech-up §1's rule 1 forbids.
   */
  refit(slot: number, structureEid: number, kind: RefitKind): boolean {
    this.recordCommand({
      tick: this.world.tick,
      type: 'refit',
      slot,
      structure: this.localId(structureEid),
      kind,
    });
    // A mission that has taken construction away has taken the upgrade with
    // it, for `produce`'s reason: a yard the mission lent the player is not a
    // yard the player may tech on.
    if (this.missionDenies(slot, 'construction') || this.missionDenies(slot, 'base')) return false;
    if (!this.owns(slot, structureEid)) return false;
    if (!hasComponent(this.world, Structure, structureEid)) return false;
    if (hasComponent(this.world, UnderConstruction, structureEid)) return false;

    const faction = this.factionOf(slot);
    if (!refitOfferedTo(kind, faction)) return false;
    if (this.world.refits.get(slot)?.has(kind) === true) return false;
    // Once each across lines as well as across time (§2: "five, fleet-wide,
    // once each"). A second Slipway buys a second line, never a second copy of
    // the refit the first is running: without this the second yard took the
    // price, and its grant found the refit already owned and granted nothing.
    for (const [line, running] of this.world.production) {
      if (running.refit?.kind === kind && Owner.slot[line] === slot) return false;
    }
    // The yard §2 names for this refit and this navy, and no other — the
    // Slipway's line for every refit but one, and the Bastion for the Order's
    // Pressure Refit, whose purchase is a chord rather than a shift. The
    // Order's other four are "standard on the line", so they are asked of the
    // refit and not of the navy alone.
    const terms = refitTermsFor(kind, faction);
    if (Structure.kind[structureEid] !== terms.boughtAt) return false;

    const economy = economyFor(this.world, slot);
    const price = refitPriceFor(kind, faction);
    if (!affords(economy, price)) return false;

    const lineS = refitLineTimeS(kind, faction);
    if (lineS <= 0) {
      // Instant, and announced. The strike is written as a spike over the
      // structure's own idle figure so the doc's 80 is what the map actually
      // hears, whatever the Bastion's hum is tuned to.
      charge(economy, price);
      grantRefit(this.world, slot, kind);
      const sounding = terms.sounding;
      if (sounding !== undefined) {
        const idle = structureStatsFor(Structure.kind[structureEid] as StructureKind).sigIdle;
        Acoustic.spikeAmount[structureEid] = Math.max(0, sounding.sig - idle);
        Acoustic.spikeRemainingS[structureEid] = sounding.seconds;
      }
      return true;
    }

    let line = this.world.production.get(structureEid);
    if (line === undefined) {
      line = { queue: [], remainingS: 0 };
      this.world.production.set(structureEid, line);
    }
    // One refit at a time on one line. A second Slipway buys a second line,
    // not a discount — which is §2's own sentence, and falls out of the state
    // being per structure rather than per navy.
    if (line.refit !== undefined) return false;

    charge(economy, price);
    line.refit = { kind, remainingS: lineS, totalS: lineS };
    return true;
  }

  /**
   * The commander's berths (docs/economy.md §10): what the standing base
   * grants against what is afloat and queued.
   *
   * Recounted from the world every time rather than kept as a running
   * total, so a Foundry that dies takes its grant with it on the tick it
   * dies and a hull that dies frees its berths the same way — the two
   * events that a cached count would have to be told about, and the two a
   * mission beat can cause without going through any command path.
   */
  berthsFor(slot: number): BerthReport {
    let granted = 0;
    const yards = this.structureOwners(this.world);
    for (let i = 0; i < yards.length; i++) {
      const eid = yards[i]!;
      if (Owner.slot[eid] !== slot || Health.hp[eid]! <= 0) continue;
      if (hasComponent(this.world, UnderConstruction, eid)) continue;
      const kind = Structure.kind[eid] as StructureKind;
      if (kind === StructureKind.Bastion) granted += BERTHS.BASTION;
      else if (kind === StructureKind.Foundry) granted += BERTHS.FOUNDRY;
      else if (kind === StructureKind.Slipway) granted += BERTHS.SLIPWAY;
    }
    granted = Math.min(BERTHS.CEILING, granted);

    let used = 0;
    const hulls = this.unitOwners(this.world);
    for (let i = 0; i < hulls.length; i++) {
      const eid = hulls[i]!;
      if (Owner.slot[eid] !== slot || Health.hp[eid]! <= 0) continue;
      used += statsFor(Unit.kind[eid] as UnitKind).berths;
    }
    // Queued hulls count from the moment the keel is laid.
    for (const [eid, line] of this.world.production) {
      if (Owner.slot[eid] !== slot) continue;
      for (const kind of line.queue) used += statsFor(kind).berths;
    }
    return { used, granted };
  }

  private factionOf(slot: number): Faction {
    const seated = this.factionBySlot.get(slot);
    if (seated !== undefined) return seated;
    // A slot the mission runtime seated rather than a player: any surviving
    // entity of the slot knows its faction, and the Bastion always exists
    // while the player does.
    const owned = this.owners(this.world);
    for (let i = 0; i < owned.length; i++) {
      const eid = owned[i]!;
      if (Owner.slot[eid] === slot) return Owner.faction[eid] as Faction;
    }
    return Faction.Bathyarch;
  }

  /**
   * A query's entities in spawn order, in a scratch array this match owns.
   * Sorting a few hundred ids is microseconds; the `maxEid` walk it replaces
   * touched every id ever allocated, twice, per slot, per pass.
   *
   * Spawn order is the match-local id's, not the raw id's (#1279). The two
   * agree on fresh ids, but a match seated on ids a disposed one handed back
   * gets them in whatever order they were freed, and the snapshot lists its
   * hulls in that order: a commander taking the first yard that fits queued at
   * a different one than the same match on fresh ids.
   */
  private inSpawnOrder(entities: ArrayLike<number>): number[] {
    const out = this.spawnOrderScratch;
    out.length = entities.length;
    for (let i = 0; i < entities.length; i++) out[i] = entities[i]!;
    out.sort((a, b) => compareSpawnOrder(this.world, a, b));
    return out;
  }

  // --- Loop ----------------------------------------------------------------

  /**
   * Advance the simulation by `deltaMs` of wall-clock time.
   * Returns per-slot snapshots on ticks where the Echo Layer ran, otherwise null.
   */
  update(deltaMs: number): Map<number, EchoSnapshot> | null {
    if (this.disposed) return null;
    this.accumulator += deltaMs / 1000;
    this.pendingSnapshots = null;

    let steps = 0;
    while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_UPDATE) {
      this.step();
      this.accumulator -= FIXED_DT;
      steps++;
    }
    if (steps === MAX_STEPS_PER_UPDATE) {
      // Drop the backlog rather than trying to make it up later.
      this.accumulator = 0;
    }

    // Whatever the steps resolved on their way past an Echo tick. Null when
    // this update did not cross one, which is what the room uses to decide
    // there is nothing new to send.
    return this.pendingSnapshots;
  }

  /**
   * Advance exactly one fixed step.
   *
   * Public for replay playback, which drives the simulation by tick rather
   * than by wall-clock — feeding it deltaMs would reintroduce the very
   * timing dependence a replay exists to eliminate.
   */
  stepOnce(): void {
    this.step();
  }

  private step(): void {
    // Wall-clock only, and deliberately never mixed into the state hash: the
    // simulation must not be able to notice how long it took to run.
    const stepStarted = performance.now();
    // The counted budget's other half, and unlike the clock it is the same on
    // every machine. Zeroed here so a system may only ever add to it.
    resetStepWork(this.world.stepWork);
    this.recorder?.maybeCheckpoint(this.world.tick, () => hashWorld(this.world));
    this.destroyedScratch.length = 0;
    this.world.environmentalDeaths.clear();
    this.world.lossCauses.clear();
    // The siege floor is rebuilt from scratch every step, like every other
    // derived acoustic state: combat writes it for a hull that is engaged and
    // `siegeSystem` for one that is singing, both before the SIG pass reads it.
    // Cleared *here* rather than after that read, because a hull that stopped
    // cutting must be quiet on the very next tick — a floor that latched would
    // leave a Furnace at 75 for the rest of the match.
    this.world.siegeWorkSig.clear();
    harvestSystem(this.world);
    combatSystem(this.world, this.destroyedScratch);
    const physicsStarted = performance.now();
    movementSystem(this.world);
    // The vertical axis, right beside the horizontal one — and necessarily
    // before acoustics (which prices the descent) and pressure (which bills
    // for where the hull has just arrived).
    depthSystem(this.world);
    // After movement and depth, before anything reads positions: separation
    // is a correction to where hulls ended up, and detection must see the
    // corrected picture rather than a stack that no longer exists.
    separationSystem(this.world);
    // Ordnance last of the movers, so a fuse checks against where hulls
    // actually finished the tick rather than where they started it. A torpedo
    // that detonated on a position its target had already left would be the
    // one weapon in the game you could outrun by a single frame.
    ordnanceSystem(this.world, this.destroyedScratch);
    const physicsCost = performance.now() - physicsStarted;
    if (physicsCost > this.worstPhysicsMs) this.worstPhysicsMs = physicsCost;
    // After the systems that can finish an order: a unit that arrived this
    // tick starts its next leg on the next one.
    orderQueueSystem(this.world);
    constructionSystem(this.world);
    productionSystem(this.world);
    // Boarding and landing after the movement that brings a hull to its
    // carrier and before the effects, auras and acoustics that read what is
    // and is not in the water this tick. A hull that boarded is forgotten by
    // the Echo Layer on the same tick, so it comes back as a new contact.
    this.boardedScratch.length = 0;
    carryingSystem(this.world, this.boardedScratch);
    for (const eid of this.boardedScratch) this.echo.forget(eid);
    // The deck beside the hold, and after it (docs/systems-combat.md §15): a
    // launch is a hull entering the water, so it happens where a landing does
    // — after movement has put the carrier where it is this tick, and before
    // the auras and acoustics that have to hear the launch transient on this
    // tick rather than the next.
    flightSystem(this.world, this.destroyedScratch);
    // The rung's hull effects before auras: a Cantus that stopped this tick
    // is singing on this tick's grant pass, and a Tender's weld lands before
    // pressure bills for where the patient is standing.
    hullEffectsSystem(this.world);
    // Auras before acoustics: the spire's SIG-80 "projecting" state and
    // every effective HYD/PF value must be this tick's, not last tick's.
    aurasSystem(this.world);
    // Between the two: auras rebuilds `spireActive` from the depth grant and
    // knows nothing of pairs, and acoustics reads it. A corridor closing or
    // falling rewrites the PF grid on this tick rather than at the next storm
    // boundary — the line is heard the tick it closes.
    if (standingWaveSystem(this.world, this.destroyedScratch)) rebuildPropagation(this.world);
    // A picket's clock runs immediately before acoustics, for the reason auras
    // do: a transmission that starts this tick must be heard on this tick's
    // SIG pass, not the next one. The Echo pass runs at 5 Hz and would
    // otherwise read a ping that had already been counted down.
    cadencePingSystem(this.world);
    // Before acoustics for the cadence ping's reason: a spore ticking and a
    // song running are both this tick's facts, and the song writes the working
    // floor that the SIG pass is about to read — after combat has written its
    // half of the same map, and after the step's own clear at the top.
    siegeSystem(this.world, this.destroyedScratch);
    acousticsSystem(this.world);
    pressureSystem(this.world, this.destroyedScratch);
    // Hazards after pressure and before reap: a hull killed by an eruption
    // should die on the tick the eruption killed it, not the next one.
    hazardsSystem(this.world, this.destroyedScratch);
    // After hazards, so a tap destroyed by its own vent stops powering
    // anything on the same tick it dies.
    thermalSystem(this.world);
    // After thermal and before reap: the tithe is income, not production, so
    // it does not care about Draw satisfaction — but a Bastion destroyed this
    // tick should not pay out on the tick it dies.
    titheSystem(this.world);
    bloomShareSystem(this.world);
    // Beside the other two ground-income passes, and before the Drift's own
    // tick: crop rendered this tick wears its region this tick, so the health
    // a player is spending is charged in the same breath as the Biomass they
    // are paid (docs/systems-flora.md §3).
    // Before the reactor, and before acoustics reads either: a sowing served
    // this tick is a hull that stops being loud this tick.
    sowingSystem(this.world);
    bioReactorSystem(this.world);
    faunaSystem(this.world, this.destroyedScratch);
    // After every pass that lands a hit, and before reap: a fight that ended
    // this tick pays its survivors, and a hull sunk this tick is paid nothing.
    rankSystem(this.world);
    this.driftTick();
    // After the health tick, so a region restocks against the water as it is
    // this tick rather than as it was before this tick's noise wore it.
    this.repopulate();
    this.reap();
    // Once a second, after reap, so a commander finished on this tick is
    // already out rather than briefly counting as somebody's live rival.
    if (this.world.tick % SIM.TICK_HZ === 0) this.checkConcessions();
    // After reap, so a structure destroyed this tick has already left its
    // mark and does not lose a tick of the three minutes it is owed.
    this.world.marks.tick(FIXED_DT);
    this.world.tick++;
    if (this.world.tick % ECHO_TICK_INTERVAL === 0) {
      this.pendingSnapshots = this.resolveEcho();
      this.resultAtPass = this.matchResult;
      // The mission runs here, inside the fixed step and on the Echo tick,
      // rather than in the room. `stepOnce` drives this path, so playback
      // reproduces every beat with no new command types and no new hash
      // inputs — which is the same lesson the comment on ECHO_TICK_INTERVAL
      // records for the Echo pass itself. It is handed the player's own
      // snapshot and nothing else, so an objective can only ever count what
      // that player already resolved.
      this.tickMission();
    }
    const stepCost = performance.now() - stepStarted;
    if (stepCost > this.worstStepMs) this.worstStepMs = stepCost;
    accumulateWorst(this.worstWork, this.world.stepWork);
  }

  /**
   * Wear the Drift down, and let it recover.
   *
   * Noise is summed per region from live emitters, so a player who chooses to
   * be poor and safe is also choosing not to strip the ground they stand on.
   * Everything that makes you strong makes you loud, and loud is what kills
   * the map (docs/bestiary.md §6).
   */
  private driftTick(): void {
    this.world.driftNoise.fill(0);
    // Query order rather than id order, and that is safe: two runs of one
    // command sequence add and remove the same entities in the same order, so
    // the query walks them in the same order and the per-region float sums
    // land on the same bits. The state hash proves it (test/determinism). On
    // any ids, too: `sim/query.ts` admits the entities alive at a query's
    // first call in spawn order, where bitecs admits them in id order (#1279).
    const loud = this.emitters(this.world);
    for (let i = 0; i < loud.length; i++) {
      const eid = loud[i]!;
      if (Owner.slot[eid] === DRIFT_SLOT) continue;
      const sig = Acoustic.sig[eid]!;
      if (sig <= 0) continue;
      const region = this.world.drift.regionIndex(Position.x[eid]!, Position.y[eid]!);
      this.world.driftNoise[region] = (this.world.driftNoise[region] ?? 0) + sig;
    }
    this.world.drift.tick(FIXED_DT, this.world.driftNoise);
  }

  /**
   * Put back what the Drift has lost — docs/bestiary.md §6, read as the rate
   * its band table is written as.
   *
   * Until #554 `seedFauna` ran once from the constructor and `spawnsAllowed`
   * was read only at seed time, which made a map's fauna a **fixed stock**:
   * one seeding, 48 creatures, about 916 Biomass for four navies for the whole
   * match, and three of §6's four rows saying the same thing because the spawn
   * rate was zero in all of them. This is the tick that makes the account an
   * income and the table a rate.
   *
   * Three rules, all of them the table's own:
   *
   * - **Toward the complement, never past it.** The Drift replaces losses; it
   *   does not breed a map fuller than the ground it stands on can feed.
   * - **The band sets the rate.** Full in Healthy water, `−40%` in Strained,
   *   nothing at Failing — and a Strained region is closed to megafauna
   *   outright, which is the same row's second clause. Collapsing breeds
   *   §6's scavengers and nothing else, at the quarter that row is worth
   *   (#655), so this is the only path by which a dying region restocks: the
   *   Drift opens between 70 and 95, so no region is Collapsing at seed time
   *   and every scavenger in one arrived here.
   * - **The herd eats the crop** (docs/systems-flora.md §4). A region's rate
   *   is scaled by the standing crop of the beds in it, so a plateau stripped
   *   to bare rock feeds fewer animals. Inert until something can cut a bed,
   *   and the reason the Directorate's income is paid by a crop it does not
   *   harvest.
   *
   * Costs an accumulator a tick. The placement burst — at most twelve terrain
   * probes — happens once per `DRIFT.RESPAWN_INTERVAL_S`, and the population
   * cap that protects the Echo pass's 2 ms budget is untouched. Besides that,
   * `groundRegions` walks again on the first restock after a mission beat
   * repaints ground; no mission that repaints ground seeds a Drift today.
   */
  private repopulate(): void {
    if (this.complement.size === 0) return;
    this.repopulateCreditS += FIXED_DT;
    if (this.repopulateCreditS < DRIFT.RESPAWN_INTERVAL_S) return;
    this.repopulateCreditS -= DRIFT.RESPAWN_INTERVAL_S;
    if (countFauna(this.world) >= DRIFT.MAX_POPULATION) return;

    // Whichever species is furthest below what this map held, ties going to
    // the roster's own order — a deterministic choice, because a replay that
    // restocked a different animal diverges from the tick it did.
    //
    // Among the species some region would breed, because one no region admits
    // can never be filled (#990). On a map worn past Failing *everywhere*,
    // §6's own Failing row kills the six Lampfry and five Tetherjelly, and
    // their deficits used to outrank a dead Rasp's for the rest of the match,
    // so the Collapsing row was never reached. Nothing changes while every
    // species is admitted somewhere.
    //
    // Still one candidate, and the interval is spent whether or not it can be
    // placed, rather than falling through to the next: falling through would
    // restock a different animal in every band, which is a change to what the
    // map holds rather than to what this row means. "Some region" is a region
    // holding the species' own ground with a canopy standing, or no beds at
    // all (#993), so an open region the species cannot stand in, or one whose
    // beds are held bare, no longer holds the queue.
    let wanted: FaunaSpecies | null = null;
    let worst = 0;
    for (const { species } of DRIFT_ROSTER) {
      const deficit = (this.complement.get(species) ?? 0) - countFaunaOf(this.world, species);
      if (deficit > worst && this.breedsAnywhere(species)) {
        worst = deficit;
        wanted = species;
      }
    }
    if (wanted === null) return;

    // Its own stream: the seeding's draws are all spent before the first tick,
    // and a shared one would make how many attempts a restock took shift every
    // later placement the seeder would have made.
    const rng = this.world.rng.fork('drift-repopulate');
    const species = wanted;
    const admitted = (x: number, y: number): boolean => {
      if (MEGAFAUNA.has(species) && !this.world.drift.admitsMegafauna(x, y)) return false;
      const rate = this.world.drift.spawnRate(x, y, species) * this.cropDensityAt(x, y);
      // A rate below 1 is a thinner region rather than a closed one: the draw
      // spends the attempt, so Strained water breeds more slowly instead of
      // searching harder for a spot inside itself.
      return rate >= 1 || rng.next() < rate;
    };
    if (!this.placeFauna(species, rng, admitted)) return;
    // A cluster masks by writing PF, so the grid has to learn about one the
    // moment it exists — the same rebuild `Match.reap` runs when one dies.
    if (species === FaunaSpecies.Tetherjelly) rebuildPropagation(this.world);
  }

  /**
   * Whether any region would breed this species — one that holds its ground
   * (`groundRegions`), whose band and megafauna clause admit it, and whose
   * beds have a canopy standing. The band and the clause are per region, so
   * each region's middle answers for the whole of it.
   *
   * The Strained row closes water to the colossus and thins it for the rest by
   * 40%. Asking the band alone would let a dead colossus hold the queue on a
   * map Strained everywhere, and turn that −40% into −100% for every species
   * behind it.
   *
   * The crop is read as the canopy (`canopyStands`), not as the raw figure
   * `admitted` scales the rate by. Bare rock feeds nothing
   * (docs/systems-flora.md §4), but a stripped bed regrows every tick wherever
   * the band breeds anything but the Rasp, so one a cutter or a reactor holds
   * bare reads a rounding error above zero, and a closure keyed on the raw
   * zero would never close. The canopy has a zero that holds.
   */
  private breedsAnywhere(species: FaunaSpecies): boolean {
    const drift = this.world.drift;
    const ground = this.groundRegions(species);
    for (let region = 0; region < drift.regionCount; region++) {
      if (ground[region] === 0) continue;
      const { x, y } = drift.regionCentre(region);
      if (MEGAFAUNA.has(species) && !drift.admitsMegafauna(x, y)) continue;
      if (drift.spawnRate(x, y, species) > 0 && this.canopyStands(region)) return true;
    }
    return false;
  }

  /**
   * Whether a region has any canopy standing, or no beds to have one — the
   * closure `breedsAnywhere` reads where `cropDensityAt` reads a rate.
   *
   * Through `standingCropOf`, the quantised figure the PF grid, the grip and
   * the phase read: below half a step there is no canopy (`FLORA.CROP_PF_STEPS`),
   * so a bed held bare reads a steady zero rather than a rounding error. A
   * region closed this way has every bed under half a step, so the raw rate
   * `admitted` would have drawn against is under half a step of its band's.
   */
  private canopyStands(region: number): boolean {
    let beds = 0;
    for (const hazard of this.world.hazards) {
      if (hazard.kind !== 'kelp-entanglement') continue;
      if (this.world.drift.regionIndex(hazard.x, hazard.y) !== region) continue;
      if (standingCropOf(hazard) > 0) return true;
      beds++;
    }
    return beds === 0;
  }

  /**
   * How much of a region's canopy is still standing, as a fraction — 1 where
   * it has no beds at all (docs/systems-flora.md §4).
   *
   * Beds are few and this runs once per replacement, so a walk is the honest
   * answer; a region with no kelp in it is every region on every map that
   * authors no field, which is why this is 1 rather than 0 by default.
   *
   * The raw crop, not `standingCropOf`'s quantised figure, on purpose: that
   * function says why the rate may read it.
   */
  private cropDensityAt(x: number, y: number): number {
    const region = this.world.drift.regionIndex(x, y);
    let total = 0;
    let beds = 0;
    for (const hazard of this.world.hazards) {
      if (hazard.kind !== 'kelp-entanglement') continue;
      if (this.world.drift.regionIndex(hazard.x, hazard.y) !== region) continue;
      total += hazard.crop;
      beds++;
    }
    return beds === 0 ? 1 : total / beds;
  }

  /** One place where deaths are made real, so the win condition sees them all. */
  private reap(): void {
    // Backstop before the early return: anything sitting at zero HP dies here
    // even if nothing reported it.
    //
    // The convention is that a system dealing damage appends its kills to
    // `destroyed`, and twice now a system has not — `hazardsSystem` and
    // `faunaSystem` both damaged hulls and told nobody. The result was silent
    // and permanent rather than merely wrong: the entity kept every component,
    // so it stayed on the board at hp <= 0, still emitting, a contact every
    // listener could resolve and nothing could ever kill. Ordnance made it
    // vivid (a depth charge caught in an eruption becomes an immortal SIG-30
    // emitter that never detonates and never expires) but any hull did it.
    //
    // Both systems now report, which is what gives a kill its attribution.
    // This sweep is the invariant underneath that convention, so the next
    // system to forget is wrong for one tick instead of forever.
    const alive = this.healthQuery(this.world);
    for (let i = 0; i < alive.length; i++) {
      const eid = alive[i]!;
      if (Health.hp[eid]! <= 0) this.destroyedScratch.push(eid);
    }

    if (this.destroyedScratch.length === 0) return;

    // The load dies with the carrier (docs/systems-echo.md §3): every hull
    // aboard a dying carrier is appended, at zero, so the one loop below
    // makes both deaths real on the same tick. By index, because the list
    // grows under the walk, and a carried hull carries no hold of its own.
    for (let i = 0; i < this.destroyedScratch.length; i++) {
      const aboard = this.world.holds.get(this.destroyedScratch[i]!);
      if (aboard === undefined) continue;
      for (const carried of aboard) {
        if (!hasComponent(this.world, Health, carried) || Health.hp[carried]! <= 0) continue;
        Health.hp[carried] = 0;
        this.world.lossCauses.set(carried, LossCause.Aboard);
        this.destroyedScratch.push(carried);
      }
    }

    // And the flight dies with its carrier, for the hold's reason at the other
    // end of the same argument: guidance is the deck's, so a craft whose
    // carrier is gone is not a hull anybody is flying
    // (docs/systems-combat.md §15). By index, for the loop above's reason —
    // the list grows under the walk — and a craft carries no deck of its own,
    // so this cannot recurse.
    for (let i = 0; i < this.destroyedScratch.length; i++) {
      const flight = this.world.flights.get(this.destroyedScratch[i]!);
      if (flight === undefined) continue;
      for (const craft of flight) {
        if (!hasComponent(this.world, Health, craft) || Health.hp[craft]! <= 0) continue;
        Health.hp[craft] = 0;
        this.destroyedScratch.push(craft);
      }
    }

    // Said before any of it is torn down, while a hull in a hold still has a
    // carrier to say where it was. A set, because a kill may be listed twice.
    for (const eid of new Set(this.destroyedScratch)) this.reportLoss(eid);

    const lostBastions: number[] = [];
    let jellyDied = false;
    for (const eid of this.destroyedScratch) {
      if (!hasComponent(this.world, Owner, eid)) continue;

      // A dead creature is Biomass and a bite out of the region it died in
      // (docs/bestiary.md §5, §6). Paid to whoever killed it, at the
      // Directorate's full rate or everyone else's rendering-contract share.
      if (hasComponent(this.world, Fauna, eid)) {
        // "Rendered" is now one fact rather than two guesses: somebody was
        // paid for this creature. That needs both halves of §5 — a player
        // dealt the last blow (`Fauna.renderedBySlot`) *and* the map did not
        // finish it (`SimWorld.environmentalDeaths`) — and it is the same
        // answer `payBiomass` acts on, so the payout and the health charge can
        // never disagree about whether a harvest happened.
        //
        // Before the killer was recorded, "rendered" was merely "not a hazard
        // kill", which charged a region the full harvesting rate for a
        // creature another *creature* ate (docs/bestiary.md §6: a death nobody
        // rendered costs a quarter of one somebody did). The Drift still loses
        // the animal either way, which is why recordKill runs regardless.
        const rendered =
          Fauna.renderedBySlot[eid]! >= 0 && !this.world.environmentalDeaths.has(eid);
        if (rendered) this.payBiomass(eid);
        this.world.drift.recordKill(Position.x[eid]!, Position.y[eid]!, rendered);
        // Living terrain stops living: the cluster's −0.10 comes off the PF
        // grid on the tick it dies, and never comes back (docs/bestiary.md
        // §4 — burning a lane through a jelly field is permanent).
        if (Fauna.species[eid] === FaunaSpecies.Tetherjelly) jellyDied = true;
        this.echo.forget(eid);
        removeEntity(this.world, eid);
        continue;
      }

      if (hasComponent(this.world, Structure, eid)) {
        // Residue outlives the thing that made it — three minutes for a
        // structure against ninety seconds for a fight (docs/systems-echo.md
        // §7). Recorded here because reap() is the one place a death is made
        // real, so a mark can never disagree with what actually died.
        this.world.marks.add(
          EchoMarkKind.DestroyedStructure,
          Position.x[eid]!,
          Position.y[eid]!,
          Position.depth[eid]!
        );
        if (Structure.kind[eid] === StructureKind.Bastion) {
          lostBastions.push(Owner.slot[eid]!);
        }
      }
      this.world.production.delete(eid);
      this.world.rallies.delete(eid);
      // A dying hull leaves whatever hold it was in, and a dying carrier's
      // hold goes with it — a hold that outlived its carrier would be a list
      // of ids waiting to come back attached to whatever inherits them.
      forgetCarried(this.world, eid);
      this.world.holds.delete(eid);
      // The same pair for the deck: a dead craft leaves its carrier's flight,
      // and a dead carrier's list goes with it rather than waiting to be
      // inherited by whatever takes the id.
      forgetCraft(this.world, eid);
      this.world.flights.delete(eid);
      // Before the id goes back into bitecs's free list: anything keyed by eid
      // outside the ECS has to be dropped, or it comes back attached to
      // whatever inherits the id. A contact handle would name a hull the player
      // never detected (see EchoLayer.forget); a queued order would be executed
      // — a brand-new unit walking off to finish a dead one's last waypoint.
      this.echo.forget(eid);
      clearQueue(this.world, eid);
      this.world.paths.delete(eid);
      this.world.movedEnds.delete(eid);
      removeEntity(this.world, eid);
    }

    // One rebuild however many clusters died this tick — the rebuild gathers
    // every survivor, so batching cannot get a stale answer.
    if (jellyDied) rebuildPropagation(this.world);

    // Losing the Bastion is elimination — the C&C short game. The rest of the
    // force scuttles rather than lingering as an unwinnable nuisance.
    for (const slot of lostBastions) this.eliminate(slot);

    this.resolveVictory();
  }

  /**
   * Tell the owner a hull or a building is gone (docs/ui-ux.md §5).
   *
   * Called from the one place a death is made real, so nothing dies unsaid and
   * nothing is said twice. Two things die there that are no loss of the
   * player's: ordnance, which was spent, and a deck's craft, which its carrier
   * builds again and which runs out of cell every two minutes of every fight.
   */
  private reportLoss(eid: number): void {
    const building = hasComponent(this.world, Structure, eid);
    const hull = hasComponent(this.world, Unit, eid) && !hasComponent(this.world, Craft, eid);
    if (!building && !hull) return;
    // A hull in a hold is where its carrier is, as it is to its owner while it lives.
    const at = hasComponent(this.world, Carried, eid) ? Carried.carrier[eid]! : eid;
    const loss: Loss = { x: Position.x[at]!, y: Position.y[at]! };
    if (building) loss.structure = Structure.kind[eid] as StructureKind;
    else loss.kind = Unit.kind[eid] as UnitKind;
    const cause = this.world.lossCauses.get(eid);
    if (cause !== undefined) loss.cause = cause;
    raiseSelfEvent(this.world, { kind: SelfEventKind.Lost, eid, loss });
  }

  /**
   * Scuttling — the other way a commander leaves (docs/game-identity.md).
   *
   * A Bastion is the stake and killing one is how a match is meant to end,
   * but a commander can be finished long before their Bastion falls: no
   * harvester left, nothing queued, not the price of a harvester in the bank,
   * and nothing landing in any stockpile. From there attrition is one-way —
   * every hull they hold is the last one they will ever have — and the match
   * has already been decided by everything except the clock. The crew
   * scuttles.
   *
   * Every clause is there to keep the rule from firing on a position that is
   * merely *bad*:
   *
   * - **A live harvester means the loop is only quiet, not gone.** Trickle and
   *   Idle are choices a commander makes to be hard to hear (docs/economy.md
   *   §3), and a rule that read a chosen silence as a defeat would price the
   *   game's central decision at "you lose".
   * - **A queue or a rising site is a hull already paid for.** Without this,
   *   spending your last nodules on the harvester that saves you would start
   *   the clock that kills you.
   * - **The bank is read against a harvester, not against the cheapest hull.**
   *   The question is whether they can mine again. A commander sitting on the
   *   price of one more scout with no way to earn the next one is beaten; one
   *   who can still buy a harvester has a move, and gets to make it.
   * - **Income is income from any source.** The Hadron tithe pays a Knight for
   *   existing (docs/economy.md §6), so a Knight with a Bastion standing never
   *   satisfies this — which is exactly what "the only economy that does not
   *   scale with map control" is supposed to mean.
   * - **Somebody else has to have both the money and the guns.** Four broke
   *   commanders are a stalemate, not four defeats, and mass-scuttling them
   *   would leave nobody standing to be declared the winner. And a commander
   *   who is broke but still fields the strongest fleet on the map has not
   *   lost — they have one attack left in them, and the rule does not get to
   *   decide it would have failed.
   *
   * Read once per simulated second, inside the fixed step, so a replay
   * reproduces it: everything it touches is simulation state, and nothing it
   * touches is wall-clock.
   */
  private checkConcessions(): void {
    const standing = this.slots.filter((slot) => !this.eliminated.has(slot));
    if (standing.length < 2) return;

    const harvesters = new Set<number>();
    const armed = new Map<number, number>();
    const units = this.unitOwners(this.world);
    for (let i = 0; i < units.length; i++) {
      const eid = units[i]!;
      const slot = Owner.slot[eid]!;
      const kind = Unit.kind[eid] as UnitKind;
      if (kind === UnitKind.Harvester) harvesters.add(slot);
      if (statsFor(kind).attackDamage > 0) armed.set(slot, (armed.get(slot) ?? 0) + 1);
    }

    // A structure of theirs that is rising, or that has anything on its line,
    // is a hull already paid for; a finished one that can produce a harvester
    // is a way back into an economy, if they can afford the harvester.
    const pending = new Set<number>();
    const canRebuild = new Set<number>();
    const harvesterPrice = priceOf(statsFor(UnitKind.Harvester));
    // The accounts the way back is actually priced in. Income arriving
    // anywhere else cannot be spent on getting out of this position, and a
    // position nothing can come out of is the only thing this rule ends.
    const comeback = ECONOMY_ACCOUNTS.filter((account) => harvesterPrice[account] > 0);
    const structures = this.structureOwners(this.world);
    for (let i = 0; i < structures.length; i++) {
      const eid = structures[i]!;
      const slot = Owner.slot[eid]!;
      if (hasComponent(this.world, UnderConstruction, eid)) {
        pending.add(slot);
        continue;
      }
      if ((this.world.production.get(eid)?.queue.length ?? 0) > 0) pending.add(slot);
      if (canRebuild.has(slot)) continue;
      const allowed = PRODUCIBLE[Structure.kind[eid] as StructureKind] ?? [];
      if (
        allowed.includes(UnitKind.Harvester) &&
        affords(economyFor(this.world, slot), harvesterPrice)
      ) {
        canRebuild.add(slot);
      }
    }

    const tick = this.world.tick;
    const window = CONCESSION.WINDOW_S * SIM.TICK_HZ;
    const earning = new Set<number>();
    const beaten: number[] = [];

    for (const slot of standing) {
      const economy = economyFor(this.world, slot);
      let watch = this.concession.get(slot);
      if (watch === undefined) {
        watch = {
          nodules: economy.nodules,
          crystal: economy.crystal,
          biomass: economy.biomass,
          lastRiseTick: tick,
          stalledSince: -1,
        };
        this.concession.set(slot, watch);
      }
      // Read off the Harvester's own price rather than named here, so a hull
      // repriced into a second account moves this rule with it.
      if (comeback.some((account) => economy[account] > watch[account])) {
        watch.lastRiseTick = tick;
      }
      watch.nodules = economy.nodules;
      watch.crystal = economy.crystal;
      watch.biomass = economy.biomass;

      const stalled = !harvesters.has(slot) && !pending.has(slot) && !canRebuild.has(slot);
      // A rival still in an economy, by the same test that says this slot is
      // out of one — and **not** by whether their bank went up lately.
      //
      // `lastRiseTick` cannot answer this question, and using it meant the rule
      // almost never fired. Nodules arrive in *deposits*: a hauler cuts for
      // most of a minute, swims home, and banks a load, and in between the bank
      // only falls, because the commander is spending. Measured over one
      // four-faction match, the gap between two rises ran to 295 s for the
      // Directorate and 577 s for the Commune while both were hauling
      // perfectly normally, against this rule's 60 s window — so a navy at work
      // read as "not earning" in a third to two thirds of all samples. The one
      // exception was the Order, whose tithe trickles every tick and so never
      // showed a gap at all, which is what made the flaw invisible: a rule
      // calibrated on the only income in the game that is continuous.
      //
      // What `overmatched` below actually wants is the sentence its own note
      // makes — somebody who *replaces their losses* — and that is a hauler in
      // the water, a hull on a line, or the price of a hauler in the bank. Which
      // is `stalled`, inverted, and already computed.
      if (!stalled) earning.add(slot);
      if (!stalled) {
        watch.stalledSince = -1;
        continue;
      }
      if (watch.stalledSince === -1) watch.stalledSince = tick;
      // One window, not two: the streak is the sixty seconds, and "nothing
      // came in" is asked of that same stretch rather than of its own.
      if (tick - watch.stalledSince >= window && watch.lastRiseTick <= watch.stalledSince) {
        beaten.push(slot);
      }
    }

    let conceded = false;
    for (const slot of beaten) {
      // The other half of "cannot win": somebody who replaces their losses
      // fields at least as many guns. Attrition against them is one-way.
      const overmatched = standing.some(
        (other) =>
          other !== slot && earning.has(other) && (armed.get(other) ?? 0) >= (armed.get(slot) ?? 0)
      );
      if (!overmatched) continue;
      this.eliminate(slot);
      conceded = true;
    }
    if (conceded) this.resolveVictory();
  }

  /**
   * A slot leaves the match without being beaten: abandoned, or out of grace
   * on a disconnect (docs/tech-stack.md "Match lifecycle").
   *
   * Resolved as elimination rather than as "never here". Quietly dropping the
   * slot from the roster would leave a one-commander match, and the victory
   * check needs two rosters to declare a winner — so the survivor would sit in
   * a game they had already won, waiting for an enemy that no longer exists.
   */
  resign(slot: number): void {
    // Recorded like any other command, and it is the reason this is the only
    // public mutating entry point that used not to be (#620). The room reaches
    // it on every consented walk-out and every out-of-grace disconnect, and
    // the balance harness resigns too — so the majority of real matches would
    // have ended in a command the replay never saw, and every one of them
    // would have replayed as `divergedAtTick`: a determinism-failure report
    // whose real fault was the checker's own blind spot.
    this.recordCommand({ tick: this.world.tick, type: 'resign', slot });
    this.eliminate(slot);
    this.resolveVictory();
  }

  /** Mark a slot out and scuttle everything it owned. */
  private eliminate(slot: number): void {
    if (this.eliminated.has(slot)) return;
    this.eliminated.add(slot);
    // Copied before the loop: removing an entity edits the query's own list.
    const owned = this.inSpawnOrder(this.owners(this.world));
    for (let i = 0; i < owned.length; i++) {
      const eid = owned[i]!;
      if (Owner.slot[eid] !== slot) continue;
      this.world.production.delete(eid);
      this.world.rallies.delete(eid);
      forgetCarried(this.world, eid);
      this.world.holds.delete(eid);
      // The same pair for the deck: a dead craft leaves its carrier's flight,
      // and a dead carrier's list goes with it rather than waiting to be
      // inherited by whatever takes the id.
      forgetCraft(this.world, eid);
      this.world.flights.delete(eid);
      this.echo.forget(eid);
      clearQueue(this.world, eid);
      this.world.paths.delete(eid);
      this.world.movedEnds.delete(eid);
      removeEntity(this.world, eid);
    }
  }

  /**
   * A match that seated two or more is over once fewer than two commanders stand.
   * Bastions that fall on one step fall together, so there can be nobody left to name
   * (#2276): that is a result with no winner. Naming one by the order the step read its
   * hulls in would be a verdict no player could see the reason for.
   */
  private resolveVictory(): void {
    if (this.matchResult !== null || this.slots.length < 2) return;
    const standing = this.slots.filter((slot) => !this.eliminated.has(slot));
    if (standing.length < 2) this.matchResult = { winnerSlot: standing[0] ?? -1 };
  }

  /**
   * Award Biomass for a kill — docs/systems-flora.md §5.
   *
   * §5: only the Directorate processes it at scale; everyone else sells
   * remains through Consortium rendering contracts at a fraction. Yield also
   * scales with the region's Drift Health, which is the guard-rail against a
   * Directorate snowball (docs/economy.md §9) — over-harvesting kills the
   * region that pays them.
   *
   * **Paid to the killer** (#560). This used to attribute a kill to the
   * nearest player entity and defend that with "the same answer in every case
   * that matters"; #535 measured what that was worth, and it was the opposite
   * of the doctrine it was standing in for. The Consortium — who render
   * nothing, whose hulls are priced in nodules, and who happen to be loud
   * enough to have something nearby — banked roughly three times the creature
   * value the Directorate did, on ground the Directorate had cleared. §5's
   * claim is that *fauna are drawn to your noise and the Directorate is paid
   * for what your noise attracts*, which requires that the payout follow the
   * gun and not the geometry.
   *
   * A creature nobody hurt pays nobody. That is the same answer §5 already
   * gives for a death the map caused (`SimWorld.environmentalDeaths`, checked
   * by the caller) rather than a consolation prize for standing nearby, and it
   * is why the sentinel is -1 instead of a slot.
   */
  private payBiomass(eid: number): void {
    const slot = Fauna.renderedBySlot[eid]!;
    if (slot < 0) return;

    const stats = faunaStatsFor(Fauna.species[eid] as FaunaSpecies);
    // The faction the slot is seated as, which the match holds and the
    // creature does not: a spore knows who seeded it but not what navy they
    // are. `factionOf` rather than the map directly, so a slot the mission
    // runtime seated is read the same way every other path reads it.
    const rate = this.factionOf(slot) === Faction.Directorate ? 1 : DRIFT.RENDERING_CONTRACT_RATE;
    const yieldScale = this.world.drift.yieldMultiplier(Position.x[eid]!, Position.y[eid]!);
    economyFor(this.world, slot).biomass += stats.biomass * rate * yieldScale;
  }

  /**
   * Everybody the Echo pass resolves for: the seated roster plus the mission's
   * scripted parties (#323). Skirmishes take the roster itself — no copy, no
   * cost — and the union is rebuilt into a held scratch array on the mission
   * path because both inputs can change (a seat leaves, and a party's slot may
   * coincide with the player's).
   */
  private echoObservers(): readonly number[] {
    if (this.scriptedObservers.length === 0) return this.slots;
    const out = this.observerScratch;
    out.length = 0;
    for (const slot of this.slots) out.push(slot);
    for (const slot of this.scriptedObservers) {
      if (!out.includes(slot)) out.push(slot);
    }
    return out;
  }

  /**
   * Move each ordered gun's chase point to where its slot was shown the
   * target this pass — docs/systems-combat.md §7, #1247.
   *
   * At Bearing or better only: a Tier-1 report is the listener's own position
   * and says nothing about the target. A target the slot no longer resolves
   * keeps the last point it was shown at, marked unheard, so the hull goes
   * there and looks, and the order ends on arrival as a phantom's does
   * (#1381) unless a pass hears the target first. Once a pass, beside the
   * pass, so the chase is as fresh as the picture and no fresher.
   */
  private refreshChases(): void {
    const guns = this.armedOwners(this.world);
    for (let i = 0; i < guns.length; i++) {
      const eid = guns[i]!;
      const target = Weapon.orderedTargetEid[eid]!;
      if (target === 0) continue;
      const shown = this.echo.firingSolution(Owner.slot[eid]!, target);
      if (shown === undefined || shown.tier < ResolutionTier.Bearing) {
        Weapon.chaseHeard[eid] = 0;
        continue;
      }
      Weapon.chaseX[eid] = shown.x;
      Weapon.chaseY[eid] = shown.y;
      Weapon.chaseHeard[eid] = 1;
    }
  }

  private resolveEcho(): Map<number, EchoSnapshot> {
    const result = this.echo.run(this.world, this.slots, this.echoObservers());
    if (result.elapsedMs > this.worstEchoMs) this.worstEchoMs = result.elapsedMs;
    this.refreshChases();

    // Self-events, bucketed by whoever they happened to. Drained here rather
    // than at the end of the tick because the Echo snapshot is the only thing
    // that carries them, and it is built at 5 Hz while events are raised at
    // 60 Hz — so a tick's worth of them accumulates and ships together.
    const eventsBySlot = new Map<number, SelfEvent[]>();
    for (const slot of this.slots) eventsBySlot.set(slot, []);
    // One event per (kind, entity) per pass. A sustained fauna bite raises
    // Damaged on every one of the twelve sim ticks between snapshots, and all
    // twelve mean one fact: this hull is being hit. The 60 Hz channel is for
    // raising events cheaply; collapsing them is this drain's job.
    const seen = new Map<number, SelfEvent>();
    for (const pending of this.world.selfEvents) {
      // `pending.slot`, never a fresh Owner lookup: the entity may have been
      // reaped since the event was raised, and the blow that killed a hull is
      // the one its owner most needs told about.
      const bucket = eventsBySlot.get(pending.slot);
      if (bucket === undefined) continue;
      const key = pending.eid * SELF_EVENT_STRIDE + pending.kind;
      const told = seen.get(key);
      if (told !== undefined) {
        // Two pings from one hull inside a pass are a picket's own and an order
        // on its heels, and the order is the one somebody is listening for.
        if (pending.routine !== true) delete told.routine;
        // And a blow that is somebody's is the news, over a line of the hull's own.
        if (pending.ownLine !== true) delete told.ownLine;
        continue;
      }
      const event: SelfEvent = { kind: pending.kind, unitId: pending.eid };
      seen.set(key, event);
      if (pending.routine === true) event.routine = true;
      if (pending.ownLine === true) event.ownLine = true;
      if (pending.bearing !== undefined) event.bearing = pending.bearing;
      // A shot's bearing points at the point the owner was shown of its
      // target (docs/systems-combat.md §7, the #1247 aiming rule), and only
      // at Bearing or better: below that the slot was shown no position, and
      // the truth would be a fix it never earned (#1511).
      if (pending.target !== undefined) {
        const shown = this.echo.firingSolution(pending.slot, pending.target);
        if (shown !== undefined && shown.tier >= ResolutionTier.Bearing) {
          event.bearing = Math.atan2(shown.y - pending.fromY!, shown.x - pending.fromX!);
        }
      }
      if (pending.idleReason !== undefined) event.idleReason = pending.idleReason;
      if (pending.loss !== undefined) event.loss = pending.loss;
      bucket.push(event);
    }
    this.world.selfEvents.length = 0;

    // Being lit is raised by the Echo pass itself, so it arrives separately
    // from the 60 Hz channel above and is folded in here.
    for (const [slot, hits] of result.litBySlot) {
      const bucket = eventsBySlot.get(slot);
      if (bucket === undefined) continue;
      for (const hit of hits) {
        const event: SelfEvent = { kind: SelfEventKind.Exposed, unitId: hit.unitId };
        if (hit.bearing !== undefined) event.bearing = hit.bearing;
        bucket.push(event);
      }
    }

    // Built once and shared across every snapshot: the shoal and jelly layers
    // are public by design (docs/bestiary.md §4 — the glow is light, not
    // sound, and living terrain is chart data), so every player gets the
    // identical lists.
    const shoals = this.collectShoals();
    const jellies = this.collectJellies();
    // The same argument, and the same two lists were being rebuilt per slot
    // anyway (#430): hazard telegraphing is public (docs/maps.md — a telegraph
    // only one player can read is not one) and Drift Health is chart data.
    // One array each, shared by reference across every snapshot; nothing
    // downstream writes to either. The hazards are copied only for a Hadron
    // slot with a vent it can foresee, which `hazardStatesFor` overlays.
    const hazards = hazardStates(this.world);
    const driftHealth = this.world.drift.snapshot();

    const snapshots = new Map<number, EchoSnapshot>();
    for (const slot of this.slots) {
      const units = this.collectOwnUnits(slot);
      const structures = this.collectOwnStructures(slot);
      // Units only, and structures deliberately not (#623). docs/ui-ux.md §3
      // spells the headline number as "peak SIG across the player's units",
      // because it is the one a player can act on: a Nodule Refinery idles at
      // 65 — exactly §3's red stop — and a base cannot be told to be quieter.
      // Folding it in pinned the meter at the loudest *building* for the rest
      // of the match, which is why the self bed already refused this figure
      // and recomputed its own over units (EchoRenderer.selfAudioFrame,
      // selfMixer.ts) instead. One set now, read by the bar, the label and
      // the bed alike. An embarked hull contributes nothing on its own terms
      // rather than by being filtered: `board` zeroes `Acoustic.sig`, since a
      // hull in a hold is out of the water (systems/carrying.ts).
      let peakSig = 0;
      for (const unit of units) {
        if (unit.sig > peakSig) peakSig = unit.sig;
      }
      snapshots.set(slot, {
        tick: this.world.tick,
        units,
        structures,
        ordnance: this.collectOwnOrdnance(slot),
        // Contacts and marks are copied, entries and all (#1224). The Echo
        // pass empties and refills these same arrays on its next run, and
        // rewrites held marks and phantoms in place, so a snapshot holding
        // them would change after it was handed out. The room diffs each
        // patch against the snapshot it sent last, and that one already read
        // like the new pass, so no patch carried a contact or a mark. Both
        // entry types are flat, so a spread is a whole copy.
        contacts: (result.contactsBySlot.get(slot) ?? []).map((contact) => ({ ...contact })),
        peakSig,
        nodules: economyFor(this.world, slot).nodules,
        crystal: economyFor(this.world, slot).crystal,
        exposure: result.exposureBySlot.get(slot) ?? {
          tier: ResolutionTier.Silent,
          trackedCount: 0,
        },
        selfEvents: eventsBySlot.get(slot) ?? [],
        marks: (result.marksBySlot.get(slot) ?? []).map((mark) => ({ ...mark })),
        // Public, unlike everything else here: docs/maps.md requires hazard
        // telegraphing, and a telegraph only one player can read is not one.
        // A Hadron slot's copy also carries its own early warnings, which are
        // its sensors' and nobody else's (docs/hazards.md §1, #1303).
        hazards: hazardStatesFor(this.world, slot, this.factionOf(slot), hazards),
        draw: { ...drawFor(this.world, slot) },
        biomass: economyFor(this.world, slot).biomass,
        berths: this.berthsFor(slot),
        // Own information, and sorted so a snapshot is a value rather than a
        // record of insertion order: the delta compares the whole list.
        refits: [...(this.world.refits.get(slot) ?? [])].sort((a, b) => a - b),
        driftHealth,
        shoals,
        jellies,
        ...(this.world.sounderCalls.has(slot) ? { sounderCall: true as const } : {}),
      });
    }
    this.world.sounderCalls.clear();
    return snapshots;
  }

  /** The public id a shoal or jelly cluster is listed under. */
  private tellIdOf(eid: number): number {
    const local = localIdOf(this.world, eid) ?? -eid;
    let id = this.tellIds.get(local);
    if (id === undefined) {
      id = ++this.nextTellId;
      this.tellIds.set(local, id);
    }
    return id;
  }

  /**
   * Every living Lampfry shoal, for the public tell layer.
   *
   * The one place fauna state crosses the wire outside the contact path, and
   * it carries exactly what docs/bestiary.md §4 discloses: where the glow is,
   * and whether it is scattered. Under an id of the layers' own (`tellIds`),
   * never the match-local one, which counts every spawn in the match.
   */
  private collectShoals(): ShoalTell[] {
    const out: ShoalTell[] = [];
    const creatures = this.inSpawnOrder(this.faunaQuery(this.world));
    for (let i = 0; i < creatures.length; i++) {
      const eid = creatures[i]!;
      if (Fauna.species[eid] !== FaunaSpecies.Lampfry) continue;
      if (Health.hp[eid]! <= 0) continue;
      out.push({
        id: this.tellIdOf(eid),
        x: Position.x[eid]!,
        y: Position.y[eid]!,
        depth: Position.depth[eid]!,
        scattered: Fauna.scatterS[eid]! > 0,
      });
    }
    return out;
  }

  /** Every living Tetherjelly cluster — chart data, same argument as shoals. */
  private collectJellies(): JellyCluster[] {
    const out: JellyCluster[] = [];
    const creatures = this.inSpawnOrder(this.faunaQuery(this.world));
    for (let i = 0; i < creatures.length; i++) {
      const eid = creatures[i]!;
      if (Fauna.species[eid] !== FaunaSpecies.Tetherjelly) continue;
      if (Health.hp[eid]! <= 0) continue;
      out.push({
        id: this.tellIdOf(eid),
        x: Position.x[eid]!,
        y: Position.y[eid]!,
        depth: Position.depth[eid]!,
      });
    }
    return out;
  }

  /** A player always sees their own units in full. */
  private collectOwnUnits(slot: number): OwnUnit[] {
    const out: OwnUnit[] = [];
    // This used to walk the Owner store from 0 to `maxEid` on the argument
    // that a query was dearer than a bounded walk. It was, for a dozen hulls
    // in a fresh world; it was not once `maxEid` had climbed through a match's
    // worth of torpedoes and the walk ran fourteen times per Echo pass (#430).
    const hulls = this.inSpawnOrder(this.unitOwners(this.world));
    // The names a mission gives its player's hulls (docs/ui-ux.md §9). Only
    // the player party's hulls are named, so another slot's list finds none.
    const callsigns = this.missionRuntime?.callsigns(this.world);
    for (let i = 0; i < hulls.length; i++) {
      const eid = hulls[i]!;
      if (Owner.slot[eid] !== slot) continue;

      // A hull in a hold has no position of its own; the owner is told the
      // carrier's, which is where it is (docs/systems-echo.md §3). The owner
      // and nobody else: this list is the own-force payload.
      const at = hasComponent(this.world, Carried, eid) ? Carried.carrier[eid]! : eid;
      const unit: OwnUnit = {
        id: eid,
        kind: Unit.kind[eid] as UnitKind,
        x: Position.x[at]!,
        y: Position.y[at]!,
        depth: Position.depth[at]!,
        hp: Health.hp[eid]!,
        maxHp: Health.max[eid]!,
        // The bow, which is the owner's own to know. This was a literal 0
        // until #839, so every commander cone check — the Lance's torpedo,
        // the Offertory's deck — was measured against due east.
        heading: Heading.rad[at]!,
        sig: Acoustic.sig[eid]!,
        silentRunning: SilentRunning.active[eid] === 1,
        engineOff: EngineOff.active[eid] === 1,
        pressureRating: Pressure.rating[eid]!,
        pressureBonus: Pressure.bonus[eid]!,
        unhealableDamage: Pressure.unhealable[eid]!,
      };
      // Own-force, and only when earned (docs/systems-progression.md §3): the
      // owner's chevrons. Its hull is in `maxHp` already.
      const rank = Veterancy.rank[eid]!;
      if (rank > 0) unit.rank = rank;
      const callsign = callsigns?.get(eid);
      if (callsign !== undefined) unit.callsign = callsign;
      const queue = queueView(this.world, eid);
      if (queue !== undefined) {
        unit.queuedOrders = queue.map((order) =>
          'depth' in order && order.depth !== undefined
            ? { kind: order.kind, x: order.x, y: order.y, depth: order.depth }
            : { kind: order.kind, x: order.x, y: order.y }
        );
      }
      if (Posture.hold[eid] === 1) unit.holding = true;
      if (Posture.engage[eid] === 1) {
        unit.engaging = { x: Posture.engageX[eid]!, y: Posture.engageY[eid]! };
      }
      if (hasComponent(this.world, DepthOrder, eid) && DepthOrder.active[eid] === 1) {
        unit.depthOrder = DepthOrder.targetM[eid]!;
      }
      if (hasComponent(this.world, DepthOrder, eid) && DepthOrder.follow[eid] === 1) {
        unit.followFloor = true;
      }
      // Own information only: the player's own sour clock on their own hull
      // (docs/systems-depth.md §2). Absent while clean, so the common case
      // costs the payload nothing.
      if (Pressure.sourS[eid]! > 0) {
        unit.sourS = Pressure.sourS[eid]!;
      }
      if (
        hasComponent(this.world, Countermeasure, eid) &&
        Countermeasure.cooldownRemainingS[eid]! > 0
      ) {
        unit.decoyCooldownS = Countermeasure.cooldownRemainingS[eid]!;
      }
      // By the component `deployNoisemaker` and `layMine` ask for, so the mark
      // cannot part from what they refuse. Only a mission withholds it from a
      // hull with a gun (`spawnUnit`'s `weaponsCold`, docs/ui-ux.md §7).
      if (statsFor(unit.kind).attackDamage > 0 && !hasComponent(this.world, Countermeasure, eid)) {
        unit.weaponsCold = true;
      }
      if (hasComponent(this.world, DecoyMagazine, eid)) {
        unit.decoys = DecoyMagazine.decoys[eid]!;
        if (DecoyMagazine.layCooldownS[eid]! > 0) {
          unit.decoyLayCooldownS = DecoyMagazine.layCooldownS[eid]!;
        }
      }
      if (hasComponent(this.world, Magazine, eid)) {
        unit.torpedoes = Magazine.torpedoes[eid]!;
        if (Magazine.rearmRemainingS[eid]! > 0) {
          unit.rearmRemainingS = Magazine.rearmRemainingS[eid]!;
        }
      }
      // The Spinner's grown magazine, on the same terms as the torpedo one: a
      // count that only refills at a nursery is a supply line, and it is the
      // owner's own (docs/units.md, the Spinner).
      if (hasComponent(this.world, MineMagazine, eid)) {
        unit.mines = MineMagazine.mines[eid]!;
      }
      // The clock `layMine` refuses on, whichever the hull lays from.
      if (hasComponent(this.world, Laying, eid) && Laying.remainingS[eid]! > 0) {
        unit.layingS = Laying.remainingS[eid]!;
      }
      if (at !== eid) unit.aboard = at;
      if (hasComponent(this.world, Embarking, eid)) unit.embarking = Embarking.carrier[eid]!;
      if (hasComponent(this.world, Craft, eid)) unit.launchedBy = Craft.carrier[eid]!;
      if (hasComponent(this.world, Hold, eid)) {
        unit.hold = { berths: Hold.berths[eid]!, used: Hold.used[eid]! };
      }
      if (hasComponent(this.world, LandingGrant, eid) && LandingGrant.remainingS[eid]! > 0) {
        unit.landingGrantS = LandingGrant.remainingS[eid]!;
      }
      if (hasComponent(this.world, Harvester, eid)) {
        unit.cargo = Harvester.cargo[eid]!;
        unit.cargoKind = Harvester.cargoKind[eid] as ResourceKind;
        unit.throttle = Harvester.throttle[eid] as HarvestThrottle;
        // Stalled-with-reason only: a parked or fresh hull carries no reason,
        // so `idle` stays absent for every quiet the player chose (§5).
        if (Harvester.mode[eid] === HarvestMode.Idle && Harvester.idleReason[eid]! > 0) {
          unit.idle = (Harvester.idleReason[eid]! - 1) as HarvestIdleReason;
        }
        if (Harvester.mode[eid] !== HarvestMode.Idle) unit.harvesting = true;
      }
      out.push(unit);
    }
    return out;
  }

  /**
   * A player's own ordnance in the water.
   *
   * Sent in full, like their hulls, and for the same reason: it is theirs. The
   * enemy's view of the same torpedo goes through the Echo Layer as an ordinary
   * contact, which is what makes "you always hear it coming" a property of the
   * simulation rather than a favour the renderer does.
   */
  private collectOwnOrdnance(slot: number): OwnOrdnance[] {
    const out: OwnOrdnance[] = [];
    const shots = this.inSpawnOrder(this.ordnanceOwners(this.world));
    for (let i = 0; i < shots.length; i++) {
      const eid = shots[i]!;
      if (Owner.slot[eid] !== slot) continue;

      out.push({
        id: eid,
        kind: Ordnance.kind[eid] as OrdnanceKind,
        x: Position.x[eid]!,
        y: Position.y[eid]!,
        depth: Position.depth[eid]!,
        heading: Ordnance.heading[eid]!,
        sig: Acoustic.sig[eid]!,
        remainingS: Ordnance.remainingS[eid]!,
      });
    }
    return out;
  }

  private collectOwnStructures(slot: number): OwnStructure[] {
    const out: OwnStructure[] = [];
    const yards = this.inSpawnOrder(this.structureOwners(this.world));
    for (let i = 0; i < yards.length; i++) {
      const eid = yards[i]!;
      if (Owner.slot[eid] !== slot) continue;

      let buildProgress = 1;
      if (hasComponent(this.world, UnderConstruction, eid)) {
        const total = UnderConstruction.totalS[eid]!;
        buildProgress = total > 0 ? 1 - UnderConstruction.remainingS[eid]! / total : 1;
      }

      const line = this.world.production.get(eid);
      let queueProgress = 0;
      if (line !== undefined && line.queue.length > 0) {
        const total = statsFor(line.queue[0]!).buildTimeS;
        queueProgress = total > 0 ? 1 - line.remainingS / total : 1;
      }

      const structure: OwnStructure = {
        id: eid,
        kind: Structure.kind[eid] as StructureKind,
        x: Position.x[eid]!,
        y: Position.y[eid]!,
        depth: Position.depth[eid]!,
        hp: Health.hp[eid]!,
        maxHp: Health.max[eid]!,
        sig: Acoustic.sig[eid]!,
        buildProgress,
        queue: line !== undefined ? [...line.queue] : [],
        queueProgress,
      };
      if (line?.refit !== undefined) {
        const total = line.refit.totalS;
        structure.refit = {
          kind: line.refit.kind,
          progress: total > 0 ? 1 - line.refit.remainingS / total : 1,
        };
      }
      const rally = this.world.rallies.get(eid);
      if (rally !== undefined) structure.rally = { x: rally.x, y: rally.y };
      if (Structure.deaf[eid] === 1) structure.deaf = true;
      out.push(structure);
    }
    return out;
  }
}

/** Re-exported so the room layer does not need to reach into sim internals. */
export { Terrain, statsFor };
