// Reduced motion at #2247's promotion, as a run-game steps module: the shelf and the vents
// at High, each shot twice in one page, HOLD_S seconds apart (default 20). The ground's
// relief never moves, so a held pair differs by nothing it draws; with motion on, the same
// pair is the control that shows the script sees what does move. promotion.sh runs both.
const POSES = [
  ['shelf', 1150, 2050, 900, 40],
  ['vents', 3950, 3400, 600, 45],
];
const HOLD_MS = Number(process.env.HOLD_S ?? 20) * 1000;

export default async ({ page, shot }) => {
  page.setDefaultTimeout(300000);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0);
  await page.waitForFunction(() => window.__perspectiveProbe().ventPlumes > 0);
  await page.waitForTimeout(3000);
  const drawn = await page.evaluate(() => window.__perspectiveQuality('high'));
  if (drawn !== 'high') throw new Error(`the view draws ${drawn}, asked high`);
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding);
  await page.waitForTimeout(6000);
  for (const [name, x, z, distance, pitchDeg] of POSES) {
    await page.evaluate(
      (a) => window.__perspectiveCamera(a.x, a.z, a.distance, { ...a, focusDepthM: null }),
      { x, z, distance, yawDeg: 0, pitchDeg }
    );
    await page.waitForTimeout(6000);
    await shot(`${name}-a`);
    await page.waitForTimeout(HOLD_MS);
    await shot(`${name}-b`);
  }
};
