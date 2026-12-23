// Measures one artboard against the laws its README cites, in headless Chromium:
// the share of a 1080p frame under resident chrome, the centre box, control sizes,
// type sizes and text contrast.
//   node measure.mjs artboards/Consortium.dc.html
//
// An artboard marks what it is: the world plate is `img.world`; anything that is on
// screen only for a moment (the hint line, a confirmation) carries `data-transient`;
// a control carries `data-ctl`; and a text element may carry `data-role`:
// `label` and `off` owe 4.5:1, `signal` (an information ink) owes 3:1, the rest 7:1.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const src = process.argv[2];
if (!src) {
  console.error('usage: node measure.mjs <artboard.html>');
  process.exit(2);
}
const W = 1920;
const H = 1080;
const BOX = { x0: 384, x1: 1536, y0: 216, y1: 864 };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(pathToFileURL(resolve(src)).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);

const pixels = async (css) => {
  const tag = await page.addStyleTag({ content: css });
  const shot = await page.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
  await tag.evaluate((el) => el.remove());
  const reader = await browser.newPage({ viewport: { width: 64, height: 64 } });
  const data = await reader.evaluate(
    async ({ b64, W, H }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = new OffscreenCanvas(W, H);
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      return Array.from(g.getImageData(0, 0, W, H).data);
    },
    { b64: shot.toString('base64'), W, H }
  );
  await reader.close();
  return data;
};

// 1. Chrome share: hide the world and what is transient, and count what is left.
const KEY = 'html,body,.frame{background:#ff00ff!important}';
const bare = await pixels(
  `${KEY} .world,[data-transient]{visibility:hidden!important}`
);
let chrome = 0;
let inBox = 0;
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const off = Math.abs(bare[i] - 255) + bare[i + 1] + Math.abs(bare[i + 2] - 255);
    if (off > 12) {
      chrome++;
      if (x >= BOX.x0 && x < BOX.x1 && y >= BOX.y0 && y < BOX.y1) inBox++;
    }
  }
}

// 2. Controls and type sizes, read from the layout.
const layout = await page.evaluate(() => {
  const small = [];
  const controls = [];
  for (const el of document.querySelectorAll('[data-ctl]')) {
    const r = el.getBoundingClientRect();
    controls.push({ name: el.getAttribute('data-ctl'), w: r.width, h: r.height });
  }
  const texts = [];
  const walker = document.createTreeWalker(document.querySelector('.frame'), NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (seen.has(el)) continue;
    seen.add(el);
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const svg = el instanceof SVGElement;
    const ctm = svg && el.getScreenCTM ? el.getScreenCTM() : null;
    const size = parseFloat(cs.fontSize) * (ctm ? Math.hypot(ctm.a, ctm.b) : 1);
    const ink = svg ? cs.fill : cs.color;
    let role = '';
    let opacity = 1;
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      if (!role && p.dataset && p.dataset.role) role = p.dataset.role;
      opacity *= parseFloat(getComputedStyle(p).opacity);
    }
    const text = node.nodeValue.trim().slice(0, 28);
    if (size < 11.99) small.push({ text, size: +size.toFixed(2) });
    texts.push({ text, ink, role, opacity, x: r.x, y: r.y, w: r.width, h: r.height });
  }
  return { small, controls, texts };
});

// 3. Contrast: each text's ink against the pixels behind it, with every glyph hidden.
const ground = await pixels(
  '.frame *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}' +
    '.frame svg text,.frame svg tspan{fill:transparent!important;stroke:transparent!important}'
);
const lin = (v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const FLOOR = { label: 4.5, off: 4.5, signal: 3 };
const failing = [];
for (const t of layout.texts) {
  const m = /rgba?\(([^)]+)\)/.exec(t.ink);
  if (!m) continue;
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).map(Number);
  const alpha = a * t.opacity;
  const behind = [];
  const x0 = Math.max(0, Math.floor(t.x));
  const x1 = Math.min(W, Math.ceil(t.x + t.w));
  const y0 = Math.max(0, Math.floor(t.y));
  const y1 = Math.min(H, Math.ceil(t.y + t.h));
  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const i = (y * W + x) * 4;
      behind.push([ground[i], ground[i + 1], ground[i + 2]]);
    }
  }
  if (!behind.length) continue;
  behind.sort((p, q) => lum(...p) - lum(...q));
  const mid = behind[behind.length >> 1];
  const ink = [0, 1, 2].map((k) => [r, g, b][k] * alpha + mid[k] * (1 - alpha));
  const inkL = lum(...ink);
  // The worst case is the tenth of the ground nearest the ink in luminance.
  const light = inkL > lum(...mid);
  const worst = behind[Math.floor(behind.length * (light ? 0.9 : 0.1))];
  const hi = Math.max(inkL, lum(...worst));
  const lo = Math.min(inkL, lum(...worst));
  const ratio = (hi + 0.05) / (lo + 0.05);
  const floor = FLOOR[t.role] ?? 7;
  if (ratio < floor) failing.push({ text: t.text, role: t.role || 'text', ratio: +ratio.toFixed(2), floor });
}
failing.sort((p, q) => p.ratio / p.floor - q.ratio / q.floor);

await browser.close();

const pct = ((100 * chrome) / (W * H)).toFixed(1);
console.log(`chrome share      ${pct} %`);
console.log(`centre box        ${inBox} px of resident chrome (0 passes)`);
const under = layout.controls.filter((c) => Math.min(c.w, c.h) < 43.99);
console.log(`controls          ${layout.controls.length} marked, ${under.length} under 44 px`);
for (const c of under) console.log(`  ${c.name}: ${c.w.toFixed(1)} x ${c.h.toFixed(1)}`);
console.log(`type under 12 px  ${layout.small.length}`);
for (const s of layout.small.slice(0, 20)) console.log(`  ${s.size} px  "${s.text}"`);
console.log(`contrast          ${failing.length} of ${layout.texts.length} texts under their floor`);
for (const f of failing.slice(0, 30)) console.log(`  ${f.ratio}:1 (owes ${f.floor}, ${f.role})  "${f.text}"`);
