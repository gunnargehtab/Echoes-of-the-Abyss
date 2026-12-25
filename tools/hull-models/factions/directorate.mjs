/**
 * The Abyssal Directorate — the Listening's shape language.
 *
 * "Spiked, insectoid, segmented crustacean forms — asymmetric, yet
 * regimented. Chitinous shell with red photophore biolights in asymmetric
 * deep-sea patterns" (docs/asset-prompts-3d.md, Block 2); "nothing is
 * symmetrical; everything is regimented" (docs/factions.md).
 *
 * The vocabulary is read off the Dredge, the Precentor and the Chorister,
 * whose node names are the parts list. Since #2268 to #2271 a plate is three
 * parts on every hull, `tergite_i`, `tergite_lip_i` and `tergite_shade_i`
 * (`lappedShell`), written `plates 0..n` below; it was an orb, `tergite_i`, and a
 * lip named `_ridge_i`, `_edge_i` or `_seam_i`:
 *
 *   Dredge     plates 0..4 · tergite_spine_0..4 · telson ·
 *              tail_spine_p/s · scoop · scoop_lip · mandible_p/s ·
 *              mandible_root_p/s · gullet · claw_arm · claw_forearm ·
 *              claw_tip_a/b · dredge_boom · dredge_tooth_0..2 · hopper ·
 *              hopper_rim · hopper_throat · photophore_p_ij / s_ij / dorsal_i,
 *              and since #2027 redrew it to the silhouette law
 *              mandible_s_tooth_0..2 / p_tooth_0..1 · claw_elbow ·
 *              dredge_boom_heel · dredge_boom_pivot · limb_s0..3 / p0..3
 *              (_knee), beside the panel pass's tergite_barb_0, 1, 3, 4 ·
 *              claw_spine_0..2 · scoop_tooth_0..4 (#919)
 *   Precentor  plates 0..3 · rostrum · telson · array_boom ·
 *              array_boom_sleeve · hydrophone_s0..5 / p0..4 ·
 *              hydrophone_socket_s0..5 / p0..4 · boom_tip_p/s ·
 *              dome · dome_spine_0..5 · dome_aft · dorsal_spine_0..3 ·
 *              limb_p0..2 / s0..2 · photophore_0..3,
 *              and since #2066 redrew it to the silhouette law
 *              antenna_s / antenna_p (_scape)
 *   Chorister  plates 0..2 · bladder_dome · rostrum ·
 *              telson · dorsal_spine_0..2 · limb_p0..2 / s0..2 ·
 *              spine_gun · spine_gun_mount · photophore_s0..3 / p0 (the export
 *              wrote its row `_p`; its port turned the names round, #642 / #649),
 *              and since #2027 redrew it to the silhouette law
 *              antenna_s / antenna_p (_scape)
 *   Verger     plates 0..5 · rostrum · antenna_p / antenna_s
 *              (_scape) · antenna_p_hydrophone_0..4 · dome · dome_spine_0..5 ·
 *              dome_aft · dome_crown · dorsal_spine_0..4 · shoulder_spine_0..8 ·
 *              hatch_s0 / p1 / s2 / p3 (_collar, _door, _rim, _dog_0..1) ·
 *              limb_s0..3 / p0..3 · keel · ballast_tank_0..1 · drive_duct ·
 *              drive_hub · drive_vane_0..2 · photophore_0..3 — built here rather
 *              than read off an export (#783), the first of them; redrawn to the
 *              silhouette law (#2027)
 *   Acolyte    plates 0..3, the fourth the nose plate · rostrum · telson · dome ·
 *              dome_spine_0..5 · dorsal_spine_0..2 · limb_s0..3 / p0..3 (_hip,
 *              _femur, _knee, _tibia, _foot) · photophore_s0 / p1 / s2 / p3 — built
 *              (#784), the second
 *   Thurible   plates 0..5 · tergite_brim_5 · rostrum · telson_spike ·
 *              claw_p / claw_s (_arm, _forearm, _tip_a, _tip_b) · eye_p / eye_s ·
 *              dorsal_spine_0..5 · limb_s0..4 / p0..4 ·
 *              spine_gun · spine_gun_mount · keel · keel_rib_0..6 · cell_s0..3 /
 *              p0..2 (_collar, _well, _lid, _hinge) · photophore_s0..6 / p0..4 —
 *              built (#785), the third; redrawn to the silhouette law (#2027),
 *              its foremost plate a crescent shield since #2268
 *   Lure       plates 0..6 · rostrum · antenna_p / antenna_s
 *              (_scape) · eye_p / eye_s · bladder_dome · dorsal_spine_0..5 ·
 *              limb_s0..3 / p0..3 · keel · keel_rib_0..5 · file_ridge · plectrum_hip /
 *              _femur / _knee / _tibia / _wrist · plectrum · rim_spine_s0..2 / p0..2 ·
 *              telson (_plate, _rib) · fan_s0..1 / p0..1 (_plate, _rib) ·
 *              edge_row_6_s0..2 / p0..1 · edge_row_5_s0..2 / p0..2 ·
 *              edge_row_4_s0..1 / p0..1 · photophore_s0..5 / p0..3 — built (#786),
 *              the fourth; redrawn to the silhouette law (#2027)
 *   Succentor  plates 0..7 · tergite_spine_0..1 · rostrum ·
 *              telson · tail_spine_s/p · dome · dome_spine_0..5 · dome_aft ·
 *              cradle_s0..2 / p0..1 (_floor, _coaming, _sill, _mandible_0..1,
 *              _clasp_0..1) · antenna_s / antenna_p (_scape) · antenna_s_branch ·
 *              rim_spine_s0..1 / p0..2 · tail_rim_spine_s0..1 / p0..1 ·
 *              limb_s0..4 / p0..4 (_knee) · photophore_rim_s0..7 / p0..5 — built (#840), with its craft;
 *              redrawn to the silhouette law (#2027)
 *   Treble     plates 0..2 · rostrum · telson ·
 *              antenna_s / antenna_p (_scape) · spine_gun · spine_gun_mount ·
 *              dorsal_spine_0..1 · clasp_lug_s/p · photophore_s0 / p0 — whose
 *              body (`trebleBody`) both are cut from; redrawn to the
 *              silhouette law (#2027)
 *   Corvette   plates 0..5 · rostrum · rostrum_blade ·
 *              eye_p/s · antenna_p/s · claw_p / claw_s (_arm, _forearm, _tip_a,
 *              _tip_b) · limb_s0..3 / p0..3 · dart_p0..5 / s0..3 (+ _socket) ·
 *              keel · dorsal_spine_0..4 · telson_0..4 · telson_spike ·
 *              photophore_p0..4 / s0..2 / tail — a shared kind rebuilt on this
 *              vocabulary as the silhouette law's pilot (#2026; docs/factions.md)
 *   Submersible plates 0..7 · rostrum · rostrum_barb ·
 *              striker_p / striker_s (_arm, _elbow, _forearm, _wrist, _claw) ·
 *              limb_p0..2 / s0..2 (_arm, _elbow, _claw) · eye_p/s · keel ·
 *              dorsal_spine_0..7 · shoulder_spine_p_0..4 / s_0..4 ·
 *              rim_spine_p0..3 / s0..2 · telson_0..2 ·
 *              photophore_p0..5 / s0..3 / head / tail — the Abyssal
 *              Submersible, the second shared kind rebuilt on this vocabulary
 *              (#2027), with `manipulator` written for its folded limbs
 *
 * Three rules fall out of those, and they are what this module holds rather
 * than any one hull:
 *
 * - **The body is a segment series.** Every Directorate hull is a run of
 *   lapped tergites (`lappedShell`, at the foot of this file), alternating
 *   bruise violet and trench black since #2248 (`hullSkins`), where they were
 *   violet and abyssal red, each trailing a pale lip over the next and
 *   carrying a spine — with a rostrum ahead and a telson astern. Nothing
 *   here is lathed: a carapace is plates, and the seams between them are the
 *   shape. Until #2268 a tergite was a squashed orb, which `tergites` still
 *   draws and no hull asks for.
 * - **Asymmetric, yet regimented.** The spines rake the same way and alternate
 *   sides; the limbs fold at one angle in two matched ranks; the photophores
 *   run in ranks at a fixed pitch — starboard three to a plate, port two on
 *   every other plate — and the Precentor's starboard hydrophone rank is one
 *   longer than its port. (Until #650 the Dredge's block put the claw to
 *   starboard and the boom to port, and the Precentor's put the longer rank
 *   to port; neither block pins the photophores to a side. The approved
 *   models were named and read with +z as port, #642 turned that reading
 *   round, and the prose was amended to the models.) The *rule* is regular
 *   and the *result* never mirrors, so the builders that place light refuse
 *   a mirrored pair outright.
 * - **Light is a photophore, and it lies flat — or on a dome's own slope, the Thurible's rim (#785) —.** A photophore is a small flat
 *   box in `biolight_crimson` on an upward face — of the carapace, or of a
 *   limb's knee standing clear of it, as the Acolyte's six are (#784) —
 *   because the maps are top-down (kit.mjs); the gullet and the hopper
 *   throat are the same thing writ large. The Directorate's listed SIGs are baseline figures,
 *   so its light is spread along the plates, not thrown forward.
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
  bothSides,
  polar,
  part,
  drawn,
  segmentSeries as series,
  capsule,
  group,
  sidedPost,
  eulerXYZ,
  zLong,
  xLong,
  seat,
  pierced,
  uvAlike,
} from '../kit.mjs';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { facetsFor, orbFacets, ringsOf, ORB_FLOOR, isSection } from '../facets.mjs';

const TAU = 2 * Math.PI;

/**
 * Overlapping chitin, not the Klaxon's patchwork (Block 2; art-direction.md,
 * "UV layout and trim sheets"). Curved tergite lips and faint growth lines
 * stay luminance-only; the asymmetric photophores are the model's, untouched.
 * The Light Scout is the first layout. Every later hull shares this sheet.
 */
export const TRIM = {
  name: 'directorate',
  pattern: 'tergite',
  size: 512,
  strakeM: 6,
  plateM: 8,
  seamPx: 1.5,
  weatherPx: 8,
  light: 0.98,
  seam: 0.45,
  weather: 0.14,
  tone: 0.04,
  grain: 0.01,
  archPx: 24,
  growth: 0.035,
  growthRings: 5,
};

/**
 * How rough the glass of a lamp is, lit or dark (#2297, #2329). At 0.4 a flat lamp
 * mirrored the rig's rim light, which stands 17 degrees up, so from low the
 * silent Dredge showed two white panels, and a glow means loudness
 * (docs/graphics-standards.md gate 3). What a lamp gives is all in its emissive,
 * and this moves none of it.
 */
const GLASS = 0.9;

/**
 * The Directorate's palette: one table, one factory a material *name*, so
 * that re-finishing the navy is one edit here (#888, Phase 6 of #540).
 *
 * The carapace section's values are the first Dredge's own materials — the
 * four tokens of docs/art-direction.md, and, where an approved model needed a
 * colour the docs do not name, that model's hex, exactly (kit.mjs `hex`).
 * Exactly, because the first transcription rounded each linear channel to two
 * decimals and trench black came out `[0, 0, 0.01]`: red and green zeroed,
 * blue doubled, a 3.4× drop in the luminance the bake ships (#630, F2).
 *
 * One name, one value, across the navy (docs/asset-prompts-3d.md Block 2b,
 * rule 3). The recolour discards every hue and keeps the *ratio* between a
 * model's materials (rosterModels.ts `recolor`), so a name at two values is
 * two greys on two models a player sees side by side. Until #888 this module
 * held a table per approved export — `structureInk`, `settlementInk`,
 * `scoutInk`, `submersibleInk`, `worksInk` — each copying its file's values
 * as a port must, which is how `weld_steel` came to be #27313B on the r184
 * structure passes against #3A3F4A here, and `biolight_crimson`'s base
 * #2C0A12 on the turret and #3A0D16 on the settlement pass against #1A0810
 * here. The hull value is canonical (Block 2b, "One name, one value — held
 * since #888"), every name below carries it, and what a name replaced is
 * said at the name.
 *
 * A lamp's strength is not part of its value: it is that model's resting
 * loudness, approved at intake against its SIG band and carried straight
 * into the conn view (`recolor` keeps emissive luminance × strength exactly).
 * So every lamp factory takes `intensity` and each script passes its
 * model's own; the default is the kit's 1, as the Treble's marks burn.
 */
export const ink = {
  // --- The carapace: the first Dredge's, which all eight structures wear.
  // Nine hulls wore it too, until #2248 gave all fourteen a set of their own
  // (`shellViolet` below).
  chitinViolet: () => clad('chitin_violet', hex('#2D1B3D'), 0.1, 0.62),
  /**
   * The same violet for an *open patch*: the Cantor's three shell plates,
   * windows of a sphere that the approved export drew two-sided, kept so
   * here so that the approved render holds rather than deciding a finish
   * in a port. Not because a single side would show holes: the plates
   * span 30–49° from the zenith, so at the conn view's 55° pitch every
   * plate face points at the camera, and a scratch bake with them
   * single-sided gave byte-identical maps; the back face shows only at
   * grazing angles below about 49° of pitch. Two-sided is part of a finish
   * (`diff.mjs`, #646), so the patch takes a name of its own rather than
   * making `chitin_violet` two-sided navy-wide — every other violet part in
   * the navy is a closed orb, cone or frustum with no second face to show,
   * and paying the culling on all of them for three plates on one
   * structure is the wrong trade. The Cantor's export had turned the one
   * material two-sided for its base tier and twenty-seven spines as well;
   * #888 put those closed parts back on `chitin_violet`.
   */
  chitinVioletOpen: () => {
    const m = clad('chitin_violet_open', hex('#2D1B3D'), 0.1, 0.62);
    m.side = THREE.DoubleSide;
    return m;
  },
  chitinRed: () => clad('chitin_red', hex('#7A1B2E'), 0.14, 0.52),
  /**
   * The Sentinel Turret's red. A turret is "nearly black — an ambush
   * predator, navigation marks only until it fires" (docs/asset-prompts-3d.md,
   * the Sentinel Turret block), and `chitin_red` at #7A1B2E is not that. A
   * name of its own rather than a dimming factor on `chitinRed`, because the
   * four navies dim differently — the Order dulls a metal, this navy darkens
   * a body colour, the Consortium banks its one `amber_lamp` to 2.4 — and one
   * factor would be overridden three times in four (factions/hadron.mjs
   * makes the same argument). The approved turret's own value (#639).
   */
  chitinRedDark: () => clad('chitin_red_dark', hex('#4E1220'), 0.14, 0.55),
  trenchBlack: () => clad('trench_black', hex('#0A0710'), 0.32, 0.42),
  /**
   * A structure's steel: a hull's is `dullSteel` since #2297. #3A3F4A, the
   * hulls' value, on every model since #888. The r184 structure
   * passes carried #27313B — the turret first (#639), then the Bastion, the
   * Cantor, the Foundry and the Refinery copying it (#652) — the same finish
   * a shade darker, which Block 2b ("One name, one value — held since #888")
   * records and #888 brought onto the hull's. The turret's own value was the
   * one material of its five that set its register: with `chitin_red_dark` at
   * #4E1220 the steel is its brightest colour, so the whole turret sits a
   * step lower in the conn view now than its export did — and that is the
   * right step. With the navy's steel as its anchor the turret's shared names
   * render within 2% of the same names everywhere else in the navy (violet
   * 0.0987 against 0.0976, the crimson base 0.0753 against 0.0750), where
   * before they rendered brighter than on every other model. Only its own
   * `chitin_red_dark` drops (0.1352 → 0.1076), which is nearer its block's
   * "nearly black".
   */
  weldSteel: () => clad('weld_steel', hex('#3A3F4A'), 0.38, 0.44),
  /**
   * The photophore: the crimson token in `emissive` over a near-black base,
   * #1A0810, the hulls' value on every model since #888. The turret's base
   * was #2C0A12 (#639) and the settlement pass's — the Bastion, the Cantor,
   * the Foundry, the Refinery — #3A0D16 (#652): three values under one
   * name, the split Block 2b records, and a base is the part of a lamp the
   * recolour reads as cladding, so the three were three greys. The emissive
   * colour was #C2465E on all of them and did not move, so no strength
   * moved with it: the Bastion still burns at 3.323, the Cantor at 3.6, the
   * Foundry at 2.277, the Refinery at 2.6, the turret at 0.905.
   *
   * The shared kinds' `red_photophore` — the Light Scout's, the Corvette's,
   * the Harvester's and the Cruiser's — and the Submersible's `photophore`
   * are this lamp since #891. Both carried the token in `color` too, and
   * the recolour sets a model's register by its brightest material, lamp
   * bases included (rosterModels.ts `recolor`), so that base — 0.1666
   * linear against `abyssal_red`'s 0.0512 — was the anchor on all five:
   * the red rendered at 0.096 where the tergite hulls, whose brightest
   * colour was `chitin_red` at the same 0.0512, put theirs at the 0.160
   * ceiling, and the violet at 0.077 for their 0.098. The move sat the five
   * where the tergite hulls stood, and since #2248 all fourteen hulls share
   * one brightest finish, `horn_pale`. What the two names had left on this base was 0.35 rough
   * on the Submersible's, which under an emissive is not a second
   * fixture, so both folded here rather than onto a second near-black. On
   * the chart the photophores go near-black, as the Consortium's and the
   * Commune's shared-kind lamps and the Order's four `crystal_seam` hulls
   * did with #888; the Order's Cruiser and the two Submersibles that
   * still sat on a token moved with this one. The emissive did not move
   * and no strength did: 2.6, 2.6, 2.4, 6 and 2.2, each file's own.
   */
  biolightCrimson: (intensity = 1) =>
    lamp('biolight_crimson', hex('#C2465E'), hex('#1A0810'), GLASS, intensity),
  /**
   * The photophore family's *unlit* finish: `biolight_crimson`'s base, at the
   * hulls' value, with no emissive. A part the block lights only in a later
   * band is built and clad in this, never lit (docs/models-plan.md §3.2, rule
   * 2) — the Verger's bay hatches, which "glow through their hatches while they
   * are occupied" and are dark at rest. One name, one value (asset-prompts-3d.md
   * Block 2b, rule 3); it recolours to near-black under any flag.
   *
   * It is the lamps' own glass, and went dull before the lit ones did: at 0.4 the
   * Lure's five fan ribs burned white from 20 degrees off abeam with the rest of
   * the hull in satin (#2297).
   */
  biolightUnlit: () => clad('biolight_unlit', hex('#1A0810'), 0, GLASS),
  gulletGlow: (intensity = 1) =>
    lamp('gullet_glow', hex('#E0506A'), hex('#2A0C14'), GLASS, intensity),
  /**
   * The works' lights, one model each: `forge_light` is the Foundry's line
   * and launch glow, "the forge light across the bay and at its mouth",
   * "flooding from the bay when producing"; `floodlight_hot` the
   * Refinery's stack throats and, since #947, its lure lamps over the
   * belt, "floodlit working surfaces, visible machinery light" — one lamp
   * colour on one base, each at its file's own strength (3.698 and 3.476).
   * The approved files' own values (#652), whose glass was polished to 0.3.
   * The Refinery's maw wore it too until #907 made the maw an aperture on
   * `gullet_glow` (`crusherMaw`).
   */
  forgeLight: (intensity = 1) =>
    lamp('forge_light', hex('#E07A8C'), hex('#40141C'), GLASS, intensity),
  floodlightHot: (intensity = 1) =>
    lamp('floodlight_hot', hex('#E07A8C'), hex('#40141C'), GLASS, intensity),

  // --- The hulls' own (#2248), SPEC: Block 2b's "The Directorate's hull
  // finish". A dark shell in two of the navy's tokens, and a pale edge outside them. The
  // three names took over from two finishes this navy wore side by side. Nine
  // hulls were clad in `chitin_violet` and `chitin_red`, and the four shared
  // kinds and the Submersible in names of an earlier pass (#649):
  // `bruise_violet`, `abyssal_red`, `trench_chitin`, `plate_violet`,
  // `chitin_trench` and `edge_red`, the last a cladding that glowed. No hull
  // wears any of those now, and the structures keep the carapace names above.
  /**
   * Every second plate of a hull's shell, and what is grown broad beside it:
   * bruise violet, in satin.
   *
   * At the 0.5 the shells had until #2297 a back seen from low and side-on
   * mirrored the rig's rim light, which stands 17 degrees up, and burned white
   * with every lamp out: a glow no lamp makes is a loudness no hull made (gate
   * 3). At 0.62 the flattest backs still did. 0.74 is the step the owner picked
   * on Look Calls, beside 0.85, where the ribs lose the last of their sheen.
   */
  shellViolet: () => clad('shell_violet', hex('#2D1B3D'), 0.12, 0.74),
  /**
   * The plates between, and the spines, the joints and most limbs: trench black,
   * as dull as the violet.
   */
  shellBlack: () => clad('shell_black', hex('#0A0710'), 0.14, 0.74),
  /**
   * What was fitted to a hull and not grown: the navy's steel, as dull as its
   * shell (#2297). `weld_steel` at 0.44 is the structures' alone now, until they
   * take the hulls' finish (#2258): one name is one value across a navy (Block
   * 2b, rule 3), and the Dredge's hopper rim wore it as a white frame.
   */
  dullSteel: () => clad('dull_steel', hex('#3A3F4A'), 0.38, 0.74),
  /**
   * The pale edge: each plate's trailing lip and what a hull bites or listens
   * with. It is also what darkens the shell. The recolour sets a model's level
   * by its brightest finish (rosterModels.ts `recolor`), so on a hull carrying
   * this one the two shells draw at 0.072 and 0.068 linear, where `chitin_red`
   * set its own plates at 0.160 and the violet beside them at 0.098. So every
   * hull carries it, or a hull without it would draw its shell twice as bright.
   *
   * Matte, where the mock-up's was polished to 0.36. Some of these parts are flat
   * on top, the Acolyte's hydrophones and the Dredge's scoop lip among them, and
   * a polished flat mirrors the rim light from a low camera: at 0.36 the
   * Acolyte's eight feet flashed white with a halo, on a hull whose light is four
   * dim marks. At 0.62 they did not, but from 12 degrees the lip of the Dredge's
   * scoop and one on the Succentor's back still burned. So it is as dull as the
   * shell it edges, at 0.74 (#2318).
   */
  hornPale: () => clad('horn_pale', hex('#A89A97'), 0.12, 0.74),
  /**
   * The brim of the Thurible's crescent shield, and that hull's alone (#2268):
   * the black shell's colour under a name of its own. A relief goes by finish
   * name, and under this one the brim wears none, so it is the smooth dark
   * band round the dome that makes the head a crescent; in `shell_black` the
   * ribs ran over it and the crescent ran into the dome. Matte, for the pale
   * edge's reason: at the 0.5 the shell then had, the flat brim mirrored the rim
   * light at the bow from a low camera and read as a lamp. At 0.75 the low frame
   * shows less glint than the hull did in orbs. The floors of that hull's seven
   * cells wear it too, since a floor under the shell's ribs drew twice as
   * bright as a dark well should (`chargeRack` `well`). A sixth finish, so
   * one more draw call for each Thurible, and no other hull carries it.
   */
  brimBlack: () => clad('brim_black', hex('#0A0710'), 0.14, 0.75),
};

/**
 * The hulls' shell in relief, worn at the High graphics quality (#2248;
 * surface.mjs draws it, surfaces.mjs writes it into the client's assets, and
 * docs/art-direction.md, "A navy's surface", says how a hull wears one without a
 * layout). The numbers its table prints are SPEC and the rest TUNABLE. One image for both
 * shells, because they are one skin: the plates of a hull line up rib for rib.
 *
 * It is a beetle's wing-case, the insect half of the navy's block ("spiked,
 * insectoid, segmented crustacean forms"), where the segments and claws are the
 * crustacean's. Heights are metres. A rib stands 8.5 cm proud every 4 m, with a
 * score 3.5 cm deep between each two and a pit 3 cm deep every 1.8 m either
 * side of it. `slope` is the steepest rise a channel holds, over the field's own
 * steepest, so none is clipped (test/surface.test.mjs).
 *
 * The structures wear none: they keep `chitin_violet` and its kin.
 */
export const SURFACE = {
  name: 'directorate',
  materials: {
    shell_violet: {
      pattern: 'costate',
      also: ['shell_black'],
      size: 512,
      tileM: 16,
      slope: 1.2,
      ribs: 4,
      ribM: 0.085,
      ribHalfM: 0.6,
      scoreM: 0.035,
      scoreHalfM: 0.22,
      pits: 9,
      pitM: 0.03,
      pitHalfM: 0.3,
      wanderM: 0.2,
      wanderCells: 3,
      swells: 5,
      swellM: 0.008,
      fineCells: [24, 60],
      fineM: 0.004,
    },
  },
};

/**
 * What a hull of this navy is clad in (#2248): the same four finishes on all
 * fourteen, so re-finishing them is one edit in the table above.
 *
 * - The plates alternate `violet` and `black`, and none is red. `violet` is also
 *   what is grown broad beside them: a dome, a claw's arm, a leaf of a tail fan,
 *   the Harvester's skirts and oars, the Acolyte's limb bones.
 * - `horn` is the trailing lip of each plate and what the hull bites or
 *   listens with: a claw's fingers or their tips, a jaw's teeth, a hydrophone,
 *   an eye.
 * - `black` is everything else grown off the shell: spines, joints, antennae,
 *   keel, rostrum and most limbs.
 * - `steel` is what was fitted and not grown: guns, collars, tanks, a boom
 *   (`ink.dullSteel`).
 * - `brim` is the Thurible's shield brim and its cells' floors, and nothing
 *   else (`ink.brimBlack`).
 *
 * A builder's roles are named for the finishes they were written in, so a hull
 * hands `tergites` its black as `red`.
 */
export const hullSkins = () => ({
  violet: ink.shellViolet(),
  black: ink.shellBlack(),
  horn: ink.hornPale(),
  steel: ink.dullSteel(),
  brim: ink.brimBlack(),
});

/**
 * The Listening's facet rule and panel bands (docs/asset-prompts-3d.md Block
 * 2c, #919; `tools/hull-models/facets.mjs` is the measure). A facet is a
 * segment of shell, two metres: the Dredge's mandibles and claw and the
 * Precentor's dome are cut at 1.6–2.2 m a facet, and the median unlit part
 * on a hull here is 2.0 m on a side. Odd counts only — step two from one: a
 * regular polygon with an odd count has no facet opposite a facet and mirror
 * lines only through a vertex and the far edge's middle, so laid on the
 * hull's axis with a vertex to starboard, as the kit's `cyl` lays it, it
 * mirrors crown to keel and never port to starboard, the law's own axis —
 * "asymmetric, yet regimented" in one shape (the pass lays every odd ring so,
 * never turned a quarter facet, which would put a vertex on the crown and
 * mirror it across the keel line) — and both approved hulls with a dorsal
 * rank cut every spine five-sided (`dorsalSpines`). Five is the floor.
 * Fifteen is the ceiling: the odd step under the Commune's sixteen and over
 * the Consortium's fourteen, because a chitin shell is rounder at the rim
 * than rolled plate and harder than a pod. It was twenty-one until the
 * Commune's came down to sixteen for gate 6 (`pelagia.mjs`); at twenty-one
 * this navy fit the budget — its own force on screen 107k of about 112k —
 * and came down for the order alone, since a ceiling over the roundest
 * navy's says the shell is rounder than the pod.
 * Two sections, and a section keeps a count and not a shape. Five keeps
 * every five-sided spike at any size — the spine is a pentagon the way the
 * Order's spar is a diamond, where the lattice alone would cut the
 * Bastion's anchor claws at seven metres of base to fifteen — and with
 * them nine pentagonal torus rings and tubes on the structures (the
 * Bastion's seam rings, lips and pipes, the Turret's collar, the Foundry's
 * launch mouth), which pass as pentagons. Four is a section by count and by
 * part (#919): on a `rostrum`, a `head_shield`, a `spike`, a `dspike`, a
 * `tooth`, a `mandible` and a `dog`, each a token of the node's name, so
 * this module's own `wedgeRostrum` beaks and `spikes` keep their squares
 * and the structures' seam tubes, cables, ridges, nubs, tips, antennae and
 * finials cut four-sided by default go to the rule — 59 rings kept and 59
 * re-cut, which docs/asset-prompts-3d.md Block 2c lists. `rostrum` cuts
 * the navy's own hulls' beaks at six and eight, counts no section names,
 * so the pass re-cuts them to the rule like any drum. The
 * keels' seven is a builder's default on four hulls and not a section, and
 * the pass re-cuts it to the rule; so are the plates' twelve, one count on
 * every size of tergite, and an even one.
 *
 * Panels: one to three metres, from what the measure counts, which is unlit
 * parts. The navy's unlit vocabulary is plates and seams — wide — and
 * spines, limbs, dogs and teeth — a spine 2–3 m on a side from above, a limb
 * about two — and "spiked, insectoid, many-limbed" is three words of the
 * law's four for the small parts against one, "segmented", for the wide. A
 * hull whose median unlit part is under three metres carries at least as
 * many spikes and limbs as plates and seams; one whose median is a plate is
 * the segmented half of the law without the spiked half. The Dredge, this
 * rule's own facet reference, reads 5.2 m: its block asks for five wide
 * tergites and it has them, with five spines, a claw and a boom and no
 * limbs, so under Block 2 it gains limbs or spines at the pass — its lit
 * points are livery, which the metric drops (the limbs came with the model
 * #2027 redrew, four walking legs a side, and the model reads a median
 * edge of 2.35 m). A structure's band is the
 * hull's at the chart's ratio of densities, 4 to 1.5 px/m, rounded to the
 * half metre — a judgement, and Block 2c says what it rests on. The panel
 * pass (#919, the seventh instalment) brought the seven models outside the
 * bands inside them with spines alone — ranks and rings seated on the
 * shells they grow from, `spineRing` and `spineRank` in the Panels section
 * below — and each model's header says where.
 */
export const facets = {
  chordM: 2,
  min: 5,
  max: 15,
  step: 2,
  offset: 1,
  sections: [
    5,
    { turn: 4, parts: ['rostrum', 'head_shield', 'spike', 'dspike', 'tooth', 'mandible', 'dog'] },
  ],
};
export const panels = { hull: [1, 3], structure: [2.5, 8] };

/**
 * The rule bound to a script's scale, `m` metres a drawn unit (#919). The
 * Commune's `pelagia.cut` is the pattern, because both grown navies press
 * nearly every round part by its node: a tergite is a unit orb drawn
 * 17 × 10 × 26 m, its widest ring is no circle, the measure reads the
 * widest *chord* it draws, and a count asked at the major radius alone
 * lands a step off on the odd lattice as often as not. So `round(r, arc)`
 * is the bare count a turn at a radius in drawn units, and `orb`, `cyl`,
 * `torus`, `lathe`, `loft` and `capsule` give a primitive's counts
 * *settled*: the part is built, placed as its node will place it
 * (`placement` — `scale`, `rot`, `parent`, and `yaw` for a part the kit's
 * `part` turns from Z-long onto +X), read back through the measure's own
 * `ringsOf`, and asked again at what it reads until the count holds.
 * `settle` breaks a cycle by trying the lattice the iterates visited and,
 * failing that, builds the last iterate: a ring no count holds is the
 * measure's to name, and Block 2c records each.
 *
 * `METRE` is the rule for a model drawn in metres, every builder's
 * default; a script at an export's scale passes `cut: directorate.cut(L /
 * DRAWN)`. No builder takes a count from a script any more (`noCount`)
 * except a *section* — five on any part, four on the parts the rule names
 * — which `section` reads through the measure's own `isSection`, so the
 * module and the measure cannot disagree on what a section is: a six that
 * was a builder's default goes to the rule, and a six a script names is
 * an error.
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
    /** A facet's edge in drawn units, for a part that is no ring (`lappedShell`). */
    chord: facets.chordM / m,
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
    cyl(rTop, rBottom, h, placement = {}, thetaStart = 0) {
      return settle(([n]) => cyl(rTop, rBottom, h, n, thetaStart), placement, [
        round(Math.max(rTop, rBottom) * pressed(placement)),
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
    /** A lathe on three's own profile, `Vector2` (r, y) points, as the silos are turned. */
    lathe(points, placement = {}, phase = 0) {
      const maxR = Math.max(...points.map((p) => p.x));
      return settle(([n]) => new THREE.LatheGeometry(points, n, phase), placement, [
        round(maxR * pressed(placement)),
      ])[0];
    },
    /** A lathe on the kit's `loft` profile, `[x, r]` stations along X. */
    loft(profile, placement = {}, phase = 0) {
      const maxR = Math.max(...profile.map(([, r]) => r));
      return settle(([n]) => loft(profile, n, phase), placement, [
        round(maxR * pressed(placement)),
      ])[0];
    },
    capsule: (radius, placement = {}) => {
      const r = radius * pressed(placement);
      return [Math.ceil(round(r, Math.PI) / 2), round(r)];
    },
  };
}
/** The rule for a model drawn in metres, which is every builder's default. */
const METRE = cut();

function noCount(what, opts, ...keys) {
  for (const key of keys)
    if (opts && opts[key] !== undefined)
      throw new Error(`${what}: \`${key}\` is the rule's since #919 (directorate.mjs \`cut\`)`);
}

/**
 * A count a script names by hand, kept only where the measure keeps it: a
 * section of the rule's on this part (`isSection` — five anywhere, four on
 * a `rostrum`, a `head_shield`, a `spike`, a `dspike`, a `tooth`, a
 * `mandible` or a `dog`). Anything else is the rule's since #919.
 */
function section(name, n) {
  if (!isSection(facets.sections, n, name))
    throw new Error(
      `${name}: ${n} a turn is no section the rule keeps on this part — the count is the rule's since #919 (directorate.mjs \`cut\`)`
    );
  return n;
}

/**
 * The probe's placement for a part placed through `place`, `part` or a
 * frame by a `drawn` or `laid` placement: the node's scale and rotation as
 * the kit will set them, and the quarter turn `zLong` gives the geometry.
 * A part a frame places from the export's own `(e, s)` is probed on those
 * (`framed`): the kit's frame is the export's turned whole, so the chords
 * come out the same.
 */
const by = (p = {}, frame) => ({
  scale: p.scale,
  rot: p.rot,
  yaw: frame ? frame === zLong : !p.laid,
});
const framed = (rot, scale) => ({ rot, scale });

/** A carapace orb: a unit sphere cut by the rule for the scale its node presses it to. */
const orb = (rule, scale, more = {}) => new THREE.SphereGeometry(1, ...rule.orb(1, { scale, ...more }));
/**
 * A carapace shell: an orb of `r` that may stop short of a full turn
 * (`round`, the fraction of one it goes round) or short of the bottom pole
 * (`down`, the fraction of a half-turn it comes down from the crown), cut
 * by the rule as placed. The approved turret's mound is an orb cut off
 * 0.42 of the way down; its brow a shell open 0.55 of a turn and 0.48
 * deep.
 */
const shellOf = (rule, r, { round = 1, down = 1 } = {}, placement = {}) => {
  const window = { phiLength: TAU * round, thetaLength: Math.PI * down };
  const [w, h] = rule.orb(r, placement, window);
  return new THREE.SphereGeometry(r, w, h, 0, window.phiLength, 0, window.thetaLength);
};
/** A patch of a sphere: `r` over the window `phi` and `theta`, each [start, length], cut by the rule as placed. */
const patchOf = (rule, r, { phi, theta }, placement = {}) => {
  const window = { phiStart: phi[0], phiLength: phi[1], thetaStart: theta[0], thetaLength: theta[1] };
  const [w, h] = rule.orb(r, placement, window);
  return new THREE.SphereGeometry(r, w, h, phi[0], phi[1], theta[0], theta[1]);
};
/** A spine: a cone of `facets` sides, apex at +Y until the caller rakes it — a section's count, or `cone`'s. */
const spike = (r, length, facets) => cyl(0, r, length, facets);
/** A cone cut by the rule at its base, `tip` wide at the point. */
const cone = (rule, r, length, placement, tip = 0) =>
  cyl(tip, r, length, rule.cyl(tip, r, length, placement));
/** A cone whose count a script may name only as a section of the rule's; unnamed, it is the rule's. */
const spikeOf = (rule, name, r, length, facets, placement, tip = 0) =>
  facets === undefined
    ? cone(rule, r, length, placement, tip)
    : cyl(tip, r, length, section(name, facets));
/**
 * A torus's two counts, [radial, tubular] as the kit's `torus` takes them:
 * the ring the rule's as placed, and the tube the rule's too — or the
 * section a script names in `facets`, one number, the tube's. Block 2c
 * keeps the structures' five-sided tubes as pentagons (the Bastion's seam
 * rings, lips and pipes, the Turret's collar, the Foundry's launch mouth),
 * so a script keeps a five there and the ring still goes to the rule; a
 * pair `[radial, tubular]` is the rule's since #919 and is refused.
 */
function torusOf(rule, name, R, tube, facets, placement, arc = TAU) {
  if (Array.isArray(facets))
    throw new Error(
      `${name}: \`facets\` [radial, tubular] is the rule's since #919 — name the tube's section alone, as a number (directorate.mjs \`cut\`)`
    );
  const [radial, tubular] = rule.torus(R, tube, placement, arc);
  return [facets === undefined ? radial : section(name, facets), tubular];
}

/**
 * Refuse a mirrored pair: nothing on this navy is symmetrical. `tol` is
 * half a metre in the frame the spots are given in — the kit's metres for
 * a hull built in them, and a hull's own units for a shared-kind export
 * built in *its* frame, where the Submersible drew 95 m in 4.53 units
 * until #2027 rebuilt it in metres and half a unit was ten metres (#649).
 */
function refuseMirror(what, spots, tol = 0.5) {
  for (let i = 0; i < spots.length; i++)
    for (let j = i + 1; j < spots.length; j++) {
      const [, ax, ay, az] = spots[i];
      const [, bx, by, bz] = spots[j];
      if (Math.abs(ax - bx) < tol && Math.abs(ay - by) < tol && Math.abs(az + bz) < tol)
        throw new Error(`${what}: ${spots[i][0]} and ${spots[j][0]} mirror — nothing here does`);
    }
}

/**
 * Refuse a spot that answers one across the keel: two on opposite sides
 * within `apart` of each other along the hull read as a pair from above
 * whatever their beams, which `refuseMirror`'s half metre lets through —
 * the Corvette's first marks were 1.4 and 2.0 m apart on 1.5 m pads and
 * read as two pairs on the lit sheet (#2026). A spot on the keel answers
 * nothing.
 */
function refuseAnswer(what, spots, apart) {
  for (let i = 0; i < spots.length; i++)
    for (let j = i + 1; j < spots.length; j++) {
      const [, ax, , az] = spots[i];
      const [, bx, , bz] = spots[j];
      const run = Math.abs(ax - bx);
      if (az * bz < 0 && run < apart)
        throw new Error(
          `${what}: ${spots[i][0]} and ${spots[j][0]} stand ${run.toFixed(2)} apart along ` +
            `the hull, across the keel — under ${apart}, a pair from above`
        );
    }
}

/**
 * Stations for a run of tergites: the kit's `segmentSeries` with the
 * Directorate's section — plates wider than they are long and far wider
 * than tall, the Dredge's 17 × 10 × 26 as it was ported — so a hull passes
 * only its length and its count. Stern first, which is the order the Dredge
 * and the Precentor number them in.
 */
export const segmentSeries = (opts) => series({ section: [0.6, 1.5], ...opts });

/**
 * The tergite ridge as the Dredge draws it: an orb `at` of the plate's
 * half-length from its centre, `size` of the plate's [sx, sy, sz], stood
 * `lift` up. One value, read by `tergites` to build the ridge and by
 * `plateEdgePhotophores` to keep a lamp out from under it (#890).
 */
export const TERGITE_RIDGE = { at: -0.75, size: [0.25, 1.125, 0.92], lift: 0.5 };

/**
 * The pale edge on a heavy lip (#2248): an orb inside the lip's own, `long` of
 * its length, `tall` of its height and exactly its beam. So it stands proud
 * along the back as a line a seventh of the lip wide, and runs into the lip at
 * each flank, where the hull's outline is.
 */
export const TERGITE_CREST = { long: 0.5, tall: 1.035 };

/**
 * The tergites: a squashed orb per `[x, sx, sy, sz]` station, alternating the
 * `violet` and the `red` role from the stern, with a lip and a spine each. A
 * hull's `red` is its black shell (`hullSkins`).
 *
 * `lip` is where the plates overlap. `'seam'` is the Chorister's and the
 * Precentor's: a smaller dark orb sunk at the forward end, reading as the
 * shadow line under the plate ahead. `'ridge'` is the Dredge's: a dark orb at
 * the aft edge standing *proud* of the plate, the raised trailing lip of a
 * heavier carapace. `'none'` for a hull whose plates butt.
 *
 * `lip` among the skins is what the lip is clad in, `black` unless a hull says
 * otherwise. A hull whose lip is a thin ridge clads the whole of it in its pale
 * edge; one whose lip is a seam or the Dredge's heavy ridge leaves it black and
 * passes `edge`, the finish of a thin line along its crest (`TERGITE_CREST`,
 * #2248): painted whole, a lip that wide is a pale collar and not an edge.
 * `crests` names the plates whose lip carries one, all of them by default. A lip
 * the plate ahead almost buries is left out, since a line along it surfaces in
 * scraps.
 *
 * `spines` puts one spine off each plate — alternating sides from starboard,
 * alternating between the two `lengths`, all raked forward by `rake`, each
 * `offsets[0]` metres off the keel on the even plates and `offsets[1]` on the
 * odd — which is the regimented asymmetry the navy is built on. Two constant
 * offsets rather than a fraction of each plate's beam: the Dredge's stand 5 m
 * and 6 m out on plates that run from 15.5 m to 23.5 m of half-beam, so a
 * spine is not further out on a wider plate (#630 F5). Omit for a smooth
 * back.
 *
 * `seam` shapes the `'seam'` lip: its centre `at` of the half-length forward
 * of the plate's, and its `size` as fractions of the plate's `[sx, sy, sz]`.
 * The defaults are the Chorister's seam as its approved binary carries it.
 * The Precentor's ported plates carried a heavier one — 0.35 long at 0.8 and
 * 0.7 tall, a lip that stands a little proud of its plate above and below
 * rather than shading under the plate ahead — and the hull passed it (#638).
 * That 0.7 was of the *half-beam*, which is what `tallOf: 'beam'` says: read
 * the height fraction against `sz` rather than `sy`. It was written as
 * `0.7 / 0.65` against `sy` instead, exact only while every station on that
 * hull kept `sy = 0.65 · sz`, and silently wrong the first time one of them
 * was redrawn (#646). The Verger's rib passes `tallOf: 'beam'` still. The
 * Precentor's redraw (#2066) keeps the rib's length and station and states
 * its height against `sy`, 1.08 of it, on plates 0.56 as tall as they are
 * wide.
 *
 * `ridge` shapes the `'ridge'` lip the same way: its centre `at` of the
 * half-length from the plate's (aft when negative), its `size` as fractions
 * of `[sx, sy, sz]`, and its `lift` above the hull axis in metres. The
 * defaults are the Dredge's ridge exactly, so the Dredge passes nothing. The
 * Thurible's trailing lip is the same orb drawn lower — 0.8 of the plate's
 * height rather than 1.125 — because a lip that tops the dome behind it is
 * a collar, not an edge (#785).
 *
 * `first` numbers the plates from somewhere other than 0, so a hull whose
 * plates are at two scales — the Thurible's shield over its tail, until
 * #2027 drew that hull as one series — can draw
 * the series in two or three calls with different lips and keep one run of
 * names and one violet-red alternation. Stern first, still.
 *
 * `y` lifts the whole series off the hull axis: the plates' own axis, and
 * the lip's `lift` is measured from it. Every hull before the Directorate
 * Harvester's redraw (#2027) is its carapace and passes none; that one
 * lays a carapace over a cargo gut whose axis is the hull's, 2.6 m under
 * the plates'. `tergiteCrown` and `tergiteFlank` answer for a series on
 * the axis, so a lifted hull adds `y` to the one and takes it from the
 * height it asks the other at.
 *
 * A station is the orb's *scale*, not its bounding box. A low-facet sphere
 * never reaches its radius on every axis — an `orb(14, 7)` stops at 0.975 of
 * sx and 0.950 of sz — so a station read off a box is a few percent short,
 * and every fraction hung on it then comes out a few percent long (#630,
 * the second pass).
 */
export function tergites(root, { violet, red, black, lip: lipSkin = black, edge = null }, opts) {
  const { segments, lip = 'seam', seam = {}, ridge = {}, spines, first = 0, y = 0 } = opts;
  const { crests = segments.map((_, k) => first + k), cut: rule = METRE } = opts;
  noCount('tergites', opts, 'facets');
  noCount('tergites: ridge', ridge, 'facets');
  const { at: seamAt = 0.85, size: seamSize = [0.3, 0.95, 0.9], tallOf = 'height' } = seam;
  const { at: ridgeAt, size: ridgeSize, lift: ridgeLift } = { ...TERGITE_RIDGE, ...ridge };
  if (tallOf !== 'height' && tallOf !== 'beam')
    throw new Error(`tergites: seam.tallOf is '${tallOf}' — 'height' (sy) or 'beam' (sz)`);
  // A pale crest along a heavy lip, never past its beam, so the plan does not move.
  const crest = (i, at, [sx, sy, sz]) => {
    if (!edge || !crests.includes(i)) return;
    const s = [TERGITE_CREST.long * sx, TERGITE_CREST.tall * sy, sz];
    add(root, `tergite_crest_${i}`, orb(rule, s), edge, at, [0, 0, 0], s);
  };
  segments.forEach(([x, sx, sy, sz], k) => {
    const i = first + k;
    const plate = [sx, sy, sz];
    add(root, `tergite_${i}`, orb(rule, plate), i % 2 ? red : violet, [x, y, 0], [0, 0, 0], plate);
    if (lip === 'seam') {
      const s = [seamSize[0] * sx, seamSize[1] * (tallOf === 'beam' ? sz : sy), seamSize[2] * sz];
      const at = [x + seamAt * sx, y, 0];
      add(root, `tergite_seam_${i}`, orb(rule, s), lipSkin, at, [0, 0, 0], s);
      crest(i, at, s);
    } else if (lip === 'ridge') {
      const s = [ridgeSize[0] * sx, ridgeSize[1] * sy, ridgeSize[2] * sz];
      const at = [x + ridgeAt * sx, y + ridgeLift, 0];
      add(root, `tergite_ridge_${i}`, orb(rule, s), lipSkin, at, [0, 0, 0], s);
      crest(i, at, s);
    }
    if (spines) {
      const { lengths = [7, 10], r = 1.2, rake = -0.3, offsets = [5, 6] } = spines;
      const sgn = i % 2 ? -1 : 1;
      add(root, `tergite_spine_${i}`, cone(rule, r, lengths[i % lengths.length]), black, [
        x + 2,
        y + sy + 2,
        sgn * offsets[i % offsets.length],
      ], [0, 0, rake]);
    }
  });
}

/** The rostrum: a faceted cone ahead of the first plate, apex at `tip`. */
export function rostrum(root, red, opts) {
  const { tip, r, length, cut: rule = METRE } = opts;
  noCount('rostrum', opts, 'facets');
  add(root, 'rostrum', cone(rule, r, length), red, [tip - length / 2, 0, 0], [0, 0, -Math.PI / 2]);
}

/**
 * The telson: a cone astern with its base ring at `tip` — the sternmost
 * point of the hull — and its apex `length` forward, buried in the last
 * plate, so the stern is a blunt transom `2r` across; and the pair of tail
 * spines off it, each centred at `[x, y, ±z]` with its base aft and outboard
 * and its point forward and inboard, `splay` radians off the keel.
 *
 * Both cones go base-aft, point-forward: `cyl(0, r, …)` puts the apex at +X
 * after the −π/2 roll, as `rostrum` does. The first transcription had both
 * the other way round — the point at the stern — and every gate passed,
 * because a cone's bounding box is the same end for end; the approved Dredge
 * and Precentor both draw them this way (#630, beyond F1–F5).
 */
export function telson(root, { violet, black }, opts) {
  const { tip, r, length, tailSpines, cut: rule = METRE } = opts;
  noCount('telson', opts, 'facets');
  add(root, 'telson', cone(rule, r, length), violet, [tip + length / 2, 0, 0], [0, 0, -Math.PI / 2]);
  if (tailSpines) {
    const { x, y = 1, z, r: sr, length: sl, splay = 0.4 } = tailSpines;
    const five = section('tail_spine', 5);
    bothSides((side, sgn) =>
      add(root, `tail_spine_${side}`, spike(sr, sl, five), black, [x, y, sgn * z], [0, sgn * splay, -Math.PI / 2])
    );
  }
}

/**
 * Walking limbs, folded under the flanks: two ranks of black legs at
 * `xs`, athwartships and folded down by `fold` radians. Matched ranks are
 * this navy's regimentation, and the one place a mirrored pair is the rule.
 *
 * `r` is one radius or `[root, tip]`: the Precentor's ported limbs tapered
 * from 0.7 m at the flank to 0.5 m at the tip over 7 m (#638) — a taper a
 * bounding box cannot show, as `claw` says of the Dredge's; the first port
 * matched their boxes to the centimetre with a straight 6.9 m leg at a
 * shallower fold and a sixth more surface. Its redraw (#2066) tapers from
 * 0.66 m to 0.47 m over 7 m.
 *
 * The tip is the cylinder's +Y end, laid athwartships by a quarter turn
 * about X and folded forward by `fold` about Z. The port rank is the
 * starboard rank's mirror across the keel, and the mirror of an XYZ Euler
 * across the XY plane negates its X and Y angles and keeps Z (`flank` in
 * kit.mjs says the same of the export's x) — so it is the quarter turn that
 * changes sign a side, and the fold does not. The approved exports had it
 * the other way about, `[π/2, 0, ∓fold]`: the same six lines in plan, so
 * nothing at 4 px/m showed it, but the port rank's taper ran backwards —
 * roots outboard, tips at the flank — the starboard rank turned over
 * rather than mirrored. Both ports reproduced that, as a port must; #645
 * corrected it here, in the builder, so the module cannot draw a pair that
 * does not mirror.
 *
 * `rim(x, y)`, when given, seats each limb's root `sink` inside the flank
 * it finds there instead of reading `z` — the Thurible's shield was 16 m of
 * half-beam under one limb station and 22 under the next, and one `z`
 * rooted a limb in water at one end of the rank or buried it whole at the
 * other (#785). The Precentor passes one since #2066, for a rank whose
 * plates are three different beams, and the Chorister and the Verger
 * since #2270, each its `lappedShell`'s `flank`.
 */
export function limbs(root, steel, opts) {
  const { xs, y, z, r = 0.6, length = 6, fold = 0.45, rim, sink = 0.8, cut: rule = METRE } = opts;
  const [rootR, tipR] = Array.isArray(r) ? r : [r, r];
  const sides = rule.cyl(tipR, rootR, length);
  // A limb's centre is `x`; its root, half a length back along the fold,
  // is where the flank is asked. `rim` given, `z` is not read.
  const centreZ = (x) => {
    if (!rim) return z;
    const flank = rim(x - (length / 2) * Math.sin(fold), y);
    if (flank <= sink) throw new Error(`limb: no shell to root in at x = ${x}, y = ${y}`);
    return flank - sink + (length / 2) * Math.cos(fold);
  };
  bothSides((side, sgn) =>
    xs.forEach((x, i) =>
      add(root, `limb_${side}${i}`, cyl(tipR, rootR, length, sides), steel, [x, y, sgn * centreZ(x)], [
        (sgn * Math.PI) / 2,
        0,
        -fold,
      ])
    )
  );
}

/**
 * Dorsal spines along the back, `[x, y, z, length]` each, all raked forward
 * by `rake`. The hull alternates their sides; the builder holds the rake.
 * `facets` is the cone's cut, and five is the default because five is what
 * both approved hulls with a dorsal rank have — the Precentor and the
 * Chorister — and this builder has no third caller to want six (#638, #646).
 * A section only, since #919 (`section`): five keeps at any size.
 */
export function dorsalSpines(root, black, { spines, r = 0.7, rake = -0.3, facets = 5 }) {
  refuseMirror('dorsal_spine', spines.map((s, i) => [i, ...s]));
  spines.forEach(([x, y, z, length], i) =>
    add(root, `dorsal_spine_${i}`, spike(r, length, section('dorsal_spine', facets)), black, [x, y, z], [0, 0, rake])
  );
}

/**
 * The strength a pad's light is drawn up to when it is split into points. A
 * lamp rests at white along the navy's glow from 1.86 (glow.ts `lampCoreRest`,
 * `#C2465E` at 0.539 in its brightest channel), so a point at 1.7 is within a
 * tenth of as bright as one can be.
 */
const POINT_STRENGTH = 1.7;

/**
 * A light as this navy's hulls draw one (#2248): three small points in a short
 * rank where one square pad stood, and together exactly the pad's light. The
 * light is held, area times strength, because a hull's lamps are its SIG
 * (graphics-standards.md gate 3) and a change of finish is not a change of
 * loudness. So a pad burning at 1 becomes three points at 1.7, each 0.44 of its
 * side. A lamp already brighter than that keeps its strength, and the pad's area
 * is shared out in thirds. A point is as flat for its width as the pads were
 * (0.4 m on 1.4), because a tilted box is lit on its sides too: drawn twice as
 * thick, the same faces gave out a tenth to a fifth more from above.
 *
 * `size` and `depth` are the pad's, `strength` its lamp's. `shell` is the run of
 * plates the light lies on, as `tergites` takes them, and the rank follows the
 * contour of the plate under its middle, so its three points stand level and at
 * one tilt. On a hull in lapped plates `shell` is its `lappedShell` (#2268): the
 * rank runs along the plate under it at one share of that plate's beam, and the
 * builders that lay it hold it to one plate's skin, clear of every lip. Run straight, or along the rim, the outer two climb off the band the
 * middle lies on: at 0.7 of the beam they stood at 47 to 62° where a pad's tilt
 * is about 25. A pad longer athwart lays its rank athwart, and so does a light
 * `across` names, where the shell is short fore and aft: a tail segment, a lip.
 * `pitch` closes a rank up where the shell between two lips is short, as on the
 * Dredge, and `count: 1` draws one point with the whole light where the lamp
 * stands on something smaller than a rank, as on the Acolyte's knees. Returns
 * what `photophores` and the ranks below take as `points`, and the `strength` to
 * light them at.
 */
export function pointRank(opts) {
  const { size, depth = size, strength = 1, shell = [], pitch, count = 3, across = [] } = opts;
  if (count !== 1 && count !== 3) throw new Error(`pointRank: a light is 1 point or 3, not ${count}`);
  const pad = size * depth;
  const lit = Math.max(strength, POINT_STRENGTH);
  const side = Math.sqrt((pad * strength) / (count * lit));
  return {
    side,
    h: 0.3 * side,
    sink: 0.1 * side,
    pitch: pitch ?? 0.9 * Math.sqrt(pad),
    athwart: (name) => depth > size || across.includes(name),
    strength: lit,
    shell,
    count,
  };
}

/**
 * How far out on its plate the flat crown of a tergite reaches, as a share of
 * the plate's plan: an orb seven facets down turns its first corner at
 * sin(180° / 7). A light inside it lies nearly level whichever way its rank runs.
 */
const CROWN = 0.44;

/**
 * The three spots of one light, foremost first: its middle, and a point `pitch`
 * either way along the contour of the plate it lies on. On the crown, and off any
 * plate, the rank runs along the keel. The foremost keeps the light's own name,
 * because a searchlight starts at a named lamp and the bow's is the foremost its
 * hull draws (packages/frontend/src/game/hullLampSeats.ts).
 */
function pointsOf({ pitch, athwart, shell, count }, [name, x, y, z, ...rot]) {
  if (count === 1) return [[name, x, y, z, ...rot]];
  const named = (stations) =>
    stations.map(([at, beam], i) => [`${name}${['', '_mid', '_aft'][i]}`, at, y, beam, ...rot]);
  if (athwart(name)) return named([1, 0, -1].map((k) => [x, z + k * pitch]));
  // A lapped shell knows its own plates, and lays the rank along the one under it.
  if (shell.lapped) return named(shell.rank(x, z, pitch));
  const outOn = ([cx, sx, , sz]) => Math.hypot((x - cx) / sx, z / sz);
  const topOn = (plate) => plate[2] * Math.sqrt(Math.max(0, 1 - outOn(plate) ** 2));
  const under = shell.reduce((a, b) => (a && topOn(a) >= topOn(b) ? a : b), null);
  const out = under ? outOn(under) : 0;
  if (out < CROWN || out >= 1) return named([1, 0, -1].map((k) => [x + k * pitch, z]));
  const [cx, sx, , sz] = under;
  const from = Math.atan2(z / sz, (x - cx) / sx);
  const contour = (a) => [cx + sx * out * Math.cos(a), sz * out * Math.sin(a)];
  const along = (way) => {
    let [lo, hi] = [0, Math.PI / 2];
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const [px, pz] = contour(from + way * mid);
      if (Math.hypot(px - x, pz - z) < pitch) lo = mid;
      else hi = mid;
    }
    return contour(from + way * lo);
  };
  const [fore, aft] = [along(1), along(-1)].sort((a, b) => b[0] - a[0]);
  return named([fore, [x, z], aft]);
}

/**
 * Photophores: flat crimson boxes, one each at `[name, x, y, z]`, on an
 * upward face. A mirrored pair is refused — a pattern that repeats on
 * neither side is the Block 2 rule, and the Chorister's four-and-one is it.
 *
 * A fifth element, `[a, b, c]`, is the mark's own XYZ Euler in place of
 * the rank's `yaw` — for a mark laid on a slope rather than a crown, as
 * `rimPhotophores` laid the Thurible's on its shield's flank (#785). A
 * spot without one lies flat, as every rank before it did.
 *
 * `rest` names the parts the marks lie on — the Dredge's plates and
 * ridges — and with it each spot's height is a seed rather than a station:
 * the mark is dropped onto whichever of those parts is on top under its
 * (x, z), its bottom face on the facet and tilted with it (kit.mjs `seat`,
 * `drop`), so a mark whose file put it a metre and a half over its plate
 * comes down onto the plate (#894). A spot's own Euler is then the facet's.
 * `sink` runs the mark's underside that far into the facet — the rim
 * rule's 0.15, which `rimPhotophores` passes with `rest` (#907) — and is
 * nothing by default, the Dredge's lamps lying on their plates. Without
 * `rest` the marks lie where the spots say, as every rank before the
 * Dredge's still does.
 *
 * `apart` is a distance along the hull, in the frame the spots are given
 * in: with it, a mark closer than that to one on the other side of the
 * keel is refused too (`refuseAnswer`). Off by default — every rank before
 * the Corvette's answers to `refuseMirror` alone, and its tolerance is
 * theirs.
 *
 * `points` lays a rank of three small points for each spot in place of one pad
 * (`pointRank`, #2248). `apart` is read on the spots, which are the ranks'
 * middles, since what must not answer across the keel is a light and three points
 * are one. A mirrored pair is refused on the points as laid.
 *
 * On a lapped shell (`pointRank` `shell`, a `lappedShell`) a light is also
 * refused unless all three of its points lie on the skin of one plate: not on
 * a lip, not under the lip ahead, not across a join (#2268). The mock-up of
 * that shell had one mostly under a lip, which no reading caught. A station
 * a hull types is the hull's to move, so this refuses and says why; the ranks
 * laid by a rule (`rimPhotophores`, `plateEdgePhotophores`) move theirs.
 */
export function photophores(root, crimson, opts) {
  const { spots, yaw = 0, rest, apart, points } = opts;
  if (points && !rest) throw new Error('photophore: a rank of points needs `rest`, the shell it lies on');
  const { size = 1.1, h = 0.4, sink = 0, depth } = points
    ? { size: points.side, h: points.h, sink: points.sink }
    : opts;
  const laid = points ? spots.flatMap((spot) => pointsOf(points, spot)) : spots;
  refuseMirror('photophore', laid);
  if (apart) refuseAnswer('photophore', spots, apart);
  if (points?.shell?.lapped)
    for (const spot of spots) {
      const why = points.shell.clear(pointsOf(points, spot).map(([, x, , z]) => [x, z]), points.side);
      if (why)
        throw new Error(
          `${spot[0]}: a light lies on the skin of one plate, and ${why} — \`deck\` gives the run that shows (\`lappedShell\`)`
        );
    }
  laid.forEach(([name, x, y, z, rot]) => {
    const on = rest && seat(root, rest, [x, y, z], { stand: h / 2, sink, drop: true });
    add(
      root,
      name,
      box(size, h, depth ?? size),
      crimson,
      on ? on.at : [x, y, z],
      on ? on.rot : (rot ?? [0, yaw, 0])
    );
  });
}

/**
 * The Dredge's rule for a lit carapace: a rank of photophores along every
 * plate's edge, each rank starting `start` of the plate's half-length from
 * its centre and running aft-to-forward at `pitch` of it, sitting at `y` of
 * the plate's height and `z` of its beam — on the shell where it faces up.
 * Starboard carries `starboard.count` on every plate; port `port.count` on
 * every `port.every`-th plate only. Regimented, and never symmetric.
 *
 * The station is where a lamp is *sought*, not where it is put. The plate
 * is a low-facet orb, and `y` of its height at `z` of its beam is on its
 * ideal ellipsoid only at one station along it — the approved file laid
 * every lamp at those fractions, and of the eighteen the ridge rule left
 * alone, twelve stood 0.17 to 1.71 m over the facet under them and six
 * were sunk up to a decimetre into it, since the shell falls away from
 * the ellipsoid toward each plate's ends (#894, from #890's review). So
 * each lamp is dropped onto the shell at its station: the facet straight
 * under it, of whichever plate or ridge is on top there (`first` numbers
 * them as `tergites` does), the lamp's bottom face laid on that facet
 * and tilted with it, half its height proud (kit.mjs
 * `seat`, `drop`). The rank still runs the plate's edge at the file's
 * stations and beams, and every lamp in it rests on the shell — the
 * first of plate 4's starboard rank on plate 3, which stands over that
 * station.
 *
 * Plates overlap, and the plate ahead carries a raised ridge over its aft
 * end that can stand over the last lamp of the rank behind it — three of
 * the Dredge's twenty-one sat so, and a top-down map never saw them.
 * `ridge` is that ridge as `tergites` draws it (`TERGITE_RIDGE`, any field
 * overridable): given it, a lamp whose station falls under the ridge ahead
 * rides on that ridge's crown instead, at the lamp's own beam, so the row
 * still runs the plate's edge and every lamp in it faces up
 * (docs/models-plan.md §3.2 rule 5, #890). The test is the ridge's own
 * ellipsoid at the lamp's station; the lamp keeps its name and its size,
 * and is seated on `tergite_ridge_{i+1}` the same way — on the facet it
 * stands on, since the ridge is a low-facet orb too and a lamp set on its
 * ideal surface floats half a metre over the chord (#890). Without `ridge`
 * the rank is laid on the plates as the file laid it, lamps under ridges
 * and all.
 *
 * `points` lays each lamp as three (`pointRank`, #2248), and the ridge ahead
 * lifts the three together. A side may give a `z` of its own, and a mirrored
 * point is refused. `apart` also refuses two lamps on opposite sides within that
 * many metres of each other along the hull, as `photophores` does.
 *
 * On a lapped shell (`points.shell`, a `lappedShell`, #2268) `segments` and
 * `first` are the shell's unless given, the lamps rest on its parts, and `ridge`
 * is not read: a lapped plate's lip is its own after edge, which a lamp never
 * rides. A lamp the rule lands on a lip, under the lip ahead or across a join
 * stands instead at the nearest station on its beam that is clear, aft to
 * starboard and forward to port (`berth`).
 */
export function plateEdgePhotophores(root, crimson, opts) {
  const {
    starboard = { count: 3, start: -0.5, pitch: 0.45 },
    port = { count: 2, start: -0.3, pitch: 0.55, every: 2 },
    y = 0.72,
    z = 0.66,
    size = 1.4,
    ridge,
    points,
    apart,
  } = opts;
  // A lapped shell brings its own stations, numbering and parts (#2268). A
  // shield among its stations is no plate with an edge, and carries no rank.
  const lapped = points?.shell?.lapped ? points.shell : null;
  const { first = lapped?.first ?? 0 } = opts;
  const stations = opts.segments ?? lapped?.segments;
  const wide = points ? points.side : size;
  const h = points ? points.h : 0.4;
  const sink = points ? points.sink : 0;
  const ahead = ridge && { ...TERGITE_RIDGE, ...ridge };
  // The carapace as a whole: plates overlap, and at a station where the
  // plate behind stands over this one's aft end the lamp rests on the one
  // that is on top, still at its own station.
  const lipOf = (i) =>
    [`tergite_ridge_${i}`, `tergite_crest_${i}`].filter((part) => root.getObjectByName(part));
  const segments = stations.map((station) => (Array.isArray(station) ? station : null));
  const shell = lapped
    ? lapped.rest
    : segments.flatMap((_, k) => [`tergite_${first + k}`, ...(ahead ? lipOf(first + k) : [])]);
  const spots = [];
  const laid = [];
  segments.forEach((station, k) => {
    if (!station) return;
    const [x, sx, sy, sz] = station;
    const i = first + k;
    const rank = (side, sgn, { count, start, pitch, z: beam = z }) => {
      for (let j = 0; j < count; j++) {
        const name = `photophore_${side}_${i}${j}`;
        let seed = [x + (start + pitch * j) * sx, y * sy, sgn * beam * sz];
        let on = shell;
        if (lapped) seed[0] = lapped.berth(seed[0], () => seed[2], points, 6, name);
        if (ahead && !lapped && k + 1 < segments.length) {
          const [nx, nsx, nsy, nsz] = segments[k + 1];
          const cx = nx + ahead.at * nsx;
          const [a, b, c] = [ahead.size[0] * nsx, ahead.size[1] * nsy, ahead.size[2] * nsz];
          const u = ((seed[0] - cx) / a) ** 2 + (seed[2] / c) ** 2;
          if (u < 1 && ahead.lift + b * Math.sqrt(1 - u) > seed[1] - h / 2) {
            seed = [cx, seed[1], seed[2]];
            on = lipOf(i + 1);
          }
        }
        // What the ridge ahead lifts is the light, so its three points ride there together.
        const lamps = points ? pointsOf(points, [name, ...seed]) : [[name, ...seed]];
        spots.push([name, ...seed]);
        laid.push(...lamps);
        for (const [lamp, ...from] of lamps) {
          const { at, rot } = seat(root, on, from, { stand: h / 2, sink, drop: true });
          add(root, lamp, box(wide, h, wide), crimson, at, rot);
        }
      }
    };
    rank('s', 1, starboard);
    if (i % (port.every ?? 1) === 0) rank('p', -1, port);
  });
  refuseMirror('photophore', laid);
  if (apart) refuseAnswer('photophore', spots, apart);
}

/**
 * The bladder dome: the pressure bladder showing through the middle plate as
 * a paler dome — off the centreline, as the Chorister's is, because a grown
 * thing is not centred.
 */
export function bladderDome(root, violet, opts) {
  const { x, y, z, r, squash = 0.64, stretch = 1.1, cut: rule = METRE } = opts;
  const s = [r, r * squash, r * stretch];
  add(root, 'bladder_dome', orb(rule, s), violet, [x, y, z], [0, 0, 0], s);
}

/**
 * The listening dome: a studded red orb — `studs.count` spines in a ring
 * `studs.radius` out from its centre, each tilted outward by `studs.tilt` —
 * with a smaller violet dome behind it. The Precentor's ears, and the
 * Cantor's.
 *
 * `ry` is the dome's half-height in metres and `aft.ry` the aft dome's;
 * `studs.radius` and `studs.lift` place the ring in metres, out from the
 * dome's centre and up from it. All three are typed numbers because the
 * Precentor's ported dome's were: 5.5 m by 4.2 m with six spines 3.2 m out
 * and 3.4 m up, and an aft dome 2.6 m by 2.2 m, all as typed under that
 * script's root scale of 0.9375 (the dome 10.00 m across and 7.88 m tall
 * as built). The fractions of `r` that
 * once stood behind them — squash 0.76, ring 0.58, height 0.81 — are gone:
 * they were a back-solve from that one dome, they missed it, and the hull
 * passed the metres over the top of them (#638, #646). Its redraw (#2066)
 * types its own: 5 m by 4 m with the spines 3 m out and 3.4 m up, and an
 * aft dome 2.4 m by 2 m. `studs.facets` is the spines' cut, five as the
 * ported dome cut them.
 *
 * `crown` lights the dome: `dome_crown`, a squashed orb in `crimson` of
 * `crown.r` across and `crown.ry` tall, seated `crown.sink` into the dome's
 * top so its upper half stands proud — a lit boss on the crown, facing
 * straight up where the chart's bake can see it. The Verger's (#783), whose
 * block lights "the dome" at rest and which needs one unoccluded upward
 * emitter (docs/models-plan.md §3.2, rule 5); the Precentor's dome is dark
 * and passes none, and its output is unchanged.
 */
export function listeningDome(root, { red, violet, black, crimson }, opts) {
  const { x, y, z = 0, r, ry, studs = {}, aft, crown, cut: rule = METRE } = opts;
  const { count = 6, tilt = 0.5, length = 3.2, r: sr = 0.5, phase = 0.4 } = studs;
  const { facets = 5, radius, lift } = studs;
  add(root, 'dome', orb(rule, [r, ry, r]), red, [x, y, z], [0, 0, 0], [r, ry, r]);
  for (let i = 0; i < count; i++) {
    const a = phase + (i * 2 * Math.PI) / count;
    add(root, `dome_spine_${i}`, spike(sr, length, section('dome_spine', facets)), black, [
      x + radius * Math.cos(a),
      y + lift,
      z + radius * Math.sin(a),
    ], [tilt * Math.sin(a), 0, -tilt * Math.cos(a)]);
  }
  if (aft) {
    const s = [aft.r, aft.ry ?? aft.r * 0.85, aft.r];
    add(root, 'dome_aft', orb(rule, s), violet, [aft.x, aft.y, aft.z], [0, 0, 0], s);
  }
  if (crown) {
    const { r: cr, ry: cry = cr * 0.4, sink = 0.3 } = crown;
    const s = [cr, cry, cr];
    add(root, 'dome_crown', orb(rule, s), crimson, [x, y + ry - sink, z], [0, 0, 0], s);
  }
}

/**
 * The hydrophone array athwartships: a boom across the beam at `[x, y]`
 * with a sleeve where it passes the body, a rank of hydrophone spines each
 * side stepping outward at `pitch` — alternating between the two `lengths`,
 * each in its socket — and a tip spike at each end. `port` and `starboard`
 * are the rank sizes and must differ: the Precentor's starboard rank is
 * one longer, and a hull whose ranks match is not this navy's.
 *
 * The tip spike stands *beyond* `halfSpan` rather than straddling it, so
 * the array's span is the boom plus both tips. The Precentor's block names
 * no span. The model the port transcribed drew a 36 m boom and two 4 m
 * spikes, 44 m, under a root scale that made them 41.25 m; since #2066 the
 * hull draws a 40.6 m boom and two 3.7 m spikes, 48.0 m. Seating the
 * spikes on the boom's end instead would cost the hull a spike's length of
 * beam — enough to move a plan outline, on a hull whose plan is a cross.
 *
 * The rank stands or lies. Without `lay` each spine stands on the boom,
 * canted `cant` radians outboard with its point 0.15 rad astern of
 * upright, its centre `seat` above the boom's axis in metres, alternating
 * as `lengths` do. `seat` is given rather than ruled, as `sleeveR`, the
 * sleeve's radius, is: the rules that stood behind them missed the model
 * the port transcribed, whose rank sat at 3 m and 3.7 m — the short
 * spine's base on the boom's axis, the long one's 5 cm under it, which is
 * not the socket's height plus half the spine — round a sleeve of exactly
 * 1.9, which `r · 1.46` transcribed 2 mm short (#638, #646). No hull has
 * stood its rank since #2066.
 *
 * `lay` lays the rank over (#2066, the Precentor's redraw), as `antenna`'s
 * `comb` laid the same spines along the Verger's whip: a spine stood up on
 * a boom is a dot from above and one laid over is a tooth in the plan, so
 * a rank laid over is a comb the chart can draw. `lay.rake` is radians
 * from upright toward the bow and `lay.splay` radians outboard of dead
 * ahead in plan, the same either side, so each rank's teeth lie parallel
 * and the two ranks open away from the keel. Each spine's base is on the
 * boom's axis at its station, and `seat` and `cant` are not read.
 *
 * `hr` is the spine's radius, one number or `[root, tip]`. One number is
 * a cone to a point. A laid spine wants a blunt tip: drawn to a point it is
 * under a pixel wide for its last metre on the 4 px/m map, its tip bakes as
 * a speck apart from it, and the silhouette law's measure counts a speck
 * as a piece of its own.
 *
 * `socket` is the socket's `{ size: [length, height, beam], lift }`,
 * `lift` its centre above the boom's axis, and `sleeve` the sleeve's
 * length across the beam. The defaults are the ported model's as typed:
 * a socket 1.6 m square and 1.2 m tall with its centre 0.9 m up, and a 6 m
 * sleeve, which its root scale of 0.9375 built as 1.50 m, 1.13 m and
 * 5.63 m.
 * They are options because of what the measure does with width: a part
 * under 3 % of the hull's length across from above is read as a limb and
 * one over it as body (docs/factions.md, "The bands, and how each is
 * read"). A boom the hull wants read as its arms is drawn slimmer than
 * that, with sockets no wider than the boom and teeth slim enough at the
 * root that boom and tooth together are not a lump. And a wider shell
 * wants a longer sleeve: the Precentor's was 11 m on an orb 15.3 m across,
 * where the ported model's was 5.6 m on one 10.2 m across. On a lapped
 * plate, whose back falls away faster than an orb's, it is 5.6 m (#2270):
 * longer, its ends hung clear of the back.
 */
export function arrayBoom(root, { steel, black, red }, opts) {
  const { x, y, halfSpan, r = 1.3, starboard = 6, port = 5, z0 = 5, pitch = 2.6 } = opts;
  const { lengths = [6, 7.5], hr = 0.9, cant = 0.25, tip = 4, seat, sleeveR } = opts;
  const { lay, socket = {}, sleeve: sleeveLength = 6, cut: rule = METRE } = opts;
  const { size: socketSize = [1.6, 1.2, 1.6], lift: socketLift = 0.9 } = socket;
  const [hrRoot, hrTip] = Array.isArray(hr) ? hr : [hr, 0];
  if (port === starboard)
    throw new Error(`array_boom: ${port} hydrophones a side — the ranks never match`);
  if (!lay && !seat)
    throw new Error('array_boom: a rank that stands needs `seat`, and one that lies needs `lay`');
  const boom = cyl(r, r, halfSpan * 2, rule.cyl(r, r, halfSpan * 2));
  add(root, 'array_boom', boom, steel, [x, y, 0], [Math.PI / 2, 0, 0]);
  const sleeve = cyl(sleeveR, sleeveR, sleeveLength, rule.cyl(sleeveR, sleeveR, sleeveLength));
  add(root, 'array_boom_sleeve', sleeve, black, [x, y, 0], [Math.PI / 2, 0, 0]);
  bothSides((side, sgn) => {
    // A spine's centre and XYZ Euler. Laid, its own line runs from its base
    // on the boom's axis: a cone's apex is +Y, turned onto that line.
    const placed = (j, z, len) => {
      if (!lay) return { at: [x, y + seat[j % seat.length], z], rot: [sgn * cant, 0, 0.15] };
      const { rake, splay = 0 } = lay;
      const dir = new THREE.Vector3(
        Math.sin(rake) * Math.cos(splay),
        Math.cos(rake),
        sgn * Math.sin(rake) * Math.sin(splay)
      );
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
      const mid = len / 2;
      return { at: [x + dir.x * mid, y + dir.y * mid, z + dir.z * mid], rot: [e.x, e.y, e.z] };
    };
    const count = sgn > 0 ? starboard : port;
    for (let j = 0; j < count; j++) {
      const len = lengths[j % lengths.length];
      const z = sgn * (z0 + pitch * j);
      const { at, rot } = placed(j, z, len);
      add(root, `hydrophone_${side}${j}`, cone(rule, hrRoot, len, undefined, hrTip), red, at, rot);
      add(root, `hydrophone_socket_${side}${j}`, box(...socketSize), steel, [x, y + socketLift, z]);
    }
    add(root, `boom_tip_${side}`, cone(rule, r, tip), black, [x, y, sgn * (halfSpan + tip / 2)], [
      sgn * Math.PI / 2,
      0,
      0,
    ]);
  });
}

/**
 * The spine-gun: one short barrel off the centreline, on its mount.
 *
 * `r` is one radius or `[breech, muzzle]`: the Chorister's barrel tapers
 * from 0.59 m at the breech to 0.42 m at the muzzle over 7.63 m, as its
 * limbs taper (`limbs` above), and a straight barrel matches its box and
 * not its shape. `mount` places the mount block by its own `x`, `y`, `z`
 * where given, in place of the rule — half the barrel aft of the barrel's
 * centre, 0.2 m under it — which the Chorister does not follow: its mount
 * sits half a metre ahead of the breech and 0.9 m under the barrel, bedded
 * in a lapped head (#2270; #649 wrote the option for the export's mount,
 * which sat aft of the rule).
 *
 * `mount.size` is the block's `[length, height, beam]` (#2027). The default
 * is the 2.4 × 1.6 × 2 the Chorister's export drew, in that file's units,
 * which were 59 to its 50 m: the Chorister is drawn in metres since its
 * redraw and passes 2.03 × 1.6 × 1.69 m, the block as it stood but 0.24 m
 * taller. The Thurible passes none and is unchanged.
 */
export function spineGun(root, { steel, black }, opts) {
  const { x, y, z, r = 0.7, length = 9, mount = {}, cut: rule = METRE } = opts;
  const [breech, muzzle] = Array.isArray(r) ? r : [r, r];
  const barrel = cyl(muzzle, breech, length, rule.cyl(muzzle, breech, length));
  add(root, 'spine_gun', barrel, steel, [x, y, z], [0, 0, -Math.PI / 2]);
  const { x: mx = x - length / 2, y: my = y - 0.2, z: mz = z, size = [2.4, 1.6, 2] } = mount;
  add(root, 'spine_gun_mount', box(...size), black, [mx, my, mz]);
}

/**
 * The scoop bow: a plate from a plan outline with a lip over it in the `steel`
 * role, which the Dredge clads in its pale edge since #2248, a
 * mandible each side converging on the tip, and the gullet — a lit patch
 * lying flat in the scoop's mouth, which is the loud thing on the Dredge.
 *
 * `bevel` chamfers the scoop's rim (kit.mjs `plan`), which the Dredge's has and
 * its lip does not: a mouth that eats the seabed is rounded where it meets it,
 * and the lip over it is sheet with an edge.
 *
 * `mandibles` is the pair as the Dredge was ported, a straight cone a side;
 * since #2027 the Dredge passes none and draws its two with `mandible`.
 *
 * `gullet.foot` seats the patch (#2027): the height its underside is run
 * down to, so the slab stands in the scoop. Its lit face stays at
 * `gullet.y + 0.25` and its plan at `w` by `d`, so nothing a top-down map
 * reads moves. Unset, the patch is the slab half a unit deep centred on `y`
 * that the port carried, which hung over the lip and the scoop and touched
 * neither (`contacts.mjs`; dredge.mjs has the figures).
 */
export function scoopBow(root, { red, steel, black, gullet }, opts) {
  const { outline, y, depth, bevel = 0, lip, mandibles, gullet: g, cut: rule = METRE } = opts;
  add(root, 'scoop', plan(outline, depth, bevel), red, [0, y, 0]);
  if (lip) add(root, 'scoop_lip', plan(lip.outline, lip.depth, lip.bevel ?? 0), steel, [0, lip.y, 0]);
  if (mandibles) {
    const { x, y: my = 0.5, z, r = 2.2, length = 16, pinch = 0.12 } = mandibles;
    bothSides((side, sgn) => {
      add(root, `mandible_${side}`, cone(rule, r, length), steel, [x, my, sgn * z], [0, sgn * pinch, -Math.PI / 2]);
      add(root, `mandible_root_${side}`, box(4, 4, 4), black, [x - length / 2, my, sgn * (z + 0.5)]);
    });
  }
  if (g) {
    const top = g.y + 0.25;
    if (g.foot !== undefined && g.foot >= top - 0.5)
      throw new Error(`gullet: \`foot\` ${g.foot} is not under the slab, whose underside is at ${top - 0.5}`);
    // Unset, the numbers are the port's own, so no default-built file moves.
    const tall = g.foot === undefined ? 0.5 : top - g.foot;
    const at = g.foot === undefined ? g.y : (top + g.foot) / 2;
    add(root, 'gullet', box(g.w, tall, g.d), gullet, [g.x, at, g.z ?? 0]);
  }
}

/**
 * One great folded claw off one beam: an arm along the hull from `x`, a
 * forearm folded `fore.bend` radians *inboard* — back in toward the keel —
 * off its end, and two tips off the forearm's end closing on each other:
 * `tips.a` on the outboard side turning in by `close`, `tips.b` on the
 * inboard side turning out (a negative `close`), each a cone with its point
 * forward. `side` is 'p' or 's' and there is no pair — the Dredge's is to
 * port.
 *
 * The arm is placed from `x`; the forearm and both tips are placed by their
 * centres, `at`, because that is how the approved model placed them: no rule
 * off the arm's length and the bend lands the forearm on (36, 2, −29), and
 * the one the first transcription derived did not (#630 F3). That one also
 * folded the forearm *outboard* by the same 0.25 rad — its comment said
 * inboard; the sign said otherwise — which made the forearm the widest thing
 * on the hull and grew the beam by a metre, and it pointed both tips aft.
 * The fold's direction and the tips' are what this builder holds; every
 * number is the hull's.
 *
 * `arm.r` and `fore.r` are `[root, end]`: both limbs *taper* toward the tips
 * — the Dredge's arm, as ported, from 2.4 m to 1.8 m, its forearm from
 * 1.8 m to 1.4 m — which a bounding box cannot show, since only the fat end
 * reaches it, and which the first transcription did not carry. A scalar is
 * a straight limb.
 *
 * `name` and `arm.splay` are the Corvette's (#2026), the first hull to carry
 * a pair: each claw is its own call under its own stem, `claw_p` and
 * `claw_s`, at its own numbers, so one is the crusher and the larger and
 * nothing here mirrors the other. `arm.splay` turns the arm that many
 * radians *outboard* about its root, so the arm stands off the head and
 * the forearm comes back in ahead of it — the silhouette law's reach,
 * "paired claws … reaching ahead of the head with open water between them"
 * (docs/factions.md). A forearm given `[wrist, knuckle]` with the knuckle
 * the wider is a hand rather than a limb, and the two tips are its
 * fingers. The defaults are the Dredge's as it was ported: `claw`, and an
 * arm along the hull.
 *
 * `knob` is the Dredge's since #2027 redrew it: `{ r }` puts a black orb,
 * `${name}_elbow`, on the joint where the arm ends (`clawReach` returns
 * that joint as `elbow`, so the option is not called that). The Corvette's
 * claws turn 0.66 rad at the elbow and the Thurible's 0.67, and pass none;
 * the Dredge's is carried folded and turns 1.15 rad there, and two frusta
 * that meet at that angle leave a wedge of water on the outside of the
 * fold, which the orb closes as a knee closes a limb's (`foldedLimbs`).
 *
 * `tip` is what the two fingers are clad in, `black` unless a hull says
 * otherwise: the navy's pale edge on every hull with claws (#2248).
 */
export function claw(root, { steel, black, tip = black }, opts) {
  const { side = 'p', name = 'claw', x, y = 1, z, arm, fore, tips, knob, cut: rule = METRE } = opts;
  const sgn = side === 'p' ? -1 : 1;
  // A cylinder is born along Y with `rTop` at +Y; rolled onto X, +Y is the
  // far end, and a yaw about Y turns that end toward −Z. Inboard is +Z to
  // port and −Z to starboard, so `inboard` radians toward the keel is a yaw
  // of `sgn · inboard`.
  const turn = (inboard) => [0, sgn * inboard, -Math.PI / 2];
  const limb = (r, length) => {
    const [root, end] = Array.isArray(r) ? r : [r, r];
    return cyl(end, root, length, rule.cyl(end, root, length));
  };
  // The arm's centre is half its length from the root along its own line:
  // dead ahead unless splayed, and outboard is −`inboard`.
  const splay = arm.splay ?? 0;
  const half = arm.length / 2;
  const armAt = splay ? [x + half * Math.cos(splay), y, z + sgn * half * Math.sin(splay)] : [x + half, y, z];
  add(root, `${name}_arm`, limb(arm.r, arm.length), steel, armAt, turn(splay ? -splay : 0));
  if (knob) {
    const s = [knob.r, knob.r, knob.r];
    const at = [2 * armAt[0] - x, y, 2 * armAt[2] - z];
    add(root, `${name}_elbow`, orb(rule, s), black, at, [0, 0, 0], s);
  }
  add(root, `${name}_forearm`, limb(fore.r, fore.length), steel, fore.at, turn(fore.bend));
  const five = section(`${name}_tip`, 5);
  add(root, `${name}_tip_a`, spike(tips.a.r, tips.a.length, five), tip, tips.a.at, turn(tips.a.close));
  add(root, `${name}_tip_b`, spike(tips.b.r, tips.b.length, five), tip, tips.b.at, turn(tips.b.close));
}

/**
 * A reaching claw's numbers from its joints, as `claw` takes them (#2026):
 * the Dredge's claw was placed by the centres its file carried until #2027
 * redrew it through here, and a claw drawn rather than ported is easier
 * held by what it reaches between. From
 * `shoulder`, `[x, y, z]` with `z` unsigned and the side signing it (port
 * −z, #642), the arm runs `arm.length` at `arm.splay` outboard to the
 * elbow; the hand runs `hand.length` from the elbow at `hand.bend` back
 * inboard, `hand.r` `[wrist, knuckle]`; and the two fingers stand side by
 * side on the knuckle, each `seat` back inside the hand with its outer
 * edge on the hand's — `fixed` on the outboard side and `dactyl` on the
 * inboard, each `{ r, length, close }`, `close` the angle inboard of dead
 * ahead as `claw` reads it. A finger given `to` in place of `length` runs
 * dead ahead to that station, which is how a hull lands its bow on a
 * claw's point: a cone laid along the hull has a box as long as itself,
 * and the bake measures boxes (kit.mjs `metreTrue`).
 *
 * A finger's `inset` stands it that far in from the hand's edge (#2268). The
 * hand narrows toward the wrist and a finger is seated back inside it, so a
 * root set with its outer edge on the knuckle's stands out through the
 * hand's side where it starts, by a quarter of a metre on the Thurible's.
 * None by default, which is every claw before that hull's.
 *
 * Returns `{ x, y, z, arm, fore, tips }` for `claw`, and `elbow` and
 * `knuckle` as `[x, z]` for a header that states where they are.
 */
export function clawReach(side, { shoulder: [x, y, z], arm, hand, fixed, dactyl, seat: back = 0.8 }) {
  const sgn = side === 'p' ? -1 : 1;
  // A step `length` long at `inboard` radians toward the keel off dead ahead, in plan.
  const ahead = ([px, pz], length, inboard) => [
    px + length * Math.cos(inboard),
    pz - sgn * length * Math.sin(inboard),
  ];
  const elbow = ahead([x, sgn * z], arm.length, -(arm.splay ?? 0));
  const knuckle = ahead(elbow, hand.length, hand.bend);
  // Across the hand at the knuckle, `off` metres outboard of its axis.
  const across = ([px, pz], off) => [
    px + off * Math.sin(hand.bend),
    pz + sgn * off * Math.cos(hand.bend),
  ];
  const finger = (f, outboard) => {
    const from = ahead(across(knuckle, outboard * (hand.r[1] - f.r - (f.inset ?? 0))), -back, hand.bend);
    if (f.to !== undefined && f.close)
      throw new Error(`claw: a finger run \`to\` a station lies dead ahead — close ${f.close}`);
    const length = f.to === undefined ? f.length : f.to - from[0];
    const mid = ahead(from, length / 2, f.close ?? 0);
    return { r: f.r, length, close: f.close ?? 0, at: [mid[0], y, mid[1]] };
  };
  const palm = ahead(elbow, hand.length / 2, hand.bend);
  return {
    x,
    y,
    z: sgn * z,
    arm,
    fore: { r: hand.r, length: hand.length, bend: hand.bend, at: [palm[0], y, palm[1]] },
    tips: { a: finger(fixed, 1), b: finger(dactyl, -1) },
    elbow,
    knuckle,
  };
}

/**
 * The dredge boom off the other beam: a spar along the hull, centred at
 * `[x, y, z]`, with `teeth` black blocks stepped along its outboard side a
 * third of its length apart, each `tooth.size` `[along, tall, across]` and
 * centred `tooth.out` off the spar's axis.
 *
 * `heel` roots it (#2027): `{ from, r, knuckle }` lays a steel strut,
 * `dredge_boom_heel`, from `from` — `[x, y, z]` with `z` unsigned and the
 * side signing it (port −z, #642) — to the spar's after end, on `r`
 * `[root, end]` (`bone`), and puts a black orb of `knuckle`,
 * `dredge_boom_pivot`, on that end, the joint the spar swings down on. The
 * model the file was ported from passed none, and its spar and teeth
 * touched nothing else on the hull (`contacts.mjs`).
 */
export function dredgeBoom(root, { steel, black }, opts) {
  const { side = 's', x, y = 0.5, z, r = 1.2, length = 30, teeth = 3, cut: rule = METRE } = opts;
  const { tooth = {}, heel } = opts;
  const { size = [2.2, 2.2, 3], out = 2 } = tooth;
  const sgn = side === 'p' ? -1 : 1;
  const boom = cyl(r, r, length, rule.cyl(r, r, length));
  add(root, 'dredge_boom', boom, steel, [x, y, z], [0, 0, -Math.PI / 2]);
  for (let i = 0; i < teeth; i++)
    add(root, `dredge_tooth_${i}`, box(...size), black, [
      x - length / 3 + (length / 3) * i,
      y,
      z + sgn * out,
    ]);
  if (heel) {
    const { from: [hx, hy, hz], r: heelR, knuckle } = heel;
    const pivot = [x - length / 2, y, z];
    bone(root, 'dredge_boom_heel', steel, heelR, [hx, hy, sgn * hz], pivot, rule);
    const s = [knuckle, knuckle, knuckle];
    add(root, 'dredge_boom_pivot', orb(rule, s), black, pivot, [0, 0, 0], s);
  }
}

/** The hopper amidships: a bin, its rim, and the throat lit around it — facing up. */
export function hopper(root, { black, steel, gullet }, { x, y, z = 0, w = 18, h = 6, d = 14 }) {
  add(root, 'hopper', box(w, h, d), black, [x, y, z]);
  add(root, 'hopper_rim', box(w + 1, 0.8, d + 1), steel, [x, y + h / 2 + 0.2, z]);
  add(root, 'hopper_throat', box(w * 0.67, 0.3, d * 0.57), gullet, [x, y + h / 2 + 0.7, z]);
}

/* --------------------------------------------------------------------------
 * The Verger (#783, off #540 Phase 4): the cohort transport, the first hull
 * built here rather than ported, so the first whose numbers are a design
 * and not a transcription. What it adds to the vocabulary is what a hold
 * needs that no hull before it had — a hatch, a keel, a ducted drive — and
 * one rule the ports never needed: where the carapace *is* at a point, so a
 * part can be seated on the shell rather than typed onto it.
 * ------------------------------------------------------------------------ */

/**
 * The carapace's height at `(x, z)` in plan: the highest of the tergite
 * orbs and their seam orbs there, or `-Infinity` where nothing is. The
 * seams are taken as `tergites` draws them (`lip: 'seam'`, the same `seam`
 * options), because a seam stands proud of its plate above and below on
 * the Precentor's rule and a mark laid on the plate's crown alone can end
 * up under a rib the audit then names. A hull that seats its spines, its
 * marks and its dome by this cannot type a number the shell does not reach.
 *
 * `seam.lift` is the lip orb's centre above the hull axis, for a hull that
 * asks after a `'ridge'` lip instead — the Thurible seated a rim spine on
 * its shield's trailing lip, which `tergites` drew half a metre up (#785).
 * Pass `null` for a series drawn with no lip at all.
 */
export function tergiteCrown(segments, x, z, seam = {}) {
  const {
    at: seamAt = 0.85,
    size: seamSize = [0.3, 0.95, 0.9],
    tallOf = 'height',
    lift = 0,
  } = seam ?? {};
  const top = (cx, sx, sy, sz, cy = 0) => {
    const u = (x - cx) / sx;
    const w = z / sz;
    const d = 1 - u * u - w * w;
    return d > 0 ? cy + sy * Math.sqrt(d) : -Infinity;
  };
  let y = -Infinity;
  segments.forEach(([cx, sx, sy, sz]) => {
    y = Math.max(y, top(cx, sx, sy, sz));
    if (seam)
      y = Math.max(
        y,
        top(
          cx + seamAt * sx,
          seamSize[0] * sx,
          seamSize[1] * (tallOf === 'beam' ? sz : sy),
          seamSize[2] * sz,
          lift
        )
      );
  });
  return y;
}

/**
 * Pressure hatches on the flanks: the cohort bays' doors, one a plate,
 * `hatch_${side}${i}` each — a frame seated on its plate's flank at `y`
 * below the hull axis and `dx` along it, its axis the ellipsoid's own
 * normal there (outboard, and canted down by however far below the axis it
 * sits: 14–17° at two metres on the Verger's plates), holding in that
 * frame a `_collar`, a steel frustum `r` at the mouth and 1.15 `r` at the
 * root running from `sink` inside the shell to `proud` outside it; a
 * `_door`, the pressure face, a drum 0.9 `r` across in the lamp family's
 * unlit finish (`ink.biolightUnlit`); a `_rim`, the lit lip, a torus of
 * `r` and `tube` stood on the collar's mouth; and two `_dog_k`, black
 * four-sided spines hooked over the door from either side, their points on
 * its face — the two `dogs.lengths` by turns, so the pair on one door does
 * not mirror. `hatches` is `[{ side, plate, dx }]`, and the module's rule
 * places them: a mirrored pair across the keel is refused.
 *
 * `flank(x, y)` seats them on a shell that is not `tergites`' orbs (#2270):
 * a hull in lapped plates passes its `lappedShell`'s `rim` and gives each
 * hatch its station, `[{ side, x }]`. `rim` and not the shell's own
 * `flank`: abreast of a drawn corner `flank` answers with the corner, which
 * is the plate ahead's and thin, and a hatch stands on the plate that shows
 * on the keel at its station. The frame stands on the flank there
 * and its axis is the flank's own normal, read off the slope either way.
 * Unset, the hatches are seated on `segments` as before.
 *
 * Why the rim is the light and the door is not: the block lights "the
 * hatch rims" at rest and the bays "through their hatches while they are
 * occupied" — a later band, which this pipeline draws by cladding, never
 * by a lamp (docs/models-plan.md §3.2). Why a torus: the chart bakes
 * straight down and the conn view looks down at 55°, and a door canted
 * under the belly is seen well by neither — but a ring has a face at every
 * angle, so its top arc stands outboard of the plate's widest beam where
 * the bake counts it (2.6 m outboard of the shell at 1.8 m proud and 16°
 * down: `lightAudit` reads each rim at three to four square metres) and
 * its outboard arc reads from the conn view on either side. The Verger's
 * first pass seated them 3 m down at 1.4 m proud, and from the conn pitch
 * that was a lit lug under the silhouette line, not a door on a flank.
 */
export function pressureHatches(root, { collar, door, rim, black }, opts) {
  const {
    segments,
    y = -3,
    r = 2.8,
    proud = 1.4,
    sink = 0.8,
    tube = 0.3,
    dogs = { r: 0.28, lengths: [2.4, 2], reach: 0.8, hook: 0.25 },
    hatches,
    flank,
    cut: rule = METRE,
  } = opts;
  noCount('pressureHatches', opts, 'facets');
  const up = new THREE.Vector3(0, 1, 0);
  const seat = ({ side, plate, dx = 0, x }) => {
    const sgn = side === 'p' ? -1 : 1;
    if (flank) {
      // The flank as the shell answers it, and its normal by the slope either way.
      const e = 0.25;
      const z = flank(x, y);
      if (!(z > 0)) throw new Error(`hatch_${side}: no shell to seat on at x = ${x}, y = ${y}`);
      const dzdx = (flank(x + e, y) - flank(x - e, y)) / (2 * e);
      const dzdy = (flank(x, y + e) - flank(x, y - e)) / (2 * e);
      const n = new THREE.Vector3(-dzdx, -dzdy, sgn).normalize();
      const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n), 'XYZ');
      return { at: [x, y, sgn * z], rot: [q.x, q.y, q.z] };
    }
    const [cx, sx, sy, sz] = segments[plate];
    const u = dx / sx;
    const v = y / sy;
    const w = Math.sqrt(1 - u * u - v * v);
    const at = [cx + dx, y, sgn * sz * w];
    const n = new THREE.Vector3(u / sx, v / sy, (sgn * w) / sz).normalize();
    const e = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(up, n),
      'XYZ'
    );
    return { at, rot: [e.x, e.y, e.z] };
  };
  const seats = hatches.map(seat);
  refuseMirror(
    'hatch',
    hatches.map((h, i) => [`hatch_${h.side}${i}`, ...seats[i].at])
  );
  hatches.forEach(({ side }, i) => {
    const name = `hatch_${side}${i}`;
    const frame = group(root, name, seats[i]);
    const collarGeo = cyl(r, r * 1.15, proud + sink, rule.cyl(r, r * 1.15, proud + sink));
    add(frame, `${name}_collar`, collarGeo, collar, [0, (proud - sink) / 2, 0]);
    const doorGeo = cyl(r * 0.9, r * 0.9, 0.4, rule.cyl(r * 0.9, r * 0.9, 0.4));
    add(frame, `${name}_door`, doorGeo, door, [0, proud + 0.2, 0]);
    const rimGeo = torus(r, tube, ...torusOf(rule, `${name}_rim`, r, tube, 5)).rotateX(Math.PI / 2);
    add(frame, `${name}_rim`, rimGeo, rim, [0, proud, 0]);
    // A cone's apex is +Y; a roll of ±(π/2 + hook) about Z lays it across
    // the face toward the centre and dips the point onto the door.
    [1, -1].forEach((s, k) =>
      add(frame, `${name}_dog_${k}`, spike(dogs.r, dogs.lengths[k % dogs.lengths.length], section(`${name}_dog_${k}`, 4)), black, [
        s * dogs.reach * r,
        proud + 0.5,
        0,
      ], [0, 0, s * (Math.PI / 2 + dogs.hook)])
    );
  });
}

/**
 * A heavy keel: one spar under the belly, `radii` [fore, aft] over
 * `length` with `facets` sides, laid along the hull at `[x, y]` and
 * squashed `squash` across the beam — narrower than it is tall, as the
 * Submersible's export drew its own (0.75, `drums`; this builder's since
 * #2027). A keel is a side-elevation feature and
 * shows on no map; it is here because the block names it and the conn view
 * sees it under the plates' rise at either end.
 *
 * `ribs` hoops it: `{ count, mat, tube, proud, inset }` puts `count`
 * `keel_rib_i` rings round the spar, evenly from `inset` inside one end to
 * `inset` inside the other, each `proud` of the keel's radius at its own
 * station and `tube` thick, in `mat` (the keel's own unless given). The
 * Thurible's "ribbed pressure keel" (#785); the Verger passes none and is
 * unchanged.
 *
 * `rake` draws the fore end's underside aft by that many metres, the top
 * staying where it is, so the keel's fore end is a raked stem and not a
 * flat face hanging under the bow (#2270, the Verger's). None by default.
 */
export function keel(root, mat, opts) {
  const { x, y, z = 0, radii, length, squash = 0.8, ribs, rake = 0, cut: rule = METRE } = opts;
  noCount('keel', opts, 'facets');
  // The spar is rolled onto X and then pressed across the beam, so the rule
  // reads it as the node lays it (`cut`).
  const pressed = { scale: [1, 1, squash], rot: [0, 0, -Math.PI / 2] };
  const sides = rule.cyl(radii[0], radii[1], length, pressed);
  const spar = cyl(radii[0], radii[1], length, sides);
  if (rake > 0) {
    // The fore end is the cylinder's +Y, and the roll onto X lays its +X
    // underneath: draw that end's underside aft, by its depth under the top.
    const at = spar.attributes.position;
    for (let i = 0; i < at.count; i++)
      if (at.getY(i) > length / 2 - 1e-6)
        at.setY(i, length / 2 - (rake * (at.getX(i) + radii[0])) / (2 * radii[0]));
    spar.computeVertexNormals();
  }
  add(root, 'keel', spar, mat, [x, y, z], [0, 0, -Math.PI / 2], [
    1,
    1,
    squash,
  ]);
  if (!ribs) return;
  const { count, mat: ribMat = mat, tube = 0.35, proud = 0.25, inset = 0.5 } = ribs;
  // `count` hoops from `inset` of the length inside each end, each a ring
  // round the spar at the keel's own radius there plus `proud`, squashed as
  // the spar is. The cone's +X is its `radii[0]` end (the -π/2 roll above).
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const rx = x + (length / 2 - inset) * (1 - 2 * t);
    const r = radii[0] + (radii[1] - radii[0]) * (rx - (x + length / 2)) / -length;
    const pressedRib = { scale: [1, 1, squash], yaw: true };
    const [radial, tubular] = torusOf(rule, `keel_rib_${i}`, r + proud, tube, 5, pressedRib);
    const hoop = torus(r + proud, tube, radial, tubular).rotateY(Math.PI / 2);
    add(root, `keel_rib_${i}`, hoop, ribMat, [rx, y, z], [0, 0, 0], [1, 1, squash]);
  }
}

/**
 * A single ducted drive astern: `drive_duct`, a hollow faceted ring of
 * `r` outside and `r - wall` inside running `length` forward from `stern`
 * — one closed profile through the kit's `loft`, so the inner wall and
 * both caps face the right way without a second material — with
 * `drive_hub` inside it, a cone base-aft and point-forward on the telson's
 * rule (`telson` above: the stern is a blunt face, and the apex is buried
 * forward), and `vanes.count` `drive_vane_i` bars from hub to duct at
 * `vanes.phase` plus equal turns — three, so no vane answers another
 * across the keel.
 */
export function ductedDrive(root, { duct: ductMat, hub: hubMat, vane: vaneMat }, opts) {
  const { stern, length, r, wall = 0.6, hub, vanes = {}, cut: rule = METRE } = opts;
  noCount('ductedDrive', opts, 'facets');
  noCount('ductedDrive: hub', hub, 'facets');
  const { count = 3, phase = 0.5, chord = 2.5, t = 0.4, x: vx = stern + length / 2 } = vanes;
  const inner = r - wall;
  const duct = [
    [stern, inner],
    [stern, r],
    [stern + length, r],
    [stern + length, inner],
    [stern, inner],
  ];
  add(root, 'drive_duct', loft(duct, rule.loft(duct)), ductMat);
  add(root, 'drive_hub', cone(rule, hub.r, hub.length), hubMat, [
    hub.tip + hub.length / 2,
    0,
    0,
  ], [0, 0, -Math.PI / 2]);
  // The hub's radius where the vanes cross it, at `vx` along a cone that
  // tapers from `hub.r` at its base to a point `hub.length` forward.
  const hubAt = (hub.r * (hub.tip + hub.length - vx)) / hub.length;
  const span = inner - hubAt + 0.4;
  const rc = (hubAt + inner) / 2;
  for (let i = 0; i < count; i++) {
    const a = phase + (i * 2 * Math.PI) / count;
    add(root, `drive_vane_${i}`, box(chord, span, t), vaneMat, [vx, rc * Math.cos(a), rc * Math.sin(a)], [
      a,
      0,
      0,
    ]);
  }
}

/* --------------------------------------------------------------------------
 * The Acolyte (#784, off #540 Phase 4): the scout that sits still, the
 * second Directorate hull built here rather than ported. What it adds is
 * what a hull that *stands* needs and no hull before it had — where the
 * carapace's flank is, so a limb can be rooted on the shell, and a limb
 * walked out and planted rather than folded under it.
 * ------------------------------------------------------------------------ */

/**
 * The carapace's half-beam at `(x, y)` in elevation: the widest of the
 * tergite orbs and their seam orbs there, or 0 where nothing is — the
 * flank, as `tergiteCrown` is the crown. The seams are taken as
 * `tergites` draws them for the same reason: a seam is 0.9 of its plate's
 * beam at a station where the plate itself has drawn in to half, so around
 * a plate's forward end the seam is the flank. A hull that seats its limbs
 * by this roots them in the shell rather than beside it.
 */
export function tergiteFlank(segments, x, y, seam = {}) {
  const {
    at: seamAt = 0.85,
    size: seamSize = [0.3, 0.95, 0.9],
    tallOf = 'height',
    lift = 0,
  } = seam ?? {};
  const side = (cx, sx, sy, sz, cy = 0) => {
    const u = (x - cx) / sx;
    const v = (y - cy) / sy;
    const d = 1 - u * u - v * v;
    return d > 0 ? sz * Math.sqrt(d) : 0;
  };
  let z = 0;
  segments.forEach(([cx, sx, sy, sz]) => {
    z = Math.max(z, side(cx, sx, sy, sz));
    if (seam)
      z = Math.max(
        z,
        side(
          cx + seamAt * sx,
          seamSize[0] * sx,
          seamSize[1] * (tallOf === 'beam' ? sz : sy),
          seamSize[2] * sz,
          lift
        )
      );
  });
  return z;
}

/**
 * A bone: a steel frustum `[root, tip]` in radius laid from `a` to `b`,
 * the rotation the minimal one taking +Y onto that line, as `aimedSpikes`
 * laid the Cruiser's antennae until #2075 redrew that hull. The node sits at the midpoint and the
 * length is the distance, so a script holds joints and never a length;
 * `rule` cuts it at its root (#919).
 */
function bone(root, name, mat, [rootR, tipR], a, b, rule) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    d.clone().normalize()
  );
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  const mid = A.clone().add(B).multiplyScalar(0.5).toArray();
  const sides = rule.cyl(tipR, rootR, d.length());
  return add(root, name, cyl(tipR, rootR, d.length(), sides), mat, mid, [e.x, e.y, e.z]);
}

/**
 * Hydrophone limbs walked out and planted: the Acolyte's array, built in
 * the stance it hears at 85 in (docs/models-plan.md §3.5). Each limb is
 * five parts, `limb_${side}${i}_hip`, `_femur`, `_knee`, `_tibia`, `_foot`:
 * a black hip orb of `hip.r` rooted on the flank `tergiteFlank` finds at
 * `hip.y`, its centre `hip.sink` inside the shell; a steel femur from the
 * hip `femur.reach` outboard and `femur.rise` up to a black knee orb of
 * `knee.r`; a steel tibia from the knee `tibia.reach` further out and
 * `tibia.drop` down to the ankle; and from the ankle a red spike on the
 * navy's five-sided section, `foot.r` by `foot.length`, planted
 * point-down — a hydrophone on the Precentor's rule (`arrayBoom`), which
 * is what the limb is. Bones are `[root, tip]` in radius. The rank's
 * numbers draw every limb that carries none of its own: regimented.
 *
 * `segments` and `seam` are the shell as `tergites` drew it, which is
 * where the hips are seated. `limbs` is `[{ side, x, rake }]` — each
 * limb's own station along the hull and its rake in plan, radians ahead
 * of athwartships, astern when negative — and a limb may add `to` and
 * numbers of its own, below. The reach is read *along the raked line*, so
 * a raked limb stands a little nearer the keel than a square one and
 * reaches further along the hull, as a crab's fore and hind legs do. The
 * hips are seated on the shell rather than typed: a station whose flank
 * the plates do not reach is refused, because a limb rooted in water is a
 * limb the conn view shows floating.
 *
 * A mirrored pair of hips is refused unless the hull passes `paired`.
 * `limbs` above lets its folded ranks match, because they carry no light;
 * these carry the hull's whole light budget at their knees, and a knee
 * that answers another across the keel is a photophore that does. So the
 * Acolyte as first built (#784) planted a hexapod's tripod, fore and hind
 * a side together and the middle one a half-stride the other way, and lit
 * every knee. The silhouette law pairs limbs across the keel and leaves
 * only the photophores unpaired (docs/factions.md, "Symmetric in body,
 * never in detail"), and #2066 redrew that hull to it. Three options came
 * with the redraw, and a caller that passes none of them is drawn as
 * before:
 *
 * - `paired: true` lets the hips mirror, since the law asks a rank
 *   paired across the keel. The refusal stays the default, so a stance
 *   pairs because its hull said so and not because two stations happened
 *   to agree. A paired hull chooses which knees it lights, and
 *   `photophores` still refuses a lit pair, so the light stays unpaired
 *   whatever the stance.
 * - A limb may carry its own `hip`, `femur`, `knee`, `tibia` and `foot`,
 *   each laid over the rank's key by key, since the law's accent is one
 *   of a pair drawn the larger and a fore pair is not its rank's length:
 *   the Acolyte's fore limbs take a shorter thigh, and its port fore
 *   hydrophone is the great ear, on a shank that drops less so its point
 *   stands on the others' level.
 * - A limb may give `to` in place of its `tibia.reach`: the station its
 *   hydrophone's foremost vertex lands on, as `mandible` and `antenna`
 *   take theirs. A hull whose fore limbs are its reach lands its bow on
 *   their hydrophones, and the bake measures a model by its parts' boxes
 *   (kit.mjs `metreTrue`). The reach is solved from the foot as cut, not
 *   from `foot.r`: a five-sided ring does not reach its radius dead
 *   ahead, and two feet of different sizes land on one station at
 *   different ankles. It needs a rake ahead of athwartships and a station
 *   ahead of the knee; either failing is refused.
 *
 * `flank(x, y)` is the shell's half-beam at a station and a height, for a
 * hull whose shell is not `tergites`' orbs: a hull in lapped plates passes
 * its `lappedShell`'s `flank` and no `segments` (#2270). Unset, the hips
 * are seated on `segments` and `seam` as before.
 *
 * Returns the joints, `[{ side, i, hip, knee, ankle, d }]`, numbered a side
 * in the order given, so the hull can seat its light on them; `d` is the
 * limb's numbers as drawn, the rank's with its own laid over.
 */
export function plantedLimbs(root, { steel, black, red }, opts) {
  const {
    segments,
    seam,
    hip = { y: -0.8, sink: 0.5, r: 1.1 },
    femur = { r: [1.1, 0.9], reach: 5, rise: 3.2 },
    knee = { r: 1.3 },
    tibia = { r: [0.9, 0.7], reach: 4, drop: 6 },
    foot = { r: 0.8, length: 2.4 },
    limbs: list,
    paired = false,
    flank: flankAt = (x, y) => tergiteFlank(segments, x, y, seam),
    cut: rule = METRE,
  } = opts;
  noCount('plantedLimbs', opts, 'facets');
  const count = { p: 0, s: 0 };
  const joints = list.map(({ side, x, rake = 0, to, ...own }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(`limb_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const d = {
      hip: { ...hip, ...own.hip },
      femur: { ...femur, ...own.femur },
      knee: { ...knee, ...own.knee },
      tibia: { ...tibia, ...own.tibia },
      foot: { ...foot, ...own.foot },
    };
    const flank = flankAt(x, d.hip.y);
    if (flank <= d.hip.sink)
      throw new Error(`limb_${side}${i}: no shell to root on at x = ${x}, y = ${d.hip.y}`);
    const out = [Math.sin(rake), 0, sgn * Math.cos(rake)];
    const from = ([px, py, pz], reach, lift) => [
      px + out[0] * reach,
      py + lift,
      pz + out[2] * reach,
    ];
    const at = [x, d.hip.y, sgn * (flank - d.hip.sink)];
    const kneeAt = from(at, d.femur.reach, d.femur.rise);
    if (to !== undefined) {
      if (!(rake > 0))
        throw new Error(`limb_${side}${i}: \`to\` lands a foot ahead, and its rake is ${rake}`);
      // The hydrophone as it will be planted, so `to` is read off its own
      // foremost vertex: a cut cone's ring does not reach its radius dead ahead.
      const planted = cone(rule, d.foot.r, d.foot.length).rotateX(Math.PI);
      planted.computeBoundingBox();
      d.tibia.reach = (to - planted.boundingBox.max.x - kneeAt[0]) / out[0];
      if (!(d.tibia.reach > 0))
        throw new Error(`limb_${side}${i}: the station ${to} is not ahead of its knee at ${kneeAt[0]}`);
    }
    const ankle = from(kneeAt, d.tibia.reach, -d.tibia.drop);
    return { side, i, hip: at, knee: kneeAt, ankle, d };
  });
  if (!paired)
    refuseMirror(
      'limb',
      joints.map(({ side, i, hip: at }) => [`limb_${side}${i}`, ...at])
    );
  joints.forEach(({ side, i, hip: at, knee: kneeAt, ankle, d }) => {
    const name = `limb_${side}${i}`;
    const hipS = [d.hip.r, d.hip.r, d.hip.r];
    add(root, `${name}_hip`, orb(rule, hipS), black, at, [0, 0, 0], hipS);
    bone(root, `${name}_femur`, steel, d.femur.r, at, kneeAt, rule);
    const kneeS = [d.knee.r, d.knee.r, d.knee.r];
    add(root, `${name}_knee`, orb(rule, kneeS), black, kneeAt, [0, 0, 0], kneeS);
    bone(root, `${name}_tibia`, steel, d.tibia.r, kneeAt, ankle, rule);
    // A cone's apex is +Y; a half turn about X plants it point-down, its
    // base ring on the ankle.
    add(
      root,
      `${name}_foot`,
      cone(rule, d.foot.r, d.foot.length),
      red,
      [ankle[0], ankle[1] - d.foot.length / 2, ankle[2]],
      [Math.PI, 0, 0]
    );
  });
  return joints;
}

/* --------------------------------------------------------------------------
 * The Thurible (#785, off #540 Phase 4): the censer, the third Directorate
 * hull built here. What it adds is what a hull that carries its ordnance on
 * its *back* needs and no hull before it had — a rack of open wells let
 * into the shell — and two ways of dressing a carapace's *rim* rather than
 * its crown: spines off the edge, and photophore rows along it. All three
 * seat their parts by functions the hull supplies, `crown(x, z)` and
 * `rim(x, y)`, because the Thurible's shell was three series drawn with
 * three lips and no one `tergiteCrown` call knew all of them (one series
 * since #2027, and the hull still supplies both).
 * ------------------------------------------------------------------------ */

/**
 * Spines off a carapace's rim, `rim_spine_${side}${i}` each: a black
 * five-sided spike whose base ring is `sink` inside the shell's flank at
 * `(x, y)` — `rim(x, y)` gives the half-beam there — canted outboard by
 * `cant` and raked forward by `rake`, one cant and one rake for the rank
 * because the rule is regular and only the stations vary. A dorsal spine
 * stands off the crown and reads from above as a dot; a rim spine lies out
 * past the edge and reads as a spike in plan, which is the navy's tell on
 * a hull whose back is a rack. `spines` is `[{ side, x, y, length }]`,
 * each at its own signed side — port −z (#642) — and a mirrored pair is
 * refused: "spines off the rims of the last two plates at different
 * stations each side" (docs/asset-prompts-3d.md, the Thurible block).
 * `name` names a second rank on one hull, `${name}_${side}${i}`: the
 * Succentor's tail carries one beside its deck's (#2271).
 */
export function rimSpines(root, black, opts) {
  const { rim, spines, r = 0.9, rake = -0.25, cant = 1.0, sink = 0.8, facets = 5, name: rank = 'rim_spine' } = opts;
  const count = { p: 0, s: 0 };
  const placed = spines.map(({ side, x, y = 1, length }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(`rim_spine_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const half = rim(x, y);
    if (half <= sink) throw new Error(`rim_spine_${side}${i}: no shell to root in at x = ${x}`);
    // Euler XYZ is Rx · Ry · Rz: the rake about Z first, then the cant about
    // X, so the apex of a +Y cone lands on (−sin rake, cos rake · cos cant,
    // ±cos rake · sin cant) — forward, up, and out past the rim.
    const dir = [-Math.sin(rake), Math.cos(rake) * Math.cos(cant), sgn * Math.cos(rake) * Math.sin(cant)];
    const reach = length / 2 - sink;
    const at = [x + dir[0] * reach, y + dir[1] * reach, sgn * half + dir[2] * reach];
    return { name: `${rank}_${side}${i}`, at, rot: [sgn * cant, 0, rake], length };
  });
  refuseMirror('rim_spine', placed.map(({ name, at }) => [name, ...at]));
  placed.forEach(({ name, at, rot, length }) =>
    add(root, name, spike(r, length, section(name, facets)), black, at, rot)
  );
}

/**
 * Photophore rows along a carapace's rim, `${name}_${side}${j}` each: a
 * rank a side, `ranks.s` and `ranks.p` as `{ from, pitch, count }` — its
 * first mark at station `from` and the rest `pitch` metres aft of it, one
 * after another — every mark seated on the shell where it is, `at` of the
 * rim's half-beam there (`rim(x, 0)`) and on the crown `crown(x, z)` finds
 * at that point, laid on the shell's own slope with its underside `sink`
 * into it. The two ranks carry their own `from`, `pitch` and `count`, and
 * the module's rule refuses the one pair the two rules could still
 * produce: regimented, and never symmetric.
 *
 * Beside `plateEdgePhotophores`, which is the Dredge's rule: that rank is
 * a fraction of each *plate*, at a fixed fraction of the plate's height,
 * and is right on a series of near-equal plates that overlap by a third.
 * On the Thurible's shield as #785 drew it the two plates overlapped by two
 * thirds and a rank on each collided with the other's, and a fixed `y` on a
 * dome 27 m across was under the shell at one station and a metre above it
 * at the next —
 * so the rank here is along the hull rather than per plate, and the shell
 * is asked where it is (#785).
 *
 * The crown asked is the ideal ellipsoid, and the plate is a low-facet
 * orb inside it: between meridians the shell falls short of the crown by
 * up to half a metre on a plate 50 m across, so a mark seated on the
 * crown by this rule stood off its facet by whatever the chord sagged
 * there — the Thurible's by 0.26 to 0.56 m, the Succentor's by 0.21 to
 * 0.47, the Lure's by 0.31 to 0.45 (#894's resting measure; #907). `rest`
 * names the shell parts the rank lies on, and with it every mark in the
 * rank is dropped from its crown station onto the facet under it, its
 * underside `sink` into that facet as the rule always meant (`photophores`
 * `rest`, kit.mjs `seat`): the same stations, the same beams, the facet's
 * slope in place of the crown's. Without `rest` the rank lies on the
 * crown, as the Treble's dark edge rows still do; the Lure's rest since
 * #2027. `points` and `apart` are `photophores`' own (#2248). On a lapped
 * shell a mark keeps the rank's pitch only where the pitch lands it on a
 * plate's skin: one it lands on a lip or under one is moved to the nearest
 * station clear of both, aft to starboard and forward to port (#2268).
 */
export function rimPhotophores(root, crimson, opts) {
  const { ranks, name = 'photophore', at = 0.84, size = 1.2, h = 0.4, sink = 0.15 } = opts;
  const { rest, points, apart } = opts;
  // A lapped shell answers for its own rim and crown unless a hull gives others.
  const lapped = points?.shell?.lapped ? points.shell : null;
  const { rim = lapped && ((x) => lapped.rim(x)), crown = lapped?.crown } = opts;
  const up = new THREE.Vector3(0, 1, 0);
  const step = 0.3;
  const spots = [];
  for (const side of ['s', 'p']) {
    const rank = ranks[side];
    if (!rank) continue;
    const sgn = side === 'p' ? -1 : 1;
    for (let j = 0; j < rank.count; j++) {
      const ruled = rank.from - rank.pitch * j;
      // On a lapped shell a mark the rule lands on a lip, or under one, stands at
      // the nearest station that is clear of it (`lappedShell` `berth`, #2268).
      const x = points?.shell?.lapped
        ? points.shell.berth(ruled, (station) => sgn * at * rim(station, 0), points, 6, `${name}_${side}${j}`)
        : ruled;
      const half = rim(x, 0);
      if (half <= 0) throw new Error(`${name}_${side}${j}: no shell at x = ${x}`);
      const z = sgn * at * half;
      const y = crown(x, z);
      if (!Number.isFinite(y)) throw new Error(`${name}_${side}${j}: no crown at x = ${x}, z = ${z}`);
      // The shell's normal there, off the crown's own slope, and the mark
      // laid on the tangent plane with its underside `sink` into it: a
      // flat box seated at its centre's height on a 30° slope buries its
      // uphill corner half a metre and bakes as a triangle.
      const gx = (crown(x + step, z) - crown(x - step, z)) / (2 * step);
      const gz = (crown(x, z + step) - crown(x, z - step)) / (2 * step);
      const n = new THREE.Vector3(-gx, 1, -gz).normalize();
      const e = new THREE.Euler().setFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(up, n),
        'XYZ'
      );
      const lift = h / 2 - sink;
      spots.push([
        `${name}_${side}${j}`,
        x + n.x * lift,
        y + n.y * lift,
        z + n.z * lift,
        [e.x, e.y, e.z],
      ]);
    }
  }
  photophores(root, crimson, { spots, size, h, rest, sink, points, apart });
}

/**
 * The charge rack: open-topped cells let into the shell's back, in ranks,
 * `cell_${side}${i}` each and four parts to a cell. A `_collar`, a steel
 * ring `r` outside and `r - wall` inside standing `proud` of the crown at
 * the cell's centre and running `sink` into it — one closed profile
 * through the kit's `loft`, stood on end, as `ductedDrive`'s duct is, so
 * the well has an inside; a `_well`, the floor, a black drum across the
 * bore `depth` under the collar's top, which is the dark the chart sees
 * down the bore — and `proud - depth` is the metre it stands *above* the
 * crown at the cell's centre, because the shell is a dome and not a deck:
 * a floor let into the plate is a floor the plate's own surface covers on
 * the uphill side of the bore, and the first run drew seven rings with
 * chitin showing through every one; a `_lid`, a steel disc of the collar's radius hinged at
 * the collar's aft edge and standing `lid.open` radians up from shut —
 * open forward and upward, because up is the way the rack fires; and a
 * `_hinge`, a black pin along the hinge line. `cells` is `[{ side, x, z }]`,
 * `z` unsigned and the side signing it (port −z, #642), each seated on
 * `crown(x, z)`; a mirrored pair across the keel is refused.
 *
 * A rack and not a tube: nothing here has a muzzle and no face of it
 * points along the hull. The cells carry no lamp (docs/models-plan.md
 * §3.2, rule 4) — the light of a charge is the charge's, above the hull —
 * so the well's floor is trench black and the lids and collars the
 * spine-gun's steel: ordnance is machinery let into a grown shell, as the
 * Chorister's gun is bolted to its plate.
 *
 * `well` is the floor's own finish, `black` unless a hull gives one (#2268).
 * On a hull in the hulls' shell the black is `shell_black`, which wears the
 * navy's relief at High, and ribs across a floor 4 m wide catch the light:
 * the Thurible's drew at 43 to 70 where a dark well reads in the twenties.
 */
export function chargeRack(root, { steel, black, well = black }, opts) {
  const {
    crown,
    cells,
    r = 2.8,
    wall = 0.55,
    proud = 2.2,
    sink = 1.2,
    depth = 1.2,
    floor = 0.3,
    lid = { t: 0.25, open: 1.35 },
    hinge = { r: 0.22, length: 0.85 },
    cut: rule = METRE,
  } = opts;
  noCount('chargeRack', opts, 'facets');
  const count = { p: 0, s: 0 };
  const placed = cells.map(({ side, x, z }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(`cell_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const y = crown(x, sgn * z);
    if (!Number.isFinite(y)) throw new Error(`cell_${side}${i}: no shell at x = ${x}, z = ${sgn * z}`);
    return { name: `cell_${side}${i}`, at: [x, y, sgn * z] };
  });
  refuseMirror('cell', placed.map(({ name, at }) => [name, ...at]));
  const inner = r - wall;
  const collar = [
    [0, inner],
    [0, r],
    [proud + sink, r],
    [proud + sink, inner],
    [0, inner],
  ];
  // Each ring the rule's at its own radius: the collar at `r`, the well at
  // the bore, the lid at `r`, the pin at its own.
  const facets = rule.loft(collar);
  const wellSides = rule.cyl(inner, inner, floor);
  const lidSides = rule.cyl(r, r, lid.t);
  const pinSides = rule.cyl(hinge.r, hinge.r, 2 * r * hinge.length);
  placed.forEach(({ name, at: [x, y, z] }) => {
    const top = y + proud;
    add(root, `${name}_collar`, loft(collar, facets), steel, [x, y - sink, z], [0, 0, Math.PI / 2]);
    add(root, `${name}_well`, cyl(inner, inner, floor, wellSides), well, [x, top - depth - floor / 2, z]);
    // The lid turns about the hinge at the collar's aft edge: a roll of
    // `open` about Z lifts a flat disc's forward edge, and its centre swings
    // with it round the pin.
    const { t, open } = lid;
    add(root, `${name}_lid`, cyl(r, r, t, lidSides), steel, [
      x - r + r * Math.cos(open),
      top + t / 2 + r * Math.sin(open),
      z,
    ], [0, 0, open]);
    add(root, `${name}_hinge`, cyl(hinge.r, hinge.r, 2 * r * hinge.length, pinSides), black, [x - r, top, z], [
      Math.PI / 2,
      0,
      0,
    ]);
  });
}

/* --------------------------------------------------------------------------
 * The Lure (#786, off #540 Phase 4): the song, the fourth Directorate hull
 * built here. What it adds is what a hull that is an instrument needs and
 * no hull before it had — a tail that is a fan of broad plates rather than
 * a spike, a file down the back, and one limb raised *over* the shell
 * rather than folded under it or planted beside it. All three seat their
 * parts by the functions the hull supplies, `crown(x, z)` and `rim(x, y)`,
 * as the Thurible's do. #2027 redrew the hull to the silhouette law and
 * added `antenna`, the navy's other reach.
 * ------------------------------------------------------------------------ */

/**
 * A sounding plate's outline in its own frame: the root at the origin, the
 * blade running aft along −x, `root` and `tip` its half-widths at the root
 * and at the squared end, the widening done by `shoulder` of the length,
 * and the end's two corners cut back `chamfer` — a broad paddle with a
 * squared end rather than a spine, which is the outline note's own phrase
 * for it (silhouettes.ts, the Lure). Symmetric about its own axis, so a
 * port plate is the starboard one at the opposite yaw.
 */
const paddle = ({ length, root, tip, shoulder = 0.7, chamfer }) => [
  [0, root],
  [-shoulder * length, tip],
  [-length + chamfer, tip],
  [-length, tip - chamfer],
  [-length, chamfer - tip],
  [-length + chamfer, -tip],
  [-shoulder * length, -tip],
  [0, -root],
];

/**
 * The sounding fan: five chitin plates opened wide astern, two a side about
 * a telson — a tail fan of the kind a lobster carries, the telson in the
 * middle and two broad uropods a side, which is the count the block gives
 * and the shape the outline note draws. Each plate is a frame of its own
 * (`telson`, `fan_${side}${i}`, i = 0 the inner pair and 1 the outer)
 * placed at the fan's root `at` — `dx` along the hull and `y` up from it,
 * and the pairs `dz` off the keel at their own signed z, port negative
 * (#642), yawed `spread` radians out from the keel on their own side —
 * holding a `_plate`, the kit's `plan` of `paddle` above `t` thick with a
 * `bevel` chamfer all round, because chitin has an edge and not a sheet's
 * corner; and a `_rib`, a bar of `rib.w` by `rib.h` down the plate's own
 * centreline from `rib.from` to `rib.to` of its length, sunk `rib.sink`
 * into the top face, in `ribMat`. The plates alternate through `skins`
 * from the telson outward.
 *
 * The ribs are the fan's light and the fan lights only singing — "each
 * plate of the fan lit along its rib" is the block's third band — so a
 * hull passes the lamp family's unlit finish (`ink.biolightUnlit`) and
 * never a lamp (docs/models-plan.md §3.2, rule 2). The telson is a plate
 * here and not `telson`'s cone: the block says the plates fold "into a
 * telson" under way, and a telson that is the middle plate of the fan is
 * what they fold into. Nothing on the fan points and nothing on it fires.
 *
 * The pairs are matched: "two a side about a telson" is the block's own
 * count, and an instrument is tuned symmetric. They are one of the Lure's
 * two matched pairs — `limbs`' ranks are the other, and its antennae
 * (#2027) are a pair of unequal lengths — and none carries light. Composed
 * as docs/models-plan.md §3.6 asks all the same:
 * each plate placed on its own side at its own signed z and its own yaw,
 * never through `bothSides`, so the match is a result and not a mirror.
 */
export function soundingFan(root, { skins, rib: ribMat }, opts) {
  const {
    at: [ax, ay] = [0, 0],
    t = 0.7,
    bevel = 0.35,
    rib = { w: 0.7, h: 0.4, from: 0.08, to: 0.92, sink: 0.1 },
    telson: tl,
    pairs,
  } = opts;
  const blade = (frame, name, shape, skin) => {
    add(frame, `${name}_plate`, plan(paddle(shape), t, bevel), skin);
    const ribLength = (rib.to - rib.from) * shape.length;
    add(frame, `${name}_rib`, box(ribLength, rib.h, rib.w), ribMat, [
      -(rib.from * shape.length + ribLength / 2),
      t / 2 + bevel + rib.h / 2 - rib.sink,
      0,
    ]);
  };
  const frame = group(root, 'telson', { at: [ax + (tl.dx ?? 0), ay + (tl.y ?? 0), 0] });
  blade(frame, 'telson', tl, skins[0]);
  pairs.forEach((p, i) => {
    // A yaw of +a about Y carries the plate's own −x onto (−cos a, +sin a):
    // aft and to starboard; the port plate takes −a.
    for (const side of ['s', 'p']) {
      const sgn = side === 'p' ? -1 : 1;
      const name = `fan_${side}${i}`;
      const f = group(root, name, {
        at: [ax + (p.dx ?? 0), ay + (p.y ?? 0), sgn * p.dz],
        rot: [0, sgn * p.spread, 0],
      });
      blade(f, name, p, skins[(i + 1) % skins.length]);
    }
  });
}

/**
 * The file ridge: one black fin down the abdomen's back at `z`, from
 * station `from` aft to `to`, `t` thick across the beam — a stridulating
 * file, a row of `teeth` along a crest. The crest is a straight line from
 * `top[0]` at `from` to `top[1]` at `to`, each tooth `tooth` tall above it
 * with its point `rake` of the pitch back from the tooth's forward foot,
 * so the teeth lean the way the navy's spines do; the fin's underside
 * follows the shell, `crown(x, z)` sampled twice a tooth and sunk `sink`
 * into it, so the ridge is rooted in every plate and every lip it crosses
 * and rides over the joints rather than following them. A crest line that
 * comes within `base` of the shell anywhere along the run is refused: a
 * file whose teeth are buried is a seam.
 *
 * One `ExtrudeGeometry` in the hull's own x–y plane, extruded across the
 * beam and centred on `z` — the kit's `plate` and `plan` lay an outline
 * flat, and a ridge stands on edge.
 */
export function fileRidge(root, black, opts) {
  const {
    crown,
    z,
    from,
    to,
    teeth,
    top: [yFrom, yTo],
    tooth = 0.8,
    rake = 0.3,
    sink = 0.8,
    base = 0.3,
    t = 0.7,
    name = 'file_ridge',
  } = opts;
  const pitch = (from - to) / teeth;
  const line = (x) => yFrom + ((yTo - yFrom) * (from - x)) / (from - to);
  const shape = new THREE.Shape();
  shape.moveTo(from, line(from));
  for (let i = 0; i < teeth; i++) {
    const foot = from - i * pitch;
    const crest = foot - rake * pitch;
    shape.lineTo(crest, line(crest) + tooth);
    shape.lineTo(foot - pitch, line(foot - pitch));
  }
  const n = teeth * 2;
  for (let k = 0; k <= n; k++) {
    const x = to + ((from - to) * k) / n;
    const y = crown(x, z);
    if (!Number.isFinite(y)) throw new Error(`${name}: no shell at x = ${x}, z = ${z}`);
    if (line(x) - y < base)
      throw new Error(
        `${name}: the crest at x = ${x} stands ${(line(x) - y).toFixed(2)} m over the shell` +
          ` — under the ${base} it needs`
      );
    shape.lineTo(x, y - sink);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, steps: 1 });
  geo.translate(0, 0, -t / 2);
  add(root, name, geo, black, [0, 0, z]);
}

/**
 * The plectrum limb: one limb raised over the back, `${name}_hip`,
 * `_femur`, `_knee`, `_tibia`, `_wrist` and the pick itself, `${name}`.
 * The joints are given — `hip` on the flank, `knee` above the shell or,
 * as the Lure's stands since #2027, outboard of it, `wrist` over the file,
 * the pick's `tip` just clear of its teeth — and
 * the bones are drawn between them on `plantedLimbs`' rule (`bone`): a
 * steel frustum `femur` and `tibia` in `[root, tip]` radius, a black orb
 * at each joint of `joints`' radii. The pick is a black cone from the
 * wrist to the tip, its base `pick.r` in radius and pressed to `pick.flat`
 * of that across the beam, so its broad face lies in the plane of the
 * stroke — along the hull — and its edge across the file's teeth. It was
 * four-sided; its count is the rule's on the cone as pressed since #919,
 * which Block 2c names among the squares that go to the rule. Its frame is built rather than taken from the minimal
 * rotation: +Y onto the aim, the beam axis kept as near the hull's beam
 * as the aim allows, and the third axis their cross — a cone aimed by the
 * minimal rotation lands its flat at whatever angle the rotation's axis
 * leaves it.
 *
 * The one limb on the hull that stands up, and a limb and not a spine:
 * it is jointed and it holds a tool. The block's "raised" is the state it
 * is built in (docs/models-plan.md §3.5); under way it lies flat.
 *
 * `tip` is what the pick is clad in, as `claw`'s is (#2248).
 */
export function plectrumLimb(root, { steel, black, tip: tipSkin = black }, opts) {
  const {
    hip,
    knee,
    wrist,
    tip,
    joints = { hip: 1.3, knee: 1.15, wrist: 0.85 },
    femur = [1.0, 0.85],
    tibia = [0.85, 0.65],
    pick = { r: 1.2, flat: 0.3 },
    name = 'plectrum',
    cut: rule = METRE,
  } = opts;
  noCount(name, opts, 'facets');
  const joint = (n, at, r) =>
    add(root, `${name}_${n}`, orb(rule, [r, r, r]), black, at, [0, 0, 0], [r, r, r]);
  joint('hip', hip, joints.hip);
  bone(root, `${name}_femur`, steel, femur, hip, knee, rule);
  joint('knee', knee, joints.knee);
  bone(root, `${name}_tibia`, steel, tibia, knee, wrist, rule);
  joint('wrist', wrist, joints.wrist);
  const W = new THREE.Vector3(...wrist);
  const T = new THREE.Vector3(...tip);
  const aim = T.clone().sub(W);
  const yAxis = aim.clone().normalize();
  const beam = new THREE.Vector3(0, 0, 1);
  const zAxis = beam.sub(yAxis.clone().multiplyScalar(beam.dot(yAxis))).normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
  const e = new THREE.Euler().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis),
    'XYZ'
  );
  const mid = W.clone().add(T).multiplyScalar(0.5).toArray();
  const pressed = { scale: [1, 1, pick.flat], rot: [e.x, e.y, e.z] };
  const sides = rule.cyl(0, pick.r, aim.length(), pressed, Math.PI / 4);
  add(root, name, cyl(0, pick.r, aim.length(), sides, Math.PI / 4), tipSkin, mid, [e.x, e.y, e.z], [
    1,
    1,
    pick.flat,
  ]);
}

/**
 * A reaching antenna (#2027, the Lure's): the silhouette law's second reach,
 * "Paired claws, antennae or planted limbs reach ahead of the head with
 * open water between them" (docs/factions.md), where `claw` is the first
 * and `plantedLimbs` `to` the third, the Acolyte's. Two parts under
 * `name`: `${name}_scape`, the stout base, from `shoulder` — `[x, y, z]`
 * with `z` unsigned and the side signing it (port −z, #642), as `clawReach`
 * takes a claw's — `scape.length` at `scape.splay` radians outboard of dead
 * ahead and `scape.rise` up to the elbow; and `${name}`, the whip, from the
 * elbow `whip.length` at `whip.splay` outboard to a bend and from the bend
 * dead ahead and level to the station `whip.to`, where its point is. Each
 * part is one five-sided run (`limbRun`), `scape.r` `[root, elbow]` and
 * `whip.r` `[elbow, bend, point]`, so the bend is a joint and the whip a
 * limb, not a cone.
 *
 * The last run lies dead ahead for `clawReach`'s reason: a hull can land its
 * bow on the point, since a run laid along the hull has a box as long as itself
 * and the bake measures boxes (kit.mjs `metreTrue`). Each antenna is its own
 * call at its own numbers, as each claw is, so one is the longer and
 * nothing here mirrors the other. The Chorister's two calls take one set
 * of numbers (#2027), and so do the Treble's: each hull's accent is its
 * gun, and its antennae are a matched pair, both points on the bow. The
 * Precentor's two are a matched pair too (#2066), its accent the sixth
 * hydrophone. The
 * path mirrors and the five-sided section does not, so the two boxes
 * differ by centimetres.
 * Returns `elbow`, `bend` and `tip` as
 * `[x, y, z]`, for a header that states where they are.
 *
 * `comb` makes the antenna a hydrophone comb (#2027, the Verger's): a rank
 * of `comb.count` spines, `${name}_hydrophone_i`, down the whip's last run
 * on its outboard side, the first `comb.from` ahead of the bend and the
 * rest `comb.pitch` ahead of one another. Each is a five-sided cone of
 * `comb.r` in `comb.mat`, its base on the whip's axis, lying level and
 * pointing outboard, `comb.rake` radians ahead of athwartships;
 * `comb.lengths` `[first, last]` shortens them evenly toward the point.
 * They are the Precentor's hydrophones (`arrayBoom`) laid over, since a
 * spine stood up on a boom is a dot from above and one laid level is a
 * tooth in the plan; the Precentor's own rank has lain over toward the
 * bow since #2066 (`arrayBoom` `lay`). A spine past the whip's point is refused. With a comb
 * the return carries `teeth`, each spine's point as `[x, y, z]`. The Lure
 * passes none and is unchanged. The Cruiser passes one to both antennae
 * (#2075), two calls at one set of numbers but the point, since the SIZE
 * CLASS block gives that hull two combs.
 *
 * `branch` forks the antenna at its elbow (#2027, the Succentor's): a
 * second whip, `${name}_branch`, one more five-sided run from the same
 * elbow, `branch.length` at `branch.splay` outboard of dead ahead — inboard
 * when negative — to its own bend, and from there level to the station
 * `branch.to`, on `branch.r` `[elbow, bend, point]`. Its last run holds
 * `branch.sweep` radians outboard of dead ahead, inboard when negative,
 * and lies dead ahead with none. The whip's last run cannot sweep, since
 * the bow lands on it; the branch's can, and has to: two runs laid
 * parallel from one elbow are a fixed finger and a dactyl, which is a
 * claw, and the same two runs spread are feelers. A crustacean's
 * antennule, the shorter ramus beside the long one: a hull that gives it
 * to one antenna only reaches with three whips, and the odd one is a part
 * with no partner across the keel. Drawn after the whip and before any
 * comb, and the return carries `branch`, its `bend` and `tip`. The Lure
 * and the Verger pass none and are unchanged.
 */
export function antenna(root, { scape: scapeMat, whip: whipMat }, opts) {
  const { side, name = `antenna_${side}`, shoulder: [x, y, z], scape, whip, comb, branch } = opts;
  if (side !== 'p' && side !== 's')
    throw new Error(`${name}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
  const sgn = side === 'p' ? -1 : 1;
  const from = [x, y, sgn * z];
  // A step `length` long at `outboard` radians off dead ahead, in plan, `up` higher.
  const ahead = ([px, py, pz], length, outboard, up = 0) => [
    px + length * Math.cos(outboard),
    py + up,
    pz + sgn * length * Math.sin(outboard),
  ];
  const elbow = ahead(from, scape.length, scape.splay, scape.rise ?? 0);
  const bend = ahead(elbow, whip.length, whip.splay ?? 0);
  if (whip.to <= bend[0])
    throw new Error(`${name}: the whip's point at ${whip.to} is not ahead of its bend at ${bend[0]}`);
  const tip = [whip.to, bend[1], bend[2]];
  limbRun(root, `${name}_scape`, [from, elbow], scape.r, scapeMat);
  limbRun(root, name, [elbow, bend, tip], whip.r, whipMat);
  let fork;
  if (branch) {
    const turn = ahead(elbow, branch.length, branch.splay ?? 0);
    if (branch.to <= turn[0])
      throw new Error(
        `${name}_branch: its point at ${branch.to} is not ahead of its bend at ${turn[0]}`
      );
    const drift = sgn * (branch.to - turn[0]) * Math.tan(branch.sweep ?? 0);
    fork = { bend: turn, tip: [branch.to, turn[1], turn[2] + drift] };
    limbRun(root, `${name}_branch`, [elbow, fork.bend, fork.tip], branch.r, whipMat);
  }
  if (!comb) return fork ? { elbow, bend, tip, branch: fork } : { elbow, bend, tip };
  const { count, from: first = 0, pitch, lengths, r: toothR, rake = 0.5, mat: toothMat } = comb;
  // Outboard and `rake` ahead of athwartships, level: a cone's apex is +Y.
  const dir = new THREE.Vector3(Math.sin(rake), 0, sgn * Math.cos(rake));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  const teeth = [];
  for (let i = 0; i < count; i++) {
    const at = bend[0] + first + pitch * i;
    if (at >= tip[0])
      throw new Error(`${name}_hydrophone_${i}: station ${at} is past the whip's point at ${tip[0]}`);
    const length = lengths[0] + ((lengths[1] - lengths[0]) * i) / Math.max(1, count - 1);
    const toothName = `${name}_hydrophone_${i}`;
    add(
      root,
      toothName,
      spike(toothR, length, section(toothName, 5)),
      toothMat,
      [at + (dir.x * length) / 2, bend[1], bend[2] + (dir.z * length) / 2],
      [e.x, e.y, e.z]
    );
    teeth.push([at + dir.x * length, bend[1], bend[2] + dir.z * length]);
  }
  return fork ? { elbow, bend, tip, teeth, branch: fork } : { elbow, bend, tip, teeth };
}

/**
 * A folded manipulator (#2027, the Abyssal Submersible's): a limb drawn by
 * its joints and shut, its claw laid back from the last joint toward the
 * hull. The silhouette law holds a brief that folds its limbs "to the rank
 * at its folded pose: the elbows stand clear" (docs/factions.md), and
 * `limbs` cannot draw that: its limb is one straight spar. Here `hip`,
 * `elbow` and `tip` are `[x, y, z]` with `z` unsigned and the side signing
 * it (port −z, #642), as `clawReach` takes a shoulder. A limb of two bones
 * gives `wrist` as well and folds there.
 *
 * Parts, in this order: `${name}_arm`, a frustum from the hip to the elbow
 * (`bone`, `r.arm` `[root, end]`); `${name}_elbow`, an orb of `r.elbow` on
 * the joint; with a wrist, `${name}_forearm` from the elbow to it and
 * `${name}_wrist` on it, by `r.forearm` and `r.wrist`; and `${name}_claw`,
 * one five-sided run (`limbRun`) from the last joint to `tip`, on
 * `claw.r` `[root, belly, point]`. The claw's belly stands `claw.bow`
 * metres off the straight line, `claw.at` of the way along it, on the side
 * away from the bone it folds back along, so it is a talon and not a cone.
 *
 * Each limb is its own call at its own numbers. A hull that wants a
 * matched pair calls it once a side with the same numbers, which is the
 * one mirrored pair the navy allows (`limbs`). Returns the joints and the
 * claw's belly as placed, `[x, y, z]` each with `z` signed, for a header
 * that states where they are.
 */
export function manipulator(root, { arm: armMat, joint: jointMat, claw: clawMat }, opts) {
  const { side, name, hip, elbow, wrist, tip, r, claw, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  if (side !== 'p' && side !== 's')
    throw new Error(`${name}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
  const sgn = side === 'p' ? -1 : 1;
  const signed = ([x, y, z]) => [x, y, sgn * z];
  const joints = [hip, elbow, ...(wrist ? [wrist] : [])].map(signed);
  const point = signed(tip);
  const knob = (n, at, radius) =>
    add(root, `${name}_${n}`, orb(rule, [radius, radius, radius]), jointMat, at, [0, 0, 0], [
      radius,
      radius,
      radius,
    ]);
  bone(root, `${name}_arm`, armMat, r.arm, joints[0], joints[1], rule);
  knob('elbow', joints[1], r.elbow);
  if (wrist) {
    bone(root, `${name}_forearm`, armMat, r.forearm, joints[1], joints[2], rule);
    knob('wrist', joints[2], r.wrist);
  }
  // The claw's belly: off its own line, in the plane of the fold, away from
  // the bone the claw shuts back along.
  const last = new THREE.Vector3(...joints[joints.length - 1]);
  const run = new THREE.Vector3(...point).sub(last);
  const back = new THREE.Vector3(...joints[joints.length - 2]).sub(last);
  const away = back.addScaledVector(run, -back.dot(run) / run.lengthSq()).normalize().negate();
  const belly = last
    .clone()
    .addScaledVector(run, claw.at ?? 0.5)
    .addScaledVector(away, claw.bow ?? 0)
    .toArray();
  limbRun(root, `${name}_claw`, [last.toArray(), belly, point], claw.r, clawMat);
  return { hip: joints[0], elbow: joints[1], wrist: wrist ? joints[2] : null, belly, tip: point };
}

/**
 * Walking limbs folded at the knee (#2027, the Succentor's): two matched
 * ranks, `limb_${side}${i}` and `limb_${side}${i}_knee` at each station of
 * `xs`. The silhouette law holds a brief that folds its limbs "to the rank
 * at its folded pose: the elbows stand clear" (docs/factions.md), and
 * `limbs` cannot stand a joint clear: its limb is one straight spar, and
 * folded far enough to lie under a deck it is under the plan too.
 *
 * Each limb is one five-sided run (`limbRun`) through three joints, on `r`
 * `[hip, knee, foot]`. The hip is on the flank `rim(x, hip.y)` finds,
 * `hip.sink` inside it. The thigh runs `knee.out` outboard of the hip and
 * `knee.rise` up to the knee. The shank comes back `foot.in` inboard and
 * `foot.drop` down to the foot, which hangs under the rim: the limb is a
 * leg shut, and what stands clear of the shell is its knee. `sweep` turns
 * the whole fold that many radians ahead of athwartships, one angle for
 * the rank. The knee is an orb of `knee.r` in `black` on the joint, which
 * also closes the wedge two frusta leave where they meet at a sharp angle.
 *
 * A matched pair a station, port the mirror of starboard, as `limbs` is:
 * the limbs carry no light, and a rank paired across the keel is the
 * law's. A station whose flank the shell does not reach is refused.
 * Returns the joints, `[{ side, i, hip, knee, foot }]`, `[x, y, z]` each
 * with `z` signed, for a header that states where they are.
 */
export function foldedLimbs(root, { steel, black }, opts) {
  const { xs, rim, hip, knee, foot, r, sweep = 0, cut: rule = METRE } = opts;
  noCount('foldedLimbs', opts, 'facets');
  const joints = [];
  bothSides((side, sgn) =>
    xs.forEach((x, i) => {
      const name = `limb_${side}${i}`;
      const flank = rim(x, hip.y);
      if (flank <= hip.sink) throw new Error(`${name}: no shell to root in at x = ${x}, y = ${hip.y}`);
      // Outboard along the fold's own line, `sweep` ahead of athwartships.
      const step = ([px, py, pz], out, up) => [
        px + Math.sin(sweep) * out,
        py + up,
        pz + sgn * Math.cos(sweep) * out,
      ];
      const hipAt = [x, hip.y, sgn * (flank - hip.sink)];
      const kneeAt = step(hipAt, knee.out, knee.rise);
      const footAt = step(kneeAt, -foot.in, -foot.drop);
      limbRun(root, name, [hipAt, kneeAt, footAt], r, steel);
      const s = [knee.r, knee.r, knee.r];
      add(root, `${name}_knee`, orb(rule, s), black, kneeAt, [0, 0, 0], s);
      joints.push({ side, i, hip: hipAt, knee: kneeAt, foot: footAt });
    })
  );
  return joints;
}

/**
 * Walking limbs planted and splayed (#2027, the Dredge's): two matched
 * ranks, `limb_${side}${i}` and `limb_${side}${i}_knee`, a pair at each
 * entry of `limbs`, `{ x, rake }`. The stance of a hull that walks the
 * floor it holds: the knee stands high and clear of the shell and the
 * foot comes down outboard of it, where `foldedLimbs` shuts the shank back
 * under the deck and `plantedLimbs`, the Acolyte's, stands each limb on a
 * hydrophone and carries the hull's light on its knees, so it pairs across
 * the keel only where its hull passes `paired` (#2066).
 *
 * Each limb is one five-sided run (`limbRun`) through four joints, on `r`
 * `[hip, turn, knee, foot]`. The hip is on the flank `rim(x, hip.y)`
 * finds, `hip.sink` inside it. From there every step is measured along
 * the limb's own line in plan, `rake` radians ahead of athwartships and
 * astern when negative: `turn.out` outboard and `turn.rise` up to the
 * turn, where the limb has come out from under the rim; `knee.out` and
 * `knee.rise` on to the knee; `foot.out` further outboard and `foot.drop`
 * down to the foot. The knee is an orb of `knee.r` in `black` on the
 * joint, which also closes the wedge the thigh and the shank leave where
 * they meet. One set of numbers draws the whole rank and only `rake`
 * varies down it, so the feet stand on one level and the ranks fan as a
 * crab's do, the hind legs astern and the fore legs ahead.
 *
 * A matched pair a station, port the mirror of starboard, as `limbs` and
 * `foldedLimbs` are: these carry no light, and a rank paired across the
 * keel is the law's (docs/factions.md, "Silhouette law"). A station whose
 * flank the shell does not reach is refused, and so is a turn or a knee
 * that is not outboard of the flank at its own station and height: a limb
 * that has not left the shell stands clear of nothing. Returns the joints,
 * `[{ side, i, hip, turn, knee, foot }]`, `[x, y, z]` each with `z`
 * signed, for a header that states where they are.
 */
export function splayedLimbs(root, { steel, black }, opts) {
  const { limbs: list, rim, hip, turn, knee, foot, r, cut: rule = METRE } = opts;
  noCount('splayedLimbs', opts, 'facets');
  const joints = [];
  bothSides((side, sgn) =>
    list.forEach(({ x, rake = 0 }, i) => {
      const name = `limb_${side}${i}`;
      const flank = rim(x, hip.y);
      if (flank <= hip.sink) throw new Error(`${name}: no shell to root in at x = ${x}, y = ${hip.y}`);
      // Outboard along the limb's own line, `rake` ahead of athwartships.
      const step = ([px, py, pz], out, up) => [
        px + Math.sin(rake) * out,
        py + up,
        pz + sgn * Math.cos(rake) * out,
      ];
      const hipAt = [x, hip.y, sgn * (flank - hip.sink)];
      const turnAt = step(hipAt, turn.out, turn.rise);
      const kneeAt = step(turnAt, knee.out, knee.rise);
      const footAt = step(kneeAt, foot.out, -foot.drop);
      for (const [what, at] of [['turn', turnAt], ['knee', kneeAt]])
        if (Math.abs(at[2]) <= rim(at[0], at[1]))
          throw new Error(`${name}: its ${what} is inside the shell at x = ${at[0].toFixed(2)}, y = ${at[1].toFixed(2)}`);
      limbRun(root, name, [hipAt, turnAt, kneeAt, footAt], r, steel);
      const s = [knee.r, knee.r, knee.r];
      add(root, `${name}_knee`, orb(rule, s), black, kneeAt, [0, 0, 0], s);
      joints.push({ side, i, hip: hipAt, turn: turnAt, knee: kneeAt, foot: footAt });
    })
  );
  return joints;
}

/**
 * A mandible drawn out (#2027, the Dredge's): `mandible_${side}`, one
 * five-sided run (`limbRun`) from `root`, `[x, y, z]` with `z` unsigned and
 * the side signing it (port −z, #642), through a joint a `runs` entry, on
 * `r`, one radius a joint. Each run is `{ length, splay, drop }`: `length`
 * metres in plan at `splay` radians outboard of dead ahead, inboard when
 * negative, and `drop` metres down over it. So a mandible is drawn as a
 * jaw is: out from its socket, round, and hooked back in toward the keel
 * at its point, where an `antenna` runs dead ahead and a `claw` is an arm
 * and a hand with two fingers on it. `scoopBow`'s own `mandibles` are a
 * straight cone a side, the model the Dredge was ported from.
 *
 * The last run gives `to` in place of `length`: the station its point
 * lands on. A hooked point is not laid along the hull, so its foremost
 * vertex is not on its axis, and the bake measures a model by its parts'
 * boxes (kit.mjs `metreTrue`). The run is therefore built, measured and
 * lengthened until the buffer's own foremost vertex is on `to`, and a
 * mandible whose foremost vertex is not on its point is refused. Each
 * mandible is its own call at its own numbers, as each claw and each
 * antenna is, so one is the longer and nothing here mirrors the other.
 *
 * `socket` is the black block the jaw is set in, `mandible_root_${side}`,
 * a cube that many metres on a side centred on the root. `teeth` are black
 * five-sided cones off the jaw's inner edge, `mandible_${side}_tooth_i`,
 * each `{ run, at, length, r, rake }`: its base on the axis of run `run`,
 * `at` of the way along it, lying level and pointing in toward the keel,
 * `rake` radians toward the point from square to the run. Returns the
 * joints and the teeth's points, `[x, y, z]` each with `z` signed, for a
 * header that states where they are.
 *
 * `tooth` is what the teeth are clad in, as `claw`'s `tip` is (#2248).
 */
export function mandible(root, { steel, black, tooth = black }, opts) {
  const { side, root: [x, y, z], runs, r, socket, teeth = [] } = opts;
  if (side !== 'p' && side !== 's')
    throw new Error(`mandible_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`);
  const sgn = side === 'p' ? -1 : 1;
  const name = `mandible_${side}`;
  const sides = section(name, 5);
  const last = runs[runs.length - 1];
  if (r.length !== runs.length + 1)
    throw new Error(`${name}: ${r.length} radii for ${runs.length + 1} joints — one a joint`);
  if (last.to === undefined || last.length !== undefined)
    throw new Error(`${name}: the last run ends on a station, \`to\`, and takes no \`length\``);
  // The joints, for a given length of the last run.
  const through = (lastLength) => {
    const points = [[x, y, sgn * z]];
    runs.forEach(({ length, splay = 0, drop = 0 }, k) => {
      const run = k === runs.length - 1 ? lastLength : length;
      const [px, py, pz] = points[k];
      points.push([px + run * Math.cos(splay), py - drop, pz + sgn * run * Math.sin(splay)]);
    });
    return points;
  };
  const ahead = Math.cos(last.splay ?? 0);
  let length = (last.to - through(0)[runs.length][0]) / ahead;
  let over = Infinity;
  for (let k = 0; k < 12 && Math.abs(over) > 1e-9; k++) {
    if (!(length > 0))
      throw new Error(`${name}: its point at ${last.to} is not ahead of its last joint`);
    const buffer = runOf(through(length), r, sides);
    buffer.computeBoundingBox();
    over = buffer.boundingBox.max.x - last.to;
    length -= over / ahead;
  }
  if (Math.abs(over) > 1e-6)
    throw new Error(`${name}: its foremost vertex is not on its point — ${over.toFixed(4)} m off ${last.to}`);
  const joints = through(length);
  add(root, `mandible_root_${side}`, box(socket, socket, socket), black, joints[0]);
  limbRun(root, name, joints, r, steel);
  const up = new THREE.Vector3(0, 1, 0);
  const points = teeth.map(({ run, at, length: toothLength, r: toothR, rake = 0 }, i) => {
    const a = new THREE.Vector3(...joints[run]);
    const b = new THREE.Vector3(...joints[run + 1]);
    const base = a.clone().lerp(b, at);
    // Along the run in plan, and square to it on the keel's side.
    const along = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
    const inboard = new THREE.Vector3(-along.z, 0, along.x);
    if (inboard.z * sgn > 0) inboard.negate();
    const dir = inboard.multiplyScalar(Math.cos(rake)).addScaledVector(along, Math.sin(rake));
    const e = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(up, dir),
      'XYZ'
    );
    const toothName = `${name}_tooth_${i}`;
    add(
      root,
      toothName,
      spike(toothR, toothLength, section(toothName, 5)),
      tooth,
      base.clone().addScaledVector(dir, toothLength / 2).toArray(),
      [e.x, e.y, e.z]
    );
    return base.addScaledVector(dir, toothLength).toArray();
  });
  return { joints, teeth: points };
}

/* --------------------------------------------------------------------------
 * Structures. A settlement is the same architecture grown four ways, so the
 * base / mount / head / barrel family lives here beside the hull vocabulary
 * rather than in any one structure script (#553, off #540 Phase 3).
 *
 * The Directorate's structures are the carapace laid down: a mound plated in
 * scutes instead of tergites, a browed head, and a segmented stinger for a
 * gun. Asymmetric, yet regimented — the rule that places the scutes is
 * regular and the result never mirrors, so `photophores` refuses a mirrored
 * pair on this navy's turret exactly as it does on its hulls.
 * ------------------------------------------------------------------------ */

/**
 * The exchanger on the end of a Vent Tap's draw arm, on `bearing` (#608),
 * grown as a carapace: a squashed orb in `skin`, the dark seam orb where it
 * meets the pipe, three spines raked off its back, four photophores in
 * `crimson` lying on its upper face, and the claw that grips the ground
 * beyond. The script passes `skin` violet on the even arms and red on the
 * odd, as the tergites alternate along a hull. Distances are metres out
 * along the bearing, as the kit's `ventDrawArm` takes them.
 *
 * Two things are the approved file's and are carried across rather than
 * corrected (#540): the spines rake toward *global* +x on every arm, not out
 * along their own; and the spines and the photophores stagger either side of
 * their rank in global z, so no two arms carry the same pattern. The file's
 * third oddity is not: it set the photophores at y 8 and 9, inside the
 * shell, where the top-down bake never saw them. They are the last lamps
 * of the pipe run — "lamps along every pipe run", one reading for all
 * four navies (#890 review, ruling 5) — so each stud now sits on the
 * carapace's surface at its own station: `count` studs at `from` and
 * `pitch` along the arm, staggered `stagger` in global z as the file has
 * them, each seated on whichever of the two orbs — the carapace or the
 * seam — stands higher where its plan position meets them, and laid to
 * that surface's slope there, half its height proud along the normal. A
 * station neither orb covers — the first two arms' global-z stagger
 * carries one stud past the nose — is drawn back along the arm to `reach`
 * of the carapace's extent at that beam, and says nothing else; the same
 * stagger carries one stud onto the seam, and it sits there, on the run's
 * side of the shell. The seat is the *built* face, not the ideal orb: the
 * shells are low-facet (`scute(12, 6)` and `scute(8, 6)`), their faces lie
 * inside the ellipsoid by up to a third of a stud's height, and a stud
 * set on the ellipsoid floats (#890 round 3, F1); the rule cuts both
 * coarser still since #919 (`cut`). So each station is ray
 * cast straight down onto the two meshes as built, and the stud is laid
 * on the face the ray hits, its underside in that face's plane, tilted to
 * the face's own normal — taken from the face's three vertices in world
 * space, since a scaled orb's `face.normal` is in its own frame and the
 * scale is not uniform. The lift along the normal moves a centre a few
 * tenths of a metre in plan where the face slopes. The photophores are
 * `photophores` below, each with its own rotation, so the no-mirrored-pair
 * rule holds on the tap as it does on a hull.
 */
export function carapaceHead(root, { skin, black, steel, crimson }, opts) {
  const { bearing: a, at, carapace, seam, spines, photophores: rank, claw } = opts;
  const { cut: rule = METRE } = opts;
  const shells = [
    add(root, 'carapace', orb(rule, carapace.r), skin, polar(a, at, carapace.y), [0, -a, 0], carapace.r),
    add(root, 'carapace_seam', orb(rule, seam.r), black, polar(a, seam.at, seam.y), [0, -a, 0], seam.r),
  ];
  spines.lengths.forEach((length, i) => {
    const [x, y, z] = polar(a, at + (spines.from + spines.pitch * i), spines.y);
    add(root, `spine_${i}`, spike(spines.r, length, section('spine', 5)), black, [x, y, z + spines.stagger[i]], [
      0,
      0,
      spines.rake,
    ]);
  });
  // `reach` 0.75 landed the drawn-back stud mid-facet on the file's 12 × 6
  // scute (0.8 put it on a facet corner, and a corner of it hung 0.9 m over
  // the neighbouring face); the ray seats it on the face as the rule cuts it.
  const { count = 4, from, pitch, stagger, size, h, reach = 0.75 } = rank;
  const along = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
  const across = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
  const up = new THREE.Vector3(0, 1, 0);
  const yawQ = new THREE.Quaternion().setFromAxisAngle(up, -a);
  const origin = new THREE.Vector3(...polar(a, at, 0));
  // The built face under a station: the highest hit of a ray straight down
  // onto the two shells as they stand, and that face's normal from its own
  // three vertices. Nothing where neither shell is under the station.
  root.updateMatrixWorld(true);
  const caster = new THREE.Raycaster();
  const seatAt = (u, v) => {
    const s = origin.clone().addScaledVector(along, u).addScaledVector(across, v);
    caster.set(new THREE.Vector3(s.x, 1e3, s.z), new THREE.Vector3(0, -1, 0));
    const hit = caster.intersectObjects(shells, false)[0];
    if (!hit) return null;
    const pos = hit.object.geometry.attributes.position;
    const [p0, p1, p2] = [hit.face.a, hit.face.b, hit.face.c].map((k) =>
      new THREE.Vector3().fromBufferAttribute(pos, k).applyMatrix4(hit.object.matrixWorld)
    );
    const n = p1.sub(p0).cross(p2.sub(p0)).normalize();
    return { point: hit.point, n: n.y < 0 ? n.negate() : n };
  };
  const spots = [];
  for (let i = 0; i < count; i++) {
    // The station in the shell's frame: along the arm, and across it from
    // the file's global-z stagger.
    const d = new THREE.Vector3(...polar(a, at + from + pitch * i, 0))
      .sub(origin)
      .add(new THREE.Vector3(0, 0, i % 2 ? stagger : -stagger));
    const v = d.dot(across);
    let u = d.dot(along);
    let seat = seatAt(u, v);
    if (!seat) {
      const [A, , C] = carapace.r;
      const extent = reach * A * Math.sqrt(Math.max(0, 1 - (v / C) ** 2));
      u = Math.max(-extent, Math.min(extent, u));
      seat = seatAt(u, v);
    }
    const q = new THREE.Quaternion().setFromUnitVectors(up, seat.n).multiply(yawQ);
    const e = new THREE.Euler().setFromQuaternion(q);
    const p = seat.point.clone().addScaledVector(seat.n, h / 2);
    spots.push([`photophore_${i}`, p.x, p.y, p.z, [e.x, e.y, e.z]]);
  }
  photophores(root, crimson, { size, h, spots });
  // Laid along the arm as the draw pipe is, then raised `claw.raise` radians
  // toward vertical: the approved file's lean is π/2 − 0.8 to the bit.
  add(root, 'anchor_claw', spike(claw.r, claw.length, section('anchor_claw', 5)), steel, polar(a, claw.at, claw.y), [
    0,
    -a,
    claw.raise - Math.PI / 2,
  ]);
}

/**
 * The mound: a chitinous dome, the collar the head turns in, and the skirt
 * where the dome meets the ground.
 *
 * As the approved turret draws it — `mound`, `collar` and `skirt`, each with
 * its own numbers and its `drawn` placement, built in the file's order
 * (mound, collar, skirt): the mound a `shell` of radius `r` cut `down` of the
 * way to the pole, the collar and the skirt toruses of `R` and `tube`.
 * Every count is the rule's as the node places the part (`cut`, #919), but
 * a tube's section a script names (`torusOf`): the file's were [10, 6],
 * [5, 9] and [4, 14], and the collar keeps its five.
 */
export function carapaceMound(root, { violet, black, steel }, opts) {
  const { mound, collar, skirt, cut: rule = METRE } = opts;
  noCount('base_mound', mound, 'facets');
  part(root, 'base_mound', shellOf(rule, mound.r, mound, by(mound, zLong)), violet, mound);
  const collarRing = torusOf(rule, 'base_collar', collar.R, collar.tube, collar.facets, by(collar, zLong));
  part(root, 'base_collar', torus(collar.R, collar.tube, ...collarRing), steel, collar);
  const skirtRing = torusOf(rule, 'mound_skirt', skirt.R, skirt.tube, skirt.facets, by(skirt, zLong));
  part(root, 'mound_skirt', torus(skirt.R, skirt.tube, ...skirtRing), black, skirt);
}

/**
 * Scutes plated round the mound, alternating through `skins`. The rank is
 * regular in rule and never regular in result — the sizes are the plates'
 * own.
 *
 * As the approved turret draws them: an orb each of its own `r`, squashed
 * to a plate and laid on the flank by its own node (`drawn`, with the
 * plate's scale) — yawed near its bearing, pitched down the slope and
 * rolled a little, each its own way — and cut by the rule as pressed
 * (`cut`, #919; the file's seven by five).
 */
export function baseScutes(root, skins, opts) {
  const { scutes, cut: rule = METRE } = opts;
  noCount('baseScutes', opts, 'facets');
  scutes.forEach((s, i) =>
    part(root, `base_scute_${i}`, shellOf(rule, s.r, {}, by(s, zLong)), skins[i % skins.length], s)
  );
}

/**
 * The head: a pod that trains, the brow shelved over it, the antennae raked
 * off the brow, and the counter-spike that balances the stinger astern.
 *
 * As the approved turret draws it, the head is a frame of its own — the
 * file's `turret_head` node, trained 0.3 rad off the mound's axis — and every
 * part carries its numbers in that frame: `pod` an orb of `r` and `facets`,
 * `brow` a `shell` open `round` of a turn and `down` deep, `antennae` cones
 * `r` at the foot and `length` tall, each by its own node. The placement at
 * the top of `opts` is the frame's (kit.mjs `group`), and the frame is
 * returned so the stinger can be grown in it, as the file hangs
 * `barrel_group` off `turret_head`; the counter-spike is `counterSpike`
 * below, because the file grows it *after* the stinger and the order is part
 * of what the model is (check.mjs compares in order).
 */
export function browHead(root, { red, black, violet }, opts) {
  const head = group(root, 'turret_head', opts);
  const { pod, brow, antennae, cut: rule = METRE } = opts;
  noCount('head_pod', pod, 'facets');
  noCount('head_brow', brow, 'facets');
  part(head, 'head_pod', shellOf(rule, pod.r, {}, by(pod, zLong)), red, pod);
  part(head, 'head_brow', shellOf(rule, brow.r, brow, by(brow, zLong)), black, brow);
  // The antennae go to the rule (Block 2c): their four was the file's and
  // `brow_antenna` is no part the four-section names.
  antennae.forEach((a, i) => {
    const name = `brow_antenna_${i}`;
    part(head, name, spikeOf(rule, name, a.r, a.length, a.facets, by(a, zLong)), violet, a);
  });
  return head;
}

/**
 * The counter-spike on the head's frame, as the approved turret draws it: a
 * cone `r` at the foot and `length` tall with `facets` sides, laid by its own
 * node — pitched back 1.9 rad and yawed 0.5 in the file. Its own builder
 * rather than a line of `browHead`, because the file grows it after the
 * stinger.
 */
export function counterSpike(head, violet, opts) {
  const { r, length, facets = 5 } = opts;
  part(head, 'counter_spike', spike(r, length, section('counter_spike', facets)), violet, opts);
}

/**
 * The gun as a stinger: `segments` tapering along the run from `from` to
 * `to`, each barbed on its upper shoulder, closing on the tip and its one
 * lit pip.
 *
 * Segmented rather than lathed, for the reason the tergites are: a carapace
 * is plates, and the seams between them are the shape.
 *
 * As the approved turret draws it, the stinger is a frame off the head — the
 * file's `barrel_group`, placed by the top of `opts` — and `segments` is the
 * list of them: each a frustum of `radii` [tip end, root end], `length` and
 * `facets` at its own station up the frame's Y, alternating steel and violet
 * from the root, with its `barb` — a torus of `R`, `tube` and `facets` — at
 * its foot; then `tip`, a cone, and `pip`, an orb.
 */
export function stingerBarrel(root, { steel, violet, black, pip }, opts) {
  const g = group(root, 'barrel_group', opts);
  const { cut: rule = METRE } = opts;
  opts.segments.forEach(({ barb, ...s }, i) => {
    const skin = i % 2 ? violet : steel;
    noCount(`barrel_seg_${i}`, s, 'facets');
    const [rt, rb] = s.radii;
    const sides = rule.cyl(rt, rb, s.length, by(s, zLong));
    part(g, `barrel_seg_${i}`, cyl(rt, rb, s.length, sides), skin, s);
    const barbRing = torusOf(rule, `barrel_barb_${i}`, barb.R, barb.tube, barb.facets, by(barb, zLong));
    part(g, `barrel_barb_${i}`, torus(barb.R, barb.tube, ...barbRing), black, barb);
  });
  const { tip, pip: pp } = opts;
  noCount('muzzle_pip', pp, 'facets');
  const point = spikeOf(rule, 'stinger_tip', tip.r, tip.length, tip.facets, by(tip, zLong));
  part(g, 'stinger_tip', point, black, tip);
  part(g, 'muzzle_pip', new THREE.SphereGeometry(pp.r, ...rule.orb(pp.r, by(pp, zLong))), pip, pp);
  return g;
}

/**
 * Claw grips on the seabed. The `index` is given rather than counted because
 * the approved turret's rank runs 0, 1, 2, 4, 5 — a gap where a claw was never
 * grown, and "asymmetric, yet regimented" is exactly what a rank with a hole
 * in it is.
 *
 * As the approved turret draws them: a cone each, `r` at the foot and
 * `length` tall with `facets` sides, laid by its own node so that its point
 * rises out and up from a base near the mound. Skins alternate by the claw's
 * *number*, so the gap leaves 4 red beside 5 black — the file's rule, which a
 * count along the list gets the other way round.
 *
 * `name` is the rank's stem where a file names it otherwise — the Bastion's
 * `anchor_claw_0..7` (2 and 6 never grown) and the Cantor's `skirt_claw_0..9`
 * (3 and 7) — and a grip given its own `skin` wears it in place of the rule:
 * both of those files skin their claws by no rule a count can recover (the
 * Bastion's run red, black, red, black, black, black along 0, 1, 3, 4, 5, 7).
 * The placement is `drawn` on a Z-long export and `laid` on an X-long one
 * (`place`, below the structures).
 */
export function clawGrips(root, skins, { grips, facets = 5, name = 'claw_grip' }) {
  grips.forEach((c) =>
    place(
      root,
      `${name}_${c.index}`,
      spike(c.r, c.length, section(`${name}_${c.index}`, facets)),
      c.skin ?? skins[c.index % skins.length],
      c
    )
  );
}

/**
 * The magazine on one flank, its feed, and the flange into the collar.
 *
 * As the approved turret draws it, in the file's order — `pipe`, `pod`,
 * `flange`: the feed a straight frustum of `radii`, `length` and `facets`,
 * leaned by its node; the pod a capsule (kit.mjs `capsule`, `facets` [cap,
 * radial]); the flange a torus.
 */
export function magazine(root, { steel, red }, { pipe, pod, flange, cut: rule = METRE }) {
  noCount('feed_pipe', pipe, 'facets');
  noCount('ammo_pod', pod, 'facets');
  const [rt, rb] = pipe.radii;
  const sides = rule.cyl(rt, rb, pipe.length, by(pipe, zLong));
  part(root, 'feed_pipe', cyl(rt, rb, pipe.length, sides), steel, pipe);
  part(root, 'ammo_pod', capsule(pod.r, pod.length, ...rule.capsule(pod.r, by(pod, zLong))), steel, pod);
  const ring = torusOf(rule, 'feed_flange', flange.R, flange.tube, flange.facets, by(flange, zLong));
  part(root, 'feed_flange', torus(flange.R, flange.tube, ...ring), red, flange);
}

/* --------------------------------------------------------------------------
 * The Slipway (#652): the Directorate's yard on the kit's skeleton (kit.mjs
 * `slipwayBed`, `slipwayGantry`, `slipwayHeadGate`). What is the
 * Directorate's is the hull on the blocks — a squashed carapace orb in
 * red — the posts, which lean: a steel cone of a leg with a black claw
 * hooked over the beam, a red cone of a pylon leaning in at the head; and
 * the hall, a run of seven tergites laid along the slip, violet and red by
 * turns, each with its dark seam, a spine raked off its back and, on every
 * other one, a photophore; a black lip along the slip's edge with six
 * photophores, six steel claws into the ground along the outer wall, and
 * a mandible at the mouth. Every number is the approved
 * slipway-directorate.glb's own and is the default.
 * ------------------------------------------------------------------------ */

/** A gantry leg: a steel cone 44 m tall, 32 m out, leaning 0.15 outward, the rule's count (six in the file). */
export const slipwayLeg = (steel, rule = METRE) =>
  sidedPost({
    name: 'gantry_leg',
    geo: () => cyl(2, 3.4, 44, rule.cyl(2, 3.4, 44)),
    mat: steel,
    y: 22,
    spread: 32,
    lean: 0.15,
  });

/** The claw on a leg: a black five-facet spike hooked 1.1 outward over the beam's end. */
export const slipwayClaw = (black) =>
  sidedPost({
    name: 'gantry_claw',
    geo: () => spike(2.4, 10, section('gantry_claw', 5)),
    mat: black,
    y: 46,
    spread: 24,
    lean: 1.1,
  });

/** A head pylon: a red cone 54 m to its point, 34 m out, leaning 0.12 in, the rule's count (six in the file). */
export const slipwayPylon = (red, rule = METRE) =>
  sidedPost({
    name: 'head_pylon',
    geo: () => cone(rule, 6, 54),
    mat: red,
    y: 27,
    spread: 34,
    lean: -0.12,
  });

/**
 * The hull in progress on the keel blocks: a carapace orb in red pressed
 * to 112 m long and 12 m tall, with a slim violet deck on it. The kit's
 * `slipwayBed` calls this between the last block and the sill.
 */
export function slipwayHull(root, { hull: red, deck: violet }, opts = {}) {
  const {
    body = { at: [-50, 7, 0], r: [56, 6, 10] },
    deck = { size: [60, 1, 8], at: [-60, 12, 0] },
    cut: rule = METRE,
  } = opts;
  noCount('hull_in_progress', body, 'facets');
  add(root, 'hull_in_progress', orb(rule, body.r), red, body.at, [0, 0, 0], body.r);
  add(root, 'hull_in_progress_deck', box(...deck.size), violet, deck.at);
}

/**
 * One hall flanking the slip, on `sgn`'s side, built into `hall` (the
 * `hall_s` or `hall_p` frame the script makes): seven tergites 44 m apart,
 * violet on the even and red on the odd, each with its black seam orb
 * behind it, a spine raked toward +x and leaned `sgn` outward — 16 m and
 * 22 m by turns, stepping 5 m further out every plate and back — and, on
 * the even plates, one photophore on the inner shoulder; then the black
 * lip along the slip's edge with six photophores along it, six steel
 * anchor claws along the outer wall, and the steel mandible at the mouth,
 * laid along the slip and yawed `sgn` outward.
 *
 * The plate photophore is dropped onto its tergite from its station —
 * `dx` along the plate and `z` across, `y` the seed's height for the
 * record — its underside on the facet under it and tilted with it (kit.mjs
 * `seat`, `drop`, inside the hall's frame; #907). The file hung all eight,
 * four a hall, 0.47 m over the shoulder they mark by #894's resting
 * measure: the plate is a 14 × 7 orb and the station's crown was read off
 * the ideal one. Same name, size and skin, and the facet decides the rest.
 *
 * The claws are the approved file's own and are carried across rather
 * than mirrored (#540): each is a cone laid across by π/2 about X and
 * then turned `sgn · raise`, which on the +z hall hangs it point-down and
 * leaning out into the ground, and on the −z hall stands it point-up,
 * leaning toward the slip. A mirror would negate the whole angle; the
 * file adds to it. Everything else in the hall is the +z hall's mirror to
 * the digit.
 */
export function slipwayHall(hall, { violet, red, black, steel, crimson }, opts) {
  const {
    sgn,
    z = 54,
    tergites: plates = { count: 7, from: -132, pitch: 44, y: 6, r: [28, 16, 30] },
    seams = { dx: 24, y: 5, r: [7, 15, 29] },
    spines = { dx: 4, y: 26, out: 6, step: 5, r: 2.4, lengths: [16, 22], lean: 0.3, rake: -0.25 },
    photophores: dots = { dx: -8, y: 21.5, z: 45, size: [2.5, 0.6, 2.5] },
    lip = { size: [320, 3, 8], y: 1.5, z: 27 },
    lipLights = { count: 6, from: -125, pitch: 50, size: [3, 0.5, 3], y: 3.2 },
    claws = { count: 6, from: -125, pitch: 50, r: 2.6, length: 20, y: 0, z: 88, raise: 1.35 },
    mandible = { r: 5, length: 40, at: [-170, 4, 36], yaw: 0.2 },
    cut: rule = METRE,
  } = opts;
  noCount('slipwayHall: tergites', plates, 'facets');
  noCount('slipwayHall: seams', seams, 'facets');
  for (let i = 0; i < plates.count; i++) {
    const x = plates.from + plates.pitch * i;
    add(
      hall,
      `tergite_${i}`,
      orb(rule, plates.r),
      i % 2 ? red : violet,
      [x, plates.y, sgn * z],
      [0, 0, 0],
      plates.r
    );
    add(
      hall,
      `tergite_seam_${i}`,
      orb(rule, seams.r),
      black,
      [x + seams.dx, seams.y, sgn * z],
      [0, 0, 0],
      seams.r
    );
    add(
      hall,
      `tergite_spine_${i}`,
      cone(rule, spines.r, spines.lengths[i % spines.lengths.length]),
      black,
      [x + spines.dx, spines.y, sgn * (z + spines.out + spines.step * (i % 3))],
      [sgn * spines.lean, 0, spines.rake]
    );
    if (i % 2 === 0) {
      const station = [x + dots.dx, dots.y, sgn * dots.z];
      const lie = { stand: dots.size[1] / 2, drop: true };
      const { at, rot } = seat(hall, `tergite_${i}`, station, lie);
      add(hall, `photophore_${i}`, box(...dots.size), crimson, at, rot);
    }
  }
  add(hall, 'slip_lip', box(...lip.size), black, [0, lip.y, sgn * lip.z]);
  for (let i = 0; i < lipLights.count; i++)
    add(hall, `lip_photophore_${i}`, box(...lipLights.size), crimson, [
      lipLights.from + lipLights.pitch * i,
      lipLights.y,
      sgn * lip.z,
    ]);
  for (let i = 0; i < claws.count; i++)
    add(
      hall,
      `anchor_claw_${i}`,
      spike(claws.r, claws.length, section(`anchor_claw_${i}`, 5)),
      steel,
      [claws.from + claws.pitch * i, claws.y, sgn * claws.z],
      [Math.PI / 2 + sgn * claws.raise, 0, 0]
    );
  const [mx, my, mz] = mandible.at;
  add(
    hall,
    'launch_mandible',
    cone(rule, mandible.r, mandible.length),
    steel,
    [mx, my, sgn * mz],
    [0, -sgn * mandible.yaw, -Math.PI / 2]
  );
}

/* --------------------------------------------------------------------------
 * The Bastion and the Cantor (#652, the last of #540 Phase 3): the HQ and
 * the listening dome, two r184 exports of the settlement pass, read off
 * their node names as the turret's vocabulary was:
 *
 *   Bastion  carapace_tier_0..3 · seam_ring_0..3 · carapace_crown · apex_boss ·
 *            apex_light · reinforce_rib_0..5 (rib_plate_i_0..2, rib_spike_i) ·
 *            crown_spine_0..6 (4 never grown) · dock_main / dock_small
 *            (_throat, _lip, _mouth, _mandible_0..1) · hull_pipe_0..1 ·
 *            standpipe_0..2 / standpipe_flange_0..2 · ballast_tank_0..1 ·
 *            anchor_claw_0..7 (2 and 6 never grown) · photophore_0..15 ·
 *            dock_worklight
 *   Cantor   base_tier_low / base_tier_high · weld_collar · dome_shell ·
 *            shell_plate_0..2 · hydrophone_spine_0..41 · primary_quill
 *            (quill_seg_0..2, quill_tip_light) · apex_boss · photophore_0..18 ·
 *            photophore_base_0..2 · skirt_claw_0..9 (3 and 7 never grown) ·
 *            ballast_pipe_0..1 / pipe_flange_0..1
 *
 * "The HQ — a large pressure dome with visible reinforcement ribs, docking
 * collars and external pipework, anchored to the seabed" and "listening dome
 * — a grown, chitinous hemispherical shell studded with hydrophone spines"
 * (docs/asset-prompts-3d.md, the Bastion and Cantor blocks), said the
 * Directorate's way: the dome is carapace tiers stepping in under a crown,
 * each tier yawed a little further than the one below it and welded to it
 * with a seam ring; the ribs are plates stood on the flank; the collars are
 * throats with mandibles; and every spine, claw and rib on both files leans
 * *out along its own bearing* — the rule `leaning` holds, checked against
 * all sixty-eight to the last bit of a double.
 *
 * One of the two is X-long. The Bastion was exported bow-on-X like the
 * Choristers and the Vent Taps, and its approved bake did not yaw it, so it
 * builds in the export's own frame with no yaw (kit.mjs `add`); the Cantor
 * is Z-long and builds through `drawn` like the turret. The builders below
 * take a *placement* either way and put it through `place`, which reads
 * which frame it is in off the placement itself — `laid` for the export's
 * own frame, `drawn` for the yawed one — so that `clawGrips` and
 * `photophoreDomes` serve both files without a second copy.
 * ------------------------------------------------------------------------ */

/**
 * A placement in an X-long export's own frame — the file's translation, XYZ
 * Euler and scale, no yaw — as `drawn` is one in a Z-long export's. The
 * Bastion is the first r184 structure exported bow-on-X, and the builders
 * that served the Z-long turret through `part` needed a way to serve it
 * without a second copy: `place` below reads the flag. Faction-neutral, and
 * a kit candidate (kit.mjs is frozen for #652).
 */
export const laid = (t = [0, 0, 0], e = [0, 0, 0], s = [1, 1, 1]) => ({
  at: t,
  rot: e,
  scale: s,
  laid: true,
});

/**
 * A part placed in whichever frame its placement names: `laid` through
 * the kit's `xLong`, the geometry as built; anything else through `zLong`,
 * the geometry turned once onto +X (the frames landed in the kit with the
 * Foundry builders in the same change; `laid` is the placement-side way of
 * naming one). Every builder below goes through this, and so do
 * `clawGrips`, `photophoreDomes` and `photophoreMarks` above, so the
 * Bastion can use them in its own frame.
 */
function place(root, name, geo, mat, p = {}) {
  return (p.laid ? xLong : zLong).place(root, name, geo, mat, p);
}

/**
 * The one rule every spine, claw and rib on both files follows: a cone at
 * `polar(bearing, rho, y)` leaning `tilt` radians out of vertical *along
 * that same bearing*, placed by the minimal rotation from +Y onto that
 * direction — three's `Quaternion.setFromUnitVectors`, as `aimedSpikes`
 * found the Cruiser's thirteen in its export. Every one of the Bastion's twelve
 * spikes and six claws and the Cantor's forty-two spines and eight claws
 * decomposes so, to 1e-16 in the rotation matrix and with the direction's
 * bearing equal to the position's — and two of the tilts turn out to be
 * numbers somebody typed: the crown spines lean `atan(0.8)`, the crown's
 * own y-squash, and the rib spikes `atan(1 / 1.35)`. Returns the export's
 * `[translation, XYZ Euler]` for `drawn` or `laid` to place.
 */
export function leaning(bearing, rho, y, tilt) {
  const dir = new THREE.Vector3(
    Math.sin(tilt) * Math.cos(bearing),
    Math.cos(tilt),
    Math.sin(tilt) * Math.sin(bearing)
  );
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  return [polar(bearing, rho, y), [e.x, e.y, e.z]];
}

/**
 * The same cone placed by its two ends: the centre and the minimal rotation
 * from +Y that put a spike's base at `base` and its point at `tip`, and the
 * length that span is. `leaning` describes a spike by where it stands and
 * how far it leans; this describes one by what it reaches between — the
 * Bastion's anchor claws, each rooted on the base tier's wall and run down
 * to its own point in the seabed (#1061). Returns `[translation, XYZ Euler,
 * length]` for `laid` or `drawn` and the part's own geometry.
 */
export function spanning(base, tip) {
  const b = new THREE.Vector3(...base);
  const t = new THREE.Vector3(...tip);
  const span = t.clone().sub(b);
  const length = span.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), span.normalize());
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  return [b.add(t).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z], length];
}

/** An arc of a torus: kit `torus` with three's fifth argument, the angle it goes round. */
const torusArc = (R, tube, rs, ts, arc) => new THREE.TorusGeometry(R, tube, rs, ts, arc);

/**
 * Carapace tiers: the dome as the Directorate builds one — frusta stepping
 * in, each in its own `skin`, each yawed a little further than the one
 * below, and welded to the tier above by a `ring`, a flat torus on its top
 * edge. Every tier is `{ name, skin, radii: [top, bottom], length,
 * ...placement }` and its ring, where it has one, `{ name, skin, R, tube,
 * ...placement }`, drawn straight after it as the files order them: the
 * Bastion's four tiers each with a `seam_ring`, the Cantor's two with the
 * one `weld_collar` after the second. Every count is the rule's as placed
 * (`cut`, #919; the files' were ten and twelve a tier, 5 × 20 and 6 × 28
 * a ring), but a ring's tube keeps the section its file names (`torusOf`:
 * the Bastion's seam rings stay pentagons, the Cantor's collar goes to
 * the rule).
 *
 * The numbers are the scripts' because the two files' rules differ: the
 * Bastion's tiers narrow to 0.86 of their foot, ring at 0.88 of it with a
 * 0.14 tube, and turn 0.22 rad a tier; the Cantor's narrow to 0.88 and
 * 0.874, its collar sits at 0.8815 of the upper foot, and its two yaws are
 * 0.16 and 0.42.
 */
export function carapaceTiers(root, { tiers, cut: rule = METRE }) {
  tiers.forEach(({ name, skin, radii, length, ring, ...placement }) => {
    noCount(name, placement, 'facets');
    const sides = rule.cyl(radii[0], radii[1], length, by(placement));
    place(root, name, cyl(radii[0], radii[1], length, sides), skin, placement);
    if (ring) {
      const { name: rn, skin: rs, R, tube, facets: rf, ...rp } = ring;
      place(root, rn, torus(R, tube, ...torusOf(rule, rn, R, tube, rf, by(rp))), rs, rp);
    }
  });
}

/**
 * The dome shell: a half-orb of `r` on the tiers — the Cantor's
 * `dome_shell`, 5.4 (16 × 9 in the file), and the Bastion's
 * `carapace_crown`, 3.25 (10 × 5) squashed to 0.8 in height by its node —
 * and, on the Cantor, three `shell_plate`s: patches of a slightly larger
 * sphere (5.53, 5.531 and 5.532 — a millimetre apart each, so none fights
 * the one under it) at the same centre, each a window `phi` and `theta`
 * [start, length] wide (16 × 3 in the file), in `chitin_violet_open` — the
 * two-sided violet the approved export drew them in (`ink` says why it
 * stays). Every count is the rule's as placed (`cut`, #919), a window's
 * prorated over its arc as the measure reads it.
 */
export function domeShell(root, { shell: shellMat, plate: plateMat }, opts) {
  const { name = 'dome_shell', r, plates = [], cut: rule = METRE, ...placement } = opts;
  noCount(name, placement, 'facets');
  place(root, name, shellOf(rule, r, { down: 0.5 }, by(placement)), shellMat, placement);
  plates.forEach(({ r: pr, phi, theta, ...pp }, i) => {
    noCount(`shell_plate_${i}`, pp, 'facets');
    place(root, `shell_plate_${i}`, patchOf(rule, pr, { phi, theta }, by(pp)), plateMat, pp);
  });
}

/**
 * The apex boss: the cap at the crown of the dome, off-centre as a grown
 * thing is — a drum (`radii` [top, bottom], `length`, `facets`) on the
 * Bastion with `apex_light`, an orb of `r` and `facets` [round, down],
 * over it; a half-orb (`r`, `facets`) on the Cantor with no light, because
 * the Cantor's light is the quill's tip.
 */
export function apexBoss(root, { boss: bossMat, light: lightMat }, opts) {
  const { boss, light, cut: rule = METRE } = opts;
  const { radii, r, length, ...bp } = boss;
  noCount('apex_boss', bp, 'facets');
  const drum = () => cyl(radii[0], radii[1], length, rule.cyl(radii[0], radii[1], length, by(bp)));
  place(root, 'apex_boss', radii ? drum() : shellOf(rule, r, { down: 0.5 }, by(bp)), bossMat, bp);
  if (light) {
    const { r: lr, ...lp } = light;
    noCount('apex_light', lp, 'facets');
    place(root, 'apex_light', new THREE.SphereGeometry(lr, ...rule.orb(lr, by(lp))), lightMat, lp);
  }
}

/** The Bastion's rib, as its file draws every one: three plates up the flank and a spike off the top. */
const RIB_PLATES = [
  { size: [0.35, 1.4, 0.5], rho: 6.2, y: 1.5, roll: 0.42, skin: 'black' },
  { size: [0.3, 1.2, 0.5], rho: 5.4, y: 3.5, roll: 0.36, skin: 'red' },
  { size: [0.26, 1, 0.5], rho: 4.3, y: 5.5, roll: 0.3, skin: 'black' },
];
const RIB_SPIKE = { r: 0.2, rho: 4.1, y: 6.6, tilt: Math.atan(1 / 1.35), facets: 5, skin: 'violet' };

/**
 * "Visible reinforcement ribs": `ribs.length` of them, each a frame of its
 * own (`reinforce_rib_i`, at the origin) holding three `rib_plate_i_j` —
 * boxes stood on the flank at `plates[j].rho` out and `y` up on the rib's
 * `bearing`, turned to face it (a yaw of π/2 − bearing lays the box's depth
 * radial) and rolled `roll` about that radial, black, red, black — and one
 * `rib_spike_i`, a violet cone off the top of the rib at `spike.rho` and
 * `y`, leaning out `spike.tilt` along the bearing (`leaning`), each spike its
 * own length. The defaults are the Bastion's own numbers; the six bearings
 * and six lengths are the script's.
 *
 * Three things are the file's and are carried across: the ribs cluster on
 * the back of the dome — bearings from 2.16 to 4.11 rad, a third of a turn
 * across the side away from the main dock — rather than round it; the
 * plates' roll is about their *radial* axis, so a plate tilts sideways
 * along the flank rather than leaning back against the tier's slope; and
 * the file wrote ribs 3 to 5 under a flipped Euler, (π, y, −(π − roll)),
 * which is the same rotation as (0, π − y, roll) and is written so here.
 * `frame` is `laid` on the Bastion; `drawn` would serve a Z-long file.
 */
export function reinforceRibs(root, mats, opts) {
  const { ribs, plates = RIB_PLATES, spike: sp = RIB_SPIKE, frame = drawn } = opts;
  ribs.forEach(({ bearing, spike: length }, i) => {
    const rib = group(root, `reinforce_rib_${i}`);
    plates.forEach((p, j) =>
      place(
        rib,
        `rib_plate_${i}_${j}`,
        box(...p.size),
        mats[p.skin],
        frame(polar(bearing, p.rho, p.y), [0, Math.PI / 2 - bearing, p.roll])
      )
    );
    place(
      rib,
      `rib_spike_${i}`,
      spike(sp.r, length, section(`rib_spike_${i}`, sp.facets)),
      mats[sp.skin],
      frame(...leaning(bearing, sp.rho, sp.y, sp.tilt))
    );
  });
}

/**
 * Spines studded over a shell, each by its own placement — "studded with
 * hydrophone spines", the Cantor's forty-two `hydrophone_spine`s in four
 * rings down the dome (seven of 0.115, ten of 0.1, eleven of 0.09, fourteen
 * of 0.08), and the Bastion's `crown_spine`s at seven stations of 2π/7 from
 * a phase of 0.5 rad round the apex, the fifth never grown. Every spine is
 * `{ n, skin, r, length, ...placement }`: its own number, its own skin (the
 * Cantor's twenty-seven violet and fifteen black fall by no rule a count
 * recovers), its own length, and a `leaning` placement.
 */
export function shellSpines(root, { name, facets = 5, spines, on = null }) {
  // `on` names the shell parts the spines root in (#919): the files set
  // every base on the ideal sphere, and on the rule's coarser dome — the
  // Cantor's 15 × 4 where the file's was 16 × 9 — fifteen of its forty-two
  // stood 0.01–1.06 m off the facets, ten touching nothing. So each spine's
  // foot is seated on those parts (`footed`); bearing, lean and length stay
  // the file's. The Bastion's crown spines pass none: its tiers kept them.
  spines.forEach(({ n, skin, r, length, ...placement }) => {
    const p = on ? { ...placement, at: footed(root, on, placement, r, length) } : placement;
    place(root, `${name}_${n}`, spike(r, length, section(`${name}_${n}`, facets)), skin, p);
  });
}

/**
 * A part stood on its foot: the centre a cone or a drum of `length` along
 * its own Y takes so that its base — half its length down its axis from
 * `at`, under `rot` — rests on the nearest of the parts `on` names with its
 * centre `r` in (kit.mjs `seat`, nearest). The base moves to the nearest
 * point of those surfaces and then `r` in along that surface's normal —
 * in whatever direction the nearest point lies, not down the part's own
 * axis — and the whole part moves with it, keeping its lean and its length,
 * so a spine or a pipe a coarser cut left floating meets the shell it was
 * drawn against (#919). On a plate facing up, forward and a little
 * inboard, that is a drop with a step aft and outboard, against the
 * normal: the Foundry's six spine spikes moved
 * 2.8–5.0 m each along their plates' normals, 2.3–4.1 m of it down and
 * 0.2–1.4 m of it outboard (#1050); the Dredge's barbs the same way. A
 * leaning part takes its far end with it — the Cantor's second ballast
 * pipe, 0.42 rad in toward the dome, ran its top into the shell when its
 * foot moved 3.4 m — so a script steps such a part's station first, and
 * says what its far end then does (cantor-directorate.mjs). Dropping the
 * foot straight down instead (`seat` `drop`) is worse there: the dome
 * widens toward its equator, and the top at the same plan station but 8 m
 * lower sat 2.3 m inside it.
 */
function footed(root, on, { at, rot }, r, length) {
  const axis = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...rot));
  const base = new THREE.Vector3(...at).addScaledVector(axis, -length / 2);
  const foot = new THREE.Vector3(...seat(root, on, base.toArray(), { sink: r }).at);
  return new THREE.Vector3(...at).add(foot.sub(base)).toArray();
}

/**
 * A docking collar, "docking collars" of the Bastion block: a frame of its
 * own placed by the top of `opts` (the file's `dock_main`, rolled a quarter
 * turn so the throat lies along the flank and yawed 0.26 off it, and
 * `dock_small` the same the other way), holding a `throat` — a frustum of
 * `r` at the mouth and 1.25 `r` at the root, 2.4 long, eight-sided, violet
 * — a `lip`, a steel torus of 1.05 `r` and a 0.2 tube, 5 × 10, at 1.25 up
 * the throat; a `mouth`, the lit disc of 0.72 `r`, 0.18 thick, resting on
 * the throat's end; and two `mandible`s, four-sided black cones 1.3 long
 * at ±1.15 `r` across the mouth, each rolled 0.35 in toward it. The ratios
 * are the file's, exact on both collars (1.4 and 0.9).
 *
 * Two things are the file's and stay: the lip's torus lies in the frame's
 * XY plane, which after the quarter-turn roll is a plane *containing* the
 * throat's axis — the ring stands across the mouth rather than round it;
 * and the mouth and the mandibles sit at the throat's +Y end, which the
 * roll puts at the tier's flank, so the collar's light faces the hull and
 * the throat stands out from it. `frame` is `laid` on the Bastion.
 *
 * One is not: the file wrote the mouth at 1.3, a hundredth past the
 * throat's end at 1.2 plus the disc's half-thickness, and on the Bastion's
 * scale that hundredth is 0.25 m of water between the disc and the
 * throat it is the light of (#894's resting measure; #907). The disc sits
 * on the end now, half its thickness proud — 1.29 on both collars, since
 * the throat's length and the disc's thickness are the same on both — and
 * the small collar's, which rested on a rib plate through the gap, moves
 * with it.
 */
export function dockingCollar(root, { violet, steel, crimson, black }, opts) {
  const { name, r, frame = drawn, cut: rule = METRE, ...placement } = opts;
  const dock = group(root, name, placement);
  const throat = 2.4;
  const disc = 0.18;
  // Every count the rule's (#919) but the lip's five-sided tube, a section
  // Block 2c keeps; the file's were eight, 5 × 10 and eight.
  const pressed = by(frame());
  const throatGeo = cyl(r, 1.25 * r, throat, rule.cyl(r, 1.25 * r, throat, pressed));
  place(dock, `${name}_throat`, throatGeo, violet, frame());
  const lip = torus(1.05 * r, 0.2, ...torusOf(rule, `${name}_lip`, 1.05 * r, 0.2, 5, pressed));
  place(dock, `${name}_lip`, lip, steel, frame([0, 1.25, 0]));
  const mouth = cyl(0.72 * r, 0.72 * r, disc, rule.cyl(0.72 * r, 0.72 * r, disc, pressed));
  place(dock, `${name}_mouth`, mouth, crimson, frame([0, throat / 2 + disc / 2, 0]));
  [1, -1].forEach((sgn, i) =>
    place(
      dock,
      `${name}_mandible_${i}`,
      spike(0.16, 1.3, section(`${name}_mandible_${i}`, 4)),
      black,
      frame([sgn * 1.15 * r, 1, 0], [0, 0, -sgn * 0.35])
    )
  );
}

/**
 * "External pipework": `hull_pipe_i`, each an arc of a torus — `R` round,
 * `tube` thick, `facets` the tube's section as one number (`torusOf`; the
 * arc's count is the rule's), `arc` radians of the way round
 * — born flat and stood up on the flank by its node. The Bastion's two run
 * round at 0.92 of the base tier's foot (R 5.888), 1.1 rad each, tubes of
 * 0.16 and 0.13, rolled up π/2 − 0.5 and π/2 − 0.85 and yawed 0.6 and
 * 1.05. `parts.mjs` offers the buffer as a torus of 16 × 5 among its
 * lathe-family guesses; the rows of seventeen at six tube angles say which.
 */
export function hullPipes(root, steel, { pipes, cut: rule = METRE }) {
  pipes.forEach(({ R, tube, arc, facets, ...placement }, i) => {
    const counts = torusOf(rule, `hull_pipe_${i}`, R, tube, facets, by(placement), arc);
    place(root, `hull_pipe_${i}`, torusArc(R, tube, ...counts, arc), steel, placement);
  });
}

/**
 * Standpipes: a frustum each (`radii` [top, bottom], `length`; its count
 * the rule's) with a flat black flange — a torus of `R` and `tube`, its
 * `facets` the tube's section as one number (`torusOf`) — part way up it,
 * pipe then flange in the file's order; a pipe's own `on` names the parts
 * its foot stands on (`footed`, #919). The parts go
 * `standpipe_i` / `standpipe_flange_i` on the Bastion, `ballast_pipe_i` /
 * `pipe_flange_i` on the Cantor (`name` and `flange` are the stems). The
 * Bastion's three pipes lean a hundredth or two off vertical while their
 * flanges lie dead flat at 0.22 of the pipe's length above its centre; the
 * Cantor's two lean 0.12 and 0.28 / 0.42 and their flanges lean with them.
 * Both are the files' own and both are the script's numbers.
 */
export function standpipes(root, { steel, black }, opts) {
  const { name = 'standpipe', flange: flangeName = 'standpipe_flange', pipes } = opts;
  const { cut: rule = METRE } = opts;
  pipes.forEach(({ radii, length, flange, on = null, ...placement }, i) => {
    noCount(`${name}_${i}`, placement, 'facets');
    // A pipe's own `on` names the parts it stands on (#919): its foot is
    // seated on them (`footed`) and its flange moves with it, so a pipe the
    // re-cut plates left standing in water — the Cantor's `ballast_pipe_1`,
    // 2.5 m off the plate it touched — meets the foot. Per pipe, not per
    // rank: the Cantor's other pipe stood sound on its tier and keeps its
    // station (hull-reviewer, the second pass).
    const at = on ? footed(root, on, placement, radii[1], length) : placement.at;
    const slid = at.map((c, k) => c - placement.at[k]);
    const p = { ...placement, at };
    const sides = rule.cyl(radii[0], radii[1], length, by(p));
    place(root, `${name}_${i}`, cyl(radii[0], radii[1], length, sides), steel, p);
    const { R, tube, facets: ff, ...fp } = flange;
    const fpSlid = { ...fp, at: fp.at.map((c, k) => c + slid[k]) };
    const counts = torusOf(rule, `${flangeName}_${i}`, R, tube, ff, by(fpSlid));
    place(root, `${flangeName}_${i}`, torus(R, tube, ...counts), black, fpSlid);
  });
}

/**
 * Ballast tanks: `ballast_tank_i`, a steel capsule each (kit.mjs `capsule`,
 * `r`, `length`, `facets` [cap, radial]) laid on its side by its node. The
 * Bastion's two are 0.75 by 2, three cap rings round nine, rolled a quarter
 * turn and yawed 0.5 and 0.8 on the -z flank.
 */
export function ballastTanks(root, steel, { tanks, cut: rule = METRE }) {
  tanks.forEach(({ r, length, ...placement }, i) => {
    noCount(`ballast_tank_${i}`, placement, 'facets');
    const counts = rule.capsule(r, by(placement));
    place(root, `ballast_tank_${i}`, capsule(r, length, ...counts), steel, placement);
  });
}

/**
 * The primary quill: the Cantor's one tall spine, a frame of its own
 * (`primary_quill`, placed by the top of `opts` — pitched −0.1 and rolled
 * 0.17 off the apex in the file) holding `segments` up its Y, each a
 * frustum of `radii` [top, bottom], `length` and `facets` at its own
 * station, alternating through `skins` from the root (black, red, black),
 * and `quill_tip_light`, the lit orb of `r` and `facets` [round, down] at
 * the tip — the Cantor's brightest point, 8 × 6 where its photophores are
 * 6 × 5. As `stingerBarrel` is the turret's gun, this is the dome's
 * listening mast.
 *
 * The tip light rests on the last segment's end, half its radius sunk
 * into it — a bud on a skin (kit.mjs `seat`, nearest, inside the quill's
 * own frame, so the quill's pitch and roll carry it; #907). `tip.at` is
 * the seed: the Cantor's file stood the orb 0.24 units past the third
 * segment's end, 2.16 m of water between a lamp and its mast by #894's
 * resting measure, and the seed from there finds the end cap. Only the
 * station moves; the orb is round and keeps the file's rotation.
 */
export function primaryQuill(root, { skins, light }, opts) {
  const { segments, tip, cut: rule = METRE, ...placement } = opts;
  const quill = group(root, 'primary_quill', placement);
  segments.forEach(({ radii, length, ...sp }, i) => {
    noCount(`quill_seg_${i}`, sp, 'facets');
    const sides = rule.cyl(radii[0], radii[1], length, by(sp));
    place(quill, `quill_seg_${i}`, cyl(radii[0], radii[1], length, sides), skins[i % skins.length], sp);
  });
  const { r, ...tp } = tip;
  noCount('quill_tip_light', tp, 'facets');
  const last = `quill_seg_${segments.length - 1}`;
  const { at } = seat(quill, last, tp.at, { stand: r, sink: r / 2 });
  const bulb = new THREE.SphereGeometry(r, ...rule.orb(r, by(tp)));
  place(quill, 'quill_tip_light', bulb, light, { ...tp, at });
}

/* --------------------------------------------------------------------------
 * Shared kinds. The Light Scout is the first of the six kinds every navy
 * models (#588, off #540 Phase 3), and until #2075 rebuilt it on the
 * tergite vocabulary the Directorate's was a carapace of boxes rather than
 * orbs: five butted plates each with a red trailing lip, a squared wedge
 * for a rostrum, two eyes of different sizes, two antennae raked back off
 * their sockets, two folded limbs, two dorsal ridges, a keel, two tail
 * plates, a four-bladed telson and its spike, and three photophore domes
 * that were its whole resting light — nothing on it mirrored. The builders
 * here were written for that hull and stayed for the Cruiser until #2075
 * rebuilt it on the tergite vocabulary too. Of them both hulls still call
 * `eyes` and `photophoreDomes`; `wedgeRostrum` is the Corvette's and
 * `telsonFan` the Harvester's; and no hull has called `plateSegments` or
 * `spikes` since: `plateSegments` has no caller, and `spikes` has one,
 * test/facets.test.mjs, which holds its section rule. They take the approved export's own numbers (kit.mjs
 * `drawn`); hulls/light-scout-pelagia.mjs states the scale decision the
 * shared kinds follow.
 * ------------------------------------------------------------------------ */

/**
 * Plate segments: the scout's carapace until #2075, boxes butted along the
 * keel, each in its own `skin` and each trailed by a red lip — a thin box `lip.ratio`
 * of the plate's width and height, `lip.thickness` thick, set `lip.inset`
 * inside the plate's forward face and `lip.lift` above its axis, leaned
 * with the plate it belongs to. One-based and interleaved, seg_1,
 * seg_1_edge, seg_2 …, as the scout's export numbered them; `tergites` above is the
 * Dredge's orb series and this is not it.
 *
 * The same series is every plated back on the shared kinds (#649), under
 * the export's own names: `name` is the plate's stem (the Corvette's
 * `carapace_1..5` and `tail_1..4` until #2026, the Cruiser's
 * `plate_rank_0..7` until #2075), and
 * `first` its numbering. The lip is `${name}_${n}_edge` unless `lip.name`
 * gives it a stem of its own — the Harvester's `carapace_rim_0..4` until
 * #2027 gave it `tergites`' plates and lips, the
 * Cruiser's `plate_rim_0..7` until #2075 did the same. Those two carried the rim the other way: not a
 * fraction of the plate's height but a fixed `lip.height` (1 and 1.1),
 * seated `lip.seat` above the plate's *bottom* face rather than `lip.lift`
 * above its axis — a rim along the plate's lower edge where the scout's lip
 * until #2075, and the Corvette's until #2026, was a trailing face. Both
 * rules are the files' own.
 *
 * Nothing calls this builder since #2075: no hull, no structure and no
 * test. It is kept as the record of how those exports were plated.
 */
export function plateSegments(root, lipMat, { name = 'seg', first = 1, lip, segments }) {
  segments.forEach(({ skin, size, ...placement }, i) => {
    const n = first + i;
    part(root, `${name}_${n}`, box(...size), skin, placement);
    const [x, y, z] = placement.at;
    const height = lip.height ?? size[1] * lip.ratio[1];
    const lift = lip.seat !== undefined ? lip.seat - size[1] / 2 : lip.lift;
    part(
      root,
      lip.name ? `${lip.name}_${n}` : `${name}_${n}_edge`,
      box(size[0] * lip.ratio[0], height, lip.thickness),
      lipMat,
      {
        ...placement,
        at: [x + size[2] / 2 - lip.inset, y + lift, z],
      }
    );
  });
}

/**
 * A wedge rostrum: a four-sided frustum stood on its corners, `radii` [tip,
 * base] along `length`, and squashed `squash` [x, y] in the geometry itself,
 * as the export has it — wider than it is tall, a beak rather than a spike.
 */
export function wedgeRostrum(root, mat, opts) {
  const { name = 'rostrum', radii, length, squash = [1, 1], ...placement } = opts;
  // Four is a section on the parts the rule names, a `rostrum` and a `head_shield` among them (#919).
  const geo = cyl(radii[0], radii[1], length, section(name, 4), Math.PI / 4).rotateX(Math.PI / 2);
  geo.scale(squash[0], squash[1], 1);
  return part(root, name, geo, mat, placement);
}

/** Eyes: low-facet orbs, `[name, r, placement]` each — two, of different sizes at different heights. */
export function eyes(root, mat, opts) {
  const { eyes: list, cut: rule = METRE } = opts;
  noCount('eyes', opts, 'facets');
  list.forEach(([name, r, placement]) =>
    part(root, name, new THREE.SphereGeometry(r, ...rule.orb(r, by(placement, zLong))), mat, placement)
  );
}

/**
 * Spikes: tapered cones, `radii` [tip, base] along `length` with `facets`
 * sides, each placed by its own node — the antennae (raked back off the
 * head), the dorsal ridges (leaned) and the telson's spike. Drawn as the
 * export drew them, tip up, and laid over by the node. `facets` is a
 * section of the rule's or nothing (`section`, #919): five on any part,
 * four on the parts the rule names; the ridges' four was a
 * default on parts the rule names no square for, and went to the floor's
 * five, which Block 2c lists.
 *
 * No hull calls this builder since #2075, so the parts named above are
 * the exports' and no model's. Its one caller is test/facets.test.mjs,
 * which holds the section rule through it.
 */
export function spikes(root, mat, { spikes: list }) {
  list.forEach(({ name, radii, length, facets = 5, ...placement }) => {
    const sides = section(name, facets);
    part(root, name, cyl(radii[0], radii[1], length, sides), mat, placement);
  });
}

/**
 * The telson fan: plates of one `size` at one point, each rolled its own way
 * about the tail so they fan rather than cross, alternating through `skins`
 * from `telson_0`. The spike astern of them is a `spikes` entry.
 */
export function telsonFan(root, skins, { name = 'telson', size, blades }) {
  const plate = box(...size);
  blades.forEach((placement, i) =>
    part(root, `${name}_${i}`, plate, skins[i % skins.length], placement)
  );
}

/**
 * Photophore domes: lit orbs of one radius, `[name, placement]` each, a
 * geometry each cut by the rule as placed (#919; the file's counts were one
 * buffer shared) — a head, one flank and the tail, three in a pattern that
 * repeats on neither side. A mirrored pair is refused, as `photophores`
 * refuses one.
 *
 * A dome given as `[name, r, placement]` is an orb of its own radius and
 * its own buffer, which is how the Submersible's ten photophores and the
 * Cruiser's seven light domes are drawn — the Cruiser's as unit orbs
 * squashed by their nodes, no two alike (#649), until #2075 redrew that
 * hull with seven orbs of four radii, each seated on its plate. `tolerance` is
 * `refuseMirror`'s, in the frame the placements are in. `frame` is the
 * kit's `zLong` (the default, every placement a `drawn` one) or `xLong`,
 * for an X-long file whose placements are the export's own (#652; the
 * Refinery's four until #947 rebuilt it); a placement made by `laid` below
 * names the X-long frame itself, which is how the Bastion's sixteen — drawn
 * the Submersible's way, an orb each of its own radius — go through
 * `place`.
 */
export function photophoreDomes(root, light, opts) {
  const { r = 0.32, domes, tolerance, frame = null, cut: rule = METRE } = opts;
  noCount('photophoreDomes', opts, 'facets');
  const put = frame ? frame.place : place;
  const bulb = (radius, placement) =>
    new THREE.SphereGeometry(radius, ...rule.orb(radius, by(placement, frame ?? undefined)));
  refuseMirror(
    'photophore_dome',
    domes.map((d) => [d[0], ...d[d.length - 1].at]),
    tolerance
  );
  // A placement carrying `on` is a seed: the bud is seated on the nearest
  // of the parts it names, half its radius into the shell, where the file
  // left it standing off (kit.mjs `seat`, #894). Without it the placement
  // is the file's own.
  const rested = (radius, placement) =>
    placement.on
      ? {
          ...placement,
          at: seat(root, placement.on, placement.at, { stand: radius, sink: radius / 2 }).at,
        }
      : placement;
  domes.forEach((d) =>
    d.length === 3
      ? put(root, d[0], bulb(d[1], d[2]), light, rested(d[1], d[2]))
      : put(root, d[0], bulb(r, d[1]), light, rested(r, d[1]))
  );
}

/* --------------------------------------------------------------------------
 * The other shared kinds (#649, off #540 Phase 3). The Corvette, the
 * Harvester, the Cruiser and the Abyssal Submersible are Z-long exports of
 * the same authoring pass as the Light Scout, drawn at four more arbitrary
 * scales (94.4, 81.0 and 146.3 units, and the Submersible's 4.55 for 95 m);
 * the Chorister was an X-long r169 export of the Dredge's pass, built
 * from the hull vocabulary at the top of this module, with `spineGun` and
 * `bladderDome` — written for it and never before run — as its first
 * consumer, until #2027 redrew it in metres on the same builders with a
 * pair of `antenna`. What the four add to the vocabulary is read off their node
 * names, as the scout's was (the Corvette's row is its export's, which
 * this section built until #2026 rebuilt the hull on the tergite
 * vocabulary at the top of this module; of these builders it still calls
 * `wedgeRostrum`, `eyes` and `darts`. The Submersible's row is its export's
 * too, built here until #2027 rebuilt that hull the same way; of these
 * builders it still calls `eyes`, and what is said of its parts below is
 * said of that export, which `634d0b65` has. The Harvester's row is its
 * export's as well, built here until #2027 redrew that hull in metres on
 * `tergites`; it still calls `carapaceOrbs`, `skirtPlates`, `millMouth`,
 * `jointedLimb`, `telsonFan`, `drums` and `photophoreDomes`, and what is
 * said of its parts below is said of that export, which `678f580b` has.
 * The Cruiser's row is its export's too, built here until #2075 rebuilt
 * that hull the same way; of these builders it still calls `eyes`, `darts`
 * and `photophoreDomes`, no hull has called `aimedSpikes` since, and what
 * is said of its parts below is said of that export, which `597cd74d`
 * has):
 *
 *   Corvette     carapace_1..5 / _edge · ridge_0..4 · rostrum · rostrum_blade ·
 *                eye_p/s · antenna_p/s · limb_p/s_{shoulder,upper,forearm,claw} ·
 *                dart_p0..5 / s0..3 (+ _socket) · ventral_keel · keel_spur_a/b ·
 *                tail_1..4 / _edge · telson_0..4 · telson_spike ·
 *                photophore_p0..4 / s0..2 / tail
 *   Harvester    cargo_gut · gut_band_a..c · carapace_0..4 / carapace_rim_0..4 ·
 *                dorsal_dome · nub_0..3 · skirt_p0..3 / s0..2 (+ skirt_tip) ·
 *                mill_housing · mill_mouth · mill_tooth_0..5 ·
 *                claw_p/s_{shoulder,arm,hand,finger_up,finger_lo,tip,knuckle} ·
 *                tail_1 / _edge · tail_2..3 · paddle_0..3 · seam_strip_bow/mid/aft ·
 *                flank_strip_p/s · maw_bar · maw_ring · dome_bow/flank_p/tail
 *   Cruiser      body_core · plate_rank_0..7 / plate_rim_0..7 · dspike_p0..7 / s0..7 ·
 *                head_shield · head_crest · eye_p/s · antenna_fore/aft_p/s (+ _tip) ·
 *                whisker_fwd_p0..3 / aft_s0..4 (+ _tip) · dart_p0..6 / s0..4 ·
 *                ventral_keel · light_organ_strip · keel_spur_a/b · tail_1..3 / _edge ·
 *                telson_0..5 · telson_spike · light_band_p/s · band_rib_p/s0..2 ·
 *                dome_p0..3 / s0..2 · gill_p/s0..1 · photophore_head/tail
 *   Submersible  keel · carapace_1..5 / plate_rim_1..5 · head · rostrum ·
 *                mandible_port/starboard · spike_dorsal_1..4 · spike_flank_p1..3 /
 *                s1..2 · limb_port_1..4 / starboard_1..3 (_femur, _claw) ·
 *                tail_seg_1..4 / tail_joint_1..4 · telson_mid/port/starboard ·
 *                photophore_port_1..5 / starboard_1..3 / jaw / tail
 *
 * Every builder below takes the export's own numbers through kit.mjs
 * `drawn` and places the primitive as the file's node does; the rules they
 * hold — a limb's sizes scaled by side, a rim cut from its plate's radius,
 * a spike aimed at its lamp, a tooth's station round the mill — are the
 * files' own, read off them and checked by `diff.mjs` against them.
 * ------------------------------------------------------------------------ */

/**
 * A jointed limb: the boxes and the one cone of a folded manipulator, each
 * placed by its own node under `prefix` — the Corvette's `limb_p` and
 * `limb_s` (shoulder, upper, forearm, claw) until #2026 gave it `claw`'s
 * pair, and the Harvester's `claw_p` and
 * `claw_s` (shoulder, arm, hand, finger_up, finger_lo, tip, knuckle), in
 * the file's order, cone wherever it falls. `scale` is the side's: both
 * hulls draw the two limbs from one set of base sizes, the port one larger
 * (the Corvette's 1.15 against 0.9, the Harvester's 1.2 against 0.95) —
 * asymmetric, yet regimented. A joint is `{ name, skin, size }` for a box
 * or `{ name, skin, r, length }` for a cone; every dimension is scaled but
 * the cone's 0.02 point, which both files leave at 0.02 on both sides. The
 * placements are the file's own, not mirrored from one side (the
 * Harvester's come from `jointedReach` since #2027, its sizes already
 * scaled). The cone's
 * count is the rule's (#919): its four was a default, and the claw tips are
 * no part the four-section names.
 */
export function jointedLimb(root, { prefix, scale = 1, point = 0.02, joints, cut: rule = METRE }) {
  joints.forEach(({ name, skin, size, r, length, facets, ...placement }) => {
    const full = `${prefix}_${name}`;
    const geo = size
      ? box(...size.map((d) => d * scale))
      : spikeOf(rule, full, r * scale, length * scale, facets, by(placement, zLong), point);
    part(root, full, geo, skin, placement);
  });
}

/**
 * A jointed limb's placements from what it reaches between (#2027, the
 * Directorate Harvester's mill claws), as `clawReach` is `claw`'s:
 * `jointedLimb` takes each joint by its own node, which is how a port
 * holds a claw, and a claw drawn rather than ported is easier held by its
 * joints. `joints` is a chain in the kit's frame, each `{ name, length,
 * splay, pitch, roll, back, lift, cone }` and one of `from` or `after`:
 *
 * - `from` is where the joint starts, `[x, y, z]` with `z` unsigned and
 *   the side signing it (port −z, #642); `after` names an earlier joint
 *   and starts this one on that joint's far end.
 * - `back` steps the start that many metres back along the joint's own
 *   line, so it is let into the one before, and `lift` raises it.
 * - The joint runs `length` metres at `splay` radians outboard of dead
 *   ahead in plan, inboard when negative, and `pitch` radians up. `to` in
 *   place of `length` runs it to that station along the hull, which is
 *   how a hull lands its bow on a claw's point: a joint laid dead ahead
 *   and level has a box as long as itself, and the bake measures boxes
 *   (kit.mjs `metreTrue`), so `to` on a joint that is neither is refused.
 * - `roll` turns the joint about its own line, the top outboard.
 * - `cone` marks the joint `jointedLimb` draws as a cone, whose axis is
 *   born on +Y where a box's length is born along the hull.
 *
 * Returns `{ [name]: { at, rot, length, from, to } }`: `at` and `rot` the
 * placement `jointedLimb` takes, and `from` and `to` the joint's two ends,
 * `[x, y, z]` with `z` signed, for a header that states where they are.
 */
export function jointedReach(side, joints) {
  if (side !== 'p' && side !== 's') throw new Error(`jointedReach: side '${side}' — 'p' or 's'`);
  const sgn = side === 'p' ? -1 : 1;
  const out = {};
  for (const joint of joints) {
    const { name, splay = 0, pitch = 0, roll = 0, back = 0, lift = 0, cone: isCone = false } = joint;
    if ((joint.from === undefined) === (joint.after === undefined))
      throw new Error(`jointedReach: ${name} takes one of \`from\` and \`after\``);
    if (joint.after !== undefined && !out[joint.after])
      throw new Error(`jointedReach: ${name} comes after ${joint.after}, which is not before it`);
    const origin = joint.from ? [joint.from[0], joint.from[1], sgn * joint.from[2]] : out[joint.after].to;
    const dir = [
      Math.cos(pitch) * Math.cos(splay),
      Math.sin(pitch),
      sgn * Math.cos(pitch) * Math.sin(splay),
    ];
    const from = [origin[0] - back * dir[0], origin[1] + lift - back * dir[1], origin[2] - back * dir[2]];
    if (joint.to !== undefined && (splay || pitch))
      throw new Error(`jointedReach: ${name} is run \`to\` a station, so it lies dead ahead and level`);
    const length = joint.to !== undefined ? joint.to - from[0] : joint.length;
    if (!(length > 0)) throw new Error(`jointedReach: ${name} has no length`);
    const to = from.map((v, k) => v + length * dir[k]);
    out[name] = {
      at: from.map((v, k) => (v + to[k]) / 2),
      // The joint's own roll first, then its pitch, then its heading: a yaw
      // of ψ about Y carries +X toward −Z, and outboard is +Z to starboard.
      rot: [sgn * roll, -sgn * splay, isCone ? pitch - Math.PI / 2 : pitch, 'YZX'],
      length,
      from,
      to,
    };
  }
  return out;
}

/**
 * Oars (#2027, the Directorate Harvester's): rowing limbs, two matched
 * ranks, `oar_${side}${i}` and `oar_${side}${i}_blade`, a pair at each
 * entry of `oars`, `{ x, z }` — the station of the root and how far off
 * the keel it is, in whatever part the hull holds it by. The silhouette
 * law asks a hull over 50 m for a rank of limbs down each flank standing
 * 4 m clear (docs/factions.md), and this is the rank of a hull that works
 * its gear outboard rather than walks: `limbs` is a leg folded forward,
 * `foldedLimbs` and `splayedLimbs` a leg with a knee.
 *
 * Each oar lies on one line from its root at height `y`, or at its own
 * `y` where an entry gives one (#2269, a skirt hung lower than the rest): `sweep` radians
 * astern of athwartships and `dip` radians below level, one pair of
 * angles for the rank, so the oars lie parallel as a bank does. The loom
 * is one five-sided frustum (`bone`) on `r` `[root, neck]`, `length` long.
 * The blade is a plate `blade.size` `[across, thick, along]`, the stern
 * paddles' primitive (`telsonFan`) at an oar's size, laid along the same
 * line from `blade.lap` short of the neck, so the loom runs that far up
 * its face as a rib; `blade.feather` rolls it about the line, its
 * trailing edge up. From above a blade is `across` wide, and the law's
 * measure reads a limb only off a part thinner than 3 % of the hull's
 * length, so a hull sizes `across` under that.
 *
 * A matched pair a station, port the mirror of starboard, as `limbs` is:
 * the oars carry no light. Returns `[{ side, i, root, neck, tip }]`,
 * `[x, y, z]` each with `z` signed, for a header that states where they
 * are.
 */
export function oars(root, { loom: loomMat, blade: bladeMat }, opts) {
  const { oars: list, y, length, sweep = 0, dip = 0, r, blade, cut: rule = METRE } = opts;
  noCount('oars', opts, 'facets');
  const [across, thick, along] = blade.size;
  const { lap = 0, feather = 0 } = blade;
  const joints = [];
  bothSides((side, sgn) =>
    list.forEach(({ x, z, y: height = y }, i) => {
      const name = `oar_${side}${i}`;
      const dir = new THREE.Vector3(
        -Math.sin(sweep) * Math.cos(dip),
        -Math.sin(dip),
        sgn * Math.cos(sweep) * Math.cos(dip)
      );
      const at = (d) => new THREE.Vector3(x, height, sgn * z).addScaledVector(dir, d).toArray();
      const [rootAt, neckAt, tipAt] = [at(0), at(length), at(length - lap + along)];
      bone(root, name, loomMat, r, rootAt, neckAt, rule);
      // The plate's own axes: its length on the oar's line, its width level
      // and square to that, then feathered about the line.
      const wide = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
      const up = dir.clone().cross(wide);
      const q = new THREE.Quaternion()
        .setFromRotationMatrix(new THREE.Matrix4().makeBasis(wide, up, dir))
        .premultiply(new THREE.Quaternion().setFromAxisAngle(dir, -sgn * feather));
      const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
      add(root, `${name}_blade`, box(across, thick, along), bladeMat, at(length - lap + along / 2), [
        e.x,
        e.y,
        e.z,
      ]);
      joints.push({ side, i, root: rootAt, neck: neckAt, tip: tipAt });
    })
  );
  return joints;
}

/**
 * Darts: the torpedo hardpoints, "visible torpedo hardpoints" (the Corvette
 * block) — one tapered spar, `radii` [nose, tail] over `length` with
 * `facets` sides, shared by every dart and laid on its rank by its own
 * node, raked forward and canted outboard; with, where the hull mounts
 * them, a `socket` box under each, placed by its node in the file's
 * interleaved order (dart_p0, dart_p0_socket, dart_p1 …). Both hulls that
 * carry them rank more to port than to starboard: the Corvette six to four,
 * the Cruiser seven to five. A placement is the kit's own `{ at, rot }` as
 * well as a `drawn` one: the Corvette's, built in metres since #2026, come
 * from `spanning`, tail to nose, and so do the Cruiser's since #2075.
 */
export function darts(root, { dart: dartMat, socket: socketMat }, opts) {
  const { radii, length, socket, darts: list, cut: rule = METRE } = opts;
  noCount('darts', opts, 'facets');
  const geo = cyl(radii[0], radii[1], length, rule.cyl(radii[0], radii[1], length));
  list.forEach(({ name, socket: socketAt, ...placement }) => {
    part(root, name, geo, dartMat, placement);
    if (socketAt) part(root, `${name}_socket`, box(...socket.size), socketMat, socketAt);
  });
}

/**
 * Photophore marks: the shared kinds' running lights as boxes rather than
 * domes — one box of `size` shared by every mark, `[name, placement]`
 * each, in a rank that repeats on neither side (the Corvette's five to
 * port against three to starboard, which lie on its shell through
 * `photophores` since #2026). A mirrored pair is refused, as
 * `photophores` refuses one; `tolerance` is `refuseMirror`'s.
 */
export function photophoreMarks(root, light, { size, marks, tolerance }) {
  refuseMirror(
    'photophore',
    marks.map(([name, { at }]) => [name, ...at]),
    tolerance
  );
  const mark = box(...size);
  marks.forEach(([name, placement]) => place(root, name, mark, light, placement));
}

/**
 * Carapace orbs: plates that are orbs rather than boxes, each an orb of its
 * own `r` and the shared `facets`, squashed and leaned by its own node —
 * the Submersible's `carapace_1..5` (seven meridians, four stacks, scaled
 * 1.3 × 0.62 × 1.02) and its `tail_seg_1..4`, and the Harvester's
 * `cargo_gut`, one unit orb of ten by seven drawn 23 × 8.4 × 44 by its node
 * (its gut, dorsal dome and three tail plates, in metres, since #2027).
 * `n` numbers the plate; a plate without one takes `name` alone.
 *
 * `rim` cuts a rim under each plate as the Submersible does: an *open*
 * frustum — no caps — `rim.h` tall with `rim.facets` sides, its radii
 * `rim.ratio` [forward, aft] of the plate's own radius, laid across the
 * keel by its node and named `${rim.name}_${n}`. The plate rims are 1.06
 * and 1.12 of their plate, nine-sided and 0.07 tall; the tail joints 0.92
 * and 0.98, eight-sided and 0.05 tall. `parts.mjs` reads them as an open
 * cylinder first and offers a 3 × 4 displaced orb second; the buffer has
 * two rows at ±h/2, the top at the smaller radius, and is the cylinder.
 */
export function carapaceOrbs(root, { skin, rim: rimMat }, opts) {
  const { name = 'carapace', rim, plates, cut: rule = METRE } = opts;
  noCount(name, opts, 'facets');
  if (rim) noCount(rim.name, rim, 'facets');
  plates.forEach(({ n, r, rim: rimAt, ...placement }) => {
    part(
      root,
      n === undefined ? name : `${name}_${n}`,
      new THREE.SphereGeometry(r, ...rule.orb(r, by(placement, zLong))),
      skin,
      placement
    );
    if (rim) {
      const [ra, rb] = [r * rim.ratio[0], r * rim.ratio[1]];
      const sides = rule.cyl(ra, rb, rim.h, by(rimAt, zLong));
      part(root, `${rim.name}_${n}`, new THREE.CylinderGeometry(ra, rb, rim.h, sides, 1, true), rimMat, rimAt);
    }
  });
}

/**
 * Skirt plates: the Harvester's "external intake dredge gear" — a rank of
 * plates hung off each flank, each a box of one `size` in its own `skin`
 * (alternating violet and chitin down the rank), leaned outboard and down
 * by its node, with a `tip` spike off its outer edge (four-sided in the
 * file, the rule's five since #919), placed by
 * its own node; `skirt_${name}` and `skirt_tip_${name}`, interleaved as
 * the file has them. Four to port, three to starboard in the file; four a
 * side, paired across the keel, since #2027 redrew the hull.
 */
export function skirtPlates(root, { tip: tipMat }, { size, tip, plates, cut: rule = METRE }) {
  noCount('skirt_tip', tip, 'facets');
  plates.forEach(({ name, skin, tip: tipAt, ...placement }) => {
    part(root, `skirt_${name}`, box(...size), skin, placement);
    const sides = rule.cyl(tip.radii[0], tip.radii[1], tip.length, by(tipAt, zLong));
    part(root, `skirt_tip_${name}`, cyl(tip.radii[0], tip.radii[1], tip.length, sides), tipMat, tipAt);
  });
}

/**
 * The mill: the Harvester's mining mouth at the bow — `housing`, a box;
 * `mouth`, a drum of `r` and `h` with `facets` sides stood on the housing's
 * face by its node; and `teeth`, `count` four-sided cones in a ring of
 * radius `r` about `at` in the export's bow plane, each at its station
 * `k · 2π / count` anticlockwise from +x, leaned back by `tilt` and rolled
 * to its station (an XYZ Euler of `[tilt, 0, −a]`) — which is the rule the
 * file's six teeth follow to the seventh decimal (mill_tooth_1 at
 * y = 5.2 + 1.7 · sin 60°). The maw's light is the hull's, laid over it.
 */
export function millMouth(root, mats, { housing, mouth, teeth, cut: rule = METRE }) {
  part(root, 'mill_housing', box(...housing.size), mats.housing, housing);
  noCount('mill_mouth', mouth, 'facets');
  const drum = cyl(mouth.r, mouth.r, mouth.h, rule.cyl(mouth.r, mouth.r, mouth.h, by(mouth, zLong)));
  part(root, 'mill_mouth', drum, mats.mouth, mouth);
  const { count, r, at, tilt, radii, length, facets = 4 } = teeth;
  for (let k = 0; k < count; k++) {
    const a = (k * 2 * Math.PI) / count;
    part(
      root,
      `mill_tooth_${k}`,
      cyl(radii[0], radii[1], length, section(`mill_tooth_${k}`, facets)),
      mats.teeth,
      drawn([at[0] + r * Math.cos(a), at[1] + r * Math.sin(a), at[2]], [tilt, 0, -a])
    );
  }
}

/**
 * Drums: frusta that are not spikes — `radii` [top, bottom] over `length`
 * with `facets` sides, each placed by its own node. The Submersible's keel
 * (seven-sided, 0.26 to 0.2, squashed to 0.75 across by its node) and the
 * Harvester's `maw_ring`, the lit collar round the mill's mouth. `spikes`
 * above builds the same primitive; this is the name for one that is a
 * body rather than a point.
 */
export function drums(root, mat, { drums: list, cut: rule = METRE }) {
  list.forEach(({ name, radii, length, ...placement }) => {
    noCount(name, placement, 'facets');
    const sides = rule.cyl(radii[0], radii[1], length, by(placement, zLong));
    part(root, name, cyl(radii[0], radii[1], length, sides), mat, placement);
  });
}

/**
 * Aimed spikes: the Cruiser's four antennae and nine whiskers as its
 * export drew them, until #2075 redrew that hull — "prominent
 * sensor arrays and fixed hydrophone masts" — each a five-sided spike
 * `radii` [tip, root] run `from` a root on the carapace `to` the lamp at
 * its tip, and each carrying that lamp: `tip.name`, a cube of `tip.size` in
 * the light, at `to`.
 *
 * The file draws each one *aimed*: its node sits at the midpoint of root
 * and tip, its length is their distance (the antennae's 20.4424 and the
 * whiskers' 5.8386 are nothing anyone typed), and its rotation is the
 * minimal one taking +Y onto that direction — three's
 * `Quaternion.setFromUnitVectors`, which reproduces every one of the
 * thirteen Eulers the file carries to 6 × 10⁻⁸ rad (#649), where a look-at
 * does not. The roots are round numbers (antenna_fore_p from (5.2, 9.5,
 * 50)); a script holds root and tip, and the builder holds the rule. A
 * lamp given `buffer` shares the box of the named earlier lamp in the same
 * call, as `antenna_tip_as` shares `antenna_tip_fp`'s in the file; a spike
 * given its own `skin` wears it in place of the call's — the aft antennae
 * are chitin where the fore are violet, and the four are one call because
 * of that shared lamp.
 *
 * A lamp's `size` is one number for the cube the file carries, or
 * `[w, h, d]` for a pad — a lamp at the end of a thin spike is a dot from
 * above, and the maps are top-down (docs/models-plan.md §3.2 rule 5, #890).
 * `inset` pulls the lamp's centre back from the point along the spike, so a
 * pad sits under the point with the point standing through it, and reaches
 * no further out than the cube did: the fore-port antenna's cube sets the
 * Cruiser's bow, and `metreTrue` holds it. Both default to the file's own
 * cube at the point.
 *
 * Nothing calls this builder since #2075: no hull, no structure and no
 * test. What is said above is said of the Cruiser's export, which
 * `597cd74d` has.
 */
export function aimedSpikes(root, { spike: spikeMat, tip: tipMat }, { spikes: list }) {
  const tips = new Map();
  const up = new THREE.Vector3(0, 1, 0);
  list.forEach(({ name, skin = spikeMat, radii, facets = 5, from, to, tip }) => {
    const A = new THREE.Vector3(...from);
    const B = new THREE.Vector3(...to);
    const d = B.clone().sub(A);
    const q = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize());
    const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
    const mid = A.clone().add(B).multiplyScalar(0.5).toArray();
    const placement = drawn(mid, [e.x, e.y, e.z]);
    part(root, name, cyl(radii[0], radii[1], d.length(), section(name, facets)), skin, placement);
    if (tip) {
      const { size, inset = 0 } = tip;
      const geo = tip.buffer
        ? tips.get(tip.buffer)
        : Array.isArray(size)
          ? box(...size)
          : box(size, size, size);
      tips.set(tip.name, geo);
      const at = inset ? B.clone().addScaledVector(d.clone().normalize(), -inset).toArray() : to;
      part(root, tip.name, geo, tipMat, drawn(at));
    }
  });
}

/* --------------------------------------------------------------------------
 * The works — the Foundry and the Nodule Refinery (#652, off #540 Phase 3;
 * the Refinery rebuilt in #947).
 *
 * The Foundry is a structure the Directorate shares by name with the
 * Knights and the Commune: the bay, the cranes, the launch mouth, the
 * ballast tanks and the graft pipes are the kit's (kit.mjs, its last
 * section), called with this navy's numbers. What is the Directorate's
 * alone is read off its file's node names:
 *
 *   Foundry    tergite_starboard_0..3 / tergite_port_0..3 · tergite_seam_0_0..3 /
 *              _1_0..3 · spine_spike_0_0..2 / _1_0..2 · outrigger_pod_big ·
 *              outrigger_spike · outrigger_pod_small · stern_carapace · stern_seam ·
 *              stern_spike · launch_mandible_0..1 · flank_photophore_0..9 ·
 *              anchor_claw_0..4
 *
 * A carapace laid down either side of the bay, as the turret's is laid
 * round its mound: four tergites a flank, each a shell open 0.58 of the way
 * down, yawed a little further along the rank and rolled 0.12 outboard,
 * with a half-torus seam standing on it and a spine off its shoulder — the
 * spines all raked the one way, along (±0.35, 1, 0.1), and the rank on each
 * flank one spine short at the bow. Asymmetric, yet regimented.
 *
 * The Refinery shared the kit's vocabulary too until #947 — a steel house,
 * a plank belt, a silo cluster — and read, lit, as the Commune's layout in
 * this navy's red. It is the body builders at the end of this section now
 * (`refineryBody` and after); `crusherMaw`, `mawTeeth`, `intakeMaw` and
 * `intakeTeeth` below are the two mouths it keeps.
 *
 * `zLong` for the Foundry (a Z-long export, every placement through
 * `drawn`), which is what its approved file is (#652), and the rule it
 * holds is the file's, read off it and checked against it.
 * ------------------------------------------------------------------------ */

/**
 * The Refinery's maw as an aperture (#907): the crusher's mouth cut into
 * its dome. #890 read the block's "visible machinery light" as a floodlit
 * apron at the foot of the crusher's face and #894 made the Order's and
 * the Commune's maws one fixture, a lit slab set into the cowl's crown;
 * on a Directorate dome that slab is a lit plate on the outside, which
 * docs/style-neon-noir.md refuses ("An aperture may glow as area, and an
 * aperture is a hole ... recessed, bounded by unlit chitin on every side,
 * and shaped by the geometry it sits in rather than applied to a face").
 * So the Directorate's is a hole, and every piece of it is the cowl's
 * own sphere: `hole.rings` and `hole.quads` name the cells — rings down
 * from the pole, quads round from its −x edge — cut out of the shell
 * (kit `pierced`), on the shoulder that faces the belt's high end, where
 * the nodules come off; the floor is those same cells `recess` nearer
 * the centre, lit; and the throat is the hole's rim dropped to the
 * floor's, a quad a rim segment, in the cowl's chitin. Rim, throat and
 * floor share their vertices, so the mouth is sealed on every side and
 * what shows through it is its lit floor and the throat's walls, nothing
 * beside them — and nothing of the floor stands outside the shell, which
 * the first draft's flat slab did not manage: sized to the hole's chords
 * at the shell plus a margin, so a slanted view saw no gap at the rim,
 * its corners stood outside the shell and showed through the cowl as lit
 * chips beside the mouth. Rule 2 is met by construction; rule 3's place
 * is where the structure eats; rule 4's token is the navy's throat,
 * `gullet_glow`, the Dredge's, the Slipway's and the Vent Tap's. The
 * hopper's `intake_mouth` is the model's other aperture (`intakeMaw`),
 * the first of the two, since the belt feeds this one from it.
 *
 * Every number is in the cowl's own frame — `cowl` is the sphere the
 * mouth is cut in, `{ r, facets, phi, theta, at, rot, scale }`, the kit's
 * `crusher` cowl on the port and `refineryHead`'s shell since #947 — and
 * all three pieces sit on the cowl's node, so they squash as it does.
 * Returns the pierced `cowl`, the `maw` floor, the throat, and `teeth`,
 * the stations `mawTeeth` takes: `teeth.count` cones along the mouth's
 * lower lip, in the root's frame (below).
 */
export function crusherMaw({ cowl, hole, recess = 0.35, teeth = { count: 3, length: 0.8, lean: 0.4 } }) {
  const { r, facets: [round, down], phi: phiLength, theta: thetaLength, at, rot, scale } = cowl;
  const dPhi = phiLength / round;
  const dTheta = thetaLength / down;
  // Which cell a centroid is in, on three's sphere: y is cos θ, and φ runs
  // from −x round through +z.
  const cell = (x, y, z) => {
    const rr = Math.hypot(x, y, z);
    return [Math.floor(Math.acos(y / rr) / dTheta), Math.floor(Math.atan2(z, -x) / dPhi)];
  };
  const inHole = (x, y, z) => {
    const [ring, quad] = cell(x, y, z);
    return ring >= hole.rings[0] && ring < hole.rings[1] && quad >= hole.quads[0] && quad < hole.quads[1];
  };
  const sphere = (radius) => new THREE.SphereGeometry(radius, round, down, 0, phiLength, 0, thetaLength);
  const cowlGeo = pierced(sphere(r), (x, y, z) => !inHole(x, y, z));
  const floorGeo = pierced(sphere(r - recess), inHole);

  // The throat: the rim's vertices, three's own formula for them so they
  // land on the shell's, walked round the hole and dropped to the floor's.
  const vertex = (radius, theta, phi) => [
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  ];
  const rim = [];
  const [r0, r1] = hole.rings;
  const [q0, q1] = hole.quads;
  for (let q = q0; q < q1; q++) rim.push([r0 * dTheta, q * dPhi]);
  for (let ring = r0; ring < r1; ring++) rim.push([ring * dTheta, q1 * dPhi]);
  for (let q = q1; q > q0; q--) rim.push([r1 * dTheta, q * dPhi]);
  for (let ring = r1; ring > r0; ring--) rim.push([ring * dTheta, q0 * dPhi]);
  const centre = new THREE.Vector3(...vertex(r - recess / 2, ((r0 + r1) / 2) * dTheta, ((q0 + q1) / 2) * dPhi));
  const tris = [];
  const uvs = [];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i];
    const b = rim[(i + 1) % rim.length];
    const ao = vertex(r, ...a);
    const bo = vertex(r, ...b);
    const ai = vertex(r - recess, ...a);
    const bi = vertex(r - recess, ...b);
    // Wound to face the mouth's axis, whichever way the walk went.
    const va = new THREE.Vector3(...ao);
    const n = new THREE.Vector3(...bo).sub(va).cross(new THREE.Vector3(...ai).sub(va));
    const inward = n.dot(centre.clone().sub(va)) > 0;
    const quad = inward ? [ao, bo, bi, ai] : [ao, ai, bi, bo];
    const uvQuad = inward ? [a, b, b, a] : [a, a, b, b];
    for (const k of [0, 1, 2, 0, 2, 3]) {
      tris.push(...quad[k]);
      // The sphere's own uv rule, so the throat carries the attributes the
      // shell does and the bake merges them into one draw.
      uvs.push(uvQuad[k][1] / phiLength, 1 - uvQuad[k][0] / thetaLength);
    }
  }
  const throatGeo = new THREE.BufferGeometry();
  throatGeo.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
  throatGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  throatGeo.computeVertexNormals();

  // The teeth's stations, in the root's frame: `teeth.count` along the
  // lower lip, evenly between its corners, each rooted on the shell there
  // and pointing up the meridian, leaned `teeth.lean` into the hole — so a
  // tooth of `teeth.length` ends short of the floor — by 1.4 to 1.5 m on
  // #907's cowl, as glb.mjs `gapBetween` measured it on the built file; the
  // #947 head's header gives its own. `at` is the cone's centre, half its
  // length up its axis from the lip.
  const node = new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...scale)
  );
  const node3 = new THREE.Matrix3().getNormalMatrix(node);
  // `teeth.lip: 'upper'` hangs them from the upper lip instead, pointing
  // down the meridian into the hole — fangs over whatever enters (#947,
  // whose belt runs in across the lower lip).
  const upper = teeth.lip === 'upper';
  const lipTheta = (upper ? r0 : r1) * dTheta;
  const stations = Array.from({ length: teeth.count }, (_, k) => {
    const phi = (q0 + ((k + 0.5) * (q1 - q0)) / teeth.count) * dPhi;
    const base = new THREE.Vector3(...vertex(r, lipTheta, phi)).applyMatrix4(node);
    const n = new THREE.Vector3(...vertex(1, lipTheta, phi)).applyMatrix3(node3).normalize();
    const up = new THREE.Vector3(
      Math.cos(phi) * Math.cos(lipTheta),
      Math.sin(lipTheta),
      -Math.sin(phi) * Math.cos(lipTheta)
    )
      .transformDirection(node)
      .normalize();
    const into = upper ? -Math.cos(teeth.lean) : Math.cos(teeth.lean);
    const axis = up.multiplyScalar(into).addScaledVector(n, -Math.sin(teeth.lean)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis);
    const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
    return { at: base.addScaledVector(axis, teeth.length / 2).toArray(), rot: [e.x, e.y, e.z] };
  });

  const placed = (geo) => ({ geo, at, rot, scale });
  return { cowl: placed(cowlGeo), maw: placed(floorGeo), throat: placed(throatGeo), teeth: stations };
}

/**
 * The intake hopper's mouth as an aperture (#907, with the crusher's): the
 * kit's `intakeHopper` stands a lit drum on the funnel's top, 0.14 of a
 * unit proud of the rim, which on a Directorate model is the plate wearing
 * a mouth's name that docs/style-neon-noir.md refuses (rule 2). Here the
 * funnel loses its top cap (kit `pierced`; three's cylinder puts the cap's
 * centroids at exactly half its height), `intake_throat` is the rim — an
 * annulus from the mouth's radius out to the funnel's, on the cylinder's
 * own angles so it lands on the funnel's rim vertices — and the wall from
 * the rim down to the floor, wound to face the axis, in the hopper's
 * chitin; and `intake_mouth` is the floor, a drum of the mouth's radius
 * with its top `mouth.recess` under the rim, on `gullet_glow`. Rim, wall
 * and floor share their edges, so the mouth is sealed and what shows from
 * above is the floor inside a ring of unlit chitin. The Refinery carries
 * two apertures on rule 3's Dredge clause: the belt feeds the crusher's
 * maw from this one, so the second is the throat the first feeds. The
 * names are the export's; the Order's and the Commune's files keep the
 * kit's drum, whose rule this is not.
 */
export function intakeMaw(root, { hopper: hopperMat, throat: throatMat, mouth: mouthMat }, opts = {}) {
  const {
    frame = xLong,
    hopper = { radii: [1.5, 0.9], h: 1.3, at: [13.4, 0.65, 6.9] },
    mouth = { r: 1.1, recess: 0.15, thick: 0.06 },
    cut: rule = METRE,
  } = opts;
  noCount('intake_hopper', hopper, 'facets');
  const { radii: [rTop, rBot], h, at } = hopper;
  // One count for the funnel, the rim and the floor, the rule's at the
  // funnel's rim (#919): the three share their vertices.
  const facets = rule.cyl(rTop, rBot, h);
  const top = h / 2;
  const funnel = pierced(cyl(rTop, rBot, h, facets), (x, y) => y < top - 1e-6);
  frame.part(root, 'intake_hopper', funnel, hopperMat, at);

  // Three's cylinder: x = r · sin θ, z = r · cos θ, θ = k · 2π / facets.
  const ring = (radius, y) =>
    Array.from({ length: facets }, (_, k) => {
      const th = (k / facets) * 2 * Math.PI;
      return [radius * Math.sin(th), y, radius * Math.cos(th)];
    });
  const outer = ring(rTop, top);
  const lip = ring(mouth.r, top);
  const foot = ring(mouth.r, top - mouth.recess);
  const tris = [];
  const uvs = [];
  // A quad wound so its normal has a positive component along `toward`.
  const quad = (a, b, c, d, toward) => {
    const va = new THREE.Vector3(...a);
    const nrm = new THREE.Vector3(...b).sub(va).cross(new THREE.Vector3(...c).sub(va));
    const order = nrm.dot(new THREE.Vector3(...toward)) > 0 ? [a, b, c, a, c, d] : [a, d, c, a, c, b];
    for (const p of order) {
      tris.push(...p);
      uvs.push(Math.atan2(p[0], p[2]) / (2 * Math.PI) + 0.5, (p[1] + top) / h);
    }
  };
  for (let k = 0; k < facets; k++) {
    const k1 = (k + 1) % facets;
    quad(outer[k], outer[k1], lip[k1], lip[k], [0, 1, 0]);
    const inward = [-(lip[k][0] + lip[k1][0]), 0, -(lip[k][2] + lip[k1][2])];
    quad(lip[k], lip[k1], foot[k1], foot[k], inward);
  }
  const throatGeo = new THREE.BufferGeometry();
  throatGeo.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
  throatGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  throatGeo.computeVertexNormals();
  frame.part(root, 'intake_throat', throatGeo, throatMat, at);

  const floor = cyl(mouth.r, mouth.r, mouth.thick, facets);
  frame.part(root, 'intake_mouth', floor, mouthMat, [at[0], at[1] + top - mouth.recess - mouth.thick / 2, at[2]]);
}

/**
 * The tergite flanks either side of the Foundry's bay: on each flank
 * (`{ name, n, plates }`, `tergite_${name}_${i}`), a rank of plates,
 * alternating red and violet from the stern, each an orb of `facets` open
 * `down` of the way to the pole and squashed by its own `scale`; over each,
 * `tergite_seam_${n}_${i}`, a half-torus of `seam.tube` in `seam.facets`
 * [radial, tubular] standing `seam.lift` above the plate's centre, scaled
 * `seam.of` [x, y] of the plate's and turned with it; and off each that
 * carries one, `spine_spike_${n}_${i}`, a cone of `spike.r` and its own
 * `length` laid by its own node.
 *
 * As the approved file draws them: a plate's `rot` is a YXZ Euler — a pitch
 * of its own, the rank's yaw (0.12 and 0.05 further each plate) and a roll
 * of 0.12 outboard — and its seam takes the yaw and the roll without the
 * pitch. Each spine's rotation is the minimal one carrying +Y onto
 * (±0.35, 1, 0.1), the one rake for all six; the file's node is
 * transcribed rather than the rule re-derived, since the feet are nowhere
 * a formula reaches. Both ranks are four plates and three spines: the bow
 * plate on each flank carries none.
 *
 * `footed` seats each spine's foot on its own plate, `tergite_<name>_<i>`
 * (`footed` above; #1050). The file's nodes put the feet on the export's
 * 9 × 6 plates; the rule's 15 × 4 (#919) lie elsewhere, and on them the
 * Foundry's third port spike stood 0.77 m off its plate (its base centre
 * 2.39 m) and its second met the plate forward of its own. Seated,
 * each base lies 0.14 (`spike.r`) inside its own plate's surface, moved
 * along that plate's normal; the rake, the length and the file's station
 * as the seed stay. Off by default, the spikes stand where the nodes say.
 */
export function tergiteFlanks(root, { violet, red, black, steel }, opts) {
  const {
    frame = zLong,
    down = 0.58,
    seam = { tube: 0.06, of: [0.9, 0.98], lift: 0.15 },
    spike: spk = { r: 0.14, facets: 5 },
    footed: seated = false,
    flanks,
    cut: rule = METRE,
  } = opts;
  noCount('tergiteFlanks', opts, 'facets');
  noCount('tergite_seam', seam, 'facets');
  for (const { name, n, plates } of flanks)
    plates.forEach((p, i) => {
      const [x, y, z] = p.at;
      const [pitch, yaw, roll] = p.rot;
      const rot = eulerXYZ([pitch, yaw, roll], 'YXZ');
      frame.part(
        root,
        `tergite_${name}_${i}`,
        shellOf(rule, 1, { down }, framed(rot, p.scale)),
        i % 2 ? violet : red,
        p.at,
        rot,
        p.scale
      );
      const seamScale = [seam.of[0] * p.scale[0], seam.of[1] * p.scale[1], 1];
      const [radial, tubular] = rule.torus(1, seam.tube, framed([0, yaw, roll], seamScale), Math.PI);
      frame.part(
        root,
        `tergite_seam_${n}_${i}`,
        new THREE.TorusGeometry(1, seam.tube, radial, tubular, Math.PI),
        steel,
        [x, y + seam.lift, z],
        [0, yaw, roll],
        seamScale
      );
      if (p.spike) {
        // `footed`: the spike's foot seated on its own plate (#1050). The
        // file's stations stood on the export's 9 × 6 plates; the rule's
        // 15 × 4 (#919) lie elsewhere, and on them the third port spike
        // stood 0.77 m off its plate and the second met the plate forward.
        // The export's node in the root's frame, which is what `footed` seats in.
        const placed =
          frame === zLong ? drawn(p.spike.at, p.spike.rot) : { at: p.spike.at, rot: p.spike.rot };
        const at = seated
          ? footed(root, [`tergite_${name}_${i}`], placed, spk.r, p.spike.length)
          : placed.at;
        frame.place(
          root,
          `spine_spike_${n}_${i}`,
          spike(spk.r, p.spike.length, section(`spine_spike_${n}_${i}`, spk.facets)),
          black,
          { ...placed, at }
        );
      }
    });
}

/**
 * The outrigger pods off the Foundry's flanks: a big violet orb yawed off
 * one corner with a black spike raked off it, and a small red one off the
 * other — `outrigger_pod_big`, `outrigger_spike`, `outrigger_pod_small`,
 * in the file's order. Each orb is its own `r` and `facets`, squashed by
 * its node.
 */
export function outriggerPods(root, { violet, black, red }, opts) {
  const { frame = zLong, big, spike: spk, small, cut: rule = METRE } = opts;
  noCount('outrigger_pod_big', big, 'facets');
  noCount('outrigger_pod_small', small, 'facets');
  const orbOf = (o) => new THREE.SphereGeometry(o.r, ...rule.orb(o.r, framed(o.rot, o.scale)));
  frame.part(root, 'outrigger_pod_big', orbOf(big), violet, big.at, big.rot, big.scale);
  const barb = spike(spk.r, spk.length, section('outrigger_spike', spk.facets ?? 5));
  frame.part(root, 'outrigger_spike', barb, black, spk.at, spk.rot);
  frame.part(root, 'outrigger_pod_small', orbOf(small), red, small.at, small.rot, small.scale);
}

/**
 * The stern carapace closing the bay's blind end: a red orb squashed by its
 * node, the steel seam ring lying flat on it — a full torus of `R` and
 * `tube` in `facets` [radial, tubular] — and the black spike raked off its
 * crown: `stern_carapace`, `stern_seam`, `stern_spike`.
 */
export function sternCarapace(root, { red, steel, black }, opts) {
  const { frame = zLong, carapace: c, seam, spike: spk, cut: rule = METRE } = opts;
  noCount('stern_carapace', c, 'facets');
  const shell = new THREE.SphereGeometry(c.r, ...rule.orb(c.r, framed(c.rot, c.scale)));
  frame.part(root, 'stern_carapace', shell, red, c.at, c.rot, c.scale);
  const counts = torusOf(rule, 'stern_seam', seam.R, seam.tube, seam.facets, framed(seam.rot, seam.scale));
  frame.part(root, 'stern_seam', torus(seam.R, seam.tube, ...counts), steel, seam.at, seam.rot, seam.scale);
  const barb = spike(spk.r, spk.length, section('stern_spike', spk.facets ?? 5));
  frame.part(root, 'stern_spike', barb, black, spk.at, spk.rot);
}

/**
 * The mandibles either side of the launch mouth: four-sided cones of one
 * `r` and `length`, `launch_mandible_${n}` each, laid by their own nodes —
 * pitched 0.5 forward and rolled 0.6 outboard, one a hair further out than
 * the other, as the file has them.
 */
export function launchMandibles(root, violet, opts) {
  const { frame = zLong, r, length, facets = 4, mandibles } = opts;
  for (const m of mandibles)
    frame.part(root, `launch_mandible_${m.n}`, spike(r, length, section(`launch_mandible_${m.n}`, facets)), violet, m.at, m.rot);
}

/**
 * Anchor claws on the seabed, `anchor_claw_${index}`: cones of one `r` and
 * `facets` and their own `length`, each laid by its own node so that its
 * point rises out and up from a foot near the hull, skinned through `skins`
 * by the claw's number — as `clawGrips` skins the turret's, with the same
 * hole in the rank, as the Refinery's ran 0, 1, 2, 3, 5 until #947 gave
 * it legs (`anchorLegs`). Every rotation is the minimal one carrying +Y
 * onto the claw's own line, the file's node transcribed. The builder
 * takes its `frame`, the Foundry's `zLong` by default.
 */
export function anchorClaws(root, skins, { frame = zLong, r = 0.28, facets = 5, claws }) {
  for (const c of claws) {
    const skin = skins[c.index % skins.length];
    frame.part(root, `anchor_claw_${c.index}`, spike(r, c.length, section(`anchor_claw_${c.index}`, facets)), skin, c.at, c.rot);
  }
}

/**
 * The maw's teeth: cones of one `r`, `length` and `facets` (four by
 * default, five on the #947 Refinery) over the crusher's maw,
 * `maw_tooth_${n}` each at its own station along the maw's lip — hung
 * point-down where a file places them, or at the stations `crusherMaw`
 * gives, rooted on one of the mouth's lips and leaned into the hole
 * (`t.rot`).
 */
export function mawTeeth(root, black, opts) {
  const { frame = xLong, r = 0.14, length = 0.8, facets = 4, teeth } = opts;
  for (const t of teeth) {
    const rot = t.rot ?? [Math.PI, 0, 0];
    frame.part(root, `maw_tooth_${t.n}`, spike(r, length, section(`maw_tooth_${t.n}`, facets)), black, t.at, rot);
  }
}

/**
 * The intake's teeth: `count` four-sided cones of `r` and `length` round
 * the hopper's mouth, `intake_tooth_${k}`, each at `radius` out from `at`
 * (the hopper's centre) on bearing `phase + k · 2π / count` anticlockwise
 * from +x, at height `y`, and leaned `lean` radians outward — an XYZ Euler
 * of `[lean · sin a, 0, −lean · cos a]` — which is the rule the file's five
 * teeth follow to the seventh decimal (intake_tooth_0 at x = 13.4 + 1.45 ·
 * cos 0.2). `millMouth` above holds the Harvester's version of the same
 * rule with the teeth in the bow plane; these lie in the ground plane.
 */
export function intakeTeeth(root, black, opts) {
  const { frame = xLong, r = 0.13, length = 0.9, facets = 4, count = 5 } = opts;
  const { at, radius, y, phase = 0, lean } = opts;
  for (let k = 0; k < count; k++) {
    const a = phase + (k * 2 * Math.PI) / count;
    frame.part(
      root,
      `intake_tooth_${k}`,
      spike(r, length, section(`intake_tooth_${k}`, facets)),
      black,
      [at[0] + radius * Math.cos(a), y, at[2] + radius * Math.sin(a)],
      [lean * Math.sin(a), 0, -lean * Math.cos(a)]
    );
  }
}

/* --------------------------------------------------------------------------
 * The Nodule Refinery as one animal (#947).
 *
 * The body lies on the seabed from tail to head along X. Its tergites carry
 * the silo rank, one silo stood up off each plate's crown. The head carries
 * the crusher's maw between two mandibles. The feed gallery walks on
 * jointed legs from a raised hopper into that maw. The block's nouns — "a
 * rank of upright silos with conveyor and crusher machinery,
 * seabed-anchored" — are all here, in this navy's grammar: segmented,
 * many-limbed, regimented in spacing and asymmetric in size.
 *
 * Everything is in metres in the root's frame, bow (the head) on +X, ground
 * at y 0, and nothing is drawn under it: the conn view stands a
 * structure's y 0 at the 600 m working depth (rosterModels.ts `standingY`,
 * #955). Round bodies take the rule's count as placed (`cut`, #919),
 * fifteen at the body's radii, which is what Block 2c's crisp facets ask;
 * spines, limbs and teeth are five-sided, the navy's section.
 * ------------------------------------------------------------------------ */

/**
 * A foot's end: a claw point 0.15 m across, ended 0.1 m up, so its rim
 * meets the seabed at any rake and nothing stands under y 0.
 */
const [FOOT, CLAW] = [0.1, 0.15];

/** A dome: the upper half of a unit orb, so a plate stands on the seabed rather than in it, cut by the rule for its node's `scale`. */
const dome = (rule, scale) => shellOf(rule, 1, { down: 0.5 }, { scale });

/**
 * A limb as one buffer: five-sided frusta through `points`, each tapering
 * from the radius at its first point to the radius at its next. The
 * Refinery's anchor legs, gallery legs, mandibles, stalks and spines are
 * all this — a jointed run reads as a limb where a straight cone reads as
 * a post, and one buffer a limb keeps a many-limbed model to one part a
 * limb.
 */
export function limbRun(root, name, points, radii, mat, facets = 5) {
  return add(root, name, runOf(points, radii, section(name, facets)), mat);
}

/**
 * A run's buffer, before it is a part: `limbRun`'s frusta through `points`,
 * `sides` round. Apart from `limbRun` so a builder can measure a run it has
 * not placed yet, as `mandible` does to land a hooked point on a station.
 */
function runOf(points, radii, sides) {
  const pieces = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = new THREE.Vector3(...points[i]);
    const b = new THREE.Vector3(...points[i + 1]);
    const d = b.clone().sub(a);
    const g = cyl(radii[i + 1], radii[i], d.length(), sides);
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    );
    g.translate(...a.add(b).multiplyScalar(0.5).toArray());
    pieces.push(g);
  }
  return mergeGeometries(pieces);
}

/** A point on a dome scaled `[sx, sy, sz]` at `[x, z]`: bearing `a` from +X toward +Z, elevation `e`. */
export const onDome = ([x, z], [sx, sy, sz], a, e, out = 1) => [
  x + sx * out * Math.cos(e) * Math.cos(a),
  sy * out * Math.sin(e),
  z + sz * out * Math.cos(e) * Math.sin(a),
];

/**
 * The body: `plates`, `{ x, s: [sx, sy, sz] }` tail first, each a dome on
 * the body's axis at `z`, violet and red by turns from the tail as the
 * hulls' tergites alternate; and behind each a ridge, a narrow black dome
 * standing proud of its plate at `ridge.at` of its half-length aft. The
 * ridges are what segment the body from above as well as from the side:
 * the chart sees five plates, not one mound.
 */
export function refineryBody(root, { violet, red, black }, opts) {
  const { z, plates, ridge = {}, cut: rule = METRE } = opts;
  noCount('refineryBody', opts, 'round', 'down');
  noCount('refineryBody: ridge', ridge, 'down');
  const { at = -0.78, size = [0.2, 1.1, 0.93] } = ridge;
  plates.forEach((p, i) => {
    add(root, `tergite_${i}`, dome(rule, p.s), i % 2 ? red : violet, [p.x, 0, z], [0, 0, 0], p.s);
    const s = [size[0] * p.s[0], size[1] * p.s[1], size[2] * p.s[2]];
    add(root, `tergite_ridge_${i}`, dome(rule, s), black, [p.x + at * p.s[0], 0, z], [0, 0, 0], s);
  });
}

/**
 * The silo rank: a silo stood up off each plate named, `{ plate, r, height,
 * segments }`, its foot sunk to `foot` of its plate's height and its top a
 * five-sided black crown with a crimson tip. A silo is carapace stood on
 * end: `segments` lathed shells, each `shrink` of the one below in radius
 * and `shorten` in height, with a lip at its foot that overhangs the
 * shoulder under it — the plate-over-plate line of an abdomen — and each
 * turned half a facet on the one below, so on an odd count the facet edges
 * zig-zag up the silo. One colour a silo, the opposite of its plate's, so
 * the rank alternates along the body rather than striping up each tower.
 *
 * Livery is points (docs/style-neon-noir.md): each segment carries one
 * crimson bud at `eye.bearing`, seated on its wall, so every silo shows an
 * eye-line on the one face and the lines differ in length. Each carries a
 * spine at `spine.bearing`, raked up, lengths alternating — one rank on
 * every silo, never mirrored.
 */
export function siloRank(root, { red, violet, black, light }, opts) {
  const { z, plates, silos: list, shrink = 0.9, shorten = 0.86, foot = 0.78 } = opts;
  const { eye = { bearing: 1.4, r: 1.3 }, spine = { bearing: 4.36, lengths: [10, 14] } } = opts;
  const { cut: rule = METRE } = opts;
  noCount('siloRank', opts, 'round');
  list.forEach((s, n) => {
    const p = plates[s.plate];
    const [cx, cz] = [p.x + (s.dx ?? 2), z + (s.dz ?? -3)];
    const y0 = p.s[1] * foot;
    const crownH = s.r * Math.pow(shrink, s.segments) * 1.7;
    const h0 = ((s.height - y0 - crownH) * (1 - shorten)) / (1 - Math.pow(shorten, s.segments));
    const skin = s.plate % 2 ? violet : red;
    let [y, R] = [y0, s.r];
    for (let k = 0; k < s.segments; k++) {
      const H = h0 * Math.pow(shorten, k);
      const profile = [
        [R * 1.08, 0],
        [R * 1.08, H * 0.08],
        [R, H * 0.4],
        [R * 0.9, H * 1.02],
      ].map(([r, h]) => new THREE.Vector2(r, h));
      const seg = `silo_${n}_seg_${k}`;
      // r169's lathe leaves its interior normals unnormalised, the sum of two
      // segment normals; the exporter would fix them silently, once a part.
      const round = rule.lathe(profile);
      const shell = new THREE.LatheGeometry(profile, round, (k * Math.PI) / round);
      shell.normalizeNormals();
      add(root, seg, shell, skin, [cx, y, cz]);
      const e = [cx + R * Math.cos(eye.bearing), y + H * 0.4, cz + R * Math.sin(eye.bearing)];
      const bud = seat(root, seg, e, { stand: eye.r, sink: eye.r / 2 });
      add(root, `silo_${n}_eye_${k}`, new THREE.SphereGeometry(eye.r, ...rule.orb(eye.r)), light, bud.at);
      const len = spine.lengths[k % spine.lengths.length] * (s.r / 13);
      const b = spine.bearing;
      const base = new THREE.Vector3(cx + R * 0.95 * Math.cos(b), y + H * 0.4, cz + R * 0.95 * Math.sin(b));
      const dir = new THREE.Vector3(Math.cos(b) * 0.75, 0.66, Math.sin(b) * 0.75).normalize();
      limbRun(root, `silo_${n}_spine_${k}`, [base.toArray(), base.addScaledVector(dir, len).toArray()], [1.6, 0.15], black);
      y += H;
      R *= shrink;
    }
    const five = section(`silo_${n}_crown`, 5);
    add(root, `silo_${n}_crown`, cyl(0, R * 0.98, crownH, five, (n * Math.PI) / 5), black, [cx, y + crownH / 2, cz]);
    add(root, `silo_${n}_tip`, new THREE.SphereGeometry(1.4, ...rule.orb(1.4)), light, [cx, y + crownH - 0.4, cz]);
  });
}

/**
 * The head: the crusher, a carapace dome at `at` scaled `scale`, with the
 * maw cut into the shoulder that faces the hopper (`crusherMaw`: `hole`
 * names the cells, `recess` the floor's depth, both in the dome's own
 * frame), black teeth on the lip `teeth.lip` names, and a black ridge at its aft
 * edge where the body's last plate meets it. Two mandibles flank the maw,
 * rooted on the shell beside the hole's sides, reaching out along the
 * mouth's axis and hooking in and down toward the belt, each tip stopping
 * on its own side of the mouth, a short way over the floor's edge, so the
 * pair frames the lit floor rather than barring it — port the larger, as
 * the navy's paired limbs are (`jointedLimb`). The rostrum runs on from the brow along
 * the body's axis. `eyes`, `[name, r, θ, φ]` on the shell, are two
 * clusters of points above the maw.
 *
 * Returns `shell(θ, φ, out)`, a point on the dome in the root's frame, and
 * the maw's `lip` and `floor` centres, for the gallery to aim at.
 */
export function refineryHead(root, { red, black, gullet, light }, opts) {
  const { at, scale, hole, recess, teeth, mandibles, rostrum, eyes, cut: rule = METRE } = opts;
  const { ridge = { at: -0.8, size: [0.2, 1.08, 0.93] } } = opts;
  noCount('refineryHead', opts, 'round', 'down');
  // The cowl's two counts are the rule's for the dome as pressed (#919; the
  // file's fifteen by six), and `hole` names its cells on that grid.
  const [round, down] = rule.orb(1, { scale }, { thetaLength: Math.PI / 2 });
  const mouth = crusherMaw({
    cowl: { r: 1, facets: [round, down], phi: Math.PI * 2, theta: Math.PI / 2, at, rot: [0, 0, 0], scale },
    hole,
    recess,
    teeth,
  });
  add(root, 'crusher_cowl', mouth.cowl.geo, red, at, [0, 0, 0], scale);
  add(root, 'crusher_maw', mouth.maw.geo, gullet, at, [0, 0, 0], scale);
  add(root, 'crusher_maw_throat', mouth.throat.geo, red, at, [0, 0, 0], scale);
  const ridgeS = [ridge.size[0] * scale[0], ridge.size[1] * scale[1], ridge.size[2] * scale[2]];
  add(root, 'crusher_ridge', dome(rule, ridgeS), black, [at[0] + ridge.at * scale[0], 0, at[2]], [0, 0, 0], ridgeS);
  mawTeeth(root, black, {
    r: teeth.r,
    length: teeth.length,
    facets: 5,
    teeth: mouth.teeth.map((t, n) => ({ n, ...t })),
  });

  const dPhi = (Math.PI * 2) / round;
  const dTheta = Math.PI / 2 / down;
  const shell = (theta, phi, out = 1) =>
    new THREE.Vector3(
      at[0] - Math.cos(phi) * Math.sin(theta) * out * scale[0],
      Math.cos(theta) * out * scale[1],
      at[2] + Math.sin(phi) * Math.sin(theta) * out * scale[2]
    );
  const [r0, r1] = hole.rings;
  const [q0, q1] = hole.quads;
  const mid = [((r0 + r1) / 2) * dTheta, ((q0 + q1) / 2) * dPhi];
  const lip = shell(r1 * dTheta, mid[1]);
  const floor = shell(...mid, 1 - recess);
  const centre = shell(...mid);
  const axis = shell(...mid, 1.3).sub(centre).normalize();

  mandibles.forEach(({ name, side, k }) => {
    const phi = side ? q1 * dPhi + 0.05 : q0 * dPhi - 0.05;
    const base = shell(mid[0], phi, 0.97);
    const across = centre.clone().sub(base).normalize();
    // Out along the mouth's axis, then in and down toward the belt, the tip
    // stopping short of the maw's middle so the two frame it rather than
    // bar it.
    const elbow = base.clone().addScaledVector(axis, 13 * k).addScaledVector(across, -3 * k);
    const tip = centre
      .clone()
      .addScaledVector(axis, 8)
      .addScaledVector(across, -base.distanceTo(centre) * 0.7)
      .add(new THREE.Vector3(0, -5, 0));
    limbRun(root, name, [base.toArray(), elbow.toArray(), tip.toArray()], [4.4 * k, 3 * k, 0.3], black);
  });
  limbRun(root, 'rostrum', [shell(...rostrum.from).toArray(), rostrum.tip], [rostrum.r, 0.3], black);
  for (const [name, r, theta, phi] of eyes) {
    const bud = seat(root, 'crusher_cowl', shell(theta, phi, 1.02).toArray(), { stand: r, sink: r / 2 });
    add(root, name, new THREE.SphereGeometry(r, ...rule.orb(r)), light, bud.at);
  }
  return { shell, lip, floor };
}

/**
 * The exhaust stacks: five-sided flues pinched at four fifths of their
 * height and flared at the throat, each with a hot throat lit inside the
 * flare, facing up. `[x, z, h, r]` each, standing from the seabed through
 * whatever carapace is over their foot.
 */
export function refineryStacks(root, { steel, glow }, { stacks }) {
  stacks.forEach(([x, z, h, r], k) => {
    const profile = [
      [r, 0],
      [r * 0.62, h * 0.8],
      [r * 0.95, h],
    ].map(([a, b]) => new THREE.Vector2(a, b));
    const five = section(`exhaust_stack_${k}`, 5);
    const flue = new THREE.LatheGeometry(profile, five, k * 0.4);
    flue.normalizeNormals();
    add(root, `exhaust_stack_${k}`, flue, steel, [x, 0, z]);
    add(root, `exhaust_tip_${k}`, cyl(r * 0.9, r * 0.9, 0.8, five, k * 0.4), glow, [x, h - 0.5, z]);
  });
}

/**
 * The raised hopper: the funnel `intakeMaw` cuts, with its mouth's lit
 * floor sunk inside the rim, standing on three jointed legs over the
 * gallery's tail, and a chute from its foot down onto the belt. Its five
 * teeth lean in over the mouth, as a mouth's do (`intakeTeeth` with a
 * negative lean). `legs` are bearings; `chute` is `[r, bottom]`.
 */
export function refineryHopper(root, { violet, gullet, black, steel }, opts) {
  const { at: [x, z], top, bottom, radii, mouth, teeth, legs, chute, cut: rule = METRE } = opts;
  noCount('refineryHopper', opts, 'facets');
  intakeMaw(root, { hopper: violet, throat: violet, mouth: gullet }, {
    hopper: { radii, h: top - bottom, at: [x, (top + bottom) / 2, z] },
    mouth,
    cut: rule,
  });
  intakeTeeth(root, black, { ...teeth, facets: 5, at: [x, 0, z], y: top + teeth.lift });
  add(root, 'intake_chute', cyl(chute[0], chute[0] * 0.8, bottom - chute[1], section('intake_chute', 5)), steel, [x, (bottom + chute[1]) / 2, z]);
  legs.forEach((a, k) => {
    const at = (r, y) => [x + r * Math.cos(a), y, z + r * Math.sin(a)];
    limbRun(root, `hopper_leg_${k}`, [at(radii[1] + 4, bottom + 4), at(radii[0] + 6, top - 4), at(radii[0] + 12, FOOT)], [2, 1.6, CLAW], black);
  });
}

/**
 * The feed gallery: the belt from `from` (its tail, under the hopper) to
 * `to` (inside the maw), a steel bed, a black belt and red walls, under a
 * rank of black arched ribs every `ribs.pitch` — a spine's vertebrae, open
 * on top so the nodules show — with a crimson point on alternate crowns
 * (none under the hopper, where the chart cannot see one). It walks on
 * jointed legs, a pair at every `legs.every`th rib where the bed stands
 * high enough to want them — less any `legs.skip` names, `p7` for a leg
 * whose reach lands on the body — the port leg the shorter and set a rib-width
 * aft of the starboard, never mirrored. The nodules ride the belt, `[gap,
 * r, skin]` midway between rib `gap` and the next, and the lures hang over
 * it (below).
 */
export function feedGallery(root, mats, opts) {
  const { steel, black, red, light, skins } = mats;
  const { from, to, width = 6.5, ribs, legs, nodules, lures = [], clear, cut: rule = METRE } = opts;
  const { lamp: lampMat = light } = mats;
  const S = new THREE.Vector3(...from);
  const D = new THREE.Vector3(...to).sub(S);
  const L = D.length();
  const X = D.clone().normalize();
  const Z = X.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
  const Y = Z.clone().cross(X).normalize();
  const frame = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(S);
  const gallery = new THREE.Group();
  gallery.name = 'conveyor';
  gallery.applyMatrix4(frame);
  root.add(gallery);
  const W = width;
  add(gallery, 'conveyor_bed', box(L, 2.4, 2 * W), steel, [L / 2, -1.2, 0]);
  add(gallery, 'conveyor_belt', box(L, 0.5, 2 * W - 2.4), black, [L / 2, 0.25, 0]);
  add(gallery, 'conveyor_rail_s', box(L, 3.2, 1.2), red, [L / 2, 1.6, W - 0.6]);
  add(gallery, 'conveyor_rail_p', box(L, 3.2, 1.2), red, [L / 2, 1.6, -(W - 0.6)]);
  const world = (p) => new THREE.Vector3(...p).applyMatrix4(frame);
  let k = 0;
  for (let x = ribs.first; x < L - ribs.last; x += ribs.pitch, k++) {
    const [radial, tubular] = torusOf(rule, `conveyor_rib_${k}`, W + 0.4, ribs.tube, 5, {}, Math.PI);
    const arch = new THREE.TorusGeometry(W + 0.4, ribs.tube, radial, tubular, Math.PI);
    arch.rotateY(Math.PI / 2);
    add(gallery, `conveyor_rib_${k}`, arch, black, [x, 0, 0]);
    const crown = world([x, W + 0.4, 0]);
    if (k % 2 === 0 && Math.hypot(crown.x - clear[0], crown.z - clear[1]) > clear[2])
      add(gallery, `conveyor_light_${k}`, new THREE.SphereGeometry(1.2, ...rule.orb(1.2)), light, [x, W + 0.4 + ribs.tube * 0.5, 0]);
    if (k % legs.every !== legs.every - 1 || world([x, -2.4, 0]).y < legs.minHip) continue;
    for (const [side, sgn, s, dx] of [
      ['s', 1, 1, 1.5],
      ['p', -1, 0.86, -1.5],
    ]) {
      if (legs.skip?.includes(`${side}${k}`)) continue;
      const hip = world([x + dx, -2.4, sgn * W]);
      const out = Z.clone().multiplyScalar(sgn);
      const knee = hip.clone().addScaledVector(out, legs.reach[0] * s).add(new THREE.Vector3(0, legs.rise * s, 0));
      const foot = hip.clone().addScaledVector(out, legs.reach[1] * s).setY(FOOT);
      limbRun(root, `conveyor_leg_${side}${k}`, [hip.toArray(), knee.toArray(), foot.toArray()], [2, 1.5, CLAW], black);
    }
  }
  // A nodule rides midway between two ribs, `gap` the rib before it, its
  // lowest point on the belt whichever way it tumbles.
  nodules.forEach(([gap, r, skin], n) =>
    add(gallery, `nodule_${n}`, new THREE.DodecahedronGeometry(r, 0), skins[skin], [
      ribs.first + (gap + 0.5) * ribs.pitch,
      0.5 + r,
      (n % 2 ? 1 : -1) * 1.4,
    ], [n * 0.7, n * 1.3, n * 0.4])
  );
  // The lures: the Refinery's floodlights, grown — a black stalk off one
  // rail, `{ gap, side, h, r }`, rising clear of the ribs and hooking in
  // so its hot lamp hangs over the belt's axis, midway between two ribs:
  // an angler's lure, the oldest light in the deep, over the working
  // surface it lights. A lamp is a point on a stalk, never a panel
  // (docs/style-neon-noir.md, rule 1), and it faces up, where the chart
  // reads it.
  lures.forEach(({ gap, side, h, r }, k) => {
    const x = ribs.first + (gap + 0.5) * ribs.pitch;
    const z = side === 's' ? W - 0.6 : -(W - 0.6);
    const hip = [x, 3.2, z];
    const bend = [x - 2, h * 0.75, z * 1.6];
    const end = [x, h, 0];
    limbRun(gallery, `lure_stalk_${k}`, [hip, bend, end], [1.2, 0.9, 0.6], black);
    add(gallery, `lure_lamp_${k}`, new THREE.SphereGeometry(r, ...rule.orb(r)), lampMat, [x, h + r * 0.6, 0]);
  });
  return gallery;
}

/**
 * The anchor legs: one a side off each plate, `{ plate, side, dx, k }` —
 * rooted on the plate's flank at `dx` along it, knee up and out, claw on
 * the seabed. The port legs are the shorter and set aft of the starboard
 * ones, so no pair mirrors across the body's axis.
 */
export function anchorLegs(root, black, { z, plates, legs, e = 0.34 }) {
  legs.forEach(({ plate, side, dx, k }) => {
    const p = plates[plate];
    const sgn = side === 's' ? 1 : -1;
    const a = sgn * (Math.PI / 2 - dx / p.s[2]);
    const hip = new THREE.Vector3(...onDome([p.x, z], p.s, a, e, 0.97));
    const knee = hip.clone().add(new THREE.Vector3(dx * 0.4, 10 * k, sgn * 12 * k));
    const foot = hip.clone().add(new THREE.Vector3(dx * 0.7 + 3, 0, sgn * 24 * k)).setY(FOOT);
    limbRun(root, `anchor_leg_${side}${plate}`, [hip.toArray(), knee.toArray(), foot.toArray()], [2.6 * k, 2 * k, CLAW], black);
  });
}

/**
 * The ridge lights: rows of points along the ridges, `[plate, dz]` each,
 * dropped onto the ridge's top at that station across the body.
 */
export function ridgeLights(root, light, { z, plates, lights, r = 1.2, ridge = -0.78, cut: rule = METRE }) {
  lights.forEach(([i, dz], k) => {
    const p = plates[i];
    const bud = seat(root, `tergite_ridge_${i}`, [p.x + ridge * p.s[0], 60, z + dz], { stand: r, sink: r / 2, drop: true });
    add(root, `ridge_light_${k}`, new THREE.SphereGeometry(r, ...rule.orb(r)), light, bud.at);
  });
}

/**
 * The telson: blades fanned off the tail from `at`, `[x, z]`, `[bearing,
 * length, skin]` each, flattened to `flat` of their width and lying on the
 * seabed.
 */
export function telsonBlades(root, skins, { at: [x, z], blades, r = 7, flat = 0.35 }) {
  blades.forEach(([a, len, skin], k) => {
    // Drawn round, its underside tangent to the seabed from root to tip,
    // then flattened onto it: a plate lying on the ground, not over it.
    const base = [x, r, z + 4 * a];
    const tip = [x - len * Math.cos(a), 0.4, z + 4 * a + len * Math.sin(a) * 1.2];
    const blade = limbRun(root, `telson_${k}`, [base, tip], [r, 0.4], skins[skin]);
    blade.geometry.scale(1, flat, 1);
    blade.geometry.computeVertexNormals();
  });
}

/**
 * A tail fan on a hull: `${name}_k` blades fanned aft from one point `at`,
 * `[x, y]` on the keel line, each `{ bearing, length, r, skin }` — its
 * bearing in plan off dead astern, to starboard when positive; its length
 * root to point; `r` its half-width where it is widest, `belly` of the way
 * along; and its own skin. A blade is one buffer (`limbRun`), a five-sided
 * run from a root `neck` of `r` wide through the belly to a point, pressed
 * to `flat` of its height about `y`, so it is a leaf in plan and a thin
 * plate from the side: chitin with an edge, where `telsonFan`'s blades
 * were boxes. The Corvette's (#2026): the silhouette law asks for curved
 * shell, never a box (docs/factions.md), and a fan drawn in plan is what
 * the chart reads of a tail. `telsonBlades` above is the Refinery's, laid
 * on the seabed.
 */
export function tailFan(root, { name = 'telson', at: [x, y], blades, flat = 0.3, belly = 0.4, neck = 0.4 }) {
  blades.forEach(({ bearing, length, r, skin }, k) => {
    const along = (t) => [x - length * t * Math.cos(bearing), y, length * t * Math.sin(bearing)];
    const blade = limbRun(root, `${name}_${k}`, [along(0), along(belly), along(1)], [neck * r, r, 0.05], skin);
    blade.geometry.translate(0, -y, 0).scale(1, flat, 1).translate(0, y, 0);
    blade.geometry.computeVertexNormals();
  });
}

/* --------------------------------------------------------------------------
 * Panels (#919): the divisions the panel pass grows on a model whose median
 * part from above lies outside its band (facets.mjs `panelsOf`; Block 2c,
 * "Panels"). The measure counts unlit parts by their plan, so what moves a
 * median is a division that shows — "a seam that reads in value or relief
 * or a fitting that stands proud" — and the Listening's is the spine: the
 * small half of its law, "spiked, insectoid, many-limbed", against the wide
 * half, "segmented", that every plate and seam already carries. Nothing here
 * is a coplanar split of one finish, which the chart cannot see, and nothing
 * is a lamp. Every spine the pass grows is seated on the shell it grows
 * from (`shellSpines` `on`, kit.mjs `seat`), so a script hands over a
 * station near the skin and the skin settles the rest, and every one is a
 * five-sided cone but the Submersible's, whose spikes kept the four the file
 * cut (`section`) until #2027 redrew the hull five-sided. The seven models
 * outside their bands took ranks and rings
 * and nothing else — regimented rules, a station left ungrown wherever a
 * lamp, a rib, a dock, a tank, a spike, the hopper or a plate stands in
 * its way, the navy's own idiom (`crown_spine_4` was never grown) — and each script's
 * header says where and why.
 * ------------------------------------------------------------------------ */

/**
 * A regimented ring of spines round a shell: `stations` of 2π/`stations`
 * from `phase`, some never grown (`holes`), each its own length
 * (`lengths[i]`, one an entry a station, a hole's unused), all of one `r`,
 * each leaning `tilt` out of vertical along its own bearing (`leaning`) with
 * its base `rho` out from `about` and `y` up in the file's frame, and seated
 * on the parts `on` names (`shellSpines` `on`). The Bastion's crown spines'
 * rule — seven stations of 2π/7 from 0.5 rad, the fifth never grown — made
 * a builder, for the four rings down its tiers, the Cantor's fifth ring at
 * the foot of its dome and the Foundry's rings round its stern spike and
 * its outrigger's spike. Named `<name>_<first + i>` by station, so a hole
 * leaves a gap in the numbering as `crown_spine_4` does; `skin` is one
 * material or one a station, as the Cantor's fall by no rule.
 */
export function spineRing(root, skin, opts) {
  const { name, first = 0, frame = laid, on, facets = 5, stations, phase = 0 } = opts;
  const { about = [0, 0], rho, y, tilt, r, lengths, holes = [] } = opts;
  if (lengths.length !== stations)
    throw new Error(`${name}: ${lengths.length} lengths for ${stations} stations — one a station`);
  const skins = Array.isArray(skin) ? skin : [skin];
  const spines = [];
  for (let i = 0; i < stations; i++) {
    if (holes.includes(i)) continue;
    const b = phase + (TAU * i) / stations;
    const length = lengths[i];
    // The base sits on the shell; `leaning` places the cone by its centre,
    // half a length up its own axis from there.
    const [t, e] = leaning(b, rho + (length / 2) * Math.sin(tilt), y + (length / 2) * Math.cos(tilt), tilt);
    t[0] += about[0];
    t[2] += about[1];
    spines.push({ n: first + i, skin: skins[i % skins.length], r, length, ...frame(t, e) });
  }
  shellSpines(root, { name, facets, on, spines });
}

/**
 * A rank of spines each by its own station — `[n, skin, r, length, base,
 * dir]` each: a cone whose base is at `base` in the file's frame pointing
 * along `dir`, placed by the minimal rotation from +Y (`aimedSpikes`
 * found the Cruiser's export's thirteen so) and seated on the parts `on` names
 * (`shellSpines` `on`). The pass's ranks on the hulls: the Submersible's
 * shoulder and tail spikes (its crest rank and its rostrum's barb since
 * #2027 redrew it), the Dredge's second rank, claw spines and scoop
 * teeth, the Verger's shoulder spines, the Foundry's second spikes and the
 * Bio-Reactor's three more mound spines. Since #2075 the Cruiser's sixteen
 * dorsal spikes, its nine whiskers and its two after masts are ranks of
 * this builder too.
 */
export function spineRank(root, { name, frame = laid, on, facets = 5, spines: list }) {
  const up = new THREE.Vector3(0, 1, 0);
  const spines = list.map(([n, skin, r, length, base, dir]) => {
    const d = new THREE.Vector3(...dir).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(up, d);
    const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
    const c = new THREE.Vector3(...base).addScaledVector(d, length / 2);
    return { n, skin, r, length, ...frame(c.toArray(), [e.x, e.y, e.z]) };
  });
  shellSpines(root, { name, facets, on, spines });
}

export { THREE };

/* --------------------------------------------------------------------------
 * The Bio-Reactor (#788, off #540 Phase 4). The bed and the three intake
 * arms are the kit's (`reactorBed`, `reactorIntakeArm`) and identical on all
 * four navies; what is a navy's is the vessel that stands on the slab and
 * the outflow off it, which is these two builders.
 * ------------------------------------------------------------------------ */

/**
 * The render vessel, Abyssal Directorate: a carapace mound. The navy that
 * grows a turret's base as a shell grows a digester the same way — an orb
 * pressed down onto the slab, a steel collar round its waist, scutes plated
 * up its flank alternating violet and red as the tergites alternate along a
 * hull, a dark seam across its crown and a rank of spines raked off its
 * back.
 *
 * The spines are on one side only, and they are not there to be symmetrical:
 * this navy's ranks repeat on neither side (docs/models-plan.md §3.6), and
 * the spines are what makes the mound read as a back rather than a dome.
 *
 * `mark` is the vessel's one lamp. The ports carry the biolight's *unlit*
 * finish, because the block lights them only while crop is coming in
 * (docs/models-plan.md §3.2 rule 2).
 */
export function reactorVessel(root, { violet, red, black, steel, lampM, unlit }, opts) {
  const { mound, collar, scutes, seam, spines, mark, ports, cut: rule = METRE } = opts;
  add(root, 'reactor_vessel', orb(rule, mound.r), violet, [0, mound.y, 0], [0, 0, 0], mound.r);
  add(
    root,
    'mound_collar',
    torus(collar.r, collar.t, ...rule.torus(collar.r, collar.t)),
    steel,
    [0, collar.y, 0],
    [Math.PI / 2, 0, 0]
  );
  const skins = [violet, red];
  scutes.at.forEach(([a, r, y], i) =>
    add(
      root,
      `base_scute_${i}`,
      orb(rule, scutes.scale, { rot: [0, -a, scutes.pitch] }),
      skins[i % 2],
      polar(a, r, y),
      [0, -a, scutes.pitch],
      scutes.scale
    )
  );
  add(root, 'mound_seam', orb(rule, seam.r), black, seam.at, [0, seam.yaw, 0], seam.r);
  spines.at.forEach(([a, r, y, length], i) =>
    add(root, `mound_spine_${i}`, spike(spines.r, length, section('mound_spine', 5)), black, polar(a, r, y), [
      0,
      -a,
      spines.rake,
    ])
  );
  add(root, 'crown_mark', box(...mark.size), lampM, mark.at, [0, mark.yaw ?? 0, 0]);
  ports.at.forEach(([a, r, y], i) =>
    add(root, `vessel_port_${i}`, orb(rule, ports.scale), unlit, polar(a, r, y), [0, -a, 0], ports.scale)
  );
}

/**
 * The Biomass outflow, Abyssal Directorate: a gullet off the mound on
 * `bearing`, ribbed where it leaves the shell, into a dispatch hopper with
 * its rim and throat — "the Biomass outflow off the vessel to a dispatch
 * hopper", in the vocabulary the Dredge already carries (`hopper` above).
 *
 * The hopper is the Dredge's three parts by name and yawed onto the
 * bearing, which the Dredge's own never has to be — a hull's hopper lies
 * along its keel and this one lies along the gullet that feeds it.
 * Distances are metres out along the bearing, as the kit's
 * `reactorIntakeArm` takes them; the throat is the biolight's unlit finish
 * for the same reason the ports are.
 */
export function reactorOutflow(root, { red, black, steel, unlit }, opts) {
  const { bearing: a, gullet, ribs, hopper: bin, rim, throat, cut: rule = METRE } = opts;
  noCount('outflow_gullet', gullet, 'facets');
  const yaw = [0, -a, 0];
  const gulletGeo = loft(gullet.profile, rule.loft(gullet.profile));
  add(root, 'outflow_gullet', gulletGeo, red, [0, gullet.y, 0], yaw);
  // A torus is born round +Z, so the turn that lays its axis on the bearing
  // is π/2 − a about Y: the ribs ride the gullet rather than stand across it.
  ribs.at.forEach((d, i) =>
    add(root, `gullet_rib_${i}`, torus(ribs.r, ribs.t, ...torusOf(rule, `gullet_rib_${i}`, ribs.r, ribs.t, 5)), steel, polar(a, d, gullet.y), [
      0,
      Math.PI / 2 - a,
      0,
    ])
  );
  add(root, 'outflow_hopper', box(...bin.size), black, polar(a, bin.at, bin.y), yaw);
  add(root, 'hopper_rim', box(...rim.size), steel, polar(a, bin.at, rim.y), yaw);
  add(root, 'hopper_throat', box(...throat.size), unlit, polar(a, bin.at, throat.y), yaw);
}

/* --------------------------------------------------------------------------
 * The Succentor and the Treble (#840): the deep deck and the craft it
 * launches, the Directorate's pair of the carrier wave. What the pair adds
 * is what a carrier needs and no hull before it had — a berth a craft
 * leaves from, cut to the craft that fits it — and the craft's own body,
 * stated once here because two scripts build from it: the Treble is drawn
 * from it, and the Succentor's cradles are cut to it, so the one cannot be
 * re-proportioned without the other moving with it. The craft's antennae
 * and its rostrum are not of the body (#2027): they are the Treble
 * script's own, and no berth is cut to them.
 * ------------------------------------------------------------------------ */

/**
 * The Treble's body: three lapped plates stern first as `lappedShell` takes
 * them, `[its middle, its half-length, its crown's height at the lip, its
 * half-beam there]`, what else that shell is handed (`lapped`), the telson
 * that closes it and the tongue a berth runs out ahead of it — metres, bow
 * at +8 and stern at −8, the 16 m of `hullLengthM`. The craft is PR-4 like
 * the hull that built it and wears the plate its carrier's head and tail
 * wear (#2271), drawn fuller than the navy's, since at 16 m the navy's
 * proportions left a quarter less body than the orbs showed: it comes out
 * at up to 0.85 of its lip's height and 0.64 to 0.8 of its beam, widens nearly evenly
 * and is 0.85 of its crown deep in the belly. `bodyShell` is that shell,
 * built once: the Treble's script draws it and a berth is cut to it.
 *
 * The widest plate is the middle one, and a lapped plate is widest at its
 * lip, so the body's plan is a stubby lozenge widest abaft the middle —
 * "stubby for the Directorate", which is what the hand-drawn outline this
 * retires already said — and a spine-gun off the centreline to port of the
 * fore plate, `gun`, which the plan below counts because its muzzle stands
 * a hand outside the plate's taper. `lugs` is the waist station where a
 * cradle's clasps close: on the middle plate's flank ahead of its lip,
 * where an orb's was at its middle.
 *
 * `tongue` is a cone on the keel, apex at the craft's bow, and no part of
 * the craft: it is the taper a cradle's floor runs out on from the head to
 * the bow (`bodyHalfBeam`, `cradles`). It was the craft's rostrum, drawn
 * to these numbers until #2027 gave the Treble two antennae, whose points
 * are the bow now, and a needle of a rostrum between them. The owner's
 * call (#2027) left the berths as cut, so the cone keeps its numbers under
 * the name of what it still shapes, and the Succentor's file did not move.
 * The needle and the antennae are in `hulls/treble.mjs`; a seated craft's
 * antennae stand, at their ends, out past the tongue's edges, inside the
 * launch mandibles.
 */
export const trebleBody = {
  segments: [
    [-3.55, 2.05, 2.1, 2.85, { tuck: 0.7 }],
    [0.05, 2.25, 2.6, 3.5, { tuck: 0.64 }],
    [3.75, 2.15, 2.2, 3.05, { nose: 0.4, tuck: 0.8 }],
  ],
  lapped: { belly: 0.85, low: 0.85, tuck: 0.74, early: 1.2 },
  tongue: { tip: 8, r: 1.3, length: 5 },
  telson: { tip: -8, r: 1.1, length: 3 },
  gun: { x: 3.9, z: -0.8, r: [0.3, 0.22], length: 4.4 },
  lugs: { x: -1.7, z: 3.05, size: [1.4, 0.8, 0.7] },
};

/** A lapped body's shell, built once a body: what its script draws and what a berth is cut to. */
const BODY_SHELLS = new WeakMap();
export function bodyShell(body, rule = cut()) {
  if (!body.lapped) throw new Error('bodyShell: the body is not in lapped plates');
  if (!BODY_SHELLS.has(body))
    BODY_SHELLS.set(body, lappedShell({ segments: body.segments, cut: rule, ...body.lapped }));
  return BODY_SHELLS.get(body);
}

/**
 * A body's half-beam at station `x` in plan: the widest of its plates, its
 * ridges, its tongue and telson cones and its gun there, or 0 where
 * nothing is. The plates are taken at their full scale — a low-facet orb
 * reaches a little less, so the figure errs outboard, which is the side a
 * berth cut to it should err on. Port and starboard are one figure: the
 * gun is to port and counts on both sides, because a cradle is cut to the
 * craft whichever way round it is laid in.
 */
export function bodyHalfBeam(body, x) {
  const { segments, ridge, tongue: ro, telson: te, gun } = body;
  const cap = (u, s) => (Math.abs(u) < 1 ? s * Math.sqrt(1 - u * u) : 0);
  let h = 0;
  // A lapped body is as wide as its shell is cut, drawn corners included.
  if (body.lapped) h = bodyShell(body).half(x);
  else
    for (const [cx, sx, , sz] of segments) {
      h = Math.max(h, cap((x - cx) / sx, sz));
      if (ridge) {
        const u = (x - cx - ridge.at * sx) / (ridge.size[0] * sx);
        h = Math.max(h, cap(u, ridge.size[2] * sz));
      }
    }
  if (ro && x >= ro.tip - ro.length && x <= ro.tip)
    h = Math.max(h, (ro.r * (ro.tip - x)) / ro.length);
  if (te && x >= te.tip && x <= te.tip + te.length)
    h = Math.max(h, te.r * (1 - (x - te.tip) / te.length));
  if (gun && Math.abs(x - gun.x) <= gun.length / 2) h = Math.max(h, Math.abs(gun.z) + gun.r[0]);
  return h;
}

/**
 * A body's envelope in plan, grown `grow` metres outboard all round:
 * returns the half-beam at a station as a function of `x`. The plan is
 * swept by a disc of `grow + smooth` — a true offset, which rounds the
 * transom's corners and carries the bow point forward — and then drawn in
 * by `smooth`, which closes every notch narrower than about twice
 * `smooth`: the step where the telson leaves the last plate, the flare of
 * each ridge past its plate. A berth is cut to the craft's envelope, not
 * to its notches; at `smooth` 0 it is the plain offset.
 */
export function bodyEnvelope(body, grow = 0, smooth = 0) {
  const bow = body.tongue.tip;
  const stern = body.telson.tip;
  const g = grow + smooth;
  const fine = 0.1;
  const raw = [];
  for (let x = stern; x <= bow + 1e-9; x += fine) raw.push([x, bodyHalfBeam(body, x)]);
  return (x) => {
    let h = -Infinity;
    for (const [xp, hp] of raw) {
      const d = Math.abs(x - xp);
      if (d <= g) h = Math.max(h, hp + Math.sqrt(g * g - d * d));
    }
    return Math.max(h - smooth, 0);
  };
}

/**
 * A body's plan as a closed `[x, z]` polygon for the kit's `plan`, off
 * `bodyEnvelope` at `grow` and `smooth`: the transom `grow` astern of the
 * telson's base ring, the starboard side forward at `step`, the bow point
 * `grow` ahead of the tongue's, and the port side aft. `to` cuts it
 * square at a station short of the bow — the cradle's coaming stops at its
 * mouth — and `side` returns one side only, stern first, for a builder
 * stitching two contours into one outline.
 */
export function bodyPlan(body, grow = 0, { step = 1, to, side, smooth = 0 } = {}) {
  const bow = body.tongue.tip + grow;
  const stern = body.telson.tip - grow;
  const end = to ?? bow;
  const hb = bodyEnvelope(body, grow, smooth);
  const starboard = [];
  for (let x = stern; x < end - 1e-6; x += step) starboard.push([+x.toFixed(4), hb(x)]);
  starboard.push([end, to === undefined ? 0 : hb(end)]);
  if (side === 's') return starboard;
  if (side === 'p') return starboard.map(([x, z]) => [x, -z]);
  // Bow to stern down the starboard side, then stern to bow up the port.
  const port = starboard.filter(([, z]) => z > 1e-6).map(([x, z]) => [x, -z]);
  return [...[...starboard].reverse(), ...port];
}

/**
 * The craft's spine-gun: the Chorister's barrel at a craft's scale, and the
 * one part of `spineGun` a craft cannot take — its mount, which is 2.03 m of
 * block on a 50 m hull and would be over a quarter of a Treble's 7.5 m
 * beam. So the mount's size and seat are given, and the names are the
 * Chorister's.
 */
export function craftGun(root, { steel, black }, { x, y, z, r, length, mount, cut: rule = METRE }) {
  const [breech, muzzle] = r;
  const barrel = cyl(muzzle, breech, length, rule.cyl(muzzle, breech, length));
  add(root, 'spine_gun', barrel, steel, [x, y, z], [0, 0, -Math.PI / 2]);
  add(root, 'spine_gun_mount', box(...mount.size), black, mount.at);
}

/**
 * The clasp lugs: two steel blocks at a craft's waist, `x`, standing
 * `size[2]` out of the flank at half-beam `z`, on the hull axis — where a
 * cradle's clasps close on a craft that is aboard. Machinery and unlit, so
 * a matched pair, as `limbs` is.
 */
export function claspLugs(root, steel, { x, y = 0, z, size }) {
  bothSides((side, sgn) =>
    add(root, `clasp_lug_${side}`, box(...size), steel, [x, y, sgn * (z + size[2] / 2 - 0.3)])
  );
}

/** Is `[x, z]` inside the closed polygon `poly`? Even-odd, for sampling a footprint. */
function inside([x, z], poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}

/**
 * The cradles: berths on a carapace's back, each cut to `craft` — the
 * body a flight is built from (`trebleBody`) — and built empty, because a
 * craft aboard is not an entity and a craft in the water is drawn as its
 * own (docs/systems-combat.md §15): modelled in, it would be drawn twice
 * whenever the flight is out. The berth says what fits it instead.
 *
 * `cradles` is `[{ side, x, z }]`, `z` unsigned and the side signing it
 * (port −z, #642), each laid with the craft's bow `cant` radians outboard
 * of dead ahead on its own side, so that a rank reads as ribs swept
 * forward; a mirrored pair across the keel is refused. Each is a frame of
 * its own, `cradle_${side}${i}`, and the frame is the **seat**: its origin
 * is where the craft's own origin goes when it is aboard — the centre of
 * its length, on its hull axis — its +X the craft's bow and its +Y the
 * deck's normal, so a craft's GLB placed at the node's transform sits in
 * the berth (the floor is `seat` under the origin, the craft's belly and a
 * hand of water). No runtime reads that today; it is what a renderer that
 * one day draws the deck's count would read, and it costs nothing.
 *
 * Seated on the shell, which is a dome and not a deck: the berth's plane is
 * the least-squares fit of `crown(x, z)` over its footprint, lifted until
 * no sample of the shell stands within `margin` of the floor's top, so the
 * shell never shows through the floor from above — the rack's lesson
 * (`chargeRack`, #785). The floor and the coaming then run down into the
 * shell past the deepest point of the footprint by `bury`, so the conn
 * view's 55° sees a wall and never a gap. A berth that overhangs the shell
 * anywhere is refused.
 *
 * In the frame, seven parts: three, and two pairs. A `_floor`, the body's
 * plan grown `clearance` all round and closed over its notches by `smooth`
 * (`bodyPlan`, `bodyEnvelope`), in `black` — the dark the chart sees,
 * shaped like the craft that is not in it, and running out ahead of the
 * mouth as a tongue to the craft's bow (`craft.tongue`). A `_coaming`, a
 * steel U of `coaming.w` round the floor from the mouth aft, standing
 * `coaming.proud` above it and open at the mouth, `mouth` metres forward
 * of the craft's origin — the Slipway's slip, open at the end a hull
 * leaves by. A `_sill` lying on the floor across the mouth in `lamp`, the
 * Slipway's lit launch sill and the berth's one resting light. Two
 * `_mandible_k`, steel cones at the ends of the U's arms laid forward and
 * yawed `mandibles.yaw` outboard, the Slipway's launch mandibles at a
 * berth's scale. Two `_clasp_k`, black spikes standing on the coaming at
 * the craft's waist (`craft.lugs.x`), leaned `clasps.lean` outboard: open,
 * with nothing aboard to close on — the Slipway's gantry claws.
 *
 * The launch itself — the deck opening, the craft clearing it, +35 for
 * the spike — is a transient and is not modelled (docs/models-plan.md
 * §3.2, rule 3); the sill is lit at every posture and is what the chart
 * counts. Returns each berth's seat, `[{ name, at, rot, lift, gap }]`.
 */
export function cradles(root, { black, steel, lamp: lampMat }, opts) {
  const {
    crown,
    craft,
    cradles: list,
    cant = 0.5,
    clearance = 0.6,
    seat: seatGap = 0.1,
    margin = 0.25,
    bury = 1,
    step = 1,
    smooth = 1.2,
    mouth = 4.5,
    coaming = { w: 1.3, proud: 1.3 },
    sill = { d: 0.7, h: 0.3 },
    mandibles = { r: 0.7, length: 4.5, yaw: 0.3 },
    clasps = { r: 0.5, length: 4, lean: 0.75, sink: 0.4 },
    cut: rule = METRE,
  } = opts;
  // The craft's belly: the lowest of its plates and ridges under its axis.
  // A lapped plate's belly is a share of its crown's height (`LAPPED.belly`).
  const { ridge } = craft;
  const deep = craft.lapped ? { ...LAPPED, ...craft.lapped }.belly : 1;
  const belly = Math.max(
    ...craft.segments.map(([, , sy]) => deep * sy),
    ...(ridge ? craft.segments.map(([, , sy]) => ridge.size[1] * sy - ridge.lift) : [])
  );
  const seat = belly + seatGap;
  const floorPlan = bodyPlan(craft, clearance, { step, smooth });
  const outer = bodyPlan(craft, clearance + coaming.w, { step, smooth, to: mouth, side: 's' });
  const inner = bodyPlan(craft, clearance, { step, smooth, to: mouth, side: 's' });
  // The U: the outer contour from the mouth aft round the transom and
  // forward to the mouth on the other side, then the inner the other way.
  const flip = (pts) => pts.map(([x, z]) => [x, -z]);
  const U = [
    ...[...outer].reverse(),
    ...flip(outer),
    ...[...flip(inner)].reverse(),
    ...inner,
  ];
  const footprint = [...floorPlan];
  const hbAt = (x, grow) => bodyEnvelope(craft, grow, smooth)(x);
  // Samples of the footprint in the craft's own frame: every vertex of the
  // floor and of the U, and a metre grid inside the U's outer contour.
  const outerAll = bodyPlan(craft, clearance + coaming.w, { step, smooth });
  const samples = [...floorPlan, ...U];
  const xs = outerAll.map(([x]) => x);
  const zs = outerAll.map(([, z]) => z);
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1)
    for (let z = Math.min(...zs); z <= Math.max(...zs); z += 1)
      if (inside([x, z], outerAll)) samples.push([x, z]);

  const count = { p: 0, s: 0 };
  const placed = list.map(({ side, x: xc, z }) => {
    if (side !== 'p' && side !== 's')
      throw new Error(
        `cradle_${side}: side is '${side}' — 'p' (port, -z) or 's' (starboard, +z)`
      );
    const i = count[side]++;
    const sgn = side === 'p' ? -1 : 1;
    const zc = sgn * z;
    const name = `cradle_${side}${i}`;
    const a = sgn * cant;
    const d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const across = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const world = ([u, w]) => [xc + u * d.x + w * across.x, zc + u * d.z + w * across.z];
    // Fit the deck's plane over the footprint, as the shell has it.
    const pts = samples.map((s) => {
      const [wx, wz] = world(s);
      const y = crown(wx, wz);
      if (!Number.isFinite(y))
        throw new Error(
          `${name}: no shell under the berth at x = ${wx.toFixed(1)}, z = ${wz.toFixed(1)}`
        );
      return [wx, wz, y];
    });
    const n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n;
    const mz = pts.reduce((s, p) => s + p[1], 0) / n;
    const my = pts.reduce((s, p) => s + p[2], 0) / n;
    let sxx = 0;
    let sxz = 0;
    let szz = 0;
    let sxy = 0;
    let szy = 0;
    for (const [px, pz, py] of pts) {
      const dx = px - mx;
      const dz = pz - mz;
      const dy = py - my;
      sxx += dx * dx;
      sxz += dx * dz;
      szz += dz * dz;
      sxy += dx * dy;
      szy += dz * dy;
    }
    const det = sxx * szz - sxz * sxz;
    const gx = (sxy * szz - szy * sxz) / det;
    const gz = (szy * sxx - sxy * sxz) / det;
    const plane = (px, pz) => my + gx * (px - mx) + gz * (pz - mz);
    const rise = Math.max(...pts.map(([px, pz, py]) => py - plane(px, pz)));
    const lift = rise + margin;
    const gap = Math.max(...pts.map(([px, pz, py]) => plane(px, pz) + lift - py));
    // The seat's frame: +Y the plane's normal, +X the craft's bow laid on
    // the plane, +Z their cross — starboard of the craft, as the kit's is.
    const up = new THREE.Vector3(-gx, 1, -gz).normalize();
    const bowAxis = d.clone().sub(up.clone().multiplyScalar(d.dot(up))).normalize();
    const beamAxis = new THREE.Vector3().crossVectors(bowAxis, up);
    const e = new THREE.Euler().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(bowAxis, up, beamAxis),
      'XYZ'
    );
    const floorTop = [xc, plane(xc, zc) + lift, zc];
    const at = [floorTop[0] + up.x * seat, floorTop[1] + up.y * seat, floorTop[2] + up.z * seat];
    return { name, side, at, rot: [e.x, e.y, e.z], lift, gap, zc, xc };
  });
  refuseMirror('cradle', placed.map(({ name, xc, zc }) => [name, xc, 0, zc]), 2);

  const floorT = (gap) => gap + bury;
  placed.forEach(({ name, at, rot, gap }) => {
    const frame = group(root, name, { at, rot });
    const T = floorT(gap);
    add(frame, `${name}_floor`, plan(footprint, T), black, [0, -seat - T / 2, 0]);
    const Tc = T + coaming.proud;
    add(frame, `${name}_coaming`, plan(U, Tc), steel, [0, -seat + coaming.proud - Tc / 2, 0]);
    const width = 2 * hbAt(mouth, clearance);
    add(frame, `${name}_sill`, box(sill.d, sill.h, width), lampMat, [
      mouth - sill.d / 2,
      -seat + sill.h / 2 - 0.05,
      0,
    ]);
    // The mandibles: a cone's apex is +Y, rolled onto +X by −π/2 about Z
    // (`rostrum`), then yawed outboard — −yaw about Y turns +X toward +Z.
    const armZ = hbAt(mouth, clearance + coaming.w / 2);
    [1, -1].forEach((s, k) => {
      const dir = [Math.cos(mandibles.yaw), 0, s * Math.sin(mandibles.yaw)];
      const half = mandibles.length / 2;
      add(
        frame,
        `${name}_mandible_${k}`,
        cone(rule, mandibles.r, mandibles.length),
        steel,
        [mouth + dir[0] * half, -seat + coaming.proud / 2, s * armZ + dir[2] * half],
        [0, -s * mandibles.yaw, -Math.PI / 2]
      );
    });
    // The clasps: standing on the coaming's crest at the craft's waist and
    // leaned outboard about X — open, with nothing aboard to close on.
    const waist = craft.lugs?.x ?? 0;
    const clampZ = hbAt(waist, clearance + coaming.w / 2);
    [1, -1].forEach((s, k) => {
      const reach = clasps.length / 2 - clasps.sink;
      add(
        frame,
        `${name}_clasp_${k}`,
        spike(clasps.r, clasps.length, section(`${name}_clasp_${k}`, 5)),
        black,
        [
          waist,
          -seat + coaming.proud + Math.cos(clasps.lean) * reach,
          s * (clampZ + Math.sin(clasps.lean) * reach),
        ],
        [s * clasps.lean, 0, 0]
      );
    });
  });
  return placed.map(({ name, at, rot, lift, gap }) => ({ name, at, rot, lift, gap }));
}

/* --------------------------------------------------------------------------
 * The lapped shell (#2268, the pilot of #2248's second step): the plate the
 * owner picked, "each overlapping the next" as docs/factions.md has always
 * said it. A tergite here is no orb. It is a plate that comes out narrow
 * from under the plate ahead, flares to a trailing lip that stands over the
 * plate astern, and draws its two after corners out to points, so every
 * join is a waist in the plan and a shadow from any camera.
 *
 * All fourteen hulls wear it since #2271. Each moved over from `tergites`'
 * orbs by drawing its plates again as stations of the same form, and asking
 * the shell it gets back what it asked `tergiteCrown` and `tergiteFlank`.
 * The stations are not the orbs': an orb's half-length
 * ran a third of the way under its neighbour, and a plate's lip is at
 * `x - sx` where an orb's widest was at `x`. `lappedShell` fits each plate
 * under the lip ahead of it whatever their sizes, and refuses a series that
 * does not lap, saying what to change.
 * ------------------------------------------------------------------------ */

const ease = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));

/**
 * Stations across a plate, rim to rim: `n` facets, closer together toward
 * each rim, where the shell turns down and the corners are drawn out. An odd
 * count lays a facet along the keel and no edge on it.
 */
const lapColumns = (n, bias = (u) => 0.5 * u + 0.5 * Math.sin((Math.PI * u) / 2)) =>
  Array.from({ length: n + 1 }, (_, j) => (j === 0 ? -1 : j === n ? 1 : bias(-1 + (2 * j) / n)));

/** The length of a curve `at(u)` over 0..1, by chords. */
function runOfCurve(at, steps = 48) {
  let run = 0;
  let a = at(0);
  for (let k = 1; k <= steps; k++) {
    const b = at(k / steps);
    run += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    a = b;
  }
  return run;
}

/**
 * What a lapped plate is drawn with, unless a hull or one of its stations says otherwise.
 * SPEC: docs/asset-prompts-3d.md Block 2b, "The Directorate's lapped shells", whose table
 * test/lapped.test.mjs holds to this one.
 */
export const LAPPED = {
  /** The half-beam a plate comes out from under the plate ahead at, of its lip's. */
  tuck: 0.66,
  /** Its crown's height there, of the height at its lip. */
  low: 0.75,
  /** How far aft each after corner is drawn, of the lip's half-beam. */
  spur: 0.2,
  /** The pale lip, of the plate's length. */
  lip: 0.075,
  /** The dark neck where a plate comes out from under the lip ahead, of its length. */
  neck: 0.2,
  /** The underside's depth, of the crown's height at the same station. */
  belly: 0.62,
  /** The raised axis, of the crown's height. */
  crest: 0.16,
  /** The rounded prow of a foremost plate, of its length: 0 leaves it square. */
  nose: 0.55,
};

/**
 * How much of the plate ahead a plate may fill where it comes out from under
 * it, in beam and in height, and the least of its own lip it may come out at
 * before the join is no lap and the shell is refused.
 */
const LAP_FIT = 0.85;
const LAP_LEAST = 0.3;

/**
 * One lapped plate as a shape: `top(s, t)` and `under(s, t)` over `s` 0..1
 * bow to stern and `t` -1..1 port to starboard, which meet along both rims,
 * with the stations it is cut at. `station` is `[x, sx, sy, sz, own]` as
 * `lappedShell` takes it.
 */
function lapPlate(name, station, defaults, rule, y0, ahead) {
  const [x, sx, sy, sz, own = {}] = station;
  const o = { ...defaults, ...own };
  const fore = x + sx;
  const aft = x - sx;
  const [b1, h1] = [sz, sy];
  const spur = o.spur * sz;
  const nose = own.nose ?? (ahead ? 0 : o.nose);
  const prow = (s) => (nose > 0 && s < nose ? Math.sqrt(1 - (1 - s / nose) ** 2) : 1);
  // The beam holds in under the lip ahead and flares late, so each join is a
  // waist in plan. `early` is for a plate nothing covers, the last of a tail.
  const flare = (s) => (o.early ? s ** o.early : 0.6 * s ** 1.5 + 0.4 * s ** 5);
  const grow = (s) => 0.72 * s ** 0.62 + 0.28 * s ** 7;
  // Where it comes out: `tuck` and `low` of its own lip, or less, as the plate
  // ahead allows. Most hulls are widest amidships, behind a smaller head, and
  // a share of a plate's own lip would bring it out wider and taller than the
  // lip it comes out from under. So it is held inside the plate ahead at its
  // own fore end, and under that plate's lip where the lip crosses it.
  let [b0, h0] = [o.tuck * sz, o.low * sy];
  if (ahead) {
    const lap = fore - ahead.lipX;
    const laps = `${name} does not lap under ${ahead.name}`;
    if (lap <= 0)
      throw new Error(
        `lappedShell: ${laps} — its fore end at x = ${fore.toFixed(2)} is ${(-lap).toFixed(2)} m ` +
          `astern of the lip at ${ahead.lipX.toFixed(2)}, with open water between. Lengthen ` +
          `one of the two (\`sx\`) or bring their stations together`
      );
    if (lap >= 2 * sx)
      throw new Error(
        `lappedShell: ${laps} — it lies wholly under it: its own lip at x = ${aft.toFixed(2)} is ` +
          `no further aft than the one ahead, at ${ahead.lipX.toFixed(2)}. Move the two apart`
      );
    if (fore > ahead.holdX + 1e-9)
      throw new Error(
        `lappedShell: ${laps} — its fore end at x = ${fore.toFixed(2)} stands ${lap.toFixed(2)} m ` +
          `ahead of the lip at ${ahead.lipX.toFixed(2)}, past x = ${ahead.holdX.toFixed(2)}, where ` +
          `${ahead.name} is still drawing out of its own fore end. Shorten ${name} (\`sx\`) or ` +
          `move the two apart, by ${(fore - ahead.holdX).toFixed(2)} m between them`
      );
    const at = lap / (2 * sx);
    const [f, g] = [flare(at), grow(at)];
    const wide = Math.min(
      LAP_FIT * ahead.beamAt(fore),
      (LAP_FIT * ahead.beamAt(ahead.lipX) - b1 * f) / (1 - f)
    );
    // `fit` is a deck's: how near the height of the plate ahead it may come out.
    const snug = o.fit ?? LAP_FIT;
    const tall = Math.min(
      snug * (ahead.crownAt(fore) - y0),
      (snug * (ahead.crownAt(ahead.lipX) - y0) - h1 * g) / (1 - g)
    );
    [b0, h0] = [Math.min(b0, wide), Math.min(h0, tall)];
    if (b0 < LAP_LEAST * b1 || h0 < LAP_LEAST * h1)
      throw new Error(
        `lappedShell: ${laps} — to come out under that lip it would start ` +
          `${(2 * Math.max(0, b0)).toFixed(2)} m wide and ${Math.max(0, h0).toFixed(2)} m tall, for ` +
          `${(2 * b1).toFixed(2)} m and ${h1.toFixed(2)} m at its own lip ${(2 * sx - lap).toFixed(2)} m ` +
          `on, and it may start at ${Math.round(100 * LAP_LEAST)} % of that or more. Shorten the ` +
          `${lap.toFixed(2)} m it lies under ${ahead.name}, or draw ${name} ` +
          `nearer ${ahead.name}'s size`
      );
  }
  const B = (s) => (b0 + (b1 - b0) * flare(s)) * prow(s);
  const H = (s) => (h0 + (h1 - h0) * grow(s)) * prow(s);
  // Three lobes across: a raised axis, and flatter flanks that turn down at the rim.
  const across = (t) => {
    const a = Math.abs(t);
    if (a >= 1) return 0;
    return (1 - o.crest) * (1 - a ** 2.5) ** 0.62 + o.crest * bell(a, 0, 0.2);
  };
  const X = (s, t) => fore + (aft - fore) * s - spur * ease(0.76, 1, Math.abs(t)) ** 1.2 * s ** 3;
  const top = (s, t) => [X(s, t), y0 + H(s) * across(t), t * B(s)];
  // The underside is as deep as the crown is tall there, by `belly`; `trough`
  // holds it toward its depth under the lip all the way forward.
  const D = (s) => o.belly * (H(s) + (o.trough ?? 0) * (h1 * prow(s) - H(s)));
  const along = (station) => Math.min(1, Math.max(0, (fore - station) / (2 * sx)));
  // Only the beam and the crown are fitted above. A belly deeper than the one
  // ahead comes out below it, and its fore wall shows from under the bow.
  if (ahead)
    for (const station of [fore, ahead.lipX]) {
      const hangs = ahead.bellyAt(station) - (y0 - D(along(station)));
      if (hangs > 1e-9)
        throw new Error(
          `lappedShell: ${name} does not lap under ${ahead.name} underneath — at x = ` +
            `${station.toFixed(2)} its belly hangs ${hangs.toFixed(2)} m below that plate's. Take some ` +
            `off its \`trough\` or its \`belly\`, or give ${ahead.name} more`
        );
    }
  const under = (s, t) => [X(s, t), y0 - D(s) * Math.sqrt(Math.max(0, 1 - t * t)), t * B(s)];
  const lipAt = 1 - o.lip;
  // Along: the prow's own stations or the neck, then the rule's chord to the lip.
  const lead = nose > 0 ? [0, 0.1, 0.35, 0.7, 1].map((u) => u * nose) : o.neck > 0 ? [0, o.neck] : [0];
  const from = lead[lead.length - 1];
  const count = Math.max(1, Math.min(7, Math.ceil(((lipAt - from) * 2 * sx) / rule.chord)));
  const rows = [
    ...lead,
    ...Array.from({ length: count }, (_, k) => from + (lipAt - from) * (1 - (1 - (k + 1) / count) ** 1.3)),
    ...(o.lip > 0 ? [1] : []),
  ];
  if (o.lip <= 0) rows[rows.length - 1] = 1;
  const necks = nose > 0 || o.neck <= 0 ? 0 : 1;
  const n = rule.round(runOfCurve((u) => top(1, 2 * u - 1)) / TAU);
  return {
    name,
    fore,
    aft: aft - spur,
    // What the plate astern is fitted to: the lip on the keel, how far forward
    // a plate may come out from under this one, and its section at a station.
    lipX: aft,
    holdX: fore - Math.max(nose, 0.5) * 2 * sx,
    beamAt: (station) => B(along(station)),
    crownAt: (station) => y0 + H(along(station)) * across(0),
    bellyAt: (station) => y0 - D(along(station)),
    top,
    under,
    cols: lapColumns(n),
    rows: () => rows,
    role: (k) => (k < necks ? 'neck' : o.lip > 0 && k === rows.length - 2 ? 'lip' : 'skin'),
  };
}

/**
 * The crescent shield, the Thurible's head and that hull's alone (#2268): a
 * dome standing out of a flat brim, the brim's two corners swept back to
 * points past the first join, a pale lip along its after edge from point to
 * point. In metres along the hull: `nose` its foremost station, `lip` its
 * after edge on the keel, `tip` the two corners'; `beam` its half-beam and
 * `tall` the dome's height over `y`, its own lift over the series'. `brim` is how far out the dome reaches,
 * of the way to the rim, and `crown` where it is highest, of the way aft;
 * `edge` is the lip's width in metres and `belly` the underside's depth, of
 * `tall`. Handed to `lappedShell` among its stations, it is a plate of the
 * series like any other, and takes the name its place gives it.
 *
 * `across` is its own count of facets from corner to corner, odd, in place
 * of the rule's. A shield's fore edge is the hull's bow in plan, one curve
 * 105.9 m round on the Thurible, and at the rule's ceiling of fifteen it would
 * be cut in straights of up to 12.6 m, which the ribs of the navy's surface
 * run off the end of. A body plate's edges are short and stay on the rule.
 * Block 2c records the exception.
 *
 * `bilge` and `swell` shape the underside: the exponents its depth comes on
 * by from the rim inward and from the fore edge aft, each under 1, and the
 * smaller the fuller. What reaches ahead of a shield roots under it, close
 * behind its fore edge, and at 0.6 and 0.8 the underside there was half a
 * metre deep: the Thurible's claws hung under it in open water.
 */
export function crescentShield(spec) {
  const { nose, lip, tip, beam, tall, belly = 0.5, brim = 0.84, crown = 0.62, edge = 1 } = spec;
  const { across, y: lift = 0, bilge = 0.6, swell = 0.8 } = spec;
  if (across !== undefined && (across % 2 !== 1 || across < 7))
    throw new Error(`crescentShield: ${across} across — an odd count, seven or more`);
  return (rule, name = 'shield', y0 = 0) => {
    const y = y0 + lift;
    const xf = (t) => tip + (nose - tip) * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.1));
    const xa = (t) => tip + (lip - tip) * (1 - Math.abs(t) ** 3.4);
    const X = (s, t) => xf(t) + (xa(t) - xf(t)) * s;
    const FLAT = 0.11;
    const H = (s, t) => {
      const r = Math.min(1, Math.hypot(1 - Math.min(1, s / crown), t));
      const dome =
        r > brim
          ? (FLAT * (1 - r)) / (1 - brim)
          : FLAT + (1 - FLAT) * Math.max(0, 1 - (r / brim) ** 2.3) ** 0.62;
      return tall * dome * (1 - 0.06 * ease(crown, 1, s));
    };
    const top = (s, t) => [X(s, t), y + H(s, t), t * beam];
    const under = (s, t) => [
      X(s, t),
      y - belly * tall * Math.max(0, 1 - t * t) ** bilge * Math.sin(Math.PI * crown * s) ** swell,
      t * beam,
    ];
    const n = across ?? rule.round(runOfCurve((u) => top(1, 2 * u - 1)) / TAU);
    // Across: a seventh of the facets on the brim, two a side at the rule's
    // fifteen, and the rest on the dome, closer together toward its foot,
    // where it stands up out of the brim.
    const outer = Math.max(2, Math.round((n - 1) / 7));
    const inner = (n - 1 - 2 * outer) / 2;
    const dome = Array.from({ length: inner + 1 }, (_, m) => {
      const u = (2 * m + 1) / (2 * inner + 1);
      return brim * (1 - (1 - u) ** 1.6);
    });
    // The fore edge runs aft fastest at the corner, as the root of the way
    // left to it, so the brim's stations close up toward it by the square.
    const half = [
      ...dome,
      ...Array.from({ length: outer }, (_, k) => 1 - (1 - brim) * (1 - (k + 1) / outer) ** 2),
    ];
    const cols = [...half.map((t) => -t).reverse(), ...half];
    // Along, by the column: the dome's foot, three stations up it, its crown,
    // one between that and the lip, the lip, the after edge. Past the brim's
    // edge a column has no dome, and its foot is its fore edge.
    const UP = [0.1, 0.3, 0.6];
    const rows = (t) => {
      const a = Math.abs(t);
      const foot = a < brim - 1e-9 ? crown * (1 - Math.sqrt(brim * brim - a * a)) : a > brim + 1e-9 ? 0 : crown;
      const span = Math.max(1e-9, xf(t) - xa(t));
      const lipAt = Math.max(0.8, 1 - edge / span);
      return [0, foot, ...UP.map((f) => foot + (crown - foot) * f), crown, (crown + lipAt) / 2, lipAt, 1];
    };
    const last = rows(0).length - 2;
    return {
      name,
      fore: nose,
      aft: tip,
      // A plate comes out from under the dome abaft its crown, inside its foot.
      lipX: lip,
      holdX: nose - crown * (nose - lip),
      beamAt: () => brim * beam,
      crownAt: (station) => y + H(Math.min(1, Math.max(0, (nose - station) / (nose - lip))), 0),
      bellyAt: (station) => under(Math.min(1, Math.max(0, (nose - station) / (nose - lip))), 0)[1],
      top,
      under,
      cols,
      rows,
      role: (k, t) => (k === last ? 'lip' : k === 0 || Math.abs(t) > brim ? 'brim' : 'skin'),
    };
  };
}

/** Which part of its plate a role is drawn in: the skin, the pale lip, a shield's brim, or the shade under and between. */
const LAP_PART = { skin: 'skin', lip: 'lip', neck: 'shade', brim: 'brim', under: 'shade', wall: 'shade' };

/** Where a light may lie: a plate's open back, or a shield's flat brim. */
const LAP_DECK = new Set(['skin', 'brim']);

/**
 * A shape cut into triangles: one closed solid, its faces sorted by role.
 * Vertices that land on each other are one, so a quad that closes to an edge
 * at a rim, a nose or a corner is a triangle or nothing, and the solid is
 * held closed here: every edge is shared by two faces that run it opposite
 * ways. A plate that is hollow from underneath never leaves this function.
 */
function lapSolid(shape, name) {
  const points = [];
  const seen = new Map();
  const vertex = (p, st) => {
    const key = p.map((v) => Math.round(v * 1e5)).join(',');
    let id = seen.get(key);
    if (id === undefined) {
      id = points.length;
      points.push({ p, st });
      seen.set(key, id);
    }
    return id;
  };
  const faces = [];
  const face = (a, b, c, role, group) => {
    if (a !== b && b !== c && c !== a) faces.push({ v: [a, b, c], role, group });
  };
  // A sheet over the shape's own stations; `up` winds it to face +Y.
  const sheet = (fn, cols, up, roleOf, group) => {
    const grid = cols.map((t) => shape.rows(t).map((s) => vertex(fn(s, t), [s, t])));
    for (let j = 0; j + 1 < cols.length; j++) {
      const mid = (cols[j] + cols[j + 1]) / 2;
      for (let k = 0; k + 1 < grid[j].length; k++) {
        const [a, b, c, d] = [grid[j][k], grid[j + 1][k], grid[j][k + 1], grid[j + 1][k + 1]];
        const role = roleOf(k, mid);
        // Port takes the other diagonal, so the two sides are one shape (kit.mjs `sweep`, #2117).
        const cut = mid < 0 ? [[a, c, d], [a, d, b]] : [[a, c, b], [b, c, d]];
        for (const [p, q, r] of cut) up ? face(p, q, r, role, group) : face(p, r, q, role, group);
      }
    }
    return grid;
  };
  const top = sheet(shape.top, shape.cols, true, shape.role, 'top');
  // The underside is cut at the top's own stations. Cut coarser, its end
  // would run a straighter line than the lip over it, and the wall between
  // the two would lean out past a drawn corner and show from above.
  const under = sheet(shape.under, shape.cols, false, () => 'under', 'under');
  // A wall between the two sheets at one end, plumb under the top's edge.
  const wall = (end, aft) => {
    const T = top.map((col) => col[end < 0 ? col.length - 1 : 0]);
    const U = under.map((col) => col[end < 0 ? col.length - 1 : 0]);
    for (let j = 0; j + 1 < T.length; j++) {
      const quad = [[T[j], T[j + 1], U[j]], [T[j + 1], U[j + 1], U[j]]];
      for (const [a, b, c] of quad) aft ? face(a, c, b, 'wall', 'aft') : face(a, b, c, 'wall', 'fore');
    }
  };
  wall(-1, true);
  wall(0, false);
  const edges = new Map();
  for (const { v } of faces)
    for (let e = 0; e < 3; e++) {
      const [a, b] = [v[e], v[(e + 1) % 3]];
      edges.set(`${a}>${b}`, (edges.get(`${a}>${b}`) ?? 0) + 1);
    }
  for (const [edge, count] of edges) {
    const [a, b] = edge.split('>');
    if (count !== 1 || edges.get(`${b}>${a}`) !== 1)
      throw new Error(
        `lappedShell: ${name} is not a closed solid — an edge at ` +
          `${points[a].p.map((v) => v.toFixed(2))} is open`
      );
  }
  return { points, faces };
}

/**
 * Where a plate's top looks down, or null. A plate that widens fast from
 * under a narrow one, its corners drawn long, doubles its rim back over
 * itself: every edge still closes, and from above it shows its back (#2270).
 */
function foldOf({ points, faces }) {
  for (const { v, group } of faces) {
    if (group !== 'top') continue;
    const [a, b, c] = v.map((id) => points[id].p);
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < -1e-9) return a;
  }
  return null;
}

/**
 * A hull's shell in lapped plates: what `tergites` drew as a run of orbs,
 * and what `tergiteCrown` and `tergiteFlank` answered for it.
 *
 * `segments` are stations of the form `tergites` took, `[x, sx, sy, sz]`
 * each, read for a plate: `x` its middle and `sx` its half-length, so it runs from
 * `x + sx` to its lip at `x - sx`; `sz` its half-beam and `sy` its crown's
 * height, both at the lip, where a plate is widest and tallest. In either
 * order, stern first or bow first: a plate's number is its place in the
 * list plus `first`, as `tergites` numbers them, and which plate laps which
 * is read off the stations. A fifth element, an object, is that plate's own
 * of anything in `LAPPED`, or `early`; the rest of `opts` sets the same
 * for the whole series. A `crescentShield` stands in the list as a plate.
 *
 * - `tuck`, `low`: the half-beam and the height a plate comes out from
 *   under the plate ahead at, of its lip's. The flare between them is the
 *   waist. They are the most a plate comes out at: behind a smaller plate
 *   it comes out at less, inside that plate at its own fore end and under
 *   that plate's lip where the lip crosses it (`LAP_FIT`). A plate that
 *   could do so only from under `LAP_LEAST` of its own lip is refused, and
 *   so is a gap between two plates, and a plate whose fore end stands
 *   ahead of the after half of the plate ahead, or of a foremost plate's
 *   prow: each message names the two plates and what to change.
 * - `spur`: how far aft the two after corners are drawn, of the half-beam.
 *   Drawn too far on a plate that widens late, the rim folds back over the
 *   plate, which is refused.
 * - `lip`, `neck`: the pale lip and the dark neck, of the length. `lip: 0`
 *   draws a plate with no pale edge, the Succentor's deck.
 * - `nose`: the rounded prow of a plate with nothing ahead of it, of its
 *   length. The foremost station takes `LAPPED.nose` unless it says
 *   otherwise; `nose: 0` leaves a plate's fore end square, for one a scoop
 *   or a shield covers.
 * - `early`: the exponent a plate widens by where nothing covers its fore
 *   end, under 1 for one that widens at once: the last of a tail. At 1 it
 *   widens evenly, which leaves room for longer corners.
 * - `belly`, `crest`: the underside's depth and the raised axis, of the
 *   height.
 * - `fit`: how much of the height of the plate ahead a plate may come out
 *   at, 0.85 unless given (`LAP_FIT`), which is a step and a shadow at
 *   every join. The Succentor's deck gives 0.97 with a `low` to match
 *   (#2271): its joins are a waist in the rim and a line across the back,
 *   and a berth lies over one. The beam a plate comes out at is not moved.
 * - `trough`: how far the underside keeps its depth under the lip all the
 *   way forward, 0 to 1. At 0, the default, a plate's belly rises with its
 *   crown toward its fore end, so a run of plates is saw-toothed underneath
 *   and what hangs under it, a keel or a tank, is swallowed at every lip
 *   and hangs clear between. At 1 the belly is one depth from end to end
 *   and steps at each join (#2270, the Verger's). A plate whose belly would
 *   come out below the one ahead's is refused, whichever option made it so.
 * - `y` lifts the series off the hull's axis, as `tergites`' does, and every
 *   answer below is in the hull's frame, so a lifted hull adds nothing.
 * - `cut` is the facet rule (`cut`). A plate's top is one run of facets rim
 *   to rim and is cut as a ring is: the count whose facet is nearest the
 *   rule's edge, odd, five to fifteen. Along, a facet is the rule's edge or
 *   shorter. So the Thurible's plates are fifteen across and the Treble's
 *   five. The rule gives a half turn its share, seven on an orb's back, so
 *   this is an exception to it, which Block 2c records.
 *
 * Returns the shell, which draws nothing (`lappedPlates` does):
 *
 * - `rim(x)` and `rim(x, y)`: what a hull asked `tergiteFlank`, the
 *   half-beam at a station of the plate that shows there on the keel, at
 *   its widest or at a height; `rim(x, y, plate)` of a plate by number.
 * - `crown(x, z)` and `flank(x, y)`: the shell's height over a plan point
 *   and its outermost half-beam at a station and a height, lips and drawn
 *   corners included, `-Infinity` and 0 where there is none. Abreast of a
 *   corner `flank` is the corner, so a fitting is laid by `rim`.
 * - `inside(x, y, z)`: whether a point is within a plate's solid, for a
 *   hull that would know a root is buried. Both are read off the facets as cut, so a
 *   part seated by them meets the shell and not a curve it falls short of.
 *   `half(x)` is the widest it is at a station, at any height, and
 *   `half(x, plate)` the widest that one plate is there.
 * - `over(x, z)`: what is on top there, `{ y, plate, role, s, t }`, `role`
 *   one of `skin`, `lip`, `neck` and `brim`; or null.
 * - `deck(plate, z)`: `[aft, fore]`, the run of a plate's skin that shows at
 *   beam `z`, clear of its own lip and of the plate ahead's.
 * - `rest`, the names of the parts a light or a spine may rest on, and
 *   `skins`, the plates' own; `plates`, `[{ name, plate, fore, aft }]`.
 * - `rank`, `lay`, `clear` and `berth` are what `pointRank` and the
 *   builders that lay light ask it, below.
 */
export function lappedShell(opts) {
  const { segments, first = 0, y = 0, cut: rule = METRE, ...rest } = opts;
  const defaults = { ...LAPPED, ...rest };
  // Bow first, whatever order the stations came in: a plate is fitted to the
  // one ahead of it, and the foremost has none.
  const order = segments
    .map((station, k) => {
      const name = `tergite_${first + k}`;
      const shield = typeof station === 'function' ? station(rule, name, y) : null;
      return { station, k, name, shield, fore: shield ? shield.fore : station[0] + station[1] };
    })
    .sort((a, b) => b.fore - a.fore);
  const shapes = [];
  let ahead = null;
  for (const { station, k, name, shield } of order) {
    if (shield && ahead)
      throw new Error(`lappedShell: ${name} is a shield, and ${ahead.name} stands ahead of it — a shield is a head`);
    const laid = (at) => {
      const shape = shield ?? lapPlate(name, at, defaults, rule, y, ahead);
      return { ...shape, plate: first + k, ...lapSolid(shape, name) };
    };
    shapes[k] = laid(station);
    const fold = foldOf(shapes[k]);
    if (fold) {
      const says = `lappedShell: ${name} folds over itself at x = ${fold[0].toFixed(2)}, z = ${fold[2].toFixed(2)}`;
      if (shield) throw new Error(`${says} — its two corners (\`tip\`) are drawn too far aft for its beam`);
      const [x, sx, sy, sz, own = {}] = station;
      let most = Math.ceil(100 * (own.spur ?? defaults.spur)) - 1;
      while (most > 0 && foldOf(laid([x, sx, sy, sz, { ...own, spur: most / 100 }]))) most--;
      throw new Error(
        `${says} — its corners may be drawn ${(most / 100).toFixed(2)} of its beam aft (\`spur\`), ` +
          'or further where it widens sooner (`early` of 1)'
      );
    }
    ahead = shapes[k];
  }
  // Every face of the shell in one list, for the questions below.
  const tris = shapes.flatMap((shape) =>
    shape.faces.map(({ v, role }) => {
      const [a, b, c] = v.map((id) => shape.points[id]);
      return { shape, role, p: [a.p, b.p, c.p], st: [a.st, b.st, c.st] };
    })
  );
  // A face's share of a point on one of the three planes, or null off it.
  const weights = ([a, b, c], i, j, u, v) => {
    const det = (b[i] - a[i]) * (c[j] - a[j]) - (c[i] - a[i]) * (b[j] - a[j]);
    if (Math.abs(det) < 1e-12) return null;
    const l1 = ((u - a[i]) * (c[j] - a[j]) - (c[i] - a[i]) * (v - a[j])) / det;
    const l2 = ((b[i] - a[i]) * (v - a[j]) - (u - a[i]) * (b[j] - a[j])) / det;
    const l0 = 1 - l1 - l2;
    return l0 < -1e-9 || l1 < -1e-9 || l2 < -1e-9 ? null : [l0, l1, l2];
  };
  const over = (x, z) => {
    let hit = null;
    for (const tri of tris) {
      const w = weights(tri.p, 0, 2, x, z);
      if (!w) continue;
      const at = w[0] * tri.p[0][1] + w[1] * tri.p[1][1] + w[2] * tri.p[2][1];
      if (!hit || at > hit.y) hit = { y: at, tri, w };
    }
    if (!hit) return null;
    const { tri, w } = hit;
    const mix = (k) => w[0] * tri.st[0][k] + w[1] * tri.st[1][k] + w[2] * tri.st[2][k];
    return { y: hit.y, plate: tri.shape.plate, role: tri.role, s: mix(0), t: mix(1), shape: tri.shape };
  };
  const crown = (x, z) => over(x, z)?.y ?? -Infinity;
  const flank = (x, at, plate = null) => {
    let out = 0;
    for (const tri of tris) {
      if (plate !== null && tri.shape.plate !== plate) continue;
      const w = weights(tri.p, 0, 1, x, at);
      if (w) out = Math.max(out, w[0] * tri.p[0][2] + w[1] * tri.p[1][2] + w[2] * tri.p[2][2]);
    }
    return out;
  };
  const half = (x, plate = null) => {
    let out = 0;
    for (const { p, shape } of tris)
      for (let e = 0; e < 3; e++) {
        if (plate !== null && shape.plate !== plate) continue;
        const [a, b] = [p[e], p[(e + 1) % 3]];
        if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue;
        const f = (x - a[0]) / (b[0] - a[0]);
        out = Math.max(out, Math.abs(a[2] + f * (b[2] - a[2])));
      }
    return out;
  };
  /**
   * The rim a hull asks after at a station: the half-beam there of the plate
   * that shows on the keel, at its widest or at the height `at`. Abreast of a
   * drawn corner `flank` and `half(x)` answer with the corner, which is the
   * plate ahead's and stands out past a waist; a light or a spine laid at a
   * share of that lands in the water inside the notch. `plate` asks after
   * one plate by number instead.
   */
  const rim = (x, at, plate = over(x, 0)?.plate ?? null) =>
    plate === null ? 0 : at === undefined ? half(x, plate) : flank(x, at, plate);
  /**
   * Whether a point is inside the shell: within any one plate's solid. The ray
   * up from it stands a hair off the point, by two amounts no station shares,
   * since on a plate's own station it would meet an edge two faces share and
   * count it twice.
   */
  const inside = (x, at, z) =>
    shapes.some((shape) => {
      let crossings = 0;
      for (const { v } of shape.faces) {
        const corners = v.map((id) => shape.points[id].p);
        const w = weights(corners, 0, 2, x + 1.37e-5, z + 2.11e-5);
        if (w && w[0] * corners[0][1] + w[1] * corners[1][1] + w[2] * corners[2][1] > at) crossings++;
      }
      return crossings % 2 === 1;
    });
  const shows = (plate, x, z) => {
    const on = over(x, z);
    return Boolean(on && on.plate === plate && on.role === 'skin');
  };
  const deck = (plate, z = 0) => {
    const shape = shapes.find((one) => one.plate === plate);
    if (!shape) throw new Error(`lappedShell: no plate ${plate}`);
    const STEP = 0.05;
    let run = null;
    for (let x = shape.aft; x <= shape.fore; x += STEP)
      if (shows(plate, x, z)) run = run ? [run[0], x] : [x, x];
    if (!run) throw new Error(`lappedShell: tergite_${plate} shows no skin at z = ${z}`);
    return run;
  };
  /**
   * A light's three stations on the plate under `(x, z)`, foremost first:
   * its middle and a point `pitch` either way along the plate at the same
   * share of its beam, so the three stand at one tilt. Off the skin it runs
   * along the keel, as `pointRank` lays one off any plate.
   */
  const rank = (x, z, pitch) => {
    const on = over(x, z);
    const straight = [1, 0, -1].map((k) => [x + k * pitch, z]);
    if (!on || !LAP_DECK.has(on.role)) return straight;
    const { shape } = on;
    // A facet is flat and the shape is not, so the facet's own reading of
    // where on the shape the point is can be a quarter of a metre out:
    // step it onto the shape's own (s, t) for this plan point.
    let { s, t } = on;
    for (let i = 0; i < 12; i++) {
      const e = 1e-4;
      const p = shape.top(s, t);
      const ds = shape.top(s + e, t);
      const dt = shape.top(s, t + e);
      const [a, b, c, d] = [(ds[0] - p[0]) / e, (dt[0] - p[0]) / e, (ds[2] - p[2]) / e, (dt[2] - p[2]) / e];
      const det = a * d - b * c;
      if (Math.abs(det) < 1e-12) break;
      const [rx, rz] = [x - p[0], z - p[2]];
      s = Math.min(1, Math.max(0, s + (d * rx - b * rz) / det));
      t = Math.min(1, Math.max(-1, t + (a * rz - c * rx) / det));
    }
    const here = shape.top(s, t);
    const along = (way) => {
      let [lo, hi] = [0, 1];
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        const p = shape.top(Math.min(1, Math.max(0, s + way * mid)), t);
        if (Math.hypot(p[0] - here[0], p[2] - here[2]) < pitch) lo = mid;
        else hi = mid;
      }
      const p = shape.top(Math.min(1, Math.max(0, s + way * lo)), t);
      return [p[0], p[2]];
    };
    return [along(-1), [x, z], along(1)];
  };
  /**
   * Where a light's points stand, `[x, z]` each: one for a light of one
   * point, three athwart for a light `pointRank` lays so, or the rank along
   * its plate. What `photophores` lays and what `berth` tests are this.
   */
  const lay = ({ count, athwart, pitch }, name, x, z) =>
    count === 1
      ? [[x, z]]
      : athwart?.(name)
        ? [1, 0, -1].map((k) => [x, z + k * pitch])
        : rank(x, z, pitch);
  /**
   * Why a light whose points stand at `spots`, `[x, z]` each and `side`
   * square, may not lie there, or null when it may: every corner of every
   * point is on one part, the skin of one plate or a shield's brim, so none
   * is on a lip, under one, or across a join.
   */
  const clear = (spots, side) => {
    const reach = side / 2;
    let plate = null;
    for (const [x, z] of spots)
      for (const [dx, dz] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const on = over(x + dx * reach, z + dz * reach);
        if (!on) return `no shell under (${x.toFixed(2)}, ${z.toFixed(2)})`;
        if (!LAP_DECK.has(on.role))
          return `the ${on.role} of tergite_${on.plate} is under (${x.toFixed(2)}, ${z.toFixed(2)})`;
        const part = `${LAP_PART[on.role]} of tergite_${on.plate}`;
        if (plate !== null && part !== plate) return `it lies across the ${plate} and the ${part}`;
        plate = part;
      }
    return null;
  };
  /**
   * The station at which a light the rule put at `x` may lie (`clear`), for
   * a rank laid by a rule and not by hand: `x` itself if it is clear, or the
   * nearest clear station aft of it for a light to starboard and forward of
   * it for one to port, a tenth of a metre at a time as far as `reach`, and
   * only then the other way. One way a side, because two ranks that land a
   * mark each on one lip would otherwise both move to the same station, and
   * be a pair. `zOf(x)` is the beam the rule puts the light at there, whose
   * sign is its side. `name` is the light's, for one `pointRank` lays athwart.
   */
  const berth = (x, zOf, points, reach = 6, name = '') => {
    const fits = (at) => {
      const z = zOf(at);
      return Number.isFinite(z) && !clear(lay(points, name, at, z), points.side);
    };
    const way = zOf(x) < 0 ? 1 : -1;
    for (const turn of [way, -way])
      for (let d = 0; d <= reach + 1e-9; d += 0.1) if (fits(x + turn * d)) return x + turn * d;
    throw new Error(`lappedShell: no skin for a light within ${reach} m of x = ${x.toFixed(2)}`);
  };
  const parts = (shape) => [...new Set(shape.faces.map(({ role }) => LAP_PART[role]))];
  const named = (shape, part) => (part === 'skin' ? shape.name : `tergite_${part}_${shape.plate}`);
  return {
    lapped: true,
    segments,
    first,
    shapes,
    crown,
    flank,
    rim,
    half,
    over,
    inside,
    deck,
    rank,
    lay,
    clear,
    berth,
    plates: shapes.map(({ name, plate, fore, aft }) => ({ name, plate, fore, aft })),
    skins: shapes.map(({ name }) => name),
    rest: shapes.flatMap((shape) => parts(shape).map((part) => named(shape, part))),
    partsOf: (shape) => parts(shape).map((part) => [part, named(shape, part)]),
  };
}

/**
 * Draw a `lappedShell`: three parts a plate, four on a shield. `tergite_${i}` is its skin,
 * `violet` on the even plates and `black` on the odd, as `tergites` lays
 * them, or the other way round with `{ black: 'even' }`, for a hull whose
 * head would otherwise fall on the wrong one. The finishes are handed over
 * as themselves, never swapped to turn the series: `shade` follows `black`.
 * `tergite_lip_${i}` is its trailing lip, in
 * `lip`, the navy's pale edge. `tergite_shade_${i}` is everything a lip
 * shades or a camera sees under one, in `shade`, the black shell unless a
 * hull says otherwise: the neck that comes out from under the plate ahead,
 * the wall under its own lip and its underside. A shield's brim is a fourth
 * part, `tergite_brim_${i}`, in `brim`, the shade's finish unless a hull
 * gives it one.
 *
 * The three are one closed solid between them (`lapSolid`), smooth across
 * the back from neck to lip and creased at the rim and at each wall, so
 * from low, from astern and from underneath what shows under a lip is a
 * dark face and never the inside of a sheet.
 */
export function lappedPlates(root, skins, shell, { black: turn = 'odd' } = {}) {
  const { violet, black, lip, shade = black, brim = shade } = skins;
  if (turn !== 'odd' && turn !== 'even') throw new Error(`lappedPlates: black is '${turn}' — 'odd' or 'even'`);
  for (const shape of shell.shapes) {
    const { points, faces, plate } = shape;
    const dark = (plate % 2 === 1) === (turn === 'odd');
    const finish = { skin: dark ? black : violet, lip, shade, brim };
    // A normal a vertex and a sheet: the back is one smooth sheet whatever it is painted.
    const normals = new Map();
    for (const { v, group } of faces) {
      const [a, b, c] = v.map((id) => points[id].p);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      for (const id of v) {
        const key = `${id}:${group}`;
        const sum = normals.get(key) ?? [0, 0, 0];
        normals.set(key, [sum[0] + n[0], sum[1] + n[1], sum[2] + n[2]]);
      }
    }
    for (const [part, name] of shell.partsOf(shape)) {
      const index = [];
      const position = [];
      const normal = [];
      const slot = new Map();
      for (const { v, role, group } of faces) {
        if (LAP_PART[role] !== part) continue;
        for (const id of v) {
          const key = `${id}:${group}`;
          if (!slot.has(key)) {
            slot.set(key, position.length / 3);
            position.push(...points[id].p);
            const n = normals.get(key);
            const size = Math.hypot(...n) || 1;
            normal.push(n[0] / size, n[1] / size, n[2] / size);
          }
          index.push(slot.get(key));
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      geo.setIndex(index);
      add(root, name, uvAlike(geo), finish[part]);
    }
  }
}
