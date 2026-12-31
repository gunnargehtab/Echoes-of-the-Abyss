/**
 * What a board launch's join freezes on, frame by frame. The campaign board,
 * then two entries, each after PAUSE_S seconds on the briefing, as a player who
 * reads it waits. For each: the regions whose detail the board holds as Descend
 * is pressed, which is where a session's ground is cut from instead of baked
 * (#1495); and every frame over 50 ms with what ran in it, from Chromium's
 * sampling profiler.
 *
 *   SLOT="Shift Change" PAUSE_S=12 OUT_DIR=<dir> UNPACED=1 VIEW_DPR=1 \
 *     node <the driver> --headed --channel chrome --url http://localhost:5173/ \
 *     --out <dir> --steps docs/screenshots/issue-2366/gpu/join.mjs
 *
 * The driver is the run-game skill's drive.mjs with its title, Solo and lobby
 * steps removed, as docs/screenshots/issue-1463/world.mjs says. SLOT is part of
 * the slot's title; without it the first is entered, the prologue.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.env.OUT_DIR;
const SLOT = process.env.SLOT;
const PAUSE_S = Number(process.env.PAUSE_S ?? 12);
/** What a long frame is laid to, each with all it calls: so `bakeSeabed` is inside `setTerrain`. */
const CAUSES = new Set([
  'setTerrain', 'rebuildTerrain', 'bakeSeabed', 'cutSeabed', 'buildApron', 'bakeLitApron', 'rebuildDressing', 'standWorldLights',
  'getProgramInfoLog', 'getProgramParameter', 'syncGlass', 'toDataURL', 'bakeModelSprite', 'renderFrame', '(garbage collector)',
]);

export default async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  const held = () => page.evaluate(() => window.__perspectiveProbe?.()?.world?.detailResident ?? []);
  const openBoard = async () => {
    await page.waitForSelector('.campaign-board', { timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('.world-backdrop canvas') !== null, null, { timeout: 30000 });
  };

  const enter = async (entry) => {
    const slots = page.locator('.campaign-slot');
    await (SLOT === undefined ? slots : slots.filter({ hasText: SLOT })).first().click();
    await page.getByRole('region', { name: 'Briefing' }).waitFor();
    await page.waitForTimeout(PAUSE_S * 1000);
    const onTheBoard = await held();
    await cdp.send('Profiler.start');
    await page.evaluate(() => {
      // The profiler's clock is not the page's: this function's first sample ties the two.
      window.__markAt = performance.now();
      (function clockMarker() {
        const until = performance.now() + 30;
        while (performance.now() < until);
      })();
      const watch = (window.__watch = { on: true, long: [] });
      let last = performance.now();
      const tick = (now) => {
        if (!watch.on) return;
        const ground = window.__perspectiveProbe?.()?.world?.sessionGround === true;
        if (now - last > 50) watch.long.push({ at: last, ms: now - last, ground });
        last = now;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.getByRole('button', { name: 'Descend' }).click();
    await page.waitForFunction(
      () => {
        const p = window.__perspectiveProbe?.();
        return p?.world?.sessionGround === true && p.units > 0;
      },
      null,
      { timeout: 60000 }
    );
    await page.waitForTimeout(1000);
    const { long, markAt } = await page.evaluate(() => {
      window.__watch.on = false;
      return { long: window.__watch.long, markAt: window.__markAt };
    });
    const { profile } = await cdp.send('Profiler.stop');

    const nameOf = new Map(profile.nodes.map((n) => [n.id, n.callFrame.functionName]));
    const parent = new Map();
    for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
    let t = profile.startTime;
    const at = profile.timeDeltas.map((d) => (t += d) / 1000);
    const offset = at[profile.samples.findIndex((id) => nameOf.get(id) === 'clockMarker')] - markAt;
    const frames = long.map((frame) => {
      const spent = {};
      profile.samples.forEach((id, i) => {
        const now = at[i] - offset;
        if (now < frame.at || now >= frame.at + frame.ms) return;
        const inside = new Set();
        for (let n = id; n !== undefined; n = parent.get(n)) if (CAUSES.has(nameOf.get(n))) inside.add(nameOf.get(n));
        for (const cause of inside) spent[cause] = (spent[cause] ?? 0) + (profile.timeDeltas[i + 1] ?? 0) / 1000;
      });
      const causes = Object.entries(spent).filter(([, ms]) => ms >= 5).sort((a, b) => b[1] - a[1]);
      return {
        atMs: Math.round(frame.at - markAt),
        ms: Math.round(frame.ms),
        ground: frame.ground,
        causes: Object.fromEntries(causes.map(([name, ms]) => [name, Math.round(ms)])),
      };
    });
    // Before the room's ground arrives the frames are the travel's end and the HUD mounting.
    const worstMs = Math.max(0, ...frames.filter((f) => f.ground).map((f) => f.ms));
    console.log(`entry ${entry}: worst ${worstMs} ms, on the board ${onTheBoard.join(', ')}`);
    for (const f of frames) console.log(`  at ${f.atMs} ms, ${f.ms} ms, ground ${f.ground} ${JSON.stringify(f.causes)}`);
    return { entry, pauseS: PAUSE_S, onTheBoard, worstMs, frames };
  };

  await page.waitForSelector('.menu-screen', { timeout: 10000 });
  // A new profile's board opens the prologue alone (#2473), so this one has finished it.
  await page.evaluate(() => {
    const missions = { 'prologue-sorrowgate': { outcome: 0 } };
    localStorage.setItem('echoes.progression', JSON.stringify({ version: 1, missions }));
  });
  await page.getByRole('button', { name: 'Campaign' }).click();
  await openBoard();
  await page.waitForTimeout(8000);
  const rows = [await enter(1)];
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Return to port/ }).click();
  await page.getByRole('button', { name: /Abandon the water/ }).click();
  await openBoard();
  await page.waitForTimeout(6000);
  rows.push(await enter(2));
  writeFileSync(join(OUT, 'join.json'), `${JSON.stringify(rows, null, 1)}\n`);
};
