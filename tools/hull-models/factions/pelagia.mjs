/**
 * The Pelagia Commune — the Veil's shape language.
 *
 * "Organic, curved, asymmetric — silhouettes read as leaves, seed-pods and
 * swimming things. Grown chitin-and-algae composite hull with growth rings and
 * living bioluminescent veins; nothing is painted" (docs/asset-prompts-3d.md,
 * Block 2).
 *
 * The vocabulary is read off the Sower, the Spinner and the Harvester, whose
 * node names are the parts list (the Spinner's and the Harvester's as
 * their approved exports had them; #2028 rebuilt both, the Spinner with
 * one forked `tail_flukes` and no blade, the Harvester as one `pod_body`
 * with a `dredge_fan` across its bow, a `cargo_lobe_*` on each flank and
 * one `drive_paddle`):
 *
 *   Sower      bloom_bed · bed_underside · rib_0..6 · rib_vein_0..6 · bladder ·
 *              bladder_ring_0..1 · bud · seed_pod_0..5 · pod_cap_0..5 · stem ·
 *              stem_ring_0..2 · stem_keel · caudal_p/s · leaf_tip ·
 *              edge_light_p0..2/s0..2 · stem_light
 *   Spinner    pod_body · growth_ring_0..2 · mine_sac_0..3 · sac_bud_0..3 ·
 *              pectoral_p/s · fluke_p/s · dorsal_blade · spinneret · nav_bow ·
 *              nav_dorsal · dorsal_vein
 *   Harvester  hull · cargo_lobe_port/starboard · growth_ring_1..5 ·
 *              baleen_plate_1..7 · feed_tendril_* · paddle_* · tail_fluke_*
 *
 * Three rules fall out of those, and they are what this module holds rather
 * than any one hull:
 *
 * - **Beam is body, not wing.** Where the Order carries its width in a planar
 *   wing off a spar, the Commune's width *is* the hull — a pod swollen at the
 *   waist, a leaf spread flat — and every body is squashed, wider than it is
 *   tall (the Spinner's spindle is 12.0 m across and 8.4 m tall; the Sower's
 *   bladder 18 m by 9). A round section reads as a machine; a flattened one as
 *   a swimming thing. `squash` is therefore a parameter on every body here.
 * - **Grown, so nothing is quite regular.** Rings and pods differ in size from
 *   one to the next; pods sit where they grew, never in a rank; the
 *   Harvester's growth rings each tilt a few degrees off square. The series
 *   are still loops — they just carry a wobble, and the builders refuse a
 *   mirrored pair where the model shows the navy growing each side its own way.
 * - **Light is a vein, not a lamp.** The Commune has the lowest SIG in the
 *   game, so its lit parts are a thread along a rib, one bud at the node, a
 *   nav mark: flat strips on upward faces, because the maps are top-down
 *   (kit.mjs). The Sower's whole resting light is seven strips and a bud.
 *
 * Pod and ring facet counts are the approved models' own and stay low: the
 * style asks for something grown and faceted, not a smooth render.
 */
import {
  THREE,
  clad,
  lamp,
  hex,
  add,
  box,
  cyl,
  torus,
  plan,
  loft,
  sweep,
  uvAlike,
  bothSides,
  polar,
  part,
  drawn,
  capsule,
  group,
  pointLight,
  sidedPost,
  xLong,
  zLong,
  eulerXYZ,
  seat,
} from '../kit.mjs';
import { facetsFor, orbFacets, ringsOf, ORB_FLOOR } from '../facets.mjs';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TAU = 2 * Math.PI;

/**
 * The Commune's palette: one factory a material name, for every model of
 * the navy (#888, Phase 6 of #540). The recolour throws a model's hue away
 * and keeps the ratio between its materials and the metalness and
 * roughness they were authored at (rosterModels.ts `recolor`, gate 4), so
 * one name at two finishes is two different surfaces on two hulls a player
 * sees side by side — "one name, one value, across a navy",
 * docs/asset-prompts-3d.md Block 2b rule 3, which finishes.mjs measures
 * over the committed files. Until #888 this module held a table per
 * authoring pass — `scoutInk`, `fleetInk`, `structureInk`, `bastionInk`,
 * `worksInk`, `veilInk`, `submersibleInk` — each a copy of its export's own
 * values, and eight names split. Re-finishing the navy is one edit here
 * now, and check.mjs compares the finish under the name, so an edit here
 * that is not re-run through every script fails.
 *
 * The values are the hulls' — the Sower's pass, which fourteen models
 * carried — and where a name was split the other passes were brought onto
 * them (Block 2b, "One name, one value — held since #888": "the hull value
 * is canonical"):
 *
 * - `chitin_hull`, `growth_ridge`, `algae_membrane`: the Corvette, the
 *   Cruiser and the Harvester carried a glossier r184 finish — chitin at
 *   0.2 metal and 0.28 rough, the ridge #14332A at 0.12 and 0.45, the
 *   membrane at 0.15 and 0.32 — and the Light Scout a third: 0.05 and
 *   0.55, #14332A at 0.03 and 0.7, 0.04 and 0.5. All four now carry the
 *   Sower's.
 * - `algae_membrane` is single-sided. Those four had it two-sided, and no
 *   membrane part on any of them is an open sheet: every blade, pectoral,
 *   paddle and fluke is a `membranes` extrusion, 0.028 to 0.035 units thick
 *   with both caps, so one side shows no hole (#878 is the open-sheet
 *   case). The fourteen others were single-sided already, so the value the
 *   hulls carry is also the one the geometry needs. The three #2028
 *   rebuilt — the Scout, the Corvette and the Cruiser — carry `leafFin`
 *   and `tailFluke` plates instead, 0.3 to 0.6 m thick and closed alike.
 * - `bio_light` sits on the navy's near-black base, #0A1A08 at 0.4 rough
 *   (kit.mjs `lamp`). Those four carried the token as its own base,
 *   #8FE36B at 0.35, which made a lamp's *base* the brightest colour on the
 *   Harvester and the Scout and so the anchor the conn view set their
 *   whole cladding register by; the membrane is now, as on the Spinner,
 *   the Glider, the Drifter and the Weaver, the other four hulls with no
 *   spore pod, whose register the two now match exactly (the Sower and
 *   eight more hulls anchor on `spore_pod`, and the Submersible with them
 *   since #891). The light is untouched: same emissive, each model's own
 *   strength. Since #891 it is the token's lamp on every model but for
 *   the Cruiser's frill: the structures' `biolight_green` (#14351A at
 *   0.35), the Submersible's `biolum-vein` (#14301A), the Veil's
 *   `bio-vein` and `bio-vein-dim` (#0F2A12 at 0.45 and 0.5) and the
 *   Cruiser's `bio_vein_lit` (#2A4A20, a green rather than a near-black)
 *   were one light on four bases under five names, and are this one on its
 *   hull base, each file's strength kept — the Veil carries it at 2.2 on
 *   the breathing lines and the crown's vein ring and 0.9 on the stalk
 *   tips and the other three rings (the rings lit again by #893), the
 *   Cruiser at 1.6 on the buds and 1.5 on its growth layers' vein rings
 *   (the lit rings and flank veins, before #2028 rebuilt it): one fixture
 *   at two loudnesses in one file.
 * - `algae_hull` is a structure name on no hull. The Bastion, the Foundry
 *   and the Refinery carry the algae token #1FA67A at 0.08 and 0.6; the
 *   Sentinel Turret carried #14664C at 0.62, a shade the docs do not name.
 *   Three models against one and the token against a derived shade: the
 *   turret moved. Their lamp, `biolight_green`, was the same story on a
 *   #14351A base against the turret's #123018, settled the same way; it
 *   is `bio_light` since #891 (above).
 * - `algae-teal` and `spore-pale` were two of the ten hyphenated names
 *   the r184 pass gave the Abyssal Submersible and the Spore Veil, and the
 *   two that split: #888 brought the Veil onto the Submersible's 0.1 / 0.7
 *   and 0.05 / 0.65 and left the ten their names, a fold being a finish
 *   decision of its own. #891 made it. Every one of the ten that shares
 *   its hex with a name of the navy's is that name, at the hulls' value or
 *   the structures' where the structures have a name of their own:
 *   the Submersible's `chitin-hull`, `algae-teal`, `spore-pale` and
 *   `biolum-vein` are `chitin_hull`, `algae_membrane`, `spore_pod` and
 *   `bio_light`; the Veil's `deep-chlorophyll` and `algae-teal` are the
 *   structures' `deep_chlorophyll` and `algae_hull`, its `spore-pale` is
 *   `spore_pod`, and its `bio-vein` and `bio-vein-dim` are `bio_light`
 *   (`bio-vein` was never `bio_vein`, the token against the Sower's
 *   #5FAE42 — it was `bio_light` under another name). Three keep their
 *   value and lose the hyphen: `growth_ring_dark` and `algae_teal_dark`,
 *   hexes of their own (the rings' #123C2E sits a shade off `growth_ridge`'s
 *   #14382C and stays, the rule being by hex), and `spore_haze`, a fixture
 *   of its own whose hex is `bio_light`'s light. In the same
 *   change `spore_pale`, the structures' name for the spore token at
 *   exactly `spore_pod`'s value, folded onto it.
 *
 * No lamp changed colour, so no strength moved. Every lamp takes
 * `intensity`, the `KHR_materials_emissive_strength` the file carries, and
 * each script passes its model's own: it is the one knob that reaches the
 * conn view — the bake calibrates a map's energy onto E(SIG) whatever the
 * file says, but the conn view keeps a lamp's authored strength as its
 * resting one (rosterModels.ts `applyLiveGlow`) — so a hull the block calls
 * *faint* has to be faint in the file. The default is the kit's 1, which
 * the Sower's pass burns at; the Drifter's seams and the Glider's wing veins
 * burn at 0.2, the shared kinds at 0.9 to 1.6 (the Submersible at 1 since
 * #2028, with its `bio_vein` at 0.35; its approved export burned at 2.2) and
 * the structures at 0.35 (the Veil's haze) to 3.84 (the Foundry's forge).
 *
 * The four tokens are docs/art-direction.md's; where a model needed a
 * colour the docs do not name, that model's own hex, exactly (kit.mjs
 * `hex`). `bio_vein`'s #5FAE42 is the Sower's own — a hue of its own, not
 * the biolight token dimmed (its linear channels are 0.42, 0.55 and 0.37
 * of the bud's) — which is the difference between a thread along a rib and
 * a bud. `bio_vein_unlit` is the vein family's *unlit* finish: `bio_vein`'s
 * base worn as cladding, at the lamp's own roughness, by a part the block
 * lights only in a later band — the Glider's tail veins, which light only
 * while the drive turns and are built with it cut. A lamp dark at rest is
 * a lamp this pipeline never shows (docs/models-plan.md §3.2), so the part
 * carries the family's base and no emissive, as the Directorate's
 * `biolight_unlit` does on the Verger's bay doors (#783).
 *
 * The structures carry their own names rather than a dimming factor on
 * the hulls', because "nearly black — an ambush predator, navigation marks
 * only until it fires" (the Sentinel Turret block) is not the same
 * darkening in each navy: `deep_chlorophyll` is the chitin hex at 0.1 and
 * 0.65 and `grown_steel` the fitted things — collars, pipes, tanks. The
 * works' two lamps of the spore token, `forge_light` ("the forge light
 * across the bay and at its mouth") and `floodlight_pale` ("floodlit
 * working surfaces"), are polished to 0.3. The Cruiser's `sensor_frill_lit` is its
 * own: a lit membrane on a green of its own, two-sided like the sheet it
 * is, so a lit sheet rather than a lamp on a base. The Veil's `spore_haze`
 * is the one translucent material on any Commune model — the token as its
 * own base at 0.16 opacity, blended, rough 1, "exhaling a faint haze" —
 * and keeps that base, being a glow with nothing under it rather than a
 * lamp on a base: the one lamp in the navy whose base is its own light,
 * left so on purpose where #891 moved every lamp that sat on a token
 * (Block 2b records it).
 */
export const ink = {
  // The hulls — the Sower's pass, on eighteen models.
  chitinHull: () => clad('chitin_hull', hex('#0B241E'), 0.08, 0.6),
  growthRidge: () => clad('growth_ridge', hex('#14382C'), 0.1, 0.65),
  algaeMembrane: () => clad('algae_membrane', hex('#1FA67A'), 0.05, 0.55),
  sporePod: () => clad('spore_pod', hex('#E8F0A3'), 0.05, 0.5),
  bioVein: (intensity = 1) => lamp('bio_vein', hex('#5FAE42'), hex('#061206'), 0.4, intensity),
  bioVeinUnlit: () => clad('bio_vein_unlit', hex('#061206'), 0, 0.4),
  // The token's lamp, on every model since #891 (the header).
  bioLight: (intensity = 1) => lamp('bio_light', hex('#8FE36B'), hex('#0A1A08'), 0.4, intensity),
  // The Cruiser's own (the header).
  sensorFrillLit: (intensity = 1) => {
    const m = lamp('sensor_frill_lit', hex('#8FE36B'), hex('#3F6B2E'), 0.4, intensity);
    m.side = THREE.DoubleSide;
    return m;
  },
  // The structures: the turret, the Bastion and the two works.
  deepChlorophyll: () => clad('deep_chlorophyll', hex('#0B241E'), 0.1, 0.65),
  grownSteel: () => clad('grown_steel', hex('#22302C'), 0.35, 0.45),
  algaeHull: () => clad('algae_hull', hex('#1FA67A'), 0.08, 0.6),
  forgeLight: (intensity = 1) =>
    lamp('forge_light', hex('#E8F0A3'), hex('#2E3A16'), 0.3, intensity),
  floodlightPale: (intensity = 1) =>
    lamp('floodlight_pale', hex('#E8F0A3'), hex('#3A3F1E'), 0.3, intensity),
  // What the r184 pass's names left once #891 folded the rest (the
  // header): the Abyssal Submersible's dark growth rings and the Spore
  // Veil's dark teal and its haze — hexes nothing else in the navy carries,
  // at the files' values, without the hyphens.
  growthRingDark: () => clad('growth_ring_dark', hex('#123C2E'), 0.1, 0.85),
  algaeTealDark: () => clad('algae_teal_dark', hex('#11563F'), 0.05, 0.8),
  sporeHaze: (intensity = 1) => {
    const m = lamp('spore_haze', hex('#8FE36B'), hex('#8FE36B'), 1, intensity);
    m.transparent = true;
    m.opacity = 0.16;
    return m;
  },
};

/**
 * The Commune's skin, as the trim sheet kit.mjs `exportGlb` lays a hull
 * over (trim.mjs `grown`, #1110): "grown chitin-and-algae composite hull
 * with growth rings ... nothing is painted" (Block 2), said in luminance
 * alone. There is no plate on it. A grown composite has no butt, lap or
 * rivet, so the sheet draws growth increments along each strake — lines of
 * constant v, which the layout runs along a round part's axis and across a
 * flat part's shorter extent, so one line is a ring round a stem, a pod, a
 * ridge or an orb (`grownBody` keeps its sphere's type and unrolls) and a
 * vein along a leaf's span. Four a 6 m strake, the facet rule's own
 * increment of a metre and a half (`facets` below), each up to 0.3 of its
 * pitch either way off its station by hash (`jitter` 0.6 is the whole
 * range) and wandering 0.5 m across the strake on 4 m
 * cells — a line at a regular pitch is ruled paper, and a ring at every
 * station is the segmented worm kit.mjs `loft` warns of — 0.15 m wide at
 * 0.84 of the light, with about one in four a heavier check, 0.5 m at
 * 0.25: the mark that has to read at the conn view, where the fine lines
 * mipmap to a tone. It was 0.3 m at 0.55, the Order's 0.2 m hairline the
 * measure, until the owner's close frames: at the view's nearest zoom,
 * about 5 px/m, that moved 45 pixels of a 50,700-pixel crop of the Reed
 * from above by over 16 levels of luma and no ring read, because `chitin_hull` is nearly
 * black at rest (the block) and a sheet can only darken what the ink
 * already has — on a dark ink a ratio buys half the levels it buys the
 * Order's pale alloy. 0.5 m at 0.25 is two and a half pixels of ring cut
 * to a quarter, 113 pixels over 16 levels, and the rings read on the stem
 * between the nodes and as lines along the leaves, the fine lines still a
 * tone (#1107: a mark is drawn for the camera that reads it;
 * docs/screenshots/issue-1110/conn-view.png has the three frames). The pitch
 * in metres is the part's, since
 * the layout's bands stop at eight strakes: the Reed's 60.5 m stem carries
 * 1.9 m increments and its two rings, 1.1 and 1.2 m along it, about
 * 0.3 m, a tone. The hero rings stay geometry — `growthRings`,
 * `grownRings`, `drumRings` — as the Klaxon's `rivetRows` stand over its
 * drawn rivets: the Reed's two, on a 0.5 m tube, are over twice the drawn
 * check, though the Runner's, on a 0.22 m tube, are finer than it. 0.03 of tone keyed on the
 * increment, so the one step falls on a line and never on a strake's
 * edge; 0.04 of mottle in two octaves from 8 m, the slow variation that
 * reads at range; 0.01 of grain. The plate is 16 m and the wrap 32.
 * Nothing on this sheet is a joint, so the plate is two things only: the
 * count a round part unrolls at (every round part on the Reed is one
 * plate, half a wrap) and the period of what varies along u — the
 * wander's four cells of 4 m, the mottle's two of 8 m and five of 3.2 m —
 * which is what closes a one-plate unroll on itself (trim.mjs `grown`).
 * It was the Directorate's 8 m, with the fields repeating a wrap, until
 * the review found the stem's unroll edges meeting half a field out of
 * phase, 51 levels apart in the eight-strake band, a row of dark diamonds
 * down the port beam; and at 8 m with the fields a plate the coarse mottle
 * would be one cell, which `valueNoise` draws flat along u. Sixteen keeps
 * every cell the size its key says, and a 16 m repeat is under one and a
 * half periods along the 21.5 m starboard leaf.
 *
 * The mean is 0.875 in linear light (sheets.mjs reports it): over the
 * Klaxon's riveted 0.857, under the Order's polished 0.899 and the
 * Directorate's 0.938, which is where a skin that is nearly black at rest
 * and girdled by a dark ring every few metres belongs on the register the
 * conn view puts a navy on (rosterModels.ts `CLADDING_CEILING`) — a grown
 * composite is matte, its checks cut deeper than the Klaxon's laps at 0.4
 * and twice as wide, and nothing else on it is a joint. It was 0.903 at
 * the shallower check; the drop is the checks alone, and the register
 * moves by an eighth rather than a tenth. `mirror` is off: the Commune
 * refuses a mirrored pair (the header), its leaves alternate and its wing
 * is to starboard, so a
 * layout that lands port as starboard turned over would be the Order's
 * symmetry on a hull grown to have none, and nothing on the sheet is keyed
 * on a band's middle. `untagged` keeps the sheet off `bio_vein_unlit`, the
 * vein family's base worn by a lamp the block lights in a later band
 * (`bioVeinUnlit`), as the Order leaves `crystal_seam_unlit` bare, and off
 * `grown_steel`, the structures' fitted collars, pipes and tanks, the one
 * thing on a Commune model that is not grown; the lamps are never tagged
 * (trim.mjs) and `spore_haze` is blended. `name` is the file sheets.mjs
 * draws (packages/frontend/src/assets/trim/pelagia.png) and the tag a
 * laid-out material carries. The Reed is the first hull on it; a second
 * script passes the same table.
 */
export const TRIM = {
  name: 'pelagia',
  pattern: 'grown',
  size: 512,
  strakeM: 6,
  plateM: 16,
  light: 0.98,
  increments: 4,
  jitter: 0.6,
  ringM: 0.15,
  ring: 0.84,
  checkM: 0.5,
  check: 0.25,
  checkEvery: 4,
  wanderM: 0.5,
  wanderCellM: 4,
  tone: 0.03,
  mottle: 0.04,
  mottleM: 8,
  grain: 0.01,
  samples: 4,
  mirror: false,
  untagged: ['bio_vein_unlit', 'grown_steel'],
};

/**
 * The Commune's surfaces: one tiling relief for each of its four clad
 * materials, worn at the High graphics quality (#1811; surface.mjs draws
 * them, surfaces.mjs writes them into the client's assets, and
 * docs/art-direction.md "What is built at High" says where they stand).
 *
 * #1802's Blender spike baked these four fields onto one Corvette, a map a
 * hull (tools/hull-models/blender/pelagia.py). They are the same four here,
 * said as tiles: what the navy's block names for the skin is "growth rings
 * and living bioluminescent veins" (docs/asset-prompts-3d.md, the Pelagia
 * FACTION block), so the chitin is a leaf's venation over growth lines, and
 * every vein is relief that emits nothing. A vein that glowed would be a
 * lamp, and gate 3 counts lamps.
 *
 * Heights are the spike's, in metres, and what moved is what a tile needs.
 * Every count is a whole number a tile, so each field closes on itself: the
 * laterals every 5.33 m where the spike's left the midrib every 5.5, the
 * growth lines every 0.89 m for its 0.9, the ridge's rings every 0.53 m for
 * its 0.55. The spike found its back and its keel from the hull's own
 * section. A tile cannot, so the midrib runs down `v` 0, which is the
 * centreline of a model seen from above and from ahead and its axis seen
 * from the side: down the back, and down the bow and the stern. Along each
 * flank it was a line no hull has, so a face that looks abeam reads the
 * skin's second image, the same leaf from its margin with no midrib
 * (surface.mjs `veined`, #1844). A wide deck takes another every 16 m.
 *
 * A fin's rays ran along a chart of that fin. Here they stand square to the
 * keel, which is root to tip on a fin that stands square off it, and wander
 * a quarter metre so two fins do not rule alike. On a raked blade they
 * crossed the fin (#1844), so the membrane's row names a `blade`: a part at
 * most `thick` of its depth through and at least `long` depths long. The
 * client finds one by its shape and reads the tile along its length
 * (packages/frontend/src/game/navySurface.ts `bladeFrame`).
 *
 * A part's length is root to tip when it is rooted at one end, and that is
 * every long fin in the roster: the leaves `membranes` cuts, 2.7 depths and
 * up, the Reed's and the Runner's leaves, the Glider's wings, the tails,
 * and the leaves `leafFin` draws from the Corvette's pectorals at 2.45
 * (the Chorister's flukes, swept `fins` at 2.49, were the next until
 * #2028 grew it two `leafFin` leaves, 2.55 and 3.60). What is rooted
 * along its length is short: the trim vanes `trimVanes` cuts, 1.8 and
 * under, where square to the keel is
 * right already. So is a fluke as wide as it is long, the Drifter's at
 * 2.0, and so read the Verger's two paddle leaves at 1.8, which are rooted
 * at one end (hulls/verger-pelagia.mjs says so). `long` stands in the
 * widest gap the roster's thin parts leave between the two, from the Lure's fan
 * blades at 2.04 to the Corvette's pectorals, so no part sits on it: 25 of
 * the navy's 140 membrane parts are blades, counted off the committed
 * models on 4 December 2026 (#2028; 28 of 161 before its third instalment
 * rebuilt the Harvester, the Submersible and the Bower: the Harvester's
 * paddle reads 1.39 and the Bower's fluke 2.01, the Submersible's
 * flippers 3.62 and 3.94; 25 of 146 before the Chorister and the Acolyte,
 * two blades for two on the first and none on the second, whose pads
 * are ridge). A quarter of the depth through takes
 * every plate, 0.19 at most, and leaves a tendril, which is a third.
 *
 * Every texel is 3.1 cm: the hull's skin at 512² over 16 m, since it is most
 * of what a camera sees of a hull, and the other three at 256² over 8 m.
 * `slope` is the steepest rise a channel can hold, set a little over each
 * field's own steepest so none is clipped (test/surface.test.mjs).
 */
export const SURFACE = {
  name: 'pelagia',
  materials: {
    chitin_hull: {
      pattern: 'veined',
      size: 512,
      tileM: 16,
      slope: 1.2,
      laterals: 3,
      rake: 0.7,
      taper: 0.45,
      lateralM: 0.08,
      lateralHalfM: 0.3,
      midribM: 0.1,
      midribHalfM: 0.4,
      wanderM: 0.45,
      wanderCells: 4,
      net: [8, 12],
      netJitter: 0.8,
      netM: 0.011,
      netHalfM: 0.09,
      growthLines: 18,
      growthM: 0.006,
      driftRad: 2.2,
      driftCells: 5,
      pitM: 0.01,
      pitCells: 40,
    },
    growth_ridge: {
      pattern: 'banded',
      size: 256,
      tileM: 8,
      slope: 1.6,
      bands: 15,
      bandM: 0.022,
      driftRad: 1.2,
      driftCells: 4,
      fibre: [32, 5],
      fibreM: 0.035,
    },
    spore_pod: {
      pattern: 'pored',
      size: 256,
      tileM: 8,
      slope: 0.8,
      mottleM: 0.015,
      mottleCells: 16,
      pores: [24, 24],
      poreJitter: 0.7,
      poreM: 0.012,
      poreHalfM: 0.09,
    },
    algae_membrane: {
      pattern: 'rayed',
      size: 256,
      tileM: 8,
      slope: 1,
      rays: 6,
      rayM: 0.07,
      rayHalfM: 0.22,
      wanderM: 0.25,
      wanderCells: [3, 4],
      webs: 32,
      webM: 0.003,
      blade: { thick: 0.25, long: 2.35 },
    },
  },
};

/**
 * The Veil's facet rule and panel bands (docs/asset-prompts-3d.md Block 2c,
 * #919; `tools/hull-models/facets.mjs` is the measure). A grown thing adds
 * the same increment whatever its size — a growth ring is the width it is on
 * a bud and on a bladder — which is what a chord rule says, so this is the
 * navy where the rule is most literally the law. The increment is a metre
 * and a half: the Sower's ribs, bud, stem and seed pods and the Spinner's
 * sacs are cut between one and two metres a facet; its bladder and pod carry
 * the same counts on a bigger body, at two to three and a half, which is the
 * count language the rule replaces. Any count — no jig closes a grown ring
 * in pairs, and the Bower's and the Blight's stalks are seven-sided on
 * purpose. Five is the floor, the living number: five petals, five arms, the
 * Harvester's tendrils — the count a stalk shares with a Directorate spine
 * under a metre and a third of radius, the lattice above it being where the
 * two part. Sixteen is the ceiling, the roundest rim in the roster — under
 * three's own 32, which is the smooth render the header above refuses — and
 * it is 16 rather than 24 or 30 for gate 6 (docs/graphics-standards.md §6):
 * an orb's triangles go as the square of its count, and the own force on
 * screen had about 112k triangles once the environment props' 105k and the
 * terrain's 33k were out of the frame's 250k (400k since #1027, for forty
 * berths of hulls rather than five). Every model rebuilt at the
 * rule's counts, a dozen of the navy's structures and its five largest hulls
 * come to 181k at a ceiling of 24, 127k at 18 and 107k at 16 (Block 2c,
 * "What the rule costs"); the structures alone, 35k today, are 110k at 24
 * and 62k at 16. No sections: nothing grown is a prism, and a quill is a
 * thorn cut on the floor. The rule does not reach a table, a `grownBody`
 * orb that is its export's own vertices: re-cutting one is a different
 * hull, so the measure named it and the pass left it. The Light Scout's,
 * the Corvette's, the Cruiser's and the Harvester's were tables until
 * #2028 rebuilt all four on `podBody`, at the rule, and the Bower's
 * formula with them; no committed hull carries one now.
 *
 * Panels: a Commune hull is few, large parts — a leaf is one plate, a pod one
 * orb, a fin one membrane — so its median part from above is bigger than its
 * facet says, a metre and a half to five. A structure's band is the hull's at
 * the chart's ratio of densities, 4 to 1.5 px/m, rounded to the half metre —
 * a judgement, and Block 2c says what it rests on. The panel pass (#919)
 * brought the five models outside the bands inside them with the two
 * divisions a grown hull has — a nub, bud, knot or mat standing proud of
 * the skin it grew from, and a growth ring round a drum — through
 * `grownNubs` and `drumRings` ("Panels", below), never a coplanar split,
 * and each model's header says where.
 */
export const facets = { chordM: 1.5, min: 5, max: 16, step: 1, sections: [] };
export const panels = { hull: [1.5, 5], structure: [4, 13.5] };

/**
 * The rule as a builder asks it (#919; bathyarch.mjs and hadron.mjs `cut`
 * are the same shape): every round part in this module takes its count from
 * here, so re-faceting the navy is the one line above. `m` is metres a drawn
 * unit — 1 for a hull drawn in metres, `L / DRAWN` for a port that builds in
 * its export's units and is scaled on its root — because the rule is a chord
 * in metres and a builder is handed the file's numbers.
 *
 * The Commune's parts are pressed, almost every one: an orb squashed to a
 * pod, a lathe to a bladder, a torus to a body's own profile. The measure
 * reads a ring by its widest facet as the scene draws it (facets.mjs
 * `ringsOf`), and on an ellipse that chord is shorter than the circle's at
 * the major radius — on a four-row orb squashed to half its beam, six per
 * cent shorter, a count over the rule at 1.6 m and at 3 m of radius — so a
 * count asked at the major radius alone reads back off the rule, and the
 * plain `round` is only for a part its node leaves round.
 * `settle` is the rest: it builds the candidate, presses it as its placement
 * will (the node's `scale`, a `parent` frame's, the quarter turn `part`
 * gives a Z-long export's geometry — `yaw`) and reads it back through the
 * measure's own reader, asking the rule at what it read, until the counts
 * come back unchanged. A monotone step from the circle's answer meets that
 * fixed point in a round or two; where it cycles — a tall orb whose widest
 * meridian chord sits on its equator at an even count and off it at an odd
 * — every count the cycle visited is tried, and when none reads back as on
 * the rule the last is built and the measure names it, which is what the
 * measure is for. `probe` and `settle` are exported on the rule for a part
 * no helper here builds (hulls/bower.mjs's formula body, until #2028 drew
 * its bed as a lathe; no script calls either now).
 *
 * `round(radius, arc)` is the plain ask; `orb`, `lathe`, `torus`, `cyl` and
 * `tube` build their primitive's counts through `settle` from a `placement`
 * — `{ scale, rot, parent, yaw }`, the fields the module's builders already
 * carry, extra ones ignored — and return them in the order their
 * constructor takes: `[round, down]` for an orb, `[radial, tubular]` for a
 * torus as the kit's `torus` takes them, a count for the rest. `capsule` is
 * the Order's: the kit's capsule draws its meridian as two quarter turns of
 * one count, so where the rule's half-turn share is odd no capsule meets it
 * and the cap takes the segment over, which the measure reads on the rule
 * wherever the quarter-turn share it reads a cap by agrees (#1371, Block
 * 2c). No section is asked, because the Commune has none.
 */
export function cut(m = 1, { press = 1 } = {}) {
  const round = (radius, arc) => facetsFor(facets, radius * m, arc);
  const probe = (geo, placement = {}) => {
    const { scale = [1, 1, 1], rot = [0, 0, 0], parent = null, yaw = false } = placement;
    const mesh = new THREE.Mesh(yaw ? geo.clone().rotateY(Math.PI / 2) : geo);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    if (parent) {
      parent.add(mesh);
      parent.updateMatrixWorld(true);
      parent.remove(mesh);
    } else mesh.updateMatrixWorld(true);
    // The root's metre scale, and the press a held crown puts on its y
    // (kit.mjs `holdCrown`, #960): a part is read as the file will draw it.
    mesh.matrixWorld.premultiply(new THREE.Matrix4().makeScale(m, m * press, m));
    return ringsOf(mesh).map((r) =>
      Math.max(ORB_FLOOR[r.kind] ?? 1, facetsFor(facets, r.radiusM, r.arc))
    );
  };
  const same = (a, b) => a.length === b.length && a.every((n, k) => n === b[k]);
  const settle = (build, placement, start) => {
    const seen = [];
    let counts = start;
    for (let i = 0; i < 2 * (facets.max - facets.min + 1); i++) {
      const next = probe(build(counts), placement);
      if (same(next, counts)) return counts;
      if (seen.some((s) => same(s, next))) break;
      seen.push(counts);
      counts = next;
    }
    seen.push(counts);
    const axes = counts.map((_, k) => [...new Set(seen.map((s) => s[k]))].sort((a, b) => a - b));
    const tried = axes.reduce((acc, ax) => acc.flatMap((c) => ax.map((n) => [...c, n])), [[]]);
    return tried.find((c) => same(probe(build(c), placement), c)) ?? counts;
  };
  const pressed = (placement = {}) => Math.max(...(placement.scale ?? [1, 1, 1]));
  return {
    round,
    probe,
    settle,
    orb(radius, placement = {}, window = {}) {
      const { phiStart = 0, phiLength = TAU, thetaStart = 0, thetaLength = Math.PI } = window;
      const { widthSegments, heightSegments } = orbFacets(facets, radius * pressed(placement) * m, {
        thetaStart,
        thetaLength,
        phiLength,
      });
      return settle(
        ([w, h]) =>
          new THREE.SphereGeometry(radius, w, h, phiStart, phiLength, thetaStart, thetaLength),
        placement,
        [widthSegments, heightSegments]
      );
    },
    lathe(profile, placement = {}, phase = 0) {
      const maxR = Math.max(...profile.map(([, r]) => r));
      return settle(([n]) => loft(profile, n, phase), placement, [
        round(maxR * pressed(placement)),
      ])[0];
    },
    torus(R, tube, placement = {}, arc = TAU) {
      // The reader lists a torus's ring before its tube; the kit's `torus`
      // takes the tube's count (radial) before the ring's (tubular).
      const s = pressed(placement);
      const [tubular, radial] = settle(
        ([ts, rs]) => new THREE.TorusGeometry(R, tube, rs, ts, arc),
        placement,
        [round((R + tube) * s, arc), round(tube * s)]
      );
      return [radial, tubular];
    },
    cyl(rTop, rBottom, h, placement = {}, thetaStart = 0) {
      return settle(([n]) => cyl(rTop, rBottom, h, n, thetaStart), placement, [
        round(Math.max(rTop, rBottom) * pressed(placement)),
      ])[0];
    },
    tube: (radius, placement = {}) => round(radius * pressed(placement)),
    capsule: (radius, placement = {}) => {
      const r = radius * pressed(placement);
      return [Math.ceil(round(r, Math.PI) / 2), round(r)];
    },
  };
}
/** The rule for a model drawn in metres, which is every builder's default. */
const METRE = cut();

/** A grown orb: few facets, and squashed by the caller — never round in section. */
const orb = (w = 12, h = 6) => new THREE.SphereGeometry(1, w, h);

/** The three stations a ridge ring is lathed from: shoulder, crown, shoulder. */
const ridgeProfile = ({ crown, shoulder, halfWidth }) => [
  [-halfWidth, shoulder],
  [0, crown],
  [halfWidth, shoulder],
];

/**
 * A growth ring as the approved Sower and Spinner carry every one of theirs:
 * a ridge lathed round the length axis, from `shoulder` up to `crown` and
 * back over ±`halfWidth`, `facets` round — not a torus. A torus of the same
 * crown reads the same from a sprite away and carries twice the triangles
 * and twice the surface; the first port of these hulls drew toruses, and
 * `diff.mjs` against the approved binaries is what caught it (#639). The
 * Vent Tap's `bladderHead` below lathes its rings the same way.
 *
 * Two option shapes in this module end here — `ring`, a rise over the station
 * radius the builder already knows, and `band`, the four radii in metres for
 * a run of rings all one size — and handing it the other one lathed a profile
 * of `NaN`: three writes that out as a part with no vertices and no bounds,
 * and every gate downstream counts it as a part that agrees (#646). So it
 * refuses rather than lathing it.
 */
const ridgeRing = ({ crown, shoulder, halfWidth, facets, phase = 0 }) => {
  for (const [k, v] of Object.entries({ crown, shoulder, halfWidth, facets }))
    if (!Number.isFinite(v))
      throw new Error(`ridgeRing: ${k} is ${v} — a ridge is crown, shoulder, halfWidth, facets`);
  return loft(ridgeProfile({ crown, shoulder, halfWidth }), facets, phase);
};

/**
 * A ridge ring at the rule's count (#919): `ridgeRing` with its facets asked
 * of `rule` for the ridge as `placement` presses it — `{ scale }` the
 * squash the ring takes with its body.
 */
const ruledRidge = (rule, ridge, placement, phase = 0) =>
  ridgeRing({ ...ridge, phase, facets: rule.lathe(ridgeProfile(ridge), placement, phase) });

/** A script still handing over a count the rule now gives is told so, not ignored (#919). */
function noCount(what, opts, ...keys) {
  for (const key of keys)
    if (opts && opts[key] !== undefined)
      throw new Error(`${what}: \`${key}\` is the rule's since #919 (pelagia.mjs \`cut\`)`);
}

/**
 * A blade standing on a back — the dorsal blade the Spinner carried until
 * #2028, the Sower's stem keel: a plan rectangle from `from` to `to`, `t` across, raised `height`
 * and centred on y = 0. An extrusion rather than a box because that is what
 * both approved exports are: the same eight vertices, but an extrusion cuts
 * its two caps on one diagonal and its walls from its first corner, where a
 * box cuts opposite faces opposite ways, and `diff.mjs` reads a box in an
 * extrusion's place as ten of twelve triangles re-cut (#639). The corners
 * run from the fore end's port side, the start the exports were cut from.
 */
const blade = (from, to, height, t) =>
  plan(
    [
      [to, -t / 2],
      [to, t / 2],
      [from, t / 2],
      [from, -t / 2],
    ],
    height
  );

/** Refuse a mirrored pair: the Commune grows each side its own way. */
function refuseMirror(what, items, key) {
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++)
      if (key(items[i]) === key(items[j]))
        throw new Error(`${what}: ${i} and ${j} are a matched pair — grown things do not mirror`);
}

/**
 * The pod body: a spindle swollen at `waist` (a fraction of the length from
 * the stern, between 0.34 and 0.66), pointed at both ends, and squashed to
 * `squash` of its beam in height. The Spinner's was 55 m on a 16.8 m beam,
 * squashed 0.7, until #2028 gave it a `profile` of its own. This is the
 * swimming-thing body every Commune hull that is not a leaf starts from.
 *
 * The stations either side of the waist are the approved Spinner's own, and
 * they are symmetric about it: the profile draws in to a point at the same
 * rate forward and aft, and `waist` alone says which end the swelling favours.
 * The first transcription of this builder was fuller amidships and asymmetric
 * by a station, which is the kind of drift a vocabulary with no consumers
 * cannot notice — building the Spinner from it is what noticed.
 *
 * `profile` replaces those stations with the hull's own `[x, r]` list. The
 * fractions above are the Spinner's stations rounded to three places, and
 * rounding moves its ±24 m rings two centimetres and closes its ends to a
 * point where the export leaves them 0.2 m open; a port passes the stations
 * as the binary carries them (#639).
 *
 * `phase` is where the section's first seam sits (kit.mjs `loft`): at 0 a
 * vertex lies on +z, and on an odd count a flat faces −z, so the body is
 * 1 % of its beam wider to starboard than to port and its centre is off the
 * keel — the Light Scout's fifteen-sided body was 3.50 m to starboard and
 * 3.42 m to port. At −π/2 a vertex lies on the crown instead and the
 * section is the same either side of the keel, on any count.
 */
export function podBody(root, mat, opts) {
  const {
    bow,
    stern,
    maxR,
    waist = 0.5,
    squash = 0.7,
    name = 'pod_body',
    cut: rule = METRE,
  } = opts;
  noCount(name, opts, 'facets');
  const { profile, phase = 0 } = opts;
  const L = bow - stern;
  const at = (t) => stern + L * t;
  const stations = profile ?? [
    [at(0), 0],
    [at(0.064), maxR * 0.19],
    [at(0.209), maxR * 0.536],
    [at(waist - 0.109), maxR * 0.905],
    [at(waist), maxR],
    [at(waist + 0.109), maxR * 0.905],
    [at(0.791), maxR * 0.536],
    [at(0.936), maxR * 0.19],
    [at(1), 0],
  ];
  const scale = [1, squash, 1];
  return add(
    root,
    name,
    loft(stations, rule.lathe(stations, { scale }, phase), phase),
    mat,
    [0, 0, 0],
    [0, 0, 0],
    scale
  );
}

/**
 * Growth rings around a body: a torus at each `[x, r]` station, squashed with
 * the body. `wobble` (radians) tilts each ring a little off square, in a
 * pattern fixed by its index so a rebuild is a rebuild — the Harvester's rings
 * lean up to five degrees, and it is the one thing that makes them read as
 * grown rather than turned.
 *
 * `ring` = `{ rise, halfWidth? }` says how each one is lathed
 * (`ridgeRing`): the crown at `r + tube`, the shoulders `rise` below it,
 * `halfWidth` (the tube, unless said) either side, on the rule's count for
 * the ridge as the body squashes it (`cut`, #919; the Spinner's three were
 * 0.7 m ridges on eighteen facets, the count its export held). It is not
 * optional, and the torus this builder first drew is gone with it: every
 * ring on every approved Commune hull is a ridge, so a torus here was a
 * default no model has and only the caller's `ring` kept out of the file.
 * `phase` is `podBody`'s: −π/2 puts a vertex of every ring on the crown, so
 * a ring the rule cuts on an odd count is the same either side of the keel.
 */
export function growthRings(root, mat, opts) {
  const { stations, squash = 0.72, tube = 0.9, wobble = 0, name = 'growth_ring', ring } = opts;
  const { cut: rule = METRE, phase = 0 } = opts;
  noCount(name, ring, 'facets');
  const scale = [1, squash, 1];
  stations.forEach(([x, r], i) =>
    add(
      root,
      `${name}_${i}`,
      ruledRidge(
        rule,
        { crown: r + tube, shoulder: r + tube - ring.rise, halfWidth: ring.halfWidth ?? tube },
        { scale },
        phase
      ),
      mat,
      [x, 0, 0],
      [wobble * Math.sin(1 + i * 2.4), wobble * Math.cos(2 + i * 1.7), 0],
      scale
    )
  );
}

/**
 * The bloom bed: a broad flat leaf from a plan outline, `depth` thick and
 * centred on `y`, with a smaller chitin plate under it where the membrane is
 * backed. The Sower's is the one hull in the roster wider at the bow than at
 * the waist, and its whole 54 m beam is this plate — beam as body.
 *
 * `bevel` chamfers the leaf's margin (kit.mjs `plan`), and the Sower's is a
 * metre: the margin is where a leaf reads as grown rather than cut, and it is
 * also the part of this hull a scope sees most of. The backing plate takes no
 * bevel — it is under the membrane and nothing looks at its rim.
 */
export function bloomBed(root, mats, opts) {
  const { membrane, chitin } = mats;
  const { outline, y = 0, depth, bevel = 0, underside } = opts;
  add(root, 'bloom_bed', plan(outline, depth, bevel), membrane, [0, y, 0]);
  if (underside)
    add(root, 'bed_underside', plan(underside.outline, underside.depth), chitin, [
      0,
      underside.y,
      0,
    ]);
}

/**
 * Ribs radiating from a node across a leaf, each with its lit vein riding on
 * top. `midrib` runs straight forward from the node; `flank` lists the ribs
 * down one flank as `[length, yaw]`, yaw in radians off the midrib, and the
 * other flank is mirrored — the Sower's ribs are the one Commune series that
 * is bilateral, because a leaf's venation is. Numbered as the Sower numbers
 * them: the midrib is rib_0, then the starboard ribs, then the port.
 *
 * `r` is a rib's radius where it springs from the node and `tip` its radius
 * at the far end — the approved Sower's taper from 1.1 m to 0.5 m, as a
 * leaf's ribs do, and the defaults here. Drawn untapered, as the first port
 * read them, each rib carries a third again the surface and its centroid
 * three metres further out (#639).
 */
export function ribFan(root, { ridge, vein }, opts) {
  const { node, y, midrib, flank, r = 1.1, tip = 0.5, veinFrac = 0.8, lift = 1.15 } = opts;
  const { cut: rule = METRE } = opts;
  const [nx, nz] = node;
  const ribs = [[midrib, 0]];
  for (const [len, yaw] of flank) ribs.push([len, -Math.abs(yaw)]);
  for (const [len, yaw] of flank) ribs.push([len, Math.abs(yaw)]);
  ribs.forEach(([len, yaw], i) => {
    const cx = nx + (len / 2) * Math.cos(yaw);
    const cz = nz - (len / 2) * Math.sin(yaw);
    const rib = cyl(tip, r, len, rule.cyl(tip, r, len));
    add(root, `rib_${i}`, rib, ridge, [cx, y, cz], [0, yaw, -Math.PI / 2]);
    add(
      root,
      `rib_vein_${i}`,
      box(len * veinFrac, 0.2, 0.5),
      vein,
      [cx, y + lift, cz],
      [0, yaw, 0]
    );
  });
}

/**
 * The pressure bladder at a leaf's node, ringed. A squashed orb — `squash`
 * is height over beam, and the Sower's is 0.5, the flattest body in the
 * navy — with growth rings at `rings` = `[dx, r]` offsets along it. `ring`
 * is `growthRings`' option and means the same here, torus and all gone the
 * same way: each ring a lathed ridge cresting at `r + 0.8`, its shoulders
 * `rise` below, `halfWidth` 0.8 unless said — the Sower's two are 0.7 m
 * ridges on sixteen facets.
 *
 * `name` and `z` are the Blight's: its spore sac is this orb sunk into
 * the back amidships in the `spore_pod` finish rather than chitin, a
 * little off the centreline, ringless and unlit (hulls/blight.mjs;
 * docs/models-plan.md §3.2 rule 4). The Sower's stays `bladder` on the
 * keel line.
 */
export function bladder(root, { chitin, ridge }, opts) {
  const { name = 'bladder', x, y, z = 0, r, squash = 0.5, rings = [], ring } = opts;
  const { cut: rule = METRE } = opts;
  noCount(name, ring, 'facets');
  const tube = 0.8;
  const body = [r, r * squash, r];
  add(root, name, orb(...rule.orb(1, { scale: body })), chitin, [x, y, z], [0, 0, 0], body);
  const scale = [1, squash, 1];
  rings.forEach(([dx, rr], i) =>
    add(
      root,
      `bladder_ring_${i}`,
      ruledRidge(
        rule,
        { crown: rr + tube, shoulder: rr + tube - ring.rise, halfWidth: ring.halfWidth ?? tube },
        { scale }
      ),
      ridge,
      [x + dx, y, z],
      [0, 0, 0],
      scale
    )
  );
}

/**
 * The one lit bud at the node: a squashed orb in `bio_light`, facing up.
 * `squash` is height over beam, and the default is the approved Sower's bud
 * — 1.4 m tall on 2.6 m across. `name` is the Chorister's `bladder_bud` —
 * the bladder showing through the middle segment as a paler dome in spore
 * pale rather than a lamp (hulls/chorister-pelagia.mjs), and squashed its
 * own way. The orb's two counts are the rule's for it as squashed (`cut`).
 */
export function bud(root, light, opts) {
  const { name = 'bud', x, y, z = 0, r, squash = 1.4 / 2.6, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const scale = [r, r * squash, r];
  add(root, name, orb(...rule.orb(1, { scale })), light, [x, y, z], [0, 0, 0], scale);
}

/**
 * Pods grown on a body: a squashed orb with a smaller cap on top, one each at
 * `[x, y, z, r]`. Every pod is its own size and sits where it grew — a
 * matched pair is refused. The Sower's seed pods and the Spinner's mine sacs
 * are the same construction with different proportions and names, so both
 * are exported from one builder below. Everything that differs between them
 * is a default on the export rather than on this shared body. The orbs'
 * counts are the rule's for each pod and cap as squashed (`cut`, #919): the
 * exports carried ten by six on a seed pod and twelve by six on the
 * Spinner's sacs, a vertex on both beams of the equator and so a hundred
 * and twenty triangles to a seed pod's hundred, which the rule replaces.
 */
function grownPods(root, { skin, cap }, opts) {
  const { pods, names, squash, capR, capLift, capSquash, cut: rule = METRE } = opts;
  noCount(names[0], opts, 'facets');
  refuseMirror(names[0], pods, ([, , , r]) => r);
  pods.forEach(([x, y, z, r], i) => {
    const pod = [r, r * squash, r];
    add(
      root,
      `${names[0]}_${i}`,
      orb(...rule.orb(1, { scale: pod })),
      skin,
      [x, y, z],
      [0, 0, 0],
      pod
    );
    const lid = [capR * r, capR * r * capSquash, capR * r];
    add(
      root,
      `${names[1]}_${i}`,
      orb(...rule.orb(1, { scale: lid })),
      cap,
      [x, y + capLift * r, z],
      [0, 0, 0],
      lid
    );
  });
}

/**
 * Seed pods on a bloom bed: pale `spore_pod` skin, a ridge cap. The numbers
 * are the approved Sower's — a cap 0.45 of its pod across and two thirds of
 * that tall.
 */
export const seedPods = (root, mats, opts) =>
  grownPods(root, mats, {
    names: ['seed_pod', 'pod_cap'],
    squash: 0.7,
    capR: 0.45,
    capLift: 0.6,
    capSquash: 2 / 3,
    ...opts,
  });

/**
 * Mine sacs at a pod's waist: membrane skin, a ridge bud — fuller than a seed
 * pod. The numbers are the approved Spinner's.
 */
export const mineSacs = (root, mats, opts) =>
  grownPods(root, mats, {
    names: ['mine_sac', 'sac_bud'],
    squash: 0.8,
    capR: 0.4,
    capLift: 0.7,
    capSquash: 0.75,
    ...opts,
  });

/**
 * The grown stem aft of a leaf: a squashed lathe of the hull's own `[x, r]`
 * stations, ringed at `rings`.
 *
 * `profile` is those stations and there is no parametric body behind it. The
 * approved Sower's stem is open at both ends — 0.3 m at the tail, 4.2 m where
 * it meets the node — and was cut on fourteen facets, which the rule now
 * gives for it as squashed (`cut`); the body the first port drew instead was
 * closed to a point at both ends on eight, and the numbers it was swelled
 * from (`from`, `to`, `r`) went with it.
 *
 * `band` is the ring, lathed as a ridge (`ridgeRing`) in place of the torus
 * that stood there: `{ crown, shoulder, halfWidth }` in **absolute metres**,
 * because a stem's rings are all one size and it has no per-station radius
 * to hang a fraction on. That is the other option shape in this module and
 * the reason it is not called `ring`: `growthRings` and `bladder` take a
 * `ring` that is a rise over the station radius they already know, and the
 * two were one name until #646.
 */
export function stem(root, { chitin, ridge }, opts) {
  const { profile, y = 0, squash = 0.8, rings = [], band, cut: rule = METRE } = opts;
  noCount('stem', opts, 'facets');
  noCount('stem_ring', band, 'facets');
  const scale = [1, squash, 1];
  add(
    root,
    'stem',
    loft(profile, rule.lathe(profile, { scale })),
    chitin,
    [0, y, 0],
    [0, 0, 0],
    scale
  );
  // A buffer a ring, as the export carries them: a geometry two meshes share exports as one.
  rings.forEach((x, i) =>
    add(
      root,
      `stem_ring_${i}`,
      ruledRidge(rule, band, { scale }),
      ridge,
      [x, y, 0],
      [0, 0, 0],
      scale
    )
  );
}

/**
 * The keel blade on a stem's back: a `blade` (above) from `from` to `to`,
 * `height` tall and `t` thick, centred at `y`. Its own builder because the
 * approved Sower exports it *after* the caudal pair and `check.mjs` compares
 * in order — the first port drew it in the stem's turn and read as three
 * parts changed (#639).
 */
export function stemKeel(root, ridge, { from, to, height, y, t = 0.8 }) {
  add(root, 'stem_keel', blade(from, to, height, t), ridge, [0, y, 0]);
}

/**
 * Membrane fins, port and starboard: thin plates in `algae_membrane` lying
 * flat, mirrored about the keel. Each entry is `[name, corners, opts]`, the
 * corners four `[x, z]` in perimeter order on the **starboard** side; `opts.t` is
 * the thickness (0.4 m on the approved Spinner's flukes, 0.5 m on its
 * pectorals and on the Sower's caudals) and `opts.y` the height, defaulting to the call's.
 * Pectorals, flukes, caudals and paddles are all this.
 *
 * Four corners rather than a chord and a taper, because not one approved fin
 * is a symmetric trapezoid: the Sower's caudal trails five metres aft of its
 * root, the Spinner's pectoral raked forward and its fluke aft. A taper about
 * the chord's centreline can draw a fin that is *pointed* and never one that
 * is *swept*, and a Commune fin that is not swept reads as a wing — the one
 * thing this navy's beam is not.
 *
 * `bySide` exports every starboard fin before any port one — pectoral_s,
 * fluke_s, pectoral_p, fluke_p, which is the order the approved Spinner
 * carried (+z first; the names turned round with #642); the default goes
 * pair by pair.
 *
 * `opts.grown`, `{ side, corners }`, is one of a pair grown out: that side's
 * fin is cut from its own corners, given on the starboard side as the
 * pair's are, and the other stays the pair's. The Sower's starboard caudal
 * lobe is, and is its accent (#2028; docs/factions.md, the Commune's fourth
 * rule).
 *
 * `stand` was the Chorister's, until #2028 rebuilt it: the early pass
 * extruded its fins and never re-centred them, so each plate stands *on*
 * its node's height, from y = 0 up to `t`, rather than straddling it as
 * `plan` lays a slab. The approved export carried them so, and a port
 * reproduced the file. No script asks for it now.
 */
export function fins(root, membrane, { y = 0, pairs, bySide = false, stand = false }) {
  const fin = ([name, corners, { t = 0.5, y: fy = y, grown } = {}], side, sgn) => {
    const own = grown && grown.side === side ? grown.corners : corners;
    const geo = plan(
      own.map(([x, z]) => [x, sgn * z]),
      t
    );
    if (stand) geo.translate(0, t / 2, 0);
    return add(root, `${name}_${side}`, geo, membrane, [0, fy, 0]);
  };
  if (bySide) bothSides((side, sgn) => pairs.forEach((pair) => fin(pair, side, sgn)));
  else pairs.forEach((pair) => bothSides((side, sgn) => fin(pair, side, sgn)));
}

/**
 * The grown point at the bow — the Sower's `leaf_tip`, the Spinner's
 * `spinneret`: a faceted cone whose apex is at `tip`. `z` is off the keel
 * line: the Chorister's `spine_gun` is the same cone, 1.7 m to port of it
 * and lying along the back, its butt under the skin
 * (hulls/chorister-pelagia.mjs). The count is the rule's at the base
 * (`cut`).
 *
 * `aft` turns the cone round: the apex at `tip` pointing astern and the base
 * `length` ahead of it, for a tail drawn to a point. The Acolyte's was one,
 * grown where the Directorate's telson is, until #2028 made its tail the
 * body's own point, as it made the Chorister's two end cones; no script
 * asks for `aft` now.
 */
export function nose(root, mat, opts) {
  const { name = 'leaf_tip', tip, y = 0, z = 0, r, length, aft = false, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const cone = cyl(0, r, length, rule.cyl(0, r, length));
  // A cone's apex is +Y; −π/2 about Z lays it on +X, +π/2 on −X.
  const sgn = aft ? -1 : 1;
  add(root, name, cone, mat, [tip - (sgn * length) / 2, y, z], [0, 0, -sgn * (Math.PI / 2)]);
}

/**
 * A dorsal blade standing on the back, `height` above `y` (`blade` above).
 * `stand` is `fins`' — the Chorister's `dorsal_leaf` was the same plate
 * with its foot at its node rather than its middle, until #2028 rebuilt
 * that hull without one. No script calls this now.
 */
export function dorsalBlade(root, mat, opts) {
  const { name = 'dorsal_blade', from, to, y, height, t = 1, stand = false } = opts;
  const geo = blade(from, to, height, t);
  if (stand) geo.translate(0, height / 2, 0);
  add(root, name, geo, mat, [0, stand ? y : y + height / 2, 0]);
}

/**
 * Navigation marks: flat `bio_light` strips, one each at `[name, x, y, z]`,
 * `w` by `h` by `d`. The Spinner's bow mark is the default half-metre tall;
 * its dorsal mark and the Sower's stem light are 0.4.
 */
export function navMarks(root, light, { marks, w = 1.2, h = 0.5, d = 0.9, on = null }) {
  // `on` names the part the marks lie on: each is dropped onto it at its own
  // station, its underside on the crown and tilted with the facet (kit.mjs
  // `seat`, `drop`), so a mark whose height was read off the body's ideal
  // section rather than its faceted crown comes down onto the shell — the
  // Spinner's bow mark, 0.26 m over the pod's eighteen facets (#907).
  // Without it a mark lies where its numbers say, as every rank before did.
  marks.forEach(([name, x, y, z = 0]) => {
    const rest = on && seat(root, on, [x, y, z], { stand: h / 2, drop: true });
    add(root, name, box(w, h, d), light, rest ? rest.at : [x, y, z], rest ? rest.rot : [0, 0, 0]);
  });
}

/**
 * Edge lights along a leaf's margin, mirrored — the Sower's are the one lit
 * series that is bilateral, for the same reason its ribs are.
 */
export function edgeLights(root, light, { y, spots, w = 1.6, d = 0.8 }) {
  bothSides((side, sgn) =>
    spots.forEach(([x, z], i) =>
      add(root, `edge_light_${side}${i}`, box(w, 0.4, d), light, [x, y, sgn * z])
    )
  );
}

/** A vein: a thread of `bio_vein` along the back, barely there. */
export function vein(root, veinMat, { name = 'dorsal_vein', from, to, y, z = 0, w = 0.34 }) {
  add(root, name, box(to - from, 0.2, w), veinMat, [(from + to) / 2, y, z]);
}

/**
 * Cargo lobes slung under the flanks, `[side, x, y, z, rx, ry, rz, roll]`
 * each — the Harvester's are different sizes and sit at different heights,
 * and a matched pair is refused for it.
 *
 * As the approved Harvester drew them, until #2028 rebuilt it on the
 * array form (hulls/harvester-pelagia.mjs, a hold lobe on each flank): an
 * entry is `{ side, ...placement }` through kit.mjs `drawn`, with the roll
 * and the three radii in the node, as the file carries them; the array form
 * above still builds what it built. Either way the orb's two counts are the
 * rule's for the lobe as its node presses it (`cut`, #919) — the exports
 * carried ten by seven on the Harvester and the first reading ten by six;
 * the Drifter's bays were twelve by six so that the valves over them
 * (`bayValves`) could be cut on half their facets and nest, and
 * `bayValves` says what the rule makes of that.
 */
export function cargoLobes(root, chitin, opts) {
  const { lobes, cut: rule = METRE } = opts;
  noCount('cargo_lobe', opts, 'facets');
  if (!Array.isArray(lobes[0])) {
    refuseMirror('cargo_lobe', lobes, (l) => l.scale.join());
    lobes.forEach(({ side, ...placement }) =>
      part(
        root,
        `cargo_lobe_${side}`,
        orb(...rule.orb(1, { ...placement, yaw: true })),
        chitin,
        placement
      )
    );
    return;
  }
  refuseMirror('cargo_lobe', lobes, ([, , , , rx, ry, rz]) => `${rx},${ry},${rz}`);
  lobes.forEach(([side, x, y, z, rx, ry, rz, roll = 0]) => {
    const scale = [rx, ry, rz];
    const lobe = orb(...rule.orb(1, { scale }));
    add(root, `cargo_lobe_${side}`, lobe, chitin, [x, y, z], [0, 0, roll], scale);
  });
}

/**
 * A rank of baleen plates across an intake, athwartships at `x`, each yawed
 * `splay` further than the last and all raked `rake` about the beam.
 *
 * `rank` is the rank as the approved Harvester drew it, in the export's
 * own frame through kit.mjs `drawn`: `count`
 * plates `pitch` apart across the beam about `at`, each `t` thick and `d`
 * deep, `h` tall at the middle and `taper` shorter for every plate out from
 * it, all raked `rake` about the beam and each *rolled* `splay` further than
 * the last about the keel — the file's splay is a roll, where the first
 * reading above yawed the plates — and numbered from `first`. The form
 * above still builds what it built.
 */
export function baleen(root, ridge, opts) {
  if (opts.rank) {
    const { count, pitch, at, t, h, taper, d, rake, splay, first = 1 } = opts.rank;
    const [x, y, z] = at;
    for (let i = 0; i < count; i++) {
      const k = i - (count - 1) / 2;
      part(
        root,
        `baleen_plate_${first + i}`,
        box(t, h - taper * Math.abs(k), d),
        ridge,
        drawn([x + k * pitch, y, z], [rake, 0, k * splay])
      );
    }
    return;
  }
  const { x, y, z = 0, count, pitch, h, d, splay = 0.045, rake = -0.35, t = 0.4 } = opts;
  for (let i = 0; i < count; i++) {
    const k = i - (count - 1) / 2;
    add(
      root,
      `baleen_plate_${i}`,
      box(t, h, d),
      ridge,
      [x, y, z + k * pitch],
      [0, k * splay, rake]
    );
  }
}

/**
 * Feed tendrils: soft tubes hung from an anchor, sagging by `sag` of their
 * length and trailing aft. `[name, [x, y, z], length, r, sag]` each.
 *
 * As the approved Harvester grew them, until #2028 rebuilt it on the
 * array form (hulls/harvester-pelagia.mjs), an
 * entry is `{ name, x, droop, phase, length }` and the tendril is a tube of
 * `steps` along a centripetal Catmull-Rom through `knots` stations forward
 * from `z0` over `length`, in the export's own frame: at the k-th, t =
 * k/(knots − 1), it sits at x + 0.1·sin(3t + phase) across, hangs to
 * −0.45 − droop·t + 0.12·sin(4t + phase), and lies at z0 + length·t — one
 * wobble each way and a phase of its own, which is what makes three
 * tendrils hang three ways. Every constant is the file's, recovered to the
 * float and checked against all sixty-three tube stations (the three
 * curves' 21 each). The array form above still builds what it built.
 */
export function tendrils(root, ridge, opts) {
  const { tendrils: list, cut: rule = METRE } = opts;
  noCount('feed_tendril', opts, 'facets');
  if (!Array.isArray(list[0])) {
    const { r = 0.045, steps = 20, z0 = 1.35, knots = 6 } = opts;
    list.forEach(({ name, x, droop, phase, length }) => {
      const through = [];
      for (let k = 0; k < knots; k++) {
        const t = k / (knots - 1);
        through.push([
          x + 0.1 * Math.sin(3 * t + phase),
          -0.45 - droop * t + 0.12 * Math.sin(4 * t + phase),
          z0 + length * t,
        ]);
      }
      feeler(root, ridge, {
        name: `feed_tendril_${name}`,
        through: through.map((p) => drawn(p).at),
        r,
        steps,
        cut: rule,
      });
    });
    return;
  }
  list.forEach(([name, [x, y, z], length, r, sag = 0.5]) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(x - length * 0.35, y - length * sag, z),
      new THREE.Vector3(x - length * 0.8, y - length * 0.55, z)
    );
    const tube = new THREE.TubeGeometry(curve, 6, r, rule.tube(r), false);
    add(root, `feed_tendril_${name}`, tube, ridge);
  });
}

/* --------------------------------------------------------------------------
 * Structures. A settlement is the same architecture grown four ways, so the
 * base / mount / head / barrel family lives here beside the hull vocabulary
 * rather than in any one structure script (#553, off #540 Phase 3).
 *
 * The Commune's structures are grown, not built: a mound holds the ground
 * with roots rather than bolts, the head is a pod under a cowl, and the gun
 * is a limb that thickens at the joint. Nothing here is a matched pair, for
 * the same reason nothing on a Commune hull is.
 * ------------------------------------------------------------------------ */

/**
 * A grown shell: an orb of `r` and `facets` [round, down] that may stop
 * short of a full turn (`round`, the fraction of one it goes round) or short
 * of the bottom pole (`down`, the fraction of a half-turn it comes down from
 * the crown). The approved turret's mound is an orb cut off 0.42 of the way
 * down; its cowl a half-shell open 0.525 of a turn. `orb` above is the closed
 * case, and a shell with both at 1 is one.
 */
const shell = (r, [w, h], { round = 1, down = 1 } = {}) =>
  new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2 * round, 0, Math.PI * down);

/**
 * The exchanger on the end of a Vent Tap's draw arm, on `bearing` (#608),
 * grown as a bladder: a squashed orb ringed three times, the pale bud on its
 * crown, the one vein along its back, and three roots leaning out into the
 * ground beyond. The rings are lofts round the arm's own axis, squashed with
 * the bladder — the same shoulder–crown–shoulder ridge `ridgeRing` lathes for
 * the Sower's `bladder` rings, turned to the pipe's axis. Distances are
 * metres out along the bearing, as the kit's `ventDrawArm` takes them;
 * `roots.across` are metres to the right of it, looking out.
 */
export function bladderHead(root, { membrane, ridge, spore, vein }, opts) {
  const { bearing: a, at, bladder: body, rings, bud: crown, vein: thread, roots } = opts;
  const { cut: rule = METRE } = opts;
  const bag = orb(...rule.orb(1, { scale: body.r }));
  add(root, 'bladder', bag, membrane, polar(a, at, body.y), [0, -a, 0], body.r);
  const squash = [1, rings.squash, 1];
  rings.stations.forEach(([r, shoulder], i) =>
    add(
      root,
      `bladder_ring_${i}`,
      ruledRidge(rule, { crown: r, shoulder, halfWidth: rings.halfWidth }, { scale: squash }),
      ridge,
      polar(a, rings.from + rings.pitch * i, body.y),
      [0, -a, 0],
      squash
    )
  );
  const pale = orb(...rule.orb(1, { scale: crown.r }));
  add(root, 'bud', pale, spore, polar(a, crown.at, crown.y), [0, 0, 0], crown.r);
  add(root, 'bladder_vein', box(...thread.size), vein, polar(a, at, thread.y), [0, -a, 0]);
  // Each root is laid along the arm as the draw pipe is, then raised
  // `roots.raise` radians toward vertical: the approved file's lean is
  // π/2 − 0.9 to the bit.
  const [r0, r1] = roots.r;
  roots.across.forEach((d, i) => {
    const [x, y, z] = polar(a, roots.at, roots.y);
    add(
      root,
      `root_${i}`,
      cyl(r0, r1, roots.length, rule.cyl(r0, r1, roots.length)),
      ridge,
      [x + d * Math.sin(a), y, z - d * Math.cos(a)],
      [0, -a, roots.raise - Math.PI / 2]
    );
  });
}

/**
 * The mound: a grown dome, the collar the head turns in, and the growth ring
 * where the dome meets the ground.
 *
 * As the approved turret draws it — `mound`, `collar` and `ring`, each with
 * its own numbers and its `drawn` placement, built in the file's order
 * (mound, collar, ring): the mound a `shell` of radius `r` cut `down` of the
 * way to the pole, the collar and the ring toruses of `R` and `tube`, every
 * count the rule's for the part as its node presses it (`cut`, #919).
 */
export function grownMound(root, { body, ring, collar }, opts) {
  const { mound, collar: c, ring: g, cut: rule = METRE } = opts;
  noCount('base_mound', mound, 'facets');
  noCount('base_collar', c, 'facets');
  noCount('mound_ring', g, 'facets');
  const window = { thetaLength: Math.PI * (mound.down ?? 1), phiLength: TAU * (mound.round ?? 1) };
  const dome = shell(mound.r, rule.orb(mound.r, { ...mound, yaw: true }, window), mound);
  part(root, 'base_mound', dome, body, mound);
  part(
    root,
    'base_collar',
    torus(c.R, c.tube, ...rule.torus(c.R, c.tube, { ...c, yaw: true })),
    collar,
    c
  );
  part(
    root,
    'mound_ring',
    torus(g.R, g.tube, ...rule.torus(g.R, g.tube, { ...g, yaw: true })),
    ring,
    g
  );
}

/**
 * Root grips: swollen holdfasts on the seabed round the mound, no two alike —
 * a matched pair is refused, because the Commune grows each root its own size
 * and a turret that came out rotationally regular would read as a machine.
 *
 * As the approved turret draws them: a capsule each (kit.mjs `capsule`, its
 * two counts the rule's — `cut.capsule`), `r` thick and `length` between its
 * caps, placed by its own node — laid over 0.13 rad short of flat and yawed
 * each its own way, which puts every root *across* the mound's radius rather
 * than out along it. That is where the file has them, and a port reproduces
 * the file. Skins alternate from the first grip.
 */
export function rootGrips(root, skins, opts) {
  const { grips, cut: rule = METRE } = opts;
  noCount('root_grip', opts, 'facets');
  refuseMirror('root_grip', grips, ({ r, length }) => `${r},${length}`);
  grips.forEach((g, i) => {
    const grip = capsule(g.r, g.length, ...rule.capsule(g.r, g));
    part(root, `root_grip_${i}`, grip, skins[i % skins.length], g);
  });
}

/**
 * The head: a pod that trains, a cowl grown over it, and the quills along the
 * cowl's crown. The cowl sits off-centre because a grown thing is not
 * centred on what it covers.
 *
 * As the approved turret draws it, the head is a frame of its own — the
 * file's `turret_head` node, trained 0.3 rad off the mound's axis — and every
 * part carries its numbers in that frame: `pod` an orb of `r`, `cowl` a
 * half-`shell` open `round` of a turn, `quills` cones `r` at the foot and
 * `length` tall, each by its own node, every count the rule's as the frame
 * and the node press the part (`cut`, #919; the file's quills were
 * four-sided, and a quill is a thorn cut on the floor). The placement at the
 * top of `opts` is the frame's (kit.mjs `group`), and the frame is returned
 * so the gun can be grown in it, as the file hangs `barrel_group` off
 * `turret_head`.
 */
export function grownHead(root, { pod, cowl }, opts) {
  const head = group(root, 'turret_head', opts);
  const { pod: p, cowl: c, quills, cut: rule = METRE } = opts;
  noCount('head_pod', p, 'facets');
  noCount('head_cowl', c, 'facets');
  const under = (o) => ({ ...o, parent: head, yaw: true });
  part(head, 'head_pod', shell(p.r, rule.orb(p.r, under(p))), pod, p);
  const window = { thetaLength: Math.PI * (c.down ?? 1), phiLength: TAU * (c.round ?? 1) };
  part(head, 'head_cowl', shell(c.r, rule.orb(c.r, under(c), window), c), cowl, c);
  quills.forEach((q, i) => {
    noCount(`cowl_quill_${i}`, q, 'facets');
    const quill = cyl(0, q.r, q.length, rule.cyl(0, q.r, q.length, under(q)));
    part(head, `cowl_quill_${i}`, quill, cowl, q);
  });
  return head;
}

/**
 * The gun as a grown limb: root, mid and tip thickening at each joint along
 * the run from `from` to `to`, ribs banding the root, and the iris and its
 * one lit pip at the muzzle.
 *
 * A limb rather than a tube: the Commune's weapons come out of the body the
 * way a claw does, so the joints are where it swells rather than where it
 * steps.
 *
 * As the approved turret draws it, the limb is a frame off the head — the
 * file's `barrel_group`, placed by the top of `opts` — and each part is its
 * own primitive at its own station up the frame's Y: `root`, `mid` and `tip`
 * frusta of `radii` [muzzle end, breech end] and `length`; `iris` and each
 * of `ribs` a torus of `R` and `tube`; `pip` an orb — every count the rule's
 * for the part as the frames press it (`cut`, #919). The ribs are clad in
 * `rib`, which the file has in the cowl's ink and not the steel's.
 *
 * A rib with `fit` in place of `R` is sized to the root at its station
 * (#919): the root's radius there, on its flats — a sixteen-gon drum and a
 * sixteen-gon ring share their vertex bearings, so the ring's inside lies
 * along the drum's faces — plus half the tube, so the tube is half-sunk in
 * the root. The file's three ribs were nine-gons of 0.5, 0.47 and 0.44
 * whose flats sat inside the seven-gon root's vertices; round at the rule,
 * they stood 0.25–0.41 m off it.
 */
export function grownBarrel(root, mats, opts) {
  const { rootMat, mid, tip, iris, pip, rib: ribMat = rootMat } = mats;
  const { cut: rule = METRE } = opts;
  const g = group(root, 'barrel_group', opts);
  const under = (o) => ({ ...o, parent: g, yaw: true });
  const seg = (name, s, mat) => {
    noCount(name, s, 'facets');
    const [a, b] = s.radii;
    const n = rule.cyl(a, b, s.length, under(s));
    part(g, name, cyl(a, b, s.length, n), mat, s);
    return n;
  };
  const rootN = seg('barrel_root', opts.root, rootMat);
  seg('barrel_mid', opts.mid, mid);
  seg('barrel_tip', opts.tip, tip);
  const { iris: ir, pip: pp, ribs } = opts;
  noCount('muzzle_iris', ir, 'facets');
  noCount('muzzle_pip', pp, 'facets');
  part(g, 'muzzle_iris', torus(ir.R, ir.tube, ...rule.torus(ir.R, ir.tube, under(ir))), iris, ir);
  part(g, 'muzzle_pip', new THREE.SphereGeometry(pp.r, ...rule.orb(pp.r, under(pp))), pip, pp);
  // The root's radius at height `y` up the frame: its frustum runs from the
  // breech radius at its foot to the muzzle radius at its head.
  const rootAt = (y) => {
    const {
      radii: [muzzle, breech],
      length,
      at,
    } = opts.root;
    const foot = at[1] - length / 2;
    return breech + ((muzzle - breech) * (y - foot)) / length;
  };
  ribs.forEach((rb, i) => {
    noCount(`recoil_rib_${i}`, rb, 'facets');
    const R = rb.fit ? rootAt(rb.at[1]) * Math.cos(Math.PI / rootN) + rb.tube / 2 : rb.R;
    part(g, `recoil_rib_${i}`, torus(R, rb.tube, ...rule.torus(R, rb.tube, under(rb))), ribMat, rb);
  });
  return g;
}

/**
 * The magazine: a grown pod on the flank, the feed running up from it, and
 * the flange where it enters the collar. One pod, never a pair — the
 * Commune's turret feeds from the side it grew on.
 *
 * As the approved turret draws it, in the file's order — `pipe`, `pod`,
 * `flange`: the feed a straight frustum of `radii` and `length`, leaned by
 * its node; the pod a capsule (kit.mjs `capsule`); the flange a torus — the
 * counts the rule's (`cut`, #919).
 */
export function magazine(root, { pipe: pipeMat, pod: podMat, flange }, opts) {
  const { pipe, pod, flange: f, cut: rule = METRE } = opts;
  noCount('feed_pipe', pipe, 'facets');
  noCount('ammo_pod', pod, 'facets');
  noCount('feed_flange', f, 'facets');
  const [a, b] = pipe.radii;
  const feed = cyl(a, b, pipe.length, rule.cyl(a, b, pipe.length, { ...pipe, yaw: true }));
  part(root, 'feed_pipe', feed, pipeMat, pipe);
  part(root, 'ammo_pod', capsule(pod.r, pod.length, ...rule.capsule(pod.r, pod)), podMat, pod);
  part(
    root,
    'feed_flange',
    torus(f.R, f.tube, ...rule.torus(f.R, f.tube, { ...f, yaw: true })),
    flange,
    f
  );
}

/* --------------------------------------------------------------------------
 * The Slipway (#652): the Commune's yard on the kit's skeleton (kit.mjs
 * `slipwayBed`, `slipwayGantry`, `slipwayHeadGate`). What is the
 * Commune's is the hull on the blocks — a squashed orb in membrane — the
 * posts, which are grown: a ridge stalk of a leg leaning out with a
 * chitin knuckle where it meets the beam, and a tall chitin orb of a
 * pylon at the head; and the hall, six husk lobes along the slip, each
 * ringed twice in membrane with a pale bud on its crown, five knuckles
 * between them, a ridge lip along the slip's edge with five veins lit
 * along it, six roots into the ground along the outer wall and three
 * ballast bladders beyond. Every number is the approved
 * slipway-pelagia.glb's own and is the default.
 * ------------------------------------------------------------------------ */

/** A gantry leg: a ridge stalk 44 m tall, 32 m out, leaning 0.18 outward, on the rule's count (the file's was eight). */
export const slipwayLeg = (ridge, rule = METRE) =>
  sidedPost({
    name: 'gantry_leg',
    geo: () => cyl(2.4, 4.2, 44, rule.cyl(2.4, 4.2, 44)),
    mat: ridge,
    y: 22,
    spread: 32,
    lean: 0.18,
  });

/** The knuckle on a leg: a chitin orb 8 m across where the stalk meets the beam. */
export const slipwayKnuckle = (chitin, rule = METRE) =>
  sidedPost({
    name: 'gantry_knuckle',
    geo: () => orb(...rule.orb(1, { scale: [4, 3, 4] })),
    mat: chitin,
    y: 44,
    spread: 27,
    scale: [4, 3, 4],
  });

/** A head pylon: a chitin orb drawn 56 m tall, 34 m out. */
export const slipwayPylon = (chitin, rule = METRE) =>
  sidedPost({
    name: 'head_pylon',
    geo: () => orb(...rule.orb(1, { scale: [6, 28, 6] })),
    mat: chitin,
    y: 24,
    spread: 34,
    scale: [6, 28, 6],
  });

/**
 * The hull in progress on the keel blocks: an orb in membrane pressed to
 * 112 m long and 12 m tall, with a slim chitin deck on it. The kit's
 * `slipwayBed` calls this between the last block and the sill.
 */
export function slipwayHull(root, { hull: membrane, deck: chitin }, opts = {}) {
  const {
    body = { at: [-50, 7, 0], r: [56, 6, 10] },
    deck = { size: [60, 1, 8], at: [-60, 12, 0] },
    cut: rule = METRE,
  } = opts;
  noCount('hull_in_progress', body, 'facets');
  const hull = orb(...rule.orb(1, { scale: body.r }));
  add(root, 'hull_in_progress', hull, membrane, body.at, [0, 0, 0], body.r);
  add(root, 'hull_in_progress_deck', box(...deck.size), chitin, deck.at);
}

/**
 * One hall flanking the slip, on `sgn`'s side, built into `hall` (the
 * `hall_s` or `hall_p` frame the script makes): six husk lobes 50 m apart,
 * ridge on the even and chitin on the odd, no two the same size — 17, 19
 * and 21 m tall by turns, 26 and 30 m across by turns — each with two
 * membrane rings lathed round it (`ridgeRing`, cresting at 0.8 of the
 * lobe's half-beam and shouldered at 0.9 of that, squashed 0.62 with the
 * lobe) and a spore bud on its crown; five chitin knuckles between the
 * lobes; the ridge lip along the slip's edge with five veins along it;
 * six ridge roots along the outer wall; three membrane ballast bladders
 * beyond them.
 *
 * The roots are the approved file's own and are carried across rather
 * than mirrored (#540): each is a stalk laid across by π/2 about X and
 * then turned `sgn · raise`, which on the +z hall dives it into the ground
 * leaning out, and on the −z hall stands it up, leaning toward the slip.
 * A mirror would negate the whole angle; the file adds to it. Everything
 * else in the hall is the +z hall's mirror to the digit.
 */
export function slipwayHall(hall, { chitin, ridge, membrane, spore, vein }, opts) {
  const {
    sgn,
    z = 54,
    lobes = { count: 6, from: -125, pitch: 50, y: 8, sx: 30, sy: [17, 19, 21], sz: [26, 30] },
    rings = { dx: [-12, 8], crown: 0.8, shoulder: 0.9, halfWidth: 1.5, squash: 0.62 },
    buds = { dx: 6, rise: 9, out: 6, r: [4, 3, 4] },
    knuckles = { count: 5, from: -100, pitch: 50, y: 6, r: [12, 9, 14] },
    lip = { size: [320, 3, 8], y: 1.5, z: 27 },
    veins = { count: 5, from: -120, pitch: 60, size: [24, 0.4, 1.4], y: 3.1 },
    roots = {
      count: 6,
      from: -130,
      pitch: 52,
      r: [1.5, 3.5],
      length: 22,
      y: -3,
      z: 86,
      raise: 1.2,
    },
    bladders = { count: 3, from: -90, pitch: 90, y: 2, z: 88, r: [12, 6, 7] },
    cut: rule = METRE,
  } = opts;
  for (const [what, o] of [
    ['husk_lobe', lobes],
    ['lobe_ring', rings],
    ['lobe_bud', buds],
    ['husk_knuckle', knuckles],
    ['ballast_bladder', bladders],
  ])
    noCount(what, o, 'facets');
  // The hall is in its own frame, so each orb is asked as that frame presses it.
  const under = (scale) => ({ scale, parent: hall });
  for (let i = 0; i < lobes.count; i++) {
    const x = lobes.from + lobes.pitch * i;
    const sy = lobes.sy[i % lobes.sy.length];
    const sz = lobes.sz[i % lobes.sz.length];
    const lobe = [lobes.sx, sy, sz];
    add(
      hall,
      `husk_lobe_${i}`,
      orb(...rule.orb(1, under(lobe))),
      i % 2 ? chitin : ridge,
      [x, lobes.y, sgn * z],
      [0, 0, 0],
      lobe
    );
    const squash = [1, rings.squash, 1];
    rings.dx.forEach((dx, j) =>
      add(
        hall,
        `lobe_ring_${i}_${j}`,
        ruledRidge(
          rule,
          {
            crown: rings.crown * sz,
            shoulder: rings.shoulder * rings.crown * sz,
            halfWidth: rings.halfWidth,
          },
          under(squash)
        ),
        membrane,
        [x + dx, lobes.y, sgn * z],
        [0, 0, 0],
        squash
      )
    );
    add(
      hall,
      `lobe_bud_${i}`,
      orb(...rule.orb(1, under(buds.r))),
      spore,
      [x + buds.dx, sy + buds.rise, sgn * (z + buds.out)],
      [0, 0, 0],
      buds.r
    );
  }
  for (let i = 0; i < knuckles.count; i++)
    add(
      hall,
      `husk_knuckle_${i}`,
      orb(...rule.orb(1, under(knuckles.r))),
      chitin,
      [knuckles.from + knuckles.pitch * i, knuckles.y, sgn * z],
      [0, 0, 0],
      knuckles.r
    );
  add(hall, 'slip_lip', box(...lip.size), ridge, [0, lip.y, sgn * lip.z]);
  for (let i = 0; i < veins.count; i++)
    add(hall, `lip_vein_${i}`, box(...veins.size), vein, [
      veins.from + veins.pitch * i,
      veins.y,
      sgn * lip.z,
    ]);
  const [r0, r1] = roots.r;
  for (let i = 0; i < roots.count; i++)
    add(
      hall,
      `root_anchor_${i}`,
      cyl(r0, r1, roots.length, rule.cyl(r0, r1, roots.length, { parent: hall })),
      ridge,
      [roots.from + roots.pitch * i, roots.y, sgn * roots.z],
      [Math.PI / 2 + sgn * roots.raise, 0, 0]
    );
  for (let i = 0; i < bladders.count; i++)
    add(
      hall,
      `ballast_bladder_${i}`,
      orb(...rule.orb(1, under(bladders.r))),
      membrane,
      [bladders.from + bladders.pitch * i, bladders.y, sgn * bladders.z],
      [0, 0, 0],
      bladders.r
    );
}

/* --------------------------------------------------------------------------
 * The Bastion, the Spore Veil, the Foundry and the Refinery (#652, off #540
 * Phase 3) — the Commune's HQ, its signature structure and its two works.
 * All four approved exports are r184; the Bastion, the Veil and the
 * Refinery are drawn along X and the Foundry along Z, so every builder here
 * takes the export's own numbers and places them through a kit frame —
 * `xLong` (no yaw, the default) or `zLong` (`drawn` and `part`, one yaw;
 * the Foundry's) — or, on the Veil's X-long-only builders, through
 * `verbatim` and `placed` (the X-long twins, defined with the
 * shared kinds below). The one scale is the script's `fitFootprint` or
 * `metreTrue`.
 *
 * The Bastion "shares nothing" across the four navies (#652): "a large
 * pressure dome with visible reinforcement ribs, docking collars and
 * external pipework, anchored to the seabed" (docs/asset-prompts-3d.md,
 * STRUCTURE — Bastion), grown the Commune's way — a dome ringed where it
 * grew, ribbed, veined, held down by root buttresses, its collars, pipes and
 * tanks in grown steel. The Veil is the Commune's own — "a low, breathing
 * spore bed grown into the seabed: broad overlapping lobes, paired gill
 * organs with vent slits exhaling a faint haze, slender spore stalks
 * swaying above" (STRUCTURE — Spore Veil). Where a part is one of the
 * module's orbs, cones or hoops it is built through those (`grownOrbs`,
 * `grownCones`, `grownHoops`); what is new here is the rule behind each
 * series — a ring's station on the dome, a slit's place on a gill, a
 * stalk's proportions, a vein ring's segments — recovered from the file to
 * the float as the #649 ports did, so the script holds the decision and not
 * the arithmetic. None of the four files carries a table: every buffer
 * `parts.mjs` could not name is a partial sphere or an r184 capsule.
 *
 * The Foundry and the Refinery share their bay, cranes, launch mouth,
 * ballast tanks, pipes, crusher, stacks, conveyor, hopper and flood masts
 * with the other navies through the kit's Foundry and Refinery vocabulary
 * (kit.mjs, #652), and the Bastion's tanks and standpipes are the same
 * `ballastTanks` and `flangedPipes`; what is the Commune's — husk lobes
 * ringed where they grew, knuckles, outrigger lobes, a stern pod, lit
 * veins, silos capped, ringed, budded and veined, root anchors — is here.
 * ------------------------------------------------------------------------ */

/**
 * A grown dome: a `shell` stopped `down` of a half-turn short of its pole,
 * placed by `frame` (kit.mjs `xLong` or `zLong`) from the export's own
 * `at`, `rot` and `scale`, its two counts the rule's for the dome as its
 * node presses it (`cut`, #919). The Bastion's `pressure_dome` is an orb of
 * 6.2 stopped at 0.56, squashed 0.88 tall and 1.12 across and rolled 0.06
 * by its node, 18 × 10 in the file; its `crown_pod` one of 2.3 stopped at
 * 0.6, 12 × 7; the Foundry's eight husk lobes are unit orbs stopped at
 * 0.62, 10 × 7 (`huskFlanks`). None is a table: the counts `parts.mjs`
 * could not name are a partial sphere's, w·(2h − 1) triangles where a
 * closed orb has 2w(h − 1).
 */
export function grownDome(root, mat, opts) {
  const {
    name = 'pressure_dome',
    r,
    down,
    frame = xLong,
    at,
    rot,
    scale,
    cut: rule = METRE,
  } = opts;
  noCount(name, opts, 'facets');
  const placement = { scale, rot, yaw: frame === zLong };
  const counts = rule.orb(r, placement, { thetaLength: Math.PI * down });
  frame.part(root, name, shell(r, counts, { down }), mat, at, rot, scale);
  // The settled `[round, down]`, so what rings the dome can sit on its rows (`domeRings`).
  return counts;
}

/**
 * Growth rings round a dome, where it grew: each a torus lying flat at the
 * height of the dome's surface at polar angle `t` from the crown — y = cy +
 * squash·R·cos t — cresting `lift` beyond the dome's radius there, R·sin t +
 * lift, `tube` thick on the rule's two counts for the ring as the dome's
 * beam scale on its node presses it (`cut`, #919; the file's were 5 × 26).
 * The Bastion's four sit at t = 0.32, 0.62, 0.88 and 1.12 on its 6.2 dome,
 * 0.1 proud, thinning 0.3, 0.24, 0.2, 0.16 down the dome; the rule
 * reproduces all four buffers and heights to the float.
 *
 * `dome` = `{ rows, down }` seats each ring on the dome as cut rather than
 * on the sphere it was cut from (#919): a dome of `rows` meridian rows over
 * `down` of a half turn is a cone frustum between two rows, and at the
 * rule's four rows over the Bastion's 0.56π that skin lies up to 0.15 of a
 * unit inside the sphere midway between rows, where a ring 0.1 proud of
 * the sphere stood 0.39 m off the skin. The point on the chord between the
 * two rows at polar angle `t` is the ring's station — its height, and the
 * radius it crests `lift` beyond — so the ring is `lift` proud of what is
 * there. Without `dome` the sphere's own surface is used, as the file had
 * it and the rings were placed before the rule.
 */
export function domeRings(root, mat, opts) {
  const { name = 'growth_ring', centre, R, squash, lift, rings, scale, dome } = opts;
  const { cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const [cx, cy, cz] = centre;
  // The dome's skin at polar angle `t`: on the sphere, or on the chord
  // between the two rows that straddle `t`, read as [radius, height] of R.
  const skinAt = (t) => {
    if (!dome) return [Math.sin(t), Math.cos(t)];
    const step = (Math.PI * dome.down) / dome.rows;
    const k = Math.min(dome.rows - 1, Math.floor(t / step));
    const [ax, ay] = [Math.sin(k * step), Math.cos(k * step)];
    const [bx, by] = [Math.sin((k + 1) * step), Math.cos((k + 1) * step)];
    // Where the ray at angle t from the centre meets the chord A→B.
    const tan = Math.tan(t);
    const l = (ay * tan - ax) / (bx - ax - (by - ay) * tan);
    return [ax + l * (bx - ax), ay + l * (by - ay)];
  };
  rings.forEach(({ t, tube }, i) => {
    const [sx, sy] = skinAt(t);
    const ring = R * sx + lift;
    placed(
      root,
      `${name}_${i}`,
      torus(ring, tube, ...rule.torus(ring, tube, { scale })),
      mat,
      verbatim([cx, cy + squash * R * sy, cz], [Math.PI / 2, 0, 0], scale)
    );
  });
}

/**
 * Arcs of torus, each born in the XY plane and placed by its node — round a
 * dome's centre, all at `centre` with one `scale` on their nodes, rolled
 * `roll` about the keel and yawed `yaw` about the crown: the Bastion's five
 * reinforce ribs ("visible reinforcement ribs" — a quarter turn each, 6.076
 * by 0.18 on 4 × 22, rolled π/2), its three lit veins (6.231 by 0.07 on
 * 4 × 18, each its own arc a little over 0.9 and its own roll, 0.35, 0.47
 * and 0.59 short of π/2) and its two hull pipes ("external pipework" —
 * 6.324 by 0.16 and 0.13 on 5 × 16, arcs 0.9 and 1.15, yawed 3.9 and 4.5);
 * or each on a station of its own, `at` and `rot` — the Foundry's four
 * `hull_vein`s climbing its flanks, each its own radius and arc. `arcs`
 * lists each one's `yaw` (or `rot`) and whatever of `R`, `arc`, `tube`,
 * `roll`, `at` differs from the defaults at the top; `frame` is the kit's
 * `xLong` or `zLong`. The Bastion's file writes eight of its ten rotations
 * in three's other XYZ form of the same matrix, (±π, b, c − π); they are
 * written as (0, π − b, c), which is the form the other two are in and the
 * one that shows the pipes' yaws to be round.
 *
 * `sag` sets each arc out by a share of its own chord's sag (#919): an arc
 * of `n` segments has its facets' midpoints `R·(1 − cos(arc / 2n))` inside
 * its radius, and at the rule's two segments over the Bastion's 0.9 rad
 * veins that is 0.025 of it — a vein's chord dips under the dome's convex
 * skin between its two vertices, and from above the dome covers it. `sag`
 * is the fraction of that sag the radius is raised by, 1 (or `true`) for
 * the midpoints at the file's `R`; the count is settled again at the
 * raised radius until it holds. A share rather than the whole, because
 * the whole lifts the arc's vertices as far as it sinks its midpoints — on
 * the Bastion, set out in full, its ribs stood 0.7–2.3 m clear of the dome
 * and a vein's end ran 2.9 m into the crown bud — so a band whose chords
 * sink into an opaque dome takes none, and a lamp takes the least share
 * that shows it from above with its ends still clear of what they pass:
 * the Bastion's veins at a fifth show 16, 82 and 508 m² where the full
 * sag showed 137, 272 and 528 and none 0, 54 and 505. Without `sag` the
 * file's radius is built, as every arc was before the rule.
 */
export function domeArcs(root, mat, opts) {
  const { name, first = 0, frame = xLong, centre, scale, R, tube, arc, roll, arcs } = opts;
  const { cut: rule = METRE, sag = 0 } = opts;
  noCount(name, opts, 'facets');
  const share = sag === true ? 1 : Number(sag);
  arcs.forEach((a, i) => {
    const [ringT, ringArc] = [a.tube ?? tube, a.arc ?? arc];
    const rot = a.rot ?? [0, a.yaw, a.roll ?? roll];
    const placement = { scale, rot, yaw: frame === zLong };
    let ringR = a.R ?? R;
    let [radial, tubular] = rule.torus(ringR, ringT, placement, ringArc);
    if (share > 0)
      for (let k = 0; k < 4; k++) {
        const raised = (a.R ?? R) / Math.pow(Math.cos(ringArc / (2 * tubular)), share);
        const counts = rule.torus(raised, ringT, placement, ringArc);
        ringR = raised;
        if (counts[1] === tubular) {
          [radial, tubular] = counts;
          break;
        }
        [radial, tubular] = counts;
      }
    frame.part(
      root,
      `${name}_${first + i}`,
      new THREE.TorusGeometry(ringR, ringT, radial, tubular, ringArc),
      mat,
      a.at ?? centre,
      rot,
      scale
    );
  });
}

/**
 * Lit ports round a dome — "sustained glow from ports and working lights":
 * orbs of `r` in the lamp on the rule's counts, one buffer shared by all as
 * the file has it, each where the export put it. The Bastion's eight sit a
 * little above the dome's waist at eight radii between 6.23 and 6.31 from
 * its centre, on no rule the port could find, so the places are the file's
 * — in plan. `on` names the dome and `centre` its centre, and each port is
 * then seated on the dome along the ray from the centre through its
 * station, half its radius into the skin (#919): the file hung them on the
 * sphere, and on the dome as the rule cuts it three stood 0.67–1.34 m off
 * and five 0.005–2.7 m. Along the ray and not straight down (kit.mjs
 * `seat`), because a port sits on the dome's flank: dropped, it slid
 * 3–5.7 m down the slope into the lowest growth ring (hull-reviewer, the
 * first round). A ray that meets nothing leaves the port at its station.
 */
export function portLights(root, mat, opts) {
  const { name = 'port_light', r, at, on = null, centre = [0, 0, 0] } = opts;
  const { cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const geo = new THREE.SphereGeometry(r, ...rule.orb(r));
  const dome = on ? root.getObjectByName(on) : null;
  if (on && !dome) throw new Error(`${name}: no part named ${on} to seat on`);
  if (dome) root.updateMatrixWorld(true);
  const caster = new THREE.Raycaster();
  at.forEach((p, i) => {
    let station = p;
    if (dome) {
      const origin = new THREE.Vector3(...centre);
      const dir = new THREE.Vector3(...p).sub(origin).normalize();
      // Cast from far outside back toward the centre: the dome's skin faces
      // out, and a ray from inside meets only its back, which three's
      // raycaster passes over. The first hit is the outer skin.
      const reach = origin.distanceTo(new THREE.Vector3(...p)) * 4 + 1;
      caster.set(origin.clone().addScaledVector(dir, reach), dir.clone().negate());
      caster.far = Infinity;
      const [first] = caster.intersectObject(dome, false);
      if (first) station = first.point.addScaledVector(dir, r / 2).toArray();
    }
    placed(root, `${name}_${i}`, geo, mat, verbatim(station));
  });
}

/**
 * Root buttresses — "anchored to the seabed", grown: capsules (kit.mjs
 * `capsule`, `facets` [cap, radial]) each its own girth and length, laid
 * over `roll` about the keel and yawed each its own way, skinned alternately
 * from the first, placed by `frame`. A matched pair is refused, as
 * `rootGrips` refuses one on the turret. The Bastion's seven
 * (`root_buttress`, on 3 × 7) lie 0.18 short of flat and roughly along the
 * dome's radius, where the turret's five lie across it; the Foundry's five
 * and the Refinery's six `root_anchor`s are the turret's 3 × 6 capsules
 * laid 0.14 and 0.15 short of flat. On every file some of the rotations are
 * written in three's (π, b, −roll) form and the rest in (0, yaw, roll), the
 * same matrix, and all are written here in the second.
 */
export function rootButtresses(root, skins, opts) {
  const { name = 'root_buttress', frame = xLong, roll, grips, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  refuseMirror(name, grips, ({ r, length }) => `${r},${length}`);
  grips.forEach(({ r, length, at, yaw }, i) =>
    frame.part(
      root,
      `${name}_${i}`,
      capsule(r, length, ...rule.capsule(r)),
      skins[i % skins.length],
      at,
      [0, yaw, roll]
    )
  );
}

/**
 * A docking collar: the collar, a frustum laid on its side — a quarter turn
 * about the keel — and yawed out `yaw`; the lip round its mouth, a torus
 * stood on edge at π/2 + yaw; and the lit mouth, a thin drum in the collar's
 * own attitude, each on the rule's count at its own radius (`cut`, #919).
 * Exported collar, lip, mouth, as the file has them, under
 * `docking_<part>_<tag>`. The Bastion's `main` (1.5 to 1.9 by 2.6, yawed
 * −0.4 off the +x flank; the file cut it on 9) and `small` (0.95 to 1.25 by
 * 2, yawed 0.75, aft and to starboard; 8). The lip's and the mouth's places
 * are the file's and not a distance along the collar's axis — each sits a
 * few centimetres off it.
 */
export function dockingCollar(root, mats, opts) {
  const { collar: collarMat, lip: lipMat, mouth: mouthMat } = mats;
  const { tag, yaw, collar, lip, mouth, cut: rule = METRE } = opts;
  noCount(`docking_collar_${tag}`, collar, 'facets');
  noCount(`docking_lip_${tag}`, lip, 'facets');
  const attitude = [0, yaw, Math.PI / 2];
  const [a, b] = collar.radii;
  placed(
    root,
    `docking_collar_${tag}`,
    cyl(a, b, collar.length, rule.cyl(a, b, collar.length)),
    collarMat,
    verbatim(collar.at, attitude)
  );
  placed(
    root,
    `docking_lip_${tag}`,
    torus(lip.R, lip.tube, ...rule.torus(lip.R, lip.tube)),
    lipMat,
    verbatim(lip.at, [0, Math.PI / 2 + yaw, 0])
  );
  placed(
    root,
    `docking_mouth_${tag}`,
    cyl(mouth.r, mouth.r, mouth.t, rule.cyl(mouth.r, mouth.r, mouth.t)),
    mouthMat,
    verbatim(mouth.at, attitude)
  );
}

/**
 * A gill organ — "paired gill organs with vent slits exhaling a faint
 * haze": a frame of its own (the file's `gill-organ-<side>`, placed
 * verbatim) holding the mound, an orb squashed to `mound.scale` and rolled
 * `mound.roll`; `slits.count` vent slits, each with its "faint
 * bioluminescent breathing line" lit beside it; and the haze, a cone
 * standing over the top in the translucent ink. The slits are one rule,
 * recovered from the file to the float: the k-th yaws `yaw0 + k·pitch`
 * about the mound's crown, sits at (0.72·sin yaw, 0.28, 0.28·cos yaw − 0.14)
 * pitched 0.5 forward, and its breathing line at (0.78·sin yaw, 0.3, the
 * same z) in the same attitude. Port is −z (#642): the file's `-port` frame
 * is at z −0.35 and its `-stb` at +0.35, and the two are not a mirrored
 * pair — the starboard organ sits where the port one lands turned half a
 * turn about the crown, with its yaw and its rolls merely negated, so each
 * is grown its own way and the script says which by `side`.
 *
 * Two things a *hull* carrying these needs and the structure does not.
 * `haze` is optional: the Bower's cloud is drawn around the hull by the
 * renderer and never on it (docs/asset-prompts-3d.md, UNIT — Bower), so a
 * caller that passes none gets an organ with no fog geometry. It is
 * present on the Veil and stays, so the structure's file is unchanged.
 * `sep` is the separator between the parts of a name — `-` here, as every
 * Veil part is hyphenated, and `_` for a hull, whose parts are not — and
 * `prefix` the stem of the name, `gill`. Defaults leave
 * `gill-organ-port`, `gill-mound-port`, `gill-slit-port-1`,
 * `gill-breath-line-port-1` and `gill-haze-port` exactly as the approved
 * export has them.
 *
 * `lines` places the breathing lines by their own rule instead of beside
 * their slits (#890, the light axis of #540). Beside the slits they are
 * inside the mound and under the haze cone — every slit and line the
 * approved Veil carries sits below the mound's skin, and the cone's top
 * disc owns every top-down cell beneath it — so a line there is a lamp no
 * map sees. "Breathing lines *around* the gills" is the block's phrase,
 * and this rule draws that: the k-th line stands on the mound's upper skin
 * at plan bearing `bearings[k]` (yawed about the organ's crown, +z at 0)
 * and plan reach `reach` from it, its long axis laid tangent round the
 * mound, sunk `sink` below the skin at its middle and leaned `lean`
 * radians outward about that axis so its foot is in the mound and its head
 * in the open — a broken ring of light round the gill's shoulder, outside
 * the haze's footprint where the caller puts the reach past the cone's
 * top radius. The skin height is the rolled mound's own, solved on the
 * ellipsoid, so a line follows the mound whatever its squash and roll. The
 * Veil's eight are the only caller; the Bower passes none and its lines
 * stay beside their slits, clad (hulls/bower.mjs).
 */
export function gillOrgan(root, mats, opts) {
  const { mound: moundMat, slit: slitMat, breath: breathMat, haze: hazeMat } = mats;
  const { side, at, yaw, mound, slits, haze, lines, prefix = 'gill', sep = '-' } = opts;
  const { cut: rule = METRE } = opts;
  const n = (...w) => [prefix, ...w].join(sep);
  noCount(n('mound', side), mound, 'facets');
  const organ = group(root, n('organ', side), verbatim(at, [0, yaw, 0]));
  placed(
    organ,
    n('mound', side),
    new THREE.SphereGeometry(1, ...rule.orb(1, { scale: mound.scale, parent: organ })),
    moundMat,
    verbatim([0, 0, 0], [0, 0, mound.roll], mound.scale)
  );
  const { count = 4, yaw0 = -0.5, pitch = 0.34, tilt = 0.5, slit, breath } = slits;
  const { y = [0.28, 0.3], reach = [0.72, 0.78], lift = 0.28, sink = 0.14, out = 0 } = slits;
  // `out` moves each slit that far along the ray from the organ's origin
  // through its station (#919): the file set the slits in a ten-by-six
  // mound with two corners showing, and the rule's sixteen-by-eight mound
  // fills out to its sphere and swallowed two of the eight whole; at 0.05
  // every slit shows at least two corners again, as the file's did.
  const proud = (x, yy, z) => {
    const v = new THREE.Vector3(x, yy, z);
    return v.addScaledVector(v.clone().normalize(), out).toArray();
  };
  // The mound's upper skin at plan (x, z): the unit orb scaled `mound.scale`
  // and rolled `mound.roll` about z, un-rolled and solved for y — the upper
  // root of the quadratic the ellipsoid gives.
  const skin = (x, z) => {
    const [sx, sy, sz] = mound.scale;
    const c = Math.cos(mound.roll);
    const s = Math.sin(mound.roll);
    const A = (s / sx) ** 2 + (c / sy) ** 2;
    const B = 2 * x * c * s * (1 / sx ** 2 - 1 / sy ** 2);
    const C = ((x * c) / sx) ** 2 + ((x * s) / sy) ** 2 + (z / sz) ** 2 - 1;
    const D = B * B - 4 * A * C;
    if (D < 0) throw new Error(`${n('breath', 'line', side)}: (${x}, ${z}) is off the mound`);
    return (-B + Math.sqrt(D)) / (2 * A);
  };
  for (let k = 0; k < count; k++) {
    const a = yaw0 + pitch * k;
    const z = lift * Math.cos(a) - sink;
    placed(
      organ,
      n('slit', side, k + 1),
      box(...slit),
      slitMat,
      verbatim(proud(reach[0] * Math.sin(a), y[0], z), [tilt, a, 0])
    );
    if (lines) {
      const b = lines.bearings[k];
      const lx = lines.reach * Math.sin(b);
      const lz = lines.reach * Math.cos(b);
      placed(
        organ,
        n('breath', 'line', side, k + 1),
        box(...breath),
        breathMat,
        // XYZ: the roll about the box's own long axis first, then the yaw
        // that lays that axis tangent at bearing `b` — which carries the
        // box's local −x, the way the roll tipped its head, onto +radial.
        verbatim([lx, skin(lx, lz) - lines.sink, lz], [0, b + Math.PI / 2, lines.lean])
      );
    } else
      placed(
        organ,
        n('breath', 'line', side, k + 1),
        box(...breath),
        breathMat,
        verbatim([reach[1] * Math.sin(a), y[1], z], [tilt, a, 0])
      );
  }
  if (haze) {
    noCount(n('haze', side), haze, 'facets');
    const [a, b] = haze.radii;
    placed(
      organ,
      n('haze', side),
      cyl(a, b, haze.h, rule.cyl(a, b, haze.h, { parent: organ })),
      hazeMat,
      verbatim([0, haze.y, 0], [0, 0, haze.roll])
    );
  }
  return organ;
}

/**
 * The bed's skin under a plan point: the height of the highest of the
 * bed's triangles over it — the barycentric test glb.mjs `topDown`
 * rasterises a whole model with, run for one point — over `meshes` as they
 * stand, with their frames brought up to date first. The triangles are
 * read into world space once and bucketed by their plan boxes, so a read
 * costs a dozen triangle tests and a bar's pose search (`veinRing`) can
 * afford a quarter of a million of them; three's Raycaster, which the
 * first cut read with, costs fifty times that a read — the Directorate's
 * `carapaceRank` seats four studs with it and can afford to. Throws where
 * nothing is under the point, since a vein laid on nothing is a bug in
 * the caller's numbers and not a place.
 */
function skinReader(meshes) {
  let top = meshes[0];
  while (top.parent) top = top.parent;
  top.updateMatrixWorld(true);
  const cell = 0.05;
  const key = (x, z) => Math.floor(x / cell) * 65536 + Math.floor(z / cell);
  const buckets = new Map();
  for (const mesh of meshes) {
    const { position } = mesh.geometry.attributes;
    const { index } = mesh.geometry;
    const n = index ? index.count : position.count;
    for (let k = 0; k < n; k += 3) {
      const tri = [0, 1, 2].map((j) =>
        new THREE.Vector3()
          .fromBufferAttribute(position, index ? index.getX(k + j) : k + j)
          .applyMatrix4(mesh.matrixWorld)
      );
      const xs = tri.map((p) => p.x);
      const zs = tri.map((p) => p.z);
      for (let i = Math.floor(Math.min(...xs) / cell); i <= Math.floor(Math.max(...xs) / cell); i++)
        for (
          let j = Math.floor(Math.min(...zs) / cell);
          j <= Math.floor(Math.max(...zs) / cell);
          j++
        ) {
          const b = i * 65536 + j;
          if (!buckets.has(b)) buckets.set(b, []);
          buckets.get(b).push(tri);
        }
    }
  }
  return (x, z, what) => {
    let y = -Infinity;
    for (const [p0, p1, p2] of buckets.get(key(x, z)) ?? []) {
      // The weights as `topDown` has them since #639, when the two were
      // found swapped there: on vertex 1, cross(P − P0, P2 − P0) / det; on
      // vertex 2, cross(P1 − P0, P − P0) / det.
      const det = (p1.x - p0.x) * (p2.z - p0.z) - (p2.x - p0.x) * (p1.z - p0.z);
      if (Math.abs(det) < 1e-12) continue;
      const l1 = ((x - p0.x) * (p2.z - p0.z) - (p2.x - p0.x) * (z - p0.z)) / det;
      const l2 = ((p1.x - p0.x) * (z - p0.z) - (x - p0.x) * (p1.z - p0.z)) / det;
      const l0 = 1 - l1 - l2;
      if (l0 < -1e-9 || l1 < -1e-9 || l2 < -1e-9) continue;
      y = Math.max(y, l0 * p0.y + l1 * p1.y + l2 * p2.y);
    }
    if (y === -Infinity)
      throw new Error(`${what}: nothing under (${x.toFixed(3)}, ${z.toFixed(3)})`);
    return y;
  };
}

/**
 * A vein ring round a lobe — "faint vein rings round the lobes", the
 * Veil's: a frame of the file's name at the origin holding `count` boxes,
 * the k-th at bearing `centre − span/2 + (k + ½)·span/count` on a circle
 * of `r` about `at` = [cx, cz] in plan, laid tangent (yawed −(bearing +
 * π/2)) and cut r·(span/count)·`overlap` long by `section` [tall, wide] —
 * the segments overlap by 8 % so the arc reads as one line. The Veil's
 * four: `vein-ring-core`, nine on 1.35 about the crown over 2.2 rad
 * centred on 1.5; `vein-ring-core-2`, eight on 1.75 over 2.0 on 4.3;
 * `vein-ring-west`, seven on 0.95 about the west lobe over 2.2 on 2.3;
 * `vein-ring-east`, seven on 0.9 about the east over 2.1 on −0.75. The
 * plan stations are the approved file's own, to the double.
 *
 * Each segment lies *on* the bed (#893, the light axis of #540). The
 * approved file laid every ring flat at one height on its lobe's waist,
 * which put all thirty-one segments inside the lobe they circle — a lamp
 * no map sees — and #890 clad them for it, reading a ring no band named as
 * dark; #893 settled it the other way, more lights, with the block naming
 * them among the resting lamps. So each is laid as a plank on rough
 * ground, by two clauses read under its own faces, on the skin the meshes
 * in `on` — the lobes and the growth rings, as they stand — present
 * straight down (`skinReader`). A pose puts the bar's top face in the
 * plane y = μu + νv over its footprint (u along the tangent, v across it,
 * inward), its length along the tangent within that plane and its width
 * across it, so the plane's slopes are the face's, exactly. In a pose the
 * first clause sets the height that puts the bar's mid-plane `sink` under
 * the highest reading beneath its top — the top a quarter of the section,
 * 0.0125, proud of the high spot — and the second the height above which
 * some reading beneath its bottom is clear of the bar by more than
 * `sink`. The bar takes the pose in which the two disagree least: on a
 * skin the section holds, the pose with the most to spare between them,
 * which is the one lying snuggest; on one it cannot hold, the pose that
 * leaves the least of the skin above the top once the bottom is held —
 * and there the second clause wins, the bar never floats, its top gives
 * up its 0.0125 over the high spot, and past that the skin comes up
 * through it: a vein sinking under the skin rather than a bar standing
 * off it. The search is every 3° of pitch over ±45° and of roll over
 * ±75° on a 17 × 3 grid of each face, then every ½° over ±4° of the best
 * on 33 × 5; the two clauses are then read on 81 × 13, so they hold
 * between the search's points and not only at them. That is where a ring
 * runs off one lobe onto another or through the cleft between two (the
 * Veil's four such segments are named, with what remains,
 * in structures/spore-veil-pelagia.mjs); everywhere else the two clauses
 * agree and the bar is seated. The pose's axes and the yaw that lays the
 * tangent round the ring compose one matrix, written as the XYZ Euler
 * `add` takes.
 */
export function veinRing(root, mat, opts) {
  const { name, at, r, centre, span, count, section = [0.045, 0.06], overlap = 1.08 } = opts;
  const { on, sink = 0.01 } = opts;
  const [cx, cz] = at;
  const [tall, wide] = section;
  const frame = group(root, name);
  const step = span / count;
  const length = r * step * overlap;
  const skin = skinReader(on);
  // The bar's footprint as a grid, `nu` stations along it by `nv` across.
  const grid = (nu, nv) => {
    const g = [];
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++)
        g.push([-length / 2 + (length * i) / (nu - 1), -wide / 2 + (wide * j) / (nv - 1)]);
    return g;
  };
  const coarse = grid(17, 3);
  const fine = grid(33, 5);
  const dense = grid(81, 13);
  const rad = (deg) => (deg * Math.PI) / 180;
  for (let k = 0; k < count; k++) {
    const a = centre - span / 2 + (k + 0.5) * step;
    const seg = `${name}-seg-${k + 1}`;
    const x = cx + r * Math.cos(a);
    const z = cz + r * Math.sin(a);
    // A pose's axes in the unyawed frame — x along the tangent, y up, z
    // inward: the length along the tangent lifted into the plane, the
    // plane's normal, and the width across it in the plane.
    const pose = (mu, nv) => {
      const ex = new THREE.Vector3(1, mu, 0).normalize();
      const n = new THREE.Vector3(-mu, 1, -nv).normalize();
      return { ex, n, ez: ex.clone().cross(n) };
    };
    // The two clauses in a pose, read on grid `g` of each face: `seated`,
    // the height that puts the mid-plane `sink` under the highest reading
    // beneath the top; `floor`, the height above which some reading
    // beneath the bottom is clear of it by more than `sink`.
    const clauses = ({ ex, n, ez }, g) => {
      let seated = -Infinity;
      let floor = Infinity;
      for (const [u, v] of g)
        for (const h of [tall / 2, -tall / 2]) {
          const X = u * ex.x + h * n.x + v * ez.x;
          const Y = u * ex.y + h * n.y + v * ez.y;
          const Z = u * ex.z + h * n.z + v * ez.z;
          const s = skin(
            x - X * Math.sin(a) - Z * Math.cos(a),
            z + X * Math.cos(a) - Z * Math.sin(a),
            seg
          );
          if (h > 0) seated = Math.max(seated, s - Y + (tall / 2 - sink));
          else floor = Math.min(floor, s - Y + sink);
        }
      return [seated, floor];
    };
    let best;
    const consider = (p, q, g) => {
      const [seated, floor] = clauses(pose(Math.tan(rad(p)), Math.tan(rad(q))), g);
      if (!best || seated - floor < best.excess) best = { p, q, excess: seated - floor };
    };
    for (let p = -45; p <= 45; p += 3) for (let q = -75; q <= 75; q += 3) consider(p, q, coarse);
    const { p: p0, q: q0 } = best;
    best = undefined;
    for (let p = p0 - 4; p <= p0 + 4; p += 0.5)
      for (let q = q0 - 4; q <= q0 + 4; q += 0.5) consider(p, q, fine);
    const axes = pose(Math.tan(rad(best.p)), Math.tan(rad(best.q)));
    const [seated, floor] = clauses(axes, dense);
    const y = Math.min(seated, floor);
    const e = new THREE.Euler().setFromRotationMatrix(
      new THREE.Matrix4()
        .makeRotationY(-(a + Math.PI / 2))
        .multiply(new THREE.Matrix4().makeBasis(axes.ex, axes.n, axes.ez)),
      'XYZ'
    );
    placed(frame, seg, box(length, tall, wide), mat, verbatim([x, y, z], [e.x, e.y, e.z]));
  }
  return frame;
}

/**
 * How far up-stalk a spore stalk's upper stem leans across, per unit of
 * its height: 0.0298876264947198 on all six of the Veil's, identical to
 * fifteen places, and no expression in the stalk's two leans (0.06 and
 * 0.16) or its proportions that the port could find reproduces it — so it
 * is carried as the file's number rather than a guess at its origin. The
 * pod and its tip sit 1.4 times as far across, exactly.
 */
const STALK_SWAY = 0.0298876264947198;

/**
 * A spore stalk — "slender spore stalks swaying above ... dim lit tips on
 * the stalks only": a frame of its own (`stalk-<n>`, placed verbatim, each
 * leaned its own way off the bed) holding a two-piece stem, the pod and its
 * lit tip, all one rule of the stalk's height `H`: the lower stem 0.55H
 * tall, 0.075 to 0.05 across on 7 facets, centred 0.27H up and leaned 0.06
 * about the keel; the upper 0.45H tall, 0.05 to 0.032, centred 0.75H up
 * and `STALK_SWAY`·H across, leaned 0.16; the pod a 7 × 5 orb of 0.13
 * drawn 1.35 tall at 0.98H up and 1.4 times as far across; the tip a 6 × 4
 * orb of 0.07 drawn 1.2 tall, 0.16 above the pod. The Veil's six stand 2.3,
 * 2.7, 2, 1.8, 3.1 and 1.5 tall; the rule reproduces all twenty-four nodes
 * to the double.
 *
 * Every dimension above is absolute in the stalk's own frame, which is what
 * makes the rule reproduce the file — so a *hull* growing these smaller
 * takes them down by the frame's own `scale` rather than by `H` alone,
 * or the stem stays 0.15 across however short it gets (hulls/bower.mjs).
 * `sep` is `gillOrgan`'s: `-` for the Veil's hyphenated parts, `_` for a
 * hull's.
 */
export function sporeStalk(root, mats, opts) {
  const { lower: lowerMat, upper: upperMat, pod: podMat, tip: tipMat } = mats;
  const { name, H, sway = STALK_SWAY, sep = '-', cut: rule = METRE, ...placement } = opts;
  const stalk = group(root, name, placement);
  // Every count the rule's for the part as the stalk's own frame presses it
  // (`cut`, #919): the file's stems were seven-sided, its pod 7 × 5, its tip 6 × 4.
  const under = (scale) => ({ scale, parent: stalk });
  placed(
    stalk,
    `${name}${sep}stem${sep}lower`,
    cyl(0.05, 0.075, 0.55 * H, rule.cyl(0.05, 0.075, 0.55 * H, under())),
    lowerMat,
    verbatim([0, 0.27 * H, 0], [0, 0, 0.06])
  );
  placed(
    stalk,
    `${name}${sep}stem${sep}upper`,
    cyl(0.032, 0.05, 0.45 * H, rule.cyl(0.032, 0.05, 0.45 * H, under())),
    upperMat,
    verbatim([sway * H, 0.75 * H, 0], [0, 0, 0.16])
  );
  placed(
    stalk,
    `${name}${sep}pod`,
    new THREE.SphereGeometry(0.13, ...rule.orb(0.13, under([1, 1.35, 1]))),
    podMat,
    verbatim([1.4 * sway * H, 0.98 * H, 0], [0, 0, 0], [1, 1.35, 1])
  );
  placed(
    stalk,
    `${name}${sep}pod${sep}tip`,
    new THREE.SphereGeometry(0.07, ...rule.orb(0.07, under([1, 1.2, 1]))),
    tipMat,
    verbatim([1.4 * sway * H, 0.98 * H + 0.16, 0], [0, 0, 0], [1, 1.2, 1])
  );
  return stalk;
}

/**
 * Root flares — the bed "grown into the seabed": cones of `radii` [tip,
 * foot] by `length` on `facets` round the bed's edge, sunk to `y`, the k-th
 * yawed `yaw0 − k·2π/count` and leaned `lean` on the even ones, `lean +
 * leanStep` on the odd. The lean is about the frame's own x *before* the
 * yaw — an XYZ Euler — so every flare tips the same way, toward +z, and
 * the yaw only spins each cone about its own axis: the file's rotation,
 * kept, and worth knowing before the bake is read. The Veil's seven lean
 * 0.6847 and π/3 more by turns, on bearings a wobble off their yaws at
 * seven radii between 2.08 and 2.53 from the crown, so their places are the
 * file's.
 */
export function rootFlares(root, mat, opts) {
  const { name = 'root-flare', radii, length, y, lean, leanStep = Math.PI / 3 } = opts;
  const { yaw0, at, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const [a, b] = radii;
  at.forEach(([x, z], k) =>
    placed(
      root,
      `${name}-${k + 1}`,
      cyl(a, b, length, rule.cyl(a, b, length)),
      mat,
      verbatim([x, y, z], [lean + (k % 2) * leanStep, yaw0 - (k * 2 * Math.PI) / at.length, 0])
    )
  );
}

/**
 * The husk flanks either side of the Foundry's bay — the Commune's "unit
 * production hall", grown: on each flank (`{ name, n, lobes }`,
 * `husk_lobe_${name}_${i}`) a rank of lobes, each an orb of `facets`
 * stopped `down` of the way to its pole (`grownDome`) and squashed by its
 * own `scale`, pitched a little its own way and rolled outboard by its
 * `rot`; and round each, `lobe_ring_${n}_${i}_${j}`, growth rings where it
 * grew — a unit torus of `ring.facets` and its own `tube` at fraction `f`
 * up the lobe's own axis, scaled to the lobe's section there,
 * [sx·√(1 − f²), sz·√(1 − f²), 1], lying flat and rolled with the lobe.
 * The rule reproduces all twenty rings' nodes to the double; the fractions
 * and tubes are the file's, no two alike. In the file's order: each lobe
 * then its rings, the +x flank first — which a Z-long port names port
 * (#642; see structures/foundry-pelagia.mjs).
 */
export function huskFlanks(root, { skin, ring: ringMat }, opts) {
  const { frame = zLong, down = 0.62, flanks, cut: rule = METRE } = opts;
  noCount('husk_lobe', opts, 'facets', 'ring');
  for (const { name, n, lobes } of flanks)
    lobes.forEach(({ at, rot, scale, rings }, i) => {
      grownDome(root, skin, {
        name: `husk_lobe_${name}_${i}`,
        r: 1,
        down,
        frame,
        at,
        rot,
        scale,
        cut: rule,
      });
      const roll = rot[2];
      const [sx, sy, sz] = scale;
      rings.forEach(({ f, tube }, j) => {
        const g = Math.sqrt(1 - f * f);
        const pressed = [sx * g, sz * g, 1];
        frame.part(
          root,
          `lobe_ring_${n}_${i}_${j}`,
          torus(1, tube, ...rule.torus(1, tube, { scale: pressed, yaw: frame === zLong })),
          ringMat,
          [at[0] - Math.sin(roll) * sy * f, at[1] + Math.cos(roll) * sy * f, at[2]],
          [Math.PI / 2, 0, roll],
          pressed
        );
      });
    });
}

/**
 * Husk knuckles: orbs of `facets` in the ridge ink where the lobes meet,
 * three a flank, each its own radius — `husk_knuckle_${i}`, `[r, at]`
 * each. A matched pair is refused.
 */
export function huskKnuckles(root, mat, opts) {
  const { frame = zLong, knuckles, cut: rule = METRE } = opts;
  noCount('husk_knuckle', opts, 'facets');
  refuseMirror('husk_knuckle', knuckles, ([r]) => r);
  knuckles.forEach(([r, at], i) =>
    frame.part(root, `husk_knuckle_${i}`, new THREE.SphereGeometry(r, ...rule.orb(r)), mat, at)
  );
}

/**
 * The outrigger lobes off the Foundry's corners: the big one with a growth
 * ring round it, the small one with a pale bud on it — `outrigger_lobe_big`,
 * `outrigger_ring_big`, `outrigger_lobe_small`, `outrigger_bud`, in that
 * order. The lobes are orbs of `r` on `facets`, squashed and yawed by their
 * nodes; the ring a torus of `R` and `tube` lying flat; the bud an orb.
 */
export function outriggerLobes(root, { skin, ring: ringMat, bud: budMat }, opts) {
  const { frame = zLong, big, ring, small, bud, cut: rule = METRE } = opts;
  const yaw = frame === zLong;
  const orbOf = (what, o) => {
    noCount(what, o, 'facets');
    return new THREE.SphereGeometry(o.r, ...rule.orb(o.r, { ...o, yaw }));
  };
  noCount('outrigger_ring_big', ring, 'facets');
  frame.part(
    root,
    'outrigger_lobe_big',
    orbOf('outrigger_lobe_big', big),
    skin,
    big.at,
    big.rot,
    big.scale
  );
  frame.part(
    root,
    'outrigger_ring_big',
    torus(ring.R, ring.tube, ...rule.torus(ring.R, ring.tube, { ...ring, yaw })),
    ringMat,
    ring.at,
    ring.rot,
    ring.scale
  );
  const smallLobe = orbOf('outrigger_lobe_small', small);
  frame.part(root, 'outrigger_lobe_small', smallLobe, skin, small.at, small.rot, small.scale);
  frame.part(root, 'outrigger_bud', orbOf('outrigger_bud', bud), budMat, bud.at);
}

/**
 * The stern pod closing the Foundry's blind end: a squashed orb with a
 * growth ring lying flat round it and a pale bud on its shoulder —
 * `stern_pod`, `stern_ring`, `stern_bud`.
 */
export function sternPod(root, { skin, ring: ringMat, bud: budMat }, opts) {
  const { frame = zLong, pod, ring, bud, cut: rule = METRE } = opts;
  const yaw = frame === zLong;
  noCount('stern_pod', pod, 'facets');
  noCount('stern_ring', ring, 'facets');
  noCount('stern_bud', bud, 'facets');
  frame.part(
    root,
    'stern_pod',
    new THREE.SphereGeometry(pod.r, ...rule.orb(pod.r, { ...pod, yaw })),
    skin,
    pod.at,
    pod.rot,
    pod.scale
  );
  frame.part(
    root,
    'stern_ring',
    torus(ring.R, ring.tube, ...rule.torus(ring.R, ring.tube, { ...ring, yaw })),
    ringMat,
    ring.at,
    ring.rot,
    ring.scale
  );
  const pale = new THREE.SphereGeometry(bud.r, ...rule.orb(bud.r, { yaw }));
  frame.part(root, 'stern_bud', pale, budMat, bud.at);
}

/**
 * The Refinery's silos — "a rank of upright silos", grown: each a drum of
 * `facets` tapering to `taper` of its radius `R` at the top, `h` tall,
 * stood at `at` = [x, z] and turned by a YXZ Euler of its own `lean`, `yaw`
 * and the same `lean` again — which is how all four files' nodes decompose,
 * to the double; a hemisphere cap of `cap.of`·R on `cap.facets`, squashed
 * `cap.squash`, on its top; growth rings round it, `silo_ring_${n}_${j}`,
 * each a torus of its own `R` and `tube` lying flat at its own `y`; a pale
 * bud of `bud.r` `bud.lift`·R above the top on the silos that grew one
 * (`bud: true` — two of the Refinery's four); and a lit vein, a torus of
 * `vein.of`·R and `vein.tube` over `vein.arc` (0.65 of a half-turn),
 * `vein.at` of the height up, rolled `vein.roll` and yawed its own way. In
 * the file's order: silo, cap, rings, bud, vein. The drum wears `skin`
 * unless the silo says otherwise (the Refinery's fourth is chitin where
 * the rest are algae); the cap is always `cap`'s.
 *
 * That upright vein is a lamp the maps barely see (#890, the light axis
 * of #540): its plane holds the silo's axis, so all but the last few
 * degrees of its arc run inside the drum, and the nub that does emerge
 * sits at mid-height under the next ring up — two of the Refinery's four
 * showed under a cell from above, the other two a few square metres.
 * `vein.lay: 'flat'` lays it round the silo instead: a hoop of `vein.hug`
 * times the wall's corner radius at `vein.at` of the height, centred on
 * the leaned axis there, tilted `vein.tilt` off level with its `arc` on
 * the rising side and yawed the silo's own way, so what the block calls
 * "visible machinery light" is a band a top-down map sees whole. The
 * drum was a nine-sided prism whose flats lay at 0.94 of its corner
 * radius, so a `hug` a little under 1 — 0.97 — ran the wall through the
 * tube's core at corners and flats alike; a hug over 1 leaves the tube
 * floating off the drum, which is what the first cut did at 1.09 (review,
 * F1). At the rule's sixteen the flats lie at 0.98 and the hoop is itself
 * a fifteen-gon sagging 0.022 of its radius, so 0.97 buried the Refinery's
 * veins to a few square metres from above and it hugs at 1.0 since the
 * facet pass (#919; structures/refinery-pelagia.mjs). The caller puts `at`
 * above the highest ring, where nothing wider stands over it. Upright
 * stays the default, as the file has it.
 */
export function silos(root, mats, opts) {
  const { skin: skinMat, cap: capMat, ring: ringMat, bud: budMat, vein: veinMat } = mats;
  const {
    frame = xLong,
    taper = 0.72,
    cap = { of: 0.74, squash: 0.75 },
    ring = {},
    bud = { r: 0.5, lift: 0.62 },
    vein = {
      of: 0.92,
      tube: 0.06,
      arc: Math.PI * 0.65,
      at: 0.55,
      roll: Math.PI / 2 - 0.5,
    },
    silos: list,
    cut: rule = METRE,
  } = opts;
  noCount('silo', opts, 'facets');
  for (const [what, o] of [
    ['silo_cap', cap],
    ['silo_ring', ring],
    ['silo_bud', bud],
    ['silo_vein', vein],
  ])
    noCount(what, o, 'facets');
  const yaw = frame === zLong;
  for (const s of list) {
    const { n, R, h, lean, yaw: turn } = s;
    const [x, z] = s.at;
    const stance = eulerXYZ([lean, turn, lean], 'YXZ');
    frame.part(
      root,
      `silo_${n}`,
      cyl(taper * R, R, h, rule.cyl(taper * R, R, h, { yaw })),
      s.skin ?? skinMat,
      [x, h / 2, z],
      stance
    );
    const lid = [1, cap.squash, 1];
    frame.part(
      root,
      `silo_cap_${n}`,
      shell(cap.of * R, rule.orb(cap.of * R, { scale: lid, yaw }, { thetaLength: Math.PI / 2 }), {
        down: 0.5,
      }),
      capMat,
      [x, h, z],
      [0, 0, 0],
      lid
    );
    s.rings.forEach(({ y, R: rr, tube }, j) =>
      frame.part(
        root,
        `silo_ring_${n}_${j}`,
        torus(rr, tube, ...rule.torus(rr, tube, { yaw })),
        ringMat,
        [x, y, z],
        [Math.PI / 2, 0, 0]
      )
    );
    if (s.bud)
      frame.part(
        root,
        `silo_bud_${n}`,
        new THREE.SphereGeometry(bud.r, ...rule.orb(bud.r, { yaw })),
        budMat,
        [x, h + bud.lift * R, z]
      );
    if (vein.lay === 'flat') {
      // A silo may carry its hoop at its own height (`s.vein.at`): where
      // its rings stop is where the band above them starts.
      const at = s.vein.at ?? vein.at;
      const wall = R * (1 - (1 - taper) * at);
      // The drum turns about its middle, so at `at` of the height its axis
      // stands (at − ½)·h up the leaned stance from there.
      const off = new THREE.Vector3(0, (at - 0.5) * h, 0).applyEuler(
        new THREE.Euler(...stance, 'XYZ')
      );
      const hoop = vein.hug * wall;
      frame.part(
        root,
        `silo_vein_${n}`,
        new THREE.TorusGeometry(
          hoop,
          vein.tube,
          ...rule.torus(hoop, vein.tube, { yaw }, vein.arc),
          vein.arc
        ),
        veinMat,
        [x + off.x, h / 2 + off.y, z + off.z],
        // YXZ, as the x, y, z fields of a three Euler (the silo's stance is
        // written the same way): the torus is born about z; π/2 − tilt
        // about x lays it flat with its arc's first half-turn rising, then
        // the silo's own yaw about y.
        eulerXYZ([Math.PI / 2 - vein.tilt, s.vein.yaw, 0], 'YXZ')
      );
      continue;
    }
    const band = vein.of * R;
    frame.part(
      root,
      `silo_vein_${n}`,
      new THREE.TorusGeometry(
        band,
        vein.tube,
        ...rule.torus(band, vein.tube, { yaw }, vein.arc),
        vein.arc
      ),
      veinMat,
      [x, vein.at * h, z],
      [0, s.vein.yaw, vein.roll]
    );
  }
}

/* --------------------------------------------------------------------------
 * Shared kinds. The Light Scout is the first of the six kinds every navy
 * models (#588, off #540 Phase 3), and the Commune's is a grown pod on a
 * 60 m brief: a displaced orb for a hull, four rings that lean as they grew,
 * a feeler curling forward to its light, five leaf membranes and the five
 * lamps that are its whole resting light. The builders take the approved
 * export's own numbers (kit.mjs `drawn`) and are named for what the export
 * named them; hulls/light-scout-pelagia.mjs was their first consumer.
 *
 * That hull, the Corvette and the Cruiser have since been rebuilt to
 * docs/factions.md "Silhouette law" (#2028) from the vocabulary at the foot
 * of this file, and call nothing here but `seedLauncher` and `lightBuds`.
 * What is left under this heading and the next serves the hulls that
 * borrowed a builder; the Chorister was rebuilt last (#2028) and keeps
 * `bud` and `nose` alone. The Harvester and the Submersible
 * were rebuilt to the law too (#2028, the third instalment): the
 * Harvester keeps `cargoLobes` and `tendrils`, and `grownBody`,
 * `grownRings`, `membranes`, `stalk`, `abyssalTendrils`, `intakeScoop`
 * and `baleen` have no caller left.
 * ------------------------------------------------------------------------ */

/**
 * A grown body: a low-facet orb whose every vertex the approved export
 * pushed by hand — the one part of a ported scout that is a table rather
 * than a construction (four of them, until #2028 rebuilt all four; no
 * committed hull carries one now). `buffer` is the export's own local buffer, its unique
 * points in row order: the top pole, each ring from the top down, the bottom
 * pole. The orb's squash and station come from its node like any other
 * part's. The displacement is partly formulaic — every station is scaled by
 * 1 − 0.06·cos ψ about the length axis, and the waist by
 * 1.093 + 0.07·cos(ψ + 0.7) + 0.06·sin 3ψ — but not wholly, and a port
 * transcribes rather than guesses: the table is the export's, to five
 * decimals, and a formula that nearly fit it would be a different hull.
 *
 * `frame` is which way the buffer is read. The default is the scouts' —
 * `zLong`, the export's own frame, yawed onto +X by `part` — because a
 * ported file's table is its binary's. A hull *built*
 * this way has no binary to transcribe and may generate its buffer by
 * formula, in which case it authors it in the kit's frame and passes
 * `xLong`, so the points read bow-on-+X as the script's other stations do
 * (the Bower's bed, until #2028 drew it as a lathe). The two differ only in the one yaw; the table, the
 * facet counts and the pole rule below are the same either way.
 */
export function grownBody(root, mat, opts) {
  const { name = 'hull', facets = [16, 10], buffer, frame = zLong, ...placement } = opts;
  return frame.place(root, name, grownBodyGeometry(facets, buffer, name), mat, placement);
}

/**
 * The orb `grownBody` places, on its own: a `[w, h]` sphere with `buffer`'s
 * points in place of its vertices. Exported so a hull that generates its
 * buffer by formula can ask the rule for the counts to generate it at
 * (`cut.settle`, #919) — the Bower's bed, until #2028 — since the rule
 * reads a table's rings as it reads any orb's, by the chords it draws. A
 * ported table keeps its export's counts and is named by the measure, as
 * Block 2c says.
 */
export function grownBodyGeometry([w, h], buffer, name = 'hull') {
  if (buffer.length !== (h - 1) * w + 2)
    throw new Error(
      `${name}: ${buffer.length} points for a ${w}×${h} orb, want ${(h - 1) * w + 2}`
    );
  const geo = new THREE.SphereGeometry(1, w, h);
  const pos = geo.attributes.position;
  for (let iy = 0; iy <= h; iy++)
    for (let ix = 0; ix <= w; ix++) {
      const p =
        iy === 0
          ? buffer[0]
          : iy === h
            ? buffer[buffer.length - 1]
            : buffer[1 + (iy - 1) * w + (ix % w)];
      pos.setXYZ(iy * (w + 1) + ix, p[0], p[1], p[2]);
    }
  // The last vertex of each pole row is referenced by no triangle, so
  // `computeVertexNormals` leaves it at zero and the exporter writes it as
  // (1, 0, 0) in whatever frame the geometry is authored in — the export's
  // Z-long frame in the approved files, the yawed one here — which is the one
  // normal on a table-built hull that a world-space comparison finds moved
  // (#649 review). Orphans in both files; nothing renders from them.
  geo.computeVertexNormals();
  return geo;
}

/**
 * A lobe grown on the body: an orb squashed to its node's three radii and
 * rolled. The scout's ballast lobe hung under the belly, rolled 0.22 to one
 * side, until #2028 rebuilt it; the Bower's eleven edge lobes and the ribs
 * of the Harvester's dredge fan are its callers now, each named by its
 * script.
 */
export function lobe(root, mat, { name = 'ballast_lobe', cut: rule = METRE, ...placement }) {
  noCount(name, placement, 'facets');
  return part(root, name, orb(...rule.orb(1, { ...placement, yaw: true })), mat, placement);
}

/**
 * Growth rings as the scout grows them: a unit torus each, `tube` thick,
 * squashed to the body's own profile and leaned a few degrees off square by
 * its node — no two alike, which is the whole difference between grown and
 * turned. One-based, as the export numbers them. `growthRings` above is the
 * Spinner's rule, a wobble from the index; this takes each ring's own.
 *
 * `lit` lights every ring the way the Cruiser's export did, and has had no
 * caller since #2028 rebuilt that hull on `mantle`'s vein rings: a
 * thinner torus of `lit.tube` in `lit.mat` rides each ring at the same
 * station and lean, named `lit.name` with the ring's number and exported
 * straight after it, scaled by the ring's own `vein` — a shade wider than
 * the ridge it lights. "Living bioluminescent veins" as a growth ring. Every
 * count is the rule's for the torus as its node presses it (`cut`, #919).
 */
export function grownRings(root, mat, opts) {
  const { name = 'growth_ring', first = 1, rings, lit, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  noCount(lit?.name ?? 'vein_ring', lit, 'facets');
  rings.forEach(({ tube, vein, ...placement }, i) => {
    const ring = torus(1, tube, ...rule.torus(1, tube, { ...placement, yaw: true }));
    part(root, `${name}_${first + i}`, ring, mat, placement);
    if (lit) {
      const lamp = torus(
        1,
        lit.tube,
        ...rule.torus(1, lit.tube, { ...placement, scale: vein, yaw: true })
      );
      part(root, `${lit.name ?? 'vein_ring'}_${first + i}`, lamp, lit.mat, {
        ...placement,
        scale: vein,
      });
    }
  });
}

/**
 * A feeler: a thin tube along a Catmull-Rom curve `through` points in the
 * kit's frame, out to the light it carries. The tube is laid down in the
 * frame the export laid it in and turned with it (kit.mjs `yawed`), because
 * a TubeGeometry's frames follow which way its tangent leans and an X-long
 * rebuild would twist its facets.
 */
export function feeler(root, mat, opts) {
  const { name = 'sensor_feeler', through, r = 0.03, steps = 16, cut: rule = METRE } = opts;
  const { ...placement } = opts;
  noCount(name, opts, 'facets');
  const asDrawn = through.map(([x, y, z]) => new THREE.Vector3(-z, y, x));
  const curve = new THREE.CatmullRomCurve3(asDrawn);
  const tube = new THREE.TubeGeometry(curve, steps, r, rule.tube(r, placement), false);
  return part(root, name, tube, mat, placement);
}

/**
 * A leaf membrane's outline: three quadratic curves from the root, over the
 * crown to the tip and back under it, at fixed fractions of a span `L` and
 * a depth `h` — the one leaf every membrane on the scout is cut from, at
 * five sizes.
 */
export function leafOutline(L, h) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.35 * L, h, 0.95 * L, 0.85 * h);
  s.quadraticCurveTo(1.15 * L, 0.45 * h, 0.75 * L, 0.1 * h);
  s.quadraticCurveTo(0.4 * L, -0.05 * h, 0, 0);
  return s;
}

/**
 * Membranes: leaves `thickness` thick, each `[span, depth]` its own size and
 * hung by its own node — the dorsal blade stands, the pectorals rake forward
 * and down, the tail flukes stand above and below the peduncle, the lower
 * one the upper's mirror in its node's scale. None is a matched pair. `fins`
 * above is the Spinner's flat mirrored plan; this is the scout's.
 */
export function membranes(root, mat, { fins, thickness = 0.028, segments = 8 }) {
  fins.forEach(({ name, span, depth, ...placement }) =>
    part(
      root,
      name,
      new THREE.ExtrudeGeometry(leafOutline(span, depth), {
        depth: thickness,
        bevelEnabled: false,
        curveSegments: segments,
      }),
      mat,
      placement
    )
  );
}

/**
 * A stalk: a tapered faceted spar, `radii` [top, bottom] as drawn and laid
 * along the keel by its node — the tail peduncle, seven-sided and leaned
 * 0.08 off the keel line.
 */
export function stalk(root, mat, opts) {
  const { name = 'tail_peduncle', radii, length, cut: rule = METRE, ...placement } = opts;
  noCount(name, opts, 'facets');
  const [a, b] = radii;
  const spar = cyl(a, b, length, rule.cyl(a, b, length, { ...placement, yaw: true }));
  return part(root, name, spar, mat, placement);
}

/**
 * Light buds: a hull's lamps, orbs in `bio_light` at `[name, r,
 * placement]`. The Light Scout's are a bow mark, a tail mark and one on
 * its larger fin: three, its block's "navigation marks only" (five on the
 * export, before #2028).
 */
export function lightBuds(root, light, opts) {
  const { buds, cut: rule = METRE } = opts;
  noCount('light bud', opts, 'facets');
  buds.forEach(([name, r, placement]) => {
    const seated = rested(root, r, placement);
    const bud = new THREE.SphereGeometry(r, ...rule.orb(r, { ...seated, yaw: true }));
    part(root, name, bud, light, seated);
  });
}

/**
 * A bud's placement with `on` honoured: a placement carrying `on` — the
 * name or names of the parts the bud grows from — is a seed, and the bud
 * is seated on the nearest of them, half its radius into the skin, where a
 * file left it hanging in the water (kit.mjs `seat`, #894: the Cruiser's
 * bow light 2.34 m ahead of its nose). Without `on` the placement is the
 * file's own, as every bud before it.
 */
const rested = (root, r, placement) =>
  placement.on
    ? { ...placement, at: seat(root, placement.on, placement.at, { stand: r, sink: r / 2 }).at }
    : placement;

/* --------------------------------------------------------------------------
 * The other five shared kinds (#649, off #540 Phase 3): the Corvette, the
 * Harvester and the Cruiser — one authoring pass, three r184, drawn along
 * Z like the scout and built through kit.mjs `drawn` and `part` like it —
 * and the Abyssal Submersible and the Chorister, which the same pass and an
 * earlier one drew along X, so their builders take the export's numbers
 * verbatim and yaw nothing. All five were consumers until #2028 rebuilt
 * them, the Corvette and the Cruiser keeping `seedLauncher` alone, the
 * Harvester its lobes and tendrils, and the Chorister `bud` and `nose`.
 * ------------------------------------------------------------------------ */

/**
 * A point of glow inside the hull: the `KHR_lights_punctual` point light
 * the r184 exports carry beside their lamps — two on the Harvester, two
 * named ones on the Submersible, and two and three on the Corvette and the
 * Cruiser, all four until #2028 rebuilt them without — at the export's own colour,
 * intensity and range. Neither the bake nor the
 * kit's audit ever sees one (hull-intake's page.html renders every pass
 * unlit; `lightAudit` and `check.mjs` read meshes), and the conn view loads
 * it with the file, so a port carries the file's and chooses none. `at` is
 * in the kit's frame, as `drawn` gives it. The light itself is the kit's
 * `pointLight` (#649) — the Consortium's Submersible carries the same two —
 * and this is the Commune's colour on it.
 */
export function glow(root, { name, color = hex('#8FE36B'), intensity, range, at }) {
  return pointLight(root, { name, color, intensity, range, at });
}

/**
 * A seed launcher — "visible torpedo hardpoints", grown: a frame of its own
 * (the export's `launcher_*` group, rolled out from the flank by its node),
 * a sheath of ridge in it, and a row of pale seeds along the sheath's back.
 * Three on the Corvette, three on the Cruiser, each its own `length` and
 * its own count of `seeds`, and the rest is the export's one rule, which
 * reproduces every node matrix in both files to the double: the sheath is
 * a unit orb scaled [0.32, 0.24, 0.68] of the length; the k-th of n seeds
 * is an orb of radius 0.15·length·(1 − 0.125·|2t − 1|), t = k/(n − 1) —
 * fullest amidships — at z = length·(t − ½) along the sheath, y =
 * 0.14·length above it and x = 0.12·length·sin 2.4k across, so the row
 * wobbles as it grew. The counts are the rule's for each orb as the frame
 * presses it (`cut`, #919; the files' sheaths were 8 × 6, their seeds 7 × 5).
 */
export function seedLauncher(root, { sheath, seed }, opts) {
  const { name, length, seeds, cut: rule = METRE, ...placement } = opts;
  const frame = group(root, name, placement);
  const bag = drawn([0, 0, 0], [0, 0, 0], [0.32 * length, 0.24 * length, 0.68 * length]);
  part(
    frame,
    `${name}_sheath`,
    orb(...rule.orb(1, { ...bag, parent: frame, yaw: true })),
    sheath,
    bag
  );
  for (let k = 0; k < seeds; k++) {
    const t = k / (seeds - 1);
    const r = 0.15 * length * (1 - 0.125 * Math.abs(2 * t - 1));
    const at = drawn([0.12 * length * Math.sin(2.4 * k), 0.14 * length, length * (t - 0.5)]);
    part(
      frame,
      `${name}_seed_${k + 1}`,
      new THREE.SphereGeometry(r, ...rule.orb(r, { ...at, parent: frame, yaw: true })),
      seed,
      at
    );
  }
  return frame;
}

/**
 * An intake scoop's outline: a crescent between two quadratic arcs on one
 * chord of ±`w`, the outer sagging to `outer` at its control point and the
 * inner to `inner` — a lip, open toward the chord. The Harvester's was the
 * one the roster had, until #2028 drew its gear as a fan; no script calls
 * this or `intakeScoop` now.
 */
export function scoopOutline(w, outer, inner) {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.quadraticCurveTo(0, -outer, w, 0);
  s.quadraticCurveTo(0, -inner, -w, 0);
  return s;
}

/**
 * The intake scoop: `scoopOutline` extruded `depth` forward along the keel
 * — the mouth of the "external intake dredge gear", hung under the jaw by
 * its node. Eight curve segments, as the export sampled its arcs.
 */
export function intakeScoop(root, mat, opts) {
  const { name = 'intake_scoop', halfWidth, outer, inner, depth, segments = 8 } = opts;
  const { at, rot, scale } = opts;
  return part(
    root,
    name,
    new THREE.ExtrudeGeometry(scoopOutline(halfWidth, outer, inner), {
      depth,
      bevelEnabled: false,
      curveSegments: segments,
    }),
    mat,
    { at, rot, scale }
  );
}

/**
 * The X-long twins of kit.mjs `drawn` and `part`, written for the
 * Submersible and the Chorister, whose exports already ran along +X (the
 * Bower's stalks, the Bastion and the Veil are `verbatim`'s callers now):
 * `verbatim` is a node's
 * translation, XYZ Euler and scale as the file prints them, and `placed`
 * puts the primitive there un-yawed. The same builder signatures as the
 * Z-long ones, so a hull reads the same either way. Navy-neutral, like
 * `glow` above.
 */
export const verbatim = (t = [0, 0, 0], e = [0, 0, 0], s = [1, 1, 1]) => ({
  at: t,
  rot: e,
  scale: s,
});
const placed = (root, name, geo, mat, placement = {}) => {
  const { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = placement;
  return add(root, name, geo, mat, at, rot, scale);
};

/**
 * Grown orbs, placed verbatim: the Submersible's whole body was these,
 * until #2028 rebuilt it on `podBody` (the Bastion and the Veil call this
 * now) — a
 * `seed-hull` of radius 1.5, squashed and rolled by its node; a keel, a
 * bulge, a prow tip, three eye sacs, two aft pods and two fins, each an orb
 * of its own radius. `[name, mat, r, placement]` each
 * (that hull's script before #2028), the two counts the rule's for the
 * orb as its node presses it (`cut`, #919); an entry still carrying the
 * file's `facets` between `r` and its placement is refused.
 */
export function grownOrbs(root, { orbs, cut: rule = METRE }) {
  // A placement carrying `on` is a seed, as `lightBuds` reads one (`rested`,
  // #894): the orb grows from the nearest of the parts it names, half its
  // radius in — the Submersible's third eye sac, which the file hung 0.55 m
  // off the hull beside its siblings (#907).
  orbs.forEach((entry) => {
    const [name, mat, r, placement] = entry;
    if (entry.length !== 4) noCount(name, { facets: entry[3] }, 'facets');
    const seated = rested(root, r, placement);
    placed(root, name, new THREE.SphereGeometry(r, ...rule.orb(r, seated)), mat, seated);
  });
}

/**
 * Grown cones, placed verbatim: `radii` [top, bottom] as kit `cyl` takes
 * them, `length` between, on the rule's count (`cut`) — the Submersible's
 * prow beak and aft nozzle drawn to a point, its nozzle throat open at both
 * ends, and each tendril's tip, as its script built them before #2028;
 * the Bastion is the caller now.
 * Which way a cone points is its node's: −π/2 about the keel puts the apex
 * forward, +π/2 aft. `[name, mat, radii, length, placement]` each.
 */
export function grownCones(root, { cones, cut: rule = METRE }) {
  cones.forEach((entry) => {
    const [name, mat, [rTop, rBottom], length, placement] = entry;
    if (entry.length !== 5) noCount(name, { facets: entry[4] }, 'facets');
    const cone = cyl(rTop, rBottom, length, rule.cyl(rTop, rBottom, length, placement));
    placed(root, name, cone, mat, placement);
  });
}

/**
 * Hoops round an X-long body, placed verbatim: a torus each of `R` and
 * `tube`, open over `arc` radians when it is less than a turn, on the
 * rule's two counts for the hoop as its node presses it (`cut`) — the
 * Submersible's six growth rings, its five vein rings (open 4.6, 5.2, 4.4,
 * 5.0 and 3.8 of the way round, each turned its own way about the keel) and
 * the vein along its port fin, a 3.6 rad arc
 * as its script built them before #2028; the Veil is the caller now.
 * `[name, mat, R, tube, arc, placement]` each.
 */
export function grownHoops(root, { hoops, cut: rule = METRE }) {
  hoops.forEach((entry) => {
    const [name, mat, R, tube, arc, placement] = entry;
    if (entry.length !== 6) noCount(name, { facets: entry[4] }, 'facets');
    const turn = arc ?? TAU;
    const [radial, tubular] = rule.torus(R, tube, placement, turn);
    placed(root, name, new THREE.TorusGeometry(R, tube, radial, tubular, turn), mat, placement);
  });
}

/**
 * A vein swept along a centripetal Catmull-Rom `through` points in the
 * export's own frame, un-yawed — `feeler` for an X-long file. The
 * Submersible's `spine-vein` ran bow to stern over five stations before
 * #2028; the Blight, the Reed, the Rootstock, the Spinner and the Weaver
 * are the callers now. The tube's count is the rule's
 * at its radius (`cut`): the floor, on every vein in the navy.
 */
export function sweptVein(root, mat, opts) {
  const { name, through, steps, r, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const curve = new THREE.CatmullRomCurve3(through.map((p) => new THREE.Vector3(...p)));
  return add(root, name, new THREE.TubeGeometry(curve, steps, r, rule.tube(r), false), mat);
}

/**
 * The Submersible's tendrils — "folded manipulator limbs", grown as four
 * feelers trailing aft from under the bow, each tipped with a pale cone
 * (no caller since #2028 rebuilt that hull without them). Each is a tube of `steps` along
 * a centripetal Catmull-Rom through `knots` stations from x = `from` back
 * to its own `xEnd`, hanging as −0.95 − 0.25t − 0.35·sin(2.6t + seed) and
 * swaying as z + 0.28·sin(3.2t + 1.7·seed) — one `seed` a tendril, so no
 * two hang alike — and its tip is a six-sided cone 1.4 times the tube's
 * radius across and 0.45 long, apex aft, 0.2 behind the tube's end. The
 * rule is the export's, recovered to the float from all twenty-eight
 * stations, and the tip nodes carry the end stations to the double.
 * Exported tube then tip, as the file has them.
 */
export function abyssalTendrils(root, { tube, tip }, opts) {
  const { tendrils: list, from = 1.6, knots = 7, steps = 20, cut: rule = METRE } = opts;
  noCount('tendril', opts, 'facets');
  list.forEach(({ name, seed, z, xEnd, r }) => {
    const through = [];
    for (let k = 0; k < knots; k++) {
      const t = k / (knots - 1);
      through.push([
        from + (xEnd - from) * t,
        -0.95 - 0.25 * t - 0.35 * Math.sin(2.6 * t + seed),
        z + 0.28 * Math.sin(3.2 * t + 1.7 * seed),
      ]);
    }
    sweptVein(root, tube, { name, through, steps, r, cut: rule });
    const [ex, ey, ez] = through[knots - 1];
    placed(
      root,
      `${name}-tip`,
      cyl(0, 1.4 * r, 0.45, rule.cyl(0, 1.4 * r, 0.45)),
      tip,
      verbatim([ex - 0.2, ey, ez], [0, 0, Math.PI / 2])
    );
  });
}

/**
 * The cohort segments — "three overlapping segments with the bladder
 * showing through the middle one": three lobes along the keel, each an orb
 * on `facets` squashed to its own three `radii` by its node, in its own
 * `skin` (the middle one membrane, where the bladder shows), and each with
 * a growth ring lathed round it (`ridgeRing`, the Sower's and Spinner's
 * own), `dx` ahead of its centre, cresting at `crown` from `shoulder` over
 * ±`ring.halfWidth`, squashed with the lobe. The Chorister's `lobe_0..2`
 * and `lobe_ring_0..2` until #2028 made that hull one body, lobe then ring
 * as its file ordered them; the Thurible and the Lure are the callers
 * left. Its rings crested at 0.9 of the lobe's beam
 * radius from a shoulder at 0.82 of it, two units forward — passed as the
 * numbers, which were the export's; the counts are the rule's for each lobe
 * and ridge as pressed (`cut`, #919; the file cut both on fourteen).
 */
export function cohortLobes(root, ridge, opts) {
  const { lobes, ring: rf = { halfWidth: 0.6 }, cut: rule = METRE } = opts;
  noCount('lobe', opts, 'facets');
  noCount('lobe_ring', rf, 'facets');
  lobes.forEach(({ skin, at: [x, y, z], radii: [rx, ry, rz], ring, rim }, i) => {
    const body = [rx, ry, rz];
    add(root, `lobe_${i}`, orb(...rule.orb(1, { scale: body })), skin, [x, y, z], [0, 0, 0], body);
    // A husk rim in the ring's place (`lobe_rim_<i>`): a lobe whose margin
    // has thickened into a flared rim rather than a ridge — an orb of ridge
    // `rim.radii` pressed flat along the keel, `rim.dx` from the centre and
    // `rim.lift` above the axis, wider than the lobe where it stands so the
    // lobe's trailing edge carries the corners the Thurible's shield has
    // (hulls/thurible-pelagia.mjs, #1440; directorate.mjs `tergites` draws
    // the same lip as the `ridge` orb). A lobe carries a ring or a rim.
    if (rim) {
      noCount(`lobe_rim_${i}`, rim, 'facets');
      add(
        root,
        `lobe_rim_${i}`,
        orb(...rule.orb(1, { scale: rim.radii })),
        ridge,
        [x + rim.dx, y + (rim.lift ?? 0), z],
        [0, 0, 0],
        rim.radii
      );
      return;
    }
    const squash = [1, ry / rz, 1];
    add(
      root,
      `lobe_ring_${i}`,
      ruledRidge(
        rule,
        { crown: ring.crown, shoulder: ring.shoulder, halfWidth: rf.halfWidth },
        { scale: squash }
      ),
      ridge,
      [x + ring.dx, y, z],
      [0, 0, 0],
      squash
    );
  });
}

/* --------------------------------------------------------------------------
 * The transports (#783, off #540 Phase 4): the Drifter's bays and tail.
 *
 * The Drifter is the first Commune hull built to its block rather than
 * ported from a binary since the Sower and the Spinner were re-run, so the
 * builders here answer to docs/asset-prompts-3d.md and to nothing in
 * docs/concept-art/models/. All are X-long in the kit's frame and yaw
 * nothing. hulls/drifter.mjs is the consumer of the valves, the seams and,
 * since #2028, the lips.
 * Its vanes and fluke are `finPair`'s and `tailFluke`'s since #2028, and
 * `trimVanes` and `driveFluke` are the Weaver's and the Blight's, the
 * fluke the Bower's and the Rootstock's too, and the Harvester's dredge
 * fan and its paddle are each one, a plan outline under another name.
 * ------------------------------------------------------------------------ */

/**
 * The bivalve over a bay, shut: two quarter-shells grown `grow` proud of
 * the lobe they cover, one outboard and one inboard, hinged along the
 * bay's waterline and meeting along its crown — so the seam where they
 * meet is the line that parts when the bay opens, and the light along it
 * (`baySeams`) is what shows first. Each shell is a sector of the same orb
 * as the lobe, cut at the crown meridian and the equator. Exported
 * outboard then inboard, a bay at a time. The finish is the caller's: the
 * shells were membrane until #2028, and the Drifter's are ridge now, with
 * the membrane at their lips (`bayLips`), since two whole valves of the
 * navy's palest cladding were most of what the quietest hull showed from
 * above (hulls/drifter.mjs, THE VALUE).
 *
 * Each shell's two counts are the rule's for it as pressed (`cut`, #919),
 * which is the rule's share of the lobe's turn — a half turn round and a
 * quarter down — so a valve nests on its lobe's own facet directions when
 * the lobe's count is even, as the Drifter's twelve-by-six bays and
 * six-by-three valves did before the rule, and sits half a facet off them
 * when it is odd. Off them it still clears: the valves grow `grow` proud of
 * the lobe, and a shell's flats at 1.04 of the lobe's radius stand outside
 * a lobe's vertices at any count the rule gives (cos(π/n) · 1.04 > 1 from
 * n = 7). hulls/drifter.mjs says which its bays landed on.
 *
 * `bays` is `[{ side, at: [x, y, z], radii: [rx, ry, rz] }]` — the lobe's
 * own centre and radii, as `cargoLobes` took them — and which way is
 * outboard is the sign of `z`; a bay on the keel line has no outboard and
 * is refused. `bay_valve_outboard_<side>`, `bay_valve_inboard_<side>`.
 */
export function bayValves(root, shell, opts) {
  const { bays, grow = 1.04, cut: rule = METRE } = opts;
  noCount('bay_valve', opts, 'facets');
  bays.forEach(({ side, at: [x, y, z], radii: [rx, ry, rz] }) => {
    if (!z) throw new Error(`bay_valve_${side}: a bay on the keel line has no outboard`);
    // three's sphere runs phi from -x through +z to +x, so [0, π) is the +z
    // half of the shell and [π, 2π) the -z half.
    const halves = z > 0 ? [0, Math.PI] : [Math.PI, 0];
    const scale = [rx * grow, ry * grow, rz * grow];
    ['outboard', 'inboard'].forEach((which, i) => {
      const window = { phiStart: halves[i], phiLength: Math.PI, thetaLength: Math.PI / 2 };
      const [w, h] = rule.orb(1, { scale }, window);
      add(
        root,
        `bay_valve_${which}_${side}`,
        new THREE.SphereGeometry(1, w, h, halves[i], Math.PI, 0, Math.PI / 2),
        shell,
        [x, y, z],
        [0, 0, 0],
        scale
      );
    });
  });
}

/**
 * The seam along a bay where its two valves meet: a bead of vein swept
 * along the valve's crown meridian, `reach` of its `rings` down the shell
 * forward and the same aft, through the shell's own ring stations so the
 * bead lies on the facets rather than floating over their chords, and sunk
 * `sink` into it. "A faint bioluminescent seam along each bay, brightening
 * only as it opens": the seam is a bay's one resting lamp, on the crown
 * where the top-down maps see it, and the Drifter's whole light budget is
 * two of them and a bow mark. `bay_seam_<side>`; `bays` and `grow` are
 * `bayValves`' own.
 */
export function baySeams(root, veinMat, opts) {
  const { bays, grow = 1.04, rings = 3, reach = 2, r = 0.18, sink = 0.08 } = opts;
  const { steps = 16, cut: rule = METRE } = opts;
  noCount('bay_seam', opts, 'facets');
  bays.forEach(({ side, at: [x, y, z], radii: [rx, ry] }) => {
    const through = [];
    for (let k = -reach; k <= reach; k++) {
      const theta = (k * Math.PI) / 2 / rings;
      through.push([x + rx * grow * Math.sin(theta), y + ry * grow * Math.cos(theta) - sink, z]);
    }
    sweptVein(root, veinMat, { name: `bay_seam_${side}`, through, steps, r, cut: rule });
  });
}

/**
 * The lips of a bay's valves: where the two shells meet along the crown,
 * each carries a roll of membrane, the soft margin a bivalve shows at its
 * gape, one either side of the seam. So a valve whose face is a darker
 * cladding still shows the membrane the block names, in a strip along the
 * line that parts, and the seam's light (`baySeams`) lies between the two
 * rolls. Each roll is a tube on the valve's own surface, over `span` of
 * the quarter turn forward of the crown and the same aft, through
 * `stations` either way. At a `span` of 1 a lip runs the shell's whole
 * length, down to its waterline at both ends; a bay sunk in its body's
 * shoulder takes both ends under the skin with it, so no end shows, and a
 * caller whose bay stands clear of the body is the one to measure that.
 *
 * A lip is fullest on the crown and drawn thin toward each end, as a
 * mouth's is toward its corners: `r` through at the crown, falling on a
 * cosine squared to `taper.to` of that at `taper.by` of the quarter turn
 * and from there on. Its inner edge keeps `clear` from the crown meridian
 * the whole way, so the seam between the two is not covered, and its outer
 * edge draws in with its girth: from above the pair is a lens, wide
 * amidships and closing to its corners, where two rolls of one girth were
 * a pair of rails (#2028). Let `sink` of its own radius into the shell
 * along the shell's normal, so a thin end stands as proud for its size as
 * the crown does.
 *
 * One part a bay, `bay_lips_<side>`, both rolls in one buffer
 * (`mergeGeometries`): a roll on its own is a long thin arc of membrane,
 * which the client's blade rule would take for a fin and ray along its
 * length (`SURFACE`, above), and a bay's two lips are one mouth.
 * `bays` and `grow` are `bayValves'` own.
 */
export function bayLips(root, membrane, opts) {
  const { bays, grow = 1.04, r = 0.5, clear = 0.17, sink = 0.44, span = 1 } = opts;
  const { taper = { to: 0.4, by: 0.7 }, stations = 6, steps = 28, cut: rule = METRE } = opts;
  noCount('bay_lips', opts, 'facets');
  // A lip's share of its full girth, `u` of the quarter turn from the crown.
  const girth = (u) =>
    taper.to + (1 - taper.to) * Math.cos((Math.PI / 2) * Math.min(1, Math.abs(u) / taper.by)) ** 2;
  bays.forEach(({ side, at: [x, y, z], radii: [rx, ry, rz] }) => {
    if (!z) throw new Error(`bay_lips_${side}: a bay on the keel line has no outboard`);
    // Outboard, then inboard.
    const rolls = [Math.sign(z), -Math.sign(z)].map((sgn) => {
      const through = [];
      for (let k = -stations; k <= stations; k++) {
        const u = (k / stations) * span;
        const theta = (u * Math.PI) / 2;
        const rr = r * girth(u);
        const off = clear + rr;
        // What is left of the shell's section `off` from its crown meridian.
        const c = Math.sqrt(1 - (off / (rz * grow)) ** 2);
        const on = [rx * grow * c * Math.sin(theta), ry * grow * c * Math.cos(theta), sgn * off];
        const n = [on[0] / rx ** 2, on[1] / ry ** 2, on[2] / rz ** 2];
        const len = Math.hypot(...n);
        through.push(
          new THREE.Vector3(
            x + on[0] - (sink * rr * n[0]) / len,
            y + on[1] - (sink * rr * n[1]) / len,
            z + on[2] - (sink * rr * n[2]) / len
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(through);
      const sides = rule.tube(r);
      const roll = new THREE.TubeGeometry(curve, steps, r, sides, false);
      // three lays a tube as `steps + 1` rings of `sides + 1` vertices, each
      // round the curve's point at that share of its length: draw each ring
      // in about its own centre to the girth its station asks. The normals
      // stay the tube's, which a taper this slow turns by under 3°.
      const at = roll.getAttribute('position');
      const centre = new THREE.Vector3();
      const v = new THREE.Vector3();
      for (let i = 0; i <= steps; i++) {
        curve.getPointAt(i / steps, centre);
        const sine = Math.max(-1, Math.min(1, (centre.x - x) / (rx * grow)));
        const u = Math.asin(sine) / (Math.PI / 2);
        const g = girth(u);
        for (let j = 0; j <= sides; j++) {
          const q = i * (sides + 1) + j;
          v.fromBufferAttribute(at, q).sub(centre).multiplyScalar(g).add(centre);
          at.setXYZ(q, v.x, v.y, v.z);
        }
      }
      return roll;
    });
    add(root, `bay_lips_${side}`, mergeGeometries(rolls), membrane);
  });
}

/**
 * Trim vanes rather than planes: small membrane leaves off the hull, each
 * its own size and its own rake — a matched pair would be a submarine's
 * bow planes, and this navy grows each side its own way, so a pair is
 * refused. A vane is `{ side, root: [x, y, z], corners, roll?, t? }`: its
 * plan outline in its own frame as `[x, out]` corners, `x` along the keel
 * from the root and `out` running outboard from it, laid flat, `t` thick,
 * and rolled `roll` radians about the root's own keel-wise axis in the
 * sense that dips a flank vane's tip; which side is outboard is the sign
 * of the root's `z`, and a vane rooted on the crown (`z` 0) at −π/2 stands
 * up as a dorsal. `trim_vane_<side>`.
 */
export function trimVanes(root, membrane, { vanes, t = 0.4 }) {
  refuseMirror('trim_vane', vanes, (v) => v.corners.map((c) => c.join()).join('|'));
  vanes.forEach(({ side, root: [x, y, z], corners, roll = 0, t: vt = t }) => {
    const sgn = Math.sign(z) || 1;
    add(
      root,
      `trim_vane_${side}`,
      plan(
        corners.map(([cx, out]) => [cx, sgn * out]),
        vt
      ),
      membrane,
      [x, y, z],
      [sgn * roll, 0, 0]
    );
  });
}

/**
 * The single muscle-drive fluke astern: one membrane paddle spanning the
 * keel from a plan outline of `[x, z]` in metres, `t` between its faces,
 * bevelled `bevel` and centred at `y`. One plate and not a pair, because
 * a drive is one muscle: the Spinner's flukes were `fins`, a mirrored pair
 * off a peduncle, until #2028, and a transport's tail is not that. The outline need not
 * be symmetric about the keel and should not quite be. kit.mjs `plan`'s
 * bevel stands the paddle's waist a bevel proud of the outline all round,
 * so an outline drawn to the stern lands the hull's aftmost point a bevel
 * further aft — a caller that wants the file metre-true draws to the
 * design stern less the bevel.
 */
export function driveFluke(root, membrane, opts) {
  const { outline, y = 0, t = 0.4, bevel = 0, name = 'drive_fluke' } = opts;
  add(root, name, plan(outline, t, bevel), membrane, [0, y, 0]);
}

/* --------------------------------------------------------------------------
 * The scouts (#784, off #540 Phase 4): the Glider's wing and its folded tail.
 *
 * Built to its block, as the Drifter's builders above were: nothing here
 * answers to a binary in docs/concept-art/models/. X-long in the kit's
 * frame, yawing nothing. Both compose one side at a time — a wing is on the
 * flank its root's `z` names and has no mirror, which is docs/models-plan.md
 * §3.6's rule for a plan not mirrored across its keel. The Glider was the
 * first such plan and is a pair of `leafFin` wings since #2028:
 * hulls/glider.mjs is the consumer of `foldedTail`, and `leafWing` is the
 * Reed's and the Runner's.
 * ------------------------------------------------------------------------ */

/**
 * Where a leaf's outline crosses the station `u` along its span, in its
 * own frame: the depths at which the outline's polyline cuts `u`, least and
 * greatest — the chord a ring across the blade has to wrap. Sampled rather
 * than solved, because the outline is three quadratics and a station near
 * the tip cuts the curl twice.
 */
function leafChord(shape, u, divisions = 48) {
  const pts = shape.getPoints(divisions);
  const cuts = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if ((a.x - u) * (b.x - u) > 0 || a.x === b.x) continue;
    cuts.push(a.y + ((b.y - a.y) * (u - a.x)) / (b.x - a.x));
  }
  if (cuts.length < 2) throw new Error(`leafChord: no chord at ${u} on a leaf ${shape.L} long`);
  return [Math.min(...cuts), Math.max(...cuts)];
}

/**
 * The leading edge of a leaf as a polyline `inset` inside its margin, from
 * the root out along the crown's curve and round the tip to the point
 * furthest along the span — the edge that meets the water first when the
 * leaf lies with its stalk forward. The offset runs along each sample's
 * inward normal, which is to the right of travel because `leafOutline`
 * walks its margin clockwise.
 */
function leafLeadingEdge(shape, inset, divisions = 10) {
  const pts = shape.getPoints(divisions);
  let tip = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i].x > pts[tip].x) tip = i;
  const edge = pts.slice(0, tip + 1);
  return edge.map((p, i) => {
    const a = edge[Math.max(0, i - 1)];
    const b = edge[Math.min(edge.length - 1, i + 1)];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return [p.x + (inset * (b.y - a.y)) / d, p.y - (inset * (b.x - a.x)) / d];
  });
}

/**
 * A wing that is a leaf — "a winged seed": one `leafOutline` blade laid flat
 * off a flank with its stalk forward, so its span runs aft along the keel
 * and its crown swells outboard. The margin from the root out and round to
 * the tip is the leading edge, the quick rise at the root what sweeps it,
 * and the curl at the tip the trailing edge, which comes back forward to
 * the flank; the stalk itself sits inside the body. One blade and never a
 * pair: which flank is the sign of the root's `z`, and `side` names it.
 * The blade is the kit's `plan` off the sampled outline, `t` between its
 * faces and bevelled `bevel` (the Sower's bed and the Drifter's fluke are
 * soft-edged the same way), so its waist stands a bevel proud of the
 * outline and the outline is its top face.
 *
 * `rings` are growth rings across the blade, `[{ at, halfWidth, proud,
 * tube, lean }]`: each a ridge lathed round the span axis (`ridgeRing`,
 * every approved Commune ring's cut) at `at` of the span, wrapping the
 * chord the blade has there (`leafChord`) plus `tube` beyond each edge,
 * and pressed flat to the blade so its crest stands `proud` of the top
 * face at mid-chord and its shoulders sink into the blade — a ring around a
 * body that is a membrane, which reads as a rib across it from above and a
 * ridge in the conn view. `lean` yaws it off square in plan, as the
 * Harvester's rings lean. No two alike is the caller's to keep.
 *
 * `vein` is the stiffening vein along the leading edge, a tube of `r`
 * swept `inset` inside the margin from the stalk round to the tip
 * (`leafLeadingEdge`), riding the top face `sink` below its crest — the one
 * lit part a wing carries, in whatever lamp the caller hands it.
 *
 * `<name>_<side>`, then `<name>_ring_<side><i>`, then `<name>_vein_<side>`,
 * `name` being `wing` unless said — the Glider's, until #2028. The Reed's two blades are
 * this leaf at a third of the chord and pass `leaf_blade`, because its own
 * block says the hull has no wing and a part called one would contradict it
 * (hulls/reed.mjs).
 */
export function leafWing(root, { membrane, ridge, vein: veinMat }, opts) {
  const {
    side,
    root: [x0, y0, z0],
    span,
    depth,
    t = 0.4,
    bevel = 0.15,
    segments = 12,
    name = 'wing',
  } = opts;
  const { rings = [], vein, cut: rule = METRE } = opts;
  noCount(`${name}_${side}`, opts, 'facets');
  if (!z0) throw new Error(`${name}_${side}: a leaf on the keel line has no flank`);
  const sgn = Math.sign(z0);
  const shape = leafOutline(span, depth);
  shape.L = span;
  // Stalk forward, span aft, crown outboard: the leaf's u runs to -x and
  // its v to the flank's own side.
  const toPlan = ([u, v]) => [x0 - u, z0 + sgn * v];
  const pts = shape.getPoints(segments).map((p) => [p.x, p.y]);
  if (pts.length > 2 && pts[0].join() === pts.at(-1).join()) pts.pop();
  add(root, `${name}_${side}`, plan(pts.map(toPlan), t, bevel), membrane, [0, y0, 0]);
  const top = t / 2 + bevel;
  refuseMirror(`${name}_ring_${side}`, rings, (r) => `${r.at}|${r.halfWidth}|${r.proud}`);
  rings.forEach(({ at, halfWidth = 0.6, proud = 0.3, tube = 0.4, lean = 0 }, i) => {
    const u = at * span;
    const [lo, hi] = leafChord(shape, u);
    const crown = (hi - lo) / 2 + tube;
    const [x, z] = toPlan([u, (lo + hi) / 2]);
    const pressed = [1, (top + proud) / crown, 1];
    add(
      root,
      `${name}_ring_${side}${i}`,
      // The shoulders sink a blade's depth under the face; the crest rides
      // `proud` over it once the ring is pressed flat.
      ruledRidge(
        rule,
        { crown, shoulder: crown * (top / (top + proud)) - tube, halfWidth },
        { scale: pressed }
      ),
      ridge,
      [x, y0, z],
      [0, lean, 0],
      pressed
    );
  });
  if (vein) {
    const { r = 0.14, inset = 0.35, sink = 0.05, steps = 36 } = vein;
    noCount(`${name}_vein_${side}`, vein, 'facets');
    const through = leafLeadingEdge(shape, inset).map(([u, v]) => {
      const [x, z] = toPlan([u, v]);
      return [x, y0 + top - sink, z];
    });
    sweptVein(root, veinMat, { name: `${name}_vein_${side}`, through, steps, r, cut: rule });
  }
}

/**
 * The knuckle a tail hinges on: a squashed orb of ridge at `at`, `r`
 * across and `squash` of that tall. The Glider's is the stern its folded
 * tail turns on (`foldedTail`); the Weaver's is the joint its fluke hangs
 * from under an open lay port, where the paddle cannot root on the body
 * because the mouth astern of it has to stay clear (hulls/weaver.mjs).
 * `tail_knuckle`.
 */
export function tailKnuckle(root, ridge, opts) {
  const { at, r, squash = 0.85, cut: rule = METRE } = opts;
  noCount('tail_knuckle', opts, 'facets');
  const scale = [r, r * squash, r];
  add(root, 'tail_knuckle', orb(...rule.orb(1, { scale })), ridge, at, [0, 0, 0], scale);
}

/**
 * The muscle-drive tail folded flat along the stem — a `driveFluke` with
 * its drive cut: one membrane paddle hinged on a knuckle
 * at the stern and laid forward over the stem's back, `pitch` radians nose
 * up so that a flat blade lies along a crown that falls away astern. The
 * paddle's `outline` is `[x, z]` in the hinge's own frame, `x` forward from
 * the hinge, `t` between its faces and bevelled `bevel` like the fluke it
 * is. `knuckle` is `{ at: [x, y, z], r, squash }`, a squashed orb of ridge
 * the hinge turns on, exported first; the blade and its veins sit in a
 * `tail` frame at `hinge`, pitched, so a vein drawn on the blade's top face
 * stays on it.
 *
 * `veins` are the tail's own, `[[x, z], ...]` polylines on the top face in
 * the same frame, each swept as a tube of `r` (`sweptVein`) — in whatever
 * finish the caller hands in, because on a hull built with its drive cut
 * they are dark: they light only while the drive turns, and a part the
 * block lights in a later band is clad, not lit (docs/models-plan.md §3.2).
 *
 * `tail_knuckle`, then `tail_fluke`, then `tail_vein_<i>`.
 */
export function foldedTail(root, { membrane, ridge, vein: veinMat }, opts) {
  const { hinge, pitch = 0, outline, t = 0.4, bevel = 0.15, knuckle, veins = [] } = opts;
  const { cut: rule = METRE } = opts;
  const { r = 0.12, steps = 12, sink = 0.04 } = opts.vein ?? {};
  noCount('tail_vein', opts.vein, 'facets');
  if (knuckle) tailKnuckle(root, ridge, { ...knuckle, cut: rule });
  const frame = group(root, 'tail', { at: hinge, rot: [0, 0, pitch] });
  add(frame, 'tail_fluke', plan(outline, t, bevel), membrane);
  const top = t / 2 + bevel - sink;
  veins.forEach((through, i) =>
    sweptVein(frame, veinMat, {
      name: `tail_vein_${i}`,
      through: through.map(([x, z]) => [x, top, z]),
      steps,
      r,
      cut: rule,
    })
  );
}

/* --------------------------------------------------------------------------
 * The ordnance hulls (#785, off #540 Phase 4): the Weaver's decoy pods and
 * the open lay port they leave by.
 *
 * Built to its block, as the Drifter's and the Glider's builders above
 * were: nothing here answers to a binary in docs/concept-art/models/.
 * X-long in the kit's frame, yawing nothing. hulls/weaver.mjs is the
 * consumer.
 * ------------------------------------------------------------------------ */

/**
 * Decoy pods strung along a stem — "three bulbs in a row down the aft two
 * thirds, each a smooth bladder the same size as the one before it, so the
 * plan is a beaded thread and the beads are the count": the Sower's
 * `bladder` orb (sixteen by eight, squashed) at one `r`, once at each `x`
 * of `stations`, centred on the stem's axis at `y` so the stem threads
 * them. Smooth — no cap, no ring, no bud, which is what sets them apart
 * from `mineSacs` and `seedPods` — and no lamp: a decoy is dark until it is
 * laid (docs/models-plan.md §3.2, rule 4).
 *
 * This is the one series in the navy that repeats a size on purpose, and
 * the module's refusal of a matched pair (`refuseMirror`) does not apply
 * to it: the pods are a magazine, the count is the argument, and a bead
 * that differed from the one before it would read as a different thing
 * carried rather than one more of the same. What stays grown is the lean
 * — each pod rolled and pitched its own few degrees off square by its
 * index, as `growthRings`' wobble leans a ring — never the size.
 * `decoy_pod_<i>`.
 */
export function decoyPods(root, chitin, opts) {
  const { name = 'decoy_pod', stations, y = 0, r, squash = 0.72, cut: rule = METRE } = opts;
  const { lean = 0 } = opts;
  noCount(name, opts, 'facets');
  const scale = [r, r * squash, r];
  stations.forEach((x, i) =>
    add(
      root,
      `${name}_${i}`,
      orb(...rule.orb(1, { scale })),
      chitin,
      [x, y, 0],
      [lean * Math.sin(1 + i * 2.4), 0, lean * Math.cos(2 + i * 1.7)],
      scale
    )
  );
}

/**
 * The open lay port in a tail — "the aftmost sits at an open lay port in
 * the tail": the stem's skin flared open astern into a cup the last pod
 * sits in with its aft half out of the mouth, and the membrane that
 * sheathed it peeled back off the rim. Three parts in three finishes:
 *
 * - `lay_port`, the cup: a lathe of the caller's `[x, r]` `profile` in
 *   chitin on the stem's `facets` and `squash`, stern to bow as every
 *   lathe profile here runs — the mouth is its first station and the
 *   throat its last, which is the stem's first, so the two lathes meet
 *   skin to skin. Open at both ends as every Commune stem is — the throat
 *   because the stem fills it, the mouth because the port is open. The
 *   caller keeps the cup's radius outside the pod's at every station they
 *   share, or the pod shows through the wall.
 * - `lay_port_lip`, the rim: a ridge (`ridgeRing`) lathed round the mouth
 *   at its radius, `lip` = `{ tube, rise, halfWidth? }` as `growthRings`
 *   takes them.
 * - `lay_sepal_<i>`, the peeled membrane: one ovate leaf each at `sepals`
 *   = `[{ angle, length, width, curl, t? }]`, rooted on the rim `angle`
 *   radians round from starboard (+z) towards the crown (+y), lying aft
 *   over the pod with its width along the rim and pitched `curl` radians
 *   outward at the tip — peeled back along the pod, not spread. Each its
 *   own size and angle, one side at a time (docs/models-plan.md §3.6); a
 *   matched pair is refused.
 *
 * "Port" is the block's word for the aperture, not the −z side: every part
 * here is centred on z, and the side convention stays the `_p`/`_s` suffix
 * (#642).
 */
export function layPort(root, { chitin, ridge, membrane }, opts) {
  const { profile, y = 0, squash = 0.8, lip, sepals = [], cut: rule = METRE } = opts;
  noCount('lay_port', opts, 'facets');
  const scale = [1, squash, 1];
  add(
    root,
    'lay_port',
    loft(profile, rule.lathe(profile, { scale })),
    chitin,
    [0, y, 0],
    [0, 0, 0],
    scale
  );
  const [mx, mr] = profile[0];
  add(
    root,
    'lay_port_lip',
    ruledRidge(
      rule,
      {
        crown: mr + lip.tube,
        shoulder: mr + lip.tube - lip.rise,
        halfWidth: lip.halfWidth ?? lip.tube,
      },
      { scale }
    ),
    ridge,
    [mx, y, 0],
    [0, 0, 0],
    scale
  );
  refuseMirror('lay_sepal', sepals, (s) => `${s.length}|${s.width}`);
  sepals.forEach(({ angle, length: len, width: w, curl = 0, t = 0.3 }, i) => {
    // The leaf in its own frame: root at the rim, tip `len` aft, its width
    // across z — which the roll about x below turns along the rim.
    const corners = [
      [0, -0.35 * w],
      [0, 0.35 * w],
      [-0.3 * len, 0.5 * w],
      [-0.7 * len, 0.42 * w],
      [-len, 0.08 * w],
      [-len, -0.08 * w],
      [-0.7 * len, -0.42 * w],
      [-0.3 * len, -0.5 * w],
    ];
    // XYZ: the pitch about z lifts the tip off the pod first, then the roll
    // about x carries the leaf's normal from +y round to the rim's radial
    // at `angle`, so it lies flat on the cup's wall at that bearing.
    add(
      root,
      `lay_sepal_${i}`,
      plan(corners, t),
      membrane,
      [mx, y + mr * squash * Math.sin(angle), mr * Math.cos(angle)],
      [Math.PI / 2 - angle, 0, -curl]
    );
  });
}

/* --------------------------------------------------------------------------
 * The siege hulls (#786, off #540 Phase 4): the Blight's parted husk and
 * the seeding arm that stands in it.
 *
 * Built to its block, as the Weaver's builders above were: nothing here
 * answers to a binary in docs/concept-art/models/. X-long in the kit's
 * frame, yawing nothing. Both compose one side at a time — a lobe is on
 * the flank its `z` names and is placed there by itself, never through
 * `bothSides` (docs/models-plan.md §3.6). hulls/blight.mjs is the consumer.
 * ------------------------------------------------------------------------ */

/**
 * Curl a lofted body outboard: every vertex from `from` along x to `to`
 * is carried across z by `reach · t²`, t running 0 to 1 over that span,
 * so the root stays where it was lathed and the tip swings out on a
 * quadratic — a husk lobe peeling away from the seed it covered, bent
 * rather than splayed, which a yaw of the whole lathe would be. x is
 * untouched, so a tip lathed at the bow stays the bow (kit.mjs
 * `metreTrue`). The normals are recomputed, because a bend is not a
 * rigid move and the lathe's were computed straight.
 */
function curlOutboard(geo, { from, to, reach, sgn }) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getX(i) - from) / (to - from)));
    pos.setZ(i, pos.getZ(i) + sgn * reach * t * t);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * The husk parted at the bow — "its husk parted at the bow into two
 * rounded lobes that curl outward": two lobes, each a lathe of its own
 * `[x, r]` `profile` in chitin on `facets`, squashed `squash`, laid along
 * the keel at its own signed `z` (port negative, #642) with its aft
 * stations buried in the body's nose and its fore station the tip, curled
 * outboard by `curl` metres over the run from `from` to that tip
 * (`curlOutboard`), then rolled `roll` radians about its own axis. Rounded
 * because a lathe closes at its tip on whatever the last stations draw and
 * the caller draws them blunt; "not a fork" is the caller's to keep, by
 * holding the lobes' outer edges inside the waist. Two because the block
 * counts two, and each its own profile, curl and roll — a matched pair is
 * refused. `husk_lobe_<side>`.
 */
export function huskLobes(root, chitin, opts) {
  const { lobes, cut: rule = METRE } = opts;
  noCount('husk_lobe', opts, 'facets');
  refuseMirror('husk_lobe', lobes, (l) => `${l.profile.map((s) => s.join()).join('|')}|${l.curl}`);
  lobes.forEach(({ side, z, y = 0, profile, squash = 0.85, curl = 0, from, roll = 0 }) => {
    if (!z) throw new Error(`husk_lobe_${side}: a lobe on the keel line has no side`);
    const sgn = Math.sign(z);
    const tip = profile[profile.length - 1][0];
    const scale = [1, squash, 1];
    // The curl carries every vertex of a ring the same way, so the ring's
    // chords are the straight lathe's and the rule is asked of that.
    const geo = curlOutboard(loft(profile, rule.lathe(profile, { scale })), {
      from: from ?? profile[0][0],
      to: tip,
      reach: curl,
      sgn,
    });
    add(root, `husk_lobe_${side}`, geo, chitin, [0, y, z], [roll, 0, 0], scale);
  });
}

/**
 * The seeding arm standing in the cleft — "a short jointed stem folded
 * back on itself with the spore head at its tip, a pale sac under a
 * membrane, reaching no further than the husk's own lips". Six parts, in
 * this order: `seed_arm_root`, a squashed orb of ridge half-sunk in the
 * nose's crown at `joints[0]`; `seed_arm_stem_0`, a seven-sided tapered
 * spar from it to the elbow; `seed_arm_knuckle`, the elbow's orb at
 * `joints[1]`; `seed_arm_stem_1`, folded back from the elbow to the wrist
 * at `joints[2]`; `seed_arm_head`, the sac, a squashed orb in the caller's
 * pale finish centred at `head.at`; and `seed_arm_hood` over it, a
 * part-sphere of membrane `hood.grow` of the head's radius, covering the
 * sac's crown and back and open toward +x and below (three's sphere
 * starts its azimuth at −x, so `hood.phi` is the arc it covers, centred
 * aft), pitched `hood.pitch` nose-up about z so the sac presents forward
 * and up, and rolled `hood.roll` its own few degrees off square. The
 * stems are oriented by quaternion between their joints, kit.mjs
 * `strut`'s way, so the fold is whatever the three joints say; the caller
 * keeps every joint inside the lips. No part of it carries a lamp:
 * nothing on this arm brightens when it seeds (docs/models-plan.md §3.2,
 * rule 4).
 */
export function seedingArm(root, { ridge, chitin, sac, membrane }, opts) {
  const { joints, knuckles, stems, head, hood, cut: rule = METRE } = opts;
  for (const [what, o] of [
    ['seed_arm_root', knuckles[0]],
    ['seed_arm_knuckle', knuckles[1]],
    ['seed_arm_stem_0', stems[0]],
    ['seed_arm_stem_1', stems[1]],
    ['seed_arm_head', head],
  ])
    noCount(what, o, 'facets');
  const [rootAt, elbowAt, wristAt] = joints.map((j) => new THREE.Vector3(...j));
  const knuckle = (name, at, { r, squash = 0.85 }) => {
    const scale = [r, r * squash, r];
    add(root, name, orb(...rule.orb(1, { scale })), ridge, at.toArray(), [0, 0, 0], scale);
  };
  const stem = (name, a, b, { r: [rBase, rTip] }) => {
    const d = b.clone().sub(a);
    const len = d.length();
    const mesh = new THREE.Mesh(cyl(rTip, rBase, len, rule.cyl(rTip, rBase, len)), chitin);
    mesh.name = name;
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    root.add(mesh);
    return mesh;
  };
  knuckle('seed_arm_root', rootAt, knuckles[0]);
  stem('seed_arm_stem_0', rootAt, elbowAt, stems[0]);
  knuckle('seed_arm_knuckle', elbowAt, knuckles[1]);
  stem('seed_arm_stem_1', elbowAt, wristAt, stems[1]);
  const { at, r, squash = 0.85 } = head;
  const sacScale = [r, r * squash, r];
  add(
    root,
    'seed_arm_head',
    orb(...rule.orb(1, { scale: sacScale })),
    sac,
    at,
    [0, 0, 0],
    sacScale
  );
  const { grow = 1.14, phi = 1.1 * Math.PI, theta = 0.6 * Math.PI, pitch = 0, roll = 0 } = hood;
  const R = r * grow;
  const hoodScale = [R, R * squash, R];
  const [w, h] = rule.orb(
    1,
    { scale: hoodScale },
    { phiStart: -phi / 2, phiLength: phi, thetaLength: theta }
  );
  add(
    root,
    'seed_arm_hood',
    new THREE.SphereGeometry(1, w, h, -phi / 2, phi, 0, theta),
    membrane,
    hood.at ?? at,
    [roll, 0, pitch],
    hoodScale
  );
}

/* --------------------------------------------------------------------------
 * The line hulls, and the anchor (#787, off #540 Phase 4): the Reed's two
 * hardpoints and its standing drive, and the Bower's nursery.
 *
 * Built to their blocks, as the siege hulls' builders above were: nothing
 * here answers to a binary in docs/concept-art/models/. X-long in the kit's
 * frame, yawing nothing. Every one composes a side at a time — a node, a
 * row of nubs, a blade is on the flank its `z` names and is placed there by
 * itself, never through `bothSides` (docs/models-plan.md §3.6).
 * hulls/reed.mjs and hulls/bower.mjs are the consumers.
 * ------------------------------------------------------------------------ */

/**
 * The two hardpoints grown into a stem — "the Corvette's two hardpoints
 * grown into the stem below the nose as a pair of hollow nodes with lips,
 * one a side, the seed torpedoes inside them". Three parts a node, in this
 * order, and the starboard node's three before the port node's:
 *
 * - `seed_node_<side>`, the node: one lathe of the caller's `profile` in
 *   chitin, squashed `squash` and laid along X at its own `at` = [x, y, z],
 *   port negative (#642). It is *hollow* — the profile is a closed wall,
 *   not a skin: it runs aft-to-forward up the outside from the throat
 *   buried in the stem to the mouth, across the rim at one station, and
 *   back aft down the bore to its blind end, so the node has an inside as
 *   well as an outside and the mouth is a hole. Which way round the two
 *   halves are written is load-bearing and not a style: a lathe's faces
 *   wind from its profile's direction, and the outside drawn *aft*-ward
 *   comes out inside-out — nine tenths of the wall back-facing, which a
 *   single-sided chitin renders as a gap in a top-down bake. Outside first.
 * - `seed_node_lip_<side>`, the lip: a ridge (`ridgeRing`) lathed round the
 *   mouth at the profile's widest station, `lip` = `{ tube, rise,
 *   halfWidth? }` as `growthRings` and `layPort` take them. The block's
 *   "with lips", and the thing that flares for the instant of a launch —
 *   which is a transient and carries no lamp (docs/models-plan.md §3.2
 *   rule 3).
 * - `seed_torpedo_<side>`, the seed: a lathe of `seed.profile` in the pale
 *   finish lying in the bore with its point `seed.proud` metres out of the
 *   mouth, so what a scope sees at each lip is a pale nose and not a hole.
 *
 * Two, because the block counts two, and each its own size — a matched pair
 * is refused. This is not `seedLauncher`, the Corvette port's sheath with a
 * row of seeds in it, and there are no tubes: a reed is hollow and its
 * hardpoints are two swellings of the same stem.
 */
export function seedNodes(root, { chitin, ridge, seed: seedMat }, opts) {
  const { nodes, cut: rule = METRE } = opts;
  noCount('seed_node', opts, 'facets');
  refuseMirror('seed_node', nodes, (nd) => nd.profile.map((st) => st.join()).join('|'));
  nodes.forEach(({ side, at, profile, squash = 0.85, lip, seed }) => {
    const [x, y, z] = at;
    if (!z) throw new Error(`seed_node_${side}: a hardpoint on the keel line has no side`);
    noCount(`seed_torpedo_${side}`, seed, 'facets');
    const scale = [1, squash, 1];
    add(
      root,
      `seed_node_${side}`,
      loft(profile, rule.lathe(profile, { scale })),
      chitin,
      at,
      [0, 0, 0],
      scale
    );
    const mouth = profile.reduce((a, b) => (b[1] > a[1] ? b : a));
    add(
      root,
      `seed_node_lip_${side}`,
      ruledRidge(
        rule,
        {
          crown: mouth[1] + lip.tube,
          shoulder: mouth[1] + lip.tube - lip.rise,
          halfWidth: lip.halfWidth ?? lip.tube,
        },
        { scale }
      ),
      ridge,
      [x + mouth[0], y, z],
      [0, 0, 0],
      scale
    );
    const nose = seed.profile[seed.profile.length - 1][0];
    const seedScale = [1, seed.squash ?? 0.9, 1];
    add(
      root,
      `seed_torpedo_${side}`,
      loft(seed.profile, rule.lathe(seed.profile, { scale: seedScale })),
      seedMat,
      [x + mouth[0] + seed.proud - nose, y, z],
      [0, 0, 0],
      seedScale
    );
  });
}

/**
 * The muscle-drive fluke stood on edge — "a narrow deep muscle-drive fluke
 * astern": `driveFluke`'s membrane paddle turned a quarter about the keel,
 * so its span is in height and its thickness across the beam. `outline` is
 * `[x, y]` in metres, the blade's own plan in elevation; `t` between its
 * faces, `bevel` as `plan` takes it, and the whole laid at `z` — the keel
 * line unless a hull wants it off.
 *
 * Its own builder because the two flukes are two different drives and the
 * plan is where the difference reads: every Commune tail until now lies
 * flat and is broad — the Drifter's, the Weaver's, the Blight's, the
 * Bower's — and a hull that is 0.07 of its length across cannot carry a
 * broad one and stay a reed. On edge the same muscle is deep instead, and
 * the track keeps a thin stern where the flat flukes give a wide one.
 * kit.mjs `plan`'s bevel stands the paddle proud of the outline all round,
 * so a caller that wants the file metre-true draws its aftmost edge to the
 * design stern less the bevel, and draws it as two points at one x: the
 * miter at a corner of a constant-x edge carries exactly the bevel aft.
 */
export function standingFluke(root, membrane, opts) {
  const { outline, y = 0, z = 0, t = 0.4, bevel = 0, name = 'drive_fluke' } = opts;
  const geo = plan(outline, t, bevel);
  // `plan` lays the outline's second coordinate on world z; a quarter turn
  // about the keel carries it to y and the slab's thickness to z.
  geo.rotateX(-Math.PI / 2);
  add(root, name, geo, membrane, [0, y, z]);
}

/**
 * The nursery — "the nursery under the lobes along each flank — brood
 * pouches showing through the shell as rows of paler nubs, where a
 * Spinner's mine regrows". One row a flank, each nub a squashed orb in the
 * caller's pale finish at `[x, y, z, r]`, half-sunk in the skin so it shows
 * *through* the shell rather than sitting on it — the Blight's spore sac in
 * miniature and repeated, which is the difference between a pouch and a
 * pod. `brood_nub_<side>_<i>`, the starboard row before the port.
 *
 * Counts and sizes differ a side and the two rows cannot be the same row
 * (`refuseMirror`): a brood is grown, not machined. No nub carries a lamp —
 * the block lights them only under way and grown out, so they are clad
 * (docs/models-plan.md §3.2 rule 2), and a row under a lobe is under it in
 * a top-down bake too, which is where the block puts it.
 */
export function broodNubs(root, pale, opts) {
  const { rows, name = 'brood_nub', cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  // Key on the flank-independent fields: a nub is [x, y, z, r] and its z
  // carries the side's sign, so keying on the raw tuple gave two rows that
  // ARE each other's mirror two different keys and let them through — the
  // one case §3.6 asks this guard to refuse (#787 review).
  refuseMirror(name, rows, (r) =>
    r.nubs.map(([x, y, z, rad]) => `${x}|${y}|${Math.abs(z)}|${rad}`).join('|')
  );
  rows.forEach(({ side, nubs, squash = 0.55 }) =>
    nubs.forEach(([x, y, z, r], i) => {
      if (!z) throw new Error(`${name}_${side}_${i}: a pouch on the keel line has no flank`);
      const scale = [r, r * squash, r];
      add(
        root,
        `${name}_${side}_${i}`,
        orb(...rule.orb(1, { scale })),
        pale,
        [x, y, z],
        [0, 0, 0],
        scale
      );
    })
  );
}

/* --------------------------------------------------------------------------
 * Panels (#919): the divisions the panel pass grows on a model whose median
 * part from above lies outside its band (facets.mjs `panelsOf`; Block 2c,
 * "Panels"). The measure counts unlit parts by their plan, so what moves a
 * median is a division that shows — "a seam that reads in value or relief
 * or a fitting that stands proud" — and a grown hull has two: a nub, a bud
 * or a knot standing proud of the skin it grew from, in its own finish or
 * the skin's, and a growth ring round a drum where it grew. Nothing here is
 * a coplanar split of one finish, which the chart cannot see, and nothing
 * is a lamp. Each is seated on the part it grows from (kit.mjs `seat`), so
 * a script hands over a station near the skin and the skin settles the
 * rest; every round part asks `cut`. The Commune's five models outside
 * their bands took these and nothing else: knots on the Bastion's and the
 * Submersible's growth rings, nubs on the Submersible's bow, buds on the
 * Foundry's lobes, rings over the Refinery's roof and stacks, mats on the
 * Bower's back — each script's header says where and why.
 * ------------------------------------------------------------------------ */

/**
 * Nubs grown from a skin — `[r, seed, skin?]` each: an orb of its own
 * radius, squashed `squash` tall, seated on the nearest of the parts `on`
 * names from `seed` (a station in the script's own frame, near the skin)
 * and half its height into it, as `rested` seats a bud. Named
 * `<name><sep><first + i>`. `skins` is one material or several, and an
 * entry's third field picks one. No two alike: a matched pair is refused,
 * since a grown thing does not repeat (§3.6). A round nub keeps its pole
 * up like every other orb in the navy; a squashed one lies along the skin's
 * normal, which is what makes a mat a mat and not a lens stood on edge.
 * `drop` seats each straight down onto the skin under its station rather
 * than on the nearest point (kit.mjs `seat`): a back is seated from above,
 * as the Bower's marks are, and a flank from the side.
 */
export function grownNubs(root, skins, opts) {
  const { name, sep = '_', first = 0, frame = xLong, on, squash = 1, drop = false, nubs } = opts;
  const { cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  refuseMirror(name, nubs, ([r]) => r);
  const mats = Array.isArray(skins) ? skins : [skins];
  nubs.forEach(([r, seed, skin = 0], i) => {
    const station = frame === zLong ? drawn(seed).at : seed;
    const h = r * squash;
    const { at, rot } = seat(root, on, station, { stand: h, sink: h / 2, drop });
    const lie = squash === 1 ? [0, 0, 0] : rot;
    const scale = [r, h, r];
    const geo = orb(...rule.orb(1, { scale, rot: lie }));
    frame.place(root, `${name}${sep}${first + i}`, geo, mats[skin], { at, rot: lie, scale });
  });
}

/**
 * Growth rings round a drum where it grew — the Refinery's crusher roof, a
 * half drum laid on its side, and its two exhaust stacks: a torus at each
 * `{ s, tube }` station along the drum's own axis, `s` from its middle,
 * cresting `lift` of its tube beyond the wall there (the silos' rings sit
 * about half a tube proud), on the rule's two counts. The drum is read off
 * the scene — `on` names a part the kit's `cyl` or three's constructor
 * built, placed on the root in an X-long frame — so its radii, height,
 * lean and the part of a turn it covers are the part's own and not restated:
 * a ring round a half drum is a half ring over the same half, from the
 * drum's first facet round the way its arc turns.
 */
export function drumRings(root, mat, opts) {
  const { name, first = 0, on, stations, lift = 0.5, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const drum = root.getObjectByName(on);
  if (!drum || drum.parent !== root) throw new Error(`${name}: no drum named ${on} on ${root.name}`);
  const p = drum.geometry.parameters;
  if (p.height === undefined) throw new Error(`${name}: ${on} is not a cylinder`);
  const { radiusTop, radiusBottom, height, thetaStart = 0, thetaLength = TAU } = p;
  const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(drum.quaternion);
  // A torus is born in its XY plane and sweeps from +x toward +y; a cylinder's
  // facets run from `thetaStart` at (sin θ, 0, cos θ) the same way round its
  // Y. So the torus's x goes to the drum's first bearing, its y to the way
  // the arc turns, its z to the axis — a right-handed basis — and the drum's
  // own turn goes on top.
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(Math.sin(thetaStart), 0, Math.cos(thetaStart)),
    new THREE.Vector3(Math.cos(thetaStart), 0, -Math.sin(thetaStart)),
    new THREE.Vector3(0, 1, 0)
  );
  const turn = new THREE.Quaternion().setFromRotationMatrix(basis).premultiply(drum.quaternion);
  const rot = new THREE.Euler().setFromQuaternion(turn).toArray().slice(0, 3);
  stations.forEach(({ s, tube }, i) => {
    const wall = radiusBottom + ((radiusTop - radiusBottom) * (s + height / 2)) / height;
    const R = wall + lift * tube;
    const at = drum.position.clone().addScaledVector(axis, s).toArray();
    const [radial, tubular] = rule.torus(R, tube, { rot }, thetaLength);
    add(
      root,
      `${name}_${first + i}`,
      new THREE.TorusGeometry(R, tube, radial, tubular, thetaLength),
      mat,
      at,
      rot
    );
  });
}

export { THREE };

/* --------------------------------------------------------------------------
 * The Bio-Reactor (#788, off #540 Phase 4). The bed and the three intake
 * arms are the kit's (`reactorBed`, `reactorIntakeArm`) and identical on all
 * four navies; what is a navy's is the vessel that stands on the slab and
 * the outflow off it, which is these two builders.
 * ------------------------------------------------------------------------ */

/**
 * The render vessel, Pelagia Commune: a grown bladder. The navy whose
 * technology is "algae reactors" ([factions.md](factions.md)) is the one navy
 * for which this structure is not a machine bolted onto a bed but a bigger
 * version of what it already grows — so the vessel is the Sower's bladder at
 * settlement scale, a squashed orb ringed three times, held down by root
 * grips biting the slab, with a pale bud on its crown.
 *
 * The grips are the Commune's rule and no two are alike: one size repeated
 * five times would read as a machine, which is the argument the approved
 * turret's `rootGrips` above makes in its own words.
 *
 * `mark` is the vessel's one lamp. The nubs — the block's ports — carry the
 * bio-vein's *unlit* finish, because the block lights them only while crop
 * is coming in (docs/models-plan.md §3.2 rule 2).
 */
export function reactorVessel(root, { chitin, ridge, membrane, spore, lampM, unlit }, opts) {
  const { bladder, rings, grips, bud, mark, nubs, cut: rule = METRE } = opts;
  // Every count the rule's for the part as pressed (`cut`, #919): the first
  // cut's were a 12 × 8 bladder, 5 × 14 rings, five-sided grips, a 10 × 6 bud and 8 × 6 nubs.
  const bag = orb(...rule.orb(1, { scale: bladder.r }));
  add(root, 'reactor_vessel', bag, membrane, [0, bladder.y, 0], [0, 0, 0], bladder.r);
  rings.forEach((g, i) =>
    add(
      root,
      `vessel_ring_${i}`,
      torus(g.r, g.t, ...rule.torus(g.r, g.t)),
      ridge,
      [0, g.y, 0],
      [Math.PI / 2, 0, 0]
    )
  );
  grips.forEach((g, i) =>
    add(
      root,
      `root_grip_${i}`,
      cyl(g.r[0], g.r[1], g.h, rule.cyl(g.r[0], g.r[1], g.h)),
      chitin,
      polar(g.bearing, g.at, g.y),
      [0, -g.bearing, g.lean]
    )
  );
  add(root, 'crown_bud', orb(...rule.orb(1, { scale: bud.r })), spore, bud.at, [0, 0, 0], bud.r);
  add(root, 'crown_mark', box(...mark.size), lampM, mark.at, [0, mark.yaw ?? 0, 0]);
  const nub = orb(...rule.orb(1, { scale: nubs.scale }));
  nubs.at.forEach(([a, r, y], i) =>
    add(root, `vessel_nub_${i}`, nub, unlit, polar(a, r, y), [0, -a, 0], nubs.scale)
  );
}

/**
 * The Biomass outflow, Pelagia Commune: a gut off the bladder on `bearing`,
 * ringed as the vessel is, swelling into the dispatch sac at its end —
 * "the Biomass outflow off the vessel to a dispatch hopper", grown rather
 * than bolted, which is why nothing here is square.
 *
 * The gut is one lathe along the bearing (kit.mjs `loft`) rather than a run
 * of pipe: a grown thing is continuous, and the rings are what give it
 * sections. Distances are metres out along the bearing, as the kit's
 * `reactorIntakeArm` takes them; the sac's mouth is the unlit finish for the
 * same reason the nubs are.
 */
export function reactorOutflow(root, { ridge, membrane, unlit }, opts) {
  const { bearing: a, gut, rings, sac, mouth, cut: rule = METRE } = opts;
  noCount('outflow_gut', gut, 'facets');
  // Every count the rule's (`cut`, #919): the first cut's were an eight-sided
  // gut, 5 × 12 gut rings, a 10 × 6 sac, a 5 × 14 sac ring and an eight-sided mouth.
  const gutGeo = loft(gut.profile, rule.lathe(gut.profile));
  add(root, 'outflow_gut', gutGeo, membrane, [0, gut.y, 0], [0, -a, 0]);
  // A torus is born round +Z, so the turn that lays its axis on the bearing
  // is π/2 − a about Y, not −a: the rings ride the gut rather than stand
  // across it.
  const ringCounts = rule.torus(rings.r, rings.t);
  rings.at.forEach((d, i) =>
    add(root, `gut_ring_${i}`, torus(rings.r, rings.t, ...ringCounts), ridge, polar(a, d, gut.y), [
      0,
      Math.PI / 2 - a,
      0,
    ])
  );
  const bag = orb(...rule.orb(1, { scale: sac.r }));
  add(root, 'outflow_sac', bag, membrane, polar(a, sac.at, sac.y), [0, -a, 0], sac.r);
  const { r: sr, t: st, y: sy } = sac.ring;
  add(root, 'sac_ring', torus(sr, st, ...rule.torus(sr, st)), ridge, polar(a, sac.at, sy), [
    Math.PI / 2,
    0,
    0,
  ]);
  const lip = cyl(mouth.r, mouth.r, mouth.t, rule.cyl(mouth.r, mouth.r, mouth.t));
  add(root, 'sac_mouth', lip, unlit, polar(a, sac.at, mouth.y));
}

/* --------------------------------------------------------------------------
 * The carriers (#840): the Rootstock's budding sheaths.
 *
 * Built to its block, as every Phase 4 builder above was: nothing here
 * answers to a binary in docs/concept-art/models/. X-long in the kit's
 * frame, yawing nothing but what a site's own `yaw` turns. Every site is
 * placed a side at a time at its own signed z, never through `bothSides`
 * (docs/models-plan.md §3.6). hulls/rootstock.mjs is the consumer; the
 * Runner that fits the sheath is built from the module's existing
 * vocabulary alone (hulls/runner.mjs).
 * ------------------------------------------------------------------------ */

/**
 * A sheath's section: an open U with a broad rounded lip, in unit half-beam
 * `u` and half-height `v`, listed once round the solid — from the lip down
 * the inside, across the floor, up the far inside, over the far lip, down
 * the outside, under the keel and back up. A lathe cannot draw this: it is
 * round in section and closed over the top, and a bract that has shed its
 * bud is open.
 *
 * WHICH WAY ROUND IS LOAD-BEARING. kit.mjs `sweep` winds its faces from the
 * section's order *and* the stations' order, and this builder runs its
 * stations root to tip, +x-ward. Listed that way the section above faces
 * every triangle out of the wall; listed the other way — `CHINE`'s way —
 * the lip's top faces down, a single-sided bake culls it, and the top-down
 * height pass sees the inside of the sheath's keel through it, a hollow
 * with its rim *under* its floor. The first draft shipped that and only the
 * height probe caught it; the albedo looked right. (`CHINE` has no
 * consumer; the Tocsin's crystal spine, `sweep`'s one other caller, runs
 * its stations the other way and faces out — factions/hadron.mjs `bell`.)
 * The lip is 0.46 of a half-beam wide, 1.8 m on a 4 m sheath, because at
 * the 1 px/m the issue sets for reading a deck a rim narrower than two
 * pixels is not there.
 */
const SHEATH_SECTION = [
  [0.88, 0.6],
  [0.7, 0.64],
  [0.54, 0.57],
  [0.5, 0.24],
  [0.43, -0.12],
  [0.25, -0.37],
  [0, -0.45],
  [-0.25, -0.37],
  [-0.43, -0.12],
  [-0.5, 0.24],
  [-0.54, 0.57],
  [-0.7, 0.64],
  [-0.88, 0.6],
  [-1.0, 0.46],
  [-1.03, 0.14],
  [-0.94, -0.26],
  [-0.72, -0.63],
  [-0.38, -0.9],
  [0, -1],
  [0.38, -0.9],
  [0.72, -0.63],
  [0.94, -0.26],
  [1.03, 0.14],
  [1.0, 0.46],
];

/**
 * The lining's section: a thin crescent laid a few centimetres inside the
 * sheath's inner skin, listed the same way round, so its upper face is the
 * floor a top-down bake sees. Separate from the sheath because it is a
 * different tissue: the sheath is membrane, as every Commune leaf, vane and
 * fluke is, and the hollow it opens on is the hull's own dark chitin — the
 * place a bud lay, bared. That difference is a *value* step, the one kind
 * of difference both renderers keep (docs/asset-prompts-3d.md, Block 2b
 * rule 2), and it is what makes an empty sheath read from straight above as
 * a dark slot in a pale rim rather than as one more pale leaf.
 */
const LINING_SECTION = [
  [0.495, 0.55],
  [0.458, 0.245],
  [0.392, -0.095],
  [0.226, -0.325],
  [0, -0.4],
  [-0.226, -0.325],
  [-0.392, -0.095],
  [-0.458, 0.245],
  [-0.495, 0.55],
  [-0.525, 0.55],
  [-0.485, 0.24],
  [-0.415, -0.11],
  [-0.24, -0.35],
  [0, -0.43],
  [0.24, -0.35],
  [0.415, -0.11],
  [0.485, 0.24],
  [0.525, 0.55],
];

/** The lining's floor, in unit half-height: where a scar sits in it. */
const LINING_FLOOR = -0.4;

/**
 * A sheath's girth along its length, `[f, beam, height]` as fractions of
 * its length and of its `halfBeam` and `halfHeight`: closed to a point at
 * both ends, blunt at the root (f = 0, the node) and drawn out long to the
 * tip it opens toward — the shape of what it held, which is a seed body
 * pointed at its nose.
 */
const SHEATH_GIRTH = [
  [0, 0, 0],
  [0.035, 0.5, 0.52],
  [0.1, 0.78, 0.8],
  [0.2, 0.93, 0.94],
  [0.34, 1.0, 1.0],
  [0.5, 1.0, 1.0],
  [0.64, 0.93, 0.94],
  [0.77, 0.78, 0.82],
  [0.88, 0.55, 0.6],
  [0.96, 0.27, 0.32],
  [1, 0, 0],
];

/**
 * The budding sites along a stolon — the carrier's deck, grown: at each
 * node the bract a daughter shoot budded in, split open and *empty*. A
 * craft aboard is not an entity (docs/systems-combat.md §15, the deck
 * counts it) and a craft in the water is drawn as its own, so a Runner
 * modelled into a sheath would be drawn twice whenever the flight was out.
 * What the sheath says instead is the shape of what left it: a trough the
 * craft's length and girth, pointed at the end its nose lay in.
 *
 * Four parts a site, in a frame of its own (`bud_site_<i>`, kit.mjs
 * `group`) at the site's `at` — the sheath's root, where it leaves the
 * stem — yawed `yaw` radians off the keel toward its own flank so the open
 * end reaches forward and out (a lateral shoot grows toward the tip of the
 * axis that bears it) and rolled `roll` so the mouth tips a little
 * outboard:
 *
 * - `bud_node_<i>`, the node: a squashed orb in `knuckle` at `node.at` in
 *   the site's frame, covering the join of sheath and stem.
 * - `bud_sheath_<i>`, the bract: `SHEATH_SECTION` swept along `girth`
 *   (kit.mjs `sweep`) to `length`, `halfBeam` and `halfHeight`, in
 *   `sheath`.
 * - `sheath_lining_<i>`, the hollow: `LINING_SECTION` on the same girth, in
 *   `lining`.
 * - `bud_scar_<i>`, where the daughter was attached: a squashed orb in
 *   `scar` half-sunk in the floor at `scar.at` of the length from the root —
 *   the one pale fleck in a dark slot.
 *
 * No lamp on any of it. A launch is the hull's one loud moment and it is a
 * transient (docs/models-plan.md §3.2 rule 3); at rest the deck is dark,
 * and it reads by value and relief alone. Each site is its own size and
 * its own angle and a matched pair is refused — the navy grows each side
 * its own way. The sweep carries `uvAlike`'s zero UVs, or hull-intake warns
 * that its material cannot merge into one draw.
 */
export function buddingSheaths(root, { sheath, lining, scar, knuckle }, opts) {
  const { sites, girth = SHEATH_GIRTH, cut: rule = METRE } = opts;
  refuseMirror(
    'bud_sheath',
    sites,
    (s) => `${s.length}|${s.halfBeam}|${s.halfHeight}|${s.yaw}|${s.roll ?? 0}`
  );
  sites.forEach((site, i) => {
    const { at, yaw, roll = 0, length, halfBeam, halfHeight } = site;
    const { node, scar: bud } = site;
    const z = at[2];
    if (!z) throw new Error(`bud_sheath_${i}: a site on the keel line has no flank`);
    const sgn = Math.sign(z);
    const frame = group(root, `bud_site_${i}`, { at, rot: [sgn * roll, -sgn * yaw, 0] });
    const stations = girth.map(([f, b, h]) => [f * length, b * halfBeam, h * halfHeight, 0]);
    noCount(`bud_node_${i}`, node, 'facets');
    noCount(`bud_scar_${i}`, bud, 'facets');
    const nodeScale = [node.r, node.r * (node.squash ?? 0.7), node.r];
    add(
      frame,
      `bud_node_${i}`,
      orb(...rule.orb(1, { scale: nodeScale, parent: frame })),
      knuckle,
      node.at,
      [0, 0, 0],
      nodeScale
    );
    add(frame, `bud_sheath_${i}`, uvAlike(sweep(stations, SHEATH_SECTION)), sheath);
    add(frame, `sheath_lining_${i}`, uvAlike(sweep(stations, LINING_SECTION)), lining);
    // The floor's height at the scar's station, off the girth: a scar sits
    // in the hollow's floor, not on the sheath's keel under it.
    const fx = bud.at;
    let h = 0;
    for (let k = 1; k < girth.length; k++)
      if (fx <= girth[k][0]) {
        const [f0, , h0] = girth[k - 1];
        const [f1, , h1] = girth[k];
        h = h0 + ((h1 - h0) * (fx - f0)) / (f1 - f0);
        break;
      }
    const floor = LINING_FLOOR * h * halfHeight;
    const scarScale = [bud.r, bud.r * (bud.squash ?? 0.6), bud.r];
    add(
      frame,
      `bud_scar_${i}`,
      orb(...rule.orb(1, { scale: scarScale, parent: frame })),
      scar,
      [fx * length, floor - (bud.sink ?? 0.2) * bud.r, 0],
      [0, 0, 0],
      scarScale
    );
  });
}

/* --------------------------------------------------------------------------
 * The Verger (#1438): the cohort transport as the Commune fields it, on the
 * Chorister's rule — the Directorate's plan (hulls/verger.mjs) said in grown
 * things. Built to its block, as the Drifter's builders above were; nothing
 * here answers to a binary. X-long in the kit's frame, yawing nothing, and
 * each builder refuses a matched pair where the navy grows a side its own
 * way. hulls/verger-pelagia.mjs is the consumer. Since #2028 its four bays
 * are holds inside one pod and no lobe is built: the `bays` it passes
 * `bayHatches` are those holds' ellipsoids, each with its outboard wall
 * just inside the flank, and a hatch stands on that wall.
 * ------------------------------------------------------------------------ */

/**
 * A shut valve's section, for a lathe: `[h, r]` stations from the rim in to
 * the axis, `h` along the valve's axis with the rim at 0 and the way out of
 * the mouth positive. The skin draws in from the rim to a crease
 * `depth` inside it at 0.42 of the radius and comes back out to a knot on
 * the axis, standing `knot` of the depth off the crease: a mouth held shut
 * by its own muscle, where a machine fits a plug or a pane. Closed on the
 * axis, so nothing behind it shows and there is no flat face on it.
 */
const puckerProfile = ({ r, depth, knot = 0.55 }) =>
  [
    [1, 0],
    [0.86, -0.34],
    [0.7, -0.7],
    [0.54, -0.94],
    [0.42, -1],
    [0.32, -1 + 0.25 * knot],
    [0.24, -1 + 0.7 * knot],
    [0.13, -1 + 0.95 * knot],
    [0, -1 + knot],
  ].map(([share, h]) => [h * depth, share * r]);

/**
 * Pressure hatches grown as sphincters on the bay lobes — the Verger's
 * "cohort bays set into its belly behind pressure hatches low on the
 * flanks", where the Directorate fits a steel collar and a drum door
 * (directorate.mjs `pressureHatches`). Each is a frame seated on its lobe's
 * skin at `dx` along and `dy` below the lobe's centre, its axis the
 * ellipsoid's own normal there — outboard, and canted down by however far
 * below the centre it sits — holding in that frame a `_ring`, the muscle
 * ring: a ridge lathed round the axis from `sink` inside the skin to
 * `proud` outside it, swelling to `crown` at `throat` inside the mouth and
 * drawing in to `lip` at it; a `_rim`, the lit lip, a torus of `rim.r` and
 * `rim.tube` lying `rim.at` up the axis — on the crown's own station unless
 * said, where it is the widest thing at the mouth and nothing of the ring
 * stands over it from above; and a `_door`, the membrane valve, a lens
 * `door.r` across and `door.squash` of that tall, its edge sunk `door.sink`
 * below the lip and out through the ring's wall so the bore never shows,
 * bulging out through the mouth, in the lamp family's unlit finish —
 * "the doors behind the rims stay dark until the bays are occupied" is a
 * later band, and a later band is cladding (docs/models-plan.md §3.2).
 *
 * The rim is the light and the door is not, for the reason the
 * Directorate's header gives: the chart bakes straight down and the conn
 * view looks down at 55°, so a door canted under the flank is seen well by
 * neither, and a ring has a face at every angle — its top arc stands
 * outboard of the lobe's widest beam where the bake counts it. `hatches` is
 * `[{ bay, dx, dy }]` over `bays` as `cargoLobes` took them, `{ side, at,
 * radii }`, and the hatch takes its bay's side for its name,
 * `hatch_<side>`; a mirrored pair across the keel is refused. `crown`,
 * `lip`, `rim` and `door` on the call are the rank's, and each hatch may
 * carry its own over them — it must, since two hatches of one size are
 * refused too: the Commune grows however many it grew, no two alike.
 */
export function bayHatches(root, { ring: ringMat, rim: rimMat, door: doorMat }, opts) {
  const { bays, hatches, proud = 1.8, sink = 1.4, throat = 1, cut: rule = METRE } = opts;
  const rank = { crown: opts.crown, lip: opts.lip, rim: opts.rim, door: opts.door };
  noCount('hatch', opts, 'facets');
  refuseMirror('hatch', hatches, (h) => JSON.stringify({ ...rank, ...h, bay: 0, dx: 0, dy: 0 }));
  const up = new THREE.Vector3(0, 1, 0);
  const seats = hatches.map(({ bay, dx = 0, dy = 0, ...own }) => {
    const {
      side,
      at: [x, y, z],
      radii: [rx, ry, rz],
    } = bays[bay];
    if (!z) throw new Error(`hatch_${side}: a bay on the keel line has no flank`);
    const sgn = Math.sign(z);
    const u = dx / rx;
    const v = dy / ry;
    const w = Math.sqrt(1 - u * u - v * v);
    const at = [x + dx, y + dy, z + sgn * rz * w];
    const n = new THREE.Vector3(u / rx, v / ry, (sgn * w) / rz).normalize();
    const e = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(up, n),
      'XYZ'
    );
    return { side, at, rot: [e.x, e.y, e.z], own };
  });
  refuseMirror('hatch', seats, ({ at: [x, y, z] }) => `${x},${y},${Math.abs(z)}`);
  seats.forEach(({ side, at, rot, own }) => {
    // A hatch's own crown, lip, rim and door over the rank's: the navy grows
    // however many it grew and no two the same, so one hatch stamped four
    // times is refused as a matched pair is.
    const { crown, lip, rim, door } = { ...rank, ...own };
    const name = `hatch_${side}`;
    const frame = group(root, name, { at, rot });
    // The muscle ring, a lathe about the frame's Y listed root to mouth so
    // it faces out (kit.mjs `loft` on winding).
    // `swell`, when given, is the ring's radius where it leaves the skin, as
    // a share of its crown: a ring that swells from there to its crown and
    // rounds over to the lip is a muscle, where three stations are a flared
    // collar.
    const foot = opts.swell * crown;
    const profile = opts.swell
      ? [
          [-sink, foot],
          [0, foot],
          [0.45 * (proud - throat), foot + 0.62 * (crown - foot)],
          [0.8 * (proud - throat), foot + 0.93 * (crown - foot)],
          [proud - throat, crown],
          [proud - 0.45 * throat, lip + 0.72 * (crown - lip)],
          [proud, lip],
        ]
      : [
          [-sink, lip],
          [proud - throat, crown],
          [proud, lip],
        ];
    const n = rule.lathe(profile, { parent: frame });
    const band = new THREE.LatheGeometry(
      profile.map(([h, rr]) => new THREE.Vector2(rr, h)),
      n
    );
    add(frame, `${name}_ring`, band, ringMat);
    const [radial, tubular] = rule.torus(rim.r, rim.tube, { parent: frame });
    add(
      frame,
      `${name}_rim`,
      torus(rim.r, rim.tube, radial, tubular).rotateX(Math.PI / 2),
      rimMat,
      [0, rim.at ?? proud - throat, 0]
    );
    if (door.depth) {
      // Rim to axis, so the valve faces out of the mouth. three leaves a
      // lathe's last normal as long as its last segment.
      const valve = puckerProfile(door);
      const shut = new THREE.LatheGeometry(
        valve.map(([h, rr]) => new THREE.Vector2(Math.max(rr, 0.001), h)),
        rule.lathe(valve, { parent: frame })
      );
      shut.normalizeNormals();
      add(frame, `${name}_door`, shut, doorMat, [0, proud - door.sink, 0]);
      return;
    }
    const lens = [door.r, door.r * door.squash, door.r];
    add(
      frame,
      `${name}_door`,
      orb(...rule.orb(1, { scale: lens, parent: frame })),
      doorMat,
      [0, proud - door.sink, 0],
      [0, 0, 0],
      lens
    );
  });
}

/**
 * The listening dome, grown: a sensory lobe on the back — `listening_dome`,
 * an orb of `skin` at `at` with `radii`, sunk into the crown by the caller;
 * `dome_ring`, a growth ring round it `ring.dx` along its axis, lathed as
 * every Commune ring is (`ridgeRing`) and pressed to the lobe's own
 * section; and `dome_boss`, the one lit bud on its crown, `boss.r` across
 * and `boss.squash` of that tall, sunk `boss.sink` into the pole. The
 * Directorate's dome is the same argument (directorate.mjs
 * `listeningDome`): the dome itself is dark and the chart's upward emitter
 * is a boss on its crown, because a dome lit whole would be the light
 * budget of a louder hull.
 *
 * Without `boss` the dome carries no lamp at all — the Acolyte's, whose
 * block lights the knees and nothing else (hulls/acolyte-pelagia.mjs), as
 * the Directorate's `listeningDome` has no `dome_crown` there. `light` may
 * be left out with it.
 */
export function sensoryDome(root, { skin, ridge, light }, opts) {
  const {
    at: [x, y, z],
    radii: [rx, ry, rz],
    ring,
    boss,
    cut: rule = METRE,
  } = opts;
  noCount('listening_dome', opts, 'facets');
  noCount('dome_ring', ring, 'facets');
  noCount('dome_boss', boss, 'facets');
  const body = [rx, ry, rz];
  add(
    root,
    'listening_dome',
    orb(...rule.orb(1, { scale: body })),
    skin,
    [x, y, z],
    [0, 0, 0],
    body
  );
  const squash = [1, ry / rz, 1];
  add(
    root,
    'dome_ring',
    ruledRidge(
      rule,
      { crown: ring.crown, shoulder: ring.shoulder, halfWidth: ring.halfWidth ?? 0.6 },
      { scale: squash }
    ),
    ridge,
    [x + ring.dx, y, z],
    [0, 0, 0],
    squash
  );
  if (boss)
    bud(root, light, {
      name: 'dome_boss',
      x,
      y: y + ry - boss.sink,
      z,
      r: boss.r,
      squash: boss.squash,
      cut: rule,
    });
}

/* --------------------------------------------------------------------------
 * The Acolyte (#1439, on the Chorister's rule): the planted scout grown.
 * What it adds is what a Commune hull that *stands* needs and none before
 * it had — where the lobes' flank is, so a limb can be rooted in the shell,
 * and a limb walked out and planted with a knuckle at every joint. The
 * Directorate's `tergiteFlank` and `plantedLimbs` are the same two
 * arguments in that navy's language (directorate.mjs). hulls/acolyte-
 * pelagia.mjs was the consumer until #2028 rebuilt it to the silhouette
 * law, which grows a shared kind's limbs as one pair of fins: its array is
 * a pair of pads now (`padPair`, at the foot of this file), and it keeps
 * `sensoryDome` alone. `lobeFlank` still serves the Thurible and the
 * Lure; `grownLimbs` has no caller.
 * ------------------------------------------------------------------------ */

/**
 * The lobes' half-beam at `(x, y)` on one side: the furthest any lobe's
 * skin reaches to starboard (`sgn` +1) or port (−1) there, or 0 where no
 * lobe is. `lobes` is `cohortLobes`' list, `{ at: [x, y, z], radii: [rx, ry,
 * rz] }` each, and a lobe grown off the keel line reaches further on the
 * side it leans to — which is why the side is asked, where the
 * Directorate's `tergiteFlank` on a shell drawn on the line is not. A hull
 * that seats its limbs by this roots them in the shell rather than beside
 * it.
 */
export function lobeFlank(lobes, x, y, sgn = 1) {
  let z = 0;
  lobes.forEach(({ at: [lx, ly, lz], radii: [rx, ry, rz] }) => {
    const u = (x - lx) / rx;
    const v = (y - ly) / ry;
    const d = 1 - u * u - v * v;
    if (d > 0) z = Math.max(z, sgn * lz + rz * Math.sqrt(d));
  });
  return z;
}

/**
 * A grown stem: a tapered faceted spar `[root, tip]` in radius laid from `a`
 * to `b`, the rotation the minimal one taking +Y onto that line, as `stalk`
 * lays a peduncle by its node. The node sits at the midpoint and the length
 * is the distance, so a script holds joints and never a length; `rule` cuts
 * it at its root.
 */
function grownStem(root, name, mat, [rootR, tipR], a, b, rule) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    d.clone().normalize()
  );
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  const mid = A.clone().add(B).multiplyScalar(0.5).toArray();
  const n = rule.cyl(tipR, rootR, d.length());
  return add(root, name, cyl(tipR, rootR, d.length(), n), mat, mid, [e.x, e.y, e.z]);
}

/**
 * Hydrophone limbs walked out and planted, grown: the Acolyte's array as
 * #1439 built it, until #2028 grew it as one pair of pads (`padPair`), and
 * no script calls this now. It drew the array in
 * the stance it hears at 85 in (docs/models-plan.md §3.5), where the
 * Directorate articulates steel bones between black orbs (directorate.mjs
 * `plantedLimbs`). Each limb is six parts, `limb_${side}${i}_hip`, `_femur`,
 * `_knee`, `_bud`, `_tibia`, `_foot`: a knuckle of `knuckle` ink — a
 * squashed orb, `hip.r` across and `hip.squash` of that tall — rooted in
 * the flank `lobeFlank` finds at `hip.y`, its centre `hip.sink` inside the
 * skin; a femur stem of `stem` ink from the hip `femur.reach` outboard and
 * `femur.rise` up to a knee knuckle of `knee.r`; on the knee's crown the
 * one lit part of the limb, a photophore bud in `light` (`bud`), `bud.r`
 * across and `bud.squash` of that tall, sunk `bud.sink` into the knuckle's
 * pole; a tibia stem `tibia.reach` further out and `tibia.drop` down to the
 * ankle; and from the ankle the hydrophone, a cone of `foot` ink `foot.r`
 * by `foot.length` planted point-down with the tibia's tip `foot.sink`
 * inside its base — a listening organ on this navy is membrane, as the
 * dome's skin is, and the block says the limbs are the array. Stems are
 * `[root, tip]` in radius, and every limb is one set of numbers grown six
 * times at six stations: the Commune's regularity is a rule, not a rank.
 *
 * `lobes` is the shell as `cohortLobes` drew it, which is where the hips
 * are seated; a station whose flank the lobes do not reach is refused,
 * because a limb rooted in water is a limb the conn view shows floating.
 * `limbs` is `[{ side, x, rake }]` — each limb's own station and its rake in
 * plan, radians ahead of athwartships, astern when negative — each placed
 * at its own signed z, port −z (#642), never through `bothSides` (§3.6).
 * The reach is read along the raked line, so a raked limb stands nearer the
 * keel than a square one and reaches further along the hull, as a crab's
 * fore and hind legs do. A mirrored pair of hips is refused: the knees carry
 * the hull's whole light budget, and a knee that answers another across the
 * keel is a photophore that does. Returns the joints, `[{ side, i, hip,
 * knee, ankle }]`, numbered a side in the order given, for the header's
 * measure.
 */
export function grownLimbs(root, { knuckle, stem, foot: footMat, light }, opts) {
  const {
    lobes,
    hip = { y: -0.8, sink: 0.5, r: 1.25, squash: 0.85 },
    femur = { r: [1.0, 0.8], reach: 5, rise: 3.2 },
    knee = { r: 1.3, squash: 0.85 },
    bud: budOpt = { r: 0.75, squash: 0.55, sink: 0.15 },
    tibia = { r: [0.85, 0.6], reach: 4, drop: 6 },
    foot = { r: 0.8, length: 2.4, sink: 0.3 },
    limbs: list,
    cut: rule = METRE,
  } = opts;
  noCount('limb', opts, 'facets');
  const count = { p: 0, s: 0 };
  const joints = list.map(({ side, x, rake = 0 }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(`limb_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const flank = lobeFlank(lobes, x, hip.y, sgn);
    if (flank <= hip.sink)
      throw new Error(`limb_${side}${i}: no lobe to root in at x = ${x}, y = ${hip.y}`);
    const out = [Math.sin(rake), 0, sgn * Math.cos(rake)];
    const from = ([px, py, pz], reach, lift) => [
      px + out[0] * reach,
      py + lift,
      pz + out[2] * reach,
    ];
    const at = [x, hip.y, sgn * (flank - hip.sink)];
    const kneeAt = from(at, femur.reach, femur.rise);
    const ankle = from(kneeAt, tibia.reach, -tibia.drop);
    return { side, i, hip: at, knee: kneeAt, ankle };
  });
  refuseMirror('limb', joints, ({ hip: [x, y, z] }) => `${x},${y},${Math.abs(z)}`);
  joints.forEach(({ side, i, hip: at, knee: kneeAt, ankle }) => {
    const name = `limb_${side}${i}`;
    const hipS = [hip.r, hip.r * hip.squash, hip.r];
    add(root, `${name}_hip`, orb(...rule.orb(1, { scale: hipS })), knuckle, at, [0, 0, 0], hipS);
    grownStem(root, `${name}_femur`, stem, femur.r, at, kneeAt, rule);
    const kneeS = [knee.r, knee.r * knee.squash, knee.r];
    add(
      root,
      `${name}_knee`,
      orb(...rule.orb(1, { scale: kneeS })),
      knuckle,
      kneeAt,
      [0, 0, 0],
      kneeS
    );
    // The knuckle's pole is a vertex of the orb, so the bud seats on it to
    // the millimetre without asking the scene.
    bud(root, light, {
      name: `${name}_bud`,
      x: kneeAt[0],
      y: kneeAt[1] + kneeS[1] + budOpt.r * budOpt.squash - budOpt.sink,
      z: kneeAt[2],
      r: budOpt.r,
      squash: budOpt.squash,
      cut: rule,
    });
    grownStem(root, `${name}_tibia`, stem, tibia.r, kneeAt, ankle, rule);
    // A cone's apex is +Y; a half turn about X plants it point-down, its
    // base ring `foot.sink` above the ankle so the tibia's tip ends inside it.
    add(
      root,
      `${name}_foot`,
      cyl(0, foot.r, foot.length, rule.cyl(0, foot.r, foot.length)),
      footMat,
      [ankle[0], ankle[1] + foot.sink - foot.length / 2, ankle[2]],
      [Math.PI, 0, 0]
    );
  });
  return joints;
}

/**
 * How far under the skin a siphon's joint lets a wall, in metres at the
 * first station from the joint, growing as the square of the stations from
 * it: 0.05, 0.2, 0.45 m. `siphonTail` and `siphonDrive` share it.
 */
const SIPHON_EASE = 0.05;

/**
 * The pod's own profile where its tail is drawn on into a siphon
 * (`siphonDrive`): `skin`, the hull's outer line as `[x, r]` stations stern
 * first from the siphon's lip to the bow, kept from the station at `join`
 * forward; abaft it each station let under the skin by `SIPHON_EASE` times
 * the square of its count from the joint, where the duct has the line; and
 * closed to a point at `close`, inside the duct. So the pod leaves the
 * outline at one shared ring and at no angle: its first station abaft the
 * joint is 5 cm under the duct's.
 */
export function siphonTail(skin, { join, close }) {
  const at = skin.findIndex(([x]) => x === join);
  if (at < 1) throw new Error(`siphonTail: the skin has no station at x = ${join} to join on`);
  const under = skin
    .slice(0, at)
    .reverse()
    .map(([x, r], k) => [x, r - SIPHON_EASE * (k + 1) ** 2])
    .filter(([x]) => x > close);
  if (under.some(([, r]) => r <= 0))
    throw new Error(`siphonTail: the tail closes before x = ${close}`);
  return [[close, 0], ...under.reverse(), ...skin.slice(at)];
}

/**
 * Write a lofted part's normals on the ring at station `x` and radius `r`
 * from the slope `dr/dx` of the line it was cut from: out along the radius
 * and back along the keel by the slope, in the part's own unpressed frame,
 * as a lathe's are. Returns how many vertices it wrote. A lathe closes its
 * turn on a doubled vertex, which is written with the rest and not counted.
 */
function skinNormals(geo, x, r, slope) {
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const k = 1 / Math.hypot(1, slope);
  const seen = new Set();
  for (let i = 0; i < pos.count; i++) {
    const [px, py, pz] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const pr = Math.hypot(py, pz);
    if (Math.abs(px - x) > 1e-6 || Math.abs(pr - r) > 1e-6) continue;
    nor.setXYZ(i, -slope * k, (py / pr) * k, (pz / pr) * k);
    seen.add(`${py.toFixed(5)}|${pz.toFixed(5)}`);
  }
  nor.needsUpdate = true;
  return seen.size;
}

/**
 * A single ducted drive, grown: a siphon — the jet a swimming thing drives
 * with, where the Directorate turns a screw in a duct (directorate.mjs
 * `ductedDrive`). It is the pod's tail drawn on and open at the end, and
 * the two are cut from one line so no joint shows between them. `skin` is
 * the hull's outer line, `[x, r]` stern first from the lip's forward edge
 * to the bow (a `fairedProfile`, so one curve); `siphon_duct` is a hollow
 * lathe that has that line from its first station to the one at `join`,
 * and forward of it runs under the skin to `root`, let in by the same
 * squares `siphonTail` lets the pod's tail in abaft the joint. The pod is
 * built on `siphonTail(skin, …)`. So the two surfaces share the ring at
 * `join` and part from it at 5 cm a station, each under the other, on one
 * count: the builder refuses a duct the rule cuts on another count than
 * the skin's, since two polygons of different counts cross in a sawtooth.
 * And on one light: the shared ring's normals are written in both parts
 * from the skin's own slope there (`skinNormals`), `pod` naming the part
 * built on `siphonTail`, `pod_body` unless said, which must be on the root
 * before this is called.
 * `lip` is the roll abaft the skin's first station, `[x, r]` from the
 * stern forward, and `inner` the bore from the stern forward; the profile
 * closes through both so the bore faces in, and is pressed to `squash` of
 * its beam in height as the pod is.
 *
 * `siphon_valve` is the mouth held shut, a `puckerProfile` lathed on the
 * keel's axis with its rim `valve.r` across at `valve.x` — wider than the
 * bore there and narrower than the outer wall, so its edge ends inside the
 * duct's own wall — drawn `valve.depth` forward to its crease and back to
 * a knot on the axis, pressed with the bore. So the bore shows a shut
 * sphincter from every bearing and never the hull's inside, and no part of
 * it is a flat face. Dark, every part: the block lights nothing astern.
 *
 * No ring. The builder drew `siphon_ring`, a ridge round the mouth, until
 * #2028: a ring that stands proud of the duct all the way round is wider
 * than the tail ahead of it, a pinch in the plan the silhouette law reads
 * as a segment join (docs/factions.md), and one let in at the beam and
 * proud of the back and keel alone is two crescents. The muscle is the
 * valve, which a caller clads in ridge.
 */
export function siphonDrive(root, { duct: ductMat, valve: valveMat }, opts) {
  const { skin, join, root: rootX, lip, inner, squash = 1, valve, cut: rule = METRE } = opts;
  const { pod: podName = 'pod_body' } = opts;
  noCount('siphon_duct', opts, 'facets');
  noCount('siphon_valve', valve, 'facets');
  const at = skin.findIndex(([x]) => x === join);
  if (at < 1) throw new Error(`siphon_duct: the skin has no station at x = ${join} to join on`);
  const under = skin
    .slice(at + 1)
    .filter(([x]) => x <= rootX)
    .map(([x, r], k) => [x, r - SIPHON_EASE * (k + 1) ** 2]);
  const outer = [...lip, ...skin.slice(0, at + 1), ...under];
  // Stern inner, out along the lip, forward along the outer wall, in at the
  // root and back along the bore: the Directorate's duct's own winding.
  const profile = [inner[0], ...outer, ...inner.slice().reverse()];
  const scale = [1, squash, 1];
  const n = rule.lathe(profile, { scale });
  const pod = rule.lathe(skin, { scale });
  if (n !== pod)
    throw new Error(`siphon_duct: cut on ${n} facets where the skin it joins is cut on ${pod}`);
  const duct = loft(profile, n);
  add(root, 'siphon_duct', duct, ductMat, [0, 0, 0], [0, 0, 0], scale);
  // One light across the joint: a lathe averages each ring's normals over
  // the two bands that meet on it, and on the shared ring each part's
  // second band is its own run under the other's skin, so the two parts
  // read the one line at two leans (9.7° and 12.5° on the Verger's beam)
  // and a shading line showed at `join` from abeam. Both rings take the
  // skin's own normal instead, off its slope through the stations either
  // side of the joint, which is the one neither part has a band for.
  const slope = (skin[at + 1][1] - skin[at - 1][1]) / (skin[at + 1][0] - skin[at - 1][0]);
  const podPart = root.getObjectByName(podName);
  if (!podPart) throw new Error(`siphon_duct: no part named ${podName} to share the joint with`);
  const shared = [duct, podPart.geometry].map((geo) => skinNormals(geo, join, skin[at][1], slope));
  if (shared[0] !== n || shared[1] !== n)
    throw new Error(`siphon_duct: the joint is ${shared} vertices where a ring of ${n} is shared`);
  // Out of the mouth is −x, so the valve's depth runs toward +x; listed
  // from the axis out to the rim, the way `loft` faces a part aft.
  const shut = puckerProfile(valve)
    .map(([h, r]) => [valve.x - h, r])
    .reverse();
  add(
    root,
    'siphon_valve',
    loft(shut, rule.lathe(shut, { scale })),
    valveMat,
    [0, 0, 0],
    [0, 0, 0],
    scale
  );
}

/**
 * A heavy keel, grown: a ridge spindle under the belly that follows it — one
 * `sweep` of a round section through `stations`, each `[x, halfBeam,
 * halfHeight, yCentre]`, so a keel 60 m long on a pod that rises three
 * metres at either end hugs the skin the whole way where a straight spar
 * would hang under the ends (hulls/verger.mjs says the Directorate's does,
 * and that navy's keel is a machine's). Closed to a point at both ends by a
 * zero station each. The section is a regular polygon on the rule's count
 * at the deepest station. `keel`.
 */
export function grownKeel(root, ridge, { stations, rings, cut: rule = METRE }) {
  const deepest = Math.max(...stations.map(([, , hh]) => hh));
  const n = rule.round(deepest);
  const section = Array.from({ length: n }, (_, k) => {
    const a = (TAU * k) / n;
    return [Math.sin(a), Math.cos(a)];
  });
  add(root, 'keel', uvAlike(sweep(stations, section)), ridge);
  if (!rings) return;
  // "Ribbed": `rings.count` growth rings round the spindle, `keel_ring_<i>`,
  // from `rings.inset` metres inside each end, each a ridge lathed round the
  // keel's axis at its own station's section — `proud` over the half-beam,
  // its shoulders `rise` below the crest, `halfWidth` either way, pressed to
  // the section's own height over beam and centred on the spindle's axis
  // there (the Thurible's, hulls/thurible-pelagia.mjs; the Verger passes
  // none and is unchanged). The Directorate hoops its keel in steel
  // (directorate.mjs `keel` `ribs`); a grown keel grows rings.
  const {
    count,
    mat: ringMat = ridge,
    proud = 0.3,
    rise = 0.6,
    halfWidth = 0.5,
    inset = 2,
  } = rings;
  noCount('keel_ring', rings, 'facets');
  const first = stations[0][0];
  const last = stations[stations.length - 1][0];
  const at = (x) => {
    for (let k = 1; k < stations.length; k++) {
      const [x0, b0, h0, c0 = 0] = stations[k - 1];
      const [x1, b1, h1, c1 = 0] = stations[k];
      if ((x - x0) * (x - x1) <= 0 && x0 !== x1) {
        const t = (x - x0) / (x1 - x0);
        return [b0 + (b1 - b0) * t, h0 + (h1 - h0) * t, c0 + (c1 - c0) * t];
      }
    }
    throw new Error(`keel_ring: x = ${x} is off the keel`);
  };
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const span = last - first;
    const rx = first + Math.sign(span) * inset + (span - 2 * Math.sign(span) * inset) * t;
    const [hb, hh, yc] = at(rx);
    const scale = [1, hh / hb, 1];
    add(
      root,
      `keel_ring_${i}`,
      ruledRidge(rule, { crown: hb + proud, shoulder: hb + proud - rise, halfWidth }, { scale }),
      ringMat,
      [rx, yc, 0],
      [0, 0, 0],
      scale
    );
  }
}

/**
 * Ballast tanks, grown: bladders slung under the belly either side of the
 * keel, `[{ side, at, radii }]`, each an orb of `skin` pressed to its own
 * three radii — `ballast_bladder_<side>`. The starboard one longer and
 * further aft, or the port; never the same, since a matched pair is
 * refused.
 */
export function ballastBladders(root, skin, { bladders, cut: rule = METRE }) {
  refuseMirror('ballast_bladder', bladders, (b) => b.radii.join());
  bladders.forEach(({ side, at, radii }) =>
    add(
      root,
      `ballast_bladder_${side}`,
      orb(...rule.orb(1, { scale: radii })),
      skin,
      at,
      [0, 0, 0],
      radii
    )
  );
}

/* --------------------------------------------------------------------------
 * The Thurible (#1440, on the Chorister's rule): the censer as the Commune
 * fields it — the Directorate's plan as #785 drew it (hulls/thurible.mjs
 * before #2027) said in grown things. What it adds is what a hull that carries its ordnance on its
 * *back* needs and no Commune hull before it had: a rack of open cups
 * grown into a shell, and two ways of dressing a shell's *rim* rather than
 * its crown — thorns off the edge and buds along it — and a limb folded
 * under the shell rather than planted beside it. Every builder seats its
 * parts by the lobes the hull drew (`lobeCrown`, `lobeFlank`), as the
 * Directorate's seat theirs by `crown(x, z)` and `rim(x, y)`. Built to its
 * block, nothing here answers to a binary; X-long in the kit's frame,
 * yawing nothing; each builder refuses a matched pair where the navy grows
 * a side its own way. hulls/thurible-pelagia.mjs is the consumer.
 * ------------------------------------------------------------------------ */

/**
 * The lobes' crown at `(x, z)` in plan: the highest any lobe's skin reaches
 * there, or `-Infinity` where no lobe is — `lobeFlank`'s other axis, and
 * the Directorate's `tergiteCrown` in this navy's language. A lobe grown
 * off the keel line is asked where it is, lean and all, so a part seated by
 * this cannot type a height the shell does not reach. The ideal ellipsoid,
 * not the facet: between meridians a sixteen-sided orb 27 m across sags
 * half a metre under it, which is why a lamp seated by this is then dropped
 * onto the facet (`rimBuds`) and a cup is sunk past the sag (`chargeCups`).
 */
export function lobeCrown(lobes, x, z) {
  let y = -Infinity;
  lobes.forEach(({ at: [lx, ly, lz], radii: [rx, ry, rz] }) => {
    const u = (x - lx) / rx;
    const w = (z - lz) / rz;
    const d = 1 - u * u - w * w;
    if (d > 0) y = Math.max(y, ly + ry * Math.sqrt(d));
  });
  return y;
}

/** A side letter's sign: port is −z (#642). */
function sideSign(what, side) {
  if (side !== 'p' && side !== 's')
    throw new Error(`${what}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
  return side === 'p' ? -1 : 1;
}

/**
 * A stem tapered along a curve: `through` points in the kit's frame on a
 * centripetal Catmull-Rom, `steps` rings of `n` facets from `r0` at the
 * root to `r1` at the tip, closed by a fan at each end. `TubeGeometry` is
 * one radius end to end, which is a hose; a thorn, a feeler and a tendril
 * on this navy thin toward whatever they reach for. Normals are radial —
 * a grown stem is smooth round its girth as the kit's tube is — and the
 * sides and both caps are wound out.
 */
function taperedStem(through, steps, [r0, r1], n) {
  const curve = new THREE.CatmullRomCurve3(
    through.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal'
  );
  const frames = curve.computeFrenetFrames(steps, false);
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const P = curve.getPointAt(t);
    const r = r0 + (r1 - r0) * t;
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n;
      const d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      const v = P.clone().addScaledVector(d, r);
      pos.push(v.x, v.y, v.z);
      nor.push(d.x, d.y, d.z);
      uv.push(j / n, t);
    }
  }
  for (let i = 0; i < steps; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      idx.push(a, b, a + n, b, b + n, a + n);
    }
  // The caps: a centre vertex at each end on the curve, its normal the
  // tangent, the root's fan wound to face −T and the tip's +T.
  const cap = (i, sgn) => {
    const P = curve.getPointAt(i / steps);
    const T = frames.tangents[i];
    const c = pos.length / 3;
    pos.push(P.x, P.y, P.z);
    nor.push(sgn * T.x, sgn * T.y, sgn * T.z);
    uv.push(0.5, i / steps);
    for (let j = 0; j < n; j++) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      if (sgn < 0) idx.push(c, b, a);
      else idx.push(c, a, b);
    }
  };
  cap(0, -1);
  cap(steps, 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

/**
 * The charge rack, grown: open cups let into the shell's back, in ranks,
 * `cell_${side}${i}` each and four parts to a cell, where the Directorate
 * lets a steel collar and a hinged disc into its plates (directorate.mjs
 * `chargeRack`). Each is seated upright on `crown(x, z)` — up is the way
 * the rack fires, so a cup stands vertical on a sloping dome as the
 * Directorate's collars do — and is:
 *
 * - `_cup`, a sphincter: a lathe of `cup` ink round the vertical from
 *   `sink` inside the skin — or deeper, by what the steepest cell's
 *   downhill foot needs plus `sag` for the facet (below) — to `proud`
 *   above it, swelling `swell` over `r`
 *   at `throat` under the mouth and drawing in to `r` at the lip, then in
 *   over the lip by `wall` and down the bore, so the well has an inside.
 * - `_floor`, the dark down the bore: a lens of `floor` ink `depth` under
 *   the lip, its edge through the bore's wall, its crest a little above
 *   the crown at the cell's centre — because the shell is a dome and not a
 *   deck: a floor let in under the crown is a floor the dome's own slope
 *   shows through on the uphill side (hulls/thurible.mjs says the first
 *   Directorate run drew that).
 * - `_node`, the hinge: a knuckle of `node` ink on the cup's aft lip, where
 *   the lid grew from.
 * - `_lid`, the lid: a leaf of `lid` ink `lid.length` long and `lid.width`
 *   across, narrow at its root on the node, standing `lid.open` radians up
 *   from shut — open forward and upward, hinged aft, as every lid on the
 *   kind is.
 *
 * A rack and not a tube: nothing here has a muzzle and no face of it
 * points along the hull. No lamp on any of it (docs/models-plan.md §3.2
 * rule 4): the light of a charge is the charge's, above the hull. `cells`
 * is `[{ side, x, z }]`, `z` unsigned and the side signing it (port −z,
 * #642); a mirrored pair across the keel is refused.
 */
export function chargeCups(
  root,
  { cup: cupMat, floor: floorMat, lid: lidMat, node: nodeMat },
  opts
) {
  const {
    crown,
    cells,
    r = 2.8,
    wall = 0.5,
    proud = 2.4,
    sink = 1.2,
    sag = 0.6,
    throat = 0.9,
    swell = 0.5,
    depth = 1.3,
    floor = { squash: 0.22 },
    node = { r: 0.8, squash: 0.75 },
    lid = { t: 0.3, open: 1.35, length: 5.9, width: 5.3 },
    cut: rule = METRE,
  } = opts;
  noCount('cell', opts, 'facets');
  const count = { p: 0, s: 0 };
  const placed = cells.map(({ side, x, z }) => {
    const sgn = sideSign(`cell_${side}`, side);
    const i = count[side]++;
    const y = crown(x, sgn * z);
    if (!Number.isFinite(y))
      throw new Error(`cell_${side}${i}: no shell at x = ${x}, z = ${sgn * z}`);
    return { name: `cell_${side}${i}`, at: [x, y, sgn * z] };
  });
  refuseMirror('cell', placed, ({ at: [x, y, z] }) => `${x},${y},${Math.abs(z)}`);
  // The cup's foot is one ring for the rank and the shell is a dome, so the
  // foot is sunk by what the steepest station needs: the crown's drop from
  // each cell's centre to the downhill side of its foot, read round the
  // foot at `r - 0.3` on sixteen bearings, plus `sag` for the facet's
  // chord under the ideal crown — or `sink`, where that is the more. The
  // first run sank every cup 1.2 and the aftmost starboard cup, on the
  // steepest station, stood 0.16–0.35 m off its facet at its aft foot.
  const foot = r - 0.3;
  let drop = 0;
  placed.forEach(({ at: [x, y, z] }) => {
    for (let k = 0; k < 16; k++) {
      const a = (TAU * k) / 16;
      const yk = crown(x + foot * Math.cos(a), z + foot * Math.sin(a));
      if (Number.isFinite(yk)) drop = Math.max(drop, y - yk);
    }
  });
  const sunk = Math.max(sink, drop + sag);
  // Root to mouth, in over the lip, down the bore: `[h, r]` about the
  // vertical, the sides facing out, the lip up and the bore in.
  const inner = r - wall;
  const profile = [
    [-sunk, r - 0.3],
    [proud - throat, r + swell],
    [proud, r],
    [proud, inner],
    [proud - depth - 0.8, inner],
  ];
  const facets = rule.lathe(profile);
  const cupGeo = new THREE.LatheGeometry(
    profile.map(([h, rr]) => new THREE.Vector2(rr, h)),
    facets
  );
  // three's lathe leaves the normals of an open profile's last ring at
  // zero, which the exporter then normalises with a warning; the averaged
  // face normals are what its own are everywhere else on the cup.
  cupGeo.computeVertexNormals();
  const lensR = inner * 1.08;
  const lens = [lensR, lensR * floor.squash, lensR];
  const lensFacets = rule.orb(1, { scale: lens });
  const nodeS = [node.r, node.r * node.squash, node.r];
  const nodeFacets = rule.orb(1, { scale: nodeS });
  const { length: L, width: w, t, open } = lid;
  const leaf = plan(
    [
      [0, -0.3 * w],
      [0.25 * L, -0.5 * w],
      [0.65 * L, -0.46 * w],
      [L, -0.1 * w],
      [L, 0.1 * w],
      [0.65 * L, 0.46 * w],
      [0.25 * L, 0.5 * w],
      [0, 0.3 * w],
    ],
    t
  );
  placed.forEach(({ name, at: [x, y, z] }) => {
    const top = y + proud;
    add(root, `${name}_cup`, cupGeo, cupMat, [x, y, z]);
    add(
      root,
      `${name}_floor`,
      orb(...lensFacets),
      floorMat,
      [x, top - depth - lens[1] / 2, z],
      [0, 0, 0],
      lens
    );
    add(root, `${name}_node`, orb(...nodeFacets), nodeMat, [x - r, top - 0.2, z], [0, 0, 0], nodeS);
    // The leaf turns about the node: a roll of `open` about Z lifts its
    // forward edge, and its root stays on the hinge.
    add(root, `${name}_lid`, leaf, lidMat, [x - r + 0.2, top + 0.1, z], [0, 0, open]);
  });
  return sunk;
}

/**
 * Thorns off a shell's rim, `rim_thorn_${side}${i}` each: a tapered stem of
 * ridge (`taperedStem`) rooted `sink` inside the flank `rim(x, y, sgn)`
 * finds at `(x, y)`, leaving it canted `cant` outboard of vertical and
 * raked `rake` forward as the Directorate's rim spines leave theirs
 * (directorate.mjs `rimSpines`), and curling as it goes: each thorn's own
 * `curl` is `[forward, down]`, fractions of its length the tip is carried
 * off the straight line, so no two bend alike. `r` is `[root, tip]`. A
 * thorn lying out past the rim reads as a spike in plan, which is the
 * kind's tell on a hull whose back is a rack; a straight black spike is the
 * Directorate's and a stem that thins and bends is this navy's. `thorns`
 * is `[{ side, x, length, curl }]`, each at its own signed side (port −z,
 * #642); a mirrored pair is refused — "spines off the shield's rim at
 * different stations each side" (the Thurible block before #2027).
 */
export function rimThorns(root, ridge, opts) {
  const {
    rim,
    thorns,
    y = 1,
    r = [0.9, 0.12],
    sink = 0.8,
    cant = 1.05,
    rake = -0.25,
    steps = 10,
    cut: rule = METRE,
  } = opts;
  noCount('rim_thorn', opts, 'facets');
  const count = { p: 0, s: 0 };
  const placed = thorns.map(({ side, x, length, curl = [0, 0] }) => {
    const sgn = sideSign(`rim_thorn_${side}`, side);
    const i = count[side]++;
    const half = rim(x, y, sgn);
    if (half <= sink) throw new Error(`rim_thorn_${side}${i}: no shell to root in at x = ${x}`);
    const dir = [
      -Math.sin(rake),
      Math.cos(rake) * Math.cos(cant),
      sgn * Math.cos(rake) * Math.sin(cant),
    ];
    const rootAt = [x, y, sgn * half];
    const along = (f, [fwd, down] = [0, 0]) => [
      rootAt[0] + dir[0] * f * length + fwd * length,
      rootAt[1] + dir[1] * f * length - down * length,
      rootAt[2] + dir[2] * f * length,
    ];
    const through = [
      along(-sink / length),
      along(0.3),
      along(0.65, [curl[0] * 0.35, curl[1] * 0.35]),
      along(1, curl),
    ];
    return { name: `rim_thorn_${side}${i}`, through, x, length, curl };
  });
  refuseMirror('rim_thorn', placed, (t) => `${t.x}|${t.length}|${t.curl.join()}`);
  placed.forEach(({ name, through }) =>
    add(root, name, taperedStem(through, steps, r, rule.tube(r[0])), ridge)
  );
}

/** A tapered spar from `a` to `b` (`grownStem`, above), or a cone with its base at `a` and its point at `b`. */
function spar(root, name, mat, [rootR, tipR], a, b, rule) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    d.clone().normalize()
  );
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  const mid = A.clone().add(B).multiplyScalar(0.5).toArray();
  const n = rule.cyl(tipR, rootR, d.length());
  return add(root, name, cyl(tipR, rootR, d.length(), n), mat, mid, [e.x, e.y, e.z]);
}

/**
 * Walking limbs folded under a shell, grown: the Thurible's, where the
 * Directorate folds steel ranks under its plates (directorate.mjs `limbs`)
 * and this navy walked the Acolyte's out and planted them (`grownLimbs`,
 * until #2028 grew that hull a pair of pads).
 * Each limb is five parts, `limb_${side}${i}_hip`, `_femur`, `_knee`,
 * `_tibia`, `_claw`: a hip knuckle of `knuckle` ink rooted in the flank
 * `lobeFlank` finds at `hip.y`, its centre `hip.sink` inside the skin; a
 * femur stem of `stem` ink `femur.reach` outboard and `femur.drop` down to
 * a knee knuckle; a tibia folded back from the knee — `tibia.fold` forward,
 * `tibia.inboard` in and `tibia.drop` down — to the ankle; and a claw of
 * `claw` ink, a cone `claw.length` long carrying the tibia's line on to a
 * point. Folded, so nothing stands on; the tips hang under the rim where
 * the conn view sees them and the chart does not. No lamp: the block lights
 * the rims, and a limb is dark. `limbs` is `[{ side, x }]`, each at its own
 * signed z (port −z, #642), never through `bothSides`; a mirrored pair of
 * hips is refused — the Directorate's rank is "the one place the navy
 * allows a pair", and this navy allows none. Returns the joints for the
 * header's measure.
 */
export function foldedLimbs(root, { knuckle, stem, claw: clawMat }, opts) {
  const {
    lobes,
    hip = { y: -6, sink: 0.5, r: 1.1, squash: 0.85 },
    femur = { r: [0.8, 0.6], reach: 6, drop: 1 },
    knee = { r: 1.15, squash: 0.85 },
    tibia = { r: [0.65, 0.45], fold: 5.5, inboard: 1, drop: 1.2 },
    claw = { r: 0.5, length: 1.8 },
    limbs: list,
    cut: rule = METRE,
  } = opts;
  noCount('limb', opts, 'facets');
  const count = { p: 0, s: 0 };
  const joints = list.map(({ side, x }) => {
    const sgn = sideSign(`limb_${side}`, side);
    const i = count[side]++;
    const flank = lobeFlank(lobes, x, hip.y, sgn);
    if (flank <= hip.sink)
      throw new Error(`limb_${side}${i}: no lobe to root in at x = ${x}, y = ${hip.y}`);
    const hipAt = [x, hip.y, sgn * (flank - hip.sink)];
    const kneeAt = [x, hip.y - femur.drop, sgn * (flank - hip.sink + femur.reach)];
    const ankle = [kneeAt[0] + tibia.fold, kneeAt[1] - tibia.drop, kneeAt[2] - sgn * tibia.inboard];
    const run = Math.hypot(tibia.fold, tibia.drop, tibia.inboard);
    const tip = [
      ankle[0] + (tibia.fold / run) * claw.length,
      ankle[1] - (tibia.drop / run) * claw.length,
      ankle[2] - ((sgn * tibia.inboard) / run) * claw.length,
    ];
    return { side, i, hip: hipAt, knee: kneeAt, ankle, tip };
  });
  refuseMirror('limb', joints, ({ hip: [x, y, z] }) => `${x},${y},${Math.abs(z)}`);
  joints.forEach(({ side, i, hip: hipAt, knee: kneeAt, ankle, tip }) => {
    const name = `limb_${side}${i}`;
    const hipS = [hip.r, hip.r * hip.squash, hip.r];
    add(root, `${name}_hip`, orb(...rule.orb(1, { scale: hipS })), knuckle, hipAt, [0, 0, 0], hipS);
    spar(root, `${name}_femur`, stem, femur.r, hipAt, kneeAt, rule);
    const kneeS = [knee.r, knee.r * knee.squash, knee.r];
    add(
      root,
      `${name}_knee`,
      orb(...rule.orb(1, { scale: kneeS })),
      knuckle,
      kneeAt,
      [0, 0, 0],
      kneeS
    );
    spar(root, `${name}_tibia`, stem, tibia.r, kneeAt, ankle, rule);
    spar(root, `${name}_claw`, clawMat, [claw.r, 0], ankle, tip, rule);
  });
  return joints;
}

/**
 * The one small spine-gun, grown: `spine_gun_node`, a knuckle of `knuckle`
 * ink sunk in the shell at the breech, and `spine_gun`, a cone of `spike`
 * ink `length` long from it to the muzzle at `x + length`, horizontal — the
 * Chorister's spike with the joint it grew from, where the Directorate
 * bolts a barrel to a mount (directorate.mjs `spineGun`). Dark.
 */
export function spineGun(root, { knuckle, spike }, opts) {
  const { x, y, z, r = 0.6, length = 8, node = { r: 1.2, squash: 0.8 }, cut: rule = METRE } = opts;
  noCount('spine_gun', opts, 'facets');
  const nodeS = [node.r, node.r * node.squash, node.r];
  add(
    root,
    'spine_gun_node',
    orb(...rule.orb(1, { scale: nodeS })),
    knuckle,
    [x, y, z],
    [0, 0, 0],
    nodeS
  );
  spar(root, 'spine_gun', spike, [r, 0], [x, y, z], [x + length, y, z], rule);
}

/**
 * Photophore buds along a shell's rim, `${name}_${side}${j}` each: a rank a
 * side, `ranks.s` and `ranks.p` as `{ from, pitch, count }` — its first bud
 * at station `from` and the rest `pitch` metres aft of it — every bud a
 * squashed orb of `light`, `r` across its half-beam and `squash` of that
 * tall, seated on the shell where it is: `at` of the rim's half-beam there
 * (`rim(x, 0, sgn)`), dropped from the crown `crown(x, z)` finds onto the
 * facet of the parts `on` names under that station (kit.mjs `seat`,
 * `drop`), `sink` into it and tilted with it. The Directorate lays flat
 * squares along its rim (directorate.mjs `rimPhotophores`); this navy's
 * lamp is a bud at a node (the Sower's `bud`, the Acolyte's knees). The two
 * ranks carry their own `from`, `pitch` and `count`, and a mirrored pair is
 * refused: regimented, and never symmetric.
 */
export function rimBuds(root, light, opts) {
  const { rim, crown, ranks, on, name = 'bud_rim', at = 0.84, r = 0.8, squash = 0.55 } = opts;
  const { sink = 0.2, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const spots = [];
  for (const side of ['s', 'p']) {
    const rank = ranks[side];
    if (!rank) continue;
    const sgn = sideSign(name, side);
    for (let j = 0; j < rank.count; j++) {
      const x = rank.from - rank.pitch * j;
      const half = rim(x, 0, sgn);
      if (half <= 0) throw new Error(`${name}_${side}${j}: no shell at x = ${x}`);
      const z = sgn * at * half;
      const y = crown(x, z);
      if (!Number.isFinite(y))
        throw new Error(`${name}_${side}${j}: no crown at x = ${x}, z = ${z}`);
      spots.push({ name: `${name}_${side}${j}`, seed: [x, y + 1, z] });
    }
  }
  refuseMirror(name, spots, ({ seed: [x, , z] }) => `${x},${Math.abs(z)}`);
  const scale = [r, r * squash, r];
  const facets = rule.orb(1, { scale });
  spots.forEach(({ name: n, seed }) => {
    const rest = seat(root, on, seed, { stand: r * squash, sink, drop: true });
    add(root, n, orb(...facets), light, rest.at, rest.rot, scale);
  });
}

/* --------------------------------------------------------------------------
 * The Lure (#1441, on the Chorister's rule): the song as the Commune fields
 * it — the Directorate's plan as #786 drew it (hulls/lure.mjs before #2027)
 * said in grown things. What it adds is what a hull that *sings* needs and
 * no Commune hull before it had:
 * a fan of leaf paddles spread astern on spars, a file of teeth grown down a
 * tail's back as one ridge, a jointed stem raised over the back with a claw
 * for a pick, and thorns on a back rather than off a rim. Every builder
 * seats its parts by the lobes the hull drew (`lobeCrown`, kit.mjs `seat`),
 * as the Thurible's do; X-long in the kit's frame, yawing nothing but the
 * fan's own frames; every pair a builder would refuse is refused, and the one
 * pair the kind licenses — the fan's — is composed a plate at a time.
 * hulls/lure-pelagia.mjs is the consumer.
 * ------------------------------------------------------------------------ */

/**
 * A leaf paddle in its own frame — root at the origin, length along −x,
 * `[x, out]` corners with `out` toward the plate's outboard side — and the
 * half-width rule it was drawn by: rising from `root` to `tip` at `shoulder`
 * of the length on a quarter sine, falling from there on a quarter ellipse
 * to a flat end `flat` of `tip` wide, the outboard margin `bias` fuller than
 * the inboard. A leaf is widest past its middle and never the same width
 * both sides of its midrib, which is how a paddle here differs from the
 * Directorate's squared chitin plate (directorate.mjs `paddle`). The end is
 * flat so the kit's `plan` bevel lands the paddle's aftmost face exactly a
 * bevel past `length` — three offsets an edge by the bevel and a corner by
 * more — which is how a telson drawn to the stern lands the hull's length to
 * the millimetre.
 */
function leafPaddle({ length, root, tip, shoulder = 0.62, flat = 0.3, bias = 0 }) {
  const width = (t) =>
    t <= shoulder
      ? root + (tip - root) * Math.sin((Math.PI / 2) * (t / shoulder))
      : tip * Math.sqrt(1 - ((t - shoulder) / (1 - shoulder)) ** 2 * (1 - flat * flat));
  const stations = [0, 0.15, 0.3, 0.45, shoulder, 0.76, 0.88, 0.95, 1];
  const inboard = stations.map((t) => [-t * length, -width(t) * (1 - bias)]);
  const outboard = stations.map((t) => [-t * length, width(t) * (1 + bias)]).reverse();
  return { outline: [...inboard, ...outboard], width };
}

/**
 * The sounding fan, grown: five leaf paddles opened wide astern, two a side
 * about a telson, each a frame of its own (`telson`, `fan_${side}${i}`, i = 0
 * the inner pair and 1 the outer) placed at the fan's root `at` — `dx` along
 * the hull and `y` up from it, the pairs `dz` off the keel at their own
 * signed z, port negative (#642), yawed `spread` radians out on their own
 * side and rolled `roll` about their own spar so the outboard margin dips —
 * holding three parts: `_blade`, the kit's `plan` of `leafPaddle` in `blade`
 * ink (membrane: the Chorister's fins, the Drifter's fluke, the
 * Glider's wing — every paddle this navy swims with), `t` thick and bevelled
 * `bevel` because a leaf has a soft margin; `_spar`, a tapered stem of `spar`
 * ink down the paddle's midline from `spar.sink` inside the body to
 * `spar.reach` of the length, the ridge the leaf grew along, standing
 * through both faces; and `_vein`, a tube of `vein` ink on the top face from
 * `vein.from` to `vein.to` of the length, leaving the midline over the spar
 * and drifting to `curl` of the local half-width by the tip — the paddle's
 * light, which is the singing band's: a hull passes the vein family's unlit
 * finish (`ink.bioVeinUnlit`) and never a lamp (docs/models-plan.md §3.2
 * rule 2), as the Directorate clads its ribs.
 *
 * The pairs match in plan, and match on purpose: "two a side about a telson"
 * is the kind's own count and an instrument is tuned symmetric
 * (hulls/lure.mjs before #2027), the one pair that Lure licensed beside its
 * folded limbs, so this builder refuses no mirror — the only one in the
 * module that does not — and the navy's asymmetry rides on each plate's own
 * `roll` and `curl` (`s` and `p` on a pair), on the leaf's `bias` and on the
 * telson, which leans its fuller margin to one side. Composed as §3.6 asks
 * all the same: each plate at its own signed z and yaw, never through
 * `bothSides`. Nothing on the fan points and nothing on it fires.
 */
export function soundingFan(root, { blade: bladeMat, spar: sparMat, vein: veinMat }, opts) {
  const {
    at: [ax, ay] = [0, 0],
    t = 0.4,
    bevel = 0.2,
    spar: sp = { r: [0.55, 0.12], sink: 1.0, reach: 0.88 },
    vein: vn = { r: 0.16, from: 0.08, to: 0.9, sink: 0.05, steps: 12, knots: 6 },
    telson: tl,
    pairs,
    cut: rule = METRE,
  } = opts;
  noCount('fan', opts, 'facets');
  const top = t / 2 + bevel;
  const leaf = (frame, name, shape, sgn, { curl = 0.4 } = {}) => {
    const { outline, width } = leafPaddle(shape);
    add(
      frame,
      `${name}_blade`,
      plan(
        outline.map(([x, out]) => [x, sgn * out]),
        t,
        bevel
      ),
      bladeMat
    );
    spar(
      frame,
      `${name}_spar`,
      sparMat,
      sp.r,
      [sp.sink, 0, 0],
      [-sp.reach * shape.length, 0, 0],
      rule
    );
    const through = [];
    for (let k = 0; k < vn.knots; k++) {
      const u = vn.from + ((vn.to - vn.from) * k) / (vn.knots - 1);
      const drift = Math.sin((Math.PI / 2) * u);
      through.push([
        -u * shape.length,
        top - vn.sink,
        sgn * curl * width(u) * (1 + (shape.bias ?? 0)) * drift,
      ]);
    }
    sweptVein(frame, veinMat, {
      name: `${name}_vein`,
      through,
      steps: vn.steps,
      r: vn.r,
      cut: rule,
    });
  };
  const telson = group(root, 'telson', {
    at: [ax + (tl.dx ?? 0), ay + (tl.y ?? 0), 0],
    rot: [tl.roll ?? 0, 0, 0],
  });
  leaf(telson, 'telson', tl, 1, tl);
  pairs.forEach((p, i) => {
    // A yaw of +a about Y carries the plate's own −x onto (−cos a, +sin a):
    // aft and to starboard; the port plate takes −a. YXZ, so the roll is
    // about the plate's own spar after the yaw, and `sgn` on it dips the
    // outboard margin on either side.
    for (const side of ['s', 'p']) {
      const sgn = sideSign(`fan_${side}`, side);
      const own = p[side] ?? {};
      const name = `fan_${side}${i}`;
      const f = group(root, name, {
        at: [ax + (p.dx ?? 0), ay + (p.y ?? 0), sgn * p.dz],
        rot: [sgn * (own.roll ?? 0), sgn * p.spread, 0, 'YXZ'],
      });
      leaf(f, name, p, sgn, own);
    }
  });
}

/**
 * The file, grown: one part, `file_ridge`, down a tail's back at `z` from
 * station `from` aft to `to` — `teeth` thorns of `ridge`, cones `r` across
 * and `tooth` tall, each seated on the facet the parts `on` name under its
 * station (kit.mjs `seat`, `drop`), sunk `sink` into it and leaning `rake`
 * radians aft of the facet's normal as the navy's thorns lean, and under
 * them a bead `bead.r` across swept through the same stations `bead.sink`
 * into the skin, so the row reads as a ridge of teeth from above and not
 * twelve dots. One buffer (`mergeGeometries`, as directorate.mjs `limbRun`
 * runs a limb): a file is one organ, and the kind's own is one fin
 * (directorate.mjs `fileRidge`). Where that fin rides over the joints on a
 * straight crest, this row follows the lobes down — each tooth stands on
 * whatever is under it, a lobe or its ring — because a grown thing follows
 * the body it grew on. Returns each tooth's point, for the pick to aim at.
 */
export function fileRidge(root, ridge, opts) {
  const {
    on,
    z,
    from,
    to,
    teeth,
    r = 0.35,
    tooth = 0.9,
    rake = 0.35,
    sink = 0.3,
    bead = { r: 0.3, sink: 0.12 },
    steps = 24,
    cut: rule = METRE,
  } = opts;
  noCount('file_ridge', opts, 'facets');
  const pitch = (from - to) / (teeth - 1);
  const pieces = [];
  const tips = [];
  const beadThrough = [];
  const aft = new THREE.Vector3(-1, 0, 0);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < teeth; i++) {
    const x = from - i * pitch;
    const rest = seat(root, on, [x, 0, z], { drop: true });
    const P = new THREE.Vector3(...rest.at);
    const N = new THREE.Vector3(...rest.normal);
    const a = aft.clone().addScaledVector(N, -aft.dot(N)).normalize();
    const axis = N.clone()
      .multiplyScalar(Math.cos(rake))
      .addScaledVector(a, Math.sin(rake))
      .normalize();
    const g = cyl(0, r, tooth, rule.cyl(0, r, tooth));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, axis));
    g.translate(
      ...P.clone()
        .addScaledVector(axis, tooth / 2 - sink)
        .toArray()
    );
    pieces.push(g);
    tips.push(
      P.clone()
        .addScaledVector(axis, tooth - sink)
        .toArray()
    );
    beadThrough.push(P.clone().addScaledVector(N, bead ? bead.r - bead.sink : 0));
  }
  if (bead) {
    const curve = new THREE.CatmullRomCurve3(beadThrough, false, 'centripetal');
    pieces.push(new THREE.TubeGeometry(curve, steps, bead.r, rule.tube(bead.r), false));
  }
  add(root, 'file_ridge', mergeGeometries(pieces), ridge);
  return tips;
}

/**
 * The plectrum stem, grown: one jointed stem raised over the back —
 * `${name}_hip`, `_femur`, `_knee`, `_tibia`, `_wrist`, and the claw itself,
 * `${name}` — knuckle, stem, knuckle, stem, knuckle, claw, where the
 * Directorate articulates steel bones between black orbs and ends in a
 * pressed pick (directorate.mjs `plectrumLimb`). The joints are given —
 * `hip` in the flank, `knee` above the shell, `wrist` over the file, the
 * claw's `tip` just clear of its teeth — and the stems are `spar`s between
 * them in `[root, tip]` radius, the knuckles squashed orbs of `knuckle` ink
 * at `joints`' radii, and the claw a cone of `claw` ink `claw.r` at the
 * wrist drawn to a point at the tip: `foldedLimbs`' idiom stood up. The one
 * limb on the hull that is raised, and raised is the state it is built in
 * (docs/models-plan.md §3.5).
 */
export function plectrumStem(root, { knuckle, stem, claw: clawMat }, opts) {
  const {
    hip,
    knee,
    wrist,
    tip,
    joints = { hip: 1.3, knee: 1.15, wrist: 0.85 },
    femur = [1.0, 0.8],
    tibia = [0.8, 0.6],
    claw = { r: 0.75 },
    squash = 0.85,
    name = 'plectrum',
    cut: rule = METRE,
  } = opts;
  noCount(name, opts, 'facets');
  const joint = (n, at, r) => {
    const s = [r, r * squash, r];
    add(root, `${name}_${n}`, orb(...rule.orb(1, { scale: s })), knuckle, at, [0, 0, 0], s);
  };
  joint('hip', hip, joints.hip);
  spar(root, `${name}_femur`, stem, femur, hip, knee, rule);
  joint('knee', knee, joints.knee);
  spar(root, `${name}_tibia`, stem, tibia, knee, wrist, rule);
  joint('wrist', wrist, joints.wrist);
  spar(root, name, clawMat, [claw.r, 0], wrist, tip, rule);
}

/**
 * Thorns on a back, `back_thorn_${i}` each: `rimThorns`' tapered stem
 * (`taperedStem`) rooted `sink` inside the crown `crown(x, z)` finds at its
 * station, standing up from it raked `rake` forward (negative is forward,
 * as `rimThorns` and the Directorate's `dorsalSpines` take it) and curling
 * as it goes — each thorn's `curl` is `[forward, outboard]`, fractions of
 * its length the tip is carried off the straight line, outboard being the
 * side of the keel its `z` names. The navy's tell on a back the Thurible's
 * rack left bare: a thorn that thins and bends where the Directorate's spine
 * is straight and black. `thorns` is `[{ x, z, length, curl }]`, each at its
 * own signed z (port −z, #642); a mirrored pair is refused.
 */
export function backThorns(root, ridge, opts) {
  const {
    crown,
    thorns,
    r = [0.75, 0.1],
    sink = 0.8,
    rake = -0.3,
    steps = 10,
    cut: rule = METRE,
  } = opts;
  noCount('back_thorn', opts, 'facets');
  const placed = thorns.map(({ x, z, length, curl = [0, 0] }, i) => {
    const y = crown(x, z);
    if (!Number.isFinite(y)) throw new Error(`back_thorn_${i}: no shell at x = ${x}, z = ${z}`);
    const out = Math.sign(z) || 1;
    const dir = [-Math.sin(rake), Math.cos(rake), 0];
    const along = (f, [fwd, side] = [0, 0]) => [
      x + dir[0] * f * length + fwd * length,
      y + dir[1] * f * length,
      z + out * side * length,
    ];
    const through = [
      along(-sink / length),
      along(0.3),
      along(0.65, [curl[0] * 0.35, curl[1] * 0.35]),
      along(1, curl),
    ];
    return { through, x, z, length, curl };
  });
  refuseMirror('back_thorn', placed, (t) => `${t.x}|${Math.abs(t.z)}|${t.length}|${t.curl.join()}`);
  placed.forEach(({ through }, i) =>
    add(root, `back_thorn_${i}`, taperedStem(through, steps, r, rule.tube(r[0])), ridge)
  );
}

/* --------------------------------------------------------------------------
 * The silhouette law's vocabulary (#2028, off #2023): one smooth body, a
 * leaf on a stalk, a pad on a petiole, a fluke lying flat, growth layers
 * inside an outline, a tail whip, and a mast standing on the back.
 *
 * docs/factions.md "The Commune: one smooth body, and what trails from it"
 * is the brief, and tools/hull-models/plans.mjs the measure. The Light
 * Scout, the Corvette and the Cruiser were the first three hulls rebuilt
 * to it (hulls/light-scout-pelagia.mjs, corvette-pelagia.mjs,
 * cruiser-pelagia.mjs), and the Drifter, the Verger, the Spinner and the
 * Glider the next four (hulls/drifter.mjs, verger-pelagia.mjs,
 * spinner.mjs, glider.mjs), and the Harvester, the Abyssal Submersible
 * and the Bower the three after (hulls/harvester-pelagia.mjs,
 * abyssal-submersible-pelagia.mjs, bower.mjs), with the Sower, a leaf
 * already, given its accent (hulls/sower.mjs, `fins` `grown`), and the
 * Chorister and the Acolyte the two after those
 * (hulls/chorister-pelagia.mjs, acolyte-pelagia.mjs). X-long in the kit's frame, metres, yawing nothing: nothing here
 * answers to a binary. Three things the measure asks of a part built here,
 * which a number passed in can break with nothing looking wrong:
 *
 * - **A stalk is thinner than 3 % of the hull's length**, bevel included.
 *   The measure strips parts that thin before it reads the body's beam
 *   (plans.mjs `bodyOf`), so a fin on a stalk is no part of the body, and a
 *   fin rooted thick aft of the widest station is a second bulge with a
 *   waist ahead of it.
 * - **A part drawn in plan is laid unturned or turned about the keel's own
 *   axis alone.** The bake and `metreTrue` measure a model by each part's
 *   box through its node (kit.mjs `metreTrue`), and a blade yawed on its
 *   node overhangs its own vertices; a roll about x leaves a part's length
 *   its own.
 * - **A plate's bevel stands proud of its outline** (kit.mjs `plate`), and
 *   at a pointed tip by more than the bevel, the miter of two edges that
 *   meet sharply. `leafFin`, `padLeaf` and `tailFluke` cut the plate and
 *   then fit it: the station a caller names for a tip or a stern is where
 *   the part's own box ends, so a hull drawn to its length is that long.
 * ------------------------------------------------------------------------ */

/**
 * A body's `[x, r]` stations faired through a few `knots`, stern first:
 * `per` stations to each span between two knots, on a monotone cubic
 * (Fritsch and Carlson's), so the profile passes through every knot and
 * never swells or pinches between two — a waist nobody drew is the one
 * thing a Commune outline must not carry (docs/factions.md, the Commune's
 * first rule). The result is what `podBody` takes as `profile`, and what
 * `radiusAt` reads.
 */
export function fairedProfile(knots, per = 4) {
  const n = knots.length;
  const h = [];
  const d = [];
  for (let i = 0; i + 1 < n; i++) {
    h.push(knots[i + 1][0] - knots[i][0]);
    if (h[i] <= 0) throw new Error('fairedProfile: knots run stern first, x rising');
    d.push((knots[i + 1][1] - knots[i][1]) / h[i]);
  }
  const m = knots.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    if (d[i - 1] * d[i] <= 0) return 0;
    // The harmonic mean, weighted by the spans: the monotone slope.
    const w1 = 2 * h[i] + h[i - 1];
    const w2 = h[i] + 2 * h[i - 1];
    return (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  });
  const out = [];
  for (let i = 0; i + 1 < n; i++)
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const [t2, t3] = [t * t, t * t * t];
      out.push([
        knots[i][0] + t * h[i],
        (2 * t3 - 3 * t2 + 1) * knots[i][1] +
          (t3 - 2 * t2 + t) * h[i] * m[i] +
          (-2 * t3 + 3 * t2) * knots[i + 1][1] +
          (t3 - t2) * h[i] * m[i + 1],
      ]);
    }
  out.push([...knots[n - 1]]);
  return out;
}

/** A profile's radius at `x`, between its stations: where a ring, a fin's root or a mark sits. */
export function radiusAt(profile, x) {
  if (x <= profile[0][0]) return profile[0][1];
  for (let i = 1; i < profile.length; i++) {
    const [x0, r0] = profile[i - 1];
    const [x1, r1] = profile[i];
    if (x <= x1) return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0);
  }
  return profile[profile.length - 1][1];
}

/**
 * A leaf's outline on a stalk, in its root's own frame: `[dx, dz]` points
 * round the margin from the root's forward corner, out along the leading
 * edge to the tip and back along the trailing edge. The midline is a
 * quadratic curve from the root to `tip`, bowed `sweep` of its chord toward
 * the leading side, so a leaf leaves the flank square and turns aft as it
 * goes. Along it the blade is `stalk.width` across for the first
 * `stalk.length` of the span, then swells to `width` at `at` of what is
 * left and draws in to a point at the tip. `side` is +1 for a leaf whose
 * leading side is toward +x when it runs out to +z (a starboard fin
 * trailing aft) and −1 for its mirror. Returns `{ outline, mid, lead }`:
 * `mid(t)` is the midline and `lead(t, inset)` a point `inset` inside the
 * leading margin, each at `t` of the span.
 *
 * `drawn` is `{ from, by }`, a drip tip: the leaf is drawn out `by` metres
 * along the way its midline is running where it ends, every point past
 * `from` of the leaf's run that way carried on by the square of how far
 * past it stands. So the leaf inboard of `from` is the undrawn leaf point
 * for point, the margin has no corner where the draw starts, and the tip
 * itself goes the whole `by`. `tip` stays the undrawn leaf's, and the drawn
 * one comes back as `tip` beside the rest; `mid` and `lead` are drawn with
 * the margin.
 */
export function stalkedLeaf(opts) {
  const { tip, width, at = 0.5, sweep = 0.14, stalk, side = 1, segments = 12, drawn } = opts;
  const [tx, tz] = tip;
  const chord = Math.hypot(tx, tz);
  // The leading side: the chord's normal on the bow's side of it.
  const [nx, nz] = [(side * tz) / chord, (-side * tx) / chord];
  const cx = tx / 2 + nx * sweep * chord;
  const cz = tz / 2 + nz * sweep * chord;
  // The midline's heading at the tip, and the draw along it.
  const run = Math.hypot(tx - cx, tz - cz);
  const [hx, hz] = [(tx - cx) / run, (tz - cz) / run];
  const far = tx * hx + tz * hz;
  const draw = ([px, pz]) => {
    if (!drawn) return [px, pz];
    const past = ((px * hx + pz * hz) / far - drawn.from) / (1 - drawn.from);
    if (past <= 0) return [px, pz];
    return [px + hx * drawn.by * past * past, pz + hz * drawn.by * past * past];
  };
  const k = Math.log(0.5) / Math.log(at);
  const half = (t) => {
    if (t <= stalk.length) return stalk.width / 2;
    const u = (t - stalk.length) / (1 - stalk.length);
    return (stalk.width / 2) * (1 - u) ** 2 + (width / 2) * Math.sin(Math.PI * u ** k) ** 0.85;
  };
  const lead = [];
  const trail = [];
  for (let i = 0; i <= segments; i++) {
    // Stations crowd toward the tip, where the margin turns fastest.
    const t = 1 - (1 - i / segments) ** 1.25;
    const a = 1 - t;
    const px = 2 * a * t * cx + t * t * tx;
    const pz = 2 * a * t * cz + t * t * tz;
    let gx = 2 * a * cx + 2 * t * (tx - cx);
    let gz = 2 * a * cz + 2 * t * (tz - cz);
    const g = Math.hypot(gx, gz);
    [gx, gz] = [gx / g, gz / g];
    const w = half(t);
    lead.push(draw([px + side * gz * w, pz - side * gx * w]));
    if (i < segments) trail.push(draw([px - side * gz * w, pz + side * gx * w]));
  }
  const bare = (t) => {
    const a = 1 - t;
    return [2 * a * t * cx + t * t * tx, 2 * a * t * cz + t * t * tz];
  };
  return {
    outline: [...lead, ...trail.reverse()],
    mid: (t) => draw(bare(t)),
    tip: draw([tx, tz]),
    // On the midline where the blade is narrower than twice `inset`: the
    // stalk, and the last of the tip.
    lead: (t, inset = 0) => {
      const a = 1 - t;
      const [gx, gz] = [2 * a * cx + 2 * t * (tx - cx), 2 * a * cz + 2 * t * (tz - cz)];
      const g = Math.hypot(gx, gz);
      const w = Math.max(0, half(t) - inset);
      const [px, pz] = bare(t);
      return draw([px + (side * gz * w) / g, pz - (side * gx * w) / g]);
    },
  };
}

/**
 * A leaf fin on a narrow stalk — "a few large fins or leaves trailing aft
 * with open water between them and the body" (the Pelagia FACTION block):
 * one `stalkedLeaf` blade laid flat from `root`, a station just inside the
 * skin, out and aft to `tip`, `[x, z]` in the hull's frame, `t` between its
 * faces and bevelled `bevel` like every soft-edged plate in the navy. The
 * side is the sign of `tip`'s z less the root's, so a fin is placed one
 * flank at a time and a pair is two calls: "paired fins at one station,
 * one of the pair the larger" is the caller's to keep, and the larger is
 * its hull's accent. `dip` rolls the blade about the keel's axis at its
 * root, tip down, as a pectoral hangs.
 *
 * `width` and `stalk.width` are the blade as the chart reads it, the
 * bevel taken off the outline first, and so what the measure strips; the
 * tip's station along the keel is the part's own end, to the millimetre,
 * and its beam within a bevel (the section's header).
 *
 * `midrib` is the leaf's own vein: a tube of `r` along the midline from
 * the root to `to` of the span, riding the top face `sink` under its
 * crest, in the ridge finish — what makes the blade read as a leaf rather
 * than a wing in the conn view, and a line of the darker value down a
 * paler membrane from above.
 *
 * A wing carries two things a fin does not — the Glider's block, "growth
 * rings across its blade and a stiffening vein along its leading edge":
 *
 * - `vein` is that vein, in the `vein` finish a caller hands in: a tube of
 *   `r` swept `inset` inside the leading margin from `from` of the span to
 *   `to` (`stalkedLeaf` `lead`), riding the top face `sink` under its
 *   crest. Over the stalk, narrower than twice the inset, it runs down the
 *   midline. Its last station dives under the face, so the tube ends
 *   inside the blade as its root ends inside the body, and no end shows.
 * - `rings` are `[{ at, halfWidth, proud, inset }]`, each a ridge lathed
 *   round the keel's own axis (`ridgeRing`) at `at` of the blade's run
 *   along the keel, so a ring lies square to the keel as a body's do. It
 *   wraps the chord the blade has at that station less `inset` at either
 *   edge and is pressed flat, so its crest stands `proud` of the top face
 *   at mid-chord and its two ends dive into the blade inside the margin:
 *   a rib across the blade, and nothing in the outline. Unyawed, so its
 *   box is its own (the section's header).
 *
 * `drawn` is `stalkedLeaf`'s, a tip drawn out: `tip` stays the undrawn
 * leaf's, the plate is fitted to the tip the draw leaves, and a ring's
 * `at` stays a share of the undrawn run, so a drawn fin and its undrawn
 * partner carry their rings at the same stations (`finPair` says which
 * hull's mirror to re-measure after a change here).
 *
 * `<name>`, then `<name>_rib`, `<name>_ring_<i>` and `<name>_vein`.
 */
export function leafFin(root, { membrane, ridge, vein: veinMat }, opts) {
  const {
    name,
    root: [x0, y0, z0],
    tip: [tx, tz],
    width,
    at = 0.5,
    sweep = 0.14,
    stalk,
    t = 0.4,
    bevel = 0.15,
    dip = 0,
    midrib,
    vein,
    rings = [],
    segments = 12,
    drawn,
    cut: rule = METRE,
  } = opts;
  noCount(name, opts, 'facets');
  const [dx, dz] = [tx - x0, tz - z0];
  if (!dz) throw new Error(`${name}: a leaf that runs along the keel has no flank`);
  if (stalk.width - 2 * bevel <= 0) throw new Error(`${name}: a stalk thinner than its bevel`);
  const sgn = Math.sign(dz);
  const leaf = stalkedLeaf({
    tip: [dx, dz],
    width: width - 2 * bevel,
    at,
    sweep,
    stalk: { width: stalk.width - 2 * bevel, length: stalk.length },
    side: sgn,
    segments,
    drawn,
  });
  // Fitted (the section's header): the plate's box ends on the tip's own
  // station along whichever way the leaf mostly runs. A drawn leaf's tip is
  // where the draw left it.
  const blade = plan(leaf.outline, t, bevel);
  blade.computeBoundingBox();
  const { min, max } = blade.boundingBox;
  const along = Math.abs(dx) >= Math.abs(dz);
  const far = along ? (dx < 0 ? min.x : max.x) : dz < 0 ? min.z : max.z;
  const fit = leaf.tip[along ? 0 : 1] / far;
  blade.scale(fit, 1, fit);
  const rot = [sgn * dip, 0, 0];
  add(root, name, blade, membrane, [x0, y0, z0], rot);
  if (midrib) {
    const { r = 0.25, to = 0.86, sink = 0.08, steps = 10 } = midrib;
    noCount(`${name}_rib`, midrib, 'facets');
    const top = t / 2 + bevel - sink;
    const through = [];
    for (let i = 0; i <= 5; i++) {
      const [px, pz] = leaf.mid((to * i) / 5);
      through.push(new THREE.Vector3(px * fit, top, pz * fit));
    }
    const curve = new THREE.CatmullRomCurve3(through);
    add(
      root,
      `${name}_rib`,
      new THREE.TubeGeometry(curve, steps, r, rule.tube(r), false),
      ridge,
      [x0, y0, z0],
      rot
    );
  }
  const top = t / 2 + bevel;
  // An extrusion carries no index: three corners a triangle.
  const face = blade.getAttribute('position');
  const corner = (k) => [face.getX(k), face.getY(k), face.getZ(k)];
  rings.forEach(({ at: share, halfWidth = 0.6, proud = 0.3, inset = 0.35 }, i) => {
    noCount(`${name}_ring_${i}`, rings[i], 'facets');
    // The chord at the station, off the plate as fitted: where the edges of
    // its top face cross it.
    const u = share * dx;
    let [lo, hi] = [Infinity, -Infinity];
    for (let k = 0; k + 2 < face.count; k += 3)
      for (const [a, b] of [
        [corner(k), corner(k + 1)],
        [corner(k + 1), corner(k + 2)],
        [corner(k + 2), corner(k)],
      ]) {
        if (Math.min(a[1], b[1]) < top - 1e-6 || (a[0] - u) * (b[0] - u) > 0 || a[0] === b[0])
          continue;
        const z = a[2] + ((b[2] - a[2]) * (u - a[0])) / (b[0] - a[0]);
        lo = Math.min(lo, z);
        hi = Math.max(hi, z);
      }
    const crown = (hi - lo) / 2 - inset;
    if (!(crown > 0)) throw new Error(`${name}_ring_${i}: no chord at ${share} of the blade`);
    const pressed = [1, (top + proud) / crown, 1];
    // The blade's own node, with the ring's centre carried through its dip.
    const mz = (lo + hi) / 2;
    const [sd, cd] = [Math.sin(rot[0]), Math.cos(rot[0])];
    add(
      root,
      `${name}_ring_${i}`,
      ruledRidge(
        rule,
        { crown, shoulder: (crown * (top - 0.1)) / (top + proud), halfWidth },
        { scale: pressed }
      ),
      ridge,
      [x0 + u, y0 - mz * sd, z0 + mz * cd],
      rot,
      pressed
    );
  });
  if (vein) {
    const { r = 0.14, inset = 0.35, sink = 0.05, from = 0, to = 0.96, steps = 36 } = vein;
    noCount(`${name}_vein`, vein, 'facets');
    const through = [];
    for (let i = 0; i <= 12; i++) {
      const [px, pz] = leaf.lead(from + ((to - from) * i) / 12, inset);
      through.push(new THREE.Vector3(px * fit, i < 12 ? top - sink : top - r - 0.06, pz * fit));
    }
    const curve = new THREE.CatmullRomCurve3(through, false, 'centripetal');
    add(
      root,
      `${name}_vein`,
      new THREE.TubeGeometry(curve, steps, r, rule.tube(r), false),
      veinMat,
      [x0, y0, z0],
      rot
    );
  }
}

/**
 * A pair of leaf fins — "symmetric as a fish is, accented by growth: paired
 * fins sit at one station, one a side, and one of the pair is the larger"
 * (docs/factions.md, the Commune's fourth rule). `larger` is the side that
 * is, `s` or `p`, drawn by `leafFin` from `root`, `[x, y, |z|]`, to `tip`,
 * `[x, |z|]`, at `width`, each beam given as a distance off the keel; the
 * other is the same leaf from the same station across the keel, drawn to
 * `ratio` of it about its own root, stalk and midrib alike. So the smaller
 * fin's plan lies wholly inside the larger's mirrored across the keel, and
 * the pair costs the mirror band the larger's margin and nothing else:
 * drawn to 0.9, the Light Scout's pair reads 0.88, the Corvette's 0.94 and
 * the Cruiser's 0.95 on `plans.mjs`.
 * The larger fin is the accent its hull's header names. A wing's `rings`
 * and `vein` are drawn to `ratio` with it.
 *
 * `drawn`, `{ from, by }`, is the other way to make one the larger: both
 * fins are the one leaf at one size, and the larger's tip is drawn out
 * `by` metres from `from` of its run (`stalkedLeaf` `drawn`), its vein
 * with it. `tip` is then the undrawn leaf's, the smaller fin's own, and a
 * ratio is refused. A scaled pair differs a little round its whole
 * margin, which costs the mirror band everywhere and shows nowhere when
 * most of a plan is fin; a drawn pair is one outline to `from` and
 * differs only in the tip, where it can be pointed at. The Glider's wings
 * read 0.87 scaled to 0.92 and 0.90 with 6 m of tip drawn from 0.7
 * (hulls/glider.mjs), and the Chorister's fins 0.93 with the same draw
 * (hulls/chorister-pelagia.mjs).
 *
 * WHAT TO RE-MEASURE after a change to this, to `leafFin` or to
 * `stalkedLeaf`: the mirror of all nine hulls that draw a leaf, on
 * `node tools/hull-models/plans.mjs` after a bake. The band's floor is
 * 0.85. As #2028 left them on 4 December 2026 the nearest to it is the
 * Light Scout at 0.881, 0.031 clear, then the Glider at 0.905, the
 * Spinner at 0.909, the Verger at 0.915, the Chorister at 0.926, the
 * Corvette at 0.939, the Drifter at 0.943, the Cruiser at 0.955 and the
 * Abyssal Submersible at 0.974. The Acolyte's pads are `padPair`'s and
 * read 0.952.
 * `<name>_s`, `<name>_s_rib`, `<name>_p`, `<name>_p_rib`.
 */
export function finPair(root, mats, opts) {
  const { name, larger = 's', root: at, tip, width, stalk, midrib, drawn, ...more } = opts;
  const { ratio = drawn ? 1 : 0.9, ...rest } = more;
  const { rings, vein } = rest;
  if (drawn ? ratio !== 1 || !(drawn.by > 0) : !(ratio > 0 && ratio < 1))
    throw new Error(`${name}: one of a pair is the larger`);
  const [x0, y0, z0] = at;
  bothSides((side, sgn) => {
    const k = side === larger ? 1 : ratio;
    leafFin(root, mats, {
      ...rest,
      drawn: side === larger ? drawn : undefined,
      name: `${name}_${side}`,
      root: [x0, y0, sgn * z0],
      tip: [x0 + k * (tip[0] - x0), sgn * (z0 + k * (tip[1] - z0))],
      width: k * width,
      stalk: { width: k * stalk.width, length: stalk.length },
      midrib: midrib && { ...midrib, r: k * (midrib.r ?? 0.25) },
      rings:
        rings &&
        rings.map((g) => ({
          ...g,
          halfWidth: k * (g.halfWidth ?? 0.6),
          proud: k * (g.proud ?? 0.3),
          inset: k * (g.inset ?? 0.35),
        })),
      vein: vein && { ...vein, r: k * (vein.r ?? 0.14), inset: k * (vein.inset ?? 0.35) },
    });
  });
}

/**
 * A pad's outline on a petiole, in its root's own frame: the round leaf
 * where `stalkedLeaf`'s is a blade. `[dx, dz]` points round the margin from
 * the root's forward corner, out along the petiole's forward side, round
 * the pad's outboard margin to its after end and home along the inboard
 * one. The petiole's midline is a quadratic curve from the root to `neck`,
 * `[dx, dz]`: it leaves the flank `square` of the way to square off the
 * keel (at 1 it leaves square) and reaches the neck running straight aft,
 * `stalk.width` across the whole way. From the neck the pad runs `length`
 * straight aft, along the keel's own axis: `width` across at `full` of its
 * length, drawn in to the petiole's width at the neck and round at its
 * after end. `side` is +1 for a pad out to +z and −1 for its mirror.
 *
 * `drawn` is a drip tip, in metres: the after end drawn out that far to a
 * point. The pad's half-width is faired through its knots on a monotone
 * cubic (`fairedProfile`), whose slope at the fullest knot is nought
 * whatever stands either side of it, so a drawn pad forward of `full` is
 * the undrawn pad point for point and the two differ abaft it alone.
 *
 * Returns `{ outline, mid, end }`: `mid(t)` is the petiole's midline at `t`
 * of its run, root to neck, and `end` the after end, where the draw left
 * it.
 */
export function stalkedPad(opts) {
  const { neck, length, width, full = 0.55, stalk, side = 1, drawn = 0, segments = 10 } = opts;
  const { width: sw, square = 0.9 } = stalk;
  const [nx, nz] = neck;
  if (!(nx < 0) || !(nz * side > 0))
    throw new Error('stalkedPad: a pad stands aft of its root and out on its own side');
  if (!(full > 0.3 && full < 0.86))
    throw new Error('stalkedPad: a pad is fullest between 0.3 and 0.86 of its length');
  // The petiole: the control point on the neck's own beam, so it arrives
  // running straight aft.
  const cx = nx * (1 - square);
  const mid = (t) => {
    const a = 1 - t;
    return [2 * a * t * cx + t * t * nx, 2 * a * t * nz + t * t * nz];
  };
  const lead = [];
  const trail = [];
  for (let i = 0; i < segments; i++) {
    const t = i / segments;
    const a = 1 - t;
    const [px, pz] = mid(t);
    let [gx, gz] = [2 * a * cx + 2 * t * (nx - cx), 2 * a * nz];
    const g = Math.hypot(gx, gz);
    [gx, gz] = [gx / g, gz / g];
    lead.push([px + (side * gz * sw) / 2, pz - (side * gx * sw) / 2]);
    trail.push([px - (side * gz * sw) / 2, pz + (side * gx * sw) / 2]);
  }
  // The pad's half-width along its axis, stern first as a profile runs.
  const aft = drawn
    ? [
        [-length - drawn, 0],
        [-length - 0.45 * drawn, 0.06 * width],
        [-0.93 * length, 0.27 * width],
      ]
    : [
        [-length, 0],
        [-0.97 * length, 0.2 * width],
        [-0.86 * length, 0.38 * width],
      ];
  const half = fairedProfile(
    [
      ...aft,
      [-full * length, 0.5 * width],
      [-0.3 * length, 0.4 * width],
      [-0.1 * length, 0.2 * width],
      [0, sw / 2],
    ],
    6
  );
  // Neck to end on the side the petiole's forward margin runs into, which
  // is the outboard one, then back up the inboard one.
  const out = half
    .slice()
    .reverse()
    .map(([x, r]) => [nx + x, nz + side * r]);
  const inb = half.slice(1).map(([x, r]) => [nx + x, nz - side * r]);
  return {
    outline: [...lead, ...out, ...inb, ...trail.reverse()],
    mid,
    end: [nx - length - drawn, nz],
  };
}

/**
 * A pad on a petiole — the Commune's other leaf, the round one a floating
 * plant carries, and what it grows where a kind's plan plants limbs out
 * from a shell to listen: "Where a shared kind's plan gives limbs … the
 * Commune grows them as one pair of fins" (docs/factions.md, the Commune's
 * third rule). One `stalkedPad` plate laid flat from `root`, a station
 * just inside the skin, out to `neck`, `[x, z]` in the hull's frame, and
 * `length` aft from there, `t` between its faces and bevelled `bevel`. The
 * side is the sign of the neck's z less the root's. `dip` rolls it about
 * the keel's axis at its root, outboard edge down, as `leafFin`'s does.
 *
 * `width` and `stalk.width` are the plate as the chart reads it, the bevel
 * taken off the outline first, and so what the measure strips: a petiole
 * is a stalk, and the section's header says how thin one has to be. The
 * plate is cut and then fitted along the keel alone, so its after end is
 * on the station `neck` and `length` name, to the millimetre, and its beam
 * is what was asked within a bevel.
 *
 * - `midrib` is the petiole itself, in the round: a tube of `r` in `ridge`
 *   along the midline from the root to the neck and on down the pad's axis
 *   to `to` of its length, riding the top face `sink` under its crest. Its
 *   last station dives under the face, so no end shows.
 * - `drum` is the pad's own organ: an orb of `r`, pressed to `squash` of
 *   that in height, in the `drum` finish, at `at` of the pad's length on
 *   its axis, its middle `sink` under the top face's crest so that half
 *   of it and more stands over the pad — a tympanum, a disc inside the
 *   pad from above. A drum that would overrun the pad's after end is
 *   refused.
 * - `bud` is a lamp on the petiole's knee: an orb of `r` pressed to
 *   `squash` in `light`, at `at` of the petiole's run, its middle `sink`
 *   under the top face's crest.
 *
 * `<name>`, then `<name>_rib`, `<name>_drum` and `<name>_bud`.
 */
export function padLeaf(root, { skin, ridge, drum: drumMat, light }, opts) {
  const {
    name,
    root: [x0, y0, z0],
    neck: [nx, nz],
    length,
    width,
    full = 0.55,
    stalk,
    t = 0.5,
    bevel = 0.15,
    dip = 0,
    drawn = 0,
    midrib,
    drum,
    bud: knee,
    segments = 10,
    cut: rule = METRE,
  } = opts;
  noCount(name, opts, 'facets');
  if (stalk.width - 2 * bevel <= 0) throw new Error(`${name}: a petiole thinner than its bevel`);
  const sgn = Math.sign(nz - z0);
  const pad = stalkedPad({
    neck: [nx - x0, nz - z0],
    length,
    width: width - 2 * bevel,
    full,
    stalk: { ...stalk, width: stalk.width - 2 * bevel },
    side: sgn,
    drawn,
    segments,
  });
  // Fitted along the keel alone (the section's header): a drip tip's bevel
  // miters well proud of its point, and the beam is the caller's.
  const plate = plan(pad.outline, t, bevel);
  plate.computeBoundingBox();
  const fit = pad.end[0] / plate.boundingBox.min.x;
  plate.scale(fit, 1, 1);
  const rot = [sgn * dip, 0, 0];
  const [sd, cd] = [Math.sin(rot[0]), Math.cos(rot[0])];
  // A point of the plate's own frame, carried through its dip.
  const through = ([lx, ly, lz]) => [x0 + lx, y0 + ly * cd - lz * sd, z0 + ly * sd + lz * cd];
  add(root, name, plate, skin, [x0, y0, z0], rot);
  const top = t / 2 + bevel;
  const [ex] = pad.end;
  const axis = (share) => [(nx - x0 - share * length) * fit, nz - z0];
  if (midrib) {
    const { r = 0.3, to = 0.5, sink = 0.1, steps = 24 } = midrib;
    noCount(`${name}_rib`, midrib, 'facets');
    const line = [];
    for (let i = 0; i <= 8; i++) {
      const [px, pz] = pad.mid(i / 8);
      line.push(new THREE.Vector3(px * fit, top - sink, pz));
    }
    for (let i = 1; i <= 4; i++) {
      const [px, pz] = axis((to * i) / 4);
      line.push(new THREE.Vector3(px, i < 4 ? top - sink : top - r - 0.06, pz));
    }
    const curve = new THREE.CatmullRomCurve3(line, false, 'centripetal');
    add(
      root,
      `${name}_rib`,
      new THREE.TubeGeometry(curve, steps, r, rule.tube(r), false),
      ridge,
      [x0, y0, z0],
      rot
    );
  }
  if (drum) {
    const { r, squash = 0.2, at = full, sink = 0 } = drum;
    noCount(`${name}_drum`, drum, 'facets');
    if (r > Math.abs(ex - axis(at)[0]))
      throw new Error(`${name}_drum: ${r} m of drum overruns the pad's after end`);
    const scale = [r, r * squash, r];
    const [px, pz] = axis(at);
    add(
      root,
      `${name}_drum`,
      orb(...rule.orb(1, { scale, rot })),
      drumMat,
      through([px, top - sink, pz]),
      rot,
      scale
    );
  }
  if (knee) {
    const { r, squash = 0.55, at = 0.5, sink = 0 } = knee;
    noCount(`${name}_bud`, knee, 'facets');
    const scale = [r, r * squash, r];
    const [px, pz] = pad.mid(at);
    add(
      root,
      `${name}_bud`,
      orb(...rule.orb(1, { scale, rot })),
      light,
      through([px * fit, top - sink, pz]),
      rot,
      scale
    );
  }
}

/**
 * A pair of pads at one station, one a side, one the larger — `finPair`'s
 * rule for `padLeaf`. Both are the one pad at one size from `root`,
 * `[x, y, |z|]`, to `neck`, `[x, |z|]`, each beam a distance off the keel,
 * and the `larger`, `s` or `p`, carries the drip tip: `drawn` metres of
 * it, which is the whole of the difference and so where the accent can be
 * pointed at. A pair without one is refused.
 *
 * `budAt` is `{ s, p }`, where on its petiole each side's knee bud sits
 * (`padLeaf` `bud.at`): two shares, and the same one twice is refused,
 * since no grown thing lights itself in a mirror.
 *
 * `<name>_s`, `<name>_s_rib`, `<name>_s_drum`, `<name>_s_bud`, then port's.
 */
export function padPair(root, mats, opts) {
  const { name, larger = 's', root: at, neck, drawn, bud: knee, budAt, ...rest } = opts;
  if (!(drawn > 0)) throw new Error(`${name}: one of a pair is the larger`);
  if (knee && !(budAt && budAt.s !== budAt.p))
    throw new Error(`${name}: the two knee buds sit at two shares — grown things do not mirror`);
  const [x0, y0, z0] = at;
  bothSides((side, sgn) =>
    padLeaf(root, mats, {
      ...rest,
      name: `${name}_${side}`,
      root: [x0, y0, sgn * z0],
      neck: [neck[0], sgn * neck[1]],
      drawn: side === larger ? drawn : 0,
      bud: knee && { ...knee, at: budAt[side] },
    })
  );
}

/**
 * A tail fluke's outline, `[x, z]` in the hull's frame, symmetric about the
 * keel: from the stock at `at`, `stock` across, each lobe's leading edge
 * runs out and aft to its tip at `[tip, ±span / 2]`, and its trailing edge
 * comes back to the keel at `cleft`. Two tails fall out of where those
 * stand:
 *
 * - **A swallow tail**: the tips furthest aft and the cleft well forward
 *   of them, so the plan forks and holds open water on the keel.
 * - **A round fluke**: the cleft furthest aft and the tips forward of it,
 *   so the trailing margin is one round and the plan a fan.
 *
 * `lead` and `trail` are how far each edge bows off its chord, as shares of
 * the half-span: the leading edge always outboard, the trailing edge
 * outboard for a round and inboard for a fork (negative). `segments` is the
 * cut of each edge.
 */
export function flukeOutline(opts) {
  const { at, tip, cleft, span, stock, lead = 0.3, trail = 0.3, segments = 6 } = opts;
  const s = span / 2;
  const edge = (a, c, b) => {
    const out = [];
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const v = 1 - u;
      const on = (k) => v * v * a[k] + 2 * v * u * c[k] + u * u * b[k];
      out.push([on(0), on(1)]);
    }
    return out;
  };
  const lobe = (sg) => {
    const r0 = [at, (sg * stock) / 2];
    const tp = [tip, sg * s];
    const k = [cleft, 0];
    const c1 = [(at + tip) / 2, sg * ((stock / 2 + s) / 2 + lead * s)];
    const bow = (cleft < tip ? -1 : 1) * Math.abs(trail) * 0.4 * Math.abs(tip - cleft);
    const c2 = [(tip + cleft) / 2 + bow, sg * (s / 2 + trail * s)];
    return [...edge(r0, c1, tp), ...edge(tp, c2, k).slice(1)];
  };
  const starboard = lobe(1);
  const port = lobe(-1).reverse();
  // Starboard out and back to the keel, then port from the keel out and home.
  return [...starboard, ...port.slice(1)];
}

/**
 * The tail, lying flat — a swimming thing's fluke where `standingFluke`
 * is a reed's: one membrane plate spanning the keel on `flukeOutline`,
 * `t` between its faces and bevelled `bevel`, centred at `y`. One plate,
 * since a drive is one muscle (`driveFluke`). `span` and `stock` are the
 * part as cut, and it ends on the `tip` or the `cleft` a caller names,
 * whichever is further aft (the section's header).
 */
export function tailFluke(root, membrane, opts) {
  const { name = 'tail_fluke', y = 0, t = 0.4, bevel = 0.15, ...shape } = opts;
  const outline = flukeOutline({
    ...shape,
    span: shape.span - 2 * bevel,
    stock: shape.stock - 2 * bevel,
  });
  // Fitted (the section's header): stretched along the keel from its stock
  // so its box ends on the stern the caller named.
  const blade = plan(outline, t, bevel);
  blade.computeBoundingBox();
  const aft = Math.min(shape.tip, shape.cleft);
  const fit = (aft - shape.at) / (blade.boundingBox.min.x - shape.at);
  blade.translate(-shape.at, 0, 0).scale(fit, 1, 1).translate(shape.at, 0, 0);
  add(root, name, blade, membrane, [0, y, 0]);
}

/**
 * The height of a squashed lathe's back at `z` off its axis: the section
 * `loft` cuts is a regular polygon of `facets` sides and circumradius `r`
 * with a vertex on the beam (kit.mjs `loft`, phase 0), pressed to `squash`
 * of its height, so the back between two vertices is a flat and stands
 * under the ellipse a script would otherwise read it from — 0.12 m under
 * it on the Cruiser's 40 m body. `-Infinity` outboard of the beam. What a
 * mark, a launcher or a layer seated on a `podBody` asks.
 */
export function latheBack(r, squash, facets, z) {
  const a = Math.abs(z);
  if (!(a < r)) return -Infinity;
  const step = TAU / facets;
  for (let k = 0; k * step < Math.PI; k++) {
    const [z0, z1] = [r * Math.cos(k * step), r * Math.cos((k + 1) * step)];
    if (a > z0 || a < z1) continue;
    const [y0, y1] = [r * Math.sin(k * step), r * Math.sin((k + 1) * step)];
    return squash * (y0 + ((y1 - y0) * (z0 - a)) / (z0 - z1));
  }
  return squash * r * Math.sin(Math.floor(Math.PI / step) * step);
}

/**
 * A leaf drawn smaller and laid on a back, for `mantle`: `profile` scaled
 * about its bow, the bow put at station `bow`, and the scale found so that
 * the leaf's two tips stand at one height on the keel line of `under`, the
 * surface it will lie on. `lift` is that height less `sink`. So both tips
 * are just under the skin they grew from and the layer rises out of it in
 * a pointed leaf at either end; a copy laid at any other size has one tip
 * buried deep, and surfaces where it is already metres wide, in a square
 * end. Where the back never comes down to the bow's height the leaf runs
 * to `aft`, the furthest astern it may. Returns `{ profile, lift, share }`.
 */
export function leafOn(profile, under, { bow, aft, sink = 0.1 }) {
  const [x0, x1] = [profile[0][0], profile[profile.length - 1][0]];
  const span = x1 - x0;
  const level = under(bow, 0);
  const over = (share) => under(bow - share * span, 0) - level;
  let [a, b] = [0.05, (bow - aft) / span];
  if (over(b) < 0)
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (over(m) > 0) a = m;
      else b = m;
    }
  const share = b;
  return {
    profile: profile.map(([x, r]) => [bow - share * (x1 - x), share * r]),
    lift: Math.min(level, under(bow - share * span, 0)) - sink,
    share,
  };
}

/**
 * A growth layer on a back — "large layered hull", grown: where a Block 3
 * kind asks for layers or segments the Commune draws them "as growth rings
 * inside a smooth outline, in value, not in the outline" (docs/factions.md,
 * the Commune's first rule). One layer is a second, smaller body sunk in
 * the back of the one under it: a squashed lathe of its own `profile`,
 * `[x, r]` stern first, pressed to its own `squash` — fuller than what it
 * lies on, so its crown stands proud — and lifted `lift`. Where its back
 * rises out of the surface under it is a closed curve on that surface, a
 * leaf inside the leaf, and that curve is the ring the chart reads: the
 * layer in `skin`, a step in value from what is under it, and a `ring`, a
 * vein swept round the curve, half sunk in both.
 *
 * `under(x, z)` is the surface the layer rises out of, as a height. The
 * builder returns `{ back, rim, aft, fore }`: `back(x, z)` its own back
 * the same way, so the next layer passes `(x, z) => Math.max(under(x, z),
 * back(x, z))` and anything seated on the hull asks the outermost;
 * `rim(x)` the beam at which it rises out of what is under it at a
 * station, and `aft` and `fore` the stations where that curve crosses the
 * keel, so a script can stand a launcher or a mark clear of a ring by
 * asking where the ring is. All are read on the facets as cut
 * (`latheBack`), so the curve is where the two meshes cross and not where
 * two ellipses would.
 *
 * `ring` is `{ name, r, proud, stations }`: a closed tube of `r` through
 * `stations` points a flank, its centre `proud` over the crossing, in the
 * `vein` finish. A layer that nowhere stands out of what is under it is an
 * error, not an empty part. `<name>`, then the ring's own name.
 */
export function mantle(root, { skin, vein: veinMat }, opts) {
  const { name, profile, squash, lift = 0, under, ring, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  const scale = [1, squash, 1];
  const facets = rule.lathe(profile, { scale });
  add(root, name, loft(profile, facets), skin, [0, lift, 0], [0, 0, 0], scale);
  const [x0, x1] = [profile[0][0], profile[profile.length - 1][0]];
  const back = (x, z) =>
    x < x0 || x > x1 ? -Infinity : lift + latheBack(radiusAt(profile, x), squash, facets, z);
  const proud = (x, z) => back(x, z) - under(x, z);
  // The layer's ends on the keel: the first and last stations of a fine
  // walk where its crown is over what is under it, each then bisected.
  const N = 400;
  const xs = Array.from({ length: N + 1 }, (_, i) => x0 + ((x1 - x0) * i) / N);
  const out = xs.filter((x) => proud(x, 0) > 0);
  if (!out.length) throw new Error(`${name}: the layer nowhere stands out of what it lies on`);
  const end = (inside, outside) => {
    let [a, b] = [inside, outside];
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (proud(m, 0) > 0) a = m;
      else b = m;
    }
    return a;
  };
  const dx = (x1 - x0) / N;
  const aft = end(out[0], out[0] - dx);
  const fore = end(out[out.length - 1], out[out.length - 1] + dx);
  // The crossing at a station: the beam at which the layer's back meets
  // the surface under it, between the keel and the layer's own edge.
  const rim = (x) => {
    if (x <= aft || x >= fore) return 0;
    let [a, b] = [0, radiusAt(profile, x)];
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (proud(x, m) > 0) a = m;
      else b = m;
    }
    return a;
  };
  if (!ring) return { back, rim, aft, fore };
  const { r = 0.3, proud: stand = r / 3, stations = 20, steps = 96 } = ring;
  noCount(ring.name, ring, 'facets');
  const flank = [];
  for (let i = 1; i < stations; i++) {
    // Stations crowd toward both ends, where the curve turns across the keel.
    const u = (1 - Math.cos((Math.PI * i) / stations)) / 2;
    const x = aft + (fore - aft) * u;
    flank.push([x, rim(x)]);
  }
  const at = ([x, z]) => new THREE.Vector3(x, under(x, z) + stand, z);
  const loop = [
    at([aft, 0]),
    ...flank.map(at),
    at([fore, 0]),
    ...flank
      .slice()
      .reverse()
      .map(([x, z]) => at([x, -z])),
  ];
  const curve = new THREE.CatmullRomCurve3(loop, true, 'centripetal');
  add(root, ring.name, new THREE.TubeGeometry(curve, steps, r, rule.tube(r), true), veinMat);
  return { back, rim, aft, fore };
}

/**
 * A tail whip — the leaf's own stalk drawn out astern, with two strands of
 * it grown twined round it: one prong on the keel, tapering to a point,
 * where a fish carries a fluke. `profile` is the stalk's `[x, r]` stations
 * stern first, lathed and pressed to `squash` like any body here
 * (`podBody`, whose `phase` it takes), in `stalk`; its forward end is drawn
 * inside the hull it grows from.
 *
 * `lines` are the strands wound round it, each `{ name, from, to, phase,
 * turns }`: a tube of `r` on a helix about the keel from station `from`
 * aft to `to`, its centre `stand` over the stalk's skin all the way, so it
 * draws in as the stalk does; `turns` round the stalk over its own run,
 * starting at `phase` (0 on the crown, a quarter turn to starboard at
 * π/2). Each ends in a bud of `tipR` in `tip`, seated on the stalk's crown
 * at the strand's last station. Two strands a half turn apart are a twine.
 * They are the stalk's own dressing and its stern lights, and no sensor: a
 * hull's hydrophones stand on its back (`hydrophoneMast`).
 *
 * `<name>`, then for each line `<line>` and `<line>_tip`.
 */
export function twinedWhip(root, { stalk, line, tip }, opts) {
  const {
    name = 'tail_whip',
    profile,
    squash = 0.6,
    lines = [],
    r = 0.3,
    cut: rule = METRE,
  } = opts;
  const { stand = r / 3, tipR = 0.5, steps = 48, phase = 0 } = opts;
  podBody(root, stalk, { name, profile, squash, phase, cut: rule });
  lines.forEach(({ name: strand, from, to, phase: start = 0, turns = 2 }) => {
    noCount(strand, opts, 'facets');
    const through = [];
    const N = Math.max(8, Math.ceil(turns * 10));
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const x = from + (to - from) * u;
      const rho = radiusAt(profile, x) + stand;
      const a = start + TAU * turns * u;
      through.push(new THREE.Vector3(x, squash * rho * Math.cos(a), rho * Math.sin(a)));
    }
    const curve = new THREE.CatmullRomCurve3(through, false, 'centripetal');
    add(root, strand, new THREE.TubeGeometry(curve, steps, r, rule.tube(r), false), line);
    lightBuds(root, tip, {
      cut: rule,
      buds: [
        [`${strand}_tip`, tipR, { at: [to, squash * radiusAt(profile, to) + tipR, 0], on: name }],
      ],
    });
  });
}

/**
 * A hydrophone mast — "fixed hydrophone masts", grown: one jointed stalk
 * standing on a back. A lathe along its own axis from a flared foot sunk
 * `sink` into the skin under it, drawing in from `r[0]` over the foot to
 * `r[1]` at `height`, and raked `rake` radians aft of upright, so its tip
 * is aft of its root as every grown part's is. At each of `nodes` (shares
 * of the height) it carries a joint, as a reed does: a bead in `joint`,
 * `swell` times the stalk's radius there, its pole on the stalk's axis and
 * pressed to `press` of that along it, so it is round about the stalk. A bud of `tipR` in `tip` closes its top: the
 * hydrophone. `at` is where the stalk's axis leaves the skin. One vertex
 * of the stalk's section faces the bow and the section is the same either
 * side of the keel (`podBody` `phase`).
 *
 * From above it is a dot inside the outline: no fin, leaf or frond, so it
 * costs a plan nothing, and it stands where the conn camera looks. Lit
 * joints and a lit tip are a line of lights standing on the back, which
 * is what says mast from a camera looking down.
 *
 * `<name>`, `<name>_joint_<n>` from the foot up, and `<name>_tip`.
 */
export function hydrophoneMast(root, { stalk, joint, tip }, opts) {
  const { name, at, height, r = [0.75, 0.3], rake = 0.12, cut: rule = METRE } = opts;
  const { nodes = [0.4, 0.72], swell = 1.8, press = 0.6, sink = 0.8, tipR = 0.65 } = opts;
  noCount(name, opts, 'facets');
  const [r0, r1] = r;
  const taper = (s) => r0 + ((r1 - r0) * s) / height;
  const stations = [
    [-sink, 1.7 * r0],
    [0.06 * height, taper(0.06 * height)],
    [height, r1],
  ];
  const rot = [0, 0, Math.PI / 2 + rake];
  const phase = Math.PI / 2;
  add(root, name, loft(stations, rule.lathe(stations, { rot }, phase), phase), stalk, at, rot);
  const [x, y, z] = at;
  const along = (s) => [x - s * Math.sin(rake), y + s * Math.cos(rake), z];
  // A bead's pole is the stalk's axis: an orb's is its own y, so its node
  // leans that with the stalk and presses along it, and the bead is round
  // about the stalk. The half turn about y puts a vertex of it toward the
  // bow, as the stalk's is.
  const lean = [0, Math.PI, -rake];
  nodes.forEach((share, i) => {
    const bead = swell * taper(share * height);
    const scale = [1, press, 1];
    add(
      root,
      `${name}_joint_${i + 1}`,
      new THREE.SphereGeometry(bead, ...rule.orb(bead, { rot: lean, scale })),
      joint,
      along(share * height),
      lean,
      scale
    );
  });
  lightBuds(root, tip, { cut: rule, buds: [[`${name}_tip`, tipR, { at: along(height) }]] });
}
