/**
 * The Thurible, the Commune's — the censer, 105 m (docs/units.md, "The
 * siege hulls"; the Thurible block of docs/asset-prompts-3d.md Block 3,
 * read with the Commune's FACTION block and docs/factions.md "Silhouette
 * law").
 *
 * "… the censer, 105 m — a PR-3 hull that bombs upward, depth charges
 * fused above itself into water the Listening does not own, and a modest
 * gun so it is not helpless between racks (SIG 16 idle, 28 cruise; 85 at
 * every detonation, and that is the charge's, a band above; a 45-damage
 * gun at 500 m; 620 hull; 42 m/s; 300 nodules and 40 Biomass). A
 * horseshoe crab, segmented: a rostrum on the keel with a claw reaching
 * ahead of the head either side of it and open water between, the port
 * claw the crusher and the larger; then a broad domed head shield, the
 * widest plate, two unequal eyes on its shoulders, and five shell plates
 * behind it, each overlapped by the plate ahead and narrower than it, a
 * waist at every join, drawn down to a telson spike, so the plan is a
 * shield tapering to a tail by scallops; the charge rack let into the
 * back as open-topped cells in two ranks, each a round well with a hinged
 * lid, the lids standing open upward because up is the way this hull
 * fires — a rack, not a tube, and no cell faces forward; one small
 * spine-gun off the centreline ahead of the rack, laid forward, a spine
 * on the crest of each plate leaning to port and to starboard by turns,
 * spines off the rims of the last two plates at different stations each
 * side, a rank of walking limbs down each flank ahead of them, paired
 * across the keel and folded forward, standing clear of the shell, a
 * ribbed pressure keel under all of it. Dim: rows of photophores on the
 * plates' flanks near their rims in a pattern that repeats on neither
 * side, the cells dark; nothing on the hull flares when it fires, because
 * the light and the 85 are the charge's, above it." — said the Commune's
 * way: "In plan, one smooth body, or buds with open stem between them,
 * never a row of segments; a few large fins or leaves trailing aft with
 * open water between them and the body; no bristled edge; symmetric as a
 * fish is, paired fins at one station with one of the pair the larger,
 * and a stem's leaves alternating a side at a time."
 *
 * The block is quoted whole but for its label, "UNIT — Thurible (pair
 * with Directorate):", which is the one ellipsis in it. The FACTION block
 * is quoted in its plan sentence, the block's last, whole and with no
 * elision.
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
 * rim spines. Every clause of the block this file does not build as
 * written is listed under "WHAT THE BLOCK SAYS THAT THIS HULL DOES NOT
 * BUILD AS WRITTEN".
 *
 * Accent: the starboard charge pod, `charge_pod_s` — a fourth cell, 6.0 m longer than the port pod of three.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). Until then this file
 * was the Directorate's plan said in grown things (#1440): six lobes in a
 * row, a rostrum cone, a tail cone, four thorns off the rim, eight folded
 * limbs, and the rack as seven cups on the shield's back. On main at
 * 3a0f7921 the law's measure read no accent on it, two parts a side
 * standing clear, its nearest plan the Consortium's Thurible at 0.84 and
 * its nearest Commune kin the Sower at 0.80. The block did not move;
 * every number below is a shape decision, and the two lists at the foot
 * name them. BUILT, not ported. Metre-true at 105 m along +X, the hull
 * axis at y = 0: the body's own points are the bow at +52.5 and the
 * stern at −52.5, 65.00 m across the pods' outer margins and 24.17 m
 * from the keel's lowest ring to the highest thorn's point. 55 parts,
 * 4,906 triangles, three materials: `chitin_hull`, `growth_ridge` and
 * `bio_light`.
 *
 * Every figure here was read off the built file on 4 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; the body's beam as the plane section of `pod_body` at
 * y = 0, every 0.25 m of the length; a pod's beam as its plane section
 * at its axis's height, y = 1.2; a margin or a stretch of open water by
 * rays down through the part; a height over the back by a ray down onto the
 * body or the pod; a depth inside the skin by a ray along z from a ring's
 * vertex to the body; a petiole square to its own run; a station as a
 * share of the length from the bow; a margin inside an outline on a
 * raster at 0.02 m a pixel, from above or at 55° of pitch, as the
 * distance from a part's nearest pixel to the nearest water. What was not
 * read off the built file is the 2D study's figures (2D STUDY) and what
 * this header says of main's model and of the builds before this one.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the shield and its tail**: a lathe through eleven knots
 *   faired on a monotone cubic (`fairedProfile`), pressed to 0.4 of its
 *   beam in height, 105 m from point to point and closed at both, 44.0 m
 *   across and 17.6 m deep where it is fullest at x = +16. The rostrum is
 *   its own bow, 11.44 m across at x = +48.5 and 26.4 m at +40.5. Its
 *   after edge draws in from 33.44 m across at x = −4 to 23.46 m at −9,
 *   17.60 m at −11 and 3.40 m at −14, and from there the telson runs to
 *   the stern, 2.69 m across at x = −20, 1.80 m at −36.5 and 0.88 m at
 *   −45, and 1.36 to 0.35 m deep. No part is set on either end.
 * - **The spine-gun**, `spine_gun_node` and `spine_gun`: a knuckle of
 *   ridge 1.9 m across sunk in the head shield at x = +31, 5.5 m to port
 *   of the keel line, and a spike 8 m long and 1.1 m across its butt
 *   laid forward and level from it, its point at x = +39, 2.24 m over
 *   the back (`spineGun`). Six of the spike's seven vertices are inside
 *   the knuckle: its butt is seated in it and only its point is clear.
 * - **Two eyes**, `eye_s` and `eye_p`: buds of ridge on the head
 *   shield's shoulders at one station, x = +30.9, 9.55 m off the keel
 *   either side. Over its box the starboard one is 3.2 m along the keel
 *   and 3.3 m across it, and the port one 2.0 m along and 2.1 m across;
 *   they stand 1.0 and 0.7 m over the back. Across the keel their outer
 *   edges are 11.2 and 10.6 m off it, where the body's half-beam is
 *   19.1 m: inside the outline.
 * - **Six thorns**, `back_thorn_0..5`: one on the crown of the head
 *   shield and one on each of the five plates behind it, rooted at
 *   x = +22, +11.2, +6.3, +1.5, −2.85 and −9, raked forward and curled to
 *   starboard and to port by turns, their points 4.6, 4.0, 3.6, 3.3, 2.9
 *   and 2.1 m over the back and 0.8 to 1.7 m off the keel (`backThorns`).
 *   They are the block's "a spine on the crest of each plate", six
 *   because the head shield is its "widest plate", and their roots are
 *   4.35 to 10.8 m apart down the crown.
 * - **Five growth rings** round the body at x = +14, +9, +4, −0.9 and
 *   −4.6, which make the head shield and the five plates behind it, the
 *   last running from the fifth ring to the tail. Ridges 1.25 to 1.58 m
 *   long, pressed less than the body so they stand 0.97, 0.92, 0.78, 0.64
 *   and 0.46 m over the back on the crown line, z = 0, at their stations,
 *   and show over 31.4, 29.3, 25.9, 22.8 and 16.9 m² from above
 *   (`growthRings`). Each is inside the skin at the beam: the least any
 *   vertex within a metre of the axis's height lies inside the body along
 *   z is 0.54, 0.67, 0.74, 0.68 and 0.77 m, and from above each ring's
 *   nearest edge is 0.72, 0.73, 0.80, 0.77 and 0.72 m inside the body's
 *   outline. THE RINGS, below, says how they are seated and where.
 * - **The keel**, `keel` and `keel_ring_0..5`: a ridge spindle under the
 *   belly from x = +30 to −11 that follows it, 3.1 m across, its
 *   underside 2.0 to 2.2 m under the belly amidships, with six growth
 *   rings along it, the lowest at y = −11.21 (`grownKeel`).
 * - **One pair of charge pods at one station** (`stalkedPod`): each a
 *   seed pod on a petiole, one part. The petiole is a tube 2.6 m through
 *   that leaves the flank at x = +6, its root's centre 1.50 m inside the
 *   skin at the beam, where the half-beam is 20.66 m, and 0.6 m over the
 *   axis, runs out and aft and enters the pod's head at x = −1, 27 m off
 *   the keel and 1.2 m over the axis. The pod runs straight aft from
 *   there, one lathe pressed to 0.75 with one fullest station, at 0.36
 *   of the way from its head to its point (`full`), and a fall each way
 *   from it: 11.00 m across and 8.25 m deep there, its crown at
 *   y = +5.32 and its margins 21.5 and 32.5 m off the keel. `charge_pod_s`
 *   is 35.0 m from head to point, at x = −36.0, and fullest at x = −13.6:
 *   it reads 4.21 m across at x = −2, 5.94 m at −3 and 7.99 m at −5, is
 *   within 0.02 m of its fullest from x = −13.17 to −16.27, and reads
 *   10.79 m at −20, 9.32 m at −26, 8.29 m at −28, 6.90 m at −30, 5.10 m
 *   at −32 and 2.74 m at −34. `charge_pod_p` is 29.0 m, to x = −30.0, and
 *   fullest at x = −11.44: 8.60 m across at x = −5, within 0.02 m of its
 *   fullest from x = −10.86 to −13.95, 10.06 m at −20, 5.89 m at −26 and
 *   3.23 m at −28. On each the stretch within 0.02 m is centred at 0.39
 *   of the run. Of the sections every 0.1 m from x = −1.45, abaft where
 *   the petiole enters the head, to the point, each pod's beam rises to
 *   its fullest and falls from there, and none goes the other way by a
 *   millimetre.
 * - **The rack**, seven cells: `cell_s0..3` and `cell_p0..2`, each
 *   `_cup`, `_floor` and `_lid` (`chargeCups`). A cup of ridge let into
 *   the crown of the pod, 4.23 m across its swell, its lip 0.61 m over
 *   the crown and its foot 0.84 m under it; a floor of chitin 3.18 m
 *   across, its crest 0.47 m under the lip and 0.14 m over the crown; and
 *   a lid of ridge 2.4 m long and 3.00 m across that meets the cup's
 *   after lip and has fallen right back, past a half turn, to lie on the
 *   pod's back abaft its cup, the two lower corners of its after edge
 *   0.001 to 0.005 m under the pod's skin by a ray down on each. The
 *   pod's back falls away aft, so each lid is laid at its own angle
 *   (`lidOpen`): the lids reach 2.41, 2.38, 2.33 and 2.09 m along the
 *   keel to starboard and 2.41, 2.36 and 2.07 m to port. No hinge part is
 *   drawn (below). The cells are at x = −7.0, −13.3, −19.6 and −25.9 to
 *   starboard and −6.7, −13.6 and −20.5 to port, no two at one station.
 *   From above every cup lies inside its pod's outline, by the nearest
 *   water on the raster: 2.31, 3.36, 3.28 and 2.44 m to starboard and
 *   2.49, 3.38 and 2.69 m to port. A rack and not a tube: no cell has a
 *   muzzle, none faces forward, and nothing stands over a well.
 * - **Nine photophores**, below.
 *
 * LARGE PARTS (docs/factions.md: "At most four fins, leaves or fronds are
 * large, each at least 15 % of the length"): two, the charge pods, 35.0
 * and 29.0 m from head to point, 33.3 and 27.6 % of 105 m, and 43.2 and
 * 37.2 m with their petioles. Each tapers to a point, has its point 42.0
 * and 36.0 m aft of its root's station, and leaves open water between
 * itself and the body: at stations a metre apart, rays down find least
 * 6.7 m between the body's edge and the starboard pod's inboard margin
 * and 6.4 m inside the port pod's, both at x = −4, then 10.2 and 9.9 m at
 * −9, 19.8 m at −14, 20.3 and 20.6 m at −20, 22.5 and 25.9 m at −30,
 * the port pod's point, and 26.1 m at −36, the starboard pod's.
 *
 * THE TELSON IS THE BODY'S OWN LATHE, and not a third large part. It is
 * the part `pod_body`, one lathe with the shield, on the keel line, and
 * the second rule binds fins, leaves and fronds. Measured as the measure
 * would take it: the body is under 3.15 m across, the 3 % of the length
 * the measure strips as too thin to be body, from x = −16.11 to the
 * stern, 36.4 m and 34.7 % of the length: the plane section reads
 * 3.178 m at x = −15.875 and 3.148 m at −16.125. plans.mjs reads the
 * body's own span as x = −17.1 to +52.1. So the chart reads it as a
 * spine astern of the shield, as the block's "telson spike" is. Counted
 * as a part all the same, the hull would carry three large parts, and
 * the rule's ceiling is four.
 *
 * THE PODS ARE SMOOTH. The third rule is headed "No bristled edge", and
 * this hull's first build swelled each pod over its cells and pinched it
 * 41 % between them, on the argument that a pod is one part. The review
 * read four swellings in a row down a flank as the rank at the floor,
 * where an outline carries no part boundaries, and it was right. Each pod
 * is one lathe with one fullest station, and the cells show on its back
 * and not in its margin: a cup is 4.23 m across on a pod 11.00 m across
 * at its fullest. plans.mjs counts one part a side standing 4 m clear,
 * where it asks a Directorate hull for three or more, and each pod's own
 * profile has no reversal at 0.1 m spacing (the pods' bullet, above).
 *
 * NOT A NACELLE ON A PYLON. Two reviews read the pods as machines, and
 * the build before this one gave them grounds: each was one lathe held at
 * one beam, 8.78 m, for 24.6 and 19.8 m of its 35.0 and 29.0 m, its
 * margin straight there, with a rounded shoulder ahead of that run and a
 * cone astern of it. Each is now a seed (`stalkedPod` `full` and `fall`):
 * one fullest station 11.00 m across, at 0.36 of the way from head to
 * point (`full`, the profile's one maximum), a rise to it and a fall from
 * it with no straight run between. Each pod is within 0.02 m of its
 * fullest for 3.1 m, of 35.0 to starboard and of 29.0 to port, a stretch
 * centred at 0.39 of the run, and the beak is the pod's own taper: the
 * starboard reads 6.90 m across 6 m from its point, 5.10 m at 4 m and
 * 2.74 m at 2 m. The profile was drawn in 2D first and tabled against the
 * bar (2D STUDY). In the law's words each is one large part that "tapers
 * to a point", "sweeps its tip aft of its root", by 42.0 and 36.0 m, and
 * "leaves open water between itself and the body", 6.4 to 26.1 m of it.
 * The petiole is one curve with no straight run and no elbow, 12.4 m
 * along its midline and bowed 1.9 m off its chord, leaving the flank 70°
 * off the keel line and arriving running aft; the pod's section is an
 * ellipse 11.00 m across and 8.25 m deep at its fullest; and the pair is
 * unequal, 35.0 and 29.0 m, with its cells 6.3 and 6.9 m apart. The
 * petiole is still a tube of one width, 2.6 m, bent through about 70°,
 * and a review read the pair as hoses: that reading is owned, and this
 * build tapers neither.
 *
 * THE RACK IN THE CONN VIEW, and how this file reads the third rule. The
 * rule is headed "No bristled edge" and says "No rank of three or more
 * small parts runs along a flank." An edge is the outline's, so this file
 * reads a rank on the outline: three or more small parts down one flank
 * that stand on the hull's outline or clear of it, from above or from the
 * conn view at its home pitch. That is this file's reading and not the
 * rule's words. By it a part that lies wholly inside the outline is in no
 * rank, whatever line it makes with its neighbours, and the cells and the
 * lamps are both read by it (A RANK IN RELIEF and THE LIGHT, below).
 *
 * The conn view is read at its home pitch only, 55° below the horizontal
 * (`HOME_PITCH_DEG`, packages/frontend/src/game/PerspectiveView.ts). The
 * camera pitches from 10° to 88° on a map (`PITCH_MIN_DEG` and
 * `PITCH_MAX_DEG` there), and from −60°, looking up, in the free-water
 * study (`STUDY_PITCH_MIN_DEG`), which this file does not read. Under 55°
 * parts of this hull stand outside its silhouette. It was read again on
 * 5 December 2026 on a raster: every part drawn orthographic at 0.02 m a
 * pixel against the silhouette of `pod_body` and the two pods, the hull
 * turned to twelve bearings 30° apart, at 55, 50, 45, 35 and 20° of
 * pitch. At bearing 0° the camera is on +Z, off the starboard beam; at
 * 90° it is astern, and at 180° on −Z. A margin is the distance from a
 * part's nearest pixel to the nearest water, and a part stands outside
 * when a pixel of it is off the silhouette.
 *
 * - **At 55°**, at every one of the twelve bearings, all 52 other parts
 *   lie wholly inside the silhouette. The least margin is 0.20 m: a cup's
 *   at bearing 30° and a lid's at 210° and at 330°.
 * - **At 50°** a cup or a lid stands outside from six of the twelve
 *   bearings, 0°, 30°, 150°, 180°, 210° and 330°: one or two parts at a
 *   bearing, the farthest 0.12 m off the silhouette. From the two beams
 *   it is `cell_s3_lid`, by 0.04 m from +Z and 0.03 m from −Z.
 * - **At 45°** cups and lids stand outside from ten of the twelve, and a
 *   thorn from two: up to six parts at one bearing, the farthest 0.32 m.
 *   From +Z they are each pod's two end cups and its after lid, three
 *   parts down one pod: read at 45°, a rank by this file's reading.
 * - **At 35°** photophores, growth rings, the spine-gun, an eye, a keel
 *   ring and the keel too: up to 17 parts, the farthest 1.18 m.
 * - **At 20°** the cells' floors and the gun's knuckle too: up to 31 of
 *   the 52, the farthest 2.34 m.
 *
 * The block has "the lids standing open upward", and the first build
 * stood seven lids of membrane open 1.35 rad on cups 1.31 m proud of the
 * pods. On a raster of that file at 55°, every lid stood out of the
 * silhouette, 1.46 to 1.59 m² of its 3.11 and 1.74 to 1.88 m clear,
 * and every cup with it, 0.90 to 1.41 m²: seven tabs in two rows over the
 * pods' far edges. On the raster of this file at 55°, by part, from the
 * two beams:
 *
 * - **The lids lie on the pods' backs.** The first build's lids, standing
 *   open upward, stood over the pod's outline from the side. Fallen right
 *   back each lies abaft its cup, its top 0.20 to 0.22 m over the cup's
 *   lip at the hinge and its after edge in the crown. This is a departure
 *   from the block's words and is declared below. The lids' nearest edges
 *   are 1.06, 1.11, 0.97 and 0.28 m inside the silhouette to starboard
 *   and 1.14, 1.06 and 0.40 m to port from +Z, and within 0.01 m of those
 *   from −Z.
 * - **The cups are let into fuller pods.** 4.23 m across where the first
 *   build's were 5.25, their lips 0.61 m proud where they were 1.31, in
 *   pods 11.00 m across and 8.25 m deep at their fullest where they were
 *   8.0 to 8.4 m and 4.8 to 5.0 m. The cups' nearest edges are 0.31,
 *   0.89, 0.84 and 0.35 m inside to starboard and 0.42, 0.90 and 0.48 m
 *   to port from +Z, and 0.38, 0.82, 0.76 and 0.39 m and 0.47, 0.80 and
 *   0.52 m from −Z: the end cells, where a seed is narrower, are the
 *   least. A floor under the pod's crown is sealed inside the pod, so the
 *   lip stays 0.61 m proud and the floor 0.14 m over the crown.
 * - **Every photophore is inside**, by 1.30 m and more: THE LIGHT.
 *
 * Of the rest, the rings' nearest edges are 0.22 to 0.58 m inside from +Z
 * and 0.32 to 0.59 m from −Z, the thorns' 2.83 m and more, the eyes'
 * 3.00 m and more and the spine-gun's 2.82 m.
 *
 * A RANK IN RELIEF, owned. Inside the silhouette the cells are a line of
 * fittings all the same. The starboard pod carries eight down its back, a
 * cup and a lid by turns, their centres 2.67 to 3.48 m apart, and the
 * port pod six, 2.66 to 4.06 m apart, each of ridge on a pod of chitin.
 * By this file's reading of the third rule they are in no rank: every one
 * lies inside the outline, by 2.31 m and more from above and by 0.20 m
 * and more from the conn view at its home pitch, at the twelve bearings
 * measured. The cells are in relief and in value and not in the outline,
 * which is as far as this build takes it.
 *
 * THE COUNT OF SEVEN lives in that relief and does not read at the floor.
 * What the floor test reads is the baked alpha, 0.5 px to the metre, and
 * it carries each pod as one seed 5.5 px across at its fullest; a cup
 * 4.23 m across is 2.1 px on it and a lid 1.2 by 1.5 px. Four cells
 * against three reads there as the starboard pod's 6.0 m, 3.0 px, and as
 * nothing else.
 *
 * THE RINGS. A ring is a flat hoop rolled and tilted off its station
 * (`growthRings` `wobble`), which lifts its rim by that share of its
 * radius. The first build tilted each 0.03 rad, 0.66 m on the widest, and
 * let it in 0.16 m by its own station's radius, and the review found them
 * standing out of the skin: by that tilt forward, and at the after two by
 * the shell itself, whose half-beam draws in by more than a metre to the
 * metre there, so a ridge 1.2 m long seated by its middle stood out at
 * its after end. Each is now tilted 0.02 rad, 0.44 m on the widest, and
 * seated by the narrowest station it reaches, its ridge's half-length and
 * its tilt either side of its own, less the tube and one and a half times
 * the tilt. All five are inside by the three readings above.
 *
 * FIVE RINGS, the block's "five shell plates behind it". The build before
 * this one had four, at x = +14, +8.5, +2.5 and −3.5, and its header said
 * a fifth could not stand. It had tried one only abaft the fourth, at
 * x = −5 to −9 under the steep after edge, where a ring seated inside the
 * skin gives up its stand. The review built five on a closer pitch, at
 * x = +14, +9, +4, −0.5 and −4.5, all forward of that edge, and was right.
 * This file takes that set and moves its last two. With the fourth ring
 * at −0.5 `contacts.mjs` read 81 pairs, `growth_ring_3` with
 * `keel_ring_4` among them, a ring crossing a keel ring under the belly;
 * at −0.9 it reads 80 and no ring meets a keel ring. The fifth is at
 * −4.6. The five are 5.0, 5.0, 4.9 and 3.7 m apart, the last stands
 * 0.46 m on the crown where the first stands 0.97 m and shows over 16.9 m²
 * where the first shows 31.4 m², and no ring meets a thorn or a
 * photophore.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs thurible-pelagia` read
 * the baked map on 4 December 2026: mirror 0.955; fill 0.42; no waist; no
 * forked reach; one part a side standing 4 m clear, 26.0 m to port and
 * 30.7 m to starboard; nearest plan the Commune's Abyssal Submersible at
 * 0.728, its nearest kin, under the 0.85 at which two kinds read as one,
 * then the Cruiser at 0.622 and the Sower at 0.587. The nearest of
 * another navy's is the Consortium's Thurible at 0.622, then the Knights'
 * at 0.602: 0.106 under the Submersible, where the margin asked is 0.03.
 * The Directorate's Thurible, the hull this block pairs with, reads
 * 0.496. What the measure asks of the shape is in pelagia.mjs, over the
 * builders: a stalk under 3.15 m here, and the two petioles read 2.46 m
 * square to their own run.
 *
 * Sliced by hand over all of the length, the plane section of `pod_body`
 * every 0.25 m: the beam only rises from the stern to x = +16 and only
 * falls from there to the bow, and no station of 420 reverses by a
 * centimetre. The measure's own body, from x = −17.1 to +52.1, keeps a
 * stub of each petiole where it leaves the flank and reads 43.0 m across
 * at x = +5.4 to +5.9 and 42.0 m at +6.6 to +7.6, wider again forward of
 * that: a dip of 1.0 m, 2 % of the bulge beside it, where a notch the law
 * names starts at 10 % and the measure counts one at 4.4 m.
 *
 * NOT A RAY. A shield with a whip astern invites the reading, so in the
 * outline's own terms, measured. A ray's plan is a disc as wide as it is
 * long or wider, widest across its wings, with a whip astern and nothing
 * beside it. Here the shield is 68.6 m long, from x = −16.11 to the bow,
 * and 44.0 m across: 1.56 times as long as it is wide, fullest at 35 % of
 * the length and drawn to a bow 11.44 m across 4 m from its point. The
 * plan is not widest across the shield. Cut at stations 0.1 m apart it is
 * widest across the pods' outer margins, 65.0 m at x = −13.6, and within
 * 0.5 m of that from 59 to 69 % of the length, abaft the shield's
 * fullest, where the shield has drawn in to 22.88 m, at x = −9.2, and
 * less. The pods
 * with their petioles are 323 and 272 m² from above beside a plan of
 * 2,817 m², a fifth of it, each 11.00 m across at its fullest beside a
 * tail under 3.4 m. From x = −14 aft a station of the plan is three
 * things with water between: the tail on the keel and a pod either side
 * of it, 20 m of water between. And the back carries six thorns on its
 * crown and a gun laid forward, the pods seven wells.
 *
 * A COPEPOD WITH ITS EGG SACS, owned. A review read the plan as that
 * animal, a shield with a thin tail and a sac trailing either side of it,
 * and at the floor the reading stands. What the outline has to set
 * against it is this: each pod roots on the shield's flank at x = +6,
 * 44 % of the length from the bow and 22.1 m forward of where the tail
 * begins, on a petiole 12.4 m long, lies with 19.8 to 26.1 m of water
 * between it and the tail, and the two are 595 m² of a 2,817 m² plan,
 * 21 %.
 *
 * THE ABYSSAL SUBMERSIBLE AND THE SOWER. This hull's nearest plan is the
 * Commune's Abyssal Submersible at 0.728, where the first build's beaded
 * pods read 0.755 and the build before this one's bars 0.734. The
 * Submersible's own nearest is still the Cruiser at 0.797, with this hull
 * second. Both are a full body with one pair trailing and a spine astern,
 * and three things tell the pair apart at the floor, 0.5 px to the metre.
 * The Submersible's pair are leaves 7.5 m across at their widest, laid
 * back along its after flank and ending forward of its seed's tail point
 * (hulls/abyssal-submersible-pelagia.mjs); these are pods 11.00 m across
 * at their fullest, 5.5 px, and 17.5 and 14.5 px from head to point,
 * lying along the keel 27 m off it. Its pair lies beside its body; these
 * lie astern of the shield for their after 19.9 and 13.9 m, beside the
 * tail with 20 m of water inboard of them. And its seed is 0.37 of its
 * length across where this plan is 0.62 across its pods and its shield
 * 0.42. The Sower is the hull the old plan crowded: on main this hull
 * read 0.80 to it. Now the Sower's nearest four are the Bower at 0.808,
 * the Consortium's Thurible at 0.781, the Harvester at 0.709 and the
 * Consortium's Bulwark at 0.650, then the Knights' Thurible and the
 * Abyssal Submersible at 0.643, and this hull reads 0.587 to it. The
 * Sower's margin over another navy's nearest is 0.027, as it was: that is
 * the Consortium's hull and not this one. No two Commune kinds read over
 * 0.85 on the table of 74: the highest are the Bower and the Sower at
 * 0.81, the Harvester and the Bower at 0.81 and the Cruiser and the
 * Abyssal Submersible at 0.80.
 *
 * 2D STUDY. The study's rasters are not kept in the repository: its
 * figures, here and wherever this header quotes them, are the author's
 * record and not a reading a command reproduces. The plan was drawn in 2D
 * and read against the live roster before a part was rebuilt, twice. With
 * both pods smooth bars 8.8 m across it predicted mirror 0.941, the
 * Abyssal Submersible at 0.740 and the Consortium's Thurible at 0.625,
 * 0.114 apart, and that build's bake read 0.962, 0.734 and 0.628, 0.106
 * apart. One trap it found: a pod of 36 m with its head at x = −3 fell
 * out of the measure's count of parts standing clear, its centroid astern
 * of the stripped body's span, and the plan read no accent. The heads are
 * at x = −1 and the pods 35 and 29 m.
 *
 * The seed pods were drawn the same way, against the bar as built. Each
 * row below is a pod's fullest beam, the share of its run that falls at
 * and the exponent of the fall astern of it; then the mirror, the Abyssal
 * Submersible, the Cruiser, the Sower, the Consortium's Thurible, and the
 * margin of the Submersible over that last. Every row read no waist, one
 * part a side standing clear and no band broken.
 *
 * - The bar as built: 0.943, 0.742, 0.628, 0.587, 0.628, margin 0.115.
 * - 8.8 m, 0.35, 2.0: 0.949, 0.755, 0.634, 0.600, 0.636, margin 0.119.
 * - 9.6 m, 0.35, 2.0: 0.951, 0.748, 0.633, 0.600, 0.635, margin 0.113.
 * - 9.6 m, 0.40, 2.5: 0.949, 0.741, 0.628, 0.597, 0.629, margin 0.112.
 * - 10 m, 0.38, 2.5: 0.961, 0.737, 0.627, 0.604, 0.632, margin 0.105.
 * - 10 m, 0.45, 2.2: 0.960, 0.736, 0.625, 0.605, 0.631, margin 0.105.
 * - 10.4 m, 0.35, 2.0: 0.953, 0.742, 0.633, 0.595, 0.631, margin 0.111.
 * - 11 m, 0.40, 2.5: 0.958, 0.729, 0.622, 0.596, 0.626, margin 0.103.
 *
 * What is built is the last row's beam, 11 m, since it is the fullest
 * and reads the Submersible lowest, with its fullest station at 0.36 of
 * the run and a fall of 3.2 (`POD` `full` and `fall`), where the row has
 * 0.40 and 2.5: the cells decided those two, since a seed fuller toward
 * its ends holds its end cells further inside its edge. The bake of the
 * hull as built reads mirror 0.955, the Submersible 0.728, the Cruiser
 * 0.622, the Sower 0.587 and the Consortium's Thurible 0.622, 0.106
 * apart, and on the raster at 0.02 m a pixel, at 55° from the two beams,
 * the cups lie 0.31 m and more inside and the lids 0.28 m.
 *
 * WHAT THE BLOCK SAYS THAT THIS HULL DOES NOT BUILD AS WRITTEN, each a
 * departure, declared:
 *
 * - **"the lids standing open upward because up is the way this hull
 *   fires"**. The lids lie open on the pods' backs, fallen right back
 *   on their hinges. Up is still the way it fires, and nothing stands
 *   over a well. THE RACK IN THE CONN VIEW has the measure that decided
 *   it.
 * - **"the charge rack let into the back"**. Into the pods' backs, and
 *   not the shield's. "a rank of walking limbs down each flank", grown
 *   as the law grows them, is one pair; seven cups on a bare back left
 *   the plan a shield with nothing trailing; so the one pair the law
 *   allows carries the cells: "open-topped cells in two ranks", a rank
 *   a pod, four to starboard and three to port as main's two ranks
 *   were. A censer hangs from what carries it.
 * - **"a rank of walking limbs down each flank ahead of them, paired
 *   across the keel and folded forward, standing clear of the shell"**.
 *   One pair, the pods, paired across the keel at one station and
 *   standing clear of the shell, but trailing aft: the second rule's
 *   large parts have their tips abaft their roots.
 * - **"a claw reaching ahead of the head either side of it and open
 *   water between, the port claw the crusher and the larger"**. No
 *   claws. The pair reaching ahead of the head is the Directorate's
 *   reach, which is that navy's rule.
 * - **"five shell plates behind it, each overlapped by the plate ahead
 *   and narrower than it, a waist at every join … so the plan is a shield
 *   tapering to a tail by scallops"**. No lap, no waist and no scallop:
 *   five rings make the head shield and five plates in value, and none in
 *   the outline (THE RINGS). This one is a shield and its tail.
 * - **"spines off the rims of the last two plates at different stations
 *   each side"**. None: spines off a rim are small parts standing off the
 *   outline in a rank along a flank, which the third rule refuses.
 * - **"rows of photophores on the plates' flanks near their rims"**. A
 *   row down each flank, five to port and four to starboard, on the
 *   plates' flanks and not near their rims: each is 0.66 of the half-beam
 *   off the keel and 4.1 to 6.7 m inside the outline from above. THE
 *   LIGHT.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The rostrum and the telson are the body's points.**
 * - **The lids are ridge, not membrane.** Main's lids and the first
 *   build's were `algae_membrane`, the navy's pale skin. Lying face up
 *   they would be seven pale tabs in two rows on a hull whose every
 *   other part is dark, and the block has "the cells dark". In ridge
 *   they are a step off the pod's chitin, and `algae_membrane` leaves
 *   the file.
 * - **No hinge part.** The build before this one set a knuckle of ridge
 *   on each cup's after lip, `cell_*_node`. On that build's file, at
 *   32d9de64, each was the topmost part over 0.06 m² of the 0.45 m² it
 *   covers in plan, by rays down on a 0.01 m grid. So the seven are gone
 *   and each lid meets its cup's after lip (`chargeCups` `node: false`).
 * - **One of the pair is the larger by a cell.** The starboard pod is
 *   6.0 m longer from head to point, 3.0 px at the floor, which is the
 *   accent. The port pod is not the starboard's mirror less a cell: it is
 *   the same seed drawn over 29 m, fullest at x = −11.44 where the
 *   starboard is at −13.6, and its cells are at a pitch of 6.9 m from
 *   x = −6.7 where the starboard's are at 6.3 m from −7.0, so its three
 *   stand 0.3 m forward of the starboard's first and 0.3 and 0.9 m abaft
 *   its second and third, a pod grown at its own pitch (`chargeCups`
 *   refuses a mirrored pair).
 * - **The spine-gun is to port and the thorns start to starboard**; the
 *   block gives "off the centreline" and "by turns".
 * - **Nine photophores**, where main had fifteen: THE LIGHT.
 * - **What went.** The six lobes, their five rings and the husk rim;
 *   `rostrum` and `stem_tail`, the two cones; the four rim thorns; the
 *   eight folded limbs, forty parts; six of the fifteen photophores;
 *   `algae_membrane` from the file. From the first build: the beading,
 *   and `beadedPod` and `beadedProfile` from factions/pelagia.mjs, which
 *   nothing else called.
 * - **What moved, declared.** The seven cells, from the shield's back to
 *   the pods. Their cups are 4.23 m across where main's were 6.6 m,
 *   0.61 m proud where they were 2.4 m, and their lids 2.4 by 3.0 m
 *   lying back where they were 5.9 by 5.3 m standing. The back carries
 *   six thorns where the rack left it none.
 * - **What it cost, declared.** 55 parts where there were 111 and 4,906
 *   triangles where there were 5,510. The baked map is 420 by 260 px
 *   where it was 420 by 261, and the plan 2,817 m² where it was 3,141 m²,
 *   counted on the baked albedo's alpha at 128 of 255 and over. The model
 *   is 24.17 m from keel to top where it was 31.93 m, and the mean of the
 *   rim wash term, 0.55 (1 − h)³ (packages/frontend/src/game/bake.ts), is
 *   0.027 where it was 0.041. This variant carries no generated outline:
 *   the kind's is cut from the Directorate's file. It has no membrane
 *   part, so no blade to the client's High surface, as none of main's
 *   seven lids was.
 *
 * THE VALUE. None of the plan is brighter than a linear luminance of
 * 0.1 on the baked albedo, where 0.015 of main's was, 47 m² of 3,141:
 * the lids' edges were what was pale, and the lids are ridge. The
 * checklist's fourth question (docs/asset-prompts-3d.md "Consistency
 * checklist"), "Would it still read as a black shape against black
 * water when running silent?", is answered by that count.
 *
 * THE LIGHT. SIG 16 is the glow table's second band, "Dim accent-colour
 * running lights along the hull line", and the block's "rows of
 * photophores on the plates' flanks near their rims in a pattern that
 * repeats on neither side, the cells dark": nine buds of `bio_light`, a
 * row down each flank of the shield. To port five: `bud_port_a_p0..2` on
 * the head shield at x = +35.0, +27.0 and +18.9, and `bud_port_b_p0..1`
 * on the first and the third plate behind it at x = +11.4 and +1.65. To
 * starboard four: `bud_stbd_a_s0..1` on the head shield at x = +31.5 and
 * +22.95, and `bud_stbd_b_s0..1` on the second and the fourth plate at
 * x = +6.4 and −2.6. Each is 0.66 of the half-beam off the keel, 11.3 to
 * 14.5 m, 1.3 by 1.4 m across and 0.66 to 0.70 m over the skin at its
 * top, dropped onto the body's facet under it and tilted with it
 * (`rimBuds`). No two are at one station, and the lamps of a row are 7.5
 * to 9.8 m apart to port and 8.5 to 16.5 m to starboard, so the pattern
 * repeats on neither side. The cells, the pods and the petioles carry no
 * lamp (docs/models-plan.md §3.2 rule 4).
 *
 * A LINE INSIDE THE OUTLINE. The band's noun is a line of lights along
 * the hull, and by this file's reading of the third rule (THE RACK IN THE
 * CONN VIEW) a lamp that lies inside the outline is in no rank, so the
 * line is built. Every lamp lies wholly inside the body's outline from
 * above, by 4.06 to 6.68 m, and wholly inside the silhouette of the body
 * and its pods from the conn view at its home pitch, at each of the
 * twelve bearings. From +Z, port the far flank,
 * the port five are 1.30, 1.97, 2.18, 2.11 and 1.71 m inside and the
 * starboard four 6.47 m and more. From −Z, starboard the far flank, the
 * starboard four are 1.62, 2.09, 2.13 and 1.39 m inside and the port five
 * 6.34 m and more. The first build's twelve stood at 0.84 of the
 * half-beam on the head shield, and the build before this one carried
 * four, two a flank, having read three lamps down a flank as a rank
 * wherever they lay. That is withdrawn: the file reads the rule on the
 * outline, once, for the cells and for the lamps.
 *
 * Resting strengths against main's: `bio_light` burns at 0.3, as main's
 * fifteen did, and the conn view keeps that as each lamp's resting glow
 * (rosterModels.ts `recolor`). The audit reads 11.1 m² facing up from
 * nine lit parts and names none hidden or floating. The bake at
 * E(16) = 1.41 reads a raw E of 1.98 and applies ×0.716, where the build
 * before this one, four buds, read 1.11 and ×1.269, the first build,
 * twelve, 3.55 and ×0.398, and main's 3.77 and ×0.375; the gain is 46 times
 * the ×1/64 floor and an 89th of the ×64 cap.
 *
 * THE BAND IS KEPT, in energy and in its words. In energy: the bake
 * brings the map to the band's E, and it has nine buds lit over 14.0 m²
 * of the baked plan to do it with, where main's fifteen were lit over
 * 29.2 m². In its words: "running lights along the hull line" are a row
 * of five down the port flank, 33.4 m from its first lamp to its last,
 * and a row of four down the starboard, 34.1 m, on a shield 68.6 m long.
 * At the floor a bud 1.3 to 1.4 m across is 0.7 px.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs thurible-pelagia`): 80
 * pairs meet and every one is a mount: the body with each ring, thorn,
 * eye and photophore, the spine-gun and its knuckle, the keel and its
 * rings, and each pod, at its petiole's root; each body ring with the
 * keel where they cross under the belly; the keel with its rings; the
 * spine-gun with its knuckle; each pod with its cells' cups, floors and
 * lids; and in each cell the cup with its floor and with its lid. No
 * photophore meets a ring or a thorn, and no ring meets a thorn or a keel
 * ring. Nothing is sealed inside another part: every part's vertices were
 * tested by ray parity against every closed part, the eyes, the spine-gun
 * and its knuckle, the thorns, the floors, the lids, the keel and the
 * photophores, and against the body and the two pods. The largest share
 * of a part's vertices inside those, by class: the spine-gun 6 of 7, its
 * butt's six in the knuckle and its point 8 m clear; a keel ring 17 of
 * 21, in the body and the keel with its crest outside; a body ring 30 of
 * 48, in the body and the keel; a floor 14 of 23, in its pod with its
 * crest outside; an eye 7 of 12; the knuckle 6 of 12; the keel 14 of 30;
 * a cup 20 of 45, its foot in its pod; a thorn 9 of 37; a lid 2 of 16; a
 * photophore 1 of 12; a pod 14 of 433; the body 13 of 502.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `charge_pod_p`,
 * `cell_p*`, `eye_p` and `bud_port_*` are at −z, and the spine-gun is
 * to port.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list; it reads 2.38 m over 39 panels. A pod is a merged buffer, which
 * that measure cannot read, so `stalkedPod` cuts its lathe on the rule
 * for its beam as pressed and its petiole at the rule's count for a
 * tube.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 105;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

/** How the photophores burn (the header): main's figure, kept. */
const BUD = 0.3;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const light = pelagia.ink.bioLight(BUD);

const root = new THREE.Group();
root.name = 'commune_thurible';

/**
 * The body's knots, `[x, r]` stern first: a shield 44 m across, fullest
 * forward of amidships, its bow drawn to the rostrum's point, and its after
 * edge drawn in to a tail that runs out to the stern as the telson.
 */
const SQUASH = 0.4;
const W = 44;
const PROFILE = pelagia.fairedProfile(
  [
    [STERN, 0],
    [-36.5, 0.9],
    [-14, 1.7],
    [-11, 0.2 * W],
    [-4, 0.38 * W],
    [8, 0.48 * W],
    [16, 0.5 * W],
    [28, 0.46 * W],
    [40.5, 0.3 * W],
    [48.5, 0.13 * W],
    [BOW, 0],
  ],
  3
);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The body's back at `(x, z)`, on its facets as cut. */
const back = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// "a broad domed head shield, the widest plate, … and five shell plates
// behind it", in value: five growth rings round the one body where the
// five joins are, let inside the skin at the beam so the outline from
// above is the body's own, and pressed less than it so they stand over
// the back. All five are forward of x = -5, where the after edge starts
// to draw in by a metre to the metre: a ring under that edge does not
// stand (the header, THE RINGS).
const RING = { tube: 0.45, wobble: 0.02 };
const RINGS = [14, 9, 4, -0.9, -4.6];
/**
 * A ring's own radius: the body's at the narrowest station the ring
 * reaches, its ridge's half-length and its tilt either side of its own,
 * less the tube and half as much again as the tilt lifts its rim by, the
 * wobble's share of its radius. The after plates draw in by more than a
 * metre of half-beam to the metre, and a ring seated by its own station
 * alone stood out of the skin at its after edge (the header).
 */
const ringR = (x) => {
  const tilt = RING.wobble * rAt(x);
  const reach = RING.tube + tilt;
  return Math.min(rAt(x - reach), rAt(x), rAt(x + reach)) - RING.tube - 1.5 * tilt;
};
pelagia.growthRings(root, ridge, {
  stations: RINGS.map((x) => [x, ringR(x)]),
  squash: SQUASH * 1.15,
  tube: RING.tube,
  wobble: RING.wobble,
  ring: { rise: 0.45 },
  cut,
});

// "two unequal eyes on its shoulders": two buds of ridge at one station,
// the starboard the larger.
const EYE = { x: 31, f: 0.5 };
for (const [name, sgn, r] of [
  ['eye_s', 1, 1.7],
  ['eye_p', -1, 1.25],
]) {
  const z = sgn * EYE.f * rAt(EYE.x);
  pelagia.bud(root, ridge, { name, x: EYE.x, y: back(EYE.x, z) - 0.2, z, r, squash: 0.7, cut });
}

// "one small spine-gun off the centreline ahead of the rack, laid
// forward": 5.5 m to port on the forward slope, the knuckle sunk in the
// shell at +31 and the point at +39.
pelagia.spineGun(
  root,
  { knuckle: ridge, spike: ridge },
  { x: 31, y: back(31, -5.5) + 0.3, z: -5.5, r: 0.6, length: 8, cut }
);

// "a spine on the crest of each plate leaning to port and to starboard by
// turns": six thorns, one on the crown of the head shield and one on each
// of the five plates behind it, each between its plate's rings.
pelagia.backThorns(root, ridge, {
  crown: back,
  thorns: [
    { x: 22, z: 0.7, length: 4.6, curl: [0.08, 0.22] },
    { x: 11.2, z: -0.7, length: 4.2, curl: [0.1, 0.18] },
    { x: 6.3, z: 0.6, length: 3.8, curl: [0.06, 0.24] },
    { x: 1.5, z: -0.6, length: 3.5, curl: [0.1, 0.2] },
    { x: -2.85, z: 0.5, length: 3.1, curl: [0.07, 0.22] },
    { x: -9, z: -0.4, length: 2.6, curl: [0.09, 0.18] },
  ],
  r: [0.75, 0.1],
  sink: 0.8,
  rake: -0.3,
  steps: 6,
  cut,
});

// The charge rack, as the law grows it: the cells carried in a seed pod off
// each flank on a petiole, four to starboard and three to port, each pod
// one smooth part, fullest at 0.36 of the way from its head (`POD.full`)
// and falling each way, to its head and to its own point. They are the
// rank of walking limbs too, grown as the one pair the law allows.
const POD = {
  root: 6,
  in: 1.5,
  y: 0.6,
  head: [-1, 1.2, 27],
  beam: 11,
  full: 0.36,
  fall: 3.2,
  squash: 0.75,
};
const pod = (name, sgn, length) =>
  pelagia.stalkedPod(root, chitin, {
    name,
    root: [POD.root, POD.y, sgn * (rAt(POD.root) - POD.in)],
    head: [POD.head[0], POD.head[1], sgn * POD.head[2]],
    length,
    beam: POD.beam,
    full: POD.full,
    fall: POD.fall,
    squash: POD.squash,
    stalk: { width: 2.6, square: 0.6, into: 1.5, steps: 12 },
    cut,
  });
const PODS = {
  s: pod('charge_pod_s', 1, 35),
  p: pod('charge_pod_p', -1, 29),
};

// "open-topped cells in two ranks, each a round well with a hinged lid": a
// cup let into each pod's crown, its lip 0.6 m proud, and its lid fallen
// right back from the after lip to lie on the pod's back abaft it.
// Up is the way this hull fires and nothing stands over a well; a lid
// standing open stood out of the pod's outline from the conn view's side
// (the header, THE RACK IN THE CONN VIEW). Each pod spaces its cells at its
// own pitch, a cup and its lid to a pitch. No knuckle: under a lid laid
// back it was the topmost part over 0.06 m2 of plan (the header).
const CUP = { r: 1.9, proud: 0.6, depth: 0.65 };
const LID = { t: 0.25, length: 2.4, width: 3.0, rest: 0.05 };
const CELLS = { s: { first: 6.0, pitch: 6.3, count: 4 }, p: { first: 5.7, pitch: 6.9, count: 3 } };
const cellsOf = (side) =>
  Array.from({ length: CELLS[side].count }, (_, i) => ({
    side,
    x: POD.head[0] - CELLS[side].first - CELLS[side].pitch * i,
    z: POD.head[2],
  }));
const podBack = (x, z) => (z > 0 ? PODS.s : PODS.p).back(x, z);
/**
 * How far a lid has fallen: past a half turn by the fall from its hinge on
 * the after lip to the pod's crown under its after edge, which is lower
 * the further aft the cell is on a pod that draws down to a point.
 */
const lidOpen = ({ at: [x, y, z] }) => {
  const hinge = [x - CUP.r + 0.2, y + CUP.proud + 0.1];
  let past = 0;
  for (let i = 0; i < 8; i++) {
    const under = podBack(hinge[0] - LID.length * Math.cos(past), z);
    past = Math.asin((hinge[1] - LID.t / 2 + LID.rest - under) / LID.length);
  }
  return Math.PI + past;
};
pelagia.chargeCups(
  root,
  { cup: ridge, floor: chitin, lid: ridge },
  {
    crown: podBack,
    cells: [...cellsOf('s'), ...cellsOf('p')],
    r: CUP.r,
    wall: 0.35,
    proud: CUP.proud,
    sink: 0.8,
    sag: 0.3,
    throat: 0.35,
    swell: 0.25,
    depth: CUP.depth,
    node: false,
    lid: { t: LID.t, open: lidOpen, length: LID.length, width: LID.width },
    cut,
  }
);

// "a ribbed pressure keel under all of it": a ridge spindle under the
// belly that follows it, six growth rings along it.
const keelAt = (x, hb, hh, sink) => [x, hb, hh, -back(x, 0) - hh + sink];
pelagia.grownKeel(root, ridge, {
  stations: [
    [30, 0, 0, -back(30, 0) + 0.3],
    keelAt(24, 1.1, 1.3, 1.0),
    keelAt(14, 1.5, 1.6, 1.0),
    keelAt(4, 1.6, 1.7, 1.0),
    keelAt(-4, 1.4, 1.5, 0.9),
    [-11, 0, 0, -back(-11, 0) + 0.3],
  ],
  rings: { count: 6, proud: 0.3, rise: 0.6, halfWidth: 0.5, inset: 5 },
  cut,
});

// "Dim: rows of photophores on the plates' flanks near their rims in a
// pattern that repeats on neither side": the band's running lights along
// the hull line, a row down each flank at 0.66 of the half-beam, five to
// port and four to starboard, no two at one station and none on a ring.
// Every one is inside the body's outline from above and from the conn
// view's side (the header, THE LIGHT).
const rim = (x) => rAt(x);
const LAMP = { at: 0.66, r: 0.8, squash: 0.55 };
[
  ['bud_port_a', { p: { from: 35, pitch: 8, count: 3 } }],
  ['bud_port_b', { p: { from: 11.5, pitch: 9.75, count: 2 } }],
  ['bud_stbd_a', { s: { from: 31.5, pitch: 8.5, count: 2 } }],
  ['bud_stbd_b', { s: { from: 6.5, pitch: 9, count: 2 } }],
].forEach(([name, ranks]) =>
  pelagia.rimBuds(root, light, { rim, crown: back, name, ranks, ...LAMP, on: ['pod_body'], cut })
);

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'thurible-pelagia.glb');
