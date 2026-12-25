// What a menu's glass costs a frame on a real GPU, as a steps module of the run-game
// driver: the match alone, then with the esc menu, Settings and Controls over it. The run
// is owed on #1637. Headed, with both dev servers up:
//   CROPS=<dir> VIEW_W=1920 VIEW_H=1080 SETTINGS_JSON='{"graphicsQuality":"high"}' \
//     node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
//     --faction 0 --out <dir> --steps docs/screenshots/menu-glass/gpu.mjs
// Then again at "low". The browser's own compositing draws the glass, which no timer query
// sees, so the reading is the paced time between frames. FRAMES shortens a trial.
import { writeFileSync } from 'node:fs';

const FRAMES = Number(process.env.FRAMES ?? 300);

export default async ({ page, shot }) => {
  const press = (name) => page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
  const rows = [];
  const read = async (name) => {
    await page.waitForTimeout(900);
    await page.evaluate((label) => window.__perspectiveStation(label), name);
    await page.waitForFunction(
      (frames) => window.__perspectiveProbe().stationFrames >= frames,
      FRAMES,
      { timeout: 60_000 }
    );
    const { avgFrameMs, worstFrameMs } = await page.evaluate(() => window.__perspectiveProbe());
    rows.push({ name, avgFrameMs, worstFrameMs });
    console.log(JSON.stringify(rows.at(-1)));
    await shot(name);
  };
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold?.holding);
  await read('match');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.esc-menu');
  await read('menu');
  await press('Settings');
  await read('settings');
  await press('Controls');
  await read('controls');
  const record = { settings: process.env.SETTINGS_JSON, rows };
  writeFileSync(`${process.env.CROPS}/menu.json`, `${JSON.stringify(record, null, 2)}\n`);
};
