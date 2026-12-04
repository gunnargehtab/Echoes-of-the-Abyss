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
 * stern at −52.5, 62.80 m across the pods' outer margins and 24.17 m
 * from the keel's lowest ring to the highest thorn's point. 56 parts,
 * 4,626 triangles, three materials: `chitin_hull`, `growth_ridge` and
 * `bio_light`.
 *
 * Every figure here was read off the built file on 4 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; the body's beam as the plane section of `pod_body` at
 * y = 0, every 0.25 m of the length; a pod's beam, a margin or a stretch
 * of open water by rays down through the part; a height over the back by
 * a ray down onto the body or the pod; a depth inside the skin by a ray
 * along z from a ring's vertex to the body; a petiole square to its own
 * run; a station as a share of the length from the bow.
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
 *   either side, 3.2 m across to starboard and 2.0 m to port, standing
 *   1.0 and 0.7 m over the back. Their outer edges are 11.2 and 10.6 m
 *   off the keel where the body is 19.1 m: inside the outline.
 * - **Six thorns**, `back_thorn_0..5`: one on the crown of the head
 *   shield and of each of the three plates behind it and two on the last
 *   plate, rooted at x = +22, +11.2, +5.4, −0.6, −6.3 and −11.2, raked
 *   forward and curled to starboard and to port by turns, their points
 *   4.6, 4.0, 3.6, 3.2, 2.7 and 1.9 m over the back and 0.8 to 1.7 m off
 *   the keel (`backThorns`). They are the block's six crests, 4.9 to
 *   10.8 m apart down the crown; the join that parted the last two is
 *   gone (THE RINGS).
 * - **Four growth rings** round the body at x = +14, +8.5, +2.5 and −3.5,
 *   which make the head shield and four plates behind it, the last
 *   running from the fourth ring to the tail. Ridges 1.2 to 1.6 m long,
 *   pressed less than the body so they stand 0.98, 0.90, 0.77 and 0.56 m
 *   over the back on the crown line at their stations and as much under
 *   the belly there, and show over 31.4, 28.9, 25.1 and 19.5 m² from
 *   above (`growthRings`). Each is inside the skin at the beam: the least
 *   any vertex within a metre of the axis's height lies inside the body
 *   along z is 0.54, 0.70, 0.73 and 0.73 m, and from above the body's
 *   outline stands 0.72 to 0.89 m outside each ring's at every station
 *   the ring reaches. THE RINGS, below, says how they are seated and why
 *   there is no fifth.
 * - **The keel**, `keel` and `keel_ring_0..5`: a ridge spindle under the
 *   belly from x = +30 to −11 that follows it, 3.1 m across, its
 *   underside 2.0 to 2.2 m under the belly amidships, with six growth
 *   rings along it, the lowest at y = −11.21 (`grownKeel`).
 * - **One pair of charge pods at one station** (`stalkedPod`): each a
 *   smooth seed pod on a petiole, one part. The petiole is a tube 2.6 m
 *   through that leaves the flank at x = +6, its root's centre 1.50 m
 *   inside the skin at the beam, where the half-beam is 20.66 m, and
 *   0.6 m over the axis, runs out and aft and enters the pod's head at
 *   x = −1, 27 m off the keel and 1.2 m over the axis. The pod runs
 *   straight aft from there, one lathe 8.78 m across and 6.60 m deep,
 *   pressed to 0.75, its crown at y = +4.50 and its margins 22.6 and
 *   31.4 m off the keel. `charge_pod_s` is 35.0 m from head to point,
 *   at x = −36.0, and at its full beam from x = −4.45 to −29.05;
 *   `charge_pod_p` is 29.0 m, to x = −30.0, at its full beam from
 *   x = −4.45 to −24.25. Abaft its round head no station of either is
 *   wider than the one ahead of it: of the stations rays cut every
 *   0.1 m, none reverses.
 * - **The rack**, seven cells: `cell_s0..3` and `cell_p0..2`, each
 *   `_cup`, `_floor`, `_node` and `_lid` (`chargeCups`). A cup of ridge
 *   let into the crown of the pod, 4.23 m across its swell, its lip
 *   0.61 m over the crown and its foot 0.85 m under it; a floor of chitin
 *   3.18 m across, its crest 0.47 m under the lip and 0.14 m over the
 *   crown; a knuckle 0.78 m across on the after lip; and a lid of ridge
 *   2.38 m long and 3.00 m across, hinged on the knuckle and fallen right
 *   back, 0.26 rad past a half turn, to lie on the pod's back abaft its
 *   cup with its after edge 0.04 m into the crown. From above every cup is
 *   2.08 to 2.28 m inside its pod's edge, by the nearest water on a
 *   raster of the plan at 0.02 m a pixel: 2.08 m for `cell_s0_cup`, whose
 *   forward lip at x = −3.18 is ahead of the pod's full beam at −4.45,
 *   and 2.28 m for the other six. Across the pod alone, by rays along z,
 *   it is 2.25 m one side and 2.38 m the other for all seven. The cells
 *   are at x = −5.3, −11.8, −18.3 and −24.8 to starboard and −5.5, −12.7
 *   and −19.9 to port. A rack and not a tube: no cell has a muzzle, none
 *   faces forward, and nothing stands over a well.
 * - **Four photophores**, below.
 *
 * LARGE PARTS (docs/factions.md: "At most four fins, leaves or fronds
 * are large, each at least 15 % of the length"): two, the charge pods,
 * 35.0 and 29.0 m from head to point, 33.3 and 27.6 % of 105 m, and 43.2
 * and 37.2 m with their petioles. Each tapers to a point, has its point
 * 42.0 and 36.0 m aft of its root's station, and leaves open water
 * between itself and the body: rays down find 6.0 m between the body's
 * edge and a pod's inboard margin at x = −4, 10.9 m at −9, and 20.9,
 * 21.3 and 21.7 m to the tail at x = −14, −20 and −30.
 *
 * THE TELSON IS THE BODY'S OWN LATHE, and not a third large part. It is
 * the part `pod_body`, one lathe with the shield, on the keel line, and
 * the second rule binds fins, leaves and fronds. Measured as the measure
 * would take it: the body is under 3.15 m across, the 3 % of the length
 * the measure strips as too thin to be body, from x = −15.88 to the
 * stern, 36.6 m and 34.9 % of the length, and plans.mjs reads the
 * body's own span as x = −17.1 to +52.1. So the chart reads it as a
 * spine astern of the shield, as the block's "telson spike" is. Counted
 * as a part all the same, the hull would carry three large parts, and
 * the rule's ceiling is four.
 *
 * THE PODS ARE SMOOTH, against the third rule: "No bristled edge. No
 * rank of three or more small parts runs along a flank." This hull's
 * first build swelled each pod over its cells and pinched it 41 % between
 * them, on the argument that a pod is one part. The review read four
 * swellings in a row down a flank as the rank at the floor, where an
 * outline carries no part boundaries, and it was right. Each pod is now
 * one lathe of one beam from its shoulder to its beak, and the cells
 * show on its back and not in its margin: a cup is 4.23 m across on a
 * pod 8.78 m across. plans.mjs counts one part a side standing 4 m
 * clear, where its bristle band wants three or more for a Directorate
 * hull, and reads no notch on either pod.
 *
 * NOT A NACELLE ON A PYLON, and what grounds the reading has. The review
 * read the pods mechanically, and this file does not hide why: each is at
 * one beam for 24.6 and 19.8 m of its 35.0 and 29.0 m, 70 and 68 %, its
 * margin straight there, and that run is what taking the swellings out
 * left. In the law's words each is one large part that "tapers to a
 * point", over its last 7.0 and 5.8 m, "sweeps its tip aft of its root",
 * by 42.0 and 36.0 m, and "leaves open water between itself and the
 * body", 6.0 to 21.7 m of it. What is grown in it, measured: the petiole
 * is one curve with no straight run and no elbow, 12.4 m along its
 * midline and bowed 1.9 m off its chord, leaving the flank 70° off the
 * keel line and arriving running aft; the pod's section is an ellipse
 * 8.78 m across and 6.60 m deep, and its head rounds over 3.45 m; and the
 * pair is unequal, 35.0 and 29.0 m, with its cells 6.5 and 7.2 m apart.
 * No shape was changed to answer the reading.
 *
 * THE RACK IN THE CONN VIEW. The third rule is read in the conn view
 * too: no small part of a group may stand clear of the outline of the
 * body and its large parts. The block has "the lids standing open
 * upward", and the first build stood seven lids of membrane open
 * 1.35 rad on cups 1.31 m proud of the pods. On a raster of that file,
 * every part drawn orthographic at 55° of pitch, the pitch of the conn
 * camera, at 0.02 m a pixel, against the silhouette of `pod_body` and
 * the two pods, every lid stood out of the silhouette, 1.46 to 1.59 m²
 * of its 3.11 and 1.74 to 1.88 m clear, and every cup with it, 0.90 to
 * 1.41 m²: seven tabs in two rows over the pods' far edges. Three
 * changes took them in, and on the same raster of this file, from each
 * beam in turn since a hull turns, all 53 other parts lie wholly inside
 * the silhouette:
 *
 * - **The lids lie on the pods' backs.** A lid standing open upward
 *   stands over the pod's outline from the side at any height worth
 *   drawing; fallen right back it lies abaft its cup, its top 0.82 m
 *   over the crown at the hinge and on the crown at its after edge.
 *   This is a departure from the block's words and is declared below.
 *   The lids' nearest edges are 0.56 to 0.58 m inside the silhouette
 *   from +Z and from −Z.
 * - **The cups are let deeper into fuller pods.** 4.23 m across where
 *   they were 5.25, their lips 0.61 m proud where they were 1.31, in
 *   pods 8.78 m across and 6.60 m deep where they were 8.0 to 8.4 m
 *   and 4.8 to 5.0 m. The cups' nearest edges are 0.36 to 0.38 m
 *   inside from +Z and 0.28 m from −Z. A floor under the pod's crown is
 *   sealed inside the pod, so the lip stays 0.61 m proud and the floor
 *   0.14 m over the crown.
 * - **No photophore stands at the rim**: THE LIGHT. Their nearest edges
 *   are 0.89 and 1.08 m inside to port and 9.97 and 4.23 m to starboard
 *   from +Z, and 6.93 and 7.75 m to port and 2.67 and 0.91 m to
 *   starboard from −Z.
 *
 * Of the rest, the rings' nearest edges are 0.20 to 0.53 m inside from
 * +Z and 0.36 to 0.61 m from −Z, the thorns' 1.09 m and more, the eyes'
 * 2.97 m and more and the spine-gun's 2.69 m.
 *
 * A RANK IN RELIEF, owned. Inside the silhouette the cells are a rank all
 * the same. The starboard pod carries eight fittings down its back, a cup
 * and a lid by turns, their centres 2.86 and 3.64 m apart, 3.25 m to a
 * fitting, and the port pod six, 2.86 and 4.34 m apart, each of ridge on
 * a pod of chitin. The Commune's rule for a kind's segments puts them
 * "inside a smooth outline, in value, not in the outline", and the third
 * rule's rank is read on the outline, in plan and in the conn view, where
 * the cups stand 0.28 to 0.38 m and the lids 0.56 to 0.58 m inside it.
 * The rule is written of segments; reading a rack's cells by it is this
 * file's reading, and the rank is in relief and in value and not in the
 * outline, which is as far as this build takes it.
 *
 * THE COUNT OF SEVEN lives in that relief and does not read at the floor.
 * What the floor test reads is the baked alpha, 0.5 px to the metre, and
 * it carries each pod as one bar 4.4 px across; a cup 4.23 m across is
 * 2.1 px on it and a lid 1.2 by 1.5 px. Four cells against three reads
 * there as the starboard pod's 6.0 m, 3.0 px, and as nothing else.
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
 * the tilt. All four are inside by the three readings above.
 *
 * THERE IS NO FIFTH RING. The block has five plates behind the head
 * shield, and this file's last build put a fifth ring at x = −9, under
 * the steep edge. Seated as the rest are, it stood 0.08 m over the back
 * on the crown line at its station and showed over 5.2 m² from above
 * where the four ahead of it show 19.5 to 31.4 m², and the review read an
 * off-centre dash and not a join. Moved forward it did no better. At
 * x = −7.5 it stood 0.24 m and showed 9.2 m², and met `back_thorn_4`; at
 * −6.5, 0.29 m and 11.0 m², meeting the thorn, `keel_ring_5` and
 * `bud_aft_s1`; at −5, 0.46 m and 16.4 m², clear of all three but 1.5 m
 * abaft the fourth ring with 0.16 m between their ridges, a doubled line
 * and not a plate. No station abaft the fourth ring shows an area in the
 * others' range: the half-beam falls by a metre to the metre from x = −4,
 * and a ring seated by the narrowest station it reaches gives up its
 * stand to stay inside the skin. A ring that only keeps a count is not a
 * join, so the hull has four, and the departure is declared below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs thurible-pelagia` read
 * the baked map on 4 December 2026: mirror 0.96 (0.962); fill 0.43; no
 * waist; no forked reach; one part a side standing 4 m clear, 25.9 m to
 * port and 30.9 m to starboard; nearest plan the Commune's Abyssal
 * Submersible at 0.734, its nearest kin, under the 0.85 at which two
 * kinds read as one, then the Cruiser at 0.621 and the Sower at 0.596.
 * The nearest of another navy's is the Consortium's Thurible at 0.628,
 * then the Knights' at 0.611: 0.106 under the Submersible, where the
 * margin asked is 0.03. The Directorate's Thurible, the hull this block
 * pairs with, reads 0.502. What the measure asks of the shape is in
 * pelagia.mjs, over the builders: a stalk under 3.15 m here, and the
 * two petioles read 2.46 m square to their own run.
 *
 * Sliced by hand over all of the length, the plane section of
 * `pod_body` every 0.25 m: the beam only rises from the stern to
 * x = +16 and only falls from there to the bow, and no station of 420
 * reverses by a centimetre. The measure's own body, from x = −17.1 to
 * +52.1, keeps a stub of each petiole where it leaves the flank and
 * reads 43.0 m across at x = +5.4 to +5.9 and 42.0 m at +6.9 to +7.4,
 * wider again forward of that: a dip of 1.0 m, 2 % of the bulge beside
 * it, where a notch the law names starts at 10 % and the measure counts
 * one at 4.4 m.
 *
 * NOT A RAY. A shield with a whip astern invites the reading, more so
 * with its pods smooth, so in the outline's own terms, measured. A
 * ray's plan is a disc as wide as it is long or wider, widest across
 * its wings, with a whip astern and nothing beside it. Here the shield
 * is 68.4 m long, from x = −15.88 to the bow, and 44.0 m across: 1.55
 * times as long as it is wide, fullest at 35 % of the length and drawn
 * to a bow 11.44 m across 4 m from its point. The plan is not widest
 * across the shield. It is 62.8 m across the pods' outer margins from
 * 54 to 74 % of the length, abaft the shield's fullest, where the
 * shield has drawn in to 33.4 m and less. The pods are 303 and 254 m²
 * of a plan of 2,782 m², a fifth of it, each 8.78 m across beside a
 * tail under 3.4 m. From x = −14 aft a station of the plan is three
 * things with water between: the tail on the keel and a bar either
 * side of it, 21 m off. And the back carries six thorns on its crown
 * and a gun laid forward, the pods seven wells.
 *
 * THE ABYSSAL SUBMERSIBLE AND THE SOWER. This hull's nearest plan is the
 * Commune's Abyssal Submersible at 0.734, where the first build's beaded
 * pods read 0.755. The Submersible's own nearest is still the Cruiser at
 * 0.797, with this hull second. Both are a full body with one pair
 * trailing and a spine astern, and three things tell the pair apart at
 * the floor, 0.5 px to the metre. The Submersible's pair are leaves, one
 * widest station each and 7.5 m across there, laid back along its after
 * flank and ending forward of its seed's tail point
 * (hulls/abyssal-submersible-pelagia.mjs); these are bars, one beam of
 * 8.78 m for 24.6 and 19.8 m of their length, 4.4 px across for 12.3 and
 * 9.9 px, in pods 17.5 and 14.5 px from head to point, lying along the
 * keel. Its pair lies beside its body; these lie astern of the shield for
 * their after 20.1 and 14.1 m, beside the tail with 21 m of water inboard
 * of them. And its seed is 0.37 of its length across where this plan is
 * 0.60 across its pods and its shield 0.42. The Sower is the hull the old
 * plan crowded. On main its nearest plans were the Bower at 0.808 and
 * this hull at 0.804, then the Consortium's Thurible at 0.781. Now they
 * are the Bower at 0.808, the Consortium's Thurible at 0.781 and the
 * Harvester at 0.709, and this hull reads 0.596 to it. The Sower's margin
 * over another navy's nearest is 0.027, as it was: that is the
 * Consortium's hull and not this one. No two Commune kinds read over 0.85
 * on the table of 74: the highest are the Harvester, the Bower and the
 * Sower at 0.81.
 *
 * 2D STUDY. The plan was drawn in 2D and read against the live roster
 * before a part was rebuilt. With both pods smooth bars 8.8 m across it
 * predicted mirror 0.941, the Abyssal Submersible at 0.740 and the
 * Consortium's Thurible at 0.625, 0.114 apart; the bake reads 0.962,
 * 0.734 and 0.628, 0.106 apart. One trap it found: a pod of 36 m with
 * its head at x = −3 fell out of the measure's count of parts standing
 * clear, its centroid astern of the stripped body's span, and the plan
 * read no accent. The heads are at x = −1 and the pods 35 and 29 m.
 *
 * WHAT THE BLOCK SAYS THAT THIS HULL DOES NOT BUILD AS WRITTEN, each a
 * departure, declared:
 *
 * - **"The lids standing open upward because up is the way this hull
 *   fires."** The lids lie open on the pods' backs, fallen right back
 *   on their hinges. Up is still the way it fires, and nothing stands
 *   over a well. THE RACK IN THE CONN VIEW has the measure that decided
 *   it.
 * - **"The charge rack let into the back."** Into the pods' backs, and
 *   not the shield's. "A rank of walking limbs down each flank", grown
 *   as the law grows them, is one pair; seven cups on a bare back left
 *   the plan a shield with nothing trailing; so the one pair the law
 *   allows carries the cells: "open-topped cells in two ranks", a rank
 *   a pod, four to starboard and three to port as main's two ranks
 *   were. A censer hangs from what carries it.
 * - **"A rank of walking limbs down each flank ahead of them, paired
 *   across the keel and folded forward, standing clear of the shell."**
 *   One pair, the pods, paired across the keel at one station and
 *   standing clear of the shell, but trailing aft: the second rule's
 *   large parts have their tips abaft their roots.
 * - **"A claw reaching ahead of the head either side of it and open
 *   water between, the port claw the crusher and the larger."** No
 *   claws. The pair reaching ahead of the head is the Directorate's
 *   reach, which is that navy's rule.
 * - **"Five shell plates behind it, each overlapped by the plate ahead
 *   and narrower than it, a waist at every join … so the plan is a shield
 *   tapering to a tail by scallops."** No lap, no waist and no scallop,
 *   and four joins where the block has five: four rings make the head
 *   shield and four plates in value, and none in the outline. The fifth
 *   join falls under the steep after edge, where a ring seated inside the
 *   skin does not stand (THE RINGS). This one is a shield and its tail.
 * - **"A spine on the crest of each plate."** Six thorns, the block's
 *   count for a head shield and five plates, on a back the rings part
 *   into five: the last plate carries two, `back_thorn_4` and
 *   `back_thorn_5`, 4.9 m apart.
 * - **"Spines off the rims of the last two plates at different stations
 *   each side."** None: spines off a rim are small parts in a rank
 *   along a flank, which the third rule refuses.
 * - **"Rows of photophores on the plates' flanks near their rims."**
 *   Two rows of two, and the starboard row is 0.62 of the half-beam off
 *   the keel, not at the rim: THE LIGHT.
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
 * - **One of the pair is the larger by a cell.** The starboard pod is
 *   6.0 m longer from head to point, 3.0 px at the floor, which is the
 *   accent. The port pod is not the starboard's mirror less a cell: its
 *   cells are at a pitch of 7.2 m where the starboard's are at 6.5 m,
 *   and its beak 5.8 m where the starboard's is 7 m, so its three cells
 *   stand 0.2, 0.9 and 1.6 m abaft the starboard's first three, a pod
 *   grown at its own pitch (`chargeCups` refuses a mirrored pair).
 * - **The spine-gun is to port and the thorns start to starboard**; the
 *   block gives "off the centreline" and "by turns".
 * - **Four photophores**, where main had fifteen: THE LIGHT.
 * - **What went.** The six lobes, their five rings and the husk rim;
 *   `rostrum` and `stem_tail`, the two cones; the four rim thorns; the
 *   eight folded limbs, forty parts; eleven of the fifteen photophores;
 *   `algae_membrane` from the file. From the first build: the beading,
 *   and `beadedPod` and `beadedProfile` from factions/pelagia.mjs, which
 *   nothing else called.
 * - **What moved, declared.** The seven cells, from the shield's back to
 *   the pods. Their cups are 4.23 m across where main's were 6.6 m,
 *   0.61 m proud where they were 2.4 m, and their lids 2.4 by 3.0 m
 *   lying back where they were 5.9 by 5.3 m standing. The back carries
 *   six thorns where the rack left it none.
 * - **What it cost, declared.** 56 parts where there were 111 and 4,626
 *   triangles where there were 5,510. The baked map is 420 by 252 px
 *   where it was 420 by 261, and the plan 2,782 m² where it was
 *   3,141 m², counted on the baked albedo's alpha at 128 of 255 and
 *   over. The model is 24.17 m from keel to top where it was 31.93 m,
 *   and the mean of the rim wash term, 0.55 (1 − h)³
 *   (packages/frontend/src/game/bake.ts), is 0.027 where it was 0.041.
 *   This variant carries no generated outline: the kind's is cut from
 *   the Directorate's file. It has no membrane part, so no blade to the
 *   client's High surface, as none of main's seven lids was.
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
 * repeats on neither side, the cells dark": four buds of `bio_light` in
 * two rows of two. `bud_rim_p0` and `bud_rim_p1` are on the head shield's
 * port flank at x = +28.0 and +18.9, 15.2 and 16.3 m off the keel, 0.75
 * of the half-beam, 1.5 to 1.6 m across and 1.0 m over the skin at their
 * tops. `bud_aft_s0` and `bud_aft_s1` are on the starboard flank of the
 * plates behind it at x = +5.4 and −6.7, 12.8 and 9.2 m off the keel,
 * 0.62 of the half-beam, 1.3 to 1.4 m across and 0.7 and 0.8 m over the
 * skin. Each is dropped onto the body's facet under it and tilted with it
 * (`rimBuds`). No two face each other across the keel. The cells, the
 * pods and the petioles carry no lamp (docs/models-plan.md §3.2 rule 4).
 *
 * By count and line, against the first build's twelve: four where there
 * were twelve; two a flank where there were seven and five; 0.62 and
 * 0.75 of the half-beam off the keel where the head shield's seven
 * stood at 0.84. No flank carries three, so no three stand on a line or
 * along the curve of a rim, in plan or from the conn view's side. A
 * build between the two carried seven, and three of its port four fell
 * on one line from the conn view's side, x against y cos 55° − z sin
 * 55°, though not in plan; a second pair on a flank is what draws the
 * rank, so each flank has one row.
 *
 * Resting strengths against main's: `bio_light` burns at 0.3, as main's
 * fifteen did, and the conn view keeps that as each lamp's resting glow
 * (rosterModels.ts `recolor`). The audit reads 6.0 m² facing up from four
 * lit parts and names none hidden or floating. The bake at E(16) = 1.41
 * reads a raw E of 1.11 and applies ×1.269, where this hull's first
 * build, twelve buds, read 3.55 and ×0.398, and main's read 3.77 and
 * ×0.375; the gain is 81 times the ×1/64 floor and a 50th of the ×64 cap.
 *
 * THE BAND IS KEPT BY ENERGY, and by energy only. The bake brings the map
 * to the band's E whatever the lamps are, and what it has to work with
 * here is four buds lit over 7.4 m² of the baked plan, where main's
 * fifteen were lit over 29.2 m². At the floor a bud 1.3 to 1.6 m across
 * is 0.7 to 0.8 px. So the band's "running lights along the hull line"
 * read on this hull as four points, two a flank, and not as a line of
 * lights. A line wants three or more to a flank, and three small parts
 * down a flank are the rank the third rule refuses, in plan and from the
 * conn view's side (by count and line, above). The rule was taken over
 * the band's noun, and that is a departure from the band's words,
 * declared here.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs thurible-pelagia`): 87
 * pairs meet and every one is a mount: the body with each ring, thorn,
 * eye and photophore, the spine-gun and its knuckle, the keel and its
 * rings, and each pod, at its petiole's root; each body ring with the
 * keel where they cross under the belly; the keel with its rings; the
 * spine-gun with its knuckle; each pod with its cells' cups, floors and
 * lids; and in each cell the cup with its floor, its knuckle and its
 * lid, and the knuckle with its lid. No photophore meets a ring or a
 * thorn. Nothing is sealed inside another part: every part's vertices
 * were tested by ray parity against the body, the thorns, the pods and
 * the keel, and the largest shares inside are the keel rings', 19 of 24
 * in the body and the keel together with their crests outside. A cell's
 * floor has 11 to 13 of its 23 vertices inside its pod and its crest
 * outside.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `charge_pod_p`,
 * `cell_p*`, `eye_p` and `bud_rim_p*` are at −z, and the spine-gun is
 * to port.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list; it reads 2.35 m over 38 panels. A pod is a merged buffer, which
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

// "A broad domed head shield, the widest plate, and five shell plates
// behind it", in value: four growth rings round the one body, let inside
// the skin at the beam so the outline from above is the body's own, and
// pressed less than it so they stand over the back. Four joins and not the
// block's five: no station abaft x = -3.5 lets a ring both stay inside the
// skin and stand, the after edge drawing in by a metre to the metre (the
// header, THERE IS NO FIFTH RING).
const RING = { tube: 0.45, wobble: 0.02 };
const RINGS = [14, 8.5, 2.5, -3.5];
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

// "Two unequal eyes on its shoulders": two buds of ridge at one station,
// the starboard the larger.
const EYE = { x: 31, f: 0.5 };
for (const [name, sgn, r] of [
  ['eye_s', 1, 1.7],
  ['eye_p', -1, 1.25],
]) {
  const z = sgn * EYE.f * rAt(EYE.x);
  pelagia.bud(root, ridge, { name, x: EYE.x, y: back(EYE.x, z) - 0.2, z, r, squash: 0.7, cut });
}

// "One small spine-gun off the centreline ahead of the rack, laid
// forward": 5.5 m to port on the forward slope, the knuckle sunk in the
// shell at +31 and the point at +39.
pelagia.spineGun(
  root,
  { knuckle: ridge, spike: ridge },
  { x: 31, y: back(31, -5.5) + 0.3, z: -5.5, r: 0.6, length: 8, cut }
);

// "A spine on the crest of each plate leaning to port and to starboard by
// turns": the block's six, one on the crown of the head shield and of each
// of the three plates behind it and two on the last.
pelagia.backThorns(root, ridge, {
  crown: back,
  thorns: [
    { x: 22, z: 0.7, length: 4.6, curl: [0.08, 0.22] },
    { x: 11.2, z: -0.7, length: 4.2, curl: [0.1, 0.18] },
    { x: 5.4, z: 0.6, length: 3.8, curl: [0.06, 0.24] },
    { x: -0.6, z: -0.6, length: 3.5, curl: [0.1, 0.2] },
    { x: -6.3, z: 0.5, length: 3.1, curl: [0.07, 0.22] },
    { x: -11.2, z: -0.4, length: 2.6, curl: [0.09, 0.18] },
  ],
  r: [0.75, 0.1],
  sink: 0.8,
  rake: -0.3,
  steps: 6,
  cut,
});

// The charge rack, as the law grows it: the cells carried in a seed pod off
// each flank on a petiole, four to starboard and three to port, each pod
// one smooth part. They are the rank of walking limbs too, grown as the
// one pair the law allows.
const POD = { root: 6, in: 1.5, y: 0.6, head: [-1, 1.2, 27], beam: 8.8, squash: 0.75 };
const pod = (name, sgn, length, beak) =>
  pelagia.stalkedPod(root, chitin, {
    name,
    root: [POD.root, POD.y, sgn * (rAt(POD.root) - POD.in)],
    head: [POD.head[0], POD.head[1], sgn * POD.head[2]],
    length,
    beam: POD.beam,
    beak,
    squash: POD.squash,
    stalk: { width: 2.6, square: 0.6, into: 1.5, steps: 12 },
    cut,
  });
const PODS = {
  s: pod('charge_pod_s', 1, 35, 7),
  p: pod('charge_pod_p', -1, 29, 5.8),
};

// "Open-topped cells in two ranks, each a round well with a hinged lid": a
// cup let into each pod's crown, its lip 0.6 m proud, and its lid fallen
// right back on its hinge to lie on the pod's back abaft it.
// Up is the way this hull fires and nothing stands over a well; a lid
// standing open stood out of the pod's outline from the conn view's side
// (the header, THE RACK IN THE CONN VIEW). Each pod spaces its cells at its
// own pitch, a cup and its lid to a pitch.
const CUP = { r: 1.9, proud: 0.6, depth: 0.65 };
const LID = { t: 0.25, length: 2.4, width: 3.0, rest: 0.05 };
const CELLS = { s: { first: 4.3, pitch: 6.5, count: 4 }, p: { first: 4.5, pitch: 7.2, count: 3 } };
const cellsOf = (side) =>
  Array.from({ length: CELLS[side].count }, (_, i) => ({
    side,
    x: POD.head[0] - CELLS[side].first - CELLS[side].pitch * i,
    z: POD.head[2],
  }));
pelagia.chargeCups(
  root,
  { cup: ridge, floor: chitin, lid: ridge, node: ridge },
  {
    crown: (x, z) => (z > 0 ? PODS.s : PODS.p).back(x, z),
    cells: [...cellsOf('s'), ...cellsOf('p')],
    r: CUP.r,
    wall: 0.35,
    proud: CUP.proud,
    sink: 0.8,
    sag: 0.3,
    throat: 0.35,
    swell: 0.25,
    depth: CUP.depth,
    node: { r: 0.5, squash: 0.75 },
    // Past a half turn by the fall from the hinge to the pod's crown.
    lid: {
      t: LID.t,
      open: Math.PI + Math.asin((CUP.proud + 0.1 - LID.t / 2 + LID.rest) / LID.length),
      length: LID.length,
      width: LID.width,
    },
    cut,
  }
);

// "A ribbed pressure keel under all of it": a ridge spindle under the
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
// pattern that repeats on neither side": two rows of two, one on the head
// shield's port flank and one on the starboard flank of the plates behind
// it. No flank carries three: three small parts down a flank are the rank
// the law's third rule refuses, on one line or along a curving rim (the
// header, THE LIGHT).
const rim = (x) => rAt(x);
pelagia.rimBuds(root, light, {
  rim,
  crown: back,
  name: 'bud_rim',
  ranks: { p: { from: 28, pitch: 9, count: 2 } },
  at: 0.74,
  r: 0.95,
  squash: 0.55,
  on: ['pod_body'],
  cut,
});
pelagia.rimBuds(root, light, {
  rim,
  crown: back,
  name: 'bud_aft',
  ranks: { s: { from: 5.5, pitch: 12, count: 2 } },
  at: 0.62,
  r: 0.8,
  squash: 0.55,
  on: ['pod_body'],
  cut,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'thurible-pelagia.glb');
