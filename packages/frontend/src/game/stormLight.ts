/**
 * What a resonance storm adds to the composite (docs/art-direction.md, "A storm"; #2643): the
 * charge on its floor, what its strikes throw on the ground and the hulls, the rings of sound
 * that bend the floor, and the bank that stands before the world (stormBank.ts). `stormTime.ts`
 * says what each is by now and `storms.ts` writes it here. `highFrame.ts` draws with these
 * only while a storm is awake in the frame, by a program of its own, so a frame with none is
 * drawn by the one it always was.
 *
 * World units are metres in plan and 0.22 of one a metre of depth. It is before the curve and
 * before every mark: a range ring, a lamp and a glyph are drawn after it, so none is bent and
 * none is covered.
 *
 * Its light is the crystals' own, `crystal-seam` (docs/style-neon-noir.md, "World light"),
 * toward white at a strike. It says where the storm is and how far on it is, and no more.
 */

import {
  Color,
  Data3DTexture,
  LinearFilter,
  Matrix4,
  RedFormat,
  RepeatWrapping,
  UnsignedByteType,
  Vector2,
  Vector4,
  type Texture,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { blastHash as hash } from './blastTime.ts';

const { CHARGE, HOME_PX_PER_M, MAX, RING, STRIKE } = HIGH_GRAPHICS.STORM;

/** A number as GLSL writes a float. */
export const stormFloat = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};
const glsl = stormFloat;

/** Crystal stands the storms in the frame may have between them, and the arcs and rings that light it. */
export const STORM_STANDS = 40;
export const STORM_LIGHTS = 8;
export const STORM_RINGS = 6;

const vectors = (n: number): Vector4[] => Array.from({ length: n }, () => new Vector4());

/** Cells a side of the noise's lattice. */
const LATTICE = 32;

/**
 * The lattice every storm's noise is read from. Data, and not a hash in the shader: a hash by
 * `sin` comes out differently on different graphics cards, and the veins on a storm's floor are
 * the world's, so they lie where they lie for every player.
 */
export function stormLattice(): Uint8Array {
  return Uint8Array.from({ length: LATTICE ** 3 }, (_, i) => Math.floor(hash(i, 2643) * 256));
}

function latticeTexture(): Data3DTexture {
  const made = new Data3DTexture(
    stormLattice() as Uint8Array<ArrayBuffer>,
    LATTICE,
    LATTICE,
    LATTICE
  );
  made.name = 'storm-noise';
  made.format = RedFormat;
  made.type = UnsignedByteType;
  made.magFilter = made.minFilter = LinearFilter;
  made.wrapS = made.wrapT = made.wrapR = RepeatWrapping;
  made.unpackAlignment = 1;
  made.needsUpdate = true;
  return made;
}

/**
 * The storms in the frame, nearest first, a slot each. One set for the page, as the blasts' is
 * (blastLight.ts): the view about to draw writes it.
 */
export const STORM_UNIFORMS = {
  uStorms: { value: 0 },
  /** xy its middle, plan metres; z how far it takes hull; w how much of it there is, 0–1. */
  uStormAt: { value: vectors(MAX) },
  /** x its own seconds; y the floor at its middle, world Y; z its charge and w the band at its edge, 0–1. */
  uStormNow: { value: vectors(MAX) },
  /** x the first of its stands and y past the last; z how far its charge has run from each, metres; w how tall its bank is, 0–1. */
  uStormHas: { value: vectors(MAX) },
  /** A crystal stand: xy where; z the light of its pool now, of a whole one at 1. */
  uStormStand: { value: vectors(STORM_STANDS) },
  /** The strike that floods it: xy where; z its power now. */
  uStormFlood: { value: vectors(MAX) },
  /** The arcs that light the frame, the great strikes first: how many, and how many of them are great. */
  uStormArcs: { value: 0 },
  uStormGreats: { value: 0 },
  /** An arc's two ends; `A.w` its power now, and `B.w` how far its light goes, metres. */
  uStormArcA: { value: vectors(STORM_LIGHTS) },
  uStormArcB: { value: vectors(STORM_LIGHTS) },
  uStormRings: { value: 0 },
  /** Pixels of the page to a metre, a metre from the eye. */
  uStormPagePx: { value: 1 },
  /** A ring of sound: xy where it started; z how far it has run, metres; w what is left of it. */
  uStormRing: { value: vectors(STORM_RINGS) },
  /** The crystals' token at full: its strongest channel at 1. */
  uStormInk: { value: new Color(1, 1, 1) },
  uStormViewProj: { value: new Matrix4() },
  tStormNoise: { value: latticeTexture() as Data3DTexture },
  /** What `stormBank.ts` drew, and how many texels it is across and down. */
  tStorm: { value: null as Texture | null },
  uStormSize: { value: new Vector2(1, 1) },
  /** How far a crystal's tip shakes, metres. */
  uStormShake: { value: 0 },
};

/** A strike at its hottest, and its light on what is round it. */
export const STORM_WHITE_GLSL = 'vec3( 0.93, 0.95, 1.0 )';
export const STORM_PALE_GLSL = `mix( uStormInk, ${STORM_WHITE_GLSL}, 0.3 )`;
/** The deeper blue-violet that a crystal's pool has on the ground: what glows and does not strike. */
export const STORM_DEEP_GLSL = '( uStormInk * sqrt( uStormInk ) * 1.1 )';

/** The storms, as every program that draws of them is told of them. */
export const STORM_STATE_GLSL = [
  'uniform int uStorms;',
  ...['At', 'Now', 'Has', 'Flood'].map((name) => `uniform vec4 uStorm${name}[ ${MAX} ];`),
  'uniform vec3 uStormInk;',
].join('\n');

/** A smooth noise, 0 to 1, off the lattice: the card's own filter does the eight reads. */
export const STORM_NOISE_GLSL = [
  'uniform sampler3D tStormNoise;',
  'float echoesStormNoise( vec3 p ) {',
  '  vec3 i = floor( p );',
  '  vec3 f = p - i;',
  // At its one level, by name. Left unnamed, a read needs its neighbours' places as well, and a
  // driver that translates this for Direct3D does it whether or not its branch is taken.
  `  return textureLod( tStormNoise, ( i + f * f * ( 3.0 - 2.0 * f ) + 0.5 ) / ${glsl(LATTICE)}, 0.0 ).r;`,
  '}',
  // A turn about no axis of the lattice (blastMatter.ts `echoesSiltTilt`): a level floor cuts the
  // lattice square on, and from above it showed, in squares.
  'vec3 echoesStormTilt( vec3 p ) {',
  '  return vec3( dot( p, vec3( 0.36, 0.48, - 0.8 ) ), dot( p, vec3( - 0.8, 0.6, 0.0 ) ), dot( p, vec3( 0.48, 0.64, 0.6 ) ) );',
  '}',
  // Where the charge on the floor is up: in patches, which turn over where they lie.
  'float echoesStormPatch( vec2 at, float clock ) {',
  `  return smoothstep( 0.5, 0.82, echoesStormNoise( echoesStormTilt( vec3( at.x * ${glsl(CHARGE.PER_M[3])}, clock * ${glsl(CHARGE.PER_S[3])}, at.y * ${glsl(CHARGE.PER_M[3])} ) ) ) );`,
  '}',
].join('\n');

/** What the strikes throw on a place. */
export const STORM_STRIKE_GLSL = [
  'uniform int uStormArcs;',
  'uniform int uStormGreats;',
  `uniform vec4 uStormArcA[ ${STORM_LIGHTS} ];`,
  `uniform vec4 uStormArcB[ ${STORM_LIGHTS} ];`,
  // The nearest of an arc's own line.
  'vec3 echoesArcNearest( int i, vec3 p ) {',
  '  vec3 a = uStormArcA[ i ].xyz;',
  '  vec3 ab = uStormArcB[ i ].xyz - a;',
  '  return a + ab * clamp( dot( p - a, ab ) / max( dot( ab, ab ), 1.0 ), 0.0, 1.0 );',
  '}',
  // A small one's that is held small in the picture (storms.ts) is the same light drawn in.
  'float echoesArcFall( float d, float reach ) {',
  '  float window = max( 0.0, 1.0 - d / reach );',
  `  d *= max( 1.0, ${glsl(STRIKE.REACH_M[0])} / reach );`,
  '  return window * window / ( 1.0 + d * d / 2500.0 );',
  '}',
  // The few whose light goes a long way.
  'float echoesStormFlood( vec2 at ) {',
  '  float sum = 0.0;',
  `  for ( int i = 0; i < ${MAX}; i ++ ) {`,
  '    if ( i >= uStorms ) break;',
  '    vec2 d = at - uStormFlood[ i ].xy;',
  `    sum += uStormFlood[ i ].z * exp( - dot( d, d ) / ${glsl(STRIKE.FLOOD_M ** 2)} );`,
  '  }',
  '  return sum;',
  '}',
].join('\n');

const EACH_RING = [
  `  for ( int i = 0; i < ${STORM_RINGS}; i ++ ) {`,
  '    if ( i >= uStormRings ) break;',
];

/**
 * The composite's half, after the blasts' (blastLight.ts), whose light on the Lid's it reads.
 * `echoesStormBend` is how far the rings of sound push a pixel's reading of the world.
 * `echoesStormOnWorld` is what the storm throws on a surface, and `echoesStormSeen` the bank
 * and the strikes' glow in the water: rgb what they send, and alpha what they let through.
 */
export const STORM_LIGHT_GLSL = [
  STORM_STATE_GLSL,
  STORM_NOISE_GLSL,
  STORM_STRIKE_GLSL,
  `uniform vec4 uStormStand[ ${STORM_STANDS} ];`,
  'uniform int uStormRings;',
  'uniform float uStormPagePx;',
  `uniform vec4 uStormRing[ ${STORM_RINGS} ];`,
  'uniform mat4 uStormViewProj;',
  'uniform sampler2D tStorm;',
  'uniform vec2 uStormSize;',
  // The storm a place is in, or none. None on any map reaches into another.
  'int echoesStormOver( vec2 at ) {',
  `  for ( int i = 0; i < ${MAX}; i ++ ) {`,
  '    if ( i >= uStorms ) break;',
  '    if ( distance( at, uStormAt[ i ].xy ) < uStormAt[ i ].z ) return i;',
  '  }',
  '  return - 1;',
  '}',
  // The floor of a storm and not what stands over it: 1, and 0 from a little way up.
  'float echoesStormLow( int s, float y ) {',
  `  return 1.0 - smoothstep( ${glsl(CHARGE.UP_M[0])}, ${glsl(CHARGE.UP_M[1])}, y - uStormNow[ s ].y );`,
  '}',
  // The charge: veins that open and close where they lie, in patches, and a band of them at the
  // storm's edge, which ends where the storm does.
  'float echoesStormVeins( vec2 at, float clock, float edge ) {',
  `  float warp = echoesStormNoise( echoesStormTilt( vec3( at.x * ${glsl(CHARGE.PER_M[0])} + 11.0, clock * ${glsl(CHARGE.PER_S[0])}, at.y * ${glsl(CHARGE.PER_M[0])} ) ) );`,
  `  float wide = echoesStormNoise( echoesStormTilt( vec3( at.x * ${glsl(CHARGE.PER_M[1])} + warp * 2.4, clock * ${glsl(CHARGE.PER_S[1])}, at.y * ${glsl(CHARGE.PER_M[1])} + warp * 2.4 ) ) );`,
  `  float fine = echoesStormNoise( echoesStormTilt( vec3( at.x * ${glsl(CHARGE.PER_M[2])} - warp * 1.7, clock * ${glsl(CHARGE.PER_S[2])} + 5.0, at.y * ${glsl(CHARGE.PER_M[2])} - warp * 1.7 ) ) );`,
  '  float a = 1.0 - abs( 2.0 * wide - 1.0 );',
  '  float b = 1.0 - abs( 2.0 * fine - 1.0 );',
  '  float veins = pow( a, 9.0 ) + 0.55 * pow( b, 7.0 ) * a * a;',
  '  return 0.8 * veins * ( 0.08 + echoesStormPatch( at, clock ) + 1.2 * edge ) + 0.1 * edge * edge * ( 0.5 + b );',
  '}',
  // A ring of sound dies as it comes to the storm's edge: carried over it, it drew the edge's own
  // light inward as a hole. And it runs over the floor, so a hull it passes under keeps its shape.
  'float echoesStormRings( vec3 p ) {',
  '  if ( uStormRings == 0 ) return 0.0;',
  '  int s = echoesStormOver( p.xz );',
  '  if ( s < 0 ) return 0.0;',
  `  return echoesStormLow( s, p.y ) * ( 1.0 - smoothstep( ${glsl(RING.DIES[0])}, ${glsl(RING.DIES[1])}, distance( p.xz, uStormAt[ s ].xy ) / uStormAt[ s ].z ) );`,
  '}',
  // How long its wave is drawn there, metres, and its bend and its light by it: no larger on the
  // page than it is from home. From near, the whole of it is a wide flash going by (docs/ui-ux.md
  // §11), and folds a bolt it passes over on itself.
  'float echoesStormLong( vec3 p ) {',
  `  return ${glsl(RING.WAVE_M)} * min( 1.0, ${glsl(HOME_PX_PER_M)} * distance( uEye, p ) / uStormPagePx );`,
  '}',
  // Its crests, each fainter and a wave behind the one before: none ahead of the first.
  'float echoesStormWave( float x ) {',
  '  return exp( - x * x * 0.18 ) * step( x, 1.6 );',
  '}',
  'vec2 echoesStormOnScreen( vec3 p ) {',
  '  vec4 at = uStormViewProj * vec4( p, 1.0 );',
  '  return at.xy / at.w * 0.5 + 0.5;',
  '}',
  'vec2 echoesStormBend( vec3 ground ) {',
  '  vec2 pushed = vec2( 0.0 );',
  '  float runs = echoesStormRings( ground );',
  '  if ( runs <= 0.0 ) return pushed;',
  '  vec2 here = echoesStormOnScreen( ground );',
  '  float wave = echoesStormLong( ground );',
  ...EACH_RING,
  '    vec2 d = ground.xz - uStormRing[ i ].xy;',
  '    float far = length( d );',
  '    float x = ( far - uStormRing[ i ].z ) / wave;',
  `    float push = - sin( x * 1.9 ) * echoesStormWave( x ) * uStormRing[ i ].w * runs * ${glsl(RING.BEND_M / RING.WAVE_M)} * wave;`,
  '    if ( abs( push ) < 0.02 ) continue;',
  '    vec2 out_ = d * ( push / max( far, 1.0 ) );',
  '    pushed += echoesStormOnScreen( ground - vec3( out_.x, 0.0, out_.y ) ) - here;',
  '  }',
  '  return pushed;',
  '}',
  // `lit` is the surface as it stands, which says how pale it is, once what the water between
  // took of it is put back: `spared` is the share it left, and it leaves the storm's the same.
  // An unheard floor is drained and takes less of a storm, but never under about half: a hazard
  // announces itself (docs/ui-ux.md §4.5).
  'vec3 echoesStormOnWorld( vec3 lit, float spared, vec3 ground, vec3 normal ) {',
  `  vec3 pale = ${STORM_PALE_GLSL};`,
  '  vec3 sum = vec3( 0.0 );',
  '  float veins = 0.0;',
  '  int s = echoesStormOver( ground.xz );',
  '  float low = s < 0 ? 0.0 : echoesStormLow( s, ground.y );',
  '  if ( low > 0.0 ) {',
  // Out from each stand on every side as it gathers, and back as it dies. Each keeps a pool of
  // it and no two beat together, so between two of them the light is shared out by how near each
  // is: the nearest's alone would leave an edge halfway.
  '    float nearest = 1e12;',
  '    vec2 pools = vec2( 0.0, 1e-5 );',
  '    int past = int( uStormHas[ s ].y );',
  '    for ( int i = int( uStormHas[ s ].x ); i < past; i ++ ) {',
  '      vec2 d = ground.xz - uStormStand[ i ].xy;',
  '      float far = dot( d, d );',
  '      nearest = min( nearest, far );',
  `      if ( far > ${glsl(9 * CHARGE.POOL_M ** 2)} ) continue;`,
  `      float near = exp( - far / ${glsl(CHARGE.POOL_M ** 2)} );`,
  '      pools += near * vec2( near * uStormStand[ i ].z, 1.0 );',
  '    }',
  '    float clock = uStormNow[ s ].x;',
  '    float runs = uStormHas[ s ].z;',
  '    float charged = uStormNow[ s ].z * low;',
  '    float reached = 1.0 - smoothstep( 0.55 * runs, runs, sqrt( nearest ) );',
  `    float edge = smoothstep( ${glsl(CHARGE.BAND[0])}, ${glsl(CHARGE.BAND[1])}, distance( ground.xz, uStormAt[ s ].xy ) / uStormAt[ s ].z ) * uStormNow[ s ].w;`,
  '    if ( charged * reached > 0.0 ) veins = charged * reached * echoesStormVeins( ground.xz, clock, edge );',
  `    sum += uStormInk * ( ${glsl(CHARGE.LIGHT)} * veins + ${glsl(CHARGE.POOL)} * low * pools.x / pools.y );`,
  '  }',
  // A strike shows the veins it wakes, so the light it lays is no smooth pool.
  `  sum += pale * ( echoesStormFlood( ground.xz ) * ( 0.55 + 0.45 * max( 0.0, normal.y ) ) * ( 1.0 + ${glsl(0.6 * STRIKE.WAKES)} * veins ) );`,
  `  for ( int i = 0; i < ${STORM_LIGHTS}; i ++ ) {`,
  '    if ( i >= uStormArcs ) break;',
  '    vec3 to = echoesArcNearest( i, ground ) - ground;',
  '    float d = length( to );',
  `    sum += pale * ( uStormArcA[ i ].w * echoesArcFall( d, uStormArcB[ i ].w ) * ( 0.25 + 0.75 * max( 0.0, dot( normal, to / max( d, 1.0 ) ) ) ) * ( 1.0 + ${glsl(STRIKE.WAKES)} * veins ) );`,
  '  }',
  '  float ringed = echoesStormRings( ground );',
  '  if ( ringed > 0.0 ) {',
  '    float wave = echoesStormLong( ground );',
  ...EACH_RING.map((line) => `  ${line}`),
  '      float x = ( distance( ground.xz, uStormRing[ i ].xy ) - uStormRing[ i ].z ) / wave;',
  '      float crest = max( 0.0, cos( x * 1.9 ) ) * echoesStormWave( x );',
  `      sum += pale * ( ${glsl(RING.LIGHT)} * uStormRing[ i ].w * ringed * crest * crest );`,
  '    }',
  '  }',
  '  float under = dot( echoesLitIrradiance( vec3( 0.0, 1.0, 0.0 ), ground.y ), vec3( 0.2126, 0.7152, 0.0722 ) ) * 0.3183 * spared;',
  '  return sum * ( spared * clamp( dot( lit, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( under, 1e-6 ), 0.08, 0.15 ) );',
  '}',
  // The bank at full size: the four texels round a pixel, each by how near its own depth is to
  // this one's, so no halo of it lies round a hull.
  'vec4 echoesStormSeen( vec2 uv, float ownM ) {',
  '  vec2 at = uv * uStormSize - 0.5;',
  '  vec2 base = floor( at );',
  '  vec2 f = at - base;',
  '  vec4 sum = vec4( 0.0 );',
  '  float weight = 0.0;',
  '  for ( float y = 0.0; y < 2.0; y ++ ) {',
  '    for ( float x = 0.0; x < 2.0; x ++ ) {',
  '      vec2 c = ( base + vec2( x, y ) + 0.5 ) / uStormSize;',
  '      float share = ( x > 0.5 ? f.x : 1.0 - f.x ) * ( y > 0.5 ? f.y : 1.0 - f.y ) + 1e-3;',
  '      float near = share / ( 1.0 + 0.08 * abs( length( echoesWorldAt( c ) - uEye ) - ownM ) );',
  '      sum += textureLod( tStorm, c, 0.0 ) * near;',
  '      weight += near;',
  '    }',
  '  }',
  '  return sum / weight;',
  '}',
].join('\n');
