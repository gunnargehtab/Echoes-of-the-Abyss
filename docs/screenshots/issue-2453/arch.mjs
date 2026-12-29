/**
 * Sorrowgate's arch coming down over a ship of the player's own, moment by moment (#2453 beside #2435).
 *
 *   OUT_DIR=<dir> VIEW_W=1280 VIEW_H=720 CAMS="court foot" AT=0,0.8,1.6,3,5 \
 *     node .claude/skills/run-game/scripts/drive.mjs --entry tutorial --url http://localhost:5173/ \
 *       --out <dir> --steps docs/screenshots/issue-2453/arch.mjs
 *
 * The mission's flight keeps clear of the span, so an escort is ordered into it. The arch falls at T+10:40;
 * issue-2429/early.py and one edit more bring that to T+1:15 in a private copy, and the ship is there by then. What
 * the server sends from its arrival to 8 s after the change is kept, and played back on a clock of this script's, so
 * that the match and the fall keep their own pace on any machine.
 *
 *   AT      seconds after the ground change; -0.5 is before it
 *   CLIP=1  a still every STEP_MS instead, from 0.5 s before the change to 7 s after it: `ffmpeg` joins them
 *
 * The panels are hidden, so that none lies over the ship. Its ring and its bar are not.
 */
import { join } from 'node:path';

const env = (name, fallback) => process.env[name] ?? fallback;
/** `[x, z, distance, yaw, pitch, focus]`, from the court: the arch and the ship under it, and the new wall's foot. */
const CAMERAS = {
  court: [2550, 2330, 900, 24, 20, 1300],
  foot: [2550, 2262, 520, 24, 18, 1400],
};
const CAMS = env('CAMS', 'court foot').split(' ');
const CLIP = env('CLIP', '0') === '1';
const STEP_MS = Number(env('STEP_MS', '125'));
const AT = CLIP
  ? Array.from({ length: Math.floor(7500 / STEP_MS) + 1 }, (_, k) => k * STEP_MS - 500)
  : env('AT', '-0.5,0,0.4,0.8,1.2,1.6,2.4,3.2,5')
      .split(',')
      .map((s) => Number(s) * 1000);
/** Under the arch's crown, in the middle of the row that turns to rock, at the flight's own depth. */
const UNDER = [2550, 2125, 1450];
/** `SIM.TICK_HZ`'s. */
const TICK_MS = 1000 / 60;

export default async ({ page }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, {
    timeout: 60_000,
  });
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
  const ship = await page.evaluate(([x, z]) => {
    const off = (unit) => Math.hypot(unit.xM - x, unit.zM - z);
    return [...window.__perspectiveLamps().units].sort((a, b) => off(a) - off(b))[0];
  }, UNDER);
  await page.evaluate(
    ([id, x, z, depth]) => window.__client.moveTo([id], x, z, false, depth, true),
    [ship.id, ...UNDER]
  );
  // From here the page draws nothing new. What comes is kept: a snapshot, or the ground's change.
  const there = await page.evaluate(
    ([id, x, z]) =>
      new Promise((done, fail) => {
        const { __chart: chart } = window;
        setTimeout(() => fail(new Error('the arch has not fallen in 150 s')), 150_000);
        const views = [chart, chart.conn];
        const draw = views.map((view) => view.applySnapshot.bind(view));
        const change = views.map((view) => view.applyGround.bind(view));
        const kept = (window.__kept = []);
        let holding = false;
        let changed = Infinity;
        Object.assign(window, { __draw: draw, __change: change, __playing: false });
        chart.applySnapshot = (snapshot) => {
          if (window.__playing) return;
          const unit = snapshot.units.find((own) => own.id === id);
          if (!holding && Math.hypot(unit.x - x, unit.y - z) < 40) holding = true;
          if (!holding) return void draw[0](snapshot);
          kept.push({ tick: snapshot.tick, snapshot: structuredClone(snapshot) });
          if (snapshot.tick > changed + 8 * 60) {
            window.__playing = true;
            done({
              from: kept[0].tick,
              changed,
              kept: kept.length,
              at: [unit.x, unit.y, unit.depth],
            });
          }
        };
        chart.conn.applySnapshot = (snapshot) => {
          if (!holding && !window.__playing) draw[1](snapshot);
        };
        chart.applyGround = (cells) => {
          if (window.__playing) return;
          if (!holding) return void fail(new Error('the arch fell before the ship was under it'));
          changed = kept.at(-1).tick;
          window.__changed = changed;
          kept.push({ tick: changed, cells: structuredClone(cells) });
        };
        chart.conn.applyGround = () => {};
      }),
    [ship.id, UNDER[0], UNDER[1]]
  );
  console.log(ship.name, JSON.stringify(there));

  await page.evaluate(() => {
    const { __chart: chart, __kept: kept } = window;
    window.__now = performance.now();
    performance.now = () => window.__now;
    window.__due = { next: 0, from: window.__now, first: kept[0].tick };
    chart.hud.visible = false;
    for (const canvas of [document.querySelector('canvas'), chart.app.canvas])
      canvas.setAttribute('data-shown', '');
    const style = document.createElement('style');
    style.textContent =
      'body *{visibility:hidden!important}[data-shown]{visibility:visible!important}';
    document.head.append(style);
  });
  /** On to so long after the change: all that had come by then, each at its own time, with a frame a tenth of a second. */
  const goTo = (ms) =>
    page.evaluate(
      async ([ms, tickMs]) => {
        const { __due: due, __kept: kept, __changed: changed } = window;
        const frame = () => new Promise((done) => requestAnimationFrame(done));
        const till = (changed - due.first) * tickMs + ms;
        for (let drawn = 0; kept[due.next] !== undefined; due.next++) {
          const { tick, snapshot, cells } = kept[due.next];
          const sent = (tick - due.first) * tickMs;
          if (sent > till) break;
          window.__now = due.from + sent;
          if (cells !== undefined) {
            // The arch stands in a frame, and then falls.
            await frame();
            for (const change of window.__change) change(cells);
            await frame();
          } else for (const draw of window.__draw) draw(snapshot);
          if (++drawn % 2 === 0 && till - sent < 2000) await frame();
        }
        window.__now = due.from + till;
        await frame();
      },
      [ms, TICK_MS]
    );
  for (const [k, ms] of AT.entries()) {
    await goTo(ms);
    for (const cam of CAMS) {
      const [x, z, d, yawDeg, pitchDeg, focusDepthM] = CAMERAS[cam];
      await page.evaluate(
        async ([x, z, d, to, frames]) => {
          window.__perspectiveCamera(x, z, d, to);
          for (let i = 0; i < frames; i++) await new Promise((done) => requestAnimationFrame(done));
        },
        [x, z, d, { yawDeg, pitchDeg, focusDepthM }, CLIP && CAMS.length === 1 && k > 0 ? 1 : 3]
      );
      await page.screenshot({
        path: join(
          process.env.OUT_DIR,
          `${cam}-${CLIP ? String(k).padStart(3, '0') : ms / 1000}.jpg`
        ),
        type: 'jpeg',
        quality: 92,
      });
    }
  }
  const { stonesFalling, dustPuffs, graphicsQuality } = await page.evaluate(() =>
    window.__perspectiveProbe()
  );
  console.log(JSON.stringify({ stonesFalling, dustPuffs, drawn: graphicsQuality.drawn }));
};
