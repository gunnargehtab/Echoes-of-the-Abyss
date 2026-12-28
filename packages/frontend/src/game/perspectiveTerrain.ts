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
 *   fact. The one reader besides the view is separation on volumetric ground,
 *   the crater (#1754) and the Kelp Labyrinth (#2370), which measures hulls and
 *   structures as they are drawn.
 */

import { DEPTH_VISUAL_M_PER_M } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import { authoredFloorAtM, homeCellIndex, isRock } from './authoredFloor.ts';
import {
  benchedDetailM,
  detailM,
  erodedGroundAtM,
  type ErodedGround,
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
export { authoredFloorAtM };

/**
 * TUNABLE — mesh density. 4 vertex steps across a 250 m cell is one vertex
 * every 62.5 m: enough for the detail field's 140 m octave to read as shape,
 * while a 32×32-cell map stays a 129×129 grid (~16k vertices, one draw call).
 */
export const VERTS_PER_CELL = 4;

/**
 * SPEC (docs/map-visuals.md §4) — the eroded ground's mesh density, the free-water study's and at
 * High the shipped maps' in seabed.ts `ERODED_MAPS`: 8 vertex
 * steps a cell, one every 31.25 m (docs/free-water-slice.md §9, "Crater
 * walls"). The study's rounded edges curve across the grid, and a scarp 80 m
 * wide drawn through vertices 62.5 m apart saw-tooths wherever it crosses them
 * at an angle: in its lip most (#1774). A plain map's edges run along the grid
 * lines, which 62.5 m draws whole. On the study's 16 × 16 cells this costs
 * 24,576 triangles, inside its 720,000; on the Kelp Labyrinth's 32 × 32, and the
 * Ventfront Divide's, it is 98,304 more than the plain grid's 32,768, all of
 * them High's. Finer vertices alone still leave teeth where a lip crosses the
 * grid against the way its squares are split, which a shipped map mends
 * (`turnSquares`).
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
 * and a lip, and coral's relief cut in benches rather than blocks. `benched`
 * off keeps coral its blocks on that ground, as a shipped map does: the
 * owner's call on 23 December 2026 (#2227). `eroded` off, which
 * every shipped map is at Low and all but `ERODED_MAPS` at High, this is the
 * bilinear above to the bit.
 */
export function seabedDepthAtM(
  terrain: TerrainPayload,
  seed: number,
  rockTopM: number,
  xM: number,
  yM: number,
  eroded = false,
  benched = true
): number {
  if (eroded) {
    return erodedDepthM(
      erodedGroundAtM(terrain, rockTopM, xM, yM, true),
      seed,
      rockTopM,
      xM,
      yM,
      benched
    );
  }
  const relief = reliefAtCell(terrain, xM / terrain.cellM - 0.5, yM / terrain.cellM - 0.5);
  const homeIndex = homeCellIndex(terrain, xM, yM);
  if (isRock(terrain, homeIndex)) return rockSurfaceDepthM(seed, rockTopM, xM, yM);

  const floor = authoredFloorAtM(terrain, xM, yM);
  return floor + detailM(xM, yM, seed, relief.amplitudeM, relief.roughness, relief.blockiness);
}

/** Seabed depth at a point of the eroded ground: what stands there, and the relief laid on it. */
function erodedDepthM(
  { stepM, rockWeight, relief }: ErodedGround,
  seed: number,
  rockTopM: number,
  xM: number,
  yM: number,
  benched: boolean
): number {
  // The relief over the open share, the crag over the rock share, and the
  // rock share clamped at the surface as a mesa is: at a centre, one or the
  // other whole. The relief blends across the drawn edges as the floor
  // does, and coral's is benched (`benchedDetailM`), so a centre reads its
  // own biome's relief, as the plain sample's does, only benched.
  const open = benched
    ? benchedDetailM(xM, yM, seed, relief)
    : detailM(xM, yM, seed, relief.amplitudeM, relief.roughness, relief.blockiness);
  const crag = rockSurfaceDepthM(seed, rockTopM, xM, yM) - rockTopM;
  return stepM + (1 - rockWeight) * open + rockWeight * crag;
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
   * which the overview's raycast reads (worldOverview.ts). Metres rather than
   * world Y because the vertical compression is a look (the rule above).
   * Under the free-water study, its rounded floor instead
   * (`ErodedGround.floorM`).
   */
  floor: Float32Array;
  /**
   * World Y per vertex as `y` is, with none of the relief: the open floor between the
   * drawn edges, and the rock's top on rock. What a wall is drawn over, whatever bumps
   * its ground has (besideWall.ts). Absent on the overview, which no hull sails.
   */
  bare?: Float32Array;
  /**
   * On a plain ground, 1 at each vertex of a rock cell's own, whose square to the
   * south-east is that cell's all over. Such a cell stands as high as its top right up
   * to its edge for whoever asks for the ground at a place (`seabedDepthAtM`), while
   * the mesh slopes down inside it. Absent on an eroded ground, which does not step.
   */
  rock?: Uint8Array;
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
  /**
   * On a shipped map's eroded ground, which way each square is split into its
   * two triangles (`turnSquares`), by the vertex at the square's north-west
   * corner: 1 from that corner to the south-east one, 0 from the north-east to
   * the south-west. Absent on a plain ground and on the free-water study's,
   * whose squares are all split the second way.
   * Whatever is drawn or read on the ground's own triangles goes by it: the
   * mesh (`gridIndices`), a hull's shadow (groundShadows.ts) and the flight
   * camera's floor (flightCamera.ts).
   */
  turned?: Uint8Array;
  widthM: number;
  heightM: number;
}

/**
 * The whole map as a vertex grid, ready to become a BufferGeometry. Row-major
 * north to south, matching the seabed bake's canvas rows, so `u = x / widthM`
 * and `v = z / heightM` with an unflipped texture line the two up.
 *
 * `flatter` splits each square of an eroded ground along its flatter diagonal
 * (`turnSquares`): a shipped map's, at High alone. The free-water study keeps
 * the one split it was accepted on (docs/free-water-slice.md §9, "Mesh").
 */
export function buildHeightGrid(
  terrain: TerrainPayload,
  seed = seabedSeed(terrain),
  rockTop = rockTopDepthM(terrain),
  eroded = false,
  benched = true,
  flatter = false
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
    bare: new Float32Array(vertsX * vertsZ),
    ...(eroded
      ? {
          coast: new Float32Array(vertsX * vertsZ),
          biomes: new Float32Array(vertsX * vertsZ * BIOME_FIELDS),
        }
      : { rock: new Uint8Array(vertsX * vertsZ) }),
    ...(eroded && flatter ? { turned: new Uint8Array(vertsX * vertsZ) } : {}),
    widthM: terrain.cols * terrain.cellM,
    heightM: terrain.rows * terrain.cellM,
  };
  for (let iz = 0; iz < vertsZ; iz++) {
    for (let ix = 0; ix < vertsX; ix++) {
      readVertex(grid, terrain, seed, rockTop, ix, iz, eroded, benched);
    }
  }
  turnSquares(grid);
  return grid;
}

/**
 * Split each square of such a ground along its flatter diagonal, in place, and
 * of any other leave it (docs/map-visuals.md §4, the Ventfront Divide's clause;
 * #2449). A scarp is
 * 80 m wide and a square 31 m, so where a lip crosses the grid at an angle a
 * square has corners at its top and part way down its face. Split along the
 * lip, the two triangles draw it as one line; split across it, each square
 * folds the wrong way and the lip is a row of teeth, hundreds of metres deep on
 * a tall wall. A tie keeps the plain ground's split.
 */
function turnSquares({ vertsX, vertsZ, y, turned }: HeightGrid): void {
  if (turned === undefined) return;
  for (let iz = 0; iz < vertsZ - 1; iz++) {
    for (let ix = 0; ix < vertsX - 1; ix++) {
      const a = iz * vertsX + ix;
      const c = a + vertsX;
      turned[a] = Math.abs(y[a]! - y[c + 1]!) < Math.abs(y[a + 1]! - y[c]!) ? 1 : 0;
    }
  }
}

/** The ground mesh's triangles, two a square and six indices, each split the way the grid says. */
export function gridIndices({ vertsX, vertsZ, turned }: HeightGrid): Uint32Array {
  const indices = new Uint32Array((vertsX - 1) * (vertsZ - 1) * 6);
  let k = 0;
  for (let iz = 0; iz < vertsZ - 1; iz++) {
    for (let ix = 0; ix < vertsX - 1; ix++) {
      const a = iz * vertsX + ix;
      const b = a + 1;
      const c = a + vertsX;
      const d = c + 1;
      // a c b, b c d, or turned a c d, a d b.
      const turn = turned?.[a] === 1;
      indices[k++] = a;
      indices[k++] = c;
      indices[k++] = turn ? d : b;
      indices[k++] = turn ? a : b;
      indices[k++] = turn ? d : c;
      indices[k++] = turn ? b : d;
    }
  }
  return indices;
}

/**
 * A height each vertex has, `y` or `bare`, read at a point on the mesh's own two
 * triangles: what is drawn there, where a bilinear read of a steep square is
 * metres off it. Past the map's edge it reads the edge.
 */
export function onTriangles(
  { vertsX, vertsZ, stepM, turned }: HeightGrid,
  heights: Float32Array,
  x: number,
  z: number
): number {
  const gx = Math.min(vertsX - 1, Math.max(0, x / stepM));
  const gz = Math.min(vertsZ - 1, Math.max(0, z / stepM));
  const ix = Math.min(vertsX - 2, Math.floor(gx));
  const iz = Math.min(vertsZ - 2, Math.floor(gz));
  const u = gx - ix;
  const v = gz - iz;
  const a = iz * vertsX + ix;
  const ya = heights[a]!;
  const yb = heights[a + 1]!;
  const yc = heights[a + vertsX]!;
  const yd = heights[a + vertsX + 1]!;
  if (turned?.[a] === 1) {
    return u >= v ? ya + (yb - ya) * u + (yd - yb) * v : ya + (yd - yc) * u + (yc - ya) * v;
  }
  return u + v <= 1
    ? ya + (yb - ya) * u + (yc - ya) * v
    : yd + (yc - yd) * (1 - u) + (yb - yd) * (1 - v);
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
  eroded: boolean,
  benched: boolean
): void {
  const i = iz * grid.vertsX + ix;
  const xM = ix * grid.stepM;
  const yM = iz * grid.stepM;
  if (!eroded) {
    grid.y[i] = depthToWorldY(seabedDepthAtM(terrain, seed, rockTop, xM, yM));
    const floor = authoredFloorAtM(terrain, xM, yM);
    grid.floor[i] = floor;
    const rock = isRock(terrain, homeCellIndex(terrain, xM, yM));
    grid.bare![i] = depthToWorldY(rock ? rockTop : floor);
    grid.rock![i] = rock ? 1 : 0;
    return;
  }
  // The study's survey reads the drawn ground's own edges, so its ink lies
  // where the ground changes (docs/map-visuals.md §4, the study's clause).
  const drawn = erodedGroundAtM(terrain, rockTop, xM, yM);
  grid.y[i] = depthToWorldY(erodedDepthM(drawn, seed, rockTop, xM, yM, benched));
  grid.floor[i] = drawn.floorM;
  grid.bare![i] = depthToWorldY(drawn.stepM);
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
  eroded = false,
  benched = true
): { first: number; last: number } {
  const whole = eroded;
  const perCell = Math.round(terrain.cellM / grid.stepM);
  const ix0 = whole ? 0 : Math.max(0, (touched.col0 - 1) * perCell);
  const iz0 = whole ? 0 : Math.max(0, (touched.row0 - 1) * perCell);
  const ix1 = whole ? grid.vertsX - 1 : Math.min(grid.vertsX - 1, (touched.col1 + 2) * perCell);
  const iz1 = whole ? grid.vertsZ - 1 : Math.min(grid.vertsZ - 1, (touched.row1 + 2) * perCell);
  for (let iz = iz0; iz <= iz1; iz++) {
    for (let ix = ix0; ix <= ix1; ix++) {
      readVertex(grid, terrain, seed, rockTop, ix, iz, eroded, benched);
    }
  }
  turnSquares(grid);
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
