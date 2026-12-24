/**
 * How many pixels of a set of frames are near white, before and after (#2323).
 *
 *   node docs/screenshots/issue-2296/step-3/white.mjs <before-dir> <after-dir>
 *
 * Each folder holds ../step-1/frames.mjs's `silent`, `roster` or `yards` frames, taken with PITCH=18.
 * A pixel is near white over luma 200 of 255 with no more than 60 between its channels. A lamp's own
 * light is amber and is not, so what is counted is a surface mirroring the rig. It is the measure
 * step 2's run on the GTX 1070 took (../step-2/README.md, "The lamps' glass burns white side-on").
 */
import { readFileSync, readdirSync } from 'node:fs';
import { decodeRgb } from '../../../../tools/hull-models/png.mjs';

const dirs = process.argv.slice(2);
if (dirs.length !== 2) throw new Error('usage: white.mjs <before-dir> <after-dir>');
const nearWhite = (file) => {
  const { pixels } = decodeRgb(readFileSync(file));
  let count = 0;
  for (let i = 0; i < pixels.length; i += 3) {
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    if (Math.max(r, g, b) - Math.min(r, g, b) > 60) continue;
    if (0.2126 * r + 0.7152 * g + 0.0722 * b > 200) count++;
  }
  return count;
};
const names = readdirSync(dirs[0]).filter((name) => name.endsWith('.png'));
const sums = [0, 0];
for (const name of names) {
  const counts = dirs.map((dir) => nearWhite(`${dir}/${name}`));
  counts.forEach((count, i) => (sums[i] += count));
  console.log(`${name.replace('.png', '').padEnd(30)} ${counts[0]} to ${counts[1]}`);
}
console.log(`${names.length} frames: ${sums[0]} near white, ${sums[1]} after`);
