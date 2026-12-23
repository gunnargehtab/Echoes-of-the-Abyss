/**
 * The Chorister, the Directorate's own — 50 m (docs/units.md; the Chorister
 * block of docs/asset-prompts-3d.md Block 3, read with the Directorate
 * FACTION block and docs/factions.md "Silhouette law"). The block pairs
 * the kind with the Directorate; the other three navies field the kind in
 * their own shape language, and this model is the kind's canonical one.
 *
 * "The cohort hull, 50 m — the shortest and cheapest hull in the roster,
 * grown chitin over a pressure bladder (SIG 16 idle, 24 cruise). Three
 * overlapping segments with the bladder showing through the middle one as
 * a paler dome, a rostrum, a telson, folded walking limbs, one small
 * dorsal spine-gun off the centreline. An antenna reaches ahead of the
 * head either side of the rostrum, with open water between them: a bare
 * feeler off each shoulder of the head plate, the two a matched pair. Dim:
 * a short row of photophores along one flank and one on the other, in a
 * pattern that repeats on neither side."
 *
 * Accent: the spine-gun, `spine_gun` — one barrel on the head plate, to port of the keel, with no partner to starboard.
 *
 * Redrawn (#2027, a hull of #2023's rollout). The model before it was a
 * port of the approved export, part for part (#649): bow on +x, 59 units
 * drawn for 50 m, three plates behind a rostrum 4.2 m across whose point
 * was the bow, and nothing else ahead of the head. The law's measure read
 * that as a mirror of 0.98, four waists of 16, 27, 13 and 18 %, no reach
 * and no accent, with the Acolyte the nearest plan. The block was
 * amended to the law first, by one sentence, the antennae, and this file
 * answers the amended block. The body is the model before's, and "WHAT
 * THE BLOCK DOES NOT SAY" lists what of it moved.
 *
 * Metre-true at 50 m along +X, drawn in metres with the hull axis at
 * y = 0: the two antennae's points are the bow at +25 and the telson's
 * base ring the stern at −25, 18.4 m across the tips of the limbs and
 * 12.8 m from the underside of the middle plate to the tip of the middle
 * dorsal spine. 44 parts, 2,322 triangles, five materials: the navy's
 * `shell_violet`, `shell_black`, `horn_pale` and `weld_steel`
 * (`hullSkins`, #2248), and `biolight_crimson`.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`, a matched pair: two
 *   calls at one set of numbers (`antenna`). Each is a black scape rooted
 *   in the head plate's shoulder at (+15, ±3.9), 1 m above the axis, 3.6 m
 *   long, splayed 0.55 rad outboard and rising 0.6 m to an elbow at
 *   (+18.1, ±5.8); and a black whip from the elbow, 2.4 m at 0.1 rad
 *   outboard to a bend at (+20.5, ±6.0) and from the bend dead ahead and
 *   level to its point at +25.0, the bow. The head's nose is at +19.0, so
 *   each stands 6.0 m ahead of it. The scape is drawn on radii of 0.72 to
 *   0.64 m and is 1.33 m across from above as cut; the whip on 0.64, 0.56
 *   and 0.3 m, 1.19 m across at the elbow, 1.04 m at the bend and 0.54 m
 *   at the point. From the bends forward the two whips' axes are 12.0 m
 *   apart, and on the baked map the pair are 10.75 m apart where they are
 *   nearest ahead of the nose, at x = +19.6, with nothing between them but
 *   the rostrum. The port antenna is the starboard one's path mirrored;
 *   the five-sided section is not turned over with it, so the whips'
 *   boxes sit 0.08 m apart across and 0.04 m in height from a mirrored
 *   pair's, and the scapes' 0.05 m and 0.03 m; the boxes' sizes agree to
 *   0.005 m. Each scape meets the head plate, its seam and its own whip,
 *   and each whip its scape and nothing else (`contacts.mjs`). A scape's
 *   axis runs inside the seam from x = +16.2 to +16.8, 0.12 m under its
 *   surface at +16.5: rooted in it, with its top and outboard edge clear.
 * - **A rostrum on the keel**, black: a five-sided point 6 m long and 1.63 m
 *   across from above at its base, which is 3.0 m inside the head's nose,
 *   and 0.81 m across where it leaves the nose; its point is at +22.0,
 *   3.0 m ahead of the nose and 3.0 m short of the bow.
 * - **Three tergites**, `tergite_0..2`, numbered from the bow as the model
 *   before numbered them, violet, black and violet: orbs 13.4, 15.0 and
 *   13.4 m long, 12.3, 14.8 and 12.3 m across and 7.1, 9.5 and 7.1 m deep
 *   as cut, from x = +4.3 to +17.7, −8.8 to +6.2 and −21.1 to −7.7. The
 *   head lies 1.9 m over the middle plate as cut, and the middle plate
 *   1.1 m over the last.
 * - **Three seams**, `tergite_seam_0..2`, black: an orb at 0.85 of each
 *   plate's half-length forward of its centre, 4.0, 4.5 and 4.0 m long,
 *   11.1, 13.3 and 11.1 m across and 6.8, 9.0 and 6.8 m deep as cut, so
 *   each is inside its plate's depth and 0.6 to 0.75 m inside its beam a
 *   side. The head's seam is the nose, from +15.0 to +19.0. The other two
 *   lie across the joins, from +3.15 to +7.7 and from −10.4 to −6.4.
 *   Each carries a pale line along its crest, `tergite_crest_0..2`, inside
 *   its beam (#2248).
 * - **The bladder dome**, `bladder_dome`, violet on the black middle plate:
 *   8.2 m long and 9.0 m across as cut, centred at (−2.05, +0.68), 0.85 m
 *   aft of the plate's centre and to starboard of the keel, its top 5.6 m
 *   above the axis and 1.0 m over the plate under its centre.
 * - **The spine-gun**, `spine_gun`, steel, the accent: one five-sided
 *   barrel 7.63 m long from x = +11.0 to +18.6, its axis 1.86 m to port of
 *   the keel and 3.05 m above the hull's, on radii of 0.59 m at the breech
 *   to 0.42 m at the muzzle, 1.07 m across from above at the breech as
 *   cut. The muzzle is 0.4 m short of the head's nose. Its mount,
 *   `spine_gun_mount`, black: a block 2.03 m long, 1.69 m across and
 *   1.36 m tall at the head plate's centre, x = +11.1. The barrel touches
 *   the head plate, its seam and the mount.
 * - **Three dorsal spines**, `dorsal_spine_0..2`, black, five-sided and
 *   raked 0.3 rad forward, each centred 1.65 m aft of its plate's centre,
 *   alternating sides: 3.4 m long at (+9.45, −1.69) on the head, 4.2 m at
 *   (−2.85, +2.12) on the middle plate, where it also meets the dome, and
 *   3.4 m at (−15.95, −1.69) on the last. Their tips are 6.45, 8.05 and
 *   6.45 m above the axis; the middle one's is the top of the hull.
 * - **Three limbs a side**, `limb_s0..2` and `limb_p0..2`, black, paired
 *   across the keel and numbered from the stern, one pair to a plate,
 *   centred at x = −11.05, −1.2 and +8.65 (`limbs`). Each is a five-sided
 *   spar 5.08 m long on radii of 0.51 to 0.38 m, 0.97 m across from above
 *   as cut, its axis 1.02 m under the hull's, laid athwartships and swept
 *   0.45 rad forward: from 4.3 m off the keel at the root to 9.2 m at the
 *   tip. The tips stand 3.05 m outboard of the head and last plates as cut
 *   and 1.8 m outboard of the middle one. Each touches its own plate and
 *   nothing else.
 * - **The telson**, `telson`, black: a five-sided cone, its base ring the
 *   stern at −25, 3.4 m across from above, its apex 5.08 m forward inside
 *   the last plate; 3.9 m of it stands astern of that plate. Two black
 *   tail spines, `tail_spine_s` and `tail_spine_p`, 4.24 m long, lie
 *   either side of it from x = −22.2 to −18.15, 2.1 to 4.3 m off the
 *   keel, base aft and point forward, splayed 0.4 rad.
 * - **Five photophore marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs chorister` read the baked
 * map on 23 December 2026: mirror 0.98 (0.975); fill 0.54; five waists of
 * 20, 28, 19, 20 and 20 %, stern to bow, at x = −9.6, −7.1, +3.9, +7.1 and
 * +15.1; forked reach 12 % (11.5), the map forked from x = +19.25 to the
 * bow; no limb counted either side; nearest plan the Directorate's
 * Acolyte, then the Thurible, the Succentor and the Lure, and the first
 * plan of another navy the Consortium's Thurible since #2029 redrew it,
 * then the Consortium's Verger, Beacon and Gantry, its Caisson having
 * stood among them until #2030 redrew it and the Knights' Harvester ahead
 * of them until #2031 redrew that. `node tools/hull-models/plans.mjs chorister` reads
 * the nearest plan live. Seven things the measure asks of the shape
 * or says of its neighbours, which a later edit can break without any
 * part looking wrong:
 *
 * - **A part 1.5 m thick or more (3 % of the length) is read as body.**
 *   The scapes are 1.33 m across, the whips 1.19 m and under, the limbs
 *   0.97 m and the rostrum 0.81 m where it leaves the nose, so the keel
 *   between the antennae reads as open water and each limb as a limb. The
 *   model before carried a rostrum 4.2 m across, which read as body to
 *   within 1.75 m of the bow: no fork. Where a scape lies along the head's
 *   seam the measure reads the two as one body, 12.25 m across at
 *   x = +17.4, and that is the foremost bulge it counts the reach ahead
 *   of.
 * - **The reach is counted ahead of the body's nose**, which the measure
 *   reads at +19.25: the seam's nose at +19.0 and 0.25 m of the rostrum's
 *   root. It reads 5.75 m against the band's 5: a head a metre longer
 *   breaks it.
 * - **A notch counts from a tenth of the widest body beam**, 15.5 m on the
 *   map: 1.55 m. Each of the two joins reads twice, aft and forward of
 *   the widest beam of the seam that lies across it: 2.25 and 3.5 m deep
 *   at the after join and 2.5 m both at the forward one. The fifth, at
 *   +15.1, is no join and not the shell's: it is 2.5 m deep, between the
 *   head plate's widest beam and the seam with the scapes fused to it by
 *   the measure's opening. The seam alone is 11.0 to 11.1 m across there,
 *   a notch of 1.25 m, which does not count. The band rests on the four
 *   at the joins. The model before read those four, at 1.75, 3.25, 1.75
 *   and 2.25 m.
 * - **The limbs are not counted, and need not be.** The band binds a hull
 *   over 50 m. They read 3.6 m clear at the after pair, 3.25 m at the
 *   forward pair and 1.7 to 1.75 m at the middle pair, under the 4 m at
 *   which a limb counts; the model before's read 3.6, 3.25 and 1.8 to
 *   2.0 m. Each antenna reads as one stripped piece 6.8 m clear, and its
 *   centre is ahead of the body's nose, so it is reach and no limb.
 * - **The nearest plan is a Directorate hull**, the Acolyte, ahead of
 *   the Consortium's Thurible and Verger. The Knights' Harvester stood
 *   between those two until #2031 redrew it.
 * - **The Acolyte's nearest plan was not this hull for a time.** On the
 *   model before it was, by a hair over the Consortium's Acolyte. The
 *   redraw put the Consortium's variant, a dormant one
 *   (docs/models-plan.md §3.4), nearest the Acolyte. A draft with
 *   antennae 0.57 m across and under and the nose only 0.55 m further aft
 *   read 10 % of reach, the slimmest reach in band that was tried, and
 *   still short of that lead. #2066 then redrew the Acolyte itself, and
 *   its nearest plan is this hull again.
 * - **The Lure's nearest plan is this hull**, where it was the Abyssal
 *   Submersible, and the Lure keeps a Directorate hull ahead of its first
 *   plan of another navy: the Consortium's Gantry then, and its Furnace
 *   since #2030 redrew both.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **Whose point is the bow**: the antennae's, both of them, at +25. The
 *   rostrum ends 3 m short of it.
 * - **Where the reach came from.** The hull is 50 m with the antennae in
 *   it, so the body is 44.0 m from the stern to the head's nose where it
 *   was 45.5 m. Each plate is 0.25 m shorter in half-length, 13.4 and
 *   15.0 m long as cut for 13.9 and 15.5, and stands 0.968 as far from the
 *   stern, the last 0.971. Every beam and height is the model before's,
 *   to the centimetre. The telson is where it was and the size it was;
 *   the dome, the spines, the limbs, the gun and the lamps are the size
 *   they were, each moved with its plate. A draft that kept the plates'
 *   lengths and moved the three 1.5 m aft left 2.5 m of telson astern of
 *   the last plate for 4.0 m, and read the Consortium's Gantry, as that
 *   hull stood before #2030, as the nearest plan, ahead of the Acolyte.
 * - **The rostrum is slender**: five-sided and 1.63 m across at its base,
 *   where the model before drew a seven-sided cone 4.2 m across. The
 *   measure reads a rostrum as one only under 1.5 m where it stands clear.
 * - **Antennae, bare, and not claws.** The law allows either reach. The
 *   owner's call (#2027): the cohort hull is a listener first, HYD 75
 *   (docs/units.md), and the law calls the antennae "the Listening made
 *   visible".
 * - **A matched pair**, the owner's call too: the hull's one odd part is
 *   the gun, so the antennae take one set of numbers. The Verger's and
 *   the Succentor's each differ a side.
 * - **Wide-set.** The whips' axes are 12.0 m apart on a head 12.3 m
 *   across as cut, as the Succentor's stand near its head's edges; the
 *   Verger's are set closer on its head.
 * - **Rooted in the shoulder.** At (+15, ±3.9) the head plate's top is
 *   1.72 m above the axis. The scape's root is drawn on a radius of 0.72 m
 *   about a point 1 m above the axis, so it starts in the shell and comes
 *   out of it as the plate falls away toward the seam.
 * - **How stout.** As stout as the measure still strips, 1.33 m at the
 *   scape against the 1.5 m at which a part is body, because at the
 *   chart's floor of half a pixel a metre a part this thin is under a
 *   pixel (docs/factions.md, "The test"). Averaged to that floor the
 *   baked map shows each whip as three pixels ahead of the head, 0.61,
 *   0.44 and 0.38 of a pixel's ink to port and 0.56, 0.50 and 0.33 to
 *   starboard, five pixels of water between the two and the rostrum 0.30
 *   of one pixel on the keel.
 * - **The gun ends behind the nose**, 0.4 m short of it where the model
 *   before's ended 0.13 m short, so nothing stands ahead of the head but
 *   the antennae and the rostrum.
 * - **The limbs stay folded**, the owner's call: three a side, as the
 *   block says and the model before had them.
 *
 * THE LIGHT. The resting band is 16–35, "dim accent-colour running lights
 * along the hull line", and the block's "a short row of photophores along
 * one flank and one on the other": five marks, each a rank of three
 * points 0.41 m square and 0.84 m apart since #2248 (`pointRank`), where a
 * pad 0.93 m square stood. Four lie down the starboard flank,
 * centred at x = −12.7, −5.3, +2.1 and +9.5, 4.4, 5.4, 4.7 and 5.4 m off
 * the keel, and one to port at x = −1.6, 5.3 m off. Each is dropped from
 * its station onto the plate under it, its underside on the facet and
 * tilted with it (`photophores` `rest`, #907). The port mark stands midway
 * between two starboard ones, 3.7 m along the hull from each. As a pad it
 * was at +3.8, 1.7 m from one: as a rank it lay across the seam there.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 2.4 m²
 * facing up at 1.7 times the strength, none hidden and none floating. The
 * bake at E(16) = 1.41 read raw E = 3.49 and dimmed it ×0.405
 * (`tools/hull-maps/models.mjs`, sig 16). As pads they read 4.4 m² at 1,
 * 6.19 and ×0.229: the bake draws any strength over 1 as 1, so light drawn
 * smaller and brighter sums to less before the gain and the same after it.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `limb_p*`, `tail_spine_p` and
 * `photophore_p0` are at −z, and so are `spine_gun`, its mount and the
 * first and last dorsal spines.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the three plates, their
 * seams and the bladder dome fifteen round and seven down; the rostrum,
 * the telson, the gun, the limbs, the antennae and every spine five.
 * `node tools/hull-models/facets.mjs directorate --parts` names no ring of
 * this hull, and the hull's unlit panels read a median edge of 1.9 m over
 * 29, inside the navy's 1 to 3 m. The hull carries 34 rings, the model
 * before's 28 and two for each pale line: the measure reads an antenna, a
 * five-sided run, as no ring.
 *
 * `spineGun`'s `mount.size` was written for this redraw (directorate.mjs),
 * since the mount's block was typed in the export's units; every other
 * builder is the older hulls' own.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 50;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The three tergites, bow first as the model before numbered them:
 * `[x, half-length, half-height, half-beam]`, the scales the orbs are drawn
 * at. The half-heights and half-beams are the model before's in metres;
 * the half-lengths are 0.25 m under it and the stations 0.968 as far from
 * the stern, the last 0.971, which is where the reach came from (the header, "WHAT THE
 * BLOCK DOES NOT SAY"). The seam under each is the module's default. The
 * stations are what the measure's waists, reach and nearest plan rest on
 * (the header, "THE PLAN").
 */
const SEGMENTS = [
  [11.1, 6.95, 3.56, 6.36],
  [-1.2, 7.8, 4.75, 7.63],
  [-14.3, 6.95, 3.56, 6.36],
];
const [HEAD, MID, TAIL] = SEGMENTS.map(([x]) => x);

const { violet, black, horn, steel } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 0.93, shell: SEGMENTS });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_chorister';

// The body: three overlapping plates with a seam each, violet, black, violet
// from the bow, and the bladder showing through the middle one as a paler
// dome, 0.85 m aft of the plate's centre and 0.68 m to starboard of the keel.
directorate.tergites(root, { violet, red: black, black, edge: horn }, { segments: SEGMENTS, cut });
directorate.bladderDome(root, violet, { x: MID - 0.85, y: 2.88, z: 0.68, r: 4.24, cut });

// A slender rostrum on the keel, between the antennae, its base inside the
// head. Under 1.5 m across (3 % of the length) where it leaves the head, or
// the measure reads it as body and the reach as unforked. The telson's base
// ring is the stern at −25, its apex buried forward in the last plate, and
// the two tail spines lie off it, base aft and point forward.
directorate.rostrum(root, black, { tip: 22, r: 0.9, length: 6, cut });
directorate.telson(
  root,
  { violet: black, black },
  {
    tip: STERN,
    r: 1.86,
    length: 5.08,
    tailSpines: { x: TAIL - 5.8, y: 0.85, z: 2.97, r: 0.51, length: 4.24, splay: 0.4 },
    cut,
  }
);

// The antennae (`antenna`): a matched pair, one call a side at the same
// numbers, since the accent is the spine-gun and not one of these. Both
// points are the bow. Every radius is under 0.75 m, so each run is under
// 1.5 m across from above and the measure strips it as a limb, not body.
const ANTENNA = {
  shoulder: [15, 1, 3.9],
  scape: { r: [0.72, 0.64], length: 3.6, splay: 0.55, rise: 0.6 },
  whip: { r: [0.64, 0.56, 0.3], length: 2.4, splay: 0.1, to: BOW },
};
for (const side of ['s', 'p'])
  directorate.antenna(root, { scape: black, whip: black }, { side, ...ANTENNA });

// Three dorsal spines, the middle one the tallest, alternating sides, each
// 1.65 m aft of its plate's centre, raked 0.3 forward and cut five-sided.
directorate.dorsalSpines(root, black, {
  spines: [
    [HEAD - 1.65, 4.83, -1.69, 3.39],
    [MID - 1.65, 6.02, 2.12, 4.24],
    [TAIL - 1.65, 4.83, -1.69, 3.39],
  ],
  r: 0.59,
  rake: -0.3,
});

// The walking limbs, folded: two matched ranks of three, one pair to a
// plate, tapered and folded 0.45 — the one place the navy allows a pair.
// Under 4 m clear of the body on purpose: the limb band binds hulls over
// 50 m, and these are ticks at the chart's floor, as they were.
directorate.limbs(root, black, {
  xs: [TAIL + 3.25, MID, HEAD - 2.45],
  y: -1.02,
  z: 6.78,
  r: [0.51, 0.38],
  length: 5.08,
  fold: 0.45,
  cut,
});

// "One small dorsal spine-gun off the centreline", the accent: to port,
// with no partner, on a mount at the head plate's centre. Its muzzle stops
// short of the head's nose, so nothing but the antennae and the rostrum
// stands ahead of the head.
directorate.spineGun(
  root,
  { steel, black },
  {
    x: 14.8,
    y: 3.05,
    z: -1.86,
    r: [0.59, 0.42],
    length: 7.63,
    mount: { x: HEAD, size: [2.03, 1.36, 1.69] },
    cut,
  }
);

// "A short row of photophores along one flank and one on the other": four
// down the starboard flank and one to port, midway between two of them, each
// dropped onto its plate (`rest`, #907) as a rank of three points
// (`pointRank`). `photophores` refuses any closer than `apart`.
directorate.photophores(root, crimson, {
  spots: [
    ['photophore_s0', TAIL + 1.6, 2.54, 4.4],
    ['photophore_s1', MID - 4.1, 3.39, 5.34],
    ['photophore_s2', MID + 3.25, 3.39, 4.66],
    ['photophore_s3', HEAD - 1.65, 2.54, 5.34],
    ['photophore_p0', MID - 0.4, 3.39, -5.25],
  ],
  points: LIGHT,
  apart: 3.5,
  rest: [0, 1, 2].flatMap((i) => [
    `tergite_${i}`,
    `tergite_seam_${i}`,
    `tergite_crest_${i}`,
  ]),
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'chorister-directorate.glb');
