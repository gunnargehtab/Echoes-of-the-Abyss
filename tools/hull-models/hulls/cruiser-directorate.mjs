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
 * Redrawn in lapped plates (#2269, a hull of #2248's second step;
 * docs/screenshots/issue-2248/target.png). From #2075 until then the
 * shell was eight orbs in a row, each with a pale orb for a lip. It is
 * `lappedShell` now (factions/directorate.mjs): each plate comes out
 * narrow from under the plate ahead and flares to a pale lip that stands
 * over the plate astern, its after corners drawn out to points. The plan, the combs, the masts
 * and every lamp are the hull's own, as they were; "WHAT MOVED" lists
 * what the plates moved.
 *
 * Metre-true at 130 m along +X, drawn in metres with the plates' rims on
 * y = 0: the port comb's mast ends on the bow at +65 and the middle tail
 * blade on the stern at −65, 39.6 m across the limb tips, 39.7 m across
 * the combs' outer points and 19.1 m from the light organ's underside to
 * the long stern mast's point. 150 parts, 6,998 triangles, five
 * materials: the navy's `shell_violet`, `shell_black`, `horn_pale` and
 * `weld_steel` (`hullSkins`, #2248), and `biolight_crimson` at the 6 the
 * export burned at. No material is tagged for the navy's trim sheet, as
 * none was on the port. The eight orbs and their lips were 2,880 of the
 * 5,684 triangles the hull had; the eight plates are 4,014, each a closed
 * solid with a belly and a wall under its lip, and the two bands are
 * 1,020 where they were 840.
 *
 * WHAT IT IS, from the bow. Every figure is the part as cut, read off the
 * built file; a five-sided run is a little under the radius it is drawn
 * on. Plates are numbered from the bow.
 *
 * - **Two hydrophone combs**, `antenna_fore_p` and `antenna_fore_s`, the
 *   reach: two calls at one set of numbers but the point (`antenna`).
 *   Each is a black scape, `_scape`, rooted inside the head plate at
 *   (+39.5, ±5.6), 0.5 m above the rims, running 9.5 m at 0.63 rad
 *   outboard of dead ahead and rising 1.5 m to an elbow at (+47.19,
 *   ±11.23); and a black mast from the elbow, 4.5 m at 0.12 rad outboard
 *   to a bend at (+51.66, ±11.77) and from the bend dead ahead and level
 *   to its point: +65, the bow, to port and +64.4 to starboard. The nose
 *   is at +47.08, so the port mast stands 17.92 m ahead of it and the
 *   starboard 17.32 m. Scape and mast are five-sided runs drawn on radii
 *   of 1.5 m at the shoulder, 1.3 m at the elbow, 1.2 m at the bend and
 *   0.5 m at the point. From the bends forward the two axes are 23.55 m
 *   apart, with nothing between them: this hull has no rostrum.
 * - **Seven spines down each mast's outboard edge**,
 *   `antenna_fore_p_hydrophone_0..6` and `antenna_fore_s_hydrophone_0..6`,
 *   pale and five-sided, level with the mast, at a 1.7 m pitch from 0.4 m
 *   ahead of the bend (x = +52.06 to +62.26), each pointing outboard and
 *   raked 0.45 rad ahead of square, 9 m long at the bend down to 4 m at
 *   the point, drawn on a radius of 0.85 m at the root (`antenna` `comb`).
 *   The longest ends 19.88 m off the keel, 8.1 m outboard of its mast's
 *   axis; the foremost ends at x = +64.0, short of the bow.
 * - **Eight lapped plates**, `tergite_0..7`, violet and black turn about
 *   from the head: 13.1, 13.8, 14.0, 14.0, 14.0, 13.8, 13.6 and 14.0 m
 *   from fore end to lip on the keel, each coming out 2.4 m ahead of the
 *   lip before it. At their lips they are 20.8, 24.8, 27.0, 27.8, 27.0,
 *   25.0, 22.0 and 17.2 m across and their crowns 5.5, 6.4, 6.9, 7.1,
 *   6.8, 6.3, 5.5 and 4.3 m over the rims as cut. Every plate is wider
 *   than it is long and the fourth is the widest. Each comes out at 0.64
 *   of its lip's beam or less, and its two after corners are drawn 2.4
 *   to 3.9 m aft of its lip (`spur: 0.28`: at 0.3 the rims of plates 2, 3
 *   and 4 folded back over themselves and showed their backs from
 *   above). The head is a plate like the rest with a closed, rounded
 *   prow, its point the nose at +47.08. The last is clearly the
 *   smallest: it comes out at 0.57 of its lip's beam and widens evenly
 *   (`early: 1`), so its join is a waist like the rest, and its lip
 *   stands over the fan's roots with a dark wall under it. Each plate is
 *   one closed solid: its skin; its pale lip, `tergite_lip_i`, its own
 *   after band, 1.0 m wide; and `tergite_shade_i`, black, the neck that
 *   comes out from under the lip ahead, the wall under its own lip and
 *   its belly, 2.8 to 4.5 m under the rims.
 * - **A crest and two eyes on the head**: `head_crest`, a black blade
 *   8.1 m long, 2.8 m tall and 0.9 m thick on the keel line, from
 *   x = +35.3 to +43.7, pitched 0.14 rad down toward the nose; the eyes
 *   pale, `eye_p`, 2.2 m across and 2.8 m tall at (+42.9, −4.6), and
 *   `eye_s`, 1.7 m and 2.2 m at (+43.7, +4.0), the port one the larger as
 *   the export's was.
 * - **Six limbs a side**, `limb_s0..5` and `limb_p0..5`, black, paired
 *   across the keel, a pair to each of plates 1 to 6 and rooted under the
 *   plate's flare 2.4 m ahead of its lip, x = +25.0, +13.4, +1.8, −9.8,
 *   −21.2 and −32.4 (`limbs`): a five-sided spar 13 m long on radii of
 *   1.4 m at the root and 0.8 m at the tip, its axis 0.8 m under the
 *   rims, swept 0.45 rad forward, its root 3 m inside the flank at its
 *   own height. The tips are 18.6, 19.5, 19.8, 19.5, 18.7 and 17.6 m off
 *   the keel. Each meets its own plate and the buried fore end of the
 *   plate astern inside it, and nothing else (`contacts.mjs`).
 * - **Twelve darts, the torpedo hardpoints**, `dart_p0..6` and
 *   `dart_s0..4`, steel, each on a black socket, `_socket`: seven to port,
 *   two each on plates 2, 3 and 4 and one on plate 5, and five to
 *   starboard, two each on plates 2 and 3 and one on plate 4, 5.4 m off
 *   the keel, a pair 6.6 and 3.0 m ahead of its plate's lip, the port
 *   single one 3.0 m ahead of it and the starboard single one at the
 *   forward station, and the starboard rank 0.8 m aft of the port's.
 *   Each is 7.5 m long on radii of 1.0 m at the tail and 0.4 m at the
 *   nose, its tail let 0.4 m into the crown, raked 0.5 rad up off the
 *   shell with its nose forward and canted 0.1 rad outboard. Every one
 *   stands on its plate's open back, and none runs through a lip.
 * - **Sixteen dorsal spikes**, `dspike_p0..7` and `dspike_s0..7`, black and
 *   four-sided, a pair to a plate: the port one 2.4 m off the keel and
 *   5.4 m ahead of the plate's lip, the starboard 2.2 m off and 3.6 m
 *   ahead of it, leaned aft, but where a plate carries a mark, a dome or
 *   a gill, which is every plate but the head: there the pair is set by
 *   hand (`DSPIKE.ahead`), so that a spike stands 3.4 m or more along
 *   the hull from a light on its own side and off the line from a light
 *   to the camera at `low`. The port heights cycle 4.1, 5.2 and 6.4 m
 *   and the starboard 4.6, 5.9 and 3.4 m, the export's rule.
 * - **Nine whiskers in two ranks**, black five-sided spines 5.4 m long:
 *   `whisker_fwd_p0..3` on the head plate's port shoulder, 6.2 m off the
 *   keel at x = +35.6 to +40.1 as asked, and `whisker_aft_s0..4` on plate
 *   6's starboard shoulder, 5.0 m off at x = −32.4 to −26.4, each rank at
 *   a 1.5 m pitch and leaned outboard. Each carries its lamp, below.
 * - **Two after masts**, black five-sided spines on the last plate:
 *   `antenna_aft_p`, 12 m long, its point at (−43.1, −7.9) and 11.9 m
 *   above the rims, inside the plan; and `antenna_aft_s`, the accent,
 *   18 m long and leaned further over, its point at (−45.6, +14.3) and
 *   12.5 m above the rims, out over the water off the starboard quarter:
 *   the script refuses it under 4 m outboard of the shell at its own
 *   station (`QUARTER_CLEAR`).
 * - **A keel**, `keel`, black: 68.5 m of seven-sided spar under the
 *   plates, from −34.5 to +34, 3.65 m across and 4.68 m deep, its top
 *   inside the belly of every plate over it; it ends 2.1 m astern of the
 *   last plate's fore end, inside plate 6.
 * - **A light organ under the keel**, `light_organ_strip`, a lamp and a
 *   kit box: 66 m long, 1.6 m across and 0.6 m deep, from x = −33.25 to
 *   +32.75, lying along the keel's lowest ridge, 0.36 m to port of the
 *   keel line, and let 0.3 m into it. Its fore end is the hull's lowest
 *   point, 6.63 m under the rims. It meets the keel and nothing else
 *   (`contacts.mjs`).
 * - **A tail fan of seven blades**, `telson_0..6`, from one point at
 *   x = −45.5 (`tailFan`), black and violet turn about: the middle one
 *   19.5 m long and 5.25 m across, its point the stern; then 18, 15 and
 *   12 m long at 0.3, 0.6 and 0.9 rad off dead astern, 18.86 m across the
 *   outer pair. A black spike, `telson_spike`, 6 m long, is rooted inside
 *   the last plate, comes out through the wall under its lip and lies
 *   over their root.
 * - **Twenty-nine lamps**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs cruiser-directorate`
 * reads the baked map: mirror 0.97; fill 0.45; seven waists of
 * 26, 14, 17, 17, 14, 13 and 16 %, stern to bow, one at each join;
 * forked reach 13 %; six limbs a side standing
 * 4 m clear, and the long stern mast counted as a seventh limb to
 * starboard, which is the roster's 6/7: the band's three a side rests on
 * the six pairs, and the seventh is the accent, no limb; the nearest plan
 * a hull of its own navy, which the same command names live with the
 * nearest kin and the nearest size class. The measure takes a lapped
 * shell as body out to its drawn corners, so a limb's reach is read from
 * the corner beside it. What the measure asks of the shape, which a
 * later edit can break without any part looking wrong:
 *
 * - **A part 3.9 m across or more (3 % of the length) is read as body.**
 *   The scapes are drawn on 1.5 m, the masts on 1.3 m and under, the comb
 *   spines on 0.85 m, the limbs on 1.4 m and the stern masts on 1.0 m, so
 *   the keel between the combs reads as open water and each limb as a
 *   limb. The script refuses a mast or a limb drawn `BODY` across.
 * - **The reach is counted where both masts stand**, so the measure reads
 *   the shorter. The script refuses a mast under a tenth of the length
 *   ahead of the nose (`COMB_REACH`, 17.92 and 17.32 m) and a comb of
 *   fewer than five spines.
 * - **A limb counts at 4 m clear**, off whatever lies beside it. The
 *   script reads each limb's tip against the widest shell from its root's
 *   station to its tip's, corners included, and refuses under 4
 *   (`LIMB_CLEAR`).
 * - **The Corvette is the size class it must stay apart from**, at 0.75,
 *   and the lead is the beam and the combs. The body is 27.8 m across,
 *   0.21 of the length, a little over the Corvette's share.
 *
 * WHAT MOVED when the plates were lapped (#2269), and why:
 *
 * - **The combs' shoulders** are 1.5 m further aft and 1.4 m nearer the
 *   keel, inside the head plate, and each scape 2 m longer to the elbow
 *   it had. A lapped head is a lens with nothing at its rim, and a scape
 *   3 m thick rooted 7 m off the keel stood half in open water. From the
 *   elbow forward the combs are where they were.
 * - **The limbs** are 0.7 m higher, rooted under the flare of their
 *   plates and not at an orb's middle, and 13 m long for 11: the reach is
 *   read from the drawn corner beside each. The hull is 39.5 m across
 *   them where it was 45.2.
 * - **The darts** stand 2.4 m nearer the keel and 0.12 rad less canted,
 *   in the after half of their plates: a plate is narrow where it comes
 *   out, and the band runs outboard of them.
 * - **The dorsal spikes, the domes and the gills** keep their sides,
 *   their plates and their sizes. The domes and the gills stand in the
 *   after half of their plates, where the lip ahead does not hide them
 *   from `low`, the domes up to 2.4 m nearer the keel and the gills 2.2
 *   to 3.5 m nearer it. `dome_s2` is abreast of the after four whiskers,
 *   inboard of them, where it was ahead of all five.
 * - **The crest** is 0.9 m shorter, about the middle it had: a lapped
 *   head carries its lip where the crest's after end stood. **The eyes**
 *   are 0.6 m nearer the keel, on the prow. **The forward whiskers** and
 *   their lamps stand 0.7 m further forward, clear of the head's lip.
 * - **The after whiskers** are 1.0 m nearer the keel, inboard of the
 *   band, and the rank 1.6 m further forward, clear of the lip.
 * - **The keel** is 1.2 m higher and 5.5 m shorter aft, its top inside
 *   the plates' bellies, and the light organ lies under it as it did.
 * - **The telson spike** is rooted inside the last plate and comes out
 *   under its lip; on the crown it ran through the lip.
 * - **The two bands**, below.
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
 * - **"Large layered hull" is eight plates, 27.8 m in beam, 0.21 of the
 *   length**, each plate wider than it is long. The export had eight plate
 *   ranks over a body core and three tail plates. Eight plates give seven
 *   joins. Not taken: a beam 0.18 of the length.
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
 *   is a plate with a rounded prow, with open water on the keel ahead of
 *   it. The export's six telson blades were boxes rolled about the tail's
 *   axis; seven leaves in plan (`tailFan`) put a blade on the keel, whose
 *   point is the stern.
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **The lip is the plate's own after band** (`lappedShell`), so a join
 *   shows as a pale band in value, a shadow under it and a notch in the
 *   outline.
 * - **Darts by plate, on sockets, and steel.** The export ran twelve at one
 *   pitch across its plate joins, in the shell's black, with no socket. Two, two,
 *   two and one, and two, two and one, keeps every socket on one plate;
 *   the count and the sides are the export's, seven to port and five to
 *   starboard.
 * - **The flank bands follow the shell.** The export's were two straight
 *   bars 78 units long, each ribbed three times in black. Each is one
 *   run laid along the plates: on each plate it runs from 0.92 of the
 *   beam where the plate comes out to 0.66 of it at the lip, so it holds
 *   5.6 to 9.8 m off the keel, swells a little on every plate, climbs to
 *   each lip and steps down over it onto the next plate. It crosses the
 *   five joins by 0.5, 1.0, 1.5, 1.8 and 2.0 m in plan, bow to stern,
 *   never by the 3 m a run at one share of the beam jumped from a lip to
 *   a neck, which read as a saw.
 * - **What went**, as `node tools/hull-models/diff.mjs
 *   cruiser-directorate` lists it, thirty-three names: `body_core`; the
 *   eight box plates and their rims, `plate_rank_0..7` and
 *   `plate_rim_0..7`, whose place `tergite_0..7` and their lips took; `head_shield`; `ventral_keel`, which is `keel` now, the name the
 *   navy's builder gives it; `keel_spur_a` and `_b`; the three tail plates
 *   and their lips, `tail_1..3` and `tail_1..3_edge`; and the six
 *   `band_rib_*`. Eighty keep their names: `light_organ_strip`, the crest,
 *   the two eyes, the four antennae and their four lamps, the nine
 *   whiskers and their nine lamps, the twelve darts, the sixteen dorsal
 *   spikes, `telson_0..5`, the telson spike, the two light bands, the
 *   seven domes, the four gills and the head and tail marks. Fifty-eight
 *   were new then: the sixteen plates and lips, the two scapes, the fourteen
 *   comb spines, the twelve limbs, the twelve dart sockets, `keel` and
 *   `telson_6`.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2075/cruiser-floor-test.png): that
 * reading is #2075's, taken on the orbs' map, and it has not been taken
 * again on the lapped plates. What it rested on has not moved from the
 * elbows forward: the two combs, a mast and three rows of teeth each,
 * with nine rows of water on the keel between them. The limb ranks stand
 * 2.8 m nearer the keel a side, and the accent's point is where it was.
 * The waists do not read there (docs/factions.md, #2051).
 *
 * THE LIGHT. The resting band is 36–60, "sustained glow from vents,
 * sensor arrays and lit ports" (SIG 55, `tools/hull-maps/models.mjs`):
 * twenty-nine lamps, twenty-eight of them on an upward face, since the
 * maps look straight down (docs/models-plan.md §3.2 rule 5), and one
 * under the keel.
 *
 * - **Two flank bands**, `light_band_p` and `light_band_s`: five-sided
 *   runs drawn on 0.68 m, lying on the plates' backs 5.6 to 9.8 m off the
 *   keel ("WHAT THE BLOCK DID NOT SAY"), the port one from x = −30.4 to
 *   +31.9 and the starboard from −28.1 to +27.4. Each is one part and one
 *   run from plate 1 to plate 6, drawn only where its plate shows, so no
 *   length of it lies under a lip.
 * - **Seven light domes**, `dome_p0..3` and `dome_s0..2`, a plate each
 *   from plate 1 aft, port and starboard turn about: orbs of 1.7, 1.9,
 *   2.0, 2.0, 1.9, 1.7 and 1.5 m, each seated half its radius into its
 *   plate (`photophoreDomes` `on`), 2.5 to 4.7 m off the keel as seated,
 *   at x = +26.0, +14.5, +2.9, −6.1, −20.1, −31.1 and −43.3. `dome_s0`
 *   stands where plate 2 is tallest, since the mast beam starts at it
 *   and the client holds that lamp within a metre of the highest
 *   (`packages/frontend/test/hullLampSeats.test.mjs`).
 * - **Four gills**, the block's vents, `gill_p0`, `gill_p1`, `gill_s0`
 *   and `gill_s1`: slits 4.2 m across the shoulder and 1.3 m along it, on
 *   plates 1 and 6 to port and plates 1 and 5 to starboard, at x = +29.0,
 *   −28.8, +24.6 and −16.6, 3.5 to 4.9 m off the keel, each lying on the
 *   facet under it.
 * - **A head mark and a tail mark**, the lit ports, `photophore_head` and
 *   `photophore_tail`: each a rank of three points 0.86 m square and
 *   1.35 m apart since #2248 (`pointRank`), where a pad 1.6 m by 1.4 m
 *   stood, about (+43.9, +1.8) on the head plate and (−41.1, −1.2) on the
 *   last, each on the open skin of its plate.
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
 * did, the starboard one begun 4.5 m aft of the port's and ended 2.3 m
 * ahead of it. The owner set that reading too, on 9 December 2026 (#2075):
 * the law's "the photophores are unpaired" is met by a run that differs in
 * length and in both ends, and the issue keeps both lamps' names. The
 * light organ is one lamp, to port of the keel line. The domes alternate
 * sides down the hull; no gill is within 4.4 m of one across the keel
 * along the hull; the two comb lamps are 0.55 m apart along the
 * hull, and `photophores` refuses a mirrored pair.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 230.4 m²
 * facing up, the light organ hidden and none floating; on the orbs it
 * read 234.1. The light that shows from above is 99.1 % of what the
 * orbs showed (`docs/screenshots/issue-2248/step-1/held.mjs`). The bake
 * at E(55) = 22.88 read raw E = 74.51 and dimmed it ×0.307 to 23.03; the light
 * organ adds nothing to either. Nothing else is lit.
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
 * metres and settled on each part as placed. The shell is no ring the
 * measure reads: the plates are fifteen facets from rim to rim but the
 * head, thirteen, and the last, eleven, the exception Block 2c records
 * for a lapped plate. The
 * keel is seven; the two largest domes seven by four and the other five,
 * like the eyes, five by three; the scapes, the masts, the comb spines,
 * the limbs, the darts, the whiskers, the after masts, the fan's blades,
 * the telson spike and the bands five. The sixteen dorsal spikes keep
 * their square, the section the rule names on a `dspike`. `node
 * tools/hull-models/facets.mjs directorate --parts` names no ring of
 * this hull, and its unlit panels read a median edge of 2.38 m, inside
 * the navy's 1 to 3 m.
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
 * The eight plates, bow first: `[fore, lip, half-beam at the lip, crown
 * height at the lip, own]` in metres, each well wider than it is long and
 * the fourth the widest: the block's "large layered hull". Each comes out
 * 2.4 m ahead of the lip before it.
 */
const PLATES = [
  [47.08, 34.0, 10.4, 5.7, { early: 0.8, nose: 0.45 }],
  [36.4, 22.6, 12.4, 6.6],
  [25.0, 11.0, 13.5, 7.1],
  [13.4, -0.6, 13.9, 7.3],
  [1.8, -12.2, 13.5, 7.0],
  [-9.8, -23.6, 12.5, 6.5],
  [-21.2, -34.8, 11.0, 5.7],
  [-32.4, -46.4, 8.6, 4.5, { early: 1, tuck: 0.57 }],
];
const SEGMENTS = PLATES.map(([fore, lip, beam, tall, own = {}]) => [
  (fore + lip) / 2,
  (fore - lip) / 2,
  tall,
  beam,
  own,
]);
const SHELL = directorate.lappedShell({ segments: SEGMENTS, tuck: 0.64, spur: 0.28, cut });
/** Where the shell's crown is at `(x, z)`, lips included. */
const { crown } = SHELL;
/** A plate's lip on the keel, by number. */
const lipOf = (i) => PLATES[i][1];

const { violet, black, horn, steel } = directorate.hullSkins();
// The strength is the export's own, 6 (`red_photophore` until #891).
const LAMP = 6;
const photophore = directorate.ink.biolightCrimson(LAMP);

const root = new THREE.Group();
root.name = 'directorate_cruiser';

// Eight plates, violet and black turn about from the head, each trailing a
// pale lip.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);
/**
 * The head plate's forward end, read off the plate as built: the point of
 * its rounded prow. The eyes, the head mark and the reach's guard all stand
 * off where the plate ends.
 */
root.updateMatrixWorld(true);
const NOSE = new THREE.Box3().setFromObject(root.getObjectByName('tergite_0')).max.x;
if (Math.abs(NOSE - PLATES[0][0]) > 0.005) throw new Error(`cruiser: the head plate ends at ${NOSE}`);

// The head: a black crest on the keel line, pitched down toward the nose as
// the export's was, and two eyes, the port one the larger. No rostrum: the
// keel between the combs is open water from the nose to the bow.
const CREST = { x: 39.5, length: 8.1, height: 2.8 };
add(
  root,
  'head_crest',
  box(CREST.length, CREST.height, 0.9),
  black,
  [CREST.x, crown(CREST.x, 0) + CREST.height / 2 - 0.9, 0],
  [0, 0, -0.14]
);
directorate.eyes(root, horn, {
  cut,
  eyes: [
    ['eye_p', 1.4, { at: [NOSE - 4.2, crown(NOSE - 4.2, -4.6) - 0.2, -4.6] }],
    ['eye_s', 1.1, { at: [NOSE - 3.4, crown(NOSE - 3.4, 4.0) - 0.2, 4.0] }],
  ],
});

// The reach: two hydrophone combs at one set of numbers but the point, the
// port mast's on the bow and the starboard's 0.6 m short of it, so the two
// lamps under the points do not mirror (`photophores`). Each is a scape
// out of the head's shoulder, a mast dead ahead from the bend, and a rank
// of seven spines down the mast's outboard edge (`antenna` `comb`).
const COMB = { count: 7, from: 0.4, pitch: 1.7, lengths: [9, 4], r: 0.85, rake: 0.45, mat: horn };
const MAST = { scape: [1.5, 1.3], whip: [1.3, 1.2, 0.5], to: { p: BOW, s: BOW - 0.6 } };
// Each scape roots inside the head plate and runs to the elbow the combs
// have always had, at (+47.19, ±11.23) and 2 m over the axis.
const SHOULDER = [39.5, 0.5, 5.6];
const ELBOW = [47.19, 2.0, 11.23];
const SCAPE = {
  length: Math.hypot(ELBOW[0] - SHOULDER[0], ELBOW[2] - SHOULDER[2]),
  splay: Math.atan2(ELBOW[2] - SHOULDER[2], ELBOW[0] - SHOULDER[0]),
  rise: ELBOW[1] - SHOULDER[1],
};
const combs = {};
for (const side of ['p', 's'])
  combs[side] = directorate.antenna(
    root,
    { scape: black, whip: black },
    {
      side,
      name: `antenna_fore_${side}`,
      shoulder: SHOULDER,
      scape: { r: MAST.scape, ...SCAPE },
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

// The limb ranks: six a side, a pair to each of plates 1 to 6, rooted
// under the plate's flare, 2.4 m ahead of its lip. `limbs` takes a limb's centre and asks the
// flank half a length back along the fold.
const LIMB = { length: 13, fold: 0.45, y: -0.8, sink: 3, r: [1.4, 0.8], on: [1, 2, 3, 4, 5, 6] };
/** Each limb's root: 2.4 m ahead of its plate's lip, under the plate's flare. */
const LIMB_ROOTS = LIMB.on.map((i) => lipOf(i) + 2.4);
const LIMB_REACH = [LIMB.length * Math.sin(LIMB.fold), LIMB.length * Math.cos(LIMB.fold)];
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + LIMB_REACH[0] / 2),
  y: LIMB.y,
  rim: SHELL.flank,
  sink: LIMB.sink,
  r: LIMB.r,
  length: LIMB.length,
  fold: LIMB.fold,
  cut,
});
// The law's 4 m, off whatever lies beside the limb: the widest shell from
// its root's station to its tip's, which on a limb swept forward is the
// plate ahead as often as its own. Read on the limb's axis against the
// shell as cut, drawn corners included (`SHELL.half`). Nothing
// else stands outboard of the shell along the rank: the bands, the darts
// and the gills are inside it.
const LIMB_CLEAR = LIMB_ROOTS.map((x) => {
  const tip = SHELL.flank(x, LIMB.y) - LIMB.sink + LIMB_REACH[1];
  let beside = 0;
  // Twenty-one stations on an integer count, so the last is the tip's.
  for (let k = 0; k <= 20; k++) beside = Math.max(beside, SHELL.half(x + (k / 20) * LIMB_REACH[0]));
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
// black socket. A dart runs from its tail, let `sink` into the crown, to
// its nose, `up` off the shell and canted `cant` outboard (the Corvette's
// rule). Port: two each on plates 2, 3 and 4 and one on plate 5.
// Starboard: two each on plates 2 and 3 and one on plate 4, the rank set
// 0.8 m aft of the port's, its single one at the forward station, where
// it does not stand between `dome_s1` and a camera abeam.
const DART = { length: 7.5, up: 0.5, cant: 0.1, z: 5.4, sink: 0.4, pair: 1.8 };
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
/**
 * A plate's dart stations, 4.8 m ahead of its lip: two, `DART.pair` either
 * side of that, or one at the after of those two, or the forward (`fore`).
 */
const dartsOn = (i, n, fore = false) => {
  const x = lipOf(i) + 4.8;
  return n === 1 ? [fore ? x + DART.pair : x - DART.pair] : [x + DART.pair, x - DART.pair];
};
directorate.darts(
  root,
  { dart: steel, socket: black },
  {
    cut,
    radii: [0.4, 1.0],
    length: DART.length,
    socket: { size: [2.2, 0.9, 1.6] },
    darts: [
      ...[...dartsOn(2, 2), ...dartsOn(3, 2), ...dartsOn(4, 2), ...dartsOn(5, 1)].map((x, k) =>
        dart('p', k, x)
      ),
      ...[...dartsOn(2, 2), ...dartsOn(3, 2), ...dartsOn(4, 1, true)].map((x, k) =>
        dart('s', k, x - 0.8)
      ),
    ],
  }
);

// Sixteen dorsal spikes, a pair to a plate either side of the spine,
// never across from one another (`DSPIKE.ahead`), leaned aft; the heights cycle by threes, and never the same three on both
// sides (the export's rule). Four-sided, the section the rule names on a
// `dspike`.
const DSPIKE = {
  p: [4.1, 5.2, 6.4],
  s: [4.6, 5.9, 3.4],
  ahead: {
    0: [7.6, 5.8],
    1: [10.4, 9.0],
    2: [5.4, 8.6],
    3: [9.0, 3.6],
    4: [5.4, 10.0],
    5: [8.0, 2.6],
    6: [2.7, 7.0],
    7: [9.6, 7],
  },
};
directorate.spineRank(root, {
  name: 'dspike',
  on: SHELL.rest,
  facets: 4,
  spines: PLATES.flatMap(([, lip], i) => {
    // Ahead of the plate's lip, `[port, starboard]`: by default the port one
    // 1.8 m ahead of the starboard. A plate with a mark, a dome or a gill has
    // its own pair, so that a spike stands 3.4 m or more along the hull from
    // a light on its own side, never abreast of one, and off the line from a
    // light to a low camera off the starboard bow: there it hid a fifth to a
    // third of a dome. On plate 2 the starboard one is forward of the port,
    // clear of `dome_s0`, which stands where that plate is tallest.
    const [xp, xs] = (DSPIKE.ahead[i] ?? [5.4, 3.6]).map((ahead) => lip + ahead);
    return [
      [`p${i}`, black, 1.0, DSPIKE.p[i % 3], [xp, crown(xp, -2.4), -2.4], [-0.42, 0.9, -0.12]],
      [`s${i}`, black, 0.9, DSPIKE.s[i % 3], [xs, crown(xs, 2.2), 2.2], [-0.46, 0.9, 0.1]],
    ];
  }),
});

// The keel: a spar 68.5 m long under plates 0 to 6, pressed to 0.8 of its
// depth across (`keel`'s default).
const KEEL = { x: -0.25, y: -4.0, radii: [2.4, 1.6], length: 68.5 };
directorate.keel(root, black, { ...KEEL, cut });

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
  on: SHELL.rest,
  spines: ['p', 's'].map((side) => {
    const { length, base, dir } = AFT[side];
    const [x, z] = base;
    return [`aft_${side}`, black, 1.0, length, [x, crown(x, z), z], dir];
  }),
});
// What the accent line says of the pair, held: half as long again.
if (AFT.s.length < 1.5 * AFT.p.length)
  throw new Error(`cruiser: the stern masts are ${AFT.s.length} and ${AFT.p.length} m long`);
// And that its point is out over the quarter: 4 m or more outboard of the
// shell at the point's own station, read off the seated mast.
const QUARTER = pointOf('antenna_aft_s', AFT.s.length);
const QUARTER_CLEAR = QUARTER.z - SHELL.half(QUARTER.x);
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
    35.6 + WHISKER.pitch * k,
    -6.2,
    [0.1 + 0.08 * k, 0.8, -0.5 - 0.06 * (k % 2)],
  ]),
  ...[0, 1, 2, 3, 4].map((k) => [
    `aft_s${k}`,
    -32.4 + WHISKER.pitch * k,
    5.0,
    [-0.2 + 0.08 * k, 0.8, 0.5 + 0.06 * (k % 2)],
  ]),
];
directorate.spineRank(root, {
  name: 'whisker',
  on: SHELL.rest,
  spines: whiskers.map(([n, x, z, dir]) => [
    n,
    black,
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
    { bearing: -0.9, length: 12, r: 2.0, skin: black },
    { bearing: -0.6, length: 15, r: 2.4, skin: violet },
    { bearing: -0.3, length: 18, r: 2.7, skin: black },
    { bearing: 0, length: FAN - STERN, r: 2.9, skin: violet },
    { bearing: 0.3, length: 18, r: 2.7, skin: black },
    { bearing: 0.6, length: 15, r: 2.4, skin: violet },
    { bearing: 0.9, length: 12, r: 2.0, skin: black },
  ],
});
directorate.spineRank(root, {
  name: 'telson',
  spines: [['spike', black, 0.7, 6, [FAN + 0.6, 1.6, 0.3], [-0.97, 0.24, 0]]],
});

// "Sustained glow from vents, sensor arrays and lit ports" (the header,
// "THE LIGHT"). First the two flank bands: each one five-sided run laid
// along the plates: on each plate from `BAND.of[0]` of the beam where it
// comes out to `BAND.of[1]` at its lip, a station every 2.4 m or so, drawn
// only where its plate shows. The starboard band begins 4.5 m aft of the
// port's and ends 2.3 m ahead of where the port's ends.
const BAND = { r: 0.68, of: [0.92, 0.66], lift: 0.1, step: 2.4 };
const band = (side, from, to) => {
  const sgn = side === 'p' ? -1 : 1;
  const points = [];
  for (const shape of [...SHELL.shapes].sort((a, b) => b.fore - a.fore)) {
    const n = Math.ceil((shape.fore - shape.lipX) / BAND.step);
    for (let k = 0; k <= n; k++) {
      const s = k / n;
      const t = sgn * (BAND.of[0] + (BAND.of[1] - BAND.of[0]) * s);
      const [x, y, z] = shape.top(s, t);
      if (x > from || x < to) continue;
      // Only where this plate shows: under the lip ahead the band is not drawn.
      const on = SHELL.over(x, z);
      if (!on || on.plate !== shape.plate) continue;
      points.push([x, y + BAND.lift, z]);
    }
  }
  directorate.limbRun(
    root,
    `light_band_${side}`,
    points,
    points.map(() => BAND.r),
    photophore
  );
};
band('p', 33.3, -32.1);
band('s', 29.0, -30.0);

// Seven light domes down the back, a plate each from plate 1 aft, port and
// starboard turn about and four to three, each seated half its radius
// into its plate (`photophoreDomes` `on`), `[name, radius, plate, z, metres
// ahead of the plate's lip]`: in the after half of its plate, where the lip
// ahead does not hide it from a low camera off the bow.
directorate.photophoreDomes(root, photophore, {
  cut,
  domes: [
    ['dome_p0', 1.7, 1, -4.6, 3.2],
    ['dome_s0', 1.9, 2, 2.0, 3.4],
    ['dome_p1', 2.0, 3, -2.3, 3.4],
    ['dome_s1', 2.0, 4, 2.3, 6.0],
    ['dome_p2', 1.9, 5, -2.3, 3.4],
    ['dome_s2', 1.7, 6, 2.2, 3.6],
    ['dome_p3', 1.5, 7, -3.4, 3.0],
  ].map(([name, r, i, z, ahead]) => {
    const x = lipOf(i) + ahead;
    return [name, r, { at: [x, crown(x, z), z], on: `tergite_${i}` }];
  }),
});

// Four gills, the block's "vents": slits 4.2 m across the shoulder and
// 1.3 m along it, 3.5 to 4.9 m off the keel, inboard of the band, two a
// side on plates that carry no dart on that side, each dropped onto the
// facet under it (`photophores` `rest`).
directorate.photophores(root, photophore, {
  spots: [
    ['gill_p0', lipOf(1) + 6.4, 8, -4.0],
    ['gill_p1', lipOf(6) + 6.0, 8, -3.4],
    ['gill_s0', lipOf(1) + 1.9, 8, 4.8],
    ['gill_s1', lipOf(5) + 7.0, 8, 4.0],
  ],
  size: 1.3,
  h: 0.4,
  depth: 4.2,
  rest: SHELL.rest,
});
// The head mark and the tail mark, "lit ports": a rank of three points on
// the head plate to starboard of the crest, and one on the last plate to port
// of the keel.
directorate.photophores(root, photophore, {
  spots: [
    ['photophore_head', NOSE - 3.2, 8, 1.8],
    ['photophore_tail', -41.1, 8, -1.2],
  ],
  points: directorate.pointRank({ size: 1.6, depth: 1.4, strength: LAMP, shell: SHELL }),
  rest: SHELL.rest,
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
