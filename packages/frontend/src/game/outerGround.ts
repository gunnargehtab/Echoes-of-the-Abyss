/**
 * The ground past the map's edge, at the High graphics quality
 * (docs/art-direction.md, "The crater from above"; #1891).
 *
 * A mission drawn alone ends in the skirt: its ground stops on the map's
 * rectangle and a wall falls away under it (PerspectiveView
 * `buildTerrainDressing`). From the free-water study's survey dolly that is a
 * square tile. This module draws the study's ground on past the edge: the
 * same drawn ground the edge has, read past it, falling away into the deep
 * over `OUTER.REACH_M`, where the water over it has taken it (water.ts
 * `waterColumnDensity`) and the map's floor colour is all that is left.
 *
 * **It is the edge's own ground, and nothing else.** Past the edge the cells
 * are the edge's, held: `erodedGroundAtM` reads its field clamped onto the
 * map, so a floor, a scarp or a kind that meets the edge runs straight out
 * from it. The relief is the same field of position the map's ground reads,
 * so it crosses the edge without a seam, and eases out with the fall. No
 * place is invented out there, and no cell.
 *
 * Render-only, like every heightfield here, and more so: the simulation has
 * no cell past the edge, nothing out there can be detected, an order's click
 * is clamped onto the map as it always was (`PerspectiveView.resolveGround`),
 * and the survey draws no ink on it, since the chart ends at the rim. Pure
 * data and one shader patch's text, with no three.js at run time, so it runs
 * under node. Every number is SPEC in `HIGH_GRAPHICS.CRATER.OUTER`, accepted
 * by the owner on 17 December 2026 (#2175).
 */

import { DEPTH, HIGH_GRAPHICS } from '@echoes/shared';
import type { Material } from 'three';
import type { TerrainPayload } from '../net/GameClient.ts';
import { ROCK_FACE } from './palette.ts';
import {
  depthToWorldY,
  rockSurfaceDepthM,
  type EdgePoint,
  type HeightGrid,
} from './perspectiveTerrain.ts';
import {
  benchedDetailM,
  drawnFill,
  erodedGroundAtM,
  mottleFactor,
  ROCK_RELIEF,
  writeLit,
  type ErodedGround,
  type LitBake,
} from './seabed.ts';

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** How far a point lies past the map's edge, metres: 0 on the map. */
export function pastEdgeM(terrain: TerrainPayload, xM: number, zM: number): number {
  const widthM = terrain.cols * terrain.cellM;
  const heightM = terrain.rows * terrain.cellM;
  return Math.hypot(Math.max(-xM, 0, xM - widthM), Math.max(-zM, 0, zM - heightM));
}

/**
 * The drawn ground's depth at a point on or past the map's edge, metres.
 *
 * On the edge it is the map's own drawn ground to the bit
 * (perspectiveTerrain.ts `seabedDepthAtM`, eroded), so the two meshes share
 * that line. Past it the step falls from the edge's own depth to the map's
 * floor, level at both ends so neither the edge nor the foot is a crease, and
 * the relief eases out between `RELIEF_M`'s two distances: the far rings are
 * too coarse to carry it, and too deep to show it.
 */
export function outerDepthAtM(
  terrain: TerrainPayload,
  seed: number,
  rockTopM: number,
  xM: number,
  zM: number
): number {
  return fallen(terrain, seed, rockTopM, xM, zM, erodedGroundAtM(terrain, rockTopM, xM, zM));
}

/** `outerDepthAtM` of a drawn ground already read at the point. */
function fallen(
  terrain: TerrainPayload,
  seed: number,
  rockTopM: number,
  xM: number,
  zM: number,
  ground: Pick<ErodedGround, 'stepM' | 'rockWeight' | 'relief'>
): number {
  const { REACH_M, RELIEF_M } = HIGH_GRAPHICS.CRATER.OUTER;
  const { stepM, rockWeight, relief } = ground;
  const past = pastEdgeM(terrain, xM, zM);
  const keep = 1 - smooth((past - RELIEF_M[0]) / (RELIEF_M[1] - RELIEF_M[0]));
  // Past where the relief has eased out, neither field is read.
  let detail = 0;
  if (keep > 0) {
    const open = benchedDetailM(xM, zM, seed, relief);
    const crag = rockSurfaceDepthM(seed, rockTopM, xM, zM) - rockTopM;
    detail = ((1 - rockWeight) * open + rockWeight * crag) * keep;
  }
  const fall = smooth(past / REACH_M);
  return Math.max(0, stepM + detail + (DEPTH.MAX_M - stepM) * fall);
}

/** One axis of the outer mesh: the rings out to the reach, the map's own vertices, the rings again. */
function axis(verts: number, stepM: number): number[] {
  const rings = HIGH_GRAPHICS.CRATER.OUTER.RINGS_M;
  const lengthM = (verts - 1) * stepM;
  const at: number[] = [];
  for (let k = rings.length - 1; k >= 0; k--) at.push(-rings[k]!);
  for (let i = 0; i < verts; i++) at.push(i * stepM);
  for (const ring of rings) at.push(lengthM + ring);
  return at;
}

export interface OuterMesh {
  positions: Float32Array;
  /** Over the outer bake's square, `outerFrame`: 0 and 1 at its edges. */
  uvs: Float32Array;
  indices: Uint32Array;
  triangles: number;
  /** The mesh's own outer boundary, walked once round as `edgeRing` walks the map's. */
  rim: EdgePoint[];
  /**
   * For each vertex, the vertex of the map's grid on the edge nearest it: its
   * own, for a vertex on the edge. The outer ground starts from that vertex's
   * veil, so the two grounds agree on the line they share
   * (`PerspectiveView.shadeOuterGround`).
   */
  edgeVertex: Uint32Array;
  /**
   * For each vertex, how far its veil has drained from the edge's shade to
   * the floor, 0 to 1: none on the edge, all of it by `OUTER.REACH_M` past
   * it, eased as the fall is (`drainOuterShade`).
   */
  drain: Float32Array;
}

/** The square the outer bake covers, in the map's metres: the map and the reach round it. */
export function outerFrame(terrain: TerrainPayload): { x0M: number; z0M: number; sideM: number } {
  const { REACH_M } = HIGH_GRAPHICS.CRATER.OUTER;
  const widthM = terrain.cols * terrain.cellM;
  const heightM = terrain.rows * terrain.cellM;
  // One square texture: a map that is not square is centred in it.
  const sideM = Math.max(widthM, heightM) + 2 * REACH_M;
  return { x0M: (widthM - sideM) / 2, z0M: (heightM - sideM) / 2, sideM };
}

/**
 * The outer ground's mesh: a ring of quads round the map, out to the reach.
 *
 * Along the edge it keeps the map's own vertices, at the map grid's own
 * heights, so the two meshes meet on one line with neither a crack nor a
 * T-junction. Outward it steps by `RINGS_M`, close by the edge where the
 * relief still stands and wide where the fall has smoothed it.
 */
export function outerMesh(
  terrain: TerrainPayload,
  grid: HeightGrid,
  seed: number,
  rockTopM: number
): OuterMesh {
  const rings = HIGH_GRAPHICS.CRATER.OUTER.RINGS_M.length;
  const xs = axis(grid.vertsX, grid.stepM);
  const zs = axis(grid.vertsZ, grid.stepM);
  const frame = outerFrame(terrain);
  // A vertex strictly inside the map belongs to the map's mesh alone.
  const inside = (i: number, j: number) =>
    i > rings && i < rings + grid.vertsX - 1 && j > rings && j < rings + grid.vertsZ - 1;
  const onMap = (i: number, j: number) =>
    i >= rings && i <= rings + grid.vertsX - 1 && j >= rings && j <= rings + grid.vertsZ - 1;
  const index = new Int32Array(xs.length * zs.length).fill(-1);
  const positions: number[] = [];
  const uvs: number[] = [];
  const edgeVertex: number[] = [];
  const drain: number[] = [];
  const { REACH_M } = HIGH_GRAPHICS.CRATER.OUTER;
  const clamp = (at: number, verts: number) => Math.min(verts - 1, Math.max(0, at - rings));
  for (let j = 0; j < zs.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      if (inside(i, j)) continue;
      const x = xs[i]!;
      const z = zs[j]!;
      const y = onMap(i, j)
        ? grid.y[(j - rings) * grid.vertsX + (i - rings)]!
        : depthToWorldY(outerDepthAtM(terrain, seed, rockTopM, x, z));
      index[j * xs.length + i] = positions.length / 3;
      positions.push(x, y, z);
      uvs.push((x - frame.x0M) / frame.sideM, (z - frame.z0M) / frame.sideM);
      edgeVertex.push(clamp(j, grid.vertsZ) * grid.vertsX + clamp(i, grid.vertsX));
      drain.push(onMap(i, j) ? 0 : smooth(pastEdgeM(terrain, x, z) / REACH_M));
    }
  }
  const quads: number[] = [];
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < xs.length - 1; i++) {
      // A quad with all four corners on the map is the map's.
      if (onMap(i, j) && onMap(i + 1, j + 1)) continue;
      const a = index[j * xs.length + i]!;
      const b = index[j * xs.length + i + 1]!;
      const c = index[(j + 1) * xs.length + i]!;
      const d = index[(j + 1) * xs.length + i + 1]!;
      quads.push(a, c, b, b, c, d);
    }
  }
  const rim: EdgePoint[] = [];
  const at = (i: number, j: number) => {
    const v = index[j * xs.length + i]! * 3;
    rim.push({ x: positions[v]!, y: positions[v + 1]!, z: positions[v + 2]! });
  };
  for (let i = 0; i < xs.length; i++) at(i, 0);
  for (let j = 1; j < zs.length; j++) at(xs.length - 1, j);
  for (let i = xs.length - 2; i >= 0; i--) at(i, zs.length - 1);
  for (let j = zs.length - 2; j >= 1; j--) at(0, j);
  return {
    positions: Float32Array.from(positions),
    uvs: Float32Array.from(uvs),
    indices: Uint32Array.from(quads),
    triangles: quads.length / 3,
    rim,
    edgeVertex: Uint32Array.from(edgeVertex),
    drain: Float32Array.from(drain),
  };
}

/**
 * The veil on the outer ground (#1949): each vertex starts from the shade the
 * map's ground holds at the edge vertex nearest it, and drains to the veil's
 * floor across the fall, by `OUTER.REACH_M`, as a placed exterior drains
 * along its fade (docs/world-map.md §7.4; `shadeExterior`). On the line the
 * two meshes share it is the edge's to the bit, so there is no seam. A drain
 * shorter than the fall laid the ground 2 to 3 of 255 under the open water
 * at Survey, as §7.8 records a flat floor doing to an exterior. The drain
 * alone still left it about 1 under that water near the reach: the veil
 * drains the ground before the water takes it, and the column leaves 0.13 of
 * the ground's light there (docs/screenshots/issue-1949/README.md). The
 * ground now lands on the water as it falls (`installOuterFall`, #2017), so
 * the drain shades what is left of it. `ground` is the map's
 * veil attribute, `out` the outer mesh's, three floats a vertex each, and
 * `floor` the shade of ground nobody hears (acousticVeil.ts
 * `veilShade(0, intensity)`).
 */
export function drainOuterShade(
  out: Float32Array,
  ground: ArrayLike<number>,
  mesh: Pick<OuterMesh, 'edgeVertex' | 'drain'>,
  floor: { r: number; g: number; b: number }
): void {
  for (let i = 0; i < mesh.edgeVertex.length; i++) {
    const at = mesh.edgeVertex[i]! * 3;
    const t = mesh.drain[i]!;
    out[i * 3] = ground[at]! + (floor.r - ground[at]!) * t;
    out[i * 3 + 1] = ground[at + 1]! + (floor.g - ground[at + 1]!) * t;
    out[i * 3 + 2] = ground[at + 2]! + (floor.b - ground[at + 2]!) * t;
  }
}

/** The vertex attribute carrying how far each vertex has fallen, 0 to 1 (`OuterMesh.drain`). */
export const OUTER_FALL_ATTRIBUTE = 'outerFall';

/**
 * Land the outer ground on the water as it falls (#2017), after the fog. In
 * the High world pass the fog chunk only takes light and writes what
 * survived into alpha, and the composite adds the water's own light by what
 * the alpha lost (water.ts, highFrame.ts). So mixing toward the water is
 * scaling both by what is left of the ground: the pixel then reads
 * `mix( ground, water, fall )`, and by the reach it is that water whole.
 * The water is the one the ground stands in, at its own depth, which the
 * composite adds for a solid pixel: not the backdrop along the ray that a
 * placed exterior mixes to (worldBorder.ts `borderFadeFragment`;
 * docs/world-map.md §7.4), which would cost the hue texture, the focus depth
 * and the span here, and which Survey's rays grade near the same depth at
 * the reach (docs/screenshots/issue-2017/README.md). The veil drains the
 * ground before the water takes it, and the column leaves 0.13 of that
 * drained light at the reach, so without this the ground ended under the
 * open water beside it. The ease is the fall's own, as the drain's is
 * (`OuterMesh.drain`). High's half alone: the outer ground stands at High
 * and nowhere else, and Low's half mixes toward a colour instead.
 */
export const OUTER_FALL_FRAGMENT = [
  '#include <fog_fragment>',
  '#ifdef USE_FOG',
  '  if ( fogColor.r < 0.0 ) gl_FragColor *= 1.0 - vOuterFall;',
  '#endif',
].join('\n');

const OUTER_FALL_KEY = ':outer-fall-1';

/**
 * Install `OUTER_FALL_FRAGMENT` on the outer ground's material, last in its
 * chain: it reads `OUTER_FALL_ATTRIBUTE` off the geometry, which a mesh drawn
 * with it must carry. Chains onto every earlier patch.
 */
export function installOuterFall(material: Material): void {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute float ${OUTER_FALL_ATTRIBUTE};\nvarying float vOuterFall;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvOuterFall = ${OUTER_FALL_ATTRIBUTE};`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vOuterFall;')
      .replace('#include <fog_fragment>', OUTER_FALL_FRAGMENT);
  };
  material.customProgramCacheKey = () => `${key}${OUTER_FALL_KEY}`;
  material.needsUpdate = true;
}

/**
 * Bake the outer ground's lit pixels: the albedo, and the slope and occlusion
 * beside it, as the map's bake writes its own (seabed.ts `BakeOptions.lit`),
 * over `outerFrame`'s square at `sidePx` a side. The fill is the drawn
 * ground's at the point, which past the edge is the edge's; the mottle and
 * the slope are read at the point itself, so they cross the edge as the
 * relief does. No rim and no lee are darkened out here: those are a cliff's,
 * and the wall shade that stands in for them at the crater's scale is the
 * map's (lidShade.ts). A pixel well inside the map is left unwritten, since
 * the outer mesh never draws it.
 */
export function bakeOuterLit(
  terrain: TerrainPayload,
  seed: number,
  rockTopM: number,
  lit: LitBake,
  sidePx: number
): void {
  const frame = outerFrame(terrain);
  const mPerPx = frame.sideM / sidePx;
  const widthM = terrain.cols * terrain.cellM;
  const heightM = terrain.rows * terrain.cellM;
  // Filtering at the map's edge reads a few pixels in from it.
  const marginM = 4 * mPerPx;
  // The mesh draws no pixel well inside the map; one more ring is read for
  // the slopes of the pixels it does.
  const within = (px: number, py: number, padPx: number): boolean => {
    const x = frame.x0M + (px + 0.5) * mPerPx;
    const z = frame.z0M + (py + 0.5) * mPerPx;
    const m = marginM + padPx * mPerPx;
    return !(x > m && x < widthM - m && z > m && z < heightM - m);
  };
  // One read of the drawn ground a pixel: its depth, and its fill and mottle.
  const depth = new Float32Array(sidePx * sidePx);
  const fills = new Int32Array(sidePx * sidePx);
  const mottles = new Float32Array(sidePx * sidePx);
  for (let py = 0; py < sidePx; py++) {
    for (let px = 0; px < sidePx; px++) {
      if (!within(px, py, 1)) continue;
      const x = frame.x0M + (px + 0.5) * mPerPx;
      const z = frame.z0M + (py + 0.5) * mPerPx;
      const ground = erodedGroundAtM(terrain, rockTopM, x, z);
      const stone = ground.coastM >= 0;
      const i = py * sidePx + px;
      fills[i] = stone ? ROCK_FACE : drawnFill(ground.biomeM);
      mottles[i] = mottleFactor(x, z, seed, stone ? ROCK_RELIEF.mottle : ground.relief.mottle);
      depth[i] = fallen(terrain, seed, rockTopM, x, z, ground);
    }
  }
  const depthAt = (px: number, py: number): number =>
    depth[Math.min(sidePx - 1, Math.max(0, py)) * sidePx + Math.min(sidePx - 1, Math.max(0, px))]!;
  for (let py = 0; py < sidePx; py++) {
    for (let px = 0; px < sidePx; px++) {
      if (!within(px, py, 0)) continue;
      const i = py * sidePx + px;
      writeLit(
        lit,
        i * 4,
        fills[i]!,
        mottles[i]!,
        depthAt(px + 1, py) - depthAt(px - 1, py),
        depthAt(px, py + 1) - depthAt(px, py - 1),
        mPerPx,
        1
      );
    }
  }
}
