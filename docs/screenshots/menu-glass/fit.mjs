// How far each menu runs past its window, in px (docs/ui-ux.md §12.5, "A menu fits its
// window"). With the dev servers up:
//   node docs/screenshots/menu-glass/fit.mjs port
//     every screen of the port
//   node docs/screenshots/menu-glass/fit.mjs <navy 0-3>
//     every face of the esc menu over a live match, at 100 % and at the largest UI scale
//     each window holds
// It exits 1 where the section says a screen fits and it does not. A squarer window at the
// largest scale may scroll, and is printed all the same.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const part = process.argv[2] ?? 'port';
const WIDE =
  '1280x720 1280x800 1366x768 1440x900 1536x864 1680x1050 1920x1080 1920x1200 2560x1080 2560x1440 2560x1600';
const SQUARE = '1280x900 1280x960 1280x1024 1600x1200';
const sizes = (list) => list.split(' ').map((size) => size.split('x').map(Number));

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
});
await page.addInitScript(() => {
  window.localStorage.setItem(
    'echoes.settings',
    JSON.stringify({ version: 1, graphicsQualityChosen: true, graphicsQuality: 'low' })
  );
  // The match behind a menu holds still while the menu is measured: its frames cost a
  // software rasteriser seconds at the larger windows, and no menu waits on one.
  const frame = window.requestAnimationFrame.bind(window);
  const waiting = [];
  window.requestAnimationFrame = (then) => (window.__still ? waiting.push(then) : frame(then));
});
const press = (name) => page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
let wrong = 0;

/**
 * Every window at one scale: what runs over, once its readings agree. One that runs over is
 * read for a second more, since a busy machine lays out late.
 */
async function sweep(name, windows, scale, promised) {
  const over = [];
  for (const [width, height] of windows) {
    await page.setViewportSize({ width, height });
    const read = await page.evaluate(async (scale) => {
      const { heldUiScale } = await import('/src/game/uiScale.ts');
      const want = scale === null ? null : heldUiScale(scale, innerHeight);
      let last = '';
      for (let same = 0, need = 3; same < need;) {
        await new Promise((resolve) => setTimeout(resolve, 40));
        const root = document.querySelector('.game-root');
        const held = root === null ? null : Number(root.style.getPropertyValue('--ui-scale'));
        const screen = document.querySelector('.menu-screen');
        const box = document.querySelector('.menu-panel').getBoundingClientRect();
        const now = {
          held,
          y: Math.max(screen.scrollHeight - screen.clientHeight, -Math.floor(box.top)),
          x: Math.max(screen.scrollWidth - screen.clientWidth, -Math.floor(box.left)),
        };
        const settled = want === null || Math.abs(held - want) < 1e-6;
        same = settled && JSON.stringify(now) === last ? same + 1 : 0;
        need = now.y > 0 || now.x > 0 ? 25 : 3;
        last = JSON.stringify(now);
      }
      return JSON.parse(last);
    }, scale);
    if (read.y <= 0 && read.x <= 0) continue;
    over.push(`${width}x${height}${scale === null ? '' : `@${read.held.toFixed(2)}`} ${read.y}`);
    if (promised) wrong++;
  }
  const at = scale === null ? '' : ` at ${scale * 100} %`;
  console.log(`${name}${at}, ${windows.length} windows: ${over.length ? over.join(', ') : 'fits'}`);
}

if (part === 'port') {
  const SCREENS = [
    ['title', []],
    ['setup', ['Solo game']],
    ['browse', ['Multiplayer']],
    ['host', ['Multiplayer', 'Host a match']],
    ['settings', ['Settings']],
    ['controls', ['Settings', 'Controls']],
    ['credits', ['Credits']],
    ['briefing', ['Tutorial']],
    ['board', ['Campaign']],
    ['record', ['Campaign', 'The record']],
  ];
  for (const [name, doors] of SCREENS) {
    await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.menu-screen');
    for (const door of doors) await press(door);
    await page.waitForTimeout(700);
    await page.evaluate(() => (window.__still = true));
    await sweep(name, sizes(`${WIDE} ${SQUARE}`), null, true);
    await page.evaluate(() => (window.__still = false));
  }
} else {
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await press('Solo game');
  await page.click('.menu-commit');
  await page.waitForSelector('.lobby-ready', { timeout: 60_000 });
  await page.locator('.lobby-faction').nth(Number(part)).click();
  await page.waitForFunction(
    (i) => document.querySelectorAll('.lobby-faction')[i]?.classList.contains('mine'),
    Number(part)
  );
  // An opponent, or the menu offers no Resign.
  await page.click('.lobby-add-ai');
  await page.waitForSelector('.lobby-roster-row.ai');
  await page.click('.lobby-ready');
  await page.waitForSelector('.contact-log', { timeout: 60_000 });
  await page.waitForTimeout(1_500);
  const scaled = (scale) =>
    page.evaluate(async (uiScale) => {
      const { saveSettings } = await import('/src/settings/store.ts');
      saveSettings({ uiScale });
    }, scale);
  const FACES = [
    ['menu', []],
    ['leaving', ['Return to port']],
    ['settings', ['Settings']],
    ['controls', ['Settings', 'Controls']],
  ];
  for (const [name, doors] of FACES) {
    await page.keyboard.press('Escape');
    await page.waitForSelector('.esc-menu');
    for (const door of doors) await press(door);
    await page.evaluate(() => (window.__still = true));
    await scaled(1);
    await sweep(name, sizes(`${WIDE} ${SQUARE}`), 1, true);
    await scaled(2);
    await sweep(name, sizes(WIDE), 2, true);
    await sweep(name, sizes(SQUARE), 2, false);
    await scaled(1);
    await page.evaluate(() => (window.__still = false));
    while ((await page.$('.esc-menu')) !== null) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
    }
  }
}
console.log(wrong === 0 ? 'as §12.5 says' : `${wrong} windows run over that §12.5 says fit`);
await browser.close();
process.exit(wrong === 0 ? 0 : 1);
