/**
 * The rung, and two hulls a navy (#461) — docs/units.md, "The rung, and two
 * hulls a navy".
 *
 * The Slipway and the eight faction hulls, transcribed. Each block holds one
 * entry to the sentence its stat block makes about sound or depth: the rung
 * grants berths and is loud while its line runs; the Precentor is a Cantor's
 * dome on the move; a Cantus sings and a Sower seeds only standing still, and
 * the grant is the Spire's and never stacks with it; a Spinner lays four,
 * silently, and regrows only at a nursery; a Tender welds the nearest hull and
 * never the part the deep took.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hasComponent } from 'bitecs';
import {
  ACTIVE_SONAR,
  BERTHS,
  CADENCE_PING,
  DEPTH,
  DIRECTIONAL_SIGNATURE,
  ENGINE_OFF,
  Faction,
  HULL_EFFECTS,
  ORDNANCE,
  SILENT_RUNNING,
  SIM,
  SelfEventKind,
  STRUCTURE_AURAS,
  StructureKind,
  UnitKind,
  statsFor,
  structureStatsFor,
} from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { spawnStructure, spawnUnit } from '../src/sim/world.ts';
import { directionalFactorFor } from '../src/sim/directional.ts';
import { launchTorpedo } from '../src/sim/systems/ordnance.ts';
import { seedSpore, songWeightAt } from '../src/sim/systems/siege.ts';
import { Terrain } from '../src/sim/terrain.ts';
import {
  Acoustic,
  Countermeasure,
  DecoyMagazine,
  Health,
  Weapon,
  HullEffect,
  Heading,
  Magazine,
  MineMagazine,
  Ordnance,
  Position,
  Pressure,
  SilentRunning,
  UnderConstruction,
  Velocity,
} from '../src/sim/components.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;

function advance(match: Match, seconds: number): void {
  const steps = Math.ceil((seconds * 1000) / STEP_MS);
  for (let i = 0; i < steps; i++) match.update(STEP_MS);
}

/** A commander of this navy on flat open water, with a full purse. */
function skirmish(
  faction: Faction,
  seed = 461
): { match: Match; bastion: number; foundry: number } {
  const match = new Match(undefined, {
    fauna: false,
    seed,
    terrain: new Terrain(12000, 12000, 250, { floorM: 2600 }),
  });
  match.addPlayer(0, faction);
  match.addPlayer(1, faction === Faction.Pelagia ? Faction.Directorate : Faction.Pelagia);
  advance(match, 0.5);
  const own = match.update(STEP_MS)?.get(0) ?? snapshotOf(match);
  const bastion = own.structures.find((s) => s.kind === StructureKind.Bastion)!.id;
  const foundry = own.structures.find((s) => s.kind === StructureKind.Foundry)!.id;
  const purse = match.world.economies.get(0)!;
  purse.nodules = 20000;
  purse.crystal = 2000;
  purse.biomass = 2000;
  return { match, bastion, foundry };
}

function snapshotOf(match: Match) {
  for (let i = 0; i < 2 * SIM.TICK_HZ; i++) {
    const own = match.update(STEP_MS)?.get(0);
    if (own !== undefined) return own;
  }
  throw new Error('no Echo pass in two seconds');
}

/** Spawn an own hull of this kind for slot 0, at a position and depth. */
function hull(
  match: Match,
  faction: Faction,
  kind: UnitKind,
  x: number,
  y: number,
  depth?: number
): number {
  return spawnUnit(match.world, {
    kind,
    slot: 0,
    faction,
    x,
    y,
    ...(depth !== undefined ? { depth } : {}),
  });
}

describe('the Slipway — the rung', () => {
  it('is every navy’s, is crystal-locked, and grants the Foundry’s eight berths once it stands', () => {
    for (const faction of [
      Faction.Bathyarch,
      Faction.Pelagia,
      Faction.Directorate,
      Faction.Hadron,
    ]) {
      const { match, bastion } = skirmish(faction);
      const purse = match.world.economies.get(0)!;
      const x = Position.x[bastion]! + 900;
      const y = Position.y[bastion]!;
      const before = match.berthsFor(0).granted;

      purse.crystal = structureStatsFor(StructureKind.Slipway).crystalCost! - 1;
      assert.equal(match.build(0, StructureKind.Slipway, x, y), false, 'refused short of crystal');
      purse.crystal = 2000;
      assert.equal(
        match.build(0, StructureKind.Slipway, x, y),
        true,
        `${Faction[faction]} builds it`
      );

      // A site under construction grants nothing; a commissioned yard grants
      // eight. The doc's ceiling: a Bastion, two Foundries and a Slipway.
      advance(match, 1);
      assert.equal(match.berthsFor(0).granted, before, 'a site grants nothing');
      advance(match, structureStatsFor(StructureKind.Slipway).buildTimeS + 1);
      assert.equal(match.berthsFor(0).granted, before + BERTHS.SLIPWAY, 'commissioned: +8');
    }
  });

  it('reaches the ceiling with a Bastion, two Foundries and a Slipway, and not past it', () => {
    const { match, bastion } = skirmish(Faction.Bathyarch);
    const at = (dx: number): { x: number; y: number } => ({
      x: Position.x[bastion]! + dx,
      y: Position.y[bastion]! + 900,
    });
    spawnStructure(match.world, {
      kind: StructureKind.Foundry,
      slot: 0,
      faction: Faction.Bathyarch,
      ...at(-800),
      prebuilt: true,
    });
    spawnStructure(match.world, {
      kind: StructureKind.Slipway,
      slot: 0,
      faction: Faction.Bathyarch,
      ...at(0),
      prebuilt: true,
    });
    advance(match, 0.1);
    assert.equal(match.berthsFor(0).granted, BERTHS.CEILING, 'exactly forty');
    assert.equal(BERTHS.BASTION + 2 * BERTHS.FOUNDRY + BERTHS.SLIPWAY, BERTHS.CEILING);
    spawnStructure(match.world, {
      kind: StructureKind.Slipway,
      slot: 0,
      faction: Faction.Bathyarch,
      ...at(800),
      prebuilt: true,
    });
    advance(match, 0.1);
    assert.equal(
      match.berthsFor(0).granted,
      BERTHS.CEILING,
      'a second Slipway buys a line, not a tier'
    );
  });

  it('builds each navy’s second hull and nothing the Foundry builds, and the Foundry refuses it back', () => {
    const second: Record<Faction, UnitKind> = {
      [Faction.Bathyarch]: UnitKind.Bulwark,
      [Faction.Pelagia]: UnitKind.Sower,
      [Faction.Directorate]: UnitKind.Dredge,
      [Faction.Hadron]: UnitKind.Reciter,
    };
    const first: Record<Faction, UnitKind> = {
      [Faction.Bathyarch]: UnitKind.Tender,
      [Faction.Pelagia]: UnitKind.Spinner,
      [Faction.Directorate]: UnitKind.Precentor,
      [Faction.Hadron]: UnitKind.Cantus,
    };
    for (const faction of [
      Faction.Bathyarch,
      Faction.Pelagia,
      Faction.Directorate,
      Faction.Hadron,
    ]) {
      const { match, bastion, foundry } = skirmish(faction);
      const slipway = spawnStructure(match.world, {
        kind: StructureKind.Slipway,
        slot: 0,
        faction,
        x: Position.x[bastion]! + 900,
        y: Position.y[bastion]!,
        prebuilt: true,
      });
      advance(match, 0.1);
      const name = Faction[faction];
      assert.equal(match.produce(0, slipway, second[faction]), true, `${name}'s Slipway hull`);
      assert.equal(match.produce(0, foundry, second[faction]), false, 'not at the Foundry');
      assert.equal(match.produce(0, foundry, first[faction]), true, `${name}'s Foundry hull`);
      assert.equal(match.produce(0, slipway, first[faction]), false, 'not at the Slipway');
      assert.equal(
        match.produce(0, slipway, UnitKind.Corvette),
        false,
        'nothing the Foundry builds'
      );
      // ...and another navy's second hull is refused at the yard that could
      // build it, server-side, exactly as the Clarion is.
      for (const other of [
        Faction.Bathyarch,
        Faction.Pelagia,
        Faction.Directorate,
        Faction.Hadron,
      ]) {
        if (other === faction) continue;
        assert.equal(
          match.produce(0, slipway, second[other]),
          false,
          `${name} cannot build ${Faction[other]}'s`
        );
        assert.equal(match.produce(0, foundry, first[other]), false);
      }

      // The loudest line in the base: 70 while it runs, against a Foundry's 55.
      advance(match, 0.1);
      assert.equal(Acoustic.sig[slipway], structureStatsFor(StructureKind.Slipway).sigActive);
      assert.ok(Acoustic.sig[slipway]! > structureStatsFor(StructureKind.Foundry).sigActive);
    }
  });
});

describe('the Precentor — the ears on the move', () => {
  it('lends +10 HYD within 500 m to allied hulls, to the Cantor’s cap and no further', () => {
    const { match, bastion } = skirmish(Faction.Directorate);
    const x = Position.x[bastion]! + 3000;
    const y = Position.y[bastion]!;
    const precentor = hull(match, Faction.Directorate, UnitKind.Precentor, x, y);
    const near = hull(match, Faction.Directorate, UnitKind.Corvette, x + 400, y);
    const far = hull(match, Faction.Directorate, UnitKind.Corvette, x + 700, y);
    const cohort = hull(match, Faction.Directorate, UnitKind.Chorister, x, y + 300);
    advance(match, 0.1);

    const corvette = statsFor(UnitKind.Corvette).hyd;
    assert.equal(Acoustic.hyd[near], corvette + HULL_EFFECTS.PRECENTOR.HYD_BONUS, 'under the dome');
    assert.equal(Acoustic.hyd[far], corvette, 'outside it');
    assert.equal(Acoustic.hyd[precentor], STRUCTURE_AURAS.CANTOR.HYD_CAP, 'the cap, mobile');
    // Under a Cantor as well it adds nothing: the cap is the cap. A Chorister
    // is 75; the dome's +25 already reaches 95, and the Precentor's +10 on top
    // stays there.
    spawnStructure(match.world, {
      kind: StructureKind.Cantor,
      slot: 0,
      faction: Faction.Directorate,
      x,
      y: y + 500,
      prebuilt: true,
    });
    advance(match, 0.1);
    assert.equal(Acoustic.hyd[cohort], STRUCTURE_AURAS.CANTOR.HYD_CAP);
    assert.equal(
      Acoustic.hyd[near],
      Math.min(
        STRUCTURE_AURAS.CANTOR.HYD_CAP,
        corvette + STRUCTURE_AURAS.CANTOR.HYD_BONUS + HULL_EFFECTS.PRECENTOR.HYD_BONUS
      ),
      'the two domes sum, under the one cap'
    );
  });
});

describe('the Cantus — the Spire’s grant on a hull', () => {
  it('sings after 10 s stationary: +1 PR within 300 m, SIG 80 in every quarter; moving, nothing', () => {
    const { match, bastion } = skirmish(Faction.Hadron);
    const x = Position.x[bastion]! + 3000;
    const y = Position.y[bastion]!;
    const cantus = hull(match, Faction.Hadron, UnitKind.Cantus, x, y);
    const near = hull(match, Faction.Hadron, UnitKind.Corvette, x + 250, y);
    const far = hull(match, Faction.Hadron, UnitKind.Corvette, x + 350, y);
    const { STATIONARY_S, PR_BONUS } = HULL_EFFECTS.CANTUS;

    advance(match, STATIONARY_S - 1);
    assert.equal(Pressure.bonus[near], 0, 'not yet');
    assert.equal(Acoustic.sig[cantus], statsFor(UnitKind.Cantus).sigIdle, 'and quiet');
    // A Knight hull that is not singing is a Knight hull: the term applies.
    const beam = directionalFactorFor(match.world, cantus, x, y + 1000);
    assert.equal(beam, DIRECTIONAL_SIGNATURE.FLANK, 'beam-on, the term is on');

    advance(match, 2);
    assert.equal(HullEffect.active[cantus], 1, 'singing');
    assert.equal(Pressure.bonus[near], PR_BONUS, 'within 300 m');
    assert.equal(Pressure.bonus[far], 0, 'not at 350');
    assert.equal(Pressure.bonus[cantus], PR_BONUS, 'and under its own song');
    assert.equal(Acoustic.sig[cantus], statsFor(UnitKind.Cantus).sigWorking, 'the Spire’s figure');
    assert.equal(directionalFactorFor(match.world, cantus, x, y + 1000), 1, 'in every quarter');

    // Moving, it is silent and grants nothing — on the tick it moves.
    match.orderMove(0, cantus, x + 2000, y);
    advance(match, 0.1);
    assert.equal(HullEffect.active[cantus], 0);
    assert.equal(Pressure.bonus[near], 0, 'the grant left with the hull');
    assert.equal(Acoustic.sig[cantus], statsFor(UnitKind.Cantus).sigCruise);
  });

  it('is the Spire’s grant and never a second one on top of it', () => {
    const { match, bastion } = skirmish(Faction.Hadron);
    const x = Position.x[bastion]! + 3000;
    const y = Position.y[bastion]!;
    spawnStructure(match.world, {
      kind: StructureKind.SoundingSpire,
      slot: 0,
      faction: Faction.Hadron,
      x,
      y: y - 200,
      prebuilt: true,
    });
    hull(match, Faction.Hadron, UnitKind.Cantus, x, y);
    const corvette = hull(match, Faction.Hadron, UnitKind.Corvette, x + 100, y);
    advance(match, HULL_EFFECTS.CANTUS.STATIONARY_S + 1);
    assert.equal(
      Pressure.bonus[corvette],
      STRUCTURE_AURAS.SOUNDING_SPIRE.PR_BONUS,
      'one band, not two'
    );
  });

  it('can be told to stop singing without moving: Silent Running is the off switch', () => {
    const { match, bastion } = skirmish(Faction.Hadron);
    const x = Position.x[bastion]! + 3000;
    const y = Position.y[bastion]!;
    const cantus = hull(match, Faction.Hadron, UnitKind.Cantus, x, y);
    advance(match, HULL_EFFECTS.CANTUS.STATIONARY_S + 1);
    assert.equal(HullEffect.active[cantus], 1);
    match.setSilentRunning(0, cantus, true);
    advance(match, 0.1);
    assert.equal(HullEffect.active[cantus], 0, 'quiet means quiet');
    assert.ok(Acoustic.sig[cantus]! < 10, 'and it is');
    match.setSilentRunning(0, cantus, false);
    advance(match, 0.1);
    assert.equal(HullEffect.active[cantus], 1, 'the clock did not reset: it never moved');
  });
});

describe('the Sower — the terraformer', () => {
  it('seeds after 20 s stationary: +1 PR within 400 m at SIG 45, and does not stack', () => {
    const { match, bastion } = skirmish(Faction.Pelagia);
    const x = Position.x[bastion]! + 3000;
    const y = Position.y[bastion]!;
    const sower = hull(match, Faction.Pelagia, UnitKind.Sower, x, y);
    const second = hull(match, Faction.Pelagia, UnitKind.Sower, x - 100, y);
    const near = hull(match, Faction.Pelagia, UnitKind.Corvette, x + 380, y);
    const far = hull(match, Faction.Pelagia, UnitKind.Corvette, x + 420, y);
    const { STATIONARY_S, PR_BONUS } = HULL_EFFECTS.SOWER;

    advance(match, STATIONARY_S - 1);
    assert.equal(Pressure.bonus[near], 0, 'not yet');
    advance(match, 2);
    assert.equal(
      Pressure.bonus[near],
      PR_BONUS,
      'seeded: a PR-1 Corvette under a Sower works Mid-Water'
    );
    assert.equal(Pressure.bonus[far], 0, 'not at 420');
    assert.equal(Acoustic.sig[sower], statsFor(UnitKind.Sower).sigWorking, 'the bloom is a roar');
    assert.equal(HullEffect.active[second], 1, 'two Sowers, both seeded');
    assert.equal(Pressure.bonus[near], PR_BONUS, '...and under both it does not go deeper');
  });
});

describe('the Spinner — the mine-layer', () => {
  it('lays four, silently, refuses a fifth, and regrows one per 40 s by a Bastion', () => {
    const { match, bastion } = skirmish(Faction.Pelagia);
    const bx = Position.x[bastion]!;
    const by = Position.y[bastion]!;
    // In the field: well past the Bastion's 300 m nursery.
    const spinner = hull(match, Faction.Pelagia, UnitKind.Spinner, bx + 3000, by);
    advance(match, 0.1);
    assert.equal(MineMagazine.mines[spinner], HULL_EFFECTS.SPINNER.MAGAZINE, 'full at launch');

    let laid = 0;
    for (let i = 0; i < HULL_EFFECTS.SPINNER.MAGAZINE + 2; i++) {
      if (match.layMine(0, spinner) !== 0) laid++;
      advance(match, 0.1);
      // Laying is silent: no construction floor on a grown mine.
      assert.equal(Acoustic.sig[spinner], statsFor(UnitKind.Spinner).sigIdle, 'silent laying');
      advance(match, ORDNANCE.MINE.ARMING_S + 0.2);
    }
    assert.equal(laid, HULL_EFFECTS.SPINNER.MAGAZINE, 'four and no fifth');
    assert.equal(MineMagazine.mines[spinner], 0);

    // In the field the magazine stays empty however long it waits.
    advance(match, HULL_EFFECTS.SPINNER.REGROW_S + 5);
    assert.equal(MineMagazine.mines[spinner], 0, 'no nursery, no regrowth');

    // Home to the Bastion: one per interval.
    Position.x[spinner] = bx + 250;
    Position.y[spinner] = by;
    advance(match, HULL_EFFECTS.SPINNER.REGROW_S - 1);
    assert.equal(MineMagazine.mines[spinner], 0, 'not yet');
    advance(match, 2);
    assert.equal(MineMagazine.mines[spinner], 1, 'regrown');
    assert.notEqual(match.layMine(0, spinner), 0, 'and it can lay again');
  });

  it('leaves the roster’s one-mine layer exactly as it was', () => {
    const { match, bastion } = skirmish(Faction.Pelagia);
    const corvette = hull(
      match,
      Faction.Pelagia,
      UnitKind.Corvette,
      Position.x[bastion]! + 3000,
      Position.y[bastion]!
    );
    advance(match, 0.1);
    assert.notEqual(match.layMine(0, corvette), 0, 'an armed hull still lays');
    advance(match, 0.1);
    assert.equal(Acoustic.sig[corvette], ORDNANCE.MINE.SIG_LAYING, 'and is heard building it');
  });
});

describe('the Bower — the anchor a swarm forms around', () => {
  it('is a nursery that moves, and needs no clock to be one', () => {
    // The one of its three effects that is *not* on the stationary clock
    // (docs/units.md, "The line hulls, and the anchor"). An anchor a swarm
    // could only rearm at once it had parked would be a second thing to
    // protect rather than the thing the swarm forms around.
    const { match, bastion } = skirmish(Faction.Pelagia);
    const bx = Position.x[bastion]!;
    const by = Position.y[bastion]!;

    // Both well out in the field, past the Bastion's own 300 m nursery.
    const spinner = hull(match, Faction.Pelagia, UnitKind.Spinner, bx + 4000, by);
    advance(match, 0.1);
    for (let i = 0; i < HULL_EFFECTS.SPINNER.MAGAZINE; i++) {
      match.layMine(0, spinner);
      advance(match, ORDNANCE.MINE.ARMING_S + 0.2);
    }
    assert.equal(MineMagazine.mines[spinner], 0, 'spent, and nowhere near a nursery');

    const bower = hull(match, Faction.Pelagia, UnitKind.Bower, bx + 4000, by + 150);
    // Under way for the whole interval, and never still long enough to grow
    // its cloud: walked between two points either side of the Spinner, each
    // leg longer than five seconds of its 40 m/s, so it is always moving and
    // never further than 150 m away.
    for (let leg = 0; leg < 9; leg++) {
      match.orderMove(0, bower, bx + 4000, by + (leg % 2 === 0 ? -150 : 150));
      advance(match, 5);
    }
    assert.equal(HullEffect.active[bower], 0, 'walking, so no cloud');
    assert.equal(MineMagazine.mines[spinner], 1, 'and a mine regrown anyway');
  });

  it('grows a Spore Veil at half radius after 30 s standing still, itself inside it', () => {
    const { match, bastion } = skirmish(Faction.Pelagia);
    const bx = Position.x[bastion]! + 4000;
    const by = Position.y[bastion]!;
    const { RADIUS_M, SIG_FACTOR, BLIND_HYD } = STRUCTURE_AURAS.SPORE_VEIL;
    const { VEIL_RADIUS_M, STATIONARY_S } = HULL_EFFECTS.BOWER;
    assert.equal(VEIL_RADIUS_M, RADIUS_M / 2, 'half the structure’s cloud, derived from it');

    const bower = hull(match, Faction.Pelagia, UnitKind.Bower, bx, by);
    advance(match, STATIONARY_S - 2);
    assert.equal(HullEffect.active[bower], 0, 'not yet: half a minute is what makes it a decision');
    advance(match, 3);
    assert.equal(HullEffect.active[bower], 1, 'grown out');

    // The bloom is the Sower's figure and the hull is inside its own cloud, so
    // the 45 it makes is heard as 18 — `Acoustic.sig` carries the suppression
    // already, which is why the stat block states both numbers.
    // `Acoustic` is f32, so the veil's 0.4 comes back as 0.40000000596 — near
    // enough, and never `assert.equal` on a factor that has been through a
    // typed array.
    const veiled = (eid: number) => Math.abs(Acoustic.sigFactor[eid]! - SIG_FACTOR) < 1e-6;
    assert.ok(veiled(bower), 'suppressed by its own cloud');
    assert.ok(
      Math.abs(Acoustic.sig[bower]! - statsFor(UnitKind.Bower).sigWorking! * SIG_FACTOR) < 1e-4,
      `the working figure through its own veil, got ${Acoustic.sig[bower]}`
    );
    assert.equal(Acoustic.hyd[bower], BLIND_HYD, 'and blinded by it: the anchor is a deaf place');

    // Brought in *after* the clock ran, so nothing here disturbed it. One
    // inside the half radius, one outside; separation leaves both alone at
    // these distances.
    const inside = hull(match, Faction.Pelagia, UnitKind.Reed, bx + VEIL_RADIUS_M - 25, by);
    const outside = hull(match, Faction.Pelagia, UnitKind.Reed, bx + VEIL_RADIUS_M + 200, by);
    advance(match, 0.2);
    assert.equal(HullEffect.active[bower], 1, 'still standing there');
    assert.ok(veiled(inside), 'muffled inside');
    assert.equal(Acoustic.hyd[inside], BLIND_HYD, 'and deaf inside');
    assert.equal(Acoustic.sigFactor[outside], 1, 'and untouched outside the half radius');
    assert.equal(Acoustic.hyd[outside], statsFor(UnitKind.Reed).hyd);

    // Silent Running is the off switch for every hull effect, so it is the
    // off switch for this one: the cloud goes, and the hull it was hiding
    // stops being hidden.
    match.setSilentRunning(0, bower, true);
    advance(match, 0.2);
    assert.equal(HullEffect.active[bower], 0, 'told to be quiet, it stops working');
    assert.equal(Acoustic.sigFactor[inside], 1, 'and the cloud goes with it');
  });

  it('welds nothing — repair is the other navy’s', () => {
    // Stated in the entry because the hull is otherwise shaped like a Tender:
    // slow, unarmed, and something a force stands next to. A hull that
    // anchored *and* healed would be both navies' heavy.
    const { match, bastion } = skirmish(Faction.Pelagia);
    const bx = Position.x[bastion]! + 4000;
    const by = Position.y[bastion]!;
    const bower = hull(match, Faction.Pelagia, UnitKind.Bower, bx, by);
    const hurt = hull(match, Faction.Pelagia, UnitKind.Reed, bx + 120, by);
    advance(match, 0.2);
    Health.hp[hurt] = 100;
    advance(match, HULL_EFFECTS.BOWER.STATIONARY_S + 2);
    assert.equal(HullEffect.active[bower], 1, 'it is working, whatever else it is not doing');
    assert.equal(Health.hp[hurt], 100, 'and the plate it is standing over is still holed');
  });
});

describe('the Tender — the repair hull', () => {
  it('welds the nearest damaged allied hull within 300 m at 15 HP/s, loudly, and stops when there is nothing to weld', () => {
    const { match, bastion } = skirmish(Faction.Bathyarch);
    const x = Position.x[bastion]! + 3000;
    const y = Position.y[bastion]!;
    const tender = hull(match, Faction.Bathyarch, UnitKind.Tender, x, y);
    const near = hull(match, Faction.Bathyarch, UnitKind.Corvette, x + 100, y);
    const farther = hull(match, Faction.Bathyarch, UnitKind.Corvette, x + 200, y);
    const out = hull(match, Faction.Bathyarch, UnitKind.Corvette, x + 400, y);
    const { REPAIR_HP_PER_S } = HULL_EFFECTS.TENDER;
    const max = statsFor(UnitKind.Corvette).maxHp;

    advance(match, 0.1);
    assert.equal(HullEffect.active[tender], 0, 'nothing to weld');
    assert.equal(Acoustic.sig[tender], statsFor(UnitKind.Tender).sigIdle);

    Health.hp[near] = max - 60;
    Health.hp[farther] = max - 60;
    Health.hp[out] = max - 60;
    advance(match, 2);
    assert.equal(HullEffect.active[tender], 1, 'working');
    assert.equal(Acoustic.sig[tender], statsFor(UnitKind.Tender).sigWorking, '+12 while working');
    assert.ok(Math.abs(Health.hp[near]! - (max - 60 + 2 * REPAIR_HP_PER_S)) < 1, 'nearest first');
    assert.equal(Health.hp[farther], max - 60, 'one hull at a time');
    assert.equal(Health.hp[out], max - 60, 'and none at 400 m');

    advance(match, 3);
    assert.equal(Health.hp[near], max, 'whole, and no more');
    assert.ok(Health.hp[farther]! > max - 60, 'then the next');
  });

  it('never touches the hull the deep took', () => {
    const { match, bastion } = skirmish(Faction.Bathyarch);
    const x = Position.x[bastion]! + 3000;
    const y = Position.y[bastion]!;
    hull(match, Faction.Bathyarch, UnitKind.Tender, x, y);
    const crushed = hull(match, Faction.Bathyarch, UnitKind.Corvette, x + 100, y);
    const max = statsFor(UnitKind.Corvette).maxHp;
    Health.hp[crushed] = 100;
    Pressure.unhealable[crushed] = 200;
    advance(match, 30);
    assert.equal(Health.hp[crushed], max - 200, 'crush stays crushed');
  });

  it('does not weld its own plate, and cannot weld quietly', () => {
    const { match, bastion } = skirmish(Faction.Bathyarch);
    const x = Position.x[bastion]! + 3000;
    const y = Position.y[bastion]!;
    const tender = hull(match, Faction.Bathyarch, UnitKind.Tender, x, y);
    Health.hp[tender] = 100;
    advance(match, 2);
    assert.equal(Health.hp[tender], 100, 'a workshop welds other hulls');

    const patient = hull(match, Faction.Bathyarch, UnitKind.Corvette, x + 100, y);
    Health.hp[patient] = 100;
    match.setSilentRunning(0, tender, true);
    advance(match, 2);
    assert.equal(Health.hp[patient], 100, 'silent is not working');
    assert.equal(HullEffect.active[tender], 0);
  });
});

/**
 * The scouts (#506) — docs/units.md, "The scouts"; docs/systems-echo.md §5, §6.
 *
 * Four hulls and the two mechanisms the wave built for them. Each block holds
 * one entry to the sentence its stat block makes: engine off is below silence
 * for every hull and the Glider is the only one still moving there; the
 * Acolyte's ears are its posture; a Beacon transmits on its own clock at a
 * figure the propagation model, not the wave, chose.
 */
describe('engine off — the state below silence', () => {
  it('is quieter than Silent Running, for every hull in the roster', () => {
    // The claim ENGINE_OFF.SIG_FACTOR exists to make structural rather than
    // lucky. A factor on idle would have put a Cruiser above its own silence.
    const { match } = skirmish(Faction.Pelagia);
    for (const kind of Object.values(UnitKind).filter((k) => typeof k === 'number')) {
      const stats = statsFor(kind as UnitKind);
      const eid = hull(match, Faction.Pelagia, kind as UnitKind, 3000, 3000);
      match.setSilentRunning(0, eid, true);
      advance(match, 0.1);
      const silent = Acoustic.sig[eid]!;
      match.setEngineOff(0, eid, true);
      advance(match, 0.1);
      const off = Acoustic.sig[eid]!;
      assert.ok(
        off < silent,
        `${stats.name}: engine off ${off.toFixed(2)} is not below silent ${silent.toFixed(2)}`
      );
      assert.ok(off >= ENGINE_OFF.SIG_FLOOR, `${stats.name} fell through the floor at ${off}`);
    }
  });

  it('stops a hull dead — unless it is the one built to coast', () => {
    const { match } = skirmish(Faction.Pelagia);
    const scout = hull(match, Faction.Pelagia, UnitKind.LightScout, 3000, 3000);
    const glider = hull(match, Faction.Pelagia, UnitKind.Glider, 3000, 3200);
    for (const eid of [scout, glider]) {
      match.orderMove(0, eid, 9000, 3000);
      match.setEngineOff(0, eid, true);
    }
    const scoutFrom = Position.x[scout]!;
    const gliderFrom = Position.x[glider]!;
    advance(match, 6);

    assert.equal(
      Math.round(Position.x[scout]! - scoutFrom),
      0,
      'a Light Scout with its drive cut is a rock'
    );
    // A third of 105 m/s over six seconds, less whatever the order cost it.
    assert.ok(
      Position.x[glider]! - gliderFrom > 100,
      `the Glider coasted only ${(Position.x[glider]! - gliderFrom).toFixed(0)} m`
    );
  });

  it('is the quietest thing in the roster that is still under way', () => {
    // "Nothing else under way is quieter" (docs/units.md, Glider). A Light
    // Scout is quieter with its engine off and is not going anywhere, which is
    // the distinction the doc draws and the one worth holding.
    const { match } = skirmish(Faction.Pelagia);
    const glider = hull(match, Faction.Pelagia, UnitKind.Glider, 3000, 3000);
    match.orderMove(0, glider, 9000, 3000);
    match.setEngineOff(0, glider, true);
    advance(match, 2);
    const gliding = Acoustic.sig[glider]!;
    assert.ok(gliding > 0, 'a gliding hull still emits something');

    for (const kind of Object.values(UnitKind).filter((k) => typeof k === 'number')) {
      const other = hull(match, Faction.Pelagia, kind as UnitKind, 5000, 5000);
      match.orderMove(0, other, 9000, 5000);
      match.setSilentRunning(0, other, true);
      advance(match, 1);
      if (Math.hypot(Velocity.x[other]!, Velocity.y[other]!) < 0.01) continue;
      assert.ok(
        Acoustic.sig[other]! >= gliding,
        `${statsFor(kind as UnitKind).name} moves at ${Acoustic.sig[other]!.toFixed(2)}, ` +
          `under the Glider's ${gliding.toFixed(2)}`
      );
    }
  });

  it('cannot hush a hull that is diving', () => {
    // Descent is a floor over the whole posture chain (docs/systems-depth.md
    // §2): there is no quiet way down, and a third posture does not add one.
    const { match } = skirmish(Faction.Pelagia);
    const glider = hull(match, Faction.Pelagia, UnitKind.Glider, 3000, 3000, 100);
    match.setEngineOff(0, glider, true);
    match.orderDepth(0, glider, 1200);
    advance(match, 1);
    assert.ok(
      Acoustic.sig[glider]! >= DEPTH.DESCENT_SIG,
      `a diving Glider was heard at ${Acoustic.sig[glider]!.toFixed(1)}`
    );
  });
});

describe('the Acolyte — the ears that sit still', () => {
  it('hears at its stationary figure only while it is stopped', () => {
    const { match } = skirmish(Faction.Directorate);
    const stats = statsFor(UnitKind.Acolyte);
    const acolyte = hull(match, Faction.Directorate, UnitKind.Acolyte, 3000, 3000);
    advance(match, 0.5);
    assert.equal(Acoustic.hyd[acolyte], stats.hydStationary);

    match.orderMove(0, acolyte, 9000, 3000);
    advance(match, 1);
    assert.equal(Acoustic.hyd[acolyte], stats.hyd, 'an Acolyte under way hears like any hull');
  });

  it('keeps hearing 60 under way even when it is running silent', () => {
    // docs/units.md design notes: "Silent Running changes what a unit emits,
    // never what it hears." The step is keyed on the hull being still, not on
    // a posture — a moving silent Acolyte is still moving.
    const { match } = skirmish(Faction.Directorate);
    const acolyte = hull(match, Faction.Directorate, UnitKind.Acolyte, 3000, 3000);
    match.orderMove(0, acolyte, 9000, 3000);
    match.setSilentRunning(0, acolyte, true);
    advance(match, 1);
    assert.equal(Acoustic.hyd[acolyte], statsFor(UnitKind.Acolyte).hyd);
  });
});

/**
 * When this hull's owner was told it pinged, in seconds from the call, over
 * the span given. Read off the snapshot, so it is good to one Echo pass.
 */
function pingTimes(match: Match, eid: number, seconds: number): number[] {
  const times: number[] = [];
  for (let step = 1; step <= seconds * SIM.TICK_HZ; step++) {
    const events = match.update(STEP_MS)?.get(0)?.selfEvents ?? [];
    if (events.some((e) => e.kind === SelfEventKind.Ping && e.unitId === eid)) {
      times.push(step / SIM.TICK_HZ);
    }
  }
  return times;
}

/** One Echo pass, and the tick a countdown in floats may round by. */
const PING_TIME_SLACK_S = 1 / SIM.ECHO_HZ + 1 / SIM.TICK_HZ;

describe('the Beacon — the picket that shouts', () => {
  it('pings on its own clock, with nobody ordering it', () => {
    const { match } = skirmish(Faction.Bathyarch);
    const beacon = hull(match, Faction.Bathyarch, UnitKind.Beacon, 3000, 3000);
    const cadenceS = statsFor(UnitKind.Beacon).pingCadenceS!;

    // Nothing yet: the clock starts at a full interval so a Beacon does not
    // announce its navy's build order the instant it leaves the yard.
    advance(match, cadenceS - 2);
    assert.equal(Acoustic.sig[beacon]! > CADENCE_PING.EMITTER_SIG - 1, false, 'pinged early');

    advance(match, 3);
    assert.ok(
      Math.abs(Acoustic.sig[beacon]! - CADENCE_PING.EMITTER_SIG) < 1,
      `the Beacon was heard at ${Acoustic.sig[beacon]!.toFixed(1)}, not its cadence figure`
    );
  });

  it('pings every twenty seconds, counted from one ping to the next', () => {
    // docs/units.md, Beacon: the schedule is what the hull sells its enemy, so
    // it is the period that has to be true and not the quiet between pings.
    // Five of them, so an error in each one adds up past the slack.
    const { match } = skirmish(Faction.Bathyarch);
    const beacon = hull(match, Faction.Bathyarch, UnitKind.Beacon, 3000, 3000);
    const cadenceS = statsFor(UnitKind.Beacon).pingCadenceS!;
    assert.equal(cadenceS, 20);

    const times = pingTimes(match, beacon, cadenceS * 6 + 1);
    assert.equal(times.length, 6, `pinged at ${times.join(', ')} s`);
    times.forEach((at, i) => {
      assert.ok(
        Math.abs(at - cadenceS * (i + 1)) <= PING_TIME_SLACK_S,
        `ping ${i + 1} came at ${at.toFixed(2)} s: ${times.join(', ')}`
      );
    });
  });

  it('drops the ping that falls due inside its commander’s own, and keeps the schedule', () => {
    const { match } = skirmish(Faction.Bathyarch);
    const beacon = hull(match, Faction.Bathyarch, UnitKind.Beacon, 3000, 3000);
    const cadenceS = statsFor(UnitKind.Beacon).pingCadenceS!;

    // The button, pressed one second before the picket's own ping is due.
    advance(match, cadenceS - 1);
    match.activeSonar(0, beacon);
    const times = pingTimes(match, beacon, cadenceS + 2);
    assert.equal(times.length, 2, `pinged at ${times.join(', ')} s`);
    assert.ok(times[0]! <= PING_TIME_SLACK_S, 'the first is the commander’s');
    assert.ok(
      Math.abs(times[1]! - (cadenceS + 1)) <= PING_TIME_SLACK_S,
      `the next came ${times[1]!.toFixed(2)} s after the button, off the schedule`
    );
  });

  it('holds its clock through silence instead of restarting it', () => {
    const { match } = skirmish(Faction.Bathyarch);
    const beacon = hull(match, Faction.Bathyarch, UnitKind.Beacon, 3000, 3000);
    const cadenceS = statsFor(UnitKind.Beacon).pingCadenceS!;

    advance(match, cadenceS - 5);
    match.setSilentRunning(0, beacon, true);
    assert.deepEqual(pingTimes(match, beacon, cadenceS * 2), [], 'pinged under silence');
    match.setSilentRunning(0, beacon, false);
    const [first] = pingTimes(match, beacon, cadenceS);
    assert.ok(
      first !== undefined && Math.abs(first - 5) <= PING_TIME_SLACK_S,
      `the held ping came ${first} s after the silence, not the five it had left`
    );
  });

  it('transmits at the figures the propagation model chose, not at the button’s', () => {
    // The whole point of deriving the cheap ping: it is the same mechanism at
    // a lower emitter figure, and both radii fall out of that one number.
    assert.equal(CADENCE_PING.EMITTER_SIG, 80);
    assert.ok(CADENCE_PING.REVEAL_RADIUS_M < ACTIVE_SONAR.REVEAL_RADIUS_M);
    assert.ok(CADENCE_PING.SELF_REVEAL_RADIUS_M < ACTIVE_SONAR.SELF_REVEAL_RADIUS_M);
    // Both scale by the same factor, because both come from the same curve.
    const reveal = CADENCE_PING.REVEAL_RADIUS_M / ACTIVE_SONAR.REVEAL_RADIUS_M;
    const self = CADENCE_PING.SELF_REVEAL_RADIUS_M / ACTIVE_SONAR.SELF_REVEAL_RADIUS_M;
    assert.ok(Math.abs(reveal - self) < 1e-9, 'the two radii came off different curves');
    // The figures docs/units.md and docs/systems-echo.md §5 quote.
    assert.equal(Math.round(CADENCE_PING.REVEAL_RADIUS_M), 808);
    assert.equal(Math.round(CADENCE_PING.SELF_REVEAL_RADIUS_M), 2156);
  });

  it('stops transmitting when its owner tells it to be quiet', () => {
    // The hull's only counter-play for its own side: a picket that could not
    // be shut up is a hull you can never move past your own map quietly.
    const { match } = skirmish(Faction.Bathyarch);
    const beacon = hull(match, Faction.Bathyarch, UnitKind.Beacon, 3000, 3000);
    match.setSilentRunning(0, beacon, true);
    advance(match, statsFor(UnitKind.Beacon).pingCadenceS! + 3);
    assert.ok(
      Acoustic.sig[beacon]! < 20,
      `a silenced Beacon was heard at ${Acoustic.sig[beacon]!.toFixed(1)}`
    );
  });
});

/**
 * The ordnance hulls (#507) — docs/units.md, "The ordnance hulls";
 * docs/systems-combat.md §5, §8.
 *
 * Three mechanisms and one thing that was already true and had never been
 * proven: a screen laid from a magazine, a torpedo that keeps its solution, a
 * charge that goes up, and the arming rules reading the same when it does.
 */
describe('the Weaver — a screen, laid', () => {
  it('lays from its magazine, spaced, and empties', () => {
    const { match } = skirmish(Faction.Pelagia);
    const weaver = hull(match, Faction.Pelagia, UnitKind.Weaver, 3000, 3000);
    const magazine = statsFor(UnitKind.Weaver).decoyMagazine!;

    const first = match.layDecoy(0, weaver);
    assert.ok(first > 0, 'the first lay should come out');
    // Spaced: the second is refused until the interval has run.
    assert.equal(match.layDecoy(0, weaver), 0, 'a magazine must not empty in one tick');

    let laid = 1;
    for (let i = 0; i < magazine * 3; i++) {
      advance(match, ORDNANCE.LAID_DECOY.INTERVAL_S + 0.1);
      if (match.layDecoy(0, weaver) > 0) laid++;
    }
    assert.equal(laid, magazine, `the magazine is ${magazine} and no more, got ${laid}`);
  });

  it('lays a decoy that is quieter and longer-lived than a countermeasure', () => {
    // The two lies are asked for different things (docs/systems-combat.md §5):
    // a countermeasure out-shouts one hull for a moment, a laid decoy has to
    // be mistaken for a hull for as long as an approach takes.
    const { match } = skirmish(Faction.Pelagia);
    const weaver = hull(match, Faction.Pelagia, UnitKind.Weaver, 3000, 3000);
    const corvette = hull(match, Faction.Pelagia, UnitKind.Corvette, 5000, 5000);

    const screen = match.layDecoy(0, weaver);
    const reflex = match.deployNoisemaker(0, corvette);
    assert.ok(screen > 0 && reflex > 0);

    assert.equal(Acoustic.sig[screen], ORDNANCE.LAID_DECOY.SIG);
    assert.equal(Acoustic.sig[reflex], ORDNANCE.NOISEMAKER.SIG);
    assert.ok(Acoustic.sig[screen]! < Acoustic.sig[reflex]!, 'quieter');
    assert.ok(Ordnance.remainingS[screen]! > Ordnance.remainingS[reflex]!, 'and longer-lived');
    // Still the same kind, and it has to be: a seeker that could tell them
    // apart could tell a decoy from a hull.
    assert.equal(Ordnance.kind[screen], Ordnance.kind[reflex]);
  });

  it('keeps the laid decoy at 45 for its whole life, not only at the lay (#1314)', () => {
    // `ordnanceSystem` writes every piece of ordnance's SIG each tick, and read
    // off the kind a laid decoy is a countermeasure: 45 at the lay, 70 from
    // the first tick on, for the 25 s a screen is meant to pass for a hull.
    const { match } = skirmish(Faction.Pelagia);
    const weaver = hull(match, Faction.Pelagia, UnitKind.Weaver, 3000, 3000);
    const screen = match.layDecoy(0, weaver);
    assert.ok(screen > 0);
    for (const seconds of [1 / SIM.TICK_HZ, 1, 18]) {
      advance(match, seconds);
      assert.ok(Ordnance.remainingS[screen]! > 0, 'the premise: the screen is still in the water');
      assert.equal(
        Acoustic.sig[screen],
        ORDNANCE.LAID_DECOY.SIG,
        `${Ordnance.remainingS[screen]} s left`
      );
    }
  });
});

describe('the Lance — one shot, and only at what it faces', () => {
  it('refuses a bearing outside the hull’s own cone', () => {
    const { match } = skirmish(Faction.Hadron);
    const lance = hull(match, Faction.Hadron, UnitKind.Lance, 3000, 3000);
    Heading.rad[lance] = 0; // pointing up +X

    // Dead astern: the one bearing the hull is quietest in, and cannot shoot.
    assert.equal(launchTorpedo(match.world, lance, 1000, 3000), 0, 'astern is refused');
    assert.equal(
      Magazine.torpedoes[lance],
      statsFor(UnitKind.Lance).torpedoMagazine,
      'and a refused shot stays in the tube'
    );

    // Dead ahead: allowed, and it is the only torpedo aboard.
    const fired = launchTorpedo(match.world, lance, 6000, 3000);
    assert.ok(fired > 0, 'ahead is allowed');
    assert.equal(Magazine.torpedoes[lance], 0, 'a magazine of one is now empty');
    assert.equal(Ordnance.locked[fired], 1, 'and the shot is committed');
  });

  it('holds its solution where an ordinary torpedo would be decoyed', () => {
    // The triangle's missing edge (docs/systems-combat.md §2, §5): a decoy
    // works by being the loudest thing *now*, and this is the one weapon that
    // is not listening.
    const { match } = skirmish(Faction.Hadron);
    const lance = hull(match, Faction.Hadron, UnitKind.Lance, 3000, 3000);
    const corvette = hull(match, Faction.Hadron, UnitKind.Corvette, 3000, 3200);
    Heading.rad[lance] = 0;

    const locked = launchTorpedo(match.world, lance, 6000, 3000);
    const loose = launchTorpedo(match.world, corvette, 6000, 3200);
    assert.ok(locked > 0 && loose > 0);
    assert.equal(Ordnance.locked[locked], 1);
    assert.equal(Ordnance.locked[loose], 0, 'an ordinary tube commits to nothing');
  });
});

describe('the Thurible — the charge that goes up', () => {
  it('floats a charge into the band above, at the ascent rate', () => {
    const { match } = skirmish(Faction.Directorate);
    // Abyssal, which is the water the Listening owns and the only place "up"
    // is a different band: the Shelf ends at 400 m and MidWater at 1,800.
    const thurible = hull(match, Faction.Directorate, UnitKind.Thurible, 3000, 3000, 2000);
    const charge = match.orderDepthCharge(0, thurible, 900);
    assert.ok(charge > 0, 'a charge set above should be accepted');

    const from = Position.depth[charge]!;
    advance(match, 1);
    const travelled = from - Position.depth[charge]!;
    assert.ok(travelled > 0, 'it should be rising');
    // The slow direction, and that asymmetry is the point: a defender above
    // gets three times the warning a defender below does.
    assert.ok(
      travelled <= DEPTH.ASCENT_RATE_MPS * 1.1,
      `rose ${travelled.toFixed(0)} m in a second, faster than the ascent rate`
    );
    assert.ok(
      DEPTH.ASCENT_RATE_MPS < DEPTH.DESCENT_RATE_MPS,
      'and up is slower than down, which is what makes it a different weapon'
    );
  });

  it('still refuses a charge that does not cross a band, in either direction', () => {
    const { match } = skirmish(Faction.Directorate);
    const thurible = hull(match, Faction.Directorate, UnitKind.Thurible, 3000, 3000, 2000);
    assert.equal(match.orderDepthCharge(0, thurible, 2200), 0, 'its own band is refused');
  });

  it('cycles its rack twice as fast as a hull that is not built for it', () => {
    const { match } = skirmish(Faction.Directorate);
    // Both in MidWater, bombing up into the Shelf, so the Corvette is not
    // being crushed while the comparison runs.
    const thurible = hull(match, Faction.Directorate, UnitKind.Thurible, 3000, 3000, 1000);
    const corvette = hull(match, Faction.Directorate, UnitKind.Corvette, 3200, 3000, 1000);

    assert.ok(match.orderDepthCharge(0, thurible, 200) > 0);
    assert.ok(match.orderDepthCharge(0, corvette, 200) > 0);

    // Between the two cooldowns: the Thurible is ready and the Corvette is not.
    advance(match, statsFor(UnitKind.Thurible).depthChargeCooldownS! + 0.5);
    assert.ok(match.orderDepthCharge(0, thurible, 200) > 0, 'the rack should be back');
    assert.equal(match.orderDepthCharge(0, corvette, 200), 0, 'and everyone else waits');
  });
});

describe('the Broadside — twelve seconds of ordnance', () => {
  it('carries four and rearms only at a depot', () => {
    const { match } = skirmish(Faction.Bathyarch);
    const broadside = hull(match, Faction.Bathyarch, UnitKind.Broadside, 6000, 6000);
    assert.equal(Magazine.torpedoes[broadside], 4, 'four tubes, four fish');

    for (let i = 0; i < 4; i++) {
      assert.ok(launchTorpedo(match.world, broadside, 9000, 6000) > 0, `launch ${i + 1}`);
    }
    assert.equal(launchTorpedo(match.world, broadside, 9000, 6000), 0, 'and then nothing');

    // Far from home: the field never refills a magazine (§5, "Ammunition").
    advance(match, ORDNANCE.TORPEDO.REARM_TIME_S * 2);
    assert.equal(Magazine.torpedoes[broadside], 0, 'a spent Broadside stays spent out here');
  });
});

describe('the rearm — each hull to its own magazine (#1092)', () => {
  // The rearm used to stop at the roster's two whatever the hull carried, so
  // a Broadside came home to half a magazine and a Lance to twice its one.
  // Emptied by hand rather than by launching: the Lance's cone and the
  // launches' noise are other tests' business, and this one is the depot's.
  for (const [navy, kind] of [
    [Faction.Bathyarch, UnitKind.Broadside],
    [Faction.Hadron, UnitKind.Lance],
  ] as const) {
    it(`refills a ${UnitKind[kind]} at the Bastion to its magazine and no further`, () => {
      const { match, bastion } = skirmish(navy);
      const x = Position.x[bastion]! + 150;
      const at = hull(match, navy, kind, x, Position.y[bastion]!);
      const magazine = statsFor(kind).torpedoMagazine!;
      Magazine.torpedoes[at] = 0;

      advance(match, ORDNANCE.TORPEDO.REARM_TIME_S * magazine + 1);
      assert.equal(Magazine.torpedoes[at], magazine, `${magazine} at 15 s a torpedo`);
      advance(match, ORDNANCE.TORPEDO.REARM_TIME_S * 2);
      assert.equal(Magazine.torpedoes[at], magazine, 'and not one past it');
    });
  }
});

describe('the rearm — only at a depot that stands (#1316)', () => {
  // A Foundry site rearmed torpedoes and decoys from the moment it was placed,
  // as a finished one does: a forward rearm point for the price of a site.
  // Far from the Bastion, so the Foundry is the only depot in reach.
  it('rearms nothing beside a Foundry site, and rearms once it is built', () => {
    const { match } = skirmish(Faction.Pelagia);
    const foundry = spawnStructure(match.world, {
      kind: StructureKind.Foundry,
      slot: 0,
      faction: Faction.Pelagia,
      x: 6000,
      y: 6000,
    });
    const corvette = hull(match, Faction.Pelagia, UnitKind.Corvette, 6100, 6000);
    const weaver = hull(match, Faction.Pelagia, UnitKind.Weaver, 6000, 6100);
    Magazine.torpedoes[corvette] = 0;
    DecoyMagazine.decoys[weaver] = 0;

    advance(match, ORDNANCE.TORPEDO.REARM_TIME_S * 2 + 1);
    assert.ok(hasComponent(match.world, UnderConstruction, foundry), 'the premise: still a site');
    assert.equal(Magazine.torpedoes[corvette], 0, 'a site rearmed a torpedo');
    assert.equal(DecoyMagazine.decoys[weaver], 0, 'a site racked a decoy');

    for (let s = 0; hasComponent(match.world, UnderConstruction, foundry); s++) {
      assert.ok(s < structureStatsFor(StructureKind.Foundry).buildTimeS * 4, 'it never finished');
      advance(match, 1);
    }
    advance(match, ORDNANCE.TORPEDO.REARM_TIME_S + 1);
    assert.equal(Magazine.torpedoes[corvette], 1, 'the built Foundry rearms');
    assert.equal(DecoyMagazine.decoys[weaver], 1, 'and racks decoys');
  });

  it('starts no rearm at a depot destroyed this tick, though the reap has not come', () => {
    // Combat runs before the rearm in a step and the reap after both, so a
    // depot shot down this tick is still in the world at 0 hp when the rearm
    // looks for one. Set by hand, as combat would leave it.
    const { match } = skirmish(Faction.Pelagia);
    const foundry = spawnStructure(match.world, {
      kind: StructureKind.Foundry,
      slot: 0,
      faction: Faction.Pelagia,
      x: 6000,
      y: 6000,
      prebuilt: true,
    });
    const corvette = hull(match, Faction.Pelagia, UnitKind.Corvette, 6100, 6000);
    Magazine.torpedoes[corvette] = 0;
    Health.hp[foundry] = 0;
    advance(match, 1 / SIM.TICK_HZ);
    assert.equal(Magazine.rearmRemainingS[corvette], 0, 'the rearm began at a dead depot');
  });
});

/**
 * The siege hulls (#508) — docs/units.md, "The siege hulls";
 * docs/systems-combat.md §9, "A weapon that is not a weapon".
 *
 * Four answers to a wall, and only one of them is a gun. Each block holds the
 * sentence its stat block makes: the cutter is useless against hulls, the
 * spore is silent and finite, the song is a place, and the bell will not ring
 * while it moves.
 */
describe('the Furnace — one weapon, two numbers', () => {
  it('cuts a wall down and cannot fight a hull', () => {
    const furnace = statsFor(UnitKind.Furnace);
    const corvette = statsFor(UnitKind.Corvette);
    const refinery = structureStatsFor(StructureKind.Refinery);

    const wall =
      Math.ceil(refinery.maxHp / furnace.attackDamageStructure!) * furnace.attackCooldownS;
    assert.ok(wall >= 25 && wall <= 40, `§9 wants 25–40 s on a Refinery, got ${wall}`);

    const hull_ = Math.ceil(corvette.maxHp / furnace.attackDamage) * furnace.attackCooldownS;
    assert.ok(hull_ >= 90, `§9 wants ≥ 90 s on a Corvette, got ${hull_}`);
    // And the other way round is the trade: a Corvette eats it in a third of
    // the time the cutter would need to answer — 32 s against 94.
    const eaten = Math.ceil(furnace.maxHp / corvette.attackDamage) * corvette.attackCooldownS;
    assert.ok(
      eaten * 2 < hull_,
      `a Corvette must out-trade a cutter: ${eaten} s against the Furnace's ${hull_} s`
    );
  });

  it('is heard cutting, and cannot be ordered quiet while it works', () => {
    // You may have the wall or the silence, never both — and the mechanism is
    // not that silence stops the cutting, it is that the next cycle *breaks*
    // the silence (docs/systems-combat.md §6). A Furnace told to go quiet
    // mid-siege keeps cutting and is loud again within one cycle, which is the
    // same promise arrived at from the other side.
    const { match } = skirmish(Faction.Bathyarch);
    const foundry = spawnStructure(match.world, {
      kind: StructureKind.Foundry,
      slot: 1,
      faction: Faction.Pelagia,
      x: 3100,
      y: 3000,
      prebuilt: true,
    });
    const furnace = hull(match, Faction.Bathyarch, UnitKind.Furnace, 3000, 3000);
    // Ordered, not opportunistic: a structure is never auto-acquired, which is
    // the right rule for a hull whose gun is almost useless against anything
    // that moves. `Weapon.orderedTargetEid` is the field `orderAttackContact`
    // writes; the handle path needs an Echo pass this test has no use for.
    Weapon.orderedTargetEid[furnace] = foundry;
    const full = Health.hp[foundry]!;

    // Long enough for it to close, settle against the footprint and start
    // cutting: an ordered siege hull walks in first, and the SIG that matters
    // is the one it makes once it is working.
    advance(match, 12);
    assert.ok(Health.hp[foundry]! < full, 'the cutters should be biting');
    assert.ok(
      Acoustic.sig[furnace]! >= statsFor(UnitKind.Furnace).sigWorking!,
      `a cutting Furnace should be heard at 75, got ${Acoustic.sig[furnace]!.toFixed(1)}`
    );

    match.setSilentRunning(0, furnace, true);
    const held = Health.hp[foundry]!;
    advance(match, 3);
    assert.ok(Health.hp[foundry]! < held, 'the order did not stop the cutters');
    assert.ok(
      Acoustic.sig[furnace]! >= statsFor(UnitKind.Furnace).sigWorking!,
      `and the silence did not survive the next cycle, got ${Acoustic.sig[furnace]!.toFixed(1)}`
    );
  });
});

describe('the Blight — a spore, and silence', () => {
  it('eats 60% of a wall in 60 s and stops', () => {
    const { match } = skirmish(Faction.Pelagia);
    const refinery = spawnStructure(match.world, {
      kind: StructureKind.Refinery,
      slot: 1,
      faction: Faction.Directorate,
      x: 3100,
      y: 3000,
      prebuilt: true,
    });
    const full = structureStatsFor(StructureKind.Refinery).maxHp;
    assert.equal(Health.hp[refinery], full, 'prebuilt, so the fraction below is honest');
    assert.ok(seedSpore(match.world, refinery, 0), 'the first strain takes');
    assert.equal(seedSpore(match.world, refinery, 0), false, 'and a second does not stack');

    advance(match, HULL_EFFECTS.BLIGHT.DURATION_S + 2);
    const taken = (full - Health.hp[refinery]!) / full;
    const wanted = HULL_EFFECTS.BLIGHT.PER_S * HULL_EFFECTS.BLIGHT.DURATION_S;
    assert.ok(
      Math.abs(taken - wanted) < 0.02,
      `expected ~${(wanted * 100).toFixed(0)}% taken, got ${(taken * 100).toFixed(1)}%`
    );
    // And never the last of it: a spore makes a base takeable, it does not
    // take one (docs/systems-combat.md §9).
    assert.ok(Health.hp[refinery]! > 0, 'a spore alone must not finish a wall');
  });

  it('does not change what the wall sounds like while it dies', () => {
    // The design claim, and the reason the counter-play is *looking*.
    const { match } = skirmish(Faction.Pelagia);
    const refinery = spawnStructure(match.world, {
      kind: StructureKind.Refinery,
      slot: 1,
      faction: Faction.Directorate,
      x: 6000,
      y: 6000,
      prebuilt: true,
    });
    advance(match, 1);
    const before = Acoustic.sig[refinery]!;
    seedSpore(match.world, refinery, 0);
    advance(match, 10);

    assert.ok(Health.hp[refinery]! < structureStatsFor(StructureKind.Refinery).maxHp);
    assert.equal(
      Acoustic.sig[refinery],
      before,
      'a spored wall must sound exactly like an unspored one'
    );
  });

  it('reseeds once its cooldown has run, through the order a player gives (#1226)', () => {
    // docs/units.md, the Blight: "reseedable every 45 s". Through
    // `Match.seedSpore`, where the clock lives, rather than the strain alone.
    const { match } = skirmish(Faction.Pelagia);
    const blight = hull(match, Faction.Pelagia, UnitKind.Blight, 6000, 6000);
    const wall = (x: number): number =>
      spawnStructure(match.world, {
        kind: StructureKind.Refinery,
        slot: 1,
        faction: Faction.Directorate,
        x,
        y: 6000,
        prebuilt: true,
      });
    const [first, second] = [wall(6200), wall(5800)];
    // The order names a wall by its handle, so each is found in what the
    // Blight's own side hears of it.
    const handleOf = (target: number): number => {
      let best: { id: number; d: number } | undefined;
      for (const contact of snapshotOf(match).contacts) {
        const d = Math.hypot(contact.x - Position.x[target]!, contact.y - Position.y[target]!);
        if (best === undefined || d < best.d) best = { id: contact.id, d };
      }
      assert.ok(best !== undefined && best.d < 50, 'the premise: the Blight hears the wall');
      return best.id;
    };

    // The bytes a recycled entity id keeps: a dead armed hull's decoy suite
    // left cold. The Blight's clock is its own now, so they decide nothing.
    Countermeasure.cooldownRemainingS[blight] = HULL_EFFECTS.BLIGHT.COOLDOWN_S;

    assert.ok(match.seedSpore(0, blight, handleOf(first)), 'the first wall takes a strain');
    assert.equal(
      match.seedSpore(0, blight, handleOf(second)),
      false,
      'the second waits out the cooldown'
    );
    // Held to the clause's 45 s on both sides. Each `handleOf` waits for the
    // next Echo pass, a fifth of a second, which both margins absorb.
    advance(match, HULL_EFFECTS.BLIGHT.COOLDOWN_S - 1);
    assert.equal(
      match.seedSpore(0, blight, handleOf(second)),
      false,
      'still cold a second short of the cooldown'
    );
    advance(match, 2);
    assert.ok(match.seedSpore(0, blight, handleOf(second)), 'and takes one once it has run');
  });
});

describe('the Lure — a song, and the Drift', () => {
  it('weights what fauna hear near the point it sang at, and only there', () => {
    const { match } = skirmish(Faction.Directorate);
    const lure = hull(match, Faction.Directorate, UnitKind.Lure, 4000, 4000);

    assert.equal(songWeightAt(match.world, 4000, 4000), 1, 'silent until it sings');
    assert.ok(match.sing(0, lure), 'the song starts');
    assert.equal(match.sing(0, lure), false, 'and does not restart while it runs');

    assert.equal(songWeightAt(match.world, 4000, 4000), HULL_EFFECTS.LURE.AGGRO_MULTIPLIER);
    assert.equal(
      songWeightAt(match.world, 4000 + HULL_EFFECTS.LURE.RADIUS_M + 50, 4000),
      1,
      'and nothing outside its radius'
    );
  });

  it('is a place, not a hull — the song outlives the singer moving away', () => {
    const { match } = skirmish(Faction.Directorate);
    const lure = hull(match, Faction.Directorate, UnitKind.Lure, 4000, 4000);
    assert.ok(match.sing(0, lure));

    match.orderMove(0, lure, 9000, 4000);
    advance(match, 10);
    assert.ok(Position.x[lure]! > 4200, 'the Lure should have left');
    assert.equal(
      songWeightAt(match.world, 4000, 4000),
      HULL_EFFECTS.LURE.AGGRO_MULTIPLIER,
      'and the Drift should still be being called to where it sang'
    );
  });

  it('runs out, and then goes quiet', () => {
    const { match } = skirmish(Faction.Directorate);
    const lure = hull(match, Faction.Directorate, UnitKind.Lure, 4000, 4000);
    assert.ok(match.sing(0, lure));
    advance(match, HULL_EFFECTS.LURE.SONG_S + 1);
    assert.equal(songWeightAt(match.world, 4000, 4000), 1);
  });

  it('breaks silence to sing, +40 spike and all (#1272)', () => {
    const { match } = skirmish(Faction.Directorate);
    const lure = hull(match, Faction.Directorate, UnitKind.Lure, 4000, 4000);
    const song = statsFor(UnitKind.Lure).sigWorking!;
    match.setSilentRunning(0, lure, true);
    advance(match, 3);
    const quiet = Acoustic.sig[lure]!;
    assert.ok(quiet <= 8, `the premise: a silent Lure, got ${quiet.toFixed(1)}`);

    assert.ok(match.sing(0, lure), 'the song starts');
    assert.equal(SilentRunning.active[lure], 0, 'and the posture is gone with it');
    // Watched over the spike's own window, so the event and the peak are
    // caught wherever the next Echo pass falls.
    let broke = false;
    let peak = 0;
    for (let i = 0; i < SIM.TICK_HZ * SILENT_RUNNING.BREAK_SILENCE_DURATION_S; i++) {
      const snapshots = match.update(STEP_MS);
      peak = Math.max(peak, Acoustic.sig[lure]!);
      broke ||=
        snapshots
          ?.get(0)
          ?.selfEvents.some((e) => e.kind === SelfEventKind.BreakSilence && e.unitId === lure) ??
        false;
    }
    assert.ok(broke, 'the break is reported, as a shot is');
    assert.ok(
      peak >= Math.min(100, song + SILENT_RUNNING.BREAK_SILENCE_SIG_SPIKE) - 1,
      `the first bar is the loudest, got ${peak.toFixed(1)}`
    );

    advance(match, HULL_EFFECTS.LURE.SONG_S);
    assert.ok(
      Acoustic.sig[lure]! > quiet + 1,
      `and the silence does not come back when the song ends, got ${Acoustic.sig[lure]!.toFixed(1)}`
    );
  });

  it('pays no spike when it was not silent', () => {
    const { match } = skirmish(Faction.Directorate);
    const lure = hull(match, Faction.Directorate, UnitKind.Lure, 4000, 4000);
    advance(match, 1);
    assert.ok(match.sing(0, lure));
    advance(match, 1);
    assert.equal(Acoustic.spikeAmount[lure], 0, 'no spike: there was no silence to break');
    assert.ok(
      Acoustic.sig[lure]! >= statsFor(UnitKind.Lure).sigWorking!,
      'and it is heard at the song all the same'
    );
  });
});

describe('the Tocsin — the bell', () => {
  it('will not fire while it moves, and does while it stands', () => {
    const { match } = skirmish(Faction.Hadron);
    const turret = spawnStructure(match.world, {
      kind: StructureKind.SentinelTurret,
      slot: 1,
      faction: Faction.Pelagia,
      x: 5000,
      y: 4000,
      prebuilt: true,
    });
    const tocsin = hull(match, Faction.Hadron, UnitKind.Tocsin, 4000, 4000);
    Weapon.orderedTargetEid[tocsin] = turret;

    // Under way, well inside its 1,400 m reach: nothing happens.
    match.orderMove(0, tocsin, 4000, 9000);
    advance(match, 3);
    assert.equal(
      Health.hp[turret],
      structureStatsFor(StructureKind.SentinelTurret).maxHp,
      'a moving Tocsin must not have fired'
    );

    // Stopped: the bell rings.
    match.orderStop(0, tocsin);
    advance(match, 12);
    assert.ok(
      Health.hp[turret]! < structureStatsFor(StructureKind.SentinelTurret).maxHp,
      'a standing Tocsin should be cutting the turret down'
    );
  });
});

/**
 * The mid-tier's two rules — docs/systems-combat.md §11.5, #531.
 *
 * Both are guns that read `Acoustic.sig`, and both are asserted against a real
 * `Match` rather than against arithmetic, because the number they read is one
 * `acousticsSystem` writes every tick out of the posture chain, the hold, the
 * Veil and the Klaxon's own line. A test that fed them a listed figure would
 * be asserting the stat block, which `ttkBands.test.ts` already does.
 */
describe('the mid-tier — guns that read SIG', () => {
  it('the Derrick shoots the loudest enemy in range, not the nearest', () => {
    const { match } = skirmish(Faction.Bathyarch);
    const shooter = hull(match, Faction.Bathyarch, UnitKind.Derrick, 6000, 6000);
    const range = statsFor(UnitKind.Derrick).attackRangeM;

    // Two enemies, both well inside the gun. The near one is a Light Scout at
    // SIG 6 idle; the far one a Corvette at 28. Nearest-first would take the
    // Scout every time — it is less than half the distance.
    const near = spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6000 + range * 0.25,
      y: 6000,
    });
    const far = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6000 + range * 0.7,
      y: 6000,
    });
    advance(match, 0.2);
    assert.ok(
      Acoustic.sig[far]! > Acoustic.sig[near]!,
      `the premise: the far hull is the loud one, ${Acoustic.sig[far]} against ${Acoustic.sig[near]}`
    );

    const nearHp = Health.hp[near]!;
    const farHp = Health.hp[far]!;
    advance(match, 6);
    assert.ok(
      Health.hp[far]! < farHp,
      'the Derrick fires on the loudest hull in range, though it is the farther one'
    );
    assert.equal(Health.hp[near]!, nearHp, 'and leaves the quiet hull standing closer alone');
    assert.ok(Health.hp[shooter]! > 0, 'the shooter is alive to have done it');
  });

  it('and only inside its range, however loud the water beyond it (#1219)', () => {
    const { match } = skirmish(Faction.Bathyarch);
    const shooter = hull(match, Faction.Bathyarch, UnitKind.Derrick, 6000, 6000);
    const range = statsFor(UnitKind.Derrick).attackRangeM;

    // A Corvette inside the gun, and a Cruiser louder than it four ranges
    // off: "the loudest live enemy inside its weapon range" (§11.5) is the
    // Corvette. An unordered gun does not chase, so a rule that took the
    // Cruiser would fire at nothing.
    const inside = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6000 + range * 0.7,
      y: 6000,
    });
    const beyond = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6000 - range * 4,
      y: 6000,
    });
    advance(match, 0.2);
    assert.ok(
      Acoustic.sig[beyond]! > Acoustic.sig[inside]!,
      `the premise: the out-of-range hull is the loud one, ${Acoustic.sig[beyond]} against ${Acoustic.sig[inside]}`
    );

    const insideHp = Health.hp[inside]!;
    advance(match, 6);
    assert.ok(Health.hp[inside]! < insideHp, 'the Derrick fires on the hull its gun can reach');
    assert.ok(Health.hp[shooter]! > 0, 'the shooter is alive to have done it');
  });

  it('the Responsory hits a loud hull harder than a quiet one with the same plate', () => {
    const threshold = statsFor(UnitKind.Responsory).loudTargetSigThreshold!;
    // Two identical Caissons, one under way and one with its drive cut. Same
    // hull, same plate, same gun pointed at it — the only difference is what
    // the shooter can hear, which is the whole of the rule.
    const damageTo = (engineOff: boolean): { dealt: number; sig: number } => {
      const { match } = skirmish(Faction.Hadron, 77);
      hull(match, Faction.Hadron, UnitKind.Responsory, 6000, 6000);
      const target = spawnUnit(match.world, {
        kind: UnitKind.Caisson,
        slot: 1,
        faction: Faction.Bathyarch,
        x: 6000 + statsFor(UnitKind.Responsory).attackRangeM * 0.5,
        y: 6000,
      });
      if (engineOff) match.setEngineOff(1, target, true);
      advance(match, 0.4);
      const sig = Acoustic.sig[target]!;
      const before = Health.hp[target]!;
      advance(match, 8);
      return { dealt: before - Health.hp[target]!, sig };
    };

    const loud = damageTo(false);
    const quiet = damageTo(true);
    assert.ok(
      loud.sig > threshold && quiet.sig <= threshold,
      `the premise: ${loud.sig.toFixed(1)} over the line and ${quiet.sig.toFixed(1)} under it`
    );
    assert.ok(
      loud.dealt > 0 && quiet.dealt > 0,
      `both were shot at: ${loud.dealt} loud, ${quiet.dealt} quiet`
    );
    assert.ok(
      loud.dealt > quiet.dealt,
      `a Caisson over the line takes more from the same gun: ${loud.dealt} against ${quiet.dealt}`
    );
  });
});
