/**
 * Whose turn it is to look for a way round a building (docs/systems-depth.md §2, "Round
 * buildings, and into a crowd"; #2399). What the hulls then do is in separation.test.ts,
 * which imports nothing of `Detour`, so that its tests load on a build without one.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MOVEMENT } from '@echoes/shared';
import { allWater, Detour, type Seeker } from '../src/sim/detour.ts';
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

  /** The way found for a hull at 600 m sent past `works` and `hulls`, and what the search calls it. */
  function sent(
    ground: Terrain,
    works: number[],
    from: number[],
    to: number[],
    { hulls = [], ...rest }: Partial<Seeker> & { hulls?: number[] } = {}
  ) {
    const [x, y] = from as [number, number];
    const turns: number[] = [];
    const order = { route: to, toPlace: true, nextM: NaN, pastM: 0, mayEnd: null };
    const sent = { within: [], packedM: 0, doneM: 0, stuck: false, roomTo: Infinity };
    const hull = { x, y, depthM: 600, ...order, ...sent, ...rest };
    return { way: new Detour().find(ground, works, hulls, hull, turns), turns };
  }
  const open = new Terrain(9000, 9000, 250, { floorM: 1800 });

  it('leads as far on as it sees, where the place its hull was held at lies beyond that', () => {
    // A chase can come by such a place again. No way past it was ever found from 3 km off, and
    // the hull stood at the next building for good (#2547).
    const past = { pastM: 3000 };
    const { way, turns } = sent(open, [3400, 4500, 300], [3000, 4500], [8000, 4500], past);
    assert.equal(way, 'on');
    assert.ok(turns.at(-2)! > 4400, `it leads to x ${turns.at(-2)!.toFixed(0)}`);
  });

  it('and to its place itself, however near that is to where it was held', () => {
    const past = { pastM: 660 };
    const { way, turns } = sent(open, [3300, 4500, 200], [3000, 4500], [3640, 4500], past);
    assert.equal(way, 'on');
    assert.deepEqual(turns.slice(-2), [3640, 4500]);
  });

  it('and beside a place that others lie on in a building, not to water in the building', () => {
    const [x, y, keepM] = [4500, 4500, 240];
    const taken = { within: [x, y, keepM], hulls: [x - 250, y, 160], mayEnd: () => true };
    const { way, turns } = sent(open, [], [x - 440, y], [x - 150, y], taken);
    assert.equal(way, 'beside');
    const offM = Math.hypot(turns.at(-2)! - x, turns.at(-1)! - y);
    assert.ok(offM >= keepM, `it leads to a place ${offM.toFixed(0)} m off its middle`);
    assert.ok(offM < 1.5 * keepM, `and far from it, ${offM.toFixed(0)} m off`);
  });

  it('and beside a turn that is shut, at which its hull dives, to water deep enough for that', () => {
    // The nearest to the turn is on the shelf beside the deep, where it could go no further down.
    const ground = new Terrain(9000, 9000, 250, { floorM: 1800 });
    ground.fillGround(0, 0, 3000, 9000, { floorM: 700 });
    const turn = { toPlace: false, nextM: 1500 };
    const { way, turns } = sent(ground, [3200, 3125, 250], [2945, 3125], [3125, 3125], turn);
    assert.equal(way, 'beside');
    assert.ok(ground.admits(turns.at(-2)!, turns.at(-1)!, 1500), `it leads to ${turns.slice(-2)}`);
  });

  // A place can be open where the middle of its cell is not. This cell's is at (3015.6, 3015.6).
  it('gets to such a place from the near side of it, and not all round what shuts its cell', () => {
    const [x, y] = [3015, 3021];
    const slit = [x, y - 204, 200, x, y + 204, 200];
    const { way, turns } = sent(open, slit, [2500, 2850], [x, y]);
    assert.equal(way, 'on');
    assert.deepEqual(turns.slice(-2), [x, y]);
    const farX = Math.max(...turns.filter((_, i) => i % 2 === 0));
    assert.ok(farX <= x, `it leads by ${turns}`);
  });

  it('and to none across a corner of rock, whose cell lies beside one it can get to', () => {
    const ground = new Terrain(9000, 9000, 250, { floorM: 100 });
    ground.fillGround(0, 0, 3000, 3000, { floorM: 1800 });
    ground.fillGround(3000, 3000, 250, 250, { floorM: 1800 });
    const { way, turns } = sent(ground, [3115, 3115, 145], [2500, 2500], [3012, 3002]);
    assert.ok(turns.at(-2) !== 3012, `${way}: it leads there by ${turns}`);
  });

  it('cuts no corner of rock, by however little', () => {
    // What a hull is held by stands on the other side of it, and it never got by.
    const ground = new Terrain(9000, 9000, 250, { floorM: 1800 });
    ground.fillGround(3000, 3000, 250, 250, { floorM: 100 });
    const line = (...at: [number, number, number, number]) => allWater(ground, ...at, 600);
    assert.equal(line(2989, 3010, 3010, 2992), false, 'by less than a metre');
    assert.equal(line(2900, 3350, 3350, 2900), false, 'right across it');
    // Corner to corner of the map's cells, which the ways found often run along.
    assert.equal(line(3484, 3484, 2766, 2766), false, 'in by one corner and out by the other');
    assert.equal(line(2990, 3010, 3010, 2988), true, 'and past it');
    assert.equal(line(2999, 2700, 2999, 3500), true, 'and along it');
  });
});
