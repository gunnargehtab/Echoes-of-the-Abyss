/**
 * The water as a medium at the High graphics quality
 * (docs/art-direction.md, "Reading the Water": "the ramp's brightness stands
 * and its one blue is released"; docs/style-neon-noir.md "World light", the
 * water hues; #1801).
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ShaderChunk } from 'three';
import { Biome, DEPTH, HIGH_GRAPHICS, MODEL_LIGHTING } from '@echoes/shared';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import { BIOME_COLOR, FACTION_PALETTE, UI, WATER_HUE } from '../src/game/palette.ts';
import { WATER_RAMP_DEPTHS_M, waterLuminanceAt } from '../src/game/water.ts';
import {
  highShownGrey,
  highShownGreyInverse,
  repaintWaterHue,
  WATER_CURVE_EXPOSURE,
  WATER_LIGHT_STOPS,
  WATER_MEDIUM_GLSL,
  waterHueTexture,
  waterLightAt,
} from '../src/game/waterMedium.ts';
import { highDisplayLinear } from './support/highDisplay.ts';

const decode = (byte: number): number => {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const linear = (hex: number): [number, number, number] => [
  decode((hex >> 16) & 0xff),
  decode((hex >> 8) & 0xff),
  decode(hex & 0xff),
];
const luminance = ([r, g, b]: readonly number[]): number => 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
const encode = (l: number): number =>
  Math.round(255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055));
/** Hue in degrees, of a linear colour. */
const hue = ([r, g, b]: readonly number[]): number => {
  const max = Math.max(r!, g!, b!);
  const min = Math.min(r!, g!, b!);
  const d = max - min;
  const h = max === r ? ((g! - b!) / d) % 6 : max === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4;
  return (h * 60 + 360) % 360;
};
const BIOMES = Object.keys(BIOME_COLOR).map(Number) as Biome[];

describe('the water’s hue at High (#1801)', () => {
  it('is each biome fill’s own hue, at one luminance, a fifth of its chroma eased out', () => {
    // style-neon-noir.md "World light", the water hues: "the biome fill's own
    // hue at one luminance, linear 0.05, with a fifth of its chroma eased out".
    for (const biome of BIOMES) {
      const fill = linear(BIOME_COLOR[biome]);
      const y = luminance(fill);
      const want = fill.map((c) => encode(0.05 + ((c * 0.05) / y - 0.05) * 0.8));
      const token = WATER_HUE[biome];
      const got = [(token >> 16) & 0xff, (token >> 8) & 0xff, token & 0xff];
      got.forEach((byte, k) =>
        assert.ok(Math.abs(byte - want[k]!) <= 1, `${Biome[biome]}: ${got} for ${want}`)
      );
      assert.ok(
        Math.abs(luminance(linear(token)) - 0.05) < 0.002,
        `${Biome[biome]}: one luminance`
      );
      // Eased toward its own grey, a colour keeps its hue: the token's is the
      // fill's, to within what eight bits a channel leave of a dark fill.
      const turn = Math.abs(hue(linear(token)) - hue(fill));
      assert.ok(Math.min(turn, 360 - turn) < 12, `${Biome[biome]}: hue turned ${turn.toFixed(1)}°`);
    }
  });

  it('is no faction’s hue and no interface hue (limit 3, rule 5)', () => {
    // Not one of the neons: every water token is far less saturated than any
    // faction primary or the interface accent.
    const saturation = (c: readonly number[]) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
    const neons = [...Object.values(FACTION_PALETTE).map((f) => f.primary), UI.accent];
    const quietest = Math.min(...neons.map((hex) => saturation(linear(hex))));
    for (const biome of BIOMES) {
      assert.ok(
        saturation(linear(WATER_HUE[biome])) < quietest,
        `${Biome[biome]} is quieter than every neon`
      );
    }
  });

  it('paints one texel a cell with its biome’s token, and repaints after a ground delta', () => {
    const terrain: TerrainPayload = {
      cols: 2,
      rows: 1,
      cellM: 250,
      biomes: [Biome.KelpForest, Biome.CoralRuins],
      floor: [1000, 600],
      ceiling: [0, 0],
    };
    const texture = waterHueTexture(terrain);
    const data = texture.image.data as Uint8Array;
    const texel = (i: number) => (data[i * 4]! << 16) | (data[i * 4 + 1]! << 8) | data[i * 4 + 2]!;
    assert.equal(texture.image.width, 2);
    assert.equal(texel(0), WATER_HUE[Biome.KelpForest]);
    assert.equal(texel(1), WATER_HUE[Biome.CoralRuins]);
    assert.equal(texture.flipY, false, 'row 0 is the north edge, as the skin’s is');
    const version = texture.version;
    terrain.biomes[1] = Biome.ThermalVein;
    repaintWaterHue(texture, terrain);
    assert.equal(texel(1), WATER_HUE[Biome.ThermalVein]);
    assert.ok(texture.version > version, 'and is uploaded again');
  });
});

/**
 * `echoesWaterHue` as the composite runs it, off its own text: the GLSL's lines
 * turned to JavaScript over arrays, so what is held is the program and not a
 * copy of it. Its divisions are the only operators a vector takes there.
 */
function drawnHue(terrain: TerrainPayload): (xM: number, zM: number) => number[] {
  const body = /vec3 echoesWaterHue\([^)]*\) \{\n([\s\S]*?)\n\}/.exec(WATER_MEDIUM_GLSL)?.[1];
  assert.ok(body, 'the medium lost echoesWaterHue');
  const js = body
    .replace(/\bvec[23] (\w+) =/g, 'let $1 =')
    .replace(/return (\w+) \/ (.+);/g, 'return div( $1, $2 );')
    .replace(/(\w+) \/ (\w+)/g, 'div( $1, $2 )');
  type Value = number | number[];
  const at = (v: Value, k: number): number => (typeof v === 'number' ? v : v[k % v.length]!);
  const each = (v: number[], f: (c: number, k: number) => number) => v.map(f);
  const data = waterHueTexture(terrain).image.data as Uint8Array;
  const { cols, rows, cellM } = terrain;
  const texelAt = (i: number, j: number, k: number) =>
    decode(
      data[
        (Math.min(rows - 1, Math.max(0, j)) * cols + Math.min(cols - 1, Math.max(0, i))) * 4 + k
      ]!
    );
  const scope = {
    vec2: (...v: number[]) => v,
    vec3: (...v: number[]) => v,
    div: (a: number[], b: Value) => each(a, (c, k) => c / at(b, k)),
    clamp: (v: number[], lo: Value, hi: Value) =>
      each(v, (c, k) => Math.min(at(hi, k), Math.max(at(lo, k), c))),
    distance: (a: number[], b: number[]) => Math.hypot(...each(a, (c, k) => c - b[k]!)),
    smoothstep: (lo: number, hi: number, v: number) => {
      const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
      return t * t * (3 - 2 * t);
    },
    mix: (a: number[], b: number[], t: number) => each(a, (c, k) => c + (b[k]! - c) * t),
    dot: (a: number[], b: number[]) => a.reduce((sum, c, k) => sum + c * b[k]!, 0),
    max: Math.max,
    // Filtered and clamped, as `waterHueTexture` sets the sampler.
    texture2D: (_: null, uv: number[]) => {
      const x = uv[0]! * cols - 0.5;
      const y = uv[1]! * rows - 0.5;
      const [i, j] = [Math.floor(x), Math.floor(y)];
      const [fx, fy] = [x - i, y - j];
      const rgb = [0, 1, 2].map(
        (k) =>
          (texelAt(i, j, k) * (1 - fx) + texelAt(i + 1, j, k) * fx) * (1 - fy) +
          (texelAt(i, j + 1, k) * (1 - fx) + texelAt(i + 1, j + 1, k) * fx) * fy
      );
      return Object.assign(rgb, { rgb });
    },
    tWaterHue: null,
    uWaterMapM: [cols * cellM, rows * cellM],
  };
  const run = new Function(...Object.keys(scope), 'xz', js) as (...args: unknown[]) => number[];
  return (xM, zM) => run(...Object.values(scope), [xM, zM]);
}

describe('the water’s hue past the map’s edge at High (#2267)', () => {
  // The Ventfront Divide's west edge in little: vents between two kelp beds,
  // and the edges of every other biome round them.
  const cellM = 250;
  const terrain: TerrainPayload = {
    cols: 4,
    rows: 4,
    cellM,
    biomes: [
      [Biome.KelpForest, Biome.CoralRuins, Biome.AbyssalTrench, Biome.ResonanceField],
      [Biome.ThermalVein, Biome.OpenWater, Biome.OpenWater, Biome.KelpForest],
      [Biome.ThermalVein, Biome.OpenWater, Biome.OpenWater, Biome.ThermalVein],
      [Biome.KelpForest, Biome.ThermalVein, Biome.ResonanceField, Biome.CoralRuins],
    ].flat(),
    floor: new Array<number>(16).fill(1000),
    ceiling: new Array<number>(16).fill(0),
  };
  const sizeM = 4 * cellM;
  const { EDGE_M } = HIGH_GRAPHICS.WATER;
  const drawn = drawnHue(terrain);
  /** A biome's water as the composite wears it: its token at unit luminance. */
  const water = (biome: Biome) => {
    const token = linear(WATER_HUE[biome]);
    return token.map((c) => c / luminance(token));
  };
  const apart = (a: readonly number[], b: readonly number[]) =>
    Math.max(...a.map((c, k) => Math.abs(c - b[k]!)));
  /** Points round the map `pastM` out from it: off each edge every 50 m, and off each corner. */
  const round = (pastM: number): [number, number][] => {
    const at: [number, number][] = [];
    for (let m = 0; m <= sizeM; m += 50) {
      at.push([-pastM, m], [sizeM + pastM, m], [m, -pastM], [m, sizeM + pastM]);
    }
    const d = pastM * Math.SQRT1_2;
    at.push([-d, -d], [sizeM + d, -d], [-d, sizeM + d], [sizeM + d, sizeM + d]);
    return at;
  };

  it('is each cell’s own on the map, its outermost cells too', () => {
    for (let i = 0; i < 16; i++) {
      const [xM, zM] = [((i % 4) + 0.5) * cellM, (Math.floor(i / 4) + 0.5) * cellM];
      const biome = terrain.biomes[i] as Biome;
      assert.ok(apart(drawn(xM, zM), water(biome)) < 1e-9, `${Biome[biome]} at ${xM}, ${zM}`);
    }
  });

  it('is open water’s past every edge, from the ease’s end out', () => {
    // art-direction.md, "The water is a medium": the water outside the map is
    // open water. Held to the last cell's, it ran on as stripes to the horizon.
    const open = water(Biome.OpenWater);
    for (const pastM of [EDGE_M, EDGE_M * 2, 20_000]) {
      for (const [xM, zM] of round(pastM)) {
        const got = drawn(xM, zM);
        assert.ok(apart(got, open) < 1e-3, `${pastM} m out at ${xM}, ${zM}: ${got}`);
      }
    }
  });

  it('eases there from the edge’s own, with no step on the edge', () => {
    const open = water(Biome.OpenWater);
    for (const [k, [xM, zM]] of round(0).entries()) {
      const edge = drawn(xM, zM);
      let last = apart(edge, open);
      for (let pastM = 10; pastM <= EDGE_M; pastM += 10) {
        const off = apart(drawn(...round(pastM)[k]!), open);
        assert.ok(off <= last + 1e-9, `${pastM} m out from ${xM}, ${zM} it turns back`);
        // The steepest a smoothstep climbs is 1.5 over its width.
        assert.ok(last - off < (1.6 * 10 * apart(edge, open)) / EDGE_M + 1e-9, 'a step');
        last = off;
      }
    }
  });
});

describe('the water’s brightness at High (#1801)', () => {
  it('stands: through the grade and the curve, each stop shows the Low ramp’s own luminance', () => {
    // art-direction.md "Reading the Water": "At the High graphics quality the
    // ramp's brightness stands". The composite adds the water's light before
    // its grade and the tone curve, so each stop is the level the two bring
    // back to it: held to what the GPU runs (support/highDisplay.ts), on a
    // grey. The hues are the next test's.
    assert.equal(WATER_CURVE_EXPOSURE, HIGH_GRAPHICS.EXPOSURE * MODEL_LIGHTING.EXPOSURE);
    assert.deepEqual(
      WATER_LIGHT_STOPS.map((stop) => stop.depthM),
      [...WATER_RAMP_DEPTHS_M]
    );
    for (const { depthM, light } of WATER_LIGHT_STOPS) {
      const [r, g, b] = highDisplayLinear([light, light, light]);
      const shown = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const ramp = waterLuminanceAt(depthM);
      assert.ok(
        Math.abs(shown - ramp) < 1e-6,
        `${depthM} m shows ${shown.toFixed(5)} for ${ramp.toFixed(5)}`
      );
      assert.ok(Math.abs(waterLightAt(depthM) - light) < 1e-9);
    }
  });

  it('shows each biome’s water within two points of the ramp, whatever its hue', () => {
    // The hue is drawn at unit luminance, and the grade and the curve are not
    // linear, so a hue lands a little off the grey: under two points of 255.
    const encode = (l: number) =>
      l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
    for (const token of Object.values(WATER_HUE)) {
      const hue = linear(token);
      const unit = 0.2126 * hue[0] + 0.7152 * hue[1] + 0.0722 * hue[2];
      for (const { depthM, light } of WATER_LIGHT_STOPS) {
        const [r, g, b] = highDisplayLinear(hue.map((c) => (c / unit) * light));
        const shown = encode(0.2126 * r + 0.7152 * g + 0.0722 * b);
        const ramp = encode(waterLuminanceAt(depthM));
        assert.ok(
          Math.abs(shown - ramp) * 255 < 2,
          `${token.toString(16)} at ${depthM} m: ${(shown * 255).toFixed(1)} for ${(ramp * 255).toFixed(1)}`
        );
      }
    }
  });

  it('still darkens with depth, all the way down', () => {
    let last = Infinity;
    for (let depthM = 0; depthM <= DEPTH.MAX_M; depthM += 50) {
      const light = waterLightAt(depthM);
      assert.ok(light <= last + 1e-12, `${depthM} m is no brighter than the water above it`);
      last = light;
    }
    assert.ok(waterLightAt(0) > waterLightAt(DEPTH.MAX_M) * 2, 'the Lid is the bright end');
  });

  it('inverts the grade and the curve the composite runs on a grey', () => {
    for (const display of [0.001, 0.01, 0.1, 0.5]) {
      assert.ok(Math.abs(highShownGrey(highShownGreyInverse(display)) - display) < 1e-9);
    }
    // The source's own copy of the chain against the one written out for the
    // tests (support/highDisplay.ts): one luminance, at every level.
    for (const light of [0.002, 0.02, 0.18, 1, 4]) {
      const [r, g, b] = highDisplayLinear([light, light, light]);
      assert.ok(Math.abs(highShownGrey(light) - (0.2126 * r + 0.7152 * g + 0.0722 * b)) < 1e-12);
    }
    // three's ACESFilmicToneMapping at exposure 1 scales by 1 / 0.6 first, so
    // with no grade a mid grey of 0.18 lands at 0.2131. The grade's powers
    // take it under that.
    const { POWER } = HIGH_GRAPHICS.GRADE;
    assert.ok(Math.max(...POWER) > 1 && highShownGrey(0.18) < 0.2131, String(highShownGrey(0.18)));
    // Both copies and three's own chunk, which is what the GPU runs, carry
    // one set of constants: the exposure's divisor, the fit and the two
    // matrices. Read as numbers from each source's code, its comments
    // stripped, since three pads its literals and the copies do not. Their
    // sizes only: a sign or a constant's place in a matrix is not read here,
    // and the loop above holds the two copies to one output.
    const numbers = (text: string) =>
      new Set((text.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').match(/\d+\.\d+/g) ?? []).map(Number));
    const sources = {
      'three’s ACES chunk': numbers(ShaderChunk.tonemapping_pars_fragment),
      'waterMedium.ts': numbers(
        readFileSync(new URL('../src/game/waterMedium.ts', import.meta.url), 'utf8')
      ),
      'support/highDisplay.ts': numbers(
        readFileSync(new URL('./support/highDisplay.ts', import.meta.url), 'utf8')
      ),
    };
    const ACES = [
      0.6, 0.0245786, 0.000090537, 0.983729, 0.432951, 0.238081, 0.59719, 0.35458, 0.04823, 0.076,
      0.90834, 0.01566, 0.0284, 0.13383, 0.83777, 1.60475, 0.53108, 0.07367, 0.10208, 1.10813,
      0.00605, 0.00327, 0.07276, 1.07602,
    ];
    for (const [name, has] of Object.entries(sources)) {
      for (const constant of ACES) assert.ok(has.has(constant), `${name} has no ${constant}`);
    }
  });

  it('hands the composite those levels and the hue at unit luminance', () => {
    for (const { light } of WATER_LIGHT_STOPS) {
      assert.ok(WATER_MEDIUM_GLSL.includes(light.toFixed(6)));
    }
    assert.ok(WATER_MEDIUM_GLSL.includes('float echoesWaterLight( const in float depthM )'));
    assert.ok(WATER_MEDIUM_GLSL.includes('dot( hue, vec3( 0.2126, 0.7152, 0.0722 ) )'));
  });
});
