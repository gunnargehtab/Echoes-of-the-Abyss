/**
 * #2435's frames: Sorrowgate's arch falling apart, held at chosen seconds after the ground change.
 *
 *   VIEW_W=1280 VIEW_H=720 SETTINGS_JSON='{"graphicsQuality":"high"}' POSES=C,H AT=1.5,2.25 TAG=built \
 *     node .claude/skills/run-game/scripts/drive.mjs --entry tutorial --url http://localhost:5173/ \
 *       --out <dir> --steps docs/screenshots/issue-2435/fall.mjs
 *
 * The arch falls at T+10:40 and a run waits for it; issue-2429/early.py brings it forward in a private copy.
 *
 *   POSES   H the opening, C the court from 1,100 m, E the east end of the new rock's row, W the whole map,
 *           A centred on the arch, its focus on the ground: the rock comes up under that focus,
 *           U the opening from 380 m, for an escort seated in it
 *   AT      seconds after the ground change, each held (`window.__archStudy({ fallS })`)
 *   BEFORE=1  takes each camera once before the change as well
 *   HUD=0   leaves the panels and the marks out; PARTICLES=0 the snow and the motes
 *   CLIP=1  films instead: FPS frames for each of SECS seconds, from each camera, which stands still. The
 *           clock is held for each frame, so the clip runs at the fall's own speed on any machine
 *
 * Gate 6 is read by issue-2429/fall.mjs with GPU=1, whose clock is the same, and the page's hold as the
 * arch falls by issue-2429/gpu/hitch.mjs.
 */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const OUT = resolve(process.argv[process.argv.indexOf('--out') + 1]);
const env = (name, fallback) => process.env[name] ?? fallback;
const TAG = env('TAG', 'frame');
const POSES = env('POSES', 'C,H').split(',');
const CLIP = env('CLIP', '0') === '1';
const FPS = Number(env('FPS', '12'));
const AT = CLIP
  ? Array.from({ length: FPS * Number(env('SECS', '6')) }, (_, k) => k / FPS)
  : env('AT', '0.75,1.5,2.25,3').split(',').map(Number);

/** x, z, distance, and the aim: `window.__perspectiveCamera`'s arguments. H is where the match opens. */
const POSE = {
  C: [2550, 2600, 1100, { pitchDeg: 22, yawDeg: 0, focusDepthM: 1250 }],
  E: [4750, 2350, 1100, { pitchDeg: 28, yawDeg: 25, focusDepthM: 1250 }],
  W: [2550, 2600, 5200, { pitchDeg: 40, yawDeg: 0, focusDepthM: 1250 }],
  A: [2550, 2125, 1400, { pitchDeg: 45, yawDeg: 0, focusDepthM: null }],
  U: [2550, 2200, 380, { pitchDeg: 42, yawDeg: 0, focusDepthM: null }],
};

export default async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  const probe = (read) => page.evaluate(read);
  const aim = async (name) => {
    await page.evaluate((args) => window.__perspectiveCamera(...args), POSE[name]);
    await page.waitForTimeout(1200);
  };
  const shoot = async (name) => {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${TAG}-${name}.png`), Buffer.from(data, 'base64'));
  };

  // Every hull's own model has landed: the opening is what the first frames of a match show.
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked === 6, null, { timeout: 60_000 });
  POSE.H = await probe(() => {
    const { focus, distance, pitchDeg, yawDeg } = window.__perspectiveProbe();
    return [focus.xM, focus.zM, distance, { pitchDeg, yawDeg, focusDepthM: focus.depthM }];
  });
  await probe(() => window.__archStudy({ fallS: 0 }));
  if (env('HUD', '1') === '0') {
    await page.evaluate(() => {
      const world = document.querySelector('.perspective-host');
      for (const other of world.parentElement.children) if (other !== world) other.style.visibility = 'hidden';
    });
    // A panel that opens later is hidden too: the mission speaks after the fall.
    await page.addStyleTag({ content: '.contact-log, .mission-log { visibility: hidden !important }' });
  }
  if (env('PARTICLES', '1') === '0') await page.evaluate(() => window.__perspectiveParticles(false));
  if (env('BEFORE', '0') === '1') {
    if (!(await probe(() => window.__perspectiveProbe().landmarkLampsPx.length > 0))) throw new Error('the arch has fallen already');
    for (const name of POSES) {
      await aim(name);
      await shoot(`${name}-before`);
    }
  }

  // The arch's lamps go in the frame of the change.
  await page.waitForFunction(() => window.__perspectiveProbe().landmarkLampsPx.length === 0, null, {
    polling: 100,
    timeout: 700_000,
  });
  for (const name of POSES) {
    await aim(name);
    for (const [k, second] of AT.entries()) {
      await page.evaluate(
        async ([fallS, frames]) => {
          window.__archStudy({ fallS });
          for (let i = 0; i < frames; i++) await new Promise((done) => requestAnimationFrame(done));
        },
        [second, CLIP ? 2 : 4]
      );
      // The first copy lets the held frame through; the second is the one kept.
      if (!CLIP) await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 30 });
      await shoot(CLIP ? `${name}-${String(k).padStart(3, '0')}` : `${name}-${second}`);
    }
  }
  const { stonesFalling, dustPuffs, graphicsQuality, passes } = await probe(() => window.__perspectiveProbe());
  console.log(JSON.stringify({ stonesFalling, dustPuffs, drawn: graphicsQuality.drawn, passes }));
};
