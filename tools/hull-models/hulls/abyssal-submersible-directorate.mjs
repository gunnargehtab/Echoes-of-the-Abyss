/**
 * The Abyssal Submersible, the Directorate's — 95 m (docs/units.md; the
 * Abyssal Submersible block of docs/asset-prompts-3d.md Block 3, which
 * pairs the kind with the Directorate, read with its FACTION block and
 * docs/factions.md "Silhouette law").
 *
 * "Mid-size deep-raiding hull, 95 m, born to crush depth (Pressure
 * Rating 3, SIG 22 idle). Heavy segmented pressure carapace: a head
 * plate with a closed, rounded prow and four lapped shell plates behind
 * it, deep in the belly, each coming out narrow from under the plate
 * ahead and flaring to a pale lip that stands over the plate astern,
 * its after corners drawn out to points, a waist and a shadow at every
 * join, then a jointed tail of three lapped segments drawn down to a
 * telson fan of three blades; a rostrum on the keel with one barb off
 * its starboard edge and none to port, and two unequal eyes on the
 * head's shoulders. Folded manipulator limbs: the foremost pair carried
 * ahead of the head, one either side of the rostrum with open water
 * between, each a thin arm out to an elbow, a forearm swelling to a
 * club at the wrist and a claw shut back from the wrist toward the
 * head, the port one the crusher, its club and its claw the larger;
 * astern of them a rank of three down each flank, paired across the
 * keel, each an arm raised to an elbow standing clear of the shell and
 * a claw laid forward from the elbow and in toward the hull. A spine on
 * the crest of every plate and tail segment, leaning to port and to
 * starboard by turns, and a shorter spine on each shoulder of the head
 * and the four plates; marginal spines off the last plate and the tail
 * at different stations each side; a pressure keel under the carapace,
 * its back inside the plates' bellies. Dim red photophores. The
 * Directorate's lie each on one plate's skin, and its lips and its
 * claws are edged pale and unlit; …"
 *
 * The lips and the claws are the pale edge, the rostrum the black shell, and
 * none of them is lit. Until #2248 a fainter red ran along all of them.
 *
 * Accent: the crusher, `striker_p` — the port striker, its club and claw the larger.
 *
 * Redrawn in lapped plates (#2271, a hull of #2248's second step). The
 * shell is `lappedShell`, the plate the owner picked on the Thurible
 * (docs/screenshots/issue-2248/target.png; hulls/thurible.mjs). The plan,
 * the strikers, the limb rank, the barb and the fan are the hull #2027
 * drew, which was eight orbs; "WHAT MOVED" lists what the plate changed.
 * `634d0b65` has the port before that and its header.
 *
 * Metre-true at 95 m along +X, the plates' rims on y = 0: the rostrum's
 * point is the bow at +47.5 and the middle telson blade's point the stern
 * at −47.5, 45.1 m across the elbows of the middle limb pair and 19.2 m
 * from the keel's underside at −7.8 to the tip of the tallest spine. 121
 * parts, 4,878 triangles, four materials: the navy's `shell_violet`,
 * `shell_black` and `horn_pale` (`hullSkins`, #2248), and
 * `biolight_crimson` at 2.2. The eight orbs and their lips were 2,764 of
 * the 4,384 triangles the hull had; the lapped shell is 3,138, and buys
 * every plate a belly and a wall under its lip.
 *
 * WHAT IT IS, from the bow:
 *
 * - **A rostrum on the keel**, `rostrum`, black: a five-sided point 17.5 m
 *   long and 2.5 m across from above at its base, which is 2.1 m inside
 *   the head's nose. Its point is the bow, 15.4 m ahead of the nose.
 * - **The barb**, `rostrum_barb`, black: a five-sided spine 6.4 m long on a
 *   root radius of 0.42 m, rooted on the rostrum's axis at x = +41 and
 *   raked aft 44° off the keel line to a tip at (+36.4, +4.4), to
 *   starboard. Nothing answers it to port.
 * - **The strikers**, `striker_p` and `striker_s`: the foremost pair of
 *   manipulators, one call a side (`manipulator`), alike to the elbow and
 *   unlike from it. Each has a black arm, `_arm`, five-sided on radii of
 *   1.3 to 1.2 m, from a hip 2.4 m inside the head's flank at x = +27.5,
 *   1.2 m under the rims, to an elbow at (+34.5, ±13.6), 1.2 m above
 *   them, and the elbow, `_elbow`, a black orb of 1.4 m radius. From
 *   there:
 *   - **The starboard one**: a black forearm, `_forearm`, seven-sided,
 *     swelling from 1.3 to 2.1 m of radius, to a wrist at (+44.4, +12.4);
 *     the wrist, `_wrist`, a black orb of 2.0 m radius, the club's end;
 *     and the claw, `_claw`, pale: one five-sided run from the wrist back
 *     to a point at (+35.6, +7.4), 1.2 m under the rims, on radii of 1.5,
 *     1.15 and 0.05 m.
 *   - **The crusher**, to port: the forearm eleven-sided, swelling from
 *     1.3 to 3.6 m of radius, to a wrist at (+43.0, −12.4); the wrist an
 *     orb of 3.5 m radius; and the claw back to a point at (+33.4, −5.6),
 *     on radii of 2.7, 2.2 and 0.05 m. Its club is 7.0 m thick as cut at
 *     the wrist against the other's 4.0 m.
 *
 *   The head's nose is at +32.1, and each wrist's foremost facet at
 *   +46.2, 14.1 m ahead of it and 1.3 m short of the bow.
 * - **The head**, `tergite_7`, and **four carapace plates**, `tergite_6`
 *   to `tergite_3`, black and violet turn about from the head: 14.8,
 *   14.0, 14.0, 13.4 and 11.4 m from fore end to lip on the keel, and
 *   23.2, 27.6, 29.2, 26.8 and 22.8 m across at the lip, where each is
 *   widest. The head's prow is closed and rounded, its nose at x = +32.1;
 *   every other plate comes out 1.8 to 2.1 m ahead of the lip before it, narrower
 *   and lower than that lip. Plate 5 is the widest, its crown 7.6 m over
 *   the rims at its lip.
 * - **Three tail segments**, `tergite_2`, `_1` and `_0`, violet, black
 *   and violet: 7.4, 6.4 and 6.0 m long and 16.0, 13.2 and 10.8 m across
 *   at the lip, each coming out 1.6 to 1.8 m ahead of the lip before it.
 * - **Seven joins.** The lips stand on the keel at x = +17.3, +5.4, −6.6,
 *   −18.0, −27.6, −33.2 and −37.8, and the last plate's at −42.2. The two
 *   after corners of each plate are drawn 1.1 to 2.9 m aft of its lip.
 *   Each plate is three parts and one closed solid: its skin; its pale
 *   lip, `tergite_lip_i`; and `tergite_shade_i`, black, which is the neck
 *   that comes out from under the lip ahead, the wall under its own lip
 *   and its belly. The belly is 0.95 of the crown's height deep
 *   (`lappedShell` `belly`), 7.4 m on the keel under plate 5's lip, where
 *   the navy's plate is 0.62: the block's "born to crush depth". At 0.85
 *   the body showed 85 % of what the orbs showed from abeam; at 0.95 it
 *   shows 88 % from the home camera and from abeam and 93 % from low.
 * - **Two eyes on the head's shoulders**, pale, five facets round: the
 *   port one 1.8 m long, 1.7 m across and 2.2 m tall as cut, placed at
 *   (+28.2, −4.0), the starboard 2.3 m, 2.2 m and 2.8 m at (+27.1, +5.0).
 * - **Three limbs a side**, `limb_p0..2` and `limb_s0..2`, paired across
 *   the keel on plates 6, 5 and 4, one call each at the same numbers a
 *   pair. A black arm, `_arm`, five-sided on radii of 1.35 to 1.2 m, from
 *   a hip 2.4 m inside the flank 0.5 m astern of the plate's middle and
 *   1.5 m under the rims — x = +11.9, −0.1 and −11.8 — up and outboard to
 *   an elbow 4.6 m astern of the middle and 4.6 m above the rims, 6.8 m
 *   outboard of the plate's half-beam at its lip, at (+7.8, ±20.6),
 *   (−4.2, ±21.4) and (−15.9, ±20.2); the elbow, `_elbow`, a black orb
 *   of 1.4 m radius; and the claw, `_claw`, pale: one five-sided run from
 *   the elbow forward, down and inboard to a point 4.6 m ahead of the
 *   plate's middle and 2.6 m under the rims, 1.8 m outboard of the widest
 *   the shell is at that station, on radii of 1.2, 0.95 and 0.05 m. No
 *   claw touches the shell (`contacts.mjs`).
 * - **A keel**, `keel`: a black nine-sided spar 50 m long from x = +27 to
 *   −23, under the head and the four plates, 4.0 m across from above and
 *   5.1 m deep at its fore end, its underside at −7.8 and its back at
 *   −2.6 forward and −3.4 aft, inside the plates' bellies all along.
 * - **Eight dorsal spines**, `dorsal_spine_0..7`, black and five-sided,
 *   numbered from the bow: one on the head and one on each plate and tail
 *   segment astern of it, at x = +22.4, +15.2, −0.4, −8.4 and −22.6 on
 *   the head and the four plates, and on the tail 0.4 m ahead of the
 *   first segment's middle and 0.9 m astern of the other two's. A spine
 *   leans aft, so one abreast of a light, or up to 6.6 m ahead of it,
 *   can stand over that light from across the keel. Set so, each hides
 *   13 % or less of any one point of a light from the home camera's
 *   pitch, at any heading; each stood 1.4 m ahead of its plate's middle. Each is 0.12
 *   of its plate's half-beam off the keel, to port on spines 0, 2, 4 and
 *   6 and to starboard on 1, 3, 5 and 7, and leans 33° off upright, aft
 *   and to its own side. They are 6.5, 7.1, 7.4, 7.0, 6.4, 5.4, 5.0 and
 *   4.6 m long.
 * - **Ten shoulder spines**, `shoulder_spine_p_0..4` and `_s_0..4`,
 *   black: one on each shoulder of the head and the four plates, 0.36 of
 *   the plate's half-beam off the keel and 0.35 of its half-length astern
 *   of its middle, 3.4 to 3.9 m long, leaning aft and outboard. The port
 *   one stands half a metre ahead of that station, astern of its plate's
 *   port light. The starboard one stands 4.4 m ahead of it on plates 6, 5
 *   and 4, 2.7 m on the head, short of the eye, and 3.4 m on plate 3,
 *   which has no starboard light: 4.4 to 5.4 m ahead of the starboard
 *   light's middle. At 3.4 m plate 5's still took four tenths of a point
 *   of `photophore_s2` from off the port bow.
 * - **Seven marginal spines**, `rim_spine_*`, black: on plate 3, 4.4 m
 *   long, leaving the rim at x = −21.0 to port and −23.0 to starboard; on
 *   tail segment 2, 3.6 m, at −30.2 and −31.6; on tail segment 1, 3.0 m,
 *   at −35.4 and −36.4; on tail segment 0, 2.6 m, at −39.6 to port alone;
 *   raked 0.6 rad aft (`rimSpines`). Each leaves its own plate's flank
 *   ahead of that plate's drawn corner and clear of the corner before it.
 * - **The telson fan**, `telson_0..2`, violet: three five-sided blades
 *   from (−41.5, 0), 0.2 m above the rims, pressed to 0.3 of their height
 *   (`tailFan`). The middle one, `telson_1`, runs 6.0 m dead astern to the
 *   stern point and is 4.7 m across as cut; `telson_0` to port and
 *   `telson_2` to starboard are 10.4 m long at 1.0 rad (57°) off dead
 *   astern, their points at (−47.2, ±8.8), 17.6 m apart. The blades'
 *   roots lie inside tail segment 0.
 * - **Twelve photophores**, below.
 *
 * WHAT IS ROOTED IN WHAT. The whole root end of each striker's arm, of
 * each limb's arm and of the rostrum is inside the shell, measured as 400
 * points over its cap (`lappedShell` `inside`). The keel's back is inside
 * a plate's belly at every station tried along it. Every spine is seated
 * on the facet under it (`spineRank` `on`).
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs abyssal-submersible`
 * reads the baked map: mirror 0.94; three waists of 19, 20 and 14 %,
 * stern to bow, at x = −18.3, −7.4 and +4.8; forked reach 15 %; three
 * limbs a side standing 8.8 to 10.5 m clear; the nearest plan a hull of
 * its own navy, which the same command names live. Things the measure
 * asks of the shape, which a later edit can break without any part
 * looking wrong:
 *
 * - **A part on the keel 2.85 m thick or more (3 % of the length) is read
 *   as body.** The rostrum is 2.5 m across at its base, so the measure
 *   strips it and the keel ahead of the nose reads as open water. The
 *   strikers' clubs stand off the keel on arms 2.6 m thick, which the
 *   measure strips too, so each is a piece of its own and the map is
 *   forked ahead of the head. The flank limbs' arms are 2.7 m thick at
 *   most, so each limb is a piece beside the body and not a bulge of it.
 * - **The measure takes a lapped shell as body out to its drawn corners**,
 *   so a corner is no limb. The marginal spines and the fan's points read
 *   under 4 m, and the tail does not read as more limbs.
 * - **The head's join and the tail's are not counted.** A lapped head
 *   comes out to its lip in one curve and the plate behind it starts
 *   nearly as wide, so the first join is a notch under a tenth of the
 *   widest beam; the three counted are the carapace's own. The law asks
 *   three.
 *
 * WHAT MOVED from the orbs, and why:
 *
 * - **The stations.** An orb ran a third of its length under its
 *   neighbour; a plate runs 1.6 to 2.1 m under the lip ahead. The lips
 *   stand within 1.5 m of where the orbs' joins were, and each plate's
 *   beam and crown at its lip are its orb's.
 * - **The underside.** An orb was as deep under the axis as it was tall
 *   over it, 15.6 m through at plate 5. A plate's rims lie on y = 0 and
 *   its belly is 0.95 of its crown, 15.0 m through there. So the keel is
 *   0.8 m higher, at −5.2, and every hip is 2.4 m inside the flank where
 *   it was 1.0: at 1.0 a tenth of each root end stood in open water.
 * - **The rostrum** is 1 m longer aft, its base where the prow is thick
 *   enough to hold all of it: a prow's point is thinner than an orb's end.
 * - **The eyes** stand 1.4 and 1.7 m further aft and 1.2 to 1.4 m nearer
 *   the keel, on the prow's shoulders: where they were is now the rim.
 * - **The limbs** hang from the same plates. A hip is 0.5 m astern of its
 *   plate's middle as it was, and the plates' middles moved 0.1 to 0.6 m.
 *   An elbow is 2 m further aft, which holds the nearest plan in this
 *   navy: with every hull of it in lapped plates, this one lay nearest
 *   the Consortium's Thurible.
 * - **Ten shoulder spines are new**, and the marginal spines are seven
 *   for five. A lapped plate is one broad panel where an orb and its lip
 *   were two, and without them the hull's unlit panels read a median edge
 *   of 3.6 m, past the navy's 1 to 3 m; step 1 had left it at 3.45. With
 *   them they read 2.74 m over 80. The marginal spines moved to stations
 *   clear of the drawn corners, which they are not: a corner is 1.1 to
 *   2.3 m of plate on the tail and a spine 2.6 to 4.4 m of spike.
 * - **The lights**, below.
 *
 * THE LIGHT. Twelve photophores and nothing else, 30.5 m² facing up by
 * the export's light audit, none hidden from above and none floating.
 *
 * "Dim red photophores": twelve marks of `biolight_crimson` at 2.2, each
 * a rank of three points 0.92 m square and 1.44 m apart (`pointRank`),
 * each rank on the skin of one plate, clear of its lip and of the lip
 * ahead (`photophores` on a lapped shell refuses any other). Ten are
 * flank marks at 0.62 of their plate's half-beam at their stations: six
 * to port at x = +24.5, +13.5, +2.0, −10.0, −21.5 and −30.2, on the head,
 * plates 6, 5, 4 and 3 and tail segment 2; four to starboard at +20.4,
 * +9.0, −2.5 and −14.6, on the head and plates 6, 5 and 4. Every
 * starboard mark stands between two port stations, 4.1 m or more from
 * each, and the starboard side has none astern of −14.6, where the port
 * has two. `photophore_head` is at (+28.4, −1.2) on the prow and
 * `photophore_tail` at (−35.3, +2.4) on tail segment 1, its rank lying
 * athwart because that segment is short: one either side of the keel.
 * `photophores` refuses a mirrored pair and, at `apart: 4`, any two marks
 * on opposite sides within 4 m of each other along the hull.
 *
 * Eleven of the twelve moved, by 3.5 m at most, and the twelfth turned:
 * `photophore_head` stands where it did, and its rank runs fore and aft
 * along the prow where it ran athwart. For the rest, a station that was
 * the middle of an orb is the neck of a plate, and `photophore_tail` went
 * 0.6 m outboard, clear of the spine beside it. The light that shows from
 * above is 98.9 % of what the orbs showed
 * (docs/screenshots/issue-2248/step-1/held.mjs). The bow beam starts at
 * `photophore_head` and the mast beam at `photophore_s1`, on plate 6,
 * which stands within a metre of the hull's highest light; `_p1` did on
 * the orbs and does not now (packages/frontend/src/game/hullLampSeats.ts).
 *
 * SIG 22 is the glow table's dim band, and the bake is calibrated to it
 * (tools/hull-maps/models.mjs `sig: 22`, E = 2.17): raw E 12.34, gain
 * ×0.175, calibrated E 2.16.
 *
 * THE SIDES. Port is −z (kit.mjs `bothSides`, #642): `striker_p`, the
 * crusher, `limb_p0..2`, `eye_p`, `shoulder_spine_p_*`, `rim_spine_p*`
 * and `photophore_p0..5` are at −z, and `telson_0` is the port blade. The
 * barb's tip is at +z, to starboard.
 *
 * FACETS (#919). Cut by the navy's rule, 2 m a facet, odd, five to
 * fifteen (`directorate.cut`). The shell is no ring the measure reads:
 * the head and the four plates are fifteen facets from rim to rim, and
 * the tail segments eleven, nine and seven, where the rule's share for a
 * half turn is seven (Block 2c records the exception). The keel is
 * nine-sided; the starboard forearm seven-sided and its wrist seven by
 * four, the crusher's eleven-sided and eleven by five; every other round
 * part five-sided — rostrum, barb, arms, spines — or five by three, the
 * elbows and the eyes. `node tools/hull-models/facets.mjs directorate
 * --parts` names no ring of this hull.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 95;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The body, stern first, as `lappedShell` takes a plate: `[its middle, its
 * half-length, its crown's height at the lip, its half-beam there]`. Three
 * tail segments growing toward the bow, then the four plates of the
 * pressure carapace and the head, plate 7.
 */
const SEGMENTS = [
  [-39.2, 3.0, 3.2, 5.4, { early: 0.7 }],
  [-34.6, 3.2, 3.9, 6.6],
  [-29.5, 3.7, 4.6, 8.0],
  [-21.9, 5.7, 6.0, 11.4],
  [-11.3, 6.7, 7.2, 13.4],
  [0.4, 7.0, 7.8, 14.6],
  [12.4, 7.0, 7.4, 13.8],
  [24.7, 7.4, 6.2, 11.6],
];
const HEAD = SEGMENTS.length - 1;
/** The first carapace plate; the three before it are the tail. */
const TAIL = 3;

const SHELL = directorate.lappedShell({ segments: SEGMENTS, belly: 0.95, cut });
/** The shell's height over a plan point, and the half-beam of the plate that shows on the keel there. */
const { crown, rim, flank } = SHELL;

const { violet, black, horn } = directorate.hullSkins();
const LIGHT = directorate.pointRank({
  size: 1.6,
  strength: 2.2,
  shell: SHELL,
  across: ['photophore_tail'],
});
const photophore = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_abyssal_submersible';

// Eight lapped plates, violet and black turn about from the stern, each
// trailing a pale lip over the plate astern.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);

// The rostrum: its point the bow, its base inside the head.
const ROSTRUM = { r: 1.4, length: 17.5 };
directorate.rostrum(root, black, { tip: BOW, ...ROSTRUM, cut });

// The barb: one hook off the rostrum's starboard edge, raked aft, its root inside the rostrum.
const BARB = { x: 41, length: 6.4, r: 0.42 };
directorate.spineRank(root, {
  name: 'rostrum',
  spines: [['barb', black, BARB.r, BARB.length, [BARB.x, 0, 0], [-0.72, 0.04, 0.69]]],
});

// The strikers: the foremost pair of manipulators, carried ahead of the head
// and alike to the elbow. From the elbow on the port one is the crusher, with
// the larger club and the larger claw.
const STRIKER = {
  hip: { x: 27.5, y: -1.2, sink: 2.4 },
  elbow: [34.5, 1.2, 13.6],
  r: { arm: [1.3, 1.2], elbow: 1.4 },
  p: {
    wrist: [43.0, 0.8, 12.4],
    tip: [33.4, -1.2, 5.6],
    r: { forearm: [1.3, 3.6], wrist: 3.5 },
    claw: { r: [2.7, 2.2, 0.05], bow: 2.0, at: 0.45 },
  },
  s: {
    wrist: [44.4, 0.8, 12.4],
    tip: [35.6, -1.2, 7.4],
    r: { forearm: [1.3, 2.1], wrist: 2.0 },
    claw: { r: [1.5, 1.15, 0.05], bow: 1.0, at: 0.45 },
  },
};
for (const side of ['p', 's']) {
  const hand = STRIKER[side];
  directorate.manipulator(root, { arm: black, joint: black, claw: horn }, {
    side,
    name: `striker_${side}`,
    hip: [STRIKER.hip.x, STRIKER.hip.y, flank(STRIKER.hip.x, STRIKER.hip.y) - STRIKER.hip.sink],
    elbow: STRIKER.elbow,
    wrist: hand.wrist,
    tip: hand.tip,
    r: { ...STRIKER.r, ...hand.r },
    claw: hand.claw,
    cut,
  });
}

/** The shoulder spines: their share of the plate's half-beam, and how far aft of its middle, of its half-length. */
const SHOULDER = { at: 0.36, aft: 0.35 };

// The manipulator rank: three a side, a pair on each of plates 6, 5 and 4.
const LIMB = {
  hip: { dx: -0.5, y: -1.5, sink: 2.4 },
  elbow: { dx: -4.6, y: 4.6, out: 6.8 },
  tip: { dx: 4.6, y: -2.6, clear: 1.8 },
  r: { arm: [1.35, 1.2], elbow: 1.4 },
  claw: { r: [1.2, 0.95, 0.05], bow: 0.9, at: 0.45 },
};
[HEAD - 1, HEAD - 2, HEAD - 3].forEach((i, k) => {
  const x = SEGMENTS[i][0];
  const hx = x + LIMB.hip.dx;
  const tx = x + LIMB.tip.dx;
  for (const side of ['p', 's'])
    directorate.manipulator(root, { arm: black, joint: black, claw: horn }, {
      side,
      name: `limb_${side}${k}`,
      hip: [hx, LIMB.hip.y, flank(hx, LIMB.hip.y) - LIMB.hip.sink],
      elbow: [x + LIMB.elbow.dx, LIMB.elbow.y, SEGMENTS[i][3] + LIMB.elbow.out],
      tip: [tx, LIMB.tip.y, SHELL.half(tx) + LIMB.tip.clear],
      r: LIMB.r,
      claw: LIMB.claw,
      cut,
    });
});

// Two eyes on the head's shoulders, the starboard one the larger.
directorate.eyes(root, horn, {
  cut,
  eyes: [
    ['eye_p', 1.1, { at: [28.2, crown(28.2, -4) - 0.2, -4] }],
    ['eye_s', 1.4, { at: [27.1, crown(27.1, 5) - 0.2, 5] }],
  ],
});

// The keel: a spar under the carapace.
directorate.keel(root, black, { x: 2, y: -5.2, radii: [2.6, 1.8], length: 50, cut });

// A spine on the crest of every plate and tail segment, numbered from the
// bow, leaning aft and to port and starboard by turns. A spine leans aft, so
// one abreast of a light, or up to 6.6 m ahead of it, can stand over that
// light from across the keel. So on the head and the four plates each stands
// at its own station, and on the tail 0.9 m astern of its segment's middle,
// but the first of the three, 0.4 m ahead of it, off `photophore_tail`.
const CREST = [22.4, 15.2, -0.4, -8.4, -22.6];
directorate.spineRank(root, {
  name: 'dorsal_spine',
  on: SHELL.rest,
  spines: [7, 6, 5, 4, 3, 2, 1, 0].map((i, k) => {
    const [x, , , sz] = SEGMENTS[i];
    const side = k % 2 ? 1 : -1;
    const z = side * 0.12 * sz;
    const sx = i >= TAIL ? CREST[k] : x + (k === 5 ? 0.4 : -0.9);
    const length = 3 + 0.3 * sz;
    return [k, black, 0.5 + 0.04 * sz, length, [sx, crown(sx, z), z], [-0.5, 0.84, 0.2 * side]];
  }),
});

// A shorter spine on each shoulder of the head and the four carapace plates,
// leaning aft and out. The port one stands half a metre ahead of the plate's
// own station; the starboard one 4.4 m ahead of it on plates 6, 5 and 4,
// 2.7 m on the head, short of the eye, and 3.4 m on plate 3, which has no
// starboard light. That is 4.4 m or more ahead of the plate's starboard
// light: nearer, it leaned over the light and hid part of a point from port.
for (const [side, sgn, lead] of [['p', -1, () => 0.5], ['s', 1, (i) => (i === HEAD ? 2.7 : i === TAIL ? 3.4 : 4.4)]])
  directorate.spineRank(root, {
    name: `shoulder_spine_${side}`,
    on: SHELL.rest,
    spines: [7, 6, 5, 4, 3].map((i, k) => {
      const [x, sx, , sz] = SEGMENTS[i];
      const z = sgn * SHOULDER.at * sz;
      const at = x - SHOULDER.aft * sx + lead(i);
      return [k, black, 0.6, 1.6 + 0.16 * sz, [at, crown(at, z), z], [-0.5, 0.78, 0.38 * sgn]];
    }),
  });

// Marginal spines off the last carapace plate and the tail, where no limb
// stands, at different stations each side.
directorate.rimSpines(root, black, {
  rim: flank,
  spines: [
    { side: 'p', x: -21.0, length: 4.4 },
    { side: 's', x: -23.0, length: 4.4 },
    { side: 'p', x: -30.2, length: 3.6 },
    { side: 's', x: -31.6, length: 3.6 },
    { side: 'p', x: -35.4, length: 3.0 },
    { side: 's', x: -36.4, length: 3.0 },
    { side: 'p', x: -39.6, length: 2.6 },
  ],
  r: 0.8,
  rake: 0.6,
  cant: 1.05,
  sink: 0.7,
});

// The telson: three blades fanned from the last segment, the middle one's point the stern.
const FAN = -41.5;
directorate.tailFan(root, {
  at: [FAN, 0.2],
  blades: [
    { bearing: -1.0, length: 10.4, r: 3.2, skin: violet },
    { bearing: 0, length: FAN - STERN, r: 2.6, skin: violet },
    { bearing: 1.0, length: 10.4, r: 3.2, skin: violet },
  ],
});

// "Dim red photophores": twelve, six to port, four to starboard, one on the
// head and one on the tail, each a rank of three points (`pointRank`).
const at = (name, x, side, share = 0.62) => [name, x, 12, (side === 'p' ? -1 : 1) * share * rim(x)];
directorate.photophores(root, photophore, {
  spots: [
    at('photophore_p0', 24.5, 'p'),
    at('photophore_p1', 13.5, 'p'),
    at('photophore_p2', 2, 'p'),
    at('photophore_p3', -10, 'p'),
    at('photophore_p4', -21.5, 'p'),
    at('photophore_p5', -30.2, 'p'),
    at('photophore_s0', 20.4, 's'),
    at('photophore_s1', 9, 's'),
    at('photophore_s2', -2.5, 's'),
    at('photophore_s3', -14.6, 's'),
    ['photophore_head', 28.4, 12, -1.2],
    ['photophore_tail', -35.3, 12, 2.4],
  ],
  points: LIGHT,
  rest: SHELL.rest,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'abyssal-submersible-directorate.glb');
