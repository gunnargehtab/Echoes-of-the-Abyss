/**
 * A drifting jelly as a lantern, at the High graphics quality
 * (docs/art-direction.md, "A jelly is a lantern"; #1837).
 *
 * The owner's target shows a jelly as light, not as a lit body: a
 * translucent bell glowing from within, over long strands of beads of light
 * (docs/screenshots/issue-1837/target-jelly.jpg). So at High a jelly's file
 * is drawn as a membrane and not as stone. Each face adds its light to what
 * is behind it and hides nothing, both sides drawn, so the bell's far wall
 * shows through its near one and its edge, where the eye looks along the
 * skin, is the brightest of it: what a thin lit skin does. Its radial canals
 * and its lip are brighter lines on it. Nothing of this is in the file,
 * which emits nothing: the light is the renderer's, in `jelly-lantern`
 * (docs/style-neon-noir.md "World light").
 *
 * Its strands are not geometry. They are beads of the same light, hung from
 * the lip as points of the world pass (lifeGlow.ts), with the seats its file
 * marks and one soft disc for the glow in the water round the bell. The
 * points stand still in memory, 331 a jelly and one set for all of them, and
 * the vertex program hangs them from the matrix the bell is drawn with
 * (`JellyLights`; #2367). Written each frame on the page's thread they took
 * 5 ms of it on a shipped map, which stands 288.
 *
 * Three things move, all on the shared match time and none for anything a
 * match does (limit 4): the bell's stroke, the strands' sway, and a wave of
 * light that runs from the crown down the bell and out along the strands.
 * The stroke and the wave are in both programs, the membrane's and the
 * points', from the same constants, so a strand's root stays on the lip and
 * the wave leaves the bell where it enters the strands. Reduced motion holds
 * all three.
 *
 * A membrane also takes a *neighbouring* lantern's light (lanternSpill.ts;
 * #1861), by where its skin stands and not which way it faces — a thin lit
 * skin is lit through as much as on — and never its own bell's, which is the
 * skin's own glow already: a slot's index is its bell's instance id, so each
 * instance skips its own, and a lone lantern is exactly what it was.
 *
 * SPEC since the owner accepted the jelly on 13 December 2026 (#1939) and
 * its spill on 17 December 2026 (#2175): `HIGH_GRAPHICS.LIFE.JELLY` in
 * packages/shared/src/constants.ts.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DataTexture,
  DoubleSide,
  FloatType,
  type InstancedBufferAttribute,
  InstancedBufferGeometry,
  type Material,
  MeshBasicMaterial,
  OneFactor,
  Points,
  type PointsMaterial,
  RGBAFormat,
  Vector3,
  Vector4,
  ZeroFactor,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { LANTERN_SPILL_GLSL, LANTERN_SPILL_UNIFORMS } from './lanternSpill.ts';
import { lifeGlowMaterial, patchLifeGlow } from './lifeGlow.ts';
import { JELLY_LANTERN } from './palette.ts';

const { BELL, STRANDS, HALO, SWIM, PULSE, STAGGER_S, FAR, SPILL } = HIGH_GRAPHICS.LIFE.JELLY;
const { LANTERN } = HIGH_GRAPHICS.LIFE.GLOW;

/** What a membrane's program reads of its jelly; one object a template, driven by the layer. */
export interface JellyUniforms {
  /** Seconds on the match's clock. */
  uJellyTime: { value: number };
  /** 1 while the bell strokes and the wave runs; 0 under reduced motion. */
  uJellyMoves: { value: number };
  /** The lip's height and the crown's over the model's origin, and the lip's radius, metres. */
  uJellyShape: { value: Vector3 };
  /**
   * How many of the template's instances, from the first, are lanterns by
   * the fleet and take the whole wave of light. Every instance after them
   * is a lantern of the far bloom and takes the softer one (#1859).
   */
  uJellyNear: { value: number };
}

/** Where a jelly's lip and crown stand, read off its template: the seats ring the lip. */
export interface JellyShape {
  lipY: number;
  lipR: number;
  crownY: number;
}

export function jellyShape(template: {
  heightM: number;
  photophores?: readonly Vector3[];
}): JellyShape | null {
  const seats = template.photophores ?? [];
  if (seats.length === 0) return null;
  const mean = (of: (seat: Vector3) => number) =>
    seats.reduce((sum, seat) => sum + of(seat), 0) / seats.length;
  return {
    lipY: mean((seat) => seat.y),
    lipR: mean((seat) => Math.hypot(seat.x, seat.z)),
    crownY: template.heightM,
  };
}

/** A jelly's own clock: the match's, run ahead by its place in the list. */
const clock = (timeS: number, index: number): number => timeS + index * STAGGER_S;

/**
 * What the wave of light adds at `alongM` metres from the crown along the
 * body, 0 to 1, before its gain: the bell first, then each strand from the
 * lip down. For the light a bell throws on what passes it (lanternSpill.ts).
 */
export function jellyPulse(alongM: number, timeS: number, index: number, moves: boolean): number {
  if (!moves) return 0;
  const sinceS = ((clock(timeS, index) % PULSE.PERIOD_S) + PULSE.PERIOD_S) % PULSE.PERIOD_S;
  const headM = PULSE.SPEED_MPS * sinceS - PULSE.LEAD * PULSE.WIDTH_M;
  const off = (alongM - headM) / PULSE.WIDTH_M;
  return Math.exp(-off * off);
}

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/** The anchors the patch needs of three's basic program, vertex then fragment. */
export const JELLY_MEMBRANE_ANCHORS = {
  vertex: ['#include <common>', '#include <begin_vertex>', '#include <project_vertex>'],
  fragment: ['#include <common>', '#include <color_fragment>'],
} as const;

const SHARED = [
  'uniform float uJellyTime;',
  'uniform float uJellyMoves;',
  'uniform vec3 uJellyShape;',
  'varying float vJellyGain;',
  'varying vec3 vJellyN;',
  'varying vec3 vJellyV;',
  'varying vec3 vJellyP;',
  'varying vec3 vJellyW;',
  'varying float vJellySelf;',
  'varying float vJellyClock;',
].join('\n');

/** The basic program as a lit membrane. Exported for the test that holds the anchors. */
export function patchJellyMembrane(shader: { vertexShader: string; fragmentShader: string }): void {
  const [vCommon, vBegin, vProject] = JELLY_MEMBRANE_ANCHORS.vertex;
  const [fCommon, fColor] = JELLY_MEMBRANE_ANCHORS.fragment;
  shader.vertexShader = shader.vertexShader
    .replace(vCommon, `${vCommon}\n${SHARED}\nuniform float uJellyNear;`)
    .replace(
      vBegin,
      [
        vBegin,
        // The instance is the jelly's place in its list, as the beads' is.
        `vJellyClock = uJellyTime + float( gl_InstanceID ) * ${glsl(STAGGER_S)};`,
        // What the wave adds: the whole of it on a lantern by the fleet, and
        // the softer one on a lantern of the far bloom, which follow them in
        // the list (`jellyWaveGain`).
        `vJellyGain = float( gl_InstanceID ) < uJellyNear ? ${glsl(PULSE.GAIN)} : ${glsl(FAR.PULSE_GAIN)};`,
        // The stroke (`JELLY_LIGHT_GLSL`): the lip drawn in, the crown still, and
        // the lobes under the lip carried with it.
        `float jellyBeat = 0.5 - 0.5 * cos( 6.2831853 * vJellyClock / ${glsl(SWIM.PERIOD_S)} );`,
        'float jellyBelow = clamp( ( uJellyShape.y - transformed.y ) / max( 1e-3, uJellyShape.y - uJellyShape.x ), 0.0, 1.0 );',
        `transformed.xz *= 1.0 - ${glsl(SWIM.SQUEEZE)} * uJellyMoves * jellyBeat * jellyBeat * jellyBelow * jellyBelow;`,
        'vJellyP = position;',
        // Where the skin stands in the drawn world, and which jelly it is,
        // for a neighbouring lantern's light (lanternSpill.ts).
        'vec4 jellyWorld = vec4( transformed, 1.0 );',
        '#ifdef USE_INSTANCING',
        '  jellyWorld = instanceMatrix * jellyWorld;',
        '#endif',
        'vJellyW = ( modelMatrix * jellyWorld ).xyz;',
        'vJellySelf = float( gl_InstanceID );',
        'vec3 jellyN = normal;',
        '#ifdef USE_INSTANCING',
        '  jellyN = mat3( instanceMatrix ) * jellyN;',
        '#endif',
        'vJellyN = normalMatrix * jellyN;',
      ].join('\n')
    )
    .replace(vProject, `${vProject}\nvJellyV = - mvPosition.xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace(fCommon, `${fCommon}\n${SHARED}\nuniform vec4 uJellySkin;\n${LANTERN_SPILL_GLSL}`)
    .replace(
      fColor,
      [
        fColor,
        // A thin lit skin: least where the eye looks through it square, most
        // where it looks along it. Both sides are drawn, so the sign is nothing.
        'float jellyFacing = abs( dot( normalize( vJellyN ), normalize( vJellyV ) ) );',
        `float jellyRim = pow( 1.0 - jellyFacing, ${glsl(BELL.RIM_POWER)} );`,
        // The radial canals, crown to lip, and the lip's own band.
        `float jellyRib = pow( abs( cos( atan( vJellyP.z, vJellyP.x ) * ${glsl(BELL.RIBS / 2)} ) ), ${glsl(BELL.RIB_POWER)} );`,
        `float jellyLipOff = ( vJellyP.y - uJellyShape.x ) / ${glsl(BELL.LIP_M)};`,
        'float jellyLip = exp( - jellyLipOff * jellyLipOff );',
        // The wave of light (`jellyPulse`), by metres below the crown.
        `float jellySince = mod( vJellyClock, ${glsl(PULSE.PERIOD_S)} );`,
        `float jellyOff = ( ( uJellyShape.y - vJellyP.y ) - ( ${glsl(PULSE.SPEED_MPS)} * jellySince - ${glsl(PULSE.LEAD * PULSE.WIDTH_M)} ) ) / ${glsl(PULSE.WIDTH_M)};`,
        'float jellyWave = uJellyMoves * vJellyGain * exp( - jellyOff * jellyOff );',
        // x: a face square to the eye. y: its edge. z: a canal. w: the lip.
        'diffuseColor.rgb *= ( uJellySkin.x + uJellySkin.y * jellyRim + uJellySkin.z * jellyRib + uJellySkin.w * jellyLip ) * ( 1.0 + jellyWave );',
        // A neighbouring lantern's light on this skin (lanternSpill.ts;
        // #1861), after the skin's own pattern so it washes over it: by
        // where the skin stands, not which way it faces — a thin lit skin is
        // lit through as much as on — and never its own bell's, its slot's
        // index being its own instance id.
        'vec3 jellySpillTo;',
        'vec3 jellySpill = vec3( 0.0 );',
        'for ( int g = 0; g < ECHOES_LANTERN_GROUPS; g ++ ) {',
        '  if ( ! echoesSpillNear( g, vJellyW ) ) continue;',
        '  for ( int k = 0; k < ECHOES_LANTERN_GROUP; k ++ ) {',
        '    jellySpill += echoesLanternSpill( g * ECHOES_LANTERN_GROUP + k, vJellyW, vJellySelf, jellySpillTo );',
        '  }',
        '}',
        `diffuseColor.rgb += jellySpill * ${glsl(SPILL.MEMBRANE)};`,
      ].join('\n')
    );
}

/** A template's jelly uniforms, from where its lip and crown stand. */
export function jellyUniforms(shape: JellyShape): JellyUniforms {
  return {
    uJellyTime: { value: 0 },
    uJellyMoves: { value: 1 },
    uJellyShape: { value: new Vector3(shape.lipY, shape.crownY, shape.lipR) },
    // Every instance, until the layer counts the far bloom's among them.
    uJellyNear: { value: Number.MAX_SAFE_INTEGER },
  };
}

/**
 * The membrane a part of a jelly's file is drawn as at High: its `bell`, or
 * the short lobes of its `core`, which are a steadier and plainer light.
 */
export function jellyMembrane(part: 'bell' | 'core', uniforms: JellyUniforms): MeshBasicMaterial {
  const skin =
    part === 'bell'
      ? new Vector4(BELL.LEVEL, BELL.RIM, BELL.RIB, BELL.MARGIN)
      : new Vector4(BELL.CORE, 0, 0, 0);
  const material = new MeshBasicMaterial({
    color: new Color(JELLY_LANTERN),
    // Scene-referred light in the world pass, as a body's own point is
    // (lifeGlow.ts): it adds to what is behind it and leaves alpha, which
    // there is what the water left of the surface behind.
    toneMapped: false,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    depthWrite: false,
    side: DoubleSide,
    // Light adds in any order, so both sides go in one draw: three would
    // otherwise draw a blended two-sided part twice, back faces then front.
    forceSinglePass: true,
    // The water takes it with distance (water.ts `installWaterFog`).
    fog: true,
  });
  material.name = `jelly_${part}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, LANTERN_SPILL_UNIFORMS, {
      uJellySkin: { value: skin },
    });
    patchJellyMembrane(shader);
  };
  material.customProgramCacheKey = () => 'jelly-membrane-3';
  // Blended, and still the world pass's (PerspectiveView `enterWorldLayer`).
  material.userData.worldLayer = true;
  return material;
}

/** A membrane in another palette's lantern: the layer calls this each frame. */
export function tintJellyMembrane(material: Material, token: number): void {
  if (material instanceof MeshBasicMaterial && material.userData.worldLayer === true) {
    material.color.setHex(token);
  }
}

/**
 * A part's geometry as a membrane wears it: one normal a vertex, so the skin
 * curves where the file's facets meet. The file is flat-shaded for the kit's
 * stone, and a membrane shaded a facet at a time is a lit polyhedron.
 */
export function smoothMembrane(geometry: BufferGeometry): BufferGeometry {
  const bare = new BufferGeometry();
  bare.setAttribute('position', geometry.getAttribute('position').clone());
  if (geometry.index !== null) bare.setIndex(geometry.index.clone());
  const smooth = mergeVertices(bare, 1e-4);
  smooth.computeVertexNormals();
  smooth.computeBoundingSphere();
  bare.dispose();
  return smooth;
}

const hash = (n: number): number => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/** Lights one jelly carries: the glow round its bell, its seats and its strands' beads. */
export function jellyLightCount(seats: number): number {
  return 1 + seats + STRANDS.COUNT * STRANDS.BEADS;
}

/**
 * What the wave of light adds to what it passes: the whole of it on a
 * lantern by the fleet, and the softer one on a lantern of the far bloom,
 * where 120 whole waves out of step would be a river of flashes (#1859).
 */
export function jellyWaveGain(far: boolean): number {
  return far ? FAR.PULSE_GAIN : PULSE.GAIN;
}

/** Texels a jelly's row of the table takes: one a strand, then its beads' own shares, four a texel. */
const ROW_TEXELS = STRANDS.COUNT + Math.ceil((STRANDS.COUNT * STRANDS.BEADS) / 4);

/**
 * What of the strands depends only on a jelly's place in its list, a row a
 * jelly: each strand's bearing as a cosine and a sine, its length in metres and
 * its phase, then each bead's own share of its level, since no two are alike.
 * Drawn once and kept, and only added to when a build stands more.
 */
export function strandTable(
  jellies: number,
  kept: Float32Array<ArrayBuffer> = new Float32Array(0)
): Float32Array<ArrayBuffer> {
  const row = ROW_TEXELS * 4;
  if (kept.length >= jellies * row) return kept;
  const table = new Float32Array(jellies * row);
  table.set(kept);
  for (let index = kept.length / row; index < jellies; index++) {
    for (let k = 0; k < STRANDS.COUNT; k++) {
      const seed = index * 131 + k;
      const bearing = (2 * Math.PI * (k + 0.6 * hash(seed + 0.5))) / STRANDS.COUNT;
      const lengthM =
        STRANDS.LENGTH_M * (STRANDS.SHORTEST + (1 - STRANDS.SHORTEST) * hash(seed + 1.5));
      table.set(
        [Math.cos(bearing), Math.sin(bearing), lengthM, 2 * Math.PI * hash(seed + 2.5)],
        index * row + k * 4
      );
      for (let j = 0; j < STRANDS.BEADS; j++) {
        table[index * row + (STRANDS.COUNT * 4 + k * STRANDS.BEADS + j)] =
          0.7 + 0.3 * hash(seed * 31 + j);
      }
    }
  }
  return table;
}

/**
 * One jelly's points at rest, for every jelly: the glow in the water round the
 * bell, a point on each seat, and the beads of its strands from the lip down.
 *
 * `aGlow` is a light's width in metres and its level (lifeGlow.ts). `aHung.y`
 * says what it is: a bead's number, -1 for a seat and -2 for the glow. A seat's
 * and the glow's `position` is their place. A bead's is how far down its strand
 * it hangs, 0 at the lip to 1 at the tip, its share of the lip's radius, and how
 * far it sways, with `aHung.x` how far it trails. Curve shape, not tuning: a
 * strand hangs just inside the lip and gathers, bends more toward its tip, and
 * trails as a hanging line does.
 */
export function jellyLightPoints(
  shape: JellyShape,
  seats: readonly Vector3[]
): { position: Float32Array; aGlow: Float32Array; aHung: Float32Array } {
  const { lipY, crownY } = shape;
  const position = [0, (lipY + crownY) / 2, 0];
  const glow: number[] = [HALO.SIZE_M, HALO.LEVEL];
  const hung = [0, -2];
  for (const seat of seats) {
    position.push(seat.x, seat.y, seat.z);
    glow.push(LANTERN.SIZE_M, LANTERN.LEVEL);
    hung.push(0, -1);
  }
  for (let bead = 0; bead < STRANDS.COUNT * STRANDS.BEADS; bead++) {
    const t = ((bead % STRANDS.BEADS) + 1) / STRANDS.BEADS;
    position.push(t, STRANDS.ROOT - STRANDS.GATHER * t, STRANDS.SWAY_M * t ** 1.5);
    glow.push(STRANDS.SIZE_M * (1 - STRANDS.TAPER * t), STRANDS.LEVEL * (1 - t) ** STRANDS.FADE);
    hung.push(STRANDS.TRAIL_M * t * t, bead);
  }
  return {
    position: Float32Array.from(position),
    aGlow: Float32Array.from(glow),
    aHung: Float32Array.from(hung),
  };
}

/**
 * Where a light of a jelly stands in the jelly's own frame, and what its level
 * is multiplied by: the points' program, and what its test runs. A model swims
 * along +X, so a strand trails toward -X. `strand` is its row's texel, `own` its
 * bead's share, `clock` the jelly's own (`STAGGER_S`), and `gain` what the wave
 * of light adds as it passes (`jellyWaveGain`).
 */
export const JELLY_LIGHT_GLSL = [
  // How far the bell's stroke has drawn the lip in, 0 to 1: a brief squeeze and
  // a longer rest, the same in as out.
  'float jellyStroke( float clock ) {',
  `  float beat = 0.5 - 0.5 * cos( 6.2831853 * clock / ${glsl(SWIM.PERIOD_S)} );`,
  '  return uJellyMoves * beat * beat;',
  '}',
  // The wave of light at so many metres from the crown (`jellyPulse`).
  'float jellyPasses( float along, float clock ) {',
  `  float head = ${glsl(PULSE.SPEED_MPS)} * mod( clock, ${glsl(PULSE.PERIOD_S)} ) - ${glsl(PULSE.LEAD * PULSE.WIDTH_M)};`,
  `  float off = ( along - head ) / ${glsl(PULSE.WIDTH_M)};`,
  '  return uJellyMoves * exp( - off * off );',
  '}',
  'vec4 jellyLight( vec3 at, vec2 hung, vec4 strand, float own, float clock, float gain ) {',
  '  float bell = uJellyShape.y - uJellyShape.x;',
  `  float drawn = 1.0 - ${glsl(SWIM.SQUEEZE)} * jellyStroke( clock );`,
  '  if ( hung.y < - 1.5 ) return vec4( at, 1.0 );',
  '  if ( hung.y < - 0.5 ) return vec4( at.x * drawn, at.y, at.z * drawn, 1.0 + gain * jellyPasses( bell, clock ) );',
  '  float down = strand.z * at.x;',
  '  float radius = uJellyShape.z * drawn * at.y;',
  // Waving across its own bearing, a wave and a half along its length.
  `  float phase = strand.w + uJellyMoves * 6.2831853 * clock / ${glsl(STRANDS.SWAY_PERIOD_S)};`,
  `  float sway = at.z * sin( phase - ${glsl(3 * Math.PI)} * at.x );`,
  '  float x = strand.x * radius - strand.y * sway - hung.x;',
  '  float z = strand.y * radius + strand.x * sway;',
  '  return vec4( x, uJellyShape.x - down, z, own * ( 1.0 + gain * jellyPasses( bell + down, clock ) ) );',
  '}',
].join('\n');

/** The anchors the points' program needs of three's, beside `LIFE_GLOW_ANCHORS`. */
export const JELLY_LIGHT_ANCHORS = [
  '#include <common>',
  '#include <begin_vertex>',
  '#include <logdepthbuf_vertex>',
] as const;

/** A light's program (`patchLifeGlow`) as a jelly's: the bell's instance places it. */
export function patchJellyLights(shader: { vertexShader: string }): void {
  const [vCommon, vBegin, vAfter] = JELLY_LIGHT_ANCHORS;
  shader.vertexShader = shader.vertexShader
    .replace(
      vCommon,
      [
        vCommon,
        // The matrix of the bell this instance hangs from, its own buffer.
        'attribute mat4 aBell;',
        'attribute vec2 aHung;',
        'uniform float uJellyTime;',
        'uniform float uJellyMoves;',
        'uniform float uJellyNear;',
        'uniform vec3 uJellyShape;',
        'uniform highp sampler2D uJellyStrands;',
        JELLY_LIGHT_GLSL,
      ].join('\n')
    )
    .replace(
      vBegin,
      [
        vBegin,
        'vec4 jellyStrand = vec4( 0.0 );',
        'float jellyOwn = 1.0;',
        'if ( aHung.y >= 0.0 ) {',
        '  int jellyBead = int( aHung.y + 0.5 );',
        `  jellyStrand = texelFetch( uJellyStrands, ivec2( jellyBead / ${STRANDS.BEADS}, gl_InstanceID ), 0 );`,
        `  vec4 jellyFour = texelFetch( uJellyStrands, ivec2( ${STRANDS.COUNT} + jellyBead / 4, gl_InstanceID ), 0 );`,
        '  jellyOwn = jellyFour[ jellyBead % 4 ];',
        '}',
        // The bell's clock and its gain, by the same instance (`patchJellyMembrane`).
        `float jellyClock = uJellyTime + float( gl_InstanceID ) * ${glsl(STAGGER_S)};`,
        `float jellyGain = float( gl_InstanceID ) < uJellyNear ? ${glsl(PULSE.GAIN)} : ${glsl(FAR.PULSE_GAIN)};`,
        'vec4 jellyLit = jellyLight( position, aHung, jellyStrand, jellyOwn, jellyClock, jellyGain );',
        'transformed = ( aBell * vec4( jellyLit.xyz, 1.0 ) ).xyz;',
        // A slot the ground refuses keeps its place at no scale, where every light
        // of it would stand on one point: none of them adds any.
        'if ( dot( aBell[ 0 ], aBell[ 0 ] ) < 1e-9 ) jellyLit.w = 0.0;',
      ].join('\n')
    )
    .replace(vAfter, `vGlowLevel *= jellyLit.w;\n${vAfter}`);
}

/**
 * The points of light a build's jellies carry, one draw in the world pass: an
 * instance a jelly, placed by its bell's own matrix (docs/art-direction.md, "A
 * jelly is a lantern"). A frame writes four uniforms and no buffer.
 */
export class JellyLights {
  readonly points: Points;
  private readonly material: PointsMaterial;
  private strands = new Float32Array(0);
  private readonly uniforms = {
    uJellyTime: { value: 0 },
    uJellyMoves: { value: 1 },
    uJellyNear: { value: 0 },
    uJellyShape: { value: new Vector3() },
    uJellyStrands: { value: null as DataTexture | null },
  };
  /** Lights a jelly of this build carries, and jellies standing. */
  private each = 0;
  private standing = 0;

  constructor() {
    // A point's level is its own, so the cloud's is 1.
    this.material = lifeGlowMaterial(JELLY_LANTERN, 1);
    this.material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      patchLifeGlow(shader);
      patchJellyLights(shader);
    };
    this.material.customProgramCacheKey = () => 'jelly-lights-1';
    this.points = new Points(new InstancedBufferGeometry(), this.material);
    this.points.name = 'jelly_lantern';
    this.points.userData.worldLayer = true;
    // The program places every light, so the object's own bounds say nothing.
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  /** Hang a build's lights from its bells: `bells` is their instances' own matrices. */
  hang(shape: JellyShape, seats: readonly Vector3[], bells: InstancedBufferAttribute): void {
    this.clear();
    const geometry = new InstancedBufferGeometry();
    const { position, aGlow, aHung } = jellyLightPoints(shape, seats);
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    geometry.setAttribute('aGlow', new BufferAttribute(aGlow, 2));
    geometry.setAttribute('aHung', new BufferAttribute(aHung, 2));
    // A light with no seat to face by faces everywhere (lifeGlow.ts).
    geometry.setAttribute('aGlowFace', new BufferAttribute(new Float32Array(position.length), 3));
    geometry.setAttribute('aBell', bells);
    this.points.geometry = geometry;
    this.each = position.length / 3;
    this.uniforms.uJellyShape.value.set(shape.lipY, shape.crownY, shape.lipR);
    const table = strandTable(bells.count, this.strands);
    if (table === this.strands) return;
    this.strands = table;
    this.uniforms.uJellyStrands.value?.dispose();
    const texture = new DataTexture(table, ROW_TEXELS, bells.count, RGBAFormat, FloatType);
    texture.needsUpdate = true;
    this.uniforms.uJellyStrands.value = texture;
  }

  /**
   * Per frame, on the clock and the gain its bells are drawn by: the first
   * `instances` of the bells, of which `standing` are jellies.
   */
  update(bells: JellyUniforms, instances: number, standing: number): void {
    this.uniforms.uJellyTime.value = bells.uJellyTime.value;
    this.uniforms.uJellyMoves.value = bells.uJellyMoves.value;
    this.uniforms.uJellyNear.value = bells.uJellyNear.value;
    this.material.color.setHex(JELLY_LANTERN);
    (this.points.geometry as InstancedBufferGeometry).instanceCount = instances;
    this.standing = standing;
    this.points.visible = standing > 0;
  }

  /** Lights standing, for the probe and the tests. */
  get count(): number {
    return this.standing * this.each;
  }

  /** Let a build's bells go: their buffers go with them. */
  clear(): void {
    this.points.geometry.dispose();
    this.points.geometry = new InstancedBufferGeometry();
    this.points.visible = false;
    this.standing = 0;
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
    this.uniforms.uJellyStrands.value?.dispose();
  }
}
