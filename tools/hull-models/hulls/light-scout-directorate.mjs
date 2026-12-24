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
 * Redrawn in lapped plates (#2269, a hull of #2248's second step;
 * docs/screenshots/issue-2248/target.png). From #2075 until then the
 * shell was five orbs in a row, each with a pale orb for a lip. It is
 * `lappedShell` now (factions/directorate.mjs): each plate comes out
 * narrow from under the plate ahead and flares to a pale lip that stands
 * over the plate astern, its after corners drawn out to points, and the
 * last closes to a point under the fan. The plan, the whips, the limbs
 * and the fan are the hull's own, as they were; "WHAT MOVED" lists what
 * the plates moved.
 *
 * Metre-true at 60 m along +X, drawn in metres with the plates' rims on
 * y = 0: the port whip's point is the bow at +30 and the middle tail
 * blade's the stern at −30, 20.3 m across the limb tips and 5.7 m from
 * the keel's underside to the forward ridge's tip. 37 parts, 1,380
 * triangles, four materials: the navy's `shell_violet`, `shell_black`
 * and `horn_pale` (`hullSkins`, #2248), and `biolight_crimson` at the 2.6
 * the export burned at. Three are tagged for the navy's trim sheet, as
 * the port's were (`TRIM`, #1108). The five orbs and their lips were
 * 1,352 of the 1,872 triangles the hull had; the five plates are 860.
 *
 * WHAT IT IS, from the bow. Every figure is the part as cut, read off the
 * built file; a five-sided run is a little under the radius it is drawn
 * on. Plates are numbered from the bow.
 *
 * - **Two whips**, `antenna_p` and `antenna_s`, the reach, and the
 *   longer of them the accent: two calls at one set of numbers but the
 *   point (`antenna`).
 *   Each is a black scape, `_scape`, rooted inside the head plate at
 *   (+8.6, ±2.2), 0.2 m above the rims, running 7.4 m at 0.4 rad
 *   outboard of dead ahead and rising 0.8 m to an elbow at (+15.43,
 *   ±5.09); and a black whip from the elbow, 6.5 m at 0.16 rad outboard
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
 * - **A rostrum on the keel**, `rostrum`, black: a five-sided point 7 m
 *   long from x = +11.72 to +18.72, 3 m of it inside the head, 0.8 m
 *   across on its drawn radius where it leaves the nose, its point 4.0 m
 *   ahead of the nose and 8.3 m short of the starboard whip's.
 * - **Five lapped plates**, `tergite_0..4`, violet and black turn about
 *   from the head: 11.5, 8.9, 8.3 and 7.7 m from fore end to lip on the
 *   keel and the last 8.5 m to its point, each coming out 1.3 m ahead of
 *   the lip before it. At their lips the first four are 10.0, 10.8, 10.0
 *   and 8.8 m across, the second the widest, and their crowns 2.35, 2.5,
 *   2.35 and 2.0 m over the rims as cut; their after corners are drawn
 *   1.3 to 1.6 m aft of the lip. Each comes out at 0.6 of its lip's
 *   beam and of its height, so every join is a waist and every lip a
 *   step. The head plate is the long one, a
 *   carapace over the fore third with a closed, rounded prow whose point
 *   is the nose, at +14.72. The last comes out at half its beam, widens
 *   evenly to 6.9 m across and 1.35 m tall, and closes to a point on the
 *   keel at −25 over its after half; it carries no lip (`lappedShell`
 *   `stern`), and the two parts it has are its skin and its shade: drawn like the rest it ended in a flat wall
 *   that the fan hid from above and nothing hid from astern. Each of the
 *   first four is one closed solid in three parts: its skin; its pale lip, `tergite_lip_i`; and
 *   `tergite_shade_i`, black, the neck that comes out from under the lip
 *   ahead, the wall under its own lip and its belly, 1.0 to 1.7 m under
 *   the rims.
 * - **Eyes on the head**, pale: `eye_p`, 1.10 m across and 1.40 m tall at
 *   (+12.12, −1.9), and `eye_s`, 0.86 m and 1.10 m at (+12.62, +1.6), the
 *   port one the larger as the export's was.
 * - **Three limbs a side**, `limb_s0..2` and `limb_p0..2`, black, paired
 *   across the keel, a pair to each of plates 1 to 3 and rooted under the
 *   plate's flare 1.6 to 1.8 m ahead of its lip, x = −2.6, −9.6 and −16.2
 *   (`limbs`): a five-sided spar 8.6 m long on radii of 0.65 m at the
 *   root and 0.4 m at the tip, its axis 0.2 m under the rims, swept
 *   0.55 rad forward, its root 1.5 m inside the flank at its own height.
 *   The tips are 10.1, 9.8 and 9.3 m off the keel. Each meets its own
 *   plate and, where a neighbour's buried end lies inside that plate,
 *   the neighbour's shade; nothing else (`contacts.mjs`).
 * - **Two dorsal ridges**, `ridge_a` and `ridge_b`, black five-sided
 *   spines leaned half a radian aft: 2.8 m long on the head plate 1.0 m
 *   to port of the keel at x = +7, and 2.4 m on the third plate 0.9 m to
 *   starboard at x = −6.0, 2.8 m along the hull from the port dome. The
 *   forward one's tip is the top of the hull.
 * - **A keel**, `keel`, black: 26 m of five-sided spar under the plates,
 *   from −17 to +9, its top inside the belly of every plate over it.
 * - **A tail fan of three blades**, `telson_0..2`, from one point at
 *   x = −22.8 (`tailFan`): the middle one black, 7.2 m long and 2.53 m
 *   across, its point the stern; the outer two violet, 7.6 m long at
 *   0.6 rad off dead astern and 8.66 m across their points. A black spike,
 *   `telson_spike`, 3 m long, is rooted inside the last plate and lies
 *   over their root.
 * - **Three photophore domes**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs light-scout-directorate`
 * reads the baked map: mirror 0.96; fill 0.31; five notches of 15, 27,
 * 24, 21 and 13 %, stern to bow, all in the band, the limbs' roots among
 * what it reads. With the limbs taken off, the shell alone draws in 16,
 * 33, 33 and 30 % at its four joins, stern to bow, read off the built
 * file's plates. Forked reach 20 %; three limbs a side
 * standing 4 m clear; the nearest plan a hull of its own navy, which the
 * same command names live with the nearest kin and the nearest size
 * class. The measure takes a lapped shell as body out to its drawn
 * corners, so a limb's reach is read from the corner beside it. What
 * the measure asks of the shape, which a later edit can break without
 * any part looking wrong:
 *
 * - **A part 1.8 m across or more (3 % of the length) is read as body.**
 *   The scapes are drawn on 0.6 m, the whips on 0.52 m and under, the
 *   limbs on 0.65 m and the rostrum is 0.8 m across where it leaves the
 *   nose, so the keel between the whips reads as open water and each limb
 *   as a limb.
 * - **The reach is counted where both whips stand**, so the measure reads
 *   the shorter one, to the starboard point at +27. The script refuses a
 *   whip under a fifth of the length ahead of the nose (`WHIP_REACH`),
 *   and a nose 0.3 m further forward is refused by it.
 * - **A limb counts at 4 m clear**, off whatever lies beside it. The
 *   script reads each limb's tip against the widest shell from its root's
 *   station to its tip's, corners included, and refuses under 4
 *   (`LIMB_CLEAR`).
 * - **The Corvette is the size class it must stay apart from**, at 0.75.
 *   The plates are drawn a little under the Corvette's share of beam, and
 *   the whips are the plan feature it lacks.
 *
 * WHAT MOVED when the plates were lapped (#2269), and why:
 *
 * - **The whips' shoulders** are 3.9 m further aft and 0.8 m nearer the
 *   keel, inside the head plate, and each scape that much longer to the
 *   elbow it had: a lapped head is a lens that comes to a point at the
 *   nose, and a scape rooted 2.2 m behind that point stood in open
 *   water. From the elbow forward the whips are where they were.
 * - **The limbs** are 0.3 m higher, rooted under the flare of their
 *   plates, 2.5 to 2.9 m aft of the orbs' middles, and 8.6 m long for 7: the reach
 *   is read from the drawn corner beside each.
 * - **The keel** is 0.45 m higher, 2 m shorter forward and 0.4 m slimmer
 *   at its fore end, its top inside the plates' bellies and its square
 *   fore end 0.5 m under the head's.
 * - **The telson spike** is rooted inside the last plate; on the crown it
 *   ran through the lip.
 * - **The two after domes** stand 3.2 and 1.6 m further aft, on the open
 *   skin of their plates, and the head's 0.8 m further aft.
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
 *   slim body: 10.8 m as built at the second plate's lip, 0.18 of the
 *   length and a little under the Corvette's share. A body a fifth
 *   slimmer kept the hull in band and thinned the lead that keeps its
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
 *   three lamp domes and no other light. The plates wear the navy's
 *   shells, violet and black turn about, with a pale lip each (#2248).
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **The lip is the plate's own after band** (`lappedShell`), 0.6 to
 *   0.9 m wide, so a join shows as a pale band in value, a shadow under
 *   it and a notch in the outline.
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
 *   `tergite_0..4` and their lips took; the two limbs, `limb_p`
 *   and `limb_s`, for `limb_p0..2` and `limb_s0..2`; and `ventral_keel`,
 *   which is `keel` now, the name the navy's builder gives it. Fourteen
 *   keep their names: the rostrum, the two eyes, the two antennae, the
 *   two ridges, `telson_0..2`, the telson spike and the three domes. The
 *   two scapes are new.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2075/light-scout-floor-test.png): that
 * reading is #2075's, taken on the orbs' map, and it has not been taken
 * again on the lapped plates. From the elbows forward nothing it rested
 * on has moved: the two whips, a row each with five rows of water
 * between them, and the accent in the last column to port. The three
 * limbs a side stand 2.5 to 2.9 m further aft at the root. The waists
 * do not read there (docs/factions.md, #2051).
 *
 * THE LIGHT. The resting band is 0–15, "nearly black, navigation marks
 * only" (SIG 6, `tools/hull-maps/models.mjs`): three photophore domes of
 * 0.68 m, the export's three by name and size, each seated half its
 * radius into the plate under it (`photophoreDomes` `on`).
 * As seated, `photophore_dome_head` is on the head plate at (+9.6,
 * +0.55), `photophore_dome_p` on the third plate's port shoulder at
 * (−8.8, −2.8) and `photophore_dome_tail` on the last plate at (−20.2,
 * +0.85): a head, one flank and the tail, no two across the keel from
 * one another, and there is no `photophore_dome_s`.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 2.4 m²
 * facing up over the three, none hidden and none floating, and the
 * light that shows from above is 100.1 % of what the orbs showed
 * (`docs/screenshots/issue-2248/step-1/held.mjs`). The bake at
 * E(6) = 0.69 read raw E = 4.72 and dimmed it ×0.147. Nothing else is
 * lit: the eyes and the lips are `horn_pale`, and the ridges and the
 * spike `shell_black`.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `limb_p*`, `eye_p` and
 * `photophore_dome_p` are at −z, and so is `ridge_a`. The port ran the
 * export's `_p` parts through `drawn` to the same side.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed. The shell is no ring the
 * measure reads: the plates are seven facets from rim to rim but the
 * last two, five, the exception Block 2c records for a lapped plate. The
 * scapes, the whips, the rostrum, the limbs, the ridges, the keel, the
 * fan's blades and the spike are five; the eyes and the domes five by
 * three. `node tools/hull-models/facets.mjs directorate --parts` names
 * no ring of this hull, and its unlit panels read a median edge of
 * 2.56 m, inside the navy's 1 to 3 m.
 *
 * Every part comes from `factions/directorate.mjs`. `lappedShell`'s
 * `stern` was written for this hull, the Corvette and the Cruiser
 * (#2269).
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 60;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The five plates, bow first: `[fore, lip, half-beam at the lip, crown
 * height at the lip, own]` in metres. The head plate is the long one and
 * the second the widest. Each comes out 1.3 m ahead of the lip before it.
 */
const PLATES = [
  [14.72, 3.2, 5.0, 2.6],
  [4.5, -4.4, 5.4, 2.8],
  [-3.1, -11.4, 5.0, 2.6],
  [-10.1, -17.8, 4.4, 2.3],
  [-16.5, -25.0, 4.4, 2.0, { early: 1, tuck: 0.5, stern: 0.5 }],
];
const SEGMENTS = PLATES.map(([fore, lip, beam, tall, own = {}]) => [
  (fore + lip) / 2,
  (fore - lip) / 2,
  tall,
  beam,
  own,
]);
const SHELL = directorate.lappedShell({
  segments: SEGMENTS,
  tuck: 0.6,
  low: 0.6,
  spur: 0.3,
  cut,
});
/** Where the shell's crown is at `(x, z)`, lips included. */
const { crown } = SHELL;
/** The head plate's forward end: the point of its rounded prow. */
const NOSE = PLATES[0][0];

const { violet, black, horn } = directorate.hullSkins();
const photophore = directorate.ink.biolightCrimson(2.6);

const root = new THREE.Group();
root.name = 'directorate_light_scout';

// Five plates, violet and black turn about from the head, the first four
// trailing a pale lip and the last closed to a point.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);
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
directorate.rostrum(root, black, { tip: NOSE + 4, r: 0.7, length: 7, cut });

// Two eyes on the head, the port one the larger.
directorate.eyes(root, horn, {
  cut,
  eyes: [
    ['eye_p', 0.7, { at: [NOSE - 2.6, crown(NOSE - 2.6, -1.9) - 0.1, -1.9] }],
    ['eye_s', 0.55, { at: [NOSE - 2.1, crown(NOSE - 2.1, 1.6) - 0.1, 1.6] }],
  ],
});

// The reach and the accent: two bare whips at one set of numbers but the
// point, the port one's on the bow and the starboard one's 3 m short of it.
const WHIP = { p: BOW, s: BOW - 3 };
// Each scape roots inside the head plate and runs to the elbow the whips
// have always had, at (+15.43, ±5.09) and 1 m over the axis.
const SHOULDER = [8.6, 0.2, 2.2];
const ELBOW = [15.43, 5.09];
const SCAPE = {
  length: Math.hypot(ELBOW[0] - SHOULDER[0], ELBOW[1] - SHOULDER[2]),
  splay: Math.atan2(ELBOW[1] - SHOULDER[2], ELBOW[0] - SHOULDER[0]),
};
const whips = {};
for (const side of ['p', 's'])
  whips[side] = directorate.antenna(
    root,
    { scape: black, whip: black },
    {
      side,
      shoulder: SHOULDER,
      scape: { r: [0.6, 0.52], ...SCAPE, rise: 1.0 - SHOULDER[1] },
      whip: { r: [0.52, 0.45, 0.25], length: 6.5, splay: 0.16, to: WHIP[side] },
    }
  );
// The SIZE CLASS block's fifth of the length, each whip's point ahead of the nose.
const WHIP_REACH = ['p', 's'].map((side) => whips[side].tip[0] - NOSE_BUILT);
if (Math.min(...WHIP_REACH) < L / 5)
  throw new Error(
    `light scout: the whips reach ${WHIP_REACH.map((c) => c.toFixed(2))} m ahead of the nose`
  );

// The limb ranks: three a side, a pair to each of plates 1 to 3, rooted
// under the plate's flare, 1.6 to 1.8 m ahead of its lip. `limbs` takes a limb's centre and asks the
// flank half a length back along the fold.
const LIMB = { length: 8.6, fold: 0.55, y: -0.2, sink: 1.5, roots: [-2.6, -9.6, -16.2] };
const LIMB_REACH = [LIMB.length * Math.sin(LIMB.fold), LIMB.length * Math.cos(LIMB.fold)];
directorate.limbs(root, black, {
  xs: LIMB.roots.map((x) => x + LIMB_REACH[0] / 2),
  y: LIMB.y,
  rim: SHELL.flank,
  sink: LIMB.sink,
  r: [0.65, 0.4],
  length: LIMB.length,
  fold: LIMB.fold,
  cut,
});
// The law's 4 m, off whatever lies beside the limb: the widest shell from
// its root's station to its tip's, which on a limb swept forward is the
// plate ahead as often as its own, its drawn corners included. Read on
// the limb's axis against the shell as cut (`SHELL.half`).
const LIMB_CLEAR = LIMB.roots.map((x) => {
  const tip = SHELL.flank(x, LIMB.y) - LIMB.sink + LIMB_REACH[1];
  let beside = 0;
  // Twenty-one stations on an integer count: stepped by 0.05, a float stops at
  // 0.95, short of the tip.
  for (let k = 0; k <= 20; k++) beside = Math.max(beside, SHELL.half(x + (k / 20) * LIMB_REACH[0]));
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
  on: SHELL.rest,
  spines: [
    [
      'a',
      black,
      0.6,
      2.8,
      [7, crown(7, -1.0), -1.0],
      [-0.48, 0.86, -0.15],
    ],
    [
      'b',
      black,
      0.5,
      2.4,
      [-6.0, crown(-6.0, 0.9), 0.9],
      [-0.48, 0.86, 0.15],
    ],
  ],
});

// The keel: a spar under the plates, pressed to 0.8 of its depth across.
directorate.keel(root, black, { x: -4, y: -1.25, radii: [0.8, 0.6], length: 26, cut });

// The tail: three blades fanned from one point inside the last plate, the
// middle one ending on the stern, and the spike over their root.
const FAN = -22.8;
directorate.tailFan(root, {
  at: [FAN, 0.1],
  blades: [
    { bearing: -0.6, length: 7.6, r: 1.2, skin: violet },
    { bearing: 0, length: FAN - STERN, r: 1.4, skin: black },
    { bearing: 0.6, length: 7.6, r: 1.2, skin: violet },
  ],
});
directorate.spineRank(root, {
  name: 'telson',
  spines: [['spike', black, 0.4, 3, [FAN, 0.7, 0], [-0.97, 0.24, 0]]],
});

// "Nearly black, navigation marks only": three domes, a head, one flank
// and the tail, each seated on its plate, and that is the whole resting
// light of a hull that idles at SIG 6.
directorate.photophoreDomes(root, photophore, {
  cut,
  r: 0.68,
  domes: [
    ['photophore_dome_head', { at: [9.6, crown(9.6, 0.5), 0.5], on: 'tergite_0' }],
    ['photophore_dome_p', { at: [-8.8, crown(-8.8, -2.7), -2.7], on: 'tergite_2' }],
    ['photophore_dome_tail', { at: [-20.2, crown(-20.2, 0.8), 0.8], on: 'tergite_4' }],
  ],
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'light-scout-directorate.glb', { trim: directorate.TRIM });
