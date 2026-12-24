/**
 * The tutorial as a player gets it (#2265), as a run-game `--steps` module: the
 * production client and server, through Tutorial → briefing → Descend, with
 * the camera left where the mission opens it.
 *
 *   npm run build
 *   (cd packages/backend && PORT=3000 node dist/index.js) &
 *   (cd packages/frontend && npx vite preview --port 5173 --strictPort) &
 *   VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
 *     --entry tutorial --url http://localhost:5173/ --out <dir> \
 *     --steps docs/screenshots/issue-2265/shipped.mjs
 *
 * `AT` lists mission seconds, 30 and 655 by default: the arch over the flight,
 * and the ruin 15 s after the 10:40 beat. A frame is taken once the mission
 * clock passes its time; the HUD's own clock in it says when that was. Each
 * frame's landmark counts come from the probe, which a production build
 * carries. `__perspectiveLamps` it does not, so a development server on the
 * port cannot stand in for the shipped client.
 */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const TICK_HZ = 60;
const AT = (process.env.AT ?? '30,655').split(',').map(Number);

export default async ({ page, shot }) => {
  const dir = dirname(await shot('joined'));
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  for (const seconds of AT) {
    await page.waitForFunction((tick) => window.__echoClock() >= tick, seconds * TICK_HZ, {
      timeout: (seconds + 120) * 1000,
      polling: 200,
    });
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const file = `shipped-${String(seconds).padStart(3, '0')}s.png`;
    writeFileSync(join(dir, file), Buffer.from(data, 'base64'));
    console.log(`shot: ${join(dir, file)}`);
    frames.push({
      file,
      ...(await page.evaluate(() => {
        const p = window.__perspectiveProbe();
        return {
          tick: window.__echoClock(),
          developmentHooks: typeof window.__perspectiveLamps !== 'undefined',
          look: p.look,
          graphicsQuality: p.graphicsQuality,
          landmarks: p.landmarks,
          landmarkTris: p.landmarkTris,
          siftMotes: p.siftMotes,
          drawCalls: p.drawCalls,
          triangles: p.triangles,
        };
      })),
    });
    console.log(JSON.stringify(frames.at(-1)));
  }
  writeFileSync(
    join(dir, 'shipped.json'),
    JSON.stringify({ url: page.url(), frames }, null, 2) + '\n'
  );
  for (const frame of frames) {
    assert.equal(frame.developmentHooks, false, 'a development build, not the shipped client');
    assert.equal(frame.landmarks, 1, `${frame.file}: the arch stands`);
  }
};
