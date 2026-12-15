import type { MeshStandardMaterial } from 'three';
import { CASTER_ATTRIBUTE } from './searchlightCast.ts';
import { SEARCHLIGHT_GLSL, SEARCHLIGHT_UNIFORMS } from './searchlights.ts';

/** Standing scenery reflects the ground's beam diffusely; a bright glint could read as a lamp. */
export function installPropBeam(material: MeshStandardMaterial): void {
  if (material.emissive.getHex() !== 0) return;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, SEARCHLIGHT_UNIFORMS);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute float ${CASTER_ATTRIBUTE};\nvarying float vPropSelf;\nvarying vec3 vPropBeamWorld;`
      )
      // Capture the bent blade, not its rest pose at <begin_vertex>.
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 propAt = vec4( transformed, 1.0 );
        vPropSelf = ${CASTER_ATTRIBUTE};
        #ifdef USE_INSTANCING
          propAt = instanceMatrix * propAt;
        #endif
        vPropBeamWorld = ( modelMatrix * propAt ).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying float vPropSelf;\nvarying vec3 vPropBeamWorld;\n${SEARCHLIGHT_GLSL}`
      )
      .replace(
        '#include <lights_fragment_begin>',
        `#include <lights_fragment_begin>
        vec3 propFacing = inverseTransformDirection( geometryNormal, viewMatrix );
        reflectedLight.directDiffuse += BRDF_Lambert( material.diffuseColor )
          * echoesSearchlight( vPropBeamWorld, propFacing, vPropSelf, echoesSearchFirst( gl_FragCoord.xy ) );`
      );
  };
  material.customProgramCacheKey = () => `${key}:prop-beam`;
  material.needsUpdate = true;
}
