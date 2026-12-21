/**
 * §8's lamp pools read pixel by pixel, on section9.mjs's MODE=pools take
 * (#1683): one held view of C or L (`STATION`) with the particles off, as it
 * stands, with the pools off and with the glass dark.
 *
 *   node docs/screenshots/issue-1683/pools-read.mjs <dir> q-C-pools
 *   node docs/screenshots/issue-1683/pools-read.mjs <dir> q-L-pools
 *
 * A pixel is a pool's when the mask's green says so on the take with the pools
 * on (archMask.ts). For each material it prints the brightest such pixel as it
 * stands, that pixel with the pools off, the most a pool adds to any one
 * pixel and the brightest pixel a pool adds five levels or more to; then the glass, the frame's brightest hull lamp pixel, and each
 * material's brightest pixel outside the pools. Luma is Rec. 709 on the
 * encoded canvas, out of 255, as capture.mjs reads it. It judges nothing.
 */
import { readFileSync } from 'node:fs';

import { decodeRgb } from '../../../tools/hull-models/png.mjs';

const [dir, tag] = process.argv.slice(2);
const png = (name) => decodeRgb(readFileSync(`${dir}/${tag}-${name}.png`));
const on = png('on-conn');
const off = png('pools-off-conn');
const dark = png('glass-dark-conn');
const mask = png('on-mask');
const maskOff = png('pools-off-mask');
const w = on.width;
const luma = (f, i) => 0.2126 * f.pixels[i] + 0.7152 * f.pixels[i + 1] + 0.0722 * f.pixels[i + 2];
const rgb = (f, i) => `(${f.pixels[i]}, ${f.pixels[i + 1]}, ${f.pixels[i + 2]})`;
const at = (i) => `(${(i / 3) % w}, ${Math.floor(i / 3 / w)})`;
const NAMES = { 1: 'stone_dark', 2: 'structure_rib', 3: 'silt_drift', 4: 'civic_lamp', 5: 'laminate', 6: 'hullLamp' };

const pool = {};
const outside = {};
for (let i = 0; i < mask.pixels.length; i += 3) {
  const code = mask.pixels[i];
  if (code === 0) continue;
  const name = NAMES[code];
  const l = luma(on, i);
  if (mask.pixels[i + 1] !== 0) {
    const p = (pool[name] ??= { n: 0, max: -1, maxAt: 0, add: -1, addAt: 0, sumAdd: 0, darkMax: -1, darkAt: 0, litMax: -1, litAt: 0 });
    p.n++;
    if (l > p.max) [p.max, p.maxAt] = [l, i];
    const add = l - luma(off, i);
    p.sumAdd += add;
    if (add > p.add) [p.add, p.addAt] = [add, i];
    // The brightest pixel a pool brightens by five levels or more.
    if (add >= 5 && l > p.litMax) [p.litMax, p.litAt] = [l, i];
    const d = luma(dark, i);
    if (d > p.darkMax) [p.darkMax, p.darkAt] = [d, i];
  } else {
    const o = (outside[name] ??= { n: 0, max: -1, maxAt: 0 });
    o.n++;
    if (l > o.max) [o.max, o.maxAt] = [l, i];
  }
}
const f = (n) => n.toFixed(1);
console.log('Inside the pools, by material:');
for (const [name, p] of Object.entries(pool)) {
  console.log(
    `  ${name.padEnd(14)} ${String(p.n).padStart(6)} px; brightest ${f(p.max)} ${rgb(on, p.maxAt)} at ${at(p.maxAt)}, ` +
      `${f(luma(off, p.maxAt))} there with the pools off; with the glass dark ${f(p.darkMax)} ${rgb(dark, p.darkAt)}; ` +
      `a pool adds at most ${f(p.add)} at ${at(p.addAt)}, where it reads ${f(luma(on, p.addAt))} ${rgb(on, p.addAt)} ` +
      `over ${f(luma(off, p.addAt))}; mean added ${(p.sumAdd / p.n).toFixed(2)}; ` +
      `brightest pixel it adds 5 or more to ${p.litMax < 0 ? '—' : `${f(p.litMax)} ${rgb(on, p.litAt)} at ${at(p.litAt)}`}`
  );
}
console.log('Outside the pools, brightest pixel by material:');
for (const [name, o] of Object.entries(outside)) {
  console.log(`  ${name.padEnd(14)} ${String(o.n).padStart(6)} px; ${f(o.max)} ${rgb(on, o.maxAt)} at ${at(o.maxAt)}`);
}
// The glass alone: the mask's lamp pixels on the take with the pools off.
let glass = { n: 0, max: -1, at: 0, sum: 0 };
for (let i = 0; i < maskOff.pixels.length; i += 3) {
  if (maskOff.pixels[i] !== 4) continue;
  const l = luma(off, i);
  glass.n++;
  glass.sum += l;
  if (l > glass.max) [glass.max, glass.at] = [l, i];
}
console.log(
  `Lamp glass, pools off: ${glass.n} px, brightest ${f(glass.max)} ${rgb(off, glass.at)} at ${at(glass.at)}, mean ${f(glass.sum / glass.n)}`
);
// The arch's pixels inside the pools that read over the glass's brightest, and
// the most a pool adds to any of them.
const over = { n: 0, of: 0, add: 0 };
for (let i = 0; i < mask.pixels.length; i += 3) {
  const code = mask.pixels[i];
  if (code < 1 || code > 3 || mask.pixels[i + 1] === 0) continue;
  over.of++;
  if (luma(on, i) <= glass.max) continue;
  over.n++;
  over.add = Math.max(over.add, luma(on, i) - luma(off, i));
}
console.log(
  `Arch pixels inside the pools over the glass's ${f(glass.max)}: ${over.n} of ${over.of}; a pool adds at most ${f(over.add)} to one of them`
);
