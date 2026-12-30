// #2512 on the named GPU, a drive.mjs --steps module: what a blast costs a frame, and whether
// the first of a match stutters. On a software rasteriser it runs and reads no GPU time.
//
//   BLAST_OUT=<dir> UNPACED=1 VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
//     --headed --channel msedge --out <dir> --faction 0 \
//     --url 'http://localhost:5173/?map=ventfront-divide' --steps docs/screenshots/issue-2512/cost.mjs
//
// 1. Stutter, first, in real time: the gaps between frames in the 5 s after each of three
//    staged charges, and the programs the renderer holds. The first links none if the ask
//    ahead of it worked (docs/graphics-standards.md gate 6). Read this part on a paced run.
// 2. Cost, queued: the page's clock stands still at a moment while its frames run on, so a
//    reading has as many as it asks for. None, one mine and eighteen, as many as are ever
//    drawn, at gate 6's cameras.
//
// Every blast is staged, as blast.mjs stages one: the piece is written into the update the
// page draws from, spent, as the server lists one. The room dropped nothing.
import { writeFileSync } from 'node:fs';

const OUT = process.env.BLAST_OUT ?? '/tmp/issue-2512';
const WINDOW = Number(process.env.WINDOW ?? 120);
const AT = (process.env.AT ?? '100,300,600,1200,2500').split(',').map(Number);
const SPOT = { x: 1210, z: 1700, depthM: 588 };
const CAMERAS = {
  close: [380, 34, 25, true],
  home: [900, 55, 0, false],
  low: [520, 12, 40, true],
  survey: [2600, 55, 0, false],
};
const mine = (id, dx = 0, dz = 0) => ({
  id,
  kind: 1,
  x: SPOT.x + dx,
  y: SPOT.z + dz,
  depth: SPOT.depthM,
  heading: 0,
  sig: 90,
  remainingS: 100,
});
const FIELD = Array.from({ length: 18 }, (_, i) =>
  mine(9_100_000 + i, ((i % 6) - 2.5) * 150, (Math.floor(i / 6) - 1) * 150)
);

export default async ({ page }) => {
  await page.evaluate(async () => {
    const entry = performance
      .getEntriesByType('resource')
      .find((r) => new URL(r.name).pathname === '/src/game/PerspectiveView.ts');
    const { PerspectiveView } = await import(entry.name);
    const apply = PerspectiveView.prototype.applySnapshot;
    window.__pieces = [];
    PerspectiveView.prototype.applySnapshot = function (snapshot, ...rest) {
      const pieces = window.__pieces.splice(0);
      if (pieces.length > 0)
        snapshot = { ...snapshot, ordnance: [...snapshot.ordnance, ...pieces] };
      const result = apply.call(this, snapshot, ...rest);
      if (pieces.length > 0) window.__off = performance.now();
      return result;
    };
    window.__gaps = [];
    let last = performance.now();
    const beat = (now) => {
      window.__gaps.push([now, now - last]);
      last = now;
      requestAnimationFrame(beat);
    };
    requestAnimationFrame(beat);
  });
  const look = async (name) => {
    const [distance, pitchDeg, yawDeg, deep] = CAMERAS[name];
    await page.evaluate(
      ([at, distance, aim]) => window.__perspectiveCamera(at.x, at.z, distance, aim),
      [SPOT, distance, { pitchDeg, yawDeg, focusDepthM: deep ? SPOT.depthM : null }]
    );
    await page.waitForTimeout(1200);
  };
  const probe = () => page.evaluate(() => window.__perspectiveProbe());
  const goOff = async (pieces) => {
    await page.evaluate((pieces) => {
      window.__off = undefined;
      window.__pieces = pieces;
    }, pieces);
    await page.waitForFunction(() => window.__off !== undefined, null, { timeout: 20_000 });
  };
  await page.waitForTimeout(12_000);

  const stutter = [];
  await look('home');
  for (let i = 0; i < 3; i++) {
    const { programs } = await probe();
    await goOff([mine(9_000_000 + i)]);
    await page.waitForTimeout(5000);
    const gaps = await page.evaluate(() =>
      window.__gaps
        .filter(([at]) => at >= window.__off && at < window.__off + 5000)
        .map(([, ms]) => ms)
    );
    const worstMs = Math.round(Math.max(...gaps));
    stutter.push({
      blast: i + 1,
      worstMs,
      frames: gaps.length,
      programs,
      programsAfter: (await probe()).programs,
    });
    console.log('stutter', JSON.stringify(stutter.at(-1)));
    await page.waitForTimeout(5000);
  }

  // Only where there is a GPU to time: a software rasteriser is held up by it for over a minute.
  // Five times capture.mjs' length, since it has to outlast a frame with eighteen blasts in it.
  if ((await probe()).gpuTimer === 'timing') {
    await page.evaluate(
      (steps) => window.__perspectiveGpuQueue(steps),
      Number(process.env.QUEUE_STEPS ?? 60_000)
    );
  }
  const rows = [];
  const read = async (camera, what, atMs) => {
    await page.evaluate((label) => window.__perspectiveStation(label), `${camera}-${what}-${atMs}`);
    const timed = (await probe()).gpuTimer === 'timing';
    if (timed) {
      const enough = (n) => window.__perspectiveProbe().gpuFrames >= n;
      await page.waitForFunction(enough, WINDOW, { timeout: 300_000 });
    } else await page.waitForTimeout(1500);
    const { gpuTimer, avgGpuMs, worstGpuMs, gpuQueue, drawCalls, triangles, blasts } =
      await probe();
    rows.push({
      camera,
      what,
      atMs,
      gpuTimer,
      avgGpuMs,
      worstGpuMs,
      loadMs: gpuQueue?.avgMs,
      // A reading whose load ran out first counts the wait for commands too, and is no cost.
      outlasted: timed ? gpuQueue.avgMs > avgGpuMs : null,
      drawCalls,
      triangles,
      blasts,
    });
    console.log(JSON.stringify(rows.at(-1)));
  };
  for (const camera of Object.keys(CAMERAS)) {
    await look(camera);
    await read(camera, 'none', 0);
  }
  // From here only the clock is held: the frames run on.
  await page.evaluate(() => {
    const now = performance.now.bind(performance);
    const next = window.requestAnimationFrame.bind(window);
    let held = null;
    window.__age = (ms) => (held = ms === null ? null : window.__off + ms);
    performance.now = () => held ?? now();
    window.requestAnimationFrame = (callback) => next(() => callback(performance.now()));
  });
  for (const [what, pieces] of [
    ['one', [mine(9_000_100)]],
    ['eighteen', FIELD],
  ]) {
    await page.evaluate(() => window.__age(null));
    await goOff(pieces);
    for (const camera of Object.keys(CAMERAS)) {
      await look(camera);
      for (const ms of AT) {
        await page.evaluate((ms) => window.__age(ms), ms);
        await page.waitForTimeout(300);
        await read(camera, what, ms);
      }
    }
    await page.evaluate(() => window.__age(20_000));
    await page.waitForTimeout(300);
  }
  writeFileSync(`${OUT}/cost.json`, `${JSON.stringify({ stutter, rows }, null, 1)}\n`);
};
