/**
 * The Lure, the Directorate's — the song, 100 m (docs/units.md; the Lure
 * block of docs/asset-prompts-3d.md Block 3, read with the Directorate
 * FACTION block and docs/factions.md "Silhouette law").
 *
 * "A segmented deep body, domed and jointed: a slender rostrum on the keel
 * with an antenna reaching ahead of the head either side of it and open
 * water between, the port antenna the longer; two unequal eyes on the
 * head's shoulders; three overlapping tergites and a jointed abdomen of
 * four plates drawn down toward the stern, every plate lapped by the one
 * ahead of it, a waist at every join; a rank of folded walking limbs down
 * each flank, paired across the keel and standing clear of the shell, and
 * marginal spines off the abdomen's rims astern of them at different
 * stations each side; a ribbed pressure keel — with the abdomen's last
 * plate spread into a sounding fan: five chitin plates opened wide astern,
 * two a side about a telson, a file ridge down the abdomen's back with a
 * plectrum limb raised over it from the port flank, its knee standing
 * outboard of the shell, the one limb with no partner across the keel, and
 * a resonating bladder in the abdomen forward of the fan, showing through
 * the plate as a dome, a step darker than the plate at rest and paler than
 * it only lit; a spine on the crest of each plate the file does not cross,
 * leaning to port and to starboard by turns. The fan is an
 * instrument and not a weapon — nothing on it points and nothing on it
 * fires — and the plan is antennae forward and a fan astern, widest at the
 * stern, where the sound leaves it. The model is the hull with its fan
 * spread and the plectrum raised, which is the state it sings in; under
 * way the plates fold into a telson and the limb lies flat. Nearly black
 * at rest, photophores in a pattern that repeats on neither side; under
 * way a dim row along each tergite's edge; singing, sustained glow — the
 * bladder's dome lit through the shell and each plate of the fan lit along
 * its rib — because the song is the loudest thing this hull does, and it
 * is still a band short of a cutter."
 *
 * Accent: the plectrum limb, `plectrum` — raised from the port flank, no partner to starboard.
 *
 * Redrawn (#2027, a hull of #2023's rollout). The model before it was
 * built to the block as it then stood, "a rostrum forward and a fan
 * astern": three great tergites, a neck of four small plates and a fan of
 * broad paddles, which the law's measure read as one waist in band and one
 * of 65 %, no reach and three limbs a side, over the band like the Commune's Lure.
 * The block was amended to the law first and this file answers the amended
 * block; every number below is a shape decision, and "WHAT THE BLOCK DID
 * NOT SAY" lists them.
 *
 * Metre-true at 100 m along +X, the hull axis at y = 0: the port
 * antenna's point is the bow at +50 and the telson's end the stern at −50,
 * 45.4 m across the fan's outer tips (46.2 on the bake, which boxes each
 * part by its own frame) and 23.1 m from the lowest keel rib to the top of
 * the tallest spine. 110 parts, 4,922 triangles, six materials:
 * the navy's `shell_violet`, `shell_black`, `horn_pale` and `weld_steel`
 * (`hullSkins`, #2248), `biolight_unlit` and `biolight_crimson`.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two antennae**, `antenna_p` and `antenna_s`. Each is a black scape
 *   rooted in the head at (+28.5, ±8.5), 1.5 m above the axis, 8 m long,
 *   splayed 0.45 rad outboard and rising 1 m to an elbow at (+35.7,
 *   ±12.0); and a black whip from the elbow, 7 m at 0.15 rad outboard to
 *   a bend at (+42.6, ±13.0) and from the bend dead ahead and level to
 *   its point (`antenna`). The port whip's point is at +50.0, the bow; the
 *   starboard's at +48.2, 1.8 m short of it. The head's nose is at +34.0,
 *   so the port antenna stands 16.0 m ahead of it and the starboard
 *   14.2 m. The port scape is drawn on radii of 1.25 to 1.1 m and its whip
 *   on 1.1, 0.9 and 0.3; the starboard on 1.15 to 1.0 and 1.0, 0.8 and
 *   0.3. As cut the two whips are 22.0 m apart where they are nearest,
 *   with nothing between them but the rostrum.
 * - **A rostrum on the keel**: a black five-sided point 12 m long, 2.7 m
 *   across from above at its base, which is 1.5 m inside the head's nose,
 *   its point at +44.5, 10.5 m ahead of the nose.
 * - **Three tergites**, `tergite_6`, `_5` and `_4`, black, violet and black:
 *   orbs 19.3, 22.2 and 20.3 m long and 25.2, 28.7 and 28.1 m across as
 *   cut, 15.6, 17.8 and 17.4 m deep, the head from x = +14.8 to +34.0. The
 *   middle one is the widest plate.
 * - **Four abdomen plates**, `tergite_3..0`, violet and black turn about:
 *   orbs 12.7, 11.4, 10.4 and 9.6 m long and 25.6, 21.7, 18.2 and 14.0 m
 *   across as cut. Plate 0 is the fan's root.
 * - **Six joins.** Each plate overlaps the plate ahead of it — by 7.0,
 *   8.3, 5.4, 3.4, 3.1 and 2.7 m as cut, bow to stern — and where two cross
 *   the plan draws in: the measure finds the joins at x = +18.6, +3.9,
 *   −9.5, −18.0, −26.5 and −34.0. Every plate trails a pale lip at its
 *   join with the plate astern, plate 0's across the fan's root,
 *   `tergite_ridge_i`: an orb 0.64 of its plate's beam, 3.1, 3.5 and 3.2 m
 *   long on the tergites and 2.0 down to 1.5 m on the abdomen, inside the
 *   plan.
 * - **Two eyes on the head's shoulders**, pale: the port one 2.3 m across
 *   and 2.8 m tall as cut at (+30.5, −6.6), the starboard 1.8 m and 2.2 m
 *   at (+31.5, +5.6), five facets round.
 * - **Five dorsal spines**, black, each 1.6 m ahead of its plate's centre
 *   and 0.22 of the plate's half-beam off the keel, leaned 33° aft and
 *   outboard: 5 m to starboard on the head, 6.5 m to port on the middle
 *   tergite, 5.5 m to starboard on the after one, then 3.6 m to port on
 *   plate 1 and 3.2 m to starboard on plate 0. Plates 3 and 2 carry the
 *   file instead.
 * - **Four limbs a side**, `limb_s0..3` and `limb_p0..3`, black, paired
 *   across the keel and rooted at x = +24.5, +10.8, −2.1 and −13.2: the
 *   centres of the three tergites and of the first abdomen plate. Each is
 *   7.5 m long, five sides on radii of 1.1 and 0.65 m, its axis level at
 *   y = −2, swept 0.5 rad forward, its root sunk 1.0 m into the flank
 *   (`limbs`). The widest pair, on the middle tergite, is 40.6 m across
 *   its tips.
 * - **A ribbed keel**: a black eleven-sided spar 48 m long from x = +27 to
 *   −21, 5.0 m across from above and 6.3 m deep at its fore end, its
 *   underside at −9.5, with six steel ribs round it, the lowest at −10.0.
 * - **The file ridge**, `file_ridge`: one black fin 12 m long from x = −12
 *   to −24, 0.7 m thick, 1 m to starboard of the keel, over plates 3 and 2
 *   and the join between them. Twelve teeth 0.8 m tall at a 1 m pitch on a
 *   crest line that falls from y = 7.3 to 6.2 and stands 0.58 to 1.92 m
 *   over the shell under it as cut, read at 1 m steps.
 * - **The plectrum limb**, to port. A black hip on plate 2's flank at
 *   (−21, −10.05), 1.5 m above the axis; a steel femur up and outboard to
 *   a black knee at (−19, −15.2), 9.5 m above the axis; a steel tibia back
 *   across the hull to a black wrist at (−18.5, −1.2), 10 m above it; and
 *   the pick, a pale cone pressed to 0.3 of its width, from the wrist
 *   down to a tip at (−19.3, +1.0) and y = 8.3 — over the file, 0.87 m
 *   above the tooth under it. The flank at the knee's station is 9.42 m
 *   off the keel as cut, so the knee's centre stands 5.78 m outboard of
 *   the shell, in the outline.
 * - **Six marginal spines**, `rim_spine_*`, black, on the three plates
 *   astern of the limb rank: 4.6 m long on plate 2, leaving the rim at
 *   x = −20.7 to starboard and −24.7 to port; 4.2 m on plate 1, at −28.5
 *   to port and −30.9 to starboard; 3.4 m on plate 0, at −35.0 to
 *   starboard and −36.6 to port; raked 0.6 rad aft (`rimSpines`).
 * - **The bladder**, `bladder_dome`: a black dome on violet plate 1 at
 *   (−29.9, +1.6), 5.2 m long and 5.8 m across as cut, its top 1.8 m over
 *   the shell under its centre.
 * - **The sounding fan**, five plates 1.4 m thick over their bevels, all of
 *   it astern of x = −36.9. The telson, `telson_plate`, violet, on the keel:
 *   12.35 m long to the stern and 6.3 m across at its end. The inner pair,
 *   `fan_s0` and `fan_p0`, black: 11.5 m long and 6.3 m across at the
 *   end, rooted 2.2 m off the keel at x = −38.5 and yawed 0.63 rad (36°)
 *   out from dead astern. The outer pair, `fan_s1` and `fan_p1`, violet:
 *   20.2 m long and 6.7 m across at the end, rooted 3.2 m off the keel at
 *   x = −39.5 and yawed 1.26 rad (72°). The telson's top face is at
 *   y = 1.2, and each pair lies 0.5 m under the plate inboard of it. A
 *   `_rib` in the unlit finish runs down each plate, 0.7 m wide, from 0.08
 *   to 0.92 of the plate's length (`soundingFan`).
 * - **Fifteen edge studs and ten photophore marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs lure` read the baked map
 * on 3 December 2026: mirror 0.96; four waists of 22, 23, 22 and 23 %,
 * stern to bow, at x = −18.0, −9.5, +3.9 and +18.6; forked reach 14 %;
 * four limbs a side standing 5.9 to 6.0 m clear and the plectrum's knee a
 * fifth to port at 5.5 m; nearest plan the Directorate's Abyssal
 * Submersible (since #2027 redrew the Chorister, that hull is the
 * nearest), and the first plan of another navy the Consortium's Gantry
 * until #2030 redrew it, and its Furnace since.
 * The Commune's Lure, which this file's model used to match closely,
 * reads far under the band. `node tools/hull-models/plans.mjs lure` reads
 * the nearest plan live. Five things the measure asks of the shape,
 * which a later edit can break without any part looking wrong:
 *
 * - **The fan stays astern of x = −35.** The waists are read over the
 *   middle 70 % of the length. The model before this one rooted its fan at
 *   −32, so the neck ahead of it read as a waist between the fan and the
 *   carapace: the 65 %. Here the fan's foremost corner is at −37.0.
 * - **A notch counts from a tenth of the widest body beam, and the widest
 *   is the fan's**, 45.3 m on the map: 4.53 m. The four counted joins are
 *   5.0, 6.0, 6.5 and 6.0 m deep. The join at −26.5 is 4.5 m deep and
 *   reads 25 %, in band if a rebake counts it; the one at −34.0 is 2.0 m.
 * - **A part 3 m thick or more (3 % of the length) is read as body.** The
 *   limbs, the scapes and the whips are 2.5 m and under, and the rostrum
 *   2.7 m across, so the keel between the antennae reads as open water
 *   and the reach as forked.
 * - **The limbs are counted only from 4 m clear.** The marginal spines
 *   read 1.0 to 3.0 m, so the tail does not read as three more pairs.
 * - **The nearest plan is a Directorate hull**, ahead of the first plan
 *   of another navy, the Consortium's Gantry as this hull was built and
 *   its Furnace since #2030, a lead each later redraw of a neighbour has
 *   moved. An earlier build's
 *   fan of broad paddles read as a bar across the stern and put the other
 *   navies' Lures and the Consortium's boxes nearest: the plates are slim
 *   and stand apart for it.
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **Antennae, not claws.** The law allows either. This hull carries no
 *   weapon and a 60 hydrophone, and the two hulls redrawn before it reach
 *   with claws: a thin fork is what tells this kind from them at half a
 *   pixel a metre.
 * - **Which antenna is the longer**: the port one, by 1.8 m. It is the
 *   accent's side, and its point is the bow.
 * - **The plates' sizes.** The block gives three tergites and four abdomen
 *   plates and no measure. The tergites are 20 to 23 m of orb on beams of
 *   26 to 29.6 m as drawn, the abdomen 13.2 down to 10 m long on beams of
 *   26.4 down to 14.4 m. The carapace is 0.6 of its half-beam tall and the
 *   abdomen 0.5.
 * - **The lip is the Dredge's ridge, moved**: `tergites` draws a `'ridge'`
 *   at 0.75 of the half-length aft and 0.92 of the beam, which fills the
 *   waist in plan. Here it is at 0.72, so that each of the six joins the
 *   measure finds lies within its lip's length, and 0.64 of the beam, so
 *   the join is a notch in the outline. From above the plates a lip
 *   joins cover part of it. The five lips from the carapace's aft join to
 *   the fan's root show 45 to 86 % of their plan. The two between the
 *   tergites show 5.9 of `tergite_ridge_6`'s 38.4 m² and 11.4 of
 *   `tergite_ridge_5`'s 50.6, most of each under the plate astern. The
 *   model before this one drew a seam on the tergites and a ridge on the
 *   abdomen; this one draws one lip throughout.
 * - **Four limbs a side, one of them on the abdomen.** The law asks three
 *   standing 4 m clear. One pair a tergite is three; the fourth is on the
 *   first abdomen plate, which is as wide as the head.
 * - **The plectrum's knee is outboard.** The model before this one raised
 *   the limb over the back with its knee above the shell, inside the plan.
 *   The law's accent is a part a player can point at, so the hip moved to
 *   the flank and the knee out past it; the pick still meets the file.
 * - **The fan: slim plates at 36° and 72°.** The block gives five plates,
 *   "opened wide", and "widest at the stern". The fan is 45.4 m tip to tip
 *   against 40.6 m across the limb tips and 28.7 m of shell. At x = −46 the
 *   map draws the five plates apart, with 0.5 to 2.5 m of water between
 *   them, and at −48 with 2 to 10 m.
 * - **The file is to starboard of the keel and the bladder too**, 1 m and
 *   1.6 m, with the limb that plays it to port.
 * - **Where the spines went.** Five on the crest and six off the rims,
 *   every one at its own station: the crest rank alternates down the
 *   hull, and the rim spines are 4.0, 2.4 and 1.6 m apart across the keel
 *   on plates 2, 1 and 0. The two on plate 0's rims and the two on the
 *   crests of plates 1 and 0 are what bring the hull's unlit panels from
 *   a median edge of 3.0 m to 2.4 m, inside the navy's 1 to 3 m.
 * - **Which eye is the larger**: the port one.
 * - **The dome is black on a violet plate.** The block's "paler … only lit"
 *   is the singing band's, and this pipeline draws the resting one, so the
 *   dome carries no lamp. At rest it reads apart from its plate in value, a
 *   step darker, and by standing 1.8 m proud of it. The plates run black
 *   and violet from the stern on this hull, as on the Corvette and the
 *   Cruiser, so that plate 1 is the lighter of the two (#2248).
 * - **Black where it is small.** Rostrum, antennae, limbs, spines, file
 *   and joints are `shell_black`; the plectrum's bones and the keel's ribs
 *   are `weld_steel`; the lips, the eyes and the pick are `horn_pale`.
 *
 * THE LIGHT. "Nearly black at rest, photophores in a pattern that repeats
 * on neither side": ten marks, each a rank of three points 0.62 m square and
 * 1.26 m apart since #2248 (`pointRank`), where a pad 1.4 m square stood,
 * six down the starboard side and four down the port. Each lies on
 * its plate's own facet at 0.7 of the flank's half-beam at its station
 * (`photophores` `rest`, kit.mjs `seat`), tilted 22 to 28° off level, on
 * an upward face, since the maps look straight down (docs/models-plan.md
 * §3.2 rule 5).
 *
 * Unpaired, and measured so: the starboard marks stand at x = +27, +13,
 * −1, −14, −22.5 and −36.5, on plates 6, 5, 4, 3, 2 and 0; the port at
 * +20.5, +6.5, −6 and −30, on plates 6, 5, 4 and 1. Every port mark is
 * between two starboard stations, 5.0 to 8.0 m from each, and the port
 * side has none between −6 and −30, where the starboard has two.
 * `photophores` `apart` refuses any pair closer than 4 m across the keel.
 *
 * "Under way a dim row along each tergite's edge": fifteen studs in
 * `biolight_unlit`, 0.9 m square, at 0.93 of the flank on the three
 * tergites, each on its plate's facet (`rimPhotophores` `rest`). Eight to
 * starboard, three on the head, three on the middle tergite and two on the
 * after one, at a 4 m pitch from x = +28.5, +15 and −0.5; seven to port,
 * two, three and two, from +26.5, +13 and −2.5. They are cladding, and so
 * are the fan's five ribs and the bladder: the second and third bands are
 * drawn and not lit (docs/models-plan.md §3.2 rule 2).
 *
 * The light audit reads 10.8 m² facing up at 1.7 times the strength, none
 * hidden and none floating. The bake at E(14) = 1.22 read raw E = 3.98 and
 * dimmed it ×0.307 (`tools/hull-maps/models.mjs`, sig 14). As pads they read
 * 20.6 m² at 1, 6.91 and ×0.178.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `eye_p`, `limb_p*`,
 * `rim_spine_p*`, `fan_p*`, `edge_row_*_p*` and `photophore_p*` are all at
 * −z, and so are the plectrum's hip and knee.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the seven plates and their
 * lips fifteen round and seven down; the bladder nine by five; the keel
 * eleven, its ribs eleven and nine round a five-sided tube; the rostrum,
 * the antennae, the limbs, the spines, the plectrum's bones and its pick
 * five; the eyes and the plectrum's three joints five by three. `node
 * tools/hull-models/facets.mjs directorate --parts` names no ring of this
 * hull, and reads its unlit panels at a median edge inside the navy's 1 to
 * 3 m.
 *
 * `antenna` is new in `factions/directorate.mjs` with this hull. Every
 * other part comes from that module as it stood, and nothing was added to
 * kit.mjs.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 100;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The body, stern first: `[x, half-length, half-height, half-beam]`, the
 * scales the orbs are drawn at. Four abdomen plates growing toward the
 * bow, plate 0 the fan's root, then the three tergites, plate 6 the head.
 * The tergites are 0.6 of their half-beam tall and the abdomen 0.5.
 */
const SEGMENTS = [
  [-37, 5, 3.6, 7.2],
  [-29.7, 5.4, 4.7, 9.4],
  [-21.9, 5.9, 5.6, 11.2],
  [-13.2, 6.6, 6.6, 13.2],
  [-2.1, 10.5, 8.7, 14.5],
  [10.8, 11.5, 8.9, 14.8],
  [24.5, 10, 7.8, 13],
];

/**
 * The trailing lip: the Dredge's ridge (`TERGITE_RIDGE`) moved to the join
 * and drawn inside the plan — at 0.72 of the half-length aft, where the
 * plate itself is 0.69 of its beam, and 0.64 of the beam — so it marks
 * the waist in value and does not fill it (the header).
 */
const RIDGE = { at: -0.72, size: [0.16, 0.9, 0.64], lift: 0.4 };

/** Where the shell's crown is at `(x, z)`, lips included, and its flank at `(x, y)`. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, RIDGE);
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, RIDGE);
const SHELL = SEGMENTS.flatMap((_, i) => [`tergite_${i}`, `tergite_ridge_${i}`]);

const { violet, black, horn, steel } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 1.4, shell: SEGMENTS });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);
const unlit = directorate.ink.biolightUnlit();

const root = new THREE.Group();
root.name = 'directorate_lure';

// Seven plates, black and violet turn about from the stern, each trailing a
// pale lip at its join with the plate astern. Black first, so that plate 1,
// under the bladder, is violet (the header).
directorate.tergites(root, { violet: black, red: violet, black, lip: horn }, {
  segments: SEGMENTS,
  lip: 'ridge',
  ridge: RIDGE,
  cut,
});

// The rostrum, on the keel between the antennae: its base is inside the head.
directorate.rostrum(root, black, { tip: 44.5, r: 1.5, length: 12, cut });

// The antennae, each by its own call (`antenna`) on its own radii: the port
// one the longer, its point the bow.
const ANTENNAE = {
  p: { scape: [1.25, 1.1], whip: [1.1, 0.9, 0.3], to: BOW },
  s: { scape: [1.15, 1.0], whip: [1.0, 0.8, 0.3], to: BOW - 1.8 },
};
for (const side of ['p', 's'])
  directorate.antenna(root, { scape: black, whip: black }, {
    side,
    shoulder: [28.5, 1.5, 8.5],
    scape: { r: ANTENNAE[side].scape, length: 8, splay: 0.45, rise: 1 },
    whip: { r: ANTENNAE[side].whip, length: 7, splay: 0.15, to: ANTENNAE[side].to },
  });

// Two eyes on the head's shoulders, the port one the larger.
directorate.eyes(root, horn, {
  cut,
  eyes: [
    ['eye_p', 1.4, { at: [30.5, crown(30.5, -6.6) - 0.2, -6.6] }],
    ['eye_s', 1.1, { at: [31.5, crown(31.5, 5.6) - 0.2, 5.6] }],
  ],
});

// The resonating bladder, showing through plate 1 as a dome: black on violet,
// 1.6 m to starboard of the keel, its top `proud` of the shell under its
// centre. No lamp (the header).
const BLADDER = { x: -29.9, z: 1.6, r: 2.8, squash: 0.64, proud: 1.8 };
directorate.bladderDome(root, black, {
  x: BLADDER.x,
  z: BLADDER.z,
  r: BLADDER.r,
  squash: BLADDER.squash,
  y: crown(BLADDER.x, BLADDER.z) - BLADDER.r * BLADDER.squash + BLADDER.proud,
  cut,
});

// A spine on the crest of each tergite and of the last two abdomen plates,
// leaning aft and to starboard and port by turns down the hull:
// `[plate, side, length]`, +1 starboard. The two plates between carry the
// file.
directorate.spineRank(root, {
  name: 'dorsal_spine',
  on: SEGMENTS.map((_, i) => `tergite_${i}`),
  spines: [
    [6, 1, 5],
    [5, -1, 6.5],
    [4, 1, 5.5],
    [1, -1, 3.6],
    [0, 1, 3.2],
  ].map(([i, side, length], k) => {
    const [x, , , sz] = SEGMENTS[i];
    const z = side * 0.22 * sz;
    const sx = x + 1.6;
    return [k, black, 0.8, length, [sx, crown(sx, z), z], [-0.5, 0.84, 0.2 * side]];
  }),
});

// The limb ranks: four a side, a pair on each tergite and one on the first
// abdomen plate, rooted at the plate's centre. `limbs` takes a limb's
// centre and asks the flank half a length back along the fold, so each
// centre is set that far ahead of its root.
const LIMB = { length: 7.5, fold: 0.5 };
const LIMB_ROOTS = [6, 5, 4, 3].map((i) => SEGMENTS[i][0]);
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -2,
  rim,
  sink: 1.0,
  r: [1.1, 0.65],
  ...LIMB,
  cut,
});

// The ribbed pressure keel, from under the head to under plate 2.
directorate.keel(root, black, {
  x: 3,
  y: -6.3,
  radii: [3.2, 2.4],
  length: 48,
  ribs: { count: 6, mat: steel, tube: 0.35, proud: 0.25, inset: 3 },
  cut,
});

// The file ridge down plates 3 and 2, a metre to starboard of the keel.
const FILE = { z: 1, from: -12, to: -24 };
directorate.fileRidge(root, black, {
  crown,
  ...FILE,
  teeth: 12,
  top: [7.3, 6.2],
  tooth: 0.8,
  rake: 0.3,
  sink: 0.8,
  t: 0.7,
});

// The plectrum limb, raised from plate 2's port flank: the knee outboard of
// the shell, the wrist over the back, the pick's tip over the file.
const HIP = { x: -21, y: 1.5 };
directorate.plectrumLimb(root, { steel, black, tip: horn }, {
  hip: [HIP.x, HIP.y, -(rim(HIP.x, HIP.y) - 0.6)],
  knee: [-19, 9.5, -15.2],
  wrist: [-18.5, 10, -1.2],
  tip: [-19.3, 8.3, 1],
  joints: { hip: 1.3, knee: 1.15, wrist: 0.85 },
  femur: [1.0, 0.85],
  tibia: [0.85, 0.65],
  pick: { r: 1.2, flat: 0.3 },
  cut,
});

// Marginal spines off the three abdomen plates astern of the limb rank.
directorate.rimSpines(root, black, {
  rim,
  spines: [
    { side: 's', x: SEGMENTS[2][0] + 1.2, length: 4.6 },
    { side: 'p', x: SEGMENTS[2][0] - 2.8, length: 4.6 },
    { side: 'p', x: SEGMENTS[1][0] + 1.2, length: 4.2 },
    { side: 's', x: SEGMENTS[1][0] - 1.2, length: 4.2 },
    { side: 's', x: SEGMENTS[0][0] + 2, length: 3.4 },
    { side: 'p', x: SEGMENTS[0][0] + 0.4, length: 3.4 },
  ],
  r: 0.9,
  rake: 0.6,
  cant: 1.05,
  sink: 0.8,
});

// The sounding fan, spread, all of it astern of the stations the measure
// reads waists over (the header). The telson's end is the stern, its bevel
// included.
const FAN = -38;
const BEVEL = 0.35;
directorate.soundingFan(root, { skins: [violet, black, violet], rib: unlit }, {
  at: [FAN, 0],
  t: 0.7,
  bevel: BEVEL,
  telson: {
    length: FAN - STERN - BEVEL,
    root: 1.8,
    tip: 2.8,
    chamfer: 1.0,
    shoulder: 0.75,
    y: 0.5,
  },
  pairs: [
    { length: 10.8, root: 1.8, tip: 2.8, chamfer: 1.0, shoulder: 0.7, spread: 0.63, dz: 2.2, dx: -0.5, y: 0 },
    { length: 19.5, root: 1.8, tip: 3.0, chamfer: 1.1, shoulder: 0.7, spread: 1.26, dz: 3.2, dx: -1.5, y: -0.5 },
  ],
});

// "Under way a dim row along each tergite's edge": unlit studs, each on its
// plate's facet, the port rows 2 m aft of the starboard.
const EDGE = { rim, crown, at: 0.93, size: 0.9, h: 0.35, rest: SHELL };
directorate.rimPhotophores(root, unlit, {
  ...EDGE,
  name: 'edge_row_6',
  ranks: { s: { from: 28.5, pitch: 4, count: 3 }, p: { from: 26.5, pitch: 4, count: 2 } },
});
directorate.rimPhotophores(root, unlit, {
  ...EDGE,
  name: 'edge_row_5',
  ranks: { s: { from: 15, pitch: 4, count: 3 }, p: { from: 13, pitch: 4, count: 3 } },
});
directorate.rimPhotophores(root, unlit, {
  ...EDGE,
  name: 'edge_row_4',
  ranks: { s: { from: -0.5, pitch: 4, count: 2 }, p: { from: -2.5, pitch: 4, count: 2 } },
});

// The photophores: six to starboard and four to port, at 0.7 of the flank's
// half-beam at each station, none within 4 m of one across the keel.
const at = (name, x, side, share = 0.7) => [name, x, 12, (side === 'p' ? -1 : 1) * share * rim(x, 0)];
directorate.photophores(root, crimson, {
  spots: [
    at('photophore_s0', 27, 's'),
    at('photophore_s1', 13, 's'),
    at('photophore_s2', -1, 's'),
    at('photophore_s3', -14, 's'),
    at('photophore_s4', -22.5, 's'),
    at('photophore_s5', -36.5, 's'),
    at('photophore_p0', 20.5, 'p'),
    at('photophore_p1', 6.5, 'p'),
    at('photophore_p2', -6, 'p'),
    at('photophore_p3', -30, 'p'),
  ],
  points: LIGHT,
  rest: SHELL,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'lure-directorate.glb');
