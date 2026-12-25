// How far each menu runs past its window, in px (docs/ui-ux.md §12.5, "A menu fits its
// window"). With the dev servers up:
//   node docs/screenshots/menu-glass/fit.mjs port
//     every screen of the port
//   node docs/screenshots/menu-glass/fit.mjs <navy 0-3>
//     every face of the esc menu over a live match, at 100 % and at the largest UI scale
//     each window holds, then how far under the canvas's verdict the match's result stands
//     ("A verdict is read whole")
// It exits 1 where the section says a screen fits and it does not, or a card cuts the verdict or
// leaves the window. A squarer window at the largest scale may scroll, and is printed all the same.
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
  window.__draw = () => {
    window.__still = false;
    waiting.splice(0).forEach((then) => frame(then));
  };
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

  // The line is the canvas's own, so the match draws again from here.
  await page.evaluate(() => window.__draw());
  await page.keyboard.press('Escape');
  await press('Resign');
  await page.click('.esc-menu-abandon');
  await page.waitForSelector('.result-panel', { timeout: 30_000 });
  const gaps = [];
  for (const [width, height] of sizes(
    '1280x400 1280x520 1280x600 1366x657 1280x720 1440x900 1920x1080'
  )) {
    await page.setViewportSize({ width, height });
    // The canvas has to draw the line again, at this window's middle.
    await page.waitForTimeout(2_000);
    const card = await page.locator('.result-panel').boundingBox();
    const alone = await page.addStyleTag({
      content:
        '.perspective-host, .glass-host, .result, .contact-log, .objectives { visibility: hidden !important }' +
        '.game-host { clip-path: none !important } body, .game-root { background: #000 !important }',
    });
    const seen = (await page.screenshot()).toString('base64');
    await alone.evaluate((style) => style.remove());
    // The lowest row the line inks, which is in the threat's red: the resignation is a loss.
    const foot = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const sheet = new OffscreenCanvas(image.width, image.height).getContext('2d');
      sheet.drawImage(image, 0, 0);
      const middle = Math.round(image.height / 2);
      const across = image.width * 4;
      const band = sheet.getImageData(0, middle - 40, image.width, 80).data;
      for (let row = 79; row >= 0; row--) {
        let inked = 0;
        for (let at = row * across; at < (row + 1) * across; at += 4) {
          if (band[at] > 150 && band[at + 1] < 110 && band[at + 2] < 110) inked++;
        }
        if (inked > 6) return middle - 40 + row + 1;
      }
      return null;
    }, seen);
    const gap = foot === null ? null : Math.round(card.y - foot);
    if (gap === null || gap < 0 || card.y + card.height > height + 0.5) wrong++;
    gaps.push(`${width}x${height} ${gap}`);
  }
  console.log(`the verdict, px over its card: ${gaps.join(', ')}`);
}
console.log(wrong === 0 ? 'as §12.5 says' : `${wrong} windows are not as §12.5 says`);
await browser.close();
process.exit(wrong === 0 ? 0 : 1);
