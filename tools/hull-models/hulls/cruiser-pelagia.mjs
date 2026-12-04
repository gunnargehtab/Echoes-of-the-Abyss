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
 * leaf's nose is on the bow at +65 and the tail whip's point on the stern
 * at −65, 79.1 m across the fins' margins, 16.2 m from the keel to the
 * crown, 18.3 m to the top of the launchers' sheaths on it, 18.8 m to the
 * top of their seeds and 24.8 m to the lit tip of the main mast. 52 parts,
 * 12,312 triangles, seven materials: `chitin_hull`, `growth_ridge`,
 * `spore_pod`,
 * `algae_membrane`, `sensor_frill_lit` at its 0.9, and `bio_light` twice,
 * at the 1.6 and 1.5 the export burned its buds and its veins at.
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3): one
 * prong on the keel, the tail whip — no fluke, no fork, and no open water
 * on the keel astern. The Light Scout's stern forks to two points and the
 * Corvette's closes in one round.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the leaf**: a lathe through twelve knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.32 of its beam in
 *   height, 107 m from the nose at +65 to its own tail point at −42, 40 m
 *   across and 12.8 m deep where it is widest at x = +8, and closed to a
 *   point at both ends.
 * - **Three growth layers on its back**, `mantle_1..3`: the same leaf
 *   drawn at 0.89, 0.73 and 0.58 of its size with its nose at x = +59.5,
 *   +51 and +43, ridge and chitin turn about (`mantle`, `leafOn`). Each is
 *   sized so that its two tips stand at one height on the keel line of
 *   the layer under it and sunk 0.1 m below that, so it rises out of the
 *   back in a pointed leaf at the bow and at the stern alike. From above
 *   they are 95.4, 77.9 and 61.7 m long and 35.7, 29.1 and 23 m across,
 *   wholly inside the outline, and each stands 0.9, 1.3 and 1.2 m over
 *   the one under it at the most: the "large layered hull" is three steps
 *   in value and height, and none in the plan.
 * - **Three lit veins**, `vein_ring_1..3`: a tube of 0.32 m swept round
 *   the closed curve where each layer rises out of the one under it, its
 *   centre 0.1 m over that crossing — 95 m long and 34 m across, 78 m and
 *   28 m, 62 m and 23 m, about 3 m of back between one and the next
 *   abeam and 8 to 9 m on the keel. These are the block's vents: where a
 *   layer grew, it is still lit.
 * - **Three lit hydrophone frills on the brow**, the "prominent sensor
 *   arrays": leaves of `sensor_frill_lit` 16.1, 16.2 and 17.2 m from root
 *   to tip (12 to 13 % of the length, under the 15 % of a large part) and
 *   4.8 to 5.2 m across, rooted on the first layer and stood 0.55 to
 *   0.6 rad up off it, tips aft and outboard, 7.4 to 8.8 m over the axis.
 *   Two to port, rooted at x = +53 and +36, 17 m apart, and one to
 *   starboard at +46. All three lie inside the outline from above.
 * - **One pair of large fins at the widest station**, x = +8 (`finPair`,
 *   `leafFin`): each rooted 1.2 m inside the flank and 1.4 m under the
 *   axis, dipped 0.06 rad, its tip aft at x = −30. The starboard leaf runs
 *   42.1 m from root to tip, 13 m across its blade and 2.8 m across its
 *   stalk, and reaches 40.6 m off the keel; the port one is the same leaf
 *   at 0.9 of it — 37.9 m, 11.7 m and 2.5 m, to 38.4 m off the keel and
 *   x = −26.2. Each carries a ridge midrib.
 * - **The three torpedo hardpoints on the crown**, seed launchers in the
 *   export's count and seeds (`seedLauncher`), all inside the innermost
 *   vein: `launcher_port_fwd` at x = +22 with five seeds, its sheath
 *   13.6 m long; `launcher_starboard` at +9 with five, 13.06 m;
 *   `launcher_port_aft` at −4 with four, 11.42 m. Each lies along the
 *   skin under it, 5 to 5.6 m off the keel and rolled 0.2 rad outboard,
 *   its sheath standing 2.9, 2.7 and 2.4 m over the crown. No sheath
 *   touches a vein.
 * - **Two hydrophone masts standing on the crown**, the block's "fixed
 *   hydrophone masts" (`hydrophoneMast`): jointed ridge stalks on the keel
 *   line of the innermost layer, fore and aft of the launchers, each
 *   raked a little aft with a flared foot sunk 0.8 m into the crown.
 *   `hydrophone_mast_main` stands at x = −12, 2.3 m aft of the after
 *   launcher's sheath: 10 m along its stalk, raked 0.14 rad, so its top
 *   is 9.9 m over the crown under its foot and 1.4 m aft of it; a
 *   seven-sided stalk, 1.9 m across over its foot and 0.8 m at its top
 *   athwartships, 1.8 and 0.8 m fore and aft. `hydrophone_mast_fore`
 *   stands at x = +34, 5.2 m ahead of the forward launcher's sheath:
 *   7.5 m, raked 0.1 rad, its top 7.5 m over the crown and 0.75 m aft; a
 *   six-sided stalk, 1.3 and 0.6 m across athwartships, 1.5 and 0.7 m
 *   fore and aft. Each carries two lit joints at 0.4 and 0.72 of its
 *   height, beads of `sensor_frill_lit` with their poles on the stalk's
 *   axis, so each is round about the stalk: 2.25 and 1.68 m across
 *   athwartships on the main mast and 2.24 and 1.67 m fore and aft, 1.81
 *   and 1.37 m by 1.78 and 1.35 m on the fore. Each has a lit bud on its
 *   top, the hydrophone, of 0.7 and 0.6 m radius, the main mast's
 *   reaching 10.6 m over the crown under its foot. They are the tallest
 *   things on the hull, three and a half and two and a half times the
 *   tallest launcher sheath's height over the crown, and from above each is a
 *   mark under 4 m long on the keel line, inside the innermost vein.
 * - **One tail whip on the keel**, `tail_whip`: the leaf's own stalk drawn
 *   out astern (`twinedWhip`), a seven-sided lathe pressed to 0.6 of its
 *   beam and cut with a vertex on its crown, so it is the same either
 *   side of the keel; rooted inside the leaf and clear of it from
 *   x = −40.7, 3.3 m across there as cut and tapering through 24.3 m to a
 *   point on the stern. Two strands of it are grown twined round it,
 *   `whip_strand_1` and `_2`: ridge tubes 0.68 m thick wound round the
 *   stalk a half turn apart from x = −39.5, the first two and a quarter
 *   turns to −63 and the second one and a half to −54.5, each ending in a
 *   lit bud on the stalk's crown, the hull's stern lights. With the
 *   strands the prong is 4.2 m across at its root. The whip is the
 *   leaf's stalk and carries no sensor.
 * - **Eight more buds**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs cruiser` read the baked
 * map on 3 December 2026: mirror 0.95; no waist; no forked reach; one part
 * a side standing 4 m clear, 21.8 m to port and 24.7 m to starboard;
 * nearest plan the Commune's Runner at 0.66, its nearest kin; nearest
 * size class the Corvette at 0.52; the nearest of another navy's is the
 * Knights' Thurible at 0.64. The Runner is a 14 m craft and no sibling:
 * the Commune's other broad hulls are the Acolyte, the Verger and the
 * Harvester, all at 0.59. That was the reading until #2028's third
 * instalment rebuilt the Abyssal Submersible on this skeleton: it is
 * this hull's nearest plan now, at 0.80, and
 * hulls/abyssal-submersible-pelagia.mjs says what tells the two apart.
 * The Runner is still at 0.66. Of the other three the Verger and the
 * Harvester, rebuilt since, read 0.59, and the Acolyte, rebuilt last as
 * a seed with two pads, 0.60 (4 December 2026). The Chorister, a seed
 * with one pair of fins since the same change, reads 0.63 (0.626),
 * between the Runner and those three, and the dormant Thurible, a seed
 * with two pods since it, 0.62 (0.622). What
 * the measure asks of the shape is in pelagia.mjs, over the builders: a
 * stalk under 3.9 m here (3 % of the length).
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **Layers as nested leaves**, three, each a smaller copy of the body
 *   seated on the one under it, so the veins run round the leaf's margin
 *   like a shell's growth lines and the crown is one broad field.
 * - **The vents are the veins.** The block lights "vents, sensor arrays
 *   and lit ports"; nothing grown has a grille, and a growth line that
 *   still glows is the Commune's own.
 * - **The stern is one whip.** Two fronds forking astern were the Light
 *   Scout's swallow tail at another proportion, so the stern is one prong
 *   on the keel: the leaf's own stalk, with two strands of it twined
 *   round it as dressing and a stern light on each strand's end. The
 *   whip is a large part by the law's count, 19 % of the length, which
 *   with the two fins makes three of the four it allows.
 * - **The masts stand on the crown, two, on the keel line.** A mast
 *   stands and "fixed" is not towed, so they are upright stalks and not
 *   lines astern. From above an upright stalk is a mark inside the
 *   outline: it is no fin, leaf or frond, costs none of the four large
 *   parts, and leaves rule 3's stern alone. Two for the block's plural,
 *   fore and aft of the launchers and the after one the taller by a
 *   third, since grown things do not come in matched pairs; on the keel
 *   line, so the plan's mirror reads as it did. Jointed like a reed and
 *   lit at each joint and at the top, so that a camera looking down at
 *   55° sees a line of three lights standing off the back: an unlit ridge
 *   stalk against the dark crown was a thin shadow there.
 * - **Ten metres and seven and a half, not taller.** They stood 14.5 and
 *   10.5 m at first, and everything under "what the masts cost" was
 *   nearly twice what it is. At 10 and 7.5 m they still read as masts on
 *   the lit table from the side and the quarters; from the conn camera's
 *   55° the fore one is short, three lights and little stalk between
 *   them. The stalks were slimmed by a sixth with them, so a shorter mast
 *   is not a stump, and each joint is wider than the bud over it, so
 *   that all six lights show from straight above, where gate 3 measures.
 * - **What the masts cost**, each measured against this hull without
 *   them. The model's box is 24.8 m from keel to mast tip where it was
 *   19.1 m, and three readers measure by that box.
 *   The sprite's relight spreads its relief over the map's own height
 *   range (packages/frontend/src/game/bake.ts): that range is 25.3 m
 *   where it was 19.1 m, so the hull lies lower in it. The mean slope the
 *   light reads on the baked map is about three quarters of what it was
 *   (0.78 over the whole plan, 0.80 over its pixels that are not flat),
 *   which is how much softer the layers' steps are, and the mean of the
 *   rim wash term, 0.55 (1 − h)³, is 0.122 where it was 0.074. (At
 *   14.5 m: 29.8 m, about two thirds and 0.157.)
 *   The conn view centres a hull on its box (rosterModels.ts
 *   `normalise`), so the body hangs 2.8 m lower against the hull's own
 *   point than it did (5.2 m at 14.5 m).
 *   The bow lamp and the two floods hang a quarter of the beam under
 *   that point (searchlights.ts `bow`, `flood`), which was 10.2 m under
 *   the keel and is 7.3 m (5.0 m at 14.5 m). The mast lamp stands over
 *   the box's top (`mast`), so over the mast's tip: 5.8 m higher over the
 *   keel than it stood (10.5 m at 14.5 m).
 * - **Three frills, two to port**: under the three a flank at which the
 *   law reads a rank, each a small part, and all inside the outline.
 * - **The launchers are on the crown, and smaller**: sheaths 13.6, 13.06
 *   and 11.42 m long, 10.5, 10.0 and 8.8 % of the length, where the
 *   export's were about 18 to 21.5 m and rolled out from the flanks. A
 *   sheath is 6.4 m across and the bands between the veins are 3 m, so
 *   the crown is where one lies without crossing a vein. Their names and
 *   the frills' are the export's.
 * - **Starboard the larger, by a ninth**, the smaller drawn inside the
 *   larger's mirror image (`finPair`).
 * - **What went.** The keel lobe, the jaw pouch, the four crests, the
 *   dorsal blade, the peduncle and the two flukes; the six lit rings and
 *   four flank veins, which the three vein rings stand in for; the tail
 *   light, which the two strands' ends stand in for; the three point lights
 *   the export carried inside the hull, which no map and no audit ever
 *   saw.
 *
 * THE LIGHT. SIG 55 is the glow table's last band, "sustained glow from
 * vents, sensor arrays and lit ports": the three vein rings at 1.5; the
 * three frills and the masts' four joints at 0.9; and twelve buds at 1.6
 * — `bow_light` on the nose, seven lit ports midway between the first
 * vein and the body's edge, each a bud of 0.6 m radius, four to port at
 * x = +44, +14, −6 and −26 and three to starboard at +22, +4 and −17, no
 * two answering across the keel, one on each whip strand's end and one
 * on each mast's top. A bud on the hull or the whip is seated on the
 * part under it with its centre half its radius over the skin
 * (`lightBuds` `on`); a mast's is centred on its stalk's top. The audit
 * reads 412.2 m² facing up from 22 lit parts and names none; the bake
 * reads a raw E of 94.34 against a target of 22.88 and applies ×0.242.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `pectoral_p`,
 * `hydrophone_frill_port_*`, `launcher_port_*` and `lit_port_p*` are at
 * −z. The masts and the whip are on the keel.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list.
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

/**
 * The leaf's knots, `[x, r]` stern first: broad, widest forward of
 * amidships, and drawn in to a point at both ends. The body is this leaf
 * and every growth layer on it is this leaf again, smaller.
 */
const SQUASH = 0.32;
const TAIL = -42;
const LEAF = pelagia.fairedProfile([
  [TAIL, 0],
  [-40.5, 1.9],
  [-34, 7.2],
  [-22, 14],
  [-8, 18.3],
  [8, 20],
  [24, 19],
  [40, 15.5],
  [52, 10.5],
  [60, 5.5],
  [64, 2],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(LEAF, x);
const FACETS = cut.lathe(LEAF, { scale: [1, SQUASH, 1] });
const hullBack = (x, z) =>
  x < TAIL || x > BOW ? -Infinity : pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { name: 'hull', profile: LEAF, squash: SQUASH, cut });

// "Large layered hull": three growth layers, each the body's own leaf drawn
// smaller and further forward, ridge and chitin turn about, each with a
// lit vein round the curve where it rises out of the layer under it.
const LAYERS = [
  { bow: 59.5, squash: 0.31, skin: ridge },
  { bow: 51, squash: 0.31, skin: chitin },
  { bow: 43, squash: 0.32, skin: ridge },
];
let back = hullBack;
let aft = TAIL + 6;
const RIMS = LAYERS.map(({ bow, squash, skin }, i) => {
  const under = back;
  const { profile, lift } = pelagia.leafOn(LEAF, under, { bow, aft });
  const layer = pelagia.mantle(
    root,
    { skin, vein },
    {
      name: `mantle_${i + 1}`,
      profile,
      squash,
      lift,
      under,
      ring: { name: `vein_ring_${i + 1}`, r: 0.32 },
      cut,
    }
  );
  back = (x, z) => Math.max(under(x, z), layer.back(x, z));
  aft = layer.aft + 4;
  return layer;
});
const [RIM1] = RIMS;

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

// One prong on the keel: the leaf's stalk drawn out astern, two strands of
// it twined round it, each ending in a stern light.
const WHIP = [
  [STERN, 0],
  [-63, 0.4],
  [-56, 0.85],
  [-48, 1.3],
  [-41, 1.7],
  [-37.5, 1.7],
  [-35, 0],
];
pelagia.twinedWhip(
  root,
  { stalk: chitin, line: ridge, tip: light },
  {
    name: 'tail_whip',
    profile: pelagia.fairedProfile(WHIP),
    squash: 0.6,
    // Seven sides with one on the beam put the prong's centre off the keel.
    phase: -Math.PI / 2,
    r: 0.34,
    tipR: 0.55,
    lines: [
      { name: 'whip_strand_1', from: -39.5, to: -63, phase: 0.4, turns: 2.25 },
      { name: 'whip_strand_2', from: -39.5, to: -54.5, phase: 0.4 + Math.PI, turns: 1.5 },
    ],
    cut,
  }
);

// "Fixed hydrophone masts": two jointed stalks standing on the crown's
// keel line, fore and aft of the launchers, the after one the taller, each
// with two lit joints and a lit tip.
const mast = (name, x, height, r, tipR, rake) =>
  pelagia.hydrophoneMast(
    root,
    { stalk: ridge, joint: frill, tip: light },
    { name, at: [x, back(x, 0), 0], height, r, tipR, rake, cut }
  );
mast('hydrophone_mast_main', -12, 10, [1.0, 0.4], 0.7, 0.14);
mast('hydrophone_mast_fore', 34, 7.5, [0.8, 0.33], 0.6, 0.1);

// "Prominent sensor arrays": three lit hydrophone frills standing off the
// brow, two to port and one to starboard.
const frillAt = (name, [x, z], tip, width, dip) =>
  pelagia.leafFin(
    root,
    { membrane: frill, ridge },
    {
      name,
      root: [x, back(x, z) - 0.25, z],
      tip,
      width,
      stalk: { width: 1.4, length: 0.1 },
      t: 0.35,
      bevel: 0.12,
      dip,
      cut,
    }
  );
frillAt('hydrophone_frill_port_1', [53, -4.5], [39, -12.5], 5.2, -0.6);
frillAt('hydrophone_frill_port_2', [36, -12.5], [21, -18.5], 4.8, -0.55);
frillAt('hydrophone_frill_starboard', [46, 8], [31, 16.5], 5.2, -0.6);

// Three seed launchers on the crown, inside the innermost vein, two to
// port and one to starboard, each lying along the skin under it.
const launcher = (name, x, z, length, seeds, roll) => {
  const pitch = Math.atan((back(x + 3, z) - back(x - 3, z)) / 6);
  return pelagia.seedLauncher(
    root,
    { sheath: ridge, seed: spore },
    { name, length, seeds, cut, at: [x, back(x, z) + 0.04 * length, z], rot: [roll, 0, pitch] }
  );
};
launcher('launcher_port_fwd', 22, -5.4, 10, 5, -0.2);
launcher('launcher_port_aft', -4, -5, 8.4, 4, -0.2);
launcher('launcher_starboard', 9, 5.6, 9.6, 5, 0.2);

// "Lit ports": buds along the shoulders, each midway between the outermost
// vein and the body's edge, no two answering across the keel.
const port = (name, x, sgn) => {
  const z = (sgn * (RIM1.rim(x) + rAt(x))) / 2;
  return [name, 0.6, { at: [x, hullBack(x, z) + 0.3, z], on: 'hull' }];
};
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['bow_light', 0.6, { at: [62, 3, 0], on: 'hull' }],
    port('lit_port_p0', 44, -1),
    port('lit_port_p1', 14, -1),
    port('lit_port_p2', -6, -1),
    port('lit_port_p3', -26, -1),
    port('lit_port_s0', 22, 1),
    port('lit_port_s1', 4, 1),
    port('lit_port_s2', -17, 1),
  ],
});
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'cruiser-pelagia.glb');
