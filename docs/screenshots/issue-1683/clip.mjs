/**
 * #1683's moving-camera clip, a run-game `--steps` module: the camera goes
 * from the opening pose (§9's H) down to the low court (§9's L) and holds,
 * or out to another end (`TO`, below).
 *
 *   RECORD_VIDEO=<dir> VIEW_W=1920 VIEW_H=1080 \
 *     node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
 *     --url 'http://localhost:5173/?arch-study=1' --out <dir> \
 *     --steps docs/screenshots/issue-1683/clip.mjs
 *
 * The driver records the whole session, the title and the briefing included,
 * so the module writes the move's wall-clock start and end beside the video
 * and the README's ffmpeg line cuts the clip from them. Dev-loop's look work asks one clip of
 * the camera moving beside the stills; a clip from a software rasteriser
 * guides and is never offered for acceptance, as its stills are not.
 *
 * The move is paced by the page's own frames, not by a timer here: each pose
 * is set inside a `requestAnimationFrame`, so a slow rasteriser drops no
 * step and only plays the move slower.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.env.CLIP_OUT ?? process.env.RECORD_VIDEO ?? '.';
const TAG = process.env.TAG ?? 'clip-H-to-L';
/**
 * §9's L: focus (2550, 2750) at 1,450 m, 650 m out, pitch 12°. `TO` names
 * another end, "x,z,distance,pitch,depth" with `seabed` for a focus on the
 * ground: §9's S is `TO=2500,2000,6500,55,seabed`, the pull-out §11's "S"
 * clause is watched on (no surface shimmers in motion).
 */
const TO = process.env.TO?.split(',') ?? null;
const LOW =
  TO === null
    ? { x: 2550, z: 2750, distance: 650, pitchDeg: 12, focusDepthM: 1450 }
    : {
        x: Number(TO[0]),
        z: Number(TO[1]),
        distance: Number(TO[2]),
        pitchDeg: Number(TO[3]),
        focusDepthM: TO[4] === 'seabed' ? null : Number(TO[4]),
      };
const HOLD_MS = Number(process.env.HOLD_MS ?? 2000);
const STEPS = Number(process.env.STEPS ?? 120);

export default async ({ page }) => {
  const started = Date.now();
  const result = await page.evaluate(
    async ({ low, holdMs, steps }) => {
      for (;;) {
        const p = window.__perspectiveProbe?.();
        if (p && p.modelBacked === 6 && typeof window.__echoClock === 'function') break;
        await new Promise((r) => setTimeout(r, 100));
      }
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      const hold = (ms) => new Promise((r) => setTimeout(r, ms));
      const opening = window.__perspectiveProbe();
      const from = {
        x: opening.focus.xM,
        z: opening.focus.zM,
        distance: opening.distance,
        pitchDeg: opening.pitchDeg,
      };
      const marks = { modelsMs: performance.now(), tickAtModels: window.__echoClock() };
      await hold(holdMs);
      marks.moveStartMs = performance.now();
      marks.moveStartWall = Date.now();
      marks.tickAtMoveStart = window.__echoClock();
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const s = t * t * (3 - 2 * t);
        const mix = (a, b) => a + (b - a) * s;
        window.__perspectiveCamera(
          mix(from.x, low.x),
          mix(from.z, low.z),
          mix(from.distance, low.distance),
          {
            pitchDeg: mix(from.pitchDeg, low.pitchDeg),
            yawDeg: 0,
            focusDepthM: low.focusDepthM,
          }
        );
        await frame();
      }
      marks.moveEndMs = performance.now();
      marks.moveEndWall = Date.now();
      marks.tickAtMoveEnd = window.__echoClock();
      await hold(holdMs);
      marks.endMs = performance.now();
      let renderer = 'unavailable';
      const gl = document.querySelector('.perspective-host canvas').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      return { from, marks, renderer, landmarkTris: window.__perspectiveProbe().landmarkTris };
    },
    { low: LOW, holdMs: HOLD_MS, steps: STEPS }
  );
  const ended = Date.now();
  // The recording began with the browser context, and the driver prints when
  // ("recording started at"). The move's two wall-clock marks less that time
  // are where the README's ffmpeg line cuts.
  const { marks } = result;
  const record = {
    ...result,
    steps: STEPS,
    holdMs: HOLD_MS,
    to: LOW,
    stepsStartedAt: new Date(started).toISOString(),
    stepsEndedAt: new Date(ended).toISOString(),
    moveStartedAt: new Date(marks.moveStartWall).toISOString(),
    moveEndedAt: new Date(marks.moveEndWall).toISOString(),
    moveSeconds: +((marks.moveEndMs - marks.moveStartMs) / 1000).toFixed(2),
    heldFromSeconds: +((marks.endMs - marks.modelsMs) / 1000).toFixed(2),
  };
  writeFileSync(join(OUT, `${TAG}.json`), `${JSON.stringify(record, null, 2)}\n`);
  console.log(
    `clip: models at tick ${marks.tickAtModels}, move ticks ${marks.tickAtMoveStart}–${marks.tickAtMoveEnd} ` +
      `(${record.moveSeconds} s), ${record.heldFromSeconds} s from the six models to the end, ` +
      `landmark ${result.landmarkTris} triangles, ${result.renderer}`
  );
};
