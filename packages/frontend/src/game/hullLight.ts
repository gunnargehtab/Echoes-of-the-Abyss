/**
 * The world's light on an own model's cladding (docs/art-direction.md, "What is
 * built at High"; #1814).
 *
 * A contact's model is lit by the shared rig and nothing else, at one strength.
 * An own one's cladding is the world layer's: the world pass draws it
 * (rosterBatches.ts), so the water takes its light as it takes the ground's, and the occlusion,
 * the bloom and the grade reach it. This patch adds the two lights the ground
 * takes and a hull did not, then the lights that reach a hull from beside it:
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
 * - **The rig itself falls with depth** (#2216; docs/art-direction.md, "The
 *   rig falls with depth"): its key and rim, by the water over the model, one
 *   share a model. The rim keeps more, so the outline holds.
 * - **The world's own sources**, each from where it stands (worldLights.ts
 *   `sourceCells`; #2216; docs/art-direction.md, "A hull beside a source").
 *   A pool is the light on the ground under a hull, which for a hull off to
 *   one side of a vent is next to none, so it stood dark beside the glow. A
 *   source is a body of lit water, not a point, so its light is level inside
 *   its glow and a metalled plate answers it with a sheen and no glint. The
 *   pool stays, as what the lit ground throws back up. Read by the fragment's
 *   own place, never by the hull's: a Bastion is longer than a vent reaches.
 * - **An own hull's searchlight** (searchlights.ts), where a beam
 *   crosses the hull: a light with a direction, so it goes through three's
 *   own direct term and a face takes it by where the beam comes from, glint
 *   and all. The ground's shadow falls on it, and so does that of every
 *   other own model the beam's lamp sees (#1928; docs/art-direction.md, "A
 *   hull's shadow on a hull"). In another hull's beam its own never does:
 *   each instance carries its id among the casters (`CASTER_ATTRIBUTE`,
 *   written by rosterBatches.ts), and a point whose own model is the nearest
 *   the lamp is lit. In a beam of its own it does: a beam starts at a lamp on
 *   its hull (#2177), which lights the plate ahead of it and no plate behind
 *   that (#2185; "A hull stands in its own beam").
 * - **A drifting lantern's glow** (lanternSpill.ts; #1861), where the hull
 *   passes within its true-metre reach: wrapped past the terminator through
 *   the surface's own response, with the water's own scatter at the skin, at
 *   the hull's own share. The fleet at rest is 70 true metres under the
 *   deepest lantern and takes nothing.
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
import {
  DataTexture,
  FloatType,
  RGBAFormat,
  ShaderChunk,
  Vector2,
  Vector3,
  type MeshStandardMaterial,
  type Texture,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { LANTERN_SPILL_GLSL, LANTERN_SPILL_UNIFORMS, NO_LANTERN } from './lanternSpill.ts';
import { LIT_IRRADIANCE_GLSL } from './litGround.ts';
import { DEPTH_VISUAL_M_PER_M } from './perspectiveTerrain.ts';
import { CASTER_ATTRIBUTE } from './searchlightCast.ts';
import { NO_CASTER, SEARCHLIGHT_GLSL, SEARCHLIGHT_UNIFORMS } from './searchlights.ts';
import { SOURCE_TEXELS_WIDE, type SourceCells } from './worldLights.ts';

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

/** One cell with no source in it: what a hull reads until a view hands its own over. */
const NO_SOURCES = new DataTexture(new Float32Array(4), 1, 1, RGBAFormat, FloatType);
NO_SOURCES.needsUpdate = true;

/**
 * The sources a hull reads. Apart from `UNIFORMS`, which a decorative body
 * takes whole (lifeLight.ts): it takes the pools and not these.
 */
const SOURCE_UNIFORMS = {
  uHullSources: { value: NO_SOURCES as Texture },
  /** Cells east, cells south, and metres a cell. */
  uHullSourceGrid: { value: new Vector3(1, 1, 1) },
};

/** Hand the world pass the sources of the ground it is about to draw over, or none. */
export function setHullSources(cells: SourceCells | null): void {
  SOURCE_UNIFORMS.uHullSources.value = cells?.texture ?? NO_SOURCES;
  SOURCE_UNIFORMS.uHullSourceGrid.value.set(cells?.cols ?? 1, cells?.rows ?? 1, cells?.cellM ?? 1);
}

/** The texture a hull reads its sources from now, for the test that holds the handover. */
export function hullSources(): Texture {
  return SOURCE_UNIFORMS.uHullSources.value;
}

const VERTEX_HEAD = `
#ifdef USE_INSTANCING
attribute float ${CASTER_ATTRIBUTE};
#endif
varying vec3 vHullWorld;
varying float vHullSelf;
uniform vec3 uHullSeat;
varying vec2 vHullRig;`;

const RIG = HIGH_GRAPHICS.HULL_RIG;

// A hull is drawn instanced (rosterBatches.ts), and its place is its own
// instance's.
const VERTEX_BODY = `
{
  vec4 hullAt = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    hullAt = instanceMatrix * hullAt;
  #endif
  vHullWorld = ( modelMatrix * hullAt ).xyz;
  // A model drawn alone is no caster a map holds.
  vHullSelf = ${glsl(NO_CASTER)};
  #ifdef USE_INSTANCING
    vHullSelf = ${CASTER_ATTRIBUTE};
  #endif
  // One share a model, at its own depth. A drawn metre is 4.5 m of water, so
  // a share taken a fragment would light a Bastion's roof as if it stood
  // 580 m over its foot, and would move with the dolly.
  vec4 hullSeat = vec4( uHullSeat, 1.0 );
  #ifdef USE_INSTANCING
    hullSeat = instanceMatrix * hullSeat;
  #endif
  float hullUnderM = max( 0.0, - ( modelMatrix * hullSeat ).y / ${glsl(DEPTH_VISUAL_M_PER_M)} );
  // x: the key's share. y: the rim's.
  vHullRig = mix( vec2( ${glsl(RIG.KEY_FLOOR)}, ${glsl(RIG.RIM_FLOOR)} ), vec2( 1.0 ), exp( - hullUnderM / ${glsl(RIG.FALLOFF_M)} ) );
}`;

const { LID, POOL, POOL_REACH_M } = HIGH_GRAPHICS.HULL_LIGHT;
const BEAM = HIGH_GRAPHICS.SEARCHLIGHT.HULL;
const { SPILL } = HIGH_GRAPHICS.LIFE.JELLY;
const SOURCE = HIGH_GRAPHICS.HULL_SOURCE;

const FRAGMENT_HEAD = `
uniform sampler2D uHullPools;
uniform vec2 uHullPoolMap;
varying vec3 vHullWorld;
varying float vHullSelf;
varying vec2 vHullRig;
${LIT_IRRADIANCE_GLSL}
${SEARCHLIGHT_GLSL}
${LANTERN_SPILL_GLSL}
uniform highp sampler2D uHullSources;
uniform vec3 uHullSourceGrid;
vec4 echoesSourceTexel( int i ) {
  return texelFetch( uHullSources, ivec2( i % ${SOURCE_TEXELS_WIDE}, i / ${SOURCE_TEXELS_WIDE} ), 0 );
}
// Where the run of sources that can light this plan cell starts, and its length.
ivec2 echoesSourceRun( vec3 at ) {
  ivec2 size = ivec2( uHullSourceGrid.xy + 0.5 );
  ivec2 cell = clamp( ivec2( floor( at.xz / uHullSourceGrid.z ) ), ivec2( 0 ), size - 1 );
  return ivec2( echoesSourceTexel( cell.y * size.x + cell.x ).rg + 0.5 );
}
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
  // the surface's own response to a light from one quarter. Its first read
  // of the ground is its pixel's (searchlights.ts; #1888).
  float hullFirst = echoesSearchFirst( gl_FragCoord.xy );
  for ( int i = 0; i < ECHOES_SEARCHLIGHTS; i ++ ) {
    if ( i >= uSearchCount ) break;
    vec3 toLamp;
    vec3 beam = echoesSearchBeam( i, vHullWorld, toLamp );
    if ( beam.r + beam.g + beam.b <= 0.0 ) continue;
    // What another own model casts on this one, and never this one's own,
    // but in the beam this one throws (#2185): there it asks as a point on no
    // model, by distance alone, so its plate shadows the plate behind.
    // (\`cast\` is a word GLSL keeps for itself.)
    float hullAsks = abs( uSearchAt[ i ].w - vHullSelf ) < 0.5 ? ${glsl(NO_CASTER)} : vHullSelf;
    float castOpen = echoesSearchCast( i, vHullWorld, hullAsks );
    IncidentLight searchLight;
    searchLight.color = beam * ( ${glsl(BEAM)} * castOpen * echoesSearchGround( vHullWorld, uSearchAt[ i ].xyz, hullFirst ) );
    searchLight.direction = normalize( ( viewMatrix * vec4( toLamp, 0.0 ) ).xyz );
    searchLight.visible = true;
    RE_Direct( searchLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
  // The world's own sources, each from where it stands (#2216). Its glow is a
  // body of lit water: level inside its own width, the inverse square past it.
  ivec2 sourceRun = echoesSourceRun( vHullWorld );
  for ( int n = 0; n < sourceRun.y; n ++ ) {
    vec4 sourceAt = echoesSourceTexel( sourceRun.x + 2 * n );
    vec3 toSource = sourceAt.xyz - vHullWorld;
    float away2 = dot( toSource, toSource );
    float window = max( 0.0, 1.0 - away2 / ( sourceAt.w * sourceAt.w ) );
    if ( window <= 0.0 ) continue;
    vec4 sourceGlow = echoesSourceTexel( sourceRun.x + 2 * n + 1 );
    IncidentLight sourceLight;
    sourceLight.color = sourceGlow.rgb * ( window * window * sourceGlow.a * inversesqrt( away2 * away2 + sourceGlow.a * sourceGlow.a ) );
    sourceLight.direction = normalize( ( viewMatrix * vec4( toSource, 0.0 ) ).xyz );
    sourceLight.visible = true;
    // Mirrored as wide as it stands from here, or a metalled plate would
    // answer it with a glint the bloom spreads.
    PhysicalMaterial sourceSkin = material;
    float spread = 0.5 * sqrt( sourceGlow.a / max( away2, sourceGlow.a ) );
    sourceSkin.roughness = sqrt( min( 1.0, material.roughness * material.roughness + spread ) );
    RE_Direct( sourceLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, sourceSkin, reflectedLight );
    // And the lit water's own scatter at the skin, as a lantern's below.
    float sourceFacing = clamp( ( dot( geometryNormal, sourceLight.direction ) + ${glsl(SOURCE.WRAP)} ) / ${glsl(1 + SOURCE.WRAP)}, 0.0, 1.0 );
    // Most of it where the skin is seen edge on, so a flank keeps its ink.
    float sourceEdge = 1.0 - clamp( dot( geometryNormal, geometryViewDir ), 0.0, 1.0 );
    float sourceThrough = mix( ${glsl(SOURCE.THROUGH)}, ${glsl(SOURCE.EDGE)}, sourceEdge * sourceEdge );
    reflectedLight.indirectDiffuse += sourceLight.color * ( sourceThrough * sourceFacing );
  }
  // The lanterns this hull passes (lanternSpill.ts; #1861): the same table
  // every client reads, in runs of slots a sphere test opens, so a fragment
  // prices only the bells that could reach it. A hull is no bell, so it
  // skips none. The ink is dark and a bell is often behind the plate, so the
  // wash lands twice: through the surface's own response, wrapped past the
  // terminator, and as the water's own scatter at the skin — never
  // multiplied by the ink, or a plain keel would swallow it whole.
  for ( int g = 0; g < ECHOES_LANTERN_GROUPS; g ++ ) {
    if ( ! echoesSpillNear( g, vHullWorld ) ) continue;
    for ( int k = 0; k < ECHOES_LANTERN_GROUP; k ++ ) {
      vec3 toBell;
      vec3 spill = echoesLanternSpill( g * ECHOES_LANTERN_GROUP + k, vHullWorld, ${glsl(NO_LANTERN)}, toBell );
      if ( spill.r + spill.g + spill.b <= 0.0 ) continue;
      vec3 spillDir = normalize( ( viewMatrix * vec4( toBell, 0.0 ) ).xyz );
      float spillFacing = clamp( ( dot( geometryNormal, spillDir ) + ${glsl(SPILL.WRAP)} ) / ${glsl(1 + SPILL.WRAP)}, 0.0, 1.0 );
      vec3 spillWash = spill * ( ${glsl(SPILL.HULL)} * spillFacing );
      reflectedLight.directDiffuse += spillWash * BRDF_Lambert( material.diffuseColor );
      reflectedLight.indirectDiffuse += spillWash * ${glsl(SPILL.THROUGH)};
    }
  }
}`;

/** The anchors the patch needs of three's standard program, vertex then fragment. */
export const HULL_LIGHT_ANCHORS = {
  vertex: ['#include <common>', '#include <begin_vertex>'],
  fragment: ['#include <common>', '#include <lights_fragment_begin>'],
} as const;

/** Where three has one directional light in hand, before it shades by it. */
const RIG_LINE = 'getDirectionalLightInfo( directionalLight, directLight );';

/**
 * three's own light sums, with the rig's two lights at this model's shares.
 * three unrolls the loop after this hook runs, so the index is its own
 * UNROLLED_LOOP_INDEX: 0 is the key and the rest the rim, in the order
 * PerspectiveView.ts adds them. Read here and not at import, so a three that
 * moved the line fails the hull that needs it and not every page that loads this.
 */
function fallenRig(): string {
  const chunk = ShaderChunk.lights_fragment_begin;
  if (chunk.split(RIG_LINE).length !== 2) {
    throw new Error('three moved its directional light sum: hullLight.ts scales it');
  }
  return chunk.replace(
    RIG_LINE,
    `${RIG_LINE}\n\t\tdirectLight.color *= ( UNROLLED_LOOP_INDEX == 0 ) ? vHullRig.x : vHullRig.y;`
  );
}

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
  if (!shader.fragmentShader.includes(fLight)) {
    throw new Error('three moved its light sums: hullLight.ts adds to them');
  }
  shader.fragmentShader = after(shader.fragmentShader, fCommon, FRAGMENT_HEAD).replace(
    fLight,
    () => fallenRig() + FRAGMENT_LIGHT
  );
}

const HULL_LIGHT_KEY = ':hull-light-8';

/**
 * Light one cladding material by the world. A lamp is left as it is. Chained
 * onto whatever hook the material already carries, and keyed after it, as a
 * navy's surface is (navySurface.ts), which it follows on a hull that wears
 * one: the surface leans the normal this reads, and shades the light this
 * adds with the rest of the indirect light.
 */
export function installHullLight(material: MeshStandardMaterial, seat = new Vector3()): boolean {
  if (material.emissive.getHex() !== 0) return false;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    // The point of its geometry that stands at the model's own depth.
    shader.uniforms.uHullSeat = { value: seat };
    Object.assign(
      shader.uniforms,
      UNIFORMS,
      SOURCE_UNIFORMS,
      SEARCHLIGHT_UNIFORMS,
      LANTERN_SPILL_UNIFORMS
    );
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
