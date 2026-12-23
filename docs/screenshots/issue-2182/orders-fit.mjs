// What the orders panel's narrower rows cost (docs/ui-ux.md §12.5, "The depth
// ladder"): every mission's panel with every row revealed and its withheld list
// open, in the client's own component and sheet, at the width before the ladder
// (288 inside the band, from x 67) and after it (288 rim to rim, from x 96). It
// prints, per window, how many panels keep their type, the least type any takes,
// and how many still hold more than their room at the least type (§11).
//
// With the dev server up, from the repository root:
//   cd packages/backend && node --import tsx ../../docs/screenshots/issue-2182/orders-fit.mjs
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const { MISSIONS } = await import(path.join(root, 'packages/backend/src/sim/missions/index.ts'));
const { projectMissionView } = await import(
  path.join(root, 'packages/backend/src/sim/missions/view.ts')
);
const { chromium } = createRequire(import.meta.url)('playwright');

const views = MISSIONS.map((mission) =>
  projectMissionView(
    mission,
    {
      statuses: new Map(),
      startedAt: new Map(),
      roleIds: new Map(),
      loadedIds: new Set(),
      loadedByLift: new Map(),
      attended: 0,
      sounded: 0,
      exposedByTier: [0, 0, 0, 0, 0],
      paired: new Set(),
      held: [],
      debtS: 0,
    },
    { tick: 1e7, units: [], structures: [], contacts: [], events: [] }
  )
);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(process.env.URL ?? 'http://localhost:5173/');
const rows = [];
for (const [w, h, setting] of [
  [1920, 1080, 1],
  [1440, 900, 1],
  [1366, 768, 1],
  [1280, 720, 1],
  [1440, 900, 1.5],
]) {
  await page.setViewportSize({ width: w, height: h });
  const read = await page.evaluate(
    async ([views, setting]) => {
      const React = (await import('/node_modules/.vite/deps/react.js')).default;
      const { createRoot } = (await import('/node_modules/.vite/deps/react-dom_client.js')).default;
      const { flushSync } = (await import('/node_modules/.vite/deps/react-dom.js')).default;
      const { MissionPanel } = await import('/src/game/MissionPanel.tsx');
      const ui = await import('/src/game/uiScale.ts');
      const scale = ui.heldUiScale(setting, innerHeight);
      document.body.innerHTML = '';
      const was = document.createElement('style');
      was.textContent = `.objectives { left: calc(67px * var(--ui-scale)) !important;
        width: min(288px, calc(32vw / var(--ui-scale) / var(--panel-type))) !important; }`;
      const out = [];
      for (const dress of ['bronze', 'seaglass', 'slate', 'cyanotype']) {
        const host = document.createElement('div');
        host.className = 'game-root';
        host.dataset.dress = dress;
        host.style.cssText = `position:fixed;inset:0;--ui-scale:${scale};--panel-type:${ui.panelType(scale)};--panel-cap-units:${ui.PANEL_CAP_UNITS}px;--ribbon-units:${ui.RIBBON_UNITS}px`;
        document.body.append(host);
        await document.fonts.load('600 12px Saira');
        await document.fonts.load('400 12px Saira');
        await document.fonts.load('500 12px Saira');
        for (const view of views) {
          const at = {};
          for (const which of ['before', 'after']) {
            if (which === 'before') document.head.append(was);
            else was.remove();
            const inner = document.createElement('div');
            inner.className = 'game-under';
            host.replaceChildren(inner);
            const mount = createRoot(inner);
            flushSync(() =>
              mount.render(React.createElement(MissionPanel, { view, tick: 0, onFocus() {} }))
            );
            const panel = host.querySelector('.objectives');
            const body = host.querySelector('.objectives-body');
            const base = ui.panelType(scale);
            const box = panel.getBoundingClientRect();
            at[which] = {
              type: Number(getComputedStyle(panel).getPropertyValue('--panel-type')) / base,
              over: body.scrollHeight - body.clientHeight,
              tall: box.height / scale,
              right: box.right / scale,
            };
            mount.unmount();
          }
          out.push({ mission: view.missionId, dress, ...at });
        }
        host.remove();
      }
      return { scale, fonts: document.fonts.check('600 12px Saira'), out };
    },
    [views, setting]
  );
  for (const which of ['before', 'after']) {
    const all = read.out.map((each) => ({ ...each[which], who: `${each.mission}/${each.dress}` }));
    const least = all.reduce((a, b) => (b.type < a.type ? b : a));
    const tallest = all.reduce((a, b) => (b.tall > a.tall ? b : a));
    rows.push({
      window: `${w}x${h} at ${Math.round(read.scale * 100)}%`,
      width: which,
      panels: all.length,
      'type kept': all.filter((each) => each.type > 0.999).length,
      'least type': least.type.toFixed(2),
      of: least.who,
      'over at least type': all.filter((each) => each.over > 0).length,
      'mean height': (all.reduce((sum, each) => sum + each.tall, 0) / all.length).toFixed(0),
      tallest: `${tallest.tall.toFixed(0)} ${tallest.who}`,
      'right edge': Math.max(...all.map((each) => each.right)).toFixed(0),
    });
  }
}
console.table(rows);
await browser.close();
