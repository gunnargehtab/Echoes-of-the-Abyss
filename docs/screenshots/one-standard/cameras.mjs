/**
 * Five maps from held cameras, the world alone: one command against two trees gives a pair that
 * only the change between them can move.
 *
 *   REDUCED_MOTION=1 VIEW_W=960 VIEW_H=540 node .claude/skills/run-game/scripts/drive.mjs \
 *     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/one-standard/cameras.mjs
 *
 * The other four are `?map=kelp-labyrinth`, `?study=free-water`, `?mission=prologue-sorrowgate` and
 * `?mission=ledger-shift-change`. Read a pair with
 * `node tools/render-stack/framediff.mjs <main> <change> --floor=<main again> --area=frame --over=0`.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** A camera with no `x` stands over the player's own force; `home` is where the match opens. */
const SETS = {
  'map=ventfront-divide': [
    { name: 'home' },
    { name: 'survey', x: 2200, z: 2600, d: 4200, pitch: 55 },
    { name: 'roof', x: 2875, z: 4000, d: 1500, pitch: 38, yaw: 20, focus: 420 },
    { name: 'vent', x: 4250, z: 3250, d: 300, pitch: 12, yaw: 20, focus: 2460 },
  ],
  'map=kelp-labyrinth': [
    { name: 'home' },
    { name: 'corridor', x: 2750, z: 2900, d: 700, pitch: 12, yaw: 45, focus: 1500 },
    { name: 'oblique', x: 4000, z: 4300, d: 8200, pitch: 34, focus: 1800 },
  ],
  'study=free-water': [
    { name: 'home' },
    { name: 'close', d: 1800, pitch: 55 },
    { name: 'low', d: 3500, pitch: 12 },
    { name: 'survey', d: 18000, pitch: 88 },
  ],
  'mission=prologue-sorrowgate': [
    { name: 'home' },
    { name: 'court', x: 2500, z: 2100, d: 900, pitch: 25 },
    { name: 'roof', x: 1500, z: 1000, d: 1500, pitch: 38, yaw: 20 },
    { name: 'edge', x: 4900, z: 2000, d: 1500, pitch: 24, yaw: 60 },
  ],
  'mission=ledger-shift-change': [
    { name: 'home' },
    { name: 'oblique', x: 2000, z: 1500, d: 4590, pitch: 36 },
    { name: 'edge', x: 3900, z: 1500, d: 1300, pitch: 24, yaw: 60 },
  ],
};

export default async ({ page, shot }) => {
  const set = Object.entries(SETS).find(([query]) => page.url().includes(query))?.[1];
  if (set === undefined) throw new Error(`no cameras for ${page.url()}`);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 120_000 });
  await page.waitForTimeout(6000);
  await page.evaluate(() => window.__perspectiveParticles(false));
  await page.addStyleTag({
    content: '.game-under > *:not(.perspective-host) { visibility: hidden !important }',
  });
  const own = await page.evaluate(() => window.__perspectiveProbe().ownCentre);
  const readings = {};
  let file;
  for (const { name, x = own.x, z = own.z, d, pitch, yaw = 0, focus = null } of set) {
    if (d !== undefined) {
      await page.evaluate((args) => window.__perspectiveCamera(...args), [
        x,
        z,
        d,
        { yawDeg: yaw, pitchDeg: pitch, focusDepthM: focus },
      ]);
    }
    // Four frames at rest, with every program linked.
    await page.evaluate(() => window.__perspectiveStation('held'));
    await page.waitForFunction(
      () => {
        const { stationFrames, programHold } = window.__perspectiveProbe();
        return stationFrames >= 4 && !programHold.holding;
      },
      null,
      { timeout: 120_000, polling: 100 }
    );
    const { drawCalls, triangles, programs, passes } = await page.evaluate(() => window.__perspectiveProbe());
    readings[name] = { drawCalls, triangles, programs, passes };
    file = await shot(name);
  }
  writeFileSync(join(dirname(file), 'readings.json'), JSON.stringify(readings, null, 1));
};
