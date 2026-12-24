/**
 * What a navy's sheet of coats is mixed into (docs/art-direction.md, "The Consortium's
 * coats"; #2296). What that section promises: the light a plate keeps multiplies all that is on
 * it; paint lies only on a finish that is painted and holds only where the sheet says; a number is
 * paint on every finish, and stands on black where the plate is pale; rust is the sheet's and a
 * chip's lip; no hue is on a hull but the navy's two inks; and from playing height the pale plate,
 * the black one and the paint are three tones and not one. And the texture says how much light a
 * number's paint gives, which a hull's own lamps throw on it (#2309). The runner draws nothing, so
 * what is held is the arithmetic, and the shipped sheet read off its file. Who wears a mix is
 * trimSheet.test.ts's, and what the program does with the paint is modelLighting.test.ts's.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Faction, TRIM_SHEET } from '@echoes/shared';
import { decodeRgb } from '../../../tools/hull-models/png.mjs';
import {
  barePlate,
  coatInks,
  layBare,
  mixCoats,
  paintFloor,
  paintLight,
} from '../src/game/coats.ts';
import { byteLight, linearLuminance } from '../src/game/claddingInk.ts';
import { NAVY_COATS } from '../src/game/navyCoats.generated.ts';
import { PALETTES, PALETTE_NAMES } from '../src/game/palette.ts';

const COATS = TRIM_SHEET.COATS.bathyarch;
const {
  iron_grey: STEEL,
  hull_black: BLACK,
  oxide_rust: OXIDE,
  hazard_amber: PAINTED,
} = COATS.FINISH;
const INKS = coatInks(PALETTES.standard.faction[Faction.Bathyarch]);

const light = (c) => linearLuminance(...c);
const near = (a, b, by, what) =>
  assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(4)}, not ${b.toFixed(4)}`);

/** One texel of a sheet, `[light kept, rusted, worn]` in shares, as a finish's four bytes. */
function texel(finish, [kept, rusted, worn], { figures = false, inks = INKS } = {}) {
  const pixels = Uint8Array.of(...[kept, rusted, worn].map((share) => Math.round(255 * share)));
  return mixCoats(
    { width: 1, height: 1, figuresFrom: figures ? 0 : 1, pixels, stride: 3 },
    COATS,
    finish,
    inks
  );
}

/** The same as a finish wears it, in linear light. */
function wears(finish, shares, at) {
  const out = texel(finish, shares, at);
  return [byteLight(out[0]), byteLight(out[1]), byteLight(out[2])];
}

describe('a finish mixed from a sheet of coats', () => {
  it('is its bare plate at its own level, and all of it dims by the light the plate keeps', () => {
    for (const [name, finish] of Object.entries(COATS.FINISH)) {
      const bare = barePlate(finish, INKS);
      near(light(bare), finish.LEVEL, 1e-9, name);
      for (const kept of [1, 0.6, 0.2]) {
        const got = wears({ ...finish, PAINTED: false }, [kept, 0, 0]);
        got.forEach((c, i) => near(c, bare[i] * kept, 0.004, `${name} at ${kept}`));
      }
      assert.deepEqual(wears(finish, [0, 1, 0]), [0, 0, 0], `${name} in the dark`);
    }
  });

  it('wears paint where it is painted and the paint holds, and steel where it has worn off', () => {
    const [held, gone] = [wears(PAINTED, [1, 0, 0]), wears(PAINTED, [1, 0, 1])];
    near(light(held), COATS.PAINT, 0.004, 'fresh paint');
    barePlate(PAINTED, INKS).forEach((c, i) => near(gone[i], c, 0.004, 'a chip'));
    // The other three are never painted, whatever the sheet says of paint.
    for (const finish of [STEEL, BLACK, OXIDE])
      assert.deepEqual(wears(finish, [1, 0, 0]), wears(finish, [1, 0, 1]));
  });

  it('is painted in the figures whatever the finish, on black where the plate is pale', () => {
    const at = { figures: true };
    const paint = wears(PAINTED, [1, 0, 0]);
    for (const [name, finish] of Object.entries(COATS.FINISH)) {
      assert.deepEqual(wears(finish, [1, 0, 0], at), paint, `${name}: the figure`);
      const round = wears(finish, [1, 0, 1], at);
      const cell = light(round);
      assert.equal(finish.PANELLED, name === 'iron_grey');
      // The black plate's own tone, so a number that runs on to a pale patch shows no square there.
      if (finish.PANELLED) assert.deepEqual(round, wears(BLACK, [1, 0, 1], at));
      near(cell, (finish.PANELLED ? BLACK : finish).LEVEL, 0.004, `${name}: round it`);
      // Read at a glance: the figure is three times what it stands on, bar on worn yellow gear,
      // which no number is stencilled on.
      if (!finish.PAINTED) assert.ok(light(paint) > 3 * cell, `${name}: ${cell}`);
    }
  });

  it("holds a number's paint apart, so that taking it off leaves the plate and the rust (#2309)", () => {
    const paint = paintLight(COATS, INKS);
    near(light(paint), COATS.PAINT, 1e-9, 'fresh paint');
    const rusty = wears(PAINTED, [1, 1, 1]);
    for (const [name, finish] of Object.entries(COATS.FINISH))
      for (const [kept, rusted, worn] of [
        [1, 0, 0],
        [1, 0, 1],
        [0.6, 0, 0.4],
        [0.8, 0.5, 0.2],
        [1, 1, 0],
      ]) {
        const what = `${name} ${JSON.stringify({ kept, rusted, worn })}`;
        const shares = [kept, rusted, worn];
        if (finish.PAINTED) {
          assert.equal(texel(finish, shares)[3], 255, `${what}: gear dims whole`);
          continue;
        }
        assert.equal(texel(finish, shares)[3], 0, `${what}: a plate dims with the lamps`);
        const at = { figures: true };
        const given = texel(finish, shares, at)[3] / 255;
        const holds = 1 - worn;
        const rust = Math.max(rusted * finish.RUST, COATS.LIP * 4 * holds * (1 - holds));
        near(given, kept * holds * (1 - rust), 0.004, `${what}: the paint's light`);
        // What is left is as if the figure had never been painted, under the same rust.
        const plate = barePlate(finish.PANELLED ? BLACK : finish, INKS);
        wears(finish, shares, at).forEach((c, i) =>
          near(
            c - given * paint[i],
            kept * (plate[i] * worn * (1 - rust) + rusty[i] * rust),
            0.006,
            `${what}: the plate left`
          )
        );
      }
  });

  it('keeps the paint, with every lamp out, level with the black plate and no darker (#2309)', () => {
    near(paintFloor(COATS) * COATS.PAINT, BLACK.LEVEL, 1e-9, 'the paint in the dark');
    assert.ok(paintFloor(COATS) > 0 && paintFloor(COATS) < 1);
  });

  it('rusts by the share the sheet gives, times its own, and along the lip of a chip', () => {
    for (const [name, finish] of Object.entries(COATS.FINISH)) {
      const whole = light(wears(finish, [1, 1, 1]));
      near(whole, finish.LEVEL + (COATS.RUST - finish.LEVEL) * finish.RUST, 0.004, name);
      const [none, half] = [0, 0.5].map((share) => light(wears(finish, [1, share, 1])));
      near(half, (none + whole) / 2, 0.004, `${name}, half rusted`);
    }
    // Half worn, paint is lifting: rust stands there that the sheet gives no share of.
    const lip = wears(PAINTED, [1, 0, 0.5]);
    const flat = wears(PAINTED, [1, 0, 0]).map((c, i) => (c + barePlate(PAINTED, INKS)[i]) / 2);
    const rust = wears(PAINTED, [1, 1, 0]);
    near(lip[0] - flat[0], COATS.LIP * (rust[0] - flat[0]), 0.006, 'the lip');
  });

  it('holds no hue but the two inks its palette gives the navy (gate 4)', () => {
    for (const name of PALETTE_NAMES) {
      const inks = coatInks(PALETTES[name].faction[Faction.Bathyarch]);
      const hue = ([r, g, b]) => {
        const y = light([r, g, b]);
        return [r / y - 1, g / y - 1, b / y - 1];
      };
      const [ink, rust] = [hue(inks.ink), hue(inks.rust)];
      for (const finish of Object.values(COATS.FINISH))
        for (const kept of [1, 0.7])
          for (const rusted of [0, 0.4, 1])
            for (const worn of [0, 0.3, 1])
              for (const figures of [false, true]) {
                const got = wears(finish, [kept, rusted, worn], { figures, inks });
                const y = light(got);
                // How much of each ink it holds, off red and blue; green has to follow.
                const [r, g, b] = hue(got);
                const det = ink[0] * rust[2] - ink[2] * rust[0];
                const [a, c] =
                  Math.abs(det) > 1e-6
                    ? [(r * rust[2] - b * rust[0]) / det, (ink[0] * b - ink[2] * r) / det]
                    : [r / ink[0], 0];
                const slack = 0.006 / y;
                const what = `${name} ${JSON.stringify({ kept, rusted, worn, figures })}`;
                near(g, a * ink[1] + c * rust[1], slack, `${what}: a hue of its own`);
                if (det === 0) near(b, a * ink[2], slack, `${what}: a hue of its own`);
              }
    }
  });

  it("weighs the same in every palette: an eye's own inks move the hue and no level", () => {
    for (const name of PALETTE_NAMES) {
      const inks = coatInks(PALETTES[name].faction[Faction.Bathyarch]);
      for (const [finish, made] of Object.entries(COATS.FINISH))
        for (const texel of [
          [1, 0, 0],
          [1, 0, 1],
          [1, 1, 1],
          [0.6, 0.5, 0.2],
        ])
          near(light(wears(made, texel, { inks })), light(wears(made, texel)), 0.004, `${name} ${finish}`); // prettier-ignore
    }
  });

  it('writes the texture it is handed, from three bytes a texel or from four', () => {
    const three = Uint8Array.of(255, 0, 0, 200, 90, 128, 80, 255, 255, 255, 0, 0);
    const four = Uint8Array.of(255, 0, 0, 255, 200, 90, 128, 255, 80, 255, 255, 255, 255, 0, 0, 255); // prettier-ignore
    const sheet = { width: 1, height: 4, figuresFrom: 3 };
    const kept = new Uint8Array(16);
    const a = mixCoats({ ...sheet, pixels: three, stride: 3 }, COATS, STEEL, INKS, kept);
    assert.equal(a, kept, 'a texture on the GPU lost its buffer');
    assert.deepEqual(mixCoats({ ...sheet, pixels: four, stride: 4 }, COATS, STEEL, INKS), a);
    // Before its sheet is read, the finish is its bare plate and not black.
    const before = new Uint8Array(16);
    layBare(STEEL, INKS, before);
    assert.deepEqual([...before.subarray(0, 4)], [...before.subarray(12, 16)]);
    near(byteLight(before[1]), barePlate(STEEL, INKS)[1], 0.004, 'the plate before its sheet');
    assert.equal(before[3], 0, 'a plate is paint until its sheet is read');
    layBare(PAINTED, INKS, before);
    assert.equal(before[3], 255, 'the gear is not');
  });
});

describe('the Consortium under the sheet it ships', () => {
  const { width, height, pixels } = decodeRgb(
    readFileSync(new URL('../src/assets/trim/bathyarch.png', import.meta.url))
  );
  const { figuresFrom } = NAVY_COATS.bathyarch;
  /** A finish's mean colour over its plate, what a hull far off is, and the lightest of it. */
  const tone = (finish) => {
    const out = mixCoats({ width, height, figuresFrom, pixels, stride: 3 }, COATS, finish, INKS);
    const sum = [0, 0, 0];
    let most = 0;
    for (let i = 0; i < figuresFrom * width; i++) {
      const texel = [0, 1, 2].map((c) => byteLight(out[4 * i + c]));
      texel.forEach((c, k) => (sum[k] = sum[k] + c));
      most = Math.max(most, light(texel));
    }
    const mean = sum.map((c) => c / (figuresFrom * width));
    return { mean, level: light(mean), most };
  };
  const [steel, black, oxide, paint] = [STEEL, BLACK, OXIDE, PAINTED].map(tone);

  it('is as large as the client was told', () => {
    assert.deepEqual([width, height], [NAVY_COATS.bathyarch.width, NAVY_COATS.bathyarch.height]);
  });

  it('parts its plates by light and its paint by hue, from where a plate is one pixel', () => {
    // The cause #2296 names: every finish stood at one brown, so a hull was one lump.
    assert.ok(steel.level > 2 * black.level, `${steel.level} against ${black.level}`);
    assert.ok(steel.level > 1.8 * oxide.level, `${steel.level} against ${oxide.level}`);
    const warm = ({ mean: [r, , b] }) => r / b;
    assert.ok(warm(oxide) > 1.5 * warm(black), `${warm(oxide)} against ${warm(black)}`);
    assert.ok(warm(paint) > 2 * warm(steel), `${warm(paint)} against ${warm(steel)}`);
  });

  it('draws no plate over fresh paint, and no paint over its own level', () => {
    for (const { most } of [steel, black, oxide, paint])
      assert.ok(most <= COATS.PAINT + 0.004, `${most}`);
  });
});
