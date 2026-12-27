/**
 * The grain of the stone over a roofed passage: its biome's shape, in the
 * stone's own ink (docs/art-direction.md, "Reading the Sea Floor"; #2373).
 *
 * A roof is rock, so it takes no biome fill: hue is what sound is priced by,
 * and rock has no propagation factor for one to encode
 * (docs/style-neon-noir.md, "The stone"). It wears the biome's *shape*: the
 * row of the bake's own relief table (`BIOME_RELIEF`) for the ground it stands
 * in, so a Coral Ruins tunnel is roofed in the blocks its neighbours are laid
 * in. Until this a roof was one flat colour over 1.5 km, between ground that
 * had both.
 *
 * It is texture and nothing else, under the ground's rules: every term is one
 * gain on all three channels, centred on the fill, and lifts it by no more
 * than the bake's share of `TERRAIN_LIFT`. No sim reads it, no route is drawn
 * from it, and the mesh stays the rock's (`roofSurfaceDepthM`).
 *
 * In a shader and not a bake, since a roof has sides: a plan-view texture
 * smears down a wall, and a course of blocks has to run along one. The noise
 * is the silt detail's lattice (seabedDetail.ts), the same on every client.
 */
import type { Material } from 'three';
import { HIGH_GRAPHICS, SEABED_DETAIL, TERRAIN_LIFT } from '@echoes/shared';
import { KEY_LIGHT, RELIEF_DEPTH, RELIEF_REFERENCE_M } from './palette.ts';
import { DEPTH_VISUAL_M_PER_M } from './perspectiveTerrain.ts';
import {
  BLOCK_M,
  FAST_WAVELENGTH_M,
  MOTTLE_FAST_WAVELENGTH_M,
  MOTTLE_WAVELENGTH_M,
  ROCK_RELIEF,
  WAVELENGTH_M,
} from './seabed.ts';
import { groundNoiseTexture } from './seabedDetail.ts';

/** The vertex attribute carrying the roof's relief row: metres, roughness, blockiness. */
export const ROOF_GRAIN_ATTRIBUTE = 'roofGrain';

/**
 * What the lit roof's sum adds to its face's normal (litGround.ts
 * `installLitRoof`, which declares it): the grain's slope, in the world's axes.
 */
export const ROOF_TILT = 'echoesRoofTilt';

/** One bake pixel: the step the ground beside it takes its slopes over. */
const STEP_M = 7.8;
/** The bake shades a drop a 250 m cell (palette.ts `reliefTextureGain`). */
const CELL_M = 250;

const f = (value: number): string => (Number.isInteger(value) ? `${value}.0` : `${value}`);

/** The GLSL, as text so a test can read what the GPU will run. */
export const ROOF_STONE_PARS = `
uniform sampler2D uRoofNoise;
varying vec3 vRoofGrain;
varying vec3 vRoofWorld;
vec4 roofNoise(vec2 x) {
  vec2 i = floor(x);
  vec2 t = x - i;
  return texture2D(uRoofNoise, (i + t * t * (3.0 - 2.0 * t) + 0.5) / ${f(SEABED_DETAIL.NOISE_SIZE)});
}
float roofDetail(vec2 p) {
  vec2 u = p / ${f(BLOCK_M)};
  vec2 i = floor(u);
  vec2 q = mix(p, (i + smoothstep(0.35, 0.65, u - i)) * ${f(BLOCK_M)}, vRoofGrain.z);
  float slow = 2.0 * roofNoise(q / ${f(WAVELENGTH_M)}).r - 1.0;
  float fast = 2.0 * roofNoise(q / ${f(FAST_WAVELENGTH_M)} + 37.0).g - 1.0;
  return vRoofGrain.x * mix(slow, fast, vRoofGrain.y);
}`;

const lightLength = f(KEY_LIGHT.z);

/**
 * `paint` is Low's end, the bake's hillshade as a gain; `relief` is High's,
 * the slope handed to the light. Both read the drop of the grain over a step,
 * on the plan for a top and an underside, and along and down the wall for a
 * side, where the depth it is laid by is the authored one: a course is as
 * tall against its length as the column is drawn.
 */
export function roofStoneMain(mode: 'paint' | 'relief'): string {
  // The bake's own steepening (seabed.ts `writeLit`), so a block's edge on a
  // roof turns as far to the glow as the same edge on the ground beside it.
  const steep = HIGH_GRAPHICS.GROUND.RELIEF_GAIN * DEPTH_VISUAL_M_PER_M;
  return `
{
  vec3 gFace = abs(cross(dFdx(vRoofWorld), dFdy(vRoofWorld)));
  bool gPlan = gFace.y >= max(gFace.x, gFace.z);
  bool gAlongZ = gFace.x > gFace.z;
  float gDown = -vRoofWorld.y / ${f(DEPTH_VISUAL_M_PER_M)};
  vec2 gAt = gPlan ? vRoofWorld.xz : vec2(gAlongZ ? vRoofWorld.z : vRoofWorld.x, gDown);
  float gStep = max(${f(STEP_M)}, max(length(dFdx(gAt)), length(dFdy(gAt))));
  float gHere = roofDetail(gAt);
  vec2 gDrop = vec2(roofDetail(gAt + vec2(gStep, 0.0)) - gHere,
                    roofDetail(gAt + vec2(0.0, gStep)) - gHere) / gStep;
  vec4 gSpeck = roofNoise(gAt / ${f(MOTTLE_WAVELENGTH_M)} + 53.0);
  vec4 gFleck = roofNoise(gAt / ${f(MOTTLE_FAST_WAVELENGTH_M)} + 11.0);
  float gGain = 1.0 - ${f(0.5 * ROCK_RELIEF.mottle)} * (1.3 * gSpeck.b + 0.7 * gFleck.a - 1.0);
${
  mode === 'paint'
    ? `  vec2 gTurn = gDrop * ${f(CELL_M / RELIEF_REFERENCE_M)};
  float gLit = (dot(gTurn, vec2(${f(KEY_LIGHT.x)}, ${f(KEY_LIGHT.y)})) + ${lightLength}) /
               (length(vec3(gTurn, 1.0)) * ${lightLength});
  gGain *= 1.0 - ${f(RELIEF_DEPTH)} * (1.0 - max(0.0, gLit));`
    : `  vec2 gTurn = gDrop * ${f(steep)};
  ${ROOF_TILT} = gPlan ? vec3(gTurn.x, 0.0, gTurn.y)
                      : (gAlongZ ? vec3(0.0, -gTurn.y, gTurn.x) : vec3(gTurn.x, -gTurn.y, 0.0));`
}
  diffuseColor.rgb = roofScale(diffuseColor.rgb, min(gGain, ${f(1 + TERRAIN_LIFT.BAKE)}));
}`;
}

/** The bake scales its bytes, so the gain lands in display terms here too. */
const ROOF_SCALE = `
vec3 roofScale(vec3 c, float gain) {
  c = max(c, 0.0);
  vec3 e = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)) * gain;
  return mix(e / 12.92, pow((e + 0.055) / 1.055, vec3(2.4)), step(0.04045, e));
}`;

/**
 * Lay the grain on a roof's material. Install it after the veil, so it lands
 * under the veil's drain, and before `installLitRoof`, which reads its slope.
 * The geometry must carry `ROOF_GRAIN_ATTRIBUTE` (passages.ts): a missing one
 * reads as no relief.
 */
export function installRoofStone(material: Material, mode: 'paint' | 'relief'): void {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uRoofNoise = { value: groundNoiseTexture() };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 ${ROOF_GRAIN_ATTRIBUTE};
varying vec3 vRoofGrain;
varying vec3 vRoofWorld;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vRoofGrain = ${ROOF_GRAIN_ATTRIBUTE};
vRoofWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${ROOF_STONE_PARS}${ROOF_SCALE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>${roofStoneMain(mode)}`);
  };
  material.customProgramCacheKey = () => `${key}:roof-stone-1-${mode}`;
  material.needsUpdate = true;
}
