/**
 * The mining rig — 36 m of footprint and the one tall thing of the
 * dead works, an abandoned drill rig (#2371). "Abandoned mining rigs →
 * Consortium overreach ... a field is worked until it is finished and
 * then left on the registry" (docs/environments.md, "Environmental
 * Storytelling").
 *
 * "Industrial scrap (any biome) | env-mining-rig | 36 m | 44 m | ≤ 2,000
 * | none" (docs/asset-prompts-3d.md, Block 4), under the dead-works
 * variant of ENV STYLE: whoever built it, it carries no navy's palette,
 * grammar or markings. Two materials, 900 triangles, 44.46 m tall by
 * 34.8 by 36 across by intake's measure (`sizeM`), which takes
 * `--footprint-m 36 --max-tris 2000` for this row.
 *
 * Authored as a formula: there is no export. The rig is drawn plumb in
 * its own frame, which is the frame of every figure in the comments, then
 * turned as it settled, cut at the floor (seabed.mjs `inter`) and held at
 * the footprint by ×0.9944. What stands, in `structure_rib`:
 *
 * - A deck 20 m square on four legs, turned 10° about the line through
 *   two of its feet: the +x +z leg is through the floor, the −x −z one
 *   ends in its pad clear of the floor, and the other two stand. The
 *   deck's +x +z corner is torn off and lies at the punched leg's foot,
 *   and that leg stands up through the gap. A girt 5 m up each face
 *   between the legs and diagonals over it, from the girt to the deck,
 *   one diagonal gone on each face of the punched leg.
 * - On the deck a winch house under one sloped roof, a mud tank, and the
 *   stub of a crane's pedestal. No lamp, mast or housing for one.
 * - The derrick: four posts and a lattice of three-sided members
 *   (seabed.mjs `girder`), a further 6° over on its own base toward +x,
 *   six of its diagonals gone by the script's stream, a crown block, and
 *   a drill string parted over the deck.
 *
 * And in `silt_drift`: the spoil heap under the deck with two lower
 * lobes, which is what makes the footprint, and three slabs of floor
 * thrown up against the punched leg.
 *
 * No emissive. `contacts.mjs` lists no part that meets nothing.
 */
import { THREE, add, exportGlb } from '../kit.mjs';
import * as seabed from '../seabed.mjs';

const FOOTPRINT = 36;
const MAX_TRIS = 2000;

const steel = seabed.ground.structureRib();
const spoil = seabed.ground.siltDrift();
const rnd = seabed.seeded(23713);

const rig = new THREE.Group();
rig.name = 'env_mining_rig';

// ---------------------------------------------------------------------------
// The rig as it was built, plumb, in its own frame: a deck 20 m square with
// its top 12 m up, on four legs 8.5 m out from the middle each way, and a
// derrick 33 m tall on the deck. Then the two things that happened to it.
// ---------------------------------------------------------------------------
const DECK = 12;
const HALF = 10;
const LEG = 8.5;
const TALL = 32;
const BASE = 4.6;
const CROWN = 1.3;

// The +x +z leg went through the floor: the whole rig turned 10° about the
// line through its two neighbours' feet, which put that foot 2.1 m under
// and lifted the −x −z one as far off the floor.
const TILT = (10 * Math.PI) / 180;
const SETTLED = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1, 0, -1).normalize(), TILT);
// The derrick went over a further 6° on its own base, toward +x and a
// little toward the camera's side, about the middle of the deck's top.
const CANT = new THREE.Matrix4()
  .makeTranslation(0, DECK, 0)
  .multiply(
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05, 0, (-6 * Math.PI) / 180))
  )
  .multiply(new THREE.Matrix4().makeTranslation(0, -DECK, 0));
const CANTED = SETTLED.clone().multiply(CANT);

const onRig = (name, geo, frame = SETTLED, mat = steel) =>
  add(rig, name, geo.applyMatrix4(frame), mat);
const quad = (y, [x0, x1], [z0, z1]) => [
  [x0, y, z0],
  [x1, y, z0],
  [x1, y, z1],
  [x0, y, z1],
];
const slab = ([x0, x1], [y0, y1], [z0, z1]) =>
  seabed.hexa(quad(y0, [x0, x1], [z0, z1]), quad(y1, [x0, x1], [z0, z1]));

// The deck, in two pieces that leave its +x +z corner out: the corner tore
// off round the leg that went through, along a line from 6 m out on x to
// 4.4 m, and the leg stands up through the gap. The torn corner lies on
// the floor at that leg's foot.
const deckPiece = (corners) =>
  seabed.hexa(
    corners.map(([x, z]) => [x, DECK - 2, z]),
    corners.map(([x, z]) => [x, DECK, z])
  );
onRig(
  'deck',
  deckPiece([
    [-HALF, -HALF],
    [HALF, -HALF],
    [HALF, 4],
    [-HALF, 5],
  ])
);
onRig(
  'deck_wing',
  deckPiece([
    [-HALF, 5],
    [6, 4.2],
    [4.4, HALF],
    [-HALF, HALF],
  ])
);
// What is left on the deck: a winch house under one sloped roof, outboard
// of the derrick's −x −z post, a mud tank, and the stub of a crane's
// pedestal.
onRig(
  'winch_house',
  seabed.hexa(quad(DECK - 0.1, [-9.7, -5.6], [-9.7, -3.2]), [
    [-9.7, DECK + 4.2, -9.7],
    [-5.6, DECK + 2.8, -9.7],
    [-5.6, DECK + 2.8, -3.2],
    [-9.7, DECK + 4.2, -3.2],
  ])
);
onRig('mud_tank', seabed.pipe([2.6, DECK + 1.45, -7.4], [9.2, DECK + 1.45, -6.6], 1.6, 8));
onRig('crane_pedestal', seabed.girder([-7.2, DECK - 0.1, 7], [-7.4, DECK + 5.2, 7.1], 1.7));

// The legs: 1.8 m square. Three are drawn 9 m past their feet so the floor
// decides where each one ends; a pad under every foot but the one that went
// through.
const CORNERS = [
  ['punched', 1, 1],
  ['port', 1, -1],
  ['lifted', -1, -1],
  ['starboard', -1, 1],
];
for (const [name, sx, sz] of CORNERS) {
  const [x, z] = [sx * LEG, sz * LEG];
  // The lifted leg ends in its pad; the punched one stands 3 m over the deck.
  const [low, high] = [name === 'lifted' ? 0.4 : -9, name === 'punched' ? DECK + 3 : DECK - 1.9];
  onRig(`leg_${name}`, seabed.girder([x, low, z], [x, high, z], 1.8));
  if (name !== 'punched')
    onRig(`pad_${name}`, slab([x - 2.3, x + 2.3], [0, 0.9], [z - 2.3, z + 2.3]));
}
// Bracing between the legs: a girt 5 m up on each face, and a cross of two
// diagonals over it, from the girt to the deck — one diagonal gone from the punched leg's two faces,
// where the frame racked.
const face = (k) => {
  const [, ax, az] = CORNERS[k];
  const [, bx, bz] = CORNERS[(k + 1) % 4];
  return [
    [ax * LEG, az * LEG],
    [bx * LEG, bz * LEG],
  ];
};
for (let k = 0; k < 4; k++) {
  const [[ax, az], [bx, bz]] = face(k);
  onRig(`girt_${k}`, seabed.girder([ax, 5, az], [bx, 5, bz], 0.7, 0.7, { sides: 3 }));
  onRig(
    `brace_${k}_a`,
    seabed.girder([ax, 5.2, az], [bx, DECK - 2.2, bz], 0.55, 0.55, { sides: 3 })
  );
  if (k === 1 || k === 2)
    onRig(
      `brace_${k}_b`,
      seabed.girder([bx, 5.2, bz], [ax, DECK - 2.2, az], 0.55, 0.55, { sides: 3 })
    );
}

// ---------------------------------------------------------------------------
// The derrick: four posts from a 9.2 m square on the deck in to 2.6 m at
// the crown, girts at every sixth of the height, a cross of diagonals in
// each of the lower three bays of every face and one diagonal in the upper
// three. Six members are gone, drawn from the stream; no bay loses both of
// a cross.
// ---------------------------------------------------------------------------
const BAYS = 6;
const half = (t) => BASE + (CROWN - BASE) * t;
const post = (k, t) => {
  const [, sx, sz] = CORNERS[k];
  return [sx * half(t), DECK + TALL * t, sz * half(t)];
};
for (let k = 0; k < 4; k++)
  onRig(`post_${CORNERS[k][0]}`, seabed.girder(post(k, 0), post(k, 1), 0.75), CANTED);
const lattice = [];
for (let b = 0; b < BAYS; b++) {
  const [t0, t1] = [b / BAYS, (b + 1) / BAYS];
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4;
    lattice.push([`girt_${b + 1}_${k}`, post(k, t1), post(j, t1), 0.42, false]);
    const rising = (b + k) % 2 === 0;
    lattice.push([
      `diag_${b + 1}_${k}`,
      post(rising ? k : j, t0),
      post(rising ? j : k, t1),
      0.36,
      b > 0,
    ]);
    if (b < 3)
      lattice.push([
        `cross_${b + 1}_${k}`,
        post(rising ? j : k, t0),
        post(rising ? k : j, t1),
        0.36,
        true,
      ]);
  }
}
const loose = lattice.filter((m) => m[4]);
const gone = new Set();
while (gone.size < 6) {
  const pick = loose[Math.floor(rnd() * loose.length)][0];
  const twin = pick.startsWith('diag')
    ? pick.replace('diag', 'cross')
    : pick.replace('cross', 'diag');
  if (!gone.has(twin)) gone.add(pick);
}
for (const [name, a, b, w] of lattice)
  if (!gone.has(name)) onRig(`derrick_${name}`, seabed.girder(a, b, w, w, { sides: 3 }), CANTED);
onRig(
  'crown_block',
  slab([-1.9, 1.9], [DECK + TALL - 0.2, DECK + TALL + 1.5], [-1.9, 1.9]),
  CANTED
);
// The drill string, still hung from the crown, parted 5 m over the deck.
onRig(
  'drill_string',
  seabed.pipe([0, DECK + TALL, 0], [0, DECK + 5, 0], 0.55, 6, { up: [1, 0, 0] }),
  CANTED
);

// ---------------------------------------------------------------------------
// The spoil: one heap under the deck, spilled out toward +z, with two
// lower lobes; and three slabs of floor thrown up round the punched leg.
// Drawn from the stream in this order, after the lattice's six.
// ---------------------------------------------------------------------------
const heap = (name, opts) => add(rig, name, seabed.drift(rnd, opts), spoil);
heap('spoil_heap', { at: [-2.5, 2.5], rx: 15, rz: 12.5, h: 7.2, n: 11, lean: [1.5, 1], yaw: 0.35 });
heap('spoil_lobe_a', { at: [-11, 12.3], rx: 8, rz: 6, h: 3.2, n: 8, lean: [1, -1], yaw: -0.4 });
heap('spoil_lobe_b', { at: [7.5, -11.8], rx: 8.5, rz: 6, h: 2.8, n: 8, lean: [-1, 1], yaw: 0.2 });
const punched = new THREE.Vector3(LEG, 0, LEG).applyMatrix4(SETTLED);
for (const [i, bearing] of [0.4, 2.3, 4.5].entries()) {
  const [c, s] = [Math.cos(bearing), Math.sin(bearing)];
  const at = (r, y, w) => [punched.x + r * c - w * s, y, punched.z + r * s + w * c];
  add(
    rig,
    `upthrust_${i + 1}`,
    seabed.hexa(
      [at(0.4, -0.5, -1.7), at(0.4, -0.5, 1.7), at(3.8, -0.5, 1.4), at(3.8, -0.5, -1.4)],
      [
        at(0.7, 2.4 - 0.5 * i, -1.3),
        at(0.7, 2.0 - 0.4 * i, 1.3),
        at(3.6, 0.5, 1.2),
        at(3.6, 0.5, -1.2),
      ]
    ),
    spoil
  );
}

// The torn corner: a slab of deck on the floor against the punched leg,
// one edge up on the first of the thrown slabs.
add(
  rig,
  'deck_torn',
  seabed.hexa(
    [
      [punched.x + 0.9, 0.2, punched.z + 0.4],
      [punched.x + 5.6, -0.4, punched.z + 0.2],
      [punched.x + 5.0, -0.3, punched.z + 5.2],
      [punched.x + 1.0, 1.5, punched.z + 4.6],
    ],
    [
      [punched.x + 0.9, 1.7, punched.z + 0.4],
      [punched.x + 5.6, 1.5, punched.z + 0.2],
      [punched.x + 5.0, 1.6, punched.z + 5.2],
      [punched.x + 1.0, 3.2, punched.z + 4.6],
    ]
  ),
  steel
);

const { fit, buried } = seabed.inter(rig, FOOTPRINT);
if (buried.length) throw new Error(`env_mining_rig: the floor took ${buried.join(', ')} whole`);
const t = seabed.tally(rig);
const size = new THREE.Box3().setFromObject(rig).getSize(new THREE.Vector3());
if (t.tris > MAX_TRIS) throw new Error(`env_mining_rig: ${t.tris} tris over the row's ${MAX_TRIS}`);
if (Math.abs(t.lowest) > 1e-4) throw new Error(`env_mining_rig: lowest vertex at ${t.lowest}`);
if ([...t.materials].sort().join() !== 'silt_drift,structure_rib')
  throw new Error(`env_mining_rig: materials ${[...t.materials]}`);
seabed.stand(rig, FOOTPRINT, { drawn: FOOTPRINT });
console.log(
  `env_mining_rig: fit ×${fit.toFixed(4)}, ${size.x.toFixed(2)} by ${size.z.toFixed(2)} m, ` +
    `${size.y.toFixed(2)} m tall, ${t.tris} tris, gone ${[...gone].join(' ')}`
);
await exportGlb(rig, 'env-mining-rig.glb');
