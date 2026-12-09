/**
 * The Cruiser, the Directorate's — 130 m (docs/units.md; the Cruiser block
 * of docs/asset-prompts-3d.md Block 3, read with the Directorate FACTION
 * block, the Directorate's SIZE CLASS block and docs/factions.md
 * "Silhouette law").
 *
 * "Heavy fleet anchor and command vessel (SIG 55 sustained with systems
 * live). Large layered hull, prominent sensor arrays and fixed hydrophone
 * masts; sustained glow from vents, sensor arrays and lit ports — this is
 * a loud ship and it looks it" — said the Directorate's way: "in plan,
 * overlapping curved shell segments with a waist between each, never
 * boxes; paired claws, antennae or planted limbs reaching ahead of the
 * head with open water between them; a rank of limbs down each flank,
 * paired across the keel and standing at least 4 m clear; photophores
 * unpaired", and by the SIZE CLASS block "two hydrophone combs, each
 * antenna a mast with a rank of five spines or more down its outboard
 * edge."
 *
 * Accent: the long stern mast, `antenna_aft_s` — the starboard after hydrophone mast, half as long again as the port's.
 *
 * Built rather than ported (#2075, the last hull of #2023's rollout in
 * this navy's three size classes). Until then this file was a port of the
 * approved export: a chitin box of a body core under eight ranks of box
 * plates, a squared wedge of a head whose point was near the bow, four
 * antennae and nine whiskers each a bare spike aimed at its lamp, three
 * box tail plates and a telson of six rolled boxes, 113 parts and 2,018
 * triangles. The law's measure read that as a mirror of 0.91, no waist,
 * a reach of 8 %, three limbs to port and one to starboard, no accent,
 * and a nearest plan in another navy. Every number below is a shape
 * decision; "WHAT THE OWNER SET" and "WHAT THE BLOCK DID NOT SAY" list
 * them.
 *
 * Metre-true at 130 m along +X, drawn in metres with the hull axis at
 * y = 0: the port comb's mast ends on the bow at +65 and the middle tail
 * blade on the stern at −65, 45.2 m across the limb tips, 39.8 m across
 * the combs' outer points and 20.75 m from the light organ's underside to
 * the long stern mast's point. 138 parts, 5,636 triangles, four materials:
 * the shared kinds' `bruise_violet`, `abyssal_red` and `trench_chitin`,
 * and `biolight_crimson` at the 6 the export burned at. No material is
 * tagged for the navy's trim sheet, as none was on the port.
 *
 * WHAT IT IS, from the bow. Every figure is the part as cut, read off the
 * built file; a five-sided run is a little under the radius it is drawn
 * on. Plates are numbered from the bow.
 *
 * - **Two hydrophone combs**, `antenna_fore_p` and `antenna_fore_s`, the
 *   reach: two calls at one set of numbers but the point (`antenna`).
 *   Each is a chitin scape, `_scape`, rooted in the head plate's shoulder
 *   at (+41.0, ±7.0), 1.2 m above the axis, running 7.5 m at 0.6 rad
 *   outboard of dead ahead and rising 0.8 m to an elbow at (+47.19,
 *   ±11.23); and a violet mast from the elbow, 4.5 m at 0.12 rad outboard
 *   to a bend at (+51.66, ±11.77) and from the bend dead ahead and level
 *   to its point: +65, the bow, to port and +64.4 to starboard. The nose
 *   is at +47.08, so the port mast stands 17.92 m ahead of it and the
 *   starboard 17.32 m. Scape and mast are five-sided runs drawn on radii
 *   of 1.5 m at the shoulder, 1.3 m at the elbow, 1.2 m at the bend and
 *   0.5 m at the point. From the bends forward the two axes are 23.55 m
 *   apart, with nothing between them: this hull has no rostrum.
 * - **Seven spines down each mast's outboard edge**,
 *   `antenna_fore_p_hydrophone_0..6` and `antenna_fore_s_hydrophone_0..6`,
 *   red and five-sided, level with the mast, at a 1.7 m pitch from 0.4 m
 *   ahead of the bend (x = +52.06 to +62.26), each pointing outboard and
 *   raked 0.45 rad ahead of square, 9 m long at the bend down to 4 m at
 *   the point, drawn on a radius of 0.85 m at the root (`antenna` `comb`).
 *   The longest ends 19.88 m off the keel, 8.1 m outboard of its mast's
 *   axis; the foremost ends at x = +64.0, short of the bow.
 * - **Eight shell plates**, `tergite_0..7`, violet and trench chitin turn
 *   about from the head: orbs 17.36 m long from the head to the fifth,
 *   then 16.97, 16.20 and 15.43 m; 20.36, 24.24, 26.37, 27.15, 26.37,
 *   24.43, 21.33 and 17.45 m across; and 9.2, 10.8, 11.8, 12.0, 11.6,
 *   10.6, 9.2 and 7.6 m deep. Every plate is wider than it is long and
 *   the fourth is the widest. Each lies 6.85, 5.85, 5.85, 5.85, 5.66, 5.59
 *   and 5.32 m over the next, and where two cross the plan draws in. Each
 *   plate trails a red lip, `tergite_ridge_i`, an orb 0.74 of its plate's
 *   beam at the join, 15.07, 17.94, 19.52, 20.09, 19.52, 18.08, 15.78 and
 *   12.91 m across and inside the plan.
 * - **A crest and two eyes on the head**, red: `head_crest`, a blade
 *   9 m long, 2.8 m tall and 0.9 m thick on the keel line, pitched 0.14 rad
 *   down toward the nose; `eye_p`, 2.2 m across and 2.8 m tall at (+42.9,
 *   −5.1), and `eye_s`, 1.7 m and 2.2 m at (+43.7, +4.7), the port one the
 *   larger as the export's was.
 * - **Six limbs a side**, `limb_s0..5` and `limb_p0..5`, chitin, paired
 *   across the keel, a pair to each of plates 1 to 6 and rooted at the
 *   plate's widest station, x = +28.0, +16.5, +5.0, −6.5, −18.0 and −29.0
 *   (`limbs`): a five-sided spar 11 m long on radii of 1.4 m at the root
 *   and 0.8 m at the tip, its axis 1.5 m under the hull's, swept 0.45 rad
 *   forward. The tips are 21.04, 22.19, 22.59, 22.17, 21.12 and 19.43 m
 *   off the keel. Each meets its own plate and nothing else
 *   (`contacts.mjs`).
 * - **Twelve darts, the torpedo hardpoints**, `dart_p0..6` and
 *   `dart_s0..4`, red, each on a chitin socket, `_socket`: seven to port,
 *   two each on plates 2, 3 and 4 and one on plate 5, and five to
 *   starboard, two each on plates 2 and 3 and one on plate 4, 7.8 m off
 *   the keel, a pair 3.8 m apart either side of its plate's centre and
 *   the starboard rank 0.8 m aft of the port's. Each is 7.5 m long on
 *   radii of 1.0 m at the tail and 0.4 m at the nose, its tail let 0.4 m
 *   into the crown, raked 0.5 rad up off the shell with its nose forward
 *   and canted 0.22 rad outboard. No dart stands on a join.
 * - **Sixteen dorsal spikes**, `dspike_p0..7` and `dspike_s0..7`, red and
 *   four-sided, a pair to a plate: the port one 2.4 m off the keel and
 *   1.6 m ahead of the plate's centre, the starboard 2.2 m off and 0.2 m
 *   aft of it, leaned aft. The port heights cycle 4.1, 5.2 and 6.4 m and
 *   the starboard 4.6, 5.9 and 3.4 m, the export's rule.
 * - **Nine whiskers in two ranks**, violet five-sided spines 5.4 m long:
 *   `whisker_fwd_p0..3` on the head plate's port shoulder, 6.2 m off the
 *   keel at x = +34.9 to +39.4 as asked, and `whisker_aft_s0..4` on plate
 *   6's starboard shoulder, 6.0 m off at x = −34.0 to −28.0, each rank at
 *   a 1.5 m pitch and leaned outboard. Each carries its lamp, below.
 * - **Two after masts**, chitin five-sided spines on the last plate:
 *   `antenna_aft_p`, 12 m long, its point at (−43.14, −7.93) and 12.73 m
 *   above the axis, inside the plan; and `antenna_aft_s`, the accent,
 *   18 m long and leaned further over, its point at (−45.80, +14.52) and
 *   12.95 m above the axis. That point is 9.0 m outboard of the shell at
 *   its own station (`QUARTER_CLEAR`) and 5.1 m outboard of the tail
 *   fan's widest reach, 9.43 m off the keel.
 * - **A keel**, `keel`, chitin: 74 m of seven-sided spar under the
 *   plates, from −40 to +34, 3.65 m across and 4.68 m deep.
 * - **A light organ under the keel**, `light_organ_strip`, a lamp and a
 *   kit box: 66 m long, 1.6 m across and 0.6 m deep, from x = −36 to +30,
 *   lying along the keel's lowest ridge, 0.36 m to port of the keel line,
 *   and let 0.3 m into it. Its fore end is the hull's lowest point, 7.80 m
 *   under the axis. It meets the keel and nothing else (`contacts.mjs`).
 * - **A tail fan of seven blades**, `telson_0..6`, from one point at
 *   x = −45.5 (`tailFan`), chitin and violet turn about: the middle one
 *   19.5 m long and 5.25 m across, its point the stern; then 18, 15 and
 *   12 m long at 0.3, 0.6 and 0.9 rad off dead astern, 18.86 m across the
 *   outer pair. A red spike, `telson_spike`, 6 m long, lies over their
 *   root.
 * - **Twenty-nine lamps**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs cruiser-directorate` read
 * the baked map on 9 December 2026: mirror 0.98 (0.975); fill 0.44; seven
 * waists of 17, 19, 21, 22, 22, 20 and 15 %, stern to bow, at x = −35.25,
 * −24.4, −12.75, −1.0, +10.9, +22.75 and +34.0; forked reach 13 % (13.5);
 * six limbs a side, 8.62 to 9.33 m clear to port and 8.72 to 9.19 m to
 * starboard, and the long stern mast counted as a seventh limb to
 * starboard, 7.38 m clear, which is the roster's 6/7: the band's three a
 * side rests on the six pairs, and the seventh is the accent, no limb;
 * nearest plan the Directorate's Corvette, which
 * is also its nearest kin and its nearest size class. The same command
 * reads all three live, and nothing reads a ranking past them. What the
 * measure asks of the shape, which a later edit can break without any
 * part looking wrong:
 *
 * - **A part 3.9 m across or more (3 % of the length) is read as body.**
 *   The scapes are drawn on 1.5 m, the masts on 1.3 m and under, the comb
 *   spines on 0.85 m, the limbs on 1.4 m and the stern masts on 1.0 m, so
 *   the keel between the combs reads as open water and each limb as a
 *   limb. The script refuses a mast or a limb drawn `BODY` across.
 * - **The reach is counted where both masts stand**, so the measure reads
 *   the shorter: 17.5 m. The script refuses a mast under a tenth of the
 *   length ahead of the nose (`COMB_REACH`, 17.92 and 17.32 m) and a comb
 *   of fewer than five spines.
 * - **A notch counts from a tenth of the widest body beam**, 28.0 m on
 *   the map: 2.8 m. The seven joins read 3.0, 4.25, 5.25, 6.0, 6.0, 5.0
 *   and 3.0 m deep, stern to bow. The band asks three.
 * - **A limb counts at 4 m clear**, off whatever lies beside it. The
 *   script reads each limb's tip against the widest shell from its root's
 *   station to its tip's, 8.21, 8.26, 8.26, 8.24, 8.19 and 8.10 m, and
 *   refuses under 4 (`LIMB_CLEAR`).
 * - **The nearest plan is the Corvette's, and the lead is the beam.** The
 *   body is 27.15 m across, 0.21 of the length, a little over the
 *   Corvette's share. A trial build a seventh broader, 0.24 of the
 *   length, read a Consortium hull nearest and left the band; one a
 *   seventh slimmer stayed in band and read closer to the Corvette, the
 *   size class it must stay apart from at 0.75.
 *
 * THE PLAN FEATURE THE OTHER TWO LACK: the combs, by the SIZE CLASS block.
 * The Light Scout reaches with two bare whips and the Corvette with two
 * claws, each a hand on an arm; this hull's reach is two masts with a
 * rank of seven spines down the outboard edge of each, and it carries no
 * claw and no bare whip. The Verger carries a comb on its port antenna
 * alone, and rule 3's 0.85 between kinds holds the two apart.
 *
 * WHAT THE OWNER SET, readings taken on 9 December 2026 with the lit
 * sheet and the floor test in hand (#2075; docs/asset-prompts-3d.md, "The
 * Directorate's reach says what the hull is for"):
 *
 * - **The accent is the long stern mast, to starboard**, `antenna_aft_s`.
 *   The law asks for one part a player can point at. Both antennae are
 *   combed, so the comb cannot be the accent as it is the Verger's, and
 *   the combs stay a pair at one set of numbers. The export drew its after
 *   starboard antenna the longer of its after two, and the longer stays on
 *   that side: 18 m against 12 m, leaned out so its point stands over the
 *   water off the starboard quarter where the port mast's stays inside the
 *   plan. Not taken: one comb the larger, or a detail already drawn.
 * - **Six limb pairs, swept 0.45 rad forward.** The law asks three a
 *   side. A pair to each plate but the head, which carries the combs, and
 *   the last, which carries the fan. Swept forward as the navy's are
 *   (`limbs`), since limbs swept aft read as the Commune's trailing parts.
 *   Not taken: six pairs nearly square to the keel, five pairs, or four;
 *   trial builds with five and with four stayed in band.
 * - **"Large layered hull" is eight plates, 27.15 m in beam, 0.21 of the
 *   length**, each plate wider than it is long. The export had eight plate
 *   ranks over a body core and three tail plates. Eight orbs give seven
 *   joins, all seven in the middle 70 % of the length. Not taken: a beam
 *   0.18 of the length, the slimmer trial under "THE PLAN".
 * - **"Fixed hydrophone masts" are four: the two combs and the two after
 *   masts**, as the export had four antennae, each with its lamp. The
 *   export's were bare spikes aimed at their lamps, the fore pair 20.4 and
 *   16.6 units long and splayed wide.
 * - **"Prominent sensor arrays" are the combs' spines and the nine
 *   whiskers**, four forward to port and five aft to starboard as the
 *   export had them. The two ranks stand on the shoulders inside the plan,
 *   so the bristle the plan shows is the comb's.
 * - **The light organ stays under the keel**, `light_organ_strip`: the
 *   issue keeps every lamp's name, and the first build of this redraw had
 *   dropped this one. It is where the export had it, crimson, under the
 *   keel and under the plates, nine tenths of the keel's length as the
 *   export's was, and no map sees it ("THE LIGHT").
 * - **Accepted as built**: no rostrum; seven tail blades, `telson_6` the
 *   new one; the two keel spurs and the six band ribs gone; and the two
 *   comb masts 0.6 m unequal, which is no accent. The law lets a rostrum
 *   stand between the reach where the brief has one, and this brief has
 *   none: the export's head was a wedge that ran to a point, and this head
 *   is a plate, blunt at the nose, with open water on the keel ahead of
 *   it. The export's six telson blades were boxes rolled about the tail's
 *   axis; seven leaves in plan (`tailFan`) put a blade on the keel, whose
 *   point is the stern.
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **The lip is the Corvette's**: the Dredge's ridge moved to the join
 *   and drawn inside the plan, 0.74 of the beam, so a join shows as a red
 *   band in value and a notch in the outline.
 * - **Darts by plate, on sockets, and red.** The export ran twelve at one
 *   pitch across its plate joins, in chitin, with no socket. Two, two,
 *   two and one, and two, two and one, keeps every socket on one plate;
 *   the count and the sides are the export's, seven to port and five to
 *   starboard.
 * - **The flank bands follow the shell.** The export's were two straight
 *   bars 78 units long, each ribbed three times in chitin. Each is one
 *   run laid along the shoulder at 0.85 of the shell's half-beam, so it
 *   draws in at every join, and the ribs are gone: the joins break it.
 * - **What went**, as `node tools/hull-models/diff.mjs
 *   cruiser-directorate` lists it, thirty-three names: `body_core`; the
 *   eight box plates and their rims, `plate_rank_0..7` and
 *   `plate_rim_0..7`, whose place `tergite_0..7` and `tergite_ridge_0..7`
 *   take; `head_shield`; `ventral_keel`, which is `keel` now, the name the
 *   navy's builder gives it; `keel_spur_a` and `_b`; the three tail plates
 *   and their lips, `tail_1..3` and `tail_1..3_edge`; and the six
 *   `band_rib_*`. Eighty keep their names: `light_organ_strip`, the crest,
 *   the two eyes, the four antennae and their four lamps, the nine
 *   whiskers and their nine lamps, the twelve darts, the sixteen dorsal
 *   spikes, `telson_0..5`, the telson spike, the two light bands, the
 *   seven domes, the four gills and the head and tail marks. Fifty-eight
 *   are new: the sixteen plates and lips, the two scapes, the fourteen
 *   comb spines, the twelve limbs, the twelve dart sockets, `keel` and
 *   `telson_6`.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2075/cruiser-floor-test.png), the baked
 * albedo map, 520 by 183, averaged eight pixels to one is 65 by 23. The
 * grid begins at the map's stern edge and one map pixel outside its port
 * edge, the one spare row of 184; a grid begun elsewhere moves every ink
 * figure here. A pixel's ink is the share of its 64 map pixels whose alpha
 * is over half. Rows are counted from the port edge and columns from the
 * stern, from 0.
 *
 * - **The plates** are nine rows about the keel, rows 7 to 15, each inked
 *   0.94 or more from column 16 to column 53, and a row either side, 6 and
 *   16, solid at each plate and part-inked at the joins.
 * - **Each port limb** is a diagonal two pixels wide through rows 1 to 4.
 *   The darker pixel of each row is 0.64 to 0.98 on `limb_p0` to `_p4`. On
 *   `limb_p5`, the aftmost, it is 0.56, 0.86 and 0.77 in rows 2 to 4 and
 *   0.03 in row 1. `limb_p1`, `_p2` and `_p3` reach row 0 as well, at
 *   0.19, 0.44 and 0.33; the other three do not.
 * - **The port comb** is its mast in row 5, 0.42 to 1.00 over columns 55
 *   to 64, and three rows of teeth outboard of it: seven pixels at 0.23 to
 *   0.77 in row 4, five at 0.08 to 0.42 in row 3 and three at 0.08 to 0.23
 *   in row 2, with one pixel of row 1 at 0.02.
 * - **Between the two combs** rows 7 to 15 are empty over columns 56 to
 *   64, nine rows of water on the keel.
 * - **The accent** inks faintly: its four darkest pixels are a diagonal
 *   off the starboard quarter, 0.53 in row 16, 0.27 in row 17 and 0.31 and
 *   0.14 in row 18, in columns 9 to 11, and three more beside them are
 *   0.05 or less. No pixel of it reaches 0.56, the least a port limb's
 *   darker pixel reads in rows 2 to 4. Rows 17 and 18 are rows the
 *   starboard limb rank stands in, from column 18 forward, and the measure
 *   counts the mast as a seventh starboard limb ("THE PLAN"). The pixels
 *   across the keel from those seven, off the port quarter, are empty.
 *
 * The waists do not read there (docs/factions.md, #2051).
 *
 * THE LIGHT. The resting band is 36–60, "sustained glow from vents,
 * sensor arrays and lit ports" (SIG 55, `tools/hull-maps/models.mjs`):
 * twenty-nine lamps, twenty-eight of them on an upward face, since the
 * maps look straight down (docs/models-plan.md §3.2 rule 5), and one
 * under the keel.
 *
 * - **Two flank bands**, `light_band_p` and `light_band_s`: five-sided
 *   runs drawn on 0.65 m, lying on the crown at 0.85 of the shell's
 *   half-beam, the port one 65.4 m long from x = −32.1 to +33.3 and the
 *   starboard 59.1 m from −30.0 to +29.0.
 * - **Seven light domes**, `dome_p0..3` and `dome_s0..2`, a plate each
 *   from plate 1 aft, port and starboard turn about: orbs of 1.7, 1.9,
 *   2.0, 2.0, 1.9, 1.7 and 1.5 m, each seated half its radius into its
 *   plate (`photophoreDomes` `on`), 3.6 to 4.9 m off the keel as asked.
 * - **Four gills**, the block's vents, `gill_p0`, `gill_p1`, `gill_s0`
 *   and `gill_s1`: slits 4.2 m across the shoulder and 1.3 m along it, on
 *   plates 1 and 6 to port and plates 1 and 5 to starboard, at x = +31.1,
 *   −26.4, +26.0 and −18.6 as seated, each lying on the facet under it.
 * - **A head mark and a tail mark**, the lit ports, `photophore_head` and
 *   `photophore_tail`: pads 1.6 m by 1.4 m, at (+44.8, +1.8) on the head
 *   plate and (−41.9, −1.2) on the last.
 * - **Thirteen sensor lamps**: `antenna_tip_fp`, `_fs`, `_ap` and `_as`,
 *   level pads 1.1 m square under the points of the four masts, and
 *   `whisker_tip_fwd_p0..3` and `whisker_tip_aft_s0..4`, pads 0.9 m
 *   square under the points of the nine whiskers, each point standing
 *   through its pad (#890's pads, by name).
 * - **The light organ**, `light_organ_strip`, under the keel (the owner's
 *   reading above). RESIDUAL AUDIT LINE: it shows under 0.25 m² from
 *   above, and `exportGlb` warns on it at every build, as the export's did
 *   and the port's header recorded (#890 review, rulings 1 and 6: a lamp
 *   is moved because it is hidden, never for gate 3's headroom, and a
 *   ventral organ carried to the back is a different fixture). The maps
 *   see the flank bands instead, and the conn view sees the strip.
 *
 * Unpaired but for the two bands, which run both flanks as the export's
 * did, the starboard one begun 4.3 m aft of the port's and ended 2.1 m
 * ahead of it. The owner set that reading too, on 9 December 2026 (#2075):
 * the law's "the photophores are unpaired" is met by a run that differs in
 * length and in both ends, and the issue keeps both lamps' names. Not
 * taken: one band broken at a join, or one ended a plate short. The light
 * organ is one lamp, to port of the keel line. The
 * domes alternate sides down the hull; no gill is within
 * 5 m of one across the keel along the hull; the two comb lamps are 0.55 m
 * apart along the hull, and `photophores` refuses a mirrored pair.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 234.6 m²
 * facing up, the light organ hidden and none floating: the bands 77.9
 * and 71.1, the
 * domes 49.4 together, the gills 21.9, the two marks 4.4 and the thirteen
 * sensor lamps 9.9, the least of them 0.50. The bake at E(55) = 22.88
 * read raw E = 67.84 and dimmed it ×0.338, and intake read 65.48 at its
 * 2 px/m; the light organ adds nothing to either, and the albedo and
 * emissive maps are the same bytes with it as without. The model before read 75.12, ×0.305 and 73.48, baked the same
 * day on the same machine, over 170.3 m². E is per pixel of plan, and the
 * plan covers 40,991 pixels of the map where it covered 27,761. Nothing
 * else is lit: the eyes, the crest, the lips, the darts, the comb spines
 * and the spikes are `abyssal_red`, cladding.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_fore_p`, `antenna_aft_p`,
 * `limb_p*`, `dart_p*`, `dspike_p*`, `eye_p`, `whisker_fwd_p*`, `dome_p*`,
 * `gill_p*` and `light_band_p` are at −z, and `antenna_aft_s`, the accent,
 * at +z. The port ran the export's `_p` parts through `drawn` to the same
 * side.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the eight plates and their
 * lips fifteen round and seven down; the keel seven; the two largest
 * domes seven by four and the other five, like the eyes, five by three;
 * the scapes, the masts, the comb spines, the limbs, the darts, the
 * whiskers, the after masts, the fan's blades, the telson spike and the
 * bands five. The sixteen dorsal spikes keep their square, the section
 * the rule names on a `dspike`. `node tools/hull-models/facets.mjs
 * directorate --parts` names no ring of this hull.
 *
 * Every part comes from `factions/directorate.mjs` but the crest and the
 * light organ, kit boxes, and no builder there changed for this hull.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 130;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();
/** The measure reads a part this far across or more as body: 3 % of the length (docs/factions.md). */
const BODY = 0.03 * L;

/**
 * The carapace, bow first: `[x, half-length, half-height, half-beam]`, the
 * scales the orbs are drawn at (hulls/corvette-directorate.mjs). Eight
 * plates on centres 10.5 to 11.5 m apart, each well wider than it is long,
 * the fourth the widest: the block's "large layered hull". Each plate
 * crosses the next where both have drawn in, which is the waist the
 * silhouette law asks for; the stations and beams are what the measure's
 * waists, reach and nearest plan rest on (the header, "THE PLAN").
 */
const SEGMENTS = [
  [38.5, 9.0, 4.6, 10.5],
  [28.0, 9.0, 5.4, 12.5],
  [16.5, 9.0, 5.9, 13.6],
  [5.0, 9.0, 6.0, 14.0],
  [-6.5, 9.0, 5.8, 13.6],
  [-18.0, 8.8, 5.3, 12.6],
  [-29.0, 8.4, 4.6, 11.0],
  [-39.5, 8.0, 3.8, 9.0],
];
/**
 * The trailing lip: the Corvette's, the Dredge's ridge (`TERGITE_RIDGE`)
 * moved to the join and drawn inside the plan, so it marks the waist in
 * value and does not fill it.
 */
const RIDGE = { at: -0.62, size: [0.2, 0.85, 0.74], lift: 0.5 };
/** Where the shell's crown is at `(x, z)`, lips included, and its flank at `(x, y)`. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, RIDGE);
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, RIDGE);
const PLATES = SEGMENTS.map((_, i) => `tergite_${i}`);
const SHELL = SEGMENTS.flatMap((_, i) => [`tergite_${i}`, `tergite_ridge_${i}`]);

const violet = directorate.ink.bruiseViolet();
const red = directorate.ink.abyssalRed();
const chitin = directorate.ink.trenchChitin();
// The strength is the export's own, 6 (`red_photophore` until #891).
const photophore = directorate.ink.biolightCrimson(6);

const root = new THREE.Group();
root.name = 'directorate_cruiser';

// Eight plates, violet and chitin turn about from the head, each trailing a
// red lip: `tergites`' keys are the tergite hulls' violet, red and black,
// and this hull's livery is the shared kinds'.
directorate.tergites(
  root,
  { violet, red: chitin, black: red },
  { segments: SEGMENTS, lip: 'ridge', ridge: RIDGE, cut }
);
/**
 * The head plate's forward end, read off the plate as built: an orb is cut
 * inside its scale, by a share its side count sets, and the eyes, the head
 * mark and the reach's guard all stand off where the plate ends.
 */
root.updateMatrixWorld(true);
const NOSE = new THREE.Box3().setFromObject(root.getObjectByName('tergite_0')).max.x;

// The head: a red crest on the keel line, pitched down toward the nose as
// the export's was, and two eyes, the port one the larger. No rostrum: the
// keel between the combs is open water from the nose to the bow.
const CREST = { x: SEGMENTS[0][0] + 1, length: 9, height: 2.8 };
add(
  root,
  'head_crest',
  box(CREST.length, CREST.height, 0.9),
  red,
  [CREST.x, crown(CREST.x, 0) + CREST.height / 2 - 0.9, 0],
  [0, 0, -0.14]
);
directorate.eyes(root, red, {
  cut,
  eyes: [
    ['eye_p', 1.4, { at: [NOSE - 4.2, crown(NOSE - 4.2, -5.2) - 0.2, -5.2] }],
    ['eye_s', 1.1, { at: [NOSE - 3.4, crown(NOSE - 3.4, 4.6) - 0.2, 4.6] }],
  ],
});

// The reach: two hydrophone combs at one set of numbers but the point, the
// port mast's on the bow and the starboard's 0.6 m short of it, so the two
// lamps under the points do not mirror (`photophores`). Each is a scape
// out of the head's shoulder, a mast dead ahead from the bend, and a rank
// of seven spines down the mast's outboard edge (`antenna` `comb`).
const COMB = { count: 7, from: 0.4, pitch: 1.7, lengths: [9, 4], r: 0.85, rake: 0.45, mat: red };
const MAST = { scape: [1.5, 1.3], whip: [1.3, 1.2, 0.5], to: { p: BOW, s: BOW - 0.6 } };
const combs = {};
for (const side of ['p', 's'])
  combs[side] = directorate.antenna(
    root,
    { scape: chitin, whip: violet },
    {
      side,
      name: `antenna_fore_${side}`,
      shoulder: [SEGMENTS[0][0] + 2.5, 1.2, 7.0],
      scape: { r: MAST.scape, length: 7.5, splay: 0.6, rise: 0.8 },
      whip: { r: MAST.whip, length: 4.5, splay: 0.12, to: MAST.to[side] },
      comb: COMB,
    }
  );
// The SIZE CLASS block's five spines or more, and the law's tenth of the
// length: each mast's point ahead of the nose. A scape or a mast as far
// across as `BODY` would be read as body and the keel as closed.
const COMB_REACH = ['p', 's'].map((side) => combs[side].tip[0] - NOSE);
if (COMB.count < 5) throw new Error(`cruiser: a comb of ${COMB.count} spines; the block asks five`);
if (Math.min(...COMB_REACH) < L / 10)
  throw new Error(
    `cruiser: the combs reach ${COMB_REACH.map((c) => c.toFixed(2))} m ahead of the nose`
  );
if (2 * Math.max(...MAST.scape, ...MAST.whip) >= BODY)
  throw new Error(`cruiser: a comb's mast is drawn ${BODY} m across or more, and reads as body`);

// The limb ranks: six a side, a pair to each of plates 1 to 6, rooted at
// the plate's widest station. `limbs` takes a limb's centre and asks the
// flank half a length back along the fold.
const LIMB = { length: 11, fold: 0.45, y: -1.5, sink: 1.2, r: [1.4, 0.8], on: [1, 2, 3, 4, 5, 6] };
const LIMB_REACH = [LIMB.length * Math.sin(LIMB.fold), LIMB.length * Math.cos(LIMB.fold)];
directorate.limbs(root, chitin, {
  xs: LIMB.on.map((i) => SEGMENTS[i][0] + LIMB_REACH[0] / 2),
  y: LIMB.y,
  rim,
  sink: LIMB.sink,
  r: LIMB.r,
  length: LIMB.length,
  fold: LIMB.fold,
  cut,
});
// The law's 4 m, off whatever lies beside the limb: the widest shell from
// its root's station to its tip's, which on a limb swept forward is the
// plate ahead as often as its own. Read on the limb's axis against the
// plates' scales, which a fifteen-sided orb is cut 3 % inside. Nothing
// else stands outboard of the shell along the rank: the bands, the darts
// and the gills are inside it.
const LIMB_CLEAR = LIMB.on.map((i) => {
  const x = SEGMENTS[i][0];
  const tip = rim(x, LIMB.y) - LIMB.sink + LIMB_REACH[1];
  let beside = 0;
  // Twenty-one stations on an integer count, so the last is the tip's.
  for (let k = 0; k <= 20; k++) beside = Math.max(beside, rim(x + (k / 20) * LIMB_REACH[0], 0));
  return tip - beside;
});
if (Math.min(...LIMB_CLEAR) < 4)
  throw new Error(
    `cruiser: the limbs stand ${LIMB_CLEAR.map((c) => c.toFixed(2))} m clear of the shell`
  );
if (2 * Math.max(...LIMB.r) >= BODY)
  throw new Error(`cruiser: a limb is drawn ${BODY} m across or more, and reads as body`);

// The torpedo hardpoints: twelve darts, seven to port and five to
// starboard, grouped by plate so no dart stands on a join, each on a
// chitin socket. A dart runs from its tail, let `sink` into the crown, to
// its nose, `up` off the shell and canted `cant` outboard (the Corvette's
// rule). Port: two each on plates 2, 3 and 4 and one on plate 5.
// Starboard: two each on plates 2 and 3 and one on plate 4, the rank set
// 0.8 m aft of the port's.
const DART = { length: 7.5, up: 0.5, cant: 0.22, z: 7.8, sink: 0.4, pair: 1.9 };
const dart = (side, k, x) => {
  const sgn = side === 'p' ? -1 : 1;
  const tail = [x, crown(x, sgn * DART.z) - DART.sink, sgn * DART.z];
  const nose = [
    x + DART.length * Math.cos(DART.up) * Math.cos(DART.cant),
    tail[1] + DART.length * Math.sin(DART.up),
    tail[2] + sgn * DART.length * Math.cos(DART.up) * Math.sin(DART.cant),
  ];
  const [at, rot] = directorate.spanning(tail, nose);
  return { name: `dart_${side}${k}`, at, rot, socket: { at: [x - 0.1, tail[1], tail[2]] } };
};
/** A plate's dart stations: one on its centre, or two `DART.pair` either side of it. */
const dartsOn = (i, n) => {
  const [x] = SEGMENTS[i];
  return n === 1 ? [x] : [x + DART.pair, x - DART.pair];
};
directorate.darts(
  root,
  { dart: red, socket: chitin },
  {
    cut,
    radii: [0.4, 1.0],
    length: DART.length,
    socket: { size: [2.2, 0.9, 1.6] },
    darts: [
      ...[...dartsOn(2, 2), ...dartsOn(3, 2), ...dartsOn(4, 2), ...dartsOn(5, 1)].map((x, k) =>
        dart('p', k, x)
      ),
      ...[...dartsOn(2, 2), ...dartsOn(3, 2), ...dartsOn(4, 1)].map((x, k) =>
        dart('s', k, x - 0.8)
      ),
    ],
  }
);

// Sixteen dorsal spikes, a pair to a plate either side of the spine, the
// port one 1.8 m ahead of the starboard and never across from it, leaned
// aft; the heights cycle by threes, and never the same three on both
// sides (the export's rule). Four-sided, the section the rule names on a
// `dspike`.
const DSPIKE = { p: [4.1, 5.2, 6.4], s: [4.6, 5.9, 3.4] };
directorate.spineRank(root, {
  name: 'dspike',
  on: PLATES,
  facets: 4,
  spines: SEGMENTS.flatMap(([x], i) => [
    [
      `p${i}`,
      red,
      1.0,
      DSPIKE.p[i % 3],
      [x + 1.6, crown(x + 1.6, -2.4), -2.4],
      [-0.42, 0.9, -0.12],
    ],
    [`s${i}`, red, 0.9, DSPIKE.s[i % 3], [x - 0.2, crown(x - 0.2, 2.2), 2.2], [-0.46, 0.9, 0.1]],
  ]),
});

// The keel: a spar 74 m long under plates 0 to 7, pressed to 0.8 of its
// depth across (`keel`'s default).
const KEEL = { x: -3, y: -5.2, radii: [2.4, 1.6], length: 74 };
directorate.keel(root, chitin, { ...KEEL, cut });

// The light organ, `light_organ_strip`, under the keel where the export
// had it (the header, "WHAT THE OWNER SET"): a kit box, as the export's
// was. A seven-sided spar pressed across the beam has no flat underside;
// its lowest line is a ridge a little to port of the keel line, deeper at
// the fore end than the aft. The strip lies along that ridge, read off the
// keel as built, and is let `sink` into it.
const STRIP = { length: 66, depth: 0.6, across: 1.6, sink: 0.3 };
const ridgeAt = (fore) => {
  const mesh = root.getObjectByName('keel');
  mesh.updateMatrixWorld(true);
  const at = mesh.geometry.getAttribute('position');
  let low = null;
  for (let i = 0; i < at.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld);
    if (v.x > KEEL.x === fore && (!low || v.y < low.y)) low = v;
  }
  return low;
};
const RIDGE_LINE = [ridgeAt(false), ridgeAt(true)];
const ridgeRun = RIDGE_LINE[1].clone().sub(RIDGE_LINE[0]);
if (STRIP.length >= ridgeRun.x)
  throw new Error(`cruiser: a light organ ${STRIP.length} m long under a keel of ${KEEL.length} m`);
add(
  root,
  'light_organ_strip',
  box(STRIP.length, STRIP.depth, STRIP.across),
  photophore,
  RIDGE_LINE[0]
    .clone()
    .lerp(RIDGE_LINE[1], 0.5)
    .add(new THREE.Vector3(0, STRIP.sink - STRIP.depth / 2, 0))
    .toArray(),
  // Euler XYZ turns about Z first: pitch up to the ridge's slope, then yaw to its line.
  [0, -Math.atan2(ridgeRun.z, ridgeRun.x), Math.atan2(ridgeRun.y, ridgeRun.x)]
);

/** A seated spine's axis and point, read off the scene: `spineRank` moves a foot onto the shell. */
const axisOf = (mesh) => new THREE.Vector3(0, 1, 0).applyEuler(mesh.rotation);
const pointOf = (name, length) => {
  const mesh = root.getObjectByName(name);
  return mesh.position.clone().addScaledVector(axisOf(mesh), length / 2);
};
/** Where a lamp pad sits on a spine: `inset` back from the point along it, so the point stands through the pad. */
const under = (name, length, inset) =>
  pointOf(name, length)
    .addScaledVector(axisOf(root.getObjectByName(name)), -inset)
    .toArray();

// The after masts, "fixed hydrophone masts", on the last plate: the port
// one short and steep, and the starboard one the accent, half as long
// again and leaned out over the quarter, its point outboard of the tail.
const AFT = {
  p: { length: 12, base: [-38.6, -4.6], dir: [-0.36, 0.86, -0.3] },
  s: { length: 18, base: [-36.5, 3.6], dir: [-0.5, 0.6, 0.62] },
};
directorate.spineRank(root, {
  name: 'antenna',
  on: PLATES,
  spines: ['p', 's'].map((side) => {
    const { length, base, dir } = AFT[side];
    const [x, z] = base;
    return [`aft_${side}`, chitin, 1.0, length, [x, crown(x, z), z], dir];
  }),
});
// What the accent line says of the pair, held: half as long again.
if (AFT.s.length < 1.5 * AFT.p.length)
  throw new Error(`cruiser: the stern masts are ${AFT.s.length} and ${AFT.p.length} m long`);
// And that its point is out over the quarter: 4 m or more outboard of the
// shell at the point's own station, read off the seated mast.
const QUARTER = pointOf('antenna_aft_s', AFT.s.length);
const QUARTER_CLEAR = QUARTER.z - rim(QUARTER.x, 0);
if (QUARTER_CLEAR < 4)
  throw new Error(
    `cruiser: the long stern mast's point is ${QUARTER_CLEAR.toFixed(2)} m outboard of the shell`
  );

// "Prominent sensor arrays": nine whiskers in two ranks on the port and
// starboard shoulders, four on the head plate to port and five on plate 6
// to starboard, 1.5 m apart, each leaned outboard and a little further
// along the hull than the one before it.
const WHISKER = { length: 5.4, r: 0.45, pitch: 1.5 };
const whiskers = [
  ...[0, 1, 2, 3].map((k) => [
    `fwd_p${k}`,
    SEGMENTS[0][0] - 3.6 + WHISKER.pitch * k,
    -6.2,
    [0.1 + 0.08 * k, 0.8, -0.5 - 0.06 * (k % 2)],
  ]),
  ...[0, 1, 2, 3, 4].map((k) => [
    `aft_s${k}`,
    SEGMENTS[6][0] - 5.0 + WHISKER.pitch * k,
    6.0,
    [-0.2 + 0.08 * k, 0.8, 0.5 + 0.06 * (k % 2)],
  ]),
];
directorate.spineRank(root, {
  name: 'whisker',
  on: PLATES,
  spines: whiskers.map(([n, x, z, dir]) => [
    n,
    violet,
    WHISKER.r,
    WHISKER.length,
    [x, crown(x, z), z],
    dir,
  ]),
});

// The tail: seven blades fanned from one point inside the last plate,
// port to starboard, the middle one ending on the stern; and the spike
// over their root.
const FAN = -45.5;
directorate.tailFan(root, {
  at: [FAN, 0.2],
  blades: [
    { bearing: -0.9, length: 12, r: 2.0, skin: chitin },
    { bearing: -0.6, length: 15, r: 2.4, skin: violet },
    { bearing: -0.3, length: 18, r: 2.7, skin: chitin },
    { bearing: 0, length: FAN - STERN, r: 2.9, skin: violet },
    { bearing: 0.3, length: 18, r: 2.7, skin: chitin },
    { bearing: 0.6, length: 15, r: 2.4, skin: violet },
    { bearing: 0.9, length: 12, r: 2.0, skin: chitin },
  ],
});
directorate.spineRank(root, {
  name: 'telson',
  on: ['tergite_7'],
  spines: [['spike', red, 0.7, 6, [FAN + 1.5, crown(FAN + 1.5, 0.3), 0.3], [-0.92, 0.38, 0]]],
});

// "Sustained glow from vents, sensor arrays and lit ports" (the header,
// "THE LIGHT"). First the two flank bands: each one five-sided run laid
// along the shoulder at `BAND.of` of the shell's half-beam, a station
// every 3 m or so, lying on the crown there and so drawing in at every
// join. The starboard band begins 4 m aft of the port's and ends 2 m
// ahead of where the port's ends.
const BAND = { r: 0.65, of: 0.85, lift: 0.1, step: 3 };
const band = (side, from, to) => {
  const sgn = side === 'p' ? -1 : 1;
  const n = Math.round((from - to) / BAND.step);
  const points = [];
  for (let k = 0; k <= n; k++) {
    const x = from + ((to - from) * k) / n;
    const z = BAND.of * rim(x, 0);
    points.push([x, crown(x, z) + BAND.lift, sgn * z]);
  }
  directorate.limbRun(
    root,
    `light_band_${side}`,
    points,
    points.map(() => BAND.r),
    photophore
  );
};
band('p', SEGMENTS[1][0] + 5, SEGMENTS[6][0] - 3);
band('s', SEGMENTS[1][0] + 1, SEGMENTS[6][0] - 1);

// Seven light domes down the back, a plate each from plate 1 aft, port and
// starboard turn about and four to three, each seated half its radius
// into its plate (`photophoreDomes` `on`), 2.6 m aft of the plate's centre
// but the sixth, which stands 2.4 m ahead of its own, clear of the
// whiskers.
directorate.photophoreDomes(root, photophore, {
  cut,
  domes: [
    ['dome_p0', 1.7, 1, -4.6],
    ['dome_s0', 1.9, 2, 4.3],
    ['dome_p1', 2.0, 3, -4.9],
    ['dome_s1', 2.0, 4, 4.0],
    ['dome_p2', 1.9, 5, -4.5],
    ['dome_s2', 1.7, 6, 4.4],
    ['dome_p3', 1.5, 7, -3.6],
  ].map(([name, r, i, z]) => {
    const x = SEGMENTS[i][0] + (i === 6 ? 2.4 : -2.6);
    return [name, r, { at: [x, crown(x, z), z], on: `tergite_${i}` }];
  }),
});

// Four gills, the block's "vents": slits 4.2 m across the shoulder and
// 1.3 m along it, at 0.56 of the half-beam, two a side on plates that
// carry no dart on that side, each dropped onto the facet under it
// (`photophores` `rest`).
directorate.photophores(root, photophore, {
  spots: [
    ['gill_p0', SEGMENTS[1][0] + 3.0, 8, -0.56 * SEGMENTS[1][3]],
    ['gill_p1', SEGMENTS[6][0] + 2.6, 8, -0.56 * SEGMENTS[6][3]],
    ['gill_s0', SEGMENTS[1][0] - 2.0, 8, 0.56 * SEGMENTS[1][3]],
    ['gill_s1', SEGMENTS[5][0] - 0.6, 8, 0.56 * SEGMENTS[5][3]],
  ],
  size: 1.3,
  h: 0.4,
  depth: 4.2,
  rest: SHELL,
});
// The head mark and the tail mark, "lit ports": a pad on the head plate
// to starboard of the crest and one on the last plate to port of the keel.
directorate.photophores(root, photophore, {
  spots: [
    ['photophore_head', NOSE - 2.4, 8, 1.8],
    ['photophore_tail', SEGMENTS[7][0] - 2.4, 8, -1.2],
  ],
  size: 1.6,
  h: 0.4,
  depth: 1.4,
  rest: SHELL,
});

// The sensor arrays' lamps: a level pad under the point of each of the
// four masts and the nine whiskers, the point standing through it (#890's
// pads, by name). The two comb masts' pads are 0.6 m apart along the hull
// as their points are, and `photophores` refuses a mirrored pair.
const lamp = (name, at) => [name, ...at, [0, 0, 0]];
directorate.photophores(root, photophore, {
  spots: [
    lamp('antenna_tip_fp', [combs.p.tip[0] - 0.7, combs.p.tip[1] + 0.2, combs.p.tip[2]]),
    lamp('antenna_tip_fs', [combs.s.tip[0] - 0.65, combs.s.tip[1] + 0.2, combs.s.tip[2]]),
    lamp('antenna_tip_ap', under('antenna_aft_p', AFT.p.length, 0.9)),
    lamp('antenna_tip_as', under('antenna_aft_s', AFT.s.length, 0.9)),
  ],
  size: 1.1,
  h: 0.3,
});
directorate.photophores(root, photophore, {
  spots: whiskers.map(([n]) =>
    lamp(`whisker_tip_${n}`, under(`whisker_${n}`, WHISKER.length, 0.7))
  ),
  size: 0.9,
  h: 0.25,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'cruiser-directorate.glb');
