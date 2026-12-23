// The fleet card's two states no early match reaches: a Harvester waiting and
// a hull under half. Staged in the page: each snapshot the client receives is
// marked before the renderer reads it, so the server and the match are as
// they were. One match, worn in each navy's dress in turn.
export default async ({ page }) => {
  await page.waitForTimeout(3000);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const { UnitKind } = await import('/@id/@echoes/shared');
    const apply = EchoRenderer.prototype.applySnapshot;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.fleetChart = this;
      const hulls = snapshot.units.filter((unit) => unit.kind !== UnitKind.Harvester);
      window.fleetHulls = hulls.slice(0, 2).map((unit) => unit.id);
      return apply.call(this, {
        ...snapshot,
        units: snapshot.units.map((unit) =>
          unit.kind === UnitKind.Harvester
            ? { ...unit, idle: 0 }
            : unit.id === window.fleetHulls[1]
              ? { ...unit, hp: unit.maxHp * 0.38 }
              : unit
        ),
      });
    };
  });
  await page.waitForTimeout(1500);
  const h = page.viewportSize().height;
  for (const faction of [0, 1, 2, 3]) {
    await page.evaluate((faction) => {
      const chart = window.fleetChart;
      chart.setIdentity(0, faction);
      chart.selected.clear();
      for (const id of window.fleetHulls) chart.selected.add(id);
      chart.controlGroups.set(1, [...window.fleetHulls]);
      chart.onSelectionChanged();
    }, faction);
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${process.env.CROPS ?? '.'}/lit-${faction}-fleet.png`,
      clip: { x: 0, y: h - 260, width: 1100, height: 260 },
    });
  }
};
