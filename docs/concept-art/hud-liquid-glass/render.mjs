// Renders one artboard at 1920 x 1080, or a crop of it enlarged, in headless Chromium.
//   node render.mjs artboards/Consortium.dc.html renders/Consortium.jpg
//   node render.mjs artboards/Consortium.dc.html /tmp/crop.png --crop 0,0,640,360 --scale 2
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , src, out, ...rest] = process.argv;
if (!src || !out) {
  console.error('usage: node render.mjs <artboard.html> <out.png|jpg> [--crop x,y,w,h] [--scale n]');
  process.exit(2);
}
const arg = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
const crop = arg('--crop')?.split(',').map(Number);
const scale = Number(arg('--scale') ?? 1);

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: scale,
});
await page.goto(pathToFileURL(resolve(src)).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);
const clip = crop
  ? { x: crop[0], y: crop[1], width: crop[2], height: crop[3] }
  : { x: 0, y: 0, width: 1920, height: 1080 };
await page.screenshot({
  path: resolve(out),
  clip,
  ...(out.endsWith('.jpg') ? { type: 'jpeg', quality: 90 } : {}),
});
await browser.close();
