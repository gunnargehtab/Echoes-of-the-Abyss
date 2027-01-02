// #2643 evidence, a drive.mjs --steps module: a resonance storm, filmed. stage.mjs says what is
// staged, and that the client is told none of it.
//
//   STORM_OUT=<dir> STORM_TAKES='home:14,27;far:14' VIEW_W=1280 VIEW_H=760 \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 0 \
//     --url 'http://localhost:5173/?map=abyssal-rift-corridor' --steps docs/screenshots/issue-2643/storm.mjs
//
// A take is a camera and the seconds of its own that the storm is drawn at, each a frame with the
// HUD on but for the orders panel and the log, which the picked films had put away:
// <camera>-<ms>.png. Seven are not:
//
//   clip     the storm from 9 to 17 s, 15 frames to each, with the camera turning about it
//   film     from 12 to 20 s, 15 frames to each, from home, for flashes.py to count
//   near     the same of storm 3, from as near as the wheel goes
//   worst    with the limit on white flashes letting none through, the moments of every storm's
//            whole life when the most lightning lies together, from three distances, each as five
//            frames that end on it: worst-<metres>-<which>-<frame>.png
//   marks    a few moments with the marks over them and without, for marks.py to read: 50 ms of
//            the page's clock apart, since the camera breathes and each has to lie on the last
//   asleep   every storm asleep, at each camera, with the HUD and the drifting particles off, and
//            the page's clock and the room's update standing: for a pixel difference between two
//            builds
//   live     the ships staged, and not the storm: the room's own, by its own clock, under the
//            whole HUD
//
// readings.json says what each frame drew.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CAMERAS, look, stage } from './stage.mjs';

const OUT = process.env.STORM_OUT ?? '/tmp/issue-2643';
const TAKES = (process.env.STORM_TAKES ?? 'home:8,14,27,44;low:12.533,14;far:14;close:20')
  .split(';')
  .map((take) => take.split(':'));
const CLIP = { from: 9, to: 17, fps: 15 };
const FILM = { from: 12, to: 20, fps: 15 };
const FILMS = { film: { camera: 'home', storm: 1 }, near: { camera: 'near', storm: 3 } };
/** How far off the worst moments are filmed from, and how many of them. */
const WORST = { away: [250, 560, 900], most: Number(process.env.STORM_WORST ?? 6) };
/** The tick of the room that a pair of builds is compared at. */
const TICK = Number(process.env.STORM_TICK ?? 2400);
const PANELS_AWAY = '.contact-log, .objectives { display: none !important }';
const WORLD_ONLY = '.game-under > *:not(.perspective-host) { visibility: hidden !important }';

/**
 * When in every storm's whole life the most lightning lies in one block of flashes.py, as it is seen
 * from so far off, and where: each small bolt by its length there and the floor it lights.
 */
const worstFrom = (page, away, most) =>
  page.evaluate(
    ([away, most]) => {
      const { storms, camera } = window.__world;
      const pxPerM = (0.5 * innerHeight * camera.projectionMatrix.elements[5]) / away;
      const [wide, deep] = [341 / pxPerM, 256 / pxPerM / Math.sin((55 / 180) * Math.PI)];
      const litM = 40 / pxPerM;
      const found = [];
      for (const { place, arcs } of storms.kept.values()) {
        for (let t = 0.02; t < 50; t += 0.02) {
          const pieces = arcs
            .at(place, t)
            .alive.flatMap(({ kind, from, mid, to, struckS, lastsS }) => {
              if (kind === 'spark' || (t - struckS) / lastsS > 0.3) return [];
              const line = mid === null ? [from, to] : [from, mid, to];
              return line.slice(1).flatMap((end, k) =>
                Array.from({ length: 10 }, (_, i) => {
                  const [a, along] = [line[k], (i + 0.5) / 10];
                  const long = Math.hypot(end.x - a.x, end.y - a.y, end.z - a.z);
                  const lights = kind === 'snap' ? long + 1.5 * litM : 0.3 * long;
                  const at = (c) => a[c] + (end[c] - a[c]) * along;
                  return { x: at('x'), z: at('z'), m: lights / 10 };
                })
              );
            });
          for (const { x, z } of pieces) {
            const inside = pieces.filter(
              (p) => Math.abs(p.x - x) < wide / 2 && Math.abs(p.z - z) < deep / 2
            );
            found.push({ storm: place.id, t, x, z, m: inside.reduce((sum, p) => sum + p.m, 0) });
          }
        }
      }
      const picked = [];
      for (const one of found.sort((a, b) => b.m - a.m)) {
        if (picked.length === most) break;
        const same = ({ storm, t }) => storm === one.storm && Math.abs(t - one.t) < 0.3;
        if (!picked.some(same)) picked.push(one);
      }
      return picked;
    },
    [away, most]
  );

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
    const { storms, drawCalls, triangles, programs, plumeMotes, high } = await page.evaluate(() =>
      window.__perspectiveProbe()
    );
    const { targetBytes } = high;
    readings.push({ name, storms, drawCalls, triangles, programs, targetBytes, plumeMotes });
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
      // Both clocks in one breath: a screenshot takes seconds on a software rasteriser.
      const [room, drawn] = await page.evaluate(() => {
        const { phase, progress } = window.__chart.hazards.find(({ id }) => id === 1);
        const { awake } = window.__perspectiveProbe().storms;
        const own = awake.find(({ id }) => id === 1);
        return [12 + (phase === 2 ? 30 * progress : 30 + 8 * progress), own.clockS];
      });
      await snap(`live-${i + 1}`);
      const clocks = `the room's clock at ${room.toFixed(2)} s and the page's at ${drawn.toFixed(2)}`;
      await read(`live-${i + 1}, ${clocks}`);
    }
  }

  await page.addStyleTag({ content: PANELS_AWAY });
  const asleep = TAKES.find(([name]) => name === 'asleep');
  if (asleep !== undefined) {
    await page.addStyleTag({ content: WORLD_ONLY });
    await page.evaluate((tick) => {
      window.__last = tick;
      window.__perspectiveParticles(false);
    }, TICK);
    await page.waitForFunction(() => window.__deaf === true, null, { timeout: 240_000 });
    await page.evaluate(() => window.__hold(120_000));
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
      if (name === 'marks') {
        for (const camera of ['home', 'low']) {
          await look(page, CAMERAS[camera]);
          await settle(null);
          for (const t of [null, 8, 12.533, 14, 27]) {
            await frame(50, t);
            const file = `marks-${camera}-${String(Math.round((t ?? 0) * 1000)).padStart(5, '0')}`;
            await snap(file);
            const bare = await page.addStyleTag({ content: WORLD_ONLY });
            await snap(`${file}-bare`);
            await bare.evaluate((node) => node.remove());
            await read(t === null ? `marks, ${camera}, asleep` : `marks, ${camera}, ${t} s`);
          }
        }
        continue;
      }
      if (FILMS[name] !== undefined) {
        const { camera, storm } = FILMS[name];
        ids = [storm];
        await look(page, CAMERAS[camera]);
        await settle(FILM.from);
        for (let i = 0; i < (FILM.to - FILM.from) * FILM.fps; i++) {
          await frame(1000 / FILM.fps, FILM.from + i / FILM.fps);
          await snap(`${name}-${String(i).padStart(3, '0')}`);
        }
        continue;
      }
      if (name === 'worst') {
        await page.evaluate(() => (window.__world.storms.flashes.ask = () => false));
        for (const away of WORST.away) {
          for (const [k, moment] of (await worstFrom(page, away, WORST.most)).entries()) {
            const { storm, t, x, z } = moment;
            ids = [storm];
            await look(page, [x, z, away, 55, 0, null]);
            await settle(t - 0.4);
            for (const [i, before] of [0.34, 0.25, 0.16, 0.07, 0].entries()) {
              await frame(90, t - before);
              await snap(`worst-${away}-${k}-${i}`);
            }
            await read(`worst from ${away} m, storm ${storm} at ${t.toFixed(3)} s`);
          }
        }
        await page.evaluate(() => delete window.__world.storms.flashes.ask);
        continue;
      }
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
