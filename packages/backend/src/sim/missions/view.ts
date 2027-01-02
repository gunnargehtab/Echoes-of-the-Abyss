/**
 * The sole producer of the mission wire payload.
 *
 * Three data parameters and not one of them can carry another slot's state: the
 * authored mission, the runtime's own bookkeeping, and one resolved
 * `EchoSnapshot` — the player's. Nothing here reads a second snapshot because
 * there is not a second snapshot in scope, and every counter it emits comes
 * back out of `predicates.ts`, which is given the same three things.
 *
 * That is the guarantee, and it is a parameter list rather than a convention.
 * Widening it is how this stops being true, so it is the line to defend.
 */

import {
  ObjectiveForm,
  ObjectiveStatus,
  ObjectiveWeight,
  SIM,
  rollOf,
  spentGloss,
} from '@echoes/shared';
import type {
  AbilityLock,
  CommanderAbilityView,
  EchoSnapshot,
  GroundComplaint,
  LoadView,
  MissionMarker,
  MissionView,
  MovementHold,
  ObjectiveView,
} from '@echoes/shared';

import {
  boundBy,
  exposedAtLeast,
  inRegion,
  isStanding,
  progressOf,
  quietOf,
  standsIn,
  type OwnForce,
  type PairedIds,
} from './predicates.ts';
import { worksRuleOf } from './works.ts';
import type {
  AuthoredMarker,
  MissionCycle,
  MissionDefinition,
  MissionLift,
  MissionObjective,
  MissionPredicate,
  MissionRegion,
  MissionRole,
  MissionTag,
  MissionWalkRow,
  RowReading,
  WalkStand,
} from './types.ts';

/** A sounding still to be taken: the marker that rings it, and the own hull it waits for. */
export interface TonePlace {
  markerId: string;
  taker: NonNullable<MissionMarker['taker']>;
}

/**
 * Where a lift stands on this pass, on the player's own hull. A hull that is gone has none: its
 * load went with it.
 */
export interface LoadStands {
  unitId: number;
  phase: LoadView['phase'];
  by?: LoadView['by'];
}

/** What a row reads while somebody else stands on the ground it is about, and when that ends. */
export interface HoldStands {
  reading: RowReading;
  endsAtTick: number;
}

/** The hulls with any load aboard, with one, or with any of several (`LoadedIds`). */
export function carriersOf(
  loaded: ReadonlySet<number>,
  byLift: ReadonlyMap<string, number>,
  lift?: string | readonly string[]
): ReadonlySet<number> {
  if (lift === undefined) return loaded;
  const named = typeof lift === 'string' ? [lift] : lift;
  return new Set(named.flatMap((id) => byLift.get(id) ?? []));
}

/**
 * What the runtime remembers between Echo ticks.
 *
 * Deliberately thin: statuses, when each objective's clock started, which of
 * the player's own hulls hold which role, and the silence ledger. No entity
 * positions and no scripted-party state, so there is nothing in here that could
 * reach the wire even by accident.
 */
export interface MissionState {
  statuses: Map<string, ObjectiveStatus>;
  startedAt: Map<string, number>;
  roleIds: Map<MissionRole, Set<number>>;
  /** The player's own hulls carrying a completed lift — see `LoadedIds`. */
  loadedIds: Set<number>;
  /** The same, keyed by lift id, for predicates that name their load. */
  loadedByLift: Map<string, number>;
  /** Banked work and the last Echo pass that advanced it, by own lift. */
  liftProgress?: ReadonlyMap<string, { ticks: number; lastTick: number }>;
  /** Where each lift stands on this pass, by lift id. Every hull in it is the player's. */
  loadStands?: ReadonlyMap<string, LoadStands>;
  /** How many authored arrivals this observer resolved — see `attend`. */
  attended: number;
  /** When each choice group of conditional beats first fired: what a reading's `onceFired` asks. */
  firedGroups?: ReadonlyMap<string, number>;
  /** The ratings its `ground` beats have granted, by region: what *sown* asks of one. */
  granted?: ReadonlyMap<string, number>;
  /** The authored soundings this observer's hulls finished, by id — see `sound`. */
  sounded: ReadonlySet<string>;
  /** The ringed soundings still to be taken, by own hull (#2581). Every id in it is one. */
  tonePlaces?: readonly TonePlace[];
  /** When the first sounding to be finished of those held now will be, while one is held. */
  soundsAtTick?: number;
  /** The mission has been read: its rows are the card's now, and ask for nothing more. */
  read?: true;
  /**
   * The walk, when the mission authors one — see `MissionWalk`.
   *
   * `turned` is how far the plateau's own question has got, `live` says which authored rows it is
   * on, one until every bell has rung, and `stand` how it stands there, with the tick that ends
   * it. `stand` can say that somebody else's hull is in the ring. It cannot say whose, what or
   * where: there is no field here for it.
   */
  walk?: { turned: number; live: number[]; stand: WalkStand; endsAtTick?: number };
  /** The rows whose ground somebody else is standing on, by objective (`MissionHold.reading`). */
  holding?: ReadonlyMap<string, HoldStands>;
  /** The commander's one act, when the mission grants one — see `CommanderAbilityView`. */
  ability?: CommanderAbilityView;
  /**
   * Sim ticks this observer's own force stood at each resolution tier in
   * somebody else's ears, indexed by `ResolutionTier` — see `tolerance`.
   *
   * A tally over the player's own `ExposureReport` and nothing else, so it is
   * as safe to hold here as `attended` is: it says how loudly the party has
   * been heard and cannot say by whom.
   */
  exposedByTier: readonly number[];
  /** The same over the observer's hulls alone, for a `tolerance` that asks for those. */
  hullsByTier: readonly number[];
  /**
   * The player's own nodes holding a Standing Wave interval — see `PairedIds`.
   * Empty in every mission that raises none, which is every mission but one.
   */
  paired: PairedIds;
  /**
   * The player's own hulls the mission is holding still, and why — the
   * runtime's `MovementHold` list, straight through.
   *
   * Own-force state, so it clears the same bar `loadedIds` and `roleIds`
   * clear: every id in it is one of this observer's own hulls, and the reason
   * beside it is a rule the mission has already told them.
   */
  held: readonly MovementHold[];
  /**
   * The player's own tenders the escort rule listens for, from their load
   * (`EscortEars`). `held`'s terms: own hulls, under a rule the mission
   * authored.
   */
  ears?: readonly number[];
  /**
   * The player's own hulls a `strike` beat took out of the count — see
   * types.ts, `strike`. Own-force state for `held`'s reason: every id is one
   * of this observer's hulls, struck under a rule the mission authored.
   */
  struck?: ReadonlySet<number>;
  /** The hulls a reading waits on that are gone (types.ts, `states`, `whileAfloat`, `onceGone`). */
  sunk?: ReadonlySet<MissionTag>;
  /** The counts of tones the player's hulls afloat can no longer make (types.ts, `onceShort`). */
  short?: ReadonlySet<string>;
  /** The minute before an early count, while it runs (types.ts, `MissionLastCall`). */
  calling?: { words: RowReading; readsAtTick: number };
  /** What the failing ground last said — the `complaint` beat's own two fields. */
  complaint?: GroundComplaint;
  debtS: number;
}

const NO_IDS: ReadonlySet<number> = new Set<number>();

/** The objectives the player has been given by now (types.ts, `revealAtTick` and `revealedBy`). */
function revealed(
  definition: MissionDefinition,
  state: MissionState,
  own: EchoSnapshot
): MissionObjective[] {
  return definition.objectives.filter(
    ({ revealAtTick = 0, revealedBy }) =>
      own.tick >= revealAtTick &&
      (revealedBy === undefined || state.statuses.get(revealedBy) === ObjectiveStatus.Met)
  );
}

/**
 * The rows as the player reads them on this tick.
 *
 * One function for the orders panel and for the result card's copy of it, so a
 * row cannot change its kind, its counter or its sentence between the two
 * (docs/ui-ux.md §10.5, #2474).
 */
export function objectiveViews(
  definition: MissionDefinition,
  state: MissionState,
  own: OwnForce
): ObjectiveView[] {
  return revealed(definition, state, own).map((objective) =>
    objectiveView(definition, objective, state, own)
  );
}

/** The rows a roll is read as. No literal's: an objective cannot be authored under either. */
export const ROLL_ROW_ID = 'the-roll';
export const OPEN_ROLL_ROW_ID = 'the-roll-open';

/**
 * The open rows of a roll as one objective: read as any is, off readings that are the mission's and
 * no one row's (`rollStates`). In the place of the first of them that is open.
 */
export function openRow(
  { objectives, roll, rollStates }: MissionDefinition,
  first?: string
): MissionObjective | undefined {
  const row = objectives.find(({ id, inRoll }) => inRoll === true && (first ?? id) === id);
  if (row === undefined || roll?.open === undefined) return undefined;
  const open: MissionObjective = {
    ...row,
    ...roll.open,
    id: OPEN_ROLL_ROW_ID,
    statesWhileOpen: true,
  };
  // Each of them has a ring of its own, and one between them is the reading's to name.
  delete open.markerId;
  delete open.viaMarkerId;
  delete open.states;
  return rollStates === undefined ? open : { ...open, states: rollStates };
}

/**
 * The rows of a roll that hold, as one in the place of the first (`MissionHeader.roll`, #2668), and
 * in a roll of tasks those still to be done as another (#2674). The panel's alone: the card has room
 * for each, and reads each.
 */
function foldRoll(
  definition: MissionDefinition,
  rows: ObjectiveView[],
  state: MissionState,
  own: OwnForce
): ObjectiveView[] {
  const { roll } = definition;
  if (roll === undefined) return rows;
  const named = new Map(definition.objectives.map(({ id, inRoll }) => [id, inRoll]));
  const foldOf = (status: ObjectiveStatus) =>
    rollOf(
      rows,
      ({ id }) =>
        named.get(id) === true || (named.get(id) === 'met' && status === ObjectiveStatus.Met),
      (row) => row.status === status
    );
  const asOne = (kept: readonly ObjectiveView[], one: ObjectiveView): void => {
    rows = rows.flatMap((row) => (row === kept[0] ? [one] : kept.includes(row) ? [] : [row]));
  };
  const held = foldOf(ObjectiveStatus.Met);
  const open = roll.open === undefined ? null : foldOf(ObjectiveStatus.Pending);
  if (held !== null) {
    const { kept, whole } = held;
    const { text, gloss } = whole ? roll.all : roll.some;
    const progress = { done: kept.length, of: kept.length };
    asOne(kept, { ...kept[0]!, id: ROLL_ROW_ID, text, gloss, progress });
  }
  if (open !== null) {
    const { kept } = open;
    // Its counter says how many of them have a hull in place.
    const one = objectiveView(definition, openRow(definition, kept[0]!.id)!, state, own);
    const inPlace = kept.filter(({ progress }) => progress && progress.done >= progress.of);
    // And the chart keeps a ring for each, since the line speaks of several.
    const rings = kept.flatMap(({ markerId }) => markerId ?? []);
    asOne(kept, {
      ...one,
      progress: { done: inPlace.length, of: kept.length },
      alsoMarkerIds: rings.filter((id) => id !== one.markerId),
    });
  }
  return rows;
}

export function projectMissionView(
  definition: MissionDefinition,
  state: MissionState,
  own: OwnForce
): MissionView {
  const objectives = foldRoll(definition, objectiveViews(definition, state, own), state, own);
  // First, because it is the one thing there is a minute to do something about. A row of the
  // panel's alone: the card is what it was the last call for.
  if (state.calling !== undefined) {
    const { text, gloss } = state.calling.words;
    objectives.unshift({
      id: 'last-call',
      text,
      gloss,
      status: ObjectiveStatus.Pending,
      form: ObjectiveForm.Task,
      weight: ObjectiveWeight.Required,
      endsAtTick: state.calling.readsAtTick,
    });
  }
  const named = new Set<string>();
  for (const { markerId } of revealed(definition, state, own)) {
    if (markerId !== undefined) named.add(markerId);
  }
  // The way in force, and the place a reading has moved its row to, off the row: another
  // reading's is not shipped before it stands.
  for (const { markerId, viaMarkerId } of objectives) {
    if (markerId !== undefined) named.add(markerId);
    if (viaMarkerId !== undefined) named.add(viaMarkerId);
  }
  // The live row's marker, and only that one. An objective carries a single
  // `markerId` and the walk *moves*, so the circuit's seven rows cannot be
  // named the way every other marker is — but shipping all seven would put the
  // whole authored circuit on the wire at 01:00, which is the same leak
  // `revealAtTick` exists to prevent one objective at a time. The plateau
  // knows where its own question is; it does not know where it will be. Once
  // every bell has rung it is on every row left, and each ships (#2596).
  for (const { markerId } of liveRows(definition, state)) {
    if (markerId !== undefined) named.add(markerId);
  }
  // The soundings still to be taken, while the row that counts them is open. The row points
  // at one place and they are several, so each ships its own, with the hull it waits for.
  const counting = revealed(definition, state, own).some(
    ({ id, initial, predicate }) =>
      predicate.kind === 'sound' && (state.statuses.get(id) ?? initial) === ObjectiveStatus.Pending
  );
  const takers = new Map(
    (counting ? (state.tonePlaces ?? []) : []).map(({ markerId, taker }) => [markerId, taker])
  );
  for (const markerId of takers.keys()) named.add(markerId);
  const works = worksRuleOf(definition);
  const loads = loadViews(definition, state, own);
  // A row with one load is that load's clock, and a count beside it reads as no work done.
  for (const row of objectives) {
    const load = loads.find(({ objectiveId, alone }) => objectiveId === row.id && alone === true);
    if (load === undefined || load.phase === 'waiting') continue;
    delete row.progress;
    if (load.endsAtTick !== undefined) row.endsAtTick = load.endsAtTick;
  }
  return {
    missionId: definition.id,
    tick: own.tick,
    objectives,
    // Only the markers a *revealed* objective names, and this is the same
    // withholding as `revealAtTick` rather than a tidiness pass. In the
    // Prologue the court does not name where the tenders are going until it
    // opens the gate at 11:20 (docs/mission-sorrowgate.md §8) — shipping the
    // Upper Concourse with the first view would put the extraction point on the
    // wire eleven minutes early, and a payload the client holds is a payload
    // some later layer draws (since #1611 the chart does). The arch ships from
    // tick 0 under the same rule: the station row names it from the start.
    //
    // Derived from the objectives rather than given its own reveal time so the
    // two cannot drift apart; `missions.test.ts` asserts every authored marker
    // is named by an objective, so a marker cannot go quietly unshipped.
    //
    // Copied out rather than passed through: the definition's arrays are
    // readonly authored data and the wire types are not, and a payload that
    // aliased the literal would let one bad consumer edit the mission.
    markers: definition.markers
      .filter((marker) => named.has(marker.id))
      .map((marker): MissionMarker => {
        const shown: AuthoredMarker = { ...marker };
        // A tag of the literal's, which stays with it.
        delete shown.sound;
        const taker = takers.get(marker.id);
        return taker === undefined ? shown : { ...shown, taker: { ...taker } };
      }),
    locks: definition.locks.map((lock): AbilityLock => ({ ...lock })),
    // Copied for `markers`' reason: the runtime rebuilds this list in place
    // every pass, and a payload that aliased it would change under a client
    // that had not been sent anything.
    held: state.held.map((hold): MovementHold => ({ ...hold })),
    // Absent until a tender is loaded, `struck`'s arrangement: most missions
    // have no escort rule, and their views should not grow a field to say so.
    ...(state.ears === undefined || state.ears.length === 0
      ? {}
      : { ears: { radiusM: definition.escortRadiusM, unitIds: [...state.ears] } }),
    // Absent until something is struck, `ability`'s arrangement: every mission
    // but one never strikes, and its view should not grow a field to say so.
    // Sorted so the change key does not move with set order.
    ...(state.struck === undefined || state.struck.size === 0
      ? {}
      : { struck: [...state.struck].sort((a, b) => a - b) }),
    ...(loads.length === 0 ? {} : { loads }),
    // The rule the player's own clicks are held to, so the client can refuse one before the press
    // (docs/ui-ux.md §7). The rows say the same in words, and it names nobody else's anything.
    ...(works === undefined ? {} : { works }),
    sigBudget: definition.sigBudget,
    debtS: state.debtS,
    ...(state.debtS > 0 && definition.debtNote !== undefined
      ? { debtNote: definition.debtNote }
      : {}),
    ...(state.ability === undefined ? {} : { ability: state.ability }),
    ...(state.complaint === undefined ? {} : { complaint: { ...state.complaint } }),
  };
}

/** The rows that count a lift: the ones that name it, or else the ones any load of its role meets. */
function rowsCounting(definition: MissionDefinition, lift: MissionLift): MissionObjective[] {
  const unit = definition.parties
    .flatMap((party) => party.units)
    .find(({ tag }) => tag === lift.tag);
  const counts = (by: (loaded: string | true | readonly string[]) => boolean): MissionObjective[] =>
    definition.objectives.filter(
      ({ predicate }) =>
        predicate.kind === 'extract' &&
        predicate.role === unit?.role &&
        predicate.loaded !== undefined &&
        by(predicate.loaded)
    );
  const naming = counts(
    (loaded) =>
      loaded !== true && (typeof loaded === 'string' ? [loaded] : loaded).includes(lift.id)
  );
  return naming.length > 0 ? naming : counts((loaded) => loaded === true);
}

/** The name of a ring the row points at that lies wholly on a region, so *inside it* is true. */
function markerIn(
  definition: MissionDefinition,
  { markerId, viaMarkerId }: MissionObjective,
  regionId: string
): string | undefined {
  const region = regionById(definition, regionId);
  if (region === undefined) return undefined;
  return definition.markers.find(
    ({ id, x, y, radiusM }) =>
      (id === markerId || id === viaMarkerId) &&
      inRegion(region, x - radiusM, y - radiusM) &&
      inRegion(region, x + radiusM, y + radiusM)
  )?.name;
}

/**
 * The mission's loads on the player's own hulls, each with where it stands — docs/ui-ux.md §10.5
 * (#2587).
 *
 * A load still to begin is sent only while an open row the player has been given counts it: the
 * place it waits is the mission's to name, and until then this would be the first thing to say
 * so (`revealAtTick`). One that has begun is the hull's own business. A load whose rows are all
 * met has been delivered, and is not spoken of again.
 *
 * Not the loads a row reports itself (`ObjectiveView.lift`): Asset Recovery's and Tolerance's.
 * Nor one that no row counts, as a seed aboard from the first tick: where it goes, and that it has
 * gone, are the mission's to say, and *Loaded* would outlive the sowing.
 */
function loadViews(definition: MissionDefinition, state: MissionState, own: OwnForce): LoadView[] {
  return (definition.lifts ?? []).flatMap((lift) => {
    const stands = state.loadStands?.get(lift.id);
    const hull = own.units.find(({ id }) => id === stands?.unitId);
    if (stands === undefined || hull === undefined) return [];
    const rows = rowsCounting(definition, lift);
    if (rows.length === 0) return [];
    if (rows.some(({ predicate }) => predicate.kind === 'extract' && predicate.callsign)) return [];
    const open = rows.filter(
      ({ id, initial }) => (state.statuses.get(id) ?? initial) === ObjectiveStatus.Pending
    );
    if (open.length === 0) return [];
    const row = open.find((objective) => revealed(definition, state, own).includes(objective));
    if (row === undefined && stands.phase === 'waiting') return [];
    const view: LoadView = {
      unitId: hull.id,
      kind: hull.kind,
      doing: lift.doing ?? 'Loading',
      done: lift.done ?? 'Loaded',
      phase: stands.phase,
    };
    if (hull.callsign !== undefined) view.callsign = hull.callsign;
    if (row !== undefined) {
      view.objectiveId = row.id;
      const sharing = definition.lifts!.filter((other) =>
        rowsCounting(definition, other).includes(row)
      );
      if (sharing.length === 1) view.alone = true;
      const at = markerIn(definition, row, lift.region);
      const wanted = row.predicate.kind === 'extract' ? row.predicate.region : lift.region;
      const to = markerIn(definition, row, wanted);
      const region = regionById(definition, wanted);
      if (stands.phase === 'aboard' && region && standsIn(region, hull, own.sentTo))
        view.there = true;
      if (at !== undefined) view.at = at;
      if (to !== undefined && to !== at) view.to = to;
    }
    if (stands.by !== undefined) view.by = stands.by;
    if (stands.phase === 'aboard') return [view];
    const left = lift.cutTicks - (state.liftProgress?.get(lift.id)?.ticks ?? 0);
    // The pass that credits the last interval is not the one that finds the work done.
    if (stands.phase === 'working') {
      view.endsAtTick = own.tick + left + Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);
    } else view.leftS = Math.ceil(left / SIM.TICK_HZ);
    return [view];
  });
}

function objectiveView(
  definition: MissionDefinition,
  objective: MissionObjective,
  state: MissionState,
  own: OwnForce
): ObjectiveView {
  // One judgement, shared by the counter and by the readings that key on a
  // predicate: the same arguments, so a reading and a status cannot disagree
  // about the force they are both describing.
  const judge = (predicate: MissionPredicate) =>
    progressOf(
      predicate,
      own,
      (role) => state.roleIds.get(role) ?? NO_IDS,
      (id) => regionById(definition, id, state.granted),
      state.startedAt.get(objective.id) ?? 0,
      (lift) => carriersOf(state.loadedIds, state.loadedByLift, lift),
      state.attended,
      (tier, hulls) => exposedAtLeast(hulls ? state.hullsByTier : state.exposedByTier, tier),
      state.sounded,
      state.walk?.turned ?? 0,
      state.paired
    );
  const holds = (predicate: MissionPredicate): boolean => {
    const { done, of } = judge(predicate);
    return done >= of;
  };
  const reading = statesOf(definition, objective, state, own.tick).find(
    ({ when, also, unless }) =>
      holds(when) && (also === undefined || holds(also)) && !(unless && holds(unless))
  );
  const view: ObjectiveView = {
    id: objective.id,
    text: textFor(objective, state, reading),
    status: state.statuses.get(objective.id) ?? objective.initial,
  };
  Object.assign(view, objectiveCodes(objective));
  // The plain line beside the reading — docs/ui-ux.md §10.5, #720, #725.
  //
  // Chosen from the literal, never assembled: this is one of the mission's own
  // authored strings or it is absent. There is no interpolation here on
  // purpose — the moment a gloss could carry a runtime figure, a figure about
  // somebody else could reach the player's screen through it. That closes the
  // half of `ObjectiveView.gloss`'s anti-reveal rule the match can break; the
  // half an *author* can break is prose, and `missions.test.ts` is what holds
  // it.
  const gloss = glossFor(objective, state, definition.spent, reading);
  if (gloss !== undefined) view.gloss = gloss;
  if (view.status === ObjectiveStatus.Failed) {
    const { wornOut } = objective;
    const afloat = own.units.some(({ callsign }) => callsign === wornOut?.callsign);
    const why = wornOut !== undefined && afloat ? wornOut : objective.requiresAlive;
    if (why !== undefined) {
      view.text = why.text;
      view.gloss = why.gloss;
      return view;
    }
    // A count of sounds keeps its counter: what was heard is still what was heard (#2612). So does
    // one of tones, that a beat has closed (#2649).
    const said = objective.gapped ?? objective.playedOut ?? objective.failed;
    if (said !== undefined && reading?.lost !== true) {
      Object.assign(view, { text: said.text, gloss: lineFor(said, definition.spent) });
    }
  }
  // Another reading's place in its stead, and `null` is none (types.ts, `states`).
  const place = reading?.markerId === undefined ? objective.markerId : reading.markerId;
  if (place !== undefined && place !== null) view.markerId = place;
  // The place on the way, of the reading in force (types.ts, `states`), since its line names the
  // place the chart rings.
  const via = reading === undefined ? objective.viaMarkerId : reading.viaMarkerId;
  if (via !== undefined) view.viaMarkerId = via;
  // The walk sends the camera to wherever the question currently is, which is
  // the one marker in this format that is not a constant. An objective carries
  // a single `markerId` and a circuit moves, so the walk's objective takes the
  // live row's — the same substitution `textFor` performs on the reading, one
  // field over. A mission that authors both keeps its own for the rows it
  // named and gains the row's while the walk is running.
  if (objective.predicate.kind === 'walk') {
    const [first, ...rest] = liveRows(definition, state).flatMap(({ markerId }) => markerId ?? []);
    if (first !== undefined) view.markerId = first;
    if (rest.length > 0) view.alsoMarkerIds = rest;
  }
  // A hold says when it ends — docs/ui-ux.md §10.5, #1611. The end, not the
  // time left: `rebuildView` resends on a changed JSON, and a figure moving
  // every second would resend the whole view with it. `endure` measures from
  // `startedAt` (predicates.ts), so this is the tick its own predicate is met.
  if (objective.predicate.kind === 'endure' && view.status === ObjectiveStatus.Pending) {
    view.endsAtTick = (state.startedAt.get(objective.id) ?? 0) + objective.predicate.ticks;
  }
  // A sounding being held, which moves no count until it is done (#2600), and has no clock to show
  // where the mission closes first (#2622).
  const close = definition.beats.find(({ kind }) => kind === 'resolve')?.atTick ?? Infinity;
  if (reading?.until !== undefined && nextOf(reading.until, own.tick) <= close) {
    // What the reading waits for, on the same terms (#2649), and ahead of a tone: a line that says
    // *while this row's clock runs* ran on another hull's tone, and sent its own hull at the end of it.
    view.endsAtTick = nextOf(reading.until, own.tick);
  } else if (reading?.whileTone !== undefined && (state.soundsAtTick ?? Infinity) <= close) {
    // And the tone the day is lost by, on the row that says so (#2674).
    view.endsAtTick = state.soundsAtTick;
  } else if (
    objective.predicate.kind === 'sound' &&
    view.status === ObjectiveStatus.Pending &&
    state.soundsAtTick !== undefined &&
    state.soundsAtTick <= close
  ) {
    view.endsAtTick = state.soundsAtTick;
  }
  // What ends first is what the clock is for: the row turning or the walk starting over, and the
  // minute somebody has to be got off the player's own ground in (#2596).
  const now = standing(objective, state);
  if (now?.endsAtTick !== undefined) view.endsAtTick = now.endsAtTick;
  // A rule that binds part of the time says when that next changes, once the mission has said
  // that it will: to the pass it has called, and then to that pass's end (#2587).
  if (objective.predicate.kind === 'quiet' && objective.predicate.during !== undefined) {
    const pass = objective.predicate.during.find(({ untilTick }) => own.tick <= untilTick);
    const binds = pass !== undefined && own.tick >= pass.fromTick;
    if (!binds) view.standsDown = true;
    if (pass !== undefined && own.tick >= pass.calledAtTick) {
      view.endsAtTick = binds ? pass.untilTick : pass.fromTick;
    }
    // Who is keeping it, while there is anything to keep: the hull that is not is rarely the one
    // on the screen.
    if (pass !== undefined) {
      const { role, ceilingSig } = objective.predicate;
      const bound = boundBy(role, own, (named) => state.roleIds.get(named) ?? NO_IDS);
      view.progress = quietOf(own, bound, ceilingSig);
    }
  }
  if (counts(objective)) {
    const progress = judge(objective.predicate);
    const short = metForGood(objective, view.status) && progress.done < progress.of;
    if (short) progress.done = progress.of;
    // A hull waiting where a count will be read has read nothing (types.ts, `after`).
    if (view.status === ObjectiveStatus.Pending && waits(objective, state)) progress.done = 0;
    // A depleted seam can pay a fractional last load. A short shift must
    // never show a full quota, even one fraction below the last nodule.
    if (objective.predicate.kind === 'deliver' && objective.predicate.account === 'nodules')
      progress.done = Math.floor(progress.done);
    // A row with readings keyed on the player's force (`states`) says how things
    // stand now, so once met it can say neither number: Standing Wave's *One
    // voice* is wrong beside `2 of 2`, and MET is wrong beside `0 of 2`.
    if (!short || objective.states === undefined || objective.statesWhileOpen === true) {
      view.progress = objective.predicate.kind === 'tolerance' ? inSeconds(progress) : progress;
    }
  }
  const predicate = objective.predicate;
  const crossing = definition.sweep?.crossing;
  if (
    predicate.kind === 'extract' &&
    crossing &&
    predicate.role === crossing.role &&
    predicate.region === crossing.region
  ) {
    const party = definition.parties.find((candidate) => candidate.slot === definition.playerSlot);
    view.watches = [];
    for (const { callsign, role, souls, releaseTick } of party?.units ?? []) {
      if (role !== crossing.role || !callsign || souls === undefined || releaseTick === undefined)
        continue;
      const hull = own.units.find((unit) => unit.callsign === callsign);
      const phase = !hull
        ? 'lost'
        : state.held.some((hold) => hold.unitId === hull.id)
          ? 'held'
          : judge({ ...predicate, callsign, count: 1 }).done
            ? 'berthed'
            : 'ready';
      view.watches.push({ callsign, releaseTick, souls, phase });
    }
  }
  if (
    predicate.kind === 'extract' &&
    predicate.callsign !== undefined &&
    typeof predicate.loaded === 'string'
  ) {
    const { callsign, loaded } = predicate;
    const lift = definition.lifts?.find((candidate) => candidate.id === loaded);
    if (!lift) return view;
    const work = state.liftProgress?.get(loaded);
    if (view.status === ObjectiveStatus.Met) {
      view.lift = { callsign, phase: 'delivered' };
      // A receipt latches; the live count would fall back to zero outside the gate.
      view.progress = { done: 1, of: 1 };
    } else if (view.status === ObjectiveStatus.Failed) {
      view.lift = { callsign, phase: 'lost' };
    } else if (state.loadedByLift.has(loaded)) {
      view.lift = { callsign, phase: 'loaded' };
    } else if (!work) {
      view.lift = { callsign, phase: 'waiting' };
    } else if (work.lastTick === own.tick) {
      view.lift = { callsign, phase: 'cutting', sig: lift.cutSig };
      // applyLifts credits the interval starting now; rigging is checked next pass.
      view.endsAtTick =
        own.tick + lift.cutTicks - work.ticks + Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);
    } else {
      view.lift = {
        callsign,
        phase: 'paused',
        remainingS: Math.ceil((lift.cutTicks - work.ticks) / SIM.TICK_HZ),
      };
    }
  }
  return view;
}

/**
 * Whether a row is met for good: nothing after can unmeet it.
 *
 * Reaching the gate happened, whatever the tender does next, so a live recount
 * would put `0 of 1` beside MET. A rule and a row read at the close are judged
 * afresh every pass and count what is there now, and so is one whose count waits
 * (types.ts, `counted`).
 */
function metForGood(objective: MissionObjective, status: ObjectiveStatus): boolean {
  if (status !== ObjectiveStatus.Met || objective.counted === true) return false;
  const form = formOf(objective);
  return form !== ObjectiveForm.Rule && form !== ObjectiveForm.Close;
}

/**
 * A tick counter, as the chapter speaks it.
 *
 * docs/mission-aptitude.md §12 reads the tolerance out as "Eleven seconds of
 * thirty are entered", and §5 states it in seconds throughout; the union stores
 * ticks because that is what the simulation counts in. The conversion lives
 * here rather than in `progressOf` so that no rounding step sits between the
 * tally and the threshold `isMet` compares it against, and here rather than in
 * an authored `text` because docs/campaign.md §10's rule is that a mission
 * literal states sentences, not arithmetic.
 *
 * Floored on both halves, so the reading only ever claims a second the party
 * has actually spent and the target never grows a second the threshold does not
 * hold. Exact for any tolerance authored in whole seconds, which is every
 * duration this format produces — `T(m, s)` and `30 * SIM.TICK_HZ` both land on
 * a tick boundary.
 */
function inSeconds(progress: { done: number; of: number }): { done: number; of: number } {
  return {
    done: Math.floor(progress.done / SIM.TICK_HZ),
    of: Math.floor(progress.of / SIM.TICK_HZ),
  };
}

/**
 * The court's reading of a rule changes while the flight owes it a silence —
 * docs/mission-sorrowgate.md §12 authors both readings of the same objective.
 */
function textFor(
  objective: MissionObjective,
  state: MissionState,
  reading: StateReading | undefined
): string {
  if (objective.debtText !== undefined && state.debtS > 0 && reading?.inDebt !== true) {
    return objective.debtText;
  }
  // The plateau's other readings of the same rule, by how the walk stands —
  // docs/mission-convocation.md §12. `debtText`'s arrangement, and checked
  // after it for the same reason it is checked at all: a mission authors at
  // most one of the two, and no mission authors both.
  const now = standing(objective, state);
  if (now !== undefined) return now.reading.text;
  // The readings keyed on the player's own force (types.ts, `states`): the
  // first whose predicate holds, in authored order, judged as an objective is.
  return reading?.text ?? objective.text;
}

type StateReading = NonNullable<MissionObjective['states']>[number];

/** Whether a cycle's part is running, and when it next begins (`MissionCycle`). */
const inCycle = ({ fromTick, everyTicks, forTicks }: MissionCycle, tick: number): boolean =>
  tick >= fromTick && (tick - fromTick) % everyTicks < forTicks;
const nextOf = ({ fromTick, everyTicks }: MissionCycle, tick: number): number =>
  fromTick + Math.max(0, Math.ceil((tick - fromTick) / everyTicks)) * everyTicks;

/** Whether these are the words of the minute before a day nothing can change is read (`overCall`). */
export const isOverCall = ({ overCall }: MissionDefinition, words: RowReading): boolean =>
  overCall !== undefined && (words === overCall || words === overCall.unlessMet);

/**
 * The `states` of a row that may speak now: none before its tick or the beat it waits for, none about
 * a hull that is gone,
 * and none that say what to do next over a row that is settled, in the minute after which nothing
 * can change any more, or once the mission has been read.
 */
function statesOf(
  definition: MissionDefinition,
  objective: MissionObjective,
  state: MissionState,
  tick: number
): StateReading[] {
  const status = state.statuses.get(objective.id) ?? objective.initial;
  // A rule is never settled before the close: it is kept now, and can be broken yet (#2616). Nor is
  // a count that is taken at it (`standing`, #2618).
  const kept = isStanding(objective.predicate) || objective.standing === true;
  // Not where the words are for the row that was never met: no line can stand, and the row that asks
  // for a third has to say that it cannot either (docs/mission-standing-wave.md §8, #2657).
  const over = state.calling !== undefined && state.calling.words === definition.overCall;
  const settled = (status !== ObjectiveStatus.Pending && !kept) || over || state.read === true;
  if (objective.statesWhileOpen === true && settled) return [];
  return (objective.states ?? []).filter(
    ({ fromTick = 0, during, whileAfloat, onceGone, onceFired, onceShort, whileTone }) =>
      tick >= fromTick &&
      (whileTone === undefined ||
        (state.soundsAtTick ?? Infinity) - tick <= whileTone * SIM.TICK_HZ) &&
      (during === undefined || inCycle(during, tick)) &&
      (onceShort !== true || state.short?.has(objective.id) === true) &&
      (whileAfloat === undefined || [whileAfloat].flat().some((tag) => !state.sunk?.has(tag))) &&
      (onceGone === undefined || [onceGone].flat().every((tag) => state.sunk?.has(tag))) &&
      (onceFired === undefined ||
        (state.firedGroups?.get(onceFired.group) ?? -1) >= (onceFired.notBeforeTick ?? 0))
  );
}

/**
 * What kind of sentence a row is, read off the literal (#1883).
 *
 * A tolerance is a budget unless its document reads it as a record, and so is a
 * choice the mission does not grade (`record`, #2616). A rule is
 * one of `isStanding`'s predicates — a ceiling or a muster, true now and able
 * to stop being true, which the runtime returns to Pending rather than to
 * Failed. A row authored `standing` on any other predicate is read at the
 * close: its hulls may start in the region, so it claims nothing until then.
 * Everything else is a task, met once and kept.
 */
export function formOf(objective: MissionObjective): ObjectiveForm {
  if (objective.record === true) return ObjectiveForm.Record;
  if (objective.predicate.kind === 'tolerance') return ObjectiveForm.Budget;
  if (isStanding(objective.predicate)) return ObjectiveForm.Rule;
  if (objective.standing === true) return ObjectiveForm.Close;
  return ObjectiveForm.Task;
}

/**
 * What kind of sentence a row is and whether it decides the result
 * (docs/ui-ux.md §10.5, #1883). Codes, not words: the shell says them. Read
 * off the literal's own shape, so a row cannot be told it is a rule while the
 * runtime latches it as a task. Absent is a task, and required.
 *
 * One function for the panel and for the briefing's copy of the opening rows
 * (`MissionHeader.orders`), which `missions.test.ts` holds to this, so the two
 * surfaces cannot word one row two ways.
 */
export function objectiveCodes(objective: MissionObjective): {
  form?: ObjectiveForm;
  weight?: ObjectiveWeight;
} {
  const codes: { form?: ObjectiveForm; weight?: ObjectiveWeight } = {};
  const form = formOf(objective);
  if (form !== ObjectiveForm.Task) codes.form = form;
  if (objective.keystone === true) codes.weight = ObjectiveWeight.Critical;
  else if (objective.terminal !== true && objective.settles === undefined) {
    codes.weight = ObjectiveWeight.Optional;
  }
  return codes;
}

/**
 * The gloss that goes with whichever reading is live.
 *
 * Picked in `textFor`'s order and on its conditions — the debt, then how the
 * ground stands (`standing`), then the first `states` reading that holds — so a
 * sentence explaining the rule can never sit under a *different* sentence
 * stating it, which is what makes invariants row 24 true over every mission.
 * Each alternate reading authors its own gloss (`debtGloss`, and inside each of
 * `stands`, a hold's `reading` and `states`), and `missions.test.ts` refuses an
 * objective that authors one without the other (#1883).
 *
 * Whichever is live has one more choice under it: the gloss for the hulls the campaign had already
 * lost (`lineFor`).
 */
function glossFor(
  objective: MissionObjective,
  state: MissionState,
  spent: ReadonlySet<string> | undefined,
  reading: StateReading | undefined
): string | undefined {
  // The same order `textFor` picks its reading in, so the two halves of a row
  // always describe one state.
  if (objective.debtText !== undefined && state.debtS > 0 && reading?.inDebt !== true) {
    return objective.debtGloss;
  }
  const now = standing(objective, state);
  if (now !== undefined) return now.reading.gloss;
  return lineFor(reading ?? objective, spent);
}

/**
 * A sentence for who sailed: what stands in for it by the hulls the campaign had already lost
 * (`spentGlosses`, #2475), or itself. `spent` is fixed when the mission is fielded, so the choice
 * never moves during a match. A hull lost in an earlier run of Nineteen is not lost in this one, so
 * the reading that says it is gone has this under it as the row does (#2566, #2668).
 */
function lineFor(
  { gloss, spentGlosses }: Pick<MissionObjective, 'gloss' | 'spentGlosses'>,
  spent: ReadonlySet<string> | undefined
): string | undefined {
  return (spent && spentGloss(spentGlosses, spent)) ?? gloss;
}

/**
 * A counter is for things the player can count. `extract` and `survive` tally
 * hulls, which is a number worth showing beside a sentence; a ceiling and a
 * clock are rules that are simply in force or not, and rendering "1 of 1" or a
 * tick count beside either would be a progress bar over a fact. A clock still
 * says when it ends — `endsAtTick`, above — because "hold" with no end in sight
 * reads as a mission that has stalled (#1611).
 */
function counts(objective: MissionObjective): boolean {
  return (
    // But not a choice nobody is asked to make: *0 of 1* beside it is an ask (#2616).
    (objective.predicate.kind === 'extract' && objective.record !== true) ||
    objective.predicate.kind === 'survive' ||
    // The attended count is the one number the Directorate's whole rite is
    // about, and the instrument carries it from the first arrival — which is
    // how docs/mission-attendance.md §8's failure is audible for the whole
    // mission rather than announced at the close.
    objective.predicate.kind === 'attend' ||
    // "Four of six sounded" is the reading docs/mission-aptitude.md §8's
    // results table is counted out of, and a sounding is the most countable
    // thing the mission has: the player chose each formation, aimed at it and
    // waited out its twenty seconds. A counter over it states the objective
    // rather than decorating it.
    objective.predicate.kind === 'sound' ||
    // "Four of seven turned" is the whole of what the plateau knows about its
    // own question, and docs/mission-convocation.md §4's restart is only
    // legible as a *drop* in a number the player was already reading. A
    // counter that appeared at the close would make the mission's central
    // reversal invisible at the moment it happens.
    objective.predicate.kind === 'walk' ||
    // The tolerance is a budget the player spends rather than an objective they
    // complete, and §5 is explicit that nothing about it is hidden: "the
    // exposure readout carries the tier from the first tick". A counter that
    // appeared only once it mattered would be the warning arriving with the
    // consequence.
    objective.predicate.kind === 'tolerance' ||
    // The number is the objective — docs/mission-shift-change.md §8: a quota
    // is the most countable thing a shift has, and the counter beside it is
    // the same figure the player's own stockpile readout carries until the row
    // is met; then it keeps the count that met it (`metForGood`). Whatever the
    // account: a band of Biomass (docs/mission-intake.md §8) is counted
    // for the same reason a quota of Nodules is.
    objective.predicate.kind === 'deliver' ||
    // "One voice" and "two" is the whole of what the works know about the
    // interval, and docs/mission-standing-wave.md §4's odd node is taught by a
    // counter that reads one when the player expected the line: a node is the
    // most countable thing the Order builds, at 750 apiece.
    objective.predicate.kind === 'build'
  );
}

/** The rows the walk is standing on, the first of them first. None in a mission without one. */
function liveRows(definition: MissionDefinition, state: MissionState): MissionWalkRow[] {
  const rows = definition.walk?.rows ?? [];
  return (state.walk?.live ?? []).flatMap((index) => rows[index] ?? []);
}

/**
 * What an open row reads instead of itself because of who stands on its ground, and when that
 * ends: another party on ground the player may lose, or the walk anywhere but waiting
 * (docs/ui-ux.md §10.5, #2596). Undefined is the row's own reading.
 */
function standing(
  objective: MissionObjective,
  state: MissionState
): { reading: RowReading; endsAtTick?: number } | undefined {
  const status = state.statuses.get(objective.id) ?? objective.initial;
  if (status !== ObjectiveStatus.Pending) return undefined;
  const hold = state.holding?.get(objective.id);
  if (hold !== undefined) return hold;
  if (objective.stands === undefined || state.walk === undefined) return undefined;
  const { stand, endsAtTick } = state.walk;
  if (stand === 'waiting') return undefined;
  return { reading: objective.stands[stand], endsAtTick };
}

/** Whether a row still waits for the one it comes after (types.ts, `after`). */
function waits({ after }: MissionObjective, state: MissionState): boolean {
  return after !== undefined && state.statuses.get(after) !== ObjectiveStatus.Met;
}

/** A region as the mission has it now: a grant a beat has switched on is in it (`granted`). */
export function regionById(
  definition: MissionDefinition,
  id: string,
  granted?: ReadonlyMap<string, number>
): MissionRegion | undefined {
  const region = definition.regions.find((candidate) => candidate.id === id);
  const pressureBonus = granted?.get(id);
  return region === undefined || pressureBonus === undefined
    ? region
    : { ...region, pressureBonus };
}
