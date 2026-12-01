// The silt past the crater's edge (#1904), as a run-game steps module: two
// low cameras over the free-water study's edge, looking out across it, where
// a player can tell the map's ground from the ground past it, at Low and then
// High with the HUD on. The silt detail fades out between 2 and 8 m a pixel
// (SEABED_DETAIL.FADE_M_PER_PX), so these stand a few hundred metres off the
// edge, where it is whole; the three cameras of docs/screenshots/issue-1799
// stand too far, or look away from the edge.
//
//   SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' VIEW_W=1920 VIEW_H=1080 \
//     node .claude/skills/run-game/scripts/drive.mjs --url 'http://localhost:5173/?study=free-water' \
//     --out docs/screenshots/issue-1904/software/branch --steps docs/screenshots/issue-1904/frames.mjs
//
// Low draws no ground past the edge, so its frames are the control. Reduced
// motion holds the snow, the bodies and the camera's sway, so two runs frame
// alike but for the water's flakes. A software rasteriser's frames are
// labelled so in readings.json and are never offered for acceptance.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// name, plan x, plan z, dolly, yaw, pitch, focus depth (null: the seabed).
// The eye stands on the map and looks out across the edge the focus is on:
// yaw 90 looks west, yaw 0 north.
const POSES = [
  ['edge-west', 0, 1875, 600, 90, 18, null],
  ['edge-north', 2000, 0, 600, 0, 18, null],
];

const aim = (page, [, x, z, distance, yawDeg, pitchDeg, focusDepthM]) =>
  page.evaluate(
    ({ x, z, distance, yawDeg, pitchDeg, focusDepthM }) =>
      window.__perspectiveCamera(x, z, distance, { yawDeg, pitchDeg, focusDepthM }),
    { x, z, distance, yawDeg, pitchDeg, focusDepthM }
  );

export default async ({ page, shot }) => {
  page.setDefaultTimeout(240000);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3, null, {
    timeout: 120000,
  });
  await page.waitForFunction(() => window.__perspectiveProbe().props > 0, null, {
    timeout: 120000,
  });
  await page.waitForTimeout(3000);
  const renderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  });
  const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  const hold = software ? 6 : 240;
  const settle = async (label) => {
    await page.evaluate((label) => window.__perspectiveStation(label), label);
    await page.waitForFunction(
      (hold) => window.__perspectiveProbe().stationFrames >= hold,
      hold,
      { timeout: 600000 }
    );
    return page.evaluate(() => window.__perspectiveProbe());
  };
  const readings = [];
  let dir;
  for (const quality of (process.env.QUALITY ?? 'low,high').split(',')) {
    await page.evaluate((q) => window.__perspectiveQuality(q), quality);
    await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding, null, {
      timeout: 120000,
    });
    await page.waitForTimeout(software ? 8000 : 2000);
    for (const pose of POSES) {
      await aim(page, pose);
      const probe = await settle(`${quality}-${pose[0]}`);
      dir = dirname(await shot(`${quality}-${pose[0]}`));
      readings.push({
        name: pose[0],
        quality,
        camera: pose.slice(1),
        passes: probe.passes,
        calls: probe.drawCalls,
        triangles: probe.triangles,
        outerGround: probe.graphicsQuality?.outerGround ?? null,
        sway: probe.sway ?? null,
      });
      writeFileSync(
        join(dir, 'readings.json'),
        JSON.stringify({ renderer, software, readings }, null, 2) + '\n'
      );
    }
  }
};
