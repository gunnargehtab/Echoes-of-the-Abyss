/**
 * The campaign board's chart close to a vent chimney, with its steam and the marine snow drawn and
 * every other mote hidden. The view turns the snow back on each frame.
 *
 *   node docs/screenshots/one-standard/steam.mjs <dir> [<url>]
 *
 * Reduced motion holds both their clocks, so two takes of one tree are the same picture.
 */
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const [out, url = 'http://localhost:5173/'] = process.argv.slice(2);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
const { chromium } = createRequire(import.meta.url)(`${root}/playwright/index.js`);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });

try {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' });
  // three hands every scene it makes to the devtools hook, which is how the steam is told from the rest.
  await context.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.scenes = [];
    window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => detail?.isScene && window.scenes.push(detail));
    window.clouds = () => {
      const found = [];
      for (const scene of window.scenes) scene.traverse((node) => node.isPoints && found.push(node));
      return found;
    };
  });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole('button', { name: /^Campaign/ }).click();
  await page.waitForFunction(
    () => {
      const world = window.__perspectiveProbe?.()?.world;
      return world?.overviewDrawn && !world.sessionGround && world.detailPending === 0;
    },
    null,
    { timeout: 90_000, polling: 200 }
  );
  await page.waitForTimeout(2000);
  const [x, z] = await page.evaluate(() => {
    const steam = window.clouds().find((cloud) => cloud.name === 'vent_plumes');
    steam.updateWorldMatrix(true, false);
    const { array } = steam.geometry.attributes.position;
    const m = steam.matrixWorld.elements;
    const hide = () => {
      for (const cloud of window.clouds()) if (cloud.name !== 'vent_plumes') cloud.visible = false;
      requestAnimationFrame(hide);
    };
    hide();
    const at = (row) => m[row] * array[0] + m[row + 4] * array[1] + m[row + 8] * array[2] + m[row + 12];
    return [at(0), at(2)];
  });
  await page.addStyleTag({ content: '.menu-screen, .travel-bar { visibility: hidden !important }' });
  for (const [name, metres, pitchDeg] of [['near', 260, 12], ['over', 700, 40]]) {
    await page.evaluate(
      ([x, z, metres, pitchDeg]) => window.__perspectiveCamera(x, z, metres, { yawDeg: 20, pitchDeg }),
      [x, z, metres, pitchDeg]
    );
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${out}/${name}.png` });
  }
} finally {
  await browser.close();
}
