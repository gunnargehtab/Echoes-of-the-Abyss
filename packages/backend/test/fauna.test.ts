/**
 * The Drift (#104).
 *
 * Two properties carry this feature, and both are easy to lose in a refactor
 * while the code still looks right.
 *
 * **Fauna are contacts, resolved by the unmodified detection path.** §3: "At
 * Tier 1 and Tier 2 there is no marker, colour, or sound that distinguishes
 * fauna from an army." If a creature is distinguishable one tier early, the
 * mechanic is gone while appearing to work — a generous stream of Tier-1
 * smudges stops being ambiguous and becomes a free minimap.
 *
 * **Fauna attack the loudest thing, not the nearest.** §2's last line, and the
 * reason the Drift is a strategic object rather than wildlife. "Nearest" would
 * be a one-word change that looks identical and destroys it.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hasComponent } from 'bitecs';
import {
  ACTIVE_SONAR,
  Biome,
  DRIFT,
  DRIFT_ROSTER,
  Faction,
  FaunaSpecies,
  FaunaStage,
  ResolutionTier,
  SIM,
  THERMOCLINE_DUCT_BOTTOM_M,
  THERMOCLINE_DUCT_TOP_M,
  UnitKind,
  detectionRatio,
  faunaStatsFor,
} from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { Terrain } from '../src/sim/terrain.ts';
import { economyFor, spawnFauna, spawnUnit } from '../src/sim/world.ts';
import { Fauna, Health, Position, Unit } from '../src/sim/components.ts';
import { countFauna, DRIFT_SLOT } from '../src/sim/systems/fauna.ts';
import {
  ABYSSAL_RIFT_CORRIDOR,
  KELP_LABYRINTH,
  VENTFRONT_DIVIDE,
  terrainFor,
  type MapDefinition,
} from '../src/sim/maps/index.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;

function bareMap(): MapDefinition {
  return { ...VENTFRONT_DIVIDE, id: 'test-drift', regions: [], hazards: [] };
}

/** A quiet match with no fauna seeded, so a test places exactly what it wants. */
function emptyMatch(seed = 71) {
  const match = new Match(bareMap(), {
    fauna: false,
    seed,
    terrain: new Terrain(8000, 8000, 250),
  });
  match.addPlayer(0, Faction.Bathyarch);
  return match;
}

function advance(match: Match, seconds: number) {
  let last = null;
  for (let i = 0; i < seconds * SIM.TICK_HZ; i++) {
    const snapshots = match.update(STEP_MS);
    if (snapshots !== null) last = snapshots;
  }
  return last;
}

/** A scout beside a creature of `species`, so that slot 0 holds it classified. */
function besideACreature(species: FaunaSpecies) {
  const match = emptyMatch(77);
  // Slot 1 watches from as near. It owns nothing the creature hears better.
  match.addPlayer(1, Faction.Pelagia);
  const creature = spawnFauna(match.world, { species, x: 4000, y: 4000 });
  const depth = Position.depth[creature]!;
  const hull = { kind: UnitKind.LightScout, y: 4000, depth };
  const scout = spawnUnit(match.world, { ...hull, slot: 0, faction: Faction.Bathyarch, x: 4150 });
  spawnUnit(match.world, { ...hull, slot: 1, faction: Faction.Pelagia, x: 3850 });
  /** Hold the creature on a rung of the ladder, deaf, and read what each slot is sent. */
  const on = (stage: FaunaStage, target = scout) => {
    let last = null;
    while (last === null) {
      Fauna.stage[creature] = stage;
      Fauna.targetEid[creature] = target;
      Fauna.senseS[creature] = 60;
      Fauna.quietS[creature] = 0;
      Fauna.interestS[creature] = 0;
      Fauna.interestedS[creature] = 0;
      Fauna.heard[creature] = 0;
      Fauna.coolingS[creature] = 30;
      last = match.update(STEP_MS);
    }
    return [0, 1].map((slot) => last.get(slot)!.contacts.find((c) => c.fauna === species));
  };
  return { on };
}

describe('the turn (docs/bestiary.md §3, #2235)', () => {
  it('is told to whoever has classified the creature, whoever it heard', () => {
    const { on } = besideACreature(FaunaSpecies.Draymaw);
    const told = (stage: FaunaStage, target?: number) =>
      on(stage, target).map((contact) => {
        assert.ok(contact !== undefined, 'fixture: both slots hold it classified');
        return contact.roused;
      });
    const silent = [undefined, undefined];
    assert.deepEqual(told(FaunaStage.Ambient), silent);
    assert.deepEqual(told(FaunaStage.Interested), [true, true]);
    assert.deepEqual(told(FaunaStage.Committed), [true, true]);
    assert.deepEqual(told(FaunaStage.Interested, 0), silent, 'it is after nothing');
    assert.deepEqual(told(FaunaStage.Cooling), silent, 'as loud, and going home');
  });

  it('is never told of a Hollow, nor of a Sounder', () => {
    for (const species of [FaunaSpecies.Hollow, FaunaSpecies.Sounder]) {
      const { on } = besideACreature(species);
      for (const stage of [FaunaStage.Interested, FaunaStage.Committed]) {
        const [own] = on(stage);
        assert.ok(own !== undefined, `fixture: ${FaunaSpecies[species]} is held classified`);
        assert.equal(own.roused, undefined, `${FaunaSpecies[species]} at ${FaunaStage[stage]}`);
      }
    }
  });

  it('comes well ahead of the bite', () => {
    // §8: the turn is the warning, so a harvester's worth of it has to be time to act.
    const match = emptyMatch(78);
    const creature = spawnFauna(match.world, { species: FaunaSpecies.Draymaw, x: 4000, y: 4000 });
    const prey = spawnUnit(match.world, {
      kind: UnitKind.Harvester,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 4500,
      y: 4000,
      depth: Position.depth[creature]!,
    });
    const full = Health.hp[prey]!;
    let turnedAt: number | null = null;
    let bittenAt: number | null = null;
    for (let t = 0; t < 60 * SIM.TICK_HZ && bittenAt === null; t++) {
      // Heard from the first tick, as a harvester cutting is. No mechanism is asserted
      // on the loudness itself.
      Fauna.senseS[creature] = 60;
      Fauna.targetEid[creature] = prey;
      Fauna.heard[creature] = faunaStatsFor(FaunaSpecies.Draymaw).commit;
      const snapshots = match.update(STEP_MS);
      const held = snapshots?.get(0)!.contacts.find((c) => c.fauna !== undefined);
      if (held?.roused === true) turnedAt ??= t;
      if (Health.hp[prey]! < full) bittenAt = t;
    }
    assert.ok(turnedAt !== null && bittenAt !== null, `turned ${turnedAt}, bit ${bittenAt}`);
    const lead = (bittenAt - turnedAt) / SIM.TICK_HZ;
    assert.ok(lead > 5, `it was told ${lead.toFixed(1)} s ahead`);
  });
});

describe('fauna are contacts', () => {
  it('resolve through the ordinary detection path', () => {
    const match = emptyMatch();
    spawnFauna(match.world, { species: FaunaSpecies.Draymaw, x: 4000, y: 4000 });
    spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 4600,
      y: 4000,
    });

    const contacts = advance(match, 2)!.get(0)!.contacts;
    assert.ok(contacts.length > 0, 'a creature 600 m away should resolve as a contact');
  });

  it('are indistinguishable from a hull below Tier 3', () => {
    // The property §3 exists for. A Tier-1 or Tier-2 contact must carry
    // nothing that separates a grazer from a cruiser — no species, no faction,
    // no kind.
    const match = emptyMatch(72);
    // Far enough that the scout only smells it.
    spawnFauna(match.world, { species: FaunaSpecies.Draymaw, x: 4000, y: 4000 });
    spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 6200,
      y: 4000,
    });

    const contacts = advance(match, 2)!.get(0)!.contacts;
    for (const contact of contacts) {
      if (contact.tier >= ResolutionTier.Classification) continue;
      assert.equal(contact.fauna, undefined, `tier ${contact.tier} leaked a species`);
      assert.equal(contact.kind, undefined);
      assert.equal(contact.faction, undefined);
    }
  });

  it('name their species at Tier 3, and never a faction', () => {
    const match = emptyMatch(73);
    spawnFauna(match.world, { species: FaunaSpecies.Draymaw, x: 4000, y: 4000 });
    spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 4200,
      y: 4000,
    });

    const classified = advance(match, 2)!
      .get(0)!
      .contacts.find((c) => c.tier >= ResolutionTier.Classification);
    assert.ok(classified !== undefined, 'a creature 200 m away should classify');
    assert.equal(classified.fauna, FaunaSpecies.Draymaw);
    // A creature belongs to nobody. Sending a slot's faction would be a lie
    // and would also let a client infer "this is fauna" a tier early.
    assert.equal(classified.faction, undefined);
  });
});

describe('fauna hear you', () => {
  it('answer the loudest thing, not the nearest', () => {
    // §2's last line, and the whole reason the Drift is strategic: "a
    // Consortium column can pull a swarm off a Commune harvester simply by
    // existing nearby, and both players know it."
    const match = emptyMatch(74);
    const creature = spawnFauna(match.world, {
      species: FaunaSpecies.Draymaw,
      x: 4000,
      y: 4000,
    });

    // Near and quiet: a scout running silent, 400 m away.
    const quiet = spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 4400,
      y: 4000,
    });
    match.setSilentRunning(0, quiet, true);

    // Far and loud: a Harvester at 900 m. Its SIG is whatever the acoustics
    // pass says it is — writing the component here would be overwritten on the
    // next tick, so the test uses the real number or it tests nothing.
    const loud = spawnUnit(match.world, {
      kind: UnitKind.Harvester,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 4000,
      y: 4900,
    });

    advance(match, 3);
    assert.equal(
      Fauna.targetEid[creature],
      loud,
      'the creature must answer the loud thing further away, not the quiet thing beside it'
    );
  });

  it('hear across the thermocline no better than a player does', () => {
    // Fauna hearing is the same propagation model players are detected by, so
    // the layer has to reach it too — otherwise the Drift is the one thing on
    // the map that a deep raid cannot hide from, and depth stops being cover.
    //
    // Symmetric by construction: two identical harvesters, one on each side of
    // the layer, equidistant from a creature that is put on one side and then
    // the other. Whichever side the creature is on is the one it answers.
    const targetFrom = (creatureDepthM: number) => {
      const match = emptyMatch(76);
      const creature = spawnFauna(match.world, {
        species: FaunaSpecies.Draymaw,
        x: 4000,
        y: 4000,
        depth: creatureDepthM,
      });
      const shallow = spawnUnit(match.world, {
        kind: UnitKind.Harvester,
        slot: 0,
        faction: Faction.Bathyarch,
        x: 4900,
        y: 4000,
        depth: THERMOCLINE_DUCT_TOP_M - 600,
      });
      const deep = spawnUnit(match.world, {
        kind: UnitKind.Harvester,
        slot: 0,
        faction: Faction.Bathyarch,
        x: 4000,
        y: 4900,
        depth: THERMOCLINE_DUCT_BOTTOM_M + 600,
      });
      advance(match, 3);
      return { picked: Fauna.targetEid[creature], shallow, deep };
    };

    const fromAbove = targetFrom(THERMOCLINE_DUCT_TOP_M - 600);
    assert.equal(
      fromAbove.picked,
      fromAbove.shallow,
      'a creature above the layer answers above it'
    );

    const fromBelow = targetFrom(THERMOCLINE_DUCT_BOTTOM_M + 600);
    assert.equal(fromBelow.picked, fromBelow.deep, 'and one below the layer answers below it');
  });

  it('climb the aggro ladder rather than snapping to it', () => {
    // §2's table: Interest must hold for 4 s before a creature even turns,
    // and Commit follows either from loudness or from 20 s of watching.
    //
    // Measured against the player's *Bastion*, whose SIG is real and sustained.
    // An earlier version of this test wrote `Acoustic.sig` directly, which the
    // acoustics pass rewrites from stats every tick — so it was asserting on a
    // value that existed for one frame.
    const match = emptyMatch(75);
    const spawn = bareMap().spawns[0]!;
    const creature = spawnFauna(match.world, {
      species: FaunaSpecies.Draymaw,
      x: spawn.x + 400,
      y: spawn.y,
    });

    advance(match, 1);
    assert.equal(Fauna.stage[creature], FaunaStage.Ambient, 'not instantly interested');

    // Observe the whole run rather than sampling: the ladder takes as long as
    // it takes, and the point is that it is a ladder.
    let reached = FaunaStage.Ambient;
    for (let i = 0; i < SIM.TICK_HZ * 40; i++) {
      match.update(STEP_MS);
      const stage = Fauna.stage[creature] as FaunaStage;
      if (stage > reached) reached = stage;
      if (reached === FaunaStage.Committed) break;
    }
    assert.equal(reached, FaunaStage.Committed, 'a loud neighbour eventually gets attacked');
  });

  it('are protected against by terrain, exactly as players are', () => {
    // §2: thresholds are perceived loudness at the creature's position, so a
    // herd behind a kelp bed does not hear your harvester.
    const heardThrough = (biome: Biome) => {
      const terrain = new Terrain(8000, 8000, 250);
      terrain.fillRect(0, 0, 8000, 8000, biome);
      const match = new Match(bareMap(), { fauna: false, seed: 76, terrain });
      match.addPlayer(0, Faction.Bathyarch);
      const creature = spawnFauna(match.world, {
        species: FaunaSpecies.Draymaw,
        x: 4000,
        y: 4000,
      });
      spawnUnit(match.world, {
        kind: UnitKind.Harvester,
        slot: 0,
        faction: Faction.Bathyarch,
        x: 4700,
        y: 4000,
      });
      advance(match, 2);
      return Fauna.heard[creature]!;
    };

    assert.ok(
      heardThrough(Biome.ThermalVein) < heardThrough(Biome.OpenWater),
      'a masking biome must quiet you to animals as well as to players'
    );
  });

  it('react far more to a ping than to the same SIG emitted passively', () => {
    // ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER has sat unread since it was written.
    // Active sonar's third consequence, after "reveal them" and "reveal
    // yourself", is that it wakes the map up.
    //
    // Compared against the *analytic* value for the same SIG at the same
    // range, because there is no way to make a unit emit 95 passively — SIG is
    // derived every tick, so "the same SIG emitted passively" has to be
    // computed rather than staged.
    const match = emptyMatch(77);
    const creature = spawnFauna(match.world, {
      species: FaunaSpecies.Draymaw,
      x: 4000,
      y: 4000,
    });
    const source = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 4700,
      y: 4000,
    });
    match.activeSonar(0, source);
    advance(match, 1);

    const passive = detectionRatio(
      ACTIVE_SONAR.EMITTER_SIG,
      1,
      700,
      faunaStatsFor(FaunaSpecies.Draymaw).hyd
    );
    const heard = Fauna.heard[creature]!;
    assert.ok(
      heard > passive * 2,
      `a ping should dwarf the same SIG passively: heard ${heard} vs passive ${passive}`
    );
    assert.ok(
      heard < passive * ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER * 1.5,
      'and it should be the documented multiple, not an unbounded one'
    );
  });

  it('find the Directorate less appetising, per §2', () => {
    const heardFrom = (faction: Faction) => {
      const match = emptyMatch(78);
      match.addPlayer(1, faction);
      const creature = spawnFauna(match.world, {
        species: FaunaSpecies.Draymaw,
        x: 4000,
        y: 4000,
      });
      spawnUnit(match.world, {
        kind: UnitKind.Harvester,
        slot: 1,
        faction,
        x: 4400,
        y: 4000,
      });
      advance(match, 2);
      return Fauna.heard[creature]!;
    };

    assert.ok(
      heardFrom(Faction.Directorate) < heardFrom(Faction.Pelagia),
      'the Directorate smell wrong and taste worse'
    );
  });
});

// The Drift Health cases that used to sit in this block moved to
// `drift.test.ts` in #304 — a file named after the system, so somebody
// editing `drift.ts` can find its tests by grepping for them.
describe('biomass', () => {
  it('pays the Directorate more than anyone else for the same kill', () => {
    // §5: only the Directorate processes Biomass at scale; everyone else sells
    // remains through Consortium rendering contracts at a fraction.
    const paidTo = (faction: Faction) => {
      const match = emptyMatch(79);
      match.addPlayer(1, faction);
      const prey = spawnFauna(match.world, {
        species: FaunaSpecies.Draymaw,
        x: 4000,
        y: 4000,
      });
      spawnUnit(match.world, {
        kind: UnitKind.Corvette,
        slot: 1,
        faction,
        x: 4100,
        y: 4000,
      });
      let paid = 0;
      for (let i = 0; i < SIM.TICK_HZ * 30; i++) {
        const snapshots = match.update(STEP_MS);
        if (snapshots === null) continue;
        paid = Math.max(paid, snapshots.get(1)!.biomass);
        if (Health.hp[prey]! <= 0 && paid > 0) break;
      }
      return paid;
    };

    const directorate = paidTo(Faction.Directorate);
    const other = paidTo(Faction.Pelagia);
    assert.ok(directorate > 0, 'a kill should pay Biomass');
    assert.ok(other > 0, 'rendering contracts pay something');
    assert.ok(directorate > other * 2, `${directorate} vs ${other} — the gap is the faction`);
  });
});

describe('the Drift in a normal match', () => {
  it('populates within its cap and stays there', () => {
    // The real Ventfront Divide, vein regions and all: Ashgrazers need vent
    // fields to feed in, and a map without them simply has no herds.
    const match = new Match(VENTFRONT_DIVIDE, { seed: 84 });
    match.addPlayer(0, Faction.Bathyarch);
    match.addPlayer(1, Faction.Pelagia);
    assert.ok(countFauna(match.world) > 0, 'a normal match has animals in it');
    assert.ok(
      countFauna(match.world) <= DRIFT.MAX_POPULATION,
      `population ${countFauna(match.world)} exceeds the cap`
    );

    advance(match, 10);
    assert.ok(countFauna(match.world) <= DRIFT.MAX_POPULATION, 'and stays inside it');
  });

  it('keeps the Echo pass inside its budget with a full population', () => {
    // The gate the issue set: "Do not merge a fauna population that pushes a
    // normal match over budget."
    //
    // Counted work, not the clock, for the reason #211 records at length: this
    // scenario measured 2.946, 1.909 and 2.103 ms across three runs of
    // identical work, straddling the 2 ms budget, while the walk count read
    // 126 on every one of them.
    //
    // 126 is also what makes this test worth keeping. It was 597 before #215
    // — the extra 471 being path integrals spent resolving contacts *for* the
    // Drift, none of which could be pruned or aborted, none of which anyone
    // was ever sent.
    const match = new Match(VENTFRONT_DIVIDE, { seed: 85 });
    for (let slot = 0; slot < 4; slot++) match.addPlayer(slot, slot as Faction);

    let worstWalks = 0;
    for (let i = 0; i < 12 * SIM.TICK_HZ; i++) {
      if (match.update(STEP_MS) === null) continue;
      worstWalks = Math.max(worstWalks, match.contactPathWalksLastPass);
    }

    console.log(
      `echo pass with ${countFauna(match.world)} fauna and 4 players: ` +
        `${worstWalks} path integrals, ${match.worstEchoPassMs.toFixed(3)} ms worst case`
    );
    assert.ok(countFauna(match.world) > 0, 'a normal match has animals in it');
    // Headroom over the observed count for ordinary tuning and for the herds
    // moving, and far below the 597 a Drift that listens costs.
    //
    // 174 since #509, against 126 when this was written and 129 measured on the
    // commit before the wave. The opening kit is the whole of the difference,
    // and it is a design consequence rather than a regression: every navy now
    // opens in its own line hull, so the Consortium's two Caissons idle at 64
    // and the Order's two Clarions at 62 where both used to idle at a
    // Corvette's 28 — and this pass is paid per observer-emitter pair, so a
    // hull built to be heard is heard by more listeners.
    //
    // It was 206 with the equal-tonnage kit the wave first tried, whose four
    // one-berth Choristers put two extra listeners in the Directorate's opening
    // for 32 of those walks. That kit was rejected on the win rates rather than
    // on this number, but the two findings are the same finding: in this game
    // an extra pair of ears at tick zero is not a small change.
    //
    // The wall clock stayed where it was, and the spread is why this test has
    // never asserted on it: two runs of this identical 174-walk work measured
    // 2.405 and 0.749 ms.
    //
    // 223 since #591, against 174 above — and this one is the population
    // itself rather than what the population emits. The Drift now seats all 48
    // creatures the cap allows on every seed, where twelve rejection draws
    // used to leave this map holding 34; the pass is paid per observer-emitter
    // pair, so 14 more emitters is 64 more path integrals. It is the cost the
    // cap was always meant to cover, and the first time the pass has actually
    // been measured against a full one: the 159 walks at 34 fauna this replaced
    // were a Drift two thirds assembled.
    //
    // Measured over thirty match-seconds rather than the twelve below, because
    // the herds move and the twelve-second figure (218) is not the worst this
    // scenario reaches. The budget keeps the same ~25% headroom over the
    // observed count that 220 held over 174.
    const WALK_BUDGET = 280;
    assert.ok(
      worstWalks <= WALK_BUDGET,
      `Echo pass did ${worstWalks} path integrals, budget ${WALK_BUDGET}`
    );
  });

  it('do not listen on the contact pass', () => {
    // The other half of "owned by a non-player slot": the Echo pass resolves
    // fauna *as emitters* for everybody, and resolves nothing *for* them.
    //
    // It used to. Fauna carry real HYD, so they entered the pair loop as
    // listeners — and the per-slot tier prune is a flat array sized for player
    // slots, so reading it at DRIFT_SLOT gave `undefined` and every guard it
    // fed became a NaN comparison. Nothing was pruned and no path integral
    // could abort, which is the expensive way to compute a contact list nobody
    // is ever sent (#215).
    //
    // Counted work, not the clock, for the reason #211 records.
    const match = emptyMatch(87);
    spawnFauna(match.world, { species: FaunaSpecies.Draymaw, x: 6500, y: 6500 });
    spawnFauna(match.world, { species: FaunaSpecies.Draymaw, x: 6700, y: 6500 });
    advance(match, 2);

    assert.equal(
      match.contactPathWalksLastPass,
      0,
      'two creatures alone in the water cost the contact pass a path integral'
    );
  });

  it('owns its creatures under a slot no player can be', () => {
    // The trick behind §3: fauna are owned by a non-player slot, so the Echo
    // Layer's "different slot" test admits them for everybody and nothing in
    // the pair loop knows they are special.
    const match = new Match(bareMap(), { seed: 86 });
    match.addPlayer(0, Faction.Bathyarch);
    assert.ok(DRIFT_SLOT > 3, 'the Drift slot must be outside the player range');
    assert.ok(faunaStatsFor(FaunaSpecies.Sounder).biomass > 0);
    assert.ok(Position.x.length > 0);
  });
});

describe('the colossus is placed, not drawn for', () => {
  /**
   * How many live creatures of a species a match holds.
   *
   * Via `hasComponent` rather than a raw read of the component array, because
   * bitecs arrays are process-global: a bare `Fauna.species[eid]` sees every
   * entity every other test in this process ever spawned.
   */
  function countSpecies(match: Match, species: FaunaSpecies): number {
    let n = 0;
    for (let eid = 0; eid <= match.world.maxEid; eid++) {
      if (!hasComponent(match.world, Fauna, eid)) continue;
      if (Fauna.species[eid] === species) n++;
    }
    return n;
  }

  it('seeds exactly one Sounder on every Ventfront Divide seed', () => {
    // #578: twelve rejection draws against the 7.4% of this map a Sounder may
    // stand on left eleven of these thirty seeds with no colossus at all, and
    // nothing failed — `floraRegrowth.test.ts` and `drift.test.ts` each happen
    // to use a seed that lands. A herd short one Ashgrazer is a herd; a roster
    // short its one colossus is a match played without the map's largest
    // single acoustic and physical event.
    //
    // The seeds are the issue's own reproduction, so a regression reads
    // against the same numbers the bug was measured with.
    const missing: number[] = [];
    for (let seed = 4000; seed < 4030; seed++) {
      const match = new Match(VENTFRONT_DIVIDE, {
        fauna: true,
        seed,
        terrain: terrainFor(VENTFRONT_DIVIDE),
      });
      const sounders = countSpecies(match, FaunaSpecies.Sounder);
      if (sounders === 0) missing.push(seed);
      // docs/bestiary.md §4 holds exactly one Megafauna row, and the search
      // must not become a second way to seed two.
      assert.ok(sounders <= 1, `seed ${seed} seeded ${sounders} colossi`);
    }
    assert.deepEqual(missing, [], 'every seed of a map with deep water holds its colossus');
  });

  it('seeds none where the map genuinely has nowhere to put one', () => {
    // The other half of the guarantee, and what stops the fallback becoming a
    // rule that a colossus appears regardless of the water. Absence has to
    // stay possible, and stay a statement about the map: flat 400 m ground is
    // shallower than the Sounder's working depth everywhere, so there is no
    // admissible cell for the walk to find.
    const shallow = new Terrain(8000, 8000, 250, { floorM: 400 });
    const match = new Match(bareMap(), { fauna: true, seed: 4002, terrain: shallow });
    assert.equal(countSpecies(match, FaunaSpecies.Sounder), 0);
  });

  it('seats every roster line in full, on every skirmish map', () => {
    // #591, and the reason docs/bestiary.md §4 now says a roster line is a
    // target rather than a ceiling. Twelve rejection draws seat one animal
    // with probability 1 - (1 - p)^12, so the Ashgrazer's 11.4% of the
    // Ventfront Divide seated twelve of sixteen and the three maps between
    // them seated 68%, 88% and 77% of the same roster — an asymmetry nobody
    // authored, on maps whose tightest species still has hundreds of
    // admissible cells for one animal.
    //
    // Asserted over all three maps rather than the reproduction's one, because
    // the defect was invisible for as long as it was precisely by being read
    // as a fact about the map. A per-map result cannot say that.
    for (const map of [VENTFRONT_DIVIDE, ABYSSAL_RIFT_CORRIDOR, KELP_LABYRINTH]) {
      for (let seed = 4000; seed < 4030; seed++) {
        const match = new Match(map, { fauna: true, seed, terrain: terrainFor(map) });
        const short = match.faunaComplement.filter((line) => line.seeded !== line.asked);
        assert.deepEqual(
          short,
          [],
          `${map.id} seed ${seed} seeded ${short.map((l) => `${l.seeded}/${l.asked}`).join(', ')}`
        );
      }
    }
  });

  it('refills toward the roster, because the complement is now the roster', () => {
    // The shortfall's permanence was the expensive half of #591: `repopulate`
    // refills toward the complement and never past it, so a pack that seeded
    // ten of fifteen stayed a pack of ten for the whole match and §6's bands
    // were rated against a herd no map ever assembled. Seating the roster at
    // t=0 is only half a fix if the complement still records the draws.
    const match = new Match(VENTFRONT_DIVIDE, {
      fauna: true,
      seed: 4000,
      terrain: terrainFor(VENTFRONT_DIVIDE),
    });
    assert.deepEqual(
      match.faunaComplement.map((line) => line.seeded),
      DRIFT_ROSTER.map((line) => line.count)
    );
  });

  it('never stacks a herd two-deep on one cell', () => {
    // The walk draws without replacement, which the colossus never needed and
    // a herd does: it snaps to a 50 m grid, so two draws of one cell put two
    // animals on one point exactly rather than near each other, and a stacked
    // pair is two contacts no player can tell apart at any tier.
    //
    // The Kelp Labyrinth and this seed range because that is where the
    // arithmetic bites — sixteen Ashgrazers over 636 admissible cells. Drawing
    // with replacement stacks a pair on four of these thirty seeds and on
    // neither of the other two maps, so a one-seed fixture, or either other
    // map, would assert nothing.
    //
    // Same species as well as same point: a grazer and a shoal may share an
    // (x, y) and routinely do, because they live at different depths and the
    // roster's habitats are what keep them apart.
    for (let seed = 4000; seed < 4030; seed++) {
      const match = new Match(KELP_LABYRINTH, {
        fauna: true,
        seed,
        terrain: terrainFor(KELP_LABYRINTH),
      });
      const seen = new Set<string>();
      for (let eid = 0; eid <= match.world.maxEid; eid++) {
        if (!hasComponent(match.world, Fauna, eid)) continue;
        const at =
          `${Fauna.species[eid]}@${Position.x[eid]},` + `${Position.y[eid]},${Position.depth[eid]}`;
        assert.ok(!seen.has(at), `seed ${seed}: two of one species share ${at}`);
        seen.add(at);
      }
    }
  });

  it('still lets a map refuse a species outright', () => {
    // The other half of the guarantee, generalised past the colossus: the walk
    // must not become a rule that a roster line appears regardless of the
    // water, or `faunaComplement`'s shortfall stops meaning anything at all.
    // Flat 400 m ground carries no Thermal Vein, so no Ashgrazer can stand
    // anywhere on it however finely the map is walked.
    const shallow = new Terrain(8000, 8000, 250, { floorM: 400 });
    const match = new Match(bareMap(), { fauna: true, seed: 4002, terrain: shallow });
    assert.equal(countSpecies(match, FaunaSpecies.Ashgrazer), 0);
  });
});

describe('a creature kill is a real death', () => {
  it('removes the hull a creature chews through', () => {
    // `faunaSystem` damages hulls and structures and, until recently, told
    // `reap()` nothing — so a hull chewed to death by a Draymaw stayed on the
    // board at zero HP, still drawn, still emitting, still a contact, and
    // unkillable. This is the test that could not have been written against
    // `hazards.test.ts`'s fixture, which runs with `fauna: false` and so never
    // reaches `faunaSystem` at all.
    //
    // The creature is put into Committed with its target set directly rather
    // than being coaxed up the interest ladder. The ladder has its own test
    // above; what is under test here is the single line that reports the kill,
    // and routing to it through forty seconds of stage transitions would make
    // this test about the ladder instead.
    const match = emptyMatch(91);
    const creature = spawnFauna(match.world, {
      species: FaunaSpecies.Draymaw,
      x: 4000,
      y: 4000,
    });
    const prey = spawnUnit(match.world, {
      kind: UnitKind.Harvester,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 4030,
      y: 4000,
    });
    // Nearly dead already, so a single bite finishes it and the test does not
    // depend on how hard a Draymaw hits.
    Health.hp[prey] = 1;

    // Long enough for the creature to *get* there. A Draymaw works at 900 m
    // and the Harvester sits at 600 m, so the pack now has 300 m to close
    // vertically at 12 m/s before it is in reach at all — the bite is measured
    // in three dimensions since #178, and it used to be able to eat this hull
    // from any depth at all.
    let killed = false;
    for (let i = 0; i < SIM.TICK_HZ * 40 && !killed; i++) {
      Fauna.stage[creature] = FaunaStage.Committed;
      Fauna.targetEid[creature] = prey;
      match.update(STEP_MS);
      if (!hasComponent(match.world, Unit, prey)) killed = true;
    }

    assert.ok(killed, 'a committed creature should finish a 1 HP hull');
    assert.equal(
      hasComponent(match.world, Unit, prey),
      false,
      'and the hull must leave the world rather than linger at zero HP'
    );
  });

  it('pays no Biomass for a creature the map killed', () => {
    // Biomass is *rendered* fauna: you killed it, you are paid for it
    // (docs/bestiary.md §5). `payBiomass` approximates "you" as the nearest
    // entity with an owner, which was sound while every fauna death was a
    // weapon kill.
    //
    // Making hazard kills real broke that precondition. An eruption kills a
    // creature with nobody involved, and the payout went to whichever hull
    // happened to be closest — potentially kilometres away, asleep, and never
    // in the plume. That is free income from a kill nobody made, every eruption
    // cycle, for the player who parked one scout nearest the vents.
    const terrain = new Terrain(8000, 8000, 250);
    const map = {
      ...bareMap(),
      hazards: [{ x: 4000, y: 4000, radiusM: 700, kind: 'geothermal-eruption' as const }],
    };
    const match = new Match(map, { fauna: false, seed: 93, terrain });
    match.addPlayer(0, Faction.Bathyarch);

    spawnFauna(match.world, { species: FaunaSpecies.Draymaw, x: 4000, y: 4000 });
    // The only player entity, and far from the plume: under the old rule this
    // is exactly the bystander that got paid.
    spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 200,
      y: 200,
    });

    const before = economyFor(match.world, 0).biomass;
    for (let i = 0; i < SIM.TICK_HZ * 130; i++) match.update(STEP_MS);

    assert.equal(
      economyFor(match.world, 0).biomass,
      before,
      'an eruption renders nothing, so it pays nobody'
    );
  });
});
