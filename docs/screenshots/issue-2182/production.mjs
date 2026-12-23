// The production card at its three widths, in each navy's dress in turn.
// Staged in the page: every snapshot the client receives has its yards set
// before the renderer reads it, so the server and the match are as they were.
// `frame` is the glass frames' own two yards; `late` and `three` are what no
// early match reaches: a refit, a yard going up, a fourth yard, a short draw.
export default async ({ page, shot }) => {
  await page.waitForTimeout(3000);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const { UnitKind, StructureKind, RefitKind } = await import('/@id/@echoes/shared');
    const { Harvester, Corvette, LightScout, Cruiser } = UnitKind;
    const { Bastion, Foundry, Slipway } = StructureKind;
    const stages = {
      frame: {
        yards: [
          [Bastion, { queue: [Harvester, Harvester], queueProgress: 0.62 }],
          [Foundry, { queue: [Corvette, Corvette, LightScout], queueProgress: 0.31 }],
        ],
        draw: { capacity: 6, demand: 4, satisfaction: 1 },
      },
      late: {
        yards: [
          [Bastion, { queue: [], queueProgress: 0 }],
          [Foundry, { queue: [Cruiser, Corvette, Corvette, LightScout], queueProgress: 0.8 }],
          [Slipway, { refit: { kind: RefitKind.Magazine, progress: 0.25 }, queue: [Cruiser] }],
          [Foundry, { buildProgress: 0.64 }],
        ],
        draw: { capacity: 4, demand: 6, satisfaction: 4 / 6 },
      },
      three: {
        yards: [
          [Bastion, { queue: [], queueProgress: 0 }],
          [Foundry, { buildProgress: 0.64 }],
          [Slipway, { refit: { kind: RefitKind.Magazine, progress: 0.25 }, queue: [Cruiser] }],
        ],
        draw: { capacity: 4, demand: 6, satisfaction: 4 / 6 },
      },
    };
    window.productionStage = 'frame';
    const apply = EchoRenderer.prototype.applySnapshot;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.productionChart = this;
      const home = snapshot.structures.find((each) => each.kind === Bastion);
      const { yards, draw } = stages[window.productionStage];
      const staged = yards.map(([kind, patch], i) => ({
        ...home,
        id: i === 0 ? home.id : 90000 + i,
        kind,
        x: home.x + i * 220,
        queue: [],
        queueProgress: 0,
        rally: i === 1 ? { x: home.x + 220 + 877, y: home.y - 877 } : undefined,
        ...patch,
      }));
      return apply.call(this, { ...snapshot, structures: staged, draw });
    };
  });
  await page.waitForTimeout(1200);
  for (const [width, height, stages] of [
    [1920, 1080, ['frame', 'late']],
    [1760, 990, ['late']],
    [1440, 900, ['frame', 'late', 'three']],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(1200);
    for (const stage of stages) {
      await page.evaluate((stage) => (window.productionStage = stage), stage);
      await page.waitForTimeout(500);
      for (const faction of [0, 1, 2, 3]) {
        await page.evaluate((faction) => {
          const chart = window.productionChart;
          chart.setIdentity(0, faction);
          chart.selected.clear();
          chart.selected.add(90001);
          chart.onSelectionChanged();
        }, faction);
        await page.waitForTimeout(600);
        const block = await page.evaluate(() => window.productionChart.consoleBlocks().production);
        await page.screenshot({
          path: `${process.env.CROPS ?? '.'}/${stage}-${faction}-${width}.png`,
          clip: { x: block.x - 8, y: height - 204, width: block.w + 16, height: 204 },
        });
      }
      if (width === 1920 && stage === 'frame') await shot('wide');
    }
  }
};
