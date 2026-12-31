/**
 * Prologue — Sorrowgate. docs/mission-sorrowgate.md, transcribed.
 *
 * A data literal, in the idiom of `sim/maps/`: no logic, no loader, no schema
 * validator, so a mistyped tag or an objective that names a region nobody
 * authored fails at build time. The document owns every number here — the
 * regions, the beat times, the ceiling, the radius, the counts — and where this
 * file and that document disagree, one of them is wrong and the fix says which.
 *
 * Four things make this mission the shape it is, and all four are data:
 *
 * - **The flight cannot shoot, cannot transmit, and cannot be shot at.** Every
 *   hull admitted to the chamber is admitted weapons-cold, which is the court's
 *   procedure applied evenly and also the only honest way to stage five parties
 *   around one exchange: hostility in this simulation is `Owner.slot` and there
 *   is no neutrality in it (§3).
 * - **The court's array is a Cantor the player owns on loan.** It is authored
 *   into the player's own party so `aurasSystem` grants it with no engine
 *   change, and the runtime withdraws it by moving it to `courtSlot` while the
 *   flight is in silence-debt (§4).
 * - **The mission is decided by where four hulls are, not by what they do.** A
 *   tender moves only while an escort is inside `escortRadiusM`, there are two
 *   tenders and one flight, and the player cannot be in both places (§8).
 * - **Nothing on this map is coming for the player.** The colossus comes for
 *   the emitter and never notices a Light Scout. The player is safe and useless,
 *   and the stake is fourteen other people (§7).
 */

import {
  Faction,
  FaunaSpecies,
  MissionOutcome,
  ObjectiveStatus,
  PROLOGUE_SORROWGATE_HEADER,
  SIM,
  StructureKind,
  UnitKind,
} from '@echoes/shared';

import { SOLID } from '../terrain.ts';
import type { MissionDefinition } from './types.ts';

/**
 * §9's beat table is written in mm:ss and the simulation counts ticks. Written
 * as the conversion rather than as the products, so the schedule below can be
 * read against the document a line at a time.
 */
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

/**
 * Slots, all below `MAX_SLOTS` and none of them the Drift's.
 *
 * Only `PLAYER` is ever seated: the Echo Layer resolves listeners and pingers
 * by `Owner.slot` rather than by the seated roster, so a scripted party still
 * hears, still emits, and — the beat this whole mission turns on — still lights
 * the player when it transmits.
 */
const PLAYER = 0;
/**
 * The court holds a slot and no navy. Its one asset is the gate, and the gate
 * belongs to nobody, which is why it is given no faction anywhere in this file:
 * the enumeration has four members and none of them is neutral (§2). The slot
 * exists so that withdrawing the array has somewhere to withdraw it to.
 */
const COURT = 1;
const CONSORTIUM = 2;
const COMMUNE = 3;
const OBSERVER = 4;
const KNIGHTS = 5;

/** The dome, and what the colossus is steering at. */
const GATE = { x: 2550, y: 2750 };
/** Where it is when the ping reaches it, and where it turns. */
const BASIN_EAST = { x: 3250, y: 3700 };
const BASIN_WEST = { x: 1900, y: 3700 };
const TENDER_ONE = 'Tender One';
const TENDER_TWO = 'Tender Two';
const ARCH_FALL = T(10, 40);
const FIRST_LOAD = T(11, 20);

export const PROLOGUE_SORROWGATE: MissionDefinition = {
  ...PROLOGUE_SORROWGATE_HEADER,
  doc: 'docs/mission-sorrowgate.md',
  playerSlot: PLAYER,
  /**
   * The court has no navy. It has four hulls that were given to it, and every
   * party in the chamber can hear whose engines they are — the Commune is the
   * only faction whose gift of warcraft nobody reads as a fleet posture (§2).
   * So the flight carries the Commune's faction value and so does the Commune
   * delegation standing across the chamber from it. Two parties, one faction,
   * which is legal because a mission seats its own parties and never goes
   * through the lobby's uniqueness check. That is the mission's opening tension
   * rather than a workaround for one.
   */
  playerFaction: Faction.Pelagia,
  courtSlot: COURT,
  /**
   * No Drift. The one creature on this map is authored, arrives on a beat, and
   * is the mission; a populated Drift would put ambient contacts in the water
   * during the four minutes §10 sets aside for the player to learn what a
   * quiet meter looks like.
   */
  fauna: false,
  /**
   * §9 — the budget and the silence order are the same number, and that is the
   * point. This is the first of the two missions where they are one figure; the
   * Directorate's Conclave is the other (docs/mission-conclave-attending.md §4).
   */
  sigBudget: 20,
  arrayTag: 'array',
  silenceCeilingSig: 20,
  /**
   * §4 — "the order binds the flight and not the tenders". The word is the
   * mission's own, and it is the whole reason the panel takes an authored one
   * rather than the role: this order's `silenceRole` is the default `escort`,
   * which is what the court calls the job and not what the doc calls the
   * hulls.
   */
  silenceSetName: 'flight',
  /**
   * §4 — debt repays a second for a second and caps here, so one catastrophic
   * breach cannot black out the rest of the mission. Dread, not confusion.
   */
  debtCapS: 60,
  /**
   * §8 — the tenders are deaf at HYD 30 and the route out is Coral Ruins with
   * hard acoustic shadows. A deaf hull in a drowned district does not move
   * without ears, so this radius is the escort: it is made entirely of
   * listening and position, and nothing is ever shot at.
   */
  escortRadiusM: 400,

  regions: [
    {
      id: 'concourse',
      x: 1600,
      y: 0,
      widthM: 1800,
      heightM: 700,
      note: 'The Upper Concourse — the passenger terminus, above the layer. Where the count is measured',
    },
    /**
     * The arch, as a rectangle — §9's "the arch goes", and the two regions the
     * 10:40 beats write.
     *
     * One cell row, 2,000-2,250 m, and that is the whole trick: on a 250 m grid
     * it lands inside row 8 and nowhere else. Rows are what separate the
     * chamber (from 2,250 m) from the Descent and the Concourse above it
     * (to 1,750 m), so collapsing this row and re-cutting the lock through it
     * makes the lock the only way north — which is what §9 has been claiming
     * since before anything backed it.
     *
     * A full cell row is safe to say now: `fillGround` claims a cell when its
     * *centre* is inside the rectangle (#157), so a band one cell tall laid on
     * a row boundary is that row and nothing else. Under the rule this mission
     * was written against it would have reached into the next row and taken the
     * top of the chamber with it, sealing the court inside its own dome — which
     * is why the height read 200. The mission test reads the ground afterwards
     * rather than trusting this comment either way.
     */
    {
      id: 'arch-span',
      x: 0,
      y: 2000,
      widthM: 5000,
      heightM: 250,
      note: 'The arch — the span the city carried over the chamber district, and everything level with it',
    },
    {
      id: 'service-lock',
      x: 1750,
      y: 1750,
      widthM: 500,
      heightM: 750,
      note: 'The Service Lock, restated from the map so the collapse can be cut back through it',
    },
  ],
  markers: [
    /**
     * §12's two named places (#1611). The arch is one cell row of ordinary
     * Districts until 10:40 — `arch-span` above, which no ground layer draws —
     * so a newcomer told to hold at it had nothing on screen to find. The
     * marker sits on the span over the escorts' seats (2,400-2,700 by
     * 2,280-2,430), and 350 m from its centre takes in all four. The station
     * row names it, so it ships from tick 0: the arch is public ground the
     * flight is already under, and naming it places nobody else.
     */
    {
      id: 'arch',
      label: "The arch. The flight's water is under its south face.",
      name: 'The arch',
      x: 2550,
      y: 2125,
      radiusM: 350,
    },
    {
      id: 'concourse',
      label: 'The Concourse is above the layer. Nothing follows you up.',
      name: 'The Concourse',
      x: 2500,
      y: 350,
      radiusM: 350,
    },
    /**
     * §12's third named place (#1594): the way north once the arch has fallen.
     * Hulls route round ground on their own (`pathfinding.ts`), so this is not
     * a waypoint to steer by; it says why the freight turns west before it
     * turns north. Centred on the lock where it is cut back through the span,
     * and 250 m takes in both of its columns. The tender rows name it as their
     * way, so it ships with them at 11:20 and not before.
     */
    {
      id: 'service-lock',
      label: 'The service lock. The only way north since the arch fell.',
      name: 'The service lock',
      x: 2000,
      y: 2125,
      radiusM: 250,
    },
  ],

  parties: [
    {
      slot: PLAYER,
      faction: Faction.Pelagia,
      note: "The court's escort flight, the two tenders it is escorting, and the array it is lent while it is quiet",
      units: [
        // Four Light Scouts, court-refitted, hardpoints struck. HYD 70 is the
        // best mobile ears outside the Directorate and this is a mission about
        // hearing; SIG 6 idle / 12 cruise is the widest swing off the lowest
        // floor in the roster, which is what a ceiling needs before moving is
        // audibly a decision (§3).
        //
        // PR 1 covers the Shelf only and the court sits at 1,500 m, so the
        // refit rates them for Mid-Water and stops there. They cannot enter the
        // basin, which needs PR 3. That floor is the mission's, and it is
        // authored rather than incidental.
        //
        // Seated under the arch's south face, below the span row and not in
        // it: the span goes solid at 10:40 with its floor at the surface, the
        // seabed lifts any hull inside it at the ascent rate (systems-depth.md
        // §2), and three escorts seated in it rose into the Lid and died by
        // 14:15 in an idle run (#1262). §3: nothing here is trying to destroy
        // the flight.
        {
          tag: 'escort-1',
          kind: UnitKind.LightScout,
          x: 2400,
          y: 2280,
          depthM: 1450,
          role: 'escort',
          pressureRating: 2,
          note: 'Escort One, west of the arch',
        },
        {
          tag: 'escort-2',
          kind: UnitKind.LightScout,
          x: 2550,
          y: 2430,
          depthM: 1450,
          role: 'escort',
          pressureRating: 2,
          note: 'Escort Two, under the arch',
        },
        {
          tag: 'escort-3',
          kind: UnitKind.LightScout,
          x: 2700,
          y: 2280,
          depthM: 1450,
          role: 'escort',
          pressureRating: 2,
          note: 'Escort Three, east of the arch',
        },
        {
          tag: 'escort-4',
          kind: UnitKind.LightScout,
          x: 2550,
          y: 2330,
          depthM: 1450,
          role: 'escort',
          pressureRating: 2,
          note: 'Escort Four, inside the chamber',
        },
        // Harvester hulls with the dredge gear stripped — a poor court's
        // freight, which is what Halloran has. No refit: the Harvester is
        // already PR 2 in the roster, and restating a number the roster owns is
        // how the two of them start disagreeing. HYD 30 is below the floor for
        // reading even a battle's residue, so these are the loudest deaf things
        // on the map and that is exactly why they need ears (§4, §8).
        {
          tag: 'tender-1',
          callsign: TENDER_ONE,
          kind: UnitKind.Harvester,
          x: 2420,
          y: 2900,
          depthM: 1470,
          role: 'tender',
          releaseTick: FIRST_LOAD,
          souls: 9,
          note: 'Tender One. Nine plateau-hands, taken off a face two parties have called theirs',
        },
        {
          tag: 'tender-2',
          callsign: TENDER_TWO,
          kind: UnitKind.Harvester,
          x: 2680,
          y: 2900,
          depthM: 1470,
          role: 'tender',
          releaseTick: T(13, 40),
          souls: 5,
          note: 'Tender Two. Five survey crew who went into plateau water and did not come out',
        },
      ],
      structures: [
        // The transit line's civic hydrophone array, larger than anything any
        // faction has built since, because the Rift lost things. A Cantor and
        // not a second kind of instrument: "listening dome — raises allied HYD
        // under it" is the same technology, and §4 is explicit that the grant,
        // the radius and the cap are the Cantor's unchanged. A Light Scout
        // therefore hears at 95 under the dome and 70 outside it.
        //
        // Owned by the player because that is the only way `aurasSystem` grants
        // it — the aura filters on `Owner.slot`. Which is also what makes
        // silence-debt free: the runtime moves it to `courtSlot` and the grant
        // stops on the next tick, with no engine change and no new constant.
        {
          tag: 'array',
          kind: StructureKind.Cantor,
          x: GATE.x,
          y: GATE.y,
          depthM: 1450,
          note: "The court's array, on the arch. Shared with every admitted party, which is the only reason anybody trusts the place",
        },
      ],
    },
    {
      slot: CONSORTIUM,
      faction: Faction.Bathyarch,
      note: 'Underwriter Sela Drenn, holding the east. Being asked to sign for fourteen people with an unresolved contact on her approach',
      units: [
        {
          tag: 'drenn',
          kind: UnitKind.Cruiser,
          x: 3350,
          y: 2700,
          depthM: 1450,
          note: 'Drenn. Fires the one emission at 09:00, and is large enough to be in the arch when the arch goes',
        },
        {
          tag: 'consortium-1',
          kind: UnitKind.Corvette,
          x: 3400,
          y: 2920,
          depthM: 1450,
          note: 'Escort, south',
        },
        {
          tag: 'consortium-2',
          kind: UnitKind.Corvette,
          x: 3400,
          y: 2480,
          depthM: 1450,
          note: 'Escort, north',
        },
      ],
    },
    {
      slot: COMMUNE,
      faction: Faction.Pelagia,
      note: 'Warden Juno Teel, holding the west. Sorrowgate is the second chamber in her life where the boats are not big enough',
      // Refitted to PR 2, for the same reason the flight is and stated here
      // because it is easy to miss: the Light Scout is the only hull in this
      // chamber that is PR 1 by roster, and the court sits at 1,500 m. Without
      // the refit these three take unhealable crush from tick zero and are
      // dead inside a minute — with every Commune beat after that silently
      // no-opping on a missing tag, and Teel delivering her line at 10:40 from
      // a delegation that is not there. `missions.test.ts` asserts every
      // authored hull's rating admits the depth it is authored at.
      units: [
        {
          tag: 'commune-1',
          kind: UnitKind.LightScout,
          x: 1700,
          y: 2600,
          depthM: 1450,
          pressureRating: 2,
          note: '',
        },
        {
          tag: 'commune-2',
          kind: UnitKind.LightScout,
          x: 1700,
          y: 2820,
          depthM: 1450,
          pressureRating: 2,
          note: '',
        },
        {
          tag: 'commune-3',
          kind: UnitKind.LightScout,
          x: 1700,
          y: 2400,
          depthM: 1450,
          pressureRating: 2,
          note: '',
        },
      ],
    },
    {
      slot: OBSERVER,
      faction: Faction.Directorate,
      note: 'Sende, who carries one name and regards that as an honour. Was already here at 00:00 and has no beat in the schedule, because the observer does not move',
      units: [
        {
          tag: 'sende',
          kind: UnitKind.AbyssalSubmersible,
          x: 2550,
          y: 2950,
          depthM: 1490,
          note: 'The one hull in the chamber rated for the water underneath it, sitting still',
        },
      ],
    },
    {
      slot: KNIGHTS,
      faction: Faction.Hadron,
      // Seated at tick zero and silenced at 00:00, which is how a party can be
      // present from the start and still *arrive* at 06:20. The silence order
      // hides her, not her ground: she waits in Districts water (Coral Ruins,
      // PF 0.80) north-west of the arch, 2,257 m from Escort One's seat, the
      // flight's nearest. Measured in a no-input run without the order, the
      // flight holds both hulls at Tier 2 on every Echo pass to 06:20, and
      // with Thermal Vein painted under her seat it still does. Her first
      // seat, 900,1750, is in the West Approach (Thermal Vein, PF 0.45, §11),
      // and the flight reads her there at Tier 3 on the opening pass.
      note: 'Voice Ren Kalliso, neither invited nor refused. Waiting silent north-west of the arch until she states her position',
      units: [
        {
          tag: 'kalliso-1',
          kind: UnitKind.Corvette,
          // She waits just outside the interval, not halfway across the map:
          // her flickers are timed against the beat table, and a long silent
          // transit would still be under way when the first one fires — which
          // is what put her out at 2,400 m, inaudible, through both of them.
          // The few ticks before her silence order lands cost a single Tier-2
          // sample from here, which is a hull heard once and never again.
          x: 745,
          y: 745,
          depthM: 1450,
          note: 'Kalliso',
        },
        {
          tag: 'kalliso-2',
          kind: UnitKind.Corvette,
          x: 835,
          y: 830,
          depthM: 1450,
          note: 'Her second',
        },
      ],
    },
  ],

  // §3 reads the prohibition as three clauses and so does this: no weapon, no
  // countermeasure, no transmit. The reasons are shown verbatim beside the dead
  // affordance, so the player is told before they reach for it rather than
  // refused after — the court does not disable a thing quietly, it strikes the
  // hardpoints in front of everybody and leaves the tools on the table.
  locks: [
    { ability: 'weapons', reason: 'weapons cold — the hardpoints are on the table' },
    { ability: 'torpedoes', reason: 'weapons cold — the hardpoints are on the table' },
    { ability: 'mines', reason: "weapons cold — nothing of yours is left in the court's water" },
    {
      ability: 'depthCharges',
      reason: "weapons cold — nothing of yours is left in the court's water",
    },
    { ability: 'noisemakers', reason: 'disabled — silence order' },
    { ability: 'activeSonar', reason: 'disabled — the array was pulled with the hardpoints' },
    // Not one of §3's three prohibitions — the court struck the hardpoints, it
    // did not forbid masonry. This is the map speaking: there is no economy in
    // this mission and nothing to build (§11), so the build bar offered five
    // structures the player could never afford and the build keys armed a
    // placement ghost for a click the server dropped on cost. A refusal the
    // player cannot see is the one thing docs/ui-ux.md §7 rules out.
    {
      ability: 'construction',
      reason: "the court's water is not yours to build in",
    },
  ],

  /**
   * §12's "Objective readings, in play", verbatim. The court states facts about
   * the room and they function as instructions, which is a thing no other
   * register in this setting can do: the Commune cannot command, the Consortium
   * would price it, the Directorate would put it in the passive, and the
   * Knights would be courteous about it.
   *
   * Each reading also carries a `gloss` — docs/ui-ux.md §10.5, and the decision
   * on #720 that the court's line is not rewritten and a plain line sits beside
   * it. Each reading has its own gloss: the station, the ceiling, the ceiling in
   * debt, and the two tenders. Every factual clause is re-derived from the
   * simulation rather than transcribed from the prose that describes it, which
   * is the trap #724 recorded four times over. The SIG figures are
   * `acoustics.ts`'s two states for a Light Scout — `sigCruise` 12 while moving
   * and `sigIdle` 6 while still, with nothing in between — and
   * `DEPTH.DESCENT_SIG`'s 72, which is the only thing in this mission that can
   * put an escort over 20 at all. §4 used to imply a third, faster state the
   * code has never modelled; the decision on #741 settled that the code is
   * right and deleted the band, so the doc and these glosses now say one thing.
   * `test/silenceUnderWay.test.ts` is what keeps them saying it.
   * *Ears* is `escortRadiusM`, and `escorted` is *any* escort inside it — the
   * two tenders spawn 260 m apart against a 400 m radius, so one hull can
   * cover both and no gloss says otherwise.
   *
   * The station changes at the fall, because the next forty seconds are for
   * moving the scouts. Each tender's gloss puts the escort in the order
   * itself, because `Match` drops an order given
   * to a held tender (`holdsMovement`), and since #1594 one move sending both
   * holds the escort to the tender's pace (§8) where two orders left the
   * tender behind inside a minute. Each is held to
   * the line count of the gloss it replaced: from 13:40 the panel already runs
   * past its foot, and a longer gloss pushes the withheld list further under.
   * The station's countdown sits under its status word, beside this gloss,
   * and costs it no line (docs/ui-ux.md §10.5, #1622).
   *
   * Each is **one sentence**, which docs/ui-ux.md §10.5 now requires and §2's
   * no-scroll rule is the reason for: this panel grows as the mission reveals
   * rows, and the paragraph-length glosses these started as pushed the
   * last lock row off the bottom of the panel from T+0. What was cut was
   * colour, not fact — the SIG states a scout passes through, the ledger's
   * minute cap, what the Concourse is — and all of it is still said, in §9's
   * beats and in §12's prose, both of which have the room this panel does not.
   *
   * Three things a gloss on a row may not do, each learned by writing one that
   * did. It may not **promise the array back**: §9's 10:40 `lose` beat destroys
   * it and both tenders load after that, so the ledger — which accrues and
   * repays either way — is what stays true for the whole run. It may not carry
   * a **"yet"**: a gloss is a fixed string on a row that outlives its moment,
   * and the station row is still on screen, met, at 15:00 with Tender One
   * loaded underneath it. And it may not point at **where something else is on
   * the panel**: rows are revealed as the mission runs and the debt row comes
   * and goes, so the line a gloss named has moved by the time it is read. The
   * header is the exception the `silence` gloss uses, because it is outside the
   * body and every row below it moves independently of it.
   *
   * The second rule caught the array twice more. A breach costs the court's
   * array only **while the array is standing**: §9's 10:40 beat zeroes it and
   * `applySilenceLedger` then returns at its `arrayEid === 0` guard, so from
   * 10:40 the debt still accrues and nothing is withdrawn — while the silence
   * row carries its gloss until the court adjourns at 20:00. That is why the
   * debt gloss now says the debt pays *itself* off rather than pricing it: the
   * ledger's `debtCapS` is 60, so "a second for every loud one" stopped being
   * true after a minute of them.
   *
   * And it names the dive (#1586). A descent is the only thing that puts an
   * escort over 20 here, and the flight sits near enough the floor that a
   * plain move follows it (`orderDepthAt`) and dives wherever it falls away —
   * so a newcomer who ordered nothing but moves read "An escort went over" with
   * no idea how. *Following the floor* is the selection card's own words for
   * that mode, and the line explains the breach that just happened without
   * teaching a way to make one (§9).
   *
   * They name no key. The panel is read on a device with no keyboard as well as
   * on one with (#722), so a gloss points at what is on screen — this panel's
   * own header reading, and the hull the row is about.
   */
  objectives: [
    {
      id: 'station',
      text: 'The flight holds at the arch.',
      gloss: 'Select one of your 4 Light Scouts and listen under the arch until it falls.',
      initial: ObjectiveStatus.Pending,
      markerId: 'arch',
      // The station ends when the arch does. Nothing else about the first ten
      // minutes is a task, on purpose: §10 gives them to SIG, to the array, and
      // to a contact that will not resolve.
      predicate: { kind: 'endure', ticks: ARCH_FALL },
      // First match wins. Retire the staging instruction once the tender has its own row.
      states: [
        {
          when: { kind: 'endure', ticks: FIRST_LOAD },
          text: 'The arch has fallen.',
          gloss: 'The service lock is the only way north.',
        },
        {
          when: { kind: 'endure', ticks: ARCH_FALL },
          text: 'The arch has fallen.',
          gloss: 'Move a Light Scout within 400 m of each Harvester; Tender One loads at T+11:20.',
        },
      ],
    },
    {
      id: 'silence',
      text: 'The flight stays under twenty.',
      gloss: 'Keep scouts under SIG 20 in Orders (dives go over); the top bar includes tenders.',
      debtText: 'The flight owes the court a silence.',
      debtGloss: 'An escort dived — following the floor down is a dive. The debt pays itself off.',
      initial: ObjectiveStatus.Pending,
      // The simulation does not clamp loudness; it notices it. Breaching this
      // costs the flight the array and never the mission, which is §4 stated
      // flatly so it stays true.
      predicate: { kind: 'quiet', role: 'escort', ceilingSig: 20 },
    },
    {
      id: 'tender-one',
      text: 'Tender One is loaded. Tender One does not move without ears.',
      gloss:
        'Order Tender One and an escort within 400 m to the Concourse together, through the service lock.',
      initial: ObjectiveStatus.Pending,
      revealAtTick: FIRST_LOAD,
      markerId: 'concourse',
      viaMarkerId: 'service-lock',
      // §8 counts met rows, not arrivals in order. Either tender can get out first.
      terminal: true,
      predicate: {
        kind: 'extract',
        role: 'tender',
        callsign: TENDER_ONE,
        region: 'concourse',
        count: 1,
      },
    },
    {
      id: 'tender-two',
      text: 'Tender Two is loaded. The gate is open, and it will not be open twice.',
      gloss:
        'The same for Tender Two: order it and an escort within 400 m to the Concourse together, through the service lock.',
      initial: ObjectiveStatus.Pending,
      revealAtTick: T(13, 40),
      markerId: 'concourse',
      viaMarkerId: 'service-lock',
      // The second half of the count. Both met is the only thing that means
      // fourteen out, and the mission closes the moment it is — the court does
      // not keep sitting once everybody is out.
      terminal: true,
      predicate: {
        kind: 'extract',
        role: 'tender',
        callsign: TENDER_TWO,
        region: 'concourse',
        count: 1,
      },
    },
  ],

  /**
   * §9's beat table, in its order. Twenty minutes, inside §10's 12–25.
   *
   * The array is lost to an authored beat rather than to the colossus's
   * pathing, because a mission's beats have to happen at the time the document
   * says they happen. The colossus is why; the beat is when.
   */
  beats: [
    // 00:00 — the Knight is already out there, and already quiet.
    //
    // Silenced on the first tick rather than on arrival, because she spawns
    // 2,257 m from Escort One's seat, and running open from there she and her
    // second are a Tier 2 to the flight on every Echo pass to 06:20 (measured
    // without these two beats) — a contact on the plot before §9 has her
    // arrive at all.
    // Quiet from the start she is simply not there until she comes to the
    // interval, which is what "arrives" means (§9).
    { atTick: 0, kind: 'silent', tag: 'kalliso-1', active: true, note: 'Quiet on approach' },
    { atTick: 0, kind: 'silent', tag: 'kalliso-2', active: true, note: '' },

    // 00:20 to 02:40 — the court, in the opening window (§9, §12).
    //
    // The window keeps its emptiness and loses its silence. Nothing arrives
    // and nothing is decided; the court reads four lines into the record and
    // they are the only thing in it that is not an instrument. #720 is the
    // report that a player handed a meter does not work out that the meter is
    // about them, and §10's first lesson is a meter.
    //
    // **Halloran, who until now spoke only in the briefing.** §12's argument
    // is that the court states facts about the room and they function as
    // instructions, and that no other register can do it — which is the
    // shape guidance needs and is already the voice this mission opens in.
    //
    // **No line names a control, and the register is why before the device
    // is.** Halloran speaks in the third person and the perfect tense about
    // things that have been done (docs/culture.md §3); "right-click the
    // water" is not a sentence he can produce. The mission log being read on
    // a device with no keyboard (#722) gets to the same place from the other
    // side. So the beats say what is true about the room and the binding
    // stays on the command bar.
    //
    // **Six, twelve and twenty are §3's and §4's own figures** — the Light
    // Scout's two SIG states and the ceiling — rather than a second set
    // invented for a lesson. The court's whole authority is that everybody
    // afterwards agrees what was said, so a line stating a number this
    // simulation does not produce would be worse here than in any other
    // register.
    {
      atTick: T(0, 20),
      kind: 'say',
      speaker: 'Arbiter Mosk Halloran',
      voice: 'court',
      text: "Escort One through Four are admitted and they are the flight. The flight holds at the arch. Which water it holds inside the arch is the flight's own affair, and the court does not record it.",
      note: 'Whose the hulls are, and that the water inside the arch is theirs to use',
    },
    {
      atTick: T(1),
      kind: 'say',
      speaker: 'Arbiter Mosk Halloran',
      voice: 'court',
      text: 'The flight was entered at six when the hardpoints came off, and the ceiling at twenty. Both numbers are on the record, and both are in front of whoever is flying.',
      // Reading the count: the number said aloud and left sitting, which is
      // the court's characteristic move (docs/culture.md §3).
      //
      // **In the perfect tense, because a present-tense measurement is
      // falsifiable at the tick it is read.** An earlier draft opened "The
      // array has the flight at six" — order the flight anywhere before
      // 01:00 and the panel beside the court reads 12 while the court says
      // six. What was entered when the hardpoints came off cannot go stale.
      //
      // **"In front of whoever is flying" means the objectives panel, not
      // the headline meter**, and the two are different numbers here. The
      // meter is `peakSig`, a max over the player's units, which in this
      // mission is the two tenders at 18 idle — the court's freight is the
      // player's too. The panel renders `flight SIG 006 / 020` off
      // `boundSig`, the peak over the hulls the order binds against the
      // ceiling it binds them to (docs/ui-ux.md §10.5, invariants row 21).
      // That is the only place both of the court's numbers appear together.
      note: 'The count. Six against twenty, read aloud and left sitting',
    },
    {
      atTick: T(1, 50),
      kind: 'say',
      speaker: 'Arbiter Mosk Halloran',
      voice: 'court',
      text: 'A hull of the flight standing in this water reads six. The same hull under way reads twelve. The court has recorded that difference at every sitting it has held and has never yet had to explain it twice.',
      // The doubling is §3's argument for this hull carrying the mission:
      // "a ceiling teaches nothing unless moving is audibly a decision, and
      // on this hull it is". Six to twelve is what the player's own choice
      // moves, and it is the whole of the first lesson.
      note: 'Moving moves the meter — six standing, twelve under way',
    },
    {
      atTick: T(2, 40),
      kind: 'say',
      speaker: 'Arbiter Mosk Halloran',
      voice: 'court',
      text: "The court does not enforce the ceiling. The array does. A hull of the flight above twenty is shoving, and for every second it shoves the court's readings are withdrawn from all four hulls for a second afterwards. The court stops counting at a minute. The flight would be deaf in the court's own water, and the record has heard that before.",
      // §4's clause 3 stated as one consequence: debt accrues a second per
      // second over the ceiling, the array is withdrawn from the whole
      // flight rather than the offending hull, and it repays one for one.
      //
      // "The court stops counting at a minute" is `debtCapS` (60), and it is
      // read aloud rather than left out because §4 spends a sentence on it
      // and gives its reason — "so one catastrophic breach cannot black out
      // the rest of the mission. Dread, not confusion." Without the clause
      // the line promises exactly the blackout the cap exists to prevent.
      // What the line does *not* say is how to cross twenty, because on this
      // hull nothing the player does while moving reaches it. §9's "What the
      // lines stop short of" records why, and records that which side of
      // that is wrong is not settled.
      note: 'What the ceiling costs: the array, withdrawn from all four for as long again',
    },

    // 04:00 — the delegations take station. Consortium east, Commune west. The
    // Directorate observer was already here and has no beat.
    {
      atTick: T(4),
      kind: 'move',
      tag: 'drenn',
      x: 2880,
      y: 2620,
      note: 'The Consortium takes the east of the chamber',
    },
    { atTick: T(4), kind: 'move', tag: 'consortium-1', x: 2900, y: 2860, note: '' },
    { atTick: T(4), kind: 'move', tag: 'consortium-2', x: 2900, y: 2400, note: '' },
    {
      atTick: T(4),
      kind: 'move',
      tag: 'commune-1',
      x: 2220,
      y: 2600,
      note: 'The Commune takes the west',
    },
    { atTick: T(4), kind: 'move', tag: 'commune-2', x: 2220, y: 2840, note: '' },
    { atTick: T(4), kind: 'move', tag: 'commune-3', x: 2220, y: 2420, note: '' },
    {
      atTick: T(4),
      kind: 'say',
      speaker: 'Arbiter Mosk Halloran',
      voice: 'court',
      text: 'The court has asked for a name. If the contact log gives only a bearing, whose name can the flight sign for?',
      note: 'Ask what a bearing proves without promising the flight has heard one.',
    },

    // 06:20 — Kalliso arrives from the north-west, states her position, holds.
    //
    // **The interval is a measured distance, not a manner.** Measured on this
    // map, against the court's array, an open Corvette reads Tier 4 at 1,300 m,
    // Tier 3 from 1,500 to 1,900 m, and Tier 2 at 2,100 m; silent, she is
    // simply not there at any of them. So she holds at 823,817, 2,151 m from
    // Escort One's seat, the flight's nearest, and runs silent, and the two
    // flickers below drop the order for fifteen seconds each — which is the
    // only way to produce §9's sentence with this Echo model: nothing, briefly
    // Tier 2 as she turns, nothing.
    {
      atTick: T(6, 20),
      kind: 'move',
      tag: 'kalliso-1',
      x: 823,
      y: 817,
      note: 'She holds the interval at the arch and takes no part',
    },
    { atTick: T(6, 20), kind: 'move', tag: 'kalliso-2', x: 910, y: 900, note: '' },
    {
      atTick: T(6, 20),
      kind: 'say',
      speaker: 'Voice Ren Kalliso',
      voice: 'order',
      text: 'I have not been invited and I have not been refused. I will hold the interval at the arch and take no part. If the court would rather I were elsewhere, the court has only to say so, and I am elsewhere within the tide.',
      // §13: the `say` channel carries these to the mission log beside the
      // orders panel, and since #381 the mix hails each in its own register
      // (docs/audio-direction.md §13) — four lines, four materials, so a
      // player with their eyes on the water still hears that somebody spoke
      // and which of the four it was. The words stay the log's. Every voice
      // here is authored rather than defaulted: the flight is the court's,
      // not a faction's, and nothing in this chamber speaks as the player.
      note: 'Hailed and read — the say channel since #381',
    },

    // 06:20–09:00 — she flickers: nothing, then Tier 2 for a few seconds as
    // she turns, then nothing again. This is where the player learns what a
    // tier is, by failing to raise one (§10). The document gives the window and
    // the behaviour; the instants are the only part of these beats it does not
    // state. Measured, she never climbs past Tier 2 and is therefore never
    // factioned — `missionRuntime.test.ts` is what holds her there.
    // A turn in place, and it has to stay one. These targets were briefly a
    // pair of positions at the arch, which is not a flicker but an approach:
    // she crossed the interval, parked 330 m off the flight and read a solid
    // Tier 4 from there for the rest of the mission. Sixty metres is a hull
    // coming round; the loudness is the point, not the distance.
    //
    // The order drops for fifteen seconds each time, and that is the flicker:
    // open at the interval she is a Tier 2 and no more (the distances above),
    // and silent she is nothing. Measured in a no-input run (seed 77), the
    // flight holds her at Tier 2 on every Echo pass from 450.2 to 465.0 s and
    // her second from 500.2 to 515.0 s, and never higher.
    { atTick: T(7, 30), kind: 'silent', tag: 'kalliso-1', active: false, note: '' },
    {
      atTick: T(7, 30),
      kind: 'move',
      tag: 'kalliso-1',
      x: 870,
      y: 860,
      note: 'Fifteen seconds of Tier 2 as she comes round, without closing',
    },
    { atTick: T(7, 45), kind: 'silent', tag: 'kalliso-1', active: true, note: '' },
    { atTick: T(8, 20), kind: 'silent', tag: 'kalliso-2', active: false, note: '' },
    { atTick: T(8, 20), kind: 'move', tag: 'kalliso-2', x: 960, y: 945, note: '' },
    { atTick: T(8, 35), kind: 'silent', tag: 'kalliso-2', active: true, note: '' },

    // 08:59 — Drenn's hail gets a second before the 09:00 exposure strike.
    // Nobody in this chamber is wrong: the Knight causes
    // the disaster by being quiet and polite, the Underwriter by being
    // procedurally correct, and the court by having built its neutrality
    // directly over the thing it depends on not being disturbed (§6).
    {
      atTick: T(8, 59),
      kind: 'say',
      speaker: 'Underwriter Sela Drenn',
      voice: 'concern',
      text: 'There is an unquantified contact on my approach and I am being asked to sign for fourteen people. I do not sign for an exposure I cannot grade. One emission. Log it as taken on my authority.',
      note: '',
    },
    // SIG 95, omnidirectional, and three seconds in which everything in the
    // chamber is exact. The player is lit for the first time in the game and
    // has no button to answer with, because the active array was pulled with
    // the hardpoints. That is the design working.
    {
      atTick: T(9),
      kind: 'ping',
      tag: 'drenn',
      note: 'The one emission. Everything downstream of it is the simulation, not the script',
    },

    // 09:20 — the calling voice. A Sounder reads an active emission inside its
    // corridor as a challenge call and alters course toward the emitter. It is
    // not coming for the player and never notices the player at all.
    {
      atTick: T(9, 20),
      kind: 'creature',
      tag: 'sounder',
      species: FaunaSpecies.Sounder,
      spawnAt: { x: BASIN_EAST.x, y: BASIN_EAST.y, depthM: 2200 },
      driveTo: GATE,
      untilTick: ARCH_FALL,
      loud: true,
      note: 'It has been in this basin for forty-nine years and has never had a reason to move',
    },
    {
      atTick: T(9, 20),
      kind: 'say',
      speaker: 'Sende',
      voice: 'cohorts',
      text: 'It has been answered. Nothing further is required of anyone here. It will pass, and then it will pass again.',
      note: '',
    },

    // 10:40 — the transit. The arch goes and the court's array goes with it.
    // The dome holds. The service lock is now the only way out, and the flight
    // is on its own ears from here: the last phase runs deaf, against ghost
    // markers twenty seconds stale, which is what §10 says it teaches.
    // The arch itself. Two writes, in this order, exactly as the map literal
    // paints later regions over earlier ones: the span goes solid across the
    // whole width, and the service lock is immediately cut back through it.
    // Authored as two beats rather than one shaped rectangle because that is
    // what actually happened — the city fell in and the maintenance passage
    // did not — and because a single rect would have to know where the lock is
    // and would stop agreeing with the map the first time either moved.
    {
      atTick: ARCH_FALL,
      kind: 'ground',
      region: 'arch-span',
      ...SOLID,
      note: 'The arch goes. The span north of the chamber is rock, at every depth',
    },
    {
      atTick: ARCH_FALL,
      kind: 'ground',
      region: 'service-lock',
      floorM: 1500,
      ceilingM: 1300,
      note: 'The lock holds. Roofed water, and now the only way north out of the chamber',
    },
    {
      atTick: ARCH_FALL,
      kind: 'lose',
      tag: 'array',
      note: 'The array. The order does not lift with it — Halloran does not lift it, because the order is what keeps the flight quiet enough to hear anything at all',
    },
    {
      atTick: ARCH_FALL,
      kind: 'lose',
      tag: 'drenn',
      // §7 — it takes whatever is large enough to be in the arch when it goes
      // through. A Cruiser is; a tender is not. The emitter is the one thing on
      // this map the colossus was steering at.
      note: 'The emitter, which was standing in the middle of the exchange',
    },
    // The delegations scatter. Not one of them engages, because nothing can.
    { atTick: ARCH_FALL, kind: 'move', tag: 'consortium-1', x: 3900, y: 2900, note: '' },
    { atTick: ARCH_FALL, kind: 'move', tag: 'consortium-2', x: 3900, y: 2450, note: '' },
    {
      atTick: ARCH_FALL,
      kind: 'move',
      tag: 'commune-1',
      x: 1150,
      y: 2280,
      // South of the span, on the southern end of the vein they came in over.
      // These three used to withdraw *through* the arch — 2,000 and 2,150 and
      // 1,800 metres, which is the row now closing on this exact tick and the
      // row above it. Ordering a hull into ground that goes solid in the same
      // beat list is how a delegation ends up stranded in rock instead of
      // scattering, and it is why this mission's ground beat could not simply
      // be added without reading what else fires at 10:40.
      note: 'The Commune withdraws onto the vein it came in over',
    },
    { atTick: ARCH_FALL, kind: 'move', tag: 'commune-2', x: 1050, y: 2400, note: '' },
    { atTick: ARCH_FALL, kind: 'move', tag: 'commune-3', x: 1250, y: 2300, note: '' },
    { atTick: ARCH_FALL, kind: 'move', tag: 'kalliso-1', x: 1600, y: 1350, note: '' },
    { atTick: ARCH_FALL, kind: 'move', tag: 'kalliso-2', x: 1680, y: 1280, note: '' },
    {
      atTick: ARCH_FALL,
      kind: 'say',
      speaker: 'Warden Juno Teel',
      voice: 'plateaus',
      text: "We're not asking anybody to move. We're saying the water has changed and we'd rather everyone were somewhere else while we finish turning it.",
      note: '',
    },
    {
      atTick: ARCH_FALL,
      kind: 'creature',
      tag: 'sounder',
      driveTo: BASIN_WEST,
      untilTick: T(14, 30),
      loud: false,
      note: 'It holds the course through the arch and out along the basin, because that is what the corridor is',
    },

    // 11:20 and 13:40 — the loads. Two, because the chamber has two ways out
    // and only one of them is wide, and after the transit the wide one is gone.
    { atTick: FIRST_LOAD, kind: 'release', tag: 'tender-1', note: 'Tender One is loaded' },
    { atTick: T(13, 40), kind: 'release', tag: 'tender-2', note: 'Tender Two is loaded' },

    // 14:30 — the second calling voice, from the far end of the basin. SIG 100,
    // non-directional: the only sound in the game that means you have made a
    // mistake that is now coming, and the player has already been taught what
    // it means. Five and a half minutes of warning against §10's sixty-second
    // requirement, and the wounded dome joins it for the last of them (19:00).
    {
      atTick: T(14, 30),
      kind: 'creature',
      tag: 'sounder',
      driveTo: GATE,
      untilTick: T(20),
      loud: true,
      note: 'The colossus has turned',
    },

    // 19:00 — the gate (§8). The transit left the dome standing and wounded, and
    // it complains, "continuously, and gets louder as it fails": three levels,
    // twenty seconds apart, over the last minute. On the clock and not on the
    // colossus, which has stood at the gate since 15:30 and comes no nearer.
    {
      atTick: T(19),
      kind: 'complaint',
      level: 1,
      text: 'The dome is groaning. It falls at T+20:00.',
      note: 'The wounded dome, a full minute before it goes',
    },
    {
      atTick: T(19, 20),
      kind: 'complaint',
      level: 2,
      text: 'The dome groans louder. It falls at T+20:00.',
      note: '',
    },
    {
      atTick: T(19, 40),
      kind: 'complaint',
      level: 3,
      text: 'The dome is giving way. It falls at T+20:00.',
      note: 'The dome giving way',
    },

    // 20:00 — the court adjourns. The dome comes down on whatever is still
    // inside it and the record closes on whatever count the player earned.
    // Authored rather than emergent: a Sounder cannot damage a Harvester at
    // all, so the creature is why the chamber stops existing and the beat is
    // when (§8).
    { atTick: T(20), kind: 'resolve', note: 'The second transit. The gate goes' },
  ],

  /**
   * §8's Results table, verbatim. A partial result ends the mission and *is* a
   * result — not a soft failure, and the player is not asked to replay it. This
   * is where the game teaches that a number it read out loud is the whole
   * outcome.
   */
  epilogue: {
    [MissionOutcome.Complete]:
      'Fourteen out. Nothing about this is finished, and the court has no part in the rest of it. The record is closed. The court adjourns.',
    // The rows name the survivor; the court's one partial reading fits either (§8).
    [MissionOutcome.Partial]:
      'One tender is through. The rest are in the record. The count will be read in this chamber when there is a chamber, and until then it stands as read.',
    [MissionOutcome.Lost]:
      'The gate is closed. Fourteen are behind it. The record will be read, and then the court will adjourn, and this court will not open again.',
  },
};
