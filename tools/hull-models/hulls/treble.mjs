/**
 * The Treble — the Directorate's craft, 16 m (docs/units.md, "The craft";
 * the Treble block of docs/asset-prompts-3d.md Block 3, "The carriers",
 * read with the Directorate FACTION block and docs/factions.md
 * "Silhouette law").
 *
 * "Very many, cheap and slow" — five to a Succentor's deck, 90 HP, 45 m/s,
 * 12 damage at 320 m, PR 4 like the hull that built them, and SIG 8 idle,
 * 14 cruise: nearly black, navigation marks only. Nobody builds one and
 * nobody crews one: a deck builds them, a carrier launches them, and they
 * fight what the carrier is fighting (docs/systems-combat.md §15).
 *
 * "The Chorister's cohort plan cut down to a craft: three overlapping
 * tergites, the middle one widest, each with the Dredge's raised ridge,
 * its carrier's deep armour. An antenna reaches ahead of the head either
 * side of a needle of a rostrum, with open water between them: a bare
 * feeler off each shoulder of the fore plate, laid dead ahead and ended
 * blunt, the two a matched pair. A telson closes a blunt transom. One
 * small spine-gun off the centreline on the fore plate, two dorsal spines
 * on alternate sides, and a steel clasp lug either side of the waist where
 * a cradle's clasps close."
 *
 * Accent: the spine-gun, `spine_gun` — one barrel on the fore plate, to port of the keel, with no partner to starboard.
 *
 * Redrawn (#2027, the last hull of #2023's rollout). The model before it
 * was built for the carrier wave (#840, docs/models-plan.md §3.1): the
 * three plates behind a rostrum whose point was the bow, 2.1 m ahead of
 * the fore plate's nose and 0.99 m across where it left it, and nothing
 * else ahead of the head. The law's measure read that as a mirror of 0.96,
 * two waists of 17 and 14 %, no reach and no accent, with the Succentor
 * the nearest plan. The block was amended to the law, by the
 * antennae, the needle and what of the plan is the cradle's, and this file
 * answers the amended block. The body is the model before's to the
 * centimetre: no entry of `trebleBody` changed its numbers, and the
 * Succentor's file, whose five cradles are cut to that body, is byte for
 * byte the one it was (`npm run check:models`).
 *
 * Metre-true at 16 m along +X, drawn in metres with the hull axis at
 * y = 0: the two antennae's points are the bow at +8 and the telson's
 * base ring the stern at −8, 7.4 m across the clasp lugs and 6.3 m from
 * the underside of the pale line along the middle plate's ridge to the tip of
 * the middle dorsal spine. 22 parts, 754 triangles, five materials: the navy's
 * `shell_violet`, `shell_black`, `horn_pale` and `weld_steel`
 * (`hullSkins`, #2248), and `biolight_crimson`.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`, a matched pair: two
 *   calls at one set of numbers (`antenna`). Each is a black scape rooted
 *   in the fore plate's shoulder at (+4.1, ±2.05), 0.45 m above the axis,
 *   1.1 m long, laid 0.25 rad outboard of dead ahead and rising 0.15 m to
 *   an elbow at (+5.17, ±2.32); and a black whip from the elbow, 0.9 m at
 *   0.05 rad outboard to a bend at (+6.07, ±2.37) and from the bend dead
 *   ahead and level to its point at +8.0, the bow. The fore plate's nose
 *   is at +5.90, so each stands 2.1 m ahead of it. The scape is drawn on
 *   radii of 0.24 to 0.22 m and is 0.44 m across from above at its root
 *   and 0.40 m at the elbow as cut; the whip on 0.22, 0.20 and 0.15 m,
 *   0.40 m across at the elbow, 0.37 m at the bend and 0.27 m at the
 *   point, which is a flat five-sided end and no apex. From the bends
 *   forward the two whips' axes are 4.73 m apart on a fore plate 5.25 m
 *   across as cut, the pair 5.10 m over their outer edges, and their
 *   inner edges 4.37 m apart at the bends and 4.46 m at the points. On
 *   the baked map each antenna is solid to the bow, the port one in one
 *   row of pixels and the starboard one in one row, and two from
 *   x = +6.25 to +6.75, with 18 rows, 4.5 m, between the two and no solid
 *   pixel in them ahead of x = +6.0. The port antenna is the starboard one's path
 *   mirrored; the five-sided section is not turned over with it, so the
 *   two boxes sit up to 0.04 m apart and agree in size to 0.004 m. Each
 *   scape meets the fore plate and its own whip, and each whip its scape
 *   and nothing else, 0.21 and 0.23 m clear of the fore plate
 *   (`contacts.mjs`). At the root the plate's top is 0.95 m above the axis
 *   as cut (`tergiteCrown` gives the uncut orb's 1.20 m) and the scape
 *   spans 0.21 to 0.69 m, so the scape starts inside the shell; its axis
 *   crosses the plate's outline in plan at x = +4.8, just ahead of the
 *   shoulder's corner at (+4.73, ±2.31).
 * - **A needle of a rostrum on the keel**, `rostrum`, black: a five-sided
 *   point 1.6 m long, its base at +5.0 inside the fore plate, 0.27 m
 *   across from above at the base as cut and 0.12 m where it leaves the
 *   nose; its point is at +6.6, 0.7 m ahead of the nose and 1.4 m short
 *   of the bow. It meets the fore plate and nothing else.
 * - **Three tergites**, `tergite_0..2`, numbered from the stern, violet,
 *   black and violet: orbs 5.53, 6.34 and 5.17 m long, 5.06, 6.40 and 5.25 m
 *   across and 3.6, 4.4 and 3.8 m deep as cut, from x = −6.45 to −0.92,
 *   −3.23 to +3.10 and +0.74 to +5.90. The middle plate lies 2.31 m over
 *   the stern plate as cut, and the fore plate 2.37 m over the middle. The
 *   fore plate is nine-sided in plan: its nose is a flat facet 1.82 m
 *   wide at +5.90, and the facets either side run aft and outboard from
 *   (+5.90, ±0.91) to the shoulders' corners at (+4.73, ±2.31).
 * - **Three ridges**, `tergite_ridge_0..2`, black, the Dredge's raised
 *   ridge at a craft's lift of 0.15 m: an orb 0.75 of each plate's
 *   half-length aft of its centre, 1.43, 1.57 and 1.36 m long and 4.84,
 *   5.86 and 5.07 m across as cut, from x = −6.60 to −5.17, −3.36 to
 *   −1.79 and +0.60 to +1.96, their tops 2.13, 2.57 and 2.24 m above the
 *   axis: 0.33, 0.37 and 0.34 m over their plates' crowns. The first two
 *   carry a pale line along the crest, `tergite_crest_0` and `_1`, inside the
 *   beam (#2248). The middle plate buries the third but for its top.
 * - **The spine-gun**, `spine_gun`, steel, the accent: one five-sided
 *   barrel 4.4 m long from x = +1.7 to +6.1, its axis 0.8 m to port of
 *   the keel and 2.08 m above the hull's, on radii of 0.30 m at the breech
 *   to 0.22 m at the muzzle, 0.54 m across from above at the breech as
 *   cut. The muzzle is 0.2 m ahead of the fore plate's nose. Its mount,
 *   `spine_gun_mount`, black: a block 1.2 m long, 0.8 m across and 0.6 m
 *   tall from x = +1.4 to +2.6, over the join. The barrel touches the
 *   middle plate and the mount and stands 0.36 m over the fore plate and
 *   0.09 m over its ridge; the mount meets the middle plate, the fore
 *   plate and the fore plate's ridge.
 * - **Two dorsal spines**, `dorsal_spine_0..1`, black, five-sided and
 *   raked 0.3 rad forward, on alternate sides with the gun to port ahead
 *   of them: 1.8 m long at (−3.4, −0.8) on the stern plate and 2.2 m at
 *   (−0.6, +0.9) on the middle plate. Their tips are 3.17 and 3.94 m
 *   above the axis; the second is the top of the hull.
 * - **Two clasp lugs**, `clasp_lug_s` and `clasp_lug_p`, steel: a block
 *   1.4 m long, 0.8 m tall and 0.7 m out either side of the waist at
 *   x = 0, on the hull axis, from 3.0 to 3.7 m off the keel, 0.5 m proud
 *   of the middle plate as cut. Where a cradle's clasps close on a Treble
 *   that is aboard: the one part that says this hull is carried, and a
 *   matched pair because it is machinery and unlit (`claspLugs`). They
 *   are the widest thing on the hull.
 * - **The telson**, `telson`, black: a five-sided cone, its base ring
 *   the stern at −8, 1.99 m across from above as cut, its apex 3 m
 *   forward at −5.0 inside the stern plate; 1.4 m of it stands astern of
 *   that plate's ridge.
 * - **Two photophore marks**, below.
 *
 * What a hull nobody crews does without: no bladder dome, because there
 * is no cohort aboard to keep at pressure; no walking limbs, because it
 * is launched and never walks; no listening dome and no hatch.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs treble` read the baked
 * map on 7 December 2026: mirror 0.96 (0.963); fill 0.58; two waists of
 * 17 and 14 % (16.7 and 13.6), stern to bow, at x = −1.9 and +2.4, one
 * at each join; forked reach 13 % (12.5), the map forked from x = +6.0
 * to the bow; no limb either side; nearest plan the Succentor, then the
 * Verger and the Dredge, and the first plan of another navy the
 * Consortium's Freighter since #2030 redrew it, which stands ahead of the
 * Thurible (its Beacon and Furnace before, since #2029 redrew its
 * Harvester); the same command reads the nearest plan live. Eight
 * things the measure asks of the shape or says of its neighbours, which
 * a later edit can break without any part looking wrong:
 *
 * - **Nothing is stripped on a hull this short.** The measure opens the
 *   plan with a disc 3 % of the length across, and on this map of 64 px
 *   that is a radius of 0.96 px: under one pixel, so every solid pixel
 *   stands (`plans.mjs` `bodyOf` stripped 0 of 1,113). No part reads as a
 *   limb or as a rostrum here, whatever its thickness. The antennae, the
 *   gun and the lugs are all body, which is why the widest body beam is
 *   the lugs', and a rostrum the map draws solid is body on the keel: no
 *   fork where it stands.
 * - **So the rostrum is a needle the map does not draw solid.** The bake
 *   samples a pixel four times and a pixel is solid from two. On the two
 *   keel rows the nose's last column, x = +5.75 to +6.0, reads 128 and
 *   192 of 255, and the needle's first, +6.0 to +6.25, where it is 0.10
 *   to 0.06 m across, reads 64 and 64; ahead of that it reads nothing. A
 *   draft whose needle was 0.23 to 0.17 m across in that column drew it
 *   solid and read seven columns.
 * - **The reach is counted from x = +6.0**: eight columns of the map,
 *   2.0 m, against the band's 1.6 m, which on this map is seven. One
 *   column is the whole margin. A solid pixel on the keel in the column
 *   ahead of the nose takes it, and a nose half a metre further forward
 *   breaks the band.
 * - **The antennae cannot splay.** They are body, so an elbow outboard
 *   of the head is the body's foremost bulge and the reach is counted
 *   only ahead of it. A draft at the Chorister's proportions, elbows at
 *   (+5.8, ±2.55) and the whips 5.3 m apart, read 8 %, five columns, with
 *   the bulge just behind the bend. As drawn the pair is 20 and 21 px
 *   across on the map against the fore plate's 22, with no dip behind it
 *   for the 3 px a bulge takes, so the foremost bulge is the fore plate's
 *   own, at x = +3.1.
 * - **The points are drawn solid.** At 0.27 m across each fills its row
 *   in the map's last column on both flanks. The reach ends at a column
 *   only where both flanks are solid.
 * - **The forward waist sits on its floor.** A notch counts from a tenth
 *   of the widest body beam, 30 px on the map: 3.0 px. The after join is
 *   4 px deep, 20 px between bulges of 24 and 30, and the forward join
 *   3 px, 19 px between 30 and 22. One pixel less at the forward join is
 *   one waist, under the band's two. It read the same on the model
 *   before, and this redraw moved no plate. A draft that shortened the
 *   fore plate from its nose, the after edge held, read that join 2 px
 *   deep: out of band. One that shortened it about its centre, half-length
 *   2.6 m for 2.8, read it 4 px and 18 %, and the reach nine columns.
 * - **The nearest plan is a Directorate hull**, by a wider lead than the
 *   model before's.
 * - **The Succentor's nearest plan is this hull**, barely over the
 *   Verger. The Verger's, the Dredge's and the Thurible's nearest plans
 *   are other hulls and did not change.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **Whose point is the bow**: the antennae's, both of them, at +8. The
 *   rostrum ends 1.4 m short of it.
 * - **Where the reach came from**: the rostrum's standing length, the
 *   owner's call (#2027), the body untouched. The model before's rostrum
 *   stood 2.1 m ahead of the nose, and the antennae stand in that length.
 *   The Chorister's reach came out of its plates; here that would have
 *   moved the Succentor's five berths with them.
 * - **Antennae, bare, and not a forked rostrum**, the owner's call. A
 *   draft with the rostrum forked into two prongs, 0.5 m of water between
 *   them on the map, read 12.5 % and at the chart's floor put 0.17 and
 *   0.16 of a pixel's ink on the keel, where the model before's rostrum
 *   put 0.12 and 0.13: a point, and "a tapering nose is not a reach"
 *   (docs/factions.md).
 * - **A matched pair**, the owner's call: the hull's one odd part is the
 *   gun, so the antennae take one set of numbers, as the Chorister's do.
 * - **Wide-set**, the owner's call: the whips' axes are 4.73 m apart on a
 *   fore plate 5.25 m across as cut, as the Chorister's stand nearly the
 *   width of its head apart. It is as wide as the measure lets this
 *   head carry them, since the pair's outer edges have to stay inside the
 *   fore plate's beam ("The antennae cannot splay"). A draft with them
 *   3.0 m apart read the same reach and a smaller lead over the first
 *   plan of another navy than this one's.
 * - **Laid nearly dead ahead**, 0.25 and 0.05 rad, where the Chorister's
 *   scapes splay wider: the measure's reason above, and the block's
 *   "laid dead ahead".
 * - **Blunt points**, the owner's call: 0.27 m across at the end, so the
 *   map draws them. The Succentor's whips end in a fine point; this
 *   craft's map is 64 px long and a point under a pixel is not on it.
 * - **How stout.** 0.44 m at the scape's root, under the 0.48 m that is
 *   3 % of the length and the law's line between a limb and body, as the
 *   Chorister's are under its own. Averaged to the chart's floor
 *   of half a pixel a metre, the keel on a pixel's edge, the baked map is
 *   8 px by 4 and shows each antenna as one pixel ahead of the head,
 *   0.16 of a pixel's ink either side, with 0.01 and 0.00 on the two keel
 *   pixels between them; the model before showed 0.00 either side there
 *   and 0.12 and 0.13 on the keel
 *   (docs/screenshots/issue-2027/treble-floor-test.png).
 * - **The rostrum is a needle**, the owner's call: 0.12 m across where it
 *   leaves the nose, for the measure's reason above.
 * - **The cradles are left as cut**, the owner's call, so the plan is the
 *   cradle's from the telson to the head and no further. With this file
 *   placed at each of the Succentor's five frames, each whip crosses the
 *   floor's edge between 6.0 and 6.5 m ahead of the frame's origin and
 *   its last 1.5 m stands past the tongue; the antennae's outer edges are
 *   2.53 and 2.57 m off the craft's keel and the launch mandibles begin
 *   3.26 and 3.39 m off it, their tops 1.26 m under the lowest of either
 *   scape; and the nearest part of the carrier to either antenna is its
 *   own berth's coaming, 1.70 to 1.84 m off across the five.
 * - **The gun is the Chorister's, to port, and its muzzle is where it
 *   was**, the owner's call: 0.2 m ahead of the fore plate's nose, where
 *   the Chorister's ends behind its own. The gun's station is
 *   `trebleBody.gun`, which the cradles are cut to, so moving it moves
 *   the Succentor's file. Its mount is a craft's size (`craftGun` —
 *   `spineGun`'s own mount is over a quarter of this beam).
 * - **Two dorsal spines, alternating**: to port on the stern plate, to
 *   starboard on the middle one, with the gun to port ahead of them — the
 *   navy's alternation, three stations long.
 * - **The plates carry the Dredge's raised ridge rather than the
 *   Chorister's sunk seam**: the block's "its carrier's deep armour", and
 *   at this scale a ridge is the only lip that reads, a dark band across
 *   the back.
 *
 * THE LIGHT. The resting band is 0–15, "nearly black; navigation marks
 * only", and the block's "two navigation marks, one on each side and
 * never opposite": two pads 0.6 m square and 0.3 m thick, laid on the
 * shell's slope at 0.55 of the half-beam (`rimPhotophores`), one to
 * starboard on the stern plate at (−4.41, +1.45) and one to port on the
 * middle plate at (+0.40, −1.88), 4.8 m apart along the hull. The
 * starboard mark is 0.72 and 0.95 m clear of the ridges either side of
 * it and the port one 2.16 and 0.41 m.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads two lit
 * parts and 1.1 m² facing up. A 16 m craft has the least plan any hull
 * has for its light to be a fraction of, so the marks are as small as the
 * maps' 4 px/m will still draw as a patch, 2.4 px. The bake at
 * E(8) = 0.80 read raw E = 9.10 at the maps' 4 px/m and dimmed it ×0.088
 * (`tools/hull-maps/models.mjs`, sig 8), and intake read 8.71 at its
 * 2 px/m, ×0.092 to the same target: 5.6 and 5.9 times clear of the
 * ×1/64 floor the quiet end must not touch (docs/models-plan.md §3.2).
 * The model before read 9.42 and ×0.086, and 9.01 at intake, baked the
 * same day: no lamp was retuned. E is per pixel of the hull's mask, every
 * pixel with alpha over 16, which the antennae grew from 1,133 pixels to
 * 1,172 at 4 px/m and from 297 to 307 at intake's 2.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `clasp_lug_p` and
 * `photophore_p0` are at −z, and so are `spine_gun`, its mount and the
 * stern plate's dorsal spine.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the plates nine and eleven
 * round and five down; the ridges seven and nine round and four and five
 * down; the rostrum, the telson, the gun, the antennae and the dorsal
 * spines five. `node tools/hull-models/facets.mjs directorate --parts`
 * names no ring of this hull.
 *
 * Every part comes from `factions/directorate.mjs`. `trebleBody`,
 * `craftGun` and `claspLugs` were written for this hull (#840); `antenna`
 * is the Lure's (#2027), at the numbers below. `trebleBody` is the
 * module's and not a table here because the Succentor's five cradles are
 * cut to it (`cradles`, `bodyPlan`): the craft's body and its berth are
 * one set of numbers, and re-proportioning one moves the other. The
 * antennae and the needle are this file's own, since no berth is cut to
 * them.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 16;
const BODY = directorate.trebleBody;
const { segments: SEGMENTS, ridge: RIDGE } = BODY;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/** Where the shell's crown is at `(x, z)`, ridges included. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, RIDGE);
/** Where the shell's flank is at `(x, y)`, the same way. */
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, RIDGE);

const { violet, black, horn, steel } = directorate.hullSkins();
const crimson = directorate.ink.biolightCrimson();

const root = new THREE.Group();
root.name = 'directorate_treble';

// The body: three plates, violet, black, violet from the stern, each with
// the Dredge's ridge at a craft's lift and a pale line along it.
directorate.tergites(root, { violet, red: black, black, edge: horn }, {
  segments: SEGMENTS,
  lip: 'ridge',
  ridge: RIDGE,
  crests: [0, 1],
  cut,
});

// A needle of a rostrum on the keel, between the antennae. The measure
// strips nothing on a 16 m hull, so a rostrum the map draws solid reads as
// body and the reach as unforked: this one is 0.12 m across where it
// leaves the nose and the map draws it under half alpha (the header, "THE
// PLAN"). The module's `tongue` is the cone the cradles are cut to, the
// rostrum this hull had; it is not drawn.
const ROSTRUM = { tip: 6.6, r: 0.15, length: 1.6 };
directorate.rostrum(root, black, { ...ROSTRUM, cut });
// The telson's base ring is the stern at −8, its apex buried 3 m forward in
// the stern plate.
directorate.telson(root, { violet: black, black }, { ...BODY.telson, cut });

// The antennae (`antenna`): a matched pair, one call a side at the same
// numbers, since the accent is the spine-gun and not one of these. Both
// points are the bow. Rooted in the fore plate's shoulders and laid nearly
// dead ahead: an elbow splayed outboard of the head reads as the body's
// foremost bulge, and the reach is counted only ahead of that. The point's
// radius keeps it 0.27 m across, which the map draws solid.
const ANTENNA = {
  shoulder: [4.1, 0.45, 2.05],
  scape: { r: [0.24, 0.22], length: 1.1, splay: 0.25, rise: 0.15 },
  whip: { r: [0.22, 0.2, 0.15], length: 0.9, splay: 0.05, to: L / 2 },
};
for (const side of ['s', 'p'])
  directorate.antenna(root, { scape: black, whip: black }, { side, ...ANTENNA });

// The gun, off the centreline to port on the fore plate, the accent (the
// header). Its station is the module's, since the cradles are cut to it.
const { gun } = BODY;
directorate.craftGun(root, { steel, black }, {
  x: gun.x,
  y: crown(gun.x - gun.length / 2, gun.z) + 0.25,
  z: gun.z,
  r: gun.r,
  length: gun.length,
  cut,
  mount: {
    size: [1.2, 0.6, 0.8],
    at: [gun.x - gun.length / 2 + 0.3, crown(gun.x - gun.length / 2, gun.z) - 0.05, gun.z],
  },
});

// Two dorsal spines, port on the stern plate and starboard on the middle,
// each with its base a hand into the shell. `dorsalSpines` refuses a
// mirrored pair; this rank never offers one.
const spine = (x, z, length) => [x, crown(x, z) + length / 2 - 0.3, z, length];
directorate.dorsalSpines(root, black, {
  spines: [spine(-3.4, -0.8, 1.8), spine(-0.6, 0.9, 2.2)],
  r: 0.32,
  rake: -0.3,
});

// The clasp lugs at the waist, where a cradle's clasps close.
directorate.claspLugs(root, steel, BODY.lugs);

// "Nearly black; navigation marks only": two marks, one aft to starboard
// and one forward to port, never answering across the keel — each laid on
// the shell's own slope at 0.55 of the half-beam, because a flat mark on a
// plate this small buries its uphill corner (`rimPhotophores`, #785). They
// stay single pads where the navy's others are ranks of points (#2248): at
// 0.6 m each is already as small as one of those.
directorate.rimPhotophores(root, crimson, {
  rim,
  crown,
  ranks: {
    s: { from: -4.4, pitch: 1, count: 1 },
    p: { from: 0.4, pitch: 1, count: 1 },
  },
  at: 0.55,
  size: 0.6,
  h: 0.3,
  sink: 0.1,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'treble-directorate.glb');
