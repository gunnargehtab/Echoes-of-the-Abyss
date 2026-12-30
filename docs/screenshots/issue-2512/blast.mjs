// #2512 evidence, a drive.mjs --steps module: an own depth charge goes off and is filmed.
// A blast lasts eight seconds and a software rasteriser takes one over a frame, so from the
// snapshot that carries it the page's clock and its animation frames are stepped from here.
// The room runs on, and nothing in the client knows.
//
//   BLAST_OUT=<dir> BLAST_TAKES='target:home,low;field:home' VIEW_W=1280 VIEW_H=760 \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 0 \
//     --url 'http://localhost:5173/?map=ventfront-divide' --steps docs/screenshots/issue-2512/blast.mjs
//
// Each take is a blast and the cameras it is filmed from, into a folder of its own:
//
//   real    a real charge. A Caisson of the opening fleet is sent up out of the Mid-Water
//           band over the trench north of the base, and drops it with the player's own key.
//   target  the mock-up's charge, at its place and depth, so the two stand side by side
//   floor   the same, 20 m over the ground
//   mine    a mine there
//   field   twelve mines round it, all in one update
//   none    nothing goes off, for a control
//
// All but the first are staged, in the page: the piece is written into the update the page
// draws from, spent, as the server lists one, with the battle site it leaves on the chart. The
// room dropped nothing. A camera named
// `clip` turns about the blast for six seconds, 15 frames to each.
//
// BLAST_PAIR=1 is for two builds side by side: each take waits for one tick of the room, holds the
// page's clock at one moment and hides the HUD, so what is left to move is what the builds do.
//
// INIT_SCRIPT=docs/screenshots/issue-2259/links-init.js stands in for the extension a driver
// links off the frame by, and counts every link, for a reading of whether a blast links one.
import { mkdirSync, writeFileSync } from 'node:fs';

const C = { x: Number(process.env.VIEW_W ?? 1440) / 2, y: Number(process.env.VIEW_H ?? 900) / 2 };
const OUT = process.env.BLAST_OUT ?? '/tmp/issue-2512';
const TAKES = (process.env.BLAST_TAKES ?? 'target:survey,home,low,close').split(';').map((take) => {
  const [stage, cameras] = take.split(':');
  return { stage, cameras: cameras.split(',') };
});
const PAIR = process.env.BLAST_PAIR === '1';
/** The tick of the room that the nth take of a pair waits for. */
const PAIR_TICK = (nth) => 3600 + 5400 * nth;
/** The moments of a strip, ms after it, and a clip's step and end. */
const MOMENTS = (process.env.BLAST_AT ?? '120,300,600,1200,2500').split(',').map(Number);
const CLIP = { stepMs: 1000 / 15, endMs: 6000 };
/** The mock-up's charge: where it was, and the ground under it (docs/screenshots target). */
const SPOT = { x: 1210, y: 1700, depth: 588, floorM: 739 };
/** OrdnanceKind and the two bangs' SIG, as packages/shared has them. */
const MINE = 1;
const CHARGE = 3;
const SIG = { [MINE]: 90, [CHARGE]: 85 };
/** EchoMarkKind. */
const BATTLE = 0;

const CAMERAS = {
  close: { distance: 380, pitchDeg: 34, yawDeg: 25, deep: true },
  home: { distance: 900, pitchDeg: 55, yawDeg: 0, deep: false },
  low: { distance: 520, pitchDeg: 12, yawDeg: 40, deep: true },
  survey: { distance: 2600, pitchDeg: 55, yawDeg: 0, deep: false },
};

function staged(stage, nth) {
  const piece = (i, kind, dx = 0, dy = 0, depth = SPOT.depth) => ({
    id: 9_000_000 + 100 * nth + i,
    kind,
    x: SPOT.x + dx,
    y: SPOT.y + dy,
    depth,
    heading: 0,
    sig: SIG[kind],
    remainingS: 100,
  });
  const pieces = {
    target: () => [piece(0, CHARGE)],
    floor: () => [piece(0, CHARGE, 0, 0, SPOT.floorM - 20)],
    mine: () => [piece(0, MINE)],
    // Four by three, 150 m apart: near enough that every front crosses its neighbours'.
    field: () =>
      Array.from({ length: 12 }, (_, i) =>
        piece(i, MINE, ((i % 4) - 1.5) * 150, (Math.floor(i / 4) - 1) * 150)
      ),
    none: () => [],
  }[stage]();
  // The battle site a detonation leaves, which the ships beside it hear: 0.35 of a whole one
  // each, and those of a field are one mark (`EchoMarks.add`, ordnance.ts).
  const mark = { id: 8_000_000 + nth, kind: BATTLE, x: SPOT.x, y: SPOT.y };
  const marks =
    pieces.length > 0 ? [{ ...mark, intensity: Math.min(1, 0.35 * pieces.length) }] : [];
  return { pieces, marks };
}

export default async ({ page, shot }) => {
  const look = (at, cam, yawDeg = cam.yawDeg) =>
    page.evaluate(
      ([x, z, distance, aim]) => window.__perspectiveCamera(x, z, distance, aim),
      [
        at.x,
        at.z,
        cam.distance,
        { pitchDeg: cam.pitchDeg, yawDeg, focusDepthM: cam.deep ? at.depthM : null },
      ]
    );
  const hulls = () =>
    page.evaluate(() =>
      window.__perspectiveLamps().units.map((u) => ({
        id: u.id,
        name: u.name,
        x: u.xM,
        z: u.zM,
        depthM: u.depthM,
      }))
    );

  // Both drawers are the page's own, by the address it loaded each from: after an edit the
  // dev server serves a module under a new query, and the bare path would be a second copy.
  await page.evaluate(async () => {
    const loaded = (file) => {
      const entry = performance
        .getEntriesByType('resource')
        .find((r) => new URL(r.name).pathname === `/src/game/${file}`);
      if (entry === undefined) throw new Error(`the page never loaded ${file}`);
      return import(entry.name);
    };
    const { PerspectiveView } = await loaded('PerspectiveView.ts');
    const { EchoRenderer } = await loaded('EchoRenderer.ts');
    const own = {
      now: performance.now.bind(performance),
      request: window.requestAnimationFrame.bind(window),
      cancel: window.cancelAnimationFrame.bind(window),
    };
    const due = [];
    const hold = () => {
      if (window.__held) return;
      window.__held = true;
      const t0 = window.__stands ?? own.now();
      window.__age = 0;
      performance.now = () => t0 + window.__age;
      window.requestAnimationFrame = (callback) => due.push(callback);
      window.cancelAnimationFrame = () => {};
      window.__frame = (ageMs) => {
        window.__age = ageMs;
        window.__rang ||= ageMs >= 600;
        // Its mark on the chart stands for the 0.6 s it is listed, whichever camera this is.
        const { ordnance } = window.__chart;
        const rest = ordnance.filter(({ id }) => !window.__listed.some((o) => o.id === id));
        window.__chart.ordnance = ageMs <= 600 ? [...rest, ...window.__listed] : rest;
        for (const callback of due.splice(0)) callback(performance.now());
      };
    };
    // The page runs on by its own clock, which every blast here is long past.
    window.__release = () => {
      Object.assign(window, { __held: false, __stage: null, __spent: null, __due: false });
      window.__rang = false;
      performance.now = own.now;
      window.requestAnimationFrame = own.request;
      window.cancelAnimationFrame = own.cancel;
      for (const callback of due.splice(0)) own.request(callback);
    };
    // A copy: the update itself is what the client applies the room's next change to.
    const copies = new WeakMap();
    window.__stage = null;
    window.__spent = null;
    window.__rang = false;
    for (const drawer of [EchoRenderer, PerspectiveView]) {
      const apply = drawer.prototype.applySnapshot;
      drawer.prototype.applySnapshot = function (snapshot, ...rest) {
        // Listed for the 0.6 s a spent piece is, by the clock the page is on, and once: the
        // next camera turns that clock back, and a piece listed again would go off again. Its
        // mark alone is put back on the chart, by `__frame`.
        if (window.__stage !== null && snapshot.tick >= window.__fromTick) {
          if (!copies.has(snapshot)) {
            const { pieces, marks } = window.__stage;
            copies.set(snapshot, {
              ...snapshot,
              ordnance: window.__rang ? snapshot.ordnance : [...snapshot.ordnance, ...pieces],
              marks: [...snapshot.marks, ...marks],
            });
          }
          snapshot = copies.get(snapshot);
          window.__due = true;
        }
        if (drawer === EchoRenderer) window.__chart = this;
        // A spent piece reads its bang's SIG, which no live mine or charge does.
        const spent = snapshot.ordnance.filter((o) => (o.kind === 1 || o.kind === 3) && o.sig > 33);
        // Held before it is applied, since a blast is born by the page's clock.
        if (drawer === PerspectiveView && !window.__held && (spent.length > 0 || window.__due)) {
          window.__listed = spent;
          window.__spent = spent.map(({ x, y, depth, kind, sig }) => ({ x, y, depth, kind, sig }));
          hold();
        }
        return apply.call(this, snapshot, ...rest);
      };
    }
  });

  /** A Caisson goes up over the trench and drops a charge, with the player's own mouse and key. */
  const dropped = async () => {
    // Out of the band it opens in, so that a charge set for the next band's station,
    // 1,000 m, goes off in open water.
    const first = (await hulls()).filter((u) => u.name === 'Caisson').at(-1);
    // No wall within 400 m of it, so every camera sees the blast.
    const [x, z] = [1460, 560];
    await look({ x: first.x, z: first.z, depthM: first.depthM }, { ...CAMERAS.home, deep: true });
    await page.waitForTimeout(1500);
    await page.mouse.click(C.x, C.y);
    await page.waitForTimeout(800);
    await shot('selected');
    await look({ x, z, depthM: 300 }, { ...CAMERAS.home, deep: true });
    await page.waitForTimeout(1500);
    await page.mouse.click(C.x, C.y, { button: 'right' });
    const deadline = Date.now() + 8 * 60_000;
    for (;;) {
      const now = (await hulls()).find((u) => u.id === first.id);
      if (now === undefined || Date.now() > deadline) throw new Error('the hull never got there');
      if (Math.hypot(now.x - x, now.z - z) < 60 && now.depthM < 390) break;
      await page.waitForTimeout(2000);
    }
    await shot('in-place');
    await page.keyboard.press('KeyC');
    await page.waitForTimeout(1500);
    await shot('dropped');
  };

  const probe = () => page.evaluate(() => window.__perspectiveProbe());
  const held = () => page.evaluate(() => window.__held === true);
  await page.waitForTimeout(6000);
  if (PAIR) {
    const world = '.game-under > *:not(.perspective-host) { visibility: hidden !important }';
    await page.addStyleTag({ content: world });
  }
  let warm = false;
  for (const [nth, { stage, cameras }] of TAKES.entries()) {
    const dir = `${OUT}/${stage}`;
    mkdirSync(dir, { recursive: true });
    if (stage === 'real') await dropped();
    else {
      await look({ x: SPOT.x, z: SPOT.y, depthM: SPOT.depth }, CAMERAS.home);
      // Every model is fetched and built, and every program linked, before it goes off.
      await page.waitForTimeout(warm ? 3000 : 12_000);
      // The floor's own shimmer runs on the page's clock, which starts with the page. Two
      // builds are only alike at one moment of it, so for a control it stands at the same one.
      const stands = PAIR || stage === 'none' ? 120_000 : null;
      const fromTick = PAIR ? PAIR_TICK(nth) : 0;
      await page.evaluate(
        ([stage, stands, fromTick]) =>
          Object.assign(window, { __stands: stands, __fromTick: fromTick, __stage: stage }),
        [staged(stage, nth), stands, fromTick]
      );
    }
    warm = true;
    const { programs: before } = await probe();
    const linksBefore = await page.evaluate(() => window.__links ?? null);
    const readings = [{ camera: 'before', programs: before, links: linksBefore }];
    for (let i = 0; i < 300 && !(await held()); i++) await page.waitForTimeout(300);
    if (!(await held())) throw new Error(`${stage}: nothing went off`);

    const spent = await page.evaluate(() => window.__spent);
    const from = stage === 'real' || stage === 'floor' ? spent[0] : SPOT;
    const at = { x: from.x, z: from.y, depthM: from.depth };
    const frame = async (ageMs, file) => {
      // Twice: the first frame takes the camera, the second draws from it.
      await page.evaluate((ageMs) => (window.__frame(ageMs), window.__frame(ageMs)), ageMs);
      if (file !== undefined) await page.screenshot({ path: `${dir}/${file}.png` });
    };
    const read = async (camera, ageMs) => {
      const { blasts, ordnance, drawCalls, triangles, programs } = await probe();
      const links = await page.evaluate(() => window.__links ?? null);
      readings.push({
        camera,
        ageMs,
        blasts,
        ordnance,
        drawCalls,
        triangles,
        programs,
        links,
      });
    };
    console.log(stage, 'held', JSON.stringify(spent));
    for (const name of cameras) {
      // A real one goes off far over its ground, so each camera looks at its own depth.
      const { deep, ...rest } = CAMERAS[name === 'clip' ? 'low' : name];
      const cam = { ...rest, deep: deep || stage === 'real' };
      if (name === 'clip') {
        for (let i = 0; i * CLIP.stepMs <= CLIP.endMs; i++) {
          await look(at, cam, cam.yawDeg - 10 + (i * CLIP.stepMs * 20) / CLIP.endMs);
          await frame(i * CLIP.stepMs, `clip-${String(i).padStart(3, '0')}`);
        }
      } else {
        await look(at, cam);
        // The marks over the world are laid again as the clock moves, so it moves a little
        // for the new camera before the first frame that is kept.
        for (const back of [90, 60, 30]) await frame(MOMENTS[0] - back);
        for (const ageMs of MOMENTS) {
          await frame(ageMs, `${name}-${String(ageMs).padStart(4, '0')}`);
          await read(name, ageMs);
        }
      }
    }
    // Past its life: nothing of it is drawn.
    await frame(8200);
    await read('gone', 8200);
    writeFileSync(`${dir}/readings.json`, `${JSON.stringify({ spent, readings }, null, 1)}\n`);
    console.log(stage, JSON.stringify(readings.at(-1)));
    await page.evaluate(() => window.__release());
  }
};
