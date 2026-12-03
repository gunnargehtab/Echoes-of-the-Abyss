/**
 * The Cruiser, the Commune's — 130 m (docs/units.md; the Cruiser block of
 * docs/asset-prompts-3d.md Block 3, read with the Commune's FACTION block
 * and docs/factions.md "Silhouette law").
 *
 * "Heavy fleet anchor and command vessel (SIG 55 sustained with systems
 * live). Large layered hull, prominent sensor arrays and fixed hydrophone
 * masts; sustained glow from vents, sensor arrays and lit ports — this is a
 * loud ship and it looks it" — said the Commune's way: "in plan, one smooth
 * body … a few large fins or leaves trailing aft with open water between
 * them and the body; no bristled edge; symmetric as a fish is, paired fins
 * at one station with one of the pair the larger", and "where a Block 3
 * kind asks for segments, the Commune draws them as growth rings inside a
 * smooth outline, in value, not in the outline."
 *
 * Accent: the starboard fin, `pectoral_s` — the larger of the pair.
 *
 * Built rather than ported (#2028, off #2023). Until then this file was a
 * port of the approved export — a displaced pod caged in six lit rings and
 * four lit veins, with a keel lobe, a jaw pouch, four crests, two masts,
 * three launchers rolled out from the flanks, five membranes and a
 * peduncle — and the law's measure read its mirror at 0.849 under a band
 * of 0.85 and its nearest plan as the Directorate's Harvester at 0.72.
 * Every number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY"
 * lists them. Metre-true at 130 m along +X, the hull axis at y = 0: the
 * body's nose is on the bow at +65 and the two fronds' tips on the stern
 * at −65, 79.1 m across the fins' margins and 15.7 m keel to crown. 46
 * parts, 11,456 triangles, seven materials: `chitin_hull`, `growth_ridge`,
 * `spore_pod`, `algae_membrane`, `sensor_frill_lit` at its 0.9, and
 * `bio_light` twice, at the 1.6 and 1.5 the export burned its buds and its
 * veins at.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the leaf**: a lathe through twelve knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.32 of its beam in
 *   height, 110 m from the nose at +65 to the tail stock at −45, 40 m
 *   across and 12.8 m deep where it is widest at x = +8, drawn in aft to a
 *   stock 6.4 m across.
 * - **Three growth layers on its back**, `mantle_1..3`: the body's own leaf
 *   drawn at 0.84, 0.62 and 0.4 of its size, each further forward and
 *   lifted higher than the one under it, ridge and chitin turn about
 *   (`mantle`). From above they are 92.4, 68.2 and 44 m long and 33.6,
 *   24.8 and 16 m across, wholly inside the outline: the "large layered
 *   hull" is three steps in value and height, and none in the plan.
 * - **Three lit veins**, `vein_ring_1..3`: a tube of 0.32 m swept round
 *   the curve where each layer rises out of the one under it, the
 *   outermost 92.9 m long and 32.9 m across, the next 55 m and 21.9 m, the
 *   innermost 33.7 m and 14 m. These are the block's vents: where a layer
 *   grew, it is still lit.
 * - **Three lit hydrophone frills on the brow**, the "prominent sensor
 *   arrays": leaves of `sensor_frill_lit` 9.7 to 11.1 m from root to tip
 *   and 3.2 to 3.6 m across, rooted on the first layer and raised 0.4 to
 *   0.45 rad off it, tips aft and outboard — two to port, rooted at
 *   x = +50 and +43, and one to starboard at +47.
 * - **One pair of large fins at the widest station**, x = +8 (`finPair`,
 *   `leafFin`): each rooted 1.2 m inside the flank and 1.4 m under the
 *   axis, dipped 0.06 rad, its tip aft at x = −30. The starboard leaf runs
 *   42.1 m from root to tip, 13 m across its blade and 2.8 m across its
 *   stalk, and reaches 40.6 m off the keel; the port one is the same leaf
 *   at 0.9 of it — 37.9 m, 11.7 m and 2.5 m, to 38.4 m off the keel and
 *   x = −26.2. Each carries a ridge midrib.
 * - **The three torpedo hardpoints on the back**, seed launchers in the
 *   export's count and seeds (`seedLauncher`): `launcher_port_fwd` at
 *   x = +16 with five seeds, its sheath 10.9 m long, and
 *   `launcher_starboard` at −1 with five, 10.3 m, each over the band
 *   between the first vein and the second; `launcher_port_aft` at −14 with
 *   four, 9.2 m, between the keel and the first vein. No sheath touches a
 *   vein.
 * - **Two hydrophone fronds trailing astern**, the "fixed hydrophone
 *   masts", grown: `hydrophone_frond_s` and `_p`, slim leaves rooted on
 *   the tail stock at x = −41.6, 2.6 m off the keel, and running 23.5 m
 *   to the stern, 3.4 m across the blade and 1.6 m across the stalk, their
 *   tips 17 m apart with open water between them from the stock aft. Each
 *   carries a ridge midrib and a lit bud at its tip. They stand where a
 *   fluke would, and the hull has none.
 * - **Eleven buds**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs cruiser` read the baked
 * map on 3 December 2026: mirror 0.96; no waist; no forked reach; one part
 * a side standing 4 m clear, 21.8 m to port and 24.8 m to starboard;
 * nearest kin the Runner at 0.63; nearest size class the Corvette at 0.56,
 * the Light Scout at 0.47. ONE BAND DOES NOT HOLD: the nearest plan of all
 * is the Knights' Harvester at 0.65, with the Directorate's Submersible and
 * the Consortium's Caisson at 0.64, ahead of every Commune hull. A broad leaf
 * is nearer to another navy's broad hull than to its own navy's slim ones,
 * and the Commune's broad hulls — the Harvester, the Verger, the Acolyte,
 * the Lure, at 0.59 to 0.61 — are still pods with waists. A sweep of this
 * hull's own numbers (fins larger and smaller, the fronds splayed, the
 * beam a tenth either way, the widest station fore and aft) found nothing
 * that puts a Commune plan first without narrowing the body to 36 m, and
 * then only the 14 m Runner. So the beam stays at the 40 m the family was
 * sketched at, and the band waits on the kin (#2028's later instalments).
 * What the measure asks of the shape is in pelagia.mjs, over the builders:
 * a stalk under 3.9 m here (3 % of the length).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **Layers as nested leaves**, three, each a smaller copy of the body
 *   pushed forward, so the rings crowd toward the bow as a shell's do.
 * - **The vents are the veins.** The block lights "vents, sensor arrays
 *   and lit ports"; nothing grown has a grille, and a growth line that
 *   still glows is the Commune's own.
 * - **The masts trail.** A mast standing on the back is a line from
 *   above; grown as fronds from the tail stock they are the hull's plan
 *   feature, the one the Scout's swallow tail and the Corvette's fan are
 *   on theirs, and they are large parts by the law's count: 18 % of the
 *   length each, which with the two fins makes the four it allows.
 * - **Three frills, two to port**: under the three a flank at which the
 *   law reads a rank, and inside the outline all but their tips.
 * - **The launchers are smaller and on the back**: sheaths 9.2 to 10.9 m
 *   long where the export's were about 18 to 21.5 m and rolled out from
 *   the flanks. Their names and the frills' are the export's.
 * - **Starboard the larger, by a ninth**, the smaller drawn inside the
 *   larger's mirror image (`finPair`).
 * - **What went.** The keel lobe, the jaw pouch, the four crests, the
 *   dorsal blade, the peduncle and the two flukes; the six lit rings and
 *   four flank veins, which the three vein rings stand in for; the three
 *   point lights the export carried inside the hull, which no map and no
 *   audit ever saw.
 *
 * THE LIGHT. SIG 55 is the glow table's last band, "sustained glow from
 * vents, sensor arrays and lit ports": the three vein rings at 1.5; the
 * three frills at 0.9; and eleven buds at 1.6 — `bow_light` on the nose
 * and `tail_light` on the stock, seven lit ports of 0.6 m midway between
 * the first vein and the body's edge, four to port at x = +36, +26, +3 and
 * −26 and three to starboard at +31, +12 and −17, no two answering across
 * the keel, and one on each frond's tip. Every bud is seated half sunk on
 * the part under it (`lightBuds` `on`). The audit reads 273.8 m² facing up
 * from seventeen lit parts and names none; the bake reads a raw E of 61.23
 * against a target of 22.88 and applies ×0.373.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `pectoral_p`,
 * `hydrophone_frond_p`, `hydrophone_frill_port_*`, `launcher_port_*` and
 * `lit_port_p*` are at −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `facets.mjs` reads 67 rings on this hull and none
 * off the rule, and a median panel edge of 3.4 m in the band of 1.5 to 5.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

const L = 130;
const BOW = L / 2;
const STERN = -L / 2;
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const spore = pelagia.ink.sporePod();
const membrane = pelagia.ink.algaeMembrane();
const light = pelagia.ink.bioLight(1.6);
const vein = pelagia.ink.bioLight(1.5);
const frill = pelagia.ink.sensorFrillLit(0.9);

const root = new THREE.Group();
root.name = 'cruiser';

/** The body's knots, `[x, r]` stern first: a broad leaf, widest forward of amidships. */
const SQUASH = 0.32;
const TAIL = -45;
const KNOTS = [
  [TAIL, 3.2],
  [-41, 4.2],
  [-34, 8],
  [-22, 14],
  [-8, 18.3],
  [8, 20],
  [24, 19],
  [40, 15.5],
  [52, 10.5],
  [60, 5.5],
  [64, 2],
  [BOW, 0.05],
];
const PROFILE = pelagia.fairedProfile(KNOTS);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
const hullBack = (x, z) =>
  x < TAIL || x > BOW ? -Infinity : pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { name: 'hull', profile: PROFILE, squash: SQUASH, cut });

// "Large layered hull": three growth layers, each the body's own leaf drawn
// smaller and further forward, ridge and chitin turn about, each with a
// lit vein round the curve where it rises out of the layer under it.
const LAYERS = [
  { share: 0.84, bow: 59, squash: 0.3, lift: 2.6, skin: ridge },
  { share: 0.62, bow: 50, squash: 0.333, lift: 4.4, skin: chitin },
  { share: 0.4, bow: 41, squash: 0.4, lift: 6.1, skin: ridge },
];
let back = hullBack;
const RIMS = LAYERS.map(({ share, bow, squash, lift, skin }, i) => {
  const under = back;
  const layer = pelagia.mantle(
    root,
    { skin, vein },
    {
      name: `mantle_${i + 1}`,
      profile: PROFILE.map(([x, r]) => [bow - share * (BOW - x), share * r]),
      squash,
      lift,
      under,
      ring: { name: `vein_ring_${i + 1}`, r: 0.32 },
      cut,
    }
  );
  back = (x, z) => Math.max(under(x, z), layer.back(x, z));
  return layer;
});
const [RIM1, RIM2] = RIMS;

// One pair of large fins at the widest station, starboard the larger.
const FIN = { x: 8, y: -1.4, in: 1.2, t: 0.6, bevel: 0.25 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'pectoral',
    larger: 's',
    ratio: 0.9,
    root: [FIN.x, FIN.y, rAt(FIN.x) - FIN.in],
    tip: [-30, 37],
    width: 13,
    sweep: 0.2,
    stalk: { width: 2.8, length: 0.2 },
    t: FIN.t,
    bevel: FIN.bevel,
    dip: 0.06,
    midrib: { r: 0.4 },
    cut,
  }
);

// "Fixed hydrophone masts", grown: two slim fronds trailing astern from
// the tail stock, a lit bud at each tip.
for (const [side, sgn] of [
  ['s', 1],
  ['p', -1],
]) {
  pelagia.leafFin(
    root,
    { membrane, ridge },
    {
      name: `hydrophone_frond_${side}`,
      root: [-42, 0, sgn * 2.6],
      tip: [STERN, sgn * 8.5],
      width: 3.4,
      at: 0.45,
      sweep: 0.08,
      stalk: { width: 1.6, length: 0.1 },
      t: 0.4,
      bevel: 0.15,
      midrib: { r: 0.3, to: 0.92 },
      cut,
    }
  );
}
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['hydrophone_frond_s_tip', 0.55, { at: [-62, 1, 7.8], on: 'hydrophone_frond_s' }],
    ['hydrophone_frond_p_tip', 0.55, { at: [-62, 1, -7.8], on: 'hydrophone_frond_p' }],
  ],
});

// "Prominent sensor arrays": three lit hydrophone frills raised off the
// brow, two to port and one to starboard.
const frillAt = (name, x, z, tip, width, dip) =>
  pelagia.leafFin(
    root,
    { membrane: frill, ridge },
    {
      name,
      root: [x, back(x, z) - 0.2, z],
      tip,
      width,
      stalk: { width: 1.0, length: 0.08 },
      t: 0.3,
      bevel: 0.1,
      dip,
      cut,
    }
  );
frillAt('hydrophone_frill_port_1', 50, -4.5, [41, -10.5], 3.6, -0.45);
frillAt('hydrophone_frill_port_2', 43, -8.5, [35, -14], 3.2, -0.4);
frillAt('hydrophone_frill_starboard', 47, 6, [38, 12.5], 3.4, -0.45);

// Three seed launchers on the back, two to port and one to starboard, each
// centred in the band between two veins and touching neither.
const launcher = (name, x, z, length, seeds, roll) =>
  pelagia.seedLauncher(
    root,
    { sheath: ridge, seed: spore },
    { name, length, seeds, cut, at: [x, back(x, z) - 0.06 * length, z], rot: [roll, 0, 0] }
  );
const between = (x, inner, outer) => (inner(x) + outer(x)) / 2;
launcher('launcher_port_fwd', 16, -between(16, RIM2.rim, RIM1.rim), 8, 5, -0.3);
launcher('launcher_port_aft', -14, -between(-14, () => 0, RIM1.rim), 6.8, 4, -0.3);
launcher('launcher_starboard', -1, between(-1, RIM2.rim, RIM1.rim), 7.6, 5, 0.3);

// "Lit ports": buds along the shoulders, each midway between the outermost
// ring and the body's edge, no two answering across the keel.
const port = (name, x, sgn) => {
  const z = sgn * between(x, RIM1.rim, rAt);
  return [name, 0.6, { at: [x, hullBack(x, z) + 0.3, z], on: 'hull' }];
};
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['bow_light', 0.6, { at: [62, 3, 0], on: 'hull' }],
    port('lit_port_p0', 36, -1),
    port('lit_port_p1', 26, -1),
    port('lit_port_p2', 3, -1),
    port('lit_port_p3', -26, -1),
    port('lit_port_s0', 31, 1),
    port('lit_port_s1', 12, 1),
    port('lit_port_s2', -17, 1),
    ['tail_light', 0.6, { at: [-43, 3, 0.4], on: 'hull' }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'cruiser-pelagia.glb');
