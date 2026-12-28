/**
 * #2440's numbers: what the page does in the frame the arch's ground change arrives in, and after it, by a CPU
 * profile of the running game.
 *
 *   SETTINGS_JSON='{"graphicsQuality":"high"}' node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
 *     --url http://localhost:5173/ --out <dir> --steps docs/screenshots/issue-2435/profile.mjs
 *
 * The arch falls at T+10:40 and a run waits for it; issue-2429/early.py brings it forward in a private copy. Leave
 * the machine alone meanwhile. The functions keep their names under `npm run dev`, and <dir>/change.cpuprofile opens
 * in Chrome's Performance panel. These are the page's own milliseconds: linking a program and drawing are not in them.
 */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const OUT = resolve(process.argv[process.argv.indexOf('--out') + 1]);

export default async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60_000 });
  await page.waitForFunction(() => window.__perspectiveProbe().landmarkLampsPx.length > 0, null, { timeout: 60_000 });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 400 });
  await cdp.send('Profiler.start');
  // The arch's lamps go in the frame of the change, and the last of the rock is up 5.1 s after it.
  await page.waitForFunction(() => window.__perspectiveProbe().landmarkLampsPx.length === 0, null, {
    polling: 50,
    timeout: 700_000,
  });
  await page.waitForTimeout(7000);
  const { profile } = await cdp.send('Profiler.stop');
  writeFileSync(join(OUT, 'change.cpuprofile'), JSON.stringify(profile));

  const nodes = new Map(profile.nodes.map((node) => [node.id, node]));
  const parent = new Map(profile.nodes.flatMap(({ id, children = [] }) => children.map((child) => [child, id])));
  const stack = (id) => (id === undefined ? [] : [nodes.get(id).callFrame.functionName, ...stack(parent.get(id))]);
  const ms = { change: 0, 'written later': 0, 'dressed again': 0 };
  let changed = false;
  profile.samples.forEach((id, i) => {
    const names = stack(id);
    changed ||= names.includes('applyGround');
    const part = names.includes('applyGround')
      ? 'change'
      : names.includes('bake')
        ? 'written later'
        : changed && names.includes('rebuildDressing')
          ? 'dressed again'
          : null;
    if (part !== null) ms[part] += profile.timeDeltas[i] / 1000;
  });
  console.log(JSON.stringify(Object.fromEntries(Object.entries(ms).map(([part, sum]) => [part, Math.round(sum)]))));
};
