/**
 * The Spinner — the Commune's mine-layer, 55 m (docs/units.md, "The ordnance
 * hulls"; the Spinner block of docs/asset-prompts-3d.md Block 3, read with
 * the Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "A seed pod (SIG 8 idle: quieter running than a Light Scout idling; no
 * weapon). A spindle swollen at the waist by the four mine sacs it carries,
 * growth rings, leaf pectorals and tail flukes, a spinneret at the bow.
 * Nearly black: navigation marks only and a dorsal vein that barely shows."
 * — said the Commune's way: "in plan, one smooth body … a few large fins or
 * leaves trailing aft with open water between them and the body; no
 * bristled edge; symmetric as a fish is, paired fins at one station with
 * one of the pair the larger."
 *
 * Accent: the starboard pectoral, `pectoral_s` — the larger of the pair.
 *
 * Built rather than ported (#2028, off #2023). Until then this file was a
 * port of the approved export — a pod 15.0 m across with the four sacs
 * standing out of its flanks, two pectorals and two flukes as mirrored
 * swept plates and a dorsal blade — and the law's measure read no fin
 * standing clear of it and its nearest plan another navy's, the
 * Directorate's Abyssal Submersible. The block has not moved; every number
 * below is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them.
 * Metre-true at 55 m along +X, the hull axis at y = 0: the spinneret's
 * point is on the bow at +27.5 and the flukes' two points on the stern at
 * −27.5, 27.6 m across the pectorals' margins and 9.1 m from the keel to
 * the tallest sac's bud. 23 parts, 3,188 triangles, five materials:
 * `chitin_hull`, `growth_ridge`, `algae_membrane`, `bio_light` and
 * `bio_vein`.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over the back by a ray down onto the body; a
 * leaf's run and widths in plan, square to the line from its root to its
 * tip.
 *
 * WHAT IT IS, from the bow:
 *
 * - **A spinneret**: a ridge needle 14 m long and 1.6 m across its base,
 *   which is inside the nose at x = +13.5, drawn out 9 m ahead of the
 *   body to the bow (`nose`).
 * - **One body, the spindle**: a lathe through fourteen knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.7 of its beam in
 *   height, 41.5 m from its nose at +18.5 to its tail point at −23 and
 *   closed at both. It is swollen forward of amidships, 12.0 m across and
 *   8.4 m deep at x = +3, where the sacs ride, and drawn out aft of that
 *   to a tail 3.8 m across at x = −13: the swell is the block's waist.
 * - **Three growth rings** round it at x = +14.5, −6.5 and −15.5: ridges
 *   let 0.05 to 0.18 m inside the skin at the beam, so the outline from
 *   above is the body's own, and pressed less than the body so they stand
 *   0.27, 0.28 and 0.25 m over the back at the most and as much under the
 *   keel (`growthRings`): 0.14, 0.25 and 0.06 m until #2280, when in bone
 *   what came through the skin read as scratches.
 * - **The four mine sacs**, on the shoulders of the swell (`mineSacs`):
 *   membrane bladders of 2.4, 2.0, 2.1 and 2.5 m, two a side and no two
 *   opposite — at x = +0.5 and +6.5 to starboard, −1.5 and +4.5 to port —
 *   each sunk in the back with its crown 0.9 to 1.3 m over it and a ridge
 *   bud on the crown. Every vertex of every sac has the body under it:
 *   the widest reaches 5.2 m off the keel where the body is 5.9 m.
 * - **One pair of leaf pectorals at one station**, x = +11.5, on the
 *   swell's forward shoulder (`finPair`, `leafFin`): each a leaf on a
 *   narrow stalk, rooted half a metre under the axis with its root
 *   corners 0.27 m and more inside the flank, dipped 0.08 rad, trailing
 *   aft past the sacs. The starboard leaf runs 17.8 m from root to tip,
 *   5.2 m across its blade and 1.3 m across its stalk, to x = −2.5 and
 *   14.4 m off the keel; the port one is the same leaf at 0.9 of it —
 *   16.1 m, 4.7 m and 1.1 m, to x = −1.1 and 13.2 m off the keel. Each is
 *   a pale plate with a veined leaf let into its top face (#2280).
 * - **The tail flukes**, `tail_flukes`: one plate lying flat, rooted
 *   1.25 m across at x = −21.2 with its root corners 0.17 m inside the
 *   tail, forked to two flukes 11.0 m across at their points on the
 *   stern, the cleft between them in to x = −23.5 on the keel line
 *   (`tailFluke`).
 * - **Two marks and a vein**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs spinner` read the baked
 * map on 3 December 2026: mirror 0.91; no waist; no forked reach; one part
 * a side standing 4 m clear, 7.4 m to port and 8.8 m to starboard;
 * nearest plan the Commune's Corvette, its nearest kin, then the Blight
 * of its own navy's; the nearest of another navy's was the Order's
 * Cruiser until #2032 redrew that hull, and is the Order's Thurible,
 * which reads between the Corvette and the Blight since #2031 redrew it.
 * The same command reads the nearest plan live. What the measure asks of
 * the shape is in pelagia.mjs, over the
 * builders: a stalk under 1.65 m here (3 % of the length), and a fluke
 * rooted in the last 15 % of the length, where the measure counts no
 * waist. The measure reads a waist only over the middle 70 % of the
 * length and only as a notch between two bulges; this plan has one
 * bulge, the swell, and a tail that only narrows.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **Where the swell sits.** Forward of amidships, with the pectorals on
 *   its forward shoulder: a swell amidships with pectorals abeam of it
 *   read the Corvette barely over another navy's, and a swell further aft
 *   read nearest to the Order's Light Scout. Here its own navy leads the
 *   next clearly.
 * - **The sacs are on the back.** Standing out of the flanks they were
 *   four lumps in the outline; on the swell's shoulders they are inside
 *   it and the swell is what they swell. "The four mine sacs it carries"
 *   stays the hull's argument: four bladders, each its own size, none
 *   opposite another. `mineSacs` refuses a matched pair.
 * - **The sacs are smaller, and the payload is out of the plan.** They
 *   are 4.0 to 4.8 m across where the export's were 5.0 to 6.0 m, 0.46 of
 *   the volume by their boxes, because four of the export's size do not
 *   fit on a back 12 m across; and where the export's stood to 8.5 and
 *   8.7 m off the keel on a pod 7.5 m to the side, a metre of sac in the
 *   outline, these stop 0.7 m inside it. So from above the mine-layer's
 *   load is relief and value on the back, four bladders a step lighter
 *   than the chitin, each under a pale bud, and no part of the outline.
 *   What carries the kind in plan at the conn's floor of half a pixel a
 *   metre is the swell, 12 m across forward of amidships on a tail 3.8 m
 *   across, and the fork astern, 11 m across.
 * - **The spinneret is long**: a quarter of the length, 9 m of it ahead of
 *   the body. It is 1.6 m across, under the 3 % of the length at which the
 *   waist measure strips a part as it strips a stalk. Close in a player
 *   reads the hull by it; at the floor it is under a pixel across, a
 *   faint line ahead of the swell, and carries nothing.
 * - **"Tail flukes" is one forked plate**, since a drive is one muscle:
 *   two flukes in the outline and one part in the file.
 * - **Starboard the larger, by a ninth**, the smaller pectoral drawn inside
 *   the larger's mirror image (`finPair`).
 * - **Both ends of the dorsal vein are under the skin**, so no end of the
 *   tube shows: its last 0.6 m at either end dives under the back, and
 *   the six vertices at each end lie 0.14 m and more inside the body.
 * - **What went.** The dorsal blade, `dorsal_blade`: the vein alone is on
 *   the back now, between the sacs. The two flukes as separate parts,
 *   `fluke_p` and `fluke_s`.
 * - **What it cost, declared.** 21 parts as before, the two midribs and
 *   the one fluke in, the two flukes and the blade out, and 3,098
 *   triangles where there were 1,110 (23 and 3,188 now, a leaf in each
 *   pectoral and in each lobe of the fluke in the midribs' place). The
 *   three lamps keep their names and all moved, each given here as metres
 *   abaft the bow: `nav_bow` is on the back at 14.7 m (x = +12.8), abaft
 *   the forward ring, where it was at the spinneret's root at 8.0 m;
 *   `nav_dorsal` on the back abaft the swell at 38.5 m (x = −11) where it
 *   was on the blade at 37.6 m; `dorsal_vein` runs from 16.8 to 32.2 m
 *   where it ran from 17.0 to 29.5 m. The generated outline keeps its 20
 *   vertices. The file is true to the metre now, bow at +27.5, where the
 *   export's box sat 2.9 m forward of its origin. The baked map is 220 by
 *   111 px where it was 220 by 86, and the plan 412 m² where it was
 *   523 m². The model is 9.1 m from keel to top where it was 13.1 m, the
 *   blade having been its top, so the sprite's relief is spread over a
 *   shorter range (packages/frontend/src/game/bake.ts); the mean of the
 *   rim wash term, 0.55 (1 − h)³, is 0.058 where it was 0.043, the
 *   pectorals lying low. 0.41 of the plan is brighter than a linear
 *   luminance of 0.1 on the baked albedo since #2280, where it was 0.38
 *   and 0.25 before that: the rims and the midribs of the pectorals and
 *   the fluke, the sacs' buds, and the lips of the growth zones.
 *
 * THE LIGHT. SIG 8 is the glow table's first band, "nearly black,
 * navigation marks only": two buds of `bio_light`, 0.5 m of radius, each
 * seated on the back with its centre a quarter-metre over the skin
 * (`lightBuds` `on`), and the dorsal vein, a tube of `bio_vein` 0.17 m in
 * radius riding the crown between the sacs. The audit reads nav_bow
 * 0.50 m², nav_dorsal 0.44 m² and dorsal_vein 3.63 m² — 4.6 m² facing up
 * from three lit parts, and names none hidden or floating. The bake at
 * E(8) = 0.80 reads a raw E of 9.10 and applies ×0.089, 5.7 times the
 * ×1/64 floor.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `pectoral_p` is at
 * −z, and `mine_sac_2` and `mine_sac_3` are the port sacs.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 55;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const vein = pelagia.ink.bioVein();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_spinner';

/**
 * The spindle's knots, `[x, r]` stern first: swollen forward of amidships,
 * where the sacs ride, and drawn out to a point at both ends.
 */
const SQUASH = 0.7;
const NOSE = 18.5;
const PROFILE = pelagia.fairedProfile([
  [-23, 0],
  [-21.3, 0.8],
  [-18, 1.5],
  [-13, 1.9],
  [-9, 2.5],
  [-4, 4.5],
  [0, 5.6],
  [3, 6.0],
  [6, 5.6],
  [10, 4.4],
  [13, 3.1],
  [15.5, 1.9],
  [17.5, 0.9],
  [NOSE, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The back's height at `(x, z)`, on the body's facets as cut. */
const backAt = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// Three growth rings, let inside the skin at the beam so the outline stays
// the body's own, and pressed a little less than it so they stand proud of
// the back and of the keel.
const RING = { tube: 0.35, inset: 0.12 };
pelagia.growthRings(root, ridge, {
  stations: [14.5, -6.5, -15.5].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.12,
  stand: { least: 0.25, body: SQUASH, inset: RING.inset },
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.35 },
  cut,
});

// The four mine sacs, on the shoulders of the swell where the spindle is
// widest and able to carry them: no two alike, no two opposite, two a side
// but not a pair, and all inside the outline from above.
const sac = (x, z, r) => [x, backAt(x, z) - 0.45 * r, z, r];
pelagia.mineSacs(
  root,
  { skin: membrane, cap: ridge },
  {
    cut,
    pods: [sac(0.5, 2.9, 2.4), sac(6.5, 2.5, 2.0), sac(-1.5, -2.6, 2.1), sac(4.5, -2.9, 2.5)],
  }
);

// "Leaf pectorals": one pair of leaves at one station on the swell's
// forward shoulder, each on a narrow stalk and trailing aft, starboard the
// larger.
const FIN = { x: 11.5, y: -0.5, in: 0.9, t: 0.3, bevel: 0.12 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'pectoral',
    larger: 's',
    ratio: 0.9,
    root: [FIN.x, FIN.y, rAt(FIN.x) - FIN.in],
    tip: [-2.5, 14],
    width: 5.0,
    sweep: 0.2,
    stalk: { width: 1.2, length: 0.2 },
    t: FIN.t,
    bevel: FIN.bevel,
    dip: 0.08,
    cut,
  }
);

// "Tail flukes": one plate lying flat off the tail, forked to two flukes.
pelagia.tailFluke(
  root,
  { membrane, ridge },
  {
    name: 'tail_flukes',
    at: -21.3,
    tip: STERN,
    cleft: -23.5,
    span: 11,
    stock: 1.4,
    lead: 0.3,
    trail: -0.25,
    t: 0.3,
    bevel: 0.12,
  }
);

// "A spinneret at the bow": a ridge needle drawn out ahead of the spindle,
// its base inside the nose.
pelagia.nose(root, ridge, { name: 'spinneret', tip: BOW, r: 0.85, length: BOW - 13.5, cut });

// "Nearly black": two nav marks and a vein, and that is the whole light
// budget of a hull quieter at rest than a Light Scout.
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['nav_bow', 0.5, { at: [12.8, 2.4, 0], on: 'pod_body' }],
    ['nav_dorsal', 0.5, { at: [-11, 2.0, 0], on: 'pod_body' }],
  ],
});
// Its two end stations are under the skin, so neither end of the tube shows.
const VEIN_X = [10.6, 10, 8, 6, 4, 2, 0, -2, -4, -4.6];
pelagia.sweptVein(root, vein, {
  name: 'dorsal_vein',
  through: VEIN_X.map((x, i) => [x, backAt(x) + (i % (VEIN_X.length - 1) ? 0.05 : -0.3), 0]),
  steps: 12,
  r: 0.17,
  cut,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'spinner-pelagia.glb', { trim: pelagia.TRIM });
