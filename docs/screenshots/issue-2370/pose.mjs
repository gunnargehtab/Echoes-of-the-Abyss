// #2370's camera evidence (docs/free-camera.md §4): one scripted hand on Ventfront
// Divide, the camera's pose read on every frame it draws. A run-game steps module:
//
//   node .claude/skills/run-game/scripts/drive.mjs --out <dir> \
//     --url 'http://localhost:5173/?map=ventfront-divide' \
//     --steps docs/screenshots/issue-2370/pose.mjs
//
// It runs unchanged on the commit before, where a right drag orders: there the
// orbit is Shift + middle drag, and a double-click selects without following.
// Drags and double-clicks are dispatched in the page at a hand's pace, 16 ms a
// move: a software-rendered frame can take a second, and Playwright's own moves
// would arrive a frame apart. The camera steps at most 0.1 s a frame, so its motion
// runs slow against the clock here. Read the shape, not the speed.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const VIEW = { x: 720, y: 330 };
const round = (value, places = 2) => Number(value.toFixed(places));

export default async ({ page, shot }) => {
  await page.waitForFunction(
    () =>
      (window.__perspectiveProbe?.().modelBacked ?? 0) > 0 &&
      window.__perspectiveLamps?.().units.some((unit) => unit.screen !== null),
    null,
    { timeout: 120000 }
  );
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    const steps = (window.__poseSteps = []);
    window.__poseMark = (mark) => steps.push({ mark, rows: [] });
    const loop = () => {
      const probe = window.__perspectiveProbe();
      const followed = probe.feel?.following[0];
      const hull = window.__perspectiveLamps().units.find((unit) => unit.id === window.__poseHull);
      steps.at(-1)?.rows.push({
        yawDeg: probe.yawDeg,
        pitchDeg: probe.pitchDeg,
        distance: probe.distance,
        focus: probe.focus,
        eye: probe.eye,
        following: followed ?? null,
        goal: probe.feel?.goal ?? null,
        gliding: probe.feel?.gliding ?? false,
        hull: hull === undefined ? null : { xM: hull.xM, zM: hull.zM, depthM: hull.depthM },
      });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    // button 0, 1 or 2; `path` the pointer's places, `clicks` instead of a drag.
    window.__poseGesture = ({ button, path, shift = false, holdMs = 0, clicks = 0 }) => {
      const canvas = document.querySelector('.game-host canvas');
      const mask = [1, 4, 2][button];
      const fire = (type, at, buttons) =>
        canvas.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            pointerType: 'mouse',
            isPrimary: true,
            button: type === 'pointermove' ? -1 : button,
            buttons,
            shiftKey: shift,
            clientX: at.x,
            clientY: at.y,
          })
        );
      const wait = (ms) => {
        const until = performance.now() + ms;
        while (performance.now() < until);
      };
      if (clicks > 0) {
        for (let i = 0; i < clicks; i++) {
          if (i > 0) wait(90);
          fire('pointerdown', path[0], mask);
          fire('pointerup', path[0], 0);
        }
        return;
      }
      fire('pointerdown', path[0], mask);
      for (const at of path.slice(1)) {
        wait(16);
        fire('pointermove', at, mask);
      }
      wait(holdMs);
      fire('pointerup', path.at(-1), 0);
    };
  });
  const eased = await page.evaluate(() => (window.__perspectiveProbe().feel ?? null) !== null);
  const mark = (label) => page.evaluate((text) => window.__poseMark(text), label);
  const hold = (ms) => page.waitForTimeout(ms);
  const gesture = (spec) => page.evaluate((g) => window.__poseGesture(g), spec);
  const drag = (dx, dy, steps, from = VIEW) =>
    Array.from({ length: steps + 1 }, (_, i) => ({ x: from.x + dx * i, y: from.y + dy * i }));
  const orbit = (path, holdMs = 0) =>
    gesture(eased ? { button: 2, path, holdMs } : { button: 1, shift: true, path, holdMs });
  const camera = (x, z, d) =>
    page.evaluate(([x, z, d]) => window.__perspectiveCamera(x, z, d), [x, z, d]);

  const dir = dirname(await shot('opening'));

  await mark('look up: a 120 px flick from the opening frame');
  await orbit(drag(0, -15, 8));
  await hold(20000);
  await shot('flick-up');
  await mark('look up: 56 px back, held still');
  await orbit(drag(0, 14, 4), 250);
  await hold(4000);

  await mark('orbit: 144 px across, let go moving');
  await orbit(drag(18, 0, 8));
  await hold(20000);
  await mark('home: from the turned view');
  await page.keyboard.press('Home');
  await hold(9000);

  await mark('wheel: three notches in');
  await page.mouse.move(VIEW.x, VIEW.y);
  for (let i = 0; i < 3; i++) {
    await page.mouse.wheel(0, -100);
    await hold(30);
  }
  await hold(6000);
  for (const still of [false, true]) {
    await mark(still ? 'pan: held still, then let go' : 'pan: 192 px, let go moving');
    await gesture({
      button: 1,
      path: drag(24, 0, 8, { x: VIEW.x - 120, y: VIEW.y }),
      holdMs: still ? 250 : 0,
    });
    await hold(still ? 5000 : 20000);
  }

  // A hull brought on screen first, double-clicked, and sent off along the ground.
  await mark(null);
  const own = await page.evaluate(() => {
    const units = window.__perspectiveLamps().units;
    const unit =
      units.find((u) => u.name === 'Light Scout') ??
      units.find((u) => u.name === 'Corvette') ??
      units[0];
    window.__poseHull = unit.id;
    return { id: unit.id, name: unit.name, xM: unit.xM, zM: unit.zM };
  });
  await camera(own.xM + 120, own.zM + 120, 1400);
  await hold(3000);
  const at = await page.evaluate((id) => {
    const { screen } = window.__perspectiveLamps().units.find((unit) => unit.id === id);
    return (
      screen && {
        x: Math.round((screen.x0 + screen.x1) / 2),
        y: Math.round((screen.y0 + screen.y1) / 2),
      }
    );
  }, own.id);
  await mark(`follow: double-click the ${own.name}`);
  await gesture({ button: 0, path: [at], clicks: 2 });
  await hold(8000);
  await shot('following');
  await mark('follow: the hull sent off');
  await page.mouse.click(VIEW.x + 330, VIEW.y - 150, { button: 'right' });
  await hold(25000);
  await shot('following-moved');

  const steps = await page.evaluate(() => window.__poseSteps);
  const marked = steps.filter((step) => step.mark !== null);
  const out = {
    url: page.url(),
    eased,
    hull: { ...own, clickedAt: at },
    summary: marked.map(summarise),
  };
  writeFileSync(join(dir, 'readings.json'), `${JSON.stringify(out, null, 1)}\n`);
  writeFileSync(join(dir, 'rows.json'), JSON.stringify(steps));
  console.log(JSON.stringify(out.summary, null, 1));
};

/** One marked step: what moved, how far, and the largest share of it in one frame. */
export function summarise({ mark, rows }) {
  const first = rows[0];
  const last = rows.at(-1);
  if (first === undefined) return { mark, frames: 0 };
  const share = (moves) => {
    const total = moves.reduce((sum, move) => sum + move, 0);
    return total === 0 ? null : round(Math.max(...moves) / total);
  };
  const moves = (read, wrap = (delta) => delta) =>
    rows.slice(1).map((row, i) => Math.abs(wrap(read(row) - read(rows[i]))));
  // A turn runs on past 180 degrees, so it is summed a frame at a time.
  const turns = moves(
    (row) => row.yawDeg,
    (delta) => ((((delta + 180) % 360) + 360) % 360) - 180
  );
  const planM = (a, b) => Math.hypot(a.xM - b.xM, a.zM - b.zM);
  const pathM = rows.slice(1).reduce((sum, row, i) => sum + planM(row.focus, rows[i].focus), 0);
  const held = rows.filter((row) => row.following !== null && !row.gliding);
  const hullM = rows
    .slice(1)
    .reduce(
      (sum, row, i) => sum + (row.hull && rows[i].hull ? planM(row.hull, rows[i].hull) : 0),
      0
    );
  return {
    mark,
    frames: rows.length,
    distanceM: [first.distance, last.distance],
    turnedDeg: Math.round(turns.reduce((sum, turn) => sum + turn, 0)),
    pitchDeg: [round(first.pitchDeg, 1), round(last.pitchDeg, 1)],
    largestFrame: {
      distance: share(moves((row) => row.distance)),
      turn: share(turns),
      pitch: share(moves((row) => row.pitchDeg)),
    },
    focusPathM: Math.round(pathM),
    // How far out the eye really stands, against the dolly it was asked for: read off
    // the plan, so it holds for a focus on the seabed, whose depth the probe leaves out.
    eyeOutM: Math.round(planM(last.eye, last.focus) / Math.cos((last.pitchDeg * Math.PI) / 180)),
    following: last.following !== null,
    hullMovedM: Math.round(hullM),
    hullDepthM: last.hull === null ? null : Math.round(last.hull.depthM),
    // How far the focus sat from the hull as it was drawn, once the glide had landed.
    followGapM:
      held.length === 0
        ? null
        : round(
            Math.max(
              ...held.map((row) => Math.hypot(row.focus.xM - row.goal.x, row.focus.zM - row.goal.z))
            )
          ),
  };
}
