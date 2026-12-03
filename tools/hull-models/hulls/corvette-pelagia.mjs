/**
 * The Corvette, the Commune's — 80 m (docs/units.md; the Corvette block of
 * docs/asset-prompts-3d.md Block 3, read with the Commune's FACTION block
 * and docs/factions.md "Silhouette law").
 *
 * "Small fast-attack skirmisher (SIG 28 cruise). Compact aggressive
 * silhouette, visible torpedo hardpoints; dim accent running lights along
 * the hull line" — said the Commune's way: "in plan, one smooth body … a
 * few large fins or leaves trailing aft with open water between them and
 * the body; no bristled edge; symmetric as a fish is, paired fins at one
 * station with one of the pair the larger."
 *
 * Accent: the starboard pectoral, `pectoral_s` — the larger of the pair.
 *
 * Built rather than ported (#2028, off #2023). Until then this file was a
 * port of the approved export — a displaced pod with a jaw lobe, three
 * launchers rolled out from the flanks, six membranes and a peduncle — and
 * the law's measure read its mirror at 0.83 under a band of 0.85. Every
 * number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists
 * them. Metre-true at 80 m along +X, the hull axis at y = 0: the body's
 * nose is on the bow at +40 and the fluke's trailing round on the stern at
 * −40, 44.1 m across the pectorals' margins and 12 m from the keel to the
 * dorsal blade's point. 31 parts, 3,292 triangles, five materials:
 * `chitin_hull`, `growth_ridge`, `spore_pod`, `algae_membrane`, and
 * `bio_light` at the 1.3 the export burned at.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the fish**: a lathe through eleven knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.7 of its beam in height,
 *   75.5 m from the nose at +40 to the tail stock at −35.5, 13.6 m across
 *   and 9.5 m deep where it is fullest at x = +10, drawn out aft to a
 *   stock 1.8 m across.
 * - **Three growth rings** round it at x = +28, −9 and −24, each a tube of
 *   0.45 m let into the skin, standing 0.45 m over the back and inside the
 *   outline (`growthRings`).
 * - **One pair of big leaf pectorals at one station**, x = +15, forward of
 *   amidships (`finPair`, `leafFin`): each rooted 0.8 m inside the flank
 *   and 1 m under the axis, dipped 0.08 rad, its tip aft at x = −16.5,
 *   abreast of the after launcher. The
 *   starboard leaf runs 35 m from root to tip, 8.4 m across its blade and
 *   1.7 m across its stalk, and reaches 22.9 m off the keel; the port one
 *   is the same leaf at 0.9 of it — 31.5 m, 7.6 m and 1.5 m, to 21.2 m off
 *   the keel and x = −13.4. Each carries a ridge midrib.
 * - **The three torpedo hardpoints on the back**, seed launchers as the
 *   export had them and in its count — a ridge sheath with a row of pale
 *   seeds along it (`seedLauncher`): `launcher_port_fwd` at x = +7, its
 *   sheath 8.8 m long, with four seeds; `launcher_starboard` at −1.5,
 *   8.4 m and four; `launcher_port_aft` at −17, 7.1 m and three. Each
 *   lies 2.4 to 3.3 m off the keel, rolled 0.4 rad outboard with the skin
 *   under it, and wholly inside the body's outline from above.
 * - **A dorsal blade** standing on the back amidships, 11.4 m long, its
 *   point 7.2 m over the axis and raked aft (`standingFluke`): a line on
 *   the keel from above, a fin from the conn camera.
 * - **A round fluke**, `tail_fluke`: one plate lying flat, rooted 2.2 m
 *   across on the stock at x = −31.4 and fanning to 15.1 m across, its
 *   trailing margin one round that ends on the stern (`tailFluke`).
 * - **Seven running lights**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs corvette` read the baked
 * map on 3 December 2026: mirror 0.92; no waist; no forked reach; one part
 * a side standing 4 m clear, 15.0 m to port and 17.0 m to starboard;
 * nearest plan the Commune's Light Scout at 0.69, which is also its
 * nearest kin and its nearest size class; the Cruiser at 0.56; the
 * nearest of another navy's is the Consortium's Chorister at 0.59. What the
 * measure asks of the shape is in pelagia.mjs, over the builders: a stalk
 * under 2.4 m here (3 % of the length), and a fluke rooted in the last
 * 15 % of the length, where the measure counts no waist.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The beam, 13.6 m**, a little under the "roughly 14 to 15" the family
 *   was sketched at: the Scout and this hull are meant to be each other's
 *   nearest plan, and one plan nested in another overlaps by no more than
 *   the ratio of their areas (hulls/light-scout-pelagia.mjs says the
 *   rest). The two share a skeleton as shares of their lengths.
 * - **The hardpoints went onto the back.** The export rolled them out
 *   from the flanks, where three launchers and eleven seeds were a row of
 *   bumps in the outline — a bristled edge. On the back they are still
 *   the first thing the conn camera sees, and the plan is the fish's own.
 * - **The round fluke**, where the Scout forks: the plan feature that
 *   tells the two siblings apart beside their beam.
 * - **Starboard the larger, by a ninth**, the smaller drawn inside the
 *   larger's mirror image (`finPair`).
 * - **The dorsal blade stays, at 14 % of the length**: under the 15 % at
 *   which the law counts a fin as large and asks for open water round it,
 *   which a blade standing on the back cannot have.
 * - **What went.** The jaw lobe, the keel blade and the peduncle: the
 *   first rule is one smooth body. The two point lights the export
 *   carried inside the hull, which no map and no audit ever saw.
 * - **The launchers are smaller**, sheaths 8.8, 8.4 and 7.1 m long where
 *   the export's were about 11.0, 10.6 and 9.6 m, so each lies inside the
 *   body's outline on a beam 13.6 m across. Their names and the seven
 *   marks' are the export's.
 *
 * THE LIGHT. SIG 28 is the glow table's second band, "dim accent running
 * lights along the hull line": seven buds of `bio_light`, 0.65 m of
 * radius, each seated half sunk on the back (`lightBuds` `on`) — one at
 * the bow, three down the port shoulder, two down the starboard, one on
 * the tail stock, no two answering across the keel. The audit reads
 * 5.4 m² facing up from seven lit parts and names none; the bake reads a
 * raw E of 3.97 against a target of 3.33 and applies ×0.838.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `pectoral_p`,
 * `launcher_port_*` and `hullline_port_*` are at −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `facets.mjs` reads 48 rings on this hull and none
 * off the rule, and a median panel edge of 1.6 m in the band of 1.5 to 5.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

const L = 80;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const spore = pelagia.ink.sporePod();
const membrane = pelagia.ink.algaeMembrane();
const light = pelagia.ink.bioLight(1.3);

const root = new THREE.Group();
root.name = 'corvette';

/** The body's knots, `[x, r]` stern first: a fish, fullest forward of amidships. */
const SQUASH = 0.7;
const PROFILE = pelagia.fairedProfile([
  [-35.5, 0.9],
  [-33, 1.5],
  [-26, 3.0],
  [-14, 5.1],
  [0, 6.6],
  [10, 6.8],
  [22, 5.6],
  [31, 3.6],
  [37, 1.7],
  [39.4, 0.7],
  [BOW, 0.05],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
/** The back's height at `(x, z)`, on the body's ideal section. */
const backAt = (x, z) => SQUASH * Math.sqrt(Math.max(0, rAt(x) ** 2 - z * z));

pelagia.podBody(root, chitin, { name: 'hull', profile: PROFILE, squash: SQUASH, cut });

const RING = { tube: 0.45, inset: 0.1 };
pelagia.growthRings(root, ridge, {
  stations: [28, -9, -24].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.1,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.45 },
  cut,
});

// "Visible torpedo hardpoints": three seed launchers on the back, two to
// port and one to starboard, each rolled outboard with the skin under it.
const launcher = (name, x, z, length, seeds, roll) =>
  pelagia.seedLauncher(
    root,
    { sheath: ridge, seed: spore },
    { name, length, seeds, cut, at: [x, backAt(x, z) - 0.25 * length * 0.24, z], rot: [roll, 0, 0] }
  );
launcher('launcher_port_fwd', 7, -3.3, 6.5, 4, -0.38);
launcher('launcher_port_aft', -17, -2.4, 5.4, 3, -0.4);
launcher('launcher_starboard', -1.5, 3.3, 6.2, 4, 0.4);

// One pair of big leaves rooted forward of amidships, starboard the larger.
const FIN = { x: 15, y: -1, in: 0.8, t: 0.4, bevel: 0.15 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'pectoral',
    larger: 's',
    ratio: 0.9,
    root: [FIN.x, FIN.y, rAt(FIN.x) - FIN.in],
    tip: [-16.5, 21],
    width: 8.4,
    sweep: 0.2,
    stalk: { width: 1.7, length: 0.18 },
    t: FIN.t,
    bevel: FIN.bevel,
    dip: 0.08,
    midrib: { r: 0.28 },
    cut,
  }
);

// The round fluke: a fan from the tail stock, its trailing margin one round.
pelagia.tailFluke(root, membrane, {
  at: -31.5,
  tip: -36.8,
  cleft: STERN,
  span: 15,
  stock: 2.2,
  lead: 0.2,
  trail: 0.3,
});

// A dorsal blade standing on the back, raked aft: a line down the keel
// from above, and what makes the body a fish from the conn camera.
pelagia.standingFluke(root, membrane, {
  name: 'dorsal_blade',
  outline: [
    [5.5, 4.0],
    [3, 5.5],
    [0, 6.6],
    [-3, 7.1],
    [-5.6, 6.9],
    [-4.4, 5.6],
    [-4, 3.8],
  ],
  t: 0.3,
  bevel: 0.12,
});

// "Dim accent running lights along the hull line": a bud at the bow, three
// down the port shoulder, two down the starboard and one on the tail stock.
const mark = (name, x, f) => {
  const z = f * rAt(x);
  return [name, 0.65, { at: [x, backAt(x, z) + 0.4, z], on: 'hull' }];
};
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    mark('bow_light', 33, 0.1),
    mark('hullline_port_1', 22, -0.6),
    mark('hullline_port_2', -4, -0.62),
    mark('hullline_port_3', -27, -0.5),
    mark('hullline_starboard_1', 9, 0.6),
    mark('hullline_starboard_2', -15, 0.6),
    mark('tail_light', -31, 0.2),
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'corvette-pelagia.glb');
