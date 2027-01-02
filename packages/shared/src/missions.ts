/**
 * The public face of the mission catalogue.
 *
 * The full mission definitions — parties, positions, predicates, beats — are
 * authoring data and live server-side (`packages/backend/src/sim/missions/`),
 * for the reason `maps.ts` gives about spawn positions: a client holding an
 * objective's threshold or a party's starting position before a match would
 * hold information it has not earned. A mission's secrets are the same kind of
 * secret as an enemy's position.
 *
 * The header is what a title screen and a briefing need before any room exists,
 * and `missions.test.ts` holds it to an allow-list, so a future public field is
 * a decision somebody argued for rather than one that drifted in.
 */

import { DRIFT, SIM } from './constants.js';
import { Faction, type UnitKind } from './types.js';
import type { WorksRule } from './sites.js';
import type { PlanPoint } from './world.js';

/**
 * Campaign keys, from the campaign titles rather than the faction names —
 * docs/campaign.md §4–§7 title the four campaigns *The Ledger*, *The Second
 * Seeding*, *The Attending* and *The Second Chord*, and the mission documents
 * of record state title-namespaced ids (`ledger-asset-recovery`,
 * `seeding-tend`). An earlier draft of this union keyed on factions; the docs
 * are canonical and the code is the side that moved. The last two keys follow
 * the `seeding` precedent — the title's load-bearing word — and their own
 * documents of record may still move them, since neither campaign has one.
 */
export type CampaignId = 'prologue' | 'ledger' | 'seeding' | 'attending' | 'chord';

/**
 * The register a line is spoken in — docs/culture.md §3's five voices, each
 * named by its own self-description: the Consortium is *the concern*, the
 * Commune *the plateaus*, the Directorate *the cohorts*, the Knights *the
 * Order*, and the Sorrowgate court is the fifth.
 *
 * Not `Faction`, for two reasons that are really one. A court is not a faction
 * — §3 opens on exactly that: "There are four factions and five registers" —
 * so a union keyed on navies would have nowhere to put the one voice in the
 * Rift that describes a room without joining it. And a register is a way of
 * speaking rather than a navy: the mix keys a *hail* on it
 * (docs/audio-direction.md §13), and what the ear should tell apart is who is
 * talking, which is a fact about the line and not about whose hull it came
 * from. Most lines in a mission are in the player's own register, and
 * `voiceOf` is how a `say` beat with no `voice` of its own resolves.
 */
export type MissionVoice = 'concern' | 'plateaus' | 'cohorts' | 'order' | 'court';

/** The register a faction speaks in. A court has no faction, so none maps to it. */
export function voiceOf(faction: Faction): MissionVoice {
  switch (faction) {
    case Faction.Bathyarch:
      return 'concern';
    case Faction.Pelagia:
      return 'plateaus';
    case Faction.Directorate:
      return 'cohorts';
    case Faction.Hadron:
      return 'order';
  }
}

/**
 * Who is speaking — docs/audio-direction.md §13's cast, keyed on
 * docs/characters.md: the twelve commanders, the one neutral with an entry,
 * the one crew the campaign hears from all four sides, and a chorus per
 * register for everyone else.
 *
 * A separate key from `MissionVoice` because the register is a fact about
 * *how* a line is spoken and this is a fact about *who*, and the mix needs
 * both: the hail is the register's material, and the signature inside it is
 * the speaker's. It is also deliberately not the free-text `speaker` string,
 * which is per line and descriptive ("Choirmaster Ivane Sull, at the close")
 * and belongs to the log; nothing on the wire identified a speaker stably
 * before this, so Vrey and Sull shared the Order's note.
 *
 * The choruses are named by each register's *other* word for itself
 * (docs/culture.md §3) so they cannot be mistaken for the register keys: the
 * concern is *the grid*, the plateaus *the bloom*, the cohorts *those
 * below*, the Order *the chapter*, the court *the record*. A chorus is the
 * plain hail exactly as #381 built it. The rule for who is not a chorus is
 * an entry in characters.md, stated there, so the next name a literal adds
 * does not quietly acquire a voice.
 */
export type MissionSpeaker =
  // The Consortium's three.
  | 'varr-kest'
  | 'osk'
  | 'tull'
  // The Commune's three, and the charting pair — the player's own at the
  // Second Seeding, everybody else's contact at Prospect, the First Arrival,
  // the Rim Deposits and the Second Chord.
  | 'marr'
  | 'anholt'
  | 'teel'
  | 'charting-pair'
  // The Directorate's three.
  | 'korrin'
  | 'ossary'
  | 'adze'
  // The Order's three.
  | 'sull'
  | 'vrey'
  | 'kalliso'
  // The court's one.
  | 'halloran'
  // The choruses, one per register.
  | 'the-grid'
  | 'the-bloom'
  | 'those-below'
  | 'the-chapter'
  | 'the-record';

/** The chorus each register falls back to — the plain hail. */
export function chorusOf(voice: MissionVoice): MissionSpeaker {
  switch (voice) {
    case 'concern':
      return 'the-grid';
    case 'plateaus':
      return 'the-bloom';
    case 'cohorts':
      return 'those-below';
    case 'order':
      return 'the-chapter';
    case 'court':
      return 'the-record';
  }
}

/**
 * Each register's own word for itself — docs/culture.md §3's self-descriptions,
 * as a briefing screen names the voice it is showing (docs/ui-ux.md §14). The
 * key is the same word lower-cased, except that the Order capitalises its own.
 */
export function registerName(voice: MissionVoice): string {
  switch (voice) {
    case 'concern':
      return 'the concern';
    case 'plateaus':
      return 'the plateaus';
    case 'cohorts':
      return 'the cohorts';
    case 'order':
      return 'the Order';
    case 'court':
      return 'the court';
  }
}

/**
 * The register a campaign's briefings are read in — docs/campaign.md §10:
 * each campaign's mission text obeys its faction's voice rules, and the
 * prologue is the court's (docs/mission-sorrowgate.md §12).
 */
export function voiceOfCampaign(campaign: CampaignId): MissionVoice {
  switch (campaign) {
    case 'prologue':
      return 'court';
    case 'ledger':
      return 'concern';
    case 'seeding':
      return 'plateaus';
    case 'attending':
      return 'cohorts';
    case 'chord':
      return 'order';
  }
}

/**
 * The register every speaker belongs to. A speaker has exactly one — a
 * signature is built inside its register's material and cannot leave it
 * (docs/audio-direction.md §13) — which is what lets `missions.test.ts` hold
 * a resolved line's `voice` and `speakerId` to each other.
 */
export function registerOf(speaker: MissionSpeaker): MissionVoice {
  switch (speaker) {
    case 'varr-kest':
    case 'osk':
    case 'tull':
    case 'the-grid':
      return 'concern';
    case 'marr':
    case 'anholt':
    case 'teel':
    case 'charting-pair':
    case 'the-bloom':
      return 'plateaus';
    case 'korrin':
    case 'ossary':
    case 'adze':
    case 'those-below':
      return 'cohorts';
    case 'sull':
    case 'vrey':
    case 'kalliso':
    case 'the-chapter':
      return 'order';
    case 'halloran':
    case 'the-record':
      return 'court';
  }
}

/**
 * How a speaker string names one of the cast. Given name and surname
 * together — never the surname alone — because the literals carry an
 * *Ottilie Marr, on the sower* who is not the Tidespeaker and a *Cohort-Prime
 * of the row* who is not Adze; Adze has no surname and is matched on the rank
 * that is only ever theirs. Ordered, and the first match wins, though no two
 * entries can match one string.
 */
const CAST_NAMES: ReadonlyArray<readonly [string, MissionSpeaker]> = [
  ['Odile Varr-Kest', 'varr-kest'],
  ['Corwin Osk', 'osk'],
  ['Baen Tull', 'tull'],
  ['Ysolde Marr', 'marr'],
  ['Sefa Anholt', 'anholt'],
  ['Juno Teel', 'teel'],
  ['The charting pair', 'charting-pair'],
  ['Setha Korrin', 'korrin'],
  ['Vehl Ossary', 'ossary'],
  ['Cohort-Prime Adze', 'adze'],
  ['Ivane Sull', 'sull'],
  ['Halden Vrey', 'vrey'],
  ['Ren Kalliso', 'kalliso'],
  ['Mosk Halloran', 'halloran'],
];

/**
 * Resolve a `say` beat's speaker string to the cast, or to the register's
 * chorus. Run on the server, so the client receives the answer and infers
 * nothing (docs/audio-direction.md §13, "The speaker key"); a beat that
 * authors its own `speakerId` bypasses this.
 *
 * A name found in the string but belonging to another register is not a
 * match: the string is descriptive, and "Lift Foreman Dessa Vail, on the
 * concern's open channel" must not become the concern's foreman because a
 * line mentions the concern. The register decides which chorus; the name
 * decides which member of it.
 */
export function speakerOf(speaker: string, voice: MissionVoice): MissionSpeaker {
  for (const [name, id] of CAST_NAMES) {
    if (speaker.includes(name) && registerOf(id) === voice) return id;
  }
  return chorusOf(voice);
}

/**
 * One alternate briefing, and the scene whose having-been-witnessed selects it
 * — docs/campaign.md §1: a scene you have already seen from the other side
 * changes the **briefing text** and never the mission.
 *
 * Keyed by a **scene** rather than by a mission id, because the point of the
 * rule is that two missions witness one scene. *Tend*'s sweep hearing the
 * gardens and *Thin Water*'s column meeting a closure on charted water are the
 * same event read from either end, so the thing the record remembers has to be
 * the event. A mission-keyed variant would have to say "if Tend was played",
 * which is not the fact anybody wants: Tend can be played without the sweep
 * ever hearing anything, and then nothing was witnessed at all.
 *
 * An **ordered list** rather than a map from scene to briefing, so that a
 * mission whose two variants could both apply resolves to one of them by an
 * authoring decision rather than by object key order. First match wins.
 */
export interface MissionBriefingVariant {
  /** The scene id, as the mission that authored it names in its resolution. */
  scene: string;
  /** The whole briefing, not a patch. Paragraphs, exactly as `briefing` is. */
  briefing: readonly string[];
}

/**
 * The same closure heard at 04:00 from either side of the Fourth Trench.
 * Separate stamps keep a replay on one side from claiming the other hearing.
 * Earned by the spoken line, not by completing Baffle or The Dome (§12).
 */
export const FOURTH_CLOSURE_CONVOY = 'fourth-closure-convoy';
export const FOURTH_CLOSURE_PICKET = 'fourth-closure-picket';

/**
 * The sweep heard the Marr Plateau's gardens working, and filed them —
 * docs/mission-tend.md §8, the *filed* reading.
 *
 * Named here rather than in the mission that latches it because a scene is
 * shared by construction: `seeding-tend` writes it, `seeding-thin-water` and
 * `seeding-convocation` read it, and a string typed out three times in three
 * packages is the shape of a bug that never fails a build. The value is the
 * event, not the mission — a plateau that came home unfiled witnessed nothing,
 * however completely it was played.
 */
export const MARR_PLATEAU_FILED = 'marr-plateau-filed';

/**
 * What kind of sentence a row is, so the panel can word its status truthfully
 * (docs/ui-ux.md §10.5, #1883).
 *
 * `Met` means three different things across the catalogue, and the panel used
 * to say *met* for all three. A **task** is met once and stays met. A **rule**
 * — a silence order, a muster, a column that must be home at the close — is
 * met *now* and can stop being met, so *met* beside it read as *done* from the
 * first second of Sorrowgate. A **budget** — the seconds of classification a
 * mission tolerates — is met when it is *spent*, which is the outcome the
 * player was trying to avoid, and *met* in success teal said the opposite.
 *
 * A code and not a word, `MovementHoldReason`'s arrangement: the shell says it
 * in its own voice, and no free text a runtime could compose reaches the wire.
 * Absent is a task. Two more arrived with the first review of #1883: a **record**
 * is a tolerance its document reads as a fact rather than a budget (Item Nine's
 * choice, the counts on the rim that fill by design), so it is counted and
 * graded by nothing; and a row **read at the close** — an authored `standing`
 * extract whose hulls may start in the region — is open until the close says
 * otherwise, because *kept* at 00:00 claimed something the player had not done.
 */
export enum ObjectiveForm {
  Task = 0,
  Rule = 1,
  Budget = 2,
  Record = 3,
  Close = 4,
}

/**
 * Whether a row decides the result — docs/ui-ux.md §10.5, #1883. A terminal row
 * is required for a complete result, a keystone loses the mission when it is
 * missed whatever else came home, and every other row is read at the close but
 * counted by nothing. Nothing on the panel said which was which. Absent is
 * required.
 */
export enum ObjectiveWeight {
  Required = 0,
  Critical = 1,
  Optional = 2,
}

/**
 * One order on the briefing — docs/ui-ux.md §14, "The orders": a row the
 * mission opens with, as the orders panel words it at T+00:00.
 *
 * The gloss, and the same two codes the row carries on the wire, because the
 * gloss alone does not say whether a row decides the result: a cold read of
 * ten missions could not tell a must-not-fail row from flavour (§10.5), and
 * the panel's answer was these codes. The shell words them from
 * `objectiveWords.ts` here as it does there. Absent is a task, and required.
 */
export interface BriefingOrder {
  gloss: string;
  form?: ObjectiveForm;
  weight?: ObjectiveWeight;
  /** One of the rows that are read as one while they hold (`MissionHeader.roll`). */
  inRoll?: true;
  /** The row's glosses for a party the campaign has already cost a hull. */
  spentGlosses?: readonly SpentGloss[];
}

/**
 * Rows that ask one thing of one hull each, read as one while they hold — docs/ui-ux.md §10.5,
 * "Rows that repeat are one row while they hold" (#2668). Nineteen names its six hulls in six
 * rows, and two of its eight were under the panel's foot at 1280 × 720.
 *
 * Both readings are authored whole. One that is broken leaves the roll for a row of its own.
 */
export interface MissionRoll {
  /** While every one of them holds. */
  all: { text: string; gloss: string };
  /** While some do: the others are broken, each in its own row. */
  some: { text: string; gloss: string };
  /**
   * In a roll of tasks, while two or more of them are still to be done: Conclave's voices, which
   * are on the panel from the start (docs/mission-conclave-chord.md §8, #2674). What the briefing
   * says of them, and the panel where no reading of the mission's own says what to do next
   * (`rollStates`, in the literal). One that is left alone is a row of its own.
   */
  open?: { text: string; gloss: string; spentGlosses?: readonly SpentGloss[] };
}

/**
 * Which of a roll's rows are read as one, off whether each holds: all that do, where that is two or
 * more. One function for the briefing and for the panel, so the two cannot fold one mission two ways.
 */
export function rollOf<Row>(
  rows: readonly Row[],
  inRoll: (row: Row) => boolean,
  holds: (row: Row) => boolean
): { kept: readonly Row[]; whole: boolean } | null {
  const named = rows.filter(inRoll);
  const kept = named.filter(holds);
  return kept.length < 2 ? null : { kept, whole: kept.length === named.length };
}

/**
 * A row's plain gloss for a party that sails short — docs/ui-ux.md §10.5,
 * #2475. The Rim Deposits seats no hull Nineteen kept, and its orders still
 * sent that hull for two loads.
 *
 * Authored whole for each loss that changes what the row asks, and never
 * assembled from the hulls' names, so docs/invariants.md's row on the plain
 * gloss keeps holding: a gloss on the panel is a sentence the mission wrote.
 */
export interface SpentGloss {
  /** The cadre ids that are all gone for this one to apply. */
  spent: readonly string[];
  gloss: string;
}

/**
 * The gloss a row carries for the hulls this campaign has lost.
 *
 * One function for the briefing, which reads the client's own record, and the
 * panel, which reads the set the room was given, so the two cannot word one
 * row two ways. First match wins, as for `MissionBriefingVariant`, so a row
 * lists its heavier losses first.
 */
export function spentGloss(
  rows: readonly SpentGloss[] | undefined,
  spent: ReadonlySet<string>
): string | undefined {
  return rows?.find((row) => row.spent.every((id) => spent.has(id)))?.gloss;
}

export interface MissionHeader {
  /**
   * Namespaced by campaign. Two missions in the campaign are both called
   * "Conclave" (docs/campaign.md), so the display name is not unique and this
   * is — which is also why ids are not a global 1..29 numbering.
   */
  id: string;
  campaign: CampaignId;
  /** Slot within its own campaign, 1-based. */
  ordinal: number;
  name: string;
  /** One line for the entry that offers it. Never the win condition. */
  premise: string;
  /** Already public: the room sends the map on join either way. */
  mapId: string;
  /**
   * Where the player's own force starts, in the map's metres, for a mission on a map whose spawn is
   * another mission's: a launch's travel ends there and not on the spawn (docs/world-map.md §7.6,
   * #2605). The middle of it and no list, so it says no more than the first frame of the match.
   * Omitted is the spawn.
   */
  musterAt?: PlanPoint;
  /**
   * Who reads the briefing — docs/ui-ux.md §14, "Who is speaking".
   *
   * On the public header and never on the room, because the briefing is read
   * before a socket exists and the attribution is a fact about the text, not
   * the water: each mission document's §12 opens by saying whose voice its
   * briefing is in, and the screen had been shipping the words without the
   * name. A `MissionSpeaker` rather than a free string so the register is
   * derivable (`registerOf`) and `missions.test.ts` can hold every briefing's
   * voice to its campaign's — the court for the prologue, the faction's own
   * register everywhere else (docs/campaign.md §10, "Briefings are
   * in-register"). A writ signed for the Board has no single reader, and is
   * the concern's chorus, exactly as an unnamed `say` line is.
   */
  speaker: MissionSpeaker;
  /**
   * How the mission document introduces the reading, quoted from its §12:
   * "Read into the record by Arbiter Mosk Halloran, 214 PC". Descriptive and
   * for the screen, as the `say` beat's speaker string is for the log; the
   * stable key is `speaker`.
   */
  spokenBy: string;
  /** docs/campaign.md §10 — 12–25 minutes, in seconds. */
  lengthBandS: readonly [number, number];
  /**
   * The orders the briefing lists — docs/ui-ux.md §14, "The orders": every
   * objective row the mission opens with, in the literal's order, each the
   * sentence and the two codes that row carries in the panel at T+00:00.
   *
   * A copy, and on the header rather than derived because the briefing is read
   * before a room exists and the literal is never sent. The backend's mission
   * suite holds each list to its literal's opening rows, so the copy cannot
   * drift. A row revealed later is never here: it would put the mission's
   * later beats on a screen read before the drop, which is the leak
   * `revealAtTick` exists to prevent.
   *
   * `null` exactly when `briefing` is: a mission that withholds its prose
   * because the prose would leak withholds its asks for the same reason.
   * A briefing variant never changes this list (docs/campaign.md §1).
   */
  orders: readonly BriefingOrder[] | null;
  /** What its rows marked `inRoll` are read as, together, while they hold. */
  roll?: MissionRoll;
  /**
   * The briefing, in paragraphs, read before the socket opens.
   *
   * `null` means withheld — the room sends it on join instead. That is a
   * per-mission decision rather than a property of briefings: three missions in
   * the campaign are winnable only as evacuations (docs/campaign.md §2), and
   * for those the briefing can itself be the leak. Sorrowgate's names no hidden
   * fact, so it ships public and the player may read it before committing.
   */
  briefing: readonly string[] | null;
  /**
   * Alternates for a player who has already witnessed the scene each names —
   * docs/campaign.md §1. Omitted is the twelve missions with no pair yet.
   *
   * Public for the same reason `briefing` is, and no more public than it: a
   * shell that ships both texts holds two things the player may read, not one
   * thing they have not earned. The variant is chosen **client-side** from the
   * progression record, so a mission's alternates cost nothing on the wire and
   * the room never learns which one was read — the mission does not know, and
   * §1 requires that it cannot: a briefing that changed the mission would be
   * the rule arguing with itself.
   *
   * A mission whose `briefing` is `null` withholds it on purpose (see above)
   * and authors no variants; `missionBriefing` keeps that true.
   */
  briefingVariants?: readonly MissionBriefingVariant[];
}

export const PROLOGUE_SORROWGATE_HEADER: MissionHeader = {
  id: 'prologue-sorrowgate',
  campaign: 'prologue',
  ordinal: 1,
  name: 'Prologue — Sorrowgate',
  premise: "Arbiter Halloran's court, a collapsed transit dome, and an order not to make a sound.",
  mapId: 'sorrowgate',
  speaker: 'halloran',
  spokenBy: 'Read into the record by Arbiter Mosk Halloran, 214 PC',
  lengthBandS: [1080, 1260],
  orders: [
    {
      gloss: 'Select one of your 4 Light Scouts and listen under the arch until it falls.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss: 'Keep scouts under SIG 20 in Orders (dives go over); the top bar includes tenders.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
  ],
  briefing: [
    'Four hulls have been admitted. Their hardpoints were struck in this chamber in front of all four parties and the tools are on the table where they were struck. Nobody has to take anybody’s word for anything today. That is the whole of what this court is.',
    'Fourteen people are in the record. Nine were taken off a face that two parties have called theirs. Five went into plateau water and did not come out of it. The count is closed. It was closed two tides ago and it does not reopen because somebody has since thought of a better argument.',
    'The flight holds at the arch and the flight stays under twenty. The court’s array is on, and while your hulls are quiet you hear what the court hears. Be loud and you are shoving, and the court will not hear past you — it will hear you, and you will hear nothing else until it is paid back.',
    'There is deep water under this gate, and something in it that the city put there before the count started and has never had a reason to disturb. Nobody in this chamber transmits today. If anybody does, the court will strike their hulls as well, and it will not matter, because it will already be too late to matter.',
    'The parties are admitted. The record is open.',
  ],
};

export const LEDGER_ASSET_RECOVERY_HEADER: MissionHeader = {
  id: 'ledger-asset-recovery',
  campaign: 'ledger',
  ordinal: 1,
  name: 'The Ledger — Asset Recovery',
  premise:
    'Face Six stopped transmitting. A salvage column, a recovery writ, and everything that listens.',
  mapId: 'ninefold-face-six',
  speaker: 'the-grid',
  spokenBy: 'The recovery writ, read to the column. Signed for the Ninth Board',
  // Closes at 18:00 exactly (docs/mission-asset-recovery.md §9), inside
  // campaign.md §10's 12-25.
  lengthBandS: [1020, 1140],
  orders: [
    {
      gloss:
        'Hold Lift One (Harvester) on the Working Edge, 2 km south, for 120 s, then bring the cutter to the Rail Head.',
    },
    {
      gloss:
        'Hold Lift Two (Harvester) on the Working Edge for 120 s, then bring the frame to the Rail Head.',
    },
    {
      gloss:
        'Hold Lift Three (Harvester) on the Working Edge for 120 s, then bring the chamber to the Rail Head.',
      weight: ObjectiveWeight.Critical,
    },
  ],
  /**
   * The recovery writ, read to the column at 00:00 — docs/mission-asset-recovery.md
   * §12, verbatim. Public for Sorrowgate's reason: it names no hidden fact.
   * The taps, the chamber, the count and the schedule are all stated to the
   * column before the first order is given, because a writ that withheld its
   * own manifest would not be a Consortium document.
   */
  briefing: [
    'Face Six stopped transmitting at the turn of the second tide. The seismic record is attached and is not ambiguous. The face is closed. This is a recovery, not a reopening.',
    'Three assets are listed. Asset 9-06-114, the cutter head. Asset 9-06-181, the walking frame. Asset 9-06-200, the refuge chamber — contents seventeen, condition transmitting. The chamber is rated for four tides and the third began with this writ. That is stated so the schedule is understood.',
    'The work will be loud. That is not a defect in the plan; it is the plan. The column carries the Klaxon fit, and the column that can be heard is the column that is still transmitting. You are not asked to be quiet. You are asked to be finished.',
    'The Drift will attend the work. Price it as weather, not as opposition. Fauna commit to the loudest hull in reach, and the manifest was drawn so that the loudest hull in reach is the one built for it.',
    'Exposure is authorised. Sentiment is not. Signed for the Board.',
  ],
};

/** SPEC — the filed plan, not the auditors' actual positions (mission-shift-change.md §9). */
export const SHIFT_PASSES = [
  { fromTick: 240 * SIM.TICK_HZ, untilTick: 390 * SIM.TICK_HZ },
  { fromTick: 600 * SIM.TICK_HZ, untilTick: 780 * SIM.TICK_HZ },
] as const;

export const LEDGER_SHIFT_CHANGE_HEADER: MissionHeader = {
  id: 'ledger-shift-change',
  campaign: 'ledger',
  ordinal: 2,
  name: 'The Ledger — Shift Change',
  premise:
    'Face Two runs its last shift like any other. The audit is on the road, and the crews do not know yet.',
  mapId: 'ninefold-workings',
  speaker: 'osk',
  spokenBy: 'Foreman Corwin Osk, to the shift command, at muster. Not read from anything',
  // The whistle at 16:00 (docs/mission-shift-change.md §9), inside §10's 12-25.
  lengthBandS: [900, 1020],
  orders: [
    {
      gloss:
        'Send the 4 Harvesters right of the barges to the gold seam and use Overburden for larger, louder loads: bank 3,600 nodules by T+16:00.',
    },
    {
      gloss:
        'Move Barge One (middle) at T+03:00 or later, Two (bottom) from T+08:00 and Three (top) from T+11:00 to the rail transfer by T+16:00.',
      form: ObjectiveForm.Close,
    },
  ],
  /**
   * Osk, to the shift command, at muster — docs/mission-shift-change.md §12,
   * verbatim. Public for Sorrowgate's reason: it names no hidden fact the
   * mission withholds. The audit's transit plan is filed in advance because
   * that is what an audit is, and the one thing Osk does not say out loud is
   * the one thing he does not say out loud in the water either.
   */
  briefing: [
    'Works order for the tide: Face Two runs its shift, reports its number, and stands down its watches on the bell. Quota is three thousand six hundred. The seam will cover it if the seam is worked, and Five will cover what Two cannot. That is the shift. It is the same shift as yesterday, and it will read like it.',
    'Risk and Actuarial are on the field today. Their transit plan is filed and it is on the board: two passes on the High Road, docked at the rail between. An audit that files its plan is telling you it has nothing to hide, and expecting the same. Give them a working face. That is not a trick; a working face is what this is. Run your throttles like it is any tide, because it is.',
    "Watches stand down in order. Berthing is rigged on the barges and Vail has the lists. The transfer paperwork is standing works orders, hull movements between sites, current and correct. If anyone asks a barge's business, its business is on its manifest, and its manifest is right.",
    'One more thing, and then the bell. The climb to the rail is long and the layer is where it has always been. Nobody crosses it under way while the road is listening unless I say so, or unless you have worked out for yourselves why I would not. You have all been on this face long enough to have worked it out. The shift is open.',
  ],
};

export const LEDGER_BAFFLE_HEADER: MissionHeader = {
  id: 'ledger-baffle',
  campaign: 'ledger',
  ordinal: 3,
  name: 'The Ledger — Baffle',
  premise:
    'A closed trench, a failing plant at the far end of it, and two chambers of quiet water on the only road.',
  mapId: 'fourth-trench',
  speaker: 'the-grid',
  spokenBy: 'The relief writ, read to the convoy at muster. Signed for the Ninth Board',
  // The yard's plant fails at 20:00 (docs/mission-baffle.md §9), inside §10's 12-25.
  lengthBandS: [1140, 1260],
  orders: [
    {
      gloss:
        'Behind your escorts, bring the plant Harvester to the north station with one of them within 450 m, then on to the Deep Yard by T+20:00.',
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss:
        'Send your Cruiser and both Corvettes by ENGAGE, a station at a time (a plain move never fires back), to the Deep Yard before the plant, which ends the mission.',
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * The relief writ, read to the convoy at muster — docs/mission-baffle.md
   * §12, verbatim. Public for Sorrowgate's reason: it names no hidden fact.
   * The stations are on every chart including theirs, the picket they hear is
   * in the player's own first snapshot (§4, #2570), the picket announces its
   * own law, and the one thing the writ withholds — a transit request — it
   * withholds from the inquiry, not from the player.
   */
  briefing: [
    'The Deep Yard’s plant fails in twenty minutes of transit time. The replacement is crated and the escort is funded. The long route misses the arithmetic by two tides. This writ takes the short one.',
    'The Fourth Trench is closed to chartered freight while the exchange inquiry runs. The concern has reviewed the closure and finds it is not the concern’s. No transit request has been filed: a request enters the yard’s condition into the inquiry’s record, and that exposure is priced above yours. You are advised of the pricing so that nobody mistakes it for an oversight.',
    'Two baffle stations are moored at the chartered lay-bys. They mask, and they listen: your chart names the picket because they have heard it. Advance station to station. Fight at the mouths, where the bubble bends the water your way; do not fight in the open corridor, which is theirs from end to end and carries everything. The escort carries the survey array. Do not transmit for what the chart already names. For what it does not, transmit once, late, and commit on what it returns. The trench will hear the transmission. The trench hears everything; that is what a trench is.',
    'The picket will announce the closure. It will be correct. Proceed.',
    'Forty-one berths are on the yard’s complement. The plant you are hauling is the line item above them. Exposure is authorised. Sentiment is not. Signed for the Board.',
  ],
  briefingVariants: [
    {
      scene: FOURTH_CLOSURE_PICKET,
      briefing: [
        'The Deep Yard’s plant fails in twenty minutes of transit time. The replacement is crated and the escort is funded. The long route misses the arithmetic by two tides. This writ takes the short one.',
        'The Fourth Trench is closed to chartered freight while the exchange inquiry runs. The concern has reviewed the closure and finds it is not the concern’s. No transit request has been filed: a request enters the yard’s condition into the inquiry’s record, and that exposure is priced above yours. You are advised of the pricing so that nobody mistakes it for an oversight.',
        'Two baffle stations are moored at the chartered lay-bys. They mask, and they listen: your chart names the picket because they have heard it. Advance station to station. Fight at the mouths, where the bubble bends the water your way; do not fight in the open corridor, which is theirs from end to end and carries everything. The escort carries the survey array. Do not transmit for what the chart already names. For what it does not, transmit once, late, and commit on what it returns. The trench will hear the transmission. The trench hears everything; that is what a trench is.',
        'The closure has been heard from the picket’s side: what enters is being counted, not threatened. This writ purchases a transit, not an exemption from their count. The picket will announce the closure. It will be correct. Proceed.',
        'Forty-one berths are on the yard’s complement. The plant you are hauling is the line item above them. Exposure is authorised. Sentiment is not. Signed for the Board.',
      ],
    },
  ],
};

export const LEDGER_EXPOSURE_HEADER: MissionHeader = {
  id: 'ledger-exposure',
  campaign: 'ledger',
  ordinal: 4,
  name: 'The Ledger — Exposure',
  premise:
    "Three unarmed hulls under the layer, six sounds in somebody else's country, and thirty seconds of deniability.",
  mapId: 'first-trench-margin',
  speaker: 'tull',
  spokenBy:
    'The survey charter, read at muster. Issued by the Risk & Actuarial Division over Underwriter Baen Tull’s signature',
  // The watch change at 18:00 (docs/mission-exposure.md §9), inside §10's 12-25.
  lengthBandS: [1020, 1140],
  orders: [
    {
      gloss:
        'Dive your Corvettes near the worked ground (a dive is loud), then run them silent until 4 of its 6 sounds show in your contact log with a bearing.',
    },
    {
      gloss:
        'After the readings, bring at least 2 Corvettes back to the shelf lane, above the layer.',
      form: ObjectiveForm.Close,
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss:
        'How long your Corvettes have been classified; keep it under 30 s by staying quiet and further off.',
      form: ObjectiveForm.Budget,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * The survey charter, read at muster — docs/mission-exposure.md §12,
   * verbatim. The first Ledger briefing not signed for the Board, and public
   * for Sorrowgate's reason: the charter names its own budget, its own
   * recall rule, and the terms of its own deniability, because a charter
   * that withheld them would have nothing to recall against.
   */
  briefing: [
    'The Division requires field readings of the trench margin’s working economy. Six points are charted. Four close the interval. The model this bounds is the one the Board’s arithmetic stands on, and the Division observes, without further comment, that at present it stands on an assumption.',
    'The survey is chartered, unarmed, and deniable. Deniability is a consumable. It is spent by Classification: thirty seconds of it, cumulative, across the charter, at which point the charter is recalled and the survey’s business becomes coming home. The first twenty seconds are yours to allocate. The last ten are the Division’s, and the Division’s guidance at thirty is unambiguous.',
    'Under the layer you are deaf to the concern and the concern is deaf to you. That is not a defect in the charter. It is the charter: what cannot hear you cannot be asked about you.',
    'The record returns in duplicate or it is not a record. Two hulls home is the interval; one is an anecdote; none is a file the Division has opened twice before and not yet closed.',
    'Exposure is budgeted. Nothing further is authorised. For the Division.',
  ],
};

export const LEDGER_TOLERANCE_HEADER: MissionHeader = {
  id: 'ledger-tolerance',
  campaign: 'ledger',
  ordinal: 5,
  name: 'The Ledger — Tolerance',
  premise:
    'A casting poured before year zero has failed. The yard’s tungsten pours once, and the gauge fits both apertures.',
  mapId: 'holding-underworks',
  speaker: 'the-grid',
  spokenBy:
    'The breach writ, read to the column at the yard. Signed for the Ninth Board, with the Chair present',
  // The water stops at 17:00 (docs/mission-tolerance.md §9), inside §10's 12-25.
  lengthBandS: [960, 1080],
  orders: [
    {
      gloss: 'Hold the Casting Barge in the casting yard for 90 s to pour the casting.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'Carry the casting to the root aperture by T+17:00; below 1,800 m it costs the Casting Barge 4 hull a second, and it seals only one aperture.',
    },
    {
      gloss:
        "Or carry it to Sector Vayle's frame by T+17:00 instead: there is one casting, so only one of the two can be sealed.",
    },
  ],
  /**
   * The breach writ, read to the column at the yard — docs/mission-tolerance.md
   * §12, verbatim. Public for Sorrowgate's reason and one more: the mission's
   * whole design is that the arithmetic is not hidden from the player, so a
   * briefing that withheld any of it would be the design arguing with itself.
   */
  briefing: [
    'A casting poured before year zero failed at the turn of the tide. The Underworks are flooding in stages. The cascade reaches Sector Vayle’s frame above and the root aperture below, and the yard’s tungsten pours once. The gauge fits both apertures. That is not a provision of the writ; it is a fact about the concern’s standards, and the writ declines to apologise for either.',
    'Below the line at eighteen hundred metres, a hull spends four points a second of what does not heal. The root run is roughly thirty seconds below the line, driven clean. The barge is three hundred points. The arithmetic is stated so that nobody performs it for the first time under the overhang.',
    'Two hundred and forty berths were occupied in Vayle at the alarm. The evacuation proceeds and will not finish. The root carries the Holding, which carries the count you already know, because everyone does.',
    'The writ funds the pour, the escort, and one delivery. It does not state a preference. The Board has considered whether that is a mercy or an abdication and has minuted the question without resolving it.',
    'The Chair is on the channel. Exposure is authorised. Sentiment is not. Signed for the Board.',
  ],
};

export const LEDGER_PROSPECT_HEADER: MissionHeader = {
  id: 'ledger-prospect',
  campaign: 'ledger',
  ordinal: 6,
  name: 'The Ledger — Prospect',
  premise:
    'The only candidate field is the rim. Four navies are on it this week, and the survey goes down anyway.',
  mapId: 'mouth-rim',
  speaker: 'the-grid',
  spokenBy: 'The survey writ, read at the staging. Signed for the Ninth Board',
  // The writ turns north at 22:00 (docs/mission-prospect.md §9), inside §10's 12-25.
  lengthBandS: [1260, 1380],
  orders: [
    {
      gloss:
        'Send West reader and East reader down into the face rings on their own side of the terraces, Silent Running off, 20 s at each; any 4 prove the field.',
    },
    {
      gloss:
        'Once 4 faces are read, bring 3 of your 4 hulls back to the staging, at the north edge, which ends the mission; T+22:00 ends it wherever they are.',
      form: ObjectiveForm.Close,
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss:
        'How long your column has been classified; the Cruiser lying still, every dive and every tone add to it, so it fills.',
      form: ObjectiveForm.Record,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * The survey writ, read at the staging — docs/mission-prospect.md §12,
   * verbatim. Public for Sorrowgate's reason: the writ's whole posture is
   * that the descent will be heard by everything, so there is nothing left
   * for a briefing to give away.
   */
  briefing: [
    'The concern requires a producing field inside eleven years or the concern requires an orderly dissolution plan, and the Board has reviewed the second document and declines to circulate it. The only candidate field is the rim. This writ proves it or does not.',
    'Six faces are charted on the terraces. Four, read by hand to survey standard, prove the field. The readers are calibrated to their banks; the procedure names hulls, and the procedure is right to.',
    'The expedition is refit to the third rating, certificated, and unarmed. Three navies are on the rim this week for three stated reasons, none of which is ours and none of which is false. The writ prices an incident above a field, and the Board asks the expedition to read that sentence twice.',
    'The descent will be heard by everything. That is the physics of arriving and the writ does not apologise for physics. The ascent begins no later than the turn, whatever the count stands at, because a survey that stays is a different asset class and the registry has a word for it.',
    "Two returns on the lip are on file as equipment fault. The file is standing practice. The writ directs the expedition's instruments at the faces, and its attention wherever the shift requires, and it does not define the difference. Exposure is authorised. Sentiment is not. Signed for the Board.",
  ],
};

export const LEDGER_ITEM_NINE_HEADER: MissionHeader = {
  id: 'ledger-item-nine',
  campaign: 'ledger',
  ordinal: 7,
  name: 'The Ledger — Item Nine',
  premise:
    'Nine items stand. The chamber hears everyone at once. What the chair does with the ninth is the chair’s.',
  mapId: 'holding-board',
  speaker: 'the-grid',
  spokenBy: 'The session notice, as the registry circulates it',
  // The chamber empties at 12:30 (docs/mission-item-nine.md §9), just over §10's floor.
  lengthBandS: [720, 840],
  orders: [
    { gloss: 'Keep the flight at the rail of the chamber until the session closes at T+12:30.' },
    {
      gloss:
        'The 9 items sound one after another; each counts once your contact log shows it with a bearing.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'Your choice until T+12:30: 2 s classified in all, by pinging or by moving loudly, reads Item Nine into the open record; otherwise it stays sealed.',
      form: ObjectiveForm.Record,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * The session notice, as the registry circulates it — docs/mission-item-nine.md
   * §12, verbatim: the shortest briefing in the campaign, because the campaign
   * has already said everything it is about. Public for the oldest reason —
   * it names no hidden fact, and the one fact that matters tonight has been
   * noted for completeness at every session for one hundred and twenty-six
   * years.
   */
  briefing: [
    'The Ninth Board sits at the turn of the tide. Nine items stand. The chair’s flight holds at the rail for the sitting, per custom: the chamber is listened to, not watched, and a hull under way during a sitting is shoving.',
    'The rim field is item six. The Division’s model is item five, under seal. Item nine is item nine.',
    'The chair’s barge carries the survey array, returned with the expedition and not yet struck. The registry notes this for completeness. What is transmitted in the Underway cannot be untransmitted; the registry notes that for completeness also, as it has noted it at every session for one hundred and twenty-six years.',
    'The session runs its length. It always has. Signed for the registry.',
  ],
};

export const SEEDING_TEND_HEADER: MissionHeader = {
  id: 'seeding-tend',
  campaign: 'seeding',
  ordinal: 1,
  name: 'The Second Seeding — Tend',
  premise: 'One tide of Marr Plateau’s ordinary work. Nothing attacks you. The sweep is listening.',
  mapId: 'marr-plateau',
  speaker: 'marr',
  spokenBy: 'Tidespeaker Ysolde Marr, at dawn tide',
  // The tide ends at 16:00 (docs/mission-tend.md §9), inside §10's 12-25.
  lengthBandS: [900, 1020],
  orders: [
    {
      gloss:
        'Hold each Harvester in the Gardens west of the Holdfast for 90 s to load, then bring all three back to the Holdfast.',
    },
    {
      gloss:
        'Hold Watch One, a Light Scout, on the West Lane for 90 s to move the jellies, loudly, at SIG 45.',
    },
    {
      gloss:
        "Pass Tender Three, a Harvester, by the ovens beside the Holdfast to pick up the bread, then take it to Teel's landing.",
    },
  ],
  /**
   * Spoken by Tidespeaker Ysolde Marr at dawn tide — docs/mission-tend.md §12,
   * verbatim. Public, and pointedly so: a briefing that orders nobody to do
   * anything has nothing to give away, and the Commune's refusal of the
   * imperative mood makes it genuinely harder to parse than an order —
   * campaign.md §10 says that is the point, and the document agrees in
   * writing.
   */
  briefing: [
    "We're not going to tell you what to do today. That isn't the arrangement, and on this tide the arrangement is the point.",
    "The bloom is ready on the north gardens and the share wants bringing in — we think three loads is a tide. The west lane's jellies have walked in the current again, the way they do, and the lane is louder than we like it. And Teel's landing took the storm badly last tide. We have bread that remembers being grain. Somebody could carry it over, if they were going that way.",
    'The concern is running the drop today, charting. They call it a survey, and it is one. What their instruments hear, their ledgers keep, and a garden in a ledger is halfway to being an asset. When the sweep comes up the lane, the plateaus go still. Nobody orders that. We can hear everybody doing it anyway.',
    "Nothing out there means you harm. We'd like the tide back the way we're lending it to you: quiet, fed, and unfiled.",
  ],
};

export const SEEDING_THIN_WATER_HEADER: MissionHeader = {
  id: 'seeding-thin-water',
  campaign: 'seeding',
  ordinal: 2,
  name: 'The Second Seeding \u2014 Thin Water',
  premise:
    'Ten loaded tenders, four kilometres between two gardens, bare rock across the middle, and a line the concern has closed across it.',
  mapId: 'kell-shoulder',
  speaker: 'marr',
  spokenBy: 'Tidespeaker Ysolde Marr, at the load-out, from Marr, on the plateau channel',
  // The count is read at 14:00 (docs/mission-thin-water.md \u00a79), at the short
  // end of campaign.md \u00a710's 12\u201325 and deliberately so: the mission is one
  // continuous withdrawal, and a longer one would be the same decision taken
  // four more times.
  lengthBandS: [780, 900],
  orders: [
    {
      gloss:
        'Leave by T+05:00 and bring at least 6 of 10 Harvesters by the south road to the Holdfast Gate; each moves only within 450 m of a Corvette.',
    },
    {
      gloss:
        'Get at least 1 Harvester to the Holdfast Gate, over the closed line at its west end, where the corridor is ringed.',
    },
    {
      gloss:
        'All 10 Harvesters at the Holdfast Gate: with 6 in, the count still waits for any that can come.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'Keep both Corvettes afloat: 1 leads the column and 1 closes it, and no Harvester moves without one.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Spoken by Tidespeaker Ysolde Marr at the load-out, from Marr, on the
   * plateau channel \u2014 docs/mission-thin-water.md \u00a712, verbatim.
   *
   * Public, and the evacuation carve-out above was considered and declined.
   * The briefing names no fact the mission withholds: the closure above Kell
   * is posted, the concern posts everything, and \u00a712's own account of what
   * this text is for \u2014 "the briefing's job is to pay that cost in advance
   * instead of under fire" \u2014 requires that it be read in advance. What it
   * withholds is what Marr does not know: that the corridor will commit, and
   * that a second element closes it at 13:00.
   */
  briefing: [
    'We\u2019re not going to tell you what to do out there. That hasn\u2019t changed and we\u2019re not going to change it today of all days, because today is the day somebody will wish we had.',
    'The bloom at Kell came early and the turning wants seed. Ten went. We think ten was more than the shoulder is owed and the count didn\u2019t finish before the tide did, so ten is what\u2019s out there, and that\u2019s ours, not yours.',
    'Here\u2019s the thing we\u2019re saying now while it\u2019s daylight and nobody\u2019s frightened. We\u2019d like six of you home at the least. We\u2019re saying the number here so that nobody has to say it out there \u2014 so that when it\u2019s loud, it\u2019s already been agreed, and no one aboard has to be the person who decides that six is enough. Six isn\u2019t enough. It\u2019s what we agreed.',
    'The concern has a line closed above Kell. They\u2019ll have posted it. They post everything. If they ask you what you are, you won\u2019t have the answer they\u2019re asking for, and we\u2019d rather you spent that second moving.',
    'There\u2019s no kelp between Kell and here. You know that. We\u2019re saying it anyway, because the number on your hull was measured somewhere with kelp in it.',
  ],
  /**
   * docs/mission-thin-water.md \u00a712, "Already seen: a filed plateau" \u2014 the first
   * concrete case of docs/campaign.md \u00a71's rule, promised by
   * docs/mission-tend.md \u00a78 before either end of it existed.
   *
   * Exactly one paragraph differs from the default, and that is the whole
   * argument for the rule rather than a saving of effort: the column, the
   * count, the six and the kelp are the same load-out either way, because the
   * mission is the same mission. What changed is what Marr knows about the
   * closure \u2014 the concern is moving on water it has already charted, and she
   * knows it because the sweep that charted it was heard doing so.
   */
  briefingVariants: [
    {
      scene: MARR_PLATEAU_FILED,
      briefing: [
        'We\u2019re not going to tell you what to do out there. That hasn\u2019t changed and we\u2019re not going to change it today of all days, because today is the day somebody will wish we had.',
        'The bloom at Kell came early and the turning wants seed. Ten went. We think ten was more than the shoulder is owed and the count didn\u2019t finish before the tide did, so ten is what\u2019s out there, and that\u2019s ours, not yours.',
        'Here\u2019s the thing we\u2019re saying now while it\u2019s daylight and nobody\u2019s frightened. We\u2019d like six of you home at the least. We\u2019re saying the number here so that nobody has to say it out there \u2014 so that when it\u2019s loud, it\u2019s already been agreed, and no one aboard has to be the person who decides that six is enough. Six isn\u2019t enough. It\u2019s what we agreed.',
        'The concern has a line closed above Kell, and they\u2019ll have posted it. They post everything. This one sits on water they have already been over: the sweep heard us on the lane when they came up charting, and what their instruments hear their ledgers keep. So they are not guessing at what moves between two gardens tonight. They have it written down, in a hand that is tidier than ours. If they ask you what you are, you won\u2019t have the answer they\u2019re asking for, and we\u2019d rather you spent that second moving.',
        'There\u2019s no kelp between Kell and here. You know that. We\u2019re saying it anyway, because the number on your hull was measured somewhere with kelp in it.',
      ],
    },
  ],
};

export const SEEDING_CONVOCATION_HEADER: MissionHeader = {
  id: 'seeding-convocation',
  campaign: 'seeding',
  ordinal: 3,
  name: 'The Second Seeding \u2014 Convocation',
  premise:
    'A plateau votes while it is being stood on. The walk goes row to row, and it takes exactly as long as it takes.',
  mapId: 'marr-plateau',
  speaker: 'marr',
  spokenBy: 'Tidespeaker Ysolde Marr, off-tide, after the bell',
  // The tide turns at 19:00 (docs/mission-convocation.md §9), inside §10's
  // 12–25. The second mission to resolve to `marr-plateau`, which is §11's
  // most consequential scoping decision and is deliberate.
  lengthBandS: [1080, 1200],
  orders: [
    {
      gloss:
        'Stop a Harvester or a Light Scout inside the marked ring for 60 s, with your Corvettes out of it; then the next row is marked.',
    },
    {
      gloss:
        "Once all 7 rows have turned, take a Light Scout into the watch's edge, on the bare slope.",
    },
    {
      gloss:
        "If another party's hulls stand on the Holdfast for 60 s before T+18:45, the mission ends lost.",
      weight: ObjectiveWeight.Critical,
    },
  ],
  /**
   * Spoken by Tidespeaker Ysolde Marr, off-tide, after the bell —
   * docs/mission-convocation.md §12, verbatim. Public for Tend's reason and
   * one of its own: a briefing that orders nobody to do anything has nothing
   * to give away, and this one states the ceiling, the concern's method and
   * the bell's existence in advance because §4's whole argument is that the
   * player should meet none of the three for the first time under pressure.
   */
  briefing: [
    "We rang it off-tide. You'll have heard. Everyone will have heard \u2014 Anholt's people, Teel's, and the lane. That's not a slip. A plateau that convenes says so, out loud, and stops working while it does.",
    "Anholt asks us to turn a second seeding. We're turning it. It opens on the east gardens and it goes row to row, and it comes back when it comes back with nothing new in it. We can't make that faster. We've never been able to, and most tides that's been the best thing about us.",
    "The concern is coming up the drop this morning to read something at us. We think they mean to stand on the rows while they do it. They won't fire on a garden \u2014 a garden's worth nothing to them burnt, and we'd rather you heard that from us than worked it out.",
    "A row turns when there's somebody on it and it's quiet enough to hear itself. Juno's brought hulls. We didn't vote on that either. They're loud, so they can't be where the question is \u2014 the question has to be able to hear itself, and a corvette at twenty-eight is two rows of nothing.",
    "There's a bell for all of this. Every row at once. It exists. Nobody has rung it, and I've had thirty years to. We'd rather come home without ringing it. We're saying \"rather\".",
  ],
  /**
   * docs/mission-convocation.md §12, "Already seen: a filed plateau" — §1's
   * third concrete case, and the one that shows where the rule stops.
   *
   * The assertion read into the water at 03:30 says *this survey year*, and a
   * filed *Tend* is where that year's figures came from. §13 wanted the
   * assertion itself to change; §1 refuses, and this is the half §1 allows —
   * Marr knows in advance that the numbers will be right and whose rows they
   * were taken off, and says so before the drop rather than after. The mission
   * is byte-for-byte the definition it was.
   */
  briefingVariants: [
    {
      scene: MARR_PLATEAU_FILED,
      briefing: [
        "We rang it off-tide. You'll have heard. Everyone will have heard — Anholt's people, Teel's, and the lane. That's not a slip. A plateau that convenes says so, out loud, and stops working while it does.",
        "Anholt asks us to turn a second seeding. We're turning it. It opens on the east gardens and it goes row to row, and it comes back when it comes back with nothing new in it. We can't make that faster. We've never been able to, and most tides that's been the best thing about us.",
        "The concern is coming up the drop this morning to read something at us, and we know roughly what. They have had our numbers since the sweep came up the lane and heard the gardens working, so when they say \"this survey year\" they will mean ours, and the figures will be right. That is the part worth sitting with before they get here. It isn't a claim they are inventing on the way up. We think they mean to stand on the rows while they read it. They won't fire on a garden — a garden's worth nothing to them burnt, and we'd rather you heard that from us than worked it out.",
        "A row turns when there's somebody on it and it's quiet enough to hear itself. Juno's brought hulls. We didn't vote on that either. They're loud, so they can't be where the question is — the question has to be able to hear itself, and a corvette at twenty-eight is two rows of nothing.",
        "There's a bell for all of this. Every row at once. It exists. Nobody has rung it, and I've had thirty years to. We'd rather come home without ringing it. We're saying \"rather\".",
      ],
    },
  ],
};

export const SEEDING_DEEP_FURROW_HEADER: MissionHeader = {
  id: 'seeding-deep-furrow',
  campaign: 'seeding',
  ordinal: 4,
  name: 'The Second Seeding — Deep Furrow',
  premise:
    'The bloom that proved the deep can be gardened is ten years old and one furrow wide. Today the plateaus carry the Kell seed down to it and plant the next one.',
  mapId: 'anholt-furrow',
  speaker: 'marr',
  spokenBy: 'Tidespeaker Ysolde Marr, on the lane at the cleft’s mouth, at 900 m',
  // The tide turns at 18:00 (docs/mission-deep-furrow.md §9), inside
  // campaign.md §10's 12–25. The first Commune mission played under the
  // layer, and the second to resolve to `anholt-furrow` when mission 5 lands.
  lengthBandS: [1020, 1140],
  orders: [
    {
      gloss:
        'Take the Sower down the middle to the garden, then alone onto the second furrow for 60 s, not silent: on bare rock it loses 4 hull a second and lasts 75 s.',
    },
    {
      gloss: 'Keep all 3 Harvesters afloat.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Spoken by Tidespeaker Ysolde Marr on the lane at the cleft's mouth, at
   * 900 m — docs/mission-deep-furrow.md §12, verbatim. Public for Tend's
   * reason and one of its own: a briefing that orders nobody to do anything
   * has nothing to give away, and this one states the sowing's sixty seconds,
   * the tender's seventy-five points of hull and the thing at the sill in
   * advance because §12's whole argument is that the arithmetic should be
   * agreed in daylight rather than done on the rock.
   */
  briefing: [
    "We're not going to tell you what to do down there. We couldn't if we wanted to, and past the layer we won't be able to hear whether you did.",
    "The garden's ten years old and one furrow wide. Sefa's people have tended it since the proof, whatever the plateaus were turning at the time, and it holds. We're saying \"holds\" the way we'd say it of a row: a hull of ours that isn't rated for that water sits on that ground and pays nothing for it, and the water over it takes sound the way the rows at home take it. Everything else at that depth is bare rock and carries like a trench. That's the whole of what a garden is, down there. It's the only kind of ground the plateaus have ever made.",
    "The second furrow wants sowing, and the seed is Kell seed, and it's aboard. Sixty seconds on the rock at the working figure, bow on, and not quiet — a sowing needs a hull that isn't still. Bare rock at that depth takes four points of hull a second off a tender, and a tender has seventy-five of them. We're saying both numbers here, in daylight, so nobody has to do the sum on the rock. Sixty and seventy-five. A hold that breaks starts again at nothing, and the hull doesn't.",
    "The cleft's the only way down and the walls have a schedule. Nothing on them moves for a quiet hull. They move for a loud one, and there's no quiet way down — a dive is the loudest thing we own short of the button. We'd rather the diving happened at the mouth, where there's room, and the rest was done slowly, down the middle. We're saying rather.",
    "There's something at the sill. It's been there since the letter, and we've never heard it, because from here nobody can. You will. It will have heard you first, and it won't do anything about it, and we'd like you to notice that it doesn't have to.",
    "The button's on the panel. We've never asked the deep anything. It's on the panel anyway.",
    "That's the last of what we can say from here. Past the layer the plateau can't hear the furrow and the furrow can't hear us, and that's the first time that has been true of anywhere we've sent people.",
  ],
};

export const SEEDING_IN_WRITING_HEADER: MissionHeader = {
  id: 'seeding-in-writing',
  campaign: 'seeding',
  ordinal: 5,
  name: 'The Second Seeding — In Writing',
  premise:
    'Three beds grown over the households, a dome that hears the whole garden, and a doorway held at the layer.',
  mapId: 'anholt-furrow',
  musterAt: { x: 1980, y: 2050 },
  speaker: 'marr',
  spokenBy:
    'Tidespeaker Ysolde Marr, on the lane at the cleft’s mouth, the tide the dome was heard',
  // The tide turns at 16:00 (docs/mission-in-writing.md §9), inside §10's
  // 12–25. The second mission to resolve to `anholt-furrow`, after
  // docs/mission-deep-furrow.md — §11's reuse, region for region.
  lengthBandS: [900, 1020],
  orders: [
    {
      gloss:
        "Bring the Harvesters, silent, into the last bed's ring and wait there until this line says the doorway to the Foot is empty.",
    },
    {
      gloss:
        "Get at least 1 Harvester to the Foot, waiting silent in the last bed's ring until the doorway is empty.",
    },
    {
      gloss:
        'How long any hull of yours has been classified: keep it under 30 s, silent on the north side of a standing bed until you go.',
      form: ObjectiveForm.Budget,
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss: 'Keep all 3 Corvettes afloat; their weapons are locked.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Spoken by Tidespeaker Ysolde Marr on the lane at the cleft's mouth, at
   * 900 m, to the watch going down to carry it — docs/mission-in-writing.md
   * §12, verbatim. Public for Tend's and Convocation's reason: a briefing that
   * orders nobody to do anything has nothing to give away, and this one names
   * the dome, the beds, the schedule they will go on and the number the
   * plateau agreed, because §12's whole argument is that the player should
   * meet none of them for the first time under a cohort.
   *
   * The one Commune briefing that quotes another register inside itself and
   * declines to answer it in kind: the Undermarshalcy's sentence of 205 is
   * carried here in the Undermarshalcy's own words, italics and all, and Marr
   * hands it back without conceding its frame — *it's theirs*.
   */
  briefing: [
    "We're not going to tell you what to do down there. We couldn't be heard if we tried, and we'd rather that stayed the arrangement even now.",
    "Nine years ago the Undermarshalcy wrote to us. We've had it read out once, so everyone's heard it, and we'll say it again here the way they said it, because it's theirs. \"What was proved at twenty-two hundred metres in the year 204 has been heard, and it is entered. A second seeding of the band will be attended as what it is, and answered as what it is. This is stated in writing because the plateaus keep none, so that it is kept somewhere.\" It's in Sefa's seed-store, on the dry shelf, next to the seed. That's the only answer we ever gave it, and we're not giving another today.",
    "There's a dome in the garden. The watch heard it built. It listens at the furrow the way the galleries listen at the Mouth, and the furrow is us. Three beds are grown over the households, and under a bed nobody hears anything and nobody is heard — theirs or ours, it's the same cloud. The beds won't last. We'd guess they'll go from the west, one at a time, on somebody's clock and not ours, and what's under a bed that's gone is at its own figure again.",
    "The cleft's the only road and the doorway's held. There's a stretch in the tide when it isn't. We'd like sixteen over the layer, and we're saying sixteen here, at the top, so that nobody at the bottom has to be the one who says a smaller number first.",
    "Juno went down with the families when the dome was heard. She brought three guns and they're struck, and that's hers, not a vote. Nothing is struck under a bed. We'd like that heard once, down there, so it's been said.",
  ],
};

export const SEEDING_RADICALS_HEADER: MissionHeader = {
  id: 'seeding-radicals',
  campaign: 'seeding',
  ordinal: 6,
  name: 'The Second Seeding — Radicals',
  premise:
    "The plateaus turned a second seeding. Nobody turned the rim, and nobody turned this week. Anholt's people are going anyway, through the drowned city, and Marr Plateau's guns are asked to go with them.",
  mapId: 'sorrowgate',
  speaker: 'marr',
  spokenBy:
    'Tidespeaker Ysolde Marr, from home, on the plateau channel, to the escort at the Upper Concourse',
  // The count is read at 15:00 (docs/mission-radicals.md §9), inside §10's
  // 12-25 — and the band is the document's own 840-960 s.
  lengthBandS: [840, 960],
  orders: [
    {
      gloss:
        'Let the barge Cruiser and all 3 Harvesters follow their own route to the far water, past everything that hunts: an order of yours takes them off it for 30 s.',
    },
    { gloss: 'At least 2 of the 4 column hulls in the far water, by their own route.' },
    {
      gloss:
        'Keep all 3 Corvettes afloat: firing or a ping can wake what hunts here, and it goes for the loudest hull it hears.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss: 'Keep all 4 column hulls afloat.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Spoken by Tidespeaker Ysolde Marr from home, on the plateau channel, to the
   * escort at the Upper Concourse — docs/mission-radicals.md §12, verbatim.
   *
   * Public for Tend's and Convocation's reason, and one of its own: this is the
   * only Commune briefing that names the thing it is not doing, and §4's whole
   * system — the column ordered by somebody else, countermandable for half a
   * minute at a time — is stated here in advance rather than met under
   * pressure. It withholds nothing the mission holds: the pack, the doorway,
   * the basin and the ping's three seconds are all in it.
   */
  briefing: [
    "We're not going to tell you what to do down there. We've said that at the top of every water we've sent people into, and this is the first time it's the reason you're going.",
    "Here's what the plateaus turned, so it's been said once by somebody who counted. A second seeding. Sefa's plateau turned it, and the terraces past hers turned it, and this one walked it and came back still turning, and the count's the plateaus' and not ours. Nobody turned the rim. Nobody turned this week.",
    "Sefa's people are going to the rim this week, through the drowned city and out over the basin, with the barge and the three tenders and thirty-three of ours aboard by household, and we're not stopping it. We'd like that heard the way it's meant: we're not saying we can't. We're saying we're not, and that's the thing we're not doing.",
    "The column will be told where to go by Sefa, on her clock, a leg a minute and again at the half, and it'll dive wherever the ground drops. You can tell it otherwise. It'll listen to you for half a minute and then it'll listen to her. That's not a fault in the arrangement. That's the arrangement, from the other side, and we thought you should hear it from us before you hear it from the barge.",
    "The city's as the spring left it — the arch is down, the lock's the way in, and the basin's awake. There's a pack off the Descent, there's something on either side of the door, and there's the one that answered in the spring, lying beside the water Sefa's drawn her lane through. The lane's drawn so the column at its own figures is under all of them, by a little. Everything Juno's brought is over them. That's what it's for.",
    "Juno's three are yours to spend, and so, this time, is the noise. The button's on the panel. It's three seconds, and three isn't four, and we'd like you to know that before the basin teaches it. We'd like four in the far water. We agreed four, and we agreed two, at the Concourse, in daylight, so that nobody has to be the person who says a smaller number in the basin.",
  ],
};

export const SEEDING_SECOND_SEEDING_HEADER: MissionHeader = {
  id: 'seeding-second-seeding',
  campaign: 'seeding',
  ordinal: 7,
  name: 'The Second Seeding — The Second Seeding',
  premise:
    "The plateaus were on the rim before anybody, under a bed, with the Kell seed and a garden's whole argument. Today the concern comes down loud to read six faces, and somebody has to plant.",
  mapId: 'mouth-rim',
  musterAt: { x: 1250, y: 3300 },
  speaker: 'anholt',
  spokenBy: 'Bloomwright Sefa Anholt, aboard the barge, under the bed, on the western lip',
  // The tide turns at 23:00 (docs/mission-second-seeding.md §9) — Prospect's
  // day plus one hour of the tide — and the band is the document's own
  // 1,320-1,440 s, inside §10's 12-25. The second mission to resolve to
  // `mouth-rim`, and the second of four once the rim week is built
  // (campaign.md §8).
  lengthBandS: [1320, 1440],
  orders: [
    {
      gloss:
        "Hold the Sower in the lip's ring for 60 s with Silent Running off: it is heard then, so choose an hour when few ears are near.",
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss: 'How long your hulls have been tracked exactly; keep it under 60 s.',
      form: ObjectiveForm.Budget,
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss: 'Hear the sound on the lip once: your 2 Light Scouts are near enough.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss: 'From T+20:30, send the 3 Corvettes to the middle of the sown lip.',
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Spoken by Bloomwright Sefa Anholt, aboard the barge, under the bed on the
   * western lip at 3,000 m — docs/mission-second-seeding.md §12, verbatim. The
   * first Commune briefing not spoken by Marr, because Marr cannot order
   * anyone and cannot be heard from eighty kilometres north and a layer up.
   *
   * Public for Tend's and Radicals' reason, and one of its own: it withholds
   * nothing the mission holds. The schedule the ears keep, the bed's
   * arithmetic, the ping's availability and the count of three are all stated
   * before the first order is given — and none of them is an instruction,
   * because the register cannot give one. *We're saying they walk*, and
   * *we're saying said*.
   */
  briefing: [
    "We're not going to tell you what to do down here. Ysolde would say that, and she can't be heard from where she is, so we're saying it for her, and we mean it a little less than she does.",
    "We were here first. Two of ours have been on the terraces since before the concern had ears on this water, and the rest of us have been under a bed on the western lip since the tide before last, with the Kell seed aboard, and we told nobody. Today everybody hears us. That was always going to be the day, and it isn't ours. It's the concern's: they come down loud this morning to read six faces on the terraces, the watch walks the lip while they do it, and the Order measures its crystal from wherever the Order stands. Tomorrow is somebody else's, and the day after that. We're planting on this one.",
    "The lip wants sowing. Sixty seconds, bow on, at the working figure, under the bed — and there are three navies on this rim with ears, and we're not going to tell you when. We're saying they walk. The watch comes west along the lip in the morning and goes home in the afternoon; the readers come to the western faces and go east. A bed takes most of a sound and all of a hearing, ours and theirs the same, and a sowing under it is eighteen on the loudest water in the Rift, which is a whisper from here and a name from a kilometre and a half.",
    "Nobody's hull pays for this water. The four of us are rated for it and so are the two on the terraces, and there has never been a seventh. Juno's people aren't: they're at the staging with their guns struck, and the staging is as deep as a gun of ours goes. Once the lip is a furrow it will hold a hull the deep never rated — that's the whole of what a garden is — and then it will hold them. They're not coming until the basin's awake, and it wakes when the concern leaves.",
    "The button's on the panel. The rim answers a ping before it should, the Directorate has never asked it anything, and neither have we. It's on the panel.",
    'Three of ours in the furrow when the tide turns is a garden. Fewer is a claim, and we said we\'d never make one. We\'re saying "said".',
  ],
};

export const ATTENDING_ATTENDANCE_HEADER: MissionHeader = {
  id: 'attending-attendance',
  campaign: 'attending',
  ordinal: 1,
  name: 'The Attending — Attendance',
  premise: 'A shift spent listening down the Ninth. Nothing arrives that can be fought.',
  mapId: 'attending-galleries',
  speaker: 'korrin',
  spokenBy:
    'Undermarshal Setha Korrin, at the opening of the watch, after the First Cantor’s formula',
  // The watch ends at 18:00 (docs/mission-attendance.md §9), inside §10's 12-25.
  lengthBandS: [1020, 1140],
  orders: [
    {
      gloss:
        'Hear at least 5 of the 9 arrivals from where your Submersibles began: each sounds for 20 s and counts once the contact log shows it with a bearing.',
    },
    {
      gloss:
        'Hear all 9 for a complete result: a voice in the water calls each arrival 60 s before it sounds, and says when the seats cannot hear it.',
    },
  ],
  /**
   * Undermarshal Korrin's assignment, after the First Cantor's formula —
   * docs/mission-attendance.md §12, verbatim. Public: it names the count, the
   * notice and the penalty for a sentence, and withholds the only thing the
   * Directorate withholds, which is what the return is.
   */
  briefing: [
    'The stalls are open. The cohorts are seated. Nothing is expected of the watch but sufficiency, and sufficiency is not a small thing to be expected of.',
    'The third watch of the cycle is assigned. It will be attended from the galleries, as it has been attended since 88 PC, and the record will receive it as one document with the two watches before it.',
    'Four hulls are given to the watch. They are seated, and they are not required to do anything. That is not a courtesy. The stalls are where the cohorts dream, and a hull under way in this water is a hull standing in front of somebody who is listening.',
    'The return will come up the Ninth nine times. Where it will be is not known before it is heard. It is heard sixty seconds before it arrives, which is the whole of the notice anyone has ever had. What is heard is entered. What is not heard is not entered, and the gap is entered too.',
    'It may be described. It may be measured. What the cohorts dream of it will be recorded as dreamt. It will not be said what it is. A log that says what it is, is amended, and the cohort that filed it is re-shifted.',
    'Five of nine is sufficiency. The Undermarshalcy does not round up.',
  ],
};

export const ATTENDING_THE_DOME_HEADER: MissionHeader = {
  id: 'attending-the-dome',
  campaign: 'attending',
  ordinal: 3,
  name: 'The Attending — The Dome',
  premise:
    "The Fourth is closed while the inquiry runs, and what enters it is counted. At the trench's foot the stalls put a sound into the water instead of taking one out.",
  mapId: 'fourth-foot',
  speaker: 'korrin',
  spokenBy:
    'Undermarshal Setha Korrin’s assignment, after First Cantor Vehl Ossary’s formula, in the order the rite fixes',
  // The whistle at 20:00 (docs/mission-the-dome.md §9), inside campaign.md
  // §10's 12–25 — and Baffle's twenty minutes to the second, because it is the
  // same tide from the counting side.
  lengthBandS: [1140, 1260],
  orders: [
    { gloss: 'Keep at least 3 of your 4 Submersibles afloat.', form: ObjectiveForm.Rule },
    {
      gloss:
        'Hear both sounds below the mouth; each counts once your contact log shows it with a bearing.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss: 'How long a Submersible has been tracked exactly; a ping or a volley fills it fast.',
      form: ObjectiveForm.Record,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Two voices at the opening, in the order the rite fixes — the First
   * Cantor's formula, then the Undermarshal's assignment
   * (docs/mission-the-dome.md §12, verbatim). Public for Attendance's and
   * Intake's reason: it names the count, the law, the lent array and the
   * button, and withholds the only thing the Directorate withholds, which is
   * what the water will do about any of them.
   *
   * The one Directorate briefing that hands a button over rather than sealing
   * one: §3's active sonar is aboard and live for the first time in the
   * campaign, and paragraph five says so in the register that may not
   * recommend.
   */
  briefing: [
    'The dome is open. The trench is attended. Nothing is expected of the picket but sufficiency, and sufficiency is not a small thing to be expected of.',
    'The Fourth is closed while the exchange inquiry is open, and has been closed for three tides. A relief convoy is at the north staging under a writ that has not been filed. It will enter the trench. What enters the trench is counted.',
    'Four hulls stand the two watches. They are seated where the watches have always been seated, and they are not required to move, or to remain. A watch that is stood into may engage: as four hulls gathered beforehand and not as two, and not silent, for a silent hull holds its fire. A watch that yields the water and counts has also attended, and the record does not grade the two. The convoy’s guns reach nine hundred metres, in depth as in distance, and they do not wait to hear what they reach.',
    'Six of the cohort are at the foot, under the dome, and are not the picket. The array is lent — the Cantorate lends its ears, and its ears are worth more to a cohort hull than to the hulls the Undermarshalcy has paid most for — and it is withdrawn while the picket is loud. That is written down. It has always been written down.',
    'The survey array is aboard and it is live. It is not sealed and it is not recommended. A transmission at the foot is a question put to water that has not been asked one, and what is in that water is not the Undermarshalcy’s to describe.',
    'What is heard is entered. What is not heard is not entered, and the gap is entered too.',
    'Three of four attend. The Undermarshalcy does not round up.',
  ],
  briefingVariants: [
    {
      scene: FOURTH_CLOSURE_CONVOY,
      briefing: [
        'The dome is open. The trench is attended. Nothing is expected of the picket but sufficiency, and sufficiency is not a small thing to be expected of.',
        'The Fourth is closed while the exchange inquiry is open, and has been closed for three tides. The closure has been heard from the convoy’s side: what enters is being counted, not threatened. A relief convoy is at the north staging under a writ that has not been filed. It will enter the trench. The count is entered from this side now; the convoy’s need and the closure are not entered as answers to one another.',
        'Four hulls stand the two watches. They are seated where the watches have always been seated, and they are not required to move, or to remain. A watch that is stood into may engage: as four hulls gathered beforehand and not as two, and not silent, for a silent hull holds its fire. A watch that yields the water and counts has also attended, and the record does not grade the two. The convoy’s guns reach nine hundred metres, in depth as in distance, and they do not wait to hear what they reach.',
        'Six of the cohort are at the foot, under the dome, and are not the picket. The array is lent — the Cantorate lends its ears, and its ears are worth more to a cohort hull than to the hulls the Undermarshalcy has paid most for — and it is withdrawn while the picket is loud. That is written down. It has always been written down.',
        'The survey array is aboard and it is live. It is not sealed and it is not recommended. A transmission at the foot is a question put to water that has not been asked one, and what is in that water is not the Undermarshalcy’s to describe.',
        'What is heard is entered. What is not heard is not entered, and the gap is entered too.',
        'Three of four attend. The Undermarshalcy does not round up.',
      ],
    },
  ],
};

export const ATTENDING_INTAKE_HEADER: MissionHeader = {
  id: 'attending-intake',
  campaign: 'attending',
  ordinal: 2,
  name: 'The Attending \u2014 Intake',
  premise:
    'The banding ground above Sufficiency, twelve hulls of one year, and a living that will not come to them.',
  mapId: 'banding-ground',
  speaker: 'korrin',
  spokenBy: 'Undermarshal Setha Korrin, at the muster',
  // The shift ends at 20:00 (docs/mission-intake.md \u00a79), inside \u00a710's 12\u201325.
  lengthBandS: [1140, 1260],
  orders: [
    {
      gloss:
        'Bank 245 Biomass from the animals on the walls, 2 km west and east: send Submersibles in threes, by attack-move, since one that only moves holds its fire.',
    },
    { gloss: 'Keep at least 9 of your 12 Submersibles afloat.', form: ObjectiveForm.Rule },
  ],
  /**
   * Undermarshal Korrin, assigning the band at the muster \u2014
   * docs/mission-intake.md \u00a712, verbatim. Public for Attendance's reason: it
   * names the band, the muster and the finding, and withholds the only thing
   * the Directorate withholds, which is what the ground will see.
   */
  briefing: [
    'Intake 11 is mustered. The year is at the top of the water it was made for, which is the customary place to find out whether that is true.',
    'Twelve hulls are given to the ground. The band is two hundred and forty-five, and it is rendered from what lives on the walls. What lives on the walls is quieter than the year is and hears better than the year does, and it will not come to you. The Directorate is not brought its living. The Directorate goes and gets it.',
    'Nine of twelve is a muster. The Undermarshalcy does not round up.',
    'At the close the ground files what it heard. It is not asked for a number. It is asked what it heard.',
  ],
};

export const ATTENDING_SHALLOW_HEADER: MissionHeader = {
  id: 'attending-shallow',
  campaign: 'attending',
  ordinal: 4,
  name: 'The Attending — Shallow',
  premise:
    'Marr has rung. The plateaus are turning a second seeding, garden by garden, and a cohort is on the Kell shoulder at three hundred and forty metres to hear which of them rings next.',
  mapId: 'kell-shoulder',
  musterAt: { x: 3525, y: 2240 },
  speaker: 'korrin',
  spokenBy: 'Undermarshal Setha Korrin, from Sufficiency, to a column she cannot join',
  // The tide turns at 19:00 (docs/mission-shallow.md §9), inside campaign.md
  // §10's 12–25 — and the band is the document's own 1,080–1,200 s.
  // Convocation's nineteen minutes, one tide earlier, chosen against the walk:
  // the strip is 2,302 m from the seat and the Holdfast's window is three
  // minutes in the middle of it.
  lengthBandS: [1080, 1200],
  orders: [
    {
      gloss:
        "Hear 5 of the 10 plateau sounds from the strip's west end and east end; each counts once your contact log shows it with a bearing.",
    },
    {
      gloss:
        "Have 6 of your 8 Choristers on the Kell Slope, the map's southern 500 m, at T+19:00, and leave them silent where they began until T+16:00.",
      form: ObjectiveForm.Close,
    },
    {
      gloss:
        'Have 2 of your 3 listeners, Submersibles and Cruiser, on the Kell Slope at T+19:00, and leave the Cruiser silent where it began until T+16:00.',
      form: ObjectiveForm.Close,
    },
    {
      gloss: 'How long your hulls have been classified: a dive fills it fast.',
      form: ObjectiveForm.Record,
      weight: ObjectiveWeight.Optional,
    },
    { gloss: "Hear 8 of the 10, the Holdfast's among them.", weight: ObjectiveWeight.Optional },
  ],
  /**
   * Undermarshal Setha Korrin, assigning from Sufficiency to a column she
   * cannot join — docs/mission-shallow.md §12, verbatim. There is no formula
   * at the opening for the second time in the campaign: the Cantorate does not
   * attend a shoulder.
   *
   * Public for Attendance's, Intake's and The Dome's reason, and one of its
   * own: this is the briefing that states the *penalty* rather than the
   * asset. Both halves of the shallow-water arithmetic — the fifth off the
   * way a hull moves and the fifteen in a hundred off what it is made of —
   * are read out before the first order is given, "so that nobody performs
   * the arithmetic for the first time while being asked for an asset number".
   * It withholds the only thing the Directorate withholds, which is what a
   * garden has decided.
   */
  briefing: [
    "A cohort of the Fourth is on the Kell shoulder at three hundred and forty metres. It went up the slope in the tide's dark and it is lying quiet, and it is above the line, and it has been above the line since before this was said.",
    'The shallows take a fifth of the way a hull moves and fifteen in a hundred of what it is made of. The fifteen is taken once, it is taken in twenty seconds, and it is not given back when the hull comes down. That is written where it has always been written and it is stated here so that nobody performs the arithmetic for the first time while being asked for an asset number.',
    'Marr rang off-tide. The plateaus are turning a second seeding, garden by garden, and what a garden decides about the deep is not sent to those below and never has been. It is heard, or it is not heard. It is at twelve, it is in kelp, and it is north of a corridor that is closed to everyone including the people who posted it.',
    "The Undermarshalcy is not present. It cannot be. What is entered will be entered by the stalls and read at the turn, and the reading will not be improved by anybody's having been there. Five of ten is sufficiency. The Undermarshalcy does not round up.",
    "The column is asked to be under the line at the tide's turn. It is not asked to be anywhere else.",
  ],
};

export const ATTENDING_TRENCH_AWAKENING_HEADER: MissionHeader = {
  id: 'attending-trench-awakening',
  campaign: 'attending',
  ordinal: 5,
  name: 'The Attending — Trench Awakening',
  premise:
    "The shallow band renders what the trench brings. This tide the trench is sounded, and what answers is the Drift's to decide.",
  mapId: 'shallow-band',
  speaker: 'korrin',
  spokenBy: 'Undermarshal Setha Korrin, at the band',
  // The close at 20:00 (docs/mission-trench-awakening.md §9), inside
  // campaign.md §10's 12–25, and the document's own advertised 1,140–1,260 s.
  // Not a conclusion: the tide does not end here (§8).
  lengthBandS: [1140, 1260],
  orders: [
    {
      gloss:
        'Bank 260 Biomass by hunting: the animals on the West Overhang and East Overhang hold up to 35 each, and what comes up the trench at T+10:00 up to 260.',
    },
    {
      gloss:
        'Keep at least 6 of the 8 hulls you began with afloat, not counting any you buy, and keep the Bastion standing: every hull goes down with it.',
      form: ObjectiveForm.Rule,
    },
    {
      gloss: 'Have 400 Biomass banked at once: what you spend on hulls is off the count.',
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Undermarshal Setha Korrin, assigning the band at the band —
   * docs/mission-trench-awakening.md §12, verbatim. There is no Cantorate
   * formula for the third time in the campaign: the Cantorate does not attend a
   * rendering row, and First Cantor Ossary is absent and unmentioned.
   *
   * Public for Attendance's, Intake's, The Dome's and Shallow's reason: it
   * names the band, the muster and the arithmetic that makes the band
   * unanswerable from the walls alone — two hundred and sixty against two
   * hundred and ten — and withholds the only thing the Directorate withholds,
   * which is what the trench will answer with. It is the first briefing in the
   * campaign that hands the player a yard, and it does not say what a yard is
   * for either.
   */
  briefing: [
    'The shallow band is at work. The First is sounded on this tide, and what the trench brings is rendered here, as it is rendered here on every tide, by the people who are posted here.',
    'Eight hulls are given to the row, and a plant, and a dome, and a grower. The band is two hundred and sixty. It is not rendered from the walls alone; the walls are two hundred and ten and the Undermarshalcy can add. What is short of it is what the trench answers with.',
    'Six of eight muster. The Undermarshalcy does not round up.',
    'What answers a sounding is not chosen. It is entered as what came.',
  ],
};

export const ATTENDING_CONCLAVE_HEADER: MissionHeader = {
  id: 'attending-conclave',
  campaign: 'attending',
  ordinal: 6,
  name: 'The Attending — Conclave',
  premise:
    'A calling is put at the head of the Ninth, and it is answered by who crosses the water between the terraces. The Cantorate does not cross.',
  mapId: 'upper-terraces',
  speaker: 'korrin',
  spokenBy: 'Undermarshal Setha Korrin’s calling, after First Cantor Vehl Ossary’s formula',
  // The cycle closes at 20:00 (docs/mission-conclave-attending.md §9), inside
  // campaign.md §10's 12–25 — and the band is the document's own 19:00–21:00.
  lengthBandS: [1140, 1260],
  orders: [
    {
      gloss:
        'Between T+17:00 and T+18:00 send the 12 Choristers to the axis, awake: 8 of your 16 hulls have to be inside it at T+20:00.',
      form: ObjectiveForm.Close,
    },
    { gloss: 'Keep at least 12 of your 16 hulls afloat.', form: ObjectiveForm.Rule },
    {
      gloss:
        'Hear 3 of the 6 cells: 2 are heard before anybody moves, and one Chorister sent to the south terrace hears the third.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'Keep every hull at SIG 25 or less: all 16 go silent at T+00:30. Awake and under way a Chorister reads 24, a Submersible 28, a dive 72.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Two voices at the opening, in the order the rite fixes — the First
   * Cantor's formula, then the Undermarshal's calling
   * (docs/mission-conclave-attending.md §12, verbatim). The Dome's
   * arrangement, one city higher: the formula is unchanged and unabridged
   * because there is no version of it for a conclave and Ossary does not make
   * one.
   *
   * Public for Attendance's, Intake's and The Dome's reason: it names the
   * roster, the order the galleries keep, the lent dome and the count, and
   * withholds the only thing the Directorate withholds — which here is what
   * the Cantorate will do, and nobody in the water is told that either. It is
   * also the one briefing in the campaign that states an obligation and then
   * refuses to give a reason for it, in as many words, which no other
   * register would think worth writing down.
   */
  briefing: [
    'The stalls are open. The cohorts are seated. Nothing is expected of the watch but sufficiency, and sufficiency is not a small thing to be expected of.',
    'A calling is put at the head of the Ninth. It is put because something is happening to the thing the cohorts attend, and the account is the watch’s own: a descent at seventy-two for three minutes, and transmissions at eighty against six charted faces, on the rim, entered by people who were there.',
    'Sixteen hulls are given to the calling. The order the galleries keep reaches this water, and it is twenty-five: a hull that listens is compliant and a hull under way is heard, and what is heard is entered. The dome is lent down for the length of the calling and stands where the galleries stand.',
    'A calling is answered by who crosses. The Cantorate is asked whether it will attend the calling of the assignment. It is not asked for a reason and it will not be given one.',
    'What is assigned descends when the cycle closes. Eight of sixteen is a column. The Undermarshalcy does not round up.',
  ],
};

export const CHORD_APTITUDE_HEADER: MissionHeader = {
  id: 'chord-aptitude',
  campaign: 'chord',
  ordinal: 1,
  name: 'The Second Chord \u2014 Aptitude',
  premise:
    "The Third's annual tuning. Six voices stand off the house, and a concern is coring in the middle of them.",
  mapId: 'outer-formations',
  speaker: 'vrey',
  spokenBy: 'Chapter-Master Halden Vrey, from the Third, at the top of the exercise',
  // The tuning closes at 16:00 (docs/mission-aptitude.md \u00a79), inside \u00a710's 12-25.
  lengthBandS: [900, 1020],
  orders: [
    {
      gloss:
        'Sound the 6 formations, each with the hull its ring is for: 20 s there, out of Silent Running.',
    },
    { gloss: 'Sound at least 4 of the 6 formations, the Drone among them.' },
    {
      gloss: 'Keep all 6 hulls afloat; they set out from the approach.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss:
        'Under 30 s classified in all, or the house calls you home and no more tones count. Show the survey your stern or flank, not your bow.',
      form: ObjectiveForm.Budget,
    },
  ],
  /**
   * Chapter-Master Vrey, setting the exercise \u2014 docs/mission-aptitude.md
   * \u00a712, verbatim. Public for Sorrowgate's reason: it names no hidden fact.
   * It states the survey, the two numbers the whole mission is played on, and
   * the manoeuvre they imply, because a Knight briefing that withheld the
   * arithmetic would be teaching by ambush, and this faction examines.
   */
  briefing: [
    'Good. You have all done this before, at nine, with your ears, and the only thing that has changed is the size of the instrument.',
    'Six voices stand off the house. You will put a tone into each and read what comes back. Twenty seconds, bow to the formation, and hold it \u2014 a tone you interrupt is a tone you have not played. The chapter has one measurement a year and this is the year.',
    'A concern is coring in the middle of it. They are within their own procedure and I will not be asking them to leave, because we have never written down that this water is ours and they have written down that it is not. You will therefore be courteous, which today means unheard.',
    'You are loud in front. You are not loud on the beam and you are very nearly nothing behind. Two numbers: fourteen hundred metres on the bow, seven-fifty on the beam. You may go west. You may not point west \u2014 go in a cadence, one bearing and then the other, and let them have your flank both times.',
    'Six of you. Six voices. I would like both of those numbers to be the same at the end as they are now, and if I have to choose between them, I have chosen.',
  ],
};

export const CHORD_STANDING_WAVE_HEADER: MissionHeader = {
  id: 'chord-standing-wave',
  campaign: 'chord',
  ordinal: 2,
  name: 'The Second Chord \u2014 Standing Wave',
  premise:
    'A works order from the Ninth: two nodes, either wall of the Fifth, and the interval between them. Then be north of it.',
  mapId: 'the-fifth',
  speaker: 'sull',
  spokenBy: 'Choirmaster Ivane Sull, from the Ninth, at the top of the works',
  // The close at 18:00 (docs/mission-standing-wave.md §9), inside campaign.md
  // §10's 12–25 and at the long end deliberately: two 150-second
  // commissionings and a twelve-and-a-half-minute stipend do not fit in
  // fourteen, and a mission whose economy is a clock has to be long enough for
  // the clock to matter.
  lengthBandS: [1020, 1140],
  orders: [
    {
      gloss:
        'Send a hull to each ring, the West Wall and the East Wall, and place a Sounding Spire in both by T+15:20: a site needs a hull within 400 m.',
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss:
        'Have all 6 hulls in the North Gallery with the line up, for 30 s: then the Fifth is read, and the mission is over.',
      form: ObjectiveForm.Close,
    },
    {
      gloss: 'Keep all 6 hulls afloat: the line harms your own as well.',
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'Once two are placed, a 3rd Sounding Spire needs 750 nodules, at T+12:00, and one hull out of the North Gallery until you have placed it.',
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Choirmaster Ivane Sull, setting the works — docs/mission-standing-wave.md
   * §12, verbatim. Public for Aptitude's reason: it names no hidden fact. It
   * specifies the weapon's symmetry as a *feature*, prices the third node in
   * minutes of stipend, and says out loud that the line does not know whose
   * hulls are in it — because a Knight briefing that withheld the arithmetic
   * would be teaching by ambush, and this faction examines.
   */
  briefing: [
    'The Fifth has been a road for a hundred and forty years because we never wrote down that it was ours. I am not going to write it down now. I am going to make it a poor road.',
    'Two nodes, either wall, and the interval between them. You know what that does. It is worth saying the whole of what it does rather than the flattering half: the line does not know whose hulls are in it, and the water inside it will carry you exactly as far as it carries them. That is not a defect I am asking you to tolerate. It is the specification. A door that only shuts one way is not a door, it is a preference, and a preference is the sort of thing an Order talks itself out of at three in the morning eleven years from now.',
    'So: build it, and then be north of it. Both halves. If you bring me a closed Fifth and four hulls I will thank you and I will mean it and I will also have to explain the arithmetic to the Third, and Halden will be courteous about it, which is worse.',
    'You have the stipend and the stipend does not hurry. Two voices are paid for. A third is twelve and a half minutes, and I would rather you spent them than spent the Fifth.',
  ],
};

export const ATTENDING_FIRST_ARRIVAL_HEADER: MissionHeader = {
  id: 'attending-first-arrival',
  campaign: 'attending',
  ordinal: 7,
  name: 'The Attending — First Arrival',
  premise:
    'The rim, the tide after the concern’s survey went home. The slowest hulls in the Rift are on it before the armies, and the returns on the lip are still there to be entered.',
  mapId: 'mouth-rim',
  musterAt: { x: 5540, y: 3400 },
  speaker: 'korrin',
  spokenBy:
    'Undermarshal Setha Korrin, from Sufficiency, on the channel the column carries down the Ninth',
  // The tide turns at 21:00 (docs/mission-first-arrival.md §9), inside
  // campaign.md §10's 12–25 — and the band is the document's own 1,200–1,320 s.
  // Twenty-one minutes, the longest tide the campaign authors, because the
  // walk west is four minutes of it and the count is taken on ground the
  // column has stood on for eighteen.
  lengthBandS: [1200, 1320],
  orders: [
    {
      gloss:
        'Have 8 of your 12 Choristers on the terraces, anywhere on them, when the mission closes at T+21:00.',
      form: ObjectiveForm.Close,
    },
    { gloss: 'Keep at least 4 of your 6 Submersibles afloat.', form: ObjectiveForm.Rule },
    {
      gloss: 'Hear both sounds on the lip; each counts once it has a bearing.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'Stay silent, and move 500 m along the terraces from whoever comes close: keep your hulls under 60 s classified.',
      form: ObjectiveForm.Budget,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Undermarshal Setha Korrin, assigning the rim from Sufficiency —
   * docs/mission-first-arrival.md §12, verbatim. There is no formula at the
   * opening for the fourth time in the campaign: the Cantorate does not attend
   * a rim, and the First Cantor is not on the channel until the close.
   *
   * Public for Attendance's, Intake's, The Dome's, Shallow's and Conclave's
   * reason, and one of its own: this is the briefing that hands the record
   * over rather than the button. Paragraph two is the whole of what the watch
   * filed on the concern's tide — the descent, the six soundings and the bed —
   * given to the column before the first order, "because a column that is not
   * told what its own record holds is a column being asked to find it twice",
   * which is the system this mission teaches stated as an act rather than as a
   * rule. Paragraph four seals the array with the reason written on the lock,
   * and it is the last thing the campaign does with the instrument it spent
   * three missions arguing about. It withholds the only thing the Directorate
   * withholds, which is what the rim is.
   */
  briefing: [
    'The rim is assigned. It has been attended for two centuries from the water it is attended from, and this tide it is attended from the ground it is attended over, which is a difference of posture and not of doctrine.',
    'What the watch heard on the concern’s tide is given to the column, because a column that is not told what its own record holds is a column being asked to find it twice. A descent at seventy-two for three minutes. Transmissions at eighty against six charted faces, in an account that is not theirs. And a bed on the western lip, entered as a bed. The account went up the Ninth as well, which is why the column left a tide early and walked.',
    'Eighteen hulls are given to the rim. Twelve are the cohort and six attend the lip, and the dome is stood where the column stopped, because a dome is not carried and there was nothing on the rim to carry it to.',
    'The rim is held by standing on it. Six faces are charted on the terraces and the cohort is spread two to a face. Nothing is raised and nothing is put into the water: the arrays are aboard, they are live, and they are not used. The rim is attended. It is not asked.',
    'Nothing has stood into the watch. That is the law of these tides and it is entered as the law of these tides, and it is entered again at the count, whatever the tides have done with it by then.',
    'What is heard is entered. What is not heard is not entered, and the gap is entered too.',
    'Eight of twelve is a hold. The Undermarshalcy does not round up.',
  ],
};

/** The Order's six hulls by cadre id, as docs/mission-nineteen.md §8 names and counts them. */
export const CHORD_CADRE = ['voice', 'first', 'second', 'third', 'fourth', 'fifth'] as const;

/**
 * docs/mission-nineteen.md §12, "Plain lines when an earlier run has kept a
 * hull", by row id: opened again, the mission seats what an earlier run left.
 */
export const NINETEEN_SPENT_GLOSSES = {
  'the-nineteen': [
    {
      spent: CHORD_CADRE,
      gloss:
        'This mission can only end lost: all six hulls were lost in an earlier run of Nineteen, so none sails to play a tone over the Rest.',
    },
    // Whoever is gone took tones nobody else can play, so one sentence serves
    // any loss and the six rows under it say who.
    ...CHORD_CADRE.map((hull) => ({
      spent: [hull],
      gloss:
        'Not all 19 can be played: a hull lost in an earlier run took its names. Play the others over the Rest, each with the hull its ring is for: 20 s, not silent.',
    })),
  ],
  'the-voice-answers': [
    {
      spent: ['voice'],
      gloss:
        'The Voice, your Cruiser, was lost in an earlier run of Nineteen and does not sail; nothing here brings it back.',
    },
  ],
  'first-answers': [
    {
      spent: ['first'],
      gloss:
        'The First was lost in an earlier run of Nineteen and does not sail; nothing here brings it back.',
    },
  ],
  'second-answers': [
    {
      spent: ['second'],
      gloss:
        'The Second was lost in an earlier run of Nineteen and does not sail; nothing here brings it back.',
    },
  ],
  'third-answers': [
    {
      spent: ['third'],
      gloss:
        'The Third was lost in an earlier run of Nineteen and does not sail; nothing here brings it back.',
    },
  ],
  'fourth-answers': [
    {
      spent: ['fourth'],
      gloss:
        'The Fourth was lost in an earlier run of Nineteen and does not sail; nothing here brings it back.',
    },
  ],
  'fifth-answers': [
    {
      spent: ['fifth'],
      gloss:
        'The Fifth was lost in an earlier run of Nineteen and does not sail; nothing here brings it back.',
    },
  ],
} satisfies Record<string, readonly SpentGloss[]>;

export const CHORD_NINETEEN_HEADER: MissionHeader = {
  id: 'chord-nineteen',
  campaign: 'chord',
  ordinal: 3,
  name: 'The Second Chord \u2014 Nineteen',
  premise:
    'The Order goes back to the trench where it lost nineteen, to play nineteen intervals over ground it cannot reach.',
  mapId: 'the-rest',
  speaker: 'sull',
  spokenBy: 'Choirmaster Ivane Sull, from the Ninth, to the party at the Head',
  // The committal closes at 18:00 (docs/mission-nineteen.md §9), inside §10's
  // 12–25 — at the long end, because nineteen twenty-second holds are three
  // hundred and eighty seconds of standing still before a metre of transit is
  // paid for.
  lengthBandS: [1020, 1140],
  orders: [
    {
      gloss:
        'Play the 19 names over the Rest, each with the hull its ring is for: 20 s there, out of Silent Running.',
      spentGlosses: NINETEEN_SPENT_GLOSSES['the-nineteen'],
    },
    {
      gloss: 'Keep your Cruiser afloat; a hull lost here is lost for the rest of the campaign.',
      spentGlosses: NINETEEN_SPENT_GLOSSES['the-voice-answers'],
      form: ObjectiveForm.Rule,
      inRoll: true,
    },
    {
      gloss:
        'Keep the First, one of your Corvettes, afloat; a hull lost here is lost for the campaign.',
      spentGlosses: NINETEEN_SPENT_GLOSSES['first-answers'],
      form: ObjectiveForm.Rule,
      inRoll: true,
    },
    {
      gloss:
        'Keep the Second, one of your Corvettes, afloat; a hull lost here is lost for the campaign.',
      spentGlosses: NINETEEN_SPENT_GLOSSES['second-answers'],
      form: ObjectiveForm.Rule,
      inRoll: true,
    },
    {
      gloss:
        'Keep the Third, one of your Corvettes, afloat; a hull lost here is lost for the campaign.',
      spentGlosses: NINETEEN_SPENT_GLOSSES['third-answers'],
      form: ObjectiveForm.Rule,
      inRoll: true,
    },
    {
      gloss:
        'Keep the Fourth, one of your Corvettes, afloat; a hull lost here is lost for the campaign.',
      spentGlosses: NINETEEN_SPENT_GLOSSES['fourth-answers'],
      form: ObjectiveForm.Rule,
      inRoll: true,
    },
    {
      gloss:
        'Keep the Fifth, one of your Corvettes, afloat; a hull lost here is lost for the campaign.',
      spentGlosses: NINETEEN_SPENT_GLOSSES['fifth-answers'],
      form: ObjectiveForm.Rule,
      inRoll: true,
    },
    {
      gloss:
        'Under 60 s classified in all, or whoever hears it enters whose committal this was. A hull is loudest over the bow, and quietest over the stern.',
      form: ObjectiveForm.Budget,
      weight: ObjectiveWeight.Optional,
    },
  ],
  roll: {
    all: {
      text: 'Six answer the count.',
      gloss: 'Keep all 6 hulls afloat: one lost here is lost for the rest of the campaign.',
    },
    some: {
      text: 'The others answer the count.',
      gloss: 'Keep the others afloat: a hull lost here is lost for the rest of the campaign.',
    },
  },
  /**
   * Choirmaster Ivane Sull, the committal order — docs/mission-nineteen.md §12,
   * verbatim. Public for Aptitude's reason: it names no hidden fact. It states
   * an arithmetic that cannot be improved and declines to soften it, because a
   * Knight briefing that withheld the numbers would be teaching by ambush and
   * this faction examines.
   *
   * Paragraph four is docs/mission-tolerance.md §12's rule borrowed for a wall:
   * the reach, the tier and the stand-off in metres, stated so that nobody
   * performs that arithmetic for the first time underneath one. Paragraph five
   * is campaign.md §10's mission-3 handover of the ping — priced and not fenced,
   * a paragraph spent teaching the party what the button *means* before
   * allowing them to press it.
   */
  briefing: [
    'The Order has nineteen unentered. It has had nineteen unentered for three years and I have signed the reason twice, in the same words both times: nobody could go down and get them, and a committal is played over the body. The words were true. I am not signing them again.',
    'The floor is at two thousand one hundred and fifty metres and you are rated to eighteen hundred. That does not improve on the way down and I am not going to let anybody hear me suggest it might. You will play from seventeen fifty, which is the last fifty metres of your own rating, over water you may not enter, four hundred metres above the ground the names are on and more than that at the eastern end. It is the nearest the Order has stood to them since the raids and it is as near as we get.',
    'Nineteen intervals. Four hundred metres, bow to the ground, twenty seconds at the eightieth, and a tone you interrupt is a tone you have not played. Each one is a name. Where a name repeats, the interval repeats, and you will play it again — the interval belongs to the name and the count belongs to the house, and I would rather be told at the close that you played the same tone four times than that somebody was efficient about it.',
    'The walls are theirs. Something lives on both of them, at three, and it works at seventeen hundred, which is fifty metres above where you will be standing. You will not hear it until you are inside a classification of it; it strikes at five hundred metres in three dimensions, which from your depth is four hundred and ninety-seven across the ground. It does not come to you and it does not answer a noise made a kilometre away. It answers being stood next to. Stand off your marks and play from behind them: the stands are charted, down the middle of the trench, each under the name it is for. The chapter would rather have eighteen entered than a fifth hull.',
    'And you are carrying the survey array, and I have not struck it. I would rather you knew what it was before you pressed it. It is the one emission this Order owns that has no bow. It will hand you nine hundred metres of wall, exactly, for three seconds, and for those three seconds you are the loudest thing within fourteen hundred and thirty-four metres. The walls will not walk to you for that. Whatever is already beside you will answer it at once, and whatever is in the deep end and has been listening will start. It is not discourteous to use it. It is discourteous to use it without having decided to.',
    'Six of you. I will read the count at the close and I will read it hull by hull, because that is the count I actually have.',
  ],
};

/**
 * docs/mission-conclave-chord.md §12, "Plain lines when Nineteen has kept a
 * hull": the one row the mission opens with that has any. The ceiling and the
 * six voices come at 13:30, so theirs are in the mission's literal and not here,
 * where the client would hold them from the start.
 */
export const CONCLAVE_SPENT_GLOSSES = {
  'the-rest': [
    {
      spent: CHORD_CADRE,
      gloss:
        'This mission can only end lost: all six of your hulls were lost in Nineteen, so none can be inside a ring at T+14:00.',
    },
    // Nobody is left to break the row, and it says what it asks all the same: that nothing can
    // play the tone reads as a failure on its own (docs/ui-ux.md §10.5).
    {
      spent: ['voice'],
      gloss:
        'The tone must not play before T+14:30, and nothing can play it: the Voice, your Cruiser, was lost in Nineteen, and no other hull can.',
    },
  ],
} as const satisfies Record<string, readonly SpentGloss[]>;

export const CHORD_CONCLAVE_HEADER: MissionHeader = {
  id: 'chord-conclave',
  campaign: 'chord',
  ordinal: 4,
  name: 'The Second Chord — Conclave',
  premise:
    "A concern comes to core the Third's outer formations on the tide of an appointed interval, and the Chapter-Master with the standing to call the Order together does not.",
  mapId: 'outer-formations',
  speaker: 'vrey',
  spokenBy: 'Chapter-Master Halden Vrey, from the Third, at the top of the interval',
  // The interval is at 14:00 and lasts thirty seconds, and the tide ends with it
  // (docs/mission-conclave-chord.md §9) — 870 s, inside campaign.md §10's 12–25, and the
  // document's own advertised 840–900 s.
  lengthBandS: [840, 900],
  orders: [
    {
      gloss:
        'Have one hull inside the Descant ring between T+14:00 and the close at T+14:30. No gun comes near it.',
      spentGlosses: [
        {
          spent: CHORD_CADRE,
          gloss:
            'No hull sails to be inside the Descant ring at T+14:00: all six were lost in Nineteen.',
        },
      ],
      inRoll: true,
    },
    {
      gloss:
        'Have one hull inside the Tenor ring between T+14:00 and the close at T+14:30. No gun comes near it.',
      spentGlosses: [
        {
          spent: CHORD_CADRE,
          gloss:
            'No hull sails to be inside the Tenor ring at T+14:00: all six were lost in Nineteen.',
        },
      ],
      inRoll: true,
    },
    {
      gloss:
        'Have one hull inside the Treble ring between T+14:00 and the close at T+14:30. No gun comes near it.',
      spentGlosses: [
        {
          spent: CHORD_CADRE,
          gloss:
            'No hull sails to be inside the Treble ring at T+14:00: all six were lost in Nineteen.',
        },
      ],
      inRoll: true,
    },
    {
      gloss:
        'Have one hull inside the Alto ring between T+14:00 and the close at T+14:30. The column stands on it from T+10:45.',
      spentGlosses: [
        {
          spent: CHORD_CADRE,
          gloss:
            'No hull sails to be inside the Alto ring at T+14:00: all six were lost in Nineteen.',
        },
      ],
      inRoll: true,
    },
    {
      gloss:
        'Have one hull inside the Bass ring between T+14:00 and the close at T+14:30. The column is on it until T+05:45, and not after.',
      spentGlosses: [
        {
          spent: CHORD_CADRE,
          gloss:
            'No hull sails to be inside the Bass ring at T+14:00: all six were lost in Nineteen.',
        },
      ],
      inRoll: true,
    },
    {
      gloss:
        'Have one hull inside the Drone ring between T+14:00 and the close at T+14:30. Guns stand over it: one pass counts. A hull lost here is back next mission.',
      spentGlosses: [
        {
          spent: CHORD_CADRE,
          gloss:
            'This mission can only end lost: it takes a hull inside the Drone ring at T+14:00, and all six were lost in Nineteen.',
        },
      ],
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss:
        'Once in its ring, keep the Voice, your Cruiser, in Silent Running until T+14:30: awake 20 s within 400 m of a voice and facing it, it plays the tone.',
      spentGlosses: CONCLAVE_SPENT_GLOSSES['the-rest'],
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss: 'How long your hulls have been classified; at 30 s the survey files a contact.',
      form: ObjectiveForm.Record,
      weight: ObjectiveWeight.Optional,
    },
  ],
  roll: {
    open: {
      text: 'Five voices, and at fourteen one of you at each.',
      gloss:
        'Between T+14:00 and the close at T+14:30 have one hull inside each of five rings: Descant, Tenor, Treble, Alto and Bass.',
      spentGlosses: [
        {
          spent: CHORD_CADRE,
          gloss: 'No hull sails to stand any of the voices: all six were lost in Nineteen.',
        },
      ],
    },
    all: {
      text: 'Six voices are stood.',
      gloss: 'All six are done, and the hulls in their rings are free to go.',
    },
    some: {
      text: 'The others are stood.',
      gloss: 'Those rings are done, and the hulls in them are free to go.',
    },
  },
  /**
   * Chapter-Master Halden Vrey, setting the interval —
   * docs/mission-conclave-chord.md §12, verbatim.
   *
   * Public, and the third mission campaign.md §2 rule 4 promises is the one
   * where that decision has to be argued rather than assumed. Sorrowgate and
   * Thin Water withhold because naming the shape would give the mission away;
   * here the shape *is* the briefing. Vrey states the column's hull total, both
   * damage figures and the three hundred and fifty metres of gun he is short,
   * says "You will not win it. You are not being asked to." out loud, and then
   * asks for six hulls at six points under a ceiling with the loudest thing
   * they own left alone. There is nothing left to withhold: an interval is
   * appointed in advance by construction, and a Knight briefing that hid the
   * arithmetic would be teaching by ambush in the one faction that examines.
   */
  briefing: [
    'Good. You have stood this ground before and you stood it quiet, and the only thing that has changed is what is standing on it.',
    'The interval is at fourteen. It is the Third’s, it is appointed, and the Order will be listening at it, because that is the whole of what an interval is. What the other eight houses will hear from this house at fourteen is nothing. I would like you to understand that the nothing is the instruction.',
    'A concern has filed the outer Fields as a coring field and is working them under a Board order. They are within their own procedure and I will not be asking them to leave; we have never written down that this water is ours, and they have now written down that it is theirs. Their column is two Cruisers and five Corvettes by the middle of the tide: four thousand five hundred of hull against your three thousand three hundred, two hundred and twenty-eight a second against your hundred and seventy-nine, and a gun that reaches three hundred and fifty metres further than yours. I have done that arithmetic in front of you so that nobody performs it for the first time at fourteen. You will not win it. You are not being asked to.',
    'Six voices stand off the house. At fourteen I want one of you at each of them, under twenty-eight, and I want the tone on the Voice’s hull left exactly where it is. A tone at a voice on the tide of an appointed interval is a stroke on the carriage. The houses will hear it as the Third calling and it will be entered in my name, and I will not be entering a correction, because a correction is a discussion. Torpedoes are struck for the interval — nothing is launched on the tide of one — and nothing is raised, either.',
    'Six of you. Six voices. I said that to a party on this ground a season ago and the two numbers were a courtesy to each other; today they are one number, because a hull you lose out there is a voice the Third cannot stand at fourteen. I will be in the chord. You will not hear me there, which is the point of a chord. Stand the voices.',
  ],
};

/**
 * docs/mission-the-three.md §12, "Plain lines when Nineteen has kept a hull",
 * by row id. The room wants any one escort, so it has a line only for the party
 * with none, and then neither sound can be heard either.
 */
export const THE_THREE_SPENT_GLOSSES = {
  'the-room': [
    {
      spent: ['voice', 'first', 'second'],
      gloss:
        'Your tender cannot reach the sealed room: it moves only with an escort within 600 m, and the Voice, First and Second were all lost in Nineteen.',
    },
  ],
  'the-hush': [
    {
      spent: ['voice', 'first', 'second'],
      gloss:
        'Nothing to keep silent: the Voice, First and Second, your escort, were all lost in Nineteen, and the 12:00 count excludes the tender.',
    },
    {
      spent: ['voice', 'first'],
      gloss:
        'Keep the Second, your one escort, in Silent Running at SIG 8 or less; the 12:00 count excludes the tender. The Voice and First were lost in Nineteen.',
    },
    {
      spent: ['voice', 'second'],
      gloss:
        'Keep the First, your one escort, in Silent Running at SIG 8 or less; the 12:00 count excludes the tender. The Voice and Second were lost in Nineteen.',
    },
    {
      spent: ['first', 'second'],
      gloss:
        'Keep the Voice, your one escort, in Silent Running at SIG 8 or less; the 12:00 count excludes the tender. The First and Second were lost in Nineteen.',
    },
    {
      spent: ['voice'],
      gloss:
        'Keep the First and Second in Silent Running at SIG 8 or less; the 12:00 count excludes the tender. The Voice, your other escort, was lost in Nineteen.',
    },
    {
      spent: ['first'],
      gloss:
        'Keep the Voice and Second in Silent Running at SIG 8 or less; the 12:00 count excludes the tender. The First, your other escort, was lost in Nineteen.',
    },
    {
      spent: ['second'],
      gloss:
        'Keep the Voice and First in Silent Running at SIG 8 or less; the 12:00 count excludes the tender. The Second, your other escort, was lost in Nineteen.',
    },
  ],
  'the-house-hears': [
    {
      spent: ['voice', 'first', 'second'],
      gloss:
        'Your tender cannot go near enough to hear either sound: it moves only with an escort, and the Voice, First and Second were all lost in Nineteen.',
    },
  ],
} as const satisfies Record<string, readonly SpentGloss[]>;

export const CHORD_THE_THREE_HEADER: MissionHeader = {
  id: 'chord-the-three',
  campaign: 'chord',
  ordinal: 5,
  name: 'The Second Chord — The Three',
  premise:
    'Twelve minutes at 2,900 m: the Choirmaster is taken to the First, where the Chord still stands and three people who have not spoken since 178 PC are still writing.',
  mapId: 'the-first',
  speaker: 'sull',
  spokenBy: 'Choirmaster Ivane Sull, aboard her own hull, at the foot of the Fields',
  // The tide ends at 12:00 exactly (docs/mission-the-three.md §9), which is
  // both the floor of campaign.md §10's 12–25 and `MISSION.LENGTH_MIN_S` — the
  // shortest mission in the bible, deliberately, and the band test admits the
  // boundary (`closesAtS >= low`). The document advertises [720, 780].
  lengthBandS: [720, 780],
  orders: [
    {
      gloss:
        'Keep an escort within 600 m of your tender so it can reach the sealed room at 2,900 m.',
      spentGlosses: THE_THREE_SPENT_GLOSSES['the-room'],
    },
    {
      gloss:
        'Keep the three escort hulls in Silent Running at SIG 8 or less; the 12:00 count excludes the tender.',
      spentGlosses: THE_THREE_SPENT_GLOSSES['the-hush'],
      form: ObjectiveForm.Rule,
    },
    {
      gloss:
        'Hear both sounds in the house; each counts once your contact log shows it with a bearing.',
      spentGlosses: THE_THREE_SPENT_GLOSSES['the-house-hears'],
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Choirmaster Ivane Sull, aboard her own hull at the foot of the Fields —
   * docs/mission-the-three.md §12, verbatim, and the first Knight briefing in
   * the campaign spoken from inside the party rather than from a house.
   *
   * Public for Aptitude's and Nineteen's reason: it names no hidden fact. It
   * states the four roofs, the dive's seventy-two, the mode it wants held for
   * eight minutes and the six hundred metres of the hold, because a Knight
   * briefing that withheld the arithmetic would be teaching by ambush and this
   * faction examines.
   *
   * Paragraph two is the Order's crystal ledger, stated **once**, here — four
   * certificates at sixty of Resonance, two hundred and forty of the Ninth's
   * six hundred, three hundred and sixty left, and three hundred and sixty is
   * three Spires and not a fourth (§3). docs/mission-rim-deposits.md and
   * docs/mission-second-chord.md both cite that paragraph and neither restates
   * it, so the figures here are load-bearing for two other missions.
   */
  briefing: [
    'This is the Choirmaster. I am in the water with you, which is new, and I would rather it were not remarked upon beyond that.',
    'We are going to the First. Four hulls: mine, and three ears. The certificates were cut this morning — sixty of Resonance a hull, four hulls, two hundred and forty of the six hundred the Ninth holds. What is left is three hundred and sixty, and three hundred and sixty is three Spires and not a fourth. I am telling you the whole of that arithmetic once, here, in quiet water, because the alternative is that you learn it in pieces later in the season when it is shorter.',
    'The approach is roofed at twenty-six hundred and the chord at twenty-seven. You dive when I dive and nobody enters the chord above twenty-seven. A dive is seventy-two for eight seconds and the house will hear it; that is not a fault of yours, it is the physics of arriving, and a house is owed the courtesy of knowing who has come.',
    'In the chord you will run silent. Three to eight. This Order has been told twice that the button is a bad trade and both times it was correct, and today it is not: a hull under way in a chord is a shove, and a shove in this house is entered as the time it happened. I will not be running silent. I am the one thing in this water the house is entitled to hear.',
    'Nothing aboard is armed. Nothing in the First is armed and nothing in it is aimed but the Chord, and the Chord will not be sounded today by anybody, myself included. There will be no ping.',
    'I will be in the room for six or seven minutes. Keep one of you inside six hundred metres of my hull, because my hull does not move without ears, and that is the arrangement rather than a compliment. What I read there is mine. You will not be told it, the chapter will not be told it, and I will come out and say one sentence that gives nothing away, and I would ask you to enter that sentence and nothing else from that room.',
    'Twelve minutes. Nothing in this house is broken, and every person in it is being cared for properly. I would like you to notice, somewhere in the twelve, that neither of those is the same word as safe. Dive at two.',
  ],
};

/**
 * docs/mission-rim-deposits.md §12, "Plain lines when Nineteen has kept a
 * hull", by row id. Shared by the header's orders and the backend's literal,
 * so there is one copy of each sentence.
 */
export const RIM_DEPOSITS_SPENT_GLOSSES = {
  'the-chord': [
    {
      spent: ['first', 'second', 'third'],
      gloss:
        'This mission can only end lost: it takes 2 loaded cutters above the Staging line, and the First, Second and Third were all lost in Nineteen.',
    },
    {
      spent: ['first', 'second'],
      gloss:
        'This mission can only end lost: it takes 2 loaded cutters above the Staging line, and only the Third sails; the First and Second were lost in Nineteen.',
    },
    {
      spent: ['first', 'third'],
      gloss:
        'This mission can only end lost: it takes 2 loaded cutters above the Staging line, and only the Second sails; the First and Third were lost in Nineteen.',
    },
    {
      spent: ['second', 'third'],
      gloss:
        'This mission can only end lost: it takes 2 loaded cutters above the Staging line, and only the First sails; the Second and Third were lost in Nineteen.',
    },
    {
      spent: ['first'],
      gloss:
        'The First was lost in Nineteen: bring both the Second and Third, your cutter Corvettes, loaded above the Staging line; each cuts its own face, 240 s a load.',
    },
    {
      spent: ['second'],
      gloss:
        'The Second was lost in Nineteen: bring both the First and Third, your cutter Corvettes, loaded above the Staging line; each cuts its own face, 240 s a load.',
    },
    {
      spent: ['third'],
      gloss:
        'The Third was lost in Nineteen: bring both the First and Second, your cutter Corvettes, loaded above the Staging line; each cuts its own face, 240 s a load.',
    },
  ],
  'load-one-home': [
    {
      spent: ['first'],
      gloss:
        'No first load from the western face of the faces reaches the Staging line: the First was lost in Nineteen.',
    },
  ],
  'load-two-home': [
    {
      spent: ['first'],
      gloss: 'No second load from the western face: the First was lost in Nineteen.',
    },
  ],
  'load-three-home': [
    {
      spent: ['second'],
      gloss: 'No first load from the middle face: the Second was lost in Nineteen.',
    },
  ],
  'load-four-home': [
    {
      spent: ['second'],
      gloss: 'No second load from the middle face: the Second was lost in Nineteen.',
    },
  ],
  'load-five-home': [
    {
      spent: ['third'],
      gloss: 'No load from the eastern face: the Third was lost in Nineteen.',
    },
  ],
  'the-cutters': [
    {
      spent: ['first', 'second', 'third'],
      gloss: 'No cutter sails: the First, Second and Third were lost in Nineteen.',
    },
    {
      spent: ['first', 'second'],
      gloss: 'Keep the Third afloat; the First and Second were lost in Nineteen.',
    },
    {
      spent: ['first', 'third'],
      gloss: 'Keep the Second afloat; the First and Third were lost in Nineteen.',
    },
    {
      spent: ['second', 'third'],
      gloss: 'Keep the First afloat; the Second and Third were lost in Nineteen.',
    },
    {
      spent: ['first'],
      gloss: 'Keep the Second and Third afloat; the First was lost in Nineteen.',
    },
    {
      spent: ['second'],
      gloss: 'Keep the First and Third afloat; the Second was lost in Nineteen.',
    },
    {
      spent: ['third'],
      gloss: 'Keep the First and Second afloat; the Third was lost in Nineteen.',
    },
  ],
  'the-escort': [
    {
      spent: ['voice', 'fourth', 'fifth'],
      gloss: 'No escort sails: the Voice, the Fourth and the Fifth were lost in Nineteen.',
    },
    {
      spent: ['voice', 'fourth'],
      gloss:
        'Keep the Fifth, your one escort Corvette, afloat; the Voice and the Fourth were lost in Nineteen.',
    },
    {
      spent: ['voice', 'fifth'],
      gloss:
        'Keep the Fourth, your one escort Corvette, afloat; the Voice and the Fifth were lost in Nineteen.',
    },
    {
      spent: ['fourth', 'fifth'],
      gloss: 'Keep the Voice, your Cruiser, afloat; the Fourth and Fifth were lost in Nineteen.',
    },
    {
      spent: ['voice'],
      gloss:
        'Keep the Fourth and Fifth, your escort Corvettes, afloat; the Voice was lost in Nineteen.',
    },
    {
      spent: ['fourth'],
      gloss:
        'Keep the Voice, your Cruiser, and the Fifth, your escort Corvette, afloat; the Fourth was lost in Nineteen.',
    },
    {
      spent: ['fifth'],
      gloss:
        'Keep the Voice, your Cruiser, and the Fourth, your escort Corvette, afloat; the Fifth was lost in Nineteen.',
    },
  ],
} as const satisfies Record<string, readonly SpentGloss[]>;

export const CHORD_RIM_DEPOSITS_HEADER: MissionHeader = {
  id: 'chord-rim-deposits',
  campaign: 'chord',
  ordinal: 6,
  name: 'The Second Chord — The Rim Deposits',
  premise:
    'The crystal the Second Chord needs exists in exactly one place, on an attended rim, under two nodes the Order raised to reach it, and the Choirmaster authorises the plan.',
  mapId: 'mouth-rim',
  speaker: 'sull',
  spokenBy: 'Choirmaster Ivane Sull, from the Ninth, to the party at the Staging',
  // The count is taken at 16:00 (docs/mission-rim-deposits.md §9), inside §10's
  // 12–25 — at the short end, because the tide is five cuts of four minutes
  // laid over a correction that is walking from 03:00 and a basin that lifts at
  // 14:30, and a longer one would only add water for the nodes to sing over.
  lengthBandS: [900, 1020],
  orders: [
    {
      gloss:
        'Bring at least 2 of your 3 cutter Corvettes, the First, Second and Third, back loaded above the Staging line; each cuts its own face, 240 s a load.',
      spentGlosses: RIM_DEPOSITS_SPENT_GLOSSES['the-chord'],
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss: "The First's first load from the western face of the faces, above the Staging line.",
      spentGlosses: RIM_DEPOSITS_SPENT_GLOSSES['load-one-home'],
    },
    {
      gloss: "The First's second load from the western face, above the Staging line.",
      spentGlosses: RIM_DEPOSITS_SPENT_GLOSSES['load-two-home'],
    },
    {
      gloss: "The Second's first load from the middle face, above the Staging line.",
      spentGlosses: RIM_DEPOSITS_SPENT_GLOSSES['load-three-home'],
    },
    {
      gloss: "The Second's second load from the middle face, above the Staging line.",
      spentGlosses: RIM_DEPOSITS_SPENT_GLOSSES['load-four-home'],
    },
    {
      gloss: "The Third's one load from the eastern face, above the Staging line.",
      spentGlosses: RIM_DEPOSITS_SPENT_GLOSSES['load-five-home'],
    },
    {
      gloss: 'Keep all 3 cutter Corvettes, the First, Second and Third, afloat.',
      spentGlosses: RIM_DEPOSITS_SPENT_GLOSSES['the-cutters'],
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'Keep the Voice, your Cruiser, and the Fourth and Fifth, your escort Corvettes, afloat.',
      spentGlosses: RIM_DEPOSITS_SPENT_GLOSSES['the-escort'],
      form: ObjectiveForm.Rule,
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'How long your hulls have been classified; the raised nodes give you away, so it fills early.',
      form: ObjectiveForm.Record,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Choirmaster Ivane Sull, the authorisation — docs/mission-rim-deposits.md
   * §12, verbatim. Public for Aptitude's and Nineteen's reason: it names no
   * hidden fact. It states the grant, its radius, its price in noise and the
   * two loads that are the Chord, because a Knight briefing that withheld the
   * arithmetic would be teaching by ambush and this faction examines.
   *
   * Paragraph three is the mission's whole system said once, in the register
   * that apologises for an instrument's physics and not for the people under
   * it: the node sings at eighty for exactly as long as its grant is holding
   * somebody up, and that is a condition rather than a surprise. Paragraph
   * five names the cohort, the garden and the Board in one breath and then
   * declines all three as reasons — docs/campaign.md §2 rule 1, spoken by the
   * only person in the mission who could have graded them.
   */
  briefing: [
    'The plan is authorised. It has been on my desk since the year opened, I have declined it four times, and what changed is that the nineteen are entered and the window is shorter than the one I wrote to the houses. The cycle is at thirty-nine hours and it is shortening. The Order does not spend itself at the rim with nineteen of it unentered, and it does not decline the same window twice. I am not going to spend the chapter’s afternoon explaining any of that further, because what changed is arithmetic and every one of you was tested on arithmetic at nine.',
    'Two nodes stand on the eastern terraces. They were raised at the turn of this tide and they cost the ledger two hundred and forty of the three hundred and sixty it had left; there is one Spire’s worth in it after them, and it is not for this tide. Under a node you are rated for the ground you are standing on. Six hundred metres, horizontal, measured from the instrument and not from you. The metre after that is eight hundred metres of water no certificate of ours covers, and the Order has no certificates.',
    'A node carrying a grant sings at eighty. That is not a fault, and it is not a cost we have failed to control; it is what the instrument is. You will be the loudest thing on this rim for as long as you are alive underneath one. Enter that as a condition and not as a surprise.',
    'Three faces. Five cuts, four minutes a cut, and two loads above the Staging line are the Second Chord. Anything past two is margin. The Order has never had margin, so I will take it if the tide offers it and I will not ask the tide for it.',
    'The rim is attended. It was attended when the nodes went up and the nodes were entered while they were rising, so there is nothing for anyone to discover and nothing for you to conceal. There is a cohort on the eastern lip that will correct what stood into its watch, and it will be right to, and I would ask you to be courteous to people who are being correct at you. There is a garden on the western lip. There is a Board somewhere this tide reading out the registration of the field you are cutting. None of that is the reason.',
    'The reason is that something is speaking, and it is discourteous not to reply, and the reply takes crystal, and the crystal is here. Come up before you are asked to. Go and be dry.',
  ],
};

/**
 * docs/mission-second-chord.md §12, "Plain lines when Nineteen has kept a
 * hull", by row id. The tone's row comes at 16:00, so its line is in the
 * mission's literal and not here.
 */
export const SECOND_CHORD_SPENT_GLOSSES = {
  'the-choirmaster': [
    {
      spent: ['voice', 'fourth', 'fifth'],
      gloss:
        'Keep your Cruiser afloat; it cannot move without an escort within 600 m, and the Voice, Fourth and Fifth were all lost in Nineteen.',
    },
    {
      spent: ['fifth'],
      gloss:
        'Keep the Cruiser released at T+15:30 afloat; the Fifth, its escort, was lost in Nineteen: bring another within 600 m by then, or it cannot move.',
    },
  ],
  'the-escort': [
    {
      spent: ['voice', 'fourth', 'fifth'],
      gloss: 'No escort sails: the Voice, the Fourth and the Fifth were lost in Nineteen.',
    },
    {
      spent: ['voice', 'fourth'],
      gloss:
        'Keep the Fifth, your one escort Corvette, afloat; the Voice and the Fourth were lost in Nineteen.',
    },
    {
      spent: ['voice', 'fifth'],
      gloss:
        'Keep the Fourth, your one escort Corvette, afloat; the Voice and the Fifth were lost in Nineteen.',
    },
    {
      spent: ['fourth', 'fifth'],
      gloss:
        'Keep the Voice, your other Cruiser, afloat; the Fourth and Fifth were lost in Nineteen.',
    },
    {
      spent: ['voice'],
      gloss:
        'Keep the Fourth and Fifth, your escort Corvettes, afloat; the Voice was lost in Nineteen.',
    },
    {
      spent: ['fourth'],
      gloss:
        'Keep the Voice, your other Cruiser, and the Fifth, your escort Corvette, afloat; the Fourth was lost in Nineteen.',
    },
    {
      spent: ['fifth'],
      gloss:
        'Keep the Voice, your other Cruiser, and the Fourth, your escort Corvette, afloat; the Fifth was lost in Nineteen.',
    },
  ],
} as const satisfies Record<string, readonly SpentGloss[]>;

export const CHORD_SECOND_CHORD_HEADER: MissionHeader = {
  id: 'chord-second-chord',
  campaign: 'chord',
  ordinal: 7,
  name: 'The Second Chord — The Second Chord',
  premise:
    'The crystal is set into a node on the lip, the lattice is spent to buy thirty seconds, and the Choirmaster comes down to play them.',
  mapId: 'mouth-rim',
  speaker: 'sull',
  spokenBy: 'Choirmaster Ivane Sull, aboard her own hull, to the party at the Staging',
  // Eighteen minutes, and the `resolve` lands at 1,080 s
  // (docs/mission-second-chord.md §9). The band is narrow on purpose: this one
  // is not a tide that can be finished early. `runsItsLength` is set, all four
  // terminal rows can be met by about 03:00, and the last forty seconds are
  // the reply not being shown — so the close is a fixed point rather than a
  // window, and the band is drawn tight around it.
  lengthBandS: [1020, 1140],
  orders: [
    {
      gloss: 'Bring both loaded carrier Corvettes into the Chord on the lip.',
      weight: ObjectiveWeight.Critical,
    },
    {
      gloss: 'Keep the Cruiser your escort guards afloat; it is released at T+15:30.',
      spentGlosses: SECOND_CHORD_SPENT_GLOSSES['the-choirmaster'],
      form: ObjectiveForm.Rule,
    },
    {
      gloss: 'Keep your other Cruiser and both escort Corvettes afloat.',
      spentGlosses: SECOND_CHORD_SPENT_GLOSSES['the-escort'],
      form: ObjectiveForm.Rule,
    },
    { gloss: 'Keep both carrier Corvettes afloat.', form: ObjectiveForm.Rule },
    {
      gloss: 'Hear 3 sounds on the lip; each counts once your contact log shows it with a bearing.',
      weight: ObjectiveWeight.Optional,
    },
    {
      gloss:
        'How long your hulls have been classified; the nodes give you away, so it fills early.',
      form: ObjectiveForm.Record,
      weight: ObjectiveWeight.Optional,
    },
  ],
  /**
   * Choirmaster Ivane Sull, the Order's last works order —
   * docs/mission-second-chord.md §12, verbatim, read at the Staging aboard her
   * own hull and held there.
   *
   * Public, for the reason every Knight briefing in this campaign is public:
   * it names no hidden fact and it withholds no arithmetic. Paragraph five
   * states the Collapse by the tick it happens on and prices the bleed it buys
   * — "entered as a condition of the tide rather than discovered as a
   * surprise" — which is docs/campaign.md §10's telegraph paid in prose an
   * entire mission ahead of the beat, and the reason §8's failure is never a
   * timer.
   *
   * Paragraph six is the only place in the bible where the Order says what the
   * First Chord's reply cost and declines to say what it was. The briefing
   * stops where docs/campaign.md §2 rule 3 stops, and so does everything after
   * it: no epilogue, no beat and no line goes further.
   */
  briefing: [
    'This is the third tide the Order has spent on this rim and the last works order it will issue here, and I would rather say that at the top than have any of you work it out at the bottom.',
    'There is a node on the lip. It went up in the tide between under the grant of the one you raised yesterday, it was entered by the watch while it was still rising, and it was not corrected, because a node with nothing under it is a silence and silence is attended too. It cost a hundred and twenty crystal, which is the last hundred and twenty. There is no fourth Spire and there is no certificate, and after this tide the Order projects nothing at all.',
    'You are carrying what you brought up yesterday. Two loads, and they go into the node on the lip and nowhere else. A tone over an empty node is a tone; the chapter would hear a note and nothing above it, and the Third would be courteous about that for the rest of my life.',
    'Then you hold the lip. There is a cohort on it that will correct a node with hulls under it, and it will be right to, and it is faster to answer six of them while they are walking than to argue with six of them while they are standing. I am not asking you to be unheard today. Being unheard stopped being available at some point in the last two tides and I have not decided which.',
    'At sixteen minutes I bring the lattice down. Both terrace nodes, at once, on my order and not on yours. Everything on this rim loses its ears for twelve seconds and everything of ours below the line and outside the Chord’s six hundred begins bleeding four points a second in the same instant, and I would like that entered as a condition of the tide rather than discovered as a surprise. I come down at half past fifteen with one hull for ears and I am over the slopes when it goes.',
    'The interval is at seventeen. Thirty seconds, bow to the south, held — a tone you interrupt is a tone you have not played, and this is the one the Order has been in tune for since a hundred and eighteen. I am aware of what was said the first time. I have read every page of it, in a dry room, alone, for eleven years, and I remain of the same mind: something is speaking, and it is discourteous not to reply.',
    'Count at the close. Go and be dry.',
  ],
};

export const MISSION_HEADERS: readonly MissionHeader[] = [
  PROLOGUE_SORROWGATE_HEADER,
  LEDGER_ASSET_RECOVERY_HEADER,
  LEDGER_SHIFT_CHANGE_HEADER,
  LEDGER_BAFFLE_HEADER,
  LEDGER_EXPOSURE_HEADER,
  LEDGER_TOLERANCE_HEADER,
  LEDGER_PROSPECT_HEADER,
  LEDGER_ITEM_NINE_HEADER,
  SEEDING_TEND_HEADER,
  SEEDING_THIN_WATER_HEADER,
  SEEDING_CONVOCATION_HEADER,
  SEEDING_DEEP_FURROW_HEADER,
  SEEDING_IN_WRITING_HEADER,
  SEEDING_RADICALS_HEADER,
  SEEDING_SECOND_SEEDING_HEADER,
  ATTENDING_ATTENDANCE_HEADER,
  ATTENDING_INTAKE_HEADER,
  ATTENDING_THE_DOME_HEADER,
  ATTENDING_SHALLOW_HEADER,
  ATTENDING_TRENCH_AWAKENING_HEADER,
  ATTENDING_CONCLAVE_HEADER,
  ATTENDING_FIRST_ARRIVAL_HEADER,
  CHORD_APTITUDE_HEADER,
  CHORD_STANDING_WAVE_HEADER,
  CHORD_NINETEEN_HEADER,
  CHORD_CONCLAVE_HEADER,
  CHORD_THE_THREE_HEADER,
  CHORD_RIM_DEPOSITS_HEADER,
  CHORD_SECOND_CHORD_HEADER,
];

export function missionHeaderById(id: string): MissionHeader | undefined {
  return MISSION_HEADERS.find((header) => header.id === id);
}

/**
 * The briefing this player should read — docs/campaign.md §1.
 *
 * Pure, and deliberately not a method on anything: the header is compiled-in
 * data and the scene set is the client's own memory, so the choice is a fact
 * about those two arguments and nothing else. Nothing about the room, the
 * match or the player's slot reaches it, which is what makes "the mission does
 * not know which one was shown" true rather than merely intended.
 *
 * `null` — a briefing withheld until arrival — stays `null`. A withheld
 * briefing has no default to vary from, and a variant that appeared where the
 * default was suppressed would leak exactly the mission the suppression was
 * protecting.
 */
export function missionBriefing(
  header: MissionHeader,
  seenScenes: ReadonlySet<string>
): readonly string[] | null {
  if (header.briefing === null) return null;
  // First match wins, in the authored order — see `MissionBriefingVariant`.
  const variant = header.briefingVariants?.find((v) => seenScenes.has(v.scene));
  return variant?.briefing ?? header.briefing;
}

/**
 * The orders as the briefing reads them: each with its line for the hulls this campaign has lost
 * (`spentGloss`), and a roll that holds as one (`MissionRoll`). What the panel opens with, asked of the
 * header alone, since there is no room yet to ask.
 */
export function briefingOrders(
  header: MissionHeader,
  spent: ReadonlySet<string>
): readonly BriefingOrder[] {
  const rows = (header.orders ?? []).map((order) => {
    const lost = spentGloss(order.spentGlosses, spent);
    return { order: lost === undefined ? order : { ...order, gloss: lost }, lost };
  });
  const { roll } = header;
  // Tasks are all open before the descent, whoever sails for them.
  const open = roll?.open;
  const fold = rollOf(
    rows,
    ({ order }) => order.inRoll === true,
    ({ lost }) => open !== undefined || lost === undefined
  );
  if (roll === undefined || fold === null) return rows.map(({ order }) => order);
  const { kept, whole } = fold;
  const gloss =
    open === undefined
      ? (whole ? roll.all : roll.some).gloss
      : (spentGloss(open.spentGlosses, spent) ?? open.gloss);
  const one = { ...kept[0]!.order, gloss };
  return rows.flatMap((row) => (row === kept[0] ? [one] : kept.includes(row) ? [] : [row.order]));
}

// --- Wire types -------------------------------------------------------------

export enum ObjectiveStatus {
  Pending = 0,
  Met = 1,
  Failed = 2,
}

export enum MissionOutcome {
  /** Everything the mission called terminal was met. */
  Complete = 0,
  /** Some of it. Not a failure — a result, and the mission says so out loud. */
  Partial = 1,
  /** None of it. */
  Lost = 2,
}

export type MissionAbility =
  | 'weapons'
  | 'torpedoes'
  | 'mines'
  | 'depthCharges'
  | 'noisemakers'
  | 'activeSonar'
  /**
   * Building and producing, which most missions have no economy for. Not a
   * weapon, and here for the same reason the six above are: an affordance that
   * cannot work has to say so. Without it the build keys still arm a placement
   * ghost that follows the cursor to a click the server drops on cost — a
   * silent refusal, which docs/ui-ux.md §7 forbids by name.
   */
  | 'construction'
  /**
   * The base: every structure but the navy's own, and whatever a yard would make or fit. What is
   * left is a works order, one entry on the build page (docs/mission-standing-wave.md §3, #2657).
   */
  | 'base';

/**
 * docs/ui-ux.md — a disabled action greys out *with a reason attached*, never
 * silently. The lock is continuous state rather than a response to a refused
 * order, so the affordance is dead before the player reaches for it.
 */
export interface AbilityLock {
  ability: MissionAbility;
  /** Shown verbatim, in register: `disabled — silence order`. */
  reason: string;
}

/**
 * Which of the two rules is holding a hull still.
 *
 * A code and not a sentence, unlike `AbilityLock.reason` next door, and the
 * difference is who the words belong to. A lock's reason names *which* rule
 * withholds a button and varies mission to mission, so the mission authors it.
 * These two are the engine's own — a hull is either still on the mission's
 * clock (`MissionUnit.releaseTick`) or out of earshot of its escort
 * (`MissionDefinition.escortRadiusM`) — and the same sentence is true of every
 * mission that sets either field. Sending the sentence would put a string on
 * the wire that no literal authored, which is the door `missionSafety.test.ts`
 * exists to keep shut; the shell says it in its own voice, as it already does
 * for every other line about a hull.
 */
export enum MovementHoldReason {
  /** Held by the mission's schedule — the hull is not the player's to move yet. */
  Unreleased = 0,
  /** Held by the escort rule — no hull with ears is close enough to hear for it. */
  Unescorted = 1,
}

/**
 * A hull the mission is holding still right now, and why.
 *
 * `AbilityLock`'s arrangement, for an order rather than for a button, and it
 * exists for the same sentence in docs/ui-ux.md §10.5: the lock is continuous
 * state, not a reply to a click, because "a refusal delivered afterwards
 * teaches nothing". A tender that does not move without ears was refused
 * server-side and told the player nothing at all, so the rule the mission is
 * built around (docs/mission-sorrowgate.md §8) read as a hull that was broken.
 *
 * Own-force state and the narrowest kind: which of *my* hulls is not taking
 * orders, which the player can see for themselves by watching it sit there.
 * It names no threshold, no other party, and no place.
 */
export interface MovementHold {
  /** The hull, by the id the player's own snapshot reports it under. */
  unitId: number;
  reason: MovementHoldReason;
  /**
   * The hull was on its way when the hold took it, and goes on by itself when
   * the hold ends (docs/ui-ux.md §10.5, #2568). Absent when it has no route to
   * go back to: an order given during a hold is refused and never queued.
   */
  resumes?: true;
}

/**
 * The hulls a mission's escort rule listens for, and how far — a tender's
 * ears (docs/mission-sorrowgate.md §8, #1594). The rule is a distance,
 * and the chart draws it as one: a ring round each tender, so a player can see
 * where an escort has to be rather than read it in a gloss.
 *
 * Own-force state and an authored number, `held`'s terms: every id is one of
 * the observer's own hulls, listed from its load, and the radius is the
 * literal's `escortRadiusM`. Whether a ring is answered is `held`'s to say.
 */
export interface EscortEars {
  radiusM: number;
  unitIds: readonly number[];
}

/** Where the player is being sent. Authored and public; never an entity. */
export interface MissionMarker {
  id: string;
  label: string;
  /**
   * A short place name — *The arch*, *The Concourse* — that the chart prints
   * above the marker's ring while an open objective names it (docs/ui-ux.md
   * §10.5).
   *
   * Separate from `label` because `label` is a sentence in the mission's own
   * register, a line for the panel's row, and a sentence printed on the chart
   * covers the water it is about. Absent, the marker is a camera jump and
   * nothing is drawn. Every authored marker has one since #1617, and
   * `missions.test.ts` holds new ones to it.
   */
  name?: string;
  x: number;
  y: number;
  radiusM: number;
  /**
   * The one own hull that holds a tone here, on a place the mission still wants sounded
   * (docs/ui-ux.md §10.5, #2581), and how deep the place lies where its reach is measured
   * through the water. Gone with the marker once the tone is held. Absent on every other
   * marker, which is for any hull the player sends. `doing` is the work, where the mission's word
   * for it is not a tone (`OwnUnit.sounding`, #2600). `faces` is what its bow has to be on, where
   * the ring is the place to stand and not the place sounded: Nineteen's graves are played to from
   * the middle of the trench (docs/mission-nineteen.md §6, #2668).
   */
  taker?: {
    unitId: number;
    depthM?: number;
    doing?: string;
    faces?: { x: number; y: number };
  };
  /**
   * A hull is asked into this ring under guns, so a right click in it is the order to go there and
   * never an attack on who stands beside it (docs/ui-ux.md §10.5, #2674). A `taker`'s ring is one for
   * that hull without saying so.
   */
  into?: true;
}

/** The player's own muster. No audit verdict crosses with the watch. */
export interface WatchView {
  callsign: string;
  souls: number;
  releaseTick: number;
  phase: 'held' | 'ready' | 'berthed' | 'lost';
}

/**
 * A load a mission gives one of the player's own hulls, and where it stands — docs/ui-ux.md
 * §10.5, "A load says where it stands" (#2587). Own-force state: a lift is authored on a hull
 * of the player's, and every word here is about that hull and the work it is doing.
 */
export interface LoadView {
  unitId: number;
  /** What a hull with no name of its own goes by. */
  kind: UnitKind;
  callsign?: string;
  /** The open row that counts it, where one does. */
  objectiveId?: string;
  /** What the hull is doing while it runs, and what it is once done: *Loading*, *Loaded*. */
  doing: string;
  done: string;
  /** The row counts this load and no other, by the literal: one of two whose other is lost is not. */
  alone?: true;
  /**
   * Where it runs and where it is wanted, by the names of the row's own markers there. Absent
   * where no ring of the row's lies wholly on the place, because *inside the ring* would be wrong
   * for some of it.
   */
  at?: string;
  to?: string;
  /** It is aboard, and its hull is already where the row wants it. */
  there?: true;
  phase: 'waiting' | 'working' | 'stopped' | 'away' | 'aboard';
  /** What has stopped it, while it is `stopped`. */
  by?: 'silent' | 'drive';
  /** When it will be done, while it runs: an end, for `ObjectiveView.endsAtTick`'s reason. */
  endsAtTick?: number;
  /** Seconds of work still to do, while it does not. */
  leftS?: number;
}

export interface ObjectiveView {
  watches?: WatchView[];
  /** A named load on one of the player's own hulls, never its mineral cargo. */
  lift?: { callsign: string } & (
    | { phase: 'waiting' | 'loaded' | 'delivered' | 'lost' }
    | { phase: 'cutting'; sig: number }
    | { phase: 'paused'; remainingS: number }
  );
  id: string;
  /** Authored, in-register, shown verbatim. Never templated (docs/campaign.md §10). */
  text: string;
  /**
   * The plain line that sits *beside* `text`, never in place of it —
   * docs/ui-ux.md §10.5's gloss rule, and the decision on #720 that put it
   * there rather than rewriting the reading.
   *
   * Authored per mission and shown verbatim, on exactly the terms `text` is:
   * a shared string would have to speak for four registers at once, so what is
   * shared here is the *slot*. It is a second sentence about the same rule, so
   * it joins its row rather than becoming one — a gloss that made the panel
   * grow a row would break the promise §10.5 keeps that this region changes in
   * place.
   *
   * INVARIANT: the same anti-reveal rule that binds `text` and `progress`
   * binds this. It may name the player's own hulls, their own numbers and an
   * authored place, and never a contact the player has not detected.
   *
   * That is two claims and they are held by different things, which is worth
   * keeping straight because conflating them hides the weaker one. *Nothing
   * about the running match can reach this field*: every gloss here is one of
   * the literal's own strings, chosen and not assembled, so no resolved
   * contact has a path in — structural, and held by `objectiveGloss.test.ts`.
   * *Nothing an author wrote may name somebody else's force*: prose, checked
   * against prose, by the sweep in `missions.test.ts`. A gloss naming a hull
   * kind or a speaker the player has not detected would satisfy the first and
   * break the second.
   *
   * The second is a **necessary condition and not the whole rule**, and saying
   * so is part of it: a deny-list over proper nouns catches a gloss that names
   * a Corvette and cannot catch one that says *three other delegations hold the
   * east*, which names nobody and reveals a count and two bearings. It also
   * cannot ban a navy the player's own party flies — Sorrowgate seats a Commune
   * delegation beside a Commune player — so *the Commune delegation to the
   * west* passes too. The gate bounds what an author can do by accident; the
   * rest is review. Three rounds of a reveal surviving a green suite is what
   * that sentence was learned from, and under-claiming is the whole point of
   * it.
   *
   * Authored on every row since #1883 (`missions.test.ts`, "glosses every row
   * in plain words"): it was optional, and 7 of 121 rows carried one. The
   * field stays optional on the wire so a view can still be read without it.
   */
  gloss?: string;
  status: ObjectiveStatus;
  /** A rule or a budget; absent is a task. See `ObjectiveForm`. */
  form?: ObjectiveForm;
  /** Critical or optional; absent is required. See `ObjectiveWeight`. */
  weight?: ObjectiveWeight;
  /**
   * A rule that does not bind at this tick, so a hull over it has broken nothing:
   * docs/ui-ux.md §10.5, "A rule can bind part of the time" (#2587).
   */
  standsDown?: true;
  /**
   * INVARIANT: `done` and `of` are computed exclusively from the observer's own
   * resolved snapshot. A counter over anything else is a maphack in a numeral —
   * "three of five hostiles remaining" is enemy state written as arithmetic —
   * and no mission predicate can address an entity the player does not own.
   */
  progress?: { done: number; of: number };
  /**
   * The tick an open hold ends on, for the countdown beside its reading
   * (docs/ui-ux.md §10.5, #1611). Only on running work (a cut, a sounding being held, a row of
   * the walk), an `endure` objective still pending, ground somebody else is taking, or a rule that
   * binds part of the time, where it is the next change: when the rule begins to bind, or when it
   * lets go (#2587). A reading that waits for an hour counts to that one, whoever holds a tone
   * meanwhile (#2649), and the last seconds of a tone the result is lost by stand on the row that
   * says so (#2674). A met task has nothing left to count.
   *
   * The end rather than the time left, because the runtime resends the view
   * only when its JSON changes (`rebuildView`): a figure that moved every
   * second would resend every objective, marker and lock with it every second.
   * The client counts down against the match clock it already holds. Own-force
   * state and an authored constant — the mission's own clock, no one else's.
   */
  endsAtTick?: number;
  /** The marker this objective sends you to, if any. */
  markerId?: string;
  /**
   * A second marker this objective names: the place on its way — Sorrowgate's
   * service lock, on the road to the Concourse (#1594), or the face a lift
   * loads at — or the other of two places the row sends the player to, as
   * Trench Awakening's east wall is (#1886). The chart draws it beside
   * `markerId`'s while the row is open. Focus goes to the loading place for
   * a named lift before loading, to `markerId` otherwise, and here where the
   * row has no place of its own (#2612).
   */
  viaMarkerId?: string;
  /**
   * The rest of the places the row is about, where it is about several at once: Convocation's
   * rows, every one left to turn being live once every bell has rung (#2596), and Conclave's voices
   * while they are read as one (#2674). The chart draws each while the row is open. Absent is none.
   */
  alsoMarkerIds?: string[];
}

/**
 * The one act a commander is authored to take — docs/characters.md's
 * *Commander ability* entries, on the wire.
 *
 * Not a `MissionAbility`. That union is a **lock list**: the affordances a
 * mission withholds from a player who would otherwise have them, which is why
 * `AbilityLock` carries a reason and nothing else. This is the opposite
 * arrangement — something a mission *grants*, that no other match has — so it
 * is a second type rather than an eighth member of the first. Conflating them
 * would have `locks` mean "off" for seven entries and "on" for one.
 *
 * Everything here is the player's own state: whether their own commander has
 * spent their own once-per-match act, and how long their own hulls are still
 * carrying it. Nothing in this payload is a fact about anybody else, which is
 * why it can be sent at all.
 */
export interface CommanderAbilityView {
  id: string;
  /** The button's name, in register, shown verbatim. Never templated. */
  label: string;
  /** One authored line under it — what ringing it does, and what it costs. */
  description: string;
  /** False once it has been spent, or before the mission hands it over. */
  available: boolean;
  /** True from the tick it is rung. Once per match; there is no second. */
  spent: boolean;
  /** Seconds still running, 0 when it is not. Whole seconds, as the panel reads it. */
  remainingS: number;
  /**
   * Why the button is dead right now, or absent when it is live — `AbilityLock`'s
   * arrangement, for docs/ui-ux.md §7's rule: a disabled action greys out *with
   * a reason attached*, never silently.
   */
  reason?: string;
}

/**
 * How far gone the ground a mission is about to lose is, as the mix voices it
 * (docs/audio-direction.md §9, "Ground that is coming down"): groaning, a
 * register up, and giving way. A code and not a loudness, so the server says
 * how bad it is and the client alone says what that sounds like.
 */
export type ComplaintLevel = 1 | 2 | 3;

/**
 * Failing ground, heard: Sorrowgate's dome and Asset Recovery's fall (#2232).
 *
 * The mission's own schedule and an authored sentence, so it says nothing of
 * anybody in the water. It carries no place, because the sound has none, and
 * nothing in the simulation emits it: it is in no hull's ears but the player's.
 */
export interface GroundComplaint {
  level: ComplaintLevel;
  /** The same warning for a player who cannot hear it, authored and verbatim (docs/ui-ux.md §11). */
  text: string;
}

export interface MissionView {
  missionId: string;
  /** The simulation tick this view was resolved beside. No wall-clock anywhere. */
  tick: number;
  objectives: ObjectiveView[];
  markers: MissionMarker[];
  locks: AbilityLock[];
  /**
   * The player's own hulls the mission is holding still — see `MovementHold`.
   * Empty in every mission that holds nothing, which is most of them.
   */
  held: readonly MovementHold[];
  /**
   * The player's own hulls the escort rule listens for — see `EscortEars`.
   * Absent until a tender is past its release, and in every mission without an
   * escort rule — all but five.
   */
  ears?: EscortEars;
  /**
   * The player's own hulls the mission has struck from its count — Thin
   * Water's closure (docs/mission-thin-water.md §8). They still move and still
   * fight; an `extract` no longer counts them. Absent while nothing is struck,
   * which is every mission but one.
   */
  struck?: readonly number[];
  /**
   * The mission's loads on the player's own hulls: each one that is begun or aboard, and each
   * still to begin that an open row names. Absent while there is none to speak of.
   */
  loads?: readonly LoadView[];
  /** The mission's own rules for what the player builds. Absent where it has none. */
  works?: WorksRule;
  /** docs/campaign.md §10 metadata, labelled as a budget and never as a ceiling (ui-ux.md §10.5). */
  sigBudget: number;
  /** Seconds of silence-debt owed. 0 while compliant (docs/mission-sorrowgate.md §4). */
  debtS: number;
  /** The plain line beside it, while it is owed and no row says what it does (#2612). */
  debtNote?: string;
  /**
   * The commander's one act, when the mission authors one. Absent is the
   * twelve missions written before docs/mission-convocation.md asked for one.
   */
  ability?: CommanderAbilityView;
  /**
   * The ground that is failing, from the beat that says so to the close.
   * Absent before it, after it, and in every mission with nothing to lose
   * that way.
   */
  complaint?: GroundComplaint;
}

export interface MissionResultPayload {
  missionId: string;
  outcome: MissionOutcome;
  /** The court's reading. Authored, in-register. Not a score and not a rank. */
  epilogue: string;
  /** The objectives as the player was told them, frozen at the close. */
  objectives: ObjectiveView[];
  /**
   * The scenes this run witnessed, for the progression record to remember —
   * docs/campaign.md §1. Omitted is none, which is every mission that authors
   * no scene.
   *
   * **This adds no information to the wire, and that is the test it had to
   * pass.** A scene is latched from a line already given: `marr-plateau-filed`
   * accompanies the sweep's *filed* reading at the close; the Fourth Trench's
   * side-specific stamps accompany its spoken closure announcement. What crosses here is a
   * machine-readable spelling of a sentence that was already shown, never a
   * fact the mission withheld — the same standard the progression record holds
   * itself to (`progression/store.ts`).
   *
   * Ids and not prose, because the client selects on them and a briefing that
   * varied on a substring of an epilogue would break the first time an author
   * fixed a comma.
   */
  scenes?: readonly string[];
  /**
   * The ground as this mission left it, for the record to carry forward —
   * docs/campaign.md §2 rule 5. Omitted is a skirmish, which carries nothing.
   */
  driftCarry?: DriftCarry;
  /**
   * The cadre ids of the player's own hulls that were not answering at the
   * close, for the progression record to keep — docs/campaign.md §7 row 3,
   * "Every unit lost in this mission is gone for the rest of the campaign".
   *
   * Sent **only by a mission that authors attrition**, and omitted by every
   * other — a hull lost on a tide that does not spend is not reported, so the
   * record has nothing to keep and the hull returns (docs/mission-standing-wave.md
   * §10 argues why mission 2 must not spend what mission 3 teaches). Empty
   * when the attriting mission lost nobody.
   *
   * Own-force information, and the narrowest kind: which of *my* named hulls
   * died, each of which the player watched happen and each of which the
   * epilogue has just read out by name. It says nothing about who took them
   * or from where. A cadre id is an authored roster name
   * (`MissionUnit.cadre`), never an entity id, so nothing here can be joined
   * back to a contact.
   */
  spent?: readonly string[];
}

/**
 * One map's Drift Health, leaving a match or presented to the next one —
 * docs/campaign.md §2 rule 5, docs/bestiary.md §6.
 *
 * **Public, and the first per-map state to leave a match.** That needs saying
 * out loud, because CLAUDE.md's rule is that nothing crosses the wire the
 * observer has not resolved. This clears it twice over: docs/bestiary.md §5
 * makes the Drift's tell *light, not sound* — every commander sees a region's
 * state and always could — and the grid is already in every resolved snapshot
 * (`Match.snapshots`, `driftHealth`). Nothing new is disclosed here; what is
 * new is that a grid the player has been watching all match is now written
 * down.
 *
 * Keyed by map and not by mission because §2 rule 5 is a rule about *ground*:
 * `mission-convocation.md` reuses `seeding-tend`'s `marr-plateau` unchanged so
 * that the same water can be returned to, and a mission-keyed carry would miss
 * exactly the case the rule was written for.
 */
export interface DriftCarry {
  /** The water this grid belongs to — `MapDefinition.id`, already public. */
  mapId: string;
  /** Row-major, `DRIFT.HEALTH_REGIONS` squared. 0-100, one per region. */
  health: readonly number[];
}

/** How many regions a Drift grid has — `DriftHealth`'s square grid, flattened. */
export const DRIFT_REGION_COUNT = DRIFT.HEALTH_REGIONS * DRIFT.HEALTH_REGIONS;

/**
 * A live Drift grid as a *carry* — docs/campaign.md §2 rule 5.
 *
 * The two are not the same array, and the difference is one line: inside a
 * match a quiet region recovers toward 100, and a carry is capped at what the
 * ground opens at. Without this the common case would be the broken one — a
 * mission played quietly ends with regions above `DRIFT.HEALTH_START`, and a
 * grid holding one of those is refused by `validDriftCarry`, so the carry that
 * survives a *loud* match would be dropped after a careful one.
 *
 * Applied where the grid leaves the match, so what the record holds is already
 * a legal carry and the validator on the way back in is a check rather than a
 * transformation.
 */
export function driftCarryFrom(health: readonly number[]): number[] {
  return health.map((value) => Math.min(DRIFT.HEALTH_START, Math.max(0, value)));
}

/**
 * Coerce something a client presented into a grid a match may be seeded from,
 * or `null` if it is not one.
 *
 * **Rejection, not clamping, and whole-grid rather than per-cell.** The record
 * lives in the player's `localStorage`, so what arrives here is a number the
 * client chose; a clamp would let a tampered grid keep whatever part of itself
 * survived the clamp, which prices cheating at "some of it works". Refusing
 * the grid entirely drops the room back to the biome defaults, so tampering
 * buys exactly the mission the player would have got by clearing their
 * browser.
 *
 * The ceiling is `DRIFT.HEALTH_START` — what the map is authored to open at —
 * and not the in-match cap of 100. A quiet match really can heal a region past
 * the opening value, and carrying that forward would make a mission *easier*
 * to arrive at than a first visit: masking intact, spawns full, Biomass
 * uncut. §2 rule 5 carries damage, so the carry may only ever be a debt. Above
 * the ceiling is therefore not a legal reading of a played match, and a grid
 * claiming one is refused rather than trimmed.
 *
 * Shared rather than server-only so the store that writes the record and the
 * room that reads it agree on what a record *is* — but the server runs it
 * again on arrival regardless, because a validation the client performs is not
 * one.
 */
export function validDriftCarry(raw: unknown): number[] | null {
  if (!Array.isArray(raw) || raw.length !== DRIFT_REGION_COUNT) return null;
  const out: number[] = [];
  for (const value of raw as unknown[]) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    if (value < 0 || value > DRIFT.HEALTH_START) return null;
    out.push(value);
  }
  return out;
}
