/**
 * How much of a hull flashes near white in ../capture.mjs's frames (#2268).
 *
 *   node docs/screenshots/issue-2248/step-2/glint.mjs <frame.png> [frame.png ...]
 *
 * A flat part mirrors the rig's rim light and reads as a lamp, and here a glow is loudness
 * (docs/graphics-standards.md, gate 3). Counted over the crop a hull fills 250 m off, 560 to 1360
 * by 380 to 720 of a 1920 x 1080 frame: the pixels under 0.4 of saturation, so no lamp, over a luma
 * of 140 and of 200 of 255. Compare a hull with itself at one camera, never two hulls.
 * BOX=x0,x1,y0,y1 is another crop, for a frame that holds a neighbour too.
 */
import { readFileSync } from 'node:fs';
import { decodeRgb } from '../../../../tools/hull-models/png.mjs';

const [X0, X1, Y0, Y1] = (process.env.BOX ?? '560,1360,380,720').split(',').map(Number);
const frames = process.argv.slice(2);
if (!frames.length) throw new Error('usage: glint.mjs <frame.png> [frame.png ...]');
for (const file of frames) {
  const { width, height, pixels } = decodeRgb(readFileSync(file));
  if (width !== 1920 || height !== 1080) throw new Error(`${file} is ${width} x ${height}`);
  const over = { 140: 0, 200: 0 };
  let most = 0;
  for (let y = Y0; y < Y1; y++)
    for (let x = X0; x < X1; x++) {
      const [r, g, b] = pixels.subarray(3 * (y * width + x), 3 * (y * width + x) + 3);
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const max = Math.max(r, g, b);
      if (max && (max - Math.min(r, g, b)) / max >= 0.4) continue;
      most = Math.max(most, luma);
      for (const limit of [140, 200]) if (luma > limit) over[limit]++;
    }
  console.log(`${file}: ${over[140]} px over 140, ${over[200]} over 200, brightest ${most.toFixed(0)}`);
}
