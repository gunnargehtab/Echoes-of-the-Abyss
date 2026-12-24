/**
 * The Precentor — the Directorate's ears on the move, 60 m (docs/units.md,
 * "The rung, and two hulls a navy"; the Precentor block of
 * docs/asset-prompts-3d.md Block 3, read with the Directorate FACTION
 * block and docs/factions.md "Silhouette law").
 *
 * "The ears on the move, 60 m — a hull that is only ears (SIG 12 idle; HYD
 * 95, the cap; no weapon). Short segmented body carrying a hydrophone
 * array athwartships, so the plan is a cross and the hull is broader than
 * it is long amidships. Four lapped plates, the third from the stern the
 * widest and the longest, each coming out narrow from under the plate
 * ahead and flaring to a pale lip that stands over the plate astern, its
 * after corners drawn out to points, with a waist at each of the three
 * joins between them; the last plate the smallest, so the stern ends in
 * its two points and the telson between them. The array is one slim boom
 * across the widest plate, far slimmer than any plate and standing well
 * clear of the shell either side, so each arm reads as a limb and the
 * plates as the body: ranks of spines along the boom, each spine laid
 * over toward the bow so the rank is a comb from above, the starboard
 * rank one longer. A bare antenna reaches ahead of the head off each
 * shoulder of the head plate, one either side of a pin of a rostrum on
 * the keel, the two a matched pair with open water between them. A
 * studded listening dome bedded in the widest plate's open back, abaft
 * the boom and clear of both joins. Folded walking limbs, three a side,
 * paired across the keel, one pair to each plate but the boom's, swept
 * forward and standing clear of the shell, so with the array's arm a rank
 * stands down each flank. A telson astern. Nearly black: four photophores
 * in a pattern that repeats on neither side."
 *
 * Accent: the sixth hydrophone, `hydrophone_s5` — the outermost spine of the starboard rank, with no partner to port.
 *
 * Redrawn in lapped plates (#2270, a hull of #2248's second step; the
 * plate is `lappedShell`, factions/directorate.mjs, which the Thurible
 * wore first, #2268). The model before it was four orbs with a rib across
 * each join and a nose collar ahead of the head (#2066), and its dome lay
 * across the join of the second and third plates, which left that join's
 * pale line as two scraps beside it. The block was amended to the plate
 * first, and this file answers the amended block. What a player knew the
 * hull by is kept: the boom and its comb, to the metre; the studded dome
 * abaft it, standing 2.7 m out of the back; the small dome to port; the
 * two antennae; three limbs a side.
 * "WHAT MOVED" lists the rest.
 *
 * Metre-true at 60 m along +X, drawn in metres with the plates' rims on
 * y = 0: the two antennae's points are the bow at +30 and the telson's
 * base ring the stern at −30, 48.0 m across the boom's tips and 12.45 m
 * from the third plate's underside to the tip of its dorsal spine.
 * 74 parts, 2,290 triangles, five materials: the navy's `shell_violet`,
 * `shell_black`, `horn_pale` and `weld_steel` (`hullSkins`, #2248), and
 * `biolight_crimson`. The model before was 74 parts and 3,302 triangles.
 *
 * WHAT IT IS, from the bow. Every figure is read off the built file.
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`, a matched pair
 *   (`antenna`). Each is a black scape rooted in the head plate at (+16.6,
 *   ±3.7), 0.6 m above the rims, 5.6 m long, splayed 0.55 rad outboard
 *   and rising 1 m to an elbow at (+21.4, ±6.6); and a black whip from
 *   the elbow, 2.6 m at 0.1 rad outboard and then dead ahead and level to
 *   its point at +30.0, the bow. The head's nose is at +22.4, so each
 *   stands 7.6 m ahead of it. The radii are the model before's, every run
 *   under 1.8 m across from above.
 * - **A rostrum on the keel**, black: a five-sided pin 6 m long from
 *   x = +19.4 to +25.4, its base 3 m inside the head's nose.
 * - **Four lapped plates**, `tergite_3..0`, the head first, black and
 *   violet by turns. The head runs from a rounded nose at +22.4 to its
 *   lip at +10.5 on the keel, 13.0 m across and 4.2 m tall there. The
 *   third plate comes out from under it at +12.5 and runs to −4.0, 17.2 m
 *   across and 5.3 m tall: the widest, and 16.5 m long. The second comes
 *   out at −2.0 and runs to −15.5, 14.6 m across and 4.65 m tall. The last
 *   comes out at −13.5 and runs to −21.0, 10.8 m across and 3.5 m tall.
 *   Their after corners are drawn 1.95, 2.6, 1.8 and 2.7 m aft of their
 *   lips, so the stern ends in two points at −23.7 with the telson
 *   between them. Each plate is three parts and one closed solid: its
 *   skin; its pale lip, `tergite_lip_i`; and `tergite_shade_i`, black, the
 *   neck that comes out from under the lip ahead, the wall under its own
 *   lip and its belly, three quarters as deep as the crown is tall: 4.2 m
 *   under the third plate's lip, so the hull is 9.5 m from belly to crown
 *   there, where the orb was 8.8.
 * - **The array boom**, `array_boom`, steel: a spar 40.6 m long and 1.4 m
 *   across from above, athwartships at x = +7.2 over the third plate, its
 *   axis 3.2 m above the rims, with a black five-sided tip 3.7 m long at
 *   each end: 48.0 m across. Its black sleeve, `array_boom_sleeve`, is
 *   7.6 m long and 2.9 m across where the boom crosses the back. The
 *   plate's crown is 4.0 m there, so the sleeve stands 0.4 m over the
 *   crown on the keel, and at its two ends, 3.8 m off the keel, its
 *   underside is 0.3 m under the shell at its fore edge and 0.95 m at its
 *   after: bedded all round. Outboard of the sleeve the boom stands over
 *   the flanks and then over open water.
 * - **The comb**: six pale hydrophones to starboard and five to port,
 *   `hydrophone_s0..5` and `hydrophone_p0..4`, each in a steel socket on
 *   the boom from 9.6 m off the keel at a 2.1 m pitch, 5.5 and 7 m long
 *   by turns, laid 0.85 rad over toward the bow and 0.15 rad outboard
 *   (`arrayBoom` `lay`). The sixth to starboard is the accent. Every
 *   number of the boom and the comb is the model before's but the boom's
 *   station and height and the sleeve.
 * - **The listening dome**, `dome`, black on the violet third plate:
 *   8.1 m long and 8.1 m across as cut, centred on the keel at x = +1.9,
 *   5.3 m abaft the boom's axis, its top 7.1 m above the rims and 2.7 m
 *   over the plate's crown, where the model before's stood 3.9 m over its
 *   orb; six black studs 3 m long round it. It stands on that plate's
 *   skin alone: its foot runs from x = −1.7 to +5.8, 1.0 m short of the
 *   plate's own pale lip, and its widest ring is 0.6 to 2.5 m under the
 *   shell all the way round. The sleeve's after edge meets its fore foot.
 * - **The small dome**, `dome_aft`, violet on the black second plate, to
 *   port: 3.4 m long and 3.6 m across at (−9.2, −2.0), its top 4.75 m
 *   above the rims and 1.2 m over the plate under its centre, its widest
 *   ring 0.5 to 2.2 m under the shell.
 * - **Four dorsal spines**, `dorsal_spine_0..3` from the stern, black,
 *   five-sided, raked 0.35 rad forward, one a plate and alternating
 *   sides but the third: 4.2 m at (−17.6, −1.5), 4.7 m at (−10.6, +2.4),
 *   5.2 m at (−1.4, +2.8) on the third plate abaft the dome, and 5.6 m at
 *   (+17.4, −2.2) on the head. The third's tip, 8.3 m above the rims, is
 *   the top of the hull. Each base is 0.8 m under its plate's crown, and each
 *   stands 4 m or more along the hull from every light on its own side.
 * - **Three limbs a side**, `limb_s0..2` and `limb_p0..2`, black, paired
 *   across the keel and numbered from the stern, rooted at x = −19.9,
 *   −12.8 and +13.0: on the last, the second and the head plate, each
 *   1.1 to 2.7 m ahead of its plate's lip. Each is a five-sided spar
 *   7.6 m long on radii of 0.66 to 0.47 m, level 0.6 m under the rims and
 *   swept 0.25 rad forward, its root 1.8 m inside its plate's flank at
 *   that height (`limbs`). The tips stand 10.1, 11.5 and 10.9 m off the
 *   keel. The after pair clears the second plate's drawn corners: at
 *   −18.6 and 0.4 rad it ran through them.
 * - **The telson**, `telson`, black: a seven-sided cone 12 m long, its
 *   base ring the stern at −30, 4.2 m across from above, its apex at
 *   −18.0, 3 m inside the last plate; 9 m of it stands astern of that
 *   plate's lip on the keel and 6.3 m astern of its two corners.
 * - **Four photophore marks**, below.
 *
 * WHAT IS ROOTED IN WHAT. The whole root end of each scape, of the
 * rostrum, of every limb and of every dorsal spine and stud is inside the
 * shell or the dome it stands on, and so is the telson's apex and both
 * domes' undersides. Measured off the scene as built with `lappedShell`
 * `inside`, a root end as its cap's ring and three rings inside it.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs precentor` reads the
 * baked map: mirror 0.96; fill 0.23; three waists of 29, 23 and 26 %,
 * stern to bow, one at each join; forked reach 13 %; three limbs a side
 * 4 m clear, the boom's arm 17.6 m and two of the three walking limbs
 * 5.2 to 5.4 m; the nearest plan a hull of
 * its own navy. The same command reads which hull that is, live. What
 * the measure asks of the shape, which a later edit can break without any
 * part looking wrong:
 *
 * - **A part 1.8 m thick or more (3 % of the length) is read as body.**
 *   The boom, its sockets, the hydrophones' roots, the limbs, the
 *   antennae and the rostrum are all under it, so each arm of the array
 *   reads as a limb and the keel between the antennae as open water.
 * - **A notch counts from a tenth of the widest body beam**, 16.25 m on
 *   the map: 1.6 m. The three joins read 3.0 m deep each, and on the
 *   plates alone 2.5, 3.0 and 3.0 m, stern to bow.
 * - **A drawn corner fills the notch behind it.** The measure takes a
 *   lapped shell as body out to its corners, so a notch is read abaft
 *   their points. The third plate comes out at 0.42 of its own lip and
 *   widens evenly (`early: 1`), and the last at 0.52.
 * - **The waists are counted over the middle 70 % of the length**, so
 *   from x = −21. The last plate's lip is at −21.0 for that.
 * - **The after limb reads 3.4 m clear and is not counted.** It roots in
 *   the last plate, 10.8 m across, close astern of the second plate's
 *   corners, 14.6 m across, and the measure reads a limb's reach from the
 *   body beside it. The band asks three a side, and the boom's arm and
 *   the other two limbs are three.
 *
 * WHAT MOVED from the model before, and why:
 *
 * - **The plan.** Four orbs and a collar are a head, the boom's plate, a
 *   second plate and a small last plate: widest at the boom and drawn
 *   down at both ends, as the orbs were, since a lapped plate is widest
 *   at its lip and four of one size read as a pipe cut off square. The
 *   beams at the lips are 13.0, 17.2, 14.6 and 10.8 m for orbs 12.8,
 *   15.3, 14.5 and 11.8 m across, and the crowns there 4.2, 5.3, 4.65 and
 *   3.5 m for orbs 3.7, 4.4, 4.2 and 3.4 m in half-height. Taller at the
 *   lip than the orbs were amidships, because a plate is narrow and low
 *   where it comes out: from the target's three cameras the body shows
 *   89, 90 and 90 % of the area the orbs showed. A first draft at the
 *   orbs' own figures showed 70 to 81 %.
 * - **The ribs, their pale lines and the nose collar are gone**: a lapped
 *   plate's lip is its own after edge, the join is the lap, and the
 *   head's rounded nose is the nose. The block's fourth waist went with
 *   the collar.
 * - **The dome lies on one plate.** It is 8.1 m across for 9.7 and
 *   stands 1.3 m further forward, wholly on the boom's plate, where it
 *   lay across a join. At 9.7 m it reached that plate's flanks. It is
 *   drawn 4.7 m in half-height for 4, taller than it is wide, so that it
 *   stands 2.7 m out of a back that falls away from it.
 * - **The boom** stands 3.6 m further forward on a longer plate, at +7.2
 *   for +3.6, and 0.2 m lower. Its sleeve is 7.6 m long for 11: a lapped
 *   back falls away faster than an orb's, and a longer sleeve's ends hung
 *   clear of it.
 * - **The small dome** is 3.6 m across for 4.7 and stands 2 m nearer the
 *   keel: at 4 m off it, its outboard side overhung the plate's flank.
 *   The block does not name it; it is kept, and stands 1.2 m out of its
 *   plate.
 * - **The third dorsal spine** stands abaft the dome, at −1.4 for +8.6,
 *   where it stood ahead of the boom: that is now the neck under the
 *   head's lip. It is to starboard, and the head's to port, so that each
 *   stands 4 m or more along the hull from every light on its own side.
 * - **The antennae** root 1.8 m further aft and 0.65 m nearer the keel,
 *   where the head is deep enough to hold a scape's whole root end, and
 *   each scape is 1.6 m longer to the elbow it had.
 * - **The telson** is 12 m long for 9, since the last plate ends 1.9 m
 *   further forward than the last orb did. **The limbs** are 0.6 m longer,
 *   rooted further inside a thinner shell, and swept 0.25 rad for 0.4.
 * - **All four lights**, below.
 *
 * THE LIGHT. The resting band is 0–15, "nearly black" (SIG 12,
 * `tools/hull-maps/models.mjs`), and the block's four photophores: each a
 * rank of three points 0.49 m square and 0.99 m apart (`pointRank`,
 * #2248), the names and the strength the model before had. The stations
 * are (+13.0, +2.8) on the head for `photophore_0`, (−6.0, −3.2) on the
 * second plate for `photophore_1`, (−17.8, +2.1) on the last for
 * `photophore_2` and (−1.3, −4.1) on the third for `photophore_3`,
 * abaft the dome: one a plate, two a side. Each lies on the skin of
 * one plate, clear of every lip (`photophores` on a lapped shell refuses
 * any other). Three moved up to 3.0 m from the model before's stations,
 * which were stations on orbs, and `photophore_3` 8.8 m: it stood beside
 * the boom, which is the dome's flank now, too steep for a light.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 3.0 m²
 * facing up at 1.7 times the strength, none hidden and none floating; on
 * the orbs it read 2.9. The lit faces that look up, summed off the file,
 * are 99.1 % of the model before's; the four lie 18 to 26° off level.
 * The bake at E(12) = 1.06 read raw E = 3.32 and dimmed it ×0.318.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `limb_p*`, `hydrophone_p*`,
 * `boom_tip_p`, `photophore_1` and `photophore_3` are at −z, and so are
 * `dome_aft` and the first and last dorsal spines.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`). The shell is
 * no ring the measure reads: the last plate, the second and the head are
 * cut nine facets from rim to rim and the third eleven, at the
 * rule's count for a run that long, which Block 2c records as the lapped
 * plate's exception. `node tools/hull-models/facets.mjs directorate
 * --parts` names no ring of this hull, and its unlit panels read a median
 * edge of 1.6 m over 59, inside the navy's 1 to 3 m.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 60;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The four plates, stern first: `[fore, lip, half-beam at the lip, crown
 * height at the lip, own]` in metres. The third plate is the widest, the
 * tallest and the longest, and carries the boom and the dome; the last
 * is the smallest (the header, "WHAT MOVED", has them beside the orbs').
 * The stations and beams are
 * what the measure's waists, reach and nearest plan rest on.
 */
const PLATES = [
  [-13.5, -21, 5.4, 3.75, { tuck: 0.52, early: 1, spur: 0.5 }],
  [-2, -15.5, 7.3, 5.0, { tuck: 0.68, spur: 0.25 }],
  [12.5, -4, 8.6, 5.6, { tuck: 0.42, early: 1, spur: 0.3 }],
  [22.4, 10.5, 6.5, 4.5, { tuck: 0.72, spur: 0.3 }],
];
/** The same as `lappedShell` takes a plate: its middle, half-length, height and half-beam at the lip. */
const SEGMENTS = PLATES.map(([fore, lip, beam, tall, own = {}]) => [
  (fore + lip) / 2,
  (fore - lip) / 2,
  tall,
  beam,
  own,
]);
const SHELL = directorate.lappedShell({ segments: SEGMENTS, belly: 0.75, cut });
const { crown } = SHELL;
const NOSE = PLATES[3][0];

const { violet, black, horn, steel } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 1.1, shell: SHELL });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_precentor';

// The body: four lapped plates, violet and black by turns from the stern,
// each trailing a pale lip over the plate astern. The rostrum is slender,
// under 1.8 m across (3 % of the length) where it leaves the nose, or the
// measure reads it as body and the reach as unforked. The telson's base
// ring is the stern, its apex inside the tail plate.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);
directorate.rostrum(root, black, { tip: NOSE + 3, r: 0.8, length: 6, cut });
directorate.telson(root, { violet: black, black }, { tip: STERN, r: 2.2, length: 12, cut });

// The hydrophone array, and the hull's argument: a boom athwartships over
// the widest plate, six hydrophones to starboard against five to port, each
// laid over toward the bow so the rank is a comb in the plan. Boom, sockets
// and spine roots are each under 1.8 m across from above, so the measure
// reads each arm as a limb and the four plates as the body (the header).
// `arrayBoom` refuses matched ranks, so the accent cannot be lost to a tidy
// edit.
const BOOM = { x: 7.2, y: 3.2 };
directorate.arrayBoom(root, { steel, black, red: horn }, {
  ...BOOM,
  r: 0.75,
  halfSpan: 20.3,
  tip: 3.7,
  sleeveR: 1.5,
  sleeve: 7.6,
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

// The listening dome, on the boom's plate abaft the boom and clear of both
// joins, studded with six five-sided spines; and the smaller violet dome on
// the second plate, off the centreline to port.
const DOME = { x: 1.9, r: 4.2, ry: 4.7 };
DOME.y = crown(DOME.x, 0) - 2;
const AFT_DOME = { x: -9.2, z: -2, r: 2, ry: 2.8 };
AFT_DOME.y = crown(AFT_DOME.x, AFT_DOME.z) - 1.6;
directorate.listeningDome(root, { red: black, violet, black }, {
  ...DOME,
  studs: { radius: 2.6, lift: 3.7, length: 3, r: 0.47 },
  aft: AFT_DOME,
  cut,
});

// Four dorsal spines, one a plate, lengthening toward the bow and
// alternating sides, raked 0.35 forward and cut five-sided, each set 0.8 m
// lower than a spine stood on the crown at its station, so its base is in
// the shell. `dorsalSpines` refuses a mirrored pair.
const spine = (x, z, length) => [x, crown(x, z) + length / 2 - 0.8, z, length];
directorate.dorsalSpines(root, black, {
  spines: [
    spine(-17.6, -1.5, 4.2),
    spine(-10.6, 2.4, 4.7),
    spine(-1.4, 2.8, 5.2),
    spine(17.4, -2.2, 5.6),
  ],
  r: 0.65,
  rake: -0.35,
});

// The walking limbs, folded: three matched pairs, one on each plate but the
// boom's, a tapered spar swept 0.4 rad forward, each rooted ahead of its
// plate's lip, where the plate is widest. `limbs` takes a limb's centre and
// asks the flank half a length back along the fold, so each centre is set
// that far ahead of its root.
const LIMB = { length: 7.6, fold: 0.25 };
const LIMB_ROOTS = [-19.9, -12.8, 13];
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -0.6,
  rim: SHELL.flank,
  sink: 1.8,
  r: [0.66, 0.47],
  ...LIMB,
  cut,
});

// The reach: two bare antennae, a matched pair, one off each shoulder of
// the head plate, each whip's point on the bow.
const SHOULDER = [16.6, 0.6, 3.7];
for (const side of ['s', 'p'])
  directorate.antenna(root, { scape: black, whip: black }, {
    side,
    shoulder: SHOULDER,
    scape: { r: [0.8, 0.72], length: 5.6, splay: 0.55, rise: 1 },
    whip: { r: [0.72, 0.62, 0.3], length: 2.6, splay: 0.1, to: BOW },
  });

// "Nearly black": four photophores, the whole light of a hull that idles
// at SIG 12, each a rank of three points on one plate's open back and none
// answering another across the keel.
const beamOf = (x) => SHELL.half(x, SHELL.over(x, 0).plate);
const at = (name, x, side, share = 0.6) => [name, x, 8, side * share * beamOf(x)];
directorate.photophores(root, crimson, {
  spots: [
    at('photophore_0', 13, 1, 0.5),
    at('photophore_1', -6, -1, 0.62),
    at('photophore_2', -17.8, 1, 0.5),
    at('photophore_3', -1.3, -1, 0.55),
  ],
  rest: SHELL.rest,
  points: LIGHT,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'precentor-directorate.glb');
