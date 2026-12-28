/**
 * Whether the page stutters at a loss (#2259): every gap between two frames over 20 ms, and every task over 50 ms, in
 * the 5 s after each of five losses, in real time and at the screen's own pace. The first Caisson is the first loss of
 * its kind and the second is not; the other three are each the first of theirs. Works on a build without the wreck.
 *
 *   PROFILE=1  what the page's processor does in the first loss, by function
 *   LINKS=1    every shader program the page links in the losses, and every wait for one over 2 ms
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fleet, look, lose, ready } from './drive-lib.mjs';

const LOSSES = (process.env.LOSSES ?? 'Caisson,Caisson,LightScout,Harvester,Foundry').split(',');
const AFTER_MS = 5000;

export default async ({ page, shot }) => {
  const rows = await match(page, shot);
  writeFileSync(join(process.env.OUT_DIR, 'hitch.json'), `${JSON.stringify(rows)}\n`);
};

/** Self time by function over 5 ms, from the page's own sampling profiler. */
async function profiled(page, act) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await cdp.send('Profiler.start');
  await act();
  const { profile } = await cdp.send('Profiler.stop');
  const by = new Map(profile.nodes.map((node) => [node.id, node.callFrame]));
  const self = new Map();
  profile.samples.forEach((id, i) => {
    const { functionName, url, lineNumber } = by.get(id);
    const name = `${functionName || '(anonymous)'} ${url.split('/').at(-1).split('?')[0]}:${lineNumber + 1}`;
    self.set(name, (self.get(name) ?? 0) + profile.timeDeltas[i] / 1000);
  });
  const top = [...self].filter(([name, ms]) => ms > 5 && !name.startsWith('(idle)')).sort((a, b) => b[1] - a[1]);
  console.log('profile', JSON.stringify(top.slice(0, 14).map(([name, ms]) => [name, Math.round(ms)])));
}

/** In the page: links and waits, each with the material it is for where the shader names one. */
function watchLinks() {
  const gl = WebGL2RenderingContext.prototype;
  window.__links = [];
  const about = (context, program) => {
    const text = (context.getAttachedShaders(program) ?? []).map((s) => context.getShaderSource(s) ?? '').join('\n');
    const name = /#define SHADER_NAME (.*)/.exec(text)?.[1] ?? '';
    return `${name}${text.includes('vInstanceLeft') ? ' wreck' : ''} ${text.length}`;
  };
  const link = gl.linkProgram;
  gl.linkProgram = function (program) {
    link.call(this, program);
    window.__links.push(['link', about(this, program)]);
  };
  for (const name of ['getProgramInfoLog', 'getProgramParameter']) {
    const get = gl[name];
    gl[name] = function (program, ...rest) {
      const t = performance.now();
      const value = get.call(this, program, ...rest);
      const ms = performance.now() - t;
      if (ms > 2) window.__links.push([name, about(this, program), Math.round(ms)]);
      return value;
    };
  }
}

async function match(page, shot) {
  await ready(page);
  // The start: what holds the page, and the frames the view held back for programs still linking (#1495).
  const start = await page.evaluate(
    () =>
      new Promise((done) => {
        new PerformanceObserver((list) => {
          const tasks = list.getEntries().map((e) => Math.round(e.duration));
          const { programHold, programs } = window.__perspectiveProbe();
          done({ tasksMs: tasks.reduce((a, b) => a + b, 0), longest: Math.max(...tasks), programHold, programs });
        }).observe({ type: 'longtask', buffered: true });
      })
  );
  console.log('start', JSON.stringify(start));
  await page.evaluate(() => {
    window.__frames = [];
    window.__tasks = [];
    window.__left = [];
    let backed = window.__perspectiveProbe().modelBacked;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__tasks.push([e.startTime, e.duration]);
    }).observe({ type: 'longtask' });
    const step = (now) => {
      window.__frames.push(now);
      const { modelBacked } = window.__perspectiveProbe();
      if (modelBacked < backed) window.__left.push(now);
      backed = modelBacked;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  if (process.env.LINKS === '1') await page.evaluate(watchLinks);
  const units = await fleet(page);
  const x = units.reduce((sum, u) => sum + u.x, 0) / units.length;
  const z = units.reduce((sum, u) => sum + u.z, 0) / units.length;
  await look(page, x, z, Number(process.env.DISTANCE ?? 1300), 55);
  await page.waitForTimeout(6000);
  await shot('camera');
  const rows = [{ start }];
  for (const [i, name] of LOSSES.entries()) {
    const act = async () => {
      lose(name);
      await page.waitForFunction((n) => window.__left.length > n, i, { timeout: 20000, polling: 100 });
      await page.waitForTimeout(AFTER_MS + 500);
    };
    await (i === 0 && process.env.PROFILE === '1' ? profiled(page, act) : act());
    const row = await page.evaluate(
      ([i, after]) => {
        const at = window.__left[i];
        const gaps = window.__frames.slice(1).map((t, k) => [Math.round(window.__frames[k] - at), +(t - window.__frames[k]).toFixed(1)]);
        const inside = ([t]) => t > -1000 && t < after;
        return {
          frames: gaps.filter(inside).length,
          over20: gaps.filter(inside).filter(([, ms]) => ms > 20),
          programs: window.__perspectiveProbe().programs,
          ...(window.__links === undefined ? {} : { links: window.__links.splice(0) }),
          tasks: window.__tasks.map(([t, ms]) => [Math.round(t - at), Math.round(ms)]).filter(inside),
        };
      },
      [i, AFTER_MS]
    );
    rows.push({ name, ...row });
    console.log(name, JSON.stringify(row));
  }
  await shot('after');
  return rows;
}
