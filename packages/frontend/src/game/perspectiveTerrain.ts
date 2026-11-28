/**
 * The heightfield the perspective viewport stands on — docs/three-layer-ocean.md §5.
 *
 * Pure data: no three.js in here, so the grid is testable under node and the
 * geometry layer stays a dumb consumer. The heights come from the same two
 * ingredients the seabed bake lights (seabed.ts): the authored floor,
 * bilinearly upsampled with rock neighbours clamped, plus the deterministic
 * per-biome detail field. The bake remains the visual truth for *colour*; this
 * grid is the same ground given shape, and the two agree because they read the
 * same functions with the same seed.
 *
 * The hard boundaries are seabed.ts's, restated because a mesh makes them
 * easier to forget than a texture did:
 *
 * - **Render-only.** The simulation never reads these heights. Collision truth
 *   stays the authored cell grid on the server; a visual slope between two
 *   cells never opens a route the grid refuses (docs/three-layer-ocean.md §5).
 * - **Deterministic.** Seeded from the terrain payload, like the bake.
 * - **Vertical scale is presentation.** Depth spans (hundreds to thousands of
 *   metres) sit under a map only a few kilometres across; drawn 1:1 the relief
 *   would wall off the view. The compression factor below is a look, not a
 *   fact, and nothing on a shipped map measures through it. The one reader
 *   besides the view is the volumetric crater's separation, which measures
 *   hulls and structures' roofs as they are drawn (#1754).
 */

import { DEPTH_VISUAL_M_PER_M } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import {
  benchedDetailM,
  cellBlend,
  detailM,
  erodedGroundAtM,
  reliefAtCell,
  rockDetailM,
  seabedSeed,
} from './seabed.ts';

/**
 * Metres of world height per metre of depth, from shared since #1754: the
 * crater's separation reads it too (`@echoes/shared`, where the
 * number and its reasons live). Re-exported so the view's importers keep it.
 */
export { DEPTH_VISUAL_M_PER_M };

/**
 * TUNABLE — mesh density. 4 vertex steps across a 250 m cell is one vertex
 * every 62.5 m: enough for the detail field's 140 m octave to read as shape,
 * while a 32×32-cell map stays a 129×129 grid (~16k vertices, one draw call).
 */
export const VERTS_PER_CELL = 4;

/**
 * TUNABLE — the free-water study's mesh density, development-only: 8 vertex
 * steps a cell, one every 31.25 m (docs/free-water-slice.md §9, "Crater
 * walls"). The study's rounded edges curve across the grid, and a scarp 80 m
 * wide drawn through vertices 62.5 m apart saw-tooths wherever it crosses them
 * at an angle: in its lip, and in its isobaths, which contour the bake's finer
 * floor but lie on the mesh (#1774). A shipped map's edges run along the grid
 * lines, which 62.5 m draws whole. On the study's 16 × 16 cells this costs
 * 24,576 triangles, inside its 720,000.
 */
export const ERODED_VERTS_PER_CELL = 8;

/**
 * TUNABLE — how far above the map's shallowest open floor a rock mass tops
 * out, in metres of depth. Rock is solid from ceiling to floor, so it reads
 * as ground risen *above* the water around it — a wall, not a plateau of
 * seabed — without extruding every collapsed span into a skyscraper.
 */
export const ROCK_RISE_ABOVE_SHALLOWEST_M = 150;

/** Depth in metres → world Y (three.js up axis). Presentation arithmetic only. */
export function depthToWorldY(depthM: number): number {
  return -depthM * DEPTH_VISUAL_M_PER_M;
}

const isRock = (terrain: TerrainPayload, index: number) =>
  terrain.ceiling[index]! > terrain.floor[index]!;

/** The map's open-water depth range, rock excluded — the same scan the bake runs. */
export function openFloorRange(terrain: TerrainPayload): { shallowest: number; deepest: number } {
  let shallowest = Number.POSITIVE_INFINITY;
  let deepest = 0;
  for (let i = 0; i < terrain.floor.length; i++) {
    if (isRock(terrain, i)) continue;
    const f = terrain.floor[i]!;
    if (f < shallowest) shallowest = f;
    if (f > deepest) deepest = f;
  }
  // A map with no water is degenerate; keep the arithmetic finite anyway.
  if (!Number.isFinite(shallowest)) return { shallowest: 0, deepest: 0 };
  return { shallowest, deepest };
}

/** The depth rock masses top out at. Shallower than any open floor, never above 0. */
export function rockTopDepthM(terrain: TerrainPayload): number {
  return Math.max(0, openFloorRange(terrain).shallowest - ROCK_RISE_ABOVE_SHALLOWEST_M);
}

/**
 * Seabed depth at a world position, in metres: the authored floor bilinearly
 * upsampled (rock and off-map neighbours reading as the home cell's floor,
 * exactly as the bake's `floorAt` does) plus the detail field, its parameters
 * interpolated between cells as the bake's are (`reliefAtCell`).
 * Positions whose nearest cell is rock return the rock top plus the rock
 * detail field — a craggy wall face, not a floor. The crag is bounded by
 * `ROCK_RELIEF.amplitudeM` < `ROCK_RISE_ABOVE_SHALLOWEST_M`, so a mesa's
 * lowest notch still stands above every open floor, and clamped at the
 * surface so no spire ever pierces depth 0.
 *
 * `eroded` is the free-water study's ground (seabed.ts `erodedGroundAtM`,
 * docs/free-water-slice.md §9, "Crater walls"): the same centres, the cells'
 * staircase rounded between them, each ramp a scarp and each rock face a foot
 * and a lip, and coral's relief cut in benches rather than blocks. Off, which
 * every shipped map is, this is the bilinear above to the bit.
 */
export function seabedDepthAtM(
  terrain: TerrainPayload,
  seed: number,
  rockTopM: number,
  xM: number,
  yM: number,
  eroded = false
): number {
  if (eroded) {
    const { stepM, rockWeight, relief } = erodedGroundAtM(terrain, rockTopM, xM, yM);
    // The relief over the open share, the crag over the rock share, and the
    // rock share clamped at the surface as a mesa is: at a centre, one or the
    // other whole. The relief blends across the drawn edges as the floor
    // does, and coral's is benched (`benchedDetailM`), so a centre reads its
    // own biome's relief, as the plain sample's does, only benched.
    const open = benchedDetailM(xM, yM, seed, relief);
    const crag = rockSurfaceDepthM(seed, rockTopM, xM, yM) - rockTopM;
    return stepM + (1 - rockWeight) * open + rockWeight * crag;
  }
  const relief = reliefAtCell(terrain, xM / terrain.cellM - 0.5, yM / terrain.cellM - 0.5);
  const homeIndex = homeCellIndex(terrain, xM, yM);
  if (isRock(terrain, homeIndex)) return rockSurfaceDepthM(seed, rockTopM, xM, yM);

  const floor = authoredFloorAtM(terrain, xM, yM);
  return floor + detailM(xM, yM, seed, relief.amplitudeM, relief.roughness, relief.blockiness);
}

/**
 * The top of a rock mass at a world position, in metres: the rock top plus
 * the crag, clamped at the surface. A mesa stands on it, and so does the roof
 * over a roofed passage (passages.ts) from its own top, so the two meet
 * without a seam wherever they share one.
 */
export function rockSurfaceDepthM(seed: number, rockTopM: number, xM: number, yM: number): number {
  return Math.max(0, rockTopM + rockDetailM(xM, yM, seed));
}

/** The cell whose centre is nearest a world position, clamped onto the map. */
function homeCellIndex(terrain: TerrainPayload, xM: number, yM: number): number {
  const { cols, rows, cellM } = terrain;
  const col = Math.min(cols - 1, Math.max(0, Math.round(xM / cellM - 0.5)));
  const row = Math.min(rows - 1, Math.max(0, Math.round(yM / cellM - 0.5)));
  return row * cols + col;
}

/**
 * The authored floor at a world position, smoothed between cell centres and
 * nothing else: `seabedDepthAtM` without the detail field. It is what the
 * survey ink's isobaths contour (docs/map-visuals.md §4, rule 1) — a
 * measurement of the ground the author wrote, never of the render-only noise
 * laid over it.
 *
 * Rock has no floor, so a rock neighbour stands in with an open floor rather
 * than its own: the home cell's where the home cell is open (exactly as the
 * heightfield does it), and otherwise the mean of the open cells among the
 * four. That second case is a vertex on a mesa's edge, and it feeds the
 * triangles of the open cell beside it — so it must carry that cell's floor,
 * or every isobath between the mesa's number and the plain's would be
 * crushed into one false scarp at the foot of the wall. Wholly inside rock,
 * where no open fragment ever reads it, it is 0.
 */
export function authoredFloorAtM(terrain: TerrainPayload, xM: number, yM: number): number {
  const { cols, rows, cellM } = terrain;
  const clampCol = (c: number) => Math.min(cols - 1, Math.max(0, c));
  const clampRow = (r: number) => Math.min(rows - 1, Math.max(0, r));

  const cx = xM / cellM - 0.5;
  const cy = yM / cellM - 0.5;
  const c0 = Math.floor(cx);
  const r0 = Math.floor(cy);
  const fx = cellBlend(cx - c0);
  const fy = cellBlend(cy - r0);

  const corners = [
    clampRow(r0) * cols + clampCol(c0),
    clampRow(r0) * cols + clampCol(c0 + 1),
    clampRow(r0 + 1) * cols + clampCol(c0),
    clampRow(r0 + 1) * cols + clampCol(c0 + 1),
  ];
  const homeIndex = homeCellIndex(terrain, xM, yM);
  let stand: number;
  if (!isRock(terrain, homeIndex)) {
    stand = terrain.floor[homeIndex]!;
  } else {
    let sum = 0;
    let open = 0;
    for (const i of corners) {
      if (isRock(terrain, i)) continue;
      sum += terrain.floor[i]!;
      open++;
    }
    if (open === 0) return 0;
    stand = sum / open;
  }
  const [f00, f10, f01, f11] = corners.map((i) =>
    isRock(terrain, i) ? stand : terrain.floor[i]!
  ) as [number, number, number, number];
  return f00 + (f10 - f00) * fx + (f01 + (f11 - f01) * fx - f00 - (f10 - f00) * fx) * fy;
}

export interface HeightGrid {
  /**
   * Vertices per side: `cols * VERTS_PER_CELL + 1` × `rows * VERTS_PER_CELL + 1`,
   * or `ERODED_VERTS_PER_CELL` a cell under the free-water study.
   */
  vertsX: number;
  vertsZ: number;
  /** World-metre step between vertices. */
  stepM: number;
  /** World Y per vertex, row-major, already through `depthToWorldY`. */
  y: Float32Array;
  /**
   * The authored floor per vertex, in metres of depth — `authoredFloorAtM`,
   * the surface the survey ink contours. Metres rather than world Y because
   * an isobath is a statement about depth, and the vertical compression is
   * a look (the rule above). Under the free-water study, its rounded floor
   * instead (`ErodedGround.floorM`; docs/map-visuals.md §4, the study's clause).
   */
  floor: Float32Array;
  /**
   * The free-water study's coastlines per vertex, metres, or absent on every
   * other ground: the signed distance to the drawn rock coast
   * (`ErodedGround.coastM`), whose zero the study's ink draws solid.
   */
  coast?: Float32Array;
  /**
   * And to each biome's drawn edge, `BIOME_FIELDS` to a vertex, by the
   * biome's enum index (`ErodedGround.biomeM`): each one's zero is a dashed
   * coast.
   */
  biomes?: Float32Array;
  widthM: number;
  heightM: number;
}

/**
 * The whole map as a vertex grid, ready to become a BufferGeometry. Row-major
 * north to south, matching the seabed bake's canvas rows, so `u = x / widthM`
 * and `v = z / heightM` with an unflipped texture line the two up.
 */
export function buildHeightGrid(
  terrain: TerrainPayload,
  seed = seabedSeed(terrain),
  rockTop = rockTopDepthM(terrain),
  eroded = false
): HeightGrid {
  const perCell = eroded ? ERODED_VERTS_PER_CELL : VERTS_PER_CELL;
  const vertsX = terrain.cols * perCell + 1;
  const vertsZ = terrain.rows * perCell + 1;
  const stepM = terrain.cellM / perCell;
  const grid: HeightGrid = {
    vertsX,
    vertsZ,
    stepM,
    y: new Float32Array(vertsX * vertsZ),
    floor: new Float32Array(vertsX * vertsZ),
    ...(eroded
      ? {
          coast: new Float32Array(vertsX * vertsZ),
          biomes: new Float32Array(vertsX * vertsZ * BIOME_FIELDS),
        }
      : {}),
    widthM: terrain.cols * terrain.cellM,
    heightM: terrain.rows * terrain.cellM,
  };
  for (let iz = 0; iz < vertsZ; iz++) {
    for (let ix = 0; ix < vertsX; ix++) readVertex(grid, terrain, seed, rockTop, ix, iz, eroded);
  }
  return grid;
}

/** The biome fields a study vertex carries: one per `Biome` value, which run from 0. */
export const BIOME_FIELDS = 6;

/** One vertex of the grid, its height and its survey, as a full build reads it. */
function readVertex(
  grid: HeightGrid,
  terrain: TerrainPayload,
  seed: number,
  rockTop: number,
  ix: number,
  iz: number,
  eroded: boolean
): void {
  const i = iz * grid.vertsX + ix;
  const xM = ix * grid.stepM;
  const yM = iz * grid.stepM;
  grid.y[i] = depthToWorldY(seabedDepthAtM(terrain, seed, rockTop, xM, yM, eroded));
  if (!eroded) {
    grid.floor[i] = authoredFloorAtM(terrain, xM, yM);
    return;
  }
  // The study's survey reads the drawn ground's own edges, so its ink lies
  // where the ground changes (docs/map-visuals.md §4, the study's clause).
  const drawn = erodedGroundAtM(terrain, rockTop, xM, yM);
  grid.floor[i] = drawn.floorM;
  grid.coast![i] = drawn.coastM;
  for (let b = 0; b < BIOME_FIELDS; b++) grid.biomes![i * BIOME_FIELDS + b] = drawn.biomeM[b]!;
}

/**
 * Recompute the vertices a ground delta moved, in place (#434).
 *
 * The heightfield interpolates the floor between cell centres and the rock
 * relief reaches one cell past its own edge, so a changed cell moves every
 * vertex within one cell of it and none further: the touched rectangle plus
 * a one-cell ring is recomputed, and the rest of the grid is left exactly as
 * the full build made it. With the same seed and rock top, the result is the
 * grid a full rebuild would produce — which the tests hold — for a fraction
 * of the 16k vertices a whole-map rebuild walks. Returns the vertex index
 * range that changed, for a caller that uploads only that span.
 *
 * The free-water study's rounding reads cells several away
 * (roundedCells.ts), so under it a delta re-reads the whole grid; its
 * fixture authors no delta, and the caller must have forgotten the old
 * cells' rounding first (`forgetRoundedCells`).
 */
export function patchHeightGrid(
  grid: HeightGrid,
  terrain: TerrainPayload,
  seed: number,
  rockTop: number,
  touched: { col0: number; row0: number; col1: number; row1: number },
  eroded = false
): { first: number; last: number } {
  const whole = eroded;
  const perCell = Math.round(terrain.cellM / grid.stepM);
  const ix0 = whole ? 0 : Math.max(0, (touched.col0 - 1) * perCell);
  const iz0 = whole ? 0 : Math.max(0, (touched.row0 - 1) * perCell);
  const ix1 = whole ? grid.vertsX - 1 : Math.min(grid.vertsX - 1, (touched.col1 + 2) * perCell);
  const iz1 = whole ? grid.vertsZ - 1 : Math.min(grid.vertsZ - 1, (touched.row1 + 2) * perCell);
  for (let iz = iz0; iz <= iz1; iz++) {
    for (let ix = ix0; ix <= ix1; ix++) readVertex(grid, terrain, seed, rockTop, ix, iz, eroded);
  }
  return { first: iz0 * grid.vertsX + ix0, last: iz1 * grid.vertsX + ix1 };
}

/** One vertex of the mesh's boundary, in world metres: `y` is the grid's own. */
export interface EdgePoint {
  x: number;
  y: number;
  z: number;
}

/**
 * The mesh's boundary, walked once round: the north edge west to east, then
 * the east, south and west edges in turn. Every edge vertex the grid has, at
 * the grid's own heights, each corner once.
 *
 * The map rim and the skirt hang from this (#1041). Between two of its points
 * each draws a straight line, and so does the mesh's boundary triangle edge
 * between the same two vertices, so the skirt's top is that edge by
 * construction and the rim runs a constant 4 m over it. A coarser walk is
 * neither: sampled once a cell, the skirt ran straight over a ramp the drawn
 * floor only begins half a cell later, and stood 542 m of depth above
 * Ventfront's west trench floor at z 875.
 */
export function edgeRing(grid: HeightGrid): EdgePoint[] {
  const { vertsX, vertsZ, stepM, y } = grid;
  const ring: EdgePoint[] = [];
  const at = (ix: number, iz: number) =>
    ring.push({ x: ix * stepM, y: y[iz * vertsX + ix]!, z: iz * stepM });
  for (let ix = 0; ix < vertsX; ix++) at(ix, 0);
  for (let iz = 1; iz < vertsZ; iz++) at(vertsX - 1, iz);
  for (let ix = vertsX - 2; ix >= 0; ix--) at(ix, vertsZ - 1);
  for (let iz = vertsZ - 2; iz >= 1; iz--) at(0, iz);
  return ring;
}
