// The tutorial's panels round the console: a hull in hand, the mission log up.
//
// A steps module for the run-game drive. At each window it measures what stands over the
// console, and fails where a floating panel, MENU or the depth readout stands on another
// (docs/ui-ux.md §2), then takes the frame. `SIZES` lists the windows.
//
//   SETTINGS_JSON='{"graphicsQuality":"low","uiScale":2}' SIZES=1920x1080 VIEW_W=1920 VIEW_H=1080 \
//     node .claude/skills/run-game/scripts/drive.mjs \
//     --url 'http://localhost:5173/?mission=prologue-sorrowgate' \
//     --out <dir> --steps docs/screenshots/lower-console/mission.mjs
const SIZES = process.env.SIZES ?? '1920x1080,1280x720,900x700';

export default async ({ page, shot }) => {
  await page.evaluate(async () => {
    // The instance the page runs: after an edit Vite serves it under a stamped URL.
    const loaded = performance
      .getEntriesByType('resource')
      .map((each) => each.name)
      .filter((name) => name.includes('/src/game/EchoRenderer.ts'));
    const { EchoRenderer } = await import(loaded.at(-1) ?? '/src/game/EchoRenderer.ts');
    const apply = EchoRenderer.prototype.applySnapshot;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.chart = this;
      return apply.call(this, snapshot);
    };
  });
  await page.waitForFunction(() => window.chart !== undefined, null, { timeout: 10000 });
  await page.waitForSelector('.mission-log', { timeout: 60000 });
  const wrong = [];
  for (const size of SIZES.split(',')) {
    const [width, height] = size.split('x').map(Number);
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const chart = window.chart;
      chart.selected.clear();
      chart.selected.add(chart.units[0].id);
      chart.onSelectionChanged();
    });
    await page.waitForTimeout(500);
    const { scale, top, boxes } = await page.evaluate(() => {
      const chart = window.chart;
      const scale = chart.uiScale;
      const panel = (selector) => {
        const box = document.querySelector(selector)?.getBoundingClientRect();
        return box?.width ? { x: box.left, y: box.top, r: box.right, b: box.bottom } : null;
      };
      const drawn = (box) =>
        box && {
          x: box.x * scale,
          y: box.y * scale,
          r: (box.x + box.w) * scale,
          b: (box.y + box.h) * scale,
        };
      return {
        scale,
        top: chart.consoleBlocks().y * scale,
        boxes: {
          menu: drawn(chart.barButtons.find((button) => button.menu)),
          readout: drawn(chart.readoutCapsule),
          'mission log': panel('.mission-log'),
          orders: panel('.objectives'),
          'contact log': panel('.contact-log'),
        },
      };
    });
    const standing = Object.entries(boxes).filter(([, box]) => box !== null);
    standing.forEach(([name, a], i) => {
      if (a.x < 0 || a.r > width + 0.5 || a.b > top + 0.5) wrong.push(`${size}: ${name} is off it`);
      for (const [other, b] of standing.slice(i + 1)) {
        const meet = a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
        if (meet) wrong.push(`${size}: ${name} meets ${other}`);
      }
    });
    const share = ((height - top) / height) * 100;
    console.log(
      `${size} at ${Math.round(scale * 100)}%: console ${Math.round(height - top)} px, ` +
        `${share.toFixed(1)}%, ${standing.length} boxes over it`
    );
    await shot(`mission-${size}`);
  }
  if (wrong.length > 0) throw new Error(wrong.join('; '));
  console.log('nothing meets');
};
