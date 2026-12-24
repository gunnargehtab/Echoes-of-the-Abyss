/**
 * What still burns on a Commune hull or yard with every lamp switched off (#2280).
 *
 *   git apply docs/screenshots/issue-2280/mockup.patch     # or step-1/staging.patch, on a built tree
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2280/glare.mjs <out-dir> [hulls|yards|Name,Name]
 *
 * Either patch's `?dark` puts out every lamp and beam, dulls the lamps' own glass, and clears the
 * drifting life and the wakes, since a jelly behind a hull is a lamp too and a wake's dots add up
 * to a white line in a frame this small. Turns round each of the navy's 20
 * hulls at High, 110 m off, at six bearings from above (55°), from low (24°) and from lower still
 * (18°), and counts the pixels over luma 200 of 255 in a 480 x 270 frame. Nothing there is lit of
 * itself, so what is counted is a skin mirroring a light of the rig. A view burns at 12 pixels or
 * more. A hull behind another is counted with it. `yards` does the same round the eight yards,
 * each from as far as frames it.
 *
 * issue-2255's count, one pitch lower: at 24° a Commune fin seldom shows it, and from side-on at
 * 18° the whole leaf goes white. Forty seconds a hull on a software rasteriser: a run may name its
 * hulls, and two runs on one server share the navy, the second started once the first is in its
 * match.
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

const NAVY = 'Pelagia Commune';
const BEARINGS = [0, 60, 120, 180, 240, 300];
const PITCHES = [55, 24, 18];
const BRIGHT = 200;
const BURNS = 12;

// Where the patches stand each yard: x, z, depth, and how far off it fills a frame.
const YARDS = {
  Bastion: [1200, 1200, 300, 400],
  Foundry: [1650, 1200, 300, 340],
  Refinery: [940, 3300, 500, 300],
  'Sentinel Turret': [1460, 3300, 500, 220],
  'Spore Veil': [1980, 3300, 500, 260],
  Slipway: [940, 3780, 500, 300],
  'Vent Tap': [1460, 3780, 500, 220],
  'Bio-reactor': [1050, 1760, 300, 260],
};

const [OUT, asked = 'hulls'] = process.argv.slice(2);
if (!OUT) throw new Error('usage: glare.mjs <out-dir> [hulls|yards|Name,Name]');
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
await page.setViewportSize({ width: 480, height: 270 });
await page.evaluate(() => {
  const [world, ...over] = document.querySelectorAll('canvas');
  for (const canvas of over) canvas.style.visibility = 'hidden';
  for (const el of document.body.querySelectorAll('*'))
    if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
      el.style.visibility = 'hidden';
});

let units = [];
for (let i = 0; i < 300 && units.length < 20; i++) {
  await page.waitForTimeout(500);
  units = await page.evaluate(() => {
    const p = window.__perspectiveProbe?.();
    const settled = p && p.modelBacked >= p.units + p.structures - 1;
    return settled ? window.__perspectiveLamps().units : [];
  });
}
if (units.length < 20) throw new Error('twenty hulls wanted: is STAGE=roster set?');

const hulls = units
  .filter((unit) => unit.zM >= 2000)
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
  let at = '';
  for (const pitch of PITCHES)
    for (const yaw of BEARINGS) {
      await page.evaluate(
        ([a, b, d, y, p, focusDepthM]) =>
          window.__perspectiveCamera(a, b, d, { yawDeg: y, pitchDeg: p, focusDepthM }),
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
        pitch === PITCHES[0] && yaw === BEARINGS[0] ? 20 : 4
      );
      const png = await page.screenshot();
      if (process.env.SAVE) writeFileSync(`${OUT}/${name}-${pitch}-${yaw}.png`, png);
      const { pixels } = decodeRgb(png);
      let bright = 0;
      for (let i = 0; i < pixels.length; i += 3)
        if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] > BRIGHT) bright++;
      if (bright >= BURNS) hot++;
      if (bright > worst) [worst, at] = [bright, ` at ${pitch}°, bearing ${yaw}`];
      views++;
    }
  burning += hot;
  if (hot) burnt++;
  console.log(
    `${name}: burns in ${hot} of ${BEARINGS.length * PITCHES.length} views, worst ${worst} px${at}`
  );
}
console.log(`${burning} of ${views} views burn, on ${burnt} of ${wanted.length} models`);
await browser.close();
