/**
 * Faction auras — the signature buildings, and the hulls that carry the same
 * grants, made mechanical.
 *
 * Each aura is an argument about sound or depth (docs/units.md): the Baffle
 * Barge bends propagation around a loud army, the Cantor lends every ally
 * under its dome the Directorate's ears, the Sounding Spire rents out a
 * band of depth. The rung's roster puts three of those on hulls (#461): the
 * Precentor is a Cantor's dome at a third of the radius, moving at the
 * swarm's pace; a singing Cantus and a seeded Sower are the Spire's grant
 * where the hull stands. None of them touch the Echo Layer directly — this
 * system writes *effective* values (Acoustic.pfFactor, Acoustic.hyd,
 * Pressure.bonus) each tick, and the systems that already consume those
 * values pick the auras up for free.
 *
 * Rewriting every tick rather than on enter/leave keeps the auras stateless:
 * a barge that dies stops masking on the next tick because nothing
 * remembers it ever masked, and a Cantus that moves stops granting on the
 * tick `hullEffectsSystem` says it moved.
 */

import { hasComponent } from 'bitecs';
import { defineQuery } from '../query.ts';
import {
  type FaunaSpecies,
  HULL_EFFECTS,
  HYD_MAX,
  STRUCTURE_AURAS,
  StructureKind,
  UnitKind,
  faunaStatsFor,
  requiredPressureRating,
  statsFor,
  structureStatsFor,
} from '@echoes/shared';
import {
  Acoustic,
  Fauna,
  Health,
  HullEffect,
  LandingGrant,
  Owner,
  Position,
  Pressure,
  Structure,
  UnderConstruction,
  Unit,
  Velocity,
} from '../components.ts';
import { stormModifiers } from './hazards.ts';
import type { SimWorld } from '../world.ts';

const structures = defineQuery([Structure, Position, Owner]);
const units = defineQuery([Unit, Position, Owner, Acoustic, Velocity]);
// `Position`, so a hull in a hold (systems/carrying.ts) is neither reset nor
// veiled here: the Spore Veil pass reads a position, and a carried hull has
// none to read.
const emitters = defineQuery([Acoustic, Position]);

/**
 * Below this speed a hull counts as stationary for the Acolyte's second HYD
 * figure. The same figure acoustics uses to tell idle from cruise, so "quiet
 * because it is stopped" and "listening because it is stopped" agree about
 * what stopped means — two different epsilons would have produced a hull that
 * was idle and not yet listening for one tick after every halt.
 */
const STATIONARY_EPSILON_MPS = 0.01;

interface Aura {
  eid: number;
  x: number;
  y: number;
  slot: number;
}

// Scratch lists, reused across ticks. Aura counts are single digits.
const barges: Aura[] = [];
const cantors: Aura[] = [];
const spires: Aura[] = [];
const veils: Aura[] = [];
// The hull-borne grants (docs/units.md, the rung's roster). A Precentor's dome
// is always up; a Cantus's and a Sower's grant is up exactly while
// `HullEffect.active` says the hull is singing or seeded.
const precentors: Aura[] = [];
const singers: Aura[] = [];
const seeders: Aura[] = [];
// A Bower grown out — the Spore Veil's cloud at half its radius, carried by a
// hull that can be killed (#509). In this list rather than in `veils` because
// the radius differs and nothing else does.
const bowers: Aura[] = [];

function inRange(unit: number, auras: Aura[], slot: number, radiusM: number): boolean {
  const ux = Position.x[unit]!;
  const uy = Position.y[unit]!;
  for (let i = 0; i < auras.length; i++) {
    const a = auras[i]!;
    if (a.slot !== slot) continue;
    if (Math.hypot(a.x - ux, a.y - uy) <= radiusM) return true;
  }
  return false;
}

export function aurasSystem(world: SimWorld): void {
  barges.length = 0;
  cantors.length = 0;
  spires.length = 0;
  veils.length = 0;
  precentors.length = 0;
  singers.length = 0;
  seeders.length = 0;
  bowers.length = 0;
  world.spireActive.clear();

  // A construction site projects nothing — the aura arrives with commission.
  // Nor does a structure destroyed this tick: the reap runs after this pass,
  // and the hull-borne sources below make the same check (#1321).
  const sites = structures(world);
  for (let i = 0; i < sites.length; i++) {
    const eid = sites[i]!;
    if (hasComponent(world, UnderConstruction, eid)) continue;
    if (Health.hp[eid]! <= 0) continue;
    const kind = Structure.kind[eid] as StructureKind;
    const list =
      kind === StructureKind.BaffleBarge
        ? barges
        : kind === StructureKind.Cantor
          ? cantors
          : kind === StructureKind.SoundingSpire
            ? spires
            : kind === StructureKind.SporeVeil
              ? veils
              : null;
    if (list === null) continue;
    // `grantSlot`, not `Owner.slot`: who the aura is for, which is who owns it
    // unless a mission has lent it away. See the field's comment for why the
    // two had to stop being one number.
    list.push({ eid, x: Position.x[eid]!, y: Position.y[eid]!, slot: Structure.grantSlot[eid]! });
  }

  // Baseline: everything emits through unmodified terrain PF at full SIG,
  // and structures listen at their spawned rating (units get theirs below).
  // So does a creature, with its species' ears: rebuilt here rather than left
  // as spawned, or the veil below — the one thing that lowers a creature's
  // hearing — would keep it deaf for life after it drifted through (#1251).
  // Ordnance and authored emitters are deaf by construction and stay at 0, and
  // so is a dome a mission lends and does not listen from (`Structure.deaf`).
  const all = emitters(world);
  for (let i = 0; i < all.length; i++) {
    const eid = all[i]!;
    Acoustic.pfFactor[eid] = 1;
    Acoustic.sigFactor[eid] = 1;
    if (hasComponent(world, Structure, eid)) {
      Acoustic.hyd[eid] =
        Structure.deaf[eid] === 1 ? 0 : structureStatsFor(Structure.kind[eid] as StructureKind).hyd;
    } else if (hasComponent(world, Fauna, eid)) {
      Acoustic.hyd[eid] = faunaStatsFor(Fauna.species[eid] as FaunaSpecies).hyd;
    }
  }

  const { BAFFLE_BARGE, CANTOR, SOUNDING_SPIRE } = STRUCTURE_AURAS;
  const { PRECENTOR, CANTUS, SOWER, BOWER } = HULL_EFFECTS;
  const roster = units(world);

  // The hull-borne sources, gathered before the grant pass for the reason the
  // structures are: a grant is a fact about the source's position this tick,
  // and the pass below must see every source before it hands out anything.
  // A hull is a source only while it is alive — reap runs after this — and
  // the grant key is `Owner.slot`: nothing lends a hull's aura away.
  for (let i = 0; i < roster.length; i++) {
    const eid = roster[i]!;
    if (Health.hp[eid]! <= 0) continue;
    const kind = Unit.kind[eid] as UnitKind;
    const list =
      kind === UnitKind.Precentor
        ? precentors
        : kind === UnitKind.Cantus && HullEffect.active[eid] === 1
          ? singers
          : kind === UnitKind.Sower && HullEffect.active[eid] === 1
            ? seeders
            : kind === UnitKind.Bower && HullEffect.active[eid] === 1
              ? bowers
              : null;
    if (list === null) continue;
    list.push({ eid, x: Position.x[eid]!, y: Position.y[eid]!, slot: Owner.slot[eid]! });
  }

  for (let i = 0; i < roster.length; i++) {
    const eid = roster[i]!;
    const slot = Owner.slot[eid]!;

    if (barges.length > 0 && inRange(eid, barges, slot, BAFFLE_BARGE.RADIUS_M)) {
      Acoustic.pfFactor[eid] = BAFFLE_BARGE.PF_FACTOR;
    }

    // HYD is derived state exactly like SIG: base hull rating, plus the dome,
    // plus the Precentor's, plus whatever weather is doing to it. A Resonance
    // Storm is applied here rather than by the hazard system for the same
    // reason auras are — this pass rewrites HYD from scratch every tick, so
    // anything that wrote it earlier in the step would simply be overwritten.
    // The two domes sum and then meet the one cap: under a Cantor as well, a
    // Precentor "adds nothing: the cap is the cap" (docs/units.md).
    const weather = stormModifiers(world, eid);
    const stats = statsFor(Unit.kind[eid] as UnitKind);
    // A hull whose listening is its posture (docs/units.md, the Acolyte): 85
    // parked against 60 under way. Keyed on the hull actually being still, not
    // on a state it was ordered into — "HYD is a flat hull property" and
    // Silent Running never touches it, so a silent Acolyte at cruise hears 60
    // like any other hull that is moving.
    //
    // Read here rather than in the Echo pass because this is where effective
    // HYD is built, and a second place that adjusted it would be a second
    // place to forget the cap below.
    const moving = Math.hypot(Velocity.x[eid]!, Velocity.y[eid]!) > STATIONARY_EPSILON_MPS;
    const base = !moving && stats.hydStationary !== undefined ? stats.hydStationary : stats.hyd;
    let hyd = base + weather.hyd;
    let lent = false;
    if (cantors.length > 0 && inRange(eid, cantors, slot, CANTOR.RADIUS_M)) {
      hyd += CANTOR.HYD_BONUS;
      lent = true;
    }
    if (precentors.length > 0 && inRange(eid, precentors, slot, PRECENTOR.RADIUS_M)) {
      hyd += PRECENTOR.HYD_BONUS;
      lent = true;
    }
    // Lent or not, a hull meets the top of the scale (docs/units.md: "HYD:
    // Hydrophone Rating, 0–100"). A Resonance Storm alone lifts a parked
    // Acolyte's 85 to 110, and the Echo pass's per-HYD tables stop at 100, so
    // an uncapped 110 resolved contacts at 100 and read residue at 110 (#1240).
    Acoustic.hyd[eid] = Math.min(lent ? CANTOR.HYD_CAP : HYD_MAX, hyd);

    if (hasComponent(world, Pressure, eid)) {
      let bonus = 0;
      if (spires.length > 0) {
        const ux = Position.x[eid]!;
        const uy = Position.y[eid]!;
        for (let s = 0; s < spires.length; s++) {
          const spire = spires[s]!;
          if (spire.slot !== slot) continue;
          if (Math.hypot(spire.x - ux, spire.y - uy) > SOUNDING_SPIRE.RADIUS_M) continue;
          bonus = SOUNDING_SPIRE.PR_BONUS;
          // The spire is *projecting* only when its grant is load-bearing —
          // this unit is genuinely below its own rating. That is when the
          // node sings at SIG 80 (docs/units.md: "80 when active").
          if (requiredPressureRating(Position.depth[eid]!) > Pressure.rating[eid]!) {
            world.spireActive.add(spire.eid);
          }
        }
      }
      // The Spire's grant on a hull — a singing Cantus, a seeded Sower — and
      // resolved against the Spire's as a **max and never a sum**, for the
      // reason the mission grant below gives: "under a Sower and a second
      // Sower it does not go deeper — the grant does not stack, exactly as
      // the Spire's does not" (docs/units.md). Unlike the Spire there is no
      // load-bearing test: the hull sings at 80 or seeds at 45 for as long as
      // it stands there, whoever is underneath.
      if (singers.length > 0 && inRange(eid, singers, slot, CANTUS.RADIUS_M)) {
        if (CANTUS.PR_BONUS > bonus) bonus = CANTUS.PR_BONUS;
      }
      if (seeders.length > 0 && inRange(eid, seeders, slot, SOWER.RADIUS_M)) {
        if (SOWER.PR_BONUS > bonus) bonus = SOWER.PR_BONUS;
      }
      // What an Antiphon landed, for the twenty seconds it landed it with
      // (docs/units.md; systems/carrying.ts runs the clock). Into the same
      // max, for the same reason: a hull landed under a Cantus has rented one
      // band, not two.
      if (hasComponent(world, LandingGrant, eid) && LandingGrant.remainingS[eid]! > 0) {
        if (LandingGrant.bonus[eid]! > bonus) bonus = LandingGrant.bonus[eid]!;
      }
      // A mission's own habitable water — `MissionRegion.pressureBonus`, and
      // the `ground` beat that sows one. Resolved against the Spire's grant as
      // a **max and never a sum**: a hull standing in a sown furrow under a
      // node has rented one band, not two, and the arithmetic deciding whether
      // water crushes is not somewhere two authored features may quietly add
      // up. Empty in every skirmish, and the loop is gated on that.
      if (world.regionPressureBonus.length > 0) {
        const ux = Position.x[eid]!;
        const uy = Position.y[eid]!;
        for (let g = 0; g < world.regionPressureBonus.length; g++) {
          const grant = world.regionPressureBonus[g]!;
          if (ux < grant.x || ux > grant.x + grant.widthM) continue;
          if (uy < grant.y || uy > grant.y + grant.heightM) continue;
          if (grant.bonus > bonus) bonus = grant.bonus;
        }
      }
      Pressure.bonus[eid] = bonus;
    }
  }

  // Spore Veil — last, and SYMMETRIC: everything inside the cloud, friend or
  // foe, structure or hull, emits muffled and listens blind. Deliberately
  // after the Cantor pass: inside the veil even a Listener's ears are moss.
  //
  // Two sources now and one rule: the building's cloud, and a grown-out
  // Bower's at half the radius (docs/units.md, "The line hulls, and the
  // anchor"). The hull's is not a gentler veil — it is the same 0.4× and the
  // same blindness in a smaller circle, which is what makes the anchor a place
  // a swarm hides *and* a place it cannot hear from. The Bower is in `all`
  // like everything else, so its own 45 while grown out is suppressed by its
  // own cloud without a line of code saying so.
  if (veils.length > 0 || bowers.length > 0) {
    const { RADIUS_M, SIG_FACTOR, BLIND_HYD } = STRUCTURE_AURAS.SPORE_VEIL;
    for (let i = 0; i < all.length; i++) {
      const eid = all[i]!;
      const ex = Position.x[eid]!;
      const ey = Position.y[eid]!;
      let veiled = false;
      for (let v = 0; v < veils.length && !veiled; v++) {
        const veil = veils[v]!;
        if (Math.hypot(veil.x - ex, veil.y - ey) <= RADIUS_M) veiled = true;
      }
      for (let b = 0; b < bowers.length && !veiled; b++) {
        const bower = bowers[b]!;
        if (Math.hypot(bower.x - ex, bower.y - ey) <= BOWER.VEIL_RADIUS_M) veiled = true;
      }
      if (!veiled) continue;
      Acoustic.sigFactor[eid] = SIG_FACTOR;
      // Blind, never lent ears: "hydrophone-blind (effective HYD 5)"
      // (docs/units.md) is a ceiling. Written as a plain 5 it raised whatever
      // listens at less, and a mine — deaf by construction, and never rebuilt
      // by the baseline above — kept HYD 5 for life once it armed in a cloud,
      // listening for its owner across the minefield (#1251).
      Acoustic.hyd[eid] = Math.min(Acoustic.hyd[eid]!, BLIND_HYD);
    }
  }
}
