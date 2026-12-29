/**
 * Two ships at the foot of a cliff, as the view lifted them and as it draws them now
 * (#2453), for `PLAN=` of docs/screenshots/issue-2368/reef/walls.mjs.
 *
 *   PLAN=docs/screenshots/issue-2453/ships.mjs FLEET=1 HUD=1 WAYS="lifted beside" \
 *     CAMS="corner corner-near" OUT_DIR=<dir> VIEW_W=1600 VIEW_H=900 \
 *     node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?map=ventfront-divide' \
 *       --out <dir> --steps docs/screenshots/issue-2368/reef/walls.mjs
 *
 * MAP=labyrinth takes the ships into the Kelp Labyrinth, for `?map=kelp-labyrinth` and
 * CAMS="corridor corridor-near"; SETTINGS_JSON='{"graphicsQuality":"low"}' takes Low. The
 * page switches between the two ways, so a pair is one match, one camera and one tree.
 */
const LABYRINTH = process.env.MAP === 'labyrinth';

/** `[x, z, distance, yaw, pitch, focus]`: each cliff whole, and its foot from near. */
export const CAMS = LABYRINTH
  ? {
      home: null,
      corridor: [3090, 2600, 900, 0, 14, 1300],
      'corridor-near': [3090, 2560, 380, 0, 14, 1720],
    }
  : {
      home: null,
      corner: [2110, 1812, 1250, 45, 16, 1850],
      'corner-near': [2130, 1832, 420, 45, 14, 2500],
      rift: [1310, 2812, 1250, 45, 14, 2350],
      'rift-near': [1340, 2840, 420, 45, 14, 2590],
    };

/**
 * Where the ships go, `[x, z, depth]`: into the strip of water a cliff is drawn over. A
 * place gives its ship a camera of its own under the same name (walls.mjs `sail`).
 */
export const PLACES = {
  fleet: LABYRINTH
    ? { 'corridor-ship': [3090, 2522, 1770], 'pocket-ship': [2980, 1728, 1770] }
    : { 'corner-ship': [2070, 1772, 2570], 'rift-ship': [1270, 2772, 2570] },
};

export const WAYS = { lifted: { lifted: true }, beside: { lifted: false } };
