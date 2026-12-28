// Whether the match's three floating panels show and bend what is behind them (#2344): the
// tutorial's orders, contact log and mission log over a lattice in place of the world, at each UI
// scale. With the dev servers up:
//   node docs/screenshots/issue-2344/lattice.mjs <out dir>
// It writes a frame a scale, and prints two figures a panel, each a mean difference between two
// frames with every word hidden, 0 to 255 over its box:
//   shows  the lattice against bare dark, in the field. 0 is a pane that has no water behind it
//   bends  the lens against its frost alone, in the rim. 0 is a pane that bends nothing
// It exits 1 where either reads 0 to one place. A block of the console is read too: its glass always
// worked.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? '.';
mkdirSync(out, { recursive: true });
const PANELS = ['.objectives', '.contact-log', '.mission-log', '.glass-host > .glass-pane'];
/** The narrowest rim band any navy's small pane has, px at 100 %. */
const BAND = 8;
/** The lens's backdrop filter less its bend (glassLayer.ts), as App.css writes it under a menu. */
const FROST = 'blur(0.6px) saturate(1.7) brightness(1.08)';

const browser = await chromium.launch({ args: ['--no-sandbox'] });
// 1,400 px tall, since §11 holds 200 % to a window of 1,376 or more.
const page = await browser.newPage({
  viewport: { width: 1920, height: 1400 },
  reducedMotion: 'reduce',
});
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.addInitScript(() => {
  window.localStorage.setItem(
    'echoes.settings',
    JSON.stringify({ version: 1, graphicsQualityChosen: true, graphicsQuality: 'low' })
  );
  // The match's canvases hold still while the glass is read: a software rasteriser spends
  // seconds a frame on them, and no pane waits on one.
  const frame = window.requestAnimationFrame.bind(window);
  const waiting = [];
  window.requestAnimationFrame = (then) => (window.__still ? waiting.push(then) : frame(then));
  window.__hold = (still) => {
    window.__still = still;
    if (!still) waiting.splice(0).forEach((then) => frame(then));
  };
});
await page.goto('http://localhost:5173/?mission=prologue-sorrowgate');
await page.waitForSelector('.mission-log', { timeout: 60_000 });
await page.evaluate(() => {
  const lattice = document.createElement('div');
  const lines = (turn) => `repeating-linear-gradient(${turn}, #9fc 0 1px, transparent 1px 22px)`;
  lattice.id = 'lattice';
  lattice.style.cssText = `position:absolute;inset:0;background:${lines('0deg')},${lines('90deg')},#06121c`;
  document.querySelector('.perspective-host').replaceChildren(lattice);
});

const boxes = () =>
  page.evaluate(
    (panels) =>
      panels.map((panel) => {
        const { x, y, width, height } = document.querySelector(panel).getBoundingClientRect();
        return [x, y, width, height].map((n) => +n.toFixed(2));
      }),
    PANELS
  );

/** A frame under `content` as well as the sheet, as base64. */
async function under(content) {
  const style = await page.addStyleTag({ content });
  const frame = (await page.screenshot()).toString('base64');
  await style.evaluate((node) => node.remove());
  return frame;
}

/** Both figures for every panel, taken again if a row arrived and moved a box meanwhile. */
async function read(scale) {
  const words = '.glass-backing ~ *, .game-host { visibility: hidden !important; }';
  for (let go = 0; go < 5; go++) {
    const at = await boxes();
    const frames = [
      await under(words),
      await under(`${words} #lattice { background: #06121c !important; }`),
      await under(`${words} .glass-lens { backdrop-filter: ${FROST} !important; }`),
    ];
    if (JSON.stringify(await boxes()) !== JSON.stringify(at)) continue;
    return page.evaluate(
      async ({ frames, at, band }) => {
        const pixels = [];
        for (const frame of frames) {
          const blob = await (await fetch(`data:image/png;base64,${frame}`)).blob();
          const image = await createImageBitmap(blob);
          const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
          context.drawImage(image, 0, 0);
          pixels.push((box) => context.getImageData(...box).data);
        }
        return at.map((exact) => {
          const box = exact.map(Math.round);
          const [w, h] = [box[2], box[3]];
          const [lattice, dark, bare] = pixels.map((of) => of(box));
          const sum = { shows: 0, bends: 0 };
          const count = { shows: 0, bends: 0 };
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
              // The field, past the widest band; the rim, inside the narrowest and off the line.
              const part = edge > 2 * band ? 'shows' : edge > 2 && edge < band ? 'bends' : null;
              if (part === null) continue;
              const other = part === 'shows' ? dark : bare;
              const i = 4 * (y * w + x);
              for (let c = 0; c < 3; c++) sum[part] += Math.abs(lattice[i + c] - other[i + c]) / 3;
              count[part]++;
            }
          }
          return { box: exact, shows: sum.shows / count.shows, bends: sum.bends / count.bends };
        });
      },
      { frames, at, band: BAND * scale }
    );
  }
  throw new Error('the panels never held still');
}

let dead = 0;
const readings = {};
for (const scale of [0.75, 1, 2]) {
  await page.evaluate(async (uiScale) => {
    window.__hold(false);
    const { loadSettings, saveSettings } = await import('/src/settings/store.ts');
    saveSettings({ ...loadSettings(), uiScale });
  }, scale);
  await page.waitForTimeout(2_000);
  const drawn = await page.evaluate(() => {
    window.__hold(true);
    return Number(document.querySelector('.game-root').style.getPropertyValue('--ui-scale'));
  });
  if (drawn !== scale) throw new Error(`asked for ${scale}, drawn at ${drawn}`);
  await page.screenshot({ path: `${out}/lattice-${scale * 100}.png` });
  readings[scale] = {};
  for (const [i, { box, shows, bends }] of (await read(scale)).entries()) {
    const name = ['orders', 'contact log', 'mission log', 'console block'][i];
    readings[scale][name] = { box, shows: +shows.toFixed(2), bends: +bends.toFixed(2) };
    const flat = shows < 0.05 || bends < 0.05;
    if (flat) dead++;
    console.log(
      `${scale * 100} % ${name}: shows ${shows.toFixed(2)}, bends ${bends.toFixed(2)}${flat ? ' FLAT' : ''} at ${box.join(', ')}`
    );
  }
}
writeFileSync(`${out}/readings.json`, `${JSON.stringify(readings, null, 2)}\n`);
console.log(errors.length ? `page errors:\n${errors.join('\n')}` : 'page errors: none');
await browser.close();
process.exitCode = dead > 0 || errors.length > 0 ? 1 : 0;
