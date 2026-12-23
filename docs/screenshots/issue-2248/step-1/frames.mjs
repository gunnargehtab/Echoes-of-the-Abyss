/**
 * #2248 step 1's frames: the Directorate's new finish, in a live match.
 *
 *   node docs/screenshots/issue-2248/step-1/frames.mjs fleet  <out-dir>   # Home, Close and Survey, HUD on
 *   node docs/screenshots/issue-2248/step-1/frames.mjs roster <out-dir>   # all fourteen hulls, four a frame
 *   node docs/screenshots/issue-2248/step-1/frames.mjs clip   <out-dir>   # numbered stills of a swing round two hulls
 *
 * `fleet` takes the game as it is. `roster` and `clip` want the fourteen hulls in the
 * water where the opening escort would be, on a branch that is never pushed:
 *
 *   git apply docs/screenshots/issue-2248/step-1/roster.patch
 *
 * Start the dev servers again between two runs, so each gets a match of its own.
 * `SIDE=1` takes the roster from low and side-on as well, where a shell's back mirrors the
 * light above it, and `STILLS=240` makes the clip smooth enough to judge a shimmer by.
 * `QUALITY=low` draws at Low. Reduced motion holds the sway, so two runs frame alike.
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed browser;
 * without it Chromium's software rasteriser draws, about 15 s a frame at High, and such
 * a frame is never offered for acceptance.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const [mode, OUT, ...asked] = process.argv.slice(2);
if (!['fleet', 'roster', 'clip'].includes(mode) || !OUT)
  throw new Error('usage: frames.mjs <fleet|roster|clip> <out-dir>');
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'high';
const size = mode === 'clip' ? { width: 1280, height: 720 } : { width: 1920, height: 1080 };

const browser = await playwright.chromium.launch({
  headless: process.env.HEADED !== '1',
  ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
});
const context = await browser.newContext({
  viewport: size,
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
await context.addInitScript(
  (graphicsQuality) =>
    window.localStorage.setItem(
      'echoes.settings',
      JSON.stringify({ version: 1, graphicsQuality, graphicsQualityChosen: true })
    ),
  quality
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

const aim = (x, z, distance, yawDeg, pitchDeg, focusDepthM) =>
  page.evaluate(
    ([a, b, d, yaw, pitch, depth]) =>
      window.__perspectiveCamera(a, b, d, { yawDeg: yaw, pitchDeg: pitch, focusDepthM: depth }),
    [x, z, distance, yawDeg, pitchDeg, focusDepthM]
  );
const drawn = (frames) =>
  page.evaluate(
    (n) =>
      new Promise((ok) => {
        const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    frames
  );
/** On a GPU three frames pass before a new view's light has settled, so a still waits longer. */
const settled = async () => {
  await drawn(3);
  if (process.env.HEADED === '1') await page.waitForTimeout(700);
};
/** The flat sprite stands in until a model decodes; one entity under way may still wear its own. */
const models = async (least) => {
  // A software rasteriser on a busy machine takes minutes over its first frames.
  const until = Date.now() + 240000;
  while (Date.now() < until) {
    const seen = await page.evaluate(() => {
      const p = window.__perspectiveProbe();
      const drawn = p.programHold.holding ? null : p.graphicsQuality.drawn;
      return { units: p.units, all: p.units + p.structures, backed: p.modelBacked, drawn };
    });
    if (seen.units >= least && seen.backed >= seen.all - 1 && seen.drawn === quality) return;
    await page.waitForTimeout(500);
  }
  throw new Error('gave up waiting for the models: is roster.patch applied?');
};
const hideHud = () =>
  page.evaluate(() => {
    const [world, ...over] = document.querySelectorAll('canvas');
    for (const canvas of over) canvas.style.visibility = 'hidden';
    for (const el of document.body.querySelectorAll('*'))
      if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
        el.style.visibility = 'hidden';
  });

if (mode === 'fleet') {
  await models(1);
  await page.waitForTimeout(1500);
  const own = await page.evaluate(() => window.__perspectiveLamps().units);
  const mid = (key) => own.reduce((sum, unit) => sum + unit[key], 0) / own.length;
  const readings = [];
  // tools/render-stack/capture.mjs's distances and pitches, from the fleet's middle.
  for (const [name, distance, pitch] of [
    ['home', 6000, 55],
    ['close', 1800, 55],
    ['survey', 18000, 88],
  ]) {
    await aim(mid('xM'), mid('zM'), distance, 0, pitch);
    await settled();
    await page.screenshot({ path: `${OUT}/${quality}-${name}.png` });
    const { drawCalls, triangles } = await page.evaluate(() => window.__perspectiveProbe());
    readings.push({ name, quality, drawCalls, triangles });
    console.log(name, drawCalls, 'calls', triangles, 'triangles');
  }
  writeFileSync(`${OUT}/${quality}-readings.json`, `${JSON.stringify(readings, null, 2)}\n`);
}
if (mode === 'roster') {
  await aim(1300, 2550, 900, 0, 55, 380);
  await models(14);
  await page.waitForTimeout(1200);
  await hideHud();
  const groups = [[1100, 2400], [1500, 2400], [1100, 2700], [1500, 2700]];
  // In the order asked: the Succentor in the fourth launches a Treble a few seconds in, and is
  // loud for it, so `4 1 2 3` takes it at rest.
  for (const i of asked.length ? asked.map((n) => n - 1) : groups.keys()) {
    const [x, z] = groups[i];
    await aim(x, z, 250, 0, 55, 380);
    await settled();
    await page.screenshot({ path: `${OUT}/${quality}-roster-${i + 1}.png` });
    console.log('roster', i + 1);
    if (process.env.SIDE !== '1') continue;
    await aim(x, z, 250, 0, 18, 380);
    await settled();
    await page.screenshot({ path: `${OUT}/${quality}-side-${i + 1}.png` });
  }
}
if (mode === 'clip') {
  await aim(1300, 2550, 900, 0, 55, 380);
  await models(14);
  await page.waitForTimeout(1200);
  await hideHud();
  // Round the Thurible and the Dredge, from off the quarter to off the bow, coming down.
  const STILLS = Number(process.env.STILLS ?? 48);
  for (let i = 0; i < STILLS; i++) {
    const t = i / (STILLS - 1);
    const ease = t * t * (3 - 2 * t);
    await aim(1100, 2660, 260 + 60 * ease, -35 + 75 * ease, 55 - 27 * ease, 380);
    await drawn(2);
    await page.screenshot({ path: `${OUT}/${String(i).padStart(3, '0')}.png` });
  }
  console.log(`${STILLS} stills: ffmpeg -framerate ${STILLS / 4} -i %03d.png -pix_fmt yuv420p swing.mp4`);
}
await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
