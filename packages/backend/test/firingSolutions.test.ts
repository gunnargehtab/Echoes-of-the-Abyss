/**
 * Firing solutions (#166) — docs/systems-combat.md §7.
 *
 * The information system terminates in the weapon system: what you know about
 * a target is literally how well you can shoot it. Two claims carry that:
 *
 *   - **no launch below Tier 2.** A Tier-1 contact is a directionless smudge
 *     reported at the *listener's own position*, so a torpedo aimed at one
 *     would be aimed at your own hull. Refusing it is the only honest reading
 *     of what the player was told.
 *   - **at Tier 2 you shoot at the ghost, and the ghost lies.** The launch aims
 *     at exactly the blurred position the contact payload carried — not at the
 *     truth, and not at some third number the server invented — so a
 *     speculative torpedo genuinely misses and the ping-or-shoot decision is
 *     real rather than decorative.
 *
 * Guns are deliberately untouched by any of this: a gun fires on what is in its
 * range, heard or not (§4, #2505). Most hulls are heard from farther off than
 * that, and the one that is not is shot all the same.
 *
 * An attack *order* is not a gun in range, though: it sends a hull after a
 * contact, and the table holds it as it holds a launch (#1247). No order below
 * Bearing, and the hull chases the point its slot was shown — never the truth.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BEARING_BLUR_FRACTION,
  Biome,
  MOVEMENT,
  Faction,
  PROPAGATION_FACTOR,
  ResolutionTier,
  SILENT_RUNNING,
  SIM,
  UnitKind,
  maxAudibleRangeM,
  statsFor,
} from '@echoes/shared';
import { hasComponent, removeEntity } from 'bitecs';
import { Match } from '../src/sim/match.ts';
import { spawnUnit } from '../src/sim/world.ts';
import {
  Health,
  MoveOrder,
  Ordnance,
  Owner,
  Position,
  Structure,
  Unit,
  Weapon,
} from '../src/sim/components.ts';
import { Terrain } from '../src/sim/terrain.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;

function advance(match: Match, seconds: number): void {
  const steps = Math.ceil((seconds * 1000) / STEP_MS);
  for (let i = 0; i < steps; i++) match.update(STEP_MS);
}

/**
 * Two registered players on blank water, and **nothing else on the board**.
 *
 * `addPlayer` builds a whole starting base, and every hull in it listens. These
 * tests are about which tier one specific launcher holds on one specific
 * target, so an escort three kilometres away that happens to resolve the same
 * Cruiser better would silently decide the result. Clearing the board is the
 * difference between testing the tier gate and testing the opening position.
 */
function openWaterMatch(seed = 13): Match {
  const terrain = new Terrain(16000, 16000, 200);
  const match = new Match(undefined, { fauna: false, seed, terrain });
  match.addPlayer(0, Faction.Bathyarch);
  match.addPlayer(1, Faction.Pelagia);
  for (let eid = 0; eid < Owner.slot.length; eid++) {
    if (!hasComponent(match.world, Owner, eid)) continue;
    if (!hasComponent(match.world, Unit, eid) && !hasComponent(match.world, Structure, eid)) {
      continue;
    }
    // Removed directly rather than through elimination: the victory check runs
    // only out of reap(), so this empties the map without ending the match.
    removeEntity(match.world, eid);
  }
  return match;
}

/**
 * Range at which a stationary Cruiser resolves to exactly `tier` for a
 * Corvette's ears, derived from the propagation model rather than guessed.
 *
 * Written this way because the first draft of these tests picked round numbers
 * and got Tier 0 — the audible envelope is a power law and eyeballing it is
 * how you write a test that asserts the wrong band.
 */
function rangeForTier(tier: ResolutionTier): number {
  const outer = maxAudibleRangeM(
    statsFor(UnitKind.Cruiser).sigIdle,
    1,
    statsFor(UnitKind.Corvette).hyd
  );
  const ratio = [1, 1, 1.5, 2.5, 4][tier]!;
  const upper = outer * Math.pow(ratio, -1 / 1.6);
  const nextRatio = [1.5, 1.5, 2.5, 4, 4][tier]!;
  const lower = tier === ResolutionTier.Track ? 0 : outer * Math.pow(nextRatio, -1 / 1.6);
  // Mid-band, so a small change in the model does not move the test into the
  // neighbouring tier.
  return (upper + lower) / 2;
}

/** Run until slot 0 holds a contact, and report the handle and tier. */
function contactOn(match: Match, seconds: number): { handle: number; tier: ResolutionTier } {
  let handle = 0;
  let tier = ResolutionTier.Silent;
  const steps = Math.ceil((seconds * 1000) / STEP_MS);
  for (let i = 0; i < steps; i++) {
    const snapshots = match.update(STEP_MS);
    const view = snapshots?.get(0);
    if (view === undefined) continue;
    for (const contact of view.contacts) {
      if (contact.tier >= tier) {
        tier = contact.tier;
        handle = contact.id;
      }
    }
  }
  return { handle, tier };
}

describe('firing solutions', () => {
  it('refuses a launch at a contact resolved no better than Tier 1', () => {
    const match = openWaterMatch();
    const launcher = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 3000,
      y: 8000,
    });
    // Far enough that a Corvette (HYD 50) can only smudge it.
    spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 1,
      faction: Faction.Pelagia,
      x: 3000 + rangeForTier(ResolutionTier.Contact),
      y: 8000,
    });

    const { handle, tier } = contactOn(match, 3);
    assert.notEqual(handle, 0, 'the launcher should hear something out there');
    assert.equal(tier, ResolutionTier.Contact, 'and it should be no better than a smudge');

    assert.equal(
      match.orderLaunchTorpedo(0, launcher, handle),
      0,
      'a Tier-1 smudge is not a firing solution'
    );
  });

  it('launches at the ghost it was shown, not at the truth', () => {
    // The heart of §7. The aim point must be the blurred position the player
    // was told — a launch that quietly corrected to the true position would
    // make the ping worthless, and one that invented a third number would mean
    // the client and the simulation disagreed about what a player knows.
    const match = openWaterMatch(29);
    const launcher = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 3000,
      y: 8000,
    });
    const prey = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 1,
      faction: Faction.Pelagia,
      x: 3000 + rangeForTier(ResolutionTier.Bearing),
      y: 8000,
    });

    let handle = 0;
    let ghostX = 0;
    let ghostY = 0;
    for (let i = 0; i < 400; i++) {
      const snapshots = match.update(STEP_MS);
      const view = snapshots?.get(0);
      if (view === undefined) continue;
      for (const contact of view.contacts) {
        if (contact.tier === ResolutionTier.Bearing) {
          handle = contact.id;
          ghostX = contact.x;
          ghostY = contact.y;
        }
      }
      if (handle !== 0) break;
    }
    assert.notEqual(handle, 0, 'the launcher should hold a bearing on the Cruiser');

    const trueX = Position.x[prey]!;
    const trueY = Position.y[prey]!;
    const lie = Math.hypot(ghostX - trueX, ghostY - trueY);
    assert.ok(lie > 0, 'a Tier-2 report should not be the true position');

    const torpedo = match.orderLaunchTorpedo(0, launcher, handle);
    assert.notEqual(torpedo, 0, 'a bearing is enough to shoot on');

    // The aim point stored on the ordnance is what the seeker falls back to
    // whenever it hears nothing, so this is the number that decides where a
    // speculative shot actually goes.
    assert.ok(
      Math.hypot(Ordnance.aimX[torpedo]! - ghostX, Ordnance.aimY[torpedo]! - ghostY) < 1,
      'the torpedo must swim at the ghost the player was shown'
    );
    assert.ok(
      Math.hypot(Ordnance.aimX[torpedo]! - trueX, Ordnance.aimY[torpedo]! - trueY) > 1,
      '...and therefore not at the truth'
    );

    // And the size of the lie is the documented one, not something larger the
    // launch path introduced on its own.
    const range = Math.hypot(trueX - Position.x[launcher]!, trueY - Position.y[launcher]!);
    assert.ok(
      lie <= range * BEARING_BLUR_FRACTION * 2,
      `the ghost should lie by about ${BEARING_BLUR_FRACTION * 100}% of range, not ${lie.toFixed(0)} m`
    );
  });

  it('aims at the ghost the player was shown, even when the target is moving', () => {
    // The same claim as the test above, with the one variable that made the
    // original implementation wrong: motion.
    //
    // `firingSolution` used to re-derive the blur at launch instead of storing
    // what the pass reported, on the reasoning that `blurBearing` is
    // deterministic so a second call must reproduce the first. It is — but one
    // of its inputs is the target's live position. A stationary Cruiser hides
    // that completely, which is why the stationary test passed against the bug.
    // With the target under way the ghost drifts with it between passes, and
    // the torpedo goes somewhere the player never clicked.
    const match = openWaterMatch(23);
    const launcher = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 3000,
      y: 8000,
    });
    const prey = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 1,
      faction: Faction.Pelagia,
      x: 3000 + rangeForTier(ResolutionTier.Bearing),
      y: 8000,
    });
    // Across the line of bearing, so movement moves the ghost rather than just
    // changing the range to it.
    match.orderMove(1, prey, Position.x[prey]!, 2000);

    let handle = 0;
    let ghostX = 0;
    let ghostY = 0;
    for (let i = 0; i < 600; i++) {
      const snapshots = match.update(STEP_MS);
      const view = snapshots?.get(0);
      if (view === undefined) continue;
      const contact = view.contacts.find((c) => c.tier === ResolutionTier.Bearing);
      if (contact === undefined) continue;
      handle = contact.id;
      ghostX = contact.x;
      ghostY = contact.y;
      break;
    }
    assert.notEqual(handle, 0, 'the launcher should hold a bearing on the moving Cruiser');

    // Launch a few ticks *after* the pass that produced the marker, which is
    // the ordinary case: a player sees a contact and reacts to it. Short of a
    // full Echo interval, so the marker on their screen is still this one.
    const before = Position.y[prey]!;
    advance(match, 0.1);
    assert.notEqual(Position.y[prey], before, 'the target should actually be under way');

    const torpedo = match.orderLaunchTorpedo(0, launcher, handle);
    assert.notEqual(torpedo, 0, 'a bearing is enough to shoot on');
    assert.ok(
      Math.hypot(Ordnance.aimX[torpedo]! - ghostX, Ordnance.aimY[torpedo]! - ghostY) < 1,
      `the torpedo must swim at the ghost the player clicked, not a re-blur of where ` +
        `the target has since got to (off by ` +
        `${Math.hypot(Ordnance.aimX[torpedo]! - ghostX, Ordnance.aimY[torpedo]! - ghostY).toFixed(1)} m)`
    );
  });

  it('gives an exact solution once the target classifies', () => {
    const match = openWaterMatch();
    const launcher = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 5000,
      y: 8000,
    });
    const prey = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6200,
      y: 8000,
    });

    let handle = 0;
    for (let i = 0; i < 100; i++) {
      const snapshots = match.update(STEP_MS);
      const view = snapshots?.get(0);
      if (view === undefined) continue;
      for (const contact of view.contacts) {
        if (contact.tier >= ResolutionTier.Classification) handle = contact.id;
      }
      if (handle !== 0) break;
    }
    assert.notEqual(handle, 0, 'a Cruiser at 1.2 km should classify to a Corvette');

    const torpedo = match.orderLaunchTorpedo(0, launcher, handle);
    assert.notEqual(torpedo, 0);
    assert.ok(
      Math.hypot(
        Ordnance.aimX[torpedo]! - Position.x[prey]!,
        Ordnance.aimY[torpedo]! - Position.y[prey]!
      ) < 1,
      'at Tier 3 and above the solution is exact'
    );
  });

  it('leaves guns tier-agnostic, as §4 requires', () => {
    const match = openWaterMatch();
    spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 5000,
      y: 8000,
    });
    const prey = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 5300,
      y: 8000,
    });
    // No snapshot has been produced yet, so no tier is held by anyone — and
    // the gun should open fire anyway.
    advance(match, 2);
    assert.ok(
      Health.hp[prey]! < statsFor(UnitKind.Corvette).maxHp,
      'a gun in range fires without asking the Echo Layer for permission'
    );
  });

  it('shoots a silent hull in range that nobody has heard, and nothing out of range', () => {
    // §4's own example: in a Thermal Vein a Corvette hears a silent Light Scout
    // from 440 m and shoots it from 550. Every pass is read, so "unheard" is
    // what the slot was told for as long as the hull lived, and not a guess.
    const gun = statsFor(UnitKind.Corvette);
    const scout = statsFor(UnitKind.LightScout);
    const silentSig =
      SILENT_RUNNING.SIG_MIN +
      ((SILENT_RUNNING.SIG_MAX - SILENT_RUNNING.SIG_MIN) * scout.sigIdle) / 60;
    const heardM = maxAudibleRangeM(silentSig, PROPAGATION_FACTOR[Biome.ThermalVein], gun.hyd);
    assert.equal(Math.round(heardM), 440, "§4's figure");
    assert.equal(gun.attackRangeM, 550, "§4's figure");

    const shotFrom = (rangeM: number): { hurt: boolean; heard: boolean } => {
      const match = openWaterMatch();
      match.world.terrain.fillRect(0, 0, 16000, 16000, Biome.ThermalVein);
      const shooter = spawnUnit(match.world, {
        kind: UnitKind.Corvette,
        slot: 0,
        faction: Faction.Bathyarch,
        x: 5000,
        y: 8000,
      });
      const prey = spawnUnit(match.world, {
        kind: UnitKind.LightScout,
        slot: 1,
        faction: Faction.Pelagia,
        x: 5000 + rangeM,
        y: 8000,
      });
      // One depth, so the range on the map is the range the gun measures.
      Position.depth[shooter] = Position.depth[prey]!;
      match.setSilentRunning(1, prey, true);
      let heard = false;
      let passes = 0;
      for (let i = 0; i < SIM.TICK_HZ && Health.hp[prey]! > 0; i++) {
        const view = match.update(STEP_MS)?.get(0);
        if (view === undefined) continue;
        passes++;
        if (view.contacts.length > 0) heard = true;
      }
      assert.ok(passes > 0, 'no Echo pass ran, so nothing could have been heard');
      return { hurt: Health.hp[prey]! < scout.maxHp, heard };
    };

    const between = (heardM + gun.attackRangeM) / 2;
    assert.deepEqual(shotFrom(between), { hurt: true, heard: false }, 'shot and never heard');
    assert.deepEqual(shotFrom(heardM - 40), { hurt: true, heard: true }, 'nearer, it is heard');
    assert.deepEqual(
      shotFrom(gun.attackRangeM + 20),
      { hurt: false, heard: false },
      'past the gun it is neither'
    );
  });

  it("refuses another player's handle", () => {
    // The gate above is about resolution quality; this is about provenance.
    // Handles are per-observer and allocated per slot, so the same number means
    // different things — or nothing at all — to different players. A client
    // that learned an opponent's handle must not be able to shoot with it.
    const match = openWaterMatch();
    const mine = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 5000,
      y: 8000,
    });
    const theirs = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 6200,
      y: 8000,
    });
    advance(match, 2);

    // Whatever slot 1 currently holds on slot 0's hull.
    let theirHandle = 0;
    for (let i = 0; i < 40; i++) {
      const snapshots = match.update(STEP_MS);
      const view = snapshots?.get(1);
      if (view === undefined) continue;
      for (const contact of view.contacts) theirHandle = contact.id;
      if (theirHandle !== 0) break;
    }
    assert.notEqual(theirHandle, 0, 'slot 1 should hold a contact for this to test anything');

    // Slot 1 firing with its own handle is legitimate and should work.
    assert.notEqual(
      match.orderLaunchTorpedo(1, theirs, theirHandle),
      0,
      'the handle should be good for the player it was issued to'
    );

    // The same number, used by the other player against their own hull's id
    // space, must not become a solution on anything.
    const before = Health.hp[mine]!;
    match.orderLaunchTorpedo(0, mine, theirHandle);
    advance(match, 6);
    assert.equal(
      Health.hp[mine],
      before,
      "a borrowed handle must never turn into a torpedo aimed at its owner's own hull"
    );
  });
});

describe('an attack order, held to the same table — #1247', () => {
  /** A Corvette on slot 0, and a stationary Cruiser it holds at exactly `tier`. */
  function hunt(tier: ResolutionTier, seed = 29) {
    const match = openWaterMatch(seed);
    const hunter = spawnUnit(match.world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 3000,
      y: 8000,
    });
    const prey = spawnUnit(match.world, {
      kind: UnitKind.Cruiser,
      slot: 1,
      faction: Faction.Pelagia,
      x: 3000 + rangeForTier(tier),
      y: 8000,
    });
    const { handle, tier: held } = contactOn(match, 3);
    assert.equal(held, tier, `the premise: the hunter holds the Cruiser at tier ${tier}`);
    return { match, hunter, prey, handle };
  }

  /** Somewhere no Corvette on this board can hear a Cruiser from. */
  function vanish(match: Match, prey: number): void {
    Position.x[prey] = 15500;
    Position.y[prey] = 500;
    advance(match, 1);
    assert.equal(match.echo.firingSolution(0, prey), undefined, 'the premise: the slot lost it');
  }

  it('refuses one on a contact resolved no better than Tier 1', () => {
    // A smudge is reported at the listener's own position, so the order had
    // nowhere honest to go — and the chase took the hull along the true
    // bearing to the emitter instead.
    const { match, hunter, handle } = hunt(ResolutionTier.Contact, 13);
    match.orderAttackContact(0, hunter, handle);
    assert.equal(Weapon.orderedTargetEid[hunter], 0, 'a Tier-1 smudge is nothing to send a gun at');
    advance(match, 5);
    assert.ok(Math.abs(Position.x[hunter]! - 3000) < 1, 'and the hunter took no bearing from it');
  });

  it('chases the ghost it was shown, not the truth', () => {
    const { match, hunter, prey, handle } = hunt(ResolutionTier.Bearing);
    match.orderAttackContact(0, hunter, handle);
    advance(match, 1);
    // One tick past the pass, so the gun has steered by the newest ghost: the
    // blur is a fraction of the range, so the ghost moves as the hunter
    // closes, and the pass runs after combat.
    match.update(STEP_MS);
    const shown = match.echo.firingSolution(0, prey)!;
    assert.equal(shown.tier, ResolutionTier.Bearing, 'the premise: still a bearing');
    assert.ok(
      Math.hypot(shown.x - Position.x[prey]!, shown.y - Position.y[prey]!) > 1,
      'the premise: the ghost lies'
    );
    assert.ok(
      Math.hypot(MoveOrder.x[hunter]! - shown.x, MoveOrder.y[hunter]! - shown.y) < 1,
      'the hunter steers at the ghost'
    );
  });

  it('makes for the last point it was shown once its slot stops hearing the target', () => {
    const { match, hunter, prey, handle } = hunt(ResolutionTier.Bearing);
    match.orderAttackContact(0, hunter, handle);
    advance(match, 1);
    const last = match.echo.firingSolution(0, prey)!;
    vanish(match, prey);
    assert.ok(
      Math.hypot(MoveOrder.x[hunter]! - last.x, MoveOrder.y[hunter]! - last.y) < 1,
      'the hunter makes for where it was last shown the Cruiser, not for where it went'
    );
  });

  it('ends an unqueued chase on arrival at the last point it was shown', () => {
    // A lost true return's order used to stand there until the target died,
    // where one on a phantom ended on arrival (#1381). Unqueued, the order
    // starts heard, so this is the pass clearing the flag that ends it.
    const { match, hunter, prey, handle } = hunt(ResolutionTier.Bearing);
    match.orderAttackContact(0, hunter, handle);
    advance(match, 1);
    const last = match.echo.firingSolution(0, prey)!;
    vanish(match, prey);
    for (let i = 0; i < 120 * SIM.TICK_HZ && Weapon.orderedTargetEid[hunter] !== 0; i++) {
      match.update(STEP_MS);
    }
    assert.ok(Health.hp[prey]! > 0, 'the premise: the Cruiser lives');
    assert.equal(Weapon.orderedTargetEid[hunter], 0, 'the chase is over');
    assert.equal(MoveOrder.active[hunter], 0, 'and the hull stands where it looked');
    const off = Math.hypot(Position.x[hunter]! - last.x, Position.y[hunter]! - last.y);
    assert.ok(off <= MOVEMENT.ARRIVAL_EPSILON_M, `at the point, ${off.toFixed(1)} m off`);
  });

  it('chases a queued attack from the point it was queued at, once its leg begins', () => {
    // The fourth writer of a chase point: `orderQueue.ts` starts the leg with
    // the anchor the slot was shown, and a pass that no longer resolves the
    // target leaves it there.
    const { match, hunter, prey, handle } = hunt(ResolutionTier.Bearing);
    match.orderMove(0, hunter, 3000, 7950);
    match.orderAttackContact(0, hunter, handle, true);
    const queued = match.world.orderQueues.get(hunter) ?? [];
    assert.equal(queued.length, 1, 'the premise: the attack waits behind the move');
    const anchor = queued[0] as { x: number; y: number };
    vanish(match, prey);
    for (let i = 0; i < 30 * SIM.TICK_HZ; i++) {
      if ((match.world.orderQueues.get(hunter)?.length ?? 0) === 0) break;
      match.update(STEP_MS);
    }
    assert.equal(match.world.orderQueues.get(hunter)?.length ?? 0, 0, 'the premise: the leg began');
    match.update(STEP_MS);
    assert.ok(
      Math.hypot(MoveOrder.x[hunter]! - anchor.x, MoveOrder.y[hunter]! - anchor.y) < 1,
      'the leg chases the point it was queued at'
    );
  });

  it('refuses one on a handle its slot no longer hears, queued or not', () => {
    // Anchored at the truth, a queued attack drew a once-heard target's
    // position back on demand, for as long as its handle lived.
    const { match, hunter, prey, handle } = hunt(ResolutionTier.Bearing);
    vanish(match, prey);
    match.orderAttackContact(0, hunter, handle, true);
    assert.equal(match.world.orderQueues.get(hunter)?.length ?? 0, 0, 'nothing queued to draw');
    match.orderAttackContact(0, hunter, handle);
    assert.equal(Weapon.orderedTargetEid[hunter], 0, 'and nothing ordered to chase');
  });
});
