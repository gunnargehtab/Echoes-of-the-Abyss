// A Harvester's work light as built (#2197), one navy a drive, at rest and at work over the
// staged tree (built.patch): the navy, the Harvester's SIG and its cargo are staged, and the
// lamp, the beam and the rest of the frame are the game's.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const navy = Number(process.env.NAVY);
// Standard throttle on nodules, or a Commune hull cutting crystal (docs/economy.md section 3).
const WORK_SIG = navy === 1 ? 38 : 45;
// name, plan x, plan z, dolly, yaw, pitch, focus depth: issue-1799's Home, Close and Survey,
// the options' near camera, and one under the bow that shows the lamp.
const CAMERAS = [
  ['home', 709, 1710, 1200, -34, 15, 300],
  ['close', 542, 1958, 420, -60, 2, 300],
  ['survey', 2000, 2000, 10000, 0, 88, null],
  ['near', 430, 1890, 270, -50, 14, 378],
  ['lamp', 400, 1876, 130, -40, 10, 320],
];

export default async ({ page, shot, recordingStartedMs }) => {
  page.setDefaultTimeout(240000);
  writeFileSync(join('.dev-loop/harv', `started-${navy}`), '');
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3);
  await page.waitForFunction(() => window.__perspectiveProbe().props > 0);
  const readings = [];
  let dir;
  const take = async (quality, state, sig, work, cameras) => {
    await page.evaluate((v) => (window.__harv = v), { sig, work });
    await page.waitForTimeout(work ? 5000 : 1200);
    for (const [name, x, z, distance, yawDeg, pitchDeg, focusDepthM] of cameras) {
      await page.evaluate((c) => window.__perspectiveCamera(c.x, c.z, c.distance, c), {
        x, z, distance, yawDeg, pitchDeg, focusDepthM,
      });
      await page.waitForTimeout(1200);
      dir = dirname(await shot(`${quality}-${state}-${name}`));
      readings.push({
        quality, state, name,
        ...(await page.evaluate(() => ({
          units: window.__perspectiveLamps().units.map((u) => [u.name, u.sig]),
          lights: window.__perspectiveSearchlights().lights,
        }))),
      });
    }
  };
  if (process.env.CLIP !== '1') await take('low', 'rest', 18, false, CAMERAS);
  await page.evaluate(() => window.__perspectiveQuality('high'));
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding);
  await page.waitForFunction(
    () => (window.__perspectiveProbe().fixtureAssets['env-rim-manta'] ?? 0) > 0
  );
  await page.waitForTimeout(2500);
  if (process.env.CLIP === '1') {
    // At work, Home to the near camera, a step a frame.
    const [from, to] = [CAMERAS[0], CAMERAS[3]];
    await take('clip', 'work', WORK_SIG, true, [from]);
    const mark = (what) =>
      console.log(`clip: ${what} ${((Date.now() - recordingStartedMs) / 1000).toFixed(1)} s in`);
    mark('the move starts');
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const at = from.map((v, k) => (k ? v + (to[k] - v) * t * t * (3 - 2 * t) : v));
      await page.evaluate(
        ([, x, z, distance, yawDeg, pitchDeg, focusDepthM]) =>
          window.__perspectiveCamera(x, z, distance, { yawDeg, pitchDeg, focusDepthM }),
        at
      );
      await page.waitForTimeout(50);
    }
    await page.waitForTimeout(5000);
    mark('the hold ends');
    return;
  }
  await take('high', 'rest', 18, false, CAMERAS);
  await take('high', 'work', WORK_SIG, true, CAMERAS);
  writeFileSync(join(dir, 'built.json'), JSON.stringify(readings, null, 1));
};
