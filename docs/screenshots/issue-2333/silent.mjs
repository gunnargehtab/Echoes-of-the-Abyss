/**
 * Models from where a count found them burning, a hull at rest and then silent by the player's own key,
 * and a yard at rest, since it takes no order to go silent (#2333).
 *
 *   git apply docs/screenshots/issue-2333/staging.patch
 *   STAGE=roster .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2333/silent.mjs <navy> <out-dir> 'Responsory:18/20' 'Cruiser:18/340' …
 *
 * Each view is a model, a pitch over the water and a yaw, as lamps-out.mjs prints them. The camera stands
 * 250 m off, the nearest a player gets, or further where a yard needs it, in a window of 1920 x 1080.
 * `GLASS=0.9` draws the trial (staged.mjs). `QUALITY=low` draws at Low.
 */
import { mkdirSync } from 'node:fs';
import { NAVY, open } from '../issue-2258/match.mjs';
import { hullsOf, standIns, yardsOf } from './staged.mjs';

const [navy, OUT, ...views] = process.argv.slice(2);
if (!views.length || !NAVY[navy])
  throw new Error("usage: silent.mjs <navy> <out-dir> 'Model:pitch/yaw' …");
mkdirSync(OUT, { recursive: true });
const { prepare, said } = standIns(navy);
const match = await open(navy, {
  quality: process.env.QUALITY ?? 'high',
  viewport: { width: 1920, height: 1080 },
  prepare,
});
const { page, aim, settled, shoot } = match;
await match.models(8);
await aim(1200, 2500, 9000, 0, 55, null);
await page.waitForTimeout(1500);
await match.models(8);
if (said()) console.log(said());

const yards = yardsOf(navy);
const take = async (state) => {
  await match.showHud(false);
  for (const view of views) {
    const [name, at] = view.split(':');
    const [pitch, yaw] = at.split('/').map(Number);
    if (yards[name] && state === 'silent') continue;
    const hull = (await hullsOf(page)).get(name);
    if (!hull && !yards[name]) throw new Error(`no ${name} is staged`);
    const [x, z, depth, off] = yards[name] ?? [hull.xM, hull.zM, hull.depthM, 250];
    await aim(x, z, Math.max(250, off), yaw, pitch, depth);
    await settled(8);
    await shoot(`${OUT}/${name.replaceAll(' ', '-')}-${pitch}-${yaw}-${state}.png`);
  }
};
await take('rest');

if (views.some((view) => !yards[view.split(':')[0]])) {
  // Every hull is ordered silent by the player's own key. The chart the HUD reads knows each by its id, and
  // a match that is not live yet drops the key, so it is pressed until the server has them so.
  await match.showHud(true);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const { applySnapshot } = EchoRenderer.prototype;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.hudChart = this;
      return applySnapshot.call(this, snapshot);
    };
  });
  await page.waitForFunction(() => window.hudChart !== undefined);
  let hushed = false;
  for (let i = 0; i < 8 && !hushed; i++) {
    await page.evaluate(() => {
      const { selected, units } = window.hudChart;
      selected.clear();
      for (const { id } of units) selected.add(id);
      window.hudChart.onSelectionChanged();
    });
    await page.keyboard.press('Space');
    hushed = await page
      .waitForFunction(() => window.hudChart.units.every((unit) => unit.silentRunning), null, {
        timeout: 12000,
      })
      .then(Boolean, () => false);
  }
  if (!hushed) throw new Error('the order to go silent never took');
  await page.waitForTimeout(6000);
  await take('silent');
}
await match.close();
