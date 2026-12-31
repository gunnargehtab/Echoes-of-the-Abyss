/**
 * Whose turn it is to look for a way round a building (docs/systems-depth.md §2, "Round
 * buildings, and into a crowd"; #2399). What the hulls then do is in separation.test.ts,
 * which imports nothing of `Detour`, so that its tests load on a build without one.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MOVEMENT } from '@echoes/shared';
import { Detour } from '../src/sim/detour.ts';
import { Terrain } from '../src/sim/terrain.ts';

describe('the search round buildings (#2399)', () => {
  it('gives each hull its turn: the longest wait first, and one a second each', () => {
    const detour = new Detour();
    // Three hulls ask on every tick, whichever of them is asked for first.
    const had = new Map<number, number[]>();
    for (let tick = 1; tick <= 240; tick++) {
      const asked = tick % 2 === 0 ? [7, 8, 9] : [9, 8, 7];
      const granted = asked.filter((eid) => detour.grants(eid, tick));
      assert.ok(granted.length <= 1, `${granted.length} searches on one tick`);
      for (const eid of granted) had.set(eid, [...(had.get(eid) ?? []), tick]);
    }
    for (const eid of [7, 8, 9]) {
      const at = had.get(eid) ?? [];
      assert.ok(at.length >= 3, `hull ${eid} had ${at.length} turns in 240 ticks`);
      for (let i = 1; i < at.length; i++) {
        assert.ok(at[i]! - at[i - 1]! >= MOVEMENT.ROUTE_STALL_TICKS, `hull ${eid} at ${at}`);
      }
    }
    // One that was in the line and is gone holds nobody up.
    assert.equal(detour.grants(10, 301), true);
    assert.equal(detour.grants(11, 301), false);
    assert.equal(detour.grants(12, 303), true, 'the one before it no longer asks');
  });

  it('leads as far on as it sees, where the place its hull was held at lies beyond that', () => {
    // A chase can come by such a place again. No way past it was ever found from 3 km off, and
    // the hull stood at the next building for good (#2547).
    const open = new Terrain(9000, 9000, 250, { floorM: 1800 });
    const hull = { x: 3000, y: 4500, depthM: 600, route: [8000, 4500], mayEnd: null, packedM: 0 };
    const turns: number[] = [];
    const way = new Detour().find(open, [3400, 4500, 300], [], { ...hull, pastM: 3000 }, turns);
    assert.equal(way, 'on');
    assert.ok(turns.at(-2)! > 4400, `it leads to x ${turns.at(-2)!.toFixed(0)}`);
  });
});
