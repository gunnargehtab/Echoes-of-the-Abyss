/**
 * The wall under a map's edge, in a live match on the Ventfront Divide (#2374).
 *
 *   git apply docs/screenshots/issue-2374/mockup.patch
 *   npm run dev
 *   node docs/screenshots/issue-2374/wall.mjs <today|low|water|built> <out-dir> [camera,camera|clip]
 *
 * `today` is the wall as it ships, `low` is option 1, where High shows Low's wall, and `water` option 2,
 * where the wall is drawn as open water. `QUALITY=low` draws at Low, where the patch changes nothing.
 * `built` is the tree as it stands, with no patch: `ECHOES_URL` names the client of the tree it films.
 * `HEADED=1 CHANNEL=msedge` draws on a desktop's GPU. The cameras are #2361's own over the Divide's west
 * edge, two over its south edge, which a player whose view is not turned looks at the wall from, and Survey,
 * from which no wall shows. `clip` is STILLS stills (72) at 1280 x 720 of the camera backing out over the west
 * edge and coming down.
 */
import { mkdirSync } from 'node:fs';
import { open } from '../issue-2258/match.mjs';

/** Name, x, z, how far off, yaw, pitch, and the HUD. */
const CAMERAS = [
  ['home', 600, 4000, 2600, -90, 55, true],
  ['close', 300, 4000, 1800, -90, 55, true],
  ['south', 1400, 7500, 2600, 0, 55, true],
  ['south-close', 1400, 7750, 1800, 0, 55, true],
  ['in', 1000, 4000, 3500, -90, 12, false],
  ['survey', 4000, 4000, 18000, 0, 88, true],
];
const [WALL, OUT, only] = process.argv.slice(2);
if (!OUT || !['today', 'low', 'water', 'built'].includes(WALL))
  throw new Error('usage: wall.mjs <today|low|water|built> <out-dir> [camera,camera|clip]');
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'high';
const m = await open('knights', {
  quality,
  search: ['low', 'water'].includes(WALL) ? `&wall=${WALL}` : '',
  viewport: only === 'clip' ? { width: 1280, height: 720 } : { width: 1920, height: 1080 },
});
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
await m.aim(4000, 4000, 9000, 0, 55, null);
await m.page.waitForTimeout(2500);
await ready();
if (only === 'clip') {
  await m.showHud(false);
  const stills = Number(process.env.STILLS ?? 72);
  for (let i = 0; i < stills; i++) {
    const t = i / (stills - 1);
    const s = t * t * (3 - 2 * t);
    await m.aim(1600 - 900 * s, 4000, 1800 + 1700 * s, -90, 55 - 43 * s, null);
    await m.settled(i === 0 ? 8 : 3);
    await m.shoot(`${OUT}/clip-${String(i).padStart(3, '0')}.png`);
  }
}
for (const [name, x, z, away, yaw, pitch, hud] of CAMERAS) {
  if (only && !only.split(',').includes(name)) continue;
  await m.showHud(hud);
  await m.aim(x, z, away, yaw, pitch, null);
  await m.settled(5);
  await m.shoot(`${OUT}/${name}-${quality === 'low' ? 'low-quality' : WALL}.png`);
}
await m.close();
