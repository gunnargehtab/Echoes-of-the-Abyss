// What the Derrick's two windows show, and from what scale (#2030): the
// figures the window paragraph of tools/hull-models/hulls/derrick.mjs prints.
// Plain Node, no browser, after the bake:
//
//   node docs/screenshots/issue-2030/derrick-window.mjs
//
// Three readings. The baked map's alpha at 4 px a metre, solid at half or
// more as plans.mjs has it: where each window is water. The same alpha
// resampled by area to a chart scale at 64 pixel phases: the most open pixel
// each of the four lanes can count on, a lane being the water inboard or
// outboard of a cradle rail, and the scale from which one is clear at any
// phase. Then the model itself from the conn camera's home pitch, abeam:
// where a sight line through each window ends.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlb } from '../../../tools/hull-models/glb.mjs';
import { decodeRgba } from '../../../tools/hull-models/png.mjs';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const MAP = resolve(repo, 'packages/frontend/src/assets/hulls/maps/derrick-albedo.png');
const MODEL = resolve(repo, 'docs/concept-art/models/derrick-bathyarch.glb');

// The script's own figures: the window from the flank to the side girder's
// inboard face and between the cross girders, the rail down its middle.
const WINDOW = { x: [-14, 14], z: [18, 24] };
const RAIL = [20.5, 21.5];
const LANES = [
  ['inboard', WINDOW.z[0], RAIL[0]],
  ['outboard', RAIL[1], WINDOW.z[1]],
];
const SIDES = [
  ['starboard', 1],
  ['port', -1],
];
const PPM = 4;
const HALF_LENGTH = 60;
// Half a pixel a metre: the 50 m Chorister at FLOOR_PX, 26 px (docs/factions.md, "The test").
const FLOOR = 26 / 50;
const CLEAR = 0.02;

const png = decodeRgba(readFileSync(MAP));
const { width: W, height: H } = png;
const rgba = png.pixels;
const alpha = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) alpha[i] = rgba[i * 4 + 3] / 255;
// The bake centres the map on the model's box, and the Derrick's is even
// across the keel, so the keel is the middle row; port (-z) is at the top
// and the bow at the right.
const KEEL = H / 2;

console.log(`map ${W} × ${H} px at ${PPM} px a metre`);
for (const [side, sgn] of SIDES) {
  const tally = new Map();
  for (let c = (WINDOW.x[0] + HALF_LENGTH) * PPM; c < (WINDOW.x[1] + HALF_LENGTH) * PPM; c++) {
    const runs = [];
    let start = null;
    for (let k = (WINDOW.z[0] - 1) * PPM; k <= (WINDOW.z[1] + 1) * PPM; k++) {
      const r = sgn > 0 ? KEEL + k : KEEL - 1 - k;
      const water = alpha[r * W + c] < 0.5;
      if (water && start === null) start = k;
      if (!water && start !== null) {
        runs.push(`${start / PPM} to ${k / PPM}`);
        start = null;
      }
    }
    const key = runs.join(', ');
    tally.set(key, (tally.get(key) ?? 0) + 1);
  }
  console.log(`${side} window, water off the keel in metres, by length of window:`);
  for (const [key, n] of [...tally].sort((a, b) => b[1] - a[1]))
    console.log(`  ${(n / PPM).toFixed(2).padStart(6)} m  ${key}`);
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
 * Each lane at one scale and phase: `open`, the least alpha of any pixel
 * whose centre is in it, and `through`, whether one row of pixels wholly
 * inside the window's length is clear from end to end.
 */
function lanesAt(scale, ox, oz) {
  const { out, w, h, p } = resample(scale, ox, oz);
  const read = [];
  for (const [, sgn] of SIDES)
    for (const [, z0, z1] of LANES) {
      let open = 1;
      let through = false;
      for (let j = 0; j < h; j++) {
        const z = (sgn * ((j - oz) * p + p / 2 - KEEL)) / PPM;
        if (z <= z0 || z >= z1) continue;
        let row = true;
        let any = false;
        for (let i = 0; i < w; i++) {
          const x0 = ((i - ox) * p) / PPM - HALF_LENGTH;
          const x1 = x0 + p / PPM;
          const centre = (x0 + x1) / 2;
          if (centre > WINDOW.x[0] && centre < WINDOW.x[1]) open = Math.min(open, out[j * w + i]);
          if (x0 < WINDOW.x[0] || x1 > WINDOW.x[1]) continue;
          any = true;
          if (out[j * w + i] >= CLEAR) row = false;
        }
        through ||= any && row;
      }
      read.push({ open, through });
    }
  return read;
}

/** The worst phase of 64: the most open pixel a lane can count on, and whether it runs clear at all of them. */
function worst(scale, phases = 8) {
  let read = null;
  for (let a = 0; a < phases; a++)
    for (let b = 0; b < phases; b++) {
      const at = lanesAt(scale, a / phases, b / phases);
      read = read
        ? read.map((r, i) => ({ open: Math.max(r.open, at[i].open), through: r.through && at[i].through }))
        : at;
    }
  return read;
}

const names = SIDES.flatMap(([side]) => LANES.map(([lane]) => `${side} ${lane}`));
const floor = worst(FLOOR);
console.log(`\nat the chart's floor, ${FLOOR} px a metre, the most open pixel each lane can count on:`);
floor.forEach((r, i) => console.log(`  ${names[i].padEnd(20)} ${(r.open * 100).toFixed(0)} % plate`));
// A scale passes from the last one that fails: a lane's grid can fall kindly
// at one scale and badly at the next, so the first pass is not the answer.
const first = { clear: null, through: names.map(() => null) };
for (let k = 40; k <= 120; k++) {
  const read = worst(k / 100);
  if (read.some((r) => r.open >= CLEAR)) first.clear = (k + 1) / 100;
}
for (let k = 80; k <= 320; k += 5) {
  const read = worst(k / 100);
  read.forEach((r, i) => {
    if (!r.through) first.through[i] = (k + 5) / 100;
  });
}
console.log(`a pixel of clear water in every lane at every phase: from ${first.clear} px a metre`);
console.log('a lane clear from end to end of the window at every phase:');
first.through.forEach((s, i) => console.log(`  ${names[i].padEnd(20)} from ${s} px a metre`));

// The conn camera's home view looks down 55° from +Z (PerspectiveView.ts
// `applyCamera`), which with the bow on +X is from the starboard beam. A
// sight line enters a window through the plane of the frame's top, and ends
// on the first part it meets under that plane, or in water.
const PITCH = (55 * Math.PI) / 180;
const DIR = [0, -Math.sin(PITCH), -Math.cos(PITCH)];
const TOP = 10.7;
const model = readGlb(MODEL);
const tris = [];
for (const part of model.parts) {
  const a = part.positions;
  for (let t = 0; t < a.length; t += 9) tris.push({ name: part.name, a: a.subarray(t, t + 9) });
}
/** Möller–Trumbore: the nearest part along `DIR` from `o`, past `from` metres. */
function firstHit(o, from) {
  let best = Infinity;
  let name = null;
  for (const { name: n, a } of tris) {
    const e1 = [a[3] - a[0], a[4] - a[1], a[5] - a[2]];
    const e2 = [a[6] - a[0], a[7] - a[1], a[8] - a[2]];
    const px = DIR[1] * e2[2] - DIR[2] * e2[1];
    const py = DIR[2] * e2[0] - DIR[0] * e2[2];
    const pz = DIR[0] * e2[1] - DIR[1] * e2[0];
    const det = e1[0] * px + e1[1] * py + e1[2] * pz;
    if (Math.abs(det) < 1e-12) continue;
    const s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]];
    const u = (s[0] * px + s[1] * py + s[2] * pz) / det;
    if (u < 0 || u > 1) continue;
    const qx = s[1] * e1[2] - s[2] * e1[1];
    const qy = s[2] * e1[0] - s[0] * e1[2];
    const qz = s[0] * e1[1] - s[1] * e1[0];
    const v = (DIR[0] * qx + DIR[1] * qy + DIR[2] * qz) / det;
    if (v < 0 || u + v > 1) continue;
    const t = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det;
    if (t > from && t < best) {
      best = t;
      name = n;
    }
  }
  return name;
}
const family = (name) =>
  name === null
    ? 'water'
    : /^(cradle_|drum_|hydrophone_)/.test(name)
      ? 'the listening array'
      : /^(frame_|work_flood|girder_|hammer_)/.test(name)
        ? "the frame's own girder and braces"
        : "the hull's shoulder and flank";
const STEP = 0.25;
const BACK = 200;
console.log(`\nfrom the starboard beam at 55°, sight lines through each window at the frame's top, ${TOP} m over the axis:`);
for (const [side, sgn] of SIDES) {
  const ends = new Map();
  let n = 0;
  let hidden = 0;
  for (let x = WINDOW.x[0] + STEP / 2; x < WINDOW.x[1]; x += STEP)
    for (let z = WINDOW.z[0] + STEP / 2; z < WINDOW.z[1]; z += STEP) {
      const eye = [x - DIR[0] * BACK, TOP - DIR[1] * BACK, sgn * z - DIR[2] * BACK];
      n++;
      // Something between the eye and the window's plane: the line never enters it.
      if (firstHit(eye, 0) !== firstHit(eye, BACK - 1e-6)) {
        hidden++;
        continue;
      }
      const end = family(firstHit(eye, BACK - 1e-6));
      ends.set(end, (ends.get(end) ?? 0) + 1);
    }
  console.log(`${side} window, ${n} lines, ${hidden} cut off before the window:`);
  for (const [end, count] of [...ends].sort((a, b) => b[1] - a[1]))
    console.log(`  ${((100 * count) / n).toFixed(0).padStart(3)} %  ${end}`);
}
