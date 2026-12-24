/**
 * #2280 step 1's frames: the Commune's growth zones, in a live match.
 *
 *   node docs/screenshots/issue-2280/step-1/frames.mjs target <out-dir>   # the target's five cameras
 *   node docs/screenshots/issue-2280/step-1/frames.mjs roster <out-dir>   # all twenty hulls, four a frame
 *   node docs/screenshots/issue-2280/step-1/frames.mjs yards  <out-dir>   # the yards' target, then the eight, one a frame
 *   node docs/screenshots/issue-2280/step-1/frames.mjs clip   <out-dir>   # numbered stills of a swing round four hulls
 *   node docs/screenshots/issue-2280/step-1/frames.mjs fleet  <out-dir>   # Home, Close and Survey, HUD on
 *
 * `fleet` takes the game as it is. The rest want hulls and yards standing where the opening
 * escort would be, on a branch that is never pushed:
 *
 *   git apply docs/screenshots/issue-2280/step-1/staging.patch
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start    # without STAGE for `target`
 *
 * Start the dev servers again between two runs, so each gets a match of its own.
 * `STILLS=240` makes the clip smooth enough to judge a shimmer by.
 * `YAW=-90 PITCH=30` turns the `yards` camera from abeam to astern and lower.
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

const NAVY = 'Pelagia Commune';
const [mode, OUT, ...asked] = process.argv.slice(2);
if (!['target', 'roster', 'yards', 'clip', 'fleet'].includes(mode) || !OUT)
  throw new Error('usage: frames.mjs <target|roster|yards|clip|fleet> <out-dir> [names]');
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
await page.waitForSelector('.lobby', { timeout: 120000 });
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 8000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 120000 });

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
      const p = window.__perspectiveProbe?.();
      const drawn = p?.programHold.holding ? null : p?.graphicsQuality.drawn;
      return p && { units: p.units, all: p.units + p.structures, backed: p.modelBacked, drawn };
    });
    if (seen && seen.units >= least && seen.backed >= seen.all - 1 && seen.drawn === quality)
      return;
    await page.waitForTimeout(500);
  }
  throw new Error('gave up waiting for the models: is staging.patch applied?');
};
const showHud = (shown) =>
  page.evaluate((on) => {
    const [world, ...over] = document.querySelectorAll('canvas');
    for (const canvas of over) canvas.style.visibility = on ? '' : 'hidden';
    for (const el of document.body.querySelectorAll('*'))
      if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
        el.style.visibility = on ? '' : 'hidden';
  }, shown);
const own = () => page.evaluate(() => window.__perspectiveLamps().units);

if (mode === 'target') {
  // ../capture.mjs's cameras: which Corvette (0 the shallower), dolly, yaw, pitch and the HUD.
  const CAMERAS = {
    near: [0, 250, 0, 55, false],
    low: [0, 250, 38, 24, false],
    side: [0, 250, 0, 18, false],
    deep: [1, 250, 0, 55, false],
    play: [0, 1800, 0, 55, true],
  };
  await models(8);
  const hulls = (await own())
    .filter((unit) => unit.name === 'Corvette')
    .sort((a, b) => a.depthM - b.depthM);
  if (hulls.length < 2) throw new Error('two Corvettes wanted: start the servers without STAGE');
  await aim(hulls[0].xM, hulls[0].zM, 250, 0, 55, hulls[0].depthM);
  await page.waitForTimeout(1500);
  for (const name of asked.length ? asked : Object.keys(CAMERAS)) {
    const [which, distance, yaw, pitch, hud] = CAMERAS[name];
    const { xM, zM, depthM } = hulls[which];
    await showHud(hud);
    await aim(xM, zM, distance, yaw, pitch, depthM);
    await settled();
    await page.screenshot({ path: `${OUT}/${quality}-${name}.png` });
    console.log(name, `the Corvette at ${depthM} m`);
  }
}
if (mode === 'roster') {
  await aim(1300, 2700, 900, 0, 55, 380);
  await models(20);
  await page.waitForTimeout(1200);
  await showHud(false);
  const groups = [
    [1100, 2400],
    [1500, 2400],
    [1100, 2700],
    [1500, 2700],
    [1100, 3000],
  ];
  for (const [i, [x, z]] of groups.entries()) {
    if (asked.length && !asked.includes(String(i + 1))) continue;
    await aim(x, z, 250, 0, 55, 380);
    await settled();
    await page.screenshot({ path: `${OUT}/${quality}-roster-${i + 1}.png` });
    console.log('roster', i + 1);
  }
}
if (mode === 'yards') {
  // Where staging.patch stands each: x, z, depth, and how far off its frame is. The first is
  // target-yards.png's own camera.
  const YARDS = {
    BastionAndFoundry: [1425, 1200, 300, 900],
    Bastion: [1200, 1200, 300, 520],
    Foundry: [1650, 1200, 300, 420],
    Refinery: [940, 3300, 500, 360],
    SentinelTurret: [1460, 3300, 500, 260],
    SporeVeil: [1980, 3300, 500, 300],
    Slipway: [940, 3780, 500, 420],
    VentTap: [1460, 3780, 500, 300],
    BioReactor: [1050, 1760, 300, 300],
  };
  await aim(1300, 2700, 900, 0, 55, 380);
  await models(20);
  await page.waitForTimeout(1200);
  await showHud(false);
  const [yaw, pitch] = [Number(process.env.YAW ?? 0), Number(process.env.PITCH ?? 55)];
  for (const name of asked.length ? asked : Object.keys(YARDS)) {
    const [x, z, depth, distance] = YARDS[name];
    await aim(x, z, distance, yaw, pitch, depth);
    await settled();
    await page.screenshot({ path: `${OUT}/${quality}-${name}.png` });
    console.log(name);
  }
}
if (mode === 'clip') {
  await aim(1300, 2700, 900, 0, 55, 380);
  await models(20);
  await page.waitForTimeout(1200);
  await showHud(false);
  // Round the Cruiser, the Spinner, the Sower and the Drifter, off one bow to the other, coming down.
  const STILLS = Number(process.env.STILLS ?? 48);
  for (let i = 0; i < STILLS; i++) {
    const t = i / (STILLS - 1);
    const ease = t * t * (3 - 2 * t);
    await aim(1500, 2400, 300 - 40 * ease, -40 + 80 * ease, 55 - 33 * ease, 380);
    await drawn(2);
    await page.screenshot({ path: `${OUT}/${String(i).padStart(3, '0')}.png` });
  }
  console.log(
    `${STILLS} stills: ffmpeg -framerate ${STILLS / 4} -i %03d.png -pix_fmt yuv420p swing.mp4`
  );
}
if (mode === 'fleet') {
  await models(1);
  await page.waitForTimeout(1500);
  const units = await own();
  const mid = (key) => units.reduce((sum, unit) => sum + unit[key], 0) / units.length;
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
await browser.close();
if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exitCode = 1;
}
