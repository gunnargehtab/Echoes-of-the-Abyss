// Why nothing round a menu's pane may make a stacking context: the credits'
// pane over a lattice, as built, then with one `z-index` on its panel.
//   node docs/screenshots/menu-glass/bend.mjs <out dir>, with the client served.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? '.';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({
  viewport: { width: 900, height: 560 },
  deviceScaleFactor: 2,
});
await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /^Credits/ }).click();
await page.evaluate(() => {
  const lattice = document.createElement('div');
  const lines = (turn) => `repeating-linear-gradient(${turn}, #9fc 0 1px, transparent 1px 22px)`;
  lattice.style.cssText = `position:absolute;inset:0;background:${lines('0deg')},${lines('90deg')},#06121c`;
  document.querySelector('.port-fall').replaceWith(lattice);
});
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/bend-built.png` });
await page.addStyleTag({ content: '.menu-panel { z-index: 1; }' });
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/bend-flat.png` });
await browser.close();
