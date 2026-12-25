/**
 * The crystal shrine — 24 m of footprint, a ring of dressed standing
 * shards about one cut crystal, two of the seven down (#2371). "Crystal shrines → Hadron
 * rituals" (docs/environments.md, "Environmental Storytelling").
 *
 * "Knights' leavings (Resonance Field) | env-crystal-shrine | 24 m | 18 m
 * | ≤ 1,100 | `crystal-seam`, centre crystal's seams" (docs/asset-
 * prompts-3d.md, Block 4), under ENV STYLE itself, a ruined form: stone and crystal, no
 * navy's markings, and the one light the two resonance props already
 * hold. Two materials, 463 triangles, 18.41 m tall by 24 by 23.5 across
 * by intake's measure (`sizeM`), which takes `--footprint-m 24 --max-tris
 * 1100 --world-light crystal` for this row.
 *
 * Authored as a formula: there is no export, and no stream, since a thing
 * placed by hands is drawn exact. Held at the footprint by ×1.0230 after
 * the floor's cut (seabed.mjs `inter`); the comments' figures are the
 * drawn ones. What stands, in `abyss_stone`:
 *
 * - A plinth of two eight-sided courses with two steps up its +z side.
 * - `crystal`: one six-sided prism stood plumb on the plinth's axis under
 *   a six-faced point, every ring level and regular.
 * - Seven places evenly round the crystal, a `_footing` slab squared to
 *   the ring at each. Five `shard_N` stand, five-sided dressed stones
 *   each leaning 13° in toward the crystal with its head cut on a slant
 *   that faces it. `shard_5` is a stump, and `shard_5_fallen` lies along
 *   the ring from its footing toward the sixth place. `shard_7` stands to
 *   half its height, and `shard_7_head` lies in toward the crystal with
 *   its end up on the plinth. Nobody tends it any more.
 *
 * And three `seam_N` in `violet_seam`, the resonance crystal's material
 * to the digit: beads down every other arris of the crystal from over
 * its belt to near its apex, and nowhere else, which the script asserts.
 * The export reads 1.5 m² of them from above.
 *
 * What tells it from the two resonance props at a glance: the wild
 * crystal is a cluster of tilted shards on a mound and the pylon one
 * ridged shaft on a mound, each narrower than this ring; this is a level
 * plinth, one plumb crystal, and a ring of stones spaced to the degree.
 * `contacts.mjs` lists no part that meets nothing.
 */
import { THREE, add, exportGlb } from '../kit.mjs';
import * as seabed from '../seabed.mjs';

const FOOTPRINT = 24;
const MAX_TRIS = 1100;

const stone = seabed.ground.abyssStone();
const seam = seabed.ground.violetSeam();

const shrine = new THREE.Group();
shrine.name = 'env_crystal_shrine';

const rad = (deg) => (deg * Math.PI) / 180;
/** A level ring of `n` corners at height `y`, `r` to a corner, the first at `phase` from +x toward +z. */
const level = (y, r, n, phase = 0) =>
  Array.from({ length: n }, (_, i) => {
    const t = phase + (2 * Math.PI * i) / n;
    return [r * Math.cos(t), y, r * Math.sin(t)];
  });

// ---------------------------------------------------------------------------
// The plinth: two eight-sided courses, a flat to +z, and two steps up to
// it on that side. Dressed stone: no corner is pushed.
// ---------------------------------------------------------------------------
const OCT = Math.PI / 8;
add(shrine, 'plinth_lower', seabed.shaft([level(0, 5.6, 8, OCT), level(0.9, 5.6, 8, OCT)]), stone);
add(
  shrine,
  'plinth_upper',
  seabed.shaft([level(0.85, 4.0, 8, OCT), level(1.7, 4.0, 8, OCT)]),
  stone
);
const slab = ([x0, x1], [y0, y1], [z0, z1]) => {
  const q = (y) => [
    [x0, y, z0],
    [x1, y, z0],
    [x1, y, z1],
    [x0, y, z1],
  ];
  return seabed.hexa(q(y0), q(y1));
};
add(shrine, 'step_lower', slab([-1.9, 1.9], [0, 0.45], [5.0, 6.5]), stone);
add(shrine, 'step_upper', slab([-1.6, 1.6], [0.85, 1.3], [3.5, 4.7]), stone);

// ---------------------------------------------------------------------------
// The crystal: one cut six-sided prism stood plumb on the plinth, 1.75 m
// to a corner at its foot, 1.95 m at a belt 6 m up and 1.45 m at its
// shoulder, 13.4 m up, under a six-faced point at 18 m. Cut, so every
// ring is level and regular and its axis is the plinth's.
// ---------------------------------------------------------------------------
const FOOT = [1.4, 1.75];
const BELT = [6.0, 1.95];
const SHOULDER = [13.4, 1.45];
const APEX = 18;
add(
  shrine,
  'crystal',
  seabed.shaft([level(...FOOT, 6), level(...BELT, 6), level(...SHOULDER, 6)], {
    end: [0, APEX, 0],
  }),
  stone
);

// ---------------------------------------------------------------------------
// The seams, the one light: `crystal-seam` down three of the crystal's six
// arrises, every other one, each one strip from 1 m over the belt up the
// arris to the shoulder and on up the point's ridge to 0.82 of the way to
// the apex. A strip is a three-sided bead, 0.34 m across, sunk 5 cm into
// the arris and 9 cm proud of it.
// ---------------------------------------------------------------------------
for (const k of [0, 2, 4]) {
  const t = (2 * Math.PI * k) / 6;
  const o = [Math.cos(t), 0, Math.sin(t)];
  const at = (y, r) => [r * o[0], y, r * o[2]];
  const r1 = BELT[1] + ((SHOULDER[1] - BELT[1]) * 1) / (SHOULDER[0] - BELT[0]);
  const run = [
    at(BELT[0] + 1, r1),
    at(...SHOULDER),
    at(SHOULDER[0] + 0.82 * (APEX - SHOULDER[0]), 0.18 * SHOULDER[1]),
  ];
  const bead = (p, q, at3) => {
    const axis = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const { side, rise } = seabed.across(axis, o);
    const c = new THREE.Vector3(...at3);
    return [
      c.clone().addScaledVector(side, 0.17).addScaledVector(rise, -0.05).toArray(),
      c.clone().addScaledVector(side, -0.17).addScaledVector(rise, -0.05).toArray(),
      c.clone().addScaledVector(rise, 0.09).toArray(),
    ];
  };
  add(
    shrine,
    `seam_${k / 2 + 1}`,
    seabed.shaft(
      [bead(run[0], run[1], run[0]), bead(run[0], run[2], run[1]), bead(run[1], run[2], run[2])],
      { wound: true }
    ),
    seam
  );
}

// ---------------------------------------------------------------------------
// The ring: seven places 10.1 m from the crystal's axis and 360/7° apart,
// the first 12° round from +x, a footing slab squared to the ring at each.
// A shard is a dressed five-sided stone, broader round the ring than
// through it, leaning 13° in toward the crystal, its head cut on a slant
// that faces it. Placed and not grown: the spacing and the lean are exact,
// and only the heights differ, by a set list. Five stand. Nobody tends it
// any more: the fifth (`FELLED`) broke off 1.5 m up and lies along the
// ring toward the sixth, its foot end on its own footing; the seventh
// (`SNAPPED`) broke at half its height, and its head lies in toward the
// crystal from the floor up onto the plinth's lower course.
// ---------------------------------------------------------------------------
const RING = 10.1;
const LEAN = rad(13);
const HEIGHTS = [8.4, 7.2, 8.0, 7.4, 8.6, 7.0, 7.8];
const FELLED = 4;
const SNAPPED = 6;
const bearing = (k) => rad(12) + (2 * Math.PI * k) / HEIGHTS.length;
const place = (k) =>
  new THREE.Vector3(Math.cos(bearing(k)), 0, Math.sin(bearing(k))).multiplyScalar(RING);
/**
 * A length of shard from `from`, a point on its axis: sections `[s, w, d,
 * cut]`, five corners about the point `s` along `axis`, `w` to each side
 * along `round` and `d` along `through`, an arris on `through`; `cut`
 * draws the corners away from that arris back down the axis, for a head
 * or a break on a slant.
 */
const length = (from, axis, through, round, sections) =>
  seabed.shaft(
    sections.map(([s, w, d, cut = 0]) =>
      [0, 1, 2, 3, 4].map((i) => {
        const a = (2 * Math.PI * i) / 5;
        return from
          .clone()
          .addScaledVector(axis, s - cut * (1 - Math.cos(a)) * 0.5)
          .addScaledVector(through, d * Math.cos(a))
          .addScaledVector(round, w * Math.sin(a))
          .toArray();
      })
    )
  );
HEIGHTS.forEach((h, k) => {
  const o = place(k).normalize();
  const round = new THREE.Vector3(-o.z, 0, o.x);
  const axis = new THREE.Vector3(0, Math.cos(LEAN), 0).addScaledVector(o, -Math.sin(LEAN));
  const foot = place(k);
  const name = `shard_${k + 1}`;
  // The width and depth a standing shard has `s` up its axis.
  const girth = (s) => {
    const u = s / h;
    return u < 0.55
      ? [1.35 - (0.1 * u) / 0.55, 0.85 - (0.05 * u) / 0.55]
      : [1.25 - (0.3 * (u - 0.55)) / 0.45, 0.8 - (0.2 * (u - 0.55)) / 0.45];
  };
  if (k === FELLED) {
    // The stump, broken on a slant that falls the way the stone went.
    add(
      shrine,
      name,
      length(foot, axis, round, o.clone().negate(), [
        [-0.4, 0.85, 1.35],
        [1.5, 0.82, 1.3, 1.1],
      ]),
      stone
    );
    // The fallen length, on its broad face: from over its own footing
    // down to the floor short of the next stone's.
    const toward = place(k + 1)
      .sub(foot)
      .normalize();
    const a = foot.clone().addScaledVector(toward, 0.9).setY(1.42);
    const b = foot.clone().addScaledVector(toward, 6.5).setY(0.17);
    const lie = b.clone().sub(a);
    const across = new THREE.Vector3(-toward.z, 0, toward.x);
    const up = new THREE.Vector3().crossVectors(across, lie).normalize();
    if (up.y < 0) up.negate();
    add(
      shrine,
      `${name}_fallen`,
      length(a, lie.clone().normalize(), up, across, [
        [0, ...girth(1.5), -0.9],
        [0.55 * h - 1.5, ...girth(0.55 * h)],
        [lie.length(), ...girth(h), 1.5],
      ]),
      stone
    );
  } else if (k === SNAPPED) {
    add(
      shrine,
      name,
      length(foot, axis, o, round, [
        [-0.4, ...girth(0)],
        [0.5 * h, ...girth(0.5 * h), -1.2],
      ]),
      stone
    );
    // Its head, in toward the crystal: one end in the floor short of its
    // footing, the other up on the plinth's lower course.
    const a = o
      .clone()
      .multiplyScalar(RING - 1.9)
      .setY(0.5);
    const b = o.clone().multiplyScalar(3.9).setY(1.1);
    const lie = b.clone().sub(a);
    const up = new THREE.Vector3().crossVectors(lie, round).normalize();
    if (up.y < 0) up.negate();
    add(
      shrine,
      `${name}_head`,
      length(a, lie.clone().normalize(), up, round, [
        [0, ...girth(0.5 * h), -0.8],
        [lie.length(), ...girth(h), 1.5],
      ]),
      stone
    );
  } else {
    add(
      shrine,
      name,
      length(foot, axis, o, round, [
        [-0.4, ...girth(0)],
        [0.55 * h, ...girth(0.55 * h)],
        [h, ...girth(h), 1.5],
      ]),
      stone
    );
  }
  const corner = (sr, st, y) =>
    foot
      .clone()
      .addScaledVector(o, sr * 1.5)
      .addScaledVector(round, st * 1.9)
      .setY(y)
      .toArray();
  const q = (y) => [corner(-1, -1, y), corner(1, -1, y), corner(1, 1, y), corner(-1, 1, y)];
  add(shrine, `${name}_footing`, seabed.hexa(q(0), q(0.6)), stone);
});

const { fit, buried } = seabed.inter(shrine, FOOTPRINT);
if (buried.length) throw new Error(`env_crystal_shrine: the floor took ${buried.join(', ')} whole`);
const t = seabed.tally(shrine);
const size = new THREE.Box3().setFromObject(shrine).getSize(new THREE.Vector3());
if (t.tris > MAX_TRIS)
  throw new Error(`env_crystal_shrine: ${t.tris} tris over the row's ${MAX_TRIS}`);
if (Math.abs(t.lowest) > 1e-4) throw new Error(`env_crystal_shrine: lowest vertex at ${t.lowest}`);
if ([...t.materials].sort().join() !== 'abyss_stone,violet_seam')
  throw new Error(`env_crystal_shrine: materials ${[...t.materials]}`);
shrine.traverse((o) => {
  if (o.isMesh && o.material === seam && !o.name.startsWith('seam_'))
    throw new Error(`env_crystal_shrine: ${o.name} is lit and is no seam of the crystal`);
});
seabed.stand(shrine, FOOTPRINT, { drawn: FOOTPRINT });
console.log(
  `env_crystal_shrine: fit ×${fit.toFixed(4)}, ${size.x.toFixed(2)} by ${size.z.toFixed(2)} m, ` +
    `${size.y.toFixed(2)} m tall, ${t.tris} tris`
);
await exportGlb(shrine, 'env-crystal-shrine.glb');
