/**
 * Two losses in real time (#2259), from the world's own canvas by the page's recorder: a Caisson on its way in the lit
 * water, from 360 m, and the other from 900 m. No panel or ring is in the clip, since those are a second canvas.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fleet, look, lose, move, ready } from './drive-lib.mjs';

const TAKES = [
  ['close', 360, 38, 25],
  ['home', 900, 55, 0],
];

export default async ({ page }) => {
  await ready(page);
  let start = null;
  for (const [name, distance, pitch, yaw] of TAKES) {
    const hull = (await fleet(page)).find((u) => u.name === 'Caisson');
    start ??= hull;
    // Up to 170 m, under the sour water, then along: it is lost with way on.
    await move(page, hull.id, start.x + 60, start.z + 250, 170);
    const now = async () => (await fleet(page)).find((u) => u.id === hull.id);
    for (let i = 0; i < 90 && Math.abs((await now()).depthM - 170) > 15; i++) await page.waitForTimeout(1000);
    await move(page, hull.id, start.x + 1500, start.z + 250, 170);
    await page.waitForTimeout(2500);
    const [a, t] = [await now(), Date.now()];
    await page.waitForTimeout(1000);
    const b = await now();
    // Where it will be in 3 s, about when it is lost.
    const lead = 3000 / (Date.now() - t);
    const at = { x: b.x + (b.x - a.x) * lead, z: b.z + (b.z - a.z) * lead, depthM: b.depthM };
    console.log(name, JSON.stringify({ a, b, at }));
    await look(page, at.x, at.z, distance, pitch, yaw, at.depthM);
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      const type = ['video/mp4;codecs=avc1.640033', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
      const stream = document.querySelector('.perspective-host canvas').captureStream(60);
      const parts = [];
      const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 60e6 });
      recorder.ondataavailable = (event) => parts.push(event.data);
      recorder.start(500);
      window.__film = () =>
        new Promise((done) => {
          recorder.onstop = async () => {
            const bytes = new Uint8Array(await new Blob(parts, { type }).arrayBuffer());
            let text = '';
            for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
            done(btoa(text));
          };
          recorder.stop();
        });
    });
    await page.waitForTimeout(1500);
    lose('Caisson');
    await page.waitForTimeout(4500);
    writeFileSync(join(process.env.OUT_DIR, `${name}.mp4`), Buffer.from(await page.evaluate(() => window.__film()), 'base64'));
    console.log(name, 'lost at', JSON.stringify(await page.evaluate(() => window.__perspectiveProbe().lossAt)));
  }
};
