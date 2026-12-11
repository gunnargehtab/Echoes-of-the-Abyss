// What the Furnace's three prongs and its banks show, and from what scale
// (#2030): the figures the "WHAT THE PRONGS AND THE BANKS SHOW" paragraph of
// tools/hull-models/hulls/furnace.mjs prints. Plain Node, no browser, after
// the bake:
//
//   node docs/screenshots/issue-2030/furnace-prongs.mjs
//
// caisson-step.mjs is the same reading on a step in an outline, and
// derrick-window.mjs and bulwark-water.mjs on open water inside a plan. Here
// there are two features. The prongs: three ladders ahead of the bow face
// with water between them. The banks: a rack on each bow quarter whose face
// stands off the flank abaft it. The baked map's alpha at 4 px a metre, solid
// at half or more as plans.mjs has it, gives the widths. The same alpha
// resampled by area to a chart scale at 64 pixel phases gives what a chart
// pixel keeps: across the ladders' run, the runs of plate rows and the water
// rows between them; on each flank, the rows that are plate beside the bank
// and water beside the flank abaft it. A row counts as plate at half cover
// or more along its run, as water under half, and as clear water under 2 %.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeRgba } from '../../../tools/hull-models/png.mjs';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const MAP = resolve(repo, 'packages/frontend/src/assets/hulls/maps/furnace-albedo.png');

// The script's own figures: the ladders' run ahead of the bow face and abaft
// the hoods, the hoods' own run, the banks' run, and the flank's abaft them
// from the stern's taper to the frame off the banks' after ends. The hoods'
// run is 4 m, two chart pixels at the floor, so at some phases no pixel lies
// wholly inside it: those phases say nothing about the hoods and are left
// out of their count, where every phase counts the ladders.
const LADDERS = [36, 53];
const HOODS = [53.5, 57.5];
const BANK = [6, 30];
const FLANK = [-52, 4];
const SIDES = [
  ['starboard', 1],
  ['port', -1],
];
const PPM = 4;
const HALF_LENGTH = 57.5;
// Half a pixel a metre: the 50 m Chorister at FLOOR_PX, 26 px (docs/factions.md, "The test").
const FLOOR = 26 / 50;
const CLEAR = 0.02;

const png = decodeRgba(readFileSync(MAP));
const { width: W, height: H } = png;
const rgba = png.pixels;
const alpha = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) alpha[i] = rgba[i * 4 + 3] / 255;
// The bake centres the map on the model's box, and the Furnace's is even
// across the keel, so the keel is the middle row; port (-z) is at the top
// and the bow at the right.
const KEEL = H / 2;

/** The runs of solid pixels down one column of the map, `[from, to]` off the keel in metres, port negative. */
function runsAt(x) {
  const c = Math.round((x + HALF_LENGTH) * PPM);
  const runs = [];
  let from = null;
  for (let j = 0; j <= H; j++) {
    const solid = j < H && alpha[j * W + c] >= 0.5;
    if (solid && from === null) from = j;
    if (!solid && from !== null) {
      runs.push([(from - KEEL) / PPM, (j - KEEL) / PPM]);
      from = null;
    }
  }
  return runs;
}
/** The half-beams the map's columns read over a run, off the keel in metres, by length of run: each column's outermost solid pixel, to its outer edge. */
function halfBeams([x0, x1], sgn) {
  const tally = new Map();
  for (let c = (x0 + HALF_LENGTH) * PPM; c < (x1 + HALF_LENGTH) * PPM; c++) {
    let j = sgn > 0 ? H - 1 : 0;
    while (j >= 0 && j < H && alpha[j * W + c] < 0.5) j -= sgn;
    const half = (sgn > 0 ? j + 1 - KEEL : KEEL - j) / PPM;
    tally.set(half, (tally.get(half) ?? 0) + 1);
  }
  return [...tally].sort((a, b) => b[1] - a[1]);
}
console.log(`map ${W} × ${H} px at ${PPM} px a metre`);
const span = (runs) => runs.map(([a, b]) => `${a.toFixed(2)}..${b.toFixed(2)}`).join('  ');
// A ladder is a lattice, so one column cuts it into chords, lines and strip:
// the runs are merged where under a metre of water parts them.
const merged = (runs) =>
  runs.reduce((out, r) => {
    if (out.length && r[0] - out[out.length - 1][1] < 1) out[out.length - 1][1] = r[1];
    else out.push([...r]);
    return out;
  }, []);
console.log(`across the ladders at x = 45, plate off the keel in metres: ${span(merged(runsAt(45)))}`);
console.log(`across the hoods at x = 55.5: ${span(merged(runsAt(55.5)))}`);
console.log('(the map is 137 rows for 34 m, so the keel is the middle of a row and an edge reads to the eighth of a metre)');
for (const [side, sgn] of SIDES)
  for (const [what, run] of [
    ['bank', BANK],
    ['flank abaft it', FLANK],
  ]) {
    console.log(`${side} ${what}, half-beam in metres by length of run:`);
    for (const [half, n] of halfBeams(run, sgn)) console.log(`  ${(n / PPM).toFixed(2).padStart(6)} m  ${half}`);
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

/** A row's cover over a run: the mean of the pixels that lie wholly inside the run, or null with none. */
function cover({ out, w, p }, ox, j, [x0, x1]) {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < w; i++) {
    const a = ((i - ox) * p) / PPM - HALF_LENGTH;
    if (a < x0 || a + p / PPM > x1) continue;
    sum += out[j * w + i];
    n++;
  }
  return n ? sum / n : null;
}

/**
 * One scale and phase. `prongs`: the runs of plate rows across the ladders'
 * run, and `between`, the fewest clear-water rows between two neighbours.
 * `hoods`: the runs of plate rows across the hoods' run, 0 where no pixel
 * lies inside it. `step`: on each flank, the rows that are plate beside the bank and water
 * beside the flank abaft it, and those of them that are clear water there.
 */
function at(scale, ox, oz) {
  const map = resample(scale, ox, oz);
  const count = (run) => {
    let runs = 0;
    let inPlate = false;
    let clear = 0;
    let between = Infinity;
    for (let j = 0; j < map.h; j++) {
      const c = cover(map, ox, j, run);
      if (c === null) continue;
      if (c >= 0.5) {
        if (!inPlate) {
          if (runs) between = Math.min(between, clear);
          runs++;
        }
        inPlate = true;
        clear = 0;
      } else {
        inPlate = false;
        if (c < CLEAR) clear++;
      }
    }
    return { runs, between: runs > 1 ? between : 0 };
  };
  const step = SIDES.map(([, sgn]) => {
    let rows = 0;
    let clear = 0;
    for (let j = 0; j < map.h; j++) {
      const z = (sgn * ((j - oz) * map.p + map.p / 2 - KEEL)) / PPM;
      if (z <= 0) continue;
      const bank = cover(map, ox, j, BANK);
      const flank = cover(map, ox, j, FLANK);
      if (bank === null || flank === null || bank < 0.5 || flank >= 0.5) continue;
      rows++;
      if (flank < CLEAR) clear++;
    }
    return { rows, clear };
  });
  return { prongs: count(LADDERS), hoods: count(HOODS).runs, step };
}

/** The worst phase of 64 at a scale. */
function worst(scale, phases = 8) {
  const read = { prongs: Infinity, most: 0, between: Infinity, hoods: Infinity, rows: Infinity, clear: Infinity };
  for (let a = 0; a < phases; a++)
    for (let b = 0; b < phases; b++) {
      const r = at(scale, a / phases, b / phases);
      read.prongs = Math.min(read.prongs, r.prongs.runs);
      read.most = Math.max(read.most, r.prongs.runs);
      read.between = Math.min(read.between, r.prongs.between);
      if (r.hoods) read.hoods = Math.min(read.hoods, r.hoods);
      for (const s of r.step) {
        read.rows = Math.min(read.rows, s.rows);
        read.clear = Math.min(read.clear, s.clear);
      }
    }
  return read;
}

const floor = worst(FLOOR);
console.log(`\nat the chart's floor, ${FLOOR} px a metre, at 64 phases:`);
console.log(`  runs of plate across the ladders: ${floor.prongs} at worst, ${floor.most} at best`);
console.log(`  rows of clear water between two neighbouring ladders: ${floor.between} at worst`);
console.log(`  runs of plate across the hoods, where a pixel lies inside their run: ${floor.hoods} at worst`);
console.log(`  rows on each flank that are plate beside the bank and water beside the flank abaft it: ${floor.rows} at worst`);
console.log(`  of them clear water beside the flank: ${floor.clear} at worst`);
// A scale passes from the last one that fails: a grid can fall kindly at one
// scale and badly at the next, so the first pass is not the answer.
const first = { three: null, between: null, hoods: null, row: null, clear: null, two: null };
for (let k = 5; k <= 80; k++) {
  const read = worst(k / 100);
  if (read.prongs !== 3 || read.most !== 3) first.three = (k + 1) / 100;
  if (read.prongs !== 3 || read.between < 1) first.between = (k + 1) / 100;
  if (read.hoods !== 3) first.hoods = (k + 1) / 100;
  if (read.rows < 1) first.row = (k + 1) / 100;
  if (read.clear < 1) first.clear = (k + 1) / 100;
  if (read.rows < 2) first.two = (k + 1) / 100;
}
console.log(`three ladders counted at every phase: from ${first.three} px a metre`);
console.log(`three ladders with a row of clear water between each two at every phase: from ${first.between} px a metre`);
console.log(`three hoods counted wherever a pixel lies inside their run: from ${first.hoods} px a metre`);
console.log(`a row of step beside each bank at every phase: from ${first.row} px a metre`);
console.log(`a row of clear water abaft each bank, inside its beam, at every phase: from ${first.clear} px a metre`);
console.log(`two rows of step beside each bank at every phase: from ${first.two} px a metre`);
