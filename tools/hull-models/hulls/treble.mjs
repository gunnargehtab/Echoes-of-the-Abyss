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
 * "The Chorister's cohort plan cut down to a craft: three lapped tergites,
 * the middle one widest, the fore one's prow closed and rounded and each
 * of the others coming out narrow from under the plate ahead and flaring
 * to a pale lip that stands over the plate astern, its after corners
 * drawn out to points: its carrier's deep armour. An antenna reaches
 * ahead of the head either side of a needle of a rostrum, with open water
 * between them: a bare feeler off each shoulder of the fore plate, laid
 * dead ahead and ended blunt, the two a matched pair. A telson closes a
 * blunt transom. One small spine-gun off the centreline on the fore
 * plate, two dorsal spines on alternate sides, and a steel clasp lug
 * either side of the waist where a cradle's clasps close."
 *
 * Accent: the spine-gun, `spine_gun` — one barrel on the fore plate, to port of the keel, with no partner to starboard.
 *
 * Redrawn in lapped plates (#2271, a hull of #2248's second step). The
 * shell is `lappedShell`, the plate the owner picked on the Thurible
 * (docs/screenshots/issue-2248/target.png; hulls/thurible.mjs), handed
 * the body the module keeps (`trebleBody`, `bodyShell`), because the
 * Succentor's five cradles are cut to the same body: this file and that
 * one moved together. The antennae, the needle, the gun, the lugs, the
 * spines and the telson are the craft #2027 drew, which was three orbs;
 * "WHAT MOVED" lists what the plate changed.
 *
 * Metre-true at 16 m along +X, drawn in metres with the plates' rims on
 * y = 0: the two antennae's points are the bow at +8 and the telson's
 * base ring the stern at −8, 7.0 m across the middle plate's corners and
 * 5.8 m from the middle plate's belly at −2.1 to the tip of the middle
 * dorsal spine. 23 parts, 570 triangles, five materials: the navy's
 * `shell_violet`, `shell_black`, `horn_pale` and `dull_steel`
 * (`hullSkins`, #2248), and `biolight_crimson`. The three orbs, their
 * ridges and the two pale lines were 514 of the 754 triangles the craft
 * had; the lapped shell is 330.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two antennae**, `antenna_s` and `antenna_p`, a matched pair: two
 *   calls at one set of numbers (`antenna`). Each is a black scape rooted
 *   inside the fore plate's prow at (+3.7, ±1.45), 0.45 m above the rims,
 *   1.6 m long, laid 0.29 rad outboard of dead ahead and rising 0.15 m to
 *   an elbow at (+5.2, ±1.9); and a black whip from the elbow, 0.9 m at
 *   0.05 rad outboard to a bend and from the bend dead ahead and level to
 *   its point at +8.0, the bow. The fore plate's nose is at +5.9, so each
 *   stands 2.1 m ahead of it. The scape is drawn on radii of 0.24 to
 *   0.22 m and the whip on 0.22, 0.20 and 0.15 m, 0.27 m across at the
 *   point, which is a flat five-sided end and no apex. The pair is 4.2 m
 *   over its outer edges on a fore plate 6.1 m across at its lip.
 * - **A needle of a rostrum on the keel**, `rostrum`, black: a five-sided
 *   point 1.6 m long, its base at +5.0 inside the fore plate; its point
 *   is at +6.6, 0.7 m ahead of the nose and 1.4 m short of the bow.
 * - **Three tergites**, `tergite_0..2`, numbered from the stern, violet,
 *   black and violet: 4.1, 4.5 and 4.3 m from fore end to lip on the
 *   keel, and 5.7, 7.0 and 6.1 m across at the lip, where each is widest.
 *   The fore plate's prow is closed and rounded, its nose at x = +5.9;
 *   the middle plate comes out 0.7 m ahead of the fore plate's lip and
 *   the stern plate 0.7 m ahead of the middle's. The lips stand on the
 *   keel at x = +1.6, −2.2 and −5.6, the crowns there 1.9, 2.2 and 1.8 m
 *   over the rims as cut, and the corners are drawn 0.6 to 0.7 m aft of
 *   their lips. Each plate is three parts and one closed solid: its skin;
 *   its pale lip, `tergite_lip_i`; and `tergite_shade_i`, black, the neck
 *   that comes out from under the lip ahead, the wall under its own lip
 *   and its belly, which is 0.85 of the crown's height deep. The craft's
 *   plate is fuller than the navy's (`trebleBody.lapped`): it is asked
 *   out at 0.85 of its lip's height, which the stern plate reaches and
 *   the middle plate does not, held under the fore plate's lip; and at
 *   0.7 of its beam on the stern plate, 0.64 on the middle one and 0.8 on
 *   the fore plate, behind a blunter prow; and it widens nearly evenly
 *   (`early: 1.2`). Drawn at the navy's numbers the body
 *   showed three quarters of what the orbs showed from the game's
 *   cameras; drawn so it shows 90 to 95 %.
 * - **The spine-gun**, `spine_gun`, steel, the accent: one five-sided
 *   barrel 4.4 m long from x = +1.7 to +6.1, its axis 0.8 m to port of
 *   the keel and 2.1 m above the rims, on radii of 0.30 m at the breech
 *   to 0.22 m at the muzzle. The muzzle is 0.2 m ahead of the fore
 *   plate's nose. Its mount, `spine_gun_mount`, black: a block 1.2 m
 *   long, 0.8 m across and 0.6 m tall from x = +1.4 to +2.6, over the
 *   fore plate's lip, where that plate is tallest. The barrel lies on the
 *   lip and the mount, level, and the prow falls away under it.
 * - **Two dorsal spines**, `dorsal_spine_0..1`, black, five-sided and
 *   raked 0.3 rad forward, on alternate sides with the gun to port ahead
 *   of them: 1.8 m long at (−3.4, −0.8) on the stern plate and 2.2 m at
 *   (−0.6, +0.9) on the middle plate. The second's tip, 3.7 m above the
 *   rims, is the top of the hull.
 * - **Two clasp lugs**, `clasp_lug_s` and `clasp_lug_p`, steel: a block
 *   1.4 m long, 0.8 m tall and 0.7 m out either side of the middle plate
 *   at x = −1.7, on the rims, from 2.75 to 3.45 m off the keel, its inner
 *   0.45 m inside the flank. Where a cradle's clasps close on a Treble
 *   that is aboard: the one part that says this hull is carried, and a
 *   matched pair because it is machinery and unlit (`claspLugs`).
 * - **The telson**, `telson`, black: a five-sided cone, its base ring
 *   the stern at −8, 2.0 m across from above as cut, its apex 3 m
 *   forward at −5.0 inside the stern plate; 2.4 m of it stands astern of
 *   that plate's lip.
 * - **Two photophore marks**, below.
 *
 * What a hull nobody crews does without: no bladder dome, because there
 * is no cohort aboard to keep at pressure; no walking limbs, because it
 * is launched and never walks; no listening dome and no hatch.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs treble` reads the baked
 * map: mirror 0.96; two waists of 18 and 17 %, stern to bow, one at
 * each join; forked reach 13 %; no limb either side. The same
 * command names the nearest plan live. Things the measure asks of the
 * shape, which a later edit can break without any part looking wrong:
 *
 * - **Nothing is stripped on a hull this short.** The measure opens the
 *   plan with a disc 3 % of the length across, under one pixel of this
 *   64 px map. The antennae, the gun and the lugs are all body, and a
 *   rostrum the map draws solid is body on the keel: no fork where it
 *   stands. So the rostrum is a needle the map does not draw solid.
 * - **The reach is counted from the nose**, and the band's 1.6 m is seven
 *   columns of this map. A first build of this shell put the nose at
 *   +6.2 and read 10.9 %, the band's floor; at +5.9, where the orb's
 *   was, it reads as above.
 * - **The antennae cannot splay.** They are body, so an elbow outboard
 *   of the head is the body's foremost bulge and the reach is counted
 *   only ahead of it. The elbows stand 1.9 m off the keel, inside the
 *   prow's beam at the lip.
 * - **A notch counts from a tenth of the widest body beam**, 7.0 m on
 *   the map: 0.7 m, three pixels. Both joins read 1.0 m deep, four
 *   pixels: the stern plate's `tuck` of 0.7 and the middle plate's of
 *   0.64 hold them, and at 0.74 the after join read three, with no room.
 *   Lugs drawn 0.1 m further out make the map a row taller; it still
 *   reads two waists, and the reach falls to 10.9 %.
 *
 * WHAT MOVED from the orbs, and why:
 *
 * - **The stations.** An orb ran 2.3 m under its neighbour; a plate runs
 *   0.7 m under the lip ahead. The builder refused the orbs' stations as
 *   they stood: the middle plate started ahead of the after half of the
 *   fore plate. The nose and the telson are where they were.
 * - **Widest abaft the middle.** A lapped plate is widest at its lip, so
 *   the craft is 7.0 m across at x = −2.2 to −2.9, where the orb was
 *   6.4 m across at x = 0. The lugs moved 1.7 m aft with it, to the
 *   middle plate's flank ahead of its lip, and are no longer the widest
 *   thing on the hull: the middle plate's corners are.
 * - **The underside.** An orb was as deep under the axis as it was tall
 *   over it, 4.4 m through. A plate's rims lie on y = 0 and its belly is
 *   0.85 of its crown, 4.3 m through at the middle plate's lip. A berth's
 *   floor is that much nearer the craft's axis (`cradles`).
 * - **The antennae's shoulders** are 0.4 m further aft and 0.6 m nearer
 *   the keel, inside the prow, and the elbows 0.4 m nearer the keel:
 *   where the shoulders were is open water beside a prow.
 * - **The marks**, below.
 * - **No ridge and no pale line along it.** The lip is the plate's own
 *   after band, and all three plates show one where the middle orb
 *   buried the third ridge.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided at #2027 and kept: the antennae's
 * points are the bow and the rostrum ends 1.4 m short of it; the antennae
 * are bare, matched, wide-set, laid nearly dead ahead and ended blunt, so
 * the map draws them; the rostrum is a needle; the gun is the
 * Chorister's, to port, its station `trebleBody.gun`, which the cradles
 * are cut to; two dorsal spines alternate with it. This file at
 * `1cd064534` has the drafts each of those calls was taken against.
 *
 * THE LIGHT. The resting band is 0–15, "nearly black; navigation marks
 * only", and the block's "two navigation marks, one on each side and
 * never opposite": two pads 0.6 m square and 0.3 m thick, each on its
 * plate's own facet at 0.5 of the plate's half-beam at its station
 * (`rimPhotophores` `rest`), one to starboard on the stern plate at
 * x = −4.2 and one to port on the middle plate at +0.2, 4.4 m apart
 * along the hull, each clear of its own lip and of the lip ahead. They
 * stood at 0.55 of an orb's flank, each 0.2 m further from amidships
 * than it does now. The port mark is the bow beam's lamp and must stand
 * ahead of amidships (packages/frontend/src/game/hullLampSeats.ts); at
 * +0.4 the gun's mount and its own plate hid a third of it from low off
 * the bow.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads two lit
 * parts, and the light that shows from above is 97.9 % of what the orbs
 * showed (docs/screenshots/issue-2248/step-1/held.mjs). A 16 m craft has
 * the least plan any hull has for its light to be a fraction of, so the
 * marks are as small as the maps' 4 px/m will still draw as a patch,
 * 2.4 px. The bake at E(8) = 0.80 read raw E = 8.67 and dimmed it
 * ×0.092 (`tools/hull-maps/models.mjs`, sig 8), clear of the ×1/64
 * floor the quiet end must not touch (docs/models-plan.md §3.2).
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p`, `clasp_lug_p` and
 * `photophore_p0` are at −z, and so are `spine_gun`, its mount and the
 * stern plate's dorsal spine.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`). The shell
 * is no ring the measure reads: each plate is five facets from rim to
 * rim, the rule's floor (Block 2c records the exception). The rostrum,
 * the telson, the gun, the antennae and the dorsal spines are five-sided.
 * `node tools/hull-models/facets.mjs directorate --parts` names no ring
 * of this hull, and its unlit panels read a median edge of 1.32 m over
 * 14, inside the navy's 1 to 3 m.
 *
 * Every part comes from `factions/directorate.mjs`. `trebleBody`,
 * `craftGun` and `claspLugs` were written for this hull (#840), and
 * `bodyShell` with this redraw; `antenna` is the Lure's (#2027).
 * `trebleBody` is the module's and not a table here because the
 * Succentor's five cradles are cut to it (`cradles`, `bodyPlan`): the
 * craft's body and its berth are one set of numbers, and re-proportioning
 * one moves the other. The antennae and the needle are this file's own,
 * since no berth is cut to them.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 16;
const BODY = directorate.trebleBody;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/** The body's shell, the one the Succentor's cradles are cut to (`bodyShell`). */
const SHELL = directorate.bodyShell(BODY, cut);
/** The shell's height over a plan point, and the half-beam of the plate that shows on the keel at a station. */
const { crown, rim } = SHELL;

const { violet, black, horn, steel } = directorate.hullSkins();
const crimson = directorate.ink.biolightCrimson();

const root = new THREE.Group();
root.name = 'directorate_treble';

// The body: three lapped plates, violet, black, violet from the stern, each
// trailing a pale lip over the plate astern.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);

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
// Each scape roots inside the head's prow and runs to its elbow.
const SHOULDER = [3.7, 0.45, 1.45];
const ELBOW = [5.2, 1.9];
const ANTENNA = {
  shoulder: SHOULDER,
  scape: {
    r: [0.24, 0.22],
    length: Math.hypot(ELBOW[0] - SHOULDER[0], ELBOW[1] - SHOULDER[2]),
    splay: Math.atan2(ELBOW[1] - SHOULDER[2], ELBOW[0] - SHOULDER[0]),
    rise: 0.15,
  },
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
// the shell's own slope at 0.5 of the half-beam, because a flat mark on a
// plate this small buries its uphill corner (`rimPhotophores`, #785). They
// stay single pads where the navy's others are ranks of points (#2248): at
// 0.6 m each is already as small as one of those.
directorate.rimPhotophores(root, crimson, {
  rim,
  crown,
  rest: SHELL.rest,
  ranks: {
    s: { from: -4.2, pitch: 1, count: 1 },
    p: { from: 0.2, pitch: 1, count: 1 },
  },
  at: 0.5,
  size: 0.6,
  h: 0.3,
  sink: 0.05,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'treble-directorate.glb');
