// The sheen side-on, as a run-game steps module over ../roster.patch: the Succentor, the Dredge and
// the Thurible, each alone in the middle of the frame from 12, 18 and 30 degrees of pitch, 250 m off.
// ../../step-2/glint.mjs counts the near-white pixels. The Succentor goes first: it launches a
// Treble a few seconds in, and is loud for it.
export default async ({ page, shot }) => {
  await page.waitForFunction(
    () => {
      const p = window.__perspectiveProbe?.();
      return p && p.modelBacked >= 14 && !p.programHold.holding;
    },
    null,
    { timeout: 120000 }
  );
  await page.evaluate(() => {
    const [world, ...over] = document.querySelectorAll('canvas');
    for (const canvas of over) canvas.style.visibility = 'hidden';
    for (const el of document.body.querySelectorAll('*'))
      if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
        el.style.visibility = 'hidden';
  });
  // The staging patch's own places for the three.
  const PLACES = { succentor: [1430, 2700], dredge: [1180, 2658], thurible: [1025, 2658] };
  for (const [name, [x, z]] of Object.entries(PLACES))
    for (const pitch of [12, 18, 30]) {
      await page.evaluate(
        ([a, b, p]) =>
          window.__perspectiveCamera(a, b, 250, { yawDeg: 0, pitchDeg: p, focusDepthM: 380 }),
        [x, z, pitch]
      );
      await page.waitForTimeout(700);
      await shot(`${name}-${pitch}`);
    }
};
