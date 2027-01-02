/**
 * The mission, running — docs/campaign.md, docs/mission-sorrowgate.md.
 *
 * Owned by `Match` and ticked from inside `Match.step()` on the Echo tick,
 * *not* from `MatchRoom.update`. That placement is the whole trick: `stepOnce`
 * drives the step loop, so `playReplay` reproduces every beat with no new
 * replay command types, no new hash inputs and no change to `stateHash.ts`.
 * Driving it from the room would fire zero beats on playback — the exact
 * failure the long comment above `ECHO_TICK_INTERVAL` records for the Echo
 * pass itself, and the reason that comment exists.
 *
 * **What it is allowed to know.** It reads the ECS only for entities it spawned
 * itself, and it reads the player only through the player's own `EchoSnapshot`
 * — the same resolved payload the client is sent on the same tick. That is the
 * second deliberate crossing point in this codebase (docs/tech-stack.md); like
 * `ai/seat.ts` it is kept short enough to audit in one sitting, because the
 * claim "this cannot leak" is only worth what reading it is worth.
 *
 * **Why it cannot diverge.** Beats are keyed on `world.tick` alone, and every
 * objective status is re-derived from world state on every Echo tick. Nothing
 * this object remembers is independent state, so it cannot disagree with a
 * replay unless the world already had.
 *
 * It never calls `world.rng` and never forks it, so installing a mission
 * cannot shift fauna's or hazards' streams. Living under `sim/` it inherits
 * the `Math.random`/`Date` ban.
 */

import { hasComponent, removeComponent } from 'bitecs';
import {
  DRIFT,
  FaunaSpecies,
  FaunaStage,
  MISSION,
  MissionOutcome,
  MovementHoldReason,
  ObjectiveStatus,
  ResolutionTier,
  BellCall,
  SIM,
  SelfEventKind,
  detectionRatio,
  requiredPressureRating,
  thermoclineFactor,
  speakerOf,
  statsFor,
  voiceOf,
  type BellsRung,
  type BoundSig,
  type CommanderAbilityView,
  type EchoSnapshot,
  type GroundComplaint,
  type MissionAbility,
  type MissionLine,
  type MissionView,
  type MissionSpeaker,
  type MissionVoice,
  type MovementHold,
  type ObjectiveView,
  type OwnUnit,
  type SelfEvent,
  type ToneEnd,
  type UnitKind,
  DEPTH,
  FOLLOW_FLOOR,
} from '@echoes/shared';
import {
  Acoustic,
  DepthOrder,
  Fauna,
  Harvester,
  Heading,
  Health,
  MoveOrder,
  Owner,
  Position,
  Posture,
  Pressure,
  SilentRunning,
  StaticEmitter,
  Structure,
  Unit,
  Weapon,
} from '../components.ts';
import {
  ambientBandFor,
  economyFor,
  eidOfLocalId,
  localIdOf,
  spawnEmitter,
  spawnFauna,
  spawnStructure,
  spawnUnit,
  type SimWorld,
} from '../world.ts';
import { pressesAtItsPlace } from '../systems/movement.ts';
import { orderedTo, roomToLie } from '../systems/separation.ts';
import { postureStopsWork } from '../systems/work.ts';
import {
  accrueSounding,
  isStand,
  soundingAnswers,
  soundingHolds,
  standApproach,
  toneApproach,
  type ToneLeg,
} from './sounding.ts';
import { accrueRowHold, accrueStall, insideRow } from './walk.ts';
import {
  carriersOf,
  isOverCall,
  objectiveViews,
  projectMissionView,
  regionById,
  type LoadStands,
  type HoldStands,
  type MissionState,
  type TonePlace,
} from './view.ts';
import { callsignOf } from './roster.ts';
import { directionalFactorFor } from '../directional.ts';
import { dueConditionalBeats } from './conditional.ts';
import { headcountLine, inWords } from './headcount.ts';
import {
  exposedAtLeast,
  inRegion,
  isMet,
  isStanding,
  peakSigOf,
  standsIn,
  type OwnForce,
  type SentTo,
} from './predicates.ts';
import { pairedNodesOf } from '../systems/standingWave.ts';
import { spare } from '../systems/spared.ts';
import { rebuildPropagation } from '../systems/hazards.ts';
import type {
  AuthoredMarker,
  MissionBeatEffect,
  MissionBeat,
  MissionConditionalBeat,
  MissionDefinition,
  MissionEmitter,
  MissionLastCallWords,
  MissionLeg,
  MissionObjective,
  MissionRole,
  MissionSounding,
  MissionTag,
  MissionWalk,
  MissionWalkRow,
  RowReading,
  WalkStand,
} from './types.ts';

/**
 * What tier the *player's own slot* currently resolves an entity at.
 *
 * Pre-bound to that slot by `Match`, which is the whole of its safety: the
 * runtime cannot ask this about anybody else's hearing because there is no
 * slot argument to ask with — the same shape of guarantee `predicates.ts`
 * makes with its parameter list.
 */
export type HeardTier = (eid: number) => ResolutionTier;

/** Simulation ticks between Echo passes — the cadence this runtime runs at. */
const ECHO_TICK_INTERVAL = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);

/** Seconds of simulation time one mission tick covers. */
const TICK_DT_S = ECHO_TICK_INTERVAL / SIM.TICK_HZ;

/**
 * How long a creature under an authored commitment is deafened for, in seconds
 * of its own sense timer — see `holdCommitments`.
 *
 * Any figure comfortably above `TICK_DT_S` would do, since it is rewritten on
 * every mission tick. An hour is chosen so that it is unmistakably a pin rather
 * than a tuning number somebody should try to balance.
 */
const SCRIPTED_SENSE_S = 3600;

/**
 * Tags for the sound the walk and the commander's act make.
 *
 * Prefixed with a colon, which no authored tag carries — `missions.test.ts`
 * holds every literal to that — so a bell can never collide with a hull the
 * document named. These entities are the runtime's own: nothing in `docs/`
 * asks an author to place a bell, because a row *has* a bell the way it has a
 * position (habitats.md §2).
 */
const bellTag = (rowId: string): MissionTag => `:bell:${rowId}`;
const ACT_TAG: MissionTag = ':act';

/** Durability for the runtime's own emitters — the ground, not a target. */
const FIXTURE_HP = 1_000_000;

export interface MissionResolution {
  outcome: MissionOutcome;
  epilogue: string;
  objectives: ObjectiveView[];
  /**
   * Scene ids this run witnessed — docs/campaign.md §1, and
   * `MissionResultPayload.scenes` for why carrying them costs nothing.
   *
   * Empty is the normal case: thirteen of the fourteen shipped missions author
   * no scene, and a mission that authored one may still witness nothing.
   */
  scenes: readonly string[];
  /**
   * Cadre ids of the player's own hulls that were not answering at the close
   * — docs/campaign.md §7 row 3, and `MissionUnit.cadre` for what an id is.
   *
   * Computed for every mission and *sent* only by one: the room attaches it
   * to `missionOver` when the definition authors `attrition`, so a hull lost
   * on a tide that does not spend is reported nowhere and returns next time
   * (docs/mission-standing-wave.md §10). Own-force information in the
   * strictest sense — which of my own named hulls died — and the player has
   * already watched each of them go.
   */
  spent: readonly string[];
}

/**
 * One authored line, spoken by a `say` beat.
 *
 * Re-exported rather than declared: it is a wire payload, and it used to be
 * written out in full in both packages (#489). `voice` and `speakerId` are
 * resolved here and never on the client, so a beat that names no voice arrives
 * already in the player's own and the mix signs the hail with the speaker the
 * server named — it infers nothing from free text.
 */
export type { MissionLine } from '@echoes/shared';

/**
 * The commands a beat may issue.
 *
 * Declared structurally here rather than by importing `Match`, which would be
 * circular — and the shape is deliberate: every method is the *unrecorded* half
 * of a public command. A beat re-issues itself on playback because this runtime
 * runs inside `step()`, so recording it as well would apply it twice, and none
 * of these is idempotent. The player's own commands are recorded exactly as
 * they always were; the runtime simply has no path to the recorder.
 */
export interface MissionCommandSink {
  applyMove(slot: number, eid: number, x: number, y: number, queued: boolean): void;
  applyDepth(slot: number, eid: number, depthM: number): boolean;
  applySilent(slot: number, eid: number, active: boolean): void;
  applyPing(slot: number, eid: number): void;
}

/**
 * A movement order suspended by the escort hold, so it can be resumed.
 *
 * The hold is a *pause*, not a cancellation — docs/mission-sorrowgate.md §8's
 * "a tender moves only while a hull of the flight is within 400 m of it".
 * Zeroing `MoveOrder.active` and forgetting what it said made the flight
 * flying ahead to scout cost the player their tender's whole route, with
 * nothing on screen to say so and no way back but re-issuing the order: the
 * hull read as broken rather than as held (#478).
 */
interface SuspendedOrder {
  /** Where it was going, or null when it was standing still anyway. */
  move: { x: number; y: number } | null;
  /** The depth it was flying, or null when it held station. */
  depthM: number | null;
}

/** A creature being driven somewhere by a beat, re-asserted until `untilTick`. */
interface Commitment {
  tag: MissionTag;
  x: number;
  y: number;
  /** The depth the transit runs at. Absent is the species' own. */
  depthM?: number;
  untilTick: number;
}

/**
 * The predicate's own nature, or the author's say-so (types.ts, `standing`, `counted`): either makes
 * the row a sentence about now rather than a thing that happened.
 */
const isReadAfresh = (objective: MissionObjective): boolean =>
  isStanding(objective.predicate) || objective.standing === true || objective.counted === true;

/**
 * A hull being walked along a route by a `transit` beat — `Commitment`'s
 * shape for a scripted hull rather than a creature, with legs instead of one
 * point. Where the route started is world state read on the tick the beat
 * fired, so a replay walks the identical route.
 */
interface Transit {
  legs: readonly MissionLeg[];
  startTick: number;
  startX: number;
  startY: number;
}

export class MissionRuntime {
  readonly definition: MissionDefinition;

  /**
   * Mission tag to match-local id — never a raw entity id.
   *
   * bitecs recycles entity ids from a process-global counter, and `match.ts`'s
   * teardown comment records what a stale handle does. The round trip through
   * `eidOfLocalId`/`localIdOf` is its own liveness check: `registerEntity`
   * overwrites the mapping when an id is recycled, so a handle to a dead thing
   * fails the identity test rather than pointing at a stranger.
   */
  private readonly tagged = new Map<MissionTag, number>();
  /**
   * Which of the player's own hulls fill each authored role, by mission tag.
   *
   * Tags rather than ids, and resolved fresh every tick, because the two id
   * spaces in play are not the same one: the tag registry is keyed on
   * match-local ids (stable across bitecs recycling) while an `EchoSnapshot`
   * reports each hull by its raw entity id. Holding either one directly would
   * make the role sets silently disagree with the snapshot they are compared
   * against — and a role set that matches nothing fails an objective quietly,
   * which is the worst way for this to break.
   */
  private readonly roleTags = new Map<MissionRole, Set<MissionTag>>();
  /** The live entity ids behind those tags, rebuilt on each tick. */
  private readonly roleIds = new Map<MissionRole, Set<number>>();
  /**
   * Hulls a `strike` beat took out of their role, by tag, for good — and
   * their live ids, rebuilt beside `roleIds` in the snapshot's id space, so
   * the view can say which of the player's own hulls no longer count.
   */
  private readonly struckTags = new Set<MissionTag>();
  private readonly struckIds = new Set<number>();
  /** The player's hulls that have come to where they were sent, and that point. */
  private readonly cameTo = new Map<number, { x: number; y: number }>();
  /** Those a Stop or a Hold took off their way, until they are sent again. */
  private readonly stoppedShort = new Set<number>();
  /** The minute before an early count, while it runs, and the lines said at one. */
  private calling: { words: RowReading; readsAtTick: number } | null = null;
  private readonly called = new Set<string>();
  /** Who is at the gate on this pass (see `applyHeadcount`). */
  private heads = { hulls: 0, people: 0 };
  /**
   * The player's own hulls the mission names, by tag (`callsignOf`), and the
   * same names by live id for the snapshot that carries them — docs/ui-ux.md
   * §9, "The card names a mission's hull". Keyed by tag and resolved through
   * `eidOf` for the reason `roleTags` is: a recycled id must not inherit a
   * dead hull's name.
   */
  private readonly callsignTags = new Map<MissionTag, string>();
  private readonly callsignIds = new Map<number, string>();
  /** Tenders held until their release beat. */
  private readonly heldUntil = new Map<MissionTag, number>();
  /** Every tender tag, so an order can be matched to one without a scan. */
  private readonly tenderTags = new Set<MissionTag>();
  /** Tenders that had an escort in range on the last pass. */
  private readonly lastEscorted = new Set<MissionTag>();
  /**
   * What the escort hold took off each tender, to give back when its ears
   * return — see `SuspendedOrder`.
   */
  private readonly suspended = new Map<MissionTag, SuspendedOrder>();
  /**
   * Every player hull held still this pass, in authored order, for the wire.
   *
   * Rebuilt whole on each pass rather than edited, the `liftCutSig`
   * arrangement: a hold can never outlive the condition that set it, and the
   * view's change key (`rebuildView`) sees a stable list rather than one whose
   * order depends on which tender was released first.
   */
  private held: MovementHold[] = [];
  /** Loaded tenders in the water, for the chart's ears (`EscortEars`, #1594). */
  private ears: number[] = [];
  /**
   * The world, for the order-time hold check.
   *
   * `holdsMovement` is called from a command path rather than from the tick,
   * so it has no world of its own — and resolving a tag needs one. Held from
   * the last pass, which is at most one Echo tick stale.
   */
  private lastWorld: SimWorld | null = null;
  /**
   * Held-presence ticks accrued against each lift's cut, by lift id.
   *
   * Remembered rather than derived, in exactly `debtS`'s shape and under its
   * argument: accrued at `ECHO_TICK_INTERVAL` granularity from world state
   * alone (tick and position), so a replay accrues the identical ledger.
   */
  private readonly liftProgress = new Map<string, { ticks: number; lastTick: number }>();
  /** Lifts whose cut has finished. Monotone: a rigged load stays rigged. */
  private readonly loadedLifts = new Set<string>();
  /**
   * Held, bow-on ticks accrued against each sounding, by sounding id.
   *
   * `liftProgress`' shape and, deliberately, not its rule: this ledger is reset
   * by `accrueSounding` the moment the hold breaks, because §4's twenty seconds
   * are twenty seconds of *holding* rather than twenty seconds of work done.
   * Accrued from world state alone at `ECHO_TICK_INTERVAL` granularity, so a
   * replay accrues the identical ledger.
   */
  private readonly soundingProgress = new Map<string, number>();
  /**
   * Soundings whose hold has finished. Monotone, unlike the ledger above: a
   * formation that has been read has been read, and the hull may leave.
   */
  private readonly soundedIds = new Set<string>();
  /** `placesToSound`, as of the last pass. */
  private tonePlaces: readonly TonePlace[] = [];
  /** What each hull is holding this pass, and the holds that ended on it — see `tellSoundings`. */
  private readonly toneOf = new Map<number, NonNullable<OwnUnit['sounding']>>();
  private readonly tonesEnded: SelfEvent[] = [];
  /** When the first of this pass's holds will have been held, for the row that waits for one. */
  private soundsAtTick: number | undefined;
  /**
   * The rows of the walk that have turned, by row id — docs/mission-convocation.md
   * §4.
   *
   * A set rather than a cursor, and **not monotone**, which is the one place
   * this runtime keeps a ledger that can shrink. Ninety seconds of stall and
   * the walk returns altered: this empties, the bells of everything it held
   * ring once, and the circuit starts again at the first row. `soundedIds`
   * above is the same shape and the opposite rule, and the difference is the
   * whole of §13's "the restart is listed separately because it changes what a
   * predicate *means*".
   *
   * Derived from world state at `ECHO_TICK_INTERVAL` granularity like every
   * other ledger here, so a replay accrues the identical circuit.
   */
  private readonly turnedRows = new Set<string>();
  /** Held, quiet ticks accrued against each row, by row id. Reset by `accrueRowHold`. */
  private readonly rowHeld = new Map<string, number>();
  /** Ticks the live row has stood stalled. Continuous — `accrueStall` resets it. */
  private walkStalled = 0;
  /** How the live row stands right now, and until when. All the panel is told of it. */
  private walkStands: { stand: WalkStand; endsAtTick?: number } = { stand: 'waiting' };
  /** True from the walk starting over until a row turns again. */
  private walkAltered = false;
  /**
   * True once the commander's act has collapsed the circuit — §4's second half:
   * every remaining row turns together rather than in sequence.
   *
   * The walk stops returning altered from this tick on, and that is a decision
   * rather than an omission: the bell has been rung, and a circuit that
   * restarted after an emergency convocation would be the mission taking back
   * the one thing it gave.
   */
  private walkCollapsed = false;
  /** Ticks each row's bell rings until, by row id. Absent is silent. */
  private readonly bellUntil = new Map<string, number>();
  /**
   * What has rung since the player was last told — see `takeBells`. One and not a list:
   * the act ends the restarts, and no document rings two on one pass.
   */
  private rung: BellsRung | null = null;
  /** Ticks of *continuous* foreign presence accrued against each hold, by id. */
  private readonly holdProgress = new Map<string, number>();
  /** Holds that have completed. A plateau that has been held has been held. */
  private readonly completedHolds = new Set<string>();
  /** The holds somebody is standing in, by the objective each would fail: its words and its end. */
  private readonly holding = new Map<string, HoldStands>();
  /** How many animals beats have put in the water for the guns to leave alone (`spared`). */
  private sparedAnimals = 0;
  /** Whether the player has fired on a party the mission spares (`Spared`, `firedEpilogue`). */
  private fired = false;
  /** Set as the close is read, which is before there is a resolution to ask. */
  private closing = false;
  /**
   * The tick the commander's one act was rung on, or -1 while it is unspent.
   *
   * Once per match (docs/characters.md), so this is the whole of the
   * bookkeeping: it is both the "spent" flag and the clock the duration is
   * measured from. A tick rather than a countdown for `deriveObjectives`'
   * reason — nothing this object remembers may be independent state, and a
   * tick stamped from `world.tick` cannot disagree with a replay.
   */
  private abilityFiredAtTick = -1;
  /**
   * The sweep's one latched fact — docs/mission-tend.md §8: the day is filed
   * if a pass resolved a working hull or a fresh mark, on either pass, and a
   * ledger does not un-hear things. Never on the wire: the reading arrives
   * with the tide, and the course bend below is the only feedback in play.
   */
  private filed = false;
  /** Scenes heard on the channel, latched by the same beat that queues the line. */
  private readonly heardScenes = new Set<string>();
  /** Windows whose course has already bent toward something heard. */
  private readonly bentWindows = new Set<number>();
  /**
   * Emitters this observer has resolved at Tier 2 or better while they were
   * sounding — the transcript's entered lines (docs/mission-attendance.md §6).
   *
   * Monotone, because a line entered against a dream is entered: the arrival
   * stops sounding twenty seconds later and the record does not un-hear it.
   */
  private readonly attendedTags = new Set<MissionTag>();
  /**
   * Sim ticks this observer's own force has stood at each resolution tier in
   * somebody else's ears, indexed by `ResolutionTier` — the tolerance's tally
   * (docs/mission-aptitude.md §5), and the mirror of `attendedTags` above.
   *
   * Kept per observed tier rather than as one running total because the
   * predicate authors the tier it enforces, and a single total accrued under
   * one rule could not answer a second objective asking a different one.
   * `exposedAtLeast` sums upward, which is where §5's "or better" lives.
   *
   * Monotone, like the transcript and for the same reason: a second the survey
   * spent listening to you is a second it spent listening to you, and
   * un-spending it would rewrite the player's history. That is also why
   * `isStanding` deliberately does not grow this predicate.
   */
  private readonly exposedByTier: number[] = [];
  /** The same over the player's hulls alone (`tolerance`, `hulls`). */
  private readonly hullsByTier: number[] = [];
  /** Live carrier eids of the loaded lifts, rebuilt each tick — see `LoadedIds`. */
  private readonly loadedIds = new Set<number>();
  /** The same, keyed by lift id, for predicates that name their load. */
  private readonly loadedByLift = new Map<string, number>();
  /** Where each lift stands on this pass, for the player it belongs to (`LoadStands`). */
  private readonly loadStands = new Map<string, LoadStands>();
  private readonly statuses = new Map<string, ObjectiveStatus>();
  private readonly startedAt = new Map<string, number>();
  private readonly commitments: Commitment[] = [];
  /** Scripted hulls under a `transit` beat, by tag. A second beat replaces the first. */
  private readonly transits = new Map<MissionTag, Transit>();
  /**
   * The player's own Sounding Spires holding an interval, rebuilt each pass
   * from `pairedNodesOf` — the pairing pass's answer about this slot and no
   * other, in the id space the snapshot reports structures in.
   */
  private pairedIds: ReadonlySet<number> = new Set();
  private readonly lines: MissionLine[] = [];

  /** Next unfired beat. Beats are authored sorted; `missions.test.ts` asserts it. */
  private cursor = 0;
  /**
   * Conditional beats already fired, by index into `conditionalBeats`.
   *
   * A set rather than a cursor, and that is the whole difference between the
   * two lists: the schedule is walked in order because it *is* an order, and
   * this one is not — the recall's condition can come true before the coring
   * stops if a party manages thirty seconds of Classification without ever
   * standing at twenty, and a cursor would swallow the beat it skipped.
   *
   * Monotone. A beat is a thing that happened.
   */
  private readonly firedConditions = new Set<number>();
  /** The tick each choice group of them first fired on, for a reading that asks (`onceFired`). */
  private readonly firedGroups = new Map<string, number>();
  /**
   * The tick each conditional beat was first evaluated on — `startedAt`'s
   * shape, for `startedAt`'s reason: `endure` is measured from when the rule
   * started running, and a conditional beat's rule starts running on the first
   * mission tick rather than at tick zero, which is a couple of Echo intervals
   * earlier and would quietly shorten every authored clock by them.
   */
  private readonly conditionStartedAt = new Map<number, number>();
  private debtS = 0;
  /** Whether a silence was ever owed, which the close may enter (types.ts, `debtReading`). */
  private owed = false;
  /** The last `complaint` beat's, until the next one — see types.ts. */
  private complaint: GroundComplaint | null = null;
  /**
   * The figure the ledger last charged against, latched by
   * `applySilenceLedger` so the panel reads the very number the court read.
   *
   * A field rather than a second call to `flightPeakSig`, for the discipline
   * `peakSigOf` already records: the number the court enforces and the number
   * it reads out to the player have to be the same one, computed once. A
   * second call on the same snapshot would give the same answer today and
   * would stop doing so the first time anything about the order's set is
   * decided inside the ledger.
   */
  private boundPeak = 0;
  private view: MissionView | null = null;
  /** The last view built, kept for a client that needs it re-sent. */
  private latest: MissionView | null = null;
  private viewKey = '';
  private resolution: MissionResolution | null = null;
  /** A resolve beat has fired; the mission closes once this tick is derived. */
  private resolveRequested = false;
  private worstMs = 0;

  /**
   * Pressure grants a `ground` beat has switched on, by region id, overriding
   * whatever `MissionRegion.pressureBonus` authored. Beat state rather than
   * world state: it is the mission's memory of its own schedule, re-derived
   * into `world.regionPressureBonus` on every pass by `applyGrants`, and a
   * replay reaches it by re-firing the same beats at the same ticks.
   */
  private readonly grantedRegions = new Map<string, number>();

  constructor(definition: MissionDefinition) {
    this.definition = definition;
    for (const objective of definition.objectives) {
      this.statuses.set(objective.id, objective.initial);
    }
  }

  /**
   * Seat the player and place every authored force. Called once, from the
   * `Match` constructor — not from the room, so replay playback gets it too.
   *
   * **Only the player's slot is seated; the scripted parties are observed.**
   * Seating stays the player's alone so `resolveVictory`'s two-roster rule is
   * untouched (a mission is not a fight somebody wins), the Echo pass builds
   * one snapshot instead of six, and five scripted navies stay out of the
   * lobby's faction-uniqueness check. But an `Owner.slot` alone is not enough
   * either, and believing it was is filed as #323: the Echo Layer's pair loop
   * hears *by* `Owner.slot`, so an unobserved party still emits and still
   * lights the player when it pings — yet exposure is materialised only for
   * observers, so a party the pass never resolves *for* can stand at
   * point-blank Classification without the player's `ExposureReport` ever
   * leaving Silent, and every `tolerance` predicate authored against
   * docs/mission-aptitude.md §5 stays shut for the whole mission. `observe`
   * hands each party to the Echo pass as a listener without a seat.
   */
  install(world: SimWorld, seat: (slot: number) => void, observe: (slot: number) => void): void {
    seat(this.definition.playerSlot);
    for (const party of this.definition.parties) {
      if (party.slot !== this.definition.playerSlot) observe(party.slot);
    }

    // Water a mission authored as habitable is habitable from the first tick,
    // not from the first mission pass. Crush is charged at 60 Hz and this
    // runtime ticks at 5, so a hull seated inside an authored furrow would
    // otherwise pay four points a second for the twelve ticks before
    // `applyGrants` first ran — a mission billing a player for the two hundred
    // milliseconds before it started. Beat-sown grants have no such problem:
    // a beat fires on a mission pass and `applyGrants` runs on the same one.
    this.applyGrants(world);

    // A mission grants no stockpile unless it authors one.
    //
    // `economyFor` hands out the skirmish opening balance to whoever asks
    // first, which for the prologue would be six hundred nodules in a court
    // with no fields, no refinery and nothing to spend them on
    // (docs/mission-sorrowgate.md §11). Zeroed here rather than left to the
    // client to hide, because affordability is the server's answer.
    const economy = economyFor(world, this.definition.playerSlot);
    economy.nodules = this.definition.startingNodules ?? 0;
    // Crystal for the one mission that raises crystal-locked structures with
    // no field to cut it from (docs/mission-standing-wave.md §3). Zero, like
    // the nodules, unless the document says.
    economy.crystal = this.definition.startingCrystal ?? 0;
    economy.biomass = 0;

    for (const [index, party] of this.definition.parties.entries()) {
      for (const unit of party.units) {
        const eid = spawnUnit(world, {
          kind: unit.kind,
          slot: party.slot,
          faction: party.faction,
          x: unit.x,
          y: unit.y,
          depth: unit.depthM,
          // Weapons-cold unless the literal arms the hull. Cold is the
          // default for Sorrowgate's reason — hostility is ownership and the
          // simulation has no neutrality, so armed parties parked around one
          // exchange would open fire on tick zero (docs/mission-sorrowgate.md
          // §3) — and a mission arms a hull only where its document does
          // (docs/mission-asset-recovery.md §3: the writ's escorts are guns).
          weaponsCold: unit.armed !== true,
          ...(unit.facing === undefined
            ? {}
            : { heading: Math.atan2(unit.facing.y - unit.y, unit.facing.x - unit.x) }),
        });
        if (eid === 0) continue;
        this.register(world, unit.tag, eid);
        // A party its document says is never fought: no gun volunteers for it
        // or from it until somebody fires (docs/systems-combat.md §4, #1239).
        if (party.spared === true) spare(world, eid, index);
        if (unit.pressureRating !== undefined && hasComponent(world, Pressure, eid)) {
          // A court refit, not a roster change: the hull holds Mid-Water and
          // stops there, which is what makes depth a floor in this mission
          // rather than a bleed.
          Pressure.rating[eid] = unit.pressureRating;
        }
        // The dredge struck off the hull, not refused at the order: every path
        // that works a field — the order, the throttle, the loop, the idle
        // notice, the snapshot's throttle the shell keys the harvest gesture on
        // — is already gated on this component, so one removal closes them all
        // and the shell shows the refusal before the press (#1283).
        if (unit.dredgeStruck === true && hasComponent(world, Harvester, eid)) {
          removeComponent(world, Harvester, eid);
        }
        // A role is only ever given to a hull of the player's own party, which
        // is what lets a predicate address a role without being able to name
        // anybody else's force. `missions.test.ts` holds the literal to it.
        if (unit.role !== undefined && party.slot === this.definition.playerSlot) {
          this.tagsFor(unit.role).add(unit.tag);
          if (unit.role === 'tender') this.tenderTags.add(unit.tag);
        }
        const callsign = callsignOf(unit);
        if (callsign !== undefined && party.slot === this.definition.playerSlot) {
          this.callsignTags.set(unit.tag, callsign);
        }
        if (unit.releaseTick !== undefined) this.heldUntil.set(unit.tag, unit.releaseTick);
      }

      for (const structure of party.structures ?? []) {
        const eid = spawnStructure(world, {
          kind: structure.kind,
          slot: party.slot,
          faction: party.faction,
          x: structure.x,
          y: structure.y,
          depth: structure.depthM,
          prebuilt: true,
          deaf: structure.deaf === true,
        });
        if (eid === 0) continue;
        this.register(world, structure.tag, eid);
        if (party.spared === true) spare(world, eid, index);
      }

      for (const emitter of party.emitters ?? []) {
        const voiced = this.definition.markers.find((marker) => marker.sound === emitter.tag);
        const place = voiced?.name ?? emitter.called;
        // Seated on the party's slot so the Echo Layer resolves it per
        // observer like everything audible; classification names nothing
        // because there is nothing there to name (see `MissionEmitter`), but
        // for the place whose marker calls this sound its own, and a sound the
        // mission calls by a name of its own.
        const eid = spawnEmitter(world, {
          slot: party.slot,
          faction: party.faction,
          x: emitter.x,
          y: emitter.y,
          depth: emitter.depthM,
          sig: emitter.sig,
          periodTicks: emitter.periodTicks,
          onTicks: emitter.onTicks,
          hp: emitter.hp,
          ...(place === undefined ? {} : { place }),
        });
        if (eid !== 0) this.register(world, emitter.tag, eid);
      }
    }
    // A sound is placed switched on, and the first Echo pass runs before the mission's own
    // first: unswitched here, one due in ten minutes was on the chart at 00:00 (#2584).
    this.applyEmitters(world);

    this.placeFixtures(world);
  }

  /**
   * The sound the walk and the commander's act make — one emitter per row, one
   * for the act, all silent until something rings them.
   *
   * Placed here rather than authored on a party for a reason the format is
   * emphatic about elsewhere: a row *has* a bell the way it has a position
   * (habitats.md §2 — "the bell is a loud event at a fixed tick"), so asking an
   * author to place seven of them beside seven rows would be seven chances to
   * place six. Spawned once, at install, rather than at the moment of ringing,
   * so no entity is created mid-match and the id allocation a replay walks is
   * the one the recording walked.
   *
   * **On the player's own slot**, which is the opposite of the rule
   * `MissionEmitter` states and right for the opposite reason. An authored
   * emitter is never on the player's party because the player has to be able to
   * *hear* it; a bell is something the plateau does, and the whole price of
   * ringing one is that everybody else hears it. So the emitter is for everybody
   * else, and the plateau is told of its own bells by `takeBells` (#2464). Ownership here is the fiction: the plateau identifies
   * itself, and it identifies itself.
   *
   * A period of one tick with one tick on means "loud whenever active", so the
   * ring's length is `StaticEmitter.active` and nothing else — the pattern
   * machinery is for struck iron, and a bell is not struck twice.
   */
  private placeFixtures(world: SimWorld): void {
    const slot = this.definition.playerSlot;
    const faction = this.definition.playerFaction;
    const walk = this.definition.walk;
    if (walk !== undefined) {
      for (const row of walk.rows) {
        const eid = spawnEmitter(world, {
          slot,
          faction,
          x: row.x,
          y: row.y,
          depth: walk.bell.depthM,
          sig: walk.bell.sig,
          periodTicks: 1,
          onTicks: 1,
          hp: FIXTURE_HP,
        });
        if (eid === 0) continue;
        StaticEmitter.active[eid] = 0;
        this.register(world, bellTag(row.id), eid);
      }
    }
    const ability = this.definition.commanderAbility;
    if (ability === undefined) return;
    const eid = spawnEmitter(world, {
      slot,
      faction,
      x: ability.x,
      y: ability.y,
      depth: ability.depthM,
      sig: ability.sig,
      periodTicks: 1,
      onTicks: 1,
      hp: FIXTURE_HP,
    });
    if (eid === 0) return;
    StaticEmitter.active[eid] = 0;
    this.register(world, ACT_TAG, eid);
  }

  /**
   * True when the mission is holding this hull still.
   *
   * The escort rule is a *continuous* condition, so the tick pass below clamps
   * it — but clamping alone is porous: the runtime runs at 5 Hz and movement
   * runs at 60, so a re-issued order walks the tender twelve ticks before the
   * next clamp catches it. Refusing the order too closes that, and it is the
   * same shape as the ability locks: the server says no, and the panel has
   * already said why (docs/mission-sorrowgate.md §8).
   */
  holdsMovement(slot: number, eid: number): boolean {
    return this.holdReason(slot, eid) !== null;
  }

  /**
   * Why the mission is holding this hull still, or null when it is not.
   *
   * `holdsMovement`'s answer with the rule attached, because the boolean was
   * the whole of the bug in #478: the server refused the order and said
   * nothing, so a tender that would not take an order read as a hull that did
   * not work. The same code goes to the wire (`MovementHold`) and to the order
   * path, so what the shell says and what the server does cannot drift.
   */
  private holdReason(slot: number, eid: number): MovementHoldReason | null {
    if (slot !== this.definition.playerSlot) return null;
    if (this.lastWorld === null) return null;

    // `releaseTick` first, and by tag rather than by role. types.ts states the
    // field's contract with no role in it — "held by the runtime until this
    // tick, whatever the player orders" — and the runtime kept it only for
    // hulls that were also tenders, because the only mission that had authored
    // one was Sorrowgate, where every held hull was. Eight shipped literals
    // name no `tender` at all, so a `releaseTick` on any of them was recorded
    // and never enforced.
    //
    // A leading branch and not a wider `tagOfTender`: the escort half below
    // reads `lastEscorted`, which `applyMovementHolds` writes for tenders alone,
    // so resolving every player hull through that lookup would hold every hull
    // in those eight missions forever.
    const held = this.tagOfHeld(eid);
    if (held !== null && this.lastWorld.tick < (this.heldUntil.get(held) ?? 0)) {
      return MovementHoldReason.Unreleased;
    }

    const tag = this.tagOfTender(eid);
    if (tag === null) return null;
    if (this.lastWorld.tick < (this.heldUntil.get(tag) ?? 0)) return MovementHoldReason.Unreleased;
    return this.lastEscorted.has(tag) ? null : MovementHoldReason.Unescorted;
  }

  /** The held tag behind this entity, or null when nothing holds it. */
  private tagOfHeld(eid: number): MissionTag | null {
    for (const tag of this.heldUntil.keys()) {
      if (this.lastWorld !== null && this.eidOf(this.lastWorld, tag) === eid) return tag;
    }
    return null;
  }

  /**
   * The tender the rest of one move keeps pace with, or 0 for none
   * (docs/mission-sorrowgate.md §8, #1594). The format's, not Sorrowgate's:
   * every mission with an escort rule has it.
   *
   * A Light Scout outruns a Harvester, so a flight sent north in one order with
   * its tender left it past the escort radius inside a minute, and the tender
   * stopped where it stood. The slowest tender the move sends, so a move with
   * both keeps the hulls with the slower; ties go to the first named, which the
   * replay records in order. A tender the hold refuses is not one the move
   * sends: pacing the flight to a hull that stays put would strand both.
   * Zero where the escort rule is off: every mission but the five that author one.
   */
  paceFor(slot: number, eids: readonly number[]): number {
    if (slot !== this.definition.playerSlot || this.definition.escortRadiusM <= 0) return 0;
    let pace = 0;
    let slowest = Infinity;
    for (const eid of eids) {
      if (this.tagOfTender(eid) === null || this.holdsMovement(slot, eid)) continue;
      const speed = statsFor(Unit.kind[eid] as UnitKind).speed;
      if (speed < slowest) {
        slowest = speed;
        pace = eid;
      }
    }
    return pace;
  }

  /**
   * The legs of a click inside a ring that waits for this hull, or null where the click is a move
   * like any other (docs/ui-ux.md §10.5, #2581). Only while the ring is on the chart: a place
   * already taken, or one nobody asks for any more, is ground.
   */
  toneLegs(
    slot: number,
    eid: number,
    x: number,
    y: number,
    from: { x: number; y: number }
  ): ToneLeg[] | null {
    const world = this.lastWorld;
    if (world === null || slot !== this.definition.playerSlot) return null;
    const asked = this.definition.objectives.some(
      ({ id, initial, predicate }) =>
        predicate.kind === 'sound' && (this.statuses.get(id) ?? initial) === ObjectiveStatus.Pending
    );
    if (!asked) return null;
    const waiting = new Set(
      this.tonePlaces.filter(({ taker }) => taker.unitId === eid).map(({ markerId }) => markerId)
    );
    const clicked = this.ringAt(waiting, x, y);
    if (clicked === undefined) return null;
    const { place, ring } = clicked;
    // Only where the hull is: where a plan ends, it will lie some other way.
    const here = from.x === Position.x[eid] && from.y === Position.y[eid];
    const holds =
      here && soundingHolds(place, Heading.rad[eid] ?? 0, from.x, from.y, Position.depth[eid] ?? 0);
    // Following the floor takes no hull past its rating, and where the place is past it that is
    // what the order is: to be down with it, at what the ground there costs (#2600).
    const rating = Pressure.rating[eid]! + Pressure.bonus[eid]!;
    const dives = place.depthM !== undefined && requiredPressureRating(place.depthM) > rating;
    // And only where it can lie, at the end of the way in and all along it. Over ground past its
    // rating it follows no floor, and lies at the depth it came at, beside whoever did the same.
    const clear = (out: { x: number; y: number }, rest: { x: number; y: number }): boolean => {
      const floorM = Math.min(world.terrain.floorAt(rest.x, rest.y), DEPTH.MAX_M);
      const over = requiredPressureRating(floorM - FOLLOW_FLOOR.CLEARANCE_M) > rating;
      const depthM = over && !dives ? Position.depth[eid]! : floorM;
      const between = { x: (out.x + rest.x) / 2, y: (out.y + rest.y) / 2 };
      return [out, between, rest].every(({ x, y }) => roomToLie(world, eid, x, y, depthM));
    };
    const hull = { ...from, holds };
    const legs = isStand(ring, place)
      ? standApproach(place, ring, hull, clear)
      : toneApproach(place, hull, clear);
    return legs.map((leg) => ({ ...leg, dives }));
  }

  /** The nearest of these rings that a click is inside, with the place it is for. */
  private ringAt(
    waiting: ReadonlySet<string>,
    x: number,
    y: number
  ): { place: MissionSounding; ring: AuthoredMarker } | undefined {
    const apartM = (ring: AuthoredMarker): number => Math.hypot(ring.x - x, ring.y - y);
    return (this.definition.soundings ?? [])
      .flatMap((place) => {
        const ring = this.definition.markers.find(({ id }) => id === place.markerId);
        return ring !== undefined && waiting.has(ring.id) ? [{ place, ring }] : [];
      })
      .filter(({ ring }) => apartM(ring) <= ring.radiusM)
      .sort((a, b) => apartM(a.ring) - apartM(b.ring))[0];
  }

  /**
   * Where the rest of a squad lies that is sent into a stand along with the hull it waits for, or null
   * for any other click: to one side of it, each on the side it is on, `STAND_CLEAR_M` off
   * (docs/ui-ux.md §10.5, #2668). Six clicked into a ring for one shoved that one off its bow.
   */
  besideStand(
    slot: number,
    squad: readonly number[],
    x: number,
    y: number
  ): ((from: { x: number; y: number }) => { x: number; y: number }) | null {
    if (slot !== this.definition.playerSlot || squad.length < 2) return null;
    const theirs = this.tonePlaces.filter(({ taker }) => squad.includes(taker.unitId));
    const clicked = this.ringAt(new Set(theirs.map(({ markerId }) => markerId)), x, y);
    if (clicked === undefined || !isStand(clicked.ring, clicked.place)) return null;
    const { ring, place } = clicked;
    const away = Math.atan2(ring.y - place.y, ring.x - place.x);
    const aside = { x: -Math.sin(away), y: Math.cos(away) };
    return (from) => {
      const side = (from.x - ring.x) * aside.x + (from.y - ring.y) * aside.y < 0 ? -1 : 1;
      const offM = side * MISSION.STAND_CLEAR_M;
      return { x: ring.x + aside.x * offM, y: ring.y + aside.y * offM };
    };
  }

  /** The tender tag behind this entity, or null when it is not a tender. */
  private tagOfTender(eid: number): MissionTag | null {
    for (const tag of this.tenderTags) {
      if (this.lastWorld !== null && this.eidOf(this.lastWorld, tag) === eid) return tag;
    }
    return null;
  }

  /**
   * True for an ability this mission withholds from this slot.
   *
   * The locks are the player's, and only the player's: a scripted party's ping
   * is the mission happening, not a rule being broken.
   */
  denies(slot: number, ability: MissionAbility): boolean {
    if (slot !== this.definition.playerSlot) return false;
    return this.definition.locks.some((lock) => lock.ability === ability);
  }

  /**
   * One Echo tick: fire due beats, hold the creatures on course, apply the
   * escort hold and the silence ledger, re-derive every objective from the
   * player's own snapshot, and rebuild the view.
   */
  tick(
    world: SimWorld,
    sink: MissionCommandSink,
    own: EchoSnapshot,
    heardTier: HeardTier = () => ResolutionTier.Silent
  ): MissionResolution | null {
    if (this.resolution !== null) return null;
    const started = performance.now();
    this.lastWorld = world;

    this.noteFire(world);
    this.fireDueBeats(world, sink);
    this.holdCommitments(world);
    this.applyTransits(world, sink);
    this.resolveRoleIds(world);
    this.noteArrivals(world, own);
    this.pairedIds = pairedNodesOf(world, this.definition.playerSlot);
    this.applyLifts(world);
    this.applySoundings(world);
    this.tellSoundings(own);
    this.applyAbility(world);
    this.applyGrants(world);
    this.applyWalk(world, own);
    this.applyHolds(world);
    this.applyEmitters(world);
    this.applyAttendance(world, heardTier);
    this.applyTolerance(world, own);
    this.applySweep(world, sink);
    this.applyMovementHolds(world, own);
    this.applySilenceLedger(world, own);
    const sent: OwnForce = { ...own, sentTo: this.cameTo, boundFor: this.underWay(world, own) };
    this.fireConditionalBeats(world, sink, sent);
    this.applyHeadcount(world, sent);
    this.deriveObjectives(world, sent);
    if (this.resolveRequested) this.resolve(sent);
    this.rebuildView(sent);

    const cost = performance.now() - started;
    if (cost > this.worstMs) this.worstMs = cost;
    return this.resolution;
  }

  /** The view, or null when nothing changed since the last drain. */
  takeView(): MissionView | null {
    const view = this.view;
    this.view = null;
    return view;
  }

  /**
   * The name each of the player's living hulls goes by, by entity id — the
   * snapshot's `OwnUnit.callsign`. Empty for a mission that names none.
   *
   * Rebuilt per call into one map rather than allocated, because the own-force
   * list asks on every Echo pass; it is at most a party's worth of entries.
   */
  callsigns(world: SimWorld): ReadonlyMap<number, string> {
    this.callsignIds.clear();
    for (const [tag, callsign] of this.callsignTags) {
      const eid = this.eidOf(world, tag);
      if (eid !== 0) this.callsignIds.set(eid, callsign);
    }
    return this.callsignIds;
  }

  /**
   * The current view, without draining it — for a client that has just
   * (re)joined and missed every edge so far.
   */
  get currentView(): MissionView | null {
    return this.latest;
  }

  /**
   * What the silence order is reading and what it is holding that reading to —
   * `EchoSnapshot.boundSig`, annotated by `Match.tickMission` on the pass that
   * produced it (#623 criterion 8).
   *
   * Not on `MissionView`. `rebuildView` keys its edge on a JSON of the whole
   * view and rounds `debtS` precisely so the edge stops firing continuously; a
   * live SIG reading on the view would fire it every Echo tick and re-send
   * every objective, marker and lock with it. This rides the snapshot the
   * reading was taken from instead, which is the payload that is being sent
   * on that tick anyway.
   *
   * Null where no order is in force — no `arrayTag`, no ledger, no rule — so
   * the panel draws a ceiling only where there is one to draw.
   *
   * Rounded up here rather than in the client: see `BoundSig.peak`. Every
   * `silenceCeilingSig` is a whole number, so rounding up is the one rounding
   * under which the player's comparison and the ledger's come out the same on
   * every input.
   */
  get boundSig(): BoundSig | null {
    if (this.definition.arrayTag === undefined) return null;
    const setName = this.definition.silenceSetName;
    return {
      peak: Math.ceil(this.boundPeak),
      ceiling: this.definition.silenceCeilingSig,
      // The authored word and nothing else. `silenceRole` is one field away
      // and is the wrong one: it indexes the ledger and is an internal id, so
      // defaulting to it here is how `called SIG 022 / 025` would reach a
      // screen (docs/ui-ux.md §10.5). Omitted rather than sent as
      // `undefined`, so an unworded court and a worded one do not differ on
      // the wire by a key that means nothing.
      ...(setName === undefined ? {} : { setName }),
    };
  }

  /** Authored lines a `say` beat produced since the last drain. */
  takeLines(): MissionLine[] {
    if (this.lines.length === 0) return [];
    return this.lines.splice(0, this.lines.length);
  }

  /**
   * The bells struck since the last drain, for the snapshot of the pass they rang on.
   *
   * The emitters are what everybody else hears. They are the player's own, and own noise
   * is no contact, so without this the plateau that rang was the one party in the water
   * that could not hear it (#2464).
   */
  takeBells(): BellsRung | null {
    const { rung } = this;
    this.rung = null;
    return rung;
  }

  get worstMsCost(): number {
    return this.worstMs;
  }

  // --- Beats ---------------------------------------------------------------

  private fireDueBeats(world: SimWorld, sink: MissionCommandSink): void {
    const beats = this.definition.beats;
    while (this.cursor < beats.length && beats[this.cursor]!.atTick <= world.tick) {
      const beat = beats[this.cursor]!;
      if (!this.isMoot(world, beat)) this.fire(world, sink, beat);
      this.cursor++;
    }
  }

  /** One the day has made untrue, which is dropped as its tick comes (types.ts, `MissionBeat`). */
  private isMoot(world: SimWorld, beat: MissionBeat): boolean {
    return (
      (beat.unlessMet !== undefined && this.isMetForNow(beat.unlessMet)) ||
      (beat.unlessSpent === true && this.abilityFiredAtTick >= 0) ||
      (beat.unlessFired === true && this.fired) ||
      (beat.onceLost !== undefined && !this.hasCost(world, beat.onceLost)) ||
      (beat.whileAfloat !== undefined &&
        [beat.whileAfloat].flat().every((tag) => this.eidOf(world, tag) === 0))
    );
  }

  /** Whether the day has cost the player a hull of this role: gone, or struck from the count. */
  private hasCost(world: SimWorld, role: MissionRole): boolean {
    const own = this.definition.parties.find(({ slot }) => slot === this.definition.playerSlot);
    return (own?.units ?? []).some(
      (unit) =>
        unit.role === role && (this.struckTags.has(unit.tag) || this.eidOf(world, unit.tag) === 0)
    );
  }

  /** The close before its own tick, with the words that are its own said first (`atClose`). */
  private readEarly(world: SimWorld, own: OwnForce): void {
    if (this.resolution !== null) return;
    for (const beat of this.definition.beats.slice(this.cursor)) {
      if (beat.kind !== 'say' || beat.atClose !== true || this.isMoot(world, beat)) continue;
      this.speak(world, beat.speaker, beat.text, beat.voice, beat.speakerId);
    }
    this.resolve(own);
  }

  /**
   * Whether anybody has fired on a party the mission spares. Its truce goes at the first blow
   * (`wakeSpared`), and a spared party takes no blow but the player's.
   */
  private noteFire(world: SimWorld): void {
    this.fired = this.definition.parties.some(
      (party, index) => party.spared === true && !world.truces.has(index)
    );
  }

  /**
   * The other list — docs/mission-aptitude.md §13's row.
   *
   * Evaluated **after** every tally this tick has been updated and immediately
   * before the objectives are derived from the same snapshot, which is the one
   * placement that keeps the panel and the water telling the same story. §5's
   * warning is the survey reacting to a number the player is already looking
   * at, so the tick the reading says twenty has to be the tick the barge stops
   * coring; firing these at the top of the tick beside the schedule would
   * evaluate them against last pass's tolerance and put the coring an Echo
   * interval behind its own cause.
   *
   * On the mission tick's budget, and bounded by authorship the way the
   * emitters and the soundings are: one `isMet` per unfired conditional beat
   * per pass, over a list a mission writes by hand, and each beat leaves the
   * list for good the moment it fires.
   */
  private fireConditionalBeats(world: SimWorld, sink: MissionCommandSink, own: OwnForce): void {
    const beats = this.definition.conditionalBeats;
    if (beats === undefined) return;
    const due = dueConditionalBeats(beats, this.firedConditions, (beat, index) => {
      if (!this.conditionStartedAt.has(index)) this.conditionStartedAt.set(index, world.tick);
      if (beat.notBeforeTick !== undefined && world.tick < beat.notBeforeTick) return false;
      if (beat.onceFired !== undefined && !this.firedGroups.has(beat.onceFired.group)) return false;
      if (beat.unless !== undefined && this.meets(beat.unless, own, world.tick)) return false;
      const aboard = beat.whileAfloat === undefined ? [] : [beat.whileAfloat].flat();
      if (aboard.length > 0 && aboard.every((tag) => this.eidOf(world, tag) === 0)) return false;
      return this.meets(beat.when, own, this.conditionStartedAt.get(index) ?? world.tick);
    });
    for (const index of due) {
      this.firedConditions.add(index);
      this.fire(world, sink, beats[index]!);
    }
    // The choice groups (types.ts, `choiceGroup`): after everything due this
    // pass has fired, retire every unfired beat sharing a fired beat's group.
    // After, not during, so two effects hung on one condition fire together
    // before their group closes behind them.
    if (due.length > 0) {
      const closed = new Set<string>();
      for (const index of due) {
        const group = beats[index]!.choiceGroup;
        if (group === undefined) continue;
        closed.add(group);
        if (!this.firedGroups.has(group)) this.firedGroups.set(group, world.tick);
      }
      if (closed.size > 0) {
        for (let i = 0; i < beats.length; i++) {
          const group = beats[i]!.choiceGroup;
          if (group !== undefined && closed.has(group)) this.firedConditions.add(i);
        }
      }
    }
  }

  /**
   * One predicate, against the snapshot this slot is being sent on this tick.
   *
   * Shared by the objectives and the conditional beats so the number a beat
   * fires on and the number the panel reads out are the same one, computed
   * under the same rule — `peakSigOf`'s argument, applied to the whole
   * predicate vocabulary rather than to one of its cases. It is also the only
   * place the tallies are handed out, which keeps `predicates.ts`' parameter
   * list the single audit point it is documented as being.
   */
  private meets(
    predicate: MissionConditionalBeat['when'],
    own: OwnForce,
    startedTick: number
  ): boolean {
    return isMet(
      predicate,
      own,
      (role) => this.idsFor(role as MissionRole),
      (id) => regionById(this.definition, id, this.grantedRegions),
      startedTick,
      (lift) => this.loadedFor(lift),
      this.attendedTags.size,
      (tier, hulls) => exposedAtLeast(hulls ? this.hullsByTier : this.exposedByTier, tier),
      this.soundedIds,
      this.turnedRows.size,
      this.pairedIds
    );
  }

  private fire(world: SimWorld, sink: MissionCommandSink, beat: MissionBeatEffect): void {
    switch (beat.kind) {
      case 'move': {
        const eid = this.eidOf(world, beat.tag);
        if (eid === 0) return;
        const there = this.definition.regions.find((region) => region.id === beat.unlessIn);
        if (there !== undefined && inRegion(there, Position.x[eid]!, Position.y[eid]!)) return;
        sink.applyMove(Owner.slot[eid]!, eid, beat.x, beat.y, false);
        if (beat.depthM !== undefined) sink.applyDepth(Owner.slot[eid]!, eid, beat.depthM);
        return;
      }
      case 'ping': {
        const eid = this.eidOf(world, beat.tag);
        // The mission's central event, and it goes through the same validated
        // path a player's ping does: SIG 95, a Tier-4 reveal, and the player
        // lit on the far side of it.
        if (eid !== 0) sink.applyPing(Owner.slot[eid]!, eid);
        return;
      }
      case 'silent': {
        const eid = this.eidOf(world, beat.tag);
        if (eid !== 0) sink.applySilent(Owner.slot[eid]!, eid, beat.active);
        return;
      }
      case 'creature': {
        let eid = this.eidOf(world, beat.tag);
        if (eid === 0 && beat.spawnAt !== undefined && beat.species !== undefined) {
          eid = spawnFauna(world, {
            species: beat.species,
            x: beat.spawnAt.x,
            y: beat.spawnAt.y,
            depth: beat.spawnAt.depthM,
          });
          if (eid !== 0) this.register(world, beat.tag, eid);
          // Living terrain has to reach the grid. The propagation rebuild
          // gathers every surviving cluster, but nothing schedules it for a
          // *birth*: the seeder rebuilds once after its roster and `reap`
          // rebuilds on a death, so a cluster a beat placed masked nothing
          // until a storm boundary or another jelly's death happened to
          // rebuild the grid. Deep Furrow's three sat that way from #306.
          if (eid !== 0 && beat.species === FaunaSpecies.Tetherjelly) rebuildPropagation(world);
          // Under a number nobody else has, so a shot at one wakes no other, and ends no party's truce.
          if (eid !== 0 && beat.spared === true) {
            spare(world, eid, this.definition.parties.length + this.sparedAnimals++);
          }
        }
        if (eid === 0) return;
        // One creature, one commitment: a second beat for the same tag
        // *replaces* the first rather than joining it. Sorrowgate turns the
        // colossus toward the basin at 10:40 while its 09:20 drive to the gate
        // is still live to the tick, and `holdCommitments` walks the list
        // backwards — so without this the older commitment writes last and the
        // transit stutters back toward the chamber on the one tick the player
        // is watching it leave.
        const stale = this.commitments.findIndex((held) => held.tag === beat.tag);
        if (stale !== -1) this.commitments.splice(stale, 1);
        this.commitments.push({
          tag: beat.tag,
          x: beat.driveTo.x,
          y: beat.driveTo.y,
          depthM: beat.driveTo.depthM,
          untilTick: beat.untilTick,
        });
        // The Sounder's answering call (docs/audio-direction.md §5, #2231). `loud`
        // marks the beats a mission's document says are heard. One parked at rest is
        // not, nor one turned while it is already calling, and that holds even where
        // the turn is through the player's own yard (docs/mission-trench-awakening.md
        // §8 lists what the row hears, and 13:00 is not on it). By what the creature is and not by `beat.species`, which only the beat that
        // spawns it carries.
        if (beat.loud && Fauna.species[eid] === FaunaSpecies.Sounder) {
          world.sounderCalls.add(this.definition.playerSlot);
        }
        return;
      }
      case 'lose': {
        const eid = this.eidOf(world, beat.tag);
        // Zero the hull and let `reap` do the rest. Killing an entity from
        // outside a system any other way skips the teardown that keeps a
        // recycled id from inheriting a live contact handle.
        if (eid !== 0 && hasComponent(world, Health, eid)) Health.hp[eid] = 0;
        return;
      }
      case 'release':
        this.heldUntil.delete(beat.tag);
        return;
      case 'strike': {
        const region = this.definition.regions.find((candidate) => candidate.id === beat.region);
        // `ground`'s reason: a misspelt region is the mission test's to catch,
        // and mid-flight the count simply stands as it was.
        if (region === undefined) return;
        const tags = this.tagsFor(beat.role);
        const ids = this.idsFor(beat.role);
        for (const tag of [...tags]) {
          const eid = this.eidOf(world, tag);
          if (eid === 0 || !inWater(world, eid)) continue;
          if (!inRegion(region, Position.x[eid]!, Position.y[eid]!)) continue;
          // Out of the role, not just out of this tick's ids: `resolveRoleIds`
          // rebuilds from the tags, and a struck hull that later reaches the
          // gate must still read as nobody the count is waiting for. The id
          // goes too, so a conditional strike — fired after this tick's
          // rebuild — is in the objectives derived on the same pass.
          tags.delete(tag);
          ids.delete(eid);
          this.struckTags.add(tag);
          this.struckIds.add(eid);
        }
        return;
      }
      case 'transit': {
        const eid = this.eidOf(world, beat.tag);
        // Dropped, not deferred, for a hull in a hold: it has no point to
        // walk the route from (docs/systems-echo.md §3).
        if (eid === 0 || !inWater(world, eid)) return;
        // Replaces, never joins — the `creature` beat's rule, and the whole
        // point: a conditional transit south is how a scheduled walk north is
        // cancelled (types.ts, `transit`).
        this.transits.set(beat.tag, {
          legs: beat.legs,
          startTick: world.tick,
          startX: Position.x[eid]!,
          startY: Position.y[eid]!,
        });
        return;
      }
      case 'ground': {
        const region = this.definition.regions.find((candidate) => candidate.id === beat.region);
        // A beat naming a region that does not exist is an authoring error, and
        // it is one the mission test catches by name. Silently doing nothing
        // here is right at runtime: a mission mid-flight is not the place to
        // throw, and the ground simply stays as the map authored it.
        if (region === undefined) return;
        // Every field is optional and the beat may carry only a grant, so the
        // repaint is skipped when it says nothing about ground or water —
        // `fillGround` with three undefineds would otherwise walk the
        // rectangle to write nothing.
        if (beat.floorM !== undefined || beat.ceilingM !== undefined || beat.biome !== undefined) {
          world.terrain.fillGround(region.x, region.y, region.widthM, region.heightM, {
            floorM: beat.floorM,
            ceilingM: beat.ceilingM,
            biome: beat.biome,
          });
        }
        // The grant is remembered against the region id rather than written
        // into the map, because it is not a property of the ground: it is the
        // mission's, it is rebuilt into `world` on every pass, and it has to
        // survive a reload of the terrain it stands over. Zero is a real value
        // and removes an authored grant, which is what a furrow that fails
        // does — so the test is `undefined`, never falsy.
        if (beat.pressureBonus !== undefined)
          this.grantedRegions.set(region.id, beat.pressureBonus);
        return;
      }
      case 'objective':
        // A beat never fails an objective the player has met —
        // `deriveObjectives`' own invariant, held against beats too: reaching
        // the aperture is a thing that happened, and un-happening it would
        // rewrite the player's history. The case is real, not defensive:
        // docs/mission-tolerance.md §6 fires "the other aperture fails" off
        // each delivery, and a player who sets the casting and then drives
        // the empty barge through the second aperture's water would
        // otherwise trip the mirror conditional and lose the seal they set.
        // But a row that is read afresh on every pass is met for no longer
        // than it is true: the line stood, and has fallen (#2657).
        if (
          beat.status === ObjectiveStatus.Failed &&
          this.statuses.get(beat.id) === ObjectiveStatus.Met &&
          !this.definition.objectives.some((o) => o.id === beat.id && isReadAfresh(o))
        ) {
          return;
        }
        this.statuses.set(beat.id, beat.status);
        return;
      case 'bell':
        // One, at the walk's own figure and for its own length. Every row's at
        // once is the commander's act, and it has never been rung (§4.4).
        this.ring(
          world,
          BellCall.Convened,
          (row) => row.id === beat.row,
          this.definition.walk?.bell.ticks ?? 0
        );
        return;
      case 'complaint':
        this.complaint = { level: beat.level, text: beat.text };
        return;
      case 'say': {
        this.speak(world, beat.speaker, beat.text, beat.voice, beat.speakerId);
        if (beat.scene !== undefined) this.heardScenes.add(beat.scene);
        return;
      }
      case 'resolve':
        // Deferred, not applied here. Beats fire before objectives are
        // re-derived, so resolving inside the beat would close the mission
        // against last tick's world — and a tender that crossed the line in
        // the final 0.2 s would be counted as behind the gate. The court reads
        // the count it has, not the one it had.
        this.resolveRequested = true;
        return;
    }
  }

  /** One line on the channel, in the speaker's register and, where the string names one, as them. */
  private speak(
    world: SimWorld,
    speaker: string,
    text: string,
    voice: MissionVoice = voiceOf(this.definition.playerFaction),
    speakerId: MissionSpeaker = speakerOf(speaker, voice)
  ): void {
    this.lines.push({ tick: world.tick, speaker, text, voice, speakerId });
  }

  /**
   * Hold committed creatures on their authored course.
   *
   * Re-asserted every Echo tick rather than set once, because the fauna
   * system's own escalate-and-cool bookkeeping would otherwise walk the
   * creature off the beat. With no target and the Committed stage, `pursue`
   * drives toward `homeX`/`homeY` and `Acoustic.sig` sits at the species'
   * active figure — which is what makes the approach the loudest thing on the
   * map, and audible long before it arrives.
   *
   * **A scripted creature is deafened, not merely corrected.** Clearing
   * `targetEid` here is not enough on its own and it is worth being explicit
   * about why: this runs at 5 Hz and `faunaSystem` runs at 60, so between two
   * passes of this method `listen` can acquire a hull and `act` can steer at
   * it, match its depth, and — for a Sounder, which does not stop at weapons
   * range — grind straight through it. Roughly two ticks in five of a five-
   * minute approach, with the flight under a silence order and unable to shoot
   * back. So `senseS` is pinned instead: the creature never listens, so it
   * never has a target to be corrected out of. That is also the fiction
   * exactly — docs/mission-sorrowgate.md §7 has the colossus answering an
   * emission and never noticing the flight at all, and a creature that does
   * not listen is what that sentence describes.
   */
  private holdCommitments(world: SimWorld): void {
    for (let i = this.commitments.length - 1; i >= 0; i--) {
      const commitment = this.commitments[i]!;
      if (world.tick > commitment.untilTick) {
        this.commitments.splice(i, 1);
        // Give the creature its ears back on the way out. `senseS` is pinned
        // below for as long as the commitment holds, and left pinned it would
        // outlast the mission: a released creature would be permanently deaf,
        // drifting home and never hearing a thing. Set to the ordinary
        // interval rather than to zero so it re-acquires on its own cadence
        // instead of on the tick the beat happened to end.
        const released = this.eidOf(world, commitment.tag);
        if (released !== 0 && hasComponent(world, Fauna, released)) {
          Fauna.senseS[released] = DRIFT.SENSE_INTERVAL_S;
          // And its own water back: a transit's depth is the transit's, and a
          // released creature holds the species' band again — the band it
          // rests in on *this* map, so a re-homed cluster comes home to the
          // canopy and not to a duct the plateau does not have.
          Fauna.homeDepth[released] = ambientBandFor(
            world,
            Fauna.species[released] as FaunaSpecies
          ).workingDepthM;
          // And its hull: a released creature is the Drift's again, and the
          // Drift can be shot. This is what keeps a placed Hollow — committed
          // to its own spawn for no ticks at all — renderable for the band.
          Fauna.driven[released] = 0;
        }
        continue;
      }
      const eid = this.eidOf(world, commitment.tag);
      if (eid === 0 || !hasComponent(world, Fauna, eid)) {
        this.commitments.splice(i, 1);
        continue;
      }
      // Driven to a place rather than at a hull: `pursue` falls back to
      // `homeX`/`homeY` whenever there is no target, whatever the stage, and
      // it is the *absence* of a target that keeps this authored rather than
      // emergent — the colossus is answering the emission, not hunting the
      // player, and docs/mission-sorrowgate.md §7 turns on it never noticing
      // the flight at all.
      Fauna.homeX[eid] = commitment.x;
      Fauna.homeY[eid] = commitment.y;
      // The depth the document put the line at, or the species' own. Held
      // every pass for `homeX`'s reason: `act` climbs or sinks toward it at
      // the Drift's vertical speed, and nothing else may pull it off.
      Fauna.homeDepth[eid] =
        commitment.depthM ??
        ambientBandFor(world, Fauna.species[eid] as FaunaSpecies).workingDepthM;
      Fauna.targetEid[eid] = 0;
      Fauna.stage[eid] = FaunaStage.Committed;
      // Deaf for the length of the commitment. `faunaSystem` counts this down
      // by `dt` and only calls `listen` when it reaches zero, so a figure well
      // past any Echo interval means it never reaches zero while the mission
      // is holding this creature. The expiry branch above puts it back.
      Fauna.senseS[eid] = SCRIPTED_SENSE_S;
      // And unkillable by weapons for the same length. The beat is the
      // document's, and a gun that could end it early would be the roster
      // overruling the mission — which is exactly what twelve idle guns at
      // Intake's muster did to its colossus before this was written (#349).
      // The `lose` beat still zeroes a hull directly; the document may kill
      // what it drives, the player may not.
      Fauna.driven[eid] = 1;
      // A targetless Committed creature is moved to Cooling by the ladder on
      // the very next tick. That is fine and deliberate: Cooling still drives
      // toward home and still emits at `sigActive`, so the approach stays the
      // loudest thing on the map. What must not happen is Cooling running out
      // — that would drop it to Ambient, quiet, and drifting away — so the
      // timer is held full and the quiet counter cleared on every pass.
      Fauna.quietS[eid] = 0;
      Fauna.coolingS[eid] = DRIFT.COOLING_S;
    }
  }

  // --- The mission's rules -------------------------------------------------

  /**
   * Walk every hull under a `transit` beat to where its route says it should
   * be now, and drop the route once it is walked.
   *
   * Re-asserted every pass, the `holdCommitments` habit: one move order per
   * hull per pass, idempotent, so a replay walks the same route. The order is
   * to the point the route reaches one Echo interval from now rather than to
   * this instant's point, so a hull ordered on a slow leg has somewhere to go
   * rather than a point it is already standing on — it walks in short steps
   * and idles between them, which is a column keeping station with a schedule
   * (docs/mission-standing-wave.md §6).
   */
  private applyTransits(world: SimWorld, sink: MissionCommandSink): void {
    if (this.transits.size === 0) return;
    for (const [tag, transit] of this.transits) {
      const eid = this.eidOf(world, tag);
      if (eid === 0) {
        this.transits.delete(tag);
        continue;
      }
      let legStartTick = transit.startTick;
      let fromX = transit.startX;
      let fromY = transit.startY;
      let target: { x: number; y: number } | null = null;
      // The depth of the leg in hand, or of the last one once every leg is
      // walked: ordered with the move, so a route can climb into water its
      // hull could not otherwise enter (`MissionLeg.depthM`, #1239).
      let depthM: number | undefined;
      for (const leg of transit.legs) {
        const legEndTick = legStartTick + leg.ticks;
        if (world.tick + ECHO_TICK_INTERVAL < legEndTick) {
          const t = Math.min(
            1,
            Math.max(0, (world.tick + ECHO_TICK_INTERVAL - legStartTick) / Math.max(1, leg.ticks))
          );
          target = { x: fromX + (leg.x - fromX) * t, y: fromY + (leg.y - fromY) * t };
          depthM = leg.depthM;
          break;
        }
        legStartTick = legEndTick;
        fromX = leg.x;
        fromY = leg.y;
        depthM = leg.depthM;
      }
      if (depthM !== undefined) sink.applyDepth(Owner.slot[eid]!, eid, depthM);
      if (target === null) {
        // Every leg is walked. The last point is ordered once more so a hull
        // that was idling short of it finishes, and the route is forgotten.
        sink.applyMove(Owner.slot[eid]!, eid, fromX, fromY, false);
        this.transits.delete(tag);
        continue;
      }
      sink.applyMove(Owner.slot[eid]!, eid, target.x, target.y, false);
    }
  }

  /**
   * A tender moves only while an escort is close enough to hear for it.
   *
   * The tenders are deaf, the route out is a drowned district full of hard
   * acoustic shadows, and a deaf hull in one does not move without ears
   * (docs/mission-sorrowgate.md §8). This is the escort, and it is made
   * entirely of listening and position — nothing is shot at. Enforced here,
   * server-side, because a client that decided for itself when a tender may
   * move would be deciding the mission.
   *
   * **Both axes, and the vertical one is not an afterthought.** §9 gives
   * 16:00–19:00 to "the run north *and the climb*", and the climb is 1,150 m
   * of the journey out. Clamping `MoveOrder` alone left a tender that had been
   * given a depth order rising the whole way with no ears, frozen horizontally
   * the entire time — a hull stopped dead and ascending, which reads as a bug
   * whatever the rule says. `Match.orderDepth` refuses the *order*; this is the
   * continuous half, for an order that was legal when it was given and stopped
   * being so when the flight flew off.
   *
   * **The clamp is a pause and the pass says so out loud.** Both halves are
   * #478. An order taken off a tender is kept (`suspend`) and given back the
   * pass its ears return (`resume`), because §8's rule is that a tender moves
   * *while* an escort is in range — a hull that had to be re-ordered after
   * every scouting run was a cancellation wearing a pause's name. And every
   * hull held by either rule is listed for the wire, so the shell can say which
   * hold a hull is under instead of the server refusing in silence; the
   * `releaseTick` half of that covers hulls of any role, which is why this pass
   * no longer skips everything that is not a `tender`.
   */
  private applyMovementHolds(world: SimWorld, own: EchoSnapshot): void {
    // Radius zero is the rule switched off (types.ts, `escortRadiusM`): every
    // tender reads as escorted, which also settles `holdsMovement` through
    // `lastEscorted`, while a `releaseTick` hold keeps its own force — the
    // writ's schedule is not the escort's permission.
    const disabled = this.definition.escortRadiusM <= 0;
    const escorts = this.idsFor('escort');
    const held: MovementHold[] = [];
    const ears: number[] = [];
    world.movementHeld.clear();
    for (const party of this.definition.parties) {
      if (party.slot !== this.definition.playerSlot) continue;
      for (const unit of party.units) {
        const tender = unit.role === 'tender';
        // A hull the mission holds by neither rule is not the wire's business.
        if (!tender && unit.releaseTick === undefined) continue;
        const eid = this.eidOf(world, unit.tag);
        if (eid === 0 || !hasComponent(world, MoveOrder, eid) || !inWater(world, eid)) continue;

        const unreleased = world.tick < (this.heldUntil.get(unit.tag) ?? 0);
        if (!tender) {
          // Held by the clock alone: `holdsMovement` refuses the orders, and
          // this pass only has to say so. Nothing is clamped, because nothing
          // put a legal order on this hull to clamp — the refusal has been in
          // force since tick zero.
          if (unreleased) held.push({ unitId: eid, reason: MovementHoldReason.Unreleased });
          continue;
        }

        // A loaded tender has ears to draw, escorted or not; the rule off has
        // none, because a ring nothing is held by would be a promise of one.
        if (!unreleased && !disabled) ears.push(eid);
        const escortedNow = disabled || this.escorted(own, escorts, eid);
        if (escortedNow) this.lastEscorted.add(unit.tag);
        else this.lastEscorted.delete(unit.tag);
        if (unreleased || !escortedNow) {
          this.suspend(world, unit.tag, eid);
          world.movementHeld.add(eid);
          // A paused route and a refused one look the same from the bridge (#2568). The
          // legs queued behind it wait as well (`movementHeld`), and are a route too.
          const resumes =
            (this.suspended.get(unit.tag)?.move ?? null) !== null || world.orderQueues.has(eid);
          held.push({
            unitId: eid,
            reason: unreleased ? MovementHoldReason.Unreleased : MovementHoldReason.Unescorted,
            ...(resumes ? { resumes } : {}),
          });
        } else {
          this.resume(world, unit.tag, eid);
        }
      }
    }
    this.held = held;
    this.ears = ears;
  }

  /**
   * Stop, or Hold, given to a hull the escort hold is keeping: the route the
   * hold is saving for it goes too, or the hull would come out of the hold on
   * an order the player had just stopped (#1322). Its depth stays, as Stop
   * leaves a hull's depth alone; its plan is the queue's, which Stop and Hold
   * already clear.
   */
  dropHeldRoute(eid: number): void {
    const tag = this.tagOfTender(eid);
    const saved = tag === null ? undefined : this.suspended.get(tag);
    // Taken off its way, it is where it lies and not where it was going (`noteArrivals`).
    if (MoveOrder.active[eid] === 1 || (saved?.move ?? null) !== null) this.stoppedShort.add(eid);
    if (saved !== undefined) saved.move = null;
  }

  /**
   * Which of the player's hulls have come to the point they were sent to, or to rest in the crowd
   * round it — docs/ui-ux.md §10.5 (#2595). Hulls sent to one point push each other off it, and an
   * order ends there all the same (`crowdedOut`, movement.ts). Not one that is on its way, held on
   * it, taken off it, or stopped to fight: that one is where it is. One that has come stays come
   * until it is sent somewhere else, though the crowd may carry it some way round while it looks
   * for a place to lie.
   *
   * The point is the one ordered (`orderedTo`). A building on it ends the move at its edge, which
   * can be past the region's: Standing Wave's Bastion stands in the ring its six are counted in. So
   * there the hull has come when it lies by the edge.
   */
  private noteArrivals(world: SimWorld, own: EchoSnapshot): void {
    const gone = new Set(this.cameTo.keys());
    for (const { id } of own.units) {
      if (!hasComponent(world, MoveOrder, id)) continue;
      const to = orderedTo(world, id);
      const end = to.onWork ? { x: MoveOrder.x[id]!, y: MoveOrder.y[id]! } : to;
      const offM = Math.hypot(end.x - Position.x[id]!, end.y - Position.y[id]!);
      const came = this.cameTo.get(id);
      const stays = came !== undefined && came.x === to.x && came.y === to.y;
      if (MoveOrder.active[id] === 1) this.stoppedShort.delete(id);
      const comes = stays
        ? offM <= 2 * MISSION.SENT_REACH_M
        : offM <= MISSION.SENT_REACH_M && this.comesToRest(world, id);
      if (!comes) continue;
      this.cameTo.set(id, to);
      gone.delete(id);
    }
    for (const id of gone) this.cameTo.delete(id);
  }

  /**
   * Where each of the player's hulls that is under way was sent, for a reading (`orBound`). One on an
   * attack-move that has stopped to fight is on its way yet, as its own plan has it (orderQueue.ts).
   */
  private underWay(world: SimWorld, own: EchoSnapshot): SentTo {
    const bound = new Map<number, { x: number; y: number }>();
    for (const { id } of own.units) {
      if (hasComponent(world, Posture, id) && Posture.engage[id] === 1) {
        bound.set(id, { x: Posture.engageX[id]!, y: Posture.engageY[id]! });
      } else if (hasComponent(world, MoveOrder, id) && MoveOrder.active[id] === 1) {
        bound.set(id, orderedTo(world, id));
      }
    }
    return bound;
  }

  /** Whether a hull's last order has brought it as near its point as it will come. */
  private comesToRest(world: SimWorld, eid: number): boolean {
    if (MoveOrder.active[eid] === 1) {
      return pressesAtItsPlace(world, eid) && !world.orderQueues.has(eid);
    }
    const tag = this.tagOfTender(eid);
    const paused = tag !== null && (this.suspended.get(tag)?.move ?? null) !== null;
    const fights =
      (hasComponent(world, Posture, eid) && Posture.engage[eid] === 1) ||
      (hasComponent(world, Weapon, eid) && Weapon.orderedTargetEid[eid] !== 0);
    // Both nothing on a hull nobody has sent anywhere.
    const sent = MoveOrder.x[eid] !== 0 || MoveOrder.y[eid] !== 0;
    return sent && !paused && !fights && !this.stoppedShort.has(eid);
  }

  /**
   * Take the hull's orders off it, remembering them.
   *
   * Written on every pass the hold is in force rather than only on its leading
   * edge, because the order can be re-asserted underneath it: a `transit` beat
   * drives a scripted hull through `applyMove`, which is the sink's path and
   * so is not refused. That writes a fresher order than the one this is
   * holding, and the fresher one is the one to give back. The order queue does
   * not pop under the hold: `world.movementHeld` keeps the plan waiting where
   * it is (#1322).
   */
  private suspend(world: SimWorld, tag: MissionTag, eid: number): void {
    let saved = this.suspended.get(tag);
    if (saved === undefined) {
      saved = { move: null, depthM: null };
      this.suspended.set(tag, saved);
    }
    if (MoveOrder.active[eid] === 1) {
      saved.move = { x: MoveOrder.x[eid]!, y: MoveOrder.y[eid]! };
      MoveOrder.active[eid] = 0;
    }
    if (hasComponent(world, DepthOrder, eid) && DepthOrder.active[eid] === 1) {
      saved.depthM = DepthOrder.targetM[eid]!;
      DepthOrder.active[eid] = 0;
    }
  }

  /**
   * Give them back, if the hull is not already doing something newer.
   *
   * The `active === 0` guard is half the courtesy: a player who ordered the
   * tender somewhere else in the interval between the ears returning and this
   * pass has said the more recent thing, and a resumed route that overwrote it
   * would be the hold arguing with the player. A Stop or a Hold leaves
   * `active` at 0, which the guard cannot tell from the hold's own pause, so
   * `dropHeldRoute` is the other half.
   */
  private resume(world: SimWorld, tag: MissionTag, eid: number): void {
    const saved = this.suspended.get(tag);
    if (saved === undefined) return;
    this.suspended.delete(tag);
    if (saved.move !== null && MoveOrder.active[eid] === 0) {
      MoveOrder.x[eid] = saved.move.x;
      MoveOrder.y[eid] = saved.move.y;
      MoveOrder.active[eid] = 1;
    }
    if (
      saved.depthM !== null &&
      hasComponent(world, DepthOrder, eid) &&
      DepthOrder.active[eid] === 0
    ) {
      DepthOrder.targetM[eid] = saved.depthM;
      DepthOrder.active[eid] = 1;
    }
  }

  /**
   * The loudest hull the silence order actually binds.
   *
   * Not `own.peakSig`, which is the peak across everything the player owns —
   * and that includes the tenders, which the order does not bind: the order is
   * a condition of admission and the court cannot admit itself
   * (docs/mission-sorrowgate.md §4). A Harvester idles at 18 and runs at 40, so
   * measuring the whole force would have the flight in permanent debt for the
   * court's own freight being what it is, and the array would be withdrawn for
   * a rule nobody broke.
   *
   * Shares `peakSigOf` with the `quiet` predicate on purpose: the number the
   * court enforces and the number it reads out to the player have to be the
   * same one, and they were not until a test caught them disagreeing.
   */
  private flightPeakSig(own: EchoSnapshot): number {
    // The set the order actually binds, authored per mission (`silenceRole`):
    // Sorrowgate's flight, Attendance's shift. Defaulted rather than required,
    // because the prologue's word is the one every mission before this had.
    return peakSigOf(own, this.idsFor(this.definition.silenceRole ?? 'escort'));
  }

  /** True when any escort hull is inside the authored radius of this tender. */
  private escorted(own: EchoSnapshot, escorts: ReadonlySet<number>, tenderEid: number): boolean {
    const tx = Position.x[tenderEid]!;
    const ty = Position.y[tenderEid]!;
    const radius = this.definition.escortRadiusM;
    for (const unit of own.units) {
      if (!escorts.has(unit.id)) continue;
      if (Math.hypot(unit.x - tx, unit.y - ty) <= radius) return true;
    }
    return false;
  }

  /**
   * The lifts — the hold-and-cut of docs/mission-asset-recovery.md §8, and the
   * gift run of docs/mission-tend.md §13 as its cut-time-zero case.
   *
   * Presence, counted: a carrier inside its lift's region accrues one Echo
   * interval of cut per pass, and the load rigs the pass its ledger reaches
   * the authored figure. Progress pauses while the hull is elsewhere rather
   * than resetting — the cut is work done to rock, and leaving does not undo
   * it — which also keeps the rule legible: the meter tells the player the cut
   * is running, and coming back resumes it where it stood.
   *
   * `world.liftCutSig` is cleared and rebuilt whole every pass, the
   * `spireActive` arrangement, so a floor can never outlive its cut: a barge
   * that leaves mid-cut goes quiet on the next mission tick, a rigged load
   * never hums, and a recycled entity id cannot inherit a stranger's loudness.
   * A cut of zero ticks rigs on arrival and never touches the meter at all —
   * the gift is the strongest social gesture the setting has, not a work site.
   *
   * `loadedIds` is rebuilt from tags each pass for `deriveObjectives`' reason:
   * the snapshot reports raw entity ids, and a held id would silently disagree
   * with it. A carrier that dies simply stops resolving, so the load drops out
   * of every counter — which is what makes "machinery lost" a result the
   * epilogue can read rather than a retry.
   */
  private applyLifts(world: SimWorld): void {
    world.liftCutSig.clear();
    this.loadedIds.clear();
    this.loadedByLift.clear();
    this.loadStands.clear();
    for (const lift of this.definition.lifts ?? []) {
      const eid = this.eidOf(world, lift.tag);
      if (this.loadedLifts.has(lift.id)) {
        if (eid !== 0) {
          this.loadedIds.add(eid);
          this.loadedByLift.set(lift.id, eid);
          this.loadStands.set(lift.id, { unitId: eid, phase: 'aboard' });
        }
        continue;
      }
      if (eid === 0) continue;
      const begun = this.liftProgress.has(lift.id);
      this.loadStands.set(lift.id, { unitId: eid, phase: begun ? 'away' : 'waiting' });
      const region = this.definition.regions.find((candidate) => candidate.id === lift.region);
      if (region === undefined) continue;
      if (!inWater(world, eid)) continue;
      const unit = { id: eid, x: Position.x[eid]!, y: Position.y[eid]! };
      if (!standsIn(region, unit, this.cameTo)) continue;
      const worked = this.liftProgress.get(lift.id)?.ticks ?? 0;
      if (worked >= lift.cutTicks) {
        this.loadedLifts.add(lift.id);
        this.loadedIds.add(eid);
        this.loadedByLift.set(lift.id, eid);
        this.loadStands.set(lift.id, { unitId: eid, phase: 'aboard' });
        continue;
      }
      // Silence stops the work — docs/systems-echo.md §6's cannot-work price,
      // as docs/mission-tend.md §3 states it: "SIG falls to single digits,
      // the share stops accruing" — and so does a drive cut (§6, #1237). A
      // carrier in either neither accrues cut nor holds the authored floor, or
      // the stillness could not stop the work and going quiet would cost
      // nothing — the trade the button *is*.
      if (postureStopsWork(world, eid)) {
        const by = SilentRunning.active[eid] === 1 ? 'silent' : 'drive';
        this.loadStands.set(lift.id, { unitId: eid, phase: 'stopped', by });
        continue;
      }
      this.liftProgress.set(lift.id, { ticks: worked + ECHO_TICK_INTERVAL, lastTick: world.tick });
      this.loadStands.set(lift.id, { unitId: eid, phase: 'working' });
      world.liftCutSig.set(eid, lift.cutSig);
    }
  }

  /**
   * The soundings — docs/mission-aptitude.md §4, and the mechanism the mission
   * is named for: a formation read by hand, from within an authored radius,
   * **bow on it**, held for an authored span at an authored SIG.
   *
   * `applyLifts` above with a bearing added (§13), and the three differences
   * are the three things a bearing changes. The hold is against a point and a
   * radius rather than a region, because a facing has to be taken *to*
   * somewhere. The hold *aims* the hull, so a player who points it the short
   * way has spent the SIG budget without meaning to — that is the lesson, and
   * `soundingHolds` is where it is enforced. And a broken hold resets rather
   * than pausing (`accrueSounding` states why), which is the one decision this
   * row makes that the lift's does not.
   *
   * `world.soundingSig` is cleared and rebuilt whole every pass, the
   * `liftCutSig` arrangement and for its reasons: a floor can never outlive its
   * hold, a hull that turns away goes quiet on the next mission tick, and a
   * recycled entity id cannot inherit a stranger's loudness.
   *
   * On the mission tick's budget, and bounded by authorship: one hypot and one
   * dot product per authored sounding, which is a handful per pass at 5 Hz.
   *
   * What each hull is holding, and how each hold ended, are kept for
   * `tellSoundings` on the way past.
   */
  private applySoundings(world: SimWorld): void {
    world.soundingSig.clear();
    this.toneOf.clear();
    this.tonesEnded.length = 0;
    this.soundsAtTick = undefined;
    const over = this.tonesAreOver();
    for (const sounding of this.definition.soundings ?? []) {
      if (this.soundedIds.has(sounding.id)) continue;
      const eid = this.eidOf(world, sounding.tag);
      const holding = !over && eid !== 0 && this.holdingSounding(world, eid, sounding);
      // Every way of not holding lands here, a hull the mission has lost
      // included: that is the ultimate broken hold, and freezing its ledger
      // instead would leave a half-read formation waiting for a hull that is
      // never coming back.
      const before = this.soundingProgress.get(sounding.id) ?? 0;
      const held = accrueSounding(before, holding, ECHO_TICK_INTERVAL);
      this.soundingProgress.set(sounding.id, held);
      const ofS = sounding.holdTicks / SIM.TICK_HZ;
      const word = sounding.doing === undefined ? {} : { doing: sounding.doing };
      if (!holding) {
        if (before > 0 && eid !== 0) {
          this.endTone(eid, { heldS: before / SIM.TICK_HZ, ofS, ...word });
        }
        continue;
      }
      world.soundingSig.set(eid, sounding.sig);
      if (held >= sounding.holdTicks) {
        this.soundedIds.add(sounding.id);
        const answered = soundingAnswers(world.terrain, sounding);
        this.endTone(eid, { heldS: ofS, ofS, ...word, ...(answered ? { answered } : {}) });
        continue;
      }
      const atTick = world.tick + sounding.holdTicks - held;
      this.soundsAtTick = Math.min(this.soundsAtTick ?? atTick, atTick);
      const heldS = held / SIM.TICK_HZ;
      const other = this.toneOf.get(eid);
      if (other === undefined || ofS - heldS < other.ofS - other.heldS) {
        this.toneOf.set(eid, { heldS, ofS, sig: sounding.sig, ...word });
      }
    }
    this.tonePlaces = this.placesToSound(world);
  }

  /**
   * Whether a beat has closed every count of tones that was still open: *what is not taken is not
   * taken* (docs/mission-aptitude.md §5, #2649). A hull at a formation then holds nothing, and one
   * that was holding has its tone broken. A mission that counts none in a row goes on as it was.
   */
  private tonesAreOver(): boolean {
    const counts = this.definition.objectives
      .filter(({ predicate }) => predicate.kind === 'sound')
      .map(({ id, initial }) => this.statuses.get(id) ?? initial);
    return (
      counts.includes(ObjectiveStatus.Failed) &&
      counts.every((status) => status !== ObjectiveStatus.Pending)
    );
  }

  /**
   * The ringed soundings still to be taken, each with the hull it waits for (#2581). One whose
   * hull is lost waits for nobody, and so does one that authors no marker, which the chart
   * keeps to itself, and one whose hull is not where it can be begun from (`readyIn`).
   */
  private placesToSound(world: SimWorld): TonePlace[] {
    const places: TonePlace[] = [];
    for (const sounding of this.definition.soundings ?? []) {
      const { id, tag, markerId, depthM, doing, readyIn } = sounding;
      const unitId = this.eidOf(world, tag);
      if (markerId === undefined || unitId === 0 || this.soundedIds.has(id)) continue;
      const from = this.definition.regions.find((region) => region.id === readyIn);
      if (from !== undefined && !inRegion(from, Position.x[unitId]!, Position.y[unitId]!)) continue;
      const taker: TonePlace['taker'] = { unitId };
      if (depthM !== undefined) taker.depthM = depthM;
      if (doing !== undefined) taker.doing = doing;
      const ring = this.definition.markers.find((marker) => marker.id === markerId);
      if (ring !== undefined && isStand(ring, sounding)) {
        taker.faces = { x: sounding.x, y: sounding.y };
      }
      places.push({ markerId, taker });
    }
    return places;
  }

  private endTone(unitId: number, tone: ToneEnd): void {
    this.tonesEnded.push({ kind: SelfEventKind.ToneEnded, unitId, tone });
  }

  /**
   * The player's own soundings, onto the snapshot of the pass that judged them: which hull
   * is holding one, and how any that stopped had ended (#2465).
   *
   * Here and not with the rest of the hull's fields, which are collected before the mission
   * runs. A hold that broke would be told as standing for one pass more, and the tone would
   * go on past the break. And before the rows are derived, which ask it of a hull (`working`).
   */
  private tellSoundings(own: EchoSnapshot): void {
    if (this.toneOf.size > 0) {
      for (const unit of own.units) {
        const held = this.toneOf.get(unit.id);
        if (held !== undefined) unit.sounding = held;
      }
    }
    own.selfEvents.push(...this.tonesEnded);
  }

  /**
   * Whether this hull is taking this sounding this instant — the geometry of
   * `soundingHolds`, plus the two things it cannot see.
   *
   * **No bow, no sounding.** `Heading` is added by `spawnUnit` and by nothing
   * else (docs/systems-echo.md §8), so asking for the component is the same
   * question as "is this a hull": a structure cannot be pointed at a formation
   * any more than it can be driven to one.
   *
   * **Silence stops the work**, as it stops a cut and for the same words —
   * docs/systems-echo.md §6's cannot-work price, which a drive cut pays too
   * (#1237). Here it costs the hold outright rather than pausing it, and that
   * is docs/mission-aptitude.md §4's arithmetic arriving as a rule: a hull
   * that runs silent to take a sounding quietly loses the sounding, and
   * turning around was always the better trade.
   */
  private holdingSounding(world: SimWorld, eid: number, sounding: MissionSounding): boolean {
    if (postureStopsWork(world, eid)) return false;
    if (!hasComponent(world, Heading, eid) || !inWater(world, eid)) return false;
    const [x, y, depthM] = [Position.x[eid]!, Position.y[eid]!, Position.depth[eid]!];
    return soundingHolds(sounding, Heading.rad[eid]!, x, y, depthM);
  }

  /**
   * The walk — docs/mission-convocation.md §4, and the mechanism the mission is
   * named for: "A row **turns** when a live Commune hull has held inside its
   * 400 m for sixty seconds *and* the row's water has stayed under the ceiling
   * for all of it."
   *
   * `applySoundings` above with the bearing taken out and three things put in,
   * and each of the three is a decision the sounding did not have to make:
   *
   * **The circuit is a sequence.** Only the first unturned row is live, so the
   * plateau's question is somewhere rather than everywhere, and the mission is
   * "a continuous act of moving a small force around a large terrace ahead of a
   * question" (§4.3) rather than a checklist. Until the bell collapses it.
   *
   * **The ceiling is on the row's own water, not on the hull's SIG.** Measured
   * over the player's own hulls standing inside the radius, off the snapshot
   * they are already being sent — so the number the panel could compute and the
   * number the row enforces are the same one, `peakSigOf`'s argument applied to
   * a place instead of to a role. The bells are not in it: a bell ringing on a
   * row is the walk restarting or the plateau convening, and neither is a hull
   * failing to be quiet.
   *
   * **The stall is the one thing in this format that reads another party's
   * position**, and `MissionWalk`'s comment carries the argument in full. The
   * short version: it is authored map data resolved server-side, and what the
   * player is shown is *another party's hull is in the ring* — never who, never
   * where. §13 asks the row that adds it to say so, and it says so in three
   * places.
   *
   * On the mission tick's budget and bounded by authorship: one hypot per own
   * hull per live row, and one per scripted hull per live row, over a circuit a
   * document wrote by hand.
   */
  private applyWalk(world: SimWorld, own: EchoSnapshot): void {
    const walk = this.definition.walk;
    if (walk === undefined) return;

    this.expireBells(world);

    // The circuit has closed. The count is the edge's business now (§8), and a
    // closed circuit neither turns nor stalls.
    if (this.turnedRows.size >= walk.rows.length) {
      this.walkStands = { stand: 'waiting' };
      return;
    }

    // Sequentially, the first unturned row. Collapsed, all of them — §4's
    // second half: "Every row still unwalked completes in one sixty-second turn
    // rather than in sequence, provided each has a hull and each is under the
    // ceiling. The circuit stops being a queue."
    const live = this.walkCollapsed
      ? walk.rows.filter((row) => !this.turnedRows.has(row.id))
      : [walk.rows[this.liveRowIndex()]!];

    let anyStalling = false;
    for (const row of live) {
      const stand = this.rowStands(world, own, row);
      // §4.2's two stalls, and only those two. A row with nobody on it is not
      // stalled — it is waiting, which is the mission's ordinary condition:
      // "the walk always arrives at a row before the hull that has to be on it
      // does". Reading an empty row as a stall would restart the circuit for
      // the crime of being short of hulls, which is the arithmetic rather than
      // a failure.
      if (stand === 'loud' || stand === 'taken') anyStalling = true;

      const held = this.rowHeld.get(row.id) ?? 0;
      const accrued = accrueRowHold(held, stand === 'turning', ECHO_TICK_INTERVAL);
      this.rowHeld.set(row.id, accrued);
      if (accrued >= walk.holdTicks) {
        this.turnedRows.add(row.id);
        this.rowHeld.set(row.id, 0);
        this.walkStalled = 0;
        this.walkAltered = false;
      }
    }

    // The walk stops returning altered once the bell has been rung. A circuit
    // that restarted after an emergency convocation would be the mission taking
    // back the one thing it gave, and §4 puts the bell in the last five minutes
    // precisely so that what follows it is the end of the tide.
    if (!this.walkCollapsed) {
      this.walkStalled = accrueStall(this.walkStalled, anyStalling, ECHO_TICK_INTERVAL);
      if (this.walkStalled >= walk.stallTicks) this.returnAltered(world, walk.bell.ticks);
    }
    this.walkStands = this.tellWalk(world, own, walk);
  }

  /**
   * How a row stands: who is in it, and what is in its way. The player's own noise before anybody
   * else's hull, because it is theirs to put right, and because it says nothing of the other.
   */
  private rowStands(world: SimWorld, own: EchoSnapshot, row: MissionWalkRow): WalkStand {
    const here = own.units.filter((unit) => insideRow(row, unit.x, unit.y));
    if (here.some(({ sig }) => sig > this.definition.walk!.ceilingSig)) return 'loud';
    if (this.foreignPresence(world, (x, y) => insideRow(row, x, y))) return 'taken';
    return here.length > 0 ? 'turning' : 'waiting';
  }

  /**
   * The walk as its row reads it — docs/mission-convocation.md §12 (#2596): how the live row
   * stands now, which may be one the last has just handed on to, and the tick that ends it. That is
   * the tick it turns on, or the one the walk starts over on. An end and not a time left, for
   * `endsAtTick`'s reason: it moves only when something has happened.
   */
  private tellWalk(
    world: SimWorld,
    own: EchoSnapshot,
    walk: MissionWalk
  ): { stand: WalkStand; endsAtTick?: number } {
    const turnsAt = (row: MissionWalkRow): number =>
      world.tick + walk.holdTicks - (this.rowHeld.get(row.id) ?? 0);
    const left = walk.rows.filter((row) => !this.turnedRows.has(row.id));
    if (this.walkCollapsed) {
      const at = (stand: WalkStand) =>
        left.filter((row) => this.rowStands(world, own, row) === stand);
      const turning = at('turning');
      if (turning.length > 0) {
        return { stand: 'rung', endsAtTick: Math.min(...turning.map(turnsAt)) };
      }
      // Nothing turns, so the news is what stops a ring a hull of theirs waits in.
      if (at('loud').length > 0) return { stand: 'rungLoud' };
      const waits = at('taken').some((row) => own.units.some(({ x, y }) => insideRow(row, x, y)));
      return { stand: waits ? 'rungTaken' : 'rung' };
    }
    const row = left[0];
    if (row === undefined) return { stand: 'waiting' };
    const stand = this.rowStands(world, own, row);
    if (stand === 'turning') return { stand, endsAtTick: turnsAt(row) };
    if (stand === 'waiting') return { stand: this.walkAltered ? 'again' : stand };
    return { stand, endsAtTick: world.tick + walk.stallTicks - this.walkStalled };
  }

  /**
   * *Still turning* — §4.2: "every row already turned rings once, the circuit
   * restarts at the first row, and everything walked so far is walked again.
   * Nothing is lost but the tide, and the tide is the only thing there is."
   *
   * The bells are the whole of the telegraph and they are the whole of the
   * teaching: five rows in, that is five bells across the terrace, and the
   * player learns what the sound means the first time it costs them six
   * minutes. Which is why this rings *before* it clears the set — the rings
   * are for what was walked, not for what is about to be.
   */
  private returnAltered(world: SimWorld, ticks: number): void {
    this.ring(world, BellCall.Altered, (row) => this.turnedRows.has(row.id), ticks);
    // Only a walk that had got somewhere has started over.
    if (this.turnedRows.size > 0) this.walkAltered = true;
    this.turnedRows.clear();
    this.rowHeld.clear();
    this.walkStalled = 0;
  }

  /**
   * Ring the bells of every row this picks, for `ticks` from now.
   *
   * Loud on the tick it is rung rather than on the next mission pass, which is
   * the difference between a bell and a status light: the restart's five bells
   * *are* the telegraph (§4.2), and a telegraph that arrived a fifth of a
   * second after the thing it announces would be announcing the past. The
   * player's own half is `takeBells`. A walk that comes back with no row turned
   * rings nothing, and says nothing.
   */
  private ring(
    world: SimWorld,
    call: BellCall,
    pick: (row: { id: string }) => boolean,
    ticks: number
  ): void {
    const { walk } = this.definition;
    if (walk === undefined) return;
    const rows = walk.rows.filter(pick);
    if (rows.length > 0) {
      const depth = walk.bell.depthM;
      this.rung = { call, rows: rows.map(({ x, y }) => ({ x, y, depth })) };
    }
    for (const row of rows) {
      this.bellUntil.set(row.id, world.tick + ticks);
      const eid = this.eidOf(world, bellTag(row.id));
      if (eid !== 0) StaticEmitter.active[eid] = 1;
    }
  }

  /**
   * Stop every ring that has run out — the `liftCutSig` habit, applied to a
   * sound: a ring can never outlive its cause, and a recycled entity id cannot
   * inherit a stranger's loudness. Run at the top of the walk's pass so a bell
   * rung on the last one gets its full length.
   */
  private expireBells(world: SimWorld): void {
    for (const row of this.definition.walk?.rows ?? []) {
      const until = this.bellUntil.get(row.id);
      if (until === undefined || world.tick <= until) continue;
      this.bellUntil.delete(row.id);
      const eid = this.eidOf(world, bellTag(row.id));
      if (eid !== 0) StaticEmitter.active[eid] = 0;
    }
  }

  /** The row the walk is on: the first that has not turned. */
  private liveRowIndex(): number {
    const rows = this.definition.walk?.rows ?? [];
    const index = rows.findIndex((row) => !this.turnedRows.has(row.id));
    // Past the end of a closed circuit, the last row is the honest answer for
    // a marker: the question is where it finished, not back at the gardens.
    return index === -1 ? Math.max(0, rows.length - 1) : index;
  }

  /**
   * Ground taken by standing on it — docs/mission-convocation.md §8's one
   * failure state, and §13's prediction that it is "the stall condition of the
   * walk row with the sign flipped".
   *
   * It is literally that: `foreignPresence` answers both, so the mission has
   * one way of asking one question. The sign flip is in what the answer means —
   * on a row, somebody else standing there stops the plateau's question; in the
   * Holdfast, it takes the plateau.
   *
   * **Continuous**, per §8's "sixty *continuous* seconds": a hull that left the
   * Holdfast and came back is a hull that left, and the plateau got its minute
   * back. Accrued from world state at `ECHO_TICK_INTERVAL` granularity, so a
   * replay accrues the identical ledger.
   */
  private applyHolds(world: SimWorld): void {
    this.holding.clear();
    for (const hold of this.definition.holds ?? []) {
      if (this.completedHolds.has(hold.id)) continue;
      const region = this.definition.regions.find((candidate) => candidate.id === hold.region);
      // A hold naming a region that does not exist is an authoring error the
      // mission test catches by name; at runtime the ground simply stays the
      // player's, which is the safe direction for a rule that ends a mission.
      if (region === undefined) continue;
      const present = this.foreignPresence(world, (x, y) => inRegion(region, x, y));
      const accrued = present ? (this.holdProgress.get(hold.id) ?? 0) + ECHO_TICK_INTERVAL : 0;
      this.holdProgress.set(hold.id, accrued);
      if (present && accrued < hold.ticks) {
        const endsAtTick = world.tick + hold.ticks - accrued;
        this.holding.set(hold.objectiveId, { reading: hold.reading, endsAtTick });
      }
      if (accrued < hold.ticks) continue;
      this.completedHolds.add(hold.id);
      // Failed by the same path a beat fails one, and under the same rule: a
      // hold never overturns an objective the player has already met.
      if (this.statuses.get(hold.objectiveId) !== ObjectiveStatus.Met) {
        this.statuses.set(hold.objectiveId, ObjectiveStatus.Failed);
      }
      // Deferred like the `resolve` beat's, for the beat's reason: the close
      // reads the count it has after this tick's objectives are derived, not
      // the one it had before them.
      if (hold.closes === true) this.resolveRequested = true;
    }
  }

  /**
   * Whether any hull of a party that is **not** the player's satisfies this
   * shape — the walk's stall and the Holdfast's hold, answered once.
   *
   * The only place in this runtime that asks where somebody else is, and it is
   * confined to a boolean by construction: the caller hands in a predicate over
   * a position and gets back yes or no, so there is no path from here to a
   * count, a bearing or an identity. What reaches the player is that somebody
   * is on the row, or on the Holdfast, in words the mission wrote before the
   * match; `predicates.ts` is not given this, and `view.ts` cannot ask for it.
   *
   * Reads the ECS only for entities this runtime spawned itself, which is the
   * charter stated at the top of this file.
   */
  private foreignPresence(world: SimWorld, inside: (x: number, y: number) => boolean): boolean {
    for (const party of this.definition.parties) {
      if (party.slot === this.definition.playerSlot) continue;
      for (const unit of party.units) {
        const eid = this.eidOf(world, unit.tag);
        if (eid === 0 || !inWater(world, eid)) continue;
        if (inside(Position.x[eid]!, Position.y[eid]!)) return true;
      }
    }
    return false;
  }

  /**
   * The commander's one act, rung — docs/characters.md's *Commander ability*,
   * and the row docs/mission-convocation.md §13 says this is the first document
   * to need at all.
   *
   * Called from `Match.commanderAbility`, which records it like every other
   * order and then calls this; the refusals below are the server's, so a client
   * that shows the button after it is spent buys nothing. Returns whether the
   * act happened, for the command path's own bookkeeping.
   *
   * **Once per match**, and the stamp is the whole of the enforcement: a second
   * call finds `abilityFiredAtTick` set and does nothing.
   */
  fireAbility(slot: number): boolean {
    const ability = this.definition.commanderAbility;
    if (ability === undefined) return false;
    if (slot !== this.definition.playerSlot) return false;
    if (this.abilityFiredAtTick >= 0) return false;
    // Before the first mission tick there is no world to stamp against. A
    // client cannot reach this — the room opens after the match does — but the
    // stamp is the ledger and a ledger keyed on a guess is worse than a refusal.
    if (this.lastWorld === null) return false;
    if (this.resolution !== null) return false;
    this.abilityFiredAtTick = this.lastWorld.tick;
    if (ability.collapsesWalk === true) {
      this.walkCollapsed = true;
      // "Every row's bell rung at once" (§4) — every row, not every row still
      // unwalked. The act is the plateau announcing itself, and a plateau does
      // not announce half of itself.
      this.ring(this.lastWorld, BellCall.Every, () => true, ability.durationTicks);
    }
    for (const line of ability.lines ?? []) {
      const voice = line.voice ?? voiceOf(this.definition.playerFaction);
      this.lines.push({
        tick: this.lastWorld.tick,
        speaker: line.speaker,
        text: line.text,
        voice,
        speakerId: line.speakerId ?? speakerOf(line.speaker, voice),
      });
    }
    return true;
  }

  /**
   * The act, running — the fifteen seconds §4 prices at 0.8 → 1.0 → 1.25.
   *
   * Two world maps rather than a component, in `applyLifts`' arrangement and
   * for its reasons: cleared and rebuilt whole every mission pass, so the
   * bonus can never outlive the act and a recycled entity id cannot inherit a
   * stranger's speed. Read by `movementSystem` at 60 Hz against a runtime that
   * writes at 5, which is the same stale-but-correct interval every SIG floor
   * in this file is already read across.
   *
   * The radius is measured from the authored point rather than from a hull,
   * because §4 measures it from the Holdfast and the Holdfast is a place. Own
   * hulls only: the act is the plateau's, and a convocation that hurried the
   * concern's Cruisers would be a different mission.
   */
  private applyAbility(world: SimWorld): void {
    world.commanderHaste.clear();
    world.commanderSilentImmune.clear();
    const ability = this.definition.commanderAbility;
    if (ability === undefined) return;
    const running =
      this.abilityFiredAtTick >= 0 && world.tick < this.abilityFiredAtTick + ability.durationTicks;

    // The act's own voice, at the authored point, for exactly as long as it
    // runs. The invoice §4 states: "The plateau does not merely become audible.
    // It becomes *identified*, and it identifies itself."
    const actEid = this.eidOf(world, ACT_TAG);
    if (actEid !== 0) StaticEmitter.active[actEid] = running ? 1 : 0;
    if (!running) return;

    for (const party of this.definition.parties) {
      if (party.slot !== this.definition.playerSlot) continue;
      for (const unit of party.units) {
        const eid = this.eidOf(world, unit.tag);
        if (eid === 0 || !inWater(world, eid)) continue;
        const dx = Position.x[eid]! - ability.x;
        const dy = Position.y[eid]! - ability.y;
        if (Math.hypot(dx, dy) > ability.radiusM) continue;
        if (ability.speedMultiplier !== 1) world.commanderHaste.set(eid, ability.speedMultiplier);
        if (ability.silentRunningImmunity === true) world.commanderSilentImmune.add(eid);
      }
    }
  }

  /**
   * The water a mission has made habitable, republished whole each pass —
   * `MissionRegion.pressureBonus` and the `ground` beat that switches one on
   * (docs/mission-deep-furrow.md §4).
   *
   * `applyAbility`'s arrangement with the key changed: rectangles rather than
   * entity ids, so `aurasSystem` tests containment itself at 60 Hz and a hull
   * that leaves a furrow stops being rated for it on the tick it leaves rather
   * than at the next mission pass. Crush is charged per tick and the whole
   * point of the grant is that it decides whether water is lethal, so a
   * 200 ms tail on the wrong side of that line is not a rounding error.
   *
   * Rebuilt from scratch every pass, in `liftCutSig`'s idiom, so a grant
   * cannot outlive the beat that wrote it and a recycled entity id cannot
   * inherit one. The beat's figure wins over the authored one for the same
   * reason the beat exists: a mission that sows a furrow at 09:00 is saying
   * the water was not habitable at 08:59.
   */
  private applyGrants(world: SimWorld): void {
    world.regionPressureBonus.length = 0;
    for (const region of this.definition.regions) {
      const granted = this.grantedRegions.get(region.id);
      const bonus = granted ?? region.pressureBonus;
      if (bonus === undefined || bonus <= 0) continue;
      world.regionPressureBonus.push({
        x: region.x,
        y: region.y,
        widthM: region.widthM,
        heightM: region.heightM,
        bonus,
      });
    }
  }

  /**
   * The act as the panel reads it — `CommanderAbilityView`.
   *
   * Everything here is the player's own state: whether their own commander has
   * spent their own once-per-match act, and how long their own hulls are still
   * carrying it. Seconds are rounded up so a running act never reads zero while
   * it is still running, which is `debtS`' arrangement in the panel.
   */
  private abilityView(): CommanderAbilityView | undefined {
    const ability = this.definition.commanderAbility;
    if (ability === undefined) return undefined;
    const tick = this.lastWorld?.tick ?? 0;
    const spent = this.abilityFiredAtTick >= 0;
    const remainingTicks = spent
      ? Math.max(0, this.abilityFiredAtTick + ability.durationTicks - tick)
      : 0;
    const view: CommanderAbilityView = {
      id: ability.id,
      label: ability.label,
      description: ability.description,
      available: !spent,
      spent,
      remainingS: Math.ceil(remainingTicks / SIM.TICK_HZ),
    };
    // docs/ui-ux.md §7 — a disabled action greys out with a reason attached.
    // In register, and the register is the mission's: a Commune button that
    // read "on cooldown" would be a sentence nobody on the plateau speaks.
    if (spent) view.reason = 'rung — there is one of these, and it has been rung';
    return view;
  }

  /**
   * The sweep — docs/mission-tend.md §6 and §8: a scripted listener whose
   * hearing is a fact the mission counts, quietly, without interrupting
   * anything.
   *
   * Resolved here rather than by the Echo Layer because the Echo pass builds
   * snapshots for seated slots only, and the sweep is authored: its hearing
   * uses the same propagation model — perceived loudness through the terrain's
   * path integral against the listener's threshold — applied at the Echo
   * cadence, inside the authored windows, over the player's own hulls and the
   * residue layer. Nothing here reaches the wire: *filed* latches, the pair's
   * course bends once per window toward what it heard (the only feedback the
   * fiction permits), and the reading arrives with the tide.
   *
   * On the mission tick's budget, and bounded by authorship: tags × hulls
   * path integrals, only inside a window, with the cheap best-water rejection
   * ahead of every walk — the same shape as the fauna listen.
   */
  private applySweep(world: SimWorld, sink: MissionCommandSink): void {
    const sweep = this.definition.sweep;
    if (sweep === undefined) return;
    const windowIndex = sweep.windows.findIndex(
      (pass) => world.tick >= pass.fromTick && world.tick <= pass.untilTick
    );
    if (windowIndex === -1) return;
    // Filed is monotone and each window bends at most once, so a pass that
    // has already heard and turned has nothing left to compute.
    if (this.filed && this.bentWindows.has(windowIndex)) return;
    const crossing = sweep.crossing;
    const berth =
      crossing && this.definition.regions.find((region) => region.id === crossing.region);

    for (const tag of sweep.tags) {
      const listener = this.eidOf(world, tag);
      if (listener === 0 || !inWater(world, listener)) continue;
      const hyd = Acoustic.hyd[listener]!;
      if (hyd <= 0) continue;
      const lx = Position.x[listener]!;
      const ly = Position.y[listener]!;
      const ld = Position.depth[listener]!;

      for (const party of this.definition.parties) {
        if (party.slot !== this.definition.playerSlot) continue;
        for (const unit of party.units) {
          const hull = this.eidOf(world, unit.tag);
          if (hull === 0 || !inWater(world, hull)) continue;
          // A hydrophone can hear a docked watch. That is not evidence of a
          // crossing. Only the audit's filing rule changes, never detection.
          if (
            crossing &&
            (unit.role !== crossing.role ||
              Position.depth[hull]! >= crossing.aboveM ||
              (berth &&
                standsIn(
                  berth,
                  { id: hull, x: Position.x[hull]!, y: Position.y[hull]! },
                  this.cameTo
                )))
          )
            continue;
          // The bow, on the same argument as the Drift's hearing
          // (docs/systems-echo.md §8): the sweep is a listener resolving a
          // player hull, which is the one question this term answers.
          const sig = Acoustic.sig[hull]! * directionalFactorFor(world, hull, lx, ly);
          if (sig <= 0) continue;
          const distance = Math.hypot(Position.x[hull]! - lx, Position.y[hull]! - ly);
          const tf = thermoclineFactor(Position.depth[hull]!, ld);
          // The cheap rejection bounds from the grid's live peak, the same
          // ceiling the Echo pass sizes its broadphase from (#372).
          if (detectionRatio(sig, world.terrain.peakPf * tf, distance, hyd) < 1) continue;
          const pf = world.terrain.pathPropagation(Position.x[hull]!, Position.y[hull]!, lx, ly);
          if (detectionRatio(sig, pf * tf, distance, hyd) < 1) continue;
          this.file(world, sink, windowIndex, Position.x[hull]!, Position.y[hull]!);
          return;
        }
      }

      // The shift expects deliveries. Residue alone cannot place a barge on the road.
      if (crossing) continue;
      // "…and enough to read yesterday's hum off the seabed if the stillness
      // starts late" (§6): fresh residue is heard exactly as the Echo Layer
      // hears it, through the layer's own audibility test.
      for (const mark of world.marks.all) {
        if (!world.marks.audible(world.terrain, mark, lx, ly, ld, hyd)) continue;
        this.file(world, sink, windowIndex, mark.x, mark.y);
        return;
      }
    }
  }

  /** Latch the day filed, and bend this window's course toward what was heard. */
  private file(
    world: SimWorld,
    sink: MissionCommandSink,
    windowIndex: number,
    x: number,
    y: number
  ): void {
    this.filed = true;
    if (this.bentWindows.has(windowIndex)) return;
    this.bentWindows.add(windowIndex);
    // The bend: the pair's course turns `MISSION.SWEEP_BEND_DEG` toward the
    // sound and keeps its range. Their next authored move beat restores the
    // chart, which is what "bends a few degrees" costs a transit whose
    // schedule is not the player's business (docs/mission-tend.md §6).
    //
    // It used to order them *to* the sound, which is a different mechanic
    // wearing the same word — and on `the-rest` it flew the watch off its
    // chart into the player's guns and left docs/mission-nineteen.md with no
    // observer to meet its count. A sweep reports; it does not intercept.
    const bend = (MISSION.SWEEP_BEND_DEG * Math.PI) / 180;
    for (const tag of this.definition.sweep?.tags ?? []) {
      const eid = this.eidOf(world, tag);
      if (eid === 0 || !inWater(world, eid)) continue;
      const px = Position.x[eid]!;
      const py = Position.y[eid]!;
      // The leg it is flying, or the bow it is holding if it is not flying one.
      const running = MoveOrder.active[eid] === 1;
      const legX = running ? MoveOrder.x[eid]! - px : Math.cos(Heading.rad[eid] ?? 0);
      const legY = running ? MoveOrder.y[eid]! - py : Math.sin(Heading.rad[eid] ?? 0);
      const range = Math.hypot(legX, legY);
      if (range < 1) continue;
      const course = Math.atan2(legY, legX);
      // Signed shortest turn from the course to the sound, clamped to the bend.
      let delta = Math.atan2(y - py, x - px) - course;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      const turn = course + Math.max(-bend, Math.min(bend, delta));
      sink.applyMove(
        Owner.slot[eid]!,
        eid,
        px + Math.cos(turn) * range,
        py + Math.sin(turn) * range,
        false
      );
    }
  }

  /**
   * docs/mission-asset-recovery.md §6: "When Lift Three rigs the chamber, the
   * taps stop." The coupling is the spec's own, so it is a field on the
   * emitter rather than a beat — the rig moment is earned, not scheduled, and
   * a tick-keyed beat could not know when it comes.
   *
   * Re-asserted every pass rather than fired once, the `holdCommitments`
   * habit: it is one flag write per silenced emitter, and idempotence is what
   * makes it replay-proof for free.
   */
  private applyEmitters(world: SimWorld): void {
    for (const party of this.definition.parties) {
      for (const emitter of party.emitters ?? []) {
        const eid = this.eidOf(world, emitter.tag);
        if (eid === 0) continue;
        StaticEmitter.active[eid] = this.sounding(world, emitter) ? 1 : 0;
      }
    }
  }

  /** Whether that objective reads Met as of the last pass — for a sound and a line keyed on one. */
  private isMetForNow(objectiveId: string): boolean {
    return this.statuses.get(objectiveId) === ObjectiveStatus.Met;
  }

  /**
   * Whether an authored emitter is sounding at all this tick — its window is
   * open and nothing diegetic has silenced it. The *pattern* inside that is
   * acoustics' (`StaticEmitter`); this is the switch.
   */
  private sounding(world: SimWorld, emitter: MissionEmitter): boolean {
    if (emitter.silencedByLift !== undefined && this.loadedLifts.has(emitter.silencedByLift)) {
      return false;
    }
    if (
      emitter.silencedByObjective !== undefined &&
      this.isMetForNow(emitter.silencedByObjective)
    ) {
      return false;
    }
    if (emitter.fromTick !== undefined && world.tick < emitter.fromTick) return false;
    if (emitter.untilTick !== undefined && world.tick > emitter.untilTick) return false;
    return true;
  }

  /**
   * The attended count — docs/mission-attendance.md §6: "Resolve one at Tier 2
   * or better from any watch hull and the arrival is attended."
   *
   * `heardTier` is the Echo Layer's own answer for the player's own slot,
   * pre-bound by `Match` — the tier this observer holds, which is a fact about
   * their hearing rather than about the water. That is why this can be counted
   * at all: everything the tally reads, the player was already sent.
   *
   * Only while the arrival is sounding, and only once. Tier 3 and Tier 4 are
   * reachable and buy nothing, which is §4's point rather than an omission
   * here: the emitter carries a position and a depth and no kind, so there is
   * nothing for classification to name.
   */
  private applyAttendance(world: SimWorld, heardTier: HeardTier): void {
    for (const party of this.definition.parties) {
      for (const emitter of party.emitters ?? []) {
        if (emitter.reading === undefined) continue;
        if (this.attendedTags.has(emitter.tag)) continue;
        if (!this.sounding(world, emitter)) continue;
        const eid = this.eidOf(world, emitter.tag);
        if (eid === 0) continue;
        if (heardTier(eid) >= ResolutionTier.Bearing) this.attendedTags.add(emitter.tag);
      }
    }
  }

  /** The sounds still to be heard: not entered, and not gone by. */
  private soundsLeft(world: SimWorld): number {
    return this.definition.parties
      .flatMap(({ emitters }) => emitters ?? [])
      .filter(
        ({ tag, reading, untilTick = Infinity }) =>
          reading !== undefined && !this.attendedTags.has(tag) && world.tick <= untilTick
      ).length;
  }

  /**
   * The tolerance's tally — docs/mission-aptitude.md §5: "thirty seconds,
   * cumulative, at Classification or better, across the whole party".
   *
   * Read off the player's own `ExposureReport`, which is the *only* reason this
   * can be counted at all: docs/systems-echo.md §9 puts `exposure` on the
   * snapshot precisely because it is resolved information about the player's
   * own hulls, so everything the tally reads, the player was already sent.
   * `applyAttendance` above has the same shape with the argument pointed the
   * other way.
   *
   * **Accrued in sim ticks, on the Echo cadence, and the arithmetic between
   * those two is deliberate.** `exposure` is recomputed at `SIM.ECHO_HZ`, so
   * the tier read here is the tier that stands until the next reading —
   * `ECHO_TICK_INTERVAL` sim ticks away, because that is the interval
   * `match.ts` calls this on. A stale-but-correct tier held across twelve ticks
   * is twelve ticks of exposure: the tolerance is thirty seconds of wall clock,
   * not a count of the times somebody happened to look. Adding one per call
   * would measure §5's thirty seconds as two and a half minutes, and adding one
   * per 60 Hz tick is not available here because this is not called on them.
   * Both halves derive from the same `SIM` constants the cadence does, so
   * `ECHO_HZ` can move without the threshold drifting.
   */
  private applyTolerance(world: SimWorld, own: EchoSnapshot): void {
    const hulls = world.hullsHeldAt.get(this.definition.playerSlot) ?? ResolutionTier.Silent;
    for (const [tally, tier] of [
      [this.exposedByTier, own.exposure.tier],
      [this.hullsByTier, hulls],
    ] as const) {
      // Silent is not a tier anybody is holding, and bucketing it would make
      // `exposedAtLeast(Silent)` read "the whole mission" rather than "every tick
      // somebody could hear you" — a number no predicate should be able to ask
      // for by accident.
      if (tier <= ResolutionTier.Silent) continue;
      tally[tier] = (tally[tier] ?? 0) + ECHO_TICK_INTERVAL;
    }
  }

  /**
   * The readings the objectives themselves earned — types.ts, `reading`: an
   * objective may author a met and an unmet line, and the close appends the
   * one its frozen status picked, in authored order. `transcript`'s shape,
   * with the argument moved from what was heard to what was done.
   */
  private objectiveReadings(): string[] {
    const lines: string[] = [];
    const coming = this.definition.parties.some((party) =>
      (party.emitters ?? []).some((e) => e.reading !== undefined && this.hasNotBegun(e))
    );
    for (const objective of this.definition.objectives) {
      if (objective.reading === undefined) continue;
      const isMet = this.statuses.get(objective.id) === ObjectiveStatus.Met;
      // A count of sounds that still had one coming is not short of it (#2618).
      if (!isMet && objective.predicate.kind === 'attend' && coming) continue;
      const { met, unmet, metFired } = objective.reading;
      const kept = this.fired ? (metFired ?? met) : met;
      lines.push(isMet ? kept : unmet);
    }
    return lines;
  }

  /** A sound the day was read before (docs/mission-the-dome.md §8, #2618). */
  private hasNotBegun({ fromTick = 0 }: MissionEmitter): boolean {
    return (this.lastWorld?.tick ?? 0) < fromTick;
  }

  /**
   * The transcript, assembled — docs/mission-attendance.md §13's last ask.
   *
   * One authored line per attendable emitter, in the order the mission
   * authors them, each of them the emitter's own `entered` or `gap`. Nothing
   * is templated and nothing is counted into a sentence: the close reads back
   * which arrivals were entered because the mission wrote both readings for
   * each of them, and the run picks. One that had not begun was neither heard nor missed.
   */
  private transcript(): string[] {
    const lines: string[] = [];
    for (const party of this.definition.parties) {
      for (const emitter of party.emitters ?? []) {
        if (emitter.reading === undefined || this.hasNotBegun(emitter)) continue;
        lines.push(
          this.attendedTags.has(emitter.tag) ? emitter.reading.entered : emitter.reading.gap
        );
      }
    }
    return lines;
  }

  /**
   * Who is at the gate, in hulls and in people (docs/mission-thin-water.md §8).
   *
   * Taken off the snapshot and the roles the `extract` rows are derived from on this same
   * pass, so the sentence and the result cannot count different hulls: a struck one is out
   * of its role, and a lost one is out of the snapshot.
   *
   * This pass's count and never an older one. An `extract` row latches, so a run can close
   * on *some of the column* with the gate empty again, and then no number is said: the
   * tender that was there may since have been struck, or lost with everybody aboard.
   */
  private applyHeadcount(world: SimWorld, own: OwnForce): void {
    const { headcount } = this.definition;
    if (headcount === undefined) return;
    const region = this.definition.regions.find((candidate) => candidate.id === headcount.region);
    if (region === undefined) return;
    const ids = this.idsFor(headcount.role);
    const there = new Set<number>();
    for (const unit of own.units) {
      if (ids.has(unit.id) && standsIn(region, unit, own.sentTo)) there.add(unit.id);
    }
    let people = 0;
    for (const party of this.definition.parties) {
      for (const { tag, souls } of party.units) {
        if (souls !== undefined && there.has(this.eidOf(world, tag))) people += souls;
      }
    }
    this.heads = { hulls: there.size, people };
  }

  /** The outcome's own reading, with the number said after it where the mission asks for one. */
  private closeReading(outcome: MissionOutcome): string {
    const { headcount, sweep, epilogueOnceMet: once } = this.definition;
    const closed =
      once !== undefined && this.statuses.get(once.objectiveId) === ObjectiveStatus.Met;
    // A day the sweep heard is not read out as one it did not (types.ts, `filedEpilogue`).
    // Nor one somebody fired on as a day when nobody did (`firedEpilogue`), nor a row that is met
    // as one still open (`epilogueOnceMet`).
    const epilogue = {
      ...this.definition.epilogue,
      ...(this.filed ? sweep?.filedEpilogue : {}),
      ...(this.fired ? this.definition.firedEpilogue : {}),
      ...(closed ? once.epilogue : {}),
    };
    const { hulls, people } = this.heads;
    if (headcount === undefined || hulls === 0) return epilogue[outcome];
    const exactly =
      outcome === MissionOutcome.Complete
        ? headcount.exactly?.find((count) => count.hulls === hulls)
        : undefined;
    return `${exactly?.reading ?? epilogue[outcome]} ${headcountLine(headcount, hulls, people)}`;
  }

  /**
   * The silence ledger — docs/mission-sorrowgate.md §4.
   *
   * Over the ceiling and the flight owes the court a silence; under it, the
   * debt is repaid at the rate it was run up. While anything is owed, the
   * court's array is withdrawn — done by pointing the array's `grantSlot` at
   * the court, because `aurasSystem` grants an aura only to hulls of the slot
   * it is granted to, so the +25 HYD stops on the very next tick and comes back
   * when the ledger clears. The debt caps, so one catastrophic breach cannot
   * black out the rest of the mission: dread, not confusion.
   *
   * **`grantSlot` and not `Owner.slot`, and this is the whole reason that field
   * exists.** Ownership is read by three unrelated things — the aura grant, the
   * Echo Layer's friend/foe test, and the filter that sorts a hull into your own
   * force or into your contact list. Withdrawing the array by moving ownership
   * moved all three: measured, the moment the flight went over the ceiling the
   * player's own Cantor dropped out of `own.structures` and appeared in the same
   * payload as a Tier-4 foreign structure at chamber centre with hp and faction,
   * while their SIG readout jumped 35 → 72 → 18 for a reason they had not
   * caused. The mission's two teaching instruments, both lying, at the exact
   * moment it is teaching. A grant is not a change of hands.
   *
   * It can never fail the mission. That is the point of it being a debt.
   */
  private applySilenceLedger(world: SimWorld, own: EchoSnapshot): void {
    // No array, no ledger (types.ts, `arrayTag`): a mission with no silence
    // order keeps no debt, and the guard sits above the accrual so `debtS`
    // stays zero rather than silently accounting for a rule not in force.
    if (this.definition.arrayTag === undefined) return;
    const ceiling = this.definition.silenceCeilingSig;
    const peak = this.flightPeakSig(own);
    this.boundPeak = peak;
    this.debtS =
      peak > ceiling
        ? Math.min(this.definition.debtCapS, this.debtS + TICK_DT_S)
        : Math.max(0, this.debtS - TICK_DT_S);
    if (this.debtS > 0) this.owed = true;

    const arrayEid = this.eidOf(world, this.definition.arrayTag);
    if (arrayEid === 0 || !hasComponent(world, Structure, arrayEid)) return;
    Structure.grantSlot[arrayEid] =
      this.debtS > 0 ? this.definition.courtSlot : this.definition.playerSlot;
  }

  /**
   * Re-derive every objective from the player's own snapshot.
   *
   * Monotone by construction, with one deliberate exception: an objective a
   * beat marked failed stays failed, and one that has been met stays met,
   * because reaching the Concourse or running out a clock is a thing that
   * happened and un-happening it would rewrite the player's history.
   *
   * A *standing* predicate (`isStanding`) is exempt, because it does not
   * describe something that happened — it describes something that is true
   * now. The silence order latched Met on the first tick, when a flight idling
   * at SIG 6 is trivially under a ceiling of 20, and then stayed Met through
   * every breach: the panel read "met" beside the court's own words "The
   * flight owes the court a silence", while the array was being withdrawn over
   * that very breach.
   *
   * Everything else is recomputed from world state every tick, which is why
   * nothing here has to be replayed — there is no remembered progress to get
   * out of step.
   */
  private deriveObjectives(world: SimWorld, own: OwnForce): void {
    for (const objective of this.definition.objectives) {
      const status = this.statuses.get(objective.id) ?? objective.initial;
      const standing = isReadAfresh(objective);
      if (status === ObjectiveStatus.Failed) continue;
      if (status === ObjectiveStatus.Met && !standing) continue;
      // The clock an `endure` counts from is the mission's start whether or
      // not the objective is showing yet — Tend's turning is revealed at
      // 15:00 and met at 15:50 "whatever the day did" — so the start is
      // stamped before the reveal is consulted.
      if (!this.startedAt.has(objective.id)) this.startedAt.set(objective.id, world.tick);
      // An objective the player has not been given yet is an absence rather
      // than a status (types.ts, `revealAtTick`), and an absence is not
      // scored: the court has said nothing about Tender Two before Tender Two
      // is loaded, and a hull standing at the foot of the ascent at 05:00
      // has not filed a finding the ground does not ask for until 19:00
      // (docs/mission-intake.md §9). Deriving it early would latch a Met the
      // player could never have read, on a rule they had never been shown.
      if (objective.revealAtTick !== undefined && world.tick < objective.revealAtTick) continue;
      if (objective.revealedBy !== undefined && !this.isMetForNow(objective.revealedBy)) continue;
      // Nor is one that waits for another (types.ts, `after`), or for its hour (`countsFromTick`):
      // there is no count to read yet. It can be lost meanwhile, and is, as soon as nobody is left
      // for it.
      const { after, countsFromTick = 0 } = objective;
      if ((after !== undefined && !this.isMetForNow(after)) || world.tick < countsFromTick) {
        if (this.cannotBeMet(world, own, objective)) {
          this.statuses.set(objective.id, ObjectiveStatus.Failed);
        }
        continue;
      }
      // A named load cannot transfer to another hull. A delivery already
      // receipted above stays met even if the barge is lost on a later trip.
      const predicate = objective.predicate;
      if (
        predicate.kind === 'extract' &&
        typeof predicate.loaded === 'string' &&
        predicate.callsign !== undefined &&
        !own.units.some((u) => u.callsign === predicate.callsign)
      ) {
        this.statuses.set(objective.id, ObjectiveStatus.Failed);
        continue;
      }
      const met = this.meets(objective.predicate, own, this.startedAt.get(objective.id) ?? 0);
      if (met) this.statuses.set(objective.id, ObjectiveStatus.Met);
      else if (this.cannotBeMet(world, own, objective))
        this.statuses.set(objective.id, ObjectiveStatus.Failed);
      else if (standing) this.statuses.set(objective.id, ObjectiveStatus.Pending);
    }

    // A terminal objective ends the mission the moment it is met: the court
    // does not keep sitting once everybody is out. Unless the document says
    // the shift runs its length (types.ts, `runsItsLength`), in which case
    // only the `resolve` beat closes it, or its count waits (`lastCall`), or nothing is left that
    // could change it (`overCall`).
    if (this.definition.runsItsLength === true) {
      this.applyOverCall(world, own);
      return;
    }
    const met = this.terminalMet();
    if (this.definition.lastCall !== undefined) this.applyLastCall(world, own, met);
    else if (met) this.applyMetCall(world, own);
    else {
      if (this.calling !== null && this.calling.words === this.definition.metCall) {
        this.calling = null;
      }
      this.applyOverCall(world, own);
    }
  }

  /**
   * Every row is met: read now, or once the mission's own pause has run (types.ts, `metCall`).
   * Nothing is said as it begins, since what met the last row has just been.
   */
  private applyMetCall(world: SimWorld, own: OwnForce): void {
    const call = this.definition.metCall;
    if (this.isFinishing(own)) {
      if (this.calling?.words === call) this.calling = null;
    } else if (call === undefined) this.readEarly(world, own);
    else if (this.calling?.words !== call) {
      const readsAtTick = world.tick + call.graceTicks;
      const close = this.definition.beats.find(({ kind }) => kind === 'resolve');
      if (close !== undefined && readsAtTick > close.atTick) return;
      this.calling = { words: call, readsAtTick };
    } else if (world.tick >= this.calling.readsAtTick) this.readEarly(world, own);
  }

  /** Whether work the player has begun is still to be waited for (types.ts, `finishes`). */
  private isFinishing(own: OwnForce): boolean {
    const { finishes } = this.definition;
    return (
      finishes !== undefined &&
      this.meets(finishes.begun, own, 0) &&
      !this.meets(finishes.done, own, 0)
    );
  }

  /** Whether every row the result counts is met, in a mission that has one. */
  private terminalMet(): boolean {
    const terminal = this.definition.objectives.filter((o) => o.terminal === true);
    return (
      terminal.length > 0 && terminal.every((o) => this.statuses.get(o.id) === ObjectiveStatus.Met)
    );
  }

  /**
   * The count, read as soon as nobody else can come (types.ts, `MissionLastCall`; #2591).
   *
   * Nobody can while every hull still out is held for want of ears and no escort is on its way
   * anywhere. With the count short that alone is a fleet standing still, so there it takes more:
   * no escort afloat, or nobody left outside to fetch.
   */
  private applyLastCall(world: SimWorld, own: OwnForce, met: boolean): void {
    const call = this.definition.lastCall!;
    const region = this.definition.regions.find(({ id }) => id === call.region);
    if (region === undefined) return;
    // A strike settles who is in the count, and the `resolve` beat reads it. A minute already
    // given runs out first, and there is nobody left to go back for.
    if (this.struckTags.size > 0) {
      if (this.calling === null) return;
      this.calling.words = call.settled;
      if (world.tick >= this.calling.readsAtTick) this.readEarly(world, own);
      return;
    }
    const ids = this.idsFor(call.role);
    const out = own.units.filter((unit) => ids.has(unit.id) && !standsIn(region, unit, own.sentTo));
    if (met && out.length === 0) {
      this.readEarly(world, own);
      return;
    }
    const escorts = [...this.idsFor('escort')];
    const sailing = escorts.some((eid) => MoveOrder.active[eid] === 1 && !this.cameTo.has(eid));
    const deaf = new Set(
      this.held
        .filter(({ reason }) => reason === MovementHoldReason.Unescorted)
        .map(({ unitId }) => unitId)
    );
    const still = !sailing && out.every(({ id }) => deaf.has(id));
    if (met ? !still : escorts.length > 0 && out.length > 0) {
      this.calling = null;
      return;
    }
    // With nobody afloat to go back, asking for it would be asking for nothing.
    this.giveMinute(world, own, call, met && escorts.length > 0 ? call.fetch : call.settled);
  }

  /**
   * The minute before an early reading: said once as it begins, and read as it ends. None is given
   * where the day's own end comes first: its clock would stop past the end of the day.
   */
  private giveMinute(
    world: SimWorld,
    own: OwnForce,
    { graceTicks, speaker }: { graceTicks: number; speaker: string },
    words: MissionLastCallWords
  ): void {
    if (this.calling?.words !== words) {
      const ends = world.tick + graceTicks;
      const closes = this.definition.beats.find(({ kind }) => kind === 'resolve')?.atTick ?? ends;
      if (this.calling === null && ends > closes) return;
      // Other words in a minute that is running begin it again, and the day's own end still comes.
      this.calling = { words, readsAtTick: Math.min(ends, closes) };
      // Once each: an escort that sets out and turns back does not have it said again.
      if (!this.called.has(words.line)) this.speak(world, speaker, words.line);
      this.called.add(words.line);
    } else if (world.tick >= this.calling.readsAtTick) this.readEarly(world, own);
  }

  /**
   * Whether a row has lost a hull it cannot do without (types.ts, `requiresAlive`), has one too
   * worn to do it (`wornOut`), has too few sounds left to make its count (`gapped`), or none of the
   * tones it is short of left to hold (`playedOut`).
   */
  private cannotBeMet(world: SimWorld, own: OwnForce, objective: MissionObjective): boolean {
    const { predicate, requiresAlive, wornOut, gapped, playedOut } = objective;
    if (playedOut !== undefined && predicate.kind === 'sound') {
      const left = this.tonesLeft(world, predicate.of);
      if (left === 0 && this.isShortOfTones(world, objective)) return true;
    }
    if (gapped !== undefined && predicate.kind === 'attend') {
      // With nobody left to hear them, what is still to sound counts for nothing
      // (docs/mission-shallow.md §8, #2626).
      const heard = own.units.length > 0 || own.structures.some(({ deaf }) => deaf !== true);
      const left = heard ? this.soundsLeft(world) : 0;
      if (this.attendedTags.size + left < predicate.count) return true;
    }
    if (wornOut !== undefined) {
      const { callsign, underHp } = wornOut;
      if (this.meets({ kind: 'worn', callsign, underHp }, own, 0)) return true;
    }
    return (
      requiresAlive !== undefined &&
      (requiresAlive.minimums.some(({ role, count }) => this.idsFor(role).size < count) ||
        (requiresAlive.tags ?? []).some((tag) => this.eidOf(world, tag) === 0))
    );
  }

  /**
   * The tones still to be held by a hull that is afloat, of the ones a row counts or of all: what is
   * left that any order can add (types.ts, `onceShort`, `tonesLeft`; #2668).
   */
  private tonesLeft(world: SimWorld, of?: readonly string[]): number {
    return (this.definition.soundings ?? []).filter(
      ({ id, tag }) =>
        (of === undefined || of.includes(id)) &&
        !this.soundedIds.has(id) &&
        this.eidOf(world, tag) !== 0
    ).length;
  }

  /** The rows whose count of tones is out of reach of the hulls afloat. */
  private shortCounts(): ReadonlySet<string> {
    const world = this.lastWorld;
    if (world === null) return new Set();
    return new Set(
      this.definition.objectives.filter((o) => this.isShortOfTones(world, o)).map(({ id }) => id)
    );
  }

  private isShortOfTones(world: SimWorld, { predicate }: MissionObjective): boolean {
    if (predicate.kind !== 'sound') return false;
    const { count, of, including } = predicate;
    const counted = [...this.soundedIds].filter((id) => of === undefined || of.includes(id));
    const named =
      including === undefined ||
      this.soundedIds.has(including) ||
      this.tonesLeft(world, [including]) > 0;
    return !named || counted.length + this.tonesLeft(world, of) < count;
  }

  /** A `survive` row with too few left: no hull comes back, and the row says so with its count. */
  private isShortForGood(own: OwnForce, { predicate }: MissionObjective): boolean {
    return predicate.kind === 'survive' && !this.meets(predicate, own, 0);
  }

  /**
   * A day nothing can change any more, read a minute later and not at its end (types.ts,
   * `overCall`; #2600). One with every row met is the whole day it came for, and runs its length.
   */
  private applyOverCall(world: SimWorld, own: OwnForce): void {
    const call = this.definition.overCall;
    if (call === undefined) return;
    const open = this.definition.objectives.filter(
      (o) => o.terminal === true && this.statuses.get(o.id) !== ObjectiveStatus.Met
    );
    const waits = call.notWhile;
    const tones = waits === 'tonesLeft';
    const out = tones ? undefined : waits;
    const home = this.definition.regions.find((region) => region.id === out?.outside);
    // One not shown yet is asked too, since it will be as lost when it is. A met row that is asked
    // again on every pass is not met for good, but for a count of hulls afloat that are all in.
    const standing = this.definition.objectives.some(
      (o) =>
        o.terminal === true &&
        !open.includes(o) &&
        (isStanding(o.predicate) || o.standing === true) &&
        !(o.predicate.kind === 'survive' && (tones || o.predicate.role === out?.role))
    );
    const coming = tones
      ? this.tonesLeft(world) > 0
      : out !== undefined &&
        home !== undefined &&
        own.units.some((u) => this.idsFor(out.role).has(u.id) && !standsIn(home, u, own.sentTo));
    const { unlessMet } = call;
    const words = unlessMet !== undefined && !this.isMetForNow(unlessMet.id) ? unlessMet : call;
    if (
      open.length > 0 &&
      !standing &&
      !coming &&
      !this.isFinishing(own) &&
      ((call.enough !== undefined && this.isMetForNow(call.enough)) ||
        open.every(
          (o) =>
            this.statuses.get(o.id) === ObjectiveStatus.Failed ||
            this.cannotBeMet(world, own, o) ||
            this.isShortForGood(own, o) ||
            // Where the day is its tones. Aptitude's has two ends of its own (docs/mission-aptitude.md
            // §8), and a hull lost early is neither.
            (tones && this.isShortOfTones(world, o))
        ))
    ) {
      this.giveMinute(world, own, call, words);
    } else if (
      this.calling !== null &&
      isOverCall(this.definition, this.calling.words) &&
      world.tick >= this.calling.readsAtTick
    ) {
      // One has gone out again, and is waited for: a whole minute once it is back. Not before its
      // clock ends, or the row comes and goes with a hull on the region's own edge (#2604).
      this.calling = null;
    }
  }

  /**
   * Close the mission on whatever the player earned.
   *
   * Counted rather than scored. A partial is a result and is read out as one
   * (docs/mission-sorrowgate.md §8) — it is not a soft failure and the player
   * is not asked to replay it.
   */
  private resolve(own: OwnForce): void {
    if (this.resolution !== null) return;
    this.closing = true;
    // What the last call was for. The panel's last view and the card then list the same rows.
    this.calling = null;
    const { sweep } = this.definition;
    if (sweep?.rowId !== undefined) {
      const heard = this.filed ? ObjectiveStatus.Pending : ObjectiveStatus.Met;
      this.statuses.set(sweep.rowId, heard);
    }
    // The panel's own rows, off the snapshot this pass's view is built from, so a
    // last-pass arrival is in them: the previous view can be one delivery behind.
    // The close wrote rows of its own until #2474, with no kind and no counter on
    // them, and the card reads a row with no kind as a task: Item Nine's
    // ungraded choice came out OPEN or MET.
    const objectives = objectiveViews(this.definition, this.state(), own);
    const counted = this.definition.objectives.filter((o) => o.terminal === true);
    const met = counted.filter((o) => this.statuses.get(o.id) === ObjectiveStatus.Met).length;
    // An unmet keystone reads the whole count as Lost, whatever else came
    // home (types.ts, `keystone`): docs/mission-asset-recovery.md §8's Results
    // hang on one asset, and a run that recovered the machinery while the
    // chamber stayed behind is "The number stays" — an epilogue that read it
    // as a write-down would state a recovery that did not happen.
    const keystoneLost = counted.some(
      (o) => o.keystone === true && this.statuses.get(o.id) !== ObjectiveStatus.Met
    );
    const outcome = keystoneLost
      ? MissionOutcome.Lost
      : met === counted.length && counted.length > 0
        ? MissionOutcome.Complete
        : met > 0
          ? MissionOutcome.Partial
          : MissionOutcome.Lost;
    // §8: "a filed day with the share in is read with both sentences" — the
    // filed reading is appended to whatever the count earned, never a
    // replacement for it. The Commune closes nothing.
    const minute = this.filed ? sweep?.filedReading : sweep?.crossing?.clearReading;
    // The transcript, if the mission authored one, on its own lines under the
    // reading: nine entries are a document rather than a sentence, and the
    // close reads them back the way the stalls read a record
    // (docs/mission-attendance.md §12). Objective readings come first, in
    // authored order — the columns of the shift's report before the record of
    // what was heard (docs/mission-shift-change.md §8; types.ts, `reading`).
    // The silence order's own line is ahead of all of it: §5 has the debt read first (#2612).
    const { debtReading } = this.definition;
    const ledger =
      debtReading === undefined ? [] : [this.owed ? debtReading.owed : debtReading.clear];
    const lines = [...ledger, ...this.objectiveReadings(), ...this.transcript()];
    for (const row of objectives) {
      for (const watch of row.watches ?? []) {
        lines.push(
          `${watch.callsign}, ${inWords(watch.souls)}: ${watch.phase === 'berthed' ? 'berthed' : 'not berthed'}.`
        );
      }
    }
    const transcript = lines.length === 0 ? '' : `\n\n${lines.join('\n')}`;
    const scenes = new Set(this.heardScenes);
    if (this.filed && this.definition.sweep?.scene !== undefined) {
      scenes.add(this.definition.sweep.scene);
    }
    this.resolution = {
      outcome,
      epilogue: this.closeReading(outcome) + (minute ? ` ${minute}` : '') + transcript,
      objectives,
      // Every stamp accompanies a line actually given, on the channel or at
      // the close. Neither arrival nor the outcome is a witness condition.
      scenes: [...scenes],
      spent: this.spentCadre(),
    };
  }

  /**
   * Which of the player's named hulls are gone, read off the world as it
   * stands at the close.
   *
   * Off `lastWorld` because `resolve` has no world of its own — it is reached
   * from `tick` and from `deriveObjectives`, both of which run after `tick`
   * has stored the pass's world, so it is never null by the time anything
   * resolves; the guard is for the type and not for a case. `eidOf` is the
   * liveness test the rest of this file already trusts: `reap` removes a dead
   * hull before the Echo tick the mission runs on, so a hull that died this
   * step reads 0 here on the same pass. The definition consulted is the
   * *fielded* one (`roster.ts`), so a hull the record already kept is not in
   * the party and is not reported again — which is why the record's union
   * never has to guard against it.
   */
  private spentCadre(): string[] {
    const world = this.lastWorld;
    if (world === null) return [];
    const party = this.definition.parties.find((p) => p.slot === this.definition.playerSlot);
    const lost: string[] = [];
    for (const unit of party?.units ?? []) {
      if (unit.cadre === undefined) continue;
      if (this.eidOf(world, unit.tag) === 0) lost.push(unit.cadre);
    }
    return lost;
  }

  // --- The wire ------------------------------------------------------------

  /**
   * Rebuild the view, and hand it on only when it changed.
   *
   * A mission view moves perhaps twenty times in twenty minutes, so sending it
   * on every Echo tick would be six thousand messages to say nothing. The key
   * is the serialised view itself, which is the same trick `GameClient` uses to
   * keep a 5 Hz schema from re-rendering a lobby.
   */
  private rebuildView(own: OwnForce): void {
    const next = projectMissionView(this.definition, this.state(), own);
    // Keyed on everything *except* the tick it was resolved beside. The tick
    // is stamped on the payload so a client can place it against the rest of
    // the match, but it moves five times a second on its own — including it
    // here would defeat the whole mechanism and send six thousand messages to
    // say nothing changed. Debt is rounded for the same reason: it decays
    // continuously and the panel shows whole seconds.
    // Kept whether or not it changed, and never drained. `view` is the *edge*
    // — what to send because something moved — and a client that was not
    // connected for that edge has no way to ask for it again. A player who
    // reloads mid-mission has exactly that problem, and would otherwise sit in
    // front of an orders panel that stays empty until the next objective
    // happens to move, which can be minutes.
    this.latest = next;
    const key = JSON.stringify({ ...next, tick: 0, debtS: Math.round(next.debtS) });
    if (key === this.viewKey) return;
    this.viewKey = key;
    this.view = next;
  }

  /** The hulls some reading waits on that are gone by now (types.ts, `states`, `whileAfloat`, `onceGone`). */
  private sunkTags(): ReadonlySet<MissionTag> {
    const world = this.lastWorld;
    if (world === null) return new Set();
    const { objectives, rollStates = [] } = this.definition;
    const named = objectives
      .flatMap(({ states }) => states ?? [])
      .concat(rollStates)
      .flatMap(({ whileAfloat = [], onceGone = [] }) => [whileAfloat, onceGone].flat());
    return new Set(named.filter((tag) => this.eidOf(world, tag) === 0));
  }

  /** All loaded carriers, or the one carrying a named lift — see `LoadedIds`. */
  private loadedFor(lift?: string | readonly string[]): ReadonlySet<number> {
    return carriersOf(this.loadedIds, this.loadedByLift, lift);
  }

  private state(): MissionState {
    const state: MissionState = {
      statuses: this.statuses,
      startedAt: this.startedAt,
      roleIds: this.roleIds,
      loadedIds: this.loadedIds,
      loadedByLift: this.loadedByLift,
      liftProgress: this.liftProgress,
      loadStands: this.loadStands,
      attended: this.attendedTags.size,
      firedGroups: this.firedGroups,
      granted: this.grantedRegions,
      exposedByTier: this.exposedByTier,
      hullsByTier: this.hullsByTier,
      sounded: this.soundedIds,
      tonePlaces: this.tonePlaces,
      soundsAtTick: this.soundsAtTick,
      paired: this.pairedIds,
      held: this.held,
      ears: this.ears,
      struck: this.struckIds,
      sunk: this.sunkTags(),
      short: this.shortCounts(),
      ...(this.calling === null ? {} : { calling: this.calling }),
      // Lifted by the close, whichever way it came. The room sends the view of the
      // deciding tick after the result, and re-sends it to a client that comes back
      // to an ended room, and neither may start the ground up again under a result
      // that has already said what became of it.
      ...(this.complaint === null || this.resolution !== null ? {} : { complaint: this.complaint }),
      debtS: this.debtS,
    };
    const { walk } = this.definition;
    if (walk !== undefined) {
      const first = this.liveRowIndex();
      state.walk = {
        turned: this.turnedRows.size,
        live: this.walkCollapsed
          ? walk.rows.flatMap(({ id }, i) => (this.turnedRows.has(id) ? [] : [i]))
          : [first],
        // The count is read as it stands, and a walk that is not closed is still turning.
        ...(this.closing ? { stand: 'again' } : this.walkStands),
      };
      if (state.walk.live.length === 0) state.walk.live = [first];
    }
    if (this.closing) state.read = true;
    else state.holding = this.holding;
    const ability = this.abilityView();
    if (ability !== undefined) state.ability = ability;
    return state;
  }

  // --- Entity bookkeeping --------------------------------------------------

  private register(world: SimWorld, tag: MissionTag, eid: number): void {
    const local = localIdOf(world, eid);
    if (local !== undefined) this.tagged.set(tag, local);
  }

  private tagsFor(role: MissionRole): Set<MissionTag> {
    let tags = this.roleTags.get(role);
    if (tags === undefined) {
      tags = new Set();
      this.roleTags.set(role, tags);
    }
    return tags;
  }

  private idsFor(role: MissionRole): Set<number> {
    let ids = this.roleIds.get(role);
    if (ids === undefined) {
      ids = new Set();
      this.roleIds.set(role, ids);
    }
    return ids;
  }

  /**
   * Rebuild each role's live entity ids from its tags.
   *
   * In the same id space an `EchoSnapshot` reports — raw entity ids — because
   * that is what these sets are compared against. A hull that has died simply
   * drops out, which is what makes `survive` count and `extract` stop counting
   * a tender that is no longer there.
   */
  private resolveRoleIds(world: SimWorld): void {
    for (const [role, tags] of this.roleTags) {
      const ids = this.idsFor(role);
      ids.clear();
      for (const tag of tags) {
        const eid = this.eidOf(world, tag);
        if (eid !== 0) ids.add(eid);
      }
    }
    this.struckIds.clear();
    for (const tag of this.struckTags) {
      const eid = this.eidOf(world, tag);
      if (eid !== 0) this.struckIds.add(eid);
    }
  }

  /**
   * The entity behind a tag, or 0 for one that is gone.
   *
   * The round trip is the liveness check and it needs no teardown hook of its
   * own: `registerEntity` overwrites the mapping when bitecs recycles an id, so
   * a stale handle fails the identity test and a dead one fails the component
   * test. 0 is what every command path already rejects.
   */
  private eidOf(world: SimWorld, tag: MissionTag): number {
    const local = this.tagged.get(tag);
    if (local === undefined) return 0;
    const eid = eidOfLocalId(world, local);
    if (eid === 0 || !hasComponent(world, Owner, eid)) return 0;
    return localIdOf(world, eid) === local ? eid : 0;
  }
}

/**
 * Whether a tagged entity is in the water — not aboard a transport. A hull in a
 * hold keeps its tag, its `Owner` and its health, so `eidOf` still finds it and
 * the mission still counts it alive; it has no `Position` (systems/carrying.ts),
 * and the zeroed array reads as a hull at (0, 0). Every position this runtime
 * reads off a tag asks here first (#1328).
 */
function inWater(world: SimWorld, eid: number): boolean {
  return hasComponent(world, Position, eid);
}
