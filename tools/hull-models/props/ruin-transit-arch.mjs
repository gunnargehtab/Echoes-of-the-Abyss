/**
 * The Sorrowgate transit arch — 570 m of footprint, the one public landmark
 * (docs/asset-prompts-3d.md Block 4b, "LANDMARK — env-ruin-transit-arch";
 * docs/graphics-standards.md gate 1 "Public landmarks", #1637), the arch of
 * docs/sorrowgate-arch-study.md, in the two states §6 there dimensions.
 *
 * "One landmark in two states sharing one origin, the seabed floor at its
 * anchor. X runs east along the span, Y is up, and +Z faces south toward
 * the court", under LANDMARK STYLE: "Built, not grown: dressed stone in
 * deliberate courses, a structural frame showing where the cladding has
 * fallen away, the fittings of a transit line that no longer runs ...
 * Readable from a high 55-degree RTS camera as a few large masses before
 * any detail; low-poly with crisp facets; at most four materials."
 *
 * Four materials, by glTF name (docs/style-neon-noir.md "The props"):
 * `stone_dark` the masonry, `silt_drift` the sediment, `structure_rib` the
 * exposed frame, the transit fittings and the hung fittings, `civic_lamp`
 * the four lamps' glass (seabed.mjs `civicLamp`, at the licence's 0.11).
 * Every buffer is kit.mjs `faceted` — non-indexed, flat, position and
 * normal only — so every mesh under one material carries the same vertex
 * attributes, which intake's env rule requires.
 *
 * THE ROOT AND THE ORIGIN. The root `env_ruin_transit_arch` is an identity
 * with two identity children, `state_intact` and `state_ruined`, and no
 * `stand` fit moves it: the landmark "stands at its anchor's yaw and at
 * scale 1. Its origin, not its box's base, stands at its anchor cell's
 * floor" (Block 4b). So y 0 is the anchor floor in both states, the
 * foundations go to y −30 and the top to +298.95, and the model is *not*
 * lifted so its box sits on y 0 — seabed.mjs `stand` lifts only when asked
 * (`ground`), and the runtime's origin is the contract. Intake's page.html
 * centres the model on its box for the camera frame alone and holds the
 * larger plan axis to `--footprint-m`; the intact plan is X ±285 exactly,
 * the ruined within it, so its factor is ×1.000 and `stand` here finds
 * nothing to do and only asserts the 570. The maps draw both states on top
 * of each other, since intake reads one file: the ruined heap at Z +115 to
 * +150 lies south of the intact plan's Z ±80, so the top-down maps show
 * the arch with a rubble strip below it. That is expected.
 *
 * PLACEMENTS: NOTHING IS BAKED. Every mesh that stands still is built in
 * world coordinates and added at identity, so there is no `bake` step and
 * nothing for one to double (seabed.mjs `bake` would have folded a kept
 * node's transform into its buffer and left the node carrying it too). The
 * nodes the runtime moves keep a transform on purpose, geometry in their
 * own frame; r169's exporter writes each as a glTF `matrix`, which
 * GLTFLoader decomposes back into position, rotation and scale:
 * - `hang_0` … `hang_5` (intact): a mesh whose origin is its pivot at the
 *   top, the cable and the fitting hanging below in local space, the node
 *   at the pivot's world point — on the ring's own soffit or the shelf's
 *   underside, the cable's top sunk 0.4 m into it so `contacts.mjs` lists
 *   each against what it hangs from. The runtime sways it about that pivot.
 * - `lamp_0` … `lamp_3` (intact): a mesh at its glass's centre, the glass
 *   centred in local space, so a pool centred on the node is centred on
 *   the glass. Its housing (`lamp_N_housing`, structure_rib) is world-built.
 * - `fall_0` … `fall_11` (ruined): a mesh at its rest, its yaw on the node,
 *   its box centred in local space, bottom on y 0. `userData.startAboveRestM`
 *   is how far above its rest the piece starts the collapse; three's
 *   GLTFExporter writes `userData` as glTF node `extras` (its
 *   `serializeUserData` in `processNode`), and `parts.mjs` prints the node.
 *   glb.mjs `readGlb` reads no extras, so check.mjs holds the geometry and
 *   not the figure; the table below is the record.
 * - `sift_0` … `sift_7` and `sift_r0` … `sift_r3`: empty nodes, a position
 *   each, where silt falls from.
 *
 * INTACT (`state_intact`), §6's plan X ±285, Z ±80; levels in the table.
 * One tall gothic arch on the two piers (§11 "Tall pointed arch", the
 * owner's reference of 2 December). Round 7 of #1683 rebuilt everything
 * over the capitals' rail shelves and the soffit from the springing; under
 * +113 the piers, the transit line on them and the lamps are round 6's,
 * part for part. Round 9 leaned the arch's sides (§11, the decision of 16
 * December) and moved what stood against the ring in with it: the steps'
 * inner ends, the ribs in its two stretches, the four fittings on its
 * soffit and two silt falls. The figures here are the ones the script
 * measures after the build:
 * - Two piers, `pier_e_*` and `pier_w_*`, 100 m wide (X ±185 to ±285) and
 *   160 m deep at the plinth. Each is a plinth (y 0–12), three drums
 *   (12–45, 45–80, 80–100) and a capital (100–110, Z ±75). A drum's north
 *   and X faces step in 1.5 m from the one below, so the inner faces are
 *   at X ±187, ±188.5 and ±190; its south face steps back 5.5 m: drum 0 at
 *   Z 76, where the lamps are, drum 1 at 70.5, drum 2 at 65, and the
 *   capital stands 10 m proud of drum 2 at 75. A drum is a core whose
 *   south face is at Z 65, 60 and 55 under cladding 11, 10.5 and 10 m
 *   thick: where the cladding survives it is its own part (`*_clad_*`,
 *   chamfered 6 m at the corners), and where it has fallen the core shows
 *   — the east pier from y 20 to 100 over X 200–270, the west from 45 to
 *   100 over X −255 to −205. Foundations in three steps from y −30 to 0,
 *   the outer X face flush with the plan at ±285 and each step 2 m wider
 *   toward the opening.
 * - The arch, `arch_ring`: one loft over the point, a ring 27 m through
 *   and 107 m deep, Z −62 to +45, so every pier face stands 20 m and more
 *   south of its own. Two-centred: each side of the soffit is one arc of
 *   300.97 m, (185² + 240²) / 2(185 cos 7.4° − 240 sin 7.4°), struck from
 *   113.46 m past the centreline and 38.76 m under the springing line
 *   (X ∓113.46, y −8.76), so it leaves its impost leaning 7.4° toward the
 *   opening and the two cross at 135.7° at the point. It springs at +30 on
 *   X ±185 and rises 240 m, every facet a climb, to the point at +270 on
 *   X 0. The loft is a polyline on the arcs, twelve facets a side at equal
 *   turns of 5.04°, 25 corners: the first facet leaves the impost 9.92°
 *   from plumb, the two at the point meet at 130.7°, and no other corner
 *   turns more than 5.04°. The outer line is struck from the same centres
 *   at 327.97 m, so it follows the inner one to a point of its own at
 *   +298.95, the top, 28.95 m over the soffit's. Nothing else reaches it,
 *   and the outline climbs to it from the piers' shoulders with no level
 *   deck. The ring's foot is cut level on the springing line, not along
 *   its leaning first radius, so it lies on the impost's top to X ±191
 *   and inside drum 0 from there to ±212.2. Until round 9 the centres lay on the springing line and a
 *   side left its impost plumb; the facets met at 144.2° then.
 * - The imposts, `impost_e` and `impost_w`: a course under each springing,
 *   y 22–30, its face on the opening's line at X ±185 — the plinth's, 2 m
 *   proud of drum 0's — so the opening is 370.00 m clear at the springing
 *   and everywhere below. It runs 2 m past the ring's two faces (Z −64 to
 *   +47) and 4 m into drum 0. Over it the haunch stands against the pier's
 *   inner side: between the soffit and the drum's face the ring shows
 *   2.0 m at the springing, 14.5 m at drum 1's top and 23.1 m under the
 *   capital, and past that face it is inside the drum.
 * - Where the ring meets a pier it is inside it. Each drum's north inner
 *   corner is cut back 10 m, so its inner face runs north only to Z −66,
 *   −64.5 and −63; the ring's north face is at −62 for that, 10 m south of
 *   the old span's, and enters every drum through its inner face, 1.00 m
 *   from the face's end at the least (drum 2's, north) and 25.2, 21.2 and
 *   12.0 m deep. The script throws if any of that plan leaves a core.
 * - The cladding. The ring's inner 11 m keeps its facing on both sides at
 *   every height, so the opening's edge is one clean pointed line of
 *   dressed stone. The outer 16 m has fallen along two stretches, the face
 *   stepping back 12 m to Z 33 and open to the extrados: on the east from
 *   station 5 to 9, the haunch from +159 to +240 on the band's ledge (X
 *   149 to 75), and on the west from station 7 to 10, +203 to +255 (X −116
 *   to −53). Both stop 52 m and more short of the point, so the crown's
 *   face is whole, and the acceptance's L window, 8 m under the top on the
 *   centreline, is at (0, 290.95, 45) on it.
 * - The abutments, `abut_e_N` and `abut_w_N`: over each capital three
 *   steps climb to the ring and stop at +210, 89 m under the top. As
 *   built, before they wore: tops at 146, 180 and 210; outer ends at X
 *   ±245, ±207 and ±172, on a rake of about 41° from the capital's outer
 *   edge, 69.5, 52.6 and 41.3 m past the extrados at each top; inner ends
 *   at X ±170, ±150 and ±126, inside the ring at every height, 10, 12 and
 *   14 m in from where they met the plumb ring; south faces at Z 34, 28.5
 *   and 23 and north at −52, −46.5 and −41, behind the ring's on both
 *   sides, so the ring's faces and a strip of its back stand proud from
 *   the capital up. The capital's top is a 41 m platform
 *   in front of the first step and a 40 m shoulder outside it. The east
 *   abutment's first step has lost its cladding over the pier's recess,
 *   10 m deep, X 201.5 to 234.5, from the capital to a course at 140; the
 *   west keeps its own.
 * - Their wear (§11, the owner's call of 2 December): each step is one to
 *   four courses of masonry, each a box cut by planes, so a break is a few
 *   flat faces, and none faces down. No two steps took the same and the
 *   shoulders are not each other's mirror. West: step 0, the outer south
 *   top corner sheared off, 22 m along the face, 18 down the arris and 32
 *   back, and broken again down the arris to +116, with the north top
 *   arris gone from X −222 inward, to 10 m back and 12 m down at X −190
 *   and on into the ring's back, which it now meets at X −175.5, 14.5 m
 *   back and 17.4 down (5,913 m³ gone, 2.5 %, 1,299 of it since the inner
 *   end moved in); step 1, the top 10 m course gone from the south riser
 *   for 22 m, a rebate 10 m deep, and from its north end on a skew, 18.5 m
 *   of it at the outer face and 6.5 at X −185, the outer top arris chipped
 *   for 30 m and the standing corner knocked off (5,251 m³, 3.6 %); step
 *   2, the outer end fallen to a ragged stump through the
 *   whole depth, its top now out to X −159.9 and its outer face broken at
 *   +196 at the south and +190 at the north (7,765 m³, 8.8 %). East:
 *   step 0, 31 m of the south top arris spalled over the recess, from
 *   X 214 to the outer corner, 6 m down and 16 m back there, a long
 *   shallow break where the west's is a deep shear, and the outer north
 *   top corner sheared off, 17 by 12 by 22 m, and broken again down to
 *   +122 (1,503 m³, 0.7 %); step 1, the upper outer end gone on a rake
 *   through the whole depth, the top now out to X 191.4 and the outer face
 *   broken on a rake that meets it at +160 at the south and +169 at the
 *   north, its north foot broken lower, to +152, and its south corner
 *   knocked off down to +155.3 (16,127 m³, 11.1 %); step 2, the top outer
 *   arris sheared on a skew, 9 by 11 m at the south and 3 by 4 at the
 *   north (1,525 m³, 1.7 %). A share is of the step's whole box, the part
 *   inside the ring included, so each fell when the inner ends moved in;
 *   every break but the west step 0's north arris is the solid it was.
 * - Its bearing: none. Of the 38,085 m³ the six steps have lost, 52.7 %
 *   lay south of each step's own middle (54, 49 and 43 % up the west
 *   shoulder, 33, 58 and 73 % up the east), and the two deep ends rake
 *   opposite ways, the west's deeper to the north and the east's to the
 *   south.
 * - What fell, `block_0` … `block_7` (stone_dark): eight wedges of a
 *   course lying under the breaks, 6 to 15 m long and 3.9 to 8.4 m at
 *   their highest corner, each seated 5 cm in a level top: three on the
 *   capitals' shoulders (the west's at Z 38–52, and on the east's one at
 *   Z −57 to −43 and one past the first step's outer end at Z 38–44, all
 *   north of Z 60), two on the first steps' tops at 146, and three on the
 *   second steps' at 180. Four lean north and four south, four east and
 *   four west, and their long axes lie 17° to 72° off east–west, two of
 *   them nearer north–south. None is in the opening and none hangs.
 * - The frame, `rib_*` and `girt_*` (structure_rib): upright ribs 3 wide
 *   and 8 m deep, standing 1.5 m proud of their recess's back, 9.5 m in
 *   the ring's 12, the abutment's 10 and the drums' 11, 10.5 and 10: no
 *   rib is proud of the face around it (the script checks every rib
 *   vertex against that face). On the east they stand on one 11 m grid,
 *   pier, abutment and ring alike: five in the ring's east stretch, X 97
 *   to 141, each from the clad band's ledge to the extrados, 24 m at the
 *   crown end and 30 m down the haunch (six to X 152 until the sides
 *   leaned and the stretch's foot came inside that line; `rib_5` is an
 *   unused number, so no other rib was renamed), and the pier's six (X 207
 *   to 262), stepped columns of one segment a drum from y 20 to 100, the
 *   three under the abutment's recess going on from the capital's top to
 *   140. On the west the ring's five, X −64 to −108, are on the same grid
 *   mirrored, and the pier's five (45–100) keep round 6's 10 m pitch, X
 *   −250 to −210, off that grid: they are held where they stood. Girts
 *   behind them at each recess's back, the ring's two following the arc.
 * - The transit line on the capitals (structure_rib), 80 m over the
 *   springing and unchanged: the rail bed stops at the opening's edge and
 *   sits on the capitals — `rail_w` and `rail_e`, a 6 m shelf at y
 *   110–112.5 and Z 70.5–76.5 along each capital's proud edge, overhanging
 *   its face at 75 by 1.5 m, over X ±185 to ±255; the west one's last 8 m
 *   tipped 30° over the capital's edge (`rail_torn`, hinged where the
 *   capital's top meets its face, so its inner edge lifts to 112.25 and
 *   only the overhang drops, to 109.25 in front of the face; it ends 10 cm
 *   short of X −185, so none of it is over the opening, and nowhere enters
 *   the capital). `bracket_*` are knees on the capitals' faces under the
 *   overhang; six `mast_*` stand on the shelves to 122.5. The catenary
 *   `wire_w` and `wire_e` run mast to mast over each pier and are torn at
 *   the opening's edge: the west end hangs down in front of the capital's
 *   face to 104, south of the torn shelf, the east a stub 3 m past the
 *   opening's edge to 112.5 at Z 76, 31 m south of the ring's face and in
 *   front of its haunch, each from its own weight.
 * - The hung fittings. Two hang from the shelves' overhang at Z 75.75,
 *   over the piers, to 62.0 and 61.8, as they did. Four hang from the
 *   soffit at the haunches, two a side, inside Z −62..45: pivots at X
 *   −161, −140, 153 and 133, 114.1, 153.5, 131.1 and 163.5 m up, on
 *   cables of 32, 60, 44 and 68 m, ending at 77.1, 90.3, 78.6 and 90.0.
 *   All six end over +60, each hangs 37 m or more below its pivot, and
 *   nothing hangs between X ±130. The four moved in 9 to 13 m with the
 *   soffit in round 9, each to where it is as high as it was, on the
 *   cable it had.
 * - Silt (`silt_*`), 22 parts, each its own size, every one where a text
 *   gives silt. §11's "Drifts" row gives the shoulders' ledges five or six
 *   crested drifts and says silt otherwise "stays banked in recesses and
 *   at foundations"; Block 4b's prompt adds "along the ledges". So:
 *   - on the shoulders, six crested drifts (`crest`: a lens in plan rising
 *     to an off-centre ridge), no two alike: four on the abutments' steps
 *     (`silt_3`, `_4`, `_6`, `_7`) and two on the capitals' shoulders, at
 *     y 110 outside the first steps (`silt_2`, `_5`). Nothing else lies on
 *     a capital's open top or on a step;
 *   - in recesses, five: the east abutment's, on the capital among the
 *     ribs' feet (`silt_8`); the ring's two, a pocket in the foot of the
 *     east stretch (`silt_11`) and a strip on the west stretch's ledge
 *     (`silt_12`); and the drums' two recess floors (`silt_14`, `_15`);
 *   - at foundations, six: banked against the plinths on the ground
 *     (`silt_19` … `_22`) and on the footings' −10 ledges (`silt_23`,
 *     `_24`);
 *   - along the two ledges off the shoulders that round 6 left silt on,
 *     held below +113 with the piers, five: the rail shelves' tops
 *     (`silt_0`, `_1`) and the plinths' ledges (`silt_16` … `_18`). These
 *     stand on the prompt's "along the ledges" alone; the row does not
 *     name them.
 *   `silt_9`, `_10` and `_13` are unused numbers: three wedges that lay on
 *   the capitals' open tops went in round 8, and no other part was
 *   renamed.
 *
 * RUINED (`state_ruined`): "The rock is the terrain's, not the model's":
 * its face runs from Z 125 at the floor to 117 at y 60, so a heap's wall
 * lies on z = 125 − 0.1333 y and nothing is north of Z 115. Round 7 left
 * it as it was, part for part.
 * - `heap_*` (stone_dark): eight fallen masses, each an apron spreading
 *   from the floor (Z 116–119 south to 130–141, widest at the piers' X,
 *   its X taper asymmetric) up to a shoulder at y 15 on Z 125. The four at
 *   the piers' X carry two or three tumbled blocks each, leaning their own
 *   ways to 58 and 55 m at the highest corner, one block each leaning out
 *   past the shoulder where it stays under 15 m; the four across the
 *   opening carry a low wall whose four top corners are at their own
 *   heights (at least a quarter of the tallest apart). South of Z 125
 *   nothing is over 15 m (§6 as amended), and the aprons taper to the
 *   floor inside Z 150. `rib_r0` leans against the face to y 50, its foot
 *   in a heap; `rib_r1` lies on the floor in the skirt.
 * - `skirt_*` and the ruin's silt, `silt_31` to `silt_41`: fallen courses on
 *   the floor south of the aprons' feet, 2–7.5 m tall, and drifts banked
 *   3 m up the aprons and round the courses, north of 150.
 * - `fall_0` … `fall_11`: the debris that comes down the face, resting on
 *   the floor south of the aprons' feet. No course or fall piece has a
 *   corner inside a heap; the script tests each against the aprons and
 *   walls, which are convex.
 * No lintel, soffit or framed void, no lamp.
 *
 * The script measures every claim after building and prints them (see
 * `report` at the foot), and throws on: a face wound in on a convex solid,
 * a vertex outside its state's plan or levels, a lamp outside +20..+40 or
 * nearer than 40 m to another, a ruined vertex over +60 or over +15 south
 * of Z 125, a state over the row's 12,000 triangles, or a fifth material.
 * And on each clause of §11's "Tall pointed arch", read off the built
 * parts, the soffit and the outline off the triangles in elevation:
 * - a springing off X ±185 or outside +25..+45, or the two not level;
 * - a soffit that leaves an impost more than 10° from plumb;
 * - a facet that does not climb toward the point (a level run or a dip);
 * - a point off X 0, outside +265..+285 or under 230 m over the springing;
 * - sides that turn under 20° at the point, or over 10° anywhere else, or
 *   a side whose corners are not at one radius from one centre;
 * - an opening under 370 m clear between y 0 and the springing, or any
 *   part but a hung fitting under the soffit. Under y 0 the check does not
 *   look: the footing steps 2 and 4 m toward the opening there (X ±183
 *   under −10, ±181 under −20), with a drift on each −10 ledge to −7.5 and
 *   −7.0. The drawn ground under the plan lies between −13.2 and about
 *   +27 (§6), so where it is higher than those they are buried, and where
 *   it bottoms out at −13.2 the ledge stands 3.2 m and the drifts up to
 *   6.2 m over it, 2 m inside the opening's line. They are round 6's and
 *   held where they were;
 * - a top over +300 or not the ring's on the centreline; an outline that
 *   falls anywhere toward the point, has a twentieth of its width within
 *   2 m of the top, or stands under 100 m lower at the opening's edges; a
 *   crown face under 12 m or not whole on the centreline; a fallen stretch
 *   named at a station the ring does not have (0 to 11), or one within
 *   20 m of the centreline, which twelve facets cannot give (station 11's
 *   is 29.1 m out) and a finer loft could;
 * - an edge of the ring that two of its triangles do not share: the loft
 *   is closed, with no T-junction where a fallen stretch ends;
 * - a pier part, a part of the transit line, a lamp, a rail hang or the
 *   silt on them that is not round 6's by triangle count and vertex stamp
 *   (`HELD`, and the pier ribs' drum segments in `HELD_RIBS`), or a new
 *   part with a vertex south of a pier's faces under +113;
 * - the ring's plan leaving a drum's core or meeting its inner face within
 *   half a metre of the face's end, north or south; an impost that is not
 *   on the opening's line, under the springing and carrying the ring's
 *   foot outside drum 0; an abutment step that overhangs what it stands
 *   on, is not behind the ring's faces, or whose inner end is not inside
 *   the ring;
 * - the wear: a course or a fallen block with an edge two of its
 *   triangles do not share; a break that faces down, an undercut; a step
 *   that has lost over a quarter of its masonry; the masonry lost south of
 *   the steps' middles outside 40–60 % of all that is lost, or more than
 *   five of the blocks leaning one way, north, south, east or west, since
 *   wear on one bearing states a current; a block whose footing is not
 *   seated in a level top of a capital or a step, 10 cm at most, read at
 *   its corners, along its edges and on a grid inside it, 70 to 82 samples
 *   a block (so one that floats, is sunk, sits on a break, overhangs its
 *   ledge or bridges a notch); a block with a vertex inside the ring's
 *   outer line, which is the opening and the ring; a block on a capital
 *   south of Z 60; a crested drift whose tread a break has taken, read the
 *   same way. The outline's throw above reads the masonry that stands,
 *   steps included and blocks apart.
 * And on the bounds that still bind: the ring's south face off +45, drum 0
 * off Z 76, a drum stepped back other than 5–6 m or clad other than 8–11
 * m, a recess over 12 m, a rib vertex proud of the face around its
 * recess, other than five or six crested drifts, any other silt part
 * that is not at a foundation, in a recess, on a rail shelf or on a
 * plinth's ledge (so one banked on a capital's open top or on a step), a
 * hang ending under +60, hanging under 20 m,
 * off the built soffit or within 3 m of the ring beside it.
 */
import { THREE, add, faceted, exportGlb } from '../kit.mjs';
import * as seabed from '../seabed.mjs';

const FOOTPRINT = 570;
const MAX_TRIS_STATE = 12000;

const stone = seabed.ground.stoneDark();
const silt = seabed.ground.siltDrift();
const rib = seabed.ground.structureRib();
const lampGlass = seabed.ground.civicLamp();

const root = new THREE.Group();
root.name = 'env_ruin_transit_arch';
const intact = new THREE.Group();
intact.name = 'state_intact';
const ruined = new THREE.Group();
ruined.name = 'state_ruined';
root.add(intact, ruined);

const v3 = (p) => new THREE.Vector3(...p);

// ---------------------------------------------------------------------------
// Solids: a loft of equal-length rings, its winding settled by its signed
// volume, degenerate triangles dropped (a step station repeats corners on
// purpose), and a convex solid checked face by face against its centroid.
// Every part here is one or more of these merged into one faceted buffer.
// ---------------------------------------------------------------------------
function loft(rings, { adapt = false } = {}) {
  const n = rings[0].length;
  const points = rings.flat();
  const at = (r, i) => r * n + i;
  const tris = [];
  for (let j = 1; j + 1 < n; j++) tris.push([at(0, 0), at(0, j + 1), at(0, j)]);
  for (let r = 0; r + 1 < rings.length; r++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tris.push([at(r, i), at(r, j), at(r + 1, j)], [at(r, i), at(r + 1, j), at(r + 1, i)]);
    }
  const last = rings.length - 1;
  for (let j = 1; j + 1 < n; j++) tris.push([at(last, 0), at(last, j), at(last, j + 1)]);
  if (!adapt) return { points, tris };
  // A tumbled block's quads are not planar: each is cut along whichever
  // diagonal leaves both triangles facing away from the centroid, so a
  // convex eight-corner solid passes `oriented`'s check however its corners
  // lean. The sense of the rings is read off the naive stitch's volume.
  const P = points.map(v3);
  const c = P.reduce((a, q) => a.add(q), new THREE.Vector3()).divideScalar(P.length);
  const normal = ([a, b, d]) => P[b].clone().sub(P[a]).cross(P[d].clone().sub(P[a]));
  let vol = 0;
  for (const [a, b, d] of tris) vol += P[a].dot(P[b].clone().cross(P[d])) / 6;
  const sgn = vol < 0 ? -1 : 1;
  const out = (t) => sgn * normal(t).dot(P[t[0]].clone().sub(c)) > 0;
  const quad = (a, b, d, e) => {
    const A = [
      [a, b, d],
      [a, d, e],
    ];
    const B = [
      [a, b, e],
      [b, d, e],
    ];
    return A.every(out) ? A : B.every(out) ? B : A;
  };
  const cut = [];
  if (n === 4) cut.push(...quad(at(0, 0), at(0, 3), at(0, 2), at(0, 1)));
  else for (let j = 1; j + 1 < n; j++) cut.push([at(0, 0), at(0, j + 1), at(0, j)]);
  for (let r = 0; r + 1 < rings.length; r++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      cut.push(...quad(at(r, i), at(r, j), at(r + 1, j), at(r + 1, i)));
    }
  if (n === 4) cut.push(...quad(at(last, 0), at(last, 1), at(last, 2), at(last, 3)));
  else for (let j = 1; j + 1 < n; j++) cut.push([at(last, 0), at(last, j), at(last, j + 1)]);
  return { points, tris: cut };
}

function oriented(piece, { convex = true, label = 'piece' } = {}) {
  const P = piece.points.map(v3);
  const normal = ([a, b, c]) => P[b].clone().sub(P[a]).cross(P[c].clone().sub(P[a]));
  let tris = piece.tris.filter((t) => normal(t).length() > 1e-6);
  let vol = 0;
  for (const [a, b, c] of tris) vol += P[a].dot(P[b].clone().cross(P[c])) / 6;
  if (Math.abs(vol) < 1e-3) throw new Error(`env_ruin_transit_arch: ${label} has no volume`);
  if (vol < 0) tris = tris.map(([a, b, c]) => [a, c, b]);
  if (convex) {
    const centre = P.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(P.length);
    for (const t of tris)
      if (normal(t).dot(P[t[0]].clone().sub(centre)) <= 0)
        throw new Error(`env_ruin_transit_arch: ${label} has a face wound in`);
  }
  return { points: piece.points, tris };
}

function merged(pieces) {
  const points = [];
  const tris = [];
  for (const p of pieces) {
    const o = points.length;
    points.push(...p.points);
    tris.push(...p.tris.map((t) => t.map((i) => i + o)));
  }
  return faceted(points, tris);
}

/** A part from pieces, at identity unless placed (`at`, `yaw`, `userData`). */
function solid(parent, name, mat, pieces, { at = [0, 0, 0], yaw = 0, userData } = {}) {
  const list = (Array.isArray(pieces) ? pieces : [pieces]).map((p, i) =>
    p.tris ? p : oriented(p, { label: `${name}[${i}]` })
  );
  const mesh = add(parent, name, merged(list), mat, at, [0, yaw, 0]);
  if (userData) mesh.userData = userData;
  return mesh;
}

/** A prism from a plan ring of `[x, z]` between two heights. */
const prism = (ring, y0, y1) =>
  oriented(loft([ring.map(([x, z]) => [x, y0, z]), ring.map(([x, z]) => [x, y1, z])]));

/** A box by its extents, optionally with each top corner at its own height. */
function slab([x0, x1], [y0, y1], [z0, z1], tops) {
  const ring = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  const top = tops ?? [y1, y1, y1, y1];
  return oriented(
    loft([ring.map(([x, z]) => [x, y0, z]), ring.map(([x, z], i) => [x, top[i], z])])
  );
}

/** A beam `w` wide and `t` thick along `a`→`b`, its width horizontal. */
function beam(a, b, w, t) {
  const A = v3(a);
  const B = v3(b);
  const d = B.clone().sub(A).normalize();
  const u = d.clone().cross(new THREE.Vector3(0, 1, 0));
  if (u.length() < 1e-6) u.set(1, 0, 0);
  u.normalize();
  const n = u.clone().cross(d).normalize();
  const ring = (C) =>
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([su, sn]) =>
      C.clone()
        .addScaledVector(u, (su * w) / 2)
        .addScaledVector(n, (sn * t) / 2)
        .toArray()
    );
  return oriented(loft([ring(A), ring(B)]));
}

/** A square tube of half-width `r` along a polyline, one ring a vertex. */
function tube(path, r) {
  const P = path.map(v3);
  const rings = P.map((c, i) => {
    const d = P[Math.min(i + 1, P.length - 1)]
      .clone()
      .sub(P[Math.max(i - 1, 0)])
      .normalize();
    const up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const u = d.clone().cross(up).normalize();
    const n = u.clone().cross(d).normalize();
    return [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([su, sn]) =>
      c
        .clone()
        .addScaledVector(u, su * r)
        .addScaledVector(n, sn * r)
        .toArray()
    );
  });
  return oriented(loft(rings), { convex: false });
}

/** A box centred on the origin in its own frame, bottom at −h/2: a node's geometry. */
const localBox = (w, h, d) => slab([-w / 2, w / 2], [-h / 2, h / 2], [-d / 2, d / 2]);

/** An empty node where silt falls from. */
function sift(parent, name, at) {
  const o = new THREE.Object3D();
  o.name = name;
  o.position.set(...at);
  parent.add(o);
  return o;
}

// ---------------------------------------------------------------------------
// INTACT
// ---------------------------------------------------------------------------
// The arch is one ring (§11 "Tall pointed arch", the reference of 2
// December): each side one arc, "the two meeting in a point". Two-centred,
// and each centre lies past the centreline, so the arcs cross at the point
// instead of running into each other.
//
// Each side leans at its impost (§11, the decision of 16 December). Struck
// from the springing line a side left its impost plumb and its facets met
// at 144.2° at the point, which the 55° camera, looking down on the ring's
// back, drew as a hoop. §11 lets a side leave its impost within 10° of
// vertical, so each arc's centre drops under the springing line and the
// arc starts LEAN off plumb. 7.4° is the most the clause leaves room for,
// to a tenth of a degree: the loft's first facet stands half a facet's
// turn further off plumb than the arc does, 9.92° here against the 10° the
// check below allows, and at 7.5° it reads 10.01°.
//
// A half-span s of 185, a rise h of 240 and the lean L fix the radius,
// (s² + h²) / 2(s cos L − h sin L), and the centre: R cos L − s past the
// centreline and R sin L under the springing line. At L = 0 that is the
// plumb arch round 8 merged, (185² + 240²) / 370 on the springing line.
const HALF_OPENING = 185;
const SPRING_Y = 30;
const APEX_Y = 270;
const TOP_LIMIT = 300;
const LEAN_DEG = 7.4;
const LEAN = (LEAN_DEG * Math.PI) / 180;
const ARC_R =
  (HALF_OPENING ** 2 + (APEX_Y - SPRING_Y) ** 2) /
  (2 * (HALF_OPENING * Math.cos(LEAN) - (APEX_Y - SPRING_Y) * Math.sin(LEAN)));
const ARC_C = ARC_R * Math.cos(LEAN) - HALF_OPENING;
const ARC_CY = SPRING_Y - ARC_R * Math.sin(LEAN);
// The ring is 27 m through, measured along a radius, and its outer line is
// struck from the same two centres, so it follows the inner one to a point
// of its own. Its inner 11 m keeps its cladding on both sides and at every
// height: the opening's edge is drawn by dressed stone and never by the
// frame (round 6's east haunch was all fallen, and its edge read ragged).
// Only the outer 16 m falls, and only along the two stretches in `FALLEN`.
const RING_T = 27;
const BAND = 11;
const R_BAND = ARC_R + BAND;
const R_OUT = ARC_R + RING_T;
// Twelve facets a side. A station is a turn of the arc about its centre,
// equal steps from the springing, where the radius already stands LEAN
// over level; the last station is the centreline, where each radius
// crosses at its own height.
//
// The foot is not cut along that first radius. A leaning radius rises
// outward, so a foot cut along it would touch the impost along the
// opening's edge alone and stand off its top behind that, 26 cm at drum
// 0's face. Station 0 is where each arc crosses the springing line
// instead: the soffit's foot is where the turn puts it, on X ±185, and the
// band's and the extrados's start 1.4 and 3.5 m lower on their own arcs,
// inside drum 0. So the foot is level on the impost's top, as it was while
// the centres lay on that line.
const FACETS = 12;
const APEX_T = Math.acos(ARC_C / ARC_R);
const THETA = Array.from({ length: FACETS }, (_, k) => LEAN + (k * (APEX_T - LEAN)) / FACETS);
const CENTRE_DROP = SPRING_Y - ARC_CY;
/** Station `k` of the arc of radius `r` on `side` (+1 east): `[x, y]`. */
const arcAt = (side, r, k) =>
  k >= FACETS
    ? [0, ARC_CY + Math.sqrt(r * r - ARC_C * ARC_C)]
    : k === 0
      ? [side * (-ARC_C + Math.sqrt(r * r - CENTRE_DROP * CENTRE_DROP)), SPRING_Y]
      : [side * (-ARC_C + r * Math.cos(THETA[k])), ARC_CY + r * Math.sin(THETA[k])];
const arcLines = new Map();
/** The east arc of radius `r` as the loft builds it: its stations, springing to centreline. */
function arcLine(r) {
  if (!arcLines.has(r))
    arcLines.set(
      r,
      Array.from({ length: FACETS + 1 }, (_, k) => arcAt(1, r, k))
    );
  return arcLines.get(r);
}
/**
 * The height of the arc of radius `r` over `x`, on the loft's own facets and
 * not on the curve: anything seated on the ring uses this. Past the arc's
 * foot it is the springing line.
 */
function yOn(r, x) {
  const line = arcLine(r);
  const ax = Math.abs(x);
  if (ax >= line[0][0]) return line[0][1];
  let i = 0;
  while (i + 2 < line.length && line[i + 1][0] > ax) i++;
  const [[x0, y0], [x1, y1]] = [line[i], line[i + 1]];
  return y0 + ((y1 - y0) * (x0 - ax)) / (x0 - x1);
}
/** How far from the centreline the arc of radius `r` stands at height `y`, on the same facets. */
function xOn(r, y) {
  const line = arcLine(r);
  if (y <= line[0][1]) return line[0][0];
  if (y >= line.at(-1)[1]) return 0;
  let i = 0;
  while (line[i + 1][1] < y) i++;
  const [[x0, y0], [x1, y1]] = [line[i], line[i + 1]];
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
}
// The ring's south face stays where the span's was, Z +45 (§11 "Proud
// piers": no further north than +45), so the piers' south faces, drum 0 at
// +76 and the capital at +75, stand 20 m and more proud of it. Its north
// face is at −62 and not the span's −72: each drum's north inner corner is
// cut back 10 m (`coreRing`), so a drum's inner face runs north only to
// Z −66, −64.5 and −63, and a ring as deep as the span would stand out of
// all three cuts where it passes into the pier (#1683's review refused
// round 6's first bearing for that). At −62 the ring enters every drum
// through its inner face, north and south, and the script throws if it
// does not.
const RING_N = -62;
const RING_S = 45;
// Where the ring's cladding has fallen the face steps back 12 m (§11
// "Ribs": at most 12), to Z 33. A rib stands RIB_OFF proud of a recess's
// back and RIB_D deep, 9.5 together, so no rib is proud of the face around
// its recess (the ring's 12, the abutment's 10, the drums' 11, 10.5, 10).
const RECESS = 12;
const RING_BACK = RING_S - RECESS;
const RIB_D = 8;
const RIB_OFF = 1.5;
const CAPITAL_TOP = 110;
// The arch springs from an impost on each pier's inner side: a course 8 m
// tall under the springing, its face on the opening's line at X ±185,
// where the plinth's is, and 2 m proud of drum 0's at ±187. It runs 2 m
// past the ring's two faces and 4 m into the drum.
const IMPOST = { x: [HALF_OPENING, 191], y: [SPRING_Y - 8, SPRING_Y], z: [RING_N - 2, RING_S + 2] };

// --- the piers -------------------------------------------------------------
// A pier is built at its east station and mirrored in X for the west by
// `sideX`; the two recesses differ, so each cladding list is its own.
// `zn` is a drum's north face, `zs` its south face and `back` its core's
// south face, the cladding between them. The north and the X faces step
// in 1.5 m a drum as before; the south faces step back 5.5 m a drum (§11
// "Drum setbacks": 5–6 m, drum 0 held at +76 so the lamps on it stay) and
// each core steps back with its face, so the cladding is 11, 10.5 and 10 m.
const DRUMS = [
  { y: [12, 45], x: [187, 283], zn: 76, zs: 76, back: 65 },
  { y: [45, 80], x: [188.5, 281.5], zn: 74.5, zs: 70.5, back: 60 },
  { y: [80, 100], x: [190, 280], zn: 73, zs: 65, back: 55 },
];
const CHAMFER = 10;
const CLAD_CHAMFER = 6;

/** The core's plan: chamfered on the north corners, flat at `back` on the south. */
function coreRing([x0, x1], zn, back) {
  return [
    [x0 + CHAMFER, -zn],
    [x1 - CHAMFER, -zn],
    [x1, -zn + CHAMFER],
    [x1, back],
    [x0, back],
    [x0, -zn + CHAMFER],
  ];
}
/** A cladding strip on the south face over X [x0, x1], chamfered at a pier's outer corners. */
function cladRing([x0, x1], zs, back, { chamferW = false, chamferE = false }) {
  const ring = [
    [x0, back],
    [x1, back],
  ];
  if (chamferE) ring.push([x1, zs - CLAD_CHAMFER], [x1 - CLAD_CHAMFER, zs]);
  else ring.push([x1, zs]);
  if (chamferW) ring.push([x0 + CLAD_CHAMFER, zs], [x0, zs - CLAD_CHAMFER]);
  else ring.push([x0, zs]);
  return ring;
}

// The footing's three steps, by inner X and height, and the Z they all
// share; the silt check reads its ledges off these (`siltPlace`).
const FOOTING_STEPS = [
  { x: 181, y: [-30, -20] },
  { x: 183, y: [-20, -10] },
  { x: 185, y: [-10, 0] },
];
const FOOTING_Z = [-80, 80];

function pier(tag, sideX, recess) {
  const sx = (x) => sideX * x;
  const mirror = (ring) => (sideX < 0 ? ring.map(([x, z]) => [-x, z]).reverse() : ring);
  // Footings: three steps from −30 to 0, flush with the plan's outer X.
  const footing = FOOTING_STEPS.map(({ x, y }) =>
    slab(
      [sx(x), sx(285)].sort((a, b) => a - b),
      y,
      FOOTING_Z
    )
  );
  solid(intact, `pier_${tag}_footing`, stone, footing);
  // The plinth, 100 m by 158, battered half a metre.
  const plinth = oriented(
    loft([
      mirror([
        [185, -79],
        [285, -79],
        [285, 79],
        [185, 79],
      ]).map(([x, z]) => [x, 0, z]),
      mirror([
        [185, -78.5],
        [285, -78.5],
        [285, 78.5],
        [185, 78.5],
      ]).map(([x, z]) => [x, 12, z]),
    ])
  );
  solid(intact, `pier_${tag}_plinth`, stone, plinth);
  // Three drums, each a core and whatever cladding survives on it.
  DRUMS.forEach((d, i) => {
    solid(
      intact,
      `pier_${tag}_drum_${i}`,
      stone,
      prism(mirror(coreRing(d.x, d.zn, d.back)), d.y[0], d.y[1])
    );
    const clad = recess(i, d).map(({ x, y, chamferW, chamferE }) =>
      prism(mirror(cladRing(x, d.zs, d.back, { chamferW, chamferE })), y[0], y[1])
    );
    if (clad.length) solid(intact, `pier_${tag}_clad_${i}`, stone, clad);
  });
  // The capital: the ring passes through it and the abutment's first step stands on it.
  solid(
    intact,
    `pier_${tag}_capital`,
    stone,
    slab(
      [sx(185), sx(285)].sort((a, b) => a - b),
      [100, 110],
      [-75, 75]
    )
  );
}

// East: the cladding has fallen from y 20 to 100 over X 200–270.
pier('e', 1, (i, d) => {
  const [x0, x1] = d.x;
  const strips = [
    { x: [x0, 200], y: d.y, chamferW: true },
    { x: [270, x1], y: d.y, chamferE: true },
  ];
  if (i === 0)
    return [
      { x: [x0, x1], y: [12, 20], chamferW: true, chamferE: true },
      { x: [x0, 200], y: [20, 45], chamferW: true },
      { x: [270, x1], y: [20, 45], chamferE: true },
    ];
  return strips;
});
// West: fallen from y 45 to 100 over X −255 to −205 (mirrored: 205–255 before the flip).
pier('w', -1, (i, d) => {
  const [x0, x1] = d.x;
  if (i === 0) return [{ x: [x0, x1], y: d.y, chamferW: true, chamferE: true }];
  return [
    { x: [x0, 205], y: d.y, chamferW: true },
    { x: [255, x1], y: d.y, chamferE: true },
  ];
});

// --- the arch --------------------------------------------------------------
// One loft from the west springing over the point to the east springing. A
// section is the ring cut along a radius: the soffit (ARC_R), the face of
// the band that keeps its cladding (to R_BAND), and the outer band to the
// extrados (R_OUT), which stands at the face where it is clad and `d` back
// where it has fallen, open to the extrados, so the ring's back keeps the
// outline there. A stretch's two ends are stations listed twice.
//
// The extrados carries a corner at the recess's back, Z 33, at every
// station, fallen or not, so the ring's back is two strips from foot to
// foot. Without it the back of a clad facet ran from Z 45 to −62 in one
// edge, and where a stretch ended that edge met the recess's corner at
// Z 33 partway along: a T-junction at each of the four ends, three edges
// that only one triangle used, which can sparkle as a seam on a lit back
// (#1683's review of round 7). Where the cladding has fallen the corner
// folds onto the one in front of it. The script throws on any edge of the
// ring that two triangles do not share.
//
// Where the cladding has fallen, by station: on the east from 5 to 9, the
// haunch over the abutment's steps, and on the west from 7 to 10, a
// shorter stretch higher up. Both stop 52 m and more short of the point,
// so the crown's face is whole on both sides of the centreline. A stretch
// runs between two of a side's twelve stations, 0 to 11: the centreline
// is the thirteenth and takes no recess, so a stretch named past 11 would
// be built as one ending at 11 and say nothing, and `ringStations` throws.
const FALLEN = { w: [7, 10], e: [5, 9] };
function ringStations(tag) {
  const [a, b] = FALLEN[tag];
  if (![a, b].every(Number.isInteger) || a < 0 || b > FACETS - 1 || a >= b)
    throw new Error(
      `env_ruin_transit_arch: FALLEN.${tag} is ${a}–${b}; a stretch runs between two of stations 0 to ${FACETS - 1}`
    );
  const list = [];
  for (let k = 0; k < FACETS; k++) {
    if (k === a) list.push([k, 0]);
    list.push([k, k >= a && k <= b ? RECESS : 0]);
    if (k === b) list.push([k, 0]);
  }
  return list;
}
const ringSection = (side, k, d = 0) =>
  [
    [ARC_R, RING_N],
    [ARC_R, RING_S],
    [R_BAND, RING_S],
    [R_BAND, RING_S - d],
    [R_OUT, RING_S - d],
    [R_OUT, RING_BACK],
    [R_OUT, RING_N],
  ].map(([r, z]) => [...arcAt(side, r, k), z]);
solid(
  intact,
  'arch_ring',
  stone,
  oriented(
    loft([
      ...ringStations('w').map(([k, d]) => ringSection(-1, k, d)),
      ringSection(1, FACETS),
      ...ringStations('e')
        .reverse()
        .map(([k, d]) => ringSection(1, k, d)),
    ]),
    { convex: false }
  )
);
for (const [tag, side] of [
  ['e', 1],
  ['w', -1],
])
  solid(
    intact,
    `impost_${tag}`,
    stone,
    slab(
      IMPOST.x.map((x) => side * x).sort((a, b) => a - b),
      IMPOST.y,
      IMPOST.z
    )
  );

// --- the abutments ---------------------------------------------------------
// Over each capital the pier's mass carries on as three steps that climb to
// the ring and stop at +210, where the ring goes on alone: the drums'
// language, a setback a course. Each step's outer corner lies on a rake of
// about 41° rising from the capital's outer edge, so the outline climbs from
// the pier's shoulder toward the ring without a level deck. The rake does
// not reach the extrados at these heights: at its top a step stands 69.5,
// 52.6 and 41.3 m outside it. A step's south face stands 11, 16.5 and 22 m behind
// the ring's and its north face 10, 15.5 and 21 m inside it, so the ring's
// two faces and a strip of its back stand proud of the abutment from the
// capital up, and it reads as a ring where it passes through. A step's
// inner end is inside the ring at every height (the script checks it).
// These are the steps as they were built; `WORN` below is what each has
// lost since, and the report gives each top's reach as it stands.
//
// The leaning sides (16 December) stand the ring 8 to 14 m further in at
// these heights, so a step that ended where the plumb ring was would stand
// through the ring's back, a riser facing the point. Each inner end moved
// in with the ring, from X 180, 162 and 140, and keeps its place in it: a
// little past half way out from where the soffit passes its foot's height
// to where the extrados passes its top's. The outer ends, the heights and
// the Z are the plumb arch's, so the shoulders are the masses they were
// and the ring leaves them further in: the reaches above were 58.7, 39.9
// and 27.6 m.
const TIERS = [
  { y: [CAPITAL_TOP, 146], x: [170, 245], z: [-52, 34] },
  { y: [146, 180], x: [150, 207], z: [-46.5, 28.5] },
  { y: [180, 210], x: [126, 172], z: [-41, 23] },
];
// The east abutment's first step has lost its cladding over the pier's own
// recess: 10 m deep, X 201.5 to 234.5, from the capital to a 6 m course
// left under the step's top. The west abutment keeps all of its own.
const TIER_RECESS = 10;
const TIER_FALLEN = { x: [201.5, 234.5], top: 140 };
const TIER_BACK = TIERS[0].z[1] - TIER_RECESS;

// The steps are worn and partly broken (§11 "Tall pointed arch", the
// owner's call of 2 December on the shoulders: "chipped off parts and
// partially broken"). A step is one or more courses of masonry, each a box
// cut by planes: a plane takes a corner off on a rake, or an arris along
// part of its length, and two or three together leave a ragged stump. A
// cut box stays convex, so a break is a few flat faces and never a noise
// of nicks, and a course that has gone is a box left out. Every piece is
// closed: `pieceOf` throws on an edge two of its triangles do not share.
const CUT_EPS = 1e-7;
/** A box's six faces, each a ring of corners. */
function boxFaces([x0, x1], [y0, y1], [z0, z1]) {
  const corner = (i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
  return [
    [0, 1, 3, 2],
    [4, 6, 7, 5],
    [0, 4, 5, 1],
    [2, 3, 7, 6],
    [0, 2, 6, 4],
    [1, 5, 7, 3],
  ].map((face) => face.map(corner));
}
/**
 * A convex solid's faces cut by the plane through three points, losing the
 * side `gone` is on. A point where the plane crosses an edge is worked out
 * from the edge's ends in one order whichever face asks, and kept to the
 * micron, so the two faces that share the edge get the same corner and the
 * cut leaves no crack. What goes is over the plane or beside it, never
 * under: a break that faces down is an undercut, masonry left hanging over
 * what fell, and throws.
 */
function cutBy(faces, [p1, p2, p3, gone]) {
  const [A, B, C, G] = [p1, p2, p3, gone].map(v3);
  const n = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
  if (n.dot(G.clone().sub(A)) < 0) n.negate();
  if (n.y < -1e-9)
    throw new Error(
      `env_ruin_transit_arch: the break through (${p1}) faces down, ${((Math.asin(-n.y) * 180) / Math.PI).toFixed(0)}° below level`
    );
  const side = (p) => n.x * (p[0] - A.x) + n.y * (p[1] - A.y) + n.z * (p[2] - A.z);
  const first = (a, b) => (a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] < b[2]);
  const crossing = (a, b) => {
    const [p, q] = first(a, b) ? [a, b] : [b, a];
    const t = side(p) / (side(p) - side(q));
    return p.map((v, i) => Math.round((v + t * (q[i] - v)) * 1e6) / 1e6);
  };
  const out = [];
  const rim = new Map();
  for (const face of faces) {
    const s = face.map(side);
    const kept = [];
    face.forEach((a, i) => {
      const j = (i + 1) % face.length;
      if (s[i] <= CUT_EPS) kept.push(a);
      if (Math.abs(s[i]) <= CUT_EPS) rim.set(a.join(), a);
      if ((s[i] < -CUT_EPS && s[j] > CUT_EPS) || (s[i] > CUT_EPS && s[j] < -CUT_EPS)) {
        const q = crossing(a, face[j]);
        kept.push(q);
        rim.set(q.join(), q);
      }
    });
    if (kept.length >= 3) out.push(kept);
  }
  // The break's own face: the crossings, in order round the plane.
  const lid = [...rim.values()];
  if (lid.length >= 3 && out.length) {
    const centre = lid.reduce((c, p) => c.add(v3(p)), new THREE.Vector3()).divideScalar(lid.length);
    const u = v3(lid[0]).sub(centre).normalize();
    const v = n.clone().cross(u);
    const turn = (p) => Math.atan2(v3(p).sub(centre).dot(v), v3(p).sub(centre).dot(u));
    out.push(lid.sort((a, b) => turn(a) - turn(b)));
  }
  return out;
}
/** Every edge of a piece is shared by exactly two of its triangles, read to the millimetre. */
function closed(piece, label) {
  const key = (i) => piece.points[i].map((v) => Math.round(v * 1000) + 0).join(',');
  const edges = new Map();
  for (const t of piece.tris)
    for (let e = 0; e < 3; e++) {
      const edge = [key(t[e]), key(t[(e + 1) % 3])].sort().join(' | ');
      edges.set(edge, (edges.get(edge) ?? 0) + 1);
    }
  const loose = [...edges].filter(([, count]) => count !== 2);
  if (loose.length)
    throw new Error(
      `env_ruin_transit_arch: ${label} has ${loose.length} edges that two triangles do not share, the first ${loose[0][0]}`
    );
  return piece;
}
const volumeOf = ({ points, tris }) =>
  tris.reduce(
    (sum, [a, b, c]) => sum + v3(points[a]).dot(v3(points[b]).cross(v3(points[c]))) / 6,
    0
  );
/** A convex solid's faces as one closed piece, each face fanned and wound out. */
function pieceOf(faces, label) {
  const points = faces.flat();
  const centre = points
    .reduce((c, p) => c.add(v3(p)), new THREE.Vector3())
    .divideScalar(points.length);
  const tris = [];
  let o = 0;
  for (const face of faces) {
    for (let j = 1; j + 1 < face.length; j++) {
      const [a, b, c] = [o, o + j, o + j + 1].map((i) => v3(points[i]));
      const out = b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().sub(centre)) >= 0;
      tris.push(out ? [o, o + j, o + j + 1] : [o, o + j + 1, o + j]);
    }
    o += face.length;
  }
  return closed(oriented({ points, tris }, { label }), label);
}
/** A course: a box and the planes that have cut it, `[p1, p2, p3, gone]` each. */
const course = (x, y, z, ...cuts) => ({ box: [x, y, z], cuts });
const west = (x) => x.map((v) => -v).sort((a, b) => a - b);
const [T0, T1, T2] = TIERS;
// What each step took. No two are alike and the two shoulders are not each
// other's mirror. The wear is on no one bearing, since wear that points
// one way states a current (§11): each step's losses are spread over its
// north and its south, the two deep ends rake opposite ways (the west's
// deeper to the north, the east's to the south), and the script throws if
// the masonry lost south of the steps' middles leaves 40–60 % of all that
// is lost. No break faces down: a plane takes what is over it.
//
// The east step 0's spalled arris runs through four courses, so it is cut
// from each: 31 m of the south top arris gone from X 214 to the outer
// corner, 6 m down and 16 m back there, a long shallow spall where the
// west's corner is a deep shear. It stops 2 m and more over the recess's
// course and touches no rib.
const E0_SPALL = [
  [214, 146, 34],
  [245, 146, 18],
  [245, 140, 34],
  [245, 146, 34],
];
// The west step 1's top course has also gone from its north end, on a skew
// that runs through both of its lengths.
const W1_NORTH = [
  [-207, 180, -28],
  [-185, 180, -40],
  [-207, 170, -31],
  [-207, 180, -46.5],
];
const WORN = {
  w: [
    // Step 0: the outer south top corner sheared off on a rake, 22 m along
    // the face, 18 down the arris and 32 back, and broken again below it,
    // down the arris to +116; and the north top arris gone from X −222
    // inward, to 10 m back and 12 m down at X −190.
    [
      course(
        west(T0.x),
        T0.y,
        T0.z,
        [
          [-223, 146, 34],
          [-245, 128, 34],
          [-245, 146, 2],
          [-245, 146, 34],
        ],
        [
          [-245, 116, 34],
          [-234, 137, 34],
          [-245, 132, 14],
          [-245, 124, 34],
        ],
        [
          [-222, 146, -52],
          [-190, 146, -42],
          [-190, 134, -52],
          [-190, 146, -52],
        ]
      ),
    ],
    // Step 1: its top course, 10 m, has gone from the south riser for 22 m
    // from the outer end, a rebate 10 m deep, and from its north end on a
    // skew, 18.5 m of it at the outer face and 6.5 at X −185, running out
    // at X −173; the outer top arris of what is left is chipped from Z −12
    // to the rebate, to 10 by 7 m; and the corner the rebate leaves
    // standing is knocked off.
    [
      course(west(T1.x), [146, 170], T1.z),
      course(
        [-207, -185],
        [170, 180],
        [T1.z[0], 18.5],
        [
          [-207, 180, -12],
          [-207, 173, 18.5],
          [-197, 180, 18.5],
          [-207, 180, 18.5],
        ],
        W1_NORTH
      ),
      course(
        [-185, -T1.x[0]],
        [170, 180],
        T1.z,
        [
          [-179, 180, 28.5],
          [-185, 174, 28.5],
          [-185, 180, 22],
          [-185, 180, 28.5],
        ],
        W1_NORTH
      ),
    ],
    // Step 2: its outer end has fallen away to a ragged stump, through the
    // whole depth: one break raking from the top, 11 m in at the south and
    // 16 at the north, down to the outer face at +196 and +190, and a
    // second across the stump's south corner.
    [
      course(
        west(T2.x),
        T2.y,
        T2.z,
        [
          [-161, 210, 23],
          [-172, 196, 23],
          [-156, 210, -41],
          [-172, 210, 0],
        ],
        [
          [-154, 210, 23],
          [-164, 202, 23],
          [-160, 210, 8],
          [-161, 210, 23],
        ]
      ),
    ],
  ],
  e: [
    // Step 0: the cladding's recess is on its south face and wins there.
    // The south top arris is spalled over it (`E0_SPALL`), and the outer
    // north top corner is sheared off, 17 by 12 by 22 m, and broken again
    // down the north arris to +122.
    [
      course(
        T0.x,
        T0.y,
        [T0.z[0], TIER_BACK],
        [
          [228, 146, -52],
          [245, 134, -52],
          [245, 146, -30],
          [245, 146, -52],
        ],
        [
          [245, 122, -52],
          [236.5, 140, -52],
          [245, 138, -40],
          [245, 128, -52],
        ],
        E0_SPALL
      ),
      course([T0.x[0], TIER_FALLEN.x[0]], T0.y, [TIER_BACK, T0.z[1]]),
      course([TIER_FALLEN.x[1], T0.x[1]], T0.y, [TIER_BACK, T0.z[1]], E0_SPALL),
      course(TIER_FALLEN.x, [TIER_FALLEN.top, T0.y[1]], [TIER_BACK, T0.z[1]], E0_SPALL),
    ],
    // Step 1: the upper part of its outer end has gone on a rake through
    // the whole depth, from the top 27 m in at the south and 15 at the
    // north down to the outer face at +160 and +169; the south corner of
    // the break is knocked off, and its north foot has gone lower, to +152.
    [
      course(
        T1.x,
        T1.y,
        T1.z,
        [
          [180, 180, 28.5],
          [207, 160, 28.5],
          [192, 180, -46.5],
          [207, 180, 0],
        ],
        [
          [173, 180, 28.5],
          [184, 172, 28.5],
          [181.5, 180, 12],
          [181, 180, 28.5],
        ],
        [
          [207, 152, -46.5],
          [207, 164, 2],
          [192, 178, -46.5],
          [207, 170, -46.5],
        ]
      ),
    ],
    // Step 2: its top outer arris sheared through the whole depth on a
    // skew, 9 by 11 m at the south and 3 by 4 at the north.
    [
      course(T2.x, T2.y, T2.z, [
        [163, 210, 23],
        [172, 199, 23],
        [169, 210, -41],
        [172, 210, 0],
      ]),
    ],
  ],
};
const boxVolume = ([x, y, z]) => (x[1] - x[0]) * (y[1] - y[0]) * (z[1] - z[0]);
/** What of a cut course lies south of `mid`, as a volume. */
function volumeSouth(faces, mid, label) {
  const south = cutBy(faces, [
    [0, 0, mid],
    [1, 0, mid],
    [0, 1, mid],
    [0, 0, mid - 1],
  ]);
  return south.length ? volumeOf(pieceOf(south, label)) : 0;
}
const wear = { e: [], w: [] };
for (const tag of ['w', 'e'])
  WORN[tag].forEach((courses, i) => {
    const name = `abut_${tag}_${i}`;
    const cut = courses.map(({ box, cuts }) =>
      cuts.reduce((faces, plane) => cutBy(faces, plane), boxFaces(...box))
    );
    const pieces = cut.map((faces, k) => pieceOf(faces, `${name}[${k}]`));
    solid(intact, name, stone, pieces);
    // What the step was before it wore: its box, less the east recess, which
    // lies south of the step's middle. And what is left of it, whole and
    // south of that middle, for reading which way the wear leans.
    const { x, y, z } = TIERS[i];
    const recess =
      tag === 'e' && i === 0
        ? boxVolume([TIER_FALLEN.x, [CAPITAL_TOP, TIER_FALLEN.top], [TIER_BACK, T0.z[1]]])
        : 0;
    const whole = boxVolume([x, y, z]) - recess;
    const left = pieces.reduce((sum, p) => sum + volumeOf(p), 0);
    const mid = (z[0] + z[1]) / 2;
    const leftSouth = cut.reduce(
      (sum, faces, k) => sum + volumeSouth(faces, mid, `${name}[${k}] south`),
      0
    );
    wear[tag].push({ whole, left, goneSouth: boxVolume([x, y, z]) / 2 - recess - leftSouth });
  });

// What has fallen lies on the ledge below its break, or is gone (§11):
// eight tumbled blocks, one or two under a break, seated 5 cm into a level
// top that still stands. None is in the opening, none hangs, and those on
// a capital lie north of Z 60, clear of the rail shelf and of the south
// edge the acceptance reads. A block is a slab of a course lying where it
// landed: a footing and a top a tenth smaller that leans off it, the top
// one plane tilted its own way, so a block is a wedge and no two lie
// alike. They lie on no one bearing either: four lean north and four
// south, four east and four west, and their long axes run from 17° to 72°
// off east–west, two of them nearer north–south. The script throws if
// more than five lean one way.
const SEAT = 0.05;
const BLOCKS = [
  // [x, z, length, width, yaw, lean [x, z], mean height, tilt along, tilt across, its ledge]
  // Under the west step 0's sheared corner, on the capital's shoulder.
  [-259, 45, 15, 9, 0.4, [1.0, -0.7], 5.0, 2.4, -1.0, CAPITAL_TOP],
  // Under the west step 1's chipped arris, on step 0's top, end on to it.
  [-217, 15, 11, 6, 1.25, [-0.7, 0.5], 3.4, -1.5, 0.8, T0.y[1]],
  // Under the west step 2's stump, on step 1's top: a large and a small.
  [-189, -14, 13, 8, -0.3, [0.8, -0.9], 4.8, 1.9, 1.2, T1.y[1]],
  [-177, 9, 6, 4, 0.7, [-0.4, 0.3], 2.6, 0.8, -0.5, T1.y[1]],
  // Under the east step 0's sheared corner, on the capital's north shoulder.
  [260, -50, 14, 9, -0.35, [-0.9, 0.6], 5.0, -2.1, 1.1, CAPITAL_TOP],
  // Under its spalled arris, on the capital's shoulder past the step's end.
  [251, 41, 6, 4, 0.6, [0.4, -0.4], 2.8, 0.9, 0.5, CAPITAL_TOP],
  // Under the east step 1's raked end, on step 0's top, end on to it.
  [224, -24, 14, 8, -1.2, [0.7, 0.8], 4.4, 1.8, -1.0, T0.y[1]],
  // Under the east step 2's sheared arris, on step 1's top.
  [177.5, 6, 7, 5, 0.3, [-0.4, -0.4], 3.0, -1.0, 0.6, T1.y[1]],
];
const blocks = BLOCKS.map(([cx, cz, w, d, yaw, [lx, lz], h, along, across, ledge], i) => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const ring = (k, dx, dz, y) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => {
      const [u, v] = [(a * w * k) / 2, (b * d * k) / 2];
      return [cx + dx + u * c - v * s, y(a, b), cz + dz + u * s + v * c];
    });
  const name = `block_${i}`;
  const footing = ring(1, 0, 0, () => ledge - SEAT);
  const top = ring(0.9, lx, lz, (a, b) => ledge + h + a * along + b * across);
  return solid(
    intact,
    name,
    stone,
    closed(oriented(loft([footing, top], { adapt: true }), { label: name }), name)
  );
});

// --- the frame: ribs and girts in the recesses ---------------------------------
// Upright ribs everywhere, so the frame reads as the construction behind
// the cladding and not as a fan of its own. On the east they stand on one
// 11 m grid, X 64 + 11k, pier, abutment and ring alike. On the west the
// ring's stand on that grid mirrored and the pier's five keep round 6's
// 10 m pitch, X −250 to −210, which the grid's −207 to −251 would move:
// the piers are held below +113, so the west pier's rank is off the grid
// by up to 4 m. A rib follows what it stands in: one segment a drum at
// that drum's back, stopping under the capital (100); over the east
// capital one more from its top (110) in the abutment's recess, so the
// capital reads as the course between two frames; and in the ring's outer
// band a rib cut to the band, its foot on the clad band's ledge and its
// head at the extrados, so the rank lengthens down the haunch.
const RIB_W = 3.0;
const RIB_PITCH = 11;
const ribZ = (back) => [back + RIB_OFF, back + RIB_OFF + RIB_D];
let ribN = 0;
/**
 * A rib from segments of `[y0, y1, back]`, one part. A `y0` or `y1` given as
 * a pair is an end cut to a slope: its height at the rib's west edge and at
 * its east.
 */
function ribAt(x, segments) {
  const [xw, xe] = [x - RIB_W / 2, x + RIB_W / 2];
  solid(
    intact,
    `rib_${ribN++}`,
    rib,
    segments.map(([y0, y1, back]) => {
      if (!Array.isArray(y0) && !Array.isArray(y1)) return slab([xw, xe], [y0, y1], ribZ(back));
      const [f, t] = [y0, y1].map((y) => (Array.isArray(y) ? y : [y, y]));
      const section = (z) => [
        [xw, f[0], z],
        [xe, f[1], z],
        [xe, t[1], z],
        [xw, t[0], z],
      ];
      return oriented(loft(ribZ(back).map(section)));
    })
  );
}
/** The drum segments of a pier rib from `y0` up to the capital. */
const drumSegments = (y0) =>
  DRUMS.filter((d) => d.y[1] > y0).map((d) => [Math.max(y0, d.y[0]), d.y[1], d.back]);
/**
 * A rib in the ring's outer band at `x`: from the clad band's ledge to the
 * extrados, each end cut between the loft's heights at the rib's two edges.
 * Both lines are arches, so a cut lies on or under its line: the foot is
 * sunk in the clad band and the head is never over the extrados.
 */
const bandRib = (x) => [
  [
    [yOn(R_BAND, x - RIB_W / 2), yOn(R_BAND, x + RIB_W / 2)],
    [yOn(R_OUT, x - RIB_W / 2), yOn(R_OUT, x + RIB_W / 2)],
    RING_BACK,
  ],
];
/**
 * The grid's lines that stand whole in a fallen stretch of the ring: clear
 * of the two end faces, which lie along radii and so lean over the band.
 */
function bandGrid(tag) {
  const [a, b] = FALLEN[tag];
  const [lo, hi] = [arcAt(1, R_OUT, b)[0], arcAt(1, R_BAND, a)[0]];
  return Array.from({ length: 19 }, (_, k) => 64 + RIB_PITCH * k).filter(
    (x) => x - RIB_W / 2 >= lo && x + RIB_W / 2 <= hi
  );
}
// East: five in the ring (X 97 to 141), then the pier's six (207 to 262),
// the three under the abutment's recess carried on above the capital. The
// ring's rank was six until the sides leaned: the stretch's foot came in
// from X 158 to 149 with station 5, inside the grid's line at 152, and that
// rib went with it. `rib_5` is left unused, as the silt's numbers are, so
// the pier's ribs and the west's keep their names.
for (const x of bandGrid('e')) ribAt(x, bandRib(x));
ribN = 6;
for (const x of [207, 218, 229, 240, 251, 262])
  ribAt(x, [
    ...drumSegments(20),
    ...(x < TIER_FALLEN.x[1] ? [[CAPITAL_TOP, TIER_FALLEN.top, TIER_BACK]] : []),
  ]);
// West: five in the ring (X −64 to −108, one grid line in from where the
// plumb arch had them), and the pier's five as they were.
for (const x of bandGrid('w')) ribAt(-x, bandRib(-x));
for (const x of [-250, -240, -230, -220, -210]) ribAt(x, drumSegments(45));
const girtZ = (back) => [back, back + RIB_OFF];
/** A girt behind a fallen stretch's ribs, following the ring 7 m out from the clad band. */
const arcGirt = (side, [a, b]) =>
  oriented(
    loft(
      Array.from({ length: b - a + 1 }, (_, i) =>
        [
          [R_BAND + 7, RING_BACK],
          [R_BAND + 9.5, RING_BACK],
          [R_BAND + 9.5, RING_BACK + RIB_OFF],
          [R_BAND + 7, RING_BACK + RIB_OFF],
        ].map(([r, z]) => [...arcAt(side, r, a + i), z])
      )
    ),
    { convex: false }
  );
solid(intact, 'girt_0', rib, arcGirt(1, FALLEN.e));
solid(intact, 'girt_1', rib, slab([200, 270], [58, 60.5], girtZ(DRUMS[1].back)));
solid(intact, 'girt_2', rib, arcGirt(-1, FALLEN.w));
solid(intact, 'girt_3', rib, slab([-255, -205], [70, 72.5], girtZ(DRUMS[1].back)));
solid(intact, 'girt_4', rib, slab(TIER_FALLEN.x, [127, 129.5], girtZ(TIER_BACK)));

// --- the transit line on the capitals -----------------------------------------
// The rail bed sits on the capitals (§11 "Proud piers": "the rail bed,
// brackets and catenary move with the face or onto the capitals"): a 6 m
// shelf at y 110–112.5 along each capital's proud south edge, Z 70.5–76.5,
// overhanging the capital's face at 75 by 1.5 m, so two hung fittings have
// an underside to hang from. It runs over each pier (X ±185 to ±255) and
// stops at the opening's edge, so nothing of the line crosses the arch. The
// capital's top in front of the abutment's first step is the platform it ran
// along. Every part here is round 6's, held by `HELD` below.
const RAIL_Y = [110, 112.5];
const RAIL_Z = [70.5, 76.5];
const CAPITAL_FACE = 75;
solid(intact, 'rail_w', rib, slab([-255, -193], RAIL_Y, RAIL_Z));
solid(intact, 'rail_e', rib, slab([185, 255], RAIL_Y, RAIL_Z));
// The west shelf's torn end: its last 8 m tipped over the capital's edge,
// the section turned 30° about the hinge where the capital's top meets its
// south face (y 110, Z 75). Everything north of the hinge lifts off the
// capital, so nothing at Z ≤ 75 is under y 110 and the part cannot enter
// the capital; only the 1.5 m overhang drops, to 109.25 in front of the
// face. It ends 10 cm short of X −185, off the plane of the capital's east
// face, so none of it is over the opening, where only the hung fittings
// hang.
const TIP = Math.PI / 6;
const tipped = ([y, z]) => {
  const dz = z - CAPITAL_FACE;
  const dy = y - RAIL_Y[0];
  return [
    RAIL_Y[0] - dz * Math.sin(TIP) + dy * Math.cos(TIP),
    CAPITAL_FACE + dz * Math.cos(TIP) + dy * Math.sin(TIP),
  ];
};
// The section carries a corner at the hinge, so the bottom face is two
// quads: one whose every vertex is at y ≥ 110 (north of the hinge) and one
// whose every vertex is at Z ≥ 75 (the overhang). A triangle stays in the
// half-space its three corners share, where one quad across the hinge
// would bow under the capital's top between its diagonal and its corners.
const RAIL_SECTION = [
  [RAIL_Y[0], RAIL_Z[0]],
  [RAIL_Y[0], CAPITAL_FACE],
  [RAIL_Y[0], RAIL_Z[1]],
  [RAIL_Y[1], RAIL_Z[1]],
  [RAIL_Y[1], RAIL_Z[0]],
];
solid(
  intact,
  'rail_torn',
  rib,
  oriented(
    loft([
      RAIL_SECTION.map(([y, z]) => [-193, y, z]),
      RAIL_SECTION.map(tipped).map(([y, z]) => [-185.1, y, z]),
    ])
  )
);
// Brackets: knees on the capital's face under the shelf's overhang.
const BRACKETS = [-240, -205, 218, 251];
BRACKETS.forEach((x, i) =>
  solid(
    intact,
    `bracket_${i}`,
    rib,
    slab([x - 1, x + 1], [105, RAIL_Y[0]], [CAPITAL_FACE, RAIL_Z[1]])
  )
);
// Catenary masts on the shelves and the wire between them, torn at the
// opening's edge on both sides: the west wire's end hangs down in front of
// the capital's face, the east a stub past the opening's edge.
const MAST_X = [-250, -220, -196, 190, 220, 250];
const MAST_TOP = 122.5;
const WIRE_Z = 73.5;
MAST_X.forEach((x, i) =>
  solid(intact, `mast_${i}`, rib, slab([x - 1, x + 1], [RAIL_Y[1], MAST_TOP], [72.5, 74.5]))
);
function catenary(from, to, sag = 2.5, n = 4) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pts.push([from + (to - from) * u, MAST_TOP - 0.5 - sag * 4 * u * (1 - u), WIRE_Z]);
  }
  return pts;
}
// The west wire's torn end hangs down past the torn shelf, south of it
// (the shelf's twisted end reaches Z 78.1), to 104 in front of the
// capital's face.
const wireW = [
  ...catenary(-250, -220, 1.5),
  ...catenary(-220, -196, 1.5).slice(1),
  [-190, 118.5, 75],
  [-187, 114, 78.6],
  [-185.5, 104, 79],
];
// The east wire is torn at the opening's edge too: from the last mast a
// stub hangs 3 m past it from its own weight, at Z 76, 31 m south of the
// ring's face at 45 and in front of its haunch, and nothing crosses the
// opening unsupported.
const wireE = [
  ...catenary(250, 220, 1.5),
  ...catenary(220, 190, 1.5).slice(1),
  [184, 118, 75],
  [182, 112.5, 76],
];
solid(intact, 'wire_w', rib, tube(wireW, 0.3));
solid(intact, 'wire_e', rib, tube(wireE, 0.3));

// --- the hung fittings ------------------------------------------------------------
// Each a node at its pivot, geometry hanging below in local space: a cable
// (square, 0.5 m) from 0.4 m above the pivot — sunk into what it hangs
// from, so contacts lists each against it — to −L, then the fitting. A
// rail pivot is on the shelf's overhanging underside at Z 75.75, clear of
// the capital's face at 75 and of every drum's face below it; those two
// are as they were. The other four hung from the old soffit across the
// opening. The tall arch's soffit is 181 to 256 m up over where they hung,
// so a fitting there would hang out of every frame that reads the court or
// on a cable of 120 m and more down the middle of the opening. They hang
// from the haunches instead, two a side, where the soffit is 114 to 163 m
// up: each pivot on `yOn`, the loft's own soffit, inside the ring's Z, and
// each fitting at least 3 m clear of the ring beside it (checked). With
// the sides leaning the soffit is 20 to 23 m lower over where round 7 hung
// them (X −170, −152, 163, 146), and on their cables two would end under
// +60. Each pivot moved in with the soffit to the whole metre where it is
// as high as it was, so every cable is the length it was and every fitting
// ends within a metre of where it did. Nothing hangs between X ±130.
// Lowest points are measured and reported after the build.
const SINK = 0.4;
const RAIL_HANG_Z = (CAPITAL_FACE + RAIL_Z[1]) / 2;
const onSoffit = (x, z) => [x, yOn(ARC_R, x), z];
const HANGS = [
  // [name, pivot, cable length, fitting]
  ['hang_0', onSoffit(-161, 22), 32, 'frame'],
  ['hang_1', onSoffit(-140, -18), 60, 'rail'],
  ['hang_2', onSoffit(153, 30), 44, 'standard'],
  ['hang_3', [-230, RAIL_Y[0], RAIL_HANG_Z], 43, 'frame'],
  ['hang_4', onSoffit(133, 2), 68, 'drum'],
  ['hang_5', [230, RAIL_Y[0], RAIL_HANG_Z], 45, 'rail'],
];
const FITTINGS = {
  // A signal frame: an upright and a crossbar.
  frame: (L) => [
    slab([-0.4, 0.4], [-L - 5, -L], [-0.4, 0.4]),
    slab([-2.5, 2.5], [-L - 3.2, -L - 2.2], [-0.6, 0.6]),
  ],
  // A length of rail on a hanger.
  rail: (L) => [
    slab([-0.4, 0.4], [-L - 2, -L], [-0.4, 0.4]),
    slab([-5, 5], [-L - 3.2, -L - 2], [-0.8, 0.8]),
  ],
  // A lamp standard: a post with a head.
  standard: (L) => [
    slab([-0.5, 0.5], [-L - 7, -L], [-0.5, 0.5]),
    slab([-1.5, 1.5], [-L - 8.5, -L - 6.5], [-1.5, 1.5]),
  ],
  // A cable drum.
  drum: (L) => [
    slab([-0.4, 0.4], [-L - 1.5, -L], [-0.4, 0.4]),
    prism(
      Array.from({ length: 8 }, (_, i) => [
        2.2 * Math.cos((i * Math.PI) / 4),
        2.2 * Math.sin((i * Math.PI) / 4),
      ]),
      -L - 5.5,
      -L - 1.5
    ),
  ],
};
const hangs = HANGS.map(([name, pivot, L, kind]) =>
  solid(intact, name, rib, [slab([-0.25, 0.25], [-L, SINK], [-0.25, 0.25]), ...FITTINGS[kind](L)], {
    at: pivot,
  })
);

// --- the lamps -----------------------------------------------------------------------
// Two a pier on the south face, on surviving cladding (the first drum's
// face at Z 76), 20–40 m up, past the capital's Z 75 and the rail bed's
// overhang at 76.5 so the glass top shows from above. The housing is a
// back plate and an arm; the glass sits on the arm, its node at its
// centre. Unchanged by §11: drum 0 holds at Z 76 so these do not move.
const LAMPS = [
  [198, 24],
  [274, 36],
  [-272, 28],
  [-212, 38],
];
const FACE = 76;
const GLASS = [1.6, 2.0, 1.4];
const lamps = LAMPS.map(([x, y], i) => {
  solid(intact, `lamp_${i}_housing`, rib, [
    slab([x - 1.5, x + 1.5], [y - 2, y + 2], [FACE, FACE + 1.2]),
    slab([x - 1.2, x + 1.2], [y - 1.5, y - 1], [FACE, FACE + 3]),
  ]);
  return solid(intact, `lamp_${i}`, lampGlass, localBox(...GLASS), {
    at: [x, y, FACE + 1.2 + GLASS[2] / 2],
  });
});

// --- silt ---------------------------------------------------------------------------
// A wedge banked against a wall on its `back` side, `h` tall there and a
// third of a metre at the front, over the given plan, sunk 0.2 m into the
// ledge it lies on; one on the floor (y0 = 0) lies on it.
let siltN = 0;
function drift(parent, x, z, y0, h, back = 'north') {
  const sink = y0 === 0 ? 0 : 0.2;
  const front = 0.3;
  const tops = {
    north: [y0 + h, y0 + h, y0 + front, y0 + front],
    south: [y0 + front, y0 + front, y0 + h, y0 + h],
    east: [y0 + front, y0 + h, y0 + h, y0 + front],
    west: [y0 + h, y0 + front, y0 + front, y0 + h],
  }[back];
  solid(parent, `silt_${siltN++}`, silt, slab(x, [y0 - sink, y0 + h], z, tops));
}
// A crested drift on a ledge (§11 "Drifts": "on ridged plans"): a lens in
// plan, a six-cornered base `len` long and `wid` across its middle, bearing
// `yaw` from X, rising to a ridge `h` tall that runs off-centre along it
// (`skew` across, as a bank is steeper on its sheltered side). Every
// triangle is a face of the convex hull of the base and the ridge, so
// `oriented` checks it as it checks a block.
function crest(parent, [cx, cz], len, wid, h, yaw, y0, skew = 0.2) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const P = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
  const base = [
    P(-len / 2, 0),
    P(-len / 4, -wid / 2),
    P(len / 4, -wid / 2),
    P(len / 2, 0),
    P(len / 4, wid / 2),
    P(-len / 4, wid / 2),
  ];
  const r0 = P(-len * 0.3, wid * skew);
  const r1 = P(len * 0.25, wid * skew);
  const ridge = [r0, r0, r1, r1, r1, r0];
  const name = `silt_${siltN++}`;
  solid(
    parent,
    name,
    silt,
    oriented(
      loft([base.map(([x, z]) => [x, y0 - 0.2, z]), ridge.map(([x, z]) => [x, y0 + h, z])], {
        adapt: true,
      }),
      { label: name }
    )
  );
}
// Where silt may lie, and on what. §11's "Drifts" row gives the shoulders'
// ledges five or six crested drifts and says silt otherwise "stays banked
// in recesses and at foundations"; Block 4b's prompt, as the owner approved
// it, says silt lies "in the recesses, along the ledges and banked against
// the foundations". Read together: on the shoulders, the capitals' tops and
// the steps, the row binds and nothing lies but the six crested drifts and
// what is inside a fallen-cladding recess. Off the shoulders, the two
// ledges round 6 left silt on keep it on the prompt's "along the ledges",
// and are held below +113 with the piers: the rail shelves' tops and the
// plinths' ledges. Every silt part is read into one of those places after
// the build, and one that fits none throws.
//
// On the rail shelves' tops.
drift(intact, [-240, -204], [71, 76], RAIL_Y[1], 1.2, 'north');
drift(intact, [196, 214], [71, 76], RAIL_Y[1], 0.7, 'north');
// Six crested drifts (§11 "Drifts": five or six, on ridged plans; the deck
// they lay on is gone, and the open tops over the piers are the ledges
// now): four on the abutments' steps and two on the capitals' shoulders,
// at y 110 outside the first steps. One to a ledge on six of the eight:
// the capital's shoulder and the first step on both sides, the second
// step on the east and the third on the west. Each lies along the riser
// behind it (the next step's end, or the ring's back on the top step),
// 1 m off it at its middle. No two share a length, a height or a bearing,
// and the six lie at four heights, so they cannot read as a row of marks.
const crested = new Set();
const LEDGE_DRIFTS = [
  // [side, the riser's x, z, top it lies on, length, width, height, yaw off the riser]
  [1, TIERS[0].x[1], -14, CAPITAL_TOP, 36, 9, 1.6, 0.1],
  [1, TIERS[1].x[1], 10, TIERS[0].y[1], 24, 7, 1.0, -0.15],
  [1, TIERS[2].x[1], -12, TIERS[1].y[1], 20, 6, 0.9, 0.16],
  [-1, TIERS[0].x[1], 18, CAPITAL_TOP, 30, 8, 1.3, -0.1],
  [-1, TIERS[1].x[1], -22, TIERS[0].y[1], 28, 7, 1.2, 0.2],
  [-1, xOn(R_OUT, TIERS[2].y[1]), 2, TIERS[2].y[1], 22, 8, 1.4, -0.12],
];
for (const [side, riser, z, y0, len, wid, h, yaw] of LEDGE_DRIFTS) {
  const before = intact.children.length;
  crest(intact, [side * (riser + wid / 2 + 1), z], len, wid, h, Math.PI / 2 + yaw, y0, side * 0.2);
  crested.add(intact.children[before]);
}
// On the capitals, one wedge: in the east abutment's recess among the
// ribs' feet. Two more lay on the capitals' open tops until round 8, on
// the east's north ledge against the abutment's north face (`silt_9`) and
// on the west against its south face (`silt_10`), and a third against the
// ring's face (`silt_13`, below): banked on a shoulder outside any recess,
// which the row does not give. They are gone, and their numbers are left
// unused, so no other part changed its name and the held ones keep theirs.
drift(intact, [203, 233], [TIER_BACK, TIER_BACK + 7], CAPITAL_TOP, 1.5, 'north');
siltN = 11;
// In the ring's recesses, where a ledge is flat enough to hold it. The east
// stretch's foot is a pocket: its end lies along a radius and rises
// outward at 33°, the clad band's ledge rises inward from the same corner,
// and silt fills the V between them, level, 4.5 m deep at the recess's
// back and 1.5 at its lip.
function pocket(parent, side, k, hBack, hFront) {
  const V = arcAt(side, R_BAND, k);
  const unit = (p) => {
    const d = [p[0] - V[0], p[1] - V[1]];
    const l = Math.hypot(...d);
    return [d[0] / l, d[1] / l];
  };
  const [ua, ub] = [unit(arcAt(side, R_OUT, k)), unit(arcAt(side, R_BAND, k + 1))];
  const sunk = 0.3;
  const section = (z, h) => {
    const [a, b] = [h / ua[1], h / ub[1]];
    return [
      [V[0] - sunk * (ua[0] + ub[0]), V[1] - sunk * (ua[1] + ub[1]), z],
      [V[0] + a * ua[0] - sunk * ub[0], V[1] + a * ua[1] - sunk * ub[1], z],
      [V[0] + b * ub[0] - sunk * ua[0], V[1] + b * ub[1] - sunk * ua[1], z],
    ];
  };
  const name = `silt_${siltN++}`;
  solid(
    parent,
    name,
    silt,
    oriented(
      loft([section(RING_BACK - 0.2, hBack), section(RING_S - 0.3, hFront)], { adapt: true }),
      {
        label: name,
      }
    )
  );
}
pocket(intact, 1, FALLEN.e[0], 4.5, 1.5);
// The west stretch's upper ledge, where the clad band's back lies 40° and
// 35° from level: a strip banked against the recess's back, deepest at its
// middle station.
function ledgeSilt(parent, side, ks, hs) {
  solid(
    parent,
    `silt_${siltN++}`,
    silt,
    oriented(
      loft(
        ks.map((k, i) =>
          [
            [R_BAND - 0.2, RING_BACK - 0.2],
            [R_BAND + hs[i], RING_BACK - 0.2],
            [R_BAND + 0.3, RING_S - 0.3],
            [R_BAND - 0.2, RING_S - 0.3],
          ].map(([r, z]) => [...arcAt(side, r, k), z])
        )
      ),
      { convex: false }
    )
  );
}
ledgeSilt(intact, -1, [8, 9, 10], [0.5, 1.7, 0.8]);
siltN = 14; // `silt_13` lay on the west capital against the ring's face: gone, as above.
// In the recess floors: the east on drum 0's lower cladding at y 20, the
// west on drum 0's top at 45, banked against drum 1's core.
drift(intact, [205, 235], [DRUMS[0].back, 76], 20, 2.5, 'north');
drift(intact, [-250, -225], [DRUMS[1].back, 72], 45, 1.6, 'north');
// On the plinth ledge, against the first drum.
drift(intact, [200, 260], [76, 78.5], 12, 1.4, 'north');
drift(intact, [190, 230], [-78.5, -76], 12, 0.9, 'south');
drift(intact, [-260, -195], [76, 78.5], 12, 1.2, 'north');
// Banked against the plinths on the ground, and on the footing steps.
drift(intact, [195, 270], [76, 80], 0, 5, 'north');
drift(intact, [200, 250], [-80, -76], 0, 3.5, 'south');
drift(intact, [-275, -215], [76, 80], 0, 4, 'north');
drift(intact, [-280, -200], [-80, -76], 0, 6, 'south');
drift(intact, [183, 185], [-60, 10], -10, 2.5, 'east');
drift(intact, [-185, -183], [-30, 50], -10, 3, 'west');

// --- where silt falls from --------------------------------------------------------
// Five as they were, on the piers. The three that fell from the old top's
// ledges fall from the east abutment's first step, from the west recess's
// ledge and from the east recess's pocket, each at a lip silt lies behind.
// The west one moved 6 m in with its ledge when the sides leaned, to where
// the strip behind it is as deep as it was, about a metre, and the east
// pocket's follows its pocket, 9 m in and 6 m down.
[
  [226, TIERS[0].y[1], TIERS[0].z[1]],
  [230, RAIL_Y[1], 74],
  [-270, 110, 75],
  [205, 20, 70],
  [-186, 110, 77],
  [255, 12, 78.5],
  [-86, yOn(R_BAND, -86), RING_S],
  [arcAt(1, R_BAND, FALLEN.e[0])[0] + 2, arcAt(1, R_BAND, FALLEN.e[0])[1] + 2, RING_S],
].forEach((at, i) => sift(intact, `sift_${i}`, at));

// ---------------------------------------------------------------------------
// RUINED
// ---------------------------------------------------------------------------
const FACE_FOOT = 125; // the rock face's foot, Z
const FACE_SLOPE = 8 / 60; // Z lost per metre up
const faceZ = (y) => FACE_FOOT - FACE_SLOPE * y;
const NORTH_LIMIT = 115;
const SKIRT_Z = 125;
const SKIRT_H = 15;
const SOUTH_LIMIT = 150;
const HEAP_H = 60;

/**
 * A fallen mass against the face. Every heap is an apron, a convex frustum
 * from its base on the floor (Z `zn` south to `zb` over X `xb`) up to a
 * shoulder at y 15 on Z 125 over X `xm` — south of which nothing is over
 * 15 m — and what it carries above the shoulder is one of two things. A
 * low heap carries a wall: a frustum from the shoulder to a top over `xt`
 * whose four corners are at their own heights `yts` (north-west,
 * north-east, south-east, south-west), lying against the rock
 * (z = 125 − 0.1333 y) and `thick` deep. A tall heap carries `blocks`:
 * tumbled eight-corner solids, each leaning its own way, resting in the
 * apron. The aprons' X tapers are asymmetric and no two heaps share a
 * profile, so the row reads as courses that came down rather than a run
 * of plinths. Every piece is convex (`loft`'s adaptive cut), so
 * `insideHeap` can test the skirt and the fall pieces against it.
 */
const heaps = [];
const SHOULDER_N = 119; // the shoulder ring's north edge, 4 m inside the rock's face at y 15
function apronOf(xb, xm, zn, zb) {
  const ring = (x, y, z0, z1) => [
    [x[0], y, z0],
    [x[1], y, z0],
    [x[1], y, z1],
    [x[0], y, z1],
  ];
  return { shoulder: ring(xm, SKIRT_H, SHOULDER_N, FACE_FOOT), base: ring(xb, 0, zn, zb) };
}
function heap(name, xb, xm, xt, yts, zn, zb, thick = 6, mat = stone) {
  const { base, shoulder } = apronOf(xb, xm, zn, zb);
  const top = [
    [xt[0], yts[0], faceZ(yts[0]) + 0.3],
    [xt[1], yts[1], faceZ(yts[1]) + 0.3],
    [xt[1], yts[2], Math.min(faceZ(yts[2]) + 0.3 + thick, FACE_FOOT - 0.5)],
    [xt[0], yts[3], Math.min(faceZ(yts[3]) + 0.3 + thick, FACE_FOOT - 0.5)],
  ];
  const apron = oriented(loft([base, shoulder], { adapt: true }), { label: `${name} apron` });
  const wall = oriented(loft([shoulder, top], { adapt: true }), { label: `${name} wall` });
  heaps.push(apron, wall);
  solid(ruined, name, mat, [apron, wall]);
}
function heapTall(name, xb, xm, zn, zb, blocks, mat = stone) {
  const { base, shoulder } = apronOf(xb, xm, zn, zb);
  const apron = oriented(loft([base, shoulder], { adapt: true }), { label: `${name} apron` });
  const pieces = [apron];
  blocks.forEach(([bottom, top], i) =>
    pieces.push(oriented(loft([bottom, top], { adapt: true }), { label: `${name} block ${i}` }))
  );
  heaps.push(...pieces);
  solid(ruined, name, mat, pieces);
}
/** Whether a world point lies inside one of the heaps (all convex, wound out). */
function insideHeap(p) {
  return heaps.some(({ points, tris }) =>
    tris.every(([i, j, k]) => {
      const A = v3(points[i]);
      const n = v3(points[j]).sub(A).cross(v3(points[k]).sub(A));
      return n.dot(p.clone().sub(A)) < -1e-6;
    })
  );
}
// The piers' broken mass: aprons to Z 141 carrying two or three tumbled
// blocks each, 58 and 55 m at the tallest corner, one block of each
// leaning out past the shoulder where it stays under 15 m.
heapTall('heap_e0', [195, 285], [202, 282], 119, 141, [
  [
    [
      [206, 9, 118],
      [250, 9, 118],
      [250, 10, 129],
      [206, 8, 129],
    ],
    [
      [212, 58, 117.5],
      [246, 52, 118.2],
      [244, 55, 122.5],
      [214, 46, 123.5],
    ],
  ],
  [
    [
      [246, 5, 119],
      [285, 6, 119],
      [285, 8, 131],
      [248, 4, 131],
    ],
    [
      [252, 40, 119.5],
      [281, 34, 120],
      [280, 44, 124],
      [250, 30, 123],
    ],
  ],
  [
    [
      [197, 1, 120],
      [224, 2, 120],
      [222, 2, 135],
      [199, 1, 134],
    ],
    [
      [200, 24, 121],
      [221, 20, 122],
      [219, 15, 128],
      [201, 12, 130],
    ],
  ],
]);
heapTall('heap_e1', [148, 200], [152, 196], 118, 137, [
  [
    [
      [150, 4, 118],
      [180, 5, 118],
      [178, 6, 130],
      [152, 3, 130],
    ],
    [
      [154, 38, 120.2],
      [176, 30, 121],
      [175, 34, 124.5],
      [156, 26, 124],
    ],
  ],
  [
    [
      [174, 2, 119],
      [200, 3, 119],
      [199, 4, 133],
      [176, 2, 133],
    ],
    [
      [178, 18, 122],
      [197, 22, 122.5],
      [196, 15, 127],
      [180, 13, 129],
    ],
  ],
]);
heapTall('heap_w0', [-285, -192], [-283, -198], 119, 141, [
  [
    [
      [-280, 6, 118],
      [-236, 7, 118],
      [-238, 9, 130],
      [-282, 5, 129],
    ],
    [
      [-274, 47, 119],
      [-242, 55, 117.8],
      [-244, 50, 123],
      [-272, 40, 123.8],
    ],
  ],
  [
    [
      [-240, 3, 119],
      [-200, 4, 119],
      [-198, 5, 132],
      [-242, 2, 132],
    ],
    [
      [-234, 36, 120.5],
      [-206, 28, 121.5],
      [-204, 31, 124.5],
      [-232, 22, 124],
    ],
  ],
  [
    [
      [-262, 1, 121],
      [-230, 2, 121],
      [-228, 1, 136],
      [-264, 1, 135],
    ],
    [
      [-258, 21, 121.5],
      [-233, 17, 122],
      [-231, 15, 126.5],
      [-259, 10, 131],
    ],
  ],
]);
heapTall('heap_w1', [-198, -140], [-196, -146], 118, 137, [
  [
    [
      [-196, 3, 118],
      [-160, 4, 118],
      [-162, 5, 131],
      [-198, 3, 130],
    ],
    [
      [-192, 30, 121.5],
      [-166, 24, 122],
      [-168, 27, 124.5],
      [-190, 19, 124.5],
    ],
  ],
  [
    [
      [-170, 1, 119],
      [-140, 2, 119],
      [-141, 3, 134],
      [-172, 1, 133],
    ],
    [
      [-167, 16, 122.5],
      [-143, 20, 122],
      [-144, 14, 128],
      [-168, 10, 130],
    ],
  ],
]);
// The fallen courses across the opening: low walls with broken tops, each
// corner at its own height (all above the shoulder's 15, or the frustum
// would fold), each taper its own.
heap('heap_m0', [-136, -62], [-134, -68], [-131, -80], [22, 17, 20, 16], 117, 132, 7);
heap('heap_m1', [-58, 28], [-56, 24], [-44, 18], [20, 28, 24, 17], 117.5, 134, 6);
heap('heap_m2', [32, 98], [34, 94], [36, 78], [23, 17, 18, 16], 116, 130, 8);
heap('heap_m3', [102, 146], [106, 145], [116, 143], [19, 26, 22, 17], 117, 133, 6);
// A rib leaning on the heap against the face, its foot in the heap, and
// one lying on the floor in the skirt. The fallen rib keeps the 3.5 m
// depth the frame had when it fell (#1683 deepened the standing ribs to 8
// and left the ruined state as it was).
solid(ruined, 'rib_r0', rib, beam([62, 1.8, 123], [80, 50, faceZ(50) + 2], RIB_W, 3.5));
solid(ruined, 'rib_r1', rib, beam([-140, 1.2, 146], [-102, 1.2, 147.5], RIB_W, 2.4));

// The skirt: fallen courses on the floor south of the heaps' feet, yawed,
// no top over 15 m and none inside a heap (checked below).
const SKIRT = [
  // [x, z, w, d, h, yaw, a top corner dropped]
  [-262, 146, 8, 5, 4.2, 0.3, 1.1],
  [-205, 145, 10, 4, 3.4, -0.2, 0.8],
  [-170, 144, 8, 5, 2.6, 0.9, 0.6],
  [-120, 140, 16, 6, 4.8, 0.15, 1.4],
  [-75, 141, 9, 7, 3.0, -0.8, 0.7],
  [-30, 141, 12, 5, 6.5, 0.4, 1.6],
  [25, 145, 7, 6, 2.4, 1.1, 0.5],
  [70, 138, 15, 7, 7.5, -0.2, 2.0],
  [106, 143, 9, 5, 3.1, 0.7, 0.9],
  [160, 144, 11, 6, 3.6, -0.6, 0.8],
  [205, 146, 10, 5, 4.9, 0.25, 1.5],
  [240, 146, 8, 4, 2.8, -0.4, 0.6],
  [270, 146, 9, 5, 3.3, 0.2, 0.9],
  [-10, 142, 10, 4, 2.2, 0.0, 0.4],
];
// One top corner of each is dropped (the `i`-th round), so no two read alike.
SKIRT.forEach(([x, z, w, d, h, yaw, drop], i) => {
  const tops = [h / 2, h / 2, h / 2, h / 2];
  tops[i % 4] -= drop;
  solid(
    ruined,
    `skirt_${i}`,
    stone,
    slab([-w / 2, w / 2], [-h / 2, h / 2], [-d / 2, d / 2], tops),
    {
      at: [x, h / 2, z],
      yaw,
    }
  );
});

// Drifts banked into the heaps' feet, their backs 3 m up the slope, and
// round the skirt. They keep the names they had before #1683 took six
// deck drifts out of the intact count ahead of them, so the ruined state
// is the committed one part for part, names included.
siltN = 31;
drift(ruined, [-280, -220], [138, 146], 0, 3.0, 'north');
drift(ruined, [-190, -160], [134, 141], 0, 2.4, 'north');
drift(ruined, [-130, -100], [129, 136], 0, 2.0, 'north');
drift(ruined, [-22, 2], [131, 140], 0, 3.2, 'north');
drift(ruined, [40, 60], [127, 134], 0, 2.0, 'north');
drift(ruined, [126, 144], [130, 137], 0, 2.2, 'north');
drift(ruined, [180, 194], [134, 141], 0, 2.5, 'north');
drift(ruined, [246, 262], [138, 144], 0, 2.0, 'north');
drift(ruined, [-200, -180], [145, 150], 0, 1.2, 'north');
drift(ruined, [30, 48], [142, 150], 0, 1.0, 'north');
drift(ruined, [212, 219], [145, 150], 0, 0.9, 'north');

// The debris that comes down the face: at rest on the floor south of the
// heaps' feet, and each node carries how far above its rest it starts.
const FALLS = [
  // [x, z, w, h, d, yaw, start above rest (m), material]
  [-230, 146, 9, 4.5, 5, 0.3, 190, stone],
  [-150, 146, 7, 5, 5, -0.4, 165, stone],
  [-95, 141, 2.4, 3.5, 14, 0.4, 150, rib],
  [-44, 146, 6, 4, 4, 0.8, 140, stone],
  [10, 140, 8, 5, 6, -0.2, 175, stone],
  [55, 146, 5, 3, 4, 1.2, 125, stone],
  [120, 139, 10, 4.8, 7, 0.1, 160, stone],
  [175, 145, 6, 4, 5, -0.7, 110, stone],
  [225, 146, 7, 5, 4, 0.5, 180, stone],
  [258, 146, 4, 3, 3, -0.3, 95, stone],
  [-270, 146, 5, 3.5, 4, 0.6, 100, stone],
  [90, 141, 12, 5, 8, 0.2, 210, stone],
];
const falls = FALLS.map(([x, z, w, h, d, yaw, start, mat], i) =>
  solid(ruined, `fall_${i}`, mat, localBox(w, h, d), {
    at: [x, h / 2, z],
    yaw,
    userData: { startAboveRestM: start },
  })
);
// No course or fall piece has a corner inside a heap.
ruined.updateMatrixWorld(true);
ruined.traverse((o) => {
  if (!o.isMesh || !/^(skirt|fall)_/.test(o.name)) return;
  const pos = o.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const w = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
    if (insideHeap(w)) throw new Error(`env_ruin_transit_arch: ${o.name} is buried in a heap`);
  }
});

[
  [-240, 55, faceZ(55) + 2],
  [160, 36, 122],
  [10, 26, 123.5],
  [80, 50, faceZ(50) + 3],
].forEach((at, i) => sift(ruined, `sift_r${i}`, at));

// ---------------------------------------------------------------------------
// Measure, check, report, write.
// ---------------------------------------------------------------------------
root.updateMatrixWorld(true);
const worldBox = (o) => new THREE.Box3().setFromObject(o, true);
const eachVertex = (mesh, fn) => {
  const p = mesh.geometry.attributes.position;
  const w = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) fn(w.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld));
};
const count = (state) => {
  const byMat = new Map();
  let total = 0;
  state.traverse((o) => {
    if (!o.isMesh) return;
    const t = o.geometry.attributes.position.count / 3;
    total += t;
    byMat.set(o.material.name, (byMat.get(o.material.name) ?? 0) + t);
  });
  return { total, byMat };
};
const fail = (msg) => {
  throw new Error(`env_ruin_transit_arch: ${msg}`);
};
const meshesOf = (state, keep = () => true) => {
  const list = [];
  state.traverse((o) => o.isMesh && keep(o) && list.push(o));
  return list;
};
/**
 * The parts as an elevation, seen from the south: every triangle laid on
 * the XY plane. The reader it returns gives the least or the greatest
 * height the parts reach over one X (`axis` 0), or the least or greatest X
 * they reach at one height (`axis` 1) — the soffit, the outline and a
 * part's reach read off the triangles that were built, not off the
 * constants that placed them.
 */
function elevation(meshes) {
  const tris = [];
  for (const m of meshes) {
    const pts = [];
    eachVertex(m, (p) => pts.push([p.x, p.y]));
    for (let i = 0; i < pts.length; i += 3) tris.push([pts[i], pts[i + 1], pts[i + 2]]);
  }
  return (at, pick, axis = 0) => {
    const other = 1 - axis;
    let out = pick === Math.min ? Infinity : -Infinity;
    for (const t of tris)
      for (let e = 0; e < 3; e++) {
        const [p, q] = [t[e], t[(e + 1) % 3]];
        if ((p[axis] - at) * (q[axis] - at) > 0) continue;
        if (p[axis] === q[axis]) out = pick(out, p[other], q[other]);
        else
          out = pick(
            out,
            p[other] + ((q[other] - p[other]) * (at - p[axis])) / (q[axis] - p[axis])
          );
      }
    return out;
  };
}

// Materials: four, by name, and the lamp glass on the four lamps alone.
const materials = new Set();
root.traverse((o) => o.isMesh && materials.add(o.material.name));
if (materials.size !== 4) fail(`${materials.size} materials, not four`);
root.traverse((o) => {
  if (o.isMesh && o.material === lampGlass && !/^lamp_\d$/.test(o.name))
    fail(`${o.name} carries civic_lamp`);
});
ruined.traverse(
  (o) => o.isMesh && o.material === lampGlass && fail(`${o.name}: a lamp on the ruin`)
);

// §11 "Tall pointed arch", clause by clause, read off the ring's own buffer.
// The soffit is the ring's lower edge in elevation: read at every X the
// ring has a vertex at, then thinned to its corners, the points that do
// not lie on the line between their neighbours.
const ring = intact.getObjectByName('arch_ring');
const ringAt = elevation([ring]);
const ringXs = new Map();
eachVertex(ring, (p) => Math.abs(p.x) <= HALF_OPENING + 1e-4 && ringXs.set(+p.x.toFixed(3), p.x));
const lower = [...ringXs.values()].sort((a, b) => a - b).map((x) => [x, ringAt(x, Math.min)]);
const intrados = lower.filter(([x, y], i) => {
  if (i === 0 || i === lower.length - 1) return true;
  const [[x0, y0], [x1, y1]] = [lower[i - 1], lower[i + 1]];
  return (
    Math.abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) > 1e-3 * Math.hypot(x1 - x0, y1 - y0)
  );
});
// It springs at X ±185, between +25 and +45, the same on both sides.
const springs = [intrados[0], intrados.at(-1)];
for (const [x, y] of springs) {
  if (Math.abs(Math.abs(x) - HALF_OPENING) > 1e-4) fail(`the soffit springs at X ${x}, not ±185`);
  if (y < 25 || y > 45) fail(`the soffit springs at ${y.toFixed(2)} on X ${x}, outside +25..+45`);
}
if (Math.abs(springs[0][1] - springs[1][1]) > 1e-4) fail('the two springings are not level');
const springY = springs[0][1];
// The point is on X 0, between +265 and +285 and 230 m or more over the springing.
const apexAt = intrados.findIndex(([x]) => Math.abs(x) < 1e-6);
if (apexAt < 0) fail('the ring has no corner on X 0, so no point');
const apex = intrados[apexAt][1];
if (apex < 265 || apex > 285) fail(`the point at ${apex.toFixed(2)}, outside +265..+285`);
const rise = apex - springY;
if (rise < 230) fail(`the point ${rise.toFixed(2)} m over the springing, under 230`);
// Each side rises all the way: every facet from a springing to the point
// climbs, so there is no level run and no dip. It leaves its impost within
// 10° of plumb, and the two sides meet at an angle: the facets at the
// point turn at least 20° where no other corner turns as much as 10° (a
// round crown would turn there as it does everywhere).
const slopeDeg = [];
for (let i = 0; i + 1 < intrados.length; i++) {
  const [[x0, y0], [x1, y1]] = [intrados[i], intrados[i + 1]];
  const climb = i < apexAt ? y1 - y0 : y0 - y1;
  if (climb < 0.5) fail(`the soffit does not rise toward the point between X ${x0} and ${x1}`);
  slopeDeg.push((Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI);
}
const leave = [90 - slopeDeg[0], 90 + slopeDeg.at(-1)];
if (Math.max(...leave) > 10)
  fail(`the soffit leaves an impost ${Math.max(...leave).toFixed(1)}° from plumb, over 10`);
const turns = slopeDeg.slice(1).map((s, i) => slopeDeg[i] - s);
const apexTurn = turns[apexAt - 1];
const haunchTurn = Math.max(...turns.filter((_, i) => i !== apexAt - 1));
if (apexTurn < 20 || haunchTurn > 10)
  fail(
    `the sides turn ${apexTurn.toFixed(1)}° at the point and up to ${haunchTurn.toFixed(1)}° elsewhere`
  );
const apexAngle = 180 - apexTurn;
// Each side is one arc: every corner of it stands at one radius from one
// centre, past the centreline and, since the sides lean, under the
// springing line.
const radii = [Infinity, -Infinity];
intrados.forEach(([x, y], i) => {
  if (i === apexAt) return;
  const r = Math.hypot(x + Math.sign(x) * ARC_C, y - ARC_CY);
  radii[0] = Math.min(radii[0], r);
  radii[1] = Math.max(radii[1], r);
});
const apexR = Math.hypot(ARC_C, apex - ARC_CY);
if (radii[1] - radii[0] > 1e-3 || Math.abs(apexR - radii[0]) > 1e-3)
  fail(`a side is not one arc: its corners stand ${radii[0]} to ${radii[1]} m from its centre`);
const arcAngle = (2 * Math.acos(ARC_C / apexR) * 180) / Math.PI;

// Intact: inside the plan and levels; nothing but a hang under the soffit,
// and the opening 370 m clear from y 0 to the springing. Under y 0 this
// does not look, and what stands inside the opening's line there is
// listed for the report instead: the footing steps 2 and 4 m toward the
// opening (X ±183 under −10, ±181 under −20) and a drift lies on each −10
// ledge, rising to −7.5 and −7.0 at the line. The drawn ground under the
// plan lies between −13.2 and about +27 (§6), −13.2 being the relief's
// lowest and not its level: where the ground is higher than a part that
// part is buried, and where it bottoms out the ledge stands 3.2 m over it
// and the drifts up to 6.2 m. They are round 6's, held below +113, and
// are not moved here.
let clear = Infinity;
let top = -Infinity;
const underOrigin = new Map();
intact.traverse((o) => {
  if (!o.isMesh) return;
  const hung = /^hang_\d$/.test(o.name);
  eachVertex(o, (p) => {
    if (Math.abs(p.x) > 285 + 1e-3 || Math.abs(p.z) > 80 + 1e-3)
      fail(`${o.name} leaves the intact plan at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
    if (p.y < -30 - 1e-3 || p.y > TOP_LIMIT) fail(`${o.name} leaves the levels at y ${p.y}`);
    top = Math.max(top, p.y);
    if (hung) return;
    if (p.y < 0) {
      if (Math.abs(p.x) >= HALF_OPENING - 1e-3) return;
      const seen = underOrigin.get(o) ?? { reach: Infinity, high: -Infinity };
      seen.reach = Math.min(seen.reach, Math.abs(p.x));
      seen.high = Math.max(seen.high, p.y);
      underOrigin.set(o, seen);
      return;
    }
    if (p.y <= springY + 1e-3) clear = Math.min(clear, 2 * Math.abs(p.x));
    else if (Math.abs(p.x) < HALF_OPENING - 1e-3 && p.y < ringAt(p.x, Math.min) - 1e-3)
      fail(`${o.name} stands in the opening at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
  });
});
if (clear < 2 * HALF_OPENING - 1e-3)
  fail(`the opening is ${clear.toFixed(2)} m clear at or below the springing, under 370`);

// The ring is closed: every edge of it is shared by exactly two of its
// triangles, read on its vertices to the millimetre. A T-junction leaves
// edges only one triangle uses, and round 7's first loft had twelve, three
// at each end of a fallen stretch.
const ringEdges = new Map();
{
  const keys = [];
  eachVertex(ring, (p) =>
    keys.push([p.x, p.y, p.z].map((v) => Math.round(v * 1000) + 0).join(','))
  );
  for (let i = 0; i < keys.length; i += 3)
    for (let e = 0; e < 3; e++) {
      const edge = [keys[i + e], keys[i + ((e + 1) % 3)]].sort().join(' | ');
      ringEdges.set(edge, (ringEdges.get(edge) ?? 0) + 1);
    }
}
const looseEdges = [...ringEdges].filter(([, n]) => n !== 2);
if (looseEdges.length)
  fail(
    `arch_ring has ${looseEdges.length} edges that two triangles do not share, the first ${looseEdges[0][0]} (×${looseEdges[0][1]})`
  );

// The top is the ring's, on the centreline, and the outline is the arch's
// own: read every 2.5 m across the masonry, it never falls toward the
// point, under a twentieth of the width stands within 2 m of the top (one
// level deck would be all of it), and the opening's edges stand 100 m and
// more under the point's top. The masonry is what stands: a fallen block
// lying on a tread is not the outline, so the blocks are read apart.
const stoneAt = elevation(meshesOf(intact, (o) => o.material === stone && !blocks.includes(o)));
const outline = [];
for (let x = -285; x <= 285; x += 2.5) outline.push([x, stoneAt(x, Math.max)]);
const crown = stoneAt(0, Math.max);
if (Math.abs(crown - top) > 1e-3 || Math.abs(ringAt(0, Math.max) - top) > 1e-3)
  fail(`the top, ${top.toFixed(2)}, is not the ring's on the centreline (${crown.toFixed(2)})`);
outline.forEach(([x, y], i) => {
  const inner = outline[i + (x < 0 ? 1 : -1)];
  if (x !== 0 && inner[1] < y - 1e-6)
    fail(`the outline falls toward the point between X ${x} and ${inner[0]}`);
});
const level = outline.filter(([, y]) => y >= top - 2).length / outline.length;
const edgeDrop = top - Math.max(stoneAt(-HALF_OPENING, Math.max), stoneAt(HALF_OPENING, Math.max));
if (level > 0.05 || edgeDrop < 100)
  fail(
    `the top reads as a deck: ${(level * 100).toFixed(1)} % of the width within 2 m of it, ` +
      `the opening's edges ${edgeDrop.toFixed(1)} m under it`
  );
const steps = outline
  .filter(
    ([x], i) => x >= 0 && (i + 1 === outline.length || outline[i + 1][1] < outline[i][1] - 10)
  )
  .map(([x, y]) => `${x}:${y.toFixed(1)}`);
// The crown: masonry over the point, its face whole about the centreline.
// The acceptance's L window is 8 m under the top on that face (§11), 6.4 m
// square at L, so the face must run 12 m under the top there, and no
// fallen stretch comes within 20 m of the centreline. A stretch is read by
// its recess's floor: a ring vertex between the two faces and inside the
// ring's section in elevation (the extrados carries a corner at Z 33 at
// every station, on the outline, and is not one). With twelve facets the
// nearest a stretch can end is station 11, 29.1 m out, so this bites only
// on a finer loft; `ringStations` is what refuses a stretch named past it.
const crownThick = top - apex;
let ringFace = -Infinity;
let crownFace = -Infinity;
let ringNorth = Infinity;
let fallenNear = Infinity;
eachVertex(ring, (p) => {
  ringFace = Math.max(ringFace, p.z);
  ringNorth = Math.min(ringNorth, p.z);
});
eachVertex(ring, (p) => {
  if (Math.abs(p.x) < 1e-6 && p.z > ringFace - 1e-6) crownFace = Math.max(crownFace, p.y);
  if (
    p.z > ringNorth + 1e-6 &&
    p.z < ringFace - 1e-6 &&
    p.y < ringAt(p.x, Math.max) - 1e-3 &&
    p.y > ringAt(p.x, Math.min) + 1e-3
  )
    fallenNear = Math.min(fallenNear, Math.abs(p.x));
});
if (crownThick < 12 || Math.abs(crownFace - top) > 1e-3)
  fail(`the crown's face runs ${crownThick.toFixed(2)} m under the top, or is not whole on X 0`);
if (fallenNear < 20)
  fail(
    `the cladding has fallen ${fallenNear.toFixed(1)} m from the centreline, in the crown's face`
  );
const windowL = [0, +(top - 8).toFixed(2), ringFace];
// §11 "Proud piers": the arch's south face at +45, no further south and no
// further north, and every pier face south of it.
if (Math.abs(ringFace - 45) > 1e-6) fail(`the ring's south face at Z ${ringFace}, not +45`);

// What meets a pier is inside it. In each drum's heights the ring runs
// from the drum's inner face to its own extrados, as deep as its two
// faces: that plan must lie inside the drum's core, cut corners included,
// entering through the inner face at least half a metre from each of the
// face's ends (round 6's first bearing stood out of the north cuts). In
// the capital's heights it lies inside the capital. And where the ring is
// not inside a drum, between the opening's line and the drum's face, it
// stands on the impost: the impost's top is the springing, it covers the
// ring's foot there, and it enters drum 0 the same way.
const signedInside = (plan, [x, z]) => {
  let area = 0;
  plan.forEach(([ax, az], i) => {
    const [bx, bz] = plan[(i + 1) % plan.length];
    area += ax * bz - bx * az;
  });
  // The least distance to an edge's line, positive inside a convex plan.
  return Math.min(
    ...plan.map(([ax, az], i) => {
      const [bx, bz] = plan[(i + 1) % plan.length];
      const cross = (bx - ax) * (z - az) - (bz - az) * (x - ax);
      return (Math.sign(area) * cross) / Math.hypot(bx - ax, bz - az);
    })
  );
};
const meets = { e: null, w: null };
for (const [tag, side] of [
  ['e', 1],
  ['w', -1],
]) {
  const reach = (y) => side * ringAt(y, side > 0 ? Math.max : Math.min, 1);
  const into = (label, x1, [z0, z1], d, i) => {
    const core = coreRing(d.x, d.zn, d.back);
    const ends = [-d.zn + CHAMFER, d.back];
    const onFace = Math.min(z0 - ends[0], ends[1] - z1);
    if (onFace < 0.5)
      fail(
        `pier_${tag}: ${label} meets drum ${i}'s inner face ${onFace.toFixed(2)} m from its end, under 0.5`
      );
    const inside = Math.min(signedInside(core, [x1, z0]), signedInside(core, [x1, z1]));
    if (inside < 0.5)
      fail(
        `pier_${tag}: ${label} stands ${inside.toFixed(2)} m inside drum ${i}'s core, under 0.5`
      );
    return Math.min(onFace, inside);
  };
  let margin = Infinity;
  const depth = [];
  DRUMS.forEach((d, i) => {
    if (d.y[1] <= springY) return;
    const x1 = Math.max(reach(Math.max(d.y[0], springY)), reach(d.y[1]));
    depth.push(+(x1 - d.x[0]).toFixed(1));
    margin = Math.min(margin, into('the ring', x1, [ringNorth, ringFace], d, i));
  });
  if (reach(100) > 285 || ringNorth < -75 || ringFace > 75)
    fail(`pier_${tag}: the ring leaves the capital`);
  const b = worldBox(intact.getObjectByName(`impost_${tag}`));
  const [xi0, xi1] = side > 0 ? [b.min.x, b.max.x] : [-b.max.x, -b.min.x];
  if (Math.abs(xi0 - HALF_OPENING) > 1e-6) fail(`impost_${tag}'s face at X ${xi0}, not 185`);
  if (Math.abs(b.max.y - springY) > 1e-4 || b.min.y < DRUMS[0].y[0])
    fail(`impost_${tag} runs ${b.min.y}..${b.max.y}, not up to the springing on drum 0`);
  if (xi1 < DRUMS[0].x[0] + 0.5 || b.min.z > ringNorth || b.max.z < ringFace)
    fail(`impost_${tag} does not carry the ring's foot outside drum 0`);
  margin = Math.min(margin, into('the impost', xi1, [b.min.z, b.max.z], DRUMS[0], 0));
  meets[tag] = { depth, margin, impost: [xi1 - DRUMS[0].x[0], b.min.z, b.max.z] };
}
// An abutment's step stands on what is under it, the capital or the step
// below, inside its plan; its inner end is inside the ring at every height;
// and it stays behind the ring's two faces.
const abutments = { e: [], w: [] };
for (const [tag, side] of [
  ['e', 1],
  ['w', -1],
]) {
  let under = worldBox(intact.getObjectByName(`pier_${tag}_capital`));
  for (let i = 0; intact.getObjectByName(`abut_${tag}_${i}`); i++) {
    const b = worldBox(intact.getObjectByName(`abut_${tag}_${i}`));
    const [xin, xout] = side > 0 ? [b.min.x, b.max.x] : [-b.max.x, -b.min.x];
    const underOut = side > 0 ? under.max.x : -under.min.x;
    if (Math.abs(b.min.y - under.max.y) > 1e-6)
      fail(`abut_${tag}_${i} does not stand on ${under.max.y}`);
    if (xout > underOut || b.min.z < under.min.z || b.max.z > under.max.z)
      fail(`abut_${tag}_${i} overhangs what it stands on`);
    if (b.min.z <= ringNorth || b.max.z >= ringFace)
      fail(`abut_${tag}_${i} is not behind the ring's faces`);
    const [lo, hi] = [ringAt(side * xin, Math.min), ringAt(side * xin, Math.max)];
    if (lo > b.min.y || hi < b.max.y)
      fail(
        `abut_${tag}_${i}'s inner end at X ${xin} is outside the ring (${lo.toFixed(1)}..${hi.toFixed(1)})`
      );
    // How far its top still runs, which a break may have shortened.
    let topOut = -Infinity;
    eachVertex(intact.getObjectByName(`abut_${tag}_${i}`), (p) => {
      if (p.y > b.max.y - 1e-3) topOut = Math.max(topOut, side * p.x);
    });
    const past = topOut - side * ringAt(b.max.y, side > 0 ? Math.max : Math.min, 1);
    const { whole, left, goneSouth: south } = wear[tag][i];
    if (left < 0.75 * whole)
      fail(`abut_${tag}_${i} has lost ${(100 - (100 * left) / whole).toFixed(0)} % of its masonry`);
    abutments[tag].push({
      xout,
      topOut,
      top: b.max.y,
      z: [b.min.z, b.max.z],
      past,
      gone: whole - left,
      share: (100 * (whole - left)) / whole,
      south: (100 * south) / (whole - left),
    });
    under = b;
  }
  if (abutments[tag].length === 0) fail(`no abutment over pier_${tag}`);
}

// What has fallen rests (§11): a block's footing is seated in a level top
// of a capital or a step, at most 10 cm into it at every corner, so none
// floats, none is sunk and none sits on a break; no vertex of it is inside
// the ring's outer line, so none is in the opening; and one on a capital
// lies north of Z 60. A crested drift is held to the same tops: if a break
// took the tread under one, it throws here.
const levelTops = [];
for (const mesh of meshesOf(intact, (o) => /^(abut_[ew]_\d|pier_[ew]_capital)$/.test(o.name))) {
  const pts = [];
  eachVertex(mesh, (p) => pts.push(p.clone()));
  for (let i = 0; i < pts.length; i += 3) {
    const n = pts[i + 1]
      .clone()
      .sub(pts[i])
      .cross(pts[i + 2].clone().sub(pts[i]))
      .normalize();
    if (n.y > 0.9999) levelTops.push([pts[i], pts[i + 1], pts[i + 2], mesh.name]);
  }
}
/** The level top under a point: the highest one no more than half a metre over it. */
function topUnder(p) {
  let best = { y: -Infinity, name: null };
  for (const [a, b, c, name] of levelTops) {
    if (a.y > p.y + 0.5 || a.y <= best.y) continue;
    const edge = (u, v) => (v.x - u.x) * (p.z - u.z) - (v.z - u.z) * (p.x - u.x);
    const [e0, e1, e2] = [edge(a, b), edge(b, c), edge(c, a)];
    if ((e0 >= -1e-6 && e1 >= -1e-6 && e2 >= -1e-6) || (e0 <= 1e-6 && e1 <= 1e-6 && e2 <= 1e-6))
      best = { y: a.y, name };
  }
  return best;
}
/** A part's footing: the corners of its lowest face, in order round their centre. */
function footingOf(mesh) {
  const low = worldBox(mesh).min.y;
  const found = new Map();
  eachVertex(mesh, (p) => {
    if (p.y <= low + 1e-3) found.set(`${p.x.toFixed(3)},${p.z.toFixed(3)}`, p.clone());
  });
  const corners = [...found.values()];
  const centre = corners
    .reduce((c, p) => c.add(p), new THREE.Vector3())
    .divideScalar(corners.length);
  corners.sort(
    (a, b) =>
      Math.atan2(a.z - centre.z, a.x - centre.x) - Math.atan2(b.z - centre.z, b.x - centre.x)
  );
  return { corners, centre };
}
// A footing is read all over, not at its corners alone: a block bridging a
// notch would have every corner on a top and its middle over nothing. So
// the samples are the corners, eight points along each edge, and every
// point of a nine-by-nine grid over the footing that lies inside it.
const seated = (mesh, most) => {
  const { corners } = footingOf(mesh);
  const n = corners.length;
  const inside = (x, z) =>
    corners.every((a, i) => {
      const c = corners[(i + 1) % n];
      return (c.x - a.x) * (z - a.z) - (c.z - a.z) * (x - a.x) >= -1e-9;
    });
  const samples = [];
  corners.forEach((a, i) => {
    for (let k = 0; k < 8; k++) samples.push(a.clone().lerp(corners[(i + 1) % n], k / 8));
  });
  const [xs, zs] = [corners.map((p) => p.x), corners.map((p) => p.z)];
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  for (let i = 1; i < 9; i++)
    for (let j = 1; j < 9; j++) {
      const [x, z] = [x0 + ((x1 - x0) * i) / 9, z0 + ((z1 - z0) * j) / 9];
      if (inside(x, z)) samples.push(new THREE.Vector3(x, corners[0].y, z));
    }
  let on = null;
  for (const p of samples) {
    const under = topUnder(p);
    const sunk = under.y - p.y;
    if (!(sunk >= -1e-3 && sunk <= most))
      fail(
        `${mesh.name} does not rest on a level top at (${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)}): ` +
          `the top under it is at ${under.y}`
      );
    on = under;
  }
  return { ...on, samples: samples.length };
};
const blockRows = blocks.map((mesh) => {
  const b = worldBox(mesh);
  const on = seated(mesh, 0.1);
  eachVertex(mesh, (p) => {
    const outer = Math.abs(ringAt(p.y, p.x > 0 ? Math.max : Math.min, 1));
    if (Math.abs(p.x) < outer + 1e-3)
      fail(
        `${mesh.name} is inside the ring's outer line at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`
      );
  });
  if (/capital/.test(on.name) && b.max.z > 60)
    fail(`${mesh.name} lies on a capital to Z ${b.max.z.toFixed(1)}, south of 60`);
  return (
    `${mesh.name} on ${on.name} at ${on.y} (${on.samples} samples): ` +
    `X ${b.min.x.toFixed(1)}..${b.max.x.toFixed(1)}, ` +
    `Z ${b.min.z.toFixed(1)}..${b.max.z.toFixed(1)}, to ${b.max.y.toFixed(1)}`
  );
});
for (const mesh of crested) seated(mesh, 0.3);

// The wear is on no one bearing (§11: "wear that points one way states a
// current"). Two readings, both off what was built. Of all the masonry
// the six steps have lost, the share that lay south of each step's own
// middle stays between 40 and 60 %: the build stands at 52.7, and the
// window was 35–65 until a review took most of the rebalance back out and
// still passed at 64.5. And no more than five of the blocks
// lean one way, north or south, east or west: a block's lean is its top's
// centre off its footing's, and its long axis is its footing's longest
// edge, given as degrees off east–west.
const worn = [...wear.w, ...wear.e];
const goneAll = worn.reduce((sum, w) => sum + w.whole - w.left, 0);
const goneSouth = worn.reduce((sum, w) => sum + w.goneSouth, 0);
const southShare = (100 * goneSouth) / goneAll;
if (southShare < 40 || southShare > 60)
  fail(
    `${southShare.toFixed(1)} % of the lost masonry lay south of the steps' middles, outside 40–60`
  );
const leans = blocks.map((mesh) => {
  const { corners, centre } = footingOf(mesh);
  const low = corners[0].y;
  const top = new THREE.Vector3();
  let count = 0;
  eachVertex(mesh, (p) => {
    if (p.y <= low + 1e-3) return;
    top.add(p);
    count++;
  });
  top.divideScalar(count);
  const long = corners
    .map((a, i) => corners[(i + 1) % corners.length].clone().sub(a))
    .reduce((a, b) => (b.length() > a.length() ? b : a));
  return {
    name: mesh.name,
    x: top.x - centre.x,
    z: top.z - centre.z,
    axis: (Math.atan2(Math.abs(long.z), Math.abs(long.x)) * 180) / Math.PI,
  };
});
const leaning = {
  south: leans.filter((l) => l.z > 0).length,
  north: leans.filter((l) => l.z < 0).length,
  east: leans.filter((l) => l.x > 0).length,
  west: leans.filter((l) => l.x < 0).length,
};
for (const [way, count] of Object.entries(leaning))
  if (count > 5) fail(`${count} of the ${leans.length} blocks lean ${way}`);

// Below +113 the piers' south faces do not move (§11): every part of the
// piers, the transit line on the capitals, the lamps, the two rail hangs
// and the silt that lies on them is round 6's, by its triangle count and a
// stamp of its vertices to the millimetre in the order they were built.
// And nothing new shows on those faces: no other part has a vertex over a
// pier, under +113, south of the ring's face.
const stampOf = (mesh, limit = Infinity) => {
  let h = 2166136261;
  let n = 0;
  eachVertex(mesh, (p) => {
    if (n++ >= limit) return;
    for (const v of [p.x, p.y, p.z]) h = Math.imul(h ^ (Math.round(v * 1000) | 0), 16777619) >>> 0;
  });
  return h.toString(16).padStart(8, '0');
};
// prettier-ignore
const HELD = {
  pier_e_footing: [36, '5062b6d5'], pier_e_plinth: [12, '69454f45'],
  pier_e_drum_0: [20, '317ba8c5'], pier_e_clad_0: [52, 'fa8b8dd5'],
  pier_e_drum_1: [20, '0c3fd085'], pier_e_clad_1: [32, '7513838d'],
  pier_e_drum_2: [20, 'c89ff175'], pier_e_clad_2: [32, 'ba14c6c5'],
  pier_e_capital: [12, 'c619d635'],
  pier_w_footing: [36, '4c3e5415'], pier_w_plinth: [12, 'd279f505'],
  pier_w_drum_0: [20, '6a2a1435'], pier_w_clad_0: [20, 'cdcba2e5'],
  pier_w_drum_1: [20, '5715f99d'], pier_w_clad_1: [32, '88efc02d'],
  pier_w_drum_2: [20, 'b3588235'], pier_w_clad_2: [32, '6fc0bcd5'],
  pier_w_capital: [12, '70777695'],
  girt_1: [12, 'eadba535'], girt_3: [12, 'e97b3b85'],
  rail_w: [12, 'a0d79f2d'], rail_e: [12, 'f36c9f2d'], rail_torn: [14, '19658366'],
  bracket_0: [12, '77abe6cd'], bracket_1: [12, 'a5cf447d'],
  bracket_2: [12, 'db14806d'], bracket_3: [12, 'ba890ffd'],
  mast_0: [12, 'af6bda35'], mast_1: [12, 'fb871535'], mast_2: [12, '4f6f3535'],
  mast_3: [12, 'f3a0b2b5'], mast_4: [12, '7246e735'], mast_5: [12, '9c7cff75'],
  wire_w: [92, 'c67e8269'], wire_e: [84, '0ad74e01'],
  hang_3: [36, 'aaa361a5'], hang_5: [36, '49106eb5'],
  lamp_0_housing: [24, '791ce8ed'], lamp_0: [12, '917c1ee5'],
  lamp_1_housing: [24, '8edbb5ad'], lamp_1: [12, 'ef982d65'],
  lamp_2_housing: [24, 'b3fce56d'], lamp_2: [12, '3d17ea85'],
  lamp_3_housing: [24, 'b476bf0d'], lamp_3: [12, '42109d65'],
  silt_0: [12, 'ff64e6f9'], silt_1: [12, '41ddd06d'],
  silt_14: [12, 'a5d5d175'], silt_15: [12, 'b3ece091'], silt_16: [12, 'ad4fcbe1'],
  silt_17: [12, '574a58cd'], silt_18: [12, '4528b619'], silt_19: [12, '445d8e49'],
  silt_20: [12, '8a0e4aad'], silt_21: [12, '106ba601'], silt_22: [12, '2335e3d9'],
  silt_23: [12, '37662955'], silt_24: [12, 'ee663569'],
};
for (const [name, [tris, stamp]] of Object.entries(HELD)) {
  const mesh = intact.getObjectByName(name);
  if (!mesh) fail(`${name}, a part held below +113, is gone`);
  const got = [mesh.geometry.attributes.position.count / 3, stampOf(mesh)];
  if (got[0] !== tris || got[1] !== stamp)
    fail(`${name} moved: ${got[0]} triangles, stamp ${got[1]}; round 6 built ${tris}, ${stamp}`);
}
// The pier ribs are round 6's below the capital too. A rib is one part with
// whatever it carries above, and the ring's ribs took the first names, so
// these are held by where they stand: the west pier's five whole, and the
// east pier's six by their drum segments, the first 36 triangles of each.
// prettier-ignore
const HELD_RIBS = {
  '-250': [24, '49db1365'], '-240': [24, '3365a7a5'], '-230': [24, 'dc06b1a5'],
  '-220': [24, '11186565'], '-210': [24, '152de465'],
  207: [36, 'c44bdbb5'], 218: [36, '6deb25b5'], 229: [36, '0279b855'],
  240: [36, '464bb1d5'], 251: [36, 'e311b075'], 262: [36, '8b3f3675'],
};
const pierRibs = new Map();
intact.traverse((o) => {
  if (!o.isMesh || !/^rib_\d+$/.test(o.name)) return;
  const b = worldBox(o);
  const x = Math.round((b.min.x + b.max.x) / 2);
  if (Math.abs(x) > HALF_OPENING) pierRibs.set(String(x), o);
});
if (pierRibs.size !== Object.keys(HELD_RIBS).length) fail(`${pierRibs.size} ribs over the piers`);
for (const [x, [tris, stamp]] of Object.entries(HELD_RIBS)) {
  const mesh = pierRibs.get(x);
  if (!mesh) fail(`the pier rib at X ${x} is gone`);
  if (mesh.geometry.attributes.position.count / 3 < tris || stampOf(mesh, tris * 3) !== stamp)
    fail(`the pier rib at X ${x} (${mesh.name}) moved below the capital`);
}
// A new part over a pier stays behind its faces: inside the drums' cores
// under the capital (the least core face is drum 2's), and north of the
// rail shelf on the capital's top.
let facesClear = Infinity;
intact.traverse((o) => {
  if (!o.isMesh || o.name in HELD || /^rib_\d+$/.test(o.name)) return;
  eachVertex(o, (p) => {
    if (Math.abs(p.x) <= HALF_OPENING + 1e-3 || p.y >= 113) return;
    const face = p.y < 100 ? DRUMS.at(-1).back : RAIL_Z[0];
    if (p.z > face - 1e-6)
      fail(
        `${o.name} shows on a pier's south face at (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z})`
      );
    facesClear = Math.min(facesClear, face - p.z);
  });
});

const hangLow = hangs.map((h) => +worldBox(h).min.y.toFixed(2));
hangs.forEach((h, i) => {
  if (hangLow[i] < 60) fail(`hang_${i} ends at ${hangLow[i]}, under +60`);
  if (h.position.y - hangLow[i] < 20)
    fail(`hang_${i} hangs ${h.position.y - hangLow[i]} m, under 20`);
  if (h.name in HELD) return;
  // A soffit hang: its pivot on the built soffit, inside the ring's depth,
  // and everything under the pivot 3 m clear of the ring beside it.
  const { x, y, z } = h.position;
  if (Math.abs(y - ringAt(x, Math.min)) > 1e-3) fail(`hang_${i}'s pivot is not on the soffit`);
  if (z <= ringNorth || z >= ringFace) fail(`hang_${i}'s pivot is outside the ring's depth`);
  eachVertex(h, (p) => {
    const beside = Math.abs(p.x) + 3;
    if (p.y < y - 1 && (beside >= HALF_OPENING || p.y > ringAt(beside, Math.min)))
      fail(`hang_${i} is within 3 m of the ring at (${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
  });
});
const lampAt = lamps.map((l) => l.position.toArray());
lampAt.forEach(([, y], i) => (y < 20 || y > 40) && fail(`lamp_${i} at ${y}, outside 20–40`));
let lampGap = Infinity;
for (let i = 0; i < lampAt.length; i++)
  for (let j = i + 1; j < lampAt.length; j++)
    lampGap = Math.min(lampGap, v3(lampAt[i]).distanceTo(v3(lampAt[j])));
if (lampGap < 40) fail(`two lamps ${lampGap.toFixed(1)} m apart`);

// §11's other bounds, read off the built parts rather than the constants:
// drum 0's face at 76, each drum above it 5–6 m back from the one below,
// cladding 8–11 m; no rib vertex south of the face around its recess; five
// or six drifts on the ledges.
const southFace = (name) => {
  let z = -Infinity;
  eachVertex(intact.getObjectByName(name), (p) => (z = Math.max(z, p.z)));
  return +z.toFixed(2);
};
const drumFaces = { e: [], w: [] };
for (const tag of ['e', 'w'])
  DRUMS.forEach((d, i) => {
    const face = southFace(`pier_${tag}_clad_${i}`);
    drumFaces[tag].push(face);
    if (Math.abs(face - d.zs) > 1e-6) fail(`pier_${tag}_clad_${i} face at ${face}, not ${d.zs}`);
    if (d.zs - d.back < 8 || d.zs - d.back > 11) fail(`drum ${i} cladding ${d.zs - d.back} m`);
    if (i === 0 && d.zs !== 76) fail(`drum 0 face at ${d.zs}, not 76`);
    if (i > 0) {
      const step = DRUMS[i - 1].zs - d.zs;
      if (step < 5 || step > 6) fail(`drum ${i} steps back ${step} m, not 5–6`);
    }
  });
const capitalFace = southFace('pier_e_capital');
const proud = Math.min(capitalFace, ...drumFaces.e, ...drumFaces.w) - ringFace;
if (proud <= 0) fail(`a pier face ${-proud} m behind the ring's`);
const abutFace = southFace('abut_e_0');
const recessDepths = [RECESS, TIER_RECESS, ...DRUMS.map((d) => d.zs - d.back)];
if (RIB_D > 8 || Math.max(...recessDepths) > 12 || Math.min(...recessDepths) < RIB_OFF + RIB_D)
  fail(
    `ribs ${RIB_D} m deep, ${RIB_OFF} m off the back, in recesses of ${recessDepths.join('/')} m`
  );
// A rib under the capital stands in a drum's recess; one over it and over
// the pier in the abutment's; one over the opening in the ring's.
const faceAround = (x, y) =>
  y <= 100 + 1e-6
    ? DRUMS.find((d) => y >= d.y[0] - 1e-6 && y <= d.y[1] + 1e-6).zs
    : Math.abs(x) > HALF_OPENING
      ? abutFace
      : ringFace;
const ribRows = [];
intact.traverse((o) => {
  if (!o.isMesh || !/^rib_\d+$/.test(o.name)) return;
  eachVertex(o, (p) => {
    if (p.z > faceAround(p.x, p.y) + 1e-6)
      fail(`${o.name} is proud of the face at (${p.x}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`);
  });
  const b = worldBox(o);
  ribRows.push(
    `${o.name} X ${((b.min.x + b.max.x) / 2).toFixed(0)} ${b.min.y.toFixed(1)}..${b.max.y.toFixed(1)}`
  );
});
// §11's five or six are the crested drifts, read where they lie: on an
// abutment's step, over the rail shelves, or on a capital's shoulder at
// y 110.
if (crested.size < 5 || crested.size > 6) fail(`${crested.size} crested drifts, not five or six`);
const crestedOn = { steps: [], shoulders: [] };
for (const o of crested) crestedOn[worldBox(o).min.y >= 113 ? 'steps' : 'shoulders'].push(o.name);
// Every other silt part lies where a text gives silt, read off the built
// parts from the ground to the top, the capitals' tops included (the check
// stopped at +113 until round 8 and never read them). §11's row gives
// recesses and foundations; Block 4b's "along the ledges" gives the two
// ledges off the shoulders that round 6 left silt on. A part that is in
// none of these is banked on an open top and throws:
// - at a foundation: on the ground at y 0 with its plan crossing a
//   plinth's foot or within 0.3 m of it, so banked against the plinth and
//   not laid on the floor anywhere, or on a footing's ledge, the strip of a step's top the next
//   step leaves bare (X 181–183 at −20, 183–185 at −10, each side). Until
//   #2047 it read a base at or under y 0 and nothing else;
// - in the ring's recess, in the abutment's on the east capital, or in a
//   drum's, which is where no cladding's face stands in front of the core;
// - on a rail shelf's top, inside the shelf's X and Z (until #2047 its X
//   alone, so a wedge at the shelf's height in front of it passed), or on a
//   plinth's ledge, which runs round drum 0 outside its two faces.
const capitalTop = worldBox(intact.getObjectByName('pier_e_capital')).max.y;
const plinthTop = worldBox(intact.getObjectByName('pier_e_plinth')).max.y;
const plinthFeet = ['pier_e_plinth', 'pier_w_plinth'].map((name) =>
  worldBox(intact.getObjectByName(name))
);
const railBoxes = ['rail_w', 'rail_e'].map((name) => worldBox(intact.getObjectByName(name)));
/** Whether the part's plan crosses a plinth's foot, or comes within 0.3 m of it from outside. */
function againstPlinth(b) {
  return plinthFeet.some(
    (p) =>
      b.max.x > p.min.x - 0.3 &&
      b.min.x < p.max.x + 0.3 &&
      b.max.z > p.min.z - 0.3 &&
      b.min.z < p.max.z + 0.3 &&
      (b.min.x < p.min.x || b.max.x > p.max.x || b.min.z < p.min.z || b.max.z > p.max.z)
  );
}
/** Whether the part lies on a footing's ledge: on a step's top, inside the bare strip. */
function onFootingLedge(b, base) {
  const [x0, x1] = [Math.abs(b.min.x), Math.abs(b.max.x)].sort((u, v) => u - v);
  return FOOTING_STEPS.slice(0, -1).some(
    (step, i) =>
      Math.abs(base - step.y[1]) <= 0.3 &&
      Math.sign(b.min.x) === Math.sign(b.max.x) &&
      x0 >= step.x - 0.3 &&
      x1 <= FOOTING_STEPS[i + 1].x + 0.3 &&
      b.min.z >= FOOTING_Z[0] - 0.3 &&
      b.max.z <= FOOTING_Z[1] + 0.3
  );
}
/** Whether a cladding face of the pier stands at (x, y), seen from the south. */
function cladAt(tag, x, y) {
  for (const mesh of meshesOf(intact, (o) => o.name.startsWith(`pier_${tag}_clad_`))) {
    const pts = [];
    eachVertex(mesh, (p) => pts.push(p.clone()));
    for (let i = 0; i < pts.length; i += 3) {
      const [a, b, c] = [pts[i], pts[i + 1], pts[i + 2]];
      const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      if (n.z < 0.9) continue;
      const edge = (u, v) => (v.x - u.x) * (y - u.y) - (v.y - u.y) * (x - u.x);
      const [e0, e1, e2] = [edge(a, b), edge(b, c), edge(c, a)];
      if ((e0 >= 0 && e1 >= 0 && e2 >= 0) || (e0 <= 0 && e1 <= 0 && e2 <= 0)) return true;
    }
  }
  return false;
}
function siltPlace(mesh) {
  const b = worldBox(mesh);
  const [x, base] = [(b.min.x + b.max.x) / 2, b.min.y];
  const tag = x > 0 ? 'e' : 'w';
  const on = (y) => Math.abs(base - y) <= 0.3;
  if ((on(0) && againstPlinth(b)) || onFootingLedge(b, base)) return 'at a foundation';
  if (
    base >= 113 &&
    Math.abs(x) < HALF_OPENING &&
    b.min.z >= RING_BACK - 0.3 &&
    b.max.z <= ringFace
  )
    return "in the ring's recess";
  if (
    on(capitalTop) &&
    b.min.x >= TIER_FALLEN.x[0] &&
    b.max.x <= TIER_FALLEN.x[1] &&
    b.min.z >= TIER_BACK - 0.3 &&
    b.max.z <= abutFace
  )
    return "in the abutment's recess";
  if (
    railBoxes.some(
      (r) =>
        on(r.max.y) &&
        b.min.x >= r.min.x &&
        b.max.x <= r.max.x &&
        b.min.z >= r.min.z - 0.3 &&
        b.max.z <= r.max.z + 0.3
    )
  )
    return 'on a rail shelf';
  if (base < 100 && Math.abs(x) > HALF_OPENING) {
    // The plinth's ledge runs round drum 0, outside its two faces.
    if (on(plinthTop) && (b.min.z >= DRUMS[0].zs - 0.3 || b.max.z <= -DRUMS[0].zn + 0.3))
      return "on a plinth's ledge";
    const drum = DRUMS.find((d) => base + 0.5 >= d.y[0] && base + 0.5 <= d.y[1]);
    if (drum && b.min.z >= drum.back - 0.3 && !cladAt(tag, x, base + 0.5))
      return "in a drum's recess";
  }
  return null;
}
const siltLedger = new Map();
intact.traverse((o) => {
  if (!o.isMesh || o.material !== silt || crested.has(o)) return;
  const place = siltPlace(o);
  if (place === null) {
    const b = worldBox(o);
    fail(
      `${o.name} is banked on an open top where no text gives silt, at X ${b.min.x.toFixed(1)}..${b.max.x.toFixed(1)}, ` +
        `y ${b.min.y.toFixed(1)}, Z ${b.min.z.toFixed(1)}..${b.max.z.toFixed(1)}`
    );
  }
  siltLedger.set(place, [...(siltLedger.get(place) ?? []), o.name]);
});

// Ruined: X ±285, Z 115–150, no higher than 60, and 5 south of Z 125.
let heapTop = -Infinity;
let heapZ = [Infinity, -Infinity];
let skirtTop = -Infinity;
const apronFoot = Math.max(...heaps.flatMap(({ points }) => points.map(([, , z]) => z)));
ruined.traverse((o) => {
  if (!o.isMesh) return;
  eachVertex(o, (p) => {
    if (Math.abs(p.x) > 285 + 1e-3) fail(`${o.name} leaves X ±285 at ${p.x.toFixed(1)}`);
    if (p.z < NORTH_LIMIT - 1e-3 || p.z > SOUTH_LIMIT + 1e-3)
      fail(`${o.name} leaves Z 115–150 at ${p.z.toFixed(1)}`);
    if (p.y < -1e-3 || p.y > HEAP_H + 1e-3) fail(`${o.name} at y ${p.y.toFixed(1)}`);
    if (p.z > SKIRT_Z + 1e-3) {
      if (p.y > SKIRT_H + 1e-3)
        fail(`${o.name} is ${p.y.toFixed(1)} m high at Z ${p.z.toFixed(1)}, south of 125`);
      skirtTop = Math.max(skirtTop, p.y);
    } else {
      heapTop = Math.max(heapTop, p.y);
      heapZ = [Math.min(heapZ[0], p.z), Math.max(heapZ[1], p.z)];
    }
  });
});

const ci = count(intact);
const cr = count(ruined);
if (ci.total > MAX_TRIS_STATE) fail(`intact ${ci.total} tris over ${MAX_TRIS_STATE}`);
if (cr.total > MAX_TRIS_STATE) fail(`ruined ${cr.total} tris over ${MAX_TRIS_STATE}`);
const box = worldBox(root);
const { drawn, k } = seabed.stand(root, FOOTPRINT, { drawn: FOOTPRINT });
if (Math.abs(k - 1) > 1e-9) fail(`stand found ×${k}; the plan is not ±285`);

const fmt = (m) => [...m].map(([n, t]) => `${n} ${t}`).join(', ');
console.log(
  `env_ruin_transit_arch: drawn ${drawn.toFixed(3)} across, held at ${FOOTPRINT} m (×${k.toFixed(5)}); ` +
    `box x ${box.min.x.toFixed(1)}..${box.max.x.toFixed(1)} y ${box.min.y.toFixed(1)}..${box.max.y.toFixed(1)} ` +
    `z ${box.min.z.toFixed(1)}..${box.max.z.toFixed(1)}\n` +
    `  intact ${ci.total} tris (${fmt(ci.byMat)})\n  ruined ${cr.total} tris (${fmt(cr.byMat)})`
);
if (process.argv.includes('--report')) {
  console.log(
    `  soffit: springs at ${springs.map(([x, y]) => `${y.toFixed(2)} on X ${x}`).join(' and ')}, ` +
      `the point ${apex.toFixed(2)} on X 0, ${rise.toFixed(2)} m over the springing; ` +
      `the top ${top.toFixed(2)}, ${crownThick.toFixed(2)} m of masonry over the point; ` +
      `the opening ${clear.toFixed(2)} m clear from y 0 to the springing; foundations ${box.min.y.toFixed(1)}`
  );
  console.log(
    `  under y 0, inside the opening's line: ${[...underOrigin]
      .map(
        ([o, { reach, high }]) =>
          `${o.name} to X ±${reach}, ${high.toFixed(1)} at its highest there, its top ${worldBox(o).max.y.toFixed(1)}`
      )
      .join('; ')}`
  );
  console.log(
    `  profile: two arcs of ${radii[0].toFixed(2)} m, centres ${ARC_C.toFixed(2)} m across the centreline ` +
      `and ${(springY - ARC_CY).toFixed(2)} m under the springing line, crossing at ${arcAngle.toFixed(1)}°; ${intrados.length} corners, ` +
      `${apexAt} facets a side; the facets leave the imposts ${leave.map((d) => d.toFixed(2)).join('° and ')}° from plumb, ` +
      `meet at ${apexAngle.toFixed(1)}° at the point and turn at most ${haunchTurn.toFixed(2)}° at any other corner`
  );
  console.log(
    `  intrados: ${intrados.map(([x, y]) => `${x.toFixed(1)}:${y.toFixed(1)}`).join(' ')}`
  );
  console.log(
    `  ring: ${RING_T} m through, the clad band ${BAND}; Z ${ringNorth}..${ringFace}, ` +
      `piers ${proud} m proud at the least; cladding fallen over stations ` +
      `${FALLEN.w.join('–')} west and ${FALLEN.e.join('–')} east, ` +
      `${fallenNear.toFixed(1)} m from the centreline at the nearest; ` +
      `${ringEdges.size} edges, each shared by two triangles; ` +
      `L window (${windowL.join(', ')})`
  );
  console.log(
    `  outline, east half (X:top where it steps down): ${steps.join(' ')}; ` +
      `${(level * 100).toFixed(1)} % of the width within 2 m of the top; ` +
      `the opening's edges ${edgeDrop.toFixed(1)} m under it`
  );
  for (const tag of ['e', 'w']) {
    const m = meets[tag];
    console.log(
      `  pier ${tag}: the ring runs ${m.depth.join(', ')} m into drums 0–2, the impost ${m.impost[0]} m into drum 0 ` +
        `over Z ${m.impost[1]}..${m.impost[2]}; inside the cores and off the inner faces' ends by ${m.margin.toFixed(2)} m at the least`
    );
    console.log(
      `  abutment ${tag}: ${abutments[tag]
        .map(
          (a) =>
            `to X ${a.xout}, its top ${a.top} out to X ${a.topOut.toFixed(1)} ` +
            `(Z ${a.z.join('..')}, ${a.past.toFixed(1)} m past the extrados), ` +
            `${a.gone.toFixed(0)} m³ gone, ${a.share.toFixed(1)} %, ${a.south.toFixed(0)} % of that south of its middle`
        )
        .join('; ')}`
    );
  }
  console.log(
    `  drum faces e ${drumFaces.e.join('/')} w ${drumFaces.w.join('/')}, capital ${capitalFace}, ` +
      `abutment ${abutFace}, ring ${ringFace}; ribs ${RIB_D} m deep, ${RIB_OFF} m off the back, ` +
      `recesses ${recessDepths.join('/')} m (ring, abutment, drums 0–2); ` +
      `crested drifts ${crested.size}: ${crestedOn.steps.length} on the abutments' steps ` +
      `(${crestedOn.steps.join(', ')}), ${crestedOn.shoulders.length} on the capitals' shoulders ` +
      `(${crestedOn.shoulders.join(', ')}); other silt ` +
      `${[...siltLedger].map(([place, names]) => `${place}: ${names.join(', ')}`).join('; ')}; ` +
      `new parts over the piers under +113 at least ${facesClear} m behind the faces`
  );
  console.log(`  fallen blocks ${blockRows.length}: ${blockRows.join('; ')}`);
  console.log(
    `  bearing: ${southShare.toFixed(1)} % of the ${goneAll.toFixed(0)} m³ lost lay south of the steps' middles; ` +
      `blocks leaning ${Object.entries(leaning)
        .map(([way, count]) => `${count} ${way}`)
        .join(', ')}: ` +
      leans
        .map(
          (l) =>
            `${l.name} (${l.x.toFixed(1)}, ${l.z.toFixed(1)}), long axis ${l.axis.toFixed(0)}° off east–west`
        )
        .join('; ')
  );
  console.log(`  ribs: ${ribRows.join(', ')}`);
  lampAt.forEach(([x, y, z], i) =>
    console.log(`  lamp_${i}: x ${x} y ${y} z ${z.toFixed(2)} (glass ${GLASS.join('×')})`)
  );
  console.log(`  lamps: nearest pair ${lampGap.toFixed(1)} m`);
  HANGS.forEach(([name, pivot, L], i) =>
    console.log(
      `  ${name}: pivot (${pivot.map((v) => +v.toFixed(1)).join(', ')}), cable ${L} m, lowest ${hangLow[i]}`
    )
  );
  console.log(
    `  ruined heap: top ${heapTop.toFixed(1)} over Z ${heapZ[0].toFixed(1)}..${heapZ[1].toFixed(1)}; ` +
      `aprons' feet to Z ${apronFoot.toFixed(1)}; skirt top ${skirtTop.toFixed(2)} south of Z 125 (cap ${SKIRT_H})`
  );
  falls.forEach((f, i) => {
    const b = worldBox(f);
    console.log(
      `  fall_${i}: rest (${f.position.x}, ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)}, ${f.position.z}), ` +
        `yaw ${f.rotation.y}, starts ${f.userData.startAboveRestM} m above rest`
    );
  });
}
await exportGlb(root, 'env-ruin-transit-arch.glb');
