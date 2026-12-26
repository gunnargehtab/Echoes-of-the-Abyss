/**
 * Gate 6's other half: "the frame also holds the display's 16.7 ms interval at
 * those cameras". The render-stack's four, paced, with the HUD and its glass as
 * a player has them, then three of the issue's own, two of them beside a base.
 * No load is drawn: a paced frame's GPU time is not gate 6's reading.
 *
 *   OUT_DIR=<dir> VIEW_W=1920 VIEW_H=1080 \
 *     node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
 *     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2366/gpu/paced.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import gate from '../../../../tools/render-stack/capture.mjs';

const OUT = process.env.OUT_DIR;

export default async ({ page }) => {
  await page.evaluate(() => {
    delete window.__perspectiveGpuQueue;
    // Every frame's interval, by station: the probe keeps the mean and the worst alone.
    const log = (window.__paced = []);
    const mark = window.__perspectiveStation;
    window.__perspectiveStation = (name) => {
      log.push({ name, at: [] });
      return mark(name);
    };
    const tick = (now) => {
      log.at(-1)?.at.push(now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  let n = 0;
  const dir = join(OUT, 'gate');
  mkdirSync(dir, { recursive: true });
  await gate({
    page,
    shot: async (name) => {
      // The window ends before the screenshot, whose capture holds a frame.
      await page.evaluate(() => window.__paced.push({ name: 'shot', at: [] }));
      const file = join(dir, `${String(++n).padStart(2, '0')}-${name}.png`);
      await page.screenshot({ path: file });
      return file;
    },
  });
  // On the same clock.
  for (const [name, x, z, d, yawDeg, pitchDeg, focusDepthM] of [
    ['bed', 620, 2420, 620, 35, 15, 600],
    ['life-field', 1900, 1450, 330, -30, 12, 200],
    ['wreck', 1377, 1483, 280, -40, 22, 600],
  ]) {
    await page.evaluate(
      ([x, z, d, aim]) => window.__perspectiveCamera(x, z, d, aim),
      [x, z, d, { yawDeg, pitchDeg, focusDepthM }]
    );
    await page.waitForTimeout(1200);
    await page.evaluate((n) => window.__perspectiveStation(n), name);
    await page.waitForTimeout(5000);
    const p = await page.evaluate(() => {
      window.__paced.push({ name: 'shot', at: [] });
      const { avgConnMs, avgOverlayMs, avgGpuMs, drawCalls, worstConn } = window.__perspectiveProbe();
      return { avgConnMs, avgOverlayMs, avgGpuMs, drawCalls, worstConn };
    });
    console.log(JSON.stringify({ camera: name, ...p }));
  }
  const rows = await page.evaluate(() =>
    window.__paced
      .filter(({ name, at }) => name !== 'shot' && at.length > 60)
      .map(({ name, at }) => {
        const d = at.slice(1).map((t, i) => t - at[i]);
        const sorted = [...d].sort((a, b) => a - b);
        const q = (p) => +sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))].toFixed(2);
        return {
          camera: name,
          frames: d.length,
          meanMs: +((at.at(-1) - at[0]) / d.length).toFixed(2),
          medianMs: q(0.5),
          p95Ms: q(0.95),
          worstMs: q(1),
          over25: d.filter((x) => x > 25).length,
        };
      })
  );
  writeFileSync(join(OUT, 'paced.json'), `${JSON.stringify(rows, null, 1)}\n`);
  for (const row of rows) console.log(JSON.stringify(row));
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Return to port/ }).click({ timeout: 8000 });
  await page.getByRole('button', { name: /Abandon the water/ }).click({ timeout: 8000 });
  await page.waitForTimeout(700);
};
