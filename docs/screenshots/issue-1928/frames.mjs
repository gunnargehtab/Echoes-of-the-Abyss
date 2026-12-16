// A hull's shadow on another hull (#1928), as a run-game steps module: the
// free-water crater at the three cameras docs/screenshots/issue-1799/README.md
// judges a look at, gate 6's fourth, and one more that looks at the hull a
// shadow falls on, with the HUD on. Low first, as the control, then High at
// the same five (docs/art-direction.md, "A hull's shadow on a hull").
//
// On the named GPU, headed and unpaced, which is the run whose GPU time is
// gate 6's:
//
//   UNPACED=1 SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}' \
//     VIEW_W=1920 VIEW_H=1080 node .claude/skills/run-game/scripts/drive.mjs \
//     --headed --channel msedge --url 'http://localhost:5173/?study=free-water' \
//     --out docs/screenshots/issue-1928/gpu/staged --steps docs/screenshots/issue-1928/frames.mjs
//
// QUALITY=low takes the control alone, FRAMES=home,shadow names cameras, and
// HULLS=4 waits for the staged fleet's fourth hull, and MODELS=5 for a staged
// structure beside it. QUEUE=0 skips the queued reading, for a run taken for
// its pixels.
// CLIP=1 with drive.mjs's RECORD_VIDEO=<dir> moves the camera from Home to
// Close at High instead, for the clip. Headless, a software rasteriser draws
// it: readings.json says so, and those frames are never offered for
// acceptance.
//
// The study's own fleet stands no hull behind another in a beam. The frames
// under gpu/staged were taken with staging.patch applied to the server, which
// is never committed: a Cruiser, with a Corvette and a Harvester up its mast
// beam, the Corvette between the lamp and the Harvester. gpu/bastion's are
// with staging-bastion.patch, which stands a Bastion under the Cruiser's mast
// beam. Every hull is staged under the Lid's 150 m, where none bleeds.
//
// OPEN=1 takes each High camera a second time with the drawn shadow handed to
// no reader (`__perspectiveCastShadow(false)`), on the same page: the pair
// differs by what the own models cast and by nothing else. POSE adds a camera
// of a run's own, as "name,x,z,dolly,yaw,pitch,focusDepth".
//
// The queued readings come last, every camera's after every unqueued one
// (#2168). On the named GPU the stall every camera after the first read was
// the last camera's queued load going off: while it is drawn the GPU falls
// behind the page, and the backlog stalls frames as it drains, 372 to 613 ms
// at Low and up to 106 ms at High. A 240-frame window after the load did not
// absorb it, and without the load no jump passed 10.6 ms (#2167).
//
// HOLD=1 tells a stall after a jump from the drive's own steps (#2087, #2150).
// Each reading opens before its act rather than after it, so no frame the act
// causes falls to the reading before. Each camera gains a reading standing
// still, opened before its screenshot, and the run one more, opened before
// the load goes off at its end. They go to readings.json's `held`. Every
// reading also gains the worst frame interval, `worstFrameMs`: a stall can
// fall between two conn frames rather than in one, as #1800's did at its
// close and survey cameras.
//
// TRACE_DIR=<dir> also records a Chrome trace of each of those windows, the
// GPU process included, as trace-<label>.json (it implies HOLD). A wait of the
// page's on the GPU process names the call it sat in, and the GPU process
// says what it was doing meanwhile. Tracing costs the page time, so the timing
// run is its own. A traced window holds TRACE_FRAMES frames, 60 unless set,
// since a stall comes in the first frames after its act and the file grows
// with every frame; a trace run names few cameras, and QUALITY=low
// FRAMES=home,close takes five windows.
//
// Reduced motion holds the camera's sway, every body at its loop's start and
// the snow where it hangs, so two runs frame alike. A pair read for its pixels
// also sets "waterDensity":0, which draws no snow at all.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// name, plan x, plan z, dolly, yaw, pitch, focus depth: the poses of
// docs/screenshots/issue-1799/README.md's Cameras table, gate 6's low, and
// the staged Harvester from the side its beam comes from.
const POSES = [
  ['home', 709, 1710, 1200, -34, 15, 300],
  ['close', 542, 1958, 420, -60, 2, 300],
  ['low', 2000, 2000, 1600, 0, 12, 850],
  ['survey', 2000, 2000, 10000, 0, 88, null],
  ['shadow', 600, 1875, 200, -70, 4, 280],
  ...(process.env.POSE
    ? [process.env.POSE.split(',').map((cell, i) => (i === 0 ? cell : Number(cell)))]
    : []),
];

/** halo-cost.mjs's load: about 3.6 ms on the named GPU (gpuQueueLoad.ts). */
const QUEUE_STEPS = Number(process.env.QUEUE_STEPS ?? 12000);

const TRACE_DIR = process.env.TRACE_DIR || null;
const HOLD = process.env.HOLD === '1' || TRACE_DIR !== null;
const TRACE_FRAMES = Number(process.env.TRACE_FRAMES ?? 60);
/**
 * What a trace records: the page's main thread, its collections and its waits
 * on the GPU process, and that process's own work, ANGLE's included. A wait
 * names a synchronous call; the GPU process says what it was doing meanwhile.
 */
const TRACE_CATEGORIES = [
  'devtools.timeline',
  'disabled-by-default-devtools.timeline',
  'disabled-by-default-devtools.timeline.frame',
  'blink.user_timing',
  'toplevel',
  'v8',
  'disabled-by-default-v8.gc',
  'gpu',
  'gpu.service',
  'disabled-by-default-gpu.service',
  'disabled-by-default-gpu.decoder',
  'gpu.angle',
  'cc',
  'viz',
  'ipc',
];

const aim = (page, [, x, z, distance, yawDeg, pitchDeg, focusDepthM]) =>
  page.evaluate(
    ({ x, z, distance, yawDeg, pitchDeg, focusDepthM }) =>
      window.__perspectiveCamera(x, z, distance, { yawDeg, pitchDeg, focusDepthM }),
    { x, z, distance, yawDeg, pitchDeg, focusDepthM }
  );

export default async ({ page, shot, recordingStartedMs }) => {
  // A software rasteriser draws the staging camera at seconds a frame.
  page.setDefaultTimeout(240000);
  // Hulls the fleet fields: three in the study's own, four once staged.
  const hullsStaged = Number(process.env.HULLS ?? 3);
  // Models the view must hold before a frame: the hulls, and a staged structure.
  const modelsStaged = Number(process.env.MODELS ?? hullsStaged);
  await page.waitForFunction((n) => window.__perspectiveProbe?.().modelBacked >= n, modelsStaged, {
    timeout: 120000,
  });
  // The props decode after the hulls: a frame before them is not the crater.
  await page.waitForFunction(() => window.__perspectiveProbe().props > 0, null, {
    timeout: 120000,
  });
  await page.waitForTimeout(3000);
  const { renderer, viewport } = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { renderer, viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio } };
  });
  const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  if (software) {
    console.log(
      'WARNING: a software rasteriser drew this capture. Its frames may guide a round and ' +
        'are never offered for acceptance; its millisecond fields measure the rasteriser.'
    );
  }
  const unpaced = process.env.UNPACED === '1';
  const hold = software ? 6 : 240;
  const held = (frames = hold) =>
    page.waitForFunction(
      (hold) => {
        const p = window.__perspectiveProbe();
        return p.stationFrames >= hold && (p.gpuTimer !== 'timing' || p.gpuFrames >= hold);
      },
      frames,
      { timeout: 600000 }
    );
  const settle = async (label) => {
    await page.evaluate((label) => window.__perspectiveStation(label), label);
    await held();
    return page.evaluate(() => window.__perspectiveProbe());
  };
  // HOLD's reading: opened before `act` runs, where `settle` opens after it,
  // so every frame the act causes is this reading's. The mark finds the act in
  // a trace.
  if (TRACE_DIR !== null) mkdirSync(TRACE_DIR, { recursive: true });
  const browser = page.context().browser();
  const around = async (label, act) => {
    if (TRACE_DIR !== null) {
      await browser.startTracing(page, {
        path: join(TRACE_DIR, `trace-${label}.json`),
        categories: TRACE_CATEGORIES,
      });
    }
    try {
      await page.evaluate((label) => window.__perspectiveStation(label), label);
      await page.evaluate((label) => performance.mark(`drive:${label}`), label);
      const done = await act();
      await held(TRACE_DIR === null ? hold : Math.min(hold, TRACE_FRAMES));
      return { probe: await page.evaluate(() => window.__perspectiveProbe()), done };
    } finally {
      if (TRACE_DIR !== null) await browser.stopTracing();
    }
  };
  // A still reading: what the drive's own step cost the page, at one camera.
  const still = [];
  const keepStill = (label, quality, after, probe) =>
    still.push({
      name: label,
      quality,
      after,
      stationFrames: probe.stationFrames,
      worstConnMs: probe.worstConnMs ?? null,
      worstConn: probe.worstConn ?? null,
      avgFrameMs: probe.avgFrameMs ?? null,
      worstFrameMs: probe.worstFrameMs ?? null,
    });
  // High's own bodies decode after the switch: a template a quality.
  const setQuality = async (quality) => {
    const drawn = await page.evaluate((q) => window.__perspectiveQuality(q), quality);
    assert.equal(drawn, quality, `the view draws ${drawn}, asked ${quality}`);
    await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding, null, {
      timeout: 120000,
    });
    await page.waitForFunction(
      (high) => {
        const probe = window.__perspectiveProbe();
        const jellies = probe.fixtureAssets['env-drift-jelly'] ?? 0;
        const manta = probe.fixtureAssets['env-rim-manta'] ?? 0;
        return high ? jellies > 0 && manta > 0 && (probe.farLanterns ?? 0) > 0 : jellies === 0;
      },
      quality === 'high',
      { timeout: 120000 }
    );
    await page.waitForTimeout(software ? 4000 : 1500);
  };

  // Each hull as a frame has it: its live SIG, where it stands, the box its
  // model takes on the screen, which is what a difference is read inside, and
  // the lamps it throws a beam from.
  const hulls = () =>
    page.evaluate(() => {
      const round = (v) => Number(v.toFixed(1));
      const { lights } = window.__perspectiveSearchlights();
      return window.__perspectiveLamps().units.map((hull) => {
        return {
          id: hull.id,
          name: hull.name,
          sig: hull.sig,
          xM: round(hull.xM),
          zM: round(hull.zM),
          depthM: round(hull.depthM),
          screen: hull.screen ?? null,
          beams: lights
            .filter((light) => light.hull === hull.id)
            .map((light) => ({
              lamp: light.lamp ?? 'bow',
              at: [round(light.x), round(light.y), round(light.z)],
              bearingDeg: round((Math.atan2(light.dx, -light.dz) * 180) / Math.PI),
              // Over the level is positive: a mast lamp looks up.
              riseDeg: round((Math.asin(light.dy) * 180) / Math.PI),
            })),
        };
      });
    });

  if (process.env.CLIP === '1') {
    // The clip: Home to Close at High, the camera moved a step a frame.
    await setQuality('high');
    const [from, to] = [POSES[0], POSES[1]];
    await aim(page, from);
    await page.waitForTimeout(2000);
    // Where the move starts and ends in the recording, to cut the clip by.
    const mark = (what) =>
      console.log(
        `clip: ${what} ${((Date.now() - (recordingStartedMs ?? Date.now())) / 1000).toFixed(1)} s in`
      );
    mark('the move starts');
    const steps = Number(process.env.CLIP_STEPS ?? 160);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const ease = t * t * (3 - 2 * t);
      await aim(
        page,
        from.map((v, k) => (k === 0 ? 'clip' : v + (to[k] - v) * ease))
      );
      await page.waitForTimeout(Number(process.env.CLIP_STEP_MS ?? 50));
    }
    mark('the move ends');
    await page.waitForTimeout(Number(process.env.CLIP_HOLD_MS ?? 5000));
    mark('the hold ends');
    await shot('clip-end');
    return;
  }

  const only = process.env.FRAMES?.split(',');
  const readings = [];
  let dir;
  const write = () =>
    writeFileSync(
      join(dir, 'readings.json'),
      JSON.stringify(
        { renderer, software, unpaced, viewport, readings, ...(HOLD ? { held: still } : {}) },
        null,
        2
      ) + '\n'
    );
  // Each unqueued reading by its label, for the queued pass to complete.
  const later = new Map();
  const take = async (quality, open = false) => {
    for (const pose of POSES) {
      const name = pose[0];
      if (only && !only.includes(name)) continue;
      const label = `${quality}-${name}${open ? '-open' : ''}`;
      let probe;
      if (HOLD) {
        ({ probe } = await around(label, () => aim(page, pose)));
        const shotTaken = await around(`${label}-shot`, () => shot(label));
        keepStill(`${label}-shot`, quality, 'shot', shotTaken.probe);
        dir = dirname(shotTaken.done);
      } else {
        await aim(page, pose);
        probe = await settle(label);
        dir = dirname(await shot(label));
      }
      const reading = {
        name,
        quality,
        // Whether the readers were handed what the own models cast.
        cast: !open,
        castBytes: probe.graphicsQuality?.castBytes ?? 0,
        passes: probe.passes,
        calls: probe.drawCalls,
        triangles: probe.triangles,
        camera: pose.slice(1),
        // Beams the frame draws, of the six it may.
        searchlights: probe.graphicsQuality?.searchlights ?? 0,
        hulls: await hulls(),
        // Whether the camera's sway and the bodies were held (reduced motion).
        sway: probe.sway ?? null,
        gpuTimer: probe.gpuTimer,
        // Unqueued, with its worst single frame, beside the queued reading: a
        // queued frame whose handover outlasts the load reads high
        // (docs/graphics-standards.md gate 6), so a worst frame is read both ways.
        avgGpuMs: probe.avgGpuMs,
        worstGpuMs: probe.worstGpuMs ?? null,
        // The page's side of the frame, unqueued: the conn view's CPU time.
        // The cast passes are six more walks of the scene there, which an
        // OPEN=1 pair prices against the same page without them (#1637).
        connMs: probe.avgConnMs ?? null,
        worstConnMs: probe.worstConnMs ?? null,
        // The worst interval between two frames: a stall the GPU process holds
        // can land there and in no conn frame (#2087).
        worstFrameMs: probe.worstFrameMs ?? null,
        // That worst frame by section, and what it linked or uploaded: what
        // names a stall after a jump (#2087, #2150).
        worstConn: probe.worstConn ?? null,
        // The queued pass fills these in.
        queued: null,
        insideBudget: null,
      };
      readings.push(reading);
      later.set(label, { reading, budgetMs: probe.graphicsQuality?.frameGpuBudgetMs ?? null });
      write();
    }
  };
  // Gate 6 reads GPU time queued as well (tools/render-stack/capture.mjs), at
  // the same cameras on the same page, after every unqueued reading (#2168).
  const takeQueued = async (quality, open = false) => {
    for (const pose of POSES) {
      const name = pose[0];
      if (only && !only.includes(name)) continue;
      const label = `${quality}-${name}${open ? '-open' : ''}`;
      const { reading, budgetMs } = later.get(label);
      if (reading.gpuTimer !== 'timing') continue;
      await aim(page, pose);
      // The view's first frames land before the window opens, as they did
      // when this reading followed the unqueued one at the same camera.
      await page.waitForTimeout(400);
      const q = await settle(`${label}-queued`);
      // Its scene's size too: the queued window opens a whole pass after the
      // unqueued one, so a scene that changed between them shows here.
      reading.queued = {
        gpuMs: q.avgGpuMs,
        worstGpuMs: q.worstGpuMs,
        loadMs: q.gpuQueue.avgMs,
        triangles: q.triangles,
        calls: q.drawCalls,
      };
      // High's budget, read queued and unpaced on the named GPU (gate 6).
      reading.insideBudget =
        quality === 'high' && budgetMs !== null && unpaced
          ? reading.queued.gpuMs <= budgetMs
          : null;
      write();
    }
  };

  const qualities = (process.env.QUALITY ?? 'low,high').split(',');
  const pass = async (each) => {
    for (const quality of qualities) {
      await setQuality(quality);
      await each(quality);
      if (quality === 'high' && process.env.OPEN === '1') {
        // The control: every beam as it is, and no reader handed a tile.
        assert.equal(await page.evaluate(() => window.__perspectiveCastShadow(false)), false);
        await each(quality, true);
        await page.evaluate(() => window.__perspectiveCastShadow(true));
      }
    }
  };
  await pass(take);
  // The queued pass comes last: while the load is drawn the GPU falls behind
  // the page, and the backlog stalls frames well after the load goes off.
  // At Low on the named GPU a 240-frame window after it did not absorb it:
  // the next jump still read 99.8 and 358.1 ms (#2167, #2168).
  if (process.env.QUEUE !== '0' && readings.some((reading) => reading.gpuTimer === 'timing')) {
    await page.evaluate((steps) => window.__perspectiveGpuQueue(steps), QUEUE_STEPS);
    await pass(takeQueued);
    const off = () => page.evaluate(() => window.__perspectiveGpuQueue(0));
    if (HOLD) {
      const { probe: quiet } = await around('queue-off', off);
      keepStill('queue-off', qualities.at(-1), 'queue-off', quiet);
      write();
    } else {
      await off();
    }
  }
  // Low throws no beam, at any camera (docs/art-direction.md, "Two layers, two laws").
  // And the fleet is whole in every frame: a hull staged in the Lid bleeds out
  // inside four minutes, and the frames after it show a fleet that is not there.
  for (const reading of readings) {
    assert.equal(
      reading.hulls.length,
      hullsStaged,
      `${reading.quality}-${reading.name} holds ${reading.hulls.length} hulls`
    );
    // A frame with beams draws what stands in them first, and its control none.
    if (reading.quality === 'high' && reading.searchlights > 0) {
      assert.equal(reading.passes.includes('high-cast'), reading.cast, `${reading.name} cast`);
    }
    if (reading.quality === 'low') {
      assert.equal(reading.searchlights, 0, `low-${reading.name} throws a beam`);
    }
  }
};
