/**
 * The Second Chord 1 — Aptitude. docs/mission-aptitude.md, transcribed.
 *
 * A data literal in `sorrowgate.ts`'s idiom: the document owns the forces, the
 * water, the beats, the numbers and the text. It is the first Knight mission in
 * the bible and the first that could not be authored at all until the term it
 * is about existed — every distance below is quoted from the model rather than
 * invented, and `missionAptitude.test.ts` re-derives them so the literal and
 * §4's table cannot drift.
 *
 * Four things make this mission the shape it is, and all four are data:
 *
 * - **Facing is the only cover, and it is worth a factor of four.** The same
 *   corvette at 28 is classified at 1,414 m down its own bow, 734 m on the
 *   beam and 335 m astern (§4). Nothing else on this map hides anybody: three
 *   regions, no vent, no kelp, no ruin, no thermocline crossing.
 * - **The soundings are the mission's verb, and they aim the player.** Six
 *   formations, 400 m, twenty seconds, SIG 80 — the Sounding Spire's active
 *   figure, because a hull taking a sounding is doing the Spire's job by hand
 *   (§4, §6). A sounding's flank is 28 and its wake is 8, which are two
 *   numbers the player already knows.
 * - **The ceiling is not a number the player emits.** §5's tolerance is thirty
 *   seconds at Classification, cumulative, across the whole party — the first
 *   mission ceiling in the bible that is a fact about somebody else's log — and
 *   exhausting it is emphatically not a failure.
 * - **The gate breathes on a metronome.** Two picket corvettes on two legs in
 *   opposite phase, 400 m apart at the centre once every two minutes and
 *   2,400 m apart once every two minutes (§11). It is the only moving thing in
 *   the mission and it never varies, so the mission is a rhythm problem rather
 *   than a reaction test.
 *
 * **One place the format reaches its edge, recorded in §13 rather than worked
 * around here.** §5's barge falling silent at twenty seconds is authored as the
 * line it speaks, because an emitter's window is ticks and only a lift can
 * silence one. It costs the mission no beat the player hears: the warning is
 * still ten seconds ahead of the recall, and the recall is still two hundred
 * and forty ahead of anything else.
 *
 * **And the panel carries the lesson** (§12, #2649): one step at a time, whose
 * hull, which way round and in which minute. Until then six formations were on
 * no chart, and the recall was a line that cost the chord to whoever obeyed it.
 */

import {
  CHORD_APTITUDE_HEADER,
  Faction,
  MissionOutcome,
  ObjectiveStatus,
  ResolutionTier,
  SIM,
  UnitKind,
} from '@echoes/shared';

import type {
  AuthoredMarker,
  MissionBeat,
  MissionCycle,
  MissionDefinition,
  MissionObjective,
  MissionPredicate,
  MissionSounding,
} from './types.ts';

/** §9's beat table is mm:ss; the simulation counts ticks. */
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

const PLAYER = 0;
/** Reserved and empty, as every campaign mission reserves it. */
const COURT = 1;
/**
 * The survey's slot — a party, seated by the mission rather than by the map
 * (§2). One other player-faction force is in this water and it is not a
 * delegation: it has hulls, a writ and a position it is right about.
 */
const SURVEY = 2;

/**
 * §4 and §6 — a sounding is taken from within 400 m of a formation, bow on it,
 * held for twenty seconds at SIG 80. The numbers live in the literal exactly as
 * `cutTicks` and `cutSig` do: they are one mission's authored figures, not a
 * rule of the world (types.ts, `MissionSounding`).
 */
const SOUND_RADIUS_M = 400;
const SOUND_HOLD_TICKS = 20 * SIM.TICK_HZ;
const SOUND_SIG = 80;

/** §5 — thirty seconds at Classification, cumulative, across the whole party. */
const TOLERANCE_TICKS = 30 * SIM.TICK_HZ;
/** §5 — and the barge stops coring at twenty, ten short of it. */
const WARNING_TICKS = 20 * SIM.TICK_HZ;
/** §5 — thirty of thirty: the survey has filed them, and the Third calls them home. */
const ENTERED: MissionPredicate = {
  kind: 'tolerance',
  ticks: TOLERANCE_TICKS,
  tier: ResolutionTier.Classification,
};
/** §12 — the order the panel offers them in, cheapest first and the Drone fourth. Not enforced (§6). */
const IN_TURN = ['descant', 'tenor', 'treble', 'the-drone', 'bass', 'alto'];
/** Once the first `count` of them are in, in whatever order they came. */
const entered = (count: number): MissionPredicate => ({
  kind: 'sound',
  count,
  of: IN_TURN.slice(0, count),
});
/** §6 — the hull that took a voice, while it still lies there; or one that is on its way there too. */
const liesAt = (region: string, callsign: string, orBound?: true): MissionPredicate => ({
  kind: 'extract',
  role: 'party',
  region,
  count: 1,
  callsign,
  ...(orBound === undefined ? {} : { orBound }),
});

type Reading = NonNullable<MissionObjective['states']>[number];

/**
 * §9, §12 — when a hull is sent on from the waiting place: as an odd minute begins, with the picket
 * together in the middle, and for the half minute in which setting out is cheap enough (§6). Left to the
 * player to reckon until the second review of #2649, and a reader twenty seconds late for it every time
 * closed the day on five.
 */
const GO: MissionCycle = { fromTick: T(0, 58), everyTicks: T(2), forTicks: T(0, 32) };

/** *the First and the Second* */
const named = (who: readonly string[]): string =>
  who.map((name) => name.replace('The', 'the')).join(' and ');

/**
 * Whoever of these lies in a region, one reading for all of them together and one for each that is
 * there alone. *Send the First and the Second* stood over one that had gone, and called it back.
 */
const whoLies = (
  who: readonly string[],
  region: string,
  when: MissionPredicate,
  reading: (names: readonly string[]) => Omit<Reading, 'when'>,
  orBound?: true
): Reading[] => [
  ...(who.length > 1
    ? who.map((callsign) => ({
        when,
        also: liesAt(region, callsign, orBound),
        unless: liesAt(
          region,
          who.find((other) => other !== callsign)!,
          orBound
        ),
        ...reading([callsign]),
      }))
    : []),
  { when, also: liesAt(region, who[0]!, orBound), ...reading(who) },
];

/** One step of the chord: who takes what is next, by which way, and what is on the chart for it. */
interface Step {
  when: MissionPredicate;
  who: readonly string[];
  text: string;
  way: (names: readonly string[], now: boolean) => string;
  places?: Pick<Reading, 'markerId' | 'viaMarkerId'>;
  /** The places each of them goes by once it is sent on, its voice the last. */
  along: readonly (readonly [callsign: string, region: string])[];
  /** The voice at the end of a way of several places. */
  voice?: string;
}

const toTheWait = (names: readonly string[]): Pick<Reading, 'gloss' | 'markerId'> => ({
  gloss: `Send ${named(names)} to the waiting place, 1.1 km south: this line says when to go on from there.`,
  markerId: 'the-wait',
});

/**
 * §12 — one step: to the waiting place, for no way to a formation is quiet from the house (§6); kept
 * there until the row's clock has run; and then *now*. Sent from where they lay, a line that said only
 * *from Descant* brought home none of ten. The place is due south of the house, so that the way to it
 * is quiet in any minute: 300 m farther west, until the same review, it cost 5 s a hull in an odd one.
 *
 * *Keep it there* is said of a hull that is on its way there as well. It was told to *go on* for the six
 * seconds that it was between the two, in whatever minute that was, and no day of 24 was in tune by who
 * did it. And one that lies nowhere on any way goes to the waiting place, and on from there (#2649).
 */
const step = (next: Step): Reading[] => {
  const { when, who, text, way, places = {} } = next;
  return [
    ...whoLies(who, 'approach', when, (names) => ({ text, ...toTheWait(names) })),
    ...whoLies(who, 'at-the-wait', when, (names) => ({
      during: GO,
      text,
      gloss: way(names, true),
      ...places,
    })),
    ...whoLies(
      who,
      'at-the-wait',
      when,
      (names) => ({
        until: GO,
        text,
        gloss: `Keep ${named(names)} at the waiting place while this row’s clock runs, until an odd minute begins: this line says go then.`,
        markerId: 'the-wait',
      }),
      true
    ),
    ...underWay(next),
    { when, text, ...toTheWait(who) },
  ];
};
/**
 * The same step, for who has been sent on from there: its line and its rings stand until it is in. Of
 * two that go together one may be on its way and the other nowhere, and that one begins again.
 */
const underWay = ({ when, who, text, way, places = {}, along }: Step): Reading[] => {
  const on = along.map(([callsign, region]) => liesAt(region, callsign, true));
  const straightOn = { text, gloss: way(who, false), ...places };
  if (who.length === 1) return on.map((also) => ({ when, also, ...straightOn }));
  const [one, other] = on as [MissionPredicate, MissionPredicate];
  return [
    { when: one, also: other, ...straightOn },
    { when, also: one, text, ...toTheWait([who[1]!]) },
    { when, also: other, text, ...toTheWait([who[0]!]) },
  ];
};

/** Straight into their rings, each its own. */
const straight =
  (rings: Readonly<Record<string, string>>) =>
  (names: readonly string[], now: boolean): string => {
    const on = now ? '' : 'on ';
    const ways = names.map(
      (name) => `${named([name])} straight ${on}into the ring of ${rings[name]}`
    );
    return `${now ? 'Now send' : 'Send'} ${ways.join(', and ')}.`;
  };
/**
 * Round the survey, one place at a time. Said *without a stop* until the second review: with a hull in
 * hand that has a ring of its own the hint has no room for the key that queues, so the next place was
 * clicked under way, the way cut its corner, and 22 days of 24 were recalled. Ten seconds still in each
 * costs nothing.
 */
const round =
  (passage: string, voice: string) =>
  (names: readonly string[], now: boolean): string =>
    now
      ? `Now send ${named(names)} into the ${passage} passage, then the turn at ${voice}, then the ring of ${voice}: each once it lies still in the last.`
      : `Send ${named(names)} on by the ${passage} passage and the turn at ${voice} into the ring of ${voice}: each once it lies still in the last.`;

const isIn = (voice: string): MissionPredicate => ({ kind: 'sound', count: 1, of: [voice] });
const DESCANT_IN = isIn('descant');
const TENOR_IN = isIn('tenor');
const TREBLE_IN = isIn('treble');
const ALTO_IN = isIn('alto');
const SOMEBODY: MissionPredicate = { kind: 'survive', role: 'party', count: 1 };
/** §6 — the last odd minute in which a hull can be sent round the survey and hold its tone by 16:00. */
const LAST_ROUND_IS_GONE = T(13, 30);
const THE_YEAR = 'The year is measured at sixteen minutes, and it is read as it stands.';

const ALTO_LAST: Step = {
  when: entered(5),
  who: ['The Third'],
  text: 'One voice is left, under the leg that their picket walks.',
  way: straight({ 'The Third': 'Alto' }),
  places: { markerId: 'alto' },
  along: [['The Third', 'at-alto']],
};
/** The steps before it, in the order they are read: what is next by what is in, the farthest on first. */
const STEPS: readonly Step[] = [
  {
    when: entered(4),
    who: ['The Fourth'],
    text: 'The Drone is entered. Bass lies past the survey as the Drone did, on its other side.',
    way: round('north', 'Bass'),
    places: { markerId: 'bass-turn', viaMarkerId: 'north-passage' },
    along: [
      ['The Fourth', 'by-the-north'],
      ['The Fourth', 'by-bass'],
      ['The Fourth', 'at-bass'],
    ],
    voice: 'bass',
  },
  {
    when: entered(3),
    who: ['The Fifth'],
    text: 'Three are entered. The Drone lies past the survey. You may go west; you may not point west.',
    way: round('south', 'the Drone'),
    places: { markerId: 'drone-turn', viaMarkerId: 'south-passage' },
    along: [
      ['The Fifth', 'by-the-south'],
      ['The Fifth', 'by-the-drone'],
      ['The Fifth', 'at-the-drone'],
    ],
    voice: 'the-drone',
  },
  {
    when: TENOR_IN,
    who: ['The Second'],
    text: 'Tenor is entered, and Treble is not.',
    way: straight({ 'The Second': 'Treble' }),
    places: { markerId: 'treble' },
    along: [['The Second', 'at-treble']],
  },
  {
    when: TREBLE_IN,
    who: ['The First'],
    text: 'Treble is entered, and Tenor is not.',
    way: straight({ 'The First': 'Tenor' }),
    places: { markerId: 'tenor' },
    along: [['The First', 'at-tenor']],
  },
  {
    when: DESCANT_IN,
    who: ['The First', 'The Second'],
    text: 'Descant is entered. As the odd minute begins their picket stands together in the middle.',
    way: straight({ 'The First': 'Tenor', 'The Second': 'Treble' }),
    along: [
      ['The First', 'at-tenor'],
      ['The Second', 'at-treble'],
    ],
  },
];
/**
 * §12 — what to do next, by what is in and not by the hour: the order stays the player's (§6).
 *
 * Before it, the two voices whose hull may not lie there when the minute ends. Tenor's from a
 * quarter of Descant's ring only, and that is the quarter nearest the house. And the two that go
 * together are two lines once one of them is in. Its line went on sending both, over the other that
 * was holding its tone: obeyed then, it broke that, and the clicks ten seconds apart lost half the
 * days of sixteen (#2649). While it holds, and not while it lies somewhere near: a hull clicked off
 * its tone was told to stay.
 */
const CHORD_BY_WHAT_IS_IN: readonly Reading[] = [
  {
    when: TENOR_IN,
    also: liesAt('at-tenor', 'The First'),
    text: 'Tenor is entered. Their picket stands off it again when the minute ends.',
    gloss:
      'Send the First home to the approach before the minute ends: their picket comes back to within 750 m of Tenor, and may find its bow.',
    markerId: 'approach',
  },
  {
    when: ALTO_IN,
    also: liesAt('at-alto', 'The Third'),
    text: 'Alto is entered. Their picket stands over it again when the minute ends.',
    gloss:
      'Send the Third home to the approach before the minute ends: their picket comes back to within 250 m of Alto.',
    markerId: 'approach',
  },
  {
    when: TENOR_IN,
    also: { kind: 'working', callsign: 'The Second' },
    unless: TREBLE_IN,
    text: 'Treble answers. A tone you interrupt is a tone you have not played.',
    gloss:
      'Leave the Second in the ring of Treble, out of Silent Running, until Treble is entered.',
    markerId: 'treble',
  },
  {
    when: TREBLE_IN,
    also: { kind: 'working', callsign: 'The First' },
    unless: TENOR_IN,
    text: 'Tenor answers. A tone you interrupt is a tone you have not played.',
    gloss: 'Leave the First in the ring of Tenor, out of Silent Running, until Tenor is entered.',
    markerId: 'tenor',
  },
  // Until it is in, whatever else is: six orders of the six that took the First or the Second before
  // it were never offered it, and ended on two voices.
  {
    when: SOMEBODY,
    unless: DESCANT_IN,
    text: 'The chord begins at Descant. A tone you interrupt is a tone you have not played.',
    gloss:
      'Send the Voice, your Cruiser, alone into the ring of Descant, 1 km south: out of Silent Running, it holds a tone there for 20 s.',
    markerId: 'descant',
  },
  // Its passage and its turn went off the chart at 15:08 with a hull between them. Until its tone is
  // in, since it lies there after.
  ...STEPS.filter(({ along }) => along.length > 2).flatMap((next) =>
    underWay(next).map((reading): Reading => ({ ...reading, unless: isIn(next.voice!) }))
  ),
  {
    when: SOMEBODY,
    fromTick: T(15, 8),
    text: THE_YEAR,
    gloss:
      'No odd minute is left before the chord is read at T+16:00: let a hull that is on its way hold its tone, and send out no other.',
    markerId: null,
  },
  ...step(ALTO_LAST),
  // Round the survey and back to a tone is longer than what is left, and straight to Alto is not.
  ...step({
    ...ALTO_LAST,
    when: entered(3),
    text: 'It is late to go round the survey, and Alto is on this side of it.',
  }).map((reading): Reading => ({ ...reading, fromTick: LAST_ROUND_IS_GONE, unless: ALTO_IN })),
  {
    when: entered(3),
    fromTick: LAST_ROUND_IS_GONE,
    text: THE_YEAR,
    gloss:
      'It is too late to send a hull round the survey before the chord is read at T+16:00: let one that is on its way hold its tone.',
    markerId: null,
  },
  ...STEPS.flatMap(step),
];

const SIX_OF_YOU = {
  text: 'Six of you. Six voices. I would like both of those numbers to be the same at the end as they are now.',
  gloss: 'Keep all 6 hulls afloat; they set out from the approach.',
} as const;

/** §11 — the survey sits in the middle of the map and never moves. */
const SURVEY_X = 1600;
const SURVEY_Y = 2000;

/**
 * §11 — the picket's two legs, both on x 2,500, walked in opposite phase.
 *
 * `IN` is the closed gate: north at 1,800 and south at 2,200 is 400 m apart at
 * the centre. `OUT` is the open one: 800 and 3,200 is 2,400 m apart. The ways
 * west are round the closed one all the same, north and south of both hulls
 * (§6): an open gate has one of them beside Tenor and the other beside Alto.
 */
const PICKET_X = 2500;
const NORTH_OUT = 800;
const NORTH_IN = 1800;
const SOUTH_IN = 2200;
const SOUTH_OUT = 3200;

/** §11 — the Fields' floor, and the Approach's. Every metre of it is Mid-Water. */
const FIELD_FLOOR_M = 1700;
const APPROACH_FLOOR_M = 1450;

/**
 * One voice of the six — §6's table, as a point with a radius (§11), and the ring that shows it to
 * the hull that takes it until it has (docs/ui-ux.md §10.5). No voice had one until #2649, and a
 * blind play that waited to be told where they lie ended on none of six.
 */
const voice = (id: string, tag: string, x: number, y: number, note: string): MissionSounding => ({
  id,
  tag,
  x,
  y,
  radiusM: SOUND_RADIUS_M,
  holdTicks: SOUND_HOLD_TICKS,
  sig: SOUND_SIG,
  markerId: id,
  note,
});
/** The same point for the chart, under the name the chapter calls it by (§6). */
const ring = (id: string, name: string, x: number, y: number, label: string): AuthoredMarker => ({
  id,
  name,
  x,
  y,
  radiusM: SOUND_RADIUS_M,
  label,
});

/**
 * One breath of the gate — §11, and the mission's only clock that is not a
 * line of dialogue.
 *
 * Both hulls are ordered on the same tick, in opposite directions, once a
 * minute for the whole mission. A corvette covers its 1,000 m leg at 85 m/s in
 * about twelve seconds and then stands for the remaining forty-eight, which is
 * §9's "about forty seconds" of opening arriving on §11's two-minute
 * metronome. A stopped corvette emits what a cruising one emits — 28, idle and
 * cruise alike — so the standing costs the picket nothing and the player hears
 * the same two hulls the whole time. **It asks what they are pointed at, not
 * where they are** (§7).
 */
const breath = (minute: number, open: boolean, note: string): MissionBeat[] => [
  {
    atTick: T(minute),
    kind: 'move',
    tag: 'picket-north',
    x: PICKET_X,
    y: open ? NORTH_OUT : NORTH_IN,
    note,
  },
  {
    atTick: T(minute),
    kind: 'move',
    tag: 'picket-south',
    x: PICKET_X,
    y: open ? SOUTH_OUT : SOUTH_IN,
    note: '',
  },
];

export const CHORD_APTITUDE: MissionDefinition = {
  ...CHORD_APTITUDE_HEADER,
  doc: 'docs/mission-aptitude.md',
  playerSlot: PLAYER,
  playerFaction: Faction.Hadron,
  courtSlot: COURT,
  /** §2 — the Drift is not populated: no fauna seeded and none authored. */
  fauna: false,
  /**
   * §4 — twenty-eight, **in the cone**, and the qualifier is the point. This is
   * the campaign's fourth reading of the same rule and the first that could not
   * be stated without a direction attached: the same hull is emitting 2.8
   * astern in the same instant, and both are true.
   */
  sigBudget: 28,
  /**
   * No silence order, and no array to lend: §3 leaves Silent Running present,
   * unfenced and never struck, because §4 prices it out in arithmetic the
   * player can check. A Knight running silent emits 8 and is classified bow-on
   * at 646 m; the same hull at cruise showing its wake is classified at 335.
   * The button is a bad trade for one faction, and the mission says so by
   * being winnable without it rather than by removing it.
   */
  silenceCeilingSig: 100,
  debtCapS: 0,
  /** No held freight: a tuning party moves on its own orders. */
  escortRadiusM: 0,

  /**
   * §11's three regions, restated as the mission's own — the shortest table in
   * the bible, and §1 is the argument for it. Nothing counts hulls into any of
   * them: the mission's second count is hulls *standing*, not hulls parked
   * (§8, whose taboo row reads "not returned" as "lost"). The Approach closes a
   * day whose party is home (§8), and the two after them are for the panel alone.
   */
  regions: [
    {
      id: 'fields',
      x: 0,
      y: 0,
      widthM: 5000,
      heightM: 4000,
      note: 'The Fields — crystal country, PF 0.70, and no cover anywhere in it',
    },
    {
      id: 'approach',
      x: 3750,
      y: 0,
      widthM: 1250,
      heightM: 1000,
      note: "The Third's Approach — the spawn, and the water the party returns to",
    },
    {
      id: 'seam',
      x: 0,
      y: 3500,
      widthM: 5000,
      heightM: 500,
      note: 'The Seam — PF 1.60, and the one strip of ground on this map that carries',
    },
    {
      id: 'at-tenor',
      x: 2850,
      y: 300,
      widthM: 700,
      heightM: 700,
      note: 'Where the hull that took Tenor comes to rest, 60 m short of it, or farther if it was clicked back. Counted by nothing: it says that one still lies there (§12)',
    },
    {
      id: 'at-treble',
      x: 3350,
      y: 2850,
      widthM: 500,
      heightM: 500,
      note: 'The same at Treble, whose hull may hold its tone yet as the other of the two goes home',
    },
    {
      id: 'at-alto',
      x: 2050,
      y: 3050,
      widthM: 500,
      heightM: 500,
      note: 'The same at Alto, under the south leg',
    },
    {
      id: 'at-the-wait',
      x: 4300,
      y: 1500,
      widthM: 200,
      heightM: 200,
      note: 'The waiting place, and 10 m about its ring: who lies there is told when to go on (§12)',
    },
    // And the places on the ways west and at their ends: who is bound for one is let go on (§12).
    ...(
      [
        ['by-the-south', 2950, 3250, 250],
        ['by-the-north', 2300, 350, 250],
        ['by-the-drone', 1500, 2750, 60],
        ['by-bass', 1360, 1220, 60],
        ['at-the-drone', 1100, 3000, 250],
        ['at-bass', 900, 1100, 250],
      ] as const
    ).map(([id, x, y, half]) => ({
      id,
      x: x - half,
      y: y - half,
      widthM: 2 * half,
      heightM: 2 * half,
      note: 'Counted by nothing (§12)',
    })),
  ],

  /**
   * §6's six voices, in the document's order — which is the order of increasing
   * ask, not an order the mission enforces. **Nothing scripts which voice is
   * taken when**, and a party that goes for the Drone first is doing the
   * hardest thing while it still has all thirty seconds in hand.
   *
   * What *is* authored is which hull takes which, because `MissionSounding`
   * requires a carrier the way `MissionLift` does. The Cruiser draws Descant —
   * §6's "whichever voice it is already nearest", at 1,004 m from the spawn —
   * and the five corvettes draw the rest, which is the arithmetic of six made
   * once and in data rather than in the first two minutes. §13 carries what
   * that costs.
   */
  soundings: [
    voice(
      'descant',
      'the-voice',
      4300,
      1500,
      'Nothing behind it. Face south, hold twenty seconds — the sounding taught by having it, with 600 m of margin on the flank'
    ),
    voice(
      'tenor',
      'corvette-one',
      3200,
      600,
      "North of the picket's top leg. Reachable, and not on a westward bearing: the first formation whose route is the problem"
    ),
    voice(
      'treble',
      'corvette-two',
      3600,
      3100,
      "400 m north of the Seam. Aimed south the cone lands in PF 1.60 water, where a sounding's wake alone still classifies at 1,084 m"
    ),
    voice(
      'alto',
      'corvette-three',
      2300,
      3300,
      "Inside the south picket's leg. A timing problem rather than a geometry one: it is taken as an odd minute begins, with their picket in the middle"
    ),
    voice(
      'bass',
      'corvette-four',
      900,
      1100,
      'Past everything, north-west. The passage, and the cadence that makes it: two bearings alternating, never one aimed'
    ),
    voice(
      'the-drone',
      'corvette-five',
      1100,
      3000,
      "Past everything, south-west, on the Seam's shoulder, with the survey between it and home. Route, aim and ground at once"
    ),
  ],

  markers: [
    ring('descant', 'Descant', 4300, 1500, 'Nothing behind it. Every tuning begins here.'),
    ring('tenor', 'Tenor', 3200, 600, 'Not on a westward bearing.'),
    ring('treble', 'Treble', 3600, 3100, 'Four hundred metres off the Seam.'),
    ring('alto', 'Alto', 2300, 3300, 'Under the leg their picket walks.'),
    ring('bass', 'Bass', 900, 1100, 'Past everything, north and west.'),
    ring('the-drone', 'The Drone', 1100, 3000, 'What the others are tuned against.'),
    // §11 — the two ways west, each on the chart while its voice is the one to take.
    {
      id: 'south-passage',
      label: 'South of their picket, while it stands in the middle.',
      name: 'The south passage',
      x: 2950,
      y: 3250,
      radiusM: 250,
    },
    {
      id: 'north-passage',
      label: 'North of their picket, while it stands in the middle.',
      name: 'The north passage',
      x: 2300,
      y: 350,
      radiusM: 250,
    },
    // §6, §11 — where a hull waits for its minute. From anywhere in it each voice costs the same.
    {
      id: 'the-wait',
      label: 'South of the house, past Descant. The ways to the other five begin here.',
      name: 'The waiting place',
      x: 4400,
      y: 1600,
      radiusM: 90,
    },
    // §11 — and where each of them turns, 75 m outside the ring of its voice and on the quiet side of
    // it. Turned inside that ring the click was the order to hold the tone, from the side the hull came
    // from: twenty-four seconds a voice, and none of twelve days in tune. Each lies where the way costs
    // least, and the ground past it, farther round toward the survey, costs three times that.
    {
      id: 'drone-turn',
      label: 'From here the Drone lies away from the survey.',
      name: 'The turn at the Drone',
      x: 1500,
      y: 2750,
      radiusM: 50,
    },
    {
      id: 'bass-turn',
      label: 'From here Bass lies away from the survey.',
      name: 'The turn at Bass',
      x: 1360,
      y: 1220,
      radiusM: 50,
    },
    {
      id: 'approach',
      label: "The Third's approach. Six of you came out of it.",
      // Not *the Third's*: the Third is a hull as well, and a line sends that one here.
      name: 'The approach',
      // Wholly on the water that counts as home (§8): at 800 m it ran past it on three sides.
      x: 4375,
      y: 500,
      radiusM: 500,
    },
  ],

  parties: [
    {
      slot: PLAYER,
      faction: Faction.Hadron,
      note: "The Third's annual tuning party, six hulls under Voice Ren Kalliso (§2, §3)",
      units: [
        /**
         * Kalliso's hull and the party's ears. HYD 65 is what classifies the
         * survey from 2,157 m, which is the margin the whole mission is spent
         * out of — the player classifies the survey long before the survey
         * could classify them (§7).
         *
         * Generic hulls flying Knight colours, and §3 states the consequence
         * rather than hiding it: units.md has no Knight entry, a real Knight
         * cone figure is expected to run about 2.2× a comparable hull's, and
         * this party is therefore *quieter in the cone* than the faction should
         * be. Nothing in the geometry depends on 28 rather than 60 — a louder
         * roster moves every distance outward together.
         */
        {
          tag: 'the-voice',
          callsign: 'The Voice',
          kind: UnitKind.Cruiser,
          x: 4500,
          y: 500,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          note: 'The Voice — 55 idle / 65 live in the cone, HYD 65. It sounds Descant because it is already there',
        },
        // Behind the Voice and not before it: it steered round them on its way south, and lay bow-on
        // to the survey for three of the thirty seconds (#2649).
        {
          tag: 'corvette-one',
          callsign: 'The First',
          kind: UnitKind.Corvette,
          x: 4380,
          y: 440,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          note: 'The working hulls — 28 in the cone, 9.8 on the flank, 2.8 in the wake. Five of them, and six voices',
        },
        {
          tag: 'corvette-two',
          callsign: 'The Second',
          kind: UnitKind.Corvette,
          x: 4440,
          y: 380,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          note: '',
        },
        {
          tag: 'corvette-three',
          callsign: 'The Third',
          kind: UnitKind.Corvette,
          x: 4500,
          y: 320,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          note: '',
        },
        {
          tag: 'corvette-four',
          callsign: 'The Fourth',
          kind: UnitKind.Corvette,
          x: 4560,
          y: 380,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          note: '',
        },
        {
          tag: 'corvette-five',
          callsign: 'The Fifth',
          kind: UnitKind.Corvette,
          x: 4620,
          y: 440,
          depthM: APPROACH_FLOOR_M,
          role: 'party',
          note: '',
        },
      ],
    },
    {
      slot: SURVEY,
      faction: Faction.Bathyarch,
      note: 'The Consortium survey, coring the outer Fields under a Board writ (§5). Right inside its own frame, and it does not go looking',
      units: [
        // Stationary all mission. The barge cores; the Cruiser stands over it.
        // Weapons-cold, both of them: the survey does not want a fight and
        // would file one as an unbudgeted exposure (§8).
        {
          tag: 'the-barge',
          kind: UnitKind.Harvester,
          x: SURVEY_X,
          y: SURVEY_Y,
          depthM: FIELD_FLOOR_M,
          note: 'The survey barge — deaf at HYD 30 and loud on the economy noise curve. It is why the party can hear the survey from four kilometres',
        },
        {
          tag: 'the-escort',
          kind: UnitKind.Cruiser,
          x: SURVEY_X + 120,
          y: SURVEY_Y - 80,
          depthM: FIELD_FLOOR_M,
          note: "The survey's ears at HYD 65, and the listener every distance in §4 is quoted against",
        },
        // Two hulls walking two legs on a fixed metronome, and the only moving
        // things in the mission. Seated at the open gate, because §9 puts the
        // first closing at 01:00 rather than at 00:00.
        {
          tag: 'picket-north',
          kind: UnitKind.Corvette,
          x: PICKET_X,
          y: NORTH_OUT,
          depthM: FIELD_FLOOR_M,
          note: 'The north picket — 2,500, 800 to 2,500, 1,800, sixty seconds each way',
        },
        {
          tag: 'picket-south',
          kind: UnitKind.Corvette,
          x: PICKET_X,
          y: SOUTH_OUT,
          depthM: FIELD_FLOOR_M,
          note: 'The south picket — 2,500, 2,200 to 2,500, 3,200, sixty seconds each way, in opposite phase',
        },
      ],
      emitters: [
        /**
         * The coring — §5's "SIG 55 sustained", and §7's sound from the middle
         * of the map. Authored as an emitter rather than left to the barge's
         * own hull figure, because a stationary Harvester idles at 18 and §5 is
         * emphatic that the barge is the loud half of the survey.
         *
         * The pattern is the degenerate one: on for every tick of every period,
         * which is what "sustained" means when the format's unit is a strike
         * window. Against the party's Cruiser at HYD 65 in PF 0.70 water this
         * is contact at 3,824 m and classification at 2,157 — §7's figures,
         * exactly, and the mission's whole working capital.
         */
        {
          tag: 'the-coring',
          x: SURVEY_X,
          y: SURVEY_Y,
          depthM: FIELD_FLOOR_M,
          sig: 55,
          periodTicks: SIM.TICK_HZ,
          onTicks: SIM.TICK_HZ,
          // Nothing on this map can shoot it and the party has no reason to.
          // One, because the Echo pass selects on Health.
          hp: 1,
          note: 'The string, turning. Fifty-five, sustained, and audible from four kilometres',
        },
      ],
    },
  ],

  /**
   * §3 — what the party does not carry, as dead affordances with the Order's
   * own reasons shown.
   *
   * **Weapons are not locked**, and that is the entry that matters. §8:
   * combat here is elective, is never necessary, and is only reachable after
   * the mission has already told the party to leave. A weapons lock would
   * make that a rule instead of a choice, and the Order's whole tragedy is
   * that it keeps choosing.
   */
  locks: [
    {
      ability: 'activeSonar',
      reason: 'the one emission the Order owns that has no bow — discourteous, and withheld',
    },
    {
      ability: 'construction',
      reason: 'a tuning is maintenance, and maintenance is not a works order',
    },
  ],

  /**
   * §12's "Objective readings, in play" — the register that states intervals
   * and conditions and never tasks.
   *
   * Three terminal rungs, and §8's four results fall out of them: the chord and
   * the lattice are the count ladder, the party is the keystone, and an unmet
   * keystone reads the whole close as the taboo whatever else came home
   * (types.ts, `keystone`). The tolerance is authored fourth and is
   * deliberately **not** terminal — §5 is emphatic that exhausting it is a
   * partial outcome rather than a failure, so it earns a reading and closes
   * nothing.
   *
   * **Every reading below is worded to be true in each of the four closes it
   * can appear in**, because the runtime appends them all beneath whichever
   * line the outcome earned and has no way to withhold one. That is what keeps
   * §8's last row intact: Vrey's refusal is the epilogue and it stands alone as
   * his, and the lines under it are the *chapter's* entry rather than his
   * reading of it — which is the distinction §8 is drawing in the first place.
   */
  objectives: [
    {
      id: 'the-chord',
      // The whole of it, and not its first step: the card and the last minute read this line over a
      // day that has been closed on four (#2649).
      text: 'The lattice stands at six voices. A tone you interrupt is a tone you have not played.',
      gloss:
        'Sound the 6 formations, each with the hull its ring is for: 20 s there, out of Silent Running.',
      states: CHORD_BY_WHAT_IS_IN,
      statesWhileOpen: true,
      failed: {
        text: 'What is not taken is not taken.',
        gloss: 'The survey has classified you for 30 s: no more formations count.',
      },
      initial: ObjectiveStatus.Pending,
      terminal: true,
      predicate: { kind: 'sound', count: 6 },
      reading: {
        met: 'The chord is whole. The Drone is entered, and everything above it has something to be tuned against.',
        unmet:
          'A rest is written down, it is played, and it is not an absence — it is the part of a chord that is silent on purpose. I will not pretend that these were on purpose.',
      },
    },
    {
      id: 'the-lattice',
      text: 'A chord certifies against four voices and its Drone. Below that there are measurements and nothing to measure them from.',
      gloss: 'Sound at least 4 of the 6 formations, the Drone among them.',
      failed: {
        text: 'Measurements, and nothing to measure them from.',
        gloss: 'Fewer than 4 were sounded by then, or not the Drone.',
      },
      initial: ObjectiveStatus.Pending,
      terminal: true,
      // §8 — *four or five sounded including the Drone*. The count alone took any four until #2649,
      // beside a sentence that said otherwise.
      predicate: { kind: 'sound', count: 4, including: 'the-drone' },
      reading: {
        met: 'The lattice is certified against what was entered, and the chapter-wrights have their year.',
        unmet:
          'The chapter has measurements and nothing to measure them from. That is not a failure of the party. It is a year, and the Order has more years than it has Knights.',
      },
    },
    {
      id: 'the-party',
      ...SIX_OF_YOU,
      // §8 — home on the player's own word. `viaMarkerId`, since a rule that is kept has its ring so and
      // no other way (docs/ui-ux.md §10.5, #2616).
      states: [
        {
          // Recalled, nobody is offered the other formations: they no longer count (#2649).
          when: ENTERED,
          ...SIX_OF_YOU,
          viaMarkerId: 'approach',
        },
        // And from there *send out no other* stands over this.
        {
          when: { kind: 'sound', count: 4, including: 'the-drone' },
          fromTick: T(15, 8),
          text: 'The lattice has its year. You may come home on it.',
          gloss:
            'The lattice is certified, and the chord is read at T+16:00: keep all 6 hulls afloat.',
        },
        {
          when: { kind: 'sound', count: 4, including: 'the-drone' },
          text: 'The lattice has its year. You may come home on it.',
          gloss:
            'The lattice is certified. All 6 hulls back at the approach end the day, a minute later; or sound the other formations first.',
          viaMarkerId: 'approach',
        },
      ],
      statesWhileOpen: true,
      initial: ObjectiveStatus.Pending,
      markerId: 'approach',
      terminal: true,
      // The taboo (§8): a reading that priced a lost hull against a certified
      // lattice would be the Consortium's register, not this one. Vrey
      // declines to enter it, and the mission ends short.
      keystone: true,
      predicate: { kind: 'survive', role: 'party', count: 6 },
    },
    {
      // §5 — the recall's own row, with a count of who is in. On the party's row it stood beside the
      // six that were afloat, and a live play with five at home read *6 of 6* and waited (#2649).
      id: 'the-way-home',
      text: 'They have entered us. Come home.',
      gloss:
        'Bring every hull back to the approach, where they set out: the chord is read a minute after the last one is in.',
      initial: ObjectiveStatus.Pending,
      revealedBy: 'the-tolerance',
      markerId: 'approach',
      standing: true,
      predicate: { kind: 'extract', role: 'party', region: 'approach', count: 6 },
    },
    {
      id: 'the-tolerance',
      text: 'A concern is coring in the middle of it. What is classified of you is entered against their log, and a log is added up.',
      gloss:
        'Under 30 s classified in all, or the house calls you home and no more tones count. Show the survey your stern or flank, not your bow.',
      states: [
        {
          when: ENTERED,
          text: 'They have entered you: a contact, type and count.',
          gloss: '30 s classified in all. Nothing more is added to it.',
        },
      ],
      // §5 — spending it settles the chord, so it is no more optional than the chord is.
      settles: 'the-chord',
      initial: ObjectiveStatus.Pending,
      predicate: ENTERED,
      reading: {
        met: 'Thirty of thirty. The survey filed a contact rather than a fault, and somewhere in the concern a bearing on Knight hulls is now a line in a document that will be read at a table nobody in this water sits at.',
        unmet:
          'The survey heard weather, twice, and graded its array for replacement at the next refit. The chapter is not in anybody else’s record this year.',
      },
    },
  ],

  /**
   * §8 — *the mission closes when the party is home*, a minute after the last hull is in: once the
   * recall has settled the chord, and on the player's own word once the lattice is certified.
   * Until #2649 only the sixth tone and 16:00 closed it, and a recalled day ran on for a quarter
   * of an hour with nothing in it.
   */
  overCall: {
    graceTicks: T(1),
    speaker: 'Chapter-Master Halden Vrey',
    line: 'That is all of you in. In one minute I read the chord as it stands.',
    text: 'The party is home. The chord is read as it stands.',
    gloss: 'Every hull is home: the day closes when this clock ends, unless one goes out again.',
    notWhile: { role: 'party', outside: 'approach' },
    enough: 'the-lattice',
  },

  /**
   * §9's beat table — the *world's* clock, not the player's. The soundings are
   * the party's acts and are taken in whatever order it finds; what is
   * scheduled here is the picket, the survey and the chapter.
   *
   * Sixteen minutes, closing as a **conclusion**: §8 says so in as many words —
   * "Sixteen minutes is a conclusion, not a timer" — and the only failure the
   * mission has is a hull lost in a fight the Order did not arrange and could
   * hear coming.
   */
  beats: [
    {
      atTick: 0,
      kind: 'say',
      speaker: 'Chapter-Master Halden Vrey',
      text: 'Good. You have all done this before, at nine, with your ears, and the only thing that has changed is the size of the instrument. Six voices stand off the house. You will put a tone into each and read what comes back.',
      note: 'Hailed and read — the say channel since #381. §12, at the top of the exercise',
    },

    ...breath(1, false, 'The gate closes for the first time — 400 m at the centre'),
    ...breath(
      2,
      true,
      'The gate opens — 2,400 m, and the passage west is not taken on this one: their escort stands behind it'
    ),
    ...breath(3, false, ''),
    ...breath(4, true, ''),
    ...breath(5, false, ''),
    ...breath(6, true, ''),

    // 06:00 — the survey files its second instrument fault of the year, out
    // loud, in front of the party. Nobody is talking to the Knights and the
    // Knights are listening, which is the Rift's oldest way of being told
    // something: the player learns the tolerance from the people keeping it.
    {
      atTick: T(6),
      // Not over a day it has filed already: *it is not a hull* (#2649).
      unlessMet: 'the-tolerance',
      kind: 'say',
      speaker: 'Surveyor Ade Bramm, on the open channel',
      voice: 'concern',
      text: 'Log it as the second fault this year and grade the array for replacement at the next refit. It is not a hull. There is nothing out here to be a hull, and if there were, we would have costed the escort differently.',
      note: '§12 — the tolerance, explained by the people who keep it',
    },

    ...breath(7, false, ''),

    // 07:00 — the only thing in the mission that is about the campaign rather than
    // the exercise. A man refusing to discuss a thing by describing exactly the
    // thing. At 08:00, 51 of 72 parties that obeyed the panel were done (#2649).
    {
      atTick: T(7),
      // Nor *carry on*, to a party he has called home (#2649).
      unlessMet: 'the-tolerance',
      kind: 'say',
      speaker: 'Chapter-Master Halden Vrey, on the chapter channel',
      text: 'The Choirmaster has written to the houses about a window. I am not going to discuss it with a party in the water and I would not discuss it with you in the house either, so take this as nothing: an instrument is tuned so that it will be in tune later, and the word doing the work in that sentence is later. Carry on.',
      note: '§12 — the campaign, mentioned once and not explained',
    },

    ...breath(8, true, ''),
    ...breath(9, false, ''),
    ...breath(10, true, ''),
    ...breath(11, false, ''),
    ...breath(12, true, ''),
    ...breath(13, false, ''),
    ...breath(
      14,
      true,
      'The last odd minute is over at 15:08, and the panel sends out nobody after it (§12)'
    ),
    ...breath(15, false, ''),
    ...breath(16, true, 'The metronome does not stop because the exercise has'),

    {
      atTick: T(16),
      kind: 'say',
      speaker: 'Chapter-Master Halden Vrey',
      text: 'That is the year. Bring it in and I will read it.',
      note: '§9 — the tuning closes, and Vrey reads the chord',
    },
    {
      atTick: T(16),
      kind: 'resolve',
      conclusion: true,
      note: 'A conclusion, not a timer (§8) — the chapter has one measurement a year and it has taken it',
    },
  ],

  /**
   * The standing rules, in no order at all — §5's consequences and §12's one
   * line from Kalliso, each fired by a fact rather than by the clock.
   *
   * Kalliso's line is the mechanism used for what it was built for and then
   * some: "on the first sounding" is a sentence about the player's own act, and
   * `sound` is the predicate that states it. The other three are the tolerance
   * spending itself — the warning at twenty, and the filing, the recall and the
   * interposition at thirty. None of them can close the mission, which is the
   * point: §5 is emphatic that this is an extraction and not a failure, and the
   * close stays on the clock where §9 puts it.
   */
  conditionalBeats: [
    {
      kind: 'say',
      speaker: 'Voice Ren Kalliso, to nobody in particular',
      text: 'That is the same tone. Twenty-two years on and it is the same tone. They did not even change it.',
      note: '§12 — once, on the first sounding. A soldier noticing that an institution has not changed a note since she was nine',
      when: { kind: 'sound', count: 1 },
    },
    {
      kind: 'say',
      speaker: 'Surveyor Ade Bramm, on the open channel',
      voice: 'concern',
      text: 'Stop the string. I want the water quiet and I want the last four returns read back to me with the coring off them. If the array is faulty it will still be faulty in a minute; if it is not, I would rather find that out now than at the refit.',
      note: 'Twenty of thirty — the barge stops coring, and a thing going quiet is the loudest event this game has (§5)',
      when: { kind: 'tolerance', ticks: WARNING_TICKS, tier: ResolutionTier.Classification },
    },
    {
      kind: 'say',
      speaker: 'Surveyor Ade Bramm, on the open channel',
      voice: 'concern',
      text: 'Amend the log. It is not a fault and it is not weather; it is a contact, type and count, and the writ says I file it. Bring the column up out of the Holding — they will be four minutes and I would rather everybody heard them coming.',
      note: 'Thirty — a contact filed rather than a fault. The column is audible for four minutes and arrives after the tuning has closed (§5, §7)',
      when: ENTERED,
    },
    {
      kind: 'say',
      speaker: 'Chapter-Master Halden Vrey',
      text: 'They have entered us. Come home — the chord is read as it stands, and what is not taken is not taken. You will not be asked to explain it and I will not be offering an explanation to anybody who does not ask.',
      note: 'The recall. Not a failure: a partial outcome is an outcome, and the epilogue does not treat it as one (§5)',
      when: ENTERED,
    },
    // §13 calls the recall "a `say`, an `objective` and a `move`", and the middle one was never
    // written: six clicks at 00:05 were recalled at 00:41 with two voices in, and read *In tune* at
    // 01:10 (#2649). A count already met stays met (`fire`).
    {
      kind: 'objective',
      id: 'the-chord',
      status: ObjectiveStatus.Failed,
      note: 'What is not taken is not taken (§5)',
      when: ENTERED,
      // A sixth that ends on the pass the thirtieth second is counted on was taken.
      unless: { kind: 'sound', count: 6 },
    },
    {
      kind: 'objective',
      id: 'the-lattice',
      status: ObjectiveStatus.Failed,
      note: 'And the lattice is certified against what was entered by then, or is not',
      when: ENTERED,
      unless: { kind: 'sound', count: 4, including: 'the-drone' },
    },
    // The escort turns onto the water between the survey and the party's own
    // approach — the only bearing the survey can have held them on, since that
    // is where they came from and where they must go back to. Not a pursuit:
    // an interposition, which is what a writ pays an escort for.
    {
      kind: 'move',
      tag: 'the-escort',
      x: 2400,
      y: 1600,
      note: 'The escort interposes between the survey and the last bearing it held (§5)',
      when: ENTERED,
    },
  ],

  /**
   * §8's Results, verbatim, with the lattice's own two readings assembling the
   * rest of the page beneath whichever line the count earned.
   *
   * "In tune" is the compliment, it is the only one the Order gives, and it is
   * two words. And "Enter it, and go and be dry" closes every ending but the
   * last — §12's one extra sentence, withheld from the taboo exactly as §8
   * withholds it.
   */
  epilogue: {
    [MissionOutcome.Complete]:
      'In tune. The lattice is certified for the year, and the year is the only thing anybody in this chapter is certain of. You will do this again when you are old, and it will be someone else’s first. Enter it, and go and be dry.',
    [MissionOutcome.Partial]:
      'The chord is read as it stands, which is what a chord is called when it is read short of itself. Enter it, and go and be dry.',
    [MissionOutcome.Lost]:
      'The lattice will keep. — Say the name to the house yourself. It is not mine to enter.',
  },
};
