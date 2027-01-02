// #2643 on the named GPU, a drive.mjs --steps module: what a storm costs a frame, and whether the
// first of a match stutters. On a software rasteriser it runs and reads no GPU time.
//
//   STORM_OUT=<dir> UNPACED=1 VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
//     --headed --channel msedge --out <dir> --faction 0 \
//     --url 'http://localhost:5173/?map=abyssal-rift-corridor' --steps docs/screenshots/issue-2643/cost.mjs
//
// 1. Stutter, first, in real time: the gaps between frames in the 6 s round a storm's waking,
//    three times over, and the programs the renderer holds. The first links none if the ask
//    ahead of it worked (docs/graphics-standards.md gate 6). Read this part on a paced run.
// 2. Cost, queued: the page's clock stands still at a moment of the storm while its frames run
//    on, so a reading has as many as it asks for. Every storm asleep, then one standing, at gate
//    6's kind of cameras, and last a low camera with two in the frame.
//
// The ships and the storms' clocks are staged (stage.mjs). The room's own are left alone.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CAMERAS, look, stage } from './stage.mjs';

const OUT = process.env.STORM_OUT ?? '/tmp/issue-2643';
const WINDOW = Number(process.env.WINDOW ?? 120);
/** Gathering, a great strike's first tenth of a second, one that floods, and between strikes. */
const AT = (process.env.AT ?? '8,12.6,14.05,27').split(',').map(Number);

export default async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 3, null, {
    timeout: 120_000,
  });
  await stage(page);
  await page.waitForFunction(() => window.__world !== undefined, null, { timeout: 30_000 });
  await page.evaluate(() => {
    window.__at({});
    window.__gaps = [];
    let last = performance.now();
    const beat = (now) => {
      window.__gaps.push([now, now - last]);
      last = now;
      requestAnimationFrame(beat);
    };
    requestAnimationFrame(beat);
  });
  const probe = () => page.evaluate(() => window.__perspectiveProbe());
  const settle = async (camera) => {
    await look(page, camera);
    await page.waitForTimeout(1200);
  };
  await page.waitForTimeout(12_000);

  const stutter = [];
  await settle(CAMERAS.home);
  for (let i = 0; i < 3; i++) {
    const { programs } = await probe();
    const from = await page.evaluate(() => (window.__run({ 1: -1 }), performance.now()));
    await page.waitForTimeout(6000);
    const gaps = await page.evaluate(
      (from) => window.__gaps.filter(([at]) => at >= from).map(([, ms]) => ms),
      from
    );
    const { storms, programs: programsAfter } = await probe();
    stutter.push({
      wake: i + 1,
      worstMs: Math.round(Math.max(...gaps)),
      frames: gaps.length,
      programs,
      programsAfter,
      drawn: storms.drawn,
    });
    console.log('stutter', JSON.stringify(stutter.at(-1)));
    await page.evaluate(() => window.__at({}));
    await page.waitForTimeout(1500);
  }

  // Only where there is a GPU to time: a software rasteriser is held up by it for over a minute.
  // It has to outlast a frame with a storm in it.
  if ((await probe()).gpuTimer === 'timing') {
    await page.evaluate(
      (steps) => window.__perspectiveGpuQueue(steps),
      Number(process.env.QUEUE_STEPS ?? 60_000)
    );
  }
  const rows = [];
  const read = async (camera, what, atS) => {
    await page.evaluate((label) => window.__perspectiveStation(label), `${camera}-${what}-${atS}`);
    const timed = (await probe()).gpuTimer === 'timing';
    if (timed) {
      const enough = (n) => window.__perspectiveProbe().gpuFrames >= n;
      await page.waitForFunction(enough, WINDOW, { timeout: 300_000 });
    } else await page.waitForTimeout(1500);
    const { gpuTimer, avgGpuMs, worstGpuMs, gpuQueue, drawCalls, triangles, storms, passes, high } =
      await probe();
    rows.push({
      camera,
      what,
      atS,
      gpuTimer,
      avgGpuMs,
      worstGpuMs,
      loadMs: gpuQueue?.avgMs,
      // A reading whose load ran out first counts the wait for commands too, and is no cost.
      outlasted: timed ? gpuQueue.avgMs > avgGpuMs : null,
      drawCalls,
      triangles,
      passes,
      drawn: storms.drawn,
      targetBytes: high.targetBytes,
    });
    console.log(JSON.stringify(rows.at(-1)));
  };
  for (const [name, camera] of Object.entries(CAMERAS)) {
    await settle(camera);
    await read(name, 'asleep', 0);
  }
  // From here only the clock is held: the frames run on.
  await page.evaluate(() => {
    const at = performance.now();
    const next = window.requestAnimationFrame.bind(window);
    performance.now = () => at;
    window.requestAnimationFrame = (callback) => next(() => callback(performance.now()));
  });
  for (const [name, camera] of Object.entries(CAMERAS)) {
    await settle(camera);
    for (const t of AT) {
      await page.evaluate((t) => window.__at(t), name === 'two' ? { 1: t, 3: t } : { 1: t });
      await page.waitForTimeout(300);
      await read(name, 'awake', t);
    }
    await page.evaluate(() => window.__at({}));
  }
  writeFileSync(`${OUT}/cost.json`, `${JSON.stringify({ stutter, rows }, null, 1)}\n`);
};
