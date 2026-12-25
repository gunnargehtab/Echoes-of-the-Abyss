/**
 * The Sounding Spire among the yards from Home, Close and Survey, with the HUD on (#2258): is it still
 * easy to find without its shine?
 *
 *   git apply docs/screenshots/issue-2258/staging.patch
 *   STAGE=yards .claude/skills/run-game/scripts/dev.sh start
 *   HEADED=1 CHANNEL=msedge node docs/screenshots/issue-2258/step-1/gpu/spire.mjs <out-dir>
 *
 * It draws at Low unless `QUALITY=high`.
 */
import { mkdirSync } from 'node:fs';
import { open, yardsOf } from '../../match.mjs';
const OUT = process.argv[2];
if (!OUT) throw new Error('usage: spire.mjs <out-dir>');
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'low';
const m = await open('knights', { quality, viewport: { width: 1920, height: 1080 } });
await m.models(8);
await m.aim(1400, 2400, 9000, 0, 55, null);
await m.page.waitForTimeout(1500);
await m.models(8);
const { x, z } = yardsOf('knights').Own;
await m.showHud(true);
for (const [name, off, pitch] of [
  ['home', 6000, 55],
  ['close', 1800, 55],
  ['survey', 18000, 88],
]) {
  await m.aim(x, z, off, 0, pitch, null);
  await m.settled(5);
  await m.shoot(`${OUT}/${quality}-${name}.png`);
}
await m.close();
