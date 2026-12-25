// What stands on screen from the click to the HUD, logged at every change: the tutorial
// joined, then the page reloaded and its seat resumed. With the dev servers up:
//   node docs/screenshots/menu-glass/join.mjs
// A gap is water with no notice, no ready room and no HUD, a HUD before its glass, or a
// floating panel before its navy. It prints each and exits 1 on any.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await context.addInitScript(() => {
  window.localStorage.setItem(
    'echoes.settings',
    JSON.stringify({ version: 1, graphicsQualityChosen: true, graphicsQuality: 'low' })
  );
  window.__log = [];
  const find = (selector) => document.querySelector(selector);
  const look = () => {
    const root = find('.game-root');
    const canvas = find('.game-host');
    const now = {
      at: Math.round(performance.now()),
      match: root !== null,
      notice: find('.game-overlay h2')?.textContent ?? null,
      room: find('.lobby') !== null,
      hud: canvas !== null && getComputedStyle(canvas).visibility !== 'hidden',
      glass: find('.glass-host .glass-pane') !== null,
      panels: document.querySelectorAll('.contact-log, .objectives, .mission-log').length,
      navy: find('.game-under')?.dataset.dress ?? null,
    };
    const key = ({ at, ...rest }) => JSON.stringify(rest);
    const last = window.__log.at(-1);
    if (last === undefined || key(last) !== key(now)) window.__log.push(now);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
});
const page = await context.newPage();
let gaps = 0;
const report = async (what) => {
  await page.waitForSelector('.contact-log', { timeout: 60_000 });
  await page.waitForTimeout(1_500);
  console.log(what);
  for (const now of await page.evaluate(() => window.__log)) {
    const bare = now.match && now.notice === null && !now.room && !now.hud;
    const gap = bare || (now.hud && !now.glass) || (now.panels > 0 && now.navy === null);
    if (gap) gaps++;
    console.log(`  ${gap ? 'GAP' : ' ok'} ${JSON.stringify(now)}`);
  }
};
await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /^Tutorial/ }).click();
await page.click('.menu-commit');
await report('the tutorial, joined');
await page.reload({ waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /^Resume match/ }).click();
await report('its seat, resumed');
console.log(gaps === 0 ? 'no gap' : `${gaps} gaps`);
await browser.close();
process.exit(gaps === 0 ? 0 : 1);
