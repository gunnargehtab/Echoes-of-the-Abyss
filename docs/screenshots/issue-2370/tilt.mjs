// #2370's four tilts (docs/free-camera.md §4, "Looking up"): one own hull sent out over
// deep water by the game's own clicks, then looked at from 10, 0, -20 and -60 degrees.
// A run-game steps module:
//
//   VIEW_W=1280 VIEW_H=720 node .claude/skills/run-game/scripts/drive.mjs --out <dir> \
//     --url 'http://localhost:5173/?map=ventfront-divide' \
//     --steps docs/screenshots/issue-2370/tilt.mjs
//
// `?mission=ledger-prospect` takes the placed mission's set. SETTINGS_JSON=
// '{"graphicsQuality":"low"}' takes Low. A frame shows the world alone.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Where the hull goes, and which way the camera turns there. */
const SETS = {
  'map=ventfront-divide': { hull: 'Caisson', x: 2350, z: 1150, depthM: 600, d: 260, yaw: 80 },
  'mission=ledger-prospect': { hull: 'Caisson', x: 3000, z: 1350, depthM: 700, d: 260, yaw: 20 },
};

export default async ({ page, shot }) => {
  const set = Object.entries(SETS).find(([query]) => page.url().includes(query))?.[1];
  if (set === undefined) throw new Error(`no hull to send at ${page.url()}`);
  await page.waitForFunction(
    () =>
      (window.__perspectiveProbe?.().modelBacked ?? 0) > 0 &&
      window.__perspectiveLamps?.().units.some((unit) => unit.screen !== null),
    null,
    { timeout: 120000 }
  );
  await page.waitForTimeout(3000);
  const camera = (x, z, d, aim) =>
    page.evaluate((args) => window.__perspectiveCamera(...args), [x, z, d, aim]);
  const units = () => page.evaluate(() => window.__perspectiveLamps().units);
  const settled = async (frames) => {
    await page.evaluate(() => window.__perspectiveStation('tilt'));
    await page.waitForFunction((n) => window.__perspectiveProbe().stationFrames >= n, frames, {
      timeout: 120000,
      polling: 60,
    });
  };
  const fleet = await units();
  const { id } = fleet.find((unit) => unit.name === set.hull) ?? fleet[0];
  const hull = async () => (await units()).find((unit) => unit.id === id);

  // Selected by a click, then sent by a right click on the plane of a raised focus.
  const from = await hull();
  await camera(from.xM, from.zM, 900, { yawDeg: 0, pitchDeg: 55, focusDepthM: from.depthM });
  await settled(4);
  const { screen } = await hull();
  await page.mouse.click((screen.x0 + screen.x1) / 2, (screen.y0 + screen.y1) / 2);
  await camera(set.x, set.z, 900, { yawDeg: 0, pitchDeg: 55, focusDepthM: set.depthM });
  await settled(4);
  const canvas = await page.locator('.game-host canvas').first().boundingBox();
  await page.mouse.click(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2, {
    button: 'right',
  });
  let at = await hull();
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(3000);
    const now = await hull();
    const moved = Math.hypot(now.xM - at.xM, now.zM - at.zM);
    at = now;
    if (moved < 1 && Math.hypot(at.xM - from.xM, at.zM - from.zM) > 100) break;
  }

  await page.evaluate(() => {
    document.querySelector('canvas').setAttribute('data-capture-world', '');
    const style = document.createElement('style');
    style.textContent =
      'body *{visibility:hidden!important}[data-capture-world]{visibility:visible!important}';
    document.head.append(style);
  });
  const readings = [];
  let dir;
  for (const pitchDeg of [10, 0, -20, -60]) {
    await camera(at.xM, at.zM, set.d, { yawDeg: set.yaw, pitchDeg, focusDepthM: at.depthM });
    await settled(4);
    dir = dirname(await shot(`tilt${pitchDeg}`));
    const probe = await page.evaluate(() => window.__perspectiveProbe());
    readings.push({
      asked: pitchDeg,
      drawn: probe.pitchDeg,
      eye: probe.eye,
      hull: { name: at.name, xM: at.xM, zM: at.zM, depthM: at.depthM },
      quality: probe.graphicsQuality?.drawn,
      drawCalls: probe.drawCalls,
      triangles: probe.triangles,
    });
  }
  writeFileSync(join(dir, 'readings.json'), `${JSON.stringify(readings, null, 1)}\n`);
  for (const reading of readings) console.log(JSON.stringify(reading));
};
