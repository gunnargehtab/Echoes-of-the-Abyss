/**
 * The Ledger 5 — Tolerance. docs/mission-tolerance.md, transcribed.
 *
 * A data literal in `sorrowgate.ts`'s idiom: no logic, no loader, and the
 * document owns every number. Where this file and that document disagree, one
 * of them is wrong and the fix says which.
 *
 * Four things make this mission the shape it is, and all four are data:
 *
 * - **One casting.** A single lift, poured at the yard over ninety held
 *   seconds, and the only load the mission authors (§6). Its barge has a name,
 *   so the panel can say how the pour stands (#2576).
 * - **Two apertures, exclusive by authorship.** Each delivery fires a
 *   conditional that fails the other objective, speaks the Chair's line, and
 *   retires its mirror (`cancels`) — the choice is a rule, not a hope (§6).
 * - **The ledger is terrain.** The Underworks roof at 1,900 m over a floor at
 *   2,100 means the root aperture's 2D region admits nothing that has not
 *   crossed the line at 1,800 and started the crush ledger (§4, §11).
 * - **The close is a count.** The water stops at 17:00 and the register reads
 *   which order was signed, in the assembled-readings arrangement, with the
 *   packs' last press ninety seconds ahead of the whistle (§8, §9).
 * - **A pack for each road.** The pour calls both in, and one stands on the
 *   way to each aperture as the casting comes aboard (§7, #2577).
 */

import {
  Faction,
  FaunaSpecies,
  LEDGER_TOLERANCE_HEADER,
  MissionOutcome,
  ObjectiveStatus,
  SIM,
  UnitKind,
} from '@echoes/shared';

import type { MissionBeat, MissionDefinition } from './types.ts';

/** §9's beat table is mm:ss; the simulation counts ticks. */
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

const PLAYER = 0;
/** Reserved with no party in it, exactly as the other Ledger missions reserve it. */
const COURT = 1;
/** The Holding — whose assets in the water are an alarm and a complaint. */
const HOLDING = 2;

/** §9 — the pour: ninety seconds of held presence at the pour's own loudness. */
const POUR_TICKS = 90 * SIM.TICK_HZ;
const POUR_SIG = 70;
/** §3 — the one hull every order here is about, on its card and on the pour's row. */
const CASTING = 'Casting Barge';

interface Seat {
  x: number;
  y: number;
  depthM: number;
}
/**
 * §9 — where the first pack waits on the wall: past the 900 m the Cruiser's gun reaches from its
 * own seat, or the flagship would sink it in the pour with no order given.
 */
const ON_THE_WALL: readonly Seat[] = [
  { x: 1020, y: 1180, depthM: 900 },
  { x: 960, y: 1260, depthM: 900 },
  { x: 1080, y: 1260, depthM: 900 },
];
/** §7 — astride the road to Vayle's frame, at the 1,050 m the frame stands on. */
const ON_VAYLES_ROAD: readonly Seat[] = [
  { x: 1360, y: 750, depthM: 1050 },
  { x: 1300, y: 720, depthM: 1050 },
  { x: 1300, y: 790, depthM: 1050 },
];
/**
 * §7 — across the throat, and deep. A hound that is let go climbs for the 900 m it lives at, at
 * 12 m/s: let go at 1,250 m, it was over a diving barge's head ten seconds later.
 */
const IN_THE_THROAT: readonly Seat[] = [
  { x: 2000, y: 1560, depthM: 1420 },
  { x: 1920, y: 1600, depthM: 1420 },
  { x: 2080, y: 1600, depthM: 1420 },
];
/** What is left of the throat under those seats, and the way up it. */
const UP_THE_THROAT: readonly Seat[] = IN_THE_THROAT.map(({ x, y }) => ({
  x,
  y: y + 120,
  depthM: 1590,
}));

/** §9 — the pour calls them, and they are let go four seconds after the earliest it can end. */
const CALLED = T(1, 20);
const LET_GO = T(1, 34);

/** One pack of three, each hound from its own seat to its own seat. */
const pack = (
  name: string,
  when: { atTick: number; untilTick: number; loud: boolean; note: string },
  to: readonly Seat[],
  from?: readonly Seat[]
): MissionBeat[] =>
  to.map((driveTo, i) => ({
    ...when,
    kind: 'creature',
    tag: `${name}-${'abc'[i]}`,
    ...(from === undefined ? {} : { species: FaunaSpecies.Draymaw, spawnAt: from[i]! }),
    driveTo,
    note: i === 0 ? when.note : '',
  }));

/**
 * §12 — who goes first, while there is anybody to send, and by way of where. The opening line is the
 * briefing's too, and a barge whose escorts are gone is told how to go alone (#2577).
 */
const sentFirst = (text: string, gloss: string, alone: string, viaMarkerId?: string) =>
  ({
    text,
    gloss,
    viaMarkerId,
    states: [
      { when: { kind: 'survive', role: 'escort', count: 1 }, text, gloss, viaMarkerId },
      { when: { kind: 'endure', ticks: 0 }, text, gloss: alone },
    ],
    statesWhileOpen: true,
  }) as const;

export const LEDGER_TOLERANCE: MissionDefinition = {
  ...LEDGER_TOLERANCE_HEADER,
  doc: 'docs/mission-tolerance.md',
  playerSlot: PLAYER,
  playerFaction: Faction.Bathyarch,
  courtSlot: COURT,
  /** §7 — the packs are authored; a mission owns its own Drift. */
  fauna: false,
  /** §4 — 70: the writ prices seconds, not noise. */
  sigBudget: 70,
  silenceCeilingSig: 100,
  debtCapS: 0,
  /** The column moves on the writ's orders; at a breach, deafness is the least of it. */
  escortRadiusM: 0,

  regions: [
    {
      id: 'the-yard',
      x: 1500,
      y: 750,
      widthM: 1000,
      heightM: 500,
      note: 'The works yard — where the tungsten pours, once',
    },
    {
      id: 'section-frame',
      x: 500,
      y: 250,
      widthM: 750,
      heightM: 500,
      note: "Sector Vayle's bulkhead frame — eleven hundred berths, two hundred and forty still inside",
    },
    {
      id: 'root-aperture',
      x: 1750,
      y: 1750,
      widthM: 500,
      heightM: 250,
      note: 'The root aperture, under the overhang — nothing stands in its water above the line',
    },
  ],

  markers: [
    // The widest circle the yard's 500 m depth holds, on its centre (#1923):
    // the pour runs only inside `the-yard`, so a 400 m ring drew water north
    // and south of it where a held barge pours nothing.
    {
      id: 'yard',
      label: 'The casting yard. Tungsten pours for exactly one seal.',
      name: 'The casting yard',
      x: 2000,
      y: 1000,
      radiusM: 250,
    },
    // §12 — where the escorts go: the open face beside the shaft, and not the shaft. From the game's
    // own camera the works' roof stands in front of that, so a click in a ring over the throat orders
    // 1,900 m under the overhang, in the crush (#2577). Inscribed in the Face's one row above it.
    {
      id: 'throat-edge',
      label: "The throat's edge. Below it is the one way down to the root.",
      name: "The throat's edge",
      x: 2000,
      y: 1375,
      radiusM: 125,
    },
    {
      id: 'root',
      label: 'The root aperture, under the overhang. Below the line, the ledger runs.',
      name: 'The root aperture',
      x: 2000,
      y: 1875,
      radiusM: 125,
      // §11 — heard up the throat, 175 m off, inside a click of this ring (#2567).
      sound: 'root-complaint',
    },
    {
      id: 'section',
      label: "Sector Vayle's frame. The breach alarm is louder inside.",
      name: "Sector Vayle's frame",
      x: 875,
      y: 500,
      radiusM: 250,
      // §11 — the alarm stands on this point, and unnamed it was a target (#2567).
      sound: 'breach-alarm',
    },
  ],

  parties: [
    {
      slot: PLAYER,
      faction: Faction.Bathyarch,
      note: "The breach writ's column — an armed escort, the casting barge, one pour (§2)",
      units: [
        {
          tag: 'flagship',
          kind: UnitKind.Cruiser,
          x: 2000,
          y: 900,
          depthM: 1100,
          role: 'escort',
          armed: true,
          note: "The Klaxon anchor — holding the yard and the packs' attention, in that order",
        },
        {
          tag: 'corvette-1',
          kind: UnitKind.Corvette,
          x: 1880,
          y: 950,
          depthM: 1100,
          role: 'escort',
          armed: true,
          note: 'The working escort',
        },
        {
          tag: 'corvette-2',
          kind: UnitKind.Corvette,
          x: 2120,
          y: 950,
          depthM: 1100,
          role: 'escort',
          armed: true,
          note: '',
        },
        {
          tag: 'casting-barge',
          callsign: CASTING,
          kind: UnitKind.Harvester,
          x: 2000,
          y: 1080,
          depthM: 1100,
          role: 'seal',
          note: 'The mission: it pours the casting, carries it, and pays the ledger to deliver it',
        },
      ],
    },
    {
      slot: HOLDING,
      faction: Faction.Bathyarch,
      note: 'The Holding — an alarm and a complaint, and everything the mission is about between them (§5)',
      units: [],
      emitters: [
        {
          tag: 'breach-alarm',
          x: 875,
          y: 500,
          depthM: 1000,
          sig: 45,
          periodTicks: 4 * SIM.TICK_HZ,
          onTicks: 1 * SIM.TICK_HZ,
          hp: 800,
          silencedByObjective: 'the-section',
          note: "Vayle's breach alarm — the last one the section carries",
        },
        {
          tag: 'root-complaint',
          x: 2000,
          y: 1700,
          depthM: 2050,
          sig: 38,
          periodTicks: 10 * SIM.TICK_HZ,
          onTicks: 4 * SIM.TICK_HZ,
          hp: 2000,
          silencedByObjective: 'the-root',
          note: "The root's complaint, up the throat — a casting poured before year zero, failing",
        },
      ],
    },
  ],

  /** §3 — the writ funds a pour and a delivery, not a works order. */
  locks: [
    {
      ability: 'construction',
      reason: 'the writ funds one pour and one delivery, not a works order',
    },
  ],

  /** §12's "Objective readings, in play", verbatim. */
  objectives: [
    {
      id: 'the-casting',
      text: 'Pour the casting. The gauge fits both apertures; the arithmetic does not.',
      gloss: 'Hold the Casting Barge in the casting yard for 90 s to pour the casting.',
      initial: ObjectiveStatus.Pending,
      markerId: 'yard',
      predicate: {
        kind: 'extract',
        role: 'seal',
        region: 'the-yard',
        count: 1,
        loaded: 'the-casting',
        callsign: CASTING,
      },
    },
    {
      id: 'the-root',
      ...sentFirst(
        'The root is the habitat. What it costs to reach is on the ledger, per second, and does not heal.',
        "Once poured, clear the throat's edge with escorts on ENGAGE, then take the Casting Barge to the root aperture by T+17:00, losing 4 hull a second below 1,800 m.",
        'With no escort left, take the Casting Barge to the root aperture by T+17:00: it loses 4 hull a second below 1,800 m, and seals only one aperture.',
        'throat-edge'
      ),
      // §6 — by the choice or by the loss of the barge, in the same words: the runtime
      // reads them over a row either way, so they claim neither (#2576).
      requiresAlive: {
        minimums: [{ role: 'seal', count: 1 }],
        text: 'The root is written down.',
        gloss: 'No casting is left for the root aperture; the writ closes at T+17:00.',
      },
      initial: ObjectiveStatus.Pending,
      markerId: 'root',
      terminal: true,
      predicate: {
        kind: 'extract',
        role: 'seal',
        region: 'root-aperture',
        count: 1,
        loaded: 'the-casting',
      },
      reading: {
        met: 'The root is sealed. The Holding stands on it, as it has stood on it since before the count began, and the register charges the barge’s spent hull to the column marked structural, where it will never be read again.',
        unmet:
          'The root is written down. The cascade takes the Underworks in the third tide, the lower berths begin controlled abandonment, and the projection moves eleven years closer by a figure the Board will hear at the next bell.',
      },
    },
    {
      id: 'the-section',
      ...sentFirst(
        'The section is the people still in it. The frame takes the same gauge.',
        "Or clear the way and take it to Sector Vayle's frame by T+17:00 instead: there is one casting, so only one of the two can be sealed.",
        "Or take it to Sector Vayle's frame by T+17:00 instead, in Silent Running so that nothing on the way hears it: only one of the two can be sealed."
      ),
      requiresAlive: {
        minimums: [{ role: 'seal', count: 1 }],
        text: 'The section is written down.',
        gloss: "No casting is left for Sector Vayle's frame; the writ closes at T+17:00.",
      },
      initial: ObjectiveStatus.Pending,
      markerId: 'section',
      terminal: true,
      predicate: {
        kind: 'extract',
        role: 'seal',
        region: 'section-frame',
        count: 1,
        loaded: 'the-casting',
      },
      reading: {
        met: 'The frame is sealed. Two hundred and forty berths hold their air, the evacuation completes at its own pace, and the register enters the count under recovered — a column it has not used for a sector since it was built.',
        unmet:
          'The section is written down. The water finishes what the evacuation could not, the count is taken when it stops, and the register keeps the number, as it kept the last one.',
      },
    },
  ],

  /** §9's beat table, in its order. Seventeen minutes; the water stops at the whistle. */
  beats: [
    // 00:00 — the first pack, on the wall west of the yard (§7).
    ...pack(
      'pack-one',
      {
        atTick: 0,
        untilTick: T(0, 20),
        loud: false,
        note: 'The breach’s first audience — the staple predator, answering the wall’s loudest event in seventeen years',
      },
      ON_THE_WALL,
      ON_THE_WALL
    ),

    // 00:45 — the Chair, on the channel, ordering nothing (§12).
    {
      atTick: T(0, 45),
      kind: 'say',
      speaker: 'Executor Odile Varr-Kest',
      text: 'This is the Chair. I am on the channel and I am not in your chain of command for the next seventeen minutes; the writ put the casting in your yard, not in mine. I have run this table once. I will not describe it. Proceed.',
      note: 'Hailed and read — the say channel since #381',
    },

    // 01:20 — both packs turn on the pour, one for each road the casting can take (§7). On the
    // clock and never late, since no pour ends before 01:30. The second came at 07:30 until #2577,
    // and a direct run had been over for five minutes.
    ...pack(
      'pack-one',
      {
        atTick: CALLED,
        untilTick: LET_GO,
        loud: true,
        note: 'Vayle’s road — the escort’s real work begins',
      },
      ON_VAYLES_ROAD
    ),
    ...pack(
      'pack-two',
      { atTick: CALLED, untilTick: LET_GO, loud: true, note: 'The second pack, up the throat' },
      IN_THE_THROAT,
      UP_THE_THROAT
    ),

    // 11:00 — stage two is in the frame (§12), unless the frame is sealed.
    {
      atTick: T(11),
      kind: 'say',
      unlessMet: 'the-section',
      speaker: 'Underworks Warden Cass Ohlen',
      text: 'Stage two is in the frame. The alarm you are hearing is the last one the section carries.',
      note: '',
    },

    // 15:30 — the packs' last press, loud: ninety seconds ahead of the whistle (§8; campaign.md
    // §10). Each names a species and a place, which a hound that is alive ignores, so the warning
    // is heard over a wall the escort has cleared.
    {
      atTick: T(15, 30),
      kind: 'creature',
      tag: 'pack-one-a',
      species: FaunaSpecies.Draymaw,
      spawnAt: ON_THE_WALL[0]!,
      driveTo: { x: 1800, y: 1150 },
      untilTick: T(16, 30),
      loud: true,
      note: 'The last press — the pressure invoices to the end',
    },
    {
      atTick: T(15, 30),
      kind: 'creature',
      tag: 'pack-two-a',
      species: FaunaSpecies.Draymaw,
      // At the face's own floor, or it would have to climb before it could leave the throat.
      spawnAt: { ...UP_THE_THROAT[0]!, depthM: 1300 },
      driveTo: { x: 2200, y: 1100 },
      untilTick: T(16, 30),
      loud: true,
      note: '',
    },

    // 17:00 — the water stops where it has reached (§8).
    { atTick: T(17), kind: 'resolve', note: 'The writ closes at the count' },
  ],

  /**
   * §6 — the choice, authored as exclusivity: each delivery fails the other
   * objective, speaks the Chair's entry, and — through the choice group —
   * retires the mirror's rows for good. Fired by the delivery, not the clock,
   * and the two rows per aperture share their condition, so they fire
   * together before the group closes behind them (types.ts, `choiceGroup`).
   */
  conditionalBeats: [
    // §9 — the arithmetic, stated once, as the casting comes aboard. On the clock, at the
    // pour's documented end, it came after a direct run had made the choice (#2576).
    {
      kind: 'say',
      speaker: 'Underworks Warden Cass Ohlen',
      text: 'Below the line your hulls spend what does not heal, at four a second, and the casting does not care which aperture it seals. That is the whole of my advice. I have been asked twice what I would do and I have declined twice, and I am declining now for the third and last time.',
      note: 'The advice, and the third declination, before the choice can be made',
      when: {
        kind: 'extract',
        role: 'seal',
        region: 'the-yard',
        count: 1,
        loaded: 'the-casting',
      },
    },
    {
      kind: 'objective',
      id: 'the-section',
      status: ObjectiveStatus.Failed,
      note: 'The section is written down',
      when: {
        kind: 'extract',
        role: 'seal',
        region: 'root-aperture',
        count: 1,
        loaded: 'the-casting',
      },
      choiceGroup: 'the-choice',
    },
    {
      kind: 'say',
      speaker: 'Executor Odile Varr-Kest',
      text: 'Entered. The section is written down. The count will be taken when the water stops, and I will read it on the first tide, with the others.',
      note: 'The root sealed — the other order, unsigned, fails on the beat',
      when: {
        kind: 'extract',
        role: 'seal',
        region: 'root-aperture',
        count: 1,
        loaded: 'the-casting',
      },
      choiceGroup: 'the-choice',
    },
    {
      kind: 'objective',
      id: 'the-root',
      status: ObjectiveStatus.Failed,
      note: 'The root is written down',
      when: {
        kind: 'extract',
        role: 'seal',
        region: 'section-frame',
        count: 1,
        loaded: 'the-casting',
      },
      choiceGroup: 'the-choice',
    },
    {
      kind: 'say',
      speaker: 'Executor Odile Varr-Kest',
      text: 'Entered. The root is written down. I signed the other version of this order seventeen years ago; the register will note the difference and draw no conclusion. Neither will I, in your hearing.',
      note: 'The section sealed — the mirror entry',
      when: {
        kind: 'extract',
        role: 'seal',
        region: 'section-frame',
        count: 1,
        loaded: 'the-casting',
      },
      choiceGroup: 'the-choice',
    },
  ],

  /**
   * §6 — one casting: poured over ninety held seconds at the yard, then
   * carried. The only load the mission authors, which is the choice.
   */
  lifts: [
    {
      id: 'the-casting',
      tag: 'casting-barge',
      region: 'the-yard',
      cutTicks: POUR_TICKS,
      cutSig: POUR_SIG,
      note: 'Tungsten, poured once, to the standard gauge — the mercy and the cruelty at once',
    },
  ],

  /** §8's Results, verbatim. */
  epilogue: {
    [MissionOutcome.Complete]:
      'Both apertures read sealed. The registry notes that the writ funded one casting, and files the report for review rather than for reading.',
    [MissionOutcome.Partial]:
      'One order was signed. The water stops where it has reached, and the count is taken. The Board convenes at the next bell; the reading below is the whole of the minutes.',
    [MissionOutcome.Lost]:
      'No seal was set. The root goes in the third tide and the section in the first, and the register, which does not strike assets, begins its longest entry since Kell.',
  },
};
