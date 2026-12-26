/**
 * A live match for #2258's drivers: frames.mjs and lamps-out.mjs each open one through this.
 *
 * It wants staging.patch applied, which stands the navy's six other yards and six of its ships beside
 * the Bastion and the Foundry (STAGE=yards), or the ships alone (STAGE=beside). Reduced motion holds the
 * sway, so two runs frame alike. `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU through an installed
 * browser. Without it Chromium's software rasteriser draws, and such a frame is never offered for
 * acceptance.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let playwright;
try {
  playwright = require(`${root}/playwright`);
} catch {
  playwright = require(`${root}/playwright-core`);
}

/** The navies by the word a driver is given: the lobby's name, and the models' own suffix. */
export const NAVY = {
  knights: { lobby: 'Hadron Knights', slug: 'hadron' },
  directorate: { lobby: 'Abyssal Directorate', slug: 'directorate' },
  commune: { lobby: 'Pelagia Commune', slug: 'pelagia' },
  consortium: { lobby: 'Bathyarch Consortium', slug: 'bathyarch' },
};

/**
 * Where the staging stands each yard: x, z and the depth to look at, how far off it fills a frame from
 * 50 degrees, and how far off it is turned round from 18 (lamps-out.mjs). `Own` is the navy's own kind.
 */
export const yardsOf = (navy) => {
  const spire = navy === 'knights';
  return {
    Bastion: { x: 1200, z: 1200, depth: 300, off: 520, round: 400 },
    Foundry: { x: 1650, z: 1200, depth: 300, off: 420, round: 340 },
    Slipway: { x: 940, z: 3780, depth: 500, off: 420, round: 380 },
    Refinery: {
      x: 940,
      z: spire ? 3270 : 3300,
      depth: spire ? 420 : 500,
      off: spire ? 500 : 420,
      round: 360,
    },
    Own: {
      x: 1980,
      z: 3300,
      depth: spire ? 380 : 480,
      off: spire ? 420 : 250,
      round: spire ? 380 : 230,
    },
    VentTap: { x: 1460, z: 3780, depth: 500, off: 260, round: 230 },
    BioReactor: { x: 1050, z: 1760, depth: 300, off: 260, round: 230 },
    Turret: { x: 1460, z: 3300, depth: 500, off: 230, round: 170 },
  };
};

/**
 * Opens a match as `navy` at `quality`, in the `PALETTE` named, and hands back what a driver asks of it.
 * `game` opens another map or a study by its address. A study has no lobby, so its `navy` is null.
 * `prepare` is handed the page before it loads anything, to stand in for a file it will ask for.
 * `ECHOES_URL` names a client served somewhere other than port 5173.
 */
export async function open(
  navy,
  { quality = 'high', search = '', game = 'map=ventfront-divide', viewport, prepare }
) {
  if (navy !== null && !NAVY[navy])
    throw new Error(`no navy ${navy}: ${Object.keys(NAVY).join(' or ')}`);
  const browser = await playwright.chromium.launch({
    headless: process.env.HEADED !== '1',
    ...(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {}),
  });
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  await context.addInitScript(
    ([graphicsQuality, palette]) =>
      window.localStorage.setItem(
        'echoes.settings',
        JSON.stringify({ version: 1, graphicsQuality, graphicsQualityChosen: true, palette })
      ),
    [quality, process.env.PALETTE ?? 'standard']
  );
  const page = await context.newPage();
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await prepare?.(page);
  const client = process.env.ECHOES_URL ?? 'http://localhost:5173';
  await page.goto(`${client}/?${game}${search}`, { waitUntil: 'domcontentloaded' });
  if (navy !== null) {
    await page.waitForSelector('.lobby');
    await page.locator('.lobby-faction', { hasText: NAVY[navy].lobby }).click();
    await page.waitForSelector(`.lobby-faction.mine:has-text("${NAVY[navy].lobby}")`);
    await page.click('.lobby-ready');
    await page.waitForSelector('.lobby', { state: 'detached' });
  }
  // A second page joins any lobby that is open, so a caller starts the next one after this line.
  console.log('in the match');

  const drawn = (frames) =>
    page.evaluate(
      (n) =>
        new Promise((ok) => {
          const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
          step(n);
        }),
      frames
    );
  return {
    page,
    errors,
    /** On a GPU three frames pass before a new view's light has settled, so a still waits longer. */
    settled: async (frames = 3) => {
      await drawn(frames);
      if (process.env.HEADED === '1') await page.waitForTimeout(700);
    },
    aim: (x, z, off, yawDeg, pitchDeg, focusDepthM) =>
      page.evaluate(
        ([a, b, d, view]) => window.__perspectiveCamera(a, b, d, view),
        [x, z, off, focusDepthM === null ? { yawDeg, pitchDeg } : { yawDeg, pitchDeg, focusDepthM }]
      ),
    showHud: (shown) =>
      page.evaluate((on) => {
        const [world, ...over] = document.querySelectorAll('canvas');
        for (const canvas of over) canvas.style.visibility = on ? '' : 'hidden';
        for (const el of document.body.querySelectorAll('*'))
          if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
            el.style.visibility = on ? '' : 'hidden';
      }, shown),
    /** Waits until the models stand in place of the flat sprites. One hull under way may keep its own. */
    models: async (yards) => {
      for (let i = 0; i < 700; i++) {
        const p = await page.evaluate(() => {
          const seen = window.__perspectiveProbe?.();
          return (
            seen && {
              all: seen.units + seen.structures,
              units: seen.units,
              yards: seen.structures,
              backed: seen.modelBacked,
              holding: seen.programHold.holding,
              drawn: seen.graphicsQuality.drawn,
            }
          );
        });
        if (
          p &&
          p.units >= 6 &&
          p.yards >= yards &&
          p.backed >= p.all - 1 &&
          !p.holding &&
          p.drawn === quality
        )
          return p;
        await page.waitForTimeout(300);
      }
      throw new Error(
        `gave up waiting for ${yards} yards and their ships: is staging.patch applied, and STAGE set?`
      );
    },
    /** A picture, or the reason there is none: a match that lost its connection lays dark glass over it. */
    shoot: async (path) => {
      const png = await page.screenshot(path ? { path } : {});
      if (await page.locator('.game-overlay').count())
        throw new Error('the match lost its connection');
      return png;
    },
    close: async () => {
      await browser.close();
      if (errors.length === 0) return;
      console.error([...new Set(errors)].join('\n'));
      process.exitCode = 1;
    },
  };
}
