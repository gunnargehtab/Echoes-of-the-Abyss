/**
 * The lit frame every match is drawn by (docs/art-direction.md, "Two layers, two
 * laws"; docs/graphics-standards.md gate 6; #1801). It is the game's one graphics
 * standard, and its name is High: a player could pick it over a plainer Low until
 * 30 December 2026. The Rift's chart, behind the campaign board and on the
 * flights to and from a mission, is not lit and never takes this path.
 *
 * The picture is two layers under two laws, so the frame is two passes of the
 * one scene, told apart by three's layers:
 *
 * 1. **The world pass.** Everything on `WORLD_LAYER` (the lit ground and
 *    stone, the props, the cladding of the player's own models) is drawn
 *    into a linear half-float target with the canvas's own four samples.
 *    Nothing in it is tone-mapped: three never tone-maps a draw into a
 *    target, so light stays scene-referred. The fog chunk is asked for its
 *    other half there (water.ts `installWaterFog`): a fragment only loses
 *    light to the water, and alpha holds what survived.
 * 2. **The scatter pass**, where the ground stands a source of its own or an
 *    own hull throws a searchlight: the light those scatter in the water,
 *    summed against the world's depth into a half-resolution target
 *    (lightVolumes.ts, searchlightVolumes.ts), and what the dust of a
 *    landmark's fall sends on while it is aloft (fallDust.ts), or the silt an
 *    own blast threw (blastMatter.ts).
 *    While a resonance storm is awake in the frame its bank is drawn here too,
 *    into a target of its own (stormBank.ts): matter that hides what is behind it.
 * 3. **The occlusion pass and the bloom passes** (highChain.ts): how much of
 *    the water above each point the ground round it hides, and the light
 *    over a soft threshold spread down four levels and back.
 * 4. **The composite.** One full-screen draw to the canvas sums the frame's
 *    light: the world's, occluded; the water's own, by what each pixel lost
 *    (waterMedium.ts); the sources' volumes; and the bloom. It grades the
 *    sum, runs the curve, and writes the world's depth, so the pass after it
 *    is hidden by the world. While an own blast lights the frame it is
 *    another program, which adds the blast's light and bends the world behind
 *    its front (blastLight.ts), and while a storm is awake in it a third, which
 *    draws the storm as well (stormLight.ts).
 * 5. **The tactical pass.** Everything else in the scene, drawn to the canvas
 *    unlit: its own materials, the per-material tone curve, and the fog that
 *    mixes toward the water's colour. So the world's light never reaches a mark,
 *    by construction. A mark stands bare on the lit world: nothing is held under
 *    it (#1801, D2), so no pass before this one knows where a mark is.
 *
 * The lamp halo and the chromatic split follow on the canvas as they always
 * have (PerspectiveView `renderFrame`).
 *
 * Alpha is why the water is added here and not in each material. Resolved,
 * a pixel's alpha is the mean of what its samples kept, so a frond's edge
 * against open water takes the water's light by its coverage, per sample. A
 * fog applied after the resolve from one depth a pixel would alias exactly
 * that edge.
 */

import {
  AlwaysDepth,
  Color,
  DataTexture,
  DepthTexture,
  DoubleSide,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type FogExp2,
  type Material,
  type Object3D,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { Biome, HIGH_GRAPHICS, type PlanRect } from '@echoes/shared';
import { BLAST_LIGHT_GLSL, BLAST_UNIFORMS } from './blastLight.ts';
import type { BlastMatter } from './blastMatter.ts';
import { STORM_LIGHT_GLSL, STORM_UNIFORMS } from './stormLight.ts';
import type { Storms } from './storms.ts';
import { BLOOM_THRESHOLD_GLSL, LightChain } from './highChain.ts';
import type { FallDust } from './fallDust.ts';
import { LightVolumes } from './lightVolumes.ts';
import { SearchlightVolumes } from './searchlightVolumes.ts';
import { WATER_HUE } from './palette.ts';
import { BACKDROP_SPAN_M, HIGH_WORLD_FOG_SIGN, WATER_RAMP_GLSL } from './water.ts';
import { WATER_MEDIUM_GLSL } from './waterMedium.ts';
import { EXTERIOR_FADE_GLSL } from './worldBorder.ts';

/** The layer the world pass draws: every renderable the world's light falls on. */
export const WORLD_LAYER = 1;

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/**
 * The alpha a surface of the world pass writes to be read as the water behind
 * it and not as ground (#2374). Everything else leaves there what the swim
 * spared of its light, which is never under 0. A hair under it and no more,
 * because a pixel's samples are averaged: one that is part ground and part
 * such a surface still reads as ground that has lost part of its light. What
 * adds its own light over one, a plume or a jelly, must leave alpha alone as
 * each does now (ventSmoke.ts), or its pixels would turn back into ground.
 */
export const OPEN_WATER_ALPHA = -0.001;

/**
 * A surface drawn as the water behind it: the wall under a map's edge
 * (docs/art-direction.md, "The water is a medium"; #2374). It gives no light
 * and says so in alpha, and it writes its depth, so it still hides what lies
 * under the ground from both passes. With a colour of its own it drew as a
 * black band under the edge line: the grade and the curve take the darks, and
 * no colour written as the display should show it comes through them as itself.
 */
export function openWaterSurface(): ShaderMaterial {
  return new ShaderMaterial({
    name: 'open-water',
    vertexShader:
      'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `void main() { gl_FragColor = vec4( 0.0, 0.0, 0.0, ${glsl(OPEN_WATER_ALPHA)} ); }`,
    side: DoubleSide,
    toneMapped: false,
  });
}

const COMPOSITE_VERTEX = [
  'uniform mat4 uInvViewProj;',
  'varying vec2 vUv;',
  'varying vec4 vFarPoint;',
  'void main() {',
  '  vUv = uv;',
  // Before its perspective divide, as the chart's backdrop passes it (water.ts).
  '  vFarPoint = uInvViewProj * vec4( position.xy, 1.0, 1.0 );',
  '  gl_Position = vec4( position.xy, 0.0, 1.0 );',
  '}',
].join('\n');

const vec3 = (values: readonly number[]): string =>
  `vec3( ${values.map((value) => glsl(value)).join(', ')} )`;

/**
 * Lines of the composite that differ while an own blast lights the frame (blastLight.ts), and
 * while a storm is awake in it (stormLight.ts), blast or none.
 */
interface EitherWay {
  plain?: string[];
  blasts?: string[];
  storms?: string[];
}
/** Which of the three a frame is composited by. */
type Composite = 'plain' | 'blasts' | 'storms';

/** Where the world stands behind a point of the frame. */
const WORLD_AT = [
  'vec3 echoesWorldAt( vec2 uv ) {',
  '  vec4 at = uInvViewProj * vec4( uv * 2.0 - 1.0, texture2D( tDepth, uv ).r * 2.0 - 1.0, 1.0 );',
  '  return at.xyz / at.w;',
  '}',
];
/** The way the surface a pixel reads faces, off the depth beside it, toward the eye. */
const FACE = [
  '  vec3 face = normalize( cross( echoesWorldAt( seen + vec2( uWorldTexel.x, 0.0 ) ) - ground, echoesWorldAt( seen + vec2( 0.0, uWorldTexel.y ) ) - ground ) );',
  '  face = dot( face, uEye - ground ) < 0.0 ? - face : face;',
];
const COMPOSITE_FRAGMENT: (string | EitherWay)[] = [
  'uniform sampler2D tWorld;',
  'uniform sampler2D tDepth;',
  'uniform sampler2D tScatter;',
  'uniform sampler2D tOcclusion;',
  'uniform sampler2D tBloom;',
  'uniform vec2 uOcclusionTexel;',
  'uniform mat4 uInvViewProj;',
  'uniform vec3 uEye;',
  'uniform float uFocusDepthM;',
  'uniform float uReachM;',
  'uniform float uBorderStrength;',
  { blasts: ['uniform vec2 uWorldTexel;'], storms: ['uniform vec2 uWorldTexel;'] },
  'varying vec2 vUv;',
  'varying vec4 vFarPoint;',
  EXTERIOR_FADE_GLSL,
  WATER_RAMP_GLSL,
  WATER_MEDIUM_GLSL,
  BLOOM_THRESHOLD_GLSL,
  {
    blasts: [BLAST_LIGHT_GLSL, ...WORLD_AT],
    storms: [BLAST_LIGHT_GLSL, ...WORLD_AT, STORM_LIGHT_GLSL],
  },
  // The frame's light at this pixel, scene-referred, before the bloom, in two
  // parts: what the world's surfaces send, returned, and `medium`, what the
  // water adds between them and the eye. The prefilter cuts their sum and
  // the composite grades it.
  'vec3 echoesHighLight( out float depth, out vec3 medium ) {',
  {
    plain: ['  vec4 world = texture2D( tWorld, vUv );', '  depth = texture2D( tDepth, vUv ).r;'],
    // A front and a gas body are lenses before the world, so it is read where
    // they bend this pixel's line to.
    blasts: [
      '  vec3 own = echoesWorldAt( vUv ) - uEye;',
      '  float ownM = length( own );',
      '  vec2 seen = echoesBlastBend( vUv, uEye, own / ownM, ownM );',
      '  vec4 world = texture2D( tWorld, seen );',
      '  depth = texture2D( tDepth, seen ).r;',
    ],
    // And a ring of sound pushes the floor it runs over.
    storms: [
      '  vec3 own = echoesWorldAt( vUv ) - uEye;',
      '  float ownM = length( own );',
      '  vec2 seen = echoesBlastBend( vUv, uEye, own / ownM, ownM );',
      '  if ( texture2D( tDepth, vUv ).r < 1.0 ) seen = clamp( seen + echoesStormBend( own + uEye ), vec2( 0.001 ), vec2( 0.999 ) );',
      '  vec4 world = texture2D( tWorld, seen );',
      '  depth = texture2D( tDepth, seen ).r;',
    ],
  },
  // The water a pixel looks into: where there is ground, the water the ground
  // stands in, and where there is none, the backdrop's reading of the ray
  // from the focus (water.ts `WaterBackdrop`). The wall under a map's edge is
  // none, whatever its depth (`openWaterSurface`).
  {
    plain: ['  vec4 at = uInvViewProj * vec4( vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );'],
    blasts: ['  vec4 at = uInvViewProj * vec4( seen * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );'],
    storms: ['  vec4 at = uInvViewProj * vec4( seen * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );'],
  },
  '  vec3 ground = at.xyz / at.w;',
  '  vec3 ray = normalize( vFarPoint.xyz / vFarPoint.w - uEye );',
  `  float openDepthM = uFocusDepthM - ray.y * ${glsl(BACKDROP_SPAN_M)};`,
  '  bool solid = depth < 1.0 && world.a >= 0.0;',
  '  float depthM = solid ? echoesWaterDepthM( ground.y ) : openDepthM;',
  // Ground past a placed mission's border lands on the water behind it and not
  // the water it stands in (litApron.ts, #2369): the ring round the mission
  // ends, and shallow ground out there ended as a pale box on the far water.
  // By the border's own curve, so nothing inside the mission moves.
  '  float gone = 0.0;',
  '  if ( solid && uBorderStrength > 0.0 ) {',
  '    gone = uBorderStrength * ( 1.0 - echoesExteriorFade( ground.xz ) );',
  '    depthM = mix( depthM, openDepthM, gone );',
  '  }',
  // Its hue over ground is the biome's under the water the light comes from,
  // which is the water along the ray: most of a reach in from where the ray
  // enters, or the ground itself where the ray ends sooner. Behind the ground
  // it is `echoesHueBehind`'s, and ground whose own light the swim has all but
  // taken eases to that, so the two meet in one hue (#2361). What the swim
  // took is read off the fog's own depth, one over `at.w`, and not off alpha,
  // which the column over a floor lowers too (water.ts `waterColumnDensity`).
  '  vec3 hue = vec3( 0.0 );',
  '  float behind = 1.0;',
  '  if ( solid ) {',
  '    float entry = uEye.y > 0.0 && ray.y < -1e-4 ? uEye.y / - ray.y : 0.0;',
  `    float along = min( entry + ${glsl(HIGH_GRAPHICS.WATER.HUE_REACH)} * uReachM, distance( ground, uEye ) );`,
  '    hue = echoesWaterHue( uEye.xz + ray.xz * along );',
  '    float swum = uReachM > 0.0 ? 1.0 / ( at.w * uReachM ) : 0.0;',
  `    behind = max( gone, smoothstep( ${glsl(HIGH_GRAPHICS.WATER.FAR_LOST)}, 1.0, 1.0 - exp( - swum * swum ) ) );`,
  '  }',
  '  if ( behind > 0.0 ) {',
  '    hue = mix( hue, echoesHueBehind( uEye.xz, echoesWaterDepthM( uEye.y ), ray, uReachM ), behind );',
  '  }',
  // The ramp's brightness in that hue, by what the pixel's own light lost to
  // the swim; then what the world's own sources scatter in it.
  '  vec3 water = hue * echoesWaterLight( depthM );',
  // The world's own light, less what the ground round it hides of the water
  // above: four reads of the half-size pass average its per-pixel turn.
  '  float open = 0.25 * (',
  '    texture2D( tOcclusion, vUv + uOcclusionTexel * vec2( 0.5, 0.5 ) ).r +',
  '    texture2D( tOcclusion, vUv + uOcclusionTexel * vec2( - 0.5, 0.5 ) ).r +',
  '    texture2D( tOcclusion, vUv + uOcclusionTexel * vec2( 0.5, - 0.5 ) ).r +',
  '    texture2D( tOcclusion, vUv + uOcclusionTexel * vec2( - 0.5, - 0.5 ) ).r );',
  '  medium = ( 1.0 - clamp( world.a, 0.0, 1.0 ) ) * water + texture2D( tScatter, vUv ).rgb;',
  {
    plain: [`  return world.rgb * mix( 1.0, open, ${glsl(HIGH_GRAPHICS.AO.STRENGTH)} );`],
    blasts: [
      `  vec3 lit = world.rgb * mix( 1.0, open, ${glsl(HIGH_GRAPHICS.AO.STRENGTH)} );`,
      ...FACE,
      '  medium += echoesBlastLight( lit, uEye, own / ownM, ground, face, solid, ownM );',
      // The depth handed on is the pixel's own: no mark drawn after this is bent.
      '  depth = texture2D( tDepth, vUv ).r;',
      '  return lit + echoesBlastOnWorld;',
    ],
    storms: [
      `  vec3 lit = world.rgb * mix( 1.0, open, ${glsl(HIGH_GRAPHICS.AO.STRENGTH)} );`,
      ...FACE,
      '  medium += echoesBlastLight( lit, uEye, own / ownM, ground, face, solid, ownM );',
      '  vec3 struck = solid ? echoesStormOnWorld( lit, clamp( world.a, 0.0, 1.0 ), ground, face ) : vec3( 0.0 );',
      // The bank stands before the world, and before most of the water's own light.
      '  vec4 bank = echoesStormSeen( vUv, ownM );',
      '  medium = medium * mix( 1.0, bank.a, 0.8 ) + bank.rgb;',
      '  depth = texture2D( tDepth, vUv ).r;',
      '  return ( lit + echoesBlastOnWorld + struck ) * bank.a;',
    ],
  },
  '}',
  'void main() {',
  '  float depth;',
  '  vec3 medium;',
  '  vec3 light = echoesHighLight( depth, medium );',
  '  #ifdef BLOOM_PREFILTER',
  '    gl_FragColor = vec4( echoesBloomCut( light + medium ), 1.0 );',
  '  #else',
  `    medium += texture2D( tBloom, vUv ).rgb * ${glsl(HIGH_GRAPHICS.BLOOM.INTENSITY)};`,
  '    light += medium;',
  // The grade, before the curve: slope, offset and power a channel, then
  // saturation about the luminance.
  `    light = pow( max( light * ${vec3(HIGH_GRAPHICS.GRADE.SLOPE)} + ${vec3(HIGH_GRAPHICS.GRADE.OFFSET)}, 0.0 ), ${vec3(HIGH_GRAPHICS.GRADE.POWER)} );`,
  `    light = mix( vec3( dot( light, vec3( 0.2126, 0.7152, 0.0722 ) ) ), light, ${glsl(HIGH_GRAPHICS.GRADE.SATURATION)} );`,
  '    light = max( light, 0.0 );',
  `    gl_FragColor = vec4( light * ${glsl(HIGH_GRAPHICS.EXPOSURE)}, 1.0 );`,
  '    #include <tonemapping_fragment>',
  '    #include <colorspace_fragment>',
  '    gl_FragDepth = depth;',
  '  #endif',
  '}',
];
/**
 * The composite's text, for each of the three. A plain frame's is what it was before
 * there was a blast or a storm.
 */
const compositeFragment = (which: Composite): string =>
  COMPOSITE_FRAGMENT.flatMap((part) =>
    typeof part === 'string' ? [part] : (part[which] ?? [])
  ).join('\n');

/** What the composite reads of the frame beside the world pass's target. */
export interface HighFrameView {
  /** The focus's depth in metres, as the chart's backdrop is anchored (water.ts). */
  focusDepthM: number;
  /** How far the water reaches this frame, world units; 0 where it hides nothing. */
  reachM: number;
  /**
   * The density of the water over a floor, per metre of its depth
   * (water.ts `waterColumnDensity`); 0 where the column takes nothing.
   */
  columnDensity: number;
  /** The dust of a landmark's fall (fallDust.ts): drawn while any is aloft. */
  dust?: FallDust | null;
  /** What the player's own blasts have stirred up (blastMatter.ts), as last updated. */
  blasts?: BlastMatter | null;
  /** The resonance storms (storms.ts), as last ticked: drawn while one is awake in the frame. */
  storms?: Storms | null;
}

/** One texel of one colour, for a sampler nothing has been handed for yet. */
function texel(r: number, g: number, b: number): DataTexture {
  const texture = new DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  texture.needsUpdate = true;
  return texture;
}

export class HighFrame {
  private drawing = false;
  private target: WebGLRenderTarget | null = null;
  /** No source, no scattered light; nothing hidden; and open water's hue
   * until a ground names its own. */
  private readonly dark = texel(0, 0, 0);
  private readonly open = texel(255, 255, 255);
  private readonly openWater = (() => {
    const token = WATER_HUE[Biome.OpenWater];
    return texel((token >> 16) & 0xff, (token >> 8) & 0xff, token & 0xff);
  })();
  private readonly uniforms = {
    tWorld: { value: null as WebGLRenderTarget['texture'] | null },
    tDepth: { value: null as DepthTexture | null },
    tScatter: { value: this.dark as Texture },
    tOcclusion: { value: this.open as Texture },
    tBloom: { value: this.dark as Texture },
    uOcclusionTexel: { value: new Vector2(1, 1) },
    tWaterHue: { value: this.openWater as Texture },
    uWaterMapM: { value: new Vector2(1, 1) },
    uBorderRect: { value: [0, 0, 1, 1] },
    uBorderStrength: { value: 0 },
    uInvViewProj: { value: new Matrix4() },
    uEye: { value: new Vector3() },
    uFocusDepthM: { value: 0 },
    uReachM: { value: 0 },
    uWorldTexel: { value: new Vector2(1, 1) },
  };
  /** The light the world's own sources scatter in the water (lightVolumes.ts). */
  private readonly volumes = new LightVolumes();
  /**
   * The cones the own hulls' searchlights scatter there too, over the
   * sources' (searchlightVolumes.ts). The beams are the view's to set, each
   * frame, before it draws (searchlights.ts `setSearchlights`).
   */
  private readonly beams = new SearchlightVolumes();
  private readonly material = this.composite('plain');
  /** The same sum, cut by the bloom's threshold and drawn into its first level. */
  private readonly prefilter = this.prefiltered('plain');
  /**
   * The two again with the player's own blasts in them (blastLight.ts), drawn
   * only while one lights the frame. Programs of their own, so that a frame
   * without one is drawn by the programs, and at the cost, it always was.
   */
  private readonly blastMaterial = this.composite('blasts');
  private readonly blastPrefilter = this.prefiltered('blasts');
  /** And with the storms in them (stormLight.ts), drawn only while one is awake in the frame. */
  private readonly stormMaterial = this.composite('storms');
  private readonly stormPrefilter = this.prefiltered('storms');
  /** Ambient occlusion and bloom (highChain.ts). */
  private readonly chain = new LightChain();
  private readonly quad = new Mesh(new PlaneGeometry(2, 2), this.material);
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly clear = new Color();
  private readonly fogColor = new Color();
  /** Called at each pass boundary, so the frame's GPU time splits by pass. */
  marker: ((pass: string) => void) | null = null;

  constructor() {
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  /** What each of the three reads beside the frame itself. */
  private uniformsOf(which: Composite): ShaderMaterial['uniforms'] {
    if (which === 'plain') return this.uniforms;
    const blasts = { ...this.uniforms, ...BLAST_UNIFORMS };
    return which === 'blasts' ? blasts : { ...blasts, ...STORM_UNIFORMS };
  }

  private composite(which: Composite): ShaderMaterial {
    return new ShaderMaterial({
      uniforms: this.uniformsOf(which),
      vertexShader: COMPOSITE_VERTEX,
      fragmentShader: compositeFragment(which),
      // Every pixel takes the world's depth, whatever the canvas held.
      depthTest: true,
      depthFunc: AlwaysDepth,
      depthWrite: true,
    });
  }

  private prefiltered(which: Composite): ShaderMaterial {
    return new ShaderMaterial({
      uniforms: this.uniformsOf(which),
      defines: { BLOOM_PREFILTER: '' },
      vertexShader: COMPOSITE_VERTEX,
      fragmentShader: compositeFragment(which),
      depthTest: false,
      depthWrite: false,
    });
  }

  /** Whether the frame is drawn by this path: a match's is, and the chart's is not. */
  get on(): boolean {
    return this.drawing;
  }

  /** Bytes the targets hold: the world's samples, resolve and depth, and each later pass's (gate 6). */
  get bytes(): number {
    if (this.target === null) return 0;
    const pixels = this.target.width * this.target.height;
    // Half-float RGBA and 24-bit depth, multisampled, and one resolve of each.
    return pixels * (8 + 4) * (HIGH_GRAPHICS.SAMPLES + 1) + this.volumes.bytes + this.chain.bytes;
  }

  /** Sources whose light the scatter pass draws. */
  get lights(): number {
    return this.volumes.count;
  }

  /**
   * The water this ground stands in: the plan texture of its hue
   * (waterMedium.ts `waterHueTexture`) and the map's size in metres. The
   * texture stays its maker's to dispose.
   */
  setWater(hue: Texture | null, widthM = 1, heightM = 1): void {
    this.uniforms.tWaterHue.value = hue ?? this.openWater;
    this.uniforms.uWaterMapM.value.set(widthM, heightM);
  }

  /**
   * A placed mission's rectangle (docs/world-map.md §7.4): past it the ground
   * gives way to the water behind it. A match drawn alone sets none, and has no
   * border.
   */
  setBorder({ x, y, widthM, heightM }: PlanRect): void {
    this.uniforms.uBorderRect.value = [x, y, widthM, heightM];
    this.uniforms.uBorderStrength.value = 1;
  }

  /** The world's own sources, as `volumeInstances` lays them out (worldLights.ts). */
  setLights(instances: Float32Array): void {
    this.volumes.setLights(instances);
  }

  /**
   * Turn the frame on for this renderer, and say whether it is: a display that
   * cannot draw it (`refusal`) leaves it off.
   */
  enable(renderer: WebGLRenderer): boolean {
    if (!this.drawing) this.drawing = this.refusal(renderer) === null;
    return this.drawing;
  }

  /** Off, for the chart or a lost context: the targets go. */
  disable(): void {
    this.target?.depthTexture?.dispose();
    this.target?.dispose();
    this.target = null;
    this.volumes.release();
    this.chain.release();
    this.uniforms.tWorld.value = null;
    this.uniforms.tDepth.value = null;
    this.uniforms.tScatter.value = this.dark;
    this.uniforms.tOcclusion.value = this.open;
    this.uniforms.tBloom.value = this.dark;
    this.drawing = false;
  }

  dispose(): void {
    this.disable();
    this.volumes.dispose();
    this.beams.dispose();
    this.chain.dispose();
    this.dark.dispose();
    this.open.dispose();
    this.openWater.dispose();
    this.material.dispose();
    this.prefilter.dispose();
    this.blastMaterial.dispose();
    this.blastPrefilter.dispose();
    this.stormMaterial.dispose();
    this.stormPrefilter.dispose();
    this.quad.geometry.dispose();
  }

  /**
   * Why this display cannot draw the frame, or null where it can. A view asks
   * before it mounts, and one that cannot is no view: the player is told so, as
   * on a display with no WebGL (gate 6).
   */
  refusal(renderer: WebGLRenderer): string | null {
    if (!renderer.extensions.has('EXT_color_buffer_float')) return 'no EXT_color_buffer_float';
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const samples = gl.getParameter(gl.MAX_SAMPLES) as number;
    return samples < HIGH_GRAPHICS.SAMPLES ? `fewer than ${HIGH_GRAPHICS.SAMPLES} samples` : null;
  }

  private sized(renderer: WebGLRenderer): WebGLRenderTarget {
    const gl = renderer.getContext();
    const width = gl.drawingBufferWidth || 1;
    const height = gl.drawingBufferHeight || 1;
    if (this.target !== null && this.target.width === width && this.target.height === height) {
      return this.target;
    }
    this.target?.depthTexture?.dispose();
    this.target?.dispose();
    const depth = new DepthTexture(width, height, UnsignedIntType);
    depth.minFilter = depth.magFilter = NearestFilter;
    const target = new WebGLRenderTarget(width, height, {
      type: HalfFloatType,
      format: RGBAFormat,
      samples: HIGH_GRAPHICS.SAMPLES,
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture: depth,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      generateMipmaps: false,
    });
    target.texture.name = 'high-world';
    this.target = target;
    this.uniforms.tWorld.value = target.texture;
    this.uniforms.tDepth.value = depth;
    return target;
  }

  /**
   * Compile the scene's programs as the world pass will draw them, into its
   * target, so the driver links them off the frame (PerspectiveView
   * `precompile`). three keys a program by the target it draws into: one
   * compiled for the canvas is tone-mapped and encoded, and is another
   * program.
   *
   * And by the lights the camera's layers see, so the ask is made on the
   * world pass's own layer, as `render` draws it. On the camera's default
   * layers it counted the canvas's work lights, which the world pass never
   * sees: every lit program asked for was one nothing drew, and the one
   * drawn linked in its first frame after all (#2259).
   */
  compile(renderer: WebGLRenderer, scene: Object3D, camera: PerspectiveCamera): Set<Material> {
    const target = this.sized(renderer);
    const mask = camera.layers.mask;
    camera.layers.set(WORLD_LAYER);
    renderer.setRenderTarget(target);
    try {
      return renderer.compile(scene, camera);
    } finally {
      renderer.setRenderTarget(null);
      camera.layers.mask = mask;
    }
  }

  /**
   * Ask the driver for the two programs an own blast is composited by, each for
   * the target it draws into, so that the first blast of a match links none in
   * its own frame: a lost hull's did, and held the picture for a second on the
   * named GPU (#2259). Nobody waits on them. No blast is seconds into a match,
   * and `blastsLinked` draws the frame without its light until both are there.
   */
  compileBlasts(renderer: WebGLRenderer): void {
    this.compileComposite(renderer, this.blastMaterial, this.blastPrefilter);
  }

  /**
   * The same for every program a storm is drawn by: the two of the composite, the bank's, and
   * its bolts' and its debris's as the world pass draws them. Asked for once a map is known to
   * have a storm, and a map that has none asks for none. A storm sleeps for the first seconds
   * of a match, and until all of them are there the frame is drawn without it (`stormsLinked`).
   */
  compileStorms(renderer: WebGLRenderer, storms: Storms, camera: PerspectiveCamera): void {
    this.compileComposite(renderer, this.stormMaterial, this.stormPrefilter);
    const { width, height } = this.sized(renderer);
    try {
      renderer.setRenderTarget(storms.bank.sized(width, height));
      renderer.compile(storms.bank.scene, storms.bank.camera);
    } finally {
      renderer.setRenderTarget(null);
    }
    this.compile(renderer, storms.bodies.group, camera);
  }

  /** Whether all of those have linked. One never asked for links as it draws, as any program does. */
  stormsLinked(renderer: WebGLRenderer, storms: Storms): boolean {
    const materials = [this.stormMaterial, this.stormPrefilter, storms.bank.material];
    return this.linked(renderer, [...materials, ...storms.bodies.materials]);
  }

  private compileComposite(
    renderer: WebGLRenderer,
    material: ShaderMaterial,
    prefilter: ShaderMaterial
  ): void {
    if (this.programs(renderer, [material, prefilter]).every((program) => program !== undefined)) {
      return;
    }
    const { width, height } = this.sized(renderer);
    const drawn = this.quad.material;
    try {
      this.quad.material = prefilter;
      renderer.setRenderTarget(this.chain.bloomSource(width, height));
      renderer.compile(this.scene, this.camera);
      this.quad.material = material;
      renderer.setRenderTarget(null);
      renderer.compile(this.scene, this.camera);
    } finally {
      this.quad.material = drawn;
      renderer.setRenderTarget(null);
    }
  }

  private programs(
    renderer: WebGLRenderer,
    materials: readonly Material[]
  ): ({ isReady(): boolean } | undefined)[] {
    return materials.map(
      (material) =>
        (renderer.properties.get(material) as { currentProgram?: { isReady(): boolean } })
          .currentProgram
    );
  }

  private linked(renderer: WebGLRenderer, materials: readonly Material[]): boolean {
    return this.programs(renderer, materials).every((program) => program?.isReady() ?? true);
  }

  /** Whether both have linked. One never asked for links as it draws, as any program does. */
  private blastsLinked(renderer: WebGLRenderer): boolean {
    return this.linked(renderer, [this.blastMaterial, this.blastPrefilter]);
  }

  /**
   * Draw the frame's passes and name them, in order. The scene, its camera
   * and its fog are handed back as they came.
   */
  render(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    view: HighFrameView
  ): string[] {
    const target = this.sized(renderer);
    const background = scene.background;
    const fog = scene.fog as FogExp2 | null;
    const autoClear = renderer.autoClear;
    const clearAlpha = renderer.getClearAlpha();
    renderer.getClearColor(this.clear);
    const mask = camera.layers.mask;
    if (fog !== null) this.fogColor.copy(fog.color);
    try {
      // 1. The world, scene-referred. Cleared to nothing kept: open water is
      // all in-scatter, which the composite adds.
      scene.background = null;
      if (fog !== null) fog.color.setRGB(HIGH_WORLD_FOG_SIGN, view.columnDensity, 0);
      camera.layers.set(WORLD_LAYER);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.autoClear = true;
      renderer.render(scene, camera);
      if (fog !== null) fog.color.copy(this.fogColor);

      // 2. What the world's own sources scatter in the water, against the
      // depth the world pass just resolved.
      const beams = this.beams.count > 0;
      const dust = (view.dust?.puffs ?? 0) > 0 ? view.dust! : null;
      const blasts = (view.blasts?.count ?? 0) > 0 ? view.blasts! : null;
      const scattered = this.volumes.count > 0 || beams || dust !== null || blasts !== null;
      if (scattered) {
        this.marker?.('high-scatter');
        this.uniforms.tScatter.value = this.volumes.render(
          renderer,
          camera,
          target.depthTexture!,
          target.width,
          target.height,
          view.reachM
        );
        if (beams) {
          this.beams.render(
            renderer,
            camera,
            target.depthTexture!,
            this.volumes.surface!,
            view.reachM
          );
          renderer.autoClear = true;
        }
        if (dust !== null) {
          dust.render(renderer, camera, target.depthTexture!, this.volumes.surface!, view.reachM);
          renderer.autoClear = true;
        }
        if (blasts !== null) {
          blasts.render(renderer, camera, target.depthTexture!, this.volumes.surface!);
          renderer.autoClear = true;
        }
      } else {
        this.uniforms.tScatter.value = this.dark;
      }

      this.uniforms.uInvViewProj.value
        .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .invert();
      this.uniforms.uEye.value.copy(camera.position);
      this.uniforms.uFocusDepthM.value = view.focusDepthM;
      this.uniforms.uReachM.value = view.reachM;
      this.uniforms.uWorldTexel.value.set(1 / target.width, 1 / target.height);
      const lit = BLAST_UNIFORMS.uBlastLit.value > 0 && this.blastsLinked(renderer);
      const storms = (view.storms?.count ?? 0) > 0 ? view.storms! : null;
      if (storms !== null) {
        this.marker?.('high-storm');
        const { depthTexture, width, height } = target;
        storms.bank.render(renderer, camera, depthTexture!, width, height, view.reachM);
        renderer.autoClear = true;
      }
      const which = storms !== null ? 'storms' : lit ? 'blasts' : 'plain';

      // 3. The chain: what the ground hides of the water above it, then the
      // frame's light over the bloom's threshold, spread.
      this.marker?.('high-occlusion');
      this.uniforms.tOcclusion.value = this.chain.occlude(
        renderer,
        camera,
        target.depthTexture!,
        target.width,
        target.height
      );
      this.uniforms.uOcclusionTexel.value.set(2 / target.width, 2 / target.height);
      this.marker?.('high-bloom');
      this.uniforms.tBloom.value = this.dark;
      this.quad.material = {
        plain: this.prefilter,
        blasts: this.blastPrefilter,
        storms: this.stormPrefilter,
      }[which];
      renderer.setRenderTarget(this.chain.bloomSource(target.width, target.height));
      renderer.autoClear = true;
      renderer.render(this.scene, this.camera);
      this.uniforms.tBloom.value = this.chain.bloom(renderer);
      this.quad.material = {
        plain: this.material,
        blasts: this.blastMaterial,
        storms: this.stormMaterial,
      }[which];

      // 4. The composite, to the canvas, writing the world's depth.
      this.marker?.('high-composite');
      renderer.setRenderTarget(null);
      renderer.setClearColor(this.clear, clearAlpha);
      renderer.clear(true, true, true);
      renderer.autoClear = false;
      renderer.render(this.scene, this.camera);

      // 5. The tactical layer, over it.
      this.marker?.('high-tactical');
      camera.layers.mask = mask;
      renderer.render(scene, camera);
      return [
        'high-world',
        ...(scattered ? ['high-scatter'] : []),
        ...(storms !== null ? ['high-storm'] : []),
        'high-occlusion',
        'high-bloom',
        'high-composite',
        'high-tactical',
      ];
    } finally {
      scene.background = background;
      if (fog !== null) fog.color.copy(this.fogColor);
      camera.layers.mask = mask;
      renderer.setRenderTarget(null);
      renderer.setClearColor(this.clear, clearAlpha);
      renderer.autoClear = autoClear;
    }
  }
}
