/**
 * The Thurible, the Directorate's — the censer, 105 m (docs/units.md; the
 * Thurible block of docs/asset-prompts-3d.md Block 3, read with the
 * Directorate FACTION block and docs/factions.md "Silhouette law").
 *
 * "A horseshoe crab, segmented: a rostrum on the keel with a claw reaching
 * ahead of the head either side of it and open water between, the port
 * claw the crusher and the larger; then a crescent head shield, the widest
 * plate, a dome standing out of a flat, smooth brim whose two corners are
 * swept back to points past the first join, two unequal eyes on its
 * shoulders;
 * and five lapped shell plates behind it, each coming out narrow from
 * under the plate ahead and flaring to a pale lip that stands over the
 * plate astern, its after corners drawn out to points, a waist and a
 * shadow at every join, drawn down to a telson spike, so the plan is a
 * crescent tapering to a tail by barbed scallops; the charge rack let into
 * the back as open-topped cells in two ranks, each a round well with a
 * hinged lid, the lids standing open upward because up is the way this
 * hull fires — a rack, not a tube, and no cell faces forward; one small
 * spine-gun off the centreline ahead of the rack, laid forward, a spine on
 * the crest of each lip raked aft, leaning to starboard and to port by
 * turns, a rank of walking limbs down each flank, paired across the keel
 * and folded forward, standing clear of the shell, a ribbed pressure keel
 * under all of it. Dim: rows of photophores on the plates' flanks, the
 * dome and the shield's brim in a pattern that repeats on neither side, the cells dark; nothing on the hull flares when it fires,
 * because the light and the 85 are the charge's, above it."
 *
 * Accent: the crusher claw, `claw_p` — the port one of the pair and the larger.
 *
 * Redrawn in lapped plates (#2268, the pilot of #2248's second step). The
 * owner picked a frame, docs/screenshots/issue-2248/target.png, drawn by a
 * mock-up that bypassed this navy's module; this file is that ship built
 * through it. The shell is `lappedShell` and the head `crescentShield`,
 * both written for this hull in factions/directorate.mjs: the lapped plate
 * is what the other thirteen hulls take next, and the shield is this
 * hull's alone. The plates' and the shield's numbers are the mock-up's,
 * and so are the fittings' stations, but where "WHAT MOVED" says. The
 * model before it was six orbs (#2027). The horseshoe crab is the plan's
 * *shape* — a shield, a tail, a spike — and nothing here is an animal
 * (docs/bestiary.md §3).
 *
 * Metre-true at 105 m along +X, the plates' rims on y = 0: the rostrum's
 * point is the bow at +52.5 and the telson's the stern at −52.5, 54.9 m
 * across the limb tips and 23.9 m from the lowest keel rib to the top of
 * the tallest lid. 121 parts, 6,094 triangles, six materials: the navy's
 * `shell_violet`, `shell_black`, `horn_pale` and `dull_steel`
 * (`hullSkins`, #2248), `biolight_crimson`, and `brim_black`, which is
 * this hull's alone and one more draw call for each Thurible. It clads
 * the shield's brim and the seven cells' floors. The brim is the smooth
 * dark band round the dome that makes the head a crescent, and a cell is
 * dark because nothing in it catches light. A relief goes by finish name,
 * so in `shell_black` both wore the shell's ribs: the crescent ran into
 * the dome, and the floors drew twice as bright as the frame's. It is
 * that colour under a name with no relief, and matte, at 0.75, because at
 * the 0.5 the shell then had, the flat brim mirrored the rim light at the
 * bow from low (`ink.brimBlack`).
 *
 * The six orbs and their lips were 2,160 of the 5,098 triangles this hull
 * had; the lapped shell is 3,276. The five plates take 2,380 of them and
 * buy the underside: every plate is a closed solid with a belly and a
 * wall under its lip, where an orb's far half came free. The shield takes
 * 896, of which 460 buy its outline: it is cut 29 facets from corner to
 * corner, past the rule's fifteen (`crescentShield` `across`, and Block
 * 2c, which records the exception). Its fore edge is the hull's bow in
 * plan, one curve 105.9 m round. At fifteen it ran in straights of 3.6 to
 * 12.6 m that the ribs ran off the end of; at 29 they are 1.4 to 6.3 m.
 * The frame the owner picked has it smooth.
 *
 * WHAT IT IS, from the bow:
 *
 * - **A rostrum on the keel**: a black five-sided point 19 m long, 2.7 m
 *   across from above at its base, which is 3.6 m inside the shield's
 *   nose, its point 15.4 m ahead of it.
 * - **Two claws either side of it.** Each is a violet arm rooted under the
 *   shield's dome 8.5 m off the keel at x = +25.5, 14.9 m long to port and
 *   14.4 m to starboard, splayed 0.36 rad outboard to an elbow; a violet
 *   hand from the elbow, bent 0.25 back inboard and widening to its
 *   knuckle; and two pale fingers side by side on the knuckle, the
 *   outboard one fixed and dead ahead, the inboard one closing 0.1 on it
 *   (`claw`, `clawReach`). The crusher, to port, has a hand 8.6 m long and
 *   7.6 m across from above on knuckle radii of 4.0 m, and reaches
 *   x = +51.6; the cutter, to starboard, a hand 7.0 m long and 5.3 m
 *   across on 2.8 m, and reaches +50.6. The shield's nose is at +37.1, so
 *   the crusher stands 14.5 m ahead of it and the cutter 13.5 m.
 * - **The head shield**, `tergite_5`: a crescent 43.6 m from its nose to
 *   the points of its two corners at x = −6.5, and 43.2 m across, the
 *   widest plate. Its violet dome stands 8.9 m over the rims and is 36.3 m
 *   across; round it lies a black brim, `tergite_brim_5`, smooth and
 *   matte, which rises 1 m from an edge at the rim to the dome's foot and
 *   is the whole of each swept corner. The pale lip, `tergite_lip_5`, runs
 *   its after edge from point to point, 1 m wide, at x = +8 on the keel:
 *   the corners reach 14.5 m aft of that, past the first join and the
 *   second. Its underside is 4.4 m deep on the keel and full: 3.3 m deep
 *   at the claws' roots and 1.4 m or more 2 m inside the rim, which is
 *   what the claws, the rostrum and the fore limbs root in.
 * - **Five plates behind it**, `tergite_4..0`, black and violet turn
 *   about: 12.2, 12.4, 12.2, 11.8 and 11.4 m from fore end to lip on the
 *   keel, each coming out 2 m ahead of the lip before it. As cut, plate 4
 *   comes out 25.6 m across and 6.0 m tall and flares to 37.2 m and 7.9 m
 *   at its lip; plate 0 from 13.2 m and 3.3 m to 21.6 m and 4.6 m. The two
 *   after corners of each are drawn 2.7 to 4.6 m aft of its lip. Each is
 *   three parts and one closed solid: its skin; its pale lip,
 *   `tergite_lip_i`, 0.9 m wide; and `tergite_shade_i`, black, which is
 *   the neck that comes out from under the lip ahead, the wall under its
 *   own lip, its belly, and the fore end buried in the plate ahead.
 * - **Two eyes on the brim**, pale: the port one 2.2 m across and 2.7 m
 *   tall as cut at (+26.5, −12.6), the starboard 1.7 m and 2.1 m at
 *   (+28.4, +11.2), five facets round.
 * - **The charge rack: seven cells in two ranks.** The starboard rank is
 *   three on the dome at x = +24, +17.9 and +11.9, 6 m off the keel, and a
 *   fourth on plate 4 at +2.6, 6.4 m off it; the port rank two on the dome
 *   at +22.4 and +15.2, 7 m off the keel, and a third on plate 3 at −7.4,
 *   6.2 m off it. Each is a steel collar 5.1 m across and 4 m tall, its
 *   foot under the shell all the way round; a matte black floor 1.2 m
 *   down its bore, over the shell at every point of it; and a steel lid
 *   standing open on a black hinge at the cell's after rim (`chargeRack`).
 * - **One spine-gun**, to port: a steel barrel 5 m long, 8 m off the keel,
 *   from x = +30.6 to +35.6, its muzzle 1.2 m past the shield's edge,
 *   which is at +34.4 there; a black mount under the breech.
 * - **Six dorsal spines**, black, one on the crest of each lip: 7.6 m long
 *   on the shield's down to 4.4 m on the last, raked 47° aft, 0.7 m off
 *   the keel to starboard on the shield and on plates 3 and 1 and to port
 *   on plates 4, 2 and 0.
 * - **Five limbs a side**, `limb_s0..4` and `limb_p0..4`, black, paired
 *   across the keel, rooted at x = +25, +14.5, +1.5, −8.5 and −18.5. Each
 *   is 9.5 m long, level at y = −1.5, swept 0.5 rad forward, its root 2 m
 *   inside the shell's flank at that height (`limbs`, `SHELL.flank`). The
 *   first three root under the shield, the third under a swept corner,
 *   and stand out from under its brim; the last two root in plates 3 and
 *   2, and about 60 % of each shows from above, the rest under its plate.
 * - **A ribbed keel**: a black spar 65 m long from x = +27 to −38, 5.3 m
 *   across from above and 6.7 m deep at its fore end, its top inside every
 *   plate's belly, with seven steel ribs round it, the lowest at −8.0.
 * - **The telson**: a black five-sided spike 15 m long from inside the
 *   last plate, 10.5 m of it astern of that plate's lip on the keel, its
 *   point the stern.
 * - **Twelve photophore marks**, below.
 *
 * WHAT IS ROOTED IN WHAT. The whole root end of each arm, of the rostrum
 * and of every limb but the last pair is inside the shell, and 98 % of
 * that pair's; every collar's foot is 0.15 m or more under the lowest
 * shell on its ring, and every floor 0.14 m or more over the highest
 * shell in its bore. Measured off the scene as built, a root end as 400
 * points over its cap.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs thurible` reads the baked
 * map: mirror 0.97; three waists of 23, 19 and 19 %; forked reach 12 %;
 * three limbs a side standing 4 m clear; the nearest plan a hull of its
 * own navy. The same command reads which hull that is, live. Of the five
 * limbs drawn, the three under the shield stand 5.6 to 6.4 m clear, and
 * the last two about 2.4 m in the notch and 1 m past the corner there. The
 * measure takes a lapped shell as body out to its drawn corners.
 *
 * WHAT MOVED from the mock-up's numbers, and why:
 *
 * - **Eleven of the twelve lights**, all but `photophore_s3`. A light
 *   lies on one part, under no lip (`photophores` on a lapped shell
 *   refuses any other). The mock-up's `_p2`, `_p3` and `_p4` each ran
 *   their foremost point onto the neck, half a metre from the lip ahead,
 *   and went 0.6 to 0.8 m aft; `_s4`, `_s5` and `_s6` went 0.8 to 1 m aft
 *   so that no port mark stands within 4 m of a starboard one along the
 *   hull. `_p1` lay under the rim of a cell's collar and `_s2` against
 *   one: both went outboard, to 0.8 and 0.74 of the half-beam. `_s0` lay
 *   across the dome's foot, which stands 64 to 86° off level, and lies on
 *   the brim, 1.2 m further forward. `_p0` lay outboard of the two port
 *   cells, where the dome hides it from the home camera; it lies between
 *   them, athwart, since the 2 m between two collars is no room for a
 *   rank laid along. `_s1` went 3 m aft, where the dome is 21° off level.
 * - **The rack.** The mock-up's two foremost cells stood across the
 *   dome's foot: shell showed inside their bores and their collars' feet
 *   hung up to 2 m clear of it. On the starboard rank's line a collar
 *   beds no further forward than x = +22.3, and on the port's +20.8. So
 *   the five cells on the dome stand 2.3 to 4.6 m further aft, the
 *   starboard rank 1.4 m nearer the keel and the port 1 m, where the dome
 *   is flatter and a collar beds further forward; the starboard pitch
 *   closed from 7.2 to 6.1 m and the port's is still 7.2. The two on the
 *   plates did not move.
 * - **The claws' shoulders** are 5.5 m further aft and 1.5 m nearer the
 *   keel, under the dome, and each arm that much longer to the elbow it
 *   had: the brim at x = +31 is 1 m thick, and an arm 2.8 m thick rooted
 *   under it hung in open water. **The rostrum** is 2 m longer aft, for
 *   the same reason. **The shield's underside** is fuller than the
 *   mock-up's, which was open along the fore edge.
 * - **The limbs** are level at −1.5 for −2, and rooted 2 m inside the
 *   flank at their own height, where the mock-up rooted them 1.6 m inside
 *   the widest the shell is at any height, which under a brim is water.
 * - **The keel** is 0.3 m higher, at −4.1: at −4.4 its top was under the
 *   bellies of the last three plates, with water between.
 * - **The eyes** stand 0.2 m higher, clear of the brim's underside.
 * - **Three fingers** stand in from their hands' edges, the two fixed ones
 *   0.35 m and the cutter's dactyl 0.08 m (`clawReach` `inset`): a root
 *   set on the knuckle's edge stood a quarter of a metre out through the
 *   hand's side, on both claws.
 * - **The marginal spines** this hull had are gone, as in the mock-up:
 *   the plates' drawn corners do their work.
 * - **The cut.** The mock-up cut each plate 26 facets across and the
 *   shield 44, 9,530 triangles in all. Here every plate is 15 across and
 *   the shield 29. The shield's three ridges, one on the keel and one
 *   each side, 1.2 m wide, are not drawn. The lip is the plate's own
 *   after band and stands on no step.
 *
 * THE LIGHT. Twelve marks, each a rank of three points 0.62 m square and
 * 1.26 m apart (`pointRank`), seven down the starboard side and five down
 * the port. To starboard one is on the brim, one on the dome and one on
 * each plate; to port one is on the dome and one on each of plates 3 to 0.
 * Each rank runs along its plate at one share of the beam, so its three
 * points stand at one tilt, but `_p0`, which runs athwart between the two
 * port cells, 5.9 to 8.5 m off the keel. They lie 11 to 25° off level,
 * but for `_s2` and `_p1` at 32 to 35°, outboard of a cell.
 *
 * Unpaired, and measured so: the starboard marks stand at x = +25.8,
 * +13.4, +2.4, −9.0, −19.2, −29.4 and −39.2, the port at +18.8, −4.6,
 * −15.0, −25.2 and −35.0. `photophores` `apart` refuses any pair closer
 * than 4 m across the keel.
 *
 * The light audit reads 13.9 m² facing up at 1.7 times the strength, none
 * hidden and none floating; on the orbs it read 14.0. It counts cells of
 * a quarter of a metre, and a mark 0.62 m square reads 0.8 to 1.7 m² by
 * where it falls on them: moving one mark 0.2 m moved the sum by 0.8. The
 * lit faces that look up, summed off the file, are 99.1 % of the orbs'.
 * The bake at E(16) = 1.41 read raw E = 4.25 and dimmed it ×0.332
 * (`tools/hull-maps/models.mjs`, sig 16). Nothing else is lit.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `claw_p`, `limb_p*`, `cell_p*`, `eye_p`
 * and `photophore_p*` are all at −z, and so is the gun.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`). The shell is
 * no ring the measure reads. Each plate is fifteen facets from rim to rim
 * and seven along, where the rule's share for a half turn is seven, and
 * the shield 29 and eight: Block 2c records both as exceptions. The
 * crusher's hand is thirteen and the cutter's nine; the keel eleven; the
 * lids nine and the wells seven; the arms, the fingers, the limbs, the
 * spines, the rostrum, the telson, the gun and the hinges five; the eyes
 * five by three. `node tools/hull-models/facets.mjs directorate --parts`
 * names no ring of this hull, and its unlit panels read a median edge of
 * 2.96 m, inside the navy's 1 to 3 m.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 105;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The five plates behind the head, stern first: `[fore, lip, half-beam at
 * the fore end and at the lip, crown height at each, the corners' reach]`
 * in metres, the numbers the owner's frame was drawn at (#2248,
 * docs/screenshots/issue-2248/mockup.patch), but for one: the second
 * plate's corners reach 2.7 m and not the frame's 3.4, at which that
 * plate's rim folds back over itself and `lappedShell` refuses it. Each
 * comes out 2 m ahead of the lip before it, and narrower, and lower.
 */
const PLATES = [
  [-30.6, -42, [6.6, 10.8], [3.4, 4.7], 4.6, { early: 0.7 }],
  [-20.8, -32.6, [8.2, 13.8], [4.3, 5.9], 2.7],
  [-10.6, -22.8, [9.8, 15.2], [5.1, 6.8], 3.2],
  [-0.2, -12.6, [11.2, 17.0], [5.7, 7.5], 3.2],
  [10, -2.2, [12.8, 18.6], [6.2, 8.1], 3.2],
];
/** The same as `lappedShell` takes a plate: its middle, half-length, height and half-beam at the lip. */
const SEGMENTS = PLATES.map(([fore, lip, [b0, b1], [h0, h1], spur, own]) => [
  (fore + lip) / 2,
  (fore - lip) / 2,
  h1,
  b1,
  { tuck: b0 / b1, low: h0 / h1, spur: spur / b1, ...own },
]);
/** The head: a crescent shield from its nose to its lip, its corners swept back past the first join. */
const SHIELD = {
  nose: 37.2,
  lip: 8,
  tip: -6.5,
  beam: 21.6,
  tall: 8.9,
  across: 29,
  // A full underside, deep close behind the fore edge and close inside the
  // rim: what the claws, the rostrum and the fore limbs root in.
  bilge: 0.35,
  swell: 0.45,
};
const HEAD = SEGMENTS.length;

const SHELL = directorate.lappedShell({
  segments: [...SEGMENTS, directorate.crescentShield(SHIELD)],
  cut,
});
/** Where the shell's crown is at `(x, z)`, lips included. */
const { crown } = SHELL;

const { violet, black, horn, steel, brim } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 1.4, shell: SHELL, across: ['photophore_p0'] });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_thurible';

// Six lapped plates, black and violet turn about from the stern so that the
// head is violet, each trailing a pale lip over the plate astern.
directorate.lappedPlates(root, { violet, black, lip: horn, brim }, SHELL, { black: 'even' });

// The rostrum's point is the bow at +52.5; its base is inside the head.
directorate.rostrum(root, black, { tip: BOW, r: 1.5, length: 19, cut });

// The telson: a spike from inside the last plate, its point the stern.
const TELSON = 15;
directorate.spineRank(root, {
  name: 'telson',
  spines: [['spike', black, 2.2, TELSON, [STERN + TELSON, 0.4, 0], [-1, 0, 0]]],
});

// The claws, each by its own joints (`clawReach`): the crusher to port and
// the cutter to starboard, either side of the rostrum. Both root under the
// dome, where the shield is deep enough to hold an arm's whole root end, and
// each arm runs from there to the elbow the frame drew (`armTo`).
const SHOULDER = [25.5, -1.6, 8.5];
const armTo = ([ex, ez], r) => ({
  r,
  length: Math.hypot(ex - SHOULDER[0], ez - SHOULDER[2]),
  splay: Math.atan2(ez - SHOULDER[2], ex - SHOULDER[0]),
});
const CLAWS = {
  p: {
    shoulder: SHOULDER,
    arm: armTo([39.4, 13.75], [1.4, 1.2]),
    hand: { r: [1.3, 4.0], length: 7.5, bend: 0.25 },
    fixed: { r: 2.0, to: 51.6, inset: 0.35 },
    dactyl: { r: 1.6, length: 4.8, close: -0.1 },
  },
  s: {
    shoulder: SHOULDER,
    arm: armTo([38.94, 13.55], [1.25, 1.05]),
    hand: { r: [1.15, 2.8], length: 6.2, bend: 0.25 },
    fixed: { r: 1.4, to: 50.6, inset: 0.35 },
    dactyl: { r: 1.1, length: 5.2, close: -0.1, inset: 0.08 },
  },
};
for (const side of ['p', 's'])
  directorate.claw(
    root,
    { steel: violet, black, tip: horn },
    { side, name: `claw_${side}`, ...directorate.clawReach(side, CLAWS[side]), cut }
  );

// The limb ranks: five a side, three pairs under the shield and a pair on
// each of plates 3 and 2. `limbs` takes a limb's centre and asks the flank
// half a length back along the fold, so each centre is set that far ahead
// of its root. The flank is the shell's at the limb's own height: under a
// brim the widest the shell is at any height is open water.
const LIMB = { length: 9.5, fold: 0.5 };
const LIMB_ROOTS = [25, 14.5, 1.5, -8.5, -18.5];
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -1.5,
  rim: SHELL.flank,
  sink: 2,
  r: [1.2, 0.7],
  ...LIMB,
  cut,
});

// The charge rack: seven cells in two ranks. Five on the dome, as far forward
// as a collar beds all round with no shell in its bore, the port rank's two
// 1.6 and 2.7 m aft of the starboard's first two; then one to starboard on
// plate 4 and one to port on plate 3. The floors are `brim_black`: matte, and
// under no relief.
const CELLS = [
  ['s', 24, 6],
  ['s', 17.9, 6],
  ['s', 11.9, 6],
  ['s', 2.6, 6.4],
  ['p', 22.4, 7],
  ['p', 15.2, 7],
  ['p', -7.4, 6.2],
];
directorate.chargeRack(root, { steel, black, well: brim }, {
  crown,
  cells: CELLS.map(([side, x, z]) => ({ side, x, z })),
  r: 2.6,
  sink: 1.8,
  cut,
});

// "One small spine-gun off the centreline ahead of the rack": on the head,
// in the port rank's line, its breech ahead of the foremost collar.
const GUN = { breech: 30.6, length: 5, z: -8 };
GUN.y = crown(GUN.breech, GUN.z) + 0.5;
directorate.spineGun(
  root,
  { steel, black },
  {
    x: GUN.breech + GUN.length / 2,
    y: GUN.y,
    z: GUN.z,
    r: [0.6, 0.45],
    length: GUN.length,
    mount: { x: GUN.breech, y: GUN.y - 1.25 },
    cut,
  }
);

// The ribbed pressure keel, from under the head's shoulders to the last plate.
directorate.keel(root, black, {
  x: -5.5,
  y: -4.1,
  radii: [3.4, 2.1],
  length: 65,
  ribs: { count: 7, mat: steel, tube: 0.35, proud: 0.25, inset: 3 },
  cut,
});

// A spine on the crest of each lip, raked aft, leaning to starboard and to port by turns.
const CREST = [
  [9.6, 7.6],
  [-0.6, 6.8],
  [-11, 6.3],
  [-21.2, 5.7],
  [-31, 5.1],
  [-40.6, 4.4],
];
directorate.spineRank(root, {
  name: 'dorsal_spine',
  on: SHELL.rest,
  spines: CREST.map(([x, length], k) => {
    const side = k % 2 ? -1 : 1;
    const z = side * 0.7;
    return [HEAD - k, black, 0.85, length, [x, crown(x, z), z], [-0.72, 0.68, 0.16 * side]];
  }),
});

// Two eyes on the head's shoulders, the port one the larger.
directorate.eyes(root, horn, {
  cut,
  eyes: [
    ['eye_p', 1.35, { at: [26.5, crown(26.5, -12.6) + 0.1, -12.6] }],
    ['eye_s', 1.05, { at: [28.4, crown(28.4, 11.2) + 0.1, 11.2] }],
  ],
});

// The photophores: seven to starboard and five to port, each three points
// named by its station and laid at a share of its own plate's half-beam.
const beamOf = (x) => SHELL.half(x, SHELL.over(x, 0).plate);
const at = (name, x, side, share = 0.62) => [name, x, 14, (side === 'p' ? -1 : 1) * share * beamOf(x)];
directorate.photophores(root, crimson, {
  spots: [
    at('photophore_s0', 25.8, 's', 0.9),
    at('photophore_s1', 13.4, 's'),
    at('photophore_s2', 2.4, 's', 0.74),
    at('photophore_s3', -9, 's'),
    at('photophore_s4', -19.2, 's'),
    at('photophore_s5', -29.4, 's'),
    at('photophore_s6', -39.2, 's'),
    ['photophore_p0', 18.8, 14, -7.2],
    at('photophore_p1', -4.6, 'p', 0.8),
    at('photophore_p2', -15, 'p'),
    at('photophore_p3', -25.2, 'p'),
    at('photophore_p4', -35, 'p'),
  ],
  points: LIGHT,
  rest: SHELL.rest,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'thurible-directorate.glb');
