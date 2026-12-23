// #2182's clip on the named GPU: the camera dollies from Home to Close, pans the lamps under
// the panes, runs the pair silent, arms an attack-move and pulls out to Survey, HUD and motion
// on. Chrome's own screencast hands over the page's frames as they are drawn, so no other
// window can stand in them and the rims stay sharp, where a drive's RECORD_VIDEO is 1 Mbit/s.
import { mkdirSync, writeFileSync } from 'node:fs';
import { aim, hold, middle, pair } from './hold.mjs';

export default async ({ page, shot }) => {
  await hold(page);
  await page.mouse.move(960, 440);
  const { x, z } = await middle(page);
  await aim(page, { x, z }, 6000, 0, 55);
  await page.waitForTimeout(3000);
  const dir = `${process.env.CROPS}/cast`;
  mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const stamps = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    writeFileSync(`${dir}/${String(stamps.length).padStart(5, '0')}.jpg`, data, 'base64');
    stamps.push(metadata.timestamp);
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });
  // x, z, dolly, yaw, pitch, driven by the page's own frames.
  const fly = (from, to, ms) =>
    page.evaluate(
      async ([from, to, ms]) => {
        const start = performance.now();
        for (let t = 0; t < 1; ) {
          t = Math.min(1, ((await new Promise(requestAnimationFrame)) - start) / ms);
          const e = Math.max(0, t * t * (3 - 2 * t));
          const [x, z, d, yaw, pitch] = from.map((v, i) => v + (to[i] - v) * e);
          window.__perspectiveCamera(x, z, d, { yawDeg: yaw, pitchDeg: pitch, focusDepthM: null });
        }
      },
      [from, to, ms]
    );
  const HOME = [x, z, 6000, 0, 55];
  const CLOSE = [x, z, 1800, 0, 55];
  const PANNED = [x + 700, z - 500, 1800, 0, 55];
  await page.waitForTimeout(1000);
  await pair(page);
  await page.waitForTimeout(1500);
  await fly(HOME, CLOSE, 5000);
  await fly(CLOSE, PANNED, 5000);
  await page.keyboard.press('Space');
  await page.waitForTimeout(2000);
  await page.keyboard.press('KeyW');
  await page.waitForTimeout(2000);
  await page.keyboard.press('Escape');
  await fly(PANNED, [x, z, 18000, 0, 88], 5000);
  await page.waitForTimeout(1500);
  await cdp.send('Page.stopScreencast');
  // Each frame for as long as it stood.
  const list = stamps.flatMap((at, i) => [
    `file 'cast/${String(i).padStart(5, '0')}.jpg'`,
    `duration ${((stamps[i + 1] ?? at + 0.04) - at).toFixed(4)}`,
  ]);
  writeFileSync(`${process.env.CROPS}/cast.txt`, `${list.join('\n')}\n`);
  const seconds = stamps.at(-1) - stamps[0];
  console.log(`clip: ${stamps.length} frames in ${seconds.toFixed(1)} s`);
  await shot('clip-end');
};
