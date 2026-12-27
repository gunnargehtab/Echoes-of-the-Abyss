/**
 * A hull's searchlight on a wall of the Kelp Labyrinth (#2424): a Caisson sent
 * across the corridor and straight at its west wall, and a camera on the pool
 * it throws there.
 *
 *   OUT_DIR=<dir> VIEW_W=1600 VIEW_H=900 node .claude/skills/run-game/scripts/drive.mjs \
 *     --url 'http://localhost:5173/?map=kelp-labyrinth' --out <dir> \
 *     --steps docs/screenshots/issue-2424/beam.mjs
 *
 * The world alone, from the side and from over the hull. A hull looks where it
 * last went, so it goes to the far side of the corridor first. A Caisson is
 * loud, and the corridor's fauna sinks one now and then: it says so and fails,
 * and is taken again.
 */
const DEPTH_M = 1600;
/**
 * `[x, z]`: the far side, then before the wall, whose face stands at about x
 * 2,500. Its bow is then some 100 m off, near the 130 m a beam is thrown over a
 * floor: much nearer, and the pool burns out.
 */
const LEGS = [
  [3050, 2950],
  [2665, 2950],
];
/** `[x, z, distance, yaw, pitch, focus]`. */
const CAMS = {
  side: [2570, 2950, 300, 45, 14, 1640],
  over: [2550, 2950, 340, 75, 28, 1660],
};

export default async ({ page, shot }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, {
    timeout: 120000,
  });
  await page.waitForTimeout(4000);
  const id = await page.evaluate(
    ([legs, depth]) => {
      const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
      let node = document.querySelector('canvas');
      while (node && !key(node, '__reactFiber$')) node = node.parentElement;
      let client;
      let fiber = node?.[key(node, '__reactFiber$')];
      for (let up = 0; fiber && up < 60 && !client; up++, fiber = fiber.return)
        for (
          let hook = fiber.memoizedState, i = 0;
          hook && typeof hook === 'object' && i < 300;
          i++, hook = hook.next
        )
          for (const held of [hook.memoizedState, hook.memoizedState?.current])
            if (typeof held?.moveTo === 'function') client = held;
      const hull = window.__perspectiveLamps().units.find((unit) => unit.name === 'Caisson');
      legs.forEach(([x, z], leg) => client.moveTo([hull.id], x, z, leg > 0, depth, true));
      return hull.id;
    },
    [LEGS, DEPTH_M]
  );
  const at = () =>
    page.evaluate((id) => {
      const hull = window.__perspectiveLamps().units.find((unit) => unit.id === id);
      return hull && [hull.xM, hull.zM, hull.depthM];
    }, id);
  const [x, z] = LEGS[LEGS.length - 1];
  let now = await at();
  for (let i = 0; i < 80; i++) {
    await page.waitForTimeout(2000);
    now = await at();
    if (!now || Math.hypot(now[0] - x, now[1] - z) < 6) break;
  }
  console.log('hull', JSON.stringify(now?.map(Math.round)));
  await page.waitForTimeout(3000);
  const afloat = async () => {
    if (!(await at())) throw new Error('the Caisson was sunk on its way: take it again');
  };
  await page.evaluate(() => {
    document.querySelector('canvas').setAttribute('data-world', '');
    const style = document.createElement('style');
    style.textContent =
      'body *{visibility:hidden!important}[data-world]{visibility:visible!important}';
    document.head.append(style);
  });
  for (const [name, [cx, cz, d, yawDeg, pitchDeg, focusDepthM]] of Object.entries(CAMS)) {
    await page.evaluate(
      ([x, z, d, aim]) => window.__perspectiveCamera(x, z, d, aim),
      [cx, cz, d, { yawDeg, pitchDeg, focusDepthM }]
    );
    await page.waitForTimeout(900);
    await afloat();
    // As sheet.py (issue-2417) finds a camera's frame.
    await shot(`drawn-beam-${name}`);
  }
};
