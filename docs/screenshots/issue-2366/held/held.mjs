/**
 * Gathered glows with the hold switched off and on in one match, as a run-game
 * steps module:
 *
 *   OUT_DIR=<dir> VIEW_W=1920 VIEW_H=1080 \
 *     node .claude/skills/run-game/scripts/drive.mjs --channel msedge \
 *     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2366/held/held.mjs
 *
 * `?mission=seeding-deep-furrow`, `?study=free-water` and `?map=abyssal-rift-corridor`
 * have the other cameras. It prints how many lights are held, and what share of its
 * light the map's ore would keep if it were held too. Then held.py reads the stills.
 */
const SETS = {
  'map=ventfront-divide': {
    garden: [4000, 2000, 620, 20, 16, null],
    bed: [620, 2420, 620, 35, 15, 600],
    vent: [4250, 3250, 300, 20, 12, 2460],
  },
  'mission=seeding-deep-furrow': {
    'garden-low': [1875, 2150, 620, 25, 14, 2120],
    garden: [1875, 2125, 1100, 0, 28, null],
  },
  'study=free-water': {
    close: [1875, 1125, 250, 90, 12, 275],
    garden: [1875, 1125, 700, 0, 30, null],
    home: [542, 1958, 2600, 0, 55, null],
    low: [2000, 2000, 1600, 0, 12, 850],
    survey: [2000, 2000, 10000, 0, 88, null],
  },
  'map=abyssal-rift-corridor': {},
};

export default async ({ page, shot }) => {
  const set = Object.entries(SETS).find(([query]) => page.url().includes(query));
  if (set === undefined) throw new Error(`no cameras for ${page.url()}`);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 120000 });
  await page.waitForTimeout(5000);
  const read = await page.evaluate(async () => {
    const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
    let node = document.querySelector('canvas');
    while (node && !key(node, '__reactFiber$')) node = node.parentElement;
    let conn;
    for (let fiber = node?.[key(node, '__reactFiber$')], up = 0; fiber && up < 60; up++, fiber = fiber.return)
      for (let hook = fiber.memoizedState, i = 0; hook && typeof hook === 'object' && i < 300; i++, hook = hook.next)
        for (const held of [hook.memoizedState, hook.memoizedState?.current, hook.memoizedState?.current?.renderer])
          if (held?.conn?.environment) conn = held.conn;
    // The copies the page itself runs: Vite serves a module it has reloaded under a stamped address.
    const address = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('/src/game/worldLights.ts'));
    const { worldLightsOf, volumeInstances, lightWindow } = await import(address);
    const { HIGH_GRAPHICS } = await import(/from "([^"]*shared[^"]*)"/.exec(await (await fetch(address)).text())[1]);
    const spec = HIGH_GRAPHICS.WORLD_LIGHT;
    const limit = spec.VOLUME_HOLD;
    window.__hold = (on) => {
      spec.VOLUME_HOLD = on ? limit : 1e9;
      conn.standVolumes();
    };
    const lights = worldLightsOf(conn.lightSites, (x, z) => conn.groundYAt(x, z));
    const data = volumeInstances(lights);
    const energy = ({ r, g, b }) => r + g + b;
    const ore = lights.filter(({ family }) => family === 'ore');
    const one = energy(worldLightsOf([{ family: 'ore', xM: 0, yM: 0 }], () => 0)[0]);
    const kept = ore.map((light) => {
      const gathered = ore.reduce((sum, other) => {
        const off = Math.hypot(other.x - light.x, other.y - light.y, other.z - light.z);
        return sum + energy(other) * lightWindow(off, other.radiusM);
      }, 0);
      return energy(light) * Math.min(1, (limit * one) / gathered);
    });
    const sum = (of) => of.reduce((a, b) => a + b, 0);
    return {
      lights: lights.length,
      held: lights.filter(({ g }, i) => data[i * 8 + 5] / g < 0.999).length,
      oreIfHeld: ore.length ? `${((100 * sum(kept)) / sum(ore.map(energy))).toFixed(1)} %` : 'no ore',
    };
  });
  console.log(set[0], JSON.stringify(read));
  await page.evaluate(() => {
    document.querySelector('canvas').setAttribute('data-world', '');
    const style = document.createElement('style');
    style.textContent = 'body *{visibility:hidden!important}[data-world]{visibility:visible!important}';
    document.head.append(style);
  });
  for (const [name, [x, z, d, yawDeg, pitchDeg, focusDepthM]] of Object.entries(set[1])) {
    await page.evaluate(([x, z, d, aim]) => window.__perspectiveCamera(x, z, d, aim), [x, z, d, { yawDeg, pitchDeg, focusDepthM }]);
    await page.waitForTimeout(900);
    for (const way of ['before', 'built']) {
      await page.evaluate((on) => window.__hold(on), way === 'built');
      await page.waitForTimeout(350);
      await shot(`${name}-${way}`);
    }
  }
};
