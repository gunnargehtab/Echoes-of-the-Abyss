/**
 * What a resonance storm puts in the water itself (docs/art-direction.md, "A storm"; #2643):
 * the bolts, and the debris that hangs round the crystal stands. Both are the world pass's
 * (highFrame.ts `WORLD_LAYER`), at full size and with its samples, so a bolt is a clean line
 * and the bloom takes it, and the world hides what stands behind it.
 *
 * A bolt is laid in the buffer once, as it strikes, and only its light is told after. The
 * debris is one instanced draw for every storm in the frame. It hangs, starts and stops, and
 * goes nowhere, since sideways motion states a current (docs/map-visuals.md §8).
 */

import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  OctahedronGeometry,
  OneFactor,
  ShaderMaterial,
  Vector3,
  ZeroFactor,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { blastHash as hash } from './blastTime.ts';
import { LIT_IRRADIANCE_GLSL } from './litGround.ts';
import { SEARCHLIGHT_UNIFORMS } from './searchlights.ts';
import {
  STORM_DEEP_GLSL,
  STORM_LIGHTS,
  STORM_PALE_GLSL,
  STORM_STANDS,
  STORM_STATE_GLSL,
  STORM_STRIKE_GLSL,
  STORM_UNIFORMS,
  STORM_WHITE_GLSL,
  stormFloat as glsl,
} from './stormLight.ts';
import type { Spot, StormArc } from './stormTime.ts';

const { HOME_PX_PER_M, MAX, SHARDS, STRIKE } = HIGH_GRAPHICS.STORM;

/** `WORLD_LAYER` (highFrame.ts), which reads this file's storms: a cycle if it were asked for. */
const WORLD = 1;
/** No corner of the shape is on the screen. */
const NOWHERE = 'gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );';

// ------------------------------------------------------------------ the bolts

/** Points a limb is drawn through, and a trunk, which may be two of them end to end. */
const LIMB = 33;
const TRUNK = 2 * LIMB - 1;
/** Ribbons of a great strike past its trunk, a limb and a twig off it at a time, and of any other arc. */
const GREAT_LIMBS = 12;
const SMALL_LIMBS = 2;
/**
 * Arcs that may be laid at once. Three storms of a map are awake together at the most, and each
 * has three great strikes alive or fewer, seven snaps and a spark a stand.
 */
export const GREATS = 10;
const SMALLS = 48;
export const BOLT_SLOTS = GREATS + SMALLS;
const GREAT_POINTS = TRUNK + GREAT_LIMBS * LIMB;
const SMALL_POINTS = TRUNK + SMALL_LIMBS * LIMB;
const POINTS = GREATS * GREAT_POINTS + SMALLS * SMALL_POINTS;

/** A bolt's own line between two places, by halving: each middle is thrown aside by its piece's share. */
export function boltLine(from: Spot, to: Spot, seed: number, wild: number): Spot[] {
  const n = LIMB - 1;
  const line: Spot[] = new Array<Spot>(LIMB);
  line[0] = from;
  line[n] = to;
  const reach = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  for (let step = n, share = wild; step > 1; step /= 2, share *= 0.56) {
    for (let i = step / 2; i < n; i += step) {
      const [a, b] = [line[i - step / 2]!, line[i + step / 2]!];
      const throws = reach * share;
      line[i] = {
        x: (a.x + b.x) / 2 + (hash(seed + i, 41) - 0.5) * throws,
        y: (a.y + b.y) / 2 + (hash(seed + i, 42) - 0.5) * throws * 0.6,
        z: (a.z + b.z) / 2 + (hash(seed + i, 43) - 0.5) * throws,
      };
    }
  }
  return line;
}

/** One ribbon of a bolt: its line, how wide its heart is, metres, and its share of the bolt's light. */
export interface Ribbon {
  line: readonly Spot[];
  wideM: number;
  light: number;
  /** A limb thins and dims toward its end; a trunk does not. */
  tapers: boolean;
}

/** The trunk of an arc, and the limbs and twigs off it. */
export function ribbonsOf(arc: StormArc): Ribbon[] {
  const { from, to, mid, wild, kind } = arc;
  const seed = arc.key * 97 + 7919;
  const great = kind === 'great';
  const trunk =
    mid === null
      ? boltLine(from, to, seed, wild)
      : [...boltLine(from, mid, seed, wild), ...boltLine(mid, to, seed + 500, wild).slice(1)];
  const ribbons: Ribbon[] = [
    { line: trunk, wideM: STRIKE.WIDE_M * (great ? 1 : 0.55), light: 1, tapers: false },
  ];
  const reach = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const limbs = great ? GREAT_LIMBS / 2 : kind === 'spark' ? 1 : SMALL_LIMBS;
  for (let b = 0; b < limbs; b++) {
    const at = Math.floor(trunk.length * (0.12 + 0.7 * hash(seed + b, 51)));
    const start = trunk[at]!;
    const next = trunk[Math.min(trunk.length - 1, at + 6)]!;
    const ahead = new Vector3(next.x - start.x, next.y - start.y, next.z - start.z).normalize();
    const turn = (hash(seed + b, 52) - 0.5) * 2;
    const long = reach * (0.14 + 0.2 * hash(seed + b, 53));
    const aside = turn * reach * 0.22;
    const end = {
      x: start.x + ahead.x * long - ahead.z * aside,
      y: start.y + ahead.y * long + 0.3 * turn * aside,
      z: start.z + ahead.z * long + ahead.x * aside,
    };
    const limb = boltLine(start, end, seed + 1000 * (b + 1), 0.36);
    ribbons.push({ line: limb, wideM: STRIKE.WIDE_M * 0.45, light: 0.5, tapers: true });
    if (!great) continue;
    const off = limb[10 + Math.floor(12 * hash(seed + b, 54))]!;
    const tip = {
      x: off.x + (end.x - off.x) * 0.6 + (hash(seed + b, 55) - 0.5) * reach * 0.18,
      y: off.y + (end.y - off.y) * 0.6 + (hash(seed + b, 56) - 0.3) * reach * 0.1,
      z: off.z + (end.z - off.z) * 0.6 + (hash(seed + b, 57) - 0.5) * reach * 0.18,
    };
    const twig = boltLine(off, tip, seed + 77 * (b + 1), 0.4);
    ribbons.push({ line: twig, wideM: STRIKE.WIDE_M * 0.3, light: 0.3, tapers: true });
  }
  return ribbons;
}

const BOLT_VERTEX = [
  'attribute vec3 aPrev;',
  'attribute vec3 aNext;',
  // x which side of the line, -1 or 1; y how wide its heart is, metres; z its share of the light.
  'attribute vec3 aLine;',
  'attribute float aSlot;',
  // x its light; y the largest it is drawn, pixels of the canvas to a metre of it.
  `uniform vec2 uBoltLight[ ${BOLT_SLOTS} ];`,
  'uniform float uPxPerM;',
  'uniform float uReachM;',
  'varying float vSide;',
  'varying float vLight;',
  'varying float vGlow;',
  'void main() {',
  '  vec2 bolt = uBoltLight[ int( aSlot + 0.5 ) ];',
  '  float lit = aLine.z * bolt.x;',
  '  vSide = aLine.x;',
  '  vLight = 0.0;',
  '  vGlow = 1.0;',
  `  if ( lit <= 0.0 ) { ${NOWHERE} return; }`,
  '  vec4 here = viewMatrix * vec4( position, 1.0 );',
  '  vec4 before = viewMatrix * vec4( aPrev, 1.0 );',
  '  vec4 after = viewMatrix * vec4( aNext, 1.0 );',
  '  vec2 along = after.xy / max( 1.0, - after.z ) - before.xy / max( 1.0, - before.z );',
  '  vec2 across = length( along ) > 1e-7 ? normalize( vec2( - along.y, along.x ) ) : vec2( 1.0, 0.0 );',
  // A line and no more, from near too: a band of it is a wide flash (docs/ui-ux.md §11). From
  // far off it is a line that is fainter and not one that is fatter: its glow draws in.
  '  float far = max( 1.0, - here.z );',
  '  float px = aLine.y * min( uPxPerM / far, bolt.y );',
  `  float near = min( 1.0, px / ${glsl(STRIKE.THIN_PX)} );`,
  '  float swim = uReachM > 0.0 ? exp( - ( far * far ) / ( uReachM * uReachM ) ) : 1.0;',
  '  vGlow = 1.0 + 2.5 * near * near;',
  '  vLight = lit * near * sqrt( near ) * swim;',
  `  vec2 aside = across * ( aLine.x * max( px, ${glsl(STRIKE.THIN_PX)} ) * far / uPxPerM * vGlow );`,
  '  gl_Position = projectionMatrix * ( here + vec4( aside.x, aside.y, 0.0, 0.0 ) );',
  '}',
].join('\n');

const BOLT_FRAGMENT = [
  'uniform vec3 uStormInk;',
  'varying float vSide;',
  'varying float vLight;',
  'varying float vGlow;',
  'void main() {',
  '  float x = abs( vSide ) * vGlow;',
  '  float heart = 1.0 - smoothstep( 0.35, 0.75, x );',
  // Light alone: what the swim left in alpha is the ground's, and stays (highFrame.ts).
  `  gl_FragColor = vec4( ( ${STORM_WHITE_GLSL} * ( heart * 2.2 ) + uStormInk * ( exp( - x * x * 0.55 ) * 1.6 ) ) * vLight, 0.0 );`,
  '}',
].join('\n');

/** Where a slot's points start in the buffer, and how many limbs it has room for past its trunk. */
const slotAt = (slot: number): { first: number; limbs: number } =>
  slot < GREATS
    ? { first: slot * GREAT_POINTS, limbs: GREAT_LIMBS }
    : { first: GREATS * GREAT_POINTS + (slot - GREATS) * SMALL_POINTS, limbs: SMALL_LIMBS };

/** An arc alive in the frame: its light now, 0–1, and whether it is one that may flash white. */
export interface LitArc {
  arc: StormArc;
  light: number;
  white: boolean;
}

class Bolts {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  /** Two for each slot, as its program reads them (`uBoltLight`). */
  private readonly light = new Float32Array(BOLT_SLOTS * 2);
  /** The arc each slot holds. */
  private readonly held = new Array<number | null>(BOLT_SLOTS).fill(null);
  private readonly position = new BufferAttribute(new Float32Array(POINTS * 6), 3);
  private readonly prev = new BufferAttribute(new Float32Array(POINTS * 6), 3);
  private readonly next = new BufferAttribute(new Float32Array(POINTS * 6), 3);
  private readonly line = new BufferAttribute(new Float32Array(POINTS * 6), 3);

  constructor(uniforms: Record<string, { value: unknown }>) {
    const geometry = new BufferGeometry();
    const slots = new Float32Array(POINTS * 2);
    const faces: number[] = [];
    for (let slot = 0; slot < BOLT_SLOTS; slot++) {
      const { first, limbs } = slotAt(slot);
      slots.fill(slot, first * 2, (first + TRUNK + limbs * LIMB) * 2);
      for (let k = 0; k <= limbs; k++) {
        const start = first + (k === 0 ? 0 : TRUNK + (k - 1) * LIMB);
        for (let i = 1; i < (k === 0 ? TRUNK : LIMB); i++) {
          const c = (start + i) * 2;
          faces.push(c - 2, c - 1, c, c - 1, c + 1, c);
        }
      }
    }
    for (const [name, attribute] of [
      ['position', this.position],
      ['aPrev', this.prev],
      ['aNext', this.next],
      ['aLine', this.line],
    ] as const) {
      geometry.setAttribute(name, attribute.setUsage(DynamicDrawUsage));
    }
    geometry.setAttribute('aSlot', new BufferAttribute(slots, 1));
    geometry.setIndex(faces);
    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        name: 'storm-bolts',
        uniforms: { ...uniforms, uBoltLight: { value: this.light } },
        vertexShader: BOLT_VERTEX,
        fragmentShader: BOLT_FRAGMENT,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        // It adds light and leaves alpha alone.
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: OneFactor,
      })
    );
    this.mesh.name = 'storm-bolts';
  }

  /** Bolts lit this frame. */
  get lit(): number {
    return this.light.reduce((sum, light, i) => sum + (i % 2 === 0 && light > 0 ? 1 : 0), 0);
  }

  /** Light each of these by its own share, laying any that has just struck, and no other. */
  show(arcs: readonly LitArc[], perPx: number): void {
    this.light.fill(0);
    const wanted = new Set(arcs.map(({ arc }) => arc.key));
    for (let slot = 0; slot < BOLT_SLOTS; slot++) {
      if (this.held[slot] !== null && !wanted.has(this.held[slot]!)) this.held[slot] = null;
    }
    for (const { arc, light, white } of arcs) {
      let slot = this.held.indexOf(arc.key);
      if (slot < 0) {
        const great = arc.kind === 'great';
        slot = this.held.indexOf(null, great ? 0 : GREATS);
        if (slot < 0 || (great && slot >= GREATS)) continue;
        this.held[slot] = arc.key;
        this.lay(slot, ribbonsOf(arc));
      }
      this.light[slot * 2] = light;
      this.light[slot * 2 + 1] = (white ? STRIKE.PX_PER_M : HOME_PX_PER_M) * perPx;
    }
    this.mesh.visible = arcs.length > 0;
  }

  /** Write a bolt's ribbons into its slot. What of the slot it does not fill is drawn through one point. */
  private lay(slot: number, ribbons: readonly Ribbon[]): void {
    const { first, limbs } = slotAt(slot);
    const count = TRUNK + limbs * LIMB;
    for (let k = 0; k <= limbs; k++) {
      const ribbon = ribbons[k];
      const start = first + (k === 0 ? 0 : TRUNK + (k - 1) * LIMB);
      const room = k === 0 ? TRUNK : LIMB;
      const line = ribbon?.line ?? ribbons[0]!.line;
      const last = ribbon === undefined ? 0 : line.length - 1;
      for (let i = 0; i < room; i++) {
        const at = Math.min(i, last);
        const [p, before, after] = [
          line[at]!,
          line[Math.max(0, at - 1)]!,
          line[Math.min(last, at + 1)]!,
        ];
        const left = ribbon?.tapers === true ? 1 - (0.85 * at) / last : 1;
        for (const side of [0, 1]) {
          const v = (start + i) * 2 + side;
          this.position.setXYZ(v, p.x, p.y, p.z);
          this.prev.setXYZ(v, before.x, before.y, before.z);
          this.next.setXYZ(v, after.x, after.y, after.z);
          this.line.setXYZ(
            v,
            side * 2 - 1,
            (ribbon?.wideM ?? 0) * left,
            (ribbon?.light ?? 0) * left
          );
        }
      }
    }
    for (const attribute of [this.position, this.prev, this.next, this.line]) {
      attribute.addUpdateRange(first * 6, count * 6);
      attribute.needsUpdate = true;
    }
  }

  /** Let every bolt go. */
  clear(): void {
    this.held.fill(null);
    this.light.fill(0);
    this.mesh.visible = false;
  }
}

// ------------------------------------------------------------------ the debris

export const SHARD_VERTEX = [
  // x which of its storm's stands it hangs by and y which way from it, 0–1; z its own number, 0–1; w its size, metres.
  'attribute vec4 aShard;',
  'attribute float aStorm;',
  STORM_STATE_GLSL,
  `uniform vec4 uStormStand[ ${STORM_STANDS} ];`,
  'uniform sampler2D tSearchGround;',
  'uniform vec2 uSearchMap;',
  'varying vec3 vAt;',
  'varying vec3 vFaces;',
  'varying float vLevel;',
  'void main() {',
  '  int s = int( aStorm + 0.5 );',
  '  float own = aShard.z;',
  '  float stands = uStormHas[ s ].y - uStormHas[ s ].x;',
  '  float clock = uStormNow[ s ].x;',
  '  vLevel = uStormAt[ s ].w;',
  '  vAt = vec3( 0.0 );',
  '  vFaces = vec3( 0.0, 1.0, 0.0 );',
  '  float lifts = 0.6 * fract( own * 7.13 );',
  `  if ( stands < 1.0 || vLevel <= lifts ) { ${NOWHERE} return; }`,
  // It hangs round the stands, where the strikes are.
  '  vec4 stand = uStormStand[ int( uStormHas[ s ].x + floor( aShard.x * stands ) ) ];',
  '  float way = aShard.y * 6.2832;',
  `  vec2 at = stand.xy + vec2( cos( way ), sin( way ) ) * mix( ${glsl(SHARDS.ROUND_M[0])}, ${glsl(SHARDS.ROUND_M[1])}, fract( own * 13.7 ) );`,
  '  float inMap = min( min( at.x, at.y ), min( uSearchMap.x - at.x, uSearchMap.y - at.y ) );',
  `  if ( inMap < 20.0 || distance( at, uStormAt[ s ].xy ) > 0.93 * uStormAt[ s ].z ) { ${NOWHERE} return; }`,
  // It starts and stops where it hangs, turning, and no current carries it off.
  '  float start = sin( clock * ( 2.0 + 3.0 * fract( own * 3.7 ) ) + own * 40.0 );',
  `  vec3 jerk = vec3( sin( clock * 5.1 + own * 91.0 ), 0.0, cos( clock * 4.3 + own * 57.0 ) ) * ( ${glsl(SHARDS.STARTS_M)} * start * start );`,
  // The bigger it is the lower, so that what hangs as high as a hull is too small to hide one.
  `  float small = 1.0 - ( aShard.w - ${glsl(SHARDS.SIZE_M[0])} ) / ${glsl(SHARDS.SIZE_M[1] - SHARDS.SIZE_M[0])};`,
  `  float hangs = mix( ${glsl(SHARDS.HANGS_UP[0])}, ${glsl(SHARDS.HANGS_UP[1])}, fract( own * 11.3 ) * small * small );`,
  // Torn off the floor as the storm gathers, each in its turn, and back into it as it dies.
  '  float rise = ( vLevel - lifts ) / ( 1.0 - lifts );',
  '  float up = mix( - aShard.w, hangs, rise ) + 5.0 * rise * sin( clock * 1.3 + own * 23.0 );',
  '  float turn = own * 60.0 + clock * ( fract( own * 5.9 ) - 0.5 ) * 6.0;',
  '  float c = cos( turn );',
  '  float n = sin( turn );',
  '  float ct = cos( turn * 0.7 );',
  '  float nt = sin( turn * 0.7 );',
  '  vec3 p = position * aShard.w;',
  '  vec3 q = vec3( c * p.x - n * p.z, p.y, n * p.x + c * p.z );',
  '  vec3 r = vec3( ct * q.x - nt * q.y, nt * q.x + ct * q.y, q.z );',
  '  vec3 m = vec3( c * normal.x - n * normal.z, normal.y, n * normal.x + c * normal.z );',
  '  vFaces = vec3( ct * m.x - nt * m.y, nt * m.x + ct * m.y, m.z );',
  '  vAt = vec3( at.x, textureLod( tSearchGround, at / uSearchMap, 0.0 ).r + up, at.y ) + jerk + r;',
  '  gl_Position = projectionMatrix * ( viewMatrix * vec4( vAt, 1.0 ) );',
  '}',
].join('\n');

const SHARD_FRAGMENT = [
  'uniform vec3 uEye;',
  'uniform float uReachM;',
  'varying vec3 vAt;',
  'varying vec3 vFaces;',
  'varying float vLevel;',
  STORM_STATE_GLSL,
  STORM_STRIKE_GLSL,
  LIT_IRRADIANCE_GLSL,
  'void main() {',
  '  vec3 n = normalize( vFaces );',
  // The water's own light, the charged floor's from under it, and each strike's.
  `  vec3 light = echoesLitIrradiance( n, vAt.y ) * 1.2 + ${STORM_DEEP_GLSL} * ( vLevel * ( 0.05 - 0.045 * n.y ) );`,
  `  for ( int i = 0; i < ${STORM_LIGHTS}; i ++ ) {`,
  '    if ( i >= uStormArcs ) break;',
  '    vec3 to = echoesArcNearest( i, vAt ) - vAt;',
  '    float d = length( to );',
  `    light += ${STORM_PALE_GLSL} * ( uStormArcA[ i ].w * echoesArcFall( d, uStormArcB[ i ].w ) * ( 0.3 + 0.7 * max( 0.0, dot( n, to / max( d, 1.0 ) ) ) ) );`,
  '  }',
  `  light += ${STORM_PALE_GLSL} * ( echoesStormFlood( vAt.xz ) * ( 0.6 - 0.4 * n.y ) );`,
  '  float far = distance( vAt, uEye );',
  '  float swim = uReachM > 0.0 ? exp( - ( far * far ) / ( uReachM * uReachM ) ) : 1.0;',
  '  gl_FragColor = vec4( light * vec3( 0.13, 0.12, 0.145 ) * swim, swim );',
  '}',
].join('\n');

/** A splinter of stone, a metre or so long: broken off at both ends, and no two of its faces alike. */
function splinter(): BufferGeometry {
  const stone = new OctahedronGeometry(0.5);
  const at = stone.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    at.setXYZ(
      i,
      x * (x > 0 ? 1.9 : 1.3) + 0.5 * y - 0.3 * z,
      y * (y > 0 ? 0.55 : 0.4) + 0.12 * z,
      z * (z > 0 ? 0.9 : 0.6) + 0.25 * y
    );
  }
  stone.computeVertexNormals();
  return stone;
}

function shards(
  uniforms: Record<string, { value: unknown }>
): Mesh<InstancedBufferGeometry, ShaderMaterial> {
  const stone = splinter();
  const geometry = new InstancedBufferGeometry().copy(stone as unknown as InstancedBufferGeometry);
  stone.dispose();
  const own = new Float32Array(SHARDS.EACH * MAX * 4);
  const storm = new Float32Array(SHARDS.EACH * MAX);
  const [least, most] = SHARDS.SIZE_M;
  for (let i = 0; i < SHARDS.EACH * MAX; i++) {
    const k = i % SHARDS.EACH;
    storm[i] = Math.floor(i / SHARDS.EACH);
    own.set(
      [hash(k, 1) * 0.999, hash(k, 2), hash(k, 3), least + (most - least) * hash(k, 4) ** 2],
      i * 4
    );
  }
  geometry.setAttribute('aShard', new InstancedBufferAttribute(own, 4));
  geometry.setAttribute('aStorm', new InstancedBufferAttribute(storm, 1));
  geometry.instanceCount = 0;
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      name: 'storm-shards',
      uniforms,
      vertexShader: SHARD_VERTEX,
      fragmentShader: SHARD_FRAGMENT,
      side: DoubleSide,
      toneMapped: false,
    })
  );
  mesh.name = 'storm-shards';
  return mesh;
}

export class StormBodies {
  readonly group = new Group();
  private readonly uniforms = {
    ...STORM_UNIFORMS,
    tSearchGround: SEARCHLIGHT_UNIFORMS.tSearchGround,
    uSearchMap: SEARCHLIGHT_UNIFORMS.uSearchMap,
    uEye: { value: new Vector3() },
    uReachM: { value: 0 },
    uPxPerM: { value: 1 },
  };
  private readonly bolts = new Bolts(this.uniforms);
  private readonly debris = shards(this.uniforms);

  constructor() {
    for (const mesh of [this.bolts.mesh, this.debris]) {
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.layers.set(WORLD);
      this.group.add(mesh);
    }
  }

  /** What its programs are linked by (highFrame.ts `compileStorms`). */
  get materials(): readonly ShaderMaterial[] {
    return [this.bolts.mesh.material, this.debris.material];
  }

  /** Bolts lit this frame, for the probe. */
  get lit(): number {
    return this.bolts.lit;
  }

  /**
   * Per frame, before the draw: the arcs alive in the frame, each at its own light, and how
   * many storms have debris in it. `pxPerM` is in the canvas's pixels, `perPx` of them to one
   * of the page's.
   */
  show(
    arcs: readonly LitArc[],
    storms: number,
    eye: Vector3,
    reachM: number,
    pxPerM: number,
    perPx: number
  ): void {
    this.uniforms.uEye.value.copy(eye);
    this.uniforms.uReachM.value = reachM;
    this.uniforms.uPxPerM.value = pxPerM;
    this.bolts.show(arcs, perPx);
    this.debris.geometry.instanceCount = storms * SHARDS.EACH;
    this.debris.visible = storms > 0;
  }

  /** Nothing of a storm is in the frame. */
  clear(): void {
    this.bolts.clear();
    this.debris.visible = false;
  }

  dispose(): void {
    for (const { geometry, material } of [this.bolts.mesh, this.debris]) {
      geometry.dispose();
      material.dispose();
    }
  }
}
