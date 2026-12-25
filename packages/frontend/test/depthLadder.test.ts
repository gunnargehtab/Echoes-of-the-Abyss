/**
 * The depth ladder's shapes and seats (docs/ui-ux.md §12.5, "The depth
 * ladder", #2182), without a renderer: what stands where in a window of any
 * height, and that nothing is drawn outside the tube.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  figureMiddle,
  LADDER,
  ladderY,
  lineParts,
  nameMiddles,
  ringDashes,
  tubeHatch,
  tubeSlice,
  wayBetween,
  type Tube,
} from '../src/game/depthLadder.ts';

const tube = (h: number): Tube => ({ x: 17, y: 88, w: 12, h });
/** The frames' tube, 664 units for 3,000 m. */
const FRAME = tube(664);

/** How far a point is outside the round-ended tube; 0 or less is inside. */
const outside = (t: Tube, x: number, y: number): number => {
  const r = t.w / 2;
  const cy = Math.max(t.y + r, Math.min(t.y + t.h - r, y));
  return Math.hypot(x - (t.x + r), y - cy) - r;
};

describe('the names beside the ladder (docs/ui-ux.md §12.5, #2182)', () => {
  it('stand where the frames set them', () => {
    const at = nameMiddles(FRAME);
    const down = (m: number) => 88 + (664 * m) / 3000;
    assert.deepEqual(at, {
      lid: down(75),
      shelf: down(275),
      mid: down(800),
      abyss: down(2400),
      duct: down(1200) - 16,
    });
  });

  it('keep 13 from each other in every tube the HUD draws, whose least is solved from it', () => {
    const nearest = (h: number): number => {
      const at = nameMiddles(tube(h));
      const order = [at.lid, at.shelf, at.mid, at.duct, at.abyss];
      return Math.min(...order.slice(1).map((y, i) => y - order[i]!));
    };
    for (let h = LADDER.least; h <= 1400; h += 1) {
      assert.ok(nearest(h) >= 13 - 1e-9, `${h}: ${nearest(h)} apart`);
      // The two that give way never pass the water they name by more.
      assert.ok(nameMiddles(tube(h)).duct <= ladderY(1200, tube(h)) + 13, `${h}: DUCT at its line`);
    }
    assert.ok(nearest(LADDER.least - 1) < 13, 'a shorter one crowds them');
  });

  it('leave the depth ordered clear of them, as near to its ring as they allow', () => {
    const names = Object.values(nameMiddles(FRAME));
    // The frames' own case: 12 under the ring at 1,200 m, 28 under `DUCT`.
    assert.equal(figureMiddle(ladderY(1200, FRAME), names), ladderY(1200, FRAME) + 12);
    let moved = 0;
    for (const h of [200, 290, 420, 664]) {
      const t = tube(h);
      const standing = Object.values(nameMiddles(t));
      for (let m = 0; m <= 3000; m += 10) {
        const wanted = ladderY(m, t) + 12;
        const got = figureMiddle(ladderY(m, t), standing);
        const gap = Math.min(...standing.map((name) => Math.abs(name - got)));
        assert.ok(gap >= 13 - 1e-9, `${m} m in ${h}: ${gap} from a name`);
        if (got !== wanted) moved += 1;
        // No nearer place was free.
        for (let y = wanted - Math.abs(got - wanted) + 0.5; y < wanted; y += 0.5) {
          for (const at of [y, 2 * wanted - y]) {
            const free = standing.every((name) => Math.abs(name - at) >= 13);
            assert.ok(!free, `${m} m in ${h}: ${at} was free and nearer than ${got}`);
          }
        }
      }
    }
    assert.ok(moved > 100, `the premise: ${moved} had to move`);
    assert.equal(figureMiddle(100, []), 112, 'with no name standing, its own place');
  });
});

describe("the Directorate's line past the ladder's words (docs/ui-ux.md §12.5, #2182)", () => {
  /** The line's own run: from the tube to 4 short of the orders panel. */
  const FROM = 29;
  const TO = 92;

  it('strikes through no name and no depth ordered, in any window at any order', () => {
    let broken = 0;
    // The last five are the tubes of windows 700, 768, 900, 1,080 and 1,440 px tall.
    for (const h of [75, 100, 190, 332, 400, 532, 712, 1072]) {
      const t = tube(h);
      const y = ladderY(400, t);
      const names = Object.values(nameMiddles(t));
      for (let m = 0; m <= 3000; m += 5) {
        const words = [
          ...names.map((middle) => ({ x: 44, w: 38, middle })),
          { x: 44, w: m % 10 === 0 ? 51 : 36, middle: figureMiddle(ladderY(m, t), names, y) },
        ];
        const parts = lineParts(y, FROM, TO, words);
        assert.equal(parts[0]?.[0], FROM, `${m} m in ${h}: it leaves the tube`);
        let end = -Infinity;
        for (const [x0, x1] of parts) {
          assert.ok(x0 >= FROM && x1 <= TO && x1 - x0 >= 2, `${m} m in ${h}: ${x0} to ${x1}`);
          assert.ok(x0 > end, 'left to right, apart');
          end = x1;
          for (const word of words) {
            if (Math.abs(word.middle - y) >= 8) continue;
            broken += 1;
            assert.ok(
              x1 <= word.x - 4 || x0 >= word.x + word.w + 4,
              `${m} m in ${h}: ${x0} to ${x1} runs into a word at ${word.x}`
            );
          }
        }
      }
    }
    assert.ok(broken > 300, `the premise: ${broken} breaks`);
  });

  it('is whole at any order from 872 units of HUD up, with the depth over it', () => {
    /** The tube is the HUD's height less 368 (§12.5). */
    const least = 872 - 368;
    for (let h = least - 60; h <= 1400; h += 1) {
      const t = tube(h);
      const y = ladderY(400, t);
      const names = Object.values(nameMiddles(t));
      let cut = 0;
      for (let m = 0; m <= 3000; m += 5) {
        const ring = ladderY(m, t);
        const middle = figureMiddle(ring, names, y);
        const alone = figureMiddle(ring, names);
        cut += lineParts(y, FROM, TO, [{ x: 44, w: 51, middle }]).length === 1 ? 0 : 1;
        cut += Math.abs(middle - y) < 8 ? 1 : 0;
        if (m >= 400 || h < least) {
          assert.equal(middle, alone, `${m} m in ${h}: its own place`);
          continue;
        }
        // On its own side of the line, and no further from its ring for it.
        assert.ok(middle <= y - 8, `${m} m in ${h}: ${middle} is not over the line at ${y}`);
        assert.ok(names.every((name) => Math.abs(name - middle) >= 13 - 1e-9));
        if (middle === alone) continue;
        assert.ok(Math.abs(middle - ring) <= 12, `${m} m in ${h}: ${middle - ring} from its ring`);
      }
      if (h >= least) assert.equal(cut, 0, `${h}: ${cut} orders cut the line`);
      else assert.ok(cut > 0, `the premise: a shorter tube, ${h}, has no room over the line`);
    }
  });

  it('runs whole past every word that stands clear of it, and on past a short one', () => {
    const y = 176;
    assert.deepEqual(lineParts(y, FROM, TO, []), [[FROM, TO]]);
    assert.deepEqual(lineParts(y, FROM, TO, [{ x: 44, w: 51, middle: y + 8 }]), [[FROM, TO]]);
    assert.deepEqual(lineParts(y, FROM, TO, [{ x: 44, w: 51, middle: y + 7.9 }]), [[FROM, 40]]);
    assert.deepEqual(lineParts(y, FROM, TO, [{ x: 44, w: 36, middle: y - 3 }]), [
      [FROM, 40],
      [84, TO],
    ]);
    // Less than a dash is a speck, and is not drawn.
    assert.deepEqual(lineParts(y, FROM, TO, [{ x: 44, w: 43, middle: y }]), [[FROM, 40]]);
  });
});

describe("the ladder's water and hatches (docs/ui-ux.md §12.5, #2182)", () => {
  it('fill the tube between two depths and never past its round ends', () => {
    for (const h of [60, 90, 290, 664]) {
      const t = tube(h);
      const cuts = [0, 150, 400, 1800, 3000].map((m) => ladderY(m, t));
      let area = 0;
      for (let i = 1; i < cuts.length; i++) {
        const points = tubeSlice(t, cuts[i - 1]!, cuts[i]!);
        const xy = Array.from({ length: points.length / 2 }, (_, k) => [
          points[2 * k]!,
          points[2 * k + 1]!,
        ]) as Array<[number, number]>;
        xy.forEach(([x, y], k) => {
          assert.ok(outside(t, x, y) <= 1e-6, `${h}: ${x},${y} is outside the tube`);
          assert.ok(y >= cuts[i - 1]! - 1e-9 && y <= cuts[i]! + 1e-9, `${h}: ${y} in its band`);
          const [nx, ny] = xy[(k + 1) % xy.length]!;
          area += (x * ny - nx * y) / 2;
        });
      }
      // The four bands are the whole tube: no gap and no overlap.
      const whole = Math.PI * 36 + 12 * (h - 12);
      assert.ok(Math.abs(Math.abs(area) - whole) < whole * 0.01, `${h}: ${area} of ${whole}`);
    }
    assert.deepEqual(tubeSlice(FRAME, 300, 300), [], 'no height, no water');
  });

  it('hatch the Lid and the duct opposite ways, inside the tube', () => {
    for (const [y0, y1, pitch, fall] of [
      [ladderY(0, FRAME), ladderY(150, FRAME), LADDER.lid.pitch, -1],
      [ladderY(1100, FRAME), ladderY(1300, FRAME), LADDER.duct.pitch, 1],
      [ladderY(2800, FRAME), ladderY(3000, FRAME), LADDER.duct.pitch, 1],
    ] as const) {
      const lines = tubeHatch(FRAME, y0, y1, pitch, fall);
      assert.ok(lines.length >= 4, `${lines.length} stripes`);
      for (const [ax, ay, bx, by] of lines) {
        assert.ok(bx > ax, 'left to right');
        assert.ok(Math.abs(by - ay - fall * (bx - ax)) < 1e-9, `45°, falling ${fall}`);
        for (const [x, y] of [
          [ax, ay],
          [bx, by],
        ] as const) {
          assert.ok(outside(FRAME, x, y) <= 1e-6, `${x},${y} is outside the tube`);
          assert.ok(y >= y0 - 1e-9 && y <= y1 + 1e-9, `${y} is outside ${y0} to ${y1}`);
        }
      }
      // Even, by the pitch across the stripes.
      const at = lines.map(([x, y]) => y - fall * x);
      for (let i = 1; i < at.length; i++) {
        assert.ok(Math.abs((at[i]! - at[i - 1]!) / Math.SQRT2 - pitch) < 1e-9);
      }
    }
  });

  it('dash a ring evenly, and run the hairline only between two rings', () => {
    const dashes = ringDashes(8, 3, 2.4);
    assert.equal(dashes.length, 9, "the frames' ring takes nine whole dashes");
    dashes.forEach(([from, till], i) => {
      assert.ok(till > from && till < (dashes[i + 1]?.[0] ?? 2 * Math.PI));
      assert.ok(Math.abs((till - from) / ((2 * Math.PI) / 9) - 3 / 5.4) < 1e-9);
    });
    assert.equal(wayBetween(300, 313), null, "the frames' own two rings touch");
    assert.equal(wayBetween(300, 300), null);
    const [from, to] = wayBetween(300, 500)!;
    assert.ok(from > 300 + 8.5 && to < 500 - 8, `${from} to ${to}`);
    const [up, down] = wayBetween(500, 300)!;
    assert.ok(up > 300 + 8 && down < 500 - 8.5 && up < down, `${up} to ${down}`);
  });
});
