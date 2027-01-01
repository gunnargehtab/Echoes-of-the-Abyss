// #2477: a right drag of 135 px across and 82 up, flicked, and then held 160 ms before the
// release, and the way back by the key beside the scope. Prints the turn at each step.
// `KEY_ONLY=1` takes only the key, on a turned view: one short run a navy. The key is pressed
// where it stands at 100 % UI scale, which a window under 720 px tall may not be drawn at.
export default async ({ page, shot }) => {
  const { height } = page.viewportSize();
  const KEY = [170, height - 159];
  const say = async (label) => {
    const { yawDeg, pitchDeg, focus, distance } = await page.evaluate(() =>
      window.__perspectiveProbe()
    );
    console.log(label, JSON.stringify({ yawDeg, pitchDeg, focus, distance }));
  };
  await page.waitForTimeout(3000);
  await page.keyboard.press('Digit0');
  if (process.env.KEY_ONLY === '1') {
    await page.evaluate(() => {
      const { xM, zM } = window.__perspectiveProbe().focus;
      window.__perspectiveCamera(xM, zM, 2600, { yawDeg: 135, pitchDeg: 40 });
    });
    await page.waitForTimeout(1500);
    await shot('key');
    return;
  }
  // In steps 10 ms apart: a slow renderer needs the moves timed, or it hands them over at once.
  const drag = async (holdMs) => {
    await page.mouse.move(600, 250);
    await page.mouse.down({ button: 'right' });
    for (let i = 1; i <= 6; i++) {
      await page.waitForTimeout(10);
      await page.mouse.move(600 + 22.5 * i, 250 - 13.7 * i);
    }
    await page.waitForTimeout(holdMs);
  };
  await say('before');
  await drag(0);
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(3000);
  await say('flick, at rest');
  await page.mouse.click(...KEY);
  await page.waitForTimeout(4000);
  await say('key pressed');
  await drag(160);
  await say('held 160 ms, in the hand');
  await shot('held');
  await page.mouse.up({ button: 'right' });
  await page.waitForTimeout(3000);
  await say('held 160 ms, at rest');
};
