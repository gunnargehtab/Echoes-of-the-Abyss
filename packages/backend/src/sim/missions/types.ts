/**
 * The authored mission format — docs/campaign.md, docs/mission-sorrowgate.md.
 *
 * Authored, never generated, in the idiom `sim/maps/types.ts` argues for: a data
 * literal with no logic, no loader and no schema validator, so a mistyped tag or
 * a beat that names a hull nobody placed fails at `npm run type-check` rather
 * than half way through a match.
 *
 * A table, not a language. Ten predicates, twelve beat kinds, no expressions and
 * no variables. `sim/maps/types.ts` makes this argument about region shapes and
 * it holds harder here: a mission scripting language would be more expressive
 * than anything in `docs/` actually asks for, and the second mission is the
 * right time to find out what the first one was missing.
 *
 * **One beat may be fired by a condition rather than by a tick** — the row
 * docs/mission-aptitude.md §13 asks for, and the sentence that used to read
 * "no conditions" here. It is emphatically still not a language: a conditional
 * beat carries a `MissionPredicate` chosen from the same eight rows an
 * objective draws on, and there is nowhere to write an expression over them.
 * See `MissionConditionalBeat`.
 */

import type {
  AbilityLock,
  Biome,
  ComplaintLevel,
  EconomyAccount,
  Faction,
  FaunaSpecies,
  MissionHeader,
  MissionMarker,
  MissionOutcome,
  MissionSpeaker,
  MissionVoice,
  ObjectiveStatus,
  ResolutionTier,
  SpentGloss,
  StructureKind,
  UnitKind,
} from '@echoes/shared';

/**
 * A mission-local name for a hull, a structure or a creature.
 *
 * Never an entity id. bitecs ids come from a process-global counter and are
 * recycled, so a literal that named one would address a different entity on the
 * second match in the same process — see `match.ts`'s note on stale eid handles.
 */
export type MissionTag = string;

/**
 * What one of the player's own hulls is *for*, in this mission.
 *
 * Roles exist so an objective can count hulls without naming them: predicates
 * address a role, and a role is only ever assigned to a unit of the player's
 * own party. That is the whole information-safety story, and it is a property
 * of the type rather than of anybody's discipline.
 *
 * **Authored per mission, not enumerated here** — the finding all three
 * campaign documents reach from their own directions, and the one
 * docs/mission-attendance.md §13 states outright: `MissionRole` was
 * Sorrowgate's two words, the Ledger's column needed a third for the hull its
 * outcome ladder is keyed on, and a *shift* of listeners is none of them. A
 * fixed union would have every future mission widening a type in shared to say
 * what its own people are called.
 *
 * What the union used to buy — a typo failing the build — is bought instead by
 * `missions.test.ts`, which holds every role a mission *names* to being a role
 * that mission *assigns*. That is the stronger check: the union never noticed a
 * mission counting tenders it had not placed, and this does.
 *
 * Two roles are load-bearing beyond counting, and both are authored rather than
 * assumed: `tender` is what the escort hold binds (see `escortRadiusM`), and
 * `silenceRole` names the set the silence ledger measures.
 */
export type MissionRole = string;

/**
 * A named rectangle. Rectangles only, because every place a mission needs to
 * name is a chamber, a concourse or a lane. A map's regions may also be
 * ellipses and polygons (#1106); no mission has yet asked for one.
 */
export interface MissionRegion {
  id: string;
  x: number;
  y: number;
  widthM: number;
  heightM: number;
  /**
   * Pressure Rating every hull standing in this rectangle operates at, over
   * its own — the manufactured habitable zone of docs/mission-deep-furrow.md
   * §4, and the one thing the Commune's answer to depth is
   * (docs/systems-depth.md §3: "they don't survive the deep, they change it").
   *
   * A property of the **water**, so it grants to anything with a hull in it
   * rather than to a party: a furrow the Commune sowed is habitable for
   * whoever sails into it, which is the provocation the mission is about.
   * Omitted is no grant, which is every rectangle in every other mission.
   *
   * Resolved against the Sounding Spire's grant as a **max, never a sum**
   * (`aurasSystem`): a hull standing in a sown furrow under a Spire has
   * rented one band, not two, and the arithmetic that decides whether water
   * is lethal is not somewhere two authored features can quietly add up.
   *
   * Authored here for ground that is sown before the mission opens. Ground
   * sown *during* one is the `ground` beat's own field, so a mission can turn
   * a grant on at a tick without repainting the water it stands in.
   */
  pressureBonus?: number;
  note: string;
}

export interface MissionUnit {
  tag: MissionTag;
  kind: UnitKind;
  x: number;
  y: number;
  depthM: number;
  /**
   * Player-owned hulls only. Objective predicates address roles, never tags,
   * so giving a scripted hull a role would put another party inside a counter
   * the player is shown.
   */
  role?: MissionRole;
  /**
   * Spawned with live fire control. Absent is Sorrowgate's default — every
   * hull weapons-cold — because hostility is `Owner.slot` and a mission that
   * parks parties around one exchange cannot have them opening fire on tick
   * zero. A mission arms a hull only where its document arms it: the writ of
   * docs/mission-asset-recovery.md §3 fields "enough gun to finish what
   * commits", and that is the first sentence in the campaign that needs this
   * flag to be true.
   */
  armed?: true;
  /**
   * Pressure Rating after refit, overriding the roster's.
   *
   * A refit is a mission fact and never a roster fact: the hull in `units.ts`
   * is what everybody else fields, and a court that re-rated four scouts has
   * not changed the Light Scout (docs/mission-sorrowgate.md §3).
   */
  pressureRating?: number;
  /**
   * A Harvester hull refitted to carry rather than dredge: spawned without the
   * harvest loop, so it takes no harvest order and no throttle, and the shell
   * offers neither. A mission fact, like a refit, and never a roster one: Shift
   * Change's crew barges are "Harvester hull, dredge struck, berths rigged"
   * (docs/mission-shift-change.md §3), and a barge that mines is a hull the
   * watches are not on (#1283).
   */
  dredgeStruck?: true;
  /** Held by the runtime until this tick, whatever the player orders. */
  releaseTick?: number;
  /**
   * The place its bow is on as it is seated; absent, it lies east, as every hull is built. A Knight is
   * loud over the bow (docs/systems-echo.md §8), so a seat that says nothing of it says something:
   * Nineteen's six lay bow-on to the watch, and its record was spent at 01:00 with no order given
   * (docs/mission-nineteen.md §11, #2668).
   */
  facing?: { x: number; y: number };
  /**
   * How many people are aboard, read out at the close. "Nine are out." The runtime reads
   * it where the mission authors a `headcount`; everywhere else the mission's own words
   * carry the number.
   */
  souls?: number;
  /**
   * The hull's name in the campaign's roster, stable across the missions that
   * field it — docs/campaign.md §7 row 3, and the row docs/mission-nineteen.md
   * §13 carries. A spent set is keyed on it and on nothing else.
   *
   * Not the tag, because a tag is per-mission: Nineteen seats `the-first`,
   * Conclave seats `first`, The Three seats `ear-first`, and the document
   * says all three are the same Corvette. Never an entity id, for `MissionTag`'s
   * reason and one more — an id is recycled inside one process, and this name
   * has to survive a browser, a reload and a week.
   *
   * Player-party hulls only, and `missions.test.ts` holds the literal to it: a
   * spent set is the client's own memory of what its own force lost, and a
   * cadre id on a scripted hull would give another party's roster a name the
   * record could carry. Absent means this hull is nobody's to spend and
   * nobody's to have spent — Sull's own hull, every Chorister, the watch.
   */
  cadre?: string;
  /**
   * The name the selection card prints for this hull — docs/ui-ux.md §9,
   * "The card names a mission's hull" — for a hull with no `cadre`. A hull
   * with one takes its cadre's name from `CADRE_CALLSIGNS` and authors none,
   * so the First reads *The First* in every mission that seats her.
   *
   * Player-party hulls only, for `role`'s reason, and `missions.test.ts` holds
   * the literal to it. A mission authors one when a gloss must point at one
   * hull among several of its class, and then names the class's others too:
   * Tend's gift rides one Harvester of three, and its jellies one Light Scout
   * of two, so all five are named. Or it names the one hull every order is
   * about: Baffle's Plant, and Tolerance's Casting Barge. Absent, a hull with
   * no cadre reads its class alone.
   */
  callsign?: string;
  note: string;
}

export interface MissionStructure {
  tag: MissionTag;
  kind: StructureKind;
  x: number;
  y: number;
  depthM: number;
  /**
   * It lends its ears and has none of its own, where the document counts what a *hull* heard.
   * `attend` asks what the player's slot resolved, and a dome is on that slot: Attendance's
   * entered five of the nine with every hull at the map's edge, and its watch could not be lost
   * (docs/mission-attendance.md §5, §6, #2612).
   */
  deaf?: true;
  note: string;
}

/**
 * A placed, unowned periodic sound source — the taps of
 * docs/mission-asset-recovery.md §6: audible, locatable, not a unit.
 *
 * Authored on a party for its slot, which is what routes it through the Echo
 * Layer's per-observer resolution like everything else — and *never* on the
 * player's party, whose own slot could then not hear it (`missions.test.ts`
 * holds the literal to that). Its classification names nothing: a Tier-3
 * contact on the taps carries position and depth, no kind and no faction,
 * because the entity behind it is none of the things classification can name.
 * One that a marker calls its own (`AuthoredMarker.sound`) reads as that place.
 *
 * The pattern is ticks, like every beat time: `sig` for `onTicks` at the top
 * of every `periodTicks`, forever — until silenced, or until the authored hp
 * runs out, because the chamber can be lost and §8 prices exactly that.
 */
export interface MissionEmitter {
  tag: MissionTag;
  /**
   * What the sound reads as once it is classified, for one that is a thing of its own and the
   * voice of no place a marker names: Item Nine's nine items (docs/mission-item-nine.md §6,
   * #2585). A sound of the player's own navy only, for `AuthoredMarker.sound`'s reason.
   */
  called?: string;
  x: number;
  y: number;
  depthM: number;
  /** Loudness through each strike window. */
  sig: number;
  /** Ticks from one strike window's start to the next. */
  periodTicks: number;
  /** Ticks of each period the emitter is loud. */
  onTicks: number;
  /** Authored durability. */
  hp: number;
  /**
   * The lift whose rigging stops this emitter, by lift id — §6's own coupling:
   * "When Lift Three rigs the chamber, the taps stop." Absent means no lift
   * ever silences it.
   */
  silencedByLift?: string;
  /**
   * The objective whose being met stops this emitter, by id — a sealed aperture goes
   * quiet, and the one written down does not (docs/mission-tolerance.md §5, #2576).
   */
  silencedByObjective?: string;
  /**
   * The window this emitter sounds in, in ticks. Absent at either end is
   * unbounded, which is the taps: periodic from tick zero forever.
   *
   * docs/mission-attendance.md §13 names the gap this closes — an emitter that
   * is periodic from tick zero is right for struck iron and wrong for nine
   * one-shot arrivals, which would otherwise all sound at 00:00. A window and
   * a pattern compose: the pattern says what the sound does while it is
   * sounding, the window says when that is. An arrival is the degenerate case
   * where they are the same length, so it is simply on for its twenty seconds.
   */
  fromTick?: number;
  untilTick?: number;
  /**
   * The two readings the close may enter for this emitter, when it is one the
   * mission asks the player to attend (`attend`).
   *
   * Authored per emitter rather than templated, because docs/campaign.md §10's
   * rule about objective text holds for a transcript too: a line assembled
   * from a number and a noun is a sentence no faction speaks. §13 asks for
   * "an epilogue that assembles rather than one that is chosen", and this is
   * what it assembles from — nine authored pairs, of which the close picks
   * one each, in authored order.
   */
  reading?: { entered: string; gap: string };
  note: string;
}

/** A marker as the literal writes it: the wire's own, and what only the server reads. */
export interface AuthoredMarker extends Omit<MissionMarker, 'taker'> {
  /**
   * The emitter that is this place's own voice, by tag — Baffle's yard is heard
   * by its failing plant (docs/ui-ux.md §10.5, #2567). Classified, the contact
   * reads as the marker's `name` and is no target for a click. Only a sound of
   * the player's own navy (`missions.test.ts`): naming another navy's would
   * tell the player whose it is, which its tier does not.
   */
  sound?: MissionTag;
}

export interface MissionParty {
  /**
   * `Owner.slot`. The player's is `MissionDefinition.playerSlot`; the rest are
   * scripted and are never seated in `Match.slots`, because the Echo Layer
   * resolves listeners and pingers by `Owner.slot` rather than by the seated
   * list. Always below `MAX_SLOTS` and never `DRIFT_SLOT`, which belongs to the
   * Drift and would hand a delegation to the fauna system.
   */
  slot: number;
  faction: Faction;
  units: readonly MissionUnit[];
  structures?: readonly MissionStructure[];
  /** Placed periodic sound sources — see `MissionEmitter`. Omitted is none. */
  emitters?: readonly MissionEmitter[];
  /**
   * A party the document says is never fought (docs/systems-combat.md §4,
   * #1239). Hostility is `Owner.slot`, so without it a player's idle guns
   * auto-acquire the party like any other slot and end it with no order
   * given. Spared, no gun volunteers for it or from it and no deck launches
   * at it or from it; an ordered attack still lands, and the first blow
   * somebody fires wakes the whole party (`wakeSpared`). Omitted is fair game.
   */
  spared?: true;
  note: string;
}

/**
 * Every predicate is a query over the OBSERVER'S OWN force.
 *
 * There is no `party`, `slot` or `group` field anywhere in this union, and
 * there is no second snapshot in scope where one is evaluated. "Three of five
 * hostiles remaining" is therefore not merely discouraged — it is not
 * expressible, and the leak audit is a property of the type rather than a
 * review habit somebody has to keep.
 */
export type MissionPredicate =
  /**
   * `loaded` counts only hulls carrying a completed lift (see `MissionLift`),
   * so "three lifts reach the Rail Head" cannot be met by three empty barges
   * driven through the gate. A lift id instead of `true` counts only the hull
   * carrying *that* load — Tend's third tender brings a share load home and
   * then carries the gift, and "the gift reached the landing" is a fact about
   * the load, not about the hull being loaded at all. Several ids count the
   * hulls carrying any of those loads: that tender home with only the bread
   * is no share load, and under `true` it was one (#2587). Own-force information
   * either way: a lift id is authored mission data naming an authored load on
   * a player-party hull, never an identity the wall protects. `callsign`
   * narrows a role to the named hull on the player's own selection card.
   */
  | {
      kind: 'extract';
      role: MissionRole;
      region: string;
      count: number;
      loaded?: true | string | readonly string[];
      callsign?: string;
      /**
       * Only hulls of this class, where a role holds more than one. A reading that orders the two
       * Submersibles of Shallow's three listeners took the Cruiser for one of them
       * (docs/mission-shallow.md §8, #2626).
       */
      hull?: UnitKind;
      /**
       * Only while the region grants a rating, authored or sown: nobody stands in a furrow that is not
       * one yet (docs/mission-second-seeding.md §8, #2610).
       */
      sown?: true;
      /**
       * And no shallower than this, where being in the place is being down in it: three Corvettes
       * 1,530 m over a furrow were read as having come down (#2622). Omitted asks the plan alone.
       */
      depthM?: number;
      /**
       * Or on its way there by the player's own order. For a reading and never for an objective: a
       * line that goes on asking for a hull already sent has a second one sent after it
       * (docs/mission-conclave-chord.md §12, #2674).
       */
      orBound?: true;
    }
  /**
   * Hulls of a role farther than a ring's radius from its middle: a place they have left. For a
   * reading and not for an objective, since a mission that asks a hull to be gone from somewhere
   * asks it to be somewhere else (docs/mission-item-nine.md §4, #2585).
   */
  | { kind: 'beyond'; role: MissionRole; x: number; y: number; radiusM: number; count: number }
  | { kind: 'survive'; role: MissionRole; count: number; hull?: UnitKind }
  /**
   * How many authored emitters this observer has resolved at Tier 2 or
   * better while they were sounding — the attended count of
   * docs/mission-attendance.md §6.
   *
   * The easy half of Tend's ask, and it is easy for a stated reason: Tend's
   * *filed* is a fact about what a scripted party heard, and this is a fact
   * about what the observer's own force heard. It reports the player's own
   * hearing back to them, so it stays inside the wall the union already
   * enforces — there is still no way here to name a party, and none to ask
   * what anybody else resolved.
   */
  | { kind: 'attend'; count: number }
  /**
   * How many authored soundings this observer's own hulls have completed — the
   * held, aimed twenty seconds of docs/mission-aptitude.md §4.
   *
   * Counted rather than named, so an objective reads "four of six sounded"
   * without saying which six: the formations are authored map data and the
   * hulls are the player's own, so the number is theirs twice over and names
   * nobody else's position. `attend`'s shape, with the argument turned from
   * what the player *heard* to what the player *did*.
   *
   * `of` counts only these, by sounding id: a row's `states` ask whether the near ones are in
   * (docs/mission-aptitude.md §12, #2649). `including` is one the count is not reached without:
   * *four, and its Drone* (§8). Either says no more than the rings on the player's own chart do.
   */
  | { kind: 'sound'; count: number; of?: readonly string[]; including?: string }
  /**
   * The named hull of the player's is holding a tone, or is at the work it is there for; and that it
   * is not, with less than `underHp` left to do it with. For a row's `states`, by what the hull is
   * doing and not by where it lies: a silent hull in the ring sows nothing
   * (docs/mission-deep-furrow.md §8, #2600). Both are on the hull's own card.
   */
  | { kind: 'working'; callsign: string }
  | { kind: 'worn'; callsign: string; underHp: number }
  /**
   * How many rows of the walk have turned — docs/mission-convocation.md §4.
   *
   * `sound`'s shape with the set turned into a sequence, and it is inside the
   * wall for `sound`'s reasons doubled: the rows are authored map data, the
   * hulls that hold them are the player's own, and the number is a count of
   * how far the plateau's own question has got. It names no party and no
   * position.
   *
   * **The one thing this predicate carries that no predicate before it did:
   * it can go down.** A walk that stalls for its authored patience returns
   * altered and the circuit restarts (`MissionWalk.stallTicks`), so "four of
   * seven" becomes "none of seven" and the player is told by five bells rather
   * than by a number. Every other counter in this union is monotone or
   * explicitly a floor; this is the first mechanic in the game that takes
   * progress back, and it changes what a predicate *means* — which is why
   * docs/mission-convocation.md §13 lists the restart as its own row.
   *
   * The status it feeds is not thereby un-monotone: `deriveObjectives` latches
   * Met and the walk is only ever met at the full count, so a restart moves
   * the counter and never a status.
   */
  | { kind: 'walk'; count: number }
  /**
   * Every hull of a role at or under a ceiling, now; with no role, every hull the player has.
   *
   * `during` is when the rule binds, for a mission whose quiet is asked for while something
   * listens (docs/mission-tend.md §6, #2587). Outside those passes a loud hull breaks nothing,
   * and once the last is over the row claims nothing either way: what it was for is somebody
   * else's hearing, and the close reads that (`MissionSweep.rowId`).
   */
  | { kind: 'quiet'; role?: MissionRole; ceilingSig: number; during?: readonly MissionPass[] }
  | { kind: 'endure'; ticks: number }
  /**
   * Ticks the observer's own force has stood at `tier` or better in somebody
   * else's ears — the tolerance of docs/mission-aptitude.md §5, and the exact
   * mirror of `attend`: that one tallies what the player resolved, this one
   * tallies what was resolved *of* the player.
   *
   * Read off `EchoSnapshot.exposure`, which docs/systems-echo.md §9 argues at
   * length is safe to send because it is resolved information about the
   * player's own hulls and says nothing about who holds the resolution or
   * where they are. So this stays inside the wall the union already enforces —
   * there is still no way here to name the listener, and none to ask what it
   * can see.
   *
   * **Cumulative, not continuous.** Six seconds heard five times is the same
   * thirty as thirty seconds heard once, "because the Consortium's procedure
   * is cumulative: the log is added up at the end of a shift, not watched".
   *
   * **`isMet` here means the party has been heard**, which is the one place in
   * this union where meeting a predicate is not good news. §5 is emphatic that
   * exhausting the tolerance is *not* a mission failure — a partial outcome is
   * an outcome — so what an author hangs off it is a reading, and the beat that
   * fires on it is its own row of §13.
   *
   * The tier is authored rather than fixed at Classification so the union
   * states §5's rule instead of assuming it, the same way `quiet` carries its
   * own `ceilingSig`. Stored in ticks, spoken in seconds: §12's chapter says
   * "Eleven seconds of thirty are entered", and `view.ts` does that arithmetic
   * so no mission literal has to do it in its `text`.
   *
   * `hulls` counts the observer's hulls and leaves their buildings out (docs/mission-in-writing.md
   * §8, #2604). Three Spore Veils hum where they stand, so a count of the whole force was spent in
   * the first thirty seconds by a plateau that had given no order.
   */
  | { kind: 'tolerance'; ticks: number; tier: ResolutionTier; hulls?: true }
  /**
   * What the observer's own economy has banked in one named account — the
   * shift's number of docs/mission-shift-change.md §8 (Nodules), and the band
   * of docs/mission-intake.md §8 (Biomass). The union's one economic row.
   *
   * A query over the observer's own stockpile: the figure the server already
   * answers affordability from, and the one the player's own HUD carries. It
   * reports the player's economy back to them, so it stays inside the wall the
   * union already enforces — there is still no way here to name a party, and
   * none to ask what anybody else has banked.
   *
   * Generalised over the economy record's three accounts rather than grown a
   * `biomass` sibling (docs/mission-intake.md §13): a sibling would be the
   * second of three near-identical rows, and the third is already visible in
   * the Knights' campaign. It keys on the economy record, not `ResourceKind`,
   * because that enum names field nodes and Biomass has no node — it is paid
   * on a kill.
   *
   * Monotone in practice on the missions that author it — nothing is buildable
   * on a field under works order, so banked is delivered — but stated as a
   * floor either way: the count is met from the tick the stockpile reaches the
   * figure, and a mission that let the player spend below it afterwards would
   * be a mission whose document said so.
   */
  | { kind: 'deliver'; account: EconomyAccount; amount: number }
  /**
   * How many of a named structure kind the observer has *raised* and
   * completed — the union's tenth row, and the one docs/mission-standing-wave.md
   * §13 shipped ahead of: "a corridor stands at the close" was not writable
   * until a predicate could ask whether a structure stands.
   *
   * It passes the wall test on `deliver`'s argument. A query over the
   * observer's own force — `own.structures`, which is the same list their own
   * HUD draws — naming an authored structure kind rather than a party, and
   * there is still no way here to name a slot or to ask what anybody else has
   * raised. A construction site does not count: the Order's first 750 is
   * spent at placement and the node exists at commission.
   *
   * `paired` counts only nodes holding an interval — two Sounding Spires that
   * `standingWaveSystem` paired, which is the pairing pass's output rather
   * than a structure query, and the reason the flag exists (§13: "the count
   * the objective wants is *paired* nodes"). A corridor is two paired nodes,
   * so "a corridor stands" is `count: 2, paired: true`. `detuned` narrows
   * further to paired nodes under `STANDING_WAVE.DETUNE_HP_FRACTION` of their
   * hull — §8's second warning, "the interval is sour" — and reads as
   * own-force information for the reason `survive` does: the hp of the
   * player's own structures is already on their own snapshot. Both flags are
   * the player's own nodes and nobody else's line.
   *
   * Monotone in neither direction and not made so: a node can fall, and the
   * status an objective derives from it is latched by `deriveObjectives`
   * unless the objective is authored `standing`.
   *
   * `rising` counts a site as well, and `region` only what was raised there. Both are for a row's
   * `states`: *both are on their way up, so come home now* is said while there is time to
   * (docs/mission-standing-wave.md §12, #2657), and a promise meets no row. `by` leaves out a site
   * that will not stand by that tick: a third placed after 15:30 was promised the count.
   */
  | {
      kind: 'build';
      structure: StructureKind;
      count: number;
      paired?: true;
      detuned?: true;
      rising?: true;
      by?: number;
      region?: string;
    };

/**
 * The three accounts of the per-player economy record — `world.ts`'
 * `PlayerEconomy` and, on the wire, the same three fields of `EchoSnapshot`.
 * Named so a mission literal that misspells one fails `type-check` rather
 * than half way through a match, per the format's standing rule.
 *
 * Shared's definition, re-exported: a price is written in the same three
 * accounts (economy.ts), and a second list of them here would eventually
 * disagree with the first.
 */
export type { EconomyAccount };

/**
 * A load — the hold-and-cut lift of docs/mission-asset-recovery.md §8, and, with
 * the cut time at zero, the gift run of docs/mission-tend.md §13. One mechanism,
 * two missions, which is why it is a table row rather than anything richer.
 *
 * The assigned hull rigs the load by holding inside `region` while the cut runs:
 * `cutTicks` of presence, at `cutSig` — the barge's SIG floored at the authored
 * figure the whole time, because a cut is Overburden's work at Overburden's
 * loudness (docs/economy.md §3) and there is no quiet way to do a salvage.
 * Progress pauses while the hull is elsewhere and resumes when it returns; a
 * cut is work done to rock, and leaving does not undo it. Once rigged, the load
 * rides its hull — delivery is the `extract` predicate's `loaded` flag — and a
 * carrier that dies takes its load down with it, which is what makes "machinery
 * lost" a result rather than a retry.
 *
 * Deliberately not the harvest loop: that knows the loudness but is welded to
 * resource fields these maps do not carry (docs/mission-asset-recovery.md §13).
 */
export interface MissionLift {
  id: string;
  /**
   * The hull that rigs and carries it. Player-party hulls only, for the roles'
   * reason: the loaded set feeds a predicate the player is shown, so a lift on
   * a scripted hull would put another party inside a counter. `missions.test.ts`
   * holds the literal to it.
   */
  tag: MissionTag;
  /** Where the cut runs — and, at cut time zero, simply where the load waits. */
  region: string;
  /** Ticks of held presence before the load is rigged. 0 loads on arrival. */
  cutTicks: number;
  /** The stated loudness while the cut runs. A floor, never a replacement. */
  cutSig: number;
  /**
   * What the hull's card and its row say of it while it runs and once it is done, off the
   * mission's §12 table (docs/ui-ux.md §10.5, #2587). Absent, *Loading* and *Loaded*.
   */
  doing?: string;
  done?: string;
  note: string;
}

/**
 * A sounding — docs/mission-aptitude.md §4: a formation read by hand, "taken
 * from within 400 m of a formation, bow on it, held for twenty seconds at SIG
 * 80", because a hull taking a sounding is doing the Sounding Spire's job
 * itself.
 *
 * `MissionLift`'s hold-and-cut **with a bearing added** (§13), which is why it
 * is a second table row rather than a flag on the first: a point and a radius
 * instead of a region, a facing requirement instead of none, and a hold that
 * resets instead of pausing (`accrueSounding`). Everything the two do share —
 * held presence, an authored SIG floor, silence stopping the work — they share
 * by doing the same thing, not by being the same row.
 *
 * The numbers live here, in the mission literal, exactly as `cutTicks` and
 * `cutSig` do. 400 m, twenty seconds and SIG 80 are what the Aptitude literal
 * will carry when it is written; they are not `constants.ts` entries, because
 * they are one mission's authored figures rather than a rule of the world.
 */
export interface MissionSounding {
  id: string;
  /**
   * The hull that takes it. Player-party hulls only, for `MissionLift`'s
   * reason: the completed count feeds a predicate the player is shown, so a
   * sounding on a scripted hull would put another party inside a counter.
   * `missions.test.ts` holds the literal to it.
   */
  tag: MissionTag;
  /**
   * The formation, as a point on the cell grid rather than a region.
   *
   * A region would be the wrong shape twice over: the radius is measured from
   * the thing being sounded, and the bearing has to be taken *to* somewhere.
   */
  x: number;
  y: number;
  /** How close the hull must be to read it. §4 authors 400 m. */
  radiusM: number;
  /** Ticks of held, bow-on presence. §4 authors twenty seconds. */
  holdTicks: number;
  /** The stated loudness while the hold runs. A floor, never a replacement. */
  sig: number;
  /**
   * How deep it lies, for a place a hull has to be down with: `radiusM` is then measured
   * through the water and not over the chart (docs/mission-prospect.md §6, #2581). Absent,
   * the reach is asked in plan and the hull's depth is not.
   */
  depthM?: number;
  /**
   * The marker that rings it for the hull that takes it, while it is still to be taken.
   * Per sounding, for `MissionWalkRow.markerId`'s reason: the objective that counts them
   * points at one place, and they are several.
   *
   * Round the place, at its own reach. Or a stand: a ring inside that reach where the hull is to
   * lie, with its bow on the place, for one that may not be gone up to. Nineteen's graves lie under
   * walls that take a hull at 550 m, and its rings down the middle of the trench
   * (docs/mission-nineteen.md §6, #2668).
   */
  markerId?: string;
  /**
   * The work it is, where that is not a tone: *sowing* (docs/mission-deep-furrow.md §4, #2600). One
   * word, in the running form, for the card, the hint and the meter to say.
   */
  doing?: string;
  /**
   * The region its hull has to be in before the ring is offered as its own. Deep Furrow's sower is
   * sent to the garden first, and a click in the furrow's ring from the Foot is what killed it.
   * Omitted offers it from the first pass.
   */
  readyIn?: string;
  note: string;
}

/**
 * A row of the walk — docs/mission-convocation.md §4, and the mechanism the
 * mission is named for: "A row **turns** when a live Commune hull has held
 * inside its 400 m for sixty seconds *and* the row's water has stayed under
 * the ceiling for all of it."
 *
 * `MissionSounding`'s shape with the bearing taken away and three things put
 * in its place, which is why it is a fourth table row rather than a flag on the
 * third:
 *
 * - **An order.** Soundings are a set and the player picks the order; a walk is
 *   a sequence and the plateau does. Only `MissionWalk.rows[current]` is live.
 * - **A ceiling on the row's own water rather than a floor on the hull's SIG.**
 *   A lift and a sounding *make* noise at an authored figure; a row *admits*
 *   noise up to one. §4's whole argument is in that inversion — 26 sits two
 *   above a moving tender's 18 and two below a Corvette's 28, so the guns
 *   cannot stand where the question is.
 * - **A stall.** A hull that is not the plateau's, inside the radius, and the
 *   row does not turn while it is there.
 */
export interface MissionWalkRow {
  id: string;
  /** The row, as a point on the cell grid — `MissionSounding`'s reason. */
  x: number;
  y: number;
  /** How close a hull must be to hold it. §11 authors 400 m for every row. */
  radiusM: number;
  /**
   * The marker the panel sends the camera to while this row is the live one.
   *
   * Named per row rather than per objective, because the walk *moves* and an
   * objective's single `markerId` cannot. `projectMissionView` ships only the
   * live row's marker, which is the same withholding `revealAtTick` performs
   * on the rest: the plateau knows where its own question is, and shipping all
   * seven would put the whole circuit on the wire at 01:00.
   */
  markerId?: string;
  note: string;
}

/**
 * The walk — docs/mission-convocation.md §4, in four movements, of which this
 * type is the first two.
 *
 * **The stall reads another party's position, and that is the one thing in
 * this format that does.** Every predicate in `MissionPredicate` is a query
 * over the observer's own force and cannot be otherwise; this is not a
 * predicate. It is authored map data resolved server-side, and the union's
 * standing rule survives it because of what the player is *shown*: the
 * objective's counter does not advance and its reading is one of the authored
 * `stands` — *another party's hull is in the ring* — never *a Corvette is at
 * 780, 1,410*. No position, no party, no count of anybody else's hulls, and no
 * way for an author to ask for one, because the shape that could ask is a
 * rectangle and a radius the mission wrote down before the match started. It
 * says no more than the player has, or is about to: a row that will not turn
 * round a quiet hull of their own has somebody else's in it, and with no hull of
 * theirs there the walk's own bells would say so ninety seconds later (#2596).
 *
 * docs/mission-convocation.md §13 asks the row that adds this to say so in its
 * comment, because the union has held that line on every previous addition.
 * This is that sentence.
 *
 * **The restart is the first mechanic in this game that takes progress back.**
 * Ninety seconds of continuous stall and the walk returns altered: every row
 * already turned rings once, the circuit restarts at the first row, and
 * everything walked so far is walked again (§4.2). Nothing is lost but the
 * tide, and the tide is the only thing there is.
 */
export interface MissionWalk {
  /** The circuit, in the order it is walked. §11 authors seven. */
  rows: readonly MissionWalkRow[];
  /** Ticks a live row must be held, quiet, before it turns. §4 authors sixty seconds. */
  holdTicks: number;
  /**
   * The loudest the row's own water may be while it turns — measured over the
   * player's own hulls standing inside the radius, and over nothing else.
   *
   * Not `own.peakSig`, for `flightPeakSig`'s reason turned around: the figure
   * §4 argues about is what is *standing on the row*, and a Corvette holding
   * the row next door is exactly the arrangement the mission wants. And not
   * the bells either — a bell ringing on a row is the walk restarting or the
   * plateau convening, neither of which is a hull failing to be quiet.
   */
  ceilingSig: number;
  /** Ticks of continuous stall before the circuit returns altered. §4 authors ninety seconds. */
  stallTicks: number;
  /**
   * The bell at each row — habitats.md §2's "a loud event at a fixed tick",
   * and the only sound this mechanism makes.
   *
   * One authored figure for every ring, because there is only one kind of
   * bell: §4 prices *every bell at once* at SIG 70, which is a statement about
   * how many of them ring rather than about how loud one is. A restart rings
   * the rows already turned; an emergency convocation rings all of them
   * (`MissionCommanderAbility.collapsesWalk`). Same bell, different arithmetic,
   * and the player learns what the sound means the first time it costs them
   * six minutes.
   */
  bell: {
    sig: number;
    /** Ticks one ring sounds for. */
    ticks: number;
    /** The water the bells hang in. One figure for the terrace. */
    depthM: number;
  };
  note: string;
}

/**
 * How the walk stands on this pass, for the row that counts it — docs/mission-convocation.md §12
 * (#2596). `waiting` is the row's own reading; the rest are authored (`MissionObjective.stands`).
 */
export type WalkStand =
  /** Nobody is in the live ring. */
  | 'waiting'
  /** The same, since the walk started over: no row has turned again yet. */
  | 'again'
  | 'turning'
  /** Stalled by a hull of the player's over the ceiling. Told first, as theirs to put right. */
  | 'loud'
  /** Stalled by another party's hull. */
  | 'taken'
  /** Every bell has rung, and each row left turns by itself. */
  | 'rung'
  /** The same with none turning, where a hull of the player's over the ceiling stops one. */
  | 'rungLoud'
  /** And where another party's stops one that a hull of the player's waits in. */
  | 'rungTaken';

/** A reading and the plain line that goes with it. */
export interface RowReading {
  text: string;
  gloss: string;
}

/**
 * One leg of a `transit` beat's route: where the hull is going next, and how
 * many ticks it has to get there. Straight lines between authored points on
 * the cell grid, like every other place a mission names.
 */
export interface MissionLeg {
  x: number;
  y: number;
  /** Ticks from the end of the previous leg — or the beat firing — to arrival. */
  ticks: number;
  /**
   * The depth this leg is walked at, ordered while it is walked; absent keeps
   * the hull's own. A route into water shallower than the depth the hull
   * travels at needs one, because movement refuses a step onto ground above
   * the hull: Standing Wave's column parked at the North Gallery's rim, 100 m
   * short of the region its arrival is read in, until its last leg climbed
   * (#1239).
   */
  depthM?: number;
}

/**
 * A region held by somebody who is not the player, for long enough that the
 * mission says so — docs/mission-convocation.md §8's one failure state.
 *
 * "If a hull of the assertion stands inside the Holdfast for sixty continuous
 * seconds, the plateau is **held**, and the mission is lost." §13 predicts
 * exactly this: "probably nothing new: a hull of a named party standing in a
 * region for a duration is the stall condition of the walk row with the sign
 * flipped, and it should be the same mechanism or the mission has two ways of
 * asking one question." It is the same mechanism — `foreignPresence` answers
 * both — and this row is the sign flip.
 *
 * **How campaign.md §10's telegraph is paid, since a hold has no authored
 * tick.** `missions.test.ts` measures the gap between a mission's last loud
 * beat and its `resolve`, which needs two authored ticks and a hold has one.
 * So the rule is paid by the hold's own duration instead, and the test holds
 * a closing hold to at least `MISSION.FAILURE_TELEGRAPH_S`: a Cruiser at 65
 * SIG standing in the player's home water for sixty seconds is the loudest
 * sixty-second warning this game can produce, and §8 says so in as many words.
 */
export interface MissionHold {
  id: string;
  /** The region. Authored, and named by `regions`. */
  region: string;
  /** Ticks of *continuous* presence. Leaving resets it — a hull that left is not holding. */
  ticks: number;
  /**
   * The objective this fails when it completes. Failed by the same path a
   * beat fails one, so the panel and the close agree.
   */
  objectiveId: string;
  /**
   * Close the mission on the count as it stands — docs/mission-convocation.md
   * §9: "14:00 The Holdfast is held, or it is not. If it is, the mission
   * resolves here." Omitted, the hold fails its objective and the tide still
   * runs its length.
   */
  closes?: true;
  /**
   * What the objective reads while somebody else stands there, beside the clock that ends it
   * (docs/ui-ux.md §10.5, #2596). The row otherwise reads the same on the last second of a lost
   * day as on any other.
   */
  reading: RowReading;
  note: string;
}

/**
 * The commander's one authored act — docs/characters.md's *Commander ability*
 * entries, and the row docs/mission-convocation.md §13 says "this is the first
 * document to need one" of.
 *
 * **Not a `MissionAbility`.** That union is the lock list: seven affordances a
 * mission may withhold. This is the opposite — one thing a mission *grants*
 * that no skirmish has — so it is its own row, and `CommanderAbilityView` is
 * its own wire type for the same reason.
 *
 * **The smallest version, exactly as §13 specifies it**: one authored,
 * once-per-match, player-fired effect with a duration, a radius, a SIG cost and
 * a mission-specific consequence. Nothing here is a language: four numbers, a
 * point, two authored sentences and one flag.
 *
 * The numbers Marr's carries are `COMMANDER_ABILITY`'s rather than this
 * literal's, because docs/characters.md states them as facts about the woman
 * rather than about the tide.
 */
export interface MissionCommanderAbility {
  id: string;
  /** The button's name, in register, shown verbatim. */
  label: string;
  /** One authored line under it — what it does, and what it costs. */
  description: string;
  /**
   * Where the act happens: the radius is measured from here, and this is where
   * the mission hears it.
   *
   * A point rather than a tag, for `MissionSounding`'s reason and one more —
   * the origin is the Holdfast, which is a structure that cannot move, and a
   * tag would make the radius depend on a hull staying alive. §4 measures
   * "within 2,000 m of the Holdfast", and the Holdfast is a place.
   */
  x: number;
  y: number;
  depthM: number;
  radiusM: number;
  /** Ticks the effect runs for. */
  durationTicks: number;
  /**
   * The speed multiplier the player's own hulls inside the radius carry while
   * it runs. 1 is an ability that does not touch speed.
   */
  speedMultiplier: number;
  /**
   * Silent Running's **speed** penalty is lifted while it runs. The SIG floor
   * stays, and §4 states why in a sentence this format should not need to
   * repeat: "A convocation makes the plateau fast; it does not make it
   * inaudible, and an ability that did both would be the one mechanic in this
   * game that is not an argument about sound."
   *
   * For the Commune this is the whole ability. Their silent multiplier is 0.8
   * against everybody else's 0.55, so immunity plus the bonus reads
   * 0.8 → 1.0 → 1.25: fifteen seconds of a hull that moves half again as fast
   * as it was moving *and is still silent*.
   */
  silentRunningImmunity?: true;
  /**
   * What the act broadcasts, from the point above, for its duration. The
   * invoice, and the reason a once-per-match button is a decision rather than
   * a free win.
   */
  sig: number;
  /**
   * The bell's second half — §4: the same act rings every row's bell and turns
   * the remaining rows together, so the circuit runs in one tide instead of
   * several (habitats.md §2).
   *
   * "Build both halves or neither — a Convocation that made hulls fast and did
   * nothing to the vote is a speed buff in a mission about a vote" (§13). The
   * flag is how a mission with no walk declines the second half honestly
   * rather than by accident.
   */
  collapsesWalk?: true;
  /**
   * What is said when it is rung — docs/mission-convocation.md §12's
   * "Tidespeaker Ysolde Marr, if the bell is rung — ~15:30".
   *
   * On the ability rather than in `beats` because the speech is conditional on
   * the player and the beat table is the world's clock. It could not be a
   * `MissionConditionalBeat` either: those key on a `MissionPredicate`, every
   * one of which is a query over the player's *force*, and "the commander rang
   * it" is a query over the commander. The entries ride the same act in authored
   * order, on one tick, so an aside can carry its own speaker attribution.
   */
  lines?: readonly {
    speaker: string;
    text: string;
    voice?: MissionVoice;
    speakerId?: MissionSpeaker;
  }[];
  note: string;
}

export interface MissionObjective {
  id: string;
  /**
   * In-register, authored per mission, shown verbatim. Never templated:
   * docs/campaign.md §10 — "Escort the convoy" is a sentence no faction in this
   * setting speaks.
   */
  text: string;
  /**
   * The same rule as the court states it while the flight is in silence-debt.
   *
   * Two readings of one rule, not two objectives: docs/mission-sorrowgate.md
   * §12 lists both under "Objective readings, in play", and the second one is
   * marked *while in debt*. Absent means the reading does not change.
   */
  debtText?: string;
  /**
   * The plain line shown beside `text`, never instead of it — docs/ui-ux.md
   * §10.5's gloss rule, settled on #720.
   *
   * What the reading is for and what the gloss is for are different jobs, and
   * that is why this is a second field rather than a rewrite of the first. The
   * court states a fact about the room and it functions as an instruction; the
   * gloss says which of the player's own hulls and numbers the fact is about,
   * and where to look. Authored per mission, because a shared string here
   * would have to speak for four registers at once.
   *
   * It names **no key**. The same panel is read on a device with no keyboard,
   * where naming one the player cannot press is the same lie as hiding a key
   * that works (#722), so a gloss points at what is on screen instead.
   */
  gloss?: string;
  /**
   * What stands in for `gloss` when the campaign has already lost hulls this
   * row is about — docs/ui-ux.md §10.5, #2475. The reading in `text` does not
   * change, and neither does the predicate beyond `roster.ts`'s roll call.
   */
  spentGlosses?: readonly SpentGloss[];
  /**
   * One of the rows the panel and the briefing read as one while they hold (`MissionHeader.roll`,
   * #2668): a rule about one hull each. The card lists every one. `'met'` is one that joins it only
   * once it is met, and has a row of its own until then: Conclave's Drone is the voice that its day is
   * lost without (#2674).
   */
  inRoll?: true | 'met';
  /**
   * The gloss for `debtText`, when the debt reading wants its own.
   *
   * `debtText`'s arrangement, one field over, and paired for its reason:
   * docs/mission-sorrowgate.md §12 lists *The flight owes the court a silence*
   * as a reading in its own right, and in debt the plain line has something
   * different to say — what the flight lost and how it gets it back, rather
   * than what the ceiling is. Absent falls back to `gloss`, which is the
   * honest default rather than a convenience: `debtText`'s own docblock is
   * that these are two readings of **one rule** and the ask has not changed,
   * so the sentence describing the ask still describes it.
   *
   * `stands` and `states` carry theirs inside each reading.
   */
  debtGloss?: string;
  /**
   * The same rule as the plateau states it while the walk stands some other way than waiting —
   * docs/mission-convocation.md §12 lists them under "Objective readings, in play" (#2596).
   *
   * `debtText`'s arrangement, with the condition moved from the silence ledger to the walk, and
   * its clock beside it: a turning row's, or the one that ends in the walk starting over. Until
   * #2596 there was one, for a stall, and it said neither why nor for how long. A player's own
   * guard, a stranger on the row and a row that was turning all along looked the same.
   *
   * `taken` names nobody. `MissionWalk` says why it may be said at all.
   */
  stands?: Readonly<Record<Exclude<WalkStand, 'waiting'>, RowReading>>;
  /**
   * The objective that has to be met before this one counts, by id. The seventh row hands the
   * count to the edge (docs/mission-convocation.md §4): a watch hull already standing there has
   * read nothing yet, and reads it as the walk closes (#2596).
   */
  after?: string;
  /**
   * A tolerance this mission's document reads as a fact rather than a budget
   * (#1883): Item Nine's choice, and the counts on the rim that fill by design.
   * The panel counts its seconds and grades nothing.
   *
   * Or an `extract` that files a choice the mission takes no side on: Intake's finding, which read
   * `OPEN` until a hull was sent and `MET` after, as an order does (docs/mission-intake.md §5,
   * #2616). It has no counter, for one of one is a goal. On no other predicate.
   */
  record?: true;
  initial: ObjectiveStatus;
  predicate: MissionPredicate;
  /**
   * Not shown until this tick.
   *
   * An objective the player has not been given yet is an absence rather than a
   * status, which is why `ObjectiveStatus` has no hidden member: a status is
   * what the court says about a rule, and the court has not said anything about
   * Tender Two before Tender Two is loaded.
   */
  revealAtTick?: number;
  /**
   * Read only from this tick, in a row the player has before it. What a hull does sooner is not
   * counted, and the row's counter says who is in place. Conclave's voices are stood in the
   * interval, and for thirteen minutes and a half of fourteen no row had said that they would be
   * (docs/mission-conclave-chord.md §8, #2674).
   */
  countsFromTick?: number;
  /**
   * Shown once that row is met, by id, and not by the clock: the way home, which the recall brings
   * with it and no hour does (docs/mission-aptitude.md §5, #2649). `revealAtTick`'s rules are its
   * own: an absence and no status till then, and nothing of it on the wire. Only a row that latches
   * can show another for good.
   */
  revealedBy?: string;
  markerId?: string;
  /**
   * The row's second place: on the way to `markerId`, or its other half —
   * `ObjectiveView.viaMarkerId`. Shipped
   * under the same rule as `markerId`: only once this objective is revealed.
   */
  viaMarkerId?: string;
  /** Met means the mission is complete outright, not merely progressed. */
  terminal?: boolean;
  /** Only for irreplaceable own hulls. A temporary movement hold is not a loss. */
  requiresAlive?: {
    minimums: readonly { role: MissionRole; count: number }[];
    /** The one hull it cannot do without, where a role holds others beside it: the sower. */
    tags?: readonly MissionTag[];
    text: string;
    gloss: string;
  };
  /**
   * Re-derived on every pass rather than latched — a sentence about now, in
   * the author's judgement rather than the predicate's.
   *
   * `isStanding` makes `quiet` and `survive` standing because those shapes
   * always are. `extract` is not, and mostly should not be: a tender that
   * reached the Concourse reached it. docs/mission-standing-wave.md §8 is the
   * row that needed the author's say: "all six hulls are in the North Gallery
   * at the close" is measured at the close, and the six are *seated* in the
   * Gallery at 00:00 — latched, the withdrawal would read met before anybody
   * had left and the corridor's closing would end the mission with the works
   * still standing in it. Standing, it is met while they are north and not
   * otherwise, which is what the sentence says.
   */
  standing?: true;
  /**
   * Who is there when the count is read, in a mission whose count waits (`lastCall`, #2591), and
   * until then who is there now: `MET` while enough are, and `OPEN` again if one leaves. Latched,
   * a column called back out of the gate in the minute the count waited was still read as home. Or
   * what stands: a line that had fallen was read as closed (docs/mission-standing-wave.md §8, #2657).
   */
  counted?: true;
  /**
   * The rule's other readings, keyed on the player's own force — the
   * "Objective readings, in play" a document lists that are neither the
   * silence ledger's (`debtText`) nor the walk's (`stands`).
   *
   * The first entry whose predicate holds is shown in place of `text`, judged
   * by the same `isMet` an objective is, so a reading can key on exactly what
   * an objective can and on nothing more: docs/mission-standing-wave.md §12
   * reads *One voice. A voice is not an interval* while one node stands
   * unpaired and *The interval is sour* while a paired node is detuned, and
   * both are `build` predicates over the player's own structures. Authored
   * in the order they should win — the sour reading is listed before the
   * held one, because a held interval that is going flat is going flat.
   *
   * Two readings of one rule, never a second objective: the ask has not
   * changed, which is `debtText`'s argument and holds here unchanged.
   */
  states?: readonly {
    when: MissionPredicate;
    /** And this beside it: the same place asks something else once five are heard (#2626). */
    also?: MissionPredicate;
    /**
     * And not while this holds: nobody is sent down for names it has played, from the Head it has
     * gone back to (docs/mission-nineteen.md §12, #2668). A conditional beat's field, on its terms.
     */
    unless?: MissionPredicate;
    /** Only from this tick: the same place asks something else later in the day (#2600). */
    fromTick?: number;
    /**
     * Only in this part of a cycle: an order that is right for some seconds of every two minutes
     * says *now* in them, and is not left for the player to reckon (docs/mission-aptitude.md §12,
     * #2649).
     */
    during?: MissionCycle;
    /** The row's clock counts down to when one of these next begins, while this reading stands. */
    until?: MissionCycle;
    /**
     * Only once the conditional beats of this `choiceGroup` have fired, and where a tick is named, no
     * sooner than that one. The third asking brings the escort over the strip until its next leg, so
     * the hour it was made at says until when (docs/mission-shallow.md §8, #2626). A beat the player
     * hears: it puts nothing on the row that the water has not said.
     */
    onceFired?: { group: string; notBeforeTick?: number };
    /** And of the row once it has failed, before its `failed`, where two things can lose it (#2657). */
    lost?: true;
    text: string;
    /** The plain line beside this reading, paired as `debtGloss` is (#1883). */
    gloss?: string;
    /**
     * What stands in for it by who the campaign had already lost, on the row's own terms: a hull lost
     * in an earlier run is not lost here (docs/mission-nineteen.md §12, #2566, #2668).
     */
    spentGlosses?: readonly SpentGloss[];
    /**
     * The place on the way while this reading stands, in place of the row's own
     * `viaMarkerId`; absent, this reading has none. Baffle's plant goes to one
     * station, then the next, then the yard (docs/mission-baffle.md §11).
     */
    viaMarkerId?: string;
    /**
     * In place of the row's own `markerId` while this reading stands, where its work has moved on:
     * Trench Awakening's walls, once they are empty (docs/mission-trench-awakening.md §8, #2634).
     * `null` is nowhere, where nobody is left to send: a ring reads as an order, and Shallow's would
     * take the Choristers under the guns in the Submersibles' place (docs/mission-shallow.md §8).
     */
    markerId?: string | null;
    /**
     * Only while this hull is afloat, or one of these: *its guns reach 900 m*, over a sunk convoy
     * (docs/mission-the-dome.md §12, #2618). A beat's field, on its terms. The reading goes the
     * moment the last of them does, and so tells the player: another party's hull, or an animal a
     * beat puts in the water, may be named here only where nothing but the player's own guns will
     * sink it. Trench Awakening's hunt goes from the walls to what the trench brings, as they die
     * (docs/mission-trench-awakening.md §8, #2634). The player's own may always be, as an order to
     * the two Submersibles is (docs/mission-shallow.md §8).
     */
    whileAfloat?: MissionTag | readonly MissionTag[];
    /**
     * And only once this one is gone, or every one of these, on the same terms: that hunt names and
     * rings the one wall that has an animal left, where it had gone on naming both.
     */
    onceGone?: MissionTag | readonly MissionTag[];
    /**
     * Said while the silence ledger runs a debt too, in place of `debtText`. What is owed is a silence,
     * and there is an hour in which the order gives way to another row: the Conclave's column has to be
     * awake on its way, and was put to sleep by who kept both (docs/mission-conclave-attending.md §8).
     */
    inDebt?: true;
    /**
     * Only while a tone of the player's is being held with this many seconds of it left, or fewer.
     * The row's clock is that tone's. Conclave is lost by the first one that is finished
     * (docs/mission-conclave-chord.md §8, #2674); a hull going by a formation holds one for five.
     */
    whileTone?: number;
    /**
     * Only once the row's own count of tones is out of reach, a hull lost that had some still to
     * hold. The row stays open, since what the others play is still counted, and has to say so
     * (docs/mission-nineteen.md §8, #2668).
     */
    onceShort?: true;
  }[];
  /**
   * Its `states` say what to do next, and so nothing once the row is settled, once no order can
   * change the day (`overCall`) or once the mission is read: the row's own reading is back with
   * `MET`, in that last minute and on the result. Omitted, they say how things stand now, whatever
   * the status.
   */
  statesWhileOpen?: true;
  /**
   * The other way a row is past saving: the hull its work needs is afloat and has too little left
   * to do it with (docs/mission-deep-furrow.md §4, #2600). The row fails, under these words while
   * that hull lives and under `requiresAlive`'s once it does not. Author the least that can still
   * do it, for a failure is for good.
   */
  wornOut?: { callsign: string; underHp: number; text: string; gloss: string };
  /**
   * An `attend` row past saving: too few sounds are left to make its count, or nobody to hear them
   * (docs/mission-shallow.md §8, #2626), and it fails under these words. Attendance's *hear all 9*
   * stood open to the end over one that had gone by at 10:00 (docs/mission-attendance.md §12, #2612).
   */
  gapped?: { text: string; gloss: string };
  /**
   * A count of tones nobody afloat can add to any more, short of what it asks: it fails under these
   * words. While somebody can it stays open, and its `states` say that it is short (`onceShort`), for
   * each tone more is counted all the same (docs/mission-nineteen.md §8, #2668).
   */
  playedOut?: RowReading & Pick<MissionObjective, 'spentGlosses'>;
  /**
   * Its words once an `objective` beat has failed it, with every hull it needs still afloat: the
   * Third's recall takes what is not sounded off the chord (docs/mission-aptitude.md §5, #2649).
   */
  failed?: RowReading;
  /**
   * Not counted itself, and its end settles a row that is, so it does not read `OPTIONAL`: the
   * tolerance of docs/mission-aptitude.md §5 (docs/ui-ux.md §10.5, #2649).
   */
  settles?: string;
  /**
   * The two readings the close may enter for this objective — met or unmet at
   * the moment the mission resolves.
   *
   * `MissionEmitter.reading`'s arrangement, extended from emitters to
   * objectives, and for its reason: docs/campaign.md §10's rule about
   * objective text holds for a close too, and a line assembled from a status
   * and a template is a sentence no faction speaks. The runtime appends the
   * picked lines in authored order beneath the outcome's own reading —
   * docs/mission-shift-change.md §8 is the row that needed it: "half the
   * business" is one outcome with two possible columns filled, and a close
   * that could not say which would read a run it did not see.
   */
  reading?: {
    met: string;
    unmet: string;
    /** In place of `met` once the player has fired on a party the mission spares (`firedEpilogue`). */
    metFired?: string;
  };
  /**
   * The terminal objective the outcome ladder is keyed on: unmet, the count
   * reads Lost whatever else came home.
   *
   * docs/mission-asset-recovery.md §8 authors exactly this shape — the Board's
   * three readings hang on Asset 9-06-200, and a run that returned every piece
   * of machinery while the chamber stayed behind is "The number stays", not a
   * partial. Without the flag the runtime's count would read that run as a
   * write-down and the epilogue would state a recovery that did not happen.
   * Sorrowgate authors none: either tender may be the one that gets through,
   * and its count ladder deliberately names no identity.
   */
  keystone?: true;
}

/**
 * A beat. Keyed on simulation tick, never on wall-clock.
 *
 * Beats are authored in ascending `atTick` order and the runtime walks them
 * with a cursor, so the schedule reads down the page as docs/campaign.md's
 * `| Time | Beat |` table reads down its own.
 */
export type MissionBeat = MissionBeatEffect & {
  atTick: number;
  /**
   * The objective that makes this beat untrue once it is met, by id: *the last alarm the
   * section carries*, over a section the player has sealed (docs/mission-tolerance.md §9,
   * #2576). The beat is dropped when its tick comes, not kept for later. A scheduled beat's
   * alone: a conditional one says when it is true already.
   */
  unlessMet?: string;
  /**
   * Dropped the same way once the commander's act is spent: *there's a bell for all of this*, over
   * a bell that has rung (docs/mission-convocation.md §9, #2596).
   */
  unlessSpent?: true;
  /**
   * And once this hull is gone, or every one of these: *the heavy's off the row line*, over a sunk
   * one, *they've been on our rows for eleven minutes*, over nobody, and *somebody take it to the
   * edge*, with nobody left who could.
   */
  whileAfloat?: MissionTag | readonly MissionTag[];
  /** And once the player has fired on a party the mission spares: *nothing will be fired upon*. */
  unlessFired?: true;
  /**
   * Dropped unless the day has cost a hull of this role, lost or struck from the count: *today it
   * cost us people*, over ten tenders afloat with six of them home (docs/mission-thin-water.md §9).
   */
  onceLost?: MissionRole;
  /**
   * Said as the mission is read, when that is before this beat's own tick (`lastCall`, `overCall`,
   * a last row met): the close's own words, which a day read early would leave out
   * (docs/mission-in-writing.md §9, #2604). Only on a `say` at the `resolve`'s tick, and only
   * where the line is true of every day that reads so.
   */
  atClose?: true;
};

/**
 * What a beat *does*, with no statement of when.
 *
 * Split from the time so that a beat fired by a condition and a beat fired by a
 * tick do the same things — docs/mission-aptitude.md §13 asks for "a beat with
 * a predicate instead of an `atTick`", and this is that sentence written as a
 * type: `MissionBeat` is an effect plus a tick, `MissionConditionalBeat` is an
 * effect plus a predicate, and a kind added here is available to both. Two
 * asymmetries are deliberate, each stated where it is spent: a condition cannot
 * fire `resolve`, because campaign.md §10's telegraph is measured between two
 * authored ticks and a condition has none, and only a scheduled beat can be
 * dropped for being untrue by the time it comes (`unlessMet`).
 */
export type MissionBeatEffect =
  | {
      kind: 'move';
      tag: MissionTag;
      x: number;
      y: number;
      depthM?: number;
      /**
       * The region whose hulls this order passes by. Radicals' column is ordered a leg at a time, and
       * a hull the player had brought across early was sent back to the leg its clock had reached
       * (docs/mission-radicals.md §4, #2608).
       */
      unlessIn?: string;
      note: string;
    }
  | { kind: 'ping'; tag: MissionTag; note: string }
  | { kind: 'silent'; tag: MissionTag; active: boolean; note: string }
  | {
      kind: 'creature';
      tag: MissionTag;
      species?: FaunaSpecies;
      spawnAt?: { x: number; y: number; depthM: number };
      /**
       * No gun opens on it of its own accord, as on a party that is `spared`, until one is ordered
       * to or it turns on somebody itself (docs/systems-combat.md §4). On the beat that puts it in
       * the water. Nineteen's walls answer being stood next to, and being shot at: a Corvette at rest
       * 545 m off a coil shot at it unasked, and was dead in 14 s (docs/mission-nineteen.md §4, #2668).
       */
      spared?: true;
      /**
       * Drive the creature here until `untilTick`, re-asserted every Echo tick
       * so the Drift's own escalate/cool bookkeeping cannot quietly undo an
       * authored approach.
       *
       * `depthM` is the depth the transit runs at, held the same way. Absent
       * is the species' working depth, which is what every transit before
       * docs/mission-intake.md wanted: Sorrowgate's colossus crosses a
       * chamber at its own 2,000 m. Intake's crosses a muster floored at
       * 1,900 m through a year holding station at 1,900 m, and a Sounder at
       * its own depth can neither enter that water nor grind a hull a
       * hundred metres above it — the transit's vertical reach is a body,
       * not a column (`fauna.ts`, `transit`). So the document's line has a
       * depth, and the beat says it (§6, §13).
       */
      driveTo: { x: number; y: number; depthM?: number };
      untilTick: number;
      /**
       * True when this beat is the audible precursor a `resolve` beat needs.
       *
       * docs/campaign.md §10: no mission fails on a timer alone, and every
       * failure is something the player can hear coming for at least sixty
       * seconds. The test measures the gap between the last loud beat and the
       * resolve, which is the only way a prose rule of this shape is enforced
       * rather than remembered.
       *
       * On a beat that drives a Sounder it is also heard: the player is sent the
       * answering call on its tick (docs/audio-direction.md §5, #2231).
       */
      loud: boolean;
      note: string;
    }
  | { kind: 'lose'; tag: MissionTag; note: string }
  | { kind: 'release'; tag: MissionTag; note: string }
  /**
   * Strike from the count every hull of a role standing in a region on the
   * tick this fires — docs/mission-thin-water.md §8's closure: "its share of
   * the terminal count fails on the beat" (#1281).
   *
   * The hull is not killed, held or moved. It leaves its role for the rest of
   * the mission, so every predicate keyed on the role stops counting it, and
   * one that reaches the gate afterwards reaches it uncounted. A beat rather
   * than a predicate field because the strike is an event at an authored tick:
   * a hull that leaves the region after it is still struck, and one that
   * enters it after it is not. Own-force state twice over — the role names
   * the player's own hulls and the region is authored map data — so the view
   * may say which hulls were struck without saying anything else.
   */
  | { kind: 'strike'; role: MissionRole; region: string; note: string }
  /**
   * Drive one scripted hull along a route at the route's own pace — the
   * "legs and windows" docs/mission-standing-wave.md §6 authors the column's
   * walk as, and the beat the `move` beat could not be for it.
   *
   * A `move` orders a hull somewhere at the hull's speed and the runtime
   * forgets it; a column that has to take sixteen minutes over four kilometres
   * would be sixteen minutes of `move` beats, and the moment a mission wants
   * that walk *cancelled* — Adze reading a corridor and turning for the Seam
   * (§9) — a schedule cannot be cancelled by a condition, because a schedule
   * is a cursor. So a transit is one beat for the whole route: the runtime
   * re-asserts, on every pass, an order to where the route says the hull
   * should be now, and a second transit for the same tag **replaces** the
   * first outright — the `creature` beat's rule, for its reason. The turn is
   * therefore a conditional transit south, and it cancels the walk north by
   * being the walk now.
   *
   * Each leg is a point and how long the hull takes to reach it from wherever
   * the previous leg ended; the first leg is measured from where the hull is
   * on the tick the beat fires. Durations rather than ticks, so a route reads
   * the same whether the clock or a condition fired it. A hull ordered to a
   * point along a slow leg arrives early and idles, and emits what an idle
   * hull emits — which is the column §6 describes, unhurried and quieter as
   * it comes.
   */
  | {
      kind: 'transit';
      tag: MissionTag;
      legs: readonly MissionLeg[];
      note: string;
    }
  /**
   * Write the ground under a named region (#197), and what the water over it
   * sounds like (#259).
   *
   * The one beat that changes the map rather than what is on it. Authored as a
   * region so it reads like the map literal it is editing, and applied in beat
   * order at the same tick — which is what lets a span be collapsed whole and
   * a passage through it re-cut immediately after, exactly the way
   * `sim/maps/types.ts` lets a tunnel be laid across a plateau.
   *
   * `biome` is the acoustic half of the same beat: a Coral Ruins dome coming
   * down is a change to the water as much as to the geometry
   * (docs/environments.md, *Coral Ruins*), and one beat writes both at one tick
   * rather than two beats racing to the same cells. Every field is optional, so
   * a beat may still collapse a span and say nothing about the water, or turn
   * the water and leave the ground standing.
   *
   * `SOLID` from `sim/terrain.ts` is how rock is spelled.
   */
  | {
      kind: 'ground';
      region: string;
      floorM?: number;
      ceilingM?: number;
      biome?: Biome;
      /**
       * Turn a region's pressure grant on, off, or up, at this tick — see
       * `MissionRegion.pressureBonus`, whose rules this shares entirely.
       *
       * The third thing this beat may write, and the one that changes neither
       * the ground nor the water over it: docs/mission-deep-furrow.md §4 sows
       * a furrow that is *rated* without being repainted, and
       * docs/mission-second-seeding.md needs the same grant on a lip whose
       * biome and floor must not move. So every field here stays optional and
       * a beat carrying only this one is a valid beat.
       *
       * Zero is a real value and removes the grant, which is what a furrow
       * that fails does.
       */
      pressureBonus?: number;
      note: string;
    }
  /**
   * One row of the walk rings — docs/mission-convocation.md §9's 00:00 beat,
   * "the bell, once, rung by Marr", and habitats.md §2's *Convening*: "the
   * loudest deliberate act on a plateau and very nearly the only one… a plateau
   * that convenes has announced to the water that it has stopped working."
   *
   * The one beat kind that makes a sound of its own rather than moving
   * something that makes one, and it exists because the alternative was worse:
   * the convening bell is the same bell the restart and the commander's act
   * ring (`MissionWalk.bell`), and rendering it as a spoken line instead would
   * have the mission's opening event be the only bell on the terrace nobody
   * outside the plateau can hear.
   *
   * One and not all of them. Every row's bell at once is the commander's act,
   * and what that act is worth is that nobody has ever rung it (§4.4); this beat
   * rang all seven until #2464, so the mission opened on it.
   *
   * A row and no figure: a bell belongs to a row, and the walk states how
   * loud one is and how long it sounds. A mission with no walk has no bells,
   * and this beat does nothing there.
   */
  | { kind: 'bell'; row: string; note: string }
  /**
   * The ground complains, at this level until a later beat says otherwise —
   * the wounded dome of docs/mission-sorrowgate.md §8 and the fall of
   * docs/mission-asset-recovery.md §8 (#2232).
   *
   * Sent on the view, voiced by the mix and printed in the orders panel, and
   * nothing more. It is no emitter: the ground is no contact to be plotted, and
   * a placed sound would be one, smoothed flat by the 20 s ghost. So nothing in
   * the water hears it either, and no creature turns on it.
   *
   * `text` is the plain line a muted player gets, from the document's §12.
   */
  | { kind: 'complaint'; level: ComplaintLevel; text: string; note: string }
  | { kind: 'objective'; id: string; status: ObjectiveStatus; note: string }
  /**
   * `voice` is the register the line is spoken in (docs/culture.md §3); absent
   * is the player's own faction's, which is most lines in every mission.
   * Authored on the minority spoken by somebody else — the Consortium
   * surveyor on the Order's works channel, the plateaus' charting pair heard
   * from a Directorate lip — so the mix can hail each in its own material
   * (docs/audio-direction.md §13) rather than in the player's. A speaker that
   * is the mission's own water talking ("The ground", "The turning", "The
   * lattice") carries none and speaks as the player does.
   *
   * `speakerId` is *who* — docs/audio-direction.md §13's cast, keyed on
   * docs/characters.md. Absent is the common case and means the runtime
   * resolves it from the speaker string (`speakerOf`): a string that names one
   * of the cast in its own register is that member, and anything else is the
   * register's chorus. Authored only for a line whose string does not name
   * its speaker — none yet does — and never to contradict the string, which
   * `missions.test.ts` holds.
   */
  | {
      kind: 'say';
      speaker: string;
      text: string;
      voice?: MissionVoice;
      speakerId?: MissionSpeaker;
      /** Earned only when this line fires; carried at the close, never on arrival. */
      scene?: string;
      note: string;
    }
  /**
   * `conclusion` marks a close that is not a failure state: the tide ending,
   * not a timer running out (docs/glossary.md, *Mission Outcome*;
   * docs/mission-tend.md §8 — "Tend cannot be failed"). campaign.md §10's
   * sixty-second telegraph is a rule about failure being audible, and a
   * mission whose only threat is a ledger has no failure to make audible —
   * so `missions.test.ts` exempts a conclusion from the telegraph, and from
   * nothing else.
   */
  | { kind: 'resolve'; conclusion?: true; note: string };

/**
 * A beat fired by a condition rather than by a tick — docs/mission-aptitude.md
 * §13's row, and §5's three consequences: the barge stopping its coring at
 * twenty seconds of tolerance, the recall at thirty, and the column out of the
 * Holding behind it.
 *
 * **A table, not a language** (docs/mission-sorrowgate.md §9). `when` is one
 * `MissionPredicate`, drawn from the same eight rows a `MissionObjective`
 * draws on and evaluated by the same `isMet` — there is no `and`, no `not`, no
 * threshold arithmetic and nowhere to put any. A mission that wants two
 * conditions authors two beats. `tolerance` is the one §5 spends and the
 * mechanism deliberately does not care: anything an objective can be keyed on,
 * a beat can be keyed on.
 *
 * **Fires once, on the first mission tick its predicate is met**, and never
 * again — a beat is an event, and `tolerance` is monotone anyway. A predicate
 * that can stop being true (`isStanding`) does not un-fire the beat it fired,
 * for `deriveObjectives`' reason turned around: an objective's status is a
 * sentence about now, and a beat is a thing that happened.
 *
 * **Authored as a second, short list rather than folded into `beats`.** The
 * beat table is the world's clock: `fireDueBeats` walks it with a cursor under
 * the invariant that it is in ascending `atTick` order, `missions.test.ts`
 * holds every literal to that, and a beat with no tick has no place in that
 * ordering. So the schedule stays a schedule and reads down the page as §9's
 * table does, and the conditional beats sit beside it as what they are — a
 * short list of standing rules, in no order at all, checked every mission tick.
 *
 * **It cannot close a mission**, which is why the effect union is
 * `MissionBeatEffect` minus `resolve` rather than all of it. docs/campaign.md
 * §10 — no mission fails on a timer alone, and every failure is audible for
 * sixty seconds — is enforced in `missions.test.ts` by measuring the gap
 * between the last `loud` beat and the `resolve`, and that measurement needs
 * two authored ticks. A condition-fired close has none: the tick it lands on
 * is a fact about how the player played, so no test could state the lead time
 * and §10 would go back to being remembered rather than enforced. §5 does not
 * ask for one either — exhausting the tolerance turns the mission into an
 * extraction and is emphatically *not* a failure, so the recall is a `say`, an
 * `objective` and a `move`, and the close stays on the clock where §9 puts it.
 *
 * For the same reason there is no `loud` flag here as the `creature` beat
 * carries: `loud` is the left-hand side of that measurement, and a beat with no
 * tick cannot be one. It is also what has a Sounder's beat call the player
 * (docs/audio-direction.md §5), and no conditional beat drives one. The barge falling silent at twenty is
 * still the audible precursor §5 designs — it is simply a precursor to the
 * recall, which is not a close, rather than to a close that this list cannot
 * author.
 */
export type MissionConditionalBeat = Exclude<MissionBeatEffect, { kind: 'resolve' }> & {
  when: MissionPredicate;
  /**
   * The one authored interaction between conditional beats, and the exception
   * to "in no order at all, no interaction between them" above: when any beat
   * in a choice group fires, every *unfired* beat sharing the group is retired
   * on the same pass — never to fire, whatever its predicate later holds.
   * Beats due on the same pass all fire first, so two effects hung on one
   * condition share a group without retiring each other.
   *
   * docs/mission-tolerance.md §6 is the row that needed it: one casting, two
   * apertures, and each delivery retires the other's announcement. Without it,
   * a player who set the casting and then drove the spent barge through the
   * second aperture's water would hear the Chair enter an order nobody gave.
   * Exclusivity is a fact about the choice, so it is authored on the choice
   * rather than guessed at by the runtime.
   */
  choiceGroup?: string;
  /** Not before this tick, whenever its condition is met. Omitted is at once. */
  notBeforeTick?: number;
  /**
   * And not while this holds, for a line its own condition outlives: *one of them does nothing*,
   * over two that came up together and hold (docs/mission-standing-wave.md §12, #2657).
   */
  unless?: MissionPredicate;
  /**
   * Only once a beat of this `choiceGroup` has fired, as a row's `states` have it: with `unless`, for
   * what stood and does not any more (docs/mission-standing-wave.md §8, #2657).
   */
  onceFired?: { group: string };
  /**
   * And only while this hull is afloat, or one of these: whoever speaks is aboard it. Nineteen's Voice
   * had a line of her own at 09:00 over her own wreck (docs/mission-nineteen.md §9, #2668).
   */
  whileAfloat?: MissionTag | readonly MissionTag[];
};

/** A span in which something listens, and what the player is told of it beforehand. */
export interface MissionPass {
  /** When the player is told it is coming, which for a pass nobody announces is when it starts. */
  calledAtTick: number;
  /** When hearing begins to count, and when it stops. */
  fromTick: number;
  untilTick: number;
}

/**
 * A scripted listener whose hearing is an outcome — the sweep of
 * docs/mission-tend.md §6 and §8, and the row its §13 added to the format.
 *
 * A table, not a query the player could be sent: the tags name authored hulls
 * of a scripted party, the windows are the authored passes, and the runtime
 * resolves their hearing server-side at the Echo cadence over the same
 * propagation model as everything else. What it produces is one latched fact —
 * *filed* — plus the only feedback the fiction permits: the pair's course
 * bends toward what it heard. The player is never told; the ledger is patient,
 * and the reading arrives with the tide.
 *
 * §8: "Filed and unfiled cross with the work freely — a filed day with the
 * share in is read with both sentences." So `filedReading` is *appended* to
 * whatever reading the count earned, never a replacement for it.
 */
export interface MissionSweep {
  /** Shift Change §6: the audit can file an open crossing, never a berth or a miner. */
  crossing?: { role: MissionRole; region: string; aboveM: number; clearReading: string };
  /** The listening hulls, by tag. Scripted-party hulls only, never the player's. */
  tags: readonly MissionTag[];
  /** When their hearing counts — the authored passes, in ticks. */
  windows: readonly { fromTick: number; untilTick: number }[];
  /** Appended to the count's reading when the day is filed. Authored, in-register. */
  filedReading: string;
  /**
   * What stands in for an outcome's reading on a filed day, where that reading says the day was
   * not: *quiet, fed, unfiled* beside *The sweep heard us* is a card that denies itself (#2587).
   */
  filedEpilogue?: Partial<Record<MissionOutcome, string>>;
  /**
   * The `quiet` row this hearing is the point of: read at the close as kept or broken by whether
   * the day was filed, and by nothing before it, since nothing tells the player until then.
   */
  rowId?: string;
  /**
   * The scene id latched alongside that reading — docs/campaign.md §1, and
   * `MissionBriefingVariant` in `@echoes/shared` for what a scene is.
   *
   * Optional, and on the sweep rather than on the mission because the sweep is
   * the thing that witnesses: a day is filed by its hearing and by nothing
   * else. A second source of scenes gets its own field beside whatever latches
   * it, rather than a mission-level list that would have to restate the
   * condition a mechanism already holds.
   */
  scene?: string;
  note: string;
}

/**
 * A mission's own rules for what the player builds — docs/mission-standing-wave.md,
 * the first mission with anything built in it, and the two findings its
 * transcription made about the build path.
 *
 * Both are optional and both are gated on a mission authoring them, so a
 * skirmish is untouched: `Match.build` reads this through the runtime and a
 * skirmish has no runtime.
 */
export interface MissionWorks {
  /**
   * A site may only be placed within this range of one of the player's own
   * hulls — the works party has to be at the works.
   *
   * The engine has no builder hull: a structure is a command with a position,
   * and anywhere inside the build radius of an own structure is buildable
   * from anywhere on the map. docs/mission-standing-wave.md §8 names the
   * breach that makes for a mission about withdrawal — a line laid "somewhere
   * no Knight hull ever needed to be" — and this is the smallest rule that
   * closes it: a site needs a hull beside it, so the line is laid from inside
   * the ground it makes lethal and the six have to come back out.
   */
  hullRadiusM?: number;
  /**
   * Where the order is for, each place for one structure: anywhere else is refused before the
   * press, with this reason. The radius above did not close the breach alone, since the works are
   * seated 400 m from the defile's mouth and a pair went up there with nobody moved (#2657).
   */
  sites?: {
    /** In the order asked. `inTurn` is open only once every place before it has its own. */
    places: readonly { region: string; inTurn?: true }[];
    /** Said in the hint bar, verbatim and in plain words. */
    reason: string;
  };
  /**
   * Sited structures sit on the floor where they are placed rather than at
   * `CONSTRUCTION.WORKING_DEPTH_M`.
   *
   * §13's "a player-built structure sits at 600 m, wherever the ground is",
   * scoped to the mission rather than fixed for the world — and the reason is
   * the thermocline, not timidity. The skirmish maps seat every structure at
   * 600 m over floors of 1,400–2,900 m with the layer between the two, so a
   * global change would move every skirmish structure across the duct and
   * re-price every pair in every match. On the Fifth the works are the
   * mission, the whole map is below the layer, and a node at 600 m would be
   * heard through the duct at 0.3 by the hulls it is meant to close the water
   * over — which is worse than rendering above the rim.
   */
  onFloor?: true;
}

/**
 * One mission, whole.
 *
 * Extends the public `MissionHeader`, spread into the literal so the shell's
 * catalogue and the authored mission cannot drift apart — the same arrangement
 * `MapDefinition` has with `MapHeader`, for the same reason. Everything added
 * below the header is hidden information.
 */
export interface MissionDefinition extends MissionHeader {
  /** The doc section this transcribes, cited so drift is findable. */
  doc: string;
  /** Which slot and which navy the human commands. */
  playerSlot: number;
  playerFaction: Faction;
  /**
   * The slot that owns what the player is only lent.
   *
   * A mission may hand the player a structure whose grant is conditional — the
   * court's array is on while the flight is quiet and withdrawn while it is
   * not. `aurasSystem` grants by `Owner.slot`, so withdrawing is one write:
   * move the structure to this slot and the aura stops on the next tick. It is
   * therefore a slot with no party, no faction and nothing in the water.
   */
  courtSlot: number;
  /** Populate the Drift. False when a mission's only creature is authored. */
  fauna: boolean;
  /**
   * The shift runs its length: meeting every terminal objective does not
   * close the mission, and only the `resolve` beat does.
   *
   * The runtime's default is the court's — "the court does not keep sitting
   * once everybody is out" — and it is right for an extraction, where the last
   * hull through the gate is the end of the story. docs/mission-intake.md §8
   * and §9 are the first document it is wrong for: the band may be answered
   * at 13:40 and the shift still ends at 20:00, because the Sounder crosses
   * the bench at 16:00 whatever the register says and the roll is filed in
   * the last minute or not at all. "A player who finds them faster banks
   * earlier and gets a longer last five minutes" is a sentence about a close
   * that stays where the document put it. Omitted is the court's rule.
   */
  runsItsLength?: true;
  /**
   * Hulls of the player's party lost in this mission are spent for the rest
   * of the campaign — docs/campaign.md §7 row 3, "Every unit lost in this
   * mission is gone for the rest of the campaign". The record keeps them by
   * `cadre`, and a later mission that fields a spent cadre id does not seat
   * that hull (`roster.ts`, `fieldDefinition`).
   *
   * Opt-in, and authored on exactly one mission, because
   * docs/mission-standing-wave.md §10 argues at length that a mission 2 which
   * made hulls unreplaceable "would have spent mission 3 to make its own last
   * five minutes tenser": the loss is Nineteen's lesson, and every other
   * Knights mission has a lesson of its own. Omitted is the standing rule —
   * a hull lost here is lost for this tide and no further.
   */
  attrition?: true;
  /**
   * The cadre ids this fielding was made without. Written by
   * `fieldDefinition` and by no literal: it is the player's record, not the
   * mission's, and the panel reads it to pick a row's `spentGlosses`.
   */
  spent?: ReadonlySet<string>;
  /**
   * Nodules the player opens with. Omitted is none.
   *
   * A skirmish opens on `ECONOMY.STARTING_NODULES`, which is the right answer
   * for a match with fields to work and a refinery to build. A mission says
   * what it wants, and most of them want nothing.
   */
  startingNodules?: number;
  /**
   * Resonance Crystal the player opens with. Omitted is none.
   *
   * `startingNodules`' sibling, and the narrow fix docs/mission-standing-wave.md
   * §13 asked for: the Sounding Spire is crystal-locked at 120 and the one
   * mission built around raising them has no crystal field and no reason to
   * put one there (§3). A record of three accounts would be the alternative,
   * and that is more change than one mission should ask a definition for.
   */
  startingCrystal?: number;
  /**
   * How construction behaves in this mission, where it differs from a
   * skirmish's — see `MissionWorks`. Omitted is a skirmish's rules, which is
   * every mission that locks construction and every mission that does not
   * care.
   */
  works?: MissionWorks;
  /**
   * docs/campaign.md §10 — the loudness the mission is tuned for.
   *
   * Metadata, and shown as metadata: the panel labels it — `SIG budget 050`
   * — rather than stating it as a ceiling the way it used to (docs/ui-ux.md
   * §10.5, #623 criterion 10). Never a live threshold either: a predicate
   * that derived its own number from this would turn a note in the margin
   * into a rule, and §10 is explicit that the budget never fails a mission.
   */
  sigBudget: number;
  /**
   * The structure whose grant `courtSlot` withdraws — the silence ledger's
   * instrument. Absent, the ledger never runs: a mission with no silence
   * order has no array to lend and no debt to keep, which is Asset Recovery's
   * whole posture (docs/mission-asset-recovery.md §3 — Silent Running is
   * present, unfenced, and wrong).
   */
  arrayTag?: MissionTag;
  /** SIG ceiling per hull. Breach costs the player their hearing, never the mission. */
  silenceCeilingSig: number;
  /**
   * The role the silence ledger measures, defaulting to `escort`.
   *
   * Sorrowgate's order binds the flight and not the court's own freight
   * (§4), which is why the ledger has always measured one named set rather
   * than the whole force. Which set is a mission's own word: Attendance holds
   * a `shift` of listeners to twenty-five (docs/mission-attendance.md §5).
   */
  silenceRole?: MissionRole;
  /**
   * What to call the bound set on screen — docs/ui-ux.md §10.5.
   *
   * Authored prose, and deliberately not `silenceRole`. The role is the
   * ledger's index and is an internal id by design (see `MissionRole`), so
   * rendering it gives the player `called SIG 022 / 025` — a word that names
   * nothing they can act on and reads as a leak of the machine. Omitted is
   * the honest fallback rather than a missing feature: the panel drops to
   * §3's bare `SIG 022 / 025`, which states both numbers correctly and
   * claims nothing about whose they are.
   *
   * Sorrowgate's is `flight`, the word docs/mission-sorrowgate.md §4 uses for
   * the four hulls the order admits, and Attendance's is `watch` (its §3). The
   * other three courts hold a watch, the called and a cohort and are unworded
   * until somebody writes the line; none of them needs a decision first.
   */
  silenceSetName?: string;
  /** Debt cap in seconds, so one catastrophic breach cannot black out the rest. */
  debtCapS: number;
  /**
   * The plain line under `silence owed`, for a mission with no row about its ceiling: what the
   * debt has taken, and how it is paid (docs/ui-ux.md §10.5, #2612). One whose row is the order
   * says it there, in `debtGloss`. Attendance's rows count what was heard, and The Dome's is saying
   * where to be next (#2618).
   */
  debtNote?: string;
  /**
   * A hull with a `tender` role moves only while an `escort` is this close.
   *
   * Zero disables the rule outright. Sorrowgate's hold is for deaf freight in
   * a drowned district — a hull that does not move without ears — and
   * docs/mission-asset-recovery.md §3 prices the same deafness differently
   * ("at the Scar it does not matter"): a column under writ moves on its own
   * orders, and its escort is made of guns rather than of permission.
   */
  escortRadiusM: number;
  regions: readonly MissionRegion[];
  /** The loads this mission carries. Omitted is none. */
  lifts?: readonly MissionLift[];
  /** The formations this mission asks read by hand. Omitted is none. */
  soundings?: readonly MissionSounding[];
  /** The circuit this mission asks walked — see `MissionWalk`. Omitted is none. */
  walk?: MissionWalk;
  /** Ground another party may take by standing on it — see `MissionHold`. */
  holds?: readonly MissionHold[];
  /** The commander's one act, when the mission grants one — `MissionCommanderAbility`. */
  commanderAbility?: MissionCommanderAbility;
  /** The scripted listener whose hearing is an outcome — see `MissionSweep`. */
  sweep?: MissionSweep;
  markers: readonly AuthoredMarker[];
  parties: readonly MissionParty[];
  locks: readonly AbilityLock[];
  /**
   * What the open rows of the roll say as one, by where the player's hulls are and at what hour
   * (`MissionRoll.open`): the next thing to do for any of them. An objective's `states`, on their
   * terms, and its `statesWhileOpen`.
   */
  rollStates?: MissionObjective['states'];
  objectives: readonly MissionObjective[];
  beats: readonly MissionBeat[];
  /**
   * Beats fired by a condition rather than by a tick, in no order — see
   * `MissionConditionalBeat`. Omitted is none, which is every mission written
   * before docs/mission-aptitude.md asked for one.
   */
  conditionalBeats?: readonly MissionConditionalBeat[];
  /** The mission's reading of each result. Authored, in-register, not a score. */
  epilogue: Record<MissionOutcome, string>;
  /**
   * What the close enters of the silence order, ahead of everything else it reads: whether the
   * player's force ever owed one (docs/mission-attendance.md §5, "read aloud at the close", #2612).
   * Both readings are authored, as an arrival's are, and neither says how long.
   */
  debtReading?: { owed: string; clear: string };
  /**
   * What stands in for an outcome's reading once the player has fired on a spared party
   * (`MissionParty.spared`), where that reading says nobody did: *they did that without firing*
   * was read over nine sunk hulls (docs/mission-convocation.md §8, #2596).
   */
  firedEpilogue?: Partial<Record<MissionOutcome, string>>;
  /**
   * The same once this row is met, where the outcome's reading speaks of it as open: *we're still
   * turning it*, over a walk that has closed (docs/mission-convocation.md §8, #2596).
   */
  epilogueOnceMet?: {
    objectiveId: string;
    epilogue: Partial<Record<MissionOutcome, string>>;
  };
  /** The people the close says out loud. Omitted is none. See `MissionHeadcount`. */
  headcount?: MissionHeadcount;
  /** A count that waits for whoever can still come. Omitted closes on the last terminal row. */
  lastCall?: MissionLastCall;
  /**
   * How long a mission that closes on its rows waits once the last is met, and what the panel says
   * meanwhile: the row that closes it may be the thing the mission is about, and its own lines went
   * under the result on the tick they were said (docs/mission-standing-wave.md §8, #2657). A row
   * unmet again stops it. None is given past the `resolve`. Omitted reads at once.
   */
  metCall?: RowReading & { graceTicks: number };
  /**
   * Work the player has begun that a day read early waits for, by `metCall` or by `overCall`: not
   * while the first holds and the second does not yet (docs/mission-standing-wave.md §8). A third
   * Spire is an offer, and bringing everybody home closed the day on it half built.
   */
  finishes?: { begun: MissionPredicate; done: MissionPredicate };
  /**
   * The minute before a mission that runs its length is read early, because nothing the player
   * does can change its result (docs/mission-deep-furrow.md §8, #2600): each row it counts is met
   * for good or has lost the hulls it needs (`requiresAlive`, or a `survive` short of its own count,
   * or with `tonesLeft` a count of tones), or a beat has failed it, one not yet shown included, and
   * not every one is met.
   * Omitted runs on.
   */
  overCall?: MissionLastCallWords & {
    graceTicks: number;
    speaker: string;
    /**
     * Not while a hull of this role is still out of this region: nothing it does can change the
     * result, and the people aboard it are counted all the same (docs/mission-in-writing.md §8).
     * With all of them in, a count of hulls afloat is as good as read, and holds nothing open.
     *
     * `tonesLeft`: not while a hull afloat has a tone still to hold. The count is out of reach, and
     * each one more is counted all the same (docs/mission-nineteen.md §8, #2668).
     */
    notWhile?: { role: MissionRole; outside: string } | 'tonesLeft';
    /**
     * The row that is enough to stop on, by id: once it is met, the party all in is the player's
     * own close, whatever is still open (docs/mission-aptitude.md §8, #2649). One that goes out
     * again goes on with it. Only beside `notWhile`, which says what *in* is.
     */
    enough?: string;
    /**
     * Said in place of the rest while this row is not met, where the minute is given over two
     * kinds of day (docs/mission-standing-wave.md §8): *the interval is held, and not everybody is
     * north of it* was the last thing read over a Fifth that had never been closed.
     */
    unlessMet?: MissionLastCallWords & { id: string };
  };
}

/** A part of a cycle that comes round: from its first tick, and every so many after it. */
export interface MissionCycle {
  fromTick: number;
  everyTicks: number;
  forTicks: number;
}

/**
 * When a count of hulls is read — docs/mission-thin-water.md §8, "as soon as nobody else can
 * come" (#2591).
 *
 * A mission closes the moment its last terminal row is met, which for a count of six out of ten
 * is on the sixth, with four still sailing. This closes it on the hulls instead: at once when
 * everyone still in the count is at the place, and `graceTicks` after saying so when nobody still
 * out can move. What stands still is the escort rule's to say (`escortRadiusM`), so a mission
 * with no such rule has no use for it.
 *
 * None is given past a strike: who is in the count is settled by then, and the `resolve` beat
 * reads it. One already running runs out.
 */
export interface MissionLastCall {
  /** Whose hulls are counted, and where: the same as the terminal `extract` rows. */
  role: MissionRole;
  region: string;
  /** Between the last call and the count: docs/campaign.md §10's sixty seconds. */
  graceTicks: number;
  speaker: string;
  /** Every terminal row is met, and those still out could come if an escort went back. */
  fetch: MissionLastCallWords;
  /** Nobody else can come, met or not. */
  settled: MissionLastCallWords;
}

/** What is said once as the minute begins, and the row that carries its clock while it runs. */
export interface MissionLastCallWords {
  line: string;
  text: string;
  gloss: string;
}

/**
 * The count of a mission's own people, said at the close:
 * docs/mission-thin-water.md §8, "the count is hulls, the reading is people" (#2471).
 *
 * The one place a number goes into a sentence, where the transcript refuses it
 * (`MissionEmitter.reading`). A transcript has nine entries and can author both
 * readings of each. Ten hulls of uneven crews come home in hundreds of ways, and the
 * number is what tells two of them apart. So the sentence is one mission's own, in the
 * voice that reads its close, and never a shared one: only the two numbers are filled in,
 * in words. It ranks nothing.
 *
 * Own-force state twice over: the role names the player's own hulls, and the region is
 * authored map data.
 */
export interface MissionHeadcount {
  /** Whose people, and where they are counted: the same as the `extract` rows they answer. */
  role: MissionRole;
  region: string;
  /** What follows the number of hulls when it is one, and when it is more. */
  oneHull: string;
  manyHulls: string;
  /** What follows the number of people. Ends the sentence. */
  people: string;
  /** Read in place of the Complete reading when exactly so many hulls were counted. */
  exactly?: readonly { hulls: number; reading: string }[];
}
