/**
 * The Precentor — the Directorate's ears on the move, 60 m (docs/units.md,
 * "The rung, and two hulls a navy"; the Precentor block of
 * docs/asset-prompts-3d.md Block 3, read with the Directorate FACTION
 * block and docs/factions.md "Silhouette law").
 *
 * "A hull that is only ears (SIG 12 idle; HYD 95, the cap; no weapon). Short
 * segmented body carrying a hydrophone array athwartships, so the plan is a
 * cross and the hull is broader than it is long amidships: ranks of spines
 * along the boom, the starboard rank one longer, a studded listening dome,
 * folded walking limbs. Nearly black: four photophores in a pattern that
 * repeats on neither side."
 *
 * Accent: the sixth hydrophone, `hydrophone_s5` — the outermost spine of the starboard rank, with no partner to port.
 *
 * A DRAFT (#2066, a hull of #2023's rollout), not the build. The block
 * above is the block as it stands: it names no reach, and the law owes one.
 * The owner takes each call in session and the block is amended to the law
 * before the build (#2053), so "WHAT THE BLOCK DOES NOT SAY" below is what
 * this draft proposes, not what was decided. The model before it (#638,
 * #907, #919) was the approved export's port: 64 units drawn for 60 m,
 * four plates 7.6 to 10.2 m across behind a rostrum 6 m across, and
 * a boom 2.4 m across with the hydrophones stood upright on it. The law's
 * measure read that boom as body, so the widest body beam was the array's
 * 37.25 m, a notch counted from 3.73 m and no join was that deep: mirror
 * 0.96, no waist, no reach, two limbs a side, no accent, and the
 * Consortium's Corvette the nearest plan at 0.69.
 *
 * Metre-true at 60 m along +X, drawn in metres with the hull axis at
 * y = 0: the two antennae's points are the bow at +30 and the telson's
 * base ring the stern at −30, 48.0 m across the boom's tips and 12.87 m
 * from the underside of the third seam to the dome spines' tips. 62 parts,
 * 2,486 triangles, five materials: `chitin_violet`, `trench_black`,
 * `chitin_red`, `weld_steel` and `biolight_crimson`, the five the model
 * before had. It had 58 parts and 2,124 triangles.
 *
 * WHAT IT IS, from the bow. Every figure is the part as cut, read off the
 * built file.
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`, a matched pair: two
 *   calls at one set of numbers (`antenna`). Each is a steel scape rooted
 *   in the head plate's shoulder at (+18.4, ±4.35), 1 m above the axis,
 *   4 m long, splayed 0.6 rad outboard and rising 0.6 m to an elbow at
 *   (+21.7, ±6.61); and a black whip from the elbow, 2.6 m at 0.1 rad
 *   outboard to a bend at (+24.29, ±6.87) and from the bend dead ahead and
 *   level to its point at +30, the bow. The head's nose is at +22.3, so
 *   each stands 7.7 m ahead of it, and the whips' axes are 13.74 m apart
 *   from the bends forward. Scape and whip are drawn on radii of 0.8 m and
 *   under.
 * - **A rostrum on the keel**, red: a five-sided point 6 m long and 1.45 m
 *   across from above at its base, which is 2.9 m inside the nose; its
 *   point is at +25.4, 3.1 m ahead of the nose and 4.6 m short of the bow.
 * - **Four tergites**, `tergite_0..3`, numbered from the stern, violet and
 *   red by turns: orbs 11.6, 13.5, 13.9 and 11.6 m long, 11.8, 14.5, 15.3
 *   and 12.8 m across and 6.8, 8.4, 8.8 and 7.4 m deep, from x = −22.85 to
 *   −11.28, −13.52 to −0.02, −2.42 to +11.47 and +9.65 to +21.22.
 * - **Four seams**, `tergite_seam_0..3`, black: an orb at 0.8 of each
 *   plate's half-length forward of its centre, 4.05 to 4.86 m long, 10.65,
 *   13.09, 13.79 and 11.52 m across and 7.34, 9.07, 9.50 and 7.99 m deep,
 *   so each stands 0.27 to 0.35 m proud of its plate above and below and
 *   0.6 to 0.8 m inside its beam a side. The head's seam is the nose, from
 *   +18.25 to +22.30.
 * - **The array**, on the third plate. `array_boom`, steel: one five-sided
 *   spar athwartships at x = +3.6, its axis 3.4 m above the hull's, 40.6 m
 *   long and 1.43 m across from above. `boom_tip_s` and `boom_tip_p`,
 *   black: a point 3.7 m long beyond each end, so the array spans 48.0 m.
 *   `array_boom_sleeve`, black: a drum 11 m long and 3.04 m across from
 *   above where the boom passes the shell, its top 4.69 m above the axis,
 *   0.3 m over the plate's crown.
 * - **The hydrophones**, red, `hydrophone_s0..5` and `hydrophone_p0..4`:
 *   six to starboard at z = 9.6, 11.7, 13.8, 15.9, 18.0 and 20.1 m and
 *   five to port at the first five of those stations. Each is a spine with
 *   its base on the boom's axis, laid 0.85 rad from upright toward the bow
 *   and 0.15 rad outboard of dead ahead, 5.5 m and 7 m long by turns from
 *   the inboard one: the short ones reach 4.16 m ahead of the boom's axis
 *   and 3.71 m above it, the long ones 5.27 m and 4.70 m. Each stands in a
 *   steel socket, `hydrophone_socket_*`, 1.3 m square and 1 m tall.
 * - **The listening dome**, `dome`, red: 9.64 m long and 9.70 m across,
 *   centred on the keel at x = +0.6, 3 m abaft the boom, across the join
 *   of the second and third plates, its top 7.40 m above the axis; six
 *   black five-sided spines round it, their tips 8.12 m above the axis,
 *   the top of the hull. `dome_aft`, violet: 4.56 m by 4.68 m, centred
 *   4 m to port of the keel at x = −9.7, its top 4.66 m above the axis.
 * - **Four dorsal spines**, `dorsal_spine_0..3`, black, five-sided and
 *   raked 0.35 rad forward, one a plate, 4.2, 4.7, 5.2 and 5.6 m long from
 *   the stern, 1.8 m to port and 2.4 m to starboard of the keel by turns.
 * - **Three limbs a side**, `limb_s0..2` and `limb_p0..2`, steel, paired
 *   across the keel and numbered from the stern, one pair on each plate
 *   but the boom's (`limbs`): rooted at x = −15.5, −6.0 and +12.8. Each is
 *   a five-sided spar 7 m long on radii of 0.66 to 0.47 m, its axis 1.3 m
 *   under the hull's, laid athwartships and swept 0.4 rad forward; the
 *   tips are 11.25, 12.91 and 11.24 m off the keel.
 * - **The telson**, `telson`, violet: a five-sided cone, its base ring the
 *   stern at −30, 4.18 m across from above, its apex 9 m forward inside
 *   the last plate; 7.15 m of it stands astern of that plate.
 * - **Four photophore marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs precentor` read the baked
 * map on 7 December 2026: mirror 0.96 (0.964); fill 0.25; five waists of
 * 23, 26, 15, 25 and 17 %, stern to bow, at x = −13.5, −2.5, +9.0, +12.0
 * and +18.5; forked reach 13 % (12.5), the map forked from x = +22.5 to
 * the bow; four limbs a side; nearest plan the Directorate's Chorister at
 * 0.70 (0.695), then the Acolyte (0.666), and the first plan of another
 * navy the Consortium's Cruiser at 0.63 (0.632), then its Verger (0.626).
 * What the measure asks of the shape, which a later edit can break without
 * any part looking wrong:
 *
 * - **A part 1.8 m across or more (3 % of the length) is read as body.**
 *   The boom is 1.43 m, a socket 1.3 m, a spine 1.1 m at its root, a limb
 *   1.3 m, a scape 1.5 m and the rostrum under 1 m where it leaves the
 *   nose. So each arm of the array reads as one limb 15.75 m clear with
 *   its rank on it, and the body is the four plates. The model before's
 *   boom was 2.44 m: body, and no join counted against a 37 m beam. A
 *   draft with that boom on this body read no waist.
 * - **A notch counts from a tenth of the widest body beam**, 16.25 m on
 *   the map: 1.63 m. The three joins read 2.75 m deep at x = −13.5, 4.0 m
 *   at −2.5 and 3.5 m at +12.0. The fourth, 2.0 m at +9.0, is the same
 *   forward join read aft of its seam's widest beam, and the fifth, 2.25 m
 *   at +18.5, is where the head plate meets its nose seam. The band rests
 *   on the three joins.
 * - **The reach is counted ahead of the body's nose**, +22.5 on the map,
 *   and reads 7.5 m against the band's 6.
 * - **A limb counts at 4 m clear.** The six read 5.6 to 5.8 m at the two
 *   after pairs and 4.7 m at the fore pair; each arm of the array is the
 *   fourth piece a side.
 * - **The nearest plan is a Directorate hull by 0.063**, and that lead is
 *   the body's beam. Drafts on this plan baked with the widest plate
 *   10.2, 14.5 and 16.5 m across read a lead of 0.030, 0.027 and 0.093;
 *   the first is the model before's beam, and its nearest plan was the
 *   Directorate's Cruiser, itself outside its bands, 0.044 over the
 *   Corvette, the nearest Directorate hull inside them.
 * - **The hull stays X-long by 12 m**: 60 m against the array's 48. The
 *   bake yaws a model whose Z footprint is the longer.
 *
 * WHAT THE BLOCK DOES NOT SAY — proposed here, for the owner to take:
 *
 * - **The boom is slim and the rank is laid over.** Under 1.8 m across, so
 *   the measure reads the array as a limb a side and the plates as the
 *   body; and the spines laid toward the bow, so the rank is a comb in the
 *   plan, as the Verger's antenna carries it (`antenna` `comb`).
 * - **A reach, by two bare antennae**, a matched pair off the head's
 *   shoulders, and a slender rostrum between them.
 * - **A beamier body**: plates 11.8 to 15.3 m across where the model
 *   before's were 7.6 to 10.2 m, and 0.56 as tall as they are wide.
 * - **A longer array**: 48.0 m across the tips for 41.25 m, so each arm
 *   stands 16.3 m clear of the wider shell where it stood 15.5 m.
 * - **Three limb pairs, none on the boom's plate.** The model before had
 *   three, the middle one under the boom.
 * - **The accent is the sixth hydrophone**, as the block's own sentence
 *   has it.
 *
 * THE LIGHT. The resting band is 0–15, "nearly black", and the block's
 * four photophores: pads 1.1 m square and 0.4 m thick, the size they
 * were, each dropped from its station onto the plate under it, its
 * underside on the facet and tilted with it (`photophores` `rest`, #907).
 * They lie at (+14.5, +3.4) on the head plate, (+8.1, −5.4) on the third,
 * (−4.7, −5.2) on the second and (−16.0, +2.4) on the last: two a side,
 * the nearest pair across the keel 6.4 m apart along the hull. The light
 * audit (`lightAudit`, printed by `exportGlb`) reads 4.6 m² facing up,
 * none hidden and none floating. The bake at E(12) = 1.06 read raw
 * E = 5.29 and dimmed it ×0.201 (`tools/hull-maps/models.mjs`, sig 12);
 * the model before read 6.22 and ×0.170, baked the same day. No lamp was
 * retuned.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `limb_p*`, `hydrophone_p*`
 * and `boom_tip_p` are at −z, and so are `dome_aft`, the first and third
 * dorsal spines and the second and third photophores.
 *
 * `arrayBoom`'s `lay`, `socket`, `sleeve` and two-radius `hr` were written
 * for this draft (directorate.mjs); every other builder is the older
 * hulls' own.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 60;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The four tergites, stern first: `[x, half-length, half-height, half-beam]`,
 * the scales the orbs are drawn at; a fifteen-by-seven orb is cut a few
 * percent under its scale. Height is 0.56 of the beam: a low carapace under
 * a wide array. The third plate is the widest and carries the boom. The stations
 * and beams are what the measure's waists, reach and nearest plan rest on
 * (the header, "THE PLAN").
 */
const SEGMENTS = [
  [-17, 6, 3.4, 6.1],
  [-6.7, 7, 4.2, 7.5],
  [4.6, 7.2, 4.4, 7.9],
  [15.5, 6, 3.7, 6.6],
];
const [TAIL, AFT, MID, HEAD] = SEGMENTS.map(([x]) => x);

/** The Precentor's seam: a rib 1.08 of its plate's height, a little proud of it above and below. */
const SEAM = { at: 0.8, size: [0.35, 1.08, 0.9] };
/** The head's seam is the nose: its forward end, where the body stops. */
const NOSE = HEAD + (SEAM.at + SEAM.size[0]) * SEGMENTS[3][1];

/** Where the shell is at `(x, z)`, seams included, and its flank at `(x, y)`. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, SEAM);
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, SEAM);

const violet = directorate.ink.chitinViolet();
const red = directorate.ink.chitinRed();
const black = directorate.ink.trenchBlack();
const steel = directorate.ink.weldSteel();
const crimson = directorate.ink.biolightCrimson();

const root = new THREE.Group();
root.name = 'directorate_precentor';

// The body: four overlapping plates with the hull's own seam each, violet
// and red by turns from the stern. The rostrum is slender, under 1.8 m
// across (3 % of the length) where it leaves the nose, or the measure reads
// it as body and the reach as unforked. The telson's base ring is the stern.
directorate.tergites(root, { violet, red, black }, { segments: SEGMENTS, seam: SEAM, cut });
directorate.rostrum(root, red, { tip: NOSE + 3, r: 0.8, length: 6, cut });
directorate.telson(root, { violet, black }, { tip: STERN, r: 2.2, length: 9, cut });

// The hydrophone array, and the hull's argument: a boom athwartships over
// the widest plate, six hydrophones to starboard against five to port, each
// laid over toward the bow so the rank is a comb in the plan. Boom, sockets
// and spine roots are each under 1.8 m across from above, so the measure
// reads each arm as a limb and the four plates as the body (the header).
// `arrayBoom` refuses matched ranks.
const BOOM = { x: MID - 1, y: 3.4 };
directorate.arrayBoom(root, { steel, black, red }, {
  ...BOOM,
  r: 0.75,
  halfSpan: 20.3,
  tip: 3.7,
  sleeveR: 1.6,
  sleeve: 11,
  starboard: 6,
  port: 5,
  z0: 9.6,
  pitch: 2.1,
  lengths: [5.5, 7],
  hr: [0.55, 0.12],
  lay: { rake: 0.85, splay: 0.15 },
  socket: { size: [1.3, 1, 1.3], lift: 0.55 },
  cut,
});

// The listening dome abaft the boom, across the join of the second and
// third plates, studded with six five-sided spines; and the smaller violet
// dome behind it, off the centreline to port.
directorate.listeningDome(root, { red, violet, black }, {
  x: MID - 4,
  y: 3.4,
  r: 5,
  ry: 4,
  studs: { radius: 3, lift: 3.4, length: 3, r: 0.47 },
  aft: { x: AFT - 3, y: crown(AFT - 3, -4) - 0.4, z: -4, r: 2.4, ry: 2 },
  cut,
});

// Four dorsal spines, one a plate, lengthening toward the bow and
// alternating sides, raked 0.35 forward and cut five-sided, each with its
// base 0.8 m into the shell. `dorsalSpines` refuses a mirrored pair.
const spine = (x, z, length) => [x, crown(x, z) + length / 2 - 0.8, z, length];
directorate.dorsalSpines(root, black, {
  spines: [
    spine(TAIL + 1.5, -1.8, 4.2),
    spine(AFT - 1, 2.4, 4.7),
    spine(MID + 4, -1.8, 5.2),
    spine(HEAD + 1, 2.4, 5.6),
  ],
  r: 0.65,
  rake: -0.35,
});

// The walking limbs, folded: three matched pairs, one on each plate but the
// boom's, a tapered spar swept 0.4 rad forward. `limbs` takes a limb's
// centre and asks the flank half a length back along the fold, so each
// centre is set that far ahead of its root.
const LIMB = { length: 7, fold: 0.4 };
const LIMB_ROOTS = [TAIL + 1.5, AFT + 0.7, HEAD - 2.7];
directorate.limbs(root, steel, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -1.3,
  rim,
  sink: 0.8,
  r: [0.66, 0.47],
  ...LIMB,
  cut,
});

// The reach: two bare antennae, a matched pair, one off each shoulder of
// the head plate, each whip's point on the bow.
for (const side of ['s', 'p'])
  directorate.antenna(root, { scape: steel, whip: black }, {
    side,
    shoulder: [HEAD + 2.9, 1, 4.35],
    scape: { r: [0.8, 0.72], length: 4, splay: 0.6, rise: 0.6 },
    whip: { r: [0.72, 0.62, 0.3], length: 2.6, splay: 0.1, to: BOW },
  });

// "Nearly black": four photophores, the whole light of a hull that idles
// at SIG 12, each dropped onto the plate under it and none answering
// another across the keel.
directorate.photophores(root, crimson, {
  spots: [
    ['photophore_0', HEAD - 1, 0, 3.4],
    ['photophore_1', AFT + 2, 0, -5.2],
    ['photophore_2', TAIL + 1, 0, 2.4],
    ['photophore_3', MID + 3.5, 0, -5.4],
  ].map(([name, x, , z]) => [name, x, crown(x, z) + 1, z]),
  rest: SEGMENTS.flatMap((_, i) => [`tergite_${i}`, `tergite_seam_${i}`]),
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'precentor-directorate.glb');
