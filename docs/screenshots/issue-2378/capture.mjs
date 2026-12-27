/**
 * #2378's frames: the prologue at either quality, as a run-game `--steps` module.
 *
 *   VIEW_W=1920 VIEW_H=1080 SETTINGS_JSON='{"graphicsQuality":"high"}' MODE=stations TAG=high \
 *     node .claude/skills/run-game/scripts/drive.mjs --entry tutorial --out <dir> \
 *     --steps docs/screenshots/issue-2378/capture.mjs
 *
 * MODE=stations: docs/sorrowgate-arch-study.md §9's H, C, L and S, and a near one of a lamp
 * on the paving (`G`), one session, from T+00:30.
 * MODE=low, with REDUCED_MOTION=1 and Low asked for: C, L, S and one over open ground (`E`)
 * with no particle and no HUD, for tools/render-stack/framediff.mjs against `main`.
 * MODE=fall: H at 10:30, the west pier's foot (`F`) through the fall at 10:40, and H again.
 * MODE=clip: 60 frames of the camera going from H's pose to C's, for one moving picture.
 */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const OUT = resolve(process.argv[process.argv.indexOf('--out') + 1]);
const MODE = process.env.MODE ?? 'stations';
const TAG = process.env.TAG ?? MODE;
const POSES = {
  C: [2700, 2200, 420, { pitchDeg: 15, yawDeg: 25, focusDepthM: 1300 }],
  L: [2550, 2750, 650, { pitchDeg: 12, yawDeg: 0, focusDepthM: 1450 }],
  S: [2500, 2000, 6500, { pitchDeg: 55, yawDeg: 0, focusDepthM: null }],
  G: [2330, 2230, 260, { pitchDeg: 30, yawDeg: -20, focusDepthM: null }],
  E: [2550, 900, 1500, { pitchDeg: 35, yawDeg: 40, focusDepthM: null }],
  F: [2330, 2265, 330, { pitchDeg: 16, yawDeg: 14, focusDepthM: 1430 }],
};

export default async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  const opened = await page.evaluate(async () => {
    for (;;) {
      const probe = window.__perspectiveProbe?.();
      if (probe?.modelBacked === 6 && typeof window.__echoClock === 'function') {
        const { focus, distance, pitchDeg, yawDeg } = probe;
        return {
          tick: window.__echoClock(),
          wall: Date.now(),
          pose: [focus.xM, focus.zM, distance, { pitchDeg, yawDeg, focusDepthM: focus.depthM }],
        };
      }
      await new Promise((r) => setTimeout(r, 100));
    }
  });
  const zero = opened.wall - (opened.tick / 60) * 1000;
  const until = async (seconds) => {
    const ms = zero + seconds * 1000 - Date.now();
    if (ms > 0) await page.waitForTimeout(ms);
  };
  const pose = (at) => page.evaluate((args) => window.__perspectiveCamera(...args), at);
  const take = async (name) => {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${TAG}-${name}.png`), Buffer.from(data, 'base64'));
    const [tick, drawn] = await page.evaluate(() => [
      window.__echoClock(),
      window.__perspectiveProbe().graphicsQuality.drawn,
    ]);
    console.log(`${TAG}-${name}: ${drawn}, T+${(tick / 60).toFixed(1)} s`);
  };

  if (MODE === 'stations') {
    await until(30);
    await take('H');
    for (const name of ['C', 'L', 'S', 'G']) {
      await pose(POSES[name]);
      await page.waitForTimeout(5000);
      await take(name);
    }
  } else if (MODE === 'low') {
    await page.evaluate(() => {
      window.__perspectiveParticles(false);
      const host = document.querySelector('.perspective-host');
      for (const at of host.parentElement.children) if (at !== host) at.style.visibility = 'hidden';
    });
    for (const name of ['C', 'L', 'S', 'E']) {
      await pose(POSES[name]);
      await page.waitForTimeout(3000);
      await take(name);
    }
  } else if (MODE === 'fall') {
    await until(628);
    await take('H-before');
    await pose(POSES.F);
    for (const at of [636, 641, 643, 646, 653]) {
      await until(at);
      await take(`F-${at}`);
    }
    await pose(opened.pose);
    await page.waitForTimeout(5000);
    await take('H-after');
  } else if (MODE === 'clip') {
    const [from, to] = [opened.pose, POSES.C];
    const depth = (at) => at[3].focusDepthM ?? 1500;
    const frames = 60;
    for (let i = 0; i < frames; i++) {
      const t = i / (frames - 1);
      const s = t * t * (3 - 2 * t);
      const mix = (a, b) => a + (b - a) * s;
      await pose([
        mix(from[0], to[0]),
        mix(from[1], to[1]),
        from[2] * (to[2] / from[2]) ** s,
        {
          pitchDeg: mix(from[3].pitchDeg, to[3].pitchDeg),
          yawDeg: mix(from[3].yawDeg, to[3].yawDeg),
          focusDepthM: mix(depth(from), depth(to)),
        },
      ]);
      // Two frames drawn at the pose before it is taken: the overlay follows by one.
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      );
      await take(String(i).padStart(3, '0'));
    }
  }
};
