/**
 * The Acolyte — the Directorate's scout, 58 m (docs/units.md, "The
 * scouts"; the Acolyte block of docs/asset-prompts-3d.md Block 3, read
 * with the Directorate FACTION block and docs/factions.md "Silhouette
 * law").
 *
 * "The ears that sit still, 58 m — the Listening made a hull that holds a
 * chokepoint rather than driving past it (SIG 10 idle, 20 cruise; no
 * weapon; HYD 60 under way, 85 stationary; PR 2, 3 under the Directorate's
 * baseline; 40 m/s; 90 nodules and 15 Biomass). A squat three-tergite
 * carapace, wider in its limbs than in its shell: three overlapping
 * plates, the middle one the widest, with a waist at each of the two joins
 * between them and a third where the head plate meets its nose collar.
 * Eight hydrophone limbs walked out and planted, paired across the keel,
 * slender in the bone and stout at the knee, each ending in a hydrophone
 * spike planted point-down. The fore pair is rooted in the nose collar and
 * planted ahead of the head, one either side of a short rostrum on the
 * keel, with open water between them: the fork. The port fore hydrophone
 * is the great ear, the larger of the pair. A rank of three limbs follows
 * down each flank, the first raked ahead, the second square to the hull
 * and the third raked astern, each standing clear of the shell. A telson,
 * and a listening dome sunk low into the middle tergite. The limbs are the
 * array and the model shows them down and planted, which is the posture it
 * hears at 85 in; under way they fold flat under the shell. Nearly black:
 * a photophore on every other limb's knee, alternating sides down the
 * hull, so that no lit knee answers another across the keel."
 *
 * Accent: the great ear, `limb_p0_foot` — the port fore limb's hydrophone, the larger of the pair, with no partner its size to starboard.
 *
 * Redrawn (#2066, a hull of #2023's rollout). The model before it (#784)
 * was three plates behind a rostrum 4.2 m across whose point was the bow,
 * with six stout limbs planted in a hexapod's tripod stance, no hip
 * opposite another, and a lamp on every knee. The law's measure read that
 * as a mirror of 0.76, four waists of 12, 56, 25 and 47 %, no reach, no
 * limb either side and no accent, with the Consortium's dormant Acolyte
 * the nearest plan. The block was amended to the law first and
 * this file answers the amended block; the law's own sentence on the reach
 * was amended with it, to name planted limbs. The owner took each call in
 * session, and "WHAT THE BLOCK DOES NOT SAY" lists what was decided here.
 * Built in a state (docs/models-plan.md §3.5): the limbs are down.
 *
 * Metre-true at 58 m along +X, drawn in metres with the hull axis at
 * y = 0: the two fore hydrophones' foremost vertices are the bow at +29
 * and the telson's base ring the stern at −29, 33.9 m across the outer
 * edges of the square pair's hydrophones and 12.27 m from the eight
 * hydrophones' points to the tip of the middle plate's dorsal spine.
 * 65 parts, 2,590 triangles, four materials: the navy's `shell_violet`,
 * `shell_black` and `horn_pale` (`hullSkins`, #2248), and
 * `biolight_crimson`.
 *
 * WHAT IT IS, from the bow. Every figure is the part as cut, read off the
 * built file; a five-sided ring is a little under the radius it is drawn
 * on.
 *
 * - **The fore pair**, `limb_s0` and `limb_p0`, the fork. Each hip is a
 *   black orb centred at (+19.0, ±5.37), 0.8 m under the axis; it meets
 *   the nose collar, the pale line along it and its own femur, and no other
 *   part (`contacts.mjs`).
 *   The knees are at (+22.90, ±7.61), 2.4 m above the axis, 1.05 rad ahead
 *   of athwartships from the hips. The starboard shank runs 6.15 m in plan
 *   to an ankle at (+28.24, +10.67) and the port one 5.49 m to
 *   (+27.67, −10.35), so both hydrophones' foremost vertices are on the
 *   bow (`plantedLimbs` `to`). The two hydrophones' inner edges are
 *   19.1 m apart and the two knees' 13.1 m, and nothing stands between
 *   the limbs but the rostrum.
 * - **The great ear**, `limb_p0_foot`, pale, the accent: a five-sided
 *   hydrophone 2.66 m long by 2.53 m across from above and 4.2 m tall,
 *   where the other seven are 1.52 m by 1.45 m and 2.4 m tall. Its shank
 *   drops 4.2 m from the knee where theirs drop 6, so all eight points
 *   stand on one level, 6.0 m under the axis and 1.6 m under the middle
 *   plate's underside.
 * - **A rostrum on the keel**, `rostrum`, black: a five-sided point 6 m long
 *   from x = +19.2 to +25.2, 1.45 m across from above at its base, which
 *   is 2.4 m inside the nose, and 0.87 m across where it leaves the nose
 *   at +21.59. Its point is 3.6 m ahead of the nose and 3.8 m short of the
 *   bow.
 * - **Three tergites**, `tergite_0..2` from the stern, violet, black and
 *   violet: orbs 15.43, 18.32 and 15.43 m long, 13.19, 16.48 and 13.57 m
 *   across and 6.8, 8.8 and 7.2 m deep, from x = −24.30 to −8.87, −11.26
 *   to +7.06 and +4.70 to +20.13. The middle plate lies 2.4 m over the
 *   tail plate and the head plate 2.4 m over the middle one.
 * - **Three seams**, `tergite_seam_0..2`, black, the module's default: an
 *   orb across each join, from x = −12.04 to −7.41 and from +3.30 to
 *   +8.79, 11.87 and 14.83 m across, and the nose collar ahead of the head
 *   plate, from +16.96 to +21.59 and 12.22 m across. The collar's foremost
 *   point, +21.59, is the nose.
 * - **The listening dome**, `dome`, violet, on the keel at x = −2, the middle
 *   plate's centre: 7.08 m long, 7.15 m across, its top 5.4 m above the
 *   axis, 1.0 m over the plate's crown; six black `dome_spine`s round it.
 *   The size the model before had, moved 1 m aft with its plate.
 * - **Three dorsal spines**, `dorsal_spine_0..2` from the stern, black,
 *   five-sided, raked 0.3 rad forward, one a plate and alternating sides:
 *   3.5 m long at (−18.5, −2.0) on the tail plate, 4 m at (−8.0, +2.5) on
 *   the middle plate and 3.5 m at (+14.5, −2.0) on the head plate. Their
 *   tips are 5.76, 6.27 and 5.95 m above the axis; the middle one's is the
 *   top of the hull. The first and last touch their own plate only; the
 *   middle one touches its plate and the after seam, as the model
 *   before's did.
 * - **Three pairs of flank limbs**, `limb_s1..3` and `limb_p1..3`, port
 *   the mirror of starboard at every station (the five-sided hydrophones
 *   are turned alike rather than mirrored, so the plan reaches 17.02 m to
 *   port and 16.86 m to starboard): hips at x = +5.0, −5.0 and −20.5, 6.23, 7.22
 *   and 4.97 m off the keel, raked 0.5 rad ahead, square and 0.6 rad
 *   astern; knees at (+7.40, ±10.62), (−5.0, ±12.22) and (−23.32, ±9.09);
 *   hydrophones centred at (+9.31, ±14.13), (−5.0, ±16.22) and
 *   (−25.58, ±12.40). The first pair's hips meet the forward join's seam
 *   and the pale line along it, the second's the middle plate and the
 *   third's the tail plate, and each limb meets nothing else of the shell.
 * - **Every limb** is five parts (`plantedLimbs`): a black hip orb, a
 *   violet femur drawn on radii of 0.75 to 0.65 m, a black knee orb drawn
 *   on 1.3 m, a violet shank on 0.65 to 0.5 m and a pale hydrophone. From
 *   above the square pair's femurs are 1.43 m across, their shanks 1.24 m,
 *   every knee 2.04 m along the hull by 2.14 m across and every hip
 *   1.33 m by 1.40 m.
 * - **The telson**, `telson`, black: a seven-sided cone 6 m long, its
 *   base ring the stern at −29, 3.8 m across from above. Where the model
 *   before had it, and the size.
 * - **Four photophores**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs acolyte` read the baked
 * map on 7 December 2026: mirror 0.96 (0.9635); fill 0.35 (0.353); four
 * waists of 28, 25, 19 and 25 %, stern to bow; forked reach 12 % (12.07),
 * the map forked from x = +22.0 to the bow; three limbs a side, 7.72, 8.50
 * and 8.67 m clear to port and 7.72, 8.50 and 8.60 m to starboard; nearest
 * plan the Directorate's Chorister, then the Lure, and the first plan of
 * another navy the Consortium's dormant Thurible since #2029 redrew it,
 * then its Beacon since #2030 redrew that, then its Verger: the Knights'
 * Harvester stood there until #2031 redrew it.
 * The same command reads the nearest plan live. What the
 * measure asks of the shape, which a later edit can break without any
 * part looking wrong:
 *
 * - **A part 1.74 m thick or more (3 % of the length) is read as body.**
 *   The bones are 1.24 to 1.43 m across from above and the rostrum 0.87 m
 *   where it leaves the nose, so each limb reads as a limb and the keel
 *   ahead of the nose as open water. A build with femurs drawn on radii
 *   of 0.85 to 0.75 m read two limbs a side at 4 m clear. The knees and
 *   the great ear are over 1.74 m and stand off the keel, where the
 *   measure counts what is left as part of the limb or the reach.
 * - **Three plates have two joins, and the measure reads four notches.**
 *   A notch counts from a tenth of the widest body beam, 17 m on the map:
 *   1.7 m. The after join reads once, 3.75 m deep at x = −11.1, where the
 *   tail plate runs into the seam. The forward join reads twice, 4.0 m deep
 *   at +4.1 and 2.5 m at +8.0, aft and forward of a bulge 16.25 m across
 *   at +5.4 to +5.9: the seam with the first flank pair's hips and femur
 *   roots, which the measure's opening leaves on the body. The fourth,
 *   3.25 m deep at +17.9, is the head plate against its nose collar with
 *   the fore hips rooted in it, 13 m across at +19.4 to +19.9; that bulge
 *   is also the foremost one, which the reach is counted ahead of. With
 *   the fore hips at x = +16.5 the fourth did not read and the third read
 *   34 %.
 * - **A raked limb roots on the shoulder it rakes toward.** A femur that
 *   runs back along a widening flank is read as body with it. With the
 *   hind hips at x = −12.5, on the tail plate's forward shoulder, the bake
 *   read that plate 14.75 m across and the after join 36 % deep (35.6),
 *   over the band's 35.
 * - **The reach is counted ahead of the body's nose**, which the measure
 *   reads at +22.0: the collar's nose at +21.59 and 0.4 m of the
 *   rostrum's root. It reads 7.0 m against the band's 5.8.
 * - **The fore pair is reach and not rank.** Each fore limb reads as one
 *   piece whose centre is ahead of the body's nose, so the limbs counted
 *   are the three behind it a side. Six limbs with the fore pair ahead
 *   would count two a side.
 * - **The nearest plan is a Directorate hull.** The model before read
 *   the Consortium's Acolyte nearest and the Chorister after it. The draft
 *   pass read a body of four plates nearest the Chorister, which left the
 *   Chorister barely over the Knights' Harvester on its own row, as
 *   that hull was drawn until #2031; that build was not baked again for
 *   this header.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **Whose point is the bow**: the fore hydrophones', both of them, at
 *   +29. The rostrum ends 3.8 m short of it.
 * - **Where the reach came from.** The hull is 58 m with the fore limbs in
 *   it, so the body ends at a nose at +21.59 where the model before's
 *   collar ended at +24.22 and its rostrum ran on to the bow. The plates
 *   are drawn 0.5, 1.5 and 1 m shorter in half-length, 15.43, 18.32 and
 *   15.43 m long as cut for 16.39, 21.21 and 17.36, at x = −16.5, −2 and
 *   +12.5 for −17, −1 and +14. Their heights are the model before's, and
 *   so are the middle and head plates' beams. The tail plate is drawn
 *   0.2 m wider in half-beam, 13.19 m across as cut for 12.80: the draft
 *   pass's number, kept. With the model before's the bake read the after
 *   join 27.5 % and the Chorister barely moved, in band either way.
 * - **Slender bones, stout knees.** The model before drew its femurs on
 *   radii of 1.1 to 0.9 m, its shanks on 0.9 to 0.7 m and its hips on
 *   1.1 m, and the measure read no limb 4 m clear: 3.5 m at most. The
 *   hips are drawn on 0.85 m here, their centres 0.7 m inside the flank
 *   for 0.5. The knees keep their 1.3 m and the hydrophones their 0.8 m
 *   by 2.4 m.
 * - **The rostrum is slender and short**: five-sided on a radius of 0.8 m
 *   and 6 m long, where the model before drew a seven-sided cone on 2.2 m
 *   and 9 m long.
 * - **The fore pair's numbers.** A thigh 4.5 m out where the rank's is 5,
 *   so the knee stands 1.3 m ahead of the nose, and a rake of 1.05 rad.
 * - **How much larger the great ear is**: 1.75 times the others in every
 *   dimension, drawn on 1.4 m by 4.2 m.
 * - **Which knees are lit**: `s0`, `p1`, `s2`, `p3`, the owner's call. The
 *   model before's tripod of hips survives as the light.
 * - **Three dorsal spines and one dome with no boss**, the model before's
 *   (#784): the block names no spine. The first and last moved with their
 *   plates' centres; the middle one stands at x = −8.0, where the model
 *   before had it, 6 m aft of its plate's centre for 7.
 * - **Where the hips root**, above: no limb is rooted on the head plate.
 *   The fore pair roots in the collar ahead of it and the first flank
 *   pair in the seam behind it.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2066/acolyte-floor-test.png), the baked
 * map averaged eight pixels to one shows each fore limb as four pixels
 * from the nose forward, with fainter ones under 0.2 beside them: 0.50,
 * 0.70, 0.58 and 0.78 of a pixel's ink to port, the great ear the last,
 * and 0.58, 0.69, 0.50 and 0.48 to starboard. The rostrum is 0.56 and
 * 0.16 on the keel, and seven pixels of water lie between the two limbs
 * in the last column but one.
 *
 * THE LIGHT. The resting band is 0–15, "nearly black; navigation marks
 * only, barely visible" (SIG 10, `tools/hull-maps/models.mjs`). Four
 * lights, each one point 0.84 m square on a knee's crown since #2248, where
 * a pad 1.1 m square was sunk in it. The navy's other lights are ranks of
 * three; a knee is 2.0 m long, and a rank hung half over its sides
 * (`pointRank` `count`). They are `photophore_s0` at (+22.90, +7.61),
 * `photophore_p1` at (+7.40, −10.62), `photophore_s2` at (−5.0, +12.22)
 * and `photophore_p3` at (−23.32, −9.09), alternating sides down the hull.
 * Each lit knee's partner across the keel is dark, and the nearest two
 * lit knees on opposite sides are 12.4 m apart along the hull.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 2.6 m²
 * facing up at 1.7 times the strength, none hidden and none floating. The
 * bake at E(10) = 0.92 read raw E = 3.07 and dimmed it ×0.298. As pads they
 * read 5.4 m² at 1, 5.18 and ×0.178. The lamps are on the knees for #784's reason: of
 * a planted limb's three joints the knee is the one that stands clear of
 * the shell, on top, where the chart's straight-down bake sees it
 * (docs/models-plan.md §3.2, rule 5).
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `limb_p*`, `photophore_p1` and
 * `photophore_p3` are at −z, and so are the first and last dorsal spines.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the three plates and their
 * seams fifteen round and seven down; the dome eleven by five; the telson
 * seven; the rostrum, every bone, every hydrophone and every spine five;
 * the hips and knees five by three. `node tools/hull-models/facets.mjs
 * directorate --parts` names no ring of this hull, and its unlit panels
 * read a median edge of 1.8 m over 51, inside the navy's 1 to 3 m. The
 * hull carries 87 rings where the model before carried 67: two more
 * limbs, seven rings each, and three pale lines, two each.
 *
 * `plantedLimbs` learnt `paired`, a limb's own numbers and `to` for this
 * redraw (directorate.mjs); every other builder is as the model before
 * called it.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 58;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The three tergites, stern first: `[x, half-length, half-height,
 * half-beam]`, the scales the orbs are drawn at; a fifteen-by-seven orb is
 * cut a few percent under its scale (the header has each as cut). The
 * half-heights are the model before's and so are the middle and head
 * plates' half-beams; the tail's is 0.2 m over it, and the half-lengths
 * are 0.5, 1.5 and 1 m under, which is where the reach came from (the
 * header). The seam under each is the module's default, and the head's
 * seam is the nose collar, drawn to x = 12.5 + 1.15 × 8. The stations are
 * what the measure's waists, reach and nearest plan rest on.
 */
const SEGMENTS = [
  [-16.5, 8, 3.4, 6.8],
  [-2, 9.5, 4.4, 8.5],
  [12.5, 8, 3.6, 7.0],
];
const [TAIL, MID, HEAD] = SEGMENTS.map(([x]) => x);
const NOSE = HEAD + 1.15 * SEGMENTS[2][1];

/** Where the shell's crown is at `(x, z)`, seams included, for seating a part on it. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z);

const { violet, black, horn } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 1.1, count: 1 });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_acolyte';

// The body: three overlapping plates with the Chorister's seam each,
// violet, black, violet from the stern. The rostrum is slender, under 1.74 m
// across (3 % of the length) where it leaves the nose, or the measure reads
// it as body and the reach as unforked; its point is drawn 3.5 m ahead of
// the nose's scale and stands 3.6 m ahead of the collar as cut, between the
// fore limbs. The telson's base ring is the stern at −29.
directorate.tergites(root, { violet, red: black, black, edge: horn }, { segments: SEGMENTS, cut });
directorate.rostrum(root, black, { tip: NOSE + 3.5, r: 0.8, length: 6, cut });
directorate.telson(root, { violet: black, black }, { tip: STERN, r: 2, length: 6, cut });

// The listening dome sunk low into the middle plate, the size the model
// before had it, moved with the plate's centre.
directorate.listeningDome(
  root,
  { red: violet, violet, black },
  {
    x: MID,
    y: 2.2,
    r: 3.8,
    ry: 3.2,
    studs: { radius: 2.6, lift: 2.3, length: 2.6, r: 0.45 },
    cut,
  }
);

// Three dorsal spines, one a plate, alternating sides. The first and last
// keep the model before's offsets from their plates' centres. The middle
// one keeps its station, x = −8: at the old offset of 7 m on a plate 1.5 m
// shorter it stood where the after seam's crown is 0.1 m over the plate's,
// on the seam and not on the plate.
const spine = (x, z, length) => [x, crown(x, z) + length / 2 - 0.8, z, length];
directorate.dorsalSpines(root, black, {
  spines: [spine(TAIL - 2, -2, 3.5), spine(MID - 6, 2.5, 4), spine(HEAD + 2, -2, 3.5)],
  r: 0.6,
  rake: -0.3,
});

// The eight hydrophone limbs, planted, paired across the keel (the header).
// The fore pair is the reach: rooted in the nose collar, raked 1.05 rad
// ahead, each hydrophone's foremost vertex on the bow. Three pairs follow
// down the flanks, fanned 0.5 ahead, square and 0.6 astern, each raked limb
// rooted on the shoulder it rakes toward: a femur that runs back along a
// widening flank is read as body with it. Every bone is under 1.74 m across
// from above, so the measure strips it and reads each limb as a limb.
const RANK = {
  hip: { y: -0.8, sink: 0.7, r: 0.85 },
  femur: { r: [0.75, 0.65], reach: 5, rise: 3.2 },
  knee: { r: 1.3 },
  tibia: { r: [0.65, 0.5], reach: 4, drop: 6 },
  foot: { r: 0.8, length: 2.4 },
};
const FORE = { x: 19, rake: 1.05, to: BOW, femur: { reach: 4.5 } };
// The accent: the port fore limb's hydrophone, the larger. Its shank drops
// 1.8 m less, so its point stands on the level the other seven stand on.
const GREAT_EAR = { foot: { r: 1.4, length: 4.2 }, tibia: { drop: 4.2 } };
const FLANK = [
  { x: 5, rake: 0.5 },
  { x: -5, rake: 0 },
  { x: -20.5, rake: -0.6 },
];
const joints = directorate.plantedLimbs(
  root,
  { steel: violet, black, red: horn },
  {
    segments: SEGMENTS,
    ...RANK,
    paired: true,
    cut,
    limbs: [
      { side: 's', ...FORE },
      ...FLANK.map((limb) => ({ side: 's', ...limb })),
      { side: 'p', ...FORE, ...GREAT_EAR },
      ...FLANK.map((limb) => ({ side: 'p', ...limb })),
    ],
  }
);

// The light: one small point on every other knee, alternating sides down the
// hull, so no lit knee answers another across the keel. `photophores`
// refuses a mirrored pair, and four of eight is the most this stance lights.
const LIT = ['s0', 'p1', 's2', 'p3'];
directorate.photophores(root, crimson, {
  spots: joints
    .filter(({ side, i }) => LIT.includes(`${side}${i}`))
    .map(({ side, i, knee: [x, y, z], d }) => [`photophore_${side}${i}`, x, y + d.knee.r, z]),
  points: LIGHT,
  rest: LIT.map((limb) => `limb_${limb}_knee`),
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'acolyte-directorate.glb');
