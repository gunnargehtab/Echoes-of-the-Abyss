/**
 * How many layers of dust a pixel of the scatter pass draws, by camera and second of the fall
 * (#2429). A layer is that whole pass, a quarter of the frame's pixels, and it is all the dust
 * costs a GPU. Counted, so it needs none. The puffs and every number are the client's own
 * (fallDust.ts); how a puff moves and how far out it is drawn is a copy of its vertex program's
 * arithmetic, so what changes there changes here.
 *
 *   cd packages/frontend && node --import tsx --import ./test/support/viteAssets.mjs \
 *     ../../docs/screenshots/issue-2429/layers.mjs
 */
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const root = new URL('../../../packages/frontend/', import.meta.url);
const from = createRequire(new URL('package.json', root));
const { Color, PerspectiveCamera, Vector3 } = await import(
  new URL('node_modules/three/build/three.module.js', root).href
);
const { DEPTH_VISUAL_M_PER_M: DRAWN, HIGH_GRAPHICS } = await import(
  pathToFileURL(from.resolve('@echoes/shared')).href
);
const { fallDustPuffs, PUFF_STRIDE, UNSEEN } = await import(
  new URL('src/game/fallDust.ts', root).href
);
const { SILT_COLOR } = await import(new URL('src/game/siltPlume.ts', root).href);
const { LID_GLOW } = await import(new URL('src/game/palette.ts', root).href);

/** The arch's foot, and fall.mjs's cameras: x, z, distance, pitch, yaw, the depth looked at. */
const foot = [2265, 2835].map((x) => new Vector3(x, -1600 * DRAWN, 2250));
const puffs = fallDustPuffs(foot, new Vector3(0, 0, 1));
const POSE = {
  H: [2550, 2553, 2600, 55, 0, 1500],
  S: [2500, 2000, 6500, 55, 0, 1500],
  L: [2550, 2750, 650, 12, 0, 1450],
  T: [2550, 2300, 900, 89, 0, 1500],
  F: [2330, 2265, 330, 16, 14, 1430],
  N: [2550, 2420, 260, 12, 0, 1400],
  I: [2550, 2300, 120, 20, 40, 1450],
};
const SECONDS = [1, 2, 4, 6, 8, 10, 12, 15, 18];
/** One pixel in twenty along each side of the frame. */
const [COLS, ROWS] = [96, 54];
const PASS_PX = 960 * 540;

/** The light a puff sends through its heart at a depth, before it fades: the program's own terms. */
const { LID, FALL_DUST } = HIGH_GRAPHICS;
const lid = new Color(LID_GLOW).multiplyScalar(LID.IRRADIANCE);
const facing = LID.HORIZON + (1 - LID.HORIZON) * FALL_DUST.FACING;
const brightest = Math.max(...lid.multiply(SILT_COLOR).toArray()) * facing * FALL_DUST.ALBEDO;

console.log(`layers of the pass, a second   ${SECONDS.map((s) => `${s} s`.padStart(6)).join('')}   most, in fragments`);
for (const [name, [x, z, distance, pitch, yaw, depthM]] of Object.entries(POSE)) {
  const rad = Math.PI / 180;
  const focus = new Vector3(x, -depthM * DRAWN, z);
  const eye = new Vector3(
    Math.sin(yaw * rad) * Math.cos(pitch * rad),
    Math.sin(pitch * rad),
    Math.cos(yaw * rad) * Math.cos(pitch * rad)
  )
    .multiplyScalar(distance)
    .add(focus);
  const camera = new PerspectiveCamera(40, 16 / 9, 10, 60_000);
  camera.position.copy(eye);
  camera.lookAt(focus);
  camera.updateMatrixWorld(true);
  const rays = Array.from({ length: COLS * ROWS }, (_, i) =>
    new Vector3(
      (((i % COLS) + 0.5) / COLS) * 2 - 1,
      ((Math.floor(i / COLS) + 0.5) / ROWS) * 2 - 1,
      0.5
    )
      .unproject(camera)
      .sub(eye)
      .normalize()
  );
  const layers = SECONDS.map((second) => {
    let covered = 0;
    for (let at = 0; at < puffs.length; at += PUFF_STRIDE) {
      const [hx, hy, hz, starts, outX, outZ, climbs, sinks, lasts, first, last, , shows] =
        puffs.subarray(at, at + PUFF_STRIDE);
      const t = Math.max(0, (second - starts) / lasts);
      if (second <= shows || t >= 1) continue;
      const left = 1 - t;
      const slowing = 1 - left * left;
      const gone = 1 - left ** 3;
      const heart = new Vector3(
        hx + outX * gone,
        hy + climbs * slowing - sinks * t * t * (3 - 2 * t),
        hz + outZ * gone
      );
      const up = Math.min(1, (second - shows) / FALL_DUST.SHOWS_S);
      const light =
        brightest *
        Math.exp(heart.y / DRAWN / LID.FALLOFF_M) *
        (up * up * (3 - 2 * up)) *
        left ** 1.5;
      if (light <= UNSEEN) continue;
      const reach =
        (first + (last - first) * slowing) * Math.sqrt(1 - (UNSEEN / light) ** 0.4);
      const to = heart.sub(eye);
      const far = to.length();
      if (far <= 1.1 * reach) {
        covered += rays.length;
        continue;
      }
      const ahead = to.divideScalar(far);
      const side = new Vector3().crossVectors(ahead, new Vector3(0, 1, 0)).normalize();
      const over = new Vector3().crossVectors(side, ahead);
      const cover = (reach * far) / Math.sqrt(far * far - reach * reach);
      for (const ray of rays) {
        const along = ray.dot(ahead);
        if (along <= 0) continue;
        const a = Math.abs((ray.dot(side) * far) / along);
        const b = Math.abs((ray.dot(over) * far) / along);
        // An eight-sided shape round the disc, flat to its sides and its corners.
        if (Math.max(a, b) <= cover && (a + b) * Math.SQRT1_2 <= cover) covered++;
      }
    }
    return covered / rays.length;
  });
  const most = Math.max(...layers);
  console.log(
    `${name}                              ${layers.map((l) => l.toFixed(1).padStart(6)).join('')}   ${((most * PASS_PX) / 1e6).toFixed(1)} million`
  );
}
