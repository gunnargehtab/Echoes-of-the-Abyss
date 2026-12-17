// Reduced motion at promotion (#2154), as a run-game steps module: the Close
// and Home cameras of docs/screenshots/issue-1799/README.md at High, each
// shot twice in one page, `HOLD_S` seconds apart (default 20). Under reduced
// motion the lanterns, the far bloom and the comb jellies hold, so a pair
// differs by nothing they draw; with motion on, the same pair is the control
// that shows the script sees them move. Snow is off in both, so it is not read.
//
//   SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true,"waterDensity":0}' \
//     VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
//     --headed --channel msedge --url 'http://localhost:5173/?study=free-water' \
//     --out docs/screenshots/issue-2154/held --steps docs/screenshots/issue-2154/held.mjs
//   node tools/render-stack/framediff.mjs <out>/NN-close-a.png <out>/NN-close-b.png
//
// The control is the same with `"reducedMotion":false`. It writes probe.json
// beside the frames: the poses and the life each stood.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// name, plan x, plan z, dolly, yaw, pitch, focus depth: issue-1799's poses.
const POSES = [
  ['close', 542, 1958, 420, -60, 2, 300],
  ['home', 709, 1710, 1200, -34, 15, 300],
];
const HOLD_MS = Number(process.env.HOLD_S ?? 20) * 1000;

export default async ({ page, shot }) => {
  page.setDefaultTimeout(300000);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3, null, {
    timeout: 180000,
  });
  await page.waitForFunction(() => window.__perspectiveProbe().props > 0, null, {
    timeout: 180000,
  });
  await page.waitForTimeout(3000);
  const drawn = await page.evaluate(() => window.__perspectiveQuality('high'));
  if (drawn !== 'high') throw new Error(`the view draws ${drawn}, asked high`);
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding, null, {
    timeout: 180000,
  });
  // High's own bodies decode after the switch.
  await page.waitForFunction(
    () => {
      const p = window.__perspectiveProbe();
      return (
        (p.jellyLights ?? 0) > 0 &&
        (p.farLanterns ?? 0) > 0 &&
        (p.fixtureAssets['env-comb-jelly'] ?? 0) > 0 &&
        (p.combLights ?? 0) > 0
      );
    },
    null,
    { timeout: 180000 }
  );
  await page.waitForTimeout(6000);
  const readings = [];
  let dir;
  for (const [name, x, z, distance, yawDeg, pitchDeg, focusDepthM] of POSES) {
    await page.evaluate((a) => window.__perspectiveCamera(a.x, a.z, a.distance, a), {
      x,
      z,
      distance,
      yawDeg,
      pitchDeg,
      focusDepthM,
    });
    await page.waitForTimeout(12000);
    const first = await shot(`${name}-a`);
    await page.waitForTimeout(HOLD_MS);
    await shot(`${name}-b`);
    dir = dirname(first);
    const probe = await page.evaluate(() => {
      const p = window.__perspectiveProbe();
      return {
        eye: p.eye,
        focus: p.focus,
        life: {
          combs: p.fixtureAssets['env-comb-jelly'] ?? 0,
          combLights: p.combLights ?? 0,
          jellyLights: p.jellyLights ?? 0,
          farLanterns: p.farLanterns ?? 0,
        },
      };
    });
    readings.push({ name, holdS: HOLD_MS / 1000, pose: [x, z, distance, yawDeg, pitchDeg, focusDepthM], probe });
  }
  writeFileSync(join(dir, 'probe.json'), JSON.stringify(readings, null, 2) + '\n');
};
