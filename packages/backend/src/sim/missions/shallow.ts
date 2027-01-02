/**
 * The Attending 4 — Shallow. docs/mission-shallow.md, transcribed.
 *
 * A data literal in `intake.ts`'s idiom: the document owns the forces, the
 * water, the beats, the numbers and the text. Where this file and that
 * document disagree, one of them is wrong and the fix says which.
 *
 * §13 predicted that this mission would ask the format for nothing new, and
 * transcribed it did: what it spent first was **a scripted party un-silenced
 * and moved by a condition**, five `silent: false` beats and five `move` beats
 * hung off one `tolerance` predicate. Played, it asked for three things, all of
 * them about what its rows say next (#2626): a reading that asks for two facts
 * at once (`also`), one that waits for a beat (`onceFired`), and an `attend` row
 * that fails with nobody left to hear (`gapped`).
 *
 * Four things make this mission the shape it is, and all four are data:
 *
 * - **The system fires whatever the player does.** Every hull is seated at
 *   340 m at tick zero, which is Shelf, which is `inDirectorateShallows`
 *   (`echo.ts`). Nothing here is scripted: the speed is ×0.8 in `movement.ts`
 *   and the hull bleeds `DIRECTORATE_SHALLOW_BLEED_PER_S` in `pressure.ts`
 *   until every bar in the panel is at eighty-five per cent, twenty seconds in,
 *   before an order has been given (§4, §13).
 * - **Silence is the opening posture, not an option.** Sixteen `silent` beats
 *   at tick zero — the column's eleven and the Holding's five — so the
 *   mission's first decision is *whether to stop being quiet* (§3, §5). And
 *   every silent figure in the document is the hull's own: `silentRunningSig`
 *   sits a hull in `SILENT_RUNNING`'s 3–8 band by its idle SIG, so a Chorister
 *   runs at 4.3 and a Cruiser hull at 7.6, and the seat reads as nothing in
 *   every ear on the map (§13, and `missionShallow.test.ts` re-derives it).
 * - **Ten sounds are attendable and two are not.** The bells carry no
 *   `reading`, so `attend` cannot count them (`runtime.ts`,
 *   `applyAttendance`): the two loudest things on the map are worth exactly
 *   nothing to the transcript, which is §6's whole argument as a missing
 *   field rather than as a rule.
 * - **The transcript has to be walked to, and the row says where.** The rows
 *   are 2.3 km north of the seat and read nothing from it, and the guns of the
 *   corridor between reach 900 m. So `the-transcript` reads by the place a
 *   Submersible is in and by the hour (#2626). `the-slope` and `the-ears` are
 *   asked for from 00:00 and read at the close (`standing`): latched, the
 *   withdrawal would be a sentence about a dip somebody took at five past the
 *   hour (§8).
 *
 * Two authoring decisions this file made that the document leaves open or
 * gets wrong, stated here so a reviewer can overrule them rather than
 * discover them:
 *
 * 1. **The concern is one slot, not four.** §2 seats the spur's frame, the
 *    corridor escort, the second element and the Holding's column on slots 2
 *    to 5, "all separately owned so the escort's guns and the closure's guns
 *    answer to different beats". Beats address *tags*, so that reason is paid
 *    in full on one slot — and four slots cannot be paid at all. Hostility in
 *    this simulation is `Owner.slot` and nothing else (`combat.ts`), and a
 *    prebuilt Sentinel Turret is spawned armed (`world.ts`, `spawnStructure`):
 *    `frame-turret-east` at (2150, 1500) stands 159 m from
 *    `corridor-corvette-one`, 251 m from `corridor-cruiser` and 354 m from
 *    `corridor-corvette-two`, all inside its 700 m gun, so four slots would
 *    have the closure shoot its own escort on tick zero. The frame, the
 *    escort, the closure and the Holding are one concern under one order (§5),
 *    and this file seats them that way. Slots 3 to 5 stand empty where §2 put
 *    them, so a later split has its numbering waiting.
 * 2. **The escort's eastern leg stands off at x 2,750, not §9's x 2,800.**
 *    §9 measures that leg at "890 m from the nearest Chorister's seat" and
 *    reads it acoustically — Contact to a silent hull, Track to a loud one.
 *    Both readings survive the metre it is moved (1.10 and 4.05 against 1.16
 *    and 4.28); what does not survive x 2,800 is §3's "while the column holds
 *    still the corridor does not have it at all" and §8's "the fight here is
 *    not compulsory". A Consortium Cruiser's gun is 900 m (`units.ts`) and
 *    `engagementRangeM` measures through the water column, so from (2800, 1500)
 *    at 400 m the seat at (3350, 2200) at 340 m is 892 m away — inside the
 *    gun, and a column that never moved and never made a sound is fired on at
 *    13:00. At x 2,750 it is 924 m and outside. Reported against the document
 *    rather than fixed there.
 *
 * And one thing the document is wrong about that costs this file nothing,
 * recorded because the test re-derives it: §7's strip table and its "band that
 * is quiet in both directions runs from x 426 to x 1,244" are measured to
 * `element-one` at (300, 1400) alone. §5 seats `element-two` 150 m south at
 * (300, 1550), nearer to every metre of y 1,850 — so a silent Chorister at
 * x 375 reads 4.84 at 309 m rather than 2.60 at 456, and the gate holds it
 * above Contact out to x 1,073 rather than x 426. The band is 171 m wide, not
 * eight hundred. Both of §7's five-row stations still work, which is why this
 * is a note and not a move: (1225, 1850) is inside the corrected band, and
 * (900, 1850) is at Contact to the closure and 123 m outside its gun —
 * measured, like every other gun in this file, through the water column, which
 * is what `engagementRangeM` measures (674 m against a Corvette's 550).
 */

import {
  ATTENDING_SHALLOW_HEADER,
  Faction,
  FaunaSpecies,
  MissionOutcome,
  ObjectiveStatus,
  ResolutionTier,
  SIM,
  StructureKind,
  UnitKind,
} from '@echoes/shared';

import type {
  MissionBeat,
  MissionConditionalBeat,
  MissionDefinition,
  MissionEmitter,
  MissionObjective,
  MissionPredicate,
  MissionUnit,
} from './types.ts';

/** §9's beat table is mm:ss; the simulation counts ticks. */
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

const PLAYER = 0;
/** Reserved and empty, as the three Directorate missions before it reserve it. */
const COURT = 1;
/**
 * The concern — the spur's frame, the corridor escort, the second element and
 * the Holding's column, on one slot. §2 numbers them 2 to 5; the file header
 * says why they are one, and why 3 to 5 are left standing empty.
 */
const CONCERN = 2;
/**
 * The Shelf's voices — §2's slot 6, carrying sounds and no hulls.
 *
 * A slot rather than a party, for Attendance's reason: the Echo Layer resolves
 * by `Owner.slot` and a hull cannot hear its own side, so a row seated with the
 * column would be inaudible to the column, which is the one thing this mission
 * cannot have.
 */
const VOICES = 6;

/** §1, §6, §7 — a walked row is low, plural and moving, at twelve. */
const ROW_SIG = 12;
/** §6 — a bell, off-tide. The loudest thing on the map and worth nothing. */
const BELL_SIG = 70;
/**
 * §6 — "all sustained (`periodTicks === onTicks`, 20 s)".
 *
 * The pattern and the window are the same length, which is what a turning is:
 * not a rhythm, one continuous sound for as long as the garden is walking it.
 * The window says when that is, and the pattern says what it does while it is.
 */
const SUSTAIN = 20 * SIM.TICK_HZ;
/** §6 — authored durability. Nothing in the mission asks the player to shoot a garden. */
const ROW_HP = 5000;

/** §3, §11 — the column's water: 340 m over the Shoulder's own 340 m floor. */
const SEAT_DEPTH_M = 340;
/** §5, §11 — the corridor's, over the spur's 420 m. */
const CORRIDOR_DEPTH_M = 400;
/** §5, §11 — the frame's turrets, over the spur's 420 m. */
const FRAME_DEPTH_M = 380;
/** §9, §11 — the pack's own water on the slope, under a 900 m floor. */
const PACK_DEPTH_M = 880;

/**
 * One of the eight, seated on the rock at 340 m and already above the line.
 *
 * PR-2 is the roster's, no refit: the Shoulder needs PR-1 and nothing this
 * mission authors crushes anybody. The role is `cohort` and the mission never
 * marks one, which is why `the-slope` counts six of eight rather than naming
 * any (§3, §8).
 */
const chorister = (ordinal: string, x: number, note: string): MissionUnit => ({
  tag: `chorister-${ordinal}`,
  kind: UnitKind.Chorister,
  x,
  y: 2200,
  depthM: SEAT_DEPTH_M,
  role: 'cohort',
  armed: true,
  note,
});

/**
 * A walked row of Marr's — §6's six, at twelve, at the pace of a turning.
 *
 * The reading is worded to be true under all three of Convocation's outcomes,
 * which is the register doing the work the continuity needs rather than this
 * mission choosing an outcome for somebody else's campaign (§6).
 *
 * **The tag counts and the reading numbers, and the two words are different
 * words.** §6's table names the emitters `marr-row-one` … `marr-row-six`, and
 * §6's and §12's readings are ordinal — "Entered: Marr's [first…sixth] outer
 * row" and "Not entered: the [ordinal] row", of which §12 prints *Entered:
 * Marr's third outer row* and *Not entered: the fifth row* verbatim. Deriving
 * the reading from the tag's own word is the obvious economy and it produces
 * "Marr's three outer row", which is a sentence no register speaks — so both
 * words are authored and the close is held to §12's two lines by
 * `missionShallow.test.ts`.
 */
const marrRow = (cardinal: string, ordinal: string, x: number, note: string): MissionEmitter => ({
  tag: `marr-row-${cardinal}`,
  x,
  y: 500,
  depthM: 260,
  sig: ROW_SIG,
  periodTicks: SUSTAIN,
  onTicks: SUSTAIN,
  hp: ROW_HP,
  fromTick: T(1),
  untilTick: T(16),
  reading: {
    entered:
      `Entered: Marr's ${ordinal} outer row, at twelve, at the pace of a turning. ` +
      "Whether it is Marr's own question or a neighbour's carried in is not entered, " +
      'because the sound does not say.',
    gap: `Not entered: the ${ordinal} row.`,
  },
  note,
});

/**
 * One of the Holdfast's four — §6, heard from inside the concern's corridor
 * and from nowhere south of it, for three minutes in the middle of the tide.
 *
 * All four carry the same pair, and the document authors it that way: the gate
 * is one plateau turning one question, so the close enters the Holdfast as
 * many times as it was heard rather than naming which quarter of it was.
 */
const gateRow = (ordinal: string, x: number, note: string): MissionEmitter => ({
  tag: `gate-row-${ordinal}`,
  x,
  y: 125,
  depthM: 250,
  sig: ROW_SIG,
  periodTicks: SUSTAIN,
  onTicks: SUSTAIN,
  hp: ROW_HP,
  fromTick: T(10),
  untilTick: T(13),
  reading: {
    entered:
      "Entered: the Holdfast, turning it, at twelve. The plateau's own gate, and the " +
      "stalls had to stand in the concern's corridor to hear it.",
    gap: 'Not entered: the Holdfast. The corridor was not stood in, or not long enough.',
  },
  note,
});

/**
 * A bell, rung off-tide — and **not attendable**, which is the mechanism.
 *
 * No `reading`, so `attend` cannot count it (`runtime.ts`, `applyAttendance`;
 * `missions.test.ts`, the attend bound). At SIG 70 through the real paths it
 * is Bearing to a Chorister on the strip and Track to a submersible over the
 * slope's middle: heard everywhere, entered nowhere. A transcript that could
 * be filled by standing still under a bell would not be a transcript (§6).
 */
const bell = (
  tag: string,
  x: number,
  y: number,
  depthM: number,
  atTick: number,
  note: string
): MissionEmitter => ({
  tag,
  x,
  y,
  depthM,
  sig: BELL_SIG,
  periodTicks: SUSTAIN,
  onTicks: SUSTAIN,
  hp: ROW_HP,
  fromTick: atTick,
  untilTick: atTick + SUSTAIN,
  note,
});

/** The stalls, reading into the water — §9's beat table, §12's register. */
const stalls = (atTick: number, text: string, note: string): MissionBeat => ({
  atTick,
  kind: 'say',
  speaker: 'The stalls',
  text,
  note,
});

/**
 * Silent Running on, at tick zero — §3's eleven and §5's five.
 *
 * Sixteen beats rather than a flag, because `silent` is a beat and the posture
 * is a thing that happens at a tick: the column is lying quiet when the stalls
 * open, and the Holding is a smudge at the wall's gate all tide.
 */
const goesQuiet = (tag: string, note: string): MissionBeat => ({
  atTick: 0,
  kind: 'silent',
  tag,
  active: true,
  note,
});

/**
 * The escort's walk, as three `move` beats — Rell's authored legs (§5, §9).
 *
 * The corvettes keep the station they were seated in relative to the Cruiser,
 * a hundred metres either side and fifty either way across the corridor, so
 * the formation the player heard at 00:00 is the formation that arrives. It
 * never goes below y 1,750: Rell discharges a closure at the closure's edge
 * and does not hunt anybody down a slope (§5).
 */
const escortTo = (atTick: number, x: number, note: string): MissionBeat[] => [
  { atTick, kind: 'move', tag: 'corridor-cruiser', x, y: 1500, note },
  { atTick, kind: 'move', tag: 'corridor-corvette-one', x: x - 100, y: 1450, note: '' },
  { atTick, kind: 'move', tag: 'corridor-corvette-two', x: x + 100, y: 1550, note: '' },
];

/** The closure's walk east, as a pair of `move` beats — Thin Water's own idiom. */
const closureTo = (atTick: number, x: number, note: string): MissionBeat[] => [
  { atTick, kind: 'move', tag: 'element-one', x, y: 1400, note },
  { atTick, kind: 'move', tag: 'element-two', x, y: 1550, note: '' },
];

/**
 * §9's three askings, as the one line each of them is (§12).
 *
 * The thresholds are ordered by arithmetic and not by the table: `tolerance`
 * counts ticks at its tier *or better*, so a force's Bearing tally is always
 * at least its Classification tally. Twenty at Bearing sits under thirty at
 * Classification by ten on every route into the corridor, and ninety at
 * Classification is behind both — which is what stops Rell saying "it is the
 * second time of asking" with no first time behind it (§9, §13).
 */
const RELL = 'Corridor Warden Anse Rell';
const FIRST_ASKING_TICKS = 20 * SIM.TICK_HZ;
const SECOND_ASKING_TICKS = 30 * SIM.TICK_HZ;
const THIRD_ASKING_TICKS = 90 * SIM.TICK_HZ;
/** §8 — sixty seconds of Classification, cumulative, in anybody's ears. */
const RECORD_TICKS = 60 * SIM.TICK_HZ;

/**
 * §8 — what a listener's rows say next, by where a Submersible is and by the hour (#2626).
 *
 * The briefing says that the sounds are north of the corridor, and the first playthrough went there:
 * all eleven by one click at 00:03, silent, and the last was sunk at 01:04. Five are heard from the
 * strip, south of it: one Submersible at its west end holds the first row, and one at its east end
 * the second to the fifth.
 *
 * The way there is the western slope, then the rock, then the strip, and each leg is out of every
 * gun for a hull that is silent or awake. Straight from the slope to the strip an awake one is sunk:
 * it walks twice as fast and climbs no faster, so its way takes the low ground by the vents, under
 * the western turret.
 */
const SUBMERSIBLES = ['submersible-west', 'submersible-east'];
type Reading = NonNullable<MissionObjective['states']>[number];
/**
 * How many of the two lie in a place. By class: the Cruiser is a third ear, and while it counted here
 * a pair on the rock was sent up to the rock for five minutes, because it had gone along.
 */
const listening = (region: string, count = 1): MissionPredicate => ({
  kind: 'extract',
  role: 'ears',
  hull: UnitKind.AbyssalSubmersible,
  region,
  count,
});
const afloat = (count: number): MissionPredicate => ({
  kind: 'survive',
  role: 'ears',
  hull: UnitKind.AbyssalSubmersible,
  count,
});
const SEAT = listening('east-of-the-slope');
const BOTH_AT_THE_SEAT = listening('east-of-the-slope', 2);
const SLOPE = listening('the-western-slope');
const ROCK = listening('the-rock');
const STRIP = listening('the-strip');
/** §9, §11 — inside the corridor west of the frame, and as far north as a gun over the strip reaches. */
const CLOSURE = listening('the-closure');
/** Among the rows, and east of them as far as one is there before the third asking's guns are across the way. */
const NORTH = listening('north-of-the-closure');
const NORTH_OF_THE_FRAME = listening('north-of-the-frame');
/** And about the frame itself, where the ring over the rows is the nearest place no gun reaches. */
const BY_THE_FRAME = listening('by-the-frame');
const NEAR_THE_ROWS = [NORTH, NORTH_OF_THE_FRAME, BY_THE_FRAME];
/** Of all that, the one strip of water that the way back to the strip's east end goes through. */
const LANE = listening('the-way-from-the-rows');
const WEST_OF_THE_LANE = listening('west-of-the-way');
const EAST_OF_THE_LANE = [listening('east-of-the-way'), NORTH_OF_THE_FRAME, BY_THE_FRAME];
/** And from 14:15 all of it that is west of the lane too, with the way to the rock: nobody is called back on that. */
const WAY_TO_THE_ROCK = listening('the-way-to-the-rock');
/** East of the frame: far north of the corridor, and in it or so near that its guns are between there and the rows. */
const FAR_EAST = listening('north-and-east');
const EAST_OF_THE_FRAME = listening('the-corridor-east');
/** And south of it until the shoulder's ring: from any nearer the corridor, the way west is in the escort's reach. */
const SHORT_OF_THE_SHOULDER = [
  listening('short-of-the-shoulder'),
  listening('the-shoulders-corner'),
];
const THE_EAST = [EAST_OF_THE_FRAME, ...SHORT_OF_THE_SHOULDER, FAR_EAST];
/** §9 — between the strip and the rock's ring, as far as a gun over the strip reaches. */
const SHORT_OF_THE_ROCK = listening('the-way-up');
/** And east of that ring, from where the way to it is along under that gun, and the slope is away from it. */
const EAST_OF_THE_ROCK = [listening('the-rocks-far-side'), listening('east-of-the-rock')];
const ANYWHERE = afloat(1);
const BOTH = afloat(2);
const FIVE_HEARD: MissionPredicate = { kind: 'attend', count: 5 };
const EIGHT_HEARD: MissionPredicate = { kind: 'attend', count: 8 };
/** §9 — the third asking, which brings the escort's Cruiser over the strip until its next leg. */
const THIRD = 'third';
/** What a row says, and what it says with a ring of its own. */
interface Words {
  text: string;
  gloss: string;
}
interface Line extends Words {
  viaMarkerId?: string;
  markerId?: string | null;
}
/** An order to the Submersibles, and so only while one is afloat to carry it out. */
const reads = (
  fromTick: number,
  when: MissionPredicate,
  line: Line,
  also?: MissionPredicate
): Reading => ({
  when,
  ...(also === undefined ? {} : { also }),
  fromTick,
  whileAfloat: SUBMERSIBLES,
  ...line,
});
/** The same, for a third asking made no sooner than this. */
const askedFrom = (notBeforeTick: number, readings: readonly Reading[]): Reading[] =>
  readings.map((reading) => ({ ...reading, onceFired: { group: THIRD, notBeforeTick } }));

/** §9 — the escort stands over the strip from 05:14 to 09:00, and nobody is sent up from 04:00. */
const ESCORT_COMES = T(4);
/** Later than this, a hull called back from the rows meets it at the strip. */
const TOO_LATE_FROM_THE_ROWS = T(3, 30);
const ESCORT_LEAVES = T(9);
const ESCORT_GONE = T(9, 15);
/** §9 — its eastern leg, which takes it off the strip where the third asking has put it there. */
const ESCORT_EAST = T(13);
const ESCORT_EAST_GONE = T(13, 15);
/** §9 — the closure's own two Corvettes leave its west end at 14:00. By now they are off every way there. */
const TWO_WALK_EAST = T(14, 15);
/** §8 — the last rows stop at 16:00. Set out from each at its hour and read slowly, five are heard. */
const TOO_LATE_FROM_THE_SEAT = T(13);
const TOO_LATE_FROM_THE_SLOPE = T(14, 15);
const TOO_LATE_FROM_THE_ROCK = T(15, 25);
const ROWS_STOP = T(16);
/** §9 — the escort goes home with them: off the strip where a late third asking has it there, and off the east. */
const ESCORT_HOME = T(16, 15);
/** §7 — and the Holdfast's four at 13:00. */
const HOLDFAST_STOPS = T(13);

/**
 * The lines, and **each names the hull it orders by where that hull is**. The two are often in two
 * places, and a line to "the Submersibles" was an order to both: it took one home from the slope
 * back to the strip, and one at the seat straight to the rock, under the corridor's guns (#2626).
 */
const AT_THE_SEAT: Line = {
  text: 'The Shelf is not heard from here. The corridor fires on what is silent as on what is not.',
  gloss:
    "Send only the 2 Submersibles to the western slope, silent after the dive, on the way to the strip's west end: corridor guns reach 900 m.",
  viaMarkerId: 'west-slope',
};
const ONE_BEHIND: Line = {
  text: 'The ears go together, and one is behind.',
  gloss:
    'Send the Submersible that is still short of the western slope to it, silent after the dive: corridor guns cover every shorter way to the strip.',
  markerId: 'west-slope',
};
const ON_THE_SLOPE: Line = {
  text: 'The western slope is under the line, and no row is heard from it.',
  gloss:
    "Once they have stopped diving, go silent and send the Submersibles on the western slope up to the rock, on the way to the strip's west end.",
  viaMarkerId: 'rock',
};
const onTheRock = (until: string): Line => ({
  text: 'The rock is out of reach of the corridor. The strip is north of it.',
  gloss: `Send one Submersible, silent, to the strip's west end and one to its east end: together they hear 5, ${until}.`,
  viaMarkerId: 'east-end',
});
const inTheStrip = (until: string): Line => ({
  text: 'The strip is attended. The rows are turning, north of it.',
  gloss: `Hold one Submersible silent in the west end and one in the east end until 5 are heard: ${until}.`,
  viaMarkerId: 'east-end',
});
/** §7 — either end gives four to one hull, and a different four. For one that is alone, or ahead of a late one. */
const alone = (until: string): Line => ({
  text: 'The strip is heard from its two ends.',
  gloss: `One Submersible alone hears 5: hold it silent in the west end or the east end until 4 are heard, then in the other for the 5th, ${until}.`,
  viaMarkerId: 'east-end',
});
const WALKED = 'The closure is being walked. The strip is not attended while it is.';
/**
 * Awake, and one line for most places, for the two may be in one each: the first gun is in reach 14 s
 * after the asking. From the closure it is north. By either way out of that a hull is hit 12 s late and
 * afloat 18 s late, and 24 s late it was sunk in 12 plays of 24 by the north and in 7 of 8 by the
 * strip's west end, the way it was (#2626). And one on its way up from the rock is named, or it walks
 * in under them.
 */
const OUT_OF_THE_STRIP: Line = {
  text: 'The closure is being walked.',
  gloss:
    "Guns come: take any Submersible in or just south of the strip to the rock, any in the closure or near the rows to the rows' ring, not silent.",
  markerId: 'rock',
  viaMarkerId: 'rows',
};
/**
 * And one on the rock east of its ring, by a line of its own after that: along to the ring it went
 * under the escort's Cruiser all the way, and was sunk 14 times of 14 where one that lay still was not.
 */
const OFF_THE_ROCK: Line = {
  text: OUT_OF_THE_STRIP.text,
  gloss:
    'Guns come: take any Submersible on the rock, east of its ring, down to the western slope, not silent, and go silent there.',
  markerId: 'west-slope',
};
const waitOverTheRows = (until: string): Line => ({
  text: WALKED,
  gloss: `Until ${until} keep any Submersible near the rows in the ring over them, silent: corridor guns come between there and the strip.`,
  markerId: 'rows',
});
const upToWait = (until: string): Line => ({
  text: WALKED,
  gloss: `Once they have stopped diving, go silent and send the Submersibles on the western slope up to the rock, and keep them there until ${until}.`,
  markerId: 'rock',
});
const guarded = (until: string): Line => ({
  text: WALKED,
  gloss: `Until ${until} keep any Submersible on the rock in its ring, silent: corridor guns come over the strip's west end and its east end.`,
  markerId: 'rock',
});
/** The row's own line, and over a listener that is in the closure while the Holdfast is turned. */
const TRANSCRIPT: Words = {
  text: 'The Shelf is listened to. Five of ten is sufficiency. The Undermarshalcy does not round up.',
  gloss:
    "Hear 5 of the 10 plateau sounds from the strip's west end and east end; each counts once your contact log shows it with a bearing.",
};
/**
 * §7 — who went north of the corridor is where the sounds are. From the middle of the rows all ten are
 * heard, at every hour, and nobody there is called back to hear them from the strip.
 */
const OVER_THE_ROWS: Line = {
  text: 'The closure is closed to what listens. The rows are north of it.',
  gloss:
    'Take any Submersible in the closure or near the rows north of it to the ring over the rows, silent, and hold it there: it hears 5, out of every corridor gun.',
  markerId: 'rows',
};
/** §7 — and who came round by the east, by a line of its own: *north of it* would send one there after the asking. */
const WEST_TO_THE_ROWS: Line = {
  text: OVER_THE_ROWS.text,
  gloss:
    'Take any Submersible far to the east, north of the corridor, west to the ring over the rows, silent, and hold it there: it hears 5, out of every gun.',
  markerId: 'rows',
};
/**
 * And who went round the guns by the east goes home by the edge of the map, which no gun reaches from
 * anywhere one stands: straight back is under the escort from 13:00 to 16:15, and under the Holding's
 * column after the third asking. To the shoulder and not to the slope, for the way down from up there
 * is by the vents, under both turrets (§11).
 */
const HOME_BY_THE_EAST: Line = {
  text: 'The corridor is closed, and the way west is in it.',
  gloss:
    "Bring any Submersible in the corridor's east, or north of it, home by the north-east and the eastern shoulder, silent, clear of every gun.",
  viaMarkerId: 'north-east',
  markerId: 'east-shoulder',
};
/**
 * But one on the shoulder already is home but for a step. The line above took it north again, through
 * the corridor's guns and back: 41 hulls of 41 that lay out of their reach were sunk by it (#2626).
 */
const ON_THE_SHOULDER: Line = {
  text: 'The shoulder is the way home, and the corridor is north of it.',
  gloss:
    "Take any Submersible on the shoulder, south of the corridor, to the eastern shoulder's ring, silent: no gun reaches it there.",
  markerId: 'east-shoulder',
};
const ENFORCED = 'The closure is enforced, and the rows are turned until the sixteenth minute.';
const CLOSED_ON_THE_ROCK: Line = {
  text: ENFORCED,
  gloss:
    'Until T+16:00 keep any Submersible on the rock in its ring, silent: corridor guns come over the strip, and no more is heard from it.',
  markerId: 'rock',
};
const CLOSED: Line = {
  text: ENFORCED,
  gloss:
    'Corridor guns come over the strip until the sounds stop at T+16:00: no more is heard, so keep the Submersibles silent where they are.',
  markerId: null,
};
/** Said of who has not set out, and to nobody on the way: where a hull is between two places, it may be. */
const TOO_LATE: Line = {
  text: 'The rows are turned until the sixteenth minute.',
  gloss:
    'The sounds stop at T+16:00: a Submersible not on its way to the strip by now hears no more of them, and any on its way goes on.',
  markerId: null,
};
/** §8 — eight Choristers are left, and a Cruiser, and the strip's guns sink every one of them. */
const NOBODY_TO_SEND: Reading = {
  when: { kind: 'survive', role: 'cohort', count: 1 },
  text: 'The Shelf is not listened to further. Nobody is left who was sent for it.',
  gloss:
    "No Submersible is left to hear the rest: keep the Choristers and the Cruiser silent where they began, out of the corridor's guns.",
  markerId: null,
};

/** One line over several places. */
const readsIn = (
  places: readonly MissionPredicate[],
  fromTick: number,
  line: Line,
  also?: MissionPredicate
): Reading[] => places.map((place) => reads(fromTick, place, line, also));
/**
 * §9 — who is north of the corridor and far east of its frame: to the rows while that way is open. The
 * third asking has the Holding's column stand across it for the rest of the day, whenever it was made.
 */
const inTheEast = (fromTick: number): Reading[] => [
  reads(fromTick, EAST_OF_THE_FRAME, HOME_BY_THE_EAST),
  ...askedFrom(0, [reads(fromTick, FAR_EAST, HOME_BY_THE_EAST)]),
  reads(fromTick, FAR_EAST, WEST_TO_THE_ROWS),
  ...readsIn(SHORT_OF_THE_SHOULDER, fromTick, ON_THE_SHOULDER),
];
/** And from there home, by the one way that is open all day. */
const homeFromTheEast = (fromTick: number, also?: MissionPredicate): Reading[] => [
  ...readsIn([EAST_OF_THE_FRAME, FAR_EAST], fromTick, HOME_BY_THE_EAST, also),
  ...readsIn(SHORT_OF_THE_SHOULDER, fromTick, ON_THE_SHOULDER, also),
];
/** And west of that, at any hour no gun comes over the closure. */
const inTheNorth = (fromTick: number, inTheClosure: Line = OVER_THE_ROWS): Reading[] => [
  reads(fromTick, CLOSURE, inTheClosure),
  ...readsIn(NEAR_THE_ROWS, fromTick, OVER_THE_ROWS),
];
/** The one behind first, at every hour it can still be in time: they go together. */
const behind = (fromTick: number): Reading[] => [
  reads(fromTick, BOTH_AT_THE_SEAT, AT_THE_SEAT),
  reads(fromTick, SEAT, ONE_BEHIND, BOTH),
  // The other is lost, and nobody is ahead of this one.
  reads(fromTick, SEAT, { ...ONE_BEHIND, text: AT_THE_SEAT.text }),
];
/** §8 — what the two are told on the rock and in the strip, and what one is that goes alone. */
const EARLY_ROWS = {
  rock: onTheRock('and are out by T+05:00'),
  strip: inTheStrip('corridor guns come to both at T+05:00'),
  alone: alone('and be out by T+05:00'),
};
const LAST_ROWS = {
  rock: onTheRock('before T+16:00'),
  strip: inTheStrip('the sounds stop at T+16:00'),
  alone: alone('before T+16:00'),
};
const fromTheRock = (fromTick: number, rows: typeof LAST_ROWS): Reading[] => [
  reads(fromTick, ROCK, rows.rock, BOTH),
  reads(fromTick, ROCK, rows.alone),
];
const fromTheStrip = (fromTick: number, rows: typeof LAST_ROWS): Reading[] => [
  reads(fromTick, STRIP, rows.strip, BOTH),
  reads(fromTick, STRIP, rows.alone),
];
/** One that is too late where it lies is not sent after the one ahead, which goes alone. */
const ahead = (
  fromTick: number,
  late: readonly MissionPredicate[],
  places = [ROCK, STRIP]
): Reading[] =>
  places.flatMap((place) => late.map((where) => reads(fromTick, place, LAST_ROWS.alone, where)));
/** The escort on its way to the strip or over it: who is under it goes. */
const UNDER_THE_ESCORT = [STRIP, SHORT_OF_THE_ROCK, CLOSURE];
const underTheEscort = (
  fromTick: number,
  also?: MissionPredicate,
  places = UNDER_THE_ESCORT
): Reading[] => [
  ...readsIn(places, fromTick, OUT_OF_THE_STRIP, also),
  ...readsIn(EAST_OF_THE_ROCK, fromTick, OFF_THE_ROCK, also),
];
/** And the third asking, which brings the Holding's column as well, past the ground east of the rows. */
const asTheyAreAsked = (fromTick: number, also?: MissionPredicate): Reading[] =>
  underTheEscort(fromTick, also, [...UNDER_THE_ESCORT, NORTH_OF_THE_FRAME, BY_THE_FRAME]);
/** And who is south of it waits. */
const waiting = (fromTick: number, until: string): Reading[] => [
  reads(fromTick, SLOPE, upToWait(until)),
  reads(fromTick, ROCK, guarded(until)),
];
/** §8 — latest first. In each hour who is under a gun comes first, then who is north, and the one behind. */
const TRANSCRIPT_BY_THE_HOUR: readonly Reading[] = [
  // The third asking made since 13:00 holds the strip until the rows have stopped.
  ...askedFrom(ESCORT_EAST, [
    ...asTheyAreAsked(ESCORT_EAST),
    reads(ESCORT_EAST, NORTH, OVER_THE_ROWS),
    reads(ESCORT_EAST, ROCK, CLOSED_ON_THE_ROCK),
    ...homeFromTheEast(ESCORT_EAST),
    reads(ESCORT_EAST, ANYWHERE, CLOSED),
  ]),
  ...inTheNorth(ESCORT_EAST_GONE),
  ...ahead(TOO_LATE_FROM_THE_ROCK, [SEAT, SLOPE, ...THE_EAST], [STRIP]),
  ...fromTheStrip(TOO_LATE_FROM_THE_ROCK, LAST_ROWS),
  ...homeFromTheEast(TOO_LATE_FROM_THE_ROCK),
  reads(TOO_LATE_FROM_THE_ROCK, ANYWHERE, TOO_LATE),
  ...ahead(TOO_LATE_FROM_THE_SLOPE, [SEAT, SLOPE, ...THE_EAST]),
  ...fromTheRock(TOO_LATE_FROM_THE_SLOPE, LAST_ROWS),
  ...fromTheStrip(TOO_LATE_FROM_THE_SLOPE, LAST_ROWS),
  // Nobody that far off is in time for the rows any more.
  ...homeFromTheEast(TOO_LATE_FROM_THE_SLOPE),
  reads(TOO_LATE_FROM_THE_SLOPE, ANYWHERE, TOO_LATE),
  reads(ESCORT_EAST_GONE, SLOPE, ON_THE_SLOPE),
  ...ahead(ESCORT_EAST_GONE, [SEAT, ...THE_EAST]),
  ...fromTheRock(ESCORT_EAST_GONE, LAST_ROWS),
  ...fromTheStrip(ESCORT_EAST_GONE, LAST_ROWS),

  // Made since 09:00 and before 13:00, it is over at the escort's eastern leg.
  ...askedFrom(ESCORT_LEAVES, [
    ...asTheyAreAsked(ESCORT_GONE),
    reads(ESCORT_GONE, NORTH, OVER_THE_ROWS),
    ...waiting(TOO_LATE_FROM_THE_SEAT, 'T+13:15'),
    ...homeFromTheEast(ESCORT_GONE),
    reads(TOO_LATE_FROM_THE_SEAT, ANYWHERE, TOO_LATE),
    ...behind(ESCORT_GONE),
    ...waiting(ESCORT_GONE, 'T+13:15'),
  ]),
  ...inTheNorth(ESCORT_EAST),
  reads(TOO_LATE_FROM_THE_SEAT, SLOPE, ON_THE_SLOPE),
  // From here on one that far off is not waited for: the other hears all five, and has its order first.
  ...ahead(TOO_LATE_FROM_THE_SEAT, [SEAT, ...THE_EAST]),
  ...fromTheRock(TOO_LATE_FROM_THE_SEAT, LAST_ROWS),
  ...fromTheStrip(TOO_LATE_FROM_THE_SEAT, LAST_ROWS),
  ...inTheEast(ESCORT_EAST),
  reads(TOO_LATE_FROM_THE_SEAT, ANYWHERE, TOO_LATE),

  // First who is far off in the north-east: *still short of the western slope* is said of it as well.
  ...inTheEast(ESCORT_GONE),
  ...behind(ESCORT_GONE),
  reads(ESCORT_GONE, SLOPE, ON_THE_SLOPE),
  // The Holdfast's are heard from inside the closure, and the optional row rings it (§7).
  ...inTheNorth(ESCORT_GONE, TRANSCRIPT),
  ...fromTheRock(ESCORT_GONE, LAST_ROWS),
  ...fromTheStrip(ESCORT_GONE, LAST_ROWS),
  reads(ESCORT_GONE, ANYWHERE, AT_THE_SEAT),

  // From 04:00, and from a third asking made before that.
  ...underTheEscort(ESCORT_COMES),
  ...askedFrom(0, asTheyAreAsked(0)),
  ...inTheEast(0),
  ...inTheNorth(0),
  ...behind(0),
  ...waiting(ESCORT_COMES, 'T+09:15'),
  ...askedFrom(0, waiting(0, 'T+09:15')),
  reads(0, SLOPE, ON_THE_SLOPE),
  ...fromTheRock(0, EARLY_ROWS),
  ...fromTheStrip(0, EARLY_ROWS),
  reads(0, ANYWHERE, AT_THE_SEAT),

  NOBODY_TO_SEND,
];

/**
 * §8 — the way home, which is never the short one (#2626). One click east from the strip to the Kell
 * Slope passes inside the western turret's gun. From the closure the rock between is too shallow for
 * a hull bound for the slope, and its way goes round by the vents, under the same turret: so one that
 * is there comes back to the strip first, at any hour. And the western slope is the pack's ground at
 * 17:30 (§9), so nobody is left to lie there: they are taken on to the ring as soon as they have
 * heard what they were up for.
 */
const HOME_FROM_THE_STRIP: Line = {
  text: 'Two of three ears on the slope, by the long way.',
  gloss:
    'Bring any Submersible in the strip home by the western slope, and go silent there: straight east to the Kell Slope is under corridor guns.',
  viaMarkerId: 'west-slope',
};
const HOME_BEFORE_THE_ESCORT: Line = {
  text: HOME_FROM_THE_STRIP.text,
  gloss:
    'Bring any Submersible in the strip to the western slope now, and go silent there: corridor guns come by T+05:00 and leave at T+09:00.',
  markerId: 'west-slope',
};
/** From the rows the strip's east end is one clear click, and to the rows it is from everywhere north. */
const HOME_FROM_THE_ROWS: Line = {
  text: HOME_FROM_THE_STRIP.text,
  gloss:
    "Bring any Submersible over the rows, or south of them, to the strip's east end, silent: straight to the Kell Slope is under corridor guns.",
  viaMarkerId: 'east-end',
};
/** The same from the hour the closure's own two walk east (§9, 14:00), and one leg shorter. */
const TO_THE_ROCK: Line = {
  text: HOME_FROM_THE_STRIP.text,
  gloss:
    'Bring any Submersible over the rows, or south of them, to the rock, silent: straight on to the Kell Slope it is under corridor guns.',
  viaMarkerId: 'rock',
};
const HOME_BY_THE_ROWS: Line = {
  text: HOME_FROM_THE_STRIP.text,
  gloss:
    'Take any Submersible in the closure or near the rows to the ring over them first, silent: other ways to the Kell Slope are under corridor guns.',
  viaMarkerId: 'rows',
};
/** Made after 16:00, the third asking has the escort's Cruiser over the strip to the close (§9). */
const LEFT_IN_THE_NORTH: Line = {
  text: 'One is north of the closure, and the closure is enforced.',
  gloss:
    'Leave any Submersible near the rows there, silent, out of corridor guns, and send the others to the Kell Slope now.',
};
const ALONG_THE_SLOPE: Line = {
  text: 'Two of three ears on the slope, past its west end.',
  gloss:
    "Take any Submersible on the western slope, or short of the Kell Slope, on to the Kell Slope's ring, silent, and keep it there until T+19:00.",
};
/** Later than this, one that reads slowly and goes by the west meets the pack there. */
const TOO_LATE_BY_THE_WEST = T(17, 25);
const STRAIGHT_HOME: Line = {
  text: 'The long way to the slope is over.',
  gloss:
    "It is too late to go by the western slope: send any Submersible in the strip straight to the Kell Slope's ring now, under corridor guns.",
};
/** The row's own line, over a listener that is in the closure for the Holdfast's and has not done. */
const EARS: Words = {
  text: 'Two of three ears on the slope.',
  gloss:
    'Have 2 of your 3 listeners, Submersibles and Cruiser, on the Kell Slope at T+19:00, and leave the Cruiser silent where it began until T+16:00.',
};
/**
 * Who is north of the corridor, as far east as the frame, and the way home is open: to the rows from
 * beside it, and from there along it. One beside it first, for *over the rows, or south of them* names
 * that one as well, and the two of 45 pairs of 50 were fired on so (#2626).
 */
const homeFromTheNorth = (fromTick: number, also?: MissionPredicate): Reading[] =>
  fromTick < TWO_WALK_EAST
    ? [
        ...readsIn([WEST_OF_THE_LANE, ...EAST_OF_THE_LANE], fromTick, HOME_BY_THE_ROWS, also),
        reads(fromTick, LANE, HOME_FROM_THE_ROWS, also),
      ]
    : [
        ...readsIn(EAST_OF_THE_LANE, fromTick, HOME_BY_THE_ROWS, also),
        reads(fromTick, WAY_TO_THE_ROCK, TO_THE_ROCK, also),
      ];
/**
 * After a third asking one may be on the rock and the other over the rows, and only the second has to
 * wait: the pack is on the first one's way from 18:15.
 */
const DOWN_FROM_THE_ROCK: Line = {
  text: 'Two of three ears on the slope, and the way down is clear.',
  gloss:
    "Send any Submersible on the rock down to the Kell Slope's ring now, and go silent there: it has to be on the slope at T+19:00.",
};
/** The row's word to all three, once the rows have stopped. */
const COME_DOWN: Words = {
  text: 'The rows have stopped. Two of three ears is a column.',
  gloss:
    'Send 2 of your 3 listeners, the Submersibles and the Cruiser, to the Kell Slope now: they have to be on it at T+19:00.',
};
/**
 * §8 — the nine who do not listen, and a click that took them along (#2626). At 16:00 they were sent
 * straight down from wherever they lay, and all eleven taken round by the east in the first minute, by
 * who then did as every line said, came down two strong. So `the-slope` has the way home for them from
 * the first tick: by the rows and the north-east, which no gun reaches until the third asking is made.
 */
const ofTheNine = (region: string): MissionPredicate[] => [
  { kind: 'extract', role: 'cohort', region, count: 1 },
  { kind: 'extract', role: 'ears', hull: UnitKind.Cruiser, region, count: 1 },
];
const nineIn = (regions: readonly string[], line: Line): Reading[] =>
  regions.flatMap(ofTheNine).map((when) => ({ when, ...line }));
const NINE_BY_THE_EAST: Line = {
  text: 'The column lies south of the corridor, and some of it does not.',
  gloss:
    'Bring any Chorister, or the Cruiser, north of the corridor or in its east home by the north-east and the eastern shoulder, silent, clear of every gun.',
  viaMarkerId: 'north-east',
  markerId: 'east-shoulder',
};
const NINE_BY_THE_ROWS: Line = {
  text: NINE_BY_THE_EAST.text,
  gloss:
    'Take any Chorister, or the Cruiser, in the closure or near the rows to the ring over them first, silent: other ways home are under corridor guns.',
  markerId: 'rows',
};
const NINE_BY_THE_WEST: Line = {
  text: NINE_BY_THE_EAST.text,
  gloss:
    'Bring any Chorister, or the Cruiser, in the strip or on the rock home by the western slope, silent: straight east to the Kell Slope is under corridor guns.',
  viaMarkerId: 'west-slope',
};
/** With the escort on its way to the strip, or over it: awake, for silent the strip is two minutes long. */
const NINE_OUT_NOW: Line = {
  text: NINE_BY_THE_EAST.text,
  gloss:
    'Guns come: bring any Chorister, or the Cruiser, in the strip or on the rock to the Kell Slope by the western slope now, awake.',
  viaMarkerId: 'west-slope',
};
/** They are whole there, and not on the slope at the close, which the others are enough for. */
const NINE_STAY: Line = {
  text: NINE_BY_THE_EAST.text,
  gloss:
    'Keep any Chorister, or the Cruiser, in the closure or near the rows in the ring over them, silent: no gun reaches it there, as they do on most ways home.',
  markerId: 'rows',
};
const IN_THE_EAST = ['the-corridor-east', 'north-and-east'];
const BESIDE_THE_ROWS = ['the-closure', 'north-of-the-frame', 'by-the-frame'];
/** On the way round by the north-east, which was called back to where it had come from. */
const ON_THE_WAY_ROUND = ['north-of-the-closure', 'the-way-round'];
const IN_THE_WEST = ['the-strip', 'the-way-up', 'the-rock'];
const AWAY = [...BESIDE_THE_ROWS, 'north-of-the-closure', ...IN_THE_EAST, ...IN_THE_WEST];
/** From 16:00 who is still where they began goes first: one of the nine up there hid that order. */
const THE_EIGHT_FIRST: Line = {
  text: 'The rows have stopped. Six of eight on the slope is a column.',
  gloss:
    "Send the Choristers on the shoulder to the Kell Slope now: 6 of your 8 have to be on it, the map's southern 500 m, at T+19:00.",
};
/** On the shoulder's north side with the escort asked for: straight down from there passes its gun. */
const NINE_BY_THE_SHOULDER: Line = {
  text: NINE_BY_THE_EAST.text,
  gloss:
    'Take any Chorister, or the Cruiser, north of the eastern shoulder to the ring on it first, silent: from there the Kell Slope is clear of every gun.',
  markerId: 'east-shoulder',
};
const from = (fromTick: number, readings: readonly Reading[]): Reading[] =>
  readings.map((reading) => ({ ...reading, fromTick }));
const NINE_BY_PLACE: readonly Reading[] = [
  ...from(ROWS_STOP, nineIn(AWAY, THE_EIGHT_FIRST)).map((reading) => ({
    ...reading,
    also: { kind: 'extract', role: 'cohort', region: 'the-seats', count: 1 } as const,
  })),
  ...askedFrom(0, [
    ...nineIn(IN_THE_EAST, NINE_BY_THE_EAST),
    ...nineIn(IN_THE_WEST, NINE_OUT_NOW),
    ...nineIn([...BESIDE_THE_ROWS, 'north-of-the-closure'], NINE_STAY),
    ...from(ROWS_STOP, nineIn(['north-of-the-seats'], NINE_BY_THE_SHOULDER)),
  ]),
  ...nineIn(ON_THE_WAY_ROUND, NINE_BY_THE_EAST),
  ...nineIn(BESIDE_THE_ROWS, NINE_BY_THE_ROWS),
  ...nineIn(IN_THE_EAST, NINE_BY_THE_EAST),
  ...from(ESCORT_GONE, nineIn(IN_THE_WEST, NINE_BY_THE_WEST)),
  ...from(ESCORT_COMES, nineIn(IN_THE_WEST, NINE_OUT_NOW)),
  ...nineIn(IN_THE_WEST, NINE_BY_THE_WEST),
];
/**
 * And nobody is told to come straight down with it while the Cruiser is one of those: it is given its
 * own way, and not *the way the order above gives it*, which was sometimes none.
 */
const downWith = (regions: readonly string[], cruiser: string, viaMarkerId?: string): Reading[] =>
  regions.map((region) => ({
    when: { kind: 'survive', role: 'ears', count: 2 },
    also: ofTheNine(region)[1]!,
    fromTick: ROWS_STOP,
    text: COME_DOWN.text,
    gloss: `Send 2 of your 3 listeners to the Kell Slope now, for T+19:00, the Cruiser ${cruiser}.`,
    ...(viaMarkerId === undefined ? {} : { viaMarkerId }),
  }));
const COME_DOWN_BY_TWO_WAYS: readonly Reading[] = [
  ...downWith(IN_THE_WEST, 'by the western slope', 'west-slope'),
  ...downWith(IN_THE_EAST, 'by the north-east and the eastern shoulder', 'north-east'),
  ...askedFrom(
    0,
    downWith(
      [...BESIDE_THE_ROWS, 'north-of-the-closure'],
      'only if a Submersible is lost, past corridor guns'
    )
  ),
  ...downWith(ON_THE_WAY_ROUND, 'by the north-east and the eastern shoulder', 'north-east'),
  ...downWith(BESIDE_THE_ROWS, 'by the rows, the north-east and the eastern shoulder', 'rows'),
];
/**
 * §8 — latest first. Who is nearer a gun comes first, and who is far from every one last. On the rock
 * nothing is asked of a hull before 16:00, and that is said at each hour the escort has gone, or *guns
 * come* would stand over one short of its ring till then.
 */
const EARS_BY_THE_HOUR: readonly Reading[] = [
  // The nine who do not listen dive as they come down, and that is when it is made late (#2626).
  ...askedFrom(ROWS_STOP, [
    ...asTheyAreAsked(ROWS_STOP),
    ...homeFromTheEast(ROWS_STOP),
    reads(ROWS_STOP, ROCK, DOWN_FROM_THE_ROCK),
    reads(ROWS_STOP, NORTH, LEFT_IN_THE_NORTH),
  ]),
  reads(ESCORT_HOME, ROCK, DOWN_FROM_THE_ROCK),
  ...homeFromTheNorth(ESCORT_HOME),
  reads(TOO_LATE_BY_THE_WEST, STRIP, STRAIGHT_HOME),
  reads(ESCORT_HOME, STRIP, HOME_FROM_THE_STRIP),
  ...askedFrom(ESCORT_EAST, asTheyAreAsked(ROWS_STOP)),
  reads(ROWS_STOP, ROCK, DOWN_FROM_THE_ROCK),
  ...askedFrom(ESCORT_EAST, [reads(ROWS_STOP, NORTH, waitOverTheRows('T+16:15'))]),
  ...homeFromTheNorth(ROWS_STOP),
  reads(ROWS_STOP, STRIP, HOME_FROM_THE_STRIP),
  reads(ROWS_STOP, SLOPE, ALONG_THE_SLOPE),
  ...homeFromTheEast(ROWS_STOP),
  ...COME_DOWN_BY_TWO_WAYS,
  { when: { kind: 'survive', role: 'ears', count: 2 }, fromTick: ROWS_STOP, ...COME_DOWN },

  ...askedFrom(ESCORT_EAST, [
    ...asTheyAreAsked(ESCORT_EAST, FIVE_HEARD),
    ...homeFromTheEast(ESCORT_EAST, FIVE_HEARD),
    reads(ESCORT_EAST, NORTH, waitOverTheRows('T+16:15'), FIVE_HEARD),
  ]),
  ...homeFromTheNorth(TWO_WALK_EAST, FIVE_HEARD),
  ...homeFromTheNorth(ESCORT_EAST_GONE, FIVE_HEARD),
  reads(ESCORT_EAST_GONE, STRIP, HOME_FROM_THE_STRIP, FIVE_HEARD),
  ...homeFromTheEast(ESCORT_EAST_GONE, FIVE_HEARD),
  ...readsIn([SLOPE, SEAT], ESCORT_EAST_GONE, ALONG_THE_SLOPE, FIVE_HEARD),
  reads(ESCORT_EAST_GONE, ROCK, EARS, FIVE_HEARD),
  ...askedFrom(ESCORT_LEAVES, [
    ...asTheyAreAsked(ESCORT_GONE, FIVE_HEARD),
    ...homeFromTheEast(ESCORT_GONE, FIVE_HEARD),
    reads(HOLDFAST_STOPS, NORTH, waitOverTheRows('T+13:15'), FIVE_HEARD),
    reads(ESCORT_GONE, NORTH, waitOverTheRows('T+13:15'), EIGHT_HEARD),
  ]),
  ...homeFromTheNorth(HOLDFAST_STOPS, FIVE_HEARD),
  ...homeFromTheEast(ESCORT_GONE, FIVE_HEARD),
  ...homeFromTheNorth(ESCORT_GONE, EIGHT_HEARD),
  // Until then one is there for the Holdfast's, and nobody calls it home.
  ...readsIn([CLOSURE, ...NEAR_THE_ROWS], ESCORT_GONE, EARS),
  reads(ESCORT_GONE, STRIP, HOME_FROM_THE_STRIP, FIVE_HEARD),
  ...readsIn([SLOPE, SEAT], ESCORT_GONE, ALONG_THE_SLOPE, FIVE_HEARD),
  reads(ESCORT_GONE, ROCK, EARS, FIVE_HEARD),

  // Until the escort has left: out of the strip by the rock, and over the rows it waits.
  ...underTheEscort(ESCORT_COMES, FIVE_HEARD),
  ...askedFrom(0, asTheyAreAsked(0, FIVE_HEARD)),
  ...homeFromTheEast(0, FIVE_HEARD),
  ...askedFrom(0, [reads(0, NORTH, waitOverTheRows('T+09:15'), FIVE_HEARD)]),
  ...readsIn(NEAR_THE_ROWS, TOO_LATE_FROM_THE_ROWS, waitOverTheRows('T+09:15'), FIVE_HEARD),
  ...homeFromTheNorth(0, FIVE_HEARD),
  reads(0, STRIP, HOME_BEFORE_THE_ESCORT, FIVE_HEARD),
  ...readsIn([SLOPE, SEAT], 0, ALONG_THE_SLOPE, FIVE_HEARD),
];

/**
 * §8 — the Holdfast, while it is turned, from the one place it is heard from (#2626). One short line
 * each: five rows are open at once here, and a second line on this one pushes it off the panel. Each
 * says whose sounds it is for, since a hull sent for them is one the row above does not take home.
 */
const WHOLE: Words = {
  text: 'Eight of ten, and the Holdfast among them.',
  gloss: "Hear 8 of the 10, the Holdfast's among them.",
};
const forTheHoldfast = (what: string, viaMarkerId: string): Line => ({
  ...WHOLE,
  gloss: `For the Holdfast's, ${what}.`,
  viaMarkerId,
});
const firstTo = (place: string, viaMarkerId: string): Line =>
  forTheHoldfast(`send a Submersible ${place} first`, viaMarkerId);
/** The row's own line, for whoever is left and whatever the hour. */
const plainly = (fromTick: number): Reading => ({ when: ANYWHERE, fromTick, ...WHOLE });
const WAIT_ON_THE_ROCK = forTheHoldfast(
  'hold a Submersible on the rock, silent, to T+09:15',
  'rock'
);
const IN_THE_CLOSURE = forTheHoldfast(
  "hold a Submersible, silent, in the closure's ring",
  'closure'
);
/** And from over the rows, out of every gun, by one that is up there at any hour of the day. */
const WITH_THE_ROWS = forTheHoldfast('hold a Submersible, silent, over the rows', 'rows');
const HOLDFAST_BY_THE_HOUR: readonly Reading[] = [
  plainly(HOLDFAST_STOPS),
  ...readsIn(NEAR_THE_ROWS, 0, WITH_THE_ROWS),

  // Made since 09:00, the third asking has the escort's Cruiser over the ring until they stop.
  ...askedFrom(ESCORT_LEAVES, [plainly(ESCORT_GONE)]),
  reads(ESCORT_GONE, CLOSURE, IN_THE_CLOSURE),
  plainly(T(12, 10)),
  // Eight are heard there alone, four of Marr's among them: a pair that is late need not hear five first.
  reads(ESCORT_GONE, STRIP, IN_THE_CLOSURE),
  plainly(T(11, 30)),
  // Straight to the closure from the rock, the western hull of two passes the gate's Corvettes.
  reads(ESCORT_GONE, ROCK, firstTo('to the east end', 'east-end')),
  plainly(T(10, 15)),
  reads(ESCORT_GONE, SLOPE, firstTo('up to the rock', 'rock')),
  // From the seat only a quick reader is in time, and nobody is told how quick.
  plainly(ESCORT_GONE),

  // Down to the slope and up again in between is a dive more, and the third asking with it.
  ...askedFrom(0, [plainly(0)]),
  reads(0, STRIP, WAIT_ON_THE_ROCK, FIVE_HEARD),
  reads(0, ROCK, WAIT_ON_THE_ROCK, FIVE_HEARD),
];

/** The first asking, whichever of §9's three conditions brings it. */
const firstAsking = (
  when: MissionConditionalBeat['when'],
  note: string
): MissionConditionalBeat => ({
  kind: 'say',
  speaker: RELL,
  voice: 'plateaus',
  text:
    'Bearing inside a posted closure is asked for an asset number and a charter reference. ' +
    'This is the first time of asking.',
  note,
  when,
  // The three share a group so whichever fires retires the other two
  // (`runtime.ts`, the choice-group sweep): a column that stands into the
  // closure and one merely heard for twenty seconds are asked the same
  // question once (§9).
  choiceGroup: 'first',
});

/**
 * The Holding's column, out of the gate on the third asking — §9's five
 * `silent: false` beats and five `move` beats, hung off one predicate.
 *
 * They share a condition *and* a group, which is legal because the group is
 * swept after everything due on the pass has fired (`types.ts`, `choiceGroup`).
 * Nothing here is a new mechanism; what is new is that the mission's largest
 * reserve is authored as a consequence of the player's own exposure rather
 * than of the clock (§13).
 */
const HOLDING = ['cruiser-a', 'cruiser-b', 'corvette-a', 'corvette-b', 'corvette-c'] as const;

const holdingUnsilenced = (ordinal: string): MissionConditionalBeat => ({
  kind: 'silent',
  tag: `holding-${ordinal}`,
  active: false,
  note: '',
  when: { kind: 'tolerance', ticks: THIRD_ASKING_TICKS, tier: ResolutionTier.Classification },
  choiceGroup: 'third',
});

const holdingMoves = (ordinal: string): MissionConditionalBeat => ({
  kind: 'move',
  tag: `holding-${ordinal}`,
  x: 2500,
  y: 1100,
  note: '',
  when: { kind: 'tolerance', ticks: THIRD_ASKING_TICKS, tier: ResolutionTier.Classification },
  choiceGroup: 'third',
});

export const ATTENDING_SHALLOW: MissionDefinition = {
  ...ATTENDING_SHALLOW_HEADER,
  doc: 'docs/mission-shallow.md',
  playerSlot: PLAYER,
  playerFaction: Faction.Directorate,
  courtSlot: COURT,
  /** §10, §13 — the pack is two authored points on a slope and nothing else. */
  fauna: false,
  /**
   * §9, §13 — all three terminal rows are true of a column that has heard five
   * and come home, at four minutes past the hour or at any other, and without
   * the flag that would close the tide there. With it, `resolve` closes it, or
   * `overCall` where nothing is left that could change it.
   */
  runsItsLength: true,
  /**
   * §4, §9 — twenty-four, one Chorister under way, and the tightest budget the
   * campaign has authored since Attendance's eight. A ceiling shown in the
   * panel and never a live threshold: the Cruiser hull idles at 55, more than
   * twice it, so the budget is the mission saying that the ears travel silent.
   */
  sigBudget: 24,
  // No arrayTag and no silence order — Asset Recovery's and Intake's posture
  // (§9). The ledger never runs: the plateaus' hush at the watch-edge is
  // courtesy rather than an order (habitats.md §8), and a mission that
  // enforced it here would be pricing somebody else's manners as the
  // Directorate's law (§2, §13).
  silenceCeilingSig: 100,
  debtCapS: 0,
  /** No held freight: eleven hulls that move on their own orders. */
  escortRadiusM: 0,

  /**
   * §11's mission regions — only what a predicate, a marker or a reader
   * addresses. The map paints all seven and is reused unchanged.
   */
  regions: [
    {
      id: 'grid-spur',
      x: 0,
      y: 1250,
      widthM: 5000,
      heightM: 500,
      note: 'The Grid Spur — the posted closure, east to west. The one Mid-Water ribbon north of the strip: a Directorate hull that dives to its floor runs at forty again, and standing in it is the offence. The first asking keys on it',
    },
    {
      id: 'kell-slope',
      x: 0,
      y: 2500,
      widthM: 5000,
      heightM: 500,
      note: 'The Kell Slope — the southern edge falling away to 900 m. PF 1.60: the column is heard arriving and heard leaving. The withdrawal region, and `the-slope` and `the-ears` count into it',
    },
    {
      id: 'east-of-the-slope',
      x: 1900,
      y: 1750,
      widthM: 3100,
      heightM: 1250,
      note: 'Where the column lies, and the way from there to the western slope: a Submersible here has not caught up with the other. Counted by nothing (#2626)',
    },
    {
      id: 'the-closure',
      x: 0,
      y: 550,
      widthM: 1700,
      heightM: 1200,
      note: 'The closure west of the frame, and the ground over it that the escort reaches from the strip: a listener here goes north to the rows at once when the escort is on its way. Counted by nothing (#2626)',
    },
    {
      id: 'north-of-the-closure',
      x: 0,
      y: 0,
      widthM: 1700,
      heightM: 700,
      note: 'The gardens where the rows are, with the ring over them, which no gun of the corridor reaches from anywhere it stands. Counted by nothing (#2626)',
    },
    {
      id: 'north-of-the-frame',
      x: 1700,
      y: 0,
      widthM: 900,
      heightM: 700,
      note: 'And the ground east of them from which a listener is there before the Holding’s column is across the way, and has to be: where that stands it reaches most of this. Counted by nothing (#2626)',
    },
    {
      id: 'the-way-round',
      x: 1700,
      y: 0,
      widthM: 900,
      heightM: 500,
      note: 'The north of that ground, where the nine go by on their way home from the rows. Counted by nothing (#2626)',
    },
    {
      id: 'the-way-from-the-rows',
      x: 800,
      y: 0,
      widthM: 400,
      heightM: 1750,
      note: "From the rows to the strip's east end, clear of the gate's Corvettes on one side and of the western turret on the other: a listener here goes on south, and one beside it goes to the rows first. Counted by nothing (#2626)",
    },
    {
      id: 'west-of-the-way',
      x: 0,
      y: 0,
      widthM: 800,
      heightM: 1750,
      note: "The water beside that way, on the gate's side. By every way but the one to the rows' ring a hull passes a gun from here. Counted by nothing (#2626)",
    },
    {
      id: 'east-of-the-way',
      x: 1200,
      y: 0,
      widthM: 500,
      heightM: 1750,
      note: "And on the frame's side. Counted by nothing (#2626)",
    },
    {
      id: 'by-the-frame',
      x: 1700,
      y: 700,
      widthM: 650,
      heightM: 1050,
      note: 'The corridor about the frame. The ring over the rows is the nearest place no gun reaches, and from its northern edge the one way that passes none. Counted by nothing (#2626)',
    },
    {
      id: 'the-way-to-the-rock',
      x: 0,
      y: 0,
      widthM: 1200,
      heightM: 1750,
      note: "And from the rows to the rock, with everything west of it, once the closure's own two have walked east. Counted by nothing (#2626)",
    },
    {
      id: 'north-and-east',
      x: 2600,
      y: 0,
      widthM: 2400,
      heightM: 700,
      note: 'And farther east, where a listener comes that goes round the guns that way. To the rows from here it passes north of them, until the third asking has the Holding’s column across the way. Counted by nothing (#2626)',
    },
    {
      id: 'the-corridor-east',
      x: 2350,
      y: 700,
      widthM: 2650,
      heightM: 1050,
      note: 'And the corridor there, with the ground from which the way to the rows is under its guns. Counted by nothing (#2626)',
    },
    {
      id: 'short-of-the-shoulder',
      x: 2700,
      y: 1750,
      widthM: 2300,
      heightM: 450,
      note: "And the shoulder's north side, above the ring there. From here that ring is a short step away from every gun, and a hull sent west passes inside the escort's 900 m. Counted by nothing (#2626)",
    },
    {
      id: 'north-of-the-seats',
      x: 2700,
      y: 1750,
      widthM: 2300,
      heightM: 340,
      note: 'The shoulder north of where they began, down to ten metres short of the seats. Counted by nothing (#2626)',
    },
    {
      id: 'the-seats',
      x: 3200,
      y: 2100,
      widthM: 700,
      heightM: 399,
      note: 'Where the eight Choristers began, and lie until 16:00. Counted by nothing (#2626)',
    },
    {
      id: 'the-shoulders-corner',
      x: 2700,
      y: 2200,
      widthM: 600,
      heightM: 100,
      note: 'And its western corner, as far as the seats, for the same reason. Counted by nothing (#2626)',
    },
    {
      // §11 — the way the listeners take, for the rows' readings alone (#2626).
      id: 'the-western-slope',
      x: 300,
      y: 2500,
      widthM: 1600,
      heightM: 500,
      note: "The Kell Slope's west end, and the way to the rock. `kell-slope` is what counts: this is only read by",
    },
    {
      id: 'the-rock',
      x: 300,
      y: 2000,
      widthM: 1400,
      heightM: 500,
      note: "The shoulder's rock between the strip and the western slope, 340 m down: nobody dives to stand on it. Counted by nothing: `the-transcript` and `the-whole` read by it (#2626)",
    },
    {
      id: 'the-way-up',
      x: 0,
      y: 2000,
      widthM: 1050,
      heightM: 250,
      note: 'The rock between its ring and the strip, all of it in reach of an escort that stands there. Counted by nothing (#2626)',
    },
    {
      id: 'the-rocks-far-side',
      x: 1050,
      y: 2000,
      widthM: 850,
      heightM: 250,
      note: 'The same farther east, from where the way to the ring is along under that escort, and down to the western slope is away from it. Counted by nothing (#2626)',
    },
    {
      id: 'east-of-the-rock',
      x: 700,
      y: 2250,
      widthM: 1200,
      heightM: 250,
      note: 'And the rock east of the ring, most of it in that reach too, and the same way out of it. Counted by nothing (#2626)',
    },
    {
      id: 'the-strip',
      x: 0,
      y: 1750,
      widthM: 2000,
      heightM: 250,
      note: "The strip — the water directly beneath Marr's outer rows, from the closure's southern edge to y 2,000, which falls between §7's two Bearing lines: y 1,900 for a Chorister and 2,050 for a submersible. Its first seven cells, x 0 to 1,750, are the shoulder's Open Water at 340 m and PF 1.00. The last, under the sixth row, is the Vent Under-run's west edge, Thermal Vein at 620 m and PF 0.45, and directly beneath that row it draws both lines north, to y 1,863 and y 1,924. Counted by nothing: `the-transcript` and `the-ears` read by it (§11, #2626)",
    },
  ],

  /**
   * §11 — a marker reaches the client while an objective naming it is shown
   * (`projectMissionView`): the slope from the start, the strip and the way to
   * it until five are heard, and the closure for as long as the Holdfast is
   * heard from it (#2626).
   */
  markers: [
    {
      id: 'slope',
      label: 'The Kell Slope. The line is at four hundred, and the column is asked to be under it.',
      name: 'The Kell Slope',
      x: 2500,
      y: 2750,
      radiusM: 250,
    },
    {
      // §7 — one Submersible to an end. Both lie 40 m and more clear of the closure, whose floor is
      // deeper: a click in that from the slope goes round by the vents, under a turret.
      id: 'west-end',
      label: "The strip's west end. Marr's first row is heard from it.",
      name: 'The west end',
      x: 820,
      y: 1835,
      radiusM: 45,
    },
    {
      id: 'east-end',
      label: "The strip's east end. Marr's second row to the fifth are heard from it.",
      name: 'The east end',
      x: 1060,
      y: 1870,
      radiusM: 60,
    },
    {
      id: 'west-slope',
      label: 'The western slope. The way to the strip, out of the reach of the corridor.',
      name: 'The western slope',
      // No farther east: from x 1400 on, an awake hull's way up to the rock climbs by the edge of the
      // vents, inside the western turret's gun.
      x: 1100,
      y: 2800,
      radiusM: 125,
    },
    {
      // §9 — out of the escort's guns while it stands at x 1,200, with room for the hull behind, and
      // no dive from the strip to it.
      id: 'rock',
      label: 'The rock. Out of the reach of the corridor while it stands over the strip.',
      name: 'The rock',
      x: 560,
      y: 2390,
      radiusM: 75,
    },
    {
      // §7, §9 — 991 m and more from everywhere a gun of the corridor stands, and every sound in hearing.
      id: 'rows',
      label:
        'The rows. What is turned on the Shelf is heard from among them, and no gun reaches them.',
      name: 'The rows',
      x: 950,
      y: 300,
      radiusM: 75,
    },
    {
      // §9 — the way home from the far east, 1,000 m and more from every place a gun stands until the
      // closure's own Corvettes come this far at 16:54, and 1,082 m from those.
      id: 'north-east',
      label: 'The north-east. The way home round the corridor, by the edge of its water.',
      name: 'The north-east',
      x: 3900,
      y: 500,
      radiusM: 75,
    },
    {
      // §11 — on the shoulder and not on the slope: bound for that, a hull goes down by the vents.
      id: 'east-shoulder',
      label: 'The eastern shoulder. Where the column lay down, south of the corridor.',
      name: 'The eastern shoulder',
      x: 3850,
      y: 2400,
      radiusM: 75,
    },
    {
      id: 'closure',
      label: 'The closure. The Holdfast is heard from inside it, until the thirteenth minute.',
      name: 'The closure',
      x: 1020,
      y: 1335,
      radiusM: 75,
    },
  ],

  parties: [
    {
      slot: PLAYER,
      faction: Faction.Directorate,
      note: "A cohort of the 4th Trench Cohort, up the Kell slope in the tide's dark and lying quiet on the shoulder: one Cruiser hull, two Abyssal Submersibles and eight Choristers, all eleven armed and all eleven already above the line (§2, §3). No structures, no production, no reinforcement and no repair",
      units: [
        chorister(
          'one',
          3350,
          'The westmost of the eight, and the seat the corridor comes nearest to. 1,070 m from the escort’s nearest Corvette, and at 4.3 it is nothing to it'
        ),
        chorister('two', 3400, ''),
        chorister('three', 3450, ''),
        chorister('four', 3500, ''),
        chorister('five', 3550, ''),
        chorister('six', 3600, ''),
        chorister('seven', 3650, ''),
        chorister(
          'eight',
          3700,
          'The eighth. Six of these are a column at the close and the mission never says which six (§8)'
        ),
        {
          tag: 'submersible-west',
          kind: UnitKind.AbyssalSubmersible,
          x: 3400,
          y: 2350,
          depthM: SEAT_DEPTH_M,
          role: 'ears',
          armed: true,
          note: 'The best armed ears in the game, and one of the only two hulls on the map that hold five of Marr’s six rows at Bearing from one standing (§3, §7)',
        },
        {
          tag: 'submersible-east',
          kind: UnitKind.AbyssalSubmersible,
          x: 3650,
          y: 2350,
          depthM: SEAT_DEPTH_M,
          role: 'ears',
          armed: true,
          note: '',
        },
        {
          tag: 'cruiser-hull',
          kind: UnitKind.Cruiser,
          x: 3525,
          y: 2325,
          depthM: SEAT_DEPTH_M,
          role: 'ears',
          armed: true,
          note: "The column's command ears and the only hull it has that reaches past 650 m — and the loudest thing it owns: 55 while merely sitting, against a budget of 24. Silent it is 7.6, which is still nothing to anybody on this map (§3)",
        },
      ],
    },

    {
      slot: CONCERN,
      faction: Faction.Bathyarch,
      note: "The concern, whole: Thin Water's frame on a tensioned spur, Rell's escort walking the closure in Klaxon posture, the second element idling at the corridor's western gate, and the Holding's column at the wall's gate under Silent Running. Four formations, four sets of beats, one order — and one slot, because hostility here is ownership and a closure that shot its own escort would be nobody's idea of a posted corridor (§5, and the file header)",
      units: [
        {
          tag: 'corridor-cruiser',
          kind: UnitKind.Cruiser,
          x: 2400,
          y: 1500,
          depthM: CORRIDOR_DEPTH_M,
          armed: true,
          note: 'Two hundred metres short of where Thin Water’s Cruiser ended its tide. At 55 idle it reads 10.34 to a submersible at the seat — Track, exact hull and facing, from the first tick — which is why this mission can be about a decision (§7)',
        },
        {
          tag: 'corridor-corvette-one',
          kind: UnitKind.Corvette,
          x: 2300,
          y: 1450,
          depthM: CORRIDOR_DEPTH_M,
          armed: true,
          note: 'Klaxon posture, walking the closure. Not hunting, and audible for four minutes before it is anywhere',
        },
        {
          tag: 'corridor-corvette-two',
          kind: UnitKind.Corvette,
          x: 2500,
          y: 1550,
          depthM: CORRIDOR_DEPTH_M,
          armed: true,
          note: 'The escort’s nearest hull to the seat, 1,070 m off',
        },
        {
          tag: 'element-one',
          kind: UnitKind.Corvette,
          x: 300,
          y: 1400,
          depthM: CORRIDOR_DEPTH_M,
          armed: true,
          note: "The closure, on its own clock, at Thin Water's own west-end coordinates. It is not hunting; it is closing a corridor at the end of a tide, and it is why the column's clock ends when it does (§5)",
        },
        {
          tag: 'element-two',
          kind: UnitKind.Corvette,
          x: 300,
          y: 1550,
          depthM: CORRIDOR_DEPTH_M,
          armed: true,
          note: 'The nearer of the two to everything on the strip, which §7’s table does not measure to and this file’s header does',
        },
        {
          tag: 'holding-cruiser-a',
          kind: UnitKind.Cruiser,
          x: 125,
          y: 1050,
          depthM: SEAT_DEPTH_M,
          armed: true,
          note: "At the wall's gate under Silent Running: a Cruiser at 7.6 is Contact to a submersible on the strip from 1,638 m and a smudge all tide. It is moved by exactly one thing, and that thing is the third asking (§5, §9)",
        },
        {
          tag: 'holding-cruiser-b',
          kind: UnitKind.Cruiser,
          x: 125,
          y: 1200,
          depthM: SEAT_DEPTH_M,
          armed: true,
          note: '',
        },
        {
          tag: 'holding-corvette-a',
          kind: UnitKind.Corvette,
          x: 250,
          y: 1100,
          depthM: SEAT_DEPTH_M,
          armed: true,
          note: '',
        },
        {
          tag: 'holding-corvette-b',
          kind: UnitKind.Corvette,
          x: 375,
          y: 1050,
          depthM: SEAT_DEPTH_M,
          armed: true,
          note: '',
        },
        {
          tag: 'holding-corvette-c',
          kind: UnitKind.Corvette,
          x: 375,
          y: 1200,
          depthM: SEAT_DEPTH_M,
          armed: true,
          note: '',
        },
      ],
      /**
       * §5 — Thin Water's frame, left armed on a tensioned spur, seated where
       * `thinWater.ts` seats it. A Sentinel Turret *listens*: HYD 55 holds a
       * cruising Chorister at Bearing out to 1,990 m and a silent one out to
       * 683, and its gun fires on what is in range, heard or not — so seven hundred metres
       * either side of the frame is a turret's water. Nobody has taken them
       * down, because nobody takes a closure down.
       */
      structures: [
        {
          tag: 'frame-turret-west',
          kind: StructureKind.SentinelTurret,
          x: 1850,
          y: 1500,
          depthM: FRAME_DEPTH_M,
          note: "The one 351 m from a Chorister standing under Marr's sixth row. The mission never says not to; it prints the distance (§7)",
        },
        {
          tag: 'frame-turret-east',
          kind: StructureKind.SentinelTurret,
          x: 2150,
          y: 1500,
          depthM: FRAME_DEPTH_M,
          note: '',
        },
      ],
    },

    {
      slot: VOICES,
      faction: Faction.Pelagia,
      note: "The Shelf's voices — gardens turning a question and two plateaus ringing off-tide. Nobody's asset: a slot, ten attendable sounds and two that are not (§5, §6)",
      units: [],
      emitters: [
        marrRow(
          'one',
          'first',
          250,
          "Marr's westmost outer row. The two outer rows of either five-row station are 1,498 m out and read 1.55 — Bearing, and only just"
        ),
        marrRow('two', 'second', 575, ''),
        marrRow(
          'three',
          'third',
          900,
          'The row a submersible stands under at (900, 1850) and holds five from — and the row §12 prints the entered line of'
        ),
        marrRow(
          'four',
          'fourth',
          1225,
          'The row a submersible stands under at (1225, 1850) and holds the other five from — 325 m and twelve silent seconds away (§7)'
        ),
        marrRow(
          'five',
          'fifth',
          1550,
          'The row §12 prints the gap line of: *Not entered: the fifth row.*'
        ),
        marrRow(
          'six',
          'sixth',
          1875,
          'The sixth, and the one that costs: a Chorister directly beneath it holds it at 1.62 and stands 351 m from the western turret, at Classification, inside a 700 m gun (§7)'
        ),
        gateRow(
          'one',
          375,
          "The Holdfast's westmost. Three minutes in the middle of the tide, and heard from nowhere south of the corridor"
        ),
        gateRow('two', 625, ''),
        gateRow('three', 875, ''),
        gateRow(
          'four',
          1125,
          'The fourth. Eight of ten needs the Holdfast, and the Holdfast needs the corridor stood in (§8)'
        ),
        bell(
          'bell-kell',
          4400,
          2000,
          290,
          T(6),
          "Kell's bell, in the replanted face, rung by a plateau that lost two hundred people to somebody else's containment order in 197 PC. No reading: it is heard everywhere and entered nowhere"
        ),
        bell(
          'bell-teel',
          2875,
          125,
          280,
          T(11),
          "Teel's bell, on the shoulder's north edge. Two. Also not entered"
        ),
      ],
    },
  ],

  /**
   * §3's "What the column does not carry", as dead affordances with the
   * column's own reasons shown.
   *
   * **Active sonar is deliberately absent from this list.** Mission 3 handed
   * it over and this mission refuses nothing: it states the price instead —
   * SIG 95, a 900 m reveal and a self-reveal at 2,400 m to HYD 50, with no
   * water on this map below the layer's duct to take the ×0.3 back, against
   * ears that already hold the escort's Cruiser at Track from 2,376 m. The
   * button buys nothing and costs the mission, and fencing it would make the
   * point on the player's behalf.
   */
  locks: [
    { ability: 'construction', reason: "nothing is built on somebody else's shoulder" },
    { ability: 'mines', reason: 'nothing is left in water the plateaus tend' },
    { ability: 'depthCharges', reason: 'nothing is left in water the plateaus tend' },
  ],

  /**
   * §8's five rows, in the document's order. Three are terminal and the count
   * is decided by them alone; the last two are read out at the close and never
   * ranked — and they are authored after the three so `objectiveReadings`
   * appends `the-record`'s pair and then `the-whole`'s, which is the order §8
   * states.
   *
   * **No keystone, and the omission is the argument** (§8): a column that
   * entered ten rows and left three hulls on the shoulder and a column that
   * came down whole with four rows read as the same sentence, because the
   * Directorate does not price bodies against a record.
   */
  objectives: [
    {
      id: 'the-transcript',
      ...TRANSCRIPT,
      initial: ObjectiveStatus.Pending,
      terminal: true,
      markerId: 'west-end',
      states: TRANSCRIPT_BY_THE_HOUR,
      statesWhileOpen: true,
      // §8 — Marr's rows stop at 16:00, and a column with nobody left hears no more of them.
      gapped: {
        text: 'Fewer than five are entered, and no more can be.',
        gloss: 'Fewer than 5 of the 10 sounds were heard, and no more can be.',
      },
      // §8 — monotone, and revealed from 00:00. An emitter resolved at Tier 2
      // while sounding is banked for the rest of the match (`runtime.ts`), so
      // the transcript is a walk and not a vigil: 2.3 km from the seat, a few
      // seconds standing, and back.
      predicate: { kind: 'attend', count: 5 },
    },
    {
      id: 'the-slope',
      text: "The column is under the line at the tide's turn. Six of eight on the slope is a column.",
      gloss:
        "Have 6 of your 8 Choristers on the Kell Slope, the map's southern 500 m, at T+19:00, and leave them silent where they began until T+16:00.",
      states: [
        ...NINE_BY_PLACE,
        {
          when: { kind: 'survive', role: 'cohort', count: 6 },
          fromTick: T(16),
          text: 'The rows have stopped. Six of eight on the slope is a column.',
          gloss:
            "Send the Choristers to the Kell Slope now, and the Cruiser with them: 6 of your 8 have to be on it, the map's southern 500 m, at T+19:00.",
        },
      ],
      statesWhileOpen: true,
      requiresAlive: {
        minimums: [{ role: 'cohort', count: 6 }],
        text: 'Six of eight is a column, and six are not left.',
        gloss: 'Fewer than 6 Choristers are left to stand on the Kell Slope.',
      },
      initial: ObjectiveStatus.Pending,
      terminal: true,
      markerId: 'slope',
      // §8 — asked for from 00:00 and read at the close. An `extract` latches
      // Met the first pass it is true, so without this a column that dipped
      // south at 05:00 and walked back would have satisfied *under the line at
      // the tide's turn* at five minutes past the hour. It was revealed at
      // 18:00 for that until #2626.
      standing: true,
      predicate: { kind: 'extract', role: 'cohort', region: 'kell-slope', count: 6 },
    },
    {
      id: 'the-ears',
      ...EARS,
      states: EARS_BY_THE_HOUR,
      statesWhileOpen: true,
      requiresAlive: {
        minimums: [{ role: 'ears', count: 2 }],
        text: 'Two of three ears, and two are not left.',
        gloss: 'Fewer than 2 of your 3 listeners are left to stand on the Kell Slope.',
      },
      initial: ObjectiveStatus.Pending,
      terminal: true,
      markerId: 'slope',
      standing: true,
      // Two rows and not one, because `MissionUnit.role` is one string per
      // hull (§8, §13). The mission wants the counts separately anyway — six
      // of eight and two of three read better than eight of eleven, and the
      // Undermarshalcy does not round up.
      predicate: { kind: 'extract', role: 'ears', region: 'kell-slope', count: 2 },
    },
    {
      id: 'the-record',
      text: 'What is heard of the column is entered by the concern, and read later, elsewhere.',
      gloss: 'How long your hulls have been classified: a dive fills it fast.',
      // §8 — a fact about somebody else's registry, "neither good nor bad" (#1883, #2626).
      record: true,
      initial: ObjectiveStatus.Pending,
      // §8 — sixty seconds of Classification, cumulative, in anybody's ears.
      // Non-terminal: meeting it is neither good nor bad, it is a fact about
      // somebody else's registry, and the Directorate enters facts.
      predicate: { kind: 'tolerance', ticks: RECORD_TICKS, tier: ResolutionTier.Classification },
      reading: {
        met: "The column was classified for a minute of the tide by ears that write things down. The corridor's book was opened on it, and the book has a third page.",
        unmet:
          "The column was heard and not held. The corridor's book was opened and closed on a bearing.",
      },
    },
    {
      id: 'the-whole',
      ...WHOLE,
      states: HOLDFAST_BY_THE_HOUR,
      statesWhileOpen: true,
      gapped: {
        text: 'Fewer than eight can be entered now.',
        gloss: 'Fewer than 8 of the 10 can be heard now.',
      },
      initial: ObjectiveStatus.Pending,
      // §8 — read out, never ranked. Eight of ten cannot be reached without
      // standing inside the concern's corridor for the Holdfast's three
      // minutes, which is entered against the column and not against the
      // plateau.
      predicate: { kind: 'attend', count: 8 },
      reading: {
        met: "Eight of ten. The Holdfast was heard from inside the concern's corridor, which is entered against the column and not against the plateau.",
        unmet: 'Fewer than eight. Gaps are entered as gaps.',
      },
    },
  ],

  /** §8 — a tide that nothing left can change, read a minute later and not at 19:00 (#2626). */
  overCall: {
    graceTicks: T(1),
    speaker: 'The stalls',
    line: 'Nothing that is left can change the count. It is read in one minute, as it stands.',
    text: 'Nothing that is left can change the count.',
    gloss: 'No order can change the count now: it is read when this clock ends.',
  },

  /**
   * §9's beat table, in its order. Nineteen minutes, closing as a resolve and
   * **not** a conclusion: the tide turns and the count is read, but this
   * mission can be lost, and a mission that can be lost is resolved rather
   * than concluded (§8).
   *
   * The corridor's transits are authored, not patrol AI, for the standing
   * reason (mission-sorrowgate.md §9): a mission's beats happen at the time
   * the document says they happen. The closure is why; these are when.
   */
  beats: [
    // 00:00 — Korrin assigns, from Sufficiency, to a column she cannot join.
    // §12's first paragraph; the rest of it is the public briefing.
    {
      atTick: 0,
      kind: 'say',
      speaker: 'Undermarshal Setha Korrin',
      text: "A cohort of the Fourth is on the Kell shoulder at three hundred and forty metres. It went up the slope in the tide's dark and it is lying quiet, and it is above the line, and it has been above the line since before this was said.",
      note: 'Hailed and read — the say channel since #381. She is born at 2,780 m and cannot survive above 400 m without a suit; the water this mission is fought in would kill her in it, and nobody says so',
    },
    // 00:00 — sixteen `silent` beats. The bleed is already running: every hull
    // is above the line at tick zero and `pressure.ts` is charging it whatever
    // anybody orders (§4).
    goesQuiet(
      'chorister-one',
      'The column, lying quiet. The first decision this mission asks for is whether to stop'
    ),
    goesQuiet('chorister-two', ''),
    goesQuiet('chorister-three', ''),
    goesQuiet('chorister-four', ''),
    goesQuiet('chorister-five', ''),
    goesQuiet('chorister-six', ''),
    goesQuiet('chorister-seven', ''),
    goesQuiet('chorister-eight', ''),
    goesQuiet('submersible-west', ''),
    goesQuiet('submersible-east', ''),
    goesQuiet('cruiser-hull', ''),
    goesQuiet(
      'holding-cruiser-a',
      "The Holding's column at the wall's gate, a smudge all tide, and moved by nothing but the third asking"
    ),
    goesQuiet('holding-cruiser-b', ''),
    goesQuiet('holding-corvette-a', ''),
    goesQuiet('holding-corvette-b', ''),
    goesQuiet('holding-corvette-c', ''),

    // 00:20 — the bleed has finished. Every bar in the panel now has a segment
    // that will not heal, and no order has been given. The mission's
    // introduction, and it takes no beat to deliver — this one only says so.
    stalls(
      T(0, 20),
      'Fifteen in a hundred. It has stopped, and it does not come back.',
      '§4: 0.75% of maximum hull per second, derived as (1 − 0.85) / 20, clamped at 85% and unhealable. The Chorister is at 170, the submersible at 442, the Cruiser hull at 1,020, the column at 3,264'
    ),

    // 00:40 — the corridor's hours, aloud. The rows name them from here on, and
    // an escort's next leg is nothing an ear resolves (§8, #2626).
    stalls(
      T(0, 40),
      'The corridor posts its walk with its closure. The escort is over the strip from the fifth minute to the ninth, goes east at the thirteenth, and is home at the sixteenth. The Shelf turns its rows until the sixteenth.',
      '§8, §9: the escort’s three legs and the hour Marr’s rows stop. A closure is posted, and so is who walks it'
    ),

    // 01:00 — Tessen, from the shoulder, and Marr's six outer rows begin
    // (`fromTick`). She reports her own hull's physiology as a fact about
    // light and claims nothing (§12).
    {
      atTick: T(1),
      kind: 'say',
      speaker: 'Mara Tessen, 4th Trench Cohort',
      text: 'Three hundred and forty. Nobody in the cohort has been this shallow. The hull bled for twenty seconds and has stopped at fifteen, and the water is lit from the wrong side.',
      note: 'Born at 2,900 m, the column’s voice on the shoulder, and she does not command',
    },

    // 03:00 — the line, stated as an acoustic fact rather than as a hazard.
    stalls(
      T(3),
      'The line is at four hundred. What is above it is not attended and is not asked; it is listened to. The rows are at twelve and north of the corridor, and none of them is heard from the slope.',
      '§4, §7: swept over the whole slope the nearest row reads 1.03 to a submersible and 0.91 to a Chorister — §4 prints them rounded to 1.02 and 0.90 — against 1.50 for Bearing. The column cannot go down and listen'
    ),

    // 05:00 — the escort walks its corridor west and stands over the strip's
    // middle. Both of §7's five-row stations are under its keel, so the
    // western leg is four minutes in which the transcript costs what it is
    // worth (§9).
    ...escortTo(
      T(5),
      1200,
      "Twenty-seven seconds of transit. A silent hull between x 1,000 and x 1,400 is Track under the escort's keel, Classification from x 800 and Bearing at x 650"
    ),

    // 06:00 — Kell's bell opens (`fromTick`), for twenty seconds, and is
    // entered as not entered.
    stalls(
      T(6),
      "Kell's bell, off-tide. Two hundred of that plateau did not get out in 197 PC and the bell is theirs too. It is not entered; a bell does not need entering.",
      '§6: the loudest thing on the map and worth exactly nothing to the count, because it carries no reading'
    ),

    // 06:30 — the watch at Kell's edge, for the plateaus. The one register in
    // the Rift that cannot use the imperative even to say *leave* (§12).
    {
      atTick: T(6, 30),
      kind: 'say',
      speaker: "The watch at Kell's edge",
      voice: 'plateaus',
      text: "We can hear you. We'd rather you knew that we can, so that nobody has to pretend afterwards. Nothing out here means you harm, and we'd like to keep saying that.",
      note: 'A warning offered as an offer, in the collective first person, closing on what it would *like*',
    },

    // 09:00 — the escort returns east and the strip's quiet band is open again.
    ...escortTo(T(9), 2400, "Back to the frame's east. The strip is the column's again"),

    // 10:00 — the Holdfast's four rows begin (`fromTick`), until 13:00. Three
    // minutes, and the only span in which a column that wants eight of ten
    // has to be inside the corridor (§9).
    stalls(
      T(10),
      'The Holdfast is turning it. It is heard from inside the corridor and from nowhere south of it.',
      "§7: the gate's four read 0.72 from the slope's north edge, and from the strip they are Contact at best — a submersible standing on y 1,850 reads 0.95 to 1.09, under the 1.50 that would enter one. Bearing on the Holdfast starts at about y 1,475, which is inside the corridor"
    ),

    // 11:00 — Teel's bell opens. Two, and the stalls spend one word on it.
    stalls(T(11), "Teel's bell, off-tide. Two.", '§6: also not entered'),

    // 13:00 — the escort walks east, and the Holdfast's rows stop
    // (`untilTick`).
    //
    // **x 2,750 and not §9's x 2,800**, and the file header argues it: at
    // 2,800 the seat at (3350, 2200) is 892 m from the Cruiser through the
    // water column, inside a 900 m gun, and §3's "while the column holds
    // still the corridor does not have it at all" would be false at 13:00 for
    // a column that had done nothing. Both of §9's acoustic readings survive
    // the fifty metres: a silent hull still sitting in the seat is Contact
    // (1.10) and a loud one is Track (4.05).
    ...escortTo(
      T(13),
      2750,
      'Nine hundred and twenty-four metres from the nearest Chorister’s seat — Contact to a silent hull still sitting in it, Track to a loud one, and outside the gun by twenty-four'
    ),

    // 14:00 — the closure walks. Two Corvettes at 85 m/s, arriving 14:26, at
    // Track from the strip long before they are near it (§8).
    ...closureTo(T(14), 2500, 'East along the spur. This is the failure the mission telegraphs'),

    // 16:00 — the escort returns, and Marr's rows stop (`untilTick`). The
    // transcript is closed whatever it holds.
    ...escortTo(T(16), 2400, "The corridor's own station again, for the last three minutes"),

    // 16:30 — the closure continues east, past the seat the column started in.
    ...closureTo(
      T(16, 30),
      4500,
      'Past the seat the column started in, 650 m north of it. The tide is being closed'
    ),

    // 17:30 — the pack, up the slope's west end, ninety seconds before the
    // turn and onto exactly the ground a column coming off the western strip
    // comes down onto. Thin Water's own points, and the telegraph campaign.md
    // §10 measures the close against.
    //
    // `driveTo` carries the depth, because a driven creature otherwise holds
    // its species' working depth — a Draymaw's is 900 m — and §11 authors the
    // pack at 880 (`types.ts`, `driveTo.depthM`; docs/mission-intake.md §6).
    {
      atTick: T(17, 30),
      kind: 'creature',
      tag: 'pack-a',
      species: FaunaSpecies.Draymaw,
      spawnAt: { x: 1000, y: 2750, depthM: PACK_DEPTH_M },
      driveTo: { x: 1000, y: 2550, depthM: PACK_DEPTH_M },
      untilTick: T(18, 30),
      loud: true,
      note: 'A Draymaw hears a Directorate hull at ×0.4 and commits to a cruising Chorister inside 199 m and a *descending* one inside 396, and to a silent one only after twenty seconds inside 107 — so the order that gets a hull under the line fastest is the order that calls the animals (§8)',
    },
    {
      atTick: T(17, 30),
      kind: 'creature',
      tag: 'pack-b',
      species: FaunaSpecies.Draymaw,
      spawnAt: { x: 850, y: 2800, depthM: PACK_DEPTH_M },
      driveTo: { x: 900, y: 2600, depthM: PACK_DEPTH_M },
      untilTick: T(18, 30),
      loud: true,
      note: '',
    },

    // 18:00 — the slope is called. Both rows have been on the panel since 00:00
    // and have said to come down since 16:00 (#2626).
    stalls(
      T(18),
      'The slope is called. The line is at four hundred and the column is asked to be under it.',
      '§8, §9: sixty seconds, against a column that walks at 32 and 650 m of crossing — twenty seconds cruising, thirty-seven silent. Both rows have said so since 16:00 (#2626)'
    ),

    // 19:00 — the tide turns. Korrin reads the count, and then says one
    // sentence she should not say aloud, for the fourth consecutive mission.
    {
      atTick: T(19),
      kind: 'say',
      speaker: 'Undermarshal Setha Korrin',
      text: 'The shallows take fifteen and stop. That is written. It was written by people who had never lost the fifteen.',
      atClose: true,
      note: 'Made to nobody, by the person the rule now belongs to. Nobody responds to it',
    },
    {
      atTick: T(19),
      kind: 'resolve',
      // Not a conclusion (§8): the tide turns and the count is read, but this
      // mission can be lost, and a mission that can be lost is resolved. The
      // telegraph campaign.md §10 asks for is the pack at 17:30, ninety
      // seconds out against a sixty-second rule.
      note: 'The tide turns. Korrin reads the count as it stands',
    },
  ],

  /**
   * §9's conditional beats — Rell's three askings, fired by the tally or the
   * closure rather than by the clock, in two choice groups.
   *
   * The `tolerance` form is the loose one: the column's own exposure tally
   * rather than a trigger volume, so every ear that can hold the column at
   * Bearing belongs to the concern and a column that stays out of them is
   * never asked. The two `extract` forms are the ones literally inside the
   * closure (§9, §13).
   */
  conditionalBeats: [
    firstAsking(
      { kind: 'extract', role: 'cohort', region: 'grid-spur', count: 1 },
      'A cohort hull standing in the posted closure. Down there it walks at forty again, which is the mission’s most uncomfortable single fact and belongs to the concern (§4)'
    ),
    firstAsking(
      { kind: 'extract', role: 'ears', region: 'grid-spur', count: 1 },
      'Or an ear. Rell does not distinguish, and could not: he has a bearing and no idea what it is'
    ),
    firstAsking(
      { kind: 'tolerance', ticks: FIRST_ASKING_TICKS, tier: ResolutionTier.Bearing },
      'Or twenty cumulative seconds at Bearing — under the second asking’s thirty at Classification by ten, so the first is due strictly before the second on every route into the corridor (§9, §13)'
    ),
    {
      kind: 'say',
      speaker: RELL,
      voice: 'plateaus',
      text: 'This is not a threat and it is not a negotiation; it is the second time of asking, and there is a third.',
      note: 'Thirty cumulative seconds at Classification. No group: the second asking retires nothing and is retired by nothing',
      when: { kind: 'tolerance', ticks: SECOND_ASKING_TICKS, tier: ResolutionTier.Classification },
    },
    {
      kind: 'say',
      speaker: RELL,
      voice: 'plateaus',
      text: 'The corridor is closed and the order is enforced. Whatever is in it is a matter for the registry now, and the registry is patient.',
      note: "Ninety cumulative seconds at Classification, and the only thing that moves the Holding's column. Rell's third and last, all three procedure",
      when: { kind: 'tolerance', ticks: THIRD_ASKING_TICKS, tier: ResolutionTier.Classification },
      choiceGroup: 'third',
    },
    {
      kind: 'move',
      tag: 'corridor-cruiser',
      x: 1200,
      y: 1450,
      note: "The escort onto the strip's middle, where the transcript is read. It still never goes below y 1,750",
      when: { kind: 'tolerance', ticks: THIRD_ASKING_TICKS, tier: ResolutionTier.Classification },
      choiceGroup: 'third',
    },
    ...HOLDING.map(holdingUnsilenced),
    ...HOLDING.map(holdingMoves),
  ],

  /**
   * §8's Results, verbatim — Korrin's three readings, with `the-record`'s pair
   * and `the-whole`'s printing beneath whichever row the run earned, and the
   * ten rows' own entered/gap lines under those, in authored order.
   *
   * "You were sufficient" is the middle reading and the highest praise the
   * register has, spent on a partial for the third time in four missions.
   */
  epilogue: {
    [MissionOutcome.Complete]:
      'The Shelf was listened to and the column is under the line. Both are entered. Fifteen in a hundred was paid on every hull that went up and it does not come back; that is entered too, against the shoulder, which does not keep accounts.',
    [MissionOutcome.Partial]:
      'You were sufficient. The Shelf was entered, or the column came down, and the other is short. A hull left on the shoulder is not a failure of the column; it is the water, and the water was written down before anybody went into it.',
    [MissionOutcome.Lost]:
      "The Shelf was not entered and the column did not come down. The bells rang for a plateau's decision and the Undermarshalcy has it from nobody, which was the arrangement before and is the arrangement again.",
  },
};
