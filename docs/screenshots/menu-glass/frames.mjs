// The menus in the HUD's glass, photographed. With the dev servers up:
//   node docs/screenshots/menu-glass/frames.mjs <out dir> port
//     every screen of the port, at twice the pixels
//   node docs/screenshots/menu-glass/frames.mjs <out dir> match <navy 0-3> [faces]
//     the ready room, the esc menu's faces, a mission's card staged over the
//     match, the match's result and the menu over that; `faces` is a list of
//     lobby,first,menu,leave,settings,controls,mission,result
//   node docs/screenshots/menu-glass/frames.mjs <out dir> mission
//     a mission's card beside the mission log, over the tutorial at 1,280 by 720
// The server seats two matches at a time for one address and holds a left seat
// for 90 seconds, so restart it between batches.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out, part, navy = '0', faces] = process.argv.slice(2);
const wants = (face) => faces === undefined || faces.split(',').includes(face);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({
  viewport: part === 'mission' ? { width: 1280, height: 720 } : { width: 1440, height: 900 },
  deviceScaleFactor: part === 'port' ? 2 : 1,
  reducedMotion: 'reduce',
});
const errors = [];
page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
page.on('pageerror', (error) => errors.push(error.message));
await page.addInitScript(
  (holdFirst) => {
    window.localStorage.setItem(
      'echoes.settings',
      JSON.stringify({ version: 1, graphicsQualityChosen: true, graphicsQuality: 'low' })
    );
    if (!holdFirst) return;
    // The room's first snapshots arrive within a fifth of a second. Held here
    // until `__let`, so the HUD before them can be photographed.
    const own = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
    Object.defineProperty(WebSocket.prototype, 'onmessage', {
      ...own,
      set(listen) {
        own.set.call(this, (event) => {
          const head = new Uint8Array(event.data instanceof ArrayBuffer ? event.data : 0).slice(
            0,
            14
          );
          const echo = String.fromCharCode(...head).includes('echo');
          if (window.__let !== true && echo) return;
          listen.call(this, event);
        });
      },
    });
  },
  part === 'match' && wants('first') && faces !== undefined
);

const press = (name) => page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
const settle = (ms = 700) => page.waitForTimeout(ms);
const shot = async (name) => {
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(`shot: ${name}`);
};
const home = async () => {
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.menu-screen');
};
const escape = async () => {
  await page.keyboard.press('Escape');
  await settle(250);
};

const PORT = [
  ['title', []],
  ['settings', ['Settings']],
  ['controls', ['Settings', 'Controls']],
  ['setup', ['Solo game']],
  ['browse', ['Multiplayer']],
  ['credits', ['Credits']],
  ['briefing', ['Tutorial']],
  ['board', ['Campaign']],
  ['record', ['Campaign', 'The record']],
];

/**
 * A mission's card: the client's own component over this match, in the seat's
 * glass, since no mission ends in the time a drive has. React is found among
 * what the page has loaded, or the card's hooks would run in a second React.
 */
async function mission(name) {
  await page.evaluate(async () => {
    const loaded = (name) =>
      performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .find((url) => url.includes(`/deps/${name}.js`));
    const React = (await import(loaded('react'))).default;
    const { createRoot } = (await import(loaded('react-dom_client'))).default;
    const { MissionResult } = await import('/src/game/MissionResult.tsx');
    const { DressContext } = await import('/src/game/GlassBacking.tsx');
    const { HUD_DRESS } = await import('/src/game/hudDress.ts');
    const under = document.querySelector('.game-under');
    const host = document.createElement('div');
    host.id = 'staged';
    host.style.display = 'contents';
    under.append(host);
    const nothing = () => {};
    const tenders = 'Both tenders reach the Upper Concourse.';
    const result = {
      missionId: 'prologue-sorrowgate',
      outcome: 1,
      epilogue:
        'One tender is through. The rest are in the record. The count will be read in this ' +
        'chamber when there is a chamber, and until then it stands as read.',
      objectives: [
        { id: 'tenders', text: tenders, status: 2, progress: { done: 1, of: 2 } },
        { id: 'quiet', text: 'The flight stays under twenty.', status: 1 },
      ],
    };
    const doors = { ready: false, onAgain: nothing, onExitToMenu: nothing, onRecord: nothing };
    window.__staged = createRoot(host);
    window.__staged.render(
      React.createElement(
        DressContext.Provider,
        { value: HUD_DRESS[under.dataset.dress] },
        React.createElement(MissionResult, { result, ...doors })
      )
    );
  });
  await page.waitForSelector('.mission-result-card');
  await settle(900);
  await shot(name);
  await page.evaluate(() => {
    window.__staged.unmount();
    document.getElementById('staged').remove();
  });
}

if (part === 'mission') {
  await page.goto('http://localhost:5173/?mission=prologue-sorrowgate');
  await page.waitForSelector('.mission-log', { timeout: 60_000 });
  await settle(1_500);
  await mission('mission-1280');
} else if (part === 'port') {
  for (const [screen, doors] of PORT) {
    await home();
    for (const door of doors) await press(door);
    // The board's world is drawn once its code has loaded.
    await settle(screen === 'board' ? 12_000 : 900);
    await shot(screen);
  }
} else {
  await home();
  await press('Solo game');
  await page.click('.menu-commit');
  await page.waitForSelector('.lobby-ready', { timeout: 45_000 });
  await settle();
  await page.locator('.lobby-faction').nth(Number(navy)).click();
  await page.waitForFunction(
    (i) => document.querySelectorAll('.lobby-faction')[i]?.classList.contains('mine'),
    Number(navy)
  );
  // An opponent, or the menu offers no Resign and the match no result.
  await page.click('.lobby-add-ai');
  await page.waitForSelector('.lobby-roster-row.ai');
  await settle();
  if (wants('lobby')) await shot('lobby');
  await page.click('.lobby-ready');
  await page.waitForSelector('.lobby', { state: 'detached', timeout: 45_000 });
  if (faces !== undefined && wants('first')) {
    await settle(1_500);
    await shot('first');
    await page.evaluate(() => (window.__let = true));
  }
  await settle(4_000);
  if (wants('mission')) await mission('mission');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.esc-menu');
  await settle();
  if (wants('menu')) await shot('menu');
  if (wants('leave')) {
    await press('Return to port');
    await settle();
    await shot('leave');
    await escape();
  }
  if (wants('settings') || wants('controls')) {
    await press('Settings');
    await settle();
    if (wants('settings')) await shot('settings');
    if (wants('controls')) {
      await press('Controls');
      await settle();
      await shot('controls');
      await escape();
    }
    await escape();
  }
  if (wants('result')) {
    await press('Resign');
    await press('Give up the match');
    await page.waitForSelector('.result', { timeout: 20_000 });
    await settle(1_200);
    await shot('result');
    await page.keyboard.press('Escape');
    await settle();
    await shot('menu-over-result');
  }
}
console.log(errors.length ? `console errors:\n${errors.join('\n')}` : 'console errors: none');
await browser.close();
