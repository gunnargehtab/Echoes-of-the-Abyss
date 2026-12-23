// The fleet card as it stands: a box of hulls running silent, then the box
// bound to group 1 and let go, with the pointer resting on its key.
export default async ({ page, shot }) => {
  await page.waitForTimeout(5000);
  const w = page.viewportSize().width;
  const h = page.viewportSize().height;
  const at = (x, y) => [Math.round((x / 1440) * w), Math.round((y / 900) * h)];
  const crop = (name) =>
    page.screenshot({
      path: `${process.env.CROPS ?? '.'}/${name}-fleet.png`,
      clip: { x: 0, y: h - 260, width: Math.min(w, 1100), height: 260 },
    });
  // A box round the hub: the escorts and the Harvester.
  await page.mouse.move(...at(560, 380));
  await page.mouse.down();
  await page.mouse.move(...at(860, 560), { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await shot('silent');
  await crop('silent');
  // Bound to group 1, then nothing in hand: the key holds them.
  await page.keyboard.press('Control+1');
  await page.waitForTimeout(300);
  await page.mouse.click(...at(1100, 250));
  await page.waitForTimeout(300);
  // Group 1's key: the block's left margin and half a key, in HUD units.
  await page.mouse.move(536 + 11 + 22, h - 196 + 12 + 3 + 68 + 22);
  await page.waitForTimeout(1000);
  await crop('groups');
  // A press on it takes the group in hand again.
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(1000);
  await crop('recalled');
};
