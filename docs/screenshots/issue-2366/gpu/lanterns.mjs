/**
 * Ventfront's lanterns with the match's clock held at T+5:00 and the camera's
 * sway held, so two builds stand and light them alike: the river from over the
 * trench and from beside the Foundry, and one of them from 60 m.
 *
 *   VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
 *     --channel msedge --url 'http://localhost:5173/?map=ventfront-divide' \
 *     --out <dir> --steps docs/screenshots/issue-2366/gpu/lanterns.mjs
 *
 * lanterns.py reads two such folders against each other.
 */
export default async ({ page, shot }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 120000 });
  await page.waitForTimeout(5000);
  const one = await page.evaluate(async () => {
    const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
    let node = document.querySelector('canvas');
    while (node && !key(node, '__reactFiber$')) node = node.parentElement;
    let conn;
    for (let fiber = node?.[key(node, '__reactFiber$')], up = 0; fiber && up < 60; up++, fiber = fiber.return)
      for (let hook = fiber.memoizedState, i = 0; hook && typeof hook === 'object' && i < 300; i++, hook = hook.next)
        for (const held of [hook.memoizedState, hook.memoizedState?.current, hook.memoizedState?.current?.renderer])
          if (held?.conn?.environment) conn ??= held.conn;
    conn.swayHeld = true;
    const env = conn.environment;
    const tick = env.tick;
    env.tick = function (_now, reach, _match, eye) {
      return tick.call(this, 1000, reach, 300000, eye);
    };
    document.querySelector('canvas').setAttribute('data-world', '');
    const style = document.createElement('style');
    style.textContent = 'body *{visibility:hidden!important}[data-world]{visibility:visible!important}';
    document.head.append(style);
    await new Promise((done) => setTimeout(done, 600));
    // The bells the layer stands now, west to east: the middle one is the one looked at.
    const at = env.fixtureBatches.get('env-drift-jelly').meshes[0].instanceMatrix.array;
    const bells = Array.from({ length: at.length / 16 }, (_, i) => [at[i * 16 + 12], at[i * 16 + 14]]);
    bells.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return bells[bells.length >> 1];
  });
  const cameras = {
    trench: [4250, 750, 1300, 10, 13, 1000],
    field: [1900, 1450, 330, -30, 12, 200],
    one: [...one, 60, 20, 12, 200],
  };
  for (const [name, camera] of Object.entries(cameras)) {
    await page.evaluate(
      ([x, z, d, yawDeg, pitchDeg, focusDepthM]) => window.__perspectiveCamera(x, z, d, { yawDeg, pitchDeg, focusDepthM }),
      camera
    );
    await page.waitForTimeout(1000);
    await shot(`lanterns-${name}`);
  }
};
