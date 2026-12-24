/**
 * How much a leaf's veins flicker under a slowly sliding camera (#2280), from far.mjs's stills.
 *
 *   node docs/screenshots/issue-2280/step-1/gpu/flicker.mjs <before-dir> <after-dir>
 *
 * Each still moves the camera a quarter of a pixel, so it is slid back by as much and the forty
 * are laid over each other. A pixel of skin then keeps one luma, and one that shimmers does not:
 * its spread over the forty is the flicker. Read on the Abyssal Submersible, the broadest leaves
 * in the middle of the frame, and only where both trees are a hull and neither is a lamp.
 * BOXES='[[900,"Freighter",1235,1478,348,426]]' reads another roster's hulls (#2296): the distance,
 * a name, then x and y from and to.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { decodeRgb } from '../../../../../tools/hull-models/png.mjs';

const dirs = process.argv.slice(2);
if (dirs.length !== 2) throw new Error('usage: flicker.mjs <before-dir> <after-dir>');
const COMMUNE = [
  [900, 'leaf', 1122, 1172, 636, 654],
  [900, 'body', 1120, 1240, 580, 635],
  [1800, 'leaf', 1038, 1068, 586, 596],
  [1800, 'body', 1020, 1105, 552, 598],
];
const BOXES = process.env.BOXES ? JSON.parse(process.env.BOXES) : COMMUNE;

const readings = dirs.map((dir) => {
  const boxes = BOXES.map(([, , x0, x1, y0, y1]) => ({
    sum: new Float64Array((x1 - x0) * (y1 - y0)),
    squares: new Float64Array((x1 - x0) * (y1 - y0)),
  }));
  for (const distance of [900, 1800]) {
    const files = readdirSync(dir).filter((f) => f.includes(`-${distance}-`)).sort();
    if (files.length !== 40) throw new Error(`${dir} holds ${files.length} stills at ${distance} m`);
    for (const [i, file] of files.entries()) {
      const { width, pixels } = decodeRgb(readFileSync(`${dir}/${file}`));
      const luma = (x, y) => {
        const at = 3 * (y * width + x);
        return 0.2126 * pixels[at] + 0.7152 * pixels[at + 1] + 0.0722 * pixels[at + 2];
      };
      const whole = Math.ceil(i / 4);
      const part = whole - i / 4;
      for (const [b, [d, , x0, x1, y0, y1]] of BOXES.entries()) {
        if (d !== distance) continue;
        for (let y = y0; y < y1; y++)
          for (let x = x0; x < x1; x++) {
            const value = (1 - part) * luma(x - whole, y) + part * luma(x - whole + 1, y);
            const at = (y - y0) * (x1 - x0) + x - x0;
            boxes[b].sum[at] += value;
            boxes[b].squares[at] += value * value;
          }
      }
    }
  }
  return boxes.map(({ sum, squares }) => ({
    mean: sum.map((s) => s / 40),
    spread: squares.map((q, k) => Math.sqrt(Math.max(0, q / 40 - (sum[k] / 40) ** 2))),
  }));
});

for (const [b, [distance, part]] of BOXES.entries()) {
  const [before, after] = readings.map((boxes) => boxes[b]);
  const skin = [...before.mean.keys()].filter(
    (k) => Math.max(before.mean[k], after.mean[k]) > 25 && Math.max(before.mean[k], after.mean[k]) < 100
  );
  const of = ({ spread }) => {
    const sorted = skin.map((k) => spread[k]).sort((p, q) => p - q);
    return [0.5, 0.95].map((share) => sorted[Math.floor(share * (sorted.length - 1))].toFixed(2));
  };
  const [was, is] = [of(before), of(after)];
  console.log(
    `${distance} m, ${part}, ${skin.length} px: median ${was[0]} to ${is[0]}, 95th ${was[1]} to ${is[1]}`
  );
}
