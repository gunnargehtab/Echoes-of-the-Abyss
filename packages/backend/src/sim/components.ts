/**
 * ECS components (bitecs).
 *
 * bitecs stores each field as a flat TypedArray indexed by entity id, so
 * components hold plain numbers only — no objects, no strings. Anything richer
 * (names, faction metadata) lives in side tables keyed by entity id.
 */

import { defineComponent, Types } from 'bitecs';

/** World position in metres. `depth` is the vertical axis. docs/systems-depth.md */
export const Position = defineComponent({
  x: Types.f32,
  y: Types.f32,
  depth: Types.f32,
});

/** Metres per second. */
export const Velocity = defineComponent({
  x: Types.f32,
  y: Types.f32,
});

/**
 * The hull's bow, in radians — docs/systems-echo.md §8.
 *
 * **Separate from `Velocity` because it has to survive a stop.** Heading was
 * derivable before this component existed: a Tier-4 contact reported
 * `atan2(Velocity.y, Velocity.x)`, which is correct while a hull is under way
 * and meaningless the instant it is not — a stopped hull has zero velocity and
 * therefore no bearing at all. §8 says a stopped hull holds the last course it
 * had, and directional signature makes that load-bearing rather than cosmetic:
 * docs/mission-aptitude.md §4's sounding is twenty seconds of a *stationary*
 * hull whose bow decides who hears it.
 *
 * So this is written by movement and never cleared by it. `Ordnance.heading` is
 * the same idea for a thing that points and goes; this is the same idea for a
 * thing that points, goes, and then stops still pointing.
 *
 * Carried by hulls only. A structure has no bow, which is why `spawnStructure`
 * does not add this and why the Echo pass can test for the component instead of
 * asking what kind of entity it is holding.
 */
export const Heading = defineComponent({
  /** Radians, `atan2(y, x)`, +x is 0 — the same convention as every other bearing. */
  rad: Types.f32,
});

/** Where the unit is trying to get to. Zeroed when it arrives. */
export const MoveOrder = defineComponent({
  x: Types.f32,
  y: Types.f32,
  active: Types.ui8,
  /**
   * The hull this one keeps pace with, 0 for its own pace — a hull sent in
   * one move with a mission's tender travels at the tender's speed
   * (docs/mission-sorrowgate.md §8, #1594). Bound to the point the paced
   * order went to (`paceX`, `paceY`) and read only while `x`, `y` still name
   * it: eighteen places write a move order, and a pace that had to be cleared
   * at each would outlive the first one forgotten. So any newer order of the
   * hull's own ends the pace by pointing somewhere else.
   */
  paceEid: Types.ui32,
  paceX: Types.f32,
  paceY: Types.f32,
});

/**
 * A hull's standing posture — the two orders that outlive a single move
 * (docs/ui-ux.md §9; #435).
 *
 * `hold`: hold position. The hull fires at what comes into range and never
 * chases it; any move order releases it. `engage`: attack-move. The hull is
 * bound for (engageX, engageY) and stops to fight anything it meets on the
 * way, then resumes — the one order that lets a force advance into water it
 * cannot see, which in this game is most of it. Separate from `MoveOrder`
 * because the move is spent when the hull stops to fight and the posture is
 * what brings it back to the course.
 */
export const Posture = defineComponent({
  hold: Types.ui8,
  engage: Types.ui8,
  engageX: Types.f32,
  engageY: Types.f32,
});

/**
 * The Echo Layer's two numbers.
 *
 * `sig` is live and recomputed every tick from what the unit is doing;
 * `hyd` is a fixed listening sensitivity from the unit's stat block.
 */
export const Acoustic = defineComponent({
  sig: Types.f32,
  hyd: Types.f32,
  /** Remaining seconds on a transient SIG spike (firing, breaking silence). */
  spikeRemainingS: Types.f32,
  /** Magnitude of that spike. */
  spikeAmount: Types.f32,
  /**
   * Emission-side propagation multiplier, 1 unless inside an allied Baffle
   * Barge bubble. Written by the auras system each tick; the Echo Layer
   * multiplies terrain PF by it, so masking composes with biome cover.
   */
  pfFactor: Types.f32,
  /**
   * Emission multiplier, 1 unless inside a Spore Veil cloud (symmetric —
   * friend or foe). Written by the auras system each tick; acoustics applies
   * it to the derived SIG, so the veil quiets whatever the entity is doing.
   */
  sigFactor: Types.f32,
  /**
   * 1 while the entity's derived SIG sits at or above SIG_BANDS.RED. Written
   * by acoustics immediately after `sig`, and read by nothing else.
   *
   * The latch for §3's red-band crossing (#623). It is a stored bit rather
   * than a comparison because the *edge* is the event and the level is not:
   * without somewhere to remember last tick's side of the stop, a hull idling
   * at 65 would raise a crossing sixty times a second. `Pressure.sourS`
   * carries the identical discipline for the Lid's grace, and for the same
   * reason.
   */
  loud: Types.ui8,
});

/**
 * Where the unit is trying to get to vertically. docs/systems-depth.md §2.
 *
 * Separate from MoveOrder because the two axes are genuinely independent: a
 * hull can dive while crossing ground, and the vertical leg obeys its own
 * asymmetric rates rather than the hull's speed stat.
 */
export const DepthOrder = defineComponent({
  /** Ordered depth in metres. Meaningless while `active` is 0. */
  targetM: Types.f32,
  active: Types.ui8,
  /**
   * 1 on ticks where the hull is actually descending. Written by the depth
   * system and read by acoustics, so "descent is loud" is a fact about this
   * tick rather than something two systems each re-derive and disagree on.
   */
  descending: Types.ui8,
  /**
   * 1 while the hull is following the floor (docs/systems-depth.md §2,
   * "Steering along the ground"), which a move onto the ground engages
   * (`orderDepthAt`, #1132). While set, the depth system retargets `targetM`
   * from the local floor each tick; a move into open water or a depth order
   * clears it, because the newer instruction is the player's current mind, and
   * so do an attack and a harvest, which keep a depth of their own.
   */
  follow: Types.ui8,
  /**
   * 1 while the next dive ends Silent Running (docs/systems-depth.md §2, #2573). An order
   * sets it as it begins, the first dive it makes spends it, and a silence asked for since
   * clears it: of the player's instructions the newer one stands.
   */
  breaksSilence: Types.ui8,
});

/** Depth resilience. Below this rating's band, the unit takes crush attrition. */
export const Pressure = defineComponent({
  rating: Types.ui8,
  /** Aura-granted rating bonus (Sounding Spire). Rewritten each tick. */
  bonus: Types.ui8,
  /**
   * Cumulative hull this unit has lost to depth and can never get back, in HP.
   *
   * Tracked separately from `Health.hp` because these are the damage sources no
   * repair may ever undo, so the HUD has to be able to draw the permanently
   * lost portion of the bar differently from the part a future repair system
   * will refill (docs/ui-ux.md §8).
   *
   * Two writers, both in the pressure system and both depth: crush attrition
   * below a hull's Pressure Rating (docs/systems-depth.md §2), and the
   * Directorate's shallow-water poisoning above the Shelf line (§3). Named for
   * what the number *means* rather than for either source, because the HUD asks
   * one question of it — how much of this bar is gone for good — and the answer
   * must not depend on which way the hull overreached.
   */
  unhealable: Types.f32,
  /**
   * Sour exposure accrued in the Lid, in seconds (docs/systems-depth.md §2).
   * Counts up while the hull is above LID.DEPTH_M, capped at LID.GRACE_S —
   * bleeding is a state, not a deepening debt — and recovers below the Lid at
   * LID_GRACE_RECOVERY_PER_S, so bobbing on the boundary loses grace faster
   * than it wins it back.
   */
  sourS: Types.f32,
});

export const Health = defineComponent({
  hp: Types.f32,
  max: Types.f32,
});

/**
 * A hull's rank and the experience that earned it — docs/systems-progression.md
 * §3. Hulls only: a turret is a Corvette bolted down and fauna belong to no
 * navy, and §3 ranks "per hull".
 *
 * On the entity, so it dies with the hull and nothing can transfer it, which
 * is the whole of §3's first rule. A repair touches `Health` and never this,
 * which is the second.
 */
export const Veterancy = defineComponent({
  /** Hull points: gun damage dealt, plus half of every fight survived. */
  experience: Types.f32,
  /** 0 to `RANK.MAX`. Written only by `sim/systems/rank.ts`. */
  rank: Types.ui8,
  /**
   * Half of the hits taken in the fight still going on, not yet experience:
   * survived means survived the fight (§3), and the fight is not over.
   */
  banked: Types.f32,
  /** Seconds left before the fight counts as over and `banked` is paid. */
  quietS: Types.f32,
});

/** Which player slot owns this entity. */
export const Owner = defineComponent({
  slot: Types.ui8,
  faction: Types.ui8,
});

/** Index into the UnitKind enum. */
export const Unit = defineComponent({
  kind: Types.ui8,
});

/**
 * A creature of the Drift — docs/bestiary.md.
 *
 * Deliberately *not* a Unit. Fauna carry Position, Acoustic, Owner and Health
 * like everything else, so the Echo Layer resolves them with no special case
 * at all — which is what makes §3's central claim true: at Tier 1 and Tier 2
 * nothing distinguishes a grazer from a cruiser. Only classification at Tier 3
 * tells them apart, because only then does the pass look at what components an
 * entity has.
 */
export const Fauna = defineComponent({
  species: Types.ui8,
  /**
   * The slot of whoever last hurt this creature with something they own —
   * a gun, a torpedo, a mine, a spore — or -1 if nobody has (#560).
   *
   * The killer-of-record, and the thing `payBiomass` was missing: Biomass is
   * *rendered* fauna, so it belongs to whoever rendered it, and until this
   * existed the payout went to the nearest hull instead. Last hit wins a
   * shared kill, which needs no arbitration and no ledger: a creature two
   * navies shot is a creature one of them finished.
   *
   * Deliberately not `struckBy` above, which is an *entity* consumed and
   * cleared by every sense pass because it steers the Hollow's retaliation.
   * This one persists until the creature dies, and survives the death of the
   * hull that fired: a slot outlives its hulls, and the payout is owed to the
   * player rather than to the gun.
   */
  renderedBySlot: Types.i16,
  /** FaunaStage. */
  stage: Types.ui8,
  /** Seconds spent at or above Interest, and below it. */
  interestS: Types.f32,
  quietS: Types.f32,
  /** Seconds spent Interested, for §2's 20 s auto-commit. */
  interestedS: Types.f32,
  /** Seconds left of the Cooling disengage. */
  coolingS: Types.f32,
  /** The entity it is currently answering — the loudest, not the nearest. */
  targetEid: Types.eid,
  /** Perceived loudness of that target, last time it listened. */
  heard: Types.f32,
  /** Countdown to the next sense pass, so not every creature listens per tick. */
  senseS: Types.f32,
  /** Where it drifts back to when it cools off. */
  homeX: Types.f32,
  homeY: Types.f32,
  /**
   * The depth it holds when nothing pulls it off — the species' working depth
   * (docs/bestiary.md §4), unless an authored transit says otherwise. A
   * mission's colossus crosses the water its document puts it in: a Sounder
   * at its own 2,000 m can neither enter a muster floored at 1,900 nor grind
   * a hull holding station a hundred metres above it (docs/mission-intake.md
   * §6, §13), so the drive that steers it says how deep it runs.
   */
  homeDepth: Types.f32,
  /**
   * 1 while a mission beat is driving this creature (`MissionRuntime`'s
   * commitments), 0 otherwise.
   *
   * An authored transit is a beat, and a mission's beats happen when the
   * document says they happen (docs/mission-sorrowgate.md §9). A driven
   * creature therefore takes no weapon damage: docs/mission-intake.md §6 puts
   * the mission's teeth in a colossus that "cannot be killed", and twelve
   * Abyssal Submersibles at 29.6/s each brought the roster's 9,000 HP down in
   * twenty-five seconds of auto-fire from the muster, before it reached the
   * line (§13, "The colossus, killed"; #349). Held here rather than inferred
   * from the pinned `senseS`, so the guns read a fact and not a side effect.
   * Cleared when the commitment expires, so a placed Hollow is rendered as
   * any other and a skirmish Sounder — which is never driven — is hunted for
   * its 260 exactly as before.
   */
  driven: Types.ui8,
  /**
   * A weapon landed on this creature since the ladder last looked (1 or 0),
   * and the hull it was fired from — 0 when nothing with a hull fired it,
   * which is a mine going off or a torpedo at the end of its run.
   *
   * Damage is a sound (docs/bestiary.md §4, the wounded lunge). Written by
   * the weapons and consumed by the ladder, so the guns stay ignorant of
   * species: a shell reports that it landed and the animal decides what that
   * means. The Hollow is the one creature it changes — a trigger model can be
   * shot at from outside its trigger, and until this a hull that outranged
   * 500 m rendered every Hollow on a map for nothing (docs/mission-intake.md
   * §13, #353).
   */
  struck: Types.ui8,
  struckBy: Types.eid,
  /**
   * Scavengers only — the Echo Mark the swarm is currently drawn to, by the
   * mark's own stable id (0 = none). An id rather than a position because a
   * reinforced mark moves, and the swarm should follow the residue, not the
   * spot it first smelled it at.
   */
  scavengeMarkId: Types.ui32,
  /**
   * Lampfry only — seconds until a scattered shoal reforms. Zero means the
   * shoal is formed; any presence inside the scatter radius pins it at the
   * full reform window (docs/bestiary.md §4).
   */
  scatterS: Types.f32,
});

/** Tag-ish component: silent running trades speed and weapons for quiet. */
export const SilentRunning = defineComponent({
  active: Types.ui8,
});

/**
 * Engine off — the posture below Silent Running (docs/systems-echo.md §6).
 *
 * Its own component rather than a second flag on `SilentRunning`, because the
 * two are read by different systems for different reasons: movement asks
 * whether the drive is turning, acoustics asks how quiet the hull is, and a
 * single field would have made "silent *and* stopped" representable when the
 * design has three postures and not four. `Match.applyEngineOff` clears the
 * other one, which is where that exclusivity is enforced.
 */
export const EngineOff = defineComponent({
  active: Types.ui8,
});

/**
 * The clock a picket's sonar set runs on (docs/systems-echo.md §5, "A ping a
 * hull fires itself"). Only hulls whose stats carry `pingCadenceS` have one.
 *
 * A countdown rather than a modulo of the tick, so that two Beacons built ten
 * seconds apart ping ten seconds apart. A cadence a whole navy fired in unison
 * would be one loud event every twenty seconds instead of continuous coverage,
 * which is the opposite of what the hull is bought for.
 */
export const PingCadence = defineComponent({
  remainingS: Types.f32,
});

/**
 * An active sonar ping in flight. docs/systems-echo.md §5.
 *
 * The figures ride on the component rather than being read from a constant at
 * the point of use, because there are two pings now — the commander's button
 * and a picket's cadence — and every consumer wants *this* transmission's
 * reach and loudness. A second constant read at four call sites would have
 * been four places to forget which ping was in flight.
 */
export const ActivePing = defineComponent({
  remainingS: Types.f32,
  /** What the pinger is heard at while it transmits. */
  emitterSig: Types.f32,
  /** The hard Tier-4 radius this transmission punches, in metres. */
  revealRadiusM: Types.f32,
});

/** Index into the StructureKind enum. Mutually exclusive with Unit. */
export const Structure = defineComponent({
  kind: Types.ui8,
  /**
   * Who this structure's aura is *for*, which is usually — but not always —
   * who owns it.
   *
   * Set to `Owner.slot` at spawn and left alone by everything except a mission,
   * so for a skirmish the two are the same number and `aurasSystem` behaves
   * exactly as it always has.
   *
   * It exists because `Owner.slot` is three things at once: the aura grant key
   * here, the Echo Layer's friend/foe test, and the filter that decides whether
   * a hull is in your own force or in your contact list. The Prologue's court
   * withdraws the array it lends the flight whenever the flight is loud
   * (docs/mission-sorrowgate.md §4) — and doing that by moving ownership also
   * moved the other two: the player's own Cantor vanished from their force and
   * reappeared, at the same instant, as a fully-resolved Tier-4 foreign
   * structure in the middle of the chamber they were standing in. Withdrawing
   * a grant is not the same act as changing hands, and now it is not the same
   * write either.
   */
  grantSlot: Types.ui8,
  /**
   * It hears nothing itself, and lends its aura all the same. A mission's dome alone: what the
   * stalls file is what a hull of the watch heard (docs/mission-attendance.md §5, #2612).
   */
  deaf: Types.ui8,
});

/** A structure still being commissioned. Removed when construction completes. */
export const UnderConstruction = defineComponent({
  remainingS: Types.f32,
  totalS: Types.f32,
});

/**
 * A mineable nodule field. Not owned, not acoustic, not a combatant — it is
 * terrain with a quantity attached.
 */
export const ResourceNode = defineComponent({
  remaining: Types.f32,
  /** ResourceKind ordinal. Nodule fields and crystal fields are worked alike
   *  but priced, paced and placed differently (docs/economy.md §2, §7). */
  kind: Types.ui8,
});

/**
 * The harvester's C&C loop, as a small state machine.
 * mode: 0 idle, 1 travelling to node, 2 mining, 3 hauling to depot.
 */
export const Harvester = defineComponent({
  mode: Types.ui8,
  cargo: Types.f32,
  /** Entity id of the target node; only meaningful in modes 1-2. */
  nodeEid: Types.eid,
  /** Entity id of the depot being hauled to; only meaningful in mode 3. Cleared on deposit. */
  depotEid: Types.eid,
  /** HarvestThrottle ordinal. docs/economy.md §3. */
  throttle: Types.ui8,
  /** ResourceKind ordinal of whatever is in the hold. */
  cargoKind: Types.ui8,
  /**
   * Why the hull went Idle without being told to: 0 none, else
   * HarvestIdleReason ordinal + 1. Only meaningful while mode is Idle — a
   * player's move order and a fresh spawn both write 0, because a chosen
   * quiet is not a stall (docs/ui-ux.md §5).
   */
  idleReason: Types.ui8,
});

export const HarvestMode = {
  Idle: 0,
  ToNode: 1,
  Mining: 2,
  ToDepot: 3,
} as const;

/**
 * Anything that can shoot: armed units and the Sentinel Turret.
 * A zero targetEid means no target (entity 0 is never spawned as a combatant).
 */
export const Weapon = defineComponent({
  cooldownRemainingS: Types.f32,
  /** Explicit attack order from the player; cleared when the target dies. */
  orderedTargetEid: Types.eid,
  /**
   * Where an ordered target was last shown to this hull's slot, which is where
   * the hull chases it while it is out of range — never the target's own
   * position (#1247). Written with the target by `orderTarget`, and moved by
   * `Match` after each Echo pass the slot still resolves it at Bearing or
   * better: the ghost at Tier 2, the truth at Tier 3 and above
   * (docs/systems-combat.md §7).
   */
  chaseX: Types.f32,
  chaseY: Types.f32,
  /**
   * 1 while the chase point is a fix the slot holds now: set by an order
   * given on one, and by each pass that shows the target again. 0 once a
   * pass does not, or for a queued leg's anchor until one does. A chase to
   * a point at 0 ends on arrival, as a phantom's leg does (#1381).
   */
  chaseHeard: Types.ui8,
  /**
   * Who is not there, of an order with nobody to shoot behind it (`OnNobody`,
   * chase.ts), whose point is the chase point above. Read on hold alone: the
   * hull keeps its post and its order, as under one on a true return, and
   * takes it up once the hold is off (#2666).
   */
  onNobody: Types.ui8,
});

/**
 * Something a weapon put in the water — docs/systems-combat.md §2.
 *
 * Mutually exclusive with `Unit` and `Structure`, and that exclusivity is what
 * every other system keys off: movement moves Units, production makes Units,
 * separation spaces Units, and ordnance is none of those. What it *does* carry
 * is Position, Acoustic, Owner and Health, so the Echo Layer resolves it with
 * no special case at all — a running torpedo is a contact because nothing marks
 * it out as anything else.
 *
 * The seeker's sensitivity lives here rather than in `Acoustic.hyd`, which is
 * deliberately left at zero: `Acoustic.hyd` is what makes an entity a *listener
 * for its owner*, and a torpedo must not double as a free scout. The seeker
 * hears for itself and tells nobody.
 */
export const Ordnance = defineComponent({
  /** Index into the OrdnanceKind enum. */
  kind: Types.ui8,
  /** Seconds of run, lifetime or decoy life left. Expiry is not detonation. */
  remainingS: Types.f32,
  /** Radians. Ordnance has no MoveOrder — it points, and it goes. */
  heading: Types.f32,
  /** The seeker's listening sensitivity. 0 for ordnance that does not seek. */
  seekerHyd: Types.f32,
  /** What the seeker currently holds, or 0. */
  targetEid: Types.eid,
  /**
   * Where the launch believed the target was.
   *
   * For a Tier-2 bearing-only launch this is the *ghost* position, which lies
   * by up to 15% of range (docs/systems-combat.md §7) — the torpedo swims at
   * the lie and the seeker has to find the truth on the way. Steered toward
   * whenever the seeker holds nothing.
   */
  aimX: Types.f32,
  aimY: Types.f32,
  /**
   * Inherited from the launcher. Below the depth this rating covers, ordnance
   * implodes rather than pressing on (docs/systems-combat.md §8).
   */
  pressureRating: Types.ui8,
  /** Countdown to the next seeker re-evaluation, so seekers do not all fire on one tick. */
  seekerCooldownS: Types.f32,
  /** Countdown to the next wake mark. */
  wakeCooldownS: Types.f32,
  /**
   * Seconds a mine still needs before it can trigger.
   *
   * A mine you dropped this second is not yet a mine. It is also what the
   * laying hull is broadcasting through (docs/systems-combat.md §6): the field
   * is silent, but *making* it is not, so the arming clock and the noise are
   * the same clock.
   */
  armingS: Types.f32,
  /**
   * Seconds this piece of ordnance keeps ringing after it went off.
   *
   * A detonation is SPEC'd at SIG 90, and an event that existed for one 60 Hz
   * tick would carry a signature no listener in the game could ever resolve —
   * the Echo pass runs at 5 Hz. So the bang outlives the bomb, does no further
   * damage, and cannot trigger again.
   */
  detonatingS: Types.f32,
  /**
   * Depth a falling charge is set to detonate at, in metres.
   *
   * Its own field rather than a reuse of `aimX`/`aimY`, because those name a
   * place on the surface of the map and this names a place in the water column.
   * A depth charge is the one weapon whose aim is entirely vertical.
   */
  targetDepthM: Types.f32,
  /**
   * This torpedo keeps the target it launched with (docs/units.md, the Lance).
   * A field on the weapon rather than a lookup back to the launcher, because
   * the launcher may be dead long before the weapon arrives — which is exactly
   * the case a committed shot is bought for.
   */
  locked: Types.ui8,
  /**
   * The SIG it sounds at, short of a veil and of its detonation: its kind's,
   * or a laid decoy's quieter figure (#1314). Kept here because the kind
   * cannot say it — a laid decoy is a `Noisemaker`, and must be, or a seeker
   * could tell it from a countermeasure — and `ordnanceSystem` rewrites the
   * live SIG from it every tick.
   */
  baseSig: Types.f32,
});

/**
 * Ordnance aboard a hull that can launch it.
 *
 * A magazine and not a cooldown, because scarcity is the torpedo's whole
 * identity against the gun's endless ammo (docs/systems-combat.md §5): the
 * decision a player makes is "is this worth one of my two", and a cooldown
 * would ask them "can I be bothered to wait" instead.
 */
export const Magazine = defineComponent({
  torpedoes: Types.ui8,
  /** Seconds until the next torpedo is aboard; only counts down at a depot. */
  rearmRemainingS: Types.f32,
});

/**
 * A hull's countermeasure suite — docs/systems-combat.md §5.
 *
 * A cooldown rather than a magazine, unlike torpedoes, and the asymmetry is
 * deliberate: a torpedo is an offensive commitment you can run out of, while a
 * decoy is a reflex you can only use so often. What limits it is not supply
 * but the fact that deploying one makes real noise at your real position — so
 * the interesting cost is acoustic, and a stock count would only add a second,
 * duller one on top.
 */
export const Countermeasure = defineComponent({
  cooldownRemainingS: Types.f32,
});

/**
 * An effect hull's state — docs/units.md, the rung's roster (#461).
 *
 * The Cantus sings and the Sower seeds after a stationary interval, and the
 * Tender is loud exactly while it welds. `stationaryS` is the interval's clock
 * and `active` is this tick's answer, written by `hullEffectsSystem` before
 * the auras that grant on it and the acoustics that price it read it — so
 * what a hull grants and what it is heard doing are one fact rather than two
 * re-derivations that could disagree by a tick.
 *
 * Carried only by the hulls whose stat block lists a `sigWorking`; everything
 * else has no effect to clock.
 */
export const HullEffect = defineComponent({
  /** Seconds the hull has been stationary. Zeroed the tick it moves. */
  stationaryS: Types.f32,
  /** 1 while the effect is running this tick. */
  active: Types.ui8,
});

/**
 * A Commune hull sowing a bed — docs/systems-flora.md §2.
 *
 * The countdown is the whole component: forty-five seconds on station, and
 * nothing is credited until they are served. Added when the order is accepted
 * and removed the tick it finishes or is broken, so a hull that is not
 * carrying this is not sowing — there is no idle state to leave behind on a
 * recycled entity id.
 *
 * The station is remembered rather than re-read, because "on station" is a
 * claim about where the sowing started: a hull that drifts out of the bed it
 * began in has not sown the bed it ends over.
 */
export const Sowing = defineComponent({
  /** Seconds left of the forty-five. */
  remainingS: Types.f32,
  x: Types.f32,
  y: Types.f32,
});

/**
 * Decoys aboard a hull that lays them as a screen (docs/systems-combat.md §5,
 * "A screen, laid"). Only the Weaver has one.
 *
 * Separate from `Countermeasure`, which every armed hull carries and which is
 * one decoy on a suite cooldown. They are different weapons: the suite saves
 * the hull, the magazine tells the lie. A Weaver has no gun, so it carries the
 * magazine alone.
 */
export const DecoyMagazine = defineComponent({
  decoys: Types.ui8,
  /** Seconds until the next lay is allowed, so a magazine strings out. */
  layCooldownS: Types.f32,
  /** Seconds of the current reload, at a depot. */
  rearmRemainingS: Types.f32,
});

/**
 * A Deepbloom strain eating a structure — docs/systems-combat.md §9, and
 * docs/units.md, the Blight. Carried by the *structure*, not the Blight: the
 * hull seeds it and leaves, and killing the hull does not lift the spore, which
 * is the whole reason a silent siege is worth flying one hull for.
 */
export const Spore = defineComponent({
  remainingS: Types.f32,
  /** Hull a second, precomputed from the target's maximum at seeding time. */
  perS: Types.f32,
  /** Who seeded it, so a wall that falls to a spore falls to somebody. */
  slot: Types.ui8,
});

/**
 * A Lure's song and the point it sang at — docs/units.md, the Lure.
 *
 * The point is stored rather than read from the hull each tick, because the
 * hull may move or die while the song runs and the Drift was called *there*.
 * A song is a thing that happened to a place.
 */
export const Song = defineComponent({
  remainingS: Types.f32,
  x: Types.f32,
  y: Types.f32,
  /** Seconds until this hull may sing again. */
  cooldownS: Types.f32,
});

/**
 * The Blight's reseed clock — docs/units.md, the Blight: "reseedable every
 * 45 s". Its own component (#1226): the cooldown used to borrow the decoy
 * suite's store, `Countermeasure`, which an unarmed hull is never given, so
 * nothing counted it down and a Blight seeded one spore in its life.
 */
export const Seeder = defineComponent({
  /** Seconds until this hull may seed another wall. */
  cooldownS: Types.f32,
});

/**
 * Grown mines aboard a hull that carries more than the roster's one — the
 * Spinner (docs/units.md). A magazine and not a cooldown, for the torpedo's
 * reason: the decision is "is this worth one of my four", and the regrowth
 * clock runs only where the doc says the hull can regrow — inside a Spore
 * Veil or by a Bastion — so a Spinner in the field is a Spinner with what it
 * brought.
 */
export const MineMagazine = defineComponent({
  mines: Types.ui8,
  /** Seconds until the next mine is grown; only counts down at a nursery. */
  regrowRemainingS: Types.f32,
});

/**
 * A hull in the act of laying a mine — docs/systems-combat.md §6.
 *
 * Exists so the *laying* can be loud while the field is silent. Read by
 * acoustics as a SIG floor, exactly like a descent: you cannot lay a minefield
 * quietly, and a scout that hears construction-grade noise in open water and
 * finds no structure there has learned something worth knowing.
 */
export const Laying = defineComponent({
  remainingS: Types.f32,
});

/**
 * An authored, placed sound source — the taps of docs/mission-asset-recovery.md
 * §6: struck iron, in a worked pattern, on the interval.
 *
 * The carrier entity is the ordnance shape — Position, Acoustic, Owner, Health
 * and nothing else a hull would have — so the Echo Layer resolves it per
 * observer exactly like anything audible, and its Tier-3 classification names
 * *nothing*: no kind, no structure, no species, no faction. Audible, locatable,
 * and not a unit, as a property of the component signature rather than of any
 * new payload rule. The one thing it may give is the name of the `place` it is
 * the voice of (docs/ui-ux.md §10.5, #2567).
 *
 * Acoustics derives its SIG from this pattern the way it derives every SIG
 * from what the thing is doing: `sig` through each on-window, zero between
 * strikes and once silenced. A SIG-0 emitter is undetectable like anything
 * else at SIG 0 — the mix's absences are information (docs/audio-direction.md).
 */
export const StaticEmitter = defineComponent({
  /** The authored loudness of each strike window. */
  sig: Types.f32,
  /** Ticks from the start of one strike window to the start of the next. */
  periodTicks: Types.ui32,
  /** Ticks of each period the emitter is loud. */
  onTicks: Types.ui32,
  /** 1 while transmitting on its pattern; 0 once silenced. */
  active: Types.ui8,
  /**
   * One past the index in `world.placeNames` of the place whose own voice this
   * is, or 0 for a sound that belongs to nowhere (docs/ui-ux.md §10.5, #2567).
   */
  place: Types.ui8,
});

/**
 * A scripted party its mission says is never fought — docs/systems-combat.md
 * §4 (#1239). No gun auto-acquires a spared hull or structure and no deck
 * launches at one, and its own guns and decks volunteer nothing either. An
 * ordered attack still lands, and the first blow somebody fires wakes the
 * whole party (`wakeSpared`): shooting one is the player's decision rather
 * than the guns'. Set on a party's units and structures at install, from
 * `MissionParty.spared`; `party` is the party's index in its mission, so a
 * wake reaches the party and no further.
 */
export const Spared = defineComponent({ party: Types.ui8 });

/**
 * A transport's hold — docs/systems-echo.md §3, docs/units.md "The
 * transports". `berths` is the capacity the stat block lists; `used` is the
 * berths of hull aboard, and is what acoustics prices the load at
 * (`HOLD.SIG_PER_BERTH` a berth). Which hulls are aboard is `world.holds`,
 * a side table keyed by carrier, because a component holds numbers and a
 * hold holds a list.
 *
 * Carried only by the hulls whose stat block lists a `holdBerths`.
 */
export const Hold = defineComponent({
  berths: Types.ui8,
  used: Types.ui8,
});

/**
 * A hull aboard a carrier. The hull has no `Position` while it carries this —
 * that absence is what takes it out of every system (see systems/carrying.ts)
 * — and this is what remembers where it is: the carrier, whose position and
 * depth are its own for the trip, and whose death is its death.
 */
export const Carried = defineComponent({
  carrier: Types.eid,
});

/**
 * A hull closing on a carrier to board it. Steered by the carrying system
 * toward the carrier's position and depth until it is within boarding range;
 * dropped by any other order, as a harvest loop is.
 */
export const Embarking = defineComponent({
  carrier: Types.eid,
});

/**
 * A carrier's deck — docs/systems-combat.md §15, docs/units.md "The carriers".
 *
 * The opposite of `Hold` in the one way that matters: a hold takes hulls out
 * of the water and a deck puts them in. Carried only by the hulls whose stat
 * block lists a `flight`, and those are also the only unarmed hulls
 * `spawnUnit` gives a `Weapon` to — the deck is a carrier's fire control, and
 * an attack order on a carrier is an order to its flight.
 *
 * `aboard` is what is in the shed. What is in the water is `world.flights`,
 * and the stat block's `capacity` bounds the two **together**, so a full
 * flight rebuilds nothing.
 */
export const Flightdeck = defineComponent({
  /** Craft ready to launch. */
  aboard: Types.ui8,
  /** Seconds left on the current rebuild; 0 when the deck is at capacity. */
  rebuildRemainingS: Types.f32,
  /** Seconds until this deck may launch again (FLIGHT.LAUNCH_INTERVAL_S). */
  launchRemainingS: Types.f32,
  /**
   * How many craft this deck has ever launched.
   *
   * The ring index, and the reason it is a counter rather than a random
   * bearing: where a craft enters the water has to be a function of the
   * simulation's own history or two runs of the same match diverge, which is
   * what `stateHash.ts` exists to catch.
   */
  launched: Types.ui32,
});

/**
 * A craft in the water — the other half of `Flightdeck`.
 *
 * A craft is an ordinary hull in every system: it has a Position, it is heard,
 * it is shot at, it shoots. What this component adds is the three bounds
 * §15 puts on it — the carrier it is guided by, the cell it runs on, and the
 * place on its carrier's station ring it holds when there is nothing to do —
 * and the fact of carrying it is what refuses the craft an order of its own
 * (`Match.owns`) and a depth order of any kind (`Match.orderDepth`).
 */
export const Craft = defineComponent({
  /** The carrier whose deck built it. Its death is this craft's death. */
  carrier: Types.eid,
  /** Seconds of cell left. At zero the craft stops — nobody killed it. */
  enduranceRemainingS: Types.f32,
  /** Which place on the carrier's station ring this craft holds; fixed at launch. */
  station: Types.ui8,
});

/**
 * The Spire's grant on a clock — what an Antiphon lands, lands with +1 PR
 * for HULL_EFFECTS.ANTIPHON.GRANT_S (docs/units.md). Counted down by the
 * carrying system and read by auras into the same max-never-sum chain the
 * Spire, the Cantus and the Sower resolve in, so a landed hull under a
 * Cantus has rented one band, not two. Removed at zero: it does not renew.
 */
export const LandingGrant = defineComponent({
  remainingS: Types.f32,
  bonus: Types.ui8,
});
