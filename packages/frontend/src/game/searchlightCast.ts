/**
 * Shadows of the player's own models and public stands in the searchlights
 * (docs/art-direction.md, "A hull's shadow on a hull"; #1928, #1927).
 *
 * The ground's shadow is read from its heights (searchlights.ts). A hull is
 * no height field, and as accepted it was read as a capsule about its keel
 * line, which shadows water a finned hull does not fill. So a hull's and a
 * structure's shadow is drawn: before the world pass, each beam's lamp looks
 * down its own cone at the player's cladding and solid standing props. Its
 * tile holds the nearest surface's distance and id. Every reader of a beam
 * then asks its tile (`SEARCHLIGHT_GLSL`).
 *
 * This is the one camera gate 8 licenses a light (docs/graphics-standards.md,
 * gate 8; the owner's call of 29 November 2026). It carries nothing a player
 * reads: no mark is projected through it, and only the world pass's light
 * asks what it drew.
 *
 * - **Limit 2.** What it draws is `CAST_LAYER`, which the batches of the
 *   player's own models put their cladding on (rosterBatches.ts) and the
 *   opaque standing props join (#1927). A contact's model is whole on the
 *   canvas, and is in no map.
 * - **A model knows itself.** The map holds the nearest caster's id beside
 *   its distance, and each instance's cladding carries its own
 *   (`CASTER_ATTRIBUTE`), so a point whose own model is the nearest is lit
 *   and no face needs a bias against its own skin.
 * - **A hull shadows its own beams.** A beam starts at a lamp its hull's
 *   model draws (#2177; hullLampSeats.ts), so plate of that hull stands in
 *   its cone, and casts as any other (docs/art-direction.md, "A hull stands
 *   in its own beam"; #2185). The pass is told the thrower's id and how near
 *   the lamp its plate is the lamp's own housing (`CAST_THROWER`,
 *   `CAST_FITTING`), and drops that plate alone, which would shut the cone.
 *   Its cladding reads its own beam's tile by distance (hullLight.ts).
 * - **A lamp draws what stands in its cone.** Before each pass the view
 *   keeps the own model kinds in the cone (`RosterBatches.casting`),
 *   and only the individual props in reach (`StandCasters.aim`, `castSees`).
 *   A yard's own machinery can stand in its work light, so it casts too. A
 *   pass costs the triangles of what can shadow something, and the study's
 *   frame has a cap on those (docs/free-water-slice.md §7).
 *
 * Every number is SPEC (`HIGH_GRAPHICS.CAST`), accepted on 13 December 2026.
 */

import {
  Color,
  DoubleSide,
  Group,
  HalfFloatType,
  Mesh,
  NearestFilter,
  PerspectiveCamera,
  RGFormat,
  ShaderMaterial,
  WebGLRenderTarget,
  type Material,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import {
  CAST_COLS,
  CAST_ROWS,
  NO_CAST,
  NO_CASTER,
  SEARCHLIGHT_UNIFORMS,
  type Searchlight,
} from './searchlights.ts';

const SPEC = HIGH_GRAPHICS.SEARCHLIGHT;
const CAST = HIGH_GRAPHICS.CAST;

/** The layer a lamp draws: own cladding and solid standing props. */
export const CAST_LAYER = 2;

/**
 * The id a surface knows itself by: positive for own models (rosterBatches.ts),
 * negative for individual stands (standCast.ts), or `NO_CASTER`.
 */
export const CASTER_ATTRIBUTE = 'instanceCaster';

/** A lamp's view across its cone, edge to edge, and the margin past it. */
export const CAST_FOV_DEG = 2 * (SPEC.OUTER_DEG + CAST.MARGIN_DEG);

const VIEW = ((SPEC.OUTER_DEG + CAST.MARGIN_DEG) * Math.PI) / 180;
const COS_VIEW = Math.cos(VIEW);
const SIN_VIEW = Math.sin(VIEW);

/** The pixel a beam's tile starts at in the target, from its lower left. */
export function castTile(beam: number): { x: number; y: number } {
  return { x: (beam % CAST_COLS) * CAST.SIZE, y: Math.floor(beam / CAST_COLS) * CAST.SIZE };
}

/** A camera for a lamp to look through: square, the cone's width, out to the reach. */
export function castCamera(): PerspectiveCamera {
  const camera = new PerspectiveCamera(CAST_FOV_DEG, 1, CAST.NEAR_M, SPEC.REACH_M);
  camera.layers.set(CAST_LAYER);
  return camera;
}

/**
 * Whether anything inside a sphere can stand in a beam's light: the sphere
 * about `at`, `radiusM` wide, against the cone the map's view covers, out to
 * the reach. Loose by design, since a model left out casts no shadow at all.
 */
export function castSees(
  light: Searchlight,
  at: { x: number; y: number; z: number },
  radiusM: number
): boolean {
  const vx = at.x - light.x;
  const vy = at.y - light.y;
  const vz = at.z - light.z;
  const along = vx * light.dx + vy * light.dy + vz * light.dz;
  if (along < -radiusM || along > SPEC.REACH_M + radiusM) return false;
  const across = Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - along * along));
  // How far the centre stands outside the cone's surface, less the radius.
  return across * COS_VIEW - along * SIN_VIEW <= radiusM;
}

/** Stand `camera` at a beam's lamp, looking down its cone. */
export function aimCast(camera: PerspectiveCamera, light: Searchlight): void {
  camera.position.set(light.x, light.y, light.z);
  // A lamp that looks straight up or down has no up of the world's to keep.
  if (Math.abs(light.dy) > 0.99) camera.up.set(1, 0, 0);
  else camera.up.set(0, 1, 0);
  camera.lookAt(light.x + light.dx, light.y + light.dy, light.z + light.dz);
  camera.updateMatrixWorld(true);
}

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/** A caster's place in the world and its id, for the fragment to write. */
export const CASTER_VERTEX = `
#include <common>
#ifdef USE_INSTANCING
attribute float ${CASTER_ATTRIBUTE};
#endif
varying vec3 vCastAt;
varying float vCastId;
void main() {
  #include <begin_vertex>
  vec4 at = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    at = instanceMatrix * at;
  #endif
  at = modelMatrix * at;
  vCastAt = at.xyz;
  vCastId = ${glsl(NO_CASTER)};
  #ifdef USE_INSTANCING
    #ifdef STAND_CAST
      vCastId = instanceColor.r;
    #else
      vCastId = ${CASTER_ATTRIBUTE};
    #endif
  #endif
  gl_Position = projectionMatrix * viewMatrix * at;
}`;

/**
 * The caster id of the hull whose beam the pass is drawing, or `NO_CASTER`
 * for a yard's. One uniform for every caster's program.
 */
export const CAST_THROWER = { value: NO_CASTER };

/**
 * How near the lamp the thrower's plate is the lamp's housing, in the scene's
 * drawn metres: `LAMPS.FITTING_M` at the scale the hull is drawn.
 */
export const CAST_FITTING = { value: 0 };

/**
 * r: how far from the lamp, which is the camera, of the beam's reach. g: whose
 * it is. The thrower's own housing round the lamp is dropped. A stand's id is
 * negative and a yard throws as no caster, so neither is ever dropped.
 */
export const CASTER_FRAGMENT = `
uniform float uCastThrower;
uniform float uCastFitting;
varying vec3 vCastAt;
varying float vCastId;
void main() {
  float id = floor( vCastId + 0.5 );
  float off = distance( vCastAt, cameraPosition );
  if ( uCastThrower > 0.5 && abs( id - uCastThrower ) < 0.5 && off < uCastFitting ) discard;
  gl_FragColor = vec4( off / ${glsl(SPEC.REACH_M)}, id, 0.0, 1.0 );
}`;

/**
 * The pass and its target. One for a view: `render` draws this frame's tiles
 * and hands the readers their texture and each beam's view of the world.
 */
export class SearchlightCast {
  private target: WebGLRenderTarget | null = null;
  private readonly camera = castCamera();
  private readonly material = new ShaderMaterial({
    name: 'searchlight-cast',
    uniforms: { uCastThrower: CAST_THROWER, uCastFitting: CAST_FITTING },
    vertexShader: CASTER_VERTEX,
    fragmentShader: CASTER_FRAGMENT,
    // The nearest face, whichever way it looks: an id tells a model's own.
    side: DoubleSide,
    fog: false,
    toneMapped: false,
  });
  private readonly kept = new Color();

  /** Bytes the target holds, colour and depth, or 0 before a beam or an ask (`compile`). */
  get bytes(): number {
    return this.target === null ? 0 : this.target.width * this.target.height * 8;
  }

  /**
   * Ask for the programs `render` draws the scene's casters with, so the driver
   * links them off the frame (PerspectiveView `precompile`): else a match's
   * first beam linked its own in the draw, and so did the first to lie on a prop
   * (#2456). Into this pass's own target, through a lamp's own layers and for
   * the scene drawn, since three keys a program by all three (highFrame.ts
   * `compile`). three asks for the material a mesh wears and does not read a
   * scene's override, so a model wears the pass's own for the ask.
   */
  compile(renderer: WebGLRenderer, scene: Scene): Set<Material> {
    const worn = new Map<Mesh, Material | Material[]>();
    scene.traverse((object) => {
      if (object instanceof Mesh && object.layers.test(this.camera.layers)) {
        worn.set(object, object.material as Material | Material[]);
      }
    });
    if (worn.size === 0) return new Set();
    // The casters alone: the scene's other materials are no lamp's to draw. They
    // are listed under a root of the ask's own and keep their parents.
    const casters = new Group();
    casters.children = [...worn.keys()];
    const drawn = (own: Material) => (own.allowOverride ? this.material : own);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget((this.target ??= castTarget()));
    try {
      for (const [mesh, own] of worn)
        mesh.material = Array.isArray(own) ? own.map(drawn) : drawn(own);
      return renderer.compile(casters, this.camera, scene);
    } finally {
      for (const [mesh, own] of worn) mesh.material = own;
      renderer.setRenderTarget(before);
    }
  }

  /**
   * Draw what stands in each of `lights`' cones, a tile a beam, and hand the
   * beams' readers the tiles. Call after `setSearchlights`, which says how
   * many of them the frame draws. `each` is called before a beam's pass, for
   * the view to leave on the casters' layer what that lamp can see. Returns
   * the passes drawn: none without a beam, and the readers are then handed
   * no shadow at all.
   */
  render(
    renderer: WebGLRenderer,
    scene: Scene,
    lights: readonly Searchlight[],
    each?: (light: Searchlight) => void
  ): number {
    const u = SEARCHLIGHT_UNIFORMS;
    const count = Math.min(lights.length, u.uSearchCount.value);
    if (count === 0) {
      u.tSearchCast.value = NO_CAST;
      return 0;
    }
    const target = (this.target ??= castTarget());
    const before = {
      target: renderer.getRenderTarget(),
      autoClear: renderer.autoClear,
      alpha: renderer.getClearAlpha(),
      override: scene.overrideMaterial,
      background: scene.background,
    };
    renderer.getClearColor(this.kept);
    // The readers must not sample the target while it is drawn into.
    u.tSearchCast.value = NO_CAST;
    try {
      scene.overrideMaterial = this.material;
      scene.background = null;
      // Nothing nearer than the reach, and no id, wherever no caster draws.
      target.scissorTest = false;
      target.viewport.set(0, 0, target.width, target.height);
      renderer.setRenderTarget(target);
      renderer.setClearColor(CLEAR, 1);
      renderer.clear(true, true, false);
      renderer.autoClear = false;
      target.scissorTest = true;
      for (let i = 0; i < count; i++) {
        aimCast(this.camera, lights[i]!);
        CAST_THROWER.value = lights[i]!.caster;
        CAST_FITTING.value = lights[i]!.fittingM;
        each?.(lights[i]!);
        const { x, y } = castTile(i);
        target.viewport.set(x, y, CAST.SIZE, CAST.SIZE);
        target.scissor.set(x, y, CAST.SIZE, CAST.SIZE);
        // three takes a target's viewport when the target is bound.
        renderer.setRenderTarget(target);
        renderer.render(scene, this.camera);
        u.uSearchCast.value[i]!.multiplyMatrices(
          this.camera.projectionMatrix,
          this.camera.matrixWorldInverse
        );
      }
    } finally {
      CAST_THROWER.value = NO_CASTER;
      CAST_FITTING.value = 0;
      scene.overrideMaterial = before.override;
      scene.background = before.background;
      renderer.setRenderTarget(before.target);
      renderer.setClearColor(this.kept, before.alpha);
      renderer.autoClear = before.autoClear;
    }
    u.tSearchCast.value = target.texture;
    return count;
  }

  /** Hand the readers no shadow: a frame with no beam, or a capture's control. */
  release(): void {
    SEARCHLIGHT_UNIFORMS.tSearchCast.value = NO_CAST;
  }

  /**
   * Hand the readers no shadow and let the target go: the campaign board's
   * chart holds nothing of it, and the next match's ask or first beam builds it again.
   */
  free(): void {
    this.release();
    this.target?.dispose();
    this.target = null;
  }

  dispose(): void {
    this.free();
    this.material.dispose();
  }
}

/** r 1, the reach, and g `NO_CASTER`. */
const CLEAR = new Color().setRGB(1, NO_CASTER, 0);

function castTarget(): WebGLRenderTarget {
  const target = new WebGLRenderTarget(CAST.SIZE * CAST_COLS, CAST.SIZE * CAST_ROWS, {
    type: HalfFloatType,
    format: RGFormat,
    // An id is no quantity to blend: the readers take their own mean of taps.
    magFilter: NearestFilter,
    minFilter: NearestFilter,
    generateMipmaps: false,
    depthBuffer: true,
  });
  target.texture.name = 'searchlight-cast';
  return target;
}
