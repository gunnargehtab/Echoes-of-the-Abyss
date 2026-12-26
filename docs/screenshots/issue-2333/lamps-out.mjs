/**
 * What a silent ship's lamps mirror from low, on every hull and yard of a navy (#2333).
 *
 *   git apply docs/screenshots/issue-2333/staging.patch
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2333/lamps-out.mjs <commune|knights|consortium> <out-dir> \
 *     [hulls|yards|all|Name,Name]
 *
 * The staging's `?dark=glass` puts out every lamp and beam and leaves each lamp the glass its file gives
 * it, so what is counted is a surface mirroring a light of the rig. Each model is turned right round at
 * High, in steps of STEP degrees (10) at each pitch in PITCH (18), and the pixels over luma 200 of 255
 * are counted in a 480 x 270 frame. Only a lit lamp should reach that. A view burns at 12 pixels or more.
 * One that does is counted twice again and the least of the three stands, since the first frames after a
 * turn can run bright. This is issue-2296/lamps-out.mjs's count with GLASS=1, for any navy.
 *
 * `MODELS=<revision>` and `GLASS=0.9` count other models than the committed ones (staged.mjs): an old
 * revision's, or these with every lamp's glass at that roughness, a trial.
 *
 * `YAW=20,340` looks from those bearings alone. `OFF=250` turns a hull round from 250 m, the nearest a player
 * gets, in a frame as much larger, so that a pixel is as much of the hull: a flat lamp far from the middle
 * flashes at another bearing from there.
 *
 * Every view's count is written to <out-dir>/<navy>.json, and the first and the worst frame of each
 * model beside it: a count of none is only as good as a frame that shows the model.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { NAVY, open } from '../issue-2258/match.mjs';
import { hullsOf, standIns, yardsOf } from './staged.mjs';

const { decodeRgb } = await import(pathToFileURL(resolve('tools/hull-models/png.mjs')).href);
const [navy, OUT, asked = 'all'] = process.argv.slice(2);
if (!OUT || !NAVY[navy])
  throw new Error(
    'usage: lamps-out.mjs <commune|knights|consortium> <out-dir> [hulls|yards|Name,…]'
  );
mkdirSync(OUT, { recursive: true });
const [BRIGHT, BURNS] = [200, 12];
const PITCHES = (process.env.PITCH ?? '18').split(',').map(Number);
const STEP = Number(process.env.STEP ?? 10);
const YAWS = process.env.YAW
  ? process.env.YAW.split(',').map(Number)
  : Array.from({ length: Math.ceil(360 / STEP) }, (_, i) => i * STEP);
/** How far off a hull is turned round: 110 m, nearer than a player gets. */
const OFF = Number(process.env.OFF ?? 110);
const { prepare, said } = standIns(navy);

const match = await open(navy, {
  search: '&dark=glass',
  viewport: { width: 960, height: 540 },
  prepare,
});
const { page, aim, settled, shoot } = match;
await match.models(8);
await aim(1200, 2500, 9000, 0, 55, null);
await page.waitForTimeout(1500);
await match.models(8);
await match.showHud(false);
await page.setViewportSize({
  width: Math.round((480 * OFF) / 110),
  height: Math.round((270 * OFF) / 110),
});

const units = [...(await hullsOf(page)).values()];
if (said()) console.log(said());
const hulls = units.map(({ name, xM, zM, depthM }) => [name, xM, zM, depthM, OFF]);
const yards = Object.entries(yardsOf(navy)).map(([name, at]) => [name, ...at]);
const all = [...hulls, ...yards];
const wanted =
  { hulls, yards, all }[asked] ?? all.filter(([name]) => asked.split(',').includes(name));
if (!wanted.length) throw new Error(`none of ${all.map(([name]) => name).join(', ')} is ${asked}`);

const count = async () => {
  const png = await shoot();
  const { pixels } = decodeRgb(png);
  let bright = 0;
  for (let i = 0; i < pixels.length; i += 3)
    if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] > BRIGHT) bright++;
  return { png, bright };
};
const file = (name) => name.replaceAll(' ', '-');
const read = {};
for (const [name, ...at] of wanted) {
  // Some hulls wander a few metres while the others are counted.
  const now = (await hullsOf(page)).get(name);
  const [x, z, depth, off] = now ? [now.xM, now.zM, now.depthM, OFF] : at;
  read[name] = {};
  let [burn, sum, worst, where, first] = [0, 0, 0, '', true];
  for (const pitch of PITCHES)
    for (const yaw of YAWS) {
      await aim(x, z, off, yaw, pitch, depth);
      await settled(first ? 16 : 3);
      let { png, bright } = await count();
      if (first) writeFileSync(`${OUT}/${navy}-${file(name)}-first.png`, png);
      first = false;
      for (let again = 0; again < 2 && bright >= BURNS; again++) {
        await settled(3);
        const next = await count();
        if (next.bright < bright) ({ png, bright } = next);
      }
      read[name][`${pitch}/${yaw}`] = bright;
      if (bright >= BURNS) burn++;
      sum += bright;
      if (bright > worst) {
        [worst, where] = [bright, ` at ${pitch}° yaw ${yaw}`];
        writeFileSync(`${OUT}/${navy}-${file(name)}-worst.png`, png);
      }
    }
  const views = YAWS.length * PITCHES.length;
  console.log(
    `${navy} ${name}: ${burn} of ${views} burn, worst ${worst} px${where}, ${sum} px in all`
  );
  writeFileSync(`${OUT}/${navy}.json`, JSON.stringify(read));
}
await match.close();
