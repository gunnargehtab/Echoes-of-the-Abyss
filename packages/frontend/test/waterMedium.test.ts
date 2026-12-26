/**
 * The water as a medium at the High graphics quality
 * (docs/art-direction.md, "Reading the Water": "the ramp's brightness stands
 * and its one blue is released"; docs/style-neon-noir.md "World light", the
 * water hues; #1801).
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  DoubleSide,
  PerspectiveCamera,
  ShaderChunk,
  Vector3,
  Vector4,
  type ShaderMaterial,
} from 'three';
import { Biome, DEPTH, DEPTH_VISUAL_M_PER_M, HIGH_GRAPHICS, MODEL_LIGHTING } from '@echoes/shared';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import { HighFrame, OPEN_WATER_ALPHA, openWaterSurface } from '../src/game/highFrame.ts';
import { BIOME_COLOR, FACTION_PALETTE, UI, WATER_HUE } from '../src/game/palette.ts';
import { WATER_RAMP_DEPTHS_M, waterLuminanceAt, waterReachM } from '../src/game/water.ts';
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
import { glslProgram, type GlslSampler } from './support/glslRun.ts';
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

/** The map's hue texture as the composite samples it: filtered and clamped, as `waterHueTexture` sets it. */
function hueMap(terrain: TerrainPayload): GlslSampler {
  const data = waterHueTexture(terrain).image.data as Uint8Array;
  const { cols, rows } = terrain;
  const texelAt = (i: number, j: number, k: number) =>
    decode(
      data[
        (Math.min(rows - 1, Math.max(0, j)) * cols + Math.min(cols - 1, Math.max(0, i))) * 4 + k
      ]!
    );
  return (uv) => {
    const x = uv[0]! * cols - 0.5;
    const y = uv[1]! * rows - 0.5;
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [fx, fy] = [x - i, y - j];
    const rgb = [0, 1, 2].map(
      (k) =>
        (texelAt(i, j, k) * (1 - fx) + texelAt(i + 1, j, k) * fx) * (1 - fy) +
        (texelAt(i, j + 1, k) * (1 - fx) + texelAt(i + 1, j + 1, k) * fx) * fy
    );
    return [...rgb, 1];
  };
}
const mapM = ({ cols, rows, cellM }: TerrainPayload): number[] => [cols * cellM, rows * cellM];

/** A biome's water as the composite wears it: its token at unit luminance. */
const water = (biome: Biome): number[] => {
  const token = linear(WATER_HUE[biome]);
  return token.map((c) => c / luminance(token));
};
const apart = (a: readonly number[], b: readonly number[]): number =>
  Math.max(...a.map((c, k) => Math.abs(c - b[k]!)));

/** `echoesWaterHue` as the composite runs it, off its own text (support/glslRun.ts). */
function drawnHue(terrain: TerrainPayload): (xM: number, zM: number) => number[] {
  const { call } = glslProgram(WATER_MEDIUM_GLSL)({
    tWaterHue: hueMap(terrain),
    uWaterMapM: mapM(terrain),
  });
  return (xM, zM) => call.echoesWaterHue!([xM, zM]) as number[];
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

/**
 * The light the High composite finds in a pixel, by its own text and off its
 * own frame: the world's, and what the water adds to it. The pixel is the
 * middle of a view down the line `ray`. The world pass left `left` in its
 * alpha, and the depth of a surface `atM` along the line, or of none.
 */
function pixelLight(terrain: TerrainPayload, reachM: number) {
  const { fragmentShader } = (new HighFrame() as unknown as { material: ShaderMaterial }).material;
  const program = glslProgram(fragmentShader.slice(0, fragmentShader.indexOf('void main() {')));
  const tWaterHue = hueMap(terrain);
  const camera = new PerspectiveCamera(45, 16 / 9, 1, 60_000);
  return (eye: Vector3, ray: Vector3, left: number, atM?: number) => {
    camera.position.copy(eye);
    camera.lookAt(eye.clone().add(ray));
    camera.updateMatrixWorld();
    const unproject = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
    const at = eye.clone().addScaledVector(ray, atM ?? 0);
    const { call, out } = program({
      tWorld: () => [0, 0, 0, left],
      tDepth: () => [atM === undefined ? 1 : at.project(camera).z * 0.5 + 0.5, 0, 0, 1],
      tScatter: () => [0, 0, 0, 1],
      tOcclusion: () => [1, 1, 1, 1],
      uOcclusionTexel: [0, 0],
      uInvViewProj: unproject.elements,
      uEye: eye.toArray(),
      uFocusDepthM: 600,
      uReachM: reachM,
      vUv: [0.5, 0.5],
      vFarPoint: new Vector4(0, 0, 1, 1).applyMatrix4(unproject).toArray(),
      tWaterHue,
      uWaterMapM: mapM(terrain),
    });
    const world = call.echoesHighLight!() as number[];
    return { world, water: out().medium as number[] };
  };
}

/**
 * The hue of that water, for a line that ends on ground `groundM` along it, or
 * on none. `column` is what the water over a floor leaves of its light
 * (water.ts), and the world pass leaves in alpha what of a pixel's own is left.
 */
function seenHue(terrain: TerrainPayload, reachM: number) {
  const pixel = pixelLight(terrain, reachM);
  return (eye: Vector3, ray: Vector3, groundM?: number, column = 1): number[] => {
    const left = groundM === undefined ? 0 : column * Math.exp(-((groundM / reachM) ** 2));
    const { water } = pixel(eye, ray, left, groundM);
    return water.map((c) => c / luminance(water));
  };
}

describe('the water behind the map at High (#2361)', () => {
  const { FAR_LOST, HUE_REACH, MURK_DEPTH_M, MURK_RISE } = HIGH_GRAPHICS.WATER;
  const open = water(Biome.OpenWater);
  /** The least the water reaches, as it does close in. */
  const reachM = waterReachM(0);
  const cellM = 250;
  const land = (side: number, biomeAt: (i: number, j: number) => Biome): TerrainPayload => ({
    cols: side,
    rows: side,
    cellM,
    biomes: Array.from({ length: side * side }, (_, n) => biomeAt(n % side, Math.floor(n / side))),
    floor: new Array<number>(side * side).fill(1000),
    ceiling: new Array<number>(side * side).fill(0),
  });
  /** Ten kilometres square: every biome on it, in blocks of a kilometre, or two and their coast. */
  const cells = 40;
  const sizeM = cells * cellM;
  const patched = land(cells, (i, j) => BIOMES[((i >> 2) + 3 * (j >> 2)) % BIOMES.length]!);
  const kelpBed = land(cells, () => Biome.KelpForest);
  const coast = land(cells, (i) => (i < cells / 2 ? Biome.KelpForest : Biome.ThermalVein));
  /** The world height of a depth in metres. */
  const up = (depthM: number) => -depthM * DEPTH_VISUAL_M_PER_M;
  /** A sight line toward `turnDeg`, rising by `rise`, the sine of its angle off level. */
  const line = (turnDeg: number, rise: number): Vector3 => {
    const flat = Math.sqrt(1 - rise * rise);
    const turn = (turnDeg * Math.PI) / 180;
    return new Vector3(flat * Math.cos(turn), rise, flat * Math.sin(turn));
  };
  const turns = Array.from({ length: 12 }, (_, k) => k * 30);

  it('is open water’s over the horizon and under the near edge, whatever the line passes', () => {
    // art-direction.md, "The water is a medium": "The water behind the map,
    // over the horizon and under the near edge, is open water too, in its hue."
    // From close in, and from the 1,000 m a low camera is flown at.
    for (const [seen, heightM] of [
      [seenHue(patched, reachM), 0],
      [seenHue(patched, reachM), 40],
      [seenHue(patched, waterReachM(1000)), 200],
      [seenHue(patched, waterReachM(1000)), 900],
    ] as const) {
      for (const [x, z] of [
        [sizeM / 2, sizeM / 2],
        [0, sizeM / 2],
        [-1500, sizeM / 2],
        [sizeM + 1500, -1500],
      ] as const) {
        const eye = new Vector3(x, heightM, z);
        for (const turn of turns) {
          for (const rise of [-0.9, -0.5, -0.1, -0.001, 0, 0.001, 0.1, 0.5, 0.9]) {
            const got = seen(eye, line(turn, rise));
            const from = `from ${x}, ${heightM}, ${z} at ${turn}°, rising ${rise}`;
            assert.ok(apart(got, open) < 1e-3, `${from}: ${got}`);
          }
        }
      }
    }
  });

  it('is what the wall under a map’s edge draws, light for light, from any eye (#2374)', () => {
    // "The wall under a map's edge is that water too." The wall says so in
    // alpha, whatever its depth, so its pixel is one with no ground in it: not
    // the hue alone, which a black wall had, but the light.
    const wall = openWaterSurface();
    const [, alpha] = wall.fragmentShader.match(/vec4\( 0\.0, 0\.0, 0\.0, (-[\d.]+) \)/)!;
    assert.equal(Number(alpha), OPEN_WATER_ALPHA);
    assert.equal(wall.side, DoubleSide);
    assert.ok(wall.depthWrite && !wall.transparent, 'it hides what is under the ground');
    let widest = 0;
    for (const heightM of [up(700), up(100), 40, 900]) {
      const pixel = pixelLight(patched, waterReachM(1000));
      for (const [x, z] of [
        [-1500, sizeM / 2],
        [sizeM / 2, sizeM + 700],
        [sizeM / 2, sizeM / 2],
      ] as const) {
        const eye = new Vector3(x, heightM, z);
        for (const turn of turns) {
          for (const rise of [-0.9, -0.5, -0.2, -0.05, 0]) {
            const ray = line(turn, rise);
            const open = pixel(eye, ray, 0);
            assert.ok(Math.min(...open.water) > 0, 'open water gives light');
            for (const atM of [200, 1500, 9000]) {
              const from = `from ${x}, ${heightM}, ${z} at ${turn}°, rising ${rise}, ${atM} m off`;
              const seen = pixel(eye, ray, OPEN_WATER_ALPHA, atM);
              assert.deepEqual(seen, open, from);
              // Ground that has lost all its light there is lit by the water it
              // stands in, which is not this one.
              widest = Math.max(widest, apart(pixel(eye, ray, 0, atM).water, open.water));
            }
          }
        }
      }
    }
    assert.ok(widest > 1e-3, `as ground the same wall would stand ${widest} off the water`);
  });

  it('gives way to ground in a pixel the wall shares with it (#2374)', () => {
    // Four samples a pixel, averaged: at -1 a pixel with one sample of ground
    // and three of wall would read as open water, and lose the ground's own.
    const eye = new Vector3(sizeM / 2, 300, sizeM / 2);
    const ray = line(20, -0.4);
    const pixel = pixelLight(kelpBed, reachM);
    for (const ground of [1, 2, 3]) {
      const left = (ground * 0.9 + (4 - ground) * OPEN_WATER_ALPHA) / HIGH_GRAPHICS.SAMPLES;
      const { water: seen } = pixel(eye, ray, left, 700);
      const whole = pixel(eye, ray, 0, 700).water;
      seen.forEach((c, k) =>
        assert.ok(Math.abs(c - (1 - left) * whole[k]!) < 1e-9, `${ground} of 4`)
      );
    }
  });

  it('is what far ground melts into, and nearer ground keeps its biome’s own', () => {
    // "Far ground eases to that hue as the swim takes the last fifth of its
    // own light, so it melts into the water it stands against."
    assert.equal((1 - FAR_LOST).toFixed(6), (1 / 5).toFixed(6));
    const seen = seenHue(patched, reachM);
    const drawn = drawnHue(patched);
    /** How far along a line the swim has taken `share` of the ground's light. */
    const swum = (share: number) => reachM * Math.sqrt(-Math.log(1 - share));
    const eye = new Vector3(sizeM / 2, 100, sizeM / 2);
    let turned = 0;
    for (const turn of turns) {
      const ray = line(turn, -0.05);
      const own = (groundM: number) => {
        const alongM = Math.min(eye.y / 0.05 + HUE_REACH * reachM, groundM);
        return drawn(eye.x + ray.x * alongM, eye.z + ray.z * alongM);
      };
      for (const share of [0.3, 0.6, FAR_LOST - 1e-6]) {
        const groundM = swum(share);
        assert.ok(apart(seen(eye, ray, groundM), own(groundM)) < 1e-3, `${turn}°, ${share} lost`);
      }
      const farM = swum(1 - 1e-6);
      const [far, over] = [seen(eye, ray, farM), seen(eye, ray)];
      assert.ok(apart(far, over) < 1e-3, `at ${turn}° the ground's ${far} under ${over}`);
      assert.ok(apart(far, open) < 1e-3, `at ${turn}° far ground wears ${far}`);
      turned = Math.max(turned, apart(own(farM), open));
    }
    assert.ok(turned > 0.5, 'some of that far ground is a biome’s of another hue');
    // The ease has no step in it, and does not turn back.
    const bed = seenHue(kelpBed, reachM);
    const gap = apart(water(Biome.KelpForest), open);
    let last = gap;
    for (let share = FAR_LOST; share < 1; share += 0.01) {
      const off = apart(bed(eye, line(20, -0.05), swum(share)), open);
      assert.ok(off <= last + 1e-6 && last - off < gap / 10, `a step at ${share.toFixed(2)} lost`);
      last = off;
    }
    // What the column over a floor takes is no swim: the composite gives it
    // back "in its biome's hue" ("The crater from above").
    const floor = bed(eye, line(20, -0.9), swum(0.3), 0.05);
    assert.ok(apart(floor, water(Biome.KelpForest)) < 1e-3, `a floor under the column: ${floor}`);
  });

  it('is the map’s water level with an eye in it, and open water’s 14.5 degrees off level', () => {
    // "Level with it the water behind wears the mean hue of the biomes along
    // the line, and by 14.5 degrees above or below it is open water's."
    assert.equal(((Math.asin(MURK_RISE) * 180) / Math.PI).toFixed(1), '14.5');
    const kelp = water(Biome.KelpForest);
    const seen = seenHue(kelpBed, reachM);
    const gap = apart(kelp, open);
    /** One row of a 1,080 pixel frame, 45 degrees tall, at its middle. */
    const row = (2 * Math.tan(Math.PI / 8)) / 1080;
    for (const depthM of [MURK_DEPTH_M, 700]) {
      const eye = new Vector3(sizeM / 2, up(depthM), sizeM / 2);
      assert.ok(apart(seen(eye, line(20, 0)), kelp) < 1e-3, `${depthM} m down, level`);
      for (const way of [-1, 1]) {
        let last = gap;
        for (let rise = 0; rise < MURK_RISE; rise += row) {
          const off = apart(seen(eye, line(20, way * rise)), open);
          assert.ok(off <= last + 1e-6, `${depthM} m down it turns back at ${way * rise}`);
          assert.ok(last - off < gap / 100, `${depthM} m down, a line at ${way * rise}`);
          last = off;
        }
        assert.ok(apart(seen(eye, line(20, way * MURK_RISE)), open) < 1e-3, `${depthM} m down`);
      }
    }
    // Of a line over two biomes it is their mean, by the light the water adds
    // along it: a quarter of that comes from past 1.18 of a reach.
    const eye = new Vector3(sizeM / 2 - 1.18 * reachM, up(700), sizeM / 2);
    const two = seenHue(coast, reachM)(eye, line(0, 0));
    const vent = water(Biome.ThermalVein);
    const mean = kelp.map((c, k) => 0.75 * c + 0.25 * vent[k]!);
    assert.ok(apart(two, mean) < 0.05 * apart(kelp, vent), `${two} for ${mean}`);
  });

  it('comes to that with the dive, and not at the surface', () => {
    const kelp = water(Biome.KelpForest);
    const seen = seenHue(kelpBed, reachM);
    let last = 0;
    for (let depthM = 0; depthM <= MURK_DEPTH_M; depthM += 5) {
      const off = apart(seen(new Vector3(sizeM / 2, up(depthM), sizeM / 2), line(20, 0)), open);
      if (depthM === 0) assert.ok(off < 1e-3, 'at the surface it is open water’s');
      assert.ok(off >= last - 1e-6 && off - last < apart(kelp, open) / 10, `a step at ${depthM} m`);
      last = off;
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
