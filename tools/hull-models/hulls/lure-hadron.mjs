/**
 * The Lure, the Order's — 100 m (docs/units.md, "The siege hulls"; the Lure
 * block of docs/asset-prompts-3d.md Block 3 and the paragraph under it,
 * read with the Hadron FACTION block and docs/factions.md "Silhouette
 * law").
 *
 * "The song, 100 m — a PR-3 hull that sings for 60 s … (SIG 14 idle, 24
 * cruise, 55 singing; no weapon …) … a slender rostrum on the keel … with
 * the abdomen's last plate spread into a sounding fan: five chitin plates
 * opened wide astern, two a side about a telson, a file ridge down the
 * abdomen's back with a plectrum limb raised over it … and a resonating
 * bladder in the abdomen forward of the fan, showing through the plate as
 * a dome … The fan is an instrument and not a weapon … widest at the
 * stern, where the sound leaves it. The model is the hull with its fan
 * spread and the plectrum raised … Nearly black at rest" — said the
 * Order's way: "in plan, mirrored about the keel and drawn in straight
 * edges; pale alloy is the body and the crystal its accent; every hull
 * carries an instrument (a fork, a horn, a ring or a bar) beside its
 * blade."
 *
 * Built, not ported (#2031, off #2023), and the Order's variant of a kind
 * that is the Directorate's alone since #1582 (docs/models-plan.md §3.4):
 * dormant, and redrawn all the same, since the law's measure reads every
 * map. Until then this file drew the plan the block gave every navy before
 * #2027: seven shadow-indigo segments with a waist at every join, three
 * limbs folded under each flank and the plectrum as a jointed limb a side.
 * A waist at every join and a limb rank are the Directorate's rule, indigo
 * is no body for this navy, and the measure read the plan nearest a
 * Consortium hull. The owner's reading, 10 December 2026 (#2031): a slim
 * blade body; the five-blade sounding fan astern kept; the plectrum as a
 * pair, one swept blade a side amidships; the rostrum kept. No segments
 * with waists, no limb rank and no antennae. Every number below is a shape
 * decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true at
 * 100 m along +X, the hull axis at y = 0: the blade's point is on the bow
 * at +50 and the telson's squared end on the stern at −50, 44.2 m across
 * the fan's outer blades, 36.0 m across the plectrum's tips, and 10.3 m
 * from the lowest keel hoop to the top of a pick. 36 parts, 974 triangles,
 * five materials: `pale_alloy`, `shadow_indigo`, `resonance_crystal`,
 * `crystal_seam_unlit`, and `crystal_seam` at strength 1. No accent: the
 * Knights' symmetry is the one nothing breaks, and every pair below is the
 * kit's `bothSides`, starboard first, port at −z (#642).
 *
 * THE INSTRUMENT (docs/factions.md, "The Knights": "a fork, a horn, a ring
 * or a bar"): the block's own, the sounding fan, with the file and the
 * plectrum that play it. The law's four do not name a fan; it is read as
 * the horn, a flare open astern, widest where the sound leaves it, cut
 * into five blades, and the owner kept that reading on 10 December 2026
 * (#2031). Measured off the model:
 *
 * - **The fan** (`soundingBlades`), five alloy blades 0.9 m thick, each a
 *   kite in plan with a squared end, rooted in the hub about x = −32. It is
 *   the plan the fan had before #2031, to the number. `telson_blade` lies
 *   on the keel line, 18 m long, 4.0 m across at its root, 6.8 m at its
 *   widest and 3.2 m at its end, which is the stern. `fan_0_s` and `_p`,
 *   the inner pair, are 17 m long and yawed 24° out, 4.4 m across at the
 *   root, 8.4 m at the widest and 4.0 m at the end. `fan_1_s` and `_p`, the
 *   outer pair, are 20 m long and yawed 60° out, 4.8 m, 9.6 m and 4.8 m,
 *   and their squared ends reach 22.1 m off the keel at x = −39.
 * - The three ranks overlap from above, so they are stepped 1.25 m apart:
 *   the telson's lower face is 0.80 m over the axis, the inner pair lies on
 *   the axis, and the outer pair's upper face is 0.80 m under it. Each blade
 *   carries a rib down its own centreline from 0.08 to 0.92 of its length,
 *   0.6 m wide and 0.3 m proud, in `crystal_seam_unlit`. 0.05 m of water
 *   stands between each rank's rib and the blade over it.
 * - **The hub**, `bladder_housing` (`domeHousing`): one alloy part cut as a
 *   table, a hexagon in plan about x = −30. A point on the keel 6.6 m
 *   ahead of that and one 6.6 m abaft, and on each beam a flat 6.6 m long,
 *   parallel to the keel and 5.72 m off it: 11.4 m in beam. Its knife edge
 *   is on the axis and its table 2.1 m over it and 2.1 m under, 0.8 m in
 *   from every edge. The blade's after end, 6.0 m in beam, is inside it.
 *   From above the blade's chine meets the hub's edge 2.0 m abaft the hub's
 *   fore point, 3.4 m off the keel.
 * - All five roots are inside the hub: every corner of every root lies
 *   inside the table's outline and between its two faces, the nearest
 *   0.12 m in from the table's edge and 0.40 m under its face. The builder
 *   throws on a root that is not. The telson's upper face comes out of the
 *   hub's after facets on the keel line 3.9 m abaft its root.
 * - **The bladder**: `bladder_coaming`, an alloy coaming 0.5 m wide and
 *   0.5 m tall on the hub's table, a hexagon 7.8 m from point to point;
 *   inside it `bladder_well`, a shadow-indigo floor 0.12 m thick, 6.6 m
 *   from point to point; and in the well `bladder_dome` (`listeningDome`,
 *   no boss), a crystal stone of 3.0 m pressed to half its height and cut
 *   six round (`cut`, Block 2c), a point fore and aft as the hub has. Its
 *   pole is 3.00 m over the axis: 0.78 m over the floor and 0.40 m over the
 *   coaming. Where it comes through the floor it is a hexagon 5.0 m from
 *   point to point, so 0.7 m of indigo floor shows between stone and
 *   coaming at the flats and 0.8 m at the points. Its skirt is 1.06 m
 *   under the table, inside the hub, where it also meets the blade's after
 *   end and the telson's root. The stone's centre is 2.0 m ahead of the
 *   fan's root and 5.9 m ahead of where the telson comes out of the hub.
 *   Unlit.
 * - **The file** (`fileRail`): `file_rail`, a four-sided alloy spar astride
 *   the after blade's ridge from x = −1.5 to −24.5, 2.0 m wide and 1.0 m
 *   deep. Its top stands 0.35 m over the ridge and its lower corners lie
 *   0.26 m under the blade's skin. Its after end is inside the hub, 1.1 m
 *   abaft the hub's fore point. On it `file_teeth`, one crystal crest
 *   0.6 m thick from x = −3 to −21: twelve teeth on a 1.5 m pitch, each
 *   1.2 m tall over the rail's top with its point 0.45 m abaft its forward
 *   foot, the underside sunk 0.2 m into the rail. The foremost point is the
 *   tallest, 3.69 m over the axis, and the aftermost is 3.07 m.
 * - **The plectrum** (`plectrumBlades`): `plectrum_blade_s` and `_p`, a
 *   swept alloy blade a side, each cut as a table 1.1 m thick. From above:
 *   the root lies along the keel 2.5 m off it, from x = −3.2 to +11.9,
 *   inside the hull; the blade leaves the hull's chine from x = −4.2 to
 *   +9.2; the leading edge sweeps 38° aft; the trailing edge runs 4.8 m aft
 *   in its 15.5 m of span; and the tip is a chord 8.0 m long, parallel to
 *   the keel and 18.0 m off it, from x = −8 to 0. The table stands in 2.5 m
 *   from the leading edge, 1.2 m from the tip and 1.5 m from the trailing
 *   edge, measured on the blade's own face.
 * - The pair is raised, the block's singing state: each blade is turned
 *   0.3 rad, 17°, about its root, tip up, so the tip's knife edge is 4.79 m
 *   over the axis. The root is a wall inside the hull: its six corners lie
 *   under the hull's skin, the nearest by 0.66 m vertically, and the
 *   builder throws on a root that stands out. Turned back to level about
 *   the same root the blade lies flat on the axis, which is the block's
 *   "under way … the limb lies flat".
 * - `plectrum_pick_s` and `_p`: a crystal cap on each tip, cut as a table
 *   on the blade's own outline over the outermost 1.6 m of its span. Its
 *   leading, tip and trailing edges are the blade's, so the plan is the
 *   blade's. Its table is 0.8 m over the knife edge and stands 0.25 m proud
 *   of the blade's; its inboard edge is a wall across the blade's table,
 *   8.7 m long. From above it is a crystal band 1.8 m wide on the tip.
 * - The pair does not reach the file and no part joins them. Each pick's
 *   tip edge stands 1.10 m higher than the tallest tooth and 18.0 m off the
 *   keel, and the file's first 5 m, x = −3 to −8, lie abeam the two tips.
 *   So the plectrum stands beside the file, its tips over it in height,
 *   and not above it in plan as the block's one limb does. The owner kept
 *   it so on 10 December 2026, where the option picked had said "over the
 *   file" (#2031).
 *
 * WHAT IT IS, from the bow:
 *
 * - **The blade**, `blade_fore` and `blade_aft` (`kiteBlade`): two
 *   four-sided prisms on their corners, base to base. A true point on the
 *   bow, which is the block's rostrum; widest 6 m ahead of amidships,
 *   13.0 m in beam and 5.0 m deep; drawn in to 6.0 m at x = −30. Pale
 *   alloy, a ridge on the crown and a knife edge at each chine.
 * - **The spine's ridge**, `spine_ridge`: shadow indigo, 0.7 m wide, on the
 *   fore blade's ridge from x = +9 to +40 and 0.3 m proud of it.
 * - **The fin**, `dorsal_fin` (`finAndKeel`): a 0.6 m alloy plate on the
 *   centreline over x = +16 to +24, its head 4.5 m over the axis. Its foot
 *   is in the spine's ridge and under the blade's own ridge, by 0.18 m at
 *   its fore end. It is a break in the indigo line from above.
 * - **The keel**, `keel` (`spar`): a four-sided alloy spar under the hull
 *   from x = −4 to +36, 1.0 m wide and 2.5 m deep, sheared to follow the
 *   blade's lower ridge. Its top is 0.34 m over that ridge, inside the
 *   hull, and its foot 2.1 m under it: 4.64 m under the axis at the
 *   shoulder. Five alloy hoops round it, `pressure_rib_0` to `_4`
 *   (`pressureRibs`), at x = +32, +25, +18, +11 and +4, each four-sided on
 *   a 0.35 m tube, its upper run passing into the hull. The lowest point of
 *   the model is the after hoop's foot, 4.92 m under the axis.
 * - **The plectrum**, **the file**, **the hub**, **the bladder** and **the
 *   fan**, above, in that order. The telson's end is the stern.
 * - **Six marks**, below.
 *
 * LIGHT. SIG 14 is the band "0–15, nearly black" (the bake's figure is the
 * kind's, tools/hull-maps/models.mjs). The block lights "photophores in a
 * pattern that repeats on neither side"; that is the Directorate's rule,
 * and this navy pairs its lights. So the whole resting light is six marks
 * of `crystal_seam`, three mirrored pairs, each 1.3 m square and 0.3 m
 * tall, lying on the facet under it and tilted with it (`rimMarkPairs`,
 * kit.mjs `seat`). `photophore_fore_0_s` and `_p` lie on the fore blade's
 * flanks at x = +26, 1.7 m off the keel. `photophore_blade_0_s` and `_p`
 * lie on the plectrum blades' tables at x = −2.6, 14.5 m off the keel,
 * 1.1 m inboard of the picks. `photophore_aft_0_s` and `_p` lie on the
 * after blade's flanks at x = −12, 2.6 m off the keel, 1.0 m clear of the
 * file's rail. A flank falls 21° and a plectrum's table 17°. Nothing else
 * is lit: not the fan's ribs, which the block lights only singing, not the
 * bladder's stone, the teeth or the picks, and nothing abaft x = −13. The
 * light audit (`exportGlb`) reads six lit parts and 11.3 m² facing up, on
 * a plan of 1,468 m², and prints no warning: none hidden, none floating.
 * `node tools/hull-maps/build.mjs lure-hadron` on 10 December 2026: raw E
 * 7.00, calibrated 1.23 against a target of 1.22, gain ×0.175. The plan
 * this replaces carried ten marks, 11.0 m² by the same audit on 1,723 m²,
 * and baked a raw E of 7.23 the same day.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs lure-hadron` read the
 * baked map on 10 December 2026: mirror 0.99; fill 0.33; no forked reach;
 * no limb, since a swept blade and a fan blade are each wider than the
 * measure strips; one notch in the body's beam, which is the water between
 * the plectrum and the fan, and no band of this navy's reads a notch;
 * nearest plan the Responsory, its nearest kin. The command reads those
 * live, and nothing reads a ranking past them.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2031/lure-floor-test.png), the baked
 * albedo map, 400 by 187, averaged eight pixels to one is 50 by 24. The
 * grid begins at the map's stern edge and is centred on the keel to the
 * half map pixel; a grid begun elsewhere moves every figure here. A pixel
 * is inked when half or more of its 64 map pixels have alpha over half.
 * Rows are counted across the beam and columns from the stern, both from
 * 0, so the keel runs between rows 11 and 12.
 *
 * - **The blade** is rows 11 and 12, inked in 47 columns from the stern,
 *   and the row either side of them, inked in 38.
 * - **The plectrum** is a stroke four to seven columns thick through six
 *   rows a side clear of the body, rows 3 to 8 and 15 to 20, between
 *   columns 21 and 28. Rows 9 and 14 ink its roots, columns 20 to 32.
 * - **The fan** inks rows 1 to 22 in columns 1 to 11, with the hub. It is
 *   two rows a side wider than the plectrum.
 * - Eight columns of water, 12 to 19, show between the fan and the
 *   plectrum in rows 9 and 14, and twelve or more in every row outboard.
 * - Two pixels are inked on one side of the keel alone. Row 1 inks columns
 *   4 and 5 and row 22 column 5 only, at an outer fan blade's end, where
 *   the blade covers 0.531 of the pixel on one side and 0.484 on the other.
 *   Row 7 inks column 28 and row 16 does not, on a plectrum's leading edge,
 *   at 0.500 and 0.484. The model is mirrored there; the bake's outline
 *   differs from its own reflection by a map pixel.
 * - At all 64 grid offsets the plectrum's stroke is three columns thick or
 *   more in every row it inks clear of the body, and inks ten to twelve
 *   such rows over the two sides.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **No segments and no waists.** The block's three tergites and four
 *   abdomen plates, "a waist at every join", are not drawn: by the owner's
 *   reading above the body is one blade, and a waist between plates is the
 *   Directorate's rule. The hub is the block's "abdomen's last plate", the
 *   one the fan is spread from.
 * - **No antennae, no eyes, no limb rank and no marginal spines.** The
 *   reach ahead of the head and the rank down each flank are the
 *   Directorate's bands; its eyes are unequal and its spines stand at
 *   different stations each side, and nothing here is unpaired.
 * - **The plectrum is a pair of blades.** The block raises one limb "from
 *   the port flank, its knee standing outboard of the shell, the one limb
 *   with no partner across the keel". Here it is a mirrored pair, a swept
 *   blade a side with no joint, and the crystal pick is a cap on each tip.
 *   How it stands to the file is stated above.
 * - **The body is pale alloy.** The plan this replaces was shadow indigo
 *   under an alloy spine; the law's value rule makes alloy the body and
 *   the lightest thing in the plan. The indigo is the spine's ridge and the
 *   well's floor. Crystal is the bladder's stone, the file's teeth and the
 *   two picks.
 * - **The plan is the owner's sketch**, and these moved from it. The blade
 *   is one kite drawn to its point on the bow: the sketch's ended at x =
 *   +42, 3.0 m in beam, with the old bow prism kept ahead of it, and this
 *   is 2.4 m in beam there with no part beginning. The plectrum's root runs
 *   in to 2.5 m off the keel along the sketch's own leading and trailing
 *   lines, where the sketch stopped it 5 m off, so that the root ends
 *   inside the hull. The sketch kept the old map astern of x = −28, the fan
 *   and 5 m of a crystal segment 10.3 m in beam; the hub in its place is
 *   11.4 m in beam and its fore edges run in to the blade's chine at x =
 *   −25.4, so the body narrows to the blade 2.6 m further forward. The
 *   plectrum is raised, and its span is drawn out so the plan stays the
 *   sketch's.
 * - **Widest at the stern.** The fan's outer blades reach 22.1 m off the
 *   keel and the plectrum's tips 18.0 m, so the fan is the wider by 4.1 m a
 *   side, as the block has it.
 * - **The bladder is a stone in a well.** The block shows it "through the
 *   plate as a dome, a step darker than the plate at rest". A round
 *   appears in this navy's plan only as a crystal ring, so the dome is
 *   crystal, cut six round with its edges parallel to the hub's, and it
 *   lies wholly inside the hub's outline. Unlit crystal is darker than the
 *   alloy round it.
 * - **The file is on the centreline**, on the blade's ridge, with twelve
 *   teeth.
 * - **One fin for the spines.** The block stands "a spine on the crest of
 *   each plate the file does not cross, leaning to port and to starboard
 *   by turns". Here one upright fin stands on the centreline of the fore
 *   blade, as the plan this replaces carried one.
 * - **The keel is kept**, the block's "ribbed pressure keel": a spar and
 *   five hoops under the fore body, where no game view sees them.
 * - **Six marks, mirrored**, where the block repeats none. They are 1.3 m
 *   square so that the raw E sits under what this file baked before and
 *   over the Order's Acolyte's, a quieter hull.
 * - **No edge rows.** The block's "under way a dim row along each
 *   tergite's edge" has no tergite to lie on. The plan this replaces built
 *   three pairs of strips in the unlit finish; none is built here.
 * - **What went.** The seven segments, the two alloy spine runs, the bow
 *   prism, the two hoops round the bladder, the six folded limbs with
 *   their hips, knees and claws, the two jointed plectrum limbs, the six
 *   edge strips, and the ten marks, for six at new stations.
 *
 * FACETS and PANELS (Block 2c; `node tools/hull-models/facets.mjs hadron`):
 * every ring is on the rule: the blade's two prisms, the keel, the rail
 * and the five hoops four-sided, and the stone's six. The median unlit
 * part from above is 4.1 m on a side over 24, inside the hulls' band of 2
 * to 6 m; the plan this replaces read 2.0 m over 67, on the band's floor.
 *
 * Contacts (`node tools/hull-models/contacts.mjs lure-hadron`): 54 pairs,
 * every one a mount. The two blade halves base to base; each plectrum
 * blade's root in both halves, and on each its pick and its mark; the
 * spine's ridge, the fin and the two fore marks on the fore half, and the
 * fin in the ridge; the keel under both halves with its five hoops, four
 * hoops into the fore half and one into the after; the rail and the two
 * after marks on the after half, and the crest on the rail; the hub on the
 * after half and round the rail's end; the coaming and the floor on the
 * hub's table and against each other; the stone in the hub and through the
 * floor, and inside the hub against the blade's end and the telson's root;
 * the five fan blades in the hub, each with its own rib, and each rib's
 * fore end in the hub. No blade meets another blade or another blade's
 * rib. Seventeen parts reach under y = 0, which on a hull is the axis and
 * not the ground: the blade, the hub, the keel and its hoops down to
 * −4.92, the outer fan blades and their ribs, the inner fan blades' lower
 * halves, and the plectrum blades' roots.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 100;
const BOW = L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
const seam = hadron.ink.crystalSeam();
const unlit = hadron.ink.crystalSeamUnlit();

const root = new THREE.Group();
root.name = 'hadron_lure';

// The blade: slim the whole length, widest 6 m ahead of amidships, a true
// point on the bow, which is the rostrum. Its after end is inside the hub.
const blade = hadron.kiteBlade(root, alloy, {
  bow: BOW,
  shoulder: { x: 6, half: 6.5, height: 2.5 },
  stern: { x: -30, half: 3 },
});

// The hub the fan is rooted in, and on its table the bladder's dome in a
// well: a cut stone six round, a point fore and aft as the hub has, dark.
const HUB = { x: -30, half: [6.6, 5.716], height: 2.1, chamfer: 0.8 };
const hub = hadron.domeHousing(
  root,
  { alloy, shadow },
  { name: 'bladder', ...HUB, well: { inset: 2.858, coaming: [0.5, 0.5], floor: 0.12 } }
);
hadron.listeningDome(
  root,
  { crystal, seam },
  { name: 'bladder_dome', x: HUB.x, y: hub.top - 0.6, r: 3.0, press: 0.5, boss: null }
);

// The sounding fan, spread: the telson on the keel line to the stern at −50,
// the inner pair yawed 24° out and the outer 60°, each an alloy kite with a
// squared end and an unlit crystal rib. The plan the fan had before #2031,
// to the number; `hub` throws if a root stands out of it.
hadron.soundingBlades(
  root,
  { alloy, rib: unlit },
  {
    at: [-32, 0],
    t: 0.9,
    telson: { length: 18, root: 2.0, tip: 3.4, end: 1.6, y: 1.25 },
    pairs: [
      { length: 17, root: 2.2, tip: 4.2, end: 2.0, spread: 0.4189, dz: 2.2, y: 0 },
      { length: 20, root: 2.4, tip: 4.8, end: 2.4, spread: 1.0472, dz: 3.6, dx: 1, y: -1.25 },
    ],
    hub,
  }
);

// The file: a toothed alloy rail astride the after blade's ridge, its after
// end inside the hub, and on it one crystal crest of twelve teeth.
hadron.fileRail(
  root,
  { alloy, crystal },
  {
    crown: blade.crown,
    from: -1.5,
    to: -24.5,
    teeth: 12,
    tooth: { t: 0.6, height: 1.2, sink: 0.2, rake: 0.3, from: -3, to: -21 },
  }
);

// The plectrum: a swept blade a side, raised, a crystal pick on each tip.
hadron.plectrumBlades(
  root,
  { alloy, crystal },
  {
    outline: [
      [-3.23, 2.5],
      [11.92, 2.5],
      [0, 18],
      [-8, 18],
    ],
    chamfer: [0, 2.5, 1.2, 1.5],
    half: 0.55,
    raise: 0.3,
    pick: { width: 1.6, half: 0.8, chamfer: 0.7 },
    host: blade,
  }
);

// The accents on the fore body: the spine's ridge and the fin standing in it.
hadron.ridgeRun(root, 'spine_ridge', shadow, blade, {
  from: 9,
  to: 40,
  size: [0.5, 0.7],
  proud: 0.3,
});
hadron.finAndKeel(root, alloy, {
  fin: { x: 20, y: 2.9, length: 8, height: 3.2 },
  t: 0.6,
});

// The ribbed pressure keel under the fore body: a four-facet alloy spar
// sheared under the blade's lower ridge, with five alloy hoops.
const KEEL = [1.1, 0.45];
const keelAxis = (x, under = 0.9) => -blade.crown(x) - under;
const KEEL_PROFILE = [
  [-4, 0.3, keelAxis(-4, 0.3)],
  [-1, 1.6, keelAxis(-1)],
  [6, 1.6, keelAxis(6)],
  [11, 1.6, keelAxis(11)],
  [18, 1.6, keelAxis(18)],
  [25, 1.6, keelAxis(25)],
  [33, 1.6, keelAxis(33)],
  [36, 0.3, keelAxis(36, 0.3)],
];
hadron.spar(root, 'keel', alloy, { profile: KEEL_PROFILE, flat: KEEL });
hadron.pressureRibs(root, alloy, {
  stations: [32, 25, 18, 11, 4].map((x) => [x, 1.6, keelAxis(x)]),
  tube: 0.35,
  lift: 0.1,
  flat: KEEL,
  facets: 4,
});

// "Nearly black at rest, photophores": three mirrored pairs of crystal_seam
// marks, each dropped onto the facet under it.
const MARK = [1.3, 0.3, 1.3];
hadron.rimMarkPairs(root, seam, {
  name: 'photophore_fore',
  on: 'blade_fore',
  spots: [[26, 1.7]],
  size: MARK,
});
hadron.rimMarkPairs(root, seam, {
  name: 'photophore_blade',
  on: ['plectrum_blade_s', 'plectrum_blade_p'],
  spots: [[-2.6, 14.5]],
  size: MARK,
});
hadron.rimMarkPairs(root, seam, {
  name: 'photophore_aft',
  on: 'blade_aft',
  spots: [[-12, 2.6]],
  size: MARK,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'lure-hadron.glb');
