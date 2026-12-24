/**
 * What still burns on a Consortium hull or yard with every lamp switched off (#2296).
 *
 *   git apply docs/screenshots/issue-2296/mockup.patch     # or step-1/staging.patch, on a built tree
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2296/lamps-out.mjs <out-dir> [hulls|yards|Name,Name]
 *
 * Either patch's `?dark` puts out every lamp and beam and dulls the lamps' own glass, and clears
 * the drifting life and the wakes, which are lamps too. Turns right round each model at High, in
 * steps of `STEP` degrees (10) at each pitch in `PITCH` (22), and counts the pixels over luma 200
 * of 255 in a 480 x 270 frame. Nothing there is lit of itself, so what is counted is a surface
 * mirroring a light of the rig. A view burns at 12 pixels or more. `LOOK` picks the mock-up's look.
 * A view that burns is saved. `YAW=20,340` looks from those bearings alone, and `SAVE=1` saves all.
 *
 * issue-2280's count takes six bearings, 60 degrees apart, and a flat plate's flash is narrower
 * than that: six bearings passed the Furnace, and its dark glass burns from 0 to 20 degrees.
 *
 * About a minute a hull on a software rasteriser. A run may name its hulls, and two runs share a
 * server, the second started once the first is in its match.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { decodeRgb } from '../../../tools/hull-models/png.mjs';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const NAVY = 'Bathyarch Consortium';
const PITCHES = (process.env.PITCH ?? '22').split(',').map(Number);
const STEP = Number(process.env.STEP ?? 10);
const YAWS = process.env.YAW
  ? process.env.YAW.split(',').map(Number)
  : Array.from({ length: Math.ceil(360 / STEP) }, (_, i) => i * STEP);
const BRIGHT = 200;
const BURNS = 12;

// Where the patches stand each yard: x, z, depth, and how far off it fills a frame.
const YARDS = {
  Bastion: [1200, 1200, 300, 400],
  Foundry: [1650, 1200, 300, 340],
  Refinery: [940, 3300, 500, 300],
  'Sentinel Turret': [1460, 3300, 500, 220],
  'Baffle Barge': [1980, 3300, 500, 260],
  Slipway: [940, 3780, 500, 300],
  'Vent Tap': [1460, 3780, 500, 220],
  'Bio-reactor': [1050, 1760, 300, 260],
};

const [OUT, asked = 'hulls'] = process.argv.slice(2);
if (!OUT) throw new Error('usage: lamps-out.mjs <out-dir> [hulls|yards|Name,Name]');
const named = ['hulls', 'yards'].includes(asked) ? null : asked.split(',');
mkdirSync(OUT, { recursive: true });

const browser = await playwright.chromium.launch();
const context = await browser.newContext({
  viewport: { width: 960, height: 540 },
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
await page.goto('http://localhost:5173/?map=ventfront-divide&dark', {
  waitUntil: 'domcontentloaded',
});
await page.waitForSelector('.lobby', { timeout: 120000 });
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 8000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 120000 });
console.log('in the match');
await page.setViewportSize({ width: 480, height: 270 });
await page.evaluate(() => {
  const [world, ...over] = document.querySelectorAll('canvas');
  for (const canvas of over) canvas.style.visibility = 'hidden';
  for (const el of document.body.querySelectorAll('*'))
    if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
      el.style.visibility = 'hidden';
});

const settled = async () => {
  for (let i = 0; i < 480; i++) {
    await page.waitForTimeout(500);
    const units = await page.evaluate(() => {
      const p = window.__perspectiveProbe?.();
      return p && p.modelBacked >= p.units + p.structures - 1 && !p.programHold.holding
        ? window.__perspectiveLamps().units
        : [];
    });
    if (units.length >= 20) return units;
  }
  throw new Error('twenty hulls wanted: is STAGE=roster set?');
};
let units = await settled();
if (process.env.LOOK) {
  await page.evaluate((n) => window.__mockLook(n), Number(process.env.LOOK));
  units = await settled();
}

const hulls = units
  .filter((unit) => unit.zM >= 2000 && unit.zM < 3300)
  .sort((a, b) => a.zM - b.zM || a.xM - b.xM)
  // The Harvester every match opens with is a second of its kind.
  .filter((unit, i, all) => all.findIndex((other) => other.name === unit.name) === i)
  .map(({ name, xM, zM, depthM }) => [name, xM, zM, depthM, 110]);
const yards = Object.entries(YARDS).map(([name, at]) => [name, ...at]);
const wanted = named
  ? [...hulls, ...yards].filter(([name]) => named.includes(name))
  : asked === 'yards'
    ? yards
    : hulls;

let views = 0;
let burning = 0;
let burnt = 0;
for (const [name, x, z, depth, distance] of wanted) {
  let hot = 0;
  let worst = 0;
  let where = '';
  let first = true;
  for (const pitch of PITCHES)
    for (const yaw of YAWS) {
      await page.evaluate(
        ([a, b, d, yawDeg, pitchDeg, focusDepthM]) =>
          window.__perspectiveCamera(a, b, d, { yawDeg, pitchDeg, focusDepthM }),
        [x, z, distance, yaw, pitch, depth]
      );
      // The light a view opens on settles over a frame or two, and over more of
      // them where the camera has just crossed the map to another hull.
      await page.evaluate(
        (frames) =>
          new Promise((ok) => {
            const step = (left) =>
              left === 0 ? ok() : requestAnimationFrame(() => step(left - 1));
            step(frames);
          }),
        first ? 20 : 3
      );
      first = false;
      const png = await page.screenshot();
      const { pixels } = decodeRgb(png);
      let bright = 0;
      for (let i = 0; i < pixels.length; i += 3)
        if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] > BRIGHT) bright++;
      views++;
      if (bright >= BURNS) hot++;
      if (bright >= BURNS || process.env.SAVE)
        writeFileSync(`${OUT}/${name}-${pitch}-${yaw}.png`, png);
      if (bright > worst) [worst, where] = [bright, `, ${pitch}° yaw ${yaw}`];
    }
  burning += hot;
  if (hot) burnt++;
  console.log(
    `${name.padEnd(20)} ${hot} of ${YAWS.length * PITCHES.length} burn, worst ${worst}${where}`
  );
}
console.log(`\n${burning} of ${views} views burn, on ${burnt} of ${wanted.length} models`);
await browser.close();
