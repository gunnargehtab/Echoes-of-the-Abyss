// #2259's Low control, a drive.mjs --steps module: the opening fleet with nothing lost,
// at the three cameras loss.mjs films a loss from, about the last Caisson where it starts.
// Run against `main` twice and against the branch once, and read with framediff.mjs:
//
//   SETTINGS_JSON='{"graphicsQuality":"low"}' VIEW_W=1280 VIEW_H=760 \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 0 \
//     --url 'http://localhost:5173/?map=ventfront-divide' \
//     --steps docs/screenshots/issue-2259/low-control/control.mjs

const CAMERAS = [
  { name: 'close', distance: 360, pitchDeg: 38, yawDeg: 25 },
  { name: 'home', distance: 900, pitchDeg: 55, yawDeg: 0 },
  { name: 'survey', distance: 2600, pitchDeg: 62, yawDeg: 0 },
];

export default async ({ page, shot }) => {
  await page.waitForTimeout(6000);
  const hull = await page.evaluate(() => {
    const unit = window
      .__perspectiveLamps()
      .units.filter((unit) => unit.name === 'Caisson')
      .at(-1);
    return { x: unit.xM, z: unit.zM, depthM: unit.depthM };
  });
  for (const { name, distance, pitchDeg, yawDeg } of CAMERAS) {
    await page.evaluate(
      ([x, z, distance, pitchDeg, yawDeg, focusDepthM]) =>
        window.__perspectiveCamera(x, z, distance, { pitchDeg, yawDeg, focusDepthM }),
      [hull.x, hull.z, distance, pitchDeg, yawDeg, hull.depthM]
    );
    await page.waitForTimeout(4000);
    await shot(name);
  }
};
