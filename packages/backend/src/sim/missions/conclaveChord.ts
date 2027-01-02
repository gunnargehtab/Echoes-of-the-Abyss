/**
 * The Second Chord 4 — Conclave. docs/mission-conclave-chord.md, transcribed.
 *
 * A data literal in `aptitude.ts`' idiom, on `aptitude.ts`' map: the document
 * owns the forces, the water, the beats, the numbers and the text, and where
 * this file and that document disagree one of them is wrong and the fix says
 * which. It is the second mission to resolve `outer-formations`, which is §11's
 * argument rather than a saving — the lattice Aptitude tuned a season ago *is*
 * the standing Vrey has, and a second map would be a second Third.
 *
 * **The mission is a refusal with an objective table under it**, and four
 * things make it the shape it is. All four are data:
 *
 * - **The fight is lost in figures before anybody fires** (§4). Two Cruisers
 *   and five Corvettes is 4,500 hull points and 228.5 a second against the
 *   party's 3,300 and 178.9, over a 900 m gun against a 550 m one. Nothing
 *   here enforces that; it is the roster, seated. campaign.md §2 rule 4's
 *   third and last mission earns its label by arithmetic, so torpedoes are
 *   struck (§3) — twelve shots at 350 damage, with the lances behind them,
 *   would make the label false.
 * - **The lattice is six structures on the player's own party** (§2, §3), at
 *   the Sounding Spire's roster line: SIG 30 idle, HYD 45, 1,800 hull points.
 *   That makes a formation shootable, makes it the player's to lose, and —
 *   because the auto-acquire loop takes the nearest live hostile and does not
 *   exclude structures (§13) — makes it the shield for the hull standing its
 *   voice. §6's best sentence is a consequence of the engine, not a script.
 * - **The interval is at 14:00 and the tide ends thirty seconds later.** The
 *   close carries `conclusion: true`: the interval passes at its appointed
 *   time whatever is standing (§8), and it was appointed before the concern
 *   filed anything.
 * - **`the-rest` is the mission**, and it is failed by a conditional beat
 *   rather than by a predicate, because no predicate can say *nothing has
 *   happened*. See `THE_REST_TICKS` for the twelve ticks that make it read.
 *
 * Three things the format cannot do that the document asks for, each authored
 * as §13's own closest honest approximation rather than invented around:
 *
 * 1. **There is no predicate over what the player holds standing** (§13). The
 *    intended terminal row is *four voices and the Drone stand at 14:30* —
 *    a `build`-shaped predicate with a `tag?` beside the count. What ships is
 *    §8's six `extract` rows over the party plus the keystone rest, which read
 *    the *hulls* and not the *lattice*: a formation the column cored at 05:00,
 *    with a Knight hull in its cell at 14:00, reads as stood. The mission's
 *    argument survives because §6's real defence is at the column's legs.
 * 2. **An `extract` latches** (`isStanding`), and that is what a voice asks: a hull at it *in the
 *    interval*, at any moment from 14:00 to the close (§6, §8). Nothing sooner is read
 *    (`countsFromTick`), so a Corvette clipping a cell's corner at 13:40 has stood nothing. From
 *    #1886 to #2674 it was read at the close alone. Nobody lives at the Drone for more than three
 *    and a half seconds then, and it is the one voice the day is lost without.
 * 3. **No predicate reads the player's own transmissions** (§13, off
 *    docs/mission-the-dome.md §9). `sound` counts the authored `soundings` and
 *    no other emission, so a ping — SIG 95 omnidirectional, at the one moment
 *    eight houses are listening for this house — cannot fail `the-rest`. It
 *    lands on `the-quiet`, which is authored non-terminal on purpose, so a
 *    player who presses it at 14:00 still scores Complete. The document says
 *    so rather than letting a reader assume the ceiling caught it.
 *
 * And one finding this transcription made against its own document, which §7
 * has since been corrected for and §13 records: §7 used to call 3,775 m the
 * cutters' *nearest* Bass stop, against 3,737 m of firing contact, and concluded
 * that a party which has not moved hears nothing at 02:40. 3,775 m is the
 * *farthest* of §5's three stops. From the seat at 4,500, 500 they are 3,590 m
 * (1,000, 1,300), 3,699 m (900, 1,350) and 3,775 m (800, 1,250), so two of the
 * three are inside the Voice's ear and the party does hear the Bass being cut
 * without moving. **§5's stops were the authored fact and are transcribed here
 * unchanged** — the repair belonged in §7's inference and not in the water, and
 * it ran toward a louder telegraph rather than a quieter one, so nothing in §8's
 * telegraph argument moved. The test pins all three distances so the correction
 * cannot be lost again.
 */

import {
  CHORD_CADRE,
  CHORD_CONCLAVE_HEADER,
  CONCLAVE_SPENT_GLOSSES,
  Faction,
  MissionOutcome,
  ObjectiveStatus,
  ResolutionTier,
  SIM,
  StructureKind,
  UnitKind,
} from '@echoes/shared';

import type {
  MissionCycle,
  MissionDefinition,
  MissionObjective,
  MissionPredicate,
  MissionRegion,
  MissionSounding,
  MissionStructure,
} from './types.ts';

/** §9's beat table is mm:ss; the simulation counts ticks. */
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

/**
 * Sim ticks per mission pass — the runtime runs at the Echo cadence
 * (`match.ts`), and this is the unit every clock below is quantised to.
 */
const MISSION_PASS_TICKS = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);

const PLAYER = 0;
/** Reserved and empty, as every campaign mission reserves it. */
const COURT = 1;
/**
 * The works' slot — a filed works order on filed ground, worked by the book
 * (§5). Nobody here is wrong (campaign.md §2 rule 1).
 */
const WORKS = 2;

/** §11 — the Fields' floor, and the Approach's. Every metre of it is Mid-Water. */
const FIELD_FLOOR_M = 1700;
const APPROACH_FLOOR_M = 1450;

/**
 * §3 and §6 — the tone on the Voice's hull: within 400 m of a formation, bow
 * on it, held for twenty seconds at SIG 80. Aptitude's figures, unchanged, and
 * they live in the literal for `MissionSounding`'s stated reason: one mission's
 * authored numbers rather than a rule of the world.
 *
 * **What has changed is what a tone means.** On an ordinary afternoon it is a
 * measurement; on the tide of an appointed interval it is a stroke on the
 * carriage, and §8 reads the first one completed as the conclave called in the
 * Chapter-Master's name.
 */
const SOUND_RADIUS_M = 400;
const SOUND_HOLD_TICKS = 20 * SIM.TICK_HZ;
const SOUND_SIG = 80;
/** §8 — what is left of a tone when the panel says that one is playing: a hull going by holds one for less. */
const TONE_LEFT_S = 14;

/** §4 and §8 — the ceiling, read as a flat scalar and not in the cone. */
const CEILING_SIG = 28;

/** §8 — thirty seconds at Classification, cumulative, across the party. */
const TOLERANCE_TICKS = 30 * SIM.TICK_HZ;

/**
 * §8 and §13 — the keystone rest's clock, and **the twelve is not a rounding**.
 *
 * `endure` is measured from `startedAt`, which `deriveObjectives` stamps the
 * first time it derives the objective — and the runtime's first pass is one
 * Echo interval into the match, not tick zero (`match.ts` increments the tick
 * before it runs the mission). So the row's progress at the close is
 * `T(14, 30) − 12` and not `T(14, 30)`, and a rest authored at the round figure
 * would come due one pass *after* the tide it belongs to: unmet at every close
 * the mission can have, which is a Lost reading on a perfect defence, in the
 * mission whose whole subject is a refusal that was kept.
 *
 * Authored a pass short, it comes due on the close's own pass — which is
 * exactly where §8's tick-order argument needs it, because a tone completed on
 * that same pass fails the row before derivation reaches it.
 */
const THE_REST_TICKS = T(14, 30) - MISSION_PASS_TICKS;

/**
 * One of the six voices — §6's table, whole.
 *
 * The point is the formation, to the metre and unchanged from
 * docs/mission-aptitude.md §6, because these are the same six formations and a
 * document that moved them would be describing a different house. The cell is
 * §6's own 500 m square around it, on the 250 m grid, and it is deliberately
 * larger than the formation: the ask is a Corvette clipping a corner at 85 m/s,
 * not a hull parked in a gun's face.
 */
interface Voice {
  /** Shared by the region, the marker and the sounding — one voice, one id. */
  id: string;
  /** As the readings name it: "Descant", "The Drone". */
  name: string;
  x: number;
  y: number;
  /** The cell's south-west corner (§6). */
  cellX: number;
  cellY: number;
  /**
   * §11 — where a hull is asked to lie, in the cell, where that is not the formation itself: the
   * ring of the chart. Every metre of the cell counts.
   */
  ring?: { x: number; y: number; radiusM: number };
  note: string;
}

/** §6's table, in the document's order — increasing ask, not an enforced one. */
const VOICES: readonly Voice[] = [
  {
    id: 'descant',
    name: 'Descant',
    x: 4300,
    y: 1500,
    cellX: 4000,
    cellY: 1250,
    // West of it, so that the Voice comes past with its side to the formation: the tone holds for five seconds there and not for twenty.
    ring: { x: 4110, y: 1500, radiusM: 80 },
    note: 'Descant — 1,020 m from the seat, 23 s for the Voice. Nothing on the writ goes near it, and the Cruiser takes it because it is already there',
  },
  {
    id: 'tenor',
    name: 'Tenor',
    x: 3200,
    y: 600,
    cellX: 3000,
    cellY: 250,
    note: 'Tenor — 1,304 m, 15 s. Not on the writ, north of everything',
  },
  {
    id: 'treble',
    name: 'Treble',
    x: 3600,
    y: 3100,
    cellX: 3250,
    cellY: 2750,
    // On the Alto’s side of the formation and clear of it, 940 m from that cell: two hulls that leave it
    // together are in the Alto twelve seconds later. They lie there with the column abeam, where it
    // does not classify them; a hundred metres nearer it did in half of the days.
    ring: { x: 3440, y: 3185, radiusM: 60 },
    note: "Treble — 2,751 m, 32 s. Free, unless the hull overshoots south into the Seam, where PF 1.60 classifies a Corvette's cone at 2,371 m",
  },
  {
    id: 'alto',
    name: 'Alto',
    x: 2300,
    y: 3300,
    cellX: 2000,
    cellY: 3000,
    // The corner of the cell nearest Treble.
    ring: { x: 2420, y: 3080, radiusM: 75 },
    note: 'Alto — 3,561 m, 42 s. The whole column stands on it from 10:45: every metre inside the escort’s 900 and one cutter’s 550, and over most of it all three bear at 128.1 a second',
  },
  {
    id: 'bass',
    name: 'Bass',
    x: 900,
    y: 1100,
    cellX: 750,
    cellY: 750,
    note: 'Bass — 3,650 m, 43 s. Free after 05:00, when the column leaves it and never returns. Before that it is the first thing cut',
  },
  {
    id: 'the-drone',
    name: 'The Drone',
    x: 1100,
    y: 3000,
    cellX: 750,
    cellY: 2750,
    // The cheapest metres of the cell (§6).
    ring: { x: 850, y: 2850, radiusM: 95 },
    note: 'The Drone — 4,220 m, 50 s. The relief stands over it from 09:27 and does not leave; the cheapest metre is the north-west corner at 652 m from relief-lead, one Cruiser and neither Corvette, 44.8 a second. KEYSTONE',
  },
];

const voiceBy = (id: string): Voice => VOICES.find((voice) => voice.id === id)!;

/** §8 — the interval: what is read, is read from here to the close. */
const INTERVAL = T(14);
/** §9 — the minute the quiet is asked in, from which every row that runs on is one line (#2674). */
const THE_LAST_MINUTE = T(13, 30);
/** §5, §6 — the escort walks off the Bass at 05:45, and nothing comes back to it. */
const BASS_IS_FREE = T(5, 50);
/** §5 — and off the Drone's water at 11:15, from where a hull can wait north-west of it. */
const WAIT_IS_FREE = T(11, 20);

type Reading = NonNullable<MissionDefinition['rollStates']>[number];

/** Hulls of the party in one of the regions now, or sent there where that will do. */
const inRegion = (region: string, count: number, orBound?: true): MissionPredicate => ({
  kind: 'extract',
  role: 'party',
  region,
  count,
  ...(orBound === undefined ? {} : { orBound }),
});
const ANYBODY: MissionPredicate = { kind: 'survive', role: 'party', count: 0 };
/** Counts down to an hour, on a row whose reading waits for it, and the day before that hour. */
const until = (tick: number): MissionCycle => ({
  fromTick: tick,
  everyTicks: T(60),
  forTicks: T(60),
});
const before = (tick: number): MissionCycle => ({ fromTick: 0, everyTicks: T(60), forTicks: tick });

const FIVE = 'Five voices, and at fourteen one of you at each.';
/**
 * §12 — what the five voices say as one row, and the order of the day with it (#2674). The hours are
 * the concern's own, which Bramm reads on an open channel at 00:30 (§9): an ear has where the column
 * is, and never where it will be.
 */
const THE_FIVE: readonly Reading[] = [
  {
    when: ANYBODY,
    fromTick: INTERVAL,
    text: FIVE,
    gloss:
      'Now send a hull into each ring still on the chart, and two together into the Alto’s: one alone is sunk on the way.',
    markerId: null,
  },
  // Who has taken the rings in any order has a hull where the column is about to be.
  {
    when: inRegion('alto', 1, true),
    fromTick: T(9),
    text: FIVE,
    gloss:
      'Take every hull out of the Alto ring and back to Treble until T+14:00: the column comes to cut it at T+10:30, and sinks who lies there.',
    markerId: 'alto',
    viaMarkerId: 'treble',
  },
  {
    when: inRegion('bass', 1, true),
    fromTick: T(0, 31),
    during: before(BASS_IS_FREE),
    text: FIVE,
    gloss:
      'Take every hull out of the Bass ring and back to the Approach until T+05:50: the column comes to cut it at T+02:30, and sinks who lies there.',
    markerId: 'bass',
  },
  // Six hulls are enough for all six voices, and for the two that the Alto takes.
  ...(
    [
      ['descant', 1],
      ['tenor', 1],
      ['treble', 2],
    ] as const
  ).map(([region, count]): Reading => ({
    when: { kind: 'survive', role: 'party', count: 6 },
    unless: inRegion(region, count, true),
    text: FIVE,
    gloss:
      'Send the Voice, your Cruiser, into the Descant ring, one Corvette into Tenor’s and two into Treble’s: no gun comes near those three.',
    markerId: region,
  })),
  // And with one lost already the Alto is the one that goes short.
  ...['descant', 'tenor', 'treble'].map((region): Reading => ({
    when: ANYBODY,
    unless: inRegion(region, 1, true),
    text: FIVE,
    gloss:
      'Send one hull into each of the Descant, Tenor and Treble rings first: no gun comes near those three. The others wait at the Approach.',
    markerId: region,
  })),
  {
    when: inRegion('approach', 1),
    unless: inRegion('bass', 2, true),
    fromTick: BASS_IS_FREE,
    text: FIVE,
    gloss:
      'Send every hull left at the Approach into the Bass ring: the column has gone on from it. One is for the Bass, and one for the Drone.',
    markerId: 'bass',
  },
  {
    when: ANYBODY,
    unless: inRegion('bass', 1, true),
    fromTick: BASS_IS_FREE,
    text: FIVE,
    gloss:
      'Send a hull that no other ring needs into the Bass ring: the column has gone on from it, and does not come back.',
    markerId: 'bass',
  },
  {
    when: inRegion('approach', 1),
    during: before(BASS_IS_FREE),
    text: FIVE,
    gloss:
      'Hold them there, and keep the others at the Approach until T+05:50: the column cuts the Bass first, and has gone on from it by then.',
    until: until(BASS_IS_FREE),
    markerId: null,
  },
  {
    when: inRegion('treble', 2, true),
    text: FIVE,
    gloss:
      'Hold them in their rings: whoever is inside one from T+14:00 has stood it. The two at Treble go into the Alto together then.',
    until: until(INTERVAL),
    markerId: null,
  },
  {
    when: ANYBODY,
    text: FIVE,
    gloss: 'Hold them in their rings: whoever is inside one from T+14:00 has stood it.',
    until: until(INTERVAL),
    markerId: null,
  },
];

const THE_ALTO = 'Alto is stood.';
/** One hull alone was sunk on the way from every side it was tried, and two together got one in. */
const THE_ALTO_ALONE: readonly Reading[] = [
  {
    when: inRegion('alto', 1, true),
    fromTick: INTERVAL,
    text: THE_ALTO,
    gloss: 'A hull is on its way into the Alto ring: one pass counts.',
  },
  {
    when: inRegion('treble', 2),
    fromTick: INTERVAL,
    text: THE_ALTO,
    gloss:
      'Now send both Corvettes at Treble into the Alto ring together, in one click: one hull alone is sunk on the way.',
    viaMarkerId: 'treble',
  },
  {
    when: ANYBODY,
    fromTick: INTERVAL,
    text: THE_ALTO,
    gloss:
      'Two hulls sent into the Alto ring together can stand it. One alone is sunk on the way by the column: with no two to send, leave it.',
  },
];

const THE_DRONE = 'The Drone is stood. The chord does not certify without it.';
/** Once it is asked for. Six rows are on the panel then, and each has a line or two (#2674). */
const THE_DRONE_NOW = 'The Drone is stood.';
const THE_DRONE_BY_THE_HOUR: readonly Reading[] = [
  {
    when: inRegion('the-drone', 1, true),
    fromTick: INTERVAL,
    text: THE_DRONE_NOW,
    gloss: 'A hull is on its way into the Drone ring: one pass counts.',
  },
  {
    when: inRegion('the-wait', 1),
    fromTick: INTERVAL,
    text: THE_DRONE_NOW,
    gloss: 'Now send the hull at the waiting place into the Drone ring.',
    viaMarkerId: 'the-wait',
  },
  {
    when: ANYBODY,
    fromTick: INTERVAL,
    text: THE_DRONE_NOW,
    gloss: 'Now send a hull into the Drone ring, from the north-west.',
  },
  {
    when: inRegion('the-drone', 1, true),
    fromTick: T(0, 31),
    text: THE_DRONE,
    gloss:
      'Take every hull out of the Drone ring and back to the Approach until T+14:00: guns stand over it from T+05:00, and nothing sooner is counted.',
  },
  {
    when: inRegion('the-wait', 1, true),
    fromTick: WAIT_IS_FREE,
    text: THE_DRONE,
    gloss:
      'Keep a hull at the waiting place, and send it into the Drone ring at T+14:00. One pass counts, and a hull sunk there is back next mission.',
    viaMarkerId: 'the-wait',
    until: until(INTERVAL),
  },
  {
    when: inRegion('bass', 2),
    fromTick: WAIT_IS_FREE,
    text: THE_DRONE,
    gloss:
      'Send one of the two at the Bass to the waiting place, out of reach of the guns that stand over the Drone.',
    viaMarkerId: 'the-wait',
  },
  // Straight across from Treble, Descant or the Approach passes under the relief.
  {
    when: ANYBODY,
    fromTick: WAIT_IS_FREE,
    text: THE_DRONE,
    gloss:
      'Send a hull into the Bass ring, and on from there to the waiting place: any other way goes under the guns over the Drone.',
    markerId: 'bass',
    viaMarkerId: 'the-wait',
  },
  {
    when: ANYBODY,
    fromTick: T(0, 31),
    text: THE_DRONE,
    gloss:
      'Keep every hull clear of the Drone until T+14:00. The column comes to it at T+05:00, and another stands over it from T+09:00 to the close.',
    until: until(WAIT_IS_FREE),
  },
];

/** §6 — the cell, 500 m on a side, on the 250 m grid. */
const CELL_M = 500;
const cell = (voice: Voice): MissionRegion => ({
  id: voice.id,
  x: voice.cellX,
  y: voice.cellY,
  widthM: CELL_M,
  heightM: CELL_M,
  note: voice.note,
});

/** §3 — every tone is rigged to the Voice's hull, and there are six of them. */
const tone = (voice: Voice): MissionSounding => ({
  id: voice.id,
  tag: 'the-voice',
  x: voice.x,
  y: voice.y,
  radiusM: SOUND_RADIUS_M,
  holdTicks: SOUND_HOLD_TICKS,
  sig: SOUND_SIG,
  note: `A tone at ${voice.name} on the tide of an interval is a stroke on the carriage — the one act that fails the rest`,
});

/** §3 — a formation carries the Spire's stat line and nothing else about it. */
const formation = (voice: Voice): MissionStructure => ({
  tag: voice.id,
  kind: StructureKind.SoundingSpire,
  x: voice.x,
  y: voice.y,
  depthM: FIELD_FLOOR_M,
  note: `${voice.name} — SIG 30 idle, HYD 45, 1,800 hull points. Nine and a half seconds of a works column`,
});

/**
 * One voice's terminal row — §8's table, region by region.
 *
 * The two readings are the document's own template, placeholder and all
 * ("*\<Voice\> was stood.*" · "*\<Voice\> was not stood. The interval passed it
 * as drift.*"), so assembling them from the name transcribes §8 rather than
 * inventing the kind of line campaign.md §10 forbids. The `text` is authored
 * per row instead, because Descant's carries the rule and the Drone's carries
 * the keystone.
 */
const stood = (
  id: string,
  text: string,
  gloss: string,
  /** §12's line for the party that has nobody left: any one hull answers the row, so only then. */
  nobody: string,
  more: Partial<MissionObjective> = { inRoll: true }
): MissionObjective => {
  const voice = voiceBy(id);
  return {
    id: `${id}-stood`,
    text,
    gloss,
    spentGlosses: [{ spent: CHORD_CADRE, gloss: nobody }],
    initial: ObjectiveStatus.Pending,
    markerId: id,
    terminal: true,
    // §8: on the panel from the start, and read in the interval alone — a hull that happened to be
    // at the Bass at 04:00 has not stood the Bass, and one that passes the Drone at 14:08 has.
    countsFromTick: INTERVAL,
    predicate: { kind: 'extract', role: 'party', region: id, count: 1 },
    reading: {
      met: `${voice.name} was stood.`,
      unmet: `${voice.name} was not stood. The interval passed it as drift.`,
    },
    ...more,
  };
};

export const CHORD_CONCLAVE: MissionDefinition = {
  ...CHORD_CONCLAVE_HEADER,
  doc: 'docs/mission-conclave-chord.md',
  playerSlot: PLAYER,
  playerFaction: Faction.Hadron,
  courtSlot: COURT,
  /** §2 — the Drift is not populated: no fauna seeded and none authored. */
  fauna: false,
  /**
   * §4 — twenty-eight, and this time a **flat scalar**. Aptitude's twenty-eight
   * was in the cone, a figure with a bearing attached; the Order is not being
   * heard by somebody at a bearing here, it is being listened for at an
   * appointed moment by eight houses at once, and direction is no help against
   * the whole compass. Five hulls clear it standing still. The Voice does not
   * clear it at all, which is why the refusal is a button.
   */
  sigBudget: CEILING_SIG,
  /**
   * No silence order and no array to lend (§4): the ceiling is an objective the
   * party meets at the close or does not, read out rather than ranked, so the
   * ledger never runs and nothing is withdrawn. Silent Running is present and,
   * for the first time in this campaign, right — the mission asks for a scalar
   * and no angle fixes 55 against 28.
   */
  silenceCeilingSig: 100,
  debtCapS: 0,
  /** No held freight: a party told not to win moves on its own orders. */
  escortRadiusM: 0,

  /**
   * §11 — seven regions, and no new geometry: six 500 m cells around the six
   * voices and a restatement of the Approach. The map literal carries the
   * Fields, the Approach and the Seam and is not touched.
   *
   * **No `pressureBonus` anywhere**, and the absence is authored rather than
   * forgotten: every metre here is Mid-Water and every hull PR-2, so a grant
   * would rate water that is already habitable. §10 files that as the thing
   * this map cannot teach.
   */
  regions: [
    ...VOICES.map(cell),
    {
      id: 'approach',
      x: 3750,
      y: 0,
      widthM: 1250,
      heightM: 1000,
      note: "The Third's Approach — the chapter-house's own water, at 1,450 m. The party sets out from it, and the 250 m between it and the Fields is 490 m of a cutter's 550 and 865 m of the escort's 900",
    },
    {
      id: 'the-wait',
      x: 340,
      y: 2500,
      widthM: 200,
      heightM: 200,
      note: 'Where a hull waits for the Drone, 900 m and more from every gun that stands over it. Counted by nothing: the panel asks whether somebody is there (#2674)',
    },
  ],

  /**
   * §3 — six tones on the Voice's hull, one at each voice, and the mission
   * asks the player to take none of them. The `sound` tally is monotone from
   * tick zero and has no window (§13), which the document prices rather than
   * patches: a formation sounded at 05:00 is a call at 05:00, and a stroke
   * nobody appointed is worse than one somebody did.
   */
  soundings: VOICES.map(tone),

  /**
   * §8, §11 — six markers, one per voice, and on the chart from the start (#2660, #2674): a row has
   * forbidden the Cruiser something at *one of the six markers* since 00:00. The ring is where a hull
   * is asked to lie, and the cell is what is measured, so it is the widest circle the cell holds
   * about the voice (#1971, docs/ui-ux.md §10.5), or a smaller one where the voice has a better place
   * in its cell (`Voice.ring`).
   */
  markers: [
    ...VOICES.map((voice) => ({
      id: voice.id,
      label:
        voice.id === 'the-drone'
          ? 'The Drone. The chord does not certify without it.'
          : `${voice.name}. A hull at the voice, under the ceiling, for the interval.`,
      name: voice.name,
      // A cutter stands 98 m from the middle of the Alto's: the click was an attack on it, and the two
      // that were to run in stopped short to fire.
      into: true as const,
      ...(voice.ring ?? {
        x: voice.x,
        y: voice.y,
        radiusM: Math.min(
          voice.x - voice.cellX,
          voice.cellX + CELL_M - voice.x,
          voice.y - voice.cellY,
          voice.cellY + CELL_M - voice.y
        ),
      }),
    })),
    {
      id: 'the-wait',
      label: 'Out of reach of the guns over the Drone. A hull waits here for the interval.',
      name: 'The waiting place',
      into: true,
      x: 440,
      y: 2600,
      radiusM: 70,
    },
  ],

  parties: [
    {
      slot: PLAYER,
      faction: Faction.Hadron,
      note: "The Third's party — the same six hulls under Voice Ren Kalliso that tuned this lattice a season ago, put back on the same ground for the opposite reason (§2, §3), and the six formations they are here not to call",
      units: [
        /**
         * Kalliso's hull, the party's ears, and the hull the six tones are
         * rigged to. It idles at 55 against a ceiling of 28 and no bearing
         * fixes that — §4's fourth movement, and the reason Silent Running is
         * finally the right button for this faction.
         *
         * Generic hulls flying Knight colours, unchanged from
         * docs/mission-aptitude.md §3 and restated because §4's arithmetic is
         * quoted off it: a louder roster moves every distance below outward
         * together without changing which side of the trade wins.
         */
        // §2 — "the same six hulls under Voice Ren Kalliso": each carries the
        // cadre id Nineteen gave it (`nineteen.ts`, `hull`), so a hull the
        // Rest kept is not seated here, and the six `extract` rows count what
        // the Order actually has (`roster.ts`, `fieldDefinition`).
        {
          tag: 'the-voice',
          kind: UnitKind.Cruiser,
          x: 4500,
          y: 500,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          cadre: 'voice',
          armed: true,
          souls: 12,
          note: 'The Voice — 55 idle / 65 live, HYD 65, 1,200 hull points, 150 at 900 m. Twelve aboard',
        },
        {
          tag: 'first',
          kind: UnitKind.Corvette,
          x: 4300,
          y: 400,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          cadre: 'first',
          armed: true,
          souls: 5,
          note: "The working hulls — 28 at cruise, which is exactly the interval's ceiling and the one piece of luck the Third has. Five of them, and six voices, and this tide the two counts are one number",
        },
        {
          tag: 'second',
          kind: UnitKind.Corvette,
          x: 4700,
          y: 400,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          cadre: 'second',
          armed: true,
          souls: 5,
          note: '',
        },
        {
          tag: 'third',
          kind: UnitKind.Corvette,
          x: 4200,
          y: 600,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          cadre: 'third',
          armed: true,
          souls: 5,
          note: '',
        },
        {
          tag: 'fourth',
          kind: UnitKind.Corvette,
          x: 4800,
          y: 600,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          cadre: 'fourth',
          armed: true,
          souls: 5,
          note: '',
        },
        {
          tag: 'fifth',
          kind: UnitKind.Corvette,
          x: 4500,
          y: 700,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          cadre: 'fifth',
          armed: true,
          souls: 5,
          note: '',
        },
      ],
      /**
       * §3 — the lattice, prebuilt on the player's own party at the six voice
       * points. Structures and not emitters, which §13 calls the honest reason
       * they are structures at all: no gun acquires an emitter by itself, so the
       * column could not core one, which is exactly backwards here.
       *
       * **Nothing pairs.** docs/mission-standing-wave.md §4 offers a node the
       * nearest unpaired node of the same commander within 1,500 m *at the
       * moment it completes*, and nothing here completes: these six were cut
       * and corrected thirty years ago, and a prebuilt structure skips the
       * construction path it would have to finish to be offered one. Worth
       * stating rather than assuming, because Tenor to Descant is 1,421 m,
       * Treble to Alto 1,315 and Alto to the Drone 1,237 — a lattice that
       * paired would lay corridors of sonic damage and PF 2.00 across the exact
       * cells §6 asks six hulls to stand in at 14:00.
       *
       * The PR grant is live and inert: every metre is Mid-Water and every hull
       * PR-2, so no grant is load-bearing, the Spires never go to 80, and they
       * hum at 30 all tide, which is the Fields ringing.
       */
      structures: VOICES.map(formation),
    },
    {
      slot: WORKS,
      faction: Faction.Bathyarch,
      note: "The works — a filed works order on filed ground, worked by the book (§5). Every seat is deliberately outside its own gun's reach of a formation, because a column seated 600 m from a Spire would core the Bass before the writ was read",
      units: [
        {
          tag: 'the-hold',
          kind: UnitKind.Harvester,
          x: 150,
          y: 2000,
          depthM: FIELD_FLOOR_M,
          note: 'The coring barge — 18 idle / 40 under way, HYD 30, 300 hull points, unarmed, and the slow part of every leg at 40 m/s',
        },
        {
          tag: 'escort',
          kind: UnitKind.Cruiser,
          x: 300,
          y: 2100,
          depthM: FIELD_FLOOR_M,
          armed: true,
          note: "The column's ears and the listener every distance in §4 is quoted against — HYD 65, 150 at 900 m on a 3.75 s cycle. 1,166 m from the Bass at its seat, against a 900 m gun",
        },
        {
          tag: 'cutter-one',
          kind: UnitKind.Corvette,
          x: 250,
          y: 1900,
          depthM: FIELD_FLOOR_M,
          armed: true,
          note: 'Their guns are the cutters: 50 at 550 m on a 1.8 s cycle, 83.3 a second between the three of them, and a formation is cored by being fired on',
        },
        {
          tag: 'cutter-two',
          kind: UnitKind.Corvette,
          x: 250,
          y: 2100,
          depthM: FIELD_FLOOR_M,
          armed: true,
          note: '',
        },
        {
          tag: 'cutter-three',
          kind: UnitKind.Corvette,
          x: 400,
          y: 2000,
          depthM: FIELD_FLOOR_M,
          armed: true,
          note: 'The nearest seat to a formation on the map — 1,030 m from the Bass, against a 550 m gun',
        },
        {
          tag: 'relief-lead',
          kind: UnitKind.Cruiser,
          x: 100,
          y: 2900,
          depthM: FIELD_FLOOR_M,
          armed: true,
          note: "The second element out of the Holding, standing 1,005 m off the Drone. From 09:27 it is the only gun that reaches the Drone cell's north-west corner",
        },
        {
          tag: 'relief-one',
          kind: UnitKind.Corvette,
          x: 100,
          y: 3050,
          depthM: FIELD_FLOOR_M,
          armed: true,
          note: 'At 28, this hull reaches a Knight Corvette’s HYD 50 from 2,129 m — which is a party that has already gone west and nobody else',
        },
        {
          tag: 'relief-two',
          kind: UnitKind.Corvette,
          x: 250,
          y: 2950,
          depthM: FIELD_FLOOR_M,
          armed: true,
          note: '',
        },
      ],
    },
  ],

  /**
   * §3 — what the party does not carry, with the Order's own reasons attached
   * (docs/ui-ux.md §7 greys an affordance out *with the reason*).
   *
   * **Active sonar is not here, and that is the entry that matters.** It was
   * handed over in docs/mission-nineteen.md and is not taken back: it is priced
   * rather than fenced, at SIG 95 omnidirectional in front of eight listening
   * houses. §13 states plainly what that leaves unpriced — the ping costs a
   * reading and not a rung — and the Order carries the rest in its register.
   */
  locks: [
    {
      ability: 'torpedoes',
      reason: 'nothing is launched or raised on the tide of an interval',
    },
    {
      ability: 'construction',
      reason: 'nothing is launched or raised on the tide of an interval',
    },
  ],

  /**
   * §8's table, in authored order, because the readings print in that order
   * beneath whichever epilogue the count earned.
   *
   * Seven terminal rows and two keystones, which is exactly §8's ladder: all
   * seven met is Complete, some met with both keystones standing is Partial,
   * and either keystone unmet is Lost whatever else came home. `the-quiet` and
   * `the-count` are readings rather than rungs and close nothing — §13 defends
   * the first of those decisions at length and states what it costs.
   */
  rollStates: THE_FIVE,
  objectives: [
    stood(
      'descant',
      'Descant is stood. A hull at the voice, under the ceiling, for the interval.',
      'Have one hull inside the Descant ring between T+14:00 and the close at T+14:30. No gun comes near it.',
      'No hull sails to be inside the Descant ring at T+14:00: all six were lost in Nineteen.'
    ),
    stood(
      'tenor',
      'Tenor is stood.',
      'Have one hull inside the Tenor ring between T+14:00 and the close at T+14:30. No gun comes near it.',
      'No hull sails to be inside the Tenor ring at T+14:00: all six were lost in Nineteen.'
    ),
    stood(
      'treble',
      'Treble is stood.',
      'Have one hull inside the Treble ring between T+14:00 and the close at T+14:30. No gun comes near it.',
      'No hull sails to be inside the Treble ring at T+14:00: all six were lost in Nineteen.'
    ),
    stood(
      'alto',
      THE_ALTO,
      'Have one hull inside the Alto ring between T+14:00 and the close at T+14:30. The column stands on it from T+10:45.',
      'No hull sails to be inside the Alto ring at T+14:00: all six were lost in Nineteen.',
      { inRoll: true, states: THE_ALTO_ALONE, statesWhileOpen: true }
    ),
    stood(
      'bass',
      'Bass is stood.',
      'Have one hull inside the Bass ring between T+14:00 and the close at T+14:30. The column is on it until T+05:45, and not after.',
      'No hull sails to be inside the Bass ring at T+14:00: all six were lost in Nineteen.'
    ),
    stood(
      'the-drone',
      THE_DRONE,
      'Have one hull inside the Drone ring between T+14:00 and the close at T+14:30. Guns stand over it: one pass counts. A hull lost here is back next mission.',
      'This mission can only end lost: it takes a hull inside the Drone ring at T+14:00, and all six were lost in Nineteen.',
      { keystone: true, inRoll: 'met', states: THE_DRONE_BY_THE_HOUR, statesWhileOpen: true }
    ),
    {
      id: 'the-rest',
      text: "The interval is the Third's. Nothing is struck. A rest is written down, it is played, and it is not an absence.",
      gloss:
        'Once in its ring, keep the Voice, your Cruiser, in Silent Running until T+14:30: awake 20 s within 400 m of a voice and facing it, it plays the tone.',
      spentGlosses: CONCLAVE_SPENT_GLOSSES['the-rest'],
      states: [
        {
          when: ANYBODY,
          whileTone: TONE_LEFT_S,
          text: 'The tone is on the carriage. It is not struck yet.',
          gloss: 'The Voice is playing the tone: take it Silent Running now.',
        },
        {
          when: ANYBODY,
          onceGone: 'the-voice',
          text: 'The Voice is lost, and the tone with it. Nothing is struck.',
          gloss:
            'The tone must not play before T+14:30, and nothing can play it: the Voice, your Cruiser, is sunk.',
          spentGlosses: CONCLAVE_SPENT_GLOSSES['the-rest'],
        },
        {
          when: ANYBODY,
          fromTick: THE_LAST_MINUTE,
          text: 'Nothing is struck.',
          gloss: 'Keep the Voice silent until T+14:30, or turned from every voice.',
        },
      ],
      statesWhileOpen: true,
      initial: ObjectiveStatus.Pending,
      terminal: true,
      keystone: true,
      /**
       * §8 — an `endure` run out over the mission's whole length, shown from
       * 00:00 and failed by a conditional beat rather than by a predicate,
       * because no predicate can say *nothing has happened*.
       *
       * The tick order holds it in both directions and the document states it
       * rather than assuming it: conditional beats fire after every tally and
       * immediately before derivation, derivation skips a `Failed` row for
       * good, and the `resolve` is deferred until after derivation on its own
       * tick. So a tone completed on the 14:30 pass fails the rest before the
       * endure could read Met, and an endure due on the resolve pass reads Met
       * beneath a conclusion. See `THE_REST_TICKS` for why it is due on the
       * pass and not on the tick.
       */
      predicate: { kind: 'endure', ticks: THE_REST_TICKS },
      reading: {
        met: 'Nothing was struck. The Third was heard not calling, at every interval where it could have.',
        unmet:
          'The Third called. The count is entered in an order the Chapter-Master did not choose.',
      },
    },
    {
      id: 'the-quiet',
      text: 'The Third is quiet at its own interval.',
      gloss: 'Keep every hull at SIG 28 or less, the Cruiser in Silent Running.',
      // Here and not in the shared header: a row that comes at 13:30 is not one the briefing lists.
      spentGlosses: [
        {
          spent: CHORD_CADRE,
          gloss: 'Nothing to keep quiet: all six of your hulls were lost in Nineteen.',
        },
        {
          spent: ['voice'],
          gloss:
            'Keep every hull at SIG 28 or less; the Voice, your Cruiser, was lost in Nineteen.',
        },
      ],
      initial: ObjectiveStatus.Pending,
      revealAtTick: THE_LAST_MINUTE,
      /**
       * Non-terminal on purpose (§13): `quiet` is standing and re-derived every
       * tick, so as a rung it would flip the whole outcome on one tick's SIG —
       * a Corvette firing at 38 in the last second would demote a Complete tide
       * to Partial. The Order reads a courtesy out; it does not rank one
       * against a voice.
       *
       * And it reads a **role**, never the player's whole slot, which is
       * load-bearing exactly here: six formations humming at 30 would otherwise
       * fail a ceiling of 28 from tick zero, in the one mission where that is
       * fatal to the subject.
       */
      predicate: { kind: 'quiet', role: 'party', ceilingSig: CEILING_SIG },
      reading: {
        met: 'The Third was quiet at the interval.',
        unmet:
          'The Third was heard at its own interval, and what is heard at an interval is a stroke.',
      },
    },
    {
      id: 'the-count',
      text: 'A concern is coring under a writ. What is classified of the party is filed, and the escort defines obstruction.',
      gloss: 'How long your hulls have been classified; at 30 s the survey files a contact.',
      states: [
        {
          when: ANYBODY,
          fromTick: THE_LAST_MINUTE,
          text: 'What is classified of the party is filed.',
          gloss: 'At 30 s of your hulls classified the survey files a contact.',
        },
      ],
      statesWhileOpen: true,
      // A record, not a budget: the concern's filing, which meeting is not bad news for (#1883).
      record: true,
      initial: ObjectiveStatus.Pending,
      // The concern's documented reflex, cumulative and capped, and meeting it
      // is not bad news — docs/mission-aptitude.md §5's tolerance, carried
      // forward to the same concern on the same ground a year later.
      predicate: {
        kind: 'tolerance',
        ticks: TOLERANCE_TICKS,
        tier: ResolutionTier.Classification,
        // And not the formations, which the column has classified from its own seats since before it
        // moved: they spent the record at 00:30, whatever the party did (#2674).
        hulls: true,
      },
      reading: {
        met: 'The concern classified the party at length and filed it. The ground was filed first, which the register will say is the whole of the difference.',
        unmet:
          'Nothing was filed against the Third this tide. The writ is discharged on its own terms and the formations are entered as worked.',
      },
    },
  ],

  /**
   * §9's beat table — **the world's clock, not the player's**. The column's
   * legs and the chapter channel are scheduled; where the party is at any tick
   * is the player's business, and a party that intervenes moves every
   * consequence the document brackets.
   *
   * The legs are authored so the column is never walking whole (§4, §13): a
   * scripted hull under a move order holds its fire, so the escort's three
   * walks are covered by three standing cutters, the cutters' three by a
   * standing Cruiser, and from 09:27 the relief stands over the Drone and does
   * not move again. Each hull moves at its own roster speed — Corvette 85 m/s,
   * Cruiser 45, Harvester 40 — so one order to four hulls arrives spread over
   * seventeen seconds on the first leg and twenty-three on the second, which is
   * what a works column looks like when the barge is the slow part (§13).
   */
  beats: [
    {
      atTick: 0,
      kind: 'say',
      speaker: 'Chapter-Master Halden Vrey',
      text: 'Good. You have stood this ground before and you stood it quiet, and the only thing that has changed is what is standing on it. The interval is at fourteen. It is the Third’s, it is appointed, and the Order will be listening at it, because that is the whole of what an interval is. What the other eight houses will hear from this house at fourteen is nothing. I would like you to understand that the nothing is the instruction.',
      note: '§9, §12 — Vrey sets the interval. Hailed and read: the say channel since #381',
    },
    {
      atTick: T(0, 30),
      kind: 'say',
      speaker: 'Surveyor Ade Bramm, on the works channel',
      voice: 'concern',
      text: 'Works order for the shift: three formations, cored to the registry’s grade. The north-west one from two-thirty, the south-west one from five, the south one from ten-thirty, and the relief stands over the second from nine to the end of the shift. The ground is filed. Nothing that does not obstruct will be fired upon, and the escort defines obstruction.',
      note: '§9 — the writ, filed and read out by the party that will execute it, its hours with it (#2674). A document rather than an alarm, and the mission’s telegraph eleven and a half minutes early',
    },

    // 02:30 — the first leg, and the writ's first formation. The cutters stand
    // at ~02:40, ~02:43 and ~02:40 (851, 1,097 and 820 m at 85 m/s) and the
    // hold at ~02:57 (1,061 m at 40). Unopposed the Bass comes apart at about
    // 02:55, on the player's own panel, with eleven and a half minutes to run.
    {
      atTick: T(2, 30),
      kind: 'move',
      tag: 'cutter-one',
      x: 800,
      y: 1250,
      note: '§5 — the cutters onto the Bass. 180–250 m off the formation, which is why the column shoots the formation and not the hull beside it',
    },
    { atTick: T(2, 30), kind: 'move', tag: 'cutter-two', x: 1000, y: 1300, note: '' },
    { atTick: T(2, 30), kind: 'move', tag: 'cutter-three', x: 900, y: 1350, note: '' },
    {
      atTick: T(2, 30),
      kind: 'move',
      tag: 'the-hold',
      x: 900,
      y: 1250,
      note: 'The barge, ordered with them and arriving seventeen seconds behind: 1,061 m at 40 m/s',
    },
    {
      atTick: T(3),
      kind: 'move',
      tag: 'escort',
      x: 700,
      y: 1400,
      note: "§5, §7 — half a minute behind three cutters that need 21.6 seconds, so unopposed it arrives twenty-three seconds after the Bass has gone and never fires. Its walk is the only thing that crosses the Voice's ear in the first five minutes: inside 4,245 m from about 03:07, and outside it again the moment it stands at 3,905 m",
    },

    // 05:00 — the second leg, onto the Drone. Cutters standing ~05:18–05:21,
    // the hold ~05:42, and the Drone cut at about 05:35 if nothing has stood in
    // front of it.
    {
      atTick: T(5),
      kind: 'move',
      tag: 'cutter-one',
      x: 1000,
      y: 2850,
      note: "§5 — the writ's second formation. From here the Bass is free and the column never returns to it",
    },
    { atTick: T(5), kind: 'move', tag: 'cutter-two', x: 1200, y: 2850, note: '' },
    { atTick: T(5), kind: 'move', tag: 'cutter-three', x: 1100, y: 3150, note: '' },
    { atTick: T(5), kind: 'move', tag: 'the-hold', x: 1100, y: 2900, note: '' },
    {
      atTick: T(5, 45),
      kind: 'move',
      tag: 'escort',
      x: 900,
      y: 2900,
      note: '§7 — twenty-nine seconds of the same smudge, ending outside the Voice’s ear at 4,327 m',
    },

    {
      atTick: T(8),
      kind: 'say',
      speaker: 'Chapter-Master Halden Vrey, on the chapter channel',
      text: 'The interval is at fourteen. I have the standing and I am telling you now, so that nobody is surprised at fourteen: I will not be using it. The Choirmaster is listening. I would like her to hear that. I will be in the chord, and you will not hear me there, which is the point of a chord.',
      note: '§12 — the mission, said out loud, eight minutes before the mission',
    },

    // 09:00 — the relief closes on the Drone's water and does not move again.
    // From here the column is two Cruisers and five Corvettes, which is the
    // arithmetic the briefing quoted at 00:00.
    {
      atTick: T(9),
      kind: 'move',
      tag: 'relief-lead',
      x: 1300,
      y: 3100,
      note: '§5, §6 — standing by ~09:27, 652 m from the Drone cell’s north-west corner, and it does not move again',
    },
    { atTick: T(9), kind: 'move', tag: 'relief-one', x: 1350, y: 3250, note: '' },
    { atTick: T(9), kind: 'move', tag: 'relief-two', x: 1250, y: 3300, note: '' },
    {
      atTick: T(9, 30),
      kind: 'say',
      speaker: 'Voice Ren Kalliso, to nobody in particular',
      text: 'That is a works order played in tune. Whoever set those cutters set them a fourth apart and will never know it, and I am the only person in this water who can hear it, and it is the least useful thing I have ever been able to do. They did not even hear that.',
      note: '§9, §13 — on the clock rather than on a condition, because every predicate is a query over the player’s own force and "the column has lost a cutter" is inexpressible. Written to be true whether or not the player has taken one',
    },

    // 10:30 — the third and last formation on the writ. Cutters standing
    // ~10:45 (1,237 m each), the hold ~11:01, the Alto cut at about 10:59.
    {
      atTick: T(10, 30),
      kind: 'move',
      tag: 'cutter-one',
      x: 2200,
      y: 3150,
      note: '§5 — onto the Alto, and every stop is on Fields ground at 1,700 m: the southernmost, 2,300, 3,450, is 50 m north of the Seam',
    },
    { atTick: T(10, 30), kind: 'move', tag: 'cutter-two', x: 2400, y: 3150, note: '' },
    { atTick: T(10, 30), kind: 'move', tag: 'cutter-three', x: 2300, y: 3450, note: '' },
    { atTick: T(10, 30), kind: 'move', tag: 'the-hold', x: 2300, y: 3200, note: '' },
    {
      atTick: T(11, 15),
      kind: 'move',
      tag: 'escort',
      x: 2100,
      y: 3200,
      note: '§9 — standing ~11:43. The column is on the Alto and the relief is on the Drone, and the two hardest voices are the two the player has left',
    },

    {
      atTick: T(13, 30),
      kind: 'say',
      speaker: 'Chapter-Master Halden Vrey',
      text: 'Thirty seconds. Six voices, and the ceiling is twenty-eight. Stand them. A tone at a voice is a stroke on the carriage and the houses will hear it as mine.',
      note: '§9, §12 — the tick the six voices and the quiet are revealed, and the beat that hands them over shares it, as the format requires',
    },
    {
      atTick: T(14),
      kind: 'say',
      speaker: 'Choirmaster Ivane Sull, from the Ninth',
      text: 'Heard.',
      note: '§9, §12 — the interval, whatever is standing. One word, where the Directorate would have said "entered" and meant a record rather than a person',
    },
    {
      atTick: T(14, 30),
      kind: 'say',
      speaker: 'Choirmaster Ivane Sull, at the close',
      text: 'Heard. — The window is what I wrote to the houses. It is shorter now.',
      note: '§12 — in every ending, and the sentence that sends the campaign to the First and then to the rim',
    },
    {
      atTick: T(14, 30),
      kind: 'resolve',
      conclusion: true,
      /**
       * §8 — the interval passes at its appointed time whatever is standing, so
       * the close is a conclusion and campaign.md §10's sixty-second telegraph
       * exempts it. **It clears the rule anyway, by eleven and a half minutes**,
       * and not by exemption: Bramm reads the writ at 00:30 naming how many
       * formations he intends to core, the Bass's own hull points fall on the
       * player's own panel from 02:40 and it is gone at 02:55, the escort's walk
       * crosses the Voice's 4,245 m at about 03:07, and the relief walks in at
       * 09:00.
       *
       * Vrey's reading of the count is the epilogue, delivered by this beat;
       * §9's "Vrey reads it, then Sull" is one tick in the format, and Sull's
       * line is the `say` above.
       */
      note: '§9 — the interval has passed. A conclusion, not a timer',
    },
  ],

  /**
   * The standing rules, in no order at all — §9's second table.
   *
   * **No `choiceGroup`**: nothing here is exclusive with anything, and all
   * three effects on the first condition are due on the same pass, which is
   * exactly the case the group's own contract carves out.
   */
  conditionalBeats: [
    {
      kind: 'objective',
      id: 'the-rest',
      status: ObjectiveStatus.Failed,
      note: '§8 — the first completed tone fails the rest, latched. No predicate can say "nothing has happened", so the row is an endure and this is the thing that stops it',
      when: { kind: 'sound', count: 1 },
    },
    {
      kind: 'say',
      speaker: 'The lattice',
      text: 'The Fifth answers. The Ninth answers. The Seventh —',
      note: '§9 — the lattice answers, which is the one line here nobody wants to hear: the other eight houses are named only if the call is struck',
      when: { kind: 'sound', count: 1 },
    },
    {
      kind: 'say',
      speaker: 'Chapter-Master Halden Vrey',
      text: 'That was struck in the Third’s name. It was not my hand, and the houses cannot know that, and I will not tell them, because a Chapter-Master whose Voice calls for him has already lost the vote he did not call.',
      note: '§12 — if the lattice is struck, on the first sounding. Third of three effects on one condition, in authored order',
      when: { kind: 'sound', count: 1 },
    },
    {
      kind: 'say',
      speaker: 'Surveyor Ade Bramm, on the works channel',
      voice: 'concern',
      text: 'Contact filed: Knight hulls, bearing logged. The escort defines obstruction from here.',
      note: '§9 — the concern’s documented reflex at thirty seconds of Classification, and nothing else: the column’s legs are the clock, and the relief is scheduled rather than conditional because the works order was written before anybody heard the Order',
      when: {
        kind: 'tolerance',
        ticks: TOLERANCE_TICKS,
        tier: ResolutionTier.Classification,
        hulls: true,
      },
    },
  ],

  /**
   * §8's Results, verbatim — four rows on three rungs, which `epilogue`'s three
   * strings make a constraint rather than a want.
   *
   * The two ways of losing are *Drift* (the Drone not stood) and *Called* (the
   * lattice struck), and the Lost line is Vrey holding both at once while the
   * two keystones' own unmet readings print beneath it and say which happened.
   * docs/mission-aptitude.md §8 has the same shape for the same reason and this
   * copies it deliberately.
   */
  epilogue: {
    [MissionOutcome.Complete]:
      'Six stood, nothing struck. The Third was heard not calling, and the Choirmaster has heard it, which is all I asked of the interval. Enter it, and go and be dry.',
    [MissionOutcome.Partial]:
      'The interval passed with the Third short a voice. A rest is played on purpose and I will not pretend that one was. The houses heard the Third not call, and heard that it could not have called whole, and the second half is the concern’s, and I will be courteous about it.',
    [MissionOutcome.Lost]:
      'The interval passed and there was nothing in it to hear. A rest is a thing you play; drift is a thing that happens to you, and the houses can tell them apart, which is the entire reason a house keeps a lattice. What was stood and what was struck is entered beneath this, in the order it happened.',
  },
};
