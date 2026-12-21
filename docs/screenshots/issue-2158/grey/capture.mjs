/**
 * #2158's grey-plate frames: each navy's opening force in a live match, HUD on.
 *
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2158/grey/capture.mjs <out-dir> bathyarch hadron
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2158/grey/capture.mjs <out-dir> directorate pelagia
 *   ffmpeg -framerate 12 -i <out-dir>/clip-bathyarch/%03d.png -pix_fmt yuv420p <out-dir>/clip-home-to-hulls.mp4
 *
 * issue-2151/capture.mjs with two cameras more, so one script takes the
 * evidence look work owes: `hulls` from 450 m, then close, home and survey at
 * tools/render-stack/capture.mjs's distances, all centred on the opening
 * force's three hulls on station: its Harvester is under way, and a centre
 * that counts it differs between takes. Two navies a server start, as there. The Consortium is the navy the
 * owner judged grey plate on, so its page also dollies from home to the
 * hulls, a screenshot a step, for the clip.
 *
 * `QUALITY=high` or `QUALITY=low` sets the Graphics quality; unset, the default draws,
 * which was Low when this ran and is High since #2175.
 * `PALETTE=<name>` seeds a colour-vision palette (palette.ts `PaletteName`).
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed
 * browser; readings.json says which rasteriser drew, and holds each own
 * hull's lamps so two runs' glow can be compared with `diff`. The before set
 * is the same script on the base commit.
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

const CARDS = {
  bathyarch: 'Bathyarch Consortium',
  pelagia: 'Pelagia Commune',
  directorate: 'Abyssal Directorate',
  hadron: 'Hadron Knights',
};
const CAMERAS = [
  ['hulls', 450, 55],
  ['close', 1800, 55],
  ['home', 6000, 55],
  ['survey', 18000, 88],
];

const [OUT, ...navies] = process.argv.slice(2);
if (!OUT || navies.length === 0 || navies.length > 2 || navies.some((n) => !(n in CARDS)))
  throw new Error(`usage: capture.mjs <out-dir> <one or two of: ${Object.keys(CARDS).join(' ')}>`);
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  headless: process.env.HEADED !== '1',
  ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
});
let failed = false;
for (const navy of navies) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  // The default quality was Low when this ran and is High since #2175. A quality
  // is seeded as the settings panel stores it, a pick, and so is a colour-vision
  // palette (`PALETTE=tritanopia`; #2154).
  const seed = {
    ...(process.env.QUALITY === 'high' || process.env.QUALITY === 'low'
      ? { graphicsQuality: process.env.QUALITY, graphicsQualityChosen: true }
      : {}),
    ...(process.env.PALETTE ? { palette: process.env.PALETTE } : {}),
  };
  if (Object.keys(seed).length)
    await context.addInitScript((settings) => {
      window.localStorage.setItem('echoes.settings', JSON.stringify({ version: 1, ...settings }));
    }, seed);
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.lobby', { timeout: 45000 });
  await page.locator('.lobby-faction', { hasText: CARDS[navy] }).click();
  await page.waitForSelector(`.lobby-faction.mine:has-text("${CARDS[navy]}")`, { timeout: 5000 });
  await page.click('.lobby-ready');
  await page.waitForSelector('.lobby', { state: 'detached', timeout: 20000 });
  // The models decode and replace their sprites.
  await page.waitForTimeout(12000);

  const own = (await page.evaluate(() => window.__perspectiveLamps())).units;
  // The Harvester is already under way, so a centre that counts it lands a
  // few pixels off from one take to the next and no two frames can be
  // differenced. The three hulls holding station give the same centre twice.
  const still = own.filter((u) => u.name !== 'Harvester');
  const centre = {
    x: still.reduce((sum, u) => sum + u.xM, 0) / still.length,
    z: still.reduce((sum, u) => sum + u.zM, 0) / still.length,
  };
  const readings = {
    navy,
    renderer: null,
    centre,
    own: own.map(({ name, sig, restSig, lamps }) => ({
      name,
      sig,
      restSig,
      lamps: lamps.map(({ hex, exportIntensity, restIntensity }) => ({
        hex,
        exportIntensity,
        restIntensity,
      })),
    })),
    cameras: {},
    errors,
  };
  for (const [name, distance, pitchDeg] of CAMERAS) {
    await page.evaluate(
      ({ centre, distance, pitchDeg }) =>
        window.__perspectiveCamera(centre.x, centre.z, distance, {
          yawDeg: 0,
          pitchDeg,
          focusDepthM: null,
        }),
      { centre, distance, pitchDeg }
    );
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/${navy}-${name}.png` });
    const p = await page.evaluate(() => window.__perspectiveProbe());
    readings.cameras[name] = { distance, pitchDeg, units: p.units, modelBacked: p.modelBacked };
    readings.renderer = p.gpuTimer;
  }
  if (navy === 'bathyarch') {
    // The clip: home to the hulls in 36 steps, eased so it starts and stops slowly.
    mkdirSync(`${OUT}/clip-bathyarch`, { recursive: true });
    const STEPS = 36;
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      const distance = 6000 + (450 - 6000) * t * t * (3 - 2 * t);
      await page.evaluate(
        ({ centre, distance }) =>
          window.__perspectiveCamera(centre.x, centre.z, distance, {
            yawDeg: 0,
            pitchDeg: 55,
            focusDepthM: null,
          }),
        { centre, distance }
      );
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${OUT}/clip-bathyarch/${String(i).padStart(3, '0')}.png` });
    }
  }
  writeFileSync(`${OUT}/${navy}-readings.json`, `${JSON.stringify(readings, null, 2)}\n`);
  console.log(`${navy}: ${own.map((u) => u.name).join(', ')}${errors.length ? ' ERRORS' : ''}`);
  if (errors.length) failed = true;
  await context.close();
}
await browser.close();
if (failed) process.exitCode = 1;
