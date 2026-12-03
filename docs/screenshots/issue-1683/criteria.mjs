/**
 * §11's criteria read off one capture set, for #1683's round 6:
 *
 *   node docs/screenshots/issue-1683/criteria.mjs docs/screenshots/issue-1683 v
 *   node docs/screenshots/issue-1683/criteria.mjs docs/screenshots/issue-1683 w
 *
 * `v` is the before set and `w` the pointed opening's. It reads the four
 * `<tag>-<station>-on.json` files capture.mjs wrote and prints each criterion
 * of docs/sorrowgate-arch-study.md §11 "Acceptance at the opening" a window
 * or a mask can answer. It judges nothing: the README's table is these lines.
 *
 * A third argument names another tag for C alone. §9's C moved on 3 December
 * 2026, so round 6's model was retaken there as `wc-C-on.json`:
 *
 *   node docs/screenshots/issue-1683/criteria.mjs docs/screenshots/issue-1683 w wc
 *   node docs/screenshots/issue-1683/criteria.mjs docs/screenshots/issue-1683 x
 */
import { readFileSync } from 'node:fs';

const [dir, tag, cTag = tag] = process.argv.slice(2);
const station = (name, from = tag) =>
  JSON.parse(readFileSync(`${dir}/${from}-${name}-on.json`, 'utf8')).readings[0];
const f = (n) => (n == null ? '—' : n.toFixed(2));
const H = station('H');
const L = station('L');
const C = station('C', cTag);
const S = station('S');
const w = H.arch.windows;
const m = H.arch.masks;

console.log('H piers over their floors   W', f(w.pierW.meanLuma - w.floorW.meanLuma), 'E', f(w.pierE.meanLuma - w.floorE.meanLuma));
console.log('H opening under both piers ', f(Math.min(w.pierW.meanLuma, w.pierE.meanLuma) - w.opening.meanLuma));
console.log('H arch brightest, no pool  ', f(Math.max(m.stone_dark.maxLuma, m.structure_rib.maxLuma, m.silt_drift.maxLuma)), 'against the lamp pixel', f(m.hullLamp.maxLuma));
console.log('H brightest arch window    ', f(Math.max(w.pierW.meanLuma, w.pierE.meanLuma, w.span.meanLuma, w.capW.meanLuma, w.capE.meanLuma)), 'against the laminate', f(m.laminate.meanLuma));
console.log('H capital faces over floors W', f(H.arch.faces.capW.meanLuma), '/', f(w.floorW.meanLuma), 'E', f(H.arch.faces.capE.meanLuma), '/', f(w.floorE.meanLuma));
console.log('C rib and stone masks      ', f(C.arch.masks.structure_rib.meanLuma), f(C.arch.masks.stone_dark.meanLuma), 'apart', f(Math.abs(C.arch.masks.structure_rib.meanLuma - C.arch.masks.stone_dark.meanLuma)));
console.log('L span face over the wall  ', f(L.arch.windows.span.meanLuma), f(L.arch.windows.wall.meanLuma), 'apart', f(L.arch.windows.span.meanLuma - L.arch.windows.wall.meanLuma));
const dark = (r) => `${(r.conn.frame.under10 * 100).toFixed(2)} %`;
console.log('near-black                  H', dark(H), 'C', dark(C), 'L', dark(L), 'S', dark(S));
console.log('C pose                     ', JSON.stringify(C.requested));
for (const [name, r] of [['H', H], ['C', C], ['L', L], ['S', S]]) {
  console.log(`${name} tick ${r.readingTick}, calls ${r.probe.drawCalls}, triangles ${r.probe.triangles}, landmark ${r.probe.landmarkTris}`);
}
