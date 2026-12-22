// Issue #2216's baseline, as a run-game steps module. The scene is the free-water crater
// (?study=free-water): the owner's frame is its opening pose at High, 1920 x 1080, cropped
// to x 874-1234, y 314-951 and shown at 3x. OWNER below stops at y 871, the dock's top edge.
// Run it through the command in README.md, which sets the environment it needs.
//
// Reduced motion holds the sway, the steam and the crater's life, and a fresh
// room stands the fleet where the map puts it, so two runs frame alike. The module checks
// the fleet's stand before every shot and throws if a hull has moved.
//
// QUALITY=low|high takes one quality (default both, Low first, so no Low frame follows a
// High one). FRAMES=home,close limits the cameras. HOLD is frames drawn before a shot.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { decodeRgb, encodeRgb } from '../../../tools/hull-models/png.mjs';

// name, plan x, plan z, dolly, yaw, pitch, focus depth (null: the seabed).
const STAGED = {
  // staging-deep.patch: two turned Corvettes over the bowl, at 1,350 m and 900 m.
  deep: [['deep', 1325, 2375, 620, -34, 28, 1150]],
  // staging-turned.patch: two beside the vents, at 300 m and 540 m, turned, from overhead.
  turned: [['turned', 530, 2060, 420, 0, 84, 560]],
};
const POSES = STAGED[process.env.STAGING] ?? [
  // The owner's eye line (Home's yaw and pitch), dollied in on scout, vents and Corvette.
  ['vent-close', 598, 1950, 430, -34, 15, 450],
  // The same subject from a low pitch: hull, gap and shadow edge-on.
  ['vent-low', 598, 1950, 430, -34, 10, 400],
  // The Corvette from the vent's side of it: the flank a source beside it lights.
  ['vent-side', 625, 2125, 230, -120, 6, 330],
  // docs/screenshots/issue-1801/frames.mjs's four: the look cameras and gate 6's low.
  ['home', 709, 1710, 1200, -34, 15, 300],
  ['close', 542, 1958, 420, -60, 2, 300],
  ['low', 2000, 2000, 1600, 0, 12, 850],
  ['survey', 2000, 2000, 10000, 0, 88, null],
];
/** The owner's window onto home, frame pixels, x1 and y1 exclusive as framediff's boxes. */
const OWNER = [874, 314, 1234, 871];
/**
 * The snow sinks for the few frames before the page takes its reduced-motion setting, so
 * each run holds it at its own sub-pixel height, and that was the whole difference between
 * two runs. This writes `uSinkM` (water.ts, MarineSnow) as 0 before every point draw of the
 * page's own context, so the snow stands at one height in every run. SNOW=free leaves it.
 */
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
const FLEET = { 'Light Scout': [625, 1875], Corvette: [625, 2125], Harvester: [375, 1875] };

function cropOwner(from, to, scale = 3) {
  const { width, pixels } = decodeRgb(readFileSync(from));
  const [x0, y0, x1, y1] = OWNER;
  const [w, h] = [(x1 - x0) * scale, (y1 - y0) * scale];
  const out = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const at = ((y0 + Math.floor(y / scale)) * width + x0 + Math.floor(x / scale)) * 3;
      for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = pixels[at + c];
    }
  writeFileSync(to, encodeRgb(w, h, out));
}

export default async ({ page, shot }) => {
  page.setDefaultTimeout(300000);
  const hold = Number(process.env.HOLD ?? 6);
  const only = process.env.FRAMES?.split(',');
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3);
  await page.waitForFunction(() => window.__perspectiveProbe().props > 0);
  const renderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  });
  const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  if (process.env.SNOW !== 'free') await page.evaluate(holdSnow);
  const readings = [];
  for (const quality of (process.env.QUALITY ?? 'low,high').split(',')) {
    const drawn = await page.evaluate((q) => window.__perspectiveQuality(q), quality);
    assert.equal(drawn, quality, `the view draws ${drawn}, asked ${quality}`);
    await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding);
    // High alone stands the vents and the crater's own life; wait for the last to decode.
    if (quality === 'high')
      await page.waitForFunction(
        () => (window.__perspectiveProbe().fixtureAssets['env-rim-manta'] ?? 0) > 0
      );
    await page.waitForTimeout(6000);
    for (const [name, x, z, distance, yawDeg, pitchDeg, focusDepthM] of POSES) {
      if (only && !only.includes(name)) continue;
      await page.evaluate((c) => window.__perspectiveCamera(c.x, c.z, c.distance, c), {
        x,
        z,
        distance,
        yawDeg,
        pitchDeg,
        focusDepthM,
      });
      await page.evaluate((l) => window.__perspectiveStation(l), `${quality}-${name}`);
      await page.waitForFunction((n) => window.__perspectiveProbe().stationFrames >= n, hold);
      const { probe, units, tick } = await page.evaluate(() => ({
        probe: window.__perspectiveProbe(),
        units: window.__perspectiveLamps().units,
        tick: window.__echoClock(),
      }));
      assert.equal(probe.sway, 'held', 'reduced motion is off: the camera sways');
      for (const u of process.env.STAGING ? [] : units) {
        const [ux, uz] = FLEET[u.name];
        const off = Math.hypot(u.xM - ux, u.zM - uz) + Math.abs(u.depthM - 300);
        assert.ok(off < 0.5, `${u.name} stands ${off.toFixed(2)} m off its start`);
      }
      const file = await shot(`${quality}-${name}`);
      if (name === 'home') cropOwner(file, join(dirname(file), `owner-crop-${quality}.png`));
      readings.push({
        quality,
        name,
        tick,
        camera: { x, z, distance, yawDeg, pitchDeg, focusDepthM },
        eye: probe.eye,
        calls: probe.drawCalls,
        triangles: probe.triangles,
        shadowTiles: probe.graphicsQuality?.groundShadowTiles,
        passes: probe.passes,
        units: units.map((u) => [u.name, u.xM, u.zM, u.depthM, u.sig, u.screen]),
      });
      writeFileSync(
        join(dirname(file), 'readings.json'),
        JSON.stringify({ renderer, software, readings }, null, 1) + '\n'
      );
    }
  }
};
