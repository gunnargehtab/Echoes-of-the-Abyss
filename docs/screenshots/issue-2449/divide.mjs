/**
 * The Ventfront Divide's cameras, ways and hulls for `../issue-2368/reef/walls.mjs`,
 * the script that took the Labyrinth's walls:
 *
 *   PLAN=docs/screenshots/issue-2449/divide.mjs WAYS="cells worn" OUT_DIR=<dir> \
 *     node .claude/skills/run-game/scripts/drive.mjs \
 *     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2368/reef/walls.mjs
 *
 * `cells` is the ground as it was, on the cell edges, and `worn` as built. The page
 * switches between them, so a pair is one match, one camera and one tree.
 */

/** `[x, z, distance, yaw, pitch, focus]`. */
export const CAMS = {
  home: null,
  // From the gap between two bases, over a reef to a garden: what a match opens on.
  gap: [3000, 2000, 3000, -20, 25, 1500],
  // The north-west plateau's flank, and the rift beside it.
  flank: [1900, 2350, 800, 120, 20, 1000],
  // The west reef from over its north end, whose rim crosses the grid both ways.
  rim: [2800, 3000, 1100, -20, 32, 700],
  // The west reef's side over the vents, and the mouth of its tunnel.
  reef: [3050, 3750, 1100, -75, 14, 1500],
  // The north garden, from the level of its middle.
  garden: [4000, 2250, 900, 10, 12, 1100],
  // A base on its plateau, from over the trench.
  base: [1650, 1000, 900, 180, 14, 700],
  overview: [4000, 4000, 9000, 0, 50, 1500],
};

/** Where the opening hulls go, `[x, z, depth]`: over a rim, beside a face, and by a garden. */
export const PLACES = {
  fleet: {
    rim: [2230, 1500, 600],
    face: [2420, 1560, 900],
    foot: [2450, 1700, 1700],
    garden: [3640, 2000, 900],
  },
  times: { crowded: [3150, 3300, 1500] },
};

export const WAYS = { cells: { worn: false }, worn: { worn: true } };

/** The clip's way: over the gap, down past the reef's rim to its side, and along it over the vents. */
export const PATH = [
  [3600, 1900, 3200, -10, 28, 1400],
  [3100, 2500, 1900, -30, 24, 1200],
  [3000, 3050, 1200, -50, 20, 1100],
  [3080, 3450, 900, -70, 15, 1500],
  [3100, 4100, 800, -95, 12, 1300],
];
