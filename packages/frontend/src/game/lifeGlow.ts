/**
 * The light a decorative body carries of its own, at the High graphics
 * quality (docs/art-direction.md, "Life in the world's light"; #1837).
 *
 * The law gives the world layer "the modelled bodies of public life with
 * their light", each source "in its own token" (limits 3 and 4). A fry of the
 * crater's schools carries one point of it on its flank, in `life-glint`
 * (docs/style-neon-noir.md "World light"), so a school in unlit water reads as
 * a drift of faint lights and not as holes in it. A deep fish carries six in
 * the same cloud, one on each photophore seat its file marks (#1857): at Low
 * those seats are the stipple channel's dots, and at High no dot is drawn for
 * one. A drifting jelly's seats and the beads of its strands are points of
 * the same kind in a cloud of their own, in the jelly's token (jellyLight.ts).
 *
 * It is world light, not a mark, and it is drawn where world light is: one
 * `Points` in the world pass (highFrame.ts), scene-referred, so the water
 * takes it with distance, the bloom spreads it and the grade and the curve
 * reach it. Nothing draws it at Low, and nothing of it is on the canvas at
 * either quality: rung 5's stipple is another thing, in another colour, and
 * is still the tactical layer's (faunaStipple.ts), where Low keeps the deep
 * fish's seats.
 *
 * World-owned, so it tells nothing (limit 4): a light stands where its body
 * swims, on the fixture's authored loop and the shared match time
 * (freeWaterDecoration.ts), at one level for every body and every client. It
 * never brightens, scatters or gathers for a hull, a shot or the camera.
 *
 * A point is a soft disc of its own width in metres and its own level, and
 * never narrower than `MIN_PX` on the screen: a far light that would draw
 * under a pixel is drawn at the floor with its level cut by the area it
 * gained, so a school a kilometre off fades instead of turning into a cloud
 * of full-bright pixels.
 *
 * SPEC since the owner accepted this step on 17 December 2026 (#2175): `HIGH_GRAPHICS.LIFE.GLOW`
 * in packages/shared/src/constants.ts, a deep fish's `SEAT` since #1857 was
 * accepted on 21 December 2026.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DynamicDrawUsage,
  OneFactor,
  Points,
  PointsMaterial,
  ZeroFactor,
} from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import { LIFE_GLINT } from './palette.ts';

const { LEVEL, SIZE_M, MIN_PX, LIFT_M, SEAT } = HIGH_GRAPHICS.LIFE.GLOW;

/**
 * A light's width in metres, and its level against its cloud's: a fry's one,
 * and the one on each photophore seat of a deep fish.
 */
export const LIFE_GLOW_KIND = {
  axis: [SIZE_M, 1],
  seat: [SEAT.SIZE_M, SEAT.LEVEL / LEVEL],
} as const;

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/** The anchors the patch needs of three's points program, vertex then fragment. */
export const LIFE_GLOW_ANCHORS = {
  vertex: ['#include <common>', '#include <project_vertex>', 'gl_PointSize = size;'],
  fragment: ['#include <common>', '#include <color_fragment>'],
} as const;

/** The points program as a light of a size in metres. Exported for the test that holds the anchors. */
export function patchLifeGlow(shader: { vertexShader: string; fragmentShader: string }): void {
  const [vCommon, vProject, vSize] = LIFE_GLOW_ANCHORS.vertex;
  const [fCommon, fColor] = LIFE_GLOW_ANCHORS.fragment;
  shader.vertexShader = shader.vertexShader
    // x: the light's width in metres. y: its level against the material's.
    // `aGlowFace` is the way the light's seat faces, in the cloud's own
    // frame, and no length at all for a light that has no seat.
    .replace(
      vCommon,
      `${vCommon}\nattribute vec2 aGlow;\nattribute vec3 aGlowFace;\nvarying float vGlowLevel;`
    )
    .replace(
      vProject,
      // A fry's light stands on its body's axis, inside the body: drawn
      // there, the body's own near flank would cut the disc in two. It is
      // drawn `LIFT_M` nearer the eye along its own sight line, which moves it
      // nowhere on the screen and clear of a body that thin. A seat's light
      // stands 2 cm off a deep fish's flank already and takes the same lift,
      // so the flank cuts none of its disc until it is seen from past 50
      // degrees off square.
      [
        vProject,
        `mvPosition.xyz *= max( 0.0, 1.0 - ${glsl(LIFT_M)} / max( 1e-3, length( mvPosition.xyz ) ) );`,
        'gl_Position = projectionMatrix * mvPosition;',
        // A seat's light is a patch of skin's: whole while its seat faces
        // the eye, and gone by the time it stands edge on (#1876). So a far
        // flank's light, which the lift above carries toward the near flank
        // and through a thin body, is dark before it gets there, from every
        // bearing, and the body need not hide it. A light with no seat, a
        // fry's or a lantern's, faces everywhere.
        'float glowFacing = 1.0;',
        'if ( dot( aGlowFace, aGlowFace ) > 0.25 ) {',
        '  vec3 glowFaceView = normalize( ( modelViewMatrix * vec4( aGlowFace, 0.0 ) ).xyz );',
        `  glowFacing = smoothstep( ${glsl(SEAT.FACE[0])}, ${glsl(SEAT.FACE[1])}, dot( glowFaceView, normalize( - mvPosition.xyz ) ) );`,
        '}',
      ].join('\n')
    )
    .replace(
      vSize,
      // `scale` is half the view's height and `size` the material's own 1
      // times the pixel ratio, so their product is half the drawn height in
      // pixels; the projection's second diagonal is the cotangent of half the
      // field of view. Together: a length in the world's metres as pixels at
      // this depth. three's own attenuation leaves the field of view out, so
      // the material asks for none and this line is the whole of the size.
      [
        'float glowPx = aGlow.x * projectionMatrix[ 1 ][ 1 ] * scale * size / max( 1e-3, - mvPosition.z );',
        `gl_PointSize = max( glowPx, ${glsl(MIN_PX)} * size );`,
        'vGlowLevel = aGlow.y * glowFacing * ( glowPx * glowPx ) / ( gl_PointSize * gl_PointSize );',
      ].join('\n')
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(fCommon, `${fCommon}\nvarying float vGlowLevel;`)
    .replace(
      fColor,
      [
        fColor,
        // A soft disc, not the square a mapless point rasterises as.
        'float glowR = length( gl_PointCoord - 0.5 ) * 2.0;',
        'if ( glowR > 1.0 ) discard;',
        'float glowFall = 1.0 - glowR * glowR;',
        'diffuseColor.rgb *= glowFall * glowFall * vGlowLevel;',
      ].join('\n')
    );
}

/**
 * Copy `count` staged lights into a cloud's buffers (`LifeGlow.write`): each
 * light is `stride` floats of `staged`, its place then its width and level,
 * then, at a stride of 8, the way its seat faces.
 *
 * Float by float, every frame. The crater stood 41,375 jelly lights so at High,
 * and a `subarray` view a field made two or three objects a light: in a
 * container profile (SwiftShader) that copy was 3 to 4 ms of High's 7.7 to
 * 10.4 ms of CPU a frame. The 3 December GPU run read 7.5 to 8.8 (#2087). The
 * card places a jelly's own since #2367 (jellyLight.ts), and the fry's, the deep
 * fish's and the comb jellies' are what is left to copy.
 */
export function copyStaged(
  staged: Float32Array,
  stride: 5 | 8,
  count: number,
  positions: Float32Array,
  glow: Float32Array,
  face?: Float32Array
): void {
  for (let i = 0, at = 0; i < count; i++, at += stride) {
    positions[i * 3] = staged[at];
    positions[i * 3 + 1] = staged[at + 1];
    positions[i * 3 + 2] = staged[at + 2];
    glow[i * 2] = staged[at + 3];
    glow[i * 2 + 1] = staged[at + 4];
    if (face === undefined) continue;
    face[i * 3] = staged[at + 5];
    face[i * 3 + 1] = staged[at + 6];
    face[i * 3 + 2] = staged[at + 7];
  }
}

/**
 * What a cloud of lights is drawn with: `level` is the light a point of level 1
 * gives at its centre, in the renderer's linear units.
 */
export function lifeGlowMaterial(token: number, level: number): PointsMaterial {
  const material = new PointsMaterial({
    color: new Color(token).multiplyScalar(level),
    // The patch sizes a point in metres (`patchLifeGlow`): 1 leaves the
    // `size` uniform the pixel ratio alone, and three attenuates nothing.
    size: 1,
    sizeAttenuation: false,
    toneMapped: false,
    // Light adds to light, and leaves alpha alone: in the world pass alpha
    // is what the water left of the surface behind (water.ts).
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    depthWrite: false,
    // In the fog chunk, for its High half: the water takes a light with
    // distance and gives none back (water.ts `installWaterFog`).
    fog: true,
  });
  material.onBeforeCompile = (shader) => patchLifeGlow(shader);
  material.customProgramCacheKey = () => 'life-glow-3';
  return material;
}

export class LifeGlow {
  readonly points: Points;
  private readonly material: PointsMaterial;
  private capacity = 0;
  private drawn = 0;

  /**
   * A cloud in one token: `level` is the light a point of level 1 gives at
   * its centre, in the renderer's linear units. The fry's by default.
   */
  constructor(token: number = LIFE_GLINT, level: number = LEVEL, name = 'life_glow') {
    this.material = lifeGlowMaterial(token, level);
    this.points = new Points(new BufferGeometry(), this.material);
    this.points.name = name;
    // The world pass's, and never the canvas's (PerspectiveView `enterWorldLayer`).
    this.points.userData.worldLayer = true;
    // One cloud spans the map: per-object culling would hide it whole.
    this.points.frustumCulled = false;
    this.points.visible = false;
  }

  /**
   * Stand `count` lights where `fill` writes them: three floats a light for
   * its place, in the scene's metres, two for its width and its level
   * (`LIFE_GLOW_KIND`), and three for the way its seat faces, a unit vector
   * in the same frame. `face` comes to `fill` cleared: a light it leaves so
   * has no seat and faces everywhere. Called each frame the bodies move; the
   * buffers are kept, and grown only when a rebuild stands more bodies.
   */
  write(
    count: number,
    fill: (positions: Float32Array, glow: Float32Array, face: Float32Array) => void
  ): void {
    if (count > this.capacity) {
      this.points.geometry.dispose();
      const geometry = new BufferGeometry();
      for (const [name, width] of [
        ['position', 3],
        ['aGlow', 2],
        ['aGlowFace', 3],
      ] as const) {
        const attribute = new BufferAttribute(new Float32Array(count * width), width);
        attribute.setUsage(DynamicDrawUsage);
        geometry.setAttribute(name, attribute);
      }
      this.points.geometry = geometry;
      this.capacity = count;
    }
    this.drawn = count;
    this.points.visible = count > 0;
    if (count === 0) return;
    const position = this.points.geometry.getAttribute('position') as BufferAttribute;
    const glow = this.points.geometry.getAttribute('aGlow') as BufferAttribute;
    const face = this.points.geometry.getAttribute('aGlowFace') as BufferAttribute;
    // A slot a seat's light held last frame may hold a fry's now.
    (face.array as Float32Array).fill(0, 0, count * 3);
    fill(position.array as Float32Array, glow.array as Float32Array, face.array as Float32Array);
    position.needsUpdate = true;
    glow.needsUpdate = true;
    face.needsUpdate = true;
    this.points.geometry.setDrawRange(0, count);
  }

  /** Wear another token at another level: a palette changed under the cloud. */
  setToken(token: number, level: number): void {
    this.material.color.setHex(token).multiplyScalar(level);
  }

  /** Lights standing, for the probe and the tests. */
  get count(): number {
    return this.drawn;
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
