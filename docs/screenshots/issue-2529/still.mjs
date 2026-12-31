// How far the campaign board moves as each of its 29 missions is lit (docs/ui-ux.md §14, "The caption
// keeps room for the longest line"). With the client's dev server up:
//   node docs/screenshots/issue-2529/still.mjs [<url>]
//     rests a pointer 4 px inside the head and the foot of every slot, in two loose windows and two
//     tight ones, at the smallest and the largest UI scale, and exits 1 if anything moved. It stops
//     if a mission was never lit, so no reading counts one it did not take. 45 s.
// Both read the board of a player who has finished the prologue. `--new` anywhere reads a new
// profile's instead, whose locked slots say one thing more (#2473).
//   node docs/screenshots/issue-2529/still.mjs frames <dir> [<url>]
//     the board at rest and with Radicals lit, whose line is the longest, over the world it stands on.
// The reading asks for no world and paints no glass. Neither takes any room, and a software
// rasteriser spends most of a frame on them.
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
const { chromium } = createRequire(import.meta.url)(`${root}/playwright/index.js`);
const fresh = process.argv.includes('--new');
const args = process.argv.slice(2).filter((one) => one !== '--new');
const frames = args[0] === 'frames';
const url = args[frames ? 2 : 0] ?? 'http://localhost:5173/';
const EDGE = 4;
const FRAMES = 8;
const browser = await chromium.launch({ args: ['--no-sandbox'] });

/** The board, open in a window of its own, with nothing under the pointer. */
async function open([width, height], uiScale, bare) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.addInitScript(
    ([uiScale, bare, fresh]) => {
      localStorage.setItem('echoes.settings', JSON.stringify({ version: 1, uiScale }));
      if (!fresh) {
        const missions = { 'prologue-sorrowgate': { outcome: 0 } };
        localStorage.setItem('echoes.progression', JSON.stringify({ version: 1, missions }));
      }
      if (!bare) return;
      const context = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind.startsWith('webgl') ? null : context.call(this, kind, ...rest);
      };
    },
    [uiScale, bare, fresh]
  );
  await page.goto(url);
  await page.getByRole('button', { name: /^Campaign/ }).click();
  await page.mouse.move(1, 1);
  await page.waitForSelector('.campaign-slot');
  await page.evaluate(() => document.fonts.ready);
  if (bare) await page.addStyleTag({ content: '.glass-backing, .port-fall { display: none }' });
  return page;
}

/**
 * The next `count` frames: where every slot, the chart and the pane's foot stand in each, and the
 * line the caption draws.
 */
const watch = (page, count) =>
  page.evaluate(async (count) => {
    const seen = [];
    while (seen.length < count) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const things = document.querySelectorAll('.campaign-slot, .campaign-chart, .menu-foot');
      const lines = [...document.querySelectorAll('.campaign-chart-line')];
      seen.push({
        at: [...things].flatMap((one) => [one.getBoundingClientRect()].flatMap((b) => [b.x, b.y])),
        line: lines.find((one) => getComputedStyle(one).visibility === 'visible')?.textContent,
      });
    }
    const body = document.querySelector('.campaign-body').getBoundingClientRect().height;
    const tight = document.querySelector('.menu-panel').classList.contains('tight');
    return { seen, body, tight };
  }, count);
const farthest = (a, b) => Math.max(...a.at.map((value, i) => Math.abs(value - b.at[i])));

/** One window at one scale: the missions that move the board, and how often a still pointer does. */
async function read(size, uiScale) {
  const page = await open(size, uiScale, true);
  const slots = page.locator('.campaign-slot');
  const moved = new Map();
  let worst = { times: 0 };
  let rest;
  for (let i = 0; i < 29; i++) {
    const slot = slots.nth(i);
    const title = await slot.locator('.campaign-slot-title').textContent();
    const line = await slot.locator('.campaign-slot-line').textContent();
    for (const edge of ['head', 'foot']) {
      await page.mouse.move(1, 1);
      // A narrow window scrolls the board sideways, and a pointer off the window lights nothing.
      await slot.scrollIntoViewIfNeeded();
      rest = await watch(page, 3);
      const still = rest.seen.at(-1);
      const box = await slot.boundingBox();
      await page.mouse.move(
        box.x + box.width / 2,
        edge === 'head' ? box.y + EDGE : box.y + box.height - EDGE
      );
      const { seen } = await watch(page, FRAMES);
      if (!seen.some((one) => one.line === line)) {
        throw new Error(`${size.join('x')}: a pointer at the ${edge} of ${title} never lit it`);
      }
      const far = Math.max(...seen.map((one) => farthest(one, still)));
      if (far > 0.05) moved.set(i, { title, far: Math.max(far, moved.get(i)?.far ?? 0) });
      const steps = [still, ...seen];
      const times = seen.filter((one, k) => farthest(one, steps[k]) > 0.05).length;
      if (times > worst.times) worst = { times, title, edge };
    }
  }
  await page.context().close();
  const far = [...moved.values()].sort((a, b) => b.far - a.far);
  const at = `${size.join('x')} ${rest.tight ? 'tight' : 'loose'} at ${uiScale * 100} %`;
  const board = `the board's body ${rest.body.toFixed(1)} px at rest`;
  if (far.length === 0) return { at, line: `${board}, and no mission of 29 moves it` };
  const names = far.slice(0, 5).map((one) => `${one.title} ${one.far.toFixed(1)}`);
  const pointer = `a still pointer moved it ${worst.times} times in ${FRAMES} frames, at the ${worst.edge} of ${worst.title}`;
  return {
    at,
    bad: true,
    line: `${board}, moved by ${far.length} of 29: ${names.join(', ')} px; ${pointer}`,
  };
}

if (frames) {
  const dir = args[1];
  mkdirSync(dir, { recursive: true });
  for (const size of [
    [1440, 900],
    [1024, 768],
  ]) {
    const page = await open(size, 1, false);
    const drawn = () => {
      const world = window.__perspectiveProbe?.()?.world;
      return world?.overviewDrawn && world.detailPending === 0;
    };
    await page.waitForFunction(drawn, null, { timeout: 60_000, polling: 200 });
    await page.waitForTimeout(3_000);
    await page.screenshot({ path: `${dir}/${size[0]}-rest.png` });
    await page
      .locator('.campaign-slot', { has: page.getByText('Radicals', { exact: true }) })
      .hover();
    await page.waitForTimeout(1_000);
    await page.screenshot({ path: `${dir}/${size[0]}-radicals.png` });
    await page.context().close();
  }
} else {
  const jobs = [
    [1440, 900],
    [1280, 720],
    [1024, 768],
    [640, 900],
  ].flatMap((size) => [0.75, 2].map((uiScale) => [size, uiScale]));
  const lines = jobs.map(() => null);
  const queue = jobs.map((job, i) => [job, i]);
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        lines[next[1]] = await read(...next[0]);
      }
    })
  );
  for (const { at, line } of lines) console.log(`${at}: ${line}`);
  process.exitCode = lines.some((one) => one.bad) ? 1 : 0;
}
await browser.close();
