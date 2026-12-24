/**
 * #2255 step 1's frames: the Knights' new finish, in a live match.
 *
 *   node docs/screenshots/issue-2255/step-1/frames.mjs target <out-dir>   # the target's four cameras
 *   node docs/screenshots/issue-2255/step-1/frames.mjs roster <out-dir>   # all twenty hulls, four a frame
 *   node docs/screenshots/issue-2255/step-1/frames.mjs hulls  <out-dir> Lance Herald   # each hull named, alone
 *   node docs/screenshots/issue-2255/step-1/frames.mjs clip   <out-dir>   # numbered stills of a swing round four hulls
 *   node docs/screenshots/issue-2255/step-1/frames.mjs fleet  <out-dir>   # Home, Close and Survey, HUD on
 *
 * `clip <out-dir> Clarion` swings round that hull alone, on the servers `target` wants (#2272).
 * `hulls` stands on the roster's servers and takes each hull from near, low off the bow, abeam and
 * astern, or from the views VIEWS names (#2273).
 *
 * `fleet` takes the game as it is. The rest want hulls standing where the opening escort
 * would be, on a branch that is never pushed:
 *
 *   git apply docs/screenshots/issue-2255/step-1/staging.patch
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start    # without STAGE for `target`
 *
 * Start the dev servers again between two runs, so each gets a match of its own.
 * `STILLS=240` makes the clip smooth enough to judge a shimmer by.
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

const NAVY = 'Hadron Knights';
const [mode, OUT, ...asked] = process.argv.slice(2);
if (!['target', 'roster', 'hulls', 'clip', 'fleet'].includes(mode) || !OUT)
  throw new Error('usage: frames.mjs <target|roster|hulls|clip|fleet> <out-dir> [names]');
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
// A software rasteriser that shares its machine can take over half a minute on one frame at High.
page.setDefaultTimeout(180000);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.lobby', { timeout: 60000 });
await page.locator('.lobby-faction', { hasText: NAVY }).click();
// On fresh servers the page is still being bundled, and a busy machine answers late.
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 30000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 60000 });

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
    if (seen && seen.units >= least && seen.backed >= seen.all - 1 && seen.drawn === quality) return;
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
  // ../capture.mjs's cameras: which Clarion (0 the shallower), dolly, yaw, pitch and the HUD.
  // Two more by name alone (#2272): low and square abeam, and from the port quarter, astern. A
  // positive yaw stands toward the bow.
  const CAMERAS = {
    near: [0, 250, 0, 55, false],
    low: [0, 250, 38, 24, false],
    deep: [1, 250, 0, 55, false],
    play: [0, 1800, 0, 55, true],
    side: [0, 250, 0, 14, false],
    stern: [0, 250, -145, 28, false],
  };
  await models(8);
  const hulls = (await own())
    .filter((unit) => unit.name === 'Clarion')
    .sort((a, b) => a.depthM - b.depthM);
  if (hulls.length < 2) throw new Error('two Clarions wanted: start the servers without STAGE');
  await aim(hulls[0].xM, hulls[0].zM, 250, 0, 55, hulls[0].depthM);
  await page.waitForTimeout(1500);
  // The deep one first: at 1,200 m the hull is 200 m under its rating, and the sea has crushed
  // it before a software rasteriser has drawn three frames of the other.
  const wanted = (asked.length ? asked : ['deep', 'near', 'low', 'play']).toSorted(
    (a, b) => Number(b === 'deep') - Number(a === 'deep')
  );
  for (const name of wanted) {
    const [which, distance, yaw, pitch, hud] = CAMERAS[name];
    const { xM, zM, depthM } = hulls[which];
    await showHud(hud);
    await aim(xM, zM, distance, yaw, pitch, depthM);
    await settled();
    if ((await own()).filter((unit) => unit.name === 'Clarion').length < 2 && name === 'deep')
      throw new Error('the deep Clarion was crushed before its frame: start the servers again');
    await page.screenshot({ path: `${OUT}/${quality}-${name}.png` });
    console.log(name, `the Clarion at ${depthM} m`);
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
if (mode === 'hulls') {
  // The target's cameras, yaw and pitch, round each hull in turn. A positive yaw stands toward the bow.
  const VIEWS = { near: [0, 55], low: [38, 24], side: [0, 14], stern: [-145, 28] };
  await aim(1300, 2700, 900, 0, 55, 380);
  await models(20);
  await page.waitForTimeout(1200);
  await showHud(false);
  const fleet = await own();
  for (const name of asked) {
    const hull = fleet.find((unit) => unit.name === name);
    if (!hull)
      throw new Error(`no ${name} among ${fleet.map((unit) => unit.name).sort()}: want STAGE=roster`);
    for (const view of (process.env.VIEWS ?? 'near low side stern').split(' ')) {
      await aim(hull.xM, hull.zM, 250, ...VIEWS[view], hull.depthM);
      await settled();
      await page.screenshot({ path: `${OUT}/${quality}-${name}-${view}.png` });
    }
    console.log(name);
  }
}
if (mode === 'clip') {
  const [name] = asked;
  await aim(1300, 2700, 900, 0, 55, 380);
  await models(name ? 8 : 20);
  const [hull] = (await own())
    .filter((unit) => unit.name === name)
    .sort((a, b) => a.depthM - b.depthM);
  if (name && !hull) throw new Error(`no ${name}: start the servers without STAGE`);
  await page.waitForTimeout(1200);
  await showHud(false);
  // Round the Cruiser, the Clarion, the Cantus and the Reciter, off one bow to the other, coming down.
  const STILLS = Number(process.env.STILLS ?? 48);
  for (let i = 0; i < STILLS; i++) {
    const t = i / (STILLS - 1);
    const ease = t * t * (3 - 2 * t);
    if (hull) await aim(hull.xM, hull.zM, 250, -50 + 115 * ease, 55 - 37 * ease, hull.depthM);
    else await aim(1500, 2400, 300 - 40 * ease, -40 + 80 * ease, 55 - 33 * ease, 380);
    await drawn(2);
    await page.screenshot({ path: `${OUT}/${String(i).padStart(3, '0')}.png` });
  }
  console.log(`${STILLS} stills: ffmpeg -framerate ${STILLS / 4} -i %03d.png -pix_fmt yuv420p swing.mp4`);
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
