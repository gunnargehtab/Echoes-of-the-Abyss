/**
 * What an own blast stirs up, at the High graphics quality (docs/art-direction.md, "UI FX";
 * #2512): the silt it throws off the floor, the milk of fine gas in its column, and the
 * bubbles that climb there. `ownBlast.ts` says what each blast is by now.
 *
 * The silt and the milk are matter in the water, so they draw into the scatter pass's
 * target with the arch's dust, against the world's depth and by the same blend
 * (fallDust.ts): they only ever add light, so they cover nothing, and a mark is drawn after
 * them. The bubbles are the player's own effect on the canvas, as a launch's are
 * (ordnanceLayer.ts), and the world's depth hides them.
 *
 * Three draws for any number of blasts: each shape is built once, in metres round a blast
 * at nothing, and an instance reads its own blast's slot of `BLAST_UNIFORMS`.
 *
 * The silt goes outward on every side at once, slows and settles. Lateral motion states a
 * current, and a current carries everything one way (docs/map-visuals.md §8).
 */

import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CircleGeometry,
  CustomBlending,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  OneFactor,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type BufferGeometry,
  type DepthTexture,
  type PerspectiveCamera,
  type WebGLRenderTarget,
  type WebGLRenderer,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import {
  BLAST_LENS_GLSL,
  BLAST_NOISE_GLSL,
  BLAST_UNIFORMS,
  BLAST_WHITE_GLSL,
} from './blastLight.ts';
import { blastHash as hash, GAS_FALLS_S, GAS_TEARS_S, gasAt, SKIRT_BOX } from './blastTime.ts';
import { LIT_IRRADIANCE_GLSL } from './litGround.ts';
import { SEARCHLIGHT_UNIFORMS } from './searchlights.ts';
import { SILT_COLOR } from './siltPlume.ts';

const { BLAST } = HIGH_GRAPHICS;
const { COLUMN, FLASH, GAS, SILT } = BLAST;

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};
const slots = (...names: string[]): string[] =>
  names.map((name) => `uniform vec4 uBlast${name}[ ${BLAST.MAX} ];`);
/** The silt colour, warmed: as it is, under the Lid's blue, it read as snow. */
const TONE = `vec3( ${[SILT_COLOR.r, SILT_COLOR.g, SILT_COLOR.b].map((c, k) => glsl(c * SILT.WARMTH[k]!)).join(', ')} )`;
/** No corner of the shape is on the screen. */
const NOWHERE = 'gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );';
/** Where a pixel's sight line ends: on the world, or at the far plane. */
const TO_WORLD = [
  '  vec2 uv = gl_FragCoord.xy * uTexel;',
  '  vec4 at = uInvViewProj * vec4( uv * 2.0 - 1.0, texture2D( tDepth, uv ).r * 2.0 - 1.0, 1.0 );',
  '  vec3 toWorld = at.xyz / at.w - uEye;',
  '  float tWorld = length( toWorld );',
  '  vec3 ray = toWorld / tWorld;',
];
const AGAINST_WORLD = [
  'uniform sampler2D tDepth;',
  'uniform mat4 uInvViewProj;',
  'uniform vec3 uEye;',
  'uniform vec2 uTexel;',
  'uniform float uReachM;',
];

// ---------------------------------------------------------------- the silt

/** How far past its lip a heap of silt may lie, of how far out that stands, and how high, of its height. */
const SILT_FAR = 1.6;
const SILT_HIGH = 1.75;

const SILT_VERTEX = [
  'attribute float aBlast;',
  'varying float vBlast;',
  ...slots('At', 'Silt', 'Skirt'),
  'void main() {',
  '  vBlast = aBlast;',
  '  int i = int( aBlast + 0.5 );',
  `  if ( uBlastSilt[ i ].z <= 0.0 ) { ${NOWHERE} return; }`,
  '  vec4 skirt = uBlastSkirt[ i ];',
  '  vec3 corner = vec3( uBlastAt[ i ].x + position.x * skirt.z, mix( skirt.x, skirt.y, position.y * 0.5 + 0.5 ), uBlastAt[ i ].z + position.z * skirt.z );',
  '  gl_Position = projectionMatrix * ( viewMatrix * vec4( corner, 1.0 ) );',
  '}',
].join('\n');

const SILT_FRAGMENT = [
  ...AGAINST_WORLD,
  // The drawn ground's height, for a silt that lies on it (searchlights.ts).
  'uniform sampler2D tSearchGround;',
  'uniform vec2 uSearchMap;',
  'uniform vec3 uBlastInk;',
  ...slots('At', 'Glow', 'Skin', 'Silt', 'Skirt'),
  `uniform float uBlastReach[ ${BLAST.MAX} ];`,
  'varying float vBlast;',
  BLAST_NOISE_GLSL,
  // A turn about no axis of the noise's own grid. Level ground cuts the grid square on, and
  // from above the heaps showed it, in squares and crosses.
  'vec3 echoesSiltTilt( vec3 p ) {',
  '  return vec3( dot( p, vec3( 0.36, 0.48, - 0.8 ) ), dot( p, vec3( - 0.8, 0.6, 0.0 ) ), dot( p, vec3( 0.48, 0.64, 0.6 ) ) );',
  '}',
  LIT_IRRADIANCE_GLSL,
  'void main() {',
  '  int i = int( vBlast + 0.5 );',
  '  vec3 heart = uBlastAt[ i ].xyz;',
  '  vec4 silt = uBlastSilt[ i ];',
  '  vec4 skirt = uBlastSkirt[ i ];',
  ...TO_WORLD,
  // The part of the sight line inside the drum the skirt stands in, or nothing.
  '  vec2 o = uEye.xz - heart.xz;',
  `  float reach = silt.x * ${glsl(SILT_FAR)};`,
  '  float a = max( dot( ray.xz, ray.xz ), 1e-6 );',
  '  float b = dot( o, ray.xz );',
  '  float disc = b * b - a * ( dot( o, o ) - reach * reach );',
  '  if ( disc <= 0.0 ) discard;',
  '  float t0 = ( - b - sqrt( disc ) ) / a;',
  '  float t1 = ( - b + sqrt( disc ) ) / a;',
  '  bool slopes = abs( ray.y ) > 1e-5;',
  '  if ( slopes ) {',
  '    float low = ( skirt.x - uEye.y ) / ray.y;',
  '    float high = ( skirt.y - uEye.y ) / ray.y;',
  '    t0 = max( t0, min( low, high ) );',
  '    t1 = min( t1, max( low, high ) );',
  '  }',
  '  t0 = max( t0, 0.0 );',
  '  t1 = min( t1, tWorld );',
  '  if ( t1 <= t0 ) discard;',
  // The silt is thin and the drum is not, so the march closes in on the ground under this line.
  '  if ( slopes ) {',
  '    vec2 into = ( uEye + ray * t0 ).xz;',
  '    vec2 outOf = ( uEye + ray * t1 ).xz;',
  '    float ga = textureLod( tSearchGround, into / uSearchMap, 0.0 ).r;',
  '    float gb = textureLod( tSearchGround, outOf / uSearchMap, 0.0 ).r;',
  '    float gm = textureLod( tSearchGround, 0.5 * ( into + outOf ) / uSearchMap, 0.0 ).r;',
  '    float low = ( min( ga, min( gb, gm ) ) - 3.0 - uEye.y ) / ray.y;',
  `    float high = ( max( ga, max( gb, gm ) ) + silt.y * ${glsl(SILT_HIGH)} - uEye.y ) / ray.y;`,
  '    t0 = max( t0, min( low, high ) );',
  '    t1 = min( t1, max( low, high ) );',
  '    if ( t1 <= t0 ) discard;',
  '  }',
  '  float first = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );',
  // Read about every so many metres. A low line runs hundreds of them through the silt, and
  // read as few times as one from above, its first read showed as a hatching.
  `  int steps = int( clamp( ( t1 - t0 ) / ${glsl(SILT.STEP_M)}, ${glsl(SILT.STEPS[0])}, ${glsl(SILT.STEPS[1])} ) );`,
  '  float dt = ( t1 - t0 ) / float( steps );',
  '  float stepH = dt * abs( ray.y );',
  '  float seed = uBlastSkin[ i ].w * 6.4;',
  '  vec4 glow = uBlastGlow[ i ];',
  '  vec3 sum = vec3( 0.0 );',
  `  for ( int k = 0; k < ${SILT.STEPS[1]}; k ++ ) {`,
  '    if ( k >= steps ) break;',
  '    vec3 p = uEye + ray * ( t0 + ( float( k ) + first ) * dt );',
  // Past the map's edge there is no floor to throw any off.
  '    if ( p.x < 0.0 || p.z < 0.0 || p.x > uSearchMap.x || p.z > uSearchMap.y ) continue;',
  '    float floorY = textureLod( tSearchGround, p.xz / uSearchMap, 0.0 ).r;',
  '    float h = p.y - floorY;',
  `    if ( h < - 1.0 || h > silt.y * ${glsl(SILT_HIGH)} ) continue;`,
  '    vec2 d = p.xz - heart.xz;',
  '    float x = length( d ) / silt.x;',
  `    if ( x > ${glsl(SILT_FAR)} ) continue;`,
  // It rides outward and tumbles as it goes: the noise is read in the silt's own stretched
  // frame, so its heaps are carried out with it and stop when it does. A slow octave heaps
  // it, some 40 m a heap, and a quick one only roughens the heaps.
  `    vec2 was = d * ( skirt.z / ( ${glsl(SKIRT_BOX)} * silt.x ) );`,
  `    float slow = 0.68 * echoesBlastNoise( echoesSiltTilt( vec3( was * ${glsl(SILT.PER_M[0])}, h * 0.02 + silt.w * 0.016 ) ) + seed ) + 0.32 * echoesBlastNoise( echoesSiltTilt( vec3( h * 0.04 - silt.w * 0.03, was * ${glsl(SILT.PER_M[1])} ) ) + seed * 2.0 );`,
  `    float quick = echoesBlastNoise( echoesSiltTilt( vec3( was * ${glsl(SILT.PER_M[2])}, h * 0.14 - silt.w * 0.05 ) ) - seed );`,
  // Clods at first, with clear water between them, and one cloud once they have joined.
  `    float apart = ${glsl(SILT.CLODS)} * ( 1.0 - skirt.w );`,
  `    float heap = smoothstep( ${glsl(SILT.HEAPS[0])} + apart, ${glsl(SILT.HEAPS[1])} + apart, slow );`,
  // It has no edge of its own: it ends where its heaps do, each at its own distance.
  // And it thins out on ground just past the blast's reach: what is thrown rolls on a little,
  // but not up a wall to its top, nor down to a floor the blast never touched.
  `    float off = length( vec3( d.x, floorY - heart.y, d.y ) * ${BLAST_LENS_GLSL} ) / uBlastReach[ i ];`,
  `    float edge = ( 1.0 - smoothstep( 0.8, 1.25, x + ( 0.5 - slow ) * 0.7 + ( 0.5 - quick ) * 0.16 ) ) * ( 1.0 - smoothstep( ${glsl(SILT.LIES[0])}, ${glsl(SILT.LIES[1])}, off ) );`,
  '    if ( edge <= 0.0 ) continue;',
  // Filled from the crater out and a little higher toward the edge. It thins over a step at the
  // least, so no one step decides a pixel.
  `    float top = silt.y * ( 0.72 + 0.28 * x * x ) * mix( ${glsl(SILT.STANDS[0])}, ${glsl(SILT.STANDS[1])}, heap ) * ( 0.7 + 0.6 * quick ) * sqrt( edge );`,
  '    float body = clamp( ( top - h ) / max( 0.38 * top, 1.3 * stepH ), 0.0, 1.0 ) * ( 0.24 * skirt.w + 0.76 * heap ) * edge;',
  '    if ( body <= 0.0 ) continue;',
  // White-hot for the instant. After, its own colour under what comes down from above, paler
  // at a heap's top than in its foot, and the ink only on the side that faces the heart.
  '    vec3 toHeart = heart - p;',
  `    float fall = ${glsl(FLASH.GROUND)} / ( 1.0 + dot( toHeart, toHeart ) / ${glsl(FLASH.CORE_M ** 2)} );`,
  '    float form = ( 0.4 + 0.6 * clamp( h / max( top, 1.0 ), 0.0, 1.0 ) ) * ( 0.5 + 0.5 * heap );',
  `    vec3 lit = echoesLitIrradiance( vec3( 0.0, 0.7, 0.0 ), p.y ) * form + ${BLAST_WHITE_GLSL} * ( glow.x * fall * ${glsl(SILT.WHITE)} ) + uBlastInk * ( glow.y * fall * ${glsl(SILT.INK)} * max( 0.0, 1.0 - 0.8 * x ) );`,
  // And the swim back to the eye, as the water takes any light (water.ts).
  '    float mid = t0 + ( float( k ) + 0.5 ) * dt;',
  '    float swim = uReachM > 0.0 ? exp( - ( mid * mid ) / ( uReachM * uReachM ) ) : 1.0;',
  '    sum += lit * ( body * swim );',
  '  }',
  `  gl_FragColor = vec4( sum * ${TONE} * ( silt.z * dt / 30.0 ), 1.0 );`,
  '}',
].join('\n');

// ---------------------------------------------------------------- the milk

/** Sides of the shape a puff is drawn as (fallDust.ts). */
const SIDES = 8;

const MILK_VERTEX = [
  'attribute float aBlast;',
  // Where a puff is let go, metres from the blast at rest; w: when.
  'attribute vec4 aHome;',
  // How far it goes out, east and south, and up; w: how long it lasts.
  'attribute vec4 aWay;',
  // Its radius at both ends; z: its share of the light; w: its own number, 0 to 60.
  'attribute vec4 aPuff;',
  'uniform float uBlastScale;',
  'uniform vec3 uBlastInk;',
  'uniform vec3 uEye;',
  ...slots('At', 'Glow', 'Front', 'Skin'),
  'varying vec3 vCentre;',
  'varying float vRadius;',
  'varying vec3 vLight;',
  'varying vec3 vInk;',
  'varying vec4 vToHeart;',
  LIT_IRRADIANCE_GLSL,
  'void main() {',
  '  int i = int( aBlast + 0.5 );',
  '  vCentre = vec3( 0.0 );',
  '  vRadius = 1.0;',
  '  vLight = vec3( 0.0 );',
  '  vInk = vec3( 0.0 );',
  '  vToHeart = vec4( 0.0 );',
  '  float age = uBlastAt[ i ].w - aHome.w;',
  '  float t = age / aWay.w;',
  `  if ( age <= 0.0 || t >= 1.0 ) { ${NOWHERE} return; }`,
  '  float turn = uBlastSkin[ i ].w;',
  '  float gone = ( 1.0 - exp( - age * 0.9 ) ) * ( 0.9 + 0.1 * t );',
  '  vec2 out_ = aHome.xz + aWay.xy * gone;',
  '  vec3 off = vec3( out_.x * cos( turn ) - out_.y * sin( turn ), aHome.y + aWay.z * ( 1.0 - exp( - age * 0.45 ) ), out_.x * sin( turn ) + out_.y * cos( turn ) );',
  '  vCentre = uBlastAt[ i ].xyz + off * uBlastScale;',
  '  vRadius = mix( aPuff.x, aPuff.y, 1.0 - ( 1.0 - t ) * ( 1.0 - t ) ) * mix( 0.6, 1.0, gone ) * uBlastScale;',
  '  vec3 toHeart = uBlastAt[ i ].xyz - vCentre;',
  '  vec4 glow = uBlastGlow[ i ];',
  `  float fall = ${glsl(FLASH.GROUND)} / ( 1.0 + dot( toHeart, toHeart ) / ${glsl(FLASH.CORE_M ** 2)} );`,
  `  vec3 lit = echoesLitIrradiance( vec3( 0.0, 0.7, 0.0 ), vCentre.y ) + ${BLAST_WHITE_GLSL} * ( glow.x * fall * ${glsl(COLUMN.MILK_FLASH)} );`,
  '  vec3 tone = mix( vec3( 0.8 ), uBlastInk, 0.35 );',
  // Packed tight at the start it would be a lamp: it shows as it spreads.
  '  float left = 1.0 - t;',
  '  float shows = smoothstep( 0.0, 0.1, age ) * mix( 0.1, 1.0, gone * gone * gone ) * left * sqrt( left ) * aPuff.z * uBlastFront[ i ].w;',
  '  vLight = lit * tone * shows;',
  `  vInk = uBlastInk * tone * ( glow.y * fall * ${glsl(COLUMN.MILK_FLASH)} * shows );`,
  '  vToHeart = vec4( normalize( toHeart ), aPuff.w );',
  // A shape square to the line from the eye, just wide enough to cover the ball (fallDust.ts).
  '  vec3 toCentre = vCentre - uEye;',
  '  float far = length( toCentre );',
  '  if ( far > 1.1 * vRadius ) {',
  '    vec3 ahead = toCentre / far;',
  '    vec3 side = normalize( cross( ahead, abs( ahead.y ) < 0.99 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ) );',
  '    float cover = vRadius * far / sqrt( far * far - vRadius * vRadius );',
  '    gl_Position = projectionMatrix * ( viewMatrix * vec4( vCentre + ( side * position.x + cross( side, ahead ) * position.y ) * cover, 1.0 ) );',
  '  } else {',
  '    gl_Position = vec4( position.xy * 1.5, 0.0, 1.0 );',
  '  }',
  '}',
].join('\n');

const MILK_FRAGMENT = [
  ...AGAINST_WORLD,
  'varying vec3 vCentre;',
  'varying float vRadius;',
  'varying vec3 vLight;',
  'varying vec3 vInk;',
  'varying vec4 vToHeart;',
  BLAST_NOISE_GLSL,
  // A soft ball's density summed along a line through it, exactly (fallDust.ts).
  'float echoesMilkSum( float open, float s ) {',
  '  float s2 = s * s;',
  '  return s * ( open * open - s2 * ( 0.6666667 * open - 0.2 * s2 ) );',
  '}',
  'void main() {',
  ...TO_WORLD,
  '  vec3 fromCentre = uEye - vCentre;',
  '  float along = dot( fromCentre, ray );',
  '  float open = 1.0 - ( dot( fromCentre, fromCentre ) - along * along ) / ( vRadius * vRadius );',
  '  if ( open <= 0.0 ) discard;',
  '  float half_ = sqrt( open );',
  '  float s0 = max( - half_, along / vRadius );',
  '  float s1 = min( half_, ( tWorld + along ) / vRadius );',
  '  if ( s1 <= s0 ) discard;',
  '  float thick = 0.9375 * ( echoesMilkSum( open, s1 ) - echoesMilkSum( open, s0 ) );',
  '  float mid = max( 0.0, 0.5 * ( s0 + s1 ) * vRadius - along );',
  '  float swim = uReachM > 0.0 ? exp( - ( mid * mid ) / ( uReachM * uReachM ) ) : 1.0;',
  // Each ball is eaten at its edge by a noise that rides with it, so the sum is one torn
  // cloud and not a count of balls.
  '  vec3 inside = ( uEye + ray * mid - vCentre ) / vRadius;',
  '  float n = 0.6 * echoesBlastNoise( inside * 1.3 + vToHeart.w ) + 0.4 * echoesBlastNoise( inside * 3.1 - vToHeart.w );',
  '  float body = thick * smoothstep( 0.0, 0.5, thick - 0.42 * ( 1.0 - n ) * ( 1.0 - 0.6 * thick ) + 0.12 ) * ( 0.8 + 0.4 * n );',
  '  float facing = clamp( 0.5 + 0.8 * dot( inside, vToHeart.xyz ), 0.0, 1.0 );',
  '  gl_FragColor = vec4( ( vLight + vInk * facing ) * ( body * swim ), 1.0 );',
  '}',
].join('\n');

// ---------------------------------------------------------------- the bubbles

const BUBBLE_VERTEX = [
  'attribute float aBlast;',
  // Where one is let go, metres from the blast at rest; w: when.
  'attribute vec4 aHome;',
  // How long it lasts; how far it climbs; its width, metres; its own number, 0 to 1.
  'attribute vec4 aWay;',
  // How far the column has spread by its top; how fast it churns; how much it wobbles.
  'attribute vec3 aChurn;',
  'uniform float uBlastScale;',
  'uniform float uPxPerM;',
  'uniform float uReachM;',
  ...slots('At', 'Glow', 'Skin'),
  'varying vec3 vShows;',
  'varying vec2 vShape;',
  'void main() {',
  '  int i = int( aBlast + 0.5 );',
  '  float age = uBlastAt[ i ].w - aHome.w;',
  '  float t = age / aWay.x;',
  '  vShows = vec3( 0.0 );',
  // Rising gas is a flattened cap that wobbles; one in five catches a glint.
  '  vShape = vec2( 1.7 + 0.35 * sin( aWay.w * 61.0 + age * 11.0 ), step( 0.8, fract( aWay.w * 7.3 ) ) );',
  '  gl_PointSize = 0.0;',
  `  if ( age <= 0.0 || t >= 1.0 ) { ${NOWHERE} return; }`,
  // Up in a column that widens as it climbs and turns about its own axis: a churn, and no drift.
  '  float home = uBlastSkin[ i ].w;',
  '  float turn = home + aWay.w * 6.2832 + aChurn.y * age;',
  '  float wide = aChurn.x * pow( t, 0.6 ) + aChurn.z * sin( aWay.w * 40.0 + age * 6.0 );',
  '  vec3 off = vec3( aHome.x * cos( home ) - aHome.z * sin( home ) + cos( turn ) * wide, aHome.y + aWay.y * t * ( 0.75 + 0.25 * t ), aHome.x * sin( home ) + aHome.z * cos( home ) + sin( turn ) * wide );',
  '  vec4 seen = viewMatrix * vec4( uBlastAt[ i ].xyz + off * uBlastScale, 1.0 );',
  '  gl_Position = projectionMatrix * seen;',
  '  float px = aWay.z * ( 1.0 + 0.7 * t ) * uBlastScale * uPxPerM / max( 1.0, - seen.z );',
  '  gl_PointSize = max( 1.6, px );',
  // Thinning as it climbs, and a bubble too small for a pixel is that much fainter and not a dot.
  '  float fine = min( 1.0, px / 1.6 );',
  '  float swim = uReachM > 0.0 ? exp( - ( seen.z * seen.z ) / ( uReachM * uReachM ) ) : 1.0;',
  // Lit by the blast while it burns, and after by the little that comes down from above.
  `  float lit = ${glsl(COLUMN.LIGHT)} * ( ${glsl(COLUMN.LIT[0])} + ${glsl(COLUMN.LIT[1])} * ( uBlastGlow[ i ].x + uBlastGlow[ i ].y ) );`,
  '  vShows = vec3( smoothstep( 0.0, 0.06, age ) * ( 1.0 - t ) * ( 1.0 - t * t ) * swim * fine * fine * lit, px, 0.0 );',
  '}',
].join('\n');

const BUBBLE_FRAGMENT = [
  'uniform vec3 uBlastInk;',
  'varying vec3 vShows;',
  'varying vec2 vShape;',
  'void main() {',
  '  float big = smoothstep( 3.0, 7.0, vShows.y );',
  '  vec2 p = ( gl_PointCoord * 2.0 - 1.0 ) * vec2( 1.0, mix( 1.0, vShape.x, big ) );',
  '  float r = length( p );',
  '  if ( r > 1.0 ) discard;',
  // A large one is a skin that shows at its rim, squashed by its climb, with one glint; a
  // fine one is a mote.
  '  float rim = smoothstep( 0.4, 0.9, r ) * ( 1.0 - smoothstep( 0.9, 1.0, r ) ) * ( 0.6 + 0.4 * p.y );',
  '  float glint = vShape.y * ( 1.0 - smoothstep( 0.0, 0.22, length( p - vec2( - 0.3, - 0.4 ) ) ) );',
  '  float mote = ( 1.0 - r * r ) * 0.7;',
  '  vec3 tint = mix( uBlastInk, vec3( 1.0 ), 0.4 );',
  '  vec3 c = mix( tint * mote, tint * ( 0.07 + 0.32 * rim ) + vec3( 0.3 ) * glint, big );',
  '  gl_FragColor = vec4( c * vShows.x, 1.0 );',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

// ---------------------------------------------------------------- the shapes

/** How wide the gas is torn into the column from, metres. */
const BODY_M = Math.max(6, GAS.RADIUS_M * 0.45);

/** When the `i`th bubble is let go: a gasp at each fall of the gas, and the rest as its last swell tears. */
function letGoAt(i: number): number {
  const lot = hash(i, 19);
  const [first, second] = COLUMN.AT_FALLS;
  if (lot < first) return GAS_FALLS_S[0] + 0.12 * hash(i, 15);
  if (lot < first + second) return GAS_FALLS_S[1] + 0.12 * hash(i, 15);
  return GAS_TEARS_S + (GAS.TEARS_S + COLUMN.LETS_GO_S) * Math.pow(hash(i, 15), 1.4);
}

/** How high the gas's middle has climbed by then, metres. */
const climbedAt = (s: number): number => GAS.RISE_M * gasAt(s).rise;

/** How far from the first of a pair to the second. */
const between = ([from, to]: readonly [number, number], share: number): number =>
  from + (to - from) * share;

/** Every bubble of a blast, as the vertex program reads them. */
export function bubbleFloats(): { home: Float32Array; way: Float32Array; churn: Float32Array } {
  const n = COLUMN.BUBBLES;
  const [home, way, churn] = [
    new Float32Array(n * 4),
    new Float32Array(n * 4),
    new Float32Array(n * 3),
  ];
  for (let i = 0; i < n; i++) {
    const when = letGoAt(i);
    const turn = hash(i, 11) * Math.PI * 2;
    const r = BODY_M * Math.sqrt(hash(i, 12));
    // A few great ones, some middling, and a haze of fine ones that climbs slowest and
    // spreads widest.
    const [great, middling, fine] = COLUMN.KINDS;
    const lot = hash(i, 13);
    const kind = lot < great.SHARE ? great : lot < great.SHARE + middling.SHARE ? middling : fine;
    home.set(
      [
        Math.cos(turn) * r,
        climbedAt(when) + (hash(i, 14) - 0.4) * BODY_M,
        Math.sin(turn) * r,
        when,
      ],
      i * 4
    );
    way.set(
      [
        between(COLUMN.LIFE_S, hash(i, 16)) * kind.LASTS,
        COLUMN.CLIMBS_M * between(kind.CLIMBS, hash(i, 17)),
        between(kind.WIDE_M, hash(i, 14)),
        hash(i, 18),
      ],
      i * 4
    );
    churn.set(
      [
        COLUMN.SPREADS_M * kind.SPREADS * Math.sqrt(hash(i, 20)),
        (hash(i, 29) - 0.5) * 2.4,
        kind.WOBBLES_M,
      ],
      i * 3
    );
  }
  return { home, way, churn };
}

/** One slot's number an instance, for any shape: which blast it is drawn for. */
function perBlast(geometry: InstancedBufferGeometry): InstancedBufferGeometry {
  const slot = Float32Array.from({ length: BLAST.MAX }, (_, i) => i);
  geometry.setAttribute('aBlast', new InstancedBufferAttribute(slot, 1));
  geometry.instanceCount = 0;
  return geometry;
}

const instanced = (from: BufferGeometry): InstancedBufferGeometry =>
  new InstancedBufferGeometry().copy(from as InstancedBufferGeometry);

function bubbleShape(): InstancedBufferGeometry {
  const { home, way, churn } = bubbleFloats();
  const geometry = new InstancedBufferGeometry();
  // Never read: three counts a cloud's points by it.
  const count = new Float32Array(COLUMN.BUBBLES * 3);
  geometry.setAttribute('position', new Float32BufferAttribute(count, 3));
  geometry.setAttribute('aHome', new Float32BufferAttribute(home, 4));
  geometry.setAttribute('aWay', new Float32BufferAttribute(way, 4));
  geometry.setAttribute('aChurn', new Float32BufferAttribute(churn, 3));
  return perBlast(geometry);
}

/** Every puff of a blast's milk, each a flat shape round a disc of radius 1, in one geometry. */
function milkShape(): InstancedBufferGeometry {
  const round = new CircleGeometry(1 / Math.cos(Math.PI / SIDES), SIDES);
  const corners = round.getAttribute('position');
  const index = round.getIndex()!;
  const [position, home, way, puff]: number[][] = [[], [], [], []];
  const faces: number[] = [];
  for (let i = 0; i < COLUMN.MILK; i++) {
    const when = letGoAt(i + 1000);
    const turn = hash(i, 21) * Math.PI * 2;
    const off = BODY_M * 0.7 * Math.sqrt(hash(i, 22));
    const wide = COLUMN.SPREADS_M * 0.7 * Math.sqrt(hash(i, 23));
    const size = BODY_M * (0.7 + 0.6 * hash(i, 25));
    for (const at of index.array) faces.push(at + i * corners.count);
    for (let k = 0; k < corners.count; k++) {
      position!.push(corners.getX(k), corners.getY(k), 0);
      home!.push(
        Math.cos(turn) * off,
        climbedAt(when) + (hash(i, 26) - 0.3) * BODY_M,
        Math.sin(turn) * off,
        when
      );
      way!.push(
        Math.cos(turn) * wide,
        Math.sin(turn) * wide,
        COLUMN.CLIMBS_M * (0.45 + 0.4 * hash(i, 27)) * 1.6,
        between(COLUMN.LIFE_S, hash(i, 24))
      );
      puff!.push(
        size * 0.6,
        size * 1.9,
        COLUMN.MILK_LIGHT * (0.6 + 0.8 * hash(i, 28)),
        hash(i, 30) * 60
      );
    }
  }
  round.dispose();
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(faces);
  geometry.setAttribute('position', new Float32BufferAttribute(position!, 3));
  geometry.setAttribute('aHome', new Float32BufferAttribute(home!, 4));
  geometry.setAttribute('aWay', new Float32BufferAttribute(way!, 4));
  geometry.setAttribute('aPuff', new Float32BufferAttribute(puff!, 4));
  return perBlast(geometry);
}

/** The frame the blasts are about to be seen in. */
export interface BlastView {
  camera: PerspectiveCamera;
  /** The canvas's height in its own pixels, for the size of a bubble. */
  heightPx: number;
  /** The far-zoom readability scale own pieces are drawn at. */
  scale: number;
  /** How far the water reaches this frame, world units; 0 where it hides nothing. */
  reachM: number;
  /** The navy's glow in the palette in use. */
  glow: number;
}

export class BlastMatter {
  /** The silt and the milk: a scene of their own, drawn alone into the scatter pass's target. */
  readonly scene = new Scene();
  /** On the canvas, over the world and hidden by its depth. */
  readonly bubbles: Points<InstancedBufferGeometry, ShaderMaterial>;
  private readonly uniforms = {
    ...BLAST_UNIFORMS,
    tSearchGround: SEARCHLIGHT_UNIFORMS.tSearchGround,
    uSearchMap: SEARCHLIGHT_UNIFORMS.uSearchMap,
    tDepth: { value: null as DepthTexture | null },
    uInvViewProj: { value: new Matrix4() },
    uEye: { value: new Vector3() },
    uTexel: { value: new Vector2(1, 1) },
    uReachM: { value: 0 },
    uBlastScale: { value: 1 },
    uPxPerM: { value: 1 },
  };
  private readonly clouds: Mesh<InstancedBufferGeometry, ShaderMaterial>[];

  constructor() {
    const cloud = (
      name: string,
      geometry: InstancedBufferGeometry,
      vertexShader: string,
      fragmentShader: string
    ): Mesh<InstancedBufferGeometry, ShaderMaterial> => {
      const mesh = new Mesh(
        geometry,
        new ShaderMaterial({
          name,
          uniforms: this.uniforms,
          vertexShader,
          fragmentShader,
          // Light adds to light, over the pass's other volumes, and the world's depth is
          // read in the fragment (lightVolumes.ts).
          transparent: true,
          blending: CustomBlending,
          blendSrc: OneFactor,
          blendDst: OneFactor,
          depthTest: false,
          depthWrite: false,
        })
      );
      // Drawn through the world's camera, whichever layer its pass has it on.
      mesh.layers.enableAll();
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      return mesh;
    };
    // The far faces of the box that holds a skirt, so a camera inside it still draws one.
    const silt = cloud(
      'blast-silt',
      perBlast(instanced(new BoxGeometry(2, 2, 2))),
      SILT_VERTEX,
      SILT_FRAGMENT
    );
    silt.material.side = BackSide;
    this.clouds = [silt, cloud('blast-milk', milkShape(), MILK_VERTEX, MILK_FRAGMENT)];
    this.bubbles = new Points(
      bubbleShape(),
      new ShaderMaterial({
        name: 'blast-bubbles',
        uniforms: this.uniforms,
        vertexShader: BUBBLE_VERTEX,
        fragmentShader: BUBBLE_FRAGMENT,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    this.bubbles.name = 'blast-bubbles';
    this.bubbles.frustumCulled = false;
    this.bubbles.visible = false;
  }

  /** Blasts whose matter is drawn: 0 draws nothing. */
  get count(): number {
    return this.bubbles.geometry.instanceCount;
  }

  /** Per frame, before the draw: how many blasts there are, and the frame they are seen in. */
  update(blasts: number, view: BlastView | null): void {
    for (const { geometry } of [...this.clouds, this.bubbles]) geometry.instanceCount = blasts;
    this.bubbles.visible = blasts > 0;
    if (view === null) return;
    this.uniforms.uBlastScale.value = view.scale;
    this.uniforms.uReachM.value = view.reachM;
    this.uniforms.uPxPerM.value = 0.5 * view.heightPx * view.camera.projectionMatrix.elements[5]!;
  }

  /**
   * Add the silt and the milk to `target`, the scatter pass's, for a frame whose world has
   * `depth`. Nothing is cleared: the other volumes are already there. The renderer's target
   * and clear state are the caller's to restore.
   */
  render(
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    depth: DepthTexture,
    target: WebGLRenderTarget
  ): void {
    this.uniforms.tDepth.value = depth;
    this.uniforms.uInvViewProj.value
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .invert();
    this.uniforms.uEye.value.copy(camera.position);
    this.uniforms.uTexel.value.set(1 / target.width, 1 / target.height);
    renderer.setRenderTarget(target);
    renderer.autoClear = false;
    renderer.render(this.scene, camera);
  }

  dispose(): void {
    for (const { geometry, material } of [...this.clouds, this.bubbles]) {
      geometry.dispose();
      material.dispose();
    }
  }
}
