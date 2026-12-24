/**
 * Environmental hazards — docs/hazards.md.
 *
 * Terrain until now has been a static biome grid that sets PF and never
 * changes. Hazards are what make the map an *actor* rather than a backdrop.
 *
 * **Every hazard warns before it acts.** That is a design constraint, not
 * polish: `CLAUDE.md` fixes the target emotion as "dread, not confusion", and
 * an unannounced instant kill teaches a player that the map is arbitrary
 * rather than that it is dangerous. The warning phase is sized so a Harvester
 * — the slowest thing in the roster — can clear the radius from its centre.
 *
 * Two hazards are implemented, chosen to exercise opposite ends of the
 * framework:
 *
 * - **Geothermal Vent Eruptions** (§1) are positional, damaging, and *loud*:
 *   a hull caught in the plume takes damage, is thrown outward, and is spiked
 *   to SIG 55 through the ordinary acoustic path. Being hurt and being found
 *   are the same moment, which is this game's whole thesis applied to weather.
 * - **Resonance Storms** (§5) are area-wide, temporary, and an attack on
 *   *information* rather than on hulls. They multiply PF inside their area,
 *   which reaches detection as a write to the per-cell array the Echo Layer
 *   already reads — no new code path, and biome and storm compose for free.
 *
 * The remaining six are listed in docs/hazards.md with a status marker.
 */

import {
  DRIFT,
  Faction,
  FLORA,
  FaunaSpecies,
  HAZARDS,
  HazardPhase,
  LossCause,
  SILENT_RUNNING,
  statsFor,
  type HazardKind,
  type HazardState,
  type UnitKind,
} from '@echoes/shared';
import { hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  Acoustic,
  Fauna,
  Health,
  Owner,
  Position,
  Structure,
  Unit,
  Velocity,
} from '../components.ts';
import type { PropagationModifier } from '../terrain.ts';
import { economyFor, type SimWorld } from '../world.ts';
import { corridorModifiers } from './standingWave.ts';
import { postureStopsWork } from './work.ts';

/**
 * Everything a hazard can act on.
 *
 * Its own query rather than the separation system's `unitGrid`, which holds
 * **units only** and bails out entirely below two of them. Borrowing it meant
 * structures were never found: `STRUCTURE_DAMAGE_MULTIPLIER` existed, was
 * documented, and could never fire, so buildings quietly took no eruption
 * damage at all.
 *
 * A linear scan is the right shape here. Hazards are few and their radii are
 * small, so this is a few hundred distance checks a tick — cheaper than
 * maintaining a second spatial index, and impossible to leave stale.
 */
const affected = defineQuery([Position, Health, Owner]);

/** Per-phase durations for a kind, in seconds. */
interface Cycle {
  dormantS: number;
  warningS: number;
  activeS: number;
  decayS: number;
}

const CYCLES: Partial<Record<HazardKind, Cycle>> = {
  'geothermal-eruption': {
    dormantS: HAZARDS.ERUPTION.DORMANT_S,
    warningS: HAZARDS.ERUPTION.WARNING_S,
    activeS: HAZARDS.ERUPTION.ACTIVE_S,
    decayS: HAZARDS.ERUPTION.DECAY_S,
  },
  'resonance-storm': {
    dormantS: HAZARDS.STORM.DORMANT_S,
    warningS: HAZARDS.STORM.WARNING_S,
    activeS: HAZARDS.STORM.ACTIVE_S,
    decayS: HAZARDS.STORM.DECAY_S,
  },
  'cold-shock': {
    dormantS: HAZARDS.COLD_SHOCK.DORMANT_S,
    warningS: HAZARDS.COLD_SHOCK.WARNING_S,
    activeS: HAZARDS.COLD_SHOCK.ACTIVE_S,
    decayS: HAZARDS.COLD_SHOCK.DECAY_S,
  },
};

/** A hazard the simulation is running. */
export interface Hazard {
  id: number;
  kind: HazardKind;
  x: number;
  y: number;
  radiusM: number;
  phase: HazardPhase;
  /** Seconds spent in the current phase. */
  elapsedS: number;
  /**
   * Which way a current flows, in radians, for `cold-shock` sites.
   *
   * Converted from the map's authored degrees once, here, so the per-tick path
   * never pays a conversion. Zero for every other kind, which is harmless
   * because nothing else reads it.
   */
  flowRad: number;
  /**
   * Seconds a blast is holding this field open for. Kelp only — counts down
   * every tick. Thermal cutters are tracked separately, because they hold a
   * field open rather than buying it a fixed span.
   */
  suppressedS: number;
  /**
   * Progress toward a Bathyarch hull cutting this field open, in seconds of
   * continuous presence, capped at `HAZARDS.KELP.BATHYARCH_BURN_S`.
   *
   * Charges while they are inside and bleeds when they are not, so the field
   * comes apart slowly and closes slowly. That is what makes burning a
   * commitment rather than a thing that happens because somebody walked past.
   */
  burnedS: number;
  /**
   * Whether a cutter's burn is holding this field open. Kelp only.
   *
   * Set when `burnedS` reaches `BATHYARCH_BURN_S` and cleared when it bleeds
   * back to zero, so a canopy the cutters opened stays open while it closes
   * (#1425, docs/hazards.md §4: "closes just as slowly once they go"). Without
   * it the field shut on the first tick below full, and `burnedS` alone cannot
   * say which way it is moving: three seconds in is a canopy half cut on the
   * way up and half grown back on the way down.
   */
  burnHeld: boolean;
  /**
   * Standing crop, 0 to 1 — docs/systems-flora.md §1. Kelp only; 1 for every
   * other kind, which is harmless because nothing else reads it.
   *
   * The bed's canopy, and the one number the flora economy is built on: it is
   * what the field masks with (PF ramps from the biome's 0.55 at full to 0.90
   * bare), what it grips with (drag and drag-SIG scale with it together), and
   * from wave 3 what it pays. **The crop is the cover** — harvesting Biomass
   * here spends the map's concealment, which is the argument about sound this
   * account never had.
   *
   * The raw figure, which regrowth, sowing, the cutter and the reactor write.
   * The grid, the grip and the phase read it rounded to a step (`standingCrop`);
   * `standingCropOf` names the readers outside this module that take it raw,
   * and why.
   */
  crop: number;
  /**
   * Canopy a Commune sowing has bought and not yet laid down, as a fraction of
   * a full field — docs/systems-flora.md §2.
   *
   * An accumulator rather than a timer, so two hulls sowing one bed owe it
   * half a canopy and take twice as long to lay it, and neither sowing can
   * clip or cancel the other. Drained at `SOW_RESTORE / SOW_SPREAD_S` a
   * second by the regrowth branch, on top of whatever the water is growing
   * back on its own — a sown bed in Failing water still recovers, which is
   * the point of sowing at all.
   */
  sownRemaining: number;
  /**
   * Extra dormancy bought by a Bathyarch presence.
   *
   * doc §1: "Bathyarch can stabilize vents for energy boosts". Stabilising is
   * a *delay*, not a cancellation — a stabilised vent still erupts eventually,
   * so holding one is a commitment rather than a solved problem.
   */
  stabilisedS: number;
}

/**
 * Hazards with no cycle at all — always on, and stopped only by something
 * actively holding them back.
 *
 * Kelp is the first of these. An eruption fires and subsides, a current runs
 * and slackens; kelp is simply *there* (docs/hazards.md §4), so there is no
 * dormant phase for it to wait in. It sits Active for the whole match and
 * drops to Dormant only while suppressed, which is exactly what that phase has
 * always meant: visible as a site, doing nothing.
 */
const PERMANENT: ReadonlySet<HazardKind> = new Set<HazardKind>(['kelp-entanglement']);

/** Does this kind begin its match already acting, rather than dormant? */
export function isPermanent(kind: HazardKind): boolean {
  return PERMANENT.has(kind);
}

/** Hazards the framework knows how to run. The rest are sites only. */
export function isSimulated(kind: HazardKind): boolean {
  return CYCLES[kind] !== undefined || PERMANENT.has(kind);
}

/**
 * How long this kind waits before it first stirs, in seconds. Zero for a
 * hazard with no cycle to wait in.
 *
 * Exported for `Match.seedHazards`, which staggers each site into its dormancy
 * so a map's hazards do not all fire together. That stagger has to scale by
 * *this kind's* wait: scaling every kind by the eruption's meant a storm could
 * only ever begin somewhere in the first 55 s of a 100 s dormancy, so every
 * storm on a map started in the back half of its own cycle and the stagger
 * quietly did a third of its job.
 */
export function dormantSecondsFor(kind: HazardKind): number {
  return CYCLES[kind]?.dormantS ?? 0;
}

/**
 * Where in its cycle a site starts the match so that one Active phase begins
 * `activeAtS` seconds in: the phase and the seconds already spent in it. It
 * lands a tick late per phase change before it, because a phase change
 * restarts the clock at zero; not compensated here, so map data does not
 * carry the system's rounding.
 *
 * For a mission that hangs a beat on an eruption (#1312). The match is phased,
 * not the cycle stretched, so the vent keeps its published interval before and
 * after the pinned eruption. The positional stagger cannot do this: it moves
 * whenever a cycle constant or a site does, and a fixed beat then meets a
 * dormant vent. A Consortium hold still delays it (doc §1), as it would any
 * eruption.
 *
 * Undefined for a kind with no cycle.
 */
export function phaseFor(
  kind: HazardKind,
  activeAtS: number
): { phase: HazardPhase; elapsedS: number } | undefined {
  const cycle = CYCLES[kind];
  if (cycle === undefined) return undefined;
  const periodS = cycle.dormantS + cycle.warningS + cycle.activeS + cycle.decayS;
  // Position in the cycle at 0 s, measured from the start of a dormancy.
  let atS = (((cycle.dormantS + cycle.warningS - activeAtS) % periodS) + periodS) % periodS;
  const phases: Array<[HazardPhase, number]> = [
    [HazardPhase.Dormant, cycle.dormantS],
    [HazardPhase.Warning, cycle.warningS],
    [HazardPhase.Active, cycle.activeS],
    [HazardPhase.Decay, cycle.decayS],
  ];
  for (const [phase, spanS] of phases) {
    if (atS < spanS) return { phase, elapsedS: atS };
    atS -= spanS;
  }
  return { phase: HazardPhase.Dormant, elapsedS: 0 };
}

/**
 * How long the current phase lasts for this hazard, right now.
 *
 * Not a constant, because a Consortium presence lengthens a vent's dormancy
 * (doc §1). The warning is the nominal one for every player: a Hadron listener
 * used to lengthen it too, and the public ring jumped back the moment one came
 * near, which told everybody a Hadron hull was there (#1303). Hadron's
 * prediction is now its own early telegraph, `hazardStatesFor`.
 */
function phaseDuration(hazard: Hazard): number {
  const cycle = CYCLES[hazard.kind];
  if (cycle === undefined) return Infinity;
  switch (hazard.phase) {
    case HazardPhase.Dormant:
      return cycle.dormantS + hazard.stabilisedS;
    case HazardPhase.Warning:
      return cycle.warningS;
    case HazardPhase.Active:
      return cycle.activeS;
    case HazardPhase.Decay:
      return cycle.decayS;
  }
}

/**
 * How far ahead a Hadron listener hears this hazard stir, in seconds: §1's
 * "can predict eruptions via resonance sensors". Vents only.
 */
function hadronForesightS(hazard: Hazard): number {
  return hazard.kind === 'geothermal-eruption' ? HAZARDS.ERUPTION.HADRON_WARNING_BONUS_S : 0;
}

/**
 * Is this body running thermal cutters?
 *
 * The one fact three rules read, and the reason it is a function: a canopy
 * opening, a crop being taken and the noise of taking it are three consequences
 * of a single thing happening, and #653 was what it costs to answer the same
 * question three times. A field used to come apart under a hull that took no
 * crop, and charge cutter SIG to a hull that was cutting nothing.
 *
 * Four clauses, each of which some rule already had:
 *
 * - **Consortium.** Thermal cutters are their gear (docs/hazards.md §4).
 * - **Alive.** A wreck cuts nothing.
 * - **A hull, not a building.** `affected` is every owned body on the map,
 *   which includes structures — and a Consortium *bio-reactor* standing in the
 *   bed it renders would otherwise cut it too, at 20 a minute on top of the 12
 *   it was already taking, and hold that bed open the whole time it ran.
 *   Thermal cutters are something a hull carries.
 * - **Not on Silent Running, nor with its drive cut.** A hull that has shut
 *   its systems down is not running industrial machinery, which is
 *   bloom-share's rule (#243, "silence stops the work") applied to the one
 *   navy whose answer to kelp is to destroy it, and since #1237 a drive cut
 *   stops it as silence does (docs/systems-echo.md §6). Either posture is
 *   how a Consortium hull can be quiet in kelp, which doc §4's "a hull
 *   sitting still in kelp is silent, and hidden" promises every navy and the
 *   unconditional cutter SIG used to deny theirs.
 */
function isCutting(world: SimWorld, eid: number): boolean {
  if (Owner.faction[eid] !== Faction.Bathyarch) return false;
  if (Health.hp[eid]! <= 0) return false;
  if (!hasComponent(world, Unit, eid)) return false;
  return !postureStopsWork(world, eid);
}

/**
 * The nearest Consortium hull actually cutting this field, or -1.
 *
 * Nearest rather than any, so the one cut a field pays per tick has a single
 * deterministic claimant: massing hulls on a bed buys nothing but exposure,
 * exactly as massing gardeners on a bloom node does. The burn reads the same
 * walk for its own answer — whether there is a cutter here at all — because
 * the two questions used to be two passes over every owned body on the map.
 */
function nearestCutter(world: SimWorld, hazard: Hazard): number {
  const entities = affected(world);
  let best = -1;
  let bestD2 = Infinity;
  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;
    if (!isCutting(world, eid)) continue;
    const dx = Position.x[eid]! - hazard.x;
    const dy = Position.y[eid]! - hazard.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > hazard.radiusM * hazard.radiusM || d2 >= bestD2) continue;
    bestD2 = d2;
    best = eid;
  }
  return best;
}

/**
 * Does a navy have a hull within `radiusM` of this hazard?
 *
 * A unit only. A creature is spawned with faction 0, which is the
 * Consortium's, and ordnance carries its owner's faction though it is nobody's
 * presence — the Echo pass's own rule: "ordnance carries an Owner but no
 * honest faction, and a creature belongs to nobody" (#1304). Counting them
 * stabilised every vent animals grazed near, with no Consortium player in the
 * match. A structure is presence but not a hull: stabilising is "a Consortium
 * hull standing in the vein band" (docs/factions.md, the Thermal Lance), a
 * commitment a building cannot make, and a half-built one held the vent
 * back with nothing on station (#1311).
 */
function anyHullWithin(
  world: SimWorld,
  hazard: Hazard,
  faction: Faction,
  radiusM: number
): boolean {
  const entities = affected(world);
  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;
    if (Owner.faction[eid] !== faction) continue;
    if (Health.hp[eid]! <= 0) continue;
    if (!hasComponent(world, Unit, eid)) continue;
    const dx = Position.x[eid]! - hazard.x;
    const dy = Position.y[eid]! - hazard.y;
    if (dx * dx + dy * dy <= radiusM * radiusM) return true;
  }
  return false;
}

/**
 * Advance every hazard and apply what the active ones do.
 *
 * Ordered deliberately: phases advance first, then effects are applied from
 * the *new* phase, so a hazard that became Active this tick acts this tick
 * rather than one tick late.
 */
export function hazardsSystem(world: SimWorld, destroyed: number[]): void {
  const dt = world.dt;
  if (world.hazards.length === 0) return;

  let modifiersChanged = false;

  for (const hazard of world.hazards) {
    if (!isSimulated(hazard.kind)) continue;

    // Bathyarch stabilisation, doc §1. Applied while dormant only: once a vent
    // is warming up, nobody is holding it back.
    //
    // Not within Hadron's foresight of stirring, either (doc §1, "What the
    // telegraph tells whom"): a Hadron listener has already been told this
    // vent warns in so many seconds, and a hold that moved it then would jump
    // that ring, telling Hadron a Consortium hull had arrived unheard.
    if (
      hazard.phase === HazardPhase.Dormant &&
      hazard.kind === 'geothermal-eruption' &&
      phaseDuration(hazard) - hazard.elapsedS > hadronForesightS(hazard)
    ) {
      if (anyHullWithin(world, hazard, Faction.Bathyarch, hazard.radiusM)) {
        hazard.stabilisedS = Math.min(
          HAZARDS.ERUPTION.BATHYARCH_STABILISE_S,
          hazard.stabilisedS + dt
        );
        // The "energy boost" half of doc §1 is paid in Thermal Draw capacity
        // by the thermal system, which is what "energy" means now that the
        // power resource exists. This system owns only the *stabilising*.
      }
    }

    // Kelp does not advance through phases; it grips or it does not. Doc §4:
    // a blast tears the canopy open and a Bathyarch hull holds it open with
    // thermal cutters, so suppression is refreshed while they stand in it and
    // lapses shortly after they leave. Burning a path is a commitment to stay.
    if (hazard.kind === 'kelp-entanglement') {
      // The bed grows back, on docs/bestiary.md §6's own band table
      // (docs/systems-flora.md §3): full rate in Healthy water, the row's own
      // −40% in Strained, and nothing at Failing or below. The water that
      // stops breeding animals is the water that stops growing the crop that
      // feeds them, so this reads the same ladder `Match.repopulate` does
      // rather than a second copy of it.
      //
      // Regrowth is the only thing that moves crop until wave 3, and every bed
      // starts full, so on a map nobody has cut this is a comparison that
      // fails and nothing else.
      if (hazard.crop < 1) {
        let grown = hazard.crop + regrowthPerS(world, hazard) * dt;
        // And whatever a Commune sowing has bought and not yet laid down
        // (docs/systems-flora.md §2). On top of the natural rate rather than
        // instead of it, and unscaled by the water's band: a sowing is seed
        // somebody carried here, so a sown bed recovers even in water that
        // has stopped growing anything on its own. That is what sowing is
        // *for*.
        if (hazard.sownRemaining > 0) {
          const laid = Math.min(
            hazard.sownRemaining,
            (FLORA.SOW_RESTORE / FLORA.SOW_SPREAD_S) * dt
          );
          hazard.sownRemaining -= laid;
          grown += laid;
        }
        if (grown > hazard.crop && writeCrop(hazard, grown)) modifiersChanged = true;
      } else if (hazard.sownRemaining > 0) {
        // A full canopy cannot hold more. The debt is forgiven rather than
        // banked, so a bed sown while it is whole is seed spent on nothing —
        // which is the honest price of sowing early.
        hazard.sownRemaining = 0;
      }
      // Who is cutting here, asked once (#653). The burn wants to know whether
      // there is a cutter at all and the cut below wants to know which one, and
      // both used to walk every owned body on the map to find out — the burn
      // over a predicate that tested faction and presence and nothing else, so
      // a hull on Silent Running and a *building* each held a canopy open.
      const cutter = nearestCutter(world, hazard);
      hazard.burnedS =
        cutter >= 0
          ? Math.min(HAZARDS.KELP.BATHYARCH_BURN_S, hazard.burnedS + dt)
          : Math.max(0, hazard.burnedS - dt);
      if (hazard.burnedS >= HAZARDS.KELP.BATHYARCH_BURN_S) hazard.burnHeld = true;
      else if (hazard.burnedS <= 0) hazard.burnHeld = false;
      // And what comes off the canopy is worth something (#565,
      // docs/systems-flora.md §2). The burn has always opened a field without
      // *taking* anything; after wave 1 there is a crop to take, so cutting
      // finally pays for itself — badly, on purpose.
      //
      // Note what the two rules charge: the hull banks `CUTTER_YIELD` of what
      // it cut, and the region is charged for **all** of it. That gap is the
      // difference between harvesting a bed and destroying one, and it is why
      // a cutter is the fastest way to wreck water you do not want anybody
      // else hiding in.
      //
      // Here rather than in flora.ts with the reactor, because the fact this
      // needs — a Consortium hull standing inside this field — is one the
      // hazard tick has already computed for the burn above. A second pass
      // over every field and every hull to learn it again would be the same
      // walk twice on the 60 Hz path.
      if (hazard.crop > 0) {
        if (cutter >= 0) {
          const standing = hazard.crop * FLORA.FULL_CROP_BIOMASS;
          const cut = Math.min(standing, (FLORA.CUTTER_CROP_PER_MIN / 60) * dt);
          if (writeCrop(hazard, hazard.crop - cut / FLORA.FULL_CROP_BIOMASS)) {
            modifiersChanged = true;
          }
          world.drift.recordHarvest(hazard.x, hazard.y, cut);
          const yieldScale = world.drift.yieldMultiplier(hazard.x, hazard.y);
          economyFor(world, Owner.slot[cutter]!).biomass += cut * FLORA.CUTTER_YIELD * yieldScale;
        }
      }
      hazard.suppressedS = Math.max(0, hazard.suppressedS - dt);
      // A stripped bed is not a weak hazard, it is bare ground
      // (docs/systems-flora.md §1) — so an empty canopy opens the field on the
      // same terms a blast or a cutter does, and closes it again as the bed
      // regrows.
      const open = hazard.burnHeld || hazard.suppressedS > 0 || standingCrop(hazard.crop) <= 0;
      hazard.phase = open ? HazardPhase.Dormant : HazardPhase.Active;
      continue;
    }

    hazard.elapsedS += dt;
    const duration = phaseDuration(hazard);
    if (hazard.elapsedS >= duration) {
      hazard.elapsedS = 0;
      const before = hazard.phase;
      hazard.phase = nextPhase(hazard.phase);
      // Stabilisation is spent by the eruption it delayed.
      if (before === HazardPhase.Dormant) hazard.stabilisedS = 0;
      if (affectsPropagation(hazard.kind)) modifiersChanged = true;
    }

    applyEffects(world, hazard, dt, destroyed);
  }

  if (modifiersChanged) rebuildPropagation(world);
}

function nextPhase(phase: HazardPhase): HazardPhase {
  switch (phase) {
    case HazardPhase.Dormant:
      return HazardPhase.Warning;
    case HazardPhase.Warning:
      return HazardPhase.Active;
    case HazardPhase.Active:
      return HazardPhase.Decay;
    case HazardPhase.Decay:
      return HazardPhase.Dormant;
  }
}

function affectsPropagation(kind: HazardKind): boolean {
  return kind === 'resonance-storm';
}

/**
 * Rewrite the terrain's PF array from everything currently modifying it —
 * storms *and* Tetherjelly fields, gathered together because
 * `applyPropagationModifiers` replaces the whole set, and two writers each
 * replacing it with only their own half would silently erase each other.
 *
 * Two sources on two cadences, one rebuild: storm modifiers change on phase
 * boundaries (a few times a minute), jelly modifiers only when a cluster dies
 * (docs/bestiary.md §4 — they never return, so the set only ever shrinks).
 * Exported for the death path: `Match.reap` calls this when a jelly dies, so
 * a burned lane's PF rises on the tick the cluster comes apart rather than at
 * the next storm boundary. Recomputing from the biome rather than inverting
 * keeps every combination exact, however storms and fields overlap.
 */
export function rebuildPropagation(world: SimWorld): void {
  const mods: PropagationModifier[] = [];
  for (const hazard of world.hazards) {
    if (!affectsPropagation(hazard.kind)) continue;
    if (hazard.phase !== HazardPhase.Active && hazard.phase !== HazardPhase.Decay) continue;
    mods.push({
      x: hazard.x,
      y: hazard.y,
      radiusM: hazard.radiusM,
      // Decay tapers rather than stopping dead, so resolution recovers over a
      // few seconds instead of snapping back mid-engagement.
      scale: hazard.phase === HazardPhase.Active ? HAZARDS.STORM.PF_MULTIPLIER : stormTaper(),
    });
  }
  // Living terrain: each surviving cluster subtracts its delta (§4's additive
  // −0.10 — see PropagationModifier for why it is not a scale factor).
  // Id order is safe here, though spawn order is the rule (#1279): every
  // delta is the same constant, so the order cannot change a sum's bits.
  for (let eid = 0; eid <= world.maxEid; eid++) {
    if (!hasComponent(world, Fauna, eid)) continue;
    if (Fauna.species[eid] !== FaunaSpecies.Tetherjelly) continue;
    if (Health.hp[eid]! <= 0) continue;
    mods.push({
      x: Position.x[eid]!,
      y: Position.y[eid]!,
      radiusM: DRIFT.JELLY_RADIUS_M,
      delta: -DRIFT.JELLY_PF_DELTA,
    });
  }
  // A third source, and the slowest of the lot: a kelp bed thinned below full
  // canopy stops masking (docs/systems-flora.md §1). An additive delta rather
  // than a `set`, for the reason the Tetherjelly's is one — a bed is *water
  // with less kelp in it*, so a storm standing over a half-cut plateau still
  // degrades what is left, and a field authored over ground that is not Kelp
  // Forest thins that ground by the same amount instead of overwriting it.
  //
  // Read from the quantised crop, never the raw figure: this rebuild runs on
  // storm boundaries and jelly deaths as well as on crop steps, and all three
  // have to write the same PF for the same canopy.
  for (const hazard of world.hazards) {
    if (hazard.kind !== 'kelp-entanglement') continue;
    const delta = cropPropagationDelta(hazard.crop);
    if (delta === 0) continue;
    mods.push({ x: hazard.x, y: hazard.y, radiusM: hazard.radiusM, delta });
  }
  // A fourth source on a fourth cadence: a Standing Wave corridor closes when
  // its second node completes and falls when either node does, and
  // `standingWaveSystem` reports both so `Match` rebuilds on that tick. Listed
  // last, and it would not matter if it were first — a corridor's figure is
  // a `set`, and `propagationAtCell` composes a set after everything else.
  mods.push(...corridorModifiers(world));
  world.terrain.applyPropagationModifiers(mods);
}

/**
 * Crop, rounded to the step the PF grid is written from.
 *
 * See `FLORA.CROP_PF_STEPS`: the grid is a whole-map recompute, so a bed pays
 * for one at most this many times a match rather than once a tick.
 */
function cropStep(crop: number): number {
  return Math.round(crop * FLORA.CROP_PF_STEPS);
}

/**
 * How much a bed's PF rises above the biome it stands on, given its crop.
 *
 * Linear between the two ends docs/systems-flora.md §1 fixes — 0.55 with a
 * full canopy, 0.90 bare — so half a canopy masks halfway to a bare plateau.
 * Zero at full crop, which is why a match where nothing harvests pays nothing
 * for this at all: the modifier is never even listed.
 */
function cropPropagationDelta(crop: number): number {
  return (FLORA.BARE_CROP_PF - FLORA.FULL_CROP_PF) * (1 - standingCrop(crop));
}

/**
 * A bed's canopy as the cover reads it: the crop, rounded to the step the PF
 * grid is written from.
 *
 * The grid is quantised because it is a whole-map recompute (see
 * `FLORA.CROP_PF_STEPS`), and if the grip and the phase read the raw figure
 * instead they would disagree with it at the edges — a bed regrowing at 4% a
 * minute is above zero a tick after it is stripped, so a field the map masks
 * as bare ground would be gripping hulls again, and charging a Consortium
 * cutter the full `CUTTER_SIG` for cutting a canopy of two hundredths of a per
 * cent. Below half a step there is no canopy in any reading of the cover: the
 * grid, the grip, the phase, `bedAt` and bloom-share. What moves the crop —
 * regrowth and the cutter here, the reactor in flora.ts — reads the raw
 * figure, and `standingCropOf` names the readers outside this module that do.
 */
function standingCrop(crop: number): number {
  return cropStep(crop) / FLORA.CROP_PF_STEPS;
}

/**
 * The bed a point stands in, thickest canopy first, or `undefined` for open
 * ground — docs/systems-flora.md §2.
 *
 * Thickest rather than nearest, and for the grip's reason: where fields
 * overlap, what a hull is standing in is the kelp that is actually there. A
 * bed stripped to nothing is not a bed, so a hull over bare ground cannot sow
 * "the field" it is technically inside — which is §2's "sowing restores a bed;
 * it does not create one" arriving without a second rule to state it.
 */
export function bedAt(world: SimWorld, x: number, y: number): Hazard | undefined {
  let best: Hazard | undefined;
  let thickest = 0;
  for (const hazard of world.hazards) {
    if (hazard.kind !== 'kelp-entanglement') continue;
    const standing = standingCrop(hazard.crop);
    if (standing <= thickest) continue;
    const dx = x - hazard.x;
    const dy = y - hazard.y;
    if (dx * dx + dy * dy > hazard.radiusM * hazard.radiusM) continue;
    best = hazard;
    thickest = standing;
  }
  return best;
}

/**
 * How fast a bed is putting canopy back, as a fraction of a full field per
 * second — docs/systems-flora.md §3.
 *
 * Exported, and the only statement of the rate anywhere, because two things
 * now read it and they are required to agree: the regrowth branch above,
 * which spends it on the canopy, and bloom-share, which is *defined* as the
 * interest this number is (docs/systems-flora.md §2). A second copy would
 * make "a tended bed pays up to what it regrows and no more" a coincidence
 * that held until somebody retuned one of them.
 *
 * Zero in Failing water and below, which is wave 2's band ladder rather than
 * a rule of its own: the water that stops breeding animals is the water that
 * stops growing the crop that feeds them.
 */
export function regrowthPerS(world: SimWorld, hazard: Hazard): number {
  return (FLORA.REGROWTH_PER_MIN / 60) * world.drift.spawnRate(hazard.x, hazard.y);
}

/**
 * A bed's canopy, as anything outside this module reads the cover.
 *
 * Exported for bloom-share, which pays by the canopy standing and so has to
 * see the same quantised figure the PF grid, the grip and the phase do — see
 * `standingCrop` for why the raw number is not that figure.
 *
 * Three readers outside take the raw `crop` instead, each on purpose (#997):
 *
 * - The bio-reactor (flora.ts) renders the crop and writes back the raw
 *   figure less what it took, so it reads the figure it writes.
 * - The Drift's restock rate (`Match.cropDensityAt`) scales a draw by a
 *   region's mean crop. Nothing that rate decides has to agree with the grid,
 *   the grip or the phase, which is what `standingCrop` is for, and a bed held
 *   a rounding error above bare moves it by a rounding error. The two readings
 *   differ by at most half a step (`FLORA.CROP_PF_STEPS`).
 * - The state hash (stateHash.ts) mixes every float by its exact bits; a
 *   rounding would let two runs that diverged inside one step agree at a
 *   checkpoint.
 */
export function standingCropOf(hazard: Hazard): number {
  return standingCrop(hazard.crop);
}

/**
 * Set a bed's standing crop, rebuilding PF only when the canopy has actually
 * moved a step — docs/systems-flora.md §1.
 *
 * The one way crop changes. Later waves call it from the reactor, the cutter
 * and regrowth; wave 1 ships it with no caller but the tests, because the
 * property worth pinning first is that thinning a bed un-hides the water.
 */
export function setKelpCrop(world: SimWorld, hazard: Hazard, crop: number): void {
  if (writeCrop(hazard, crop)) rebuildPropagation(world);
}

/**
 * Write a bed's crop and say whether the PF grid now disagrees with it.
 *
 * The rebuild is deliberately not done here: `hazardsSystem` regrows every bed
 * on the map in one pass and already batches its rebuild to the foot of the
 * tick, and a per-bed rebuild inside that loop would walk the whole grid once
 * per field for a change no listener could hear.
 */
function writeCrop(hazard: Hazard, crop: number): boolean {
  if (hazard.kind !== 'kelp-entanglement') return false;
  const next = Math.max(0, Math.min(1, crop));
  const before = cropStep(hazard.crop);
  hazard.crop = next;
  return cropStep(next) !== before;
}

/** Half-way back toward transparent, for the decay phase. */
function stormTaper(): number {
  return (HAZARDS.STORM.PF_MULTIPLIER + 1) / 2;
}

function applyEffects(world: SimWorld, hazard: Hazard, dt: number, destroyed: number[]): void {
  if (hazard.phase !== HazardPhase.Active && hazard.phase !== HazardPhase.Decay) return;
  // Decay does half damage: subsiding, not stopped.
  const taper = hazard.phase === HazardPhase.Active ? 1 : 0.5;

  if (hazard.kind === 'kelp-entanglement') return; // drag is read, never applied
  if (hazard.kind === 'geothermal-eruption') applyEruption(world, hazard, dt * taper, destroyed);
  else if (hazard.kind === 'resonance-storm') applyStorm(world, hazard, dt * taper, destroyed);
  else if (hazard.kind === 'cold-shock') applyCurrent(world, hazard, dt * taper);
}

/** Reused across hulls and ticks, like movement's — the drift allocates nothing. */
const drift = { x: 0, y: 0 };

/**
 * Cold shock currents — docs/hazards.md §8.
 *
 * The first *sustained* force in the game, and the first directional one. An
 * eruption shoves you away from a point for four seconds; a current carries you
 * one way for forty, which is what makes it something a player routes around
 * rather than only flees.
 *
 * Displacement, never momentum. Hulls in this simulation steer at their target
 * every tick and carry no inertia, so a pushed hull re-aims next tick and crabs
 * across the flow instead of being knocked off it — which is exactly "can push
 * units off course" (doc §8) and costs the simulation no energy it would then
 * have to take back out (see separation.ts on why that matters).
 *
 * Unlike eruption knockback this goes through `resolveStep`, so the water does
 * not push a hull into ground it does not fit in. Knockback predates ground and
 * still only clamps to the map; worth aligning, but that is a change to the
 * eruption's behaviour and not this one's.
 */
function applyCurrent(world: SimWorld, hazard: Hazard, dt: number): void {
  const flowX = Math.cos(hazard.flowRad);
  const flowY = Math.sin(hazard.flowRad);
  const push = HAZARDS.COLD_SHOCK.DRIFT_MPS * dt;
  const terrain = world.terrain;
  const entities = affected(world);

  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;
    if (Health.hp[eid]! <= 0) continue;
    // Anchored, exactly as they are against knockback.
    if (hasComponent(world, Structure, eid)) continue;
    // "Hadron unaffected (mag-propulsion)" — doc §8. The one hazard a faction
    // simply ignores: no drift here, and no speed or SIG cost below.
    if (Owner.faction[eid] === Faction.Hadron) continue;
    // "Abyssal creatures freeze briefly" — doc §8. Frozen means still, so the
    // water does not carry them either; faunaSystem holds them in place for
    // the same reason and reads the same helper.
    if (hasComponent(world, Fauna, eid)) continue;

    const x = Position.x[eid]!;
    const y = Position.y[eid]!;
    const dx = x - hazard.x;
    const dy = y - hazard.y;
    if (dx * dx + dy * dy > hazard.radiusM * hazard.radiusM) continue;

    terrain.resolveStep(x, y, x + flowX * push, y + flowY * push, Position.depth[eid]!, drift);
    Position.x[eid] = drift.x;
    Position.y[eid] = drift.y;
  }
}

/**
 * What a kelp field costs a hull: speed while it grips, SIG for pushing
 * through it, and SIG for cutting it.
 *
 * Returned rather than written, like `stormModifiers` and `currentModifiers`,
 * because SIG is rebuilt from scratch by the acoustics pass every tick.
 *
 * Doc §4's trade, and the reason kelp is a decision rather than mud: the biome
 * already masks at PF 0.55, so the field's only cost is *movement*. A hull that
 * stops is silent and hidden; a hull pushing through pays in proportion to how
 * hard the kelp is dragging on it, which makes the loudest thing in the
 * quietest biome a Cruiser in a hurry. Pelagia pay nothing at all, because
 * nothing drags on them — "moves freely" is both halves.
 *
 * Reads `Velocity` and `Unit`, so it may only be called for hulls.
 */
export function kelpModifiers(world: SimWorld, eid: number): { speed: number; sig: number } {
  const none = { speed: 1, sig: 0 };
  if (world.hazards.length === 0) return none;

  const x = Position.x[eid]!;
  const y = Position.y[eid]!;
  // The thickest canopy over this hull, where fields overlap: what grips is
  // the kelp that is actually there, and a bed cut to nothing beside a full
  // one does not thin its neighbour.
  //
  // Crop is tested rather than trusting the phase, because a bed stripped this
  // tick is bare from this tick — the phase catches up in `hazardsSystem`, and
  // in between a hull would otherwise still be paying cutter SIG for cutting a
  // canopy that is gone.
  //
  // And the two costs read different fields (#999). The grip is the Active
  // canopy's alone: a field burned or blasted open drags on nobody. The
  // cutters are paid in any field with a canopy standing, open or not,
  // because the cut in `hazardsSystem` reads no phase either — holding a
  // field open *is* cutting it, and §4's "park a hull where everyone can hear
  // its cutters" is the price of that. Gated on the phase, a cutter went quiet
  // six seconds in and kept banking crop.
  let crop = 0;
  let canopy = false;
  for (const hazard of world.hazards) {
    if (hazard.kind !== 'kelp-entanglement') continue;
    const standing = standingCrop(hazard.crop);
    if (standing <= 0) continue;
    const grips = hazard.phase === HazardPhase.Active && standing > crop;
    if (canopy && !grips) continue;
    const dx = x - hazard.x;
    const dy = y - hazard.y;
    if (dx * dx + dy * dy > hazard.radiusM * hazard.radiusM) continue;
    canopy = true;
    if (grips) crop = standing;
  }
  if (!canopy) return none;

  // Thermal cutters run whether the hull is moving or not — unlike drag,
  // cutting is work you are doing on purpose, and it is what stops burning
  // being a free counter to the map (doc §4). The same predicate the canopy
  // and the crop read, so a hull cannot be charged for cutters it is not
  // running (#653): before it, a Consortium hull on Silent Running paid 40 SIG
  // for a bed it was taking nothing from.
  const cutting = isCutting(world, eid) ? HAZARDS.KELP.CUTTER_SIG : 0;
  if (crop <= 0) return { speed: 1, sig: cutting };

  const faction = Owner.faction[eid];
  let speed: number;
  if (faction === Faction.Pelagia) speed = HAZARDS.KELP.PELAGIA_SPEED_MULTIPLIER;
  else if (faction === Faction.Hadron) speed = HAZARDS.KELP.HADRON_SPEED_MULTIPLIER;
  else if (faction === Faction.Directorate) speed = HAZARDS.KELP.DIRECTORATE_SPEED_MULTIPLIER;
  else speed = HAZARDS.KELP.BATHYARCH_SPEED_MULTIPLIER;

  // Large hulls shoulder through rather than slip past, whoever owns them —
  // but never worse than the faction already manages, so "moves freely" and
  // "tears through" are not quietly undone by building a Cruiser.
  const hull = statsFor(Unit.kind[eid] as UnitKind).hullLengthM;
  if (hull >= HAZARDS.KELP.LARGE_HULL_M && faction !== Faction.Pelagia) {
    speed = Math.min(speed, HAZARDS.KELP.LARGE_SPEED_MULTIPLIER);
  }

  // Half a canopy grips half as hard — docs/systems-flora.md §1. Applied last,
  // so it thins the *whole* grip including the large-hull floor, and applied to
  // the speed multiplier alone: the drag-SIG below is already a function of how
  // hard the field is pulling, so scaling one number scales both and the two
  // cannot drift apart. Pelagia stay at 1 whatever the crop, because nothing
  // was dragging on them to thin.
  speed = 1 - (1 - speed) * crop;

  const vx = Velocity.x[eid]!;
  const vy = Velocity.y[eid]!;
  // Stopped is silent: a hull that is not pushing is not working.
  if (vx === 0 && vy === 0) return { speed, sig: cutting };
  return { speed, sig: cutting + HAZARDS.KELP.DRAG_SIG * (1 - speed) };
}

/**
 * Tear the canopy open — doc §4's "explosions clear kelp temporarily".
 *
 * Called by the ordnance pass from inside a blast, which is the only place in
 * the simulation that knows a detonation happened somewhere. A field is
 * suppressed if the blast went off anywhere inside it; the canopy does not
 * open in proportion to how close the charge was, because a hole in kelp is a
 * hole.
 */
export function suppressKelpAt(world: SimWorld, x: number, y: number): void {
  for (const hazard of world.hazards) {
    if (hazard.kind !== 'kelp-entanglement') continue;
    const dx = x - hazard.x;
    const dy = y - hazard.y;
    if (dx * dx + dy * dy > hazard.radiusM * hazard.radiusM) continue;
    hazard.suppressedS = Math.max(hazard.suppressedS, HAZARDS.KELP.BLAST_CLEAR_S);
  }
}

/**
 * The current acting at a point, or undefined. Active phases only.
 *
 * Decay deliberately does not count here: a subsiding current still drifts (the
 * taper in `applyEffects` halves it) but stops freezing fauna and stops costing
 * speed and noise. Otherwise the tail of every current would be a second,
 * quieter hazard with no telegraph of its own.
 */
export function activeCurrentAt(world: SimWorld, x: number, y: number): Hazard | undefined {
  for (const hazard of world.hazards) {
    if (hazard.kind !== 'cold-shock') continue;
    if (hazard.phase !== HazardPhase.Active) continue;
    const dx = x - hazard.x;
    const dy = y - hazard.y;
    if (dx * dx + dy * dy <= hazard.radiusM * hazard.radiusM) return hazard;
  }
  return undefined;
}

/**
 * What a current costs a hull: speed always, SIG only if it fights.
 *
 * Returned rather than written, like `stormModifiers` and for the same reason —
 * SIG is recomputed from scratch every tick by the acoustics pass, so a hazard
 * writing it directly would be overwritten inside the same step.
 *
 * The SIG term is doc §8's sound argument: a hull driving into moving water is
 * loading its engines against it, and work is noise. It scales with how
 * *directly* the hull opposes the flow — nothing when riding it, all of it
 * head-on — so drifting is free and silent, and crossing announces itself in
 * proportion to how hard you insist on your own line.
 *
 * Reads `Velocity`, so it may only be called for entities that carry it. The
 * acoustics pass runs after movement, so the heading it sees is this tick's.
 */
export function currentModifiers(world: SimWorld, eid: number): { speed: number; sig: number } {
  const none = { speed: 1, sig: 0 };
  if (world.hazards.length === 0) return none;
  if (Owner.faction[eid] === Faction.Hadron) return none;

  const hazard = activeCurrentAt(world, Position.x[eid]!, Position.y[eid]!);
  if (hazard === undefined) return none;

  // "Pelagia slows dramatically" — doc §8. The faction that already trades
  // speed for quiet pays twice in cold water.
  const speed =
    Owner.faction[eid] === Faction.Pelagia
      ? HAZARDS.COLD_SHOCK.PELAGIA_SPEED_MULTIPLIER
      : HAZARDS.COLD_SHOCK.SPEED_MULTIPLIER;

  const vx = Velocity.x[eid]!;
  const vy = Velocity.y[eid]!;
  const speedSq = vx * vx + vy * vy;
  // Under no orders and going nowhere: carried, not working, and silent.
  if (speedSq === 0) return { speed, sig: 0 };

  const inverse = 1 / Math.sqrt(speedSq);
  // -1 straight into the flow, +1 with it.
  const alignment =
    vx * inverse * Math.cos(hazard.flowRad) + vy * inverse * Math.sin(hazard.flowRad);
  const opposition = (1 - alignment) / 2;
  return { speed, sig: HAZARDS.COLD_SHOCK.FIGHTING_SIG * opposition };
}

function applyEruption(world: SimWorld, hazard: Hazard, dt: number, destroyed: number[]): void {
  const entities = affected(world);
  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;
    if (Health.hp[eid]! <= 0) continue;
    const dx = Position.x[eid]! - hazard.x;
    const dy = Position.y[eid]! - hazard.y;
    const distance = Math.hypot(dx, dy);
    if (distance > hazard.radiusM) continue;

    // Falls off to the rim, so the edge of a plume is survivable and the
    // middle is not — which is what makes the warning worth acting on.
    const falloff = 1 - distance / hazard.radiusM;
    let damage = HAZARDS.ERUPTION.DAMAGE_PER_S * falloff * dt;

    // hasComponent, not an undefined check: `Structure.kind` is a typed array
    // and indexing one never yields undefined, so the original test was always
    // false — buildings took full hull damage *and* were knocked back.
    const isStructure = hasComponent(world, Structure, eid);
    if (isStructure) damage *= HAZARDS.ERUPTION.STRUCTURE_DAMAGE_MULTIPLIER;
    if (Owner.faction[eid] === Faction.Pelagia) {
      damage *= HAZARDS.ERUPTION.PELAGIA_DAMAGE_MULTIPLIER;
    }
    Health.hp[eid] = Health.hp[eid]! - damage;
    if (Health.hp[eid]! <= 0) {
      destroyed.push(eid);
      // Nobody rendered this — see SimWorld.environmentalDeaths.
      world.environmentalDeaths.add(eid);
      world.lossCauses.set(eid, LossCause.Eruption);
    }

    // The acoustic half. A hull being battered rings, and the whole map can
    // hear it: an eruption does not only hurt you, it finds you.
    if (Acoustic.spikeAmount[eid] !== undefined) {
      const spike = HAZARDS.ERUPTION.CAUGHT_SIG * falloff;
      if (spike >= Acoustic.spikeAmount[eid]!) Acoustic.spikeAmount[eid] = spike;
      Acoustic.spikeRemainingS[eid] = Math.max(
        Acoustic.spikeRemainingS[eid]!,
        SILENT_RUNNING.BREAK_SILENCE_DURATION_S
      );
    }

    if (isStructure || distance === 0) continue;
    // Knockback. Structures are anchored; the Directorate mostly is not moved.
    let push = HAZARDS.ERUPTION.KNOCKBACK_MPS * falloff * dt;
    if (Owner.faction[eid] === Faction.Directorate) {
      push *= HAZARDS.ERUPTION.DIRECTORATE_KNOCKBACK_MULTIPLIER;
    }
    // Clamped at the write. Knockback is the one system that moves a hull
    // along an axis nobody chose, it runs after separation, and a vent near
    // the map edge threw hulls clean off the map — still simulated, still
    // audible, and out of reach of any order the player could give.
    const terrain = world.terrain;
    Position.x[eid] = terrain.clampXM(Position.x[eid]! + (dx / distance) * push);
    Position.y[eid] = terrain.clampYM(Position.y[eid]! + (dy / distance) * push);
  }
}

function applyStorm(world: SimWorld, hazard: Hazard, dt: number, destroyed: number[]): void {
  const entities = affected(world);
  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;
    if (Health.hp[eid]! <= 0) continue;
    const dx = Position.x[eid]! - hazard.x;
    const dy = Position.y[eid]! - hazard.y;
    if (dx * dx + dy * dy > hazard.radiusM * hazard.radiusM) continue;

    const isStructure = hasComponent(world, Structure, eid);
    let damage = HAZARDS.STORM.DAMAGE_PER_S * dt;
    if (isStructure) damage *= HAZARDS.STORM.STRUCTURE_DAMAGE_MULTIPLIER;
    Health.hp[eid] = Health.hp[eid]! - damage;
    if (Health.hp[eid]! <= 0) {
      destroyed.push(eid);
      world.environmentalDeaths.add(eid);
      world.lossCauses.set(eid, LossCause.Storm);
    }
  }
}

/**
 * Faction effects a storm has on a unit, applied by the acoustics pass.
 *
 * Returned rather than written here because SIG and HYD are recomputed from
 * scratch every tick by `acousticsSystem`; a storm writing them directly would
 * be overwritten within the same step. This is the same shape as the aura
 * system, and for the same reason.
 */
export function stormModifiers(
  world: SimWorld,
  eid: number
): { hyd: number; sig: number; speed: number } {
  const none = { hyd: 0, sig: 0, speed: 1 };
  if (world.hazards.length === 0) return none;

  const x = Position.x[eid]!;
  const y = Position.y[eid]!;
  for (const hazard of world.hazards) {
    if (hazard.kind !== 'resonance-storm') continue;
    if (hazard.phase !== HazardPhase.Active) continue;
    const dx = x - hazard.x;
    const dy = y - hazard.y;
    if (dx * dx + dy * dy > hazard.radiusM * hazard.radiusM) continue;

    // doc §5's faction interactions. The Directorate's — "Abyssal creatures
    // panic (reduced control)" — is about fauna, which does not exist yet; it
    // is marked pending in docs/hazards.md rather than approximated with
    // something that is not what the doc says.
    switch (Owner.faction[eid]) {
      case Faction.Hadron:
        return { hyd: HAZARDS.STORM.HADRON_HYD_BONUS, sig: 0, speed: 1 };
      case Faction.Pelagia:
        return { hyd: 0, sig: HAZARDS.STORM.PELAGIA_SIG_PENALTY, speed: 1 };
      case Faction.Bathyarch:
        return { hyd: 0, sig: 0, speed: HAZARDS.STORM.BATHYARCH_SPEED_MULTIPLIER };
      default:
        return none;
    }
  }
  return none;
}

/**
 * The public view of a hazard — every client gets all of them.
 *
 * Only timing no hull moves (doc §1, "What the telegraph tells whom", #1303).
 * A dormant vent's clock is stretched by a Consortium hull standing on it, so
 * a dormant vent ships no clock at all: its phase, and zeroes. A storm's or a
 * current's dormancy is the water's own, so theirs still ships.
 */
export function hazardStates(world: SimWorld): HazardState[] {
  const out: HazardState[] = [];
  for (const hazard of world.hazards) {
    if (!isSimulated(hazard.kind)) continue;
    // A permanent hazard has no phase clock — its duration is Infinity, and
    // shipping that would reach the client as null. What it does have is a
    // suppression countdown, which is the only number about it worth showing:
    // how long until the kelp closes again.
    const permanent = isPermanent(hazard.kind);
    const hidden = hazard.kind === 'geothermal-eruption' && hazard.phase === HazardPhase.Dormant;
    const duration = permanent ? 0 : phaseDuration(hazard);
    out.push({
      id: hazard.id,
      kind: hazard.kind,
      x: hazard.x,
      y: hazard.y,
      radiusM: hazard.radiusM,
      phase: hazard.phase,
      progress:
        permanent || hidden ? 0 : duration === 0 ? 1 : Math.min(1, hazard.elapsedS / duration),
      remainingS: permanent
        ? hazard.suppressedS
        : hidden
          ? 0
          : Math.max(0, duration - hazard.elapsedS),
      ...(hazard.kind === 'cold-shock' ? { flowRad: hazard.flowRad } : {}),
    });
  }
  return out;
}

/**
 * The hazards as one slot sees them: the public list, with §1's Hadron
 * prediction laid over the vents this slot is listening to.
 *
 * A Hadron hull or structure within three radii of a vent hears it stir
 * `HADRON_WARNING_BONUS_S` early. Its telegraph turns to warning that much
 * before anyone else's and closes over the longer window, ending on the same
 * tick the public one does: foresight, not a different eruption. The vent
 * itself keeps one clock, so nothing here can tell another player anything.
 *
 * Returns `shared` itself when nothing differs, which is every non-Hadron slot
 * and most Hadron ones, so the one public array stays shared by reference.
 */
export function hazardStatesFor(
  world: SimWorld,
  slot: number,
  faction: Faction,
  shared: HazardState[]
): HazardState[] {
  if (faction !== Faction.Hadron) return shared;
  let out: HazardState[] | null = null;
  let index = -1;
  for (const hazard of world.hazards) {
    if (!isSimulated(hazard.kind)) continue;
    index++;
    const foresight = hadronForesightS(hazard);
    if (foresight <= 0) continue;
    const cycle = CYCLES[hazard.kind]!;
    // Seconds until the vent erupts, while it is still possible to foresee it.
    let untilActive: number;
    if (hazard.phase === HazardPhase.Warning) {
      untilActive = Math.max(0, cycle.warningS - hazard.elapsedS);
    } else if (hazard.phase === HazardPhase.Dormant) {
      const dormantLeft = phaseDuration(hazard) - hazard.elapsedS;
      if (dormantLeft > foresight) continue;
      untilActive = Math.max(0, dormantLeft) + cycle.warningS;
    } else {
      continue;
    }
    if (!slotListensWithin(world, hazard, slot, hazard.radiusM * 3)) continue;
    const window = cycle.warningS + foresight;
    out ??= [...shared];
    out[index] = {
      ...shared[index]!,
      phase: HazardPhase.Warning,
      progress: Math.min(1, Math.max(0, 1 - untilActive / window)),
      remainingS: untilActive,
    };
  }
  return out ?? shared;
}

/**
 * Has this slot a living Hadron hull or structure within `radiusM` of the
 * hazard? `anyHullWithin`'s presence rule (#1304), widened to structures, as
 * docs/hazards.md §1 has it ("A Hadron hull or structure"), and narrowed to one
 * slot, since a prediction is told to the navy whose sensors made it.
 */
function slotListensWithin(
  world: SimWorld,
  hazard: Hazard,
  slot: number,
  radiusM: number
): boolean {
  const entities = affected(world);
  for (let i = 0; i < entities.length; i++) {
    const eid = entities[i]!;
    if (Owner.slot[eid] !== slot || Owner.faction[eid] !== Faction.Hadron) continue;
    if (Health.hp[eid]! <= 0) continue;
    if (!hasComponent(world, Unit, eid) && !hasComponent(world, Structure, eid)) continue;
    const dx = Position.x[eid]! - hazard.x;
    const dy = Position.y[eid]! - hazard.y;
    if (dx * dx + dy * dy <= radiusM * radiusM) return true;
  }
  return false;
}
