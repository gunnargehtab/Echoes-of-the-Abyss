/**
 * Simulation world: the bitecs world plus the side tables and terrain that
 * back it.
 */

import { createWorld, addEntity, addComponent, hasComponent, type IWorld } from 'bitecs';
import {
  CONSTRUCTION,
  CRYSTAL,
  ECONOMY,
  SEPARATION,
  Faction,
  HarvestThrottle,
  ResourceKind,
  SelfEventKind,
  type HarvestIdleReason,
  type Loss,
  type LossCause,
  FaunaStage,
  faunaStatsFor,
  ordnanceStatsFor,
  ORDNANCE,
  OrdnanceKind,
  RefitKind,
  refitHullFactor,
  refittedPressureRating,
  torpedoMagazineFor,
  type AmbientBand,
  type ResolutionTier,
  type DrawReport,
  type FaunaSpecies,
  type Stockpile,
  StructureKind,
  UnitKind,
  statsFor,
  deliveryDepthM,
  effectivePressureRating,
  structureStatsFor,
} from '@echoes/shared';
import {
  Acoustic,
  Countermeasure,
  DepthOrder,
  Flightdeck,
  Harvester,
  HarvestMode,
  Fauna,
  Health,
  Heading,
  Hold,
  HullEffect,
  Magazine,
  MineMagazine,
  MoveOrder,
  Ordnance,
  Owner,
  Position,
  Pressure,
  ResourceNode,
  DecoyMagazine,
  EngineOff,
  PingCadence,
  Seeder,
  Song,
  SilentRunning,
  StaticEmitter,
  Structure,
  UnderConstruction,
  Unit,
  Velocity,
  Veterancy,
  Weapon,
  Posture,
} from './components.ts';
import { DriftHealth } from './drift.ts';
import { DRIFT_SLOT } from './systems/fauna.ts';
import { EchoMarkLayer } from './echoMarks.ts';
import type { Hazard } from './systems/hazards.ts';
import { Rng } from './rng.ts';
import { newStepWork, type StepWork } from './stepWork.ts';
import { SpatialHash } from './spatialHash.ts';
import type { QueuedOrder } from './systems/orderQueue.ts';
import { Detour } from './detour.ts';
import { Pathfinder, type PathPlan } from './pathfinding.ts';
import type { MovedEnd } from './systems/separation.ts';
import { Terrain } from './terrain.ts';

/**
 * How many buckets a seeker's first sense is spread across.
 *
 * Twelve, matching the 60 Hz ticks in one 0.2 s seeker interval, so consecutive
 * ordnance lands on consecutive ticks and a salvo spreads perfectly flat.
 */
const SEEKER_STAGGER_STEPS = 12;

/**
 * Per-player mutable economy state. Lives outside the ECS: it is per-slot,
 * not per-entity.
 *
 * A `Stockpile` in shared's terms — the same three accounts the snapshot
 * carries to the shell — so the server refuses and debits with the same
 * `affords` and `charge` the command bar greys its buttons with, on the same
 * `priceOf` sum (economy.ts). There is no fourth account: Thermal Draw is a
 * rate and lives in `draw`, below.
 */
export interface PlayerEconomy extends Stockpile {
  nodules: number;
  /** Resonance Crystal — the tech gate, mined only in the Abyssal band. */
  crystal: number;
  /**
   * Biomass — rendered fauna (docs/economy.md §2, docs/bestiary.md §5).
   *
   * The Directorate's channel at full rate, everyone else at a fraction via
   * Consortium rendering contracts. The elegant part of the faction design:
   * fauna are drawn to your noise, and the Directorate is paid for what your
   * noise attracts.
   */
  biomass: number;
}

/** One structure's production line: FIFO of unit kinds, head in progress. */
export interface ProductionQueue {
  queue: UnitKind[];
  /** Seconds of build time remaining on queue[0]. */
  remainingS: number;
  /**
   * The refit this line is running, if it is running one
   * (docs/systems-progression.md §2).
   *
   * On the same record as the hull queue rather than beside it, because they
   * are the same yard-time: "a refit occupies that line exactly as a hull
   * does: for its build time the Slipway runs at 70 and launches nothing."
   * `productionSystem` burns this clock *instead of* the queue's, so a hull
   * mid-build is paused rather than cancelled — the yard is busy, not
   * emptied.
   */
  refit?: { kind: RefitKind; remainingS: number; totalS: number };
}

/**
 * The simulation world.
 *
 * **Every field here is named on one of the three lists at the foot of
 * `sim/stateHash.ts`** — hashed, covered by something the hash already mixes,
 * or derived — and the build fails naming your field until it is. Adding state
 * here and forgetting the fingerprint is the mistake this world has made four
 * times over (#620): a third economy account, the hazards' timers, the Drift
 * grid, and what a creature was doing. Decide which list before you write the
 * field, and say why in its comment either way.
 */
export interface SimWorld extends IWorld {
  terrain: Terrain;
  /**
   * The map's re-homed ambient species (`MapDefinition.ambientBands`) — the
   * one piece of map data the Drift reads after the terrain is built, because
   * where a cluster *rests* is decided here and not in the profile
   * (docs/bestiary.md §4). Empty for every map that keeps the profile's band.
   */
  ambientBands: Partial<Record<FaunaSpecies, AmbientBand>>;
  /**
   * Hulls and structures hold clear in depth as well as in plan
   * (`MapDefinition.volumetric`): the development crater, by the owner's choice
   * on #1754 (docs/free-water-slice.md §9), and the Kelp Labyrinth (#2370,
   * docs/systems-depth.md §2). False everywhere else, so what it lifts moves no
   * hull on another map.
   */
  volumetric: boolean;
  /**
   * A route may climb and dive round ground too: the crater alone. A route's
   * dive is as loud as an ordered one, which is why the Labyrinth, a map of
   * walls played for silence, keeps its routes in the plane.
   */
  volumetricRoutes: boolean;
  /** Monotonic fixed-step tick counter. */
  tick: number;
  /** Seconds per fixed step. */
  dt: number;
  /** slot -> stockpile. */
  economies: Map<number, PlayerEconomy>;
  /** producing structure eid -> its queue. */
  production: Map<number, ProductionQueue>;
  /**
   * The fleet-wide refits each navy has bought, by slot
   * (docs/systems-progression.md §2).
   *
   * Simulation state, like the order queue and the rallies, and for the same
   * reason: a reconnecting player's fleet is still refitted. Read live by the
   * systems that own what three of the five move — speed and the depth rates,
   * a full magazine, a full hold — and so hashed as a set, by slot
   * (`stateHash`): those three write nothing on a hull when they land.
   */
  refits: Map<number, Set<RefitKind>>;
  /**
   * Rally points, by producing structure (#435): where a hull goes the tick
   * it launches. Simulation state, like the order queue and for the same
   * reason — a reconnecting player's yard still sends its hulls where it was
   * told to.
   */
  rallies: Map<number, { x: number; y: number }>;
  /**
   * What each carrier has aboard, by carrier entity, in boarding order —
   * docs/systems-echo.md §3, systems/carrying.ts. Simulation state, like the
   * order queue and for the same reason: a reconnecting player must get
   * their hold back. Hashed, because a hull in a hold is a hull the state
   * hash would otherwise not see (it has no Position). Dropped with the
   * carrier in `reap`, exactly as the rallies are.
   */
  holds: Map<number, number[]>;
  /**
   * What each carrier has in the water, by carrier entity, in launch order —
   * docs/systems-combat.md §15, systems/flight.ts. The mirror image of
   * `holds`, and kept for the opposite reason: a craft has a `Position` and is
   * found by every query there is, so this is not how it is *seen* but how a
   * deck knows how many of its own are out — the half of `capacity` that is
   * not `Flightdeck.aboard`. Dropped with the carrier in `reap`, where the
   * flight dies with it.
   */
  flights: Map<number, number[]>;
  /**
   * Sounding Spires whose PR grant is load-bearing this tick — an allied
   * unit under the aura is actually below its own rating. Written by the
   * auras system, read by acoustics: a projecting spire sings at SIG 80.
   */
  spireActive: Set<number>;
  /**
   * Bio-reactors that actually rendered crop this tick — written by the flora
   * system, read by acoustics: a working reactor sits at its spec'd SIG 50
   * and one whose bed is bare drops back to a hum (docs/systems-flora.md §2).
   *
   * The same arrangement `spireActive` uses, and for the same reason: whether
   * a structure is *working* is a question only its own system can answer,
   * and acoustics rebuilds SIG from scratch every tick.
   */
  reactorActive: Set<number>;
  /**
   * Bloom-share gardens — docs/systems-flora.md §2, and docs/economy.md §6.
   *
   * The beds themselves, held by reference into `hazards` rather than copied:
   * *a bloom node is a bed*, so the garden that pays the Commune and the kelp
   * field that hides them are one object and cannot drift apart. A separate
   * position list was what let bloom-share be a tap with no supply — the
   * thing it paid out of was not the thing anybody could take away.
   *
   * Still ground rather than an entity, for the reason it always was: a bloom
   * is never mined and never a contact, so seating it in the ECS would hand it
   * to queries (targeting, the Echo pass) that have no business seeing it.
   * Read every tick by `bloomShareSystem`.
   */
  blooms: Hazard[];
  /**
   * Hulls whose SIG is floored at an authored figure while a mission's
   * hold-and-cut lift runs — eid to the stated loudness. Written by the
   * mission runtime on the Echo tick, read by acoustics at 60 Hz, in the
   * `spireActive` arrangement: cleared and rebuilt whole on every mission
   * pass, so a finished or abandoned cut cannot leave a stale floor on a
   * recycled entity id. Empty in every skirmish.
   */
  liftCutSig: Map<number, number>;
  /**
   * The same, for a mission's sounding — eid to the SIG §4 states a sounding is
   * taken at, held while the twenty seconds run.
   *
   * A second map rather than a second writer into `liftCutSig`, because each is
   * cleared and rebuilt whole by its own mission pass: sharing one map would
   * make the order of `applyLifts` and `applySoundings` load-bearing, and the
   * second one to run would wipe the first one's floors. Two integer compares
   * per emitter in a skirmish, both gated on an empty map.
   */
  soundingSig: Map<number, number>;
  /**
   * A siege hull's working SIG while it is engaged — the Furnace's cutters at
   * 75, the Tocsin's bell at 88, the Lure's song at 55
   * (docs/systems-combat.md §9).
   *
   * `liftCutSig`'s arrangement a third time, and for its reason: the systems
   * that know a hull is working (combat, siege) are not the system that
   * computes SIG, and both run before it. Cleared and rebuilt every tick, so a
   * hull that stopped cutting is quiet on the next pass with nothing to undo.
   */
  siegeWorkSig: Map<number, number>;
  /**
   * Rectangles a mission has made habitable, and the Pressure Rating each
   * grants over a hull's own — `MissionRegion.pressureBonus`, and the
   * `ground` beat that turns one on.
   *
   * `liftCutSig`'s arrangement with one difference, and the difference is the
   * point: it is keyed on **ground rather than on entities**, so `aurasSystem`
   * tests containment itself and the grant is exact on the tick a hull crosses
   * the line rather than stale until the next mission pass. A per-eid map
   * would have been the closer copy and the wrong one — a hull that leaves a
   * furrow is out of the furrow, and crush is charged at 60 Hz.
   *
   * Cleared and rebuilt whole on every mission pass, so a grant cannot outlive
   * the beat that wrote it. Empty in every skirmish, and the read is gated on
   * that.
   */
  regionPressureBonus: { x: number; y: number; widthM: number; heightM: number; bonus: number }[];
  /**
   * Hulls carrying a mission commander's one authored act this tick — eid to
   * the speed multiplier it grants (docs/characters.md; `MissionCommanderAbility`).
   *
   * `liftCutSig`'s arrangement in every respect: written by the mission runtime
   * on the Echo tick, read by movement at 60 Hz, cleared and rebuilt whole on
   * every mission pass so an expired act cannot leave a stale bonus on a
   * recycled entity id. Empty in every skirmish, and the read is gated on that.
   *
   * A speed multiplier and not a component, because the effect is authored,
   * bounded and re-derived from the runtime's own clock every pass — the same
   * argument the cut floor makes. A component would be a second place the
   * fifteen seconds are counted.
   */
  commanderHaste: Map<number, number>;
  /**
   * Hulls the same act lifts Silent Running's **speed** penalty from — the
   * immunity half of docs/characters.md's Convocation. The SIG floor is
   * untouched and stays untouched: docs/mission-convocation.md §4 is explicit
   * that a convocation makes the plateau fast and does not make it inaudible.
   *
   * A separate set rather than a flag inside `commanderHaste`, because an
   * ability may author either half without the other and a sentinel value in a
   * multiplier map would be a second meaning for a number.
   */
  commanderSilentImmune: Set<number>;
  /**
   * Hulls a mission's escort hold is keeping still this pass
   * (docs/mission-sorrowgate.md §8): `liftCutSig`'s arrangement, written by
   * the mission runtime and cleared and rebuilt whole on every pass. The order
   * queue reads it so a held hull's plan waits where it is, drawn and hashed,
   * rather than popping a leg into the hold each pass until only its last was
   * left to give back (#1322). Empty in every skirmish.
   */
  movementHeld: Set<number>;
  /**
   * Names of the places whose own voices are in the water, which
   * `StaticEmitter.place` counts into (docs/ui-ux.md §10.5, #2567). A component
   * holds numbers and a name is not one. Empty in every skirmish.
   */
  placeNames: string[];
  /**
   * Standing Wave corridors — docs/systems-echo.md §7, and the mission that
   * teaches them (docs/mission-standing-wave.md §4).
   *
   * Each is two Sounding Spires that paired, by **match-local id** rather than
   * by entity id, for the reason every other cross-tick handle in this world
   * is: bitecs recycles ids, and a corridor keyed on one would quietly re-form
   * between a dead node and whatever inherited its id. Written by
   * `standingWaveSystem` and by nothing else; read by the PF rebuild, by
   * acoustics through `spireActive`, and by the mission runtime for its own
   * player's nodes. Empty in every match that raises no Spire.
   */
  corridors: { a: number; b: number }[];
  /**
   * Every node that has ever paired, by match-local id — the "decided once"
   * half of §4's rule. A node stays in here after its partner dies, which is
   * what stops a third node inheriting the dead one's place and swinging a
   * kill-line across ground somebody was standing on.
   */
  pairedNodes: Set<number>;
  /**
   * Every Sounding Spire this world has seen *under construction*, by
   * match-local id — and therefore the only ones that will ever complete.
   *
   * §4's rule is "at the moment it completes", and a prebuilt structure skips
   * the construction path it would have to finish to be offered a partner.
   * docs/mission-rim-deposits.md §4 and docs/mission-conclave-chord.md §3
   * both seat Spires inside pairing range of each other on exactly that
   * reading — two grants raised at one turn of one tide are not an interval
   * — so the pass keeps the set rather than inferring it, and a lattice cut
   * thirty years ago hums at 30 all tide.
   */
  nodeSites: Set<number>;
  /**
   * What a standing corridor struck on the last tick, and the set it fills on
   * this one, so the owner is told of the blow on entry rather than sixty
   * times a second (`standingWaveSystem`). On the world rather than in the
   * module, because module state is every match's in the process: a second
   * room with no corridor cleared it between this room's ticks, and the blow
   * was told again every Echo pass (#1308). By entity id, which is safe for
   * one tick: bitecs reissues a freed id only once a thousand are queued.
   */
  corridorStruck: { last: Set<number>; next: Set<number> };
  /**
   * The simulation's only source of randomness. Seeded per match and part of
   * simulation state — see sim/rng.ts. Nothing in sim/ may call Math.random().
   */
  rng: Rng;
  /**
   * Match-local entity ids, and the reverse map.
   *
   * bitecs allocates entity ids from a *process*-global counter, so the same
   * match run twice in one process gets different ids for the same hulls.
   * That is harmless while an id never leaves the process — but a replay is
   * exactly an id leaving the process, and replaying raw ids into a fresh
   * world addresses entities that do not exist there.
   *
   * So every spawned entity also gets an id that counts from zero within this
   * world. Replays speak that language; see sim/replay.ts.
   */
  localOfEid: Map<number, number>;
  eidOfLocal: Map<number, number>;
  nextLocalId: number;
  /**
   * Highest entity id ever handed out by this world.
   *
   * bitecs sizes every component store to the world's capacity (100,000) at
   * creation, so `Owner.slot.length` is that capacity forever, not the number
   * of entities in the match. Several passes walk entity ids ascending rather
   * than through a query — correctly, for small per-slot filtered reads — and
   * bounding those walks by the store length made each one scan 100,000 slots
   * to find the ~200 that exist. `driftTick` does it at 60 Hz.
   *
   * This is the bound they actually want: ids are dense from 0, so every live
   * entity is <= this. Maintained by `registerEntity`, which every spawn path
   * calls; `entityHighWaterCoversAllEntities` in test/world.test.ts fails if a
   * future spawn path forgets, because the alternative failure is silent —
   * an entity the Echo pass and the Drift simply never look at.
   */
  maxEid: number;
  /**
   * Broadphase for hull separation, rebuilt every tick. Separate from the
   * Echo Layer's: that one is sized for kilometre-scale audibility, this one
   * for hull-scale overlap, and sharing a grid would make both worse.
   */
  unitGrid: SpatialHash;
  /** Reused query buffer, so separation allocates nothing per tick. */
  separationBuffer: number[];
  /**
   * Counted work on the 60 Hz path for the tick in progress — see
   * sim/stepWork.ts for why it is counted rather than timed. Zeroed at the top
   * of every step by `Match.step`, so a system may only ever add to it.
   */
  stepWork: StepWork;
  /**
   * Broadphase for hull-against-structure separation, rebuilt every tick from
   * the standing structures. Its own grid rather than an entry in `unitGrid`
   * because the two passes query different radii — a hull against the widest
   * hull, and a hull against the widest footprint — and one grid holding both
   * would hand each pass the other's candidates to reject.
   */
  structureGrid: SpatialHash;
  /**
   * The levels those structures block between, each once, as pairs of the depth a
   * work stands at and the height it is drawn: filled beside `structureGrid`, on
   * volumetric ground alone. The depth system asks it first, so a climb or a dive
   * that meets no work's foot or roof costs no query (`holdOffWorks`).
   */
  workLevels: number[];
  /**
   * Broadphase for torpedo fuses, rebuilt each tick a torpedo is in the water.
   *
   * A third grid rather than a reuse of either of the others, for the reason
   * given above: `unitGrid` holds only hulls, and a fuse has to be able to
   * detonate on a Foundry. Sized for the fuse envelope (a few hundred metres at
   * most) rather than for audibility.
   */
  fuseGrid: SpatialHash;
  /** Reused query buffer for the above. */
  fuseBuffer: number[];
  /**
   * Pending orders per unit — the plan behind the order it is executing.
   * Simulation state, not a client convenience: a reconnecting player must
   * get their plan back (see sim/systems/orderQueue.ts).
   */
  orderQueues: Map<number, QueuedOrder[]>;
  /**
   * The route each moving hull is following (#431), by entity. Derived
   * state — from position, order and ground, but for what `PathPlan` excepts —
   * so not hashed; dropped with the entity like the order queue is, and for the
   * same reason.
   */
  paths: Map<number, PathPlan>;
  /**
   * Where a move was ordered to, for a hull whose order a work or a wedge has since ended
   * somewhere nearer (`separation.ts`). Nothing that steers a hull reads it: a mission counting
   * who came asks where they were sent (docs/ui-ux.md §10.5, #2595). Derived, like the route, and
   * dropped with the entity like it.
   */
  movedEnds: Map<number, MovedEnd>;
  /**
   * The parties a mission spares that nobody has fired on yet, by their place in it
   * (`systems/spared.ts`). Every hull of one carries `Spared`, and this outlives the last of them: a
   * truce nobody broke is still one when the hulls are gone. Empty in a skirmish. Not hashed, as
   * the tag is not.
   */
  truces: Set<number>;
  /**
   * The best tier anybody else holds on a hull of each slot, as of the last Echo pass: what
   * `ExposureReport.tier` says with the buildings left out. Read by a mission's tally of who was
   * heard (docs/mission-in-writing.md §8, #2604).
   */
  hullsHeldAt: Map<number, ResolutionTier>;
  /** One search's worth of scratch, sized to the terrain grid once. */
  pathfinder: Pathfinder;
  /** The way round buildings for a hull one holds (sim/detour.ts). Scratch, like the pathfinder. */
  detour: Detour;
  /**
   * Things that happened to a player's own force this tick, drained into the
   * Echo snapshot and cleared.
   *
   * Held on the world rather than passed back through return values because
   * they are raised deep inside systems — a firing spike is raised by combat,
   * a transmission by the command path — and threading a channel through every
   * one of those would be a worse cost than a list the drain empties.
   */
  selfEvents: PendingSelfEvent[];
  /**
   * Slots owed the Sounder's answering call on the next snapshot they are sent
   * (docs/audio-direction.md §5, #2231). Drained like `selfEvents`, and a set
   * because two of them calling at one instant is one call.
   */
  sounderCalls: Set<number>;
  /**
   * When each Sounder was last after each slot, keyed by the pair: what makes a
   * call news. Read by nothing but the line that raises one.
   */
  sounderAfter: Map<number, number>;
  /**
   * Acoustic residue. Lives on the world rather than on the terrain because
   * terrain is static map data shipped to clients wholesale, and residue is
   * neither — it is match state, resolved per listener.
   */
  marks: EchoMarkLayer;
  /**
   * Environmental hazards, seeded from the map.
   *
   * Simulation state and not map data: a hazard's *site* comes from the map
   * and never changes, but its phase and timers are part of the match.
   */
  hazards: Hazard[];
  /**
   * Thermal Draw per slot. A rate, recomputed every tick and never banked.
   *
   * Kept beside the economies rather than inside them precisely so nobody is
   * tempted to add to it — `PlayerEconomy` holds stockpiles, and this is not
   * one (docs/economy.md §2).
   */
  draw: Map<number, DrawReport>;
  /** Drift Health per region — docs/bestiary.md §6. The map can be killed. */
  drift: DriftHealth;
  /** Scratch: summed SIG per Drift region, rebuilt each tick. */
  driftNoise: Float32Array;
  /**
   * Entities the *map* killed this tick, cleared at the top of every step.
   *
   * Biomass is rendered fauna — you killed it, you are paid for it
   * (docs/bestiary.md §5). `payBiomass` approximates "you" as the nearest
   * entity with an owner, and defends that with "the same answer in every case
   * that matters", which held while every fauna death was a weapon kill. Once
   * hazards began reporting their kills that stopped being true: an eruption
   * kills a creature with no player involved, and the nearest hull could be
   * kilometres away and asleep. Deaths listed here skip the payout.
   *
   * Drift health is *not* excused: the region really did lose a creature, so
   * `recordKill` still runs.
   */
  environmentalDeaths: Set<number>;
  /**
   * What the water or the depth killed this tick, cleared with the set above.
   *
   * Written by the pass that took the last of the hull, because by the time
   * `Match.reap` makes the death real a hull at zero looks the same whatever
   * took it there. What is not in here fell to a weapon, a creature or a beat,
   * and its owner is told no cause (`Loss.cause`).
   */
  lossCauses: Map<number, LossCause>;
}

/** A self-event before it is bucketed by slot. `eid`, not a match-local id. */
export interface PendingSelfEvent {
  kind: SelfEventKind;
  eid: number;
  /**
   * Who is told, resolved here rather than at the drain.
   *
   * The drain runs at 5 Hz and `reap` runs at 60, so an entity raising an
   * event can be gone — components and all — before anybody reads it. Asking
   * `Owner.slot` at drain time therefore silently dropped exactly the events
   * that matter most: the blow that killed the hull. Ownership is a fact at
   * the moment of the event, so it is captured at the moment of the event.
   */
  slot: number;
  bearing?: number;
  /**
   * `Fired` only: what the gun shot at and where the gun stood. Turned into a
   * bearing at the drain, against the point the owner was shown of that
   * target, never its true position (#1511).
   */
  target?: number;
  fromX?: number;
  fromY?: number;
  /** `HarvesterIdle` only — why the hull ran out of work. */
  idleReason?: HarvestIdleReason;
  /** `Lost` only — read off the entity while it is still there to be read. */
  loss?: Loss;
  /** `Ping` only — a picket's own cadence sent it, and nobody ordered it. */
  routine?: boolean;
  /** `Damaged` only — what bites is a line the hull's own commander raised. */
  ownLine?: true;
}

/**
 * Raise a self-event, addressed to whoever owns the entity right now.
 *
 * No-op for an entity with no owner: nothing to tell, and nobody to tell.
 */
export function raiseSelfEvent(world: SimWorld, event: Omit<PendingSelfEvent, 'slot'>): void {
  if (!hasComponent(world, Owner, event.eid)) return;
  world.selfEvents.push({ ...event, slot: Owner.slot[event.eid]! });
}

/**
 * Give an entity its match-local id. Called by every spawn path, so an entity
 * that can be commanded always has one.
 */
export function registerEntity(world: SimWorld, eid: number): number {
  const local = world.nextLocalId++;
  world.localOfEid.set(eid, local);
  world.eidOfLocal.set(local, eid);
  // Never decreases, so a recycled id after removeEntity stays covered.
  if (eid > world.maxEid) world.maxEid = eid;
  return local;
}

/** Match-local id for an entity, or undefined if it was never registered. */
export function localIdOf(world: SimWorld, eid: number): number | undefined {
  return world.localOfEid.get(eid);
}

/**
 * Order two entities by when they were spawned: by match-local id, which
 * `registerEntity` hands out in spawn order (#1279). Raw id order is the same
 * only on fresh ids; a match seated on ids a disposed one handed back holds
 * them in the order they were freed. The burned sentinel is the one
 * unregistered id, and sorts first.
 */
export function compareSpawnOrder(world: SimWorld, a: number, b: number): number {
  return (world.localOfEid.get(a) ?? -1) - (world.localOfEid.get(b) ?? -1) || a - b;
}

/** Entity for a match-local id, or 0 — which every command path rejects. */
export function eidOfLocalId(world: SimWorld, local: number): number {
  return world.eidOfLocal.get(local) ?? 0;
}

/**
 * `driftCarry` is docs/campaign.md §2 rule 5 — what an earlier mission on this
 * same map left behind. Absent is a first visit, and every skirmish.
 */
export function createSimWorld(
  terrain: Terrain,
  dt: number,
  seed: number,
  driftCarry?: readonly number[] | null
): SimWorld {
  const world = createWorld() as SimWorld;
  world.terrain = terrain;
  world.ambientBands = {};
  world.volumetric = false;
  world.volumetricRoutes = false;
  // The map is built; from here, a cell write is something that happened in
  // the match. That is the distinction the wire and the state hash both need
  // (#197) — the join payload already carries the constructed ground.
  terrain.markBaseline();
  world.tick = 0;
  world.dt = dt;
  world.economies = new Map();
  world.production = new Map();
  world.refits = new Map();
  world.rallies = new Map();
  world.holds = new Map();
  world.flights = new Map();
  world.spireActive = new Set();
  world.reactorActive = new Set();
  world.blooms = [];
  world.liftCutSig = new Map();
  world.soundingSig = new Map();
  world.siegeWorkSig = new Map();
  world.regionPressureBonus = [];
  world.commanderHaste = new Map();
  world.commanderSilentImmune = new Set();
  world.movementHeld = new Set();
  world.placeNames = [];
  world.corridors = [];
  world.pairedNodes = new Set();
  world.nodeSites = new Set();
  world.corridorStruck = { last: new Set(), next: new Set() };
  world.rng = new Rng(seed);
  world.localOfEid = new Map();
  world.eidOfLocal = new Map();
  world.nextLocalId = 0;
  world.maxEid = 0;
  world.unitGrid = new SpatialHash(SEPARATION.CELL_M);
  world.separationBuffer = [];
  world.stepWork = newStepWork();
  world.structureGrid = new SpatialHash(SEPARATION.CELL_M);
  world.workLevels = [];
  world.fuseGrid = new SpatialHash(SEPARATION.CELL_M);
  world.fuseBuffer = [];
  world.orderQueues = new Map();
  world.paths = new Map();
  world.movedEnds = new Map();
  world.truces = new Set();
  world.hullsHeldAt = new Map();
  world.pathfinder = new Pathfinder(terrain.cols, terrain.rows);
  world.detour = new Detour();
  world.selfEvents = [];
  world.sounderCalls = new Set();
  world.sounderAfter = new Map();
  world.marks = new EchoMarkLayer();
  world.hazards = [];
  world.draw = new Map();
  world.drift = new DriftHealth(terrain.widthM, terrain.heightM, driftCarry);
  world.driftNoise = new Float32Array(world.drift.regionCount);
  world.environmentalDeaths = new Set();
  world.lossCauses = new Map();
  // Burn entity id 0 so components can use eid 0 as a "none" sentinel
  // (Weapon.orderedTargetEid, Harvester.nodeEid). bitecs hands out dense ids
  // from 0, so without this the first spawned entity would be untargetable.
  addEntity(world);
  return world;
}

export function economyFor(world: SimWorld, slot: number): PlayerEconomy {
  let economy = world.economies.get(slot);
  if (economy === undefined) {
    economy = { nodules: ECONOMY.STARTING_NODULES, crystal: 0, biomass: 0 };
    world.economies.set(slot, economy);
  }
  return economy;
}

/**
 * The band a species rests in on *this* map — its profile's, unless the map
 * re-homed it (docs/bestiary.md §4, "One species, two waters").
 *
 * The one place that answer is given. The seeder's floor test, a seeded
 * animal's resting depth, and the depth a released creature climbs home to
 * all read it, so a Kelp Forest cluster placed by a beat and one the seeder
 * scattered agree about where home is.
 */
export function ambientBandFor(world: SimWorld, species: FaunaSpecies): AmbientBand {
  const stats = faunaStatsFor(species);
  return (
    world.ambientBands[species] ?? {
      workingDepthM: stats.workingDepthM,
      seedSpreadM: stats.seedSpreadM,
    }
  );
}

/**
 * Put a creature on the map.
 *
 * Owned by `DRIFT_SLOT`, which is not a player — so the Echo Layer's
 * "different slot" test admits it for everybody, and every player resolves the
 * Drift exactly as they resolve each other. That is the whole trick behind
 * docs/bestiary.md §3: fauna are contacts because nothing marks them out as
 * anything else.
 */
export function spawnFauna(
  world: SimWorld,
  options: { species: FaunaSpecies; x: number; y: number; depth?: number }
): number {
  const stats = faunaStatsFor(options.species);
  const band = ambientBandFor(world, options.species);
  const eid = addEntity(world);
  registerEntity(world, eid);

  addComponent(world, Position, eid);
  Position.x[eid] = options.x;
  Position.y[eid] = options.y;
  // Where the species lives (docs/bestiary.md §4), capped by the ground under
  // it — a creature cannot sit below the sea floor any more than a hull can.
  // Every creature used to be seeded at a flat 300 m, which made the roster's
  // habitats decoration and put the Sounder on the Shelf.
  //
  // Ambient species are seeded *across* their band rather than at depth
  // (§4's "Seeded across" column): they never pursue, so their vertical
  // extent is entirely a property of this line. The offset walks the band on
  // the golden-ratio sequence keyed by match-local id — evenly spread, no
  // draw from the match RNG (a mission spawning one shoal must not shift
  // every later roll), and deterministic across processes for the reason the
  // sense stagger below gives.
  //
  // The band is the map's answer, not the profile's: a re-homed Tetherjelly
  // seeds across its Kelp Forest band on the map that named it (§4).
  let restingDepth = band.workingDepthM;
  if (band.seedSpreadM > 0) {
    const fraction = (((localIdOf(world, eid) ?? 0) * 0.6180339887498949) % 1) * 2 - 1;
    restingDepth += fraction * band.seedSpreadM;
  }
  Position.depth[eid] =
    options.depth ?? Math.min(restingDepth, world.terrain.floorAt(options.x, options.y));

  addComponent(world, Acoustic, eid);
  Acoustic.sig[eid] = stats.sigIdle;
  Acoustic.hyd[eid] = stats.hyd;
  Acoustic.pfFactor[eid] = 1;
  Acoustic.sigFactor[eid] = 1;
  // Nothing sounds a creature's spike today, only a hull's and a structure's,
  // but a spawn writes every field of its component (docs/invariants.md): a
  // hull that died inside its spike leaves it under the id (#1273).
  Acoustic.spikeRemainingS[eid] = 0;
  Acoustic.spikeAmount[eid] = 0;
  Acoustic.loud[eid] = 0;

  addComponent(world, Health, eid);
  Health.hp[eid] = stats.maxHp;
  Health.max[eid] = stats.maxHp;

  addComponent(world, Owner, eid);
  Owner.slot[eid] = DRIFT_SLOT;
  // Faction is meaningless for a creature; it is never sent, because the
  // contact assembly only reads it for entities that are Units or Structures.
  Owner.faction[eid] = 0;

  addComponent(world, Fauna, eid);
  Fauna.species[eid] = options.species;
  Fauna.stage[eid] = FaunaStage.Ambient;
  Fauna.interestS[eid] = 0;
  Fauna.quietS[eid] = 0;
  Fauna.interestedS[eid] = 0;
  Fauna.coolingS[eid] = 0;
  Fauna.targetEid[eid] = 0;
  Fauna.heard[eid] = 0;
  // Staggered, so a whole herd does not listen on the same tick.
  //
  // From the *match-local* id, never the entity id. bitecs allocates entity
  // ids from a counter global to the process, so two matches built in one
  // process would stagger their herds differently and diverge — the same trap
  // that bit the state hash and replays.
  Fauna.senseS[eid] = ((localIdOf(world, eid) ?? 0) % 30) / 60;
  Fauna.homeX[eid] = options.x;
  Fauna.homeY[eid] = options.y;
  Fauna.homeDepth[eid] = band.workingDepthM;
  // Nothing is born under a beat; the runtime raises this when one takes hold.
  Fauna.driven[eid] = 0;
  // Nor shot before it was born — the recycled-id argument below.
  Fauna.struck[eid] = 0;
  Fauna.struckBy[eid] = 0;
  // Nobody has rendered it yet, and -1 is "nobody" rather than slot zero:
  // bitecs recycles ids, so a creature born into a dead raider's id would
  // otherwise arrive already owing its Biomass to whoever shot that hull.
  Fauna.renderedBySlot[eid] = -1;
  // Written even for species that never scavenge or scatter — bitecs recycles
  // entity ids, and a creature born on a dead swarm's id must not inherit its
  // wreck, nor a shoal a dead shoal's fright.
  Fauna.scavengeMarkId[eid] = 0;
  Fauna.scatterS[eid] = 0;

  return eid;
}

export interface SpawnEmitterOptions {
  /** A scripted party's slot — never the player's, who could then not hear it. */
  slot: number;
  faction: Faction;
  x: number;
  y: number;
  depth: number;
  /** Loudness through each strike window. */
  sig: number;
  /** Ticks from one strike window's start to the next. */
  periodTicks: number;
  /** Ticks of each period the emitter is loud. */
  onTicks: number;
  /** Authored durability — the chamber can be lost, and §8 prices that. */
  hp: number;
  /** The name it goes by: the place it is the voice of, or its own. Absent for all others. */
  place?: string;
}

/**
 * Place an authored static emitter — the taps (docs/mission-asset-recovery.md
 * §6): a periodic, patterned sound source that is audible and locatable but
 * not a unit.
 *
 * The ordnance shape, for the ordnance reason: Position, Acoustic, Owner and
 * Health and nothing else a hull would have, so movement, combat stats,
 * production and separation never see it — and the Echo Layer's contact
 * assembly classifies it as *nothing*. A Tier-3 resolution carries position and
 * depth and no kind, structure, species or faction: the water says only that
 * something in it is striking iron. One with a `place` is told by that name
 * there, and by nothing else (docs/ui-ux.md §10.5, #2567).
 *
 * `Acoustic.hyd` stays zero for `spawnOrdnance`'s reason — an emitter never
 * adds a contact to anybody's picture. `Acoustic.sig` starts at zero and is
 * derived every tick by acoustics from the authored pattern; the Owner slot is
 * a scripted party's, so every seated player resolves it through the same pair
 * loop, tier maths and opaque handles as any hull. Fauna hear it through their
 * own walk — "the Drift hears exactly what the column hears" — with no new
 * code on either path.
 */
export function spawnEmitter(world: SimWorld, opts: SpawnEmitterOptions): number {
  const eid = addEntity(world);
  registerEntity(world, eid);

  addComponent(world, Position, eid);
  Position.x[eid] = opts.x;
  Position.y[eid] = opts.y;
  Position.depth[eid] = opts.depth;

  addComponent(world, Acoustic, eid);
  Acoustic.sig[eid] = 0;
  Acoustic.hyd[eid] = 0;
  Acoustic.pfFactor[eid] = 1;
  Acoustic.sigFactor[eid] = 1;
  Acoustic.spikeRemainingS[eid] = 0;
  Acoustic.spikeAmount[eid] = 0;
  Acoustic.loud[eid] = 0;

  addComponent(world, Health, eid);
  Health.max[eid] = Math.max(1, opts.hp);
  Health.hp[eid] = Health.max[eid]!;

  addComponent(world, Owner, eid);
  Owner.slot[eid] = opts.slot;
  // Never sent: the contact assembly reads faction only for Units and
  // Structures, which is what keeps the taps belonging to nobody.
  Owner.faction[eid] = opts.faction;

  addComponent(world, StaticEmitter, eid);
  StaticEmitter.sig[eid] = opts.sig;
  // Clamped so an authored zero cannot turn the pattern modulo into NaN;
  // missions.test.ts rejects the literal before it gets here.
  StaticEmitter.periodTicks[eid] = Math.max(1, opts.periodTicks);
  StaticEmitter.onTicks[eid] = opts.onTicks;
  StaticEmitter.active[eid] = 1;
  // Written either way, as every field here is: an id comes back around.
  StaticEmitter.place[eid] = opts.place === undefined ? 0 : world.placeNames.push(opts.place);

  return eid;
}

export interface SpawnOrdnanceOptions {
  kind: OrdnanceKind;
  slot: number;
  faction: Faction;
  x: number;
  y: number;
  depth: number;
  /** Radians. Where it is pointing at release. */
  heading?: number;
  /** Where the launch believed the target was — the ghost, at Tier 2. */
  aimX?: number;
  aimY?: number;
  /** Seeker sensitivity; 0 for ordnance that does not seek. */
  seekerHyd?: number;
  /** Inherited from the launcher. Below the depth it covers, ordnance implodes. */
  pressureRating: number;
  /** Depth a charge is set to detonate at. Defaults to where it was released. */
  targetDepthM?: number;
  /**
   * This noisemaker was *laid* rather than deployed — the offensive half of the
   * same emitter (docs/systems-combat.md §5, "A screen, laid").
   *
   * The kind stays `Noisemaker`, and must: a seeker that could tell a laid
   * decoy from a dropped one would be a seeker that could tell a decoy from a
   * hull. What changes is only how loud it is and how long it lasts, which is
   * the difference between out-shouting one hull for a moment and being
   * mistaken for a hull for an approach.
   */
  laid?: boolean;
  /**
   * This shot is committed: it acquires on its first seeker pass and keeps what
   * it found, so a screen laid across its run does not turn it
   * (docs/units.md, the Lance).
   *
   * An option rather than a field the caller writes after the spawn returns,
   * because the spawn is the only place that can promise every `Ordnance` field
   * is written — see the "every field, every time" note below. Left off, the
   * shot is an ordinary one and re-acquires every pass.
   */
  locked?: boolean;
}

/**
 * Put ordnance in the water.
 *
 * It gets Position, Acoustic, Owner and Health and nothing else a hull would
 * have — no MoveOrder, no DepthOrder, no SilentRunning, no Unit. That is what
 * keeps movement, separation, production and the acoustics system from ever
 * seeing it: each of them queries on components ordnance does not carry, so
 * ordnance drops out of them by construction rather than by a check somebody
 * has to remember to write.
 *
 * `Acoustic.hyd` is left at zero on purpose. It is the field that makes an
 * entity a listener *for its owner* — the Echo pass and the residue read both
 * key off it — so a torpedo never adds a contact to its owner's picture.
 *
 * That closes the direct channel, and it is worth being precise about what it
 * does not close. An earlier version of this comment claimed the seeker
 * "reports to nobody", which was not true, and the imprecision is what let a
 * `locked` flag sit in the snapshot handing over "I have a firm solution on a
 * real hull" with no inference required. That flag is gone. What remains is a
 * *pursuit*, and a pursuit is visible because the commander must be able to see
 * where their own weapon is:
 *
 *   - `heading` is not the leak it looks like, and removing it would close
 *     nothing: `ordnanceSystem` moves the torpedo along its heading, so two
 *     consecutive positions — which the owner must be sent — give it back
 *     exactly. It is published because deriving it client-side is busywork.
 *   - The depth chase is the sharper one, and is also inherent. A torpedo
 *     matches its target's depth, so its own depth readout is roughly the
 *     target's, at a tier where `Contact.depth` would still be withheld.
 *   - A seeker takes the loudest emitter in its cone, which need not be what
 *     the player aimed at, so either channel can concern a hull they hold no
 *     contact on.
 *
 * All three are consequences of showing a player their own asset, so they are
 * documented as intended in docs/systems-combat.md §5 rather than papered over
 * here. What is bounded is the price: each costs a launched torpedo and expires
 * with it — the bargain Echo Marks strike (docs/systems-echo.md §7).
 */
export function spawnOrdnance(world: SimWorld, opts: SpawnOrdnanceOptions): number {
  const stats = ordnanceStatsFor(opts.kind);
  const eid = addEntity(world);
  registerEntity(world, eid);

  addComponent(world, Position, eid);
  Position.x[eid] = opts.x;
  Position.y[eid] = opts.y;
  Position.depth[eid] = opts.depth;

  // A laid decoy is the countermeasure's emitter at a quieter figure
  // (docs/systems-combat.md §5, "A screen, laid").
  const sig = opts.laid === true ? ORDNANCE.LAID_DECOY.SIG : stats.sig;
  addComponent(world, Acoustic, eid);
  Acoustic.sig[eid] = sig;
  // Deaf to the Echo Layer by construction — see the note above.
  Acoustic.hyd[eid] = 0;
  Acoustic.pfFactor[eid] = 1;
  Acoustic.sigFactor[eid] = 1;
  Acoustic.spikeRemainingS[eid] = 0;
  Acoustic.spikeAmount[eid] = 0;
  Acoustic.loud[eid] = 0;

  addComponent(world, Health, eid);
  // Ordnance that cannot be shot down still carries Health, because the Echo
  // pass and every targeting query select on it. One hit point rather than
  // zero: it is alive, and nothing points a gun at it (see combat.ts).
  Health.max[eid] = stats.maxHp > 0 ? stats.maxHp : 1;
  Health.hp[eid] = Health.max[eid]!;

  addComponent(world, Owner, eid);
  Owner.slot[eid] = opts.slot;
  Owner.faction[eid] = opts.faction;

  addComponent(world, Ordnance, eid);
  Ordnance.kind[eid] = opts.kind;
  Ordnance.remainingS[eid] = opts.laid === true ? ORDNANCE.LAID_DECOY.LIFETIME_S : stats.lifetimeS;
  Ordnance.heading[eid] = opts.heading ?? 0;
  Ordnance.seekerHyd[eid] = opts.seekerHyd ?? 0;
  Ordnance.targetEid[eid] = 0;
  Ordnance.aimX[eid] = opts.aimX ?? opts.x;
  Ordnance.aimY[eid] = opts.aimY ?? opts.y;
  Ordnance.pressureRating[eid] = opts.pressureRating;
  // Staggered, so a salvo does not re-acquire in lockstep.
  //
  // Every seeker sensing on the same tick is the difference between a smooth
  // cost and a spike: `acquire` walks the acoustic set and runs a terrain path
  // integral per in-cone candidate, so forty torpedoes launched together did
  // all of that work on one tick in twelve and none on the other eleven.
  // Spreading the first sense over the interval turns the spike into the
  // average without changing how often any individual seeker looks.
  //
  // From the *match-local* id and never the entity id, exactly as the fauna
  // sense stagger above: bitecs allocates entity ids from a process-global
  // counter, so keying on them would make two matches in one process stagger
  // differently and diverge.
  Ordnance.seekerCooldownS[eid] =
    (((localIdOf(world, eid) ?? 0) % SEEKER_STAGGER_STEPS) / SEEKER_STAGGER_STEPS) *
    ORDNANCE.TORPEDO.SEEKER_INTERVAL_S;
  Ordnance.wakeCooldownS[eid] = 0;
  // Every field, every time — bitecs recycles entity ids, so anything left
  // unwritten here is inherited from whatever last held this id. These two
  // were missed when mines were added, and a torpedo born on a detonated
  // mine's id came into the world already ringing: it emitted the mine's
  // detonation SIG, never ran, and expired a fraction of a second later.
  //
  // `locked` was the third to be missed (#617), and it failed the same way one
  // step further out: a plain tube's torpedo handed a reaped Lance shot's id
  // came into the world already committed, so it ignored the noisemaker its
  // living target dropped in front of it. The invariant is now held by a test
  // that enumerates this component's fields rather than by this comment —
  // test/ordnanceSpawn.test.ts.
  Ordnance.armingS[eid] = 0;
  Ordnance.detonatingS[eid] = 0;
  Ordnance.targetDepthM[eid] = opts.targetDepthM ?? opts.depth;
  Ordnance.locked[eid] = opts.locked === true ? 1 : 0;
  Ordnance.baseSig[eid] = sig;

  return eid;
}

export interface SpawnOptions {
  kind: UnitKind;
  slot: number;
  faction: Faction;
  x: number;
  y: number;
  depth?: number;
  /**
   * Spawn the hull with no Weapon, no Magazine and no Countermeasure.
   *
   * docs/campaign.md §3 — "weapons are disabled for the entire mission" — read
   * as the hull having none rather than the button being hidden, because an
   * order-layer gate cannot reach auto-engagement: `combatSystem` returns fire
   * at anything hostile in range without an order ever being issued, and its
   * query drops a Weapon-less hull entirely. Hostility is `Owner.slot` and the
   * simulation has no notion of neutrality, so a court full of armed parties
   * standing around one exchange opens fire on the first tick.
   *
   * The countermeasure clause is not an oversight either way: a hull stripped
   * of guns but left its decoys could still seed the court's water with
   * ordnance and still shout, which is the opposite of a silence order
   * (docs/mission-sorrowgate.md §3).
   */
  weaponsCold?: boolean;
  /**
   * The hull's initial bow, radians — docs/systems-echo.md §8.
   *
   * Defaults to 0 (due east), which is arbitrary and deterministic, and matters
   * only for a Knight hull that emits before it has ever been given a course:
   * §8's rule is that a stopped hull holds its *last* course, and a hull that
   * has never moved has not got one. Callers that care — a mission seating a
   * force that is meant to be facing somewhere on the first tick — say so here.
   */
  heading?: number;
}

/**
 * The hulls whose work *is* standing still (docs/units.md, the rung's roster):
 * the Tender welding, the Sower seeded, the Cantus singing for PR, and the
 * Bower grown out (#509). These are the hulls `hullEffectsSystem` drives from
 * a stationary clock, and the only ones for which "stopped" and "working" are
 * the same fact.
 *
 * The Bower's *nursery* is not on this clock and deliberately: only its cloud
 * is, so a Spinner regrows beside a Bower that is still under way
 * (docs/units.md, "The line hulls, and the anchor").
 */
const WORKS_BY_STANDING_STILL: ReadonlySet<UnitKind> = new Set([
  UnitKind.Tender,
  UnitKind.Sower,
  UnitKind.Cantus,
  UnitKind.Bower,
]);

/**
 * Create a unit with every component the simulation systems expect.
 *
 * Systems query by component signature, so a unit missing one silently drops
 * out of that system rather than erroring — spawning goes through this one
 * function so that cannot happen by accident.
 */
export function spawnUnit(world: SimWorld, opts: SpawnOptions): number {
  const stats = statsFor(opts.kind);
  const eid = addEntity(world);
  registerEntity(world, eid);

  addComponent(world, Position, eid);
  Position.x[eid] = opts.x;
  Position.y[eid] = opts.y;
  // Default to the deepest band the hull is rated for (capped at Mid-Water):
  // a PR-1 scout delivered at 600 m would take crush attrition from birth.
  //
  // Rated *for this navy*, not for the roster. The Directorate's PR-3 baseline
  // (docs/systems-depth.md §3) is what lets their scouts be seated below the
  // Shelf line, and they have to be: since the shallow-water penalty landed,
  // 300 m is inside their own faction's weakness, and a hull that begins the
  // match already bleeding is a stat rather than a trade.
  // The navy's own baseline, and then whatever it has bought on top of it: a
  // hull launched after the Pressure Refit is refitted from the keel
  // (docs/systems-progression.md §2, "every hull it launches afterwards").
  const refits = world.refits.get(opts.slot);
  const rating =
    refits?.has(RefitKind.Pressure) === true
      ? refittedPressureRating(effectivePressureRating(opts.kind, opts.faction), opts.faction)
      : effectivePressureRating(opts.kind, opts.faction);
  Position.depth[eid] = opts.depth ?? deliveryDepthM(rating);

  addComponent(world, Velocity, eid);
  Velocity.x[eid] = 0;
  Velocity.y[eid] = 0;

  // A bow that outlives a stop (docs/systems-echo.md §8). Hulls only: a
  // structure has no bow, so `spawnStructure` does not add this and the Echo
  // pass can ask for the component rather than for the entity's kind.
  addComponent(world, Heading, eid);
  Heading.rad[eid] = opts.heading ?? 0;

  // Every field of every component below, every time: bitecs hands ids back
  // with the dead entity's bytes still under them (the note in
  // `spawnOrdnance`). A yard hull born on a hull that died following the floor
  // inherited `follow` and dived unordered, at the descent's SIG, carrying the
  // dead hull's Lid exposure and both of its order points (#1273). Held by
  // test/spawnRecycled.test.ts over every kind, not by this comment.
  addComponent(world, MoveOrder, eid);
  MoveOrder.active[eid] = 0;
  MoveOrder.x[eid] = 0;
  MoveOrder.y[eid] = 0;
  MoveOrder.paceEid[eid] = 0;
  MoveOrder.paceX[eid] = 0;
  MoveOrder.paceY[eid] = 0;

  // Every hull has a posture, so the order paths need no component check.
  addComponent(world, Posture, eid);
  Posture.hold[eid] = 0;
  Posture.engage[eid] = 0;
  Posture.engageX[eid] = 0;
  Posture.engageY[eid] = 0;

  // Units carry a depth order from birth; structures never get one. The
  // component is what makes a hull orderable vertically at all, so the
  // ownership check in Match.orderDepth rejects structures for free.
  addComponent(world, DepthOrder, eid);
  DepthOrder.active[eid] = 0;
  DepthOrder.descending[eid] = 0;
  DepthOrder.targetM[eid] = Position.depth[eid]!;
  DepthOrder.follow[eid] = 0;
  DepthOrder.breaksSilence[eid] = 0;

  addComponent(world, Acoustic, eid);
  Acoustic.sig[eid] = stats.sigIdle;
  Acoustic.hyd[eid] = stats.hyd;
  Acoustic.pfFactor[eid] = 1;
  Acoustic.sigFactor[eid] = 1;
  Acoustic.spikeRemainingS[eid] = 0;
  Acoustic.spikeAmount[eid] = 0;
  Acoustic.loud[eid] = 0;

  addComponent(world, Pressure, eid);
  Pressure.rating[eid] = rating;
  Pressure.bonus[eid] = 0;
  Pressure.unhealable[eid] = 0;
  Pressure.sourS[eid] = 0;

  // A Plate Refit's hull from the keel (docs/systems-progression.md §2), and
  // launched whole: a new hull has no condition to keep.
  addComponent(world, Health, eid);
  Health.max[eid] = stats.maxHp * refitHullFactor(refits);
  Health.hp[eid] = Health.max[eid]!;

  // Rank 0 from the keel, whatever held this id before: rank dies with the
  // hull (docs/systems-progression.md §3), and a recycled id is a new hull.
  addComponent(world, Veterancy, eid);
  Veterancy.experience[eid] = 0;
  Veterancy.rank[eid] = 0;
  Veterancy.banked[eid] = 0;
  Veterancy.quietS[eid] = 0;

  addComponent(world, Owner, eid);
  Owner.slot[eid] = opts.slot;
  Owner.faction[eid] = opts.faction;

  addComponent(world, Unit, eid);
  Unit.kind[eid] = opts.kind;

  addComponent(world, SilentRunning, eid);
  SilentRunning.active[eid] = 0;

  // Every hull can cut its drive (docs/systems-echo.md §6). What differs is
  // whether anything happens next: only a hull with `glideSpeedFraction` is
  // still under way once it has, and the roster has one.
  addComponent(world, EngineOff, eid);
  EngineOff.active[eid] = 0;

  // A picket set fires on the hull's own clock rather than on an order, so the
  // clock is spawned with it. Started at the full interval rather than at zero:
  // a Beacon that pinged the instant it left the yard would announce its navy's
  // build order, which is a different game than the one the cadence is for.
  if (stats.pingCadenceS !== undefined) {
    addComponent(world, PingCadence, eid);
    PingCadence.remainingS[eid] = stats.pingCadenceS;
  }

  // A gun, or a deck. A carrier has no gun and still carries a `Weapon`,
  // because the component *is* fire control: it is where an ordered target
  // lives, and a carrier's ordered target is what its flight is sent at
  // (docs/systems-combat.md §15). `combatSystem` drops it on the first gate it
  // reaches — a profile with no damage in it shoots nothing — so the hull is
  // armed in exactly the sense of being able to be told what to attack.
  if ((stats.attackDamage > 0 || stats.flight !== undefined) && opts.weaponsCold !== true) {
    addComponent(world, Weapon, eid);
    Weapon.cooldownRemainingS[eid] = 0;
    Weapon.orderedTargetEid[eid] = 0;
    // Recycled ids keep a dead gun's chase point, and the fingerprint mixes it.
    Weapon.chaseX[eid] = 0;
    Weapon.chaseY[eid] = 0;
    Weapon.chaseHeard[eid] = 0;
    Weapon.onNobody[eid] = 0;
  }

  if (stats.carriesTorpedoes && opts.weaponsCold !== true) {
    addComponent(world, Magazine, eid);
    // The roster's two, unless the hull is one of the two that argue about the
    // number: the Broadside's four and the Lance's one (docs/units.md). Three
    // once the navy owns the Magazine Refit, and full: a hull launched after it
    // leaves the yard with the bigger magazine loaded (docs/systems-progression.md §2).
    Magazine.torpedoes[eid] = torpedoMagazineFor(opts.kind, refits);
    Magazine.rearmRemainingS[eid] = 0;
  }

  // A rack of decoys, for the one hull that lays them as a screen rather than
  // carrying one as a countermeasure (docs/systems-combat.md §5). Not gated on
  // being armed: the Weaver has no gun, and the magazine *is* its weapon.
  if (stats.decoyMagazine !== undefined && opts.weaponsCold !== true) {
    addComponent(world, DecoyMagazine, eid);
    DecoyMagazine.decoys[eid] = stats.decoyMagazine;
    DecoyMagazine.layCooldownS[eid] = 0;
    DecoyMagazine.rearmRemainingS[eid] = 0;
  }

  // "Any combat hull can deploy one" (docs/systems-combat.md §5) — so the gate
  // is being armed at all, not being a torpedo carrier. A Light Scout has no
  // tubes and still gets a decoy, which is the point: the hull most likely to
  // be caught alone is the one that most needs a way out.
  if (stats.attackDamage > 0 && opts.weaponsCold !== true) {
    addComponent(world, Countermeasure, eid);
    Countermeasure.cooldownRemainingS[eid] = 0;
  }

  // An effect hull's clock (docs/units.md, the rung's roster): the stat block
  // says which hulls have work that is neither moving nor shooting, and this
  // is what makes that work a state the systems can read.
  //
  // Gated on the *kind* rather than on `sigWorking` alone, which is what it
  // used to be. `stationaryNeededS` returns 0 for anything it does not name, so
  // `HullEffect.active` goes true the instant such a hull stops — which was
  // harmless while every hull with a working figure worked by standing still,
  // and became a bug the moment wave 4 added three whose work is cutting,
  // firing and singing (#508). A Furnace that merely halted read as a Furnace
  // cutting, at SIG 75, forever. Those three carry their working figure through
  // `world.siegeWorkSig` instead, written by the system that knows.
  if (WORKS_BY_STANDING_STILL.has(opts.kind)) {
    addComponent(world, HullEffect, eid);
    HullEffect.stationaryS[eid] = 0;
    HullEffect.active[eid] = 0;
  }

  // The Lure's song and its cooldown (docs/units.md, the Lure). Given to the
  // one hull whose effect is a *place* rather than a posture, which is why it
  // is its own component and not another HullEffect clock.
  if (opts.kind === UnitKind.Lure) {
    addComponent(world, Song, eid);
    Song.remainingS[eid] = 0;
    Song.cooldownS[eid] = 0;
    Song.x[eid] = 0;
    Song.y[eid] = 0;
  }

  // The Blight's reseed clock (docs/units.md, the Blight). Its own component:
  // the decoy suite's store it used to borrow is never given to an unarmed
  // hull, so the clock never ran (#1226).
  if (opts.kind === UnitKind.Blight) {
    addComponent(world, Seeder, eid);
    Seeder.cooldownS[eid] = 0;
  }

  // A grown magazine, full at launch — the Spinner leaves the yard with its
  // four aboard and regrows only at a nursery (`hullEffectsSystem`).
  if (stats.mineMagazine !== undefined) {
    addComponent(world, MineMagazine, eid);
    MineMagazine.mines[eid] = stats.mineMagazine;
    MineMagazine.regrowRemainingS[eid] = 0;
  }

  // A transport's hold, empty at launch (docs/units.md, "The transports").
  // The stat block says which hulls carry one; this is what makes carrying a
  // state the carrying system can read, and what `Match.orderEmbark` tests.
  if (stats.holdBerths !== undefined) {
    addComponent(world, Hold, eid);
    Hold.berths[eid] = stats.holdBerths;
    Hold.used[eid] = 0;
  }

  // A carrier's deck, full at launch and with nothing in the water — the
  // Spinner's rule for a grown magazine (docs/units.md, "The carriers"). What
  // is aboard and what is flying are bounded together by `capacity`, so a
  // carrier that has launched nothing rebuilds nothing.
  if (stats.flight !== undefined) {
    addComponent(world, Flightdeck, eid);
    Flightdeck.aboard[eid] = stats.flight.capacity;
    Flightdeck.rebuildRemainingS[eid] = 0;
    Flightdeck.launchRemainingS[eid] = 0;
    Flightdeck.launched[eid] = 0;
  }

  if (opts.kind === UnitKind.Harvester) {
    addComponent(world, Harvester, eid);
    Harvester.mode[eid] = HarvestMode.Idle;
    // Fresh, not stalled: a hull awaiting its first order raises no notice.
    Harvester.idleReason[eid] = 0;
    Harvester.cargo[eid] = 0;
    Harvester.cargoKind[eid] = ResourceKind.Nodule;
    Harvester.nodeEid[eid] = 0;
    Harvester.depotEid[eid] = 0;
    Harvester.throttle[eid] = HarvestThrottle.Standard;
  }

  return eid;
}

export interface SpawnStructureOptions {
  kind: StructureKind;
  slot: number;
  faction: Faction;
  x: number;
  y: number;
  depth?: number;
  /**
   * Pre-built structures (the starting base) skip the construction phase;
   * everything commissioned mid-match rises loudly over its build time.
   */
  prebuilt?: boolean;
  /** It lends its ears and has none of its own (`Structure.deaf`). Omitted hears at its rating. */
  deaf?: boolean;
}

export function spawnStructure(world: SimWorld, opts: SpawnStructureOptions): number {
  const stats = structureStatsFor(opts.kind);
  const eid = addEntity(world);
  registerEntity(world, eid);

  addComponent(world, Position, eid);
  Position.x[eid] = opts.x;
  Position.y[eid] = opts.y;
  Position.depth[eid] = opts.depth ?? CONSTRUCTION.WORKING_DEPTH_M;

  addComponent(world, Acoustic, eid);
  Acoustic.sig[eid] = opts.prebuilt ? stats.sigIdle : CONSTRUCTION.SITE_SIG;
  Acoustic.hyd[eid] = opts.deaf === true ? 0 : stats.hyd;
  Acoustic.pfFactor[eid] = 1;
  Acoustic.sigFactor[eid] = 1;
  Acoustic.spikeRemainingS[eid] = 0;
  Acoustic.spikeAmount[eid] = 0;
  Acoustic.loud[eid] = 0;

  addComponent(world, Health, eid);
  Health.max[eid] = stats.maxHp;
  Health.hp[eid] = opts.prebuilt ? stats.maxHp : stats.maxHp * CONSTRUCTION.INITIAL_HP_FRACTION;

  addComponent(world, Owner, eid);
  Owner.slot[eid] = opts.slot;
  Owner.faction[eid] = opts.faction;

  addComponent(world, Structure, eid);
  Structure.kind[eid] = opts.kind;
  // Your own aura, until something deliberately lends it elsewhere. bitecs
  // arrays are recycled, so this must be written rather than left to default:
  // a zeroed grant would hand a recycled structure's aura to slot 0.
  Structure.grantSlot[eid] = opts.slot;
  Structure.deaf[eid] = opts.deaf === true ? 1 : 0;

  if (!opts.prebuilt) {
    addComponent(world, UnderConstruction, eid);
    UnderConstruction.remainingS[eid] = stats.buildTimeS;
    UnderConstruction.totalS[eid] = stats.buildTimeS;
  }

  if (stats.attackDamage !== undefined) {
    addComponent(world, Weapon, eid);
    Weapon.cooldownRemainingS[eid] = 0;
    Weapon.orderedTargetEid[eid] = 0;
    // Recycled ids keep a dead gun's chase point, and the fingerprint mixes it.
    Weapon.chaseX[eid] = 0;
    Weapon.chaseY[eid] = 0;
    Weapon.chaseHeard[eid] = 0;
    Weapon.onNobody[eid] = 0;
  }

  return eid;
}

export function spawnResourceNode(
  world: SimWorld,
  x: number,
  y: number,
  amount: number = ECONOMY.NODE_STARTING_AMOUNT,
  kind: ResourceKind = ResourceKind.Nodule,
  depthM?: number
): number {
  const eid = addEntity(world);
  registerEntity(world, eid);
  addComponent(world, Position, eid);
  Position.x[eid] = x;
  Position.y[eid] = y;
  // Crystal lies in the Abyssal band, which is the entire point of it: the
  // field cannot be worked without committing to the descent, and the descent
  // is loud and the return is slow (docs/economy.md §7). A map may seat a
  // field elsewhere; the harvest loop reads the field's depth, not the kind's.
  Position.depth[eid] =
    depthM ??
    (kind === ResourceKind.ResonanceCrystal ? CRYSTAL.FIELD_DEPTH_M : ECONOMY.NODULE_FIELD_DEPTH_M);
  addComponent(world, ResourceNode, eid);
  ResourceNode.remaining[eid] = amount;
  ResourceNode.kind[eid] = kind;
  return eid;
}
