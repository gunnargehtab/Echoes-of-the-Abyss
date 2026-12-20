/**
 * The Harvester, the Order's — 75 m (docs/units.md; the Harvester block of
 * docs/asset-prompts-3d.md Block 3, read with the Hadron FACTION block and
 * docs/factions.md "Silhouette law").
 *
 * "Industrial nodule-mining vessel (SIG 18 idle; mining follows the
 * throttle, up to 68 at Overdrive). Wide cargo body, external intake dredge
 * gear, one work lamp hung under the bow on a short mount, its face down at
 * the floor the gear works; dim at rest — running lights or marks along the
 * hull, the dredge gear dark or marked no brighter, the work lamp as the
 * running lights — floodlit when it mines, the same lamps brighter, which
 * reads as its loud state" — said the Order's way: "in
 * plan, mirrored about the keel and drawn in straight edges; pale alloy is
 * the body and the crystal its accent; every hull carries an instrument (a
 * fork, a horn, a ring or a bar) beside its blade."
 *
 * Built, not ported (#2031, off #2023). Until then this file reproduced
 * the approved export: a shadow-indigo cargo box 20 m in beam under an
 * alloy deck, a wedge at each end and the dredge gear on the bow. That box
 * was the body the navy's module says an Order hull must never have, and
 * the law's measure read its nearest plan in the Consortium. The owner's
 * reading, 10 December 2026 (#2031): every plan with one wide solid cargo
 * body read so, and the Knights carry the cargo in two hold-blades, one a
 * side of a slim keel blade, with the cutter bar across the bow as the
 * instrument. Every number below is a shape decision, and "WHAT THE BLOCK
 * DID NOT SAY" lists them. Metre-true at 75 m along +X, the hull axis at
 * y = 0: the nine teeth's points are on the bow at +37.5 and the drive
 * prism's on the stern at −37.5, 30.0 m across the hold-blades' tips and
 * 6.7 m from the keel blade's foot to the fin's head. 34 parts, 432
 * triangles, four materials: `pale_alloy`, `shadow_indigo`,
 * `resonance_crystal`, and `crystal_seam` at the 1.6 the export burned at.
 * No accent: the Knights' symmetry is the one nothing breaks, and every
 * pair below is the kit's `bothSides`, starboard first, port at −z (#642).
 *
 * THE INSTRUMENT (docs/factions.md, "The Knights": "a fork, a horn, a ring
 * or a bar"): a bar, the cutter bar, and it is the block's "external
 * intake dredge gear". Measured off the model:
 *
 * - `cutter_bar` lies square to the keel on x = +31.5, across the keel
 *   blade's end. It is 4.00 m across, fore and aft, and 2.8 m deep, from
 *   the keel out to 9.4 m on each side. The baked map reads it 4.0 m at
 *   4 px/m.
 * - Each end is an alloy point 1.6 m long, `cutter_bar_end_s` and
 *   `cutter_bar_end_p`, so the bar is 22.0 m from point to point. The keel
 *   blade is 4.8 m in beam where the bar crosses it, so each end stands
 *   8.6 m clear of the blade.
 * - Nine crystal teeth, `cutter_tooth_0` to `_8`, tooth 0 to starboard and
 *   tooth 4 on the keel, 2.15 m apart. Each is a four-sided point 1.40 m
 *   across and 0.98 m deep at its heel and 5.2 m long, falling 0.3 rad
 *   from its heel inside the bar to its point on the bow, 1.74 m under the
 *   axis. Each comes out from under the bar's leading edge and shows 4.0 m
 *   ahead of it from above. The teeth are unlit crystal.
 * - `cutter_brace_s` and `cutter_brace_p`: an alloy brace a side, level on
 *   the axis, 1.4 m across at its root and 0.9 m at the bar. The root is
 *   inside the keel blade, at x = +19 and 1.4 m off the keel, where the
 *   blade is 5.8 m in beam: all four corners of its end are under the
 *   blade's skin, the nearest by 0.15 m vertically. Its axis leaves the chine at
 *   x = +21.7, 2.8 m off the keel, and its other end is inside the bar,
 *   7.5 m off the keel.
 * - `intake_s` and `intake_p`: a shadow-indigo throat a side. Its mouth,
 *   3.0 m across and 2.1 m deep, is on the bar's axis 3.3 m off the keel,
 *   all four corners inside the bar, the nearest by 0.20 m vertically. It is drawn
 *   aft along the blade's flank to a point inside the blade at x = +22.5.
 *   Its inboard side lies in the blade, so from above it is a dark gusset
 *   between blade and brace. Teeth, bar, throat, blade: what is cut goes
 *   aft to the holds inside the keel blade.
 * - It is not the Light Scout's bar. That one stands abaft amidships with
 *   a crystal hydrophone on each end and nothing ahead of it; this one is
 *   the bow, its ends are short and alloy, and the comb stands ahead of it.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The cutter bar**, above. The teeth's points are the bow.
 * - **The keel blade**, `blade_fore` and `blade_aft` (`kiteBlade`): two
 *   four-sided prisms on their corners, base to base. Widest 10 m abaft
 *   amidships, 8.0 m in beam and 4.6 m deep; drawn in to 4.0 m at
 *   x = −33.5, and forward to 4.8 m at x = +31.5, where it is cut square
 *   inside the bar (`nose`) and comes to no point. Pale alloy, a ridge on
 *   the crown and a knife edge at each chine.
 * - **The control prism**, `control_prism` (`crownPrism`): a shadow-indigo
 *   prism let into the crown from x = +10.9 to +20. Its after end is
 *   3.0 m across: the corner on the keel stands 0.45 m over the ridge and
 *   the corner on each side lies 0.05 m under the blade's skin. It is
 *   drawn forward to a point 0.05 m under the ridge at x = +20, so from
 *   above it is a triangle, its point toward the bow.
 * - **The two hold-blades**, `hold_blade_s` and `hold_blade_p`
 *   (`holdBlades`), the cargo: each one alloy blade cut as a table, its
 *   knife edge 0.6 m under the axis and 2.2 m deep at the table. Its root
 *   is on the keel, inside the keel blade, and the two roots meet there.
 *   It leaves the blade's chine from x = −22.0 to +7.6. The leading edge
 *   sweeps 49° aft to the tip, a chord 18 m long parallel to the keel and
 *   15.0 m off it, from x = −6 to −24; the trailing edge runs 2.5 m aft in
 *   its 15 m of span. The table stands in 3.0 m from the leading edge,
 *   1.5 m from the tip and 2.0 m from the trailing edge, 0.5 m over the
 *   axis, so the keel blade's ridge stands 1.8 m over it at the shoulder.
 * - **Two cargo bays**, one on each hold-blade's table: `bay_cavity_*`, a
 *   shadow-indigo floor 5.0 m across, 6.6 to 11.6 m off the keel, 16.6 m
 *   long inboard and 11.6 m outboard, its fore edge along the leading edge
 *   and its after one along the trailing edge; and round it `bay_frame_*`,
 *   an alloy coaming 0.6 m wide. The floor lies 0.12 m over the table and
 *   the coaming stands 0.35 m, so the mouth is a well 0.23 m deep. Nothing
 *   is cut into the blade.
 * - **The spine's ridge**, `spine_ridge`: shadow indigo, 0.7 m wide, on
 *   the blade's ridge from x = −30.5 to −11 and 0.3 m proud of it.
 * - **The fin**, `dorsal_fin` (`finAndKeel`): a 0.5 m alloy plate on the
 *   centreline over x = −30.5 to −23.5, its head 4.4 m over the axis and
 *   its foot in the spine's ridge. It is a line on the keel from above.
 * - **The drive**: `drive_collar`, a square alloy collar 4.6 m across that
 *   closes the blade from x = −33.5 to −35.1, and `drive_prism`, crystal,
 *   3.4 m across at the collar and drawn to a point on the stern.
 * - **Three running lights**, below.
 * - **The work lamp**, under the keel blade abaft the bar: THE WORK LAMP,
 *   below.
 *
 * LIGHT. SIG 18 is the band "16–35, dim running lights" and the block's
 * clause is "running lights or marks along the hull, the dredge gear dark
 * or marked no brighter", so the resting light is three runs of
 * `crystal_seam`, each 0.3 m wide: `seam_s` and `seam_p`, 14 m on each
 * hold-blade's table from x = −17 to −3, 5.0 m off the keel and inboard of
 * the bay; and `seam_aft`, 8 m on the spine's ridge from x = −21 to −13.
 * All three face up and run parallel to the keel. The dredge gear carries
 * none. The loud state is the same three, brighter. `node
 * tools/hull-maps/build.mjs harvester-hadron` on 10 December 2026: raw E
 * 10.15, calibrated 1.62 against a target of 1.63, gain ×0.163, and no
 * line from the light audit. On 20 December 2026, with the work lamp
 * built, it read the same three figures and the four maps came out byte
 * for byte what they were; the audit reads 18 m² facing up from four lit
 * parts and has one line, below.
 *
 * THE WORK LAMP (#2197, the owner's pick of 20 December 2026;
 * docs/art-direction.md "A Harvester's work light"). Measured off the
 * model:
 *
 * - `work_lamp`: one crystal in the running lights' `crystal_seam` at
 *   their 1.6, the navy's four-sided prism stood on end with a corner to
 *   the bow: 1.4 m from corner to corner at its head, drawn down over
 *   0.4 m to a level table 0.8 m from corner to corner. It hangs on the
 *   keel line at x = +29, 2.5 m abaft the bar's axis. The table is at
 *   y = −2.2, 0.1 m over the keel blade's foot, the model's lowest point,
 *   so the model is no deeper.
 * - `work_lamp_yoke`: the same prism in `pale_alloy`, 1.0 m tall, 1.8 m
 *   from corner to corner at its head and 1.4 m at its foot, which is the
 *   lamp's head. The blade's lower edge at that station is 1.44 m under
 *   the axis: the yoke's head is 0.63 m over it, inside the blade, its
 *   side corners 0.12 m inside the flank's skin, and 0.37 m of the yoke
 *   shows under the edge. It touches `blade_fore` and the lamp and
 *   nothing else (`contacts.mjs`).
 * - The blade is 5.0 m in beam at that station, so nothing of either
 *   shows from above: the bounds, the outline and the maps did not move.
 * - The beam's cone, from the middle of the table, 78° under the level
 *   toward the bow, 17° of half-angle: 1,153 rays met no unlit part of
 *   the hull, and none out to 42°. The teeth's points, the lowest of the
 *   dredge gear, are 0.46 m over the table.
 *
 * RESIDUAL AUDIT LINE: `work_lamp` shows nothing from above and the
 * export warns on it. It cannot face up: it is the lamp a Harvester's
 * beam leaves by its underside, at the floor under the bow. No map reads
 * it and gate 3 does not count it. The audit names nothing floating.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs harvester-hadron` read
 * the baked map on 10 December 2026: mirror 1.00; fill 0.49; no waist; a
 * forked reach of 5 % of the length, which is the comb; nearest plan the
 * Antiphon, its nearest kin. The command reads those live, and nothing
 * reads a ranking past them.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2031/harvester-floor-test.png), the baked
 * albedo map, 300 by 121, averaged eight pixels to one is 38 by 16. The
 * grid begins at the map's stern edge and is centred on the keel to the
 * half map pixel; a grid begun elsewhere moves every figure here. A pixel
 * is inked when half or more of its 64 map pixels have alpha over half.
 * Rows are counted across the beam and columns from the stern.
 *
 * - **The hold-blades** ink all sixteen rows: nine columns in each tip's
 *   row, and fourteen in the third row out from the keel.
 * - **The keel blade** is the two rows on the keel, 35 columns from the
 *   stern to the bar's leading edge, and the row either side of them
 *   where it is 6 m in beam or more.
 * - **The bar** is a stroke ten rows across at the bow end, two columns
 *   thick in its end rows and three in the rows inboard of them.
 * - **The braces** ink one pixel each in the third row out from the keel,
 *   one pixel clear of the bar. In the second row out the blade, the brace
 *   and the intake together ink the four columns abaft the bar.
 * - **The teeth** ink nothing: nine points on a 2.15 m pitch cover under
 *   half of any pixel ahead of the bar.
 * - One pixel is inked on one side of the keel alone: the second row out
 *   at 16.5 to 18.5 m ahead of amidships, abaft the braces' roots, where
 *   the keel blade covers 0.500 of the pixel to starboard and 0.484 to
 *   port. The model is mirrored there; the bake's outline differs from
 *   its own reflection by a map pixel.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **No wide cargo body.** The block's "wide cargo body" is drawn as the
 *   two hold-blades, by the owner's reading above. The beam is 30 m where
 *   the box's was 20, and it is blade: 2.2 m deep, swept, a knife edge
 *   all round.
 * - **The body is pale alloy.** The export's cargo box was shadow indigo
 *   under an alloy deck and rim; the law's value rule makes alloy the body
 *   and the lightest thing in the plan. The indigo is the two bay floors,
 *   the control prism, the spine's ridge and the two intakes.
 * - **The plan is the owner's sketch**, and four things moved from it. The
 *   bar is 4.0 m across where the sketch drew 3: a part under 4 m is under
 *   2 px at the chart's floor. The keel blade is one kite, so its flanks
 *   run straight from the shoulder to the bar and it is 4.8 m in beam
 *   there, not 5. The hold-blade's root runs in to the keel, so nothing
 *   shows between it and the blade. The braces and the intakes, which the
 *   sketch did not draw, stand in the water between the bar and the blade.
 * - **The teeth are pitched down and the bar is level on the axis.** The
 *   teeth's points are 1.74 m under it, toward the seabed they cut.
 * - **The holds ride low**, their knife edge 0.6 m under the axis, so the
 *   keel blade stands over them as a spine and the tables are a deck each
 *   side of it.
 * - **One bay a hold-blade**, a well under a coaming. The export's two
 *   were let into one deck side by side.
 * - **The fins.** The dorsal fin stays, a line on the keel from above. The
 *   two lateral fins went: abaft the hold-blades they were a second pair
 *   of surfaces a third the size, and the plan is the sketch's without
 *   them.
 * - **Three lamps where the export had two.** Its two seams lay either
 *   side of the control prism. Two lie on the hold-blades now and mark the
 *   beam, and the third marks the keel line astern. Each is 0.3 m wide,
 *   narrower than the navy's other law-drawn hulls lay theirs: at 0.5 m
 *   the three baked a raw E of 16.16, high for SIG 18, and at 0.3 m 10.15.
 * - **Crystal is the nine teeth and the drive**, and nothing else. The
 *   work lamp is `crystal_seam`, the lamps' ink.
 * - **How the work lamp hangs** (#2197). The block says under the bow, on
 *   a short mount, face down. Decided here: on the keel blade's lower
 *   edge and not on the bar, whose teeth would stand in a beam thrown
 *   from among them; on the keel, since nothing off it could be unpaired;
 *   a crystal cut to a table, as the hold-blades are cut, so its face is
 *   level; an alloy yoke, since alloy is the body. Its underside is
 *   0.55 m higher than that of the stand-in the owner saw, whose foot
 *   was 0.45 m under the blade's.
 * - **What went.** The cargo box, its rims, its deck and keel plates; the
 *   bow and stern wedges and their edges; the bay sills and the spine
 *   between the bays; the control prism's frame; the two lateral fins.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 75;
const BOW = L / 2;
const STERN = -L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
// The running lights at the 1.6 the approved export's seams burned at: the
// bake caps a lamp at 1 and calibrates the map, so the figure is the conn
// view's alone.
const seam = hadron.ink.crystalSeam(1.6);

const root = new THREE.Group();
root.name = 'hadron_harvester';

// The cutter bar's station and section (THE INSTRUMENT, the header). The
// keel blade ends on its axis, inside it.
const BAR = { x: 31.5, half: 9.4, tip: 1.6, chord: 4, height: 2.8 };

// The keel blade: slim the whole length, cut square inside the bar. Its
// half-depth at the nose, 1.38 m, is under the bar's 1.4 m, so the bar
// covers the cut.
const blade = hadron.kiteBlade(root, alloy, {
  bow: BAR.x,
  nose: 2.4,
  shoulder: { x: -10, half: 4, height: 2.3 },
  stern: { x: -33.5, half: 2 },
});

// The cargo: a hold-blade a side, a bay on each table and a running light
// inboard of the bay. The root is on the keel: the leading and trailing
// edges are the owner's sketch's, run in from 3 m off the keel.
hadron.holdBlades(
  root,
  { alloy, shadow, seam },
  {
    outline: [
      [-21.5, 0],
      [11.5, 0],
      [-6, 15],
      [-24, 15],
    ],
    chamfer: [0, 3, 1.5, 2],
    y: -0.6,
    half: 1.1,
    bay: { inset: [6.6, 4.1, 3.4, 3.45], coaming: [0.6, 0.35], floor: 0.12 },
    light: { z: 5, run: [-17, -3], size: [0.3, 0.3] },
  }
);

// The dredge gear: the bar, its ends, the nine teeth, the braces and the
// intakes. A tooth's heel is 0.2 m under the bar's axis, so its ridge is
// under the leading edge where it comes out.
hadron.cutterBar(
  root,
  { alloy, crystal, shadow },
  {
    ...BAR,
    teeth: {
      count: 9,
      pitch: 2.15,
      r: 0.7,
      press: 0.7,
      length: 5.2,
      bow: BOW,
      fall: 0.3,
      heel: -0.2,
    },
    brace: { r: [0.7, 0.45], from: [19, 1.4], to: [30.8, 7.5] },
    intake: { r: [0, 1.5], from: [22.5, 2.2], to: [31.5, 3.3], y: -0.15, press: 0.7 },
  }
);

// The accents on the back: the control prism ahead of the holds and the
// spine's ridge between and abaft them.
hadron.crownPrism(root, 'control_prism', shadow, blade, {
  from: 11,
  to: 20,
  half: 1.5,
  proud: 0.45,
});
hadron.ridgeRun(root, 'spine_ridge', shadow, blade, {
  from: -30.5,
  to: -11,
  size: [0.6, 0.7],
  proud: 0.3,
});

// The fin, on the centreline. No keel blade under: the holds and the
// dredge gear are the underside.
hadron.finAndKeel(root, alloy, {
  fin: { x: -27, y: 2.8, length: 7, height: 3.2 },
  t: 0.5,
});

// The drive: the square collar that closes the blade, and the crystal prism
// drawn astern to a point, which is the stern.
add(root, 'drive_collar', box(1.6, 2.8, 4.6), alloy, [-34.3, 0, 0]);
hadron.prism(root, crystal, {
  name: 'drive_prism',
  fore: 1.7,
  aft: 0,
  length: 3.6,
  at: [STERN + 1.8, 0, 0],
  scale: [1, 0.6, 1],
});

// The third running light, on the spine's ridge astern. The hold-blades
// carry the other two.
hadron.ridgeRun(root, 'seam_aft', seam, blade, {
  from: -21,
  to: -13,
  size: [0.3, 0.3],
  proud: 0.5,
});

// "One work lamp hung under the bow on a short mount, its face down at the
// floor the gear works" (#2197): a crystal cut to a table under a four-sided
// alloy yoke on the keel blade's lower edge, abaft the bar. Both are the
// navy's prism stood on end, a corner to the bow, the yoke's head inside the
// blade and the lamp's table 0.1 m over the blade's foot, the hull's lowest
// point. Nothing of either shows from above (THE WORK LAMP, the header).
const WORK = { x: 29, table: -2.2, lamp: { r: [0.4, 0.7], h: 0.4 }, yoke: { r: [0.7, 0.9], h: 1 } };
const ON_END = [0, 0, -Math.PI / 2];
const YOKE_FOOT = WORK.table + WORK.lamp.h;
hadron.prism(root, alloy, {
  name: 'work_lamp_yoke',
  fore: WORK.yoke.r[0],
  aft: WORK.yoke.r[1],
  length: WORK.yoke.h,
  at: [WORK.x, YOKE_FOOT + WORK.yoke.h / 2, 0],
  rot: ON_END,
});
hadron.prism(root, seam, {
  name: 'work_lamp',
  fore: WORK.lamp.r[0],
  aft: WORK.lamp.r[1],
  length: WORK.lamp.h,
  at: [WORK.x, WORK.table + WORK.lamp.h / 2, 0],
  rot: ON_END,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'harvester-hadron.glb');
