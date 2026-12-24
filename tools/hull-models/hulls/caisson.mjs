/**
 * The Caisson — the Consortium's line hull, 90 m (docs/units.md, "The line
 * hulls, and the anchor"; UNIT — Caisson in docs/asset-prompts-3d.md, read
 * with the Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The line hull that cannot hide and has stopped trying, 90 m — a Corvette
 * with a third more plate, a slower drive, and a plant that runs at one
 * volume whether or not it is moving … One riveted pressure cylinder, the
 * Corvette's hull a size up, about a sixth as broad as it is long, closed
 * aft by a stern cone with four stern fins and one open six-bladed screw
 * abaft it, no ring round the blades; its ring frames stand bare along the
 * after two thirds, unclad and never replated. Bolted round the forward
 * third, the caisson: one box of heavier riveted plate, its chines chamfered,
 * patchworked older-under-newer, standing at least 4 m clear of the
 * pressure hull on each flank, the cylinder's back standing through its
 * crown, a blunt plough bow drawn in to a flat plate face over half its
 * beam wide with a stem plate down its middle, its after face a square
 * shoulder under a bolted flange — so the plan is a bolt, a square head a
 * third of the length on a round shank, and the head is the third more
 * plate. The Corvette's two torpedo tubes let into the plough face, one
 * each side of the stem plate, with hinged muzzle doors. On the cylinder's
 * crown abaft the shoulder the plant: a riveted machinery casing narrower
 * than the hull, two stacks abreast on it, and a raked hood of exhaust
 * louvres down each side that have no shutters, because there is nothing
 * aboard to throttle; a short sail abaft the casing with a plane a side;
 * ballast tanks under the turn of the hull inside its plan."
 *
 * Built, not ported (#2030, off #2023; first built in #787 and rebuilt to
 * the same block in #1956). Until then this file drew a box hull under a
 * second box bolted over its forward two thirds, with a pressure cylinder
 * for a plant on the box's flat back, a bridge citadel abaft it and the
 * drive in two drums on a bare deck: a weather deck with a house on it,
 * which the law's first rule reads as a surface ship. It is one pressure
 * cylinder with the caisson round its forward third by the owner's answer
 * of 10 December 2026, which chose the plan: a 14 m cylinder, the caisson
 * 4.5 m off its skin. The nouns are the old file's where they survive,
 * every number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY"
 * lists them. Metre-true at 90 m along +X with no root scale, the hull
 * axis at y = 0: the stem plate's face is the bow at +45 and the screw
 * hub's after face the stern at −45, 23.5 m across the caisson's flange,
 * and 23.1 m from the lower rudder's foot to the stacks' throats. 186
 * parts, 3,740 triangles, seven materials: `hull_black`, `oxide_rust`,
 * `iron_grey`, `hazard_amber`, `amber_flood`, `amber_vent` and
 * `amber_lamp`. No accent is named: the hull, the caisson, the plant, the
 * fins and the tanks are drawn to both sides, port at −z (#642). What
 * differs side to side is inside the outline: the plates on the caisson's
 * flanks, the patch and the stencil on its foredeck, and the patches on
 * the shell.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the armour, `caisson` (`caissonBox`). Measured off the model:
 *
 * - The box's flank is 11.5 m off the keel from x = +15.2, inside its
 *   flange, to x = +40, where the plough's chamfer begins. The flange's
 *   after face is at x = +15, the forward third's station, so the head's
 *   straight run is 25 m. The skin is 7 m off the keel, so the flank stands
 *   4.5 m off it.
 * - Abaft the shoulder the frames stand bare, 7.25 m off the keel, and the
 *   4 m is read off them (#2101): 4.25 m. The script refuses a build under
 *   4 m off the frames.
 * - The flange, `caisson_shoulder`, is a quarter of a metre proud of the
 *   box all round, 11.75 m off the keel, and sets the file's beam. The
 *   flank's plates, its strake and its bolt heads stand to 11.7 m.
 * - Nothing on the shank reaches the caisson's flank. The ballast tanks
 *   are inside the hull's plan, and the stern planes reach 9 m off the
 *   keel, 2 m outboard of the skin, 51 m abaft the shoulder.
 *
 * WHAT THE STEP SHOWS, as `node docs/screenshots/issue-2030/caisson-step.mjs`
 * read the baked map on 10 December 2026. It resamples the map's alpha by
 * area to a chart scale at 64 pixel phases, as `derrick-window.mjs` and
 * `bulwark-water.mjs` do, and counts on each flank the pixel rows that are
 * plate beside the caisson and water beside the shank:
 *
 * - **On the baked map, 4 px a metre:** the caisson reads 11.75 m off the
 *   keel over 24 m of its run, the quarter-metre cell the flange fills and
 *   the strake stands in, and 11.5 m over the metre between them; the
 *   shank reads 7 m, and 7.25 m at a frame. The step is 4.5 to 4.75 m a
 *   side.
 * - **At the chart's floor, 0.52 px a metre:** 4.5 m is 2.3 pixels. Each
 *   flank holds two such rows at every pixel phase and three at the best,
 *   and one of them is clear water beside the shank, so the head reads
 *   there as wider than the shank and not as a thickening of it.
 * - **The step shows from 0.22 px a metre**, a row a side at every phase;
 *   a row of clear water beside the shank from 0.32, and two rows a side
 *   from 0.43. Under 0.22 a flank cannot count on one.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`pressureHull`): a black fourteen-plate drum 14 m in beam, 0.156 of
 *   the length, a corner on each beam and a plate 3.1 m wide on its crown,
 *   6.8 m over the axis, from x = −35 to +36. A dished head in oxide plate,
 *   3.5 m long, closes it inside the caisson; a stern cone in the same
 *   plate, 7 m long, draws it in to a face 4 m across at −42. Nine oxide
 *   frames 0.7 m wide stand 0.25 m proud: the first at x = +14.75, a
 *   collar a tenth of a metre into the flange's after face and a tenth
 *   short of the box's, and eight at a 6 m pitch from +11.5 to −30.5,
 *   every second station of the caisson's bolt rank carried aft.
 * - **The caisson**, `caisson` and what is bolted to it (`caissonBox`): a
 *   black box 23 m across its flanks and 9 m deep, 4.5 m above and below
 *   the axis, its rim chamfered 0.6 m; the bow drawn in over 4 m to a
 *   plough face 13 m across at x = +44, 0.57 of the beam. The cylinder runs
 *   through it: its crown stands 2.3 m over the box's top, 10.3 m wide
 *   where it comes through, and its bow head's slope comes down through
 *   the foredeck at about x = +38.5. Two courses lie on the box's back,
 *   an older in oxide 0.5 m thick over the whole of it, 0.4 m inside the
 *   top face's edge, and a newer in grey 0.4 m thick from x = +16.8 to
 *   +33 and 8.25 m off the keel, so the older shows round and ahead of it.
 *   `caisson_shoulder`, the flange, is 1.2 m thick in oxide across the
 *   after end, from x = +15 to +16.2, with eight grey bolt heads on each
 *   wing. The box's own after face is at x = +15.2, 0.2 m inside it, so
 *   the head's after face is the flange's alone, in oxide from every
 *   camera; the script refuses the two within a tenth of a metre of flush.
 *   Eight more bolt heads stand down each flank at a 3 m pitch, x = +17.5
 *   to +38.5.
 * - **The plough**: `plough_plate`, a grey stem plate down the middle of
 *   the face, 3.2 m across at its root and 2 m at its face, 9.6 m tall,
 *   standing 1 m proud to x = +45, the bow. `plough_band`, a hazard band
 *   12 m by 1.2 m, lies across the older course behind it, and `bow_lamp`
 *   between the band and the hull's head. The two tubes (`bowTubes`) are
 *   let into the face 3.7 m either side of the keel on the hull's axis: a
 *   flange 3.8 m across, a door shut on it, a hinge up its outboard edge
 *   5.4 m off the keel. A door's face is at x = +44.8, 0.2 m short of the
 *   stem's. Built loaded (docs/models-plan.md §3.5).
 * - **The plant** (`machineryCasing`): `machinery_casing`, a black box 22 m
 *   by 6 m from x = −11 to +11, its foot let into the shell at 5.8 m over
 *   the axis, under `casing_roof`, a grey plate half a metre proud whose
 *   top is 9.9 m over the axis, 3.1 m over the crown. A raked hood a side:
 *   a black well 17.2 m long leaning from under the eave down to a foot on
 *   the hull's shoulder, 6.2 m off the keel, and six blades 17 m long
 *   stepped down it, each 0.9 m wide and 0.25 m thick, canted 35°, 0.7 m
 *   under and 0.4 m outboard of the one above, its ends a tenth of a metre
 *   inside the well's. The lowest blade's outboard edge is
 *   5.9 m off the keel, inside the flank. Three frames run on under each
 *   hood; the script refuses a blade under 0.1 m over one. `stack_s` and
 *   `_p` stand abreast on the roof at x = +6, 1.7 m either side of the
 *   keel, 2.6 m across at the foot and 4.4 m tall, a hazard band round
 *   each and a lit throat collar at the mouth, 14.6 m over the axis.
 * - **The sail** (`sail`): 9 m long and 3.5 m wide from x = −23 to −14,
 *   3 m abaft the casing, its grey wall 5 m from a foot let 0.4 m into the
 *   crown, its two fore corners chamfered 1.1 m, under a black cap flush
 *   with the wall whose top is 11.8 m over the axis; a plane a side and
 *   `crew_hatch` on the cap. `stencil_sail`, the asset number, is a hazard
 *   stripe 1.6 m long across both walls at the sail's after end, a metre
 *   abaft the planes and 1.1 m under the ports' feet.
 * - **The ballast tanks** (`keelTanks`): `ballast_s` and `_p`, a grey
 *   six-plate drum 3 m across and 36 m long under each bilge, from x = −27
 *   to +9, an oxide cap 2 m long on each end. Each is seated 0.5 m into
 *   the bilge plate with its outboard edge 6.2 m off the keel, inside the
 *   flank, so it does not show from above. The six frames from x = +5.5 to
 *   −24.5 run through each drum's inboard side, 0.6 to 0.8 m past its
 *   inboard corner: a tank is mounted on the frames it lies across. Its
 *   caps are clear of the rest, the forward one ending 0.25 m short of the
 *   frame at +11.5 and the after one 1.25 m ahead of the frame at −30.5.
 *   The script refuses a tank that reaches the flank and a cap within
 *   0.2 m of a frame.
 * - **The stern** (`sternFins`, `shroudedScrew` with no shroud): four grey
 *   fins 0.5 m thick and 5.5 m long from x = −41.5 to −36, their roots in
 *   the cone. The rudders reach from 1.6 m to 8.5 m above and below the
 *   axis and the planes to 9 m off the keel. Abaft the cone's face, the
 *   screw: `prop_hub`, 3.5 m long, from the stern to half a metre inside
 *   the cone's face, and three plates through it at x = −43.5 a sixth of
 *   a turn apart, each a diameter 7 m long, so the eye counts six blades,
 *   1.7 m abaft the fins' after edges. No ring.
 * - **The patchwork**: on each flank of the caisson two plates beside each
 *   other under the bolt rank, older and newer, no two alike port and
 *   starboard, over a strake of older plate 22.8 m long; a newer patch on
 *   the older course to port of the foredeck and the asset number,
 *   `stencil_bow`, to starboard; five rivets down each edge of the newer
 *   course. On the hull's back inside the caisson, two patches, three
 *   seams, a plate on each shoulder and `fore_hatch`. On the shank, four
 *   patches on the plates two round from the crown's, four small plates
 *   on the shoulders', a patch, two seams and `after_hatch` on the crown's
 *   plate, and eight rivets a side three round, each 3 m abaft a frame.
 *   On the casing's roof, five rivets down each edge and
 *   `casing_hatch`. No plate lies across a frame, and nothing older lies
 *   on anything newer.
 *
 * LIGHT (gate 3, the bake's SIG 64 from tools/hull-maps/models.mjs). One
 * band at every posture, so everything the block lights is lit and nothing
 * wears the lamp family's unlit finish (docs/models-plan.md §3.2 rules 1
 * and 2); the muzzle doors' flood is a launch transient and not a lamp
 * (rule 3), so the doors are plain cladding. Thirty-one lamps, as the
 * export's audit counts them from above:
 *
 * - `louvre_s0..5` and `_p0..5`, in the flood finish: 85.0 m², eight
 *   blades at 8.5 m² and four at 4.25, the same blades on each side. A
 *   blade shows the 0.4 m it stands past the one above, which is one or
 *   two of the audit's quarter-metre cells. "The brightest thing on the
 *   hull" by area as by finish.
 * - `flood_strip_s` and `_p`, 17 m by 0.75 m on the older course from
 *   x = +17 to +34, a quarter of a metre outboard of the newer: 12.75 m²
 *   each. `flood_lamp_s0..3` and `_p0..3`, four housings a side outboard
 *   of the strip, let 0.1 m into the course: 1.13 m² each.
 * - `flood_strip_as` and `_ap`, on each wing of the flange's crown from
 *   5.75 m to 11.25 m off the keel, outboard of the hull: 2.75 m² each.
 * - `stack_throat_s` and `_p`, in the vent finish: 3.75 m² each.
 * - `sail_port_s0`, `_s1`, `_p0` and `_p1`, boxed 0.5 m out of the sail's
 *   walls under the cap, on the walls' straight run: 0.75 m² each.
 * - `bow_lamp`, the navigation mark the band table's floor row licenses at
 *   every band: 3.75 m².
 *
 * 139.3 m² facing up, no lamp hidden and none floating. The flood strips,
 * the housings and the sail ports have every plan edge on a quarter metre,
 * a pixel edge of the bake's 4 px a metre, and the flange's strips their
 * edges across the beam. The louvre blades do not, at z 5.06 to 5.94 on
 * the lowest and 0.4 m inboard for each blade above it, nor the stacks'
 * six-sided throats. The bake read raw E 88.92 and calibrated it to 43.55
 * against a target of 43.51, a gain of ×0.488. There is no second
 * band to scale to: 64 idle and 64 cruise is one state, so `applyLiveGlow`
 * leaves these lamps where they are at rest and under way alike. The +25
 * of a launch still scales them.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs caisson` read the baked
 * map on 10 December 2026: mirror 1.00; fill 0.71; no waist; no forked
 * reach; no limb; its nearest plan a Consortium hull, and no Consortium
 * kind over 0.85. The owner's mock read fill 0.72; the built plan is
 * 23.5 m across its flange where the mock drew 23, and its plough face
 * stands a metre abaft the bow, behind the stem plate. The figures against
 * other hulls are not quoted here: they move when those hulls are redrawn
 * (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The hull, its head, its cone
 * and its frames are fourteen; the bolts, the tubes with their flanges,
 * doors and hinges, the stacks with their bands and throats, the tanks and
 * their caps, the hatches and their wheels and the screw's hub are six.
 * PANELS: the median unlit part reads 1.1 m from above, over 111 parts.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The box is 9 m deep on a 13.6 m hull, and the hull shows through
 *   it.** The block gives "bolted round" and the plan. A box as deep as
 *   the hull would bury it, and its back would be a deck 23 m wide. Here
 *   the cylinder's crown stands through the box's top and its keel through
 *   the skirt, so from the conn camera the caisson reads as a jacket on a
 *   hull that runs on through it, and nothing stands on its crown but its
 *   own plate, its floods and the bow's marks.
 * - **The stem plate is the bow.** A door let into a face stands proud of
 *   it, so something has to stand ahead of the doors or a door is the bow.
 *   The old file's plough plate does: `plough_plate`, the name kept. The
 *   block's "a stem plate down its middle" is this.
 * - **The flange is the shoulder, and a frame is the collar.** One oxide
 *   plate across the after end, as the old file had it, with the hull
 *   through it and the first ring frame let a tenth of a metre into its
 *   after face. The box ends 0.2 m inside the plate, so the shoulder's
 *   face is one plate in one finish. No stays: the block puts nothing but
 *   frames outboard on the shank.
 * - **The frames are 6 m apart**, every second station of the caisson's
 *   3 m bolt rank, so the rank that is bolts forward is frames aft.
 * - **The plant is the Derrick's casing with a hood a side**
 *   (`machineryCasing`), in the flood finish and with no roof gratings:
 *   the block lights the louvres and the stacks' throats. A louvre laid
 *   flat wants a deck or a plenum to lie on, and a round crown has
 *   neither; the hood leans from the casing's wall to the hull's shoulder
 *   and shows each blade's step to the chart.
 * - **Six blades, and the casing 3.1 m over the crown.** The hood's foot
 *   has to land on the shoulder plate, inboard of its outboard corner, and
 *   its lowest blade has to clear the frames that run under it. Eight
 *   blades put the lowest one through three frames.
 * - **The stacks stand on the casing's forward end**, abreast, and the
 *   sail abaft the casing, as the old file's citadel stood abaft its
 *   plant.
 * - **The screw is 7 m across**, its six blades three plates through the
 *   hub, wider than the cone's face and turning clear abaft the fins: "a
 *   slower drive" drawn as a bigger screw. Its hub bears on the cone;
 *   nothing else carries it.
 * - **The tanks hang on the frames.** Six frames run through each drum; a
 *   frame cut away under a tank would be a shape the block does not ask
 *   for, and the #2030 review read the six as the tank's mount.
 * - **The planes reach 2 m outboard of the flank**, as the owner's mock
 *   drew them, so they show from above; they are inside the caisson's
 *   beam and do not widen the plan's rectangle.
 * - **The tanks lie under the bilge**, where a tank's whole width is
 *   inside the hull's beam.
 * - **The floods are a strip and four housings a side, and a strip on each
 *   wing of the flange.** "Across its shoulder" is two strips, since the
 *   hull stands through the middle of the flange and a strip under it
 *   would be a lamp the chart cannot see. Each lamp lies wholly on the
 *   straight run of what carries it; the script refuses one that does not.
 * - **Value.** The shell and the box are black, the oldest plate; oxide is
 *   the head, the cone, the frames, the flange and the older course; grey,
 *   the newest, is the newer course, the stem plate, the doors, the
 *   casing's roof, the sail, the fins and the tanks. From above the head
 *   reads in grey and oxide round a black back, and the shank in black
 *   under a grey roof.
 * - **Three hatches, a bow lamp and two stencils.** The block gives no way
 *   into the hull. `fore_hatch` and `after_hatch` are on the cylinder's
 *   crown, not on the caisson's plate, which covers nothing a crew enters;
 *   `crew_hatch` is on the sail's cap and `casing_hatch` on the plant's
 *   roof. The stencils are paint, the navy's asset number (Block 2), and
 *   neither is lit.
 * - **No stern vents, no running lights, no citadel.** The block names
 *   none.
 * - **Not carried:** the old file's box hull and its deck, the plant
 *   cylinder with its plena and ducts, the bridge citadel, the ballast
 *   blisters under the skirt, the drive drums, their legs and the two prop
 *   tunnels, the shoulder stays and the box frames.
 *
 * Every part comes from `factions/bathyarch.mjs`. `caissonBox` and
 * `bowTubes` were written for this hull there in #787 and are kept;
 * `caissonBox` takes the flank's outline since #2030 and draws the top
 * face in by the chamfer (`insetPlan`). `plantDucts`, `ringFrames`,
 * `driveDrums` and `shoulderStays`, which this file was the last caller
 * of, went with the redraw, with `floodStrips`' `after` and the `straps`
 * of `ballastBlisters`, a builder that itself went when the Broadside was
 * redrawn later in #2030; `machineryCasing` takes no gratings where a
 * script hands it none. Coordinate tables below are laid out as tables on
 * purpose; `tools/**\/*.mjs` is outside the repo's Prettier scope
 * (package.json) precisely so they can be.
 */
import { THREE, add, box, bothSides, seat, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

/** The design length (UNIT_STATS.hullLengthM). Drawn at it: the stem plate's face at +45, the screw hub's after face at −45. */
const L = 90;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const flood = bathyarch.ink.amberFlood();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_caisson';

// One riveted pressure cylinder, the Corvette's kind a size up: a
// fourteen-plate drum 14 m in beam from the stern cone's root to a dished
// head inside the caisson, where only its crown shows. The caisson's after
// face is the forward third's station; its bolts are at a 3 m pitch and the
// frames stand at every second station of the same rank carried aft, bare
// from the shoulder to the cone. The first frame is the collar the hull
// leaves the flange through, a tenth of a metre into its after face.
const R = 7;
const SHOULDER = BOW - L / 3;
const PITCH = 3;
const BOLTS = { count: 8, fore: SHOULDER + 1 + 8 * PITCH };
const CONE = { length: 7, tip: 2 };
const HEAD = { length: 3.5, tip: 4.4 };
const HULL = { from: -35, to: 36 };
const RANK = Array.from({ length: 8 }, (_, i) => SHOULDER + 2.5 - (i + 1) * 2 * PITCH);
const FRAME = { x: [SHOULDER - 0.25, ...RANK], w: 0.7, proud: 0.25 };
const hull = bathyarch.pressureHull(root, { hull: black, head: rust, frame: rust }, {
  r: R,
  ...HULL,
  bow: HEAD,
  stern: CONE,
  frames: FRAME,
  cut,
});
const CROWN = hull.crown;
const DEG = 360 / hull.n;
/** The skin's height over the axis at `z` off the keel, on the parallel body. */
const skin = (z) => seat(root, 'pressure_hull', [0, 0, z], { drop: true }).at[1];

// THE CAISSON (the header): one box of heavier plate bolted round the
// forward third, 23 m across its flanks and 9 m deep, its rim chamfered
// 0.6 m, the bow drawn in over 4 m to a plough face 13 m wide. Two plate
// courses on its back, the older over the whole crown and the newer over
// the after part of it; the flange it ends in, a quarter of a metre proud
// of the box all round, with eight bolt heads on each wing of its after
// face; the stem plate down the middle of the plough face, which is the
// bow, with the hazard band across the crown behind it; and eight bolt
// heads a side down the flank.
const WIDE = 11.5;
const NOSE = 6.5;
const FACE = BOW - 1;
const TAPER = FACE - 4;
const RIM = 0.6;
const TOP = 4.5;
const SKIRT = -4.5;
// The flange's after face is the shoulder, and the box's own after face is
// `FLANGE.back` inside it: flush, the two faces were one plane in two
// finishes, 179 m² of it, and which showed was the camera's choice (#2030
// review).
const FLANGE = { t: 1.2, proud: 0.25, back: 0.2 };
const OLDER = TOP + 0.5;
const NEWER = OLDER + 0.4;
const FLANK = [
  [FACE, NOSE], [TAPER, WIDE], [SHOULDER, WIDE],
  [SHOULDER, -WIDE], [TAPER, -WIDE], [FACE, -NOSE],
];
const SLAB = FLANK.map(([x, z]) => [Math.max(x, SHOULDER + FLANGE.back), z]);
const COURSE = { inset: 0.4, newer: { x: [SHOULDER + 1.8, 33], half: 8.25 } };
const older = bathyarch.insetPlan(FLANK, RIM + COURSE.inset).map(([x, z]) => [Math.max(x, SHOULDER + FLANGE.t), z]);
const BAND = { x: 42.3, size: [1.2, 0.5, 12] };
const jacket = bathyarch.caissonBox(root, { black, grey, rust, amber }, {
  slab: { flank: SLAB, depth: TOP - SKIRT - 2 * RIM, bevel: RIM, y: (TOP + SKIRT) / 2 },
  courses: [
    { outline: older, depth: OLDER - TOP, y: (OLDER + TOP) / 2, mat: 'rust' },
    {
      outline: [
        [COURSE.newer.x[1], COURSE.newer.half], [COURSE.newer.x[0], COURSE.newer.half],
        [COURSE.newer.x[0], -COURSE.newer.half], [COURSE.newer.x[1], -COURSE.newer.half],
      ],
      depth: NEWER - OLDER, y: (NEWER + OLDER) / 2,
    },
  ],
  shoulder: {
    at: [SHOULDER + FLANGE.t / 2, (TOP + SKIRT) / 2, 0],
    size: [FLANGE.t, TOP - SKIRT + 2 * FLANGE.proud, 2 * (WIDE + FLANGE.proud)],
    bolts: {
      r: 0.35, h: 0.5, x: SHOULDER - 0.15,
      at: [[3, 8.6], [3, 10.4], [1, 8.6], [1, 10.4], [-1, 8.6], [-1, 10.4], [-3, 8.6], [-3, 10.4]],
    },
  },
  plough: { outline: [[BOW, 1.0], [FACE - 0.2, 1.6], [FACE - 0.2, -1.6], [BOW, -1.0]], depth: TOP - SKIRT + 0.6, y: (TOP + SKIRT) / 2 },
  band: { at: [BAND.x, OLDER + BAND.size[1] / 2, 0], size: BAND.size },
  bolts: { from: SHOULDER + 1, to: BOLTS.fore, count: BOLTS.count, r: 0.35, h: 0.6, y: 3.3, z: WIDE - 0.1 },
  cut,
});
/** A plan outline's half-beam at station `x`, on its starboard edge. */
const halfAt = (outline, x) => {
  for (let i = 0; i < outline.length; i++) {
    const [ax, az] = outline[i];
    const [bx, bz] = outline[(i + 1) % outline.length];
    if (az < 0 || bz < 0 || ax === bx) continue;
    if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx)) return az + ((bz - az) * (x - ax)) / (bx - ax);
  }
  throw new Error(`caisson: no edge of the outline at x ${x}`);
};
/** Where an outline's parallel run ends forward: its foremost corner at its full half-beam. */
const runEnd = (outline) => {
  const half = Math.max(...outline.map(([, z]) => z));
  return Math.max(...outline.filter(([, z]) => Math.abs(z - half) < 1e-9).map(([x]) => x));
};
// The shoulder, read off the built parts: the flange's after face a tenth
// of a metre or more abaft the box's, and the collar's forward face between
// the two and on neither, so no two of the three are one plane.
const ends = (name) => new THREE.Box3().setFromObject(root.getObjectByName(name));
const AFT = { flange: ends('caisson_shoulder').min.x, box: ends('caisson').min.x, collar: ends('pressure_hull_frame_0').max.x };
if (AFT.box - AFT.flange < 0.1)
  throw new Error(`caisson: the flange's after face stands ${AFT.box - AFT.flange} m abaft the box's, and flush is one plane in two finishes`);
if (AFT.collar - AFT.flange < 0.05 || AFT.box - AFT.collar < 0.05)
  throw new Error("caisson: the collar's forward face is not between the flange's after face and the box's");
// The law's 4 m, off the frames that stand bare abaft the shoulder (#2101).
const CLEAR = WIDE - (R + FRAME.proud);
if (CLEAR < 4) throw new Error(`caisson: the caisson's flank stands ${CLEAR} m clear of the frames`);
if (Math.abs(BOLTS.fore - 0.5 * PITCH + 0.35 - TAPER) > 1.2 || BOLTS.fore - 0.5 * PITCH + 0.35 > TAPER)
  throw new Error("caisson: the flank's foremost bolt is not on its straight run");
if (BAND.x + BAND.size[0] / 2 > Math.max(...older.map(([x]) => x)) || BAND.size[2] / 2 > halfAt(older, BAND.x + BAND.size[0] / 2))
  throw new Error('caisson: the hazard band overhangs the course it lies on');
if (BAND.x - BAND.size[0] / 2 < HULL.to + HEAD.length) throw new Error("caisson: the hazard band lies over the hull's bow head");

// "The Corvette's two torpedo tubes let into the plough face": a socket sunk
// 1.2 m behind the face, a flange on it, the door shut, and the hinge up
// the door's outboard edge, all on the face's flat and 0.2 m short of the
// stem plate's own face.
const TUBE = { z: 3.7, r: 1.9, hinge: { r: 0.3, h: 3.6, out: 1.7 }, flange: 0.35, door: 0.45 };
if (TUBE.z + TUBE.hinge.out + TUBE.hinge.r > NOSE || TUBE.r > TOP - RIM || TUBE.z - TUBE.r < 1.6)
  throw new Error("caisson: a tube's flange or hinge is off the plough face's flat");
if (FACE + TUBE.flange + TUBE.door >= BOW) throw new Error('caisson: a muzzle door stands ahead of the stem plate');
bathyarch.bowTubes(root, { black, grey, rust }, {
  x: FACE, y: 0, z: TUBE.z,
  socket: { r: TUBE.r, depth: 1.2 },
  flange: { r: TUBE.r, width: TUBE.flange },
  door: { r: TUBE.r - 0.25, h: TUBE.door },
  hinge: TUBE.hinge,
  cut,
});

// "On the crown abaft the shoulder the plant": a casing 6 m across, its
// foot let into the shell, under a roof half a metre proud; a raked hood a
// side from under the eave down to the hull's shoulder, six blades
// stepped down it with no shutters; and the two stacks abreast on the
// roof's forward end.
const PLANT = { x: 0, length: 22, beam: 6, height: 3.7, foot: 5.8 };
const HOOD = { count: 6, pitch: 0.7, step: 0.4, tilt: 0.611, blade: [0.25, 0.9], length: 17, foot: 3.1 };
const UNDER = PLANT.foot + PLANT.height - 0.2;
const plant = bathyarch.machineryCasing(root, { black, grey, vent: flood }, {
  x: PLANT.x,
  y: PLANT.foot + PLANT.height / 2,
  length: PLANT.length,
  height: PLANT.height,
  beam: PLANT.beam,
  roof: { over: 0.5, t: 0.6, sink: 0.2 },
  louvres: {
    count: HOOD.count, y: UNDER - 0.5 - (HOOD.count - 1) * HOOD.pitch, pitch: HOOD.pitch, z: PLANT.beam / 2 + 0.5,
    step: HOOD.step, tilt: HOOD.tilt, blade: HOOD.blade, length: HOOD.length, deck: HOOD.foot, well: { t: 2.9 },
  },
});
const ROOF = plant.top;
if (PLANT.foot >= skin(PLANT.beam / 2)) throw new Error("caisson: the casing's foot is not in the shell");
if (HOOD.foot > skin(plant.foot)) throw new Error("caisson: the hood's foot stands off the hull's shoulder");
if (plant.hood >= R) throw new Error("caisson: a louvre stands outboard of the hull's flank");
// The frames run on under the hood, and its lowest blade clears them: the
// blade's inner lower corner, against the frame's crown under it.
const under = FRAME.x.findIndex((x) => Math.abs(x - PLANT.x) < HOOD.length / 2);
const LOW = {
  z: PLANT.beam / 2 + 0.5 + (HOOD.count - 1) * HOOD.step - (HOOD.blade[1] / 2) * Math.cos(HOOD.tilt) + (HOOD.blade[0] / 2) * Math.sin(HOOD.tilt),
  y: UNDER - 0.5 - (HOOD.count - 1) * HOOD.pitch - (HOOD.blade[1] / 2) * Math.sin(HOOD.tilt) - (HOOD.blade[0] / 2) * Math.cos(HOOD.tilt),
};
const GAP = LOW.y - seat(root, `pressure_hull_frame_${under}`, [FRAME.x[under], 0, LOW.z], { drop: true }).at[1];
if (GAP < 0.1) throw new Error(`caisson: the hood's lowest blade stands ${GAP} m over a frame`);
if (PLANT.x + PLANT.length / 2 + 0.5 >= SHOULDER) throw new Error('caisson: the plant stands on the caisson, not abaft it');
const STACK = { x: 6, z: 1.7, r: 1.3, rTop: 1.1, height: 4.4 };
bothSides((side, sgn) => {
  const at = (y) => [STACK.x, y, sgn * STACK.z];
  bathyarch.stack(root, black, { name: `stack_${side}`, at: at(ROOF - 0.3 + STACK.height / 2), r: STACK.r, rTop: STACK.rTop, height: STACK.height, cut });
  bathyarch.stackBand(root, amber, { name: `stack_band_${side}`, at: at(ROOF + 2.6), r: STACK.r + 0.1, h: 0.6, cut });
  bathyarch.stackBand(root, vent, { name: `stack_throat_${side}`, at: at(ROOF - 0.3 + STACK.height + 0.2), r: STACK.rTop + 0.1, h: 0.8, cut });
});

// "A short sail abaft the casing with a plane a side": one plate on edge on
// the crown, its fore corners chamfered, its cap flush with its walls so
// the ports boxed out of them show their tops; a dogged hatch on the cap
// and the asset number in hazard paint across both walls.
const SAIL = { x: [-23, -14], width: 3.5, height: 5, chamfer: 1.1 };
const sailTop = bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  x: SAIL.x,
  width: SAIL.width,
  foot: CROWN - 0.4,
  height: SAIL.height,
  chamfer: SAIL.chamfer,
  cap: { t: 0.4, over: 0 },
  planes: { x: -18.8, y: CROWN + 2.2, size: [2.6, 0.3, 2.2] },
});
bathyarch.deckHatches(root, { hatch: rust, wheel: grey }, {
  on: 'sail_cap', r: 0.9, h: 0.35, wheel: { R: 0.5, t: 0.1 }, hatches: [['crew_hatch', [-20.5, 0]]], cut,
});
// The asset number: paint across both walls at the sail's after end, abaft
// the planes and under the port rank. Between the two ports and at their
// height it read as a third port (#2030 review).
const STENCIL = { x: -21.9, y: CROWN + 1.8, size: [1.6, 0.7] };
add(root, 'stencil_sail', box(STENCIL.size[0], STENCIL.size[1], SAIL.width + 0.1), amber, [STENCIL.x, STENCIL.y, 0]);

// "Ballast tanks under the turn of the hull inside its plan": one a side,
// seated on the bilge plate half a metre into the shell, capped in older
// plate. The seed is 145° round from the crown, on the plate under the
// bilge's corner.
const TANK = { r: 1.5, x: -9, length: 36, cap: { length: 2, tip: 0.55, sink: 0.1 } };
const bilge = (sgn) => [9 * Math.cos((145 * Math.PI) / 180), sgn * 9 * Math.sin((145 * Math.PI) / 180)];
bathyarch.keelTanks(root, { grey, rust }, {
  on: 'pressure_hull',
  tanks: [
    ['s', TANK.x, TANK.length, bilge(1)],
    ['p', TANK.x, TANK.length, bilge(-1)],
  ],
  r: TANK.r,
  cap: TANK.cap,
  sink: 0.5,
  cut,
});
// A tank is carried by the frames its drum lies across, each let into it; a
// cap is clear of the frames ahead of and abaft it. A cap's tip inside a
// frame's 0.7 m, a hand off its rim, is neither a mount nor clear water
// (#2030 review).
for (const name of ['ballast_cap_sf', 'ballast_cap_sa', 'ballast_cap_pf', 'ballast_cap_pa']) {
  const { min, max } = ends(name);
  for (const x of FRAME.x)
    if (min.x < x + FRAME.w / 2 + 0.2 && max.x > x - FRAME.w / 2 - 0.2)
      throw new Error(`caisson: ${name} ends within 0.2 m of the frame at x ${x}`);
}
for (const name of ['ballast_s', 'ballast_p'])
  if (Math.abs(root.getObjectByName(name).position.z) + TANK.r >= R)
    throw new Error(`caisson: ${name} reaches the flank, and a tank is inside the plan`);

// The stern: four fins with their roots in the cone, and abaft the cone's
// face one open screw, the slower drive: three plates 7 m long through a
// hub that runs half a metre into the cone and ends at the stern, which
// the eye counts as six blades. No ring round them, and nothing abaft the
// hub.
const TAIL = HULL.from - CONE.length;
const FIN = { x: [TAIL + 0.5, -36], inner: 1.6 };
const SCREW = { x: -43.5, blade: [0.6, 7, 0.35], hub: [STERN, TAIL + 0.5] };
if (FIN.inner >= CONE.tip * Math.cos(Math.PI / hull.n)) throw new Error("caisson: a fin's root is clear of the cone");
if (SCREW.x + SCREW.blade[0] / 2 >= FIN.x[0]) throw new Error('caisson: the screw turns through the fins');
bathyarch.sternFins(root, grey, { x: FIN.x, t: 0.5, rudder: [FIN.inner, 8.5], planes: [FIN.inner, 9] });
bathyarch.shroudedScrew(root, { hub: black, blade: black }, {
  x: SCREW.x,
  hub: { x: SCREW.hub, r: [0.7, 1.5] },
  blades: { count: 3, size: SCREW.blade },
  cut,
});

// "Floods along the edges of the caisson's crown and across its shoulder":
// a lit strip a side on the older course, a quarter of a metre outboard of
// the newer; four lamp housings a side outboard of it, let 0.1 m into the
// course; and a strip on each wing of the flange's crown, outboard of the
// hull. The strips' and the housings' plan edges are on a quarter metre,
// a pixel edge of the bake, and the flange's strips' edges across the beam.
const STRIP = { x: [17, 34], z: [8.5, 9.25] };
const HOUSING = { x: 19, pitch: 4.5, count: 4, size: [1.5, 1, 0.75], z: 9.875 };
const WING = { z: [5.75, 11.25], l: 0.5 };
if (STRIP.x[1] > runEnd(older) || STRIP.z[0] < COURSE.newer.half) throw new Error('caisson: a flood strip is off the older course');
if (HOUSING.z + HOUSING.size[2] / 2 >= WIDE - RIM - COURSE.inset || HOUSING.x + (HOUSING.count - 1) * HOUSING.pitch + HOUSING.size[0] / 2 > runEnd(older))
  throw new Error('caisson: a flood housing stands over the edge of the older course');
bathyarch.floodStrips(root, { flood, lampM }, {
  strip: { x: (STRIP.x[0] + STRIP.x[1]) / 2, y: OLDER + 0.15, z: (STRIP.z[0] + STRIP.z[1]) / 2, size: [STRIP.x[1] - STRIP.x[0], 0.3, STRIP.z[1] - STRIP.z[0]] },
  lamps: { count: HOUSING.count, x: HOUSING.x, pitch: HOUSING.pitch, y: OLDER - 0.1 + HOUSING.size[1] / 2, z: HOUSING.z, size: HOUSING.size },
});
bathyarch.seatedLamps(root, flood, {
  on: 'caisson_shoulder',
  lamps: [
    ['flood_strip_as', [WING.l, 0.3, WING.z[1] - WING.z[0]], [SHOULDER + FLANGE.t / 2, (WING.z[0] + WING.z[1]) / 2]],
    ['flood_strip_ap', [WING.l, 0.3, WING.z[1] - WING.z[0]], [SHOULDER + FLANGE.t / 2, -(WING.z[0] + WING.z[1]) / 2]],
  ],
});
if (WING.z[0] <= Math.sqrt((R + FRAME.proud) ** 2 - (TOP + FLANGE.proud) ** 2)) throw new Error('caisson: a shoulder flood lies under the hull');
bathyarch.bowLamp(root, lampM, { at: [40.4, OLDER + 0.4, 0], size: [1.2, 0.8, 3] });

// "The sail's ports": two a side boxed out of its walls under the cap, each
// wholly on the wall's straight run, abaft the chamfer.
const PORTS = { x: [-21, -16.75], size: [1.5, 1.0], land: 0.2 };
for (const x of PORTS.x)
  if (x - PORTS.size[0] / 2 < SAIL.x[0] + PORTS.land || x + PORTS.size[0] / 2 > SAIL.x[1] - SAIL.chamfer - PORTS.land)
    throw new Error("caisson: a sail port runs past the wall's straight run");
if (STENCIL.y + STENCIL.size[1] / 2 >= sailTop - 0.4 - 0.85 - PORTS.size[1] / 2)
  throw new Error("caisson: the sail's stencil stands in the port rank");
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...PORTS.x.map((x, i) => [`sail_port_s${i}`, 'lampM', PORTS.size, [x, sailTop - 0.4 - 0.85], 1]),
    ...PORTS.x.map((x, i) => [`sail_port_p${i}`, 'lampM', PORTS.size, [x, sailTop - 0.4 - 0.85], -1]),
  ],
});

// The patchwork, in value, and no two alike port and starboard. On the
// caisson: two plates a flank beside each other, older and newer, under
// the bolt rank; a newer patch on the older course to port of the
// foredeck, the asset number to starboard of it, and a rivet rank down
// each edge of the newer course.
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'caisson',
  t: 0.2,
  plates: [
    ['flank_plate_s0', 'grey', [9, 4.2], [33, -0.6], 1],
    ['flank_plate_s1', 'rust', [7, 3.6], [22.5, -0.9], 1],
    ['flank_plate_p0', 'rust', [10, 4], [31, -0.8], -1],
    ['flank_plate_p1', 'grey', [6, 4.4], [21, -0.4], -1],
    ['flank_strake_s', 'rust', [TAPER - SHOULDER - FLANGE.t - 1, 0.5], [(TAPER + SHOULDER + FLANGE.t) / 2, -3.4], 1],
    ['flank_strake_p', 'rust', [TAPER - SHOULDER - FLANGE.t - 1, 0.5], [(TAPER + SHOULDER + FLANGE.t) / 2, -3.4], -1],
  ],
});
bathyarch.deckPlates(root, { grey }, {
  on: 'caisson_course_0',
  t: 0.25,
  plates: [['crown_patch_p', 'grey', [3.6, 2.6], [36.6, -7.2]]],
});
bathyarch.deckPlates(root, { amber }, {
  on: 'caisson_course_0',
  t: 0.15,
  plates: [['stencil_bow', 'amber', [5, 1.2], [36.3, 7.4]]],
});
const COURSE_RANK = [18.5, 21.5, 24.5, 27.5, 30.5];
bathyarch.deckRivets(root, black, {
  on: 'caisson_course_1',
  name: 'course_rivet',
  size: [0.5, 0.3, 0.5],
  rows: [
    { tag: 's', z: 7.4, stations: COURSE_RANK },
    { tag: 'p', z: -7.4, stations: COURSE_RANK },
  ],
});

// The hull's back where it stands through the caisson's crown: two
// patches, three seams and a dogged hatch on the crown's plate, and a
// plate on each shoulder.
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ['back_patch_0', 'rust', [3.2, 2.2], [29.2, -0.3]],
    ['back_patch_1', 'grey', [2.6, 2.0], [21.6, 0.4]],
    ['crown_patch_0', 'rust', [2.6, 2.2], [-33, 0.2]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: [18.5, 25.4, 32, 13.1, -26.2], length: 3, w: 0.35, h: 0.2 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 0.9,
  h: 0.35,
  wheel: { R: 0.5, t: 0.1 },
  hatches: [
    ['fore_hatch', [34, 0]],
    ['after_hatch', [-28.4, 0]],
  ],
  cut,
});

// The shank: plate two round from the crown's between the frames abaft the
// plant, small plates on the shoulders, and a rivet rank a side three
// round, a head 3 m abaft each frame. No plate lies across a frame, and
// none under the hood.
bathyarch.shellPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  r: R,
  t: 0.25,
  plates: [
    ['shell_patch_s0', 'grey', [4.4, 2.4], [-15.5, 2 * DEG]],
    ['shell_patch_s1', 'rust', [4.6, 2.4], [-27.5, 2 * DEG]],
    ['shell_patch_p0', 'rust', [4.2, 2.4], [-21.5, -2 * DEG]],
    ['shell_patch_p1', 'grey', [3.6, 2.2], [-33, -2 * DEG]],
    ['shoulder_plate_s0', 'grey', [2.2, 1.4], [26, DEG]],
    ['shoulder_plate_s1', 'rust', [1.8, 1.4], [-27.4, DEG]],
    ['shoulder_plate_s2', 'grey', [1.6, 1.4], [13.2, DEG]],
    ['shoulder_plate_p0', 'rust', [1.8, 1.4], [20, -DEG]],
    ['shoulder_plate_p1', 'grey', [1.6, 1.2], [-33.2, -DEG]],
    ['shoulder_plate_p2', 'rust', [1.4, 1.2], [12.9, -DEG]],
  ],
});
const BETWEEN = RANK.map((x) => x - PITCH);
bathyarch.shellRivets(root, grey, {
  on: 'pressure_hull',
  r: R,
  size: 0.45,
  rows: [
    { tag: 's', deg: 3 * DEG, stations: BETWEEN },
    { tag: 'p', deg: -3 * DEG, stations: BETWEEN },
  ],
});

// The casing's roof: a rivet rank down each edge, clear of the stacks, and
// a dogged hatch abaft them.
const ROOF_RANK = [-9, -5, -1, 3, 9.5];
bathyarch.deckRivets(root, black, {
  on: 'casing_roof',
  name: 'casing_rivet',
  size: [0.6, 0.3, 0.6],
  rows: [
    { tag: 's', z: 2.9, stations: ROOF_RANK },
    { tag: 'p', z: -2.9, stations: ROOF_RANK },
  ],
});
bathyarch.deckHatches(root, { hatch: rust, wheel: black }, {
  on: 'casing_roof', r: 0.9, h: 0.35, wheel: { R: 0.5, t: 0.1 }, hatches: [['casing_hatch', [-5.5, 0]]], cut,
});

// Metre-true as drawn: 90 from the hub's after face to the stem plate's, so
// the root carries no scale. Exactly 1, and held to it: the beam is the
// flange's, 23.5 m to the bit, and a root scale a float's rounding over 1
// carries it past the 94th row of the bake (#1956 review).
const k = metreTrue(root, L, { drawn: L });
if (k !== 1) throw new Error(`consortium_caisson: root scale ${k}, expected exactly 1`);

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(plough_plate|tube_door|caisson_course|stack_[ps]$)/);
bathyarch.assetNumber(root, '090', {
  deck: { on: ['pressure_hull', 'back_patch_0', 'back_patch_1', 'shoulder_plate_p0', 'shoulder_plate_s0', 'crown_seam_0', 'crown_seam_1'], at: [24.8, -0.3], tall: 6.8 },
  flanks: { on: ['caisson', 'flank_plate_±0'], at: [32.5, 0.6], tall: 5.6 },
});

await exportGlb(root, 'caisson-bathyarch.glb', { trim: bathyarch.TRIM });
