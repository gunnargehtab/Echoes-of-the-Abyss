/**
 * The Light Scout, the Directorate's — 60 m (docs/units.md; the Light Scout
 * block of docs/asset-prompts-3d.md Block 3, read with the Directorate
 * FACTION block, the Directorate's SIZE CLASS block and docs/factions.md
 * "Silhouette law").
 *
 * "Tiny, very fast recon vessel, fragile and nearly silent (SIG 6 idle).
 * Sleek darting silhouette built for kelp and thermal-vein cover; nearly
 * black, navigation marks only" — said the Directorate's way: "in plan,
 * overlapping curved shell segments with a waist between each, never
 * boxes; paired claws, antennae or planted limbs reaching ahead of the
 * head with open water between them; a rank of limbs down each flank,
 * paired across the keel and standing at least 4 m clear; photophores
 * unpaired", and by the SIZE CLASS block "two bare whip antennae, each
 * reaching ahead of the head for a fifth of the hull's length or more,
 * with no hand and no spine on them."
 *
 * Accent: the long whip, `antenna_p` — the port antenna, its point 3 m ahead of the starboard's.
 *
 * Built rather than ported (#2075, a hull of #2023's rollout). Until then
 * this file was a port of the approved export: five box plates butted
 * along the keel behind a wedge of a rostrum whose point was the bow, two
 * antennae raked back over the head, two limbs folded under the flanks
 * and a telson of four rolled boxes, 32 parts and 468 triangles. The
 * law's measure read that as a mirror of 0.845, no waist, no reach, no
 * limb and no accent. Every number below is a shape decision. The owner
 * set four readings on 9 December 2026 (#2075), which "WHAT THE OWNER
 * SET" lists, and "WHAT THE BLOCK DID NOT SAY" lists the rest.
 *
 * Metre-true at 60 m along +X, drawn in metres with the hull axis at
 * y = 0: the port whip's point is the bow at +30 and the middle tail
 * blade's the stern at −30, 21.1 m across the limb tips and 6.6 m from
 * the keel's underside to the forward ridge's tip. 33 parts, 1,872
 * triangles, four materials: the shared kinds' `bruise_violet`,
 * `abyssal_red` and `trench_chitin`, and `biolight_crimson` at the 2.6
 * the export burned at. Three are tagged for the navy's trim sheet, as
 * the port's were (`TRIM`, #1108).
 *
 * WHAT IT IS, from the bow. Every figure is the part as cut, read off the
 * built file; a five-sided run is a little under the radius it is drawn
 * on. Plates are numbered from the bow.
 *
 * - **Two whips**, `antenna_p` and `antenna_s`, the reach, and the
 *   longer of them the accent: two calls at one set of numbers but the
 *   point (`antenna`).
 *   Each is a chitin scape, `_scape`, rooted in the head plate's shoulder
 *   at (+12.5, ±3.0), 0.6 m above the axis, running 3.6 m at 0.62 rad
 *   outboard of dead ahead and rising 0.4 m to an elbow at (+15.43,
 *   ±5.09); and a violet whip from the elbow, 6.5 m at 0.16 rad outboard
 *   to a bend at (+21.85, ±6.13) and from the bend dead ahead and level to
 *   its point: +30, the bow, to port, and +27 to starboard. The nose is at
 *   +14.72, so the port whip stands 15.28 m ahead of it and the starboard
 *   12.28 m, against the block's 12. Scape and whip are five-sided runs
 *   drawn on radii of 0.6 m at the shoulder, 0.52 m at the elbow, 0.45 m
 *   at the bend and 0.25 m at the point. From the bends forward the two
 *   axes are 12.25 m apart, and on the baked map the pair are 8.5 m apart
 *   where they are nearest ahead of the nose, at x = +15, with nothing
 *   between them but the rostrum. Each scape meets the head plate and its
 *   own whip, and each whip its scape alone (`contacts.mjs`). Neither
 *   carries a hand or a spine.
 * - **A rostrum on the keel**, `rostrum`, chitin: a five-sided point 7 m
 *   long from x = +11.72 to +18.72, 3 m of it inside the head, 0.8 m
 *   across on its drawn radius where it leaves the nose, its point 4.0 m
 *   ahead of the nose and 8.3 m short of the starboard whip's.
 * - **Five shell plates**, `tergite_0..4`, violet and trench chitin turn
 *   about from the head: orbs 13.60, 10.80, 10.22, 9.26 and 7.69 m long,
 *   9.50, 10.28, 9.70, 8.53 and 7.36 m across and 4.6, 5.0, 4.6, 4.0 and
 *   3.2 m deep, from x = +1.13 to +14.72, −5.16 to +5.64, −12.17 to −1.95,
 *   −18.38 to −9.12 and −23.70 to −16.01. The head plate is the long one,
 *   a carapace over the fore third, and the second the widest. Each lies
 *   4.51, 3.21, 3.05 and 2.37 m over the next, and where two cross the
 *   plan draws in. Each plate trails a red lip, `tergite_ridge_i`, an orb
 *   0.74 of its plate's beam at the join, 6.83, 7.59, 6.97, 6.10 and
 *   5.27 m across and inside the plan.
 * - **Eyes on the head**, red: `eye_p`, 1.10 m across and 1.40 m tall at
 *   (+12.12, −1.9), and `eye_s`, 0.86 m and 1.10 m at (+12.62, +1.6), the
 *   port one the larger as the export's was.
 * - **Three limbs a side**, `limb_s0..2` and `limb_p0..2`, chitin, paired
 *   across the keel, a pair to each of plates 1 to 3 and rooted at the
 *   plate's widest station, x = +0.3, −7.0 and −13.7 (`limbs`): a
 *   five-sided spar 7 m long on radii of 0.65 m at the root and 0.4 m at
 *   the tip, its axis 0.5 m under the hull's, swept 0.55 rad forward. The
 *   tips are 10.56, 10.25 and 9.63 m off the keel. Each meets its own
 *   plate and nothing else.
 * - **Two dorsal ridges**, `ridge_a` and `ridge_b`, red five-sided
 *   spines leaned half a radian aft: 2.8 m long on the head plate 1.0 m
 *   to port of the keel at x = +7, and 2.4 m on the third plate 0.9 m to
 *   starboard at x = −6. The forward one's tip is the top of the hull.
 * - **A keel**, `keel`, chitin: 28 m of five-sided spar under the plates,
 *   from −17 to +11.
 * - **A tail fan of three blades**, `telson_0..2`, from one point at
 *   x = −22.8 (`tailFan`): the middle one chitin, 7.2 m long and 2.53 m
 *   across, its point the stern; the outer two violet, 7.6 m long at
 *   0.6 rad off dead astern and 8.66 m across their points. A red spike,
 *   `telson_spike`, 3 m long, lies over their root.
 * - **Three photophore domes**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs light-scout-directorate`
 * read the baked map on 8 December 2026: mirror 0.96 (0.957); fill 0.32;
 * four waists of 27, 26, 29 and 21 %, stern to bow, at x = −17.5, −11.0,
 * −3.9 and +3.75; forked reach 20 % (20.0), the map forked from x = +15
 * to +27, where the starboard whip ends; three limbs a side, 5.30 to
 * 5.71 m clear to port and 5.15 to 5.83 m to starboard; nearest plan the
 * Directorate's Corvette, which is also its nearest kin and its nearest
 * size class. The same command reads all three live, and nothing reads
 * a ranking past them. What the measure asks of the shape, which a later
 * edit can break without any part looking wrong:
 *
 * - **A part 1.8 m across or more (3 % of the length) is read as body.**
 *   The scapes are drawn on 0.6 m, the whips on 0.52 m and under, the
 *   limbs on 0.65 m and the rostrum is 0.8 m across where it leaves the
 *   nose, so the keel between the whips reads as open water and each limb
 *   as a limb.
 * - **The reach is counted where both whips stand**, so the measure reads
 *   the shorter one: 12.0 m from the body's end at +15 to the starboard
 *   point at +27. The script refuses a whip under a fifth of the length
 *   ahead of the nose (`WHIP_REACH`), and a nose 0.3 m further forward
 *   is refused by it.
 * - **A notch counts from a tenth of the widest body beam**, 11.0 m on
 *   the map with the fore limbs' roots on it: 1.1 m. The four joins read
 *   2.0, 2.5, 3.0 and 2.0 m deep. The band asks three.
 * - **A limb counts at 4 m clear**, off whatever lies beside it. The
 *   script reads each limb's tip against the widest shell from its root's
 *   station to its tip's, 5.06, 5.05 and 5.03 m, and refuses under 4
 *   (`LIMB_CLEAR`).
 * - **The nearest plan is the Corvette's, and the lead is the body.** The
 *   plates are drawn a little under the Corvette's share of beam, and the
 *   three limb pairs stand where the Corvette's after three do when the
 *   two are drawn to one length. A first build with a body 8.2 m across
 *   and five even plates did not read the Corvette nearest.
 * - **The Corvette is also the size class it must stay apart from**, at
 *   0.75. Matched whips on a head plate 2.4 m longer, baked on this
 *   plan, read closer to it and nearer that line.
 *
 * THE PLAN FEATURE THE OTHER TWO LACK: the bare whips, by the SIZE CLASS
 * block. The Corvette reaches with claws, each a hand on an arm, and the
 * Cruiser with two hydrophone combs, a rank of spines down each mast. The scout's
 * reach is two whips with nothing on them, a quarter and a fifth of the
 * hull's length ahead of the nose, where the law's least is a tenth.
 *
 * WHAT THE OWNER SET, four readings taken on 9 December 2026 (#2075;
 * docs/asset-prompts-3d.md, "The Directorate's reach says what the hull
 * is for"):
 *
 * - **The accent is the long whip, to port**, `antenna_p`. The law asks
 *   for one part a player can point at. The export drew its port antenna
 *   the longer, and the longer whip stays on that side: 3 m, a pixel and
 *   a half at the chart's floor, 15.28 m of reach against 12.28 m. Since
 *   the block asks a fifth of the length of each, the shorter whip sets
 *   the nose, at +14.72.
 * - **"Sleek" is read against the Corvette's share of beam**, not as a
 *   slim body: 10.28 m as built at the second plate, 0.17 of the length
 *   and a little under the Corvette's share. A body a fifth slimmer,
 *   8.2 m, kept the hull in band and thinned the lead that keeps its
 *   nearest plan in its own navy.
 * - **A long head plate and four behind it, and three limb pairs swept
 *   forward.** The export had five plates, two tail plates and two limbs,
 *   folded under the flanks and unpaired. A carapace over the fore third
 *   and four plates behind it is a prawn's plan where the Corvette's even
 *   run of plates is a lobster's, and it puts four joins in the middle of
 *   the length. The law asks three limbs a side: four pairs put the aft
 *   waist on the band's 35 % ceiling. They are swept 0.55 rad forward as
 *   the navy's are (`limbs`), since limbs swept aft read as the Commune's
 *   trailing parts.
 * - **"Nearly black, navigation marks only" is read as the glow band**:
 *   three lamp domes and no other light. The plates keep the navy's
 *   livery, violet and trench chitin turn about with red lips, as the
 *   export had it and the Corvette has.
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **The lip is the Corvette's**: the Dredge's ridge moved to the join
 *   and drawn inside the plan, 0.74 of the beam, so a join shows as a red
 *   band in value and a notch in the outline.
 * - **The antennae point ahead.** The export raked them back over the
 *   head, 20 m and 16 m long. The block's whips reach ahead.
 * - **The rostrum is a pin**, where the export's was a wedge as wide as
 *   the head whose point was the bow. Wider than 1.8 m it reads as body
 *   and the reach as unforked.
 * - **The fan is three leaves in plan** (`tailFan`), where the export's
 *   four telson blades were boxes rolled about the tail's axis. The
 *   Corvette's fan has more blades.
 * - **What went**, as `node tools/hull-models/diff.mjs
 *   light-scout-directorate` lists it, eighteen names: the two antenna
 *   sockets, `antenna_root_p` and `_s`; the two tail plates, `tail_1` and
 *   `tail_2`; the fourth telson blade, `telson_3`; the five box plates
 *   and their lips, `seg_1..5` and `seg_1..5_edge`, whose place
 *   `tergite_0..4` and `tergite_ridge_0..4` take; the two limbs, `limb_p`
 *   and `limb_s`, for `limb_p0..2` and `limb_s0..2`; and `ventral_keel`,
 *   which is `keel` now, the name the navy's builder gives it. Fourteen
 *   keep their names: the rostrum, the two eyes, the two antennae, the
 *   two ridges, `telson_0..2`, the telson spike and the three domes. The
 *   two scapes are new.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2075/light-scout-floor-test.png), the
 * baked map averaged eight pixels to one is 30 by 11, the grid begun at
 * the map's stern edge and centred across its beam; a grid begun
 * elsewhere moves every ink figure here. A pixel's ink is the share of
 * its 64 map pixels whose alpha is over half. The plates are three rows
 * solid about the keel and a part-inked row either side. Each limb inks
 * five or six pixels in the three rows outboard of those, a diagonal two
 * columns wide at 0.02 to 0.69, the port after limb five and the rest
 * six. Each whip is one row:
 * eight pixels to port at 0.20 to 0.50 and seven to starboard at 0.12 to
 * 0.47, with five rows of water between them and the rostrum 0.58 and
 * 0.22 on the keel in the first two columns. The accent reads there as
 * the last column, 0.38 to port and nothing to starboard, and the one
 * before it, 0.38 against 0.12. The waists do not read there
 * (docs/factions.md, #2051).
 *
 * THE LIGHT. The resting band is 0–15, "nearly black, navigation marks
 * only" (SIG 6, `tools/hull-maps/models.mjs`): three photophore domes of
 * 0.68 m, the export's three by name and size, each seated half its
 * radius into the plate under it (`photophoreDomes` `on`).
 * As seated, `photophore_dome_head` is on the head plate at (+10.42,
 * +0.41), `photophore_dome_p` on the third plate's port shoulder at
 * (−5.57, −3.08) and `photophore_dome_tail` on the last plate at (−18.57,
 * +0.81), each asked a few centimetres off that and moved by its seat: a head,
 * one flank and the tail, no two across the keel from one another, and
 * there is no `photophore_dome_s`.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 2.4 m²
 * facing up over the three, none hidden and none floating. The bake at
 * E(6) = 0.69 read raw E = 4.50 and dimmed it ×0.153, and intake read
 * 4.32 at its 2 px/m. The model before read 4.88, ×0.142 and 4.54, baked
 * the same day on the same machine, with the same three domes. E is per
 * pixel of plan, and the plan covers 6,523 pixels of the map where it
 * covered 4,425. Nothing else is lit: the eyes, the lips, the ridges and
 * the spike are `abyssal_red`, cladding.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `limb_p*`, `eye_p` and
 * `photophore_dome_p` are at −z, and so is `ridge_a`. The port ran the
 * export's `_p` parts through `drawn` to the same side.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the five plates and their
 * lips by the rule at their own radii; the scapes, the whips, the
 * rostrum, the limbs, the ridges, the keel, the fan's blades and the
 * spike five; the eyes and the domes five by three.
 * `node tools/hull-models/facets.mjs directorate --parts` names no ring
 * of this hull.
 *
 * Every part comes from `factions/directorate.mjs`, and no builder there
 * changed for this hull.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 60;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The carapace, bow first: `[x, half-length, half-height, half-beam]`, the
 * scales the orbs are drawn at (hulls/corvette-directorate.mjs). The head
 * plate is the long one and the second the widest. Each plate crosses the
 * next where both have drawn in, which is the waist the silhouette law
 * asks for; the stations and beams are what the measure's waists, reach
 * and nearest plan rest on (the header, "THE PLAN").
 */
const SEGMENTS = [
  [8.0, 7.05, 2.3, 4.9],
  [0.3, 5.6, 2.5, 5.3],
  [-7.0, 5.3, 2.3, 5.0],
  [-13.7, 4.8, 2.0, 4.4],
  [-19.8, 4.0, 1.6, 3.8],
];
/**
 * The trailing lip: the Corvette's, the Dredge's ridge (`TERGITE_RIDGE`)
 * moved to the join and drawn inside the plan, so it marks the waist in
 * value and does not fill it.
 */
const RIDGE = { at: -0.62, size: [0.2, 0.85, 0.74], lift: 0.3 };
/** Where the shell's crown is at `(x, z)`, lips included, and its flank at `(x, y)`. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, RIDGE);
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, RIDGE);
const PLATES = SEGMENTS.map((_, i) => `tergite_${i}`);
/**
 * The head plate's forward end as cut: a fifteen-sided orb stops at 0.9536
 * of its scale ahead. The rostrum, the eyes and the whips are placed off
 * this figure, and the plate as built is held to it below (`NOSE_BUILT`).
 */
const NOSE = SEGMENTS[0][0] + 0.9536 * SEGMENTS[0][1];

const violet = directorate.ink.bruiseViolet();
const red = directorate.ink.abyssalRed();
const chitin = directorate.ink.trenchChitin();
const photophore = directorate.ink.biolightCrimson(2.6);

const root = new THREE.Group();
root.name = 'directorate_light_scout';

// Five plates, violet and chitin turn about from the head, each trailing a
// red lip: `tergites`' keys are the tergite hulls' violet, red and black,
// and this hull's livery is the shared kinds'.
directorate.tergites(
  root,
  { violet, red: chitin, black: red },
  { segments: SEGMENTS, lip: 'ridge', ridge: RIDGE, cut }
);
// The nose read off the head plate as built, which is what the reach's
// guard measures from. `NOSE` above is the same end by hand, and a side
// count that moved the plate's end would leave it stale: refuse that here.
root.updateMatrixWorld(true);
const NOSE_BUILT = new THREE.Box3().setFromObject(root.getObjectByName('tergite_0')).max.x;
if (Math.abs(NOSE_BUILT - NOSE) > 0.005)
  throw new Error(
    `light scout: the head plate ends at ${NOSE_BUILT.toFixed(4)}, and NOSE says ${NOSE.toFixed(4)}`
  );

// The rostrum: a pin on the keel, under 1.8 m across (3 % of the length)
// where it leaves the nose, or the measure reads it as body and the reach
// as unforked.
directorate.rostrum(root, chitin, { tip: NOSE + 4, r: 0.7, length: 7, cut });

// Two eyes on the head, the port one the larger.
directorate.eyes(root, red, {
  cut,
  eyes: [
    ['eye_p', 0.7, { at: [NOSE - 2.6, crown(NOSE - 2.6, -1.9) - 0.1, -1.9] }],
    ['eye_s', 0.55, { at: [NOSE - 2.1, crown(NOSE - 2.1, 1.6) - 0.1, 1.6] }],
  ],
});

// The reach and the accent: two bare whips at one set of numbers but the
// point, the port one's on the bow and the starboard one's 3 m short of it.
const WHIP = { p: BOW, s: BOW - 3 };
const whips = {};
for (const side of ['p', 's'])
  whips[side] = directorate.antenna(
    root,
    { scape: chitin, whip: violet },
    {
      side,
      shoulder: [SEGMENTS[0][0] + 4.5, 0.6, 3.0],
      scape: { r: [0.6, 0.52], length: 3.6, splay: 0.62, rise: 0.4 },
      whip: { r: [0.52, 0.45, 0.25], length: 6.5, splay: 0.16, to: WHIP[side] },
    }
  );
// The SIZE CLASS block's fifth of the length, each whip's point ahead of the nose.
const WHIP_REACH = ['p', 's'].map((side) => whips[side].tip[0] - NOSE_BUILT);
if (Math.min(...WHIP_REACH) < L / 5)
  throw new Error(
    `light scout: the whips reach ${WHIP_REACH.map((c) => c.toFixed(2))} m ahead of the nose`
  );

// The limb ranks: three a side, a pair to each of plates 1 to 3, rooted at
// the plate's widest station. `limbs` takes a limb's centre and asks the
// flank half a length back along the fold.
const LIMB = { length: 7, fold: 0.55, y: -0.5, sink: 0.8, on: [1, 2, 3] };
const LIMB_REACH = [LIMB.length * Math.sin(LIMB.fold), LIMB.length * Math.cos(LIMB.fold)];
directorate.limbs(root, chitin, {
  xs: LIMB.on.map((i) => SEGMENTS[i][0] + LIMB_REACH[0] / 2),
  y: LIMB.y,
  rim,
  sink: LIMB.sink,
  r: [0.65, 0.4],
  length: LIMB.length,
  fold: LIMB.fold,
  cut,
});
// The law's 4 m, off whatever lies beside the limb: the widest shell from
// its root's station to its tip's, which on a limb swept forward is the
// plate ahead as often as its own. Read on the limb's axis against the
// plates' scales, which a fifteen-sided orb is cut 3 % inside.
const LIMB_CLEAR = LIMB.on.map((i) => {
  const x = SEGMENTS[i][0];
  const tip = rim(x, LIMB.y) - LIMB.sink + LIMB_REACH[1];
  let beside = 0;
  // Twenty-one stations on an integer count: stepped by 0.05, a float stops at
  // 0.95, short of the tip.
  for (let k = 0; k <= 20; k++) beside = Math.max(beside, rim(x + (k / 20) * LIMB_REACH[0], 0));
  return tip - beside;
});
if (Math.min(...LIMB_CLEAR) < 4)
  throw new Error(
    `light scout: the limbs stand ${LIMB_CLEAR.map((c) => c.toFixed(2))} m clear of the shell`
  );

// Two dorsal ridges, leaned half a radian aft: one on the head to port of
// the keel and one on the third plate to starboard.
directorate.spineRank(root, {
  name: 'ridge',
  on: PLATES,
  spines: [
    [
      'a',
      red,
      0.6,
      2.8,
      [SEGMENTS[0][0] - 1, crown(SEGMENTS[0][0] - 1, -1.0), -1.0],
      [-0.48, 0.86, -0.15],
    ],
    [
      'b',
      red,
      0.5,
      2.4,
      [SEGMENTS[2][0] + 1, crown(SEGMENTS[2][0] + 1, 0.9), 0.9],
      [-0.48, 0.86, 0.15],
    ],
  ],
});

// The keel: a spar under the plates, pressed to 0.8 of its depth across.
directorate.keel(root, chitin, { x: -3, y: -1.7, radii: [1.0, 0.6], length: 28, cut });

// The tail: three blades fanned from one point inside the last plate, the
// middle one ending on the stern, and the spike over their root.
const FAN = -22.8;
directorate.tailFan(root, {
  at: [FAN, 0.1],
  blades: [
    { bearing: -0.6, length: 7.6, r: 1.2, skin: violet },
    { bearing: 0, length: FAN - STERN, r: 1.4, skin: chitin },
    { bearing: 0.6, length: 7.6, r: 1.2, skin: violet },
  ],
});
directorate.spineRank(root, {
  name: 'telson',
  on: ['tergite_4'],
  spines: [['spike', red, 0.4, 3, [FAN + 0.6, crown(FAN + 0.6, 0), 0], [-0.92, 0.38, 0]]],
});

// "Nearly black, navigation marks only": three domes, a head, one flank
// and the tail, each seated on its plate, and that is the whole resting
// light of a hull that idles at SIG 6.
directorate.photophoreDomes(root, photophore, {
  cut,
  r: 0.68,
  domes: [
    ['photophore_dome_head', { at: [10.4, crown(10.4, 0.4), 0.4], on: 'tergite_0' }],
    ['photophore_dome_p', { at: [-5.6, crown(-5.6, -3.0), -3.0], on: 'tergite_2' }],
    ['photophore_dome_tail', { at: [-18.6, crown(-18.6, 0.8), 0.8], on: 'tergite_4' }],
  ],
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'light-scout-directorate.glb', { trim: directorate.TRIM });
