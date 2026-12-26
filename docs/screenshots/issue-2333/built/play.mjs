/**
 * A navy's twenty hulls, every one silent by the player's own key, as a match shows them (#2333).
 *
 *   git apply docs/screenshots/issue-2333/staging.patch
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2333/built/play.mjs <navy> <out-dir> [play|pass]
 *
 * `play` is Home, Close and Survey with the HUD on, at tools/render-stack/capture.mjs's distances. `pass` is
 * STILLS stills (48) of the camera passing the Knights' Responsory from 18 degrees and 250 m, the nearest a
 * player gets, over the bearing its bow lamps burned from. `MODELS=<revision>` draws the models of that
 * revision (../staged.mjs), and `QUALITY=low` draws at Low.
 */
import { mkdirSync } from 'node:fs';
import { NAVY, open } from '../../issue-2258/match.mjs';
import { hullsOf, hush, standIns } from '../staged.mjs';

const [navy, OUT, set = 'play'] = process.argv.slice(2);
if (!OUT || !NAVY[navy] || !['play', 'pass'].includes(set))
  throw new Error('usage: play.mjs <navy> <out-dir> [play|pass]');
mkdirSync(OUT, { recursive: true });
const { prepare, said } = standIns(navy);
const match = await open(navy, {
  quality: process.env.QUALITY ?? 'high',
  viewport: set === 'play' ? { width: 1920, height: 1080 } : { width: 1280, height: 720 },
  prepare,
});
const { page, aim, settled, shoot } = match;
await match.models(8);
await aim(1200, 2500, 9000, 0, 55, null);
await page.waitForTimeout(1500);
await match.models(8);
if (said()) console.log(said());
await hush(match);

if (set === 'play') {
  // The middle of the twenty berths the staging stands the hulls on.
  for (const [name, off, pitch] of [
    ['home', 6000, 55],
    ['close', 1800, 55],
    ['survey', 18000, 88],
  ]) {
    await aim(1340, 2385, off, 0, pitch, null);
    await settled(8);
    await shoot(`${OUT}/${navy}-${name}.png`);
  }
} else {
  await match.showHud(false);
  const { xM, zM, depthM } = (await hullsOf(page)).get('Responsory');
  const stills = Number(process.env.STILLS ?? 48);
  for (let i = 0; i < stills; i++) {
    await aim(xM, zM, 250, -20 + (60 * i) / (stills - 1), 18, depthM);
    await settled(i === 0 ? 8 : 3);
    await shoot(`${OUT}/pass-${String(i).padStart(3, '0')}.png`);
  }
}
await match.close();
