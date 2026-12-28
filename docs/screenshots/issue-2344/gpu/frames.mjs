/**
 * The orders panel and both logs in the tutorial at High (#2344), as a player has them and each at its own pixels:
 *
 *   OUT_DIR=<dir> SCALE=2 VIEW_W=1920 VIEW_H=1400 SETTINGS_JSON='{"graphicsQuality":"high","uiScale":2}' \
 *     node .claude/skills/run-game/scripts/drive.mjs --channel msedge --entry tutorial \
 *     --out <dir> --steps docs/screenshots/issue-2344/gpu/frames.mjs
 *
 * 200 % needs a window 1,376 px tall (docs/ui-ux.md §11). SCALE is what the page must then draw at.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PANELS = ['objectives', 'contact-log', 'mission-log'];

export default async ({ page, shot }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, {
    timeout: 60_000,
  });
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold?.holding);
  // The mission log comes up with the mission's first line.
  await page.waitForSelector('.mission-log', { timeout: 60_000 });
  await page.waitForTimeout(3000);
  const read = await page.evaluate((panels) => {
    const box = (name) => {
      const { x, y, width, height } = document.querySelector(`.${name}`).getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    };
    return {
      scale: Number(document.querySelector('.game-root').style.getPropertyValue('--ui-scale') || 1),
      drawn: window.__perspectiveProbe().graphicsQuality.drawn,
      boxes: Object.fromEntries(panels.map((name) => [name, box(name)])),
    };
  }, PANELS);
  console.log(JSON.stringify(read));
  if (read.scale !== Number(process.env.SCALE ?? 1)) throw new Error(`drawn at ${read.scale}`);
  await shot('match');
  writeFileSync(join(process.env.OUT_DIR, 'boxes.json'), `${JSON.stringify(read)}\n`);
};
