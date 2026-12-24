// A quiet hull beside a loud one, as a run-game steps module over ../staging.patch with
// STAGE=roster. Both hulls at rest, then the Corvette running silent, its lamps near their floor,
// while the Light Scout beside it pings; then the Corvette silent and the Light Scout back at
// rest. Each frame prints the SIG of the two.
export default async ({ page, shot }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 20, null, {
    timeout: 120000,
  });
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const { applySnapshot } = EchoRenderer.prototype;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.hudChart = this;
      return applySnapshot.call(this, snapshot);
    };
  });
  await page.waitForFunction(() => window.hudChart !== undefined);
  // The staging patch's own places for the two.
  const PLACES = { Corvette: [1175, 2358], 'Light Scout': [1025, 2358] };
  const unitAt = `window.__unitAt = ([x, y]) =>
    window.hudChart.units.find((u) => Math.hypot(u.x - x, u.y - y) < 20)`;
  await page.evaluate(unitAt);
  const take = (name) =>
    page.evaluate((place) => {
      const chart = window.hudChart;
      chart.selected.clear();
      chart.selected.add(window.__unitAt(place).id);
      chart.onSelectionChanged();
    }, PLACES[name]);
  const reads = () =>
    page.evaluate(
      (places) =>
        Object.fromEntries(
          Object.entries(places).map(([name, place]) => {
            const { sig, silentRunning } = window.__unitAt(place);
            return [name, { sig, silentRunning }];
          })
        ),
      PLACES
    );
  const frame = async (name) => {
    await page.evaluate(() => {
      window.__perspectiveCamera(1100, 2358, 250, { yawDeg: 0, pitchDeg: 55, focusDepthM: 380 });
      const [world, ...over] = document.querySelectorAll('canvas');
      for (const canvas of over) canvas.style.visibility = 'hidden';
      for (const el of document.body.querySelectorAll('*'))
        if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
          el.style.visibility = 'hidden';
    });
    await page.waitForTimeout(400);
    await shot(name);
    console.log(name, JSON.stringify(await reads()));
  };
  await frame('rest');
  await take('Corvette');
  await page.keyboard.press('Space');
  await page.waitForTimeout(6000);
  await take('Light Scout');
  await page.keyboard.press('KeyP');
  // A ping holds its loudness for 1.1 s, and the frame itself waits 0.4 of them.
  await page.waitForTimeout(150);
  await frame('quiet-beside-loud');
  await page.waitForTimeout(6000);
  await frame('quiet');
};
