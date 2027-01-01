/**
 * The Second Seeding 1 — Tend. docs/mission-tend.md, transcribed.
 *
 * A data literal in `sorrowgate.ts`'s idiom: the document owns every number —
 * the regions, the beat times, the working figures, the windows. Where this
 * file and that document disagree, one of them is wrong and the fix says
 * which.
 *
 * Four things make this mission the shape it is, and all four are data:
 *
 * - **Nothing attacks the player, and it is ground rather than mercy.** The
 *   working water is above every pursuit band, the force is unarmed because a
 *   garden's watch is ears, and the sweep's corvettes never fire — their
 *   "weapons live and irrelevant" (§5) is rendered as hulls that do not
 *   engage, because in this simulation an armed hull defends itself and the
 *   survey is not here to fight. It is here to listen.
 * - **The work is lifts at the Commune's own figures.** The share cuts at 18 —
 *   the number everyone else harvests at 50 against — the jelly re-seat is the
 *   day's one loud job at Standard's 45, and the gift is the cut-time-zero
 *   carry (§3, §5; economy.md §3, §6). Silence stops all of it, which is the
 *   button's whole price.
 * - **The sweep's hearing is the stake.** Two authored passes, a latched
 *   *filed*, a course that bends toward what it heard, and a reading that
 *   arrives only with the tide (§6, §8).
 * - **The tide's end is a conclusion.** Tend cannot be failed: the close is
 *   marked as one, the turning's reading is the terminal line that always
 *   lands before it, and the count reads as one of Marr's three sentences —
 *   never as a loss (§8).
 *
 * One roster gap left standing rather than papered over: §3 authors the
 * Commune tender at 8 idle and the roster's Harvester idles at 18. Hull stats
 * are units.md's to vary per faction, and this literal does not reach into
 * them. So an idle tender is no stillness: the sweep hears 18 from the lane to
 * the Gardens, and the row asks for Silent Running (§6, #2587).
 */

import {
  Faction,
  FaunaSpecies,
  MARR_PLATEAU_FILED,
  MissionOutcome,
  ObjectiveStatus,
  SEEDING_TEND_HEADER,
  SIM,
  TETHERJELLY_KELP_BAND,
  UnitKind,
  faunaStatsFor,
} from '@echoes/shared';

import type { MissionBeat, MissionDefinition, MissionPass } from './types.ts';

/** §9's beat table is mm:ss; the simulation counts ticks. */
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

const PLAYER = 0;
/** Reserved and empty, as Asset Recovery reserves it: no court, no ledger. */
const COURT = 1;
/** The survey pair — the concern, charting under grid right-of-way (§5). */
const SURVEY = 2;

/** The share's working figure — the Commune's whole economic identity (§3). */
const SHARE_SIG = 18;
/** The jelly lift — ninety seconds at a Standard cut's 45 (§9; economy.md §3). */
const JELLY_SIG = 45;
/** A load is ninety seconds of held work, share and jellies alike (§9). */
const WORK_TICKS = T(1, 30);

/**
 * §6 — when the sweep's hearing counts, and when the plateau is told of it (#2587). The pair sets
 * out at 10:00, the watch's four minutes after the call, and again at 11:30, which no voice calls
 * and the row says. Its ears open some seconds after. Those are for whoever is told, and at the
 * first pass they are what takes the pair off Teel's landing, which it lies beside: nobody waiting
 * stopped and silent anywhere in that ring is in its hearing from 10:12. Bread stopped on its way
 * there would be again from 11:51, so the second pass ends before.
 */
const PASSES: readonly [MissionPass, MissionPass] = [
  { calledAtTick: T(6), fromTick: T(10, 12), untilTick: T(10, 35) },
  { calledAtTick: T(11, 30), fromTick: T(11, 40), untilTick: T(11, 50) },
];
/** Silent Running on every hull of the day's: a tender reads 4.5 in it and a watch idles at 6. */
const STILL_SIG = 5;

/**
 * §11 — the plateau's own ambient Drift, at the depths bestiary.md §4 prices.
 *
 * Read off the roster rather than retyped, because a placed creature is held
 * at the band it rests in on this map, whatever a beat spawned it at: the
 * shoals at the Lampfry's 250 m, which on the Gardens' 250 m floor is the
 * bottom; the clusters at the Tetherjelly's *Kelp Forest* band, 250 m ±50 m,
 * which `marr-plateau` names in its `ambientBands` — the plateau has no duct
 * to put a cluster in, and §4 settled the species' second home as one animal
 * re-homed per map rather than a second species.
 */
const SHOAL_DEPTH_M = faunaStatsFor(FaunaSpecies.Lampfry).workingDepthM;
const KELP_JELLY_DEPTH_M = TETHERJELLY_KELP_BAND.workingDepthM;

/**
 * A creature placed and not driven — `deepFurrow.ts`' idiom, and Intake's
 * before it. `driveTo` is required, so an animal that must be left to itself
 * is committed to its own spawn until tick zero: the first pass finds the
 * commitment already expired and hands the creature its ears back, at the
 * band this map gives it. `loud: false`, because a shoal holding its water
 * and a moored cluster are not precursors to anything.
 */
const placed = (
  tag: string,
  species: FaunaSpecies,
  x: number,
  y: number,
  depthM: number,
  note: string
): MissionBeat => ({
  atTick: 0,
  kind: 'creature',
  tag,
  species,
  spawnAt: { x, y, depthM },
  driveTo: { x, y },
  untilTick: 0,
  loud: false,
  note,
});

/**
 * The West Lane's clusters (§11) — three, along the lane's head, where
 * mission-convocation.md §11 puts its third row: "the Tetherjelly clusters
 * the player re-seated in *Tend* are here". Exported so *Convocation* seeds
 * the same water a tide later rather than retyping it; the two missions
 * share a map and a Drift, and the clusters are the map's, not the day's.
 *
 * Spaced so no two overlap: each is worth exactly the −0.10 PF §4 prices
 * within 250 m, and a field that stacked would make the lane quieter than
 * the document says it is. The head's cluster sits on Convocation's row 3
 * marker to the metre, and the lane's foot — its row 4, "the row the concern
 * holds longest" — is outside every cluster's reach, which is what makes row
 * 3 the *one* row that is quiet on its own.
 */
export const WEST_LANE_CLUSTERS: readonly MissionBeat[] = [
  placed(
    'jelly-head',
    FaunaSpecies.Tetherjelly,
    500,
    1125,
    KELP_JELLY_DEPTH_M,
    "The lane's head, and the field the re-seat tends. Living terrain: chart data, priced by the path walk (§3)"
  ),
  placed('jelly-west', FaunaSpecies.Tetherjelly, 350, 1400, KELP_JELLY_DEPTH_M, ''),
  placed('jelly-mid', FaunaSpecies.Tetherjelly, 750, 1400, KELP_JELLY_DEPTH_M, ''),
];

export const SEEDING_TEND: MissionDefinition = {
  ...SEEDING_TEND_HEADER,
  doc: 'docs/mission-tend.md',
  playerSlot: PLAYER,
  playerFaction: Faction.Pelagia,
  courtSlot: COURT,
  /**
   * §11 — a mission owns its own water. The pack at the foot of the drop, the
   * shoals through the Gardens and the clusters along the West Lane are all
   * authored below; the seeder places nothing here.
   */
  fauna: false,
  /** §8 — the tide ends at 16:00 and is read then, with the work done or not. */
  runsItsLength: true,
  /** §9 — 20, a ceiling. Exceeding it costs no hull and fails nothing (§4). */
  sigBudget: 20,
  // No arrayTag: the stillness is the silence order's older, softer sibling —
  // custom, not procedure (§6) — so the ledger machinery is not authored.
  silenceCeilingSig: 100,
  debtCapS: 0,
  /** Zero — the day's freight moves on its own orders (types.ts). */
  escortRadiusM: 0,

  regions: [
    {
      id: 'gardens',
      x: 500,
      y: 250,
      widthM: 1250,
      heightM: 750,
      note: "The Gardens — the bloom nodes and the farm rows, where the share's loads are worked",
    },
    {
      id: 'holdfast',
      x: 2500,
      y: 250,
      widthM: 500,
      heightM: 500,
      note: "Home's east water — the share's delivery point. The ovens sit west of it, so a load counted home was carried home",
    },
    {
      id: 'ovens',
      x: 2250,
      y: 250,
      widthM: 250,
      heightM: 250,
      note: 'The ovens — where the gift waits: bread that remembers being grain',
    },
    {
      id: 'west-lane',
      x: 250,
      y: 1000,
      widthM: 1000,
      heightM: 750,
      note: 'The West Lane — where the jelly clusters have walked, and where the re-seat runs',
    },
    {
      id: 'landing',
      x: 3500,
      y: 1750,
      widthM: 500,
      heightM: 500,
      note: "Teel's Landing — the gift's destination, across the drop's shoulder",
    },
  ],

  /**
   * The day's work, as loads (§5): three share loads at the bloom's own pace,
   * the jelly re-seat as the one loud job, and the gift at cut time zero —
   * §13's "one mechanism serves both missions", from the other mission.
   */
  lifts: [
    {
      id: 'share-one',
      tag: 'tender-one',
      region: 'gardens',
      cutTicks: WORK_TICKS,
      cutSig: SHARE_SIG,
      note: 'The first load. Eighteen is the figure everyone else harvests at fifty against',
    },
    {
      id: 'share-two',
      tag: 'tender-two',
      region: 'gardens',
      cutTicks: WORK_TICKS,
      cutSig: SHARE_SIG,
      note: 'The second load',
    },
    {
      id: 'share-three',
      tag: 'tender-three',
      region: 'gardens',
      cutTicks: WORK_TICKS,
      cutSig: SHARE_SIG,
      note: 'The third load — the day, sized to the bloom',
    },
    // The one loud job, on the watch's hull. The document assigns the lift a
    // loudness and not a hull; the format counts loads by role, the tenders'
    // role is spoken for by the share, and the watch is the day's spare pair
    // of hands. The loudness is the lift's — authored at Standard's 45 —
    // whatever holds it (§9).
    {
      id: 'jellies',
      tag: 'watch-one',
      region: 'west-lane',
      cutTicks: WORK_TICKS,
      cutSig: JELLY_SIG,
      doing: 'Moving the jellies',
      done: 'Jellies moved',
      note: 'The re-seat: ninety seconds at a Standard cut, and the world goes away',
    },
    {
      id: 'gift',
      tag: 'tender-three',
      region: 'ovens',
      cutTicks: 0,
      cutSig: 0,
      done: 'Bread aboard',
      note: 'Bread that remembers being grain. Rigged the moment somebody comes for it, never loud',
    },
  ],

  /**
   * §6 and §8 — the sweep. Two authored passes with ears, a latched *filed*,
   * and the reading appended to whatever the count earned.
   */
  sweep: {
    tags: ['sweep-one', 'sweep-two'],
    windows: PASSES,
    rowId: 'stillness',
    filedEpilogue: {
      [MissionOutcome.Complete]:
        "Everything the tide had in it came home: the share, the jellies, Teel's bread. We'd like you to remember that it did.",
    },
    filedReading:
      "The sweep heard us. Nobody was hurt, and we'd rather you didn't learn to think of it that way. A ledger is patient. We will be meeting that entry again.",
    // §8's "we will be meeting that entry again", made a thing two later
    // missions can read — docs/campaign.md §1. Latched with the reading and
    // never before it, so the id the client stores is the sentence the player
    // has already been shown.
    scene: MARR_PLATEAU_FILED,
    note: 'What its instruments hear, its ledgers keep',
  },

  markers: [
    {
      id: 'holdfast',
      label: 'The Holdfast. Home — named for what anchors kelp.',
      name: 'The Holdfast',
      x: 2625,
      y: 375,
      radiusM: 125,
    },
    // At the lane's head, clear of the sweep (#2587). The re-seat runs anywhere in the rectangle,
    // and its ring was the widest circle the lane's 750 m depth holds (#1923). But the pair passes
    // 730 m off that one's middle, and Watch One left in its south half by the jellies' own row was
    // filed there, stopped and silent.
    {
      id: 'west-lane',
      label: 'The jellies would sit better off the lane.',
      name: 'The West Lane',
      x: 750,
      y: 1185,
      radiusM: 185,
    },
    {
      id: 'landing',
      label: "Teel's landing is short of bread.",
      name: "Teel's landing",
      x: 3750,
      y: 2000,
      radiusM: 250,
    },
    // Where the share is loaded, as the place on its way home (§11, #1886).
    // On the mid rows' node, and the widest circle the Gardens' 750 m depth
    // holds, so a hull anywhere on the ring is a hull whose load runs.
    {
      id: 'gardens',
      label: 'The Gardens. The bloom nodes and the farm rows.',
      name: 'The Gardens',
      x: 1125,
      y: 625,
      radiusM: 375,
    },
    // Where the gift is picked up, as the place on the gift's way to the
    // landing (§11, #1923). The ovens are a 250 m square the Holdfast's 400 m
    // ring held until #1971, and that ring left 88% of its water a place no
    // bread is waiting; this one is the square's own inscribed circle.
    {
      id: 'ovens',
      label: 'The ovens. Bread that remembers being grain.',
      name: 'The ovens',
      x: 2375,
      y: 375,
      radiusM: 125,
    },
  ],

  parties: [
    {
      slot: PLAYER,
      faction: Faction.Pelagia,
      note: "Marr Plateau's working day: the bloom's freight and the plateau's ears (§2)",
      units: [
        {
          tag: 'tender-one',
          callsign: 'Tender One',
          kind: UnitKind.Harvester,
          x: 2560,
          y: 420,
          depthM: 260,
          role: 'tender',
          pressureRating: 1,
          note: "The bloom's freight — chitin and pigment, dredge gear grown for lifting",
        },
        {
          tag: 'tender-two',
          callsign: 'Tender Two',
          kind: UnitKind.Harvester,
          x: 2690,
          y: 420,
          depthM: 260,
          role: 'tender',
          pressureRating: 1,
          note: '',
        },
        {
          tag: 'tender-three',
          callsign: 'Tender Three',
          kind: UnitKind.Harvester,
          x: 2625,
          y: 480,
          depthM: 260,
          role: 'tender',
          pressureRating: 1,
          note: 'The gift rides this hull when somebody takes it (§9)',
        },
        // The watch: unarmed because the day is — not struck, simply not
        // grown (§2). Ears for the whole plateau, and the drop's edge is
        // theirs to drift.
        {
          tag: 'watch-one',
          callsign: 'Watch One',
          kind: UnitKind.LightScout,
          x: 2560,
          y: 340,
          depthM: 260,
          role: 'escort',
          pressureRating: 1,
          note: "The watch — the mission's verb is theirs: listen down the drop",
        },
        {
          tag: 'watch-two',
          callsign: 'Watch Two',
          kind: UnitKind.LightScout,
          x: 2690,
          y: 340,
          depthM: 260,
          role: 'escort',
          pressureRating: 1,
          note: '',
        },
      ],
    },
    {
      slot: SURVEY,
      faction: Faction.Bathyarch,
      note: 'The survey pair — the concern, charting the drop under grid right-of-way (§5). Never named; to the plateau it is the sweep, an instrument with a schedule',
      units: [
        // Unarmed in the data although §5 reads "weapons live and irrelevant":
        // in this simulation an armed hull returns fire on its own, and the
        // sweep does not shoot — it files. Cold weapons are how "irrelevant"
        // is spelled in the ECS, and the observable behaviour is the document's.
        //
        // At 300 m, the plateau's own water, and out of the pack's reach by the
        // rule §1 keeps the gardens with (§6). The pack below the lane pursues
        // as shallow as about 500 m and bites 160 m in three dimensions, so at
        // 550 m it killed both corvettes at the lane's west end before 07:00 of
        // an idle run, and the second pass never ran (#1284). Hearing is
        // unchanged: the sweep's ears, the Echo pass and the Drift's all
        // measure range across the sea floor and read depth only through the
        // thermocline factor, and 300 m and 550 m sit on the same side of it.
        {
          tag: 'sweep-one',
          kind: UnitKind.Corvette,
          x: 3300,
          y: 2200,
          depthM: 300,
          note: 'Hydrophones out, holding the east end of the lane until the chart says go',
        },
        {
          tag: 'sweep-two',
          kind: UnitKind.Corvette,
          x: 3350,
          y: 2350,
          depthM: 300,
          note: '',
        },
      ],
    },
  ],

  /**
   * What the force does not carry (§3), as dead affordances with the
   * plateau's reasons shown.
   */
  locks: [
    { ability: 'weapons', reason: "not grown — a garden's watch is ears" },
    { ability: 'torpedoes', reason: "not grown — a garden's watch is ears" },
    { ability: 'mines', reason: "not grown — nothing of ours waits in anybody's water" },
    { ability: 'depthCharges', reason: "not grown — a garden's watch is ears" },
    {
      ability: 'activeSonar',
      reason:
        'never owned — an instrument whose function is to be heard is not a thing a garden grows',
    },
    { ability: 'construction', reason: 'nothing to build — the plateau grows what it needs' },
  ],

  /**
   * §12's "Objective readings, in play", verbatim: the Commune cannot
   * command, so its objectives arrive as statements of what the day holds,
   * and the player learns to hear the ask inside them.
   */
  objectives: [
    {
      id: 'share',
      text: 'The share wants bringing in. We think three loads is a tide.',
      gloss:
        'Hold each Harvester in the Gardens west of the Holdfast for 90 s to load, then bring all three back to the Holdfast.',
      initial: ObjectiveStatus.Pending,
      markerId: 'holdfast',
      viaMarkerId: 'gardens',
      terminal: true,
      // By name: the bread rides Tender Three through the same water, and is no share (§3).
      predicate: {
        kind: 'extract',
        role: 'tender',
        region: 'holdfast',
        count: 3,
        loaded: ['share-one', 'share-two', 'share-three'],
      },
    },
    {
      id: 'jellies',
      text: "The jellies would sit better off the lane. It's loud work; the water's ours for another hour.",
      gloss:
        'Hold Watch One, a Light Scout, on the West Lane for 90 s to move the jellies, loudly, at SIG 45.',
      initial: ObjectiveStatus.Pending,
      markerId: 'west-lane',
      terminal: true,
      // The named load: seated means *this* lift landed, not that some loaded
      // hull wandered the lane.
      predicate: {
        kind: 'extract',
        role: 'escort',
        region: 'west-lane',
        count: 1,
        loaded: 'jellies',
      },
    },
    {
      id: 'gift',
      text: "Teel's landing is short of bread. We're not asking. We're saying it's short.",
      gloss:
        "Pass Tender Three, a Harvester, by the ovens beside the Holdfast to pick up the bread, then take it to Teel's landing.",
      initial: ObjectiveStatus.Pending,
      markerId: 'landing',
      viaMarkerId: 'ovens',
      terminal: true,
      predicate: { kind: 'extract', role: 'tender', region: 'landing', count: 1, loaded: 'gift' },
    },
    {
      id: 'stillness',
      text: 'The sweep is on the drop. The plateaus are going still now.',
      gloss: 'Stop every hull, silent, T+10:12 to T+10:35, 1,200 m clear of it.',
      // First match wins, so the latest comes first.
      states: [
        {
          when: { kind: 'endure', ticks: PASSES[1].untilTick },
          text: "That's the sweep gone by. What it heard is its own to say.",
          gloss: 'Both passes are over: work or rest, until the tide ends at T+16:00.',
        },
        {
          when: { kind: 'endure', ticks: PASSES[1].calledAtTick },
          text: "It's coming back down the drop. The plateaus are going still again.",
          gloss: 'Stop every hull, silent, T+11:40 to T+11:50, 1,200 m clear of it.',
        },
        {
          when: { kind: 'endure', ticks: PASSES[0].untilTick },
          text: "The sweep's lying off the west end. There's tide left, if anybody wants it.",
          gloss: 'Work now; when the sweep moves again, stop every hull, silent.',
        },
      ],
      initial: ObjectiveStatus.Pending,
      // Revealed when the watch calls the sweep — the reading exists because
      // the sweep does. Standing, like the court's silence: in force or not,
      // and never latched (§6). Every hull, because the sweep hears every hull.
      revealAtTick: PASSES[0].calledAtTick,
      predicate: { kind: 'quiet', ceilingSig: STILL_SIG, during: PASSES },
    },
    {
      id: 'turning',
      text: "That's the turning, arriving. Nobody has to answer tonight.",
      gloss: 'Nothing more is asked; the tide ends at T+16:00.',
      initial: ObjectiveStatus.Pending,
      revealAtTick: T(15),
      // Terminal and always met before the tide ends, which is what makes
      // Lost unreachable: Tend cannot be failed, and the count always reads
      // as one of Marr's three sentences (§8). Met at fifteen-fifty whatever
      // the day did, because the turning arrives for every garden.
      terminal: true,
      predicate: { kind: 'endure', ticks: T(15, 50) },
    },
  ],

  /**
   * §9's beat table, in its order. Sixteen minutes, closing at 16:00 as a
   * conclusion.
   */
  beats: [
    // 00:00 — the pack at the foot of the drop, already audible, physically
    // unable to climb: its pursuit band tops out above the plateau's water,
    // and the depth rules are the safety (§1). Released to its own doctrine
    // after placement; it holds its band all mission.
    {
      atTick: 0,
      kind: 'creature',
      tag: 'pack-a',
      species: FaunaSpecies.Draymaw,
      spawnAt: { x: 900, y: 2300, depthM: 890 },
      driveTo: { x: 1000, y: 2250 },
      untilTick: T(0, 20),
      loud: false,
      note: 'The sound of safety: a predator you can always hear and never meet (§7)',
    },
    {
      atTick: 0,
      kind: 'creature',
      tag: 'pack-b',
      species: FaunaSpecies.Draymaw,
      spawnAt: { x: 750, y: 2400, depthM: 890 },
      driveTo: { x: 850, y: 2350 },
      untilTick: T(0, 20),
      loud: false,
      note: '',
    },

    // 00:00 — the gardens waking (§9): four shoals on the farm rows, placed
    // and not driven. Each scatters from any hull within 300 m regardless of
    // SIG, so a tender working a node is announced by light for the length
    // of its load — the tell §4 puts in exactly this water, and the one
    // thing on the plateau the stillness cannot switch off (§4, "Shelf
    // mechanic"; §6's Healthy row, "Lampfry tells everywhere").
    placed(
      'shoal-north',
      FaunaSpecies.Lampfry,
      700,
      350,
      SHOAL_DEPTH_M,
      'The north rows, over the first garden node. A shoal is light, not sound: the sweep never hears one, and the player sees every one'
    ),
    placed('shoal-west', FaunaSpecies.Lampfry, 600, 800, SHOAL_DEPTH_M, ''),
    placed('shoal-mid', FaunaSpecies.Lampfry, 1150, 900, SHOAL_DEPTH_M, ''),
    placed('shoal-east', FaunaSpecies.Lampfry, 1600, 400, SHOAL_DEPTH_M, ''),

    // 00:00 — the jelly lane (§11). The clusters have walked in the current
    // and the lane is louder than the plateau likes; what the 04:30 lift
    // re-seats is this field, and the −0.10 PF within 250 m of each cluster
    // is what the lane is quieter by for every day after (§9).
    ...WEST_LANE_CLUSTERS,

    // 06:00 — the watch calls the sweep (§12), four minutes out.
    {
      atTick: T(6),
      kind: 'say',
      speaker: 'The watch',
      text: "Two on the lane, coming up the chart. Four minutes, we'd say. Teel's people have gone quiet already — you can hear the hush walking.",
      note: 'Hailed and read — the say channel since #381',
    },

    // 10:00 — the first pass. Its ears open twelve seconds into it (§6): they were
    // open from the call, and filed a working plateau four seconds after it.
    {
      atTick: T(10),
      kind: 'move',
      tag: 'sweep-one',
      x: 500,
      y: 2100,
      note: 'The first pass, westward along the lane',
    },
    {
      atTick: T(10),
      kind: 'move',
      tag: 'sweep-two',
      x: 450,
      y: 2250,
      note: '',
    },

    // 11:30 — the second pass, early, opposite direction (§9). It meets the
    // gift run mid-lane, which is the mission's single decision.
    {
      atTick: PASSES[1].calledAtTick,
      kind: 'move',
      tag: 'sweep-one',
      x: 3300,
      y: 2200,
      note: 'The second pass, eastward — early, and nobody on the plateau is told why',
    },
    {
      atTick: PASSES[1].calledAtTick,
      kind: 'move',
      tag: 'sweep-two',
      x: 3350,
      y: 2350,
      note: '',
    },

    // 13:00 — the gift lands, and Teel says the thing she came into this
    // campaign to say (§12).
    {
      atTick: T(13),
      kind: 'say',
      speaker: 'Warden Juno Teel',
      text: "You tend well, and we'll eat well, and I'm grateful. Now hear me on one thing: the storm wasn't the only weather that's coming up that drop, and bread won't be what the next one is short of.",
      note: '',
    },

    // 15:00 — the turning arrives: a call carried plateau to plateau, low and
    // patient, the Commune's own voice travelling its own quiet (§9, §12).
    {
      atTick: T(15),
      kind: 'say',
      speaker: 'The turning',
      text: 'The plateaus are asked to turn a second seeding. Anholt asks it. The count will wait for every garden, and the water will not.',
      note: 'Nothing attacks the player in this mission. This is what arrives instead',
    },

    // 16:00 — the tide ends. Marr reads the day — the reading is the
    // epilogue — and then says the one sentence she should not say aloud
    // (§12). A conclusion, not a failure: the campaign has begun.
    {
      atTick: T(16),
      kind: 'say',
      speaker: 'Tidespeaker Ysolde Marr',
      text: 'We held a whole tide, once, and nobody had to be brave in it. That used to be the ordinary kind.',
      note: 'The sentence she should not say aloud, and does',
    },
    {
      atTick: T(16),
      kind: 'resolve',
      conclusion: true,
      note: 'The tide ends. The day is read as it stands',
    },
  ],

  /**
   * §8's Results, verbatim — Marr's readings. Filed is not an outcome of its
   * own: the runtime appends the sweep's reading to whichever of these the
   * count earned, because filed and unfiled cross with the work freely and
   * the mission does not pretend one cancels the other.
   */
  epilogue: {
    [MissionOutcome.Complete]:
      "The day came back the way we lent it — quiet, fed, unfiled. We'd like you to remember what that felt like. We think you're going to need it.",
    [MissionOutcome.Partial]:
      "Less came in than the bloom offered, and the quiet is where it went. We've paid that price on purpose for two hundred years. We're still not sure the concern understands it is a price.",
    // Unreachable — the turning's terminal reading always lands before the
    // tide ends — and authored identically to the spent day so that if the
    // ladder ever changes underneath this mission, the reading stays one of
    // Marr's and never becomes a defeat (§8: Tend cannot be failed).
    [MissionOutcome.Lost]:
      "Less came in than the bloom offered, and the quiet is where it went. We've paid that price on purpose for two hundred years. We're still not sure the concern understands it is a price.",
  },
};
