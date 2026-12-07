/**
 * The Acolyte — the Directorate's scout, 58 m (docs/units.md, "The
 * scouts"; the Acolyte block of docs/asset-prompts-3d.md Block 3, read
 * with docs/factions.md "Silhouette law").
 *
 * DRAFT (#2066, a hull of #2023's rollout). This file is the recommended
 * draft of the redraw, not the build: the owner takes each call below in
 * session, the UNIT block is amended to the law after that and before the
 * build, and the header is then written against the amended block. Until
 * then the block reads as #784 left it:
 *
 * "The ears that sit still, 58 m — the Listening made a hull that holds a
 * chokepoint rather than driving past it (SIG 10 idle, 20 cruise; no
 * weapon; HYD 60 under way, 85 stationary; PR 2, 3 under the Directorate's
 * baseline; 40 m/s; 90 nodules and 15 Biomass). A squat three-tergite
 * carapace, wider in its limbs than in its shell, with six hydrophone
 * limbs walked out and planted — three a side, stout and jointed, the
 * forward pair raked ahead and the aft pair astern — a short rostrum, a
 * telson, and a listening dome sunk low into the middle tergite. The limbs
 * are the array and the model shows them down, planted in a hexapod's
 * tripod stance — fore and hind together a side, the middle limb a
 * half-stride the other way — which is the posture it hears at 85 in;
 * under way they fold flat under the shell. Nearly black: a photophore on
 * each limb's knee, in a pattern the stance keeps from repeating on either
 * side."
 *
 * Accent: the great ear, `limb_p0_foot` — the port fore limb's hydrophone, the larger of the pair, with no partner its size to starboard.
 *
 * WHERE THE DRAFT LEAVES THE BLOCK, each a call the owner has not taken:
 *
 * - **The stance pairs.** Eight hips at four stations, port the mirror of
 *   starboard, where the block plants a tripod that repeats on neither
 *   side. The model before, with nothing changed but its bones drawn
 *   slender, read a mirror of 0.795 against the band's 0.85.
 * - **Eight limbs, not six.** The fore pair is planted ahead of the head,
 *   either side of the rostrum, and is the forked reach the law asks for;
 *   three pairs follow down the flanks and are its rank. The measure reads
 *   a limb whose centre is ahead of the body's nose as reach and not as a
 *   flank's limb, so six limbs with the fore pair ahead read two a side.
 * - **Slender bones, stout knees.** No bone is over 1.5 m across, since
 *   the measure reads a part 1.74 m thick (3 % of the length) as body; the
 *   knees keep the model before's 1.3 m radius and its 1.1 m lamps.
 * - **A slender rostrum.** Drawn on a radius of 0.8 m where the model
 *   before drew 2.2 m, for the same reason; still short, 3.5 m ahead of
 *   the nose.
 * - **The light is every other knee**, four of eight, where the block
 *   lights each. `photophores` refuses a lit pair across the keel, and the
 *   law says the photophores are unpaired.
 * - **The accent**, above. The block names none.
 *
 * Metre-true at 58 m along +X, drawn in metres with the hull axis at
 * y = 0: the two fore hydrophones' foremost vertices are the bow at +29
 * and the telson's base ring the stern at −29, 33.9 m across the feet and
 * 11.95 m from the hydrophones' points to the tip of the head plate's
 * dorsal spine. 62 parts, 2,050 triangles, the five materials the model
 * before had.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The fore pair**, `limb_s0` and `limb_p0`: hips in the nose collar at
 *   (+19.0, ±5.37), knees at (+22.9, ±7.61), raked 1.05 rad ahead of
 *   athwartships. The starboard shank runs 6.15 m in plan to an ankle at
 *   (+28.24, +10.67) and the port one 5.49 m to (+27.67, −10.35), so both
 *   hydrophones' foremost vertices are on the bow (`plantedLimbs` `to`).
 * - **The great ear**, `limb_p0_foot`, red, the accent: a hydrophone drawn
 *   on a radius of 1.4 m and 4.2 m long, where the other seven are 0.8 m
 *   by 2.4 m. Its shank drops 4.2 m where theirs drop 6, so all eight
 *   points stand on one level, 6.0 m under the axis.
 * - **A rostrum on the keel**, red, 6 m long, its point at +25.2, 3.5 m
 *   ahead of the nose and 3.8 m short of the bow.
 * - **Three tergites**, `tergite_0..2` from the stern, violet, red and
 *   violet, with a black seam each: orbs drawn 16, 19 and 16 m long and
 *   13.6, 17 and 14 m across at x = −16.5, −2 and +12.5. The head's seam
 *   is the nose, at +21.7. The model before drew them 17, 22 and 18 m long
 *   at −17, −1 and +14, with the same beams and heights.
 * - **The listening dome and three dorsal spines**, as the model before
 *   had them, each moved with its plate.
 * - **Three pairs of flank limbs**, `limb_s1..3` and `limb_p1..3`: hips at
 *   x = +5, −5 and −20.5, raked 0.5 rad ahead, square and 0.6 rad astern,
 *   knees at (+7.4, ±10.62), (−5.0, ±12.22) and (−23.3, ±9.09), feet at
 *   (+9.3, ±14.13), (−5.0, ±16.22) and (−25.6, ±12.40). Every limb is a
 *   black hip, a steel femur on radii of 0.75 to 0.65 m, a black knee, a
 *   steel shank on 0.65 to 0.5 m and a red hydrophone. As cut the square
 *   pair's femurs are 1.42 m across from above, their shanks 1.24 m and
 *   their knees 2.03 m.
 * - **The telson**, violet, its base ring the stern.
 * - **Four photophores**, one on the crown of each of four knees:
 *   `photophore_s0` at (+22.9, +7.61), `photophore_p1` at (+7.4, −10.62),
 *   `photophore_s2` at (−5.0, +12.22) and `photophore_p3` at
 *   (−23.3, −9.09), alternating sides down the hull.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs acolyte` read the baked
 * map on 7 December 2026: mirror 0.96 (0.9635); fill 0.35; four waists of
 * 28, 25, 19 and 25 %, stern to bow, at x = −11.25, +4.0, +7.9 and +17.75,
 * 3.75, 4.0, 2.5 and 3.25 m deep where a notch counts from 1.7 m; forked
 * reach 12 % (12.1), the map forked from x = +22.0 to the bow; three limbs
 * a side, 7.7 to 8.7 m clear; nearest plan the Directorate's Chorister at
 * 0.77 (0.772), then the Lure (0.669), and the first plan of another navy
 * the Consortium's Verger at 0.67 (0.669). The model before read 0.76, two
 * join waists and two of 56 and 47 %, no reach, no limb, and the
 * Consortium's Acolyte nearest at 0.81. What the measure asks of the
 * shape, which a later edit can break without any part looking wrong:
 *
 * - **A raked limb roots on the shoulder it rakes toward.** A femur that
 *   runs back along a widening flank is read as body with it. With the
 *   hind hips at x = −12.5 on the tail plate's forward shoulder the bake
 *   read that plate 14.75 m across for 13.25 m, and the after join 36 %
 *   deep, over the band's 35.
 * - **The first three waists are the joins.** The fourth, at +17.75, is
 *   the head plate against its own nose collar with the fore hips rooted
 *   in it. With the fore hips at x = +16.5 it did not read, and the hull
 *   stood on three.
 * - **A bone 1.6 m across is body.** A draft with femurs on radii of 0.85
 *   to 0.75 m read two limbs a side.
 * - **Four plates read the Chorister at 0.739**, 0.005 over the Knights'
 *   Harvester on the Chorister's own row. Three read it at 0.772, a lead
 *   of 0.038 where main's is 0.016.
 *
 * THE LIGHT. The resting band is 0–15, "nearly black; navigation marks
 * only, barely visible" (SIG 10, `tools/hull-maps/models.mjs`). Four lit parts, each
 * a pad 1.1 m square on a knee's crown, 5.4 m² facing up (`lightAudit`,
 * printed by `exportGlb`). The bake at E(10) = 0.92 read raw E = 5.18 and
 * dimmed it ×0.178. The model before, six pads, baked the same day on the
 * same machine at raw E = 7.63 and ×0.121. No lamp's size or material was
 * changed. The lamps are on the knees for #784's reason: of a planted
 * limb's three joints the knee is the one that stands clear of the shell,
 * on top, where the chart's straight-down bake sees it
 * (docs/models-plan.md §3.2, rule 5).
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `limb_p*`, `photophore_p1` and
 * `photophore_p3` are at −z, and so are the first and last dorsal spines.
 *
 * NOT YET DONE, the build pass's: the hull-intake gates, the lit sheet
 * against the base and the floor test as screenshots, `diff.mjs`, and
 * this header rewritten against the amended block. `facets.mjs
 * directorate --parts` names no ring of this draft.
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
 * half-beam]`, the scales the orbs are drawn at. The half-heights and
 * half-beams are the model before's; the half-lengths are 0.5, 1.5 and 1 m
 * under it, which is where the reach came from (the header). The seam under
 * each is the module's default, and the head's seam is the nose, at
 * x = 12.5 + 1.15 × 8. The stations are what the measure's waists, reach
 * and nearest plan rest on.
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

const violet = directorate.ink.chitinViolet();
const red = directorate.ink.chitinRed();
const black = directorate.ink.trenchBlack();
const steel = directorate.ink.weldSteel();
const crimson = directorate.ink.biolightCrimson();

const root = new THREE.Group();
root.name = 'directorate_acolyte';

// The body: three overlapping plates with the Chorister's seam each,
// violet, red, violet from the stern. The rostrum is slender, under 1.74 m
// across (3 % of the length) where it leaves the nose, or the measure reads
// it as body and the reach as unforked; its point stands 3.5 m ahead of the
// nose, between the fore feet. The telson's base ring is the stern at −29.
directorate.tergites(root, { violet, red, black }, { segments: SEGMENTS, cut });
directorate.rostrum(root, red, { tip: NOSE + 3.5, r: 0.8, length: 6, cut });
directorate.telson(root, { violet, black }, { tip: STERN, r: 2, length: 6, cut });

// The listening dome sunk low into the middle plate, as the model before
// had it, moved with the plate.
directorate.listeningDome(
  root,
  { red, violet, black },
  {
    x: MID,
    y: 2.2,
    r: 3.8,
    ry: 3.2,
    studs: { radius: 2.6, lift: 2.3, length: 2.6, r: 0.45 },
    cut,
  }
);

// Three dorsal spines, one a plate, alternating sides, each where the model
// before had it on its plate.
const spine = (x, z, length) => [x, crown(x, z) + length / 2 - 0.8, z, length];
directorate.dorsalSpines(root, black, {
  spines: [spine(TAIL - 2, -2, 3.5), spine(MID - 7, 2.5, 4), spine(HEAD + 2, -2, 3.5)],
  r: 0.6,
  rake: -0.3,
});

// The eight hydrophone limbs, planted, paired across the keel (the header).
// The fore pair is the reach: rooted in the nose collar, raked 1.05 rad
// ahead, each hydrophone's foremost vertex on the bow. Three pairs follow
// down the flanks, fanned 0.5 ahead, square and 0.6 astern, each raked limb
// rooted on the shoulder it rakes toward: a femur that runs back along a
// widening flank is read as body with it. Every bone is under 1.74 m across
// from above, so the measure strips each limb whole.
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
  { steel, black, red },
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

// The light: a photophore on every other knee, alternating sides down the
// hull, so no lit knee answers another across the keel. `photophores`
// refuses a mirrored pair, and four of eight is the most this stance lights.
const LIT = ['s0', 'p1', 's2', 'p3'];
directorate.photophores(root, crimson, {
  spots: joints
    .filter(({ side, i }) => LIT.includes(`${side}${i}`))
    .map(({ side, i, knee: [x, y, z], d }) => [`photophore_${side}${i}`, x, y + d.knee.r - 0.15, z]),
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'acolyte-directorate.glb');
