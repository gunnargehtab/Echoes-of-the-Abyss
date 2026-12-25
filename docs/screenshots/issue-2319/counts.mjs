/**
 * #2319's counts, as a run-game `--steps` module: the most calls a frame draws at Low, of ten at each
 * of `capture.mjs`'s four cameras, and what stood in that frame. Written to counts.json.
 *
 *   git apply docs/screenshots/issue-2319/staging.patch      # on a branch that is never pushed
 *   STAGE=base .claude/skills/run-game/scripts/dev.sh start  # fleet, base or met: the patch says what
 *   SETTINGS_JSON='{"graphicsQuality":"low"}' node .claude/skills/run-game/scripts/drive.mjs \
 *     --faction 0 --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2319/counts.mjs
 *
 * Ten frames and not one, since a track, a wake and a gun's flash come and go. AT_WORK=1 counts only
 * frames with a Harvester dredging, whose silt and sparks are a call each. Calls and triangles are the
 * same on any rasteriser (issue-1079), so it reads no time. Start the servers again after two matches:
 * they hold an address to two, and a dropped seat for 90 s.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const CAMERAS = [
  ['home', 6000, 55],
  ['close', 1800, 55],
  ['low', 3500, 12],
  ['survey', 18000, 88],
];

const atWork = process.env.AT_WORK === '1';

export default async ({ page, shot }) => {
  // Every own entity on its model and not its loading sprite, which is two calls of its own.
  await page.waitForFunction(
    () => {
      const p = window.__perspectiveProbe?.();
      const all = p !== undefined && p.modelBacked > 0 && p.modelBacked === p.units + p.structures;
      return all && !p.programHold.holding && p.graphicsQuality.drawn === 'low';
    },
    null,
    { timeout: 180000 }
  );
  const centre = await page.evaluate(() => window.__perspectiveProbe().ownCentre);
  const readings = [];
  let dir;
  for (const [name, distance, pitchDeg] of CAMERAS) {
    const reading = await page.evaluate(
      async ({ centre, distance, pitchDeg, name, atWork }) => {
        const aim = { yawDeg: 0, pitchDeg, focusDepthM: null };
        window.__perspectiveCamera(centre.x, centre.z, distance, aim);
        window.__perspectiveStation(name);
        let [most, frames, last] = [null, 0, -1];
        while (frames < 10) {
          await new Promise((next) => requestAnimationFrame(next));
          const p = window.__perspectiveProbe();
          // The view's first two frames bring in what it had not drawn.
          if (p.stationFrames === last || p.stationFrames < 3 || p.programHold.holding) continue;
          if (atWork && (p.plumeMotes === 0 || p.sparks === 0)) continue;
          [last, frames] = [p.stationFrames, frames + 1];
          if (most === null || p.drawCalls > most.drawCalls) most = p;
        }
        const { drawCalls, triangles, modelMeshes, units, structures, tracks } = most;
        return { drawCalls, triangles, modelMeshes, units, structures, tracks };
      },
      { centre, distance, pitchDeg, name, atWork }
    );
    console.log(name, JSON.stringify(reading));
    readings.push({ name, ...reading });
    if (name === 'close') dir = dirname(await shot(name));
  }
  writeFileSync(join(dir, 'counts.json'), `${JSON.stringify(readings, null, 2)}\n`);
};
