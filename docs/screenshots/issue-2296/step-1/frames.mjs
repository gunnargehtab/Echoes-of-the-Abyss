/**
 * #2296's frames, steps 1 to 3: the Consortium in working yellow, in a live match.
 *
 *   node docs/screenshots/issue-2296/step-1/frames.mjs target <out-dir>   # the target's five cameras
 *   node docs/screenshots/issue-2296/step-1/frames.mjs roster <out-dir>   # all twenty hulls, eleven places
 *   node docs/screenshots/issue-2296/step-1/frames.mjs yards  <out-dir>   # the yards' target, then the eight, one a frame
 *   node docs/screenshots/issue-2296/step-1/frames.mjs quiet  <out-dir>   # a Derrick at rest, then silent, beside a Gantry
 *   node docs/screenshots/issue-2296/step-1/frames.mjs clip   <out-dir>   # numbered stills of a swing round two hulls
 *   node docs/screenshots/issue-2296/step-1/frames.mjs fleet  <out-dir>   # Home, Close and Survey, HUD on
 *   node docs/screenshots/issue-2296/step-1/frames.mjs silent <out-dir>   # step 2: the roster, every hull silent
 *   node docs/screenshots/issue-2296/step-1/frames.mjs hush   <out-dir>   # step 2: a swing in which two hulls go silent
 *   node docs/screenshots/issue-2296/step-1/frames.mjs low    <out-dir>   # step 3: past the same two silent, from 18 degrees
 *
 * `SILENT=1` orders the opening fleet silent before `fleet` shoots it.
 *
 * `fleet` takes the game as it is. The rest want hulls and yards standing where the opening
 * escort would be, on a branch that is never pushed:
 *
 *   git apply docs/screenshots/issue-2296/step-1/staging.patch
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start    # without STAGE for `target`
 *
 * Start the dev servers again between two runs, so each gets a match of its own.
 * `STILLS=240` makes the clip smooth enough to judge a shimmer by. `QUALITY=low` draws at Low.
 * Reduced motion holds the sway, so two runs frame alike.
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed browser;
 * without it Chromium's software rasteriser draws, about 12 s a frame at High, and such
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

const NAVY = 'Bathyarch Consortium';
const [mode, OUT, ...asked] = process.argv.slice(2);
const MODES = ['target', 'roster', 'yards', 'quiet', 'clip', 'fleet', 'silent', 'hush', 'low'];
if (!MODES.includes(mode) || !OUT)
  throw new Error(`usage: frames.mjs <${MODES.join('|')}> <out-dir> [names]`);
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'high';
const swings = ['clip', 'hush', 'low'].includes(mode);
const size = swings ? { width: 1280, height: 720 } : { width: 1920, height: 1080 };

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
/** Catch the chart the HUD reads at its next snapshot: it knows each hull by its id and its orders. */
const chart = async () => {
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const { applySnapshot } = EchoRenderer.prototype;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.hudChart = this;
      return applySnapshot.call(this, snapshot);
    };
  });
  await page.waitForFunction(() => window.hudChart !== undefined);
};
const pick = (ids) =>
  page.evaluate((chosen) => {
    const { selected } = window.hudChart;
    selected.clear();
    for (const id of chosen) selected.add(id);
    window.hudChart.onSelectionChanged();
  }, ids);
/**
 * Run hulls silent by the player's own key. A match that is not live yet drops the press, so it is
 * pressed until the server has them so.
 */
const silence = async (ids) => {
  for (let i = 0; i < 6; i++) {
    await pick(ids);
    await page.keyboard.press('Space');
    const taken = await page
      .waitForFunction(
        (chosen) =>
          window.hudChart.units.filter(({ id }) => chosen.includes(id)).every(({ sig }) => sig < 9),
        ids,
        { timeout: 15000 }
      )
      .then(
        () => true,
        () => false
      );
    if (taken) return pick([]);
  }
  throw new Error('the order to go silent never took');
};
/**
 * The staged hulls' ids, or those of them round a place: the first of each kind. Every match opens
 * with a Harvester of its own besides, and the Gantry launches craft, which take no order.
 */
const roster = (x = 0, z = 0, withinM = Infinity) =>
  page.evaluate(
    ([atX, atY, within]) =>
      window.hudChart.units
        .filter(({ y }) => y >= 2000 && y < 3300)
        .sort((a, b) => a.id - b.id)
        .filter(({ kind }, i, all) => all.findIndex((unit) => unit.kind === kind) === i)
        .filter(({ x, y }) => !(Math.hypot(x - atX, y - atY) > within))
        .map(({ id }) => id),
    [x, z, withinM]
  );

const still = async (name) => {
  await settled();
  await page.screenshot({ path: `${OUT}/${quality}-${name}.png` });
  console.log(name);
};
const wanted = (names) => (asked.length ? asked : Object.keys(names));

if (mode === 'target') {
  // ../capture.mjs's cameras: x, z, depth, dolly, yaw, pitch and the HUD.
  const CAMERAS = {
    near: [1000, 2236, 380, 250, 0, 55, false],
    low: [1000, 2236, 380, 250, 38, 24, false],
    side: [1000, 2236, 380, 250, 0, 18, false],
    deep: [2900, 2886, 1200, 250, 0, 55, false],
    play: [1150, 2236, 380, 1800, 0, 55, true],
  };
  await models(14);
  await page.waitForTimeout(1500);
  for (const name of wanted(CAMERAS)) {
    const [x, z, depth, distance, yaw, pitch, hud] = CAMERAS[name];
    await showHud(hud);
    await aim(x, z, distance, yaw, pitch, depth);
    await still(name);
  }
}
if (mode === 'roster' || mode === 'silent') {
  // Two hulls a place, where staging.patch's columns settle: the large ones push each other apart.
  const PLACES = {
    'LightScout-Corvette': [1080, 2338],
    'Chorister-Acolyte': [1080, 2538],
    'Beacon-Harvester': [1080, 2738],
    'Caisson-Tender': [1080, 2938],
    'AbyssalSubmersible-Lure': [1080, 3138],
    'Cruiser-Broadside': [1560, 2222],
    Bulwark: [1560, 2420],
    Freighter: [1560, 2575],
    'Gantry-Derrick': [1560, 2790],
    'Furnace-Verger': [1560, 3026],
    'Thurible-Spark': [1560, 3215],
  };
  await models(20);
  if (mode === 'silent') {
    await chart();
    await silence(await roster());
  }
  await page.waitForTimeout(1200);
  await showHud(false);
  const [yaw, pitch] = [Number(process.env.YAW ?? 0), Number(process.env.PITCH ?? 55)];
  for (const name of wanted(PLACES)) {
    await aim(...PLACES[name], 250, yaw, pitch, 380);
    await still(name);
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
    BaffleBarge: [1980, 3300, 500, 300],
    Slipway: [940, 3780, 500, 420],
    VentTap: [1460, 3780, 500, 300],
    BioReactor: [1050, 1760, 300, 300],
  };
  await models(20);
  await page.waitForTimeout(1200);
  await showHud(false);
  const [yaw, pitch] = [Number(process.env.YAW ?? 0), Number(process.env.PITCH ?? 55)];
  for (const name of wanted(YARDS)) {
    const [x, z, depth, distance] = YARDS[name];
    await aim(x, z, distance, yaw, pitch, depth);
    await still(name);
  }
}
if (mode === 'quiet') {
  // The two loudest pairs of lamps and paint the roster stands side by side.
  await models(20);
  await chart();
  // The Derrick is the southern one of the staged pair, wherever the two have settled.
  const reads = async () =>
    page.evaluate(
      (pair) =>
        window.hudChart.units
          .filter(({ id }) => pair.includes(id))
          .map(({ id, x, y, sig, silentRunning }) => ({ id, x, y, sig, silentRunning })),
      await roster(1560, 2790, 120)
    );
  await showHud(false);
  await aim(1560, 2790, 250, 0, 55, 380);
  await still('rest');
  const [derrick] = (await reads()).sort((a, b) => b.y - a.y);
  await silence([derrick.id]);
  await page.waitForTimeout(1500);
  await still('silent');
  console.log(JSON.stringify(await reads()));
}
if (swings) {
  await models(20);
  if (mode !== 'clip') await chart();
  await page.waitForTimeout(1200);
  await showHud(false);
  // Off one bow to the other, coming down: round the Freighter and the Bulwark, or round the
  // Gantry and the Derrick, which go silent a third of the way. `low` stays down, and has them
  // silent from the first still.
  const midZ = mode === 'clip' ? 2500 : 2790;
  const STILLS = Number(process.env.STILLS ?? 48);
  const hushAt = { clip: -1, hush: Math.round(STILLS / 3), low: 0 }[mode];
  for (let i = 0; i < STILLS; i++) {
    if (i === hushAt) await silence(await roster(1560, 2790, 120));
    const t = i / (STILLS - 1);
    const ease = t * t * (3 - 2 * t);
    const down = mode === 'low' ? [270, 18] : [330 - 60 * ease, 55 - 33 * ease];
    await aim(1560, midZ, down[0], -40 + 80 * ease, down[1], 380);
    await drawn(2);
    await page.screenshot({ path: `${OUT}/${String(i).padStart(3, '0')}.png` });
  }
  console.log(
    `${STILLS} stills: ffmpeg -framerate ${STILLS / 4} -i %03d.png -pix_fmt yuv420p ${mode === 'clip' ? 'swing' : mode}.mp4`
  );
}
if (mode === 'fleet') {
  await models(1);
  if (process.env.SILENT === '1') {
    await chart();
    await silence(await page.evaluate(() => window.hudChart.units.map(({ id }) => id)));
  }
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
