// #2643 evidence, a drive.mjs --steps module: a resonance storm, filmed. stage.mjs says what is
// staged, and that the client is told none of it.
//
//   STORM_OUT=<dir> STORM_TAKES='home:14,27;far:14' VIEW_W=1280 VIEW_H=760 \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 0 \
//     --url 'http://localhost:5173/?map=abyssal-rift-corridor' --steps docs/screenshots/issue-2643/storm.mjs
//
// A take is a camera and the seconds of its own that the storm is drawn at, each a frame with the
// HUD on: <camera>-<ms>.png. Three are not:
//
//   clip     the storm from 9 to 17 s, 15 frames to each, with the camera turning about it
//   asleep   every storm asleep, at each camera, with the HUD off and the page's clock and the
//            room's update standing: for a pixel difference between two builds
//   live     nothing staged but where the ships are: the room's own storm, by its own clock
//
// readings.json says what each frame drew.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CAMERAS, look, stage } from './stage.mjs';

const OUT = process.env.STORM_OUT ?? '/tmp/issue-2643';
const TAKES = (process.env.STORM_TAKES ?? 'home:8,14,27,44;low:12.533,14;far:14;close:20')
  .split(';')
  .map((take) => take.split(':'));
const CLIP = { from: 9, to: 17, fps: 15 };
/** The tick of the room that a pair of builds is compared at. */
const TICK = Number(process.env.STORM_TICK ?? 2400);
const WORLD_ONLY = '.game-under > *:not(.perspective-host) { visibility: hidden !important }';

export default async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 3, null, {
    timeout: 120_000,
  });
  await stage(page);
  await page.waitForFunction(() => window.__world !== undefined, null, { timeout: 30_000 });
  // Every model is fetched and built, and every program linked.
  await page.waitForTimeout(8000);

  const readings = [];
  const snap = (name) => page.screenshot({ path: `${OUT}/${name}.png` });
  const read = async (name) => {
    const { storms, drawCalls, triangles, programs, high } = await page.evaluate(() =>
      window.__perspectiveProbe()
    );
    const { targetBytes } = high;
    readings.push({ name, storms, drawCalls, triangles, programs, targetBytes });
  };
  /** Which storms are awake in a take: both of the camera's that sees two. */
  let ids = [1];
  const frame = (ms, t) =>
    page.evaluate(
      ([ms, t, ids]) =>
        window.__frame(ms, t === null ? {} : Object.fromEntries(ids.map((id) => [id, t]))),
      [ms, t, ids]
    );
  /** The camera takes a few frames to come to rest, and the storm runs on through them. */
  const settle = async (t) => {
    for (let i = 5; i >= 0; i--) await frame(120, t === null ? null : Math.max(0, t - 0.12 * i));
  };

  const live = TAKES.find(([name]) => name === 'live');
  if (live !== undefined) {
    await look(page, CAMERAS.home);
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(
        () => window.__chart.hazards.some(({ id, phase }) => id === 1 && phase === 2),
        null,
        { timeout: 240_000, polling: 250 }
      );
      await page.waitForTimeout(2500);
      const room = await page.evaluate(() => {
        const { phase, progress } = window.__chart.hazards.find(({ id }) => id === 1);
        return 12 + (phase === 2 ? 30 * progress : 30 + 8 * progress);
      });
      await snap(`live-${i + 1}`);
      await read(`live-${i + 1}, the room's own clock at ${room.toFixed(1)} s`);
    }
  }

  const asleep = TAKES.find(([name]) => name === 'asleep');
  if (asleep !== undefined) {
    await page.addStyleTag({ content: WORLD_ONLY });
    await page.waitForFunction((tick) => window.__echoClock() >= tick, TICK, { timeout: 240_000 });
    await page.evaluate(() => {
      window.__deaf = true;
      window.__hold(120_000);
    });
    for (const name of asleep[1]?.split(',') ?? ['home', 'low', 'far', 'close']) {
      await look(page, CAMERAS[name]);
      await settle(null);
      await snap(`asleep-${name}`);
      await read(`asleep-${name}`);
    }
  } else if (TAKES.some(([name]) => name !== 'live')) {
    await page.evaluate(() => window.__hold());
    for (const [name, moments] of TAKES) {
      if (name === 'live') continue;
      if (name === 'clip') {
        const [x, z, , , , focusDepthM] = CAMERAS.far;
        const at = (k) => [x, z, 1350 - 250 * k, 42 - 8 * k, 20 - 50 * k, focusDepthM];
        await look(page, at(0));
        await settle(CLIP.from);
        const frames = (CLIP.to - CLIP.from) * CLIP.fps;
        for (let i = 0; i < frames; i++) {
          await look(page, at(i / frames));
          await frame(1000 / CLIP.fps, CLIP.from + i / CLIP.fps);
          await snap(`clip-${String(i).padStart(3, '0')}`);
        }
        continue;
      }
      ids = name === 'two' ? [1, 3] : [1];
      await look(page, CAMERAS[name]);
      let last = null;
      for (const t of moments.split(',').map(Number)) {
        if (last === null || t < last) await settle(t);
        else await frame((t - last) * 1000, t);
        last = t;
        await snap(`${name}-${String(Math.round(t * 1000)).padStart(5, '0')}`);
        await read(`${name}, ${t} s`);
      }
    }
  }
  writeFileSync(`${OUT}/readings.json`, `${JSON.stringify(readings, null, 1)}\n`);
  for (const reading of readings) console.log(JSON.stringify(reading));
};
