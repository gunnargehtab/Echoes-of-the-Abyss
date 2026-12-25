/**
 * The water past a map's edge at High (#2267), in a live match on the Ventfront Divide.
 *
 *   npm run dev
 *   HEADED=1 CHANNEL=msedge node docs/screenshots/issue-2267/gpu/water.mjs <out-dir>
 *
 * | Frame  | Camera |
 * | ------ | --- |
 * | survey | 18 km over the map's middle, from 88 degrees: both edges and the water beside them |
 * | west   | The west edge, vents between two beds of kelp, from 7 km and 88 degrees |
 * | out    | Out over that edge, from 3.5 km and 12 degrees |
 * | in     | In over the same edge, the camera outside the map |
 * | across | West over the map's middle, from 3.5 km and 12 degrees |
 * | home   | That edge at Home, 6 km from 55 degrees, with the HUD on |
 * | close  | The same at Close, 1.8 km |
 *
 * Every still is 1920 x 1080. `QUALITY=low` draws at Low. The server runs two matches a connection and
 * keeps a closed page's seat for its grace time, so a third drive in a row wants a fresh server.
 */
import { mkdirSync } from 'node:fs';
import { open } from '../../issue-2258/match.mjs';

const [OUT] = process.argv.slice(2);
if (!OUT) throw new Error('usage: water.mjs <out-dir>');
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'high';
const m = await open('knights', { quality, viewport: { width: 1920, height: 1080 } });
/** Until the frame is drawn at the quality asked and no program is still compiling. */
const ready = () =>
  m.page.waitForFunction(
    (asked) => {
      const p = window.__perspectiveProbe?.();
      return (
        p && p.modelBacked > 0 && !p.programHold.holding && p.graphicsQuality.drawn === asked
      );
    },
    quality,
    { timeout: 120000 }
  );
await ready();
await m.aim(4000, 4000, 9000, 0, 55, null);
await m.page.waitForTimeout(2500);
await ready();
for (const [name, x, z, away, yaw, pitch, hud] of [
  ['survey', 4000, 4000, 18000, 0, 88, false],
  ['west', 0, 4000, 7000, 0, 88, false],
  ['out', 1000, 4000, 3500, 90, 12, false],
  ['in', 1000, 4000, 3500, -90, 12, false],
  ['across', 4000, 4000, 3500, 90, 12, false],
  ['home', 400, 4000, 6000, 0, 55, true],
  ['close', 200, 4000, 1800, 0, 55, true],
]) {
  await m.showHud(hud);
  await m.aim(x, z, away, yaw, pitch, null);
  await m.settled(5);
  await m.shoot(`${OUT}/${quality}-${name}.png`);
}
const { drawCalls, triangles } = await m.page.evaluate(() => window.__perspectiveProbe());
console.log(`${quality}: the last frame drew ${drawCalls} calls, ${triangles} triangles`);
await m.close();
