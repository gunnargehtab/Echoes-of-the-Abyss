/**
 * The Sower — the Commune's terraformer, 90 m (docs/units.md, "The siege
 * hulls").
 *
 * "A leaf, the one hull in the roster wider at the bow than at the waist (SIG
 * 20 idle, 45 while seeding; no weapon; PR 2, grown for the water it plants).
 * A broad flat bloom-bed forward with radial ribs and pale seed pods, a
 * pressure bladder at the node, a narrow grown stem aft with a caudal fin. Dim
 * accent veins along the ribs and one lit bud at the node; the bloom flares
 * when it seeds."
 *
 * Accent: the starboard caudal lobe, `caudal_s` — the port lobe's outline grown larger, 5.6 m further off the keel.
 *
 * A leaf is the whole hull, so the parts read the way a leaf's do: a node
 * where the bed meets the stem, a midrib forward from it, three ribs a side
 * fanning off it, and a margin that is the widest thing on the hull. Every
 * part comes from `factions/pelagia.mjs`.
 *
 * Two things are the navy's rules made load-bearing here rather than decorative:
 *
 * - **Beam is body.** The 54 m of beam is the bed itself — one plate, its
 *   margin pale and the rest of its top one veined leaf (#2280), and no
 *   wing anywhere on the hull. It is also why the bed's margin is bevelled:
 *   a hard rim on the largest flat surface in the game reads as sheet
 *   metal, and this navy is grown.
 * - **Light is a vein.** Fifteen lit parts and every one of them is a strip on
 *   an upward face — seven rib veins, six margin lights, one on the stem, and
 *   the single bud at the node. Nothing on this hull points a lamp at anything.
 *
 * That last sentence is true since #645 and was not true of the approved
 * binary, which is the one thing below that is not the file's own. Its six
 * margin lights sat at y 1.8, 0.4 m tall, inside a bed whose top face is at
 * 2.5 — their tops half a metre under it, in the bevel's own band — and its
 * stem light at y 4.4 inside a keel standing from 3.5 to 6.5, 1.9 m of
 * chitin over it: seven lit parts buried solid, seen from no angle by
 * either renderer, and named on every build by the kit's light audit. The
 * two ports (#546, #639) carried that, as a port must. This is the Phase 6
 * pass it was deferred to: the margin lights ride the bed's top face and
 * the stem light the keel's top edge, each sunk the 0.05 m the rib veins
 * are sunk into their ribs, and nothing moves in plan — the pairs stand
 * 1.3, 5.5 and 2.3 m inside the face's edge, the approved model's own
 * stations, and the middle pair's 5.5 is kept as it is rather than moved
 * out to the margin its name claims, because that would be a second
 * decision this pass was not asked for. `diff.mjs` against `main`'s file
 * lists those seven and nothing else.
 *
 * THE ACCENT (#2028, off #2023). docs/factions.md "Silhouette law" asks a
 * Commune hull for one accent, "paired fins at one station with one of
 * the pair the larger", and this hull had none: its plan mirrored 1.00.
 * It is a leaf already, in every band the law reads, so the accent is all
 * that changed. `caudal_s` is the port lobe grown larger, a leaf where
 * that is a strap: it leaves the stem on the port lobe's own two edges,
 * and from there its trailing edge runs on to the stern and its leading
 * edge turns 13° outboard, the two closing on a round tip. By the corners
 * drawn it is 4.7 m across where it is fullest, 7 m off the keel, and
 * narrows from there to the tip, where the port lobe is 3.8 m across from
 * root to tip. It reaches 14.1 m off the keel where `caudal_p` reaches
 * 8.5 m, 5.6 m further, which is 2.8 px at the floor (0.5 px/m). The
 * stern, the length and the box are as they were, and the mirror reads
 * 0.98 (`node tools/hull-models/plans.mjs`, off the baked map). The
 * nearest plan is the Bower's, a hull a player fields, then the
 * Harvester's (the dormant Commune Thurible's was second until #2028
 * redrew it); of another navy's, the Consortium's Tender's since #2030
 * redrew it (its Bulwark's before, and its dormant Thurible's led that
 * until #2029 redrew it as a submarine). `plans.mjs` reads the nearest
 * plan live. `diff.mjs` against `main`'s file lists `caudal_s` and
 * nothing else: 47 parts as before, 1,830 triangles where there were
 * 1,814 (50 and 2,038 now, with #2280's leaf in the bed and in each
 * caudal lobe). Declared: the plan is 2,460 m² where it was 2,439,
 * counted on the baked albedo's alpha over 16 of 255; the baked albedo
 * and height maps moved and the emissive did not, no lamp having moved;
 * 0.786 of the plan was brighter than a linear luminance of 0.1 where
 * 0.784 was, and 0.52 is since #2280, the bed being a leaf with a dark
 * ground; the generated outline keeps its 20 vertices and carries the
 * lobe, its starboard caudal vertices 0.138 and 0.151 of the length off
 * the keel where the port's are 0.095; the same 88 pairs of parts met.
 * The port lobe is the approved export's flat four-cornered plate and
 * stays; the starboard is that plate grown, as flat and as thick, on
 * eight corners. A drive redrawn as a grown fluke is a different hull
 * with a screenshot of its own. Read off the built file on 3 December
 * 2026, a part's box from its vertices.
 *
 * FACETS (#919). The Commune's rule is one facet edge of 1.5 m
 * (docs/asset-prompts-3d.md Block 2c; pelagia.mjs `cut`), asked at this
 * file's scale, and the pass re-cut what was off it: the seven ribs five at
 * 1.04 m of radius, where the export had six; the bud ten at 2.4 m, where it
 * was twelve by twelve; the six seed pods seven to twelve round and eight to
 * fourteen a turn down at 1.7–3 m, where they were ten by twelve, and their
 * caps five at 0.7–1.3 m, where they were eight by twelve; the stem and its
 * three rings sixteen at 3.8–4 m, where they were fourteen. The bladder and
 * the leaf tip keep the counts they had, sixteen and six, which the rule
 * gives them. 47 parts and 2,352 triangles become 47 and 1,814.
 *
 * RINGS (#2193). The export ringed the bladder twice, and both rings stood
 * wholly inside it: 0.00 m² of either from 37 views. They are not built
 * (pelagia.mjs `bladder`). Two pixels of the albedo and finish maps move,
 * one on each beam, where the bake drew a sliver of a ring that no ray
 * from above reaches. 50 parts and 2,038 triangles become 48 and 1,846.
 */
import { THREE, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/**
 * The design length (HULL_LENGTH_M, silhouettes.ts) and the length the
 * approved export was actually drawn at, leaf tip to stem.
 *
 * The two disagree because the tip was measured off the bed rather than off
 * the point, so intake and the runtime have both been squeezing this hull by
 * 0.947 since it landed. The root carries that one squeeze, which makes the
 * file metre-true (kit.mjs); every other number below is the approved
 * binary's own, read off it part by part — `node tools/hull-models/diff.mjs
 * sower-pelagia e6722cb~1` is the witness, and it lists nothing beyond that
 * scale. The first port (#546) read the ribs untapered, the stem as an
 * eight-facet loft closed to a point, every ring as a torus and the keel
 * ahead of the caudal pair, and the shipped maps followed it; #639 put each
 * part back, so the maps move back toward the approved-era bake on purpose.
 */
const L = 90;
const DRAWN = 95;
// The Commune's facet rule at this file's scale (pelagia.mjs `cut`, #919):
// the builders are handed the export's units and the rule is a chord in
// metres.
const cut = pelagia.cut(L / DRAWN);

/** Where the ribs spring from, and where the bladder and the bud sit with them. */
const NODE_X = -8;

/** A rib as its tip: the approved model draws them to a point, not to a bearing. */
const ribTo = (x, z) => [Math.hypot(x - NODE_X, z), Math.atan2(z, x - NODE_X)];

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const spore = pelagia.ink.sporePod();
const vein = pelagia.ink.bioVein();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_sower';
root.scale.setScalar(L / DRAWN);

// The bloom bed, and with it the hull's whole beam. Widest at x = 18, a third
// of the way aft of the tip — the one plan outline in the roster that is
// broader forward than amidships. Both outlines start at that widest station
// and run forward round the tip: an extrusion's caps are earcut from the
// first corner, and this is the start the approved export's caps were cut from.
pelagia.bloomBed(
  root,
  { membrane, ridge, chitin },
  {
    outline: [
      [18, -26],
      [30, -23],
      [40, -14],
      [47, -2],
      [47, 2],
      [40, 14],
      [30, 23],
      [18, 26],
      [4, 21],
      [-14, 9],
      [-14, -9],
      [4, -21],
    ],
    depth: 3,
    bevel: 1,
    // The bed is one leaf: its midrib runs down the keel under the lit one, and
    // its margin is twice a fin's, since the bed is a hull's whole beam.
    margin: 0.9,
    from: [-14, 0],
    to: [47, 0],
    underside: {
      outline: [
        [18, -22],
        [28, -19],
        [36, -12],
        [42, -2],
        [42, 2],
        [36, 12],
        [28, 19],
        [18, 22],
        [4, 17],
        [-12, 7],
        [-12, -7],
        [4, -17],
      ],
      depth: 2,
      y: -2.6,
    },
  }
);

// Midrib and three ribs a side, drawn to their tips and tapering from 1.1 m
// at the node to 0.5 m at the tip. Venation is the one Commune series that is
// bilateral, because a leaf's is.
pelagia.ribFan(
  root,
  { ridge, vein },
  {
    node: [NODE_X, 0],
    y: 1.9,
    midrib: 54,
    flank: [ribTo(38, 14), ribTo(26, 22), ribTo(10, 22)],
    cut,
  }
);

// The pressure bladder at the node — 18 m across and 9 m tall, the flattest
// body in the navy — and the one lit bud riding on it, 2.6 m across and
// 1.4 m tall.
pelagia.bladder(
  root,
  { chitin },
  {
    x: -6,
    y: 2.5,
    r: 9,
    squash: 0.5,
    cut,
  }
);
pelagia.bud(root, light, { x: -2, y: 6.4, r: 2.6, cut });

// Six seed pods grown on the bed, each its own size and none in a rank. A cap
// is 0.45 of its pod across and 0.3 of it tall.
pelagia.seedPods(
  root,
  { skin: spore, cap: ridge },
  {
    cut,
    pods: [
      [26, 3.2, 9, 3.2],
      [16, 2.9, -12, 2.6],
      [30, 2.7, -6, 2.2],
      [10, 2.8, 14, 2.4],
      [34, 2.5, 3, 1.8],
      [20, 2.6, 0, 2.0],
    ],
  }
);

// The stem: 35 m of narrow grown body aft of the node, an open lathe from
// 0.3 m at the tail to 4.2 m at the node, squashed 0.8, ringed three times
// with 0.6 m ridges; the caudal fin trails off its end.
pelagia.stem(
  root,
  { chitin, ridge },
  {
    profile: [
      [-45, 0.3],
      [-40, 2.4],
      [-30, 3.6],
      [-20, 3.8],
      [-10, 4.2],
    ],
    y: 0.6,
    squash: 0.8,
    rings: [-36, -28, -20],
    band: { crown: 4, shoulder: 3.4, halfWidth: 0.7 },
    cut,
  }
);
// The accent (#2028): the starboard caudal lobe, the port lobe grown
// larger. It leaves the stem on the port lobe's own two edges, as far as
// (-44.2, 7.8) aft and (-38.2, 5.1) forward, so nothing meets the stem or
// its ring that did not; from there the trailing edge runs on to the stern
// and the leading edge turns outboard, and they close on a round tip. The
// file's length is the stem's and the port lobe's as before. Drawn units,
// as every number here is.
const CAUDAL_GROWN = [
  [-40, 1.5],
  [-44.2, 7.8],
  [-45, 10.5],
  [-44.7, 13.2],
  [-43.4, 14.9],
  [-41.8, 14.0],
  [-38.2, 5.1],
  [-36, 2],
];
// The caudal's corners from its root aft round the tip — the start the
// approved export's caps are cut from, as with the bed above.
pelagia.fins(
  root,
  { membrane, ridge },
  {
    y: 0.65,
    pairs: [
      [
        'caudal',
        [
          [-40, 1.5],
          [-45, 9],
          [-41, 9],
          [-36, 2],
        ],
        { grown: { side: 's', corners: CAUDAL_GROWN } },
      ],
    ],
  }
);
// The keel blade on the stem's back, exported after the caudal pair as the
// approved model has it — check.mjs compares in order, and the first port's
// blade ahead of the pair read as three parts changed.
pelagia.stemKeel(root, ridge, { from: -38, to: -22, height: 3, y: 5 });
pelagia.nose(root, ridge, { tip: 50, y: 0.2, r: 1.5, length: 6, cut });

// Three margin lights a side and one on the stem: dim accents, all of them
// flat on an upward face where the top-down maps can see them — since #645,
// the header says why. A margin light is 0.4 m tall on the bed's top face
// at 2.5 (0.85 m up from the file's 1.8); the stem light the same on the
// keel's top edge at 6.5 (2.25 m up from 4.4), a lit bar capping the fin
// the way the Spinner's dorsal mark capped its blade until #2028.
pelagia.edgeLights(root, light, {
  y: 2.65,
  spots: [
    [8, 21],
    [20, 19.5],
    [32, 18],
  ],
});
// The bar is 0.9 across on a keel 0.8 thick, 5 cm proud a side: at the keel's
// own thickness its flanks lay in the keel's, two finishes in one plane (#2251).
pelagia.navMarks(root, light, { marks: [['stem_light', -32, 6.65]], w: 1.2, h: 0.4, d: 0.9 });

await exportGlb(root, 'sower-pelagia.glb', { trim: pelagia.TRIM });
