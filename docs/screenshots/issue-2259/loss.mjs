// #2259 evidence, a drive.mjs --steps module: one Caisson of the opening fleet is ordered
// up into the Lid's sour water, which takes it in about two minutes: a real `Lost` from a
// real room, in lit water. The wreck lives 2.2 s and a software rasteriser takes seconds
// over a frame, so from the snapshot that carries the loss the page's clock and its
// animation frames are stepped from here. The room runs on, and nothing in the client knows.
//
//   LOSS_OUT=<dir> LOSS_PARK_M=360 LOSS_FILM=close,clip,home VIEW_W=1280 VIEW_H=760 \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 0 \
//     --url 'http://localhost:5173/?map=ventfront-divide' --steps docs/screenshots/issue-2259/loss.mjs
//
// LOSS_PARK_M is how far the camera stands when the hull goes, for the readings: the
// camera is moved to each strip's own distance after. SETTINGS_JSON='{"graphicsQuality":"low"}' takes Low,
// which draws nothing for a loss: its frames and readings are the control.
//
// LOSS_STAGE stages a building's loss instead, since nothing in a solo opening destroys
// one: `foundry` takes the seat's own Foundry out of the updates the page draws from, with
// the word the server sends for a loss, and `veil` (with --faction 1) first stands a Spore
// Veil there that the room never built, then takes it. Both rewrite what the page was
// sent, in the page, so every frame of them is staged and none is the server's.
import { writeFileSync } from 'node:fs';

const C = { x: Number(process.env.VIEW_W ?? 1440) / 2, y: Number(process.env.VIEW_H ?? 900) / 2 };
const OUT = process.env.LOSS_OUT ?? '/tmp/issue-2259';
const PARK_M = Number(process.env.LOSS_PARK_M ?? 360);
const FILM = (process.env.LOSS_FILM ?? 'close,clip,home').split(',');
const HULL = process.env.LOSS_HULL ?? 'Caisson';
const STAGE = process.env.LOSS_STAGE ?? '';
/** StructureKind and SelfEventKind, as packages/shared/src/types.ts numbers them. */
const FOUNDRY = 2;
const SPORE_VEIL = 7;
const LOST = 8;
/** Inside the Lid, above 150 m, where a hull bleeds after 20 s (docs/systems-depth.md §2). */
const SOUR_M = 110;
/** The five moments of a strip, and a clip's step: ten frames a second. */
const MOMENTS = [0, 400, 900, 1500, 2000];
const STEP_MS = 100;
const LIFE_MS = 2200;

const CAMERAS = {
  close: { distance: 360, pitchDeg: 38, yawDeg: 25, deep: true },
  home: { distance: 900, pitchDeg: 55, yawDeg: 0, deep: false },
  survey: { distance: 2600, pitchDeg: 62, yawDeg: 0, deep: false },
};

export default async ({ page, shot }) => {
  const look = (x, z, distance, pitchDeg, focusDepthM = null, yawDeg = 0) =>
    page.evaluate(
      ([x, z, distance, pitchDeg, focusDepthM, yawDeg]) =>
        window.__perspectiveCamera(x, z, distance, { pitchDeg, focusDepthM, yawDeg }),
      [x, z, distance, pitchDeg, focusDepthM, yawDeg]
    );
  const hull = (id) =>
    page.evaluate(
      ([id, name]) => {
        const units = window.__perspectiveLamps().units;
        const u =
          id === null
            ? units.filter((u) => u.name === name).at(-1)
            : units.find((u) => u.id === id);
        return u === undefined ? null : { id: u.id, x: u.xM, z: u.zM, depthM: u.depthM, hp: u.hp };
      },
      [id, HULL]
    );

  // The page is held the moment a snapshot carries a loss, inside the task that applied it.
  await page.evaluate(() => {
    const hold = () => {
      if (window.__held) return;
      window.__held = true;
      const t0 = performance.now();
      const due = [];
      window.__age = 0;
      performance.now = () => t0 + window.__age;
      window.requestAnimationFrame = (callback) => due.push(callback);
      window.cancelAnimationFrame = () => {};
      window.__frame = (ageMs) => {
        window.__age = ageMs;
        for (const callback of due.splice(0)) callback(performance.now());
      };
    };
    window.__hold = hold;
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

  // Programs the renderer holds, and links made (links-init.js), with the entity still alive.
  const counts = () =>
    page.evaluate(() => ({
      programs: window.__perspectiveProbe().programs,
      links: window.__links ?? null,
    }));
  let before = null;

  /** A building of the seat's own is taken out of what the page draws from, as a loss. */
  const stage = async () => {
    await page.waitForTimeout(6000);
    await page.evaluate(
      async ([veil, lost]) => {
        // The page's own modules, so the classes patched are the ones it drew with.
        // By the address the page loaded each from: after an edit the dev server serves a
        // module under a new query, and the bare path would be a second copy nothing runs.
        const loaded = (file) => {
          const entries = performance.getEntriesByType('resource');
          const entry = entries.find((r) => new URL(r.name).pathname === `/src/game/${file}`);
          if (entry === undefined) throw new Error(`the page never loaded ${file}`);
          return import(entry.name);
        };
        const { PerspectiveView } = await loaded('PerspectiveView.ts');
        const { EchoRenderer } = await loaded('EchoRenderer.ts');
        const stage = { add: null, lose: null, said: false, structures: [], seen: new WeakSet() };
        window.__stage = stage;
        const rewrite = (snapshot) => {
          if (stage.seen.has(snapshot)) return;
          stage.seen.add(snapshot);
          if (stage.add !== null) snapshot.structures = [...snapshot.structures, stage.add];
          stage.structures = snapshot.structures.map(({ id, kind, x, y, depth }) => ({
            id,
            kind,
            x,
            y,
            depth,
          }));
          if (stage.lose === null) return;
          const gone = snapshot.structures.find((structure) => structure.id === stage.lose);
          snapshot.structures = snapshot.structures.filter((s) => s.id !== stage.lose);
          if (gone === undefined || stage.said) return;
          stage.said = true;
          const loss = { structure: gone.kind, x: gone.x, y: gone.y };
          snapshot.selfEvents = [...snapshot.selfEvents, { kind: lost, unitId: gone.id, loss }];
        };
        for (const drawer of [EchoRenderer, PerspectiveView]) {
          const apply = drawer.prototype.applySnapshot;
          drawer.prototype.applySnapshot = function (snapshot, ...rest) {
            rewrite(snapshot);
            const result = apply.call(this, snapshot, ...rest);
            // Held here and not on the socket: a seat that sends nothing was never hooked.
            if (window.__perspectiveProbe().lossAt !== null) window.__hold();
            return result;
          };
        }
        window.__standVeil = (from) => {
          stage.add = { ...from, id: 9_000_001, kind: veil, x: from.x + 450, y: from.y + 450 };
          stage.add = { ...stage.add, queue: [], queueProgress: 0, buildProgress: 1 };
        };
      },
      [SPORE_VEIL, LOST]
    );
    const structures = () => page.evaluate(() => window.__stage.structures);
    const find = async (kind) => {
      // The seat's first update may be seconds off yet.
      for (let i = 0; i < 120; i++) {
        const found = (await structures()).find((structure) => structure.kind === kind);
        if (found !== undefined) return found;
        await page.waitForTimeout(500);
      }
      return undefined;
    };
    let target = await find(FOUNDRY);
    if (target !== undefined && STAGE === 'veil') {
      await page.evaluate(() => {
        const [from] = window.__stage.structures;
        // Every field a structure of the seat's carries, from one the room did send.
        window.__standVeil({ ...from, hp: 300, maxHp: 300, sig: 20 });
      });
      target = await find(SPORE_VEIL);
    }
    if (target === undefined) throw new Error(`nothing to stage for ${STAGE}`);
    await look(target.x, target.y, PARK_M, 55, target.depth);
    // Its model is fetched and built, and its programs linked, before it is lost.
    await page.waitForTimeout(20_000);
    await shot('standing');
    before = await counts();
    await page.evaluate((id) => (window.__stage.lose = id), target.id);
    for (let i = 0; i < 100; i++) {
      if (await page.evaluate(() => window.__held === true)) return;
      await page.waitForTimeout(300);
    }
    throw new Error('the staged loss never reached the view');
  };

  /** One Caisson is ordered up into the sour water, and on its way before it dies. */
  const lose = async () => {
    await page.waitForTimeout(6000);
    const first = await hull(null);
    if (first === null) throw new Error(`no ${HULL} in the opening fleet`);
    await look(first.x, first.z, 300, 55, first.depthM);
    await page.waitForTimeout(1500);
    await page.mouse.click(C.x, C.y);
    await page.waitForTimeout(800);
    await shot('selected');

    // Up, in open water just south of the yard, and a second point to be sent on to, both
    // inside what the rest of the fleet hears: where no ear is left the ground goes cold
    // (docs/ui-ux.md §4.5), and that would be the frame. The click is a point in the water at
    // the focus (docs/ui-ux.md §3.5).
    const below = { x: first.x, z: first.z + 250 };
    const away = { x: below.x + 800, z: below.z };
    await look(below.x, below.z, PARK_M, 55, SOUR_M);
    await page.waitForTimeout(1500);
    await page.mouse.click(C.x, C.y, { button: 'right' });
    console.log('ordered up', JSON.stringify({ first, below, away }));

    // It is sent on its way again when it has seconds left, so it is lost with way on.
    const deadline = Date.now() + 9 * 60_000;
    let sent = false;
    let held = false;
    let said = 0;
    while (Date.now() < deadline && !held) {
      held = await page.evaluate(() => window.__held === true);
      if (held) break;
      const now = await hull(first.id);
      if (now !== null && Date.now() - said > 15_000) {
        said = Date.now();
        console.log('hull', JSON.stringify(now));
      }
      if (now !== null && !sent && now.depthM < 150 && now.hp < 45) {
        await look(away.x, away.z, PARK_M, 55, SOUR_M);
        await page.waitForTimeout(600);
        await page.mouse.click(C.x, C.y, { button: 'right' });
        sent = true;
        before = await counts();
        console.log('sent on its way', JSON.stringify(now));
      }
      await page.waitForTimeout(400);
    }
    if (!held) throw new Error('no loss inside the deadline');
  };

  if (STAGE === '') await lose();
  else await stage();

  const probe = () => page.evaluate(() => window.__perspectiveProbe());
  const frame = async (ageMs, file) => {
    // Twice: the first frame takes the camera, the second draws from it.
    await page.evaluate((ageMs) => (window.__frame(ageMs), window.__frame(ageMs)), ageMs);
    if (file !== undefined) await page.screenshot({ path: `${OUT}/${file}.png` });
  };
  const at = (await probe()).lossAt;
  const readings = [];
  const read = async (label, ageMs) => {
    const p = await probe();
    readings.push({
      label,
      ageMs,
      wrecks: p.wrecks,
      hitParticles: p.hitParticles,
      drawCalls: p.drawCalls,
      programs: p.programs,
      // Counted by links-init.js, where a take runs under it.
      links: await page.evaluate(() => window.__links ?? null),
      hullScale: p.hullScale,
    });
  };
  console.log(
    'held at',
    JSON.stringify(at),
    'quality',
    JSON.stringify((await probe()).graphicsQuality)
  );

  for (const name of FILM) {
    const cam = CAMERAS[name === 'clip' ? 'close' : name];
    const aim = (yawDeg) =>
      look(at.x, at.z, cam.distance, cam.pitchDeg, cam.deep ? at.depthM : null, yawDeg);
    if (name === 'clip') {
      // The camera coming round the wreck as it goes down, a third of a degree a frame.
      for (let i = 0; i * STEP_MS < LIFE_MS; i++) {
        await aim(cam.yawDeg - 4 + i * 0.35);
        await frame(i * STEP_MS, `clip-${String(i).padStart(3, '0')}`);
      }
    } else {
      await aim(cam.yawDeg);
      for (const ageMs of MOMENTS) {
        await frame(ageMs, `${name}-${String(ageMs).padStart(4, '0')}`);
        await read(name, ageMs);
      }
    }
    console.log('filmed', name);
  }
  // Past its life: nothing of it is drawn.
  await frame(LIFE_MS + 100, 'gone');
  await read('gone', LIFE_MS + 100);
  await frame(LIFE_MS + 1300);
  await read('after', LIFE_MS + 1300);
  // Which links were a wreck's programs, by their place in the count (links-init.js).
  const wreckLinks = await page.evaluate(() => window.__wreckLinks ?? null);
  const record = { at, before, wreckLinks, readings };
  writeFileSync(`${OUT}/readings.json`, `${JSON.stringify(record, null, 1)}\n`);
  console.log(JSON.stringify(readings));
};
