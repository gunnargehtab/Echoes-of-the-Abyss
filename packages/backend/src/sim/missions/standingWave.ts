/**
 * The Second Chord 2 — Standing Wave. docs/mission-standing-wave.md, transcribed.
 *
 * A data literal in `aptitude.ts`'s idiom: the document owns the forces, the
 * water, the beats, the numbers and the text. It shipped further ahead of its
 * literal than any document before it — §13 was a design agenda rather than a
 * build list — and this file is what that agenda came to. Four things make the
 * mission the shape it is, and all four are data:
 *
 * - **The corridor is the mission, and two numbers already in the code make
 *   its geometry.** `CONSTRUCTION.BUILD_RADIUS_M` and `STANDING_WAVE.PAIR_RANGE_M`
 *   are the same 1,500 m by decision (#372), so against a Bastion at (2500,
 *   400) and a defile a kilometre wide the buildable band is the northern
 *   thirteen hundred metres of the Fifth, a wall-to-wall line is 900–1,000 m,
 *   and reaching south of the narrows costs a third structure (§11). What is
 *   scripted since #2657 is which fifth of that band the order is for: a strip
 *   along either wall, and the Narrows after (`works.sites`).
 * - **The economy is a clock the player reads, not a system they operate.**
 *   1,530 nodules and a tithe of one a second against a node at 750: two nodes
 *   are paid for at 00:00 and a third costs twelve and a half minutes (§4).
 *   `startingNodules` carries the first figure, `titheSystem` the second, and
 *   `startingCrystal` is the row §13 said the mission could not be built
 *   without.
 * - **The withdrawal is terminal, and it is standing.** §8 substitutes
 *   `extract` for `survive` on purpose — six hulls alive inside their own
 *   kill-line is the mission being ignored — and the six are seated in the
 *   Gallery, so the row is authored `standing` and read at the close rather
 *   than latched before anybody has left (types.ts, `MissionObjective.standing`).
 * - **Adze decides by a condition and not by the clock.** The column's walk is
 *   one `transit` beat per hull, and the turn is a conditional transit south
 *   that replaces it the moment a corridor stands (§6, §9). A schedule cannot
 *   be cancelled by a condition; a route can be replaced by one.
 *
 * Three findings the transcription made, all recorded in §13 rather than
 * worked around here: the engine has no builder hull, so a site needs the
 * works beside it (`works.hullRadiusM`) or the withdrawal costs nothing; a
 * player-built structure sits at 600 m and this map is all below the
 * thermocline, so the works sit on the floor (`works.onFloor`); and the
 * roster's Cantor is a structure and does not move, so the column's dome is a
 * fifth Abyssal Submersible with the best armed ears in the game.
 */

import {
  CHORD_STANDING_WAVE_HEADER,
  Faction,
  MissionOutcome,
  ObjectiveStatus,
  SIM,
  StructureKind,
  UnitKind,
} from '@echoes/shared';

import type {
  MissionBeat,
  MissionConditionalBeat,
  MissionDefinition,
  MissionLeg,
  MissionPredicate,
  MissionUnit,
} from './types.ts';

/** §9's beat table is mm:ss; the simulation counts ticks. */
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

const PLAYER = 0;
/** Reserved and empty, as every campaign mission reserves it. */
const COURT = 1;
/**
 * The column's slot — a party seated by the mission rather than by the map
 * (§2). A Directorate transit on a route order filed before the works order
 * existed, and it is not a delegation: it has hulls, a route and a position
 * it is right about.
 */
const COLUMN = 2;

/** §11 — the Gallery's floor, where the works are seated; the defile's, where the column walks. */
const GALLERY_DEPTH_M = 1450;
const DEFILE_DEPTH_M = 1700;

/** §11 — the Bastion, every build radius's origin, and the tithe's seat. */
const BASTION_X = 2500;
const BASTION_Y = 400;

/**
 * §11 — the defile's axis, and the three points the column's walk is measured
 * to: the top of the Mouth at 06:00, the narrows at 16:30, and the Gallery at
 * 17:30. The column is seated at the bottom of the Mouth and walks from 00:40.
 */
const AXIS_X = 2500;
const MOUTH_Y = 3900;
const FIFTH_Y = 3500;
const NARROWS_Y = 2300;
const GALLERY_Y = 500;
/**
 * Where the block stands at the Gallery (#1239): inside the region §8 reads
 * its arrival in, and west of the works' Bastion, whose 220 m footprint sits
 * on the axis at the Gallery's mouth and holds any hull out of it. The works
 * are seated east of it, so the column comes in west: 450 m off the axis and
 * 200 m into the Gallery, every offset more than 350 m from the Bastion.
 */
const ARRIVAL_X = AXIS_X - 450;
const ARRIVAL_Y = GALLERY_Y - 200;

/**
 * §8 — a site needs the works beside it. The sounding radius of
 * docs/mission-aptitude.md §4, borrowed: the distance at which a Knight hull
 * is doing a thing to the water by hand.
 */
const WORKS_RADIUS_M = 400;

/**
 * "A corridor stands" — two nodes holding an interval (types.ts, `build`).
 * Named once, because three beats and an objective key on the same sentence
 * and the mission must not be able to disagree with itself about what it is.
 */
const CORRIDOR_STANDS: MissionPredicate = {
  kind: 'build',
  structure: StructureKind.SoundingSpire,
  count: 2,
  paired: true,
};

/** §9 — the close, and the last tick a site can be up by. */
const CLOSE = T(18);
/** So many placed that stand or will by the close: what the rows speak by (§12, #2657). */
const placed = (count: number, region?: string): MissionPredicate => ({
  kind: 'build',
  structure: StructureKind.SoundingSpire,
  count,
  rising: true,
  by: CLOSE,
  ...(region === undefined ? {} : { region }),
});

/**
 * The last tick a node can be sited and stand at the close: 150 s short of it. The rows say 15:20,
 * and from here that it is too late (§9).
 */
const LAST_SITE = CLOSE - T(2, 30);

/** The beat the corridor fires as it stands, by its `choiceGroup`: what a fallen line is known by. */
const PAIRED = 'pairing';

/** Always so, for a reading the hour alone brings. */
const AT_ANY_RATE: MissionPredicate = { kind: 'survive', role: 'works', count: 1 };

/** §12 — the withdrawal's words on a day that can have no line any more. */
const NO_LINE = {
  text: 'Be north of it all the same. All six, in the Gallery.',
  gloss:
    'No line can stand any more. Bring every hull that is out into the North Gallery: the Fifth is read at T+18:00.',
} as const;

/** One wall has its node: what the row asks of the other (§12). */
const otherWall = (has: string, region: string, name: string, markerId: string) => ({
  when: placed(1, region),
  text: 'One voice. A voice is not an interval.',
  gloss: `One Sounding Spire is placed on the ${has}: send a hull to the ring on the ${name}, and place the other there by T+15:20.`,
  markerId,
});

/**
 * One hull of the column — §5's table. Cruisers and Submersibles both at the
 * defile's floor, all armed: the column is competent, and a Knight that fires
 * on it will be fired on. Seven, in a block, in the order §5 lists them.
 *
 * The dome is the seventh, and it is a Submersible: the roster's Cantor is a
 * structure (units.md) and a structure does not move, so the "1,200 m Tier-3
 * listening dome travelling up a canyon" of §5 is transcribed as the hull
 * with the best armed ears in the game — HYD 85, within five of a Cruiser
 * under the dome. §13 carries the substitution.
 */
const COLUMN_HULLS: readonly {
  tag: string;
  kind: UnitKind;
  dx: number;
  dy: number;
  note: string;
}[] = [
  {
    tag: 'the-cohort-prime',
    kind: UnitKind.Cruiser,
    dx: -60,
    dy: -40,
    note: "Cohort-Prime Adze's hull. Fifty-five idle, sixty-five in transit, and the voice on the cohort's open channel",
  },
  {
    tag: 'the-second',
    kind: UnitKind.Cruiser,
    dx: 60,
    dy: -40,
    note: 'The second Cruiser. The column is numbers before it is anything else',
  },
  {
    tag: 'the-dome',
    kind: UnitKind.AbyssalSubmersible,
    dx: 0,
    dy: -100,
    note: "The column's ears, leading. HYD 85 — the Cantor's stand-in, since a dome does not travel (§13)",
  },
  {
    tag: 'sub-one',
    kind: UnitKind.AbyssalSubmersible,
    dx: -100,
    dy: 20,
    note: 'Four Abyssal Submersibles, crewed by the year and rated for water this map never reaches',
  },
  { tag: 'sub-two', kind: UnitKind.AbyssalSubmersible, dx: -30, dy: 40, note: '' },
  { tag: 'sub-three', kind: UnitKind.AbyssalSubmersible, dx: 30, dy: 40, note: '' },
  { tag: 'sub-four', kind: UnitKind.AbyssalSubmersible, dx: 100, dy: 20, note: '' },
];

/**
 * §6 — the column's walk, as legs and windows.
 *
 * Slow on purpose: a cohort in transit moves at the speed of its slowest
 * doctrine and does not spread out. Four hundred metres of trench water in
 * five minutes twenty (the last time the column is easy to hear), twelve
 * hundred metres of the defile in ten and a half (getting quieter as it gets
 * closer — 1.60 water to 0.70), and then the last leg in step: from the
 * narrows, 1,800 m out, into the Gallery beside the Bastion in one minute,
 * which is §8's sixty seconds and the only warning the mission gives. Each
 * hull keeps its own offset, so the block arrives as a block.
 */
function walkNorth(dx: number, dy: number): MissionLeg[] {
  return [
    { x: AXIS_X + dx, y: FIFTH_Y + dy, ticks: T(5, 20) },
    { x: AXIS_X + dx, y: NARROWS_Y + dy, ticks: T(10, 30) },
    // Climbing to the Gallery's floor as it goes, and coming in beside the
    // Bastion rather than onto it (#1239). Walked at the defile's 1,700 m
    // onto the axis, the block parked against the footprint at the Gallery's
    // rim, short of the region its arrival is read in. Fifteen metres a
    // second takes the 250 m in under twenty, and the 2,050 m leg runs at 34
    // m/s against the Cruisers' 45, inside the minute.
    { x: ARRIVAL_X + dx, y: ARRIVAL_Y + dy, ticks: T(1), depthM: GALLERY_DEPTH_M },
  ];
}

/**
 * §9's 09:00 — the turn. "We turn at the Mouth and file the ground as
 * closed." One leg back to where the column came in, three minutes for it
 * from wherever the corridor caught the column, and the walk north is
 * replaced by this the tick it fires (types.ts, `transit`).
 */
function turnForTheSeam(dx: number, dy: number): MissionLeg[] {
  return [{ x: AXIS_X + dx, y: MOUTH_Y + dy, ticks: T(3) }];
}

/**
 * One hull of the works — §3's two rows, with the roster's own stats and no
 * refit: PR-2 covers every metre of this map. Armed, all six, because §8's
 * only failure is a fight the Order did not arrange and the column is armed
 * too; the doctrine is priced in the objective rather than fenced in the
 * locks.
 */
const hull = (tag: string, kind: UnitKind, x: number, y: number, note: string): MissionUnit => ({
  tag,
  kind,
  x,
  y,
  depthM: GALLERY_DEPTH_M,
  role: 'works',
  armed: true,
  note,
});

/** The column, seated at the bottom of the Mouth at 00:00 and walking from 00:40. */
const columnAt = (
  dx: number,
  dy: number,
  kind: UnitKind,
  tag: string,
  note: string
): MissionUnit => ({
  tag,
  kind,
  x: AXIS_X + dx,
  y: MOUTH_Y + dy,
  depthM: DEFILE_DEPTH_M,
  armed: true,
  note,
});

const walk: MissionBeat[] = COLUMN_HULLS.map((h) => ({
  atTick: T(0, 40),
  kind: 'transit',
  tag: h.tag,
  legs: walkNorth(h.dx, h.dy),
  note:
    h.tag === 'the-dome'
      ? '§9, 00:40 — the column crosses the South Mouth: trench water, PF 1.60, and the last time it is easy to hear'
      : '',
}));

const turn: MissionConditionalBeat[] = COLUMN_HULLS.map((h) => ({
  kind: 'transit',
  tag: h.tag,
  legs: turnForTheSeam(h.dx, h.dy),
  note:
    h.tag === 'the-dome'
      ? '§9, 09:00 — the column turns for the Seam. Decided by the corridor, not the clock'
      : '',
  when: CORRIDOR_STANDS,
}));

export const CHORD_STANDING_WAVE: MissionDefinition = {
  ...CHORD_STANDING_WAVE_HEADER,
  doc: 'docs/mission-standing-wave.md',
  playerSlot: PLAYER,
  playerFaction: Faction.Hadron,
  courtSlot: COURT,
  /** §10 — the Drift is not populated: a megaphone in a canyon would teach fauna by accident. */
  fauna: false,
  /**
   * §4 — seventy, **emitted**: the construction site, sustained for 150 s, the
   * loudest thing the player owns and not throttleable. The second figure §4
   * states — 140, carried, inside the thing the player built — is not an
   * emission and the budget does not report it; §7 is the table.
   */
  sigBudget: 70,
  /**
   * No silence order and no array to lend: §3 leaves Silent Running present
   * and wrong for a new reason — it throttles hulls, and the two loudest
   * things in this mission are a site and a structure, neither of which has a
   * throttle to pull.
   */
  silenceCeilingSig: 100,
  debtCapS: 0,
  /** No held freight: the works move on their own orders. */
  escortRadiusM: 0,
  /** §4 — two nodes and thirty over. The third is the stipend's. */
  startingNodules: 1530,
  /** §3, §13 — three Spires' worth of crystal, since no field on this map cuts any. */
  startingCrystal: 360,
  /**
   * The findings of §13 that are rules rather than rows — see `MissionWorks`.
   * A site needs a hull within 400 m of it, the works sit on the floor where
   * they are placed, and the order is for the two walls and then the Narrows:
   * with the first rule alone, a pair went up at the Gallery's mouth with
   * nobody moved and the Fifth read as closed at 02:30 (§8, #2657).
   */
  works: {
    hullRadiusM: WORKS_RADIUS_M,
    onFloor: true,
    sites: {
      places: [
        { region: 'the-west-wall' },
        { region: 'the-east-wall' },
        { region: 'the-narrows', inTurn: true },
      ],
      reason:
        'Place it in a ring: one Spire on each wall of the Fifth, and a 3rd in the Narrows once both are placed.',
    },
  },

  /**
   * Three of §11's four regions, restated as the mission's own, each the same
   * rectangle the map draws. The South Mouth is not restated: it is drawn as a
   * fan since #1159, a mission region is a rectangle, and nothing here reads
   * it — no predicate, beat or marker names it.
   */
  regions: [
    {
      id: 'shoulders',
      x: 0,
      y: 0,
      widthM: 5000,
      heightM: 4000,
      note: 'The southern shoulders — crystal country, and off the defile nobody has a reason to be on it',
    },
    {
      id: 'the-fifth',
      x: 2000,
      y: 500,
      widthM: 1000,
      heightM: 3000,
      note: 'The Fifth — the defile, a kilometre wall to wall. Where the line is laid, and the ground the works come back through',
    },
    {
      id: 'north-gallery',
      x: 1750,
      y: 0,
      widthM: 1500,
      heightM: 500,
      note: "The North Gallery — the spawn, the Bastion, and the region §8 extracts to. Above the corridor, in the sentence's sense",
    },
    {
      id: 'the-west-wall',
      x: 1850,
      y: 950,
      widthM: 300,
      heightM: 740,
      note: 'Where the order puts its first node or its second: 450 m south of the Gallery at the nearest, and never more than 1,496 m from a point on the other wall (§11)',
    },
    {
      id: 'the-east-wall',
      x: 2850,
      y: 950,
      widthM: 300,
      heightM: 740,
      note: 'The same of the other wall',
    },
    {
      id: 'the-narrows',
      x: 2000,
      y: 1900,
      widthM: 1000,
      heightM: 400,
      note: 'The third place: past the reach of the Bastion down the axis, and within a wall node’s wherever the two stand',
    },
  ],

  markers: [
    {
      id: 'west-wall',
      label: 'The West Wall of the Fifth. One node, and a hull beside it to raise it.',
      name: 'The West Wall',
      x: 2000,
      y: 1200,
      radiusM: 150,
    },
    {
      id: 'east-wall',
      label: 'The East Wall. The other node, and the interval between them.',
      name: 'The East Wall',
      x: 3000,
      y: 1200,
      radiusM: 150,
    },
    {
      id: 'narrows',
      label: 'The Narrows. A third voice, nine hundred metres further south.',
      name: 'The Narrows',
      x: AXIS_X,
      y: 2100,
      radiusM: 200,
    },
    {
      id: 'north-gallery',
      label: 'The North Gallery. North of the line, when it is laid.',
      name: 'The North Gallery',
      x: AXIS_X,
      y: 250,
      radiusM: 250,
    },
  ],

  parties: [
    {
      slot: PLAYER,
      faction: Faction.Hadron,
      note: 'The works — six hulls under Voice Ren Kalliso, a Bastion, and whatever the player builds (§5)',
      // Seated east of the Bastion rather than on its coordinates: a
      // Bastion's footprint is 220 m and `separationSystem` shoves a hull
      // clear of it on the first tick, which would put four of the six in
      // the defile before the works order had been read. Beside it, in the
      // Gallery, at 1,450 m — which is what §11 says.
      //
      // And 140 m apart in two rows of three, so that any one of them can go
      // anywhere by itself. Nearer, the Cruiser lay against the Bastion and a
      // Corvette behind them both, and neither left its seat all day when it
      // was the only one sent (#2657).
      units: [
        hull(
          'the-voice',
          UnitKind.Cruiser,
          BASTION_X + 360,
          BASTION_Y,
          "Kalliso's hull and the party's ears — 55 idle / 65 live in the cone, HYD 65, unchanged from mission 1"
        ),
        hull(
          'corvette-one',
          UnitKind.Corvette,
          BASTION_X + 360,
          BASTION_Y - 200,
          'The working hulls — 28 in the cone, 9.8 on the flank, 2.8 in the wake. The same five, and the mission never says so'
        ),
        hull('corvette-two', UnitKind.Corvette, BASTION_X + 500, BASTION_Y, ''),
        hull('corvette-three', UnitKind.Corvette, BASTION_X + 500, BASTION_Y - 200, ''),
        hull('corvette-four', UnitKind.Corvette, BASTION_X + 640, BASTION_Y, ''),
        hull('corvette-five', UnitKind.Corvette, BASTION_X + 640, BASTION_Y - 200, ''),
      ],
      structures: [
        /**
         * §3 — the works order made physical, and the thing the tithe is paid
         * against. Placed in the Gallery at 00:00, never attacked, and not a
         * defence objective: the column has no reason to come here except by
         * arriving, and arriving is the failure. Every build radius on this
         * map is measured from it.
         */
        {
          tag: 'the-bastion',
          kind: StructureKind.Bastion,
          x: BASTION_X,
          y: BASTION_Y,
          depthM: GALLERY_DEPTH_M,
          note: 'The head of the Fifth. SIG 35 sustained, HYD 60, and one nodule a second for as long as it stands',
        },
      ],
    },
    {
      slot: COLUMN,
      faction: Faction.Directorate,
      // "The column is not an attack and the mission never lets it become
      // one" (§5): no gun volunteers for it (#1239).
      spared: true,
      note: 'The column — a transit under Cohort-Prime Adze, on a route order filed before the works order existed (§5). Not an attack, and the mission never lets it become one',
      units: COLUMN_HULLS.map((h) => columnAt(h.dx, h.dy, h.kind, h.tag, h.note)),
    },
  ],

  /**
   * §3 — what the party does not carry. **Construction is not locked**, and
   * that is the entry that matters: this is the first Knight mission with
   * anything built in it, and `AbilityLock` is a list, so the whole change is
   * a row not written. Weapons are not locked either — §8's only failure is a
   * fight, and a fence would make the doctrine a rule instead of a choice.
   */
  locks: [
    {
      ability: 'activeSonar',
      reason: 'the one emission the Order owns that has no bow — discourteous, and withheld',
    },
    // §3 — "the build pages open on exactly one entry". Seven stood there, lit, until #2657.
    {
      ability: 'base',
      reason: 'the works order is for Sounding Spires alone',
    },
  ],

  /**
   * §12's "Objective readings, in play" — the register that states intervals
   * and conditions and never tasks — and §8's two terminal rows and two
   * hanging readings.
   *
   * The interval is the keystone: unmet, the close reads "The Fifth is open"
   * whatever the six did. The withdrawal is standing, so the court's rule
   * closes the mission the moment both are true — "if the works came home
   * first, she read it then" (§9) — and never before the line is laid.
   */
  objectives: [
    {
      id: 'the-interval',
      text: 'The Fifth is open. No voice stands.',
      gloss:
        'Send a hull to each ring, the West Wall and the East Wall, and place a Sounding Spire in both by T+15:20: a site needs a hull within 400 m.',
      initial: ObjectiveStatus.Pending,
      markerId: 'west-wall',
      viaMarkerId: 'east-wall',
      terminal: true,
      keystone: true,
      // §8: whether a corridor stands at the close, and not whether one ever did. Latched, a line
      // that the column had shot down in the last minute was read as closed.
      counted: true,
      predicate: CORRIDOR_STANDS,
      // In the order they win: a held interval going flat is going flat.
      states: [
        {
          when: {
            kind: 'build',
            structure: StructureKind.SoundingSpire,
            count: 1,
            paired: true,
            detuned: true,
          },
          text: 'The interval is sour.',
          gloss:
            'One of the paired Sounding Spires is badly damaged, and the line is failing: bring every hull that is out of the North Gallery into it before it falls.',
          markerId: 'north-gallery',
        },
        {
          when: CORRIDOR_STANDS,
          text: 'The interval is held. The Fifth carries at two.',
          gloss:
            'The line is up, and takes 8 hull a second within 125 m: bring every hull still out into the North Gallery now, without stopping.',
          markerId: 'north-gallery',
        },
        // It stood and does not. §4 pairs a node once, so what the rows below ask would hold nothing.
        {
          when: AT_ANY_RATE,
          onceFired: { group: PAIRED },
          lost: true,
          text: 'The interval was held. It is not held now.',
          gloss:
            'A Spire of the pair is gone, and the line with it: a Spire pairs only once, so a new one beside the other would hold nothing.',
          markerId: null,
        },
        // Before the line and not after: a hull left beside its Spire is in it as it comes up, and
        // a Corvette lasts 52 s there (§8). On either side of it: half of them lie to its north, and
        // *any hull south of it* left those in it.
        {
          when: placed(2),
          text: 'Two voices, and no interval yet.',
          gloss:
            'Both Spires are rising, and the line between them will take 8 hull a second within 125 m: bring every hull that is out of the North Gallery into it now.',
          markerId: 'north-gallery',
        },
        otherWall('West Wall', 'the-west-wall', 'East Wall', 'east-wall'),
        otherWall('East Wall', 'the-east-wall', 'West Wall', 'west-wall'),
      ],
      // From 15:30, by the beat below. Not its `states`' to say: the row is lost, and not late.
      failed: {
        text: 'The Fifth is open, and no voice raised now is in time.',
        gloss:
          'A Sounding Spire takes 150 s to rise, so one placed now would stand after the close at T+18:00.',
      },
    },
    {
      id: 'the-withdrawal',
      text: 'Be north of it. All six, in the Gallery, when the interval is held.',
      gloss:
        'Have all 6 hulls in the North Gallery with the line up, for 30 s: then the Fifth is read, and the mission is over.',
      initial: ObjectiveStatus.Pending,
      markerId: 'north-gallery',
      terminal: true,
      // Read at the close and not latched: the six are seated in the Gallery,
      // and a latched row would be met before anybody had left (§8).
      standing: true,
      predicate: { kind: 'extract', role: 'works', region: 'north-gallery', count: 6 },
      // *With the line up* is no order once none can be: it has fallen, or there is no time left.
      states: [
        { when: AT_ANY_RATE, onceFired: { group: PAIRED }, unless: CORRIDOR_STANDS, ...NO_LINE },
        { when: AT_ANY_RATE, fromTick: LAST_SITE, unless: placed(2), ...NO_LINE },
      ],
      requiresAlive: {
        minimums: [{ role: 'works', count: 6 }],
        text: 'Be north of it, those of you who are left.',
        gloss:
          'A hull is lost: bring the others to the North Gallery. With the line up, or no time left for one, the day is read a minute later.',
      },
    },
    {
      id: 'untouched',
      text: 'Six went. The instrument does not know whose hulls those are.',
      gloss: 'Keep all 6 hulls afloat: the line harms your own as well.',
      initial: ObjectiveStatus.Pending,
      predicate: { kind: 'survive', role: 'works', count: 6 },
      reading: {
        met: 'Six went, and there are six still. That is the standard. I am aware it will not be met again.',
        unmet:
          'The instrument does not know whose hulls those were. That is the property we asked it for.',
      },
    },
    {
      id: 'the-third-voice',
      text: 'A third voice is twelve and a half minutes of stipend.',
      gloss:
        'Once two are placed, a 3rd Sounding Spire needs 750 nodules, at T+12:00, and one hull out of the North Gallery until you have placed it.',
      initial: ObjectiveStatus.Pending,
      predicate: { kind: 'build', structure: StructureKind.SoundingSpire, count: 3 },
      // What to do next, and so nothing once it stands. All six at home end the mission, which the
      // row above asks for: until #2657 nobody who obeyed it could have this one. Once it is placed
      // the day waits for it (`finishes`).
      statesWhileOpen: true,
      states: [
        {
          when: AT_ANY_RATE,
          onceFired: { group: PAIRED },
          unless: CORRIDOR_STANDS,
          text: 'Two was the order, and two do not stand.',
          gloss:
            'A Spire of the pair is gone, and the nodules the day still brings do not raise 3 by the close at T+18:00.',
        },
        {
          when: placed(3),
          text: 'A third voice, rising. It has not spoken yet.',
          gloss:
            'The 3rd Spire is rising, and takes 150 s. Every hull can be in the North Gallery meanwhile: the Fifth is read only once it stands.',
        },
        {
          when: AT_ANY_RATE,
          fromTick: LAST_SITE,
          text: 'There are not twelve and a half minutes left.',
          gloss:
            'It is too late for a 3rd Sounding Spire: one placed now would stand after the close at T+18:00.',
        },
        {
          when: placed(2),
          text: 'A third voice is twelve and a half minutes of stipend.',
          gloss:
            'All 6 in the North Gallery end the day with 2 Spires. For a 3rd, in the Narrows, have one hull out until you have placed it: 750 nodules, at T+12:00.',
          markerId: 'narrows',
        },
      ],
      reading: {
        met: 'You waited for the stipend. Twelve minutes of the Order’s income, spent on being nine hundred metres further south than you could otherwise have been. I would like the chapter to notice that this is what our economy is for.',
        unmet:
          'Two was the order. The third was an offer, and the Order does not hold a declined offer against anybody.',
      },
    },
  ],

  /**
   * §8 — and not while a third Spire is going up, whoever is home. A hull had to be kept out until it
   * stood and then brought in, past the line, before the close: placed after 14:30, with nobody lost,
   * it cost the result.
   */
  finishes: {
    begun: placed(3),
    done: { kind: 'build', structure: StructureKind.SoundingSpire, count: 3 },
  },

  /**
   * §8 — the count is read thirty seconds after both rows are met. A party already home when its
   * nodes come up ended the mission on the tick of the pairing, and the line, Sull's words and the
   * column's were under the result before anybody had read them (#2657).
   */
  metCall: {
    graceTicks: T(0, 30),
    text: 'The interval is held and the works are north of it.',
    gloss:
      'The line is up and all 6 hulls are north of it: the Fifth is read when this clock ends, unless one leaves the North Gallery.',
  },

  /** §8 — a hull lost settles the withdrawal, and the day ends with whoever is left at home. */
  overCall: {
    graceTicks: T(1),
    speaker: 'Choirmaster Ivane Sull, from the Ninth',
    line: 'That is everybody who is coming north. In one minute I read the Fifth, and the count with it.',
    text: 'The interval is held, and not everybody is north of it.',
    gloss:
      'Every hull that is left is in the North Gallery: the Fifth is read when this clock ends, unless one goes out again.',
    notWhile: { role: 'works', outside: 'north-gallery' },
    // A day that never had its line says so, and not that it is held.
    unlessMet: {
      id: 'the-interval',
      line: 'That is everybody who is coming north. In one minute I read the Fifth, and the count with it.',
      text: 'The Fifth is open, and nobody else is coming north.',
      gloss:
        'No line can stand now, and every hull left is in the North Gallery: the Fifth is read when this clock ends.',
    },
  },

  /**
   * §9's beat table — the world's clock, not the player's. The siting, the
   * building and the withdrawal are the player's acts; what is scheduled here
   * is the column, the Ninth, and the close.
   *
   * The close is a **reading**, marked as a conclusion for Thin Water's reason
   * and in Thin Water's arrangement: campaign.md §10's sixty seconds are the
   * column's own formation transit at 16:30 (§8), which is a leg of a transit
   * rather than a creature beat, and the generic telegraph test measures
   * creature beats. Nothing here fails on the timer: at 18:00 the corridor
   * stands or it does not, and the column has been audible since 00:40.
   */
  beats: [
    {
      atTick: 0,
      kind: 'say',
      speaker: 'Choirmaster Ivane Sull, from the Ninth',
      text: 'Two nodes, either wall, and the interval between them. Build it, and then be north of it. Both halves.',
      note: '§9, 00:00 — the works order, set from the Ninth. The briefing is public; this is the one line of it repeated in the water',
    },

    ...walk,

    {
      atTick: CLOSE,
      kind: 'resolve',
      conclusion: true,
      note: '§9, 18:00 — the close. Sull reads the Fifth; if the works came home first, she read it then',
    },
  ],

  /**
   * The standing rules, in no order at all — §12's lines fired by facts rather
   * than by the clock, and §9's one decision.
   *
   * Kalliso's is `build` used for what §13 asked it for and then some: "on the
   * first node completing" is a sentence about the player's own act. Sull's
   * and Adze's key on the corridor standing, and so does the turn — seven
   * transits south that replace the walk north the tick they fire. A corridor
   * that stands at 04:00 turns the column at 04:00; one that stands at 15:00
   * turns it at the narrows; one that never stands never does, and the walk
   * arrives at 17:30 as filed.
   */
  conditionalBeats: [
    {
      kind: 'objective',
      id: 'the-interval',
      status: ObjectiveStatus.Failed,
      note: '§9, 15:30 — no node sited from here stands at the close. Two on their way up are in time, and the row waits for them',
      when: AT_ANY_RATE,
      notBeforeTick: LAST_SITE,
      unless: placed(2),
    },
    {
      kind: 'objective',
      id: 'the-interval',
      status: ObjectiveStatus.Failed,
      note: '§8 — the line stood and has fallen. Its other Spire has paired once (§4), and two more are past the stipend of any day',
      when: AT_ANY_RATE,
      onceFired: { group: PAIRED },
      unless: CORRIDOR_STANDS,
    },
    {
      kind: 'say',
      speaker: 'Cohort-Prime Adze, 9th Trench Cohort',
      voice: 'cohorts',
      text: 'Route is filed. Works are audible at bearing three-five-two, seventy, sustained, which is a commissioning and not a hull. The route does not change on account of a building. It changes on account of what the building is for, and we will know that in four minutes.',
      note: "§9, from 03:00 — the column states what it has heard and what it intends, on the cohort's open channel. Nobody is talking to the Knights and the Knights are listening. Heard over no works at all until #2657",
      when: placed(1),
      notBeforeTick: T(3),
      unless: CORRIDOR_STANDS,
    },
    {
      kind: 'say',
      speaker: 'Voice Ren Kalliso, once, to nobody in particular',
      text: 'One of them does nothing. Of course it does nothing. Half a chord is not a quieter chord, it is a note, and a note is just a fact about a string.',
      note: '§12 — on the first node completing, alone and silent. The odd node is the teaching beat (§4)',
      when: { kind: 'build', structure: StructureKind.SoundingSpire, count: 1 },
      // Two that come up together are never one of them.
      unless: CORRIDOR_STANDS,
    },
    {
      kind: 'say',
      speaker: 'Choirmaster Ivane Sull, at the pairing',
      text: 'There. That is the Fifth, and that is the last time anybody hears it the way it was. Somebody should write down what it sounded like before. I am aware nobody will.',
      note: '§12 — on the interval closing. Both Spires go to 80 and the PF write lands on the same tick',
      when: CORRIDOR_STANDS,
      choiceGroup: PAIRED,
    },
    {
      kind: 'say',
      speaker: 'Cohort-Prime Adze, reading the corridor',
      voice: 'cohorts',
      text: 'Corridor stands at two. Transit cost through it exceeds the route’s value by a factor I am not going to argue with. We turn at the Mouth and file the ground as closed. Log it as closed by them, not against us — the distinction will matter to somebody who was not here.',
      note: '§12 — the decision. A road that costs more than it saves is not a road; nobody in the column is stupid and nobody in it is cruel',
      when: CORRIDOR_STANDS,
    },
    ...turn,
  ],

  /**
   * §8's Results, verbatim — Sull's reading of the Fifth — with the two
   * hanging readings assembling beneath whichever line the count earned.
   * "Go and be dry" closes every ending but the last, exactly as §12
   * withholds it.
   */
  epilogue: {
    [MissionOutcome.Complete]:
      'It is closed. It is closed against them and it is closed against us, and I am told that the second half of that sentence is the part the chapter will argue about. Let them. An instrument you can only play in one direction is not an instrument, it is a grievance with a mounting bracket. Go and be dry.',
    [MissionOutcome.Partial]:
      'You built it and then you stood in it. I am not going to pretend that is a different mission from the one I set, because it is not — the Fifth is shut. I would only observe that not everybody is north of it to be pleased, and that the number of people we have is the only number the Order has ever been short of. Go and be dry.',
    [MissionOutcome.Lost]:
      'Then it is a canyon, and it was always a canyon, and we have spent a stipend finding out that we did not close it. Bring them home. The interval is still there; nobody has taken the interval.',
  },
};
