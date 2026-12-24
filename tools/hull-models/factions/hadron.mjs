/**
 * The Hadron Knights — the Order's shape language.
 *
 * "Precise bilateral symmetry (the only faction with it); blade-like,
 * crystalline silhouettes — instruments and blades. Pale alloy with violet
 * resonance crystal, cut in flat facets": matte on a hull, polished on a
 * structure (docs/asset-prompts-3d.md, Block 2).
 *
 * The vocabulary is read off the Clarion, which is the approved model every
 * later Order hull answers to — its own node names are the parts list, and its
 * proportions are the rule that matters most:
 *
 *   blade_hull   75 m long, 4.4 m tall, **11.9 m in beam** — a four-facet
 *                lathe laid flat and pressed to 0.55 × 1.5 (hulls/clarion.mjs)
 *   wing_p/s     30 m long, **0.9 m thick**, reaching to 17 m each side
 *   canard_p/s   12 m long, 0.7 m thick, forward
 *   dorsal_fin   5 m ·  keel 3 m ·  drive_prism at the stern
 *
 * Those are the approved export's figures, and the plan they describe is the
 * rule still. Since #2272 the Clarion's section is cut and not pressed ("The
 * cut", at the foot of this file): the same stations and the same beam under
 * a ridged back, and wings ground from a ridge to an edge.
 *
 * So an Order hull is a **narrow faceted spar with thin planar wings**, and its
 * beam is wing rather than body. A wide flat extrusion reads as a slab from
 * above and is the one silhouette this navy must never have.
 *
 * One body is wide by order (#786): the Tocsin's bell, 48 m across at its lip
 * on 105 m of length — 0.457, the widest body in the navy — because its block
 * says "a lip astern that is the widest beam on any Order hull". What keeps
 * it off the slab is not its width but its construction: a six-facet bell
 * that widens run by run to its very stern, each run steeper than the one
 * ahead of it, and opens there in a V, not an extrusion, and the barrel a
 * fifth of it in beam standing thin ahead of it (`bell`, `emitterRail`). A
 * wide body without a block ordering it is still the silhouette above.
 *
 * The Harvester's block does say "wide cargo body", and it is not a second
 * such order. Its approved export drew the words as a box 20 m in beam, the
 * slab itself, and the law's measure read that plan nearest a Consortium
 * hull. Since #2031 the cargo rides in two hold-blades, one a side of a
 * slim keel blade (`holdBlades`): the beam is blade again, 30 m of it.
 *
 * Every Order hull's *listed* SIG is a cone figure (docs/systems-echo.md §8), so
 * light goes forward: the bow array is the bright thing, the spine at most a
 * thread to it, the flanks unlit at every posture.
 *
 * The Harvester is the exception, by its block (#2031). The Harvester block
 * is written for any navy and names its own light: "running lights or marks
 * along the hull, the dredge gear dark or marked no brighter". The Order's
 * dredge gear is its bow, the cutter bar, so on that hull the bow is the
 * dark thing and the three seams lie abaft it, one along each hold-blade
 * and one on the spine (`holdBlades`, hulls/harvester-hadron.mjs). A work
 * lamp under the bow faces the floor, unseen from above (#2197).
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
  octa,
  plate,
  plan,
  loft,
  sweep,
  uvAlike,
  bothSides,
  polar,
  part,
  drawn,
  group,
  capsule,
  sidedPost,
  zLong,
  xLong,
  seat,
  mitredTube,
  faceted,
} from '../kit.mjs';
import { facetsFor, orbFacets, pressedOrb } from '../facets.mjs';

/**
 * A hull's cladding (#2255): matte, and flat-shaded, so every facet the navy
 * cuts is written as a flat face (kit.mjs `flatFacets`). The Order's facets are
 * planes by law, and a shared normal drew them as curves.
 */
const satin = (name, token, metalness, roughness) => {
  const finish = clad(name, hex(token), metalness, roughness);
  finish.flatShading = true;
  return finish;
};

/**
 * The Order's palette — one table, one factory a material name (#888).
 *
 * The recolour keeps only the ratio between a model's materials, so a name
 * is a claim that two parts on two models are the same surface, and a name
 * at two values is two greys on two hulls a player sees side by side
 * (docs/asset-prompts-3d.md Block 2b, rule 3: one name, one value, across a
 * navy). Until #888 this module held a table per approved export a port had
 * copied — `structureInk`, `scoutInk`, `submersibleInk`, `cruiserInk`,
 * `bastionInk`, `spireInk`, `worksInk` — and three names came to carry two
 * or three values between them. Re-finishing the navy is now one edit here,
 * and `tools/hull-models/finishes.mjs hadron` is the check.
 *
 * Every value is a hull's where a hull carries the name: the Clarion's own
 * materials for the five the hulls share — the four tokens of
 * docs/art-direction.md, and where the approved model needed a colour the
 * docs do not name, that model's own hex, exactly (kit.mjs `hex`) — and the
 * seam's base worn as cladding, derived from the fifth. The structures'
 * names carry the approved structure's value, and the hulls' dark steel is
 * theirs by its hex. Strength (`intensity`, the glTF emissive strength) is not part
 * of a value: it is each model's resting loudness, approved at intake
 * against its SIG band and carried into the conn view exactly, so every
 * lamp factory takes it and each script passes its own; the default of 1
 * writes none, as the hulls have always carried (kit.mjs `lamp`).
 *
 * Since #2255 a hull's claddings and a structure's are two sets. The five
 * `satin_` names are the hulls' alone, and the names they took over from,
 * `pale_alloy`, `shadow_indigo`, `resonance_crystal`, `crystal_seam_unlit`
 * and `dark_steel`, are the structures' alone now, at the values the hulls
 * gave them.
 */
export const ink = {
  /**
   * The token, at the hulls' 0.35. Until #888 the Bastion, the Foundry, the
   * Refinery and the Sounding Spire carried it at the turret's metalness of
   * 0.25, and the Sentinel Turret at #2C2244 / 0.25 — a shade darker and
   * duller, the approved turret's own (#639), one of the splits Block 2b
   * ("One name, one value — held since #888") records, settled on its rule
   * that the hull value is canonical. All five are here now.
   */
  shadowIndigo: () => clad('shadow_indigo', hex('#3B2E5A'), 0.35, 0.45),
  paleAlloy: () => clad('pale_alloy', hex('#E6E9F2'), 0.85, 0.22),
  /**
   * The crystal-violet token as cladding: every hull's until #2255 ground
   * theirs (`satinCrystal`), and three structures' still. The four settlement
   * structures lit their crystal under this name until #888; that is
   * `resonanceCrystalDim` now, because a name that is a cladding on some
   * models and a lamp on others is two names.
   */
  resonanceCrystal: () => clad('resonance_crystal', hex('#8B5CF6'), 0.4, 0.18),
  /**
   * The lit seam: the crystal-glow token over the navy's near-black base at
   * the kit's roughness. Until #888 the four Z-long shared kinds — the Light
   * Scout, the Corvette, the Harvester and the Abyssal Submersible — carried
   * it as their approved exports had it, the token through and through
   * (#C9A6FF under #C9A6FF at roughness 0.3): a lamp base at 0.469 linear
   * luminance against the 0.815 of the pale alloy beside it, well up a
   * register whose floor is where a base belongs. They are on this base
   * now, at 0.008 to that 0.815; the emissive did not move, so their
   * strengths — 1.6 on the three, 1.1 on the Submersible — are what they
   * were, passed by each script.
   *
   * The Cruiser's `crystal_core_glow` — the same token through and
   * through at 0.3 rough, on the export's two spines, four fork crystals
   * and drive, at 4.5 — is this lamp since #891; the Cruiser built in
   * #2032 burns it at the same 4.5 on its spine, its ring's thread, its
   * two mast finials and its drive. Its base sat at the same
   * 0.469 under `pale_alloy`'s 0.815: not the anchor, but a lamp base
   * rendering at 0.121 in the conn view (rosterModels.ts `recolor`, the
   * ceiling 0.160) where a base belongs at the floor — 0.068 now, level
   * with the indigo at 0.071 — and the brightest
   * patch of albedo on the Cruiser's chart sprite after the alloy. A
   * roughness under an emissive is not a second fixture, so it folded
   * here; the emissive did not move, and the 4.5 is the file's still.
   */
  crystalSeam: (intensity = 1) =>
    lamp('crystal_seam', hex('#C9A6FF'), hex('#1A1030'), 0.4, intensity),
  // The node's glow is not the crystal-glow token: it is the Clarion's own,
  // a shade bluer, and every Order hull since has carried it.
  resonanceNode: (intensity = 1) =>
    lamp('resonance_node', hex('#A77CFF'), hex('#2A1A50'), 0.4, intensity),
  /**
   * The seam's base worn as cladding: a part the block lights only in a
   * later band — the Herald's tine seams, lit under way and dark at rest —
   * is built as a part and carries the lamp family's *unlit* finish, never
   * a lamp (docs/models-plan.md §3.2, rule 2; the Directorate's
   * `biolightUnlit` is the same rule for its bay doors). It is `crystal_seam`'s
   * own base, `#1A1030`, at the lamp's metalness and roughness, so the seam
   * lit and the seam dark are one value apart and nothing else (Block 2b,
   * rule 3); it recolours to near-black under any flag. The Bio-reactor wears
   * it; a hull wears it matte since #2255 (`satinSeam`).
   */
  crystalSeamUnlit: () => clad('crystal_seam_unlit', hex('#1A1030'), 0, 0.4),

  // --- The hulls' own (#2255), SPEC: Block 2b's "The Knights' hull finish".
  /**
   * The navy's alloy, matte. `pale_alloy` is a near mirror, and the water gives
   * a mirror nothing to show: a plate sat flat violet, or showed one of the
   * rig's two lights whole and burned white, which here is a glow no lamp made.
   * With every lamp off all twenty hulls still burned from some side.
   *
   * Half as metal and three times as rough, a flat plate mirrors neither light
   * from any side. At 0.58 rough it still did, from low and side-on: the
   * Lance's guard blades were flat then, and showed the rim light at a grazing angle
   * (docs/screenshots/issue-2255/README.md, "How it was drawn").
   *
   * A matte plate shows its value from every side where a mirror hides it, so
   * the recolour stands this one at 0.9 of the register and not at 1.5
   * (packages/frontend/src/game/claddingInk.ts `paleLift`).
   */
  satinAlloy: () => satin('satin_alloy', '#E6E9F2', 0.4, 0.74),
  /** The accent under the alloy: the shadow-indigo token, its sheen off. */
  satinIndigo: () => satin('satin_indigo', '#3B2E5A', 0.3, 0.8),
  /** Resonance crystal ground and not polished: the crystal-violet token as a hull's cladding. */
  satinCrystal: () => satin('satin_crystal', '#8B5CF6', 0.1, 0.78),
  /**
   * The seam's base worn as cladding on a hull, for a part the block lights
   * only in a later band (`crystalSeamUnlit` says why such a part is built).
   * At the lamp's own 0.4 rough it is near black from above and white from low
   * and side-on, on the Lance's guard edges and the Offertory's.
   */
  satinSeam: () => satin('satin_seam', '#1A1030', 0, 0.8),
  /**
   * A cut stone's table (#2272): the flat face ground across the top of a stone
   * set in a hull's spine, a clear step paler than the stone round it. The hex is
   * the crystal-glow token's, worn as cladding: it emits nothing, and it is as
   * matte as the stone, since a level face any glossier mirrors the rig's light
   * from low and reads as a lamp that no SIG lit (gate 3).
   */
  satinTable: () => satin('satin_table', '#C9A6FF', 0.1, 0.78),
  /** `dark_steel` on a hull: the Offertory's cradle floors and the Thurible's eight cell floors. */
  satinSteel: () => satin('satin_steel', '#1C2230', 0.4, 0.75),

  /*
   * The structures' claddings. A Sentinel Turret is "nearly black — an
   * ambush predator, navigation marks only until it fires"
   * (docs/asset-prompts-3d.md, the Sentinel Turret block), and the navy's
   * polished `pale_alloy` is the opposite of that, so the structures carry
   * names of their own rather than a dimming factor on the hull's: the
   * Order dulls a *metal*, where the Directorate darkens a body colour and
   * the Consortium's turret banks its one `amber_lamp` to 2.4, and one factor
   * would be overridden three times in four. Values are the approved
   * turret's (#639) and the r184 settlement pass's (#652).
   */
  darkSteel: () => clad('dark_steel', hex('#1C2230'), 0.4, 0.4),
  alloyDim: () => clad('alloy_dim', hex('#8A8FA3'), 0.35, 0.32),
  // `pale_alloy`'s hex dulled to 0.35 / 0.28 under a name of its own — the
  // Bastion's, the Spire's, the Foundry's and the Refinery's cladding.
  alloyWhite: () => clad('alloy_white', hex('#E6E9F2'), 0.35, 0.28),

  /*
   * The structures' lamps, each polished past the hulls' kit 0.4: 0.15 on
   * the turret's crystal, 0.3 on its marks, 0.2 on the settlement's three
   * glows and 0.1 on the Spire's sheath. Each script passes its file's own
   * strength — the floats the files carry, not the round numbers they
   * plainly started as (#639 review, N1).
   */
  /**
   * The crystal-violet token burning as a structure's lamp: the Sentinel
   * Turret's fixture, banked there at 0.8 (#639). The Bastion, the Sounding
   * Spire, the Foundry and the Refinery lit their crystal under the
   * cladding's name `resonance_crystal` until #888 — the same emissive at
   * the same roughness, over #2A1650 at a metalness of 0.1 that `lamp`
   * cannot write and was set after — and took this name, the navy's own for
   * exactly that fixture, at the value the name already had: the kit's lamp
   * convention (metalness 0) over #1E1038. Neither base is a token, and
   * neither is the register's anchor on any of the five (`alloy_dim` and
   * `alloy_white` are), so what moved is a near-black under a lit face.
   * Their strengths are the files' floats, unchanged.
   */
  resonanceCrystalDim: (intensity = 1) =>
    lamp('resonance_crystal_dim', hex('#8B5CF6'), hex('#1E1038'), 0.15, intensity),
  navLight: (intensity = 1) => lamp('nav_light', hex('#C9A6FF'), hex('#241744'), 0.3, intensity),
  // The Bastion's and the Spire's second lamp (#652): the crystal-glow token
  // over #3A2560. `forge_light` and `floodlight_glow` are the same finish
  // under the Foundry's and the Refinery's own names — `forge_light` is the
  // Foundry's name in three navies and `floodlight_<own>` the Refinery's in
  // each — and this is the settlement's. One value under three names, and
  // #891 left it so: the works' names onto this one would part the Order's
  // Foundry from every other navy's, and this one onto a works' name would
  // misname the Bastion's and the Spire's lamp. With `nav_light` these are
  // a family polished past the hulls' kit 0.4, as `alloy_white` is to
  // `pale_alloy`.
  crystalGlow: (intensity = 1) =>
    lamp('crystal_glow', hex('#C9A6FF'), hex('#3A2560'), 0.2, intensity),
  forgeLight: (intensity = 1) =>
    lamp('forge_light', hex('#C9A6FF'), hex('#3A2560'), 0.2, intensity),
  floodlightGlow: (intensity = 1) =>
    lamp('floodlight_glow', hex('#C9A6FF'), hex('#3A2560'), 0.2, intensity),
  /**
   * The Spire's "heat-shimmer distortion" (docs/asset-prompts-3d.md,
   * STRUCTURE — Sounding Spire) as a material: a sheath over the core, six
   * percent opaque and alpha-blended, with the crystal-violet emissive
   * under it. The one translucent material on any approved Order model;
   * kit.mjs `lamp` has no opacity, so it is set after, to the file's own
   * float rather than the 0.06 it was typed as (#652 review). Its base was
   * the crystal-glow token #C9A6FF, the export's; #891 put it on the seam's
   * near-black with the Cruiser's two, the last bases in the navy that were
   * not. Under `alloy_white` it never anchored the Spire, and at six
   * percent the move is a tint the conn view can barely show. On the chart
   * it is the largest of the three: the albedo pass renders every material
   * opaque (hull-intake's page.html), so the sheath bakes as a solid disc
   * over the crown, the token before and near-black now. A lamp base is
   * near-black by the kit's convention (kit.mjs `lamp`), and the rule is
   * cheaper held everywhere than argued at one sheath.
   */
  heatShimmer: (intensity = 1) => {
    const m = lamp('heat_shimmer', hex('#8B5CF6'), hex('#1A1030'), 0.1, intensity);
    m.transparent = true;
    m.opacity = 0.06000000004553697;
    return m;
  },

  /**
   * The Cruiser's panel glow (#649): a light a shade deeper than the token,
   * #9B6CF9, on the eight lit ports along the flanks, at 3.2. "Sustained
   * glow from vents, sensor arrays and lit ports — this is a loud ship and
   * it looks it" (the Cruiser block); with the core glow, now `crystal_seam`
   * (above), the strongest lamps on any Order hull, and the bake caps them
   * at 1 (kit.mjs `lamp`). Its base was the crystal-glow token, the
   * export's own, which #888 left as one model's; #891 put it on the
   * seam's near-black with the core glow's and the Spire's sheath's, the
   * three bases in the navy that were not near-black. A light of its own,
   * so a name of its own; polished to the file's 0.3.
   */
  crystalPanelGlow: (intensity = 1) =>
    lamp('crystal_panel_glow', hex('#9B6CF9'), hex('#1A1030'), 0.3, intensity),
};

/**
 * The Order's panelling, as the trim sheet kit.mjs `exportGlb` lays a hull
 * over (trim.mjs `facet`, #1109): "polished pale alloy with violet resonance
 * crystal, mirror facets" (Block 2), and the Responsory's own "fine ceramic
 * panelling over the whole hull, seams tight, everything faired — the Order
 * builds nothing bare. No lattice, no stack, no louvre, no rivet", said in
 * luminance alone. Not the Klaxon's plate: an aligned grid with no stagger,
 * lap, rivet, grime or ramp, each joint a hairline with a lit chamfer on
 * both sides, and a panel's tone keyed on its strake's distance from the
 * band's middle, so every band reads the same turned over — which is how
 * the layout lands a keel-centred part's port face against its starboard,
 * and a port part against its twin. `mirror` is the other half of that: a
 * flat face laid along the beam measures its plates from the centreline
 * out rather than from the part's own low edge (trim.mjs `layoutMesh`),
 * since that edge is inboard on a starboard part and outboard on its twin,
 * and without it the port wing seams' joints landed at other distances
 * from the keel than the starboard's (#1109, at review). So the flat skin
 * is mirror-true to under 3 sRGB levels through a 16-texel blur
 * (docs/screenshots/issue-1109/mirror.mjs is the measure). Under `mirror`
 * a round part mirrors at every corner as well (#1375): a port part
 * unrolls as its starboard twin turned over, so a cylinder rolled either
 * way about x, as the ring stays are, carries its butt on the inboard
 * face of both, and a part on the keel unrolls from its crown half a plate
 * on, so the mirror takes each plate to itself at any count. Between the
 * corners the rounds are not quite: a joint that falls mid-facet where a
 * facet tapers follows the triangle diagonal and kinks, about a pixel at
 * the conn view's 3 px/m, and the mirror of a diagonal is the other one,
 * on the blade, the horn, the drive and the rings. 4.1 % of the
 * Responsory's tagged area differs from its mirror by more than 8 levels,
 * all of it there. #1124 took the four-facet parts out of the unroll —
 * here the emitter barrel, laid flat as the plates it is (trim.mjs
 * `PRISM`), which left that figure where it was — and the kink on the
 * many-facet tapers remains (#1447).
 *
 * Panels of 4.5 m by 4 m, two a wrap of 9 m: the facet rule's own grain
 * (`facets` below cuts a mirror facet at a 3 m chord, `panels` bands a
 * hull's seams at two to six), so a panel is a facet and not a plate. The half
 * metre over four is parity: a round part unrolls at whole plates round
 * its girth, which the layout takes over triangle corners (trim.mjs
 * `layoutMesh`), and on an odd count the butts fall on one beam and not
 * the other — at 4 m the blade, 19.4 m round, took five. Between 4.31 and
 * 4.97 m every multi-plate round on the Responsory's centreline comes
 * even — the blade four, the horn at 17.4 m four, the drive at 8.1 m two
 * — so a butt on either beam has its twin; the emitter barrel, four facets
 * at 4.8 m round, is laid flat since #1124, its four facets on the plan
 * (their y/z tie goes to y, trim.mjs `TIE`), plates along its length and
 * one strake chine to chine, so it mirrors within 2.7 levels where its
 * unroll had 3.7, though the share of its samples more than 2 levels off
 * its mirror rose from 2 % to 5 %. Since #1375 a keel round's
 * crown is mid-plate, so the count no longer decides whether it mirrors,
 * only where its butts lie; a later hull reads its own girths and butts
 * off `exportGlb`'s file before it trusts this. The
 * layout's bands stop at eight strakes, so a lathe 77 m long
 * carries 9.7 m strakes along it whatever this says; the wings' are
 * 3.95 m. The joint is drawn for the conn view's ~3 px/m (#1107), where
 * "seams tight" and "readable" pull apart: a hairline of 0.2 m at 0.4 of
 * the light, which at that range takes 14 to 33 % off the pixel it crosses
 * by where it falls — 0.15 m takes 10 to 23 % and mipmaps to a rumour, the
 * Klaxon's 0.25 m reads as plate — and 0.2 m of chamfer each side at 1.0,
 * brighter than any panel, so close in the joint is light-dark-light and
 * at range the chamfers give a little of the seam's darkness back. Panels
 * at 0.96 under a 0.04 tone; no grain, since a mirror has no tooth and the
 * grain is the one mark on a sheet that does not mirror. The mean is 0.899
 * in linear light (sheets.mjs reports it): under the Directorate's 0.938,
 * over the Klaxon's 0.857, so a polished navy is not darker than riveted
 * plate on the register the conn view puts it on (rosterModels.ts
 * `CLADDING_CEILING`).
 *
 * `untagged` keeps the sheet off the crystal: `resonance_crystal` is violet
 * stone and `crystal_seam_unlit` a lamp's base worn dark (`crystalSeamUnlit`),
 * neither of them ceramic, so both are laid out and left bare, and so are the
 * two a hull wears in their place (`satinCrystal`, `satinSeam`); the lamps are
 * never tagged (trim.mjs). `name` is the file sheets.mjs draws
 * (packages/frontend/src/assets/trim/hadron.png) and the tag a laid-out
 * material carries. The Responsory is the first hull on it; a second script
 * passes the same table.
 */
export const TRIM = {
  name: 'hadron',
  pattern: 'facet',
  size: 512,
  strakeM: 4,
  plateM: 4.5,
  seamM: 0.2,
  chamferM: 0.2,
  light: 0.96,
  seam: 0.4,
  chamfer: 1,
  tone: 0.04,
  samples: 4,
  grain: 0,
  mirror: true,
  untagged: ['resonance_crystal', 'crystal_seam_unlit', 'satin_crystal', 'satin_seam', 'satin_table'],
};

/**
 * What an Order hull's cladding wears at High (#2255; docs/art-direction.md "A
 * navy's surface", whose table's numbers are SPEC and the rest TUNABLE).
 *
 * The alloy is laid in plates swept aft from the keel, nine, six and three
 * metres wide by turns, each a hand proud at its after lip: "fine ceramic
 * panelling over the whole hull, seams tight" (the Responsory's block), on
 * hulls whose seams are otherwise built one by one (`ceramicSeams`). The widths
 * are the facet rule's own three-metre edge (`facets` below) taken three, two
 * and one times. They mirror across the keel, as everything on this navy does,
 * the brushed grain with them, since port reads the image turned over.
 *
 * The edges are what a blade is. A line 18 cm wide runs either side of every
 * convex crease of the alloy at 1.7 times its own ink, which puts it where the
 * accepted mirror stood and leaves the plate under it matte; the crystal's is
 * finer and brighter. No part of it is a lamp or a colour: it is the material's
 * ink and it takes the light the plate takes.
 */
export const SURFACE = {
  name: 'hadron',
  materials: {
    satin_alloy: {
      pattern: 'laid',
      mirror: true,
      size: 512,
      tileM: 18,
      slope: 0.9,
      widths: [9, 6, 3],
      rake: 1,
      rise: 0.022,
      lipM: 0.4,
      brush: [5, 180],
      brushM: 0.0035,
    },
  },
  edges: {
    satin_alloy: { halfM: 0.18, lift: 1.7, deg: 25 },
    satin_crystal: { halfM: 0.14, lift: 2.2, deg: 25 },
    // A cut stone's table wears the crystal's line: it is the ring round the table (#2272).
    satin_table: { halfM: 0.14, lift: 2.2, deg: 25 },
  },
};

/**
 * The Order's facet rule and panel bands (docs/asset-prompts-3d.md Block 2c,
 * #919; `tools/hull-models/facets.mjs` is the measure). A mirror facet is a
 * plane wide enough to hold one specular, and the Order cuts it at three
 * metres: the Responsory's blade lathed ten facets of 2.8 m at 4.6 m of radius
 * until it was cut (#2273), and the Clarion's drive and emitter are cut at
 * 2.8–3.1. Even counts only, so the step is two: a regular polygon with an
 * even count has a mirror line every half facet, through opposite vertices and
 * opposite edges alike, so laid on the hull's axis it mirrors port to
 * starboard — the law's own axis — however the kit turns its first vertex, and
 * crown to keel besides; an odd ring mirrors on one axis only. Three parts are
 * the exception, by a turn on their nodes and not by their count — the
 * Sentinel Turret's frustum and the Sounding Spire's plinth and cap,
 * twelve-gons turned the approved octagons' eighth to keep the box their
 * models are measured by (`emplacement`, `plinth`). Four is the floor, the
 * blade's diamond; four and six are the sections, and a section keeps a count
 * and not a shape: four keeps every spar, point and prism in the navy, and six
 * every hexagonal prism — the horns, lips and drives (`spar`, `bowArray`; the
 * Clarion's horn carries 5.5 m faces and keeps), the stays, struts, pins,
 * pipes, masts and legs at 0.35–1.9 m of radius where the lattice would say
 * four, and on the structures the Refinery's silos at 18–27 m, the Foundry's
 * wing halls at 33–40, the Bio-reactor's cistern and the Tocsin's bell and
 * collars. Since the pass six also keeps what the files drew five-, seven-,
 * eight-, ten- and sixteen-sided and the Order cuts as its hexagon: every pipe
 * of its own, past 1.9 m too — the Bastion's standpipes at 5.1 m, the Spire's
 * ballast pipes at 3.2, the Foundry's standpipes at 3.2 and the Refinery's
 * transfer pipes at 2.3 — the Refinery's exhaust stacks and their tips at
 * 4.5–5.1 (`PIPE_FACETS`), the turret's recoil struts at 1.0, and on the
 * Bio-reactor the footprint slab at 44 m, its kerb at 40 and the three throat
 * drums and their mouths (`feed_throat`) at 3.8–5.4. The Vent Tap's draw pipes
 * are the kit's and stay the rule's eight at 3.5 m: a hexagon as the kit lays
 * one has a flat on the crown, and the twelve pipe lamps saddled on that crown
 * stand 0.4 m off it. That is by design: quartz is a hexagonal prism at a
 * millimetre and at a metre, and a resonance tower is a crystal the size of a
 * building. Twelve is the ceiling, a dodecagon at the rim — a cut stone, the
 * coarsest of the four navies' by the law's own ranking of their curves; past
 * it a ring is a wheel, and the Responsory's and the Antiphon's resonator
 * rings, drawn at twenty-eight until the pass, were its first cut: twelve
 * round, the Responsory's inner ring ten.
 *
 * Panels: planes — a wing, a fin, a spar — and the seams "the Order builds
 * nothing bare" adds, two to six metres (`facets.mjs hadron` prints the
 * navy's median edge and each hull outside the band; no hull's own is
 * quoted here, since a re-cut moves it). A
 * structure's band is the hull's at the chart's ratio of densities, 4 to
 * 1.5 px/m, rounded to the half metre — a judgement, and Block 2c says what
 * it rests on. The panel pass (#919, the eighth instalment) brought six of
 * the seven models outside the bands inside them with seams across their
 * barest plates and, on the Sentinel Turret, a plate on each clear facet
 * of its frustum (`ceramicSeams`, `facetPlates`, "Panels" below); the
 * Versicle stays under the floor, and its header says why.
 */
export const facets = { chordM: 3, min: 4, max: 12, step: 2, sections: [4, 6] };
export const panels = { hull: [2, 6], structure: [5.5, 16] };

/**
 * The rule as a builder asks it (#919): every round part in this module and
 * in the Order's scripts takes its count from here, so re-faceting the navy
 * is the one line above. `m` is metres a drawn unit — 1 for a hull drawn in
 * metres, `L / DRAWN` for a port that builds in its export's units and is
 * scaled on its root — because the rule is a chord in metres and a builder
 * is handed the file's numbers. A radius is always the widest ring's, as
 * the reader takes it (facets.mjs `facetsFor`): a frustum's wider rim, a
 * torus's ring at its major radius plus its tube, a part pressed by its
 * node at its major axis.
 *
 * `round(radius, arc)` is a cylinder's, a lathe's, a torus's ring or tube;
 * `orb(radius, window)` a sphere's `[round, down]`; `capsule(radius)` the
 * kit capsule's `[cap, round]`. A capsule's two caps are one count over a
 * half turn, so where the rule's half-turn share is odd — ten a turn, five
 * over π — the cap takes the segment over: the Sentinel Turret's pods, at
 * 5.12 m, are the navy's one case. The measure reads a cap over its own
 * quarter turn (#1371), where ten's share is three, so they read on it.
 *
 * A section is not asked here. Four and six are shapes the Order cuts at
 * any size — the diamond and the hexagonal prism — and a builder that draws
 * one writes the count, with the reason where the approved file had another.
 * Each of these is a function a kit builder takes in place of a count
 * (kit.mjs `asked`), so the shared skeletons ask the rule at their own
 * radii.
 */
export function cut(m = 1, { press = 1 } = {}) {
  const round = (radius, arc) => facetsFor(facets, radius * m, arc);
  return {
    round,
    // Under a press on the root's y (kit.mjs `holdCrown`, #960) an orb is
    // settled as the file will draw it, through the measure's own reader.
    orb: (radius, window) => pressedOrb(facets, radius * m, window, press),
    capsule: (radius) => [Math.ceil(round(radius, Math.PI) / 2), round(radius)],
  };
}
/** The rule for a hull drawn in metres, which is every builder's default. */
const METRE = cut();

/**
 * The blade hull: a faceted spar, full forward and narrowing aft to almost
 * nothing. `maxR` is the half-section amidships — keep it near a tenth of the
 * length, as the Clarion's 4 m on 75 m is.
 *
 * The rung's three are drawn on their own `profile` instead — the approved
 * models' `[x, r]` stations, four facets laid `flat` (`spar` below) — because
 * a port transcribes, and none of them is the fraction-of-length swell here.
 *
 * `ground` cuts that same table with a ridge down its back in place of the
 * press (`groundBlade`, #2272): `true`, or the hull's own `joins` and any of
 * `CUT`'s numbers. It returns the back, which `spine` and `finAndKeel` take
 * as `on`. `ground.hold` cuts a hold in place of a blade: a flank wall between
 * two chines and a flat belly, under the same ridge (`groundHold`, #2274).
 */
export function bladeBody(root, mat, opts) {
  const { bow, stern, maxR, facets, profile = null, flat, ground = null } = opts;
  if (ground) {
    if (!profile) throw new Error('bladeBody: a ground blade is cut from a table of stations');
    const own = ground === true ? {} : ground;
    if (own.hold) return groundHold(root, 'blade_hull', mat, { profile, facets, flat, ...own });
    return groundBlade(root, 'blade_hull', mat, { profile, facets, flat, ...own });
  }
  if (profile) return spar(root, 'blade_hull', mat, { profile, facets, flat });
  // The lofted body is round, so its count is the rule's at its fullest
  // section — ten on the Responsory's 4.6 m — unless a hull cuts a section.
  const sides = facets ?? METRE.round(maxR);
  const L = bow - stern;
  const at = (t) => stern + L * t;
  // Fine point aft, swelling a little forward of amidships, drawn down to a
  // narrow nose where the array takes over. The Clarion's own proportion.
  add(
    root,
    'blade_hull',
    loft(
      [
        [at(0), 0.0],
        [at(0.06), maxR * 0.3],
        [at(0.2), maxR * 0.62],
        [at(0.4), maxR * 0.9],
        [at(0.58), maxR],
        [at(0.76), maxR * 0.94],
        [at(0.9), maxR * 0.72],
        [at(1), maxR * 0.42],
      ],
      sides
    ),
    mat
  );
}

/**
 * The spine: a raised ridge along the back, its inlay, and — for a hull whose
 * block lights its spine at rest — the lit thread. `thread` is asked for,
 * never assumed, since #775: a lamp is a claim about SIG (gate 3), and the one
 * hull that inherited a thread from this option's old default drew it for two
 * passes against a block that puts its thread under way (the Responsory's
 * header). No Order hull lights its spine at rest today.
 *
 * Given a `profile` it is the rung's spine instead: a four-facet ridge lathed
 * on its own stations (`spar`), the inlay another (`spineInlay`) — drawn here
 * when `inlay` is given, or by the hull itself when something comes between
 * the two in the approved order, as the Reciter's lance does. `name` is for
 * a hull whose spine is interrupted — the Antiphon's landing deck cuts its
 * back in two, and the after ridge cannot be a second `blade_spine`.
 *
 * `ridge` is the ridge's finish where it is not the hull's alloy. On a
 * hull whose blade is pale alloy the ridge is shadow indigo, the accent
 * that reads against the body in value (docs/factions.md, the Knights'
 * value rule; #2033): every hull that calls this hands it over. Left unset
 * the ridge is `alloy`, as every one was until then.
 *
 * `on` is a ground blade's back (`bladeBody` with `ground`, #2272). With it
 * the same `profile` and `flat` draw a channel bedded in that back and not a
 * ridge at `y`, and `stones` sets cut stones where the `inlay`'s table ran,
 * each with a table in the `table` finish (`cutSpine`). `y` is not read: the
 * back says how high it is.
 */
export function spine(root, { alloy, ridge = alloy, crystal, seam, table }, opts) {
  const { from, to, y, thread = false, profile = null, flat, inlay = null } = opts;
  const { name = 'blade_spine', on = null } = opts;
  if (on) return cutSpine(root, { ridge, crystal, table }, on, opts);
  if (profile) {
    spar(root, name, ridge, { profile, y, flat });
    if (inlay) spineInlay(root, crystal, inlay);
    return;
  }
  const L = to - from;
  const c = (from + to) / 2;
  add(root, 'blade_spine', box(L, 1.6, 2.4), ridge, [c, y, 0]);
  add(root, 'spine_inlay', box(L * 0.94, 0.5, 0.9), crystal, [c, y + 0.9, 0]);
  if (thread)
    add(root, 'spine_thread', box(L * 0.7, 0.25, 0.35), seam, [c - L * 0.05, y + 1.22, 0]);
}

/**
 * The bow array: a faceted horn, its lip, the emitter crystal and its core —
 * and the standing glow, which rides the horn's *top* so the top-down bake can
 * see it. A glow inside the cone is invisible to gate 3.
 *
 * So is a core inside its crystal. The core is the crystal at half size,
 * and drawn on the crystal's own centre it is a lamp sealed in opaque
 * stone: the Responsory's was, from #531 to #645, and the audit named it on
 * every build. `coreLead` is how far the core's *tip* stands proud of the
 * crystal's: the core's centre comes forward by the quarter-radius that
 * levels the two tips and then by the lead, and because the two octahedra
 * are the same shape the core's forward faces then stand proud of the
 * crystal's by exactly the lead — the emitter's forward faces lit, which
 * is where a cone hull's light is, and the Clarion's own idiom: its core
 * (`emitter.core`) is a point 0.9 m proud of its crystal's tip. Left
 * unset, the core sits sealed on the crystal's centre, for a caller that
 * wants it so.
 */
export function bowArray(root, { alloy, crystal, seam, node }, opts) {
  const { from, to, r, y = 0, horn = null, lip = null, ridges = true, emitter = null } = opts;
  const { coreLead = null } = opts;
  const L = to - from;
  // The Clarion's array is the Responsory's said in the rung's forms: a horn
  // and a lip that are six-facet lathes on their own stations with a vertex on
  // the crown (`spar`), a lip that is lit, no ridges — its `hornSeams` are
  // drawn after this — and an emitter that is a crystal `point` rather
  // than a stood-up octahedron. Each is an option so that, given none, the
  // Responsory's array is exactly what it was.
  if (horn) spar(root, 'array_horn', alloy, { facets: 6, y, ...horn });
  else {
    // The same cone, its mouth stopped short of the lip's face (`rebate`).
    const short = L - REBATE_M;
    const mouth = r * (0.28 + 0.72 * (short / L));
    add(
      root,
      'array_horn',
      cyl(mouth, r * 0.28, short, 6),
      alloy,
      [from + short / 2, y, 0],
      [0, 0, -Math.PI / 2]
    );
  }
  if (lip) spar(root, 'array_lip', lip.mat ?? crystal, { facets: 6, y, ...lip });
  else
    add(
      root,
      'array_lip',
      cyl(r * 1.16, r * 1.16, 1.6, 6),
      crystal,
      [to - 0.8, y, 0],
      [0, 0, Math.PI / 2]
    );
  if (ridges) {
    add(root, 'array_ridge', box(L * 0.9, 0.5, 1.6), seam, [from + L / 2, y + r * 0.86, 0]);
    bothSides((side, sgn) =>
      add(root, `array_ridge_${side}`, box(L * 0.9, 0.4, 0.5), seam, [
        from + L / 2,
        y + r * 0.78,
        sgn * 1.5,
      ])
    );
  }
  if (emitter) {
    point(root, 'emitter_crystal', crystal, { y, ...emitter });
    point(root, 'emitter_core', node, { y, ...emitter.core });
    return;
  }
  add(
    root,
    'emitter_crystal',
    octa(r * 0.5),
    crystal,
    [to + r * 0.5, y, 0],
    [0, 0, Math.PI / 2],
    [1.4, 1, 1]
  );
  const coreX = coreLead == null ? to + r * 0.5 : to + r * 0.75 + coreLead;
  add(root, 'emitter_core', octa(r * 0.25), node, [coreX, y, 0], [0, 0, Math.PI / 2], [1.4, 1, 1]);
}

/**
 * A thin swept wing, port and starboard, with a lit outboard edge.
 *
 * `plate` lands an outline's second coordinate on **-z** (kit.mjs), so the
 * outline is drawn at `-sgn` to put the starboard plate at +z beside the
 * starboard edge. Written without the sign, `wing_p` and `wing_edge_p` sat
 * on opposite sides of the hull: invisible on a symmetric pair, and the
 * Reciter's three-part wing is where a bounds comparison stops agreeing
 * (#586).
 *
 * The rung's wings are given as an `outline` — the starboard half's plan,
 * `[x, z]` with z positive, drawn through `plan` so the side is the side it
 * names —
 * rather than parametrised, because each is a swept quadrilateral no
 * aft/chord/span form can say, and its `edge` is a second plan hugging the
 * tip rather than a box. `y` centres the plate. A `lamp` (the Reciter's) or a
 * `canard` (the Clarion's) is drawn *inside* each side's group, because the
 * approved files write the +z three — `wing_s wing_edge_s canard_s`, since
 * #642 turned the names round — before the port three and `check.mjs`
 * compares in order; `name` and `edgeName` are for the
 * Cantus, whose wings are guard blades. `edge.mat` is for an edge the block
 * lights only under way — the Lance's guard edges, which carry the seam's
 * unlit finish (`ink.satinSeam`, models-plan.md §3.2 rule 2) — and
 * is the crystal otherwise, as `bowArray`'s `lip.mat` is. Given no outline,
 * the Responsory's wing is exactly what it was.
 *
 * The Chorister's guards and canards are the same pairs without an edge —
 * `edge` left out draws none — and `seated` (see `plane`) stands each plate
 * on its node's height as the early pass did; the canard takes its own
 * `seated` if it says so, and the wing's otherwise (#649).
 *
 * `ground` grinds the same outlines to an edge in place of extruding them,
 * and cuts the `edge` plan as a long stone (`cutWings`, #2272): `true`, or
 * any of `CUT.wing`'s numbers. `t` is not read by it, and `lamp` and `seated`
 * are not drawn: no hull that asks for them is ground yet.
 */
export function wings(root, { alloy, crystal, seam }, opts) {
  const { aft, fwd, inner, outer, tipChord = 8.5, t = 0.9 } = opts;
  const { outline = null, y = t, edge = null, lamp = null, canard = null, name = 'wing' } = opts;
  const { edgeName = `${name}_edge`, seated = false } = opts;
  if (opts.ground) return cutWings(root, { alloy, crystal, seam }, opts);
  bothSides((side, sgn) => {
    if (outline) {
      const blade = edge ? rebate(outline, edge.outline) : outline;
      plane(root, `${name}_${side}`, alloy, { outline: blade, t, y, seated }, sgn);
      if (edge) plane(root, `${edgeName}_${side}`, edge.mat ?? crystal, edge, sgn);
      if (lamp)
        add(root, `${name}_lamp_${side}`, box(...lamp.size), seam, [lamp.x, lamp.y, sgn * lamp.z]);
      if (canard) plane(root, `canard_${side}`, alloy, { seated, ...canard }, sgn);
      return;
    }
    const tip = [aft + 0.025 * tipChord, aft + 0.975 * tipChord];
    const panel = rebate(
      [
        [aft, inner],
        [aft, outer],
        [aft + tipChord, outer],
        [fwd, inner],
      ],
      [
        [tip[0], outer],
        [tip[1], outer],
        [tip[1], outer - 0.8],
        [tip[0], outer - 0.8],
      ]
    );
    add(
      root,
      `wing_${side}`,
      plate(
        panel.map(([x, z]) => [x, -sgn * z]),
        t
      ),
      alloy
    );
    add(root, `wing_edge_${side}`, box(tipChord * 0.95, t * 1.5, 0.8), crystal, [
      aft + tipChord / 2,
      0,
      sgn * (outer - 0.4),
    ]);
  });
}

/** A small forward wing — the Clarion's canard, smaller and unlit. Drawn at `-sgn`, as `wings` is. */
export function canards(root, alloy, { from, to, inner, outer, t = 0.7 }) {
  bothSides((side, sgn) =>
    add(
      root,
      `canard_${side}`,
      plate(
        [
          [to, -sgn * inner],
          [to, -sgn * outer],
          [from, -sgn * (outer - 1.5)],
          [from, -sgn * inner],
        ],
        t
      ),
      alloy,
      [0, 0, 0]
    )
  );
}

/**
 * The vertical blades: a dorsal fin above and, but for the Cantus, a keel
 * below; `t` is the blade's thickness. Given `fin.outline` — its plan,
 * `[x, z]` in the file's own order — the fin is instead a plate stood on
 * its base and extruded `fin.height` up from `fin.y` (`plane`, seated): the
 * early pass's Chorister raised its fin from a plan rather than boxing it,
 * twelve unshared triangles where a box has twelve indexed, and a port keeps
 * the buffer (chorister-hadron.glb, #649).
 *
 * The fin is pale alloy, and on every hull built with `spine` it stands
 * inside the spine's plan — 0.5 to 2.5 m wide through the fin's stations,
 * under a fin 0.25 to 0.8 m wide. While those spines were alloy the albedo
 * map showed it as spine and the height map alone as a fin, 46 to 100
 * levels of 255 above the spine a metre beside it, and the approved exports
 * read the same way (the Chorister's 0.66 m fin on a 1.0 m spine; the
 * Responsory's runs 4.5 m past its box spine, the one stretch of fin an
 * albedo shows). Since #2033 the ridge under it is shadow indigo on every
 * such hull, and on the Chorister's spar, so the fin shows on it as a pale
 * line in the albedo map too.
 *
 * `on` is a ground blade's back (#2272). With it the two boxes are read for
 * their stations and their far ends, and each is a thin raked blade rooted in
 * the hull (`cutFinAndKeel`). `cut` passes any of `CUT.fin`'s numbers, and the
 * keel takes them too but for its tip, which is `CUT.keel`'s; `cut.keel`
 * passes any for the keel alone.
 */
export function finAndKeel(root, alloy, { fin, keel = null, t = 0.6, on = null, cut: own }) {
  if (on) return cutFinAndKeel(root, alloy, { fin, keel, t, on, cut: own });
  if (fin.outline) {
    const { outline, height, y } = fin;
    plane(root, 'dorsal_fin', alloy, { outline, t: height, y, seated: true }, 1);
  } else add(root, 'dorsal_fin', box(fin.length, fin.height, t), alloy, [fin.x, fin.y, 0]);
  if (keel) add(root, 'keel', box(keel.length, keel.height, t), alloy, [keel.x, keel.y, 0]);
}

/**
 * The stern: the drive, its crystal ring, and the one mark astern.
 *
 * The Responsory's drive is a six-sided shadow-indigo frustum with a ring —
 * the defaults. The rung's three end in a crystal point instead: four
 * `facets`, no `taper`, no `ring`, cut in `mat` crystal — and each marks its
 * stern in its own way (`mark`: a name, a material, a size and a place) or,
 * the Cantus, not at all (`mark: null`). `y` lifts the prism off the hull
 * axis, for a drive that sits in the spine rather than in the tail (the
 * Antiphon); every other Order hull leaves it on the axis. `mark.pitch` lays
 * the mark on a crown that slopes — the Tocsin's bell rises 14° up its
 * rim band where the mark sits, and a level box there is buried at one
 * end and floating at the other; every other Order hull's crown is level
 * under its mark and leaves it at 0, which writes the rotation it always
 * had.
 *
 * `mark.on` names the part the mark lies on — the drive prism, the hull's
 * back — and the mark is dropped onto it from its own station, its
 * underside on the facet under it and tilted with it (kit.mjs `seat`,
 * `drop`), so the facet's slope is its pitch and `mark.pitch` is not
 * read. The Reciter's seam hung 0.93 m over its hull abaft the spine's
 * end and the Responsory's mark 1.28 m over its prism, and the resting
 * measure named both (#907); the Tocsin lays its mark by `pitch` and
 * passes no `on`, as every drive did before.
 */
export function drive(root, { shadow, crystal, node }, opts) {
  const { x, r, facets = 6, taper = 0.34, length = r * 3.4, mat = shadow, ring = true } = opts;
  const { mark = {}, y = 0 } = opts;
  add(root, 'drive_prism', cyl(r, r * taper, length, facets), mat, [x, y, 0], [0, 0, Math.PI / 2]);
  if (ring)
    add(
      root,
      'drive_ring',
      cyl(r * 1.1, r * 1.1, 1, 6),
      crystal,
      [x + r * 1.6, 0, 0],
      [0, 0, Math.PI / 2]
    );
  if (mark) {
    const { name = 'stern_mark', mat: lit = node, size = [0.6, 0.6, 1.4], pitch = 0 } = mark;
    const { x: markX = x - r * 0.6, y: markY = r * 1.4, on = null } = mark;
    const laid = on
      ? seat(root, on, [markX, markY, 0], { stand: size[1] / 2, drop: true })
      : { at: [markX, markY, 0], rot: [0, 0, pitch] };
    add(root, name, box(...size), lit, laid.at, laid.rot);
  }
}

/**
 * A resonator ring in its cradle — the Responsory's own part, kept here
 * because it is an Order form (a tuned instrument, bilaterally paired) and the
 * next Order hull that listens across the beam should reuse it rather than
 * redraw it.
 *
 * The ring is cold. Its block says so of the resting state — "the bow array
 * holding a low standing glow and the rings cold" — and the resting state is
 * the one the chart bakes and gate 3 calibrates. From #531 to #645 each ring
 * carried a `ring_core` besides: a torus of `resonance_node` at the inner
 * ring's own radius with a tube half the inner ring's, so it lay sealed
 * inside the crystal — 280 triangles a side the kit's light audit scored at
 * no plan area and named on every build, and that the bake's rasteriser
 * still caught a tangent sliver of, seven pixels at 7/255 on each ring of
 * the shipped emissive map: a faint glow on the rings in the resting map,
 * which is the one thing the block refuses. It could not be lifted into
 * view without refusing it outright, so #645 took the two out.
 *
 * Both rings are round and take the rule's count at their outer radius
 * (#919): twelve on the Responsory's alloy ring and ten on the crystal
 * inside it, where both were twenty-eight. The alloy tube is the rule's too,
 * four at 0.87 m where it was eight; the crystal's is the Order's hexagonal
 * section, as it was, and so is the stay.
 *
 * `arm` bears each cradle on the hull (#2314). From #531 the cradle was a box
 * placed beside the body by its own numbers, and on the Responsory it stood
 * in open water, held by nothing. The arm is a ground blade in the wings'
 * own section (`cutWing`), so it is the hull's shoulder and no strut: `on`
 * the back it grows from, `chord` its two chords in metres, at the chine and
 * at the cradle, about the ring's station, `y` its plane, and `ground` any
 * of `CUT.wing`'s numbers. Its root is carried in under the skin as a wing's
 * is, from `root` if the hull passes one (`cutWings`), and its far end stands
 * `bed` metres inside the cradle's inboard face. An arm whose end the cradle
 * does not cover, or that stops short of it, or that stands into the lip over
 * it, is refused. So is one with under 0.5 m of water to cross: a cradle the
 * flank already bears is told to go without, and one that stands clear of it
 * to move in or out. Left unset, no arm is drawn, as none was.
 */
export function resonatorRing(root, { shadow, alloy, crystal }, opts) {
  const { x, y, z, r, cant, arm = null } = opts;
  const tube = r * 0.15;
  const inner = { r: r * 0.74, tube: 0.35 };
  const cradle = { size: [r * 1.7, 1.5, r * 0.9], at: [x, y - 1.9, z * 0.72] };
  const lip = { size: [r * 1.8, 0.4, r * 1.0], at: [x, y - 1.1, z * 0.72] };
  bothSides((side, sgn) => {
    add(root, `ring_cradle_${side}`, box(...cradle.size), shadow, [
      cradle.at[0],
      cradle.at[1],
      sgn * cradle.at[2],
    ]);
    add(root, `cradle_lip_${side}`, box(...lip.size), alloy, [
      lip.at[0],
      lip.at[1],
      sgn * lip.at[2],
    ]);
    add(
      root,
      `resonator_ring_${side}`,
      torus(r, tube, METRE.round(tube), METRE.round(r + tube)),
      alloy,
      [x, y + r * 0.7, sgn * z],
      [sgn * cant, 0, 0]
    );
    add(
      root,
      `ring_inner_${side}`,
      torus(inner.r, inner.tube, 6, METRE.round(inner.r + inner.tube)),
      crystal,
      [x, y + r * 0.7, sgn * z],
      [sgn * cant, 0, 0]
    );
    add(
      root,
      `ring_stay_${side}`,
      cyl(0.35, 0.35, r * 0.9, 6),
      alloy,
      [x, y + r * 0.1, sgn * (z - 1.3)],
      [sgn * cant, 0, 0]
    );
  });
  if (arm) ringArms(root, alloy, { x, cradle, lip, ...arm });
}

/**
 * The two arms of `resonatorRing` (#2314): `ring_arm_s` and its mirror, drawn
 * by `cutWings` from a plan of four corners, so the section, the knife edges
 * and the root under the skin are a wing's. The plan narrows from `chord[0]`
 * at the chine to `chord[1]` at its far end, the same either side of the
 * ring's station: a ring is one instrument on one station, and an arm swept
 * like a wing would read as a third pair of them.
 */
function ringArms(root, alloy, opts) {
  const { x, cradle, lip, on, chord, y, bed = 0.3, ground = true, name = 'ring_arm' } = opts;
  const { root: inner = null } = opts;
  const face = cradle.at[2] - cradle.size[2] / 2;
  const [chine, far] = [on.halfBeam(x), face + bed];
  // The water is measured to the cradle's face, not to the arm's bedded end: a
  // cradle 0.1 m off the chine was told to go without an arm, and floated. And
  // it is measured at the cradle's own height: the chine is the widest line of
  // the hull, and over it the flank has fallen inboard, so a cradle inside the
  // chine in plan can still stand in open water.
  const water = face - chine;
  if (water < 0.5) {
    const [floor, roof] = [-1, 1].map((sgn) => cradle.at[1] + (sgn * cradle.size[1]) / 2);
    const met = [-1, -0.5, 0, 0.5, 1].some((k) => {
      const at = x + (k * cradle.size[0]) / 2;
      const [skin, belly] = [on.height(at, face), on.belly(at, face)];
      return skin != null && belly != null && skin > floor + 0.02 && belly < roof - 0.02;
    });
    if (met)
      throw new Error(
        `${name}: the cradle's inboard face at z ${face.toFixed(2)} stands in the hull's flank, ` +
          'which bears it — there is no water for an arm to cross; draw the ring without one'
      );
    throw new Error(
      `${name}: the cradle's inboard face at z ${face.toFixed(2)} stands ` +
        `${Math.abs(water).toFixed(2)} m ${water > 0 ? 'off' : 'inside'} the hull's chine at ` +
        `${chine.toFixed(2)} and clear of its flank, with too little water for a blade — move ` +
        "the ring in until the skin at that face reaches the cradle's floor at y " +
        `${floor.toFixed(2)}, or out to 0.5 m of water`
    );
  }
  // An end at the face or short of it was built in silence, and bore nothing.
  if (bed < 0.05)
    throw new Error(
      `${name}: its end stands ${bed.toFixed(2)} m inside the cradle's inboard face, and an arm ` +
        'that stops at the face or short of it bears nothing — give `bed` 0.05 m or more'
    );
  const outline = [
    [x - chord[0] / 2, chine],
    [x + chord[0] / 2, chine],
    [x + chord[1] / 2, far],
    [x - chord[1] / 2, far],
  ];
  const { blade } = cutWings(root, { alloy }, { name, outline, y, on, ground, root: inner });
  // The arm bears on the cradle only if the box covers its whole end, and
  // clears the lip only if it passes under it: read across the chord at the
  // cradle's face, and under the lip's edge, which stands inboard of it.
  const [floor, roof] = [-1, 1].map((sgn) => cradle.at[1] + (sgn * cradle.size[1]) / 2);
  const soffit = lip.at[1] - lip.size[1] / 2;
  const eave = lip.at[2] - lip.size[2] / 2;
  const half = (z) => (chord[0] + ((chord[1] - chord[0]) * (z - chine)) / (far - chine)) / 2;
  if (half(face) > cradle.size[0] / 2 - 0.05)
    throw new Error(
      `${name}: it is ${(2 * half(face)).toFixed(2)} m long at the cradle's inboard face, and the ` +
        `cradle ${cradle.size[0].toFixed(2)} — shorten \`chord\``
    );
  for (const [z, low, top, what] of [
    [face, floor, Math.min(roof, soffit), "the cradle's inboard face"],
    [eave, -Infinity, soffit, "the lip's inboard edge"],
  ])
    for (let k = 0; k <= 16; k++) {
      const at = x + (k / 8 - 1) * half(z);
      const { over, under } = blade.skin(at, z);
      if (y + over > top - 0.02 || y - under < low + 0.02)
        throw new Error(
          `${name}: at ${what}, x ${at.toFixed(2)}, it stands from y ${(y - under).toFixed(2)} to ` +
            `${(y + over).toFixed(2)}, and what covers it there runs ` +
            `${Number.isFinite(low) ? `from ${low.toFixed(2)} ` : ''}to ${top.toFixed(2)} — ` +
            'move `y`, or lessen `ground.rise`'
        );
    }
}

/**
 * Tight ceramic panel seams — "the Order builds nothing bare". `mat` is the
 * finish the body under them is not: shadow indigo on the Responsory's
 * alloy blade since #2033, alloy on an indigo one until then.
 */
export function panelSeams(root, mat, { from, to, count, halfBeam }) {
  bothSides((side, sgn) => {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      add(root, `panel_seam_${side}${i}`, box(0.3, 2.2, 0.3), mat, [
        from + (to - from) * t,
        0,
        sgn * halfBeam * (1 - t * 0.35),
      ]);
    }
  });
}

/**
 * A plate in the kit's `plan` frame — centred on y = 0, `[x, z]` as given —
 * with `holes` cut through it, which `plate` and `plan` cannot do. A well
 * let into a deck is a hole with a floor under it, and the Order's landing
 * deck is three of them; a raised coaming would say "landing pad", and the
 * block says "let into". The geometry is `plan`'s own extrude-then-turn, so
 * a hole's outline lands on the same side its points name.
 *
 * A hole is handed to three counter-clockwise whichever way its points were
 * listed. `ExtrudeGeometry` wants the outline clockwise and its holes the
 * other way, and turns a clockwise hole round only inside the branch that
 * turns a counter-clockwise outline, so a clockwise hole in an outline
 * already clockwise is extruded as given and its walls face into the plate.
 * The material is single-sided, so a well's far wall was culled and the
 * well read as a hole with no side: the Offertory's flight deck and both
 * cradle rims, the Antiphon's landing deck and the Harvester's starboard
 * bay frame (#2187). A port and a starboard copy differed because mirroring
 * z turns a loop the other way. Only the order of a hole's points changes,
 * and only for a hole that was wrong, so no corner moves.
 */
function wellPlate(outline, holes, t) {
  const path = (pts, into) => {
    pts.forEach(([x, z], i) => (i === 0 ? into.moveTo(x, -z) : into.lineTo(x, -z)));
    into.closePath();
    return into;
  };
  const shape = path(outline, new THREE.Shape());
  for (const h of holes) {
    const clockwise = THREE.ShapeUtils.isClockWise(h.map(([x, z]) => new THREE.Vector2(x, -z)));
    shape.holes.push(path(clockwise ? [...h].reverse() : h, new THREE.Path()));
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, steps: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -t / 2, 0);
  return geo;
}

/**
 * A landing deck let into a hull's back — the Antiphon's, "a wide three-bay
 * landing deck let into its back" (docs/asset-prompts-3d.md, Block 3). One
 * faceted plate, `outline` in plan and `t` thick with its top at `y`, laid
 * over the blade's crown so the crown vanishes under it; each of `bays` is a
 * rectangle `[length, width]` about `[x, z]` cut clean through the plate,
 * with a `floor` plate of its own `t` under the hole at `floor.y`, so the
 * bay is a well `y - floor.y` deep. The deck is `deck` and the floors
 * `floor`, two finishes a step apart, because a well has to read at sprite
 * scale by value (Block 2b rule 2) and a lit pad is a state the resting bake
 * never shows (models-plan.md §3.2). The Antiphon hands over pale alloy for
 * the deck and shadow indigo for the floors: a deck is body, and "pale
 * alloy is the body" (docs/factions.md, the Knights' value rule; #2033).
 * Until then the two were the other way round, a shadow deck over pale
 * floors. A bay named `p` or `s` is placed on that side by its own `z`, and
 * its floor is drawn in `bothSides` order like every other Order pair:
 * starboard first.
 */
export function landingDeck(root, { deck, floor: floorMat }, { outline, y, t, bays, floor }) {
  const rect = ({ x, z, size: [l, w] }) => [
    [x + l / 2, z - w / 2],
    [x + l / 2, z + w / 2],
    [x - l / 2, z + w / 2],
    [x - l / 2, z - w / 2],
  ];
  add(root, 'landing_deck', wellPlate(outline, bays.map(rect), t), deck, [0, y - t / 2, 0]);
  for (const bay of bays)
    add(root, `bay_floor_${bay.name}`, plan(rect(bay), floor.t), floorMat, [0, floor.y, 0]);
}

/**
 * A resonator ring lying flat around a deck — the Antiphon's, "a crystal
 * resonator ring around the deck that is the grant made visible". The
 * Responsory's `resonatorRing` is a mirrored pair of canted shoulders
 * standing off the spine; this is one ring on its side about a vertical
 * axis at `[x, z]`, its underside resting on the deck at `y`: the alloy ring
 * of radius `r` and tube `tube`, and the crystal `inner` inside it, each
 * the rule's count in section and round (#919) — four and twelve on the
 * Antiphon's, where the file had eight and twenty-eight — unless `segments`
 * says otherwise for both. The names are the
 * Responsory's without a side, because a ring on the centreline has none.
 *
 * It is cold for the reason the Responsory's are: the crystal is a `clad`
 * finish, never a lamp, because the block flares the ring "when the deck
 * opens" and the resting bake is the state the chart shows (models-plan.md
 * §3.2, the Responsory's header for the cores that were sealed in it).
 */
export function deckRing(root, { alloy, crystal }, opts) {
  const { x, y, z = 0, r, tube, inner, segments = null } = opts;
  const flat = [Math.PI / 2, 0, 0];
  const ringOf = (R, t) => torus(R, t, METRE.round(t), segments ?? METRE.round(R + t));
  add(root, 'resonator_ring', ringOf(r, tube), alloy, [x, y + tube, z], flat);
  add(
    root,
    'ring_inner',
    ringOf(inner.r, inner.tube),
    crystal,
    [x, y + inner.tube, z],
    flat
  );
}

/**
 * A pair of navigation marks on a hull, flat on an upward face — the
 * Responsory's two abaft its rings, as a builder: `crystal_seam` boxes of
 * `size` at `[x, y, ±z]`, starboard first. The one light the band table
 * licenses at every SIG ("navigation marks only"), so the one light a quiet
 * Order hull carries besides its bow. `navMarks`, in the structures section
 * below, is the Sentinel Turret's spheres and is not this.
 */
export function navMarkPair(root, seam, { x, y, z, size = [1.6, 0.3, 0.5] }) {
  bothSides((side, sgn) => add(root, `nav_mark_${side}`, box(...size), seam, [x, y, sgn * z]));
}

/* --------------------------------------------------------------------------
 * The rung's three — the Clarion, the Cantus and the Reciter (#586). Their
 * approved models share a construction the Responsory does not use: every
 * body, spar and crystal is an open lathe of few facets laid flat (`spar`),
 * every point is a four-sided pyramid (`point`), and every wing is its own
 * plan. The builders below are read off those three binaries and take their
 * numbers as parameters; the next Order hull composes from them.
 * ------------------------------------------------------------------------ */

/**
 * A faceted lathe along X — the section every Order spar and crystal is cut
 * to. `profile` is the approved model's own `[x, r]` stations; `facets` sides
 * with the first seam half a facet round from the beam (kit.mjs `loft`), so
 * four facets sit on a flat and six carry a vertex on the crown; `flat` is
 * `[height, beam]` as multiples of the lathe radius. `[0.55, 1.5]` is a square
 * on its corner pressed into the blade every rung hull is, and the reason
 * none of them reads as a tube from above.
 *
 * `x` places the spar along the hull. The rung's three draw every station
 * absolute and leave it at 0; the Chorister's three segments are one spar
 * drawn at three stations, its own profile about its own middle, and each
 * node carries the station (chorister-hadron.glb, #649). `z` is for a spar
 * off the centreline — the Slipway's two blade halls stand 54 m out either
 * side of the slip (#652); every hull leaves it at 0.
 *
 * A station may carry a third number, the height of the spar's axis there
 * in metres above `y`, and the lathe is sheared to follow it: each ring is
 * lifted whole, so every face is still a plane and the section is still the
 * section. It is how a ridge runs down a crown that falls — the Antiphon's
 * after spine, from under its deck's tail down onto its drive (#897) — where
 * a level axis leaves the ridge under the skin at one end or floating over
 * it at the other. Left off, the axis is level at `y`, as every other spar's.
 */
export function spar(root, name, mat, { profile, facets = 4, x = 0, y = 0, z = 0, flat = [1, 1] }) {
  const geo = loft(profile, facets, Math.PI / facets);
  if (profile.some((station) => station.length > 2)) shear(geo, profile, flat[0]);
  return add(root, name, geo, mat, [x, y, z], [0, 0, 0], [1, flat[0], flat[1]]);
}

/**
 * Lift each ring of a lathe by its station's axis height, and carry three's
 * own normals through the shear. A lathe's vertices lie on its stations
 * (kit.mjs `loft` puts a station's x on X), so a ring is its station's x; the
 * lift is divided by the press the node's scale applies, so a profile reads
 * in metres either way. A shear's normals go by its inverse transpose —
 * n.x − s·n.y at the ring's slope s, then unit length — and at an interior
 * station s is the chord's, from the station before to the one after: three
 * blends an interior normal from its two segments' by their length, which is
 * the chord's normal, so the chord's slope is what turns it into the sheared
 * chord's exactly (a mean of the two grades is 7.5° off on a kinked axis, at
 * review). Recomputing them from the faces is not the same
 * thing: on an indexed lathe the triangles a vertex touches depend on which
 * diagonal each quad was split along, so the two sides come out different
 * and the ridge lights lopsided under the conn view's key light, against
 * the one rule this navy has before any other (#897, at review).
 */
function shear(geo, profile, press) {
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const lift = (k) => (profile[k][2] ?? 0) / press;
  const grade = (a, b) => (lift(b) - lift(a)) / (profile[b][0] - profile[a][0]);
  const last = profile.length - 1;
  const slope = (k) =>
    k === 0 ? grade(0, 1) : k === last ? grade(last - 1, last) : grade(k - 1, k + 1);
  for (let i = 0; i < pos.count; i++) {
    const at = pos.getX(i);
    const k = profile.findIndex(([x]) => Math.abs(x - at) < 1e-4);
    if (k < 0) throw new Error(`spar: a ring at x ${at} is on no station`);
    pos.setY(i, pos.getY(i) + lift(k));
    const nx = nor.getX(i) - slope(k) * nor.getY(i);
    const ny = nor.getY(i);
    const nz = nor.getZ(i);
    const l = Math.hypot(nx, ny, nz) || 1;
    nor.setXYZ(i, nx / l, ny / l, nz / l);
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
}

/**
 * A crystal point: a four-sided pyramid `length` long on a square base of
 * half-diagonal `r`, laid along the hull with its tip forward. The rung's
 * emitter and its core, the muzzle, the bow prism and the drive are all this
 * shape; the Cantus's apex is the same pyramid stood on its base.
 *
 * `tipUp` is the early pass's cut of the same point: born with its apex on
 * +y (`cyl(0, r, …)`) and laid forward by -π/2, where the rung's three are
 * born apex-down and laid by +π/2. The eight triangles land on the same
 * vertices with the same winding either way — only the buffer's order
 * differs — and the Chorister's bow and drive prisms keep the file's
 * (chorister-hadron.glb, #649), because a port reproduces the buffer.
 */
export function point(root, name, mat, { x, y = 0, r, length, tipUp = false }) {
  if (tipUp) return add(root, name, cyl(0, r, length, 4), mat, [x, y, 0], [0, 0, -Math.PI / 2]);
  return add(root, name, cyl(r, 0, length, 4), mat, [x, y, 0], [0, 0, Math.PI / 2]);
}

/**
 * A thin plane from its starboard plan `outline`, `t` thick, centred at `y`,
 * drawn on `sgn`'s side. `seated` stands it on y = 0 instead — the slab from
 * 0 to `t` — which is where the early pass left the Chorister's five plates,
 * their node carrying the height (chorister-hadron.glb, #649). The mirrored
 * side comes out exactly as that file has it, and for a reason worth
 * knowing: `plan` closes its path, so the outline reaches ExtrudeGeometry
 * with its first point repeated, and a mirrored outline — now
 * counter-clockwise — is reversed *before* that duplicate is dropped, so the
 * `_p` contour keeps the `_s` contour's first point and walks the other
 * way. The approved plates were built through the same call, and a port
 * that wrote the mirrored points by hand would re-cut every lid.
 */
function plane(root, name, mat, { outline, t, y, seated = false }, sgn) {
  const geo = plan(
    outline.map(([x, z]) => [x, sgn * z]),
    t
  );
  if (seated) geo.translate(0, t / 2, 0);
  return add(root, name, geo, mat, [0, y, 0]);
}

/**
 * Lit seams ringing the bow horn: `count` boxes of `length` by `section`
 * (`[height, width]`) on an ellipse `halfHeight` by `halfBeam` about the
 * horn's axis at `x`, `y`. Seam 0 sits `phase` radians round from the crown
 * toward starboard and the rest follow at equal steps the other way — the order
 * the approved Clarion numbers its own. Each is rolled by its own bearing —
 * tangent to the horn's unpressed circle there, which on the pressed horn
 * lies flat on a facet only where that facet's normal is the bearing: the
 * Clarion's upper facets face 22° off the crown, so its seams at ±20° sit
 * 2° off theirs and those at ±40° 18° off, and a ridge seam straddles two
 * facets and lies flat on neither, as the approved ring's always did — and
 * runs straight along the horn, so a set on mirrored bearings mirrors
 * across the centre plane: the seam at bearing `a` is the seam at `-a`
 * rolled the other way, and one on the crown or the keel is its own
 * mirror. The approved Clarion turned every seam a further 0.17 rad about its
 * own radial axis, the same way round, so the ring spiralled and no seam had
 * a partner — the one part of the three ported Order hulls that broke Block
 * 2's "precise bilateral symmetry" (#640). The prose is canonical, so that
 * yaw is not an option here on purpose: this module is the Order's, and a
 * ring is a thing it cannot draw unmirrored.
 *
 * `bearings` places the seams explicitly instead — radians from the crown,
 * starboard positive, in the order the caller numbers them — for a horn
 * whose seams are not a ring. The Clarion's six ride the horn's upper half
 * since #890, three mirrored pairs at ±20°, ±40° and ±60°: a ring of six
 * round a six-facet horn puts three under it, where the top-down chart
 * never sees them (models-plan.md §3.2, rule 5), and the block's resting
 * clause lights every one. Left unset, the ring is what it always was.
 */
export function hornSeams(root, mat, opts) {
  const { x, y = 0, length, section, halfHeight, halfBeam, count = 6, phase = 0 } = opts;
  const { bearings = null } = opts;
  const ring = Array.from({ length: count }, (_, i) => phase - (i * 2 * Math.PI) / count);
  (bearings ?? ring).forEach((a, i) => {
    add(
      root,
      `horn_seam_${i}`,
      box(length, section[0], section[1]),
      mat,
      [x, y + halfHeight * Math.cos(a), halfBeam * Math.sin(a)],
      [a, 0, 0]
    );
  });
}

/** The inlay alone: the crystal run let into the spine's top, a four-facet lathe like the spine it rides. */
export function spineInlay(root, crystal, { profile, y, flat }) {
  return spar(root, 'spine_inlay', crystal, { profile, y, flat });
}

/**
 * The lance: the Reciter's forward run, and the one Order weapon that is not
 * a cone. The `needle` is a four-facet spar drawn out to a point, the `rail` a
 * lit bar let into its top, the `crystal` a second spar amidships along it,
 * the `seams` a lit pair either side, and the `muzzle` a crystal point on the
 * end. It lives here rather than in the hull because the next Knight hull is
 * the Lance, whose block asks for "nothing of the Lance's chevron or the
 * Reciter's needle" — the two are told apart by construction only if the
 * needle is a shape the module draws.
 */
export function lance(root, ink, { needle, rail, crystal, seams, muzzle }) {
  spar(root, 'lance', ink.alloy, needle);
  add(root, 'lance_rail', box(rail.length, rail.section[0], rail.section[1]), ink.seam, [
    rail.x,
    rail.y,
    0,
  ]);
  spar(root, 'lance_crystal', ink.crystal, crystal);
  bothSides((side, sgn) =>
    add(root, `lance_seam_${side}`, box(seams.length, seams.section[0], seams.section[1]), ink.seam, [
      seams.x,
      seams.y,
      sgn * seams.z,
    ])
  );
  point(root, 'muzzle', ink.node, muzzle);
}

/** The four quadrants of a hull as `[sx, sz]`, in the order the approved Cantus numbers its cradle. */
const QUADRANTS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/**
 * A resonance node standing on the hull in a four-legged cradle — the Cantus,
 * "a resonance node on a hull" (docs/asset-prompts-3d.md, Block 3). Two
 * flattened lozenges (`lower`, `upper`: four-facet spars) make the crystal, a
 * point stands at its `apex`, and four legs run down to feet on the flanks,
 * strut then foot a quadrant at a time — each a six-facet rod tapering from
 * `r[0]` at the node to `r[1]` at the foot. Two lit `spineSeams` sit on the
 * spine fore and aft of it, and four lit `ridges` run down its shoulders
 * last — the order the approved model writes and the order `check.mjs` holds.
 *
 * Three things here are the approved binary's own geometry, transcribed and
 * not corrected, because a port is not where a shape gets decided (#594
 * straightened the first of them to bilateral, and that was the decision
 * that closed it): the legs lean as Euler angles, `lean` about X and then
 * about Z, so none lands on a diagonal; each ridge is turned `yaw` about Y
 * and then dipped `pitch` (Y then X), which is not a diagonal either; and the
 * aft pair carries that pitch with its sign reversed, so where the forward
 * ridges fall outboard from the apex the aft ones *rise* toward the flank.
 *
 * `spineSeams.on` is a seam's rest by name — `{ fore: parts }`, `{ aft:
 * parts }`, or both — and a seam named there is dropped onto those parts
 * from its own station, its underside on the spine's facet and tilted
 * with it (kit.mjs `seat`, `drop`); one not named keeps the file's
 * station. By name rather than for both, because the Cantus's two do not
 * rest alike: its forward seam hung 0.39 m over the spine and its after
 * seam passes through the dorsal fin, which the resting measure reads as
 * resting (#907), and a rule that seats both would move the one that
 * already rests.
 */
export function resonanceNode(root, ink, { lower, upper, apex, cradle, spineSeams, ridges }) {
  spar(root, 'node_lower', ink.crystal, lower);
  spar(root, 'node_upper', ink.crystal, upper);
  add(root, 'node_apex', cyl(0, apex.r, apex.length, 4), ink.seam, [0, apex.y, 0]);
  QUADRANTS.forEach(([sx, sz], i) => {
    add(
      root,
      `cradle_strut_${i}`,
      cyl(cradle.r[0], cradle.r[1], cradle.length, 6),
      ink.alloy,
      [sx * cradle.at[0], cradle.at[1], sz * cradle.at[2]],
      [-sz * cradle.lean, 0, sx * cradle.lean]
    );
    add(root, `cradle_foot_${i}`, box(...cradle.foot.size), ink.shadow, [
      sx * cradle.foot.at[0],
      cradle.foot.at[1],
      sz * cradle.foot.at[2],
    ]);
  });
  for (const [end, sgn] of [
    ['fore', 1],
    ['aft', -1],
  ]) {
    const station = [sgn * spineSeams.x, spineSeams.y, 0];
    const on = spineSeams.on?.[end];
    const laid = on
      ? seat(root, on, station, { stand: spineSeams.section[0] / 2, drop: true })
      : { at: station };
    add(
      root,
      `seam_${end}`,
      box(spineSeams.length, spineSeams.section[0], spineSeams.section[1]),
      ink.seam,
      laid.at,
      laid.rot
    );
  }
  QUADRANTS.forEach(([sx, sz], i) => {
    const ridge = add(root, `node_ridge_${i}`, box(...ridges.size), ink.node, [
      sx * ridges.at[0],
      ridges.at[1],
      sz * ridges.at[2],
    ]);
    const yaw = sx * (sz > 0 ? ridges.yaw : Math.PI - ridges.yaw);
    ridge.rotation.set(sx * ridges.pitch, yaw, 0, 'YXZ');
  });
}

/**
 * The Cantus's bow: a plain alloy point where the Clarion has its horn, and
 * one navigation mark abaft it. `mark.on` names what the mark lies on, and
 * the mark is dropped onto it from its own station, its underside on the
 * facet under it and tilted with it (kit.mjs `seat`, `drop`); without it
 * the mark is at the file's `[x, y]`. The Cantus passes its hull: the
 * mark's station is abaft the prism's base, over the hull's back, and the
 * prism's own section is a diamond with a ridge on the crown, where a box
 * dropped takes one facet's 45° of roll — the one thing a centreline mark
 * on an Order hull cannot do (#907).
 */
export function bowPrism(root, { alloy, seam }, { x, r, length, mark }) {
  point(root, 'bow_prism', alloy, { x, r, length });
  const station = [mark.x, mark.y, 0];
  const laid = mark.on
    ? seat(root, mark.on, station, { stand: mark.size[1] / 2, drop: true })
    : { at: station };
  add(root, 'nav_bow', box(...mark.size), seam, laid.at, laid.rot);
}

/**
 * A strip `w` wide hugging the edge `a`→`b` of a plan, on the side of
 * `toward`: the edge line itself, drawn in by `cut` at each end, and the
 * inner line parallel to it, drawn in by `inset` at each end. A strip that
 * hugs an edge all the way to a point has to pull its inner corner back
 * from the point, or it stands outside the plan it edges.
 */
function strip(a, b, w, toward, { cut = [0, 0], inset = [0, 0] } = {}) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const u = [dx / len, dz / len];
  let n = [-u[1], u[0]];
  if ((toward[0] - a[0]) * n[0] + (toward[1] - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
  const at = (p, s, o) => [p[0] + s * u[0] + o * n[0], p[1] + s * u[1] + o * n[1]];
  return [at(a, cut[0], 0), at(b, -cut[1], 0), at(b, -inset[1], w), at(a, inset[0], w)];
}

/** How far a plate stops short of the strip laid along its rim, metres. */
const REBATE_M = 0.05;

/**
 * A plate's plan cut back `REBATE_M` wherever a strip lies along its rim
 * (#2251). A strip is cut to the plate's own outer line, so the plate's upright
 * rim and the strip's stood in one plane under two finishes, and which of the
 * two showed was a pixel's rounding, along the whole edge, on eleven hulls.
 *
 * The plate gives way and not the strip, so the strip still draws the outline
 * to the digit, and hides the step wherever it is as thick as the plate. Two
 * are not: the Offertory's launch sills cover the top of the deck's rim and the
 * Responsory's edge strips the foot of the wing's. The rest of the rim keeps a
 * 5 cm step there, and the client grinds no edge on one (groundEdge.ts
 * `STEP_M`). `strip` is any plan with a side on the plate's; only the length
 * they share is cut, so a strip that runs half an edge leaves the other half
 * where it was. `[x, z]` points both, in one frame.
 */
export function rebate(outline, strip) {
  const n = outline.length;
  const area = outline.reduce((sum, [x, z], i) => {
    const [x1, z1] = outline[(i + 1) % n];
    return sum + x * z1 - x1 * z;
  }, 0);
  const inward = area > 0 ? 1 : -1;
  const line = (a, b) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    return { a, u, len, n: [-u[1] * inward, u[0] * inward] };
  };
  const sides = outline.map((a, i) => line(a, outline[(i + 1) % n]));
  // Where along each side the strip lies on it, or null.
  const shared = sides.map(({ a, u, len, n: out }) => {
    for (let k = 0; k < strip.length; k++) {
      const ends = [strip[k], strip[(k + 1) % strip.length]].map(([x, z]) => {
        const d = [x - a[0], z - a[1]];
        return { on: d[0] * u[0] + d[1] * u[1], off: d[0] * out[0] + d[1] * out[1] };
      });
      if (ends.some(({ off }) => Math.abs(off) > 1e-3)) continue;
      const from = Math.max(0, Math.min(ends[0].on, ends[1].on));
      const to = Math.min(len, Math.max(ends[0].on, ends[1].on));
      if (to - from > REBATE_M) return [from, to];
    }
    return null;
  });
  if (shared.every((run) => run === null)) throw new Error('rebate: the strip lies on no side');
  // A cut side is the side stepped in; a corner is where two sides meet.
  const stepped = (i) => {
    const { a, u, n: into } = sides[i];
    const by = shared[i] ? REBATE_M : 0;
    return { a: [a[0] + by * into[0], a[1] + by * into[1]], u };
  };
  const meet = (p, q) => {
    const cross = p.u[0] * q.u[1] - p.u[1] * q.u[0];
    const d = [q.a[0] - p.a[0], q.a[1] - p.a[1]];
    const at = (d[0] * q.u[1] - d[1] * q.u[0]) / cross;
    return [p.a[0] + at * p.u[0], p.a[1] + at * p.u[1]];
  };
  const NEAR = 1e-3;
  return sides.flatMap(({ a, u, len, n: into }, i) => {
    const before = (i + n - 1) % n;
    const run = shared[i];
    // This side's own line at its start: stepped in only if the strip reaches the corner.
    const own = run && run[0] <= NEAR ? stepped(i) : { a, u };
    const last = shared[before];
    const prior =
      last && last[1] >= sides[before].len - NEAR
        ? stepped(before)
        : { a: sides[before].a, u: sides[before].u };
    const corner = own.a === a && prior.a === sides[before].a ? a : meet(prior, own);
    const at = (s, o) => [a[0] + s * u[0] + o * into[0], a[1] + s * u[1] + o * into[1]];
    const out = [corner];
    if (run && run[0] > NEAR) out.push(at(run[0], 0), at(run[0], REBATE_M));
    if (run && run[1] < len - NEAR) out.push(at(run[1], REBATE_M), at(run[1], 0));
    return out;
  });
}

/**
 * The forked bow — the Herald's (#784): "forked at the bow into two
 * crystal-edged tines with an emitter crystal standing in the throat
 * between them — the fork is the horn and the slot is the cone's mouth"
 * (docs/asset-prompts-3d.md, Block 3, the scouts). A cone hull with no
 * array: where the Clarion's horn is a lathe with its emitter in the mouth,
 * this is the horn split open — two planar blades and the slot between —
 * built in the state the hull is for, the mouth open (models-plan.md §3.5).
 *
 * Each tine is one plane in the kit's plan frame, its starboard outline
 * drawn from five points and mirrored by `bothSides`: `tip` at the bow,
 * `shoulder` the widest point — on an Order hull the beam is blade, and
 * with no wing the blade is tine — `heel` where the trailing edge meets the
 * body's flank, `inner` the z of the root edge buried in the body, and
 * `throat` where the inner edge leaves the body and the slot begins. Two
 * strips ride each tine, each a plane of its own so its top faces the
 * bake: the crystal `edge` along the outer edge from shoulder to tip — the
 * Clarion's wing edge, on a blade that points forward — and the `seam`
 * along the inner edge, which is the light the block puts under way and so
 * carries the lamp family's unlit finish (`ink.satinSeam`), because
 * a lamp dark at rest is a lamp this pipeline never shows (§3.2, rule 2).
 * `short` on each is how far from the tip its inner line stops, so a strip
 * stays inside a tine that has drawn to a point; `width` is measured
 * inboard from the edge it hugs.
 *
 * The `emitter` is a crystal `point` in the throat, tip forward, and it is a
 * lamp — the resting light the block names — as the Cantus's apex is. Not
 * the gun hulls' clad crystal with a core standing proud (`bowArray`): there
 * is no horn for a core to be sealed in, the block names one crystal, and
 * the hull has no weapon. It stands on the axis at `y` with nothing over it,
 * which is what makes it the unoccluded upward emitter every hull needs
 * (§3.2, rule 5): a lamp in a slot is shadowed from above only if the slot
 * is roofed, and this one is open to the water.
 *
 * Starboard first, tine then edge then seam, then the crystal, in
 * `bothSides` order like every Order pair.
 */
export function forkedBow(root, { alloy, crystal, unlit, node }, opts) {
  const { tip, shoulder, heel, throat, inner, t = 0.8, y = 0, edge, seam, emitter } = opts;
  if (opts.ground) return cutTines(root, { alloy, crystal, unlit, node }, opts);
  const outline = [tip, shoulder, heel, [heel[0], inner], [throat[0], inner], throat];
  const toward = outline
    .reduce((c, [x, z]) => [c[0] + x, c[1] + z], [0, 0])
    .map((v) => v / outline.length);
  const edgeOutline = strip(tip, shoulder, edge.width, toward, { inset: [edge.short, 0] });
  const seamOutline = strip(throat, tip, seam.width, toward, {
    cut: [0, seam.short],
    inset: [0, seam.short],
  });
  const tine = rebate(rebate(outline, edgeOutline), seamOutline);
  bothSides((side, sgn) => {
    plane(root, `tine_${side}`, alloy, { outline: tine, t, y }, sgn);
    plane(root, `tine_edge_${side}`, crystal, { outline: edgeOutline, t: edge.t, y }, sgn);
    plane(root, `tine_seam_${side}`, unlit, { outline: seamOutline, t: seam.t, y }, sgn);
  });
  point(root, 'emitter_crystal', node, { y, ...emitter });
}

/**
 * A flat transom: the plate that closes a blade drawn aft to a square stern
 * rather than to a point — the Herald's, "drawn aft to a flat transom with
 * the drive prism in the spine". `bladeBody` is an open lathe, and every
 * other Order hull buries its after end inside the drive prism; a hull that
 * keeps its section to the stern needs the end closed, or the conn view
 * looks in through it. `halfHeight` and `halfBeam` are the section's at the
 * last station with a hand's breadth over; `x` is the plate's after face and
 * `t` its thickness forward of it.
 */
export function transom(root, mat, { x, t = 0.8, halfHeight, halfBeam, y = 0, on = null }) {
  if (on) return cutTransom(root, mat, { x, t, halfBeam, on });
  add(root, 'transom', box(t, 2 * halfHeight, 2 * halfBeam), mat, [x + t / 2, y, 0]);
}

/* --------------------------------------------------------------------------
 * The Verger, the Order's (#1438, on the Chorister's rule): the cohort
 * transport's plan — four bays behind pressure hatches low on the flanks, a
 * listening dome forward, ballast tanks flanking a heavy keel, a single
 * ducted drive — said in this navy's vocabulary. Five builders the Verger
 * block names and no Order hull had: each is a form the next deep-pressure
 * hull of the Order's composes from rather than redraws.
 * ------------------------------------------------------------------------ */

/**
 * Pressure hatches on the flanks, in mirrored pairs: each a six-facet alloy
 * `collar` standing `proud` of the skin and `sink` into it, a `door` of the
 * lamp family's unlit finish on the collar's outer face, and the `rim`, a
 * ring round the door that is the lamp. Four-sided tube at the rule's count
 * (`cut`, #919), six round — the hexagon the Order cuts a lip to, the
 * collar's own section and not the rule's four at 2.25 m — with a vertex at
 * the top and the bottom as the collar has, so the rim stands a half tube
 * above the collar's crown where the chart reads it.
 * The rim is lit and the door is not because the Verger block lights the
 * hatch rims at rest and the doors "stay dark until the bays are occupied"
 * (models-plan.md §3.2, rule 2) — the same split the Directorate's
 * `pressureHatches` makes, and the Verger's one lamp family on its flanks.
 *
 * Each hatch is a frame seated on the outermost skin of the part `on`
 * names on its own beam line, at `[x, y]` (kit.mjs `seat`, `beam`), with
 * its +y on that facet's outward normal, so a hatch on a vertical flank
 * faces outboard and one on a facet that leans follows it. `hatches` lists
 * the stations; every one is drawn on both sides, starboard first — the
 * pairs the faction block's "precise bilateral symmetry" asks of this navy
 * where the Directorate alternates its sides (hulls/verger.mjs).
 */
export function pressureHatches(root, { collar, door, rim }, opts) {
  const { on, hatches, r, proud = 1.6, sink = 0.8, tube = 0.35, cut: rule = METRE } = opts;
  const collarGeo = cyl(r, r, proud + sink, 6);
  const doorGeo = cyl(r * 0.85, r * 0.85, 0.4, 6);
  // Born in the xy-plane with a vertex on +x; a quarter about z puts it on
  // +y, and a quarter about x lays the ring flat with that vertex on +z —
  // the collar's own top, since the frame's z is the hull's vertical.
  const rimGeo = torus(r, tube, rule.round(tube), 6)
    .rotateZ(Math.PI / 2)
    .rotateX(Math.PI / 2);
  hatches.forEach(([x, y], i) =>
    bothSides((side, sgn) => {
      const name = `hatch_${i}_${side}`;
      const frame = group(root, name, seat(root, on, [x, y, 0], { beam: sgn }));
      add(frame, `${name}_collar`, collarGeo, collar, [0, (proud - sink) / 2, 0]);
      add(frame, `${name}_door`, doorGeo, door, [0, proud + 0.2, 0]);
      add(frame, `${name}_rim`, rimGeo, rim, [0, proud, 0]);
    })
  );
}

/**
 * The listening dome and its lit boss: a crystal dome of `r` drawn `theta`
 * down from its pole at the rule's counts (`cut`, #919 — six round by two
 * down at 3.4 m, a cut stone and not the Bastion's twelve by three), pressed
 * `press` on its node at `[x, y]`, and on the pole a four-sided point of
 * `boss.r` by `boss.h` in the seam lamp, its base `boss.sink` under the
 * pole, or none when `boss` is null. The boss is the lamp and the dome is
 * not, for the reason the
 * Directorate's Verger gives: a dome lit whole would be the light budget of
 * a hull three bands louder, and the block lights "a boss on the dome's
 * crown". The dome is `satin_crystal` clad, as every unlit crystal on
 * an Order hull is. The boss faces straight up with nothing over it — the
 * chart's one upward emitter on the centreline (models-plan.md §3.2, rule 5).
 * `name` is the stone's, `listening_dome` unless a script gives its own:
 * the Lure's is its bladder, the same stone, and it listens to nothing.
 */
export function listeningDome(root, { crystal: domeMat, seam }, opts) {
  const { name = 'listening_dome', x, y, r, press = 1, theta = 0.6 * Math.PI, boss } = opts;
  // The rule under the node's press, as `cut` prices an orb the file draws.
  const [round, down] = cut(1, { press }).orb(r, { thetaLength: theta });
  add(
    root,
    name,
    new THREE.SphereGeometry(r, round, down, 0, Math.PI * 2, 0, theta),
    domeMat,
    [x, y, 0],
    [0, 0, 0],
    [1, press, 1]
  );
  // `boss: null` is a dome with no lamp — the Acolyte's, sunk low and dark,
  // on a kind that lights the marks on its bars and nothing else
  // (hulls/acolyte-hadron.mjs).
  if (!boss) return;
  const pole = y + r * press;
  add(root, 'dome_crown', cyl(0, boss.r, boss.h, 4), seam, [x, pole - boss.sink + boss.h / 2, 0]);
}

/**
 * Pressure ribs: alloy hoops round a spar of `facets` sides, one at each
 * `station` `[x, r]` — the spar's radius there — a torus of `r + lift` on a
 * tube of `tube`, four-sided round the tube and the spar's own count round
 * the ring, turned half a facet so its flats and vertices lie on the
 * spar's (`spar` lays four facets on a flat and six on a vertex), and
 * pressed on its node by the spar's own `flat`, so the hoop hugs every
 * facet at one stand-off. The count is the section the Order cuts at any
 * size (`facets`, Block 2c), not the rule's twelve at the hull's radius: a
 * hoop on a square is a square. The Verger's "ribbed" deep-pressure hull
 * said as a crystal held in a frame, which is what the Chorister's cage
 * says of its bladder. A station may carry a third number, the spar's
 * axis height there, as a `spar` station does: the Thurible's keel is
 * sheared under its belly and its hoops follow it (hulls/thurible-hadron.mjs);
 * the Verger's ride its body on the axis and leave it off. `name` is the
 * rank's, `pressure_rib` on every hull with one rank. Until #2031 the Lure
 * carried two, the keel's and the bladder's, and a second rank under one
 * name is two parts `seat` and `contacts.mjs` cannot tell apart; it keeps
 * the keel's alone now (hulls/lure-hadron.mjs). `mat` is the hoops' finish:
 * alloy on the Lure's and the Thurible's keels, under the hull, and shadow
 * indigo on the Verger since #2033, whose hoops show from above on an
 * alloy blade and step from it in value.
 *
 * `on` is a ground hold's back (`bladeBody` with `ground.hold`, #2274). A
 * pressed hoop stands off a cut hull at all four corners, so with it each
 * hoop is cut to the hold's own section at its station, read off the hold
 * (`cutRibs`), and a station is its `x` alone.
 */
export function pressureRibs(root, mat, opts) {
  const { stations, tube = 0.35, lift = 0.1, flat, facets = 4, name = 'pressure_rib' } = opts;
  if (opts.on) return cutRibs(root, mat, opts);
  stations.forEach(([x, r, y = 0], i) =>
    add(
      root,
      `${name}_${i}`,
      torus(r + lift, tube, 4, facets)
        .rotateZ(Math.PI / facets)
        .rotateY(Math.PI / 2),
      mat,
      [x, y, 0],
      [0, 0, 0],
      [1, flat[0], flat[1]]
    )
  );
}

/**
 * Ballast pods: a mirrored pair of four-facet spars on their own `profile`
 * (`spar`, laid `flat`), `ballast_pod_s` and `_p`, at `[y, ±z]` — the
 * Verger's "ballast tanks flanking a heavy keel", carried under the belly
 * either side of the keel as the block has them — where no game view sees
 * them, as it sees no Directorate tank — and faceted as every Order spar is.
 */
export function ballastPods(root, mat, { profile, y, z, flat = [1, 1] }) {
  bothSides((side, sgn) =>
    spar(root, `ballast_pod_${side}`, mat, { profile, y, z: sgn * z, flat })
  );
}

/**
 * A ducted drive, the Order's: a six-facet `duct` lathed wall and bore with
 * a vertex on the crown (`loft` at the hexagon's phase, as `spar` lays one),
 * from the stern at `x` `length` forward, `r` outside and `r − wall`
 * inside; a crystal `hub` in the bore, a four-sided point with its base at
 * the stern and its tip `hub.length` forward (`point`); and two alloy
 * `vanes` from the hub to the wall at the beam, one a side. Dark, every
 * part: the Verger block lights nothing astern, and no Order hull does.
 */
export function ductedDrive(root, { duct: ductMat, crystal: hubMat, alloy }, opts) {
  const { x, length, r, wall, hub, vanes } = opts;
  const inner = r - wall;
  const profile = [
    [x, inner],
    [x, r],
    [x + length, r],
    [x + length, inner],
    [x, inner],
  ];
  add(root, 'drive_duct', loft(profile, 6, Math.PI / 6), ductMat);
  point(root, 'drive_hub', hubMat, { x: x + hub.length / 2, r: hub.r, length: hub.length });
  bothSides((side, sgn) =>
    add(root, `drive_vane_${side}`, box(vanes.chord, vanes.t, vanes.span), alloy, [
      vanes.x,
      0,
      sgn * vanes.z,
    ])
  );
}

/**
 * A bone: a four-facet alloy frustum `[root, tip]` in radius laid from `a`
 * to `b`, the rotation the minimal one taking +Y onto that line, so a
 * script holds joints and never a length. The cage's strut cut to a line
 * between two points (`cage`); four is the section (Block 2c).
 */
function bone(root, name, mat, [rootR, tipR], a, b) {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    d.clone().normalize()
  );
  const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
  const mid = A.clone().add(B).multiplyScalar(0.5).toArray();
  return add(root, name, cyl(tipR, rootR, d.length(), 4), mat, mid, [e.x, e.y, e.z]);
}

/* --------------------------------------------------------------------------
 * The Thurible, the Order's (#1440, redrawn in #2031 off #2023): the censer
 * that bombs upward. What the kind adds and no Order hull had is a rack of
 * open wells let into a shield's back. Until #2031 the shield was shadow
 * indigo over a tail of three indigo segments with a waist at each join,
 * and its rim was dressed three ways: blades off its edge (`rimBlades`),
 * limbs folded under it (`foldedLimbs`) and marks along it. That was the
 * plan the kind's block gave every navy before #2027; a waist between
 * plates and a limb rank are the Directorate's rule (docs/factions.md,
 * "Silhouette law"), indigo is no body for this navy, and those two
 * builders went with the plan. The owner's reading (10 December 2026,
 * #2031): the shield and the tail in straight edges, with no limbs and no
 * rim blades, keeping the block's plan, a shield tapering to a tail.
 *
 * So the kind is one blade drawn through its knuckles (`knuckleBlade`), the
 * tail rooted in it (`tailBlade`), the rack (`chargeWells`), the gun
 * (`spineGun`) and the marks (`rimMarkPairs`). The rack and the gun are
 * seated by what `knuckleBlade` returns, `skin(x, z)` and `belly(x, z)`,
 * and each throws on a mount that would stand out of the shield.
 * ------------------------------------------------------------------------ */

/**
 * A blade drawn through knuckles: `kiteBlade`'s prisms, one for each
 * straight run of a plan that has more than a shoulder. `stations` is
 * `[x, half]`, stern first, a station and half the beam there, and
 * `names` one part name for each run between two of them. Every prism is
 * four-sided, on its corner and pressed alike, `height` over the axis at
 * the widest station. So the ridge and both chines run straight from each
 * knuckle to the next, each run meets the next base to base, and from
 * above every edge is straight. A last station of no beam is a true point.
 * A first one with beam is cut square there, for the part that closes it
 * or the blade it is rooted in.
 *
 * Returns what `kiteBlade` returns, for the builders that take one:
 * `halfBeam(x)`, the chine's distance from the keel at a station, 0 off
 * the blade's length; `crown(x)`, the ridge's height there; and `y`, the
 * axis's. With them `skin(x, z)`, the upper skin's height at a point of
 * the plan and NaN off it, `belly(x, z)`, the lower skin's, and `press`,
 * the fall of a flank for every metre off the ridge.
 */
export function knuckleBlade(root, mat, { names, stations, height, y = 0 }) {
  if (names.length !== stations.length - 1)
    throw new Error(`knuckleBlade: ${names.length} names for ${stations.length} stations`);
  const press = height / Math.max(...stations.map(([, half]) => half));
  stations.slice(1).forEach(([x1, fore], i) => {
    const [x0, aft] = stations[i];
    prism(root, mat, {
      name: names[i],
      fore,
      aft,
      length: x1 - x0,
      at: [(x0 + x1) / 2, y, 0],
      scale: [1, press, 1],
    });
  });
  const halfBeam = (x) => {
    const k = stations.findIndex(([sx]) => sx >= x);
    if (k < 0 || x < stations[0][0]) return 0;
    if (k === 0) return stations[0][1];
    const [x0, h0] = stations[k - 1];
    const [x1, h1] = stations[k];
    return h0 + ((h1 - h0) * (x - x0)) / (x1 - x0);
  };
  const over = (x, z) => {
    const half = halfBeam(x);
    return half > 0 && Math.abs(z) <= half ? (half - Math.abs(z)) * press : NaN;
  };
  return {
    halfBeam,
    crown: (x) => y + halfBeam(x) * press,
    skin: (x, z) => y + over(x, z),
    belly: (x, z) => y - over(x, z),
    press,
    y,
  };
}

/**
 * The Thurible's tail: "shell plates behind it … drawn down to a telson
 * spike" (the Thurible block) said the Order's way is one tail blade and a
 * crystal telson. The blade is `knuckleBlade`'s, `tail_blade` where
 * `stations` gives one run and `tail_blade_<i>` stern first where it
 * gives more, so a stepped tail narrows at a knuckle and never at a waist.
 * Its foremost station is its root, inside `host`, the blade it trails
 * from, as `knuckleBlade` returns it: the root's ridge, its keel edge and
 * its two chines must all lie between the host's two skins, and a root
 * that does not throws, since a tail rooted in water is one the conn view
 * shows floating.
 *
 * `telson` is the stone on the end and the hull's drive: a four-sided
 * crystal point `telson.length` long, pressed as the tail is, its base
 * `telson.inset` narrower a side than the tail's after end and
 * `telson.sink` forward of it, inside the tail. Its point is the stern.
 * A base that is not narrower throws.
 *
 * The tail's runs stern first, then `telson`. Returns the tail as
 * `knuckleBlade` does.
 */
export function tailBlade(root, { alloy, crystal }, opts) {
  const { stations, height, host, telson, y = 0 } = opts;
  const runs = stations.length - 1;
  const names = stations.slice(1).map((_, i) => (runs === 1 ? 'tail_blade' : `tail_blade_${i}`));
  const tail = knuckleBlade(root, alloy, { names, stations, height, y });
  const [rootX, rootHalf] = stations[runs];
  const inHost = (py, z) => py < host.skin(rootX, z) && py > host.belly(rootX, z);
  if (
    !inHost(tail.crown(rootX), 0) ||
    !inHost(2 * y - tail.crown(rootX), 0) ||
    !inHost(y, rootHalf) ||
    !inHost(y, -rootHalf)
  )
    throw new Error(`tail_blade: its root stands out of its host at x = ${rootX}`);
  const [endX, endHalf] = stations[0];
  if (!(telson.inset > 0 && telson.inset < endHalf && telson.sink > 0))
    throw new Error('telson: its base stands out of the tail');
  prism(root, crystal, {
    name: 'telson',
    fore: endHalf - telson.inset,
    aft: 0,
    length: telson.length,
    at: [endX + telson.sink - telson.length / 2, y, 0],
    scale: [1, tail.press, 1],
  });
  return tail;
}

/**
 * The charge rack, the Order's: open-topped cells let into the shield's
 * back in two MIRRORED ranks, `cell_${i}_${side}_collar`, `_well`, `_lid`
 * and `_hinge` each — the Directorate's four parts a cell (`chargeRack`),
 * cut the Order's way. The `collar` is a six-facet crystal ring, `r`
 * outside and `r − wall` inside, standing `proud` of the crown at the
 * cell's centre and running `sink` into it, one closed profile through
 * the kit's `loft` stood on end so the well has an inside — the hexagonal
 * prism this navy cuts a lip or a collar to (Block 2c), its flats fore and
 * aft so the lid hinges on a flat edge and not a vertex. The `well` is the
 * floor, a six-sided `floor` drum across the bore `depth` under the
 * collar's top — `proud − depth` above the crown at the centre, because a
 * floor let into a facet that slopes is a floor the facet shows through on
 * the uphill side (the Directorate's header, the first run). The `lid` is
 * a six-sided disc of the collar's radius hinged along the collar's aft
 * flat, `a = r cos 30°` abaft the centre, standing `lid.open` radians up
 * from shut — forward and upward, because up is the way the rack fires —
 * and the `hinge` a pin along the hinge line, the flat's own length, both
 * in the `lid` material: the pale alloy while the shield under them was
 * shadow indigo, and the indigo since #2031 made the shield alloy.
 * Collars vertical, not normal to the facet: a well bores straight up
 * whatever its deck does, as the Directorate's do on a 30° dome.
 *
 * `pairs` is `[{ x, z }]`, `z` unsigned, and every pair is drawn on both
 * sides at one station, starboard first (`bothSides`, port −z, #642): the
 * Directorate's rack is seven cells in two staggered ranks and its builder
 * refuses a mirrored pair, because its block puts the ranks at different
 * stations; this navy's block makes it "the only faction with" precise
 * bilateral symmetry, and every approved Order variant takes the faction
 * block over the kind's asymmetry (hulls/chorister-hadron.mjs, the lamps
 * and the gun; hulls/verger-hadron.mjs, the hatches; hulls/acolyte-hadron.mjs,
 * the marks on its bars). So the Order's rack is pairs, an even count, and this
 * builder cannot draw it otherwise. A rack and not a tube: nothing here has
 * a muzzle, no face of it points along the hull, and the cells carry no
 * lamp (models-plan.md §3.2, rule 4) — the light of a charge is the
 * charge's, above the hull — so the floor is the one dark cladding a hull
 * of this navy carries (`ink.satinSteel`, the Offertory's cradle floors),
 * never the seam's base.
 *
 * `crown(x, z)` is the shell's upper skin, the hull's own function of its
 * blade, and `belly(x, z)` its lower one where a script gives it. Two
 * mounts are tested at the six corners of each ring, since #2031: the
 * collar's foot must lie under the skin at every corner of its outer ring,
 * and over the belly where one is given, and the floor's underside must
 * stand over the skin at every corner of the bore. A cell that fails
 * either throws: a collar that shows water under its downhill side is one
 * the conn view shows floating, and a floor the facet comes through is no
 * floor.
 */
export function chargeWells(root, { collar: collarMat, floor: floorMat, lid: lidMat }, opts) {
  const {
    crown,
    belly = null,
    pairs,
    r = 2.8,
    wall = 0.55,
    proud = 2.2,
    sink = 1.2,
    depth = 1.2,
    floor = 0.3,
    lid = { t: 0.25, open: 1.35 },
    hinge = { r: 0.2 },
  } = opts;
  const inner = r - wall;
  const collar = [
    [0, inner],
    [0, r],
    [proud + sink, r],
    [proud + sink, inner],
    [0, inner],
  ];
  // The lathe at phase 0 carries a vertex on ±z and a flat on ±y, and stood
  // on end by a quarter turn about z that flat is on ±x: the aft flat is
  // the hinge line. `cyl` at thetaStart 0 lays its hexagon the same way.
  const collarGeo = loft(collar, 6, 0);
  const wellGeo = cyl(inner, inner, floor, 6);
  const lidGeo = cyl(r, r, lid.t, 6);
  const apothem = r * Math.cos(Math.PI / 6);
  const pinGeo = cyl(hinge.r, hinge.r, r + 2 * hinge.r, 6);
  // A ring's six corners in plan, a vertex on ±z and a flat on ±x.
  const corners = (radius) =>
    [0, 1, 2, 3, 4, 5].map((k) => [
      radius * Math.sin((k * Math.PI) / 3),
      radius * Math.cos((k * Math.PI) / 3),
    ]);
  pairs.forEach(({ x, z }, i) =>
    bothSides((side, sgn) => {
      const name = `cell_${i}_${side}`;
      const y = crown(x, sgn * z);
      if (!Number.isFinite(y)) throw new Error(`${name}: no shell at x = ${x}, z = ${sgn * z}`);
      const top = y + proud;
      for (const [dx, dz] of corners(r)) {
        const skin = crown(x + dx, sgn * z + dz);
        const under = belly ? belly(x + dx, sgn * z + dz) : -Infinity;
        if (!(y - sink < skin && y - sink > under))
          throw new Error(`${name}_collar: its foot stands out of the shell`);
      }
      for (const [dx, dz] of corners(inner))
        if (!(top - depth - floor > crown(x + dx, sgn * z + dz)))
          throw new Error(`${name}_well: the shell comes through its floor`);
      add(
        root,
        `${name}_collar`,
        collarGeo,
        collarMat,
        [x, y - sink, sgn * z],
        [0, 0, Math.PI / 2]
      );
      add(root, `${name}_well`, wellGeo, floorMat, [x, top - depth - floor / 2, sgn * z]);
      // The lid turns about the hinge on the collar's aft flat: a roll of
      // `open` about z lifts the disc's forward edge, and its centre swings
      // with it round the pin.
      const { t, open } = lid;
      add(
        root,
        `${name}_lid`,
        lidGeo,
        lidMat,
        [x - apothem + apothem * Math.cos(open), top + t / 2 + apothem * Math.sin(open), sgn * z],
        [0, 0, open]
      );
      add(root, `${name}_hinge`, pinGeo, lidMat, [x - apothem, top, sgn * z], [Math.PI / 2, 0, 0]);
    })
  );
}

/**
 * Marks along a rim in mirrored pairs, `${name}_${i}_${side}` each: the
 * Directorate's photophore rows (`rimPhotophores`) said the Order's way —
 * `crystal_seam` boxes of `size` `[along, tall, across]`, each dropped
 * from its station `[x, ±z]` onto the facet under it among the parts `on`
 * names, its underside on that facet and tilted with it (kit.mjs `seat`,
 * `drop`), so a mark on a shield's flank lies on its slope and a mark on
 * a tail's flank on that one's. `spots` is `[[x, z]]`, `z` unsigned,
 * and every spot is drawn on both sides, starboard first (`bothSides`,
 * port −z, #642): the Directorate's rows repeat on neither side by its
 * block, and this navy's repeat on both by its. `navMarkPair` is one such
 * pair at one level; this is a rank seated on a shell that is not level.
 */
export function rimMarkPairs(root, light, { name, on, spots, size = [1.2, 0.3, 1.2] }) {
  spots.forEach(([x, z], i) =>
    bothSides((side, sgn) => {
      const laid = seat(root, on, [x, 50, sgn * z], { stand: size[1] / 2, drop: true });
      add(root, `${name}_${i}_${side}`, box(...size), light, laid.at, laid.rot);
    })
  );
}

/**
 * The spine-gun on the centreline, the Chorister's rail pair with a barrel
 * between (hulls/chorister-hadron.mjs, "a rail each side of the spine"):
 * a `mount` block (`mount.size`) seated on the ridge at the breech station
 * `x` with its centre `mount.sink` under `y`, the ridge's height there; a
 * four-facet `barrel` tapering `barrel.r` `[breech, muzzle]` over
 * `barrel.length` forward of the breech, horizontal, its flat up (kit.mjs
 * `cyl` at π/4), so over a nose that falls away the muzzle stands clear,
 * as the Directorate's does; and a `rail` each side of the barrel,
 * `rail_${side}`, boxes of `rail.size` at ±`rail.z` rooted in the mount at
 * their after end and lying along the barrel's flanks. "Off the
 * centreline" is the Directorate's clause, and the approved Chorister puts
 * the Order's on the keel line for the faction block's symmetry; dark,
 * every part, since the Thurible lights nothing on its gun.
 *
 * One material, `mat`, for all four parts. It was the pale alloy while the
 * shield under it was shadow indigo; since #2031 the shield is alloy and
 * the gun is the indigo, so that it still steps in value from what it
 * stands on (docs/factions.md, "Value separates parts, not hue").
 *
 * `host` is the blade the mount stands on, as `knuckleBlade` returns it.
 * The mount's four lower corners must lie under its skin, and a mount
 * that shows water under a corner throws. Left out, nothing is tested.
 */
export function spineGun(root, mat, opts) {
  const { x, y, host = null, mount = { size: [2.4, 1.6, 2.4], sink: 0.6 } } = opts;
  const { barrel = { r: [0.6, 0.45], length: 10 }, rail = { z: 0.65, size: [8, 0.5, 0.5] } } = opts;
  const axis = y + mount.size[1] - mount.sink;
  if (host)
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        if (!(y - mount.sink < host.skin(x + (sx * mount.size[0]) / 2, (sz * mount.size[2]) / 2)))
          throw new Error('spine_gun_mount: a corner stands out of the hull');
  add(root, 'spine_gun_mount', box(...mount.size), mat, [
    x,
    y + mount.size[1] / 2 - mount.sink,
    0,
  ]);
  const [breech, muzzle] = barrel.r;
  add(
    root,
    'spine_gun',
    cyl(muzzle, breech, barrel.length, 4, Math.PI / 4),
    mat,
    [x + barrel.length / 2, axis, 0],
    [0, 0, -Math.PI / 2]
  );
  bothSides((side, sgn) =>
    add(root, `rail_${side}`, box(...rail.size), mat, [
      x + rail.size[0] / 2 - 0.5,
      axis - 0.2,
      sgn * rail.z,
    ])
  );
}

/* --------------------------------------------------------------------------
 * The Lure, the Order's (#1441, redrawn in #2031 off #2023): the song. What
 * the kind adds and no Order hull had is an instrument on the tail — a
 * fan of plates spread astern, a file down the back and a plectrum raised
 * beside it — each drawn as the mirrored pair or the centreline part the
 * faction block asks of this navy. Until #2031 the body was seven
 * shadow-indigo segments with a waist at every join, three limbs folded
 * under each flank and the plectrum a jointed limb a side (`plectrumPair`,
 * which went with that plan): the plan the kind's block gave every navy
 * before #2027, and a waist at every join and a limb rank are the
 * Directorate's rule (docs/factions.md, "Silhouette law"). The owner's
 * reading (10 December 2026, #2031): a slim blade body, the five-blade fan
 * astern kept, and the plectrum as a pair, one swept blade a side
 * amidships. So the kind is `kiteBlade`, the fan's hub and the bladder's
 * dome on it (`domeHousing`, `listeningDome`), and the three builders
 * below: the fan (`soundingBlades`), the file (`fileRail`) and the
 * plectrum (`plectrumBlades`).
 * ------------------------------------------------------------------------ */

/** Whether `[x, z]` lies inside the closed plan `outline`, either winding. */
function inPlan(outline, x, z) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [xi, zi] = outline[i];
    const [xj, zj] = outline[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The sounding fan, the Order's: five alloy blades spread astern, two a
 * side about a telson — the Directorate's `soundingFan` said the Order's
 * way, a kite plan with a squared end instead of a chitin paddle. Each
 * blade is a frame of its own (`telson`, `fan_${i}_${side}`, i = 0 the
 * inner pair and 1 the outer) placed at the fan's root `at` — `dx` along
 * the hull and `y` up from it, the pairs `dz` off the keel and yawed
 * `spread` radians out from it on their own side — holding a `_blade`,
 * the kit's `plan` of a kite `t` thick: `root` of half-width at the root,
 * `tip` at `waist` of its `length`, and a squared end `end` wide at the
 * full length, square-edged as every Order plane is; and a `_rib` down
 * the blade's own centreline, a bar of `rib.w` by `rib.h` from `rib.from`
 * to `rib.to` of its length, sunk `rib.sink` into the top face, in
 * `ribMat` — the lamp family's unlit finish (`ink.satinSeam`),
 * because "each plate of the fan lit along its rib" is the singing band
 * and the resting model carries no lamp on the fan (models-plan.md §3.2,
 * rule 2). Nothing on the fan points along the hull and nothing on it
 * fires. The pairs are drawn through `bothSides`, starboard first (port
 * −z, #642): the Directorate composes its matched pairs one side at a
 * time by §3.6, and the Order's are mirrored by its faction block.
 *
 * `hub` is the part the five roots stand in, as `domeHousing` returns it:
 * `{ table, top, bottom }`, a table's outline in plan and its two faces.
 * Every blade's root is a rectangle `t` by twice its `root`, and with a
 * hub given all four of its corners must lie inside that outline and
 * between those faces: a root that does not throws, since a blade rooted
 * in water is one the conn view shows floating (#2031: found here, not on
 * a sheet). Left out, nothing is checked, as nothing was.
 */
export function soundingBlades(root, { alloy, rib: ribMat }, opts) {
  const {
    at: [ax, ay] = [0, 0],
    t = 0.9,
    rib = { w: 0.6, h: 0.4, from: 0.08, to: 0.92, sink: 0.1 },
    telson: tl,
    pairs,
    hub = null,
  } = opts;
  const rooted = (frame, name, shape) => {
    if (!hub) return;
    frame.updateMatrix();
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        const c = new THREE.Vector3(0, (sy * t) / 2, sz * shape.root).applyMatrix4(frame.matrix);
        if (c.y > hub.top || c.y < hub.bottom || !inPlan(hub.table, c.x, c.z))
          throw new Error(`${name}: its root stands out of the hub`);
      }
  };
  const kite = ({ length, root: r, tip, end, waist = 0.6 }) => [
    [0, r],
    [-waist * length, tip],
    [-length, end],
    [-length, -end],
    [-waist * length, -tip],
    [0, -r],
  ];
  const blade = (frame, name, shape) => {
    add(frame, `${name}_blade`, plan(kite(shape), t), alloy);
    const ribLength = (rib.to - rib.from) * shape.length;
    add(frame, `${name}_rib`, box(ribLength, rib.h, rib.w), ribMat, [
      -(rib.from * shape.length + ribLength / 2),
      t / 2 + rib.h / 2 - rib.sink,
      0,
    ]);
  };
  const frame = group(root, 'telson', { at: [ax + (tl.dx ?? 0), ay + (tl.y ?? 0), 0] });
  rooted(frame, 'telson', tl);
  blade(frame, 'telson', tl);
  pairs.forEach((p, i) =>
    bothSides((side, sgn) => {
      // A yaw of +a about Y carries the blade's own −x onto (−cos a, +sin a):
      // aft and to starboard; the port blade takes −a.
      const name = `fan_${i}_${side}`;
      const f = group(root, name, {
        at: [ax + (p.dx ?? 0), ay + (p.y ?? 0), sgn * p.dz],
        rot: [0, sgn * p.spread, 0],
      });
      rooted(f, name, p);
      blade(f, name, p);
    })
  );
}

/**
 * The file, the Order's: a toothed rail on the centreline down the
 * tail's back — the Directorate's `fileRidge`, one black fin a metre to
 * starboard, said the Order's way as the spine itself grown teeth. The
 * `file_rail` is a four-facet alloy spar (`spar`, sheared) on the axis
 * `crown(x) − sink` at every station from `from` aft to `to`, tapering to
 * 0.3 over `taper` at each end, pressed `flat`, so it rides the crown and
 * falls with it, astride a blade's ridge as it once dipped with a
 * segment's waists; and on its top the
 * teeth, `file_teeth`, one crystal crest from `tooth.from` to `tooth.to`
 * — `teeth` of them at an even pitch, each `tooth.height` tall over the
 * rail's top with its point `tooth.rake` of the pitch back from its
 * forward foot, so the rank leans aft as the Directorate's teeth do and
 * the navy's spines do — `tooth.t` thick across the beam, its underside
 * following the rail's top sampled twice a tooth and sunk `tooth.sink`
 * into it. One extrusion in the hull's x–y plane as the Directorate's
 * `fileRidge` is, and not twelve stones: a crest is one part the panel
 * measure reads once, and twelve points under a metre each read as twelve
 * panels under the band (facets.mjs `panels`). On the centreline because
 * nothing on an Order hull is off it alone (hulls/chorister-hadron.mjs,
 * the gun); a plectrum stands on each side of it. Returns `top(x)`, the
 * rail's crown at `x`, for a script to state what stands over the teeth.
 */
export function fileRail(root, { alloy, crystal }, opts) {
  const { crown, from, to, taper = 1.5, sink = 0.15, flat = [0.7, 1.4], step = 1 } = opts;
  const { teeth = 12, tooth: th = {} } = opts;
  const tooth = { t: 0.6, height: 0.9, sink: 0.2, rake: 0.3, from, to, ...th };
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const stations = [[lo, 0.3, crown(lo) - sink]];
  for (let x = lo + taper; x < hi - taper - 1e-6; x += step)
    stations.push([x, 1.0, crown(x) - sink]);
  stations.push([hi - taper, 1.0, crown(hi - taper) - sink], [hi, 0.3, crown(hi) - sink]);
  spar(root, 'file_rail', alloy, { profile: stations, flat });
  const top = (x) => crown(x) - sink + flat[0] * Math.SQRT1_2;
  const tFore = Math.max(tooth.from, tooth.to);
  const tAft = Math.min(tooth.from, tooth.to);
  const pitch = (tFore - tAft) / teeth;
  // The crest runs aft from the forward foot, tooth by tooth, then the
  // underside comes back forward along the rail's top, sunk into it.
  const shape = new THREE.Shape();
  shape.moveTo(tFore, top(tFore));
  for (let i = 0; i < teeth; i++) {
    const foot = tFore - i * pitch;
    const crest = foot - tooth.rake * pitch;
    shape.lineTo(crest, top(crest) + tooth.height);
    shape.lineTo(foot - pitch, top(foot - pitch));
  }
  // A sample on the chord between its neighbours is left out: on a ridge
  // that falls in one straight line every one is, and a cap triangle cut on
  // three points in a line has no area and is written a normal of no
  // length (#2031; a level crown's were dropped by the triangulator).
  const n = teeth * 2;
  const under = (k) => {
    const x = tAft + ((tFore - tAft) * k) / n;
    return [x, top(x) - tooth.sink];
  };
  for (let k = 0; k <= n; k++) {
    const [x, y] = under(k);
    if (k > 0 && k < n) {
      const [x0, y0] = under(k - 1);
      const [x1, y1] = under(k + 1);
      if (Math.abs((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) < 1e-9) continue;
    }
    shape.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: tooth.t, bevelEnabled: false, steps: 1 });
  geo.translate(0, 0, -tooth.t / 2);
  add(root, 'file_teeth', geo, crystal, [0, 0, 0]);
  return top;
}

/**
 * The plectrum, the Order's: a MIRRORED PAIR of swept blades, one each
 * side amidships, raised — the Directorate's one `plectrumLimb` from port
 * said the Order's way, and since #2031 a blade where it was a jointed
 * limb. Each is one alloy blade cut as a table (`tableCut`): `outline` its
 * starboard plan as it is seen from above, `[x, z]` with z positive, listed
 * root first — the root's after end, its fore end, the tip's fore end, the
 * tip's after end — with the root parallel to the keel. The root is the
 * hinge: the blade is turned `raise` radians about it, tip up, and drawn
 * out along its span so that from above it is still `outline`. `chamfer`
 * is how far the table stands in from each of the four edges in turn, the
 * root, the leading edge, the tip and the trailing edge, on the blade's
 * own face; the root takes none, so it is a wall, and it ends inside the
 * hull. The knife edge leaves the hinge at height `y` and the table stands
 * `half` over it.
 *
 * `host` is the blade the root stands in, as `kiteBlade` returns it. The
 * root wall is tested by the rectangle round it, `half` either side of
 * the knife edge at each end of the root: all four of its corners must
 * lie under the host's skin, and a root that fails throws, since a
 * plectrum rooted in water is one the conn view shows floating (#2031:
 * found here, not on a sheet).
 *
 * `pick` is the stone on the tip, the part that would strike: a crystal
 * cap cut as a table on the blade's own outline, from the tip `pick.width`
 * inboard along the span, `pick.half` over the knife edge where the blade's
 * table is `half`, `pick.chamfer` in from the leading edge, the tip and the
 * trailing edge. Its three outer edges are the blade's own, so the plan is
 * the blade's; its inboard edge is a wall across the blade's table,
 * standing `pick.half − half` proud of it. A pick no thicker than its
 * blade would lie inside it and show nothing, and throws.
 *
 * The raise is cut into the buffer and not put on the node: a model is
 * sized by each part's own box carried through its node (kit.mjs
 * `metreTrue`), and a table turned on its node carries a box that
 * overhangs it. A pair and not the kind's one limb because the faction
 * block makes this navy "the only faction whose symmetry nothing breaks";
 * the Order's instruments are played in pairs, the Tocsin's brace blades.
 * Raised is the built state (models-plan.md §3.5).
 *
 * Starboard first: `plectrum_blade_<side>`, `plectrum_pick_<side>`
 * (`bothSides`, port −z, #642). Returns `{ hinge, table, tip }` for a
 * script's header to state: the hinge's distance off the keel, the
 * starboard table's outline in plan, and the height of the tip's knife
 * edge.
 */
export function plectrumBlades(root, { alloy, crystal: pickMat }, opts) {
  const { outline, chamfer, y = 0, half, raise, pick, host } = opts;
  const hinge = outline[0][1];
  if (outline[1][1] !== hinge) throw new Error('plectrum_blade: its root is not along the keel');
  if (pick.half <= half) throw new Error('plectrum_pick: no thicker than its blade');
  const cos = Math.cos(raise);
  const sin = Math.sin(raise);
  // The rectangle round the root wall once raised: `half` either side of
  // the knife edge, square to the blade's face.
  for (const [x] of outline.slice(0, 2))
    for (const s of [-1, 1]) {
      const cy = y + s * half * cos;
      const cz = hinge - s * half * sin;
      const skin = (host.crown(x) - host.y) * (1 - cz / host.halfBeam(x));
      if (!(Math.abs(cy - host.y) < skin))
        throw new Error(`plectrum_blade: its root stands out of the hull at x = ${x}`);
    }
  // The blade's own face: the span measured from the hinge, drawn out by
  // the raise so the plan is the outline given.
  const own = outline.map(([x, z]) => [x, (z - hinge) / cos]);
  const table = insetPlan(own, chamfer);
  const span = own[2][1];
  const k = pick.width / span;
  const lerp = (a, b) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const cap = [lerp(own[3], own[0]), lerp(own[2], own[1]), own[2], own[3]];
  const capTable = insetPlan(cap, [0, pick.chamfer, pick.chamfer, pick.chamfer]);
  bothSides((side, sgn) => {
    const on = (pts) => pts.map(([x, z]) => [x, sgn * z]);
    const raised = (geo) => geo.rotateX(-sgn * raise);
    add(root, `plectrum_blade_${side}`, raised(tableCut(on(own), on(table), half)), alloy, [
      0,
      y,
      sgn * hinge,
    ]);
    add(
      root,
      `plectrum_pick_${side}`,
      raised(tableCut(on(cap), on(capTable), pick.half)),
      pickMat,
      [0, y, sgn * hinge]
    );
  });
  return {
    hinge,
    table: table.map(([x, z]) => [x, hinge + z * cos]),
    tip: y + span * sin,
  };
}

/**
 * The spike — the Lance's forward third (#785): "an open faceted rail the
 * length of the forward third with the one torpedo lying in it, its nose
 * standing in a crystal muzzle collar as the bow — the weapon is the point
 * of the ship" (docs/asset-prompts-3d.md, Block 3, the ordnance hulls).
 * Built loaded (models-plan.md §3.5): the torpedo in the rail, because a
 * spent Lance is the same hull with the rail empty and the loaded one is
 * the track an enemy sees. Not `lance` above, which is the Reciter's
 * needle — a spar drawn to a point with a lit bar let into its top — and
 * which the Lance's block refuses by name: here nothing on the axis is
 * hull, and the thing drawn to a point is the weapon.
 *
 * The `rail` is two runners, `rail_s` and `rail_p`: four-facet spars on
 * their own `[x, r]` stations (`spar`), laid `flat`, at `rail.z` either
 * side of the axis and `rail.y` under it, joined beneath the torpedo by
 * `ribs` — crossbars of `ribs.size` at each x in `ribs.at`, at `ribs.y` —
 * and by nothing else: open above, open at the flanks above the runners,
 * and the torpedo the only thing on the axis. The runners carry the lamp
 * family's unlit finish (`ink.satinSeam`), because the block lights
 * the rail under way and a lamp dark at rest is a lamp this pipeline never
 * shows (§3.2, rule 2); the ribs are alloy. The `torpedo` is one capsule
 * (kit.mjs `capsule` — the turrets' ammo-pod idiom, `magazine` below) of
 * `torpedo.r` on `torpedo.length` of straight side, the rule's count round
 * and over its caps (`cut`, #919: four round and one step a cap at the
 * Lance's 1.5 m, a square bar drawn to a point at each end, where the first
 * draft had eight and three), laid along X about `torpedo.x` at `torpedo.y`, with a cross of
 * two tail plates at `fins.x` — `fins.chord` along the hull, `fins.span`
 * out from the axis each way, `fins.t` thick. The `collar` is a six-facet
 * ring lathed on its own stations, bore and all, with a vertex on the crown
 * as the Clarion's lip has (`spar`), and it is a lamp — the resting light
 * the block names — whole, as the Herald's emitter is and not the gun
 * hulls' clad crystal with a lit core. Its forward face is the bow, and it
 * stands with nothing over it, which makes it the unoccluded upward emitter
 * every hull needs (§3.2, rule 5).
 *
 * Starboard runner, port runner, the ribs forward in order, the torpedo,
 * its two fin plates, then the collar.
 */
export function spike(root, { alloy, unlit, node }, { rail, ribs, torpedo, collar }) {
  bothSides((side, sgn) => spar(root, `rail_${side}`, unlit, { ...rail, z: sgn * rail.z }));
  ribs.at.forEach((x, i) => add(root, `rail_rib_${i}`, box(...ribs.size), alloy, [x, ribs.y, 0]));
  const { x, y, r, length, fins } = torpedo;
  add(root, 'torpedo', capsule(r, length, ...METRE.capsule(r)), alloy, [x, y, 0], [0, 0, -Math.PI / 2]);
  add(root, 'torpedo_fins_lateral', box(fins.chord, fins.t, 2 * fins.span), alloy, [fins.x, y, 0]);
  add(root, 'torpedo_fins_vertical', box(fins.chord, 2 * fins.span, fins.t), alloy, [fins.x, y, 0]);
  spar(root, 'muzzle_collar', node, { facets: 6, ...collar });
}

/** The radius a `[x, r]` polyline has at `x`, read off the segment `x` falls in. */
function radiusAt(stations, x) {
  const pts = [...stations].sort((a, b) => a[0] - b[0]);
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x0, r0] = pts[i - 1];
    const [x1, r1] = pts[i];
    if (x <= x1) return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}

/**
 * A mesh turned onto a frame: local +x along `X`, local +z along `Z`, and
 * +y their right-handed third — for a part that has to lie along a line no
 * Euler triple names, as the kit's `strut` does with a quaternion. `X` and
 * `Z` need not be perpendicular; `Z` is squared up to `X` first, so the
 * caller says "along this edge, facing that way" and the frame is exact.
 */
function alongFrame(mesh, X, Z) {
  const x = new THREE.Vector3(...X).normalize();
  const z = new THREE.Vector3(...Z);
  z.addScaledVector(x, -z.dot(x)).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  mesh.setRotationFromMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return mesh;
}

/**
 * The bell's lip cut to a V (#2068): on a six-facet lathe with a vertex on
 * the crown, the outer lip ring's crown and keel vertices go forward along
 * their ridges to `to`, and the inner ring's to where the cut's own plane
 * meets the bore's ridge. That plane is the one through the outer point and
 * the lip face's edge at the corner, so the face between the two rings is
 * flat on each side of the keel, and so is every facet the cut crosses,
 * since a vertex moved along its ridge stays in both facets the ridge
 * bounds. Flat quads are what make the two flanks mirror: a lathe cuts its
 * quads on diagonals that turn with the bearing, not ones that mirror
 * across the keel (#2117 found the same in kit.mjs `sweep`).
 *
 * The lip's face then takes vertices of its own, each with its face's
 * normal. A lathe blends a lip vertex's normal from the skin and the face,
 * which passes while the face looks dead astern; cut to a V it tilts up
 * into the conn view, and at review its inner edge was shading from the
 * bore's normal, turned 138° from the face. The skin and the bore keep the
 * lathe's normals as three computed them.
 *
 * `to` may lie anywhere on the skin's last run. On that run's forward
 * station it closes a triangle of each crown and keel quad to nothing;
 * those go, and the one left on each flank is welded to the ring's own
 * vertex there, so port and starboard shade from the same normal. `bore`
 * and `aft` are the skirt's profile as `bell` lays it, the bore's last
 * station the lip's inner edge and `aft`'s first its outer; the geometry
 * is the lathe before its pressing, which keeps a plane a plane.
 */
function cutLip(geo, bore, aft, to) {
  const n = bore.length + aft.length;
  const jIn = bore.length - 1;
  const jOut = bore.length;
  const [lipX, lipR] = aft[0];
  const [runX] = aft[1];
  const [inX, inR] = bore[jIn];
  const [boreX, boreR] = bore[jIn - 1];
  if (!(to > lipX && to <= runX))
    throw new Error(`bell: a notch at ${to} is off the skin's last run, ${lipX} to ${runX}`);
  const outR = radiusAt(aft, to);
  // The cut's plane through the outer point and the corner's lip edge, and
  // the bore's crown ridge r = boreR + k (x − boreX) through it.
  const s60 = Math.sin(Math.PI / 3);
  const O = new THREE.Vector3(to, outR, 0);
  const normal = new THREE.Vector3(lipX, lipR / 2, lipR * s60)
    .sub(O)
    .cross(new THREE.Vector3(inX, inR / 2, inR * s60).sub(O));
  const k = (inR - boreR) / (inX - boreX);
  const x = (normal.x * to - normal.y * (boreR - k * boreX - outR)) / (normal.x + normal.y * k);
  if (!(x > inX && x <= boreX))
    throw new Error(`bell: the notch meets the bore at ${x}, off its last run`);
  const r = boreR + k * (x - boreX);

  const pos = geo.getAttribute('position');
  const columns = pos.count / n;
  const moved = [];
  for (let i = 0; i < columns; i++) {
    const lip = i * n + jOut;
    if (Math.abs(pos.getZ(lip)) > 1e-4) continue;
    const up = Math.sign(pos.getY(lip));
    pos.setXYZ(lip, to, up * outR, 0);
    pos.setXYZ(i * n + jIn, x, up * r, 0);
    if (to === runX) moved.push(lip);
  }
  // The skin's triangles are those whose every vertex is on the skin:
  // there a moved vertex gives way to the ring's, one station on. The lip
  // face's are those wholly on the two lip rings.
  const index = geo.getIndex();
  const kept = [];
  const face = [];
  for (let t = 0; t < index.count; t += 3) {
    let tri = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    if (tri.every((v) => v % n >= jOut)) tri = tri.map((v) => (moved.includes(v) ? v + 1 : v));
    if (new Set(tri).size !== 3) continue;
    if (tri.every((v) => v % n === jIn || v % n === jOut)) face.push(tri);
    else kept.push(...tri);
  }
  const nor = geo.getAttribute('normal');
  const uv = geo.getAttribute('uv');
  const P = Array.from(pos.array);
  const N = Array.from(nor.array);
  const U = Array.from(uv.array);
  const at = (v) => new THREE.Vector3().fromBufferAttribute(pos, v);
  for (const tri of face) {
    const [a, b, c] = tri.map(at);
    const flat = b.sub(a).cross(c.sub(a)).normalize();
    for (const v of tri) {
      kept.push(P.length / 3);
      P.push(pos.getX(v), pos.getY(v), pos.getZ(v));
      N.push(flat.x, flat.y, flat.z);
      U.push(uv.getX(v), uv.getY(v));
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(kept);
}

/**
 * The bell — the Tocsin's hull (#786): "a bell in plan, bilaterally
 * symmetric, laid on its side with the crown forward and the mouth astern
 * … a faceted skirt of pale alloy that runs slender from the crown's
 * shoulders, opens at a knee into the sound-bow, and opens wider again
 * down a rim band to a lip astern that is the widest beam on any Order
 * hull, each run steeper than the one before it. The lip is cut back in a
 * shallow V between its two corners … a violet crystal spine runs down
 * the back from the breech to the V's point" (docs/asset-prompts-3d.md,
 * Block 3, the siege hulls, as #2068 amended it). Not `bladeBody`: a
 * blade is fullest amidships and drawn to both ends, and this widens to its
 * very stern and is open there.
 *
 * Two six-facet lathes (`spar`, a vertex on the crown, both pressed by
 * `flat`) that share the ring at `shoulder`, so the skin is unbroken across
 * it: `bell_skirt` from the lip forward to the shoulder and `bell_crown`
 * from the shoulder to the apex the barrel stands out of. `outer` is the
 * skin's `[x, r]` stations from the lip forward, and `bore` the mouth's from
 * the bulkhead's centre aft to the lip's inner edge; the skirt's profile is
 * the bore drawn aft, the lip's own face, then the skin drawn forward — in
 * that order, because a lathe's faces are wound one way whatever its
 * profile does, and a skin drawn toward +x faces out while a bore drawn
 * toward −x faces in. So the mouth is a mouth: from astern the conn view
 * looks into a hollow with the bulkhead at the back, not through a shell.
 *
 * `seams` are the crown's ridge seams: one box a ridge, laid along the
 * ridge from `seams.from` to `seams.to` on the pressed cone (`alongFrame`,
 * because the pressing gives every ridge its own pitch — the crown rises at
 * a tenth of the rate the flanks spread), centred on the edge so half its
 * `section` stands proud, at each bearing in `seams.bearings` (radians from
 * the crown, starboard positive; the default is the four shoulder ridges,
 * starboard first). The crown ridge carries the spine and the keel ridge
 * nothing anyone sees, which is why six ridges get four seams. They carry
 * the seam family's unlit finish: the block lights them under way and a
 * lamp dark at rest is a lamp this pipeline never shows (models-plan.md
 * §3.2, rule 2).
 *
 * The `spine` is the crystal run down the crown ridge: the Order's diamond
 * section (a square on its corner, `spine.halfBeam` by `spine.halfHeight`)
 * swept along the ridge (kit.mjs `sweep`) at every x in `spine.stations`,
 * its centre `spine.lift` over the skin so its lower vertex is bedded and
 * its upper stands clear. `spineInlay` is a lathe at one height and cannot
 * follow a back that rises 5.1 m from the breech to the mouth's V.
 * `halfBeam` may be a pair `[at the first station, at the last]` for a run
 * that widens as the bell does. It is `unlit` for the reason the seams
 * are: the block lights it firing and nowhere earlier.
 *
 * `notch` cuts the mouth open from above (#2068): the lip's crown and keel
 * points are drawn forward along their own ridges to the station `notch`,
 * which lies on the skin's last run, so the lip is a V in plan between its
 * two corners and each facet it crosses is still a plane (`cutLip`). The
 * silhouette law draws the Order "in straight edges … straight lines
 * meeting at points" (docs/factions.md, "The Knights: blade and instrument,
 * mirrored"), and a lathe's flat stern showed no mouth to the plan at all.
 * With a notch, a spine whose last station is the notch's is drawn to a
 * point there, on the skin, since the ridge it rides ends at that point.
 *
 * Skirt, crown, the seams in bearing order, then the spine.
 */
export function bell(root, { alloy, unlit }, opts) {
  const { outer, bore, shoulder, flat = [0.3, 1], seams = null, spine = null } = opts;
  const { notch = null } = opts;
  const [h, w] = flat;
  const forward = outer.filter(([x]) => x > shoulder);
  const aft = outer.filter(([x]) => x <= shoulder);
  // The bore's last station is the lip's inner edge and `aft`'s first its
  // outer, so the segment between them is the lip's own face.
  const skirt = spar(root, 'bell_skirt', alloy, { profile: [...bore, ...aft], facets: 6, flat });
  if (notch !== null) cutLip(skirt.geometry, bore, aft, notch);
  spar(root, 'bell_crown', alloy, {
    profile: [aft[aft.length - 1], ...forward],
    facets: 6,
    flat,
  });
  const onRidge = (x, a) => {
    const r = radiusAt(outer, x);
    return [x, r * h * Math.cos(a), r * w * Math.sin(a)];
  };
  if (seams) {
    const { from, to, section, bearings = [Math.PI / 3, (2 * Math.PI) / 3] } = seams;
    const all = [...bearings, ...bearings.map((a) => -a).reverse()];
    all.forEach((a, i) => {
      const p0 = onRidge(from, a);
      const p1 = onRidge(to, a);
      const mid = p0.map((v, k) => (v + p1[k]) / 2);
      const length = Math.hypot(...p1.map((v, k) => v - p0[k]));
      const seam = add(root, `crown_seam_${i}`, box(length, section[0], section[1]), unlit, mid);
      alongFrame(
        seam,
        p1.map((v, k) => v - p0[k]),
        [0, -Math.sin(a) * w, Math.cos(a) * h]
      );
    });
  }
  if (spine) {
    const { stations, halfBeam, halfHeight, lift } = spine;
    const [b0, b1] = Array.isArray(halfBeam) ? halfBeam : [halfBeam, halfBeam];
    const n = stations.length - 1;
    add(
      root,
      'crystal_spine',
      uvAlike(
        sweep(
          stations.map((x, i) =>
            notch !== null && i === n && x === notch
              ? [x, 0, 0, onRidge(x, 0)[1]]
              : [x, b0 + ((b1 - b0) * i) / n, halfHeight, onRidge(x, 0)[1] + lift]
          ),
          [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ]
        )
      ),
      unlit
    );
  }
}

/**
 * The emitter rail — the Tocsin's barrel (#786): "the barrel stands out of
 * the crown: a faceted emitter rail on the centreline, a third of the
 * length, ending in a crystal muzzle collar" (docs/asset-prompts-3d.md,
 * Block 3, the siege hulls). The turret's `railGun` is the idiom — a
 * straight instrument, not a tube — and not the builder: it is the Z-long
 * export's barrel in its own frame, named `r`/`l`, and it ends in a pyramid
 * and a pip where this ends in a collar. Nor `lance`, the Reciter's needle,
 * a spar drawn to a point with a lit bar let into it, which the Tocsin's
 * block refuses by name; nor `spike`, the Lance's open rail with a torpedo
 * lying in it. This is a closed rail with nothing in it.
 *
 * Four parts on the axis, in order: `emitter_barrel`, a four-facet spar
 * (`spar`) on `barrel`'s stations, alloy, its after end buried in the
 * crown; `breech_collar`, a six-facet ring on `breech`'s stations, bore and
 * all, in the hull's shadow indigo, which caps the crown's open apex and
 * marks where the barrel enters it; `emitter_rail`, a four-facet spar on
 * `rail`'s stations let into the barrel's top, in the seam family's unlit
 * finish — the block lights the rail under way and firing, and a lamp dark
 * at rest is a lamp this pipeline never shows (models-plan.md §3.2, rule
 * 2); and `muzzle_collar`, the Lance's collar exactly — a six-facet crystal
 * ring lathed on `collar`'s stations with a vertex on the crown — and a
 * lamp, whole, the resting light the block names. Its forward face is the
 * bow and nothing stands over it, so it is the unoccluded upward emitter
 * every hull needs (§3.2, rule 5).
 */
export function emitterRail(
  root,
  { alloy, shadow, unlit, node },
  { barrel, breech, rail, collar }
) {
  spar(root, 'emitter_barrel', alloy, barrel);
  spar(root, 'breech_collar', shadow, { facets: 6, ...breech });
  spar(root, 'emitter_rail', unlit, rail);
  spar(root, 'muzzle_collar', node, { facets: 6, ...collar });
}

/**
 * The brace blades — the Tocsin's (#786): "at the lip's two corners brace
 * blades that swing out and down when the hull stops, and lock … under way
 * the blades fold flat along the skirt" (docs/asset-prompts-3d.md, Block 3,
 * the siege hulls). Built swung out and locked (models-plan.md §3.5),
 * because that is the state the hull fires in and the track an enemy sees.
 *
 * Each blade is one plane of the Order's wing thickness hinged along the
 * lip's flank: `hinge.at` is a point `[x, z]` on the starboard flank's
 * surface and `hinge.along` the flank's direction there in plan, pointing
 * forward, so the hinge line is the skin's own edge and a blade folded flat
 * would lie against it. `outline` is the blade's plan in the hinge's frame —
 * `[along, out]`, the root on `out = 0` — and the whole plane is turned
 * `anhedral` radians down about the hinge (`alongFrame`): out and down in
 * one motion, which is what one hinge gives. A `pin` is the hinge itself, a
 * six-facet rod of `pin.r` by `pin.length` lying in the hinge line, half in
 * the skin, in shadow indigo. The `edge` is a crystal strip `edge.width`
 * wide along the blade's forward edge — the outline's first point to its
 * last — stopping `edge.short` short of the bevel (`strip`), a plane of its
 * own stood `edge.t` thick so it rides the blade's face: the Clarion's wing
 * edge on a blade that points down. It is clad and cold: the block lights
 * nothing on the blades in any band.
 *
 * Port is the mirror of starboard through the centre plane, as a rotation:
 * the frame's x and y have their z negated and its z has x and y negated
 * (M·R·M for the reflection M), and the outline is mirrored by `plane`, so
 * the pair is exact to the digit. Starboard first: pin, blade, edge.
 */
export function braceBlades(root, { alloy, crystal, shadow }, opts) {
  const { hinge, outline, t = 0.9, anhedral, pin = null, edge = null } = opts;
  const [hx, hz] = hinge.at;
  const [ax, az] = hinge.along;
  const along = Math.hypot(ax, az);
  const c = Math.cos(anhedral);
  const s = Math.sin(anhedral);
  // Starboard: x along the hinge (forward), z out and down the anhedral.
  const X = [ax / along, 0, az / along];
  const Z = [(-az / along) * c, -s, (ax / along) * c];
  const frame = (mesh, sgn) =>
    alongFrame(mesh, [X[0], X[1], sgn * X[2]], [sgn * Z[0], sgn * Z[1], Z[2]]);
  const toward = outline
    .reduce((acc, [x, z]) => [acc[0] + x, acc[1] + z], [0, 0])
    .map((v) => v / outline.length);
  // The forward edge: from the root's forward corner, the outline's
  // first point, to the forward bevel corner, its last.
  const fore = outline[0];
  const bevel = outline[outline.length - 1];
  const lip = edge && strip(fore, bevel, edge.width, toward, { inset: [0, edge.short] });
  const board = lip ? rebate(outline, lip) : outline;
  bothSides((side, sgn) => {
    const at = [hx, 0, sgn * hz];
    if (pin) {
      const rod = cyl(pin.r, pin.r, pin.length, 6);
      rod.rotateZ(-Math.PI / 2);
      frame(add(root, `brace_pin_${side}`, rod, shadow, at), sgn);
    }
    const blade = plane(root, `brace_blade_${side}`, alloy, { outline: board, t, y: 0 }, sgn);
    blade.position.set(...at);
    frame(blade, sgn);
    if (lip) {
      const rim = plane(
        root,
        `brace_edge_${side}`,
        crystal,
        { outline: lip, t: edge.t, y: 0 },
        sgn
      );
      rim.position.set(...at);
      frame(rim, sgn);
    }
  });
}

/* --------------------------------------------------------------------------
 * The carrier and its craft (#840): the Offertory, whose deck launches only
 * into its own cone, and the Versicle it launches. The craft is a hull of
 * its own, drawn as its own entity whenever it is in the water, and a craft
 * aboard is not an entity at all (docs/systems-combat.md §15, "The deck"), so
 * the carrier is built with its cradles empty — a Versicle modelled into
 * one would be drawn twice whenever the flight is out. What the cradle
 * carries instead is the craft's *shape*: each is cut to the Versicle's own
 * plan with a hand's clearance, so the craft that fits it is legible from
 * the empty cradle, and the two scripts are held to one outline here rather
 * than to two copies of it.
 * ------------------------------------------------------------------------ */

/**
 * The Versicle in plan — the widest thing at every station, as
 * hulls/versicle.mjs draws it: the starboard half, `[x, z]` about the
 * craft's own midship, bow first. The emitter crystal's point at x 11, its
 * base across the nose, the blade's straight flank out to where the guard's
 * leading edge leaves it at 45°, the guard's tip and its bevel, the trailing
 * edge home to the flank, the grip, and the drive prism's base across the
 * flat stern at −11, a hand wider than the grip ahead of it. The Versicle's script asserts its built bounds against this, and the
 * Offertory's cradles (`cradleDeck`) are cut to it, so a craft that grows a
 * metre grows its cradle with it or fails its own build.
 */
export const VERSICLE_PLAN = Object.freeze([
  [11, 0],
  [8.9, 0.45],
  [7, 0.8],
  [3, 1.38],
  [-1.4, 1.9],
  [-3.7, 4.2],
  [-4.7, 3.9],
  [-3.66, 1.81],
  [-5.5, 1.27],
  [-8.5, 1.06],
  [-10.2, 0.8],
  [-11, 1.1],
  [-11, 0],
]);

/** A starboard half-outline, bow first and closing on the axis at both ends, mirrored into the whole plan. */
function mirrorPlan(half) {
  const port = half.slice(1, -1).map(([x, z]) => [x, -z]);
  return [...half, ...port.reverse()];
}

/**
 * A closed plan grown outward by `d` metres: each edge moved out along its
 * own normal and each corner put where its two neighbours meet, the mitre
 * held to `mitre` times `d` so a sharp nose grows a hand and not a spike.
 * Winding-agnostic. The cradle is the craft's plan grown by its clearance,
 * and the coaming the cradle grown by its own width.
 */
function growPlan(outline, d, mitre = 2) {
  const n = outline.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = outline[i];
    const [x1, z1] = outline[(i + 1) % n];
    area += x0 * z1 - x1 * z0;
  }
  const s = Math.sign(area);
  const out = (a, b) => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    return [(s * dz) / len, (-s * dx) / len];
  };
  return outline.map((p, i) => {
    const n1 = out(outline[(i + n - 1) % n], p);
    const n2 = out(p, outline[(i + 1) % n]);
    const bis = [n1[0] + n2[0], n1[1] + n2[1]];
    const len = Math.hypot(...bis);
    const k = Math.min(d / (len / 2), mitre * d);
    return [p[0] + (bis[0] / len) * k, p[1] + (bis[1] / len) * k];
  });
}

/**
 * The flight deck — the Offertory's (#840): "a flight deck laid over the
 * fore half of the crown, with two cradles let into it side by side, each
 * an empty well cut to a Versicle's own plan" (docs/asset-prompts-3d.md,
 * Block 3, the carriers). The Antiphon's `landingDeck` is the idiom — one
 * faceted plate over the crown with wells cut clean through it and a floor
 * under each — and not the builder: its bays are rectangles, and a cradle
 * is the shape of the thing it holds.
 *
 * `outline` is the deck's whole plan, `[x, z]`, `t` thick with its top at
 * `y`, in `deck` — pale alloy since #2033, a deck being body (docs/factions.md,
 * the Knights' value rule), and shadow indigo until then. `plan` is the craft's starboard
 * half-outline (`VERSICLE_PLAN`), and each cradle is that plan mirrored,
 * grown by `clearance` and set at `cradle.x`, `±cradle.z`, bow forward — a
 * well cut through the deck to a `floor` plate `floor.t` thick whose top is
 * `depth` under the deck's. The floor is `floorMat`, darker than the deck,
 * because an empty well has to read as empty by value from straight above
 * (Block 2b, rule 2): a floor the value of the craft would draw a craft on
 * the deck whenever the flight is out. Round each well a coaming `rim.width`
 * wide and `rim.t` tall stands on the deck in `rim` — the cradle's frame.
 * On the Offertory it is pale alloy on a pale-alloy deck, so it reads in
 * relief and the floor alone draws the craft's outline in value.
 *
 * `sill` is the launch sill ahead of each cradle: a strip `sill.width` wide
 * hugging the deck's edge from `sill.a` to `sill.b` (the starboard one,
 * mirrored), inboard of it, `sill.t` thick and bedded in the deck's top. It
 * is a lamp — the Slipway's launch sill, lit at rest as that block lights
 * its own — and it faces straight up over nothing, which is what makes it
 * the unoccluded upward emitter every hull needs (models-plan.md §3.2,
 * rule 5).
 *
 * The deck, then each side starboard first: floor, coaming, sill.
 */
export function cradleDeck(root, { deck, rim: rimMat, floor: floorMat, seam }, opts) {
  const { outline, y, t, plan: half, cradle, clearance, depth, floor, rim, sill } = opts;
  const craft = mirrorPlan(half);
  const at = (pts, sgn) => pts.map(([x, z]) => [cradle.x + x, sgn * cradle.z + z]);
  const well = growPlan(craft, clearance);
  const coaming = growPlan(craft, clearance + rim.width);
  const wells = { s: at(well, 1), p: at(well, -1) };
  const toward = [cradle.x, cradle.z];
  const sillOutline = strip(sill.a, sill.b, sill.width, toward);
  const portSill = sillOutline.map(([x, z]) => [x, -z]);
  const top = rebate(rebate(outline, sillOutline), portSill);
  add(root, 'flight_deck', wellPlate(top, [wells.s, wells.p], t), deck, [0, y - t / 2, 0]);
  bothSides((side, sgn) => {
    const floorY = y - depth - floor.t / 2;
    add(root, `cradle_floor_${side}`, plan(wells[side], floor.t), floorMat, [0, floorY, 0]);
    const frame = wellPlate(at(coaming, sgn), [wells[side]], rim.t);
    add(root, `cradle_rim_${side}`, frame, rimMat, [0, y + rim.t / 2, 0]);
    plane(root, `launch_sill_${side}`, seam, { outline: sillOutline, t: sill.t, y }, sgn);
  });
}

/* --------------------------------------------------------------------------
 * Structures. A settlement is the same architecture grown four ways, so the
 * base / mount / head / barrel family lives here beside the hull vocabulary
 * rather than in any one structure script (#553, off #540 Phase 3).
 *
 * The Order's structures are the hull rules stood on end: bilateral symmetry
 * is exact, the emplacement is a faceted frustum rather than a mound, and the
 * gun is a *rail* — a straight instrument, vaned in crystal, not a tube.
 * ------------------------------------------------------------------------ */

/**
 * The exchanger on the end of a Vent Tap's draw arm, on `bearing` (#608): a
 * crystal prism square in section with pyramid ends, the alloy frame bar
 * over it, the lit seam along the frame's top, the crystal spine — a slim
 * pyramid — standing off the top through it, and the buttress blade wedged
 * between the platform and the exchanger — an instrument, not a vessel, and
 * the one head of the four whose every part is a straight edge. Distances
 * are metres out along the bearing, as the kit's `ventDrawArm` takes them.
 *
 * The prism and the frame are four-facet lofts turned an eighth about their
 * axis, so a flat face is up rather than an edge (kit.mjs `loft`). The
 * approved seam lay inside the frame's section, under its top face, where
 * the top-down bake never saw it, and the audit named it on every arm from
 * #608 to #890, which lifted it onto the frame's top face by `seam.y`: the
 * block burns the whole structure at rest — one band, SIG 55 idle, "lamps
 * along every pipe run" to the exchanger at the run's end — and a lamp
 * under a face is a lamp the chart never shows (models-plan.md §3.2, rule
 * 5).
 */
export function exchangerHead(root, { crystal, alloy, seam }, opts) {
  const { bearing: a, at, prism, frame, seam: strip, spine: crest, buttress: blade } = opts;
  const yaw = [0, -a, 0];
  add(root, 'exchanger_prism', loft(prism.profile, 4, Math.PI / 4), crystal, polar(a, at, prism.y), yaw);
  add(root, 'exchanger_frame', loft(frame.profile, 4, Math.PI / 4), alloy, polar(a, at, frame.y), yaw);
  add(root, 'exchanger_seam', box(...strip.size), seam, polar(a, at, strip.y), yaw);
  // A four-sided pyramid, not an octahedron: the approved file's eight
  // triangles are four faces on a square base with a vertex at its centre
  // (three r169 draws `cyl(0, r, …)` as 2n triangles). The two share a
  // bounding box and differ by a twelfth of their area.
  add(root, 'crystal_spine', cyl(0, crest.r, crest.h, 4), crystal, polar(a, at, crest.y));
  // A triangle in plan — base across the arm at `blade.at`, point reaching
  // `blade.reach` back toward the wellhead — stood on its base rather than
  // centred, which is how the approved file carries it.
  const wedge = plan(
    [
      [-blade.halfBase, 0],
      [blade.halfBase, 0],
      [0, blade.reach],
    ],
    blade.t
  );
  wedge.translate(0, blade.t / 2, 0);
  add(root, 'buttress', wedge, alloy, polar(a, blade.at, blade.y), [0, -(a + Math.PI / 2), 0]);
}

/** A mirrored pair, tagged `r` and `l` — the Order's exact bilateral symmetry. */
export function pair(fn) {
  fn('r', -1);
  fn('l', 1);
}

/**
 * The export's own `_r` placement, on `sgn`'s side of a `pair`: x negated
 * for the `_l`, and the y and z angles with it, which is the mirror of an XYZ
 * Euler across the export's x. The approved turret's every pair decomposes
 * exactly so (#639).
 */
const sided = (sgn, [x, y, z], [a = 0, b = 0, c = 0] = []) =>
  drawn([-sgn * x, y, z], [a, -sgn * b, -sgn * c]);

/**
 * The emplacement: a faceted frustum on the ground, a collar where the head
 * turns, and skirt blades raking outward from it.
 *
 * Every number is the approved turret's own (#639), through kit.mjs `drawn`:
 * the frustum's centre and its `yaw` on the node — the approved octagon is turned an eighth
 * there, and the bake measures the turned box (kit.mjs `fitFootprint`) —
 * the collar the rule's count round and in its tube (`cut`, #919: twelve and
 * four on the turret, where the file had nine and five), and `blades` an object: each blade a four-sided
 * pyramid of radius `r` with its own `[bearing, length]` (radians from +X
 * toward +Z), stood on the `anchor` circle `[radius, y]`, its axis the outward
 * radial with `lift` added to y before normalising, its centre `seat` of its
 * length out along that axis, and turned onto the axis by the one rotation
 * that carries +Y there. That construction regenerates the approved node
 * matrices to the sixth decimal; each pair's `_l` mirrors its `_r` in x, which
 * puts the third pair's `_r` at -x, as the file has it.
 *
 * THE FRUSTUM is the rule's twelve at 32.8 m, turned the file's eighth
 * (#919), and it is one of three parts in the navy that do not mirror port
 * to starboard — with the Sounding Spire's plinth and its cap. The file's
 * was an octagon turned an eighth, a flat to each axis, and its turned box
 * — r (cos + sin)(π/8), 1.31 of its radius — is the turret's after end,
 * the measure `DRAWN` is and every part's scale hangs on. A twelve-gon has
 * a vertex on each axis of its own frame, so its box is the octagon's
 * exactly, and turned the same eighth its turned box is too: the count
 * moves and the turret's size does not. The cost is the mirror. A
 * twelve-gon's lines of symmetry are every fifteen degrees and an eighth
 * of a turn is 22.5, so no vertex and no flat lies on the axis, and its
 * reflection is itself turned fifteen degrees, half a facet: where one
 * side has a corner the other has the middle of a 17 m flat. Any turn
 * that mirrors (none, or half a facet) measures 10.74 or 11.46 for the 11.72 and grows the whole turret 9.1 or
 * 2.3 % to fill the same 120 m, and the owner took the turn over the
 * growth, knowingly (#919, round two). docs/asset-prompts-3d.md Block 2c
 * names the three.
 */
export function emplacement(root, { shadow, steel, dim }, opts) {
  const { at, yaw = 0, r, rTop = r * 0.84, height, collar, blades, cut: rule = METRE } = opts;
  const sides = rule.round(Math.max(r, rTop));
  part(root, 'base_frustum', cyl(rTop, r, height, sides), shadow, drawn(at, [0, yaw, 0]));
  // A torus is born in the XY plane; a collar lies flat, so it is laid down.
  const ring = torus(
    collar.r,
    collar.t,
    rule.round(collar.t),
    collar.facets ?? rule.round(collar.r + collar.t)
  );
  part(root, 'base_collar', ring, steel, drawn([at[0], collar.y, at[2]], [Math.PI / 2, 0, 0]));
  const up = new THREE.Vector3(0, 1, 0);
  blades.each.forEach(([bearing, length], i) => {
    const out = new THREE.Vector3(Math.cos(bearing), 0, Math.sin(bearing));
    const axis = out.clone().setY(blades.lift).normalize();
    const c = out
      .multiplyScalar(blades.anchor[0])
      .setY(blades.anchor[1])
      .addScaledVector(axis, blades.seat * length);
    const q = new THREE.Quaternion().setFromUnitVectors(up, axis);
    const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
    pair((tag, sgn) =>
      part(
        root,
        `skirt_blade_${i}_${tag}`,
        cyl(0, blades.r, length, 4),
        i % 2 ? dim : steel,
        sided(sgn, c.toArray(), [e.x, e.y, e.z])
      )
    );
  });
}

/**
 * The head: a wedge that trains, its visor, the crest above it, and the pair
 * of struts that take the recoil back into the collar. The crest is the one
 * part of an Order structure that stands proud of everything else, which is
 * what makes the kind readable from above at 120 m.
 *
 * Every number is the approved turret's own (#639), through kit.mjs `drawn`,
 * and in the file's order: the two struts first — six-facet rods, `r` `[top,
 * bottom]` by `length`, the `_l` mirroring the `_r` placement in x — on the
 * root, then a `turret_head` node at `at` carrying the wedge (a six-facet
 * frustum, `r` `[top, bottom]` by `height`, its node scaled `scale`), the
 * visor box and the crest, a four-sided pyramid. Returns the head node, which
 * is where `railGun` hangs the rail.
 *
 * The wedge is six-sided rather than square. "Blade-like, crystalline
 * silhouettes" (docs/asset-prompts-3d.md, Block 2) is a facet count as much
 * as a proportion, and a rectangle is the one plan shape this navy never has.
 *
 * The struts were five-sided on the file, a count the Order has no shape
 * for. They are cut as its hexagonal rod (#919) rather than rounded to the
 * rule's four at a metre of radius: a strut is the noun the navy's stays,
 * pins and pipes are, every one of them six, and the feed pipes beside
 * these on the same emplacement are six already.
 */
export function gunHead(root, { shadow, steel, dim }, { at, wedge, visor, crest, struts }) {
  pair((tag, sgn) =>
    part(
      root,
      `recoil_strut_${tag}`,
      cyl(struts.r[0], struts.r[1], struts.length, 6),
      steel,
      sided(sgn, struts.at, struts.rot)
    )
  );
  const head = group(root, 'turret_head', drawn(at));
  const wedgeGeo = cyl(wedge.r[0], wedge.r[1], wedge.height, 6);
  part(head, 'head_wedge', wedgeGeo, dim, drawn([0, 0, 0], [0, 0, 0], wedge.scale));
  part(head, 'head_visor', box(...visor.size), shadow, drawn(visor.at, visor.rot));
  part(head, 'head_crest', cyl(0, crest.r, crest.length, 4), steel, drawn(crest.at, crest.rot));
  return head;
}

/**
 * The rail: root, mid and tip in one straight run from `from` to `to`, with a
 * crystal vane each side of the mid section and the muzzle pip on the end.
 *
 * A rail rather than a barrel because the Order's weapons are instruments —
 * and because a straight run is the shape a top-down map can still read once
 * the emplacement below it has gone dark.
 *
 * Every number is the approved turret's own (#639): a `barrel_group` node
 * under `parent` — the head node `gunHead` returns — at `at`, pitched `pitch`
 * about x, and inside it, each at its own `z` along the group: the root and
 * mid bars (`size`), a vane box each side at ±`x`, the tip — a four-sided
 * pyramid `r` by `length`, stood on its base — and the pip, an orb at the
 * rule's counts (`cut`, #919): four round by two down at the turret's 0.82 m,
 * an octahedron, where the file had five by four. Returns the group.
 */
export function railGun(parent, { steel, dim, vane, pip }, opts) {
  const { at, pitch, root: bar, mid, vanes, tip, pip: dot, cut: rule = METRE } = opts;
  const g = group(parent, 'barrel_group', drawn(at, [pitch, 0, 0]));
  part(g, 'rail_root', box(...bar.size), steel, drawn([0, 0, bar.z]));
  part(g, 'rail_mid', box(...mid.size), dim, drawn([0, 0, mid.z]));
  pair((tag, sgn) =>
    part(g, `rail_vane_${tag}`, box(...vanes.size), vane, sided(sgn, [vanes.x, 0, vanes.z]))
  );
  const stood = drawn([0, 0, tip.z], [Math.PI / 2, 0, 0]);
  part(g, 'rail_tip', cyl(0, tip.r, tip.length, 4), steel, stood);
  part(
    g,
    'muzzle_pip',
    new THREE.SphereGeometry(dot.r, ...rule.orb(dot.r)),
    pip,
    drawn([0, 0, dot.z])
  );
  return g;
}

/**
 * Magazines abaft the emplacement, a feed pipe from each into the collar.
 *
 * Every number is the approved turret's own (#639), in the file's order —
 * both pipes, then both pods: each pipe a six-facet rod, `r` `[top, bottom]`;
 * each pod a capsule of radius `r` and `waist` at the rule's counts (`cut`,
 * #919), laid out as three r184 lays a capsule (kit.mjs `capsule`); the `_l`
 * of each mirroring the `_r` placement in x. At the turret's 5.12 m that is
 * ten round, where the file had seven, and three-step caps as the file had:
 * the rule's half-turn share there is five, which no capsule's two caps
 * draw, so the caps keep the step over — the quarter-turn share the
 * measure reads them by (#1371), so neither meridian is named (`cut`).
 */
export function magazine(root, steel, { pods, pipe, cut: rule = METRE }) {
  pair((tag, sgn) =>
    part(
      root,
      `feed_pipe_${tag}`,
      cyl(pipe.r[0], pipe.r[1], pipe.length, 6),
      steel,
      sided(sgn, pipe.at, pipe.rot)
    )
  );
  pair((tag, sgn) =>
    part(
      root,
      `ammo_pod_${tag}`,
      capsule(pods.r, pods.waist, ...rule.capsule(pods.r)),
      steel,
      sided(sgn, pods.at, pods.rot)
    )
  );
}

/**
 * Navigation marks, flat on an upward face — the only light a turret shows
 * until it fires. Named rather than numbered, because the Order places them
 * in mirrored pairs and a bare index would hide which pair is which. They are
 * the approved turret's spheres of `r` at the export's own `[x, y, z]`, the
 * `_r` at +x (#639), at the rule's counts (`cut`, #919) — four round by two
 * down at 0.82 m, where the file had five by four.
 *
 * Given `on` — the part or parts the marks sit on — each is a bud on the
 * nearest skin among them from its own station, stood its radius off and
 * sunk half of it (kit.mjs `seat`), where the file left it hanging: the
 * Order's four stood 1.4 to 6 m off its emplacement, the resting measure
 * found (#907). Without `on` every mark is at the export's station.
 */
export function navMarks(root, light, { marks, r, on = null, cut: rule = METRE }) {
  for (const [name, x, y, z] of marks)
    pair((tag, sgn) => {
      const station = sided(sgn, [x, y, z]);
      const placement = on ? { at: seat(root, on, station.at, { stand: r, sink: r / 2 }).at } : station;
      const bud = new THREE.SphereGeometry(r, ...rule.orb(r));
      part(root, `nav_mark_${name}_${tag}`, bud, light, placement);
    });
}

/* --------------------------------------------------------------------------
 * The Slipway (#652): the Order's yard on the kit's skeleton (kit.mjs
 * `slipwayBed`, `slipwayGantry`, `slipwayHeadGate`). What is the Order's
 * is the hull on the blocks — a spar, the blade every Order hull is — the
 * posts, which are pyramids: an alloy leg drawn to a point with a crystal
 * finial standing on it, and a taller alloy pylon at the head; and the
 * hall, a blade laid on its side with a crest along its back, five crystal
 * spines each on a lit seam, a lit lip along the slip, and four alloy
 * buttresses wedged against the outer wall. Bilateral to the digit, as the
 * Order is. Every number is the approved slipway-hadron.glb's own and is
 * the default.
 * ------------------------------------------------------------------------ */

/** A gantry leg: a four-sided alloy pyramid 46 m to its point, 32 m out. */
export const slipwayLeg = (alloy) =>
  sidedPost({ name: 'gantry_leg', geo: () => cyl(0, 4, 46, 4), mat: alloy, y: 23, spread: 32 });

/** The finial on a leg: a smaller crystal pyramid standing on the point. */
export const slipwayFinial = (crystal) =>
  sidedPost({ name: 'gantry_finial', geo: () => cyl(0, 2, 8, 4), mat: crystal, y: 50, spread: 32 });

/** A head pylon: the same pyramid 56 m tall, 34 m out. */
export const slipwayPylon = (alloy) =>
  sidedPost({ name: 'head_pylon', geo: () => cyl(0, 6, 56, 4), mat: alloy, y: 28, spread: 34 });

/**
 * The hull in progress on the keel blocks: an alloy spar 122 m long, full
 * a third of the way along and drawn to a point at both ends, laid flat
 * (`spar`, 0.6 tall), with a slim shadow deck on it. The kit's `slipwayBed`
 * calls this between the last block and the sill.
 */
export function slipwayHull(root, { hull: alloy, deck: shadow }, opts = {}) {
  const {
    body = {
      profile: [
        [-110, 0.2],
        [-90, 7],
        [-40, 9],
        [0, 7],
        [12, 0.2],
      ],
      y: 6,
      flat: [0.6, 1],
    },
    deck = { size: [60, 1, 8], at: [-60, 12, 0] },
  } = opts;
  spar(root, 'hull_in_progress', alloy, body);
  add(root, 'hull_in_progress_deck', box(...deck.size), shadow, deck.at);
}

/**
 * One hall flanking the slip, on `sgn`'s side, built into `hall` (the
 * `hall_s` or `hall_p` frame the script makes): the blade hall — a shadow
 * spar 304 m long laid on its side and pressed wide (1.75 across) — with
 * the alloy crest along its back, five crystal spines standing off it
 * each over a lit seam, the alloy lip along the slip's edge with its lit
 * seam, and four alloy buttresses: triangles in plan stood on their base
 * against the outer wall, reaching outward. Every z is `sgn` times the
 * file's, and the buttress is drawn reaching `sgn` outward, so each hall's
 * wedge is its own buffer, as the approved file has them.
 */
export function slipwayHall(hall, { shadow, alloy, crystal, seam }, opts) {
  const {
    sgn,
    z = 54,
    blade = {
      profile: [
        [-152, 0.2],
        [-140, 12],
        [-60, 16],
        [60, 16],
        [140, 12],
        [152, 0.2],
      ],
      y: 6,
      flat: [1, 1.75],
    },
    crest = {
      profile: [
        [-140, 0.2],
        [-120, 4],
        [120, 4],
        [140, 0.2],
      ],
      y: 22,
      flat: [0.8, 1.6],
    },
    spines = { count: 5, from: -100, pitch: 50, r: 4, h: 22, y: 30 },
    seams = { size: [1.2, 0.5, 14], y: 23.5 },
    lip = { size: [320, 3, 8], y: 1.5, z: 27 },
    lipSeam = { size: [300, 0.4, 1], y: 3.1 },
    buttresses = { xs: [-110, -40, 30, 100], halfBase: 8, reach: 20, t: 6, y: -1, z: 78 },
    panelSeams = null,
  } = opts;
  spar(hall, 'blade_hall', shadow, { ...blade, z: sgn * z });
  spar(hall, 'blade_crest', alloy, { ...crest, z: sgn * z });
  for (let i = 0; i < spines.count; i++) {
    const x = spines.from + spines.pitch * i;
    add(hall, `crystal_spine_${i}`, cyl(0, spines.r, spines.h, 4), crystal, [x, spines.y, sgn * z]);
    add(hall, `spine_seam_${i}`, box(...seams.size), seam, [x, seams.y, sgn * z]);
  }
  add(hall, 'slip_lip', box(...lip.size), alloy, [0, lip.y, sgn * lip.z]);
  add(hall, 'lip_seam', box(...lipSeam.size), seam, [0, lipSeam.y, sgn * lip.z]);
  buttresses.xs.forEach((x, i) => {
    const wedge = plan(
      [
        [-buttresses.halfBase, 0],
        [buttresses.halfBase, 0],
        [0, sgn * buttresses.reach],
      ],
      buttresses.t
    );
    wedge.translate(0, buttresses.t / 2, 0);
    add(hall, `buttress_${i}`, wedge, alloy, [x, buttresses.y, sgn * buttresses.z]);
  });
  // The panel pass's seams across the hall's back (#919; `ceramicSeams`,
  // "Panels" below): at each x of `stations`, one alloy strip from the
  // slip-side edge to short of the crest and one from the crest to the
  // outer edge, `w` wide and `h` tall, each laid on the blade under it.
  // Left out, the hall is the approved file's.
  if (panelSeams) {
    const { stations, w, h, inboard, outboard } = panelSeams;
    ceramicSeams(hall, alloy, {
      name: 'hall_seam',
      on: 'blade_hall',
      w,
      h,
      singles: stations.flatMap((x, i) => [
        [`${i}_in`, [x, sgn * inboard[0]], [x, sgn * inboard[1]]],
        [`${i}_out`, [x, sgn * outboard[0]], [x, sgn * outboard[1]]],
      ]),
    });
  }
}

/* --------------------------------------------------------------------------
 * Shared kinds. The Light Scout was the first of the six kinds every navy
 * models (#588, off #540 Phase 3), and the Order's approved export was
 * blades: a fore blade and an aft one, four-sided crystal prisms drawn to
 * a point and edged in pale alloy, a canopy, guard wings, four fins and a
 * drive — the same prism fourteen times. The Abyssal Submersible is still
 * a port of its export and takes the export's own numbers (kit.mjs
 * `drawn`); hulls/light-scout-pelagia.mjs states the scale decision it
 * follows. The Light Scout, the Corvette and the Cruiser are built since
 * #2032, from the same prism: "The three size classes", below. The
 * Harvester is built since #2031: "The Harvester", below them.
 * ------------------------------------------------------------------------ */

/**
 * A crystal prism: a four-sided spar along the length, `fore` and `aft` its
 * two end radii — a blade when one end is drawn to a point, a fin when it is
 * short and stood on end, a nozzle when it tapers astern — squashed flat by
 * its node's scale. "Blade-like, crystalline silhouettes" (Block 2) is a
 * facet count, and on this hull the count is four.
 *
 * The four Z-long kinds behind the scout (#649) are the same prism at their
 * own sizes, with two more readings of it. `facets` is the rule's count on
 * the Submersible's pressure hull (`cut`, #919) — its three lengths of hull
 * and four pressure bands are one drum drawn rounder, eight at 3.9 m, and
 * "heavy segmented pressure carapace" said the Order's way is a faceted
 * tube; the bow tip on its point, half a metre across, is the rule's four
 * where the file had the hull's eight — and four everywhere else. Until
 * #2032 an `upright` option left the prism standing on the export's y for
 * the guard wings of the Corvette and the Cruiser, struts between two
 * points in those two ports; the redraw took the wings and the option.
 */
export function prism(root, mat, opts) {
  const { name, fore, aft, length, facets = 4, ...placement } = opts;
  return part(root, name, cyl(fore, aft, length, facets).rotateX(Math.PI / 2), mat, placement);
}

/**
 * The mirrored pair as the four Z-long shared-kind exports draw one — `_p`
 * first, at the export's +x, and `_s` its mirror across it — is the kit's
 * `flanks`/`flank` (#649): it was written here first, the Consortium's
 * module grew the same one, and two copies of a side rule is what #642 was
 * about. Re-exported so the Order's hulls read as one vocabulary.
 */
export { flanks, flank } from '../kit.mjs';

/**
 * The Chorister's cage: four struts of alloy holding the bladder's segments
 * in line — "grown chitin over a pressure bladder" (the Chorister block)
 * said the Order's way is a bladder held in a frame. Each is a four-facet
 * rod tapering from `r[0]` at its head to `r[1]` at its foot, `length`
 * long, born standing on y, at ±`at[0]` along the hull and ±`at[2]` across
 * it at height `at[1]`, leaned `lean` about x toward the centreline —
 * numbered aft first and the +z one of each pair first, which is how the
 * approved file counts them (chorister-hadron.glb, #649). An X-long export,
 * so nothing here is yawed. The cage stands about the origin, where the
 * Chorister's middle segment is; the station `x` it took for the Acolyte's
 * frame went with that frame in #2031.
 */
export function cage(root, alloy, { r, length, at, lean }) {
  [
    [-1, 1],
    [-1, -1],
    [1, 1],
    [1, -1],
  ].forEach(([sx, sz], i) =>
    add(
      root,
      `cage_strut_${i}`,
      cyl(r[0], r[1], length, 4),
      alloy,
      [sx * at[0], at[1], sz * at[2]],
      [-sz * lean, 0, 0]
    )
  );
}

/* --------------------------------------------------------------------------
 * The three size classes (#2032, off #2023) — the Light Scout, the Corvette
 * and the Cruiser as docs/factions.md "Silhouette law" asks them, and the
 * first three of the shared kinds built rather than ported. Until then all
 * three were one plan at three scales, a shadow-indigo blade edged in alloy
 * with a guard wing each side, and the law's measure read them 0.80 to 0.83
 * alike under a band of 0.75.
 *
 * Each is now one blade drawn to its own beam (`kiteBlade`) and, beside it,
 * the instrument docs/asset-prompts-3d.md Block 3 records for its class
 * (SIZE CLASS — Hadron Knights): the scout's bar (`hydrophoneBar`), the
 * Corvette's fork (`forkTines`) and the Cruiser's ring (`crystalRing`). The
 * block's 4 m is the law's own floor — a part narrower than 4 m is under
 * 2 px at the chart's smallest size — so each builder takes its widths in
 * metres and a script states them in its header as measured.
 *
 * Every builder here is in metres in the kit's frame, bow on +X, and cuts
 * the section these three were always cut to: `prism`, the four-sided
 * crystal prism standing on its corner, a ridge on the crown and a knife
 * edge at each chine. So from above every edge is straight and every end a
 * point, and the one round is the ring. In value the blade is pale alloy,
 * the lightest thing in the plan, and shadow indigo and crystal ride on it
 * (the law, "The Knights", in value) — the reverse of the approved exports,
 * whose blades were indigo under an alloy edge.
 * ------------------------------------------------------------------------ */

/**
 * A blade as a kite: two prisms base to base at the `shoulder`, the fore
 * one drawn to a true point at `bow` and the after one to `stern.half` of
 * beam at `stern.x`, where the drive's collar closes it. `shoulder` is
 * `{ x, half, height }` — the widest station, half its beam, and how far
 * the ridge stands over the axis there; the press is the same on both
 * prisms, so the ridge and both chines run straight from the shoulder to
 * each end. `name` gives `<name>_fore` and `<name>_aft`.
 *
 * `nose` is for a blade that carries an instrument across its end and not
 * beside it (the Harvester's cutter bar, #2031): the fore prism is drawn in
 * to `nose` of half-beam at `bow` and cut square there, inside the part
 * that crosses it, where every other blade is drawn to its point. Left at
 * 0 the blade is what it always was.
 *
 * Returns the blade as a script needs it to place anything on it:
 * `halfBeam(x)`, the chine's distance from the keel at a station, and
 * `crown(x)`, the ridge's height over the root's y = 0 there. Both are the
 * prisms' own straight lines, so a part placed by them sits on the skin.
 * `y`, the axis's height, comes back too, for a builder that tests a
 * mount against the skin (`plectrumBlades`).
 */
export function kiteBlade(root, mat, opts) {
  const { name = 'blade', bow, shoulder, stern, nose = 0, y = 0 } = opts;
  const scale = [1, shoulder.height / shoulder.half, 1];
  const run = (tag, from, to, aft, fore) =>
    prism(root, mat, {
      name: `${name}_${tag}`,
      fore,
      aft,
      length: to - from,
      at: [(from + to) / 2, y, 0],
      scale,
    });
  run('fore', shoulder.x, bow, shoulder.half, nose);
  run('aft', stern.x, shoulder.x, stern.half, shoulder.half);
  const halfBeam = (x) =>
    x >= shoulder.x
      ? nose + ((shoulder.half - nose) * (bow - x)) / (bow - shoulder.x)
      : stern.half + ((shoulder.half - stern.half) * (x - stern.x)) / (shoulder.x - stern.x);
  return { halfBeam, crown: (x) => y + halfBeam(x) * scale[1], bow, shoulder, stern, y };
}

/**
 * A run along a blade's ridge: a box `size` `[tall, wide]` from station
 * `from` to `to`, astride the crown and pitched to its slope, its top
 * `proud` of the ridge at both ends. `blade` is what `kiteBlade` returned.
 * A run stays on one side of the shoulder, where the ridge is one straight
 * line; a script that wants one across it lays two. It is how a spine, an
 * inlay, a lit seam and a mark on the keel line are all put on a crown
 * that falls toward both ends: a level box there is buried at one end and
 * hangs over the skin at the other.
 */
export function ridgeRun(root, name, mat, blade, { from, to, size: [tall, wide], proud }) {
  const rise = blade.crown(to) - blade.crown(from);
  const pitch = Math.atan2(rise, to - from);
  const length = Math.hypot(to - from, rise);
  const top = (blade.crown(from) + blade.crown(to)) / 2 + proud;
  return add(
    root,
    name,
    box(length, tall, wide),
    mat,
    [(from + to) / 2, top - (tall / 2) * Math.cos(pitch), 0],
    [0, 0, pitch]
  );
}

/**
 * A prism let into a blade's crown — a canopy, a control prism: a
 * four-sided point lying on the keel line from its base at station `from`
 * to its point at `to`, `2 · half` across at the base. `prism` laid level
 * on a crown stands its side corners over the flank, since the flank falls
 * away under them; this one is seated by the skin. The base's side corners
 * lie `sink` under the flank's facets and the point `sink` under the
 * ridge, and both the lateral edges and the flank are straight between
 * those stations, so each edge is under the skin by `sink` its whole
 * length and only the two upper facets show. The base's upper corner
 * stands `proud` of the ridge, which is what there is of it to see from
 * the side. A prism stays ahead of the shoulder or abaft it, where the
 * flank is one facet. `blade` is what `kiteBlade` returned.
 */
export function crownPrism(root, name, mat, blade, { from, to, half, proud, sink = 0.05 }) {
  const skin = blade.crown(from) * (1 - half / blade.halfBeam(from)) - sink;
  const point = blade.crown(to) - sink;
  const pitch = Math.atan2(point - skin, to - from);
  // The base is square to the prism's own axis, so its upper corner leans
  // aft by the pitch; `proud` is measured where that corner stands.
  const tall = (blade.crown(from) + proud - skin) / Math.cos(pitch);
  return prism(root, mat, {
    name,
    fore: 0,
    aft: 1,
    length: Math.hypot(to - from, point - skin),
    at: [(from + to) / 2, (skin + point) / 2, 0],
    rot: [0, 0, pitch],
    scale: [1, tall, half],
  });
}

/**
 * The Light Scout's instrument: "a bar, one straight hydrophone bar at
 * right angles to the keel abaft amidships, standing clear of the blade on
 * both sides and drawn to a point at each end". One alloy prism laid
 * athwartships through the blade at station `x`, `chord` across fore and
 * aft and `height` from its keel edge to its ridge, reaching `half` each
 * side of the keel at that full chord; then a crystal point `tip` long on
 * each end, which is the hydrophone — "two hydrophones a known distance
 * apart, and the scout listens across it" (Block 3). So the bar is
 * `2 · (half + tip)` from point to point and `chord` across everywhere
 * between the two points' bases, the blade's crossing included.
 *
 * The bar, then the starboard hydrophone, then the port one (`bothSides`,
 * port −z, #642). The port point is the starboard one turned half round
 * about the vertical, and a pyramid on a diamond base is its own mirror.
 */
export function hydrophoneBar(root, { alloy, crystal }, { x, y = 0, half, tip, chord, height }) {
  const r = chord / 2;
  const scale = [1, height / chord, 1];
  prism(root, alloy, {
    name: 'hydrophone_bar',
    fore: r,
    aft: r,
    length: 2 * half,
    at: [x, y, 0],
    rot: [0, -Math.PI / 2, 0],
    scale,
  });
  bothSides((side, sgn) =>
    prism(root, crystal, {
      name: `hydrophone_${side}`,
      fore: 0,
      aft: r,
      length: tip,
      at: [x, y, sgn * (half + tip / 2)],
      rot: [0, (-sgn * Math.PI) / 2, 0],
      scale,
    })
  );
}

/**
 * The Corvette's instrument: "a fork, two straight tines parallel to the
 * keel, one each side of the bow, each carried clear of the blade on a
 * pylon with open water between tine and blade". Each tine is an alloy
 * prism on an axis at ±`z`, `height` deep at its root and `chord` `[root,
 * end]` across — its full chord at the root, `shaft[0]`, drawn in straight
 * to the lesser at `shaft[1]`; ahead of it a crystal point to `tip`, and
 * abaft the root a short alloy heel `heel` long, so the tine is a point at
 * both ends and widest at its root. The `pylon` is one shadow-indigo plate
 * a side, `t` thick at height `y`, a parallelogram in plan: `blade` its two
 * stations `[aft, fore]` at `inner` off the keel, inside the blade, and
 * `tine` its two on the tine's own axis. Raked forward on purpose — a pylon
 * square to the keel is a bar across the blade, and the bar is the scout's.
 *
 * `hardpoints` are the Corvette block's "visible torpedo hardpoints": a
 * torpedo lying fore and aft on the pylon's back at each of `hardpoints.z`
 * off the keel, an alloy prism `2 · r` across and `length` long drawn to a
 * point ahead, centred on the pylon's chord at that distance and let `sink`
 * into the plate. Each lies wholly inside the pylon's outline, so the plan
 * is the pylon's and the water beside the tine stays what it was.
 *
 * `light` is a running light along each tine's ridge, a `seam` box `size`
 * `[tall, wide]` over the stations `run` `[from, to]` of the shaft, pitched
 * to the ridge's fall and `proud` of it at both ends — the Corvette block's
 * "running lights along the hull line", on the line the tine draws. Left
 * out for a tine that is dark.
 *
 * Returns what a script needs to state the water beside a tine: `ridge(x)`,
 * the crown's height at a station of the shaft, and `inner(x)`, the inboard
 * edge's distance from the keel there. Starboard first: tine, point, heel,
 * pylon, torpedoes inboard first, light (`bothSides`, port −z, #642).
 */
export function forkTines(root, { alloy, crystal, shadow, seam }, opts) {
  const { z, chord, height, shaft, tip, heel, y = 0, pylon, hardpoints = null } = opts;
  const { light = null } = opts;
  const [r0, r1] = chord.map((c) => c / 2);
  const scale = [1, height / chord[0], 1];
  const half = (x) => r0 + ((r1 - r0) * (x - shaft[0])) / (shaft[1] - shaft[0]);
  const ridge = (x) => y + half(x) * scale[1];
  bothSides((side, sgn) => {
    prism(root, alloy, {
      name: `tine_${side}`,
      fore: r1,
      aft: r0,
      length: shaft[1] - shaft[0],
      at: [(shaft[0] + shaft[1]) / 2, y, sgn * z],
      scale,
    });
    prism(root, crystal, {
      name: `tine_point_${side}`,
      fore: 0,
      aft: r1,
      length: tip - shaft[1],
      at: [(shaft[1] + tip) / 2, y, sgn * z],
      scale,
    });
    prism(root, alloy, {
      name: `tine_heel_${side}`,
      fore: r0,
      aft: 0,
      length: heel,
      at: [shaft[0] - heel / 2, y, sgn * z],
      scale,
    });
    plane(
      root,
      `tine_pylon_${side}`,
      shadow,
      {
        outline: [
          [pylon.blade[0], pylon.inner],
          [pylon.blade[1], pylon.inner],
          [pylon.tine[1], z],
          [pylon.tine[0], z],
        ],
        t: pylon.t,
        y: pylon.y ?? y,
      },
      sgn
    );
    if (hardpoints) {
      const mid = (pair) => (pair[0] + pair[1]) / 2;
      hardpoints.z.forEach((off, i) => {
        const out = (off - pylon.inner) / (z - pylon.inner);
        prism(root, alloy, {
          name: `torpedo_${i}_${side}`,
          fore: 0,
          aft: hardpoints.r,
          length: hardpoints.length,
          at: [
            mid(pylon.blade) + out * (mid(pylon.tine) - mid(pylon.blade)),
            (pylon.y ?? y) + pylon.t / 2 + hardpoints.r - hardpoints.sink,
            sgn * off,
          ],
        });
      });
    }
    if (light) {
      const [from, to] = light.run;
      const [tall, wide] = light.size;
      const rise = ridge(to) - ridge(from);
      const pitch = Math.atan2(rise, to - from);
      add(
        root,
        `tine_seam_${side}`,
        box(Math.hypot(to - from, rise), tall, wide),
        seam,
        [
          (from + to) / 2,
          (ridge(from) + ridge(to)) / 2 + light.proud - (tall / 2) * Math.cos(pitch),
          sgn * z,
        ],
        [0, 0, pitch]
      );
    }
  });
  return { ridge, inner: (x) => z - half(x) };
}

/**
 * The Cruiser's instrument: "a ring, one crystal ring about the blade,
 * carried clear of it on spokes, with open water between ring and blade in
 * every quarter". One crystal band lying flat about a vertical axis at
 * station `x`, its middle line `r` from the axis and `band` across, cut the
 * rule's count round (`cut`, #919; twelve at any radius a hull would draw)
 * and turned half a facet, so a flat lies across the keel fore and aft and
 * one faces each beam; the section is the prism's diamond pressed to
 * `height`, a ridge on the crown. Across a flat of twelve the band is
 * `band · cos 15°` in plan and its inner edge `(r − band / 2) · cos 15°`
 * from the axis; a script's header states both as measured.
 *
 * The ring rides at `y`, over the blade's crown where it crosses the keel,
 * so the band is whole from above and no part of it is the blade's. What
 * carries it: a `spoke` on each beam, a four-facet alloy rod `[root, tip]`
 * in radius pressed to `press` of its depth, from `from` — `[y, z]` on the
 * blade's flank — to the band's inner flat; and a `post` on the keel under
 * each crossing, a four-facet alloy pillar of `post.r` from `post.fore` and
 * `post.aft`, the crown's heights there, up into the band. Two spokes and
 * the blade's own two crossings quarter the water inside the ring.
 *
 * `thread` is the ring's lamp, a lit band `thread.width` across riding the
 * crown's ridge all the way round — "a ring has no bearing: the command
 * hull is loud all round" (Block 3) — and is left out for a ring that is
 * cold. Ring, thread, the starboard spoke and the port one, the fore post
 * and the after one.
 */
export function crystalRing(root, { crystal, alloy, seam }, opts) {
  const { x, y, r, band, height, spoke, post, thread = null } = opts;
  const round = METRE.round(r + band / 2);
  const flat = Math.cos(Math.PI / round);
  // The half-facet turn and the quarter turn that lays the ring down are
  // cut into the buffer, not put on the node as `ring` puts them: the bake
  // and the conn view size a model by each part's own box carried through
  // its node (kit.mjs `metreTrue`), and a twelve-sided ring turned 15° on
  // its node carries a box 1.22 times its width — 5.6 m of empty map on
  // each beam of the Cruiser, at the first build.
  const lay = (name, mat, tube, tall, at) => {
    const geo = torus(r, tube, METRE.round(tube), round);
    geo.rotateZ(Math.PI / round);
    geo.rotateX(Math.PI / 2);
    return add(root, name, geo, mat, [x, at, 0], [0, 0, 0], [1, tall / (2 * tube), 1]);
  };
  lay('crystal_ring', crystal, band / 2, height, y);
  if (thread) lay('ring_thread', seam, thread.width / 2, thread.height, y + height / 2);
  const inner = (r - band / 2) * flat;
  bothSides((side, sgn) => {
    const mesh = bone(
      root,
      `ring_spoke_${side}`,
      alloy,
      spoke.r,
      [x, spoke.from[0], sgn * spoke.from[1]],
      [x, y, sgn * (inner + spoke.into)]
    );
    mesh.scale.set(1, 1, spoke.press);
  });
  for (const [end, sgn] of [
    ['fore', 1],
    ['aft', -1],
  ]) {
    const foot = post[end];
    add(root, `ring_post_${end}`, cyl(post.r, post.r, y - foot, 4), alloy, [
      x + sgn * r * flat,
      (y + foot) / 2,
      0,
    ]);
  }
}

/**
 * Armour laid in courses on a blade's flanks — the Cruiser block's "large
 * layered hull", in value as well as in relief. Each of `plates` is `{ x,
 * z, size }`, `size` `[along, across]` and `z` unsigned, drawn on both
 * flanks at one station (`bothSides`, starboard first): a shadow-indigo
 * bed `bed.margin` wider all round and `bed.t` thick, dropped onto the
 * facet under the station and tilted with it (kit.mjs `seat`, `drop`), and
 * on the bed an alloy plate `t` thick. So from above a course is pale
 * plate inside a dark line on a pale hull: the body stays alloy and the
 * indigo is the joint (Block 2b rule 2; the law, "The Knights", in value).
 * `armor_<i>_bed_<side>` then `armor_<i>_<side>`.
 */
export function armourCourses(root, { alloy, shadow }, { on, plates, t, bed }) {
  plates.forEach(({ x, z, size: [along, across] }, i) =>
    bothSides((side, sgn) => {
      const station = [x, 50, sgn * z];
      const under = seat(root, on, station, { stand: bed.t / 2, drop: true });
      add(
        root,
        `armor_${i}_bed_${side}`,
        box(along + 2 * bed.margin, bed.t, across + 2 * bed.margin),
        shadow,
        under.at,
        under.rot
      );
      const over = seat(root, on, station, { stand: bed.t + t / 2, drop: true });
      add(root, `armor_${i}_${side}`, box(along, t, across), alloy, over.at, over.rot);
    })
  );
}

/**
 * Fixed hydrophone masts in a mirrored pair — the Cruiser block's "fixed
 * hydrophone masts", each one upright: a four-facet alloy spar `r` `[foot,
 * head]` in radius and `height` tall standing at `[x, ±z]` with its foot
 * at `y`, and on its head a crystal `finial`, an octahedron of `finial.r`
 * drawn `finial.tall` times as tall as it is wide. The finial is a lamp
 * when a script passes one as `crystal` — a sensor array lit at rest — and
 * cladding otherwise. A mast is a square under 2 m across from above, so
 * it is no bar, fork or ring in plan; it is the conn view's. `mast_<side>`
 * then `mast_finial_<side>`, starboard first.
 */
export function hydrophoneMasts(root, { alloy, crystal: head }, { x, y, z, r, height, finial }) {
  bothSides((side, sgn) => {
    add(root, `mast_${side}`, cyl(r[1], r[0], height, 4), alloy, [x, y + height / 2, sgn * z]);
    crystal(root, `mast_finial_${side}`, head, {
      r: finial.r,
      at: [x, y + height + finial.r * finial.tall * finial.seat, sgn * z],
      scale: [1, finial.tall, 1],
    });
  });
}

/* --------------------------------------------------------------------------
 * The Harvester (#2031, off #2023) — built rather than ported, as the
 * three size classes above are, and the one kind whose block asks for the
 * thing this navy must never draw: "wide cargo body" (the Harvester
 * block). The approved export was that body, a box 20 m in beam on 75 m
 * with a wedge at each end, and the law's measure read it nearest a
 * Consortium hull. The owner's reading
 * (10 December 2026, #2031): every plan with one wide solid cargo body read
 * so, and the Knights carry the cargo in two hold-blades, one a side of a
 * slim keel blade, with the cutter bar across the bow as the instrument.
 *
 * So the kind is `kiteBlade` cut square at its `nose`, and the two
 * builders below: the cargo (`holdBlades`) and the dredge gear
 * (`cutterBar`). Both are in metres in the kit's frame, bow on +X, and
 * every pair is `bothSides`, starboard first, port at −z (#642).
 * ------------------------------------------------------------------------ */

/**
 * A closed plan with each edge moved in by its own distance: `insets[i]` is
 * for the edge from point `i` to the next, and each corner lands where its
 * two neighbours' moved lines meet. `growPlan` moves every edge out by one
 * distance and holds the mitre; this is the cut a table needs, where the
 * leading edge's facet is broader than the tip's and the root's is none.
 */
function insetPlan(outline, insets) {
  const n = outline.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = outline[i];
    const [x1, z1] = outline[(i + 1) % n];
    area += x0 * z1 - x1 * z0;
  }
  const s = Math.sign(area);
  const lines = outline.map(([x, z], i) => {
    const [x1, z1] = outline[(i + 1) % n];
    const len = Math.hypot(x1 - x, z1 - z);
    const dir = [(x1 - x) / len, (z1 - z) / len];
    return { at: [x - s * dir[1] * insets[i], z + s * dir[0] * insets[i]], dir };
  });
  return outline.map((_, i) => {
    const a = lines[(i + n - 1) % n];
    const b = lines[i];
    const det = b.dir[0] * a.dir[1] - a.dir[0] * b.dir[1];
    const t = (b.dir[0] * (b.at[1] - a.at[1]) - b.dir[1] * (b.at[0] - a.at[0])) / det;
    return [a.at[0] + t * a.dir[0], a.at[1] + t * a.dir[1]];
  });
}

/**
 * A blade cut as a table: `outline` is its knife edge, in plan at y = 0,
 * and `table` the flat it rises to `half` over that and falls to `half`
 * under it, one point for each of the outline's — so every edge carries
 * one flat facet up to the crown and one down to the keel, and the part is
 * all straight edges from above and in the round. Where a table point
 * stands over its outline point the facet is a wall, which is how a root
 * is cut that ends inside another part. Either winding, so a mirrored
 * outline builds the mirrored part. Flat-shaded, with the zero UV0 every
 * part of a material's draw must share (kit.mjs `uvAlike`).
 */
function tableCut(outline, table, half) {
  const n = outline.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = outline[i];
    const [x1, z1] = outline[(i + 1) % n];
    area += x0 * z1 - x1 * z0;
  }
  // Listed so the crown's fan faces up, which in the kit's frame is the
  // winding whose `[x, z]` area is negative.
  const order = outline.map((_, i) => (area < 0 ? i : n - 1 - i));
  const points = [
    ...order.map((i) => [outline[i][0], 0, outline[i][1]]),
    ...order.map((i) => [table[i][0], half, table[i][1]]),
    ...order.map((i) => [table[i][0], -half, table[i][1]]),
  ];
  const triangles = [];
  for (let i = 1; i < n - 1; i++) {
    triangles.push([n, n + i, n + i + 1]);
    triangles.push([2 * n, 2 * n + i + 1, 2 * n + i]);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    triangles.push([i, j, n + j], [i, n + j, n + i]);
    triangles.push([j, i, 2 * n + i], [j, 2 * n + i, 2 * n + j]);
  }
  return uvAlike(faceted(points, triangles));
}

/**
 * The Harvester's cargo: "wide cargo body" said the Order's way is two
 * hold-blades, one a side of the keel blade and exactly mirrored. Each is
 * one alloy blade cut as a table (`tableCut`): `outline` its starboard
 * plan, `[x, z]` with z positive, listed root first — the root's after end,
 * its fore end, the tip's fore end, the tip's after end — and `chamfer`
 * how far the table stands in from each of those four edges in turn, the
 * root, the leading edge, the tip and the trailing edge. The knife edge
 * rides at `y` and the table `half` over it. A root drawn on the keel with
 * no chamfer ends inside the keel blade, and the two roots meet there.
 *
 * `bay` is the hold's mouth, one a blade: the outline moved in by
 * `bay.inset`, edge by edge as `chamfer` is, so its fore edge lies along
 * the leading edge and its after one along the trailing edge. A
 * shadow-indigo floor `bay.floor` over the table, and round it an alloy
 * coaming `bay.coaming` `[wide, tall]` standing on the table with the hole
 * cut through it (`wellPlate`), so the mouth is a well as deep as the
 * coaming stands over the floor. Dark inside pale on a pale blade: the
 * body stays alloy and the indigo is the hold (the law, "The Knights", in
 * value).
 *
 * `light` is the running light on each blade, a `seam` box `size` `[tall,
 * wide]` lying fore and aft on the table at `light.z` off the keel over
 * the stations `run` — the Harvester block's "running lights or marks
 * along the hull". Left out for a blade that is dark.
 *
 * Starboard first: blade, coaming, floor, light. Returns `{ table, bay }`,
 * the two starboard outlines as built, for a script's header to state.
 */
export function holdBlades(root, { alloy, shadow, seam }, opts) {
  const { outline, chamfer, y = 0, half, bay, light = null } = opts;
  const table = insetPlan(outline, chamfer);
  const mouth = insetPlan(outline, bay.inset);
  const [wide, tall] = bay.coaming;
  const rim = insetPlan(
    outline,
    bay.inset.map((d) => d - wide)
  );
  const top = y + half;
  bothSides((side, sgn) => {
    const on = (pts) => pts.map(([x, z]) => [x, sgn * z]);
    add(root, `hold_blade_${side}`, tableCut(on(outline), on(table), half), alloy, [0, y, 0]);
    add(root, `bay_frame_${side}`, wellPlate(on(rim), [on(mouth)], tall), alloy, [
      0,
      top + tall / 2,
      0,
    ]);
    add(root, `bay_cavity_${side}`, plan(on(mouth), bay.floor), shadow, [
      0,
      top + bay.floor / 2,
      0,
    ]);
    if (light) {
      const [from, to] = light.run;
      const [high, across] = light.size;
      add(root, `seam_${side}`, box(to - from, high, across), seam, [
        (from + to) / 2,
        top + high / 2,
        sgn * light.z,
      ]);
    }
  });
  return { table, bay: mouth };
}

/**
 * The Harvester's instrument, and its dredge gear: "external intake dredge
 * gear" (the Harvester block) said the Order's way is a cutter bar — one
 * straight alloy bar across the bow, at right angles to the keel and wider
 * than the blade it crosses, with a rank of crystal teeth standing ahead of
 * it. The bar is `hydrophoneBar`'s prism: `chord` across fore and aft and
 * `height` deep on station `x`, at that full chord out to `half` each side
 * of the keel, then an alloy point `tip` long on each end. What tells it
 * from the Light Scout's bar is where it stands and what it carries: on the
 * bow and not abaft amidships, its ends alloy and short where the scout's
 * are crystal hydrophones, and the comb ahead of it.
 *
 * `teeth`: `count` crystal points `pitch` apart about the keel, each a
 * four-sided pyramid `2 · r` across at its heel, pressed to `press` of that
 * in depth and `length` long. Each falls `fall` radians from its heel, at
 * `heel` over the bar's axis and inside the bar, to its point at station
 * `bow` — the points are the hull's bow, and they are pitched at the
 * seabed they cut. The fall is cut into the buffer and not put on the
 * node: a model is sized by each part's own box carried through its node
 * (kit.mjs `metreTrue`), and a pyramid pitched on its node carries a box
 * that overhangs its point, as the approved export's nine did by 0.37 of
 * its units. Numbered from starboard, tooth 0 at +z, as that export
 * numbered them.
 *
 * `brace` and `intake` are a pair each, lying level at their own `y`
 * between two plan points `from` and `to`, `[x, z]` on the starboard side:
 * a four-sided prism `r` `[at from, at to]` in radius, pressed to `press`
 * of its depth. A brace is alloy, from inside the blade's flank out to the
 * bar; an intake is shadow indigo, a throat from its mouth inside the bar
 * drawn aft to a point inside the blade, abaft the bar — what the teeth cut
 * goes down it to the holds.
 *
 * The bar, its starboard end and its port one, the teeth, then the braces
 * and the intakes, starboard first (`bothSides`, port −z, #642).
 */
export function cutterBar(root, { alloy, crystal, shadow }, opts) {
  const { x, y = 0, half, tip, chord, height, teeth, brace, intake } = opts;
  const r = chord / 2;
  const scale = [1, height / chord, 1];
  prism(root, alloy, {
    name: 'cutter_bar',
    fore: r,
    aft: r,
    length: 2 * half,
    at: [x, y, 0],
    rot: [0, -Math.PI / 2, 0],
    scale,
  });
  bothSides((side, sgn) =>
    prism(root, alloy, {
      name: `cutter_bar_end_${side}`,
      fore: 0,
      aft: r,
      length: tip,
      at: [x, y, sgn * (half + tip / 2)],
      rot: [0, (-sgn * Math.PI) / 2, 0],
      scale,
    })
  );
  const drop = teeth.length * Math.sin(teeth.fall);
  for (let i = 0; i < teeth.count; i++) {
    const geo = cyl(0, teeth.r, teeth.length, 4);
    geo.rotateZ(-Math.PI / 2);
    geo.scale(1, teeth.press, 1);
    geo.translate(-teeth.length / 2, 0, 0);
    geo.rotateZ(-teeth.fall);
    add(root, `cutter_tooth_${i}`, geo, crystal, [
      teeth.bow,
      y + teeth.heel - drop,
      ((teeth.count - 1) / 2 - i) * teeth.pitch,
    ]);
  }
  const lay = (name, mat, { r: [aft, fore], from, to, y: level = y, press = 1 }, sgn) =>
    prism(root, mat, {
      name,
      fore,
      aft,
      length: Math.hypot(to[0] - from[0], to[1] - from[1]),
      at: [(from[0] + to[0]) / 2, level, (sgn * (from[1] + to[1])) / 2],
      rot: [0, -sgn * Math.atan2(to[1] - from[1], to[0] - from[0]), 0],
      scale: [1, press, 1],
    });
  bothSides((side, sgn) => lay(`cutter_brace_${side}`, alloy, brace, sgn));
  bothSides((side, sgn) => lay(`intake_${side}`, shadow, intake, sgn));
}

/* --------------------------------------------------------------------------
 * The Acolyte (#2031, off #2023) — built to the law as the Harvester above
 * is. Until then the Order's Acolyte kept the plan the kind's block gave
 * every navy before #2066: three shadow-indigo segments and six limbs
 * walked out and planted, three a side (`plantedLimbs`, which went with
 * that plan). Three limbs a side, each 4 m clear, is the Directorate's limb
 * rule (docs/factions.md, "It is many-limbed"), indigo is no body for this
 * navy, and the law's measure read the plan nearest a Consortium hull. The
 * owner's reading (10 December 2026, #2031): a blade body with the
 * listening dome amidships, and the array as two straight hydrophone bars
 * across the keel, each drawn to a point at both ends, the after one the
 * longer. No limb rank, no fork and no great ear: those are the
 * Directorate's rule.
 *
 * So the kind is `kiteBlade` and `listeningDome`, and the two builders
 * below: the dome's housing (`domeHousing`) and the array (`plantedBars`).
 * Both are in metres in the kit's frame, bow on +X, and every pair is
 * `bothSides`, starboard first, port at −z (#642).
 * ------------------------------------------------------------------------ */

/**
 * The Acolyte's dome housing: "a listening dome sunk low into the middle
 * tergite" (the Acolyte block) said the Order's way is a stone set in a
 * well on a faceted housing. The housing is one alloy part cut as a table
 * (`tableCut`), a hexagon in plan about station `x`: a point on the keel
 * `half[0]` ahead of the station and one as far abaft it, and a flat
 * parallel to the keel `half[1]` off it on each beam, running `half[0]`
 * long. Its knife edge rides at `y`, and the table stands `height` over
 * that and as far under it, `chamfer` in from every edge. A blade passes
 * through it fore and aft, so the two points on the keel lie inside the
 * blade and from above the housing is the two flats and the four edges
 * that run in from them.
 *
 * `well` is where the dome sits: the outline moved in by `well.inset` all
 * round. A shadow-indigo floor `well.floor` thick lies on the table, and
 * round it an alloy coaming `well.coaming` `[wide, tall]` stands on the
 * table with the hole cut through it (`wellPlate`), so the well is as deep
 * as the coaming stands over the floor, and nothing is cut into the
 * housing. From above it is a dark hexagon inside a pale one on a pale
 * hull (the law, "The Knights", in value).
 *
 * Housing, coaming, floor: `<name>_housing`, `<name>_coaming` and
 * `<name>_well`, `name` the Acolyte's `dome` unless a script gives its own
 * (the Lure's is its bladder's, and the hub its fan is rooted in). Returns
 * what a script needs to seat the dome and to state its header: `table`,
 * `rim` and `mouth`, the three hexagons as built, `top` and `bottom`, the
 * table's two faces, and `floor`, the floor's upper face.
 */
export function domeHousing(root, { alloy, shadow }, opts) {
  const { name = 'dome', x, y = 0, half, height, chamfer, well } = opts;
  const [along, across] = half;
  const outline = [
    [x - along, 0],
    [x - along / 2, across],
    [x + along / 2, across],
    [x + along, 0],
    [x + along / 2, -across],
    [x - along / 2, -across],
  ];
  const inset = (d) =>
    insetPlan(
      outline,
      outline.map(() => d)
    );
  const table = inset(chamfer);
  const [wide, tall] = well.coaming;
  const rim = inset(well.inset - wide);
  const mouth = inset(well.inset);
  if (well.inset - wide < chamfer)
    throw new Error(`${name}_coaming: wider than the table it is on`);
  const top = y + height;
  add(root, `${name}_housing`, tableCut(outline, table, height), alloy, [0, y, 0]);
  add(root, `${name}_coaming`, wellPlate(rim, [mouth], tall), alloy, [0, top + tall / 2, 0]);
  add(root, `${name}_well`, plan(mouth, well.floor), shadow, [0, top + well.floor / 2, 0]);
  return { table, rim, mouth, top, bottom: y - height, floor: top + well.floor };
}

/**
 * The Acolyte's array: "hydrophone limbs walked out and planted" (the
 * Acolyte block) said the Order's way is hydrophone bars laid across the
 * keel, each with a hydrophone planted point-down under either end. Each
 * of `bars` is `{ tag, x, half, tip, chord, height, spike, mark }`. The
 * bar is `hydrophoneBar`'s prism: `chord` across fore and aft and `height`
 * deep on station `x`, its axis at `y`, at that full chord out to `half`
 * each side of the keel, then an alloy point `tip` long on each end. So a
 * bar is `2 · (half + tip)` from point to point.
 *
 * `spike` is the hydrophone, one under each end: a four-sided crystal
 * point `2 · spike.r` across and `spike.length` long, `spike.z` off the
 * keel, its base on the bar's axis and its point straight down — the
 * Order's stone for a hydrophone, as the Light Scout's bar carries one on
 * each end, here planted. With `spike.r` under half the chord and `spike.z
 * + spike.r` inside `half`, the base is wholly inside the bar and the bar
 * covers the spike from above.
 *
 * `mark` is the lamp, one over each hydrophone: a `light` box `mark.size`
 * `[along, tall, across]` astride the bar's ridge `mark.z` off the keel,
 * its top `mark.proud` of the ridge. Left out for a bar that is dark. The
 * bar's skin falls `height / chord` for every metre off the ridge, so with
 * `tall − proud` at least `height · along / (2 · chord)` the box's lower
 * corners are under the skin, and with `mark.z + across / 2` inside `half`
 * it is on the full chord. A mark that fails either throws, as a
 * hydrophone does (#2031: a floating lamp is found here, not on a sheet).
 *
 * What tells these from the Light Scout's bar is the count, the ends and
 * the hydrophones: two bars at two stations where the scout carries one,
 * their ends alloy where the scout's are crystal, and the crystal under
 * the bar where the scout's stands outboard of it.
 *
 * A bar at a time, in the order given: `hydrophone_bar_<tag>`, its ends
 * `bar_end_<tag>_<side>`, its hydrophones `hydrophone_<tag>_<side>` and its
 * marks `bar_mark_<tag>_<side>`, each pair starboard first (`bothSides`,
 * port −z, #642).
 */
export function plantedBars(root, { alloy, crystal: stone, light }, { bars, y = 0 }) {
  for (const { tag, x, half, tip, chord, height, spike, mark = null } of bars) {
    const r = chord / 2;
    const scale = [1, height / chord, 1];
    if (spike.r >= r || spike.z + spike.r > half)
      throw new Error(`hydrophone_${tag}: its base stands out of the bar`);
    if (mark) {
      const [along, tall, across] = mark.size;
      if (mark.z + across / 2 > half || tall - mark.proud < (height * along) / (2 * chord))
        throw new Error(`bar_mark_${tag}: it stands off the bar`);
    }
    prism(root, alloy, {
      name: `hydrophone_bar_${tag}`,
      fore: r,
      aft: r,
      length: 2 * half,
      at: [x, y, 0],
      rot: [0, -Math.PI / 2, 0],
      scale,
    });
    bothSides((side, sgn) =>
      prism(root, alloy, {
        name: `bar_end_${tag}_${side}`,
        fore: 0,
        aft: r,
        length: tip,
        at: [x, y, sgn * (half + tip / 2)],
        rot: [0, (-sgn * Math.PI) / 2, 0],
        scale,
      })
    );
    // A point is born apex +y; a half turn about x plants it point-down,
    // its base ring on the bar's axis.
    bothSides((side, sgn) =>
      add(
        root,
        `hydrophone_${tag}_${side}`,
        cyl(0, spike.r, spike.length, 4),
        stone,
        [x, y - spike.length / 2, sgn * spike.z],
        [Math.PI, 0, 0]
      )
    );
    if (mark)
      bothSides((side, sgn) =>
        add(root, `bar_mark_${tag}_${side}`, box(...mark.size), light, [
          x,
          y + height / 2 + mark.proud - mark.size[1] / 2,
          sgn * mark.z,
        ])
      );
  }
}

/* --------------------------------------------------------------------------
 * The Bastion and the Sounding Spire (#652, off #540 Phase 3) — the two
 * r184 structure exports of the Order's that build in their own frame. Both
 * are X-long files (the Bastion 20.9 by 19.34 in plan, the Spire square to
 * the digit), so nothing below goes through `drawn`: every part is `add`ed
 * at the file's own translation, XYZ Euler and scale, and each script holds
 * its footprint with kit.mjs `fitFootprint`. Every pair is the export's
 * `_r`/`_l` (`pair`), and which side each lands on is a fact about the file,
 * said at each builder: the two files mirror their pairs across two
 * different planes, and on an unyawed X-long file a `_r` at +x is on the
 * bow axis and on neither beam.
 * ------------------------------------------------------------------------ */

/**
 * A torus drawn part way round: `angle` radians of a ring of radius `r` and
 * tube `t`, `radial` facets round the tube and `tubular` along the arc,
 * starting on the ring's +x and turning toward its +y — three's own `arc`.
 * The Bastion's eight reinforcement ribs are one of these (0.52π, past the
 * equator by a facet, four-sided); its four conduits were, 0.9 rad each,
 * until #1011 laid them on the dome's facets (`conduits`). Kit `torus`
 * draws only the full ring; a partial one is faction-neutral and is a kit
 * candidate.
 */
export const arc = (r, t, radial, tubular, angle) =>
  new THREE.TorusGeometry(r, t, radial, tubular, angle);

/** A crystal: an octahedron of `r` at `at`, drawn tall by its node's `scale`. */
const crystal = (root, name, mat, { r, at, scale }) =>
  add(root, name, octa(r), mat, at, [0, 0, 0], scale);

/**
 * A ring laid flat at `at`: a torus of `r` and `t`, `radial` by `tubular`,
 * born in the xy-plane, turned `roll` about its own axis and then laid down
 * by a quarter about x — an XYZ Euler of (π/2, 0, roll) applies the z turn
 * first. The Bastion's equator and plinth bands, the Spire's three collars
 * (rolled half a facet) and both files' flanges are all this.
 *
 * Either count left out is the rule's (`cut`, #919): the tube's at `t`, the
 * ring's at its outer radius `r + t`. A caller that cuts a section — a
 * four-sided band, a six-sided flange — passes that count and says so.
 * `half` rolls the ring half a facet instead of by `roll`, whatever its
 * count comes to, so a flat faces each axis: the turn a `plinth` takes, for
 * a band that lies on one, and the Spire's collars'.
 */
export function ring(root, name, mat, opts) {
  const { r, t, radial, at, half = false, cut: rule = METRE } = opts;
  const { tubular = rule.round(r + t) } = opts;
  const { roll = half ? Math.PI / tubular : 0 } = opts;
  const geo = torus(r, t, radial ?? rule.round(t), tubular);
  return add(root, name, geo, mat, at, [Math.PI / 2, 0, roll]);
}

/**
 * A plinth: a frustum of `rTop` over `r`, `h` tall and centred at `y`, the
 * rule's count round (`cut`, #919) and turned half a facet on its node, so
 * a flat faces each axis — the files' own turn, an eighth on their
 * octagons, kept as a rule for whatever the count comes to.
 *
 * The approved files drew every plinth eight-sided. Eight is not the
 * Order's — its sections are the diamond and the hexagon — and a plinth is
 * the foot of a dome, not a prism of its own, so it is cut by the rule:
 * twelve at the Bastion's 156 m, the Spire's 54 and the Bio-reactor
 * vessel's 28. Not the hexagon, which stands six flats inside the
 * twelve-sided dome it carries (a hexagon of the Bastion's 6.7 has an
 * apothem of 5.8 under a dome of 6). The half-facet turn is a twelfth on a
 * twelve-gon, and mirrors across both axes as the octagon's eighth did. A
 * dome's vertices are on the axes, so they stand over its plinth's flats,
 * a half-facet's twist between the two, as an octagonal plinth's corners
 * stood between a twelve-sided dome's before.
 *
 * `facets` and `yaw` are a caller's to pass. The Sounding Spire passes the
 * file's eighth as `yaw` for its plinth and its cap: the plinth's turned
 * box is the measure the Spire's footprint is fitted to (kit.mjs
 * `fitFootprint`), a twelve-gon turned an eighth has the octagon's turned
 * box exactly, and so the count moves and the Spire's size does not — at
 * the cost of the mirror, as on the turret's frustum (`emplacement` says
 * how much, and that the owner took it knowingly).
 *
 * The Bastion's keeps the half facet. Its turned box is the plan's beam
 * and not its length, so no turn changes its size, and the half facet is
 * the turn that mirrors. What the turn does move is the footing of the
 * anchor blades round it, and `anchorBlades` `foot` is the answer to that.
 */
export function plinth(root, name, mat, opts) {
  const { rTop, r, h, y, cut: rule = METRE } = opts;
  const { facets = rule.round(Math.max(r, rTop)) } = opts;
  const { yaw = Math.PI / facets } = opts;
  return add(root, name, cyl(rTop, r, h, facets), mat, [0, y, 0], [0, yaw, 0]);
}

/**
 * The pressure dome under its apex lantern — "a large pressure dome with
 * visible reinforcement ribs" (the Bastion block), the Order's. The dome is
 * a sphere of `dome.r` drawn `dome.theta` down from its pole — 0.52π on the
 * file, past the equator, so its skirt tucks under the band — at the rule's
 * counts `[round, down]` (`cut`, #919; `dome.segments` overrides them),
 * pressed to `dome.scale` on its node at `dome.at`. At the Bastion's 126 m
 * that is twelve round by three down, where the file had twelve by six: a
 * meridian is held to the rule's twelve a turn like any ring, and 0.52π is
 * three of them. The `lantern` and the `finial` are crystals stood on the pole,
 * the finial in the brighter glow, and four `prongs` hold the lantern: a
 * box of `prongs.size` at ±`prongs.reach` along x, `_r` at +x, rolled
 * ∓`prongs.splay` about z so each leans in, and the same box turned across
 * at ±`reach` along z, `_f` at +z, pitched the same way. The x pair shares
 * one buffer; the z pair, the same box with its axes swapped, is drawn
 * twice — the file's.
 */
export function pressureDome(root, { alloy, crystal: lit, glow, shadow }, opts) {
  const { dome, lantern, finial, prongs, cut: rule = METRE } = opts;
  const major = dome.r * Math.max(...(dome.scale ?? [1]));
  const segments = dome.segments ?? rule.orb(major, { thetaLength: dome.theta });
  add(
    root,
    'pressure_dome',
    new THREE.SphereGeometry(
      dome.r,
      segments[0],
      segments[1],
      0,
      Math.PI * 2,
      0,
      dome.theta
    ),
    alloy,
    dome.at,
    [0, 0, 0],
    dome.scale
  );
  crystal(root, 'apex_lantern', lit, lantern);
  crystal(root, 'apex_finial', glow, finial);
  const { size, y, reach, splay } = prongs;
  const along = box(...size);
  pair((tag, sgn) =>
    add(root, `lantern_prong_x_${tag}`, along, shadow, [-sgn * reach, y, 0], [0, 0, -sgn * splay])
  );
  for (const [tag, sgn] of [
    ['f', 1],
    ['b', -1],
  ])
    add(
      root,
      `lantern_prong_z_${tag}`,
      box(size[2], size[1], size[0]),
      shadow,
      [0, y, sgn * reach],
      [-sgn * splay, 0, 0]
    );
}

/**
 * The reinforcement ribs: `yaws.length` pairs of arcs (`arc` above) stood on
 * end — lathed in the ring's own plane, then turned upright by a quarter
 * about z so the arc runs from the pole down past the equator — and yawed
 * round the dome, the `_r` of pair `i` at +`yaws[i]` and the `_l` at
 * −`yaws[i]`, on the dome's `at` and pressed to its `scale`; alloy on the
 * even pairs, shadow on the odd. A rib's `_r` and `_l` mirror across the
 * beam (the export's xy-plane): every `_r` foots at +z, which is starboard
 * (kit.mjs `bothSides`, #642), every `_l` at −z — unlike the lights and the
 * anchor blades on the same file, whose pairs mirror across x. The yaws are
 * 0.35, 1.05, 2.09 and 2.79 rad; parts.mjs prints the last two pairs as
 * (π, π − yaw, −π/2), the same matrix said the other way. The 0.92 is on the
 * y of the rib's *own* frame, which after the quarter turn is the world's
 * x-z, so a rib is a quarter-ellipse 5.41 out by 6.05 up against a dome
 * 5.99 out by 5.51 up. The file's. Each rib is its own buffer, eight in all.
 *
 * `radial` is the rib's section, four on the file. Along its run a rib is a
 * ring like the dome's meridian it lies on, so `tubular` left out is the
 * rule's share of `angle` (`cut`, #919): three at the Bastion's 127 m, the
 * dome's own three, where the file had eighteen over the dome's six.
 */
export function reinforceRibs(root, { alloy, shadow }, opts) {
  const { r, t, radial, angle, yaws, at, scale, cut: rule = METRE } = opts;
  const major = Math.max(...(scale ?? [1]));
  const { tubular = rule.round((r + t) * major, angle) } = opts;
  yaws.forEach((yaw, i) =>
    pair((tag, sgn) =>
      add(
        root,
        `reinforce_rib_${i}_${tag}`,
        arc(r, t, radial, tubular, angle),
        i % 2 ? shadow : alloy,
        at,
        [0, -sgn * yaw, Math.PI / 2],
        scale
      )
    )
  );
}

/**
 * Lit marks in mirrored pairs — the Bastion's twelve port lights, "sustained
 * glow from ports and working lights" (the Bastion block), and the Spire's
 * ten running lights. One sphere of `r` at the rule's counts (`cut`, #919:
 * four round by three down at the Bastion's 2.5 m and by two at the Spire's
 * 1.45, where both files had six by five), drawn once
 * and placed at each `[x, y, z]` of `at` as `${name}_${i}_r` and, at −x, as
 * `${name}_${i}_l`: the pairs mirror across the export's x, the `_r` toward
 * +x — the bow axis on these X-long files, neither beam. A twin of
 * `navMarks` (the turret's orbs through `drawn`) for files that
 * are not yawed; every node shares the one buffer, as both files do.
 *
 * A row may carry a fourth entry, `on`: the part or parts the pair sits
 * on, or a function of the side's tag giving them — `frame_blade_r` for
 * the `_r`, `frame_blade_l` for the `_l` — where each side has its own. A
 * pair given `on` is a bud on the nearest skin among them from its own
 * station, stood its radius off and sunk half of it (kit.mjs `seat`), the
 * `_r`'s seed at +x and the `_l`'s at −x as ever; a row without one is at
 * the file's own station. The Bastion's equator pair stood 0.31 m off its
 * band and 2.6 m off its dome, and eight of the Spire's ten 0.4 to 6.5 m
 * off what they run beside, the resting measure found (#907).
 */
export function lightPairs(root, light, { name, r, at, cut: rule = METRE }) {
  const orb = new THREE.SphereGeometry(r, ...rule.orb(r));
  at.forEach(([x, y, z, on = null], i) =>
    pair((tag, sgn) => {
      const station = [-sgn * x, y, z];
      const rests = typeof on === 'function' ? on(tag) : on;
      const centre = rests ? seat(root, rests, station, { stand: r, sink: r / 2 }).at : station;
      add(root, `${name}_${i}_${tag}`, orb, light, centre);
    })
  );
}

/**
 * A docking collar — "docking collars and external pipework" (the Bastion
 * block) — as a frame of its own: a `dock_${name}` node at `at`, rolled
 * `roll` about z so its y runs out along the beam, and inside it a throat
 * (a frustum of `throat.rTop` over `throat.r`, `throat.h`
 * long, on the node's origin with no transform of its own), a lip, a lit
 * mouth and two fins. The throat, the lip's ring and the mouth are round
 * and take the rule's count (`cut`, #919) — twelve each at 36, 34 and 21 m,
 * where the file had eight; a twelve-gon keeps a vertex on the throat's
 * axis where the octagon had one, so the lip's outboard reach, which is the
 * Bastion's length, is the file's still. The Bastion has two, `starboard` at +x rolled −π/2 and
 * `port` at −x rolled +π/2, each throat pointing outboard along the file's
 * x: the bow axis and not the beam, so neither #642's relabel rule nor its
 * exception applies by the letter, and the names are carried as the file
 * has them.
 *
 * The lip is the file's oddity: a four-sided ring (`lip.r`, `lip.t`) at
 * `lip.y` up the throat with no rotation on its node, so it stands
 * in the frame's xy-plane — edge-on to the throat, a ring the throat runs
 * through — rather than laid round the mouth. A collar's lip wants the
 * quarter turn about x the export never gave it; a port keeps the buffer
 * where it is. The mouth is a thin drum of `mouth.r` by `mouth.t`, lit, on
 * the throat's outer end: its underside on the throat's end face, so its
 * station up the frame is the throat's half-length and half its own
 * thickness. The file had it at 1.4, a hundredth past a throat that ends
 * at 1.3 — the lit disc a hair off the alloy, 0.21 m at 440 m, and the
 * resting measure named both docks' (#907); the end face is the station
 * now and the number is not taken. The fins are four-sided pyramids of
 * `fins.r` by `fins.length` at `fins.y` and ±`fins.z`, canted ±`fins.cant`
 * about x so each leans outboard, `_0` at +z first.
 */
export function dockingCollar(root, { alloy, shadow, crystal: lit }, opts) {
  const { name, at, roll, throat, lip, mouth, fins, cut: rule = METRE } = opts;
  const dock = group(root, `dock_${name}`, { at, rot: [0, 0, roll] });
  const bore = cyl(throat.rTop, throat.r, throat.h, rule.round(Math.max(throat.r, throat.rTop)));
  add(dock, `dock_${name}_throat`, bore, alloy);
  const rim = torus(lip.r, lip.t, 4, rule.round(lip.r + lip.t));
  add(dock, `dock_${name}_lip`, rim, shadow, [0, lip.y, 0]);
  const mouthY = throat.h / 2 + mouth.t / 2;
  const disc = cyl(mouth.r, mouth.r, mouth.t, rule.round(mouth.r));
  add(dock, `dock_${name}_mouth`, disc, lit, [0, mouthY, 0]);
  [1, -1].forEach((sgn, i) =>
    add(
      dock,
      `dock_${name}_fin_${i}`,
      cyl(0, fins.r, fins.length, 4),
      shadow,
      [0, fins.y, sgn * fins.z],
      [sgn * fins.cant, 0, 0]
    )
  );
  return dock;
}

/**
 * The conduits — "external pipework" — four pipes of `t` laid down the
 * dome's facets (#1011): one run drawn in the vertical plane on the bearing
 * `azimuth` (radians from +x toward +z), from `from` out to `to` out in
 * plan, over the facets of the part named `on`, and the same buffer yawed
 * to four bearings — `fore_r` on `azimuth`, `aft_r` on its z-mirror, each
 * `_l` on its `_r`'s x-mirror (`pair`), so `fore` is toward −z for a
 * negative azimuth, as the Bastion's names have it. `fore` before `aft`,
 * `_r` before `_l`; each conduit its own buffer, as the file had them.
 *
 * The run bends where the dome does. Each end station is seated on the
 * facet under it (kit `seat` `drop`), the centreline is laid `h` off that
 * facet along its own slope, and the bend is where the two offset lines
 * meet, over the ridge between the facets (kit `mitredTube`, which cuts
 * the joint on the bisecting plane); `h` is the hexagon's apothem
 * `t · cos(π / radial)` less `sink`, so the pipe lies on a flat sunk `sink`
 * into the skin and every other corner stands proud. Both ends must land
 * on different facets — a run on one facet has no bend and is refused —
 * and the bearing must be a facet's mid-line, where the facet normals lie
 * in the run's plane; one that is not is refused rather than laid askew.
 * All four bearings are seated and measured against the first, since one
 * buffer serves four bearings only where the dome is the same under each;
 * a dome that is not mirrored so is refused too. The tube's count is the
 * rule's at `t` (`cut`, #919), six at the Bastion's 2.95 m; its count
 * along is the two facets it lies on, which is the two #919 gave the arc
 * it replaced.
 *
 * On the Bastion (`azimuth` −π/4, `from` 1.0, `to` 4.9, `sink` 0.03), in
 * the file's units of 21.05 m with metres in brackets: the cap facet under
 * 1.0 out is at y 7.154 and slopes 14.9°, the second band's under 4.9 out
 * at y 4.697 slopes 45.4°, and the centreline runs (ρ 1.023, y 7.242) →
 * (3.050, 6.703) → (4.965, 4.761), runs of 2.097 (44.1 m) and 2.728
 * (57.4 m) with a 30.5° bend 0.095 (2.0 m) over the ring-1 ridge (mid-edge
 * ρ 3.002, y 6.621), `h` 0.091 (1.92 m) and the flat 0.030 (0.63 m) under
 * the skin. The top end's crown is at y 7.36 under the pole's 7.42, 0.6
 * (12.6 m) clear of the lantern crystal (ρ 0.4 at that height on the
 * bearing) and 0.57 (12.0 m) across from the nearest prong; the bottom
 * end stops 0.17 (3.6 m) short of ring 2's mid-edge (ρ 5.136). The ribs at
 * ±20°, ±60°, ±120° and ±160° are 15° off the nearest run, and the sweep
 * (contacts.mjs) lists each conduit against the dome alone. The arcs this
 * replaced — 0.9 rad of a circle of 5.4 about (0, 1.6, 0), draped across
 * the crown — lay 0.22 to 0.64 (4.5 to 13.4 m) under the facets at every
 * corner, crossed one another over the pole and ran through the lantern.
 */
export function conduits(root, steel, opts) {
  const { on, t, azimuth, from, to, sink = 0, cut: rule = METRE } = opts;
  const { radial = rule.round(t) } = opts;
  // The pipe lies on a flat, so its centreline stands an apothem off the
  // skin, less the sink.
  const h = t * Math.cos(Math.PI / radial) - sink;
  // The run's plane through the axis: ρ out along `azimuth`, y up, w across.
  // The facet under each end station on a bearing, and its normal (kit
  // `seat` `drop`), in the run's plane.
  const endsOn = (bearing) => {
    const u = [Math.cos(bearing), 0, Math.sin(bearing)];
    const w = [-Math.sin(bearing), 0, Math.cos(bearing)];
    const inPlane = (v) => [v[0] * u[0] + v[2] * u[2], v[1], v[0] * w[0] + v[2] * w[2]];
    return [from, to].map((rho) => {
      const { at, normal } = seat(root, on, [rho * u[0], 0, rho * u[2]], { drop: true });
      const [pr, py, pw] = inPlane(at);
      const [nr, ny, nw] = inPlane(normal);
      if (Math.abs(nw) > 1e-6 || Math.abs(pw) > 1e-6)
        throw new Error(
          `conduits: the facet under ${rho} out on the bearing ${bearing} is not square to the run's plane`
        );
      // The centreline over this facet: `h` off it, running down its slope.
      return { q: [pr + nr * h, py + ny * h], d: [ny, -nr], down: [-nr, -ny, 0] };
    });
  };
  // The four bearings: `fore_r` on `azimuth`, `aft_r` on its z-mirror, each
  // `_l` on its `_r`'s x-mirror. One buffer serves all four only if the
  // dome reads the same under each, so every bearing is seated and its
  // facets must agree with the `fore_r`'s; the mirror is measured, not
  // assumed.
  const bearings = [];
  for (const [name, az] of [
    ['fore', azimuth],
    ['aft', -azimuth],
  ])
    pair((tag, sgn) =>
      bearings.push({ name: `${name}_${tag}`, bearing: sgn < 0 ? az : Math.PI - az })
    );
  const seated = bearings.map(({ bearing }) => endsOn(bearing));
  const [a, c] = seated[0];
  seated.forEach((ends, i) =>
    ends.forEach((e, k) => {
      const ref = seated[0][k];
      const off = Math.max(
        ...e.q.map((v, j) => Math.abs(v - ref.q[j])),
        ...e.d.map((v, j) => Math.abs(v - ref.d[j]))
      );
      if (off > 1e-6)
        throw new Error(
          `conduits: the facet under ${[from, to][k]} out on the ${bearings[i].name} bearing is ${off} off the fore_r's`
        );
    })
  );
  const cross = (p, q) => p[0] * q[1] - p[1] * q[0];
  const turn = cross(a.d, c.d);
  if (Math.abs(turn) < 1e-9)
    throw new Error('conduits: both ends lie on one facet; a conduit bends where the dome does');
  const s = cross([c.q[0] - a.q[0], c.q[1] - a.q[1]], c.d) / turn;
  const b = [a.q[0] + s * a.d[0], a.q[1] + s * a.d[1]];
  const run = [
    [a.q[0], a.q[1], 0],
    [b[0], b[1], 0],
    [c.q[0], c.q[1], 0],
  ];
  // Each node yaws the one run to its bearing: a yaw of φ about y carries
  // +x to the bearing −φ.
  const wrap = (rad) => Math.atan2(Math.sin(rad), Math.cos(rad));
  for (const { name, bearing } of bearings)
    add(
      root,
      `conduit_${name}`,
      mitredTube(run, t, { facets: radial, down: [a.down, c.down] }),
      steel,
      [0, 0, 0],
      [0, wrap(-bearing), 0]
    );
}

/**
 * Standpipes: a pair of six-facet pipes of `pipe.rTop` over `pipe.r`,
 * `pipe.h` tall, at ±`at[0]` and `at[1]`, `at[2]`, and a flange each — a
 * ring of `flange.r` and `flange.t` at the rule's counts (`cut`, #919),
 * laid flat at `flange.y` — both pipes before both flanges, the `_r` at +x,
 * each pair one buffer. The Spire's `ballastPipes` are the same two pipes
 * drawn a side at a time, leaned, and sharing nothing.
 *
 * `PIPE_FACETS` is why six. The files drew this navy's pipes at seven and
 * eight sides — the Foundry's standpipes and the Refinery's transfer pipes
 * seven, these and the Spire's eight — and neither is a shape the Order
 * cuts. A pipe is its hexagonal prism: the feed pipes, stays, pins, masts
 * and legs are six on every file already, at radii where the lattice says
 * four, and one noun is one section across the navy's own builders. So
 * the Bastion's standpipe is six at 5 m where the rule would round it to
 * ten, and the Refinery's transfer pipe six at 2.3 m where it would say
 * four. The one pipe that is not is the Vent Tap's draw pipe, the kit's
 * skeleton: it stays the rule's eight at 3.5 m, because the kit lays it
 * with a vertex on the crown for the pipe lamps saddled there, and a
 * hexagon laid the same way has a flat on the crown 0.4 m under them.
 */
export const PIPE_FACETS = 6;
export function standpipes(root, { steel, shadow }, opts) {
  const { pipe, flange, cut: rule = METRE } = opts;
  const [x, y, z] = opts.at;
  const stem = cyl(pipe.rTop, pipe.r, pipe.h, PIPE_FACETS);
  pair((tag, sgn) => add(root, `standpipe_${tag}`, stem, steel, [-sgn * x, y, z]));
  const collar = torus(
    flange.r,
    flange.t,
    flange.radial ?? rule.round(flange.t),
    flange.tubular ?? rule.round(flange.r + flange.t)
  );
  pair((tag, sgn) =>
    add(
      root,
      `standpipe_flange_${tag}`,
      collar,
      shadow,
      [-sgn * x, flange.y, z],
      [Math.PI / 2, 0, 0]
    )
  );
}

/**
 * Ballast tanks: a capsule of `r` and `waist` at the rule's counts (`cut`,
 * #919: twelve round on three-step caps at the Bastion's 14.7 m and the
 * Spire's 9, where both files had eight), laid along z by a quarter about x
 * at ±`at[0]` — a later three's CapsuleGeometry as the turret's pods are
 * (kit.mjs `capsule`) — one buffer for the pair, the `_r` at +x. Both files
 * carry one pair.
 */
export function ballastTanks(root, mat, opts) {
  const { r, waist, cut: rule = METRE } = opts;
  const [x, y, z] = opts.at;
  const tank = capsule(r, waist, ...rule.capsule(r));
  pair((tag, sgn) =>
    add(root, `ballast_tank_${tag}`, tank, mat, [-sgn * x, y, z], [Math.PI / 2, 0, 0])
  );
}

/**
 * Anchor blades — "anchored to the seabed" — `bearings.length` mirrored
 * pairs of four-sided pyramids of `r` by `length` round the plinth's foot:
 * each stood on the `anchor` circle `[radius, y]` at its bearing (radians
 * from +x toward +z), its axis the outward radial with `lift` added to y
 * before normalising, its centre `seat` out along that axis, and turned onto
 * the axis by the one rotation that carries +y there — the Sentinel Turret's
 * skirt-blade construction (`emplacement`) with the seat a distance rather
 * than a fraction of the length, on a file that is not yawed, so the `_l` of
 * each pair is the `_r` mirrored across x by `sided`'s rule without `drawn`.
 * Shadow on the even pairs, alloy on the odd; every blade its own buffer.
 * From bearings 0.45, 1.35, 1.9 and 2.75 on a circle of 7.3 at 0.6, lifted
 * 0.5 and seated 0.8, that regenerates the approved node matrices to the
 * sixteenth place. Its twin in `emplacement` could be folded onto this; it
 * has not been, because the turret's file is not this issue's.
 *
 * `foot` is the plinth the blades stand round — `{ r, facets, yaw }`, its
 * foot radius, its count and its turn — and with it each blade's anchor is
 * drawn in from the circle by as much as the plinth's skin at that bearing
 * falls short of its corner radius: `anchor[0] − (r − ρ)`, ρ the polygon's
 * radius at the bearing. The file's circle was drawn against an octagon
 * whose corners lay within a few degrees of the blades, and its fourth
 * pair footed on a corner. A twelve-gon's corners are elsewhere, whatever
 * its turn, so on the one circle that pair stood 1.9 to 2.0 m off the
 * re-cut plinth and the first up to 2.9 (#919, at review); stood off the
 * skin instead, every pair foots, the three the file left in the water
 * included. A blade on a corner's bearing is where the file had it.
 * Without `foot` every blade is on the circle.
 */
export function anchorBlades(root, { shadow, alloy }, opts) {
  const { r, length, anchor, lift, seat, bearings, foot = null } = opts;
  const up = new THREE.Vector3(0, 1, 0);
  // The polygon's radius at a bearing: its apothem over the cosine of the
  // angle to the nearest flat's middle. A cylinder's first vertex is on +z,
  // bearing π/2, and a node's yaw turns it toward +x.
  const skin = (bearing) => {
    const step = (2 * Math.PI) / foot.facets;
    const fromVertex = (((bearing - (Math.PI / 2 - foot.yaw)) % step) + step) % step;
    return (foot.r * Math.cos(step / 2)) / Math.cos(fromVertex - step / 2);
  };
  bearings.forEach((bearing, i) => {
    const out = new THREE.Vector3(Math.cos(bearing), 0, Math.sin(bearing));
    const axis = out.clone().setY(lift).normalize();
    const circle = foot ? anchor[0] - (foot.r - skin(bearing)) : anchor[0];
    const c = out.multiplyScalar(circle).setY(anchor[1]).addScaledVector(axis, seat);
    const q = new THREE.Quaternion().setFromUnitVectors(up, axis);
    const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
    pair((tag, sgn) =>
      add(
        root,
        `anchor_blade_${i}_${tag}`,
        cyl(0, r, length, 4),
        i % 2 ? alloy : shadow,
        [-sgn * c.x, c.y, c.z],
        [e.x, -sgn * e.y, -sgn * e.z]
      )
    );
  });
}

/**
 * The Spire's anchor legs — "bilaterally symmetrical, pale alloy frame" stood
 * on the seabed: four, on the plinth's diagonals in the order (+x,+z),
 * (+x,−z), (−x,+z), (−x,−z), each a box of `leg.size` at `leg.reach` out on
 * both axes and `leg.y` up, yawed to its diagonal — `atan2(sx, sz)`, so its
 * length runs outboard — and pitched `leg.pitch` about the *export's* x
 * (an XYZ Euler puts the x turn outermost), so the two legs at +z rise
 * outboard and the two at −z dip: the file's asymmetry across the beam,
 * kept, its symmetry across x exact. A claw on the end of each, a
 * four-sided pyramid of `claw.r` by `claw.length` at `claw.reach`, yawed the
 * same way and then pitched a quarter and `claw.dip` about its *own* x (YXZ,
 * the turrets' order, kit.mjs `eulerXYZ`) so the point goes outboard and a
 * little down — the other rotation order on the same file. Leg then claw a
 * corner at a time, each its own buffer.
 */
export function anchorLegs(root, { alloy, steel }, { leg, claw }) {
  [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ].forEach(([sx, sz], i) => {
    const yaw = Math.atan2(sx, sz);
    add(
      root,
      `anchor_leg_${i}`,
      box(...leg.size),
      alloy,
      [sx * leg.reach, leg.y, sz * leg.reach],
      [leg.pitch, yaw, 0]
    );
    add(
      root,
      `anchor_claw_${i}`,
      cyl(0, claw.r, claw.length, 4),
      steel,
      [sx * claw.reach, claw.y, sz * claw.reach],
      [Math.PI / 2 + claw.dip, yaw, 0, 'YXZ']
    );
  });
}

/**
 * The crystal core — "a violet crystal core", "burning bright along the
 * crystal" (the Sounding Spire block): three octahedra on the axis, each
 * drawn tall by its node — the `core` in resonance crystal, the `throat`
 * inside it in the brighter glow, standing a millimetre off the axis in z
 * (the file's z-fight nudge), and the `apex` above in the same glow.
 */
export function crystalCore(root, { crystal: lit, glow }, { core, throat, apex }) {
  crystal(root, 'crystal_core', lit, core);
  crystal(root, 'crystal_throat', glow, throat);
  crystal(root, 'crystal_apex', glow, apex);
}

/**
 * The frame blades — "pale alloy frame around a violet crystal core": one
 * blade drawn in the export's xy-plane from `outline`, `[x, y]` up the
 * blade — base first, out along the outer edge to the tip and back down
 * the inner — extruded `depth` along z with a one-segment bevel of `bevel`
 * `[thickness, size]` and centred on its depth, standing on `at`; the `_r`
 * as drawn, at +x, and the `_l` the same buffer under a node scale of
 * [−1, 1, 1] — a reflection, written as the file decomposes it and as the
 * scout's drive prism is (#588 review, F1), not as the rotation it is
 * equivalent to. The outline reaches ExtrudeGeometry unclosed: three
 * reverses a counter-clockwise outline and only then drops a repeated first
 * point, so a `closePath` would start the walls one point on from where the
 * file's start (`plane` above says the same of the Chorister's plates).
 */
export function frameBlades(root, alloy, { outline, depth, bevel: [thickness, size], at }) {
  const shape = new THREE.Shape();
  outline.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  const blade = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: thickness,
    bevelSize: size,
    bevelSegments: 1,
    steps: 1,
  });
  blade.translate(0, 0, -depth / 2);
  add(root, 'frame_blade_r', blade, alloy, at);
  add(root, 'frame_blade_l', blade, alloy, at, [0, 0, 0], [-1, 1, 1]);
}

/**
 * The resonance collars — the tuned rings up the core: one a `[y, r, reach]`
 * of `rings`, a four-sided ring of `t` laid flat at `y`, the rule's count
 * round (`cut`, #919: twelve at 12 to 19 m, where the file had eight) and
 * rolled half a facet first (`ring`) so a flat faces each vane as the
 * octagon's did, with a vane each side — a four-sided pyramid of `vane.r`
 * by `vane.length` at ±`reach`, rolled ∓π/2 so its point goes outboard
 * along x, the `_r` at +x. Collar, `_r`, `_l` a ring at a time; each collar
 * its own buffer and each vane pair one.
 */
export function resonanceCollars(root, { alloy, shadow }, { rings, t, vane, cut: rule = METRE }) {
  rings.forEach(([y, r, reach], i) => {
    ring(root, `resonance_collar_${i}`, alloy, {
      r,
      t,
      radial: 4,
      at: [0, y, 0],
      half: true,
      cut: rule,
    });
    const spike = cyl(0, vane.r, vane.length, 4);
    pair((tag, sgn) =>
      add(
        root,
        `collar_vane_${i}_${tag}`,
        spike,
        shadow,
        [-sgn * reach, y, 0],
        [0, 0, (sgn * Math.PI) / 2]
      )
    );
  });
}

/**
 * The tuning horns — "tall crystalline resonance spire ... directional": a
 * bar of `horn.size` each side of the apex at ±`horn.reach`, `horn.y`, rolled
 * ∓`horn.lean` about z so the pair leans in at the top; a lit tip on each, a
 * four-sided pyramid of `tip.r` by `tip.length` at ±`tip.reach`, `tip.y`,
 * yawed ±`tip.yaw` — an eighth, so a flat faces the beam — and rolled with
 * its horn; and the brace between them, a box of `brace.size` at `brace.y`.
 * Both horns, both tips, the brace; the horns one buffer, the tips one.
 *
 * Given `tip.on`, each tip stands on its horn's top end instead, and
 * `tip.reach` and `tip.y` are not read: the horn's end is found from its
 * own transform — its half-length up its axis, leaned `horn.lean` in —
 * and the tip is dropped onto the horn there, its base on the end face
 * and its axis along the face's normal, which is the horn's lean, with
 * its own yaw about that axis first (kit.mjs `seat`, `drop`, `yaw`). One
 * rule, both sides, for a tip that grows from its horn: the Spire's file
 * stood each at its own numbers, its base 0.46 outboard of the horn's end
 * and 1.37 m off it by the resting measure (#907).
 */
export function tuningHorns(root, { alloy, glow, steel }, { horn, tip, brace }) {
  const bar = box(...horn.size);
  pair((tag, sgn) =>
    add(
      root,
      `tuning_horn_${tag}`,
      bar,
      alloy,
      [-sgn * horn.reach, horn.y, 0],
      [0, 0, -sgn * horn.lean]
    )
  );
  const spike = cyl(0, tip.r, tip.length, 4);
  const half = horn.size[1] / 2;
  const end = [horn.reach - half * Math.sin(horn.lean), horn.y + half * Math.cos(horn.lean)];
  pair((tag, sgn) => {
    const stood = tip.on
      ? seat(root, `tuning_horn_${tag}`, [-sgn * end[0], end[1], 0], {
          stand: tip.length / 2,
          drop: true,
          yaw: -sgn * tip.yaw,
        })
      : { at: [-sgn * tip.reach, tip.y, 0], rot: [0, -sgn * tip.yaw, -sgn * horn.lean] };
    add(root, `tuning_horn_tip_${tag}`, spike, glow, stood.at, stood.rot);
  });
  add(root, 'horn_brace', box(...brace.size), steel, [0, brace.y, 0]);
}

/**
 * The ballast pipes: a pipe and its flange a side at a time, `_r` then
 * `_l`. The pipe is a six-facet frustum (`PIPE_FACETS`, at `standpipes`:
 * the file had eight) of `pipe.rTop` over `pipe.r`,
 * `pipe.h` tall, at ±`pipe.at[0]`, rolled ∓`pipe.lean` about z so it leans
 * in at the top; the flange a ring of `flange.r` and `flange.t`, six-sided
 * in its tube as the file had it and the rule's count round (`cut`, #919:
 * ten at 4.6 m, where the file had twelve),
 * laid flat at ±`flange.at[0]` and turned ∓`pipe.lean` about the vertical
 * — not leaned with its pipe, because the file wrote the roll and the laying
 * in the order that spins the ring instead (`ring`: XYZ puts the z turn
 * first). Four buffers, none shared; the Bastion's `standpipes` are the same
 * two pipes drawn pair-first and sharing.
 */
export function ballastPipes(root, { steel, alloy }, { pipe, flange, cut: rule = METRE }) {
  pair((tag, sgn) => {
    add(
      root,
      `ballast_pipe_${tag}`,
      cyl(pipe.rTop, pipe.r, pipe.h, PIPE_FACETS),
      steel,
      [-sgn * pipe.at[0], pipe.at[1], pipe.at[2]],
      [0, 0, -sgn * pipe.lean]
    );
    ring(root, `pipe_flange_${tag}`, alloy, {
      r: flange.r,
      t: flange.t,
      radial: 6,
      cut: rule,
      at: [-sgn * flange.at[0], flange.at[1], flange.at[2]],
      roll: -sgn * pipe.lean,
    });
  });
}

/**
 * The heat shimmer — "heat-shimmer distortion" as a mesh: an octahedron
 * subdivided once, thirty-two faces, round the core in the translucent
 * `heat_shimmer`, stretched by its node to three floats nobody chose —
 * [0.97872, 4.89772, 1.00288] on the file, a pulse caught mid-frame by the
 * look of them — and carried to the digit. Lit and see-through: the one part
 * on any Order model the bake draws blended.
 */
export function shimmerSheath(root, mat, { r, at, scale }) {
  return add(
    root,
    'heat_shimmer_sheath',
    new THREE.OctahedronGeometry(r, 1),
    mat,
    at,
    [0, 0, 0],
    scale
  );
}

/* --------------------------------------------------------------------------
 * The Order's works — its Foundry and its Nodule Refinery (#652 round two),
 * on the kit's Foundry and Refinery builders. What the kit reaches by
 * parameter is composed in the scripts; what it does not — the Foundry's
 * wing halls and launch gate, the Refinery's silos and maw blades, and the
 * raked anchor blades both files carry — is here. Every builder takes the
 * kit's `frame` (`zLong` for the Foundry, which is a Z-long export, `xLong`
 * for the Refinery), and every number is the export's own.
 * ------------------------------------------------------------------------ */

/**
 * The export's own `_r` placement mirrored across its x for the `_l`, on
 * `sgn`'s side of a `pair`: x negated and the y and z angles with it — the
 * rule `sided` applies through `drawn`, here as numbers for any `frame`.
 */
const mirrored = (sgn, [x, y, z], [a = 0, b = 0, c = 0] = []) => [
  [-sgn * x, y, z],
  [a, -sgn * b, -sgn * c],
];

/**
 * A point of the export's frame where `frame.part` would put it, in the
 * root's — the seed kit.mjs `seat` takes, since it works in the root's
 * frame and a Z-long file's numbers reach it through `drawn` (#907).
 */
const inKit = (frame, t) => (frame === xLong ? t : drawn(t).at);

/**
 * The Foundry's halls — "unit production hall" (docs/asset-prompts-3d.md,
 * STRUCTURE — Foundry) said the Order's way: a wing either side of the bay,
 * each a six-facet drum of `hull.r` by `hull.length` laid along the bay by
 * a quarter about x and pressed to `hull.squash` on its own z (the world's
 * height, after the turn), a crest of `crest.size` on its shoulder rolled
 * `crest.roll` in toward the bay, a crystal ridge of `ridge.size` along its
 * inboard edge, a six-facet point of `ends.r` by `ends.length` at each end
 * — the bow's apex forward at +`ends.z`, the stern's aft — under the same
 * press, and three port lights of `lights.r` — orbs at the rule's counts
 * (`cut`, #919: four round by two down at 1.8 m, an octahedron, where the
 * file had six by five) — at `lights.x`, `lights.y`,
 * down its length at `lights.zs`. A wing at a time, `_r` first at the
 * export's +x, then `_l` its mirror; every part its own buffer, as the file
 * has it. On a Z-long export the `_r` wing lands on the kit's −z, port
 * (kit.mjs `drawn`, #642), as the Sentinel Turret's `_r` does (#639): the
 * export's own name, carried.
 *
 * The file set the port lights into each wing's outboard flank under the
 * shoulder facet, where the top-down bake never saw them and the audit
 * named all six on every build; since #890 the Foundry passes the shoulder
 * facet itself, outboard of the crest, because the block's "dim at rest"
 * is the running lights and a lamp under a face is a lamp the chart never
 * shows (models-plan.md §3.2, rule 5).
 *
 * Given `ridge.on`, each ridge lies on its own `wing_hull_<tag>`: dropped
 * onto the drum from its station, its underside on the inboard shoulder
 * facet and rolled with it (kit.mjs `seat`, `drop`), where the file hung
 * it level over the slope — 1.65 m off the drum at 320 m by the resting
 * measure (#907). Without it the ridge is at the file's `[x, y]`.
 */
export function hallWings(root, { shadow, alloy, crystal: ridgeMat, light }, opts) {
  const { frame = zLong, hull, crest, ridge, ends, lights, cut: rule = METRE } = opts;
  const press = [1, 1, hull.squash];
  pair((tag, sgn) => {
    const [hullAt, hullRot] = mirrored(sgn, [hull.x, hull.y, 0], [Math.PI / 2, 0, 0]);
    frame.part(
      root,
      `wing_hull_${tag}`,
      cyl(hull.r, hull.r, hull.length, 6),
      shadow,
      hullAt,
      hullRot,
      press
    );
    const [crestAt, crestRot] = mirrored(sgn, [crest.x, crest.y, 0], [0, 0, crest.roll]);
    frame.part(root, `wing_crest_${tag}`, box(...crest.size), alloy, crestAt, crestRot);
    const [ridgeAt] = mirrored(sgn, [ridge.x, ridge.y, 0]);
    if (ridge.on) {
      const laid = seat(root, `wing_hull_${tag}`, inKit(frame, ridgeAt), {
        stand: ridge.size[1] / 2,
        drop: true,
      });
      frame.place(root, `wing_ridge_${tag}`, box(...ridge.size), ridgeMat, laid);
    } else frame.part(root, `wing_ridge_${tag}`, box(...ridge.size), ridgeMat, ridgeAt);
    for (const [end, dir] of [
      ['bow', 1],
      ['stern', -1],
    ]) {
      const [at, rot] = mirrored(sgn, [hull.x, hull.y, dir * ends.z], [(dir * Math.PI) / 2, 0, 0]);
      frame.part(root, `wing_${end}_${tag}`, cyl(0, ends.r, ends.length, 6), alloy, at, rot, press);
    }
    lights.zs.forEach((z, i) => {
      const [at] = mirrored(sgn, [lights.x, lights.y, z]);
      frame.part(
        root,
        `wing_portlight_${tag}_${i}`,
        new THREE.SphereGeometry(lights.r, ...rule.orb(lights.r)),
        light,
        at
      );
    });
  });
}

/**
 * The launch gate at the bay's open end — the Order's reading of the kit's
 * `launchMouth`, under its own names and shapes: a four-sided pylon of
 * `pylon.r` by `pylon.length` either side, `_r` at +x, on one buffer; the
 * lit threshold of `threshold.size` across the sill; the crossbeam of
 * `crossbeam.size` over the pylons; and the gate crystal, an octahedron of
 * `crystal.r` drawn tall by `crystal.scale`, on the beam. In that order.
 */
export function launchGate(root, { alloy, glow, shadow, crystal: lit }, opts) {
  const { frame = zLong, pylon, threshold, crossbeam, crystal: gem } = opts;
  const post = cyl(0, pylon.r, pylon.length, 4);
  pair((tag, sgn) => {
    const [at] = mirrored(sgn, pylon.at);
    frame.part(root, `gate_pylon_${tag}`, post, alloy, at);
  });
  frame.part(root, 'gate_threshold', box(...threshold.size), glow, threshold.at);
  frame.part(root, 'gate_crossbeam', box(...crossbeam.size), shadow, crossbeam.at);
  frame.part(root, 'gate_crystal', octa(gem.r), lit, gem.at, [0, 0, 0], gem.scale);
}

/**
 * Raked anchor blades — "anchored to the seabed" — along a works' flank:
 * `blades.length` mirrored pairs of four-sided pyramids of `r` by `length`,
 * each stood on its own `anchor` and seated `seat` out along its own
 * `axis` (normalised here), turned onto that axis by the one rotation that
 * carries +y there; the `_l` of each pair the `_r` mirrored across the
 * export's x (`mirrored` above). Shadow on the even pairs, alloy on the
 * odd; every blade its own buffer. The Bastion's `anchorBlades` stand
 * theirs on one circle by bearing; these two files stand each blade where
 * it is: the Foundry's three on one rake, (1, 0.55, 0.1), seated 0.65 from
 * anchors on round numbers; the Refinery's three on axes whose z is 0.4 of
 * their y on every one and whose x is each blade's own — transcribed, since
 * no bearing or rake gives 1.755165, −0.058399 and −1.713778 — seated 0.7.
 * Both regenerate the approved node matrices to the sixteenth place.
 */
export function rakedBlades(root, { shadow, alloy }, opts) {
  const { frame = zLong, r, length, seat, blades } = opts;
  const up = new THREE.Vector3(0, 1, 0);
  blades.forEach(({ anchor, axis: raw }, i) => {
    const axis = new THREE.Vector3(...raw).normalize();
    const c = new THREE.Vector3(...anchor).addScaledVector(axis, seat);
    const q = new THREE.Quaternion().setFromUnitVectors(up, axis);
    const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
    pair((tag, sgn) => {
      const [at, rot] = mirrored(sgn, c.toArray(), [e.x, e.y, e.z]);
      frame.part(
        root,
        `anchor_blade_${i}_${tag}`,
        cyl(0, r, length, 4),
        i % 2 ? alloy : shadow,
        at,
        rot
      );
    });
  });
}

/**
 * "A rank of upright silos" (docs/asset-prompts-3d.md, STRUCTURE — Nodule
 * Refinery), the Order's: each silo a six-facet frustum of `r` at the foot
 * and 0.8 `r` at the head, `h` tall, standing on the ground at `at`
 * `[x, z]`; a crystal seam up its face, 0.22 square and 0.82 `h` tall, 0.88
 * `r` toward +z; a four-sided steel collar of 0.82 `r` and tube 0.12 laid
 * flat at 0.72 `h`, the rule's count round (`cut`, #919 — twelve at 17 to
 * 24 m, as the file had); a tip that is an octahedron of 0.55 `r` drawn to
 * [0.7, 1.9, 0.7] at `h` + 0.85 `r`; and a tip light, an orb of `light.r`
 * at the rule's counts (four by two at 2 m, where the file had six by
 * five), at `h` + 1.9 `r`. Those ratios are the file's: three sizes
 * of silo carry them to the digit. Body and tip alternate alloy and shadow
 * by the silo's `n`, the even silos' bodies in alloy. A silo is drawn once
 * a `tag` — `_c` on the centreline, `_r` at +x and `_l` its mirror — its
 * five parts together, each its own buffer.
 */
export function silos(root, { alloy, shadow, crystal: seamMat, steel, light }, opts) {
  const { frame = xLong, light: lamp = { r: 0.14 }, silos: ranks, cut: rule = METRE } = opts;
  for (const {
    n,
    tags,
    r,
    h,
    at: [x, z],
  } of ranks) {
    const [body, tip] = n % 2 ? [shadow, alloy] : [alloy, shadow];
    for (const tag of tags) {
      const sx = tag === 'l' ? -x : x;
      const name = (stem) => `${stem}${n}_${tag}`;
      frame.part(root, name('silo_'), cyl(0.8 * r, r, h, 6), body, [sx, h / 2, z]);
      frame.part(root, name('silo_seam_'), box(0.22, 0.82 * h, 0.22), seamMat, [
        sx,
        h / 2,
        z + 0.88 * r,
      ]);
      frame.part(
        root,
        name('silo_collar_'),
        torus(0.82 * r, 0.12, 4, rule.round(0.82 * r + 0.12)),
        steel,
        [sx, 0.72 * h, z],
        [Math.PI / 2, 0, 0]
      );
      frame.part(
        root,
        name('silo_tip_'),
        octa(0.55 * r),
        tip,
        [sx, h + 0.85 * r, z],
        [0, 0, 0],
        [0.7, 1.9, 0.7]
      );
      const bud = new THREE.SphereGeometry(lamp.r, ...rule.orb(lamp.r));
      frame.part(root, name('silo_tiplight_'), bud, light, [sx, h + 1.9 * r, z]);
    }
  }
}

/**
 * The maw blades: a four-sided pyramid of `r` by `length` hung point-down
 * (a half turn about x) either side of the crusher's maw at ±`at[0]`, the
 * `_r` at +x, on one buffer — the Order's teeth, where the Directorate hangs
 * three.
 */
export function mawBlades(root, shadow, { frame = xLong, r, length, at: [x, y, z] }) {
  const tooth = cyl(0, r, length, 4);
  pair((tag, sgn) =>
    frame.part(root, `maw_blade_${tag}`, tooth, shadow, [-sgn * x, y, z], [Math.PI, 0, 0])
  );
}

/* --------------------------------------------------------------------------
 * Panels (#919): the divisions the panel pass lays on a model whose median
 * part from above lies outside its band (facets.mjs `panelsOf`; Block 2c,
 * "Panels"). The measure counts unlit parts by their plan, so what moves a
 * median is a division that shows — "a seam that reads in value or relief
 * or a fitting that stands proud" — and the Order's is the seam: "fine
 * ceramic panelling over the whole hull, seams tight, everything faired —
 * the Order builds nothing bare" (the Responsory's block), the Clarion's
 * own `panel_seam` parts and `panelSeams` above. A seam here is a strip of
 * the finish the plate under it is not — pale alloy across a shadow-indigo
 * hall or crown, shadow indigo across a pale-alloy wing or deck (a hull's
 * deck was shadow under alloy seams until #2033) — standing a little
 * proud and laid on the plate under its own station (kit.mjs `seat`,
 * `drop`), so a script hands over the two ends in plan and the plate settles
 * the height and the lie. Every seam is straight, and a pair mirrors port to
 * starboard to the digit, since this navy cannot draw a line unmirrored. On
 * the one structure whose flank is facets and not plates — the Sentinel
 * Turret's frustum — the division is the facet itself made to show: a plate
 * of the dim alloy on each clear facet, "mirror facets" (Block 2), seated on
 * the facet it faces (`facetPlates`). Nothing here is a coplanar split of
 * one finish, which the chart cannot see, nothing is a lamp, and no part
 * moves; each script's header says what its model took and where, and the
 * Versicle's says why it took none.
 * ------------------------------------------------------------------------ */

/**
 * Seams standing proud across a plate: each of `pairs` is `[tag, a, b]`,
 * the starboard seam's two ends `[x, z]` in the root's frame, drawn as
 * `<name>_<tag>_s` and, with z negated, `<name>_<tag>_p` (`bothSides`,
 * starboard first); each of `singles` is one seam on its own, `<name>_<tag>`,
 * for a strip that crosses the keel or lies along it. A seam is a box `w`
 * wide and `h` tall, as long as its two ends are apart, turned to run from
 * `a` to `b` and dropped onto the part `on` names under its midpoint
 * (kit.mjs `seat`, `drop`), so it lies on the facet it lands on. Sizes are
 * in the root's units, as `seat` takes them — metres on a hull drawn in
 * metres, the file's units on a port the root scales.
 */
export function ceramicSeams(root, mat, opts) {
  const { name = 'seam', on, w = 0.4, h = 0.2, pairs = [], singles = [] } = opts;
  const lay = (label, [x1, z1], [x2, z2]) => {
    const length = Math.hypot(x2 - x1, z2 - z1);
    // A box's length runs along its own x; a yaw about +y of −atan2(dz, dx)
    // turns that onto the line from a to b (right-handed, x toward −z).
    const yaw = -Math.atan2(z2 - z1, x2 - x1);
    const { at, rot } = seat(root, on, [(x1 + x2) / 2, 0, (z1 + z2) / 2], {
      stand: h / 2,
      drop: true,
      yaw,
    });
    add(root, label, box(length, h, w), mat, at, rot);
  };
  for (const [tag, a, b] of pairs)
    bothSides((side, sgn) =>
      lay(`${name}_${tag}_${side}`, [a[0], sgn * a[1]], [b[0], sgn * b[1]])
    );
  for (const [tag, a, b] of singles) lay(`${name}_${tag}`, a, b);
}

/**
 * Mirror plates on the facets of a frustum or a drum: `stations` facets of
 * 2π/`stations` from `phase`, some left bare (`holes`), each a plate `w`
 * along the facet and `s` up its slope, `t` proud, seeded `rho` out from
 * `about` at height `y` on its own bearing and seated on the nearest skin
 * of the part `on` names (kit.mjs `seat`), so a seed on a facet's centre
 * bearing lands flat on that facet with its long side level — the plate is
 * yawed a quarter turn past its bearing first, which puts its length on
 * the tangent the seating turns about. Named `<name>_<first + k>` by
 * station, so a hole leaves a gap in the numbering as the Directorate's
 * `crown_spine_4` does. The Sentinel Turret's frustum is the one caller:
 * twelve facets turned the file's eighth, which mirror no axis, so the
 * plates go on every facet nothing stands in front of rather than on a
 * mirrored few.
 */
export function facetPlates(root, mat, opts) {
  const { name, on, size: [w, s], t, about = [0, 0], rho, y, stations, phase = 0 } = opts;
  const { holes = [], first = 0 } = opts;
  for (let k = 0; k < stations; k++) {
    if (holes.includes(k)) continue;
    const b = phase + (2 * Math.PI * k) / stations;
    const seed = [about[0] + rho * Math.cos(b), y, about[1] + rho * Math.sin(b)];
    // Sunk a tenth of its thickness: seated to the digit on a sloped facet,
    // a plate's underside lands a few hundred nanometres off it, which the
    // sweep reads as nothing meeting (contacts.mjs is exact).
    // The tangent at bearing b, in seat's own turn: +x goes to (cos θ, 0, −sin θ)
    // about +y, as ceramicSeams' yaw says, so the quarter turn past b is −(b + π/2).
    const yaw = -(b + Math.PI / 2);
    const { at, rot } = seat(root, on, seed, { stand: t / 2, sink: t / 10, yaw });
    add(root, `${name}_${first + k}`, box(w, t, s), mat, at, rot);
  }
}

export { THREE };

/* --------------------------------------------------------------------------
 * The Bio-Reactor (#788, off #540 Phase 4). The bed and the three intake
 * arms are the kit's (`reactorBed`, `reactorIntakeArm`) and identical on all
 * four navies; what is a navy's is the vessel that stands on the slab and
 * the outflow off it, which is these two builders.
 * ------------------------------------------------------------------------ */

/**
 * The render vessel, Hadron Knights: a crystal-framed dome. The Order's
 * settlement idiom, on a bed rather than a floor — a plinth, a dome over it,
 * three alloy arches thrown across the dome on the thirds, two collars round
 * it, and the crystal core standing out of its crown, which is the Sounding
 * Spire's "pale alloy frame around a violet crystal core" doing a different
 * job.
 *
 * An arch is one half-torus in the x–y plane, yawed onto its bearing and
 * drawn to the dome's own height by its node — three of them, so six ribs
 * show, on the only bilaterally symmetric vessel of the four. `mark` is the
 * vessel's one lamp; the seams carry the crystal seam's *unlit* finish,
 * because the block lights them only while crop is coming in
 * (docs/models-plan.md §3.2 rule 2), and so does the core, which the block
 * never lists among the lights at rest.
 *
 * Every round part is the rule's (`cut`, #919). The dome is twelve round by
 * three down at 31 m, where the first build had fourteen by eight; an arch
 * is the dome's meridian drawn as a ring, six along its half turn where it
 * had sixteen, so on bearings a twelfth of a turn apart each lies along an
 * edge of the dome; the plinth, the collars and their tubes follow. A
 * `dome_collar` is given as `[proud, y]` and stands its centreline `proud`
 * of the dome's skin at `y` — the skin as it is drawn, read off the
 * meridian's own rows, so a collar hugs a dome of three rows as it hugged
 * one of eight and a re-faceted dome keeps its collars; the first build
 * gave each a radius measured on the round dome. The crown `mark` and the
 * seams are where they were, level at their stations: each stands on a
 * ridge of the dome — a meridian's edge — which passes through its
 * underside, so each still rests on the dome it marks.
 */
export function reactorVessel(root, { shadow, alloy, crystal: crystalMat, lampM, unlit }, opts) {
  const { plinth: base, dome, arches, collars, core, mark, seams, cut: rule = METRE } = opts;
  plinth(root, 'vessel_plinth', shadow, { cut: rule, ...base });
  const quarter = Math.PI / 2;
  const [round, down] = dome.facets ?? rule.orb(Math.max(...dome.r), { thetaLength: quarter });
  add(
    root,
    'reactor_vessel',
    new THREE.SphereGeometry(1, round, down, 0, Math.PI * 2, 0, quarter),
    shadow,
    [0, dome.y, 0],
    [0, 0, 0],
    dome.r
  );
  // The skin's radius at height `y`, at a meridian's vertex: the rows the
  // sphere draws, joined by straight facets.
  const skin = (y) => {
    const row = (k) => {
      const theta = (k * quarter) / down;
      return [dome.r[0] * Math.sin(theta), dome.y + dome.r[1] * Math.cos(theta)];
    };
    for (let k = 1; k <= down; k++) {
      const [r0, y0] = row(k - 1);
      const [r1, y1] = row(k);
      if (y >= y1) return r0 + ((r1 - r0) * (y0 - y)) / (y0 - y1);
    }
    return dome.r[0];
  };
  const arched = arches.r * Math.max(...arches.scale) + arches.t;
  arches.at.forEach((a, i) =>
    add(
      root,
      `frame_arch_${i}`,
      arc(
        arches.r,
        arches.t,
        arches.radial ?? rule.round(arches.t),
        arches.tubular ?? rule.round(arched, Math.PI),
        Math.PI
      ),
      alloy,
      [0, dome.y, 0],
      [0, a, 0],
      arches.scale
    )
  );
  collars.at.forEach(([proud, y], i) =>
    ring(root, `dome_collar_${i}`, alloy, {
      r: skin(y) + proud,
      t: collars.t,
      at: [0, y, 0],
      cut: rule,
    })
  );
  add(root, 'crystal_core', octa(core.r), crystalMat, [0, core.y, 0], [0, core.yaw, 0], core.scale);
  ring(root, 'core_collar', alloy, {
    r: core.collar.r,
    t: core.collar.t,
    at: [0, core.collar.y, 0],
    cut: rule,
  });
  add(root, 'crown_mark', box(...mark.size), lampM, mark.at, [0, mark.yaw ?? 0, 0]);
  seams.at.forEach(([a, r, y], i) =>
    add(root, `vessel_seam_${i}`, box(...seams.size), unlit, polar(a, r, y), [0, -a, 0])
  );
}

/**
 * The Biomass outflow, Hadron Knights: a faceted conduit off the dome on
 * `bearing`, collared twice, into a six-sided dispatch cistern with its cap
 * and mouth — "the Biomass outflow off the vessel to a dispatch hopper",
 * where every edge is straight because this navy has no other kind.
 *
 * The conduit is one lathe of four facets turned an eighth, so a flat faces
 * up rather than an edge — the Vent Tap's exchanger prism, at a structure's
 * scale (`exchangerHead` above). Distances are metres out along the bearing,
 * as the kit's `reactorIntakeArm` takes them; the mouth is the crystal
 * seam's unlit finish for the same reason the vessel's seams are. The two
 * collars are rings and take the rule's counts (`cut`, #919): twelve round,
 * as they were, on a tube of four where the first build had five.
 */
export function reactorOutflow(root, { shadow, alloy, unlit }, opts) {
  const { bearing: a, conduit, collars, cistern, cap, mouth, cut: rule = METRE } = opts;
  add(
    root,
    'outflow_conduit',
    loft(conduit.profile, 4, Math.PI / 4),
    alloy,
    [0, conduit.y, 0],
    [0, -a, 0]
  );
  // A torus is born round +Z, so the turn that lays its axis on the bearing
  // is π/2 − a about Y: the collars ride the conduit rather than stand
  // across it.
  collars.at.forEach((d, i) =>
    add(
      root,
      `conduit_collar_${i}`,
      torus(collars.r, collars.t, rule.round(collars.t), rule.round(collars.r + collars.t)),
      shadow,
      polar(a, d, conduit.y),
      [0, Math.PI / 2 - a, 0]
    )
  );
  add(
    root,
    'outflow_cistern',
    cyl(cistern.r[0], cistern.r[1], cistern.h, 6, Math.PI / 6),
    shadow,
    polar(a, cistern.at, cistern.y),
    [0, -a, 0]
  );
  add(
    root,
    'cistern_cap',
    cyl(cap.r[0], cap.r[1], cap.h, 6, Math.PI / 6),
    alloy,
    polar(a, cistern.at, cap.y),
    [0, -a, 0]
  );
  add(
    root,
    'cistern_mouth',
    cyl(mouth.r, mouth.r, mouth.t, 6),
    unlit,
    polar(a, cistern.at, mouth.y)
  );
}

/* ---------------------------------------------------------------------------
 * The cut (#2272; docs/asset-prompts-3d.md, "The Knights' cut").
 *
 * Ten of eleven hulls were pressed spars, a four-sided lathe laid flat, and
 * the Responsory a ten-sided loft. So the back was one plate, a wing one slab,
 * and the crystal along the spine one bar. Matte, each of those is a single
 * tone from above. The cut gives the same plans a section: the back is a
 * ridge of two facets a side, a wing is ground from a ridge to its leading
 * edge, and the long crystal is stones, each in a setting of shadow indigo.
 * It is the kite blades' ridge and knife chine (`kiteBlade`) said for a hull
 * that keeps its stations.
 *
 * A hull does not draw any of it. It hands over the tables it already has —
 * a body's `[x, r]` stations and its `flat` press, a wing's four corners and
 * its `edge` plan, a fin's box — and asks for the cut: `bladeBody` with
 * `ground`, `spine` and `finAndKeel` with `on`, `wings` with `ground`. What
 * comes back from `bladeBody` is the back, and everything that stands on the
 * hull asks it how high the skin is, read off the facets as cut.
 *
 * Each part is one closed solid, port is starboard turned over vertex for
 * vertex, and a builder refuses what would ship as a fault (`cutSolid` and
 * the checks beside each builder), saying what to change.
 * ------------------------------------------------------------------------ */

/**
 * The cut's numbers. SPEC (docs/asset-prompts-3d.md, "The Knights' cut"): the
 * owner accepted them on the Clarion on 24 December 2026, for all eleven
 * hulls, and `lead` and `steadyDeg` with the five that fight (#2273) the same
 * day. A number a hull passes for itself, in `ground` or `cut`, where its plan
 * needs another, is SPEC on those six and TUNABLE on the five that support
 * them until a frame of them is accepted (#2274).
 *
 * `edgeDeg` and `joinDeg` stand either side of the 25° at which the client
 * grinds a pale line along a crease (`SURFACE.edges`, groundEdge.ts). A crease
 * between them takes the line on one stretch and loses it on the next as the
 * section changes along the hull, which is how a mock-up's shoulder came to
 * flicker. So an edge is cut to turn `edgeDeg` or more, a join `joinDeg` or
 * less, and nothing is left between. The cut is exact, so a degree and a half
 * over the line is margin enough, and each degree more stands the crown
 * higher.
 */
export const CUT = Object.freeze({
  /** Where the shoulder runs, as a share of the half-beam out from the keel. */
  shoulder: 0.65,
  /** How steep the two facets of the back lie, degrees: chine to shoulder, shoulder to crown. */
  slope: [44, 15],
  /**
   * How far a join sweeps aft for each metre it runs out from the crown. The
   * sweep is the Clarion's, picked with its frame; a hull that keeps its joins
   * square passes 0.
   */
  rake: 0.3,
  edgeDeg: 26.5,
  joinDeg: 22,
  /**
   * How far over the line a crease of one angle has to stand, degrees. A
   * stone set in a spine is level rings one over another, so each of its
   * creases is straight and turns by one angle its whole length: none can come
   * and go, and it only has to be over 25° for good, where its line shows. A
   * tip lens is not such a part, since its crest turns by a different angle on
   * each run, and it is held as a blade is.
   */
  steadyDeg: 0.5,
  /** How far under the skin a part that stands on the back is bedded, metres. */
  sink: 0.1,
  spine: {
    /** The channel's top over the crown, metres. */
    proud: 0.2,
    /** The top's width as a share of the foot's: the wall leans in. */
    batter: 0.85,
    /** Half the channel's width where two settings meet, metres. */
    neck: 0.2,
  },
  stone: {
    /** A stone's width as a share of its length. */
    aspect: 1 / 3,
    /** Each point's length as a share of the stone's. */
    nose: 0.28,
    /** How far a setting stands out round its stone, metres abeam. */
    margin: 0.4,
    /** Its level top over the crown, and how far its foot stands out past its rim, metres. */
    seat: 0.05,
    lean: 0.05,
    /** The least a setting may stand past its stone's points, metres. */
    least: 0.15,
    /** The crown facets' rise as a share of the width; the table as a share of the girdle. */
    up: 0.39,
    table: 0.55,
    /** Metres: the girdle over the setting, the bed under its lowest, the table's step. */
    lift: 0.05,
    bed: 0.1,
    step: 0.04,
  },
  wing: {
    /** The ridge's height at the root, as a share of the chord square to the leading edge. */
    rise: 0.12,
    /** Where the ridge leaves the root, as a share of the chord back from the leading edge. */
    ridge: 0.42,
    /** Degrees the bevel turns from the face behind it; its height as a share of the ridge's. */
    bevel: 29,
    land: 0.9,
    /** The underside's ridge as a share of the upper one. */
    under: 0.45,
  },
  tip: {
    /** A tip stone's wall over and under the wing's plane at its two corners, metres. */
    low: 0.175,
    /** How far its wall stands clear of the wing's skin at the bevel and the ridge, metres. */
    cover: 0.08,
    /** Its crest over the wall, and under it, metres. */
    crest: 0.2,
  },
  // Defaults, for a hull that asks for a raked fin and keel. The Clarion's keel takes
  // them, and its fin passes its own rake and tip in `cut`. Another hull may do the same
  // or keep the fin it has.
  fin: {
    /** How far the trailing edge leans aft for each metre of height. */
    rake: 0.15,
    /** The tip's chord as a share of the foot's; the ridge's place back from the leading edge. */
    tip: 0.45,
    ridge: 0.45,
    /** The least a blade may stand from the hull, as a share of its foot's chord. */
    least: 0.08,
  },
  lead: {
    /** A leading-edge sheath's stand-off from the wing, metres: at its inner line, at the edge. */
    proud: 0.05,
    edge: 0,
  },
  keel: {
    /**
     * A keel's tip chord, of its foot's. Longer than a fin's: the keel is most
     * of what a hull shows under its chine from low and abeam, and one drawn in
     * like a fin gives up 2.2 % of the Clarion's size to the eye from low and
     * 3.4 % from abeam (a keel at 0.45, seen as step 2's held.mjs sees a hull).
     * Short of 1: at 1 the leading edge rakes no more than the trailing one,
     * and past it the blade flares forward and thickens toward its tip, which
     * is a ski and not a keel.
     */
    tip: 0.9,
  },
});

const cutSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cutCross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const cutDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cutAt = (p) => `x ${p[0].toFixed(1)}, y ${p[1].toFixed(1)}, z ${p[2].toFixed(1)}`;
/** Starboard and its mirror: the same triangles with z turned over. */
const cutBothSides = (half) => [...half, ...half.map((t) => t.map(([x, y, z]) => [x, y, -z]))];
/** A flat polygon as a fan of triangles from its first corner. */
const cutFan = (ring) => ring.slice(1, -1).map((p, i) => [ring[0], p, ring[i + 2]]);
/** A quad's two triangles. */
const cutQuad = (a, b, c, d) => [
  [a, b, c],
  [a, c, d],
];
/** A table of `[x, value]` read at a station, level past either end. */
function cutRead(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [x0, v0] = table[i - 1];
    const [x1, v1] = table[i];
    if (x <= x1) return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0);
  }
  return table.at(-1)[1];
}

/**
 * Triangles between two lines of points that run the same way along x, each
 * step taken on whichever line is behind. Two lines with their knots at
 * different stations are joined so, and the edges between them lean the way
 * the knots are offset: it is what sweeps a back's joins aft.
 */
function cutStrip(a, b) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length - 1 || j < b.length - 1) {
    const stepA = j === b.length - 1 || (i < a.length - 1 && a[i + 1][0] <= b[j + 1][0]);
    if (stepA) out.push([a[i], a[i + 1], b[j]]);
    else out.push([a[i], b[j + 1], b[j]]);
    if (stepA) i++;
    else j++;
  }
  return out;
}

/**
 * One cut part: a closed solid from loose triangles, wound outward, checked,
 * and added flat-faced (kit.mjs `faceted`).
 *
 * The triangles come in any winding. A side is two triangles' or the solid is
 * open, and an open rim is refused: the client grinds a pale line along a rim
 * (groundEdge.ts), and from low it shows the part's inside. The winding is
 * then carried from one triangle across each side to the next, and turned over
 * whole if the volume comes out negative, so no builder winds by hand.
 *
 * A convex crease between `joinDeg` and `edgeDeg` is refused (`CUT`), on a
 * finish that wears a ground edge (`SURFACE.edges`): shadow indigo wears none,
 * so its creases are free. `taper` says where one is let through: a blade
 * drawn to a point loses its section there, and its edges fade with it.
 * `steady` is for a part whose every crease turns by one angle its whole
 * length, a stone. None can come and go, so it is held `steadyDeg` clear of
 * the line and no further, but over it: a stone whose spokes turn less shows
 * no line there, and reads as one smooth bar. The Lance's and the
 * Responsory's first stones did, at 21° (#2273).
 */
function cutSolid(root, name, mat, triangles, opts = {}) {
  const { rule = CUT, taper = () => false, steady = false } = opts;
  const line = SURFACE.edges[mat.name]?.deg ?? 25;
  // Under a stone's `soft` two triangles are one flat face.
  const [soft, hard] = steady
    ? [rule.steadyDeg, line + rule.steadyDeg]
    : [rule.joinDeg, rule.edgeDeg];
  const key = (p) => p.map((v) => Math.round(v * 1e4)).join();
  const tris = triangles
    .filter(([a, b, c]) => Math.hypot(...cutCross(cutSub(b, a), cutSub(c, a))) > 1e-9)
    .map((t) => [...t]);
  const sides = new Map();
  tris.forEach((t, f) =>
    t.forEach((a, k) => {
      const ends = [key(a), key(t[(k + 1) % 3])];
      const id = [...ends].sort().join('|');
      if (!sides.has(id)) sides.set(id, []);
      sides.get(id).push({ f, k, forward: ends[0] < ends[1] });
    })
  );
  for (const [, uses] of sides) {
    if (uses.length === 2) continue;
    const { f, k } = uses[0];
    throw new Error(
      `${name}: an open edge at ${cutAt(tris[f][k])} — ${uses.length} faces share it, ` +
        'and a cut part is one closed solid; close the shell there'
    );
  }
  // Carry one winding across every side.
  const seen = new Array(tris.length).fill(false);
  for (let start = 0; start < tris.length; start++) {
    if (seen[start]) continue;
    seen[start] = true;
    const queue = [start];
    while (queue.length) {
      const f = queue.pop();
      for (let k = 0; k < 3; k++) {
        const ends = [key(tris[f][k]), key(tris[f][(k + 1) % 3])];
        const forward = ends[0] < ends[1];
        const other = sides.get([...ends].sort().join('|')).find((use) => use.f !== f);
        if (seen[other.f]) continue;
        const g = tris[other.f];
        const theirs = key(g[other.k]) < key(g[(other.k + 1) % 3]);
        if (theirs === forward) tris[other.f] = [g[0], g[2], g[1]];
        seen[other.f] = true;
        queue.push(other.f);
      }
    }
  }
  const volume = tris.reduce((sum, [a, b, c]) => sum + cutDot(a, cutCross(b, c)) / 6, 0);
  if (volume < 0) tris.forEach((t, f) => (tris[f] = [t[0], t[2], t[1]]));
  // Every crease, read as the client reads it, on a finish it grinds an edge on.
  const ground = mat.name in SURFACE.edges;
  const normal = ([a, b, c]) => {
    const n = cutCross(cutSub(b, a), cutSub(c, a));
    const size = Math.hypot(...n);
    return n.map((v) => v / size);
  };
  const faces = new Map();
  tris.forEach((t, f) =>
    t.forEach((a, k) => {
      const id = [key(a), key(t[(k + 1) % 3])].sort().join('|');
      if (!faces.has(id)) faces.set(id, []);
      faces.get(id).push({ f, a, b: t[(k + 1) % 3], apex: t[(k + 2) % 3] });
    })
  );
  for (const [one, two] of faces.values()) {
    const n = normal(tris[one.f]);
    const deg =
      (Math.acos(Math.max(-1, Math.min(1, cutDot(n, normal(tris[two.f]))))) * 180) / Math.PI;
    const convex = cutDot(cutSub(two.apex, one.a), n) < 0;
    const mid = one.a.map((v, i) => (v + one.b[i]) / 2);
    if (!ground || !convex || deg <= soft || deg >= hard || taper(mid)) continue;
    if (steady)
      throw new Error(
        `${name}: the crease at ${cutAt(mid)} turns ${deg.toFixed(1)}°, under the ${hard}° a ` +
          'stone needs to show its pale line there — shorten its `nose`'
      );
    throw new Error(
      `${name}: the crease at ${cutAt(mid)} turns ${deg.toFixed(1)}°, between a join's ` +
        `${soft}° and an edge's ${hard}° — its pale line would come and go; ` +
        'steepen or flatten one of the two faces'
    );
  }
  const points = [];
  const index = tris.map((t) => t.map((p) => points.push(p) - 1));
  return add(root, name, uvAlike(faceted(points, index)), mat);
}

/** The height of a sheet of triangles over `[x, z]` in plan, or null off it. */
function cutHeight(sheet, x, z) {
  for (const [a, b, c] of sheet) {
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
    const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
    const w = 1 - u - v;
    if (u < -1e-9 || v < -1e-9 || w < -1e-9) continue;
    return u * a[1] + v * b[1] + w * c[1];
  }
  return null;
}

/**
 * A blade with a ridge down its back, from the stations and the press its
 * pressed spar was drawn by (`spar`). The plan is the spar's own, station for
 * station, so the outline from above does not move; what changes is the
 * section. The chine lies on the axis's height. Over it the back rises in two
 * facets a side, steep to a shoulder at `shoulder` of the half-beam and
 * shallow to a crown on the keel line (`slope`, degrees). Under it one facet a
 * side falls to a keel line at the spar's own depth, so the belly is a V.
 *
 * The shoulder's and the crown's knots stand ahead of the chine's, by `rake`
 * metres for each metre they lie inboard of it, so every join between facets
 * sweeps aft from the crown, as the laid plates do (`SURFACE`). The lead is a
 * share of the beam, so it closes with the blade toward a point and the
 * section holds its angles there. A join shows only at a knuckle of the plan:
 * between two, every station's section is the one shape and a join there is
 * flat. `joins` adds stations between the profile's all the same, which
 * shortens the run a knuckle bends.
 *
 * The section is given as angles and not as heights because the angles are
 * what the pale line reads. A crease that falls between a join and an edge is
 * refused (`cutSolid`), but for the last run to an end drawn to under a
 * quarter of the widest station, where a blade closes to its point.
 *
 * Returns the back, for whatever stands on it: `height(x, z)` and
 * `belly(x, z)` are the skin's height over the root's y = 0 at a place in
 * plan, read off the facets as cut and null off the plan; `crown(x)` is
 * `height(x, 0)`; `halfBeam(x)` the chine; `knots` the crown's stations,
 * between which it runs straight; `from` and `to` the two ends. A ridge that
 * must stop where a deck starts is this builder called over a shorter table:
 * nothing here reaches past the stations it is handed.
 */
export function groundBlade(root, name, mat, opts) {
  const { profile, facets: sides = 4, flat = [1, 1], x: x0 = 0, y: y0 = 0, joins = [] } = opts;
  const rule = { ...CUT, ...opts };
  if (sides !== 4)
    throw new Error(
      `${name}: a ground blade is cut from a four-sided spar, and this one has ${sides}`
    );
  // The pressed square's corners stand at 45°: its half-beam and its depth.
  const corner = Math.cos(Math.PI / sides);
  const line = [...profile].sort((a, b) => a[0] - b[0]);
  const halfBeam = (x) => cutRead(line, x) * flat[1] * corner;
  const depth = (x) => cutRead(line, x) * flat[0] * corner;
  const [steep, shallow] = rule.slope.map((deg) => Math.tan((deg * Math.PI) / 180));
  const inboard = rule.shoulder;
  // `swell` (#2274): a table of `[x, share]` that stands the back that much
  // taller at a station, both facets together, 1 where none is given. The
  // section is no longer one shape along the hull, so each facet is twisted
  // between two stations and every crease turns by a different angle on each
  // run; the crease rule reads them all the same. For a back that has to come
  // up under a level rail whose lamps are given, and stay down under a mark
  // on the old back's plane (the Cantus).
  const swell = opts.swell ? (x) => cutRead(opts.swell, x) : () => 1;
  const shoulderY = (x) => swell(x) * (1 - inboard) * halfBeam(x) * steep;
  const crownY = (x) => shoulderY(x) + swell(x) * inboard * halfBeam(x) * shallow;
  const lo = line[0][0];
  const hi = line.at(-1)[0];
  const stations = [...new Set([...line.map(([x]) => x), ...joins])].sort((a, b) => a - b);
  if (stations[0] < lo || stations.at(-1) > hi)
    throw new Error(`${name}: a join outside the stations ${lo} to ${hi}`);
  /** A line's knots: the stations, each led forward by its share of the beam there. */
  const led = (share) => {
    const inner = stations.slice(1, -1).map((x) => x + rule.rake * share * halfBeam(x));
    inner.forEach((x, i) => {
      if (i > 0 && x <= inner[i - 1] + 0.05)
        throw new Error(
          `${name}: the joins at ${stations[i]} and ${stations[i + 1]} cross on their way to the ` +
            'crown — lessen `rake` or part the two stations'
        );
    });
    // A join led past the bow has no back left to cross.
    return [lo, ...inner.filter((x) => x < hi - 0.5), hi];
  };
  const chine = stations.map((x) => [x, 0, halfBeam(x)]);
  const shoulder = led(1 - inboard).map((x) => [x, shoulderY(x), inboard * halfBeam(x)]);
  const crown = led(1).map((x) => [x, crownY(x), 0]);
  const keel = stations.map((x) => [x, -depth(x), 0]);
  // The plan is the stations' own: a knot that stood outside it would redraw the outline.
  for (const [x, , z] of [...shoulder, ...crown, ...keel])
    if (z > halfBeam(x) + 1e-9)
      throw new Error(
        `${name}: a knot at x ${x.toFixed(1)} stands outside the plan — lessen \`shoulder\``
      );
  const lift = (sheet) => sheet.map((t) => t.map(([x, y, z]) => [x + x0, y + y0, z]));
  const back = lift([...cutStrip(chine, shoulder), ...cutStrip(shoulder, crown)]);
  const belly = lift(cutStrip(chine, keel));
  const ends = lift(
    [0, -1].flatMap((k) => cutFan([crown.at(k), shoulder.at(k), chine.at(k), keel.at(k)]))
  );
  // A blade closes to a point where an end is under a quarter of its widest station.
  const widest = Math.max(...line.map(([, r]) => r));
  const pointed = [line[0][1], line.at(-1)[1]].map((r) => r < widest / 4);
  const knots = crown.map(([x]) => x + x0);
  const taper = ([x]) =>
    (pointed[0] && x < knots[1] + 1e-6) || (pointed[1] && x > knots.at(-2) - 1e-6);
  cutSolid(root, name, mat, cutBothSides([...back, ...belly, ...ends]), { rule, taper });
  const height = (x, z) => cutHeight(back, x, Math.abs(z));
  return {
    height,
    belly: (x, z) => cutHeight(belly, x, Math.abs(z)),
    crown: (x) => height(x, 0),
    halfBeam: (x) => halfBeam(x - x0),
    knots,
    from: lo + x0,
    to: hi + x0,
    y: y0,
    shoulder: inboard,
  };
}

/**
 * A hold with a ridge down its back (#2274): `groundBlade`'s cut for a hull
 * whose flank is an instrument's seat. The Verger's hatches stand on the
 * pressed spar's upright flank and its pods and keel are sheared to its flat
 * belly, and a knife chine leaves neither. So the plan is the spar's own,
 * station for station, as a blade's is, and the section keeps what they stand
 * on: the flank is a wall on the spar's own plane, between two chines, and
 * the belly a table at the spar's own depth.
 *
 * Each station's section is one shape at its own size, in shares of the
 * spar's half-beam and depth there. Over the wall the back rises in two
 * facets a side, steep to a shoulder at `shoulder` of the half-beam and
 * shallow to a crown on the keel line (`slope`, degrees, as a blade's), and
 * the crown stands `hold.crown` of the depth over the axis: the wall's top is
 * whatever that leaves. Under it the wall ends at `hold.bilge[1]` of the
 * depth, and one facet falls from there to the belly's edge at
 * `hold.bilge[0]` of the half-beam. `rake` sweeps the back's joins as a
 * blade's are swept. Creases are held as a blade's are (`cutSolid`).
 *
 * Returns the back, as `groundBlade` does, and `wall(x)`, the heights of the
 * wall's foot and top at a station.
 */
function groundHold(root, name, mat, opts) {
  const { profile, facets: sides = 4, flat = [1, 1], x: x0 = 0, y: y0 = 0, joins = [] } = opts;
  const rule = { ...CUT, ...opts };
  const {
    crown: high,
    bilge: [tableShare, footShare],
  } = opts.hold;
  if (sides !== 4)
    throw new Error(
      `${name}: a ground hold is cut from a four-sided spar, and this one has ${sides}`
    );
  const corner = Math.cos(Math.PI / sides);
  const line = [...profile].sort((a, b) => a[0] - b[0]);
  const halfBeam = (x) => cutRead(line, x) * flat[1] * corner;
  const depth = (x) => cutRead(line, x) * flat[0] * corner;
  const [steep, shallow] = rule.slope.map((deg) => Math.tan((deg * Math.PI) / 180));
  const inboard = rule.shoulder;
  const crownY = (x) => high * depth(x);
  const shoulderY = (x) => crownY(x) - inboard * halfBeam(x) * shallow;
  const topY = (x) => shoulderY(x) - (1 - inboard) * halfBeam(x) * steep;
  const footY = (x) => -footShare * depth(x);
  const lo = line[0][0];
  const hi = line.at(-1)[0];
  const stations = [...new Set([...line.map(([x]) => x), ...joins])].sort((a, b) => a - b);
  if (stations[0] < lo || stations.at(-1) > hi)
    throw new Error(`${name}: a join outside the stations ${lo} to ${hi}`);
  for (const x of stations)
    if (topY(x) < footY(x) + 1e-6)
      throw new Error(
        `${name}: at x ${x} the back comes down to ${topY(x).toFixed(2)} m and the wall's foot ` +
          `stands at ${footY(x).toFixed(2)} — no wall is left; raise \`hold.crown\` or lessen \`slope\``
      );
  /** A line's knots: the stations, each led forward by its share of the beam there. */
  const led = (share) => {
    const inner = stations.slice(1, -1).map((x) => x + rule.rake * share * halfBeam(x));
    inner.forEach((x, i) => {
      if (i > 0 && x <= inner[i - 1] + 0.05)
        throw new Error(
          `${name}: the joins at ${stations[i]} and ${stations[i + 1]} cross on their way to the ` +
            'crown — lessen `rake` or part the two stations'
        );
    });
    return [lo, ...inner.filter((x) => x < hi - 0.5), hi];
  };
  const crown = led(1).map((x) => [x, crownY(x), 0]);
  const shoulder = led(1 - inboard).map((x) => [x, shoulderY(x), inboard * halfBeam(x)]);
  const top = stations.map((x) => [x, topY(x), halfBeam(x)]);
  const foot = stations.map((x) => [x, footY(x), halfBeam(x)]);
  const table = stations.map((x) => [x, -depth(x), tableShare * halfBeam(x)]);
  const keel = stations.map((x) => [x, -depth(x), 0]);
  const lift = (sheet) => sheet.map((t) => t.map(([x, y, z]) => [x + x0, y + y0, z]));
  const back = lift([...cutStrip(top, shoulder), ...cutStrip(shoulder, crown)]);
  const wall = lift(cutStrip(top, foot));
  const belly = lift([...cutStrip(foot, table), ...cutStrip(table, keel)]);
  const ring = [crown, shoulder, top, foot, table, keel];
  const ends = lift([0, -1].flatMap((k) => cutFan(ring.map((points) => points.at(k)))));
  // A hold closes to a point where an end is under a quarter of its widest station.
  const widest = Math.max(...line.map(([, r]) => r));
  const pointed = [line[0][1], line.at(-1)[1]].map((r) => r < widest / 4);
  const knots = crown.map(([x]) => x + x0);
  const taper = ([x]) =>
    (pointed[0] && x < knots[1] + 1e-6) || (pointed[1] && x > knots.at(-2) - 1e-6);
  cutSolid(root, name, mat, cutBothSides([...back, ...wall, ...belly, ...ends]), { rule, taper });
  const height = (x, z) => cutHeight(back, x, Math.abs(z));
  return {
    height,
    belly: (x, z) => cutHeight(belly, x, Math.abs(z)),
    crown: (x) => height(x, 0),
    halfBeam: (x) => halfBeam(x - x0),
    wall: (x) => [footY(x - x0) + y0, topY(x - x0) + y0],
    /** Starboard's half of the section at a station, crown to belly, as `[z, y]`. */
    section: (x) =>
      [
        [0, crownY(x - x0)],
        [inboard * halfBeam(x - x0), shoulderY(x - x0)],
        [halfBeam(x - x0), topY(x - x0)],
        [halfBeam(x - x0), footY(x - x0)],
        [tableShare * halfBeam(x - x0), -depth(x - x0)],
      ].map(([z, y]) => [z, y + y0]),
    knots,
    from: lo + x0,
    to: hi + x0,
    y: y0,
  };
}

/**
 * Pressure ribs on a ground hold: what `pressureRibs` draws when it is handed
 * the hold's back (`on`), one closed hoop at each of `stations`, an `x` each.
 *
 * A hoop is a four-sided tube laid corner-on round the hold's section at its
 * station, which the hold itself gives (`groundHold` `section`), so a hoop
 * cannot leave a hull that is cut again. Its middle line stands `lift` off
 * the skin, square to each facet and mitred at each corner of the section.
 * Its inner corner is `tube` inside that line, under the skin, and its outer
 * `tube` outside it; fore and aft it is `tube` either side of the station.
 * It runs over the roof and the crown, down the flank wall, round the bilge
 * and across the belly, and whatever lies along the crown under `lift` it
 * passes over.
 *
 * `lift` and `tube` are taken at the beam's press, `flat[1]` on a corner at
 * 45°, as the pressed hoop took them on the flank: so the beam from above is
 * the pressed hoop's own. The pressed hoop took them at `flat[0]` over the
 * crown, less than half as much, and this one stands the same all round.
 */
function cutRibs(root, mat, { on: hold, stations, tube = 0.35, lift = 0.1, flat = [1, 1], name = 'pressure_rib' }) {
  if (!hold.section) throw new Error(`${name}: a cut rib is laid round a ground hold's section`);
  const press = flat[1] * Math.SQRT1_2;
  stations.forEach((station, i) => {
    const x = Array.isArray(station) ? station[0] : station;
    const half = hold.section(x);
    // The whole ring, starboard down and port back up; the crown is its own mirror.
    const ring = [...half, ...half.slice(1).reverse().map(([z, y]) => [-z, y])];
    const n = ring.length;
    const out = ring.map((p, k) => {
      const [a, b] = [ring[(k + n - 1) % n], ring[(k + 1) % n]];
      const normal = (from, to) => {
        const [dz, dy] = [to[0] - from[0], to[1] - from[1]];
        const size = Math.hypot(dz, dy);
        return [-dy / size, dz / size];
      };
      const [n0, n1] = [normal(a, p), normal(p, b)];
      const mid = [n0[0] + n1[0], n0[1] + n1[1]];
      // A mitre: the corner of two lines each moved out by one distance.
      const scale = 2 / (mid[0] ** 2 + mid[1] ** 2);
      return (d) => [p[0] + mid[0] * scale * d, p[1] + mid[1] * scale * d];
    });
    const at = (k, d, dx) => {
      const [z, y] = out[k](d * press);
      return [x + dx, y, z];
    };
    const loop = (k) => [at(k, lift - tube, 0), at(k, lift, tube), at(k, lift + tube, 0), at(k, lift, -tube)];
    const tris = [];
    for (let k = 0; k < n; k++) {
      const [here, next] = [loop(k), loop((k + 1) % n)];
      for (let c = 0; c < 4; c++)
        tris.push(...cutQuad(here[c], here[(c + 1) % 4], next[(c + 1) % 4], next[c]));
    }
    cutSolid(root, `${name}_${i}`, mat, tris);
  });
}

/**
 * A stack of rings as one solid: each ring a polygon of `[x, z]` at a height,
 * or at a height that runs as one line along x for a stone that lies on a
 * crown that slopes; all of one count, the lowest and the highest closed by a
 * face. A wall between two rings of one plan is upright, and between a ring
 * and a smaller one of the same shape a facet, flat because its two edges are
 * parallel. It is the shape of a cut stone: bed, girdle, crown and table.
 */
function cutStack(root, name, mat, rings, opts) {
  // A ring's height may be a line along x, for a stone that lies on a crown that slopes.
  const at = ({ plan: outline, y }) =>
    outline.map(([x, z]) => [x, typeof y === 'function' ? y(x) : y, z]);
  const levels = rings.map(at);
  const n = levels[0].length;
  const tris = [...cutFan(levels[0]), ...cutFan(levels.at(-1))];
  for (let k = 0; k < levels.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tris.push(...cutQuad(levels[k][i], levels[k][j], levels[k + 1][j], levels[k + 1][i]));
    }
  return cutSolid(root, name, mat, tris, { ...opts, steady: true });
}

/** A plan drawn in toward its own middle, to `share` of its size. */
function cutShrink(outline, share) {
  const mid = [0, 1].map((k) => outline.reduce((sum, p) => sum + p[k], 0) / outline.length);
  return outline.map((p) => p.map((v, k) => mid[k] + (v - mid[k]) * share));
}

/** A stone's plan on the keel line: six sides, a point fore and aft, mirrored about the keel. */
const cutLozenge = (mid, long, wide, nose) => [
  [mid + long / 2, 0],
  [mid + long / 2 - nose * long, wide / 2],
  [mid - long / 2 + nose * long, wide / 2],
  [mid - long / 2, 0],
  [mid - long / 2 + nose * long, -wide / 2],
  [mid + long / 2 - nose * long, -wide / 2],
];

/**
 * The channel down a ground back, and the stones set in it: `blade_spine`,
 * one solid of shadow indigo from one end of the spine's stations to the
 * other, and for each stone a `spine_inlay_<i>` of crystal and a
 * `spine_table_<i>` on it. `spine` calls this when it is handed a back (`on`).
 *
 * The channel takes the spine's own table: its `[x, r]` stations and `flat`
 * give its foot's half-width, as they gave the old ridge's. Its top lies
 * `proud` of the back and folds over the keel line as the back does, and its
 * wall leans in to `batter` of the foot, whose corners lie `sink` under the
 * skin. So the channel is a band of one depth on a crown that rises, falls
 * and slopes away either side. A station may carry a third number, its top's
 * height over the root's y = 0: a seat, level from side to side, for a part
 * whose place is given, as a lamp's is. The top is never under `proud` of the
 * crown, whatever a station says.
 *
 * `stones` are lengths in metres, stern to bow, and they are set where the
 * inlay ran: between the first and the last station of the `inlay`'s table.
 * One rule lays them out, so no two settings can overlap. Each stone has a
 * setting that stands the same distance past its two points, the settings
 * touch at their points (or stand `gap` apart), and together they fill the
 * run. A stone is `aspect` of its length across and its setting stands
 * `margin` out round it. A setting is level from side to side out to its
 * rim, `seat` over the crown, on an upright wall whose foot stands a `lean`
 * further out. So the rim shows lit on every side of the stone from above
 * and from the home camera, over a thin dark line that is the wall; from low
 * the stone hides the far side. On the Clarion's middle stone, as first cut,
 * the home camera sees 0.33 m of rim on the near side over 0.36 m of wall,
 * and 0.20 m of rim on the far side. The wall is as tall as the back's fall
 * under the setting, which is why the setting is narrow and low. At half a
 * metre out and 0.2 m up that camera saw 0.72 m of wall under 0.41 of rim, and
 * a rim cut as a bevel to hide the wall left 0.08 m lit on the near side and
 * none on the far. Between two settings the channel draws in to a `neck`.
 *
 * A stone lies along its setting. Its girdle runs straight from one point's
 * station to the other's, `lift` over the highest the setting comes to that
 * line, so the wall that shows under its facets is `lift` and whatever the
 * crown bows by beneath it. Over the girdle are sloped crown facets and a
 * flat top. Its table is a slab of its own let into that top and standing a
 * `step` over it, in a paler finish that wears the crystal's ground edge
 * (`ink.satinTable`, `SURFACE.edges`): the line is the ring round the table.
 * A table laid as a loose sheet over its stone is an open rim all the way
 * round.
 *
 * Refused, each with what to change: stones longer than their run; a station
 * the settings would replace; a channel
 * or a setting wider than the back under it; a foot that comes out of the
 * skin, or a top the skin comes through, between two stations; a stone that
 * reaches past its setting.
 *
 * Returns `top(x)`, the channel's height on the keel line at a station,
 * `topAt(x, z)`, its height at a place in plan, and `settings`, each
 * `{ from, to, long, half, y, wall }`: `y` its stone's girdle amidships and
 * `wall` the most of the girdle's wall that shows.
 */
function cutSpine(root, { ridge, crystal, table }, back, opts) {
  const { profile, flat = [1, 1], inlay = null, stones = [], gap = 0, name = 'blade_spine' } = opts;
  const rule = { ...CUT.spine, sink: CUT.sink, ...opts.cut };
  const gem = { ...CUT.stone, ...opts.stone };
  const corner = Math.SQRT1_2;
  const line = [...profile].sort((a, b) => a[0] - b[0]);
  // Stations as { x, half, y }: half the top's width, and a height where one is set.
  let run = line.map(([x, r, seat]) => ({ x, half: r * flat[1] * corner * rule.batter, y: seat }));
  const settings = [];
  if (stones.length > 0) {
    if (!inlay)
      throw new Error(`${name}: stones are set where the inlay ran, and no inlay was given`);
    if (!table) throw new Error(`${name}: a stone's table wants its finish (ink.satinTable)`);
    const from = Math.min(...inlay.profile.map(([x]) => x));
    const to = Math.max(...inlay.profile.map(([x]) => x));
    const total = stones.reduce((sum, long) => sum + long, 0);
    const past = (to - from - gap * (stones.length - 1) - total) / (2 * stones.length);
    if (past < gem.least)
      throw new Error(
        `${name}: ${stones.length} stones of ${total} m in a run of ${to - from} m leave each ` +
          `setting ${past.toFixed(2)} m past its stone, under ${gem.least} — shorten a stone or lengthen the inlay`
      );
    let x = from;
    for (const long of stones) {
      const reach = long + 2 * past;
      settings.push({ from: x, to: x + reach, long, half: (long * gem.aspect) / 2 + gem.margin });
      x += reach + gap;
    }
    // The settings draw the channel along the run, so a station there would be dropped. The
    // Versicle's was, and its channel closed to 0.12 m between two pale lines (#2273).
    const near = 0.5;
    const lost = run.find((s) => s.x >= from - near && s.x <= to + near);
    if (lost)
      throw new Error(
        `${name}: the station at x ${lost.x} lies within ${near} m of the stones' run, ${from} to ` +
          `${to}, where their settings draw the channel — move it under ${from - near} or over ` +
          `${to + near}, or leave it out`
      );
    run = [
      ...run.filter((s) => s.x < from),
      ...settings.flatMap((s) => {
        const nose = gem.nose * (s.to - s.from);
        return [
          { x: s.from, half: rule.neck, level: true },
          { x: s.from + nose, half: s.half, level: true },
          { x: s.to - nose, half: s.half, level: true },
          { x: s.to, half: rule.neck, level: true },
        ];
      }),
      ...run.filter((s) => s.x > to),
    ].filter((s, i, all) => i === 0 || s.x > all[i - 1].x + 1e-6);
  }
  // The crown runs straight between its knots, so a top that clears it at each clears it between.
  const halves = run.map(({ x, half }) => [x, half]);
  // Both ends are read before a knot is added: each one pushed is the new last element.
  const [first, final] = [run[0].x, run.at(-1).x];
  // A knot between two stations of one seat lies on that seat, or the seat dips there.
  const seated = run.filter((s) => s.y !== undefined);
  const seatAt = (k) => {
    const after = seated.findIndex((s) => s.x > k);
    if (after < 1) return undefined;
    const [a, c] = [seated[after - 1], seated[after]];
    const between = run.some((s) => s.y === undefined && s.x > a.x && s.x < c.x);
    return between ? undefined : a.y + ((c.y - a.y) * (k - a.x)) / (c.x - a.x);
  };
  for (const k of back.knots)
    if (k > first && k < final && !run.some((s) => Math.abs(s.x - k) < 0.05))
      run.push({
        x: k,
        half: cutRead(halves, k),
        level: settings.some((s) => k > s.from && k < s.to),
        y: seatAt(k),
      });
  run.sort((a, b) => a.x - b.x);
  const at = run.map((s) => {
    const foot = s.level ? s.half + gem.lean : s.half / rule.batter;
    const [crown, edge, skin] = [0, s.half, foot].map((z) => back.height(s.x, z));
    if (crown === null) throw new Error(`${name}: station ${s.x} is off the back`);
    if (skin === null)
      throw new Error(
        `${name}: at x ${s.x} the channel is ${(2 * foot).toFixed(2)} m wide at its foot and the ` +
          'back is narrower — draw the spine in there'
      );
    // A seat and a setting are level from side to side, and the channel between
    // folds over the crown as the back does.
    const top = Math.max(s.y ?? -Infinity, crown + (s.level ? gem.seat : rule.proud));
    const level = s.level || s.y !== undefined;
    return {
      x: s.x,
      half: s.half,
      foot,
      top,
      rim: level ? top : edge + rule.proud,
      low: skin - rule.sink,
    };
  });
  for (let i = 0; i < at.length - 1; i++)
    for (const t of [0.25, 0.5, 0.75]) {
      const mix = (k) => at[i][k] + (at[i + 1][k] - at[i][k]) * t;
      const skin = back.height(mix('x'), mix('foot'));
      if (skin === null || mix('low') > skin - 0.01)
        throw new Error(
          `${name}: between x ${at[i].x} and ${at[i + 1].x} the channel's foot comes out of the ` +
            'back — add a station there or deepen `sink`'
        );
      if (
        mix('rim') < back.height(mix('x'), mix('half')) + 0.02 ||
        mix('top') < back.crown(mix('x')) + 0.02
      )
        throw new Error(
          `${name}: between x ${at[i].x} and ${at[i + 1].x} the back comes through the channel's ` +
            'top — add a station there or raise `proud`'
        );
    }
  const mid = at.map((s) => [s.x, s.top, 0]);
  const rim = at.map((s) => [s.x, s.rim, s.half]);
  const foot = at.map((s) => [s.x, s.low, s.foot]);
  const under = at.map((s) => [s.x, s.low, 0]);
  const lines = [mid, rim, foot, under];
  const half = [
    ...lines.slice(1).flatMap((line, i) => cutStrip(lines[i], line)),
    ...[0, -1].flatMap((k) => cutFan(lines.map((line) => line.at(k)))),
  ];
  cutSolid(root, name, ridge, cutBothSides(half));
  const read = (k) => {
    const table = at.map((s) => [s.x, s[k]]);
    return (x) => cutRead(table, x);
  };
  const [top, rimAt, halfAt] = [read('top'), read('rim'), read('half')];
  /** The top at a place in plan: level where its rim is, folded over the keel line elsewhere. */
  const topAt = (x, z) => top(x) + ((rimAt(x) - top(x)) * Math.abs(z)) / halfAt(x);
  settings.forEach((s, i) => {
    const centre = (s.from + s.to) / 2;
    const wide = s.long * gem.aspect;
    const girdle = cutLozenge(centre, s.long, wide, gem.nose);
    for (const [x, z] of girdle)
      if (Math.abs(z) > halfAt(x) - 0.05)
        throw new Error(
          `${name}: stone ${i} reaches past its setting at x ${x.toFixed(1)} — widen \`margin\` or shorten \`nose\``
        );
    // A stone lies along its setting: its girdle runs straight from one point's
    // station to the other's, `lift` over the highest the setting comes to that
    // line, so the wall that shows is `lift` and whatever the crown bows by.
    const span = at.map((k) => k.x).filter((k) => k > s.from && k < s.to);
    const ends = [centre - s.long / 2, centre + s.long / 2];
    const grade = (top(ends[1]) - top(ends[0])) / s.long;
    const chord = (x) => top(ends[0]) + grade * (x - ends[0]);
    const bow = Math.max(0, ...span.map((x) => top(x) - chord(x)));
    const high = (x) => chord(x) + bow + gem.lift;
    const gapUnder = Math.max(...girdle.map(([x, z]) => high(x) - topAt(x, z)));
    s.y = high(centre);
    s.wall = gapUnder;
    const rise = gem.up * wide;
    const face = cutShrink(girdle, gem.table);
    const ring = (outline, over) => ({ plan: outline, y: (x) => high(x) + over });
    cutStack(root, `spine_inlay_${i}`, crystal, [
      ring(girdle, -gapUnder - gem.bed),
      ring(girdle, 0),
      ring(face, rise),
    ]);
    // The slab stands 5 cm inside the stone's top face, so no two finishes share a plane (#2251).
    const slab = cutShrink(face, 1 - REBATE_M / ((wide * gem.table) / 2));
    cutStack(root, `spine_table_${i}`, table, [
      ring(slab, rise - REBATE_M),
      ring(slab, rise + gem.step),
    ]);
  });
  return { top, topAt, settings };
}

/** Where two lines in plan cross, `a` toward `b` and `c` toward `d`; null if they never do. */
function cutMeet(a, b, c, d) {
  const u = [b[0] - a[0], b[1] - a[1]];
  const v = [d[0] - c[0], d[1] - c[1]];
  const cross = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(cross) < 1e-9) return null;
  const t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / cross;
  return [a[0] + t * u[0], a[1] + t * u[1]];
}

/**
 * One wing ground to an edge, as starboard's triangles: `outline` its four
 * corners in plan, `[x, z]`, in any order; the two nearest the keel are the
 * root and the higher x of each pair is forward. `y` is the wing's plane. The
 * ridge stands `rise` of the root's chord over it, the chord taken square to
 * the leading edge, so every wing in the navy is one section at its own size
 * and a crease that clears the rule on one clears it on all. The plate's old
 * thickness is not read.
 *
 * Every line on it runs through the point where the leading and the trailing
 * edge would meet, and stands over the plane in proportion to its distance
 * from that point. So the ridge, the bevel's upper line and both edges are
 * straight, every face between two of them is flat, and the section is the
 * same shape from root to tip, only smaller: the creases turn by one angle
 * their whole length. The two edges lie in the plane itself, so each is a
 * knife edge and the outline is the plan's own.
 *
 * Above, three faces: the bevel, ground from the leading edge up to `land` of
 * the ridge's height and turned `bevel` degrees from the face behind it; the
 * run on to the ridge, `ridge` of the root's chord back; and the fall to the
 * trailing edge. Below, a ridge under the upper one at `under` of its height.
 * The root and the tip are closed.
 */
function cutWing(outline, { y, rule, name, root = null, step = 0 }) {
  if (outline.length !== 4)
    throw new Error(`${name}: a ground wing has four corners, and this plan has ${outline.length}`);
  const byBeam = [...outline].sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
  const [aftRoot, foreRoot] = byBeam.slice(0, 2).sort((a, b) => a[0] - b[0]);
  const [aftTip, foreTip] = byBeam.slice(2).sort((a, b) => a[0] - b[0]);
  // `rule.apex` is for a plan whose two edges never meet (the Responsory's canard, #2273).
  const apex = rule.apex ?? cutMeet(foreRoot, foreTip, aftRoot, aftTip);
  const span = [foreTip[0] - foreRoot[0], foreTip[1] - foreRoot[1]];
  const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  /** A line from `share` of the root's chord out to the tip, and how much height is left there. */
  const ray = (share) => {
    const from = [0, 1].map((k) => foreRoot[k] + share * (aftRoot[k] - foreRoot[k]));
    const toward = apex ?? [from[0] + span[0], from[1] + span[1]];
    const to =
      share === 0 ? foreTip : share === 1 ? aftTip : cutMeet(from, toward, foreTip, aftTip);
    return { from, to, left: apex ? far(to, apex) / far(from, apex) : 1 };
  };
  // The bevel turns `bevel` degrees from the face behind it, so the angle the
  // pale line reads is the rule and a thick wing's bevel is the steeper one.
  // Both slopes are taken square to the leading edge, and halving finds the
  // width at which they stand that far apart.
  const length = Math.hypot(...span);
  const off = ([x, z]) =>
    Math.abs((x - foreRoot[0]) * span[1] - (z - foreRoot[1]) * span[0]) / length;
  const chord = off(aftRoot);
  const rise = rule.rise * chord;
  const land = rule.land * rise;
  const turn = (wide) =>
    Math.atan(land / wide) - Math.atan((rise - land) / (rule.ridge * chord - wide));
  let [narrow, broad] = [1e-3, rule.ridge * chord - 1e-3];
  for (let i = 0; i < 60; i++) {
    const wide = (narrow + broad) / 2;
    if (turn(wide) > (rule.bevel * Math.PI) / 180) narrow = wide;
    else broad = wide;
  }
  const bevelShare = narrow / chord;
  if (bevelShare > rule.ridge - 0.05)
    throw new Error(
      `${name}: the bevel reaches ${(bevelShare * 100).toFixed(0)} % of the chord and the ridge ` +
        `stands at ${rule.ridge * 100} % — the wing is too thick for its chord; lessen \`rise\` or \`land\``
    );
  const lines = [
    { ...ray(0), h: 0 },
    { ...ray(bevelShare), h: land },
    { ...ray(rule.ridge), h: rise },
    { ...ray(1), h: 0 },
  ];
  const below = { ...ray(rule.ridge), h: -rule.under * rise };
  // A root carried inboard (`root`, a z): each line runs on to it the way it
  // came, and grows as it nears the keel, so the wing outside is what it was.
  if (root !== null)
    for (const l of [...lines, below]) {
      const t = (root - l.from[1]) / (l.to[1] - l.from[1]);
      const from = [l.from[0] + t * (l.to[0] - l.from[0]), root];
      const grow = apex ? far(from, apex) / far(l.from, apex) : 1;
      Object.assign(l, { from, h: l.h * grow, left: l.left / grow });
    }
  const point = ({ from, to, left, h }, end) =>
    end === 0 ? [from[0], y + h, from[1]] : [to[0], y + h * left, to[1]];
  const face = (a, b) => cutQuad(point(a, 0), point(a, 1), point(b, 1), point(b, 0));
  // A wing under a sheath stops `step` short of its leading edge, on a wall
  // from its bevel down to its underside. The sheath itself stops `step`
  // short of the tip, so the wing keeps its edge from there out: the tip's
  // corner is the wing's, and the outline with it.
  let lead = { upper: face(lines[0], lines[1]), lower: face(lines[0], below), wall: [], root: [] };
  if (step > 0) {
    const [p, q] = [lines[0].from, lines[0].to];
    const size = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const run = [(q[0] - p[0]) / size, (q[1] - p[1]) / size];
    let into = [-run[1] * step, run[0] * step];
    const aft = lines[3].from;
    if ((aft[0] - p[0]) * into[0] + (aft[1] - p[1]) * into[1] < 0) into = [-into[0], -into[1]];
    const shift = (v) => [v[0] + into[0], v[1] + into[1]];
    const start = cutMeet(shift(p), shift(q), lines[0].from, lines[3].from);
    // The wall across the step stands halfway between the tip and the sheath's
    // own end wall, and runs as they do.
    const out = [q[0] - (run[0] * step) / 2, q[1] - (run[1] * step) / 2];
    const tipRun = [lines[3].to[0] - q[0], lines[3].to[1] - q[1]];
    const on = (other) => {
      const [a, b, c] = [point(lines[0], 0), point(lines[0], 1), point(other, 0)];
      const n = cutCross(cutSub(b, a), cutSub(c, a));
      return ([x, z]) => [x, a[1] - (n[0] * (x - a[0]) + n[2] * (z - a[2])) / n[1], z];
    };
    const [over, under] = [on(lines[1]), on(below)];
    const jog = cutMeet(shift(p), shift(q), out, [out[0] + tipRun[0], out[1] + tipRun[1]]);
    const tipAt = point(lines[0], 1);
    // Each fanned from the one corner that turns inward, which sees the rest.
    lead = {
      upper: cutFan([
        over(jog),
        over(out),
        tipAt,
        point(lines[1], 1),
        point(lines[1], 0),
        over(start),
      ]),
      lower: cutFan([
        under(jog),
        under(out),
        tipAt,
        point(below, 1),
        point(below, 0),
        under(start),
      ]),
      wall: [
        ...cutQuad(over(start), over(jog), under(jog), under(start)),
        [over(jog), over(out), under(jog)],
      ],
      root: [over(start), under(start)],
    };
  }
  const upper = [lead.upper, face(lines[1], lines[2]), face(lines[2], lines[3])];
  const lower = [lead.lower, face(below, lines[3])];
  const rootCap = lead.root.length
    ? [lead.root[0], ...lines.slice(1).map((l) => point(l, 0)), point(below, 0), lead.root[1]]
    : [...lines, below].map((l) => point(l, 0));
  const tris = [
    ...upper.flat(),
    ...lower.flat(),
    ...lead.wall,
    ...cutFan(rootCap),
    ...cutFan([...lines, below].map((l) => point(l, 1))),
  ];
  // The section the wing ends in, for the stone that holds it: each line's
  // place along the tip from its fore corner, and how far the wing stands over
  // and under its plane there. Under the wing the tip is one straight line from
  // the leading edge to the lower ridge, and another on to the trailing edge.
  const along = (l) => far(l.to, foreTip) / far(aftTip, foreTip);
  const ridgeAt = along(below);
  const deep = rule.under * rise * below.left;
  const end = lines.map((l) => {
    const share = along(l);
    const under =
      share <= ridgeAt ? (deep * share) / ridgeAt : (deep * (1 - share)) / (1 - ridgeAt);
    return { share, over: l.h * l.left, under, from: l.from, to: l.to };
  });
  /** How far the wing's skin stands over and under its plane at a place in plan; nothing off it. */
  const skin = (x, z) => {
    const over = cutHeight([face(lines[0], lines[1]), ...upper.slice(1)].flat(), x, z);
    const under = cutHeight([face(lines[0], below), ...lower.slice(1)].flat(), x, z);
    return { over: over === null ? 0 : over - y, under: under === null ? 0 : y - under };
  };
  // The wing as a sheath reads it (`cutSheath`): its plan, its leading edge,
  // and each flat face above and below as the quad it covers in plan.
  const quad = (a, b) => [point(a, 0), point(a, 1), point(b, 1), point(b, 0)];
  const faces = {
    over: [quad(lines[0], lines[1]), quad(lines[1], lines[2]), quad(lines[2], lines[3])],
    under: [quad(lines[0], below), quad(below, lines[3])],
  };
  const plan = [lines[0].from, foreTip, aftTip, lines[3].from];
  // The root's section, for whoever asks whether the hull covers it (`cutWings`).
  const rootEnd = {
    over: lines.map((l) => point(l, 0)),
    under: [lines[0], below, lines[3]].map((l) => point(l, 0)),
  };
  return { tris, end, skin, faces, plan, lead: [lines[0].from, foreTip], y, rootEnd };
}

/** A convex plan cut to the part of it inside another, both `[x, z]` and either winding. */
function cutClip(subject, window) {
  const turn = window.reduce((sum, [x, z], i) => {
    const [x1, z1] = window[(i + 1) % window.length];
    return sum + x * z1 - x1 * z;
  }, 0);
  let out = subject;
  window.forEach((a, i) => {
    const b = window[(i + 1) % window.length];
    const side = ([x, z]) => ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) * turn;
    const next = [];
    out.forEach((p, k) => {
      const q = out[(k + 1) % out.length];
      const [sp, sq] = [side(p), side(q)];
      if (sp >= -1e-12) next.push(p);
      if ((sp > 1e-12 && sq < -1e-12) || (sp < -1e-12 && sq > 1e-12)) {
        const t = sp / (sp - sq);
        next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    out = next;
  });
  return out;
}

/**
 * A sheath over part of a ground wing, as starboard's triangles: `plan` a
 * convex outline in plan, `wing` what `cutWing` returned. It is the wing's
 * own skin over that plan, stood off the wing by `edge` at the leading edge
 * and `proud` at the plan's far side, above and below, and closed round its
 * rim by upright walls. So the sheath is ground as the wing is, bevel and
 * all, in a finish of its own, and the wing runs on whole inside it.
 *
 * It is how a strip along a leading edge is cut. A plate's strip lay where a
 * ground wing has its bevel, and a strip left as a slab would bury the grind.
 * The sheath is cut from the whole wing and ends in the wing's own knife edge
 * (`CUT.lead.edge`, 0). The wing drawn under it stops 5 cm short of that edge
 * (`cutWing` `step`), since an edge of the wing's in the sheath's front showed
 * through it as a dashed pale line (#2251).
 *
 * Every face of the wing the plan crosses gives the sheath a face of its
 * own, flat because the stand-off is a slope across the plan and the wing's
 * face a plane. The rim is cut wherever one of the wing's lines crosses it,
 * above or below, so the walls and the faces meet corner to corner.
 */
function cutSheath(wing, plan, { proud, edge }) {
  // The sheath stops 5 cm short of the wing's root and of its tip, where its
  // end wall would stand in the plane of the wing's own closed end (#2251).
  const [foreRoot, foreTip, aftTip, aftRoot] = wing.plan;
  const toward = (p, q) => {
    const span = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [p[0] + ((q[0] - p[0]) * REBATE_M) / span, p[1] + ((q[1] - p[1]) * REBATE_M) / span];
  };
  const inside = [
    toward(foreRoot, foreTip),
    toward(foreTip, foreRoot),
    toward(aftTip, aftRoot),
    toward(aftRoot, aftTip),
  ];
  const within = cutClip(plan, inside);
  if (within.length < 3) throw new Error('cutSheath: the plan lies off the wing');
  const [a, b] = wing.lead;
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const off = ([x, z]) =>
    Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / length;
  const reach = Math.max(...within.map(off));
  const stand = (p) => edge + ((proud - edge) * off(p)) / reach;
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-7;
  // Each face's piece of the plan, with the height its plane has at a place.
  const pieces = (quads, sgn) =>
    quads
      .map((corners) => {
        const [p, q, r] = corners;
        const n = cutCross(cutSub(q, p), cutSub(r, p));
        const height = ([x, z]) =>
          p[1] - (n[0] * (x - p[0]) + n[2] * (z - p[2])) / n[1] + sgn * stand([x, z]);
        return {
          outline: cutClip(
            corners.map(([x, , z]) => [x, z]),
            within
          ),
          height,
        };
      })
      .filter(({ outline }) => outline.length >= 3);
  const [over, under] = [pieces(wing.faces.over, 1), pieces(wing.faces.under, -1)];
  // The rim, cut at every corner any piece has on it.
  const corners = [...over, ...under].flatMap(({ outline }) => outline);
  const rim = within.flatMap((p, i) => {
    const q = within[(i + 1) % within.length];
    const span = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const on = corners
      .map((c) => {
        const t = ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / span ** 2;
        const away = Math.abs((c[0] - p[0]) * (q[1] - p[1]) - (c[1] - p[1]) * (q[0] - p[0])) / span;
        return { c, t, away };
      })
      .filter(({ t, away }) => away < 1e-7 && t > 1e-7 && t < 1 - 1e-7)
      .sort((m, n) => m.t - n.t)
      .filter((m, k, all) => k === 0 || !same(m.c, all[k - 1].c))
      .map(({ c }) => c);
    return [p, ...on];
  });
  const lift = (piece, p) => [p[0], piece.height(p), p[1]];
  const tris = [];
  for (const piece of [...over, ...under]) {
    // Every rim corner that lies on this piece's edge becomes its corner too,
    // and a fan from its middle then leaves no corner hanging on a side.
    const ring = piece.outline.flatMap((p, i) => {
      const q = piece.outline[(i + 1) % piece.outline.length];
      const span = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (span < 1e-9) return [];
      const on = rim
        .map((c) => {
          const t = ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / span ** 2;
          const away =
            Math.abs((c[0] - p[0]) * (q[1] - p[1]) - (c[1] - p[1]) * (q[0] - p[0])) / span;
          return { c, t, away };
        })
        .filter(({ t, away }) => away < 1e-7 && t > 1e-7 && t < 1 - 1e-7)
        .sort((m, n) => m.t - n.t)
        .map(({ c }) => c);
      return [p, ...on];
    });
    const mid = [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
    ring.forEach((p, i) =>
      tris.push([lift(piece, mid), lift(piece, p), lift(piece, ring[(i + 1) % ring.length])])
    );
  }
  // The walls: at each rim corner, from the lowest any lower piece puts there to the highest.
  const touches = (outline, c) =>
    outline.some((p, i) => {
      const q = outline[(i + 1) % outline.length];
      const span = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (span < 1e-9) return same(p, c);
      const t = ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / span ** 2;
      const away = Math.abs((c[0] - p[0]) * (q[1] - p[1]) - (c[1] - p[1]) * (q[0] - p[0])) / span;
      return away < 1e-7 && t > -1e-7 && t < 1 + 1e-7;
    });
  const at = (list, p, pick) => {
    const found = list.filter(({ outline }) => touches(outline, p)).map((piece) => piece.height(p));
    return found.length ? pick(...found) : wing.y;
  };
  rim.forEach((p, i) => {
    const q = rim[(i + 1) % rim.length];
    const [p0, p1] = [at(under, p, Math.min), at(over, p, Math.max)];
    const [q0, q1] = [at(under, q, Math.min), at(over, q, Math.max)];
    tris.push(...cutQuad([p[0], p0, p[1]], [q[0], q0, q[1]], [q[0], q1, q[1]], [p[0], p1, p[1]]));
  });
  return tris;
}

/**
 * The corner of a tip strip's plan that lies on the wing's tip line abaft
 * the wing's aft tip, or null: a strip that starts on the fore tip and runs
 * on past the aft one.
 */
function cutPastTip(outline, strip) {
  const byBeam = [...outline].sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
  const [aftTip, foreTip] = byBeam.slice(2).sort((a, b) => a[0] - b[0]);
  const along = [aftTip[0] - foreTip[0], aftTip[1] - foreTip[1]];
  const reach = Math.hypot(...along);
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;
  if (!strip.some((p) => same(p, foreTip)) || strip.some((p) => same(p, aftTip))) return null;
  return (
    strip.find(([x, z]) => {
      const d = [x - foreTip[0], z - foreTip[1]];
      const off = Math.abs(d[0] * along[1] - d[1] * along[0]) / reach;
      return off < 1e-6 && (d[0] * along[0] + d[1] * along[1]) / reach > reach + 1e-6;
    }) ?? null
  );
}

/**
 * The stone along a ground wing's tip, as starboard's triangles: a lens,
 * thinnest at its two ends and thickest where the wing's ridge meets it, so the
 * tip reads as an arch and never as a strip. `edge` is the strip's plan, a side of
 * it the wing's whole tip; `end` is the section the wing ends in (`cutWing`).
 *
 * Its two long sides are upright walls on the plan's own lines, which is what
 * holds the outline to the digit. Their top and bottom follow the wing: `low`
 * over and under the wing's plane at the least, and `cover` clear of the
 * wing's own skin where the bevel's line and the ridge cross each wall. A
 * swept wing's lines cross the inner wall further forward than they meet the
 * tip, and the wing is thicker inboard, so the two walls have their own
 * stations and their own heights. The wing is straight between its lines and
 * so is each wall, so the wing stands inside the stone its whole chord.
 * Between the two walls a crest runs down the middle of the plan, `crest`
 * over the taller wall's top and as far under its foot, and a facet falls
 * from it to each wall, above and below.
 *
 * `edge.t` is the tallest either wall may stand: the strip's old thickness
 * is no part of the plan, but a hull that gives one caps the walls with it,
 * and a wing that ends thicker is refused. The stone itself is `crest` more
 * through, above and below. `edge.y` is not read: the stone is about the
 * wing's plane. Its creases are held as a blade's are (`CUT.edgeDeg`,
 * `joinDeg`).
 *
 * A plan may run past the wing's aft tip along the tip's own line, as the
 * Cantus's does by 2 m (`cutPastTip`, #2274). The stone is cut to the wing as
 * far as the wing goes, and from there its outer wall runs on to the plan's
 * corner and its two sides close on the inner wall's aft corner: a spur, at
 * the crest's height, with no wing in it.
 */
function cutTipStone(edge, outline, { end, skin }, { y, tip, name }) {
  const byBeam = [...outline].sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
  const [aftTip, foreTip] = byBeam.slice(2).sort((a, b) => a[0] - b[0]);
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6;
  const past = cutPastTip(outline, edge.outline);
  const inner = edge.outline.filter(
    (p) => !same(p, aftTip) && !same(p, foreTip) && !(past && same(p, past))
  );
  if (inner.length !== 2)
    throw new Error(`${name}: a tip stone's plan has four corners, two of them the wing's tips`);
  const [aftIn, foreIn] = [...inner].sort((a, b) => a[0] - b[0]);
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const reach = Math.hypot(aftIn[0] - foreIn[0], aftIn[1] - foreIn[1]);
  let last = 0;
  const stations = end.map(({ share, over, under, from, to }, k) => {
    const corner = k === 0 || k === end.length - 1;
    // The outer wall stands on the tip, where the wing ends: its section there.
    const out = mix(foreTip, aftTip, share);
    const outUp = corner ? tip.low : Math.max(tip.low, over + tip.cover);
    const outDown = corner ? tip.low : Math.max(tip.low, under + tip.cover);
    // The inner wall stands inboard, and a swept wing's lines cross it further
    // forward than they meet the tip. Its stations are those crossings, a line
    // that passes ahead of the wall taking the wall's fore corner, and each
    // stands `cover` clear of the skin the wing has there, which is higher.
    const cross = corner ? null : cutMeet(from, to, foreIn, aftIn);
    const where = cross
      ? ((cross[0] - foreIn[0]) * (aftIn[0] - foreIn[0]) +
          (cross[1] - foreIn[1]) * (aftIn[1] - foreIn[1])) /
        reach ** 2
      : share;
    last = k === 0 ? 0 : k === end.length - 1 ? 1 : Math.min(1, Math.max(last, where));
    const into = mix(foreIn, aftIn, last);
    const there = skin(into[0], into[1]);
    const inUp = Math.max(tip.low, there.over + tip.cover);
    const inDown = Math.max(tip.low, there.under + tip.cover);
    const mid = mix(out, into, 0.5);
    const at = ([x, z], h) => [x, y + h, z];
    return {
      up: Math.max(outUp, inUp),
      down: Math.max(outDown, inDown),
      outTop: at(out, outUp),
      outLow: at(out, -outDown),
      inTop: at(into, inUp),
      inLow: at(into, -inDown),
      crestTop: at(mid, Math.max(outUp, inUp) + tip.crest),
      crestLow: at(mid, -Math.max(outDown, inDown) - tip.crest),
    };
  });
  if (past) {
    // The spur: the outer wall runs on to the plan's own corner at `low`, and
    // the inner wall has ended, so the stone closes to that wall's aft corner.
    const from = stations.at(-1);
    const mid = mix(past, aftIn, 0.5);
    stations.push({
      up: tip.low,
      down: tip.low,
      outTop: [past[0], y + tip.low, past[1]],
      outLow: [past[0], y - tip.low, past[1]],
      inTop: from.inTop,
      inLow: from.inLow,
      crestTop: [mid[0], from.crestTop[1], mid[1]],
      crestLow: [mid[0], from.crestLow[1], mid[1]],
    });
  }
  const wall = Math.max(...stations.map((s) => s.up + s.down));
  if (edge.t !== undefined && wall > edge.t)
    throw new Error(
      `${name}: its walls stand ${wall.toFixed(2)} m at the wing's ridge, over the ${edge.t} m ` +
        `its \`t\` allows, and the stone is ${(wall + 2 * tip.crest).toFixed(2)} m through its crest — ` +
        "thicken the edge's `t` or lessen the wing's `rise`"
    );
  const loop = ['outLow', 'outTop', 'crestTop', 'inTop', 'inLow', 'crestLow'];
  const tris = [];
  for (let k = 0; k < stations.length - 1; k++)
    loop.forEach((key, i) => {
      const next = loop[(i + 1) % loop.length];
      const [a, b] = [stations[k], stations[k + 1]];
      tris.push(...cutQuad(a[key], b[key], b[next], a[next]));
    });
  for (const k of [0, stations.length - 1])
    tris.push(...cutFan(loop.map((key) => stations[k][key])));
  return tris;
}

/**
 * The ground wings: what `wings` draws when it is asked for `ground`, from
 * the same outline, `y`, `edge` and `canard` it has always taken.
 *
 * The wing is `cutWing`. Where an `edge` plan lies along its tip the wing
 * stops 5 cm short of it, as the plate did (`rebate`), and the edge is a long
 * stone in place of a strip (`cutTipStone`): the plan it was given, cut as a
 * lens about the wing's own section. Where the plan has a side on the leading
 * edge, for all of it or a part, the edge is a sheath over the wing's grind
 * (`cutSheath`, `CUT.lead`; a hull passes its own as `lead`), and the wing
 * runs whole inside it. A plan that does neither is refused.
 *
 * Port is starboard with z turned over, vertex for vertex. Starboard first,
 * wing then edge then canard, as `wings` has always written a side.
 */
function cutWings(root, { alloy, crystal, seam }, opts) {
  const { outline, y, edge = null, canard = null, name = 'wing' } = opts;
  const { edgeName = `${name}_edge` } = opts;
  const rule = { ...CUT.wing, ...(opts.ground === true ? {} : opts.ground) };
  const tip = { ...CUT.tip, ...opts.tip };
  if (!outline)
    throw new Error(
      `${name}: a ground wing is cut from an \`outline\` of four corners, and none was given — ` +
        'the wing drawn from `aft`, `fwd`, `inner` and `outer` is not built for the cut yet'
    );
  if (opts.seated)
    throw new Error(`${name}: a ground wing is not \`seated\` yet — build that first`);
  if (opts.lamp && !opts.lamp.seat?.mat)
    throw new Error(
      `${name}: a lamp on a ground wing lies on a seat, and its finish was not given — ` +
        'pass `lamp.seat.mat`'
    );
  // Where the edge's plan lies says what it is: along the whole tip a stone
  // the wing ends in, along the leading edge a sheath over the grind.
  const byBeam = [...outline].sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
  const tips = byBeam.slice(0, 2);
  const [foreTip, foreRoot] = [tips, byBeam.slice(2)].map(
    (pair) => [...pair].sort((p, q) => q[0] - p[0])[0]
  );
  const onLead = ([x, z]) => {
    const span = Math.hypot(foreTip[0] - foreRoot[0], foreTip[1] - foreRoot[1]);
    const away =
      Math.abs(
        (x - foreRoot[0]) * (foreTip[1] - foreRoot[1]) -
          (z - foreRoot[1]) * (foreTip[0] - foreRoot[0])
      ) / span;
    return away < 1e-6;
  };
  const meets = (corner) =>
    edge.outline.some((p) => Math.hypot(p[0] - corner[0], p[1] - corner[1]) < 1e-6);
  const kind = !edge
    ? null
    : tips.every(meets) || cutPastTip(outline, edge.outline)
      ? 'tip'
      : edge.outline.filter(onLead).length >= 2
        ? 'lead'
        : null;
  if (edge && !kind)
    throw new Error(
      `${edgeName}: its plan runs neither the whole tip, corner to corner, nor along the leading ` +
        'edge — a strip that runs past the fore tip, or along the trailing edge, is not built ' +
        'for a ground wing yet'
    );
  const cutIt = (root) =>
    cutWing(kind === 'tip' ? rebate(outline, edge.outline) : outline, {
      y,
      rule,
      name,
      root,
      step: kind === 'lead' ? REBATE_M : 0,
    });
  // Handed the back (`on`), the root is carried in toward the keel until the
  // hull covers its whole end: a ground flank falls away where a pressed one
  // stood, and a root left on the old flank shows its closed end over the skin.
  // `root` is a hull's own, a z: a root the skin covers by millimetres still shows its pale
  // edge through it (the Reciter, #2273), and is carried further in than the cover asks.
  let blade = cutIt(opts.root ?? null);
  if (opts.on) {
    const hidden = ({ rootEnd }) => {
      const along = (ring, skin, sgn) => {
        for (let i = 0; i < ring.length - 1; i++)
          for (let k = 0; k <= 8; k++) {
            const at = ring[i].map((v, j) => v + ((ring[i + 1][j] - v) * k) / 8);
            const cover = skin(at[0], at[2]);
            if (cover === null || sgn * (cover - at[1]) < -1e-6) return at;
          }
        return null;
      };
      return along(rootEnd.over, opts.on.height, 1) ?? along(rootEnd.under, opts.on.belly, -1);
    };
    let shows = hidden(blade);
    const start = opts.root ?? Math.min(...byBeam.slice(2).map(([, z]) => Math.abs(z)));
    for (let z = start; shows && z > 0.05; z -= 0.05) {
      blade = cutIt(z - 0.05);
      shows = hidden(blade) && { at: hidden(blade), z: z - 0.05 };
    }
    if (shows)
      throw new Error(
        `${name}: no root out to the keel is covered — at z ${shows.z.toFixed(2)} its end still ` +
          `shows at ${cutAt(shows.at)}; lessen the wing's \`rise\` or lower its \`y\``
      );
  }
  // A strip along the leading edge goes inboard with the root, if it ran to
  // the root as drawn. One that starts part-way out stays where it starts:
  // the Offertory's comes out from under its deck's corner (#2274).
  const inboard = (plan) => {
    const rootZ = blade.plan[0][1];
    const drawnRoot = Math.min(...outline.map(([, z]) => Math.abs(z)));
    const [a, b] = [...plan].sort((p, q) => Math.abs(p[1]) - Math.abs(q[1]));
    if (Math.abs(a[1]) > drawnRoot + 1e-6) return plan;
    return plan.map((p) => {
      if (p !== a && p !== b) return p;
      const mate = plan.find((q) => q !== a && q !== b && onLead(q) === onLead(p));
      if (!mate || Math.abs(p[1]) <= rootZ) return p;
      const t = (rootZ - p[1]) / (mate[1] - p[1]);
      return [p[0] + t * (mate[0] - p[0]), rootZ];
    });
  };
  const stone =
    kind === 'tip'
      ? cutTipStone(edge, outline, blade, { y, tip, name: edgeName })
      : kind === 'lead'
        ? cutSheath(blade, opts.on ? inboard(edge.outline) : edge.outline, {
            ...CUT.lead,
            ...opts.lead,
          })
        : null;
  const fore = canard ? cutWing(canard.outline, { y: canard.y, rule, name: 'canard' }) : null;
  const side = (sgn, tris) => tris.map((tri) => tri.map(([x, h, z]) => [x, h, sgn * z]));
  // A lamp beds in its seat as far as it bedded in the plate, whose top was half a `t` over `y`.
  const sunk = opts.lamp ? y + (opts.t ?? 0.9) / 2 - (opts.lamp.y - opts.lamp.size[1] / 2) : 0;
  const pad = opts.lamp
    ? cutLampSeat(
        (x, z) => cutHeight(blade.faces.over.flatMap(cutFan), x, z),
        { ...opts.lamp, seat: { bed: sunk, ...opts.lamp.seat } },
        name
      )
    : null;
  bothSides((tag, sgn) => {
    cutSolid(root, `${name}_${tag}`, alloy, side(sgn, blade.tris));
    if (stone) cutSolid(root, `${edgeName}_${tag}`, edge.mat ?? crystal, side(sgn, stone));
    if (pad) {
      const { size, x, y: at, z, seat } = opts.lamp;
      cutSolid(root, `${name}_seat_${tag}`, seat.mat, side(sgn, pad));
      add(root, `${name}_lamp_${tag}`, box(...size), seam, [x, at, sgn * z]);
    }
    if (fore) cutSolid(root, `canard_${tag}`, alloy, side(sgn, fore.tris));
  });
  return { blade };
}

/**
 * A fin or a keel as a thin raked blade: `foot` its two stations on the hull,
 * `[aft, fore]`, `root` the height it is rooted at and `tip` the height of
 * its far end, above the root for a fin and below it for a keel. The trailing
 * edge leans aft by `rake` a metre of height and the tip's chord is `tip` of
 * the foot's, so the leading edge is the raked one. A ridge `t` thick at the
 * root runs up each side, `ridge` of the chord back, and both edges are
 * knives.
 *
 * The two edges and the ridge meet at one point past the tip and the blade
 * thins toward it, so each of its four faces is flat and its creases turn by
 * one angle from root to tip (`cutWing` is the same construction lying down).
 */
function cutFin(root, name, mat, { foot: [aft, fore], root: low, tip: high, t, rule }) {
  const tall = high - low;
  const chord = fore - aft;
  const tipAft = aft - rule.rake * Math.abs(tall);
  const left = rule.tip;
  const at = (share, end) => {
    const from = fore - share * chord;
    return end === 0 ? [from, low] : [tipAft + (1 - share) * left * chord, high];
  };
  const edge = (share, end, z = 0) => [...at(share, end), z];
  const half = (end) => (end === 0 ? t / 2 : (t / 2) * left);
  const flank = (sgn) => [
    ...cutQuad(
      edge(0, 0),
      edge(0, 1),
      edge(rule.ridge, 1, sgn * half(1)),
      edge(rule.ridge, 0, sgn * half(0))
    ),
    ...cutQuad(
      edge(rule.ridge, 0, sgn * half(0)),
      edge(rule.ridge, 1, sgn * half(1)),
      edge(1, 1),
      edge(1, 0)
    ),
  ];
  const cap = (end) =>
    cutFan([
      edge(0, end),
      edge(rule.ridge, end, half(end)),
      edge(1, end),
      edge(rule.ridge, end, -half(end)),
    ]);
  return cutSolid(root, name, mat, [...flank(1), ...flank(-1), ...cap(0), ...cap(1)]);
}

/**
 * The fin and the keel of a ground hull: what `finAndKeel` draws when it is
 * handed the back (`on`), from the boxes it has always taken — `x`, `y`,
 * `length` and `height` — which give each blade its two stations and its far
 * end. The other end is not the box's: the fin is rooted `sink` under the
 * lowest of the back beneath its foot and the keel `sink` over the highest of
 * the belly, so neither can stand off the hull, as a boxed keel placed by its
 * own number could and did.
 */
function cutFinAndKeel(root, alloy, { fin, keel = null, t, on: back, cut: own = {} }) {
  const finRule = { ...CUT.fin, sink: CUT.sink, ...own };
  const keelRule = { ...finRule, ...CUT.keel, ...own.keel };
  const stand = (name, box, skin, sgn) => {
    const rule = sgn > 0 ? finRule : keelRule;
    const foot = [box.x - box.length / 2, box.x + box.length / 2];
    const ridge = foot[1] - rule.ridge * box.length;
    const under = [
      skin(foot[0], 0),
      skin(foot[1], 0),
      skin(ridge, t / 2),
      ...back.knots.filter((k) => k > foot[0] && k < foot[1]).map((k) => skin(k, 0)),
    ];
    if (under.some((h) => h === null))
      throw new Error(`${name}: its foot from x ${foot[0]} to ${foot[1]} runs off the hull`);
    const rootY = sgn > 0 ? Math.min(...under) - rule.sink : Math.max(...under) + rule.sink;
    const tip = box.y + (sgn * box.height) / 2;
    const least = rule.least * box.length;
    if (sgn * (tip - rootY) < least)
      throw new Error(
        `${name}: its far end at y ${tip} stands ${(sgn * (tip - rootY)).toFixed(2)} m from the ` +
          `hull at ${rootY.toFixed(2)}, under ${least.toFixed(2)} m, ${rule.least} of its chord — ` +
          'move the far end out or shorten the foot'
      );
    cutFin(root, name, alloy, { foot, root: rootY, tip, t, rule });
  };
  stand('dorsal_fin', fin, back.height, 1);
  if (keel) stand('keel', keel, back.belly, -1);
}

/**
 * The cut's metres for a hull of another size (#2273). `CUT`'s were picked on
 * the Clarion's 90 m, and on a craft of 22 m a setting 0.4 m out round its
 * stone is wider than the stone. So each is taken at the hull's share of that
 * length, and none is shrunk below `floor`: a stand-off thinner than 3 cm is
 * two finishes in one plane to a camera 250 m off, whatever the hull's size
 * (`REBATE_M`, #2251). Shares and angles are not metres and are not here.
 *
 * Returns what each builder takes, by the option it takes it in: `sink` for
 * `finAndKeel`'s `cut`, `spine` for `spine`'s `cut`, `stone` for its `stone`,
 * and `tip` and `lead` for `wings`.
 */
export function cutScaled(lengthM, { of = 90, floor = REBATE_M } = {}) {
  const m = (v) => Math.min(v, Math.max(floor, (v * lengthM) / of));
  const pick = (from, names) => Object.fromEntries(names.map((k) => [k, m(from[k])]));
  const sink = m(CUT.sink);
  return {
    sink,
    spine: { ...pick(CUT.spine, ['proud', 'neck']), sink },
    stone: pick(CUT.stone, ['margin', 'seat', 'lean', 'least', 'lift', 'bed', 'step']),
    tip: pick(CUT.tip, ['low', 'cover', 'crest']),
    lead: pick(CUT.lead, ['proud', 'edge']),
  };
}

/**
 * The Herald's tines, ground (#2273): what `forkedBow` draws when it is asked
 * for `ground`, from the corners it has always taken. A tine has no root
 * along the keel, so it is no `cutWing`. Its plan is four corners: `tip`,
 * `shoulder`, `heel`, and a foot where the inner edge, carried aft through
 * `throat`, comes to the heel's station inside the body. `inner` and `t` are
 * the plate's and are not read.
 *
 * The tine is a hipped roof on that plan. One face rises from each of its
 * three edges, the inner, the outer and the barb's, all at one slope, and
 * the tine is the lowest of the three at every place. So each edge is a
 * knife, each face is flat, and each crease turns by one angle its whole
 * length. The slope is the one at which the ridge between the inner and the
 * outer face turns `bevel` degrees, the turn of a ground wing's bevel
 * (`CUT.wing`). The underside is the same roof at `under` of the height. The
 * end at the heel's station is closed, and lies inside the body.
 *
 * The edges lie at `ground.y`, 0 unless a hull says: the level of a ground
 * blade's chine, so the body's knife edge runs on as the tine's. The
 * `emitter` keeps the `y` it had, since it is a lamp.
 *
 * The `edge` and the `seam` are sheaths over the grind on the plans they had
 * (`cutSheath`, `CUT.lead`; a hull passes its own as `lead`).
 */
function cutTines(root, { alloy, crystal, unlit, node }, opts) {
  const { tip, shoulder, heel, throat, edge, seam, emitter, y = 0 } = opts;
  const rule = { ...CUT.wing, y: 0, ...(opts.ground === true ? {} : opts.ground) };
  const run = (tip[1] - throat[1]) / (tip[0] - throat[0]);
  const foot = [heel[0], throat[1] - run * (throat[0] - heel[0])];
  if (foot[1] <= 0 || foot[1] >= heel[1])
    throw new Error(
      `tine: the inner edge comes to the heel's station at z ${foot[1].toFixed(2)}, off the ` +
        `root from the keel to the heel at ${heel[1]} — move the heel aft or the throat out`
    );
  const corners = [foot, tip, shoulder, heel];
  const mid = [0, 1].map((k) => corners.reduce((sum, p) => sum + p[k], 0) / 4);
  /** An edge as its inward normal and its distance from the origin along it. */
  const side = (a, b) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    if ((mid[0] - a[0]) * n[0] + (mid[1] - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
    return { n, c: a[0] * n[0] + a[1] * n[1] };
  };
  const [inner, outer, barb] = [side(foot, tip), side(shoulder, tip), side(heel, shoulder)];
  const off = (s, p) => p[0] * s.n[0] + p[1] * s.n[1] - s.c;
  // Where all three faces meet, and where the inner and the barb's meet on the root.
  const meet = (a, b, c, d) => {
    const [p, q] = [
      [a.n[0] - b.n[0], a.n[1] - b.n[1], a.c - b.c],
      [c.n[0] - d.n[0], c.n[1] - d.n[1], c.c - d.c],
    ];
    const det = p[0] * q[1] - p[1] * q[0];
    return [(p[2] * q[1] - p[1] * q[2]) / det, (p[0] * q[2] - p[2] * q[0]) / det];
  };
  const peak = meet(inner, outer, outer, barb);
  const station = { n: [1, 0], c: heel[0] };
  const hip = meet(inner, barb, station, { n: [0, 0], c: 0 });
  if (off(inner, peak) <= 0 || hip[1] <= foot[1] || hip[1] >= heel[1] || peak[0] <= heel[0])
    throw new Error(
      'tine: its three faces do not meet over its plan — the barb is too shallow for a hipped ' +
        'tine; move the shoulder out or the heel forward'
    );
  // The slope at which the ridge turns `bevel` degrees.
  const turn = (t) => {
    const [a, b] = [inner, outer].map(({ n }) => [-t * n[0], 1, -t * n[1]]);
    return Math.acos(cutDot(a, b) / Math.hypot(...a) / Math.hypot(...b));
  };
  let [low, high] = [0, 2];
  for (let i = 0; i < 60; i++) {
    const t = (low + high) / 2;
    if (turn(t) < (rule.bevel * Math.PI) / 180) low = t;
    else high = t;
  }
  const rise = (p) => low * Math.min(off(inner, p), off(outer, p), off(barb, p));
  const over = (p) => [p[0], rule.y + Math.max(0, rise(p)), p[1]];
  const under = (p) => [p[0], rule.y - rule.under * Math.max(0, rise(p)), p[1]];
  const faces = (at) => [
    [foot, tip, peak, hip].map(at),
    [tip, shoulder, peak].map(at),
    [shoulder, heel, hip, peak].map(at),
  ];
  const skin = { over: faces(over), under: faces(under) };
  const edgePlan = strip(tip, shoulder, edge.width, mid, { inset: [edge.short, 0] });
  const seamPlan = strip(throat, tip, seam.width, mid, {
    cut: [0, seam.short],
    inset: [0, seam.short],
  });
  // The tine drawn under its two sheaths stops 5 cm short of each edge a
  // sheath lies on (`cutSheath`): the whole outer edge, and the inner one as
  // far forward as the seam runs. Where a stepped line crosses a ridge the
  // plan takes a corner, so each side of the plan lies in one face.
  const pushed = (s) => ({ n: s.n, c: s.c + REBATE_M });
  const [innerIn, outerIn] = [pushed(inner), pushed(outer)];
  const across = (p) => ({ n: [1, 0], c: p[0] });
  const none = { n: [0, 0], c: 0 };
  const cross = (a, b) => meet(a, none, b, none);
  // The step ends 5 cm ahead of the seam's own end wall, clear of its plane.
  const ahead = Math.hypot(tip[0] - throat[0], tip[1] - throat[1]);
  const seamEnd = [0, 1].map((k) => seamPlan[1][k] + ((tip[k] - throat[k]) * REBATE_M) / ahead);
  const spoke = { n: [-inner.n[1], inner.n[0]], c: 0 };
  spoke.c = seamEnd[0] * spoke.n[0] + seamEnd[1] * spoke.n[1];
  const plan = [
    cross(innerIn, across(heel)),
    cross(innerIn, spoke),
    seamEnd,
    cross(outerIn, inner),
    meet(inner, outer, outerIn, none),
    meet(outer, barb, outerIn, none),
    cross(outerIn, barb),
    heel,
    hip,
  ];
  // Each face's part of that plan, by the corners that lie in it.
  const [f, n1, n2, t, q, q2, sh] = plan;
  const cut = (at) => [
    // Fanned from the one corner that turns inward, which sees the rest.
    [n1, n2, t, q, peak, hip, f].map(at),
    [q, q2, peak].map(at),
    [q2, sh, heel, hip, peak].map(at),
  ];
  const tris = [
    ...[...cut(over), ...cut(under)].flatMap(cutFan),
    ...plan.flatMap((p, i) => {
      const next = plan[(i + 1) % plan.length];
      return cutQuad(over(p), over(next), under(next), under(p));
    }),
  ];
  const lead = { ...CUT.lead, ...opts.lead };
  const sheath = (plan, a, b, c, d) =>
    cutSheath({ plan: [a, b, c, d], lead: [a, b], faces: skin, y: rule.y }, plan, lead);
  // A sheath stops 5 cm short of a wing's closed tip. A tine's tip is a point
  // and the bow, so the crystal's plan is handed over 5 cm long and ends on it.
  const reach = Math.hypot(tip[0] - shoulder[0], tip[1] - shoulder[1]);
  const past = [0, 1].map((k) => tip[k] + ((tip[k] - shoulder[k]) * REBATE_M) / reach);
  const edgeTris = sheath(edgePlan, shoulder, past, foot, heel);
  const seamTris = sheath(seamPlan, foot, tip, shoulder, heel);
  const turned = (sgn, list) => list.map((tri) => tri.map(([x, h, z]) => [x, h, sgn * z]));
  bothSides((tag, sgn) => {
    cutSolid(root, `tine_${tag}`, alloy, turned(sgn, tris));
    cutSolid(root, `tine_edge_${tag}`, crystal, turned(sgn, edgeTris));
    cutSolid(root, `tine_seam_${tag}`, unlit, turned(sgn, seamTris));
  });
  point(root, 'emitter_crystal', node, { y, ...emitter });
  return { peak: over(peak), hip: over(hip), foot, slope: (Math.atan(low) * 180) / Math.PI };
}

/**
 * A flat transom on a ground blade (#2273): what `transom` draws when it is
 * handed the back (`on`). A box behind a ridged section stands its corners a
 * metre over the chine. This is the body's own end section as a frame: crown,
 * shoulders, chines and keel line, each `halfBeam` over the body's half-beam
 * times as far from the axis, `t` thick, with a flat after face at `x`. Its
 * plan is the box's own, `halfBeam` either side, and `halfHeight` is not
 * read: the section says how tall it is.
 */
function cutTransom(root, mat, { x, t, halfBeam, on }) {
  const at = on.from + 1e-6;
  const grow = halfBeam / on.halfBeam(at);
  const out = on.shoulder * on.halfBeam(at);
  const ring = [
    [on.height(at, 0), 0],
    [on.height(at, out), out],
    [on.y, on.halfBeam(at)],
    [on.belly(at, 0), 0],
  ].map(([h, z]) => [on.y + (h - on.y) * grow, z * grow]);
  const face = (station) => ring.map(([h, z]) => [station, h, z]);
  const [aft, fore] = [face(x), face(x + t)];
  const half = [
    ...ring.slice(1).flatMap((_, i) => cutQuad(aft[i], aft[i + 1], fore[i + 1], fore[i])),
    ...cutFan(aft),
    ...cutFan(fore),
  ];
  return cutSolid(root, 'transom', mat, cutBothSides(half));
}

/**
 * The seat under a lamp on a ground hull, as triangles (#2273). A lamp keeps
 * the place it had on a plate, and a ground skin slopes away under it. So the
 * hull carries a block there: the lamp's plan and `seat.margin` round it, its
 * top the plane of the lamp's own underside raised by `seat.bed`, and its
 * foot `CUT.sink` under the lowest skin beneath it. The lamp beds `bed` in
 * it, as it bedded in the plate, and stands as far out. `lamp.pitch` tilts
 * the top with the lamp. `skin(x, z)` is the surface the seat stands on.
 *
 * The skin must lie under the seat's top: by 2 cm round the lamp, where a
 * skin level with the top would be two finishes in one plane, and at all
 * under the lamp itself, which hides it. A skin that does not is refused,
 * with what to change.
 */
function cutLampSeat(skin, lamp, name) {
  const { size, x, y, z = 0, pitch = 0, seat } = lamp;
  const { margin = 0.1, bed = 0 } = seat;
  const top = (at) => y + ((at - x) * Math.sin(pitch) - size[1] / 2) / Math.cos(pitch) + bed;
  const [fore, aft] = [x + size[0] / 2 + margin, x - size[0] / 2 - margin];
  const [out, into] = [z + size[2] / 2 + margin, z - size[2] / 2 - margin];
  const skins = [];
  for (let i = 0; i <= 16; i++)
    for (let k = 0; k <= 8; k++) {
      const at = [aft + ((fore - aft) * i) / 16, into + ((out - into) * k) / 8];
      const over = skin(...at);
      if (over === null)
        throw new Error(
          `${name}: the lamp's seat at x ${at[0].toFixed(1)}, z ${at[1].toFixed(1)} is off the ` +
            'skin under it — lessen `seat.margin`'
        );
      const under = Math.abs(at[0] - x) < size[0] / 2 && Math.abs(at[1] - z) < size[2] / 2;
      if (over > top(at[0]) - (under ? -1e-3 : 0.02))
        throw new Error(
          `${name}: the skin stands ${(over - top(at[0])).toFixed(2)} m over the top of the ` +
            `lamp's seat at x ${at[0].toFixed(1)}, z ${at[1].toFixed(1)} — lower the skin there ` +
            "(a wing's `rise`, a back's `slope`) or raise `seat.bed`"
        );
      skins.push(over);
    }
  const foot = Math.min(...skins) - CUT.sink;
  const ring = (h) => [
    [aft, h(aft), into],
    [fore, h(fore), into],
    [fore, h(fore), out],
    [aft, h(aft), out],
  ];
  const [low, up] = [ring(() => foot), ring(top)];
  return [
    ...cutFan(low),
    ...cutFan(up),
    ...low.flatMap((_, i) => cutQuad(low[i], low[(i + 1) % 4], up[(i + 1) % 4], up[i])),
  ];
}

/**
 * A seat under a lamp that lies on a ground blade's back (#2273): `on` the
 * back, `lamp` the lamp's `size`, `x`, `y` and `pitch` as it is drawn, with
 * `seat.margin` and `seat.bed` (`cutLampSeat`). For a lamp the spine's
 * channel cannot reach under: a channel stands `proud` of the crown, and a
 * lamp that lay on a plate's top lies on the crown itself.
 */
export function lampSeat(root, name, mat, { on, lamp }) {
  return cutSolid(root, name, mat, cutLampSeat(on.height, { seat: {}, ...lamp }, name));
}

/**
 * Seams across a ground wing (#2273): what `ceramicSeams` laid on a plate,
 * for a wing that is no plate. Each of `pairs` is `[tag, a, b]`, the
 * starboard seam's two ends `[x, z]`, drawn as `<name>_<tag>_s` and its
 * mirror `_p`. A seam is a band `w` wide round the wing's own section
 * between its ends, `proud` of the skin above and below (`cutSheath`), so it
 * follows the bevel, the ridge and the fall, where a box laid on one face
 * would stand off the next. `on` is what `wings` returned.
 */
export function wingSeams(root, mat, { on, name = 'wing_seam', w = 0.4, proud, pairs = [] }) {
  const off = proud ?? CUT.lead.proud;
  for (const [tag, a, b] of pairs) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = [(-(b[1] - a[1]) * w) / 2 / long, ((b[0] - a[0]) * w) / 2 / long];
    const plan = [
      [a[0] + n[0], a[1] + n[1]],
      [b[0] + n[0], b[1] + n[1]],
      [b[0] - n[0], b[1] - n[1]],
      [a[0] - n[0], a[1] - n[1]],
    ];
    const tris = cutSheath(on.blade, plan, { proud: off, edge: off });
    bothSides((tag2, sgn) =>
      cutSolid(
        root,
        `${name}_${tag}_${tag2}`,
        mat,
        tris.map((tri) => tri.map(([x, h, z]) => [x, h, sgn * z]))
      )
    );
  }
}

/**
 * Seams across a ground blade's back (#2273): what `panelSeams` stood on a
 * loft's flank as posts, for a hull whose flank is a facet. Each of `at` is
 * `[x, inner]`, drawn as `<name>_s<i>` and its mirror `_p<i>`: a band `w`
 * wide athwart the back at that station, from `inset` inside the chine in to
 * `inner` metres from the keel line. It lies `proud` of the skin, is bedded
 * `CUT.sink` under it, and folds over the shoulder as the back does, so it
 * reads as a joint in the cladding and never as a part stood on it. A band
 * whose inner end is outside the shoulder lies on the flank alone.
 *
 * The fold is found on each of the band's two sides, where the flank's line
 * and the upper facet's cross. A station on a join between two facets would
 * let the skin through the band between its corners, and is refused.
 */
export function backSeams(root, mat, opts) {
  const { on, at, w = 0.3, proud = 0.06, inset = 0.05, name = 'panel_seam' } = opts;
  at.forEach(([x, inner], i) => {
    const side = (station) => {
      const out = on.halfBeam(station) - inset;
      const h = (z) => on.height(station, z);
      // Each facet's line across the station and where the two cross, read again
      // beside the crossing: a facet is not quite one plane from end to end.
      const d = 0.05;
      const cross = (a, b) => {
        const [flank, upper] = [(h(b - d) - h(b)) / d, (h(a) - h(a + d)) / d];
        // Two readings of one facet differ by a hair, and cross nowhere that means anything.
        if (Math.abs(upper - flank) < 0.3) return NaN;
        return (h(a) + upper * a - h(b) - flank * b) / (upper - flank);
      };
      let fold = cross(inner, out);
      for (let k = 0; k < 4; k++)
        fold = cross(Math.max(inner, fold - 4 * d), Math.min(out, fold + 4 * d));
      // A band that ends outside the shoulder lies on the flank alone.
      const folds = fold > inner + 2 * d && fold < out - 2 * d;
      return (folds ? [inner, fold, out] : [inner, out]).map((z) => [station, h(z), z]);
    };
    const lines = [side(x - w / 2), side(x + w / 2)];
    if (lines[0].length !== lines[1].length)
      throw new Error(`${name} ${i}: the shoulder crosses its inner end at x ${x} — move that end`);
    const last = lines[0].length - 1;
    for (const t of [0.25, 0.5, 0.75])
      for (let k = 0; k < last; k++) {
        const mix = (j) =>
          [0, 1, 2].map((c) => lines[j][k][c] + (lines[j][k + 1][c] - lines[j][k][c]) * t);
        for (const p of [mix(0), mix(1), mix(0).map((v, c) => (v + mix(1)[c]) / 2)])
          if (Math.abs(on.height(p[0], p[2]) - p[1]) > proud - 0.02)
            throw new Error(
              `${name} ${i}: the skin leaves the band at ${cutAt(p)} — a join between two facets ` +
                'crosses it; move the station clear of the join'
            );
      }
    const lift = (line, by) => line.map(([px, py, pz]) => [px, py + by, pz]);
    const [top, low] = [lines.map((l) => lift(l, proud)), lines.map((l) => lift(l, -CUT.sink))];
    const half = [
      ...cutStrip2(top[0], top[1]),
      ...cutStrip2(low[0], low[1]),
      ...[0, 1].flatMap((j) => cutStrip2(top[j], low[j])),
      ...[0, last].flatMap((k) => cutQuad(top[0][k], top[1][k], low[1][k], low[0][k])),
    ];
    bothSides((tag, sgn) =>
      cutSolid(
        root,
        `${name}_${tag}${i}`,
        mat,
        half.map((tri) => tri.map(([px, py, pz]) => [px, py, sgn * pz]))
      )
    );
  });
}

/** Quads between two lines of as many points, corner to corner. */
const cutStrip2 = (a, b) => a.slice(1).flatMap((_, k) => cutQuad(a[k], a[k + 1], b[k + 1], b[k]));

/**
 * A level plate as a back (#2274): what `spine` takes as `on` for a channel
 * that lies on a deck and not on a blade. The Offertory's fore spine runs
 * along its flight deck between the cradles, and a pressed spar laid there
 * was an open lathe. `y` is the plate's top, `from` and `to` its ends along
 * the keel line and `halfBeam` its least half-width between them. The skin
 * is level, so the channel's top is `proud` of the plate from side to side
 * and its foot `sink` in it.
 */
export function plateBack({ y, from, to, halfBeam }) {
  const height = (x, z) => (x < from || x > to || Math.abs(z) > halfBeam ? null : y);
  return {
    height,
    belly: height,
    crown: (x) => height(x, 0),
    halfBeam: () => halfBeam,
    knots: [from, to],
    from,
    to,
    y,
    shoulder: 1,
  };
}

/**
 * A pressed spar closed at both ends (#2274): `spar`'s own stations, press
 * and height, four facets with a flat on the crown, as one solid. It is for
 * a lamp that was drawn as a spar and has to keep its plan, its top and its
 * finish: the Offertory's fore inlay, which a later band lights. A stone
 * would redraw it, and the open lathe showed its inside at both ends.
 */
export function closedSpar(root, name, mat, { profile, y = 0, flat = [1, 1] }) {
  const line = [...profile].sort((a, b) => a[0] - b[0]);
  const ring = ([x, r]) => {
    const [h, w] = [r * flat[0] * Math.SQRT1_2, r * flat[1] * Math.SQRT1_2];
    return [
      [x, y + h, w],
      [x, y + h, -w],
      [x, y - h, -w],
      [x, y - h, w],
    ];
  };
  const rings = line.map(ring);
  const tris = [...cutFan(rings[0]), ...cutFan(rings.at(-1))];
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tris.push(...cutQuad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]));
    }
  return cutSolid(root, name, mat, tris);
}

/**
 * A segment cut as one great stone (#2274): a pressed spar's stations and
 * press, cut as a set stone is and at a hull's size. The Chorister's middle
 * segment is its long crystal, and three spars on one axis leave no back to
 * set a row of stones in. The plan is the spar's own, station for station and
 * mirrored about the keel, so the outline from above does not move.
 *
 * The girdle is an upright wall on that plan from `girdle[0]` to `girdle[1]`
 * over the axis. Over it one facet rises from each side of the plan to a top
 * at `crown`, which is the plan drawn in to `share` of its size. Under it the
 * same falls to a flat at the spar's own depth, the plan at `culet` of its
 * size, so the stone is no deeper than the spar was. The table is a slab of
 * its own in `table`, let into the top a `rebate` inside its rim and standing
 * a `step` over it, as a set stone's is (`cutSpine`).
 *
 * Every facet is flat and every crease turns by one angle its whole length,
 * so the stone is held as a set stone is: from the girdle up, every crease
 * turns far enough to draw its line (`cutStack`).
 *
 * Returns a back, for what beds in the stone: `height(x, z)` over the crown
 * facets and the top, null off the plan; `crown(x)`; `knots`, between which
 * the keel line runs straight; `from` and `to`.
 */
export function greatStone(root, name, { crystal, table }, opts) {
  const { profile, flat = [1, 1], x: x0 = 0, girdle, crown: high } = opts;
  const { share = CUT.stone.table, culet = 0.35, step = CUT.stone.step, rebate = REBATE_M } = opts;
  if (!table) throw new Error(`${name}: a stone's table wants its finish (ink.satinTable)`);
  const [under, over] = girdle;
  const line = [...profile].sort((a, b) => a[0] - b[0]);
  const side = line.map(([x, r]) => [x + x0, r * flat[1] * Math.SQRT1_2]);
  const depth = Math.max(...line.map(([, r]) => r)) * flat[0] * Math.SQRT1_2;
  if (!(under < over && over < high && -depth < under))
    throw new Error(
      `${name}: the girdle from ${under} to ${over} must lie between the spar's depth at ` +
        `${(-depth).toFixed(2)} and the crown at ${high}`
    );
  const plan = [...side, ...[...side].reverse().map(([x, z]) => [x, -z])];
  const face = cutShrink(plan, share);
  const rings = [
    { plan: cutShrink(plan, culet), y: -depth },
    { plan, y: under },
    { plan, y: over },
    { plan: face, y: high },
  ];
  // Under the girdle only a camera under the hull looks, and no crease there owes a line.
  cutStack(root, name, crystal, rings, { taper: ([, y]) => y < under - 1e-6 });
  const wide = Math.max(...face.map(([, z]) => z));
  if (wide < 4 * rebate)
    throw new Error(`${name}: its top is ${(2 * wide).toFixed(2)} m wide, too narrow for a table`);
  const slab = cutShrink(face, 1 - rebate / wide);
  cutStack(root, `${name}_table`, table, [
    { plan: slab, y: high - rebate },
    { plan: slab, y: high + step },
  ]);
  const lift = (ring, y) => ring.map(([x, z]) => [x, y, z]);
  const [low, top] = [lift(plan, over), lift(face, high)];
  const sheet = [
    ...cutFan(top),
    ...low.flatMap((_, i) => {
      const j = (i + 1) % low.length;
      return cutQuad(low[i], low[j], top[j], top[i]);
    }),
  ];
  const height = (x, z) => cutHeight(sheet, x, z);
  const ends = [side[0][0], side.at(-1)[0]];
  const mid = (ends[0] + ends[1]) / 2;
  return {
    height,
    crown: (x) => height(x, 0),
    halfBeam: (x) => cutRead(side, x),
    knots: [ends[0], ...ends.map((x) => mid + (x - mid) * share), ends[1]].sort((a, b) => a - b),
    from: ends[0],
    to: ends[1],
    y: over,
  };
}

/**
 * A crystal point as a back (#2274): the skin of `point`'s pyramid, laid tip
 * forward, for a rail that beds in one. `x`, `y`, `r` and `length` are the
 * point's own. Its section stands on its corners, so the top is a ridge on
 * the keel line that falls a metre for each metre abeam.
 */
export function pointBack({ x, y = 0, r, length }) {
  const [base, tip] = [x - length / 2, x + length / 2];
  const height = (at, z) => {
    if (at < base || at > tip) return null;
    const h = (r * (tip - at)) / length - Math.abs(z);
    return h < 0 ? null : y + h;
  };
  return {
    height,
    crown: (at) => height(at, 0),
    halfBeam: (at) => (at < base || at > tip ? 0 : (r * (tip - at)) / length),
    knots: [base, tip],
    from: base,
    to: tip,
    y,
  };
}

/**
 * A spine as a level rail over more bodies than one (#2274): the Chorister's
 * is a spar over three segments and two points, and a channel lies on one
 * back (`cutSpine`). `on` is the backs it crosses, and the skin under it is
 * the highest of them at each place.
 *
 * `stations` are `[x, top, halfTop, halfFoot]`: the top's height over the
 * root's y = 0, level from side to side, half its width, and half the foot's
 * where the wall leans (the top's if left out). The top is given and not read
 * off a crown, because what lies on it is a lamp whose place is given, and the
 * hull comes up to it. The foot is one level under each station, `sink` under
 * the lowest skin beneath it, so the rail is bedded wherever a body is under
 * it and is a web where two bodies part. Where the rail is wider than the hull
 * the foot is taken from what skin there is.
 *
 * Either end may die into a body: the skin may stand over the top on the
 * first and the last run. Anywhere else a skin that comes within 2 cm of the
 * top is refused, and so is a foot that comes out of the skin between two
 * stations, each with what to change.
 *
 * Returns a back, for what stands on the rail: `height(x, z)` is its top, null
 * off it; `top(x)`; `knots`, its stations.
 */
export function spineRail(root, name, mat, { on, stations, sink = CUT.sink }) {
  const backs = [on].flat();
  const skin = (x, z) =>
    backs.reduce((best, back) => {
      const h = back.height(x, z);
      return h !== null && (best === null || h > best) ? h : best;
    }, null);
  /** The skin across a width at a station, wherever there is any. */
  const across = (x, half) =>
    [0, 0.25, 0.5, 0.75, 1].map((k) => skin(x, half * k)).filter((h) => h !== null);
  const run = [...stations]
    .sort((a, b) => a[0] - b[0])
    .map(([x, top, half, foot = half]) => {
      // A body that starts or stops at a station is read a hand either side of it.
      const under = [-0.05, 0, 0.05].flatMap((d) => across(x + d, foot));
      if (under.length === 0)
        throw new Error(`${name}: station ${x} has no hull under it — end the rail on a body`);
      return { x, top, half, foot, low: Math.min(...under, top) - sink };
    });
  const last = run.length - 1;
  const over = (x, top, half, where) => {
    const high = Math.max(-Infinity, ...across(x, half));
    if (high > top - 0.02)
      throw new Error(
        `${name}: ${where} the hull stands ${(high - top).toFixed(2)} m over the rail's top — ` +
          'raise the top there, or end the rail in that body'
      );
  };
  run.forEach((s, i) => {
    if (i > 0 && i < last) over(s.x, s.top, s.half, `at x ${s.x}`);
  });
  for (let i = 0; i < last; i++)
    for (const t of [0.25, 0.5, 0.75]) {
      const mix = (k) => run[i][k] + (run[i + 1][k] - run[i][k]) * t;
      const between = `between x ${run[i].x} and ${run[i + 1].x}`;
      const under = across(mix('x'), mix('foot'));
      if (under.length > 0 && mix('low') > Math.min(...under) - 0.01)
        throw new Error(
          `${name}: ${between} the rail's foot comes out of the hull — add a station there ` +
            'or deepen `sink`'
        );
      if (i > 0 && i + 1 < last) over(mix('x'), mix('top'), mix('half'), between);
    }
  const lines = [
    run.map((s) => [s.x, s.top, 0]),
    run.map((s) => [s.x, s.top, s.half]),
    run.map((s) => [s.x, s.low, s.foot]),
    run.map((s) => [s.x, s.low, 0]),
  ];
  const half = [
    ...lines.slice(1).flatMap((line, i) => cutStrip2(lines[i], line)),
    ...[0, -1].flatMap((k) => cutFan(lines.map((line) => line.at(k)))),
  ];
  cutSolid(root, name, mat, cutBothSides(half));
  const read = (k) => {
    const table = run.map((s) => [s.x, s[k]]);
    return (x) => cutRead(table, x);
  };
  const [top, halfAt] = [read('top'), read('half')];
  const height = (x, z) =>
    x < run[0].x || x > run[last].x || Math.abs(z) > halfAt(x) + 1e-9 ? null : top(x);
  return {
    height,
    belly: () => null,
    top,
    crown: top,
    halfBeam: halfAt,
    knots: run.map((s) => s.x),
    from: run[0].x,
    to: run[last].x,
  };
}
