/**
 * #2297's evidence, in one live match holding all fourteen hulls.
 *
 *   git apply docs/screenshots/issue-2248/step-3/staging.patch     # on a branch that is never pushed
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2248/step-3/capture.mjs <out-dir> [target swing fleet play | reactor | lips pass | silent | yards]
 *
 * `target` is the picked frames' cameras: the Succentor, the Dredge and the Thurible, square abeam
 * from 18 degrees over the water and from the home pitch. A target sheet is 720 px about each
 * one's middle, enlarged and named, one over the other. `swing` is stills of the camera passing the
 * Succentor abeam, where the old finish burned widest. `fleet` is every hull from the target's two
 * cameras and from low off the bow. `play` is Home, Close and Survey with the HUD on. All but
 * `play` stand 250 m off, the nearest the game's camera goes. `reactor` is the Bio-reactor, which wears
 * the dark lamp glass too, from the target's cameras at 300 m: start the servers with STAGE=reactor.
 * `lips` is #2318's target: the Dredge's scoop and the Succentor's lip where they burned, 10 degrees
 * off abeam, and the Dredge from above. `pass` is 48 stills of the camera passing the scoop.
 *
 * `silent` and `yards` are #2329's. `silent` orders every hull silent by the player's own key, so what
 * comes after it is silent too, and takes the Dredge's lamps from low and from above. `yards` is the
 * eight structures from abeam and from above: start the servers with STAGE=yards.
 *
 * `QUALITY=low` draws at Low. `VIEWS=side,near` takes some of the fleet's cameras and
 * `ONLY=Dredge,Lure` some of its hulls, so that pages can share the work: a software rasteriser
 * takes about 40 s a frame. `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed
 * browser; without it Chromium's software rasteriser draws, whose frames guide a pick and are never
 * offered for acceptance. Start the servers again between two runs, so each gets a match of its own.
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

const NAVY = 'Abyssal Directorate';
const HULLS = 14;
const NEAREST_M = 250;
/** Yaw and pitch, degrees. */
const VIEWS = { side: [0, 18], near: [0, 55], low: [38, 24] };
/** tools/render-stack/capture.mjs's distances and pitches. */
const PLAY = { home: [6000, 55], close: [1800, 55], survey: [18000, 88] };
/** The middle of the patch's fourteen berths: a fleet's own middle moves with what it launches. */
const MIDDLE = { xM: 1300, zM: 2640, depthM: 380 };
/** Where STAGE=reactor stands the Bio-reactor: by the Bastion, since an eruption takes it on a vent. */
const REACTOR = { xM: 1050, zM: 1760, depthM: 300 };
/** Where the match and STAGE=yards stand each structure, and how far off a frame holds it, metres. */
const YARDS = {
  Bastion: [1200, 1200, 300, 520],
  Foundry: [1650, 1200, 300, 420],
  Refinery: [940, 3300, 500, 360],
  SentinelTurret: [1460, 3300, 500, 260],
  Cantor: [1980, 3300, 500, 300],
  Slipway: [940, 3780, 500, 420],
  VentTap: [1460, 3780, 500, 300],
  BioReactor: [1050, 1760, 300, 300],
};
const SETS = ['target', 'swing', 'fleet', 'play'];
const MORE = ['reactor', 'lips', 'pass', 'silent', 'yards'];
const [OUT, ...asked] = process.argv.slice(2);
const sets = asked.length ? asked : SETS;
if (!OUT || sets.some((set) => ![...SETS, ...MORE].includes(set)))
  throw new Error(`usage: capture.mjs <out-dir> [${[...SETS, ...MORE].join(' ')}]`);

const browser = await playwright.chromium.launch({
  headless: process.env.HEADED !== '1',
  ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
});
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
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
page.setDefaultTimeout(240000);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.lobby');
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`);
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached' });
console.log('in the match');

// The flat sprite stands in until a model decodes, and a frame of it is no evidence.
let units = [];
for (let i = 0; i < 400 && units.length < HULLS; i++) {
  await page.waitForTimeout(500);
  units = await page.evaluate(() => {
    const p = window.__perspectiveProbe?.();
    return p && p.modelBacked >= p.units + p.structures - 1
      ? window.__perspectiveLamps().units
      : [];
  });
}
if (units.length < HULLS) throw new Error('fourteen hulls wanted: is staging.patch applied?');
/** The staged hulls alone: the match opens with a Harvester of its own nearer the base. */
const staged = units.filter((unit) => unit.zM >= 2000);
// The Succentor launches its Trebles within the first minutes and is loud for it: it goes first.
const names = [...new Set(['Succentor', ...staged.map((unit) => unit.name)])].filter(
  (name) => !process.env.ONLY || process.env.ONLY.split(',').includes(name)
);

const hud = (shown) =>
  page.evaluate((on) => {
    const [world, ...over] = document.querySelectorAll('canvas');
    for (const canvas of over) canvas.style.visibility = on ? '' : 'hidden';
    for (const el of document.body.querySelectorAll('*'))
      if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
        el.style.visibility = on ? '' : 'hidden';
  }, shown);
/** The first frames after a jump can run bright, so a still waits for `frames` of them. */
const shoot = async (file, { xM, zM, depthM }, [distance, yawDeg, pitchDeg], frames = 16) => {
  await page.evaluate(
    ([x, z, d, yaw, pitch, depth]) =>
      window.__perspectiveCamera(x, z, d, { yawDeg: yaw, pitchDeg: pitch, focusDepthM: depth }),
    [xM, zM, distance, yawDeg, pitchDeg, depthM]
  );
  await page.evaluate(
    (n) =>
      new Promise((ok) => {
        const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    frames
  );
  await page.screenshot({ path: file });
};
const hull = (name) => staged.find((unit) => unit.name === name);

// On a GPU the models are in before the match lets go of its opening view, and the first two
// stills caught that view: so the camera is sent once and given two seconds.
await page.evaluate(({ xM, zM }) => window.__perspectiveCamera(xM, zM, 6000), MIDDLE);
await page.waitForTimeout(2000);

/**
 * Run every hull silent. A match that is not live yet drops the key, so it is pressed until the server
 * has them so; the chart the HUD reads knows each hull by its id and its orders.
 */
const silence = async () => {
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const { applySnapshot } = EchoRenderer.prototype;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.hudChart = this;
      return applySnapshot.call(this, snapshot);
    };
  });
  await page.waitForFunction(() => window.hudChart !== undefined);
  for (let i = 0; i < 8; i++) {
    await page.evaluate(() => {
      const { selected, units } = window.hudChart;
      selected.clear();
      for (const { id } of units) selected.add(id);
      window.hudChart.onSelectionChanged();
    });
    await page.keyboard.press('Space');
    const hushed = page.waitForFunction(
      (least) => window.hudChart.units.filter((u) => u.silentRunning).length >= least,
      HULLS,
      { timeout: 12000 }
    );
    if (await hushed.then(Boolean, () => false)) return page.waitForTimeout(6000);
  }
  throw new Error('the order to go silent never took');
};

for (const set of sets) {
  const dir = `${OUT}/${set}`;
  mkdirSync(dir, { recursive: true });
  await page.setViewportSize(
    set === 'fleet' || set === 'play' ? { width: 1920, height: 1080 } : { width: 1280, height: 720 }
  );
  await hud(set === 'play');
  if (set === 'target')
    for (const name of ['Succentor', 'Dredge', 'Thurible'])
      for (const view of ['side', 'near'])
        await shoot(`${dir}/${name}-${view}.png`, hull(name), [NEAREST_M, ...VIEWS[view]]);
  if (set === 'fleet')
    for (const name of names)
      for (const view of process.env.VIEWS?.split(',') ?? Object.keys(VIEWS))
        await shoot(`${dir}/${name.replace(/ /g, '')}-${view}.png`, hull(name), [
          NEAREST_M,
          ...VIEWS[view],
        ]);
  if (set === 'play') {
    for (const [name, [distance, pitch]] of Object.entries(PLAY))
      await shoot(`${dir}/${name}.png`, MIDDLE, [distance, 0, pitch]);
  }
  if (set === 'lips') {
    await shoot(`${dir}/dredge.png`, hull('Dredge'), [NEAREST_M, 10, 15]);
    await shoot(`${dir}/succentor.png`, hull('Succentor'), [NEAREST_M, -10, 12]);
    await shoot(`${dir}/above.png`, hull('Dredge'), [NEAREST_M, ...VIEWS.near]);
  }
  if (set === 'silent') {
    await silence();
    for (const [name, yaw, pitch] of [
      ['Dredge', 0, 18],
      ['Dredge', 10, 15],
      ['Dredge', 0, 55],
      ['Succentor', 0, 12],
      ['Cruiser', 0, 18],
    ])
      await shoot(`${dir}/${name}-${pitch}.png`, hull(name), [NEAREST_M, yaw, pitch]);
  }
  if (set === 'yards')
    for (const [name, [xM, zM, depthM, distance]] of Object.entries(YARDS))
      for (const view of ['side', 'near'])
        await shoot(`${dir}/${name}-${view}.png`, { xM, zM, depthM }, [distance, ...VIEWS[view]]);
  if (set === 'pass')
    for (let i = 0; i < 48; i++)
      await shoot(
        `${dir}/${String(i).padStart(3, '0')}.png`,
        hull('Dredge'),
        [NEAREST_M, -6 + i, 15],
        i === 0 ? 16 : 2
      );
  if (set === 'reactor')
    for (const view of ['side', 'near'])
      await shoot(`${dir}/${view}.png`, REACTOR, [300, ...VIEWS[view]]);
  if (set === 'swing')
    for (let i = 0; i < 60; i++)
      await shoot(
        `${dir}/${String(i).padStart(3, '0')}.png`,
        hull('Succentor'),
        [NEAREST_M, -36 + (72 * i) / 59, 18],
        i === 0 ? 16 : 2
      );
  console.log(set, 'taken');
}
await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
