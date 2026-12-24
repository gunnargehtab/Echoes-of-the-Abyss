/**
 * #2248's target cameras: one Directorate hull in a live match, at High.
 *
 *   git apply docs/screenshots/issue-2248/mockup.patch     # the mock-up's hulls, on a branch of its own
 *   node tools/hull-models/surfaces.mjs                    # its texture
 *   node tools/hull-models/hulls/thurible-lapped.mjs       # target.png, or thurible-finish.mjs for target-finish.png
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2248/capture.mjs <out-dir> [near low deep play side]
 *
 * The patch stands two of the hull where the opening escort would be, one over the
 * shelf at 380 m and one in open water at 1,200 m. Start the servers again between
 * two runs, so each gets a match of its own. `HULL=Lure` shoots another kind, for the
 * hulls that follow, once the match holds two of it. `QUALITY=low` draws at Low.
 * `side` is step 2's own camera, low and square abeam: what hangs off a hull shows there.
 *
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed browser.
 * Without it Chromium's software rasteriser draws, about 14 s a frame.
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

const HULL = process.env.HULL ?? 'Thurible';
// Which of the two hulls (0 the shallower), metres of dolly, yaw, pitch, and the HUD.
const CAMERAS = {
  near: [0, 250, 0, 55, false],
  low: [0, 250, 38, 24, false],
  deep: [1, 250, 0, 55, false],
  play: [0, 1800, 0, 55, true],
  side: [0, 250, 0, 18, false],
};
const [OUT, ...asked] = process.argv.slice(2);
const wanted = asked.length ? asked : Object.keys(CAMERAS);
if (!OUT || wanted.some((name) => !(name in CAMERAS)))
  throw new Error(`usage: capture.mjs <out-dir> [${Object.keys(CAMERAS).join(' ')}]`);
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
await page.locator('.lobby-faction', { hasText: 'Abyssal Directorate' }).click();
await page.waitForSelector('.lobby-faction.mine:has-text("Abyssal Directorate")', { timeout: 8000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 30000 });

const until = async (what, ask) => {
  for (let i = 0; i < 120; i++) {
    const answer = await ask();
    if (answer) return answer;
    await page.waitForTimeout(500);
  }
  throw new Error(`gave up waiting for ${what}`);
};
const hulls = await until(`two of the ${HULL}`, async () => {
  const own = await page.evaluate(() => window.__perspectiveLamps?.()?.units ?? []);
  const found = own.filter((u) => u.name === HULL).sort((a, b) => a.depthM - b.depthM);
  return found.length >= 2 && found;
});
const aim = (hull, distance, yawDeg, pitchDeg) =>
  page.evaluate(
    ([x, z, d, yaw, pitch, depth]) =>
      window.__perspectiveCamera(x, z, d, { yawDeg: yaw, pitchDeg: pitch, focusDepthM: depth }),
    [hull.xM, hull.zM, distance, yawDeg, pitchDeg, hull.depthM]
  );
await aim(hulls[0], 250, 0, 55);
// The flat sprite stands in until a model decodes, and a frame of it is no evidence.
// The Harvester under way is the one entity that may still be on its sprite.
await until('the models', () =>
  page.evaluate(() => {
    const p = window.__perspectiveProbe();
    return p.modelBacked >= p.units + p.structures - 1;
  })
);
await page.waitForTimeout(1500);

for (const name of wanted) {
  const [which, distance, yaw, pitch, hud] = CAMERAS[name];
  await page.evaluate((shown) => {
    const [world, ...over] = document.querySelectorAll('canvas');
    for (const canvas of over) canvas.style.visibility = shown ? '' : 'hidden';
    for (const el of document.body.querySelectorAll('*'))
      if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
        el.style.visibility = shown ? '' : 'hidden';
  }, hud);
  await aim(hulls[which], distance, yaw, pitch);
  await page.evaluate(
    () =>
      new Promise((ok) => {
        const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
        step(3);
      })
  );
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${name}: ${HULL} at ${hulls[which].depthM} m`);
}
await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
