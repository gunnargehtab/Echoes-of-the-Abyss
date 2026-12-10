// What the water under the Broadside's four casings shows, and from what
// scale (#2030): the figures the "WHAT THE WATER SHOWS" paragraph of
// tools/hull-models/hulls/broadside.mjs prints. Plain Node, no browser, after
// the bake:
//
//   node docs/screenshots/issue-2030/broadside-water.mjs
//
// bulwark-water.mjs is the same three readings on the water inside the
// Bulwark's skirts, and furnace-prongs.mjs on a count. Here a casing is toed
// off the flank and carried on two saddles, so the water under it is a wedge
// in two bays: the one between the saddles, and the mouth, ahead of the
// forward saddle and inboard of the muzzle. The baked map's alpha at 4 px a
// metre, solid at half or more as plans.mjs has it, gives each bay's width.
// The same alpha resampled by area to a chart scale at 64 pixel phases gives
// what a chart pixel keeps: the most open pixel each bay can count on, and
// whether the casings still count two a side with water between them. Then
// the model itself from the conn camera's home pitch, abeam: where a sight
// line into each wedge ends.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlb } from '../../../tools/hull-models/glb.mjs';
import { decodeRgba } from '../../../tools/hull-models/png.mjs';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const MAP = resolve(repo, 'packages/frontend/src/assets/hulls/maps/broadside-albedo.png');
const MODEL = resolve(repo, 'docs/concept-art/models/broadside-bathyarch.glb');

// The script's own figures: the flank, the casings' breech stations with
// their drum's radius, gap, length and toe, and each casing's two saddles as
// `[from, length]` ahead of its breech.
const FLANK = 16;
const CASING = { r: 3, gap: 0.5, length: 34, toe: (7 * Math.PI) / 180, crown: 3 };
const BREECH = [12, -30];
const SADDLES = [
  [3, 5],
  [20, 5],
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

/** A drum's inboard face off the keel at a station `u` ahead of its breech. */
const inboard = (u) => FLANK + CASING.r + CASING.gap + u * Math.tan(CASING.toe) - CASING.r / Math.cos(CASING.toe);
/** Where a drum's inboard face ends at the muzzle: its forward inboard corner's station ahead of the breech. */
const MOUTH = CASING.length * Math.cos(CASING.toe) + CASING.r * Math.sin(CASING.toe);
// Two bays to a casing, each `[from, to]` along the keel: between the
// saddles, and ahead of the forward one to where the drum's inboard face ends.
const BAYS = BREECH.flatMap((b, i) => [
  { name: `casing ${i}, between the saddles`, kind: 'between', breech: b, x: [b + SADDLES[0][0] + SADDLES[0][1], b + SADDLES[1][0]] },
  { name: `casing ${i}, the mouth`, kind: 'mouth', breech: b, x: [b + SADDLES[1][0] + SADDLES[1][1], b + MOUTH] },
]);

const png = decodeRgba(readFileSync(MAP));
const { width: W, height: H } = png;
const rgba = png.pixels;
const alpha = new Float32Array(W * H);
for (let i = 0; i < W * H; i++) alpha[i] = rgba[i * 4 + 3] / 255;
// The bake centres the map on the model's box, and the Broadside's is even
// across the keel, so the keel is the middle row; port (-z) is at the top
// and the bow at the right.
const KEEL = H / 2;

console.log(`map ${W} × ${H} px at ${PPM} px a metre`);
for (const [side, sgn] of SIDES)
  for (const bay of BAYS) {
    // Down each column of the bay: the water between the hull's run of
    // plate and the casing's, in metres.
    const widths = [];
    for (let c = Math.ceil((bay.x[0] + HALF_LENGTH) * PPM); c < Math.floor((bay.x[1] + HALF_LENGTH) * PPM); c++) {
      let k = Math.round((FLANK - 2) * PPM);
      const at = (kk) => alpha[(sgn > 0 ? Math.floor(KEEL) + kk : Math.ceil(KEEL) - 1 - kk) * W + c] >= 0.5;
      while (at(k)) k++;
      const from = k;
      while (!at(k) && k < H / 2 - 1) k++;
      widths.push((k - from) / PPM);
    }
    console.log(
      `${side}, ${bay.name}, x ${bay.x[0].toFixed(1)} to ${bay.x[1].toFixed(1)}: water ${Math.min(...widths).toFixed(2)} to ${Math.max(...widths).toFixed(2)} m wide`
    );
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
 * One scale and phase. Each bay's `open`: the least plate in any pixel
 * whose centre lies in the wedge, between the flank and the drum's inboard
 * face. Each side's `teeth`: the runs of pixel columns that hold plate more
 * than a pixel outboard of the flank, which is the casings and nothing else.
 */
function readAt(scale, ox, oz) {
  const { out, w, h, p } = resample(scale, ox, oz);
  const xOf = (i) => ((i - ox) * p + p / 2) / PPM - HALF_LENGTH;
  const bays = [];
  const teeth = [];
  for (const [, sgn] of SIDES) {
    const zOf = (j) => (sgn * ((j - oz) * p + p / 2 - KEEL)) / PPM;
    for (const bay of BAYS) {
      let open = 1;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const [x, z] = [xOf(i), zOf(j)];
          if (x <= bay.x[0] || x >= bay.x[1] || z <= FLANK || z >= inboard(x - bay.breech)) continue;
          open = Math.min(open, out[j * w + i]);
        }
      bays.push(open);
    }
    const out1 = [];
    for (let i = 0; i < w; i++) {
      let plate = false;
      for (let j = 0; j < h; j++) if (zOf(j) - p / PPM / 2 > FLANK + p / PPM && out[j * w + i] >= 0.5) plate = true;
      out1.push(plate);
    }
    teeth.push(out1.filter((v, i) => v && !out1[i - 1]).length);
  }
  return { bays, teeth };
}

/** The worst phase of 64: the most open pixel each bay can count on, and every count of teeth met. */
function worst(scale, phases = 8) {
  let bays = null;
  const teeth = new Set();
  for (let a = 0; a < phases; a++)
    for (let b = 0; b < phases; b++) {
      const at = readAt(scale, a / phases, b / phases);
      bays = bays ? bays.map((v, i) => Math.max(v, at.bays[i])) : at.bays;
      for (const t of at.teeth) teeth.add(t);
    }
  return { bays, teeth: [...teeth].sort() };
}
const kinds = [...BAYS, ...BAYS].map((b) => b.kind);
const worstOf = (read, kind) => Math.max(...read.bays.filter((_, i) => kinds[i] === kind));

const floor = worst(FLOOR);
console.log(`\nat the chart's floor, ${FLOOR} px a metre, at 64 phases:`);
for (const kind of ['mouth', 'between'])
  console.log(`  ${kind}: the most open pixel a bay can count on is ${(worstOf(floor, kind) * 100).toFixed(0)} % plate at worst`);
console.log(`  casings counted a side: ${floor.teeth.join(' or ')}`);
// A scale passes from the last one that fails: a bay's grid can fall kindly
// at one scale and badly at the next, so the first pass is not the answer.
const first = { teeth: null, mouthWater: null, mouthClear: null, betweenWater: null, betweenClear: null };
for (let k = 10; k <= 200; k++) {
  const read = worst(k / 100);
  if (read.teeth.some((t) => t !== BREECH.length)) first.teeth = (k + 1) / 100;
  if (worstOf(read, 'mouth') >= 0.5) first.mouthWater = (k + 1) / 100;
  if (worstOf(read, 'mouth') >= CLEAR) first.mouthClear = (k + 1) / 100;
  if (worstOf(read, 'between') >= 0.5) first.betweenWater = (k + 1) / 100;
  if (worstOf(read, 'between') >= CLEAR) first.betweenClear = (k + 1) / 100;
}
console.log(`two casings a side at every phase: from ${first.teeth} px a metre`);
console.log(`a pixel more water than plate in every mouth at every phase: from ${first.mouthWater} px a metre; a clear one from ${first.mouthClear}`);
console.log(`a pixel more water than plate between every two saddles at every phase: from ${first.betweenWater} px a metre; a clear one from ${first.betweenClear}`);

// The conn camera's home view looks down 55° from +Z (PerspectiveView.ts
// `applyCamera`), which with the bow on +X is from the starboard beam. A
// sight line enters a wedge through the plane of the casings' crowns, and
// ends on the first part it meets under that plane, or in water.
const PITCH = (55 * Math.PI) / 180;
const DIR = [0, -Math.sin(PITCH), -Math.cos(PITCH)];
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
    : /^casing_saddle/.test(name)
      ? 'a saddle'
      : /^pressure_hull|^flank_plate|^rivet|^shoulder_plate/.test(name)
        ? "the hull's flank"
        : /^ballast/.test(name)
          ? 'a ballast tank'
          : "the casing's own inboard face";
const STEP = 0.25;
const BACK = 200;
console.log(`\nfrom the starboard beam at 55°, sight lines into each side's four bays at the casings' crowns, ${CASING.crown} m over the axis:`);
for (const [side, sgn] of SIDES) {
  const ends = new Map();
  let n = 0;
  let hidden = 0;
  for (const bay of BAYS)
    for (let x = bay.x[0] + STEP / 2; x < bay.x[1]; x += STEP)
      for (let z = FLANK + STEP / 2; z < inboard(x - bay.breech); z += STEP) {
        const eye = [x - DIR[0] * BACK, CASING.crown - DIR[1] * BACK, sgn * z - DIR[2] * BACK];
        n++;
        // Something between the eye and the plane of the crowns: the line never enters the water.
        if (firstHit(eye, 0) !== firstHit(eye, BACK - 1e-6)) {
          hidden++;
          continue;
        }
        const end = family(firstHit(eye, BACK - 1e-6));
        ends.set(end, (ends.get(end) ?? 0) + 1);
      }
  console.log(`${side} water, ${n} lines, ${hidden} cut off before the casings' crowns:`);
  for (const [end, count] of [...ends].sort((a, b) => b[1] - a[1]))
    console.log(`  ${((100 * count) / n).toFixed(1).padStart(5)} %  ${end} (${count})`);
}
