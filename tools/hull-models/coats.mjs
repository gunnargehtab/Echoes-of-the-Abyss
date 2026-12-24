/**
 * A navy's plate as three coats on one image, and the layout that hangs a model
 * on it (#2296; docs/art-direction.md, "The Consortium's coats").
 *
 *   node tools/hull-models/sheets.mjs                         # draws <navy>.png, as every navy's
 *   await exportGlb(root, 'x-bathyarch.glb', { trim: TRIM }); // lays the model on it
 *
 * trim.mjs draws a sheet in one grey channel, which the client multiplies into the
 * navy's ink. That can say how dark a plate is and nothing else. This sheet says
 * three things, a channel each: **red, the light a plate keeps** by its age, its
 * seams and its grime; **green, how far it has rusted**; **blue, where paint has
 * worn off**, 0 where it holds. None is a colour. packages/frontend/src/game/coats.ts
 * mixes a finish from them, so which steel, which rust and which paint stay the
 * palette's (docs/graphics-standards.md gate 4) and one image serves every finish.
 *
 * **Every plate is one of three ages**, and age runs in patches, since a yard
 * replaces a stretch of plate at a time. An old plate keeps half the light of a new
 * one, and its seams, its rivets and its paint have gone further. A strake's plates are
 * drawn from five lengths.
 *
 * **Rust runs with the water.** It trails aft on a hull and down on a yard (`fall`),
 * from the seam ahead of it and from each rivet. A face may lie either way across a
 * strake, so the sheet holds its plate twice: `along`, where the trail runs back down
 * `u`, and `across`, where it runs back down `v`.
 *
 * **Two bands are paint and not plate.** `bars` is a hazard strip, paint in slanting
 * bars. `figures` is the ten stencilled figures an asset number is set in.
 *
 * **A number has no part of its own.** `stencil` cuts the plate it stands on along the
 * edges of its cells and lays those faces on the figures, at export. Nothing stands
 * proud, so nothing flickers, no outline moves and no draw is added. The cut splits
 * triangles and moves no surface, and every corner it makes is made on each face that
 * meets there, so a closed part stays closed.
 */
import * as THREE from 'three';
import { occludes } from './glb.mjs';
import { encodeRgb } from './png.mjs';
import { hash } from './surface.mjs';
import { facetMids, frameOf, roundAxis, unrolls, writeUv } from './trim.mjs';

/** The sheet's texels: along the plate, and across it. */
export const WIDTH = 512;
export const HEIGHT = 1024;

/**
 * The bands of plate, one set a direction of `flow`: `rows` strakes over `px` rows of
 * texels. One strake is drawn twice, so two parts side by side need not match. `rows` 0 is
 * plain metal, for a fitting too small to be plate.
 */
const BANDS = [
  { rows: 1, px: 32, variant: 0 },
  { rows: 1, px: 32, variant: 1 },
  { rows: 2, px: 64, variant: 0 },
  { rows: 4, px: 128, variant: 0 },
  { rows: 8, px: 176, variant: 0 },
  { rows: 0, px: 26, variant: 0 },
];
const PLATE_PX = BANDS.reduce((sum, { px }) => sum + px, 0);
const BARS = { from: 2 * PLATE_PX, px: 32 };
const FIGURES = { from: BARS.from + BARS.px, px: HEIGHT - BARS.from - BARS.px };

/** The first row of the figures: every finish wears its paint from there on (coats.ts). */
export const FIGURES_FROM = FIGURES.from;

/** One direction's bands, each with the `v` it runs between. */
export const bandsOf = (flow) => {
  let y = flow === 'along' ? 0 : PLATE_PX;
  return BANDS.map((band) => {
    const out = { ...band, v0: y / HEIGHT, v1: (y + band.px) / HEIGHT };
    y += band.px;
    return out;
  });
};

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

/** Smooth noise in [0, 1), `cells` round before it repeats along x, or never at 0. */
function noise(x, y, seed, cells = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const sx = ease(0, 1, x - ix);
  const sy = ease(0, 1, y - iy);
  const at = (i, j) => hash(seed, (cells ? ((i % cells) + cells) % cells : i) + 4096, j + 4096);
  return mix(mix(at(ix, iy), at(ix + 1, iy), sx), mix(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy);
}

/** Where a strake's plates begin, metres along the wrap: `lengthsM` drawn by hash, turned by a whole step. */
function butts({ wrapM, lengthsM }, seed) {
  const cuts = [0];
  const least = Math.min(...lengthsM);
  for (let left = wrapM, i = 0; left > 0; i++) {
    const open = lengthsM.filter((l) => l === left || left - l >= least);
    const length = open[Math.floor(hash(seed, i, 77) * open.length)];
    cuts.push(cuts.at(-1) + length);
    left -= length;
  }
  const turn = 3 * Math.floor(hash(seed, 5, 78) * 16);
  return cuts
    .slice(0, -1)
    .map((c) => (c + turn) % wrapM)
    .sort((a, b) => a - b);
}
const seedOf = (flow, { rows, variant }, strake = 0) =>
  (flow === 'along' ? 0 : 1000) + 100 * rows + 10 * variant + strake;

/** Where paint has flaked, 0 to 1 on a scale the coats read past 0.66: chips drawn out along x. */
const flaking = (x, y, wrapM) =>
  0.42 * noise(x / 1.5 + 3, y / 0.9, 41, wrapM / 1.5) +
  0.36 * noise(x / 0.5, y / 0.35, 42, wrapM / 0.5) +
  0.22 * noise(x / 0.24, y / 0.2, 44, wrapM / 0.24);

/**
 * One plate's three coats. `p` is metres back from the edge the rust runs from and `q` metres
 * along that edge, on a plate `P` by `Q`. (`x`, `y`) is the place on the sheet, for what runs on
 * under a seam, and (`mx`, `my`) the plate's middle there, which is what its age is read at.
 */
function plateCoats(table, { p, q, P, Q, id, x, y, mx, my, along }) {
  const { wrapM, ages, tones, film, seam, seamM, lip, weather, weatherM, grime, rivet, trail } =
    table;
  const patch = 0.74 * noise(mx / 16, my / 9, 14, wrapM / 16) + 0.26 * hash(id, 1);
  const pick = clamp01(0.5 + 1.7 * (patch - 0.5));
  const age = pick < ages[0] ? 0 : pick < ages[0] + ages[1] ? 1 : 2;

  let light = mix(...tones[age], hash(id, 2));
  // A plate was rolled and is not flat, and dirt lies on it.
  light *= 1 + 0.07 * (hash(id, 3) < 0.5 ? -1 : 1) * (2 * (p / P) - 1);
  const dirt =
    0.6 * noise(x / 6, y / 3, 11, wrapM / 6) + 0.4 * noise(x / 1.5, y / 0.8, 12, wrapM / 1.5);
  light *= 1 - grime * ease(0.35, 0.85, dirt);

  let rust = film[age] * (0.5 + noise(x / 3, y / 2, 13, wrapM / 3));
  const stain = (share) => {
    rust = 1 - (1 - rust) * (1 - share);
  };
  // It trails from the seam, each streak its own length.
  const fine = noise(q / 0.55, id * 0.37, 21);
  const wide = noise(q / 2.1, id * 0.61, 22);
  const run = trail.seamM[age] * (0.12 + 1.5 * fine * fine * (0.35 + wide));
  const back = p - seamM;
  if (back >= 0 && back < run) stain(trail.strength[age] * (1 - back / run) ** 1.25);
  // And from each rivet of the two rows that run with the water.
  let head = false;
  for (const side of [q, Q - q]) {
    const off = Math.abs(side - rivet.inM);
    if (off > 0.6) continue;
    const nearest = Math.floor((p - rivet.inM) / rivet.pitchM + 0.5);
    for (const k of [nearest, nearest - 1, nearest - 2]) {
      const at = rivet.inM + k * rivet.pitchM;
      if (at < rivet.inM - 0.01 || at > P - rivet.inM) continue;
      const behind = p - at;
      if (k === nearest && Math.hypot(behind, off) < rivet.radiusM) head = true;
      const tail = trail.rivetM[age] * (0.3 + hash(id, k + 50, side === q ? 1 : 2));
      if (behind > 0 && behind < tail)
        stain(0.85 * trail.strength[age] * (1 - behind / tail) * Math.exp(-((off / 0.24) ** 2)));
    }
  }
  // The two rows athwart the water hold a head and no trail.
  for (const row of [p - rivet.inM, P - p - rivet.inM]) {
    if (Math.abs(row) >= rivet.radiusM) continue;
    const at = rivet.inM + Math.round((q - rivet.inM) / rivet.pitchM) * rivet.pitchM;
    if (at > 0 && at < Q - 0.3 && Math.hypot(q - at, row) < rivet.radiusM) head = true;
  }
  // Old plate blooms.
  const bloom =
    0.65 * noise(x / 2.4 + 9, y / 1.6, 31, wrapM / 2.4) +
    0.35 * noise(x / 0.8, y / 0.55, 32, wrapM / 0.8);
  stain([0, 0.35, 0.85][age] * ease(0.62 - 0.07 * age, 0.8, bloom));

  // Paint goes along the edges and the rivets first, and off an old plate before a new one.
  const edge = Math.min(p, P - p, q, Q - q);
  const worn = flaking(x, y, wrapM) + 0.4 * Math.exp(-edge / 0.75) + [-0.02, 0.05, 0.16][age];
  const [ex, ey] = along ? [x, y] : [y, x];
  const scrape = 0.7 * ease(0.9, 0.95, noise(ex / 7, ey / 0.24, 43));
  const wear = head ? 1 : Math.max(ease(0.66, 0.72, worn), scrape);

  // The lap: shadow under the edge that is covered, light on the lip that covers it.
  const far = Math.min(p, Q - q);
  const near = Math.min(P - p, q);
  if (far < seamM) return [light * seam, Math.max(rust, [0.15, 0.4, 0.7][age]), 1];
  if (near < seamM) return [Math.min(1, light * lip + 0.05), rust * 0.5, 1];
  light *= 1 - weather * (1 - ease(0, weatherM, Math.min(far, near) - seamM));
  if (head) light = Math.min(1, light * 1.22 + 0.04);
  return [light, Math.min(1, rust), wear];
}

/**
 * The stencilled figures, by the strokes each keeps: `a` the head, `b` and `c` down the
 * right, `d` the foot, `e` and `f` up the left, `g` the middle.
 */
const STROKES = [
  'abcdef',
  'bc',
  'abged',
  'abgcd',
  'fgbc',
  'afgcd',
  'afgedc',
  'abc',
  'abcdefg',
  'abcdfg',
];
/** A figure against its own height: how wide, its stroke, the corner cut off it, the stencil's bridge, and the margin round it. */
const FIGURE = { wide: 0.62, stroke: 0.17, cut: 0.1275, bridge: 0.0527, margin: 0.1 };
/** A figure's cell, margins and all, against its height. */
const CELL = { wide: FIGURE.wide + 2 * FIGURE.margin, tall: 1 + 2 * FIGURE.margin };
/** Texels a cell stands in from the ends of its band, so no filter reads the band next to it. */
const CELL_INSET = 1.5;

/** Whether a place on figure `n` is paint, `x` from its left and `y` down from its head, in its own height. */
function isFigure(n, x, y) {
  const { wide, stroke, cut, bridge } = FIGURE;
  if (x < 0 || x > wide || y < 0 || y > 1) return false;
  if (n === 1) {
    // One stroke down the middle, and the flag at its head.
    const left = (wide - stroke) / 2;
    if (x >= left) return x <= left + stroke;
    const foot = stroke + cut;
    return y <= foot && y >= ((left - x) / stroke) * foot;
  }
  const on = STROKES[n];
  const [right, low] = [wide - stroke, 1 - stroke];
  const hits = {
    a: y <= stroke,
    d: y >= low,
    g: Math.abs(y - 0.5) <= stroke / 2,
    f: x <= stroke && y <= 0.5,
    e: x <= stroke && y >= 0.5,
    b: x >= right && y <= 0.5,
    c: x >= right && y >= 0.5,
  };
  // The bridges that hold a stencil's islands in, but in the 7, which has none.
  const bridged = n !== 7 && Math.abs(x - wide / 2) <= bridge / 2;
  if (![...on].some((s) => hits[s] && !(bridged && 'agd'.includes(s)))) return false;
  const corner = (s, t, cx, cy) => on.includes(s) && on.includes(t) && cx + cy < cut;
  return !(
    corner('a', 'f', x, y) ||
    corner('a', 'b', wide - x, y) ||
    corner('d', 'e', x, 1 - y) ||
    corner('d', 'c', wide - x, 1 - y)
  );
}

/** The three coats at a place on the sheet, `u` along it and `v` down its rows, both 0 to 1. */
function coatsAt(table, strakes, u, v) {
  const { wrapM, strakeM, barsM } = table;
  const x = u * wrapM;
  const row = v * HEIGHT;
  if (row >= FIGURES.from) {
    const cells = u * STROKES.length;
    const n = Math.min(STROKES.length - 1, Math.floor(cells));
    const down = (row - FIGURES.from - CELL_INSET) / (FIGURES.px - 2 * CELL_INSET);
    const inside = isFigure(
      n,
      (cells - n) * CELL.wide - FIGURE.margin,
      down * CELL.tall - FIGURE.margin
    );
    // A number is an entry in a register, and is painted again before the plate is: it chips a
    // little and never rusts over.
    const y = down * 6;
    const grime = noise(x / 2, y / 1.4, 52, wrapM / 2);
    return [
      0.96 - 0.12 * grime,
      0.06 * grime,
      inside ? 0.3 * ease(0.62, 0.7, flaking(x, y, wrapM)) : 1,
    ];
  }
  if (row >= BARS.from) {
    const y = ((row - BARS.from) / BARS.px) * strakeM;
    const bar = (x + y) / barsM;
    const on = Math.abs(bar - Math.floor(bar) - 0.5) < 0.25;
    const grime = noise(x / 1.5, y / 0.8, 53, wrapM / 1.5);
    return [
      0.98 - 0.14 * grime,
      0.1 * grime,
      on ? ease(0.66, 0.72, flaking(x, y, wrapM) + 0.05) : 1,
    ];
  }
  const flow = row < PLATE_PX ? 'along' : 'across';
  const bands = strakes[flow];
  const band = bands.find((b) => v < b.v1) ?? bands.at(-1);
  if (band.rows === 0) {
    const n = noise(x / 1.5, v * 300, 51, wrapM / 1.5);
    return [0.86 + 0.1 * n, 0.04 + 0.2 * n * n, ease(0.66, 0.8, n)];
  }
  const span = ((v - band.v0) / (band.v1 - band.v0)) * band.rows;
  const s = Math.min(band.rows - 1, Math.floor(span));
  const up = (span - s) * strakeM;
  const cuts = band.cuts[s];
  const id = seedOf(flow, band, s) * 16;
  const after = cuts.findIndex((c) => c > x);
  const k = after === -1 ? cuts.length - 1 : after - 1;
  const from = k < 0 ? cuts.at(-1) - wrapM : cuts[k];
  const to = k === cuts.length - 1 ? cuts[0] + wrapM : cuts[k + 1];
  const y = s * strakeM + up + 50 * band.rows;
  const plate = {
    id: id + ((k + cuts.length) % cuts.length),
    x,
    y,
    mx: (from + to) / 2,
    my: y - up + 3,
  };
  return flow === 'along'
    ? plateCoats(table, { ...plate, p: to - x, q: up, P: to - from, Q: strakeM, along: true })
    : plateCoats(table, {
        ...plate,
        p: strakeM - up,
        q: x - from,
        P: strakeM,
        Q: to - from,
        along: false,
      });
}

/** Each direction's bands with the butts of every strake on them. */
const strakesOf = (table) =>
  Object.fromEntries(
    ['along', 'across'].map((flow) => [
      flow,
      bandsOf(flow).map((band) => ({
        ...band,
        cuts: Array.from({ length: band.rows }, (_, s) => butts(table, seedOf(flow, band, s))),
      })),
    ])
  );

/** The steps a coat is written in: a hundredth of it, which no eye tells and which takes a quarter off the file. */
const STEP = 3;

/**
 * Draw the sheet: `{ width, size, pixels, png, wrapM, mean }`, `pixels` three bytes a texel with
 * row 0 at `v` 0, each a share of 255 and none encoded as a colour is, and `mean` the three
 * coats' means over the plate. There is no random number in it, so the draw is the same wherever
 * it runs and check.mjs holds the committed file to it.
 */
export function drawCoats(table) {
  const { samples = 2, wrapM } = table;
  const strakes = strakesOf(table);
  const pixels = new Uint8Array(WIDTH * HEIGHT * 3);
  const sum = [0, 0, 0];
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const coats = [0, 0, 0];
      for (let j = 0; j < samples; j++)
        for (let i = 0; i < samples; i++) {
          const at = coatsAt(
            table,
            strakes,
            (x + (i + 0.5) / samples) / WIDTH,
            (y + (j + 0.5) / samples) / HEIGHT
          );
          for (let c = 0; c < 3; c++) coats[c] += at[c] / samples ** 2;
        }
      for (let c = 0; c < 3; c++) {
        const share = clamp01(coats[c]);
        if (y < 2 * PLATE_PX) sum[c] += share;
        pixels[(y * WIDTH + x) * 3 + c] = STEP * Math.round((255 / STEP) * share);
      }
    }
  return {
    width: WIDTH,
    size: HEIGHT,
    pixels,
    png: encodeRgb(WIDTH, HEIGHT, pixels, { filtered: true }),
    wrapM,
    mean: sum.map((s) => s / (WIDTH * 2 * PLATE_PX)),
  };
}

/* ------------------------------------------------------------------ the layout */

/**
 * A yard is built of bigger plate than a hull, and laid at a hull's size it reads as brick: a
 * plate grows with the yard, whole at `fromM` of length and `most` times that at the most.
 */
const YARD_PLATE = { fromM: 90, most: 3 };
/** A face with less than this across is a fitting, and wears plain metal. */
const LEAST_PLATE_M = 1.9;
/** The least a plate is squeezed along its run, as a share, on a face narrower than its strake. */
const LEAST_STRETCH = 0.4;
/** A side triangle of a round part is one whose face is this far off its axis, as trim.mjs has it. */
const SIDE = 0.7;

const nameHash = (s) => {
  let h = 7;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 0x85ebca6b) ^ (h >>> 13);
  return h >>> 0;
};

/** The band whose strakes come nearest a strake over `crossM`, or plain metal under a plate's width. */
function bandFor(bands, crossM, variant, strakeM) {
  if (crossM < LEAST_PLATE_M) return bands.at(-1);
  const off = ({ rows }) => Math.abs(Math.log(crossM / (rows * strakeM)));
  return bands
    .filter((b) => b.rows > 1 || (b.rows === 1 && b.variant === variant))
    .reduce((best, b) => (off(b) < off(best) ? b : best));
}

/** Parts painted over their plate, that would else be a hazard strip by their finish (`paintPlate`). */
const painted = new WeakSet();

/** Lay a part of the bars' finish on plate and not on the bars: gear painted whole, not marked. */
export function paintPlate(mesh) {
  painted.add(mesh);
  return mesh;
}

/**
 * Lay every mesh of `root` on the navy's coats, writing `uv`, and tag each solid unlit material
 * with the sheet's `name`, but for those in `untagged` (trim.mjs `layoutTrim` says why).
 *
 * A face is laid so the rust on it runs `fall`: `aft` on a hull, `down` on a yard. That is the
 * way it runs along the face's longer side on one half of the sheet and across it on the other,
 * so which half a face takes is which of its sides the water runs along. A part starts on a plate
 * its name picks, so two of a size need not match. A plate keeps its shape: where a face has more
 * across than its band has strakes, or less, its plates are as much longer or shorter. A round part
 * is unrolled, and its ends meet on its underside.
 *
 * A part whose finish is `bars` is a hazard strip and is laid on the bars, true to the metre, unless
 * `paintPlate` was handed it. Last, the numbers `stencil` was asked for are cut in.
 */
export function layoutCoats(root, table) {
  const { name, untagged = [], bars, fall = 'aft', strakeM, wrapM } = table;
  root.updateMatrixWorld(true);
  const whole = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  const long = Math.max(whole.x, whole.z);
  const size = fall === 'aft' ? 1 : Math.min(YARD_PLATE.most, Math.max(1, long / YARD_PLATE.fromM));
  const sheet = { strakes: strakesOf(table), size, fall, strakeM, wrapM };
  const bare = new Set(untagged);
  const seen = new Set();
  const materials = new Set();
  const used = new Map([...BANDS.map(({ rows }) => [rows, 0]), ['bars', 0]]);
  const stats = { parts: 0, flat: 0, round: 0, split: 0 };
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    // Two parts that share a geometry stand in two places, and each is laid where it stands.
    if (seen.has(mesh.geometry)) mesh.geometry = mesh.geometry.clone();
    seen.add(mesh.geometry);
    const { material } = mesh;
    const strip = material.name === bars && !painted.has(mesh);
    const laid = layMesh(mesh, sheet, strip);
    stats.parts++;
    for (const key of ['flat', 'round', 'split']) stats[key] += laid[key];
    for (const [rows, n] of laid.used) used.set(rows, used.get(rows) + n);
    const solid = occludes({
      alpha: material.transparent ? 'BLEND' : material.alphaTest > 0 ? 'MASK' : 'OPAQUE',
      opacity: material.opacity ?? 1,
    });
    if (!solid || material.emissive.getHex() !== 0 || bare.has(material.name)) return;
    materials.add(material.name);
    material.userData.trim = name;
  });
  if (stats.parts === 0) throw new Error('layoutCoats: no meshes');
  const written = numbers.get(root) ?? [];
  for (const number of written) stats.split += setNumber(root, number, materials);
  return { ...stats, own: 0, materials, bands: used, numbers: written.map(({ text }) => text) };
}

function layMesh(mesh, { strakes, size, fall, strakeM, wrapM }, strip) {
  const g = mesh.geometry;
  const at = g.attributes.position;
  const count = g.index ? g.index.count : at.count;
  const corner = Uint32Array.from({ length: count }, (_, k) => (g.index ? g.index.getX(k) : k));
  const pos = new Float64Array(count * 3);
  const v = new THREE.Vector3();
  for (let k = 0; k < count; k++)
    v.fromBufferAttribute(at, corner[k])
      .applyMatrix4(mesh.matrixWorld)
      .toArray(pos, k * 3);
  let box = new THREE.Box3().setFromArray(pos);
  const round = unrolls(g);
  // A flat part turned off the axes is laid in its own frame (trim.mjs `frameOf`).
  const turn = round ? null : frameOf(mesh.matrixWorld);
  if (turn) {
    const c = box.getCenter(new THREE.Vector3());
    for (let k = 0; k < count; k++)
      v.fromArray(pos, k * 3)
        .sub(c)
        .applyMatrix3(turn)
        .add(c)
        .toArray(pos, k * 3);
    box = new THREE.Box3().setFromArray(pos);
  }

  const uv = new Float32Array(count * 2);
  const used = new Map([...BANDS.map(({ rows }) => [rows, 0]), ['bars', 0]]);
  const own = nameHash(mesh.name || 'part');
  /**
   * Lay triangle `t`: `runM(k)` metres along it and `across(k)` its share across `crossM`, on the
   * band `plateM` across would take.
   */
  const lay = (t, flow, crossM, runM, across, plateM = crossM) => {
    if (strip) {
      used.set('bars', used.get('bars') + 1);
      // Never wider than the band, and where it would be, smaller both ways: a bar keeps its slant.
      const shrink = Math.max(1, crossM / strakeM);
      for (let k = t * 3; k < t * 3 + 3; k++) {
        uv[k * 2] = runM(k) / shrink / wrapM;
        const row = (Math.min(1, Math.max(0, across(k))) * crossM) / shrink / strakeM;
        uv[k * 2 + 1] = (BARS.from + 0.5 + row * (BARS.px - 1)) / HEIGHT;
      }
      return;
    }
    const band = bandFor(strakes[flow], plateM / size, own & 1, strakeM);
    used.set(band.rows, used.get(band.rows) + 1);
    const stretch = band.rows ? Math.max(LEAST_STRETCH, crossM / (band.rows * strakeM)) : 1;
    const start = band.rows ? band.cuts[0][(own >>> 3) % band.cuts[0].length] : 0;
    for (let k = t * 3; k < t * 3 + 3; k++) {
      uv[k * 2] = (start + runM(k) / stretch) / wrapM;
      uv[k * 2 + 1] = band.v0 + Math.min(1, Math.max(0, across(k))) * (band.v1 - band.v0);
    }
  };

  const tris = count / 3;
  const [a, b, c, n] = Array.from({ length: 4 }, () => new THREE.Vector3());
  const normals = Array.from({ length: tris }, (_, t) => {
    [a, b, c].forEach((p, i) => p.fromArray(pos, (t * 3 + i) * 3));
    return n.crossVectors(b.sub(a), c.sub(a)).normalize().clone();
  });
  let flat = tris;
  if (round) flat = layRound(mesh, { pos, count, box, normals, fall, size, lay });
  else {
    const [lo, hi] = [box.min.toArray(), box.max.toArray()];
    const span = hi.map((top, i) => top - lo[i]);
    normals.forEach((face, t) => {
      const [ax, ay, az] = face.toArray().map(Math.abs);
      const looks = ax >= ay - 1e-6 && ax >= az - 1e-6 ? 0 : ay >= az - 1e-6 ? 1 : 2;
      const [one, two] = [0, 1, 2].filter((i) => i !== looks);
      // What the water runs along here: the keel on a hull and the plumb on a yard, or the other
      // where the face looks that way.
      const water = (fall === 'aft' ? [0, 1] : [1, 0]).find((i) => i !== looks);
      const other = water === one ? two : one;
      const longer = span[one] === span[two] ? (looks + 1) % 3 : span[one] > span[two] ? one : two;
      const [flow, run, cross] =
        longer === water ? ['along', water, other] : ['across', other, water];
      lay(
        t,
        flow,
        span[cross],
        (k) => pos[k * 3 + run] - lo[run],
        (k) => (span[cross] > 0 ? (pos[k * 3 + cross] - lo[cross]) / span[cross] : 0.5)
      );
    });
  }
  return { flat, round: tris - flat, split: writeUv(g, uv, corner), used };
}

/** A round part unrolled, its rust running back down its axis, and its caps laid flat. Returns the caps' triangles. */
function layRound(mesh, { pos, count, box, normals, fall, size, lay }) {
  const axis = new THREE.Vector3()
    .setFromMatrixColumn(mesh.matrixWorld, roundAxis(mesh.geometry))
    .normalize();
  // Up the axis is forward, or up, whichever way round the part was built.
  const { x, y, z } = axis;
  const lead = Math.abs(x) > 0.5 && fall === 'aft' ? x : Math.abs(y) > 0.5 ? y : x || z;
  if (lead < 0) axis.negate();
  // The unroll starts at the crown, so its ends meet on the underside.
  const crown = new THREE.Vector3(0, 1, 0);
  crown.addScaledVector(axis, -crown.dot(axis));
  if (crown.lengthSq() < 1e-6) crown.set(1, 0, 0).addScaledVector(axis, -axis.x);
  crown.normalize();
  const side = new THREE.Vector3().crossVectors(axis, crown);
  const centre = box.getCenter(new THREE.Vector3());
  const d = new THREE.Vector3();
  const [height, angle, across, up] = Array.from({ length: 4 }, () => new Float64Array(count));
  let [h0, h1, radii, rim] = [Infinity, -Infinity, 0, 0];
  for (let k = 0; k < count; k++) {
    d.fromArray(pos, k * 3).sub(centre);
    height[k] = d.dot(axis);
    h0 = Math.min(h0, height[k]);
    h1 = Math.max(h1, height[k]);
    d.addScaledVector(axis, -height[k]);
    [across[k], up[k]] = [d.dot(side), d.dot(crown)];
    radii += d.length();
    rim = Math.max(rim, d.length());
    angle[k] = Math.atan2(across[k], up[k]);
  }
  const girth = (2 * Math.PI * radii) / count;
  const long = h1 - h0;
  const wall = Uint8Array.from(normals, (face) => (Math.abs(face.dot(axis)) < SIDE ? 1 : 0));
  const mids = facetMids(pos, count, angle, normals, wall);
  // A thin pipe is plain however long, and a hoop shorter than a plate is wide is one ring of it.
  const plateM = girth / size < 4 ? 0 : Math.max(long, 2 * size);
  let caps = 0;
  wall.forEach((isWall, t) => {
    if (!isWall) {
      caps++;
      lay(
        t,
        'across',
        2 * rim,
        (k) => across[k] + rim,
        (k) => (up[k] + rim) / (2 * rim || 1)
      );
      return;
    }
    // A triangle across the cut closes toward its facet's middle (trim.mjs `facetMids`).
    const turned = (k) => {
      const off = angle[k] - mids[t];
      return angle[k] - (off > Math.PI ? 2 : off < -Math.PI ? -2 : 0) * Math.PI;
    };
    lay(
      t,
      'across',
      long,
      (k) => (turned(k) / (2 * Math.PI)) * girth,
      (k) => (long > 0 ? (height[k] - h0) / long : 0.5),
      plateM
    );
  });
  return caps;
}

/* ------------------------------------------------------------------ the numbers */

/** Each scene's numbers, set when it is laid out. */
const numbers = new WeakMap();
/** How square a face stands to whoever reads it, to be written on: 56 degrees off at the most. */
const LEGIBLE = 0.55;
/** What a number may lose off its plate before it is refused, in cells. */
const LOST = 0.01;

/**
 * Stencil `text`, all figures, on a part: `at` is the middle of its panel, [x, z] on a `deck` and
 * [x, y] on a flank, and `tall` the panel's height in metres. A panel is as wide as its figures
 * ask (`panelOf`). `side` is `deck`, read from starboard with the bow to the right, or `port` or
 * `starboard`, read from abeam. `turn` swings a deck's panel off the keel, in degrees from the bow
 * towards starboard.
 *
 *   stencil(root, { on: ['casing', 'casing_patch_2'], text: '160', at: [-9, 0], tall: 7 });
 *
 * The first part `on` names has to hold the whole panel, or the export says so and stops: half a
 * number is worse than none. The others are plates lying on it, and the paint runs on over them.
 */
export function stencil(root, { on, text, at, tall, side = 'deck', turn = 0 }) {
  if (!/^\d+$/.test(text)) throw new Error(`stencil: "${text}" is not a number`);
  if (!(side in READER)) throw new Error(`stencil ${text}: no side named ${side}`);
  const number = { on: [on].flat(), text, at, tall, side, turn };
  numbers.set(root, [...(numbers.get(root) ?? []), number]);
}

/** The panel a number of `text` stands on, metres long and tall. */
export const panelOf = (text, tall) => [(tall * text.length * CELL.wide) / CELL.tall, tall];

/** The way to who reads each side: a face looks at them by how far its normal goes along it. */
const READER = {
  deck: new THREE.Vector3(0, 1, 0),
  starboard: new THREE.Vector3(0, 0, 1),
  port: new THREE.Vector3(0, 0, -1),
};

/** Where a place in the world falls on a panel: cells along it, and its share down it. */
function placeOn({ side, at: [x, c], text, tall, turn }) {
  const [long] = panelOf(text, tall);
  const along = (m) => (m / long + 0.5) * text.length;
  const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const hand = side === 'port' ? -1 : 1;
  return ({ x: px, y, z }) => {
    if (side !== 'deck') return [along(hand * (px - x)), (c - y) / tall + 0.5];
    const [dx, dz] = [px - x, z - c];
    return [along(dx * cos + dz * sin), (dz * cos - dx * sin) / tall + 0.5];
  };
}

/** Cut one number into the parts it is asked on. Returns the vertices added. */
function setNumber(root, number, materials) {
  const { on, text, side } = number;
  const place = placeOn(number);
  let added = 0;
  on.forEach((name, i) => {
    const parts = [];
    root.traverse((o) => o.isMesh && o.name === name && parts.push(o));
    if (parts.length === 0) throw new Error(`stencil ${text}: no part named ${name}`);
    let cells = 0;
    for (const part of parts) {
      if (!materials.has(part.material.name))
        throw new Error(`stencil ${text}: ${name} wears no plate to write on`);
      const cut = cutCells(part, place, READER[side], text);
      added += cut.added;
      cells += cut.cells;
    }
    if (i === 0 ? Math.abs(cells - text.length) > LOST : cells === 0)
      throw new Error(
        `stencil ${text} (${side}): ${cells.toFixed(2)} of its ${text.length} cells lie on ${name}`
      );
  });
  return added;
}

/** Positions this close are one corner, metres. */
const ONE_CORNER = 1e-5;
const cornerKey = (at) => at.map((c) => Math.round(c / ONE_CORNER)).join();

/**
 * Cut every face of `mesh` that looks at the `reader` along the cells of a number, and lay what lies
 * in a cell on its figure, but a face the part itself stands over: a duct is hollow, and the far
 * wall of it looks the same way. A corner the cut makes on an edge is given to every face that meets
 * there, so no face ends on the middle of another's side, where a gap a pixel wide would open.
 * Returns the vertices added and the cells covered.
 */
function cutCells(mesh, place, reader, text) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const names = Object.keys(g.attributes);
  const count = g.attributes.position.count;
  const toWorld = mesh.matrixWorld;
  const world = new THREE.Vector3();
  const corners = Array.from({ length: count }, (_, k) => {
    world.fromBufferAttribute(g.attributes.position, k).applyMatrix4(toWorld);
    const values = Object.fromEntries(
      names.map((name) => {
        const { array, itemSize } = g.attributes[name];
        return [name, Array.from(array.subarray(k * itemSize, (k + 1) * itemSize))];
      })
    );
    return { values, at: place(world), world: world.clone() };
  });

  const made = new Map();
  let cells = 0;
  const pieces = [];
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const all = Array.from({ length: count / 3 }, (_, t) => corners.slice(t * 3, t * 3 + 3));
  for (const face of all) {
    e1.subVectors(face[1].world, face[0].world);
    e2.subVectors(face[2].world, face[0].world);
    if (
      e1.cross(e2).normalize().dot(reader) < LEGIBLE ||
      !meets(face, text.length) ||
      isUnder(face, all, reader)
    ) {
      pieces.push(face);
      continue;
    }
    let left = face;
    const keep = (part) => part && pieces.push(part);
    const trimTo = (axis, line, over) => {
      const [under, past] = split(left, axis, line, made);
      keep(over ? under : past);
      left = over ? past : under;
      return left !== null;
    };
    if (!trimTo(0, 0, true) || !trimTo(0, text.length, false)) continue;
    if (!trimTo(1, 0, true) || !trimTo(1, 1, false)) continue;
    for (let i = 0; i < text.length && left; i++) {
      const [cell, rest] = split(left, 0, i + 1, made);
      left = rest;
      if (!cell) continue;
      if (cell.every(({ values }) => values.uv[1] * HEIGHT > FIGURES.from))
        throw new Error(`stencil ${text}: another number stands there on ${mesh.name}`);
      cells += areaOf(cell.map(({ at }) => at));
      const v0 = (FIGURES.from + CELL_INSET) / HEIGHT;
      const v1 = (HEIGHT - CELL_INSET) / HEIGHT;
      pieces.push(
        cell.map((c) => ({
          ...c,
          values: {
            ...c.values,
            uv: [(Number(text[i]) + c.at[0] - i) / STROKES.length, v0 + c.at[1] * (v1 - v0)],
          },
        }))
      );
    }
  }
  const soup = pieces.flatMap((piece) => triangles(withCorners(piece, made)));
  mesh.geometry = welded(soup.flat(), g.attributes);
  return { added: mesh.geometry.attributes.position.count - count, cells };
}

/** Whether a face runs under a panel `long` cells long: one beside it, or past its end, stays whole. */
function meets(face, long) {
  let left = face;
  for (const [axis, line, over] of [
    [0, 0, 1],
    [0, long, 0],
    [1, 0, 1],
    [1, 1, 0],
  ]) {
    left = split(left, axis, line, new Map())[over];
    if (!left) return false;
  }
  return true;
}

/** Whether another face of the same part stands between the middle of this one and the reader. */
function isUnder(face, all, reader) {
  const middle = face.reduce((sum, { world }) => sum.add(world), new THREE.Vector3());
  const ray = new THREE.Ray(middle.divideScalar(3), reader);
  const hit = new THREE.Vector3();
  return all.some(
    (other) =>
      other !== face &&
      ray.intersectTriangle(other[0].world, other[1].world, other[2].world, false, hit) &&
      hit.distanceTo(middle) > ONE_CORNER
  );
}

/** The area of a polygon given by its corners' two coordinates. */
const areaOf = (poly) =>
  Math.abs(
    poly.reduce((sum, [x, y], i) => {
      const [nx, ny] = poly[(i + 1) % poly.length];
      return sum + x * ny - nx * y;
    }, 0)
  ) / 2;

/** A corner between two, `t` of the way, every value it carries drawn between theirs. */
function between(a, b, t) {
  const mixed = (p, q) => p.map((v, i) => mix(v, q[i], t));
  const values = Object.fromEntries(
    Object.keys(a.values).map((name) => [name, mixed(a.values[name], b.values[name])])
  );
  return { values, at: mixed(a.at, b.at), world: a.world.clone().lerp(b.world, t) };
}

/** A convex polygon parted where its place along `axis` reads `line`: the part under it and the part past it, null for none. */
function split(poly, axis, line, made) {
  const near = 1e-7;
  const off = poly.map(({ at }) => at[axis] - line);
  if (off.every((d) => d <= near)) return [poly, null];
  if (off.every((d) => d >= -near)) return [null, poly];
  const [under, past] = [[], []];
  poly.forEach((a, i) => {
    const j = (i + 1) % poly.length;
    if (off[i] <= near) under.push(a);
    if (off[i] >= -near) past.push(a);
    if (Math.min(off[i], off[j]) >= -near || Math.max(off[i], off[j]) <= near) return;
    // Two faces that share this side come at it from either end, and have to make one corner.
    const [from, to] = off[i] < off[j] ? [i, j] : [j, i];
    const corner = between(poly[from], poly[to], off[from] / (off[from] - off[to]));
    const key = cornerKey(corner.values.position);
    if (made.has(key)) corner.values.position = made.get(key);
    else made.set(key, corner.values.position);
    under.push(corner);
    past.push(corner);
  });
  return [under, past];
}

/** A polygon with every corner in `made` that stands on one of its sides added to it. */
function withCorners(poly, made) {
  const known = new Set(poly.map(({ values }) => cornerKey(values.position)));
  const v = (at) => new THREE.Vector3(...at);
  return poly.flatMap((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const [from, to] = [v(a.values.position), v(b.values.position)];
    const side = to.clone().sub(from);
    const long = side.length();
    const on = [];
    for (const [key, at] of made) {
      if (known.has(key)) continue;
      const p = v(at).sub(from);
      const t = p.dot(side) / (long * long);
      if (t <= 0 || t >= 1 || p.addScaledVector(side, -t).length() > ONE_CORNER) continue;
      const corner = between(a, b, t);
      corner.values.position = at;
      on.push([t, corner]);
    }
    return [a, ...on.sort((p, q) => p[0] - q[0]).map(([, corner]) => corner)];
  });
}

/** A convex polygon as triangles, none without area though corners stand along its sides: the squattest ear last. */
function triangles(poly) {
  const ring = [...poly];
  const out = [];
  const [e1, e2] = [new THREE.Vector3(), new THREE.Vector3()];
  const area = (...three) => {
    const [a, b, c] = three.map(({ values }) => new THREE.Vector3(...values.position));
    return e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() / 2;
  };
  const least = 1e-8;
  while (ring.length > 3) {
    let whole = 0;
    for (let i = 2; i < ring.length; i++) whole += area(ring[0], ring[i - 1], ring[i]);
    let best = null;
    ring.forEach((corner, i) => {
      const ear = [ring.at(i - 1), corner, ring[(i + 1) % ring.length]];
      const m2 = area(...ear);
      if (m2 <= least || whole - m2 <= least) return;
      const spans = ear.map((p, k) => p.world.distanceTo(ear[(k + 1) % 3].world));
      const shape = m2 / Math.max(...spans) ** 2;
      if (!best || shape > best.shape) best = { i, ear, shape };
    });
    if (best === null) break;
    out.push(best.ear);
    ring.splice(best.i, 1);
  }
  out.push(ring.slice(0, 3));
  return out;
}

/** Corners as an indexed geometry, one vertex for every corner alike in all it carries. */
function welded(corners, like) {
  const kept = [];
  const seen = new Map();
  const index = corners.map(({ values }) => {
    const key = Object.values(values).flat().map(Math.fround).join();
    if (!seen.has(key)) seen.set(key, kept.push(values) - 1);
    return seen.get(key);
  });
  const out = new THREE.BufferGeometry();
  for (const [name, { itemSize, normalized }] of Object.entries(like))
    out.setAttribute(
      name,
      new THREE.Float32BufferAttribute(
        kept.flatMap((values) => values[name]),
        itemSize,
        normalized
      )
    );
  out.setIndex(index);
  return out;
}
