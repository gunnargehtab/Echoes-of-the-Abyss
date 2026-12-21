/**
 * §9's "one escort's pixels at the same SIG must not change between the
 * pair", read on two of section9.mjs's MODE=escort takes (#1683):
 *
 *   node docs/screenshots/issue-1683/escort-diff.mjs <dir> q-E-on q-E-off [q-E-off2 [q-E-on2]]
 *
 * It compares the conn canvas of the two takes over the pixels the mask gives
 * a hull in both (archMask.ts: 5 its laminate, 6 its lamp glass; a contact's
 * roster model takes the same codes as an own hull's), whole
 * and inside each escort's screen box, and prints each pixel's largest channel
 * difference out of 255, with the same figure for the box's other pixels, the
 * ground behind the hull, as tools/render-stack/framediff.mjs reads a pair. A
 * third tag is a second take of the second's half and a fourth of the first's,
 * each read against its own half the same way: the floor two sessions of one
 * half leave. `--out=<png>` writes the first take dimmed to half, red where one
 * of its hull pixels changed in the second. It judges nothing.
 */
import { readFileSync, writeFileSync } from 'node:fs';

import { decodeRgb, encodeRgb } from '../../../tools/hull-models/png.mjs';

const args = process.argv.slice(2);
const outArg = args.find((a) => a.startsWith('--out='));
const [dir, ...tags] = args.filter((a) => !a.startsWith('--'));
const take = (tag) => ({
  tag,
  json: JSON.parse(readFileSync(`${dir}/${tag}.json`, 'utf8')),
  conn: decodeRgb(readFileSync(`${dir}/${tag}-conn.png`)),
  mask: decodeRgb(readFileSync(`${dir}/${tag}-mask.png`)),
});
const hull = (code) => code === 5 || code === 6;

function read(a, b, box = null) {
  const { width: w, height: h } = a.conn;
  const [x0, y0, x1, y1] = box ?? [0, 0, w, h];
  const out = { pixels: 0, moved: 0, over2: 0, max: 0, sum: 0, onlyA: 0, onlyB: 0, inner: 0, innerMoved: 0, ground: 0, groundSum: 0, groundMax: 0 };
  // Inner: every pixel within two of it is a hull's in both takes, so neither
  // the canvas's edge blend nor the chromatic split reaches past the hull.
  const inner = (x, y) => {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const j = ((y + dy) * w + x + dx) * 3;
        if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) return false;
        if (!hull(a.mask.pixels[j]) || !hull(b.mask.pixels[j])) return false;
      }
    }
    return true;
  };
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
      const i = (y * w + x) * 3;
      const inA = hull(a.mask.pixels[i]);
      const inB = hull(b.mask.pixels[i]);
      if (inA !== inB) out[inA ? 'onlyA' : 'onlyB']++;
      const d = Math.max(
        Math.abs(a.conn.pixels[i] - b.conn.pixels[i]),
        Math.abs(a.conn.pixels[i + 1] - b.conn.pixels[i + 1]),
        Math.abs(a.conn.pixels[i + 2] - b.conn.pixels[i + 2])
      );
      // What is behind the hulls: every pixel of the box that is no hull's in either take.
      if (!inA && !inB) {
        out.ground++;
        out.groundSum += d;
        if (d > out.groundMax) out.groundMax = d;
      }
      if (!inA || !inB) continue;
      out.pixels++;
      out.sum += d;
      const isInner = inner(x, y);
      if (isInner) out.inner++;
      if (d > 0) {
        out.moved++;
        if (isInner) out.innerMoved++;
      }
      if (d > 2) out.over2++;
      if (d > out.max) out.max = d;
    }
  }
  return out;
}

const line = (name, r) =>
  console.log(
    `${name.padEnd(28)} hull pixels ${String(r.pixels).padStart(6)}, changed ${r.moved}, by more than 2 ${r.over2}, ` +
      `largest ${r.max}, mean ${r.pixels ? (r.sum / r.pixels).toFixed(3) : '—'}; ` +
      `of ${r.inner} inner pixels ${r.innerMoved} changed; in one mask only ${r.onlyA} / ${r.onlyB}; ` +
      `the ${r.ground} other pixels of the box changed by ${r.ground ? (r.groundSum / r.ground).toFixed(2) : '—'} on average, ${r.groundMax} at most`
  );

function pair(a, b) {
  console.log(`\n${a.tag} against ${b.tag}: ticks ${a.json.tick} / ${b.json.tick}, particles ${a.json.particles} / ${b.json.particles}`);
  const whole = read(a, b);
  line('every hull the mask codes', whole);
  const listed = { pixels: 0, moved: 0 };
  for (const u of a.json.units) {
    if (u.screen === null) continue;
    // An entity's id is its session's, so the same hull is the nearest of its name.
    const metres = (v) => Math.hypot(u.xM - v.xM, u.zM - v.zM, u.depthM - v.depthM);
    const other = b.json.units
      .filter((v) => v.name === u.name)
      .reduce((best, v) => (best === null || metres(v) < metres(best) ? v : best), null);
    const { x0, y0, x1, y1 } = u.screen;
    if (x1 < 0 || y1 < 0 || x0 > a.conn.width || y0 > a.conn.height) continue;
    const r = read(a, b, [x0, y0, x1, y1]);
    if (r.pixels + r.onlyA + r.onlyB === 0) continue;
    listed.pixels += r.pixels;
    listed.moved += r.moved;
    const moved = other ? metres(other) : NaN;
    line(`${u.name} ${u.id}, SIG ${u.sig} / ${other?.sig}, ${moved.toFixed(2)} m`, r);
  }
  // The mask gives a contact's roster model the hull codes too, so what is
  // left outside every own unit's box is the contacts' (boxes that overlap
  // would count a pixel twice; none does at C, H or L).
  console.log(
    `outside every own unit's box   hull pixels ${whole.pixels - listed.pixels}, changed ${whole.moved - listed.moved}: contacts' hulls`
  );
}

/** The first take dimmed to half, red where one of its hull pixels changed in the second. */
function map(a, b, path) {
  const { width: w, height: h } = a.conn;
  const out = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h * 3; i += 3) {
    const changed =
      hull(a.mask.pixels[i]) &&
      hull(b.mask.pixels[i]) &&
      (a.conn.pixels[i] !== b.conn.pixels[i] ||
        a.conn.pixels[i + 1] !== b.conn.pixels[i + 1] ||
        a.conn.pixels[i + 2] !== b.conn.pixels[i + 2]);
    out[i] = changed ? 255 : a.conn.pixels[i] >> 1;
    out[i + 1] = changed ? 0 : a.conn.pixels[i + 1] >> 1;
    out[i + 2] = changed ? 0 : a.conn.pixels[i + 2] >> 1;
  }
  writeFileSync(path, encodeRgb(w, h, out));
}

const [a, b, c, d] = tags.map(take);
pair(a, b);
if (outArg) map(a, b, outArg.slice('--out='.length));
if (c) pair(b, c);
if (d) pair(a, d);
