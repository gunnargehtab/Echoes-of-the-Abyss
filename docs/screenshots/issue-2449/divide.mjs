/**
 * The Ventfront Divide's cameras, ways and hulls for `../issue-2368/reef/walls.mjs`,
 * the script that took the Labyrinth's walls:
 *
 *   PLAN=docs/screenshots/issue-2449/divide.mjs WAYS="cells worn" OUT_DIR=<dir> \
 *     node .claude/skills/run-game/scripts/drive.mjs \
 *     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2368/reef/walls.mjs
 *
 * `cells` is the ground as it was, on the cell edges, and `worn` as built. `oneway` is
 * the worn ground with every square of its mesh split the same way, which is what drew
 * the teeth. `dark` is as built with nothing at the foot of the cliffs (#2455). The page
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
  // The west reef's side, from over the vents that light it.
  reef: [2980, 3350, 1200, 70, 12, 1500],
  // The north garden, from the level of its middle.
  garden: [4000, 2250, 900, 10, 12, 1100],
  // A base on its plateau, from over the trench.
  base: [1650, 1000, 900, 180, 14, 700],
  // What lights them (#2455): as near a lit face as a ring lies, the vents there, and the coral.
  face: [3120, 3400, 170, 60, 22, 1500],
  stacks: [3040, 3480, 520, 70, 18, 2450],
  colony: [2266, 1592, 300, 60, 20, 2550],
  overview: [4000, 4000, 9000, 0, 50, 1500],
};

/**
 * Where the opening hulls go, `[x, z, depth]`: before a cliff the vents light, one the coral does, and on a rim.
 * For the timings, the cell by a cliff that the most lights reach: 10 of them.
 */
export const PLACES = {
  fleet: {
    rift: [3120, 3400, 1500],
    gap: [2420, 1620, 1400],
    rim: [2230, 1500, 600],
    foot: [3100, 3150, 1700],
  },
  times: { crowded: [1440, 2970, 1500] },
};

export const WAYS = {
  cells: { worn: false },
  oneway: { worn: true, oneWay: true },
  dark: { worn: true, reef: { STEP_M: 1e9 } },
  worn: { worn: true },
};

/** The clip's way: over the gap, past the garden, round to the plateau's flank and along it to the vents. */
export const PATH = [
  [3000, 2000, 3000, -20, 25, 1500],
  [3300, 2100, 2000, 15, 22, 1300],
  [2500, 2300, 1500, 70, 20, 1200],
  [1950, 2350, 850, 110, 18, 1100],
  [1500, 2750, 900, 95, 14, 1400],
];
