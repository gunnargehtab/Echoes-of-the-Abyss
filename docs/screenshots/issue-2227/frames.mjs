// Issue #2227's cameras, as a run-game steps module: the Ventfront Divide's kelp shelf and
// open plain for the ridges, its middle vent field for the cracks, and gate 6's low and
// survey cameras, with the HUD on. README.md has the commands and what each frame is for.
//
// QUALITY=low|high takes one quality (default both, Low first, so no Low frame follows a
// High one). FRAMES=vents,shelf limits the cameras. HOLD is frames drawn before a shot.
// CLIP=1 with drive.mjs's RECORD_VIDEO=<dir> moves the camera over the ridges and then the
// cracks at High instead, for the clip. CLIP=stills takes the same move as numbered PNGs, a
// step each, which is how a software rasteriser takes it: it draws too slowly to record.
//
// Reduced motion holds the sway, the steam and the life, so two runs frame alike. The vents
// and the plain stand outside the fleet's hearing at the start of a match, so their frames
// want SETTINGS_JSON's `acousticVeil` at 0: that draws them as they stand once a hull hears
// them. A software rasteriser's frames are labelled so in readings.json and are never
// offered for acceptance; its millisecond fields measure the rasteriser.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// name, plan x, plan z, dolly, yaw, pitch. Every focus is the ground's. Home is the match's
// own opening dolly and pitch over the western start, and Low is tools/render-stack/
// capture.mjs's: at a fixed point and not the fleet's centre, which moves as the Harvester
// works, so a frame of one tree lies over a frame of another.
const POSES = [
  ['home', 1400, 1400, 2600, 0, 55],
  // The kelp shelf beside the base: the silt a player looks at most.
  ['shelf', 1150, 2050, 900, 0, 40],
  // The open plain west of the vents, at 2,600 m.
  ['plain', 3000, 1800, 1500, 0, 45],
  // The middle vent field, near and at issue-1853's Field camera.
  ['vents', 3950, 3400, 600, 0, 45],
  ['field', 3950, 3400, 1100, 0, 35],
  // Where the vent field's basalt gives out into the plain's silt.
  ['edge', 3950, 2800, 700, 0, 45],
  // The western reef: calm silt over Coral Ruins' own blocks.
  ['reef', 2580, 3300, 900, 0, 45],
  ['low', 1400, 1400, 3500, 0, 12],
  ['survey', 4000, 4000, 18000, 0, 88],
];
/** halo-cost.mjs's load: about 3.6 ms on the named GPU (gpuQueueLoad.ts). */
const QUEUE_STEPS = Number(process.env.QUEUE_STEPS ?? 24000);
const CLIP = [
  ['shelf', 1150, 2050, 900, 0, 40],
  ['shelf-turned', 1350, 1750, 700, 40, 30],
  ['field', 3950, 3400, 1100, 0, 35],
  ['vents', 3950, 3400, 600, 25, 45],
];

/** Hold the snow at one height, as issue-2216's module does: it sinks until the setting lands. */
const holdSnow = () => {
  const gl = [...document.querySelectorAll('canvas')]
    .find((c) => c.dataset.engine?.startsWith('three'))
    .getContext('webgl2');
  const sinks = new Map();
  let program = null;
  const { useProgram, drawArrays } = gl;
  gl.useProgram = (p) => {
    program = p;
    useProgram.call(gl, p);
  };
  gl.drawArrays = (...args) => {
    if (program !== null && args[0] === gl.POINTS) {
      if (!sinks.has(program)) sinks.set(program, gl.getUniformLocation(program, 'uSinkM'));
      const at = sinks.get(program);
      if (at !== null) gl.uniform1f(at, 0);
    }
    drawArrays.apply(gl, args);
  };
};

const aim = (page, [, x, z, distance, yawDeg, pitchDeg]) =>
  page.evaluate(
    (c) => window.__perspectiveCamera(c.x, c.z, c.distance, { ...c, focusDepthM: null }),
    { x, z, distance, yawDeg, pitchDeg }
  );

export default async ({ page, shot, recordingStartedMs }) => {
  // A software rasteriser draws a lit vent field at seconds a frame.
  page.setDefaultTimeout(300000);
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0);
  await page.waitForFunction(() => window.__perspectiveProbe().ventPlumes > 0);
  await page.waitForTimeout(3000);
  const renderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  });
  const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  const centre = await page.evaluate(() => window.__perspectiveProbe().ownCentre);
  assert.ok(centre && centre.x < 4000, 'a solo match seats the fleet in the west');
  const setQuality = async (quality) => {
    const drawn = await page.evaluate((q) => window.__perspectiveQuality(q), quality);
    assert.equal(drawn, quality, `the view draws ${drawn}, asked ${quality}`);
    await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding);
    await page.waitForFunction(() => window.__perspectiveProbe().ventPlumes > 0);
    await page.waitForTimeout(software ? 4000 : 1500);
  };
  const settle = async (label) => {
    await page.evaluate((l) => window.__perspectiveStation(l), label);
    await page.waitForFunction(
      (n) => {
        const p = window.__perspectiveProbe();
        return p.stationFrames >= n && (p.gpuTimer !== 'timing' || p.gpuFrames >= n);
      },
      Number(process.env.HOLD ?? (software ? 6 : 240))
    );
    return page.evaluate(() => window.__perspectiveProbe());
  };

  if (process.env.CLIP) {
    const stills = process.env.CLIP === 'stills';
    await setQuality('high');
    await aim(page, CLIP[0]);
    await page.waitForTimeout(2000);
    const mark = (what) =>
      console.log(`clip: ${what} ${((Date.now() - recordingStartedMs) / 1000).toFixed(1)} s in`);
    if (!stills) mark('starts');
    const steps = Number(process.env.CLIP_STEPS ?? (stills ? 40 : 90));
    if (stills) await page.evaluate(holdSnow);
    for (let leg = 1; leg < CLIP.length; leg++) {
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const ease = t * t * (3 - 2 * t);
        await aim(
          page,
          CLIP[leg].map((v, k) =>
            k === 0 ? 'clip' : CLIP[leg - 1][k] + (v - CLIP[leg - 1][k]) * ease
          )
        );
        if (stills) {
          await page.evaluate(() => window.__perspectiveStation('still'));
          await page.waitForFunction(() => window.__perspectiveProbe().stationFrames >= 1);
          await shot('clip');
        } else await page.waitForTimeout(Number(process.env.CLIP_STEP_MS ?? 40));
      }
      if (!stills) await page.waitForTimeout(1500);
    }
    if (!stills) mark('ends');
    if (!stills) await shot('clip-end');
    return;
  }

  await page.evaluate(holdSnow);
  const only = process.env.FRAMES?.split(',');
  const unpaced = process.env.UNPACED === '1';
  const readings = [];
  for (const quality of (process.env.QUALITY ?? 'low,high').split(',')) {
    await setQuality(quality);
    for (const pose of POSES) {
      if (only && !only.includes(pose[0])) continue;
      await aim(page, pose);
      const label = `${quality}-${pose[0]}`;
      const probe = await settle(label);
      const file = await shot(label);
      // Gate 6 reads GPU time queued as well (tools/render-stack/capture.mjs).
      let queued = null;
      if (probe.gpuTimer === 'timing' && unpaced) {
        await page.evaluate((s) => window.__perspectiveGpuQueue(s), QUEUE_STEPS);
        await page.waitForTimeout(400);
        const q = await settle(`${label}-queued`);
        await page.evaluate(() => window.__perspectiveGpuQueue(0));
        queued = { gpuMs: q.avgGpuMs, worstGpuMs: q.worstGpuMs, loadMs: q.gpuQueue.avgMs };
      }
      readings.push({
        quality,
        name: pose[0],
        camera: pose.slice(1),
        calls: probe.drawCalls,
        triangles: probe.triangles,
        avgGpuMs: probe.gpuTimer === 'timing' ? probe.avgGpuMs : null,
        queued,
      });
      writeFileSync(
        join(dirname(file), 'readings.json'),
        JSON.stringify({ renderer, software, unpaced, readings }, null, 1) + '\n'
      );
    }
  }
  for (const r of readings)
    console.log(
      `${r.quality} ${r.name}: ${r.calls} calls, ${r.triangles} triangles` +
        (r.queued === null ? '' : `, ${r.queued.gpuMs} ms queued`)
    );
};
