// What #2182's acceptance run holds in common: the pair of a class the round-five frames
// have in hand, taken through the page's own renderer so that both trees select alike, and
// the opening fleet's middle to point the camera at.
export const hold = async (page) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3, null, {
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
};
export const pair = (page) =>
  page.evaluate(() => {
    const chart = window.hudChart;
    const kinds = new Map();
    for (const unit of chart.units) kinds.set(unit.kind, [...(kinds.get(unit.kind) ?? []), unit.id]);
    const [ids] = [...kinds.values()].sort((a, b) => b.length - a.length);
    chart.selected.clear();
    for (const id of ids.slice(0, 2)) chart.selected.add(id);
    chart.onSelectionChanged();
  });
export const middle = (page) =>
  page.evaluate(() => {
    const { units } = window.__perspectiveLamps();
    const mid = (key) => units.reduce((sum, unit) => sum + unit[key], 0) / units.length;
    return { x: mid('xM'), z: mid('zM') };
  });
export const aim = (page, { x, z }, distance, yawDeg, pitchDeg) =>
  page.evaluate(
    ([a, b, d, yaw, pitch]) =>
      window.__perspectiveCamera(a, b, d, { yawDeg: yaw, pitchDeg: pitch, focusDepthM: null }),
    [x, z, distance, yawDeg, pitchDeg]
  );
