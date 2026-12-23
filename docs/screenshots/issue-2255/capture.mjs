/**
 * #2255's target cameras: one Knights hull in a live match, at High, in a mock-up's finish.
 *
 *   git apply docs/screenshots/issue-2255/mockup.patch     # on a branch of its own, off 8607a9ff7
 *   node tools/hull-models/mock-looks.mjs                  # the finishes and the plates' relief
 *   node tools/hull-models/hulls/clarion-cut.mjs           # look 3's hull
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2255/capture.mjs <today|satin|edges|cut> <out-dir> [near low deep play]
 *
 * `edges` drew target-finish.png and `cut` drew target.png. The patch stands two Clarions where
 * the opening escort would be, one over the shelf at 380 m and one in open water at 1,200 m,
 * with six more hulls near the first for the play camera. Start the servers again between two
 * runs, so each gets a match of its own.
 *
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed browser.
 * Without it Chromium's software rasteriser draws, about 16 s a frame.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const HULL = process.env.HULL ?? 'Clarion';
const NAVY = 'Hadron Knights';
// Which of the two hulls (0 the shallower), metres of dolly, yaw, pitch, and the HUD.
const CAMERAS = {
  near: [0, 250, 0, 55, false],
  low: [0, 250, 38, 24, false],
  deep: [1, 250, 0, 55, false],
  play: [0, 1800, 0, 55, true],
};
const looks = JSON.parse(readFileSync(new URL('../../../.studio/looks.json', import.meta.url)));
const [look, OUT, ...asked] = process.argv.slice(2);
const wanted = asked.length ? asked : Object.keys(CAMERAS);
if (!(look in looks) || !OUT || wanted.some((name) => !(name in CAMERAS)))
  throw new Error(`usage: capture.mjs <${Object.keys(looks).join('|')}> <out-dir> [cameras]`);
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
await context.addInitScript(() =>
  window.localStorage.setItem(
    'echoes.settings',
    JSON.stringify({ version: 1, graphicsQuality: 'high', graphicsQualityChosen: true })
  )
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

const until = async (what, ask) => {
  for (let i = 0; i < 300; i++) {
    const answer = await ask();
    if (answer) return answer;
    await page.waitForTimeout(500);
  }
  throw new Error(`gave up waiting for ${what}`);
};
// Every model drawn, none still decoding. The Harvester under way may be on its sprite.
const models = () =>
  page.evaluate(() => {
    const p = window.__perspectiveProbe?.();
    const settled = p && p.modelBacked >= p.units + p.structures - 1;
    return p && p.units > 0 && settled && window.__mock.pending() === 0;
  });
// The plain models first: one still loading when the finish changes would land under the new
// finish's name, and a frame of look 3 would show look 2's hull.
await until('the plain models', models);
const { finish, glb = {} } = looks[look];
await page.evaluate(([f, g]) => window.__mock.dress(f, true, g), [finish, glb]);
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
await until('the dressed models', models);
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
  console.log(`${look} ${name}: ${HULL} at ${hulls[which].depthM} m`);
}
await browser.close();
if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exitCode = 1;
}
