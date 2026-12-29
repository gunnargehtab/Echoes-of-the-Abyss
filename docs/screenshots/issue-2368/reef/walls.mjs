/**
 * The Kelp Labyrinth's walls with the reef at their foot switched in the page:
 * without it, as built, and at the two other strengths the owner was offered.
 *
 *   OUT_DIR=<dir> VIEW_W=1920 VIEW_H=1080 \
 *     node .claude/skills/run-game/scripts/drive.mjs --channel msedge \
 *     --url 'http://localhost:5173/?map=kelp-labyrinth' --out <dir> \
 *     --steps docs/screenshots/issue-2368/reef/walls.mjs
 *
 * WAYS="none built more every" takes some of the ways; WAYS=drawn switches
 * nothing, for a tree with no reef and for Low. HUD=1 leaves the HUD in, and
 * CAMS="corridor above" takes some of the cameras. CLIP=1 films the way through
 * the walls instead, as `<dir>/walls.mp4`, and wants UNPACED=1.
 *
 * FLEET=1 sends the opening hulls into the corridor first, by the order a right
 * click gives, and adds their cameras; `--faction 0` to 3 picks the navy.
 *
 * TIMES=1 with UNPACED=1 sends one hull over the inner wall's top, among the most
 * of the map's sources, and reads the queued GPU time there, as gate 6 does: from
 * as near as the camera goes, and through a lens five times as long.
 *
 * PLAN=<file> takes another map's cameras, places, way and ways from a module
 * (docs/screenshots/issue-2449/divide.mjs is one). PALETTES="deuteranopia tritanopia"
 * takes each picture again in those colour-vision palettes, in the same match.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const OUT = process.env.OUT_DIR;
const CLIP = process.env.CLIP === '1';
const HUD = process.env.HUD === '1';
const TIMES = process.env.TIMES === '1';
const FLEET = TIMES || process.env.FLEET === '1';
const PLAN = process.env.PLAN;
const plan = PLAN === undefined ? {} : await import(pathToFileURL(resolve(PLAN)).href);

/** `[x, z, distance, yaw, pitch, focus]`, the cameras #2368's walls were judged at and two more. */
const CAMS = plan.CAMS ?? {
  home: null,
  corridor: [2750, 2900, 700, 45, 12, 1500],
  arch: [2500, 2500, 900, 45, 8, 1000],
  above: [2500, 2500, 2000, 30, 35, 900],
  overview: [4000, 3400, 2600, 0, 28, 1500],
  oblique: [4000, 4300, 8200, 0, 34, 1800],
  outside: [3000, 6250, 1000, 20, 14, 1500],
  along: [3300, 5375, 900, 90, 12, 1500],
  near: [2560, 2900, 260, 60, 16, 1500],
  fleet: [2730, 2900, 700, 30, 25, 600],
};

/** Where the hulls go, the warships first, `[x, z, depth]`, and the camera each gives. */
const PLACES =
  plan.PLACES?.[TIMES ? 'times' : 'fleet'] ??
  (TIMES
    ? // Over the inner wall's top.
      { crowded: [2969, 4219, 600] }
    : {
        beside: [2640, 3078, 1400],
        deep: [2700, 3180, 1500],
        high: [2760, 2960, 600],
        far: [2900, 2760, 600],
      });
const EVERY = FLEET ? Object.keys(PLACES) : Object.keys(CAMS).filter((name) => name !== 'fleet');
const cameras = (process.env.CAMS ?? EVERY.join(' ')).split(/[\s,]+/);
const palettes = ['standard', ...(process.env.PALETTES?.split(/[\s,]+/) ?? [])];

/**
 * What each way changes: `REEF` says where the colonies stand, `WALL_REEF` how much light one throws,
 * and `worn` whether the map is drawn on worn ground (`ERODED_MAPS`), `oneWay` with every square of its
 * mesh split the plain ground's way, as it was before #2449. `lifted` draws a hull over a wall that is
 * drawn over it, as it was before #2453.
 */
const WAYS = {
  drawn: null,
  none: { reef: { STEP_M: 1e9 } },
  built: {},
  more: { light: { POWER: 16, HEIGHT_M: 120, RADIUS_M: 330 } },
  every: { light: { POWER: 9 }, reef: { EVERY: 1, SIZE: [0.4, 1.1] } },
  ...plan.WAYS,
};
const ways = (process.env.WAYS ?? (CLIP ? 'built' : 'none built')).split(/[\s,]+/);

/** The clip's way: from over the south wall, down into the corridor, to a colony, and on to the arch. */
const PATH = plan.PATH ?? [
  [4000, 3400, 2600, 0, 28, 1500],
  [3000, 3000, 1500, 30, 22, 1400],
  [2750, 2900, 700, 45, 12, 1500],
  [2560, 2900, 330, 62, 15, 1500],
  [2500, 2550, 700, 45, 9, 1150],
];

export default async ({ page, shot }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, { timeout: 120000 });
  await page.waitForTimeout(5000);
  mkdirSync(OUT, { recursive: true });
  // The world view, by way of the component that holds it, and the numbers the page itself runs: Vite
  // serves a module it has reloaded under a stamped address, and the bare one is then another copy.
  await page.evaluate(async () => {
    const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
    let node = document.querySelector('canvas');
    while (node && !key(node, '__reactFiber$')) node = node.parentElement;
    for (let fiber = node?.[key(node, '__reactFiber$')], up = 0; fiber && up < 60; up++, fiber = fiber.return)
      for (let hook = fiber.memoizedState, i = 0; hook && typeof hook === 'object' && i < 300; i++, hook = hook.next)
        for (const held of [hook.memoizedState, hook.memoizedState?.current, hook.memoizedState?.current?.renderer])
          if (held?.conn?.environment) window.__conn = held.conn;
          else if (typeof held?.moveTo === 'function') window.__client = held;
    const loaded = (part) =>
      performance.getEntriesByType('resource').map((r) => r.name).find((name) => name.includes(part));
    window.__worn = (await import(loaded('/src/game/seabed.ts'))).ERODED_MAPS;
    window.__settings = await import(loaded('/src/settings/store.ts'));
    const reef = loaded('/src/game/wallReef.ts');
    if (reef === undefined) return;
    const { REEF } = await import(reef);
    const lights = await (await fetch(loaded('/src/game/worldLights.ts'))).text();
    const { HIGH_GRAPHICS } = await import(/from "([^"]*shared[^"]*)"/.exec(lights)[1]);
    window.__reef = { REEF, LIGHT: HIGH_GRAPHICS.WALL_REEF, reef: { ...REEF }, light: { ...HIGH_GRAPHICS.WALL_REEF } };
  });
  if (!HUD || CLIP) {
    await page.evaluate(() => {
      document.querySelector('canvas').setAttribute('data-world', '');
      const style = document.createElement('style');
      style.textContent = 'body *{visibility:hidden!important}[data-world]{visibility:visible!important}';
      document.head.append(style);
    });
  }
  if (FLEET) Object.assign(CAMS, await sail(page));
  const own = await page.evaluate(() => window.__perspectiveProbe().ownCentre);
  const aim = async (cam, settle) => {
    await page.evaluate(
      ([x, z, d, yawDeg, pitchDeg, focusDepthM]) => window.__perspectiveCamera(x, z, d, { yawDeg, pitchDeg, focusDepthM }),
      cam ?? [own.x, own.y ?? own.z, 2600, 0, 55, null]
    );
    await page.waitForTimeout(settle);
  };
  if (CLIP) {
    await wear(page, WAYS[ways[0]]);
    await aim(PATH[0], 1500);
    await film(page, join(OUT, 'walls.mp4'));
    return;
  }
  // A camera at a time and each way in turn there, so a pair is a second or two apart.
  const readings = Object.fromEntries(ways.map((way) => [way, {}]));
  for (const name of cameras) {
    await aim(CAMS[name], 700);
    for (const way of ways) {
      Object.assign(readings[way], await wear(page, WAYS[way]));
      for (const palette of palettes) {
        if (palettes.length > 1) {
          await page.evaluate((palette) => window.__settings.saveSettings({ palette }), palette);
          await page.waitForTimeout(500);
        }
        await shot(palette === 'standard' ? `${way}-${name}` : `${way}-${name}-${palette}`);
      }
    }
  }
  if (TIMES) {
    await page.evaluate((steps) => window.__perspectiveGpuQueue(steps), Number(process.env.QUEUE_STEPS ?? 60000));
    for (const name of cameras) {
      await aim(CAMS[name], 700);
      for (const lens of [40, 8]) {
        await page.evaluate((deg) => {
          const { camera } = window.__conn;
          camera.fov = deg;
          camera.updateProjectionMatrix();
        }, lens);
        for (const way of [...ways, ...ways]) {
          await wear(page, WAYS[way]);
          // The sources over the hull's own cell, which each of its fragments reads.
          readings[way].there = await page.evaluate(([x, z]) => {
            const { texture, cols, cellM } = window.__conn.sources;
            return texture.image.data[(Math.floor(z / cellM) * cols + Math.floor(x / cellM)) * 4 + 1];
          }, CAMS[name]);
          ((readings[way].queuedMs ??= {})[`${name}, ${lens} degrees`] ??= []).push(await time(page, name));
        }
        await shot(`${name}-${lens}`);
      }
    }
    await page.evaluate(() => window.__perspectiveGpuQueue(0));
  }
  for (const way of ways) console.log(way, JSON.stringify(readings[way]));
  writeFileSync(join(OUT, 'readings.json'), `${JSON.stringify(readings, null, 1)}\n`);
};

/** The reef one way or another, stood again in the page, and what the view then draws. */
async function wear(page, change) {
  await page.evaluate((change) => {
    const [conn, held] = [window.__conn, window.__reef];
    if (change === null) return;
    if (change.lifted !== undefined) {
      // As it was before #2453: with no such ground to go by, a hull is lifted over the wall.
      window.__bare ??= conn.terrainGrid.bare;
      conn.terrainGrid.bare = change.lifted ? undefined : window.__bare;
      return;
    }
    Object.assign(held.REEF, held.reef, change.reef);
    Object.assign(held.LIGHT, held.light, change.light);
    if (change.worn !== undefined) {
      window.__worn?.[change.worn ? 'add' : 'delete'](conn.mapId);
      conn.rebuildTerrain();
      if (change.oneWay) {
        const { terrainMesh, terrainGrid: { vertsX, vertsZ } } = conn;
        const { index } = terrainMesh.geometry;
        for (let i = 0; i < (vertsX - 1) * (vertsZ - 1); i++) {
          const a = i + Math.floor(i / (vertsX - 1));
          index.array.set([a, a + vertsX, a + 1, a + 1, a + vertsX, a + vertsX + 1], i * 6);
        }
        index.needsUpdate = true;
      }
      return;
    }
    conn.rebuildDressing();
  }, change);
  await page.waitForTimeout(600);
  return page.evaluate(() => {
    const [conn, probe] = [window.__conn, window.__perspectiveProbe()];
    const growths = conn.lightSites.filter((site) => site.reef !== undefined);
    return {
      growths: growths.length,
      colonies: growths.filter((site) => site.reef > 0).length,
      lights: conn.worldLightCount,
      mostACell: conn.sources?.most,
      drawn: probe.graphicsQuality?.drawn,
      props: probe.props,
      propTriangles: probe.propTris,
      calls: probe.drawCalls,
      triangles: probe.triangles,
    };
  });
}

/** One queued reading of the frame's GPU time, `tools/render-stack/capture.mjs`'s way: a load ahead of it. */
async function time(page, name) {
  await page.evaluate((station) => window.__perspectiveStation(station), name);
  await page.waitForFunction(
    () => {
      const p = window.__perspectiveProbe();
      return p.stationFrames >= 240 && p.gpuFrames >= 240;
    },
    null,
    { timeout: 120000 }
  );
  return page.evaluate(() => +window.__perspectiveProbe().avgGpuMs.toFixed(2));
}

/** The opening hulls to their places, by the page's own client, and a camera on each once they lie still. */
async function sail(page) {
  const sent = await page.evaluate((places) => {
    const last = ({ name }) => ['Harvester', 'Light Scout'].indexOf(name);
    const order = [...window.__perspectiveLamps().units].sort(
      (a, b) => last(a) - last(b) || b.maxHp - a.maxHp || a.id - b.id
    );
    return places.flatMap(([name, [x, z, depth]], i) => {
      if (order[i] === undefined) return [];
      window.__client.moveTo([order[i].id], x, z, false, depth, true);
      return [{ name, id: order[i].id, hull: order[i].name }];
    });
  }, Object.entries(PLACES));
  const at = () =>
    page.evaluate((ids) => {
      const { units } = window.__perspectiveLamps();
      return ids.map((id) => units.find((unit) => unit.id === id)).map((u) => u && [u.xM, u.zM, u.depthM]);
    }, sent.map(({ id }) => id));
  let [last, now] = [null, null];
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(3000);
    [last, now] = [now, await at()];
    if (i > 5 && now.every((p, k) => p == null || p.every((v, j) => Math.abs(v - last[k][j]) < 1))) break;
  }
  const found = sent.map((hull, k) => ({ ...hull, at: now[k]?.map(Math.round) }));
  console.log('fleet', JSON.stringify(found));
  return Object.fromEntries(
    found.filter(({ at }) => at).map(({ name, at: [x, z, depth] }) => [name, [x, z, 170, 60, 22, depth]])
  );
}

/** The camera along `PATH` in 15 s, taken from the world's own canvas by the page's recorder. */
async function film(page, file) {
  const data = await page.evaluate(
    async ({ path, seconds }) => {
      const type = ['video/mp4;codecs=avc1.640033', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
      if (type === undefined) throw new Error('this browser records no mp4');
      const stream = document.querySelector('canvas[data-world]').captureStream(60);
      const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 60e6 });
      const parts = [];
      recorder.ondataavailable = (event) => parts.push(event.data);
      const at = (t) => {
        const u = Math.min(path.length - 1.0001, Math.max(0, t) * (path.length - 1));
        const [i, f] = [Math.floor(u), u % 1];
        const point = (k) => path[Math.min(path.length - 1, Math.max(0, k))];
        return path[0].map((_, j) => {
          const [a, b, c, e] = [point(i - 1)[j], point(i)[j], point(i + 1)[j], point(i + 2)[j]];
          return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f ** 2 + (3 * b - a - 3 * c + e) * f ** 3);
        });
      };
      recorder.start(500);
      const start = performance.now();
      await new Promise((done) => {
        const step = () => {
          const t = Math.min(1, (performance.now() - start) / 1000 / seconds);
          const eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
          const [x, z, d, yawDeg, pitchDeg, focusDepthM] = at(0.35 * t + 0.65 * eased);
          window.__perspectiveCamera(x, z, d, { yawDeg, pitchDeg, focusDepthM });
          if (t < 1) requestAnimationFrame(step);
          else setTimeout(done, 700);
        };
        requestAnimationFrame(step);
      });
      await new Promise((done) => {
        recorder.onstop = done;
        recorder.stop();
      });
      const bytes = new Uint8Array(await new Blob(parts, { type }).arrayBuffer());
      let text = '';
      for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(text);
    },
    { path: PATH, seconds: 15 }
  );
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(`clip: ${file}`);
}
