/**
 * The campaign board, and a launch from it read frame by frame across the join
 * (#2265; docs/world-map.md §7.5 and §7.6; docs/sorrowgate-arch-study.md §7,
 * "Baseline"). It launches its own browser, since run-game's driver is in a
 * match before a step runs.
 *
 *   TAG=launch VIEW_W=1920 VIEW_H=1080 \
 *     node docs/screenshots/issue-2265/board.mjs http://localhost:5173/ <dir> cold
 *
 * - `board`: the board with its menu hidden, and the regions its world draws in
 *   detail. The window's shape decides them.
 * - `cold`: a launch of the first slot, as a player makes it.
 * - `warm`: the same once Sorrowgate's baseline stands at the home frame, so the
 *   frame before the join is the baseline's whatever the machine.
 * - `door`: the Tutorial door, which has no travel.
 * - `return`: a cold launch, then Return to port: what stands in the last frame on
 *   the session's ground, and in the first on the baseline that takes its place.
 *
 * A launch reads the world's own canvas, no HUD, in every frame drawn at the home
 * frame: what stands, and the mean luma of `BANDS`, top to foot, over two side
 * columns clear of the arch. The left one takes in the edge of the service lock's
 * roof, which only the session draws. Frame 0 is the first on the session's ground.
 * `<TAG>.json` holds the readings and `<TAG>-<n>.png` frames -1 and 0. An address
 * holds two matches, so restart the server after every second launch.
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const [url, dir, mode] = process.argv.slice(2);
const TAG = process.env.TAG ?? mode;
const WIDTH = Number(process.env.VIEW_W ?? 1920);
const HEIGHT = Number(process.env.VIEW_H ?? 1080);
/** Rows of a frame read at 960 × 540, and the two columns' x. */
const BANDS = [[5, 30], [40, 60], [80, 110], [130, 170], [200, 250], [300, 350], [420, 480]];
const COLUMNS = [[20, 230], [730, 940]];
const AFTER = 14;

mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } })).newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
const world = () => page.evaluate(() => window.__perspectiveProbe().world);
/** Until the wanted details are drawn, and stay so for two seconds. */
const settled = (id, arch) =>
  page.waitForFunction(
    ([id, arch]) => {
      const w = window.__perspectiveProbe?.()?.world;
      const ok =
        w && w.detailPending === 0 && w.detailProps > 0 &&
        (id === null || (w.detailDrawn.includes(id) && w.detailLandmarks === arch));
      window.__settledAt = ok ? (window.__settledAt ?? performance.now()) : undefined;
      return ok && performance.now() - window.__settledAt > 2000;
    },
    [id, arch],
    { timeout: 150000, polling: 200 }
  );

await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('.menu-screen');
const development = () => page.evaluate(() => typeof window.__perspectiveLamps !== 'undefined');
if (mode !== 'door') {
  await page.getByRole('button', { name: 'Campaign' }).click();
  await page.waitForSelector('.campaign-board');
  await settled(null);
}
if (mode === 'board') {
  const w = await world();
  await page.addStyleTag({ content: '.menu-screen { visibility: hidden !important; }' });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(dir, `${TAG}.png`) });
  const { detailDrawn, detailProps, detailLandmarks, detailLandmarkTris } = w;
  const record = {
    url, viewport: [WIDTH, HEIGHT], development: await development(),
    detailDrawn, detailProps, detailLandmarks, detailLandmarkTris,
  };
  writeFileSync(join(dir, `${TAG}.json`), `${JSON.stringify(record)}\n`);
  console.log(JSON.stringify(record));
} else {
  if (mode === 'warm') {
    await page.evaluate(() => window.__perspectiveCamera(2550, 2150, 2600, { yawDeg: 0, pitchDeg: 55 }));
    await settled('sorrowgate', new URL(url).searchParams.get('arch-study') === '0' ? 0 : 1);
  }
  await (mode === 'door'
    ? page.getByRole('button', { name: /^Tutorial/ })
    : page.locator('.campaign-slot').first()
  ).click();
  await page.getByRole('region', { name: 'Briefing' }).waitFor();
  await page.evaluate(
    ({ BANDS, COLUMNS, AFTER }) => {
      const read = (window.__read = { frames: [], joined: -1 });
      const canvas = Object.assign(document.createElement('canvas'), { width: 960, height: 540 });
      const g = canvas.getContext('2d', { willReadFrequently: true });
      const luma = ([y0, y1]) => {
        let sum = 0;
        let n = 0;
        for (const [x0, x1] of COLUMNS) {
          const px = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
          for (let i = 0; i < px.length; i += 4, n++)
            sum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
        }
        return Number((sum / n).toFixed(2));
      };
      // Registered after the view's own callback, so the frame is drawn and not yet cleared.
      const again = () => setTimeout(() => requestAnimationFrame(frame), 0);
      const frame = () => {
        const p = window.__perspectiveProbe?.();
        const drawn = document.querySelector('.perspective-host canvas, .world-backdrop canvas');
        const w = p?.world;
        if (drawn && w && (w.sessionGround || Math.abs(p.distance - 2600) < 1)) {
          g.drawImage(drawn, 0, 0, 960, 540);
          const bands = BANDS.map(luma);
          if (bands.some((v) => v > 0)) {
            read.frames.push({
              ms: performance.now(), sessionGround: w.sessionGround,
              baseline: w.detailDrawn.includes('sorrowgate') ? { props: w.detailProps, landmarks: w.detailLandmarks } : null,
              props: p.props, landmarks: p.landmarks, bands, png: canvas.toDataURL('image/png'),
            });
            if (read.joined < 0 && w.sessionGround) read.joined = read.frames.length - 1;
            if (read.joined < 0) read.frames.splice(0, read.frames.length - 2);
          }
        }
        read.done = read.joined >= 0 && read.frames.length - read.joined >= AFTER;
        if (!read.done) again();
      };
      again();
    },
    { BANDS, COLUMNS, AFTER }
  );
  await page.getByRole('button', { name: 'Descend' }).click();
  await page.waitForFunction(() => window.__read.done, null, { timeout: 180000 });
  const { frames, joined } = await page.evaluate(() => window.__read);
  const start = frames[joined].ms;
  const readings = frames.map(({ png, ms, ...rest }, i) => {
    const n = i - joined;
    if (n === -1 || n === 0) writeFileSync(join(dir, `${TAG}-${n}.png`), Buffer.from(png.split(',')[1], 'base64'));
    return { frame: n, ms: Math.round(ms - start), ...rest };
  });
  const record = { url, mode, viewport: [WIDTH, HEIGHT], development: await development(), bands: BANDS, readings };
  writeFileSync(join(dir, `${TAG}.json`), `${JSON.stringify(record).replaceAll('{"frame"', '\n{"frame"')}\n`);
  const first = readings.find((r) => r.sessionGround && r.landmarks > 0);
  console.log(`${TAG}: frame 0 stands ${readings.find((r) => r.frame === 0).props} props;`,
    first ? `the arch stands from frame ${first.frame}, ${first.ms} ms in` : 'no arch stands');
  for (const r of readings.filter((r) => [-1, 0, 6].includes(r.frame))) console.log(String(r.frame).padStart(3), r.bands.map((v) => v.toFixed(2)).join('  '));
  if (mode === 'return') {
    await page.evaluate(() => {
      window.__swap = null;
      let last = null;
      const frame = () => {
        const p = window.__perspectiveProbe?.();
        const w = p?.world;
        if (w) {
          const now = {
            sessionGround: w.sessionGround, props: p.props, landmarks: p.landmarks,
            baseline: w.detailDrawn.includes('sorrowgate') ? { props: w.detailProps, landmarks: w.detailLandmarks } : null,
          };
          if (last?.sessionGround && !now.sessionGround) window.__swap = { last, first: now };
          last = now;
        }
        if (window.__swap === null) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Return to port/ }).click();
    await page.getByRole('button', { name: /Abandon the water/ }).click();
    await page.waitForFunction(() => window.__swap !== null, null, { timeout: 120000 });
    const swap = await page.evaluate(() => window.__swap);
    writeFileSync(join(dir, `${TAG}-swap.json`), `${JSON.stringify(swap)}\n`);
    console.log(`${TAG}: the swap back`, JSON.stringify(swap));
  }
}
console.log('console errors:', errors.length ? errors.slice(0, 5) : 'none');
await browser.close();
