/**
 * #2151's game frames: each navy's opening force in a live match, HUD on.
 *
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2151/capture.mjs <out-dir> hadron directorate
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2151/capture.mjs <out-dir> bathyarch pelagia
 *
 * Two navies a server start: the room keeps a closed page's match for its
 * reconnect, and a connection may hold two. For each navy it clicks the
 * navy's card in the lobby, readies, lets the models decode and shoots the
 * opening force twice with issue-2033/capture.mjs's cameras: `hulls` from
 * 450 m, where the two escorts fill the frame, and `close` from 1,800 m,
 * which takes in the Bastion and the Foundry. Every navy opens with a Light
 * Scout, two escorts and a Harvester, so no hull is queued and a navy takes
 * about half a minute.
 *
 * The Knights' Clarion, Herald and Responsory, which the issue names, are
 * issue-2033/capture.mjs's and are taken with it, clip included.
 *
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed
 * browser, as run-game's drive does; readings.json says which rasteriser
 * drew. It also holds each own hull's lamps as the conn view reads them, the
 * glow ink and the resting strength, so two runs' glow can be compared with
 * `diff`: the fade is the cladding's and a lamp does not move (gate 3). The
 * before set is the same script on the base commit.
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
  const centre = {
    x: own.reduce((sum, u) => sum + u.xM, 0) / own.length,
    z: own.reduce((sum, u) => sum + u.zM, 0) / own.length,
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
  writeFileSync(`${OUT}/${navy}-readings.json`, `${JSON.stringify(readings, null, 2)}\n`);
  console.log(`${navy}: ${own.map((u) => u.name).join(', ')}${errors.length ? ' ERRORS' : ''}`);
  if (errors.length) failed = true;
  await context.close();
}
await browser.close();
if (failed) process.exitCode = 1;
