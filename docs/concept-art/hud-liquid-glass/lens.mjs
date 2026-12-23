// Shows the rim lens on and off, over black and white stripes, or with --world over the
// world plate itself with every word in place, as the frame is seen.
//   node lens.mjs artboards/Commune.dc.html renders/lens --crop 180,820,640,260 --scale 2
//   node lens.mjs artboards/Commune.dc.html renders/lens-world --crop 540,740,800,340 --world
// writes <prefix>-on.png and <prefix>-off.png. Off removes only the displacement filter
// from every glass layer; blur, tint and veil stay, so the pair differs by the bend.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , src, out, ...rest] = process.argv;
if (!src || !out) {
  console.error('usage: node lens.mjs <artboard.html> <out-prefix> [--crop x,y,w,h] [--scale n]');
  process.exit(2);
}
const arg = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
const [x, y, width, height] = (arg('--crop') ?? '0,0,1920,1080').split(',').map(Number);
const scale = Number(arg('--scale') ?? 1);
const world = rest.includes('--world');

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: scale,
});
await page.goto(pathToFileURL(resolve(src)).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
// Over stripes, type and marks are hidden so the glass alone is judged and the world is
// swapped for 20 px stripes; over the world, nothing is hidden.
if (!world) {
  await page.addStyleTag({
    content:
      '.t,.mark,[data-transient],img.world{visibility:hidden!important}' +
      'body{background:repeating-linear-gradient(90deg,#fff 0 20px,#000 20px 40px)!important}',
  });
}
await page.waitForTimeout(200);
const clip = { x, y, width, height };
await page.screenshot({ path: resolve(`${out}-on.png`), clip });
await page.evaluate(() =>
  document.querySelectorAll('.gb').forEach((e) => {
    e.style.backdropFilter = e.style.backdropFilter.replace(/url\([^)]*\)/, '');
  })
);
await page.waitForTimeout(200);
await page.screenshot({ path: resolve(`${out}-off.png`), clip });
await browser.close();
