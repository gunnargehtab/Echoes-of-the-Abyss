/**
 * What a player sees of the change: Settings with no graphics row, a stored Low that draws the lit
 * world, and a display that cannot draw it, from the start and in the middle of a match.
 *
 *   node docs/screenshots/one-standard/refused.mjs <dir> [<url>]
 *
 * A display that cannot is this browser with `EXT_color_buffer_float` taken away. Prints what it
 * checks and fails where a check does not hold.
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

const store = (record) => localStorage.setItem('echoes.settings', JSON.stringify(record));
const cannotDraw = () => {
  const real = WebGL2RenderingContext.prototype.getExtension;
  WebGL2RenderingContext.prototype.getExtension = function (name) {
    return name === 'EXT_color_buffer_float' ? null : real.call(this, name);
  };
};
const open = async (init, record) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  });
  await context.addInitScript(init, record);
  return context.newPage();
};
const LOW = { version: 1, palette: 'deuteranopia', graphicsQuality: 'low', graphicsQualityChosen: true };
const refusal = (page) => page.getByRole('heading', { name: 'No light in the water' }).waitFor({ timeout: 60_000 });
/** The canvas the Rift is drawn on behind the campaign board. */
const rift = (page) => page.locator('.world-backdrop canvas');

try {
  // Settings: no row, and the rest of an old record kept.
  let page = await open(store, LOW);
  await page.goto(url);
  await page.getByRole('button', { name: /^Settings/ }).click();
  assert.doesNotMatch(await page.locator('.menu-screen').innerText(), /graphics/i);
  assert.equal(await page.getByRole('button', { name: 'Deuteranopia' }).count(), 1);
  await page.screenshot({ path: `${out}/settings.png` });
  await page.getByRole('checkbox', { name: /^Interface cues/ }).click();
  const kept = JSON.parse(await page.evaluate(() => localStorage.getItem('echoes.settings')));
  assert.equal(kept.palette, 'deuteranopia');
  assert.equal('graphicsQuality' in kept || 'graphicsQualityChosen' in kept, false);
  await page.context().close();
  console.log('Settings names no graphics quality, and a stored one is dropped');

  // That player's board has the Rift behind it, which is what the last check below misses.
  page = await open(store, LOW);
  await page.goto(url);
  await page.getByRole('button', { name: /^Campaign/ }).click();
  await rift(page).waitFor({ timeout: 60_000 });
  await page.context().close();
  console.log('the board stands before the Rift');

  // A match for that player is lit, and says so when its display comes back unable to draw it.
  page = await open(store, LOW);
  let heard = 0;
  let told = 0;
  page.on('websocket', (socket) => {
    socket.on('framereceived', () => heard++);
    socket.on('framesent', () => told++);
  });
  /** How many messages the keys for the whole army, up and down send the room. */
  const orders = async () => {
    const before = told;
    for (const key of ['0', 's', 'x']) await page.keyboard.press(key);
    await page.waitForTimeout(1000);
    return told - before;
  };
  const lose = async () => {
    await page.evaluate(cannotDraw);
    await page.evaluate(async () => {
      const gl = document.querySelector('.perspective-host canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
      gl.loseContext();
      await new Promise((done) => setTimeout(done, 1500));
      gl.restoreContext();
    });
    await refusal(page);
  };
  /** The room this tab holds a seat in, or null. */
  const room = () => page.evaluate(() => sessionStorage.getItem('echoes.reconnection')?.split(':')[0] ?? null);
  await page.goto(`${url}?map=ventfront-divide`);
  await page.locator('.lobby-ready').click({ timeout: 45_000 });
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 90_000 });
  assert.equal(await page.evaluate(() => window.__perspectiveProbe().high.on), true);
  console.log('a player with Low stored draws the lit world');
  const given = await orders();
  assert.ok(given > 0, 'the keys give orders in a match');
  /** The shape the HUD's canvas is cut to, which is none where no dialog stands over it. */
  const cut = () => page.evaluate(() => getComputedStyle(document.querySelector('.game-host')).clipPath);
  assert.equal(await cut(), 'none');
  await lose();
  await page.screenshot({ path: `${out}/mid-match.png` });
  assert.match(await cut(), /^path/, 'no word of the HUD prints through the notice');
  console.log('a context that comes back unable to draw it says so, and the HUD is cut to its outline');
  // The match goes on, and nothing under the notice answers: no Tab, no key.
  const before = heard;
  await page.waitForTimeout(5000);
  assert.ok(heard > before, 'the room goes on talking');
  const messages = heard - before;
  assert.equal(await orders(), 0, 'no order leaves from under the notice');
  for (let presses = 0; presses < 12; presses++) {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.querySelector('.game-under').contains(document.activeElement)), false);
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.esc-menu').count(), 0, 'and Escape opens no menu');
  console.log(`the match goes on, ${messages} messages in 5 s, and three keys that sent ${given} orders send none`);

  // Reload comes back to the same seat, on a page whose graphics are its own.
  const seat = await room();
  await page.getByRole('button', { name: 'Reload' }).click();
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 90_000 });
  assert.equal(await room(), seat, 'the same room');
  assert.equal(await page.evaluate(() => window.__perspectiveProbe().high.on), true);
  console.log('Reload comes back to the same match, lit');

  // Return to port names its cost before it is paid, and then lets the seat go.
  await lose();
  await page.getByRole('button', { name: 'Return to port' }).click();
  assert.equal(await room(), seat, 'one press gives nothing up');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Stay');
  await page.screenshot({ path: `${out}/armed.png` });
  await page.getByRole('button', { name: 'Abandon the water' }).click();
  await page.getByRole('button', { name: /^Campaign/ }).waitFor();
  assert.equal(await room(), null, 'and the second gives up the seat');
  await page.context().close();
  console.log('Return to port asks once more before it gives the seat up');

  // From the start: the message, and no seat asked for.
  page = await open(cannotDraw);
  const asked = [];
  page.on('request', (request) => /matchmake/.test(request.url()) && asked.push(request.url()));
  await page.goto(`${url}?map=ventfront-divide`);
  await refusal(page);
  await page.waitForTimeout(3000);
  assert.deepEqual(asked, [], 'no seat is asked for');
  await page.screenshot({ path: `${out}/start.png` });
  console.log('a display that cannot draw it is told so, and asks for no seat');

  // The board opens on its own, and a mission from it is refused as a match is.
  await page.getByRole('button', { name: 'Return to port' }).click();
  await page.getByRole('button', { name: /^Campaign/ }).click();
  await page.locator('.campaign-slot').first().click();
  await page.waitForTimeout(3000);
  assert.equal(await rift(page).count(), 0, 'no Rift behind the board');
  await page.getByRole('button', { name: 'Descend' }).click();
  await refusal(page);
  assert.deepEqual(asked, []);
  console.log('the board opens alone, and a mission from it is refused too');
} finally {
  await browser.close();
}
