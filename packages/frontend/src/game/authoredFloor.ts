/**
 * The ground a map's author wrote, read between its cells: `perspectiveTerrain.ts`'s
 * floor without the render-only relief laid over it.
 *
 * A module of its own because the prop scatter reads it (environment.ts, a kelp
 * bed's level ground, #2366), and the backend's budget test reads the scatter
 * beside the maps: nothing here may reach the DOM, three.js or a texture.
 */

/**
 * The weight a cell centre's neighbour gets at fraction `t` of the way to it,
 * for everything upsampled from cells: the floor, and the relief parameters
 * over it. Linear, so the upsample is the bilinear one docs/map-visuals.md §4
 * rule 1 names. It was a smoothstep, whose zero slope at every centre made
 * each cell a flat tread and put its whole step in an S between two centres,
 * so an authored ramp or curve climbed as a staircase of 250 m terraces
 * (#1532). Either reaches one cell, which the partial rebuilds stand on.
 */
export const cellBlend = (t: number) => t;

/** What the authored floor is read from: a payload, or a grid held read-only. */
export interface FloorGrid {
  cols: number;
  rows: number;
  cellM: number;
  floor: readonly number[];
  ceiling: readonly number[];
}

export const isRock = (terrain: FloorGrid, index: number) =>
  terrain.ceiling[index]! > terrain.floor[index]!;

/** The cell whose centre is nearest a world position, clamped onto the map. */
export function homeCellIndex(terrain: FloorGrid, xM: number, yM: number): number {
  const { cols, rows, cellM } = terrain;
  const col = Math.min(cols - 1, Math.max(0, Math.round(xM / cellM - 0.5)));
  const row = Math.min(rows - 1, Math.max(0, Math.round(yM / cellM - 0.5)));
  return row * cols + col;
}

/**
 * The authored floor at a world position, smoothed between cell centres and
 * nothing else: `seabedDepthAtM` without the detail field — the ground the
 * author wrote, never the render-only noise laid over it. The overview's
 * raycast reads it (worldOverview.ts).
 *
 * Rock has no floor, so a rock neighbour stands in with an open floor rather
 * than its own: the home cell's where the home cell is open (exactly as the
 * heightfield does it), and otherwise the mean of the open cells among the
 * four. That second case is a vertex on a mesa's edge, and it feeds the
 * triangles of the open cell beside it — so it must carry that cell's floor,
 * or the plain would read as sloping up into a false scarp at the foot of
 * the wall. Wholly inside rock,
 * where no open fragment ever reads it, it is 0.
 */
export function authoredFloorAtM(terrain: FloorGrid, xM: number, yM: number): number {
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
