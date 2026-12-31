// #2476: Thin Water's opening, then its rightmost tender in hand, then a Corvette brought in.
export default async ({ page, shot }) => {
  const look = async (x, y, d, aim) => {
    await page.evaluate(([x, y, d, a]) => window.__perspectiveCamera?.(x, y, d, a), [x, y, d, aim]);
    await page.waitForTimeout(1200);
  };
  const HOME = [4450, 2300, 2400, { pitchDeg: 55, yawDeg: 0 }];
  const LOW = [4500, 2200, 1700, { pitchDeg: 20, yawDeg: 0 }];
  // Tender five, the rightmost of the upper row: the view is centred on it to be picked.
  const pick = async (x, y) => {
    await look(x, y, 900, { pitchDeg: 88, yawDeg: 0 });
    await page.mouse.click(720, 450);
    await page.waitForTimeout(400);
  };
  await page.waitForTimeout(3000);
  await look(...HOME);
  await shot('held-home');
  await pick(4700, 2050);
  await look(...HOME);
  await shot('held-selected-home');
  await look(...LOW);
  await shot('held-selected-low');
  // Escort one to the middle of the column, 250 m off: the tender is covered.
  await pick(4150, 2050);
  await look(4450, 2125, 900, { pitchDeg: 88, yawDeg: 0 });
  await page.mouse.click(720, 450, { button: 'right' });
  await page.waitForTimeout(12000);
  await pick(4700, 2050);
  await look(...HOME);
  await shot('covered-selected-home');
  await look(...LOW);
  await shot('covered-selected-low');
};
