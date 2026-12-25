/**
 * The lamp halo's pass — docs/art-direction.md, "Lamp halo — SPEC"; gate 6's
 * allocation in docs/graphics-standards.md. Drawn after the canvas render,
 * inside the same GPU-timer bracket, with no composer, no OutputPass and no
 * second camera:
 *
 * 1. Depth copy: one blit of the canvas depth, the depth bit only, into a
 *    drawing-buffer-sized DEPTH24_STENCIL8 depth texture (the stencil bit as
 *    well cost 5–7 ms on the named GPU, #1001's readings).
 * 2. Source: one instanced draw of a splat per lamp site into a half-float
 *    target that shares that depth, tested less-or-equal and never written.
 * 3. Spread: a separable blur at each of 1/2, 1/4 and 1/8 of the drawing
 *    buffer, six draws, whose horizontal half reads the level above at this
 *    level's texel centres (a 2 × 2 block's mean along even counts), so the
 *    box downsample takes no draw of its own. A scale past seven taps' reach
 *    (a hull portrait's, lampHalo.ts `chainShift`) first downsamples further,
 *    a draw an octave, and starts the three levels below that; the game never does.
 * 4. Composite: one full-screen draw, screen-blended onto the canvas, skipping
 *    every sample an own lamp marked in the canvas stencil.
 *
 * The full-screen draws write clip-space positions themselves, so the conn
 * camera passed to render() is never used for them (gate 8 allows no second
 * camera). Every halo render runs with autoClear off and a clear alpha of 0,
 * restored afterwards: three clears any target on render() while autoClear is
 * on, and the canvas's alpha-1 clear would leak into the source.
 */
import {
  AddEquation,
  AlwaysStencilFunc,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DepthStencilFormat,
  DepthTexture,
  DynamicDrawUsage,
  HalfFloatType,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  KeepStencilOp,
  LessEqualDepth,
  LinearFilter,
  Mesh,
  NoBlending,
  NotEqualStencilFunc,
  EqualStencilFunc,
  OneFactor,
  OneMinusSrcColorFactor,
  ReplaceStencilOp,
  Scene,
  ShaderMaterial,
  UnsignedInt248Type,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Material,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { BLUR_TAPS_MAX, blurWeights, chainShift, LAMP_HALO } from './lampHalo.ts';

/** One lamp site as the source draws it, in world space. */
export interface HaloSplat {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The site box as a Gaussian's covariance, m²: xx, xy, xz, yy, yz, zz. */
  readonly cov: readonly [number, number, number, number, number, number];
  /** Its ink, brightest channel 1. */
  readonly ink: Color;
  /** Its share of its entity's energy, m² of lamp at full ink. */
  readonly energy: number;
  /** Half its box's diagonal, m: the sphere it is culled by. */
  readonly halfDiagonal: number;
  /**
   * How far in front of its centre its nearest point lies along the view ray,
   * m: the box's extent along that ray. The splat sits there, less the bias,
   * so terrain and hulls hide a halo where they hide its lamp.
   */
  readonly nearOffset: number;
}

/**
 * Where an opaque lamp's mesh stands in three's draw order (`renderOrder`):
 * after everything else opaque on the canvas, which stands at 0 or under.
 * Left to itself three draws opaque meshes a material at a time, so a lamp
 * could mark the samples that a plate, another hull or a rock then covered,
 * and the composite left a dark hole in the glow over it (#2321). Drawn last,
 * a hidden lamp fails the depth test and marks nothing.
 */
export const LAMP_ORDER = 1;

/**
 * Mark a lamp material's samples in the canvas stencil while it draws, or stop:
 * the composite skips every marked sample, so a lamp reads the same with the
 * halo on or off (SPEC, Composite). It costs no draw of its own. What draws an
 * opaque lamp draws it at `LAMP_ORDER`.
 */
export function markLamp(material: Material, mark: boolean): void {
  writeStencil(material, mark, 1);
}

/**
 * Have a material take back the marks it draws over, or stop: for what hides a
 * lamp and still draws after it, because it blends. Two things do: a closed
 * passage roof at Low, and the flat sprite an entity wears without its model
 * (PerspectiveView `openRoofs` and `syncEntity`).
 */
export function coverLamps(material: Material, cover: boolean): void {
  writeStencil(material, cover, 0);
}

/** Write `ref` on every sample a material passes the depth test at: 1 is a lamp's, 0 none's. */
function writeStencil(material: Material, on: boolean, ref: number): void {
  if (material.stencilWrite === on) return;
  material.stencilWrite = on;
  material.stencilRef = ref;
  material.stencilFunc = AlwaysStencilFunc;
  material.stencilZPass = ReplaceStencilOp;
}

/** Why the halo is or is not drawing; the probe reports it. */
export type LampHaloState = 'off' | 'idle' | 'drawn' | `unavailable: ${string}`;

/** Floats per splat: centre 3, covariance 6, ink 3, energy 1, near offset 1, pad 2. */
const STRIDE = 16;
/** The instance buffer the cap bounds: 1,024 × 16 floats, 64 KiB. */
export const INSTANCE_BYTES = LAMP_HALO.SITE_CAP * STRIDE * 4;
/** The blur's weights: the centre and BLUR_TAPS_MAX taps either side of it. */
const WEIGHTS = BLUR_TAPS_MAX + 1;

const SPLAT_VERTEX = /* glsl */ `
attribute vec3 iCenter;
attribute vec3 iCovA;
attribute vec3 iCovB;
attribute vec3 iInk;
attribute vec2 iEnergy;
uniform vec2 uViewport;
uniform float uFogDensity;
uniform float uBias;
uniform float uMinSigma;
varying vec3 vColor;
varying vec2 vOffset;
varying vec3 vConic;
void main() {
  vec4 view = viewMatrix * vec4(iCenter, 1.0);
  float d = -view.z;
  if (d <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  mat3 sw = mat3(iCovA.x, iCovA.y, iCovA.z, iCovA.y, iCovB.x, iCovB.y, iCovA.z, iCovB.y, iCovB.z);
  mat3 v = mat3(viewMatrix);
  mat3 sv = v * sw * transpose(v);
  float fx = projectionMatrix[0][0] * uViewport.x * 0.5;
  float fy = projectionMatrix[1][1] * uViewport.y * 0.5;
  // The projection's Jacobian at the centre, view space to drawing-buffer px.
  mat3 j = mat3(fx / d, 0.0, 0.0, 0.0, fy / d, 0.0, fx * view.x / (d * d), fy * view.y / (d * d), 0.0);
  mat3 ss = j * sv * transpose(j);
  float floor2 = uMinSigma * uMinSigma;
  float a = ss[0][0] + floor2;
  float b = ss[0][1];
  float c = ss[1][1] + floor2;
  float det = a * c - b * b;
  float mid = 0.5 * (a + c);
  float rad = sqrt(max(0.0, mid * mid - det));
  float l1 = mid + rad;
  float l2 = max(mid - rad, 1e-6);
  vec2 e1 = abs(b) > 1e-9 ? normalize(vec2(b, l1 - a)) : (a >= c ? vec2(1.0, 0.0) : vec2(0.0, 1.0));
  vec2 e2 = vec2(-e1.y, e1.x);
  vec2 offset = position.x * 3.0 * sqrt(l1) * e1 + position.y * 3.0 * sqrt(l2) * e2;
  // At the site's nearest point along the view ray, less the bias, so a lamp
  // never hides itself and a lamp behind a ridge stays hidden; never past the
  // near plane.
  float back = iEnergy.y + uBias;
  vec3 near = view.xyz * max(0.0, 1.0 - back / length(view.xyz));
  vec4 clipNear = projectionMatrix * vec4(near, 1.0);
  vec4 clipCentre = projectionMatrix * view;
  vec2 ndc = clipCentre.xy / clipCentre.w + offset * 2.0 / uViewport;
  gl_Position = vec4(ndc * clipNear.w, clamp(clipNear.z, -clipNear.w, clipNear.w), clipNear.w);
  // The lamp's own FOG_EXP2 transmittance, raised to 2.2: the lamp fades in
  // encoded space, after its sRGB encode, and this fades the halo by the same.
  float tau = exp(-pow(uFogDensity * d, 2.0));
  // Energy in px² of full ink, spread over a Gaussian cut at 3σ (0.98889).
  float amplitude = iEnergy.x * (fx * fy / (d * d)) * pow(tau, 2.2) / (6.2831853 * sqrt(det) * 0.98889);
  vColor = iInk * amplitude;
  vOffset = offset;
  vConic = vec3(c, -b, a) / det;
}
`;

const SPLAT_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying vec2 vOffset;
varying vec3 vConic;
void main() {
  float m = vOffset.x * (vConic.x * vOffset.x + vConic.y * vOffset.y)
    + vOffset.y * (vConic.y * vOffset.x + vConic.z * vOffset.y);
  if (m > 9.0) discard;
  gl_FragColor = vec4(vColor * exp(-0.5 * m), 1.0);
}
`;

const FULLSCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const BLUR_FRAGMENT = /* glsl */ `
uniform sampler2D uSource;
uniform vec2 uStep;
uniform float uWeights[${WEIGHTS}];
varying vec2 vUv;
// TAPS is a define, set when the scale changes, so the loop has a constant
// bound rather than a uniform one.
void main() {
  vec4 sum = texture2D(uSource, vUv) * uWeights[0];
  for (int i = 1; i <= TAPS; i++) {
    vec2 at = uStep * float(i);
    sum += (texture2D(uSource, vUv + at) + texture2D(uSource, vUv - at)) * uWeights[i];
  }
  gl_FragColor = sum;
}
`;

// Read at the smaller target's texel centres, linear filtering gives each
// 2 × 2 block's mean: the box the blur's horizontal half folds in, alone.
const DOWNSAMPLE_FRAGMENT = /* glsl */ `
uniform sampler2D uSource;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(uSource, vUv);
}
`;

const COMPOSITE_FRAGMENT = /* glsl */ `
uniform sampler2D uLevel1;
uniform sampler2D uLevel2;
uniform sampler2D uLevel3;
uniform vec3 uWeights;
uniform float uToe;
uniform float uCeiling;
varying vec2 vUv;
void main() {
  vec3 field = uWeights.x * texture2D(uLevel1, vUv).rgb
    + uWeights.y * texture2D(uLevel2, vUv).rgb
    + uWeights.z * texture2D(uLevel3, vUv).rgb;
  float m = max(field.r, max(field.g, field.b));
  float shown = m > uToe ? uCeiling * (1.0 - exp(-(m - uToe) / uCeiling)) : 0.0;
  gl_FragColor = vec4(m > 0.0 ? field * (shown / m) : vec3(0.0), 1.0);
  #include <colorspace_fragment>
}
`;

function fullscreenTriangle(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)
  );
  return geometry;
}

function colorTarget(width: number, height: number, options = {}): WebGLRenderTarget {
  return new WebGLRenderTarget(width, height, {
    type: HalfFloatType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: false,
    depthBuffer: false,
    stencilBuffer: false,
    ...options,
  });
}

export class LampHaloPass {
  state: LampHaloState = 'off';
  /** Bytes held by the live targets and the instance buffer, 0 when off. */
  bytes = 0;
  sites = 0;
  dropped = 0;
  /** Told each step's name as it starts: the GPU timer's split (gpuTimer.ts). */
  marker: ((pass: string) => void) | null = null;

  private source: WebGLRenderTarget | null = null;
  /** A shifted chain's own 2 × 2 downsamples (`chainShift`); none in the game. */
  private shift: WebGLRenderTarget[] = [];
  private levels: [WebGLRenderTarget, WebGLRenderTarget][] = [];
  private width = 0;
  private height = 0;
  private octaves = 0;
  private weightsScale = 0;
  private readonly savedClear = new Color();
  private maskMaterial: ShaderMaterial | null = null;

  private readonly instanceData = new Float32Array(LAMP_HALO.SITE_CAP * STRIDE);
  private readonly instances = new InstancedInterleavedBuffer(this.instanceData, STRIDE);
  private readonly splatGeometry = new InstancedBufferGeometry();
  private readonly splatMaterial = new ShaderMaterial({
    vertexShader: SPLAT_VERTEX,
    fragmentShader: SPLAT_FRAGMENT,
    uniforms: {
      uViewport: { value: new Vector2() },
      uFogDensity: { value: 0 },
      uBias: { value: 0 },
      uMinSigma: { value: LAMP_HALO.MIN_SIGMA_PX },
    },
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    depthTest: true,
    depthFunc: LessEqualDepth,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  private readonly splatScene = new Scene();

  private readonly fullscreen = new Mesh(fullscreenTriangle());
  private readonly fullscreenScene = new Scene();
  private readonly blurMaterial = new ShaderMaterial({
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: BLUR_FRAGMENT,
    uniforms: {
      uSource: { value: null },
      uStep: { value: new Vector2() },
      uWeights: { value: new Array<number>(WEIGHTS).fill(0) },
    },
    defines: { TAPS: 1 },
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  private readonly downsampleMaterial = new ShaderMaterial({
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: DOWNSAMPLE_FRAGMENT,
    uniforms: { uSource: { value: null } },
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  private readonly compositeMaterial = new ShaderMaterial({
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: COMPOSITE_FRAGMENT,
    uniforms: {
      uLevel1: { value: null },
      uLevel2: { value: null },
      uLevel3: { value: null },
      uWeights: { value: [...LAMP_HALO.LEVEL_WEIGHTS] },
      uToe: { value: LAMP_HALO.TOE },
      uCeiling: { value: LAMP_HALO.CEILING },
    },
    // Screen, in the encoded space every layer here blends in: the plating
    // stays visible under the halo and no channel passes white.
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcColorFactor,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    // Every sample an own lamp marked (stencil 1) is skipped, so a lamp reads
    // the same with the halo on or off; the composite writes no stencil.
    stencilWrite: true,
    stencilWriteMask: 0x00,
    stencilFunc: NotEqualStencilFunc,
    stencilRef: 1,
    stencilFuncMask: 0xff,
    stencilFail: KeepStencilOp,
    stencilZFail: KeepStencilOp,
    stencilZPass: KeepStencilOp,
  });

  constructor() {
    const quad = new BufferGeometry();
    quad.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)
    );
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    this.splatGeometry.index = quad.index;
    this.splatGeometry.setAttribute('position', quad.getAttribute('position'));
    this.instances.setUsage(DynamicDrawUsage);
    this.splatGeometry.setAttribute(
      'iCenter',
      new InterleavedBufferAttribute(this.instances, 3, 0)
    );
    this.splatGeometry.setAttribute('iCovA', new InterleavedBufferAttribute(this.instances, 3, 3));
    this.splatGeometry.setAttribute('iCovB', new InterleavedBufferAttribute(this.instances, 3, 6));
    this.splatGeometry.setAttribute('iInk', new InterleavedBufferAttribute(this.instances, 3, 9));
    this.splatGeometry.setAttribute(
      'iEnergy',
      new InterleavedBufferAttribute(this.instances, 2, 12)
    );
    this.splatGeometry.instanceCount = 0;
    const splats = new Mesh(this.splatGeometry, this.splatMaterial);
    splats.frustumCulled = false;
    this.splatScene.add(splats);
    this.splatScene.matrixWorldAutoUpdate = false;
    this.fullscreen.frustumCulled = false;
    this.fullscreenScene.add(this.fullscreen);
    this.fullscreenScene.matrixWorldAutoUpdate = false;
  }

  /**
   * Turn the halo on for this renderer, after its capability check: a
   * renderable half-float target complete with its depth texture, a canvas
   * stencil, a depth copy that blits without error, and a known clear read
   * back from the half-float target. On a failure the targets go and the
   * state says why; the frame is then drawn without the halo.
   */
  enable(renderer: WebGLRenderer): boolean {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    this.allocate(gl.drawingBufferWidth, gl.drawingBufferHeight);
    const reason = this.check(renderer, gl);
    if (reason !== null) {
      this.disable();
      this.state = `unavailable: ${reason}`;
      return false;
    }
    this.state = 'idle';
    return true;
  }

  disable(): void {
    this.source?.depthTexture?.dispose();
    this.source?.dispose();
    for (const [a, b] of this.levels) {
      a.dispose();
      b.dispose();
    }
    for (const target of this.shift) target.dispose();
    this.source = null;
    this.shift = [];
    this.levels = [];
    this.width = 0;
    this.height = 0;
    this.bytes = 0;
    this.sites = 0;
    this.dropped = 0;
    this.state = 'off';
  }

  get on(): boolean {
    return this.source !== null;
  }

  /**
   * Draw the halo for this frame's splats, after the canvas render. `scale` is
   * the pixel ratio, times a hull portrait's width multiplier where one draws
   * it. Returns the passes it ran; none when no site is drawn.
   */
  render(
    renderer: WebGLRenderer,
    camera: Camera,
    splats: readonly HaloSplat[],
    dropped: number,
    fogDensity: number,
    scale: number,
    biasM: number
  ): string[] {
    if (this.source === null) return [];
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const { octaves } = chainShift(scale);
    if (
      gl.drawingBufferWidth !== this.width ||
      gl.drawingBufferHeight !== this.height ||
      octaves !== this.octaves
    ) {
      this.allocate(gl.drawingBufferWidth, gl.drawingBufferHeight, octaves);
    }
    this.dropped = dropped;
    this.sites = splats.length;
    if (splats.length === 0) {
      this.state = 'idle';
      return [];
    }
    this.state = 'drawn';
    this.pack(splats);
    this.setBlur(scale);
    const source = this.source!;

    const autoClear = renderer.autoClear;
    const clearColor = renderer.getClearColor(this.savedClear);
    const clearAlpha = renderer.getClearAlpha();
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);
    try {
      renderer.setRenderTarget(source);
      this.marker?.('depth-copy');
      this.copyDepth(renderer, gl, source);
      this.marker?.('halo-source');
      renderer.clear(true, false, false);

      const splatUniforms = this.splatMaterial.uniforms;
      (splatUniforms.uViewport!.value as Vector2).set(this.width, this.height);
      splatUniforms.uFogDensity!.value = fogDensity;
      splatUniforms.uBias!.value = biasM;
      renderer.render(this.splatScene, camera);

      this.marker?.('halo-spread');
      let from: Texture = source.texture;
      for (const target of this.shift) {
        this.downsampleMaterial.uniforms.uSource!.value = from;
        this.drawFullscreen(renderer, camera, this.downsampleMaterial, target);
        from = target.texture;
      }
      for (const [a, b] of this.levels) {
        // The level above, read at this level's texel centres one texel
        // apart, which is where a separate downsample would have sampled it:
        // so this draw is the downsample and the horizontal blur at once
        // (SPEC, Spread). Where the level above has twice the texels, each tap
        // is a 2 × 2 block's mean; along an odd count it drifts up to a texel.
        // Its step is this level's texel, not the level above's.
        this.blur(renderer, camera, from, b, 1 / b.width, 0);
        this.blur(renderer, camera, b.texture, a, 0, 1 / a.height);
        from = a.texture;
      }
      this.marker?.('halo-composite');
      this.drawFullscreen(renderer, camera, this.compositeMaterial, null);
    } finally {
      renderer.setRenderTarget(null);
      renderer.autoClear = autoClear;
      renderer.setClearColor(clearColor, clearAlpha);
    }
    return ['depth-copy', 'halo-source', 'halo-spread', 'halo-composite'];
  }

  /**
   * Development only (#1001's frame reading, tools/render-stack/halo-frames.mjs):
   * the canvas cleared to black, then white on every sample an own lamp marked
   * in its stencil. It overwrites the frame it runs in, so only a capture
   * calls it, after reading that frame.
   */
  drawLampMask(renderer: WebGLRenderer, camera: Camera): void {
    this.maskMaterial ??= new ShaderMaterial({
      vertexShader: FULLSCREEN_VERTEX,
      fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      stencilWrite: true,
      stencilWriteMask: 0x00,
      stencilFunc: EqualStencilFunc,
      stencilRef: 1,
      stencilFuncMask: 0xff,
      stencilFail: KeepStencilOp,
      stencilZFail: KeepStencilOp,
      stencilZPass: KeepStencilOp,
    });
    const autoClear = renderer.autoClear;
    const clearColor = renderer.getClearColor(this.savedClear);
    const clearAlpha = renderer.getClearAlpha();
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 1);
    try {
      renderer.setRenderTarget(null);
      renderer.clear(true, false, false);
      this.drawFullscreen(renderer, camera, this.maskMaterial, null);
    } finally {
      renderer.autoClear = autoClear;
      renderer.setClearColor(clearColor, clearAlpha);
    }
  }

  dispose(): void {
    this.disable();
    this.maskMaterial?.dispose();
    this.splatGeometry.dispose();
    this.splatMaterial.dispose();
    this.fullscreen.geometry.dispose();
    this.blurMaterial.dispose();
    this.downsampleMaterial.dispose();
    this.compositeMaterial.dispose();
  }

  private allocate(width: number, height: number, octaves = this.octaves): void {
    this.source?.depthTexture?.dispose();
    this.source?.dispose();
    for (const target of this.shift) target.dispose();
    for (const [a, b] of this.levels) {
      a.dispose();
      b.dispose();
    }
    const depthTexture = new DepthTexture(width, height, UnsignedInt248Type);
    depthTexture.format = DepthStencilFormat;
    this.source = colorTarget(width, height, {
      depthBuffer: true,
      stencilBuffer: true,
      depthTexture,
    });
    this.shift = Array.from({ length: octaves }, (_, i) =>
      colorTarget(Math.ceil(width / 2 ** (i + 1)), Math.ceil(height / 2 ** (i + 1)))
    );
    const below = 2 ** octaves;
    this.levels = [2, 4, 8].map((d) => {
      const w = Math.ceil(width / (d * below));
      const h = Math.ceil(height / (d * below));
      return [colorTarget(w, h), colorTarget(w, h)] as [WebGLRenderTarget, WebGLRenderTarget];
    });
    // The composite reads the same three textures until the next allocation.
    const composite = this.compositeMaterial.uniforms;
    composite.uLevel1!.value = this.levels[0]![0].texture;
    composite.uLevel2!.value = this.levels[1]![0].texture;
    composite.uLevel3!.value = this.levels[2]![0].texture;
    this.width = width;
    this.height = height;
    this.octaves = octaves;
    this.bytes =
      width * height * 8 +
      width * height * 4 +
      this.shift.reduce((sum, t) => sum + t.width * t.height * 8, 0) +
      this.levels.reduce((sum, [a, b]) => sum + (a.width * a.height + b.width * b.height) * 8, 0) +
      INSTANCE_BYTES;
  }

  /** Raw GL around three's cache: a FRAMEBUFFER bind never updates its READ
   * entry, so READ is bound by hand and FRAMEBUFFER rebound after. */
  private copyDepth(
    renderer: WebGLRenderer,
    gl: WebGL2RenderingContext,
    source: WebGLRenderTarget
  ): void {
    const framebuffer = (
      renderer.properties.get(source) as { __webglFramebuffer: WebGLFramebuffer }
    ).__webglFramebuffer;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, framebuffer);
    gl.blitFramebuffer(
      0,
      0,
      this.width,
      this.height,
      0,
      0,
      this.width,
      this.height,
      gl.DEPTH_BUFFER_BIT,
      gl.NEAREST
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  }

  private check(renderer: WebGLRenderer, gl: WebGL2RenderingContext): string | null {
    if (!renderer.extensions.has('EXT_color_buffer_float')) return 'no EXT_color_buffer_float';
    renderer.setRenderTarget(null);
    if ((gl.getParameter(gl.STENCIL_BITS) as number) < 8) return 'no canvas stencil';
    const source = this.source!;
    renderer.initRenderTarget(source);
    renderer.setRenderTarget(source);
    try {
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        return 'the half-float target is incomplete';
      }
      gl.getError();
      this.copyDepth(renderer, gl, source);
      if (gl.getError() !== gl.NO_ERROR) return 'the depth copy failed';
      // Through three's own clear, so its cached clear state stays true.
      const clearColor = renderer.getClearColor(this.savedClear);
      const clearAlpha = renderer.getClearAlpha();
      renderer.setClearColor(new Color(2.5, 1.25, 0.1), 1);
      renderer.clear(true, false, false);
      const read = new Float32Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, read);
      renderer.setClearColor(clearColor, clearAlpha);
      const want = [2.5, 1.25, 0.1, 1];
      if (want.some((v, i) => Math.abs(read[i]! - v) > 0.01))
        return 'the half-float readback was wrong';
    } finally {
      renderer.setRenderTarget(null);
    }
    return null;
  }

  private pack(splats: readonly HaloSplat[]): void {
    const data = this.instanceData;
    splats.forEach((s, i) => {
      const o = i * STRIDE;
      data[o] = s.x;
      data[o + 1] = s.y;
      data[o + 2] = s.z;
      data.set(s.cov, o + 3);
      data[o + 9] = s.ink.r;
      data[o + 10] = s.ink.g;
      data[o + 11] = s.ink.b;
      data[o + 12] = s.energy;
      data[o + 13] = s.nearOffset;
    });
    this.instances.needsUpdate = true;
    this.instances.clearUpdateRanges();
    this.instances.addUpdateRange(0, splats.length * STRIDE);
    this.splatGeometry.instanceCount = splats.length;
  }

  private setBlur(scale: number): void {
    if (scale === this.weightsScale) return;
    const weights = blurWeights(scale);
    const uniform = this.blurMaterial.uniforms.uWeights!.value as number[];
    uniform.fill(0);
    weights.forEach((w, i) => (uniform[i] = w));
    this.blurMaterial.defines.TAPS = weights.length - 1;
    this.blurMaterial.needsUpdate = true;
    this.weightsScale = scale;
  }

  /** One blur draw: `source` read a step of (x, y) apart, into `target`. */
  private blur(
    renderer: WebGLRenderer,
    camera: Camera,
    source: Texture,
    target: WebGLRenderTarget,
    x: number,
    y: number
  ): void {
    const uniforms = this.blurMaterial.uniforms;
    uniforms.uSource!.value = source;
    (uniforms.uStep!.value as Vector2).set(x, y);
    this.drawFullscreen(renderer, camera, this.blurMaterial, target);
  }

  // Each draw's uniforms are set in place, never through a fresh object: this
  // runs seven times a frame, and its CPU side is gate 6's line (#1001).
  private drawFullscreen(
    renderer: WebGLRenderer,
    camera: Camera,
    material: ShaderMaterial,
    target: WebGLRenderTarget | null
  ): void {
    this.fullscreen.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.fullscreenScene, camera);
  }
}
