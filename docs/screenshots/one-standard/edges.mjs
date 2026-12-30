/**
 * The notice of a display that fails, where a reload would keep nothing: the ready room, and a lost
 * signal. Then a display that mends itself, and a launch from the campaign board after the display
 * failed under it.
 *
 *   node docs/screenshots/one-standard/edges.mjs <dir> [<url>]
 *
 * It freezes the match server on port 3000 for a few seconds, so that the signal is lost, and lets
 * it go on. Run it against servers of your own, and leave 90 s between two runs: the server holds a
 * dropped seat that long, and gives one address two matches.
 */
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const [out, url = 'http://localhost:5173/'] = process.argv.slice(2);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
const { chromium } = createRequire(import.meta.url)(`${root}/playwright/index.js`);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });

const open = async (path = '') => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto(url + path);
  return page;
};
/** Lose the context, and give it back able to draw a match or not. The next context asks as any does. */
const lose = (page, able) =>
  page.evaluate(async (able) => {
    const { prototype } = WebGL2RenderingContext;
    const real = prototype.getExtension;
    prototype.getExtension = function (name) {
      return name === 'EXT_color_buffer_float' && !able ? null : real.call(this, name);
    };
    const canvas = document.querySelector('.perspective-host canvas, .world-backdrop canvas');
    const context = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    context.loseContext();
    await new Promise((done) => setTimeout(done, 1200));
    context.restoreContext();
    await new Promise((done) => setTimeout(done, 400));
    prototype.getExtension = real;
  }, able);
const fail = (page) => lose(page, false);
const mend = (page) => lose(page, true);
const heading = (page, name) => page.getByRole('heading', { name });
const buttons = async (page) =>
  (await page.locator('.game-overlay button').allInnerTexts()).map((name) => name.toLowerCase());
const NOTICE = 'No light in the water';

try {
  // Before a match a dropped seat is let go at once, so the notice offers no reload.
  let page = await open('?map=ventfront-divide');
  await page.locator('.lobby-ready').waitFor({ timeout: 60_000 });
  await fail(page);
  await heading(page, NOTICE).waitFor();
  assert.deepEqual(await buttons(page), ['return to port']);
  const room = page.locator('.lobby');
  assert.equal(await room.evaluate((node) => getComputedStyle(node).visibility), 'hidden');
  await page.screenshot({ path: `${out}/ready-room.png` });
  await page.context().close();
  console.log('in the ready room: one way out, and the room put away under the notice');

  // In one, a lost signal has a notice of its own, and gives the place back.
  page = await open('?map=ventfront-divide');
  await page.locator('.lobby-ready').click({ timeout: 60_000 });
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 90_000 });
  await fail(page);
  await heading(page, NOTICE).waitFor();
  assert.deepEqual(await buttons(page), ['reload', 'return to port']);
  const [server] = execSync('lsof -ti :3000 -sTCP:LISTEN', { encoding: 'utf8' }).trim().split('\n');
  execSync(`kill -STOP ${server}`);
  try {
    await heading(page, 'Signal lost — re-acquiring').waitFor({ timeout: 30_000 });
    assert.equal(await heading(page, NOTICE).count(), 0);
    assert.equal(await page.evaluate(() => document.querySelector('.game-under').inert), true);
    await page.screenshot({ path: `${out}/lost-signal.png` });
  } finally {
    execSync(`kill -CONT ${server}`);
  }
  await heading(page, NOTICE).waitFor({ timeout: 30_000 });
  console.log('a lost signal takes the place of the notice, and gives it back');

  // A display that gets its graphics back whole needs no reload.
  await mend(page);
  await heading(page, NOTICE).waitFor({ state: 'detached', timeout: 30_000 });
  assert.equal(await page.evaluate(() => document.querySelector('.game-under').inert), false);
  await page.waitForFunction(() => window.__perspectiveProbe().high.on, null, { timeout: 30_000 });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/mended.png` });
  await page.context().close();
  console.log('the notice goes once the display can draw the match again');

  // The board is unlit, so a display can fail under it unsaid. The launch asks a context of its own.
  page = await open();
  await page.getByRole('button', { name: /^Campaign/ }).click();
  await page.waitForSelector('.world-backdrop canvas');
  await page.waitForTimeout(3000);
  await fail(page);
  assert.equal(await heading(page, NOTICE).count(), 0);
  await page.locator('.campaign-slot').first().click();
  await page.getByRole('button', { name: 'Descend' }).click();
  await page.waitForFunction(
    () => {
      const probe = window.__perspectiveProbe?.();
      return probe?.world?.sessionGround && probe.units > 0 && probe.high.on;
    },
    null,
    { timeout: 120_000 }
  );
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/after-board.png` });
  const { focus, distance } = await page.evaluate(() => window.__perspectiveProbe());
  await page.context().close();
  assert.deepEqual([focus.xM, focus.zM, distance], [2550, 2150, 2600], 'the prologue opens on its spawn');
  console.log('a launch after the display failed under the board is lit, and opens on the fleet');
} finally {
  await browser.close();
}
