/**
 * The hulls a mission seats weapons-cold, as their owner is told of them —
 * docs/ui-ux.md §7 (#2218).
 *
 * A cold hull has no countermeasure suite, so the server drops its decoy and
 * its mine without a word. The shell greys both keys before the press, and it
 * can only do that if the own-force list says which hulls are cold: the class
 * alone reads every one of them as armed.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MAP_ID, Faction, SIM, statsFor, type EchoSnapshot } from '@echoes/shared';
import { Match } from '../src/sim/match.ts';
import { mapById, missionMapById } from '../src/sim/maps/index.ts';
import { MISSIONS } from '../src/sim/missions/index.ts';
import { deployNoisemaker, layMine } from '../src/sim/systems/ordnance.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;

/** The first own-force list the player is sent. */
function firstSnapshot(match: Match, slot: number): EchoSnapshot {
  for (let tick = 0; tick < SIM.TICK_HZ; tick++) {
    const own = match.update(STEP_MS)?.get(slot);
    if (own !== undefined) return own;
  }
  throw new Error('no snapshot inside a second');
}

describe('a weapons-cold hull is marked for its owner — docs/ui-ux.md §7', () => {
  it('marks exactly the gun hulls whose decoy and mine the server drops, in every mission', () => {
    const cold = new Set<string>();
    let armed = 0;
    for (const mission of MISSIONS) {
      const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 7 });
      for (const unit of firstSnapshot(match, mission.playerSlot).units) {
        const where = `${mission.id}: ${statsFor(unit.kind).name} ${unit.id}`;
        if (statsFor(unit.kind).attackDamage <= 0) {
          assert.equal(unit.weaponsCold, undefined, `${where} has no gun to be without`);
          continue;
        }
        // The systems and not the orders: a mission's lock would refuse the
        // order for a reason of its own, and the hull is what is asked about.
        const decoy = deployNoisemaker(match.world, unit.id) !== 0;
        assert.equal(unit.weaponsCold, decoy ? undefined : true, `${where}'s decoy`);
        // A grown magazine lays without the suite, so the mark is no word on it.
        if (unit.mines === undefined) {
          const mine = layMine(match.world, unit.id, Infinity) !== 0;
          assert.equal(unit.weaponsCold, mine ? undefined : true, `${where}'s mine`);
        }
        if (decoy) armed++;
        else cold.add(mission.id);
      }
    }
    assert.ok(armed > 0, 'no mission seats an armed hull, so the mark was never held off one');
    // Four that seat only cold ones and three that seat both, none of which
    // locks mines, so nothing else greys the keys there.
    for (const id of [
      'ledger-exposure',
      'ledger-prospect',
      'ledger-item-nine',
      'chord-aptitude',
      'seeding-thin-water',
      'seeding-convocation',
      'chord-second-chord',
    ]) {
      assert.ok(cold.has(id), `${id} seats no cold hull`);
    }
  });

  it('marks no hull in a skirmish', () => {
    const match = new Match(mapById(DEFAULT_MAP_ID)!, { seed: 7, fauna: false });
    match.addPlayer(0, Faction.Bathyarch);
    const { units } = firstSnapshot(match, 0);
    assert.ok(units.length > 0, 'the skirmish seated no hulls');
    for (const unit of units) assert.equal(unit.weaponsCold, undefined);
  });
});
