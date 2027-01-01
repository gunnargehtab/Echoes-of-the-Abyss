/**
 * The progression record — what this player has finished (docs/campaign.md §1,
 * §11; docs/ui-ux.md §14, "What the board reads, and what it must not decide").
 *
 * A third `localStorage` key beside `echoes.settings`, and deliberately not a
 * field inside it. Settings are *device preferences* — which volumes suit
 * these speakers, whether this player needs marks before sound — and this is
 * not one. It is the player's history, the only thing the port knows that is a
 * fact about them rather than about the machine. Two consequences decide the
 * split: a settings record that fails its version check loads as defaults, and
 * folding progression into it would make a mixer change that bumped that
 * version erase a campaign; and a "reset settings" control, whenever one
 * arrives, must not be the button that forgets thirteen missions. Separate
 * key, separate version, separate blast radius. The reconnection token stays
 * per-tab in `sessionStorage` for its own reason (see `GameClient.ts`) and is
 * a third kind again — a seat is neither a preference nor a memory.
 *
 * **This is the client's memory of resolved results, never a channel.** Every
 * field here is copied from a `missionOver` payload the server had already
 * sent and the result screen had already shown. Nothing is derived from world
 * state, and nothing the mission did not show the player can be learned by
 * reading it back — which is the server-authoritative rule (CLAUDE.md) applied
 * to persistence rather than to the wire.
 *
 * Storage throws in some privacy modes and lies in others, so every touch of
 * it is defensive, exactly as the settings store is: a missing, corrupt or
 * foreign-versioned record reads as "nothing played", never as an error.
 * Losing progression is a shrug; a shell that cannot boot because JSON.parse
 * threw is a bug. So is a record forgotten within the session that made it,
 * because the board's doors read it: a result storage refuses is held in memory
 * until the page goes.
 */

import {
  MISSION_HEADERS,
  MissionOutcome,
  missionHeaderById,
  validDriftCarry,
  type CampaignId,
  type MissionResultPayload,
} from '@echoes/shared';

/** The prologue's id. §1: the order is free *after* this one. */
export const PROLOGUE_MISSION_ID = 'prologue-sorrowgate';

const STORAGE_KEY = 'echoes.progression';

/**
 * What is remembered about one mission.
 *
 * An object rather than a bare `MissionOutcome` so the three systems queued
 * behind this record — "already seen" briefing variants, cross-mission Drift
 * Health, permanent roster attrition — can add mission-scoped fields without a
 * migration: an optional field missing from an older record reads as its
 * default, the same way `missions` itself reads as empty when absent.
 */
export interface MissionRecord {
  /**
   * The best reading this mission has ever returned, not the most recent.
   *
   * `MissionOutcome` is ordered best-first (Complete 0, Partial 1, Lost 2), so
   * "best" is the lower ordinal. The rule follows from the board: a played
   * mission stays playable (docs/ui-ux.md §14), so replaying one has to be
   * free. A player who completed *Attendance* and then went back to hear the
   * return again has not un-completed it, and a record that said otherwise
   * would charge them for curiosity.
   */
  outcome: MissionOutcome;
}

/**
 * The record as a whole.
 *
 * Deliberately a container of collections rather than a flat map, so the three
 * dependants arrive as *sibling keys* — a seen-scene set, per-map Drift
 * Health, a spent roster — beside `missions` rather than inside it. A key that
 * does not exist yet reads as empty, which is what "no migration story in the
 * first version" means in practice.
 */
export interface Progression {
  version: 1;
  /** Keyed by `MissionHeader.id`. Absent means never finished. */
  missions: Record<string, MissionRecord>;
  /**
   * The scenes this player has witnessed — the first of the three sibling keys
   * this record was shaped to receive (docs/campaign.md §1, §11).
   *
   * A set, spelled as a record of `true` because JSON has no set and an array
   * would make the union in `recordMissionResult` a dedup rather than a merge.
   * Keyed by scene and not by mission for `MissionBriefingVariant`'s reason:
   * two missions witness one scene, and *Tend* played to a quiet, unfiled day
   * witnessed nothing at all.
   *
   * Absent in a record written by a build that predates this key, which is
   * what "no migration story in the first version" was promised to mean:
   * `sanitise` fills it with an empty set and nothing else notices.
   */
  scenes: Record<string, true>;
  /**
   * Drift Health per map — the second of the three sibling keys, and
   * docs/campaign.md §2 rule 5: "the map persists".
   *
   * Keyed by **map id, not mission id**, because the rule is about ground. Two
   * missions share `marr-plateau` on purpose (docs/mission-convocation.md
   * §11), and a mission-keyed record would carry nothing between exactly the
   * pair the rule was written for.
   *
   * A grid the player has already been shown — it is in every snapshot the
   * scope draws (docs/bestiary.md §5, the tell is light rather than sound) —
   * so keeping it here holds to this store's own rule: the record remembers
   * what was resolved and shown, and never learns anything the mission
   * withheld.
   */
  drift: Record<string, number[]>;
  /**
   * Which mission left each map's `drift`, and the ground that mission had itself opened on; no
   * `health` is a first visit. A second attempt opens there and not on `drift` (docs/bestiary.md
   * §6, #2637): the rule is about two missions on one water, and attempts that each opened on the
   * last one's ground put Intake's band out of reach by the fourth.
   *
   * Absent in a record written by a build that predates this key (`openingGround`).
   */
  opened: Record<string, { missionId: string; health?: number[] }>;
  /**
   * The hulls each campaign has spent — docs/campaign.md §7 row 3, and the
   * second of the three sibling keys this record was shaped to receive.
   *
   * Keyed by campaign id and then by cadre id (`MissionUnit.cadre` on the
   * server, an authored roster name and never an entity id), each inner
   * value a set spelled as a record of `true` for `scenes`' reason. Two
   * levels rather than one flat set because a cadre id is a *campaign's*
   * word: the Order's `first` and whatever a Ledger campaign one day calls
   * its own first hull must not collide, and a record that mixed them would
   * spend one navy's loss on another.
   *
   * **Written only from a `missionOver` that carries `spent`**, which only a
   * mission authoring attrition sends, so every id here is one the player
   * watched die and heard read out at the close — nothing the server withheld.
   * Unioned and never replaced: a spent hull is never un-spent, by a better
   * run, a reconnect's replayed conclusion, or anything else. Absent in a
   * record written by a build that predates this key, and `sanitise` reads
   * that as nothing spent.
   */
  spent: Record<string, Record<string, true>>;
  /** Verbatim resolved readings, in first-received order, never ranked by outcome. */
  conclusions: Record<string, string[]>;
}

/** An empty history — what a first boot, a cleared browser or a bad read gives. */
export function emptyProgression(): Progression {
  return {
    version: 1,
    missions: {},
    scenes: {},
    drift: {},
    opened: {},
    spent: {},
    conclusions: {},
  };
}

function isReading(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isOutcome(value: unknown): value is MissionOutcome {
  return (
    value === MissionOutcome.Complete ||
    value === MissionOutcome.Partial ||
    value === MissionOutcome.Lost
  );
}

/**
 * Coerce whatever storage held into a valid `Progression`.
 *
 * Mission-by-mission rather than shape-validated whole, for the settings
 * store's reason: one unreadable entry should cost that mission's tick, not
 * the whole history. Unknown top-level keys are *carried through* rather than
 * dropped, which is the one place this store is stricter with itself than the
 * settings store — a build that has not yet learned about Drift Health must
 * not be the build that deletes it on the next mission it writes.
 */
function sanitise(raw: unknown): Progression {
  if (typeof raw !== 'object' || raw === null) return emptyProgression();
  const record = raw as Record<string, unknown>;
  if (record.version !== 1) return emptyProgression();

  const storedMissions =
    typeof record.missions === 'object' && record.missions !== null
      ? (record.missions as Record<string, unknown>)
      : {};

  const missions: Record<string, MissionRecord> = {};
  for (const [id, entry] of Object.entries(storedMissions)) {
    if (typeof entry !== 'object' || entry === null) continue;
    const outcome = (entry as Record<string, unknown>).outcome;
    if (!isOutcome(outcome)) continue;
    missions[id] = { ...(entry as object), outcome } as MissionRecord;
  }

  const storedScenes =
    typeof record.scenes === 'object' && record.scenes !== null
      ? (record.scenes as Record<string, unknown>)
      : {};

  // Entry-by-entry, as `missions` is, and membership is the only fact: any
  // truthy value stored under a scene id reads as witnessed, and anything else
  // drops that one id rather than the set.
  const scenes: Record<string, true> = {};
  for (const [id, seen] of Object.entries(storedScenes)) {
    if (seen === true) scenes[id] = true;
  }

  const storedDrift =
    typeof record.drift === 'object' && record.drift !== null
      ? (record.drift as Record<string, unknown>)
      : {};

  // Map by map, like `missions`, and through the same validator the room will
  // run on arrival — so a grid this store would not have kept is never one the
  // room has to refuse. A grid that fails drops that map's carry and nothing
  // else: the map opens at its biome defaults, which is a first visit.
  const drift: Record<string, number[]> = {};
  for (const [mapId, grid] of Object.entries(storedDrift)) {
    const valid = validDriftCarry(grid);
    if (valid !== null) drift[mapId] = valid;
  }

  // Map by map again. One that names no mission, or whose grid no room would take, drops that map's
  // entry, and its next attempt is read as an older record's is.
  const opened: Progression['opened'] = {};
  const storedOpened =
    typeof record.opened === 'object' && record.opened !== null
      ? (record.opened as Record<string, unknown>)
      : {};
  for (const [mapId, entry] of Object.entries(storedOpened)) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { missionId, health } = entry as { missionId?: unknown; health?: unknown };
    const valid = health === undefined ? undefined : validDriftCarry(health);
    if (typeof missionId !== 'string' || valid === null) continue;
    opened[mapId] = { missionId, ...(valid !== undefined && { health: valid }) };
  }

  const storedSpent =
    typeof record.spent === 'object' && record.spent !== null
      ? (record.spent as Record<string, unknown>)
      : {};

  // Campaign by campaign and then id by id, under `scenes`' rule at both
  // levels: a campaign whose entry is not an object drops that campaign and
  // no other, and inside one, anything but `true` drops that one id. A
  // hostile or half-written record can therefore un-spend a hull, which is
  // the one direction a corrupt read can be wrong in without costing the
  // player anything they earned — a fuller roster is a gift, and the room
  // cannot tell the difference anyway (`roster.ts`, `validateSpent`).
  const spent: Record<string, Record<string, true>> = {};
  for (const [campaign, ids] of Object.entries(storedSpent)) {
    if (typeof ids !== 'object' || ids === null) continue;
    const kept: Record<string, true> = {};
    for (const [id, flag] of Object.entries(ids as Record<string, unknown>)) {
      if (flag === true) kept[id] = true;
    }
    spent[campaign] = kept;
  }

  const storedConclusions =
    typeof record.conclusions === 'object' &&
    record.conclusions !== null &&
    !Array.isArray(record.conclusions)
      ? record.conclusions
      : {};
  // Older histories contain only an outcome: it cannot reconstruct either
  // branch of an unranked ending. Keep valid readings without inventing any.
  const conclusions = Object.fromEntries(
    Object.entries(storedConclusions)
      .filter(([, readings]) => Array.isArray(readings))
      .map(([id, readings]) => [id, [...new Set((readings as unknown[]).filter(isReading))]])
      .filter(([, readings]) => readings.length > 0)
  ) as Record<string, string[]>;

  return {
    ...record,
    version: 1,
    missions,
    scenes,
    drift,
    opened,
    spent,
    conclusions,
  } as Progression;
}

/**
 * The results storage refused, in the order they came. The record is the only
 * thing that opens the campaigns (`isMissionUnlocked`), so a browser that will
 * not keep one has to be believed for the session, or finishing the prologue
 * would open nothing (#2473). Results rather than the record they made, so a
 * read lays them over whatever another tab has stored since.
 */
let unsaved: MissionResultPayload[] = [];

/** Drop what is held for the session: what a reload does, and what a test needs. */
export function forgetUnsaved(): void {
  unsaved = [];
}

/** The history: what storage keeps, and over it what it refused this session. */
export function loadProgression(): Progression {
  return unsaved.reduce(withResult, storedProgression());
}

function storedProgression(): Progression {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (stored === null || stored === undefined) return emptyProgression();
    return sanitise(JSON.parse(stored));
  } catch {
    return emptyProgression();
  }
}

/**
 * Write one concluded mission into the record, and return the record after it.
 * A write that storage refuses is held for the session instead (`unsaved`).
 *
 * **Idempotent by construction, because it has to be.** `MatchRoom` re-sends
 * `missionOver` to a client that reconnects into an already-ended room, so a
 * reload on the result screen delivers the same conclusion a second time.
 * Merging the better of the two outcomes makes that replay a no-op rather than
 * something a counter would have to be guarded against — which is why nothing
 * here counts attempts.
 *
 * A payload naming a mission this build does not have is still stored: the id
 * is the player's history, and a mission removed from the registry between
 * builds should not silently drop from it.
 */
export function recordMissionResult(result: MissionResultPayload): Progression {
  const next = withResult(loadProgression(), result);
  try {
    // Asked for as `window` gives it: a browser with no storage at all has
    // refused the write as surely as one that throws.
    globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    unsaved = [];
  } catch {
    unsaved.push(result);
  }
  return next;
}

/** The record with one conclusion merged into it. */
function withResult(current: Progression, result: MissionResultPayload): Progression {
  const previous = current.missions[result.missionId];
  // Lower ordinal is the better reading; see MissionRecord.outcome. Compared
  // rather than `Math.min`ed so the result stays a `MissionOutcome` instead of
  // widening to `number` on its way into the record.
  const outcome: MissionOutcome =
    previous === undefined || result.outcome < previous.outcome ? result.outcome : previous.outcome;

  // A set union, so the replayed `missionOver` of the reconnect case adds
  // nothing the first delivery did not, and a scene once witnessed is never
  // un-witnessed by a later run of the same mission that went differently.
  const scenes = { ...current.scenes };
  for (const scene of result.scenes ?? []) scenes[scene] = true;

  // Last writing wins, which is the one place this record is not a merge —
  // and has to be. §2 rule 5 says the map persists, so the next mission on it
  // finds the ground the last attempt left, better or worse than the one
  // before. A re-delivered `missionOver` writes the identical grid, so the
  // reconnect case stays the no-op the rest of this function is. What this
  // mission had opened on is kept beside it, and each attempt opens on that
  // until another mission is played on the map (`openingGround`, #2637).
  const drift = { ...current.drift };
  const opened = { ...current.opened };
  if (result.driftCarry !== undefined) {
    const { mapId } = result.driftCarry;
    const valid = validDriftCarry(result.driftCarry.health);
    if (valid !== null) {
      const health = openingGround(current, result.missionId, mapId);
      opened[mapId] = { missionId: result.missionId, ...(health !== undefined && { health }) };
      drift[mapId] = valid;
    }
  }

  // The same union, one level down, into the campaign the mission belongs to
  // — resolved from the header rather than carried on the payload, so the
  // wire says which hulls and the shell says whose. A payload naming a
  // mission this build cannot place is stored above and spends nothing here:
  // there is no campaign to charge. A payload with no `spent` at all — every
  // mission that does not author attrition — leaves the set untouched, which
  // is the whole of "lose one in a mission with attrition off; it returns".
  const spent = { ...current.spent };
  const campaign = missionHeaderById(result.missionId)?.campaign;
  if (campaign !== undefined && result.spent !== undefined && result.spent.length > 0) {
    const charged = { ...spent[campaign] };
    for (const id of result.spent) charged[id] = true;
    spent[campaign] = charged;
  }

  return {
    ...current,
    missions: {
      ...current.missions,
      [result.missionId]: { ...previous, outcome },
    },
    scenes,
    drift,
    opened,
    spent,
    conclusions: isReading(result.epilogue)
      ? {
          ...current.conclusions,
          [result.missionId]: [
            ...new Set([
              ...(Object.prototype.hasOwnProperty.call(current.conclusions, result.missionId)
                ? current.conclusions[result.missionId]
                : []),
              result.epilogue,
            ]),
          ],
        }
      : current.conclusions,
  };
}

/** What is remembered about one mission, or `undefined` if it is unplayed. */
export function missionRecord(missionId: string): MissionRecord | undefined {
  return loadProgression().missions[missionId];
}

export interface WitnessedConclusion {
  missionId: string;
  readings: readonly string[];
}

/** No catalogue join here: a removed mission must not take its readings with it. */
export function witnessedConclusions(): WitnessedConclusion[] {
  return Object.entries(loadProgression().conclusions).map(([missionId, readings]) => ({
    missionId,
    readings,
  }));
}

/**
 * Whether this mission has ever been finished — the board's `played` state
 * (docs/ui-ux.md §14). Any of the three readings counts: the ladder says what
 * happened, and all three of them happened.
 */
export function hasPlayed(missionId: string): boolean {
  return missionRecord(missionId) !== undefined;
}

/**
 * Whether a slot may be opened.
 *
 * docs/campaign.md §1: **the prologue first, and then the order is free.** So
 * this gate has exactly one rung — no slot in a faction campaign asks for the
 * slot before it, because §1 refuses to have an ordering there and mission ids
 * are namespaced by campaign precisely so nothing implies a mission 2. §10's
 * withholding of active sonar until each campaign's third mission is a
 * property of those missions' own lock lists, not of this record: it shapes
 * what a mission gives you, never which door opens.
 *
 * An unknown id is unlocked once the prologue is done. This function answers
 * "has the player earned this", and a door that does not exist is refused by
 * not being on the board (§14's `unbuilt` state), not by being locked.
 *
 * Strict of a history that has no prologue in it, which a build from before the
 * board asked this could leave: a mission already played waits for it too.
 */
export function isMissionUnlocked(missionId: string): boolean {
  // By campaign rather than by id: `prologue` is a campaign in §1's table, and
  // if it ever holds a second mission that one is not gated behind itself.
  if (missionHeaderById(missionId)?.campaign === 'prologue') return true;
  return hasPlayed(PROLOGUE_MISSION_ID);
}

/**
 * The ground a mission opens on: what the last mission on its map left, or, where that was this
 * same mission, what its first attempt opened on.
 *
 * A record older than `opened` does not say who left the grid. On a map that holds one mission
 * nobody else can have, and its first attempt opened on whole ground.
 */
function openingGround(
  { drift, opened }: Progression,
  missionId: string,
  mapId: string
): number[] | undefined {
  const last = opened[mapId];
  if (last !== undefined) return last.missionId === missionId ? last.health : drift[mapId];
  return MISSION_HEADERS.some((header) => header.mapId === mapId && header.id !== missionId)
    ? drift[mapId]
    : undefined;
}

/**
 * What this player's play has already done to the water a mission opens on — docs/campaign.md
 * §2 rule 5 — or `undefined` for whole ground.
 *
 * Presented to the room at join, where it is validated again before anything
 * is seeded from it. Nothing reads this to *show* the player anything, and
 * that is the rule rather than an omission: §2 rule 5 ends "and nobody tells
 * them why". The map is the message.
 */
export function driftCarryFor(missionId: string, mapId: string): number[] | undefined {
  return openingGround(loadProgression(), missionId, mapId);
}

/**
 * The scenes this player has witnessed, as the set `missionBriefing` reads.
 *
 * Built on each call rather than cached: the briefing screen asks once, when
 * it mounts, and a cached set would be the thing that shows a stale briefing
 * to a player who finished *Tend* in this same session.
 */
export function seenScenes(): ReadonlySet<string> {
  return new Set(Object.keys(loadProgression().scenes));
}

/**
 * The cadre ids one campaign has spent, as the set the join presents to a
 * mission room (`GameCanvas`, `ConnectOptions.spent`).
 *
 * Built on each call for `seenScenes`' reason — the canvas asks at connect,
 * and a cached set would seat a hull the player just watched the Rest keep.
 * Empty for a campaign that has spent nobody, which is four of the five.
 */
export function spentCadre(campaign: CampaignId): ReadonlySet<string> {
  return new Set(Object.keys(loadProgression().spent[campaign] ?? {}));
}

/** The set above for the campaign a mission belongs to; empty for an id no build has. */
export function spentForMission(missionId: string): ReadonlySet<string> {
  const campaign = missionHeaderById(missionId)?.campaign;
  return campaign === undefined ? new Set() : spentCadre(campaign);
}
