/**
 * Where something in the water is drawn when a wall is drawn over it
 * (docs/art-direction.md, "Camera & Projection"; #2453).
 *
 * The ground is drawn smooth between the cells, so a wall is drawn partly over
 * the open water at its foot: up to its cell's middle on a plain ground, and as
 * far as a worn edge bows. The simulation keeps a hull in that water, and the
 * view used to lift it to the ground drawn there, onto a cliff's top at worst.
 * It is drawn beside the wall instead, at its own depth: slid the way the wall
 * falls, as far as the first water the drawn ground leaves clear. So is one that is
 * in the rock itself, until it is raised out or has sailed out: where a mission closes
 * rock over it, as Sorrowgate's arch (risingRock.ts) and a stage of Face Six do, or,
 * seldom, a vent's blast has thrown it.
 *
 * A place, a depth and the public ground decide it, and nothing else does, so
 * every reader of it agrees: a hull, its ring, a shot at it. Water the ground
 * leaves clear is drawn where it is, and so is a place this has brought to it.
 * The price is paid in rock: a hull that sails across the middle of it changes
 * sides at a stroke.
 * Render-only, like the slope it answers: no order, route or range reads it.
 */
import { onTriangles, type HeightGrid } from './perspectiveTerrain.ts';

/**
 * SPEC — docs/art-direction.md, "A hull beside a wall is drawn beside it", accepted as
 * built on 28 December 2026 (#2453). The steps and the rings are how it is worked out,
 * and TUNABLE. Metres in plan, but where it says as drawn.
 */
export const BESIDE_WALL = {
  /**
   * How far over a keel the ground may be drawn before its hull is moved, metres as
   * drawn. Under 4 the clear water of a corridor one cell wide is too thin a line to
   * find at every place along it, and a hull there hops.
   */
  OVER_M: 5,
  /**
   * How far it may be moved for each metre as drawn past that. On a gentle slope, or
   * just under the lip of a level top, clear water can be a hundred metres off for a
   * lift of a few: a hull that climbs or dives there is slid out by the way, where it
   * would be thrown there at a stroke.
   */
  PER_M: 20,
  /** The steps it is moved in, and the longest way it may go. */
  STEP_M: 12,
  REACH_M: 240,
  /**
   * How far off the ground is read for the way it falls, each ring counting by the
   * inverse square of its radius. The near one says which wall of a corridor a place
   * lies under. Under the top of a worn wall, whose edge bows out over the water, it
   * finds level ground all round, and there the far one says the way.
   */
  RINGS_M: [40, 150],
  BEARINGS: 8,
} as const;

/** The rings' points about a place: the way to each, and how much it counts. */
const ROUND = BESIDE_WALL.RINGS_M.flatMap((radiusM) =>
  Array.from({ length: BESIDE_WALL.BEARINGS }, (_, i) => {
    const angle = (i / BESIDE_WALL.BEARINGS) * Math.PI * 2;
    const [x, y] = [Math.cos(angle) * radiusM, Math.sin(angle) * radiusM];
    return { x, y, count: 1 / radiusM ** 3 };
  })
);

/** How high rock stands at a place in its own cell, on a plain ground: its top, up to the edge. */
function rockAt({ bare, rock, vertsX, vertsZ, stepM }: HeightGrid, x: number, y: number): number {
  const ix = Math.min(vertsX - 2, Math.floor(x / stepM));
  const iz = Math.min(vertsZ - 2, Math.floor(y / stepM));
  const square = iz * vertsX + ix;
  return rock?.[square] === 1 ? bare![square]! : -Infinity;
}

/** Move `at` out from under a wall drawn over it, in place. `worldY` is its own height in the view. */
export function standBesideWall(
  grid: HeightGrid,
  at: { x: number; y: number },
  worldY: number
): void {
  const { bare, widthM, heightM } = grid;
  if (bare === undefined) return;
  const { OVER_M, PER_M, STEP_M, REACH_M } = BESIDE_WALL;
  const drawnOver = (x: number, y: number) => onTriangles(grid, bare, x, y) - worldY;
  // Out of a rock's own cell too, whose side is drawn inside it: the view would stand a
  // hull there on its top, and hold the camera that follows one up there.
  const overAt = (x: number, y: number) => Math.max(drawnOver(x, y), rockAt(grid, x, y) - worldY);
  let { x, y } = at;
  let left = Math.min(REACH_M, (overAt(x, y) - OVER_M) * PER_M);
  while (left > 0.1) {
    // Away from what stands over this depth round here. Read anew at each step, so that
    // the way bends with a corner instead of missing the water beside it.
    let [awayX, awayY] = [0, 0];
    for (const round of ROUND) {
      const over = Math.max(0, drawnOver(x + round.x, y + round.y));
      awayX -= over * round.x * round.count;
      awayY -= over * round.y * round.count;
    }
    const length = Math.hypot(awayX, awayY);
    // Level ground all round, but for rounding.
    if (length < 1e-9) break;
    const step = Math.min(STEP_M, left);
    // Along the map's edge rather than off it.
    const stepX = Math.min(widthM, Math.max(0, x + (awayX / length) * step)) - x;
    const stepY = Math.min(heightM, Math.max(0, y + (awayY / length) * step)) - y;
    if (overAt(x + stepX, y + stepY) <= OVER_M) {
      // The edge of that water, to a tenth of a metre.
      let [under, out] = [0, 1];
      while ((out - under) * step > 0.1) {
        const middle = (under + out) / 2;
        if (overAt(x + stepX * middle, y + stepY * middle) <= OVER_M) out = middle;
        else under = middle;
      }
      x += stepX * out;
      y += stepY * out;
      break;
    }
    x += stepX;
    y += stepY;
    left -= step;
  }
  at.x = x;
  at.y = y;
}
