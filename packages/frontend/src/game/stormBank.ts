/**
 * The bank of silt that stands up along a resonance storm's edge, and the glow of its strikes
 * in the water (docs/art-direction.md, "A storm"; #2643): one pass of the lit frame at half its
 * size, against the world's depth, into a target of its own. The composite lays it before the
 * world (stormLight.ts `echoesStormSeen`).
 *
 * The bank is matter and not light, so it hides what stands behind it, as no volume of the
 * scatter pass does: rgb is the light it sends, and alpha what it lets through. It is thin enough
 * that a hull in it is still a shape. It boils where it stands: its noise climbs through it, and
 * nothing of it goes sideways, since sideways motion states a current (docs/map-visuals.md §8).
 *
 * It reads the camera only as any world draw does, so nothing here turns with the screen
 * (docs/graphics-standards.md gate 8).
 */

import {
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type DepthTexture,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { LIT_IRRADIANCE_GLSL } from './litGround.ts';
import { SEARCHLIGHT_UNIFORMS } from './searchlights.ts';
import {
  STORM_DEEP_GLSL,
  STORM_LIGHTS,
  STORM_NOISE_GLSL,
  STORM_PALE_GLSL,
  STORM_STATE_GLSL,
  STORM_STRIKE_GLSL,
  STORM_UNIFORMS,
  stormFloat as glsl,
} from './stormLight.ts';

const { BANK, MAX, STRIKE } = HIGH_GRAPHICS.STORM;

/** The highest any of it stands, as a share of `BANK.HIGH_UP`: where its noise is at its most. */
export const BANK_TOP = 1.65;
/** Ground under this, drawn metres, is under the whole of it: the floor's own ripples. */
const BANK_FOOT = 2;

const VERTEX = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = vec4( position.xy, 0.0, 1.0 );',
  '}',
].join('\n');

/** One of the three noises the bank is made of, climbing through it. */
const noise = (k: 0 | 1 | 2, off: string): string =>
  `echoesStormNoise( echoesStormTilt( vec3( p.x * ${glsl(BANK.PER_M[k])}, h * ${glsl(BANK.UP_PER_M[k])} - clock * ${glsl(BANK.PER_S[k])}, p.z * ${glsl(BANK.PER_M[k])} ) )${off} )`;

export const STORM_BANK_FRAGMENT = [
  'uniform sampler2D tDepth;',
  'uniform mat4 uInvViewProj;',
  'uniform vec3 uEye;',
  'uniform float uReachM;',
  // The drawn ground's height (searchlights.ts).
  'uniform sampler2D tSearchGround;',
  'uniform vec2 uSearchMap;',
  // The lowest and the highest each storm's bank can be, world Y.
  `uniform vec4 uStormTall[ ${MAX} ];`,
  'varying vec2 vUv;',
  STORM_STATE_GLSL,
  STORM_NOISE_GLSL,
  STORM_STRIKE_GLSL,
  LIT_IRRADIANCE_GLSL,
  // What the water leaves of a light so far from the eye.
  'float echoesStormSwim( float far ) {',
  '  return uReachM > 0.0 ? exp( - ( far * far ) / ( uReachM * uReachM ) ) : 1.0;',
  '}',
  'void main() {',
  '  vec4 at = uInvViewProj * vec4( vUv * 2.0 - 1.0, texture2D( tDepth, vUv ).r * 2.0 - 1.0, 1.0 );',
  '  vec3 toWorld = at.xyz / at.w - uEye;',
  '  float tWorld = length( toWorld );',
  '  vec3 ray = toWorld / tWorld;',
  // The strikes in the water, at three places along each, summed along the sight line.
  '  vec3 glow = vec3( 0.0 );',
  `  for ( int i = 0; i < ${STORM_LIGHTS}; i ++ ) {`,
  '    if ( i >= uStormArcs ) break;',
  '    for ( float k = 0.15; k < 1.0; k += 0.35 ) {',
  '      vec3 from = uEye - mix( uStormArcA[ i ].xyz, uStormArcB[ i ].xyz, k );',
  '      float b = dot( from, ray );',
  '      float h = sqrt( max( 0.0, dot( from, from ) - b * b ) + 60.0 );',
  '      float seen = ( atan( ( tWorld + b ) / h ) - atan( b / h ) ) / h;',
  `      glow += ${STORM_PALE_GLSL} * ( uStormArcA[ i ].w * ${glsl(STRIKE.WATER)} * seen * exp( - h / ( 0.3 * uStormArcB[ i ].w ) ) * echoesStormSwim( clamp( - b, 0.0, tWorld ) ) );`,
  '    }',
  '  }',
  '  float first = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );',
  '  vec3 sent = vec3( 0.0 );',
  '  float through = 1.0;',
  // The nearest storm first, as they are listed.
  `  for ( int s = 0; s < ${MAX}; s ++ ) {`,
  '    if ( s >= uStorms ) break;',
  `    if ( through <= ${glsl(BANK.THROUGH)} ) break;`,
  '    vec2 o = uEye.xz - uStormAt[ s ].xy;',
  '    float radius = uStormAt[ s ].z;',
  '    float level = uStormAt[ s ].w;',
  '    float clock = uStormNow[ s ].x;',
  '    float a = max( dot( ray.xz, ray.xz ), 1e-6 );',
  '    float b = dot( o, ray.xz );',
  '    float outer = b * b - a * ( dot( o, o ) - radius * radius );',
  '    if ( outer <= 0.0 ) continue;',
  // The part of the line in the drum the storm stands in, under the bank's top and before the world.
  '    float t0 = max( 0.0, ( - b - sqrt( outer ) ) / a );',
  '    float t1 = min( tWorld, ( - b + sqrt( outer ) ) / a );',
  '    if ( abs( ray.y ) > 1e-5 ) {',
  '      float low = ( uStormTall[ s ].x - uEye.y ) / ray.y;',
  '      float high = ( uStormTall[ s ].y - uEye.y ) / ray.y;',
  '      t0 = max( t0, min( low, high ) );',
  '      t1 = min( t1, max( low, high ) );',
  '    }',
  '    if ( t1 <= t0 ) continue;',
  // Inside the bank there is none of it, so the line is read where it goes in and where it comes
  // out, and not in the clear water between.
  `    float clear = ${glsl(BANK.FROM[0])} * radius;`,
  '    float inner = b * b - a * ( dot( o, o ) - clear * clear );',
  '    float skips = inner > 0.0 ? clamp( ( - b - sqrt( inner ) ) / a, t0, t1 ) : t1;',
  '    float again = inner > 0.0 ? clamp( ( - b + sqrt( inner ) ) / a, t0, t1 ) : t1;',
  '    float reads = ( skips - t0 ) + ( t1 - again );',
  '    if ( reads <= 0.0 ) continue;',
  `    float dt = reads / ${glsl(BANK.STEPS)};`,
  `    for ( int k = 0; k < ${BANK.STEPS}; k ++ ) {`,
  '      float t = t0 + ( float( k ) + first ) * dt;',
  '      if ( t > skips ) t += again - skips;',
  '      vec3 p = uEye + ray * t;',
  // Past the map's edge there is no floor to raise any off.
  '      vec2 inMap = min( p.xz, uSearchMap - p.xz );',
  '      float edge = smoothstep( 0.0, 90.0, min( inMap.x, inMap.y ) );',
  '      if ( edge <= 0.0 ) continue;',
  '      float h = p.y - textureLod( tSearchGround, p.xz / uSearchMap, 0.0 ).r;',
  '      float x = distance( p.xz, uStormAt[ s ].xy ) / radius;',
  // It stands to the storm's edge and ends there, with a face.
  `      float bank = smoothstep( ${glsl(BANK.FROM[0])}, ${glsl(BANK.FROM[1])}, x );`,
  `      float high = ${glsl(BANK.HIGH_UP)} * bank * uStormHas[ s ].w;`,
  `      if ( h > high * ${glsl(BANK_TOP)} || h < ${glsl(-BANK_FOOT)} ) continue;`,
  `      float body = 0.5 * ${noise(0, '')} + 0.32 * ${noise(1, ' + 17.0')} + 0.18 * ${noise(2, ' - 9.0')};`,
  '      float top = high * ( 0.35 + 1.3 * body );',
  '      float rise = clamp( h / max( top, 1.0 ), 0.0, 1.0 );',
  `      float dens = min( 1.0, level * 2.5 ) * edge * bank * smoothstep( 0.3, 0.6, body + 0.18 * ( 1.0 - rise ) ) * clamp( ( top - h ) / max( 0.4 * top, 1.0 ), 0.0, 1.0 ) * ( 1.0 - smoothstep( ${glsl(BANK.ENDS[0])}, ${glsl(BANK.ENDS[1])}, x ) );`,
  '      if ( dens <= 0.001 ) continue;',
  // Its tops take the water's own light. Its foot is lit by the charged floor, and all of it
  // from inside by the great strikes, the near of it most by one that floods.
  `      vec3 light = echoesLitIrradiance( vec3( 0.0, 1.0, 0.0 ), p.y ) * ( ${glsl(BANK.LID)} * ( 0.1 + 0.9 * rise * sqrt( rise ) ) * smoothstep( 0.3, 0.75, body ) );`,
  `      light += ${STORM_DEEP_GLSL} * ( ${glsl(BANK.UNDER)} * level * ( 0.25 + 1.75 * echoesStormPatch( p.xz, clock ) ) * exp( - max( h, 0.0 ) / ${glsl(BANK.UNDER_UP)} ) );`,
  `      light += uStormInk * ( ${glsl(BANK.FLOODED)} * echoesStormFlood( p.xz ) );`,
  `      for ( int i = 0; i < ${STORM_LIGHTS}; i ++ ) {`,
  '        if ( i >= uStormGreats ) break;',
  `        light += uStormInk * ( ${glsl(BANK.STRUCK)} * uStormArcA[ i ].w * echoesArcFall( distance( echoesArcNearest( i, p ), p ), uStormArcB[ i ].w ) );`,
  '      }',
  `      float took = 1.0 - exp( - dens * dt * ${glsl(BANK.THICK)} );`,
  `      sent += through * took * echoesStormSwim( t ) * light * vec3( ${BANK.ALBEDO.map(glsl).join(', ')} ) * 0.3183;`,
  '      through *= 1.0 - took;',
  `      if ( through < ${glsl(BANK.THROUGH)} ) break;`,
  '    }',
  '  }',
  // A hull standing in it is still a shape.
  `  through = max( through, ${glsl(BANK.THROUGH)} );`,
  '  gl_FragColor = vec4( sent + glow * mix( 1.0, through, 0.8 ), through );',
  '}',
].join('\n');

export class StormBank {
  /** The pass's own scene: one draw over the whole of it. */
  readonly scene = new Scene();
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private target: WebGLRenderTarget | null = null;
  private readonly uniforms = {
    ...STORM_UNIFORMS,
    tSearchGround: SEARCHLIGHT_UNIFORMS.tSearchGround,
    uSearchMap: SEARCHLIGHT_UNIFORMS.uSearchMap,
    tDepth: { value: null as DepthTexture | null },
    uInvViewProj: { value: new Matrix4() },
    uEye: { value: new Vector3() },
    uReachM: { value: 0 },
    uStormTall: { value: Array.from({ length: MAX }, () => new Vector4()) },
  };
  readonly material = new ShaderMaterial({
    name: 'storm-bank',
    uniforms: this.uniforms,
    vertexShader: VERTEX,
    fragmentShader: STORM_BANK_FRAGMENT,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });
  private readonly quad = new Mesh(new PlaneGeometry(2, 2), this.material);

  constructor() {
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  /** The lowest and the highest the `slot`th storm's bank can be this frame, world Y. */
  setTall(slot: number, lowY: number, highY: number): void {
    this.uniforms.uStormTall.value[slot]!.set(lowY, highY, 0, 0);
  }

  /** Bytes its target holds (gate 6): none until its programs are asked for, or a storm is drawn. */
  get bytes(): number {
    return this.target === null ? 0 : this.target.width * this.target.height * 8;
  }

  /** Its target, at half the size of a frame so wide and high. */
  sized(width: number, height: number): WebGLRenderTarget {
    const [w, h] = [Math.max(1, width >> 1), Math.max(1, height >> 1)];
    if (this.target === null) {
      this.target = new WebGLRenderTarget(w, h, {
        type: HalfFloatType,
        format: RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        generateMipmaps: false,
      });
      this.target.texture.name = 'high-storm';
    } else if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);
    return this.target;
  }

  /**
   * Draw it for a frame so wide and high whose world has `depth`, and hand the composite what
   * was drawn. The renderer's target and clear state are the caller's to restore.
   */
  render(
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    depth: DepthTexture,
    width: number,
    height: number,
    reachM: number
  ): void {
    const u = this.uniforms;
    const target = this.sized(width, height);
    u.tDepth.value = depth;
    u.uInvViewProj.value
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .invert();
    u.uEye.value.copy(camera.position);
    u.uReachM.value = reachM;
    (u.uStormSize.value as Vector2).set(target.width, target.height);
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
    u.tStorm.value = target.texture;
  }

  /** Let the target go: the match is over, or its context lost. */
  release(): void {
    this.target?.dispose();
    this.target = null;
    this.uniforms.tStorm.value = null;
  }

  dispose(): void {
    this.release();
    this.quad.geometry.dispose();
    this.material.dispose();
  }
}
