/**
 * What still burns on a Directorate hull with every lamp switched off (#2297).
 *
 *   git apply docs/screenshots/issue-2248/step-3/staging.patch
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2248/step-3/lamps-out.mjs [yards|all|Name,Name]
 *
 * The patch stands the fourteen hulls 260 m apart or more. Its `?dark` puts out every lamp and beam,
 * dulls the lit lamps' own glass, and clears the drifting life and the wakes, which are lamps too.
 * Turns right round each hull at High, 110 m off, in steps of `STEP` degrees (10) at each pitch in
 * `PITCH` (18 and 22), and counts the pixels over luma 200 of 255 in a 480 x 270 frame. Nothing there
 * is lit of itself, so what is counted is a surface mirroring a light of the rig. Only the box the
 * hull itself fills is counted, since its neighbours and the base stand behind it and burn on their
 * own account. A view burns at 12 pixels or more, and one that does is counted twice again, 20 frames
 * apart, and the least of the three stands: a mirror stays, where the first frames after a turn can
 * run bright and a mote drifts by.
 *
 * `GLASS=1` puts the lights out and leaves every lamp the glass its file gives it, so it counts what a
 * silent ship's lamps mirror (#2329). Without it the count is blind to that. `yards` counts the eight
 * structures in place of the hulls, each from yards.mjs's distance, and `all` both: start the servers
 * with STAGE=yards.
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
import { YARDS } from './yards.mjs';

const tool = (name) => import(pathToFileURL(resolve('tools/hull-models', name)).href);
const { decodeRgb } = await tool('png.mjs');
const { readGlb } = await tool('glb.mjs');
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
const [WIDTH, HEIGHT] = [480, 270];
/** packages/frontend/src/game/readability.ts, CONN_FOV_DEG. */
const FOV_DEG = 40;
const AWAY_M = 110;

const asked = process.argv[2] ?? 'hulls';
const named = ['hulls', 'yards', 'all'].includes(asked) ? null : asked.split(',');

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
const dark = process.env.GLASS === '1' ? 'dark=glass' : 'dark';
await page.goto(`http://localhost:5173/?map=ventfront-divide&${dark}`, {
  waitUntil: 'domcontentloaded',
});
await page.waitForSelector('.lobby', { timeout: 120000 });
await page.locator('.lobby-faction', { hasText: NAVY }).click();
await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY}")`, { timeout: 8000 });
await page.click('.lobby-ready');
await page.waitForSelector('.lobby', { state: 'detached', timeout: 120000 });
console.log('in the match');
await page.setViewportSize({ width: WIDTH, height: HEIGHT });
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
  .map(({ name, xM, zM, depthM }) => [name, xM, zM, depthM, AWAY_M]);
const yards = Object.entries(YARDS).map(([name, at]) => [name, ...at]);
const wanted = named
  ? [...hulls, ...yards].filter(([name]) => named.includes(name))
  : { hulls, yards, all: [...hulls, ...yards] }[asked];
// On a GPU the models are in before the match lets go of its opening view (capture.mjs), so the
// camera is sent once and given two seconds before the count.
await page.evaluate(([, x, z]) => window.__perspectiveCamera(x, z, 6000), wanted[0]);
await page.waitForTimeout(2000);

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
/** Every corner of a hull, about the middle of its own box, as the game hangs it; bow to +x. */
const pointsOf = (name) => {
  const slug = name.toLowerCase().replace(/ /g, '-');
  const points = [];
  for (const { positions } of readGlb(`docs/concept-art/models/${slug}-directorate.glb`).parts)
    for (let i = 0; i < positions.length; i += 3) points.push(positions.slice(i, i + 3));
  const middle = [0, 1, 2].map((axis) => {
    let [low, high] = [Infinity, -Infinity];
    for (const point of points)
      [low, high] = [Math.min(low, point[axis]), Math.max(high, point[axis])];
    return (low + high) / 2;
  });
  return points.map((point) => [0, 1, 2].map((axis) => point[axis] - middle[axis]));
};
/** The box those points fill in the frame, and two pixels more: `[x0, y0, x1, y1]`. */
const boxOf = (points, yawDeg, pitchDeg) => {
  const [yaw, pitch] = [yawDeg, pitchDeg].map((deg) => (deg * Math.PI) / 180);
  const back = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const up = [
    back[1] * right[2] - back[2] * right[1],
    back[2] * right[0] - back[0] * right[2],
    back[0] * right[1] - back[1] * right[0],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const px = HEIGHT / 2 / Math.tan((FOV_DEG * Math.PI) / 360);
  let [x0, y0, x1, y1] = [WIDTH, HEIGHT, 0, 0];
  for (const point of points) {
    const scale = px / (AWAY_M - dot(point, back));
    const x = WIDTH / 2 + dot(point, right) * scale;
    const y = HEIGHT / 2 - dot(point, up) * scale;
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  return [
    Math.max(0, Math.floor(x0) - 2),
    Math.max(0, Math.floor(y0) - 2),
    Math.min(WIDTH, Math.ceil(x1) + 2),
    Math.min(HEIGHT, Math.ceil(y1) + 2),
  ];
};
/** The same for a structure, as the page reads it: how high the ground bears it, only the page knows. */
const yardBox = async (x, z) => {
  const { x0, y0, x1, y1 } = await page.evaluate(
    ([a, b]) =>
      window.__perspectiveLamps().structures.find(({ xM, zM }) => Math.hypot(xM - a, zM - b) < 50)
        .screen,
    [x, z]
  );
  return [Math.max(0, x0), Math.max(0, y0), Math.min(WIDTH, x1), Math.min(HEIGHT, y1)];
};
/** The pixels in a box of the frame as it stands that only a lamp should reach. */
const bright = async ([x0, y0, x1, y1]) => {
  // A match whose connection drops lays dark glass over the world, and would count as dark.
  if (await page.locator('.game-overlay').count()) throw new Error('the match lost its connection');
  const { pixels } = decodeRgb(await page.screenshot());
  let over = 0;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const i = 3 * (y * WIDTH + x);
      if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] > BRIGHT) over++;
    }
  return over;
};

let views = 0;
let burning = 0;
let burnt = 0;
for (const [name, x, z, depth, awayM] of wanted) {
  const points = name in YARDS ? null : pointsOf(name);
  let hot = 0;
  let worst = 0;
  let where = '';
  let first = true;
  for (const pitch of PITCHES)
    for (let yaw = 0; yaw < 360; yaw += STEP) {
      await page.evaluate(
        ([a, b, d, yawDeg, pitchDeg, focusDepthM]) =>
          window.__perspectiveCamera(a, b, d, { yawDeg, pitchDeg, focusDepthM }),
        [x, z, awayM, yaw, pitch, depth]
      );
      await settle(first ? 20 : 3);
      first = false;
      const box = points ? boxOf(points, yaw, pitch) : await yardBox(x, z);
      let count = await bright(box);
      for (let again = 0; again < 2 && count >= BURNS; again++) {
        await settle(20);
        count = Math.min(count, await bright(box));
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
