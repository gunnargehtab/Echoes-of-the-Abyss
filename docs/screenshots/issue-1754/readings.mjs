// The duel's two readings duel.mjs left out (#1754): where CHARGE sets a charge,
// and an order that takes a hull below its rating. Development evidence only.
// Usage, with stage.py's fleets served:
//   node docs/screenshots/issue-1754/readings.mjs <outDir> [--headed --channel chrome]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let pw;
try { pw = require(`${root}/playwright/index.js`); } catch { pw = require(`${root}/playwright-core/index.js`); }
const { chromium } = pw;

const out = process.argv[2] ?? '.dev-loop/readings';
mkdirSync(out, { recursive: true });
const headed = process.argv.includes('--headed');
const ci = process.argv.indexOf('--channel');
const channel = ci === -1 ? undefined : process.argv[ci + 1];
const BASE = 'http://localhost:5173/?study=free-water&seats=2';

const browser = await chromium.launch({
  headless: !headed,
  channel,
  args: ['--use-angle=default', '--ignore-gpu-blocklist'],
});
const errors = [];
async function seat(name, url) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${name}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url);
  return page;
}
let n = 11;
async function shot(page, name) {
  const path = `${out}/${String(++n).padStart(2, '0')}-${name}.png`;
  await page.screenshot({ path });
  console.log(`shot: ${path}`);
}
const probe = (page) => page.evaluate(() => window.__perspectiveProbe?.());
async function look(page, x, z, distance, aim) {
  await page.evaluate(([x, z, d, aim]) => window.__perspectiveCamera(x, z, d, aim), [x, z, distance, aim]);
  await page.waitForTimeout(1500);
}

const a = await seat('A', BASE);
await a.waitForSelector('.lobby-code-value', { timeout: 45000 });
const code = (await a.textContent('.lobby-code-value')).trim();
console.log(`room ${code}`);
const b = await seat('B', `${BASE}&room=${encodeURIComponent(code)}`);
await b.waitForSelector('.lobby', { timeout: 45000 });
await a.click('.lobby-ready');
await b.click('.lobby-ready');
await Promise.all([
  a.waitForSelector('.lobby', { state: 'detached', timeout: 30000 }),
  b.waitForSelector('.lobby', { state: 'detached', timeout: 30000 }),
]);
await a.waitForTimeout(8000);
const readings = {};

// The Corvette at 300 m over the pocket, the Submersible 1,700 m under it.
await look(a, 2250, 2125, 1400, { pitchDeg: 35, yawDeg: 0, focusDepthM: 300 });
await a.mouse.click(720, 450);
await a.waitForTimeout(1200);
await shot(a, 'A-charge-set-from-shelf');
readings.shelf = await probe(a);

// The Cruiser at 550 m over seat 1's Bastion: Mid-Water, so the Abyssal's
// 2,400 m, which its PR 2 cannot carry.
await look(a, 3250, 2250, 1400, { pitchDeg: 35, yawDeg: 0, focusDepthM: 550 });
await a.mouse.click(720, 450);
await a.waitForTimeout(800);
await a.keyboard.press('KeyC');
await a.waitForTimeout(600);
await shot(a, 'A-charge-refused-from-mid');

// Back to the Corvette (PR 2), and MOVE 3D to 1,900 m in the pocket's north
// corner: past its rating, and 800 m from seat 1's Submersible, which sank it
// on a dive beside it.
await look(a, 2250, 2125, 1400, { pitchDeg: 35, yawDeg: 0, focusDepthM: 300 });
await a.mouse.click(720, 450);
await a.waitForTimeout(800);
await a.click('.move-preview button');
await a.waitForTimeout(500);
const fields = a.locator('.move-preview-number');
await fields.nth(0).fill('1750');
await fields.nth(1).fill('1750');
await a.getByRole('button', { name: 'PIN POSITION' }).click();
await fields.nth(2).fill('1900');
await a.waitForTimeout(800);
await shot(a, 'A-move-3d-crush-risk');
readings.preview = await a.textContent('.move-preview');
await a.getByRole('button', { name: 'CONFIRM' }).click();

// 45 m/s down from 300 m: past Mid-Water's 1,800 m floor in about 33 s, and
// at 1,900 m in about 36 s, where the dive's line gives way to CRUSHING.
const confirmed = Date.now();
await look(a, 1750, 1750, 1400, { pitchDeg: 25, yawDeg: 0, focusDepthM: 1850 });
await a.waitForTimeout(Math.max(0, 35000 - (Date.now() - confirmed)));
await shot(a, 'A-corvette-past-rating');
await a.waitForTimeout(Math.max(0, 41000 - (Date.now() - confirmed)));
await shot(a, 'A-corvette-crushing');
readings.crushing = await probe(a);

writeFileSync(`${out}/readings.json`, JSON.stringify({ code, readings, errors }, null, 2));
console.log(`errors: ${errors.length}`);
for (const e of errors.slice(0, 10)) console.log(e);
await browser.close();
