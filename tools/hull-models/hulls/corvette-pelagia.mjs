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
 * −40, 34.5 m across the pectorals' margins and 12.8 m from the keel to
 * the dorsal blade's point. 31 parts, 3,468 triangles, four materials:
 * `chitin_hull`, `growth_ridge`, `algae_membrane`, and `bio_light` at the
 * 1.3 the export burned at.
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3): the
 * round fan fluke — a closed stern, one round across the keel. The Light
 * Scout's stern forks to two points and the Cruiser's is one prong.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the fish**: a lathe through eleven knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.7 of its beam in height,
 *   77.5 m from the nose at +40 to its tail point at −37.5 and closed at
 *   both, 14.5 m across and 10.15 m deep where it is fullest at x = +12,
 *   well forward of amidships. Aft it draws out through a stock 1.9 m
 *   across at x = −35.5 to a point that lies on the fluke. Closing the
 *   two ends on zero stations re-faired the spans next to them: the tail
 *   is 2.73 m across at x = −34 where it was 2.69 m, and the nose 0.82 m
 *   across at +39.7 where it was 0.86 m. Between x = +37 and +39.4 it
 *   is up to 14 mm wider, and nothing between −33 and +37 moved.
 * - **Three growth rings** round it at x = +31, +21.5 and −23, no launcher
 *   lying across any: ridges 1.1 to 1.4 m long, let 0.06 to 0.18 m inside
 *   the skin at the beam so the outline from above is the body's own, and
 *   pressed less than the body so each stands 0.34, 0.56 and 0.27 m proud
 *   of the back and 0.33, 0.56 and 0.31 m under the keel at the most
 *   (`growthRings`); on the keel line itself, 0.30, 0.54 and 0.25 m over
 *   and 0.30, 0.54 and 0.20 m under. All three are cut with a vertex on
 *   the crown (`podBody` `phase`). On the forward two, sixteen sides, a
 *   quarter turn lands on itself and changes nothing; the after one is
 *   fifteen sides, and the turn makes it the same either side of the
 *   keel in its own frame. In the model it is not quite: every ring
 *   leans up to 0.05 rad off square, part of it a roll about the keel,
 *   and a fifteen-sided ring rolled is not its own mirror image, so the
 *   after ring reaches 3.503 m to starboard and 3.489 m to port, its
 *   middle 7 mm off the keel.
 * - **One pair of short broad pectorals at one station**, x = +17, forward
 *   of amidships (`finPair`, `leafFin`): each rooted 0.8 m inside the
 *   flank and 1 m under the axis, dipped 0.08 rad, its tip aft at x = −2.
 *   The starboard leaf runs 20.9 m from root to tip, 8.4 m across its
 *   blade and 1.9 m across its stalk, and reaches 17.8 m off the keel;
 *   the port one is the same leaf at 0.9 of it — 18.8 m, 7.6 m and 1.7 m,
 *   to 16.6 m off the keel and x = −0.1. Each carries a ridge midrib.
 * - **The three torpedo hardpoints on the back**, seed launchers in the
 *   export's count — a ridge sheath with a row of membrane seeds along it
 *   (`seedLauncher`): `launcher_port_fwd` at x = +9, its sheath 10.3 m
 *   long, with four seeds; `launcher_starboard` at −3, 9.8 m and four;
 *   `launcher_port_aft` at −12.5, 8.4 m and three. Each lies along the
 *   skin under it, 2.8 to 3.5 m off the keel and rolled 0.34 to 0.36 rad
 *   outboard, its sheath standing 2.5, 2.4 and 2.1 m over the back, and
 *   wholly inside the body's outline from above.
 * - **A dorsal blade** standing on the back amidships, 11.4 m long, its
 *   point 7.7 m over the axis and 3.1 m over the back, raked aft
 *   (`standingFluke`): a line on the keel from above, a fin from the conn
 *   camera.
 * - **A round fluke**, `tail_fluke`: one plate lying flat, rooted 2.2 m
 *   across on the stock at x = −31.4 and fanning to 15.1 m across, its
 *   trailing margin one round that ends on the stern (`tailFluke`).
 * - **Seven running lights**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs corvette` read the baked
 * map on 3 December 2026: mirror 0.94; no waist; no forked reach; one part
 * a side standing 4 m clear, 9.5 m to port and 10.8 m to starboard;
 * nearest plan the Commune's Blight, its nearest kin; nearest size class
 * the Cruiser, then the Light Scout; the nearest of another navy's was the
 * Consortium's Chorister, and is the Knights' Thurible since #2029 redrew
 * that hull. The command reads the nearest plan live. What the measure
 * asks of the shape is in pelagia.mjs, over the builders: a stalk under
 * 2.4 m here (3 % of the length), long enough to stand the blade clear of
 * the flank — at 1.9 m by 22 % of the leaf it does, and a shorter or
 * thicker one is read as body; and a fluke rooted in the last 15 % of
 * the length, where the measure counts no waist.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **"Compact" is the fins.** The pectorals are 26 % of the length, far
 *   shorter than the Light Scout's, and two and a half times as long as
 *   they are wide, stubbier than the Scout's; the plan is 0.43 of the
 *   length across. The body is 14.5 m of that, 0.18 of the length, fuller
 *   than the Light Scout's.
 * - **"Aggressive" is the back.** The hardpoints went from the flanks,
 *   where three launchers and eleven seeds were a row of bumps in the
 *   outline, onto the back, and stand over it: sheaths 10 to 13 % of the
 *   length, clear of the skin by more than half their depth, with the
 *   dorsal blade between them. The export's were about 11.0, 10.6 and
 *   9.6 m long. Their names and the seven marks' are the export's.
 * - **The seeds are membrane, not spore pale** (#2033, the owner's pick
 *   from a sheet of three). "Dim accent running lights" makes the seven
 *   marks the brightest things on the hull, and eleven seeds in
 *   `spore_pod`, the navy's palest cladding, outshone them on a lit
 *   sheet. The chart's bake takes a cladding in at 0.22 + 0.3 of its luma
 *   (bake.ts) before it shades it and adds the lamps: 0.49 for spore pale
 *   over a body at 0.25, where membrane is 0.36, the fins' value and
 *   still a step over the sheath's 0.27. The conn view sets a hull's
 *   cladding by its brightest finish (rosterModels.ts `recolor`), and
 *   with no spore pod on the hull that is the membrane now, as on the
 *   Light Scout and the Harvester. In the conn view the seeds keep the
 *   0.160 they had and the fins rise from 0.100 to it. The owner kept
 *   the pick knowing that. The Cruiser's stay pale: it is the loud ship.
 * - **The round fluke**, where the Scout forks.
 * - **Starboard the larger, by a ninth**, the smaller drawn inside the
 *   larger's mirror image (`finPair`).
 * - **The dorsal blade stays, at 14 % of the length**: under the 15 % at
 *   which the law counts a fin as large and asks for open water round it,
 *   which a blade standing on the back cannot have.
 * - **What went.** The jaw lobe, the keel blade and the peduncle: the
 *   first rule is one smooth body. The two point lights the export
 *   carried inside the hull, which no map and no audit ever saw.
 *
 * THE LIGHT. SIG 28 is the glow table's second band, "dim accent running
 * lights along the hull line": seven buds of `bio_light`, 0.65 m of
 * radius, at one pitch of 11 m from x = +35 to −31 — `bow_light` and
 * `tail_light` on the keel line and the five between them a side at a
 * time, port first, on the line where the back turns into the flank,
 * 0.84 of the half-beam off the keel. So each flank carries a dotted
 * line at 22 m, three marks to port and two to starboard, and no two
 * answer across the keel. Each is seated on the hull with its centre a
 * third of a metre over the skin (`lightBuds` `on`, which sinks a bud
 * half its radius). The audit reads 5.4 m² facing up from seven lit parts
 * and names none; the bake reads a raw E of 4.42 against a target of 3.33
 * and applies ×0.751.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `pectoral_p`,
 * `launcher_port_*` and `hullline_port_*` are at −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list.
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
const membrane = pelagia.ink.algaeMembrane();
const light = pelagia.ink.bioLight(1.3);

const root = new THREE.Group();
root.name = 'corvette';

/** The body's knots, `[x, r]` stern first: a fish, fullest well forward of amidships. */
const SQUASH = 0.7;
const PROFILE = pelagia.fairedProfile([
  [-37.5, 0],
  [-35.5, 0.95],
  [-33, 1.6],
  [-26, 3.1],
  [-14, 5.2],
  [0, 6.8],
  [12, 7.25],
  [23, 6.3],
  [31, 4.25],
  [37, 2.0],
  [39.4, 0.75],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The back's height at `(x, z)`, on the body's facets as cut. */
const backAt = (x, z) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { name: 'hull', profile: PROFILE, squash: SQUASH, cut });

// Three growth rings: ridges round the body, let inside the skin at the
// beam so the outline stays the body's own, and pressed a little less
// than it so they stand proud of the back and of the keel.
const RING = { tube: 0.45, inset: 0.16 };
pelagia.growthRings(root, ridge, {
  stations: [31, 21.5, -23].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.15,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.45 },
  // The rule cuts the after ring on fifteen sides: a vertex on the crown
  // keeps it the same either side of the keel (pelagia.mjs `podBody`).
  phase: -Math.PI / 2,
  cut,
});

// "Visible torpedo hardpoints": three seed launchers on the back, two to
// port and one to starboard, each lying along the skin under it, rolled
// outboard with it and standing most of its depth clear. The seeds wear
// the fins' membrane: pale, they outshone the running lights on a lit sheet.
const launcher = (name, x, z, length, seeds, roll) => {
  const pitch = Math.atan((backAt(x + 2, z) - backAt(x - 2, z)) / 4);
  return pelagia.seedLauncher(
    root,
    { sheath: ridge, seed: membrane },
    { name, length, seeds, cut, at: [x, backAt(x, z) + 0.06 * length, z], rot: [roll, 0, pitch] }
  );
};
launcher('launcher_port_fwd', 9, -3.5, 7.6, 4, -0.34);
launcher('launcher_port_aft', -12.5, -2.8, 6.2, 3, -0.36);
launcher('launcher_starboard', -3, 3.5, 7.2, 4, 0.36);

// One pair of short broad leaves at one station, forward of amidships,
// starboard the larger.
const FIN = { x: 17, y: -1, in: 0.8, t: 0.4, bevel: 0.15 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'pectoral',
    larger: 's',
    ratio: 0.9,
    root: [FIN.x, FIN.y, rAt(FIN.x) - FIN.in],
    tip: [-2, 15],
    width: 8.4,
    at: 0.52,
    sweep: 0.2,
    stalk: { width: 1.9, length: 0.22 },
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
    [5.5, 4.2],
    [3, 5.8],
    [0, 7.0],
    [-3, 7.6],
    [-5.6, 7.4],
    [-4.4, 6.0],
    [-4, 4.0],
  ],
  t: 0.3,
  bevel: 0.12,
});

// "Dim accent running lights along the hull line": seven buds at one
// pitch from bow to tail, a side at a time down the line where the back
// turns into the flank.
const PITCH = 11;
const LINE = 0.84;
const mark = (name, i, f) => {
  const x = 35 - PITCH * i;
  const z = f * rAt(x);
  return [name, 0.65, { at: [x, backAt(x, z) + 0.3, z], on: 'hull' }];
};
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    mark('bow_light', 0, 0),
    mark('hullline_port_1', 1, -LINE),
    mark('hullline_starboard_1', 2, LINE),
    mark('hullline_port_2', 3, -LINE),
    mark('hullline_starboard_2', 4, LINE),
    mark('hullline_port_3', 5, -LINE),
    mark('tail_light', 6, 0),
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'corvette-pelagia.glb');
