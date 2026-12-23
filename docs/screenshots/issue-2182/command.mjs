// The command card at its two widths, in each navy's dress in turn: the squad
// page, the same running silent, and the build page. One match, re-dressed in
// the page, so the hulls and the prices are the Consortium's in all four.
export default async ({ page, shot }) => {
  await page.waitForTimeout(3000);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const apply = EchoRenderer.prototype.applySnapshot;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.commandChart = this;
      return apply.call(this, snapshot);
    };
  });
  await page.waitForTimeout(1200);
  const wear = (faction, tab) =>
    page.evaluate(
      ([faction, tab]) => {
        const chart = window.commandChart;
        chart.setIdentity(0, faction);
        chart.selected.clear();
        // The two of a class: the frames' pair.
        const kinds = new Map();
        for (const unit of chart.units) {
          kinds.set(unit.kind, [...(kinds.get(unit.kind) ?? []), unit.id]);
        }
        const pair = [...kinds.values()].sort((a, b) => b.length - a.length)[0];
        if (tab === 'squad') for (const id of pair) chart.selected.add(id);
        chart.onSelectionChanged();
        chart.activeTab = tab;
      },
      [faction, tab]
    );
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(1200);
    const crop = async (name) => {
      const block = await page.evaluate(() => window.commandChart.consoleBlocks().commands);
      await page.screenshot({
        path: `${process.env.CROPS ?? '.'}/${name}-${width}.png`,
        clip: { x: block.x - 8, y: height - 204, width: block.w + 16, height: 204 },
      });
    };
    for (const state of ['squad', 'silent']) {
      if (state === 'silent') {
        await wear(0, 'squad');
        await page.keyboard.press('Space');
        await page.waitForTimeout(700);
      }
      for (const faction of [0, 1, 2, 3]) {
        await wear(faction, 'squad');
        await page.waitForTimeout(700);
        await crop(`${state}-${faction}`);
      }
    }
    if (width === 1920) await shot('wide');
    await wear(0, 'build');
    await page.waitForTimeout(700);
    await crop('build-0');
    // Out of silence again for the next width.
    await wear(0, 'squad');
    await page.keyboard.press('Space');
    await page.waitForTimeout(700);
  }
};
