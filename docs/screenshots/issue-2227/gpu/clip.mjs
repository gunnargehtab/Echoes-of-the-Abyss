// #2227's clip on the named GPU, as a run-game steps module: at High, the camera goes over
// the shelf's ridges, across the plain to the vent field and in to its cracks, with the HUD
// on and the motion a player has. drive.mjs's RECORD_VIDEO=<dir> records it, and the marks
// printed cut it. ../frames.mjs's CLIP=1 takes the same path in timed steps, and its
// recording on this machine ended before the last leg.
import assert from 'node:assert/strict';

// x, z, dolly, yaw, pitch: ../frames.mjs's CLIP.
const PATH = [
  [1150, 2050, 900, 0, 40],
  [1350, 1750, 700, 40, 30],
  [3950, 3400, 1100, 0, 35],
  [3950, 3400, 600, 25, 45],
];
const LEG_MS = 5000;
const HOLD_MS = 1500;
/** The recording's last seconds are lost when the page closes, so they are seconds held. */
const TAIL_MS = 10000;

export default async ({ page, shot, recordingStartedMs }) => {
  page.setDefaultTimeout(120000);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0);
  await page.waitForFunction(() => window.__perspectiveProbe().ventPlumes > 0);
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding);
  const quality = await page.evaluate(() => window.__perspectiveProbe().graphicsQuality.drawn);
  assert.equal(quality, 'high');
  await page.waitForTimeout(3000);
  const mark = (what) =>
    console.log(`clip: ${what} ${((Date.now() - recordingStartedMs) / 1000).toFixed(1)} s in`);
  const aimAt = `window.__aimClip = ([x, z, distance, yawDeg, pitchDeg]) =>
    window.__perspectiveCamera(x, z, distance, { yawDeg, pitchDeg, focusDepthM: null })`;
  await page.evaluate(aimAt);
  await page.evaluate((from) => window.__aimClip(from), PATH[0]);
  await page.waitForTimeout(2000);
  mark('starts');
  // Driven by the page's own frames, so the move is as smooth as the frame is.
  await page.evaluate(
    async ([path, legMs, holdMs]) => {
      const wait = (ms) => new Promise((done) => setTimeout(done, ms));
      await wait(holdMs);
      for (let leg = 1; leg < path.length; leg++) {
        const [from, to] = [path[leg - 1], path[leg]];
        const start = performance.now();
        for (let t = 0; t < 1; ) {
          t = Math.min(1, ((await new Promise(requestAnimationFrame)) - start) / legMs);
          const ease = Math.max(0, t * t * (3 - 2 * t));
          window.__aimClip(from.map((v, i) => v + (to[i] - v) * ease));
        }
        await wait(holdMs);
      }
    },
    [PATH, LEG_MS, HOLD_MS]
  );
  mark('ends');
  await page.waitForTimeout(TAIL_MS);
  await shot('clip-end');
};
