/**
 * The three hulls of #2297's target at the target's cameras, in a live match at High.
 *
 *   git apply docs/screenshots/issue-2248/step-3/staging.patch
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2248/step-3/capture.mjs <out-dir>
 *
 * The Succentor, the Dredge and the Thurible, which burned the widest: `side` from 18 degrees over
 * the water and square abeam, `near` from the home pitch. Each stands as the patch puts it, so a
 * frame of a built tree lies over the picked one pixel for pixel. A target sheet is the three crops,
 * 720 px wide about the frame's middle, one over the other. A software rasteriser's frames guide a
 * pick and are never offered for acceptance.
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
// How far off each hull fills the frame, metres.
const DOLLY = { Succentor: 205, Dredge: 195, Thurible: 175 };
const PITCH = { side: 18, near: 55 };
const OUT = process.argv[2];
if (!OUT) throw new Error('usage: capture.mjs <out-dir>');
mkdirSync(OUT, { recursive: true });

const browser = await playwright.chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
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
page.setDefaultTimeout(240000);
await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.lobby');
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`);
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached' });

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
await page.evaluate(() => {
  const [world, ...over] = document.querySelectorAll('canvas');
  for (const canvas of over) canvas.style.visibility = 'hidden';
  for (const el of document.body.querySelectorAll('*'))
    if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
      el.style.visibility = 'hidden';
});

for (const [name, dolly] of Object.entries(DOLLY)) {
  const { xM, zM, depthM } = units.find((unit) => unit.name === name && unit.zM >= 2000);
  for (const [view, pitchDeg] of Object.entries(PITCH)) {
    await page.evaluate(
      ([x, z, d, pitch, focusDepthM]) =>
        window.__perspectiveCamera(x, z, d, { yawDeg: 0, pitchDeg: pitch, focusDepthM }),
      [xM, zM, dolly, pitchDeg, depthM]
    );
    await page.evaluate(
      () =>
        new Promise((ok) => {
          const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
          step(16);
        })
    );
    await page.screenshot({ path: `${OUT}/${name}-${view}.png` });
    console.log(name, view);
  }
}
await browser.close();
