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
 * of 0.85, and its plan too like the Corvette's for the 0.75 two size
 * classes keep. Every number below is a shape decision, and "WHAT THE
 * BLOCK DID NOT SAY" lists them. Metre-true at 60 m along +X, the hull
 * axis at y = 0: the body's nose is on the bow at +30 and the swallow
 * tail's two points on the stern at −30, 31.4 m across the pectorals'
 * margins and 5.7 m from keel to back over the widest ring. 14 parts,
 * 2,160 triangles, four materials: `chitin_hull`, `growth_ridge`,
 * `algae_membrane`, and `bio_light` at the 1.6 the export burned at.
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3): the
 * swallow tail — a forked stern, two points with open water on the keel
 * between them. The Corvette's stern is one closed round and the
 * Cruiser's one prong on the keel.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the dart**: a lathe through ten knots faired on a monotone
 *   cubic (`fairedProfile`), pressed to 0.75 of its beam in height, 54 m
 *   from the nose at +30 to its tail point at −24, and closed at both. Its
 *   fifteen-sided section is cut with a vertex on the crown (`podBody`
 *   `phase`), so it is the same either side of the keel: 3.48 m to port
 *   and to starboard, 6.96 m across and 5.19 m deep where it is fullest at
 *   x = +4. Aft it draws in onto the fluke, 1.54 m across at x = −21.5
 *   where the plate's faces begin, and its point lies inside the plate
 *   at the cleft.
 * - **Three growth rings** round it at x = +19, +2.5 and −10.5: ridges
 *   0.8 to 1 m long, let 0.06 to 0.10 m inside the skin at the beam on
 *   either side so the outline from above is the body's own, and pressed
 *   less than the body so each stands 0.30, 0.34 and 0.27 m proud of the
 *   back and 0.28, 0.28 and 0.27 m under the keel (`growthRings`). Those
 *   are each ring's most, reached 0.64 to 0.84 m off the keel line, where
 *   a ring's corner stands over a flat of the body. On the keel line
 *   itself the body has its crown vertex and the ring a flat, and the
 *   rings stand 0.16, 0.22 and 0.17 m over the back and 0.20, 0.27 and
 *   0.21 m under the keel. Until #2280 the two outer ones stood 0.08 m
 *   there, and in bone what came through the skin read as scratches.
 * - **One pair of leaf pectorals at one station**, x = +11, each a leaf on
 *   a stalk (`finPair`, `leafFin`): rooted 0.6 m inside the flank and 0.6 m
 *   under the axis, dipped 0.08 rad, its tip aft at x = −12. The starboard
 *   leaf runs 26.3 m from root to tip, 5.8 m across its blade and 1.3 m
 *   across its stalk, and reaches 16.4 m off the keel; the port one is the
 *   same leaf at 0.9 of it — 23.7 m, 5.2 m and 1.2 m, to 15 m off the keel
 *   and x = −9.7. Each is a pale plate with a veined leaf let into its top
 *   face (#2280). The stalk is the first 18 % of the leaf, and from the
 *   flank to the blade's trailing edge there is open water.
 * - **A swallow tail**, `tail_fluke`: one pale plate lying flat, a veined
 *   leaf let into each lobe, rooted in the body's tail at x = −21.4,
 *   forking to two points 14 m apart on the stern with the cleft between
 *   them at x = −24.1 (`tailFluke`). Its root is 1.44 m across as cut,
 *   1.2 m across its two faces inside the bevel, and the faces' forward
 *   corners lie 0.06 to 0.08 m inside the body's skin athwartships: at
 *   1.6 m, on the body as the closed stern left it, they stood 16 mm proud
 *   of it. From its root to the stern is 8.6 m of the keel line, 14 % of
 *   the length, and it is 11.1 m from its root to either point.
 * - **Three navigation marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs light-scout` read the
 * baked map on 3 December 2026: mirror 0.88; no waist; no forked reach; one
 * part a side standing 4 m clear, 12.0 m to port and 13.5 m to starboard;
 * nearest plan the Commune's Corvette, which is also its nearest kin and
 * its nearest size class, with the Glider next; the nearest of another
 * navy's was the Directorate's Light Scout until #2075 redrew it.
 * `plans.mjs` reads the nearest plan, kin and size class live, and no
 * ranking past them.
 * What the measure asks of the shape is
 * in pelagia.mjs, over the builders: a stalk under 1.8 m here (3 % of the
 * length), or the fin is read as body and the plan gains a waist.
 *
 * THE OUTLINE in hullOutlines.generated.ts is cut from the GLB, not from
 * the bake (tools/hull-maps/outlines.mjs), and its two sides are
 * simplified apart, about the box's centre 0.69 m to starboard of the
 * keel. It carries no vertex on either of the fluke's leading edges: each
 * is one chord from x −0.363 to the stern station, +0.006 to +0.105 to
 * starboard and −0.029 to −0.128 to port. Until #2136 the port chord
 * ended on the inboard of the stern's two stations and kept a vertex at
 * [−0.425, −0.091] that starboard's did not.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **Long narrow leaves on a slim body.** The pectorals are 44 % of the
 *   length and four and a half times as long as they are wide: a dart
 *   reads by what it trails. The Corvette's are short and broad, on a
 *   fuller body.
 * - **Starboard the larger, by a ninth**, the smaller drawn inside the
 *   larger's mirror image so the pair costs the mirror band its margin
 *   and nothing else (`finPair`).
 * - **What went.** The feeler: a part reaching ahead of the head is the
 *   Directorate's. The ballast lobe, the dorsal blade and the peduncle:
 *   the first rule is one smooth body. Four rings became three.
 * - **Three marks for five.** The throat light could never face up
 *   (the port's residual audit line), and the feeler's went with the
 *   feeler.
 * - **A quiet hull is not a dark plan.** 0.41 of its plan is brighter than
 *   a linear luminance of 0.1 on the baked albedo, where it was 0.44
 *   before #2280 and the export's 0.11: the rims and the midribs of two
 *   leaves and a swallow tail, which are most of this plan, and the lips
 *   of the growth zones. No band binds a plan's value; "nearly black" is
 *   the glow table's, and three marks is what it lights. The Glider is the
 *   precedent: its block says "nearly black" too, and 0.49 of its plan
 *   reads over 0.1.
 *
 * THE LIGHT. SIG 6 is the glow table's first band, "nearly black,
 * navigation marks only": three buds of `bio_light`, 0.5 m of radius,
 * each seated on the part under it with its centre a quarter-metre over
 * the skin (`lightBuds` `on`, which sinks a bud half its radius) —
 * `nav_bow` on the back at x = +21.9, `nav_tail` on the back at −17.4,
 * 4 m ahead of the fluke's root, `nav_fin` on the starboard pectoral
 * 11.9 m off the keel. No two answer across the keel. A bud seated `on`
 * a part goes to the nearest skin, so the two on the back moved when the
 * body's section was turned to put a vertex on its crown: `nav_bow`
 * 0.05 m, to 0.25 m off the keel line from 0.29, and `nav_tail` 0.09 m,
 * to 0.10 m off it from 0.17, each a little higher. The audit reads
 * 1.3 m² facing up from three lit parts and names none; the bake reads a
 * raw E of 2.40 against a target of 0.69 and applies ×0.289.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `pectoral_p` is at −z
 * and `pectoral_s` at +z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list.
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
 * of amidships and drawn out aft to a point on the fluke it carries.
 */
const SQUASH = 0.75;
const PROFILE = pelagia.fairedProfile([
  [-24, 0],
  [-21, 0.9],
  [-14, 2.05],
  [-4, 3.2],
  [4, 3.5],
  [12, 3.2],
  [20, 2.4],
  [26, 1.3],
  [29, 0.5],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);

// A vertex of the section on the crown: fifteen sides with one on the beam
// are 1 % wider to starboard than to port (pelagia.mjs `podBody`).
pelagia.podBody(root, chitin, {
  name: 'hull',
  profile: PROFILE,
  squash: SQUASH,
  phase: -Math.PI / 2,
  cut,
});

// Three growth rings: ridges round the body, let inside the skin at the
// beam so the outline stays the body's own, and pressed a little less
// than it so they stand proud of the back and of the keel.
const RING = { tube: 0.35, inset: 0.12 };
pelagia.growthRings(root, ridge, {
  stations: [19, 2.5, -10.5].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.15,
  stand: { least: 0.28, body: SQUASH, inset: RING.inset },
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
    cut,
  }
);

// The swallow tail.
pelagia.tailFluke(
  root,
  { membrane, ridge },
  {
    at: -21.5,
    tip: STERN,
    cleft: -24,
    span: 14,
    // Narrow enough at its root for the plate's forward corners to lie inside the skin.
    stock: 1.44,
    lead: 0.3,
    trail: -0.25,
    t: 0.3,
    bevel: 0.12,
  }
);

// "Nearly black, navigation marks only".
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['nav_bow', 0.5, { at: [22, 2.4, 0.3], on: 'hull' }],
    ['nav_tail', 0.5, { at: [-17.5, 1.8, -0.2], on: 'hull' }],
    ['nav_fin', 0.5, { at: [-6, 0.4, 12], on: ['pectoral_s', 'pectoral_s_face'] }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'light-scout-pelagia.glb', { trim: pelagia.TRIM });
