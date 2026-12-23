// The Directorate's legend: its line out of the ladder and its words beside the
// readout. One match, one hull in hand: where the match has it, then at two
// depths the page sets in each snapshot it receives, then in a window whose
// attack-move prompt needs the words' room.
export default async ({ page, shot }) => {
  await page.waitForTimeout(3000);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const apply = EchoRenderer.prototype.applySnapshot;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.legendChart = this;
      const [lead, ...rest] = snapshot.units;
      const depth = window.legendDepth ?? lead.depth;
      return apply.call(this, { ...snapshot, units: [{ ...lead, depth }, ...rest] });
    };
  });
  await page.waitForTimeout(1200);
  const take = async (name, depth, armed = false) => {
    await page.evaluate(
      ([depth, armed]) => {
        window.legendDepth = depth;
        const chart = window.legendChart;
        chart.selected.clear();
        chart.selected.add(chart.units[0].id);
        chart.onSelectionChanged();
        chart.pendingAttackMove = armed;
      },
      [depth, armed]
    );
    await page.waitForTimeout(1500);
    const { width, height } = page.viewportSize();
    const dir = process.env.CROPS ?? '.';
    await page.screenshot({
      path: `${dir}/${name}-ladder.png`,
      clip: { x: 0, y: 60, width: 480, height: 220 },
    });
    await page.screenshot({
      path: `${dir}/${name}-foot.png`,
      clip: { x: 0, y: height - 390, width: Math.min(width, 960), height: 170 },
    });
    await shot(name);
  };
  await page.mouse.move(960, 500);
  await take('seat');
  await take('shelf', 300);
  await take('under', 1900);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(1200);
  await page.mouse.move(512, 380);
  await take('narrow', 1900);
  await take('armed', 1900, true);
};
