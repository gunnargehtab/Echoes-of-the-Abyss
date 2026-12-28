/**
 * Whether the page stutters as Sorrowgate's arch falls (#2429): every gap between two frames, and every task over
 * 50 ms, from 3 s before the fall to 21 s after it, in real time and at the screen's own pace. The dust's clock runs
 * free here, where fall.mjs holds it.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60000 });
  const row = await page.evaluate(
    () =>
      new Promise((done) => {
        const frames = [];
        const tasks = [];
        let fell = null;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) tasks.push([e.startTime, e.duration]);
        }).observe({ type: 'longtask' });
        const step = (now) => {
          frames.push(now);
          if (fell === null && window.__perspectiveProbe().landmarkLampsPx.length === 0) fell = now;
          if (fell !== null && now > fell + 21000) {
            const gaps = frames.slice(1).map((t, i) => [Math.round(frames[i] - fell), +(t - frames[i]).toFixed(1)]);
            const near = gaps.filter(([at]) => at > -3000);
            done({
              frames: near.length,
              over20: near.filter(([, ms]) => ms > 20),
              tasks: tasks.map(([at, ms]) => [Math.round(at - fell), Math.round(ms)]).filter(([at]) => at > -3000),
              puffs: window.__perspectiveProbe().dustPuffs,
            });
          } else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      })
  );
  console.log(JSON.stringify(row));
  writeFileSync(join(process.env.OUT_DIR, 'hitch.json'), `${JSON.stringify(row)}\n`);
};
