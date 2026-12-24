/**
 * The Verger — the Directorate's cohort transport, 100 m (docs/units.md,
 * "The transports"; the Verger block of docs/asset-prompts-3d.md Block 3,
 * read with the Directorate FACTION block and docs/factions.md "Silhouette
 * law").
 *
 * "The cohort's way down, 100 m — four berths of hull taken below the
 * Shelf line at PR-3 (SIG 14 idle, 26 cruise, 38 with a full hold; no
 * weapon; 800 hull). A deep-pressure hull, domed like the Precentor's: a
 * head plate, four bay plates behind it and a stern plate, lapped, each
 * coming out narrow from under the plate ahead and flaring to a pale lip
 * that stands over the plate astern, its after corners drawn out to
 * points, a waist at each of the three joins between the bay plates, the
 * two amidships plates the widest and as deep under the rims as they are
 * tall over them, and the stern plate the smallest, with a single ducted
 * drive standing out of its after wall. A short rostrum on the keel with
 * an antenna reaching ahead of the head either side of it and open water
 * between: the port antenna the hydrophone comb, the heavier, a rank of
 * spines down its outboard edge as the Precentor's boom carries them, and
 * the starboard a bare feeler. A listening dome forward, bedded in the
 * forward bay plate's open back clear of both joins. Four cohort bays set
 * into its belly behind pressure hatches low on the flanks, one to a bay
 * plate, alternating sides, each standing off its flank on a collar square
 * to the hull, a lug, so its rim shows past the corners of the plate
 * ahead. A rank of four walking limbs down each flank, paired across the
 * keel, one pair to a bay plate, rooted ahead of the bay and under its
 * level and held out square to the hull, clear of the shell and of the
 * hatch. Ballast tanks bedded in the belly either side of a heavy keel
 * with a raked stem. Lit low and cold at the hatch rims and at a boss on
 * the dome's crown; the doors behind the rims stay dark until the bays are
 * occupied, when they glow through their hatches."
 *
 * Accent: the hydrophone comb, `antenna_p` — the port antenna, the only one with a rank of spines.
 *
 * Redrawn in lapped plates (#2270, a hull of #2248's second step; the
 * plate is `lappedShell`, factions/directorate.mjs, which the Thurible
 * wore first, #2268). The model before it was six orbs with the
 * Precentor's rib across each join (#2027): the lips of its two after
 * plates lay inside the plate ahead, and its dome lay across the join
 * behind the head. `lappedShell` refuses those orbs' stations as they
 * stood, the plates standing too close under the head, so every plate is
 * drawn again here. The block was amended to the plate first, and this
 * file answers the amended block. What a player knew the hull by is kept:
 * six plates swelling to the two amidships, the comb to port, the dome
 * forward with its lit boss, a lit hatch standing off the flank of each
 * bay plate by turns, four limbs a side, the keel with a tank either
 * side, the one duct. "WHAT MOVED" lists the rest, and what was lost.
 *
 * Metre-true at 100 m along +X, the plates' rims on y = 0: the port
 * antenna's point is the bow at +50 and the duct's mouth the stern at −50,
 * 51.9 m across the tips of the widest limb pair and 35.4 m from the
 * keel's underside to the tip of the tallest spine. 99 parts, 5,452
 * triangles, six finishes: the navy's `shell_violet`, `shell_black`,
 * `horn_pale` and `weld_steel` (`hullSkins`, #2248), `biolight_unlit`,
 * and `biolight_crimson` at two strengths, 1 on the rims and the boss and
 * 1.7 on the marks. The model before was 95 parts and 5,114 triangles.
 *
 * WHAT IT IS, from the bow. Every figure is read off the built file.
 *
 * - **Two antennae**, `antenna_p` and `antenna_s`. Each is a black scape
 *   rooted in the head at (+30, ±6.6), 1 m above the rims, 7.2 m long,
 *   splayed 0.47 rad outboard and rising 1.3 m to an elbow at (+36.4,
 *   ±9.9); and a black whip from the elbow, 4 m at 0.1 rad outboard to a
 *   bend at (+40.4, ±10.3) and from the bend dead ahead and level to its
 *   point (`antenna`). The port whip's point is at +50.0, the bow; the
 *   starboard's at +49.4. The elbows, the bends and every radius are the
 *   model before's.
 * - **The hydrophone comb**, `antenna_p_hydrophone_0..4`: five pale
 *   five-sided spines off the port whip's outboard side, as the model
 *   before had them (`antenna` `comb`). The starboard whip carries none.
 * - **A rostrum on the keel**: a black five-sided point 9 m long, its base
 *   3.6 m inside the head's nose and its point at +42.0.
 * - **Six lapped plates**, `tergite_5..0`, the head, four bay plates and
 *   the stern plate, black and violet by turns from the head. On the keel
 *   the head runs from a rounded nose at +36.6 to its lip at +24.0, and
 *   the others come out 2.5 m ahead of the lip before them and run to
 *   lips at +10.0, −5.0, −20.0, −35.0 and −43.0. At their lips they are
 *   24.0, 38.0, 44.0, 44.0, 36.0 and 25.0 m across and 8.7, 12.1, 14.1,
 *   14.1, 11.65 and 7.95 m tall, bow to stern: the two amidships plates
 *   match and are the widest. Their after corners are drawn 2.4, 2.85,
 *   3.3, 2.6, 3.6 and 2.5 m aft of their lips. Each plate is three parts
 *   and one closed solid: its skin; its pale lip, `tergite_lip_i`; and
 *   `tergite_shade_i`, black, the neck that comes out from under the lip
 *   ahead, the wall under its own lip and its belly.
 * - **The bellies.** A pressure hull is round in section, so each plate
 *   is about as deep under the rims as it is tall over them: 9.0, 14.3,
 *   15.2, 15.2, 14.35 and 8.2 m, bow to stern. The three after bay plates
 *   hold part of that depth forward of the lip (`lappedShell` `trough`),
 *   0.45, 0.7 and all of it, bow to stern: as much as still comes out
 *   from under the belly ahead. So the underside is nearly one trough
 *   that steps at each join. With bellies that rose with their crowns it
 *   was saw-toothed, and the keel and the tanks were swallowed at every
 *   lip.
 * - **The listening dome**, violet: 10.8 m long and 10.9 m across as cut,
 *   centred on the keel at x = +17.6 on the forward bay plate, its top
 *   11.1 m above the rims and 2.0 m over the plate's crown under its
 *   centre. It stands on that plate's skin alone: its foot runs from
 *   x = +14.3 to +22.55, 3 m short of the plate's own lip and 1.45 m
 *   abaft the head's. The plate rises 2.05 m under its foot, so its after
 *   side is the deeper bedded: its widest ring is 0.9 m under the shell
 *   at the fore end and 4.9 m at the after. Six black five-sided studs
 *   3.4 m long stand round it, and on its crown the lit boss,
 *   `dome_crown`, 2.5 by 2.6 m as cut, facing straight up, the size it
 *   was. Behind it and to port, `dome_aft`: a violet dome 5.9 m long and
 *   6.0 m across at (+3.5, −5.5) on plate 3, its top 1.0 m over the
 *   plate, its widest ring 0.5 to 3.4 m under the shell.
 * - **Five dorsal spines**, black, five-sided, raked 0.35 rad forward,
 *   on alternate sides from the stern to plate 3: 5 m at (+29.5, +3) on the head, 8 m
 *   at (+7.2, +4) on plate 3, 8 m at (−8, −3) on plate 2, 7 m at (−22.3,
 *   +4) on plate 1 and 5 m at (−37.5, −3) on the stern plate. The tallest
 *   tip is 17.6 m above the rims.
 * - **Nine shoulder spines**, black, 4.5 to 6.5 m long, five to six
 *   tenths of the half-beam out: a pair on each of the four aft plates,
 *   the port one the longer by a metre, and one to starboard on the
 *   forward bay plate (`spineRank`). Their stations along each plate are
 *   typed a spine at a time, so that every dorsal and shoulder spine
 *   stands 4 m or more along the hull from every light on its own side,
 *   a hatch's rim counted from its nearer edge, but for three beside a
 *   rim: `shoulder_spine_1` 2.4 m, `dorsal_spine_2` 3.3 m and
 *   `dorsal_spine_3` 3.5 m from one.
 * - **Four hatches**, `hatch_s0`, `hatch_p1`, `hatch_s2` and `hatch_p3`,
 *   numbered from the stern, one on each bay plate 4.2 m ahead of its lip
 *   (x = −30.8, −15.8, −0.8 and +14.2), alternating sides from starboard,
 *   2 m below the rims. Each is a steel collar 5.7 m across at its mouth
 *   and 6.5 m long from above, a lug: it stands 3 m proud of the flank,
 *   square to the hull and canted 10 to 13° down, its foot 1.9 m inside
 *   the flank all round. On its mouth are a door in the unlit finish, a
 *   lit rim, and two black dogs (`pressureHatches` `flank`). The rims
 *   reach 17.8, 21.15, 20.3 and 18.7 m off the keel, 3.5 to 3.9 m
 *   outboard of the flanks they stand on and 0.2 to 1.7 m inboard of
 *   their own plates' lips. Every door looks on open water: nothing of
 *   the shell stands within 14 m of one along its own axis.
 * - **Four limbs a side**, `limb_s0..3` and `limb_p0..3`, black, paired
 *   across the keel and rooted at x = −25.8, −10.8, +4.2 and +19.2: 9.2 m
 *   ahead of each bay plate's lip and 5 m ahead of its hatch. No limb
 *   touches a hatch (`contacts.mjs`). Each is 13.6 m long, five sides on
 *   radii of 1.35 and 0.8 m, level 6 m under the rims, which is under the
 *   hatches' feet, and square to the hull, its root 2.2 m inside the
 *   flank at that height (`limbs`). The tips are 23.25, 25.95, 24.7 and
 *   21.7 m off the keel, stern to bow.
 * - **The keel**: a black eleven-sided spar 44 m long from x = −31 to
 *   +13, 6.0 m across from above and 7.5 m deep, its underside at −17.8,
 *   2.6 m under the amidships bellies. Its fore end is raked: the
 *   underside ends 3.4 m abaft the top (`keel` `rake`). Its top is inside
 *   the belly of every plate it runs under, all along.
 * - **Two ballast tanks**, steel capsules 5.5 m across either side of the
 *   keel, 10.4 to 15.8 m below the rims: the starboard 35.6 m long from
 *   x = −27.8 to +7.8, the port 31.6 m from −19.8 to +11.8. Each is
 *   bedded in the bellies all along, 0.8 m of the starboard one's top or
 *   more and 0.3 m of the port one's, and hangs 1.5 m under them at the
 *   lips and up to 4.9 m between.
 * - **The ducted drive**: a violet duct 12.9 m across over the last 10 m
 *   of the hull, a black hub and three steel vanes inside it, as the
 *   model before had it. Its fore end is 3 m inside the stern plate's
 *   after wall, the whole of its fore ring inside that plate, whose belly
 *   is as deep as its crown is tall for it; 7 m of it stands astern of
 *   the plate's lip on the keel, between the plate's two corners at
 *   −45.5.
 * - **Four photophore marks**, below.
 *
 * WHAT IS ROOTED IN WHAT. The whole root end of each scape, of the
 * rostrum, of every limb and of every spine is inside the shell or the
 * dome it stands on; every collar's foot ring is inside the flank; and the
 * hub's apex and both domes' undersides are inside the shell. Measured
 * off the scene as built with `lappedShell` `inside`, a root end as its
 * cap's ring and three rings inside it, and the keel's and the tanks'
 * tops at a hundred stations along each.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs verger` reads the baked
 * map: mirror 0.92; fill 0.50; three waists, stern to bow, at the three
 * joins between the bay plates; forked reach 13 %; four limbs a side 4 m
 * clear, 4.3 m the least; the nearest plan a hull of its own navy. The
 * same command reads the waists' depths and which hull that is, live.
 * What the measure asks of the shape, which a later edit can break
 * without any part looking wrong:
 *
 * - **A part 3 m thick or more (3 % of the length) is read as body.** The
 *   limbs, the scapes, the whips, the comb and the rostrum are under it.
 *   So are the last metres of a drawn corner: the measure's opening
 *   strips a corner's point, and a lip reads narrower on the map than it
 *   is drawn.
 * - **A notch counts from a tenth of the widest body beam.** The join
 *   behind the head is no waist and need not be: the forward bay plate
 *   is 11.3 m of half-beam where the head's corners end, and the head's
 *   lip 12 m. The join ahead of the stern plate is outside the middle
 *   70 % of the length. So the block's "a waist at each of the three
 *   joins between the bay plates" is those three and no more.
 * - **A hatch's collar is body, and takes the mirror with it**: 0.92
 *   with four lugs on alternate sides, where the hull without them reads
 *   0.98.
 * - **A limb is read from the body nearest its tip**, and a collar is
 *   body. The limbs are 13.6 m long and square to the hull for that: at
 *   10 m and swept 0.22 rad forward, the two a side that stand ahead of a
 *   hatch read 3.3 to 3.8 m clear.
 * - **A plate folds over itself where it flares fast and its corners are
 *   long.** A corner is drawn aft by a share of the half-beam, and where
 *   the rim is running outboard faster than the corner runs aft the
 *   plate's edge doubles back in plan, its back faces show from above, and
 *   `lappedShell` refuses it. Plates 3 and 4, which come
 *   out from under narrower plates, did so at the default corner, 0.2:
 *   theirs are 0.15, and plate 4 widens evenly (`early: 1.3`).
 *
 * WHAT SHOWS OF THE HATCHES, since they are how a player knows this hull
 * carries. A lapped plate is widest at its lip, so a hatch ahead of the
 * lip sits inboard of the corners of the plate ahead, and on a collar
 * 1.5 m proud its rim hid behind them: none of the after starboard rim
 * showed from low off the bow. Each rim's pixels with the hull drawn,
 * over its pixels drawn alone, from the target's cameras, the four
 * hatches' range, the model before's in brackets: 58 to 61 % at the home
 * pitch (57 to 58); 78 to 80 % from low abeam (80 to 82); 67 to 68 %
 * from low off the bow (65 to 70); 70 to 85 % at the home pitch with the
 * bow turned 60° to the eye (72 to 86). What hides the rest is the
 * hatch's own door and dogs, as it was. Three things bought it: the
 * collars 3 m proud and square to the hull, where a collar on the flank's
 * own normal looked 20 to 28° forward and into the plate ahead; the
 * hatches close ahead of their own lips, as far abaft the plate ahead as
 * a collar's foot allows; and the limbs under the hatches' level, since
 * a limb level with a hatch and ahead of it crossed its rim from the bow
 * quarter.
 *
 * WHAT MOVED from the model before, and why:
 *
 * - **The plates.** Each carries the orb's half-beam at its lip. They are
 *   8.7 to 14.1 m tall there for orbs 7 to 13.2 m in half-height, and
 *   8.2 to 15.2 m deep under the rims.
 * - **Volume: what was lost and what was kept.** A transport's silhouette
 *   has to say volume. The hull is 29.3 m from belly to crown amidships
 *   for 26.4 and 35.4 m over all for 36.5, and from the target's three
 *   cameras its body shows 89, 95 and 94 % of the area the orbs showed.
 *   What was lost is the orbs' bulge between the joins: a plate is flat
 *   from neck to lip where an orb swelled, and narrow where it comes out.
 *   The first lapped draft stood 24.7 m amidships and showed 78 to 85 %.
 * - **The ribs and their pale lines are gone**: a lapped plate's lip is
 *   its own after edge, and all six show.
 * - **The dome lies on one plate.** It is 10.9 m across for 12.6 and
 *   stands 3.9 m further aft, on the forward bay plate, where it lay
 *   across the join behind the head. **The aft dome** stands 6 m further
 *   aft, clear of the forward bay plate's lip.
 * - **The hatches are lugs**, above: 5.7 m across for 6, on collars 3 m
 *   proud for 1.8, square to the hull, their rims 0.33 m thick for 0.3.
 *   They stand 4.2 m ahead of their plates' lips, where the orbs carried
 *   them amidships.
 * - **The limbs** are 13.6 m long for 10, square for 0.22 rad forward,
 *   and 6 m under the rims for 2, above. They root 5 m ahead of their
 *   hatches, as they did. The hull is 51.9 m across them for 57.1.
 * - **The keel is 44 m long for 59**, under the after three and a half
 *   bay plates, and its fore end is raked where it was a flat face.
 *   **The tanks** are 8 m shorter each and stand about a metre lower and
 *   a metre nearer the keel, bedded in the bellies.
 * - **The antennae** root 2 m further aft and 0.9 m nearer the keel,
 *   where the head is deep enough to hold a scape's whole root end, and
 *   each scape is 2.2 m longer to the elbow it had.
 * - **Two spines are new**, the head's dorsal spine and the forward bay
 *   plate's shoulder spine, on two plates that carried none. With the
 *   studs drawn stouter, 0.65 m for 0.5, they also bring the hull's
 *   unlit panels inside the navy's band, below: the longer limbs and
 *   collars had taken the median past it. The other spines moved with
 *   their plates and clear of the lights.
 * - **All nine lights**, below.
 *
 * THE LIGHT. "Lit low and cold at the hatch rims and at a boss on the
 * dome's crown", and the band table's "nearly black; navigation marks
 * only" for a hull that idles at SIG 14: nine lit parts, the names and
 * the strengths the model before had. Four rims; the crown boss; and four
 * photophore marks, each a rank of three points 0.49 m square and 0.99 m
 * apart (`pointRank`, #2248), at (−40.2, +4) on the stern plate, (−25,
 * −7) on plate 1, (−8.3, +8) on plate 2 and (+31, −5) on the head: port
 * and starboard by turns, none answering another across the keel. Each
 * lies on the skin of one plate, clear of every lip (`photophores` on a
 * lapped shell refuses any other). `photophore_3` lay athwart along the
 * head's rib and lies along the head's back. The rims moved with their
 * hatches, up to 6.3 m, and the boss 3.9 m with the dome. Nothing astern
 * is lit: the block puts no light on the drive.
 *
 * The light audit (`lightAudit`, printed by `exportGlb`) reads 23.1 m²
 * facing up, none hidden and none floating. The lit faces that look up,
 * summed off the file, are 103.3 % of the model before's. The bake at E(14) = 1.22 read raw E = 6.31 and dimmed it ×0.193
 * (`tools/hull-maps/models.mjs`, sig 14).
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `antenna_p` and its comb, `limb_p*`,
 * `hatch_p1`, `hatch_p3`, `photophore_1`, `photophore_3` and `dome_aft`
 * are at −z, and so are the stern plate's and plate 2's dorsal spines.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`). The shell is
 * no ring the measure reads: every plate is cut fifteen facets from rim
 * to rim, the rule's ceiling, which Block 2c records as the lapped
 * plate's exception. The dome is fifteen by seven, the aft dome nine by
 * five and the crown boss five by three; the hatch collars eleven, and
 * their rims and doors nine; the keel and the drive's hub eleven and its
 * duct fifteen; the rostrum, the antennae, the comb, the limbs and every
 * spine five, and the dogs four. `node tools/hull-models/facets.mjs
 * directorate --parts` names two rings of this hull, as it did before:
 * the two ballast capsules' caps, twelve a turn where the rule's share at
 * 2.8 m is nine, since a capsule draws its two caps to an even count
 * (#1371). It reads the unlit panels at a median edge of 2.5 m over 69,
 * inside the navy's 1 to 3 m, where the model before read 3.6 m.
 *
 * Three options were written for this redraw (directorate.mjs), and none
 * changes a hull that passes none: `pressureHatches` `flank`, the shell's
 * half-beam at a station and a height, for a hull whose shell is not
 * `tergites`' orbs; `lappedShell` `trough`, a belly that holds its depth
 * forward; and `keel` `rake`.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 100;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The six plates, stern first: `[fore, lip, half-beam at the lip, crown
 * height at the lip, own]` in metres. Plate 0 is the stern plate, plates 1
 * to 4 carry the bays and plate 5 is the head; the two amidships plates
 * match. The half-beams and heights are the orbs' this hull had (#2027); a
 * plate carries them at its lip, where an orb carried them amidships. Each
 * comes out 2.5 m ahead of the lip before it. The stations and beams are
 * what the measure's waists, reach and nearest plan rest on.
 */
const PLATES = [
  [-32.5, -43, 12.5, 8.2, { tuck: 0.6, early: 0.8, belly: 1 }],
  [-17.5, -35, 18, 12, { belly: 1.2, trough: 1 }],
  [-2.5, -20, 22, 14.5, { tuck: 0.66, spur: 0.12, belly: 1.05, trough: 0.7 }],
  [12.5, -5, 22, 14.5, { tuck: 0.6, spur: 0.15, belly: 1.05, trough: 0.45 }],
  [26.5, 10, 19, 12.5, { early: 1.3, spur: 0.15, belly: 1.15 }],
  [36.6, 24, 12, 9, { tuck: 0.8, nose: 0.42, belly: 1 }],
];
/** The same as `lappedShell` takes a plate: its middle, half-length, height and half-beam at the lip. */
const SEGMENTS = PLATES.map(([fore, lip, beam, tall, own = {}]) => [
  (fore + lip) / 2,
  (fore - lip) / 2,
  tall,
  beam,
  own,
]);
// A pressure hull is round in section: the underside is nearly as deep as the crown is tall.
const SHELL = directorate.lappedShell({ segments: SEGMENTS, belly: 0.9, cut });
const { crown } = SHELL;
/** The four plates that carry a bay and a limb pair, and each bay's station: ahead of its plate's lip. */
const BAYS = [1, 2, 3, 4];
const BAY_X = BAYS.map((i) => PLATES[i][1] + 4.2);

const { violet, black, horn, steel } = directorate.hullSkins();
const crimson = directorate.ink.biolightCrimson();
const LIGHT = directorate.pointRank({ size: 1.1, shell: SHELL });
const points = directorate.ink.biolightCrimson(LIGHT.strength);
const unlit = directorate.ink.biolightUnlit();

const root = new THREE.Group();
root.name = 'directorate_verger';

// The body: six lapped plates, violet and black by turns from the stern,
// each trailing a pale lip over the plate astern.
directorate.lappedPlates(root, { violet, black, lip: horn }, SHELL);

// A short rostrum on the keel, between the antennae, its base inside the
// head. Under 3 m across, or the measure reads it as body and the reach as
// unforked.
const ROSTRUM = { tip: 42, r: 1.3, length: 9 };
directorate.rostrum(root, black, { ...ROSTRUM, cut });

// The antennae, each by its own call (`antenna`): the port one the
// hydrophone comb — the accent — the heavier, its point the bow; the
// starboard one a bare feeler 0.6 m short of it. The comb's foremost spine
// is raked ahead, and `metreTrue` refuses the hull if its box passes the bow.
const SHOULDER = [30, 1, 6.6];
const ELBOW = { length: 7.2, splay: 0.47, rise: 1.3 };
directorate.antenna(root, { scape: black, whip: black }, {
  side: 'p',
  shoulder: SHOULDER,
  scape: { r: [1.2, 1.1], ...ELBOW },
  whip: { r: [1.1, 1.0, 0.45], length: 4, splay: 0.1, to: BOW },
  comb: { count: 5, from: 0.3, pitch: 1.7, lengths: [6.5, 4], r: 0.65, rake: 0.45, mat: horn },
});
directorate.antenna(root, { scape: black, whip: black }, {
  side: 's',
  shoulder: SHOULDER,
  scape: { r: [1.0, 0.85], ...ELBOW },
  whip: { r: [0.85, 0.7, 0.3], length: 4, splay: 0.1, to: BOW - 0.6 },
});

// The listening dome forward, on the forward bay plate's open back and
// clear of both joins, studded with six five-sided spines, with the smaller
// violet dome behind it on plate 3, off the centreline to port; and on its
// crown the lit boss that is the chart's upward emitter (the header).
const DOME = { x: 17.6, r: 5.6, ry: 5.2 };
DOME.y = crown(DOME.x, 0) - 3.2;
const AFT_DOME = { x: 3.5, z: -5.5, r: 3.2, ry: 2.9 };
AFT_DOME.y = crown(AFT_DOME.x, AFT_DOME.z) - 1.9;
directorate.listeningDome(root, { red: violet, violet, black, crimson }, {
  ...DOME,
  studs: { radius: 3.5, lift: 3.7, r: 0.65, length: 3.4 },
  aft: AFT_DOME,
  crown: { r: 1.6, ry: 0.6 },
  cut,
});

// Five dorsal spines, one on each plate but the forward bay's, numbered
// from the stern, raked 0.35 forward and cut five-sided, each with its base
// a metre into the shell. `dorsalSpines` refuses a mirrored pair; this rank
// never offers one.
const spine = (x, z, length) => [x, crown(x, z) + length / 2 - 1, z, length];
directorate.dorsalSpines(root, black, {
  spines: [spine(-37.5, -3, 5), spine(-22.3, 4, 7), spine(-8, -3, 8), spine(7.2, 4, 8), spine(29.5, 3, 5)],
  r: 0.85,
  rake: -0.35,
});

// Nine shoulder spines (#919, the panel pass): one to starboard on the
// forward bay plate, and on the four aft plates a pair a plate, six and five tenths of the half-beam out by turns, the port
// one aft of the starboard, the port the longer by a metre, so no pair
// mirrors; each seated on its plate's open back (`spineRank`; kit.mjs `seat`).
directorate.spineRank(root, {
  name: 'shoulder_spine',
  on: SHELL.rest,
  spines: [
    // [plate, side, tenths of the half-beam, length, share of the plate's length ahead of its lip]
    [0, -1, 0.6, 5.5],
    [0, 1, 0.5, 4.5, 0.66],
    [1, -1, 0.5, 6],
    [1, 1, 0.6, 5, 0.66],
    [2, -1, 0.6, 6.5, 0.71],
    [2, 1, 0.5, 5.5, 0.36],
    [3, -1, 0.5, 6],
    [3, 1, 0.6, 5, 0.66],
    [4, 1, 0.55, 4.5, 0.3],
  ].map(([i, sgn, f, length, along = sgn < 0 ? 0.3 : 0.48], n) => {
    const [fore, lip] = PLATES[i];
    const x = lip + (fore - lip) * along;
    const z = sgn * f * SHELL.half(x, i);
    return [n, black, 0.6, length, [x, crown(x, z), z], [0.3, 1, sgn * 0.55]];
  }),
});

// The four cohort bays: one hatch a bay plate, ahead of the plate's lip,
// where it is widest, alternating sides from starboard and numbered from
// the stern, 2 m below the axis. Steel collar, dark door, lit rim, two
// black dogs.
const DECK = -2;
directorate.pressureHatches(root, { collar: steel, door: unlit, rim: crimson, black }, {
  flank: (x, y) => SHELL.rim(BAY_X.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)), y),
  y: DECK,
  r: 2.85,
  proud: 3,
  sink: 1.9,
  tube: 0.33,
  hatches: BAY_X.map((x, k) => ({ side: k % 2 ? 'p' : 's', x })),
  cut,
});

// The limb ranks: four a side, a pair on each bay plate, rooted `LIMB.dx`
// ahead of its plate's lip, which is clear of the hatch collar there. `limbs` takes
// a limb's centre and asks the flank half a length back along the fold, so
// each centre is set that far ahead of its root.
const LIMB = { length: 13.6, fold: 0, dx: 9.2, y: -6 };
const LIMB_ROOTS = BAYS.map((i) => PLATES[i][1] + LIMB.dx);
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: LIMB.y,
  rim: SHELL.flank,
  sink: 2.2,
  r: [1.35, 0.8],
  length: LIMB.length,
  fold: LIMB.fold,
  cut,
});

// The heavy keel under the bay plates, its top inside every belly it runs
// under, and the two ballast tanks flanking it, steel capsules bedded in the
// bellies either side: the starboard one the longer and further aft, so the
// pair never mirrors.
const KEEL = { x: -9, y: -14, radii: [3.4, 3.8], length: 44, rake: 3.4 };
directorate.keel(root, black, { ...KEEL, cut });
const TANKS = [
  { r: 2.8, length: 30, at: [-10, -13, 7.4] },
  { r: 2.8, length: 26, at: [-4, -13, -7] },
];
directorate.ballastTanks(root, steel, {
  cut,
  tanks: TANKS.map(({ at, ...tank }) => ({ ...tank, ...directorate.laid(at, [0, 0, Math.PI / 2]) })),
});

// The single ducted drive: a duct running 10 m forward from the stern at
// −50, its fore end inside the stern plate; inside it a black hub and three
// steel vanes at 120°. Dark: the block lights nothing astern.
directorate.ductedDrive(root, { duct: violet, hub: black, vane: steel }, {
  stern: STERN,
  length: 10,
  r: 6.5,
  hub: { tip: STERN + 1, r: 3.8, length: 10 },
  vanes: { count: 3, phase: 0.5 },
  cut,
});

// "Nearly black; navigation marks only": four photophores, each three
// points (`pointRank`) on one plate's open back and none answering another
// across the keel.
const mark = (name, x, z) => [name, x, 20, z];
directorate.photophores(root, points, {
  spots: [
    mark('photophore_0', -40.2, 4),
    mark('photophore_1', -25, -7),
    mark('photophore_2', -8.3, 8),
    mark('photophore_3', 31, -5),
  ],
  points: LIGHT,
  rest: SHELL.rest,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'verger-directorate.glb');
