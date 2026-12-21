/**
 * §9's "one escort's pixels at the same SIG must not change between the
 * pair", read on two of section9.mjs's MODE=escort takes (#1683):
 *
 *   node docs/screenshots/issue-1683/escort-diff.mjs <dir> q-E-on q-E-off [q-E-off2]
 *
 * It compares the conn canvas of the two takes over the pixels the mask gives
 * an own hull in both (archMask.ts: 5 its laminate, 6 its lamp glass), whole
 * and inside each escort's screen box, and prints each pixel's largest channel
 * difference out of 255, as tools/render-stack/framediff.mjs reads a pair. A
 * third tag is a second take of the second's build, read against it the same
 * way: the floor two sessions of one build leave. It judges nothing.
 */
import { readFileSync } from 'node:fs';

import { decodeRgb } from '../../../tools/hull-models/png.mjs';

const [dir, ...tags] = process.argv.slice(2);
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
  const out = { pixels: 0, moved: 0, over2: 0, max: 0, sum: 0, onlyA: 0, onlyB: 0 };
  for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
      const i = (y * w + x) * 3;
      const inA = hull(a.mask.pixels[i]);
      const inB = hull(b.mask.pixels[i]);
      if (inA !== inB) out[inA ? 'onlyA' : 'onlyB']++;
      if (!inA || !inB) continue;
      const d = Math.max(
        Math.abs(a.conn.pixels[i] - b.conn.pixels[i]),
        Math.abs(a.conn.pixels[i + 1] - b.conn.pixels[i + 1]),
        Math.abs(a.conn.pixels[i + 2] - b.conn.pixels[i + 2])
      );
      out.pixels++;
      out.sum += d;
      if (d > 0) out.moved++;
      if (d > 2) out.over2++;
      if (d > out.max) out.max = d;
    }
  }
  return out;
}

const line = (name, r) =>
  console.log(
    `${name.padEnd(28)} hull pixels ${String(r.pixels).padStart(6)}, changed ${r.moved}, by more than 2 ${r.over2}, ` +
      `largest ${r.max}, mean ${r.pixels ? (r.sum / r.pixels).toFixed(3) : '—'}; in one mask only ${r.onlyA} / ${r.onlyB}`
  );

function pair(a, b) {
  console.log(`\n${a.tag} against ${b.tag}: ticks ${a.json.tick} / ${b.json.tick}, particles ${a.json.particles} / ${b.json.particles}`);
  line('every own hull', read(a, b));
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
    const moved = other ? metres(other) : NaN;
    line(`${u.name} ${u.id}, SIG ${u.sig} / ${other?.sig}, ${moved.toFixed(2)} m`, r);
  }
}

const [a, b, c] = tags.map(take);
pair(a, b);
if (c) pair(b, c);
