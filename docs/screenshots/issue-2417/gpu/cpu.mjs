/** The page's own time a frame in a running match, unpaced, at three cameras: `conn` is the world view's part. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const CAMS = { home: null, corridor: [2750, 2900, 700, 45, 12, 1500], overview: [4000, 3400, 2600, 0, 28, 1500] };
export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 120000 });
  await page.waitForTimeout(4000);
  const own = await page.evaluate(() => window.__perspectiveProbe().ownCentre);
  const rows = {};
  for (const round of [1, 2])
    for (const [name, cam] of Object.entries(CAMS)) {
      await page.evaluate(([x, z, d, yawDeg, pitchDeg, focusDepthM]) => window.__perspectiveCamera(x, z, d, { yawDeg, pitchDeg, focusDepthM }), cam ?? [own.x, own.y ?? own.z, 2600, 0, 55, null]);
      await page.waitForTimeout(800);
      await page.evaluate((s) => window.__perspectiveStation(s), `${name}-${round}`);
      await page.waitForFunction(() => { const p = window.__perspectiveProbe(); return p.stationFrames >= 300 && p.avgFrames >= 240; }, null, { timeout: 60000 });
      (rows[name] ??= []).push(await page.evaluate(() => { const p = window.__perspectiveProbe(); return { conn: p.avgConnMs, frame: p.avgFrameMs }; }));
    }
  console.log(JSON.stringify(rows));
  writeFileSync(join(process.env.OUT_DIR, 'cpu.json'), `${JSON.stringify(rows)}\n`);
};
