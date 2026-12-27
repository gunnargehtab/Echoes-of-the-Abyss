/**
 * How long a match's start holds the page: every task over 50 ms from the page's
 * load to 4 s after the ready-up, as the browser itself lists them. With
 * PROFILE=1, and the driver patched as run.sh does, also what the ground cost
 * inside them, from Chromium's sampling profiler.
 *
 *   bash docs/screenshots/issue-2417/gpu/run.sh start
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PARTS = new Set(['setTerrain', 'rebuildTerrain', 'bakeSeabed', 'buildPerspectiveTerrain', 'rebuildDressing', 'getProgramInfoLog', 'getProgramParameter']);

export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 120000 });
  const tasks = await page.evaluate(
    () =>
      new Promise((done) => {
        const seen = [];
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) seen.push([Math.round(e.startTime), Math.round(e.duration)]);
        }).observe({ type: 'longtask', buffered: true });
        setTimeout(() => done(seen), 500);
      })
  );
  const row = { worstMs: Math.max(0, ...tasks.map(([, ms]) => ms)), sumMs: tasks.reduce((sum, [, ms]) => sum + ms, 0), tasks };
  if (globalThis.__profiler) {
    const { profile } = await globalThis.__profiler.send('Profiler.stop');
    const name = new Map(profile.nodes.map((n) => [n.id, n.callFrame.functionName]));
    const parent = new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    writeFileSync(join(process.env.OUT_DIR, 'start.cpuprofile'), JSON.stringify(profile));
    const spent = {};
    const all = {};
    profile.samples.forEach((id, i) => {
      const inside = new Set();
      for (let n = id; n !== undefined; n = parent.get(n)) inside.add(name.get(n));
      const ms = (profile.timeDeltas[i + 1] ?? 0) / 1000;
      for (const part of inside) all[part] = (all[part] ?? 0) + ms;
    });
    for (const part of PARTS) if (all[part]) spent[part] = Math.round(all[part]);
    row.spentMs = spent;
    row.mostMs = Object.fromEntries(Object.entries(all).filter(([k]) => k).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => [k, Math.round(v)]));
  }
  console.log(JSON.stringify(row));
  writeFileSync(join(process.env.OUT_DIR, 'start.json'), `${JSON.stringify(row)}\n`);
};
