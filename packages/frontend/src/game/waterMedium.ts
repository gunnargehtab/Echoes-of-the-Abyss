/**
 * The water as a medium, in a match (docs/art-direction.md, "Two layers, two
 * laws" and "Reading the Water"; #1801).
 *
 * The tactical layer and the campaign board's chart fade into one blue that
 * changes brightness (water.ts). In a match's world "the ramp's brightness
 * stands and its one blue is released": the water wears the hue of the biome
 * under it, and light scatters in it. Three things here, all read by the lit
 * frame's composite (highFrame.ts):
 *
 * 1. **The hue**, a plan texture of each cell's water token
 *    (docs/style-neon-noir.md "World light", the water hues). Hue is biome and
 *    biome is propagation factor, so water in its biome's hue tells the player
 *    what the ground under it does. Past the map's edge there is no biome to
 *    tell, so the hue eases out to open water's (#2267), and the water behind
 *    the map's ground is open water's, but for the murk round an eye that is
 *    in the water itself (#2361).
 * 2. **The brightness**, the ramp's own (water.ts), carried through the grade and
 *    the tone curve: the composite adds the water's light before both, so
 *    each stop is the scene-referred level the two bring back to the stop's
 *    luminance. Depth still darkens, by the table it always did.
 * 3. **The scattering**, by distance: a pixel takes the water's light by how
 *    much of its own the swim cost it, which the world pass leaves in alpha.
 *
 * Texture, not information, as water.ts holds: the simulation reads none of
 * it, and the hue is the biome's and says nothing the ground does not.
 */

import {
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
} from 'three';
import { Biome, HIGH_GRAPHICS, MODEL_LIGHTING } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import { WATER_HUE } from './palette.ts';
import { WATER_RAMP_DEPTHS_M, waterLuminanceAt } from './water.ts';

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/** The exposure the composite's curve runs at: the chain's, times the renderer's. */
export const WATER_CURVE_EXPOSURE = HIGH_GRAPHICS.EXPOSURE * MODEL_LIGHTING.EXPOSURE;

/**
 * What the composite shows of scene-referred light, as the linear colour the
 * canvas encodes (highFrame.ts): its grade, a channel at a time and then the
 * saturation, then three's `ACESFilmicToneMapping` whole: the exposure over
 * 0.6, both matrices and the fit.
 */
export function highShown(light: readonly number[]): [number, number, number] {
  const { SLOPE, OFFSET, POWER, SATURATION } = HIGH_GRAPHICS.GRADE;
  const cdl = light.map((c, k) => Math.pow(Math.max(0, c * SLOPE[k]! + OFFSET[k]!), POWER[k]!));
  const luma = 0.2126 * cdl[0]! + 0.7152 * cdl[1]! + 0.0722 * cdl[2]!;
  const scale = WATER_CURVE_EXPOSURE / 0.6;
  const [r, g, b] = cdl.map((c) => Math.max(0, luma + (c - luma) * SATURATION) * scale);
  const fit = (v: number) =>
    (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
  // ACESInputMat, the RRT and ODT fit, ACESOutputMat, as three's chunk has them.
  const x = fit(0.59719 * r! + 0.35458 * g! + 0.04823 * b!);
  const y = fit(0.076 * r! + 0.90834 * g! + 0.01566 * b!);
  const z = fit(0.0284 * r! + 0.13383 * g! + 0.83777 * b!);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return [
    clamp(1.60475 * x - 0.53108 * y - 0.07367 * z),
    clamp(-0.10208 * x + 1.10813 * y - 0.00605 * z),
    clamp(-0.00327 * x - 0.07276 * y + 1.07602 * z),
  ];
}

/**
 * The luminance the composite shows of a scene-referred grey. The grade is
 * in it because its powers take a tenth of the ramp's brightness on the way
 * to the curve: a level solved against the curve alone showed that tenth
 * dark (#1816).
 */
export function highShownGrey(linear: number): number {
  const [r, g, b] = highShown([linear, linear, linear]);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The scene-referred grey the grade and the curve bring back to `display`, by bisection. */
export function highShownGreyInverse(display: number): number {
  let low = 0;
  let high = 64;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (highShownGrey(mid) < display) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/**
 * The water's light at each of the ramp's stops (water.ts): the level that, through
 * the composite's grade and curve, shows the stop's own luminance. So the
 * ramp's brightness stands on the screen, and the stops stay water.ts's to
 * tune.
 */
export const WATER_LIGHT_STOPS: readonly { depthM: number; light: number }[] =
  WATER_RAMP_DEPTHS_M.map((depthM) => ({
    depthM,
    light: highShownGreyInverse(waterLuminanceAt(depthM)),
  }));

/** The same chained smoothstep the ramp runs (water.ts `waterColorAt`), on those levels. */
export function waterLightAt(depthM: number): number {
  const last = WATER_LIGHT_STOPS[WATER_LIGHT_STOPS.length - 1]!;
  const d = Math.min(last.depthM, Math.max(0, depthM));
  let light = WATER_LIGHT_STOPS[0]!.light;
  for (let i = 1; i < WATER_LIGHT_STOPS.length; i++) {
    const a = WATER_LIGHT_STOPS[i - 1]!;
    const b = WATER_LIGHT_STOPS[i]!;
    const t = Math.min(1, Math.max(0, (d - a.depthM) / (b.depthM - a.depthM)));
    light += (b.light - light) * t * t * (3 - 2 * t);
  }
  return light;
}

/**
 * How many points of a sight line the murk round the eye is read at, each for
 * an equal share of the light the water adds along it. Read at one, a biome
 * across the line stood up from the horizon as a block.
 */
const MURK_POINTS = 8;

/**
 * The medium as the composite reads it: the water's light at a depth, and
 * two hues at unit luminance, the water's over a plan position and the
 * water's behind the map's ground.
 *
 * A sight line runs far past the map, and the edge's cells held out there
 * drew their hues as stripes to the end of the water. So `echoesWaterHue` is
 * the map's nearest, eased to open water's over `EDGE_M` past the edge.
 *
 * `echoesHueBehind` is what a line that ends in no ground wears. From over
 * the water such a line passes above the map or beneath it, so its hue is
 * open water's: read off the map a set way along, it hung the map's colours
 * over the horizon and under the near edge (#2361). An eye in the water does
 * look through the map's, level with itself, and there the hue is the mean
 * along the line. That murk ends at a set angle, not where the line leaves
 * the water: the column is drawn at 0.22 of its depth, so a line a degree or
 * two off level is soon out of it, and the turn would be a line on the
 * horizon, as it was in the backdrop's ramp (water.ts `BACKDROP_SPAN_M`).
 */
export const WATER_MEDIUM_GLSL = (() => {
  const { EDGE_M, MURK_DEPTH_M, MURK_RISE } = HIGH_GRAPHICS.WATER;
  const open = new Color(WATER_HUE[Biome.OpenWater]);
  const openY = 0.2126 * open.r + 0.7152 * open.g + 0.0722 * open.b;
  const last = WATER_LIGHT_STOPS[WATER_LIGHT_STOPS.length - 1]!;
  const lines = [
    'uniform sampler2D tWaterHue;',
    'uniform vec2 uWaterMapM;',
    'float echoesWaterLight( const in float depthM ) {',
    `  float d = clamp( depthM, 0.0, ${glsl(last.depthM)} );`,
    `  float light = ${glsl(WATER_LIGHT_STOPS[0]!.light)};`,
  ];
  for (let i = 1; i < WATER_LIGHT_STOPS.length; i++) {
    const a = WATER_LIGHT_STOPS[i - 1]!;
    const b = WATER_LIGHT_STOPS[i]!;
    lines.push(
      `  light = mix( light, ${glsl(b.light)}, smoothstep( ${glsl(a.depthM)}, ${glsl(b.depthM)}, d ) );`
    );
  }
  lines.push(
    '  return light;',
    '}',
    // The token's chromaticity alone: its brightness is the ramp's to say. The
    // map's one level is asked for by name, so that a branch can skip the read.
    'vec3 echoesWaterHue( const in vec2 xz ) {',
    '  vec2 onMap = clamp( xz, vec2( 0.0, 0.0 ), uWaterMapM );',
    '  vec3 hue = textureLod( tWaterHue, onMap / uWaterMapM, 0.0 ).rgb;',
    `  hue = mix( hue, vec3( ${glsl(open.r)}, ${glsl(open.g)}, ${glsl(open.b)} ), smoothstep( 0.0, ${glsl(EDGE_M)}, distance( xz, onMap ) ) );`,
    '  return hue / max( 1e-4, dot( hue, vec3( 0.2126, 0.7152, 0.0722 ) ) );',
    '}',
    'vec3 echoesHueBehind( const in vec2 eyeM, const in float eyeDepthM, const in vec3 ray, const in float reachM ) {',
    `  vec3 open = vec3( ${glsl(open.r / openY)}, ${glsl(open.g / openY)}, ${glsl(open.b / openY)} );`,
    `  float murk = smoothstep( 0.0, ${glsl(MURK_DEPTH_M)}, eyeDepthM ) * ( 1.0 - smoothstep( 0.0, ${glsl(MURK_RISE)}, abs( ray.y ) ) );`,
    '  if ( murk <= 0.0 ) return open;',
    '  vec3 hue = vec3( 0.0 );'
  );
  for (let i = 0; i < MURK_POINTS; i++) {
    // The water adds 1 - exp( -d² ) of its light within d reaches (the fog's law).
    const reaches = Math.sqrt(-Math.log(1 - (i + 0.5) / MURK_POINTS));
    lines.push(`  hue += echoesWaterHue( eyeM + ray.xz * ( ${glsl(reaches)} * reachM ) );`);
  }
  lines.push(`  return mix( open, hue / ${glsl(MURK_POINTS)}, murk );`, '}');
  return lines.join('\n');
})();

/** Write each cell's water token into `data`, RGBA, row 0 the north edge. */
function paintWaterHue(data: Uint8Array, terrain: TerrainPayload): void {
  for (let i = 0; i < terrain.cols * terrain.rows; i++) {
    const token = WATER_HUE[terrain.biomes[i] as Biome] ?? WATER_HUE[Biome.OpenWater];
    data[i * 4] = (token >> 16) & 0xff;
    data[i * 4 + 1] = (token >> 8) & 0xff;
    data[i * 4 + 2] = token & 0xff;
    data[i * 4 + 3] = 255;
  }
}

/**
 * The plan texture of the water's hue: one texel a cell, its biome's token,
 * filtered, so the hue eases across a biome's edge over a cell. Rock carries
 * the biome the map gave it, which is the water's beside it.
 */
export function waterHueTexture(terrain: TerrainPayload): DataTexture {
  const data = new Uint8Array(terrain.cols * terrain.rows * 4);
  paintWaterHue(data, terrain);
  const texture = new DataTexture(data, terrain.cols, terrain.rows, RGBAFormat, UnsignedByteType);
  texture.name = 'water-hue';
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** A ground delta can change a cell's biome: repaint the texture it was made for. */
export function repaintWaterHue(texture: DataTexture, terrain: TerrainPayload): void {
  paintWaterHue(texture.image.data as Uint8Array, terrain);
  texture.needsUpdate = true;
}
