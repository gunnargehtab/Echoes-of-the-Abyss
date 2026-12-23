/**
 * The Verger — the Directorate's cohort transport, 100 m (docs/units.md,
 * "The transports"; the Verger block of docs/asset-prompts-3d.md Block 3,
 * read with the Directorate FACTION block and docs/factions.md "Silhouette
 * law").
 *
 * "The cohort's way down, 100 m — four berths of hull taken below the Shelf
 * line at PR-3 (SIG 14 idle, 26 cruise, 38 with a full hold; no weapon; 800
 * hull). A deep-pressure hull, ribbed and domed like the Precentor's: a head
 * plate, four bay plates behind it, overlapping, a waist at each of the
 * three joins between them, the two amidships plates the widest, and a stern
 * plate drawn down to a single ducted drive. A short rostrum on the keel
 * with an antenna reaching ahead of the head either side of it and open
 * water between: the port antenna the hydrophone comb, the heavier, a rank
 * of spines down its outboard edge as the Precentor's boom carries them, and
 * the starboard a bare feeler. A listening dome forward. Four cohort bays
 * set into its belly behind pressure hatches low on the flanks, one to a bay
 * plate, alternating sides. A rank of four walking limbs down each flank,
 * paired across the keel, one pair to a bay plate, rooted ahead of the bay
 * and held out nearly square to the hull, clear of the shell. Ballast tanks
 * flanking a heavy keel. Lit low and cold at the hatch rims and at a boss on
 * the dome's crown; the doors behind the rims stay dark until the bays are
 * occupied, when they glow through their hatches."
 *
 * Accent: the hydrophone comb, `antenna_p` — the port antenna, the only one with a rank of spines.
 *
 * Redrawn (#2027, a hull of #2023's rollout). The model before it was the
 * first Directorate hull built rather than ported (#783; docs/models-plan.md
 * §3.1), to the block as it then stood: "ribbed and domed like the
 * Precentor's", six plates behind a fat rostrum, and "no walking limbs: the
 * block names none". The law's measure read that as three waists in band
 * and nothing else of the navy's rule: no reach, no limb either side and no
 * accent. The block was amended to the law first and this file answers the
 * amended block; every number below is a shape decision, and "WHAT THE
 * BLOCK DID NOT SAY" lists them. The hull carried no faction lock when it
 * was written (§3.4) and is the Directorate's alone since #1582; the three
 * dormant variants keep the plan they were given.
 *
 * Metre-true at 100 m along +X, the hull axis at y = 0: the port antenna's
 * point is the bow at +50 and the duct's mouth the stern at −50, 57.1 m
 * across the tips of the widest limb pairs and 36.5 m from the keel's
 * underside to the tip of the tallest spine. 95 parts, 5,114 triangles, six
 * finishes: the navy's `shell_violet`, `shell_black`, `horn_pale` and
 * `weld_steel` (`hullSkins`, #2248), `biolight_unlit`, and
 * `biolight_crimson` at two strengths, 1 on the rims and the boss and 1.7
 * on the marks.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two antennae**, `antenna_p` and `antenna_s`. Each is a black scape
 *   rooted in the head at (+32, ±7.5), 1.5 m above the axis, 5 m long,
 *   splayed 0.5 rad outboard and rising 0.8 m to an elbow at (+36.4,
 *   ±9.9); and a black whip from the elbow, 4 m at 0.1 rad outboard to a
 *   bend at (+40.4, ±10.3) and from the bend dead ahead and level to its
 *   point (`antenna`). The port whip's point is at +50.0, the bow; the
 *   starboard's at +49.4. The head's nose is at +36.6, so the port antenna
 *   stands 13.4 m ahead of it and the starboard 12.8 m. The port scape is
 *   drawn on radii of 1.2 to 1.1 m and its whip on 1.1, 1.0 and 0.45; the
 *   starboard on 1.0 to 0.85 and 0.85, 0.7 and 0.3. As cut the two whips
 *   are 18.0 m apart where they are nearest, with nothing between them but
 *   the rostrum.
 * - **The hydrophone comb**, `antenna_p_hydrophone_0..4`: five pale
 *   five-sided spines off the port whip's outboard side, level with it, at
 *   a 1.7 m pitch from 0.3 m ahead of the bend (x = +40.7 to +47.5), each
 *   pointing outboard and raked 0.45 rad ahead of square, 6.5 m long at
 *   the bend down to 4.0 m at the point, 1.3 m across at the root
 *   (`antenna` `comb`). The longest ends 5.0 m outboard of the whip's own
 *   edge; the foremost ends 0.8 m short of the bow. The starboard whip
 *   carries none.
 * - **A rostrum on the keel**: a black five-sided point 9 m long and 2.4 m
 *   across from above at its base, which is 3.6 m inside the head's nose,
 *   its point at +42.0, 5.4 m ahead of the nose and 8.0 m short of the bow.
 * - **Six tergites**, `tergite_5..0`, the head, four bay plates and the
 *   stern plate, black and violet by turns from the head: orbs 15.4, 23.1,
 *   26.0, 26.0, 23.1 and 18.3 m long and 23.3, 36.8, 42.7, 42.7, 34.9 and
 *   24.2 m across as cut, 14.0, 22.8, 26.4, 26.4, 21.6 and 15.0 m deep.
 *   The two amidships bay plates match and are the widest. Each plate
 *   overlaps the one ahead of it, by 9.2, 11.1, 11.0, 9.6 and 10.3 m as
 *   cut, bow to stern.
 * - **Six seams**, `tergite_seam_5..0`, black: each plate carries one at
 *   0.8 of its half-length forward, 5.4 to 9.1 m long as cut, 0.9 of its
 *   plate's beam and 1.2 of its depth, so it stands 1.5 to 2.6 m proud of
 *   its plate above and below — the Precentor's rib. At the sides the
 *   three aft seams stay inside the plan, and the three forward ones,
 *   `tergite_seam_3..5`, stand 1.4, 5.1 and 9.25 m outboard of every
 *   plate, as the model before drew the last two (5.1 and 9.15 m). The
 *   head's seam is the nose. The forward four carry a pale line along the
 *   crest, `tergite_crest_2..5`, inside the seam's beam (#2248). The plate
 *   ahead buries the other two, where a line showed in scraps or not at all.
 * - **The listening dome**, violet: 12.5 m long and 12.6 m across as cut,
 *   centred at x = +21.5 on the keel, its top 16.5 m above the axis. It
 *   sits across the join of the forward bay plate and the head, on both
 *   plates and on the seams of plates 3 and 4. Six black five-sided studs
 *   3.2 m long stand round it, and on its crown the lit boss,
 *   `dome_crown`: 2.5 by 2.6 m as cut, facing straight up, its top at
 *   16.8 m. Behind it and to port, `dome_aft`: a violet dome 5.9 m long
 *   and 6.0 m across at (+9.5, −5), its top at 13.9 m, on plate 3 and its
 *   seam.
 * - **Four dorsal spines**, black, five-sided, raked 0.35 rad forward,
 *   alternating sides down the hull: 8 m at (+7, +4) on plate 3, 8 m at
 *   (−9, −3) on plate 2, 7 m at (−26, +4) on plate 1 and 5 m at (−37.5,
 *   −3) on the stern plate. The tallest tip is 19.7 m above the axis.
 * - **Eight shoulder spines**, black, a pair on each of the four aft
 *   plates, 4.5 to 6.5 m long, the port one 2 m aft of its plate's centre
 *   and the starboard 1 m ahead of it, six and five tenths of the
 *   half-beam out by turns, the port one of each pair the longer by a
 *   metre (`spineRank`).
 * - **Four hatches**, `hatch_s0`, `hatch_p1`, `hatch_s2` and `hatch_p3`,
 *   numbered from the stern, one at the centre of each bay plate (x = −26,
 *   −11, +4 and +17.5), alternating sides from starboard, 2 m below the
 *   axis: a steel collar 6.8 m long from above standing 1.8 m proud of the
 *   shell, a door in the unlit finish, a lit rim and two black dogs. The
 *   rims reach 20.6, 24.5, 24.5 and 21.6 m off the keel.
 * - **Four limbs a side**, `limb_s0..3` and `limb_p0..3`, black, paired
 *   across the keel and rooted at x = −20.5, −5.5, +9.5 and +23: 5.5 m
 *   ahead of each bay plate's centre, a limb's box 0.8 m ahead of the
 *   collar's on the side that has one and 0.6 m ahead of its forward
 *   dog's. No limb touches a hatch (`contacts.mjs`). Each is 10 m long,
 *   five sides on radii of 1.35 and 0.8 m, its axis level at y = −2, swept
 *   0.22 rad forward of square, its root sunk 1.2 m into the flank
 *   (`limbs`). The tips are 24.4, 28.5, 28.5 and 25.3 m off the keel,
 *   stern to bow: 57.1 m across the two amidships pairs.
 * - **The keel**: a black eleven-sided spar 59 m long from x = −32.5 to
 *   +26.5, 6.0 m across from above and 7.5 m deep, its underside at
 *   −16.8, under the four bay plates.
 * - **Two ballast tanks**, steel capsules 5.5 m across either side of the
 *   keel, 9.4 to 14.8 m below the axis: the starboard 43.6 m long from
 *   x = −33.8 to +9.8, the port 39.6 m from −24.8 to +14.8.
 * - **The ducted drive**: a violet duct 12.9 m across over the last 10 m of
 *   the hull, a black hub and three steel vanes inside it.
 * - **Four photophore marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs verger` read the baked map
 * on 6 December 2026: mirror 0.93; three waists of 16, 24 and 19 %, stern
 * to bow, at x = −21.8, −3.6 and +12.3; forked reach 13 %; four limbs a
 * side standing 5.2 to 8.5 m clear to port and 5.7 to 8.2 m to starboard;
 * nearest plan the Directorate's Succentor, and the first plan of another
 * navy the Consortium's Freighter since #2030 redrew it (its Bulwark
 * before, since #2029 redrew its Harvester); the same command reads the
 * nearest plan live. Five things the measure asks of the shape,
 * which a later edit can break without any part looking wrong:
 *
 * - **A part 3 m thick or more (3 % of the length) is read as body.** The
 *   limbs are drawn on a radius of 1.35 m at the root, the scapes and
 *   whips are 2.4 m across and under, the comb's spines 1.3 m and the
 *   rostrum 2.4 m, so the limbs read as limbs and the keel between the
 *   antennae as open water. The model before this one carried a rostrum
 *   10 m across to the bow: body, and no fork.
 * - **The reach is counted ahead of the body's nose**, +36.6, where the
 *   model before had it at +44.2. A longer head eats the reach metre for
 *   metre.
 * - **A notch counts from a tenth of the widest body beam**, which is
 *   46.0 m across the amidships plates and a hatch collar: 4.60 m. The
 *   three joins between the bay plates are 6.3, 11.0 and 7.8 m deep. The
 *   join behind the head, at +24.8, is 4.5 m deep and reads 14 %, in band
 *   if a rebake counts it; the one ahead of the stern plate, at −34.8, is
 *   0.5 m, and a notch at +32.3, where the scapes leave the head, 2.5 m.
 *   So the block's "a waist at each of the three joins between them" is
 *   the bay plates' three joins and no more.
 * - **The limbs are counted only from 4 m clear**, and a hatch collar is
 *   body. The least reads 5.2 m. In an earlier build a limb beside the
 *   next plate's collar read 3.6 m and was not counted; the plates were
 *   respaced and the limbs drawn 10 m long at 0.22 rad for it.
 * - **The nearest plan is a Directorate hull.** With the two aft plates
 *   as broad as the model before drew them, 31.0 and 36.8 m, the Treble
 *   led the Consortium's Harvester, as it then was, by a hair: they are
 *   24.2 and 34.9 m across for a wider one.
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **Where the belly is** (#783). The chart bakes straight down and the
 *   conn view looks down at 55°, and a hatch on the underside of a hull is
 *   seen by neither. So the bays open low on the flanks, each hatch seated
 *   2 m below the axis where the shell faces outboard and down. The rim is
 *   the lit part, a torus, because a ring has a face at every angle: its
 *   top arc stands outboard of its plate's widest beam, where the bake
 *   counts it. The door behind it is clad in the lamp family's unlit
 *   finish and never lit: "they glow through their hatches" is a later
 *   band, and a later band is cladding, not a lamp (docs/models-plan.md
 *   §3.2).
 * - **What the dome lit means** (#783). Not the dome as a lamp, which at
 *   12.6 m across would be the whole light budget of a hull that idles at
 *   SIG 14, but the boss on its crown, the chart's one upward emitter
 *   (§3.2, rule 5). The dome under it is unlit shell, as the
 *   Precentor's is.
 * - **Antennae with a comb, not hairs and not claws.** The law allows
 *   either reach. This hull carries no weapon, so it has no claw; the Lure
 *   reaches with two bare whips set wider apart, and this one with two
 *   booms 18 m apart, one of them a rank of spines. "The Precentor's boom" is
 *   the block's own likeness.
 * - **Which antenna is the comb**: the port one, which is also the
 *   heavier and whose point is the bow. The starboard's is 0.6 m short of
 *   it.
 * - **The plates' sizes, and that the stern plate tapers.** The block
 *   gives a head, four bay plates and a stern plate and no measure. The
 *   stern plate is 0.69 of the beam of the plate ahead of it, for the
 *   nearest-plan lead above.
 * - **The rostrum is slender**, where the model before drew a cone 10 m
 *   across at the base. It was red until #2248, so as not to be lost against
 *   the head's black seam from above. It is black now, as every hull's of
 *   the navy is, and 5.4 m of it stands ahead of the seam in open water.
 * - **Where the limbs root**: ahead of each bay, since the collar takes
 *   the plate's centre on one side, and both limbs of a pair root at the
 *   one station. The aftermost pair's roots touch plate 2 as well as
 *   plate 1, at the join.
 * - **How square the limbs stand**: 0.22 rad forward, where the Lure's
 *   fold further. The block's "nearly square" is this.
 * - **The keel is 59 m**, where it was 76: it ends under plate 1, since a
 *   tapered stern plate no longer covers it.
 * - **The seam is the Precentor's rib**, where the other three hulls of
 *   this rollout draw the Dredge's ridge, moved. The block says "ribbed …
 *   like the Precentor's", and the rib is 0.9 of its plate's beam and its
 *   centre 2.5 to 5.4 m ahead of each of the three counted joins, which
 *   read 6.3 to 11.0 m deep with it in place.
 * - **The spines and the aft dome** are as #783 and #919 placed them,
 *   moved with their plates, but for three. The starboard shoulder spine
 *   of each pair was 3 m ahead of its plate's centre and is 1 m, so that
 *   the stern plate's stands on the stern plate. `dorsal_spine_0` was
 *   4 m aft of its plate's centre and 6 m long and is 1 m aft and 5 m,
 *   clear of the duct. `dome_aft` was 7 m ahead of plate 3's centre and
 *   is 5.5 m: it moved 1.5 m with the listening dome, not with its plate.
 *
 * THE LIGHT. "Lit low and cold at the hatch rims and at a boss on the
 * dome's crown", and the band table's "nearly black; navigation marks
 * only" for a hull that idles at SIG 14: nine lit parts. Four rims; the
 * crown boss; and four photophore marks on the crowns, each a rank of
 * three points 0.49 m square and 0.99 m apart since #2248 (`pointRank`),
 * where a pad 1.1 m square stood, at (−41, +4) on the stern plate, (−22, −7) on
 * plate 1, (−5, +8) on plate 2 and (+33.9, −6) on the head's seam, that rank
 * lying along the seam: port and starboard by turns, none answering another across the keel. Nothing
 * astern is lit: the block puts no light on the drive.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 21.5 m²
 * facing up, none hidden and none floating, the rims and the crown 18.4 of
 * it as they were. The bake at E(14) = 1.22 read raw E = 5.33 and dimmed it
 * ×0.229 (`tools/hull-maps/models.mjs`, sig 14). With the marks as pads it
 * read 22.4 m², 5.80 and ×0.211.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p` and its comb, `hatch_p1`,
 * `hatch_p3` and `limb_p*` are at −z, and so is `dome_aft`.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the six plates and their
 * seams fifteen round and seven down; the dome fifteen by seven, the aft
 * dome nine by five and the crown boss five by three; the hatch rims and
 * collars eleven and the doors nine; the keel and the drive's hub eleven
 * and its duct fifteen; the rostrum, the antennae, the comb, the limbs and
 * every spine five, and the dogs four. `node tools/hull-models/facets.mjs
 * directorate --parts` names two rings of this hull, as it did before: the
 * two ballast capsules' caps, twelve a turn where the rule's share at
 * 2.8 m is nine, since a capsule draws its two caps to an even count
 * (#1371). It reads the unlit panels at a median edge of 3.60 m over 63,
 * past the navy's 1 to 3 m. They read 2.0 m over 59 until #2248, whose four
 * pale lines are long plates and joined the count (docs/asset-prompts-3d.md,
 * "The Directorate's hull finish").
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 100;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The six tergites, stern first: `[x, half-length, half-height, half-beam]`,
 * the scales the orbs are drawn at. Height is 0.6 of the beam (the head
 * 0.58): a pressure hull is round in section. Plate 0 is the stern plate,
 * plates 1 to 4 carry the bays and plate 5 is the head; the two amidships
 * plates match. The stations and beams are what the measure's waists, reach
 * and nearest plan rest on (the header, "THE PLAN").
 */
const SEGMENTS = [
  [-36.5, 9.5, 7.5, 12.5],
  [-26, 12, 10.8, 18],
  [-11, 13.5, 13.2, 22],
  [4, 13.5, 13.2, 22],
  [17.5, 12, 11.4, 19],
  [27.5, 8, 7, 12],
];
const HEAD = SEGMENTS.length - 1;
/** The lips a pale line runs along: the first two are buried by the plate ahead. */
const CRESTS = [2, 3, 4, 5];
/** The four plates that carry a bay and a limb pair. */
const BAYS = [1, 2, 3, 4];

/** The Precentor's seam, on the Precentor's rule (hulls/precentor.mjs). */
const SEAM = { at: 0.8, size: [0.35, 0.72, 0.9], tallOf: 'beam' };

/** Where the shell is at `(x, z)`, seams included, and its flank at `(x, y)`. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, SEAM);
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, SEAM);

const { violet, black, horn, steel } = directorate.hullSkins();
const crimson = directorate.ink.biolightCrimson();
const LIGHT = directorate.pointRank({
  size: 1.1,
  shell: SEGMENTS,
  across: ['photophore_3'],
});
const points = directorate.ink.biolightCrimson(LIGHT.strength);
const unlit = directorate.ink.biolightUnlit();

const root = new THREE.Group();
root.name = 'directorate_verger';

// The body: six plates, violet and black by turns from the stern, each with
// the Precentor's seam standing proud as a rib and a pale line along it.
directorate.tergites(root, { violet, red: black, black, edge: horn }, {
  segments: SEGMENTS,
  seam: SEAM,
  crests: CRESTS,
  cut,
});

// A short rostrum on the keel, between the antennae, its base inside the
// head's seam. Under 3 m across, or the measure reads it as body and the
// reach as unforked.
const ROSTRUM = { tip: 42, r: 1.3, length: 9 };
directorate.rostrum(root, black, { ...ROSTRUM, cut });

// The antennae, each by its own call (`antenna`): the port one the
// hydrophone comb — the accent — the heavier, its point the bow; the
// starboard one a bare feeler 0.6 m short of it. The comb's foremost spine
// is raked ahead, and `metreTrue` refuses the hull if its box passes the bow.
const SHOULDER = [32, 1.5, 7.5];
directorate.antenna(root, { scape: black, whip: black }, {
  side: 'p',
  shoulder: SHOULDER,
  scape: { r: [1.2, 1.1], length: 5, splay: 0.5, rise: 0.8 },
  whip: { r: [1.1, 1.0, 0.45], length: 4, splay: 0.1, to: BOW },
  comb: { count: 5, from: 0.3, pitch: 1.7, lengths: [6.5, 4], r: 0.65, rake: 0.45, mat: horn },
});
directorate.antenna(root, { scape: black, whip: black }, {
  side: 's',
  shoulder: SHOULDER,
  scape: { r: [1.0, 0.85], length: 5, splay: 0.5, rise: 0.8 },
  whip: { r: [0.85, 0.7, 0.3], length: 4, splay: 0.1, to: BOW - 0.6 },
});

// The listening dome forward, across the join of plate 4 and the head,
// studded with six five-sided spines, with the smaller violet dome behind
// it on plate 3, off the centreline to port; and on its crown the lit boss
// that is the chart's upward emitter (the header).
directorate.listeningDome(root, { red: violet, violet, black, crimson }, {
  x: 21.5,
  y: 11,
  r: 6.5,
  ry: 5.5,
  studs: { radius: 4, lift: 4 },
  aft: { x: 9.5, y: crown(9.5, -5) - 0.4, z: -5, r: 3.2, ry: 2.6 },
  crown: { r: 1.6, ry: 0.6 },
  cut,
});

// Four dorsal spines on the four aft plates, alternating sides, numbered
// from the stern, raked 0.35 forward and cut five-sided, each with its base
// a metre into the shell. `dorsalSpines` refuses a mirrored pair; this rank
// never offers one. The first stands a metre aft of its plate's centre,
// clear of the duct.
const spine = (x, z, length) => [x, crown(x, z) + length / 2 - 1, z, length];
directorate.dorsalSpines(root, black, {
  spines: [spine(-37.5, -3, 5), spine(-26, 4, 7), spine(-9, -3, 8), spine(7, 4, 8)],
  r: 0.85,
  rake: -0.35,
});

// Eight shoulder spines on the four aft plates (#919, the panel pass): a
// pair a plate, six and five tenths of the half-beam out by turns, the port
// one two metres aft of the plate's centre and the starboard one a metre
// forward, the port the longer by a metre, so no pair mirrors; each seated
// on its plate or seam (`spineRank`; kit.mjs `seat`).
directorate.spineRank(root, {
  name: 'shoulder_spine',
  on: [0, 1, 2, 3].flatMap((i) => [`tergite_${i}`, `tergite_seam_${i}`]),
  spines: [
    // [plate, side, tenths of the half-beam, length]
    [0, -1, 0.6, 5.5],
    [0, 1, 0.5, 4.5],
    [1, -1, 0.5, 6],
    [1, 1, 0.6, 5],
    [2, -1, 0.6, 6.5],
    [2, 1, 0.5, 5.5],
    [3, -1, 0.5, 6],
    [3, 1, 0.6, 5],
  ].map(([i, sgn, f, length], n) => {
    const [x, , sy, sz] = SEGMENTS[i];
    return [n, black, 0.6, length, [x + (sgn < 0 ? -2 : 1), sy, sgn * f * sz], [0.3, 1, sgn * 0.55]];
  }),
});

// The four cohort bays: one hatch a bay plate, at the plate's widest
// station, alternating sides from starboard and numbered from the stern,
// 2 m below the axis. Steel collar, dark door, lit rim, two black dogs.
directorate.pressureHatches(root, { collar: steel, door: unlit, rim: crimson, black }, {
  segments: SEGMENTS,
  y: -2,
  r: 3,
  proud: 1.8,
  hatches: BAYS.map((plate, k) => ({ side: k % 2 ? 'p' : 's', plate })),
  cut,
});

// The limb ranks: four a side, a pair on each bay plate, rooted `LIMB.dx`
// ahead of the plate's centre, which is clear of the hatch collar there.
// `limbs` takes a limb's centre and asks the flank half a length back along
// the fold, so each centre is set that far ahead of its root.
const LIMB = { length: 10, fold: 0.22, dx: 5.5 };
const LIMB_ROOTS = BAYS.map((i) => SEGMENTS[i][0] + LIMB.dx);
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -2,
  rim,
  sink: 1.2,
  r: [1.35, 0.8],
  length: LIMB.length,
  fold: LIMB.fold,
  cut,
});

// The heavy keel under the four bay plates, and the two ballast tanks
// flanking it, steel capsules either side of it: the starboard one the
// longer and further aft, so the pair never mirrors.
directorate.keel(root, black, { x: -3, y: -13, radii: [3.4, 3.8], length: 59, cut });
directorate.ballastTanks(root, steel, {
  cut,
  tanks: [
    { r: 2.8, length: 38, ...directorate.laid([-12, -12, 8.5], [0, 0, Math.PI / 2]) },
    { r: 2.8, length: 34, ...directorate.laid([-5, -12, -8], [0, 0, Math.PI / 2]) },
  ],
});

// The single ducted drive: a duct running 10 m forward from the stern at
// −50; inside it a black hub and three steel vanes at 120°. Dark: the block
// lights nothing astern.
directorate.ductedDrive(root, { duct: violet, hub: black, vane: steel }, {
  stern: STERN,
  length: 10,
  r: 6.5,
  hub: { tip: STERN + 1, r: 3.8, length: 10 },
  vanes: { count: 3, phase: 0.5 },
  cut,
});

// "Nearly black; navigation marks only": four photophores on the crowns,
// each three points (`pointRank`) seated on the shell (seams included) and none answering another
// across the keel.
const SHELL = [
  ...SEGMENTS.flatMap((_, i) => [`tergite_${i}`, `tergite_seam_${i}`]),
  ...CRESTS.map((i) => `tergite_crest_${i}`),
];
const mark = (name, x, z) => [name, x, crown(x, z), z];
directorate.photophores(root, points, {
  spots: [
    mark('photophore_0', -41, 4),
    mark('photophore_1', -22, -7),
    mark('photophore_2', -5, 8),
    mark('photophore_3', 33.9, -6),
  ],
  points: LIGHT,
  rest: SHELL,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'verger-directorate.glb');
