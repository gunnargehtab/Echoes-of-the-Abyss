/**
 * The promotion run of a navy's hull finish, #2248's, #2255's, #2280's and #2296's: one navy's roster
 * in one live match at High, in one page, so every frame is read against its own match's.
 *
 *   node docs/screenshots/issue-2255/step-1/promotion/promotion.mjs <navy> <out-dir>
 *                                                 # directorate, hadron, pelagia or bathyarch
 *
 * promotion.sh stages the hulls, starts the servers and runs it. It takes, in order:
 *
 *   base-1, base-2       each view twice: the floor between two takes
 *   <palette>            the views in the three colour-vision palettes
 *   guard-<what>         the views with one of the surface's numbers taken off, the image
 *                        redrawn from the navy's own table and swapped under the material
 *   held, moving         two shots 20 s apart, motion off and on, the snow off in both
 *
 * `DEG=1` is a page of its own for the Knights: every crease takes the ground edge, whatever
 * its angle, which is that number taken off. A template is cut once, so it can't be swapped.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { SURFACE as BATHYARCH } from '../../../../../tools/hull-models/factions/bathyarch.mjs';
import { SURFACE as DIRECTORATE } from '../../../../../tools/hull-models/factions/directorate.mjs';
import { SURFACE as HADRON } from '../../../../../tools/hull-models/factions/hadron.mjs';
import { SURFACE as PELAGIA } from '../../../../../tools/hull-models/factions/pelagia.mjs';
import { drawSurface, surfaceHeight } from '../../../../../tools/hull-models/surface.mjs';
import { encodeRgb } from '../../../../../tools/hull-models/png.mjs';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const NAVIES = {
  directorate: {
    lobby: 'Abyssal Directorate',
    hulls: 14,
    views: { near: [1100, 2700, 250, 55], side: [1500, 2700, 250, 18], all: [1300, 2550, 900, 55] },
    material: 'shell_violet',
    table: DIRECTORATE.materials.shell_violet,
    guards: { ribs: { ribM: 0 }, scores: { scoreM: 0 }, pits: { pitM: 0 } },
  },
  hadron: {
    lobby: 'Hadron Knights',
    hulls: 20,
    views: { near: [1500, 2400, 250, 55], side: [1100, 2700, 250, 18], all: [1300, 2700, 900, 55] },
    material: 'satin_alloy',
    table: HADRON.materials.satin_alloy,
    guards: { plates: { rise: 0 }, brush: { brushM: 0 } },
  },
  // The skin's pigment is read off its relief, so with a vein's height taken off its paler ink goes.
  // Read its guards from above: a flank reads the skin's second image, which stays as committed.
  pelagia: {
    lobby: 'Pelagia Commune',
    hulls: 20,
    views: {
      near: [1175, 2358, 250, 55],
      side: [1175, 2358, 250, 18],
      all: [1300, 2700, 900, 55],
      yards: [1425, 1200, 900, 55],
    },
    material: 'chitin_hull',
    table: PELAGIA.materials.chitin_hull,
    guards: { veins: { lateralM: 0, midribM: 0 }, net: { netM: 0 }, growth: { growthM: 0 } },
  },
  // One image serves its four finishes. Its worn edges are cut into the template and stay on.
  bathyarch: {
    lobby: 'Bathyarch Consortium',
    hulls: 20,
    views: {
      near: [1560, 2790, 250, 55],
      side: [1560, 2790, 250, 18],
      all: [1300, 2700, 900, 55],
      yards: [1425, 1200, 900, 55],
    },
    material: 'iron_grey',
    table: BATHYARCH.materials.iron_grey,
    guards: { dish: { dishM: 0 }, dents: { dentM: 0 } },
  },
};
const [navy, OUT] = process.argv.slice(2);
const spec = NAVIES[navy];
if (!spec || !OUT)
  throw new Error(`usage: promotion.mjs <${Object.keys(NAVIES).join('|')}> <out-dir>`);
mkdirSync(OUT, { recursive: true });

/** The table's image with one number off, its height on the committed image's scale and mean. */
function redrawn(off) {
  const { size, tileM } = spec.table;
  const base = drawSurface(spec.table);
  const pixels = Uint8Array.from(drawSurface({ ...spec.table, ...off }).pixels);
  const height = surfaceHeight({ ...spec.table, ...off });
  const h = Float64Array.from({ length: size * size }, (_, i) =>
    height((((i % size) + 0.5) * tileM) / size, ((Math.floor(i / size) + 0.5) * tileM) / size)
  );
  const mean = h.reduce((sum, at) => sum + at, 0) / h.length;
  h.forEach((at, i) => {
    const blue = 255 * ((at - mean) / base.reliefM + base.mean);
    pixels[i * 3 + 2] = Math.min(255, Math.max(0, Math.round(blue)));
  });
  return encodeRgb(size, size, pixels).toString('base64');
}

const browser = await playwright.chromium.launch({
  headless: false,
  channel: process.env.CHANNEL ?? 'msedge',
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
});
const STILL = { reducedMotion: true, reducedMotionChosen: true };
await context.addInitScript(
  (settings) => window.localStorage.setItem('echoes.settings', JSON.stringify(settings)),
  { version: 1, graphicsQuality: 'high', graphicsQualityChosen: true, ...STILL }
);
const page = await context.newPage();
page.setDefaultTimeout(45000);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
if (process.env.DEG)
  await page.route('**/navySurfaces.generated.ts*', async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    const cut = body.replace(/deg: 25/g, `deg: ${process.env.DEG}`);
    if (cut === body) throw new Error('no angle to take off');
    await route.fulfill({ response, body: cut });
  });
await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
await page.locator('.lobby-faction', { hasText: spec.lobby }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${spec.lobby}")`);
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached' });

const aim = ([x, z, distance, pitchDeg]) =>
  page.evaluate(
    ([a, b, d, pitch]) =>
      window.__perspectiveCamera(a, b, d, { yawDeg: 0, pitchDeg: pitch, focusDepthM: 380 }),
    [x, z, distance, pitchDeg]
  );
const modelled = (palette) =>
  page.waitForFunction(
    ([least, name]) => {
      const p = window.__perspectiveProbe?.();
      if (!p || p.programHold.holding || p.graphicsQuality.drawn !== 'high') return false;
      if (window.__perspectiveLamps().palette !== name) return false;
      return p.units >= least && p.modelBacked >= p.units + p.structures - 1;
    },
    [spec.hulls, palette]
  );
const set = (patch) =>
  page.evaluate(async (p) => (await import('/src/settings/store.ts')).saveSettings(p), patch);
const wear = (image) =>
  page.evaluate(
    async ([suffix, material, png]) => {
      const { navySurface } = await import('/src/game/navySurfaces.ts');
      const { texture } = navySurface(suffix, material);
      window.__drawn ??= texture.image;
      const next = new Image();
      if (png !== null) {
        next.src = `data:image/png;base64,${png}`;
        await next.decode();
      }
      texture.image = png === null ? window.__drawn : next;
      texture.needsUpdate = true;
    },
    [navy, spec.material, image]
  );
const take = async (name, views = Object.keys(spec.views)) => {
  for (const view of views) {
    await aim(spec.views[view]);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/${name}-${view}.png` });
  }
  console.log(name, new Date().toTimeString().slice(0, 8));
};

await aim(spec.views.all);
await modelled('standard');
await page.waitForTimeout(3000);
await page.evaluate(() => {
  const [world, ...over] = document.querySelectorAll('canvas');
  for (const canvas of over) canvas.style.visibility = 'hidden';
  for (const el of document.body.querySelectorAll('*'))
    if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
      el.style.visibility = 'hidden';
});
await set({ waterDensity: 0 });
await page.waitForTimeout(1500);
if (process.env.DEG) await take(`guard-deg-${process.env.DEG}`);
else {
  await take('base-1');
  await take('base-2');
  for (const [name, off] of Object.entries(spec.guards)) {
    await wear(redrawn(off));
    await take(`guard-${name}`);
  }
  await wear(null);
  await take('base-3');
  for (const palette of ['deuteranopia', 'protanopia', 'tritanopia']) {
    await set({ palette });
    await modelled(palette);
    await page.waitForTimeout(2500);
    await take(palette);
  }
  await set({ palette: 'standard' });
  await modelled('standard');
  for (const [name, reducedMotion] of [
    ['held', true],
    ['moving', false],
  ]) {
    await set({ reducedMotion, reducedMotionChosen: true });
    await aim(spec.views.near);
    await page.waitForTimeout(3000);
    await take(`${name}-a`, ['near']);
    await page.waitForTimeout(20000);
    await take(`${name}-b`, ['near']);
  }
}
await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
