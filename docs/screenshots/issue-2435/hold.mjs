/**
 * Whether the picture holds as Sorrowgate's arch falls (#2435, #2440), in real time and at the screen's own pace, from
 * 3 s before the change to 8 s after it. Three readings, since no one of them shows every hold:
 *
 *   gaps    every gap between two of the page's frames over 20 ms: the page itself was held
 *   tasks   every task of the page over 50 ms, which says whether its own work held it: a gap with no task beside it was
 *           held elsewhere, or by less than that
 *   kept    the frames in which the canvas kept its last picture while a shader linked (`PerspectiveView.precompile`):
 *           the page runs on, so no gap shows them, and the falling stones stand still
 *
 *   POSE=W  from over the whole map, where two hulls' beams lie on a prop; else from the opening
 *
 * One fall a match, so one view a run. issue-2429/early.py brings the fall forward in a private copy, but read `kept` in a
 * match played to T+10:40: brought forward, it can also show shaders that a real match has long since built.
 */
export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60_000 });
  const pose = process.env.POSE === 'W' ? 'W' : 'H';
  if (pose === 'W') {
    await page.evaluate(() => window.__perspectiveCamera(2550, 2600, 5200, { pitchDeg: 40, yawDeg: 0, focusDepthM: 1250 }));
  }
  const read = await page.evaluate(
    () =>
      new Promise((done) => {
        const [frames, tasks, held] = [[], [], []];
        let fell = null;
        let asked = 0;
        new PerformanceObserver((list) => {
          for (const { startTime, duration } of list.getEntries()) tasks.push([startTime, duration]);
        }).observe({ type: 'longtask' });
        const step = (now) => {
          frames.push(now);
          // The probe is not free: every frame until the change, for its moment, and ten times a second from then on.
          if (fell === null || now - asked > 100) {
            const { landmarkLampsPx, programHold } = window.__perspectiveProbe();
            if (fell === null && landmarkLampsPx.length === 0) fell = now;
            held.push([now, programHold.heldFrames]);
            asked = now;
          }
          if (fell === null || now < fell + 8000) return void requestAnimationFrame(step);
          const at = (ms) => Math.round(ms - fell);
          const near = ([ms]) => ms > fell - 3000;
          const gaps = frames.slice(1).map((ms, i) => [frames[i], ms - frames[i]]).filter(near);
          done({
            frames: gaps.length,
            longest: +Math.max(...gaps.map(([, ms]) => ms)).toFixed(1),
            gaps: gaps.filter(([, ms]) => ms > 20).map(([ms, gap]) => [at(ms), +gap.toFixed(1)]),
            tasks: tasks.filter(near).map(([ms, long]) => [at(ms), Math.round(long)]),
            kept: held.slice(1).map(([ms, n], i) => [ms, n - held[i][1]]).filter(near).filter(([, n]) => n > 0).map(([ms, n]) => [at(ms), n]),
          });
        };
        requestAnimationFrame(step);
      })
  );
  console.log(JSON.stringify({ pose, ...read }));
};
