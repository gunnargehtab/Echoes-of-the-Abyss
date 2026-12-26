// The cameras of issues 2366 to 2373 and 2381, as a run-game steps module. The page's URL
// picks its set, so a before and after is one command against two servers:
//
//   VIEW_W=1280 VIEW_H=720 node .claude/skills/run-game/scripts/drive.mjs \
//     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
//     --steps docs/screenshots/issue-2366/capture.mjs
//
// `?map=kelp-labyrinth`, `?map=abyssal-rift-corridor` and the missions in SETS pick
// theirs. ONLY="bed roof" takes some of a set. SETTINGS_JSON='{"graphicsQuality":"low"}'
// takes Low, and '{"palette":"deuteranopia"}' a palette. A frame shows the world
// alone unless its camera has `hud`. readings.json holds each camera's counts and,
// on a GPU with UNPACED=1, its time as gate 6 reads it: `gpuMs`, then `queuedMs`
// behind a load sized to the view, beside the page's own `frameMs` and `connMs`.
// TIMED=0 takes the frames alone.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * The queued reading's load has to outlast the frame's unqueued bracket, and the named GPU draws
 * 12000 steps in about 3.6 ms where some of these frames take 10. So each camera's is twice its own
 * reading, and never under the 12000 tools/render-stack/capture.mjs draws.
 */
const LEAST_STEPS = 12000;
const loadFor = (gpuMs) => Math.max(LEAST_STEPS, Math.ceil((2 * gpuMs * LEAST_STEPS) / 3.6));
const TIMED = process.env.TIMED !== '0';

const HOME = { name: 'home', hud: true };
const SETS = {
  'map=ventfront-divide': [
    HOME,
    { name: 'bed', x: 620, z: 2420, d: 620, pitch: 15, yaw: 35, focus: 600 },
    { name: 'garden', x: 4000, z: 2000, d: 620, pitch: 16, yaw: 20 },
    { name: 'survey', x: 2200, z: 2600, d: 4200, pitch: 55 },
    { name: 'life-bed', x: 520, z: 2440, d: 420, pitch: 12, yaw: 40, focus: 540 },
    { name: 'life-field', x: 1900, z: 1450, d: 330, pitch: 12, yaw: -30, focus: 200 },
    { name: 'life-vent', x: 4250, z: 3250, d: 300, pitch: 12, yaw: 20, focus: 2460 },
    { name: 'life-trench', x: 4250, z: 750, d: 1300, pitch: 13, yaw: 10, focus: 1000 },
    { name: 'roof', x: 2875, z: 4000, d: 1500, pitch: 38, yaw: 20, focus: 420 },
    { name: 'rig', x: 1601, z: 3282, d: 300, pitch: 18, yaw: 110, focus: 2600 },
    { name: 'wreck', x: 1377, z: 1483, d: 280, pitch: 22, yaw: -40, focus: 600 },
    { name: 'growths', x: 3994, z: 3476, d: 190, pitch: 18, yaw: 20, focus: 2600 },
    { name: 'shoal', at: 'shoals', d: 320, pitch: 14, yaw: 20 },
  ],
  'map=kelp-labyrinth': [
    HOME,
    { name: 'corridor', x: 2750, z: 2900, d: 700, pitch: 12, yaw: 45, focus: 1500 },
    { name: 'overview', x: 4000, z: 3400, d: 2600, pitch: 28, focus: 1500 },
    { name: 'oblique', x: 4000, z: 4300, d: 8200, pitch: 34, focus: 1800 },
    { name: 'arch', x: 2500, z: 2500, d: 900, pitch: 8, yaw: 45, focus: 1000 },
    { name: 'above', x: 2500, z: 2500, d: 2000, pitch: 35, yaw: 30, focus: 900 },
  ],
  'map=abyssal-rift-corridor': [
    HOME,
    { name: 'shrine', x: 9619, z: 342, d: 150, pitch: 18, yaw: 20, focus: 1400 },
    { name: 'trench-mid-east', x: 5200, z: 3000, d: 900, pitch: 12, yaw: -90 },
    { name: 'trench-mid-west', x: 4800, z: 3000, d: 900, pitch: 12, yaw: 90 },
    { name: 'trench-mid-north', x: 5000, z: 3000, d: 700, pitch: 12 },
    { name: 'trench-mid-south', x: 5000, z: 3000, d: 700, pitch: 12, yaw: 180 },
    { name: 'trench-west-north', x: 2600, z: 3000, d: 500, pitch: 14 },
    { name: 'trench-west-south', x: 2600, z: 3000, d: 500, pitch: 14, yaw: 180 },
  ],
  'mission=ledger-shift-change': [
    HOME,
    { name: 'oblique', x: 2000, z: 1500, d: 4590, pitch: 36 },
    { name: 'edge', x: 3900, z: 1500, d: 1300, pitch: 24, yaw: 60 },
    { name: 'south', x: 3300, z: 2990, d: 1500, pitch: 50, yaw: 180 },
  ],
  'mission=ledger-exposure': [
    HOME,
    { name: 'edge', x: 4900, z: 1500, d: 1300, pitch: 24, yaw: 60 },
  ],
  'mission=seeding-tend': [
    HOME,
    { name: 'oblique', x: 2000, z: 1250, d: 4300, pitch: 34 },
    { name: 'jelly', at: 'jellies', d: 420, pitch: 12, yaw: 30 },
  ],
  'mission=ledger-prospect': [
    HOME,
    { name: 'edge', x: 5900, z: 2000, d: 1300, pitch: 24, yaw: 60 },
  ],
  'mission=seeding-deep-furrow': [
    { name: 'garden', x: 1875, z: 2125, d: 1100, pitch: 28 },
    { name: 'garden-low', x: 1875, z: 2150, d: 620, pitch: 14, yaw: 25, focus: 2120 },
  ],
  'mission=seeding-in-writing': [{ name: 'furrows', x: 2000, z: 2125, d: 1500, pitch: 50 }],
  'mission=seeding-thin-water': [
    HOME,
    { name: 'approach', x: 1000, z: 625, d: 1500, pitch: 30, yaw: -20 },
  ],
};

/**
 * Where the public shoals and jelly fields stand in this match, from the
 * renderer the page mounted: the seed moves them, so no camera can name one.
 */
const publicLife = () => {
  const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
  let node = document.querySelector('canvas');
  while (node && !key(node, '__reactFiber$')) node = node.parentElement;
  for (let fiber = node?.[key(node, '__reactFiber$')], up = 0; fiber && up < 60; up++) {
    for (let hook = fiber.memoizedState, i = 0; hook && typeof hook === 'object' && i < 300; i++) {
      const state = hook.memoizedState;
      for (const held of [state, state?.current, state?.current?.renderer, state?.renderer]) {
        if (Array.isArray(held?.jellies) && Array.isArray(held?.shoals)) {
          const at = (list) => list.map(({ x, y, depth }) => ({ x, z: y, focus: depth ?? null }));
          return { jellies: at(held.jellies), shoals: at(held.shoals) };
        }
      }
      hook = hook.next;
    }
    fiber = fiber.return;
  }
  return null;
};

export default async ({ page, shot }) => {
  const url = page.url();
  const set = Object.entries(SETS).find(([query]) => url.includes(query))?.[1];
  if (set === undefined) throw new Error(`no cameras for ${url}`);
  const only = process.env.ONLY?.split(/\s+/);
  const cams = set.filter(({ name }) => only === undefined || only.includes(name));

  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, {
    timeout: 120000,
  });
  await page.waitForTimeout(4000);
  const life = await page.evaluate(publicLife);
  const onGpu = await page.evaluate(() => window.__perspectiveProbe().gpuTimer === 'timing');
  const timed = onGpu && TIMED;

  // The match opens at home, and the queued readings come back to it.
  const opening = await page.evaluate(() => {
    const { focus, distance, yawDeg, pitchDeg } = window.__perspectiveProbe();
    return { x: focus.xM, z: focus.zM, focus: focus.depthM, d: distance, yaw: yawDeg, pitch: pitchDeg };
  });

  const aim = async (cam, frames = 240) => {
    const place = cam.name === 'home' ? opening : life?.[cam.at]?.[0];
    const at = { ...cam, ...place };
    if (at.x === undefined) return false;
    await page.evaluate(
      (c) =>
        window.__perspectiveCamera(c.x, c.z, c.d, {
          yawDeg: c.yaw ?? 0,
          pitchDeg: c.pitch,
          focusDepthM: c.focus ?? null,
        }),
      at
    );
    // The view's first frames land before the window opens, as in the render-stack's capture.
    if (timed) await page.waitForTimeout(400);
    await page.evaluate((name) => window.__perspectiveStation(name), cam.name);
    await page.waitForFunction(
      (n) => {
        const p = window.__perspectiveProbe();
        return p.stationFrames >= n && (n < 60 || p.gpuFrames >= n);
      },
      timed ? frames : 4,
      { timeout: 180000 }
    );
    // A GPU draws those frames before a new view's light has settled.
    if (onGpu && !timed) await page.waitForTimeout(700);
    return true;
  };
  const hud = (on) =>
    page.evaluate((on) => {
      document.getElementById('capture-world-alone')?.remove();
      if (on) return;
      document.querySelector('canvas').setAttribute('data-capture-world', '');
      const style = document.createElement('style');
      style.id = 'capture-world-alone';
      style.textContent =
        'body *{visibility:hidden!important}[data-capture-world]{visibility:visible!important}';
      document.head.append(style);
    }, on);

  const readings = [];
  let dir;
  for (const cam of cams) {
    await hud(cam.hud === true);
    if (!(await aim(cam, 90))) {
      console.log(`skipped ${cam.name}: this match seeded none`);
      continue;
    }
    dir = dirname(await shot(cam.name));
    const p = await page.evaluate(() => window.__perspectiveProbe());
    readings.push({
      name: cam.name,
      drawn: p.graphicsQuality?.drawn,
      drawCalls: p.drawCalls,
      triangles: p.triangles,
      props: p.props,
      propTris: p.propTris,
      worldLights: p.graphicsQuality?.worldLights,
      ...(timed
        ? { gpuMs: p.avgGpuMs, worstGpuMs: p.worstGpuMs, frameMs: p.avgFrameMs, connMs: p.avgConnMs }
        : {}),
    });
  }
  // The queued readings after every unqueued one: the load leaves a backlog.
  const queueable = await page.evaluate(() => typeof window.__perspectiveGpuQueue === 'function');
  if (timed && queueable) {
    for (const reading of readings) {
      await page.evaluate((steps) => window.__perspectiveGpuQueue(steps), loadFor(reading.gpuMs));
      await aim(cams.find(({ name }) => name === reading.name));
      const q = await page.evaluate(() => window.__perspectiveProbe());
      Object.assign(reading, {
        queuedMs: q.avgGpuMs,
        worstQueuedMs: q.worstGpuMs,
        loadMs: q.gpuQueue.avgMs,
      });
      if (!(reading.loadMs > reading.gpuMs)) {
        throw new Error(
          `${reading.name}: the load (${reading.loadMs} ms) ran out before the frame (${reading.gpuMs} ms)`
        );
      }
    }
    await page.evaluate(() => window.__perspectiveGpuQueue(0));
  }
  await hud(true);
  if (dir !== undefined) {
    writeFileSync(join(dir, 'readings.json'), `${JSON.stringify(readings, null, 1)}\n`);
  }
  for (const r of readings) console.log(JSON.stringify(r));
};
