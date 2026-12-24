/**
 * The Chorister, the Directorate's own — 50 m (docs/units.md; the Chorister
 * block of docs/asset-prompts-3d.md Block 3, read with the Directorate
 * FACTION block and docs/factions.md "Silhouette law"). The block pairs
 * the kind with the Directorate; the other three navies field the kind in
 * their own shape language, and this model is the kind's canonical one.
 *
 * "The cohort hull, 50 m — the shortest and cheapest hull in the roster,
 * grown chitin over a pressure bladder (SIG 16 idle, 24 cruise). Three
 * lapped plates, the middle one the widest and the longest, each coming
 * out narrow from under the plate ahead and flaring to a pale lip that
 * stands over the plate astern, its after corners drawn out to points; the
 * last plate the smallest, so the stern ends in its two points and the
 * telson between them. The bladder shows through the middle plate as a
 * paler dome, bedded in its open back clear of both joins. A rostrum, a
 * telson, folded walking limbs, one small dorsal spine-gun off the
 * centreline. An antenna reaches ahead of the head either side of the
 * rostrum, with open water between them: a bare feeler off each shoulder
 * of the head plate, the two a matched pair. Dim: a short row of
 * photophores along one flank and one on the other, in a pattern that
 * repeats on neither side."
 *
 * Accent: the spine-gun, `spine_gun` — one barrel on the head plate, to port of the keel, with no partner to starboard.
 *
 * Redrawn in lapped plates (#2270, a hull of #2248's second step; the
 * plate is `lappedShell`, factions/directorate.mjs, which the Thurible
 * wore first, #2268). The model before it was three orbs with a seam orb
 * across each join (#2027). The block was amended to the plate first, and
 * this file answers the amended block. What a player knew the hull by is
 * kept: three plates, the bladder dome on the middle one, the gun to port
 * on the head, the two antennae, three limbs a side. "WHAT MOVED" lists
 * the rest.
 *
 * Metre-true at 50 m along +X, drawn in metres with the plates' rims on
 * y = 0: the two antennae's points are the bow at +25 and the telson's
 * base ring the stern at −25, 21.0 m across the tips of the middle limbs
 * and 12.4 m from the middle plate's underside to the tip of the middle
 * dorsal spine. 42 parts, 1,708 triangles, five materials: the navy's
 * `shell_violet`, `shell_black`, `horn_pale` and `weld_steel`
 * (`hullSkins`, #2248), and `biolight_crimson`. The model before was 44
 * parts and 2,322 triangles. The three plates are 1,050 of these, each a
 * closed solid with a belly and a wall under its lip.
 *
 * WHAT IT IS, from the bow. Every figure is read off the built file.
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`, a matched pair: two
 *   calls at one set of numbers (`antenna`). Each is a black scape rooted
 *   in the head plate at (+13.6, ±3.5), 0.5 m above the rims, 4.8 m long,
 *   splayed 0.5 rad outboard and rising 1.1 m to an elbow at (+17.8,
 *   ±5.8); and a black whip from the elbow, 2.4 m at 0.1 rad outboard to
 *   a bend at (+20.2, ±6.0) and from the bend dead ahead and level to its
 *   point at +25.0, the bow. The head's nose is at +19.0, so each stands
 *   6.0 m ahead of it. The radii are the model before's, 0.72 to 0.64 m
 *   on the scape and 0.64, 0.56 and 0.3 m on the whip, every run under
 *   1.5 m across from above.
 * - **A rostrum on the keel**, black: a five-sided point 6 m long, its
 *   base 3.0 m inside the head's nose and its point at +22.0, 3.0 m short
 *   of the bow. As the model before had it.
 * - **Three lapped plates**, `tergite_0..2`, numbered from the bow,
 *   violet, black and violet. The head runs from a rounded nose at +19.0
 *   to its lip at +7.0 on the keel, 12.8 m across and 4.2 m tall there.
 *   The middle plate comes out from under it at +9.0 and runs to its lip
 *   at −9.0, 17.4 m across and 5.9 m tall: the widest, and 18 m to the
 *   others' 12 and 10.5. The last comes out at −7.0 and runs to −17.5,
 *   10.8 m across and 3.7 m tall. Each plate's two after corners are
 *   drawn aft of its lip to points, 1.9, 2.6 and 2.7 m, so the stern ends
 *   in two points at −20.2 with the telson between them. Each plate is
 *   three parts and one closed solid: its skin; its pale lip,
 *   `tergite_lip_i`; and `tergite_shade_i`, black, the neck that comes
 *   out from under the lip ahead, the wall under its own lip and its
 *   belly, three quarters as deep as the crown is tall: 4.55 m under the
 *   middle plate's lip, so the hull is 10.4 m from belly to crown there,
 *   where the orb was 9.5.
 * - **The bladder dome**, `bladder_dome`, violet on the black middle
 *   plate: 8.1 m long and 8.5 m across as cut, centred at (−1.6, +0.5),
 *   to starboard of the keel, its top 5.6 m above the rims and 1.0 m over
 *   the plate's crown under its centre. The model before's was 8.2 m by
 *   9.0 m. It stands on that plate's skin alone: its foot runs from
 *   x = −4.6 to +2.1, 3.0 m short of the plate's own pale lip and 4.9 m
 *   abaft the head's lip. Its widest ring is 0.2 to 2.7 m under the shell
 *   all the way round, so it stands out of the back and nowhere overhangs
 *   it.
 * - **The spine-gun**, `spine_gun`, steel, the accent: one five-sided
 *   barrel 7.63 m long from x = +11.0 to +18.6, 1.86 m to port of the
 *   keel, level at 3.6 m, on radii of 0.59 to 0.42 m. Its muzzle is 0.4 m
 *   short of the head's nose. Its underside is in the crown at the
 *   breech, and the head falls away forward under it, so the barrel
 *   stands clear of the shell from a metre ahead of its mount. The mount,
 *   `spine_gun_mount`, black: a block 2.03 m long, 1.6 m tall and 1.69 m
 *   across under the breech, its foot 1.4 m under the crown there.
 * - **Three dorsal spines**, `dorsal_spine_0..2`, black, five-sided and
 *   raked 0.3 rad forward, one a plate: 3.4 m long at (+15.8, +1.7) on
 *   the head, to starboard, across the keel from the gun; 4.2 m at (−6.4,
 *   −3.0) on the middle plate, to port, abaft the dome; and 3.4 m at
 *   (−14.0, −1.5) on the last, to port. The middle one's tip, 7.9 m above
 *   the rims, is the top of the hull. Each base is 0.5 m under its
 *   plate's crown. Each stands 4 m or more along the hull from every
 *   light on its own side: abreast of one, a spine hides part of it from
 *   the conn camera.
 * - **Three limbs a side**, `limb_s0..2` and `limb_p0..2`, black, paired
 *   across the keel and numbered from the stern, one pair to a plate,
 *   rooted at x = −16.0, −3.5 and +9.5 (`limbs`). Each is a five-sided
 *   spar 5.6 m long on radii of 0.51 to 0.38 m, level 0.9 m under the
 *   rims and swept 0.45 rad forward, its root 1.4 m inside its plate's
 *   flank at that height. The tips stand 8.3, 10.5 and 8.9 m off the
 *   keel. The after pair roots 1.5 m ahead of the last plate's lip, so its
 *   tip ends 1.6 m abaft the middle plate's corners and leaves that join
 *   open.
 * - **The telson**, `telson`, black: a five-sided cone, its base ring the
 *   stern at −25, 3.4 m across from above, its apex 9 m forward at −16.0,
 *   1.5 m inside the last plate; 7.5 m of it stands astern of that
 *   plate's lip on the keel and 4.8 m astern of its two corners.
 * - **Five photophore marks**, below.
 *
 * WHAT IS ROOTED IN WHAT. The whole root end of each scape, of the
 * rostrum, of every limb and of every dorsal spine is inside the shell,
 * and so is the telson's apex, the mount's foot and the dome's underside.
 * Measured off the scene as built with `lappedShell` `inside`, a root end
 * as its cap's ring and three rings inside it.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs chorister` reads the
 * baked map: mirror 0.97; fill 0.44; two waists of 24 and 21 %, stern to
 * bow, one at each join; forked reach 12 %; the nearest plan a hull of
 * its own navy. The same command reads which hull that is, live. The limb
 * band binds a hull over 50 m and not this one. What the measure asks of
 * the shape, which a later edit can break without any part looking wrong:
 *
 * - **A notch counts from a tenth of the widest body beam**, 16.25 m on
 *   the map: 1.6 m. The two joins read 2.5 m deep each, on the plates
 *   alone as on the whole hull.
 * - **The waists are counted over the middle 70 % of the length**, so
 *   from x = −17.5. The last plate's lip is at −17.5 for that: with it at
 *   −21 its widest beam stood outside the count, and the after join read
 *   a notch against a plate still widening.
 * - **A drawn corner fills the notch behind it.** The measure takes a
 *   lapped shell as body out to its corners, so a notch is read abaft
 *   their points. The middle plate comes out at 0.45 of its own lip and
 *   widens evenly (`early: 1`): widening at once, it had passed the
 *   head's beam by the head's corners and the forward join read no waist.
 * - **A part 1.5 m thick or more (3 % of the length) is read as body.**
 *   The scapes, the whips, the limbs and the rostrum are all under it, so
 *   the keel between the antennae reads as open water.
 *
 * WHAT MOVED from the model before, and why:
 *
 * - **The plan.** Three orbs of nearly one size are a head, a middle plate
 *   half as wide again and a small last plate: widest amidships and drawn
 *   down at both ends, as the orbs were, since a lapped plate is widest
 *   at its lip and three of one size read as a pipe cut off square. The
 *   beams at the lips are 12.8, 17.4 and 10.8 m for orbs 12.3, 14.8 and
 *   12.3 m across, and the crowns there 4.2, 5.9 and 3.7 m for orbs 3.56,
 *   4.75 and 3.56 m in half-height. Taller and wider at the lip than the
 *   orbs were amidships, because a plate is narrow and low where it comes
 *   out: from the target's three cameras the body shows 89, 94 and 94 %
 *   of the area the orbs showed. A first draft at the orbs' own figures
 *   showed 73 to 79 %.
 * - **The seams and their pale lines are gone**: a lapped plate's lip is
 *   its own after edge, and the join is the lap.
 * - **The two tail spines are gone**: the last plate's drawn corners
 *   stand where they lay, either side of the telson. The block names
 *   neither.
 * - **The dome** is 0.5 m narrower and stands 0.45 m further forward and
 *   0.18 m nearer the keel, on the middle plate's open back. At 9.0 m
 *   across its starboard edge overhung the plate's flank.
 * - **The antennae** root 1.4 m further aft and 0.4 m nearer the keel, in
 *   the head's shoulder where the plate is deep enough to hold a scape's
 *   whole root end, and each scape is 1.2 m longer to the elbow it had.
 * - **The telson** is 9 m long for 5.08, since the last plate ends 3.6 m
 *   further forward than the last orb did.
 * - **The gun's mount** is 0.24 m taller, bedded in a plate that slopes
 *   under it. **The limbs** are 0.5 m longer, rooted further inside a
 *   thinner shell. **The middle dorsal spine** stands abaft the dome,
 *   where the model before stood it against the dome's side.
 * - **All five lights**, below.
 *
 * THE LIGHT. The resting band is 16–35, "dim accent-colour running lights
 * along the hull line", and the block's "a short row of photophores along
 * one flank and one on the other": five marks, each a rank of three
 * points 0.41 m square and 0.84 m apart (`pointRank`, #2248), the names
 * and the strength the model before had. Four lie down the starboard
 * flank, centred at x = −13.2, −5.9, +3.7 and +11.6, one on the last
 * plate, two on the middle one either side of the dome, and one on the
 * head; and one to port at x = −1.8, on the middle plate abreast of the
 * dome. Each lies on the skin of one plate, clear of every lip
 * (`photophores` on a lapped shell refuses any other), at 0.66 to 0.8 of
 * its plate's half-beam, 35 to 44° off level.
 * They moved up to 2.7 m from the model before's stations, which were
 * stations on orbs. No port mark stands within 3.5 m of a starboard one
 * along the hull (`apart`).
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 2.3 m²
 * facing up at 1.7 times the strength, none hidden and none floating; on
 * the orbs it read 2.4. The lit faces that look up, summed off the file,
 * are 100.2 % of the model before's. The bake at E(16) = 1.41 read raw
 * E = 3.76 and dimmed it ×0.376 (`tools/hull-maps/models.mjs`, sig 16).
 * Nothing else is lit.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `limb_p*` and `photophore_p0`
 * are at −z, and so are `spine_gun`, its mount and the last two dorsal
 * spines.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`). The shell is
 * no ring the measure reads: the head and the last plate are cut nine
 * facets from rim to rim and the middle plate thirteen, at the rule's count
 * for a run that long, which Block 2c records as the lapped plate's
 * exception. The dome is thirteen round and seven down; the rostrum, the
 * telson, the gun, the limbs, the antennae and every spine five. `node
 * tools/hull-models/facets.mjs directorate --parts` names no ring of this
 * hull, and its unlit panels read a median edge of 2.2 m over 25, inside
 * the navy's 1 to 3 m.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 50;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The three plates, bow first as the hull has always numbered them:
 * `[fore, lip, half-beam at the lip, crown height at the lip, own]` in
 * metres. Each comes out 2 m ahead of the lip before it. The middle plate
 * is the widest, the tallest and the longest, and the last the smallest
 * (the header, "WHAT MOVED", has them beside the orbs').
 */
const PLATES = [
  [19, 7, 6.4, 4.5, { tuck: 0.74, spur: 0.3 }],
  [9, -9, 8.7, 6.1, { tuck: 0.45, early: 1, spur: 0.3 }],
  [-7, -17.5, 5.4, 4.0, { tuck: 0.6, early: 1, spur: 0.5 }],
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

const { violet, black, horn, steel } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 0.93, shell: SHELL });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_chorister';

// The body: three lapped plates, violet, black, violet from the bow, each
// trailing a pale lip over the plate astern.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);

// The bladder showing through the middle plate as a paler dome, to starboard
// of the keel, on that plate's open back and clear of both joins.
const DOME = { x: -1.6, z: 0.5, r: 4.24, squash: 0.75, stretch: 1.04 };
DOME.y = crown(DOME.x, DOME.z) - 2.2;
directorate.bladderDome(root, violet, { ...DOME, cut });

// A slender rostrum on the keel, between the antennae, its base inside the
// head. Under 1.5 m across (3 % of the length) where it leaves the head, or
// the measure reads it as body and the reach as unforked. The telson's base
// ring is the stern at −25, its apex buried forward in the last plate.
directorate.rostrum(root, black, { tip: 22, r: 0.9, length: 6, cut });
directorate.telson(root, { violet: black, black }, { tip: STERN, r: 1.86, length: 9, cut });

// The antennae (`antenna`): a matched pair, one call a side at the same
// numbers, since the accent is the spine-gun and not one of these. Both
// points are the bow. Every radius is under 0.75 m, so each run is under
// 1.5 m across from above and the measure strips it as a limb, not body.
const ANTENNA = {
  shoulder: [13.6, 0.5, 3.5],
  scape: { r: [0.72, 0.64], length: 4.8, splay: 0.5, rise: 1.1 },
  whip: { r: [0.64, 0.56, 0.3], length: 2.4, splay: 0.1, to: BOW },
};
for (const side of ['s', 'p'])
  directorate.antenna(root, { scape: black, whip: black }, { side, ...ANTENNA });

// Three dorsal spines, the middle one the tallest, raked 0.3 forward and cut
// five-sided, each standing on its plate's open back, 4 m or more along the
// hull from every light on its own side.
const SPINE = { r: 0.59, rake: -0.3, sink: 0.5 };
const spineAt = (x, z, length) => [x, crown(x, z) - SPINE.sink + (length / 2) * Math.cos(SPINE.rake), z, length];
directorate.dorsalSpines(root, black, {
  spines: [spineAt(15.8, 1.7, 3.39), spineAt(-6.4, -3, 4.24), spineAt(-14, -1.5, 3.39)],
  r: SPINE.r,
  rake: SPINE.rake,
});

// The walking limbs, folded: two matched ranks of three, one pair to a
// plate, tapered and folded 0.45 — the one place the navy allows a pair.
const LIMB = { length: 5.6, fold: 0.45 };
const LIMB_ROOTS = [-16, -3.5, 9.5];
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -0.9,
  rim: SHELL.flank,
  sink: 1.4,
  r: [0.51, 0.38],
  ...LIMB,
  cut,
});

// "One small dorsal spine-gun off the centreline", the accent: to port,
// with no partner, on a mount bedded in the head plate. Its muzzle stops
// short of the head's nose, so nothing but the antennae and the rostrum
// stands ahead of the head.
const GUN = { breech: 11, length: 7.63, z: -1.86 };
GUN.y = crown(GUN.breech, GUN.z) + 0.3;
directorate.spineGun(
  root,
  { steel, black },
  {
    x: GUN.breech + GUN.length / 2,
    y: GUN.y,
    z: GUN.z,
    r: [0.59, 0.42],
    length: GUN.length,
    mount: { x: GUN.breech + 0.5, y: GUN.y - 0.9, size: [2.03, 1.6, 1.69] },
    cut,
  }
);

// "A short row of photophores along one flank and one on the other": four
// down the starboard flank and one to port, each a rank of three points
// (`pointRank`) on the open back of one plate, clear of every lip.
const beamOf = (x) => SHELL.half(x, SHELL.over(x, 0).plate);
const at = (name, x, side, share = 0.7) => [name, x, 8, (side === 'p' ? -1 : 1) * share * beamOf(x)];
directorate.photophores(root, crimson, {
  spots: [
    at('photophore_s0', -13.2, 's'),
    at('photophore_s1', -5.9, 's', 0.78),
    at('photophore_s2', 3.7, 's', 0.66),
    at('photophore_s3', 11.6, 's'),
    at('photophore_p0', -1.8, 'p', 0.8),
  ],
  points: LIGHT,
  apart: 3.5,
  rest: SHELL.rest,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'chorister-directorate.glb');
