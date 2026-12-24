/**
 * What still burns on a Directorate hull with every lamp switched off (#2297).
 *
 *   git apply docs/screenshots/issue-2248/step-3/staging.patch
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2248/step-3/lamps-out.mjs [Name,Name]
 *
 * The patch stands the fourteen hulls 260 m apart or more, so no hull is counted with another, and
 * its `?dark` puts out every lamp and beam, dulls the lit lamps' own glass, and clears the drifting
 * life and the wakes, which are lamps too. Turns right round each hull at High, 110 m off, in steps
 * of `STEP` degrees (10) at each pitch in `PITCH` (18 and 22), and counts the pixels over luma 200
 * of 255 in a 480 x 270 frame. Nothing there is lit of itself, so what is counted is a surface
 * mirroring a light of the rig. A view burns at 12 pixels or more, and one that does is counted
 * twice again, 20 frames apart, and the least of the three stands: a mirror stays, where the first
 * frames after a turn can run bright and a mote drifts by. The top 60 rows are left out, since the
 * base stands there behind the fleet and its steel is not a hull's.
 *
 * issue-2296's count for another navy. issue-2280's six bearings, 60 degrees apart, step over a flat
 * plate's flash. Two minutes a hull on a software rasteriser: two runs may share a server, the
 * second started once the first is in its match. `HEADED=1 CHANNEL=msedge` counts on a desktop's GPU
 * through an installed browser (../step-1/gpu/run.sh, `lamps-out-before` and `lamps-out-after`).
 * Run it from the repository's root, wherever this file stands.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { decodeRgb } = await import(pathToFileURL(resolve('tools/hull-models/png.mjs')).href);
const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

const NAVY = 'Abyssal Directorate';
const HULLS = 14;
const PITCHES = (process.env.PITCH ?? '18,22').split(',').map(Number);
const STEP = Number(process.env.STEP ?? 10);
const BRIGHT = 200;
const BURNS = 12;
const WIDTH = 480;
const TOP = 60;

const named = process.argv[2]?.split(',');

const browser = await playwright.chromium.launch({
  headless: process.env.HEADED !== '1',
  ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
});
const context = await browser.newContext({
  viewport: { width: 960, height: 540 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
await context.addInitScript(() =>
  window.localStorage.setItem(
    'echoes.settings',
    JSON.stringify({ version: 1, graphicsQuality: 'high', graphicsQualityChosen: true })
  )
);
const page = await context.newPage();
await page.goto('http://localhost:5173/?map=ventfront-divide&dark', {
  waitUntil: 'domcontentloaded',
});
await page.waitForSelector('.lobby', { timeout: 120000 });
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 8000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 120000 });
console.log('in the match');
await page.setViewportSize({ width: WIDTH, height: 270 });
await page.evaluate(() => {
  const [world, ...over] = document.querySelectorAll('canvas');
  for (const canvas of over) canvas.style.visibility = 'hidden';
  for (const el of document.body.querySelectorAll('*'))
    if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
      el.style.visibility = 'hidden';
});

const settled = async () => {
  for (let i = 0; i < 480; i++) {
    await page.waitForTimeout(500);
    const units = await page.evaluate(() => {
      const p = window.__perspectiveProbe?.();
      return p && p.modelBacked >= p.units + p.structures - 1 && !p.programHold.holding
        ? window.__perspectiveLamps().units
        : [];
    });
    if (units.length >= HULLS) return units;
  }
  throw new Error('fourteen hulls wanted: is staging.patch applied?');
};
const hulls = (await settled())
  .filter((unit) => unit.zM >= 2000)
  .sort((a, b) => a.zM - b.zM || a.xM - b.xM)
  // The Harvester every match opens with is a second of its kind.
  .filter((unit, i, all) => all.findIndex((other) => other.name === unit.name) === i)
  .map(({ name, xM, zM, depthM }) => [name, xM, zM, depthM, 110]);
const wanted = named ? hulls.filter(([name]) => named.includes(name)) : hulls;

/** Lets the light a view opens on settle: a frame or two, and more of them after a jump. */
const settle = (frames) =>
  page.evaluate(
    (n) =>
      new Promise((ok) => {
        const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
        step(n);
      }),
    frames
  );
/** The pixels of the frame as it stands that only a lamp should reach, under the base's rows. */
const bright = async () => {
  const { pixels } = decodeRgb(await page.screenshot());
  let over = 0;
  for (let i = 3 * TOP * WIDTH; i < pixels.length; i += 3)
    if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] > BRIGHT) over++;
  return over;
};

let views = 0;
let burning = 0;
let burnt = 0;
for (const [name, x, z, depth, distance] of wanted) {
  let hot = 0;
  let worst = 0;
  let where = '';
  let first = true;
  for (const pitch of PITCHES)
    for (let yaw = 0; yaw < 360; yaw += STEP) {
      await page.evaluate(
        ([a, b, d, yawDeg, pitchDeg, focusDepthM]) =>
          window.__perspectiveCamera(a, b, d, { yawDeg, pitchDeg, focusDepthM }),
        [x, z, distance, yaw, pitch, depth]
      );
      await settle(first ? 20 : 3);
      first = false;
      let count = await bright();
      for (let again = 0; again < 2 && count >= BURNS; again++) {
        await settle(20);
        count = Math.min(count, await bright());
      }
      views++;
      if (count >= BURNS) hot++;
      if (count > worst) [worst, where] = [count, `, ${pitch}° yaw ${yaw}`];
    }
  burning += hot;
  if (hot) burnt++;
  console.log(
    `${name.padEnd(20)} ${hot} of ${(360 / STEP) * PITCHES.length} burn, worst ${worst}${where}`
  );
}
console.log(`\n${burning} of ${views} views burn, on ${burnt} of ${wanted.length} models`);
await browser.close();
