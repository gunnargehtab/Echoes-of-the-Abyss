// What stands on screen from the click to the HUD, logged at every change, on five ways into
// a match. With the dev servers up:
//   node docs/screenshots/menu-glass/join.mjs
//     1. the tutorial, joined
//     2. the page reloaded, and that seat resumed
//     3. a second match in one page, joined while its tab is hidden and runs no frame
//     4. a match that ended while its player was away, resumed
//     5. another such, with the menu opened in the wait
// A gap is water with no notice, no menu, no ready room and no HUD, a HUD before its glass, a
// floating panel before its navy, a menu under the notice, a result on no glass, under the
// notice or with buttons that answer nothing, or a wait still up after a minute. It prints each
// and exits 1 on any. A page error is printed too: a development build can stop drawing on one
// of its own (#2348), and that reads as a wait with no end.
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const HOME = 'http://localhost:5173/';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const open = async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(() => {
    window.localStorage.setItem(
      'echoes.settings',
      JSON.stringify({ version: 1, graphicsQualityChosen: true, graphicsQuality: 'low' })
    );
    // A tab nobody is looking at: its frames wait, and its socket does not.
    const frame = window.requestAnimationFrame.bind(window);
    const waiting = [];
    window.requestAnimationFrame = (then) => (window.__hidden ? waiting.push(then) : frame(then));
    window.__show = () => {
      window.__hidden = false;
      waiting.splice(0).forEach((then) => frame(then));
    };
    window.__log = [];
    const find = (selector) => document.querySelector(selector);
    const look = () => {
      const canvas = find('.game-host');
      const result = find('.result-panel');
      const now = {
        at: Math.round(performance.now()),
        match: find('.game-root') !== null,
        notice: find('.game-overlay h2')?.textContent ?? null,
        room: find('.lobby') !== null,
        hud: canvas !== null && getComputedStyle(canvas).visibility !== 'hidden',
        glass: find('.glass-host .glass-pane') !== null,
        panels: document.querySelectorAll('.contact-log, .objectives, .mission-log').length,
        navy: find('.game-under')?.dataset.dress ?? null,
        result: result && (result.querySelector('.glass-pane') ? 'in glass' : 'on none'),
        menu: find('.esc-menu') !== null,
        inert: find('.game-under')?.inert ?? false,
      };
      const key = ({ at, ...rest }) => JSON.stringify(rest);
      const last = window.__log.at(-1);
      if (last === undefined || key(last) !== key(now)) window.__log.push(now);
      frame(look);
    };
    frame(look);
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  page error: ${error.message}`));
  return page;
};

let gaps = 0;
/** The way in just taken, up to `sign`: what stood on screen, and any gap in it. */
const report = async (page, what, sign = '.contact-log') => {
  console.log(what);
  const came = await page.waitForSelector(sign, { timeout: 60_000 }).then(
    () => true,
    () => false
  );
  await page.waitForTimeout(1_500);
  for (const now of await page.evaluate(() => window.__log.splice(0))) {
    const bare = now.match && now.notice === null && !now.menu && !now.room && !now.hud;
    const early = (now.hud && !now.glass) || (now.panels > 0 && now.navy === null);
    const covered =
      (now.notice !== null && (now.menu || now.result !== null)) ||
      now.result === 'on none' ||
      (now.result !== null && now.inert);
    if (bare || early || covered) gaps++;
    console.log(`  ${bare || early || covered ? 'GAP' : ' ok'} ${JSON.stringify(now)}`);
  }
  if (came) return;
  gaps++;
  console.log(`  GAP nothing answers ${sign} after a minute`);
};
const door = (page, name) => page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
/** Take a door in a tab nobody is looking at: seated, and not a frame of the match drawn. */
const unseen = async (page, take) => {
  await page.evaluate(() => {
    window.__log.length = 0;
    window.__hidden = true;
  });
  await take();
  await page.waitForFunction(
    () => document.querySelector('.game-under')?.dataset.dress !== undefined,
    undefined,
    { timeout: 60_000, polling: 100 }
  );
  await page.waitForTimeout(1_000);
};
const leave = async (page) => {
  await page.keyboard.press('Escape');
  await door(page, 'Return to port');
  await page.click('.esc-menu-abandon');
  await page.waitForSelector('.title-entry');
};
/** A match of two that ends while `away` is gone from it, up to its `Resume match`. */
const endedMeanwhile = async (away) => {
  const stays = await open();
  for (const player of [away, stays]) {
    await player.goto(`${HOME}?map=ventfront-divide`, { waitUntil: 'domcontentloaded' });
    await player.waitForSelector('.lobby-ready', { timeout: 60_000 });
  }
  await away.waitForFunction(() => document.querySelectorAll('.lobby-roster-row').length === 2);
  for (const player of [away, stays]) await player.click('.lobby-ready');
  await away.waitForSelector('.contact-log', { timeout: 60_000 });
  await away.goto(HOME, { waitUntil: 'domcontentloaded' });
  await away.getByRole('button', { name: /^Resume match/ }).waitFor();
  await stays.keyboard.press('Escape');
  await door(stays, 'Resign');
  await stays.click('.esc-menu-abandon');
  await stays.waitForSelector('.result-panel', { timeout: 30_000 });
  // The one who stayed is done, and a software rasteriser has one match to draw.
  await stays.close();
};

const page = await open();
await page.goto(HOME, { waitUntil: 'domcontentloaded' });
await door(page, 'Tutorial');
await page.click('.menu-commit');
await page.waitForSelector('.contact-log', { timeout: 60_000 });
await report(page, '1. the tutorial, joined');

await page.reload({ waitUntil: 'domcontentloaded' });
await door(page, 'Resume match');
await report(page, '2. its seat, resumed');

await leave(page);
await door(page, 'Tutorial');
await unseen(page, () => page.click('.menu-commit'));
await page.evaluate(() => window.__show());
await report(page, '3. a second match in the page, seated before its first frame');
await leave(page);

await endedMeanwhile(page);
await door(page, 'Resume match');
await report(page, '4. a match that ended meanwhile, resumed', '.result-panel');

await endedMeanwhile(page);
await unseen(page, () => door(page, 'Resume match'));
await page.keyboard.press('Escape');
await page.waitForSelector('.esc-menu');
await page.evaluate(() => window.__show());
await report(page, '5. another, with the menu opened in the wait', '.result-panel');

console.log(gaps === 0 ? 'no gap' : `${gaps} gaps`);
await browser.close();
process.exit(gaps === 0 ? 0 : 1);
