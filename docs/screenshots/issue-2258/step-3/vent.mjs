/**
 * The Directorate's Vent Tap alone, in a live match (#2258, step 3).
 *
 *   git apply docs/screenshots/issue-2258/staging.patch
 *   STAGE=yards .claude/skills/run-game/scripts/dev.sh start
 *   HEADED=1 CHANNEL=msedge node docs/screenshots/issue-2258/step-3/vent.mjs <set[,set]> <out-dir>
 *
 * | Set   | What it takes |
 * | ----- | --- |
 * | still | From 50 and from 18 degrees at 960 x 540, as frames.mjs' `eight` and `side` |
 * | play  | Home, Close and Survey with the HUD at 1920 x 1080 |
 * | clip  | STILLS numbered stills (90) of the camera swinging past it, from high to low |
 *
 * `QUALITY=low` draws at Low, and `PALETTE` names a colour-vision palette. Each set opens a match of its
 * own.
 */
import { mkdirSync } from 'node:fs';
import { open, yardsOf } from '../match.mjs';

const [asked, OUT] = process.argv.slice(2);
const SETS = ['still', 'play', 'clip'];
if (!OUT || asked.split(',').some((set) => !SETS.includes(set)))
  throw new Error(`usage: vent.mjs <${SETS.join('|')}>[,...] <out-dir>`);
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'high';
const look = process.env.PALETTE ? `${quality}-${process.env.PALETTE}` : quality;
const [LARGE, SMALL] = [
  { width: 1920, height: 1080 },
  { width: 960, height: 540 },
];
const { x, z, depth, off } = yardsOf('directorate').VentTap;
for (const set of asked.split(',')) {
  const m = await open('directorate', { quality, viewport: set === 'play' ? LARGE : SMALL });
  await m.models(8);
  await m.aim(1400, 2400, 9000, 0, 55, null);
  await m.page.waitForTimeout(1500);
  await m.models(8);
  await m.showHud(set === 'play');
  if (set === 'still')
    for (const [what, pitch] of [
      ['eight', 50],
      ['side', 18],
    ]) {
      await m.aim(x, z, off, 0, pitch, depth);
      await m.settled(5);
      await m.shoot(`${OUT}/${look}-${what}.png`);
    }
  if (set === 'play')
    for (const [what, away, pitch] of [
      ['home', 6000, 55],
      ['close', 1800, 55],
      ['survey', 18000, 88],
    ]) {
      await m.aim(x, z, away, 0, pitch, null);
      await m.settled(5);
      await m.shoot(`${OUT}/${look}-${what}.png`);
    }
  if (set === 'clip') {
    const stills = Number(process.env.STILLS ?? 90);
    for (let i = 0; i < stills; i++) {
      const t = i / (stills - 1);
      const ease = t * t * (3 - 2 * t);
      await m.aim(x, z, off + 60 - 60 * ease, -40 + 80 * ease, 52 - 34 * ease, depth);
      await m.settled(i === 0 ? 12 : 1);
      await m.shoot(`${OUT}/clip-${String(i).padStart(3, '0')}.png`);
    }
  }
  const { drawCalls, triangles } = await m.page.evaluate(() => window.__perspectiveProbe());
  console.log(`${look} ${set}: the last frame drew ${drawCalls} calls, ${triangles} triangles`);
  await m.close();
}
