// The two-seat study's High frame against the crater's triangle cap (#1637,
// owed from #1928): docs/free-water-slice.md §9 caps High's frame at 950,000
// triangles, moved there by a staged single-seat frame, and the two-seat
// study stands a Bastion a seat. Two clients join one `?seats=2` match, as
// docs/screenshots/issue-1754/duel.mjs does; seat A is headed on the named
// GPU at 1920 x 1080 and is the one read, seat B only fills the match.
//
//   node docs/screenshots/issue-1637/two-seat.mjs <outDir> --channel msedge
//
// At each camera seat A reads the frame's triangles and calls, every pass
// summed (the probe resets `renderer.info` once a frame), and gate 6's GPU
// time unqueued and queued behind 12,000 steps of load, as
// docs/screenshots/issue-1928/frames.mjs reads it. Low first, as the
// control, then High, and the queued readings after every unqueued one: the
// backlog the load builds stalls frames after it goes off (#2168).
// readings.json lands beside the frames.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
let pw;
try {
  pw = require(`${root}/playwright/index.js`);
} catch {
  pw = require(`${root}/playwright-core/index.js`);
}
const { chromium } = pw;

const out = process.argv[2] ?? '.dev-loop/two-seat';
mkdirSync(out, { recursive: true });
const ci = process.argv.indexOf('--channel');
const channel = ci === -1 ? 'msedge' : process.argv[ci + 1];
const BASE = 'http://localhost:5173/?study=free-water&seats=2';
const QUEUE_STEPS = Number(process.env.QUEUE_STEPS ?? 12000);
const HOLD = 240;
const CAP = 950000;

// name, plan x, plan z, dolly, yaw, pitch, focus depth: issue-1799's three
// cameras and gate 6's low, then each seat's Bastion on the bowl's floor
// (FREE_WATER_DUEL's spawns) at Home's dolly.
const POSES = [
  ['home', 709, 1710, 1200, -34, 15, 300],
  ['close', 542, 1958, 420, -60, 2, 300],
  ['low', 2000, 2000, 1600, 0, 12, 850],
  ['survey', 2000, 2000, 10000, 0, 88, null],
  ['bastion-a', 1250, 2250, 1200, 0, 35, 1500],
  ['bastion-b', 3250, 2250, 1200, 0, 35, 1500],
];

// A real GPU wants a real window, with the occlusion throttle off and the
// frame unpaced, as drive.mjs launches a headed drive.
const gpu = await chromium.launch({
  headless: false,
  channel,
  args: [
    '--no-sandbox',
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-gpu-vsync',
    '--disable-frame-rate-limit',
  ],
});
// The filler seat in the same browser, headless: no second install to match.
const filler = await chromium.launch({ headless: true, channel });
const errors = [];
async function seat(browser, name, url, viewport) {
  const page = await (await browser.newContext({ viewport })).newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url);
  return page;
}

const a = await seat(gpu, 'A', BASE, { width: 1920, height: 1080 });
await a.waitForSelector('.lobby-code-value', { timeout: 60000 });
const code = (await a.textContent('.lobby-code-value')).trim();
const b = await seat(filler, 'B', `${BASE}&room=${encodeURIComponent(code)}`, {
  width: 960,
  height: 540,
});
await b.waitForSelector('.lobby', { timeout: 60000 });
await a.waitForTimeout(800);
await a.click('.lobby-ready');
await b.click('.lobby-ready');
await a.waitForSelector('.lobby', { state: 'detached', timeout: 60000 });
a.setDefaultTimeout(240000);
await a.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3, null, {
  timeout: 120000,
});
await a.waitForFunction(() => window.__perspectiveProbe().props > 0, null, { timeout: 120000 });
await a.waitForTimeout(3000);

const renderer = await a.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
});
const settle = async (label) => {
  await a.evaluate((label) => window.__perspectiveStation(label), label);
  await a.waitForFunction(
    (hold) => {
      const p = window.__perspectiveProbe();
      return p.stationFrames >= hold && (p.gpuTimer !== 'timing' || p.gpuFrames >= hold);
    },
    HOLD,
    { timeout: 600000 }
  );
  return a.evaluate(() => window.__perspectiveProbe());
};
const setQuality = async (quality) => {
  const drawn = await a.evaluate((q) => window.__perspectiveQuality(q), quality);
  if (drawn !== quality) throw new Error(`the view draws ${drawn}, asked ${quality}`);
  await a.waitForFunction(() => !window.__perspectiveProbe().programHold.holding, null, {
    timeout: 120000,
  });
  await a.waitForTimeout(3000);
};

let n = 0;
const readings = [];
const aim = ([, x, z, distance, yawDeg, pitchDeg, focusDepthM]) =>
  a.evaluate(
    ([x, z, d, view]) => window.__perspectiveCamera(x, z, d, view),
    [x, z, distance, { yawDeg, pitchDeg, focusDepthM }]
  );
const write = () =>
  writeFileSync(
    join(out, 'readings.json'),
    JSON.stringify({ renderer, cap: CAP, readings, errors }, null, 2) + '\n'
  );

// Each unqueued reading, its pose and whether the GPU timed it, for the queued pass.
const later = [];
for (const quality of ['low', 'high']) {
  await setQuality(quality);
  for (const pose of POSES) {
    await aim(pose);
    const label = `${quality}-${pose[0]}`;
    const probe = await settle(label);
    const path = join(out, `${String(++n).padStart(2, '0')}-${label}.png`);
    await a.screenshot({ path });
    const reading = {
      name: pose[0],
      quality,
      triangles: probe.triangles,
      underCap: quality === 'high' ? probe.triangles <= CAP : null,
      calls: probe.drawCalls,
      passes: probe.passes,
      searchlights: probe.graphicsQuality?.searchlights ?? 0,
      models: probe.modelBacked,
      avgGpuMs: probe.avgGpuMs,
      worstGpuMs: probe.worstGpuMs ?? null,
      connMs: probe.avgConnMs ?? null,
      // The queued pass fills it in.
      queued: null,
    };
    readings.push(reading);
    later.push({ reading, pose, label, timed: probe.gpuTimer === 'timing' });
    console.log(
      `${label}: ${reading.triangles} triangles, ${reading.calls} calls, ` +
        `${reading.searchlights} beams`
    );
    write();
  }
}
if (later.some(({ timed }) => timed)) {
  await a.evaluate((steps) => window.__perspectiveGpuQueue(steps), QUEUE_STEPS);
  for (const quality of ['low', 'high']) {
    await setQuality(quality);
    for (const { reading, pose, label, timed } of later) {
      if (reading.quality !== quality || !timed) continue;
      await aim(pose);
      // The view's first frames land before the window opens.
      await a.waitForTimeout(400);
      const q = await settle(`${label}-queued`);
      // Its scene's size too: the queued window opens a whole pass after the
      // unqueued one, so a scene that changed between them shows here.
      reading.queued = {
        gpuMs: q.avgGpuMs,
        worstGpuMs: q.worstGpuMs,
        loadMs: q.gpuQueue.avgMs,
        triangles: q.triangles,
        calls: q.drawCalls,
      };
      console.log(`${label}: queued ${reading.queued.gpuMs} ms`);
      write();
    }
  }
  await a.evaluate(() => window.__perspectiveGpuQueue(0));
}
console.log(`renderer: ${renderer}`);
console.log(`console errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`);
await gpu.close();
await filler.close();
