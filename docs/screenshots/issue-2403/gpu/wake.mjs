// Gate 6's four stations with own hulls under way, for #2403 (tools/render-stack/capture.mjs through
// issue-2280's time.mjs, the HUD's glass off). The opening hulls, Harvesters aside, run between two points
// 600 m either side of the place they opened at, turned round every 9 s, and the camera stays on that place:
// the capture would otherwise aim at wherever the force had got to. `probe.wakeBubbles` says how many
// bubbles were alive at each reading, and a station with none is no reading of a wake.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import time from './time.mjs';

export default async (ctx) => {
  const { page, shot } = ctx;
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 120000 });
  await page.waitForTimeout(3000);
  const sent = await page.evaluate(() => {
    // The page's own client, by way of the component that holds it (issue-2368's walls.mjs).
    const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
    let node = document.querySelector('canvas');
    while (node && !key(node, '__reactFiber$')) node = node.parentElement;
    let client;
    for (let fiber = node?.[key(node, '__reactFiber$')], up = 0; fiber && up < 60; up++, fiber = fiber.return)
      for (let hook = fiber.memoizedState, i = 0; hook && typeof hook === 'object' && i < 300; i++, hook = hook.next)
        for (const held of [hook.memoizedState, hook.memoizedState?.current])
          if (typeof held?.moveTo === 'function') client = held;
    if (!client) return 0;
    const probe = window.__perspectiveProbe;
    const ownCentre = probe().ownCentre;
    window.__perspectiveProbe = () => ({ ...probe(), ownCentre });
    const ids = window.__perspectiveLamps().units.filter((u) => u.name !== 'Harvester').map((u) => u.id);
    let side = 1;
    const turn = () => {
      client.moveTo(ids, ownCentre.x + 600 * side, ownCentre.z);
      side = -side;
    };
    turn();
    setInterval(turn, 9000);
    return ids.length;
  });
  assert.ok(sent > 0, 'no hull was sent');
  console.log(`${sent} hulls under way`);
  let dir;
  await time({ ...ctx, shot: async (name) => { const file = await shot(name); dir = dirname(file); return file; } });
  const { readings } = JSON.parse(readFileSync(join(dir, 'readings.json'), 'utf8'));
  for (const { name, probe } of readings) assert.ok(probe.wakeBubbles > 0, `${name}: no wake was drawn`);
};
