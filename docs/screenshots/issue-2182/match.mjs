// The glass in a live match: the home frame, then a hull selected so the
// selection card, the fleet chips and the command card are full.
export default async ({ page, shot }) => {
  await page.waitForTimeout(6000);
  await shot('home');
  const w = page.viewportSize().width;
  const h = page.viewportSize().height;
  // The nearest own hull to the centre of the water.
  await page.mouse.click(Math.round(w / 2), Math.round(h * 0.42));
  await page.waitForTimeout(1200);
  await shot('selected');
  // Where each pane stands, and whether the browser bends.
  const info = await page.evaluate(() => ({
    bends: CSS.supports('backdrop-filter', 'url(#a)'),
    panes: [...document.querySelectorAll('.glass-pane')].map((p) => {
      const r = p.getBoundingClientRect();
      return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    }),
    dress: document.querySelector('[data-dress]')?.getAttribute('data-dress') ?? null,
  }));
  console.log('GLASS', JSON.stringify(info));
};
