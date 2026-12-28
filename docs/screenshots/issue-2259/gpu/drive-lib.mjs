/** What the three drives of #2259's GPU run share: the camera, the fleet, and a loss on demand (lose.py). */
import { renameSync, writeFileSync } from 'node:fs';

/** The next tick takes one of each kind named, `Caisson,Foundry`. */
export const lose = (names) => {
  writeFileSync(`${process.env.LOSE_FILE}.tmp`, names);
  renameSync(`${process.env.LOSE_FILE}.tmp`, process.env.LOSE_FILE);
};

export const look = (page, x, z, distance, pitchDeg, yawDeg = 0, focusDepthM = null) =>
  page.evaluate(
    ([x, z, distance, aim]) => window.__perspectiveCamera(x, z, distance, aim),
    [x, z, distance, { pitchDeg, yawDeg, focusDepthM }]
  );

export const fleet = (page) =>
  page.evaluate(() =>
    window.__perspectiveLamps().units.map(({ id, name, xM, zM, depthM }) => ({ id, name, x: xM, z: zM, depthM }))
  );

/** Every model of the opening has landed: four hulls and two buildings. */
export const ready = async (page) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
};

/** An order by the page's own client, found by way of the component that holds it (issue-2368/reef/walls.mjs). */
export const move = async (page, id, x, z, depthM) =>
  page.evaluate(
    ([id, x, z, depthM]) => {
      const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
      let node = document.querySelector('canvas');
      while (node && !key(node, '__reactFiber$')) node = node.parentElement;
      for (let fiber = node?.[key(node, '__reactFiber$')], up = 0; fiber && up < 60; up++, fiber = fiber.return)
        for (let hook = fiber.memoizedState, i = 0; hook && typeof hook === 'object' && i < 300; i++, hook = hook.next)
          for (const held of [hook.memoizedState, hook.memoizedState?.current])
            if (typeof held?.moveTo === 'function') return held.moveTo([id], x, z, false, depthM, true);
      throw new Error('no client on the page');
    },
    [id, x, z, depthM]
  );
