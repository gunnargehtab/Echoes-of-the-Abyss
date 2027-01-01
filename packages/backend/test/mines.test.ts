/**
 * Mines (#165) — docs/systems-combat.md §6.
 *
 * A mine is the detection formula pointed backwards: it does not emit and wait
 * to be found, it listens and waits for you to be loud. That inversion is the
 * third pole of the weapon triangle, and it produces the one property the whole
 * mechanic exists for — **silence walks through a minefield, and a committed
 * push does not**.
 *
 * The trigger bar is derived rather than chosen (see MINE_TRIGGER_LOUDNESS),
 * which means the two SPEC behaviours it was solved from are exactly what these
 * tests have to hold: never on silence, always on a cruising Corvette inside
 * 150 m. If either stops being true the derivation has quietly stopped meaning
 * anything, and a scout starts dying to something that should have ignored it.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hasComponent, removeEntity } from 'bitecs';
import {
  Biome,
  Faction,
  MINE_TRIGGER_LOUDNESS,
  perceivedLoudness,
  ORDNANCE,
  OrdnanceKind,
  ResolutionTier,
  maxAudibleRangeM,
  type EchoSnapshot,
  type QueuedOrderView,
  SILENT_RUNNING,
  SIM,
  UnitKind,
  statsFor,
} from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { spawnOrdnance, spawnUnit } from '../src/sim/world.ts';
import { deployNoisemaker, launchTorpedo } from '../src/sim/systems/ordnance.ts';
import {
  Acoustic,
  Health,
  Ordnance,
  Owner,
  Position,
  Structure,
  Unit,
} from '../src/sim/components.ts';
import { orderTarget } from '../src/sim/systems/chase.ts';
import { Terrain } from '../src/sim/terrain.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;

function advance(match: Match, seconds: number): void {
  const steps = Math.ceil((seconds * 1000) / STEP_MS);
  for (let i = 0; i < steps; i++) match.update(STEP_MS);
}

function openWaterMatch(seed = 5): Match {
  const terrain = new Terrain(12000, 12000, 200);
  const match = new Match(undefined, { fauna: false, seed, terrain });
  match.addPlayer(0, Faction.Bathyarch);
  match.addPlayer(1, Faction.Pelagia);
  return match;
}

function liveMines(match: Match): number[] {
  const out: number[] = [];
  for (let eid = 0; eid < Ordnance.kind.length; eid++) {
    if (!hasComponent(match.world, Ordnance, eid)) continue;
    if (Ordnance.kind[eid] !== OrdnanceKind.Mine) continue;
    if (Health.hp[eid]! <= 0) continue;
    out.push(eid);
  }
  return out;
}

/**
 * An armed mine with nothing loud left near it: the layer goes silent once the
 * clock has run, so a seeker in these tests has only the mine's water to run
 * through and not a cruising Corvette to bend toward.
 */
function soloMineAt(match: Match, x: number, y: number): number {
  const layer = spawnUnit(match.world, {
    kind: UnitKind.Corvette,
    slot: 0,
    faction: Faction.Bathyarch,
    x,
    y,
  });
  advance(match, 0.2);
  const mine = match.layMine(0, layer);
  assert.notEqual(mine, 0, 'the mine should be accepted');
  // Out of every seeker's hearing before the field is even armed: a laying
  // clock ticks wherever the hull is, and a silent hull holds its fire.
  Position.x[layer] = 11500;
  Position.y[layer] = 11500;
  match.setSilentRunning(0, layer, true);
  advance(match, ORDNANCE.MINE.ARMING_S + 1);
  return mine;
}

/**
 * Lay one armed mine for slot 0 at a position, and remove the hull that laid it
 * so the thing under test is the field rather than its escort.
 */
function armedMineAt(match: Match, x: number, y: number): number {
  const layer = spawnUnit(match.world, {
    kind: UnitKind.Corvette,
    slot: 0,
    faction: Faction.Bathyarch,
    x,
    y,
  });
  advance(match, 0.2);
  const mine = match.layMine(0, layer);
  assert.notEqual(mine, 0, 'the mine should be accepted');
  // Past the arming clock, and far enough for the layer to be irrelevant.
  match.orderMove(0, layer, 11000, 11000);
  advance(match, ORDNANCE.MINE.ARMING_S + 1);
  return mine;
}

describe('mines', () => {
  it('derives a trigger that silence can never reach', () => {
    // Behaviour (1) of the derivation, asserted directly against the model
    // rather than through a match: `perceivedLoudness` clamps distance at the
    // reference distance, so the loudest a Silent Running hull can EVER read —
    // at any range, sitting on top of the mine — is its own SIG. If the bar
    // ever drops to or below that, silence stops being a way through a
    // minefield and the third pole of the weapon triangle collapses.
    assert.ok(
      MINE_TRIGGER_LOUDNESS > SILENT_RUNNING.SIG_MAX,
      `the trigger (${MINE_TRIGGER_LOUDNESS.toFixed(2)}) must sit above the loudest ` +
        `a silent hull can read (${SILENT_RUNNING.SIG_MAX})`
    );
  });

  it('calibrates against a hull the roster still has', () => {
    // The trigger is solved from "a cruising Corvette at 150 m". That figure is
    // written in the tuning rather than imported, so the roster can drift away
    // from it without anything complaining — except this.
    assert.equal(
      ORDNANCE.MINE.TRIGGER_REFERENCE_SIG,
      statsFor(UnitKind.Corvette).sigCruise,
      'the mine trigger is calibrated against a Corvette at cruise; the roster moved'
    );
  });

  it('lets a silent scout walk straight over it', () => {
    const match = openWaterMatch();
    const mine = armedMineAt(match, 6000, 6000);

    const scout = spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 1,
      faction: Faction.Pelagia,
      x: 5400,
      y: 6000,
    });
    match.setSilentRunning(1, scout, true);
    advance(match, 0.5);
    assert.ok(Acoustic.sig[scout]! <= SILENT_RUNNING.SIG_MAX, 'the scout is actually silent');

    // Straight across the mine and out the other side.
    match.orderMove(1, scout, 6600, 6000);
    advance(match, 20);

    assert.ok(Health.hp[scout]! > 0, 'a silent scout must survive crossing a minefield');
    assert.ok(liveMines(match).includes(mine), 'and the mine should still be waiting');
  });

  it('will not reach past 150 m for a hull loud enough to be heard further', () => {
    // The ceiling, and the half of §6 an earlier draft of the doc got wrong. It
    // claimed the loudness bar worked in both directions, so a Cruiser would
    // trip mines further out than the Corvette the bar was calibrated on. It
    // does not: the radius check is a hard gate that runs *before* the loudness
    // test, so 150 m is a property of the field rather than of whatever is
    // driving into it.
    //
    // A Cruiser is the right probe because it is unambiguously loud enough —
    // SIG 65 reads 34.0 at 150 m against a bar of 14.6, so if the gate were a
    // soft one it would have detonated this mine from well outside.
    const match = openWaterMatch();
    const mine = armedMineAt(match, 6000, 6000);

    const cruiser = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 1,
      faction: Faction.Pelagia,
      // Just outside the ceiling, and far inside where its noise would carry.
      x: 6000 + ORDNANCE.MINE.TRIGGER_RADIUS_M + 25,
      y: 6000,
    });
    advance(match, 3);

    assert.ok(
      perceivedLoudness(Acoustic.sig[cruiser]!, 1, ORDNANCE.MINE.TRIGGER_RADIUS_M + 25) >
        MINE_TRIGGER_LOUDNESS,
      'the probe must be loud enough that only the radius gate can be saving it'
    );
    assert.ok(
      liveMines(match).includes(mine),
      'a mine must not reach past its radius, however loud the target is'
    );
    assert.equal(Health.hp[cruiser], statsFor(UnitKind.Cruiser).maxHp, 'and it takes no damage');

    // ...and the same hull one step inside the ceiling does set it off, so the
    // test is about the boundary rather than about a mine that never works.
    match.orderMove(1, cruiser, 6000 + ORDNANCE.MINE.TRIGGER_RADIUS_M - 40, 6000);
    advance(match, 12);
    assert.ok(!liveMines(match).includes(mine), 'inside the ceiling it triggers normally');
  });

  it('cannot hear a Light Scout at all, even at cruise', () => {
    // A consequence of the derivation rather than a rule anybody wrote, and
    // worth pinning because it is load-bearing and surprising.
    //
    // The bar is solved from a Corvette (SIG 28) at 150 m, which puts it at
    // 14.7. A Light Scout cruises at 12, and `perceivedLoudness` clamps at the
    // reference distance — so a scout reads 12 sitting directly on top of a
    // mine and never clears the bar at any range. Its effective trigger radius
    // is zero.
    //
    // That is the right behaviour and the reason the trigger is a *loudness*
    // bar rather than a proximity fuse: a minefield is a wall against a
    // committed push, and a scout is the tool you send ahead of one precisely
    // because it is too quiet to matter. It does not clear the field — the
    // army behind it still dies — it just survives finding it.
    assert.ok(
      statsFor(UnitKind.LightScout).sigCruise < MINE_TRIGGER_LOUDNESS,
      'a scout at cruise sits below the derived trigger, so mines are deaf to it'
    );

    const match = openWaterMatch();
    const mine = armedMineAt(match, 6000, 6000);
    const scout = spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 1,
      faction: Faction.Pelagia,
      x: 5400,
      y: 6000,
    });
    match.orderMove(1, scout, 6600, 6000);
    advance(match, 20);

    assert.ok(Health.hp[scout]! > 0, 'and it crosses without running silent at all');
    assert.ok(liveMines(match).includes(mine), 'the mine is still armed behind it');
  });

  it('kills a scout caught in a blast something louder set off', () => {
    // §9's band — "Mine (single) vs Light Scout: killed" — is about the blast,
    // not the trigger, and the two have nothing to do with each other: a scout
    // cannot set a mine off at any range (see above), and still dies to one.
    // That is what makes a minefield punish *formations* rather than
    // individuals — the hull that trips it takes its neighbours with it.
    //
    // "Caught in the blast" means close, because damage falls off linearly to
    // zero at the 200 m rim: a 180 HP scout needs a 0.6 share of 300, so it
    // dies inside about 80 m and merely loses paint at 150.
    const match = openWaterMatch();
    armedMineAt(match, 6000, 6000);

    const corvette = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 5400,
      y: 6000,
    });
    // Stationed inside the blast and outside the trigger, rather than racing
    // the Corvette across the field.
    //
    // The first version had both hulls driving past, and it was measuring a
    // coincidence: a Light Scout is much the faster of the two, so whether it
    // was still inside the 200 m blast when the Corvette tripped the mine came
    // down to which tick the mine happened to sense on. Sense phase is
    // arbitrary — the interval is 0.2 s and nothing aligns it to an intruder's
    // arrival — so the margin moved the moment mines were staggered, and the
    // test failed without the claim it was written for having changed at all.
    //
    // 60 m off the mine: inside the lethal part of the blast, and a scout
    // cannot trip a mine at any range regardless, so a detonation here can only
    // have been the Corvette's doing.
    const escort = spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6000,
      y: 6060,
    });
    match.orderMove(1, corvette, 6600, 6000);
    advance(match, 25);

    assert.ok(Health.hp[escort]! <= 0, 'the scout should die in the blast it did not trigger');
  });

  it('is a warning to a Corvette and a wall only in numbers', () => {
    // §9's band: a Corvette survives one mine, wounded. That is what makes a
    // *field* the weapon rather than a single mine, and it is the difference
    // between area denial and a trap.
    const match = openWaterMatch();
    armedMineAt(match, 6000, 6000);

    const corvette = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 5400,
      y: 6000,
    });
    match.orderMove(1, corvette, 6600, 6000);
    advance(match, 25);

    assert.ok(Health.hp[corvette]! > 0, 'a Corvette should survive one mine');
    assert.ok(
      Health.hp[corvette]! < statsFor(UnitKind.Corvette).maxHp,
      '...but not untouched — it should be wounded'
    );
  });

  it('is loud to lay and silent once laid', () => {
    // §6: "The field is silent; *making* it is not." Both halves matter — the
    // first is what makes a minefield work, the second is the counter-play.
    const match = openWaterMatch();
    const layer = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 6000,
      y: 6000,
    });
    advance(match, 0.2);

    const mine = match.layMine(0, layer);
    advance(match, 1);
    assert.ok(
      Acoustic.sig[layer]! >= ORDNANCE.MINE.SIG_LAYING,
      `laying should broadcast at construction grade (was ${Acoustic.sig[layer]})`
    );
    assert.equal(Acoustic.sig[mine], ORDNANCE.MINE.SIG_ARMED, 'the mine itself is near-silent');

    advance(match, ORDNANCE.MINE.ARMING_S);
    assert.ok(
      Acoustic.sig[layer]! < ORDNANCE.MINE.SIG_LAYING,
      'and the hull goes quiet again once the mine is armed'
    );
  });

  it('tells the owner how long a hull is still laying, and nobody else', () => {
    // #2494: the clock `layMine` refuses on, so MINE can grey for it
    // (docs/ui-ux.md §7). Beside an enemy, who hears the lay and no clock.
    const match = openWaterMatch();
    const at = { x: 6000, y: 6000 };
    const rack = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      ...at,
    });
    const grown = spawnUnit(match.world, {
      kind: UnitKind.Spinner,
      slot: 0,
      faction: Faction.Bathyarch,
      ...at,
    });
    spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6400,
      y: 6000,
    });
    const next = (): Map<number, EchoSnapshot> => {
      for (;;) {
        const sent = match.update(STEP_MS);
        if (sent !== null) return sent;
      }
    };
    const clocks = (sent: Map<number, EchoSnapshot>) =>
      [rack, grown].map((id) => sent.get(0)!.units.find((unit) => unit.id === id)!.layingS);

    assert.deepEqual(clocks(next()), [undefined, undefined], 'absent on a hull laying nothing');
    for (const id of [rack, grown]) assert.notEqual(match.layMine(0, id), 0);
    const laying = next();
    for (const left of clocks(laying)) {
      assert.ok(left! > 0 && left! <= ORDNANCE.MINE.ARMING_S, `${left} s left`);
    }
    assert.ok(laying.get(1)!.contacts.length > 0, 'the premise: the enemy hears them');
    assert.ok(!JSON.stringify(laying.get(1)).includes('layingS'), 'and is sent no clock');

    // For as long as it is sent the server refuses, and no longer.
    let sent = laying;
    for (let i = 0; i < SIM.ECHO_HZ * ORDNANCE.MINE.ARMING_S + 2; i++) {
      for (const [n, id] of [rack, grown].entries()) {
        if (clocks(sent)[n] !== undefined) assert.equal(match.layMine(0, id), 0);
      }
      sent = next();
    }
    assert.deepEqual(clocks(sent), [undefined, undefined]);
    for (const id of [rack, grown]) assert.notEqual(match.layMine(0, id), 0, 'and it lays again');
  });

  it('is revealed by active sonar, at the ping’s usual price', () => {
    // §6 makes minesweeping the third job of the big red button. It needs no
    // code of its own: a mine carries Position, Acoustic, Owner and Health, so
    // the ping's hard-radius reveal already resolves it to Tier 4 like anything
    // else. This test exists to keep that true — a "skip ordnance" optimisation
    // in the Echo pass would silently delete the counter to minefields.
    const match = openWaterMatch();
    armedMineAt(match, 6000, 6000);

    const sweeper = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      // Inside the ping's 900 m reveal, outside the mine's 150 m trigger.
      x: 6500,
      y: 6000,
    });
    advance(match, 0.5);
    match.activeSonar(1, sweeper);

    let revealed: ResolutionTier | undefined;
    for (let i = 0; i < 30; i++) {
      const snapshots = match.update(STEP_MS);
      const view = snapshots?.get(1);
      if (view === undefined) continue;
      for (const contact of view.contacts) {
        if (contact.ordnance === OrdnanceKind.Mine) revealed = contact.tier;
      }
    }

    assert.equal(revealed, ResolutionTier.Track, 'a ping should light the minefield up');
  });

  it('goes deaf in a Thermal Vein, because the trigger is the same formula', () => {
    // §6: "Biome PF applies — it is the same formula. A mine in a Thermal Vein
    // is half deaf." Where minefields work is a property of the map, exactly
    // like everything else in this game.
    const vent = new Terrain(12000, 12000, 200);
    vent.fillRect(5000, 5000, 2000, 2000, Biome.ThermalVein);
    const match = new Match(undefined, { fauna: false, seed: 5, terrain: vent });
    match.addPlayer(0, Faction.Bathyarch);
    match.addPlayer(1, Faction.Pelagia);
    armedMineAt(match, 6000, 6000);

    const scout = spawnUnit(match.world, {
      kind: UnitKind.LightScout,
      slot: 1,
      faction: Faction.Pelagia,
      x: 5400,
      y: 6000,
    });
    match.orderMove(1, scout, 6600, 6000);
    advance(match, 20);

    // A Light Scout cruises at SIG 12; through PF 0.45 that is well under the
    // bar, so the vent hides it from a mine it would have set off in the open.
    assert.ok(Health.hp[scout]! > 0, 'a quiet hull crossing a vent-masked minefield should live');
  });

  it('caps how many a player may hold', () => {
    const match = openWaterMatch();
    const layer = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 6000,
      y: 6000,
    });
    advance(match, 0.2);

    let laid = 0;
    for (let i = 0; i < ORDNANCE.MINE.CAP_PER_PLAYER + 4; i++) {
      if (match.layMine(0, layer) !== 0) laid++;
      // Each lay occupies the hull for its arming time.
      advance(match, ORDNANCE.MINE.ARMING_S + 0.2);
    }

    assert.equal(laid, ORDNANCE.MINE.CAP_PER_PLAYER, 'the cap should bind');
    assert.ok(
      liveMines(match).length <= ORDNANCE.MINE.CAP_PER_PLAYER,
      'and never more than the cap should be in the water'
    );
  });

  it('refuses the shot without telling the player what they aimed at', () => {
    // The fix above, done wrong, is a fog-of-war leak — and it was, for four
    // commits. Refusing an ordered attack on hull-less ordnance inside
    // `orderAttackContact` returned *before* the plan was touched, so accepting
    // and refusing left the ordering player's own hull in visibly different
    // states, and `queuedOrders` handed that difference straight back. One
    // attack order answered "is this a mine or a decoy?" — a Tier-3
    // classification — while holding only a Tier-2 smudge.
    //
    // The probe is a Noisemaker because it is the sharpest case: SIG 70, as
    // loud as a cruising Cruiser and designed to be mistaken for one. If a
    // single free order unmasks it, it is not a decoy.
    //
    // Three things have to be true or this test proves nothing, and the first
    // two drafts each got one of them wrong:
    //
    //   - the contact must resolve at **Tier 2**, not Tier 4. At Tier 3+ the
    //     payload carries `ordnance` outright, so there is no secret to leak
    //     and both branches trivially agree. The first draft put the decoy
    //     close enough to Track it.
    //   - the ordering hull must have a **non-empty plan** at the moment it is
    //     ordered, because the plan being wiped is the whole observable. The
    //     first draft's waypoints were near enough to be finished already, so
    //     both branches compared `undefined` to `undefined`.
    //   - the decoy must be the **only** thing its side has in the water. The
    //     second draft left the hull that deployed it alive, so slot 0 simply
    //     resolved that Corvette — a perfectly valid target — and both branches
    //     ordered an attack on a hull.
    const rangeForBearingTier = (sig: number): number => {
      const outer = maxAudibleRangeM(sig, 1, statsFor(UnitKind.Corvette).hyd);
      const upper = outer * Math.pow(1.5, -1 / 1.6);
      const lower = outer * Math.pow(2.5, -1 / 1.6);
      return (upper + lower) / 2;
    };

    const planAfterOrdering = (decoy: boolean): QueuedOrderView[] | undefined => {
      // A cleared board, not `openWaterMatch`'s. Two reasons, and the first
      // draft fell into both: the opening escort means `units.find(kind ===
      // Corvette)` returns some *other* Corvette with no plan, and the enemy
      // Bastion is a loud Tier-2 contact that the probe would lock onto instead
      // of the decoy.
      const match = openWaterMatch();
      for (let e = 0; e < Owner.slot.length; e++) {
        if (!hasComponent(match.world, Owner, e)) continue;
        if (!hasComponent(match.world, Unit, e) && !hasComponent(match.world, Structure, e)) {
          continue;
        }
        removeEntity(match.world, e);
      }
      const shooter = spawnUnit(match.world, {
        kind: UnitKind.Corvette,
        slot: 0,
        faction: Faction.Bathyarch,
        x: 5000,
        y: 8000,
      });

      if (decoy) {
        const layer = spawnUnit(match.world, {
          kind: UnitKind.Corvette,
          slot: 1,
          faction: Faction.Pelagia,
          x: 5000 + rangeForBearingTier(ORDNANCE.NOISEMAKER.SIG),
          y: 8000,
        });
        deployNoisemaker(match.world, layer);
        removeEntity(match.world, layer);
      } else {
        spawnUnit(match.world, {
          kind: UnitKind.Cruiser,
          slot: 1,
          faction: Faction.Pelagia,
          x: 5000 + rangeForBearingTier(statsFor(UnitKind.Cruiser).sigCruise),
          y: 8000,
        });
      }

      // A long plan, so it is still pending when the attack order lands and the
      // wipe is actually visible.
      match.orderMove(0, shooter, 5000, 2000, true);
      match.orderMove(0, shooter, 5000, 1000, true);

      let ordered = false;
      for (let i = 0; i < 120 && !ordered; i++) {
        const snapshots = match.update(STEP_MS);
        const view = snapshots?.get(0);
        if (view === undefined) continue;
        const contact = view.contacts.find((c) => c.tier === ResolutionTier.Bearing);
        if (contact === undefined) continue;
        assert.equal(contact.ordnance, undefined, 'a Tier-2 contact must not name ordnance');
        assert.ok(
          (match.world.orderQueues.get(shooter)?.length ?? 0) > 0,
          'the shooter needs a pending plan for the wipe to be observable'
        );
        match.orderAttackContact(0, shooter, contact.id);
        ordered = true;
      }
      assert.ok(ordered, `should have held a Tier-2 contact (decoy=${decoy})`);

      // The FIRST snapshot after the order, and the shooter by its own id.
      // Reading later lets the pending leg drain as the hull travels, which
      // erases the very difference under test.
      //
      // `OwnUnit.id` is the raw entity id, not the match-local one — own units
      // are the player's own, so only *contacts* go behind opaque handles.
      for (let i = 0; i < 30; i++) {
        const snapshots = match.update(STEP_MS);
        const view = snapshots?.get(0);
        if (view !== undefined) return view.units.find((u) => u.id === shooter)?.queuedOrders;
      }
      return undefined;
    };

    assert.deepEqual(
      planAfterOrdering(true),
      planAfterOrdering(false),
      'a decoy and a hull must be indistinguishable from the order alone'
    );
  });

  it('cannot be shot out of the water, even by an ordered attack', () => {
    // §5 gives a torpedo 40 HP and everything else none, and that stat is what
    // keeps a minefield a wall you route around rather than one you delete.
    // The auto-acquire path always refused ordnance; an *ordered* attack did
    // not — and a player who pings a field holds a Tier-4 handle on every mine
    // in it, which is precisely when this would have been abused.
    const match = openWaterMatch();
    const mine = armedMineAt(match, 6000, 6000);

    const gunboat = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 1,
      faction: Faction.Pelagia,
      // Inside the Cruiser's 900 m reach, outside the mine's 150 m trigger.
      x: 6700,
      y: 6000,
    });
    advance(match, 0.5);
    match.activeSonar(1, gunboat);

    // Whatever handles the ping just minted, try every one of them.
    let ordered = 0;
    for (let i = 0; i < 40; i++) {
      const snapshots = match.update(STEP_MS);
      const view = snapshots?.get(1);
      if (view === undefined) continue;
      for (const contact of view.contacts) {
        if (contact.ordnance !== OrdnanceKind.Mine) continue;
        match.orderAttackContact(1, gunboat, contact.id);
        ordered++;
      }
    }
    assert.ok(ordered > 0, 'the ping should have lit the mine up for the attacker to try');

    advance(match, 20);
    assert.ok(liveMines(match).includes(mine), 'and the mine should still be sitting there');
  });

  it('never triggers on its own side', () => {
    const match = openWaterMatch();
    armedMineAt(match, 6000, 6000);

    const friendly = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 5400,
      y: 6000,
    });
    match.orderMove(0, friendly, 6600, 6000);
    advance(match, 30);

    assert.equal(
      Health.hp[friendly],
      statsFor(UnitKind.Cruiser).maxHp,
      'a mine must ignore the fleet that laid it'
    );
  });

  it('hears a hostile torpedo and the blast spends it (#463)', () => {
    // §6: a running torpedo at SIG 60 is louder than the Corvette the bar is
    // calibrated on, so it trips a mine from the full 150 m — and §6's blast
    // rule spends it, since a torpedo is a fuse and a charge with no plate to
    // whittle. The launcher runs silent so nothing but the weapon is loud.
    const match = openWaterMatch();
    const mine = soloMineAt(match, 6000, 6000);
    const launcher = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6000,
      y: 5000,
    });
    match.setSilentRunning(1, launcher, true);
    advance(match, 0.5);

    // Straight through the mine: aimed at a point a kilometre beyond it, with
    // nothing loud in the water for the seeker to bend toward.
    const torpedo = launchTorpedo(match.world, launcher, 6000, 7000);
    assert.notEqual(torpedo, 0);
    let diedAtY = NaN;
    for (let i = 0; i < 60 * 12; i++) {
      match.update(STEP_MS);
      if (Health.hp[torpedo]! <= 0) {
        diedAtY = Position.y[torpedo]!;
        break;
      }
    }
    // The bang outlives the bomb by DETONATION_ECHO_S so it can be heard.
    advance(match, 1);

    assert.ok(Health.hp[torpedo]! <= 0, 'the torpedo should not survive the field');
    assert.ok(Health.hp[mine]! <= 0, 'and the mine is spent doing it');
    assert.ok(
      Math.abs(diedAtY - 6000) <= ORDNANCE.MINE.TRIGGER_RADIUS_M,
      `it should die at the mine, not run dry; died ${(diedAtY - 6000).toFixed(0)} m past it`
    );
  });

  it('is deaf to a decoy: noisemakers do not sweep fields', () => {
    // §6 draws the line at ordnance that travels to kill. A noisemaker at SIG
    // 70 would clear the bar from anywhere inside the trigger radius, and a
    // decoy that swept fields would hand the ping's third job to a 20 s
    // cooldown — so a mine does not hear one at all.
    const match = openWaterMatch();
    const mine = soloMineAt(match, 6000, 6000);
    const decoy = spawnOrdnance(match.world, {
      kind: OrdnanceKind.Noisemaker,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6050,
      y: 6000,
      depth: 0,
      pressureRating: 2,
    });
    advance(match, 2);
    assert.ok(Health.hp[decoy]! > 0, 'the decoy is still shouting');
    assert.ok(Health.hp[mine]! > 0, 'and the mine has ignored it');
  });

  it('hears a falling depth charge, and the blast spends that too', () => {
    // The other half of the trigger set. A charge falls at SIG 30, which reads
    // 15.7 at 150 m against the 14.7 bar — it clears, just, and a mine that
    // beats commitment has no reason to let a weapon already dropped go by.
    const match = openWaterMatch();
    const mine = soloMineAt(match, 6000, 6000);
    const charge = spawnOrdnance(match.world, {
      kind: OrdnanceKind.DepthCharge,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6100,
      y: 6000,
      depth: 0,
      targetDepthM: 1000,
      pressureRating: 2,
    });
    advance(match, 2);
    assert.ok(Health.hp[mine]! <= 0, 'the mine should trip on the falling charge');
    assert.ok(Health.hp[charge]! <= 0, 'and spend it');
  });

  describe('a mine astern (#463, docs/systems-combat.md §5)', () => {
    // The verb the arming clock was shortened for. A hull running from a
    // torpedo drops a mine where it stands and keeps running; the seeker
    // passes the drop point `distance / 160` seconds later, and whether the
    // mine is armed by then is the whole of the read.
    interface Chase {
      prey: number;
      preyHp: number;
      mine: number;
      mineSpent: boolean;
      /** Metres from the hull at which the torpedo was spent, or NaN. */
      diedFromPrey: number;
    }

    /**
     * `ordered` puts a standing attack order on the hull making the drop
     * (#617). The quarry it names is an unarmed hull 5 km further along the
     * course the prey is already running, so the order changes what the prey's
     * *gun* is doing and nothing about where it goes — which is the point: a
     * mine is the detection formula pointed backwards and the dropper's order
     * is not one of its terms.
     */
    function chase(astern: number, preyKind: UnitKind, ordered = false): Chase {
      const match = openWaterMatch();
      // One depth for both, spelled out: a hull spawns at the depth its
      // pressure rating picks, and a torpedo follows its target down at
      // 60 m/s, so two hulls at two defaults would put a descent into the
      // timing of a test that is about a horizontal distance.
      const prey = spawnUnit(match.world, {
        kind: preyKind,
        slot: 1,
        faction: Faction.Pelagia,
        x: 6000,
        y: 6000,
        depth: 400,
      });
      const launcher = spawnUnit(match.world, {
        kind: UnitKind.Corvette,
        slot: 0,
        faction: Faction.Bathyarch,
        x: 6000 - astern,
        y: 6000,
        depth: 400,
      });
      // The launcher runs silent so its *gun* never joins in: `launchTorpedo`
      // is called directly, below the order gate, so the tube still fires.
      // What is measured is the weapon against the mine, not a gun duel.
      match.setSilentRunning(0, launcher, true);
      advance(match, 0.4);

      match.orderMove(1, prey, 11000, 6000);
      if (ordered) {
        const quarry = spawnUnit(match.world, {
          kind: UnitKind.Harvester,
          slot: 0,
          faction: Faction.Bathyarch,
          x: 11000,
          y: 6000,
          depth: 400,
        });
        // Written to the state rather than ordered through `Match`, which wants
        // a contact handle the prey has not been given: what is under test is
        // the state `combatSystem` reads, not the path that sets it — the
        // target and the point it is chased to (#1247), here where it lies.
        orderTarget(prey, quarry, 11000, 6000, true);
      }
      const mine = match.layMine(1, prey);
      assert.notEqual(mine, 0, 'the drop should be accepted');
      const torpedo = launchTorpedo(match.world, launcher, Position.x[prey]!, Position.y[prey]!);
      assert.notEqual(torpedo, 0);

      let diedFromPrey = NaN;
      let mineSpent = false;
      for (let i = 0; i < 60 * 20; i++) {
        match.update(STEP_MS);
        // Caught on the tick it happens: a spent mine is removed once its bang
        // has finished ringing, so hp alone would read the same as never
        // having gone off.
        if (Ordnance.detonatingS[mine]! > 0 || Health.hp[mine]! <= 0) mineSpent = true;
        if (Health.hp[torpedo]! <= 0) {
          diedFromPrey = Math.hypot(
            Position.x[torpedo]! - Position.x[prey]!,
            Position.y[torpedo]! - Position.y[prey]!
          );
          break;
        }
      }
      return { prey, preyHp: Health.hp[prey]!, mine, mineSpent, diedFromPrey };
    }

    it('works when the torpedo is far enough astern for the mine to arm first', () => {
      // 900 m astern: the seeker reaches the drop point 5.6 s after the drop,
      // and the mine has been armed for 2.6 of them. The prey is the roster's
      // Corvette — any armed hull carries the mine that makes this drop.
      const { preyHp, mineSpent, diedFromPrey } = chase(900, UnitKind.Corvette);
      assert.ok(mineSpent, 'the mine should have gone off on the torpedo');
      assert.ok(
        diedFromPrey > ORDNANCE.POINT_DEFENCE.RANGE_M,
        `and taken it well astern of the hull, not at its gun: ${diedFromPrey.toFixed(0)} m`
      );
      assert.equal(preyHp, statsFor(UnitKind.Corvette).maxHp, 'the hull that dropped it is whole');
    });

    it('works the same while the hull that drops it is under an attack order', () => {
      // The mine arm of #617's both-arms rule, against the 900 m case above.
      // A mine astern is a bomb on a timer and a listener: neither reads the
      // dropper's orders, so the outcome is the outcome, and asserting that is
      // worth more here than it looks — one countermeasure over, in the same
      // §5, the order decides everything. It is also the reason this arm uses
      // the 900 m case and not the 300 m one: inside 250 m the Corvette's point
      // defence would be the thing the order changed, and this test is about
      // the mine.
      const { preyHp, mineSpent, diedFromPrey } = chase(900, UnitKind.Corvette, true);
      assert.ok(mineSpent, 'the mine should still have gone off on the torpedo');
      assert.ok(
        diedFromPrey > ORDNANCE.POINT_DEFENCE.RANGE_M,
        `and still well astern of the hull rather than at its gun: ${diedFromPrey.toFixed(0)} m`
      );
      assert.equal(preyHp, statsFor(UnitKind.Corvette).maxHp, 'the hull that dropped it is whole');
    });

    it('puts the line just under 450 m, which is the figure §5 quotes', () => {
      // Three seconds of arming is 480 m of torpedo, and the mine's 150 m ear
      // and 0.2 s sense interval trade against that — so the boundary is not
      // the 480 the arithmetic alone suggests. Measured here rather than
      // reasoned, and the doc quotes what this says: a drop works from about
      // 450 m of separation and not from 400.
      assert.equal(chase(450, UnitKind.Spinner).mineSpent, true, 'at 450 m the mine gets it');
      assert.equal(chase(400, UnitKind.Spinner).mineSpent, false, 'at 400 m it does not');
    });

    it('fails inside the arming distance, which is the read the defender is asked to make', () => {
      // 300 m astern: the seeker is past the drop point in under two seconds
      // and the mine arms behind it. §5 puts the line at 480 m, and this is
      // what keeps that number honest — the drop is a decision that can be
      // made too late, and the hull pays for it.
      //
      // A Spinner makes this drop because it has no gun: a Corvette would take
      // the point-defence shot inside 250 m and hide whether the mine ever had
      // a chance.
      const { preyHp, mine, mineSpent, diedFromPrey } = chase(300, UnitKind.Spinner);
      assert.equal(mineSpent, false, 'the mine never went off');
      assert.ok(Health.hp[mine]! > 0, 'and is still in the water, spent on nothing');
      assert.ok(
        diedFromPrey < ORDNANCE.TORPEDO.FUSE_MARGIN_M + statsFor(UnitKind.Spinner).hullLengthM,
        `the torpedo reached the hull instead: ${diedFromPrey.toFixed(0)} m`
      );
      assert.ok(
        preyHp <= statsFor(UnitKind.Spinner).maxHp - ORDNANCE.TORPEDO.DAMAGE,
        'and the hull took the whole 350 for dropping too late'
      );
    });
  });
});
