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
 *           from before this change cannot hold one, so there they are real seconds, in order.
 *           REAL=1 asks for real seconds on any build, to set two beside each other
 *   HUD=0   leaves the panels and the marks out; PARTICLES=0 the snow and the motes
 *   CLIP=1  films instead: FPS frames for each second of the dust, SECS seconds of it, the
 *           camera coming down from H to N. The dust's clock is held for each frame, so the clip
 *           runs at the fall's own speed however slow the machine draws. FROM=100 goes on from
 *           that frame, for a machine that takes it in two runs
 *   GPU=1   reads gate 6 instead: queued GPU milliseconds at each pose, with the dust held at each
 *           second and with it down, there and back. UNPACED=1 for the drive; QUEUE_STEPS is the
 *           load, as issue-1683/gpu.mjs has it, and WINDOW the frames of a reading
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
  const hold = (second, frames = 4) =>
    page.evaluate(
      async ([fallS, frames]) => {
        window.__archStudy({ fallS });
        for (let i = 0; i < frames; i++) await new Promise((done) => requestAnimationFrame(done));
      },
      [second, frames]
    );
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
  const canHold =
    env('REAL', '0') !== '1' && (await probe(() => 'dustPuffs' in window.__perspectiveProbe()));
  if (canHold) await probe(() => window.__archStudy({ fallS: 0 }));
  await aim(POSE[POSES[0]]);
  if (env('HUD', '1') === '0') {
    await page.evaluate(() => {
      const world = document.querySelector('.perspective-host');
      for (const other of world.parentElement.children) if (other !== world) other.style.visibility = 'hidden';
    });
    // A panel that opens later is hidden too: the mission speaks after the fall.
    await page.addStyleTag({ content: '.contact-log, .mission-log { visibility: hidden !important }' });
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
    for (let k = Number(env('FROM', '0')); k < frames; k++) {
      // Still at the opening for the first second and a half, then down to the flight, eased.
      const t = Math.min(1, Math.max(0, (k / fps - 1.5) / 7));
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
      await hold(k / fps, 2);
      await shoot(`${TAG}-${String(k).padStart(3, '0')}.jpg`, 'jpeg');
    }
    console.log(`${frames} frames in ${Math.round((Date.now() - fellAt) / 1000)} s`);
    return;
  }

  for (const name of POSES) {
    await aim(POSE[name]);
    if (env('GPU', '0') === '1') {
      await gpuReadings(page, name, hold);
      continue;
    }
    for (const second of AT) {
      if (canHold) await hold(second);
      else await page.waitForTimeout(Math.max(0, fellAt + second * 1000 - Date.now()));
      // The first copy lets the held frame through; the second is the one kept.
      await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 30 });
      await shoot(`${TAG}-${name}-${second}.png`);
    }
  }
  const { passes, dustPuffs, graphicsQuality } = await probe(() => window.__perspectiveProbe());
  console.log(JSON.stringify({ canHold, dustPuffs, drawn: graphicsQuality.drawn, passes }));
};

/** One pose's readings, by issue-1683/gpu.mjs's method: queued behind a load the frame does not draw. */
async function gpuReadings(page, name, hold) {
  const frames = Number(env('WINDOW', '240'));
  const read = async (label) => {
    await page.evaluate((l) => window.__perspectiveStation(l), label);
    await page.waitForFunction(
      (n) => {
        const { stationFrames, gpuTimer, gpuFrames } = window.__perspectiveProbe();
        return stationFrames >= n && (gpuTimer !== 'timing' || gpuFrames >= n);
      },
      frames,
      { timeout: 900_000 }
    );
    return page.evaluate(() => {
      const { gpuTimer, avgGpuMs, worstGpuMs, gpuQueue, avgFrameMs, drawCalls } =
        window.__perspectiveProbe();
      return { gpuTimer, avgGpuMs, worstGpuMs, loadMs: gpuQueue?.avgMs, avgFrameMs, drawCalls };
    });
  };
  // Every puff has settled by 20.4 s, and the draw is still made: what it adds is its pixels.
  const DOWN = 20.4;
  await hold(DOWN);
  console.log(name, 'unqueued, the dust down', JSON.stringify(await read(`${name}-unqueued`)));
  await page.evaluate((steps) => window.__perspectiveGpuQueue(steps), Number(env('QUEUE_STEPS', '60000')));
  const there = [DOWN, ...AT];
  for (const second of [...there, ...[...there].reverse()]) {
    await hold(second);
    await page.waitForTimeout(400);
    const reading = await read(`${name}-${second}`);
    console.log(name, second === DOWN ? 'the dust down' : `${second} s`, JSON.stringify(reading));
  }
  await page.evaluate(() => window.__perspectiveGpuQueue(0));
  await read(`${name}-queue-off`);
}
