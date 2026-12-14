/**
 * #2033's game frames for the Commune Corvette: two in a live match.
 *
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2033/capture-corvette.mjs <out-dir>
 *   ffmpeg -framerate 12 -i <out-dir>/clip/%03d.png -pix_fmt yuv420p <out-dir>/clip-home-to-hulls.mp4
 *
 * capture.mjs's driver with the Commune's card and one button: it queues two
 * Corvettes on the Foundry's page (600 nodules cover the 240; the Commune
 * opens with none), waits for both to leave the yard and shoots home, close
 * and survey with the HUD on at tools/render-stack/capture.mjs's distances,
 * centred on the pair, then `hulls` from 450 m, where a seed is a few pixels
 * across. The clip is the camera dollied from home to that one.
 *
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU; readings.json says
 * which rasteriser drew. The before set is the same script with the base
 * commit's corvette-pelagia.glb and corvette-albedo.png checked out over the
 * tree. The buttons are Pixi, so they are pixels on the 1440×900 viewport,
 * read off a frame on 13 December 2026.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
// A desktop may hold playwright-core alone, as run-game's drive.mjs allows.
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}
const { chromium } = playwright;

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: capture-corvette.mjs <out-dir>');
mkdirSync(`${OUT}/clip`, { recursive: true });

const FOUNDRY_TAB = [110, 704];
const CORVETTE = [876, 769];
const WANTED = 2;
const CAMERAS = [
  ['home', 6000, 55],
  ['close', 1800, 55],
  ['survey', 18000, 88],
  ['hulls', 450, 55],
];

const browser = await chromium.launch({
  headless: process.env.HEADED !== '1',
  ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
const page = await context.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.lobby', { timeout: 45000 });
await page.locator('.lobby-faction', { hasText: 'Pelagia Commune' }).click();
await page.waitForSelector('.lobby-faction.mine:has-text("Pelagia Commune")', { timeout: 5000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 20000 });
await page.waitForTimeout(6000);

const probe = () => page.evaluate(() => window.__perspectiveProbe());
const corvettes = async () =>
  (await page.evaluate(() => window.__perspectiveLamps())).units.filter(
    (u) => u.name === 'Corvette'
  );
await page.mouse.click(...FOUNDRY_TAB);
await page.waitForTimeout(800);
for (let i = 0; i < WANTED; i++) {
  await page.mouse.click(...CORVETTE);
  await page.waitForTimeout(600);
}
await page.screenshot({ path: `${OUT}/queued.png` });

// The Foundry builds one hull at a time.
const deadline = Date.now() + 6 * 60_000;
let built = await corvettes();
while (built.length < WANTED && Date.now() < deadline) {
  await page.waitForTimeout(5000);
  built = await corvettes();
}
if (built.length < WANTED) {
  await page.screenshot({ path: `${OUT}/stuck.png` });
  await browser.close();
  throw new Error(`only ${built.length} of ${WANTED} Corvettes left the yard`);
}
// The last hull clears the yard and the models finish decoding.
await page.waitForTimeout(12000);
built = await corvettes();

const centre = {
  x: built.reduce((sum, u) => sum + u.xM, 0) / built.length,
  z: built.reduce((sum, u) => sum + u.zM, 0) / built.length,
};
const aim = (distance, pitchDeg) =>
  page.evaluate(
    ({ centre, distance, pitchDeg }) =>
      window.__perspectiveCamera(centre.x, centre.z, distance, {
        yawDeg: 0,
        pitchDeg,
        focusDepthM: null,
      }),
    { centre, distance, pitchDeg }
  );

const readings = {
  renderer: null,
  centre,
  built: built.map(({ name, xM, zM, depthM, sig }) => ({ name, xM, zM, depthM, sig })),
  cameras: {},
  errors,
};
for (const [name, distance, pitchDeg] of CAMERAS) {
  await aim(distance, pitchDeg);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  const p = await probe();
  readings.cameras[name] = { distance, pitchDeg, units: p.units, modelBacked: p.modelBacked };
  readings.renderer = p.gpuTimer;
}

// The clip: home to the hulls in 36 steps, eased so it starts and stops slowly.
const STEPS = 36;
for (let i = 0; i <= STEPS; i++) {
  const t = i / STEPS;
  const e = t * t * (3 - 2 * t);
  await aim(6000 + (450 - 6000) * e, 55);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/clip/${String(i).padStart(3, '0')}.png` });
}

writeFileSync(`${OUT}/readings.json`, `${JSON.stringify(readings, null, 2)}\n`);
console.log(JSON.stringify(readings, null, 2));
await browser.close();
if (errors.length) process.exitCode = 1;
