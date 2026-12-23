// The depth ladder's marks (docs/ui-ux.md §12.5, "The depth ladder"): the frames'
// own case, a hull at 1,140 m ordered to 1,200, in the seated navy; then three
// hulls at once with one crushed, a far order beside the orders panel, an order
// just above the Directorate's 400 m line, and two in a short window. Depths and
// orders are set in each snapshot the page receives.
// LADDER_ALL=1 takes the states after the first.
export default async ({ page, shot }) => {
  await page.waitForTimeout(3000);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const apply = EchoRenderer.prototype.applySnapshot;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.ladderChart = this;
      const staged = window.ladderHulls ?? [];
      const units = snapshot.units.map((unit, i) =>
        staged[i] === undefined ? unit : { ...unit, depthOrder: undefined, ...staged[i] }
      );
      return apply.call(this, { ...snapshot, units });
    };
  });
  await page.waitForTimeout(1200);
  const take = async (name, hulls) => {
    await page.evaluate((hulls) => {
      window.ladderHulls = hulls;
      const chart = window.ladderChart;
      chart.selected.clear();
      hulls.forEach((_, i) => chart.selected.add(chart.units[i].id));
      chart.onSelectionChanged();
    }, hulls);
    await page.waitForTimeout(1500);
    const { height } = page.viewportSize();
    await page.screenshot({
      path: `${process.env.CROPS ?? '.'}/${name}-ladder.png`,
      clip: { x: 0, y: 60, width: 400, height: height - 60 - 246 },
    });
    await shot(name);
  };
  await page.mouse.move(960, 500);
  // Rated for it in every navy: the Commune's own first hull is crushed there.
  await take('frame', [{ depth: 1140, depthOrder: 1200, pressureRating: 2 }]);
  if (process.env.LADDER_ALL !== '1') return;
  await take('squad', [
    { depth: 900, depthOrder: 1700, pressureRating: 2 },
    { depth: 960, depthOrder: 1700, pressureRating: 2 },
    { depth: 2300, pressureRating: 1 },
  ]);
  await take('panel', [{ depth: 700, depthOrder: 120, pressureRating: 2 }]);
  // Just above the Directorate's 400 m line, so the figure stands over it. In the
  // short window below there is no room for that, and the line gives way.
  await take('line', [{ depth: 700, depthOrder: 340, pressureRating: 2 }]);
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.waitForTimeout(1200);
  await take('short', [{ depth: 1140, depthOrder: 1200, pressureRating: 2 }]);
  await take('shallow', [{ depth: 700, depthOrder: 200, pressureRating: 2 }]);
};
