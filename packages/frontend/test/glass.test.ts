/**
 * A pane of the glass, as geometry — docs/style-neon-noir.md "The pane".
 *
 * What the lens and the field are cut from, measured without a browser: the
 * rim band a pane takes (three quarters on a short pane, narrowed so a line of
 * type keeps a field), the outline, its signed distance, and the lens's map,
 * which magnifies about the centre and bends the water outward at the rim;
 * the rim's markup, whose sheen lies on the band alone; and what a menu's pane
 * adds to a console's, a map at half size and the shade round it.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GLASS_INK, HUD_DRESS, PORT_DRESS } from '../src/game/hudDress.ts';
import {
  CAPSULE_RIM,
  LIT_ALPHA,
  lensFilter,
  mapStep,
  rimMarkup,
  shadeMarkup,
} from '../src/game/glassLayer.ts';
import {
  lensMap,
  outlinePath,
  SCOPE_RIM,
  shapeFor,
  signedDistance,
  SMALL_BAND,
} from '../src/game/glassPane.ts';

const SEAGLASS = HUD_DRESS.seaglass.glass!;
const SLATE = HUD_DRESS.slate.glass!;

describe('a pane takes its rim band (style-neon-noir.md "The pane")', () => {
  it('takes the full band on a block and three quarters on a short pane', () => {
    assert.equal(shapeFor(SEAGLASS, 300, 188, 1).band, SEAGLASS.band);
    assert.equal(
      shapeFor(SEAGLASS, 300, 48, 1, { small: true }).band,
      Math.round(SEAGLASS.band * SMALL_BAND)
    );
  });

  it('scales with the UI', () => {
    const at = shapeFor(SLATE, 300, 188, 1.5);
    assert.equal(at.band, SLATE.band * 1.5);
    assert.deepEqual(at.chamfer, [21, 0, 21, 0]);
    assert.equal(at.bend, SLATE.bend * 1.5);
  });

  it('narrows the band until a line of type has a field (§12.5 rule 3)', () => {
    const s = shapeFor(SEAGLASS, 120, 24, 1, { small: true, round: true, type: 12 });
    assert.ok(s.h - 2 * s.band >= 12, `a 24 px capsule leaves ${s.h - 2 * s.band} px`);
  });

  it("gives the scope's disc 4 px more band and 1.2 times the bend, as drawn (#2182)", () => {
    // docs/ui-ux.md §5: the owner took the frames' heavier disc on 21 December
    // 2026, at every UI scale.
    for (const scale of [1, 1.5]) {
      const disc = shapeFor(SEAGLASS, 170, 170, scale, { round: true, scope: true });
      const plain = shapeFor(SEAGLASS, 170, 170, scale, { round: true });
      assert.equal(SCOPE_RIM.band, 4);
      assert.equal(SCOPE_RIM.bend, 1.2);
      assert.equal(disc.band, plain.band + 4 * scale);
      assert.ok(Math.abs(disc.bend - plain.bend * 1.2) < 1e-9);
    }
  });

  it('rounds a capsule whole and cuts no chamfer', () => {
    const s = shapeFor(SLATE, 200, 44, 1, { round: true });
    assert.deepEqual(s.radius, [22, 22, 22, 22]);
    assert.deepEqual(s.chamfer, [0, 0, 0, 0]);
  });
});

describe("a pane's outline", () => {
  const s = shapeFor(SLATE, 300, 188, 1);
  const sd = signedDistance(s);

  it('is one closed path, inset where asked', () => {
    const path = outlinePath(s, s.band);
    assert.match(path, /^M/);
    assert.match(path, /Z$/);
    // The points a path visits: after a move or a line, and an arc's end.
    const xs = [...path.matchAll(/(?:[ML]|0 0 1 )(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [
      +m[1]!,
      +m[2]!,
    ]);
    assert.ok(xs.length >= 8);
    for (const [x, y] of xs) {
      assert.ok(x! >= s.band - 1e-6 && x! <= s.w - s.band + 1e-6, `x ${x} in the field`);
      assert.ok(y! >= s.band - 1e-6 && y! <= s.h - s.band + 1e-6, `y ${y} in the field`);
    }
  });

  it('is the same outline wherever it is laid', () => {
    // A dialog's is cut from the HUD's canvas at the dialog's own place.
    const points = (path: string): number[][] =>
      [...path.matchAll(/(?:[ML]|0 0 1 )(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1]!, +m[2]!]);
    const home = points(outlinePath(s, s.band));
    const away = points(outlinePath(s, s.band, 40, 25));
    assert.equal(away.length, home.length);
    away.forEach(([x, y], i) => {
      assert.ok(Math.abs(x! - home[i]![0]! - 40) < 0.02 && Math.abs(y! - home[i]![1]! - 25) < 0.02);
    });
  });

  it('measures inside as negative and outside as positive', () => {
    assert.ok(sd(150, 94) < -90);
    assert.ok(Math.abs(sd(150, 0)) < 1e-9, 'on the top edge');
    assert.ok(sd(-3, 94) > 0);
    // The chamfer cuts the top-left corner: its tip lies outside the pane.
    assert.ok(sd(1, 1) > 0);
    assert.ok(sd(s.w - 8, 8) < 0, 'inside the top-right corner');
  });
});

describe("the lens's map", () => {
  const s = shapeFor(SEAGLASS, 200, 120, 1);
  const map = lensMap(s);
  const at = (x: number, y: number): [number, number, number, number] => {
    const i = (y * map.width + x) * 4;
    return [map.data[i]!, map.data[i + 1]!, map.data[i + 2]!, map.data[i + 3]!];
  };

  it('covers the pane, opaque, and bends nothing at its centre', () => {
    assert.equal(map.width, 200);
    assert.equal(map.height, 120);
    const [r, g, b, a] = at(99, 59);
    assert.ok(Math.abs(r - 128) <= 1 && Math.abs(g - 128) <= 1, `centre ${r}, ${g}`);
    assert.equal(b, 128);
    assert.equal(a, 255);
  });

  it('magnifies: inside the field it samples nearer the centre', () => {
    // Right of centre, off the bezel, red falls under 128: the water drawn
    // there comes from nearer the middle, which is what magnifies it.
    assert.ok(at(140, 59)[0] < 128);
    assert.ok(at(60, 59)[0] > 128);
  });

  it('bends outward across the rim', () => {
    // On the right rim red is over 128: the water drawn there comes from
    // beyond the pane's edge, so a line of the world bends out across it.
    assert.ok(at(197, 59)[0] > 128 + 64);
    assert.ok(at(2, 59)[0] < 128 - 64);
    assert.ok(at(99, 2)[1] < 128 - 64, 'the top rim reaches up');
  });
});

describe('a menu\'s pane (docs/ui-ux.md §12.5, "The menus\' glass")', () => {
  // As large as Settings is at 1,280 by 720.
  const s = shapeFor(PORT_DRESS.glass, 1240, 610, 1);

  it('is bent by a map of half its size each way, and a console block by a whole one', () => {
    assert.equal(mapStep(s.w, s.h), 2);
    assert.equal(mapStep(420, 188), 1);
    const half = lensMap(s, mapStep(s.w, s.h));
    assert.deepEqual([half.width, half.height], [620, 305]);
  });

  it('is bent the same by it', () => {
    // A texel of the half map stands on the corner four of the whole one meet
    // at, so it is held to their mean. Only inside the outline: across it both
    // maps stop at once, and the pane is clipped to it.
    const whole = lensMap(s);
    const half = lensMap(s, 2);
    const inside = signedDistance(s);
    let worst = 0;
    let read = 0;
    for (let y = 0; y < half.height; y++) {
      for (let x = 0; x < half.width; x++) {
        if (inside(2 * x + 1, 2 * y + 1) > -2) continue;
        for (const channel of [0, 1]) {
          let mean = 0;
          for (const [dx, dy] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ] as const) {
            mean += whole.data[((2 * y + dy) * whole.width + 2 * x + dx) * 4 + channel]! / 4;
          }
          worst = Math.max(worst, Math.abs(mean - half.data[(y * half.width + x) * 4 + channel]!));
        }
        read++;
      }
    }
    assert.ok(read > 180_000, `read ${read} texels`);
    // A level is a px of bend, near enough: the scale is 240 over 255.
    assert.ok(worst <= 2, `the half map is ${worst} levels off at its worst`);
  });

  it('is shaded round and not under (rule 1)', () => {
    const markup = shadeMarkup(s);
    assert.match(markup, /fill-rule="evenodd"/);
    const d = / d="([^"]*)"/.exec(markup)![1]!;
    assert.ok(d.endsWith(` ${outlinePath(s)}`), "the pane's own outline is a hole in it");
    // It reaches past any window from wherever the pane stands in one.
    const [, x, y] = /^M(-?\d+),(-?\d+)/.exec(d)!;
    assert.ok(Number(x) <= -7680 && Number(y) <= -4320, 'over an 8K window');
  });
});

describe('the bend (style-neon-noir.md "The pane")', () => {
  it("reads the water once a pane, at its navy's own bend (#2264)", () => {
    // The filter runs under every pane, every frame: three reads, for a fringe
    // of colour, held a match to 20 frames a second on the GTX 1070.
    for (const spec of [SLATE, SEAGLASS]) {
      const s = shapeFor(spec, 300, 188, 1);
      const markup = lensFilter('g', s, 'data:,');
      const reads = [...markup.matchAll(/<feDisplacementMap [^>]*scale="([\d.]+)"/g)];
      assert.equal(reads.length, 1, 'one read');
      assert.equal(Number(reads[0]![1]), spec.bend);
      const steps = [...markup.matchAll(/<fe(\w+)/g)].map((m) => m[1]);
      assert.deepEqual(steps, ['Image', 'DisplacementMap'], 'and nothing after it');
    }
  });
});

describe('the rim (style-neon-noir.md "The pane")', () => {
  const rgb = (c: number): string => `rgba(${(c >> 16) & 0xff},${(c >> 8) & 0xff},${c & 0xff},`;
  const s = shapeFor(SEAGLASS, 300, 188, 1);

  it('lays the sheen on the band and never over the field (#2182)', () => {
    const markup = rimMarkup('g', s, SEAGLASS, {});
    const sheen = [...markup.matchAll(/<path d="([^"]*)"([^>]*)fill="url\(#g-sheen\)"/g)];
    assert.equal(sheen.length, 1, 'one sheen');
    const [, d, attrs] = sheen[0]!;
    // The outline less the field, filled even-odd: the band's ring alone.
    assert.equal(d, `${outlinePath(s)} ${outlinePath(s, s.band)}`);
    assert.match(attrs!, /fill-rule="evenodd"/);
  });

  it('rims a capsule in its own colour, and lights only a lit one in asks', () => {
    const plain = rimMarkup('g', s, SEAGLASS, { round: true });
    assert.ok(plain.includes(rgb(SEAGLASS.rim)), "the navy's rim by default");
    assert.ok(!plain.includes(rgb(GLASS_INK.asks)), 'an unlit pane is not lit');
    const hint = rimMarkup('g', s, SEAGLASS, { round: true, rimInk: CAPSULE_RIM.hint, lit: true });
    assert.ok(hint.includes(rgb(CAPSULE_RIM.hint)), "the capsule's rim");
    assert.ok(!hint.includes(rgb(SEAGLASS.rim)), "and none of the navy's");
    assert.ok(hint.includes(`${rgb(GLASS_INK.asks)}${LIT_ALPHA})`), 'filled faintly in asks');
    assert.match(hint, /filter="url\(#g-halo\)"/, 'its line haloed');
  });
});
