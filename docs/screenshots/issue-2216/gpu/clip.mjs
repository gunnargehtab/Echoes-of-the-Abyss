// #2216's clip on the named GPU, as a run-game steps module: at High, the camera goes from
// Home in to the vents and round to the Corvette's lit flank, with the HUD on and the motion
// a player has. drive.mjs's RECORD_VIDEO=<dir> records it; the marks printed cut it.
import assert from 'node:assert/strict';

// x, z, dolly, yaw, pitch, focus depth: frames.mjs's home, vent-close and vent-side.
const PATH = [
  [709, 1710, 1200, -34, 15, 300],
  [598, 1950, 430, -34, 15, 450],
  [625, 2125, 230, -120, 6, 330],
];
const LEG_MS = 5000;
const HOLD_MS = 2000;

export default async ({ page, shot, recordingStartedMs }) => {
  page.setDefaultTimeout(120000);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3);
  await page.waitForFunction(
    () => (window.__perspectiveProbe().fixtureAssets['env-rim-manta'] ?? 0) > 0
  );
  const quality = await page.evaluate(() => window.__perspectiveProbe().graphicsQuality.drawn);
  assert.equal(quality, 'high');
  await page.waitForTimeout(5000);
  const mark = (what) =>
    console.log(`clip: ${what} ${((Date.now() - recordingStartedMs) / 1000).toFixed(1)} s in`);
  mark('starts');
  // Driven by the page's own frames, so the move is as smooth as the frame is.
  await page.evaluate(
    async ([path, legMs, holdMs]) => {
      const aim = ([x, z, distance, yawDeg, pitchDeg, focusDepthM]) =>
        window.__perspectiveCamera(x, z, distance, { yawDeg, pitchDeg, focusDepthM });
      const wait = (ms) => new Promise((done) => setTimeout(done, ms));
      aim(path[0]);
      await wait(holdMs);
      for (let leg = 1; leg < path.length; leg++) {
        const [from, to] = [path[leg - 1], path[leg]];
        const start = performance.now();
        for (let t = 0; t < 1; ) {
          t = Math.min(1, ((await new Promise(requestAnimationFrame)) - start) / legMs);
          const ease = t * t * (3 - 2 * t);
          aim(from.map((v, i) => v + (to[i] - v) * Math.max(0, ease)));
        }
        await wait(holdMs);
      }
    },
    [PATH, LEG_MS, HOLD_MS]
  );
  mark('ends');
  await shot('clip-end');
};
