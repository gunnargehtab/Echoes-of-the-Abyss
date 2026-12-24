/**
 * What satin took off each hull, over two sets of capture.mjs's `fleet` frames.
 *
 *   node docs/screenshots/issue-2248/step-3/shine.mjs <before>/fleet <after>/fleet
 *
 * Two figures a hull, in a box its own length and a fifth more. From above, the mean luma of the
 * hull's own pixels: this navy is violet and its water teal, so they are the ones redder than they are
 * green, by 12 of 255 in the frame before, that join up with the one in the middle. That leaves out a
 * neighbour's searchlight. From abeam, the pixels over luma 200 of 255 and under 0.4 of saturation, so no
 * lamp, as step 2's glint.mjs counts them. The lamps are lit in these frames, as a
 * player sees them; lamps-out.mjs counts with them out, right round.
 */
import { existsSync, readFileSync } from 'node:fs';
import { readGlb } from '../../../../tools/hull-models/glb.mjs';
import { decodeRgb } from '../../../../tools/hull-models/png.mjs';

const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error('usage: shine.mjs <before>/fleet <after>/fleet');
/** A metre of hull at 250 m in a frame 1,920 px wide. */
const PX_PER_M = 6.03;
const HULLS = [
  'Light Scout',
  'Corvette',
  'Cruiser',
  'Harvester',
  'Chorister',
  'Acolyte',
  'Precentor',
  'Verger',
  'Abyssal Submersible',
  'Lure',
  'Dredge',
  'Thurible',
  'Succentor',
  'Treble',
];

const lengthOf = (slug) => {
  let [low, high] = [Infinity, -Infinity];
  for (const { positions } of readGlb(`docs/concept-art/models/${slug}-directorate.glb`).parts)
    for (let i = 0; i < positions.length; i += 3) {
      low = Math.min(low, positions[i]);
      high = Math.max(high, positions[i]);
    }
  return high - low;
};
const luma = (p, i) => 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
const burns = (p, i) => {
  const rgb = [p[i], p[i + 1], p[i + 2]];
  const most = Math.max(...rgb);
  return luma(p, i) > 200 && (most - Math.min(...rgb)) / most < 0.4;
};
/** Calls `each` with the offset of every pixel in the box about the frame's middle. */
const inBox = ({ width, height }, lengthM, each) => {
  const half = [lengthM * PX_PER_M * 0.6, lengthM * PX_PER_M * 0.6 * (9 / 16)];
  const [x0, x1] = [width / 2 - half[0], width / 2 + half[0]].map(Math.round);
  const [y0, y1] = [height / 2 - half[1], height / 2 + half[1]].map(Math.round);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) each(3 * (y * width + x));
};

console.log('| Hull | From above, mean luma | From abeam, px over 200 |');
console.log('| --- | --- | --- |');
let ratios = 0;
const totals = [0, 0];
for (const name of HULLS) {
  const frame = (dir, view) => {
    const file = `${dir}/${name.replace(/ /g, '')}-${view}.png`;
    if (!existsSync(file)) throw new Error(`no ${file}: take capture.mjs's fleet`);
    return decodeRgb(readFileSync(file));
  };
  const lengthM = lengthOf(name.toLowerCase().replace(/ /g, '-'));
  const above = [before, after].map((dir) => frame(dir, 'near'));
  const { width, pixels: was0 } = above[0];
  const violet = new Set();
  inBox(above[0], lengthM, (i) => {
    if (was0[i] - was0[i + 1] >= 12) violet.add(i);
  });
  const sums = [0, 0];
  let own = 0;
  // The hull lies about the frame's middle, and the middle itself may be a dark cell.
  const middle = 3 * ((above[0].height / 2) * width + width / 2);
  const start = [...violet].reduce((a, b) => (Math.abs(b - middle) < Math.abs(a - middle) ? b : a));
  const open = [start];
  violet.delete(start);
  while (open.length) {
    const i = open.pop();
    own++;
    above.forEach(({ pixels }, k) => (sums[k] += luma(pixels, i)));
    for (const next of [i - 3, i + 3, i - 3 * width, i + 3 * width])
      if (violet.delete(next)) open.push(next);
  }
  const white = [before, after].map((dir, k) => {
    const shot = frame(dir, 'side');
    let over = 0;
    inBox(shot, lengthM, (i) => {
      if (burns(shot.pixels, i)) over++;
    });
    totals[k] += over;
    return over.toLocaleString('en-GB');
  });
  ratios += sums[1] / sums[0];
  const [was, is] = sums.map((sum) => (sum / own).toFixed(1));
  console.log(`| ${name} | ${was} to ${is} | ${white.join(' to ')} |`);
}
const all = totals.map((n) => n.toLocaleString('en-GB')).join(' to ');
console.log(
  `| All fourteen | ${((ratios / HULLS.length) * 100).toFixed(0)} % of before | ${all} |`
);
