/**
 * The Verger, the Commune's — 100 m (docs/units.md, "The transports"; the
 * Verger block of docs/asset-prompts-3d.md Block 3, which pairs the kind
 * with the Directorate and, on the Chorister's rule, let each navy field
 * it in its own shape language, read with the Pelagia FACTION block and
 * docs/factions.md "Silhouette law"; #1438). Since #1582 only the
 * Directorate builds the kind and nothing loads this variant
 * (docs/models-plan.md §3.4); the law's measure still reads its map.
 *
 * The block is quoted below as it stood when this file was rebuilt. #2027
 * has since redrawn it, and the Directorate's model, to that navy's own
 * rule — antennae, waists between the bay plates and a limb rank — and
 * this variant keeps the plan it was given; `5b8176ab6` has both as they
 * were.
 *
 * "The cohort's way down, 100 m — four berths of hull taken below the Shelf
 * line at PR-3 (SIG 14 idle, 26 cruise, 38 with a full hold; no weapon; 800
 * hull). A deep-pressure hull, ribbed and domed like the Precentor's, with
 * four cohort bays set into its belly behind pressure hatches low on the
 * flanks, a listening dome forward, ballast tanks flanking a heavy keel,
 * and a single ducted drive. Lit low and cold at the hatch rims and at a
 * boss on the dome's crown; the doors behind the rims stay dark until the
 * bays are occupied, when they glow through their hatches." — said the
 * Commune's way: "in plan, one smooth body … a few large fins or leaves
 * trailing aft with open water between them and the body; no bristled
 * edge; symmetric as a fish is, paired fins at one station with one of
 * the pair the larger."
 *
 * Accent: the starboard trim vane, `trim_vane_s` — the larger of the pair.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). The hull #1438 built
 * was a pod with the four bays swelling out of its flanks as lobes and
 * three vanes, none a pair: the law's measure read its mirror at 0.77
 * under a band of 0.85, two body waists, and its nearest plan another
 * navy's. The block has not moved; every number below is a shape decision
 * (there is no approved binary), and "WHAT THE BLOCK DID NOT SAY" lists
 * them. Metre-true at 100 m along +X, the hull axis at y = 0: the body's
 * point is on the bow at +50 and the siphon's lip on the stern at −50,
 * 50.9 m across the vanes' margins and 22.7 m from the keel to the
 * amidships ring's crest. 32 parts, 7,370 triangles, six finishes:
 * `chitin_hull`, `growth_ridge`, `algae_membrane`, `bio_vein`,
 * `bio_vein_unlit` and `bio_light`.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over the back by a ray down onto the body; a
 * leaf's run and widths in plan, square to the line from its root to its
 * tip; a beam at a station by rays across the hull at every 5 cm of
 * height; a slope of the tail's line from the pod's and the duct's own
 * vertices on the beam and on the crown, station to station.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the pressure pod**: a lathe pressed to 0.7 of its beam
 *   in height, on the hull's outer line, which is sixteen knots faired
 *   on a monotone cubic from the siphon's lip to the bow
 *   (`fairedProfile`). The pod has that line from its point at +50 aft
 *   to x = −38 and there goes under the siphon's duct, closing at −44
 *   inside it (`siphonTail`): 94 m, closed at both ends, 26.6 m across
 *   and 18.6 m deep where it is fullest at x = +8.
 * - **"Ribbed": five growth rings** round it at x = +44, +37.5, +8, −26
 *   and −35: ridges let 0.03 to 0.29 m inside the skin at the beam, so
 *   the outline from above is the body's own, and pressed less than the
 *   body so they stand 0.21, 0.32, 0.81, 0.42 and 0.23 m over the back
 *   and 0.22, 0.36, 0.81, 0.41 and 0.25 m under the keel (`growthRings`).
 *   The one at the bow stood 0.10 m until #2280, when in bone what came
 *   through the skin read as scratches.
 * - **"Domed": the listening dome forward**, `listening_dome`, a membrane
 *   lobe 12 m long and 10.8 m across sunk in the crown at x = +28, 0.9 m
 *   to starboard of the keel line, its pole 2.53 m over the back under
 *   it (9.40 against 6.87); a growth ring round it 2.2 m aft of its
 *   centre, and `dome_boss`, a lit bud 2.1 m across on its pole
 *   (`sensoryDome`).
 * - **The four hatches low on the flanks**, alternating from starboard
 *   aft, s p s p, at x = −6.9, +1.4, +14.5 and +22.9 (`bayHatches`): each
 *   a sphincter — a muscle ring of ridge 6.5 to 7.2 m across its crown,
 *   swelling out of the skin and rounding over to its lip, a solid with
 *   a bore 6 cm inside its face from lip to foot (#2193); a lit rim on
 *   the crown; and inside the lip the valve, shut: a dark membrane drawn
 *   0.6 to 1.0 m in to a crease and back out to a knot on its axis, its
 *   edge buried in the rim — its centre 3.5 to 3.7 m under the axis on a
 *   hull 9.3 m from axis to belly. The bays behind them are inside the
 *   pod and are not built. From above each hatch stands past the body's
 *   outline, by 1.95, 2.17, 2.00 and 2.00 m where it stands furthest:
 *   four small lumps, two a side, no two at one station.
 * - **The heavy keel**, a ridge spindle 64 m long from x = −33 to +31 and
 *   3 m across, following the belly and 3.3 m under it at the deepest
 *   (`grownKeel`), and **the two ballast bladders** either side of it:
 *   chitin orbs, the starboard one 26 m long from x = −20 to +6 and the
 *   port 23 m from −10.5 to +12.5 (`ballastBladders`). All three are
 *   inside the outline.
 * - **One pair of trim vanes at one station**, x = −14, abaft the bays
 *   (`finPair`, `leafFin`): each a paddle leaf on a narrow stalk, rooted
 *   1.2 m under the axis with its root corners 0.32 m and more inside the
 *   flank, dipped 0.06 rad, trailing aft. The starboard leaf runs 23.1 m
 *   from root to tip, 13.2 m across its blade and 2.3 m across its stalk,
 *   to x = −33.5 and 26.3 m off the keel; the port one is the same leaf
 *   at 0.9 of it — 20.8 m, 11.9 m and 2.1 m, to x = −31.6 and 24.6 m off
 *   the keel. Each is a pale plate with a veined leaf let into its top
 *   face (#2280).
 * - **The single ducted drive, a siphon**: the pod's own tail drawn on to
 *   a mouth, on one curve. `siphon_duct` is a hollow lathe of chitin 15 m
 *   long, pressed to the pod's own 0.7 and cut on its sixteen facets. It
 *   has the hull's outer line from x = −38 to the lip, 12 m, where the
 *   pod has it forward of that: the two share the ring of sixteen
 *   vertices at −38, and each goes under the other from it, 5 cm at the
 *   first station and 20 cm at the second, the duct forward to its root
 *   at −35. So nothing leaves the pod at an angle. Along the beam the
 *   line's slope falls from 0.34 m a metre at x = −26 to 0.12 at −47,
 *   never by more than 0.021 from one metre to the next (1.2°), and
 *   across the joint from 0.202 in the metre ahead of it to 0.190 in the
 *   metre abaft and 0.179 in the next; along the crown it falls from 0.24
 *   to 0.08, by 0.015 at most, and across the joint from 0.142 to 0.133
 *   and then 0.126. The line is one curve and so is the light on it. A
 *   lathe averages a ring's normals over the two bands that meet on it,
 *   and on the shared ring each part's second band was its own run under
 *   the other's skin, so on the beam the pod's leaned 12.5° aft and the
 *   duct's 9.7°, and a faint shading line showed at −38 from abeam (#2028
 *   review). `siphonDrive` now writes that ring's normals in both parts
 *   from the skin's own slope through the stations either side of it:
 *   11.1° aft on the beam and 7.8° on the crown, the same in both, read
 *   off the built file's two parts in the world frame; no vertex moved,
 *   and the maps bake as they did
 *   (docs/screenshots/issue-2028/verger-seam-before-after.png). The beam
 *   falls at every station read: 13.2 m at x = −30, 10.0 m at −36, 9.1 m
 *   at −38, 7.7 m at −42, 6.6 m at −46, 6.1 m at −48 and 5.8 m at −49.2,
 *   each metre from −27 to −48 and each 0.2 m from there aft, where the
 *   lip rolls over to 4.8 m across on the stern. `siphon_valve` is the
 *   mouth held shut, in the duct's own chitin: 4.9 m across and 3.3 m
 *   tall with its rim in the duct's wall 1.1 m inside the lip, drawn
 *   1.5 m forward to a crease and back to a knot on the axis, closed
 *   there (`siphonDrive`). Nothing in the bore is flat, and nothing
 *   astern is membrane. No ring round the mouth: "WHAT THE BLOCK DID NOT
 *   SAY" gives why.
 * - **Seven lights**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs verger-pelagia` read the
 * baked map on 3 December 2026: mirror 0.91; no waist; no forked reach;
 * one part a side standing 4 m clear, 15.8 m to port and 17.7 m to
 * starboard; nearest plan the Commune's Drifter, its nearest kin, under
 * the 0.85 at which two kinds read as one; the nearest of another navy's
 * was the Directorate's Abyssal Submersible. (Read again on 4 December
 * 2026: the Drifter still nearest, the Commune's Chorister second since
 * #2028 rebuilt it, and the nearest of another navy's the Directorate's
 * Chorister since #2027 redrew the Submersible. Read again on 8 December
 * 2026: the nearest of another navy's is the Consortium's Thurible, since
 * #2029 redrew that navy's line hulls.) The command reads the
 * nearest plan live. What the
 * measure asks of the shape is in pelagia.mjs, over the builders: a stalk
 * under 3 m here (3 % of the length). The measure reads waists over the
 * middle 70 % of the length only, so its "no waist" says nothing of the
 * siphon: the beams above are what says the tail has none.
 *
 * The Drifter is this skeleton at another beam, and hulls/drifter.mjs
 * says what a player points at to tell them apart: the beam, 0.27 of the
 * length here and 0.23 there; the vanes, paddles 1.75 times as long as
 * they are wide here and slim leaves two and a half times there; the
 * stern, a tail drawn down to a mouth 4.8 m across here and a crescent
 * fluke 12.5 m across there; and the dome and the four hatch rings here
 * against two valved bays on the back there.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **"Set into its belly" is inside the pod.** The four bays were lobes
 *   swelling out of the flanks, and four lobes are a bristled edge and
 *   two waists. They are holds inside one smooth body now, and what
 *   shows of each is its hatch on the flank. The hatches open low on the
 *   flanks and not the underside, because the chart bakes straight down
 *   and the conn view looks down at 55° (hulls/verger.mjs); the rim is
 *   the lit part, a ring having a face at every angle.
 * - **The hatches sit forward of the vanes**, all four between x = −10.7
 *   and +26.5, so no stalk crosses a rim: the after hatch's rim ends
 *   2.3 m forward of the starboard vane's root.
 * - **No fluke: "a single ducted drive" is the siphon** (#1438). The
 *   family this hull was redrawn in closes a tail with a fluke where its
 *   block allows one; this block names a duct, and a siphon is the duct
 *   a swimming thing grows. It is the tail itself, drawn on and open at
 *   the end, and not a bell on a neck: the first cut under #2028 flared
 *   to a lip 11.25 m across abaft a neck of 8.75 m, a notch 22 % deep,
 *   which the law calls a segment join wherever along the length it
 *   falls, and closed its bore with a straight nozzle and a flat cap.
 *   Dark: nothing astern is lit.
 * - **No ring round the mouth, and the valve is the muscle.** #1438
 *   girdled the siphon with `siphon_ring`. On a tail that narrows all the
 *   way a ring cannot be both things asked of it: one that stands proud
 *   of the duct all the way round is wider than the tail just ahead of
 *   it, a pinch in the plan; one let in at the beam and proud of the back
 *   and keel alone, as the pod's five are, was two crescents on a duct
 *   this small, one over the crown and one under the keel with nothing
 *   round the beam. So it went. What says "muscle" at the mouth is the
 *   valve's pucker, and it is dark. #1438 had it in `algae_membrane`,
 *   then the navy's palest cladding, the brightest value at the hull's
 *   end from low astern and the lens this script took off the hatch
 *   doors. #2028 put it in `growth_ridge`, and #2280 in chitin, since the
 *   ridge is the pale now.
 * - **The dome is a membrane lobe with a lit bud** (#1438), off the keel
 *   line 0.9 m to starboard: the navy grows nothing on the line. Its
 *   light is the boss on its crown and never the dome.
 * - **The hatch door is a shut valve of `bio_vein_unlit`** (#1438): the
 *   rim is the vein family, so the door behind it wears that family's
 *   unlit finish (docs/models-plan.md §3.2 rule 2). It is the siphon's
 *   valve at a hatch's size (pelagia.mjs `puckerProfile`), where it was
 *   a lens bulging out of the ring, which read as a porthole's glass. No
 *   hole from any bearing.
 * - **No two hatches alike.** `bayHatches` refuses a second hatch of one
 *   size as it refuses a mirrored pair, so each carries its own crown,
 *   lip, rim and door.
 * - **One pair of vanes, and paddles.** Three vanes, none a pair, became
 *   the law's pair at one station, starboard the larger by a ninth, the
 *   smaller drawn inside the larger's mirror image (`finPair`). Short and
 *   broad, for a hull that is all hold: under twice as long as wide,
 *   where the Drifter's are slim.
 * - **The amidships ring is at the beam, x = +8**: the one station where
 *   a ring girdles the pod between the hatches, 1.7 m clear of the port
 *   rim aft of it and 1.9 m of the starboard rim forward. It crosses the
 *   keel and the port bladder, which it girdles.
 * - **Two marks, bow and dorsal** (#1438): `nav_bow` on the crown at
 *   x = +41, between the two bow rings and clear of both, and
 *   `nav_dorsal` at x = −14, 1.2 m to port, well forward of the drive
 *   the block keeps dark. Each is a bud of 0.5 m seated on the back with
 *   its centre a quarter-metre over the skin (`lightBuds` `on`), as the
 *   Drifter's mark is, where they were boxes.
 * - **The light burns rims and boss level, marks under them** (#1438).
 *   The conn view keeps each lamp's own luminance (rosterModels.ts
 *   `recolor`): `bio_vein` at 1 is 0.33 of white, `bio_light` at 1 is
 *   0.62. So the rims burn at the vein's 1, the boss at 0.55 of
 *   `bio_light`, level with a rim a pixel at a time, and the marks at
 *   0.35: the block names the rims and the boss in one clause and the
 *   marks not at all.
 * - **What went.** The four lobes, `cargo_lobe_s0`, `_p1`, `_s2` and
 *   `_p3`; the dorsal vane, `trim_vane_dorsal`, and the two flank vanes'
 *   places and shapes; `siphon_funnel` and `siphon_pucker`, which
 *   `siphon_valve` replaces; and `siphon_ring`.
 * - **What moved, declared.** The pod is 26.6 m across where it was
 *   23.2 m, wider by 15 %, at the same 18.6 m of depth: it is pressed to
 *   0.7 of its beam where it was 0.8 because the beam grew, not because
 *   the depth fell. The beam is where the four holds went when they
 *   left the outline. The amidships ring is at x = +8 where it was at
 *   +4. The hatches moved forward with the holds, by 12, 9, 6 and 2 m
 *   from the after one: their rims are centred at x = −6.9, +1.4, +14.6
 *   and +22.9 where they were at −18.9, −7.6, +8.6 and +20.9. The siphon
 *   is 15 m long where it was 13.5 m and its lip 4.8 m across where it
 *   was 11.2 m.
 * - **What it cost, declared.** 32 parts where there were 37, the four
 *   lobes, the dorsal vane, the nozzle's pucker and the siphon's ring out
 *   and the two midribs in, and 6,672 triangles where there were 4,414 (32
 *   and 7,370 now: a leaf in each vane in its midrib's place, and a bore
 *   in each hatch ring, 580 triangles over the four, #2193; five pixels
 *   of the albedo, finish and height maps and two of the emissive move
 *   with the bores). The seven
 *   lamps keep their names; the rims moved with their hatches, and
 *   `nav_bow` is 3 m aft of where it was, at x = +41 for +44. The kind has
 *   no generated outline of this navy's. The baked map is 400 by 204 px
 *   where it was 400 by 138, and the plan 2,134 m² where it was 1,842 m².
 *   With the tail faired (the third cut), it is 1.1 m wider at x = −37 than
 *   the second cut's and wider from −31 to −48, `growth_ring_0` rides it at
 *   10.0 m across where it was 9.5 m, and the keel's aft point is 0.05 m
 *   higher. The model is 22.7 m from keel to top where it was 22.4 m, and
 *   the mean of the rim wash term, 0.55 (1 − h)³, is 0.023 where it was
 *   0.018. 0.20 of the plan is brighter than a linear luminance of 0.1 on
 *   the baked albedo since #2280, where it was 0.18 and 0.05 before that:
 *   the rings, the paddles' rims and midribs, and the lips of the growth
 *   zones.
 *
 * THE LIGHT. SIG 14 is the glow table's first band, and the block's "lit
 * low and cold at the hatch rims and at a boss on the dome's crown". The
 * audit reads seven lit parts and 19.0 m² facing up — the four rims 3.13
 * to 4.56 m² (14.9 together), the boss 3.19 and the two marks 0.50 and
 * 0.44 — and names none hidden or floating. The bake at E(14) = 1.22
 * reads a raw E of 6.04 and applies ×0.202, 12.9 times the ×1/64 floor.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs verger-pelagia`): 36
 * pairs meet, every one a mount — 21 parts on the body, the duct among
 * them, on the ring the two share; the after ring round the siphon's
 * root, under the skin; the ring at −26 and the amidships ring across the
 * keel, and the amidships ring across the port bladder; each hatch's rim
 * on its ring and its door in its rim; the dome's ring and boss on the
 * dome; the siphon's valve in the duct; each vane's leaf on its plate.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `trim_vane_p`,
 * `hatch_p1_*`, `hatch_p3_*` and `ballast_bladder_p` are at −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 100;
const BOW = L / 2;
const STERN = -L / 2;

/**
 * How the lamps burn against each other (the header): the rims at the
 * vein's full 1, the boss at 0.55 of the brighter `bio_light` so it matches
 * them a pixel at a time, and the marks under both at 0.35.
 */
const RIM = 1;
const BOSS = 0.55;
const MARK = 0.35;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const vein = pelagia.ink.bioVein(RIM);
const unlit = pelagia.ink.bioVeinUnlit();
const boss = pelagia.ink.bioLight(BOSS);
const mark = pelagia.ink.bioLight(MARK);

const root = new THREE.Group();
root.name = 'pelagia_verger';

/**
 * The hull's outer line, `[x, r]` stern first, from the siphon's lip to the
 * bow: a plump pod, fullest a little forward of amidships — a pressure hull
 * is round, and a hold is where the weight is — drawn to a point at the bow
 * and, astern, eased into the siphon on one curve. Its slope falls at every
 * knot from the tail's root at −30 to the lip (0.29, 0.22, 0.18, 0.14 and
 * 0.12 m a metre), so no station is a shoulder. The pod has this line
 * forward of `JOIN` and the siphon's duct has it abaft (pelagia.mjs
 * `siphonTail`, `siphonDrive`).
 */
const SQUASH = 0.7;
const LIP = -49.2;
const JOIN = -38;
const SKIN = pelagia.fairedProfile([
  [LIP, 2.9],
  [-46, 3.29],
  [-42, 3.86],
  [JOIN, 4.56],
  [-34, 5.45],
  [-30, 6.6],
  [-22, 9.2],
  [-12, 11.6],
  [-2, 12.9],
  [8, 13.3],
  [18, 12.4],
  [28, 10.0],
  [36, 7.0],
  [42, 4.2],
  [47, 1.7],
  [BOW, 0],
]);
/** The pod's own profile: the skin from `JOIN` forward, let under the duct and closed abaft it. */
const PROFILE = pelagia.siphonTail(SKIN, { join: JOIN, close: -44 });
const rAt = (x) => pelagia.radiusAt(SKIN, x);
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The back's height at `(x, z)`, on the body's facets as cut. */
const backAt = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);
/** The belly's depth at `x`, the ideal section's. */
const bellyAt = (x) => -rAt(x) * SQUASH;
/** The flank's reach off the keel at `x`, `y` under the axis: the ideal section's. */
const flankAt = (x, y) => rAt(x) * Math.sqrt(1 - (y / (rAt(x) * SQUASH)) ** 2);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// "Ribbed": five growth rings, two on the tail, one amidships and two on
// the bow, let inside the skin at the beam so the outline stays the body's
// own, and pressed a little less than it so they stand proud of the back
// and of the keel.
const RING = { tube: 0.6, inset: 0.2 };
pelagia.growthRings(root, ridge, {
  stations: [-35, -26, 8, 37.5, 44].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.1,
  stand: { least: 0.2, body: SQUASH, inset: RING.inset },
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.6 },
  cut,
});

// The four cohort bays, "set into its belly": each a hold inside the pod,
// 1.8 m under the axis, its outboard wall `BAY.in` inside the flank. None
// is built; the hatch on its wall is what shows. Alternating sides from
// starboard aft, no two the same.
const BAY = { y: -1.8, in: 0.5 };
const bay = (side, x, sgn, radii) => ({
  side,
  at: [x, BAY.y, sgn * (flankAt(x, BAY.y) - radii[2] - BAY.in)],
  radii,
});
const BAYS = [
  bay('s0', -8, 1, [10.0, 4.6, 5.2]),
  bay('p1', 3, -1, [10.5, 4.5, 5.6]),
  bay('s2', 14, 1, [9.8, 4.8, 5.1]),
  bay('p3', 24, -1, [9.4, 4.3, 5.3]),
];

// The hatches: a sphincter low on the flank over each bay.
pelagia.bayHatches(
  root,
  { ring: ridge, rim: vein, door: unlit },
  {
    bays: BAYS,
    hatches: [
      { bay: 0, dx: 1.0, dy: -1.5 },
      {
        bay: 1,
        dx: -1.5,
        dy: -1.5,
        crown: 3.65,
        lip: 2.85,
        rim: { r: 3.65, tube: 0.3 },
        door: { r: 3.55, depth: 1.0, sink: 0.4 },
      },
      {
        bay: 2,
        dx: 0.5,
        dy: -1.6,
        crown: 3.4,
        lip: 2.7,
        rim: { r: 3.4, tube: 0.26 },
        door: { r: 3.3, depth: 0.85, sink: 0.4 },
      },
      {
        bay: 3,
        dx: -1.0,
        dy: -1.4,
        crown: 3.3,
        lip: 2.6,
        rim: { r: 3.3, tube: 0.27 },
        door: { r: 3.2, depth: 0.6, sink: 0.4 },
      },
    ],
    proud: 2.0,
    sink: 1.6,
    throat: 0.4,
    swell: 0.86,
    crown: 3.5,
    lip: 2.75,
    rim: { r: 3.5, tube: 0.28 },
    door: { r: 3.4, depth: 0.95, sink: 0.4 },
    cut,
  }
);

// The listening dome forward: a sensory lobe of membrane sunk into the
// crown, a growth ring aft of its centre and clear of the boss, and on its
// pole the lit boss.
const DOME_X = 28;
pelagia.sensoryDome(
  root,
  { skin: membrane, ridge, light: boss },
  {
    at: [DOME_X, backAt(DOME_X) - 1.8, 0.9],
    radii: [6.0, 4.2, 5.4],
    ring: { dx: -2.2, crown: 5.6, shoulder: 5.0, halfWidth: 0.6 },
    boss: { r: 1.3, squash: 0.6, sink: 0.3 },
    cut,
  }
);

// The heavy keel: a ridge spindle under the belly, its back 0.8 m inside
// the skin the whole way, pointed at both ends.
pelagia.grownKeel(root, ridge, {
  stations: [
    [-33, 0, 0, bellyAt(-33) + 0.3],
    [-28, 0.6, 1.2, bellyAt(-28) - 1.2 + 0.8],
    [-20, 1.1, 1.9, bellyAt(-20) - 1.9 + 0.8],
    [-10, 1.4, 2.2, bellyAt(-10) - 2.2 + 0.8],
    [2, 1.5, 2.2, bellyAt(2) - 2.2 + 0.8],
    [14, 1.3, 2.0, bellyAt(14) - 2.0 + 0.8],
    [24, 0.9, 1.4, bellyAt(24) - 1.4 + 0.8],
    [31, 0, 0, bellyAt(31) + 0.3],
  ],
  cut,
});

// The ballast tanks: two bladders of chitin slung either side of the keel,
// half in the belly, the starboard one the longer and further aft.
pelagia.ballastBladders(root, chitin, {
  bladders: [
    { side: 's', at: [-7, bellyAt(-7) + 1.1, 3.8], radii: [13.0, 2.5, 2.2] },
    { side: 'p', at: [1, bellyAt(1) + 1.4, -4.0], radii: [11.5, 2.3, 2.2] },
  ],
  cut,
});

// The single ducted drive, a siphon: the tail drawn on to a mouth, the
// skin's own line from the joint to the lip, the lip rolled over, and the
// mouth held shut by a valve in the skin's own chitin (the header).
pelagia.siphonDrive(
  root,
  { duct: chitin, valve: chitin },
  {
    skin: SKIN,
    join: JOIN,
    root: -35,
    lip: [
      [STERN, 2.4],
      [-49.75, 2.72],
    ],
    inner: [
      [STERN, 2.1],
      [-49.6, 1.95],
      [-48.6, 2.2],
      [-46, 2.3],
      [-40, 2.9],
      [-35, 3.6],
    ],
    squash: SQUASH,
    valve: { x: -48.9, r: 2.45, depth: 1.5, knot: 0.6 },
    cut,
  }
);

// One pair of trim vanes at one station abaft the bays, each a leaf on a
// narrow stalk trailing aft, starboard the larger.
const VANE = { x: -14, y: -1.2, in: 1.0, t: 0.5, bevel: 0.2 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'trim_vane',
    larger: 's',
    ratio: 0.9,
    root: [VANE.x, VANE.y, flankAt(VANE.x, VANE.y) - VANE.in],
    tip: [-33.5, 23],
    width: 13,
    sweep: 0.2,
    stalk: { width: 2.2, length: 0.2 },
    t: VANE.t,
    bevel: VANE.bevel,
    dip: 0.06,
    cut,
  }
);

// Two navigation marks, a bow mark on the crown forward and a dorsal one
// aft of the bays, a little to port, each a bud grown from the body's own
// facet (`on`), both under the rims and the boss (the header).
pelagia.lightBuds(root, mark, {
  buds: [
    ['nav_bow', 0.5, { at: [41, backAt(41), 0], on: 'pod_body' }],
    ['nav_dorsal', 0.5, { at: [-14, backAt(-14, -1.2), -1.2], on: 'pod_body' }],
  ],
  cut,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'verger-pelagia.glb', { trim: pelagia.TRIM });
