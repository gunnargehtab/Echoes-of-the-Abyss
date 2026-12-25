/**
 * #2258's frames: a navy's yards beside its ships, in a live match.
 *
 *   git apply docs/screenshots/issue-2258/staging.patch
 *   STAGE=beside .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2258/frames.mjs <knights|directorate> <set[,set]> <out-dir>
 *
 * | Set    | STAGE  | What it takes |
 * | ------ | ------ | --- |
 * | near   | beside | The target's camera, and the same place side-on from 18 degrees |
 * | play   | beside | Home, Close and Survey, with the HUD |
 * | clip   | beside | STILLS numbered stills (36) of the camera passing both yards |
 * | eight  | yards  | Each of the eight yards from 50 degrees, one a frame |
 * | side   | yards  | The same eight from 18 degrees |
 *
 * `QUALITY=low` draws at Low, and `PALETTE` names a colour-vision palette (deuteranopia, protanopia or
 * tritanopia). Start the servers again between two runs, so each gets a match of its own.
 */
import { mkdirSync } from 'node:fs';
import { open, yardsOf } from './match.mjs';

const [navy, asked, OUT] = process.argv.slice(2);
const SETS = ['near', 'play', 'clip', 'eight', 'side'];
const sets = (asked ?? '').split(',');
if (!OUT || sets.some((set) => !SETS.includes(set)))
  throw new Error(`usage: frames.mjs <knights|directorate> <${SETS.join('|')}>[,...] <out-dir>`);
mkdirSync(OUT, { recursive: true });
const quality = process.env.QUALITY ?? 'high';
const look = process.env.PALETTE ? `${quality}-${process.env.PALETTE}` : quality;
const LARGE = { width: 1920, height: 1080 };
const SMALL = { width: 960, height: 540 };
const wide = sets.some((set) => set === 'eight' || set === 'side');
const match = await open(navy, {
  quality,
  viewport: sets[0] === 'near' || sets[0] === 'play' ? LARGE : SMALL,
});
const { page, aim, settled, shoot, showHud } = match;
const name = (what) => `${OUT}/${navy}-${look}-${what}.png`;
await match.models(wide ? 8 : 2);
// A ship decodes once it is near enough to draw, so the whole base is looked at first.
await aim(...(wide ? [1400, 2400, 9000] : [1425, 1290, 6000]), 0, 55, null);
await page.waitForTimeout(1500);
await match.models(wide ? 8 : 2);

for (const set of sets) {
  await showHud(set === 'play');
  if (set === 'near' || set === 'play') await page.setViewportSize(LARGE);
  else await page.setViewportSize(SMALL);
  if (set === 'near') {
    for (const [what, pitch] of [
      ['near', 55],
      ['side', 18],
    ]) {
      await aim(1425, 1290, 900, 0, pitch, 300);
      await settled(5);
      await shoot(name(what));
    }
  }
  if (set === 'play') {
    for (const [what, x, z, off, pitch] of [
      ['home', 1300, 1400, 6000, 55],
      ['close', 1400, 1340, 1800, 55],
      ['survey', 1300, 1400, 18000, 88],
    ]) {
      await aim(x, z, off, 0, pitch, null);
      await settled(5);
      await shoot(name(what));
    }
  }
  if (set === 'eight' || set === 'side') {
    for (const [yard, { x, z, depth, off }] of Object.entries(yardsOf(navy))) {
      await aim(x, z, off, 0, set === 'eight' ? 50 : 18, depth);
      await settled(5);
      await shoot(name(`${set}-${yard}`));
    }
  }
  if (set === 'clip') {
    const stills = Number(process.env.STILLS ?? 36);
    for (let i = 0; i < stills; i++) {
      const t = i / (stills - 1);
      const ease = t * t * (3 - 2 * t);
      await aim(1330 + 140 * ease, 1230, 820 - 120 * ease, -34 + 68 * ease, 46 - 24 * ease, 300);
      await settled(i === 0 ? 12 : 1);
      await shoot(`${OUT}/${navy}-clip-${String(i).padStart(3, '0')}.png`);
    }
  }
  const { drawCalls, triangles } = await page.evaluate(() => window.__perspectiveProbe());
  console.log(`${set}: taken; the last frame drew ${drawCalls} calls, ${triangles} triangles`);
}
await match.close();
