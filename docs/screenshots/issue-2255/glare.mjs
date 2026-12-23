/**
 * What still burns on a Knights hull with every lamp switched off (#2255).
 *
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start     # the patch, as capture.mjs applies it
 *   node docs/screenshots/issue-2255/glare.mjs <today|satin|edges|cut> [<out-dir>] [Hull,Hull]
 *
 * Turns round each of the navy's 20 hulls at High, 110 m off, at six bearings from above (55°)
 * and six from low (24°), and counts the pixels over luma 200 of 255 in a 480 x 270 frame. Only
 * a lamp should reach that, and no lamp is lit, so what is counted is plate mirroring a light of
 * the rig. A view burns at 12 pixels or more. A hull behind another is counted with it.
 *
 * About a second a view on a software rasteriser: four minutes for the navy, or name the hulls.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeRgb } from '../../../tools/hull-models/png.mjs';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const NAVY = 'Hadron Knights';
const LAMPS = ['crystal_seam', 'resonance_node', 'crystal_panel_glow'];
const BEARINGS = [0, 60, 120, 180, 240, 300];
const PITCHES = [55, 24];
const BRIGHT = 200;
const BURNS = 12;

const looks = JSON.parse(readFileSync(new URL('../../../.studio/looks.json', import.meta.url)));
const [look, OUT = null, only = null] = process.argv.slice(2);
if (!(look in looks))
  throw new Error(`usage: glare.mjs <${Object.keys(looks).join('|')}> [<out-dir>] [Hull,Hull]`);
if (OUT) mkdirSync(OUT, { recursive: true });

const { finish, glb = {} } = structuredClone(looks[look]);
const every = (finish['*'] ??= {});
for (const lamp of LAMPS) every[lamp] = { ...every[lamp], emissiveIntensity: 0 };

const browser = await playwright.chromium.launch();
const context = await browser.newContext({
  viewport: { width: 480, height: 270 },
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
await page.setViewportSize({ width: 960, height: 540 });
await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.lobby', { timeout: 60000 });
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 8000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 60000 });
await page.setViewportSize({ width: 480, height: 270 });

const until = async (what, ask) => {
  for (let i = 0; i < 300; i++) {
    const answer = await ask();
    if (answer) return answer;
    await page.waitForTimeout(500);
  }
  throw new Error(`gave up waiting for ${what}`);
};
const models = () =>
  page.evaluate(() => {
    const p = window.__perspectiveProbe?.();
    const settled = p && p.modelBacked >= p.units + p.structures - 1;
    return p && p.units > 0 && settled && window.__mock.pending() === 0;
  });
await until('the plain models', models);
// No searchlight either: a beam on the ground is brighter than any plate.
await page.evaluate(
  ([f, g]) => {
    window.__mock.beams(false);
    window.__mock.dress(f, true, g);
  },
  [finish, glb]
);
await page.evaluate(() => {
  const [world, ...over] = document.querySelectorAll('canvas');
  for (const canvas of over) canvas.style.visibility = 'hidden';
  for (const el of document.body.querySelectorAll('*'))
    if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
      el.style.visibility = 'hidden';
});
const units = await until('the roster', async () => {
  const own = await page.evaluate(() => window.__perspectiveLamps?.()?.units ?? []);
  return own.length >= 20 && own;
});
await until('the dressed models', models);

let views = 0;
let burning = 0;
const seen = new Set();
for (const hull of units.sort((a, b) => a.zM - b.zM || a.xM - b.xM)) {
  if (seen.has(hull.name) || (only && !only.split(',').includes(hull.name))) continue;
  seen.add(hull.name);
  let hot = 0;
  let worst = 0;
  for (const pitch of PITCHES)
    for (const yaw of BEARINGS) {
      await page.evaluate(
        ([x, z, y, p, depth]) =>
          window.__perspectiveCamera(x, z, 110, { yawDeg: y, pitchDeg: p, focusDepthM: depth }),
        [hull.xM, hull.zM, yaw, pitch, hull.depthM]
      );
      await page.evaluate(
        () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      );
      const png = await page.screenshot();
      if (OUT) writeFileSync(`${OUT}/${look}-${hull.name}-${pitch}-${yaw}.png`, png);
      const { pixels } = decodeRgb(png);
      let bright = 0;
      for (let i = 0; i < pixels.length; i += 3)
        if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] > BRIGHT) bright++;
      if (bright >= BURNS) hot++;
      worst = Math.max(worst, bright);
      views++;
    }
  burning += hot;
  console.log(
    `${look} ${hull.name}: burns in ${hot} of ${BEARINGS.length * PITCHES.length} views, worst ${worst} px`
  );
}
console.log(`${look}: ${burning} of ${views} views burn, over ${seen.size} hulls`);
await browser.close();
