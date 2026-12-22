// The Harvester beam options, switched live over the staged tree: one navy a drive.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const SEAT = { 0: [15, -10, 0], 1: [27, -5, 0], 2: [25, -4.8, 0], 3: [29, -3.1, 0] };
// a stand-in lamp's middle, 0.7 m in radius, hung on the keel
const navy = Number(process.env.NAVY);
const WORK_SIG = navy === 1 ? 38 : 45;
const CAMERAS = [
  ['close', 542, 1958, 420, -60, 2, 300],
  ['near', 430, 1890, 270, -50, 14, 378],
];
export default async ({ page, shot }) => {
  page.setDefaultTimeout(240000);
  writeFileSync(join('.dev-loop/harv', `started-${navy}`), '');
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3);
  await page.waitForFunction(() => window.__perspectiveProbe().props > 0);
  await page.evaluate(() => window.__perspectiveQuality('high'));
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding);
  await page.waitForFunction(() => (window.__perspectiveProbe().fixtureAssets['env-rim-manta'] ?? 0) > 0);
  await page.waitForTimeout(2500);
  const options = (process.env.OPTIONS ?? 'A,B,C,D').split(',');
  const readings = [];
  let dir;
  for (const [state, sig, work] of [['rest', 18, false], ['work', WORK_SIG, true]]) {
    for (const option of options) {
      await page.evaluate((v) => { window.__harv = v; }, { option, sig, work, seat: SEAT[navy] });
      await page.waitForTimeout(state === 'work' ? 5000 : 1200);
      for (const [name, x, z, distance, yawDeg, pitchDeg, focusDepthM] of CAMERAS) {
        await page.evaluate((c) => window.__perspectiveCamera(c.x, c.z, c.distance, c),
          { x, z, distance, yawDeg, pitchDeg, focusDepthM });
        await page.waitForTimeout(1200);
        dir = dirname(await shot(`${state}-${option}-${name}`));
        readings.push({ state, option, name, ...(await page.evaluate(() => ({
          units: window.__perspectiveLamps().units.map((u) => [u.name, u.sig]),
          lights: window.__perspectiveSearchlights().lights,
        }))) });
      }
    }
  }
  writeFileSync(join(dir, 'options.json'), JSON.stringify(readings, null, 1));
};
