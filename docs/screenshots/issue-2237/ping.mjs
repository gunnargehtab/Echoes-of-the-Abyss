// One ping, with the page’s clock slowed so a software rasteriser draws the ring mid-flight:
// `SETTINGS_JSON=… VIEW_DPR=2 OUT=<dir> node .claude/skills/run-game/scripts/drive.mjs --steps <this file>`.
const RATE = Number(process.env.RATE ?? 0.08);
export default async ({ page }) => {
  const out = process.env.OUT;
  await page.waitForTimeout(3000);
  const c = await (await page.waitForFunction(() => window.__perspectiveProbe().ownCentre, null, { timeout: 60000 })).jsonValue();
  await page.evaluate(([x, z, d]) => window.__perspectiveCamera(x, z, d, { pitchDeg: 62 }), [c.x + 700, c.z + 500, 9000]);
  await page.keyboard.press('Digit0');
  await page.waitForTimeout(1500);
  await page.evaluate((rate) => {
    const real = performance.now.bind(performance);
    const t0 = real();
    performance.now = () => t0 + (real() - t0) * rate;
  }, RATE);
  await page.keyboard.press('KeyP');
  const start = Date.now();
  for (let i = 0; i < Number(process.env.SHOTS ?? 2); i++) {
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${out}/s${i}.png` });
    console.log(i, Date.now() - start, 'ms');
  }
};
