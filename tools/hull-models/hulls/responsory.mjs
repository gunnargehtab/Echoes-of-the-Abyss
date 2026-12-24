/**
 * The Responsory — the Order's mid-tier, 95 m (docs/units.md, "The mid-tier").
 *
 * "A Clarion interrupted: the same long forward spine and the same fall away
 * astern, the faction's shape and not this hull's — … — broken amidships by a
 * pair of resonator shoulders, one each side, tuned bronze rings standing proud
 * of the spine in a shallow cradle and canted outward, listening across the
 * beam where the cone hears nothing."
 *
 * "Its back is a ridge: a short steep flank a side rises from the chine to a
 * shoulder, and a wide shallow facet runs on to a crown on the keel line. Three
 * cut crystal stones of 5, 7 and 9 m stand along the crown from the fin to
 * the rings, in a channel of shadow indigo: the Clarion's row, broken off at
 * its middle stone." (docs/asset-prompts-3d.md, Block 3.)
 *
 * CUT (#2273). The hull wears the Knights' cut ("The cut", hadron.mjs), on
 * the loft's own eight stations, so the plan is the loft's. The section is
 * a short flank at 70° under a wide roof: the shoulder 0.75 of the
 * half-beam out, and `CUT`'s 15° on to the crown.
 *
 * - Why: the live key light falls from astern and the far side, so a near
 *   facet darkens with its slope. A first cut at 57.5° and 0.4 showed the
 *   home camera 4.6 m of dark flank amidships and 0.6 m of roof. A roof at
 *   24° kept the crown 0.45 m higher under the barrel, but stood a 0.42 m
 *   dark wall under the 9 m stone, which cut.test.mjs refuses, and showed
 *   less of the far roof past the bed. So the flatter, paler roof.
 * - The crown stands 4.06 m over the chine at x -1.2, and the keel line is the
 *   loft's, 4.37 m under and 1.84 at the last station. There the horn grows
 *   out of the hull: over the last metre its lower corners come through the V
 *   by 0.50 m at most, which shows low from the side and from below, and
 *   never from the home camera. A keel deep enough to cover them ended in a
 *   step 1.4 m tall. The sweep is `CUT`'s.
 * - The nav marks cannot move. They lie on the roof at x -15.9, z 2.02 to
 *   2.60: the skin is 0.27 m under a mark's inboard lower edge and 0.09 m
 *   under its outboard one. A seat of indigo under each, the mark's box
 *   5 cm inside its plan and 0.45 m deep, fills that.
 * - The spine is one channel from x -39.9, inside the drive ring, to 29.6,
 *   the after end of the array's lit ridge. Under the barrel it is a level
 *   bed in which the barrel lies 0.3 m deep: its top is 1.29 m over the
 *   crown at x -1 and 2.2 m at x 21, and it runs on to y 4.3 at the array,
 *   under the lit plates. It is 1.16 m wide on top and 2.1 m at its foot.
 * - Three stones, 5, 7 and 9 m, at x -25.5 to -20.5, -19.7 to -12.7 and
 *   -11.9 to -2.9: the Clarion's row broken off after its middle stone,
 *   where the rings stand and the barrel takes the crown. Each is 0.22 of
 *   its length across, so the 9 m stone is as wide as the barrel, 1.98 m.
 *   Their points are a fifth of their length (`nose` 0.21), so their spokes
 *   take the pale line. Their settings meet at x -20.1 and -12.3.
 * - The wings keep their plan, rooted at z 1.15. The ridge is 0.085 of the
 *   chord, 1.55 m over the plane at the root, so the wing stays 7 cm or more
 *   under the back's shoulder: at 0.10 it came up through it for 6 m a side
 *   and broke the pale line there. The bevel is 31°, since at 29° its crease
 *   turns 26.1° on this taper. Each `wing_edge` is a lens along the whole
 *   tip, 9 m where the strip was 8.55.
 * - A canard's fore and after edges never meet, so its lines run to its
 *   fore tip (`ground.apex`): three knife edges, a ridge 1.44 m at the root.
 * - `dorsal_fin` keeps its box's foot, x -38.5 to -27.5, and its top, y 9.1.
 *   It is rooted at y 1.64 and leans aft 0.3 a metre to a tip at x -40.7 to
 *   -36.3, 4 m clear of the stern mark. `keel` leans as far, 0.3 a metre,
 *   with `CUT`'s tip chord: x -30 to -10 at y -2.77, x -31.0 to -13.0 at -6.2.
 * - `panel_seam_*` were posts on the loft's flank, two a side buried in it.
 *   They are bands 0.3 m wide over the roof and the flank (`backSeams`), at
 *   x -20.1 and -12.3 where two settings meet, at 6, and at 26 ahead of the
 *   canard.
 * - 55 parts, 1,744 triangles, six finishes. No lamp moved, and none shows
 *   less from above, near, low or abeam. The crown turns 25.0° to 29.6°,
 *   under 26.5° only on the stern's last run; the shoulder 52.2° to 54.7°.
 *   The rings and cradles touched only each other, as before, until #2314
 *   (ARMS).
 *
 * ARMS (#2314). Each cradle was a box placed by its own numbers. Its inboard
 * face is at z 7.11 and the chine at 4.53 on the ring's station, so 2.58 m
 * of open water lay between, and the ten ring parts met only each other.
 * `ring_arm_s` and `ring_arm_p` bear the cradles now (`resonatorRing`'s
 * `arm`): each a blade in the wings' own section on a plane at y 2.8, a
 * knife edge fore and aft, alloy as the body is. The block has it since:
 * "Each cradle is borne on the end of a short blade ground out of the
 * flank, a knife edge fore and aft, its root under the hull's skin as a
 * wing's is."
 *
 * - Its plan narrows about the ring's station, x 1: 7.0 m long at the chine
 *   and 5.74 m at the cradle's face. It is 0.84 m thick at the chine and
 *   0.69 m at the face.
 * - The root is carried in to z 1.5, where the roof covers its ridge by
 *   0.10 m, and stands 0.45 m off the spine's channel. The arm shows over
 *   the roof from z 1.96 out, its ridge 0.35 m over the shoulder at x 1.5.
 *   Its edges leave the flank at x -2.74 and 4.77, the fore one 1.08 m abaft
 *   the seam's band at 6.
 * - The far end stands 0.30 m inside the cradle's inboard face. At that
 *   face the arm runs from y 2.59 to 3.27, in a box of 2.55 to 4.05, and at
 *   the lip's inboard edge its top is 0.61 m under the lip.
 * - `contacts.mjs` lists each arm with `blade_hull` and its `ring_cradle`,
 *   and with nothing else. 55 parts and 1,744 triangles become 57 and
 *   1,776; `diff.mjs` against the file as #2273 left it lists the two arms
 *   added and no movement.
 * - The outline is what it was, 32 points: a ring is the widest thing at
 *   every station an arm crosses. The maps gain 14.8 m² of plan a side
 *   between the chine and the lip. So raw E is 22.13 where it was 22.56, and
 *   the bake's gain ×0.139 where ×0.137, with no lamp touched.
 *
 * Two things changed in #645 (off #540 Phase 6), and both are lights the
 * built model of #531 carried sealed inside opaque parts — the emitter core
 * seen by neither renderer, the ring cores by nothing but a tangent sliver
 * on the chart — and named on every build by the kit's light audit:
 *
 * - The emitter core stands 1.5 m further forward, its tip 0.2 m proud of
 *   the crystal's and on the bow at x 47.5, and because the two octahedra
 *   are the same shape its forward faces stand proud of the crystal's by
 *   that 0.2 m along their whole slope: the emitter's forward faces are the
 *   lit thing, as the Clarion's core is the lit point of its crystal
 *   (`bowArray`'s `coreLead`). The lead is the largest that keeps the tip
 *   inside the design half-length of 47.5 — 0.25 pushes the bow out — and
 *   at that lead the core owns 40 cells of the 4 px/m raster, 2.5 m²
 *   facing up where none did, more than the Clarion's core, so it reads. The
 *   hull is drawn 95.01 m to it (the drive prism reaches −47.51, a
 *   centimetre past `STERN`, as it always has), so the bake's rescale is
 *   0.9999 where the crystal's tip at 47.3 had left it 1.002.
 * - The two ring cores are gone. "The rings cold" is the block's own word
 *   for the resting state, which is the state the chart bakes, so a lamp
 *   inside each ring could never be lifted into view without contradicting
 *   it — and sealed in crystal it was 560 triangles that put nothing on
 *   the chart but a tangent sliver, seven pixels a ring of the very glow
 *   the block refuses (`resonatorRing`). 45 parts and 2,816 triangles
 *   become 43 and 2,256.
 *
 * `node tools/hull-models/diff.mjs responsory-hadron 2059d57` lists the core's
 * move and the two removals, and nothing else. The generated outline's bow
 * lost one vertex of its port side with the tip's move: the model is
 * mirror-true part for part, and the asymmetry was `outlines.mjs`'s
 * median and simplifier, each treating port unlike starboard, which were
 * already leaving eight unmatched points on this hull before the pass.
 * Since #2136 both mirror and so does the outline, 32 points.
 *
 * A third light went in #775, and it was never sealed: it was the one lit part
 * the block names and puts under way, so a lamp on it at rest contradicted the
 * block rather than going unmentioned by it. `spine_thread` — a `crystal_seam`
 * lamp 43 m long on the inlay's top, 13.25 m² of plan area and 30 % of the
 * hull's resting lit area — was here because `hadron.spine` drew one unless
 * told not to. The block puts the thread under way — "the array brightens
 * along its whole length and a thread runs the spine to the rings" — and the
 * subsection's own gloss says what rest is: "the cone lit and the flanks not".
 * The three marks the block is silent on stay: the Clarion's block licenses
 * its stern mark ("dark astern but for one mark"), this hull's inherits it
 * ("the same fall away astern, the faction's shape and not this hull's"), and
 * the band table's floor row is "navigation marks only", so a mark is licensed
 * at every band. A lamp dark at rest is a lamp this pipeline never shows: the
 * chart bakes the resting state, and the conn view swings every lamp from its
 * resting strength by one factor (`applyLiveGlow`), so nothing dark at rest
 * lights under way. That is the rule the ring cores went on, and the thread
 * goes on it too — removed rather than clad, because the block names no thread
 * among the hull's parts, only among its lights. The bow array, the two nav
 * marks and the drive's stern mark carry the whole of E(27) now: 31.6 m²
 * facing up where 44.9 did, raw E 22.1 where 28.7, and the bake still dimming,
 * at ×0.139 where it was ×0.108: a sevenfold surplus of raw energy, 8.9× above
 * the ×1/64 floor, and nowhere near the ×64 ceiling a light-starved hull runs
 * into. 43 parts and 2,256 triangles become 42 and 2,244; `diff.mjs
 * responsory-hadron 7fbb9ba` lists the one removal and no movement, and the
 * outline does not change.
 *
 * LAMPS THAT FLOAT (#907, from #894's measure). The three marks rested on
 * nothing: `stern_mark` hung 1.28 m over the drive prism's top flat, and
 * `nav_mark_s` and `nav_mark_p` 1.72 m over the hull's shoulder at
 * (−16, 4.9, ±3.4). The stern mark lies on the prism now, dropped from its
 * own station with its underside on the top flat and pitched with the
 * prism's taper (`drive` `mark.on`, kit.mjs `seat`). Each nav mark is
 * seated on the hull's skin nearest its own station, stood half its
 * thickness off (kit.mjs `seat`), and the nearest is the shoulder — the
 * second facet of the ten-facet body, from the top flat's edge at z 1.28
 * down to z 3.36 — so each lies on it at z ±2.3, rolled 36° outboard with
 * the facet and showing from above (the loft's facet: since #2273 each
 * keeps that place on a seat, see CUT). Not dropped from its station: straight
 * under z 3.4 is the third facet, 72° from level, where a box would stand
 * nearly on edge and show under a cell. Same names, sizes and material;
 * `diff.mjs responsory-hadron` lists the three and no other part.
 *
 * FACETS (#919). The Order's rule is one facet edge of 3 m
 * (docs/asset-prompts-3d.md Block 2c; hadron.mjs `facets`, `cut`), and five
 * parts here were off it. Each resonator ring is twelve round on a tube of
 * four, where it was twenty-eight on eight; the crystal ring inside it ten
 * round, where it was twenty-eight, on the hexagonal tube it had; and the
 * emitter barrel four-sided at a metre of radius, a diamond with its ridge
 * on the crown, where it was ten. The body's ten at 4.6 m was the rule's
 * already, until #2273 cut it as a blade. 42 parts and 2,244 triangles become 42
 * and 1,084; `diff.mjs responsory-hadron fc217cb` lists the five re-cut
 * parts and no movement.
 *
 * PANELS (#919). "Fine ceramic panelling over the whole hull, seams tight"
 * is this hull's own block, and its median unlit part from above read
 * 6.04 m on a side over twenty-two, a resonator ring, against the hulls'
 * band of 2–6 (docs/asset-prompts-3d.md Block 2c; hadron.mjs
 * `ceramicSeams`, "Panels"): the wings, 289 m² each, were the barest
 * plates in the navy. Six seams of shadow across them, three a wing in
 * mirrored pairs, each 0.5 m wide standing 0.2 proud and laid on the wing
 * under it, athwart at x −38, −30 and −22 from clear of the body's
 * shoulder to short of the edge strip or the leading edge — half a metre
 * short of the strip at −38, and 0.3–0.6 short of the swept edge at −30
 * and −22, corner to corner. They show
 * 2.6–6.6 m² each, so the median lands between the array lip and the
 * drive prism at 4.12 m over twenty-eight; no part moved, no lamp's plan
 * changed, and the outline is what it was. 42 parts and 1,084 triangles
 * become 48 and 1,156, and 1,188 since #2255 stepped each wing in under its
 * edge strip. Since #2273 the wing is ground and each seam is a band round
 * its section, on the same ends (CUT).
 *
 * TRIM (#1109). The first Order hull laid out on the navy's trim sheet:
 * `exportGlb`'s `trim` takes the Order's panelling (factions/hadron.mjs
 * `TRIM`, the `facet` pattern) and trim.mjs lays every part's UV0 in
 * metres at export — 584 faces flat, 572 unrolled, 856 on the one-strake
 * band, 120 on two, 40 on four, 140 on eight, 138 vertices split, no
 * triangle moved — and tags the alloy and the indigo for it (`satin_alloy`
 * and `satin_indigo` since #2255, with 624 faces flat and 564 unrolled;
 * 1,320 and 424 since #2273, and 1,352 flat with #2314's arms).
 * The crystal is laid out and left bare (the table's `untagged`):
 * the lip, the ring crystals, the drive ring, the stones and their tables,
 * the edge stones and the emitter are violet stone, not panelling, and the
 * seven lamps are never tagged. The table's `mirror` has every flat face laid along the
 * beam measure its plates from the centreline out, so the wing seams, the
 * panel seams, the cradle lips and the canards carry their joints at one
 * |z| on both sides, where the first layout, measuring from each part's
 * own low edge, put the port twin's elsewhere (the review of #1109); the
 * flat skin differs from its mirror by under 3 sRGB levels through a
 * 16-texel blur (docs/screenshots/issue-1109/mirror.mjs). The blade
 * unrolled at four plates round its 19.4 m girth until #2273, whose
 * blade is flat facets laid flat; the horn unrolls at four, the
 * drive at two, so every butt on one beam has its twin on the other; the
 * emitter barrel, four facets at 4.8 m round, is laid flat since #1124
 * (trim.mjs `PRISM`), its four facets on the plan — their y/z tie goes to
 * y (trim.mjs `TIE`), plates along its length and one strake chine to
 * chine — and mirrors within 2.7 levels where its unroll had 3.7 and a
 * kink of 11 texels at every facet's diagonal; the share of its samples
 * more than 2 levels off its mirror rose from 2 % to 5 % (the whole model
 * 7.1 % to 7.2 %). Since #1375 every round part mirrors
 * at its corners: the ring stays, one plate round and laid as a pair,
 * both carry their butt inboard, and each keel round unrolls from its
 * crown half a plate on (138 vertices split became 140; the barrel laid
 * flat makes them 138 again). One thing does
 * not mirror, the unroll's: a joint that falls mid-facet on a tapering
 * facet follows the triangle diagonal and kinks, about a pixel at the
 * conn view's 3 px/m, on the blade, the horn, the drive and the rings,
 * and the mirror of a diagonal is the other one. 4.1 % of the tagged area
 * differs from its mirror by more than 8 levels, all of it there, read
 * again after #1124 and unchanged (242.7 m²); #1447 holds it.
 * `diff.mjs responsory-hadron 39cc1e41` reads the shape
 * as unchanged; the outline, the height and emissive maps and gate 3 are
 * untouched, and the file goes from 104,480 to 110,156 bytes (zlib 13,098
 * to 15,676), the split vertices and the JSON naming the layout and the
 * tags. Since #1107 a flat part turned off the axes is laid in its own
 * frame (trim.mjs `frameOf`), which here is the three lamp boxes seated on
 * the hull's curve — `stern_mark`, `nav_mark_s`, `nav_mark_p` — and, since
 * #2273, the two indigo seats under the nav marks, which are tagged. At
 * #1107 no tagged plate was among them, so nothing sampled the UVs that
 * moved. The counts and the raw bytes above are unchanged, and zlib's
 * gzip goes from 15,676 to 15,477.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). Until then the blade was shadow indigo under an
 * alloy ridge and eight alloy panel seams: `blade_hull` is pale alloy, and
 * `blade_spine` and the eight `panel_seam` strips shadow indigo, the swap
 * the owner picked on the Clarion carried to the seams that crossed the
 * blade. The alloy emitter barrel lies on an indigo ridge now and reads
 * against it. No part moved, no lamp changed and the trim layout's counts
 * are what they were; `diff.mjs responsory-hadron` lists those ten finishes
 * and nothing else.
 */
import { THREE, bothSides, add, box, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 95;
const BOW = L / 2;
const STERN = -L / 2;

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const table = hadron.ink.satinTable();
const seam = hadron.ink.crystalSeam();
const node = hadron.ink.resonanceNode();

/**
 * The loft's plan as a table: the eight stations `bladeBody` lofted from
 * `bow: 30, stern: STERN, maxR: 4.6`, whose ten facets stood a vertex on the
 * beam, so the half-beam at a station is its radius.
 */
const MAX_R = 4.6;
const BODY = [
  [0, 0.001],
  [0.06, 0.3],
  [0.2, 0.62],
  [0.4, 0.9],
  [0.58, 1],
  [0.76, 0.94],
  [0.9, 0.72],
  [1, 0.42],
].map(([t, r]) => [STERN + (30 - STERN) * t, r === 0.001 ? r : MAX_R * r]);
/**
 * A ground blade reads a four-sided press: `[depth, half-beam]`, each over the
 * square's corner at 45°. So the half-beam is the loft's radius, and the keel
 * line lies where the loft's lowest facet lay, cos 18° of it under the axis.
 */
const PRESS = [Math.cos(Math.PI / 10) * Math.SQRT2, Math.SQRT2];

/** The emitter barrel, where it was: a diamond of 0.85 to 1.0 m on the crown at y 5.9. */
const BARREL = { from: -1, to: 21, y: 5.9, r: [0.85, 1.0] };
/** How deep the barrel beds in the channel under it, metres: the box spine held it 0.50 to 0.65. */
const BED = 0.3;
/** The lit ridge of the array: its after end and its underside, which the bed runs forward to. */
const ARRAY = { x: 29.6, y: 4.3 };
/** The two nav marks, where #907 seated them on the loft's shoulder facet (the header). */
const NAV = {
  size: [1.6, 0.3, 0.5],
  at: [-15.94174, 3.39709, 2.30807],
  rot: [0.628, 0.01018, 0.03135],
  // How far its seat runs down under it, metres.
  seat: 0.45,
};

/**
 * The arm under each ring's cradle (ARMS, the header; #2314). `chord` is its
 * length at the chine and at its far end, 0.3 m inside the cradle. The plane
 * and the rise keep that end inside the cradle's box, whose floor is at
 * y 2.55, and the ridge low on the roof. `root` carries it in until the roof
 * covers it by 0.10 m: the builder's own root stops where the skin first
 * covers the ridge, level with it.
 */
const ARM = { chord: [7.0, 5.6], y: 2.8, root: 1.5, ground: { rise: 0.085 } };

/** The section (the header): a short flank at 70° under a roof at `CUT`'s 15°. */
const SECTION = { slope: [70, 15], shoulder: 0.75 };

const root = new THREE.Group();
root.name = 'hadron_responsory';

// The body: a spar 9 m in section on 95 m, not a slab, cut with a ridge down
// its back. The section is this hull's own (the header): a flank at 70° to a
// shoulder 0.75 of the half-beam out, and `CUT`'s 15° on to the crown.
const back = hadron.bladeBody(root, alloy, {
  profile: BODY,
  facets: 4,
  flat: PRESS,
  ground: SECTION,
});
// The spine's channel, and no thread (the header). Three stones from the fin
// to the rings, then a level bed under the barrel, run on forward to the array.
const bed = (x) =>
  BARREL.y -
  BARREL.r[0] -
  ((BARREL.r[1] - BARREL.r[0]) * (x - BARREL.from)) / (BARREL.to - BARREL.from) +
  BED;
hadron.spine(
  root,
  { ridge: shadow, crystal, table },
  {
    on: back,
    profile: [
      [-39.9, 0.6],
      [-38, 1.1],
      [-30, 1.8],
      [-26.5, 1.9],
      [BARREL.from, 1.5, bed(BARREL.from)],
      [BARREL.to, 1.5, bed(BARREL.to)],
      [ARRAY.x, 1.3, ARRAY.y],
    ],
    flat: [0.7, 1],
    inlay: {
      profile: [
        [-25.9, 0.5],
        [-2.5, 0.5],
      ],
    },
    stones: [5, 7, 9],
    stone: { aspect: 0.22, nose: 0.21 },
    cut: { batter: 0.55 },
  }
);

// The bow array, and the hull's whole resting light budget with it. The
// crystal's tip is at 47.3; the core's leads it by 0.2 m, onto the bow at
// 47.5 (the header says why that number).
hadron.bowArray(
  root,
  { alloy, crystal, seam, node },
  { from: 29, to: BOW - 5.4, r: 5.2, coreLead: 0.2 }
);
// The emitter runs aft from the array along the spine as a slim faired
// barrel — the rule's four at a metre of radius (hadron.mjs `cut`, #919), a
// diamond with its ridge on the crown, where the first build had ten.
const barrel = new THREE.CylinderGeometry(
  BARREL.r[0],
  BARREL.r[1],
  BARREL.to - BARREL.from,
  hadron.cut().round(1.0)
);
add(
  root,
  'emitter_barrel',
  barrel,
  alloy,
  [(BARREL.from + BARREL.to) / 2, BARREL.y, 0],
  [0, 0, Math.PI / 2]
);

// The resonator shoulders — the one thing a Clarion does not have. Cold at
// rest, as the block has them, and each cradle borne on an arm out of the
// flank (ARMS, the header).
hadron.resonatorRing(
  root,
  { shadow, alloy, crystal },
  {
    x: 1,
    y: 5.2,
    z: 13.5,
    r: 5.8,
    cant: 0.42,
    arm: { on: back, ...ARM },
  }
);

// Beam is wing, as it is on every Order hull: the plan the wing always had,
// ground, its root carried in under the skin, and a stone along the whole tip.
const wing = hadron.wings(
  root,
  { alloy, crystal },
  {
    ground: { rise: 0.085, bevel: 31 },
    on: back,
    outline: [
      [-42, 1.2],
      [-8, 1.2],
      [-33, 17],
      [-42, 17],
    ],
    y: 0.9,
    edge: {
      outline: [
        [-42, 17],
        [-33, 17],
        [-32, 16.2],
        [-41.8, 16.2],
      ],
      t: 1.35,
    },
  }
);
// The canard's fore and after edges are square to the keel and never meet,
// so its lines are drawn to its fore tip: a knife on all three free edges.
hadron.wings(
  root,
  { alloy, crystal },
  {
    ground: { apex: [24, 8] },
    on: back,
    name: 'canard',
    outline: [
      [12, 1.2],
      [24, 1.2],
      [24, 8],
      [12, 6.5],
    ],
    y: 0.7,
  }
);
hadron.finAndKeel(root, alloy, {
  on: back,
  fin: { x: -33, y: 6.4, length: 11, height: 5.4 },
  keel: { x: -20, y: -4.6, length: 20, height: 3.2 },
  cut: { rake: 0.3, tip: 0.4 },
});
// The drive, and its mark on the prism's top flat (the header).
hadron.drive(root, { shadow, crystal, node }, { x: -43.6, r: 2.3, mark: { on: 'drive_prism' } });
hadron.backSeams(root, shadow, {
  on: back,
  at: [
    [-20.1, 0.6],
    [-12.3, 0.6],
    [6, 1.6],
    [26, 1.3],
  ],
});

// Two navigation marks abaft the rings — with the drive's stern mark, the
// only light that is not forward — where they lay (the header), each on a
// seat of shadow indigo that stands in the roof under it.
bothSides((side, sgn) => {
  const at = [NAV.at[0], NAV.at[1], sgn * NAV.at[2]];
  const rot = [sgn * NAV.rot[0], sgn * NAV.rot[1], NAV.rot[2]];
  // The seat is the mark's own box turned as it is, 5 cm inside its plan all
  // round and run down into the flank, so none of the lamp is hidden by it.
  const [long, tall, wide] = NAV.size;
  const down = new THREE.Vector3(0, -(tall + NAV.seat) / 2, 0).applyEuler(new THREE.Euler(...rot));
  add(
    root,
    `nav_seat_${side}`,
    box(long - 0.1, NAV.seat, wide - 0.1),
    shadow,
    at.map((v, k) => v + down.getComponent(k)),
    rot
  );
  add(root, `nav_mark_${side}`, box(...NAV.size), seam, at, rot);
});

// Seams across the wings — the block's "fine ceramic panelling ... seams
// tight" where the hull was barest (PANELS, the header): three a wing,
// athwart, round the wing's own section.
hadron.wingSeams(root, shadow, {
  on: wing,
  w: 0.5,
  pairs: [
    ['0', [-38, 2.5], [-38, 15.7]],
    ['1', [-30, 3.5], [-30, 14.6]],
    ['2', [-22, 4.2], [-22, 9.5]],
  ],
});

await exportGlb(root, 'responsory-hadron.glb', { trim: hadron.TRIM });
