/**
 * Yards among their neighbours from Home, Close and Survey, with the HUD on (#2258): does what a yard's
 * own frame shows still show from where a player stands?
 *
 *   git apply docs/screenshots/issue-2258/staging.patch
 *   STAGE=yards .claude/skills/run-game/scripts/dev.sh start
 *   HEADED=1 CHANNEL=msedge node docs/screenshots/issue-2258/step-2/gpu/play.mjs \
 *     directorate Slipway,VentTap <out-dir>
 *
 * The names are `yardsOf`'s in match.mjs. It draws at Low unless `QUALITY=high`.
 */
import { mkdirSync } from 'node:fs';
import { open, yardsOf } from '../../match.mjs';

const [navy, asked, OUT] = process.argv.slice(2);
if (!OUT) throw new Error('usage: play.mjs <knights|directorate> <yard[,yard]> <out-dir>');
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'low';
const m = await open(navy, { quality, viewport: { width: 1920, height: 1080 } });
await m.models(8);
await m.aim(1400, 2400, 9000, 0, 55, null);
await m.page.waitForTimeout(1500);
await m.models(8);
await m.showHud(true);
for (const yard of asked.split(',')) {
  const { x, z } = yardsOf(navy)[yard];
  for (const [name, off, pitch] of [
    ['home', 6000, 55],
    ['close', 1800, 55],
    ['survey', 18000, 88],
  ]) {
    await m.aim(x, z, off, 0, pitch, null);
    await m.settled(5);
    await m.shoot(`${OUT}/${quality}-${yard}-${name}.png`);
  }
}
await m.close();
