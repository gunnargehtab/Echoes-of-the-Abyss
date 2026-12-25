/**
 * The water behind a map at High (#2361), in a live match.
 *
 *   npm run dev
 *   HEADED=1 CHANNEL=msedge node docs/screenshots/issue-2361/water.mjs <set> <out-dir>
 *
 * | Set    | What it takes |
 * | ------ | --- |
 * | divide | The Ventfront Divide over its west edge, vents between two beds of kelp, 1920 x 1080 |
 * | crater | The crater study at its own cameras, 1920 x 1080 |
 * | clip   | STILLS stills (120) at 1280 x 720: in over that edge, down to the horizon and under the Lid |
 *
 * Home, Close and Survey stand with the HUD on, the low cameras with it off. `QUALITY=low` draws at Low.
 * The server runs two matches a connection and keeps a closed page's seat for its grace time, so a third
 * drive in a row wants a fresh server.
 */
import { mkdirSync } from 'node:fs';
import { open } from '../issue-2258/match.mjs';

/**
 * Name, x, z, how far off, yaw, pitch, the HUD, and the focus's depth where it is not the seabed's.
 * A shipped map's view goes no lower than 10 degrees. The study's does.
 */
const CAMERAS = {
  divide: [
    ['home', 600, 4000, 2600, -90, 55, true],
    ['close', 300, 4000, 1800, -90, 55, true],
    ['survey', 4000, 4000, 18000, 0, 88, true],
    ['in', 1000, 4000, 3500, -90, 12, false],
    ['near', 1000, 4000, 1500, -90, 12, false],
    ['kelp', 900, 2400, 1000, -90, 12, false],
    ['under', 1100, 2600, 380, -150, 10, false],
  ],
  crater: [
    ['home', 709, 1710, 1200, -34, 15, true, 300],
    ['close', 542, 1958, 420, -60, 2, true, 300],
    ['survey', 2000, 2000, 10000, 0, 88, true],
    ['low', 2000, 2000, 1600, 0, 12, false, 850],
  ],
};
const [SET, OUT] = process.argv.slice(2);
if (!OUT || !(SET in CAMERAS || SET === 'clip'))
  throw new Error('usage: water.mjs <divide|crater|clip> <out-dir>');
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'high';
const clip = SET === 'clip';
const m = await open(SET === 'crater' ? null : 'knights', {
  quality,
  viewport: clip ? { width: 1280, height: 720 } : { width: 1920, height: 1080 },
  ...(SET === 'crater' ? { game: 'study=free-water' } : {}),
});
/** Until the frame is drawn at the quality asked and no program is still compiling. */
const ready = () =>
  m.page.waitForFunction(
    (asked) => {
      const p = window.__perspectiveProbe?.();
      return p && p.modelBacked > 0 && !p.programHold.holding && p.graphicsQuality.drawn === asked;
    },
    quality,
    { timeout: 120000 }
  );
await ready();
await (SET === 'crater'
  ? m.page.waitForFunction(() => window.__perspectiveProbe().props > 0)
  : m.aim(4000, 4000, 9000, 0, 55, null));
await m.page.waitForTimeout(2500);
await ready();
for (const [name, x, z, away, yaw, pitch, hud, depth] of CAMERAS[SET] ?? []) {
  await m.showHud(hud);
  await m.aim(x, z, away, yaw, pitch, depth ?? null);
  await m.settled(5);
  await m.shoot(`${OUT}/${SET}-${quality}-${name}.png`);
  const { eye } = await m.page.evaluate(() => window.__perspectiveProbe());
  console.log(`${SET} ${name}: the eye at ${JSON.stringify(eye)}`);
}
if (clip) {
  await m.showHud(false);
  const stills = Number(process.env.STILLS ?? 120);
  const ease = (from, to, t) => {
    const s = Math.min(1, Math.max(0, (t - from) / (to - from)));
    return s * s * (3 - 2 * s);
  };
  for (let i = 0; i < stills; i++) {
    // Tilt to the `in` camera, hold there, then dive toward the `under` one.
    const t = i / (stills - 1);
    const [tilt, dive] = [ease(0, 0.35, t), ease(0.45, 1, t)];
    const [away, pitch] = [3500 * (380 / 3500) ** dive, 48 - 36 * tilt - 4 * dive];
    // The eye sinks from 700 m over the Lid to 315 m under it. The view stays at 10 degrees where the
    // dive asks for less, which leaves the eye up to 60 m higher than asked. Depth is drawn at 0.22.
    const focus =
      dive === 0 ? 2607 : 1075 * dive - 700 + (away * Math.sin((pitch * Math.PI) / 180)) / 0.22;
    await m.aim(1000 + 100 * dive, 4000 - 1400 * dive, away, -90 - 60 * dive, pitch, focus);
    await m.page.evaluate(
      () =>
        new Promise((ok) => {
          const step = (left) => (left === 0 ? ok() : requestAnimationFrame(() => step(left - 1)));
          step(3); // before a new view's light has settled
        })
    );
    if (i === 0) await m.settled(5);
    await m.shoot(`${OUT}/clip-${String(i).padStart(3, '0')}.png`);
  }
}
await m.close();
