/**
 * #2280's target cameras: the Commune's hulls and yards in a live match, at High, in look 2.
 *
 *   git apply docs/screenshots/issue-2280/mockup.patch     # on a branch of its own, off 871fc2e33
 *   node tools/hull-models/mock-sheets.mjs                 # the look's two sheets
 *   grep -l -- "-pelagia.glb'" tools/hull-models/{hulls,structures}/*.mjs | xargs -n1 node
 *   .claude/skills/run-game/scripts/dev.sh start           # STAGE=roster for `yards` and `fleet`
 *   node docs/screenshots/issue-2280/capture.mjs <out-dir> [near low side deep play yards fleet]
 *
 * `near` drew target.png and `yards` target-yards.png. Without STAGE the patch stands two
 * Corvettes where the opening escort would be, one over the shelf at 380 m and one in open water
 * at 1,200 m, with six more hulls near the first for the play camera. With STAGE=roster it stands
 * all twenty hulls and all eight yards. The client half of the patch left out, the same cameras
 * show the hulls as they were. Start the servers again between two runs, so each gets a match of
 * its own.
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

const HULL = 'Corvette';
const NAVY = 'Pelagia Commune';
// Of a hull: which of the two (0 the shallower), metres of dolly, yaw, pitch, and the HUD.
const OF_HULL = {
  near: [0, 250, 0, 55, false],
  low: [0, 250, 38, 24, false],
  side: [0, 250, 0, 18, false],
  deep: [1, 250, 0, 55, false],
  play: [0, 1800, 0, 55, true],
};
// Of a place: x, z, depth and metres of dolly.
const OF_PLACE = {
  yards: [[1425, 1200, 300, 900]],
  fleet: [
    [1100, 2400, 380, 250],
    [1500, 2400, 380, 250],
    [1100, 2700, 380, 250],
    [1500, 2700, 380, 250],
    [1100, 3000, 380, 250],
  ],
};
const [OUT, ...asked] = process.argv.slice(2);
const wanted = asked.length ? asked : Object.keys(OF_HULL);
if (!OUT || wanted.some((name) => !(name in OF_HULL || name in OF_PLACE)))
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

// Every model drawn, none still decoding. The Harvester under way may be on its sprite.
const models = async () => {
  for (let i = 0; i < 480; i++) {
    const ready = await page.evaluate(() => {
      const p = window.__perspectiveProbe?.();
      return (
        p && p.units >= 8 && p.modelBacked >= p.units + p.structures - 1 && !p.programHold.holding
      );
    });
    if (ready) return;
    await page.waitForTimeout(500);
  }
  throw new Error('gave up waiting for the models: is mockup.patch applied?');
};
const aim = (x, z, distance, yawDeg, pitchDeg, depth) =>
  page.evaluate(
    ([a, b, d, yaw, pitch, focusDepthM]) =>
      window.__perspectiveCamera(a, b, d, { yawDeg: yaw, pitchDeg: pitch, focusDepthM }),
    [x, z, distance, yawDeg, pitchDeg, depth]
  );
const still = async (file, hud) => {
  await page.evaluate((shown) => {
    const [world, ...over] = document.querySelectorAll('canvas');
    for (const canvas of over) canvas.style.visibility = shown ? '' : 'hidden';
    for (const el of document.body.querySelectorAll('*'))
      if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
        el.style.visibility = shown ? '' : 'hidden';
  }, hud);
  await page.evaluate(
    () =>
      new Promise((ok) => {
        const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
        step(3);
      })
  );
  if (process.env.HEADED === '1') await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${file}.png` });
  console.log(file);
};

await models();
for (const name of wanted) {
  if (name in OF_PLACE) {
    for (const [i, [x, z, depth, distance]] of OF_PLACE[name].entries()) {
      await aim(x, z, distance, 0, 55, depth);
      if (i === 0) await models();
      await still(OF_PLACE[name].length > 1 ? `${name}-${i + 1}` : name, false);
    }
    continue;
  }
  const [which, distance, yaw, pitch, hud] = OF_HULL[name];
  const hulls = (await page.evaluate(() => window.__perspectiveLamps().units))
    .filter((unit) => unit.name === HULL)
    .sort((a, b) => a.depthM - b.depthM);
  if (hulls.length < 2)
    throw new Error(`two of the ${HULL} wanted: start the servers without STAGE`);
  const { xM, zM, depthM } = hulls[which];
  await aim(xM, zM, distance, yaw, pitch, depthM);
  await models();
  await still(name, hud);
}
await browser.close();
if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exitCode = 1;
}
