// The foot of the screen before and after the tabs lost their row (docs/ui-ux.md §2).
//
// A steps module for the run-game drive. One busy match, staged in the page so the server is as
// it was: two hulls in hand and the glass frames' two yards working, at three windows; then the
// command card in each navy's dress, with four tabs and with the Bastion's as a fifth.
//
//   VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs --faction 0 \
//     --out <dir> --steps docs/screenshots/lower-console/frames.mjs
//
// The `before` frames are the same script against a client served from the base commit.
import { mkdirSync } from 'node:fs';

export default async ({ page, shot }) => {
  const crops = process.env.CROPS ?? '.';
  mkdirSync(crops, { recursive: true });
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    // The instance the page runs: after an edit Vite serves it under a stamped URL.
    const loaded = performance
      .getEntriesByType('resource')
      .map((each) => each.name)
      .filter((name) => name.includes('/src/game/EchoRenderer.ts'));
    const { EchoRenderer } = await import(loaded.at(-1) ?? '/src/game/EchoRenderer.ts');
    const { UnitKind, StructureKind } = await import('/@id/@echoes/shared');
    const { Harvester, Corvette, LightScout } = UnitKind;
    const { Bastion, Foundry } = StructureKind;
    window.Yard = StructureKind;
    const yards = [
      [Bastion, { queue: [Harvester, Harvester], queueProgress: 0.62 }],
      [Foundry, { queue: [Corvette, Corvette, LightScout], queueProgress: 0.31 }],
    ];
    const apply = EchoRenderer.prototype.applySnapshot;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.chart = this;
      const home = snapshot.structures.find((each) => each.kind === Bastion);
      const structures = yards.map(([kind, patch], i) => ({
        ...home,
        id: i === 0 ? home.id : 90000 + i,
        kind,
        x: home.x + i * 220,
        rally: undefined,
        ...patch,
      }));
      const draw = { capacity: 6, demand: 4, satisfaction: 1 };
      return apply.call(this, { ...snapshot, structures, draw });
    };
  });
  await page.waitForFunction(() => window.chart !== undefined, null, { timeout: 10000 });
  const stage = (faction, five) =>
    page.evaluate(
      ([faction, five]) => {
        const chart = window.chart;
        chart.setIdentity(0, faction);
        const kinds = new Map();
        for (const unit of chart.units) {
          kinds.set(unit.kind, [...(kinds.get(unit.kind) ?? []), unit.id]);
        }
        const pair = [...kinds.values()].sort((a, b) => b.length - a.length)[0].slice(0, 2);
        chart.selected.clear();
        for (const id of pair) chart.selected.add(id);
        chart.onSelectionChanged();
        chart.activePage = five ? window.Yard.Bastion : window.Yard.Foundry;
        chart.activeTab = 'squad';
      },
      [faction, five]
    );
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    await stage(0, false);
    await page.waitForTimeout(1500);
    await shot(`foot-${width}x${height}`);
  }
  for (const width of [1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const faction of [0, 1, 2, 3]) {
      await stage(faction, true);
      // A navy's faces load the first time it is worn.
      await page.waitForTimeout(faction > 0 && width === 1440 ? 900 : 450);
      for (const five of [false, true]) {
        await stage(faction, five);
        await page.waitForTimeout(300);
        const card = await page.evaluate(() => window.chart.consoleBlocks().commands);
        await page.screenshot({
          path: `${crops}/card-${width}-${faction}-${five ? 5 : 4}.png`,
          clip: { x: card.x - 8, y: 900 - 204, width: card.w + 16, height: 100 },
        });
      }
    }
  }
};
