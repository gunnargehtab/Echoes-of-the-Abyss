/**
 * The ground shadow of an own hull or structure at the High graphics quality
 * (docs/art-direction.md, "A hull's shadow on the ground"; #2216).
 *
 * A hull's height over its own shadow is its depth, so the shadow stands
 * straight under it and never leans from a light. At Low, and for a contact
 * or a shot at both qualities, it is depthCues.ts's flat black disc. Over
 * High's lit water that disc painted grey across a vent's glow. This is the
 * same mark in the same place, on the canvas and over the lit world, but it
 * multiplies what is there, so a glow keeps its hue.
 *
 * It is not a shadow the world pass casts. That was built first and was faint
 * over a glow, which is in the water in front of the ground: with the ground
 * under a scout turned wholly black, its shadow took 1, 7 and 16 of 255 off
 * the frame's red, green and blue, and on the canvas it takes 33, 17 and 11.
 * A hull whose shadow is hard to find has a depth that is hard to read.
 *
 * - **Its shape is the model's own plan**, read once from the template's
 *   triangles as metres to the outline, so one field draws any softness.
 * - **It softens and fades with height**, never to nothing: the highest hull
 *   is the one whose depth most needs reading.
 * - **It lies on the drawn ground.** The ground is drawn as flat triangles
 *   and a smooth height is up to 10 m off them on Ventfront Divide drawn
 *   plain, and 43 on its worn cliffs, so a shadow is tiles of the ground's own quads, on the heights its mesh holds
 *   and split the way its mesh splits them (`HeightGrid.turned`, #2449).
 *
 * Only what the view says is own is laid here (limit 2): it walks its units
 * and its structures, and never a track.
 */
import {
  BufferAttribute,
  CustomBlending,
  DataArrayTexture,
  DataTexture,
  DataUtils,
  DynamicDrawUsage,
  FloatType,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NearestFilter,
  OneFactor,
  RedFormat,
  ShaderMaterial,
  SrcColorFactor,
  Vector2,
  ZeroFactor,
  type BufferGeometry,
  type Material,
  type Object3D,
  UniformsLib,
  UniformsUtils,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import type { HeightGrid } from './perspectiveTerrain.ts';

const SPEC = HIGH_GRAPHICS.HULL_SHADOW;
/** Ground quads a side of one tile, and the instances' floats. */
export const TILE_QUADS = 8;
const FIRST_TILES = 256;
/** A navy fields 28 models at most; the rest is slack. */
export const PLAN_LAYERS = 32;
/** Water round the plan its field holds: past it no shadow reaches. */
const PAD_M = SPEC.SOFT_M[1] + SPEC.GROW_M + 1;

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

export interface PlanField {
  /** Signed metres to the plan's outline, negative inside; row 0 is port (-Z). */
  field: Float32Array;
  /** Half the square the field covers, metres. */
  halfM: number;
  /** The deepest a point of the plan stands inside it, metres. */
  inradiusM: number;
}

/** Squared distance to the nearest `on` texel, Felzenszwalb and Huttenlocher's two passes. */
function distances(on: (i: number) => boolean, n: number): Float32Array {
  const far = 4 * n * n;
  const d = new Float32Array(n * n);
  for (let i = 0; i < d.length; i++) d[i] = on(i) ? 0 : far;
  const f = new Float32Array(n),
    v = new Int32Array(n),
    z = new Float32Array(n + 1);
  const line = (at: number, step: number): void => {
    for (let q = 0; q < n; q++) f[q] = d[at + q * step]!;
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = 0;
      for (;;) {
        const p = v[k]!;
        s = (f[q]! + q * q - f[p]! - p * p) / (2 * (q - p));
        if (s > z[k]!) break;
        k--;
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1]! < q) k++;
      const p = v[k]!;
      d[at + q * step] = (q - p) * (q - p) + f[p]!;
    }
  };
  for (let x = 0; x < n; x++) line(x, n);
  for (let y = 0; y < n; y++) line(y * n, 1);
  return d;
}

/** A template's plan, from straight above, in the metres its root draws at scale 1. */
export function planField(root: Object3D, lengthM: number, beamM: number): PlanField {
  const size = SPEC.PLAN_PX,
    n = size * 2;
  const halfM = Math.max(lengthM, beamM) / 2 + PAD_M;
  const px = (2 * halfM) / n;
  const covered = new Uint8Array(n * n);
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    const mesh = node as Mesh;
    if (mesh.isMesh !== true) return;
    const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (materials.some((m) => m.transparent)) return;
    const geometry = mesh.geometry as BufferGeometry;
    const p = geometry.getAttribute('position'),
      index = geometry.index;
    const e = mesh.matrixWorld.elements;
    const count = index === null ? p.count : index.count;
    const u = [0, 0, 0],
      w = [0, 0, 0];
    for (let i = 0; i + 2 < count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const j = index === null ? i + k : index.getX(i + k);
        const x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j);
        u[k] = (e[0]! * x + e[4]! * y + e[8]! * z + e[12]! + halfM) / px - 0.5;
        w[k] = (e[2]! * x + e[6]! * y + e[10]! * z + e[14]! + halfM) / px - 0.5;
      }
      const area = (u[1]! - u[0]!) * (w[2]! - w[0]!) - (w[1]! - w[0]!) * (u[2]! - u[0]!);
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(...u))),
        x1 = Math.min(n - 1, Math.floor(Math.max(...u)));
      const y0 = Math.max(0, Math.ceil(Math.min(...w))),
        y1 = Math.min(n - 1, Math.floor(Math.max(...w)));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const a = ((u[1]! - x) * (w[2]! - y) - (w[1]! - y) * (u[2]! - x)) / area;
          const b = ((u[2]! - x) * (w[0]! - y) - (w[2]! - y) * (u[0]! - x)) / area;
          if (a >= 0 && b >= 0 && a + b <= 1) covered[y * n + x] = 1;
        }
      }
    }
  });
  const out = distances((i) => covered[i] === 1, n);
  const inside = distances((i) => covered[i] === 0, n);
  const at = (i: number): number =>
    covered[i] === 1 ? (0.5 - Math.sqrt(inside[i]!)) * px : (Math.sqrt(out[i]!) - 0.5) * px;
  const field = new Float32Array(size * size);
  let inradiusM = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = 2 * y * n + 2 * x;
      const mean = (at(i) + at(i + 1) + at(i + n) + at(i + n + 1)) / 4;
      field[y * size + x] = mean;
      inradiusM = Math.max(inradiusM, -mean);
    }
  }
  return { field, halfM, inradiusM };
}

/** One own entity's shadow this frame. */
export interface GroundShadow {
  x: number;
  z: number;
  /** The entity's yaw, as `placeHandle` takes it. */
  yaw: number;
  /** The readability scale it is drawn at. */
  draw: number;
  /** World Y of its underside at true scale, and of its top as drawn. */
  footY: number;
  topY: number;
  /** The plan it casts, or a disc of this radius, true metres, with no model yet. */
  plan: { key: string; root: Object3D; lengthM: number; beamM: number } | { discM: number };
}

const VERTEX = [
  'uniform highp sampler2D tGroundY;',
  'uniform sampler2D tTurned;',
  'varying float vEyeM;',
  'uniform float uStepM;',
  'uniform vec2 uLast;',
  'attribute vec2 aTile;',
  'attribute vec4 aAt;',
  'attribute vec4 aPlan;',
  'attribute vec2 aSpan;',
  'varying vec2 vPlan;',
  'varying float vGroundY;',
  'flat varying vec3 vField;',
  'flat varying vec2 vSpan;',
  'void main() {',
  // `position.y` is which corner of its square a vertex is, 0 to 3 for a to d, and a
  // turned square's go a quarter turn on: its two triangles then meet along a to d,
  // as the ground's own do (perspectiveTerrain.ts `gridIndices`).
  '  vec2 square = min( aTile + position.xz, uLast );',
  '  vec2 corner = vec2( mod( position.y, 2.0 ), floor( position.y / 2.0 ) );',
  '  if ( texelFetch( tTurned, ivec2( square + 0.5 ), 0 ).r > 0.0 )',
  '    corner = vec2( corner.y, 1.0 - corner.x );',
  '  vec2 at = min( square + corner, uLast );',
  '  float y = texelFetch( tGroundY, ivec2( at + 0.5 ), 0 ).r;',
  '  vec3 world = vec3( at.x * uStepM, y, at.y * uStepM );',
  '  vec2 off = ( world.xz - aAt.xy ) / aPlan.w;',
  '  vPlan = vec2( aAt.z * off.x + aAt.w * off.y, aAt.z * off.y - aAt.w * off.x );',
  '  vGroundY = y;',
  '  vField = aPlan.xyz;',
  '  vSpan = aSpan;',
  '  vec4 eye = modelViewMatrix * vec4( world, 1.0 );',
  '  vEyeM = - eye.z;',
  '  gl_Position = projectionMatrix * eye;',
  '}',
].join('\n');

const FRAGMENT = [
  'uniform sampler2DArray tPlans;',
  'uniform float fogDensity;',
  'varying float vEyeM;',
  'varying vec2 vPlan;',
  'varying float vGroundY;',
  'flat varying vec3 vField;',
  'flat varying vec2 vSpan;',
  'void main() {',
  // Metres of plan a pixel spans: an edge is never drawn sharper than one.
  '  float pxM = 0.7071 * length( fwidth( vPlan ) );',
  '  float field = vField.x < 0.0',
  '    ? length( vPlan ) - vField.y',
  '    : textureLod( tPlans, vec3( vPlan / ( 2.0 * vField.y ) + 0.5, vField.x ), 0.0 ).r;',
  '  float over = max( 0.0, vSpan.x - vGroundY );',
  `  float t = over / ( over + ${glsl(SPEC.HALF_M)} );`,
  // A slim hull is held a few pixels wide, or the far dolly would lose it.
  `  float grow = clamp( ${glsl(SPEC.MIN_HALF_PX)} * pxM - vField.z, 0.0, ${glsl(SPEC.GROW_M)} );`,
  `  float soft = clamp( pxM, mix( ${glsl(SPEC.SOFT_M[0])}, ${glsl(SPEC.SOFT_M[1])}, t ), ${glsl(SPEC.SOFT_M[1])} );`,
  // The edge eats no further in than a share of the plan's own half-width, so
  // the middle of a thin hull stays whole however soft its edge.
  `  float core = min( soft, ${glsl(SPEC.CORE)} * ( vField.z + grow ) );`,
  '  float cover = 1.0 - smoothstep( - core, soft, field - grow );',
  // Ground over the hull's head, a mesa beside it, is not in its shade.
  `  cover *= 1.0 - smoothstep( vSpan.y, vSpan.y + ${glsl(SPEC.OVERHEAD_M)}, vGroundY );`,
  // And it goes with distance as the fog takes any mark (water.ts). The fog
  // chunk itself would tint the multiplier with the water's colour.
  '  cover *= exp( - fogDensity * fogDensity * vEyeM * vEyeM );',
  '  if ( cover <= 0.0 ) discard;',
  `  gl_FragColor = vec4( vec3( mix( 1.0, mix( ${glsl(SPEC.LEFT[0])}, ${glsl(SPEC.LEFT[1])}, t ), cover ) ), 1.0 );`,
  '}',
].join('\n');

const ATTRIBUTES = [
  ['aTile', 2],
  ['aAt', 4],
  ['aPlan', 4],
  ['aSpan', 2],
] as const;

/** Every own shadow of a view, one draw. */
export class GroundShadows {
  readonly mesh: Mesh;
  private readonly plans = new DataArrayTexture(
    new Uint16Array(SPEC.PLAN_PX * SPEC.PLAN_PX * PLAN_LAYERS),
    SPEC.PLAN_PX,
    SPEC.PLAN_PX,
    PLAN_LAYERS
  );
  private readonly layers = new Map<string, { layer: number; halfM: number; inradiusM: number }>();
  private readonly uniforms = {
    tGroundY: { value: null as DataTexture | null },
    tTurned: { value: null as DataTexture | null },
    uStepM: { value: 1 },
    uLast: { value: new Vector2() },
    tPlans: { value: this.plans },
    // three refreshes every one of a fogged material's, read here or not.
    ...UniformsUtils.clone(UniformsLib.fog),
  };
  private grid: HeightGrid | null = null;
  private capacity = FIRST_TILES;
  private count = 0;

  constructor() {
    this.plans.format = RedFormat;
    this.plans.type = HalfFloatType;
    this.plans.minFilter = this.plans.magFilter = LinearFilter;
    this.plans.needsUpdate = true;
    const material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      fog: true,
      toneMapped: false,
      // The canvas's colour times this one's, and its alpha untouched.
      blending: CustomBlending,
      blendSrc: ZeroFactor,
      blendDst: SrcColorFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
      // On the ground's own triangles, against the depth the composite lays,
      // so nothing but this settles which is in front.
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.mesh = new Mesh(this.geometry(), material);
    this.mesh.name = 'own_ground_shadows';
    this.mesh.frustumCulled = false;
    // Under every blended mark the tactical pass draws.
    this.mesh.renderOrder = -1;
    this.mesh.visible = false;
  }

  /** The drawn ground's own vertex heights and splits, shared with its grid, so a patch is `patched()`. */
  setGround(grid: HeightGrid | null): void {
    for (const uniform of [this.uniforms.tGroundY, this.uniforms.tTurned]) {
      uniform.value?.dispose();
      uniform.value = null;
    }
    this.grid = grid;
    this.mesh.visible = false;
    if (grid === null) return;
    const y = new DataTexture(grid.y, grid.vertsX, grid.vertsZ, RedFormat, FloatType);
    y.minFilter = y.magFilter = NearestFilter;
    y.needsUpdate = true;
    this.uniforms.tGroundY.value = y;
    const turned = grid.turned ?? new Uint8Array(grid.vertsX * grid.vertsZ);
    this.uniforms.tTurned.value = new DataTexture(turned, grid.vertsX, grid.vertsZ, RedFormat);
    this.uniforms.tTurned.value.needsUpdate = true;
    this.uniforms.uStepM.value = grid.stepM;
    this.uniforms.uLast.value.set(grid.vertsX - 1, grid.vertsZ - 1);
  }

  patched(): void {
    for (const { value } of [this.uniforms.tGroundY, this.uniforms.tTurned]) {
      if (value !== null) value.needsUpdate = true;
    }
  }

  /** Lay this frame's shadows: only the ground tiles each one's box touches. */
  lay(shadows: readonly GroundShadow[]): void {
    this.count = 0;
    const grid = this.grid;
    if (grid !== null) for (const shadow of shadows) this.tiles(grid, shadow);
    const geometry = this.mesh.geometry as InstancedBufferGeometry;
    geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    for (const [name, width] of ATTRIBUTES) {
      const attribute = geometry.getAttribute(name) as InstancedBufferAttribute;
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * width);
      attribute.needsUpdate = true;
    }
  }

  private tiles(grid: HeightGrid, s: GroundShadow): void {
    let layer = -1,
      halfM: number,
      inradiusM: number,
      reachX: number,
      reachZ: number;
    const spread = SPEC.SOFT_M[1] + SPEC.GROW_M;
    if ('discM' in s.plan) {
      halfM = inradiusM = s.plan.discM;
      reachX = reachZ = halfM + spread;
    } else {
      ({ layer, halfM, inradiusM } = this.planOf(s.plan));
      reachX = s.plan.lengthM / 2 + spread;
      reachZ = s.plan.beamM / 2 + spread;
    }
    if (!(halfM > 0)) return;
    const cos = Math.cos(s.yaw),
      sin = Math.sin(s.yaw);
    const rx = reachX * s.draw,
      rz = reachZ * s.draw;
    const wide = Math.abs(cos) * rx + Math.abs(sin) * rz;
    const tall = Math.abs(sin) * rx + Math.abs(cos) * rz;
    const tileM = TILE_QUADS * grid.stepM;
    const last = (verts: number) => Math.ceil((verts - 1) / TILE_QUADS) - 1;
    const c0 = Math.max(0, Math.floor((s.x - wide) / tileM));
    const c1 = Math.min(last(grid.vertsX), Math.floor((s.x + wide) / tileM));
    const r0 = Math.max(0, Math.floor((s.z - tall) / tileM));
    const r1 = Math.min(last(grid.vertsZ), Math.floor((s.z + tall) / tileM));
    // A tile whose square the turned box misses is left out.
    const slack = ((Math.abs(cos) + Math.abs(sin)) * tileM) / 2;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const dx = (c + 0.5) * tileM - s.x,
          dz = (r + 0.5) * tileM - s.z;
        if (Math.abs(cos * dx + sin * dz) > rx + slack) continue;
        if (Math.abs(cos * dz - sin * dx) > rz + slack) continue;
        if (this.count === this.capacity) this.grow();
        const g = this.mesh.geometry,
          i = this.count++;
        (g.getAttribute('aTile') as InstancedBufferAttribute).setXY(
          i,
          c * TILE_QUADS,
          r * TILE_QUADS
        );
        (g.getAttribute('aAt') as InstancedBufferAttribute).setXYZW(i, s.x, s.z, cos, sin);
        (g.getAttribute('aPlan') as InstancedBufferAttribute).setXYZW(
          i,
          layer,
          halfM,
          inradiusM,
          s.draw
        );
        (g.getAttribute('aSpan') as InstancedBufferAttribute).setXY(i, s.footY, s.topY);
      }
    }
  }

  private planOf(plan: { key: string; root: Object3D; lengthM: number; beamM: number }) {
    let held = this.layers.get(plan.key);
    if (held !== undefined) return held;
    // Full only after another navy's session on a view that persists: start again.
    if (this.layers.size === PLAN_LAYERS) this.layers.clear();
    const { field, halfM, inradiusM } = planField(plan.root, plan.lengthM, plan.beamM);
    const layer = this.layers.size;
    const data = this.plans.image.data as Uint16Array;
    for (let i = 0; i < field.length; i++)
      data[layer * field.length + i] = DataUtils.toHalfFloat(field[i]!);
    this.plans.addLayerUpdate(layer);
    this.plans.needsUpdate = true;
    held = { layer, halfM, inradiusM };
    this.layers.set(plan.key, held);
    return held;
  }

  private geometry(): InstancedBufferGeometry {
    const geometry = new InstancedBufferGeometry();
    // Four corners a square and none shared, since each square may be split its own way.
    const at = new Float32Array(TILE_QUADS * TILE_QUADS * 4 * 3);
    const index: number[] = [];
    for (let z = 0; z < TILE_QUADS; z++) {
      for (let x = 0; x < TILE_QUADS; x++) {
        const a = (z * TILE_QUADS + x) * 4;
        for (let corner = 0; corner < 4; corner++) at.set([x, corner, z], (a + corner) * 3);
        index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    geometry.setAttribute('position', new BufferAttribute(at, 3));
    geometry.setIndex(index);
    for (const [name, width] of ATTRIBUTES) {
      const attribute = new InstancedBufferAttribute(
        new Float32Array(this.capacity * width),
        width
      );
      attribute.setUsage(DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
    }
    geometry.instanceCount = 0;
    return geometry;
  }

  /** A new geometry, not longer arrays: three keeps the first instance count a geometry draws. */
  private grow(): void {
    const old = this.mesh.geometry;
    this.capacity *= 2;
    const next = this.geometry();
    for (const [name] of ATTRIBUTES) {
      ((next.getAttribute(name) as InstancedBufferAttribute).array as Float32Array).set(
        (old.getAttribute(name) as InstancedBufferAttribute).array as Float32Array
      );
    }
    this.mesh.geometry = next;
    old.dispose();
  }

  /** Ground tiles laid this frame, and the bytes the plans and heights hold (the probe). */
  get tiled(): number {
    return this.count;
  }

  get bytes(): number {
    const plans = SPEC.PLAN_PX * SPEC.PLAN_PX * PLAN_LAYERS * 2;
    const ground = this.grid === null ? 0 : this.grid.y.byteLength + this.grid.y.length;
    return plans + ground;
  }

  dispose(): void {
    this.setGround(null);
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
    this.plans.dispose();
  }
}
