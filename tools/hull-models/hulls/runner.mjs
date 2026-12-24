/**
 * The Runner — the Commune's craft, 14 m (docs/units.md, "The craft"; #840).
 *
 * "The daughter shoot, 14 m — the craft a Rootstock puts out, the smallest
 * hull the renderer draws and the quietest thing in the water: nobody
 * builds it, nobody orders it and nobody crews it (SIG 4 idle, 9 cruise,
 * +10 firing; a gun, 14 at 300 m on a 2.0 s cycle; HYD 20; 70 hull;
 * 95 m/s; PR 1 and no depth drive; 120 s in the water). A seedling that
 * swims: a small grown seed body, fullest a little forward and closing to
 * a point at the bow, one growth ring at the node its two seed leaves
 * spring from — a pair of small membrane leaves swept aft, opposite and
 * unequal, the starboard the larger — and a narrow deep muscle-drive fluke
 * on edge astern, the drive of a 95 m/s hull. Its gun is one hollow lipped
 * node grown under the chin to starboard with a pale seed in it. No cabin,
 * no hatch, no dome, no mast: nothing on it is for a crew. Aboard it lies
 * in its carrier's sheath with its leaves folded along its body — the
 * sheath is its length and girth — and the model is the craft in the
 * water, leaves spread, the one state in which it is drawn. Nearly black
 * at rest and under way alike: one navigation mark on the crown and
 * nothing else lit; the node's lip flares for the instant it fires and is
 * dark again."
 *
 * Accent: the starboard seed leaf, `seed_leaf_s` — the larger of the pair.
 *
 * Built to that block from the module's vocabulary, with no builder added
 * for it: `podBody` on its own profile, `growthRings`, `finPair` for the
 * two seed leaves (named `seed_leaf`, the Reed's precedent for a leaf that
 * is not a wing), the Reed's `seedNodes` with one node, the
 * `standingFluke` written for the Reed, and `navMarks`. Metre-true at 14
 * with no root scale — the body's last station is the bow at x 7 and the
 * fluke's bevel the stern at −7, and `metreTrue` returns 1. Port is −z
 * (#642); the gun's node is placed at its own signed z, and the leaves are
 * the one pair on the hull, which `finPair` builds a side at a time from
 * one station (docs/models-plan.md §3.6).
 *
 * WHAT CHANGED, AND WHY (#2067, off #2023). Until then the two leaves were
 * `leafWing` blades rooted along their chords from x 3.2 and x 2.9 aft,
 * lying along the flanks: they filled the body out to a diamond 4.8 m across,
 * the silhouette law's measure read the plan nearest another navy's hull,
 * the Knights' Thurible, a shield over a tail, and the header named no
 * accent (docs/factions.md, "Silhouette law"). The owner picked the plan
 * this file builds: the node moved aft to x −1, and the leaves an opposite
 * pair on stalks at that one station, standing clear of the body and
 * swept aft, starboard the larger. The body, the gun's node, the fluke
 * and the mark are as they were. `node tools/hull-models/plans.mjs runner`
 * reads the baked map in band: mirror 0.91, no waist, and the nearest
 * plan a Commune hull, the Verger's. The command reads the nearest plan
 * live.
 *
 * What the script decided that the block does not say:
 *
 * - **A seedling, which is what a daughter shoot is.** Two seed leaves off
 *   one node, as a seedling's cotyledons are — opposite, where the Reed's
 *   two leaves alternate between two nodes — and unequal ("paired fins sit
 *   at one station, one a side, and one of the pair is the larger",
 *   docs/factions.md, "The Commune"). The node is at x −1, and the ring
 *   stands on it, 0.5 m long from x −1.25 to −0.75: at its mid-station it
 *   is 2.60 m across over a body 2.32 m across, 0.14 m proud of the skin
 *   on the beam, the crown and the keel. Both leaves root at x −0.7 and z
 *   ±0.66, half a metre inside the body's 1.18 m of radius there, and run
 *   aft from there, so each stalk leaves the body's outline between x −0.8
 *   and x −1.35, under the ring but for its last 0.1 m. The script refuses
 *   the pair unless every vertex of each plate's two root corners lies
 *   0.2 m or more under the body's flats (`leafFin` `rooted`); as built
 *   the least is 0.22 to starboard and 0.23 to port in that check's own
 *   measure, which divides y by the body's squash. From above, measured
 *   from where its stalk's middle leaves the body's outline, at x −1.07
 *   and z ±1.15: the starboard leaf runs 5.44 m to a tip 4.33 m aft and
 *   3.29 m outboard at (−5.40, 4.44), and is 1.73 m across the chord from
 *   that point to its tip at its fullest; the port leaf is the same leaf
 *   at 0.94 of it about its root, 5.07 m to a tip 4.05 m aft and 3.06 m
 *   outboard at (−5.12, −4.21), and 1.62 m across its own. Each leaf bows
 *   outboard of its tip, so the plates' boxes end at z +4.50 and −4.27 and
 *   the plan is 8.8 m across, 0.63 of the length. Open water stands
 *   between each leaf and the body from x −1.5 aft, cut every quarter
 *   metre of station, starboard and then port: 0.19 and 0.20 m at x −1.5,
 *   0.58 and 0.55 at −2, 1.25 and 1.24 at −3, 2.24 and 2.31 at −4. Each
 *   leaf is 0.26 m through with its bevel, a pale plate with a veined face
 *   let into it (#2280), and carries no ring, rib or modelled vein. The
 *   ratio is 0.94 and not the 0.9 the module defaults to: the mirror band
 *   is the tight one on a hull whose map is 36 px across, and the reading
 *   does not fall steadily with the ratio. Built and baked at 0.90, 0.92,
 *   0.93, 0.95, 0.96 and 0.97 the same pair read 0.825, 0.853, 0.893,
 *   0.878, 0.857 and 0.860 against 0.911 at 0.94, the keel landing at a
 *   different place between two pixel rows each time; the map is a row
 *   narrower, 35 px, below 0.94.
 * - **Sized to the sheath it came from.** The body is 2.64 m across and
 *   1.65 m tall on 14 m, 0.19 of the length across, and fullest at x 2.4.
 *   Folded aft about the point where its stalk's middle leaves the body's
 *   outline, the starboard leaf's 5.44 m reaches x −6.51 and the port's
 *   5.07 m x −6.15, both short of the stern at −7, so the craft with its
 *   leaves folded along its body is still 14 m long. The Rootstock's
 *   hollows open longer than that and wider than this body
 *   (hulls/rootstock.mjs). Its point is forward, where each hollow's is.
 * - **One gun, one node, off the keel.** The Reed's hollow lipped node at
 *   0.46 of its size — a mouth drawn 0.92 m across with a lip of 0.09,
 *   which the rule's five facets cut to 0.83 m across and 0.74 m tall, the
 *   lip 0.99 m — grown under the chin to starboard where the body has
 *   drawn in to under 0.5 m of radius, so the node stands out of the skin
 *   rather than inside it, with a pale seed whose nose is 0.3 m proud of
 *   the mouth. One because the craft carries one gun; to starboard
 *   because a grown thing is not centred on what it grew from. At 4 px/m
 *   the seed is under the lip and the node is a knot at the bow; the conn
 *   view's tilt is where it reads, as the Reed's do.
 * - **The fluke on edge.** `standingFluke`, the builder written for the
 *   Reed, whose own fluke stood on edge until #2067 laid it flat; this
 *   block asks for the tail "on edge" in its own words. Built 3.58 m deep
 *   and 0.46 m across with its bevel, its upper lobe the longer, rooted on
 *   the peduncle so the blade grows out of the muscle, and all of it
 *   ridge, since a plate on edge has no top face for a leaf. The track
 *   keeps a thin stern where a flat fluke would give a second width.
 * - **One mark.** The band table's floor row at both figures, and the
 *   fewest lamps there can be: 0.6 by 0.5 on the crown at x 1.4, 0.2 m to
 *   port, at strength 1 — the Drifter's rule for a mark at the same idle
 *   figure. The lip's flare is the firing transient and carries no lamp
 *   (docs/models-plan.md §3.2 rule 3); the seed is cladding.
 *
 * The light, measured: `lightAudit`, printed on export, reads one lit part
 * and 0.4 m² facing up. Cut four cells to the metre from above (glb.mjs
 * `topDown`), nav_crown shows 0.38 m² on a 35.7 m² plan, nothing hidden.
 * The bake at E(4) = 0.599 reads raw E 6.78 → calibrated 0.60 at a gain of
 * ×0.090 at the maps' 4 px/m (raw 6.04 and ×0.096 at intake's default 2):
 * 5.8× above the ×1/64 floor and 710× under the ceiling. With the leaves
 * along the flanks the plan was 31.3 m² and the same mark baked raw E 7.88
 * at ×0.077, 4.9× above the floor: the mark is the same box, lit over the
 * same 9 px, and E is read per pixel of the bake's mask, which went from
 * 567 px to 659. The margin over the floor is the quiet end's trap in its
 * sharpest form (docs/models-plan.md §3.2): a single mark a little over
 * the audit's own 0.25 m² is still 1.1 % of a 36 m² plan, and the only
 * other lever, its strength, is the one the conn view keeps. 11 parts, 990
 * triangles, five materials, bounds x ±7, y −1.5..2.0, z −4.3..4.5.
 *
 * FACETS (#919). The Commune's rule is one facet edge of 1.5 m
 * (docs/asset-prompts-3d.md Block 2c; pelagia.mjs `cut`), asked in metres,
 * and on a 14 m hull every round part lands at or near the floor: the body
 * and its ring to six at 1.3 m of radius, where they were twelve; the
 * gun's node, lip and seed to five at 0.2–0.5 m, where they were ten, ten
 * and eight. 9 parts and 1,308 triangles became 9 and 1,012 then, and 836
 * with the leaves `finPair`'s, 196 triangles each where a `leafWing` blade
 * was 284. With a face let into each (#2280) it is 11 and 990, and
 * `facets.mjs pelagia` names the hull under the panel band, 1.3 m over 7
 * panels against 1.5: what shows of each plate is the rim round its leaf.
 *
 * The outline is cut from the model (`hullOutlines.generated.ts`), and
 * silhouettes.ts carries no hand-drawn entry for the kind. It is eighteen
 * vertices, in shares of the length from the middle of the plan's box,
 * which the larger leaf puts 0.12 m to starboard of the keel: a body at
 * +0.086 and −0.094 forward of the leaves, the two leaves out to +0.313
 * and −0.313 between 0.33 and 0.38 of the length abaft amidships, and a
 * stern from +0.008 to −0.025 — the fluke on edge.
 */
import { THREE, exportGlb, metreTrue } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (HULL_LENGTH_M, silhouettes.ts); the file is drawn to it. */
const L = 14;
const BOW = L / 2;
const STERN = -L / 2;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const spore = pelagia.ink.sporePod();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_runner';

const SQUASH = 0.72;

/**
 * The body's stations, [x, r] in metres: a seed, fullest a little forward
 * of amidships, closed to a point at the bow and drawn out astern to the
 * peduncle the fluke stands on.
 */
const PROFILE = [
  [-4.6, 0.3],
  [-3.8, 0.58],
  [-2.6, 0.9],
  [-1.0, 1.16],
  [0.8, 1.3],
  [2.4, 1.32],
  [3.8, 1.2],
  [5.0, 0.96],
  [6.0, 0.64],
  [6.6, 0.34],
  [BOW, 0.04],
];
const rAt = (x) => {
  for (let i = 1; i < PROFILE.length; i++) {
    const [x0, r0] = PROFILE[i - 1];
    const [x1, r1] = PROFILE[i];
    if (x <= x1) return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0);
  }
  return PROFILE[PROFILE.length - 1][1];
};
// The Commune's facet rule, a chord of 1.5 m (docs/asset-prompts-3d.md Block
// 2c; pelagia.mjs `cut`, #919), asked in metres since the file is drawn in them.
const cut = pelagia.cut();
/** The body's count under the rule, as squashed — the floor, on a body 1.3 m in radius. */
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
const FLAT = Math.cos(Math.PI / FACETS);
const crownAt = (x) => rAt(x) * SQUASH * FLAT;

/** The node the two seed leaves spring from, and the one ring on the hull. */
const NODE = -1;

pelagia.podBody(root, chitin, { squash: SQUASH, profile: PROFILE, cut });
// The ring's crown stands at 1.34 m of radius: at 1.30 the rule cuts the ridge
// five-sided, and built so on this six-sided body its port flat lay 0.10 m
// under the body's outline at the beam.
pelagia.growthRings(root, ridge, {
  stations: [[NODE, rAt(NODE) - 0.04]],
  squash: SQUASH,
  tube: 0.22,
  wobble: 0.07,
  ring: { rise: 0.22 },
  cut,
});

// The two seed leaves, off the one node: an opposite pair on stalks, swept
// aft and standing clear of the body, starboard the larger (the header's accent).
// The root is 0.3 m forward of the node because a stalk runs aft as it runs
// out: rooted there, its middle crosses the body's outline at x −1.07, under
// the ring; rooted at the node it crossed at x −1.32, abaft the ring.
const LEAF = { x: NODE + 0.3, y: 0.05, in: 0.5, t: 0.16, bevel: 0.05, ratio: 0.94 };
/** How far under the body's skin a point lies, taken off its flats: never over. */
const underSkin = (x, y, z) => rAt(x) * FLAT - Math.hypot(y / SQUASH, z);
const LEAF_ROOT = rAt(NODE) - LEAF.in;
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'seed_leaf',
    larger: 's',
    ratio: LEAF.ratio,
    root: [LEAF.x, LEAF.y, LEAF_ROOT],
    tip: [NODE - 4.4, rAt(NODE) + 3.3],
    width: 1.65,
    at: 0.5,
    sweep: 0.14,
    stalk: { width: 0.5, length: 0.2 },
    t: LEAF.t,
    bevel: LEAF.bevel,
    rooted: { inside: underSkin, by: 0.2 },
    cut,
  }
);

// The gun: one hollow lipped node grown under the chin, to starboard.
pelagia.seedNodes(
  root,
  { chitin, ridge, seed: spore },
  {
    cut,
    nodes: [
      {
        side: 's',
        at: [6.35, -0.3, 0.42],
        squash: 0.85,
        profile: [
          [-2.484, 0.138],
          [-1.886, 0.276],
          [-1.15, 0.391],
          [-0.506, 0.437],
          [0.0, 0.46],
          [0.0, 0.333],
          [-0.414, 0.322],
          [-1.104, 0.276],
          [-1.794, 0.196],
          [-2.254, 0.081],
        ],
        lip: { tube: 0.09, rise: 0.09, halfWidth: 0.12 },
        seed: {
          proud: 0.3,
          squash: 0.9,
          profile: [
            [-0.72, 0.02],
            [-0.56, 0.11],
            [-0.34, 0.18],
            [-0.08, 0.22],
            [0.18, 0.21],
            [0.4, 0.16],
            [0.6, 0.08],
            [0.72, 0.01],
          ],
        },
      },
    ],
  }
);

// The drive: one paddle on edge, narrow and deep, its upper lobe the longer,
// and pale all over, since a plate on edge has no top face for a leaf.
const BEVEL = 0.08;
pelagia.standingFluke(root, ridge, {
  t: 0.3,
  bevel: BEVEL,
  outline: [
    [-3.8, 0.35],
    [-4.6, 1.0],
    [-5.6, 1.6],
    [-6.5, 1.95],
    [STERN + BEVEL, 1.7],
    [STERN + BEVEL, 1.25],
    [-6.3, 0.6],
    [-6.0, 0.0],
    [-6.4, -0.6],
    [-6.7, -1.2],
    [-6.2, -1.45],
    [-5.2, -1.1],
    [-4.4, -0.6],
    [-3.8, -0.3],
  ],
});

// "Nearly black": one navigation mark, and nothing else lit.
pelagia.navMarks(root, light, {
  marks: [['nav_crown', 1.4, crownAt(1.4) + 0.08, -0.2]],
  w: 0.6,
  h: 0.2,
  d: 0.5,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'runner-pelagia.glb', { trim: pelagia.TRIM });
