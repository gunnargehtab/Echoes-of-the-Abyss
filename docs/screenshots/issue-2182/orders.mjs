// The orders panel in the tutorial mission: its rows, at rest.
export default async ({ page, shot }) => {
  await page.waitForTimeout(9000);
  await shot('orders');
  const info = await page.evaluate(() => {
    const p = document.querySelector('.objectives');
    if (!p) return null;
    const r = p.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      w: Math.round(r.width),
      h: Math.round(r.height),
      rows: p.querySelectorAll('.objectives-row').length,
      icons: p.querySelectorAll('.objectives-icon').length,
    };
  });
  console.log('ORDERS', JSON.stringify(info));
};
