/**
 * What the mix measures — docs/audio-direction.md §12's loudness target, read
 * back off the real graph instead of assumed of it (#663).
 *
 * Not an npm workspace and not a gate. Run it directly:
 *
 *   node tools/audio-meter/meter.mjs
 *   node tools/audio-meter/meter.mjs --case plant:full-plant,cue:* --profile
 *
 * `--profile` renders through §11's speaker profile, which is the small speaker's
 * mix; `--seconds` overrides how long each case runs for. `--rate 96000` renders as
 * a device at that rate would, which is how a level is known to be the same on two
 * (§12, #2261). Loudness and the bands are then of what is under 24 kHz, and the true
 * peak is of all of it.
 *
 * §12 states "-18 LUFS integrated, -1 dBTP" and #661 gave the graph the second
 * of those and only the second. A true-peak ceiling is a promise about the
 * loudest instant; the integrated figure is a promise about the other twenty
 * minutes, and it is the one a player reaching for the volume control is
 * responding to. Nothing measured it, so this does.
 *
 * It needs a real Web Audio implementation, which Node has none of, so it
 * drives Chromium exactly as tools/hull-maps and the hull-intake bake do — and
 * for the same reason they do. The production engine is bundled, booted against
 * an `OfflineAudioContext` and ticked while it renders (probe.mjs); the metering
 * is Node's (loudness.mjs, spectrum.mjs), so the numbers are reproducible
 * arithmetic over samples rather than anything the browser decided. The noise in
 * the mix is not: two runs of one case agree to about half a decibel. Each case
 * is given a fresh page, because where a contact's cycle starts is counted for as
 * long as one lives: rendered after others, a ping and what it finds read up to a
 * decibel and a half louder or quieter than alone.
 *
 * Every reading is **at the output**, through the master gain and the ceiling,
 * with one bus up and the rest at zero, or the two that one act comes out of, or
 * all of them where the case is a scene. So a layer and the mix it is part of are
 * read on one scale.
 */

import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { RATE, decimate, integratedLufs, loudestLufs, truePeakDb } from './loudness.mjs';
import { BAND_LABELS, bandShares } from './spectrum.mjs';
import { fallS } from './decay.mjs';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');

/** SPEC — docs/audio-direction.md §12's integrated target, here to be read against. */
const TARGET_LUFS = -18;

/** Pages rendering at once. Each is a process of its own, and most of the wait. */
const PAGES = 3;

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const at = args.indexOf(`--${name}`);
  return at === -1 || at + 1 >= args.length ? fallback : args[at + 1];
};
/** Comma-separated, and a trailing `*` takes everything that starts so. */
const only =
  flag('case', null)
    ?.split(',')
    .map((name) => name.trim()) ?? null;
const asked = (name) =>
  only === null ||
  only.some((want) => (want.endsWith('*') ? name.startsWith(want.slice(0, -1)) : name === want));
const seconds = flag('seconds', null) === null ? null : Number(flag('seconds', null));
const profile = args.includes('--profile');
/** What the device runs at. Whole multiples only: `decimate` drops samples and makes none up. */
const rate = Number(flag('rate', RATE));
if (!Number.isInteger(rate / RATE) || rate < RATE) {
  console.error(`--rate takes a whole multiple of ${RATE}, not ${flag('rate', RATE)}`);
  process.exit(1);
}

// --- Playwright, the same resolution dance the other browser tools do -------
function loadPlaywright() {
  const candidates = ['playwright', 'playwright-core'];
  try {
    const globalRoot = execSync('npm root -g', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (globalRoot) {
      candidates.push(
        `${globalRoot}/playwright/index.js`,
        `${globalRoot}/playwright-core/index.js`
      );
    }
  } catch {
    // npm missing; the bare specifiers may still resolve.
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
      'themselves are already at PLAYWRIGHT_BROWSERS_PATH.'
  );
}

// --- bundle the production audio modules for the page ----------------------
// An IIFE rather than a module, so the page can be a plain script tag and the
// server does not have to resolve a module graph. @echoes/shared is a built
// workspace: run `npm run build:shared` first if this cannot find it.
const bundle = await build({
  entryPoints: [join(here, 'probe.mjs')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'chrome120',
  write: false,
  absWorkingDir: repo,
  resolveExtensions: ['.ts', '.tsx', '.mjs', '.js'],
  loader: { '.ts': 'ts' },
});
const probeJs = bundle.outputFiles[0].text;

const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/probe.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'] }).end(probeJs);
    return;
  }
  const file = url.pathname === '/' ? join(here, 'page.html') : join(here, url.pathname.slice(1));
  if (!file.startsWith(here) || !existsSync(file)) {
    res.writeHead(404).end('not found');
    return;
  }
  res
    .writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'text/plain' })
    .end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;

const { chromium } = loadPlaywright();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const rows = [];
let failed = false;
try {
  const load = (page) => page.goto(`http://127.0.0.1:${port}/`);
  const open = async () => {
    // A context apiece: pages in one share a process, and would take turns.
    const page = await (await browser.newContext()).newPage();
    page.on('pageerror', (error) => {
      console.error(`page error: ${error.message}`);
      failed = true;
    });
    await load(page);
    return page;
  };
  const first = await open();
  const names = await first.evaluate(() => globalThis.audioMeter.cases());
  const wanted = names.filter(asked);
  if (wanted.length === 0) {
    console.error(`no such case: ${only?.join(', ')}\ncases: ${names.join(', ')}`);
    process.exitCode = 1;
  }

  const queue = [...wanted];
  const work = async (page) => {
    for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
      await load(page);
      const channels = await page.evaluate(
        ([caseName, options]) => globalThis.audioMeter.render(caseName, options),
        [name, { seconds, profile, rate }]
      );
      const data = channels.map((channel) => {
        const bytes = Buffer.from(channel, 'base64');
        const floats = new Float32Array(
          bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
        );
        return Float64Array.from(floats);
      });
      const heard = data.map((channel) => decimate(channel, rate / RATE));
      rows.push({
        name,
        lufs: integratedLufs(heard),
        loudest: loudestLufs(heard),
        // Of what the device is handed, before anything over 24 kHz is taken off it.
        truePeak: truePeakDb(data),
        bands: bandShares(heard, RATE),
        // Only of the cases that are one thing dying away. Of any other it is a number too.
        falls: name.startsWith('tail:') ? fallS(heard, RATE) : null,
      });
    }
  };
  const rest = Array.from({ length: Math.min(PAGES, wanted.length) - 1 }, open);
  await Promise.all([work(first), ...rest.map(async (page) => work(await page))]);
  rows.sort((a, b) => names.indexOf(a.name) - names.indexOf(b.name));
} finally {
  await browser.close();
  server.close();
}

// --- the report ------------------------------------------------------------
const db = (value) => (Number.isFinite(value) ? value.toFixed(1) : '-').padStart(9);
const pct = (value) => `${(value * 100).toFixed(0).padStart(3)}%`;

console.log(
  `\nat the output, ${profile ? "through §11's speaker profile" : 'profile off'}` +
    `${rate === RATE ? '' : `, on a device at ${rate} Hz`}\n`
);
console.log(
  `${'case'.padEnd(28)}${'LUFS'.padStart(9)}${'loudest'.padStart(9)}${'dBTP'.padStart(9)}   ` +
    BAND_LABELS.map((label) => label.padStart(6)).join(' ')
);
for (const row of rows) {
  console.log(
    `${row.name.padEnd(28)}${db(row.lufs)}${db(row.loudest)}${db(row.truePeak)}   ` +
      row.bands.map((share) => pct(share).padStart(6)).join(' ') +
      (row.falls === null ? '' : `   60 dB in ${row.falls.toFixed(2)} s`)
  );
}
console.log(
  `\nLUFS     integrated and gated. §12's target is ${TARGET_LUFS} for the whole mix.\n` +
    `loudest  the loudest 400 ms: what an event is measured by, and what one is compared with.\n` +
    `dBTP     true peak. §12 allows -1.\n`
);
if (failed) process.exitCode = 1;
