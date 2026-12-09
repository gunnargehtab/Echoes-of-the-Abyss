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
 * Built rather than ported (#2026, the silhouette law's pilot, off #2023).
 * Until then this file was a port of the approved export — five box plates
 * butted along the keel — and it read on the law's measure as one waist, no
 * reach and no limbs, its plan close to the Light Scout's. Every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true
 * at 80 m along +X, the hull axis at y = 0: the crusher's fixed finger ends
 * on the bow at +40 and the middle tail blade on the stern at −40, 28.7 m
 * across the limb tips and 10 m keel to dart point. 75 parts, 3,112
 * triangles, four materials: the shared kinds' `bruise_violet`,
 * `abyssal_red` and `trench_chitin`, and `biolight_crimson` at the 2.6 the
 * export burned at.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two claws ahead of the head.** Each is an arm rooted in the head's
 *   flank 5 m off the keel at x = +21, splayed 0.5 rad outboard to an
 *   elbow; a hand from the elbow, bent 0.16 back inboard and widening to
 *   its knuckle; and two red fingers side by side on the knuckle, the
 *   outboard one fixed and dead ahead, the inboard one closing 0.1 on it
 *   (`claw`, `clawReach`). The crusher, to port, has a hand 7.6 m long
 *   and 4.75 m across the knuckle from above, on an arm 1.8 m across, and
 *   reaches x = +40; the cutter, to starboard, a hand 7.0 m long and
 *   3.26 m across on an arm 1.6 m across, and reaches +39.1. Those are the
 *   parts as cut: the hands are drawn on knuckle radii of 2.5 and 1.8 m
 *   and the arms on 1.0 and 0.9 m, and a seven- or five-sided run is
 *   narrower from above than its circle. The head's nose is at +28.4, so
 *   the cutter stands 10.7 m ahead of it and the crusher 11.6 m; on the
 *   baked map the two are 10 m apart where they are nearest, and nothing
 *   is between them but the rostrum.
 * - **A rostrum between them**: a four-sided beak 12 m long, 1.8 m across
 *   at the head's nose and its point at +37, with a red blade 8 m long
 *   standing on it.
 * - **Six shell plates**, `tergite_0..5`, violet and trench chitin turn
 *   about from the head: orbs 16.39, 15.43, 15.04, 13.89, 12.73 and
 *   11.57 m long and 12.02, 14.74, 13.96, 12.41, 10.47 and 8.14 m across
 *   as cut, the second the widest. Each overlaps the next by 4.36 to
 *   5.74 m of length, and where two cross the plan draws in: the measure
 *   finds the joins at x = +15.4, +4.3, −5.5 and −14.9, and the fifth is
 *   near −23. Each plate trails a red lip, `tergite_ridge_i`, an orb 0.74
 *   of its plate's beam at the join, its top 0.6 to 0.7 m over the crown
 *   under it and inside the plan.
 * - **Eyes and antennae on the head**: two red eyes, the port one 1.4 m
 *   across and 1.8 m tall as cut and the starboard 1.1 m and 1.4 m (radii
 *   of 0.9 and 0.72 m, five facets round); two violet antennae raked back
 *   and splayed, 7 m to port and 5.4 m to starboard.
 * - **Four limbs a side**, `limb_s0..3` and `limb_p0..3`, a pair to each of
 *   plates 1 to 4 and rooted at the plate's widest station: 8.4 m long,
 *   1.9 m across at the root and 1.1 m at the tip from above (five sides
 *   on radii of 1.0 and 0.6 m), level at y = −0.8 and swept 0.5 rad
 *   forward (`limbs`, the Chorister's rule, the one pair the navy allows).
 * - **The two torpedo hardpoints**: a rank of red darts on each shoulder,
 *   3.4 m off the keel, six to port and four to starboard — three and three
 *   on plates 1 and 2 to port at a 2.6 m pitch, two and two to starboard at
 *   2.8 m, no dart on a join. Each is 5.2 m long, 1.5 m across the tail and
 *   0.6 m at the nose as cut, its tail let 0.3 m into the crown on a chitin
 *   socket, raked 0.6 rad up off the shell with its nose forward and
 *   canted 0.22 rad outboard.
 * - **Five dorsal spines**, one a plate from the head aft, alternating
 *   sides from port, 2.6 to 4.0 m long and leaned half a radian aft, each
 *   in the other plate colour from the plate it stands on.
 * - **A keel**, 46 m of five-sided spar under the plates, from +20 to −26.
 * - **A tail fan of five blades**, `telson_0..4`, from one point at
 *   x = −29.4: leaves 8.4, 9.8, 10.6, 9.8 and 8.4 m long at 0.68, 0.34 and
 *   0 rad off dead astern, five-sided runs 2.9, 3.6 and 4.0 m across
 *   where they are widest and 0.9, 1.0 and 1.3 m deep, pressed to 0.3 of
 *   their height, chitin and violet turn about, 10.6 m across the outer
 *   points; and a red spike 4.2 m long over their root.
 * - **Nine photophore marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs corvette-directorate`
 * read the baked map on 3 December 2026: mirror 0.95; four waists of 26,
 * 29, 25 and 26 % in the middle 70 % of the length, stern to bow (the
 * fifth join is shallower than the tenth of the widest beam the measure
 * counts from); forked reach 12 % of the length; four limbs a side
 * standing 6.5 to 7.1 m clear; nearest plan the Directorate's Cruiser,
 * which is also its nearest kin and its nearest size class, as the
 * command reads all three live (#2075 redrew that hull and the Light
 * Scout). Three things the measure
 * asks of the shape, which a later edit can break without any part
 * looking wrong:
 *
 * - A limb or a claw's arm 2.4 m thick or more (3 % of the length) is read
 *   as body. The limbs are 1.9 m across at the root and the arms 1.8 and
 *   1.6 m, and the hands are joined to the head by those arms alone.
 *   Drawn with 3 m arms, the port claw read as body and the join behind
 *   the head as a waist of 38 %.
 * - The stripping leaves up to half a metre of each limb's root on the
 *   body, so a limb rooted at a plate's widest station deepens the waists
 *   either side of it by a few points; with the roots drawn 2.2 m across
 *   they read 26 to 31 %.
 * - The nearest plan was the Cruiser's as its export drew it, narrowly over the Consortium's
 *   Corvette, and as narrowly over the Knights' Cruiser until #2032
 *   redrew that hull. Since #2075 redrew the Light Scout and the Cruiser
 *   it is one of those two, the Cruiser's as that change left them: the
 *   Light Scout is drawn a little under this hull's share of beam and the
 *   Cruiser a little over it, and both stand limb pairs where this hull's
 *   are. With the body read 16.8 and 18.8 m
 *   across, the same hull read nearest the Knights' Cruiser and the
 *   Commune's Drifter.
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
 *   four tail plates; six orbs give five joins, four of them in the middle
 *   of the length. The beam is 14.7 m, 18 % of the length, well under the
 *   Chorister's share: the line hull is the slimmer.
 * - **The lip is the Dredge's ridge, moved.** `tergites` draws a `'ridge'`
 *   at 0.75 of the half-length aft and 0.92 of the beam, which fills the
 *   waist in plan. Here it is at 0.62, where the plates cross, and 0.74 of
 *   the beam, so the join shows as a red band in value and as a notch in
 *   the outline. Plates and lips take this hull's own livery through
 *   `tergites`' keys: violet and chitin plates, red lips.
 * - **Limbs on four plates, not six.** The head carries the claws and the
 *   last plate the fan.
 * - **Darts by plate.** The export ran ten at one pitch across its plate
 *   joins. Three and three, two and two keeps every socket on one plate.
 *   Red, where the export's were violet: a violet dart on a violet plate
 *   did not read on the lit sheet, and the sockets are chitin so the dart
 *   is the red thing.
 * - **The fan is drawn in plan.** The export's five telson blades were
 *   boxes rolled about the tail's axis, a few lines from above. These are
 *   leaves fanned in plan (`tailFan`), which the chart reads.
 * - **No keel spurs.** The export had two under the belly; no camera in
 *   the game sees them.
 *
 * THE LIGHT. "Dim accent running lights along the hull line": nine marks,
 * pads 1.5 m along and 0.9 m across, five down the port hull line on
 * plates 0 to 4, three down the starboard on plates 0, 1 and 3, and one on
 * the last plate 1.1 m to starboard of the keel. Each lies on its plate's
 * own facet at 0.74 of the half-beam (`photophores` `rest`, kit.mjs
 * `seat`), on an upward face, since the maps look straight down
 * (docs/models-plan.md §3.2 rule 5).
 *
 * Unpaired, and measured so: the port marks stand at x = +18.50, +11.13,
 * +1.41, −8.39 and −17.39, the starboard at +23.32, +6.20 and −12.95, the
 * tail's at −25.19. Each starboard mark is between two port stations or
 * ahead of them all — 4.83 m ahead of the head's port mark, 4.93 and
 * 4.79 m from the two it stands between, 4.56 and 4.44 m from the next
 * two, and the tail's 7.81 m astern of the last — so no mark has one
 * across the keel within 4.4 m of its station, three pad lengths.
 * `photophores` `apart` refuses any closer than 4 m. The first build's
 * starboard marks were 1.4 and 2.0 m from a port one at the same beam,
 * and read as two pairs from above though `refuseMirror`'s half metre
 * passed them.
 *
 * The light audit reads 12.6 m² facing up, 1.13 to 1.56 m² a mark, none
 * hidden and none floating. The bake at E(28) = 3.33 read raw E = 10.49
 * and dimmed it ×0.317 (`tools/hull-maps/models.mjs`, sig 28). Nothing
 * else is lit: the eyes, the lips and the darts are `abyssal_red`,
 * cladding.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `claw_p`, `limb_p*`, `dart_p*`, `eye_p`,
 * `antenna_p` and `photophore_p*` are all at −z.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the six plates fifteen round
 * and seven down, their lips the same but the last two (thirteen by seven,
 * nine by five); the crusher's hand seven; the cutter's hand, both arms,
 * the limbs, the darts, the keel, the spines, the antennae and the fingers
 * five; the eyes five by three. The rostrum keeps its square, the section
 * the rule names on a `rostrum`. `node tools/hull-models/facets.mjs
 * directorate --parts` names no ring of this hull.
 *
 * Every part comes from `factions/directorate.mjs` but the rostrum's
 * blade, a kit box. `clawReach` and `tailFan`, and `name` and `arm.splay`
 * on `claw`, were written for this hull; `claw`'s one numeric default,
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
 * The carapace, bow first: `[x, half-length, half-height, half-beam]`, the
 * scales the orbs are drawn at (hulls/precentor.mjs). Centres 10.8, 9.5,
 * 9.6, 8.8 and 7.8 m apart on half-lengths of 8.5 to 6, so each plate
 * crosses the next about 0.6 of its half-length from its centre, where an
 * ellipse has drawn in a fifth: the waist the silhouette law asks for.
 */
const SEGMENTS = [
  [20.3, 8.5, 2.7, 6.2],
  [9.5, 8.0, 3.1, 7.6],
  [0, 7.8, 3.0, 7.2],
  [-9.6, 7.2, 2.7, 6.4],
  [-18.4, 6.6, 2.3, 5.4],
  [-26.2, 6.0, 1.9, 4.2],
];

/**
 * The trailing lip: the Dredge's ridge (`TERGITE_RIDGE`) moved to the join
 * and drawn inside the plan — 0.74 of the beam where the plate itself is
 * 0.78 — so it marks the waist in value and does not fill it.
 */
const RIDGE = { at: -0.62, size: [0.2, 0.85, 0.74], lift: 0.4 };

/** Where the shell's crown is at `(x, z)`, lips included, and its flank at `(x, y)`. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, RIDGE);
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, RIDGE);
const PLATES = SEGMENTS.map((_, i) => `tergite_${i}`);
const SHELL = SEGMENTS.flatMap((_, i) => [`tergite_${i}`, `tergite_ridge_${i}`]);

const violet = directorate.ink.bruiseViolet();
const red = directorate.ink.abyssalRed();
const chitin = directorate.ink.trenchChitin();
const photophore = directorate.ink.biolightCrimson(2.6);

const root = new THREE.Group();
root.name = 'directorate_corvette';

// Six plates, violet and chitin turn about from the head, each trailing a
// red lip: `tergites`' keys are the tergite hulls' violet, red and black,
// and this hull's livery is the shared kinds'.
directorate.tergites(
  root,
  { violet, red: chitin, black: red },
  { segments: SEGMENTS, lip: 'ridge', ridge: RIDGE, cut }
);

// The rostrum: a square beak from inside the head to +37, and the red
// blade standing on it, pitched a tenth of a radian down toward the point.
directorate.wedgeRostrum(root, chitin, {
  radii: [0.2, 1.5],
  length: 12,
  squash: [1.15, 0.88],
  at: [31, 0.4, 0],
});
add(root, 'rostrum_blade', box(8, 1.7, 0.5), red, [30.6, 1.3, 0], [0, 0, -0.1]);

// Two eyes on the head, the port one the larger, and two antennae behind
// them raked back and splayed, the port one the longer; each antenna's
// foot is seated on the head (`spineRank` `on`).
directorate.eyes(root, red, {
  cut,
  eyes: [
    ['eye_p', 0.9, { at: [25.4, crown(25.4, -2.7) - 0.1, -2.7] }],
    ['eye_s', 0.72, { at: [26.2, crown(26.2, 2.3) - 0.1, 2.3] }],
  ],
});
directorate.spineRank(root, {
  name: 'antenna',
  on: ['tergite_0'],
  spines: [
    ['p', violet, 0.3, 7, [23.6, crown(23.6, -3.4), -3.4], [-0.78, 0.42, -0.46]],
    ['s', violet, 0.25, 5.4, [24.4, crown(24.4, 3), 3], [-0.8, 0.5, 0.33]],
  ],
});

// The claws, each by its own joints (`clawReach`): the crusher to port,
// its fixed finger run to the bow, and the cutter to starboard.
const CLAWS = {
  p: {
    shoulder: [21, -0.4, 5.0],
    arm: { r: [1.0, 0.9], length: 6.4, splay: 0.5 },
    hand: { r: [1.1, 2.5], length: 7.6, bend: 0.16 },
    fixed: { r: 1.25, to: BOW },
    dactyl: { r: 1.0, length: 5.6, close: -0.1 },
  },
  s: {
    shoulder: [21, -0.4, 5.0],
    arm: { r: [0.9, 0.8], length: 6.0, splay: 0.5 },
    hand: { r: [1.0, 1.8], length: 7.0, bend: 0.16 },
    fixed: { r: 0.95, length: 6.6 },
    dactyl: { r: 0.75, length: 5.6, close: -0.1 },
  },
};
for (const side of ['p', 's'])
  directorate.claw(
    root,
    { steel: violet, black: red },
    { side, name: `claw_${side}`, ...directorate.clawReach(side, CLAWS[side]), cut }
  );

// The limb ranks: four a side, a pair to each of plates 1 to 4. `limbs`
// takes a limb's centre and asks the flank half a length back along the
// fold, so each centre is set that far ahead of its plate's widest station.
const LIMB = { length: 8.4, fold: 0.5 };
directorate.limbs(root, violet, {
  xs: [1, 2, 3, 4].map((i) => SEGMENTS[i][0] + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -0.8,
  rim,
  sink: 0.8,
  r: [1.0, 0.6],
  ...LIMB,
  cut,
});

// "Visible torpedo hardpoints": a rank of darts on each shoulder, six to
// port and four to starboard, grouped by plate (the header). A dart runs
// from its tail, let `sink` into the crown, to its nose, `up` off the
// shell and canted `cant` outboard, with a socket under the tail.
const DART = { length: 5.2, up: 0.6, cant: 0.22, z: 3.4, sink: 0.3 };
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
  { dart: red, socket: chitin },
  {
    cut,
    radii: [0.3, 0.8],
    length: DART.length,
    socket: { size: [1.6, 0.7, 1.2] },
    darts: [
      ...[12.6, 10, 7.4, 2.6, 0, -2.6].map((x, k) => dart('p', k, x)),
      ...[11.4, 8.6, 1.4, -1.4].map((x, k) => dart('s', k, x)),
    ],
  }
);

// The keel: a spar 46 m long under the plates, 3 m deep forward and 2 aft,
// pressed to 0.8 of that across (`keel`'s default).
directorate.keel(root, chitin, { x: -3, y: -2.5, radii: [1.5, 1.0], length: 46, cut });

// Five dorsal spines, one a plate from the head aft, `[plate, z, length]`:
// alternating sides from port, 1.6 m ahead of the plate's centre, leaned
// half a radian aft and a little outboard, each in the other plate colour.
directorate.spineRank(root, {
  name: 'dorsal_spine',
  on: PLATES,
  spines: [
    [0, -1.5, 3.2],
    [1, 1.8, 4.0],
    [2, -1.7, 3.6],
    [3, 1.5, 3.0],
    [4, -1.2, 2.6],
  ].map(([i, z, length]) => {
    const x = SEGMENTS[i][0] + 1.6;
    const skin = i % 2 ? violet : chitin;
    return [i, skin, 0.8, length, [x, crown(x, z), z], [-0.48, 0.86, 0.18 * Math.sign(z)]];
  }),
});

// The tail: five blades fanned from one point under the last plate's
// lip, port to starboard, the middle one ending on the stern; and the
// spike over their root.
const FAN = -29.4;
directorate.tailFan(root, {
  at: [FAN, 0.2],
  blades: [
    { bearing: -0.68, length: 8.4, r: 1.6, skin: chitin },
    { bearing: -0.34, length: 9.8, r: 1.9, skin: violet },
    { bearing: 0, length: FAN - STERN, r: 2.2, skin: chitin },
    { bearing: 0.34, length: 9.8, r: 1.9, skin: violet },
    { bearing: 0.68, length: 8.4, r: 1.6, skin: chitin },
  ],
});
directorate.spineRank(root, {
  name: 'telson',
  on: ['tergite_5'],
  spines: [['spike', red, 0.5, 4.2, [-29, crown(-29, 0.2), 0.2], [-0.92, 0.38, 0]]],
});

// "Dim accent running lights along the hull line": five marks down the
// port line, three down the starboard and one on the last plate, each
// `[name, plate, metres ahead of the plate's centre, side]` at 0.74 of the
// half-beam, dropped onto the facet under it (`rest`). The two on the head
// stand clear of the antennae over it. The port marks ride ahead of their
// plates' centres and the starboard ones 3.25 and 3.3 m aft of theirs,
// midway between two port stations and clear of the lip behind: a
// starboard mark near a port one's station reads as a pair from above
// (`apart`).
const mark = (name, i, dx, side) => {
  const sgn = side === 'p' ? -1 : 1;
  const [x, , , sz] = SEGMENTS[i];
  return [name, x + dx, 6, sgn * 0.74 * sz];
};
directorate.photophores(root, photophore, {
  spots: [
    mark('photophore_p0', 0, -1.8, 'p'),
    mark('photophore_p1', 1, 1.6, 'p'),
    mark('photophore_p2', 2, 1.4, 'p'),
    mark('photophore_p3', 3, 1.2, 'p'),
    mark('photophore_p4', 4, 1.0, 'p'),
    mark('photophore_s0', 0, 3.0, 's'),
    mark('photophore_s1', 1, -3.25, 's'),
    mark('photophore_s2', 3, -3.3, 's'),
    ['photophore_tail', -25.2, 6, 1.1],
  ],
  size: 1.5,
  h: 0.3,
  depth: 0.9,
  rest: SHELL,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'corvette-directorate.glb');
