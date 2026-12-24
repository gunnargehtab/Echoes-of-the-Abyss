/**
 * #2296's target cameras: the Consortium's hulls and yards in a live match, at High.
 *
 *   git apply docs/screenshots/issue-2296/mockup.patch     # on a branch of its own, off a59b48eed
 *   bash tools/hull-models/mock-build.sh                   # the sheet, the tables and the models
 *   .claude/skills/run-game/scripts/dev.sh start           # STAGE=roster for `yards` and `fleet`
 *   LOOK=3 node docs/screenshots/issue-2296/capture.mjs <out-dir> [near low side deep play yards fleet]
 *
 * `LOOK` is 0 for the hulls as they were and 1 to 3 for the looks offered. `near` in look 3 drew
 * target.png and `yards` target-yards.png. Without STAGE the patch stands a Freighter, a Harvester
 * and a Caisson where the opening escort would be, at 380 m and again at 1,200 m, with eight more
 * hulls near the first for the play camera. With STAGE=roster it stands all twenty hulls and all
 * eight yards. A server holds two matches from one address, so start it again after two runs.
 *
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed browser.
 * Without it Chromium's software rasteriser draws, about 16 s a frame.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const NAVY = 'Bathyarch Consortium';
// x, z, depth, metres of dolly, yaw, pitch, and the HUD.
const CAMERAS = {
  near: [[1000, 2236, 380, 250, 0, 55, false]],
  low: [[1000, 2236, 380, 250, 38, 24, false]],
  side: [[1000, 2236, 380, 250, 0, 18, false]],
  deep: [[2900, 2886, 1200, 250, 0, 55, false]],
  play: [[1150, 2236, 380, 1800, 0, 55, true]],
  yards: [[1425, 1200, 300, 900, 0, 55, false]],
  // Two hulls a place. The large ones push each other apart where the patch sets them down.
  fleet: [
    [1080, 2338],
    [1080, 2538],
    [1080, 2738],
    [1080, 2938],
    [1080, 3138],
    [1560, 2222],
    [1560, 2420],
    [1560, 2575],
    [1560, 2790],
    [1560, 3026],
    [1560, 3215],
  ].map(([x, z]) => [x, z, 380, 250, 0, 55, false]),
};
const [OUT, ...asked] = process.argv.slice(2);
const wanted = asked.length ? asked : ['near', 'low', 'side', 'deep', 'play'];
if (!OUT || wanted.some((name) => !(name in CAMERAS)))
  throw new Error('usage: capture.mjs <out-dir> [near low side deep play yards fleet]');
mkdirSync(OUT, { recursive: true });

const browser = await playwright.chromium.launch({
  headless: process.env.HEADED !== '1',
  ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
await context.addInitScript(
  (graphicsQuality) =>
    window.localStorage.setItem(
      'echoes.settings',
      JSON.stringify({ version: 1, graphicsQuality, graphicsQualityChosen: true })
    ),
  process.env.QUALITY ?? 'high'
);
const page = await context.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.lobby', { timeout: 60000 });
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 8000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 60000 });

// Every model drawn, none still decoding. The Harvester under way may be on its sprite.
const models = async () => {
  for (let i = 0; i < 480; i++) {
    const ready = await page.evaluate(() => {
      const p = window.__perspectiveProbe?.();
      return (
        p && p.units >= 12 && p.modelBacked >= p.units + p.structures - 1 && !p.programHold.holding
      );
    });
    if (ready) return;
    await page.waitForTimeout(500);
  }
  throw new Error('gave up waiting for the models: is mockup.patch applied?');
};
const frames = (n) =>
  page.evaluate(
    (count) =>
      new Promise((ok) => {
        const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
        step(count);
      }),
    n
  );

await models();
await page.evaluate((n) => window.__mockLook(n), Number(process.env.LOOK ?? 3));
await frames(2);
for (const name of wanted)
  for (const [i, [x, z, depth, distance, yaw, pitch, hud]] of CAMERAS[name].entries()) {
    await page.evaluate(
      ([a, b, d, yawDeg, pitchDeg, focusDepthM]) =>
        window.__perspectiveCamera(a, b, d, { yawDeg, pitchDeg, focusDepthM }),
      [x, z, distance, yaw, pitch, depth]
    );
    if (i === 0) await models();
    await page.evaluate((shown) => {
      const [world, ...over] = document.querySelectorAll('canvas');
      for (const canvas of over) canvas.style.visibility = shown ? '' : 'hidden';
      for (const el of document.body.querySelectorAll('*'))
        if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
          el.style.visibility = shown ? '' : 'hidden';
    }, hud);
    await frames(3);
    if (process.env.HEADED === '1') await page.waitForTimeout(700);
    const file = CAMERAS[name].length > 1 ? `${name}-${i + 1}` : name;
    await page.screenshot({ path: `${OUT}/${file}.png` });
    console.log(file);
  }
await browser.close();
if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exitCode = 1;
}
