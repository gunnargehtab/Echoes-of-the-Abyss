/**
 * The Precentor — the Directorate's ears on the move, 60 m (docs/units.md,
 * "The rung, and two hulls a navy"; the Precentor block of
 * docs/asset-prompts-3d.md Block 3, read with the Directorate FACTION
 * block and docs/factions.md "Silhouette law").
 *
 * "The ears on the move, 60 m — a hull that is only ears (SIG 12 idle; HYD
 * 95, the cap; no weapon). Short segmented body carrying a hydrophone
 * array athwartships, so the plan is a cross and the hull is broader than
 * it is long amidships. Four overlapping plates, the third from the stern
 * the widest, with a waist at each of the three joins between them and a
 * fourth where the head plate meets its nose collar. The array is one slim
 * boom across the widest plate, far slimmer than any plate and standing
 * well clear of the shell either side, so each arm reads as a limb and the
 * plates as the body: ranks of spines along the boom, each spine laid over
 * toward the bow so the rank is a comb from above, the starboard rank one
 * longer. A bare antenna reaches ahead of the head off each shoulder of
 * the head plate, one either side of a pin of a rostrum on the keel, the
 * two a matched pair with open water between them. A studded listening
 * dome on the back, centred abaft the boom and narrower than the waist it
 * lies across. Folded walking limbs, three a side, paired across the keel,
 * one pair to each plate but the boom's, swept forward and standing clear
 * of the shell, so with the array's arm a rank of four stands down each
 * flank. A telson astern. Nearly black: four photophores in a pattern that
 * repeats on neither side."
 *
 * Accent: the sixth hydrophone, `hydrophone_s5` — the outermost spine of the starboard rank, with no partner to port.
 *
 * Redrawn (#2066, a hull of #2023's rollout). The model before it was the
 * approved export's port (#638), with its marks seated in #907 and its
 * rings re-cut in #919: 64 units drawn for 60 m under a root scale, four
 * plates 7.6 to 10.2 m across behind a rostrum 5.8 m across whose point
 * was the bow, and a boom 2.3 m across from above with eleven hydrophones
 * stood up on it, 41.25 m over its tips. The law's measure read that
 * boom as body, so the widest body beam was 37.25 m, a notch counted from
 * 3.73 m and the deepest join was 2.25 m: mirror 0.96, no waist, no reach,
 * two limbs a side, no accent named, and the Consortium's Corvette the
 * nearest plan at 0.69. The block named no reach. It was amended to the
 * law first (#2053) and this file answers the amended block. The owner
 * took each call in session, and "WHAT THE BLOCK DOES NOT SAY" lists what
 * was decided here.
 *
 * Metre-true at 60 m along +X, drawn in metres with the hull axis at
 * y = 0: the two antennae's points are the bow at +30 and the telson's
 * base ring the stern at −30, 48.0 m across the boom's tips and 12.87 m
 * from the underside of the third plate's seam to the dome spines' tips.
 * 62 parts, 2,486 triangles, five materials: `chitin_violet`,
 * `trench_black`, `chitin_red`, `weld_steel` and `biolight_crimson`, the
 * five the model before had. It had 58 parts and 2,124 triangles.
 *
 * WHAT IT IS, from the bow. Every figure is the part as cut, read off the
 * built file; a five-sided ring is a little under the radius it is drawn
 * on. Plates and seams are numbered from the stern.
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`, a matched pair: two
 *   calls at one set of numbers (`antenna`). Each is a steel scape,
 *   `_scape`, rooted in the head plate's shoulder at (+18.4, ±4.35), 1 m
 *   above the axis, running 4 m in plan at 0.6 rad outboard of dead ahead
 *   and rising 0.6 m to an elbow at (+21.70, ±6.61); and a black whip from
 *   the elbow, 2.6 m at 0.1 rad outboard to a bend at (+24.29, ±6.87) and
 *   from the bend dead ahead and level, 1.6 m above the axis, to its point
 *   at +30, the bow. The nose is at +22.30, so each point stands 7.7 m
 *   ahead of it, and the two whips' axes are 13.74 m apart from the bends
 *   forward. Scape and whip are five-sided runs drawn on radii of 0.8 m
 *   at the shoulder down to 0.3 m at the point: from above the scape is
 *   1.46 m thick and the whip 1.34 m at the elbow. Each scape meets the
 *   head plate and its seam, and each whip its scape alone
 *   (`contacts.mjs`).
 * - **A rostrum on the keel**, `rostrum`, red: a five-sided point 6 m long
 *   from x = +19.40 to +25.40, 1.45 m across from above at its base, which
 *   is 2.9 m inside the nose, and 0.75 m across where it leaves the nose.
 *   Its point is 3.1 m ahead of the nose and 4.6 m short of the bow.
 * - **Four tergites**, `tergite_0..3`, violet and red by turns: orbs
 *   11.57, 13.50, 13.89 and 11.57 m long, 11.83, 14.54, 15.32 and 12.80 m
 *   across and 6.8, 8.4, 8.8 and 7.4 m deep, from x = −22.85 to −11.28,
 *   −13.52 to −0.02, −2.42 to +11.47 and +9.65 to +21.22. The second,
 *   third and fourth lie 2.24, 2.40 and 1.82 m over the plate astern.
 * - **Four seams**, `tergite_seam_0..3`, black: an orb centred 0.8 of its
 *   plate's half-length forward of the plate's centre, from x = −14.25 to
 *   −10.20, −3.49 to +1.24, +7.90 to +12.76 and +18.25 to +22.30; 10.65,
 *   13.09, 13.79 and 11.52 m across and 7.34, 9.07, 9.50 and 7.99 m deep.
 *   So each is 0.27 to 0.35 m taller than its plate above and below, a
 *   rib, and 0.59 to 0.77 m inside its plate's beam a side. The head
 *   plate's seam is the block's nose collar and its foremost point,
 *   +22.30, is the nose.
 * - **The array**, on the third plate. `array_boom`, steel: one five-sided
 *   spar athwartships at x = +3.6, 1 m abaft the station that plate is
 *   drawn about, its axis 3.4 m above the hull's, 40.6 m long and 1.43 m
 *   across from above. `boom_tip_s` and `boom_tip_p`, black: a five-sided
 *   point 3.7 m long beyond each end, so the array spans 48.0 m and each
 *   arm ends 16.34 m outboard of the plate's widest beam.
 *   `array_boom_sleeve`, black: a five-sided drum 11 m long across the
 *   keel and 3.04 m along it, its top 4.69 m above the axis, 0.29 m over
 *   the plate's crown.
 * - **The hydrophones**, red, `hydrophone_s0..5` and `hydrophone_p0..4`:
 *   six to starboard at z = 9.6, 11.7, 13.8, 15.9, 18.0 and 20.1 m and
 *   five to port at the first five of those stations. Each is a
 *   five-sided spine drawn on a radius of 0.55 m at its root and 0.12 m at
 *   its tip, its base on the boom's axis, laid 0.85 rad from upright
 *   toward the bow and 0.15 rad outboard of dead ahead, 5.5 m and 7 m
 *   long by turns from the inboard one. To starboard the short ones reach
 *   4.16 m ahead of the boom's axis and 3.71 m above it and the long ones
 *   5.27 m and 4.70 m; to port each reaches as far ahead and stands a
 *   centimetre higher, since the five-sided section is turned alike
 *   either side and not mirrored.
 *   Each stands in a steel socket, `hydrophone_socket_*`, 1.3 m square and
 *   1 m tall, its underside 0.05 m over the boom's axis. The sixth
 *   starboard socket overhangs the boom's end by 0.45 m, onto the root of
 *   the tip; to port the boom runs 1.65 m bare from the fifth socket to
 *   its end.
 * - **The listening dome**, `dome`, red: 9.64 m long and 9.70 m across,
 *   centred on the keel at x = +0.6, 3 m abaft the boom's axis, from
 *   x = −4.27 to +5.37, its top 7.40 m above the axis. It lies across the
 *   join of the second and third plates, and the boom passes through its
 *   forward end. Six black five-sided spines stand round it,
 *   `dome_spine_0..5`, their tips 8.12 m above the axis, the top of the
 *   hull by a centimetre over the long port hydrophones. `dome_aft`,
 *   violet: 4.56 m by 4.68 m, on the second plate where it meets the
 *   first plate's seam, centred 4 m to port of the keel at x = −9.7, its
 *   top 4.66 m above the axis.
 * - **Four dorsal spines**, `dorsal_spine_0..3`, black, five-sided and
 *   raked 0.35 rad forward, one a plate: 4.2, 4.7, 5.2 and 5.6 m long,
 *   centred at x = −15.5, −7.7, +8.6 and +16.5, 1.8 m to port and 2.4 m to
 *   starboard of the keel by turns, their tips 6.41, 7.69, 7.76 and 8.02 m
 *   above the axis. Each meets its own plate and nothing else.
 * - **Three limbs a side**, `limb_s0..2` and `limb_p0..2`, steel, paired
 *   across the keel, one pair on each plate but the third (`limbs`):
 *   rooted at x = −15.5, −6.0 and +12.8. Each is a five-sided spar 7 m
 *   long drawn on radii of 0.66 m at the root and 0.47 m at the tip, its
 *   axis 1.3 m under the hull's, laid athwartships and swept 0.4 rad
 *   forward. The tips are 11.25, 12.91 and 11.24 m off the keel, 5.34,
 *   5.64 and 4.84 m outboard of their plates' widest beams. Each meets
 *   its own plate and nothing else.
 * - **The telson**, `telson`, violet: a seven-sided cone 9 m long, its
 *   base ring the stern at −30, 4.18 m across from above, its apex at −21,
 *   1.85 m inside the first plate; 7.15 m of it stands astern of that
 *   plate.
 * - **Four photophores**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs` read the baked map on
 * 7 December 2026: mirror 0.96 (0.9642); fill 0.25 (0.2456); five waists
 * of 23, 26, 15, 25 and 17 %, stern to bow, at x = −13.4, −2.4, +9.1,
 * +12.1 and +18.6; forked reach 13 % (12.5), the map forked from
 * x = +22.5 to the bow; four limbs a side, the array's arm 15.75 m clear
 * either side and the three folded limbs, from the stern, 5.71, 5.81 and
 * 4.67 m to port and 5.62, 5.81 and 4.74 m to starboard; nearest plan
 * the Directorate's Chorister at 0.70 (0.6954), then the Acolyte
 * (0.6665), and the first plan of another navy the Consortium's Cruiser
 * at 0.63 (0.6319), then its dormant Verger (0.6262). What the measure
 * asks of the shape, which a later edit can break without any part
 * looking wrong:
 *
 * - **A part 1.8 m across or more (3 % of the length) is read as body.**
 *   The boom is 1.43 m across from above, a socket 1.3 m, a spine 1.03 m at
 *   its root, a limb 1.26 m at its root, an antenna 1.46 m at most and the
 *   rostrum 0.75 m where it leaves the nose. So each arm of the array reads
 *   as one limb, 15.75 m clear with its rank on it, and the body is the
 *   four plates. The model before's boom read as body, and no join counted
 *   against a 37.25 m beam.
 * - **Four plates have three joins, and the measure reads five notches.**
 *   A notch counts from a tenth of the widest body beam, 16.25 m on the
 *   map at the boom's station: 1.63 m. The joins read 2.75 m deep at
 *   x = −13.4, 4.0 m at −2.4 and 3.5 m at +12.1. The fourth notch, 2.0 m
 *   at +9.1, is the forward join read a second time: the third plate
 *   drawing in abaft its own seam, which is 13.75 m across on the map at
 *   +10.4. The fifth, 2.25 m at +18.6, is the head plate against
 *   its nose collar, which reads 13.25 m across at +20.6 with the scapes
 *   rooted in it. The band rests on the three joins.
 * - **The reach is counted ahead of the body's nose**, which the measure
 *   reads at +22.5, and reads 7.5 m against the band's 6. Each antenna
 *   reads as one piece whose centre is ahead of that nose, so it is reach
 *   and not rank.
 * - **A limb counts at 4 m clear.** The fore pair reads 4.67 and 4.74 m,
 *   the nearest of the eight to the line.
 * - **The nearest plan is a Directorate hull by 0.0635**, 0.6954 against
 *   0.6319, and that lead is the body's beam (below).
 * - **The hull stays X-long by 12 m**: 60 m against the array's 48. The
 *   bake yaws a model whose Z footprint is the longer, so a longer array
 *   or a shorter hull turns this one a quarter turn on every map. Intake
 *   read it X-long, with no yaw and a rescale of 1.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **Whose point is the bow**: the antennae's, both of them, at +30. The
 *   rostrum ends 4.6 m short of it.
 * - **How wide the body is**: 15.32 m at the third plate, half a metre
 *   over the Chorister's 14.80, and each plate 0.56 as tall as it is wide
 *   as drawn. The
 *   draft pass baked this plan with the widest plate 10.2, 14.5 and 16.5 m
 *   across and read leads of 0.030, 0.027 and 0.093 over the first plan of
 *   another navy. The first is the model before's beam, and its nearest
 *   plan was the Directorate's Cruiser, which is outside its own bands.
 *   Those builds were not baked again for this header.
 * - **How slim the boom is, and how the rank lies**: the numbers above.
 *   The draft pass baked the rank upright on this boom, which read the
 *   same bands, and a boom drawn on a radius of 1.22 m, the model
 *   before's, which read no waist and three limbs a side. Not baked again
 *   either.
 * - **How long the array is**: 48.0 m over the tips where the model before
 *   was 41.25 m, so each arm ends 16.34 m outboard of a wider plate where
 *   it ended 15.5 m.
 * - **What the boom wears**: a socket under every spine, a point on each
 *   end and a sleeve where it passes the shell, the model before's three,
 *   re-sized.
 * - **Where the reach came from.** The plates run 45.15 m, from −22.85 to
 *   the nose at +22.30, where the model before's ran 45.19 m. Ahead of
 *   the nose it had 9.05 m of rostrum and this has 7.7 m of antennae about
 *   3.1 m of rostrum; astern of the first plate its telson stood 5.77 m
 *   and this one's stands 7.15 m.
 * - **The rostrum is a pin**: five-sided on a radius of 0.8 m and 6 m
 *   long, where the model before drew a nine-sided cone 5.8 m across and
 *   11.25 m long.
 * - **Which plates carry limbs.** The model before's three pairs stood at
 *   one beam, the forward two either side of its boom, and the measure
 *   read the middle pair 2.75 m clear. The draft pass baked two pairs on
 *   this plan, which read three limbs a side with nothing spare. Not baked
 *   again.
 * - **Where the dome is, and its size**: across the after join of the
 *   boom's plate, 9.70 m across where that join reads 11.25 m on the map,
 *   so the waist shows 0.78 m a side of it. The model before's was 10.0 m
 *   across, centred 2.9 m abaft its boom.
 * - **A second dome and four dorsal spines**, which the model before had
 *   too: the block names neither.
 * - **Where the photophores lie**, below: one on each plate.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The test";
 * docs/screenshots/issue-2066/precentor-floor-test.png), the baked map
 * averaged eight pixels to one is 30 by 25, the grid begun at the map's
 * stern edge and centred across its beam; a grid begun elsewhere moves
 * every ink figure here. The plates are five rows solid
 * about the keel and a part-inked row either side. Each arm of the boom is
 * one column of seven pixels outboard of those at 0.59 to 0.70 of a pixel's
 * ink, with a fainter one at its tip, 0.42 to port and 0.39 to starboard.
 * The rank is the column ahead of it, 0.45 to 0.52 over six pixels to port
 * and 0.34 to 0.52 over seven to starboard, and a third of 0.05 to 0.31.
 * Each antenna is four pixels ahead of the nose with its ink in two rows:
 * 0.17 to 0.47 in the inner and 0.11 to 0.25 in the outer. Five rows of
 * water lie between the two in the last two columns, and the rostrum is
 * 0.39 and 0.06 on the keel in the two before them. The accent does not
 * read there, and the owner took it knowing that: the starboard rank's
 * seventh pixel carries 0.50 where its mirror to port carries 0.13.
 *
 * THE LIGHT. The resting band is 0–15, "nearly black" (SIG 12,
 * `tools/hull-maps/models.mjs`), and the block's four photophores: pads
 * 1.1 m square and 0.4 m thick, where the model before's root scale made
 * the same typed numbers 1.03 m and 0.375 m, each dropped from its station
 * onto the plate under it, its underside on the facet and tilted with it
 * (`photophores` `rest`, #907). The stations are (+14.5, +3.4) on
 * the fourth plate for `photophore_0`, (−4.7, −5.2) on the second for
 * `photophore_1`, (−16.0, +2.4) on the first for `photophore_2` and
 * (+8.1, −5.4) on the third for `photophore_3`: one a plate, two a side,
 * and the nearest two on opposite sides, `_0` and `_3`, are 6.4 m apart
 * along the hull.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 4.6 m²
 * facing up, none hidden and none floating: 1.00, 1.31, 1.00 and 1.25 m²
 * for `photophore_0..3`. The bake at E(12) = 1.06 read raw E = 5.29 and
 * dimmed it ×0.201, and intake read 5.08 at its 2 px/m. The model before
 * read 6.22, ×0.170 and 6.13, baked the same day on the same machine, on
 * 5.0 m² over its four pads. The lamps' material is the one it was. E is
 * per pixel of plan, and the plan covers 11,630 pixels of the map where
 * it covered 8,507.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `limb_p*`, `hydrophone_p*`,
 * `hydrophone_socket_p*` and `boom_tip_p` are at −z, and so are
 * `dome_aft`, `dorsal_spine_0`, `dorsal_spine_2`, `photophore_1` and
 * `photophore_3`. The longer rank has been the starboard one in the block
 * since #650.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the four plates, their seams
 * and the dome fifteen round and seven down; the aft dome seven by four;
 * the telson seven; the rostrum, the boom, its sleeve and tips, every
 * hydrophone, limb and spine five. `node tools/hull-models/facets.mjs
 * directorate --parts` names no ring of this hull, and its unlit panels
 * read a median edge of 1.55 m over 58, inside the navy's 1 to 3 m. The
 * hull carries 53 rings, as the model before did.
 *
 * `arrayBoom` learnt `lay`, `socket`, `sleeve` and a two-radius `hr` for
 * this redraw (directorate.mjs); every other builder is as the hulls before
 * it left it. */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 60;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The four tergites, stern first: `[x, half-length, half-height, half-beam]`,
 * the scales the orbs are drawn at, which are not their boxes: a
 * fifteen-by-seven orb is cut to 0.964 of its scale along the hull and
 * 0.970 across it, and to its full height. Height is 0.56 of the beam: a
 * low carapace under a wide array. The third plate is the widest and
 * carries the boom. The stations and beams are what the measure's waists,
 * reach and nearest plan rest on (the header, "THE PLAN").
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
// `arrayBoom` refuses matched ranks, so the accent cannot be lost to a tidy
// edit.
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

// The listening dome, centred 3 m abaft the boom's axis and across the join
// of the second and third plates, studded with six five-sided spines; and
// the smaller violet dome on the second plate, off the centreline to port.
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
// alternating sides, raked 0.35 forward and cut five-sided, each set 0.8 m
// lower than a spine stood on the crown at its station, so its base is in
// the shell. `dorsalSpines` refuses a mirrored pair.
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
