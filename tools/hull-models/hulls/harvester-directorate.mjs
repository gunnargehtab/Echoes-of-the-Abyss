/**
 * The Harvester, the Directorate's — 75 m (docs/units.md; the Harvester
 * block of docs/asset-prompts-3d.md Block 3, read with the Directorate
 * FACTION block and docs/factions.md "Silhouette law").
 *
 * "Industrial nodule-mining vessel (SIG 18 idle; mining follows the
 * throttle, up to 68 at Overdrive). Wide cargo body, external intake
 * dredge gear, one work lamp hung under the bow on a short mount, its
 * face down at the floor the gear works; dim at rest — running lights or
 * marks along the hull, the dredge gear dark or marked no brighter, the
 * work lamp as the running lights — floodlit when it mines, the same
 * lamps brighter, which reads as its loud state" (as #893 and #2197
 * amended it) — said the Directorate's way: "in plan, overlapping curved shell
 * segments with a waist between each, never boxes; paired claws,
 * antennae or planted limbs reaching ahead of the head with open water
 * between them, one claw the crusher and the larger; a rank of limbs down
 * each flank, paired across the keel and standing at least 4 m clear;
 * photophores unpaired."
 * The shared block is every navy's and is not amended for this one: what
 * follows is how this navy says it.
 *
 * Accent: the crusher claw, `claw_p` — the port one of the pair and the larger.
 *
 * Redrawn (#2027, a hull of #2023's rollout). The model before it was the
 * approved export, ported part for part and squeezed to 75 m by its root:
 * five box plates 9.3 to 10.5 m long over the gut, each lapping the next
 * by a metre or so, seven skirt plates, four to port and three to
 * starboard, two jointed claws that closed on the keel ahead of the mill,
 * and no limb on either flank. The law's measure read that as a mirror
 * of 0.83, three waists of 13, 12 and 17 %, a reach of 8 %, no limbs and
 * no accent. Every number below is a shape decision, and "WHAT THE BLOCK
 * DOES NOT SAY" lists them. The kind is the one it was: a wide cargo gut
 * under a carapace, the mill at the bow with its mouth and teeth, the
 * skirts, the stern paddles, and the same lamps.
 *
 * The carapace is in lapped plates (#2269, a hull of #2248's second
 * step; docs/screenshots/issue-2248/target.png). From #2027 until then it
 * was five orbs in a row under one long dorsal dome, each with a pale orb
 * for a lip, and the dome buried the middle of three of those lips. It is
 * `lappedShell` now (factions/directorate.mjs): each plate comes out
 * narrow from under the plate ahead and flares to a pale lip that stands
 * over the plate astern, its after corners drawn out to points, and the
 * last closes to a point over the tail. The gut,
 * the mill, the claws, the skirts, the oars, the tail and every lamp are
 * the hull's own, as they were; "WHAT MOVED" lists what the plates moved.
 *
 * Metre-true at 75 m along +X, drawn in metres with the hull axis at
 * y = 0, which is the cargo gut's: the crusher's point is the bow at
 * +37.5 and the after corners of the two middle paddles the stern at
 * −37.5, 38.0 m across the blades of the second oar pair and 12.5 m from
 * the gut's keel to the tip of the tallest nub as cut. 99 parts, 3,830
 * triangles, four materials: the navy's `shell_black`, `shell_violet` and
 * `horn_pale` (`hullSkins`, #2248), and `biolight_crimson` at 2.4. The
 * five orbs and their lips were 1,800 of the 3,760 triangles the hull
 * had; the five plates are 1,894, each a closed solid with a belly.
 *
 * WHAT IT IS, from the bow:
 *
 * - **Two mill claws**, `claw_p_*` and `claw_s_*`, seven parts each
 *   (`jointedReach`, `jointedLimb`): a violet shoulder on the head
 *   plate's flank, a black arm, a violet hand, two black fingers one
 *   over the other, a pale five-sided tip between the finger ends and a
 *   black knuckle plate standing on the arm. Both shoulders are centred at
 *   x = +16.6, 8 m off the keel and 2.4 m above the axis. The crusher, to
 *   port: a shoulder 5.55 m long, 3.55 m across and 4.67 m tall; an arm
 *   of 9 m, 1.8 m across, at 0.2 rad outboard to an elbow at (+25.5,
 *   −9.2); a hand of 7.4 m, 4.0 m across and 4.9 m tall, at 0.4 rad
 *   inboard to (+31.3, −6.8); fingers of 6.8 and 6.2 m at 0.6 rad
 *   inboard, the upper 2.45 m across, ending at (+35.1, −4.2); and a tip
 *   4.2 m long lying dead ahead from +33.3 to the bow at +37.5, 4.2 m off
 *   the keel. The cutter, to starboard: a shoulder 4.4 m long, 2.8 m
 *   across and 3.7 m tall; an arm of 8.6 m, 1.43 m across, to an elbow at
 *   (+25.1, +9.3); a hand of 6.4 m, 3.2 m across and 3.9 m tall, to
 *   (+30.0, +7.2); fingers of the crusher's lengths, the upper 1.94 m
 *   across, ending at (+33.7, +4.6); and a tip 5.0 m long from +31.9 to
 *   +36.9, 4.6 m off the keel. The fingers open 0.14 rad on each other,
 *   upper over lower. The tips' axes are 8.8 m apart, and on the baked
 *   map the claws are 7.0 m apart where they are nearest, at x = +33.4,
 *   with nothing between them. The hands' outer faces are 11.5 m off the
 *   keel to port and 11.2 m to starboard. Each shoulder stands through
 *   the head plate's rim, its inboard half inside the plate, and the
 *   port one touches the gut as well; nothing ahead of an elbow touches
 *   anything but its own claw (`contacts.mjs`).
 * - **The mill**, on the keel between the arms: `mill_housing`, a violet
 *   box 4.6 m long, 8.3 m across and 6 m tall from x = +21.1 to +25.7,
 *   its after 1.35 m inside the head plate's length; `mill_mouth`, a
 *   black seven-sided drum 2.04 m long and 4.7 m across as cut, stood on
 *   its face, its axis 1.5 m above the hull's; and six pale four-sided
 *   teeth, `mill_tooth_0..5`, 1.67 m long, in a ring of 1.57 m radius
 *   round the mouth's axis, leaned 0.3 rad back, their points between
 *   +26.8 and +27.35. The lit ring's forward face, at +27.0, is the
 *   mill's nose: the crusher's point stands 10.5 m ahead of it and the
 *   cutter's 9.9 m.
 * - **The head plate**, `tergite_0`, violet: a lapped plate 10.7 m long
 *   from a square fore end at x = +22.5 to its lip at +11.8, where it is
 *   19.2 m across and its crown 6.2 m above the axis. Its fore end is a
 *   wall 12 m across behind the mill, which the housing stands 1.35 m
 *   into: a head behind a mill carries no prow (`nose: 0`).
 * - **Four more plates**, `tergite_1..4`, black and violet by turns:
 *   10.5 m from fore end to lip on the keel and the last 15.5 m to its
 *   point, each coming out 1.8 m ahead of the lip before it, the lips at
 *   x = +3.1, −5.6 and −14.3. At their lips plates 1 to 3 are 23.0, 24.4
 *   and 22.6 m across and their crowns 6.7, 7.15 and 6.6 m above the
 *   axis; each comes out at 0.62 of its lip's beam, and its two after
 *   corners are drawn 3.4 to 3.7 m aft of its lip, the head's 2.9 m. The
 *   last, 16.2 m across and its crown 5.4 m above the axis, closes to a
 *   point on the keel at −28 over its after half, over the first tail
 *   plate, and carries no lip (`lappedShell` `stern`): drawn like the
 *   rest it ended in a flat wall 18.8 m across with the tail coming out
 *   of the middle of it. Each plate is one closed solid: its skin; its
 *   pale lip, `tergite_lip_i`, its own after band, 0.8 m wide, which
 *   nothing lies over; and `tergite_shade_i`, black, the neck that comes
 *   out from under the lip ahead, the walls and the belly, which is
 *   inside the gut on the keel line.
 * - **The cargo gut**, `cargo_gut`, black: one orb under the carapace,
 *   42.7 m long as cut from x = −24.4 to +18.2, 20.4 m across and 7.8 m
 *   deep, its centre 2.6 m under the plates' and 3.1 m astern of
 *   amidships. Three violet bands across it, `gut_band_a`, `_b` and `_c`,
 *   under the middles of plates 1, 2 and 3: 19.2, 21.2 and 19.8 m across,
 *   2.4, 2.4 and 2.2 m long and 1 m deep, each yawed its own way, their
 *   ends 0.7, 0.4 and 0.3 m proud of the gut's flank at their stations.
 *   From above the gut shows in every join behind the head, either side
 *   of the neck of the plate that comes out there, and it is what the
 *   shadow under each lip falls on.
 * - **The dorsal dome**, `dorsal_dome`, black: an orb 6.8 m long, 8.1 m
 *   across and 3.4 m deep on the back of the middle plate alone, from
 *   x = −4.3 to +2.5, its top 7.35 m above the axis, clear of the lip
 *   ahead of it and of its own plate's. Four black five-sided nubs down
 *   the keel line, `nub_0..3`, at x = +7.4, +0.6, −2.4 and −10.0, 2.05,
 *   2.4, 1.85 and 2.2 m long, leaned forward and outboard, 0.9 m to port,
 *   0.8 m to starboard, 1.1 m to port and 0.6 m to starboard of the keel:
 *   the first on plate 1, the middle two on the dome and the last on
 *   plate 3. The second is the tallest point on the hull, 8.6 m above
 *   the axis.
 * - **Eight skirt plates**, `skirt_p0..3` and `skirt_s0..3`, four a side
 *   and paired across the keel, one under each flank of plates 1 to 4,
 *   3 m ahead of the plate's lip, under its flare, and the last pair
 *   under the last plate's widest station, x = −20.6, and 1.2 m nearer
 *   the keel for its beam than the rest: a box 6 m outboard,
 *   5.1 m along the hull and 1.5 m thick, leaned 0.5 rad down and yawed
 *   0.12, violet under a black plate and black under a violet one, its
 *   inboard end inside the plate. Their outer edges are 12.9, 13.4, 12.75
 *   and 11.1 m off the keel, bow to stern. Each carries a pale five-sided
 *   spike off the middle of its outer edge, `skirt_tip_*`, 2.96 m long,
 *   its point 0.95 m past the edge. Each skirt touches its own plate, and
 *   the first three a side the gut.
 * - **Eight oars**, `oar_p0..3` and `oar_s0..3` with a blade each
 *   (`oars`), one off each skirt and paired across the keel. The loom is
 *   a black five-sided run 6.2 m long on radii of 0.55 to 0.3 m, rooted
 *   in its skirt 0.8 m abaft the skirt's centre and 1 m outboard of it,
 *   0.55 m above the axis, swept 0.5 rad aft of abeam and dipped
 *   0.25 rad, to a neck 2.9 m astern, 5.3 m outboard and 1.5 m lower. The
 *   blade is a violet plate 4 m long, 1.7 m across and 0.36 m thick,
 *   lying along the loom's line with 1.4 m of it lapped over the neck and
 *   feathered 0.3 rad; the blades' corners reach 18.5, 19.0, 18.4 and
 *   16.7 m off the keel. All eight lie parallel. Each loom touches its
 *   skirt and its blade and nothing else; each blade touches its loom
 *   only.
 * - **Three tail plates**, `tail_1..3`, black, violet and black: orbs
 *   6.8, 5.8 and 4.6 m long and 11.6, 8.45 and 5.5 m across as cut, from
 *   x = −22.4 to −35.2, each lower than the last and the after two
 *   tilted 0.18 and 0.34 rad, after end up. The last carapace plate and
 *   its lip lie over the first.
 * - **Four paddles**, `paddle_0..3`, black and violet by turns: plates
 *   4.63 m long, 2.4 m tall and 0.37 m thick, fanned about one point on
 *   the keel and standing on the third tail plate, from x = −32.3 to the
 *   stern.
 * - **Thirteen lamps**: THE LIGHT, below.
 * - **The work lamp**, under the mill: THE WORK LAMP, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs harvester-directorate`
 * reads the baked map: mirror 0.96; four waists of 31, 22, 23 and 27 %,
 * stern to bow, one at each join, the after one 4 points under the
 * band's ceiling; forked reach 13 %; four limbs a side, the
 * oars, standing 4 m clear; the nearest plan a hull of its own navy,
 * which the same command names live. Five things the measure asks of the
 * shape, which a later edit can break without any part looking wrong:
 *
 * - **A part 2.25 m thick or more (3 % of the length) is read as body.**
 *   The arms are 1.8 and 1.43 m across, the blades 1.7 m, the looms 1.1 m
 *   at the root and the skirt spikes 1.3 m at the base. The hands, 4.0
 *   and 3.2 m across, and the crusher's fingers, 2.45 m, are thicker
 *   than that and are still no part of the body, because the arms that
 *   carry them are not: the keel ahead of the mill reads as open water
 *   and each claw as a claw.
 * - **The reach is counted ahead of the mill's nose**, where the keel
 *   stops being body, so a mill 2 m further forward breaks it.
 * - **The bulges are the skirts and the plates' flares, and the notches
 *   the joins between them.** A skirt is 5.8 m along the hull as yawed
 *   and stands under its plate's flare, so the flank is open at each
 *   join from one skirt to the corners of the plate ahead; a skirt drawn
 *   across a join closes its notch. Each notch ends on the gut's flank,
 *   so it is as deep as the gut is narrow.
 * - **The limbs are counted only from 4 m clear**, and nothing but the
 *   oars reads so. The oars are counted off their skirts, which are body.
 * - **The nearest plan is a Directorate hull.** A draft with the plates
 *   and the gut 6 % wider read another navy's nearer.
 *
 * WHAT MOVED when the plates were lapped (#2269), and why:
 *
 * - **The dorsal dome is one plate long.** It was 23.3 m, along the backs
 *   of plates 1 to 3, and lay over the middle of the lips of plates 1 and
 *   2 and the fore end of plate 3's: a hump across three plates that lap
 *   cannot lie on all three, and buried the edge the joins are read by.
 *   It is 6.8 m, on plate 2, as tall as it stood. The nubs kept their
 *   lengths, their leans and their sides; the outer two stand on plates
 *   1 and 3, and the four are 6.8, 3 and 7.6 m apart where they were 5.
 * - **The carapace's rims are 0.8 m lower**, 1.8 m over the gut's axis,
 *   and each plate 0.9 m taller over them, so the crowns are within
 *   0.2 m of where they were: a lapped plate as flat as the orbs' chords
 *   flashed white from abeam.
 * - **The skirts** hang under their plates' flares, 3 m ahead of each
 *   lip, 0.8 m lower, their outer edges within 0.6 m of where they
 *   stood; the oars went with them, 0.8 m lower. The hull is 38.0 m across the blades
 *   where it was 39.2.
 * - **The last plate closes over the tail** and has no lip, where the
 *   orb's lip stood over the first tail plate.
 * - **The head plate** is square at its fore end where the orb was
 *   round, and 0.6 m wider at its lip.
 * - **The five flank strips and the flank dome**, below.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **The plates are shells.** The model before's five were boxes, which
 *   the FACTION block refuses by name. These are `lappedShell`'s plates,
 *   violet and black by turns, each with its own after band for a pale
 *   lip.
 * - **The carapace's rims are 1.8 m over the gut's axis** (`lappedShell`
 *   `y`): the hull axis stays the gut's and the plates are a roof over
 *   it, not a shell round it.
 * - **The gut is longer, and shows.** 42.7 m as cut where the model
 *   before's was 39.5 m, 20.4 m across where it was 20.6 m, as deep, and
 *   centred 1.5 m abaft the middle plate's centre, so that it ends under
 *   the head plate and under the last. The bands are as long and as deep
 *   as they were and 19.2, 21.2 and 19.8 m across where they were 19.9,
 *   20.8 and 18.0 m, each cut to stand proud of the gut's flank at its
 *   own station, as they did.
 * - **The dome and the tail plates are orbs**, the tail plates drawn as
 *   wide as the model before's boxes and 1.3 to 1.45 m longer, since an
 *   orb must lap its neighbour to read as a shell. The tail's colours are
 *   turned about, black, violet, black where the model before had violet,
 *   dark, violet, so the alternation runs on from the last carapace
 *   plate. The first tail plate's lip is gone: the last carapace plate's
 *   stands over it. They stay orbs under #2269: three small plates on a
 *   stock that tilts up toward the paddles, which a lapped series, level
 *   on one line of rims, does not draw.
 * - **The body is square to the keel.** The model before yawed and
 *   rolled its gut, plates, dome, tail plates and mill a few hundredths
 *   of a radian each and stood them a few tenths of a metre off the
 *   keel by turns. The plates pair across the keel exactly now, and the
 *   orbs to 0.22 m: an odd-sided ring has no facet opposite a facet, so
 *   the gut is cut from 10.11 m to port to 10.33 m to starboard, and the
 *   dome and the tail plates 0.09 to 0.17 m apart. The bands, the nubs,
 *   the knuckles, the paddles and the light keep their leans and are not
 *   paired.
 * - **Eight skirts, on plates 1 to 4.** The model before hung four to
 *   port and three to starboard on a pitch of its own, 9.3 m, the
 *   starboard three between the port four's stations. These are its
 *   plate at its size, lean and yaw and its spike, one a flank on each
 *   plate behind the head; the eighth is the starboard one on the last
 *   plate. Each follows its plate's beam, so the ranks draw in toward
 *   the stern.
 * - **The oars.** The owner's call gives four a side, one off each
 *   skirt, a thin shaft and a narrow blade, swept aft. Decided here: the
 *   loom's 6.2 m and its radii, the sweep of 0.5 rad and the dip of
 *   0.25, the blade a flat plate as the stern paddles are and 0.55 m
 *   narrower than the measure's 2.25 m, feathered 0.3 rad, and all eight
 *   on one set of numbers, so they lie parallel as a galley's do. The
 *   stern paddles are as they were.
 * - **The claws are the model before's jointed boxes, drawn out.** Its
 *   cross-sections at its scales of 1.2 to port and 0.95 to starboard,
 *   its colours and its fingers one over the other; the arms alone are
 *   thinner, 1.8 and 1.43 m across where its were 2.9 and 2.3 m, since
 *   an arm over 2.25 m is body. The lengths are this model's: arms of 9
 *   and 8.6 m where it had 10.0 and 7.9, hands of 7.4 and 6.4 m where it
 *   had 9.4 and 7.5, and fingers of one length on both claws where it
 *   had 7.8 and 6.2 m. Its claws closed on the keel, the port finger
 *   0.3 m across it and the starboard 0.4 m short of it; these run out
 *   past the mill, turn in at the hand and end dead ahead, the cutter
 *   0.6 m short of the crusher. The shoulders are abreast, where the
 *   model before had the port one 1.3 m ahead of where it is and the
 *   starboard 0.2 m, both 7.6 m off the keel.
 * - **The mill is on the keel**, where the model before stood it 0.2 m
 *   to port, and its nose is at +27.0, 0.9 m astern of where it was: the
 *   reach is counted from it ("THE PLAN"). The parts are the sizes they
 *   were.
 * - **The flank strips are broken at the joins**: three lengths of 4.5 m
 *   to port and two of 3.5 m to starboard, each lying on one plate's open
 *   back, where the model before ran one straight bar down each flank of
 *   its boxes, 20.4 m to port and 13.9 m to starboard. A straight bar
 *   would bridge the waists.
 * - **The bands and their seam strips stay under plates 1 to 3**, where
 *   the model before had them, rather than at the joins, where their
 *   ends would show in pairs.
 * - **How the work lamp hangs** (#2197). The block says under the bow, on
 *   a short mount, face down. Decided here: under the mill's housing and
 *   not on a claw, since the housing is the foremost part on the keel
 *   line with a level underside; a dome as the three light domes are; a
 *   socket of the body's black on the violet housing, so the mount
 *   reads as grown and not fitted; 0.35 m abaft the stand-in the owner
 *   saw, which keeps the socket's head inside the housing's plan.
 *
 * THE LIGHT. SIG 18 is the second band, "dim running lights", and the
 * shared block names the set: "running lights or marks along the hull,
 * the dredge gear dark or marked no brighter". The model lights what the
 * model before lit and nothing else, on the same material at the same
 * strength: three seam strips along the gut's bands, `seam_strip_bow`,
 * `_mid` and `_aft`; the flank strips, `flank_strip_p0..2` on plates 1
 * to 3, their middles 5.0 m ahead of the plate's lip and 5.2 to 5.6 m
 * off the keel, and `flank_strip_s0` and `_s1` on plates 2 and 3, 5.7 m
 * ahead of the lip and 4.3 to 4.7 m off the keel, each dropped onto its
 * plate's skin and sunk 0.08 m (`photophores` `rest`); `maw_bar`, 7.6 m
 * across over the mill's housing, and `maw_ring`, seven-sided round the
 * mouth, the marks on the gear; and three domes of 0.74 m radius,
 * `dome_bow` on the head plate's crown 0.15 m to port, `dome_flank_p` on
 * plate 1's port shoulder 8.1 m off the keel, and `dome_tail` on the
 * second tail plate 0.25 m to port, each seated on its part (`on`).
 * Thirteen lamps. No port strip has a partner: plate 1 carries one to
 * port and none to starboard, and on plates 2 and 3 the starboard strip
 * is a metre shorter, 0.7 m further forward and 0.9 m nearer the keel. The claws, the oars, the skirts and the paddles carry no light.
 * The work lamp is the fourteenth lit part.
 *
 * The five strips and the flank dome moved with the plates. A plate is
 * narrow where it comes out and turns up into its lip, so a strip 4.5 m
 * long lies along the middle of its plate, about 4 m nearer the keel
 * than the orbs carried it, and is sunk 0.08 m where it was 0.2: sunk
 * deeper, its ends went under the skin; the flank dome is 4.9 m further aft and 1.7 m nearer the keel, on
 * the plate's back where the orb carried it on its flank.
 *
 * THE WORK LAMP (#2197, the owner's pick of 20 December 2026;
 * docs/art-direction.md "A Harvester's work light"). Measured off the
 * model:
 *
 * - `work_lamp`: one photophore dome of `biolight_crimson` at the other
 *   lamps' 2.4, an orb of 0.75 m radius cut five round by three down, so
 *   1.24 m by 1.17 m across and 1.5 m deep, the three light domes' cut
 *   at 0.01 m more radius. It hangs on the keel line at x = +24.65, under
 *   the mill's housing. Its underside is at y = −2.78, 1.6 m under the
 *   housing and 1.1 m over the gut's keel, the model's lowest point, so
 *   the model is no deeper.
 * - `work_lamp_socket`: a five-sided `shell_black` drum 0.7 m long, 1.0 m
 *   in radius at its head and 0.9 m at its mouth. Its head is 0.2 m
 *   inside the housing's underside and it lies wholly under the
 *   housing's plan, its forward corner 0.08 m abaft the housing's forward
 *   face. The dome is seated on its mouth, half its radius in (`on`). It
 *   touches the housing and the dome and nothing else (`contacts.mjs`).
 * - Both lie under the housing's plan, so nothing of either shows from
 *   above: the bounds, the outline and the maps did not move.
 * - The beam's cone, from the middle of the dome's underside, 78° under
 *   the level toward the bow, 17° of half-angle: 1,153 rays met no unlit
 *   part of the hull, and none out to 42°. The maw ring's foot, the
 *   nearest part ahead, is 1.7 m over the dome's underside; no claw part
 *   reaches under y = −0.96.
 *
 * RESIDUAL AUDIT LINES: `seam_strip_bow`, `seam_strip_mid` and
 * `seam_strip_aft` show nothing from above, under the carapace, and the
 * export warns on each, as it did on the model before. They stay lit
 * where they were (#890 review, rulings 1 and 2; #893 named the resting
 * set and counted them among the marks along the hull): the same lamps,
 * scaled, are the working band. `work_lamp` shows nothing from above
 * either and the export warns on it. It cannot face up: it is the lamp a
 * Harvester's beam leaves by its underside, at the floor under the bow.
 * No map reads it and gate 3 does not count it.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 22.3 m²
 * facing up, four hidden and none floating; on the orbs it read 21.5.
 * The light that shows from above is 100.5 % of what the orbs showed
 * (`docs/screenshots/issue-2248/step-1/held.mjs`). The bake at
 * E(18) = 1.63 read raw E = 12.74 at the maps' 4 px/m and dimmed it
 * ×0.127 (`tools/hull-maps/models.mjs`, sig 18). No lamp's material was
 * touched.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `claw_p_*`, `skirt_p*`, `skirt_tip_p*`,
 * `oar_p*`, `flank_strip_p*` and `dome_flank_p` are at −z, and `claw_s_*`,
 * `skirt_s*`, `skirt_tip_s*`, `oar_s*` and `flank_strip_s*` at +z.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the gut, the dome and the
 * first tail plate fifteen round and seven down; the second tail plate
 * thirteen and the third nine by five; the mouth and the maw ring seven;
 * the nubs, the skirt spikes, the oar looms, the claw tips and the work
 * lamp's socket five; the light domes and the work lamp five by three.
 * The carapace is no ring the measure reads: its plates are fifteen
 * facets from rim to rim but the first, thirteen, and the last, nine, the
 * exception Block 2c records for a lapped plate. The six mill teeth keep
 * their square, the section the rule names on a `tooth`. `node
 * tools/hull-models/facets.mjs directorate --parts` names no ring of
 * this hull, and the hull's unlit panels read a median edge of 2.49 m,
 * inside the navy's 1 to 3 m.
 *
 * `jointedReach` and `oars` were written for this hull (directorate.mjs,
 * #2027); every other builder is the one the port was written against or
 * one an earlier redraw wrote.
 */
import { THREE, box, part, drawn, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 75;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The carapace, bow first: `[fore, lip, half-beam at the lip, crown height
 * over the rims at the lip, own]` in metres, five lapped plates laid `LIFT`
 * over the hull axis, which is the cargo gut's. The lips stand on one
 * pitch but the last, which runs on over the first tail plate. The head is
 * square at its fore end, behind the mill, and has no neck: nothing laps
 * it. The skirts ride the plates, one pair each from plate 1 aft, and the
 * joins between them are the plan's notches (the header, "THE PLAN").
 */
const LIFT = 1.8;
const PLATES = [
  [22.5, 11.8, 9.6, 4.6, { nose: 0, neck: 0, early: 0.7 }],
  [13.6, 3.1, 11.5, 5.0],
  [4.9, -5.6, 12.2, 5.5],
  [-3.8, -14.3, 11.3, 4.9],
  [-12.5, -28.0, 9.4, 4.5, { early: 0.7, stern: 0.5 }],
];
const SEGMENTS = PLATES.map(([fore, lip, beam, tall, own = {}]) => [
  (fore + lip) / 2,
  (fore - lip) / 2,
  tall,
  beam,
  own,
]);
const SHELL = directorate.lappedShell({ segments: SEGMENTS, y: LIFT, tuck: 0.62, spur: 0.3, cut });
/** The shell's crown at `(x, z)` and its flank at `(x, y)`, in the hull's frame. */
const { crown } = SHELL;
/** A plate's lip on the keel, by number. */
const lipOf = (i) => PLATES[i][1];

const { violet, black, horn } = directorate.hullSkins();
// The strength is the approved export's own (`red_photophore` until #891).
const photophore = directorate.ink.biolightCrimson(2.4);

const root = new THREE.Group();
root.name = 'directorate_harvester';
const bar = (name, mat, size, t, e) => part(root, name, box(...size), mat, drawn(t, e));

// The cargo gut: one orb on the hull axis, and three violet bands across it,
// one under the middle of each of plates 1 to 3, each leaned its own way.
const GUT = { x: -3.1, scale: [22, 3.9, 10.6] };
directorate.carapaceOrbs(
  root,
  { skin: black },
  { name: 'cargo_gut', cut, plates: [{ r: 1, at: [GUT.x, 0, 0], scale: GUT.scale }] }
);
const BANDS = [
  { name: 'a', strip: 'bow', x: 7.1, half: 9.6, y: -0.37, yaw: 0.02, long: 2.4 },
  { name: 'b', strip: 'mid', x: -1.6, half: 10.6, y: -0.46, yaw: -0.015, long: 2.4 },
  { name: 'c', strip: 'aft', x: -10.3, half: 9.9, y: -0.28, yaw: 0.02, long: 2.2 },
];
for (const b of BANDS)
  bar(
    `gut_band_${b.name}`,
    violet,
    [2 * b.half, 1.0, b.long],
    [0, b.y, b.x],
    [0, b.yaw, 0]
  );

// The carapace over it: five shell plates, violet and black turn about
// from the head, each trailing a pale lip.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);

// The dorsal dome along the back of plates 1 to 3, and four nubs on its
// crest, each its own height, leaned forward and outboard by turns.
const DOME = { x: -0.9, scale: [3.5, 1.7, 4.2] };
DOME.y = crown(DOME.x, 0) - 0.7;
directorate.carapaceOrbs(
  root,
  { skin: black },
  { name: 'dorsal_dome', cut, plates: [{ r: 1, at: [DOME.x, DOME.y, 0], scale: DOME.scale }] }
);
directorate.spineRank(root, {
  name: 'nub',
  on: [...SHELL.skins, 'dorsal_dome'],
  spines: [
    [7.4, -0.9, 2.05],
    [0.6, 0.8, 2.4],
    [-2.4, -1.1, 1.85],
    [-10, 0.6, 2.2],
  ].map(([x, z, length], i) => [
    i,
    black,
    0.8,
    length,
    [x, Math.max(crown(x, z), i === 1 || i === 2 ? DOME.y + DOME.scale[1] : -Infinity), z],
    [0.33, 0.91, 0.25 * Math.sign(z)],
  ]),
});

// "External intake dredge gear": a skirt plate hung off each flank of plates
// 1 to 4, paired across the keel, violet and black turn about against the
// plate over it, each leaned half a radian down and yawed 0.12, with a pale
// spike off the middle of its outer edge.
const SKIRT = { size: [6, 1.5, 5.1], y: 1.05, ahead: 3.0, sink: -1.0, lean: 0.5, yaw: 0.12 };
const SKIRTED = [1, 2, 3, 4].map((i) => {
  // The last plate has no lip: its skirt hangs where it is widest.
  const x = i === 4 ? -20.6 : lipOf(i) + SKIRT.ahead;
  return { x, z: SHELL.half(x, i) - (i === 4 ? 0.2 : SKIRT.sink) };
});
const skirt = (side, i) => {
  const sgn = side === 'p' ? 1 : -1; // the export's +x is port (kit.mjs `drawn`)
  const { x, z } = SKIRTED[i];
  return {
    name: `${side}${i}`,
    skin: i % 2 ? black : violet,
    ...drawn([sgn * z, SKIRT.y, x], [0, sgn * SKIRT.yaw, -sgn * SKIRT.lean]),
    tip: drawn([sgn * (z + 2.87), 0, x], [0.2, 0, -sgn * 1.15]),
  };
};
directorate.skirtPlates(
  root,
  { tip: horn },
  {
    cut,
    size: SKIRT.size,
    tip: { radii: [0.02, 0.65], length: 2.96 },
    plates: ['p', 's'].flatMap((side) => SKIRTED.map((_, i) => skirt(side, i))),
  }
);

// The oars: one off each skirt plate, four a side, paired across the keel
// and lying parallel, swept aft (`oars`). The loom is rooted in the skirt.
const OAR = { y: 0.55, length: 6.2, sweep: 0.5, dip: 0.25, r: [0.55, 0.3] };
const BLADE = { size: [1.7, 0.36, 4], lap: 1.4, feather: 0.3 };
directorate.oars(
  root,
  { loom: black, blade: violet },
  { oars: SKIRTED.map(({ x, z }) => ({ x: x - 0.8, z: z + 1 })), ...OAR, blade: BLADE, cut }
);

// The mill at the bow: the housing, the mouth stood on its face and six
// four-sided teeth in a ring round the mouth's axis, leaned 0.3 back — a
// `tooth` keeps its square, a section the rule names.
const NOSE = 27;
const MILL = {
  ring: NOSE - 0.325,
  mouth: NOSE - 1.16,
  teeth: NOSE - 0.6,
  housing: NOSE - 3.57,
  y: 1.48,
};
directorate.millMouth(
  root,
  { housing: violet, mouth: black, teeth: horn },
  {
    cut,
    housing: { size: [8.3, 6, 4.6], ...drawn([0, 1.85, MILL.housing]) },
    mouth: { r: 2.4, h: 2.04, ...drawn([0, MILL.y, MILL.mouth], [Math.PI / 2, 0, 0]) },
    teeth: {
      count: 6,
      r: 1.57,
      at: [0, MILL.y, MILL.teeth],
      tilt: Math.PI / 2 + 0.3,
      radii: [0.02, 0.51],
      length: 1.67,
      facets: 4,
    },
  }
);

// The two mill claws, drawn out: a shoulder on the head plate's flank, an
// arm out past the mill, a hand turned back in, two fingers one over the
// other and a pale tip between them, with a black knuckle on the arm. One set
// of sections at 1.2 to port, the crusher, and 0.95 to starboard; each
// joint by what it reaches between (`jointedReach`). The crusher's tip is
// the bow.
const SECTION = {
  shoulder: [2.96, 3.89],
  arm: [1.5, 2.78],
  hand: [3.33, 4.07],
  finger_up: [2.04, 1.76],
  finger_lo: [1.85, 1.57],
  knuckle: [0.65, 2.4],
};
const SKIN = {
  shoulder: violet,
  arm: black,
  hand: violet,
  finger_up: black,
  finger_lo: black,
  knuckle: black,
};
const JAW = 0.07;
const claw = (side, scale, n) => {
  const reach = directorate.jointedReach(side, [
    {
      name: 'shoulder',
      from: [n.shoulder - n.lengths.shoulder / 2, 2.4, 8],
      length: n.lengths.shoulder,
      roll: 0.2,
    },
    {
      name: 'arm',
      after: 'shoulder',
      back: n.lengths.shoulder / 2,
      lift: -0.9,
      length: n.lengths.arm,
      splay: 0.2,
      pitch: -0.02,
    },
    { name: 'hand', after: 'arm', back: 1.1, lift: 0.2, length: n.lengths.hand, splay: -0.4 },
    {
      name: 'finger_up',
      after: 'hand',
      back: 2.2,
      lift: 1.1 * scale,
      length: n.lengths.finger,
      splay: -0.6,
      pitch: JAW,
    },
    {
      name: 'finger_lo',
      after: 'hand',
      back: 2.2,
      lift: -1.1 * scale,
      length: 0.91 * n.lengths.finger,
      splay: -0.6,
      pitch: -JAW,
    },
    {
      name: 'tip',
      after: 'finger_up',
      back: 1.8,
      lift: -1.1 * scale - n.lengths.finger * Math.sin(JAW),
      cone: true,
      to: n.tip,
    },
    {
      name: 'knuckle',
      after: 'arm',
      back: 2.6,
      lift: 1.9 * scale,
      length: 0.65 * scale,
      roll: 0.3,
    },
  ]);
  directorate.jointedLimb(root, {
    prefix: `claw_${side}`,
    cut,
    joints: ['shoulder', 'arm', 'hand', 'finger_up', 'finger_lo', 'tip', 'knuckle'].map((name) =>
      name === 'tip'
        ? {
            name,
            skin: horn,
            r: 0.83 * scale,
            length: reach.tip.length,
            at: reach.tip.at,
            rot: reach.tip.rot,
          }
        : {
            name,
            skin: SKIN[name],
            size: [...SECTION[name].map((d) => d * scale), reach[name].length],
            at: reach[name].at,
            rot: reach[name].rot,
          }
    ),
  });
  return reach;
};
claw('p', 1.2, {
  shoulder: 16.6,
  lengths: { shoulder: 5.55, arm: 9, hand: 7.4, finger: 6.8 },
  tip: BOW,
});
claw('s', 0.95, {
  shoulder: 16.6,
  lengths: { shoulder: 4.4, arm: 8.6, hand: 6.4, finger: 6.8 },
  tip: BOW - 0.6,
});

// The tail: three shell plates narrowing astern, each lower than the last
// and the after two tilted, after end up; then four paddles of one size
// fanned about one point — black, violet, black, violet — the after
// corners of the middle two on the stern.
const TAIL = [
  { n: 1, skin: black, at: [-25.8, 1.5, 0], scale: [3.5, 2.0, 6.0] },
  { n: 2, skin: violet, at: [-29.8, 0.9, 0], rot: [0, 0, -0.18], scale: [3.0, 1.5, 4.4] },
  { n: 3, skin: black, at: [-32.9, 0.2, 0], rot: [0, 0, -0.34], scale: [2.5, 1.1, 3.0] },
];
for (const { skin, ...plate } of TAIL)
  directorate.carapaceOrbs(root, { skin }, { name: 'tail', cut, plates: [{ r: 1, ...plate }] });
const PADDLE = {
  size: [0.37, 2.4, 4.63],
  y: -0.37,
  fan: [
    [0.09, -0.7],
    [0.03, -0.25],
    [-0.045, 0.2],
    [-0.12, 0.6],
  ],
};
// How far astern of its centre a paddle's box reaches, turned as its node
// turns it: the bake measures boxes (kit.mjs `metreTrue`).
const astern = ([yaw, roll]) => {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.5, yaw, roll));
  return PADDLE.size.reduce((sum, d, k) => sum + (Math.abs(m.elements[4 * k + 2]) * d) / 2, 0);
};
const FAN = STERN + Math.max(...PADDLE.fan.map(astern));
directorate.telsonFan(root, [black, violet], {
  name: 'paddle',
  size: PADDLE.size,
  blades: PADDLE.fan.map(([yaw, roll]) => drawn([0, PADDLE.y, FAN], [0.5, yaw, roll])),
});

// "Running lights or marks along the hull, the dredge gear ... marked no
// brighter", floodlit when it mines: a seam strip along each of the gut's
// three bands, under the carapace — residual audit lines (#890, the header)
// — a strip down each flank, broken at the joins, three lengths to port and
// two to starboard, no two a pair across the keel; a bar over the maw and a
// ring round its mouth, the gear's marks; and three domes: bow, port flank,
// tail, each seated on its plate (`on`).
for (const b of BANDS)
  bar(
    `seam_strip_${b.strip}`,
    photophore,
    [2 * b.half - 0.65, 0.42, 0.46],
    [0, b.y + 0.6, b.x],
    [0, b.yaw, 0]
  );
const strip = (name, i, ahead, share, side, long) => {
  const sgn = side === 'p' ? -1 : 1;
  const x = lipOf(i) + ahead;
  // Laid by the plate's beam at the strip's fore end, where it is narrowest.
  return [name, x, 9, sgn * share * SHELL.half(x + long / 2, i)];
};
directorate.photophores(root, photophore, {
  spots: [
    strip('flank_strip_p0', 1, 5.0, 0.66, 'p', 4.5),
    strip('flank_strip_p1', 2, 5.0, 0.66, 'p', 4.5),
    strip('flank_strip_p2', 3, 5.0, 0.66, 'p', 4.5),
  ],
  size: 4.5,
  h: 0.46,
  depth: 0.46,
  rest: SHELL.skins,
  sink: 0.08,
});
directorate.photophores(root, photophore, {
  spots: [
    strip('flank_strip_s0', 2, 5.7, 0.58, 's', 3.5),
    strip('flank_strip_s1', 3, 5.7, 0.58, 's', 3.5),
  ],
  size: 3.5,
  h: 0.46,
  depth: 0.46,
  rest: SHELL.skins,
  sink: 0.08,
});
bar('maw_bar', photophore, [7.6, 1.0, 0.56], [0, 4.63, MILL.mouth]);
directorate.drums(root, photophore, {
  cut,
  drums: [
    {
      name: 'maw_ring',
      radii: [2.545, 2.545],
      length: 0.65,
      ...drawn([0, MILL.y, MILL.ring], [Math.PI / 2, 0, 0]),
    },
  ],
});
directorate.photophoreDomes(root, photophore, {
  cut,
  r: 0.74,
  domes: [
    [
      'dome_bow',
      { at: [16.4, crown(16.4, -0.2), -0.2], on: 'tergite_0' },
    ],
    [
      'dome_flank_p',
      { at: [5.6, crown(5.6, -7.9), -7.9], on: 'tergite_1' },
    ],
    ['dome_tail', { at: [TAIL[1].at[0], 2.6, -0.3], on: 'tail_2' }],
  ],
});

// "One work lamp hung under the bow on a short mount, its face down at the
// floor the gear works" (#2197): a photophore dome seated in a chitin socket
// under the mill's housing, on the keel line. The socket is rooted `root`
// inside the housing's underside and wholly under its plan; the dome is
// seated on the socket's mouth, half its radius in (`on`). Nothing of either
// shows from above (THE WORK LAMP, the header).
const WORK = { x: 24.65, r: 0.75, socket: { radii: [1.0, 0.9], length: 0.7, root: 0.2 } };
const HOUSING_FOOT = 1.85 - 6 / 2;
const SOCKET_Y = HOUSING_FOOT + WORK.socket.root - WORK.socket.length / 2;
directorate.drums(root, black, {
  cut,
  drums: [
    {
      name: 'work_lamp_socket',
      radii: WORK.socket.radii,
      length: WORK.socket.length,
      at: [WORK.x, SOCKET_Y, 0],
    },
  ],
});
directorate.photophoreDomes(root, photophore, {
  cut,
  r: WORK.r,
  domes: [['work_lamp', { at: [WORK.x, SOCKET_Y - 1.5, 0], on: 'work_lamp_socket' }]],
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'harvester-directorate.glb');
