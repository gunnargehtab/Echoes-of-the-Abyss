/**
 * The dust Sorrowgate's arch raises when it falls, at the High graphics
 * quality (docs/sorrowgate-arch-study.md §12, "The dust of the fall"; #2429).
 *
 * At Low the fall raises a cloud of motes at the wall's foot, a tenth of the
 * silt's colour, on the canvas (landmarkSift.ts). At High the world layer is
 * lit, so its dust is matter in the water, which shows by the light on it, the
 * Lid's glow. Half of it hangs where the arch stood, in the arch's own outline,
 * and comes down; the rest rolls out from the wall's foot over the floor.
 *
 * It takes no pool and no searchlight. The arch's lamps are out, and the
 * mission stands no beam in it: the flight under way is too quiet to throw one,
 * and the tenders are held until the dust is down (the doc's part says so).
 *
 * It draws into the scatter pass's target, over the sources' volumes and the
 * beams' cones (lightVolumes.ts, searchlightVolumes.ts), with the same blend
 * and against the same depth: one instanced shape a puff. A puff is a soft
 * ball. Each fragment sums the ball along the part of its sight line that lies
 * inside it and in front of the world, exactly, since the ball's density has a
 * closed sum. So dust thins to nothing where it meets the floor, the wall or a
 * hull, and has no edge where a flat card would be cut by one. The target is a
 * quarter of the frame's pixels, which is what lets the puffs be large.
 *
 * It only ever adds light, so it covers nothing: what stands in the dust is
 * still drawn, and a mark is drawn after it (highFrame.ts).
 *
 * It answers one thing, the ground change every client receives, and never a
 * reload. Where each puff goes is a hash of its own number: nothing a match
 * does moves one. Its clock runs smoothly, since High releases the 5 Hz grid
 * for the world; reduced motion raises none, and the view cuts to the ruin.
 *
 * TUNABLE until the owner accepts it on the named GPU's frames:
 * `HIGH_GRAPHICS.FALL_DUST` in packages/shared/src/constants.ts.
 */

import {
  CircleGeometry,
  Color,
  CustomBlending,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Matrix4,
  Mesh,
  OneFactor,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type DepthTexture,
  type PerspectiveCamera,
  type WebGLRenderTarget,
  type WebGLRenderer,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { LIT_IRRADIANCE_GLSL } from './litGround.ts';
import { SILT_COLOR } from './siltPlume.ts';

const SPEC = HIGH_GRAPHICS.FALL_DUST;

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/** Floats a puff: where it starts and when, how far it goes, how it ends, and when it shows. */
export const PUFF_STRIDE = 13;
/** Where in them the veil's shade is, which alone is written again (`setShade`). */
const VEIL_AT = 11;
/** Seconds a puff takes to come up to its whole light. */
const SHOWS_S = 0.35;
/**
 * Light too faint to see, in the frame's linear units: a quarter of one step
 * of the display over water as dark as the court's. A puff is drawn out to
 * where it gives less, which a fading one reaches well inside its rim. It is
 * the pass's one cost, and it was dearest when the dust was all but gone.
 */
const UNSEEN = 0.0002;
/** Sides of the shape a puff is drawn as: eight cover a disc with a sixth less than four. */
const SIDES = 8;
/** A puff's facing to the Lid's glow: matter all round, which looks up on the whole. */
const FACING = 0.7;
/** The seconds after the ground change at which the last puff has settled. */
export const FALL_DUST_SECONDS = Math.max(
  SPEC.HANG.LAG_S + SPEC.HANG.LIFE_S,
  SPEC.ROLL.LAG_S[1] + SPEC.ROLL.LIFE_S
);

const VERTEX = [
  // xyz: where the puff starts from. w: how long after the ground change it does.
  'attribute vec4 aHome;',
  // How far it goes out over the floor, east and south; what it climbs; what it sinks.
  'attribute vec4 aWay;',
  // How long it is on its way; its radius at both ends; the acoustic veil's shade.
  'attribute vec4 aPuff;',
  // When it shows: a puff that hangs is there before it starts down.
  'attribute float aShown;',
  'uniform float uDustS;',
  'uniform vec3 uEye;',
  'varying vec3 vCentre;',
  'varying float vRadius;',
  'varying vec3 vLight;',
  LIT_IRRADIANCE_GLSL,
  'void main() {',
  '  vCentre = aHome.xyz;',
  '  vRadius = aPuff.y;',
  '  vLight = vec3( 0.0 );',
  '  float shown = uDustS - aShown;',
  '  float t = max( 0.0, ( uDustS - aHome.w ) / aPuff.x );',
  // Not there yet, or settled: no corner of the shape is on the screen.
  '  if ( shown <= 0.0 || t >= 1.0 ) {',
  '    gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );',
  '    return;',
  '  }',
  // Thrown fast and slowing, as the water takes it.
  '  float left = 1.0 - t;',
  '  float slowing = 1.0 - left * left;',
  '  float gone = 1.0 - left * left * left;',
  '  float climbed = aWay.z * slowing - aWay.w * smoothstep( 0.0, 1.0, t );',
  '  vCentre += vec3( aWay.x * gone, climbed, aWay.y * gone );',
  '  vRadius = mix( aPuff.y, aPuff.z, slowing );',
  `  vec3 lit = echoesLitIrradiance( vec3( 0.0, ${glsl(FACING)}, 0.0 ), vCentre.y );`,
  `  vLight = lit * vec3( ${[SILT_COLOR.r, SILT_COLOR.g, SILT_COLOR.b].map(glsl).join(', ')} )`,
  `    * ( ${glsl(SPEC.ALBEDO)} * smoothstep( 0.0, ${glsl(SHOWS_S)}, shown ) * left * sqrt( left ) * aPuff.w );`,
  // The ball out to where its light can be seen: along a line that passes its
  // heart at a share of its radius it gives ( 1 - share squared ) to the 5 / 2
  // of what it gives through the heart.
  '  float peak = max( vLight.r, max( vLight.g, vLight.b ) );',
  `  float seen = peak > ${glsl(UNSEEN)} ? 1.0 - pow( ${glsl(UNSEEN)} / peak, 0.4 ) : 0.0;`,
  '  if ( seen <= 0.0 ) {',
  '    gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );',
  '    return;',
  '  }',
  '  float reach = vRadius * sqrt( seen );',
  // A shape square to the line from the eye to the ball, just wide enough to
  // cover that from here. From nearly inside, or inside, the ball may fill the
  // screen, so the shape does.
  '  vec3 toCentre = vCentre - uEye;',
  '  float far = length( toCentre );',
  '  if ( far > 1.1 * reach ) {',
  '    vec3 ahead = toCentre / far;',
  '    vec3 side = normalize( cross( ahead, abs( ahead.y ) < 0.99 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ) );',
  '    float cover = reach * far / sqrt( far * far - reach * reach );',
  '    vec3 corner = vCentre + ( side * position.x + cross( side, ahead ) * position.y ) * cover;',
  '    gl_Position = projectionMatrix * ( viewMatrix * vec4( corner, 1.0 ) );',
  '  } else {',
  '    gl_Position = vec4( position.xy * 1.5, 0.0, 1.0 );',
  '  }',
  '}',
].join('\n');

const FRAGMENT = [
  'uniform sampler2D tDepth;',
  'uniform mat4 uInvViewProj;',
  'uniform vec3 uEye;',
  'uniform vec2 uTexel;',
  'uniform float uReachM;',
  'varying vec3 vCentre;',
  'varying float vRadius;',
  'varying vec3 vLight;',
  // The ball's density, ( 1 - r * r ) squared, summed along a line that passes
  // its heart at a distance: `open` is 1 less that distance squared, in radii,
  // and `s` how far along the line from the nearest point.
  'float echoesDustSum( float open, float s ) {',
  '  float s2 = s * s;',
  '  return s * ( open * open - s2 * ( 0.6666667 * open - 0.2 * s2 ) );',
  '}',
  'void main() {',
  // Where this pixel's sight line ends: on the world, or at the far plane.
  '  vec2 uv = gl_FragCoord.xy * uTexel;',
  '  float depth = texture2D( tDepth, uv ).r;',
  '  vec4 at = uInvViewProj * vec4( uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );',
  '  vec3 toWorld = at.xyz / at.w - uEye;',
  '  float tWorld = length( toWorld );',
  '  vec3 ray = toWorld / tWorld;',
  // The part of the line inside the ball, and in front of the world.
  '  vec3 fromCentre = uEye - vCentre;',
  '  float along = dot( fromCentre, ray );',
  '  float open = 1.0 - ( dot( fromCentre, fromCentre ) - along * along ) / ( vRadius * vRadius );',
  '  if ( open <= 0.0 ) discard;',
  '  float half_ = sqrt( open );',
  '  float s0 = max( - half_, along / vRadius );',
  '  float s1 = min( half_, ( tWorld + along ) / vRadius );',
  '  if ( s1 <= s0 ) discard;',
  // Against the whole of a line through its heart, 16 / 15 of a radius.
  '  float thick = 0.9375 * ( echoesDustSum( open, s1 ) - echoesDustSum( open, s0 ) );',
  // And the swim back to the eye, as the water takes any light (water.ts).
  '  float mid = max( 0.0, 0.5 * ( s0 + s1 ) * vRadius - along );',
  '  float swim = uReachM > 0.0 ? exp( - ( mid * mid ) / ( uReachM * uReachM ) ) : 1.0;',
  '  gl_FragColor = vec4( vLight * ( thick * swim ), 1.0 );',
  '}',
].join('\n');

type ShadeFn = (xM: number, yM: number, out: Color) => void;
const TMP_SHADE = new Color();

export class FallDust {
  private readonly uniforms = {
    uDustS: { value: 0 },
    tDepth: { value: null as DepthTexture | null },
    uInvViewProj: { value: new Matrix4() },
    uEye: { value: new Vector3() },
    uTexel: { value: new Vector2(1, 1) },
    uReachM: { value: 0 },
  };
  private readonly material = new ShaderMaterial({
    name: 'fall-dust',
    uniforms: this.uniforms,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    // Light adds to light, over the pass's other volumes, and the world's
    // depth is read in the fragment (lightVolumes.ts).
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    depthTest: false,
    depthWrite: false,
  });
  private readonly mesh: Mesh;
  /** Its own, drawn alone into the scatter pass's target. */
  readonly scene = new Scene();
  private instances = new InstancedInterleavedBuffer(new Float32Array(0), PUFF_STRIDE);
  private startedMs: number | null = null;

  constructor() {
    this.mesh = new Mesh(this.shapes(new Float32Array(0)), this.material);
    // Drawn through the world's camera, whichever layer its pass has it on.
    this.mesh.layers.enableAll();
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  /** One flat shape a puff, round a disc of radius 1. */
  private shapes(puffs: Float32Array): InstancedBufferGeometry {
    const geometry = new InstancedBufferGeometry();
    const round = new CircleGeometry(1 / Math.cos(Math.PI / SIDES), SIDES);
    geometry.copy(round as unknown as InstancedBufferGeometry);
    this.instances = new InstancedInterleavedBuffer(puffs, PUFF_STRIDE);
    ['aHome', 'aWay', 'aPuff'].forEach((name, k) =>
      geometry.setAttribute(name, new InterleavedBufferAttribute(this.instances, 4, 4 * k))
    );
    geometry.setAttribute('aShown', new InterleavedBufferAttribute(this.instances, 1, 12));
    geometry.instanceCount = puffs.length / PUFF_STRIDE;
    return geometry;
  }

  private lay(puffs: Float32Array): void {
    this.mesh.geometry.dispose();
    this.mesh.geometry = this.shapes(puffs);
    this.startedMs = null;
    this.uniforms.uDustS.value = 0;
  }

  /**
   * Raise it on the ground change: `foot` is the line of the arch's foot under
   * the new wall's face, world units, from west to east, and `south` the way
   * out from the face. Its clock starts on the first tick after.
   */
  raise(foot: readonly [Vector3, Vector3], south: Vector3, shade: ShadeFn | null = null): void {
    this.lay(fallDustPuffs(foot, south));
    this.setShade(shade);
  }

  /** Puffs raised and not all settled: 0 draws nothing. */
  get puffs(): number {
    return this.instances.count;
  }

  /** Seconds since the ground change, as last ticked. */
  get seconds(): number {
    return this.uniforms.uDustS.value;
  }

  /**
   * Per frame: its clock, smooth, from the first tick after the change, or
   * `heldS` for a harness that holds the fall. Lets the puffs go once the last
   * has settled.
   */
  tick(nowMs: number, heldS: number | null = null): void {
    if (this.puffs === 0) return;
    if (this.startedMs === null) this.startedMs = nowMs;
    const seconds = heldS ?? (nowMs - this.startedMs) / 1000;
    if (heldS === null && seconds >= FALL_DUST_SECONDS) this.clear();
    else this.uniforms.uDustS.value = seconds;
  }

  /**
   * Take the acoustic veil's shade (docs/ui-ux.md §4.5) where each puff was
   * born, as the vents' smoke does: dust over water nobody is listening to
   * goes as cold as the ground under it. On the veil's cadence, never per frame.
   */
  setShade(shade: ShadeFn | null): void {
    if (this.puffs === 0) return;
    const puffs = this.instances.array;
    for (let at = 0; at < puffs.length; at += PUFF_STRIDE) {
      let veil = 1;
      if (shade !== null) {
        shade(puffs[at]!, puffs[at + 2]!, TMP_SHADE);
        veil = (TMP_SHADE.r + TMP_SHADE.g + TMP_SHADE.b) / 3;
      }
      puffs[at + VEIL_AT] = veil;
    }
    this.instances.needsUpdate = true;
  }

  /**
   * Add the dust to `target`, the scatter pass's, for a frame whose world has
   * `depth`. Nothing is cleared: the other volumes are already there. The
   * renderer's target and clear state are the caller's to restore.
   */
  render(
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    depth: DepthTexture,
    target: WebGLRenderTarget,
    reachM: number
  ): void {
    this.uniforms.tDepth.value = depth;
    this.uniforms.uInvViewProj.value
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .invert();
    this.uniforms.uEye.value.copy(camera.position);
    this.uniforms.uTexel.value.set(1 / target.width, 1 / target.height);
    this.uniforms.uReachM.value = reachM;
    renderer.setRenderTarget(target);
    renderer.autoClear = false;
    renderer.render(this.scene, camera);
  }

  /** Raise nothing, or let what is aloft go. */
  clear(): void {
    if (this.puffs > 0) this.lay(new Float32Array(0));
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * Every puff of a fall, `PUFF_STRIDE` floats each, as the vertex program reads
 * them. The first half rolls out from the foot; the rest hangs where the arch
 * stood, under its own outline. That is there almost at once, since the arch is
 * gone in the frame of the change, and what hung higher starts down later.
 */
export function fallDustPuffs(
  [west, east]: readonly [Vector3, Vector3],
  south: Vector3
): Float32Array {
  const { HANG, ROLL } = SPEC;
  const puffs = new Float32Array(SPEC.PUFFS * PUFF_STRIDE);
  for (let i = 0; i < SPEC.PUFFS; i++) {
    const rolls = i < SPEC.PUFFS / 2;
    const half = rolls ? ROLL : HANG;
    // Along the foot, a little past the arch's ends.
    const u = 0.5 + (dustHash(i, 1) - 0.5) * half.ALONG;
    const across = Math.min(1, Math.abs(2 * u - 1));
    // The arch's outline: whole in the middle, and what is left at the piers.
    const top = rolls ? ROLL.FROM_M : HANG.TOP_M * (1 - (1 - HANG.PIER) * across ** 1.6);
    const high = top * dustHash(i, 2);
    const lag = rolls
      ? ROLL.LAG_S[0] + (ROLL.LAG_S[1] - ROLL.LAG_S[0]) * dustHash(i, 3)
      : HANG.LAG_S * (0.35 * dustHash(i, 3) + 0.65 * (high / HANG.TOP_M));
    const out = half.OUT_M * (0.15 + 0.85 * dustHash(i, 5));
    // Within some 30 degrees of straight out from the face.
    const turn = (dustHash(i, 6) - 0.5) * 1.1;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const size = 0.6 + 0.8 * dustHash(i, 8);
    puffs.set(
      [
        west.x + (east.x - west.x) * u,
        west.y + (east.y - west.y) * u + high,
        west.z + (east.z - west.z) * u,
        lag,
        out * (south.x * cos - south.z * sin),
        out * (south.x * sin + south.z * cos),
        rolls ? ROLL.RISE_M * (0.2 + 0.8 * dustHash(i, 7)) : 0,
        rolls ? 0 : high * HANG.SUNK,
        half.LIFE_S * (0.7 + 0.3 * dustHash(i, 4)),
        half.RADIUS_M[0] * size,
        half.RADIUS_M[1] * size,
        1,
        rolls ? lag : lag * HANG.SHOWN,
      ],
      i * PUFF_STRIDE
    );
  }
  return puffs;
}

/** A stable 0–1 from a puff's number and a salt. */
function dustHash(i: number, salt: number): number {
  let h = Math.imul((i + 1) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
}
