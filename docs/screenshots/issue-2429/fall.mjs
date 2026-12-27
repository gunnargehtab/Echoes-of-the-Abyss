/**
 * #2429's frames: the fall of Sorrowgate's arch, with its dust held at chosen seconds.
 *
 *   VIEW_W=1920 VIEW_H=1080 SETTINGS_JSON='{"graphicsQuality":"high"}' POSES=H,F AT=4,8 TAG=built \
 *     node .claude/skills/run-game/scripts/drive.mjs --entry tutorial --url http://localhost:5173/ \
 *       --out <dir> --steps docs/screenshots/issue-2429/fall.mjs
 *
 * The arch falls at T+10:40 and a run waits for it; early.py brings it forward in a private copy.
 *
 *   POSES   H the opening, F the west pier from 330 m, N the flight from 260 m, L the low court,
 *           I inside the dust, T straight down, S survey
 *   AT      seconds after the ground change, each held (`window.__archStudy({ fallS })`). A build
 *           from before this change cannot hold one, so there they are real seconds, in order
 *   HUD=0   leaves the panels and the marks out; PARTICLES=0 the snow and the motes
 *   CLIP=1  films instead: FPS frames for each second of the dust, SECS seconds of it, the
 *           camera coming down from H to N. The dust's clock is held for each frame, so the clip
 *           runs at the fall's own speed however slow the machine draws
 *   GPU=1   prints gate 6's reading at each pose with the dust held at each second, and without it
 */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const OUT = resolve(process.argv[process.argv.indexOf('--out') + 1]);
const env = (name, fallback) => process.env[name] ?? fallback;
const TAG = env('TAG', 'frame');
const POSES = env('POSES', 'H,F').split(',');
const AT = env('AT', '4,8').split(',').map(Number);

/** x, z, distance, and the aim: `window.__perspectiveCamera`'s arguments. H is where the match opens. */
const POSE = {
  F: [2330, 2265, 330, { pitchDeg: 16, yawDeg: 14, focusDepthM: 1430 }],
  N: [2550, 2420, 260, { pitchDeg: 12, yawDeg: 0, focusDepthM: 1400 }],
  L: [2550, 2750, 650, { pitchDeg: 12, yawDeg: 0, focusDepthM: 1450 }],
  I: [2550, 2300, 120, { pitchDeg: 20, yawDeg: 40, focusDepthM: 1450 }],
  T: [2550, 2300, 900, { pitchDeg: 89, yawDeg: 0, focusDepthM: null }],
  S: [2500, 2000, 6500, { pitchDeg: 55, yawDeg: 0, focusDepthM: null }],
};

export default async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  const probe = (read) => page.evaluate(read);
  const aim = async (pose, settleMs = 1200) => {
    await page.evaluate((args) => window.__perspectiveCamera(...args), pose);
    await page.waitForTimeout(settleMs);
  };
  /** Hold the dust at a second, and wait until the frame that draws it is on the screen. */
  const hold = (second) =>
    page.evaluate(async (fallS) => {
      window.__archStudy({ fallS });
      for (let i = 0; i < 4; i++) await new Promise((done) => requestAnimationFrame(done));
    }, second);
  const shoot = async (name, format = 'png') => {
    const { data } = await cdp.send('Page.captureScreenshot', { format, quality: format === 'png' ? undefined : 93 });
    writeFileSync(join(OUT, name), Buffer.from(data, 'base64'));
  };

  // Every hull's own model has landed: the opening is what the first frames of a match show.
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60_000 });
  POSE.H = await probe(() => {
    const { focus, distance, pitchDeg, yawDeg } = window.__perspectiveProbe();
    return [focus.xM, focus.zM, distance, { pitchDeg, yawDeg, focusDepthM: focus.depthM }];
  });
  const canHold = await probe(() => 'dustPuffs' in window.__perspectiveProbe());
  await probe(() => window.__archStudy({ fallS: 0 }));
  await aim(POSE[POSES[0]]);
  if (env('HUD', '1') === '0') {
    await page.evaluate(() => {
      const world = document.querySelector('.perspective-host');
      for (const other of world.parentElement.children) if (other !== world) other.style.visibility = 'hidden';
      for (const log of document.querySelectorAll('.contact-log,.mission-log')) log.style.visibility = 'hidden';
    });
  }
  if (env('PARTICLES', '1') === '0') await page.evaluate(() => window.__perspectiveParticles(false));

  // The arch's lamps go in the frame of the change, on every build.
  await page.waitForFunction(() => window.__perspectiveProbe().landmarkLampsPx.length === 0, null, {
    polling: 100,
    timeout: 700_000,
  });
  const fellAt = Date.now();

  if (env('CLIP', '0') === '1') {
    const fps = Number(env('FPS', '10'));
    const frames = fps * Number(env('SECS', '16'));
    const [from, to] = [POSE.H, POSE.N];
    for (let k = 0; k < frames; k++) {
      // Still at the opening for the first two seconds, then down to the flight, eased.
      const t = Math.min(1, Math.max(0, (k / fps - 2) / 9));
      const s = t * t * (3 - 2 * t);
      const mix = (a, b) => a + (b - a) * s;
      const near = Math.exp(mix(Math.log(from[2]), Math.log(to[2])));
      const at = [mix(from[0], to[0]), mix(from[1], to[1]), near];
      const [a, b] = [from[3], to[3]];
      at.push({
        pitchDeg: mix(a.pitchDeg, b.pitchDeg),
        yawDeg: mix(a.yawDeg, b.yawDeg),
        focusDepthM: mix(a.focusDepthM ?? 1500, b.focusDepthM),
      });
      await aim(at, 0);
      await hold(k / fps);
      await shoot(`${TAG}-${String(k).padStart(3, '0')}.jpg`, 'jpeg');
    }
    console.log(`${frames} frames in ${Math.round((Date.now() - fellAt) / 1000)} s`);
    return;
  }

  for (const name of POSES) {
    await aim(POSE[name]);
    for (const second of AT) {
      if (canHold) await hold(second);
      else await page.waitForTimeout(Math.max(0, fellAt + second * 1000 - Date.now()));
      if (env('GPU', '0') === '1') {
        console.log(name, second, JSON.stringify(await gpuMs(page)));
        continue;
      }
      // The first copy lets the held frame through; the second is the one kept.
      await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 30 });
      await shoot(`${TAG}-${name}-${second}.png`);
    }
  }
  const { passes, dustPuffs, graphicsQuality } = await probe(() => window.__perspectiveProbe());
  console.log(JSON.stringify({ canHold, dustPuffs, drawn: graphicsQuality.drawn, passes }));
};

/** Gate 6's GPU time over ten seconds at this camera, split by pass where the driver says. */
async function gpuMs(page) {
  await page.evaluate(() => window.__perspectiveStation('dust'));
  await page.waitForTimeout(10_000);
  return page.evaluate(() => {
    const { avgGpuMs, worstGpuMs, gpuFrames, gpuParts, drawCalls } = window.__perspectiveProbe();
    return { avgGpuMs, worstGpuMs, gpuFrames, gpuParts, drawCalls };
  });
}
