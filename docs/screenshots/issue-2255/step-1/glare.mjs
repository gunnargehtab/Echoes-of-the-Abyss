/**
 * What still burns on a Knights hull with every lamp switched off, on a build of the game
 * rather than on the mock-up (#2255). ../glare.mjs is the count the target was chosen by.
 *
 *   git apply docs/screenshots/issue-2255/step-1/staging.patch    # on a branch that is never pushed
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2255/step-1/glare.mjs <out-dir> [Hull,Hull]
 *
 * The patch applies to `main` as it does to the branch. Its `?dark` puts out every lamp and beam
 * and clears the drifting life, since a jelly behind a hull is a lamp too. Turns round each of
 * the navy's 20 hulls at High, 110 m off, at six bearings from above (55°) and six from low
 * (24°), and counts the pixels over luma 200 of 255 in a 480 x 270 frame. Nothing there is lit
 * of itself, so what is counted is plate mirroring a light of the rig. A view burns at 12
 * pixels or more. A hull behind another is counted with it, and so is the flash of a gun: the
 * staged hulls fire now and then, so look at a view that burns before quoting it.
 *
 * About a second a view on a software rasteriser: four minutes for the navy, or name the hulls.
 * `HEADED=1 CHANNEL=msedge` counts on a desktop's GPU through an installed browser (gpu/run.sh,
 * `glare-before` and `glare-after`). Run it from the repository's root, wherever this file stands.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { decodeRgb } = await import(pathToFileURL(resolve('tools/hull-models/png.mjs')).href);
const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const NAVY = 'Hadron Knights';
const BEARINGS = [0, 60, 120, 180, 240, 300];
const PITCHES = [55, 24];
const BRIGHT = 200;
const BURNS = 12;

const [OUT, only = null] = process.argv.slice(2);
if (!OUT) throw new Error('usage: glare.mjs <out-dir> [Hull,Hull]');
mkdirSync(OUT, { recursive: true });

const browser = await playwright.chromium.launch({
  headless: process.env.HEADED !== '1',
  ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
});
const context = await browser.newContext({
  viewport: { width: 960, height: 540 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
await context.addInitScript(() =>
  window.localStorage.setItem(
    'echoes.settings',
    JSON.stringify({ version: 1, graphicsQuality: 'high', graphicsQualityChosen: true })
  )
);
const page = await context.newPage();
await page.goto('http://localhost:5173/?map=ventfront-divide&dark', {
  waitUntil: 'domcontentloaded',
});
await page.waitForSelector('.lobby', { timeout: 60000 });
await page.locator('.lobby-faction', { hasText: NAVY }).click();
// On fresh servers the page is still being bundled, and a busy machine answers late.
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 30000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 60000 });
await page.setViewportSize({ width: 480, height: 270 });
await page.evaluate(() => {
  const [world, ...over] = document.querySelectorAll('canvas');
  for (const canvas of over) canvas.style.visibility = 'hidden';
  for (const el of document.body.querySelectorAll('*'))
    if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
      el.style.visibility = 'hidden';
});

let units = [];
for (let i = 0; i < 300 && units.length < 20; i++) {
  await page.waitForTimeout(500);
  units = await page.evaluate(() => {
    const p = window.__perspectiveProbe?.();
    const settled = p && p.modelBacked >= p.units + p.structures - 1;
    return settled ? window.__perspectiveLamps().units : [];
  });
}
if (units.length < 20) throw new Error('twenty hulls wanted: is STAGE=roster set?');

let views = 0;
let burning = 0;
const seen = new Set();
for (const hull of units.sort((a, b) => a.zM - b.zM || a.xM - b.xM)) {
  if (seen.has(hull.name) || (only && !only.split(',').includes(hull.name))) continue;
  seen.add(hull.name);
  let hot = 0;
  let worst = 0;
  for (const pitch of PITCHES)
    for (const yaw of BEARINGS) {
      await page.evaluate(
        ([x, z, y, p, depth]) =>
          window.__perspectiveCamera(x, z, 110, { yawDeg: y, pitchDeg: p, focusDepthM: depth }),
        [hull.xM, hull.zM, yaw, pitch, hull.depthM]
      );
      await page.evaluate(
        () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      );
      const png = await page.screenshot();
      writeFileSync(`${OUT}/${hull.name}-${pitch}-${yaw}.png`, png);
      const { pixels } = decodeRgb(png);
      let bright = 0;
      for (let i = 0; i < pixels.length; i += 3)
        if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] > BRIGHT) bright++;
      if (bright >= BURNS) hot++;
      worst = Math.max(worst, bright);
      views++;
    }
  burning += hot;
  console.log(
    `${hull.name}: burns in ${hot} of ${BEARINGS.length * PITCHES.length} views, worst ${worst} px`
  );
}
console.log(`${burning} of ${views} views burn, over ${seen.size} hulls`);
await browser.close();
