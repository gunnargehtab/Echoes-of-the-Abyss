/**
 * The Acolyte — the Directorate's scout, 58 m (docs/units.md, "The
 * scouts"; the Acolyte block of docs/asset-prompts-3d.md Block 3, read
 * with the Directorate FACTION block and docs/factions.md "Silhouette
 * law").
 *
 * "The ears that sit still, 58 m — the Listening made a hull that holds a
 * chokepoint rather than driving past it (SIG 10 idle, 20 cruise; no
 * weapon; HYD 60 under way, 85 stationary; PR 2, 3 under the Directorate's
 * baseline; 40 m/s; 90 nodules and 15 Biomass). A squat carapace, wider in
 * its limbs than in its shell: three lapped plates behind a nose plate,
 * the middle one the widest, each coming out narrow from under the plate
 * ahead and flaring to a pale lip that stands over the plate astern, its
 * after corners drawn out to points, with a waist at each of the two
 * joins between them and a third where the head plate comes out from
 * under the nose plate; the last plate the smallest, so the stern ends in
 * its two points and the telson between them. Eight hydrophone limbs
 * walked out and planted, paired across the keel, slender in the bone and
 * stout at the knee, each ending in a hydrophone spike planted
 * point-down. The fore pair is rooted in the nose plate and planted ahead
 * of the head, one either side of a short rostrum on the keel, with open
 * water between them: the fork. The port fore hydrophone is the great
 * ear, the larger of the pair. A rank of three limbs follows down each
 * flank, the first raked ahead, the second square to the hull and the
 * third raked astern, each standing clear of the shell. A telson, and a
 * listening dome sunk low into the middle plate's open back, clear of
 * both joins. The limbs are the array and the model shows them down and
 * planted, which is the posture it hears at 85 in; under way they fold
 * flat under the shell. Nearly black: a photophore on every other limb's
 * knee, alternating sides down the hull, so that no lit knee answers
 * another across the keel."
 *
 * Accent: the great ear, `limb_p0_foot` — the port fore limb's hydrophone, the larger of the pair, with no partner its size to starboard.
 *
 * Redrawn in lapped plates (#2270, a hull of #2248's second step; the
 * plate is `lappedShell`, factions/directorate.mjs, which the Thurible
 * wore first, #2268). The model before it was three orbs with a seam orb
 * across each join and a nose collar, a fourth seam orb, ahead of the head
 * (#2066). The block was amended to the plate first, and this file
 * answers the amended block. What a player knew the hull by is kept: the
 * eight planted limbs, their stance and their sizes, the great ear, the
 * studded dome on the middle plate, the lights on every other knee.
 * "WHAT MOVED" lists the rest. Built in a state (docs/models-plan.md
 * §3.5): the limbs are down.
 *
 * Metre-true at 58 m along +X, drawn in metres with the plates' rims on
 * y = 0: the two fore hydrophones' foremost vertices are the bow at +29
 * and the telson's base ring the stern at −29, 32.9 m across the outer
 * edges of the square pair's hydrophones and 12.2 m from the eight
 * hydrophones' points to the tip of the middle plate's dorsal spine.
 * 68 parts, 2,280 triangles, four materials: the navy's `shell_violet`,
 * `shell_black` and `horn_pale` (`hullSkins`, #2248), and
 * `biolight_crimson`. The model before was 65 parts and 2,590 triangles.
 *
 * WHAT IT IS, from the bow. Every figure is read off the built file.
 *
 * - **The fore pair**, `limb_s0` and `limb_p0`, the fork. Each hip is a
 *   black orb centred at (+18.6, ±2.8), 0.6 m under the rims and 1.8 m
 *   inside the nose plate's flank. The knees are at (+22.4, ±5.1), 2.6 m
 *   above the rims, 1.05 rad ahead of athwartships from the hips, and
 *   both hydrophones' foremost vertices are on the bow (`plantedLimbs`
 *   `to`). Nothing stands between the two limbs but the rostrum.
 * - **The great ear**, `limb_p0_foot`, pale, the accent: a five-sided
 *   hydrophone 2.66 m long by 2.53 m across from above and 4.2 m tall,
 *   where the other seven are 1.52 m by 1.45 m and 2.4 m tall. Its shank
 *   drops 4.2 m from the knee where theirs drop 6, so all eight points
 *   stand on one level, 5.8 m under the rims and 1.5 m under the middle
 *   plate's underside.
 * - **A rostrum on the keel**, `rostrum`, black: a five-sided point 6 m
 *   long from x = +19.1 to +25.1, its base 2.5 m inside the nose. Its
 *   point is 3.5 m ahead of the nose and 3.9 m short of the bow.
 * - **The nose plate**, `tergite_3`, black: from a rounded nose at +21.6
 *   to its lip at +13.5 on the keel, 12.2 m across and 3.7 m tall there,
 *   its corners drawn 1.2 m aft of the lip.
 * - **Three lapped plates behind it**, `tergite_2..0`, violet, black and
 *   violet. The head comes out from under the nose plate at +15.5 and
 *   runs to its lip at +2.5, 16.0 m across and 4.5 m tall. The middle
 *   plate comes out at +4.5 and runs to −11.5, 19.2 m across and 5.5 m
 *   tall, the widest. The last comes out at −9.5 and runs to −20.5,
 *   12.2 m across and 3.5 m tall. Their after corners are drawn 2.0, 2.9
 *   and 3.05 m aft of their lips, so the stern ends in two points at
 *   −23.55 with the telson between them. Each plate is three parts and one
 *   closed solid: its skin; its pale lip, `tergite_lip_i`; and
 *   `tergite_shade_i`, black, the neck that comes out from under the lip
 *   ahead, the wall under its own lip and its belly, three quarters as
 *   deep as the crown is tall: 4.3 m under the middle plate's lip, so the
 *   hull is 9.8 m from belly to crown there, where the orb was 8.8.
 * - **The listening dome**, `dome`, violet, on the keel at x = −4.4 on the
 *   black middle plate: 7.1 m long and 7.2 m across as cut, the model
 *   before's size, its top 5.5 m above the rims and 1.0 m over the
 *   plate's crown, as the model before's stood; six black `dome_spine`s
 *   round it. It stands on that plate's skin alone: its foot runs from
 *   x = −6.95 to −1.3, 3.3 m short of the plate's own pale lip and 3.8 m
 *   abaft the head's lip. Its widest ring is 0.9 to 2.4 m under the shell
 *   all the way round.
 * - **Three dorsal spines**, `dorsal_spine_0..2` from the stern, black,
 *   five-sided, raked 0.3 rad forward, one a plate and alternating sides:
 *   3.5 m long at (−16.0, −1.6) on the last plate, 4 m at (+0.9, +2.6)
 *   on the middle plate, ahead of the dome, and 3.5 m at (+9.0, −2.0) on
 *   the head. The middle one's tip, 6.4 m above the rims, is the top of
 *   the hull. Each base is 0.8 m under its plate's crown.
 * - **Three pairs of flank limbs**, `limb_s1..3` and `limb_p1..3`, port
 *   the mirror of starboard at every station (the five-sided hydrophones
 *   are turned alike rather than mirrored, so the plan reaches 16.52 m to
 *   port and 16.37 m to starboard): hips at x = +4.6, −8.6 and −18.4, on
 *   the head, the middle and the last plate, each 2 to 3 m ahead of its
 *   plate's lip, 4.7, 6.7 and 3.9 m off the keel; raked 0.5 rad ahead,
 *   square and 0.6 rad astern; knees at (+6.9, ±9.1), (−8.6, ±11.7) and
 *   (−21.3, ±8.0).
 * - **Every limb** is five parts (`plantedLimbs`), at the model before's
 *   sizes: a black hip orb, a violet femur drawn on radii of 0.75 to
 *   0.65 m, a black knee orb drawn on 1.3 m, a violet shank on 0.65 to
 *   0.5 m and a pale hydrophone.
 * - **The telson**, `telson`, black: a seven-sided cone 10.5 m long, its
 *   base ring the stern at −29, 3.8 m across from above, its apex at
 *   −18.5, 2 m inside the last plate; 8.5 m of it stands astern of that
 *   plate's lip on the keel and 5.45 m astern of its two corners.
 * - **Four photophores**, below.
 *
 * WHAT IS ROOTED IN WHAT. Every hip's centre is 1.4 m inside its plate's
 * flank at its own height, the fore pair's 1.8 m, and the whole root end
 * of every femur is inside the shell; so is the rostrum's, each dorsal
 * spine's, the telson's apex and the dome's underside. Measured off the
 * scene as built with `lappedShell` `inside`, a root end as its cap's
 * ring and three rings inside it.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs acolyte` reads the baked
 * map: mirror 0.96; fill 0.33; three waists of 30, 20 and 20 %, stern to
 * bow; forked reach 13 %; three limbs a side, 6.0, 7.4 and 7.8 m clear to
 * port and 5.8, 7.5 and 7.5 m to starboard; the nearest plan a hull of
 * its own navy. The same command reads which hull that is, live. What
 * the measure asks of the shape, which a later edit can break without any
 * part looking wrong:
 *
 * - **A part 1.74 m thick or more (3 % of the length) is read as body.**
 *   The bones and the rostrum are under it, so each limb reads as a limb
 *   and the keel ahead of the nose as open water.
 * - **A notch counts from a tenth of the widest body beam**, 17.75 m on
 *   the map: 1.8 m. The three joins read 3.75, 2.5 and 2.25 m deep, stern
 *   to bow, and on the plates alone 2.25, 2.75 and 2.25 m: the after
 *   join's reading is part limb, the after hips' roots being body. The
 *   third is the head against the nose plate. With the nose plate 5 m
 *   long it read as a cap on the head; at 8.1 m it is a plate.
 * - **A drawn corner fills the notch behind it.** The measure takes a
 *   lapped shell as body out to its corners, so a notch is read abaft
 *   their points. With the head's and the nose plate's corners at 0.3
 *   and 0.25 of their half-beams the two forward joins read 1.25 m each,
 *   and no waist; they are 0.25 and 0.2.
 * - **A waist over 35 % is no join, and one under a tenth of the beam is
 *   none either.** The last plate at 0.55 of its lip read 38 % against
 *   the middle plate, and at 0.7 the plates alone read 2.0 m where 1.8 m
 *   counts; it comes out at 0.67.
 * - **The waists are counted over the middle 70 % of the length**, so
 *   from x = −20.3. The last plate's lip is at −20.5 for that.
 * - **The fore pair is reach and not rank.** Each fore limb reads as one
 *   piece whose centre is ahead of the body's nose, so the limbs counted
 *   are the three behind it a side.
 * - **A flank limb roots close ahead of its plate's lip.** Rooted further
 *   forward, on the narrow of the plate, it stands beside the corner
 *   ahead and reads shorter by the corner.
 *
 * WHAT MOVED from the model before, and why:
 *
 * - **The plan.** Three orbs and a collar are a nose plate, a head, a
 *   middle plate and a small last plate: widest amidships and drawn down
 *   at both ends, as the orbs were, since a lapped plate is widest at its
 *   lip and three of one size read as a pipe cut off square. The beams at
 *   the lips are 12.2, 16.0, 19.2 and 12.2 m, for a collar 12.2 m across
 *   and orbs 13.6, 16.5 and 13.2 m, and the crowns there 3.7, 4.5, 5.5
 *   and 3.5 m for orbs 3.6, 4.4 and 3.4 m in half-height. Taller and
 *   wider at the lip than the orbs were amidships, because a plate is
 *   narrow and low where it comes out: from the target's three cameras
 *   the body shows 89, 96 and 94 % of the area the orbs showed. A first
 *   draft at the orbs' own figures showed 74 to 78 %.
 * - **The nose collar is a plate**, 8.1 m long with the hull's rounded
 *   nose, where it was a seam orb 4.6 m long. The fore hips root in it,
 *   as they rooted in the collar.
 * - **The seams and their pale lines are gone**: a lapped plate's lip is
 *   its own after edge, and the join is the lap.
 * - **The hull is 1.0 m narrower across the limbs**, 32.9 m for 33.9: the
 *   limbs are the size they were, rooted in flanks that stand nearer the
 *   keel. The flank hips stand at x = +4.6, −8.6 and −18.4 for +5.0, −5.0
 *   and −20.5, each by its plate's lip.
 * - **The dome** stands 2.4 m further aft, on the middle plate's open
 *   back. **The middle dorsal spine** stands ahead of it, at +0.9 for
 *   −8.0, where the plate's lip now is.
 * - **The telson** is 10.5 m long for 6, since the last plate ends 3.8 m
 *   further forward than the last orb did.
 *
 * THE LIGHT. The resting band is 0–15, "nearly black; navigation marks
 * only, barely visible" (SIG 10, `tools/hull-maps/models.mjs`). Four
 * lights, each one point 0.84 m square on a knee's crown (`pointRank`
 * `count`, #2248), the names and the strength the model before had:
 * `photophore_s0` at (+22.4, +5.1), `photophore_p1` at (+6.9, −9.1),
 * `photophore_s2` at (−8.6, +11.7) and `photophore_p3` at (−21.3, −8.0),
 * alternating sides down the hull. Each lit knee's partner across the
 * keel is dark. They moved with their knees, up to 3.6 m. No light lies on
 * the shell.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 3.1 m²
 * facing up at 1.7 times the strength, none hidden and none floating. The
 * lit faces that look up, summed off the file, are 98.4 % of the model
 * before's. The bake at E(10) = 0.92 read raw E = 3.34 and dimmed it
 * ×0.276. The lamps are on the knees for #784's reason: of a planted
 * limb's three joints the knee is the one that stands clear of the shell,
 * on top, where the chart's straight-down bake sees it
 * (docs/models-plan.md §3.2, rule 5).
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `limb_p*`, `photophore_p1` and
 * `photophore_p3` are at −z, and so are the first and last dorsal spines.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`). The shell is
 * no ring the measure reads: the nose plate and the last plate are cut
 * nine facets from rim to rim, the head eleven and the middle plate
 * thirteen, at the rule's count for a run that long, which Block 2c records
 * as the lapped plate's exception. The dome is eleven by five; the telson
 * seven; the rostrum, every bone, every hydrophone and every spine five;
 * the hips and knees five by three. `node tools/hull-models/facets.mjs
 * directorate --parts` names no ring of this hull, and its unlit panels
 * read a median edge of 1.8 m over 53, inside the navy's 1 to 3 m.
 *
 * `plantedLimbs` learnt `flank` for this redraw (directorate.mjs): the
 * shell's half-beam at a station and a height, for a hull whose shell is
 * not `tergites`' orbs.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 58;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The three plates and the nose collar ahead of them, stern first:
 * `[fore, lip, half-beam at the lip, crown height at the lip, own]` in
 * metres. The middle plate is the widest and the tallest and the last
 * the smallest (the header, "WHAT MOVED", has them beside the orbs').
 * The collar is a fourth plate, short, with the hull's rounded nose, and
 * the head comes out from under its lip: the third waist. The stations
 * and beams are what the measure's waists, reach and nearest plan rest on.
 */
const PLATES = [
  [-9.5, -20.5, 6.1, 3.75, { tuck: 0.67, early: 1, spur: 0.5 }],
  [4.5, -11.5, 9.6, 5.75, { tuck: 0.5, early: 1, spur: 0.3 }],
  [15.5, 2.5, 8.0, 4.75, { tuck: 0.56, spur: 0.25 }],
  [21.6, 13.5, 6.1, 4.0, { tuck: 0.85, spur: 0.2 }],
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

const { violet, black, horn } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 1.1, count: 1 });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_acolyte';

// The body: three lapped plates, violet, black, violet from the stern, and
// the black nose collar, each trailing a pale lip over the plate astern. The
// rostrum is slender, under 1.74 m across (3 % of the length) where it leaves
// the nose, or the measure reads it as body and the reach as unforked. The
// telson's base ring is the stern at −29, its apex inside the tail plate.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);
directorate.rostrum(root, black, { tip: NOSE + 3.5, r: 0.8, length: 6, cut });
directorate.telson(root, { violet: black, black }, { tip: STERN, r: 2, length: 10.5, cut });

// The listening dome sunk low into the middle plate's open back, clear of
// both joins.
const DOME = { x: -4.4, r: 3.8, ry: 3 };
DOME.y = crown(DOME.x, 0) - 2;
directorate.listeningDome(
  root,
  { red: violet, violet, black },
  {
    ...DOME,
    studs: { radius: 2.6, lift: 2.2, length: 2.6, r: 0.45 },
    cut,
  }
);

// Three dorsal spines, one a plate, alternating sides, each with its base
// in its plate's open back.
const spine = (x, z, length) => [x, crown(x, z) + length / 2 - 0.8, z, length];
directorate.dorsalSpines(root, black, {
  spines: [spine(-16, -1.6, 3.5), spine(0.9, 2.6, 4), spine(9, -2, 3.5)],
  r: 0.6,
  rake: -0.3,
});

// The eight hydrophone limbs, planted, paired across the keel (the header).
// The fore pair is the reach: rooted in the nose collar, raked 1.05 rad
// ahead, each hydrophone's foremost vertex on the bow. Three pairs follow
// down the flanks, fanned 0.5 ahead, square and 0.6 astern. Every bone is
// under 1.74 m across from above, so the measure strips it and reads each
// limb as a limb.
const RANK = {
  hip: { y: -0.6, sink: 1.4, r: 0.85 },
  femur: { r: [0.75, 0.65], reach: 5, rise: 3.2 },
  knee: { r: 1.3 },
  tibia: { r: [0.65, 0.5], reach: 4, drop: 6 },
  foot: { r: 0.8, length: 2.4 },
};
const FORE = { x: 18.6, rake: 1.05, to: BOW, hip: { sink: 1.8 }, femur: { reach: 4.5 } };
// The accent: the port fore limb's hydrophone, the larger. Its shank drops
// 1.8 m less, so its point stands on the level the other seven stand on.
const GREAT_EAR = { foot: { r: 1.4, length: 4.2 }, tibia: { drop: 4.2 } };
const FLANK = [
  { x: 4.6, rake: 0.5 },
  { x: -8.6, rake: 0 },
  { x: -18.4, rake: -0.6 },
];
const joints = directorate.plantedLimbs(
  root,
  { steel: violet, black, red: horn },
  {
    flank: SHELL.flank,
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
