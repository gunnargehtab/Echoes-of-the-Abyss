/**
 * How bright the pale lips draw from above, over two sets of ../step-3/capture.mjs's `fleet` frames.
 *
 *   node docs/screenshots/issue-2248/step-4/lips.mjs <before>/fleet <built>/fleet
 *
 * The lips are found in the model and not in the frame: every triangle of a hull goes through the
 * `near` view's own camera, and a pixel is a lip's where `horn_pale` stands nearest. A rim one pixel
 * wide is left out, since the frame blends it with what lies beside it. Picking the pixels that
 * changed instead would leave out the shaded half of every lip and take in the drifting snow.
 */
import { existsSync, readFileSync } from 'node:fs';
import { readGlb } from '../../../../tools/hull-models/glb.mjs';
import { decodeRgb } from '../../../../tools/hull-models/png.mjs';

const dirs = process.argv.slice(2);
if (dirs.length !== 2) throw new Error('usage: lips.mjs <before>/fleet <built>/fleet');
const [WIDTH, HEIGHT, AWAY_M] = [1920, 1080, 250];
/** CONN_FOV_DEG (packages/frontend/src/game/readability.ts) and the home pitch. */
const [FOV, PITCH] = [40, 55].map((deg) => (deg * Math.PI) / 180);
const SCALE = HEIGHT / 2 / Math.tan(FOV / 2);
const HULLS =
  'Light Scout,Corvette,Cruiser,Harvester,Chorister,Acolyte,Precentor,Verger,Abyssal Submersible,Lure,Dredge,Thurible,Succentor,Treble';

/** The offsets of the frame's pixels a hull's lips fill. The game hangs a hull on its box's middle. */
const lipsOf = (slug) => {
  const { parts } = readGlb(`docs/concept-art/models/${slug}-directorate.glb`);
  const [low, high] = [Infinity, -Infinity].map((end) => [end, end, end]);
  for (const { positions } of parts)
    for (let i = 0; i < positions.length; i++) {
      low[i % 3] = Math.min(low[i % 3], positions[i]);
      high[i % 3] = Math.max(high[i % 3], positions[i]);
    }
  const at = (positions, i) => {
    const [x, y, z] = [0, 1, 2].map((axis) => positions[i + axis] - (low[axis] + high[axis]) / 2);
    const near = y * Math.sin(PITCH) + z * Math.cos(PITCH);
    const px = SCALE / (AWAY_M - near);
    const up = y * Math.cos(PITCH) - z * Math.sin(PITCH);
    return [WIDTH / 2 + x * px, HEIGHT / 2 - up * px, near];
  };
  const nearest = new Float32Array(WIDTH * HEIGHT).fill(-Infinity);
  const lip = new Uint8Array(WIDTH * HEIGHT);
  for (const { positions, material } of parts)
    for (let i = 0; i < positions.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((corner) => at(positions, i + corner));
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (area === 0) continue;
      const [x0, x1, y0, y1] = [0, 1].flatMap((axis) => {
        const ends = [a[axis], b[axis], c[axis]];
        const most = axis ? HEIGHT : WIDTH;
        return [Math.max(0, Math.floor(Math.min(...ends))), Math.min(most, Math.max(...ends))];
      });
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const [px, py] = [x + 0.5, y + 0.5];
          const u = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / area;
          const v = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const near = u * a[2] + v * b[2] + (1 - u - v) * c[2];
          const pixel = y * WIDTH + x;
          if (near <= nearest[pixel]) continue;
          nearest[pixel] = near;
          lip[pixel] = material === 'horn_pale' ? 1 : 0;
        }
    }
  const inside = [];
  for (let y = 1; y < HEIGHT - 1; y++)
    for (let x = 1; x < WIDTH - 1; x++) {
      const pixel = y * WIDTH + x;
      if ([0, -1, 1, -WIDTH, WIDTH].every((step) => lip[pixel + step])) inside.push(3 * pixel);
    }
  return inside;
};
const luma = (p, i) => 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];

console.log('| Hull | Pixels of lip | Mean luma, before to built |');
console.log('| --- | --- | --- |');
let ratios = 0;
for (const name of HULLS.split(',')) {
  const lips = lipsOf(name.toLowerCase().replace(/ /g, '-'));
  const [was, is] = dirs.map((dir) => {
    const file = `${dir}/${name.replace(/ /g, '')}-near.png`;
    if (!existsSync(file)) throw new Error(`no ${file}: take capture.mjs's fleet`);
    const { pixels } = decodeRgb(readFileSync(file));
    return lips.reduce((sum, i) => sum + luma(pixels, i), 0) / lips.length;
  });
  ratios += is / was;
  console.log(
    `| ${name} | ${lips.length.toLocaleString('en-GB')} | ${was.toFixed(0)} to ${is.toFixed(0)} |`
  );
}
console.log(`| All fourteen | | ${((ratios / 14) * 100).toFixed(0)} % of before |`);
