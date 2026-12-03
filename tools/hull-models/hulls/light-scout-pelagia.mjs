/**
 * The Light Scout, the Commune's — 60 m (docs/units.md; the Light Scout
 * block of docs/asset-prompts-3d.md Block 3, which pairs the kind with
 * Pelagia, read with the Commune's FACTION block and docs/factions.md
 * "Silhouette law").
 *
 * "Tiny, very fast recon vessel, fragile and nearly silent (SIG 6 idle).
 * Sleek darting silhouette built for kelp and thermal-vein cover; nearly
 * black, navigation marks only" — said the Commune's way: "in plan, one
 * smooth body … a few large fins or leaves trailing aft with open water
 * between them and the body; no bristled edge; symmetric as a fish is,
 * paired fins at one station with one of the pair the larger."
 *
 * Accent: the starboard pectoral, `pectoral_s` — the larger of the pair.
 *
 * Built rather than ported (#2028, off #2023). Until then this file was a
 * port of the approved export — a displaced pod with a ballast lobe under
 * it, four leaned rings, a feeler off the brow, five leaf membranes and a
 * peduncle — and the law's measure read its mirror at 0.76 under a band
 * of 0.85, and its plan 0.76 like the Corvette's over the 0.75 two size
 * classes keep. Every number below is a shape decision, and "WHAT THE
 * BLOCK DID NOT SAY" lists them. Metre-true at 60 m
 * along +X, the hull axis at y = 0: the body's nose is on the bow at +30
 * and the swallow tail's two points on the stern at −30, 31.6 m across the
 * pectorals' margins and 6.2 m keel to back. 12 parts, 2,148 triangles,
 * four materials: `chitin_hull`, `growth_ridge`, `algae_membrane`, and
 * `bio_light` at the 1.6 the export burned at.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the dart**: a lathe through ten knots faired on a monotone
 *   cubic (`fairedProfile`), pressed to 0.75 of its beam in height, 54.5 m
 *   from the nose at +30 to the tail stock at −24.5, 7.6 m across and 5.7 m
 *   deep where it is fullest at x = +4, and drawn out aft to a stock 1 m
 *   across that the fluke roots on.
 * - **Three growth rings** round it at x = +19, +2.5 and −10.5, each a tube
 *   of 0.35 m let into the skin so it stands 0.35 m over the back and stays
 *   inside the outline, leaned its own way (`growthRings`).
 * - **One pair of leaf pectorals at one station**, x = +11, each a leaf on a
 *   stalk (`finPair`, `leafFin`): rooted 0.6 m inside the flank and 0.6 m
 *   under the axis, dipped 0.08 rad, its tip aft at x = −12. The starboard
 *   leaf runs 26.2 m from root to tip, 5.8 m across its blade and 1.3 m
 *   across its stalk, and reaches 16.5 m off the keel; the port one is the
 *   same leaf at 0.9 of it — 23.6 m, 5.2 m and 1.2 m, to 15.1 m off the
 *   keel and x = −9.7. Each carries a ridge midrib. The stalk is the first
 *   18 % of the leaf, and from the flank to the blade's trailing edge there
 *   is open water.
 * - **A swallow tail**, `tail_fluke`: one plate lying flat, rooted 1.6 m
 *   across on the stock at x = −21.4, forking to two points 14 m apart on
 *   the stern with the cleft between them at x = −24 (`tailFluke`).
 * - **Three navigation marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs light-scout` read the
 * baked map on 3 December 2026: mirror 0.89; no waist; no forked reach; one
 * part a side standing 4 m clear, 11.8 m to port and 13.3 m to starboard;
 * nearest plan the Commune's Corvette at 0.69, which is also its nearest
 * kin and its nearest size class; the nearest of another navy's is the
 * Consortium's Chorister at 0.50. What the measure asks of the shape is in
 * pelagia.mjs, over the builders: a stalk under 1.8 m here (3 % of the
 * length), or the fin is read as body and the plan gains a waist.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The beam, 7.6 m.** The Scout and the Corvette are meant to be each
 *   other's nearest plan, and one plan nested in another overlaps by no
 *   more than the ratio of their areas: at 7 m against the Corvette's
 *   14.5 m the two bodies alone read 0.64. So this body is a little
 *   fuller than a dart needs and the Corvette's a little slimmer.
 * - **The pectorals' size.** For the same reason the two hulls share a
 *   skeleton as shares of their lengths — fins rooted at 0.18, tips at
 *   −0.2 and 0.26 off the keel — so the Scout's leaves are as large for
 *   its length as the Corvette's, and narrow for a leaf rather than small.
 * - **Starboard the larger, by a ninth**, the smaller drawn inside the
 *   larger's mirror image so the pair costs the mirror band its margin
 *   and nothing else (`finPair`).
 * - **What went.** The feeler: a part reaching ahead of the head is the
 *   Directorate's. The ballast lobe, the dorsal blade and the peduncle:
 *   the first rule is one smooth body. Four rings became three.
 * - **Three marks for five.** The throat light could never face up
 *   (the port's residual audit line), and the feeler's went with the
 *   feeler.
 *
 * THE LIGHT. SIG 6 is the glow table's first band, "nearly black,
 * navigation marks only": three buds of `bio_light`, 0.5 m of radius,
 * each seated half sunk on the part under it (`lightBuds` `on`) —
 * `nav_bow` on the back at x = +22, `nav_tail` on the tail stock at −17.5,
 * `nav_fin` on the starboard pectoral 12 m off the keel. No two answer
 * across the keel. The audit reads 1.3 m² facing up from three lit parts
 * and names none; the bake reads a raw E of 2.24 against a target of 0.69
 * and applies ×0.307.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `pectoral_p` is at −z
 * and `pectoral_s` at +z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `facets.mjs` reads twelve rings on this hull and
 * none off the rule, and a median panel edge of 2.7 m in the band of
 * 1.5 to 5.
 *
 * THE SCALE DECISION the other shared kinds' headers cite was made in this
 * file (#588), when it was the first of their ports, and it still binds
 * every port that is left:
 *
 *   Build metre-true at the design length along +X, centred.
 *
 * The approved exports of the shared kinds were drawn along Z, off-centre,
 * at arbitrary scales — this one 5.30 units long for a 60 m hull, the
 * Order's 23.95, the Klaxon's 23.20, the Directorate's 28.22. Nothing
 * downstream ever read those units: the bake and the runtime both yaw a
 * Z-long file onto +X (x' = z, z' = -x), rescale its length to the model
 * table's `lengthM` and centre it on its bounding box (hull-intake's
 * page.html, rosterModels.ts), so a port that does the same three things
 * in the script moves nothing anyone can see, and `lightAudit` measures
 * lamps in square metres. So, in a port:
 *
 * - Every part keeps the export's numbers, passed through kit.mjs `drawn`
 *   — the one place the yaw lives — and `part`. A line audits against
 *   `parts.mjs`; a side comes from the file, never from a name.
 * - The root carries the one scale, `L / DRAWN`, and the one shift
 *   (kit.mjs `metreTrue`, which measures the built length and refuses a
 *   hull that does not match `DRAWN`). `diff.mjs` divides both out.
 * - `DRAWN` is the export's length as intake and the runtime measure a
 *   length: three's `Box3` over the parts' own boxes, which a rotated
 *   plate's box overhangs. Scaling to the measure rather than to the
 *   vertices leaves both consumers' own rescale at exactly 1.
 *
 * A hull built in metres, as this one now is, has no `DRAWN` but its own
 * length: `metreTrue(root, L, { drawn: L })` is the same guard, asserting
 * that what was drawn is 60 m as the bake will measure it.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

const L = 60;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const light = pelagia.ink.bioLight(1.6);

const root = new THREE.Group();
root.name = 'light_scout';

/**
 * The body's knots, `[x, r]` stern first: a dart, fullest a little forward
 * of amidships and drawn out to a tail stock the fluke roots on.
 */
const SQUASH = 0.75;
const PROFILE = pelagia.fairedProfile([
  [-24.5, 0.5],
  [-21, 0.95],
  [-14, 2.2],
  [-4, 3.5],
  [4, 3.8],
  [12, 3.5],
  [20, 2.6],
  [26, 1.4],
  [29, 0.55],
  [BOW, 0.05],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);

pelagia.podBody(root, chitin, { name: 'hull', profile: PROFILE, squash: SQUASH, cut });

// Three growth rings, each inside the body's own outline and proud of its
// back alone, leaned its own way.
const RING = { tube: 0.35, inset: 0.08 };
pelagia.growthRings(root, ridge, {
  stations: [19, 2.5, -10.5].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.1,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.35 },
  cut,
});

// One pair of narrow leaves at one station, starboard the larger.
const FIN = { x: 11, y: -0.6, in: 0.6, t: 0.3, bevel: 0.12 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'pectoral',
    larger: 's',
    ratio: 0.9,
    root: [FIN.x, FIN.y, rAt(FIN.x) - FIN.in],
    tip: [-12, 15.5],
    width: 5.8,
    sweep: 0.2,
    stalk: { width: 1.3, length: 0.18 },
    t: FIN.t,
    bevel: FIN.bevel,
    dip: 0.08,
    midrib: { r: 0.2 },
    cut,
  }
);

// The swallow tail.
pelagia.tailFluke(root, membrane, {
  at: -21.5,
  tip: STERN,
  cleft: -24,
  span: 14,
  stock: 1.6,
  lead: 0.3,
  trail: -0.25,
  t: 0.3,
  bevel: 0.12,
});

// "Nearly black, navigation marks only".
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['nav_bow', 0.5, { at: [22, 2.4, 0.3], on: 'hull' }],
    ['nav_tail', 0.5, { at: [-17.5, 1.8, -0.2], on: 'hull' }],
    ['nav_fin', 0.5, { at: [-6, 0.4, 12], on: 'pectoral_s' }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'light-scout-pelagia.glb');
