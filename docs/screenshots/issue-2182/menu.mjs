// The tab row and MENU in each navy's dress in turn, one match re-dressed in
// the page: at 1,920 px with the squad page open, the pointer on MENU, and a
// placement armed; then five tabs in two windows too narrow for the whole row,
// the wider with the pointer on MENU again, for its hint line.
export default async ({ page, shot }) => {
  await page.waitForTimeout(3000);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const apply = EchoRenderer.prototype.applySnapshot;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.menuChart = this;
      return apply.call(this, snapshot);
    };
  });
  await page.waitForTimeout(1200);
  const wear = (faction, stage) =>
    page.evaluate(
      async ([faction, stage]) => {
        const { StructureKind } = await import('/@id/@echoes/shared');
        const chart = window.menuChart;
        chart.setIdentity(0, faction);
        chart.pendingBuild = null;
        chart.selected.clear();
        // Five tabs take a Bastion and a hull in hand (§9).
        if (stage === 'five' || stage === 'hint') {
          const bastion = chart.structures.find((each) => each.kind === StructureKind.Bastion);
          chart.selected.add(bastion.id);
          chart.onSelectionChanged();
        }
        chart.selected.add(chart.units[0].id);
        chart.onSelectionChanged();
        if (stage === 'armed') chart.pendingBuild = StructureKind.Foundry;
      },
      [faction, stage]
    );
  for (const [width, height, stages] of [
    [1920, 1080, ['squad', 'hover', 'armed']],
    [600, 900, ['hint']],
    [480, 900, ['five']],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(1200);
    for (const stage of stages) {
      // Off the console, or on MENU itself.
      const onMenu = stage === 'hover' || stage === 'hint';
      await page.mouse.move(
        onMenu ? width - 80 : width / 2,
        onMenu ? height - 224 : height / 2
      );
      for (const faction of [0, 1, 2, 3]) {
        await wear(faction, stage);
        await page.waitForTimeout(600);
        await page.screenshot({
          path: `${process.env.CROPS ?? '.'}/${stage}-${faction}-${width}.png`,
          clip: { x: 0, y: height - 306, width, height: 120 },
        });
      }
      if (stage === 'squad') await shot('wide');
    }
  }
};
