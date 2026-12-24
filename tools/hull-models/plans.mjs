/**
 * Every hull's plan read against the silhouette law (docs/factions.md,
 * "Silhouette law", "The bands, and how each is read"; #2025, off #2023).
 *
 *   node tools/hull-models/plans.mjs                 # the table, then every hull out of band
 *   node tools/hull-models/plans.mjs reed lure       # only those rows; the comparisons see all
 *   node tools/hull-models/plans.mjs --json          # the readings, for a script
 *
 * A plan is the alpha of a hull's baked albedo map
 * (packages/frontend/src/assets/hulls/maps/*-albedo.png), solid where the
 * alpha is at least half: the bake blends a part at its own opacity, and
 * glb.mjs `occludes` draws the same line for a reader that cannot blend.
 * All 74 maps are read, the 62 on the roster sheet and the Directorate's
 * Acolyte, Lure, Thurible and Verger as the other three navies field them,
 * since rule 2 names those four kinds. A hull's navy is its model file's
 * suffix (tools/hull-maps/models.mjs), and its kind is its slug without one.
 *
 * **The keel is taken from the model**, because the map does not carry it.
 * The bake centres each model on three's `Box3.setFromObject`, which unions
 * each primitive's accessor bounds carried through its node's world matrix
 * (.claude/skills/hull-intake/scripts/page.html), so a one-sided fin moves
 * the map's middle off the keel. `keelOf` recomputes that box from the
 * GLB's JSON alone — the same bounds, the same eight corners — and puts the
 * model's z = 0 at `−minZ / (maxZ − minZ)` of the map's height, port (−z)
 * at the top. A best-fit axis would hide the very lopsidedness the mirror
 * band is there to read. The same box predicts the map's pixel size, and a
 * map whose size disagrees with its model by more than a pixel is refused
 * rather than read about a keel that may be wrong.
 *
 * Each measure is the law's sentence, in the law's order:
 *
 * - **Mirror**: the plan's area shared with its reflection across the keel,
 *   over the area either covers.
 * - **Fill**: the plan's area over its tight bounding rectangle.
 * - **Overlap**: two plans scaled to one length, bow on bow and keel on keel,
 *   shared area over either's, the larger of the two orientations across the
 *   keel. The nearest plan is the hull of highest overlap.
 * - **Body waists**: a morphological opening by a disc 3 % of the length
 *   across strips every part thinner than that, scale-free since the radius
 *   is the hull's own length in pixels, down to a floor: a disc under a
 *   pixel in radius fits every solid pixel, so a plan under 66⅔ px long,
 *   16⅔ m at MAP_PPM, strips nothing (#2082). The body is what of the
 *   opening lies on the keel, and its full beam at a station is its span
 *   across both flanks. Over the middle 70 % of the length, a notch is a local least
 *   beam; its depth is the shallower of the two bulges either side of it
 *   less its beam, the bulge on each side being the widest beam before the
 *   profile drops lower than the notch. A notch counts when that depth is at
 *   least 10 % of the widest beam, and is read as a share of the smaller
 *   bulge.
 * - **Forked reach**: the stations ahead of the body's foremost bulge where
 *   the plan stands off the keel on both flanks, a run each side clear of
 *   it, with water or a rostrum (a part the opening stripped) on the keel
 *   and no body there, over the length. The foremost bulge is the first beam maximum from the
 *   bow that the profile drops 10 % of the widest beam behind, or the widest.
 * - **Limbs**: the parts the opening stripped, and any lump it left off the
 *   keel, as connected pieces beside the body, a flank each by their centre;
 *   a piece that touches the keel is neither flank's. A piece's reach is its
 *   farthest pixel from the body. A limb counts at 4 m or more. A plan that
 *   differs from its reflection only in a seam a pixel thick along its
 *   outline is mirrored, and its limbs are read off it made even across the
 *   keel (`evenPlan`, #2098). On a hull in lapped plates the shell is body out
 *   to its drawn corners, which are thin enough to be stripped as a limb is: so
 *   a corner is no limb, and a limb stands clear of the corner beside it
 *   (`footprint`, #2268).
 * - **Accent**: a line in the hull script's header (its leading doc comment)
 *   that starts `Accent:`, one a part. Absent is "none".
 *
 * The bands are the law's table, the Reed and the Rootstock exempt from the
 * mirror band by name. Advisory, like facets.mjs: it exits 0 whatever it
 * finds, because it reports what the remodels in #2023 have left to do.
 * test/plans.test.mjs holds each measure to small synthetic plans.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeRgba } from './png.mjs';
import { readGlb } from './glb.mjs';
import { NAVIES } from './finishes.mjs';
import { UNITS } from '../hull-maps/models.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const MAPS = join(repo, 'packages/frontend/src/assets/hulls/maps');
const MODELS = join(repo, 'docs/concept-art/models');
const SCRIPTS = join(here, 'hulls');

/** MAP_PPM in tools/hull-maps/build.mjs: the maps carry no metadata. */
export const MAP_PPM = 4;

/** The law's numbers, as docs/factions.md "The bands, and how each is read" gives them. */
export const LAW = {
  strip: 0.03, // parts thinner than this share of the length are not body
  ends: 0.15, // the head and the tail stock, left out of the waist count
  notch: 0.1, // a notch counts at this share of the widest beam deep
  segment: [0.1, 0.35], // a Directorate segment join
  stem: 0.4, // a Commune stem pinch
  limbM: 4, // a limb stands this far clear of the body
  limbs: 3, // a side, over 50 m
  longM: 50,
  reach: 0.1,
  kinds: 0.85, // own navy, another kind
  sizes: 0.75, // own navy's three size classes
};

export const NAVY = {
  bathyarch: { name: 'Consortium', mirror: 0.85, accent: 'may', fill: [0.65, 0.9] },
  pelagia: { name: 'Commune', mirror: 0.85, accent: 'one', waists: 'stem' },
  directorate: {
    name: 'Directorate',
    mirror: 0.85,
    accent: 'one',
    waists: 'segments',
    reach: true,
    limbs: true,
  },
  hadron: { name: 'Knights', mirror: 0.97, accent: 'none' },
};

/** Exempt from the mirror band by name: a stem's leaves alternate (factions.md, the Commune). */
export const MIRROR_EXEMPT = new Set(['reed', 'rootstock']);

/** The three hulls rule 3 holds apart at the tighter figure. */
export const SIZE_CLASSES = new Set(['light-scout', 'corvette', 'cruiser']);

// --- the keel ---------------------------------------------------------------

function compose(n) {
  if (n.matrix) return n.matrix.slice();
  const [tx, ty, tz] = n.translation ?? [0, 0, 0];
  const [qx, qy, qz, qw] = n.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale ?? [1, 1, 1];
  const [xx, yy, zz] = [qx * qx, qy * qy, qz * qz];
  const [xy, xz, yz] = [qx * qy, qx * qz, qy * qz];
  const [wx, wy, wz] = [qw * qx, qw * qy, qw * qz];
  return [
    (1 - 2 * (yy + zz)) * sx,
    2 * (xy + wz) * sx,
    2 * (xz - wy) * sx,
    0,
    2 * (xy - wz) * sy,
    (1 - 2 * (xx + zz)) * sy,
    2 * (yz + wx) * sy,
    0,
    2 * (xz + wy) * sz,
    2 * (yz - wx) * sz,
    (1 - 2 * (xx + yy)) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
}

function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

/**
 * The box the bake centres on, from a glTF's JSON: three's non-precise
 * `Box3.setFromObject`, which takes each primitive's bounding box — the
 * POSITION accessor's min and max, as GLTFLoader sets it — and unions its
 * eight corners through the node's world matrix. Not the vertices' own
 * extent: a rotated part's corners reach past its vertices, and the bake
 * centred on the corners.
 */
export function bakeBox(json) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const walk = (i, parent) => {
    const node = json.nodes[i];
    const m = parent ? mul(parent, compose(node)) : compose(node);
    if (node.mesh !== undefined)
      for (const prim of json.meshes[node.mesh].primitives) {
        const a = json.accessors[prim.attributes.POSITION];
        for (let c = 0; c < 8; c++) {
          const p = [0, 1, 2].map((d) => ((c >> d) & 1 ? a.max[d] : a.min[d]));
          for (let d = 0; d < 3; d++) {
            const v = m[d] * p[0] + m[4 + d] * p[1] + m[8 + d] * p[2] + m[12 + d];
            if (v < min[d]) min[d] = v;
            if (v > max[d]) max[d] = v;
          }
        }
      }
    for (const c of node.children ?? []) walk(c, m);
  };
  for (const i of json.scenes[json.scene ?? 0].nodes) walk(i, null);
  return { min, max };
}

/** A GLB's JSON chunk. */
export function glbJson(path) {
  const buf = readFileSync(path);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`${path}: not a GLB`);
  return JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
}

/**
 * Where the model's z = 0 falls on its map, in rows from the top edge, and
 * the map size the bake would have written at `lengthM` and `ppm`. The bake
 * yaws a model whose Z footprint is the longer; no hull is, and one that
 * were would have no keel along the map, so it is refused.
 */
export function keelOf(box, lengthM, ppm = MAP_PPM) {
  const sx = box.max[0] - box.min[0];
  const sz = box.max[2] - box.min[2];
  if (sz > sx) throw new Error('the bake yaws a model wider than it is long');
  const scale = lengthM / sx;
  return {
    width: Math.max(2, Math.ceil(lengthM * ppm)),
    height: Math.max(2, Math.ceil(sz * scale * ppm)),
    fraction: -box.min[2] / sz,
  };
}

// --- a plan -----------------------------------------------------------------

/**
 * A plan: `{ w, h, m, a, keel, ppm }` — `m` one byte a pixel, 1 solid; `a`
 * the map's alpha it was cut from, which a plan drawn without one lacks; `keel`
 * the keel's row coordinate from the top edge (a pixel's centre is at
 * row + 0.5); `ppm` pixels a metre. Built from RGBA bytes by `planOf`.
 */
export function planOf({ width, height, pixels }, keelFraction, lengthM) {
  const m = new Uint8Array(width * height);
  const a = new Uint8Array(width * height);
  for (let i = 0; i < m.length; i++) {
    a[i] = pixels[i * 4 + 3];
    m[i] = a[i] >= 128 ? 1 : 0;
  }
  return { w: width, h: height, m, a, keel: keelFraction * height, ppm: width / lengthM };
}

/** The tight box of a plan's solid pixels, inclusive, and its area. */
export function extent({ w, h, m }) {
  let x0 = w;
  let x1 = -1;
  let y0 = h;
  let y1 = -1;
  let area = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (m[y * w + x]) {
        area++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return { x0, x1, y0, y1, area, length: x1 - x0 + 1 };
}

/**
 * Mirror: shared area over either's, the plan against itself reflected
 * across the keel. The reflection lands between rows when the keel does, so
 * it is sampled linearly; a linear resample keeps the area, so the union is
 * twice the area less the shared part.
 */
export function mirror(plan) {
  const { w, h, m, keel } = plan;
  let area = 0;
  let shared = 0;
  for (let y = 0; y < h; y++) {
    const r = 2 * keel - y - 1; // the row this one's centre reflects onto
    const r0 = Math.floor(r);
    const t = r - r0;
    for (let x = 0; x < w; x++) {
      const v = m[y * w + x];
      if (!v) continue;
      area++;
      const a = r0 >= 0 && r0 < h ? m[r0 * w + x] : 0;
      const b = r0 + 1 >= 0 && r0 + 1 < h ? m[(r0 + 1) * w + x] : 0;
      shared += Math.min(1, a * (1 - t) + b * t);
    }
  }
  return area ? shared / (2 * area - shared) : 0;
}

/** Fill: area over the tight bounding rectangle. */
export function fill(plan) {
  const e = extent(plan);
  return e.area ? e.area / (e.length * (e.y1 - e.y0 + 1)) : 0;
}

// --- distance, opening, pieces --------------------------------------------

/**
 * Felzenszwalb and Huttenlocher's 1-D squared distance transform of `f`
 * over `n` samples into `d`: the lower envelope of the parabolas rooted at
 * each sample. Water far from any seed carries `FAR`, a finite stand-in
 * for infinity, since the envelope's intersections divide by differences.
 */
const FAR = 1e20;
function dt1(f, n, d, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}

/** Squared distance from every pixel to the nearest pixel where `seed` is 1. */
export function distance2(seed, w, h) {
  const out = new Float64Array(w * h);
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = seed[y * w + x] ? 0 : FAR;
    dt1(f, h, d, v, z);
    for (let y = 0; y < h; y++) out[y * w + x] = d[y];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = out[y * w + x];
    dt1(f, w, d, v, z);
    for (let x = 0; x < w; x++) out[y * w + x] = d[x];
  }
  return out;
}

/**
 * A morphological opening by a disc of `radius` pixels: what is left where
 * the disc fits. The plan is padded with water first, since the map's edge
 * is the hull's.
 */
export function opening({ w, h, m }, radius) {
  const pad = Math.ceil(radius) + 2;
  const W = w + 2 * pad;
  const H = h + 2 * pad;
  const water = new Uint8Array(W * H).fill(1);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) water[(y + pad) * W + x + pad] = m[y * w + x] ? 0 : 1;
  const r2 = radius * radius;
  const toWater = distance2(water, W, H);
  const core = new Uint8Array(W * H);
  for (let i = 0; i < core.length; i++) core[i] = toWater[i] > r2 ? 1 : 0;
  const toCore = distance2(core, W, H);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      out[y * w + x] = m[y * w + x] && toCore[(y + pad) * W + x + pad] <= r2 ? 1 : 0;
  return out;
}

/** 8-connected pieces of `m`: a label per pixel (0 for water) and the count. */
export function pieces(m, w, h) {
  const label = new Int32Array(w * h);
  const stack = [];
  let n = 0;
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || label[i]) continue;
    label[i] = ++n;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop();
      const x = j % w;
      const y = (j - x) / w;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const k = yy * w + xx;
          if (m[k] && !label[k]) {
            label[k] = n;
            stack.push(k);
          }
        }
    }
  }
  return { label, count: n };
}

/**
 * The body: the opening's pieces that lie on the keel — a pixel within a
 * row of it. A stem stripped thin leaves its buds as pieces, and each still
 * sits on the keel; an outrigger left whole does not. With nothing on the
 * keel, the largest piece.
 */
export function bodyOf(plan) {
  const { w, h, keel } = plan;
  const length = extent(plan).length;
  const opened = opening(plan, (LAW.strip * length) / 2);
  const { label, count } = pieces(opened, w, h);
  const keep = new Uint8Array(count + 1);
  const size = new Int32Array(count + 1);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = label[y * w + x];
      if (!l) continue;
      size[l]++;
      if (Math.abs(y + 0.5 - keel) <= 1) keep[l] = 1;
    }
  if (!keep.some(Boolean) && count) keep[size.indexOf(Math.max(...size))] = 1;
  const body = new Uint8Array(w * h);
  for (let i = 0; i < body.length; i++) body[i] = keep[label[i]];
  return body;
}

/** The body's full beam at every column: its span across both flanks, in pixels. */
export function beamOf(body, w, h) {
  const beam = new Int32Array(w);
  for (let x = 0; x < w; x++) {
    let top = -1;
    let bottom = -1;
    for (let y = 0; y < h; y++)
      if (body[y * w + x]) {
        if (top < 0) top = y;
        bottom = y;
      }
    beam[x] = top < 0 ? 0 : bottom - top + 1;
  }
  return beam;
}

// --- waists ------------------------------------------------------------------

/**
 * The notches of a beam profile between columns `lo` and `hi`, inclusive:
 * each local least beam (a flat run read once), with its bulges — the
 * widest beam on each side before the profile drops lower than the notch,
 * or the window's end. Leftward the walk stops at a beam lower than the
 * notch's and rightward at one lower or equal, so two equal notches with a
 * ridge between are one deep notch and one as deep as the ridge. Returns
 * `{ at, beam, left, right, depth, share }`, `depth` in pixels.
 */
export function notches(beam, lo, hi) {
  const out = [];
  let x = lo + 1;
  while (x < hi) {
    let end = x;
    while (end + 1 < hi && beam[end + 1] === beam[x]) end++;
    const b = beam[x];
    if (beam[x - 1] > b && beam[end + 1] > b) {
      let left = b;
      for (let i = x - 1; i >= lo && beam[i] >= b; i--) left = Math.max(left, beam[i]);
      let right = b;
      for (let i = end + 1; i <= hi && beam[i] > b; i++) right = Math.max(right, beam[i]);
      const bulge = Math.min(left, right);
      out.push({
        at: (x + end) / 2,
        beam: b,
        left,
        right,
        depth: bulge - b,
        share: (bulge - b) / bulge,
      });
    }
    x = end + 1;
  }
  return out;
}

/** The waists the law counts: notches in the middle 70 %, 10 % of the widest beam deep. */
export function waists(plan, body = bodyOf(plan)) {
  const { w, h } = plan;
  const e = extent(plan);
  const beam = beamOf(body, w, h);
  const widest = Math.max(...beam);
  const lo = Math.ceil(e.x0 + LAW.ends * e.length);
  const hi = Math.floor(e.x1 - LAW.ends * e.length);
  return notches(beam, lo, hi).filter((n) => n.depth >= LAW.notch * widest);
}

// --- forked reach ----------------------------------------------------------

/**
 * The body's foremost bulge, as a column: walking from the bow, the first
 * beam maximum the profile drops 10 % of the widest beam behind before it
 * grows past it, or the one nothing aft of it outgrows. The bow is +x, the
 * map's right.
 */
export function foremostBulge(beam, x0, x1) {
  const widest = Math.max(...beam);
  for (let x = x1; x >= x0; x--) {
    const b = beam[x];
    if (!b || (x < x1 && beam[x + 1] > b) || (x > x0 && beam[x - 1] > b)) continue;
    let low = b;
    let i = x - 1;
    for (; i >= x0 && beam[i] <= b; i--) low = Math.min(low, beam[i]);
    if (i < x0 || b - low >= LAW.notch * widest) return x;
  }
  return x0;
}

/**
 * Whether a column is forked: a run wholly to port and a run wholly to
 * starboard, neither touching the keel, and no body on the keel between
 * them. What stands on the keel there is water or a rostrum — a part the
 * opening stripped, thinner than 3 % of the length. A body on the keel with
 * legs splayed off both flanks is a body, not a fork.
 */
export function forked(plan, body, x) {
  const { w, h, m, keel } = plan;
  for (let y = Math.max(0, Math.floor(keel - 1)); y <= Math.min(h - 1, Math.ceil(keel)); y++)
    if (Math.abs(y + 0.5 - keel) <= 0.5 && body[y * w + x]) return false;
  let port = false;
  let starboard = false;
  let y = 0;
  while (y < h) {
    if (!m[y * w + x]) {
      y++;
      continue;
    }
    const s = y;
    while (y < h && m[y * w + x]) y++;
    // the run covers rows [s, y); it touches the keel within half a row
    if (y < keel - 0.5) port = true;
    else if (s > keel + 0.5) starboard = true;
  }
  return port && starboard;
}

/** Forked reach: forked columns ahead of the foremost bulge, over the length. */
export function reach(plan, body = bodyOf(plan)) {
  const e = extent(plan);
  const beam = beamOf(body, plan.w, plan.h);
  const bulge = foremostBulge(beam, e.x0, e.x1);
  let n = 0;
  for (let x = bulge + 1; x <= e.x1; x++) if (forked(plan, body, x)) n++;
  return n / e.length;
}

// --- limbs -------------------------------------------------------------------

/** The parts of a shell in lapped plates (directorate.mjs `lappedPlates`), or none on any other hull. */
export const lappedParts = (parts) =>
  parts.some(({ name }) => /^tergite_lip_\d+$/.test(name))
    ? parts.filter(({ name }) => /^tergite_/.test(name))
    : [];

/**
 * What `parts` cover of a plan, as a function of the plan, since the even plan
 * of a mirrored hull stands on rows of its own: one byte a pixel, 1 where a face
 * lies under the pixel's middle. `box` is the one the bake centred on
 * (`bakeBox`), so the pixels are the map's.
 */
export const footprint = (parts, box, lengthM) => (plan) => {
  const { w, h, keel, ppm } = plan;
  const out = new Uint8Array(w * h);
  const scale = (lengthM / (box.max[0] - box.min[0])) * ppm;
  for (const { positions: a } of parts)
    for (let t = 0; t < a.length; t += 9) {
      const px = [0, 3, 6].map((i) => (a[t + i] - box.min[0]) * scale);
      const py = [2, 5, 8].map((i) => keel + a[t + i] * scale);
      const det = (px[1] - px[0]) * (py[2] - py[0]) - (px[2] - px[0]) * (py[1] - py[0]);
      if (Math.abs(det) < 1e-9) continue;
      const [y0, y1] = [
        Math.max(0, Math.floor(Math.min(...py))),
        Math.min(h, Math.ceil(Math.max(...py))),
      ];
      const [x0, x1] = [
        Math.max(0, Math.floor(Math.min(...px))),
        Math.min(w, Math.ceil(Math.max(...px))),
      ];
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const [dx, dy] = [x + 0.5 - px[0], y + 0.5 - py[0]];
          const u = (dx * (py[2] - py[0]) - (px[2] - px[0]) * dy) / det;
          const v = ((px[1] - px[0]) * dy - dx * (py[1] - py[0])) / det;
          if (u >= 0 && v >= 0 && u + v <= 1) out[y * w + x] = 1;
        }
    }
  return out;
};

/**
 * The pieces beside the body: what is solid and not body, in 8-connected
 * pieces whose centre lies over the body's length, a flank each by which
 * side of the keel the centre falls. Each piece's reach is its farthest
 * pixel from the body, in metres. Pieces ahead of the body are its reach and
 * pieces astern its tail, not a flank's limbs. A piece touching the keel, a
 * pixel whose centre lies within half a row of it, is the keel's: a blade's
 * point or a bar across a slot, which a centre on the keel itself once
 * filed to starboard (#2098). `shell`, a mask of the plan, is body too, however
 * thin (#2268).
 */
export function limbs(plan, bulk = bodyOf(plan), shell = null) {
  const { w, h, m, keel, ppm } = plan;
  const body = shell ? bulk.map((v, i) => (v || (shell[i] && m[i]) ? 1 : 0)) : bulk;
  const rest = new Uint8Array(w * h);
  let bx0 = w;
  let bx1 = -1;
  for (let i = 0; i < rest.length; i++) {
    rest[i] = m[i] && !body[i] ? 1 : 0;
    if (body[i]) {
      const x = i % w;
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
    }
  }
  const toBody = distance2(body, w, h);
  const { label, count } = pieces(rest, w, h);
  const acc = Array.from({ length: count + 1 }, () => ({
    n: 0,
    sx: 0,
    sy: 0,
    far: 0,
    keel: false,
  }));
  for (let i = 0; i < rest.length; i++) {
    const l = label[i];
    if (!l) continue;
    const a = acc[l];
    const y = Math.floor(i / w) + 0.5;
    a.n++;
    a.sx += (i % w) + 0.5;
    a.sy += y;
    if (Math.abs(y - keel) <= 0.5) a.keel = true;
    if (toBody[i] > a.far) a.far = toBody[i];
  }
  const out = { port: [], starboard: [] };
  for (const a of acc.slice(1)) {
    const cx = a.sx / a.n;
    if (a.keel || cx < bx0 || cx > bx1 + 1) continue;
    const reachM = Math.sqrt(a.far) / ppm;
    (a.sy / a.n < keel ? out.port : out.starboard).push(reachM);
  }
  return out;
}

/**
 * The plan's alpha moved by at most a quarter of a row, so the keel falls on
 * a row's edge or its centre and every row reflects onto a whole row, with
 * rows added so the grid holds its own reflection. Sampled linearly, as
 * `mirror` samples. A plan drawn without alpha takes its mask as alpha.
 */
function aligned(plan) {
  const { w, h, m, keel } = plan;
  const a = plan.a ?? Uint8Array.from(m, (v) => v * 255);
  const k = Math.round(2 * keel) / 2;
  const shift = k - keel;
  const lo = Math.min(0, 2 * k - h) - 1;
  const H = Math.max(h, 2 * k) + 1 - lo;
  const alpha = new Float64Array(w * H);
  for (let j = 0; j < H; j++) {
    const s = j + lo - shift; // the source row this one's centre falls in, fractionally
    const s0 = Math.floor(s);
    const t = s - s0;
    for (let x = 0; x < w; x++) {
      const p = s0 >= 0 && s0 < h ? a[s0 * w + x] : 0;
      const q = s0 + 1 >= 0 && s0 + 1 < h ? a[(s0 + 1) * w + x] : 0;
      alpha[j * w + x] = p * (1 - t) + q * t;
    }
  }
  return { w, H, keel: k - lo, alpha };
}

/**
 * The plan made even across its keel, or null when it is not mirrored.
 *
 * A model mirrored to the millimetre still bakes a map that differs from its
 * reflection along its outline: the raster's phase lands an anti-aliased
 * edge pixel above half alpha on one flank and below it on the other. A
 * part's reach then crosses the 4 m line on one flank alone, as the
 * Knights' Lure read 3.95 m to port and 4.03 m to starboard (#2098), on the
 * folded limbs it carried until #2031 redrew it. Every reading
 * at a threshold flips on such a pixel; only an even plan reads both flanks
 * alike. So a plan is mirrored when each pixel its reflection disagrees with
 * touches, among its eight neighbours, both a pixel the two share as solid
 * and one they share as water: a seam at most a pixel thick along the
 * outline. A part on one flank alone fails, since its far pixels touch no
 * shared solid, and so does a one-pixel spike past its root. The even plan
 * is solid where the mean of a pixel's alpha and its reflection's is at
 * least half, as `planOf` cuts it.
 */
export function evenPlan(plan) {
  const { w, H, keel, alpha } = aligned(plan);
  const solid = (j, x) => j >= 0 && j < H && x >= 0 && x < w && alpha[j * w + x] >= 128;
  const twin = (j) => 2 * keel - 1 - j;
  const m = new Uint8Array(w * H);
  for (let j = 0; j < H; j++)
    for (let x = 0; x < w; x++) {
      const v = solid(j, x);
      if (v !== solid(twin(j), x)) {
        let shared = false;
        let water = false;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const s = solid(j + dy, x + dx);
            if (s !== solid(twin(j + dy), x + dx)) continue;
            if (s) shared = true;
            else water = true;
          }
        if (!shared || !water) return null;
      }
      m[j * w + x] = alpha[j * w + x] + alpha[twin(j) * w + x] >= 256 ? 1 : 0;
    }
  return { w, h: H, m, keel, ppm: plan.ppm };
}

/**
 * Limbs as the roster reads them: off the even plan when the plan is
 * mirrored, so a mirrored hull reads the same rank down both flanks, and
 * off the plan as baked when it is not, so a part on one flank stays one.
 * `shell` is a `footprint`, laid on whichever plan is read.
 */
export function flankLimbs(plan, body = bodyOf(plan), shell = null) {
  const even = evenPlan(plan);
  return even ? limbs(even, bodyOf(even), shell?.(even)) : limbs(plan, body, shell?.(plan));
}

// --- overlap -------------------------------------------------------------

/** Columns a plan is resampled to for overlap; rows run a length each side of the keel. */
export const GRID = 192;

/**
 * A plan on the overlap grid: `GRID` columns over its length, bow on the
 * right, and square cells, so the rows reach one length to port and one to
 * starboard with the keel on the line between rows GRID − 1 and GRID. Each
 * cell is the share of nine samples that land on solid.
 */
export function canonical(plan) {
  const { w, h, m, keel } = plan;
  const e = extent(plan);
  const cell = e.length / GRID;
  const out = new Float32Array(GRID * 2 * GRID);
  let rowLo = 2 * GRID;
  let rowHi = -1;
  for (let j = 0; j < 2 * GRID; j++)
    for (let i = 0; i < GRID; i++) {
      let hits = 0;
      for (let sj = 0; sj < 3; sj++)
        for (let si = 0; si < 3; si++) {
          const x = Math.floor(e.x0 + (i + (si + 0.5) / 3) * cell);
          const y = Math.floor(keel + (j - GRID + (sj + 0.5) / 3) * cell);
          if (x >= 0 && x < w && y >= 0 && y < h && m[y * w + x]) hits++;
        }
      if (hits) {
        out[j * GRID + i] = hits / 9;
        if (j < rowLo) rowLo = j;
        if (j > rowHi) rowHi = j;
      }
    }
  return { cells: out, rowLo, rowHi };
}

/** Overlap of two canonical plans: the larger of the two orientations across the keel. */
export function overlap(a, b) {
  const lo = Math.min(a.rowLo, 2 * GRID - 1 - a.rowHi, b.rowLo, 2 * GRID - 1 - b.rowHi);
  const hi = 2 * GRID - 1 - lo;
  let best = 0;
  for (const flip of [false, true]) {
    let shared = 0;
    let either = 0;
    for (let j = lo; j <= hi; j++) {
      const jb = flip ? 2 * GRID - 1 - j : j;
      for (let i = 0; i < GRID; i++) {
        const p = a.cells[j * GRID + i];
        const q = b.cells[jb * GRID + i];
        shared += Math.min(p, q);
        either += Math.max(p, q);
      }
    }
    if (either) best = Math.max(best, shared / either);
  }
  return best;
}

// --- the accent ------------------------------------------------------------

/** The accents a hull script's header names: each line of its leading doc comment that starts `Accent:`. */
export function accentsOf(source) {
  const header = source.match(/^\s*\/\*\*([\s\S]*?)\*\//)?.[1] ?? '';
  return [...header.matchAll(/^[ \t]*\*?[ \t]*Accent:[ \t]*(.+?)[ \t]*$/gim)].map((m) => m[1]);
}

// --- judging -----------------------------------------------------------------

/**
 * A reading printed rounded toward the side of the band it fails, so a breach
 * never prints as equal to its band: the Cruiser's 0.8499 mirror is 0.849
 * under a floor of 0.85, and an overlap of 0.8525 is 0.853 over a ceiling.
 */
const under = (v) => (Math.floor(v * 1000) / 1000).toFixed(3);
const over = (v) => (Math.ceil(v * 1000) / 1000).toFixed(3);

/**
 * What of the law a hull breaks, as short phrases: `r` its readings, `navy`
 * its key. The comparisons are the caller's, since they need the roster.
 */
export function judge(r, navy) {
  const band = NAVY[navy];
  const out = [];
  if (!MIRROR_EXEMPT.has(r.slug) && r.mirror < band.mirror)
    out.push(`mirror ${under(r.mirror)} < ${band.mirror}`);
  if (band.accent === 'one' && !r.accents.length) out.push('no accent named');
  if (band.accent === 'none' && r.accents.length) out.push('names an accent');
  if (band.fill && (r.fill < band.fill[0] || r.fill > band.fill[1]))
    out.push(
      `fill ${r.fill < band.fill[0] ? under(r.fill) : over(r.fill)} outside ${band.fill.join('–')}`
    );
  const pct = (list) => list.map((n) => `${Math.round(n.share * 100)} %`).join(', ');
  if (band.waists === 'stem') {
    const shallow = r.waists.filter((n) => n.share < LAW.stem);
    if (shallow.length) out.push(`waist ${pct(shallow)} < 40 %`);
  }
  if (band.waists === 'segments') {
    const [lo, hi] = LAW.segment;
    const joins = r.waists.filter((n) => n.share >= lo && n.share <= hi).length;
    const need = r.lengthM > LAW.longM ? 3 : 2;
    if (joins < need) out.push(`${joins} segment waist${joins === 1 ? '' : 's'} < ${need}`);
    const deep = r.waists.filter((n) => n.share > hi);
    if (deep.length) out.push(`waist ${pct(deep)} > 35 %`);
  }
  if (band.reach && r.reach < LAW.reach) out.push(`reach ${Math.round(r.reach * 100)} % < 10 %`);
  if (band.limbs && r.lengthM > LAW.longM)
    for (const side of ['port', 'starboard']) {
      const n = r.limbs[side].filter((m) => m >= LAW.limbM).length;
      if (n < LAW.limbs) out.push(`${n} ${side} limb${n === 1 ? '' : 's'} < 3`);
    }
  return out;
}

/**
 * The roster's comparisons, in place on each reading: the nearest plan,
 * whether it is the hull's own navy's, the nearest of its own navy's other
 * kinds, and for a size class the nearest of the other two. Adds their
 * breaches to `out`.
 */
export function compare(readings) {
  const n = readings.length;
  const o = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) o[i][j] = o[j][i] = overlap(readings[i].grid, readings[j].grid);
  readings.forEach((r, i) => {
    let near = -1;
    let kin = -1;
    let size = -1;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const s = readings[j];
      if (near < 0 || o[i][j] > o[i][near]) near = j;
      if (s.navy === r.navy && s.kind !== r.kind && (kin < 0 || o[i][j] > o[i][kin])) kin = j;
      if (
        s.navy === r.navy &&
        s.kind !== r.kind &&
        SIZE_CLASSES.has(r.kind) &&
        SIZE_CLASSES.has(s.kind) &&
        (size < 0 || o[i][j] > o[i][size])
      )
        size = j;
    }
    r.nearest = {
      slug: readings[near].slug,
      overlap: o[i][near],
      own: readings[near].navy === r.navy,
    };
    if (!r.nearest.own) r.out.push(`nearest ${r.nearest.slug} ${r.nearest.overlap.toFixed(2)}`);
    if (kin >= 0) {
      r.kin = { slug: readings[kin].slug, overlap: o[i][kin] };
      if (r.kin.overlap > LAW.kinds) r.out.push(`kind ${r.kin.slug} ${over(r.kin.overlap)} > 0.85`);
    }
    if (size >= 0) {
      r.size = { slug: readings[size].slug, overlap: o[i][size] };
      if (r.size.overlap > LAW.sizes)
        r.out.push(`size ${r.size.slug} ${over(r.size.overlap)} > 0.75`);
    }
  });
  return o;
}

// --- the roster ------------------------------------------------------------

/** Which script writes which model: the file named in its `exportGlb` call. */
function scriptsByModel() {
  const out = new Map();
  for (const f of readdirSync(SCRIPTS).filter((f) => f.endsWith('.mjs'))) {
    const source = readFileSync(join(SCRIPTS, f), 'utf8');
    const model = source.match(/exportGlb\([^,]+,\s*'([^']+\.glb)'/)?.[1];
    if (model) out.set(model, { file: f, source });
  }
  return out;
}

/** Read one hull: its plan, its keel, every measure that needs no other hull. */
export function readHull(entry, scripts = scriptsByModel()) {
  const navy = entry.model.match(/-([a-z]+)\.glb$/)?.[1];
  if (!NAVIES.includes(navy)) throw new Error(`${entry.model}: no navy suffix`);
  const map = decodeRgba(readFileSync(join(MAPS, `${entry.slug}-albedo.png`)));
  const box = bakeBox(glbJson(join(MODELS, entry.model)));
  const keel = keelOf(box, entry.lengthM);
  if (Math.abs(keel.width - map.width) > 1 || Math.abs(keel.height - map.height) > 1)
    throw new Error(
      `${entry.slug}: map is ${map.width}×${map.height}, its model bakes ${keel.width}×${keel.height} — rebake before reading its keel`
    );
  const plan = planOf(map, keel.fraction, entry.lengthM);
  const body = bodyOf(plan);
  const script = scripts.get(entry.model);
  const shell = lappedParts(readGlb(join(MODELS, entry.model)).parts);
  const r = {
    slug: entry.slug,
    navy,
    kind: entry.slug.replace(new RegExp(`-(${NAVIES.join('|')})$`), ''),
    lengthM: entry.lengthM,
    keelRow: plan.keel,
    mirror: mirror(plan),
    fill: fill(plan),
    waists: waists(plan, body),
    reach: reach(plan, body),
    limbs: flankLimbs(plan, body, shell.length ? footprint(shell, box, entry.lengthM) : null),
    script: script?.file ?? null,
    accents: script ? accentsOf(script.source) : [],
    grid: canonical(plan),
  };
  r.out = judge(r, navy);
  return r;
}

/** Every hull map in models.mjs: 74 today. */
export function readRoster() {
  const scripts = scriptsByModel();
  const readings = UNITS.map((e) => readHull(e, scripts));
  compare(readings);
  return readings;
}

function table(readings) {
  const pct = (v) => `${Math.round(v * 100)}`;
  const rows = readings.map((r) => [
    r.slug,
    NAVY[r.navy].name,
    String(r.lengthM),
    `${r.mirror.toFixed(2)}${MIRROR_EXEMPT.has(r.slug) ? ' ex' : ''}`,
    r.fill.toFixed(2),
    r.waists.length ? r.waists.map((n) => pct(n.share)).join(' ') : '-',
    pct(r.reach),
    `${r.limbs.port.filter((m) => m >= LAW.limbM).length}/${r.limbs.starboard.filter((m) => m >= LAW.limbM).length}`,
    `${r.nearest.slug}${r.nearest.own ? '' : ' *'}`,
    r.nearest.overlap.toFixed(2),
    r.kin ? r.kin.overlap.toFixed(2) : '-',
    r.size ? r.size.overlap.toFixed(2) : '-',
    r.accents.length ? r.accents.join('; ') : 'none',
  ]);
  const head = [
    'hull',
    'navy',
    'm',
    'mirror',
    'fill',
    'waists %',
    'reach %',
    'limbs',
    'nearest',
    'ovl',
    'kin',
    'size',
    'accent',
  ];
  const all = [head, ...rows];
  const widths = head.map((_, c) => Math.max(...all.map((row) => row[c].length)));
  const line = (row) =>
    row
      .map((cell, c) => cell.padEnd(widths[c]))
      .join('  ')
      .trimEnd();
  return [line(head), line(widths.map((n) => '-'.repeat(n))), ...rows.map(line)].join('\n');
}

function main() {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const asked = args.filter((a) => !a.startsWith('--'));
  const unknown = asked.filter((s) => !UNITS.some((e) => e.slug === s));
  if (unknown.length) {
    console.error(`no such hull: ${unknown.join(', ')}`);
    process.exit(2);
  }
  const readings = readRoster();
  const shown = asked.length ? readings.filter((r) => asked.includes(r.slug)) : readings;
  if (json) {
    const plain = shown.map(({ grid, ...r }) => r);
    console.log(JSON.stringify(plain, null, 2));
    return;
  }
  console.log(table(shown));
  console.log(
    '\nmirror: ex is exempt by name · waists: each counted notch as a share of its smaller bulge' +
      '\nreach: forked stations over the length · limbs: port/starboard, 4 m clear' +
      '\novl: overlap with the nearest plan, * another navy’s · kin: the nearest of its own navy’s' +
      ' other kinds · size: the nearest of its own navy’s other two size classes'
  );
  const out = shown.filter((r) => r.out.length);
  console.log(`\n${out.length} of ${shown.length} outside their navy's band:`);
  for (const r of out) console.log(`  ${r.slug} (${NAVY[r.navy].name}): ${r.out.join('; ')}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
