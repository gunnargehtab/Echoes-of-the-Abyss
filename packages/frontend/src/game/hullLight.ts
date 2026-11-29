/**
 * The world's light on a model's cladding at the High graphics quality
 * (docs/art-direction.md, "What is built at High"; #1814).
 *
 * At Low a hull is lit by the shared rig and nothing else. At High its
 * cladding is the world layer's: the world pass draws it (rosterBatches.ts),
 * so the water takes its light as it takes the ground's, and the occlusion,
 * the bloom and the grade reach it. This patch adds the two lights the ground
 * takes and a hull did not:
 *
 * - **The Lid's glow**, the ground's own function of it (litGround.ts): by
 *   how far a face looks up and by the water over it, so a hull that dives
 *   darkens as the ground under it does.
 * - **The pools**, from below. The plan texture the ground reads
 *   (worldLights.ts `poolTexture`) holds the light a source puts on the
 *   ground and the ground's own height beside it, so a hull takes a share of
 *   that light by how far over the ground it hangs and by how far a face
 *   looks down. A keel over a vent field goes amber and its back does not.
 *
 * Both are added to the rig's indirect light, where three sums an ambient,
 * and again as what a face mirrors, so a metalled plate answers them too.
 *
 * - **Another own hull's searchlight** (searchlights.ts), where a beam
 *   crosses the hull: a light with a direction, so it goes through three's
 *   own direct term and a face takes it by where the beam comes from, glint
 *   and all. The ground's shadow falls on it, and so does that of every
 *   other hull the searchlights list as an occluder, the eight nearest the
 *   camera's focus (#1928; docs/art-direction.md, "A hull's shadow on a
 *   hull"). Its own never does, since a point on a hull is inside the capsule that
 *   stands for one: each instance carries its hull's id (`HULL_ATTRIBUTE`,
 *   written by rosterBatches.ts) and passes that capsule over.
 * Neither is colour of the hull's: `diffuseColor` is never written, so hue
 * stays the faction's ink and the register stays `CLADDING_CEILING`'s
 * (gate 4). A lamp is refused outright and stays on the canvas, so its light
 * stays its SIG's (gate 3). The light is the world's own, placed by the map
 * and the same for every client (limits 2 to 4).
 *
 * The pools are a view's, and a template outlives a view (rosterModels.ts),
 * so the texture is not the material's: every patched material reads the one
 * pair of uniforms here, which a view sets before its world pass draws.
 *
 * How much of the glow and of a pool a face takes is SPEC since the owner
 * accepted this step's frames on 19 November 2026 (`HIGH_GRAPHICS.HULL_LIGHT`,
 * packages/shared/src/constants.ts; docs/art-direction.md, "A model in the
 * world's light"). A beam's share is the searchlight's, and SPEC with it.
 */
import { DataTexture, Vector2, type MeshStandardMaterial, type Texture } from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { LIT_IRRADIANCE_GLSL } from './litGround.ts';
import { NO_HULL, SEARCHLIGHT_GLSL, SEARCHLIGHT_UNIFORMS } from './searchlights.ts';

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/** No pool anywhere: what a hull reads until a view hands its own over. */
const NO_POOLS = new DataTexture(new Uint8Array(4), 1, 1);
NO_POOLS.needsUpdate = true;

/**
 * The pools a hull reads, and the size in metres of the map they span. One
 * pair for the page: `setHullPools` writes it, each frame, for the view that
 * is about to draw.
 */
const UNIFORMS = {
  uHullPools: { value: NO_POOLS as Texture },
  uHullPoolMap: { value: new Vector2(1, 1) },
};

/**
 * The same pair, for the other programs the world pass lights from below: a
 * decorative body reads the pools a hull reads (lifeLight.ts).
 */
export const POOL_UNIFORMS = UNIFORMS;

/** Hand the world pass the pools of the ground it is about to draw over, or none. */
export function setHullPools(pools: Texture | null, widthM = 1, heightM = 1): void {
  UNIFORMS.uHullPools.value = pools ?? NO_POOLS;
  UNIFORMS.uHullPoolMap.value.set(widthM, heightM);
}

/** The texture a hull reads its pools from now, for the test that holds the handover. */
export function hullPools(): Texture {
  return UNIFORMS.uHullPools.value;
}

/**
 * The per-instance attribute a hull's cladding knows itself by: its hull's
 * id, as `SearchlightOccluder.hull` names it, or `NO_HULL` for a structure.
 * The batch that draws the cladding writes it (rosterBatches.ts).
 */
export const HULL_ATTRIBUTE = 'instanceHull';

const VERTEX_HEAD = `
#ifdef USE_INSTANCING
attribute float ${HULL_ATTRIBUTE};
#endif
varying vec3 vHullWorld;
varying float vHullSelf;`;

// A hull is drawn instanced (rosterBatches.ts), and its place is its own
// instance's.
const VERTEX_BODY = `
{
  vec4 hullAt = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    hullAt = instanceMatrix * hullAt;
  #endif
  vHullWorld = ( modelMatrix * hullAt ).xyz;
  // A model drawn alone is no hull in the occluders' list.
  vHullSelf = ${glsl(NO_HULL)};
  #ifdef USE_INSTANCING
    vHullSelf = ${HULL_ATTRIBUTE};
  #endif
}`;

const { LID, POOL, POOL_REACH_M } = HIGH_GRAPHICS.HULL_LIGHT;
const BEAM = HIGH_GRAPHICS.SEARCHLIGHT.HULL;

const FRAGMENT_HEAD = `
uniform sampler2D uHullPools;
uniform vec2 uHullPoolMap;
varying vec3 vHullWorld;
varying float vHullSelf;
${LIT_IRRADIANCE_GLSL}
${SEARCHLIGHT_GLSL}
// The world's light a face looking along \`facing\` takes at \`at\`, both in
// the world's frame.
vec3 echoesHullLight( vec3 facing, vec3 at ) {
  vec3 light = echoesLitIrradiance( facing, at.y ) * ${glsl(LID)};
  // rgb: what the sources put on the ground under this point. a: that
  // ground's height. The light falls by the square of the height over the
  // ground, and comes from below: all of it on a face looking down, a
  // quarter on a flank and none on a back, so it shapes the hull it lights.
  vec4 pool = texture2D( uHullPools, at.xz / uHullPoolMap );
  float over = max( 0.0, at.y - pool.a ) / ${glsl(POOL_REACH_M)};
  float below = 0.5 - 0.5 * facing.y;
  return light + pool.rgb * ( ${glsl(POOL)} * below * below / ( 1.0 + over * over ) );
}`;

// After three has summed the rig's ambient into \`irradiance\` and opened
// \`radiance\` for what a face mirrors.
const FRAGMENT_LIGHT = `
{
  vec3 hullFacing = inverseTransformDirection( geometryNormal, viewMatrix );
  irradiance += echoesHullLight( hullFacing, vHullWorld );
  vec3 hullMirror = inverseTransformDirection(
    reflect( - geometryViewDir, geometryNormal ), viewMatrix );
  // A sky of one radiance lights a face by pi times it.
  radiance += echoesHullLight( hullMirror, vHullWorld ) * RECIPROCAL_PI;
  // The beams that cross this hull, each as three lights a face directly:
  // the surface's own response to a light from one quarter.
  for ( int i = 0; i < ECHOES_SEARCHLIGHTS; i ++ ) {
    if ( i >= uSearchCount ) break;
    vec3 toLamp;
    vec3 beam = echoesSearchBeam( i, vHullWorld, toLamp );
    if ( beam.r + beam.g + beam.b <= 0.0 ) continue;
    // Another own hull in the way, asked before the ground: it is the
    // cheaper of the two, and a face in a hull's shadow reads no height.
    float hullOpen = echoesSearchHullsBut( i, vHullWorld, vHullSelf );
    if ( hullOpen <= 0.0 ) continue;
    IncidentLight searchLight;
    searchLight.color = beam * ( ${glsl(BEAM)} * hullOpen * echoesSearchGround( vHullWorld, uSearchAt[ i ].xyz ) );
    searchLight.direction = normalize( ( viewMatrix * vec4( toLamp, 0.0 ) ).xyz );
    searchLight.visible = true;
    RE_Direct( searchLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
}`;

/** The anchors the patch needs of three's standard program, vertex then fragment. */
export const HULL_LIGHT_ANCHORS = {
  vertex: ['#include <common>', '#include <begin_vertex>'],
  fragment: ['#include <common>', '#include <lights_fragment_begin>'],
} as const;

/** The program with the world's light read into it. Exported for the test that holds the anchors. */
export function patchHullLight(shader: { vertexShader: string; fragmentShader: string }): void {
  const after = (source: string, anchor: string, text: string): string =>
    source.replace(anchor, `${anchor}${text}`);
  const [vCommon, vBegin] = HULL_LIGHT_ANCHORS.vertex;
  const [fCommon, fLight] = HULL_LIGHT_ANCHORS.fragment;
  shader.vertexShader = after(
    after(shader.vertexShader, vCommon, VERTEX_HEAD),
    vBegin,
    VERTEX_BODY
  );
  shader.fragmentShader = after(
    after(shader.fragmentShader, fCommon, FRAGMENT_HEAD),
    fLight,
    FRAGMENT_LIGHT
  );
}

const HULL_LIGHT_KEY = ':hull-light-3';

/**
 * Light one cladding material by the world. A lamp is left as it is. Chained
 * onto whatever hook the material already carries, and keyed after it, as a
 * navy's surface is (navySurface.ts), which it follows on a hull that wears
 * one: the surface leans the normal this reads, and shades the light this
 * adds with the rest of the indirect light.
 */
export function installHullLight(material: MeshStandardMaterial): boolean {
  if (material.emissive.getHex() !== 0) return false;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, UNIFORMS, SEARCHLIGHT_UNIFORMS);
    patchHullLight(shader);
  };
  material.customProgramCacheKey = () => `${key}${HULL_LIGHT_KEY}`;
  material.needsUpdate = true;
  return true;
}

/** Whether `installHullLight` patched this material, as the key says. */
export function takesHullLight(material: MeshStandardMaterial): boolean {
  return material.customProgramCacheKey().includes(HULL_LIGHT_KEY);
}
