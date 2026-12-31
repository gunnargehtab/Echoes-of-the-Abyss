/**
 * When the hull in hand is counted across the thermocline (#2463) —
 * docs/audio-direction.md §9, "Crossing the layer".
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEPTH,
  SIM,
  THERMOCLINE,
  THERMOCLINE_DUCT_BOTTOM_M,
  THERMOCLINE_DUCT_TOP_M,
} from '@echoes/shared';
import { LayerWatch } from '../src/game/layerWatch.ts';

const HULL = 1;
/** Which of these depths, a snapshot each, hull 1 is counted across on, being in hand. */
function crossings(depths: readonly number[], watch = new LayerWatch()): number[] {
  return depths.flatMap((depth, i) => (watch.read([{ id: HULL, depth }], HULL) ? [i] : []));
}
/** A hull taken from one depth to another at the rate it goes, a snapshot at a time. */
function sail(from: number, to: number): number[] {
  const stepM = (to > from ? DEPTH.DESCENT_RATE_MPS : -DEPTH.ASCENT_RATE_MPS) / SIM.ECHO_HZ;
  const steps = Math.ceil((to - from) / stepM);
  return Array.from({ length: steps + 1 }, (_, i) => (i === steps ? to : from + i * stepM));
}

describe('the hull in hand crossing the thermocline (§9, #2463)', () => {
  it('is counted once each way, on the snapshot that has it across', () => {
    for (const [from, to] of [
      [600, 2000],
      [2000, 600],
    ] as const) {
      const depths = sail(from, to);
      const across = depths.findIndex((depth) =>
        from < to ? depth > THERMOCLINE.DEPTH_M : depth < THERMOCLINE.DEPTH_M
      );
      assert.deepEqual(crossings(depths), [across], `from ${from} m to ${to} m`);
    }
  });

  it('is counted once however long it hovers on the layer', () => {
    const bobbing = Array.from({ length: 200 }, (_, i) => 1200 + 90 * Math.sin(i / 3));
    assert.equal(crossings([900, ...bobbing]).length, 1);
    // Ordered to the line itself, a hull stops on it, and is still on the side it came from.
    assert.deepEqual(crossings([...sail(900, 1200), 1200, 1200]), []);
    assert.deepEqual(crossings([...sail(1500, 1200), 1200, 1200]), []);
  });

  it('is counted again once it has been out of the duct', () => {
    assert.deepEqual(crossings([1000, 1250, 1350, 1150]), [1, 3]);
  });

  it('counts one that turns back inside the duct as it leaves', () => {
    assert.deepEqual(crossings([1000, 1250, 1150, 1050]), [1, 3]);
    // And one that never reached the line has nothing to say.
    assert.deepEqual(crossings([1000, 1190, 1050]), []);
  });

  it('leaves a hull that is out of the duct on the side it was last heard to go to', () => {
    // A walk over and about the duct, which a seed holds still.
    let seed = 2463;
    const roll = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const watch = new LayerWatch();
    let depth = 1000;
    let heardUnder = false;
    let counted = 0;
    for (let i = 0; i < 5000; i++) {
      depth = Math.min(1500, Math.max(900, depth + (roll() - 0.5) * 120));
      if (watch.read([{ id: HULL, depth }], HULL)) {
        heardUnder = !heardUnder;
        counted++;
      }
      if (depth < THERMOCLINE_DUCT_TOP_M) assert.equal(heardUnder, false, `${depth} m, step ${i}`);
      if (depth > THERMOCLINE_DUCT_BOTTOM_M)
        assert.equal(heardUnder, true, `${depth} m, step ${i}`);
    }
    assert.ok(counted > 20, `the premise: it crossed ${counted} times`);
  });

  it('is only of the one in hand, and never of a hull picked up on the other side', () => {
    const watch = new LayerWatch();
    const at = (one: number, two: number, inHand?: number) =>
      watch.read(
        [
          { id: 1, depth: one },
          { id: 2, depth: two },
        ],
        inHand
      );
    assert.equal(at(1000, 1000, 1), false, 'the first sight of a hull');
    assert.equal(at(1000, 1400, 1), false, 'another hull going under');
    assert.equal(at(1000, 1400, 2), false, 'taking up the one that went');
    assert.equal(at(1000, 1000, 2), true, 'and it coming back in hand');
    assert.equal(at(1400, 1000), false, 'nothing in hand');
  });

  it('is told of one first seen inside the duct as it passes the line, and once', () => {
    // Set down there by a transport, or there when the page was loaded.
    assert.deepEqual(crossings([1150, 1210, 1250, 1190, 1250]), [1]);
    assert.deepEqual(crossings([1250, 1190, 1150]), [1]);
  });

  it('puts one first seen on the line on neither side until it is off it', () => {
    assert.deepEqual(crossings([1200, 1200, 1250, 1350]), []);
    assert.deepEqual(crossings([1200, 1200, 1150, 1050]), []);
    assert.deepEqual(crossings([1200, 1250, 1150]), [2]);
  });

  it('spends nothing on a crossing nobody was told of', () => {
    const watch = new LayerWatch();
    const [silent, inHand] = [undefined, HULL];
    const at = (depth: number, held: number | undefined) => watch.read([{ id: HULL, depth }], held);
    at(1000, silent);
    assert.equal(at(1250, silent), false, 'it goes down in nobody’s hand');
    assert.equal(at(1150, inHand), true, 'and comes up in the player’s');
    // From here it has been told of, and it is hovering, whoever holds it.
    for (const held of [inHand, silent, inHand, inHand]) {
      assert.equal(at(1250, held), false);
      assert.equal(at(1150, held), false);
    }
  });

  it('says nothing of a hull that was carried across, or of another match', () => {
    const watch = new LayerWatch();
    assert.deepEqual(crossings([1000], watch), []);
    // Aboard another it is not in the water, and it is put down under the layer.
    watch.read([], undefined);
    assert.deepEqual(crossings([1500], watch), []);
    watch.reset();
    assert.deepEqual(crossings([1000], watch), []);
  });
});
