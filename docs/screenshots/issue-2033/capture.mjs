/**
 * #2033's game frames: three of the Knights' re-valued hulls in a live match.
 *
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2033/capture.mjs <out-dir>
 *   ffmpeg -framerate 12 -i <out-dir>/clip/%03d.png -pix_fmt yuv420p <out-dir>/clip-home-to-hulls.mp4
 *
 * It is its own driver and not a run-game `--steps` module because drive.mjs
 * readies before a steps module runs, and the navy is chosen in the lobby:
 * this clicks the Hadron Knights' card first. Then it queues a Clarion, a
 * Herald and a Responsory on the Foundry's page (613 nodules cover the 510;
 * the Order's escort is two Clarions already), waits for all three to leave
 * the yard and shoots home, close and survey with the HUD on at
 * tools/render-stack/capture.mjs's distances, centred on the three new
 * hulls. A 95 m hull is about 60 px long at 1,800 m, too few to read a
 * finish, so a fourth camera, `hulls`, stands 450 m off them. The clip is
 * the camera dollied from home to that one, a screenshot a step, so a
 * software rasteriser's three frames a second do not set its pace.
 *
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed
 * browser, as run-game's drive does; readings.json says which rasteriser
 * drew. The before set is the same script with the base commit's eleven
 * models and albedo maps checked out over the tree. The buttons are Pixi, so
 * they are pixels on the 1440×900 viewport: the Foundry tab and three of its
 * card's buttons, read off a frame on 12 December 2026.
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
if (!OUT) throw new Error('usage: capture.mjs <out-dir>');
mkdirSync(`${OUT}/clip`, { recursive: true });

const FOUNDRY_TAB = [110, 704];
const BUTTONS = { clarion: [876, 817], herald: [1064, 817], responsory: [782, 866] };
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
await page.locator('.lobby-faction', { hasText: 'Hadron Knights' }).click();
await page.waitForSelector('.lobby-faction.mine:has-text("Hadron Knights")', { timeout: 5000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 20000 });
await page.waitForTimeout(6000);

const probe = () => page.evaluate(() => window.__perspectiveProbe());
const before = (await probe()).units;
await page.mouse.click(...FOUNDRY_TAB);
await page.waitForTimeout(800);
for (const at of Object.values(BUTTONS)) {
  await page.mouse.click(...at);
  await page.waitForTimeout(600);
}
await page.screenshot({ path: `${OUT}/queued.png` });

// The Foundry builds one hull at a time; the three take about two and a half
// minutes of match clock between them.
const deadline = Date.now() + 6 * 60_000;
let units = before;
while (units < before + 3 && Date.now() < deadline) {
  await page.waitForTimeout(5000);
  units = (await probe()).units;
}
if (units < before + 3) {
  await page.screenshot({ path: `${OUT}/stuck.png` });
  await browser.close();
  throw new Error(`only ${units - before} of 3 hulls left the yard`);
}
// The last hull clears the yard and the models finish decoding.
await page.waitForTimeout(12000);

// Where the three stand, off the lamp reading's own-unit rows. The Order's
// escort is two Clarions already, so the new one is the Clarion nearest the
// Herald and the Responsory, which leave the yard beside it.
const own = (await page.evaluate(() => window.__perspectiveLamps())).units;
const herald = own.find((u) => u.name === 'Herald');
const responsory = own.find((u) => u.name === 'Responsory');
if (!herald || !responsory) throw new Error(`own hulls: ${own.map((u) => u.name)}`);
const gap = (u) => Math.hypot(u.xM - herald.xM, u.zM - herald.zM);
const clarion = own.filter((u) => u.name === 'Clarion').sort((p, q) => gap(p) - gap(q))[0];
const built = [clarion, herald, responsory];
const centre = {
  x: built.reduce((sum, u) => sum + u.xM, 0) / 3,
  z: built.reduce((sum, u) => sum + u.zM, 0) / 3,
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
