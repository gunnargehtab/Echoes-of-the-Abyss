/**
 * The chitin growth — 22 m of footprint, living armour that kept growing
 * after nobody needed it (#2371). "Chitin growths → Directorate
 * bio-engineering" (docs/environments.md, "Environmental Storytelling").
 *
 * "Directorate leavings (any biome) | env-chitin-growth | 22 m | 16 m |
 * ≤ 900 | none" (docs/asset-prompts-3d.md, Block 4), under ENV STYLE
 * itself: a grown form, no navy's markings, no light. Two materials, 664
 * triangles, 16.24 m tall by 21.5 by 22 across by intake's measure
 * (`sizeM`), which takes `--footprint-m 22 --max-tris 900` for this row.
 *
 * Authored as a seeded formula: there is no export. Drawn about a leaning
 * axis and held at the footprint by ×1.1138 after the floor's cut
 * (seabed.mjs `inter`); the comments' figures are the drawn ones. What
 * stands:
 *
 * - `stock`, in `stone_dark`: a seven-sided stock up an axis 15° off
 *   plumb, ending on a flat.
 * - Nineteen `plate_NN`, in `carapace`: smooth shells arched across, no
 *   rib on them, each with its two outer corners drawn out past its rim
 *   to points, in one helix of three turns up the stock, each lapping
 *   the one before, but for the two that follow a bare place. Every
 *   plate's length, bearing, pitch and roll is drawn from the stream;
 *   three are 1.45 times their place's length and two places are bare.
 * - `plate_shed`, in `carapace`, face up on the floor, and three
 *   `knuckle_N` of the stock's stone at its foot.
 *
 * The plate is the Directorate's own: "plates that lap ... its after
 * corners drawn out to points" (docs/factions.md). What says it went wild
 * and is no structure of theirs is everything round the plate: no pale
 * lip, no biolight, no limb, nothing regimented, no two plates one size
 * or one bearing, and a stock that leans. Nor an animal (docs/bestiary.md
 * §4): it is rooted, it has no head, limb, jaw, eye or tail, its plates
 * are broader than they are long, and the whorl is wider than it is tall
 * and ends on a flat stock, so nothing is coiled or raised to strike. `contacts.mjs` lists no part that meets
 * nothing.
 */
import { THREE, add, faceted, exportGlb } from '../kit.mjs';
import * as seabed from '../seabed.mjs';

const FOOTPRINT = 22;
const MAX_TRIS = 900;

const chitin = seabed.ground.carapace();
const root = seabed.ground.stoneDark();
const rnd = seabed.seeded(23714);

const growth = new THREE.Group();
growth.name = 'env_chitin_growth';

const v3 = (p) => new THREE.Vector3(...p);
const rad = (deg) => (deg * Math.PI) / 180;

// The whorl's axis: off plumb by 15°, toward +x and a little toward +z.
const LEAN = rad(15);
const TOWARD = 0.5;
const AXIS = v3([
  Math.sin(LEAN) * Math.cos(TOWARD),
  Math.cos(LEAN),
  Math.sin(LEAN) * Math.sin(TOWARD),
]);
const { side: ACROSS, rise: ALONG } = seabed.across(AXIS.toArray(), [0, 0, 1]);
/** The point `s` metres up the axis. */
const up = (s) => AXIS.clone().multiplyScalar(s);
/** The unit vector out from the axis at bearing `theta` round it. */
const out = (theta) =>
  ACROSS.clone().multiplyScalar(Math.cos(theta)).addScaledVector(ALONG, Math.sin(theta));

/**
 * One plate: a smooth shell, arched across, its two outer corners drawn
 * out past its rim to points. `at` is its root, `dir` the way it grows,
 * `face` the way its outer face looks, `wing` across it, `length` from
 * root to rim and `spread` the angle its rim subtends at the root. The
 * rim is seven corners; the five between its ends lie on one arch, `arch`
 * of the length proud at the middle and falling away as the square of
 * the way across, with no rib or furrow, and reach the plate's length,
 * drawn in 0.05 of it toward the ends. The two end corners are the
 * points: `point` of the length out from the root, swept 9° past the
 * spread and drooped under the arch's foot. The outer face is the fan
 * from the root's upper corner to the rim, six facets. Under it the plate
 * is 0.12 of its length thick half way out and comes to an edge at the
 * rim. Closed and facing out (`closedOutward`); 28 triangles.
 */
function plate({ at, dir, face, wing, length, spread, arch = 0.11, point: horn = 1.24 }) {
  const [d, f, w] = [v3(dir), v3(face), v3(wing)];
  const point = (along, across, proud) =>
    v3(at)
      .addScaledVector(d, along * length)
      .addScaledVector(w, across * length)
      .addScaledVector(f, proud * length)
      .toArray();
  const RIM = 7;
  const rim = [];
  const under = [];
  for (let j = 0; j < RIM; j++) {
    const e = (2 * j) / (RIM - 1) - 1;
    const tip = j === 0 || j === RIM - 1;
    const phi = (e * spread) / 2 + (tip ? Math.sign(e) * rad(9) : 0);
    const reach = tip ? horn : 1 - 0.05 * e * e;
    const proud = arch * (1 - e * e) - 0.03 - (tip ? 0.06 : 0);
    rim.push(point(reach * Math.cos(phi), reach * Math.sin(phi), proud));
    const half = 0.5 * Math.min(reach, 1);
    under.push(point(half * Math.cos(phi), half * Math.sin(phi), -0.12 - 0.05 * e * e));
  }
  // The root's two corners, sunk into what the plate stands on.
  const points = [point(-0.1, 0, 0.09), point(-0.1, 0, -0.3), ...rim, ...under];
  const [TOP, FOOT, R, U] = [0, 1, 2, 2 + RIM];
  // Stitched edge against edge, then the whole turned outward by the sign
  // of the volume it encloses: a folded fan is no convex body, so no one
  // point inside it sees every facet from behind.
  const tris = [];
  const last = RIM - 1;
  for (let j = 0; j < last; j++)
    tris.push(
      [TOP, R + j, R + j + 1],
      [FOOT, U + j + 1, U + j],
      [R + j + 1, R + j, U + j],
      [R + j + 1, U + j, U + j + 1]
    );
  tris.push([TOP, U, R], [TOP, FOOT, U], [TOP, R + last, U + last], [TOP, U + last, FOOT]);
  let six = 0;
  for (const [i, j, k] of tris) six += v3(points[i]).dot(v3(points[j]).cross(v3(points[k])));
  if (six < 0) for (const t of tris) t.reverse();
  const geo = faceted(points, tris);
  seabed.closedOutward(geo, 'plate');
  return geo;
}

// ---------------------------------------------------------------------------
// The stock the plates stand on, in `stone_dark`: seven-sided, up the
// axis, 3.2 m in radius at the floor and 0.9 m at 14 m up it, where it
// ends on a flat and not a point.
// ---------------------------------------------------------------------------
const STOCK = [
  [-1.4, 3.2],
  [4.5, 2.8],
  [10, 1.7],
  [14, 0.9],
];
/** The stock's radius `s` metres up the axis. */
function girth(s) {
  for (let k = 0; k + 1 < STOCK.length; k++) {
    const [[s0, r0], [s1, r1]] = [STOCK[k], STOCK[k + 1]];
    if (s <= s1) return r0 + ((r1 - r0) * (s - s0)) / (s1 - s0);
  }
  return STOCK[STOCK.length - 1][1];
}
add(
  growth,
  'stock',
  seabed.shaft(
    STOCK.map(([s, r]) => seabed.ringOf(up(s).toArray(), AXIS.toArray(), r, 7, { phase: 0.3 }))
  ),
  root
);

// ---------------------------------------------------------------------------
// The whorl: twenty-one places in one helix up the stock, three turns of
// seven, each 51° round from the last and 0.6 m further up, each plate
// lapping the one before, but for the two that follow a bare place. The
// lowest reach 6 m from
// their roots to their rims and the highest 2.6 m, held 18° above the
// square to the axis at the foot and 42° at the head. A grown thing and
// not a made one: every plate's length is drawn from 0.8 to 1.2 of its
// place's, its bearing ±9°, its pitch ±7° and its roll ±8°, from the
// stream in that order, place by place from the foot. And it kept
// growing: three plates (`WILD`) are 1.45 times their place's length,
// and two places (`SHED`) are bare, their draws still taken.
// ---------------------------------------------------------------------------
const COUNT = 21;
const LOW = 6;
const HIGH = 2.6;
const STEP = rad(360 / 7);
const WILD = [3, 10, 15];
const SHED = [6, 13];
for (let i = 0; i < COUNT; i++) {
  const u = i / (COUNT - 1);
  const draw = [rnd.between(0.8, 1.2), rnd.between(-9, 9), rnd.between(-7, 7), rnd.between(-8, 8)];
  if (SHED.includes(i)) continue;
  const length = (LOW + (HIGH - LOW) * u) * draw[0] * (WILD.includes(i) ? 1.45 : 1);
  const theta = i * STEP + rad(draw[1]);
  const pitch = rad(18 + 24 * u + draw[2]);
  const roll = rad(draw[3]);
  const s = 0.9 + 0.6 * i;
  const o = out(theta);
  const dir = o.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(AXIS, Math.sin(pitch));
  const tangent = new THREE.Vector3().crossVectors(AXIS, o).normalize();
  const flat = AXIS.clone().multiplyScalar(Math.cos(pitch)).addScaledVector(o, -Math.sin(pitch));
  const wing = tangent.clone().multiplyScalar(Math.cos(roll)).addScaledVector(flat, Math.sin(roll));
  const face = new THREE.Vector3().crossVectors(wing, dir).normalize();
  if (face.dot(AXIS) < 0) face.negate();
  add(
    growth,
    `plate_${String(i + 1).padStart(2, '0')}`,
    plate({
      at: up(s)
        .addScaledVector(o, girth(s) - 0.3)
        .toArray(),
      dir: dir.toArray(),
      face: face.toArray(),
      wing: wing.toArray(),
      length,
      spread: rad(104),
    }),
    chitin
  );
}

// ---------------------------------------------------------------------------
// What it shed and what it is starting: one plate lying face up on the
// floor to −x, and three knuckles of the stock's stone at its foot, one
// of them under the shed plate's root.
// ---------------------------------------------------------------------------
add(
  growth,
  'plate_shed',
  plate({
    at: [-4.6, 0.35, 4.6],
    dir: [-0.62, -0.03, 0.78],
    face: [0.02, 1, 0.05],
    wing: [0.78, 0, 0.62],
    length: 3.4,
    spread: rad(104),
  }),
  chitin
);
for (const [name, size, at, spin] of [
  ['knuckle_1', [2.0, 1.2, 1.8], [-3.6, 0.5, 3.4], 0.4],
  ['knuckle_2', [1.7, 1.1, 1.4], [0.6, 0.4, -3.9], 1.3],
  ['knuckle_3', [1.5, 1.0, 1.6], [3.6, 0.4, -1.6], 2.2],
])
  add(growth, name, seabed.octa(), root, at, [0.2, spin, 0.1], size);

const { fit, buried } = seabed.inter(growth, FOOTPRINT);
if (buried.length) throw new Error(`env_chitin_growth: the floor took ${buried.join(', ')} whole`);
const t = seabed.tally(growth);
const size = new THREE.Box3().setFromObject(growth).getSize(new THREE.Vector3());
if (t.tris > MAX_TRIS)
  throw new Error(`env_chitin_growth: ${t.tris} tris over the row's ${MAX_TRIS}`);
if (Math.abs(t.lowest) > 1e-4) throw new Error(`env_chitin_growth: lowest vertex at ${t.lowest}`);
if ([...t.materials].sort().join() !== 'carapace,stone_dark')
  throw new Error(`env_chitin_growth: materials ${[...t.materials]}`);
seabed.stand(growth, FOOTPRINT, { drawn: FOOTPRINT });
console.log(
  `env_chitin_growth: fit ×${fit.toFixed(4)}, ${size.x.toFixed(2)} by ${size.z.toFixed(2)} m, ` +
    `${size.y.toFixed(2)} m tall, ${t.tris} tris`
);
await exportGlb(growth, 'env-chitin-growth.glb');
