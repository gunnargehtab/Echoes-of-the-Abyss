/**
 * How bright the pale lips draw from above, over two sets of ../step-3/capture.mjs's `fleet` frames.
 *
 *   node docs/screenshots/issue-2248/step-4/lips.mjs <before>/fleet <built>/fleet
 *
 * Between #2318's two trees one number moved, the pale edge's, so on a hull the pixels that changed are
 * its lips: those that lost 3 or more of 255 in luma, in a box the hull's own length and a tenth more.
 * A mote that drifts through is a handful of pixels beside a hull's hundreds.
 */
import { existsSync, readFileSync } from 'node:fs';
import { readGlb } from '../../../../tools/hull-models/glb.mjs';
import { decodeRgb } from '../../../../tools/hull-models/png.mjs';

const dirs = process.argv.slice(2);
if (dirs.length !== 2) throw new Error('usage: lips.mjs <before>/fleet <built>/fleet');
/** A metre of hull at 250 m in a frame 1,920 px wide. */
const PX_PER_M = 6.03;
const HULLS =
  'Light Scout,Corvette,Cruiser,Harvester,Chorister,Acolyte,Precentor,Verger,Abyssal Submersible,Lure,Dredge,Thurible,Succentor,Treble';

const lengthOf = (slug) => {
  let [low, high] = [Infinity, -Infinity];
  for (const { positions } of readGlb(`docs/concept-art/models/${slug}-directorate.glb`).parts)
    for (let i = 0; i < positions.length; i += 3)
      [low, high] = [Math.min(low, positions[i]), Math.max(high, positions[i])];
  return high - low;
};
const luma = (p, i) => 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];

console.log('| Hull | Pixels of lip | Mean luma, before to built |');
console.log('| --- | --- | --- |');
let ratios = 0;
for (const name of HULLS.split(',')) {
  const [before, built] = dirs.map((dir) => {
    const file = `${dir}/${name.replace(/ /g, '')}-near.png`;
    if (!existsSync(file)) throw new Error(`no ${file}: take capture.mjs's fleet`);
    return decodeRgb(readFileSync(file));
  });
  const { width, height } = before;
  const half = lengthOf(name.toLowerCase().replace(/ /g, '-')) * PX_PER_M * 0.55;
  const [rows, columns] = [Math.min(half, height / 2), Math.min(half, width / 2)].map(Math.floor);
  const sums = [0, 0];
  let own = 0;
  for (let y = height / 2 - rows; y < height / 2 + rows; y++)
    for (let x = width / 2 - columns; x < width / 2 + columns; x++) {
      const i = 3 * (y * width + x);
      const pair = [luma(before.pixels, i), luma(built.pixels, i)];
      if (pair[0] - pair[1] < 3) continue;
      own++;
      pair.forEach((level, k) => (sums[k] += level));
    }
  ratios += sums[1] / sums[0];
  const [was, is] = sums.map((sum) => (sum / own).toFixed(0));
  console.log(`| ${name} | ${own.toLocaleString('en-GB')} | ${was} to ${is} |`);
}
console.log(`| All fourteen | | ${((ratios / 14) * 100).toFixed(0)} % of before |`);
