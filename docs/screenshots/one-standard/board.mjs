/**
 * The player's own road through the Rift: the campaign board, a mission opened from it, and the board
 * after the return, the world alone in each.
 *
 *   node docs/screenshots/one-standard/board.mjs <dir> [<url>]
 *
 * The board is the unlit chart and the mission is lit, so a pair holds both.
 */
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [out, url = 'http://localhost:5173/'] = process.argv.slice(2);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
const { chromium } = createRequire(import.meta.url)(`${root}/playwright/index.js`);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' });
const page = await context.newPage();
const readings = {};

const shoot = async (name) => {
  await page.evaluate(() => window.__perspectiveParticles(false));
  const bare = await page.addStyleTag({
    content:
      '.menu-screen, .game-under > *:not(.perspective-host), .travel-bar { visibility: hidden !important }',
  });
  await page.evaluate(() => window.__perspectiveStation('held'));
  await page.waitForFunction(
    () => {
      const { stationFrames, programHold } = window.__perspectiveProbe();
      return stationFrames >= 4 && !programHold.holding;
    },
    null,
    { timeout: 60_000, polling: 100 }
  );
  const { drawCalls, triangles, passes } = await page.evaluate(() => window.__perspectiveProbe());
  readings[name] = { drawCalls, triangles, passes };
  await page.screenshot({ path: `${out}/${name}.png` });
  await bare.evaluate((node) => node.remove());
};
/** The chart is whole: the overview drawn, no mission's ground on it and no region still baking. */
const chart = async (timeout = 60_000) => {
  const whole = () => {
    const world = window.__perspectiveProbe?.()?.world;
    return world?.overviewDrawn && !world.sessionGround && world.detailPending === 0;
  };
  await page.waitForFunction(whole, null, { timeout, polling: 200 });
  await page.waitForTimeout(3000);
  await page.waitForFunction(whole, null, { timeout, polling: 200 });
};

try {
  await page.goto(url);
  await page.getByRole('button', { name: /^Campaign/ }).click();
  await chart();
  await shoot('board');
  await page.locator('.campaign-slot').first().click();
  await page.getByRole('button', { name: 'Descend' }).click();
  await page.waitForFunction(() => window.__perspectiveProbe?.()?.modelBacked > 0, null, { timeout: 60_000 });
  await page.waitForTimeout(6000);
  await shoot('mission');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Return to port/ }).click();
  await page.getByRole('button', { name: /Abandon the water/ }).click();
  await chart(240_000);
  await shoot('returned');
  writeFileSync(`${out}/readings.json`, JSON.stringify(readings, null, 1));
} finally {
  await browser.close();
}
