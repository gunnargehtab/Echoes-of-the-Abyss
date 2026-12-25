/**
 * What still burns white on a navy's yards with every lamp out (#2258).
 *
 *   git apply docs/screenshots/issue-2258/staging.patch
 *   STAGE=yards .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2258/lamps-out.mjs <knights|directorate> <out-dir> [Yard,Yard]
 *
 * The staging's `?dark` puts out every lamp and beam and dulls the lamps' own glass; `GLASS=1` leaves
 * the glass as its file has it, its light still out. Each yard is turned right round at High, in steps
 * of STEP degrees (10) at each pitch in PITCH (18), and the pixels over luma 200 of 255 are counted in a
 * 480 x 270 frame. A view burns at 12 pixels or more. One that does is counted twice again and the least
 * of the three stands, since the first frames after a jump can run bright. The first view of each yard is
 * kept, and its worst: a count of none is only as good as a frame that shows the yard.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { open, yardsOf } from './match.mjs';

const { decodeRgb } = await import(pathToFileURL(resolve('tools/hull-models/png.mjs')).href);
const [navy, OUT, only] = process.argv.slice(2);
if (!OUT) throw new Error('usage: lamps-out.mjs <knights|directorate> <out-dir> [Yard,Yard]');
mkdirSync(OUT, { recursive: true });
const [BRIGHT, BURNS] = [200, 12];
const PITCHES = (process.env.PITCH ?? '18').split(',').map(Number);
const STEP = Number(process.env.STEP ?? 10);
const YAWS = Array.from({ length: Math.ceil(360 / STEP) }, (_, i) => i * STEP);

const match = await open(navy, {
  search: `&dark${process.env.GLASS ? '=glass' : ''}`,
  viewport: { width: 960, height: 540 },
});
const { page, aim, settled, shoot } = match;
await match.models(8);
await aim(1400, 2400, 9000, 0, 55, null);
await page.waitForTimeout(1500);
await match.models(8);
await match.showHud(false);
await page.setViewportSize({ width: 480, height: 270 });

const count = async () => {
  const png = await shoot();
  const { pixels } = decodeRgb(png);
  let bright = 0;
  for (let i = 0; i < pixels.length; i += 3)
    if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] > BRIGHT) bright++;
  return { png, bright };
};
for (const [yard, { x, z, depth, round }] of Object.entries(yardsOf(navy))) {
  if (only && !only.split(',').includes(yard)) continue;
  let [burn, sum, worst, where, first] = [0, 0, 0, '', true];
  for (const pitch of PITCHES)
    for (const yaw of YAWS) {
      await aim(x, z, round, yaw, pitch, depth);
      await settled(first ? 16 : 3);
      let { png, bright } = await count();
      if (first) writeFileSync(`${OUT}/${navy}-${yard}-first.png`, png);
      first = false;
      for (let again = 0; again < 2 && bright >= BURNS; again++) {
        await settled(3);
        const next = await count();
        if (next.bright < bright) ({ png, bright } = next);
      }
      if (bright >= BURNS) burn++;
      sum += bright;
      if (bright > worst) {
        [worst, where] = [bright, ` at ${pitch}° yaw ${yaw}`];
        writeFileSync(`${OUT}/${navy}-${yard}-worst.png`, png);
      }
    }
  const views = YAWS.length * PITCHES.length;
  console.log(
    `${navy} ${yard}: ${burn} of ${views} burn, worst ${worst} px${where}, ${sum} px in all`
  );
}
await match.close();
