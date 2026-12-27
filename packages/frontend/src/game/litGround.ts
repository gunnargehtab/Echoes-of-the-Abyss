/**
 * The lit ground: the High graphics quality's seabed and stone
 * (docs/art-direction.md, "Two layers, two laws"; #1801).
 *
 * At Low the ground is one unlit material over a bake that has its light
 * shaded in (seabed.ts). At High the same mesh takes light instead: the bake
 * hands over each pixel's albedo, slope and occlusion beside the skin
 * (`BakeOptions.lit`), and this patch lights them with the Lid's glow, light
 * from the whole water above, with what the world's own sources pool on the
 * ground (worldLights.ts), and with the searchlights of the player's own
 * hulls (searchlights.ts). There is no sun below the Lid
 * (docs/art-direction.md, limit 1), so the glow has no direction: ground
 * takes it by how far it faces up, and the water above it takes the glow
 * with depth, so depth still darkens. A searchlight is the one light here
 * that has a direction, so the one the slope shades by where it comes from.
 *
 * The result is scene-referred: the material draws only in the High world
 * pass, into a linear target, and that pass's composite owns the tone curve
 * (highFrame.ts). The survey ink is not here. It is the tactical layer's, and
 * is drawn over this ground by a pass of its own (surveyInk.ts, `overlay`).
 *
 * Every number is SPEC since the owner accepted step 1 (#1801;
 * docs/art-direction.md, "Step 1's numbers — SPEC"), and `HIGH_GRAPHICS` in
 * packages/shared/src/constants.ts holds each.
 */

import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  type MeshBasicMaterial,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
  UnsignedByteType,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import { LID_GLOW } from './palette.ts';
import { DEPTH_VISUAL_M_PER_M } from './perspectiveTerrain.ts';
import { ROOF_TILT } from './roofStone.ts';
import { SEABED_PX_PER_CELL, type LitBake } from './seabed.ts';
import { SEARCHLIGHT_GLSL, SEARCHLIGHT_UNIFORMS } from './searchlights.ts';
import { WALL_RIBS_LIFT, wallRibsGlsl } from './wallRibs.ts';

/** The lit ground's two textures, and the arrays a bake writes them through. */
export interface LitGroundSurface {
  bake: LitBake;
  albedo: DataTexture;
  relief: DataTexture;
}

/**
 * Allocate the lit ground's pixels for a terrain at the bake's density:
 * 8 bytes a bake pixel, 8 MB for a 32 × 32-cell map before its mips. The
 * arrays are empty until a bake fills them (`BakeOptions.lit`); a ground
 * delta rewrites the touched cells and flags both textures.
 */
export function litGroundSurface(terrain: TerrainPayload, anisotropy: number): LitGroundSurface {
  return litSurface(
    terrain.cols * SEABED_PX_PER_CELL,
    terrain.rows * SEABED_PX_PER_CELL,
    anisotropy
  );
}

/**
 * The same two textures at a size of the caller's: the ground past the map's
 * edge bakes a square of its own (outerGround.ts).
 */
export function litSurface(width: number, height: number, anisotropy: number): LitGroundSurface {
  const bake: LitBake = {
    albedo: new Uint8Array(width * height * 4),
    relief: new Uint8Array(width * height * 4),
    heightPerDepthM: DEPTH_VISUAL_M_PER_M,
  };
  const texture = (data: Uint8Array, name: string, colour: boolean): DataTexture => {
    const made = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
    made.name = name;
    // Row 0 is the map's north edge, as the skin's is: unflipped.
    made.flipY = false;
    made.colorSpace = colour ? SRGBColorSpace : LinearSRGBColorSpace;
    made.magFilter = LinearFilter;
    made.minFilter = LinearMipmapLinearFilter;
    made.generateMipmaps = true;
    made.anisotropy = anisotropy;
    made.needsUpdate = true;
    return made;
  };
  return {
    bake,
    albedo: texture(bake.albedo, 'lit-ground-albedo', true),
    relief: texture(bake.relief, 'lit-ground-relief', false),
  };
}

/** The bytes both textures hold on the GPU, mips included (gate 6's ledger). */
export function litGroundBytes(surface: LitGroundSurface): number {
  return Math.round(((surface.bake.albedo.length + surface.bake.relief.length) * 4) / 3);
}

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

const radiance = (hex: number, intensity: number): string => {
  const c = new Color(hex).multiplyScalar(intensity);
  return `vec3( ${glsl(c.r)}, ${glsl(c.g)}, ${glsl(c.b)} )`;
};

/**
 * The Lid's glow on a surface facing `normal` at world height `worldY`: light
 * from the whole water above, so a surface takes it by how far it faces up
 * and from no quarter, and the water over the surface takes it on the way
 * down. Literals, since the token and its numbers are static.
 */
export const LIT_IRRADIANCE_GLSL = [
  'vec3 echoesLitIrradiance( vec3 normal, float worldY ) {',
  `  float facing = mix( ${glsl(HIGH_GRAPHICS.LID.HORIZON)}, 1.0, max( 0.0, normal.y ) );`,
  `  float depthM = max( 0.0, - worldY / ${glsl(DEPTH_VISUAL_M_PER_M)} );`,
  `  return ${radiance(LID_GLOW, HIGH_GRAPHICS.LID.IRRADIANCE)} * facing * exp( - depthM / ${glsl(HIGH_GRAPHICS.LID.FALLOFF_M)} );`,
  '}',
].join('\n');

/**
 * The ground's half: the bake's slope and occlusion under that light. With
 * `ribbed`, the walls' faces are carved too (wallRibs.ts), by the share of a
 * wall the bake left in the albedo's alpha. That is a program of its own, so
 * every ground that carves none compiles what it always did.
 */
const litGroundGlsl = (ribbed: boolean): string =>
  [
    'uniform sampler2D uLitRelief;',
    'uniform sampler2D uLitPools;',
    'uniform float uLidShade;',
    'varying vec3 vLitWorld;',
    // How much of the water above the ground's fine relief leaves a pixel: 1 on
    // a crest and on ground with no silt detail, less at a ridge's foot, in a
    // ripple's lee, a scour and a crack (seabedDetail.ts, its `relief` mode,
    // which writes it before the sum below reads it).
    'float echoesLitSky = 1.0;',
    LIT_IRRADIANCE_GLSL,
    SEARCHLIGHT_GLSL,
    ...(ribbed ? ['float echoesWall = 0.0;', wallRibsGlsl()] : []),
    // The slope is the bake's, steepened there; the occlusion is the rim, the
    // lee and the scour the Low bake darkens, which no light here casts.
    'vec3 echoesLitGround( vec3 albedo, vec2 uv, vec3 world ) {',
    '  vec4 relief = texture2D( uLitRelief, uv );',
    '  vec2 slope = relief.rb * 2.0 - 1.0;',
    '  vec3 normal = vec3( slope.x, sqrt( max( 0.0, 1.0 - dot( slope, slope ) ) ), slope.y );',
    // A crack's sides turn a beam, which comes from somewhere. The Lid's glow
    // comes from nowhere and keeps the wall's own slope, so no lip of a crack
    // takes more of it than the buttress beside it.
    ...(ribbed
      ? ['  vec3 carved = normal;', '  float ribs = echoesWallRibs( carved, world, echoesWall );']
      : []),
    // The world's own sources pool on it (worldLights.ts): light from beside
    // the ground, which the water above it does not take. Nothing holds the sum
    // down, here or after: a mark stands bare on the lit world (#1801, D2).
    // The relief's alpha is how much of that water the ground round the pixel
    // leaves it at the crater's scale (lidShade.ts): 1 from every bake, less
    // under a wall where a view has written the shade. It is the Lid's alone:
    // a pool and a beam are light from beside the ground, which no wall
    // overhead hides. `uLidShade` brings it in with the dolly (lidShade.ts
    // `lidShadeWeight`): at 0 the glow is multiplied by exactly 1, so the
    // cameras under the knee draw the bytes they drew before the shade (#1950).
    '  vec3 irradiance = echoesLitIrradiance( normal, world.y ) * mix( 1.0, relief.a, uLidShade ) + texture2D( uLitPools, uv ).rgb;',
    // A wall's face takes more of both than it did bare, which is what its
    // cracks lose (wallRibs.ts). A beam is added after it: own light reads no
    // louder than its lamps say (docs/art-direction.md, limit 5).
    ...(ribbed ? [`  irradiance *= mix( 1.0, ${glsl(WALL_RIBS_LIFT)}, echoesWall );`] : []),
    // And an own hull's searchlight, which the same slope shades by where the
    // beam comes from: a dune's lit face and its lee (searchlights.ts). Ground
    // is on no model, and its first read of the heights is its pixel's (#1888).
    `  irradiance += echoesSearchlight( world, ${ribbed ? 'carved' : 'normal'}, 0.0, echoesSearchFirst( gl_FragCoord.xy ) );`,
    // A hollow hides both from the ground in it, as the bake's occlusion does,
    // and under an own entity's ground shadow as anywhere else: the relief
    // runs under each shadow (#1801, D3).
    `  return albedo * irradiance * relief.g${ribbed ? ' * ribs' : ''} * echoesLitSky * 0.3183098861837907;`,
    '}',
  ].join('\n');
export const LIT_GROUND_GLSL = litGroundGlsl(false);
export const LIT_GROUND_RIBBED_GLSL = litGroundGlsl(true);

const LIT_GROUND_KEY = ':lit-ground-10';
const LIT_GROUND_RIBBED_KEY = ':lit-ground-ribbed-1';

/**
 * How much of the baked wall shade the lit ground takes this frame
 * (lidShade.ts `lidShadeWeight`): one uniform for the page, as the
 * searchlights' are, so the map's ground and the ground past its edge come
 * in together. A view writes it before its world pass draws; 0 is the
 * ground as it was before the shade.
 */
export const LID_SHADE_UNIFORMS = { uLidShade: { value: 0 } };
const LIT_ROOF_KEY = ':lit-roof-2';

/** The unlit sum the patch replaces: three's basic material, r187. */
const UNLIT_SUM = 'vec3 outgoingLight = reflectedLight.indirectDiffuse;';

/**
 * Light this ground material. Its `map` is the lit albedo, and its geometry's
 * `uv` spans the map as the skin's does. Install it last, after the ink's
 * carrier, the veil and the silt detail, which all shape the albedo it
 * lights; it chains their hooks and suffixes their key. `pools` is the light
 * the world's own sources put on the ground (worldLights.ts `poolTexture`),
 * as a uniform the caller keeps, so the dressing can hand over a new texture
 * without a new program. The searchlights are the page's one set
 * (searchlights.ts), which a view writes before its world pass draws.
 * `ribbed` carves the walls, on a bake that says where they are
 * (`BakeOptions.eroded.ribbed`).
 */
export function installLitGround(
  material: MeshBasicMaterial,
  relief: DataTexture,
  pools: { value: Texture },
  ribbed = false
): void {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  const uniforms = { uLitRelief: { value: relief }, uLitPools: pools };
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    if (!shader.fragmentShader.includes(UNLIT_SUM)) {
      throw new Error('three moved the basic material’s unlit sum: installLitGround replaces it');
    }
    Object.assign(shader.uniforms, uniforms, SEARCHLIGHT_UNIFORMS, LID_SHADE_UNIFORMS);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLitWorld;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLitWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${ribbed ? LIT_GROUND_RIBBED_GLSL : LIT_GROUND_GLSL}`
      )
      .replace(
        UNLIT_SUM,
        `${ribbed ? 'echoesWall = 1.0 - diffuseColor.a;\n' : ''}vec3 outgoingLight = echoesLitGround( diffuseColor.rgb, vMapUv, vLitWorld );`
      );
  };
  material.customProgramCacheKey = () => `${key}${ribbed ? LIT_GROUND_RIBBED_KEY : LIT_GROUND_KEY}`;
  material.needsUpdate = true;
}

/**
 * Light the stone over a roofed passage (passages.ts). A roof has no bake of
 * its own: its vertex colour is the Low stone, lifted here by the ground's
 * one gain, and its normal is the face's, read off the drawn triangle and
 * turned to the eye, since a roof is seen from above and from inside a mouth,
 * and tilted by the stone's grain (roofStone.ts), which is 0 with none laid.
 * Install it after the veil and the grain, whose hooks and key it chains.
 */
export function installLitRoof(material: MeshBasicMaterial, albedoGain: number): void {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    if (!shader.fragmentShader.includes(UNLIT_SUM)) {
      throw new Error('three moved the basic material’s unlit sum: installLitRoof replaces it');
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLitWorld;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLitWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vLitWorld;\nvec3 ${ROOF_TILT} = vec3( 0.0 );\n${LIT_IRRADIANCE_GLSL}`
      )
      .replace(
        UNLIT_SUM,
        [
          'vec3 litFace = normalize( cross( dFdx( vLitWorld ), dFdy( vLitWorld ) ) );',
          'litFace *= sign( dot( litFace, cameraPosition - vLitWorld ) );',
          `litFace = normalize( litFace + ${ROOF_TILT} );`,
          `vec3 outgoingLight = diffuseColor.rgb * ${glsl(albedoGain)}`,
          '  * echoesLitIrradiance( litFace, vLitWorld.y ) * 0.3183098861837907;',
        ].join('\n')
      );
  };
  material.customProgramCacheKey = () => `${key}${LIT_ROOF_KEY}`;
  material.needsUpdate = true;
}
