// The selection card as it stands: one hull, silent running, then a box of hulls.
export default async ({ page, shot }) => {
  await page.waitForTimeout(6000);
  const w = page.viewportSize().width;
  const h = page.viewportSize().height;
  const at = (x, y) => [Math.round((x / 1440) * w), Math.round((y / 900) * h)];
  const crop = (name) =>
    page.screenshot({
      path: `${process.env.CROPS ?? '.'}/${name}-card.png`,
      clip: { x: 0, y: h - 230, width: Math.min(w, 960), height: 230 },
    });
  let [x, y] = at(655, 484);
  await page.mouse.click(x, y);
  await page.waitForTimeout(1200);
  await shot('one');
  await crop('one');
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await shot('silent');
  await crop('silent');
  // A box round the hub: the escorts and the Harvester.
  const [x0, y0] = at(560, 380);
  const [x1, y1] = at(860, 560);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move(x1, y1, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(1200);
  await shot('box');
  await crop('box');
  // Bound to group 1: the title row's GROUP 1.
  await page.keyboard.press('Control+1');
  await page.waitForTimeout(1200);
  await shot('group');
  await crop('group');
};
