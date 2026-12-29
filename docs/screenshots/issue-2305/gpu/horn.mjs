/**
 * The Clarion's horn in a match, from ahead, off a low bow quarter and from Home's angle (#2305).
 *
 *   OUT_DIR=<dir> VIEW_W=1920 VIEW_H=1080 REDUCED_MOTION=1 node .claude/skills/run-game/scripts/drive.mjs \
 *     --faction 3 --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2305/gpu/horn.mjs
 *
 * The Clarion is the one ../../issue-2255/step-1/staging.patch stands in the water, with STAGE=roster. The camera
 * stops 250 m off, where the mouth is some 50 px wide, so the close views are through a long lens from there.
 * `INIT_SCRIPT` hands the page the older model (horn-init.js, ../../issue-2453/gpu/last.sh), so one tree has both sides.
 */
import { join } from 'node:path';

/** The mouth's middle, ahead of the hull's own, as clarion-hadron.glb has it. The bow points along +x. */
const MOUTH_M = 44;
/** `[metres ahead of the hull's middle, distance, yaw, pitch, lens]`; yaw 90 looks from dead ahead. */
const VIEWS = {
  ahead: [MOUTH_M, 250, 90, 10, 7],
  low: [MOUTH_M, 250, 50, 10, 7],
  'home-lens': [MOUTH_M, 250, 0, 55, 9],
  'ahead-hull': [0, 250, 90, 10, null],
  'low-hull': [0, 250, 50, 10, null],
  'home-hull': [0, 250, 0, 55, null],
};

export default async ({ page }) => {
  await page.waitForFunction(
    () => {
      const p = window.__perspectiveProbe?.();
      return p && !p.programHold.holding && p.units >= 20 && p.modelBacked >= p.units + p.structures - 1;
    },
    null,
    { timeout: 90_000 }
  );
  await page.evaluate(() => {
    const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
    let node = document.querySelector('canvas');
    while (node && !key(node, '__reactFiber$')) node = node.parentElement;
    let fiber = node?.[key(node, '__reactFiber$')];
    for (let up = 0; fiber && up < 60; up++, fiber = fiber.return) {
      let hook = fiber.memoizedState;
      for (let i = 0; hook && typeof hook === 'object' && i < 300; i++, hook = hook.next)
        for (const held of [hook.memoizedState, hook.memoizedState?.current, hook.memoizedState?.current?.renderer])
          if (held?.conn?.environment) window.__conn = held.conn;
    }
    window.__fov = window.__conn.camera.fov;
    const [world, ...over] = document.querySelectorAll('canvas');
    for (const canvas of over) canvas.style.visibility = 'hidden';
    for (const el of document.body.querySelectorAll('*'))
      if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS') el.style.visibility = 'hidden';
  });
  const hull = await page.evaluate(() =>
    window.__perspectiveLamps().units.find((unit) => unit.name === 'Clarion')
  );
  const inside = await page.evaluate(() => window.__hornInside);
  console.log('Clarion', hull.id, 'at', hull.xM, hull.zM, hull.depthM, 'm; its horn has an inside:', inside);
  const look = async ([along, distance, yawDeg, pitchDeg, lens]) => {
    await page.evaluate(
      ([x, z, distance, to, lens]) => {
        const { __conn: conn } = window;
        window.__perspectiveCamera(x, z, distance, to);
        conn.camera.fov = lens ?? window.__fov;
        conn.camera.updateProjectionMatrix();
      },
      [hull.xM + along, hull.zM, distance, { yawDeg, pitchDeg, focusDepthM: hull.depthM }, lens]
    );
    await page.waitForTimeout(1200);
  };
  await look(VIEWS['home-hull']); // a drive's first view can miss its picture
  for (const [name, view] of Object.entries(VIEWS)) {
    await look(view);
    await page.screenshot({ path: join(process.env.OUT_DIR, `${name}.png`) });
  }
  console.log(JSON.stringify((await page.evaluate(() => window.__perspectiveProbe())).graphicsQuality));
};
