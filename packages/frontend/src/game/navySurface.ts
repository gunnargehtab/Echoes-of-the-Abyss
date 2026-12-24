/**
 * A navy material's surface, worn by a hull's cladding at the High graphics
 * quality (#1811; docs/art-direction.md, "What is built at High").
 *
 * The image is one tiling relief a navy material, drawn once by
 * tools/hull-models/surface.mjs: red and green its slope along `u` and `v`,
 * blue its height. No model carries it and none is laid out for it. A
 * fragment reads it by its own place on the model in metres, on the three
 * planes of the model's frame, each weighted by how squarely the face looks
 * down that plane's axis. `u` is the keel's axis on the two planes that hold
 * it, which is what lets the drawn patterns say "square to the keel". `v` is
 * the beam from above and from ahead, and the height from the side, so the
 * image's `v` 0 is the model's centreline on a back, a bow and a stern, and
 * its axis along a flank. Ahead, `u` is the height: the owner's call, taken
 * in session on 13 November 2026, after the first cut read that plane the
 * other way up and drew whatever runs along `v` 0 as a band across every bow.
 *
 * Three things reading by place alone gets wrong are mended here, and none
 * costs a tap:
 *
 * - **A flank has no midrib** (#1844). Whatever a pattern draws along `v` 0 came
 *   out along each flank at the hull's axis. A pattern that draws there has a
 *   second image without it (tools/hull-models/surface.mjs `ABEAM`), and the
 *   plane seen from the side reads that one. A surface with no second image
 *   reads its one image on all three planes, as before.
 * - **A pattern that leans is turned over to port** (#2255). A line raked aft
 *   going out to starboard rakes forward going out to port, and the Knights are
 *   exact mirrors by law. A surface whose scale says `mirror` is read at the same
 *   place on both sides of the keel, and the slope along `v` takes port's sign.
 * - **A leaf is level** (#2280). The model's frame puts a fin's rays square to
 *   the keel, so they cross a raked blade, and a rim's grain ticks along it. A
 *   fin's veins are drawn now, on the leaves its navy's trim sheet carries over
 *   its bands, and its rim is plain. So a surface whose scale says `leafV` is
 *   level on a part laid out over that line, whether the part wears the sheet
 *   or not.
 *
 * Two things read it wherever it is worn:
 *
 * - **The normal leans by the slope.** The three planes' slopes are summed as
 *   one rise in the frame they were read in, its part along the face's own
 *   normal is dropped, and the rest tilts the shading normal. Slopes average
 *   down a mip chain to level, so the relief fades with range and does not
 *   shimmer.
 * - **Indirect light follows the height**, about the surface's mean, as an
 *   occlusion map touches only the ambient and the environment
 *   (docs/art-direction.md "Bevels and baked occlusion"). A hollow darkens, a
 *   crest lifts, and the material's own brightness stays where the recolour
 *   put it.
 *
 * And a third where the scale names a `pigment`: **the finish pales with the
 * height**, since a relief of a few centimetres is under a pixel at every conn
 * camera and a vein that is only relief is not seen (#2280). It is one number
 * times the ink, so hue stays the faction's (gate 4), and it takes the light the
 * skin round it takes, so a vein is no lamp. A lamp is refused outright, so its
 * light stays its SIG's (gate 3).
 *
 * Three-free of everything but a type, and free of the asset glob, so the
 * lit table bundles this file to photograph a hull as High draws it
 * (tools/hull-renders/surface.mjs). navySurfaces.ts owns the textures.
 */
import type { MeshStandardMaterial, Texture } from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import type { NavySurfaceScale } from './navySurfaces.generated.ts';

/**
 * One material's surface: its image, the image a face that looks abeam reads
 * when its pattern drew one, and the scale the draw wrote beside them.
 */
export interface NavySurface {
  readonly name: string;
  readonly texture: Texture;
  readonly abeam: Texture | null;
  readonly scale: NavySurfaceScale;
}

/** What a surface's scale asks of the program over reading the image: see `patchNavySurface`. */
export type NavySurfaceTraits = Pick<NavySurfaceScale, 'mirror' | 'leafV' | 'pigment'>;

/** The byte level ground takes in the slope channels (surface.mjs `LEVEL`), as a texel reads it. */
const LEVEL = 128 / 255;
/** A slope channel's reach either side of level, as a texel reads it. */
const REACH = 127 / 255;

const VERTEX_HEAD = `
uniform float uNavyMetres;
varying vec3 vNavyAt;
varying vec3 vNavyNormal;
varying mat3 vNavyFrame;
#ifdef NAVY_LEAF
  varying float vNavyV;
#endif`;

// The model's frame in view space, for the rise a fragment sums there. An
// instanced hull's frame is its own instance's (rosterBatches.ts).
const VERTEX_BODY = `
vNavyAt = position * uNavyMetres;
vNavyNormal = normal;
vNavyFrame = mat3( modelViewMatrix );
#ifdef USE_INSTANCING
  vNavyFrame = vNavyFrame * mat3( instanceMatrix );
#endif
#ifdef NAVY_LEAF
  vNavyV = uv.y;
#endif`;

const FRAGMENT_HEAD = `
uniform sampler2D uNavySurface;
uniform sampler2D uNavyAbeam;
uniform vec4 uNavyScale;
uniform float uNavyAbeamMean;
varying vec3 vNavyAt;
varying vec3 vNavyNormal;
varying mat3 vNavyFrame;
#ifdef NAVY_LEAF
  uniform float uNavyLeafV;
  varying float vNavyV;
#endif
#ifdef NAVY_PIGMENT
  uniform vec4 uNavyPigment;
#endif
float navyHeight;`;

// uNavyScale: tiles a metre, the slope a channel's full reach stands for
// (relief gain included), the cavity's depth, and the height's mean.
// uNavyAbeam is the image the plane seen from the side reads, and
// uNavyAbeamMean its mean: the surface's one image and mean when its pattern
// drew no second. The height is kept about each image's own mean.
// Under NAVY_MIRROR the beam is read to starboard on both sides, and `navyHand`
// is the sign its slope takes: the two planes that hold the beam on `v`.
// Under NAVY_LEAF a part laid out over `uNavyLeafV` weighs nothing on any plane,
// so it neither leans nor shades.
const FRAGMENT_NORMAL = `
{
  vec3 navyFace = normalize( vNavyNormal );
  vec3 navyWeight = pow( abs( navyFace ), vec3( 4.0 ) );
  navyWeight /= navyWeight.x + navyWeight.y + navyWeight.z;
#ifdef NAVY_LEAF
  navyWeight *= step( vNavyV, uNavyLeafV );
#endif
  vec3 navyAt = vNavyAt * uNavyScale.x;
  vec2 navyHand = vec2( 1.0 );
#ifdef NAVY_MIRROR
  navyHand.y = navyAt.z < 0.0 ? - 1.0 : 1.0;
  navyAt.z = abs( navyAt.z );
#endif
  vec3 navyAcross = texture2D( uNavySurface, navyAt.yz ).rgb;
  vec3 navyAbove = texture2D( uNavySurface, navyAt.xz ).rgb;
  vec3 navyAbeam = texture2D( uNavyAbeam, navyAt.xy ).rgb;
  vec2 navySlopeX = ( navyAcross.rg - ${LEVEL} ) * uNavyScale.y * navyHand;
  vec2 navySlopeY = ( navyAbove.rg - ${LEVEL} ) * uNavyScale.y * navyHand;
  vec2 navySlopeZ = ( navyAbeam.rg - ${LEVEL} ) * uNavyScale.y;
  vec3 navyRise = navyWeight.x * vec3( 0.0, navySlopeX.x, navySlopeX.y )
                + navyWeight.y * vec3( navySlopeY.x, 0.0, navySlopeY.y )
                + navyWeight.z * vec3( navySlopeZ.x, navySlopeZ.y, 0.0 );
  navyRise -= navyFace * dot( navyRise, navyFace );
  mat3 navyFrame = mat3( normalize( vNavyFrame[ 0 ] ), normalize( vNavyFrame[ 1 ] ),
                         normalize( vNavyFrame[ 2 ] ) );
  // A two-sided membrane seen from behind stands the other way up.
  normal = normalize( normal - faceDirection * ( navyFrame * navyRise ) );
  navyHeight = dot( navyWeight, vec3( navyAcross.b, navyAbove.b, navyAbeam.b )
                                - vec3( uNavyScale.w, uNavyScale.w, uNavyAbeamMean ) );
}`;

const FRAGMENT_LIGHT = `
{
  float navyShade = 1.0 + uNavyScale.z * navyHeight;
  reflectedLight.indirectDiffuse *= navyShade;
  reflectedLight.indirectSpecular *= navyShade;
}`;

// uNavyPigment: the two heights over the image's mean the pigment runs between,
// as shares of the whole relief, and what the ink is multiplied by at each. The
// height is settled with the normal and the lights read the colour after it.
const FRAGMENT_PIGMENT = `
#ifdef NAVY_PIGMENT
  diffuseColor.rgb *= mix( uNavyPigment.z, uNavyPigment.w,
                           smoothstep( uNavyPigment.x, uNavyPigment.y, navyHeight ) );
#endif`;

/** The anchors the patch needs of three's standard program, vertex then fragment. */
export const NAVY_SURFACE_ANCHORS = {
  vertex: ['#include <common>', '#include <begin_vertex>'],
  fragment: ['#include <common>', '#include <normal_fragment_maps>', '#include <aomap_fragment>'],
} as const;

/** The traits a scale has, by the word the program defines and the cache key carries for each. */
const traitsOf = ({ mirror, leafV, pigment }: NavySurfaceTraits): string[] => [
  ...(mirror === true ? ['mirror'] : []),
  ...(leafV !== undefined ? ['leaf'] : []),
  ...(pigment !== undefined ? ['pigment'] : []),
];

/**
 * The program with the surface read into it. `traits` is the scale's own, and
 * each it has is a word the program defines. Exported for the test that holds
 * the anchors.
 */
export function patchNavySurface(
  shader: { vertexShader: string; fragmentShader: string },
  traits: NavySurfaceTraits = {}
): void {
  const after = (source: string, anchor: string, text: string): string =>
    source.replace(anchor, `${anchor}${text}`);
  const [vCommon, vBegin] = NAVY_SURFACE_ANCHORS.vertex;
  const [fCommon, fNormal, fLight] = NAVY_SURFACE_ANCHORS.fragment;
  const defined = traitsOf(traits)
    .map((trait) => `\n#define NAVY_${trait.toUpperCase()}`)
    .join('');
  shader.vertexShader = after(
    after(shader.vertexShader, vCommon, defined + VERTEX_HEAD),
    vBegin,
    VERTEX_BODY
  );
  shader.fragmentShader = after(
    after(
      after(shader.fragmentShader, fCommon, defined + FRAGMENT_HEAD),
      fNormal,
      FRAGMENT_NORMAL + FRAGMENT_PIGMENT
    ),
    fLight,
    FRAGMENT_LIGHT
  );
}

/** What `uNavyScale` holds for a surface: see `FRAGMENT_NORMAL`. */
export function navySurfaceUniform(scale: NavySurfaceScale): [number, number, number, number] {
  return [
    1 / scale.tileM,
    (scale.slope * HIGH_GRAPHICS.HULL_SURFACE.RELIEF) / REACH,
    HIGH_GRAPHICS.HULL_SURFACE.CAVITY,
    scale.mean,
  ];
}

/** What `uNavyPigment` holds for a pigment over `reliefM` of relief: see `FRAGMENT_PIGMENT`. */
export function navyPigmentUniform(
  { fromM, toM, ground, vein }: NonNullable<NavySurfaceScale['pigment']>,
  reliefM: number
): [number, number, number, number] {
  return [fromM / reliefM, toM / reliefM, ground, vein];
}

/**
 * Put a surface on one cladding material, whose vertices are `metresPerUnit`
 * metres a unit in the model's own frame. A lamp is left as it is. Chained
 * onto whatever hook the material already carries, and keyed after it, so
 * two materials that differ only by this patch never share a program.
 */
export function installNavySurface(
  material: MeshStandardMaterial,
  surface: NavySurface,
  metresPerUnit: number
): boolean {
  if (material.emissive.getHex() !== 0) return false;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  const scale = navySurfaceUniform(surface.scale);
  const { leafV, pigment } = surface.scale;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uNavySurface = { value: surface.texture };
    shader.uniforms.uNavyAbeam = { value: surface.abeam ?? surface.texture };
    shader.uniforms.uNavyAbeamMean = {
      value: surface.abeam === null ? surface.scale.mean : (surface.scale.abeamMean ?? 0),
    };
    shader.uniforms.uNavyScale = { value: scale };
    shader.uniforms.uNavyMetres = { value: metresPerUnit };
    if (leafV !== undefined) shader.uniforms.uNavyLeafV = { value: leafV };
    if (pigment !== undefined)
      shader.uniforms.uNavyPigment = { value: navyPigmentUniform(pigment, surface.scale.reliefM) };
    patchNavySurface(shader, surface.scale);
  };
  const traits = traitsOf(surface.scale).map((trait) => `-${trait}`);
  material.customProgramCacheKey = () => `${key}:navy-surface-3${traits.join('')}`;
  material.userData.navySurface = surface.name;
  material.needsUpdate = true;
  return true;
}
