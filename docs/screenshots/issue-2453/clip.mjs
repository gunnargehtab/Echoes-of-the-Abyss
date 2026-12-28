/**
 * A ship sailing along the foot of the Ventfront Divide's rift, every moment of it drawn twice:
 * as the view lifted it, and as it draws it beside the cliff now (#2453).
 *
 *   OUT_DIR=<dir> VIEW_W=800 VIEW_H=450 node .claude/skills/run-game/scripts/drive.mjs \
 *     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2453/clip.mjs
 *
 * A software rasteriser is too slow to film. So the match's own snapshots are kept while the
 * ship sails, then played back on a clock of this script's, once for each way, with a still
 * every `STEP_MS` of the match: `lifted-000.jpg`, `beside-000.jpg` and on, which `ffmpeg` joins.
 * The panels are hidden, so that none lies over the ship. Its ring and its bar are not.
 * On a real GPU, STEP_MS=20 gives fifty a second.
 */
import { join } from 'node:path';

/** Where it sails from and to, `[x, z, depth]`: 25 m off the cliff, whose drawn face bows out over it. */
const [FROM, TO] = [
  [2225, 3075, 2570],
  [2225, 3640, 2570],
];
/** `[x, z, distance, yaw, pitch, focus]`, from across the rift. */
const CAMERA = [2160, 3330, 900, -62, 12, 1950];
const STEP_MS = Number(process.env.STEP_MS ?? 125);
/** `SIM.TICK_HZ`'s. */
const TICK_MS = 1000 / 60;

export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, {
    timeout: 60000,
  });
  await page.waitForTimeout(4000);
  // The two views, by way of the component that holds them, and the match's client.
  await page.evaluate(() => {
    const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
    let node = document.querySelector('canvas');
    while (node && !key(node, '__reactFiber$')) node = node.parentElement;
    let fiber = node?.[key(node, '__reactFiber$')];
    for (let up = 0; fiber && up < 60; up++, fiber = fiber.return) {
      let hook = fiber.memoizedState;
      for (let i = 0; hook && typeof hook === 'object' && i < 300; i++, hook = hook.next) {
        const state = hook.memoizedState;
        for (const held of [state, state?.current, state?.current?.renderer]) {
          if (held?.conn?.environment) window.__chart = held;
          else if (typeof held?.moveTo === 'function') window.__client = held;
        }
      }
    }
  });
  const ship = await page.evaluate(
    () => [...window.__perspectiveLamps().units].sort((a, b) => b.maxHp - a.maxHp || a.id - b.id)[0]
  );
  const send = ([x, z, depth]) =>
    page.evaluate(
      ([id, x, z, depth]) => window.__client.moveTo([id], x, z, false, depth, true),
      [ship.id, x, z, depth]
    );
  const at = () =>
    page.evaluate((id) => {
      const unit = window.__perspectiveLamps().units.find((u) => u.id === id);
      return [unit.xM, unit.zM, unit.depthM];
    }, ship.id);
  const arrive = async (seconds) => {
    let last = [0, 0, 0];
    for (let i = 0; i < seconds; i += 3) {
      await page.waitForTimeout(3000);
      const now = await at();
      if (now.every((v, k) => Math.abs(v - last[k]) < 1)) return now;
      last = now;
    }
    return last;
  };
  await send(FROM);
  console.log(ship.name, 'at', (await arrive(240)).map(Math.round));

  // Keep what the server sends while it sails, and draw it as usual.
  await page.evaluate(() => {
    const { __chart: chart } = window;
    window.__draw = [chart, chart.conn].map((view) => view.applySnapshot.bind(view));
    window.__kept = [];
    chart.applySnapshot = (snapshot) => {
      if (window.__playing) return;
      window.__kept.push(structuredClone(snapshot));
      window.__draw[0](snapshot);
    };
    chart.conn.applySnapshot = (snapshot) => {
      if (!window.__playing) window.__draw[1](snapshot);
    };
  });
  await send(TO);
  console.log('to', (await arrive(120)).map(Math.round));

  // From here the page runs on this script's clock, and hears no more from the server.
  const length = await page.evaluate(
    ([id, tickMs]) => {
      window.__playing = true;
      const place = (snapshot) => snapshot.units.find((unit) => unit.id === id);
      const kept = window.__kept;
      const still = (a, b) => Math.hypot(place(a).x - place(b).x, place(a).y - place(b).y) < 0.5;
      const start = kept.findIndex((snapshot) => !still(snapshot, kept[0]));
      const end = kept.findLastIndex((snapshot) => !still(snapshot, kept.at(-1)));
      window.__kept = kept.slice(Math.max(0, start - 1), end + 2);
      window.__now = performance.now();
      performance.now = () => window.__now;
      const { __kept: played, __chart: chart } = window;
      window.__due = { next: 0, from: window.__now, first: played[0].tick };
      window.__bare = chart.conn.terrainGrid.bare;
      chart.hud.visible = false;
      const shown = [document.querySelector('canvas'), chart.app.canvas];
      for (const canvas of shown) canvas.setAttribute('data-shown', '');
      const style = document.createElement('style');
      style.textContent =
        'body *{visibility:hidden!important}[data-shown]{visibility:visible!important}';
      document.head.append(style);
      return (played.at(-1).tick - played[0].tick) * tickMs;
    },
    [ship.id, TICK_MS]
  );
  console.log('stills', Math.floor(length / STEP_MS) + 1, 'of', length.toFixed(0), 'ms');
  const [x, z, d, yawDeg, pitchDeg, focusDepthM] = CAMERA;
  await page.evaluate(
    ([x, z, d, to]) => window.__perspectiveCamera(x, z, d, to),
    [x, z, d, { yawDeg, pitchDeg, focusDepthM }]
  );
  const frames = (n) =>
    page.evaluate(async (n) => {
      for (let i = 0; i < n; i++) await new Promise((done) => requestAnimationFrame(done));
    }, n);
  for (const way of ['lifted', 'beside']) {
    // From the start again, a minute on, with no wake and no glide of the way before. With no
    // such ground to go by, a hull is lifted over the wall, as it was.
    await page.evaluate((way) => {
      const { __chart: chart, __bare: bare, __due: due } = window;
      const { conn } = chart;
      conn.terrainGrid.bare = way === 'lifted' ? undefined : bare;
      conn.wake.reset();
      conn.motion.reset();
      Object.assign(due, { next: 0, from: window.__now + 60_000 });
    }, way);
    for (let still = 0; still * STEP_MS <= length; still++) {
      await page.evaluate(
        ([ms, tickMs]) => {
          const { __due: due, __kept: kept } = window;
          for (; kept[due.next] !== undefined; due.next++) {
            const sent = (kept[due.next].tick - due.first) * tickMs;
            if (sent > ms) break;
            window.__now = due.from + sent;
            for (const draw of window.__draw) draw(kept[due.next]);
          }
          window.__now = due.from + ms;
        },
        [still * STEP_MS, TICK_MS]
      );
      await frames(still === 0 ? 4 : 1);
      await page.screenshot({
        path: join(process.env.OUT_DIR, `${way}-${String(still).padStart(3, '0')}.jpg`),
        type: 'jpeg',
        quality: 92,
      });
    }
  }
};
