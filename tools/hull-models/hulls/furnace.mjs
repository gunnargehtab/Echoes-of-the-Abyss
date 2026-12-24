/**
 * The Furnace — the Consortium's siege hull, 115 m (docs/units.md, "The
 * siege hulls"; UNIT — Furnace in docs/asset-prompts-3d.md, read with the
 * Bathyarch FACTION block and docs/factions.md "Silhouette law").
 *
 * "The cutters, 115 m — thermal cutters, the same tool that opens kelp,
 * turned on plate at 320 m, on a hull that must stand still at a wall for
 * half a minute while a Bulwark keeps the line off it … One riveted box
 * pressure hull, a fifth as broad as it is long, its chines chamfered, the
 * stern drawn in a quarter of the beam, the bow cut square four fifths of
 * the way along the length to carry the cutter gantry. Outside it, the gas
 * plant, because gas under pressure is not kept in a hull with people: a
 * gas bank bolted to each bow quarter, a riveted rack a fifth of the whole
 * length standing the height of the flank, from the lower turn of the hull
 * to the upper, at least 4 m clear of the pressure hull, square at both
 * ends, on knees off the hull's lower shoulder, twelve banded gas flasks
 * lying athwartships in it in two tiers of six with their dished heads at
 * its outboard face, lamp housings along its top rail and a hazard band
 * standing proud across its forward face — so the plan is a hammer with
 * three prongs out of its face: the prongs are the count and the head is
 * the plant. Across the crown between the banks the manifold header, a
 * feed pipe in from each bank and a valve wheel to each ladder; ahead of
 * it on the bow the cutter gantry, a boxed frame no wider than the hull;
 * and run out through it ahead of the bow face, a fifth of the whole
 * length, the three cutter ladders, one on the keel and one either side,
 * all three inside the hull's own beam: each a lattice boom with a hooded
 * burner head at its end and gas lines strapped along it back to the
 * manifold. Abaft the banks a low pump casing on the crown with pipe runs
 * forward to the header, a sail aft with a plane a side, ballast tanks
 * under the turn of the hull inside its plan, and two shrouded screws
 * abreast under the stern abaft a skeg, a rudder abaft each, inside the
 * hull's length; plate patchworked older-under-newer. Abaft the banks the
 * flanks carry plate and nothing else — no casing, no tube, no turret —
 * and nothing stands off the stern; a burner head is a nozzle under a
 * hood, not a muzzle. The model is the hull with its ladders run out, the
 * state it is built for; under way they stow raised against the gantry."
 *
 * Built, not ported (#2030, off #2023; first built in #786). Until then
 * this file drew a box hull under a weather deck: a manifold house abaft
 * the gantry, two ranks of upright gas bottles in racks on the deck with a
 * pump house between them, and a bridge citadel aft. A deck with houses on
 * it is what the law's first rule reads as a surface ship, and nothing on
 * it stood clear of the hull. It is one box pressure hull with the gas in a
 * bank on each bow quarter by the owner's answer of 10 December 2026, which
 * chose the plan: a 24 m hull, the banks 5 m off its flank, the ladders
 * inside its beam. The ladders, the gantry and the manifold keep the old
 * file's nouns and names, every number below is a shape decision, and
 * "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true at 115 m along +X
 * with no root scale, the hull's axis at y = 0: the burner hoods' forward
 * edges are the bow at +57.5 and the stern's face the stern at −57.5, 34 m
 * across the banks' outboard faces, and 29.4 m from the shrouds' feet to
 * the bow floods' tops. 361 parts, 6,236 triangles, seven materials:
 * `hull_black`, `oxide_rust`, `iron_grey`, `hazard_amber`, `amber_vent`,
 * `amber_lamp` and `amber_lamp_unlit`. No accent is named: the hull, the
 * banks, the gantry, the ladders and the stern gear are drawn to both
 * sides, port at −z (#642). What differs side to side is inside the
 * outline: the plates on the flanks and the shoulders, the patches and the
 * crew hatch on the crown, and the bow lamp, which lies to starboard.
 *
 * WHAT STANDS 4 m CLEAR (docs/factions.md, the Consortium's fourth rule):
 * the gas plant, `bank_sill_s` and `_p` and what stands on them
 * (`gasBanks`). Measured off the model:
 *
 * - A bank's outboard face is 17 m off the keel from x = +6 to +30, 24 m
 *   of straight run, square at both ends. The flank is 12 m off the keel,
 *   so the face stands 5 m off it.
 * - The 4 m is read off the widest ring beside a bank (#2101). No frame
 *   passes under one, and the script refuses a build where one does: the
 *   two off its ends, at x = +4.9 and +31.3, stand 12.3 m off the keel,
 *   and the face is 4.7 m clear of them. `gasBanks` refuses a bank under
 *   4 m off the figure it is handed.
 * - Nothing else reaches the banks' faces. The gantry's legs are 11.7 m
 *   off the keel at their outboard faces, the burner hoods 11.5 m, the
 *   ballast tanks 11.3 m, and the flank's plates and rivets 12.3 m.
 * - Abaft x = +6 nothing stands outboard of the flank's plates: 63.5 m
 *   of each flank, from the bank to the stern's face, carry plate and
 *   rivets and nothing else.
 *
 * WHAT THE PRONGS AND THE BANKS SHOW, as
 * `node docs/screenshots/issue-2030/furnace-prongs.mjs` read the baked map
 * on 10 December 2026. It resamples the map's alpha by area to a chart
 * scale at 64 pixel phases, as `caisson-step.mjs` and `bulwark-water.mjs`
 * do. Across the ladders' run ahead of the bow face it counts the runs of
 * plate rows and the clear water between them; on each flank it counts the
 * rows that are plate beside the bank and water beside the flank abaft it:
 *
 * - **On the baked map, 4 px a metre:** a ladder with its two gas lines
 *   reads 3.75 m across, and the water between two neighbours 4.75 m. The
 *   hoods read 6 m across with 2.5 m between them, the outer pair's
 *   outboard edges 11.6 m off the keel. A bank reads 17.1 m off the keel
 *   over its 24 m; the flank abaft it 12.1 m, and 12.4 m at a frame or a
 *   plate. The step is 4.75 to 5 m a side.
 * - **At the chart's floor, 0.52 px a metre:** the ladders count three at
 *   every pixel phase, with a row of clear water between each two; the
 *   hoods count three wherever a pixel lies inside their 4 m run. Each
 *   flank holds two rows of step at every phase, both clear water beside
 *   the flank abaft the bank, so the head reads as wider than the hull and
 *   not as a thickening of it.
 * - **The prongs count from 0.33 px a metre** at every phase, with clear
 *   water between each two from 0.41, and the hoods from 0.39. **The
 *   banks' step shows from 0.21 px a metre**, a row a side at every phase;
 *   a row of clear water abaft each bank from 0.30, and two rows of step a
 *   side from 0.41. Under 0.33 some phase miscounts the three.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The cutter ladders** (`cutterLadders`): three, in the file's order
 *   starboard, keel, port, 8.5 m apart. Each a lattice boom 33 m long from
 *   its heel at x = +20.5 to its tip at +53.5, 2.6 m square over its four
 *   grey chords, its axis 10.2 m over the hull's; six bays of lacing on each
 *   side face and across the top, none underneath. The bow face is at +34,
 *   so 23.5 m of each ladder with its hood stands ahead of it, 0.20 of the
 *   length. `ladder_strip_<tag>` lies along the top, 31 m by 0.7 m. At the
 *   tip `burner_block_<tag>`, an oxide coupling 3.1 m tall that reaches the
 *   hood and 2.7 m wide, 0.05 m proud of the boom's chords on each side: the
 *   four chords end a metre inside it and the two gas lines' inboard edges
 *   run 0.05 m into its sides. `burner_hood_<tag>`, a grey top plate 4 m by
 *   6 m and 0.5 m thick from x = +53.5 to the bow, a lid over two cheeks
 *   whose feet are 4 m under its top: each cheek's head ends 0.25 m inside
 *   the plate, and its outboard face and both ends stand 0.1 m inside the
 *   plate's edges, so no face of a cheek lies in a face of the plate. Under
 *   it `burner_nozzle_<tag>`, 1.6 m across and 2.4 m long, wholly inside the
 *   hood. Two oxide gas lines lie outboard of each boom's lower chords,
 *   3.7 m across the pair, held by four straps, and a feed drop at the heel
 *   comes down from each line onto the header. The outer ladders' lines lie
 *   1.6 m and their hoods 0.5 m inside the flank.
 * - **The gantry** (`cutterGantry`): a boxed frame at two stations,
 *   x = +23.5 and +30.5, four grey legs 1.2 m square with their outboard
 *   faces 11.7 m off the keel, 0.3 m inside the flank, each through an
 *   oxide foot 2.6 m by 1.3 m, 0.05 m proud of the leg on each side and
 *   0.05 m deeper than it, stepped into the shoulder's plate. The forward pair land on the frame at +31.3: the ring
 *   runs through each foot and through the forward 0.25 m of its leg. A
 *   cross beam 1.4 m square at each station, its top 15.3 m over the axis,
 *   and a top beam a side 1.3 m square run into both: 0.05 m inside the
 *   cross beams' tops, undersides, ends and outer faces at each corner, and
 *   0.05 m proud of the leg under it on each flank. A
 *   diagonal brace a side, an oxide guide sill at each station under the
 *   booms and a keeper over each boom at both, let 0.05 m into its upper
 *   chords. `bow_flood_s` and `_p` stand on the forward cross beam 6 m
 *   either side of the keel, their tops the top of the file at 16.5 m. A leg
 *   stands in the 1.4 m between an outer ladder's straps and its bank's
 *   inboard rail, 0.1 m clear of each, and the script refuses a leg that
 *   stands in either. A foot stops 0.05 m short of the rail.
 * - **The manifold** (`gasManifold`): `manifold_header`, an oxide pipe 1 m
 *   across and 22.4 m long across the crown at x = +20.25, its axis 1 m
 *   over the crown, a quarter of a metre abaft the ladders' heels, on a
 *   post 4.2 m either side of the keel. `manifold_feed_s` and `_p` run
 *   from inside each end of it down and out to inside the bank's inboard
 *   top rail, so the line reads bank, header, ladder. A valve under each
 *   ladder's heel on the header's forward face: a hub 1.3 m long from
 *   0.13 m inside the header's forward plate, a wheel 1.3 m across facing
 *   the bow 1.5 m ahead of the header's axis, and a spoke 0.95 m long up
 *   the wheel, each end on the centre line of the ring's tube where a flat
 *   of its six crosses, inside the tube; the hub runs through the spoke to
 *   end 0.05 m proud of it.
 *   `manifold_strip` lies along the header's crown, 20 m long.
 * - **The banks** (`gasBanks`): on each bow quarter from x = +6 to +30,
 *   0.21 of the length, a rack 5.2 m wide whose bed and inboard rail run
 *   0.2 m into the flank. `bank_sill_<side>`, an oxide bed 0.7 m thick at
 *   the flank's foot, 3.15 m under the axis; a grey end plate 0.6 m thick
 *   standing on it across each end; five posts on it at the outboard face
 *   between the flasks; two grey top rails along the keel, their tops
 *   3.55 m over the axis, 0.4 m over the flank's head. The rack stands
 *   6.7 m. In it twelve flasks in hazard paint in two tiers of six at a
 *   3.7 m pitch, the upper tier on two oxide bearers: each 3 m across and
 *   4.5 m long with its dished head, lying athwartships from 0.4 m
 *   outboard of the flank to 0.1 m inside the outboard face, one grey band
 *   round its middle. The lower tier is seated in the bed: a flask 0.05 m
 *   into it and its band, the wider ring, 0.18 m. From above the upper six
 *   show between the rails, and from the beam all twelve heads between the
 *   posts. `bank_band_<side>`, the hazard band,
 *   4.2 m by 1.2 m, stands 0.1 m proud of the forward end plate, outboard
 *   of the hull's rings. Six lamp housings stand on the outboard rail,
 *   one over each flask. Three oxide knees (`deckKnees`) carry each bank,
 *   from inside the hull's lower shoulder 8.1 m off the keel up and out
 *   to inside the bed 15.7 m off it.
 * - **The pressure hull**, `pressure_hull` and its two ends
 *   (`chinedHull`): a black box 24 m in beam and 14 m deep, 0.21 of the
 *   length, its four chines chamfered, so the crown's flat is 9.6 m wide
 *   and the flank's vertical face 6.3 m tall. The parallel body runs from
 *   x = −52.5 to +32. The bow head in oxide plate draws it in 1.5 m a
 *   side over 2 m to a face 21 m across at +34, 0.80 of the length from
 *   the stern; the stern in the same plate draws it in over 5 m to a face
 *   18 m across, three quarters of the beam. Five oxide frames 0.9 m wide
 *   stand 0.3 m proud, at x = −51.5, −30, −9, +4.9 and +31.3.
 * - **The pump casing** (`casing`): `pump_casing`, a grey turtleback 18 m
 *   by 7.6 m on the crown from x = −18 to 0, both ends drawn in, its top
 *   2.4 m over the crown; `pump_riser` out of it at x = −13, to 12.1 m
 *   over the axis. `pipe_run_s` and `_p` (`keelPipes`), 0.9 m across,
 *   lie along the crown 2.6 m either side of the keel from inside the
 *   casing's forward end to under the header, 21.5 m. Each is let 0.04 m
 *   into the crown and lies over the frame at +4.9, its saddle: the ring
 *   stands 0.34 m into the pipe.
 * - **The sail** (`sail`): 11 m long and 5 m wide from x = −38 to −27,
 *   its grey wall 8.5 m from a foot let 0.2 m into the crown, its two
 *   fore corners chamfered 1.5 m, under a black cap flush with the wall
 *   whose top is 15.8 m over the axis; a plane a side at x = −32, and
 *   `stencil_sail`, a hazard stripe across both walls abaft the planes.
 * - **The ballast tanks** (`keelTanks`): `ballast_s` and `_p`, a grey
 *   six-plate drum 4 m across and 42 m long on each lower shoulder from
 *   x = −42 to 0, an oxide cap 2.5 m long on each end. Each is seated
 *   0.6 m into the plate with its outboard edge 11.3 m off the keel,
 *   inside the flank, so it does not show from above.
 * - **The stern** (`skegScrews`): `skeg`, an oxide block 12 m by 10.8 m
 *   hung 5.5 m under the keel's flat from x = −48 to −36. Abaft it two
 *   screws 4 m either side of the keel at x = −49.6: a grey shroud 5.9 m
 *   across whose crown is let into the keel's flat under the parallel
 *   body, a hub run a metre into the skeg's after face, three blades each
 *   a diameter 5.2 m long. A grey rudder abaft each from x = −56.5 to
 *   −52.2, its head in the stern's keel. Nothing stands abaft the stern's
 *   face.
 * - **The patchwork**, all of it abaft the banks' after ends but three
 *   plates: five plates on the flanks, two to starboard and three to
 *   port, no two alike and none across a frame, over a rank of eight
 *   rivets a side; eight more down each shoulder's outboard edge; three
 *   plates on each shoulder, one a side inboard of its bank; on the
 *   crown three patches, four seams and `crew_hatch`, and a patch on the
 *   casing.
 *
 * LIGHT (gate 3, the bake's SIG 40 from tools/hull-maps/models.mjs). Idle
 * 40 and cruise 55 are one band, sustained glow, and the block lights the
 * same lamps at both; cutting at 75 is the next band, and what the block
 * lights only there wears the lamp family's unlit finish and is never lit
 * (docs/models-plan.md §3.2 rule 2). Twenty-one lamps, as the export's
 * audit counts them from above:
 *
 * - `bank_lamp_s0..5` and `_p0..5`, in the vent finish, 1.6 m by 0.8 m
 *   on each bank's outboard rail, 0.1 m inside its face: 19.0 m², eight
 *   at 1.5 m² and four at 1.75, the same lamps on each side. "The light
 *   the chart reads" by area as by position.
 * - `engine_vent_s` and `_p`, in the vent finish, 2.2 m by 2.4 m on the
 *   stern's crown 2.1 m either side of the keel, inside its flat where
 *   the stern is narrowest: 5.63 m² each.
 * - `sail_port_s0..2` and `_p0..2`, boxed 0.5 m out of the sail's walls
 *   under the cap, on the walls' straight run: 0.88 or 1.0 m² each.
 * - `bow_lamp`, the navigation mark the band table's floor row licenses
 *   at every band, on the bow head's crown 3.2 m to starboard, in the
 *   water between the keel ladder and the starboard one and ahead of the
 *   gantry: 2.81 m². The script refuses it under a ladder or the gantry.
 *
 * 38.6 m² facing up, no lamp hidden and none floating. The bake read raw
 * E 9.56 and calibrated it to 7.83 against a target of 7.84, a gain of
 * ×0.821. Nine parts are clad in `amber_lamp_unlit`: the three
 * `burner_nozzle`s, the three `ladder_strip`s, `manifold_strip` and the
 * two `bow_flood`s. `applyLiveGlow` scales the resting lamps to the
 * cruise and cutting figures; the model draws no cutting state.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs furnace` read the baked
 * map on 10 December 2026: mirror 0.99; fill 0.69; no waist; no forked
 * reach; one limb a side, the bank; its nearest plan a Consortium hull,
 * and no Consortium kind over 0.85. The owner's mock read fill 0.68 on
 * the same 115 m by 34 m. The figures against other hulls are not quoted
 * here: they move when those hulls are redrawn (#2088).
 *
 * FACETS (#919): every round part asks `cut`. The screws' shrouds are
 * eight; the flasks with their bands and heads, the header, its posts,
 * feeds, valve hubs and wheels, the gas lines and feed drops, the
 * nozzles, the riser, the pipe runs, the tanks and their caps, the hatch
 * and its wheel and the screws' hubs are six, the flasks turned half a
 * plate so a flat lies up. PANELS: the median unlit part reads 1.6 m from
 * above, over 156 parts.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The rack stands the height of the flank, not to the crown.** The
 *   draft block stood it "from the turn of the hull to the crown". Over
 *   the flank's head the shoulder falls away inboard, so a rack 3.85 m
 *   taller would hang over the shoulder or be decked in to the crown, a
 *   flat 34 m wide where the old weather deck was, and it would bury the
 *   gantry's legs and the header's ends. The block says what is built.
 * - **Twelve flasks a bank, in two tiers.** The draft said six. One tier
 *   of 3 m flasks leaves a 6.7 m rack half empty, and one tier of flasks
 *   that fill it would be 6 m drums 4 m apart, the Freighter's hold
 *   galleries in the round. Two tiers of six keep six in the plan.
 * - **The bed is closed and the top is open.** A plate under the flasks
 *   closes the plan, so the head of the hammer is plate and not twelve
 *   bars; two rails over them leave the flasks showing from above, so the
 *   bank reads as vessels in a rack and not as a slab.
 * - **The flasks are in hazard paint**, as the old file's bottles were
 *   and the Tender's are, with one grey band each.
 * - **Five frames, and none under a bank**, so the 4 m has one ring to be
 *   read off at each end of a bank and the banks' beds bear on plate.
 * - **The gantry stands on the shoulders.** With no deck its feet are
 *   steps let into the sloping plate, and its legs are 1.2 m square to
 *   stand between the outer ladders and the banks.
 * - **The header stands on two posts and the valves face the bow**, each
 *   wheel with a spoke and each hub run through its spoke, so the ring
 *   bears on its hub and the hub on the header. The old file's
 *   wheels met nothing, its feed drops stopped 0.09 m over the header and
 *   its burner blocks 0.2 m under their hoods; all three meet here.
 * - **A riser on the pump casing**, the old pump house's, and the pipe
 *   runs on the crown where the old file laid them on the deck.
 * - **The asset number is on the sail** (`stencil_sail`), as the Beacon's
 *   and the Caisson's is. The bow shoulders the rest of the family
 *   stencils lie under the ladders here.
 * - **The hull's bow is drawn in 1.5 m a side** over its last 2 m, the
 *   owner's mock's figure; "cut square" is the face.
 *
 * NOT CARRIED from the old file: `hull_lower`, `deck` and the strakes;
 * `workshop` with its roof, ridge, patches, skylight and ports, and the
 * flush `hazard_band` on its face; `citadel` with its top, visor and
 * ports; the ballast blisters and the two prop tunnels; the deck's
 * `rack_*` and `gas_bottle_*` parts and `rack_lamp_*`; `pump_house`;
 * `deck_hatch`; `stencil_bow`; the numbered rivet rows. No test and no
 * runtime file names any of them. `bathyarch.mjs` lost `workshop`,
 * `gasRacks` and `pipeRuns`, whose last caller this was, and gained
 * `gasBanks`.
 */
import { THREE, add, bothSides, box, exportGlb, metreTrue, seat } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

/** The design length (UNIT_STATS.hullLengthM). Drawn at it: the burner hoods' forward edges at +57.5, the pressure hull's stern face at −57.5. */
const L = 115;
const BOW = L / 2;
const STERN = -L / 2;

const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();
const vent = bathyarch.ink.amberVent();
const unlit = bathyarch.ink.amberLampUnlit();
const cut = bathyarch.cut();

const root = new THREE.Group();
root.name = 'consortium_furnace';

// One box pressure hull, a fifth as broad as it is long, its four chines
// chamfered: the stern drawn in a quarter of the beam over 5 m, the bow cut
// square four fifths of the way along the length, drawn in 1.5 m a side
// over its last 2 m. Each end keeps the section's own aspect, so every
// facet of it is flat (the Tender's reason). Five frames in older plate:
// one near each end of the parallel body, one off each end of the banks and
// one between the sail and the pump casing's after end.
const HALF = [12, 7];
const ASPECT = HALF[1] / HALF[0];
const FACE = 34;
const HEAD = { length: 2, half: [10.5, 10.5 * ASPECT] };
const TAIL = { length: 5, half: [9, 9 * ASPECT] };
const HULL = { x: [STERN + TAIL.length, FACE - HEAD.length] };
const FRAME = { x: [-51.5, -30, -9, 4.9, 31.3], w: 0.9, proud: 0.3 };
const hull = bathyarch.chinedHull(root, { hull: black, end: rust, frame: rust }, {
  x: HULL.x,
  half: HALF,
  bow: HEAD,
  stern: TAIL,
  frames: FRAME,
});
const CROWN = hull.crown;
const FLANK = hull.half;
const RING = FLANK + FRAME.proud;
/** The shoulder's height `z` off the keel, between the crown's flat and the flank's head. */
const shoulderAt = (z) => CROWN - ((Math.abs(z) - hull.flat) * (CROWN - hull.sheer)) / (FLANK - hull.flat);

// THE GAS BANKS (the header): the plant carried outside the pressure hull,
// one bank on each bow quarter. A rack on the vertical flank from its foot
// to just over its head, the bed and the inboard rail run 0.2 m into the
// plate, two tiers of six flasks lying athwartships with their dished heads
// at the outboard face, and the hazard band proud of the forward end plate. The law's 4 m
// is measured off the widest ring beside a bank: no frame passes under
// one, so the two off its ends are the measure.
const BANK = { x: [6, 30], z: [FLANK - 0.2, FLANK + 5] };
const FLASK = { count: 6, pitch: 3.7, r: 1.5 };
if (FRAME.x.some((x) => x + FRAME.w / 2 > BANK.x[0] && x - FRAME.w / 2 < BANK.x[1]))
  throw new Error('furnace: a frame passes under a bank, and the 4 m is measured off it');
const BAND = { size: [0.2, 1.2, 4.2], y: 1.0, z: 14.6, proud: 0.1 };
const bank = bathyarch.gasBanks(root, { grey, rust, amber }, {
  x: BANK.x,
  z: BANK.z,
  foot: -hull.sheer,
  hull: FLANK,
  beside: RING,
  sill: 0.7,
  ends: { t: 0.6 },
  band: BAND,
  posts: { size: [0.5, 0.6] },
  bearers: { size: [0.4, 0.6], z: [12.2, 15.7] },
  rails: { h: 0.6, w: [0.9, 1.0] },
  tiers: 2,
  flasks: {
    ...FLASK,
    z: [12.4, 16.1],
    head: { length: 0.8, tipR: 0.9 },
    band: { r: 1.65, w: 0.6, z: [14.25] },
  },
  cut,
});
// The band lies on the end plate's face outboard of the hull's rings and
// inside the plate's own edges: a band across the flank's corner would hang
// over the frame abaft it.
if (BAND.z - BAND.size[2] / 2 < RING + 0.1 || BAND.z + BAND.size[2] / 2 > BANK.z[1] - 0.1)
  throw new Error("furnace: a bank's hazard band runs off its end plate");
const flaskAt = (i) => (BANK.x[0] + BANK.x[1]) / 2 + (i - (FLASK.count - 1) / 2) * FLASK.pitch;

// Three knees under each bank, from inside the hull's lower shoulder up and
// out to inside the bed: the bank cantilevers 5 m, and a knee is what says
// from the beam that it is carried on the hull.
bathyarch.deckKnees(root, rust, {
  name: 'bank_knee',
  x: [flaskAt(0), (BANK.x[0] + BANK.x[1]) / 2, flaskAt(FLASK.count - 1)],
  foot: { y: -5.0, z: 8.2 },
  head: { y: -hull.sheer + 0.15, z: BANK.z[1] - 1.4 },
  t: 0.7,
});

// "Lamp housings along its top rail": one over each flask on the outboard
// rail, seated on it and inside its face, so the plan's edge is the rail's.
const BANK_LAMP = [1.6, 0.6, 0.8];
const LAMP_Z = BANK.z[1] - 0.5;
if (LAMP_Z + BANK_LAMP[2] / 2 > BANK.z[1] - 0.05) throw new Error("furnace: a bank lamp overhangs the rail's outboard face");
bothSides((side, sgn) => {
  const on = `bank_rail_${side}_o`;
  bathyarch.seatedLamps(root, vent, {
    on,
    lamps: Array.from({ length: FLASK.count }, (_, i) => [`bank_lamp_${side}${i}`, BANK_LAMP, [flaskAt(i), sgn * LAMP_Z]]),
  });
});

// THE CUTTERS. The three ladders in the file's order, starboard, keel, port,
// each at its own z (docs/models-plan.md §3.6): 8.5 m apart, so the outer
// pair's gas lines lie 1.6 m and their hoods half a metre inside the flank.
const LADDERS = [
  ['s', 8.5],
  ['keel', 0],
  ['p', -8.5],
];
/** Where the ladders run: heel abaft the frame, tip 4 m short of the bow, the hoods to +57.5; the boom's axis over the crown. */
const LADDER = { aft: 20.5, tip: BOW - 4, y: CROWN + 3.2, half: 1.05, chord: 0.5 };
const LINE = { r: 0.28, dy: -0.5, dz: 1.58 };
const HOOD = { length: 4, width: 6, height: 4 };
if (LADDERS.some(([, z]) => Math.abs(z) + HOOD.width / 2 > FLANK)) throw new Error("furnace: a burner hood stands outside the hull's beam");

// "Ahead of it on the bow the cutter gantry, a boxed frame no wider than
// the hull": its legs stand on the shoulders, each foot a step let into the
// plate, the guide sills under the booms and a keeper over each at both
// stations; the two bow floods on the forward cross beam, clad.
const GANTRY = { fwd: 30.5, aft: 23.5, z: 11.1, top: CROWN + 7.6, leg: 1.2, foot: { size: [2.6, 1.3], h: 1.2 }, beam: 1.4, sill: 1.4 };
const STRAP = [0.5, 1.4, 3.8];
const LEG_OUT = GANTRY.z + GANTRY.leg / 2;
const LEG_FOOT = shoulderAt(LEG_OUT) - 0.05;
if (LEG_OUT > FLANK || GANTRY.z + GANTRY.beam / 2 > FLANK) throw new Error("furnace: the gantry stands outside the hull's beam");
if (GANTRY.fwd + GANTRY.foot.size[0] / 2 > HULL.x[1]) throw new Error("furnace: the gantry's forward feet stand past the parallel body");
// A leg stands in the 1.4 m between an outer ladder's straps and its bank's
// inboard rail, clear of both: the first cut's stood through a gas line.
if (GANTRY.z - GANTRY.leg / 2 < LADDERS[0][1] + STRAP[2] / 2 + 0.05) throw new Error('furnace: a gantry leg stands in an outer ladder');
if (LEG_OUT > BANK.z[0] - 0.05) throw new Error("furnace: a gantry leg stands in a bank's inboard rail");
// A foot is 0.05 m proud of its leg on each side, oxide round grey: as wide
// as the leg the two were one plane in two materials, and the builder
// refuses that. It stops short of the rail, which is another part's.
if (GANTRY.z + GANTRY.foot.size[1] / 2 > BANK.z[0] - 0.04) throw new Error("furnace: a gantry foot stands in a bank's inboard rail");
const BOOM_FOOT = LADDER.y - LADDER.half - LADDER.chord / 2;
const BOOM_TOP = LADDER.y + LADDER.half + LADDER.chord / 2;
// A keeper is let into the upper chords' tops: laid on them, its underside
// and the light strip's, which passes through it, were one plane.
const KEEPER_LET = 0.05;
// A side beam is 0.05 m smaller than a cross beam on every face and ends
// that far inside each: drawn to the cross beams' own section, four of its
// faces lay in four of theirs at every corner (#2030 review). At 1.3 m it
// still stands 0.05 m proud of the 1.2 m leg under it, and the builder
// refuses a beam that does neither.
const BEAM_INSET = 0.05;
bathyarch.cutterGantry(root, { grey, rust, unlit }, {
  fwd: GANTRY.fwd, aft: GANTRY.aft, z: GANTRY.z, deck: LEG_FOOT, top: GANTRY.top,
  leg: { t: GANTRY.leg }, foot: GANTRY.foot, beam: { t: GANTRY.beam, inset: BEAM_INSET },
  sill: { t: GANTRY.sill, y: BOOM_FOOT - GANTRY.sill / 2 },
  keepers: { at: LADDERS, y: BOOM_TOP + 0.3 - KEEPER_LET, size: [1.4, 0.6, 3.4] },
  brace: { t: 0.6 },
  floods: { size: [1.4, 1.2, 2.4], y: GANTRY.top + GANTRY.beam / 2 + 0.6, z: 6 },
});

// The manifold header across the crown between the banks, just abaft the
// ladders' heels: a post a side on the crown's flat, a feed pipe from each
// end down and out to inside its bank's inboard rail, a valve under each
// ladder with its wheel to the bow, and the sight strip on its crown, lit
// only cutting. Each ladder's two feed drops come down onto its forward
// plates, so a line can be read from a bank to a burner head.
const HEADER = { x: LADDER.aft - 0.25, y: CROWN + 1.0, r: 0.5, length: 22.4 };
const FEED_X = HEADER.x + 0.45;
// A valve, as offsets ahead of the header's axis: the hub from inside the
// header's forward plate, 0.43 m off the axis, through the spoke in the
// wheel's plane to 0.05 m proud of its forward face. The builder refuses a
// hub that does not reach both: the first cut's stopped 0.02 m abaft its
// spoke, and neither the spoke nor the wheel met anything else.
const VALVE = { hub: [0.3, 1.6], wheel: 1.5 };
const RAIL_Y = bank.top - 0.3;
if (HEADER.x < BANK.x[0] || HEADER.x > BANK.x[1]) throw new Error('furnace: the header does not lie between the banks');
if (HEADER.length / 2 < LADDERS[0][1] + LINE.dz) throw new Error("furnace: the header stops short of the outer ladders' feed drops");
bathyarch.gasManifold(root, { rust, grey, unlit }, {
  header: { at: [HEADER.x, HEADER.y, 0], r: HEADER.r, length: HEADER.length },
  posts: { on: 'pressure_hull', r: 0.3, z: 4.2, sink: 0.2 },
  valves: { at: LADDERS, hub: { r: 0.18, length: VALVE.hub[1] - VALVE.hub[0], x: HEADER.x + (VALVE.hub[0] + VALVE.hub[1]) / 2 }, wheel: { R: 0.55, t: 0.1, x: HEADER.x + VALVE.wheel } },
  strip: { size: [0.4, 0.25, 20], at: [HEADER.x, HEADER.y + HEADER.r + 0.1, 0] },
  feeds: { r: 0.32, sink: 0.3, to: [HEADER.x, RAIL_Y, BANK.z[0] + 0.45] },
  cut,
});
if (HEADER.x + VALVE.wheel + 0.2 > GANTRY.aft - GANTRY.sill / 2) throw new Error("furnace: a valve wheel stands in the gantry's after sill");

// A burner block stands 0.05 m proud of its boom's chords on each side, so
// the four run into it and end there: as wide as the boom, its sides and
// theirs were one plane in two materials, and the builder refuses that.
const BLOCK_HALF = LADDER.half + LADDER.chord / 2 + 0.05;
// A hood's top plate is a lid with a lip: each cheek's outboard face and
// both its ends stand HOOD_LIP inside the plate's edges and its head ends
// inside the plate, where the first cut's lay in the plate's own top, edge
// and ends (#2030 review).
const HOOD_LIP = 0.1;

// The three ladders: 33 m of lattice boom each from x 20.5 to 53.5 with the
// hood to 57.5; four chords, six bays of lacing on each side face and
// across the top, the strip along the top, a gas line outboard of each
// lower chord held by four straps, and a feed drop at the heel from each
// line down onto the header.
bathyarch.cutterLadders(root, { grey, rust, unlit }, {
  ladders: LADDERS, aft: LADDER.aft, tip: LADDER.tip, y: LADDER.y,
  half: LADDER.half, chord: LADDER.chord, bays: 6, lace: 0.35,
  strip: { inset: 2, h: 0.25, w: 0.7 },
  head: {
    ...HOOD, plate: 0.5, lip: HOOD_LIP,
    block: { size: [2.4, HOOD.height - 0.9, 2 * BLOCK_HALF], dx: 0.2 },
    nozzle: { r: 0.8, length: 2.4, dx: 1.9, dy: -0.3 },
  },
  lines: LINE,
  straps: { x: [27, 35, 43, 50.5], size: STRAP, dy: -0.5 },
  feed: { x: FEED_X, y: (LADDER.y + LINE.dy + HEADER.y) / 2 - 0.05, h: LADDER.y + LINE.dy - HEADER.y + 0.6 },
  cut,
});

// "Abaft the banks a low pump casing on the crown with pipe runs forward to
// the header": a turtleback on the crown's flat, both ends drawn in, a
// riser out of its crown, and a pipe a side from inside its forward end
// along the crown to under the header, each end buried.
const PUMP = { x: [-18, 0], half: 3.8, y: [CROWN - 0.3, CROWN + 2.4] };
bathyarch.casing(root, grey, {
  name: 'pump_casing',
  stations: [
    [PUMP.x[1], 3.0],
    [PUMP.x[1] - 1.5, PUMP.half],
    [PUMP.x[0] + 1.5, PUMP.half],
    [PUMP.x[0], 3.0],
  ],
  y: PUMP.y,
  crown: 0.55,
  sheer: 0.3,
});
bathyarch.riser(root, rust, { name: 'pump_riser', at: [-13, PUMP.y[1] - 0.3 + 1.5, 0], r: 0.6, h: 3, cut });
const PIPE = { r: 0.45, sink: 0.1, z: 2.6, x: [PUMP.x[1] - 1, HEADER.x + 0.2] };
if (PIPE.z - PIPE.r < LINE.dz + LINE.r) throw new Error("furnace: a pipe run lies under the keel ladder's feed drops");
bathyarch.keelPipes(root, rust, {
  pipes: [
    ['s', 1],
    ['p', -1],
  ].map(([side, sgn]) => [
    `pipe_run_${side}`,
    PIPE.r,
    PIPE.x[1] - PIPE.x[0],
    seat(root, 'pressure_hull', [(PIPE.x[0] + PIPE.x[1]) / 2, 0, sgn * PIPE.z], { stand: PIPE.r - PIPE.sink, drop: true }).at,
  ]),
  cut,
});

// "A sail aft with a plane a side": on the crown, its cap flush with its
// walls so the ports' tops show.
const SAIL = { x: [-38, -27], width: 5, height: 8.5 };
const SAIL_CHAMFER = 1.5;
const SAIL_CAP = 0.5;
const SAIL_TOP = bathyarch.sail(root, { wall: grey, cap: black, plane: grey }, {
  ...SAIL,
  foot: CROWN - 0.2,
  chamfer: SAIL_CHAMFER,
  cap: { t: SAIL_CAP, over: 0 },
  planes: { x: -32, y: CROWN + 5, size: [3.4, 0.4, 3] },
});
// The asset number, a hazard stripe across both of the sail's walls abaft
// the planes, 0.05 m proud of each: the bow shoulders the family stencils lie under
// the ladders here, so it is on the sail, as the Beacon's and the Caisson's.
const STENCIL = { x: -35.8, length: 2.2 };
if (STENCIL.x - STENCIL.length / 2 < SAIL.x[0] + 0.2 || STENCIL.x + STENCIL.length / 2 > SAIL.x[1] - SAIL_CHAMFER - 0.2)
  throw new Error("furnace: the sail's stencil runs past the wall's straight run");
add(root, 'stencil_sail', box(STENCIL.length, 0.7, SAIL.width + 0.1), amber, [STENCIL.x, CROWN + 2.4, 0]);

// "Ballast tanks under the turn of the hull inside its plan": a drum a side
// on the lower shoulder abaft the banks' knees, outboard of the skeg.
bathyarch.keelTanks(root, { grey, rust }, {
  on: 'pressure_hull',
  r: 2.0,
  sink: 0.6,
  cap: { length: 2.5, tip: 0.6, sink: 0.3 },
  tanks: [
    ['s', -21, 42, [-6.5, 9.5]],
    ['p', -21, 42, [-6.5, -9.5]],
  ],
  cut,
});

// "Two shrouded screws abreast under the stern abaft a skeg, a rudder abaft
// each, inside the hull's length": the block hangs from the keel flat under
// the parallel body's after end, the hubs run into its after face, and each
// ring hangs from the flat, its crown let into the plate; the builder
// refuses one that is not. The flat is the parallel body's: under the
// stern's taper the keel rises, and a ring there would hang clear of it.
const SCREW = { x: -49.6, z: 4, R: 2.6, tube: 0.35 };
bathyarch.skegScrews(root, { block: rust, ring: grey, hub: black, blade: black, rudder: grey }, {
  block: { x: [-48, -36], half: 5.4, y: [-CROWN - 5.5, -CROWN + 0.5] },
  screws: {
    x: SCREW.x,
    y: -CROWN + 0.05 - SCREW.R - SCREW.tube,
    z: [-SCREW.z, SCREW.z],
    under: { y: -CROWN, half: hull.flat, x: HULL.x },
    shroud: { R: SCREW.R, tube: SCREW.tube },
    hub: { x: [-51.2, -47], r: [0.5, 1.1] },
    blades: { x: SCREW.x - 0.2, count: 3, size: [0.5, 5.2, 0.3] },
  },
  rudders: { x: [-56.5, -52.2], y: [-CROWN - 5.3, -TAIL.half[1] - 0.15], z: [-SCREW.z, SCREW.z], t: 0.5, stern: STERN },
  cut,
});

// The patchwork, in value. On the flanks all of it is abaft the banks:
// "abaft the banks the flanks carry plate and nothing else". On each flank
// plates over a rivet row, no two alike port and starboard and none across
// a frame; on each shoulder plates inboard of a rivet row down its outboard
// edge. Three plates lie beside the banks: one on each shoulder inboard of
// its bank, and one on the crown below.
const clearOfFrames = (x) => !FRAME.x.some((f) => Math.abs(f - x) < 1.2);
bathyarch.beamPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['flank_plate_s0', 'grey', [14, 3.8], [-19.5, 0.2], 1],
    ['flank_plate_s1', 'rust', [9, 3.4], [-40, -0.1], 1],
    ['flank_plate_p0', 'rust', [12, 3.6], [-19, 0.1], -1],
    ['flank_plate_p1', 'grey', [10, 3.6], [-41, 0.3], -1],
    ['flank_plate_p2', 'grey', [5, 3], [-2, 0.4], -1],
  ],
});
const RANK = Array.from({ length: 9 }, (_, i) => -46 + i * 6).filter(clearOfFrames);
bathyarch.beamPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_s${i}`, 'grey', [0.7, 0.7], [x, -2.5], 1]),
    ...RANK.map((x, i) => [`rivet_p${i}`, 'grey', [0.7, 0.7], [x, -2.5], -1]),
  ],
});
bathyarch.deckPlates(root, { grey }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ...RANK.map((x, i) => [`rivet_us${i}`, 'grey', [0.7, 0.7], [x, 11.2]]),
    ...RANK.map((x, i) => [`rivet_up${i}`, 'grey', [0.7, 0.7], [x, -11.2]]),
  ],
});
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.3,
  plates: [
    ['shoulder_plate_s0', 'grey', [9, 3], [-20, 8.2]],
    ['shoulder_plate_s1', 'rust', [6, 2.8], [-44, 8]],
    ['shoulder_plate_s2', 'rust', [5, 2.6], [12, 7.8]],
    ['shoulder_plate_p0', 'rust', [8, 3], [-15, -8.1]],
    ['shoulder_plate_p1', 'grey', [7, 2.8], [-42, -8.3]],
    ['shoulder_plate_p2', 'grey', [4, 2.6], [15, -7.9]],
  ],
});

// The crown's flat: two patches, four seams and the one dogged crew hatch
// between the sail and the pump casing and abaft the sail; a third patch
// between the pipe runs ahead of the casing; and a patch on the casing's
// own crown.
bathyarch.deckPlates(root, { grey, rust }, {
  on: 'pressure_hull',
  t: 0.25,
  plates: [
    ['crown_patch_0', 'grey', [4, 3], [-22.2, 1.4]],
    ['crown_patch_1', 'rust', [4, 2.6], [-44.5, -1.6]],
    ['crown_patch_2', 'rust', [3.6, 2.4], [10.5, -0.4]],
  ],
});
bathyarch.plateSeams(root, rust, { on: 'pressure_hull', name: 'crown_seam', stations: [-48.5, -40.5, -25.2, -19.2], length: 9, w: 0.4, h: 0.25 });
bathyarch.deckHatches(root, { hatch: grey, wheel: rust }, {
  on: 'pressure_hull',
  r: 1.0,
  h: 0.35,
  wheel: { R: 0.6, t: 0.1 },
  hatches: [['crew_hatch', [-22.2, -2.6]]],
  cut,
});
bathyarch.deckPlates(root, { rust }, {
  on: 'pump_casing',
  t: 0.25,
  plates: [['casing_patch', 'rust', [4, 2.4], [-7, 0.7]]],
});

// "The sail's ports boxed out of its walls": three a side under the cap. A
// port is boxed out of a wall's straight run, which ends where the fore
// corners' chamfer begins (the Bulwark's guard, #2030 review).
const PORT_LAND = 0.2;
const SAIL_PORTS = [-36.3, -33.25, -30.2];
const SAIL_PORT = [1.8, 1.1];
for (const x of SAIL_PORTS)
  if (x - SAIL_PORT[0] / 2 < SAIL.x[0] + PORT_LAND || x + SAIL_PORT[0] / 2 > SAIL.x[1] - SAIL_CHAMFER - PORT_LAND)
    throw new Error(`furnace: a sail port at ${x} runs past the wall's straight run`);
bathyarch.beamPlates(root, { lampM }, {
  on: 'sail',
  t: 0.5,
  plates: [
    ...SAIL_PORTS.map((x, i) => [`sail_port_s${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.9], 1]),
    ...SAIL_PORTS.map((x, i) => [`sail_port_p${i}`, 'lampM', SAIL_PORT, [x, SAIL_TOP - SAIL_CAP - 0.9], -1]),
  ],
});

// "Two raised vent gratings on the stern's lip, and one mark at the bow":
// the gratings on the stern's crown, inside its flat where it is narrowest;
// the lamp on the bow's crown to starboard, in the water between the keel
// ladder and the starboard one, where nothing lies over it.
const VENT = { size: [2.2, 0.9, 2.4], x: -55.8, z: 2.1 };
const flatAt = (x) => hull.flat * (1 + ((TAIL.half[0] / FLANK - 1) * (HULL.x[0] - x)) / TAIL.length);
if (VENT.z + VENT.size[2] / 2 > flatAt(VENT.x - VENT.size[0] / 2) || VENT.x - VENT.size[0] / 2 < STERN)
  throw new Error("furnace: a vent grating overhangs the stern's crown");
bathyarch.seatedLamps(root, vent, {
  on: 'pressure_hull_stern',
  lamps: [
    ['engine_vent_s', VENT.size, [VENT.x, VENT.z]],
    ['engine_vent_p', VENT.size, [VENT.x, -VENT.z]],
  ],
});
const BOW_LAMP = { size: [1.2, 0.4, 2.2], x: 33, z: 3.2 };
const overLadder = (z) => LADDERS.some(([, lz]) => Math.abs(z - lz) < LINE.dz + LINE.r + 0.1);
if (overLadder(BOW_LAMP.z - BOW_LAMP.size[2] / 2) || overLadder(BOW_LAMP.z + BOW_LAMP.size[2] / 2) || overLadder(BOW_LAMP.z))
  throw new Error('furnace: the bow lamp lies under a ladder');
if (BOW_LAMP.x - BOW_LAMP.size[0] / 2 < GANTRY.fwd + GANTRY.beam / 2 + 0.5 || BOW_LAMP.x + BOW_LAMP.size[0] / 2 > FACE)
  throw new Error("furnace: the bow lamp lies under the gantry's forward beam or off the bow face");
bathyarch.seatedLamps(root, lampM, { on: 'pressure_hull_bow', lamps: [['bow_lamp', BOW_LAMP.size, [BOW_LAMP.x, BOW_LAMP.z]]] });

// Metre-true as drawn: 115 from the pressure hull's stern face to the
// burner hoods' forward edges, so the scale this returns is 1 and the root
// carries nothing.
const k = metreTrue(root, L, { drawn: L });
if (Math.abs(k - 1) > 1e-6) throw new Error(`consortium_furnace: root scale ${k}, expected 1`);

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^(frame_(leg|beam|cross|brace)|ladder_chord|burner_(hood|cheek)|gas_(flask|head))/);
bathyarch.assetNumber(root, '115', {
  deck: { on: ['pump_casing', 'casing_patch'], at: [-9.7, 0.2], tall: 6.4 },
  starboard: { on: 'pressure_hull', at: [-2.7, 0.2], tall: 5 },
  port: { on: ['pressure_hull', 'flank_plate_p2'], at: [-2.7, 0.2], tall: 5 },
});

await exportGlb(root, 'furnace-bathyarch.glb', { trim: bathyarch.TRIM });
