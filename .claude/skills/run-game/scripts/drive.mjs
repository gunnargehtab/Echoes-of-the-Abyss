/**
 * Headless driver for the Echoes of the Abyss client.
 *
 * An agent in a container cannot open a browser window, so "running the game"
 * means pointing a headless Chromium at the Vite dev server and proving, with
 * screenshots, that a match actually rendered. This script owns the awkward
 * parts — resolving Playwright, knowing when the client is really connected,
 * failing loudly when the backend is down — so a caller only has to describe
 * the interaction it cares about.
 *
 * Usage:
 *   node .claude/skills/run-game/scripts/drive.mjs --out <dir> [--steps <file>] [--url <url>]
 *     [--entry solo|tutorial] [--faction 0-3] [--headed] [--channel msedge|chrome] [--solo]
 *
 * VIEW_W and VIEW_H move the 1440×900 viewport, and VIEW_DPR its device pixel
 * ratio (default 1): gate 6 reads GPU time at 1 and at 1.5, the conn view's cap.
 * UNPACED=1 turns vsync and the frame-rate limit off. Gate 6's GPU time is read
 * that way: paced at 60 fps the GPU idles at a low clock, and a timer query
 * then measures the clock as much as the frame (docs/screenshots/issue-1001/).
 * Its frame times are no frame budget, so a frame-time drive stays paced.
 * REDUCED_MOTION=1 starts the browser preferring reduced motion, which the
 * game takes as its default (docs/ui-ux.md §11): the camera sway, the snow
 * and the collar crackle hold still, so two shots of one view match.
 * SETTINGS_JSON='{"palette":"deuteranopia"}' seeds the page's stored settings
 * before it boots (settings/store.ts reads `echoes.settings` once), which is
 * how a capture takes a colour-vision palette: the settings panel is Pixi,
 * so no selector reaches it (#1637).
 * INIT_SCRIPT=<file> runs that script in the page before any of its own: what
 * stands in for something the browser lacks, or counts a GL call, must be there
 * before three first asks (docs/screenshots/issue-2259/links-init.js).
 * SHOW_SCROLLBARS=1 keeps the scrollbars a player sees. Headless Chromium is
 * launched with `--hide-scrollbars` by Playwright's defaults, so a scrolling
 * panel otherwise measures 15 px wider than it is (logFit.mjs, #1893).
 * RECORD_VIDEO=<dir> records the whole session as a WebM in that directory,
 * the viewport's size, and prints its path when the browser closes. It is
 * Playwright's screencast, VP8 at 25 fps and about 1 Mbit/s: a timing
 * reference for a clip, not the clip itself (docs/screenshots/issue-1674/
 * gpu.mjs), and a steps module gets `recordingStartedMs` to write offsets
 * into it, since a context records from its first page to its close.
 *
 * --solo drives the page that plays with no server (#2515), which --url must name. It
 * will not start while a game server answers on :3000, so a run that passes was played
 * in the page and nowhere else.
 *
 * With no --steps it runs the default smoke: connect, select a unit, ping.
 * A steps file is an ES module with `export default async ({ page, shot }) => {...}`.
 */

import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);

/**
 * Playwright is usually a global install here, not a repo dependency, and it
 * ships as CommonJS — `import { chromium } from 'playwright'` fails on both
 * counts (NODE_PATH is ignored for ESM, and there is no named export). Going
 * through require() sidesteps both problems.
 */
function loadPlaywright() {
  const candidates = ['playwright', 'playwright-core'];
  try {
    const globalRoot = execSync('npm root -g', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (globalRoot)
      candidates.push(
        `${globalRoot}/playwright/index.js`,
        `${globalRoot}/playwright-core/index.js`
      );
  } catch {
    // npm missing or slow; the bare specifiers above may still resolve.
  }

  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      continue;
    }
  }
  throw new Error(
    'Could not load Playwright. Install it globally (`npm i -g playwright`) — the browsers ' +
      'themselves are already at PLAYWRIGHT_BROWSERS_PATH, so no `playwright install` is needed.'
  );
}

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 || i === process.argv.length - 1 ? fallback : process.argv[i + 1];
}

// Default outside the repo: screenshots are throwaway diagnostics, and a
// default inside the working tree shows up as untracked noise in every diff.
const OUT = resolve(arg('out', '/tmp/run-game'));
const URL = arg('url', 'http://localhost:5173/');
const STEPS = arg('steps');
const ENTRY = arg('entry', 'solo');
// The navy to take in the lobby, by its `Faction` value: 0 Consortium,
// 1 Commune, 2 Directorate, 3 Knights. A steps module runs after the ready-up,
// so it cannot pick one, and the HUD's dress is the navy's (docs/ui-ux.md §12.5).
const FACTION = arg('faction');
if (FACTION !== null && !['0', '1', '2', '3'].includes(FACTION)) {
  throw new Error('--faction must be 0, 1, 2 or 3');
}
if (!['solo', 'tutorial'].includes(ENTRY)) {
  throw new Error('--entry must be solo or tutorial');
}

mkdirSync(OUT, { recursive: true });

const SOLO = process.argv.includes('--solo');
const GAME_SERVER = 'http://localhost:3000/';
if (SOLO && (await fetch(GAME_SERVER).catch(() => null)) !== null) {
  console.error(
    `A game server answers at ${GAME_SERVER}, and --solo is for a page with none.\n` +
      'Stop it first:  .claude/skills/run-game/scripts/dev.sh stop'
  );
  process.exit(1);
}

// Fail fast and specifically: a dead dev server otherwise surfaces as an
// opaque 45s selector timeout.
for (const [label, probe] of [
  ['frontend (vite)', URL],
  ...(SOLO ? [] : [['backend (colyseus)', GAME_SERVER]]),
]) {
  const res = await fetch(probe).catch(() => null);
  if (res === null) {
    console.error(
      `${label} is not responding at ${probe}.\n` +
        (SOLO
          ? 'Build and serve it with:  npm run build:solo, then ' +
            'npm -w packages/frontend exec -- vite preview --mode solo'
          : 'Start both with:  npm run dev   (from the repo root)')
    );
    process.exit(1);
  }
}

// A real GPU wants a real window. Headless Chromium is free to rasterise
// through SwiftShader even on a machine with a GPU, and a frame time taken
// that way is the software rasteriser again, not the scene (gate 6, #286).
// `--channel msedge` or `chrome` drives an installed browser, which is how a
// Windows desktop with no Playwright browsers gets one.
const HEADED = process.argv.includes('--headed');
const CHANNEL = arg('channel');

const { chromium } = loadPlaywright();
const browser = await chromium.launch({
  // Windows throttles requestAnimationFrame in a window it computes as covered,
  // and a headed drive's window usually opens behind whatever launched it —
  // which would price the throttle rather than the frame.
  args: [
    '--no-sandbox',
    ...(HEADED ? ['--disable-features=CalculateNativeWinOcclusion'] : []),
    ...(process.env.UNPACED === '1' ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),
  ],
  headless: !HEADED,
  ...(process.env.SHOW_SCROLLBARS === '1' ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}),
  ...(CHANNEL === null ? {} : { channel: CHANNEL }),
});
const viewport = { width: Number(process.env.VIEW_W ?? 1440), height: Number(process.env.VIEW_H ?? 900) };
const context = await browser.newContext({
  viewport,
  deviceScaleFactor: Number(process.env.VIEW_DPR ?? 1),
  ...(process.env.REDUCED_MOTION === '1' ? { reducedMotion: 'reduce' } : {}),
  ...(process.env.RECORD_VIDEO ? { recordVideo: { dir: process.env.RECORD_VIDEO, size: viewport } } : {}),
});
if (process.env.SETTINGS_JSON) {
  // Merged over the store's defaults by the page itself, field by field: an
  // unknown key is dropped there, so a typo here seeds nothing rather than
  // something wrong. The record's version is set here, since the store loads
  // defaults from any record without the version it understands (#1637's
  // palette captures were in the standard palette for want of it).
  const seed = { version: 1, ...JSON.parse(process.env.SETTINGS_JSON) };
  await context.addInitScript((settings) => {
    window.localStorage.setItem('echoes.settings', JSON.stringify(settings));
  }, seed);
}
if (process.env.INIT_SCRIPT) {
  // Before any script of the page's own: three asks for an extension once and keeps the
  // answer, so what stands in for one a software rasteriser lacks must be there first.
  await context.addInitScript({ path: process.env.INIT_SCRIPT });
}
const page = await context.newPage();
const recordingStartedMs = process.env.RECORD_VIDEO ? Date.now() : null;
if (recordingStartedMs !== null) console.log(`recording started at ${new Date(recordingStartedMs).toISOString()}`);

const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

let shotIndex = 0;
/** Screenshot helper: numbers files in call order so the sequence reads back. */
const shot = async (name) => {
  const file = `${OUT}/${String(++shotIndex).padStart(2, '0')}-${name}.png`;
  await page.screenshot({ path: file });
  console.log(`shot: ${file}`);
  return file;
};

await page.goto(URL, { waitUntil: 'domcontentloaded' });

/**
 * The shell (docs/ui-ux.md §14): a bare URL lands on the title screen rather
 * than auto-joining, so drive it like a player — Solo game, default map,
 * Descend. A URL carrying `?map=<id>` skips the shell and boots straight into
 * a match, which is why this block only acts when a menu actually shows.
 */
const title = await page.waitForSelector('.menu-screen', { timeout: 3000 }).catch(() => null);
if (title !== null) {
  await shot('title');
  // Matched on the entry's accessible name rather than on a class. #677 turned
  // the title screen into the listening room and renamed `.menu-entry` to
  // `.title-entry`, which broke this silently — the drive still found the
  // screen and then timed out on a click nobody could see was stale. A name is
  // what the screen promises a player; a class is an implementation detail
  // this harness has no business depending on, and CLAUDE.md already makes the
  // accessible name the way the shell's own tests reach a control.
  await page.getByRole('button', { name: ENTRY === 'tutorial' ? /^Tutorial/ : 'Solo game' }).click();
  await page.waitForSelector('.menu-commit', { timeout: 5000 });
  if (ENTRY === 'tutorial') await page.getByRole('region', { name: 'Briefing' }).waitFor();
  await shot(ENTRY === 'tutorial' ? 'briefing' : 'setup');
  await page.click('.menu-commit');
  // Wait for the match screen to actually mount before racing on the
  // overlay below — the race treats "no overlay" as connected, and for one
  // frame after the click there is genuinely no overlay yet.
  await page.waitForSelector('.game-overlay, .lobby', { timeout: 10000 }).catch(() => null);
}

/**
 * Once past the shell there is no login and no room to pick. The client shows
 * a ".game-overlay" until the room answers, so that element going away is the
 * only trustworthy "we reached the server" signal. Polling the port only
 * proves Vite is serving; waiting for the canvas only proves Pixi mounted.
 *
 * Reaching the server lands you in the *lobby*, not in a match — see the
 * ready-up step below.
 */
// Both branches carry their own rejection handler. Whichever loses the race
// still rejects when its 45s timeout expires, and an unhandled rejection is
// fatal in modern Node — so a long --steps run would otherwise crash right
// after a perfectly successful connect.
const outcome = await Promise.race([
  page.waitForSelector('.game-overlay', { state: 'detached', timeout: 45000 }).then(
    () => 'ok',
    () => 'timeout'
  ),
  page.waitForSelector('.game-overlay h2:text-is("No signal")', { timeout: 45000 }).then(
    () => 'error',
    () => 'timeout'
  ),
]);
if (outcome !== 'ok') {
  await shot('connect-failed');
  console.error(
    `Client never joined a match (${outcome}). ` +
      (SOLO ? 'Is its worker loading?' : 'Is the backend up on :3000?')
  );
  await browser.close();
  process.exit(1);
}

await page.waitForSelector('canvas', { timeout: 15000 });

/**
 * Ready up.
 *
 * The lobby is the one screen in this game that is real DOM rather than Pixi,
 * which is why a selector works here and nowhere else. The simulation does not
 * step until every connected commander has readied, so without this the rest
 * of the script drives an empty ocean.
 *
 * The default faction is whichever navy was free when this client joined;
 * `--faction` clicks a specific card first.
 */
// A mission that starts without a lobby, the tutorial among them, never
// shows the button: a stepping clock ends the wait, which otherwise spent 15 s
// of a mission whose §9 stations are timed from its start (#1674).
const readyButton = await Promise.race([
  page.waitForSelector('.lobby-ready', { timeout: 15000 }).catch(() => null),
  page
    .waitForFunction(() => (window.__echoClock?.() ?? 0) > 0, null, { timeout: 15000 })
    .then(() => null, () => null),
]);
if (readyButton !== null) {
  if (FACTION !== null) {
    const card = page.locator('.lobby-faction').nth(Number(FACTION));
    // A navy a commander holds is a disabled card. Stand that commander down
    // rather than wait on it: a frame of one navy's HUD needs no opponent.
    if (await card.isDisabled()) {
      const removals = page.locator('.lobby-roster-row.ai [aria-label^="Remove "]');
      for (const remove of await removals.all()) await remove.click();
      await page.waitForFunction(
        (i) => document.querySelectorAll('.lobby-faction')[i]?.disabled === false,
        Number(FACTION),
        { timeout: 5000 }
      );
    }
    await card.click();
    // The pick is a request: the card is `mine` once the room broadcast it back.
    await page.waitForFunction(
      (i) => document.querySelectorAll('.lobby-faction')[i]?.classList.contains('mine'),
      Number(FACTION),
      { timeout: 5000 }
    );
  }
  await shot('lobby');
  await readyButton.click();
  const started = await page
    .waitForSelector('.lobby', { state: 'detached', timeout: 20000 })
    .then(() => true, () => false);
  if (!started) {
    await shot('lobby-stuck');
    console.error(
      'The lobby never started. It waits for every connected commander to ready ' +
        'up — check whether a second client is sitting in the same room.'
    );
    await browser.close();
    process.exit(1);
  }
}

// Let a few 5 Hz Echo Layer passes land so terrain and contacts are populated.
await page.waitForTimeout(4000);

// A throwing --steps module must not take the browser down with it: an
// unhandled rejection here would skip browser.close() and strand a headless
// Chromium, which is exactly the kind of leak this skill exists to avoid.
let stepsError = null;
try {
  if (STEPS !== null) {
    const mod = await import(pathToFileURL(resolve(STEPS)).href);
    if (typeof mod.default !== 'function') {
      throw new TypeError(`${STEPS} must default-export an async function ({ page, shot }) => {}`);
    }
    await mod.default({ page, shot, recordingStartedMs });
  } else {
    await shot('connected');

    // Left click selects the nearest owned entity, so clicking near the escort
    // subs south-west of the hub picks one up.
    await page.mouse.click(655, 484);
    await page.waitForTimeout(800);
    await shot('selected');

    // P is active sonar, and it is the whole game in one keystroke: it lights
    // up everything within 900 m and tells everything within 2,400 m where you
    // are. Watch SIG in the top-left jump and the bar turn red.
    await page.keyboard.press('KeyP');
    await page.waitForTimeout(700);
    await shot('ping');

    // The wavefront expands and own-SIG decays back down over the next seconds.
    await page.waitForTimeout(2500);
    await shot('after-ping');
  }
} catch (err) {
  stepsError = err;
  // Capture whatever was on screen when it broke — for a failing interaction
  // that frame is usually the whole diagnosis.
  await shot('steps-failed').catch(() => {});
  console.error(`steps failed: ${err?.stack ?? err}`);
} finally {
  // The recording is written when the context closes, so its path is read
  // first and printed after.
  const video = process.env.RECORD_VIDEO ? await page.video()?.path() : null;
  await browser.close();
  if (video) console.log(`video: ${video}`);
}

console.log(errors.length ? `console errors:\n${errors.join('\n')}` : 'console errors: none');
process.exit(stepsError !== null || errors.length ? 1 : 0);
