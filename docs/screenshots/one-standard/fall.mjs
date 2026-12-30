/**
 * The fall of Sorrowgate's arch, the world alone, held at chosen seconds of its own clock from two
 * cameras: the same frames on two trees.
 *
 *   VIEW_W=960 VIEW_H=540 node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
 *     --url http://localhost:5173/ --out <dir> --steps docs/screenshots/one-standard/fall.mjs
 *
 * The arch falls at T+10:40 and a run waits for it; issue-2429/early.py brings it forward in a
 * private copy. Full motion, since reduced motion cuts to the ruin: so the camera sways, and a pair
 * is read beside two takes of one tree.
 */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const OUT = resolve(process.argv[process.argv.indexOf('--out') + 1]);
const AT = [0, 1.5, 3, 4, 8, 14];
/** x, z, distance and the aim: `window.__perspectiveCamera`'s arguments. The court, and the west pier. */
const POSE = {
  court: [2550, 2600, 1100, { pitchDeg: 22, yawDeg: 0, focusDepthM: 1250 }],
  pier: [2330, 2265, 330, { pitchDeg: 16, yawDeg: 14, focusDepthM: 1430 }],
};

export default async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  const aim = async (name) => {
    await page.evaluate((args) => window.__perspectiveCamera(...args), POSE[name]);
    await page.waitForTimeout(1200);
  };
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60_000 });
  await page.evaluate(() => window.__archStudy({ fallS: 0 }));
  await page.addStyleTag({
    content: '.game-under > *:not(.perspective-host) { visibility: hidden !important }',
  });
  await page.evaluate(() => window.__perspectiveParticles(false));
  // The arch's lamps go in the frame of the ground change.
  await page.waitForFunction(() => window.__perspectiveProbe().landmarkLampsPx.length === 0, null, {
    polling: 100,
    timeout: 700_000,
  });
  const readings = {};
  for (const name of Object.keys(POSE)) {
    await aim(name);
    for (const second of AT) {
      await page.evaluate(async (fallS) => {
        window.__archStudy({ fallS });
        for (let i = 0; i < 4; i++) await new Promise((done) => requestAnimationFrame(done));
      }, second);
      // The first copy lets the held frame through; the second is the one kept.
      await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 30 });
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, `${name}-${second}.png`), Buffer.from(data, 'base64'));
      const { stonesFalling, dustPuffs, drawCalls, triangles, passes } = await page.evaluate(() =>
        window.__perspectiveProbe()
      );
      readings[`${name}-${second}`] = { stonesFalling, dustPuffs, drawCalls, triangles, passes };
    }
  }
  writeFileSync(join(OUT, 'readings.json'), JSON.stringify(readings, null, 1));
};
