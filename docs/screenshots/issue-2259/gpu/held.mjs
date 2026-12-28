/**
 * Gate 6 through a loss (#2259): queued GPU milliseconds with a wreck held at chosen moments of its 2.2 s, from the
 * README's close and home cameras, before it with the hull alive, and after it. The page's clock stands still at each
 * moment while its frames run on, so a reading has as many frames as it asks for. UNPACED=1 for the drive.
 *
 *   LOSE=Caisson   what is lost, several at once with commas
 *   AT=0,900,1500  the moments, ms; read there and back
 *   WINDOW         timed frames a reading; QUEUE_STEPS the load, as issue-1683/gpu.mjs has it
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fleet, look, lose, move, ready } from './drive-lib.mjs';

const LOSE = process.env.LOSE ?? 'Caisson';
const AT = (process.env.AT ?? '0,900,1500').split(',').map(Number);
const WINDOW = Number(process.env.WINDOW ?? 60);
const GONE = 3500;
const CAMERAS = { close: [360, 38, 25, true], home: [900, 55, 0, false] };

export default async ({ page }) => {
  await ready(page);
  const rows = [];
  const aim = async (name, at) => {
    const [distance, pitch, yaw, deep] = CAMERAS[name];
    await look(page, at.x, at.z, distance, pitch, yaw, deep ? at.depthM : null);
    await page.waitForTimeout(1200);
  };
  const read = async (camera, when) => {
    await page.evaluate((l) => window.__perspectiveStation(l), `${camera}-${when}`);
    await page.waitForFunction((n) => window.__perspectiveProbe().gpuFrames >= n, WINDOW, { timeout: 300000 });
    const row = await page.evaluate(() => {
      const { gpuTimer, avgGpuMs, worstGpuMs, gpuQueue, drawCalls, wrecks } = window.__perspectiveProbe();
      return { gpuTimer, avgGpuMs, worstGpuMs, loadMs: gpuQueue?.avgMs, drawCalls, wrecks };
    });
    rows.push({ camera, when, ...row });
    console.log(camera, when, JSON.stringify(row));
  };
  await page.evaluate((steps) => window.__perspectiveGpuQueue(steps), Number(process.env.QUEUE_STEPS ?? 60000));

  const first = (await fleet(page)).find(({ name }) => name === LOSE.split(',')[0]);
  for (const camera of ['close', 'home', 'home', 'close']) {
    await aim(camera, first);
    await read(camera, 'alive');
  }

  // The clock stops in the task that applied the loss, and only the clock: the frames run on.
  await page.evaluate(() => {
    const hold = () => {
      if (window.__age !== undefined) return;
      const t0 = performance.now();
      const next = window.requestAnimationFrame.bind(window);
      window.__age = 0;
      performance.now = () => t0 + window.__age;
      window.requestAnimationFrame = (callback) => next(() => callback(performance.now()));
    };
    const hooked = new Set();
    const send = WebSocket.prototype.send;
    WebSocket.prototype.send = function (...args) {
      if (!hooked.has(this)) {
        hooked.add(this);
        const deliver = this.onmessage;
        this.onmessage = (event) => {
          deliver.call(this, event);
          if (window.__perspectiveProbe().lossAt !== null) hold();
        };
      }
      return send.apply(this, args);
    };
  });
  // The hook is laid as the page next speaks: an order to stay where it is.
  await move(page, first.id, first.x, first.z, first.depthM);
  await page.waitForTimeout(2500);
  lose(LOSE);
  await page.waitForFunction(() => window.__age !== undefined, null, { timeout: 20000, polling: 100 });
  const age = async (ms) => {
    await page.evaluate((ms) => (window.__age = ms), ms);
    await page.waitForTimeout(500);
  };
  for (const camera of ['close', 'home']) {
    await aim(camera, first);
    for (const ms of [...AT, ...[...AT].reverse()]) {
      await age(ms);
      if (process.env.STILLS === '1') await page.screenshot({ path: join(process.env.OUT_DIR, `${camera}-${ms}.png`) });
      await read(camera, ms);
    }
  }
  await age(GONE);
  for (const camera of ['home', 'close', 'close', 'home']) {
    await aim(camera, first);
    await read(camera, 'gone');
  }
  writeFileSync(join(process.env.OUT_DIR, 'held.json'), `${JSON.stringify(rows, null, 1)}\n`);
};
