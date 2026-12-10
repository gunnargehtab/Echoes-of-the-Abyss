// What the Caisson's step shows, and from what scale (#2030): the figures the
// "WHAT THE STEP SHOWS" paragraph of tools/hull-models/hulls/caisson.mjs
// prints. Plain Node, no browser, after the bake:
//
//   node docs/screenshots/issue-2030/caisson-step.mjs
//
// derrick-window.mjs and bulwark-water.mjs are the same reading on open
// water inside a plan. Here the feature is a step in the outline: the
// caisson's flank against the shank's abaft it. The baked map's alpha at
// 4 px a metre, solid at half or more as plans.mjs has it, gives the beam
// over each run. The same alpha resampled by area to a chart scale at 64
// pixel phases gives what a chart pixel keeps of it: on each flank, the rows
// that are plate beside the caisson and water beside the shank. A row counts
// as plate at half cover or more along its run, as water under half, and as
// clear water under 2 %.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeRgba } from '../../../tools/hull-models/png.mjs';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const MAP = resolve(repo, 'packages/frontend/src/assets/hulls/maps/caisson-albedo.png');

// The script's own figures: the caisson's flank is parallel from the after
// face of its flange to where the plough's chamfer begins, and the shank
// from the stern fins' fore edge to that after face.
const HEAD = [15, 40];
const SHANK = [-36, 15];
const SIDES = [
  ['starboard', 1],
  ['port', -1],
];
const PPM = 4;
const HALF_LENGTH = 45;
// Half a pixel a metre: the 50 m Chorister at FLOOR_PX, 26 px (docs/factions.md, "The test").
const FLOOR = 26 / 50;
const CLEAR = 0.02;

const png = decodeRgba(readFileSync(MAP));
const { width: W, height: H } = png;
const rgba = png.pixels;
const alpha = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) alpha[i] = rgba[i * 4 + 3] / 255;
// The bake centres the map on the model's box, and the Caisson's is even
// across the keel, so the keel is the middle row; port (-z) is at the top
// and the bow at the right.
const KEEL = H / 2;

/** The half-beams the map's columns read over a run, off the keel in metres, by length of run. */
function halfBeams([x0, x1], sgn) {
  const tally = new Map();
  for (let c = (x0 + HALF_LENGTH) * PPM; c < (x1 + HALF_LENGTH) * PPM; c++) {
    let k = 0;
    while (k < KEEL && alpha[(sgn > 0 ? KEEL + k : KEEL - 1 - k) * W + c] >= 0.5) k++;
    tally.set(k / PPM, (tally.get(k / PPM) ?? 0) + 1);
  }
  return [...tally].sort((a, b) => b[1] - a[1]);
}
console.log(`map ${W} × ${H} px at ${PPM} px a metre`);
for (const [side, sgn] of SIDES)
  for (const [what, run] of [
    ['caisson', HEAD],
    ['shank', SHANK],
  ]) {
    const beams = halfBeams(run, sgn);
    console.log(`${side} ${what}, half-beam in metres by length of run:`);
    for (const [half, n] of beams) console.log(`  ${(n / PPM).toFixed(2).padStart(6)} m  ${half}`);
  }

/** The map resampled by area to `scale` px a metre, its grid shifted `ox`, `oz` of a pixel. */
function resample(scale, ox, oz) {
  const p = PPM / scale;
  const w = Math.ceil(W / p) + 1;
  const h = Math.ceil(H / p) + 1;
  const out = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x0, y0] = [(i - ox) * p, (j - oz) * p];
      const [x1, y1] = [x0 + p, y0 + p];
      let sum = 0;
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) {
        const wy = Math.min(y1, y + 1) - Math.max(y0, y);
        if (wy <= 0) continue;
        for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
          const wx = Math.min(x1, x + 1) - Math.max(x0, x);
          if (wx > 0) sum += alpha[y * W + x] * wx * wy;
        }
      }
      out[j * w + i] = sum / (p * p);
    }
  return { out, w, h, p };
}

/**
 * Each flank at one scale and phase: `rows`, the pixel rows that are plate
 * along the caisson's run and water along the shank's, and `clear`, those of
 * them whose shank run is clear water. A row's cover over a run is the mean
 * of the pixels that lie wholly inside the run.
 */
function stepAt(scale, ox, oz) {
  const { out, w, h, p } = resample(scale, ox, oz);
  const cover = (j, [x0, x1]) => {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < w; i++) {
      const a = ((i - ox) * p) / PPM - HALF_LENGTH;
      if (a < x0 || a + p / PPM > x1) continue;
      sum += out[j * w + i];
      n++;
    }
    return n ? sum / n : null;
  };
  return SIDES.map(([, sgn]) => {
    let rows = 0;
    let clear = 0;
    for (let j = 0; j < h; j++) {
      const z = (sgn * ((j - oz) * p + p / 2 - KEEL)) / PPM;
      if (z <= 0) continue;
      const head = cover(j, HEAD);
      const shank = cover(j, SHANK);
      if (head === null || shank === null || head < 0.5 || shank >= 0.5) continue;
      rows++;
      if (shank < CLEAR) clear++;
    }
    return { rows, clear };
  });
}

/** The worst phase of 64: the fewest step rows, and the fewest clear ones, either flank can count on. */
function worst(scale, phases = 8) {
  let rows = Infinity;
  let clear = Infinity;
  let most = 0;
  for (let a = 0; a < phases; a++)
    for (let b = 0; b < phases; b++)
      for (const r of stepAt(scale, a / phases, b / phases)) {
        rows = Math.min(rows, r.rows);
        clear = Math.min(clear, r.clear);
        most = Math.max(most, r.rows);
      }
  return { rows, clear, most };
}

const floor = worst(FLOOR);
console.log(`\nat the chart's floor, ${FLOOR} px a metre, over both flanks at 64 phases:`);
console.log(`  rows that are plate beside the caisson and water beside the shank: ${floor.rows} at worst, ${floor.most} at best`);
console.log(`  of them clear water beside the shank: ${floor.clear} at worst`);
// A scale passes from the last one that fails: a grid can fall kindly at one
// scale and badly at the next, so the first pass is not the answer.
const first = { row: null, clear: null, two: null };
for (let k = 5; k <= 60; k++) {
  const read = worst(k / 100);
  if (read.rows < 1) first.row = (k + 1) / 100;
  if (read.clear < 1) first.clear = (k + 1) / 100;
  if (read.rows < 2) first.two = (k + 1) / 100;
}
console.log(`a row of step on each flank at every phase: from ${first.row} px a metre`);
console.log(`a row of clear water beside the shank, inside the caisson's beam, at every phase: from ${first.clear} px a metre`);
console.log(`two rows of step on each flank at every phase: from ${first.two} px a metre`);
