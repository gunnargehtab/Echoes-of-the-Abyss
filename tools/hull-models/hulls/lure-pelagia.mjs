/**
 * The Lure, the Commune's — the song, 100 m (docs/units.md, "The siege
 * hulls"; the Lure block of docs/asset-prompts-3d.md Block 3, read with
 * the Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "… the song, 100 m — a PR-3 hull that sings for 60 s and doubles what
 * fauna hear from anything within 500 m of the point it sang at: … (SIG
 * 14 idle, 24 cruise, 55 singing; no weapon; HYD 60; 560 hull; 40 m/s;
 * 280 nodules and 50 Biomass). A segmented deep body, domed and jointed:
 * a slender rostrum on the keel with an antenna reaching ahead of the
 * head either side of it and open water between, the port antenna the
 * longer; two unequal eyes on the head's shoulders; three overlapping
 * tergites and a jointed abdomen of four plates drawn down toward the
 * stern, every plate lapped by the one ahead of it, a waist at every
 * join; a rank of folded walking limbs down each flank, paired across
 * the keel and standing clear of the shell, and marginal spines off the
 * abdomen's rims astern of them at different stations each side; a
 * ribbed pressure keel — with the abdomen's last plate spread into a
 * sounding fan: five chitin plates opened wide astern, two a side about
 * a telson, a file ridge down the abdomen's back with a plectrum limb
 * raised over it from the port flank, its knee standing outboard of the
 * shell, the one limb with no partner across the keel, and a resonating
 * bladder in the abdomen forward of the fan, showing through the plate
 * as a dome, a step darker than the plate at rest and paler than it only
 * lit; a spine on the crest of each plate the file does not cross,
 * leaning to port and to starboard by turns. The fan is an instrument
 * and not a weapon — nothing on it points and nothing on it fires — and
 * the plan is antennae forward and a fan astern, widest at the stern,
 * where the sound leaves it. The model is the hull with its fan spread
 * and the plectrum raised, which is the state it sings in; under way the
 * plates fold into a telson and the limb lies flat. Nearly black at
 * rest, photophores in a pattern that repeats on neither side; under way
 * a dim row along each tergite's edge; singing, sustained glow — the
 * bladder's dome lit through the shell and each plate of the fan lit
 * along its rib — …" — said the Commune's way: "In plan, one smooth
 * body, or buds with open stem between them, never a row of segments; a
 * few large fins or leaves trailing aft with open water between them and
 * the body; no bristled edge; symmetric as a fish is, paired fins at one
 * station with one of the pair the larger, and a stem's leaves
 * alternating a side at a time."
 *
 * The block is quoted whole but for three runs, each marked with an
 * ellipsis: its label, "UNIT — Lure (pair with Directorate):"; the clause
 * after "sang at:", "the Listening does not knock the wall down, it tells
 * the Drift where the wall is"; and its last, "because the song is the
 * loudest thing this hull does, and it is still a band short of a
 * cutter", which gives the reason for the singing glow. None of the three
 * draws a part. The FACTION block is quoted in its plan sentence, the
 * block's last, whole and with no elision.
 *
 * The block is written for the Directorate, whose hull it pairs with
 * (#2027 redrew it to that navy's rule), and the paragraph after it hands
 * the plan to each navy in its own shape language. The law says what the
 * Commune makes of three of its nouns (docs/factions.md "The Commune"):
 * "Where a Block 3 kind asks for segments, the Commune draws them as
 * growth rings inside a smooth outline, in value, not in the outline";
 * "Where a shared kind's plan gives limbs, as the Chorister's folded
 * walking limbs, the Commune grows them as one pair of fins"; and "No
 * rank of three or more small parts runs along a flank", which is the
 * marginal spines. Every clause of the block this file does not build as
 * written is listed under "WHAT THE BLOCK SAYS THAT THIS HULL DOES NOT
 * BUILD AS WRITTEN".
 *
 * Accent: the starboard outer fan blade, `fan_outer_s` — its tip drawn out 5.7 m aft past the port's.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). Until then this file
 * was the Directorate's plan said in grown things (#1441): seven lobes in
 * a row with a waist at every join, a rostrum cone, six folded limbs, a
 * telson plate and four paddles on spars. On main at 3a0f7921 the law's
 * measure read waists of 63 and 19 % on it, no accent, no part standing
 * clear, its nearest plan the Consortium's Lure, over the 0.85 at which
 * two kinds read as one, and its nearest Commune kin that tree's
 * Chorister. The block did not move;
 * every number below is a shape decision, and the two lists at the foot
 * name them. BUILT, and built in a state (docs/models-plan.md §3.5): the
 * fan spread, the plectrum raised. Metre-true at 100 m along +X, the
 * hull axis at y = 0: the bow is the body's own point at +50 and the
 * stern the two starboard blades' tips at −50, 64.12 m across the outer
 * blades' margins and 22.82 m from the keel's lowest ring to the highest
 * thorn's point. 39 parts, 5,278 triangles, five materials:
 * `chitin_hull`, `growth_ridge`, `algae_membrane`, `bio_vein_unlit` and
 * `bio_light`.
 *
 * Every figure here was read off the built file on 4 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; the body's beam as the plane section of `pod_body` at
 * y = 0, every 0.25 m of the length; a margin or a stretch of open water
 * by rays down through the part; a height over the back by a ray down
 * onto the body; a depth inside the skin by a ray along z from a ring's
 * vertex to the body; a leaf's run and width in plan, square to the line
 * from its root to its tip, and its stalk square to the stalk's own run;
 * an angle off the keel from that same line; a station as a share of the
 * length from the bow. A leaf's root, for its run, its width and its
 * angle, is the point at the pair's station, x = −10 or −22, as far off
 * the keel as the stalk's inboard root corner, 4.37 or 3.40 m: inside
 * the flank, and not the node's origin. The corner itself is 0.62 or
 * 0.51 m abaft that point, so the root is not on the part; from the
 * corner the four angles read 32.8, 35.0, 19.1 and 21.2°. What was not read off the built file is the 2D study's
 * figures (2D STUDY) and what this header says of main's model and of
 * the two builds before this one.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the seed**: a lathe through ten knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.8 of its beam in
 *   height, 90 m from its bow point at x = +50 to its tail point at −40
 *   and closed at both, 20.0 m across and 16.0 m deep where it is fullest
 *   at x = +8. The rostrum is its own bow, 6.4 m across at x = +42 and
 *   2.8 m at +47. Abaft the fullest it reads 17.8 m at x = −8, 13.7 m at
 *   −19, 8.0 m at −29, 5.2 m at −34 and 3.3 m at −37. The section
 *   reaches 3.0 m at x = −37.31, so the body is under 3 m across for
 *   its last 2.7 m only. No part is set on either end.
 * - **Two eyes**, `eye_s` and `eye_p`: buds of ridge at one station,
 *   x = +42.9, their centres 0.86 m off the keel either side, 0.30 of
 *   the half-beam, which is the head's crown and not its shoulders (a
 *   departure, below). Over its box the starboard one is 1.25 m along
 *   the keel and 1.32 m across it, and the port one 0.97 m along and
 *   1.02 m across; they stand 0.32 and 0.20 m over the back. Across the
 *   keel their outer edges are 1.52 and 1.37 m off it, where the body's
 *   half-beam is 2.90 m at x = +42.9: inside the outline.
 * - **Seven growth rings** round the body at x = +39, +28, +16, +4, −8,
 *   −19 and −29, which make the head, the three tergites and the
 *   abdomen's four plates. Ridges 0.9 to 1.3 m long, pressed less than
 *   the body so they stand 0.23, 0.54, 0.70, 0.72, 0.63, 0.48 and 0.23 m
 *   over the back on the crown line, z = 0, at their stations, and show
 *   over 2.4, 7.3, 10.1, 10.7, 9.4, 6.4 and 2.0 m² from above
 *   (`growthRings`). Each is inside the skin at the beam: the least any
 *   vertex within a metre of the axis's height lies inside the body along
 *   z is 0.22, 0.31, 0.36, 0.36, 0.32, 0.30 and 0.22 m, and from above
 *   the body's outline stands 0.24 to 0.45 m outside each ring's along z
 *   at every station the ring reaches. The first build of this hull let
 *   them in 0.10 m by their own stations, and a ring's tilt, 0.04 of its
 *   radius, carried its rim out through the skin; each is now let in by
 *   0.15 m and three quarters of that tilt.
 * - **Three thorns**, `back_thorn_0..2`: one on the crown of each of
 *   the three tergites, rooted at x = +33.5, +22 and +10, raked forward
 *   and curled to starboard, to port and to starboard by turns, their
 *   points 3.2, 4.3 and 4.7 m over the back under them and 0.9, 1.5 and
 *   1.3 m off the keel (`backThorns`). The head and the abdomen's four
 *   plates carry none: two of those four the file does not cross (a
 *   departure, below).
 * - **Three edge veins**, `edge_vein_1..3`: a tube of `bio_vein_unlit`
 *   0.5 m through across the back 1.1 m forward of each tergite's after
 *   ring, at x = +29.1, +17.1 and +5.1. Each runs further down the
 *   starboard shoulder than the port: 4.4 m against 3.2, 5.9 against
 *   3.6 and 6.9 against 5.1 off the keel (`sweptVein`).
 * - **The keel**, `keel` and `keel_ring_0..5`: a ridge spindle under the
 *   belly from x = +32 to −18 that follows it, 2.7 m across, its back
 *   inside the skin and its underside 2.1 to 2.3 m under the belly
 *   amidships, with six growth rings along it, the lowest at y = −10.57
 *   (`grownKeel`).
 * - **The bladder's dome**, `bladder_dome`: a leaf of `bio_vein_unlit`
 *   risen out of the first abdomen plate's back (`mantle`), forward of
 *   both pairs of blades, showing over 46 m² of it between x = −5.7 and
 *   +1.2 and 3.8 m either side of the keel, its crown 0.71 m over the
 *   chitin. `bladder_rim`, a bead of ridge 0.44 m through, runs round
 *   where it rises.
 * - **The plectrum**, `plectrum`: one hooked thorn of ridge, one part and
 *   no joint (`plectrumThorn`). It is rooted on the crown abaft the dome
 *   at x = −9.6, 1.0 m to port of the keel line and 0.8 m into the back,
 *   1.6 m through at the root and drawn to 0.16 m at its point; it rises
 *   and bends aft and across the keel line, 3.90 m over the back at its
 *   highest, x = −11.9, and comes down to a point at x = −15.76, 0.8 m to
 *   starboard, 0.66 m over the file under it, at the file's fourth tooth.
 *   Its box is x = −15.76 to −8.85, 6.9 m along the keel, and z = −1.80
 *   to +0.86: from above its nearest edge is 6.57 m inside the body's
 *   outline. Nine of its 77
 *   vertices are inside the body, its root, and it meets no other part.
 *   Nothing answers it to starboard.
 * - **The outer pair of fan blades at one station**, x = −10, 60 % of
 *   the length from the bow (`finPair`, `leafFin`): each a leaf of
 *   membrane on a stalk, rooted 1.5 m over the axis with its root
 *   corners up to 4.2 m inside the flank, dipped 0.03 rad and trailing
 *   aft, fullest at 0.72 of its run and round-shouldered there. One leaf
 *   both sides, 15.0 to 15.2 m across the blade. The port one runs
 *   41.6 m from root to tip, to x = −44.29, its margin 31.8 m off the
 *   keel. The starboard one's tip is drawn out: 47.4 m from root to tip,
 *   to x = −50.00, its margin 32.3 m off the keel. A rib of
 *   `bio_vein_unlit` 0.7 m through runs down each.
 * - **The file**, `file_ridge`: twelve teeth of ridge on a bead down the
 *   back from x = −10.5 to −28.5, 0.7 m to starboard of the keel line,
 *   each seated on the body or on the ring under it, one part
 *   (`fileRidge`).
 * - **The inner pair of fan blades at one station**, x = −22, 72 % of
 *   the length: each a leaf of membrane on a stalk, rooted 0.8 m over
 *   the axis with its root corners up to 2.7 m inside the flank, 7.4 m
 *   across the blade. The port one runs 26.8 m from root to tip, to
 *   x = −47.00 and 16.0 m off the keel at its margin; the starboard
 *   one's tip is drawn out 3 m, 29.6 m from root to tip, to x = −50.00.
 *   A rib of `bio_vein_unlit` 0.56 m through runs down each.
 * - **Four photophores**, below.
 *
 * THE FAN ASTERN. "the plan is antennae forward and a fan astern, widest
 * at the stern, where the sound leaves it". The first build of this hull
 * rooted its outer pair forward of amidships and ran its body out as a
 * tail under 3 m across for its last 14.6 m, to a point 3 m past the
 * aftermost blade's tip; its plan was widest at 73 % of the length and
 * ended in that needle, and the review refused it. This one was drawn in
 * 2D first against the review's tests (2D STUDY) and measures, built:
 *
 * - **No needle past the blades.** The body's tail point is at x = −40,
 *   90 % of the length, and the last 10 m of the hull are the blades'
 *   alone: their tips are at x = −44.29, −47.00, −50.00 and −50.00, and
 *   the plan is 63.0 m across at x = −40 and 46.1 m at −45.
 * - **Widest in the last 15 % of the length.** By rays down through every
 *   part every 0.02 m across, at stations 0.1 m apart, the plan's extent
 *   from its port edge to its starboard is greatest at x = −37.0, 63.9 m
 *   and 87.0 % of the length from the bow, and within 0.5 m of that from
 *   84.1 to 89.0 %. It reads 44.0 m at x = −23, 59.9 m at −30 and 63.8 m
 *   at −35, and astern of the widest 45.2 m at x = −46 and 17.9 m at −49.
 *   "widest at the stern" is read as that, and the reading is declared
 *   below.
 * - **Exactly four large parts** (docs/factions.md: "At most four fins,
 *   leaves or fronds are large, each at least 15 % of the length"): the
 *   four blades, 47.4, 41.6, 29.6 and 26.8 m of 100. Each tapers to a
 *   round or a drawn point, has its tip 40.0, 34.3, 28.0 and 25.0 m aft
 *   of its root's station, and leaves open water between itself and the
 *   body: rays down find 4.6, 9.1, 12.1, 14.7 and 18.4 m between the
 *   body's edge and an outer blade's inboard margin at x = −18, −24, −30,
 *   −36 and −40, and 1.0, 4.2, 6.8 and 8.9 m inside an inner blade at
 *   x = −26, −30, −36 and −40, the same both sides to 0.3 m. The rule binds
 *   fins, leaves and fronds, and the plectrum is none of them and no
 *   large part by any measure: 6.9 m over its box along the keel, 8.7 m
 *   across its box corner to corner, and 10.3 m along the straight lines
 *   between the five points its midline is drawn through, the first of
 *   them 0.8 m under the back.
 * - **No tail notch and no waist**, below, as the measure reads it and
 *   as sliced by hand.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs lure-pelagia` read the
 * baked map on 4 December 2026: mirror 0.93 (0.930); fill 0.32; no waist;
 * no forked reach; two parts a side standing 4 m clear, 28.9 and 15.3 m
 * to port and 31.0 and 17.0 m to starboard; nearest plan the Commune's
 * Chorister, its nearest kin, under the 0.85 at which two kinds read as
 * one, then the Drifter and the Commune's Verger. The nearest of another
 * navy's is the Consortium's Lure, since #2029 redrew it with its fan
 * racked astern, under the Chorister by more than the 0.03 asked; then
 * the Consortium's Cruiser. The Directorate's Lure, the hull this block
 * pairs with, the Knights' Lure, which #2031 redrew as a blade with a
 * swept pair, and the Glider, the first build's nearest, read further off
 * than those two. The command
 * reads the nearest plan live. What the measure asks of the shape is in
 * pelagia.mjs, over the builders: a stalk under 3.0 m here (3 % of the
 * length), and the four read 1.99, 2.00, 1.95 and 1.95 m square to their
 * own run.
 *
 * SLICED BY HAND. The measure counts waists over the middle 70 % of the
 * length, on the body it has left after it strips every part thinner
 * than 3 m, and counts a notch 2.0 m deep or more here, 0.1 of the
 * widest beam. Three readings over all of the length:
 *
 * - The body alone, the plane section of `pod_body` every 0.25 m: the
 *   beam only rises from the tail's point to x = +8 and only falls from
 *   there to the bow. No station of 360 reverses by a centimetre.
 * - The measure's own body, stalks stripped, column by column from
 *   x = −38.1 to +47.6. Where a stalk leaves the flank the measure keeps a
 *   stub of it. At the inner stalks that body reads 12.75 m across from
 *   x = −24.6 to −23.1 and 12.25 m from −22.6 to −21.9: a dip of 0.5 m, 4 %
 *   of the bulge beside it. At the outer stalks it reads 17.75 m from
 *   x = −13.4 to −11.9 and 16.75 m at −11.4: a dip of 1.0 m, 6 %, and half
 *   the depth the measure counts. The outer stalks are 2.0 m across,
 *   bowed 0.14 of their chord and rooted at 0.6 of the half-beam.
 * - The whole plan, every part, read out from the keel to the first
 *   water: 15.25 m across at x = −24.9 falling to 12.25 m at −21.9, and
 *   21.75 m at x = −13.9 falling to 16.75 m at −11.4. Each step is a
 *   stalk on its way out to its blade, 2.0 m across, which the law reads
 *   as a stalk and the measure strips. No other part shows in the
 *   plan: from above every part but the blades and their ribs lies
 *   wholly inside the body's outline (THE CONN VIEW).
 *
 * THE CONN VIEW, and how the law reads the third rule. The rule is
 * headed "No bristled edge" and says "No rank of three or more small
 * parts runs along a flank." The law reads a rank on the outline: three
 * or more small parts down one flank that stand on the hull's outline or
 * clear of it, from above or from the conn view at its home pitch, 55°.
 * By it a part that lies wholly inside the outline is in no rank,
 * whatever line it makes with its neighbours.
 *
 * The conn view is read at its home pitch only, 55° below the horizontal
 * (`HOME_PITCH_DEG`, packages/frontend/src/game/PerspectiveView.ts). The
 * camera pitches from 10° to 88° on a map (`PITCH_MIN_DEG` and
 * `PITCH_MAX_DEG` there), and from −60°, looking up, in the free-water
 * study (`STUDY_PITCH_MIN_DEG`), which this file does not read. Under 55°
 * parts of this hull stand outside its silhouette. It was read again on
 * 5 December 2026 on a raster: every part drawn orthographic at 0.02 m a
 * pixel against the silhouette of `pod_body` and the four blades with
 * their ribs, the hull turned to twelve bearings 30° apart, at 55, 50,
 * 45, 35 and 20° of pitch. At bearing 0° the camera is on +Z, off the
 * starboard beam; at 90° it is astern, and at 180° on −Z. A margin is the
 * distance from a part's nearest pixel to the nearest water, and a part
 * stands outside when a pixel of it is off the silhouette.
 *
 * - **At 55°**, at every one of the twelve bearings, all 30 other parts
 *   lie wholly inside the silhouette. The least margin is `back_thorn_0`'s
 *   at bearing 150°: 0.02 m, one pixel, and 0.01 m on a raster of 0.01 m,
 *   so that thorn is on the outline there to within the raster. The next
 *   least is a growth ring's, 0.08 m at 180°.
 * - **At 50°** growth rings and thorns stand outside from six of the
 *   twelve bearings, and an edge vein from one: up to eight parts at one
 *   bearing, five of them rings, the farthest 0.61 m off the silhouette.
 *   Read at 50°, the rings would be a rank; the law reads 55°.
 * - **At 45°** edge veins, an eye, a photophore and the plectrum stand
 *   outside too: up to eleven parts, the farthest 1.22 m.
 * - **At 35°** the keel and its rings too: up to 23 parts, 2.44 m.
 * - **At 20°** the dome, its rim and the file too: up to 27 of the 30,
 *   3.89 m.
 *
 * At 55°, by part, from the two beams and from above:
 *
 * - From +Z, the home camera's side, port the far flank: all 30 other
 *   parts lie wholly inside the silhouette. The plectrum's nearest edge
 *   is 1.26 m inside it; the photophores' 0.35 and 0.80 m to port and
 *   6.39 and 8.34 m to starboard; the thorns' 1.56, 0.27 and 3.13 m; the
 *   rings' 0.11 to 0.20 m; the eyes' 1.52 and 0.33 m; the edge veins'
 *   0.89 to 1.58 m; the file's 2.15 m.
 * - From −Z, starboard the far flank: all 30 lie wholly inside. The
 *   plectrum's nearest edge is 1.57 m inside; the photophores' 0.67 and
 *   1.02 m to starboard and 4.48 and 7.13 m to port; the thorns' 0.18,
 *   2.78 and 0.96 m; the rings' 0.08 to 0.20 m, the least of any part;
 *   the edge veins' 0.32, 0.40 and 0.16 m; the eyes' 0.18 and 1.67 m; the
 *   file's 1.01 m.
 * - From above, against the body's outline alone: all 30 lie wholly
 *   inside it, the plectrum by 6.57 m, the photophores 2.46 to 4.81 m,
 *   the thorns 4.47 m and more, the eyes 1.33 and 1.46 m, the file
 *   3.01 m.
 *
 * The first build's ten photophores stood 0.7 of the half-beam off the
 * keel, five a flank, and the review read the port five standing proud of
 * the far edge. Before the eyes, the thorns and the veins were set where
 * they are, `eye_s`, `back_thorn_0` and all three edge veins stood clear
 * from −Z; the eyes are smaller, lower and nearer the keel, the two
 * forward thorns 2.9 and 4.1 m long, and no vein runs past 0.68 of the
 * half-beam. The build before this one raised the plectrum as a jointed
 * stem with its knee outboard of the shell, and its femur, knee and tibia
 * stood 6.78, 7.33 and 6.82 m clear of the silhouette from +Z; it is a
 * thorn on the crown now (the departures, below).
 *
 * NOT A FLYING FISH, A DRAGONFLY OR A SQUID. The navy's block has its
 * silhouettes "read as leaves, seed-pods and swimming things", so a
 * Commune hull may read as a swimming thing; what this section answers is
 * whether it reads as one animal in particular, and it rests on the
 * outline's own measures and on no rule. A hull with two pairs of blades
 * invites the readings. The review took the first build for a flying
 * fish, and the reshape for THE FAN ASTERN is what answers it. A flying
 * fish's large pair roots behind the head, forward of amidships, its
 * small pair abaft that, and a forked tail stands astern of both on a
 * body that runs on past them. Here both pairs root on the abdomen, at 60
 * and 72 % of the length, abaft the fullest beam at 42 %; ahead of the
 * outer roots the plan is the body's outline alone, 60 m of it; the
 * blades reach 94 to 100 % of the length; and the body ends at 90 %,
 * inside the fan, with no tail and no fork astern of it. The first
 * build's outer pair rooted at 34 %, and its body ran on as a tail under
 * 3 m across for 14.6 m, to 3 m past its aftermost blade's tip. A
 * dragonfly's two pairs root together on a thorax behind the head, stand
 * square to the body, and trail a thin abdomen astern of them. Here the
 * two stations are 12 m apart on the after half, every blade lies along
 * the hull, its line from its root to its tip 32.4 and 34.5° off the
 * keel for the outer pair and 18.8 and 20.9° for the inner, and nothing
 * trails astern of them. The nearest animal the review
 * of this build could put to it was a squid trailing its arms, and it set
 * that aside: a squid's arms leave one end of its mantle together, and
 * these leaves root on stalks at two stations down the flanks, 12 m
 * apart, with the body running on between them for 30 m to its own point.
 * What it draws is a seed with four leaves spread from its after end, and
 * the measure agrees: its nearest plan is the Commune's Chorister, a seed
 * with one pair of fins.
 *
 * 2D STUDY. The study's rasters are not kept in the repository: its
 * figures, here and wherever this header quotes them, are the author's
 * record and not a reading a command reproduces. The plan was drawn in 2D
 * and read against the live roster before a part was built, each
 * candidate against the review's tests: the stern among the blades' tips,
 * the widest station in the last 15 % of the length, four large parts, no
 * notch at the tail, every band the measure holds a Commune hull to, and
 * its nearest Commune plan under 0.85 and 0.03 or more over the nearest
 * of another navy's. The first build as it stood read widest at 73 %,
 * with its needle. Its tail cut to x = −40 on the same roots read 78 %.
 * The outer pair rooted at the fullest beam read 86 % and a margin over
 * the 0.03, as it did with the body 18 to 22 m across. All four blades on
 * the abdomen of a body 16 m across read 88 % and a margin under the
 * 0.03. On a body 20 m across with the outer pair rooted at x = −10 it
 * read 88 % and a wider margin, and wider still with the blades fullest
 * at 0.72 of their run. The plan built is that one with the outer stalks
 * bowed 0.14 and rooted at 0.6 of the half-beam. It predicted mirror
 * 0.918 and widest at 87.3 %; the bake of the hull as it is now reads
 * 0.930 and 87.0 %, the Chorister nearest and the Consortium's Lure the
 * nearest of another navy's.
 *
 * WHAT THE BLOCK SAYS THAT THIS HULL DOES NOT BUILD AS WRITTEN, each a
 * departure, declared:
 *
 * - **"an antenna reaching ahead of the head either side of it and open
 *   water between, the port antenna the longer"**, and so "the plan is
 *   antennae forward". No antennae. The second rule's large parts trail
 *   aft, each tip abaft its root, and four are spoken for. The pair
 *   reaching ahead of the head is the Directorate's reach, which is
 *   that navy's rule.
 * - **"every plate lapped by the one ahead of it, a waist at every
 *   join"**. No lap and no waist: the law gives the Commune one smooth
 *   body, and a notch 10 to 35 % deep is the Directorate's join. The
 *   seven joins are seven rings, in value.
 * - **"a rank of folded walking limbs down each flank, paired across
 *   the keel and standing clear of the shell"**. No limbs, and no third
 *   pair of fins is built for them. The law has the Commune grow a
 *   plan's limbs "as one pair of fins", and lets a kind that already
 *   trails a pair count one of its pairs as that pair, "as the Lure's
 *   inner fan pair stands for its walking limbs" (docs/factions.md, "No
 *   bristled edge"). The inner pair is the limbs' pair. The measure counts a limb where a part stands 4 m clear of the body
 *   (`LAW.limbM`, tools/hull-models/plans.mjs) and reads two a side
 *   here, the four blades. The Directorate's rule is "a rank of at
 *   least three limbs down each flank, each standing at least 4 m clear
 *   of the body" (docs/factions.md "The Directorate"), so a third pair
 *   standing 4 m clear would read three a side, that navy's band, and a
 *   pair that does not stand clear draws no fin in plan. The first
 *   build called its outer blades the limbs, rooted forward where the
 *   rank stood. That root is what drew the plan widest at 73 %, and it
 *   is gone with it.
 * - **"marginal spines off the abdomen's rims astern of them at
 *   different stations each side"**. None: spines off a rim are small
 *   parts standing off the outline in a rank along a flank, which the
 *   third rule refuses.
 * - **"five chitin plates opened wide astern, two a side about a
 *   telson"**. Four leaves, and of membrane. The body's own tail stands
 *   where the telson would, and ends among the blades, 10 m short of
 *   the stern. Every fin and leaf the navy grows is membrane, as
 *   main's fan was, on ridge spars.
 * - **"under way the plates fold into a telson and the limb lies
 *   flat"**. One state is modelled, the one the block names
 *   (docs/models-plan.md §3.5).
 * - **"under way a dim row along each tergite's edge; singing, sustained
 *   glow — the bladder's dome lit through the shell and each plate of the
 *   fan lit along its rib"**. Built and never lit: the edge veins, the
 *   dome and the ribs are `bio_vein_unlit`, and this pipeline draws the
 *   hull at rest (§3.2 rule 2). And each "row" is one part, not a row of
 *   marks: a vein 0.5 m through across the back at each tergite's after
 *   edge, three veins for three rows. Main laid eighteen unlit buds, six
 *   a row; the navy's block gives it "living bioluminescent veins", and a
 *   vein is one part.
 * - **"a slender rostrum on the keel"**. No rostrum part. The body's
 *   own taper is the rostrum, 6.4 m across at x = +42 and 2.8 m at +47:
 *   a cone set on the end is a second part in the outline, and the
 *   first rule is one smooth body.
 * - **"two unequal eyes on the head's shoulders"**. Unequal, and on the
 *   head's crown: their centres are 0.86 m off the keel at x = +42.9,
 *   0.30 of the half-beam of 2.90 m. On the shoulders `eye_s` stood
 *   clear of the far outline from the conn view's side (THE CONN VIEW).
 * - **"a spine on the crest of each plate the file does not cross"**.
 *   Three, on the three tergites. The file runs from x = −10.5 to
 *   −28.5, over the abdomen's second and third plates. Its first
 *   plate, x = +4 to −8, and its last, x = −29 to −40, are not crossed
 *   and carry no spine: the first carries the bladder's dome on its
 *   crown, from x = −5.7 to +1.2, and the last is the tail among the
 *   blades, 8.0 m across at its forward ring and drawn to a point.
 * - **"the abdomen's last plate spread into a sounding fan"**. The fan is
 *   not spread from the last plate. The outer pair roots at x = −10 on
 *   the abdomen's second plate and the inner at x = −22 on its third; the
 *   last plate, abaft x = −29, roots nothing and ends among the blades.
 *   The 2D study did not draw it: its outer roots run from x = +8 to −10
 *   and its inner from −17 to −24, none on the last plate. What it read:
 *   all four blades on the abdomen of a body 16 m across, a margin over
 *   the nearest of another navy's plans under the 0.03 asked; on a body
 *   20 m across with the outer pair rooted at x = −10, a margin over it,
 *   and wider with the blades fullest at 0.72 of their run. The plan built
 *   is that last one, and the bake of the hull as built clears the 0.03.
 * - **"widest at the stern"**. Read here as widest within the last
 *   15 % of the length, which is this file's reading and not the
 *   block's words: the plan is widest at 87.0 % of the length, within
 *   0.5 m of that from 84.1 to 89.0 %, and narrows astern of it to
 *   45.2 m at x = −46 and 17.9 m at −49, where only the starboard
 *   blades' drawn tips are left. A leaf ends in a round or a point, so
 *   a fan of leaves is widest a little ahead of its tips.
 * - **"a plectrum limb raised over it from the port flank, its knee
 *   standing outboard of the shell, the one limb with no partner across
 *   the keel"**. No limb, no joint and no knee. The law has the Commune
 *   grow a plan's limbs "as one pair of fins", and the fan is this hull's
 *   fins, the four large parts the law allows. So the instrument is grown
 *   as this navy grows a thorn: `plectrum`, one hooked thorn of ridge on
 *   the crown abaft the dome, rooted 1.0 m to port of the keel line and
 *   bent aft and across over the file, inside the outline from above and
 *   from every bearing at the home pitch (THE CONN VIEW). It is raised
 *   over the file and it has no partner across the keel. "from the port
 *   flank" is the port side of the crown here, and "its knee standing
 *   outboard of the shell" is not built: the build before this one built
 *   it, jointed, and that knee stood 7.33 m clear of the silhouette from
 *   the conn view's side.
 *
 * "nothing on it points and nothing on it fires" holds: the fan is
 * four blades and four ribs, every one trailing aft, and no part of
 * this file has a muzzle or a bore. The plectrum's point is over a tooth
 * of the file.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **One of each pair of blades is the larger.** Both pairs are one leaf
 *   a pair to 0.7 of its run, and the starboard one's tip is drawn along
 *   the way its midline is running (`finPair` `drawn`): 6 m on the outer,
 *   5.8 m longer from root to tip than the port, its tip 5.7 m further
 *   aft and 2.9 px at the floor, which is the accent; 3 m on the inner,
 *   which is the fourth rule's "one of the pair is the larger" and half
 *   the accent's size. The undrawn tip is solved so the drawn one lands
 *   on the stern.
 * - **The body is 20 m across**, where the first build's was 16: the
 *   2D study above.
 * - **The bladder's dome is `bio_vein_unlit`**, the lamp family's unlit
 *   finish: "a step darker than the plate at rest", and lit only
 *   singing. Main's was `spore_pod`, the block's wording before #2027.
 * - **The file is 0.7 m to starboard of the keel line and the plectrum's
 *   root 1.0 m to port of it**; the block gives the flank and not the
 *   offset. The plectrum's point is over the file's fourth tooth of
 *   twelve.
 * - **Four photophores**, where main had ten: THE LIGHT.
 * - **What went.** The seven lobes and their rings; `rostrum`; the six
 *   folded limbs, thirty parts; the telson's plate and the four paddles
 *   with their spars and veins, fifteen parts; the eighteen edge buds;
 *   six of the ten photophores; `bladder_bud` in `spore_pod`, and that
 *   material from the file.
 * - **What it cost, declared.** 39 parts where there were 106 and 5,278
 *   triangles where there were 5,842. The baked map is 400 by 257 px
 *   where it was 400 by 192, and the plan 2,076 m² where it was
 *   2,396 m², counted on the baked albedo's alpha at 128 of 255 and
 *   over. The model is 22.82 m from keel to top where it was 29.22 m
 *   over its plectrum's knee, and the mean of the rim wash term,
 *   0.55 (1 − h)³ (packages/frontend/src/game/bake.ts), is 0.044 where
 *   it was 0.049. This variant carries no generated outline: the kind's
 *   is cut from the Directorate's file. All four membrane parts are
 *   blades to the client's High surface, 3.15, 2.78, 4.08 and 3.70
 *   depths long over the 2.35 `SURFACE` draws its line at
 *   (factions/pelagia.mjs), where one of main's five was, its telson at
 *   2.53.
 *
 * THE VALUE. 0.395 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo where main's was 0.24: 820 m² of 2,076 where it was
 * 580 m² of 2,396. The four blades are what is pale, as main's five
 * paddles were, and they are two fifths of the plan where the paddles
 * stood astern of a body 34 m across. The checklist's fourth question
 * (docs/asset-prompts-3d.md "Consistency checklist") is "Would it still
 * read as a black shape against black water when running silent?" The
 * body would: it is `chitin_hull`, the navy's darkest skin, it carries
 * every lamp, and 0.605 of the plan is at or under a linear luminance of
 * 0.1. The fan would not, and did not on main: `algae_membrane` is the
 * navy's pale skin on every hull that grows a leaf, and the Glider, at
 * SIG 8, is mostly pale on the same count. That is value and not light, and
 * no lamp was added to make it.
 *
 * THE LIGHT. SIG 14 is the glow table's first band, "Nearly black;
 * navigation marks only, barely visible", and the block's "Nearly black
 * at rest, photophores in a pattern that repeats on neither side": four
 * buds of `bio_light` on the three tergites' shoulders. `photophore_p0`
 * and `photophore_p1` are to port on the first and second at x = +34.0
 * and +21.0, 2.7 and 4.0 m off the keel; `photophore_s0` and
 * `photophore_s1` are to starboard on the second and third at x = +25.5
 * and +8.5, 3.7 and 4.6 m off the keel. Each is 0.46 to 0.47 of the
 * half-beam out, 1.1 to 1.2 m across and 0.66 to 0.69 m over the skin at
 * its top, dropped onto the body's facet under it and tilted with it
 * (`rimBuds`). No two are at one station, and none stands outside the
 * silhouette at the home pitch (THE CONN VIEW). None is on the abdomen,
 * whose back is the instrument's: the dome, the plectrum and the file.
 *
 * By count and height, against the first build's ten: four where there
 * were ten, and 0.46 to 0.47 of the half-beam off the keel where every
 * one stood at 0.7 and the port five stood proud of the far edge. Four is
 * the band's "navigation marks only" and no count the third rule sets: by
 * the law's reading of that rule a lamp inside the outline is in no
 * rank (THE CONN VIEW).
 *
 * Resting strengths against main's: `bio_light` burns at 0.3, as main's
 * ten did, and the conn view keeps that as each lamp's resting glow
 * (rosterModels.ts `recolor`). The ribs, the edge veins and the dome are
 * `bio_vein_unlit`, which carries no emissive. The audit reads 3.8 m²
 * facing up from four lit parts and names none hidden or floating, and
 * the baked emissive is lit over 5.1 m² of the plan. The bake at
 * E(14) = 1.22 reads a raw E of 0.92 and applies ×1.322, where this hull's
 * first build, ten buds, read 2.01 and ×0.610, and main's read 1.76 and
 * ×0.693: the band is kept, and the gain is 85 times the ×1/64 floor and a
 * 48th of the ×64 cap. Navigation marks only: four buds a metre across on a
 * hull of 100 m, 3.8 m² of a 2,076 m² plan.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs lure-pelagia`): 55 pairs
 * meet and every one is a mount: the body with each ring, eye, thorn,
 * vein, blade, rib and photophore, the dome, its rim, the file, the
 * plectrum, the keel and its rings; the second to the fifth body ring
 * with the keel where they cross under the belly; the keel with its
 * rings; the two after rings with the file that rides over them; each
 * blade with its rib; the dome with its rim. No photophore meets a ring,
 * a vein or a blade, and the plectrum meets the body alone. Nothing is
 * sealed inside another part: every part's vertices were tested by ray
 * parity against every closed part, the eyes, the dome's rim, the thorns,
 * the keel, the blades, the plectrum and the photophores, and against the
 * body and the dome. The largest share of a part's vertices inside those,
 * by class: the dome 295 of 336, in the body and its rim with its crown
 * outside, as a layer risen out of a back is built; the file 119 of 209;
 * the rim 86 of 160; a rib 40 of 85, in its blade and the body; a ring 38
 * of 48; a keel ring 17 of 21, in the body and the keel; an eye 8 of 12;
 * a photophore 6 of 12; the keel 17 of 37; an edge vein 26 of 65; a thorn
 * 14 of 57; the plectrum 9 of 77; a blade 12 of 132; the body 13 of 454.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `fan_outer_p`,
 * `fan_inner_p`, `eye_p` and `photophore_p*` are at −z, the plectrum's
 * root is to port, and the file is to starboard.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list. Main's was named in the second, at 1.5 m over 69 panels; this
 * one reads 2.87 m over 28.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 100;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

/** How the photophores burn (the header): main's figure, kept. */
const BUD = 0.3;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const unlit = pelagia.ink.bioVeinUnlit();
const light = pelagia.ink.bioLight(BUD);

const root = new THREE.Group();
root.name = 'commune_lure';

/**
 * The body's knots, `[x, r]` stern first: a deep seed 20 m across, fullest
 * a little forward of amidships, its bow drawn to the rostrum's point and
 * its tail drawn down to its own point at x = −40, among the fan's blades:
 * the hull's last 10 m are the blades' alone (the header, THE FAN ASTERN).
 */
const SQUASH = 0.8;
const TAIL = -40;
const PROFILE = pelagia.fairedProfile(
  [
    [TAIL, 0],
    [-37.1, 1.6],
    [-30.4, 3.6],
    [-18.4, 7.0],
    [-5.4, 9.2],
    [8, 10],
    [28.2, 7.4],
    [42, 3.2],
    [47, 1.4],
    [BOW, 0],
  ],
  3
);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The body's back at `(x, z)`, on its facets as cut. */
const bodyBack = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// "three overlapping tergites and a jointed abdomen of four plates", in
// value: seven growth rings round the one body where the seven joins are,
// let inside the skin at the beam so the outline from above is the body's
// own, and pressed less than it so they stand over the back.
const RING = { tube: 0.4, wobble: 0.04, inset: 0.15 };
const RINGS = [39, 28, 16, 4, -8, -19, -29];
/**
 * A ring's own radius: the body's at its station, less the tube, a fixed
 * inset, and three quarters of what its tilt lifts its rim by, the wobble's
 * share of its radius. A fixed inset deep enough for the widest ring hid
 * the two smallest under the back (the header).
 */
const ringR = (x) => rAt(x) - RING.tube - RING.inset - 0.75 * RING.wobble * rAt(x);
pelagia.growthRings(root, ridge, {
  stations: RINGS.map((x) => [x, ringR(x)]),
  squash: SQUASH * 1.15,
  tube: RING.tube,
  wobble: RING.wobble,
  ring: { rise: 0.4 },
  cut,
});
const RING_NAMES = RINGS.map((_, i) => `growth_ring_${i}`);

// "two unequal eyes on the head's shoulders": two buds of ridge at one
// station, the starboard the larger, on the crown and not the shoulders:
// further out, the larger stood over the far outline from the conn view's
// side (the header's departures).
const EYE = { x: 43, f: 0.3 };
for (const [name, sgn, r] of [
  ['eye_s', 1, 0.8],
  ['eye_p', -1, 0.62],
]) {
  const z = sgn * EYE.f * rAt(EYE.x);
  pelagia.bud(root, ridge, {
    name,
    x: EYE.x,
    y: bodyBack(EYE.x, z) - 0.22,
    z,
    r,
    squash: 0.7,
    cut,
  });
}

// "a resonating bladder in the abdomen forward of the fan, showing through
// the plate as a dome, a step darker than the plate at rest": a leaf of the
// lamp family's unlit finish risen out of the first abdomen plate's back,
// between its two rings and forward of both pairs of blades, a ridge round
// where it rises.
const DOME = pelagia.fairedProfile([
  [-7.1, 0],
  [-6.1, 3.2],
  [-3.5, 4.8],
  [-0.5, 5.0],
  [1.9, 3.5],
  [3.1, 0],
]);
pelagia.mantle(
  root,
  { skin: unlit, vein: ridge },
  {
    name: 'bladder_dome',
    profile: DOME,
    squash: 0.7,
    lift: 4.8,
    under: bodyBack,
    ring: { name: 'bladder_rim', r: 0.22, steps: 32 },
    cut,
  }
);

// "a spine on the crest of each plate the file does not cross, leaning to
// port and to starboard by turns": one thorn on each tergite's crown. The
// abdomen's first and last plates, which the file does not cross either,
// carry none (the header's departures).
pelagia.backThorns(root, ridge, {
  crown: bodyBack,
  thorns: [
    { x: 33.5, z: 0.5, length: 2.9, curl: [0.1, 0.14] },
    { x: 22, z: -0.6, length: 4.1, curl: [0.06, 0.24] },
    { x: 10, z: 0.6, length: 4.6, curl: [0.12, 0.16] },
  ],
  r: [0.7, 0.1],
  sink: 0.8,
  rake: -0.3,
  cut,
});

// "a ribbed pressure keel": a ridge spindle under the belly that follows
// it, six growth rings along it.
const keelAt = (x, hb, hh, sink) => [x, hb, hh, -bodyBack(x, 0) - hh + sink];
pelagia.grownKeel(root, ridge, {
  stations: [
    [32, 0, 0, -bodyBack(32, 0) + 0.3],
    keelAt(27, 0.9, 1.2, 0.9),
    keelAt(18, 1.3, 1.6, 0.9),
    keelAt(8, 1.4, 1.7, 0.9),
    keelAt(-2, 1.3, 1.6, 0.9),
    keelAt(-11, 1.2, 1.5, 0.9),
    [-18, 0, 0, -bodyBack(-18, 0) + 0.3],
  ],
  rings: { count: 6, proud: 0.3, rise: 0.6, halfWidth: 0.5, inset: 5 },
  cut,
});

// The sounding fan, spread, as the law grows it: four leaves on narrow
// stalks trailing aft about the body's own tail, both pairs rooted on the
// abdomen. One leaf both sides in each pair, the starboard's tip drawn
// out. Each blade is fullest at 0.7 of its run and round-shouldered there,
// so the plan is widest where the fan ends. A rib in the unlit finish down
// each: the fan's light is the singing band's.
const OUTER = { x: -10, y: 1.5, f: 0.6, tipZ: 28, drawn: { from: 0.7, by: 6 } };
const OUTER_LEAF = { width: 15, at: 0.72, sweep: 0.14, stalk: { width: 2.0, length: 0.17 } };
const outerRootZ = OUTER.f * rAt(OUTER.x);
/** Where the starboard outer blade's drawn tip ends along the keel, for an undrawn tip at `tipX`. */
const outerEnd = (tipX) =>
  OUTER.x +
  pelagia.stalkedLeaf({
    ...OUTER_LEAF,
    tip: [tipX - OUTER.x, OUTER.tipZ - outerRootZ],
    drawn: OUTER.drawn,
  }).tip[0];
// The hull's length is the bow's point to the accent blade's drawn tip, so
// the undrawn tip is solved for the station that puts the drawn one on the
// stern: the body's own tail ends 10 m short of it.
let [aft, fore] = [STERN, TAIL];
for (let i = 0; i < 50; i++) {
  const mid = (aft + fore) / 2;
  if (outerEnd(mid) < STERN) aft = mid;
  else fore = mid;
}
const OUTER_TIP = (aft + fore) / 2;
pelagia.finPair(
  root,
  { membrane, ridge: unlit },
  {
    name: 'fan_outer',
    larger: 's',
    drawn: OUTER.drawn,
    root: [OUTER.x, OUTER.y, outerRootZ],
    tip: [OUTER_TIP, OUTER.tipZ],
    ...OUTER_LEAF,
    t: 0.5,
    bevel: 0.2,
    dip: 0.03,
    midrib: { r: 0.35, to: 0.88, steps: 16 },
    segments: 16,
    cut,
  }
);
const INNER = { x: -22, y: 0.8, f: 0.7 };
pelagia.finPair(
  root,
  { membrane, ridge: unlit },
  {
    name: 'fan_inner',
    larger: 's',
    drawn: { from: 0.7, by: 3 },
    root: [INNER.x, INNER.y, INNER.f * rAt(INNER.x)],
    tip: [-47, 13],
    width: 7,
    at: 0.7,
    sweep: 0.18,
    stalk: { width: 2.0, length: 0.18 },
    t: 0.4,
    bevel: 0.15,
    dip: 0.03,
    midrib: { r: 0.28, to: 0.88, steps: 10 },
    cut,
  }
);

// "a file ridge down the abdomen's back": twelve teeth on a bead, a little
// to starboard of the keel line, each seated on the body or the ring under
// it.
const teeth = pelagia.fileRidge(root, ridge, {
  on: ['pod_body', ...RING_NAMES],
  z: 0.7,
  from: -10.5,
  to: -28.5,
  teeth: 12,
  r: 0.35,
  tooth: 0.9,
  rake: 0.35,
  sink: 0.3,
  bead: { r: 0.3, sink: 0.12 },
  cut,
});

// "a plectrum limb raised over it from the port flank": grown the Commune's
// way, one hooked thorn on the crown abaft the dome, rooted a metre to port
// of the keel line and bent aft and across over the file, its point over a
// tooth. No joint, no knee and nothing outboard of the shell (the header's
// departures).
const struck = teeth[3];
pelagia.plectrumThorn(root, ridge, {
  crown: bodyBack,
  at: [-9.6, -1.0],
  through: [
    [-9.9, 1.7, -0.9],
    [-11.6, 3.4, -0.45],
    [-14.1, 2.9, 0.3],
  ],
  tip: [struck[0], struck[1] + 0.5, struck[2]],
  r: [0.8, 0.08],
  sink: 0.8,
  cut,
});

// "under way a dim row along each tergite's edge": a vein across the back
// just forward of each tergite's ring, in the vein family's unlit finish,
// built and never lit (models-plan.md §3.2 rule 2). Each runs further
// down the starboard shoulder than the port.
const EDGE = { r: 0.25, sink: 0.13, ahead: 1.1 };
[
  [RINGS[1], 0.44, 0.6],
  [RINGS[2], 0.38, 0.62],
  [RINGS[3], 0.5, 0.68],
].forEach(([ring, port, starboard], i) => {
  const x = ring + EDGE.ahead;
  const through = [];
  for (let k = 0; k <= 12; k++) {
    const z = rAt(x) * (-port + ((port + starboard) * k) / 12);
    through.push([x, bodyBack(x, z) + EDGE.r - EDGE.sink, z]);
  }
  pelagia.sweptVein(root, unlit, {
    name: `edge_vein_${i + 1}`,
    through,
    steps: 12,
    r: EDGE.r,
    cut,
  });
});
const rim = (x) => rAt(x);

// "Nearly black at rest, photophores in a pattern that repeats on neither
// side": four navigation marks on the three tergites' shoulders, two to
// port and two to starboard, no two at one station. Each is a low bud
// well inboard of the beam, so none stands outside the hull's silhouette
// at the conn view's home pitch. None is on the abdomen, whose back
// is the instrument's: the dome, the plectrum and the file (the header,
// THE LIGHT).
pelagia.rimBuds(root, light, {
  rim,
  crown: bodyBack,
  name: 'photophore',
  ranks: { p: { from: 34, pitch: 13, count: 2 }, s: { from: 25.5, pitch: 17, count: 2 } },
  at: 0.45,
  r: 0.7,
  squash: 0.55,
  on: ['pod_body'],
  cut,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'lure-pelagia.glb');
