/**
 * The Acolyte, the Order's — 58 m (docs/units.md, "The scouts"; the Acolyte
 * block of docs/asset-prompts-3d.md Block 3 and the paragraph under it,
 * read with the Hadron FACTION block and docs/factions.md "Silhouette
 * law").
 *
 * "The ears that sit still, 58 m — the Listening made a hull that holds a
 * chokepoint rather than driving past it (SIG 10 idle, 20 cruise; no
 * weapon; HYD 60 under way, 85 stationary …) … hydrophone limbs walked out
 * and planted … each ending in a hydrophone spike planted point-down … a
 * short rostrum on the keel … A telson, and a listening dome sunk low into
 * the middle tergite. The limbs are the array and the model shows them
 * down and planted, which is the posture it hears at 85 in … Nearly black"
 * — said the Order's way: "in plan, mirrored about the keel and drawn in
 * straight edges; pale alloy is the body and the crystal its accent; every
 * hull carries an instrument (a fork, a horn, a ring or a bar) beside its
 * blade."
 *
 * Built, not ported (#2031, off #2023), and the Order's variant of a kind
 * that is the Directorate's alone since #1582 (docs/models-plan.md §3.4):
 * dormant, and redrawn all the same, since the law's measure reads every
 * map. Until then this file drew the plan the block gave every navy before
 * #2066: three shadow-indigo segments and six limbs walked out and
 * planted, three a side. A rank of three limbs a side, each 4 m clear, is
 * the Directorate's limb rule, indigo is no body for this navy, and the
 * measure read the plan nearest a Consortium hull. The owner's reading, 10
 * December 2026 (#2031): a blade body with the listening dome amidships,
 * and the array as two straight hydrophone bars across the keel, each
 * drawn to a point at both ends, the after one the longer; no limb rank,
 * no fork and no great ear. Every number below is a shape decision, and
 * "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true at 58 m along +X,
 * the hull axis at y = 0: the blade's point is on the bow at +29 and the
 * drive prism's on the stern at −29, 34.0 m across the after bar from
 * point to point, and 7.0 m from the four hydrophones' points to the
 * dome's pole. 24 parts, 330 triangles, four materials: `pale_alloy`,
 * `shadow_indigo`, `resonance_crystal`, and `crystal_seam` at strength 1.
 * No accent: the Knights' symmetry is the one nothing breaks, and every
 * pair below is the kit's `bothSides`, starboard first, port at −z (#642).
 *
 * THE INSTRUMENT (docs/factions.md, "The Knights": "a fork, a horn, a ring
 * or a bar"): two bars, and they are the block's array (`plantedBars`).
 * Measured off the model:
 *
 * - `hydrophone_bar_aft` lies square to the keel on x = −9.5. It is 4.00 m
 *   across, fore and aft, and 1.2 m deep, from the keel out to 14 m on
 *   each side. Each end is an alloy point 3.0 m long, `bar_end_aft_s` and
 *   `bar_end_aft_p`, so the bar is 34.0 m from point to point. The blade
 *   is 6.8 m in beam on the bar's axis, so each end stands 13.6 m clear of
 *   it. The baked map reads the bar 4.00 m at 4 px/m.
 * - `hydrophone_bar_fore` lies square to the keel on x = +13. It is 4.00 m
 *   across, the after bar's chord, and 1.0 m deep, out to 9 m on each
 *   side, with a 3.0 m alloy point on each end, `bar_end_fore_s` and
 *   `bar_end_fore_p`: 24.0 m from point to point. The blade is 5.0 m in
 *   beam on its axis, so each end stands 9.5 m clear. The baked map reads
 *   the bar 4.00 m. It was 3.20 m until the owner's answer of 10 December
 *   2026 (#2031); "WHAT THE BLOCK DID NOT SAY" has why.
 * - Both bars lie on the hull axis and pass through the blade. The blade's
 *   ridge stands 0.27 m over the fore bar's where they cross and 0.45 m
 *   over the after bar's, so from above each bar comes out of the blade's
 *   flanks and the blade's ridge runs unbroken over it.
 * - Four hydrophones, `hydrophone_fore_s`, `_p`, `hydrophone_aft_s` and
 *   `_p`: each a four-sided crystal point 1.6 m across and 4.4 m long,
 *   planted point-down. Each stands 1.0 m inboard of where its bar's end
 *   begins to taper: 8.0 m off the keel on the fore bar and 13.0 m on the
 *   after. Its base is on the bar's axis, inside the bar: the base's fore
 *   and after corners lie under the bar's skin by 0.30 m on the fore bar
 *   and 0.36 m on the after, read vertically, and its other two corners
 *   lie on the axis itself. The bar covers each from above. The four
 *   points are at y = −4.4, 2.8 m under the housing's lower table: the
 *   hull stands on them.
 * - Four marks, below (LIGHT), one on the bar's ridge over each hydrophone.
 * - They are not the Light Scout's bar. That hull carries one, abaft
 *   amidships, with a crystal hydrophone standing outboard on each end.
 *   This hull carries two at two stations with the dome's housing between
 *   them, their ends are alloy, and the hydrophones hang under them.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The blade**, `blade_fore` and `blade_aft` (`kiteBlade`): two
 *   four-sided prisms on their corners, base to base. A true point on the
 *   bow, which is the block's rostrum; widest amidships, 9.0 m in beam and
 *   2.8 m deep; drawn in to 3.2 m at x = −24.6. Pale alloy, a ridge on the
 *   crown and a knife edge at each chine.
 * - **The spine's ridge**, in two runs, shadow indigo and 0.25 m proud of
 *   the blade's ridge: `spine_ridge_fore`, 0.5 m wide, from x = +15.6 to
 *   +23 on the rostrum, and `spine_ridge_aft`, 0.6 m wide, from x = −22.6
 *   to −12.2. Neither crosses a bar: the fore run begins 0.6 m ahead of
 *   the fore bar's leading edge, and the after run ends 0.7 m abaft the
 *   after bar's trailing edge.
 * - **The fore bar**, above.
 * - **The dome's housing**, `dome_housing` (`domeHousing`): one alloy part
 *   cut as a table, a hexagon in plan about amidships. A point on the keel
 *   7.0 m ahead of amidships and one 7.0 m abaft, and on each beam a flat
 *   7.0 m long, parallel to the keel and 6.06 m off it: 12.1 m in beam.
 *   Its knife edge is on the axis and its table 1.6 m over it and 1.6 m
 *   under, 2.1 m in from every edge. The blade passes through it. The two
 *   points on the keel are inside the blade, 1.06 m under its ridge ahead
 *   and 1.14 m abaft. The blade's ridge, 1.40 m over the axis amidships,
 *   passes 0.20 m under the table and comes out of the housing 5.3 m ahead
 *   of amidships and 5.2 m abaft. From above the blade's chine meets the
 *   housing's edge 4.8 m ahead of amidships and 4.7 m abaft.
 * - **The well**: `dome_coaming`, an alloy coaming 0.5 m wide and 0.5 m
 *   tall standing on the table, a hexagon 8.2 m from point to point, its
 *   outer edge 0.43 m inside the table's; and inside it `dome_well`, a
 *   shadow-indigo floor 0.12 m thick lying on the table, 7.0 m from point
 *   to point. The well is 0.38 m deep. Nothing is cut into the housing.
 * - **The listening dome**, `listening_dome` (`listeningDome`, no boss): a
 *   crystal stone of 3.4 m pressed to half its height, cut six round by
 *   two down (`cut`, Block 2c), a point fore and aft as the housing has.
 *   Its pole is 2.60 m over the axis: 0.88 m over the well's floor and
 *   0.50 m over the coaming. Where it comes through the floor it is a
 *   hexagon 5.6 m from point to point, so 0.6 m of indigo floor shows
 *   between stone and coaming. Its skirt is 1.2 m under the table, inside
 *   the housing, where it also meets the blade. Unlit.
 * - **The after bar**, above.
 * - **The drive**: `drive_collar`, a square alloy collar 3.6 m across and
 *   1.5 m deep that closes the blade from x = −24.6 to −26.0, and
 *   `drive_prism`, crystal, 3.0 m across where it begins, 0.4 m inside the
 *   collar, and drawn to a point on the stern: the block's telson.
 *
 * LIGHT. SIG 10 is the band "0–15, nearly black" (the bake's figure is the
 * kind's, tools/hull-maps/models.mjs). The block lights "a photophore on
 * every other limb's knee, alternating sides down the hull, so that no lit
 * knee answers another across the keel"; that is the Directorate's rule,
 * and this navy pairs its lights. So the whole resting light is four marks
 * of `crystal_seam`, two mirrored pairs: `bar_mark_fore_s`, `_p`,
 * `bar_mark_aft_s` and `_p`, each 0.5 m fore and aft by 1.6 m along the
 * bar, astride the bar's ridge over a hydrophone. Each stands 0.15 m over
 * the ridge and its lower corners lie under the bar's skin, read
 * vertically, by 0.09 m on the fore bar and 0.07 m on the after. All four
 * face up: 3.2 m² in all, on a plan of 484 m². The dome, the blade and the
 * drive carry none. `node tools/hull-maps/build.mjs acolyte-hadron` on 10
 * December 2026: raw E 6.57, calibrated 0.93 against a target of 0.92,
 * gain ×0.139, and no line from the light audit. With the fore bar 3.2 m
 * across the same four marks baked 6.69 on a plan of 472 m²: E is per
 * pixel of plan. The plan this replaces carried six marks, 5.1 m² in all,
 * and baked a raw E of 8.73.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs acolyte-hadron` read the
 * baked map on 10 December 2026: mirror 0.99; fill 0.25; no forked reach;
 * no limb, since a bar crosses the keel and the measure reads it as body;
 * two notches in the body's beam, which are the water between each bar and
 * the housing, and no band of this navy's reads a notch; nearest plan the
 * Versicle, its nearest kin. The command reads those live, and nothing
 * reads a ranking past them.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2031/acolyte-floor-test.png), the baked
 * albedo map, 232 by 136, averaged eight pixels to one is 29 by 17. The
 * grid begins at the map's stern edge and at its port edge; a grid begun
 * elsewhere moves every figure here. A pixel is inked when half or more of
 * its 64 map pixels have alpha over half. Rows are counted across the beam
 * and columns from the stern, both from 0, so the keel runs down the
 * middle of row 8.
 *
 * - **The blade** is row 8, inked in 27 columns, and the row either side
 *   of it, inked in 19.
 * - **The after bar** is a stroke two columns thick, columns 9 and 10,
 *   through rows 1 to 15, and one pixel in column 9 in each of rows 0 and
 *   16: all seventeen rows.
 * - **The fore bar** is a stroke two columns thick, columns 20 and 21,
 *   through rows 3 to 13.
 * - **The housing** inks columns 12 to 16 in rows 6 and 10 and columns 13
 *   to 15 in rows 5 and 11. Column 11 stays open in those four rows, so
 *   one pixel of water shows between the housing and the after bar, and
 *   columns 17 to 19 stay open between it and the fore bar.
 * - Every inked pixel has its partner across the keel.
 * - With the grid begun at each of the eight map pixels along the hull in
 *   turn, the fore bar's stroke is two columns thick or more at all eight
 *   where the bar is at its full chord, rows 4 to 12, and three at one.
 *   Rows 3 and 13, where its ends taper, ink one column or two. At 3.2 m
 *   across the whole stroke was one column thick at two of the eight.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **No limbs.** The block's limbs, eight since #2066 and six before it,
 *   are the two bars, by the owner's reading above, and their "hydrophone
 *   spike planted point-down" is kept: four of them, one under each end of
 *   each bar. So the model is still shown down and planted, on four points
 *   where the block plants eight.
 * - **Three bodies and no waists.** The block's three plates, "the middle
 *   one the widest", are the fore blade, the housing and the after blade:
 *   three bodies on one keel, the middle one the widest. A waist between
 *   plates is the Directorate's rule and none is drawn.
 * - **No fork and no great ear.** The block's fore pair, planted ahead of
 *   the head either side of the rostrum, is that navy's forked reach. Here
 *   nothing stands ahead of the fore bar but the blade's own point.
 * - **The body is pale alloy.** The plan this replaces was shadow indigo
 *   under an alloy spine; the law's value rule makes alloy the body and
 *   the lightest thing in the plan. The indigo is the two runs of the
 *   spine's ridge and the well's floor. Crystal is the dome, the four
 *   hydrophones and the drive.
 * - **The plan is the owner's sketch**, and these moved from it. The after
 *   bar is 4.0 m across where the sketch drew 3: a part under 4 m is under
 *   2 px at the chart's floor, and the longer bar is the one the plan is
 *   told by. The fore bar is 4.0 m across too, where the sketch drew 2.4.
 *   It was first built at the sketch's ratio to the after bar, 0.8, which
 *   is 3.2 m, and at the chart's floor that was one column thick at two
 *   of the eight grid offsets; it is the part that tells this hull from a
 *   Light Scout, and the owner's answer of 10 December 2026 (#2031) made it
 *   4.0 m. Its depth stays 1.0 m, under the after bar's 1.2 m: the blade
 *   it crosses is 1.5 m deep there, where the after bar's is 2.1 m, and at
 *   1.0 m the blade's ridge keeps its 0.27 m over the bar's. So the two
 *   bars differ in length and in depth. The after bar's axis is 0.5 m
 *   further aft, at x = −9.5, which leaves its leading edge where the
 *   sketch had it, 0.5 m abaft the housing's after point. Each end's
 *   point is 3 m long, not 2, so a bar's full chord ends 1 m further
 *   inboard and its length from point to point is the sketch's. The
 *   blade is one kite: the sketch's ran parallel under the housing and
 *   carried a knuckle 20 m ahead of amidships, where it was 4 m in beam
 *   and this is 2.8 m. The sketch's stern was a point; this is the navy's
 *   collar and drive prism, and the prism's point is on the stern.
 * - **The dome is a hexagon in plan.** A round appears in this navy's plan
 *   only as a crystal ring. The dome is crystal, it is cut six round with
 *   its edges parallel to the housing's, and it lies wholly inside the
 *   housing's outline.
 * - **The housing and its well.** The block sinks the dome "into the
 *   middle tergite"; the housing is the hexagon the sketch drew, the well
 *   is a floor under a coaming, and the stone stands 0.5 m over the
 *   coaming.
 * - **Squat.** The blade is 2.8 m deep on 9.0 m of beam and the housing
 *   3.2 m on 12.1 m. No fin stands on the centreline, as one does on the
 *   Light Scout and the Harvester.
 * - **Four marks, mirrored.** The block lights every other knee and pairs
 *   none. The marks are 0.5 by 1.6 m so that the raw E sits under what
 *   this file baked before and over the Light Scout's, a quieter hull.
 * - **What went.** The three segments, the two alloy spine runs, the bow
 *   prism, the four struts of the cage over the dome, and the six limbs
 *   with their hips, knees, feet and knee marks.
 *
 * FACETS and PANELS (Block 2c; `node tools/hull-models/facets.mjs hadron`):
 * every ring is on the rule, thirteen four-sided prisms and points and the
 * dome's six. The median unlit part from above is 2.9 m on a side over 16,
 * inside the hulls' band of 2 to 6 m; the plan this replaces read 1.9 m
 * over 38 and stood under it.
 *
 * Contacts (`node tools/hull-models/contacts.mjs acolyte-hadron`): 28
 * pairs, every one a mount. The two blade halves base to base; the housing
 * on both, and the dome's skirt in both inside the housing; each bar
 * through its half of the blade; each spine run on its half; the collar on
 * the after half and the drive prism in the collar; the coaming and the
 * floor on the housing's table and against each other; the dome in the
 * housing and through the floor; and on each bar its two ends, its two
 * hydrophones and its two marks. Fifteen parts reach under y = 0, which on
 * a hull is the axis and not the ground: every part that lies on the axis,
 * and the four hydrophones down to −4.4.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 58;
const BOW = L / 2;
const STERN = -L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
const seam = hadron.ink.crystalSeam();

const root = new THREE.Group();
root.name = 'hadron_acolyte';

// The blade: low for its beam, widest amidships under the housing, a true
// point on the bow, which is the rostrum.
const blade = hadron.kiteBlade(root, alloy, {
  bow: BOW,
  shoulder: { x: 0, half: 4.5, height: 1.4 },
  stern: { x: -24.6, half: 1.6 },
});

// The dome's housing amidships, the blade passing through it, and the
// listening dome sunk in its well: a cut stone six round, a point fore and
// aft as the housing has, dark.
const HOUSING = { x: 0, half: [7, 6.06], height: 1.6, chamfer: 2.1 };
const housing = hadron.domeHousing(
  root,
  { alloy, shadow },
  { ...HOUSING, well: { inset: 3.03, coaming: [0.5, 0.5], floor: 0.12 } }
);
hadron.listeningDome(
  root,
  { crystal, seam },
  { x: HOUSING.x, y: housing.top - 0.7, r: 3.4, press: 0.5, boss: null }
);

// The array: two hydrophone bars across the keel, the after one the longer,
// a hydrophone planted under each end and a mark over it (THE INSTRUMENT,
// the header).
const SPIKE = { r: 0.8, length: 4.4 };
const MARK = { size: [0.5, 0.3, 1.6], proud: 0.15 };
hadron.plantedBars(
  root,
  { alloy, crystal, light: seam },
  {
    bars: [
      {
        tag: 'fore',
        x: 13,
        half: 9,
        tip: 3,
        chord: 4,
        height: 1.0,
        spike: { ...SPIKE, z: 8 },
        mark: { ...MARK, z: 8 },
      },
      {
        tag: 'aft',
        x: -9.5,
        half: 14,
        tip: 3,
        chord: 4,
        height: 1.2,
        spike: { ...SPIKE, z: 13 },
        mark: { ...MARK, z: 13 },
      },
    ],
  }
);

// The accents on the back: the spine's ridge in two runs, one on the
// rostrum ahead of the fore bar and one abaft the after bar.
hadron.ridgeRun(root, 'spine_ridge_fore', shadow, blade, {
  from: 15.6,
  to: 23,
  size: [0.5, 0.5],
  proud: 0.25,
});
hadron.ridgeRun(root, 'spine_ridge_aft', shadow, blade, {
  from: -22.6,
  to: -12.2,
  size: [0.5, 0.6],
  proud: 0.25,
});

// The drive: the square collar that closes the blade, and the crystal prism
// drawn astern to a point, which is the stern and the telson.
add(root, 'drive_collar', box(1.4, 1.5, 3.6), alloy, [-25.3, 0, 0]);
hadron.prism(root, crystal, {
  name: 'drive_prism',
  fore: 1.5,
  aft: 0,
  length: 3.4,
  at: [STERN + 1.7, 0, 0],
  scale: [1, 0.45, 1],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'acolyte-hadron.glb');
