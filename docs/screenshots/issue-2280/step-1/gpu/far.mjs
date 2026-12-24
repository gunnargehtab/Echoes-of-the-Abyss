// Whether a leaf's veins shimmer from afar, as a run-game steps module over ../staging.patch with
// STAGE=roster. The camera slides over all twenty hulls a quarter of a pixel at a time, 40 stills
// at 900 m and 40 at 1,800, the range a match is played from. flicker.mjs reads them.
export default async ({ page, shot }) => {
  await page.waitForFunction(
    () => {
      const p = window.__perspectiveProbe?.();
      return p && p.modelBacked >= 20 && !p.programHold.holding;
    },
    null,
    { timeout: 120000 }
  );
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const [world, ...over] = document.querySelectorAll('canvas');
    for (const canvas of over) canvas.style.visibility = 'hidden';
    for (const el of document.body.querySelectorAll('*'))
      if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
        el.style.visibility = 'hidden';
  });
  for (const distance of [900, 1800])
    for (let i = 0; i < 40; i++) {
      // A 1920-pixel frame shows 5.35 pixels a metre from 250 m, so this is a quarter of one.
      await page.evaluate(
        ([x, d]) =>
          new Promise((ok) => {
            window.__perspectiveCamera(x, 2700, d, { yawDeg: 0, pitchDeg: 55, focusDepthM: 380 });
            requestAnimationFrame(() => requestAnimationFrame(ok));
          }),
        [1300 + (i * distance) / 5350, distance]
      );
      if (i === 0) await page.waitForTimeout(700);
      await shot(`${distance}-${String(i).padStart(2, '0')}`);
    }
};
