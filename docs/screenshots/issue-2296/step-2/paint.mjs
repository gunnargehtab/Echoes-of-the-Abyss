/**
 * How bright a silent Consortium hull's paint stands beside its own lamps (#2309).
 *
 *   git apply docs/screenshots/issue-2296/step-1/staging.patch
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2296/step-2/paint.mjs <out.json> [Name,Name]
 *
 * Orders the twenty staged hulls silent by the player's own key, then stands over each at the
 * camera's home pitch and shoots it: as it is, with its gear's paint black, with its
 * numbers' paint black, and with its lamps out. What a frame loses is what that part drew, so
 * nothing here is told where a lamp or a girder is. A pixel is paint's where it lost 40 % of its
 * luma, so the rust along a figure's edge is not, a lamp's where it lost 25 %, and both over 6 of
 * 255. A last frame, as the first, drops the pixels that moved by themselves: the water's life drifts
 * behind a hull.
 *
 * It prints the brightest tenth of the paint against the middle of the lamps, and says OVER where
 * the paint is the brighter. `STATE=rest` leaves the hulls as they stand, `STATE=off` cuts their
 * drives. `QUALITY=low` reads Low, `YAW` and `PITCH` look from elsewhere. A tree before #2309 does not
 * say which texel is a number's, and there the numbers go unread.
 *
 * About 20 s a hull on a software rasteriser.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { decodeRgb } from '../../../../tools/hull-models/png.mjs';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const NAVY = 'Bathyarch Consortium';
const [OUT, asked] = process.argv.slice(2);
if (!OUT) throw new Error('usage: paint.mjs <out.json> [Name,Name]');
const quality = process.env.QUALITY ?? 'high';
const state = process.env.STATE ?? 'silent';
const [yaw, pitch] = [Number(process.env.YAW ?? 0), Number(process.env.PITCH ?? 55)];
/** The player's keys for the two quiet postures. */
const KEYS = { silent: 'Space', off: 'q' };

const browser = await playwright.chromium.launch({
  headless: process.env.HEADED !== '1',
  ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
});
const context = await browser.newContext({
  viewport: { width: 960, height: 540 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
await context.addInitScript(
  (graphicsQuality) =>
    window.localStorage.setItem(
      'echoes.settings',
      JSON.stringify({ version: 1, graphicsQuality, graphicsQualityChosen: true })
    ),
  quality
);
const page = await context.newPage();
await page.goto('http://localhost:5173/?map=ventfront-divide', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.lobby', { timeout: 120000 });
// Before the match draws: keep hold of each model the view draws, and of the chart its HUD reads.
await page.evaluate(async () => {
  const { RosterBatches } = await import('/src/game/rosterBatches.ts');
  const { attach, detach } = RosterBatches.prototype;
  const models = new Set();
  RosterBatches.prototype.attach = function (instance) {
    models.add(instance);
    return attach.call(this, instance);
  };
  RosterBatches.prototype.detach = function (instance) {
    models.delete(instance);
    return detach.call(this, instance);
  };
  const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
  const { applySnapshot } = EchoRenderer.prototype;
  EchoRenderer.prototype.applySnapshot = function (snapshot) {
    window.hudChart = this;
    return applySnapshot.call(this, snapshot);
  };

  const finishes = (model) => {
    const found = new Set();
    model.template.root.traverse(({ material }) => {
      for (const one of [material].flat()) if (one) found.add(one);
    });
    return [...found];
  };
  const decode = (byte) => {
    const c = byte / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const encode = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  /**
   * A plate's texture without its numbers: its alpha is the light their paint gives, in the ink the
   * finish hands its program. Null on a tree before #2309, whose finishes hand it none.
   */
  const unnumbered = new Map();
  const withoutNumbers = (finish, map) => {
    if (unnumbered.has(map)) return unnumbered.get(map);
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
    try {
      finish.onBeforeCompile(shader, null);
    } catch {
      // The paint's hook has run by then: High's, which follow it, want three's own text.
    }
    const paint = shader.uniforms.uFigurePaint?.value;
    let copy = null;
    if (paint !== undefined) {
      const { data, width, height } = map.image;
      const bare = data.slice();
      for (let i = 0; i < bare.length; i += 4) {
        const given = data[i + 3] / 255;
        if (given === 0) continue;
        for (let c = 0; c < 3; c++)
          bare[i + c] = encode(Math.max(0, decode(data[i + c]) - given * paint[c]));
        bare[i + 3] = 0;
      }
      copy = new map.constructor(bare, width, height);
      const { name, colorSpace, wrapS, wrapT, anisotropy, flipY, magFilter, minFilter } = map;
      Object.assign(copy, { name, colorSpace, wrapS, wrapT, anisotropy, flipY });
      Object.assign(copy, { magFilter, minFilter, generateMipmaps: true, needsUpdate: true });
    }
    unnumbered.set(map, copy);
    return copy;
  };
  /** Take one part of the hull at a place out of the frame, or put every part back. */
  window.takeOut = (x, z, part) => {
    const off = ({ root }) => Math.hypot(root.position.x - x, root.position.z - z);
    const model = [...models].sort((a, b) => off(a) - off(b))[0];
    let told = true;
    for (const finish of finishes(model)) {
      if (finish.name === 'hazard_amber') finish.color.setScalar(part === 'gear' ? 0 : 1);
      else if (finish.map?.name?.startsWith('coats-')) {
        finish.userData.coats ??= finish.map;
        const bare = withoutNumbers(finish, finish.userData.coats);
        if (bare === null) told = false;
        finish.map = part === 'numbers' && bare !== null ? bare : finish.userData.coats;
      }
    }
    for (const { material, restIntensity } of model.emissives)
      material.emissiveIntensity = part === 'lamps' ? 0 : restIntensity;
    return { off: off(model), glow: model.glow, told };
  };
});
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 8000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 120000 });

for (let i = 0; ; i++) {
  if (i === 480) throw new Error('twenty hulls wanted: is STAGE=roster set?');
  await page.waitForTimeout(500);
  const ready = await page.evaluate((drawn) => {
    const p = window.__perspectiveProbe?.();
    return (
      p?.units >= 20 &&
      p.modelBacked >= p.units + p.structures - 1 &&
      !p.programHold.holding &&
      p.graphicsQuality.drawn === drawn &&
      window.hudChart !== undefined
    );
  }, quality);
  if (ready) break;
}
if (state !== 'rest') {
  // The staged hull of each kind: the Gantry launches craft, which take no order.
  const ids = await page.evaluate(() =>
    window.hudChart.units
      .filter(({ y }) => y >= 2000 && y < 3300)
      .sort((a, b) => a.id - b.id)
      .filter(({ kind }, i, all) => all.findIndex((unit) => unit.kind === kind) === i)
      .map(({ id }) => id)
  );
  const pick = (chosen) =>
    page.evaluate((these) => {
      const { selected } = window.hudChart;
      selected.clear();
      for (const id of these) selected.add(id);
      window.hudChart.onSelectionChanged();
    }, chosen);
  const quiet = () =>
    page
      .waitForFunction(
        (these) =>
          window.hudChart.units.filter(({ id }) => these.includes(id)).every(({ sig }) => sig < 9),
        ids,
        { timeout: 15000 }
      )
      .then(
        () => true,
        () => false
      );
  // A match that is not live yet drops the press, so it is pressed until the server has them so.
  let taken = false;
  for (let i = 0; i < 6 && !taken; i++) {
    await pick(ids);
    await page.keyboard.press(KEYS[state]);
    taken = await quiet();
  }
  if (!taken) throw new Error('the order to go quiet never took');
  await pick([]);
}
await page.setViewportSize({ width: 640, height: 360 });
await page.evaluate(() => {
  const [world, ...over] = document.querySelectorAll('canvas');
  for (const canvas of over) canvas.style.visibility = 'hidden';
  for (const el of document.body.querySelectorAll('*'))
    if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
      el.style.visibility = 'hidden';
});

const drawn = async (frames) => {
  await page.evaluate(
    (n) =>
      new Promise((ok) => {
        const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    frames
  );
  // A GPU draws those frames before a new view's light has settled (../step-1/frames.mjs).
  if (process.env.HEADED === '1') await page.waitForTimeout(frames > 2 ? 700 : 150);
};
const luma = (pixels, i) => 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
const at = (sorted, share) =>
  sorted.length ? Math.round(sorted[Math.floor(share * (sorted.length - 1))]) : null;

const hulls = (await page.evaluate(() => window.__perspectiveLamps().units))
  .filter(({ zM, name }) => zM >= 2000 && zM < 3300 && (!asked || asked.split(',').includes(name)))
  .sort((a, b) => a.id - b.id)
  .filter(({ name }, i, all) => all.findIndex((other) => other.name === name) === i)
  .sort((a, b) => a.restSig - b.restSig);
const rows = [];
for (const { name, restSig, sig, xM, zM, depthM } of hulls) {
  await page.evaluate(
    ([x, z, yawDeg, pitchDeg, focusDepthM]) =>
      window.__perspectiveCamera(x, z, 125, { yawDeg, pitchDeg, focusDepthM }),
    [xM, zM, yaw, pitch, depthM]
  );
  await drawn(5);
  const frames = {};
  let glow;
  let told;
  for (const part of ['nothing', 'gear', 'numbers', 'lamps', 'nothing again']) {
    ({ glow, told } = await page.evaluate(([x, z, out]) => window.takeOut(x, z, out), [xM, zM, part])); // prettier-ignore
    await drawn(2);
    frames[part] = decodeRgb(await page.screenshot()).pixels;
  }
  const seen = { gear: [], numbers: [], lamps: [] };
  for (let i = 0; i < frames.nothing.length; i += 3) {
    const whole = luma(frames.nothing, i);
    const lost = (part) => whole - luma(frames[part], i);
    if (Math.abs(lost('nothing again')) > 3) continue;
    const drew = (part, share) => lost(part) > 6 && lost(part) > share * whole;
    if (drew('gear', 0.4)) seen.gear.push(whole);
    else if (drew('numbers', 0.4)) seen.numbers.push(whole);
    else if (drew('lamps', 0.25)) seen.lamps.push(whole);
  }
  for (const list of Object.values(seen)) list.sort((a, b) => a - b);
  const row = {
    name,
    restSig,
    sig: Number(sig.toFixed(1)),
    glow: Number(glow.toFixed(3)),
    gear: { pixels: seen.gear.length, brightTenth: at(seen.gear, 0.9) },
    numbers: told ? { pixels: seen.numbers.length, brightTenth: at(seen.numbers, 0.9) } : null,
    lamps: { pixels: seen.lamps.length, middle: at(seen.lamps, 0.5) },
  };
  rows.push(row);
  const paint = Math.max(row.gear.brightTenth ?? 0, row.numbers?.brightTenth ?? 0);
  row.over = paint > row.lamps.middle;
  console.log(
    `${name.padEnd(20)} rests at ${String(restSig).padStart(2)}, now ${String(row.sig).padStart(4)}: ` +
      `gear ${String(row.gear.brightTenth).padStart(3)}, numbers ${String(row.numbers?.brightTenth ?? '-').padStart(3)}, ` +
      `lamps ${String(row.lamps.middle).padStart(3)}${row.over ? '  OVER' : ''}`
  );
}
console.log(
  `\n${quality}, ${state}: the paint is over the lamps on ${rows.filter(({ over }) => over).length} of ${rows.length}`
);
writeFileSync(OUT, `${JSON.stringify({ quality, state, yaw, pitch, rows }, null, 2)}\n`);
await browser.close();
