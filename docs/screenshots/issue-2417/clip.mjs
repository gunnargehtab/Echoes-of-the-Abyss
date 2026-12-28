/**
 * The camera from over the Kelp Labyrinth's south wall down into a corridor, as
 * stills `ffmpeg` joins: a software rasteriser is too slow to film (#2417).
 *
 *   OUT_DIR=<dir> VIEW_W=960 VIEW_H=540 node .claude/skills/run-game/scripts/drive.mjs \
 *     --url 'http://localhost:5173/?map=kelp-labyrinth' --out <dir> \
 *     --steps docs/screenshots/issue-2417/clip.mjs
 *
 * PLAN=<file> takes another map's way, as reef/walls.mjs does (#2449).
 */
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const STILLS = 60;
const PLAN = process.env.PLAN;
const plan = PLAN === undefined ? {} : await import(pathToFileURL(resolve(PLAN)).href);
/** `[x, z, distance, yaw, pitch, focus]`, #2368's own way through the walls (reef/walls.mjs `PATH`). */
const PATH = plan.PATH ?? [
  [4000, 3400, 2600, 0, 28, 1500],
  [3000, 3000, 1500, 30, 22, 1400],
  [2750, 2900, 700, 45, 12, 1500],
  [2500, 2550, 700, 45, 9, 1150],
];

export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, {
    timeout: 60000,
  });
  await page.waitForTimeout(4000);
  await page.evaluate(() => {
    document.querySelector('canvas').setAttribute('data-world', '');
    const style = document.createElement('style');
    style.textContent =
      'body *{visibility:hidden!important}[data-world]{visibility:visible!important}';
    document.head.append(style);
  });
  for (let k = 0; k < STILLS; k++) {
    const t = k / (STILLS - 1);
    const u = Math.min(PATH.length - 1.0001, t * t * (3 - 2 * t) * (PATH.length - 1));
    const [i, f] = [Math.floor(u), u % 1];
    const [x, z, d, yawDeg, pitchDeg, focusDepthM] = PATH[i].map(
      (v, j) => v + (PATH[i + 1][j] - v) * f
    );
    await page.evaluate(
      ([x, z, d, at]) => window.__perspectiveCamera(x, z, d, at),
      [x, z, d, { yawDeg, pitchDeg, focusDepthM }]
    );
    await page.waitForTimeout(150);
    await page.screenshot({
      path: join(process.env.OUT_DIR, `clip-${String(k).padStart(3, '0')}.jpg`),
      type: 'jpeg',
      quality: 92,
    });
  }
};
