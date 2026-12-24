/**
 * The Lure, the Directorate's — the song, 100 m (docs/units.md; the Lure
 * block of docs/asset-prompts-3d.md Block 3, read with the Directorate
 * FACTION block and docs/factions.md "Silhouette law").
 *
 * "A segmented deep body, domed and jointed: a slender rostrum on the keel
 * with an antenna reaching ahead of the head either side of it and open
 * water between, the port antenna the longer; two unequal eyes on the
 * head's shoulders; three lapped tergites and a jointed abdomen of four
 * lapped plates drawn down toward the stern, the head's prow closed and
 * rounded and every other plate coming out narrow from under the plate
 * ahead and flaring like a bell to a pale lip that stands over the plate
 * astern, its after corners drawn out to points, a waist and a shadow at
 * every join; a rank of folded walking limbs down each flank, paired
 * across the keel, each rooted under its plate's flare and standing clear
 * of the corners, and marginal spines off the abdomen's rims astern of
 * them at different stations each side; a ribbed pressure keel — with the
 * abdomen's last plate spread into a sounding fan: five chitin plates
 * opened wide astern, two a side about a telson, a file ridge down the
 * back of the abdomen's first plate, between its neck and its lip, with a
 * plectrum limb raised over it from the port flank of the plate astern,
 * its knee standing outboard of the shell, the one limb with no partner
 * across the keel, and a resonating bladder in the abdomen forward of the
 * fan, showing through the plate as a dome, a step darker than the plate
 * at rest and paler than it only lit; a spine on the crest of each plate
 * the file does not stand on, leaning to port and to starboard by turns.
 * The fan is an instrument and not a weapon — nothing on it points and
 * nothing on it fires — and the plan is antennae forward and a fan astern,
 * widest at the stern, where the sound leaves it. The model is the hull
 * with its fan spread and the plectrum raised, which is the state it sings
 * in; under way the plates fold into a telson and the limb lies flat.
 * Nearly black at rest, photophores in a pattern that repeats on neither
 * side; under way a dim row along each tergite's edge; singing, sustained
 * glow — the bladder's dome lit through the shell and each plate of the
 * fan lit along its rib — because the song is the loudest thing this hull
 * does, and it is still a band short of a cutter."
 *
 * Accent: the plectrum limb, `plectrum` — raised from the port flank, no partner to starboard.
 *
 * Redrawn in lapped plates (#2271, a hull of #2248's second step). The
 * shell is `lappedShell`, the plate the owner picked on the Thurible
 * (docs/screenshots/issue-2248/target.png; hulls/thurible.mjs). The plan,
 * the antennae, the plectrum, the bladder and the fan are the hull #2027
 * drew, which was seven orbs; "WHAT MOVED" lists what the plate changed.
 *
 * Metre-true at 100 m along +X, the plates' rims on y = 0: the port
 * antenna's point is the bow at +50 and the telson's end the stern at −50,
 * 45.4 m across the fan's outer tips and 19.2 m from the lowest keel rib
 * at −8.2 to the top of the tallest spine. 118 parts, 5,422 triangles,
 * six materials: the navy's `shell_violet`, `shell_black`, `horn_pale`
 * and `weld_steel` (`hullSkins`, #2248), `biolight_unlit` and
 * `biolight_crimson`. The seven orbs and their lips were 2,520 of the
 * 4,922 triangles the hull had; the lapped shell is 3,074, and buys every
 * plate a belly and a wall under its lip.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two antennae**, `antenna_p` and `antenna_s`. Each is a black scape
 *   rooted inside the head at (+26.0, ±6.6), 1.5 m above the rims, 11.1 m
 *   long, splayed 0.51 rad outboard and rising 1 m to an elbow at (+35.7,
 *   ±12.0); and a black whip from the elbow, 7 m at 0.15 rad outboard to
 *   a bend at (+42.6, ±13.0) and from the bend dead ahead and level to
 *   its point (`antenna`). The port whip's point is at +50.0, the bow; the
 *   starboard's at +48.2, 1.8 m short of it. The head's nose is at +36.0,
 *   so the port antenna stands 14.0 m ahead of it and the starboard
 *   12.2 m. The port scape is drawn on radii of 1.25 to 1.1 m and its whip
 *   on 1.1, 0.9 and 0.3; the starboard on 1.15 to 1.0 and 1.0, 0.8 and
 *   0.3.
 * - **A rostrum on the keel**: a black five-sided point 13.5 m long, 2.7 m
 *   across from above at its base, which is 5.0 m inside the head's nose,
 *   its point at +44.5, 8.5 m ahead of the nose.
 * - **Three tergites**, `tergite_6`, `_5` and `_4`, black, violet and
 *   black: 18.5, 16.5 and 15.5 m from fore end to lip on the keel and
 *   28.1, 32.0 and 31.3 m across at the lip, where each is widest, their
 *   crowns 8.2, 9.3 and 9.1 m over the rims there as cut: 1.08 of the
 *   orbs' beams and heights (`FULL`), since a plate is as wide and as
 *   tall as its orb at its lip alone, and drawn at the orbs' own the body
 *   showed 83 % of what the orbs showed from the home camera. The head's
 *   prow is closed and rounded, its nose at x = +36.0. The middle one is
 *   the widest plate.
 * - **Four abdomen plates**, `tergite_3..0`, violet and black turn about:
 *   12.0, 9.3, 8.6 and 7.6 m long and 28.5, 24.2, 20.3 and 15.6 m across
 *   at the lip. Plate 3 is the longest of them because it carries the
 *   file. Plate 0 is the fan's root.
 * - **Six joins.** The lips stand on the keel at x = +17.5, +3.0, −10.5,
 *   −20.5, −28.0 and −35.0, and plate 0's at −41.0. Each plate comes out
 *   1.6 to 2.0 m ahead of the lip before it, at 0.56 of its own lip's beam
 *   or less (`lappedShell` `tuck`; the middle tergite at 0.52), where the
 *   navy's plate comes out at 0.66, and flares to its lip: a bell. Its two
 *   after corners are drawn 1.6 to 3.2 m aft of its lip, plates 3 and
 *   2's 2.1 and 1.8 m (`spur: 0.15`; at the navy's 0.2 their rims folded
 *   back over themselves). Each plate is
 *   three parts and one closed solid: its skin; its pale lip,
 *   `tergite_lip_i`; and `tergite_shade_i`, black, the neck that comes out
 *   from under the lip ahead, the wall under its own lip and its belly,
 *   which is 0.8 of the crown's height deep (`belly`), 7.7 m on the keel
 *   under the middle tergite's lip.
 * - **Two eyes on the head's shoulders**, pale: the port one 2.3 m across
 *   and 2.8 m tall as cut at (+31.3, −5.4), the starboard 1.8 m and 2.2 m
 *   at (+31.6, +6.5), five facets round, outboard of the bow lamp's rank.
 * - **Six dorsal spines**, black, leaned 33° aft and outboard, each 0.22
 *   of its plate's half-beam off the keel but plate 1's, at 0.28, clear of
 *   the bladder: 5 m to starboard on the head at x = +24.0, 6.5 m to port
 *   on the middle tergite at +12.85, 5.5 m to starboard on the after one
 *   at −3.5, then 4.2 m to starboard on plate 2 at −25.8, 3.6 m to port on
 *   plate 1 at −33.2 and 3.2 m to starboard on plate 0 at −39.7. Plate 3
 *   carries the file instead.
 * - **Four limbs a side**, `limb_s0..3` and `limb_p0..3`, black, paired
 *   across the keel and rooted at x = +18.8, +6.3, −7.4 and −18.1, on the
 *   three tergites and the first abdomen plate, under the flare: 0.2 of
 *   its plate's length ahead of the lip, and the head's pair 1.3 m. Each is 10.5 m long, five sides
 *   on radii of 1.1 and 0.65 m, its axis level at y = −2, swept 0.5 rad
 *   forward, its root 2.2 m inside the flank at that height (`limbs`).
 *   The widest pairs, on the middle and after tergites, are 37.1 m
 *   across their tips, 2.6 m outboard of the widest plate's corners a
 *   side.
 * - **A ribbed keel**: a black eleven-sided spar 46 m long from x = +27 to
 *   −19, 5.0 m across from above and 6.3 m deep at its fore end, its
 *   underside at −7.7 and its back at −1.3 forward and −2.1 aft, inside
 *   the plates' bellies, with six steel ribs round it, the lowest at
 *   −8.2. Under the middle tergite's lip its underside is level with the
 *   belly's.
 * - **The file ridge**, `file_ridge`: one black fin 8 m long from
 *   x = −11.3 to −19.3, 0.7 m thick, 1 m to starboard of the keel, on
 *   plate 3's skin between its neck and its lip. Eight teeth 0.8 m tall
 *   at a 1 m pitch on a crest line that rises aft with the plate, from
 *   y = 6.75 to 7.5, about a metre over the shell under it.
 * - **The plectrum limb**, to port. A black hip inside plate 2's flank at
 *   (−23.5, −5.6), 1.5 m above the rims; a steel femur up and outboard to
 *   a black knee at (−18.5, −16.3), 9.4 m above them; a steel tibia back
 *   across the hull to a black wrist at (−14.7, −1.2), 9.9 m above them;
 *   and the pick, a pale cone pressed to 0.3 of its width, from the wrist
 *   down to a tip at (−15.5, +1.0) and y = 8.2 — over the file, 0.3 m
 *   above the tooth under it. The knee's centre stands 2.0 m outboard of
 *   plate 3's corner, the widest shell near it, in the outline.
 * - **Six marginal spines**, `rim_spine_*`, black, on the three plates
 *   astern of the limb rank: 4.6 m long on plate 2, leaving the rim at
 *   x = −24.6 to starboard and −26.2 to port; 4.2 m on plate 1, at −31.4
 *   to port and −32.8 to starboard; on plate 0, 3.4 m at −37.1 to
 *   starboard and 2.6 m at −36.3 to port; raked 0.6 rad aft (`rimSpines`).
 *   Each leaves its own plate's flank clear of the corner ahead of it,
 *   its foot 1.1 m inside the flank, and plate 0's two clear of the fan.
 * - **The bladder**, `bladder_dome`: a black dome on violet plate 1 at
 *   (−31.3, +1.6), 5.2 m long and 5.8 m across as cut, its top 1.3 m over
 *   the shell under its centre, on that plate's skin all round.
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
 *   to 0.92 of the plate's length (`soundingFan`). The telson's root and
 *   the inner pair's lie inside plate 0, under its lip; the outer pair's
 *   stand at the lip, part of each astern of it.
 * - **Fifteen edge studs and ten photophore marks**, below.
 *
 * WHAT IS ROOTED IN WHAT. The whole root end of each scape, of the
 * rostrum and of every limb is inside the shell, and so is the plectrum's
 * hip, measured as 400 points over each cap (`lappedShell` `inside`). The
 * keel's back is inside a plate's belly at every station tried along it.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs lure` reads the baked
 * map: mirror 0.96; three waists of 25, 27 and 27 %, stern to bow, at
 * x = −11.1, +2.1 and +16.8; forked reach 12 %; four limbs to port and
 * three to starboard standing 4 m clear or more. The same command names
 * the nearest plan live. Things the measure asks of the shape, which a
 * later edit can break without any part looking wrong:
 *
 * - **The fan stays astern of x = −35.** The waists are read over the
 *   middle 70 % of the length, and a fan rooted further forward reads as
 *   a stem ahead of it.
 * - **A notch counts from a tenth of the widest body beam, and the widest
 *   is the fan's**, 45.3 m on the map: 4.53 m. The three counted joins
 *   are 5.5, 6.75 and 5.5 m deep. At the navy's `tuck` of 0.66 they read
 *   2.75 to 5.0 m and one counted, which is why this hull's is 0.56 and
 *   the middle tergite's 0.52. The joins at −21.0 and −28.4 are 4.25 and
 *   3.75 m deep and are not counted; either reads about a quarter of its
 *   bulge, in band if a rebake counts it.
 * - **The measure rounds a drawn corner off.** It opens the plan by a
 *   disc 3 % of the length across, and a corner is thinner than that, so
 *   a lip 32 m across reads as a bulge of 25.25 m.
 * - **A part 3 m thick or more (3 % of the length) is read as body.** The
 *   limbs, the scapes and the whips are 2.5 m and under, and the rostrum
 *   2.7 m across, so the keel between the antennae reads as open water
 *   and the reach as forked.
 * - **The limbs are counted from 4 m clear of the shell, corners
 *   included.** Rooted at its plate's middle, as the orbs' were, a limb
 *   swept forward ends beside the corner of the plate ahead: a first
 *   build at 10.5 m read three to port and two to starboard. Rooted
 *   under its own plate's flare it ends abreast of the plate's neck, with
 *   open water inboard.
 * - **The nearest plan** is read live by `plans.mjs`, and the law asks
 *   that it be a hull of this navy. The head's length holds it there: 2 m
 *   shorter, with every hull of the navy in lapped plates, this one lay
 *   nearest the Consortium's Furnace.
 *
 * WHAT MOVED from the orbs, and why:
 *
 * - **The stations.** An orb ran a third of its length under its
 *   neighbour; a plate runs 1.6 to 2 m under the lip ahead. The three
 *   forward lips stand within 1.2 m of where the orbs' joins were, and
 *   each plate's beam and crown at its lip are 1.08 of its orb's. The
 *   head runs 2 m further forward for the plan ("THE PLAN").
 * - **The abdomen's first plate is 12 m long** where its orb was 12.7,
 *   and the three astern of it shorter than their orbs, so that the file
 *   stands on one plate.
 * - **The file is 8 m and eight teeth on plate 3**, where it was 12 m and
 *   twelve teeth over plates 3 and 2. A lapped join is a step 2 m tall,
 *   and a fin over it stood twice as tall astern of the lip as ahead of
 *   it. The plectrum's knee, wrist and pick moved 0.5 to 3.8 m forward
 *   with it and 0.1 m down, the knee 1.1 m further out, and its hip 2.5 m aft, to plate 2's middle.
 * - **A sixth dorsal spine, on plate 2**, which the file no longer stands
 *   on. The six stand at stations of their own and not 1.6 m ahead of
 *   each plate's middle: a spine leans aft, and one abreast of a light on
 *   its own side stood over that light from across the keel.
 * - **The underside.** An orb was as deep under the axis as it was tall
 *   over it, 17.8 m through at the middle tergite. A plate's rims lie on
 *   y = 0 and its belly is 0.8 of its crown, 17.0 m through there. The
 *   keel is 2 m shorter aft, since plate 2's belly does not reach it, and
 *   1.8 m higher: under a belly shallower than an orb's it hung as a bar,
 *   and its blunt fore end showed under the chin.
 * - **The limbs** are 10.5 m for 7.5, rooted 2.2 m inside the flank for
 *   1.0 and at 0.2 of the plate's length ahead of its lip ("THE PLAN").
 * - **The antennae's shoulders** are 2.5 m further aft and 1.9 m nearer
 *   the keel, inside the prow, and each scape that much longer to the
 *   elbow it had. **The rostrum** is 1.5 m longer aft. **The eyes** stand
 *   within a metre of the stations they had, the port one 1.2 m nearer
 *   the keel and the starboard one 0.9 m further from it: where they
 *   were is the prow's rim, or the bow lamp's beam.
 * - **The bladder** is 1.4 m further aft, on plate 1's skin clear of the
 *   lip ahead, and stands 1.3 m proud for 1.8: on the flatter plate a
 *   dome at 1.8 overhung its own foot.
 * - **The marginal spines** stand at stations clear of the drawn corners,
 *   and plate 0's port one is 2.6 m for 3.4, short of the fan.
 * - **The edge studs** on the head stand 2.5 m apart for 4, aft of the
 *   scapes' roots, and all fifteen at 0.86 of the plate's half-beam at
 *   their stations for 0.93 of the orb's: at 0.93 a plate has turned down.
 *
 * THE LIGHT. "Nearly black at rest, photophores in a pattern that repeats
 * on neither side": ten marks, each a rank of three points 0.62 m square
 * and 1.26 m apart (`pointRank`), six down the starboard side and four
 * down the port. Each rank lies on the skin of one plate, clear of its lip
 * and of the lip ahead, at 0.58 of that plate's half-beam at its station
 * (`photophores` on a lapped shell refuses any other).
 *
 * Unpaired, and measured so: the starboard marks stand at x = +31.2, +13,
 * −1, −15.2, −23.8 and −37.6, on plates 6, 5, 4, 3, 2 and 0; the port at
 * +20.5, +6.5, −6 and −31.2, on plates 6, 5, 4 and 1. Every port mark is
 * between two starboard stations, 5.0 to 10.7 m from each, and the port
 * side has none between −6 and −31.2, where the starboard has two.
 * `photophores` `apart` refuses any pair closer than 4 m across the keel.
 * Five stand at the station they had. `photophore_s0`, the bow beam's
 * lamp, stands 4.2 m further forward, on the prow, and the starboard eye
 * outboard of it: at +27, behind the eye and the starboard scape, the
 * head stood in 97 % of its own searchlight, where the orbs stood in
 * 2 %, and from +31.2 the beam is clear. `photophore_s3`, `_s4` and `_p3`
 * stand 1.2 to 1.3 m further aft, where the lip ahead does not stand between
 * their first point and a camera over the bow, and `photophore_s5` 1.1 m
 * further aft, clear of plate 1's corner. All ten stand nearer the keel,
 * by up to 4.7 m: a plate is narrower than its orb was everywhere but at its lip.
 *
 * "Under way a dim row along each tergite's edge": fifteen studs in
 * `biolight_unlit`, 0.9 m square, at 0.86 of the plate's half-beam on the
 * three tergites, each on its plate's facet (`rimPhotophores` `rest`).
 * Eight to starboard, three on the head at a 2.5 m pitch from x = +24.5,
 * three on the middle tergite and two on the after one at a 4 m pitch
 * from +15 and −0.5; seven to port, two, three and two, from +23.2, +13
 * and −2.5. They are cladding, and so are the fan's five ribs and the
 * bladder: the second and third bands are drawn and not lit
 * (docs/models-plan.md §3.2 rule 2).
 *
 * The light audit reads 11 m² facing up at 1.7 times the strength, none
 * hidden and none floating, and the light that shows from above is
 * 100.4 % of what the orbs showed
 * (docs/screenshots/issue-2248/step-1/held.mjs). The bake at E(14) = 1.22
 * read raw E = 4.36 and dimmed it ×0.281 (`tools/hull-maps/models.mjs`,
 * sig 14). The bow beam starts at `photophore_s0`
 * (packages/frontend/src/game/hullLampSeats.ts).
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `eye_p`, `limb_p*`,
 * `rim_spine_p*`, `fan_p*`, `edge_row_*_p*` and `photophore_p*` are all at
 * −z, and so are the plectrum's hip and knee.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed. The shell is no ring the
 * measure reads: the three tergites and plate 3 are fifteen facets from
 * rim to rim and plates 2, 1 and 0 fifteen, thirteen and nine, where the
 * rule's share for a half turn is seven (Block 2c records the exception).
 * The bladder is nine by five; the keel eleven, its ribs eleven and nine
 * round a five-sided tube; the rostrum, the antennae, the limbs, the
 * spines, the plectrum's bones and its pick five; the eyes and the
 * plectrum's three joints five by three. `node
 * tools/hull-models/facets.mjs directorate --parts` names no ring of this
 * hull, and its unlit panels read a median edge of 2.87 m over 77, inside
 * the navy's 1 to 3 m.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 100;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The body, stern first, as `lappedShell` takes a plate: `[its middle, its
 * half-length, its crown's height at the lip, its half-beam there]`. Four
 * abdomen plates growing toward the bow, plate 0 the fan's root, then the
 * three tergites, plate 6 the head. The tergites are 0.6 of their
 * half-beam tall and the abdomen 0.5.
 */
/**
 * Every plate's crown and half-beam beside its orb's. At the orbs' own
 * (1) the lapped body showed 83 % of what the orbs showed from the home
 * camera: a plate is as wide and as tall as its orb at its lip alone.
 */
const FULL = 1.08;
const SEGMENTS = [
  [-37.2, 3.8, 3.6, 7.2, { early: 0.7 }],
  [-30.7, 4.3, 4.7, 9.4],
  [-23.35, 4.65, 5.6, 11.2, { spur: 0.15 }],
  [-14.5, 6.0, 6.6, 13.2, { spur: 0.15 }],
  [-2.75, 7.75, 8.7, 14.5],
  [11.25, 8.25, 8.9, 14.8, { tuck: 0.52 }],
  [26.75, 9.25, 7.8, 13],
].map(([x, sx, sy, sz, own = {}]) => [x, sx, FULL * sy, FULL * sz, own]);

const SHELL = directorate.lappedShell({ segments: SEGMENTS, tuck: 0.56, belly: 0.8, cut });
/** The shell's height over a plan point, the half-beam of the plate that shows on the keel at a station, and the outermost shell at a height. */
const { crown, rim, flank } = SHELL;

const { violet, black, horn, steel } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 1.4, shell: SHELL });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);
const unlit = directorate.ink.biolightUnlit();

const root = new THREE.Group();
root.name = 'directorate_lure';

// Seven lapped plates, black and violet turn about from the stern, each
// trailing a pale lip over the plate astern. Black first, so that plate 1,
// under the bladder, is violet (the header).
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL, { black: 'even' });

// The rostrum, on the keel between the antennae: its base is inside the head.
const ROSTRUM = { tip: 44.5, r: 1.5, length: 13.5 };
directorate.rostrum(root, black, { ...ROSTRUM, cut });

// The antennae, each by its own call (`antenna`) on its own radii: the port
// one the longer, its point the bow.
const ANTENNAE = {
  p: { scape: [1.25, 1.1], whip: [1.1, 0.9, 0.3], to: BOW },
  s: { scape: [1.15, 1.0], whip: [1.0, 0.8, 0.3], to: BOW - 1.8 },
};
// Each scape roots inside the head and runs to the elbow it had.
const SHOULDER = [26, 1.5, 6.6];
const ELBOW = [35.7, 12.0];
const SCAPE = {
  length: Math.hypot(ELBOW[0] - SHOULDER[0], ELBOW[1] - SHOULDER[2]),
  splay: Math.atan2(ELBOW[1] - SHOULDER[2], ELBOW[0] - SHOULDER[0]),
};
for (const side of ['p', 's'])
  directorate.antenna(root, { scape: black, whip: black }, {
    side,
    shoulder: SHOULDER,
    scape: { r: ANTENNAE[side].scape, ...SCAPE, rise: 1 },
    whip: { r: ANTENNAE[side].whip, length: 7, splay: 0.15, to: ANTENNAE[side].to },
  });

// Two eyes on the head's shoulders, the port one the larger.
directorate.eyes(root, horn, {
  cut,
  eyes: [
    ['eye_p', 1.4, { at: [31.3, crown(31.3, -5.4) - 0.2, -5.4] }],
    ['eye_s', 1.1, { at: [31.6, crown(31.6, 6.5) - 0.2, 6.5] }],
  ],
});

// The resonating bladder, showing through plate 1 as a dome: black on violet,
// 1.6 m to starboard of the keel, its top `proud` of the shell under its
// centre. No lamp (the header).
const BLADDER = { x: -31.3, z: 1.6, r: 2.8, squash: 0.64, proud: 1.3 };
directorate.bladderDome(root, black, {
  x: BLADDER.x,
  z: BLADDER.z,
  r: BLADDER.r,
  squash: BLADDER.squash,
  y: crown(BLADDER.x, BLADDER.z) - BLADDER.r * BLADDER.squash + BLADDER.proud,
  cut,
});

// A spine on the crest of every plate but the one the file stands on,
// leaning aft and to starboard and port by turns down the hull, the one
// astern of the file to starboard as the one ahead of it is, away from the
// plectrum: `[plate, side, length, station, share of the half-beam]`, +1
// starboard. A spine leans aft, so one abreast of a light on its own side,
// or up to 3.5 m ahead of it, stands over that light from across the keel:
// each stands astern of its plate's light on that side, or 6 m ahead.
directorate.spineRank(root, {
  name: 'dorsal_spine',
  on: SHELL.rest,
  spines: [
    [6, 1, 5, 24, 0.22],
    [5, -1, 6.5, 12.85, 0.22],
    [4, 1, 5.5, -3.5, 0.22],
    [2, 1, 4.2, -25.8, 0.22],
    [1, -1, 3.6, -33.2, 0.28],
    [0, 1, 3.2, -39.7, 0.22],
  ].map(([i, side, length, sx, share], k) => {
    const z = side * share * SEGMENTS[i][3];
    return [k, black, 0.8, length, [sx, crown(sx, z), z], [-0.5, 0.84, 0.2 * side]];
  }),
});

// The limb ranks: four a side, a pair on each tergite and one on the first
// abdomen plate, rooted 0.2 of the plate's length ahead of its lip, under
// the flare. `limbs` takes a limb's
// centre and asks the flank half a length back along the fold, so each
// centre is set that far ahead of its root.
const LIMB = { length: 10.5, fold: 0.5 };
const LIMB_ROOTS = [6, 5, 4, 3].map((i, k) => SEGMENTS[i][0] - 0.6 * SEGMENTS[i][1] - (k ? 0 : 2.4));
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -2,
  rim: flank,
  sink: 2.2,
  r: [1.1, 0.65],
  ...LIMB,
  cut,
});

// The ribbed pressure keel, from under the head to under plate 3's lip,
// its back and most of its depth inside the bellies.
directorate.keel(root, black, {
  x: 4,
  y: -4.5,
  radii: [3.2, 2.4],
  length: 46,
  ribs: { count: 6, mat: steel, tube: 0.35, proud: 0.25, inset: 3 },
  cut,
});

// The file ridge down plate 3, between its neck and its lip, a metre to
// starboard of the keel.
const FILE = { z: 1, from: -11.3, to: -19.3 };
directorate.fileRidge(root, black, {
  crown,
  ...FILE,
  teeth: 8,
  top: [6.75, 7.5],
  tooth: 0.8,
  rake: 0.3,
  sink: 0.8,
  t: 0.7,
});

// The plectrum limb, raised from plate 2's port flank: the knee outboard of
// the shell, the wrist over the back, the pick's tip over the file.
const HIP = { x: -23.5, y: 1.5, sink: 1.8 };
directorate.plectrumLimb(root, { steel, black, tip: horn }, {
  hip: [HIP.x, HIP.y, -(rim(HIP.x, HIP.y) - HIP.sink)],
  knee: [-18.5, 9.4, -16.3],
  wrist: [-14.7, 9.9, -1.2],
  tip: [-15.5, 8.2, 1],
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
    { side: 's', x: -24.6, length: 4.6 },
    { side: 'p', x: -26.2, length: 4.6 },
    { side: 'p', x: -31.4, length: 4.2 },
    { side: 's', x: -32.8, length: 4.2 },
    { side: 's', x: -37.1, length: 3.4 },
    { side: 'p', x: -36.3, length: 2.6 },
  ],
  r: 0.9,
  rake: 0.6,
  cant: 1.05,
  sink: 1.1,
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
// plate's facet, the port rows 1.3 to 2 m aft of the starboard.
const EDGE = { rim, crown, at: 0.86, size: 0.9, h: 0.35, rest: SHELL.rest };
directorate.rimPhotophores(root, unlit, {
  ...EDGE,
  name: 'edge_row_6',
  ranks: { s: { from: 24.5, pitch: 2.5, count: 3 }, p: { from: 23.2, pitch: 2.5, count: 2 } },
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

// The photophores: six to starboard and four to port, at 0.58 of the plate's
// half-beam at each station, none within 4 m of one across the keel.
const at = (name, x, side, share = 0.58) => [name, x, 12, (side === 'p' ? -1 : 1) * share * rim(x)];
directorate.photophores(root, crimson, {
  spots: [
    at('photophore_s0', 31.2, 's'),
    at('photophore_s1', 13, 's'),
    at('photophore_s2', -1, 's'),
    at('photophore_s3', -15.2, 's'),
    at('photophore_s4', -23.8, 's'),
    at('photophore_s5', -37.6, 's'),
    at('photophore_p0', 20.5, 'p'),
    at('photophore_p1', 6.5, 'p'),
    at('photophore_p2', -6, 'p'),
    at('photophore_p3', -31.2, 'p'),
  ],
  points: LIGHT,
  rest: SHELL.rest,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'lure-directorate.glb');
