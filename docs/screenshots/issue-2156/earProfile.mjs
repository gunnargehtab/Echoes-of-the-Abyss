// Profile a free-water drive's snapshot tasks (#2156): per snapshot, the time
// under `applySnapshot` and under `earPosition`, and the run's total under
// a ground raycast. 200 µs sampling, so a call shorter than that is mostly unseen.
//
//   PROFILE_OUT=<file> node .claude/skills/run-game/scripts/drive.mjs --out <dir> \
//     --url 'http://localhost:5173/?study=free-water' \
//     --steps docs/screenshots/issue-2156/earProfile.mjs
import { writeFileSync } from 'node:fs';

export default async ({ page }) => {
  await page.evaluate(() => {
    window.__long = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__long.push(Math.round(e.duration));
    }).observe({ type: 'longtask', buffered: false });
  });
  await page.waitForTimeout(4000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await cdp.send('Profiler.start');
  const t0 = Date.now();
  // Hold, pan, wheel, hold: the camera both still and moving.
  await page.waitForTimeout(6000);
  for (let i = 0; i < 4; i++) {
    await page.mouse.move(720, 450);
    await page.mouse.down({ button: 'right' });
    for (let k = 1; k <= 20; k++) {
      await page.mouse.move(720 + k * 12 * (i % 2 ? -1 : 1), 450 + k * 4);
      await page.waitForTimeout(50);
    }
    await page.mouse.up({ button: 'right' });
    await page.mouse.wheel(0, i % 2 ? -400 : 400);
    await page.waitForTimeout(1500);
  }
  await page.waitForTimeout(6000);
  const { profile } = await cdp.send('Profiler.stop');
  const seconds = (Date.now() - t0) / 1000;
  const long = await page.evaluate(() => window.__long);

  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const stackHas = new Map();
  const has = (id, name) => {
    const key = `${id}:${name}`;
    if (stackHas.has(key)) return stackHas.get(key);
    let cur = id;
    let found = false;
    while (cur !== undefined) {
      if (byId.get(cur).callFrame.functionName === name) {
        found = true;
        break;
      }
      cur = parent.get(cur);
    }
    stackHas.set(key, found);
    return found;
  };
  // Group consecutive samples under contactAudioFrame into one snapshot's ear.
  const runs = [];
  let run = 0;
  const snaps = [];
  let snap = 0;
  // Self time by function inside the current run, kept for the worst one.
  let self = new Map();
  let worst = { ms: 0, self: new Map() };
  let rayMs = 0;
  const totalMs = profile.timeDeltas.reduce((a, b) => a + b, 0) / 1000;
  for (let i = 0; i < profile.samples.length; i++) {
    const dt = (profile.timeDeltas[i + 1] ?? 0) / 1000;
    const id = profile.samples[i];
    if (has(id, 'raycast') || has(id, 'intersectGroundGrid')) rayMs += dt;
    if (has(id, 'applySnapshot')) {
      snap += dt;
      const frame = byId.get(id).callFrame;
      const name = `${frame.functionName || '(anonymous)'} ${frame.url.split('/').pop()}`;
      const was = self.get(name) ?? [0, 0];
      self.set(name, [was[0] + dt, was[1] + 1]);
    } else if (snap > 0) {
      snaps.push(snap);
      if (snap > worst.ms) worst = { ms: snap, self };
      snap = 0;
      self = new Map();
    }
    if (has(id, 'earPosition')) run += dt;
    else if (run > 0) {
      runs.push(run);
      run = 0;
    }
  }
  if (run > 0) runs.push(run);
  runs.sort((a, b) => b - a);
  if (snap > 0) snaps.push(snap);
  snaps.sort((a, b) => b - a);
  const out = {
    seconds,
    profiledMs: Math.round(totalMs),
    longTasks: long.length,
    earRuns: runs.length,
    worstEarMs: runs.slice(0, 5).map((r) => +r.toFixed(2)),
    snapshots: snaps.length,
    worstSnapshotMs: snaps.slice(0, 5).map((r) => +r.toFixed(2)),
    groundRayMs: +rayMs.toFixed(1),
    // What fills the worst snapshot run: its top self time by function, as
    // [name, ms, samples]. One sample holding milliseconds at a 200 µs interval
    // is the sampler starved, not a function that long.
    worstSnapshotSelf: [...worst.self]
      .sort((a, b) => b[1][0] - a[1][0])
      .slice(0, 8)
      .map(([name, [ms, n]]) => [name, +ms.toFixed(2), n]),
  };
  console.log(JSON.stringify(out));
  writeFileSync(process.env.PROFILE_OUT ?? 'profile.json', JSON.stringify(out, null, 2));
};
