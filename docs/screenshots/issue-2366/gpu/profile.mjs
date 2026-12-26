/**
 * Where a frame's processor time goes, two ways. Chromium's sampling profiler
 * over SECONDS of each camera, by function, in milliseconds a frame. Then the
 * same match with some of the life taken out of the page's own tick, which says
 * what each part costs. Unpaced, so a frame is as long as its work.
 *
 *   OUT_DIR=<dir> UNPACED=1 VIEW_W=1920 VIEW_H=1080 \
 *     node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
 *     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2366/gpu/profile.mjs
 *
 * CAMS="home wreck" takes some of the cameras, and STRIP=0 leaves the life be.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.env.OUT_DIR;
const SECONDS = Number(process.env.SECONDS ?? 4);
const CAMS = {
  home: null,
  bed: [620, 2420, 620, 35, 15, 600],
  field: [1900, 1450, 330, -30, 12, 200],
  wreck: [1377, 1483, 280, -40, 22, 600],
  survey: [2200, 2600, 4200, 0, 55, null],
};

export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 120000 });
  await page.waitForTimeout(6000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  mkdirSync(OUT, { recursive: true });
  const out = {};
  for (const name of (process.env.CAMS ?? 'home bed field wreck survey').split(/\s+/)) {
    const cam = CAMS[name];
    if (cam) {
      await page.evaluate(
        ([x, z, d, yawDeg, pitchDeg, focusDepthM]) =>
          window.__perspectiveCamera(x, z, d, { yawDeg, pitchDeg, focusDepthM }),
        cam
      );
    }
    await page.waitForTimeout(1500);
    await page.evaluate((n) => window.__perspectiveStation(n), name);
    await cdp.send('Profiler.start');
    await page.waitForTimeout(SECONDS * 1000);
    const { profile } = await cdp.send('Profiler.stop');
    const probe = await page.evaluate(() => window.__perspectiveProbe());
    const frames = probe.stationFrames;
    const byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const self = new Map();
    profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + profile.timeDeltas[i] / 1000));
    const label = (n) => {
      const { functionName: f, url, lineNumber: l } = n.callFrame;
      return `${f || '(anonymous)'} ${url.split('/').pop().split('?')[0]}:${l + 1}`;
    };
    const own = new Map();
    const whole = new Map();
    const walk = (id, seen) => {
      const node = byId.get(id);
      const key = label(node);
      const mine = self.get(id) ?? 0;
      own.set(key, (own.get(key) ?? 0) + mine);
      const inner = seen.has(key) ? seen : new Set(seen).add(key);
      let sum = mine;
      for (const child of node.children ?? []) sum += walk(child, inner);
      if (!seen.has(key)) whole.set(key, (whole.get(key) ?? 0) + sum);
      return sum;
    };
    walk(profile.nodes[0].id, new Set());
    const top = (map, n) =>
      [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([key, ms]) => [key, +(ms / frames).toFixed(3)]);
    out[name] = {
      frames,
      frameMs: probe.avgFrameMs,
      connMs: probe.avgConnMs,
      overlayMs: probe.avgOverlayMs,
      worstConn: probe.worstConn,
      self: top(own, 28),
      whole: top(new Map([...whole].filter(([k]) => !k.startsWith('('))), 60),
    };
    console.log(`== ${name}: ${frames} frames, ${probe.avgFrameMs} ms a frame, conn ${probe.avgConnMs}, overlay ${probe.avgOverlayMs}`);
    for (const [key, ms] of out[name].self.slice(0, 16)) console.log(`  self ${ms}  ${key}`);
    for (const [key, ms] of out[name].whole.slice(0, 40)) console.log(`  whole ${ms}  ${key}`);
  }
  // The same page with some of the life taken out of the tick, to say what each part costs.
  //   seen      a lantern off the screen keeps its place and its body, and hangs no beads of light
  //   lanterns  no lantern at all        all  no decorative animal
  const strip = (what) =>
    page.evaluate((what) => {
      const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
      const view = () => {
        let node = document.querySelector('canvas');
        while (node && !key(node, '__reactFiber$')) node = node.parentElement;
        for (let fiber = node?.[key(node, '__reactFiber$')], up = 0; fiber && up < 60; up++, fiber = fiber.return) {
          for (let hook = fiber.memoizedState, i = 0; hook && typeof hook === 'object' && i < 300; i++, hook = hook.next) {
            const state = hook.memoizedState;
            for (const held of [state, state?.current, state?.current?.renderer, state?.renderer]) {
              if (held?.conn?.environment?.fixtureBatches) return held.conn;
            }
          }
        }
        return null;
      };
      const conn = view();
      if (conn === null) return 'no conn view found';
      const env = conn.environment;
      const lantern = env.fixtureBatches.get('env-drift-jelly');
      if (lantern === undefined) return 'no life on this tree';
      if (what === 'lanterns') env.fixtureBatches.delete('env-drift-jelly');
      if (what === 'all') env.fixtureBatches.clear();
      if (what !== 'seen') return [...env.fixtureBatches.keys()];
      const { template, meshes } = lantern;
      const jelly = template.jelly;
      let on = true;
      let hung = 0;
      let passed = 0;
      Object.defineProperty(template, 'jelly', { get: () => (on ? jelly : undefined), configurable: true });
      const pose = env.writeFixturePose;
      env.writeFixturePose = function (into, p, i) {
        pose.call(this, into, p, i);
        if (into !== meshes) return;
        const at = meshes[0].instanceMatrix.array;
        const [x, y, z] = [at[i * 16 + 12], at[i * 16 + 13], at[i * 16 + 14]];
        const v = conn.camera.matrixWorldInverse.elements;
        const q = conn.camera.projectionMatrix.elements;
        const [ex, ey, ez] = [0, 1, 2].map((k) => v[k] * x + v[k + 4] * y + v[k + 8] * z + v[k + 12]);
        const reachM = 25; // a lantern and its strands
        on =
          -ez > -reachM &&
          Math.abs(ex * q[0]) <= -ez + reachM * q[0] &&
          Math.abs(ey * q[5]) <= -ez + reachM * q[5];
        if (on) hung++;
        else passed++;
      };
      const tick = env.tickFixture;
      env.tickFixture = function () {
        on = true;
        hung = passed = 0;
        tick.call(this);
        on = true;
        window.__lanterns = { hung, passed };
      };
      return 'trial: beads for the lanterns on the screen alone';
    }, what);
  const PLACES = {
    home: () => {
      const { ownCentre: at } = window.__perspectiveProbe();
      window.__perspectiveCamera(at.x, at.z, 6000, { yawDeg: 0, pitchDeg: 55, focusDepthM: null });
    },
    // A river of them in the view.
    river: () => window.__perspectiveCamera(4250, 750, 1300, { yawDeg: 10, pitchDeg: 13, focusDepthM: 1000 }),
  };
  const read = async (place, name) => {
    await page.evaluate(PLACES[place]);
    await page.waitForTimeout(900);
    await page.evaluate((n) => window.__perspectiveStation(n), name);
    await page.waitForTimeout(3500);
    const p = await page.evaluate(() => ({ ...window.__perspectiveProbe(), lanterns: window.__lanterns ?? null }));
    const row = { frameMs: p.avgFrameMs, connMs: p.avgConnMs, gpuMs: p.avgGpuMs, jellyLights: p.jellyLights, lanterns: p.lanterns };
    out[`${place}, ${name}`] = row;
    console.log(`== ${place}, ${name}: ${JSON.stringify(row)}`);
  };
  if (process.env.STRIP !== '0') {
    await read('home', 'as built');
    await read('river', 'as built');
    console.log('left', JSON.stringify(await strip('seen')));
    await read('home', 'beads on the screen alone');
    await read('river', 'beads on the screen alone');
    console.log('left', JSON.stringify(await strip('lanterns')));
    await read('home', 'no lanterns');
    console.log('left', JSON.stringify(await strip('all')));
    await read('home', 'no animals');
  }
  writeFileSync(join(OUT, 'profile.json'), `${JSON.stringify(out, null, 1)}\n`);
  await cdp.detach();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Return to port/ }).click({ timeout: 8000 });
  await page.getByRole('button', { name: /Abandon the water/ }).click({ timeout: 8000 });
  await page.waitForTimeout(700);
};
