/**
 * A crystal stand shakes while a resonance storm is on it (docs/hazards.md §5; #2643): a term in
 * the stand's own vertex program, so no matrix is written, as the kelp's sway is
 * (environmentModels.ts `patchSway`). Its foot stands still and its tip moves most. With no storm
 * in the frame the term is nothing, and the stand is drawn where it always was. It is in every
 * match's crystals, storm or none, since a template is built before any storm is heard of.
 */

import type { Material } from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { STORM_UNIFORMS } from './stormLight.ts';

const { MAX } = HIGH_GRAPHICS.STORM;

/** How tall a stand is at its own size, metres: `env-resonance-crystal`'s file has it so. */
export const CRYSTAL_TALL_M = 27;

/** `at` is a point of a stand, in the stand's own shape, and `stands` where on the map it stands. */
export const STORM_SHAKE_GLSL = [
  `uniform vec4 uStormAt[ ${MAX} ];`,
  `uniform vec4 uStormNow[ ${MAX} ];`,
  'uniform int uStorms;',
  'uniform float uStormShake;',
  'vec3 echoesStormShaken( vec3 at, vec2 stands ) {',
  `  for ( int i = 0; i < ${MAX}; i ++ ) {`,
  '    if ( i >= uStorms ) break;',
  '    if ( distance( stands, uStormAt[ i ].xy ) > uStormAt[ i ].z ) continue;',
  '    float own = dot( stands, vec2( 0.37, 0.71 ) );',
  '    float clock = uStormNow[ i ].x;',
  `    float shakes = uStormShake * uStormAt[ i ].w * clamp( at.y / ${CRYSTAL_TALL_M}.0, 0.0, 1.0 );`,
  '    return at + vec3( shakes * sin( clock * 71.0 + own ), 0.0, shakes * sin( clock * 83.0 + own * 1.7 ) );',
  '  }',
  '  return at;',
  '}',
].join('\n');

export function installStormShake(material: Material): void {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    const { uStormAt, uStormNow, uStorms, uStormShake } = STORM_UNIFORMS;
    Object.assign(shader.uniforms, { uStormAt, uStormNow, uStorms, uStormShake });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${STORM_SHAKE_GLSL}`)
      .replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          '#ifdef USE_INSTANCING',
          'transformed = echoesStormShaken( transformed, vec2( instanceMatrix[ 3 ][ 0 ], instanceMatrix[ 3 ][ 2 ] ) );',
          '#endif',
        ].join('\n')
      );
  };
  material.customProgramCacheKey = () => `${key}:storm-shake`;
}
