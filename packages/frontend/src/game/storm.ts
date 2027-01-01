/**
 * #2643's mock-up: a resonance storm you can see. Never merged.
 *
 * `window.__storm = { v, t, ring }` picks a way and may hold the clock:
 *   v     0 as today; 1, 2, 3 the ways in `WAYS`
 *   t     seconds since the north-west storm began to gather, to hold it there; null runs
 *         with the match. 0 to 12 it gathers, to 42 it stands, to 50 it dies down.
 *   ring  what a way leaves of the red ring: 0 nothing, 1 the rim and the countdown, 2 all
 *         of today's, its tint and its inner rings with them
 *
 * The three ways (`WAYS`):
 *   1  the arcs         clear water. The charge runs out over the floor from each crystal stand in
 *                       veins that come up and go dark, and great strikes climb into the water.
 *   2  the cloud        a bank of silt stands at the rim and a low mist lies inside, dark on top,
 *                       lit from under by the charged floor and from inside by the strikes.
 *   3  the whole storm  a head of silt over each stand, the veins, the strikes, rings of sound
 *                       that bend the floor, and shards hanging in it.
 *
 * The rig, and what each place is for:
 *
 *   the cloud      `CLOUD_FRAGMENT`, a march at half size into a target of its own: rgb is the
 *                  light the storm's matter sends, alpha what it lets through, so it can hide
 *                  as well as glow. Before the composite, against the world's depth.
 *   the composite  `STORM_LIGHT_GLSL`: what the arcs throw on the ground and the hulls, what
 *                  the water shows of them, and the ripples that bend the world behind.
 *   the arcs       a ribbon a bolt, full size, in the world pass, so the bloom takes them.
 *   the debris     instanced shards, in the world pass too.
 *   the crystals   the map's own stand in the field; `installStormShake` is in their shader.
 *
 * Every mark, ring, lamp and glyph is drawn after all of it. Everything is a function of the
 * storm's own clock and its id, so every client sees the same storm.
 *
 * World units: metres in plan (x east, z south), and 0.22 of one a metre of depth (y up, the
 * surface at 0). The corner field's floor is at 1,400 m, so y = -308, and a storm 900 m in
 * radius is a wide low drum. It takes hull at every depth inside that radius.
 */

import {
  AddEquation,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Matrix4,
  Mesh,
  OneFactor,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SrcAlphaFactor,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  ZeroFactor,
  type DepthTexture,
  type Material,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { HAZARDS, HazardPhase, type HazardState } from '@echoes/shared';
import { BLAST_NOISE_GLSL } from './blastLight.ts';
import { LIT_IRRADIANCE_GLSL } from './litGround.ts';
import { WORLD_LIGHT } from './palette.ts';
import { SEARCHLIGHT_UNIFORMS } from './searchlights.ts';

// ------------------------------------------------------------------ the hook

export interface StormHook {
  v: number;
  t: number | null;
  ring: number;
}
const OFF: StormHook = { v: 0, t: null, ring: 1 };
export const stormHook = (): StormHook =>
  typeof window === 'undefined'
    ? OFF
    : ((window as unknown as { __storm?: StormHook }).__storm ??= { ...OFF });

const { WARNING_S, ACTIVE_S, DECAY_S } = HAZARDS.STORM;
/** When a storm stands, when it starts to die down, and when it is over, seconds. */
export const STANDS_AT = WARNING_S;
export const DIES_AT = WARNING_S + ACTIVE_S;
export const OVER_AT = WARNING_S + ACTIVE_S + DECAY_S;

/** Seconds since a storm began to gather, or -1 while it sleeps. */
function clockOf(hazard: HazardState): number {
  if (hazard.phase === HazardPhase.Warning) return hazard.progress * WARNING_S;
  if (hazard.phase === HazardPhase.Active) return STANDS_AT + hazard.progress * ACTIVE_S;
  if (hazard.phase === HazardPhase.Decay) return DIES_AT + hazard.progress * DECAY_S;
  return -1;
}

/** The hazards as a held clock would have them: the north-west storm at `t`, the rest asleep. */
export function stagedHazards(hazards: HazardState[]): HazardState[] {
  const { t } = stormHook();
  if (t === null) return hazards;
  return hazards.map((hazard) => {
    if (hazard.kind !== 'resonance-storm') return hazard;
    const asleep = { ...hazard, phase: HazardPhase.Dormant, progress: 0, remainingS: 50 };
    if (hazard.x > 2000 || hazard.y > 2000 || t < 0 || t >= OVER_AT) return asleep;
    if (t < STANDS_AT) {
      return {
        ...hazard,
        phase: HazardPhase.Warning,
        progress: t / WARNING_S,
        remainingS: STANDS_AT - t,
      };
    }
    if (t < DIES_AT) {
      const progress = (t - STANDS_AT) / ACTIVE_S;
      return { ...hazard, phase: HazardPhase.Active, progress, remainingS: DIES_AT - t };
    }
    return {
      ...hazard,
      phase: HazardPhase.Decay,
      progress: (t - DIES_AT) / DECAY_S,
      remainingS: OVER_AT - t,
    };
  });
}

// ------------------------------------------------------------------ the ways

/** One way the storm may look. Everything here is the look author's to change. */
interface Way {
  name: string;
  /** The cloud: how thick; how high over the floor at the rim and inside. */
  cloud: number;
  rimHigh: number;
  midHigh: number;
  /** How much of the inside its low mist covers, 0 to 1. */
  mist: number;
  /** How much the charged floor lights the cloud from below. */
  cloudGlow: number;
  /** The charge on the floor: its veins' light, and the band of it at the rim. */
  veins: number;
  rim: number;
  /** Arcs: how many of the small ones are drawn, 0 to 1; how bright; how wide, metres. */
  arcs: number;
  arcLight: number;
  arcWide: number;
  /** How high a great strike climbs into the water, world units, and how far its light goes. */
  climb: number;
  reach: number;
  /** How bright the few strikes are that light a wide stretch of the field. */
  flood: number;
  /** The ripples' bend, metres, and their light. */
  ripple: number;
  rippleLight: number;
  /** Shards afloat, 0 to 1. */
  debris: number;
  /** How far a crystal shakes, metres at its tip. */
  shake: number;
}

export const WAYS: Record<number, Way> = {
  1: {
    name: 'the arcs',
    cloud: 0,
    rimHigh: 0,
    midHigh: 0,
    mist: 0,
    cloudGlow: 0,
    veins: 1,
    rim: 1,
    arcs: 1,
    arcLight: 1,
    arcWide: 2.4,
    climb: 210,
    reach: 620,
    flood: 1,
    ripple: 0,
    rippleLight: 0,
    debris: 0,
    shake: 1.2,
  },
  2: {
    name: 'the cloud',
    cloud: 1,
    rimHigh: 105,
    midHigh: 30,
    mist: 1,
    cloudGlow: 1,
    veins: 0.5,
    rim: 0.6,
    arcs: 0.6,
    arcLight: 0.9,
    arcWide: 2.2,
    climb: 80,
    reach: 560,
    flood: 1,
    ripple: 0,
    rippleLight: 0,
    debris: 0,
    shake: 1.2,
  },
  3: {
    name: 'the whole storm',
    cloud: 1,
    rimHigh: 105,
    midHigh: 0,
    mist: 0,
    cloudGlow: 1,
    veins: 1,
    rim: 1,
    arcs: 1,
    arcLight: 1,
    arcWide: 2.4,
    climb: 210,
    reach: 620,
    flood: 1,
    ripple: 30,
    rippleLight: 1.6,
    debris: 1,
    shake: 1.2,
  },
};

// ------------------------------------------------------------- small arithmetic

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (from: number, to: number, x: number): number => {
  const t = clamp01((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/** A stable 0–1 from a number and a salt. */
function hash(i: number, salt: number): number {
  let h = Math.imul((i + 1) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
}

/** How much of a storm there is: it builds as it gathers, stands level, and dies away. */
export function levelAt(t: number): number {
  if (t <= 0 || t >= OVER_AT) return 0;
  if (t < STANDS_AT) return 0.08 + 0.92 * smooth(0, STANDS_AT, t);
  return 1 - smooth(DIES_AT, OVER_AT, t);
}

// ------------------------------------------------- when the arcs strike, as they sound

/** Arcs a second at the first of the gathering and once it stands (audio/storm.ts `RATE_HZ`). */
const [SLOW_HZ, FAST_HZ] = [1.6, 6];
const GATHERED = ((SLOW_HZ + FAST_HZ) / 2) * WARNING_S;
const STOOD = GATHERED + FAST_HZ * ACTIVE_S;
/** How many arcs there have been by `t`, and when the nth was. */
function arcsBy(t: number): number {
  if (t <= 0) return 0;
  if (t < STANDS_AT) return SLOW_HZ * t + ((FAST_HZ - SLOW_HZ) * t * t) / (2 * WARNING_S);
  if (t < DIES_AT) return GATHERED + FAST_HZ * (t - STANDS_AT);
  const u = Math.min(DECAY_S, t - DIES_AT);
  return STOOD + FAST_HZ * u - ((FAST_HZ - SLOW_HZ) * u * u) / (2 * DECAY_S);
}
function arcAt(n: number): number {
  if (n < GATHERED) {
    const a = (FAST_HZ - SLOW_HZ) / (2 * WARNING_S);
    return (-SLOW_HZ + Math.sqrt(SLOW_HZ * SLOW_HZ + 4 * a * n)) / (2 * a);
  }
  if (n < STOOD) return STANDS_AT + (n - GATHERED) / FAST_HZ;
  const a = (FAST_HZ - SLOW_HZ) / (2 * DECAY_S);
  return (
    DIES_AT + (FAST_HZ - Math.sqrt(Math.max(0, FAST_HZ * FAST_HZ - 4 * a * (n - STOOD)))) / (2 * a)
  );
}

// ------------------------------------------------------------- the shared uniforms

/** Storms drawn at once: a map has four, a kilometre and more apart. */
const STORMS = 2;
/** Arcs that light the frame at once, the great ones first; and ripples that bend it. */
const LIGHTS = 8;
const RIPPLES = 6;
/** Crystal stands a cloud may stand a head over. */
const HEADS = 10;
const vectors = (n: number): Vector4[] => Array.from({ length: n }, () => new Vector4());

/** One set for the page, kept over a swap: the crystals' programs hold it (`installStormShake`). */
function kept<T extends object>(made: T): T {
  const page = globalThis as unknown as { __stormUniforms?: T };
  const had = page.__stormUniforms;
  if (had === undefined) return (page.__stormUniforms = made);
  const sizeOf = (u: unknown): unknown => (u as { value?: unknown[] }).value?.length;
  for (const key of Object.keys(made) as (keyof T)[]) {
    if (!(key in had) || sizeOf(had[key]) !== sizeOf(made[key])) had[key] = made[key];
  }
  return had;
}

export const STORM_UNIFORMS = kept({
  /** x, z the middle; z its radius; w how much of it there is, 0 to 1. */
  uStorm: { value: vectors(STORMS) },
  /** x its own seconds; y the floor at its middle, world Y; z how far its floor has set in, and w the band at its rim. */
  uStormClock: { value: vectors(STORMS) },
  /** An arc's two ends; `A.w` its power now, `B.w` how far its light goes, metres. */
  uStormArcA: { value: vectors(LIGHTS) },
  uStormArcB: { value: vectors(LIGHTS) },
  uStormArcs: { value: 0 },
  /** How many of the first of those are great strikes: the cloud takes only these. */
  uStormGreat: { value: 0 },
  /** xyz where a ripple started; w how far it has run, metres. And x its strength. */
  uStormRipple: { value: vectors(RIPPLES) },
  uStormRippleNow: { value: vectors(RIPPLES) },
  uStormRipples: { value: 0 },
  /** The crystal's own light (docs/style-neon-noir.md, "World light": `crystal-seam`). */
  uStormInk: { value: new Color(1, 1, 1) },
  uStormViewProj: { value: new Matrix4() },
  tStorm: { value: null as Texture | null },
  uStormSize: { value: new Vector2(1, 1) },
  uStormCloud: { value: 0 },
  /** x the floor's veins, y the band of them at the rim, z how much a strike shows them. */
  uStormFloor: { value: new Vector4() },
  /** A strike that lights a wide stretch of the field: x, z where; z how far, metres; w its power now. */
  uStormFlood: { value: vectors(STORMS) },
  /** A crystal stand in a storm: x, z where; z its storm and its own turn, 0 to 1, after the point; w how far its charge has run, metres. */
  uStormStand: { value: vectors(HEADS) },
  uStormStands: { value: 0 },
  /** The crystals' shake, metres at the tip, and its clock. */
  uStormShake: { value: new Vector2(0, 0) },
});

/** Near white, for the heart of a bolt. */
const WHITE_GLSL = 'vec3( 0.93, 0.95, 1.0 )';
const INKED = `mix( uStormInk, ${WHITE_GLSL}, 0.3 )`;
/** The deeper blue-violet a crystal's pool has on the ground: what glows and does not strike. */
const DEEP = '( uStormInk * sqrt( uStormInk ) * 1.1 )';

/** What an arc throws on a point `p`, and how near it is: by the nearest of its own line. */
const ARC_LIGHT_GLSL = [
  `uniform vec4 uStormArcA[ ${LIGHTS} ];`,
  `uniform vec4 uStormArcB[ ${LIGHTS} ];`,
  'uniform int uStormArcs;',
  'uniform int uStormGreat;',
  `uniform vec4 uStormFlood[ ${STORMS} ];`,
  'float echoesStormFlood( vec2 xz ) {',
  '  float sum = 0.0;',
  `  for ( int i = 0; i < ${STORMS}; i ++ ) {`,
  '    vec2 d = xz - uStormFlood[ i ].xy;',
  '    sum += uStormFlood[ i ].w * exp( - dot( d, d ) / ( uStormFlood[ i ].z * uStormFlood[ i ].z ) );',
  '  }',
  '  return sum;',
  '}',
  'uniform vec3 uStormInk;',
  'vec3 echoesArcNearest( int i, vec3 p ) {',
  '  vec3 a = uStormArcA[ i ].xyz;',
  '  vec3 ab = uStormArcB[ i ].xyz - a;',
  '  return a + ab * clamp( dot( p - a, ab ) / max( dot( ab, ab ), 1.0 ), 0.0, 1.0 );',
  '}',
  'float echoesArcFall( float d, float reach ) {',
  '  float window = max( 0.0, 1.0 - d / reach );',
  '  return window * window / ( 1.0 + d * d / 2500.0 );',
  '}',
].join('\n');

/**
 * The charge a storm lays on its floor, 0 to 1 and over: thin veins that open and close where
 * they lie, in patches that come up and go dark, and a band of them at the rim, which ends
 * where the storm does. `w` is the patch alone, which the cloud over it is lit by.
 */
const FLOOR_GLSL = [
  // A turn about no axis of the noise's own grid (blastMatter.ts `echoesSiltTilt`): a level
  // floor cuts the grid square on, and from above it shows in squares.
  'vec3 echoesStormTilt( vec3 p ) {',
  '  return vec3( dot( p, vec3( 0.36, 0.48, - 0.8 ) ), dot( p, vec3( - 0.8, 0.6, 0.0 ) ), dot( p, vec3( 0.48, 0.64, 0.6 ) ) );',
  '}',
  'float echoesStormPatch( vec2 xz, float clock ) {',
  '  return smoothstep( 0.5, 0.82, echoesBlastNoise( echoesStormTilt( vec3( xz.x * 0.0042, clock * 0.55, xz.y * 0.0042 ) ) ) );',
  '}',
  'float echoesStormVeins( vec2 xz, float clock, float x, float rim ) {',
  '  float warp = echoesBlastNoise( echoesStormTilt( vec3( xz.x * 0.006 + 11.0, clock * 0.12, xz.y * 0.006 ) ) );',
  '  float wide = echoesBlastNoise( echoesStormTilt( vec3( xz.x * 0.011 + warp * 2.4, clock * 0.16, xz.y * 0.011 + warp * 2.4 ) ) );',
  '  float fine = echoesBlastNoise( echoesStormTilt( vec3( xz.x * 0.037 - warp * 1.7, clock * 0.4 + 5.0, xz.y * 0.037 - warp * 1.7 ) ) );',
  '  float a = 1.0 - abs( 2.0 * wide - 1.0 );',
  '  float b = 1.0 - abs( 2.0 * fine - 1.0 );',
  '  float veins = pow( a, 9.0 ) + 0.55 * pow( b, 7.0 ) * a * a;',
  '  float patch_ = echoesStormPatch( xz, clock );',
  '  float band = smoothstep( 0.9, 0.995, x ) * rim;',
  '  return 0.8 * veins * ( 0.08 + patch_ + 1.2 * band ) + 0.1 * band * band * ( 0.5 + b );',
  '}',
].join('\n');

/** The composite's half. */
export const STORM_LIGHT_GLSL = [
  ARC_LIGHT_GLSL,
  BLAST_NOISE_GLSL,
  FLOOR_GLSL,
  'uniform sampler2D tStorm;',
  'uniform vec2 uStormSize;',
  'uniform float uStormCloud;',
  `uniform vec4 uStorm[ ${STORMS} ];`,
  `uniform vec4 uStormClock[ ${STORMS} ];`,
  'uniform vec4 uStormFloor;',
  `uniform vec4 uStormStand[ ${HEADS} ];`,
  'uniform int uStormStands;',
  `uniform vec4 uStormRipple[ ${RIPPLES} ];`,
  `uniform vec4 uStormRippleNow[ ${RIPPLES} ];`,
  'uniform int uStormRipples;',
  'uniform mat4 uStormViewProj;',
  LIT_IRRADIANCE_GLSL,
  'vec3 echoesStormOnWorld = vec3( 0.0 );',
  'float echoesStormSwim( float far ) {',
  '  return uReachM > 0.0 ? exp( - ( far * far ) / ( uReachM * uReachM ) ) : 1.0;',
  '}',
  'vec2 echoesStormOnScreen( vec3 p ) {',
  '  vec4 at = uStormViewProj * vec4( p, 1.0 );',
  '  return at.xy / at.w * 0.5 + 0.5;',
  '}',
  // A ring of sound is three crests, each fainter, a wave's length behind the one before.
  'float echoesStormWave( float far, float run, out float slope ) {',
  '  float x = ( far - run ) / 22.0;',
  '  float hull = exp( - x * x * 0.18 ) * step( x, 1.6 );',
  '  slope = - sin( x * 1.9 ) * hull;',
  '  return cos( x * 1.9 ) * hull;',
  '}',
  // A ring of sound dies as it comes to the rim: 1 well inside a storm, and 0 from just short of
  // where it ends. Carried over it, a ring drew the rim's own edge inward as a dark hole. And it
  // runs over the floor alone: a hull that it passes under keeps its shape.
  'float echoesStormInside( vec3 p ) {',
  '  float inside = 0.0;',
  `  for ( int s = 0; s < ${STORMS}; s ++ ) {`,
  '    if ( uStorm[ s ].w <= 0.0 ) continue;',
  '    float low = 1.0 - smoothstep( 6.0, 22.0, p.y - uStormClock[ s ].y );',
  '    inside = max( inside, low * ( 1.0 - smoothstep( 0.8, 0.94, length( p.xz - uStorm[ s ].xy ) / uStorm[ s ].z ) ) );',
  '  }',
  '  return inside;',
  '}',
  // Where the pixel reads the world from: each ripple is a low wave over the ground.
  'vec2 echoesStormBend( vec2 uv, vec3 ground, bool solid ) {',
  '  vec2 seen = uv;',
  '  float inside = solid && uStormRipples > 0 ? echoesStormInside( ground ) : 0.0;',
  '  if ( inside <= 0.0 ) return seen;',
  `  for ( int i = 0; i < ${RIPPLES}; i ++ ) {`,
  '    if ( i >= uStormRipples ) break;',
  '    vec2 d = ground.xz - uStormRipple[ i ].xz;',
  '    float far = length( d );',
  '    float slope;',
  '    echoesStormWave( far, uStormRipple[ i ].w, slope );',
  '    float push = slope * uStormRippleNow[ i ].x * uStormRippleNow[ i ].y * inside;',
  '    if ( abs( push ) < 0.02 ) continue;',
  '    vec3 out_ = vec3( d.x, 0.0, d.y ) / max( far, 1.0 );',
  '    seen += echoesStormOnScreen( ground - out_ * push ) - uv;',
  '  }',
  '  return clamp( seen, vec2( 0.001 ), vec2( 0.999 ) );',
  '}',
  // The cloud at full size: the four texels round the pixel, each by how near its own depth
  // is to this one's, so no halo of it lies round a hull.
  'vec4 echoesStormCloud( vec2 uv, float ownM ) {',
  '  vec2 at = uv * uStormSize - 0.5;',
  '  vec2 base = floor( at );',
  '  vec2 f = at - base;',
  '  vec4 sum = vec4( 0.0 );',
  '  float weight = 0.0;',
  '  for ( int k = 0; k < 4; k ++ ) {',
  '    vec2 o = vec2( float( k - ( k / 2 ) * 2 ), float( k / 2 ) );',
  '    vec2 c = ( base + o + 0.5 ) / uStormSize;',
  '    float far = length( echoesWorldAt( c ) - uEye );',
  '    vec2 w = mix( 1.0 - f, f, o );',
  '    float k_ = ( w.x * w.y + 1e-3 ) / ( 1.0 + abs( far - ownM ) * 0.08 );',
  '    sum += texture2D( tStorm, c ) * k_;',
  '    weight += k_;',
  '  }',
  '  return sum / weight;',
  '}',
  // `lit` is the surface as it stands, which says how pale it is. What the water shows is
  // returned, and what the surface takes is left in `echoesStormOnWorld`.
  'vec3 echoesStormLight( vec3 lit, vec3 eye, vec3 ray, vec3 ground, vec3 normal, bool solid, float tWorld ) {',
  '  vec3 medium = vec3( 0.0 );',
  '  vec3 onWorld = vec3( 0.0 );',
  `  vec3 ink = ${INKED};`,
  // The floor's own charge, on the floor and nothing that stands over it.
  '  float veins = 0.0;',
  '  if ( solid && uStormFloor.x > 0.0 ) {',
  '    float pools = 0.0;',
  `    for ( int s = 0; s < ${STORMS}; s ++ ) {`,
  '      if ( uStorm[ s ].w <= 0.0 ) continue;',
  '      float x = length( ground.xz - uStorm[ s ].xy ) / uStorm[ s ].z;',
  '      if ( x >= 1.0 ) continue;',
  '      float clock = uStormClock[ s ].x;',
  '      float low = 1.0 - smoothstep( 6.0, 22.0, ground.y - uStormClock[ s ].y );',
  // The charge runs out from each stand on every side as the storm gathers, and back as it dies;
  // and each stand keeps a pool of it, which beats. The band at the rim closes as the storm sets in.
  '      float run = 0.0;',
  `      for ( int i = 0; i < ${HEADS}; i ++ ) {`,
  '        if ( i >= uStormStands ) break;',
  '        if ( int( uStormStand[ i ].z ) != s ) continue;',
  '        float own = fract( uStormStand[ i ].z );',
  '        float d = distance( ground.xz, uStormStand[ i ].xy );',
  '        float reach = uStormStand[ i ].w;',
  '        run = max( run, 1.0 - smoothstep( 0.55 * reach, reach, d ) );',
  '        float beat = 0.6 + 0.4 * sin( clock * ( 5.0 + 6.0 * own ) + 40.0 * own );',
  '        pools += low * beat * min( 1.0, reach / 300.0 ) * exp( - d * d / 3600.0 );',
  '      }',
  '      veins += uStormClock[ s ].z * sqrt( uStorm[ s ].w ) * low * run * echoesStormVeins( ground.xz, clock, x, uStormFloor.y * uStormClock[ s ].w );',
  '    }',
  '    onWorld += uStormInk * ( uStormFloor.x * veins + uStormFloor.w * pools );',
  '  }',
  // A strike that lights the field shows the veins it wakes, far out.
  '  if ( solid ) onWorld += ink * ( echoesStormFlood( ground.xz ) * ( 0.55 + 0.45 * max( 0.0, normal.y ) ) * ( 1.0 + 0.6 * uStormFloor.z * veins ) );',
  `  for ( int i = 0; i < ${LIGHTS}; i ++ ) {`,
  '    if ( i >= uStormArcs ) break;',
  '    float power = uStormArcA[ i ].w;',
  '    float reach = uStormArcB[ i ].w;',
  '    if ( solid ) {',
  '      vec3 to = echoesArcNearest( i, ground ) - ground;',
  '      float d = length( to );',
  // A strike shows the veins it wakes: the light it lays is not a smooth pool.
  '      onWorld += ink * ( power * echoesArcFall( d, reach ) * ( 0.25 + 0.75 * max( 0.0, dot( normal, to / max( d, 1.0 ) ) ) ) * ( 1.0 + uStormFloor.z * veins ) );',
  '    }',
  // In the water, at three places along the arc, each summed along the sight line.
  '    for ( int k = 0; k < 3; k ++ ) {',
  '      vec3 from = eye - mix( uStormArcA[ i ].xyz, uStormArcB[ i ].xyz, 0.15 + 0.35 * float( k ) );',
  '      float b = dot( from, ray );',
  '      float h = sqrt( max( 0.0, dot( from, from ) - b * b ) + 60.0 );',
  '      float seen = ( atan( ( tWorld + b ) / h ) - atan( b / h ) ) / h;',
  '      medium += ink * ( power * 0.12 * seen * exp( - h / ( 0.3 * reach ) ) * echoesStormSwim( clamp( - b, 0.0, tWorld ) ) );',
  '    }',
  '  }',
  '  if ( solid ) {',
  '    float inside = uStormRipples > 0 ? echoesStormInside( ground ) : 0.0;',
  '    for ( int i = 0; i < ' + RIPPLES + '; i ++ ) {',
  '      if ( i >= uStormRipples ) break;',
  '      float slope;',
  '      float crest = echoesStormWave( length( ground.xz - uStormRipple[ i ].xz ), uStormRipple[ i ].w, slope );',
  '      onWorld += ink * ( uStormRippleNow[ i ].z * inside * max( 0.0, crest ) * max( 0.0, crest ) );',
  '    }',
  '    float under = dot( echoesLitIrradiance( vec3( 0.0, 1.0, 0.0 ), ground.y ), vec3( 0.2126, 0.7152, 0.0722 ) ) * 0.3183;',
  '    onWorld *= clamp( dot( lit, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( under, 1e-4 ), 0.08, 0.15 );',
  '  }',
  '  echoesStormOnWorld = onWorld;',
  '  return medium;',
  '}',
].join('\n');

// ------------------------------------------------------------------ the cloud

const CLOUD_VERTEX = [
  `uniform vec4 uStorm[ ${STORMS} ];`,
  'uniform vec2 uCloudY;',
  'attribute float aStorm;',
  'varying float vStorm;',
  'void main() {',
  '  vStorm = aStorm;',
  '  vec4 storm = uStorm[ int( aStorm + 0.5 ) ];',
  '  if ( storm.w <= 0.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }',
  '  vec3 corner = vec3( storm.x + position.x * storm.z * 1.1, mix( uCloudY.x, uCloudY.y, position.y * 0.5 + 0.5 ), storm.y + position.z * storm.z * 1.1 );',
  '  gl_Position = projectionMatrix * ( viewMatrix * vec4( corner, 1.0 ) );',
  '}',
].join('\n');

const STEPS = 48;
const CLOUD_FRAGMENT = [
  'uniform sampler2D tDepth;',
  'uniform mat4 uInvViewProj;',
  'uniform vec3 uEye;',
  'uniform vec2 uTexel;',
  'uniform float uReachM;',
  // The drawn ground's height (searchlights.ts).
  'uniform sampler2D tSearchGround;',
  'uniform vec2 uSearchMap;',
  'uniform vec2 uCloudY;',
  /** x how thick; y how high at the rim and z inside, world units; w the floor's light in it. */
  'uniform vec4 uCloudShape;',
  /** x how much of the water's own light its tops take; y how much of the inside its mist covers; z the least it lets through. */
  'uniform vec4 uCloudLook;',
  `uniform vec4 uStorm[ ${STORMS} ];`,
  `uniform vec4 uStormClock[ ${STORMS} ];`,
  'varying float vStorm;',
  ARC_LIGHT_GLSL,
  LIT_IRRADIANCE_GLSL,
  BLAST_NOISE_GLSL,
  FLOOR_GLSL,
  'void main() {',
  '  int s = int( vStorm + 0.5 );',
  '  vec4 storm = uStorm[ s ];',
  '  float clock = uStormClock[ s ].x;',
  '  vec2 uv = gl_FragCoord.xy * uTexel;',
  '  vec4 at = uInvViewProj * vec4( uv * 2.0 - 1.0, texture2D( tDepth, uv ).r * 2.0 - 1.0, 1.0 );',
  '  vec3 toWorld = at.xyz / at.w - uEye;',
  '  float tWorld = length( toWorld );',
  '  vec3 ray = toWorld / tWorld;',
  // The part of the sight line inside the drum.
  '  vec2 o = uEye.xz - storm.xy;',
  '  float a = max( dot( ray.xz, ray.xz ), 1e-6 );',
  '  float b = dot( o, ray.xz );',
  '  float disc = b * b - a * ( dot( o, o ) - storm.z * storm.z );',
  '  if ( disc <= 0.0 ) discard;',
  '  float t0 = ( - b - sqrt( disc ) ) / a;',
  '  float t1 = ( - b + sqrt( disc ) ) / a;',
  '  if ( abs( ray.y ) > 1e-5 ) {',
  '    float low = ( uCloudY.x - uEye.y ) / ray.y;',
  '    float high = ( uCloudY.y - uEye.y ) / ray.y;',
  '    t0 = max( t0, min( low, high ) );',
  '    t1 = min( t1, max( low, high ) );',
  '  }',
  '  t0 = max( t0, 0.0 );',
  '  t1 = min( t1, tWorld );',
  '  if ( t1 <= t0 ) discard;',
  '  float first = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );',
  `  float dt = ( t1 - t0 ) / ${glsl(STEPS)};`,
  '  vec3 sum = vec3( 0.0 );',
  '  float through = 1.0;',
  `  vec3 ink = ${INKED};`,
  `  for ( int k = 0; k < ${STEPS}; k ++ ) {`,
  '    float t = t0 + ( float( k ) + first ) * dt;',
  '    vec3 p = uEye + ray * t;',
  // Past the map's edge there is no floor to raise any off.
  '    vec2 inMap = min( p.xz, uSearchMap - p.xz );',
  '    float edge = smoothstep( 0.0, 90.0, min( inMap.x, inMap.y ) );',
  '    if ( edge <= 0.0 ) continue;',
  '    float h = p.y - textureLod( tSearchGround, p.xz / uSearchMap, 0.0 ).r;',
  '    float x = length( p.xz - storm.xy ) / storm.z;',
  // The bank at the rim stands to the storm's edge and ends there, with a face.
  '    float bank = smoothstep( 0.78, 0.93, x );',
  '    float high = mix( uCloudShape.z, uCloudShape.y, bank ) * ( 0.15 + 0.85 * storm.w );',
  '    if ( h > high * 1.65 || h < - 2.0 ) continue;',
  // It boils: the noise climbs through it, and nothing goes sideways.
  '    float slow = echoesBlastNoise( echoesStormTilt( vec3( p.x * 0.0085, h * 0.016 - clock * 0.2, p.z * 0.0085 ) ) );',
  '    float quick = echoesBlastNoise( echoesStormTilt( vec3( p.x * 0.027, h * 0.05 - clock * 0.5, p.z * 0.027 ) ) + 17.0 );',
  '    float fine = echoesBlastNoise( echoesStormTilt( vec3( p.x * 0.071, h * 0.11 - clock * 0.9, p.z * 0.071 ) ) - 9.0 );',
  '    float body = 0.5 * slow + 0.32 * quick + 0.18 * fine;',
  '    float top = high * ( 0.35 + 1.3 * body );',
  '    float rise = clamp( h / max( top, 1.0 ), 0.0, 1.0 );',
  // Inside the bank the mist is wisps with clear water between, and thin.
  '    float wisp = uCloudLook.y * smoothstep( 0.5, 0.62, 0.55 * slow + 0.45 * quick ) * 0.55;',
  '    float dens = uCloudShape.x * min( 1.0, storm.w * 2.5 ) * edge * mix( wisp, 1.0, bank ) * smoothstep( 0.3, 0.6, body + 0.18 * ( 1.0 - rise ) ) * clamp( ( top - h ) / max( 0.4 * top, 1.0 ), 0.0, 1.0 ) * ( 1.0 - smoothstep( 0.965, 1.0, x ) );',
  '    if ( dens <= 0.001 ) continue;',
  // Lit from under by the charged floor, which comes up and goes dark in patches, and from
  // inside by the great strikes: its top is dark, and is seen against what it hides.
  '    vec3 light = echoesLitIrradiance( vec3( 0.0, 1.0, 0.0 ), p.y ) * ( uCloudLook.x * ( 0.1 + 0.9 * rise * sqrt( rise ) ) * smoothstep( 0.3, 0.75, body ) );',
  `    light += ${DEEP} * ( uCloudShape.w * storm.w * ( 0.25 + 1.75 * echoesStormPatch( p.xz, clock ) ) * 1.5 * exp( - max( h, 0.0 ) / 22.0 ) );`,
  `    for ( int i = 0; i < ${LIGHTS}; i ++ ) {`,
  '      if ( i >= uStormGreat ) break;',
  '      float d = distance( echoesArcNearest( i, p ), p );',
  '      light += uStormInk * ( uStormArcA[ i ].w * echoesArcFall( d, uStormArcB[ i ].w ) * 0.9 );',
  '    }',
  // And a strike that lights the field lights the bank from inside, all of the near of it.
  '    light += uStormInk * ( echoesStormFlood( p.xz ) * 2.2 );',
  '    float took = 1.0 - exp( - dens * dt * 0.035 );',
  '    float swim = uReachM > 0.0 ? exp( - ( t * t ) / ( uReachM * uReachM ) ) : 1.0;',
  '    sum += through * took * swim * light * vec3( 0.34, 0.33, 0.38 ) * 0.3183;',
  '    through *= 1.0 - took;',
  '    if ( through < uCloudLook.z ) break;',
  '  }',
  // A hull standing in it is still a shape.
  '  gl_FragColor = vec4( sum, max( through, uCloudLook.z ) );',
  '}',
].join('\n');

// ------------------------------------------------------------------ the arcs

/** Points a bolt's ribbons may hold, over every arc alive. */
const MAX_POINTS = 6000;
const ARC_VERTEX = [
  'attribute vec3 aPrev;',
  'attribute vec3 aNext;',
  // x which side of the line, -1 or 1; y how wide its heart is, metres; z how bright.
  'attribute vec3 aLine;',
  'uniform float uPxPerM;',
  'uniform float uReachM;',
  'varying float vSide;',
  'varying float vLight;',
  'varying float vGlow;',
  'void main() {',
  '  vec4 here = viewMatrix * vec4( position, 1.0 );',
  '  vec4 before = viewMatrix * vec4( aPrev, 1.0 );',
  '  vec4 after = viewMatrix * vec4( aNext, 1.0 );',
  '  vec2 along = after.xy / max( 1.0, - after.z ) - before.xy / max( 1.0, - before.z );',
  '  vec2 across = length( along ) > 1e-7 ? normalize( vec2( - along.y, along.x ) ) : vec2( 1.0, 0.0 );',
  // Never under a pixel and a half at its heart: thinner, it is that much fainter.
  '  float far = max( 1.0, - here.z );',
  '  float px = aLine.y * uPxPerM / far;',
  '  float wide = max( px, 1.5 ) * far / uPxPerM;',
  '  vSide = aLine.x;',
  '  float swim = uReachM > 0.0 ? exp( - ( far * far ) / ( uReachM * uReachM ) ) : 1.0;',
  // From far off it is a line that is fainter, not a line that is fatter: its glow draws in.
  '  float near = min( 1.0, px / 1.5 );',
  '  vGlow = 1.0 + 2.5 * near * near;',
  '  vLight = aLine.z * near * sqrt( near ) * swim;',
  '  here.xy += across * ( aLine.x * wide * vGlow );',
  '  gl_Position = projectionMatrix * here;',
  '}',
].join('\n');
const ARC_FRAGMENT = [
  'uniform vec3 uStormInk;',
  'varying float vSide;',
  'varying float vLight;',
  'varying float vGlow;',
  'void main() {',
  '  float x = abs( vSide ) * vGlow;',
  '  float heart = 1.0 - smoothstep( 0.35, 0.75, x );',
  '  float glow = exp( - x * x * 0.55 );',
  // Light alone: what the swim left in alpha is the ground's, and stays.
  `  gl_FragColor = vec4( ( ${WHITE_GLSL} * ( heart * 2.2 ) + uStormInk * ( glow * 1.6 ) ) * vLight, 0.0 );`,
  '}',
].join('\n');

/** A bolt's own line between two points, by halving: each middle is thrown aside by its share. */
function bolt(from: Vector3, to: Vector3, seed: number, wild: number, out: Vector3[]): void {
  const n = 32;
  const line: Vector3[] = Array.from({ length: n + 1 });
  line[0] = from.clone();
  line[n] = to.clone();
  const reach = from.distanceTo(to);
  for (let step = n, share = wild; step > 1; step /= 2, share *= 0.56) {
    for (let i = step / 2; i < n; i += step) {
      const mid = line[i - step / 2]!.clone()
        .add(line[i + step / 2]!)
        .multiplyScalar(0.5);
      const throws = reach * share;
      mid.x += (hash(seed + i, 41) - 0.5) * throws;
      mid.y += (hash(seed + i, 42) - 0.5) * throws * 0.6;
      mid.z += (hash(seed + i, 43) - 0.5) * throws;
      line[i] = mid;
    }
  }
  out.push(...line);
}

/** One arc alive. */
interface Arc {
  n: number;
  /** Seconds since it struck, and how long it lasts. */
  age: number;
  lasts: number;
  from: Vector3;
  to: Vector3;
  /** One of the few that light the field round them (docs/ui-ux.md §11: three a second). */
  great: boolean;
  /** A point its line bows through, and how far its line is thrown about. */
  mid?: Vector3;
  wild?: number;
  /** One of the few whose light goes a long way: once a second at the most, while the storm stands. */
  flood?: boolean;
  /** A stand's own crackle: it lights nothing but itself. */
  spark?: boolean;
}

// ------------------------------------------------------------------ the debris

const SHARDS = 70;
const SHARD_VERTEX = [
  // x which stand it hangs by and y which way from it, 0 to 1; z its turn; w its size, metres.
  'attribute vec4 aShard;',
  `uniform vec4 uStorm[ ${STORMS} ];`,
  `uniform vec4 uStormClock[ ${STORMS} ];`,
  'uniform sampler2D tSearchGround;',
  'uniform vec2 uSearchMap;',
  'uniform float uDebris;',
  `uniform vec4 uStormStand[ ${HEADS} ];`,
  'uniform int uStormStands;',
  'varying vec3 vAt;',
  'varying vec3 vFaces;',
  'void main() {',
  '  vec4 storm = uStorm[ 0 ];',
  '  float clock = uStormClock[ 0 ].x;',
  '  float own = aShard.z;',
  // Torn off the stands, it hangs round them, where the strikes are.
  '  vec4 stand = uStormStand[ int( aShard.x * float( uStormStands ) ) ];',
  '  float turned = aShard.y * 6.2832;',
  '  vec2 xz = stand.xy + vec2( cos( turned ), sin( turned ) ) * ( 35.0 + 190.0 * fract( own * 13.7 ) );',
  '  if ( uStormStands == 0 || int( stand.z ) != 0 || distance( xz, storm.xy ) > storm.z * 0.93 || storm.w * uDebris <= 0.6 * fract( own * 7.13 ) || min( min( xz.x, xz.y ), min( uSearchMap.x - xz.x, uSearchMap.y - xz.y ) ) < 20.0 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }',
  // It hangs, starts and stops, and never sails off: no current carries it.
  '  float start = sin( clock * ( 2.0 + 3.0 * fract( own * 3.7 ) ) + own * 40.0 );',
  '  vec3 jerk = vec3( sin( clock * 5.1 + own * 91.0 ), 0.0, cos( clock * 4.3 + own * 57.0 ) ) * ( 2.5 * start * start );',
  '  float up = storm.w * ( 50.0 + 100.0 * fract( own * 11.3 ) ) + 5.0 * sin( clock * 1.3 + own * 23.0 );',
  '  float turn = own * 60.0 + clock * ( fract( own * 5.9 ) - 0.5 ) * 6.0;',
  '  mat2 spin = mat2( cos( turn ), sin( turn ), - sin( turn ), cos( turn ) );',
  '  vec3 p = position * aShard.w;',
  '  p.xz = spin * p.xz;',
  '  p.xy = mat2( cos( turn * 0.7 ), sin( turn * 0.7 ), - sin( turn * 0.7 ), cos( turn * 0.7 ) ) * p.xy;',
  '  vec3 n = normal;',
  '  n.xz = spin * n.xz;',
  '  vFaces = n;',
  '  vAt = vec3( xz.x, textureLod( tSearchGround, xz / uSearchMap, 0.0 ).r + up, xz.y ) + jerk + p;',
  '  gl_Position = projectionMatrix * ( viewMatrix * vec4( vAt, 1.0 ) );',
  '}',
].join('\n');
const SHARD_FRAGMENT = [
  'uniform vec3 uEye;',
  'uniform float uReachM;',
  `uniform vec4 uStorm[ ${STORMS} ];`,
  'varying vec3 vAt;',
  'varying vec3 vFaces;',
  ARC_LIGHT_GLSL,
  LIT_IRRADIANCE_GLSL,
  'void main() {',
  '  vec3 n = normalize( vFaces );',
  // The water's own light, and the charged floor's from under it.
  `  vec3 light = echoesLitIrradiance( n, vAt.y ) * 1.2 + ${DEEP} * ( uStorm[ 0 ].w * ( 0.05 - 0.045 * n.y ) );`,
  `  for ( int i = 0; i < ${LIGHTS}; i ++ ) {`,
  '    if ( i >= uStormArcs ) break;',
  '    vec3 to = echoesArcNearest( i, vAt ) - vAt;',
  '    float d = length( to );',
  `    light += ${INKED} * ( uStormArcA[ i ].w * echoesArcFall( d, uStormArcB[ i ].w ) * ( 0.3 + 0.7 * max( 0.0, dot( n, to / max( d, 1.0 ) ) ) ) );`,
  '  }',
  `  light += ${INKED} * ( echoesStormFlood( vAt.xz ) * ( 0.6 - 0.4 * n.y ) );`,
  '  float far = distance( vAt, uEye );',
  '  float swim = uReachM > 0.0 ? exp( - ( far * far ) / ( uReachM * uReachM ) ) : 1.0;',
  '  gl_FragColor = vec4( light * vec3( 0.1, 0.09, 0.11 ) * swim, swim );',
  '}',
].join('\n');

// ------------------------------------------------------------------ the crystals

/** Shake a crystal stand in its vertex program while a storm is on it (environmentModels.ts). */
export function installStormShake(material: Material): void {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uStorm = STORM_UNIFORMS.uStorm;
    shader.uniforms.uStormShake = STORM_UNIFORMS.uStormShake;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec4 uStorm[ ${STORMS} ];\nuniform vec2 uStormShake;`
      )
      .replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          '#ifdef USE_INSTANCING',
          '{',
          '  vec2 stands = vec2( instanceMatrix[ 3 ][ 0 ], instanceMatrix[ 3 ][ 2 ] );',
          `  for ( int i = 0; i < ${STORMS}; i ++ ) {`,
          '    float on = uStorm[ i ].w * step( distance( stands, uStorm[ i ].xy ), uStorm[ i ].z );',
          '    float own = dot( stands, vec2( 0.37, 0.71 ) );',
          '    float tip = clamp( transformed.y / 40.0, 0.0, 1.0 );',
          '    transformed.x += on * uStormShake.x * tip * sin( uStormShake.y * 71.0 + own );',
          '    transformed.z += on * uStormShake.x * tip * sin( uStormShake.y * 83.0 + own * 1.7 );',
          '  }',
          '}',
          '#endif',
        ].join('\n')
      );
  };
  material.customProgramCacheKey = () => `${key}|storm-shake`;
}

// ------------------------------------------------------------------ the storms

export interface StormView {
  camera: PerspectiveCamera;
  /** How far the water reaches this frame, world units; 0 where it hides nothing. */
  reachM: number;
  /** The canvas's height in its own pixels. */
  heightPx: number;
}

interface Heard {
  hazard: HazardState;
  /** Its own seconds when it was heard, and when that was. */
  t: number;
  atMs: number;
}

export class Storms {
  /** The arcs and the debris: the world pass draws them. */
  readonly world = new Group();
  private readonly cloudScene = new Scene();
  private readonly cloudTarget = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    format: RGBAFormat,
    depthBuffer: false,
    stencilBuffer: false,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: false,
  });
  private heard: Heard[] = [];
  /** Where the map's crystals stand, and the drawn ground. */
  private crystals: Vector3[] = [];
  private groundAt: (x: number, z: number) => number = () => 0;
  private map = new Vector2(1, 1);
  private drawn = 0;
  private readonly uniforms = {
    ...STORM_UNIFORMS,
    tSearchGround: SEARCHLIGHT_UNIFORMS.tSearchGround,
    uSearchMap: SEARCHLIGHT_UNIFORMS.uSearchMap,
    tDepth: { value: null as DepthTexture | null },
    uInvViewProj: { value: new Matrix4() },
    uEye: { value: new Vector3() },
    uTexel: { value: new Vector2(1, 1) },
    uReachM: { value: 0 },
    uPxPerM: { value: 1 },
    uCloudY: { value: new Vector2(-320, 0) },
    uCloudShape: { value: new Vector4() },
    uCloudLook: { value: new Vector4(3.2, 0, 0.4, 0) },
    uDebris: { value: 0 },
  };
  private readonly arcs: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly debris: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly line = {
    position: new Float32Array(MAX_POINTS * 6),
    prev: new Float32Array(MAX_POINTS * 6),
    next: new Float32Array(MAX_POINTS * 6),
    line: new Float32Array(MAX_POINTS * 6),
    index: new Uint32Array(MAX_POINTS * 6),
    points: 0,
    faces: 0,
  };

  constructor() {
    const arcs = new BufferGeometry();
    for (const [name, data] of [
      ['position', this.line.position],
      ['aPrev', this.line.prev],
      ['aNext', this.line.next],
      ['aLine', this.line.line],
    ] as const) {
      arcs.setAttribute(name, new BufferAttribute(data, 3).setUsage(DynamicDrawUsage));
    }
    arcs.setIndex(new BufferAttribute(this.line.index, 1).setUsage(DynamicDrawUsage));
    this.arcs = new Mesh(
      arcs,
      new ShaderMaterial({
        name: 'storm-arcs',
        uniforms: this.uniforms,
        vertexShader: ARC_VERTEX,
        fragmentShader: ARC_FRAGMENT,
        transparent: true,
        side: DoubleSide,
        depthWrite: false,
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: OneFactor,
        toneMapped: false,
      })
    );
    const shard = new InstancedBufferGeometry().copy(
      // A splinter: a box sheared to a wedge.
      new BoxGeometry(1.6, 0.3, 0.7) as unknown as InstancedBufferGeometry
    );
    const at = shard.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      if (at.getY(i) > 0)
        at.setXYZ(i, at.getX(i) * 0.35 + 0.15, at.getY(i) * 1.6, at.getZ(i) * 0.4);
    }
    shard.computeVertexNormals();
    const shards = new Float32Array(SHARDS * 4);
    for (let i = 0; i < SHARDS; i++) {
      shards.set([hash(i, 1) * 0.999, hash(i, 2), hash(i, 3), 5 + 11 * hash(i, 4) ** 2], i * 4);
    }
    shard.setAttribute('aShard', new InstancedBufferAttribute(shards, 4));
    shard.instanceCount = SHARDS;
    this.debris = new Mesh(
      shard,
      new ShaderMaterial({
        name: 'storm-debris',
        uniforms: this.uniforms,
        vertexShader: SHARD_VERTEX,
        fragmentShader: SHARD_FRAGMENT,
        side: DoubleSide,
        toneMapped: false,
      })
    );
    for (const mesh of [this.arcs, this.debris]) {
      mesh.frustumCulled = false;
      mesh.visible = false;
      // `WORLD_LAYER` (highFrame.ts).
      mesh.layers.set(1);
      this.world.add(mesh);
    }
    const box = new InstancedBufferGeometry().copy(
      new BoxGeometry(2, 2, 2) as unknown as InstancedBufferGeometry
    );
    box.setAttribute(
      'aStorm',
      new InstancedBufferAttribute(
        Float32Array.from({ length: STORMS }, (_, i) => i),
        1
      )
    );
    box.instanceCount = STORMS;
    const cloud = new Mesh(
      box,
      new ShaderMaterial({
        name: 'storm-cloud',
        uniforms: this.uniforms,
        vertexShader: CLOUD_VERTEX,
        fragmentShader: CLOUD_FRAGMENT,
        side: BackSide,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        // Its own light over what stands behind, less what it hides of that.
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: SrcAlphaFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: SrcAlphaFactor,
      })
    );
    cloud.frustumCulled = false;
    cloud.layers.enableAll();
    this.cloudScene.add(cloud);
  }

  /** Storms the frame draws something of: 0 and the frame is the one it always was. */
  get count(): number {
    return this.drawn;
  }

  /** The ground a match stands on, and where its crystals are. */
  stand(
    crystals: readonly { xM: number; yM: number; scale?: number }[],
    groundAt: (x: number, z: number) => number,
    widthM: number,
    heightM: number
  ): void {
    this.groundAt = groundAt;
    this.map.set(widthM, heightM);
    this.crystals = crystals.map(
      ({ xM, yM, scale = 1 }) => new Vector3(xM, groundAt(xM, yM) + 34 * scale, yM)
    );
  }

  hear(hazards: readonly HazardState[], nowMs: number): void {
    this.heard = hazards
      .filter(({ kind }) => kind === 'resonance-storm')
      .map((hazard) => ({ hazard, t: clockOf(hazard), atMs: nowMs }));
  }

  /** Every storm awake now, with its own seconds. */
  private awake(nowMs: number): { hazard: HazardState; t: number }[] {
    const { t: held } = stormHook();
    return this.heard
      .map(({ hazard, t, atMs }) => ({
        hazard,
        t:
          held !== null
            ? hazard.x < 2000 && hazard.y < 2000
              ? held
              : -1
            : t < 0
              ? -1
              : t + Math.min(0.4, (nowMs - atMs) / 1000),
      }))
      .filter(({ t }) => t >= 0 && t < OVER_AT)
      .slice(0, STORMS);
  }

  tick(nowMs: number, view: StormView): void {
    const way = WAYS[stormHook().v];
    const storms = way === undefined ? [] : this.awake(nowMs);
    this.drawn = storms.length;
    const u = this.uniforms;
    for (const slot of [...u.uStorm.value, ...u.uStormClock.value]) slot.set(0, 0, 1, 0);
    this.arcs.visible = this.debris.visible = false;
    u.uStormArcs.value = u.uStormGreat.value = u.uStormRipples.value = 0;
    u.uStormCloud.value = 0;
    u.uStormStands.value = 0;
    for (const flood of u.uStormFlood.value) flood.set(0, 0, 1, 0);
    u.uStormShake.value.set(0, 0);
    if (way === undefined || storms.length === 0) return;

    u.uStormInk.value.setHex(WORLD_LIGHT.crystal);
    // The token's hue at full: its brightest channel at 1.
    const ink = u.uStormInk.value;
    ink.multiplyScalar(1 / Math.max(ink.r, ink.g, ink.b));
    u.uEye.value.copy(view.camera.position);
    u.uReachM.value = view.reachM;
    u.uPxPerM.value = 0.5 * view.heightPx * view.camera.projectionMatrix.elements[5]!;
    u.uStormViewProj.value.multiplyMatrices(
      view.camera.projectionMatrix,
      view.camera.matrixWorldInverse
    );
    u.uCloudShape.value.set(way.cloud, way.rimHigh, way.midHigh, way.cloudGlow);
    u.uCloudLook.value.y = way.mist;
    u.uStormCloud.value = way.cloud;
    u.uStormFloor.value.set(way.veins, way.rim, 2.5, 0.5 * way.veins);
    u.uDebris.value = way.debris;
    u.uStormShake.value.set(way.shake, storms[0]!.t);

    this.line.points = this.line.faces = 0;
    let [lights, ripples] = [0, 0];
    storms.forEach(({ hazard, t }, i) => {
      const level = levelAt(t);
      const floorY = this.groundAt(hazard.x, hazard.y);
      u.uStorm.value[i]!.set(hazard.x, hazard.y, hazard.radiusM, level);
      // The band at the rim closes as the storm sets in, which is how it is seen to.
      u.uStormClock.value[i]!.set(
        t,
        floorY,
        0.5 + 0.5 * smooth(STANDS_AT - 0.4, STANDS_AT + 0.3, t),
        0.12 +
          0.88 * smooth(STANDS_AT - 0.5, STANDS_AT + 0.4, t) * (1 - smooth(DIES_AT, DIES_AT + 2, t))
      );
      u.uCloudY.value.set(
        floorY - 40,
        floorY + 1.68 * (0.15 + 0.85 * level) * Math.max(way.rimHigh, way.midHigh) + 6
      );
      // How far the charge has run from each stand: out as it gathers, back as it dies.
      const run =
        60 +
        1100 * (t < DIES_AT ? smooth(0, STANDS_AT - 1, t) : 1 - smooth(DIES_AT, OVER_AT - 0.5, t));
      const own = this.standsIn(hazard);
      // A storm with no stand in it has its middle for one.
      for (const [k, at] of (own.length > 0
        ? own
        : [new Vector3(hazard.x, 0, hazard.y)]
      ).entries()) {
        if (u.uStormStands.value >= HEADS) break;
        u.uStormStand.value[u.uStormStands.value++]!.set(
          at.x,
          at.z,
          i + 0.98 * hash(k, 61 + hazard.id),
          run
        );
      }
      // The great strikes first: the cloud takes only those.
      const alive = this.arcsOf(hazard, t, way).sort((a, b) => Number(b.great) - Number(a.great));
      for (const arc of alive) {
        const now = this.power(arc) * way.arcLight;
        if (now <= 0) continue;
        this.draw(arc, hazard.id, way, now);
        if (lights < LIGHTS && arc.spark !== true) {
          const lit = arc.mid ?? arc.to;
          u.uStormArcA.value[lights]!.set(
            arc.from.x,
            arc.from.y,
            arc.from.z,
            now * (arc.great ? 10 * (0.3 + 0.7 * level) : 2)
          );
          u.uStormArcB.value[lights]!.set(lit.x, lit.y, lit.z, arc.great ? way.reach : 170);
          lights++;
          if (arc.great) u.uStormGreat.value = lights;
        }
        // One of the few that light a wide stretch of the field, and the bank from inside.
        const flood = u.uStormFlood.value[i]!;
        if (arc.flood === true && now * way.flood > flood.w)
          flood.set(arc.from.x, arc.from.z, 460, now * way.flood);
      }
      if (way.ripple <= 0) return;
      // A ring of sound off each great strike, from the crystal it struck.
      const RUNS = 1.5;
      for (const arc of this.arcsOf(hazard, t, way, RUNS)) {
        if (!arc.great || ripples >= RIPPLES) continue;
        const gone = arc.age / RUNS;
        u.uStormRipple.value[ripples]!.set(arc.from.x, arc.from.y, arc.from.z, 30 + 430 * gone);
        const strength = Math.min(1, gone * 10) * (1 - gone) ** 1.5 * (0.3 + 0.7 * level);
        u.uStormRippleNow.value[ripples]!.set(strength, way.ripple, way.rippleLight * strength, 0);
        ripples++;
      }
    });
    u.uStormArcs.value = lights;
    u.uStormRipples.value = ripples;
    this.debris.visible = way.debris > 0;
    const { geometry } = this.arcs;
    geometry.setDrawRange(0, this.line.faces * 3);
    this.arcs.visible = this.line.faces > 0;
    for (const name of ['position', 'aPrev', 'aNext', 'aLine'])
      geometry.getAttribute(name).needsUpdate = true;
    geometry.index!.needsUpdate = true;
  }

  /** The crystal stands a storm has in it. */
  private standsIn(hazard: HazardState): Vector3[] {
    return this.crystals.filter(
      (at) => Math.hypot(at.x - hazard.x, at.z - hazard.y) < hazard.radiusM * 0.95
    );
  }

  /**
   * The arcs alive at `t`, each where it strikes. `keep` overrides how long one is kept.
   * Each is one of the sound's own (audio/storm.ts). One in four is a great strike, which
   * lights the field: a second and a half holds nine arcs at the most, so two or three of those.
   */
  private arcsOf(hazard: HazardState, t: number, way: Way, keep?: number): Arc[] {
    const arcs: Arc[] = [];
    const level = levelAt(t);
    const by = Math.floor(arcsBy(t));
    const stands = this.standsIn(hazard);
    const floorY = this.groundAt(hazard.x, hazard.y);
    const onFloor = (x: number, z: number): Vector3 => {
      // Inside the storm and on the map.
      const [dx, dz] = [x - hazard.x, z - hazard.y];
      const out = Math.hypot(dx, dz) / (hazard.radiusM * 0.96);
      if (out > 1) [x, z] = [hazard.x + dx / out, hazard.y + dz / out];
      x = Math.min(this.map.x - 30, Math.max(30, x));
      z = Math.min(this.map.y - 30, Math.max(30, z));
      return new Vector3(x, this.groundAt(x, z) + 2, z);
    };
    const anywhere = (n: number, salt: number): Vector3 => {
      const turn = hash(n, salt) * Math.PI * 2;
      const r = hazard.radiusM * 0.95 * Math.sqrt(hash(n, salt + 1));
      return onFloor(hazard.x + Math.cos(turn) * r, hazard.y + Math.sin(turn) * r);
    };
    const off = (from: Vector3, n: number, salt: number, least: number, most: number): Vector3 => {
      const turn = hash(n, salt) * Math.PI * 2;
      const r = least + (most - least) * hash(n, salt + 1);
      return onFloor(from.x + Math.cos(turn) * r, from.z + Math.sin(turn) * r);
    };
    for (let n = Math.max(0, by - 16); n <= by; n++) {
      const great = n % 4 === 0;
      if (!great && hash(n, 9) > way.arcs) continue;
      const age = t - arcAt(n + 0.8 * hash(n, 10));
      const struck = arcAt(n + 0.8 * hash(n, 10));
      // Greats are half a second apart at the least, and under half of them flood.
      const flood = great && struck >= STANDS_AT && struck < DIES_AT && hash(n, 80) < 0.45;
      const lasts = flood
        ? 0.6 + 0.25 * hash(n, 11)
        : great
          ? 0.45 + 0.3 * hash(n, 11)
          : 0.1 + 0.16 * hash(n, 11);
      if (age < 0 || age >= (keep ?? lasts)) continue;
      const at = Math.floor(hash(n, 13) * stands.length);
      const from = stands.length > 0 && hash(n, 12) < 0.8 ? stands[at]!.clone() : anywhere(n, 14);
      const arc: Arc = { n, age, lasts, from, to: from, great, flood };
      const kind = hash(n, 21);
      if (!great) {
        // A snap: off a stand to the floor beside it, or a short way up.
        arc.to = off(from, n, 26, 30, 140);
        if (hash(n, 28) < 0.35) arc.to.y += 18 + 50 * hash(n, 29);
      } else if (kind < 0.5 || stands.length < 2) {
        // Up into the water: the taller the more the storm has gathered.
        arc.to = off(from, n, 22, 15, 120);
        arc.to.y = floorY + Math.max(50, level * way.climb * (0.55 + 0.45 * hash(n, 24)));
        arc.wild = 0.2;
      } else if (kind < 0.82) {
        // From one stand over to another, in a bow.
        const other =
          stands[(at + 1 + Math.floor(hash(n, 25) * (stands.length - 1))) % stands.length]!;
        arc.to = other.clone();
        const span = from.distanceTo(other);
        arc.mid = from.clone().lerp(other, 0.4 + 0.2 * hash(n, 27));
        arc.mid.y += Math.min(way.climb * 0.5, 18 + span * 0.16) * (0.4 + 0.6 * level);
        arc.wild = 0.26;
      } else {
        // Along the floor, a long way.
        arc.to = off(from, n, 30, 220, 460);
      }
      arcs.push(arc);
      if (!great) continue;
      // The stands beside a great strike answer it.
      for (let k = 0; k < 2 && stands.length > 2; k++) {
        const stand =
          stands[(at + 1 + Math.floor(hash(n, 40 + k) * (stands.length - 1))) % stands.length]!;
        const own = 0.1 + 0.12 * hash(n, 42 + k);
        if (age >= (keep ?? own)) continue;
        const to = off(stand, n, 44 + 2 * k, 20, 90);
        if (k === 0) to.y += 15 + 40 * hash(n, 48);
        arcs.push({ n: n * 8 + k + 1, age, lasts: own, from: stand.clone(), to, great: false });
      }
    }
    if (keep !== undefined) return arcs;
    // Each stand crackles where it stands: a new spark twelve times a second, more as it gathers.
    const beat = Math.floor(t * 12);
    stands.forEach((stand, k) => {
      const m = beat * 16 + k;
      if (hash(m, 70) > 0.2 + 0.5 * level) return;
      const to = off(stand, m, 71, 12, 60);
      if (hash(m, 73) < 0.5) to.y += 10 + 34 * hash(m, 74);
      arcs.push({
        n: 1e6 + m,
        age: t - beat / 12,
        lasts: 1 / 12 + 0.03,
        from: stand.clone(),
        to,
        great: false,
        spark: true,
      });
    });
    return arcs;
  }

  /**
   * How bright an arc is now: struck at once, and out. One flash: a great one shivers as it
   * dies and never goes dark before it is gone.
   */
  private power({ n, age, lasts, great, spark }: Arc): number {
    const struck = Math.min(1, age / 0.012);
    if (spark === true) return 0.3 * (1 - age / lasts);
    if (!great) return struck * Math.pow(1 - age / lasts, 1.4);
    return struck * Math.pow(1 - age / lasts, 1.8) * (0.8 + 0.2 * Math.sin(age * 90 + n));
  }

  /** Lay an arc's ribbon, and its branches'. */
  private draw(arc: Arc, id: number, way: Way, light: number): void {
    const seed = arc.n * 97 + id * 7919;
    const wild = arc.wild ?? 0.34;
    const trunk: Vector3[] = [];
    if (arc.mid === undefined) bolt(arc.from, arc.to, seed, wild, trunk);
    else {
      bolt(arc.from, arc.mid, seed, wild, trunk);
      trunk.pop();
      bolt(arc.mid, arc.to, seed + 500, wild, trunk);
    }
    this.ribbon(trunk, way.arcWide * (arc.great ? 1 : 0.55), light, 1);
    const reach = arc.from.distanceTo(arc.to);
    const branches = arc.great ? 6 : arc.spark === true ? 1 : 2;
    for (let b = 0; b < branches; b++) {
      const at = Math.floor(trunk.length * (0.12 + 0.7 * hash(seed + b, 51)));
      const start = trunk[at]!;
      const ahead = trunk[Math.min(trunk.length - 1, at + 6)]!.clone().sub(start);
      const turn = (hash(seed + b, 52) - 0.5) * 2;
      const end = start
        .clone()
        .addScaledVector(ahead.normalize(), reach * (0.14 + 0.2 * hash(seed + b, 53)))
        .add(new Vector3(-ahead.z, 0.3 * turn, ahead.x).multiplyScalar(turn * reach * 0.22));
      const limb: Vector3[] = [];
      bolt(start, end, seed + 1000 * (b + 1), 0.36, limb);
      this.ribbon(limb, way.arcWide * 0.45, light * 0.5, 0);
      if (!arc.great) continue;
      // A twig off the limb.
      const from = limb[10 + Math.floor(12 * hash(seed + b, 54))]!;
      const tip = from
        .clone()
        .lerp(end, 0.6)
        .add(
          new Vector3(
            (hash(seed + b, 55) - 0.5) * reach * 0.18,
            (hash(seed + b, 56) - 0.3) * reach * 0.1,
            (hash(seed + b, 57) - 0.5) * reach * 0.18
          )
        );
      const twig: Vector3[] = [];
      bolt(from, tip, seed + 77 * (b + 1), 0.4, twig);
      this.ribbon(twig, way.arcWide * 0.3, light * 0.3, 0);
    }
  }

  private ribbon(line: readonly Vector3[], wide: number, light: number, tail: number): void {
    const at = this.line;
    if (at.points + line.length > MAX_POINTS) return;
    const base = at.points * 2;
    line.forEach((p, i) => {
      const before = line[Math.max(0, i - 1)]!;
      const after = line[Math.min(line.length - 1, i + 1)]!;
      // A limb thins and dims toward its end.
      const left = tail === 1 ? 1 : 1 - (0.85 * i) / (line.length - 1);
      for (const side of [0, 1]) {
        const o = (base + i * 2 + side) * 3;
        p.toArray(at.position, o);
        before.toArray(at.prev, o);
        after.toArray(at.next, o);
        at.line[o] = side * 2 - 1;
        at.line[o + 1] = wide * left;
        at.line[o + 2] = light * left;
      }
      if (i === 0) return;
      const c = base + i * 2;
      at.index.set([c - 2, c - 1, c, c - 1, c + 1, c], at.faces * 3);
      at.faces += 2;
    });
    at.points += line.length;
  }

  /** The cloud into its own target, half the frame's size, against the world's `depth`. */
  render(
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    depth: DepthTexture,
    width: number,
    height: number
  ): void {
    const u = this.uniforms;
    const [w, h] = [Math.max(1, width >> 1), Math.max(1, height >> 1)];
    if (this.cloudTarget.width !== w || this.cloudTarget.height !== h)
      this.cloudTarget.setSize(w, h);
    u.tDepth.value = depth;
    u.uInvViewProj.value
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .invert();
    u.uTexel.value.set(1 / w, 1 / h);
    u.uStormSize.value.set(w, h);
    u.tStorm.value = this.cloudTarget.texture;
    renderer.setRenderTarget(this.cloudTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.autoClear = true;
    renderer.clear(true, false, false);
    if (u.uStormCloud.value > 0) renderer.render(this.cloudScene, camera);
  }

  reset(): void {
    this.heard = [];
    this.drawn = 0;
  }

  dispose(): void {
    this.cloudTarget.dispose();
    for (const { geometry, material } of [this.arcs, this.debris]) {
      geometry.dispose();
      material.dispose();
    }
  }
}
