/**
 * The Corvette, the Directorate's — 80 m (docs/units.md; the Corvette block
 * of docs/asset-prompts-3d.md Block 3, read with the Directorate FACTION
 * block and docs/factions.md "Silhouette law").
 *
 * "Small fast-attack skirmisher (SIG 28 cruise). Compact aggressive
 * silhouette, visible torpedo hardpoints; dim accent running lights along
 * the hull line" — said the Directorate's way: "in plan, overlapping curved
 * shell segments with a waist between each, never boxes; paired claws,
 * antennae or planted limbs reaching ahead of the head with open water
 * between them, one claw the crusher and the larger; a rank of limbs down
 * each flank, paired across the keel and standing at least 4 m clear;
 * photophores unpaired."
 *
 * Accent: the crusher claw, `claw_p` — the port one of the pair and the larger.
 *
 * Built rather than ported (#2026, the silhouette law's pilot, off #2023),
 * and redrawn in lapped plates (#2269, a hull of #2248's second step;
 * docs/screenshots/issue-2248/target.png). Until #2026 this file was a port
 * of the approved export, five box plates butted along the keel; from then
 * until #2269 its shell was six orbs in a row, each with a pale orb for a
 * lip. The shell is `lappedShell` now (factions/directorate.mjs): each
 * plate comes out narrow from under the plate ahead and flares to a pale
 * lip that stands over the plate astern, its after corners drawn out to
 * points. The plan, the claws, the darts and the fan are the hull's own,
 * as they were; "WHAT MOVED" lists what the plates moved. Metre-true at
 * 80 m along +X, the plates' rims on y = 0: the crusher's fixed finger
 * ends on the bow at +40 and the middle tail blade on the stern at −40,
 * 26.2 m across the limb tips and 9.1 m from the keel's underside to the
 * tallest spine's point. 98 parts, 2,732 triangles, five materials: the
 * navy's `shell_violet`, `shell_black`, `horn_pale` and `weld_steel`
 * (`hullSkins`, #2248), and `biolight_crimson` at the 2.6 the export
 * burned at. The six orbs and their lips were 2,028 of the 3,328
 * triangles the hull had; the six plates are 1,432, and every one is a
 * closed solid with a belly and a wall under its lip.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two claws ahead of the head.** Each is an arm rooted inside the
 *   head plate 3.4 m off the keel at x = +20, splayed outboard to an
 *   elbow 8.1 m off the keel to port and 7.9 m to starboard; a hand from
 *   the elbow, bent 0.16 back inboard and widening to its knuckle; and
 *   two pale fingers side by side on the knuckle, the outboard one fixed
 *   and dead ahead, the inboard one closing 0.1 on it (`claw`,
 *   `clawReach`). The crusher, to port, has a hand 7.6 m long and 4.75 m
 *   across the knuckle from above, on an arm 1.8 m across, and reaches
 *   x = +40; the cutter, to starboard, a hand 7.0 m long and 3.25 m across
 *   on an arm 1.6 m across, and reaches +39.1. Those are the parts as
 *   cut: the hands are drawn on knuckle radii of 2.5 and 1.8 m and the
 *   arms on 1.0 and 0.9 m. The head's nose is at +28.4, so the cutter
 *   stands 10.7 m ahead of it and the crusher 11.6 m, with nothing
 *   between them but the rostrum.
 * - **A rostrum between them**: a four-sided beak 12 m long, 1.8 m across
 *   at the head's nose and its point at +37, with a black blade 8 m long
 *   standing on it.
 * - **Six lapped plates**, `tergite_0..5`, violet and black turn about
 *   from the head: 13.8, 11.8, 11.6, 11.0 and 10.0 m from fore end to lip
 *   on the keel and the last 10.4 m to its point, each coming out 1.6 m
 *   ahead of the lip before it. At their lips the first five are 13.2,
 *   15.4, 14.6, 13.0 and 11.0 m across, the second the widest, and their
 *   crowns 3.1, 3.5, 3.4, 3.0 and 2.5 m over the rims as cut. Each comes
 *   out at 0.7 of its lip's beam or less, and the two after corners of
 *   each are drawn 1.7 to 2.3 m aft of its lip. The last comes out at
 *   half its beam, widens evenly to 6.8 m across and 1.7 m tall, and
 *   closes to a point on the keel at −32.2 over its after half; it
 *   carries no lip (`lappedShell` `stern`), so its join is a waist too: drawn like the rest
 *   it ended in a flat wall that the fan hid from above and nothing hid
 *   from astern. The head, `tergite_0`, is a plate like the rest with a
 *   closed, rounded prow: it widens at once from a point on the keel at
 *   +28.4 (`LAPPED.nose`, `early`). Each of the first five is three
 *   parts and one closed solid: its skin; its pale lip, `tergite_lip_i`,
 *   its own after band; and `tergite_shade_i`, black, which is the neck
 *   that comes out from under the lip ahead, the wall under its own lip
 *   and its belly, 1.2 to 2.3 m under the rims. The last is two, its skin
 *   and its shade.
 * - **Eyes and antennae on the head**: two pale eyes, the port one 1.4 m
 *   across and 1.8 m tall as cut at (+25.4, −2.4) and the starboard 1.1 m
 *   and 1.4 m at (+26.2, +1.9), five facets round; two black antennae
 *   raked back, 7 m to port, splayed, and 5.4 m to starboard, nearer the
 *   keel's line.
 * - **Four limbs a side**, `limb_s0..3` and `limb_p0..3`, a pair to each
 *   of plates 1 to 4, rooted under the plate's flare 3.2 to 2.8 m ahead
 *   of its lip, at x = +7.6, −2.4, −12.0 and −20.6: 10.2 m long, 1.9 m
 *   across at the root and 1.1 m at the tip from above (five sides on
 *   radii of 1.0 and 0.6 m), level at y = −0.3 and swept 0.5 rad forward,
 *   the root 2.2 m inside the flank at its own height (`limbs`,
 *   `SHELL.flank`). The tips are 13.1, 12.8, 12.1 and 11.3 m off the keel.
 * - **The two torpedo hardpoints**: a rank of steel darts on each
 *   shoulder, 3.0 m off the keel, six to port and four to starboard —
 *   three and three on plates 1 and 2 to port at a 2.3 m pitch, two and
 *   two on plates 2 and 3 to starboard at 2.6 m, every one on its plate's
 *   open back and none through a lip. Each is 5.2 m long, 1.5 m across
 *   the tail and 0.6 m at the nose as cut, its tail let 0.3 m into the
 *   crown on a black socket, raked 0.6 rad up off the shell with its nose
 *   forward and canted 0.12 rad outboard.
 * - **Five dorsal spines**, one a plate from the head aft, 0.8 m off the
 *   keel and alternating sides from starboard, at x = +18.4, +11.6, 0,
 *   −12.2 and −18.0, 2.6 to 4.0 m long and leaned half a radian aft,
 *   black. Each stands 4 m or more along the hull from any light on its
 *   own side.
 * - **A keel**, 43 m of five-sided spar under the plates, from +20 to
 *   −23, its top inside the bellies of the first five plates. It ends
 *   1.2 m under the last plate's fore end, short of that plate's belly.
 * - **A tail fan of five blades**, `telson_0..4`, from one point at
 *   x = −29.4: leaves 8.4, 9.8, 10.6, 9.8 and 8.4 m long at 0.68, 0.34 and
 *   0 rad off dead astern, five-sided runs 2.9, 3.6 and 4.0 m across
 *   where they are widest and 0.9, 1.0 and 1.3 m deep, pressed to 0.3 of
 *   their height, black and violet turn about, 10.6 m across the outer
 *   points; and a black spike 4.2 m long over their root, rooted inside
 *   the last plate.
 * - **Nine photophore marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs corvette-directorate`
 * reads the baked map: mirror 0.95; five waists of 22, 24, 20, 16 and
 * 12 %, stern to bow, one at each join; forked reach 13 % of the
 * length; four limbs a side standing 4 m clear; the nearest plan a hull
 * of its own navy, which the same command names live with the nearest kin
 * and the nearest size class. The measure takes a lapped shell as body
 * out to its drawn corners, so a limb's reach is read from the corner
 * beside it. Two things the measure asks of the shape, which a later
 * edit can break without any part looking wrong:
 *
 * - A limb or a claw's arm 2.4 m thick or more (3 % of the length) is read
 *   as body. The limbs are 1.9 m across at the root and the arms 1.8 and
 *   1.6 m, and the hands are joined to the head by those arms alone.
 * - The Light Scout and the Cruiser are the size classes this hull must
 *   stay apart from, at 0.75. The scout reaches with bare whips and the
 *   Cruiser with combs; the hands are the plan feature those two lack.
 *
 * WHAT MOVED when the plates were lapped (#2269), and why:
 *
 * - **The claws' shoulders** are 1 m further aft and 1.6 m nearer the
 *   keel, and each arm that much longer to the elbow it had. A lapped
 *   head is a lens 5 m deep on the keel and nothing at its rim, and an
 *   arm rooted 5 m off the keel stood half in open water.
 * - **The limbs** are level at −0.3 for −0.8, rooted under the flare of
 *   their plates and not at an orb's middle, and 10.2 m long for 8.4: a
 *   limb's whole root end is inside the shell, and the reach is read
 *   from a corner. The hull is 26.2 m across them where it was
 *   28.7.
 * - **The darts** stand 0.4 m nearer the keel and 0.1 rad less canted, in
 *   the after two thirds of their plates, and the starboard four are on
 *   plates 2 and 3 where they were on 1 and 2. A plate is narrow where it
 *   comes out, and a dart whose tail stood there ran its nose through the
 *   lip ahead.
 * - **The dorsal spines** are 0.8 m off the keel for 1.2 to 1.8, clear of
 *   the darts, and alternate from starboard where they did from port,
 *   which keeps each 4 m along the hull from a light on its own side.
 * - **The eyes and the antennae** stand 0.3 to 1.3 m nearer the keel, on
 *   the prow, and the starboard antenna is splayed 0.15 where it was
 *   0.33, clear of the light beside it.
 * - **The keel** is 0.3 m higher and 3 m shorter aft, where its top stood
 *   under the last plate's belly with water between.
 * - **The telson spike** is rooted inside the last plate; on the crown it
 *   ran through the lip the plate then had.
 * - **The nine lights**, below.
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **The reach is claws, not antennae.** The law allows either; a
 *   fast-attack hull carries the pair that strikes. The Light Scout's
 *   whips and the Cruiser's combs stay their own, and the hands — 3.26 and
 *   4.75 m across — are the plan feature those two lack.
 * - **The crusher is to port.** The export drew its port limb a fifth
 *   larger than its starboard; the larger claw stays on that side.
 * - **Six plates, the widest second.** The export had five plates and
 *   four tail plates; six plates give five joins, and each is a waist.
 *   The beam is 15.4 m, 19 % of the length.
 * - **The lip is the plate's own after band** (`lappedShell`), 0.7 to
 *   1.0 m wide. Until #2269 it was a pale orb at each join.
 * - **Limbs on four plates, not six.** The head carries the claws and the
 *   last plate the fan.
 * - **Darts by plate.** The export ran ten at one pitch across its plate
 *   joins. Three and three, two and two keeps every socket on one plate.
 *   Steel, where the export's were violet: a violet dart on a violet
 *   plate did not read on the lit sheet, and the sockets are black so the
 *   dart is the lighter thing. They were red until #2248.
 * - **The fan is drawn in plan.** The export's five telson blades were
 *   boxes rolled about the tail's axis, a few lines from above. These are
 *   leaves fanned in plan (`tailFan`), which the chart reads.
 * - **No keel spurs.** The export had two under the belly; no camera in
 *   the game sees them.
 *
 * THE LIGHT. "Dim accent running lights along the hull line": nine marks,
 * each a rank of three points 0.67 m square and 1.05 m apart
 * (`pointRank`), five down the port hull line on plates 0 to 4, three
 * down the starboard on plates 0, 1 and 3, and one on the last plate
 * 1.2 m to starboard of the keel. Each rank runs along its plate at one
 * share of the beam, so its three points stand at one tilt, on the open
 * skin of one plate: `photophores` refuses a light on a lip, under one or
 * across a join.
 *
 * Unpaired, and measured so: the port marks stand at x = +18.5, +7.3,
 * −2.9, −8.1 and −21.0, the starboard at +23.0, +12.4 and −12.4, the
 * tail's at −26.0, so no mark has one across the keel within 4.3 m of
 * its station. The stations are the ranks' middles, and `photophores`
 * `apart` refuses any closer than 4 m.
 *
 * All nine moved with the plates, by up to 6.3 m. A plate is narrow
 * where it comes out and wide at its lip, so a mark out on the hull line
 * lies in the after half of its plate, 3.6 to 5.0 m off the keel and
 * outboard of the darts; `_p3`, `_s0` and `_s1` lie in the fore half of
 * theirs, 3.2 to 3.3 m off the keel, where no dart stands, which is what
 * keeps a port and a starboard mark on one plate 4 m apart.
 *
 * The light that shows from above is 100.4 % of what the orbs showed
 * (`docs/screenshots/issue-2248/step-1/held.mjs`). The bake at
 * E(28) = 3.33 read raw E = 10.78 and dimmed it ×0.307
 * (`tools/hull-maps/models.mjs`, sig 28). Nothing else is lit.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `claw_p`, `limb_p*`, `dart_p*`, `eye_p`,
 * `antenna_p` and `photophore_p*` are all at −z.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed. The shell is no ring the
 * measure reads: the plates are nine facets from rim to rim but the last
 * two, seven and five, the exception Block 2c
 * records for a lapped plate. The crusher's hand is seven; the cutter's
 * hand, both arms, the limbs, the darts, the keel, the spines, the
 * antennae and the fingers five; the eyes five by three. The rostrum
 * keeps its square, the section the rule names on a `rostrum`. `node
 * tools/hull-models/facets.mjs directorate --parts` names no ring of
 * this hull, and its unlit panels read a median edge of 2.38 m, inside
 * the navy's 1 to 3 m.
 *
 * Every part comes from `factions/directorate.mjs` but the rostrum's
 * blade, a kit box. `clawReach` and `tailFan`, and `name` and `arm.splay`
 * on `claw`, were written for this hull, and `lappedShell`'s `stern` for
 * it, the Light Scout and the Cruiser (#2269); `claw`'s one numeric default,
 * `y`, is the first Dredge's.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 80;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The six plates, bow first: `[fore, lip, half-beam at the lip, crown height
 * at the lip, own]` in metres. Each comes out 1.6 m ahead of the lip before
 * it; the head is a plate like the rest with a closed, rounded prow
 * (`LAPPED.nose`), and the last widens at once, since nothing covers it.
 */
const PLATES = [
  [28.4, 14.6, 6.6, 3.3, { early: 0.8 }],
  [16.2, 4.4, 7.7, 3.7],
  [6.0, -5.6, 7.3, 3.6],
  [-4.0, -15.0, 6.5, 3.2],
  [-13.4, -23.4, 5.5, 2.8],
  [-21.8, -32.2, 4.3, 2.3, { early: 1, tuck: 0.5, stern: 0.5 }],
];
const SEGMENTS = PLATES.map(([fore, lip, beam, tall, own = {}]) => [
  (fore + lip) / 2,
  (fore - lip) / 2,
  tall,
  beam,
  own,
]);
const SHELL = directorate.lappedShell({ segments: SEGMENTS, tuck: 0.7, spur: 0.3, cut });
/** Where the shell's crown is at `(x, z)`, lips included. */
const { crown } = SHELL;

const { violet, black, horn, steel } = directorate.hullSkins();
const LIGHT = directorate.pointRank({
  size: 1.5,
  depth: 0.9,
  strength: 2.6,
  shell: SHELL,
});
const photophore = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_corvette';

// Six plates, violet and black turn about from the head, the first five
// trailing a pale lip and the last closed to a point.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);

// The rostrum: a square beak from inside the head to +37, and the black
// blade standing on it, pitched a tenth of a radian down toward the point.
directorate.wedgeRostrum(root, black, {
  radii: [0.2, 1.5],
  length: 12,
  squash: [1.15, 0.88],
  at: [31, 0.4, 0],
});
add(root, 'rostrum_blade', box(8, 1.7, 0.5), black, [30.6, 1.3, 0], [0, 0, -0.1]);

// Two eyes on the head, the port one the larger, and two antennae behind
// them raked back and splayed, the port one the longer; each antenna's
// foot is seated on the head (`spineRank` `on`).
directorate.eyes(root, horn, {
  cut,
  eyes: [
    ['eye_p', 0.9, { at: [25.4, crown(25.4, -2.4) - 0.1, -2.4] }],
    ['eye_s', 0.72, { at: [26.2, crown(26.2, 1.9) - 0.1, 1.9] }],
  ],
});
directorate.spineRank(root, {
  name: 'antenna',
  on: SHELL.rest,
  spines: [
    ['p', black, 0.3, 7, [23.6, crown(23.6, -2.4), -2.4], [-0.78, 0.42, -0.46]],
    ['s', black, 0.25, 5.4, [24.4, crown(24.4, 1.7), 1.7], [-0.8, 0.5, 0.15]],
  ],
});

// The claws, each by its own joints (`clawReach`): the crusher to port,
// its fixed finger run to the bow, and the cutter to starboard.
const SHOULDER = [20, -0.3, 3.4];
const armTo = ([ex, ez], r) => ({
  r,
  length: Math.hypot(ex - SHOULDER[0], ez - SHOULDER[2]),
  splay: Math.atan2(ez - SHOULDER[2], ex - SHOULDER[0]),
});
const CLAWS = {
  p: {
    shoulder: SHOULDER,
    arm: armTo([26.62, 8.07], [1.0, 0.9]),
    hand: { r: [1.1, 2.5], length: 7.6, bend: 0.16 },
    fixed: { r: 1.25, to: BOW },
    dactyl: { r: 1.0, length: 5.6, close: -0.1 },
  },
  s: {
    shoulder: SHOULDER,
    arm: armTo([26.27, 7.88], [0.9, 0.8]),
    hand: { r: [1.0, 1.8], length: 7.0, bend: 0.16 },
    fixed: { r: 0.95, length: 6.6 },
    dactyl: { r: 0.75, length: 5.6, close: -0.1 },
  },
};
for (const side of ['p', 's'])
  directorate.claw(
    root,
    { steel: violet, black, tip: horn },
    { side, name: `claw_${side}`, ...directorate.clawReach(side, CLAWS[side]), cut }
  );

// The limb ranks: four a side, a pair to each of plates 1 to 4. `limbs`
// takes a limb's centre and asks the flank half a length back along the
// fold, so each centre is set that far ahead of its root, which is under
// its plate's flare, 2.8 to 3.2 m ahead of the lip.
const LIMB = { length: 10.2, fold: 0.5 };
const LIMB_ROOTS = [7.6, -2.4, -12, -20.6];
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -0.3,
  rim: SHELL.flank,
  sink: 2.2,
  r: [1.0, 0.6],
  ...LIMB,
  cut,
});

// "Visible torpedo hardpoints": a rank of darts on each shoulder, six to
// port and four to starboard, grouped by plate (the header). A dart runs
// from its tail, let `sink` into the crown, to its nose, `up` off the
// shell and canted `cant` outboard, with a socket under the tail.
const DART = { length: 5.2, up: 0.6, cant: 0.12, z: 3.0, sink: 0.3 };
const dart = (side, k, x) => {
  const sgn = side === 'p' ? -1 : 1;
  const tail = [x, crown(x, sgn * DART.z) - DART.sink, sgn * DART.z];
  const nose = [
    x + DART.length * Math.cos(DART.up) * Math.cos(DART.cant),
    tail[1] + DART.length * Math.sin(DART.up),
    tail[2] + sgn * DART.length * Math.cos(DART.up) * Math.sin(DART.cant),
  ];
  const [at, rot] = directorate.spanning(tail, nose);
  return { name: `dart_${side}${k}`, at, rot, socket: { at: [x - 0.1, tail[1], tail[2]] } };
};
directorate.darts(
  root,
  { dart: steel, socket: black },
  {
    cut,
    radii: [0.3, 0.8],
    length: DART.length,
    socket: { size: [1.6, 0.7, 1.2] },
    darts: [
      ...[10.9, 8.6, 6.3, 0.8, -1.5, -3.8].map((x, k) => dart('p', k, x)),
      ...[-1.2, -3.8, -10.6, -13.2].map((x, k) => dart('s', k, x)),
    ],
  }
);

// The keel: a spar 43 m long under the plates, 3 m deep forward and 2 aft,
// pressed to 0.8 of that across (`keel`'s default).
directorate.keel(root, black, { x: -1.5, y: -2.2, radii: [1.5, 1.0], length: 43, cut });

// Five dorsal spines, one a plate from the head aft, `[plate, x, z, length]`:
// 0.8 m off the keel and alternating sides from starboard, leaned half a
// radian aft and a little outboard, black. Each stands 4 m or more along
// the hull from any light on its own side: abreast of one, a spine hides
// part of it from the far side at the camera's 55°.
directorate.spineRank(root, {
  name: 'dorsal_spine',
  on: SHELL.rest,
  spines: [
    [0, 18.4, 0.8, 3.2],
    [1, 11.6, -0.8, 4.0],
    [2, 0, 0.8, 3.6],
    [3, -12.2, -0.8, 3.0],
    [4, -18, 0.8, 2.6],
  ].map(([i, x, z, length]) => [
    i,
    black,
    0.8,
    length,
    [x, crown(x, z), z],
    [-0.48, 0.86, 0.18 * Math.sign(z)],
  ]),
});

// The tail: five blades fanned from one point inside the last plate,
// port to starboard, the middle one ending on the stern; and the
// spike over their root.
const FAN = -29.4;
directorate.tailFan(root, {
  at: [FAN, 0.2],
  blades: [
    { bearing: -0.68, length: 8.4, r: 1.6, skin: black },
    { bearing: -0.34, length: 9.8, r: 1.9, skin: violet },
    { bearing: 0, length: FAN - STERN, r: 2.2, skin: black },
    { bearing: 0.34, length: 9.8, r: 1.9, skin: violet },
    { bearing: 0.68, length: 8.4, r: 1.6, skin: black },
  ],
});
directorate.spineRank(root, {
  name: 'telson',
  spines: [['spike', black, 0.5, 4.2, [-29.6, 0.9, 0.2], [-0.97, 0.24, 0]]],
});

// "Dim accent running lights along the hull line": five marks down the
// port line, three down the starboard and one on the last plate, each
// `[name, x, z]`, the middle of a rank of three that runs along its plate
// (`pointRank`). A plate is narrow where it comes out, so a mark out on the
// hull line lies in the after half of its plate, outboard of the darts;
// `_p3`, `_s0` and `_s1` lie in the fore half of theirs, nearer the keel,
// which keeps a port and a starboard mark on one plate 4 m apart: a
// starboard mark near a port one's station reads as a pair from above
// (`apart`). The two on the head stand clear of the antennae over it.
const mark = (name, x, z) => [name, x, 6, z];
directorate.photophores(root, photophore, {
  spots: [
    mark('photophore_p0', 18.5, -3.6),
    mark('photophore_p1', 7.3, -5.0),
    mark('photophore_p2', -2.9, -4.8),
    mark('photophore_p3', -8.1, -3.2),
    mark('photophore_p4', -21.0, -3.6),
    mark('photophore_s0', 23.0, 3.3),
    mark('photophore_s1', 12.4, 3.2),
    mark('photophore_s2', -12.4, 4.7),
    mark('photophore_tail', -26, 1.2),
  ],
  points: LIGHT,
  rest: SHELL.rest,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'corvette-directorate.glb');
