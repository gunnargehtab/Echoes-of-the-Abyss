/**
 * The Thurible, the Directorate's — the censer, 105 m (docs/units.md; the
 * Thurible block of docs/asset-prompts-3d.md Block 3, read with the
 * Directorate FACTION block and docs/factions.md "Silhouette law").
 *
 * "A horseshoe crab, segmented: a rostrum on the keel with a claw reaching
 * ahead of the head either side of it and open water between, the port
 * claw the crusher and the larger; then a broad domed head shield, the
 * widest plate, two unequal eyes on its shoulders, and five shell plates
 * behind it, each overlapped by the plate ahead and narrower than it, a
 * waist at every join, drawn down to a telson spike, so the plan is a
 * shield tapering to a tail by scallops; the charge rack let into the back
 * as open-topped cells in two ranks, each a round well with a hinged lid,
 * the lids standing open upward because up is the way this hull fires — a
 * rack, not a tube, and no cell faces forward; one small spine-gun off the
 * centreline ahead of the rack, laid forward, a spine on the crest of each
 * plate leaning to port and to starboard by turns, spines off the rims of
 * the last two plates at different stations each side, a rank of walking
 * limbs down each flank ahead of them, paired across the keel and folded
 * forward, standing clear of the shell, a ribbed pressure keel under all
 * of it. Dim: rows of photophores on the plates' flanks near their rims
 * in a pattern that repeats on neither side, the cells dark; nothing on
 * the hull flares when it fires, because the light and the 85 are the
 * charge's, above it."
 *
 * Accent: the crusher claw, `claw_p` — the port one of the pair and the larger.
 *
 * Redrawn (#2027, the first hull of #2023's rollout after the Corvette's
 * pilot, #2026). The model before it was built to the block as it then
 * stood, "a shield over a tail": two great plates over four small ones,
 * which the law's measure read as no waist, no reach and two limbs to
 * port, over the band like the Commune's Thurible. The block was amended to the law
 * first and this file answers the amended block; every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. The
 * horseshoe crab is the plan's *shape* — a shield, a tail, a spike — and
 * nothing here is an animal (docs/bestiary.md §3): it is six tergites.
 *
 * Metre-true at 105 m along +X, the hull axis at y = 0: the rostrum's
 * point is the bow at +52.5 and the telson's the stern at −52.5, 54.8 m
 * across the limb tips (55.3 on the bake, which boxes each part by its
 * uncut circle) and 25.2 m from the lowest keel rib to the top of the
 * tallest lid. 118 parts, 5,098 triangles, five materials:
 * the navy's `shell_violet`, `shell_black`, `horn_pale` and `weld_steel`
 * (`hullSkins`, #2248), and `biolight_crimson`.
 *
 * WHAT IT IS, from the bow:
 *
 * - **A rostrum on the keel**: a black five-sided point 17 m long, 2.7 m
 *   across from above at its base, which is 1.7 m inside the head's nose,
 *   its point 15.3 m ahead of the nose.
 * - **Two claws either side of it.** Each is a violet arm rooted in the
 *   head 9.5 m off the keel at x = +33.5, under its forward edge, splayed
 *   0.42 rad outboard to an elbow; a violet hand from the elbow, bent 0.25 back
 *   inboard and widening to its knuckle; and two pale fingers side by
 *   side on the knuckle, the outboard one fixed and dead ahead, the
 *   inboard one closing 0.1 on it (`claw`, `clawReach`). The crusher, to
 *   port, has a hand 8.6 m long and 7.6 m across from above on an arm
 *   2.5 m thick, and reaches x = +51.6; the cutter, to starboard, a hand
 *   7.0 m long and 5.3 m across on an arm 2.2 m thick, and reaches +50.6.
 *   Those are the parts as cut, on knuckle radii of 4.0 and 2.8 m. The
 *   head's nose is at +37.2, so the crusher stands 14.4 m ahead of it and
 *   the cutter 13.4 m, the hands 15.1 m apart with nothing between them
 *   but the rostrum.
 * - **The head shield**, `tergite_5`, black: an orb 31.8 m long, 41.7 m
 *   across and 17.2 m deep as cut, from x = +5.4 to +37.2, the widest
 *   plate and nearly twice the length of the next. It carries five of the
 *   seven cells, the gun, both eyes, the claws and two of the five limbs a
 *   side.
 * - **Five plates behind it**, `tergite_4..0`, violet and black turn about:
 *   orbs 16.6, 15.4, 14.3, 13.1 and 12.0 m long and 36.8, 34.1, 30.8, 26.8
 *   and 21.3 m across as cut. Each plate lies 7.0, 5.0, 4.6, 4.0 and 3.3 m
 *   under the plate ahead of it, and where two cross the plan draws in:
 *   the measure finds the five joins at x = +9.5, −2.0, −12.6, −22.8 and
 *   −32.3. Each plate, the head too, trails a pale lip at its join with
 *   the plate astern, plate 0's on the telson's root, `tergite_ridge_i`:
 *   an orb 0.64 of its plate's beam, 4.1 m long on the head and 2.2 to
 *   1.6 m on the five, inside the plan.
 *   The Dredge's raised ridge and not the Foundry hulls' sunk seam: on a
 *   series whose plates grow toward the bow the ridge is the only lip
 *   that shows, each standing out of the smaller plate behind it as a
 *   pale band, which is what "jointed" looks like at 4 px/m.
 * - **Two eyes on the head's shoulders**, pale: the port one 2.3 m across
 *   and 3.0 m tall as cut at (+29, −15), the starboard 1.8 m and 2.3 m at
 *   (+31.5, +12.6), five facets round.
 * - **The charge rack: seven cells in two ranks.** The starboard rank is
 *   three on the head at x = +29.3, +22.3 and +15.3, 7.1 m off the keel,
 *   and a fourth on plate 4 at +3.3, 6.3 m off it; the port rank two on
 *   the head at +25.8 and +18.8, 8.2 m off the keel, and a third on plate
 *   3 at −7.3, 6.7 m off it. Each is a steel collar 5.5 m across and 4 m
 *   tall, its foot 0.4 to 2.5 m inside the plate as cut and its top 1.5 to
 *   3.6 m proud of it; a black floor 4.3 m across, 1.2 m down the bore
 *   and 0.7 to 1.0 m above the plate at its centre, 0.18 m at the nearest
 *   under its footprint — a floor let in under a
 *   dome's crown is one the dome's own slope shows through on the uphill
 *   side, which the first run of the model before this one drew (#785);
 *   and a steel lid 5.4 m across standing open on a black hinge at the
 *   cell's after rim, a bar 1.45 m by 5.4 m from above (`chargeRack`).
 * - **One spine-gun**, to port: a steel barrel 5 m long and 1.1 m across,
 *   8.1 m off the keel in the port rank's line, its breech at x = +32.3 —
 *   0.25 m ahead of the foremost collar — and its muzzle at +37.3, half a
 *   metre past the head's edge; a black mount under the breech, its aft
 *   end inside the plate.
 * - **Six dorsal spines**, black, one on the crest of each plate 1.6 m
 *   ahead of its centre: 8.0 m long on the head down to 5.3 m on the last
 *   plate, leaned 33° aft and outboard, to starboard on the head and on
 *   plates 3 and 1 and to port on plates 4, 2 and 0.
 * - **Five limbs a side**, `limb_s0..4` and `limb_p0..4`, black, paired
 *   across the keel: two on the head, rooted at x = +25 and +14.5, and one
 *   each on plates 4, 3 and 2 at the plate's widest station. Each is 9 m
 *   long, 2.3 m across at the root and 1.3 m at the tip from above (five
 *   sides on radii of 1.2 and 0.7 m), level at y = −2, swept 0.5 rad
 *   forward and reaching 8.8 m of beam, its root sunk 1.2 m into the flank
 *   (`limbs`, the Chorister's rule, the one pair the navy allows).
 * - **Four marginal spines**, `rim_spine_*`, black, on the two plates that
 *   carry no limb: 5 m long on plate 1, leaving the rim at x = −26.0 to
 *   starboard and −27.6 to port, and 4.4 m on plate 0, at −35.2 to port
 *   and −36.8 to starboard, raked 0.6 rad aft (`rimSpines`). The plan
 *   reads them 2.5 to 3.3 m clear of the body, so the measure does not
 *   count them as limbs.
 * - **A ribbed keel**: a black eleven-sided spar 65 m long from x = +27 to
 *   −38, 6.0 m across from above and 7.5 m deep at its fore end, its
 *   underside at −8.8, with seven steel ribs round it, the lowest at −9.3.
 * - **The telson**: a black five-sided spike 14 m long, 4.7 m across at
 *   its base inside the last plate, 10.5 m of it astern of the plate and
 *   its point the stern.
 * - **Twelve photophore marks**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs thurible` read the baked
 * map on 3 December 2026: mirror 0.96; five waists of 26, 24, 25, 26 and
 * 27 % stern to bow, every join inside the middle 70 % of the length;
 * forked reach 12 %; five limbs a side standing 5.3 to 7.7 m clear;
 * nearest plan the Directorate Harvester until #2027 redrew that hull,
 * which leaves the Dredge, redrawn since too, the nearest; then the
 * Succentor, the Treble, the Chorister since #2027 redrew it and the
 * Verger, with the Corvette far under; the first plan of another navy
 * the Consortium's Acolyte since #2029 redrew it, then its Freighter, and
 * its Caisson no longer since #2030 redrew that hull. The
 * Commune's Thurible, which this file's
 * model used to match closely, reads far under the band.
 * `node tools/hull-models/plans.mjs thurible` reads the nearest plan live.
 * Four things the measure asks of the
 * shape, which a later edit can break without any part looking wrong:
 *
 * - A part 3.15 m thick or more (3 % of the length) is read as body. The
 *   limbs are 2.3 m across and the arms 2.5 and 2.2 m, so the hands are
 *   joined to the head by those arms alone and stripped with them.
 * - The reach is forked only while nothing on the keel ahead of the head
 *   is body. The rostrum is 2.7 m across at its thickest, so it is
 *   stripped too and the keel between the claws reads as open water.
 * - The limbs are counted only from 4 m clear. The second pair roots
 *   where the head has drawn in and reads 5.3 and 5.6 m; the marginal
 *   spines are kept under 4 m so the tail does not read as two more pairs.
 * - The nearest plan is a Directorate hull, ahead of the Consortium's
 *   Acolyte and its Freighter. The
 *   first build's taper was steeper, and it read as near the Commune's
 *   Cruiser as the Directorate Harvester: the plates were drawn fuller
 *   for it.
 *
 * WHAT THE BLOCK DID NOT SAY — decided here:
 *
 * - **Six plates, and their sizes.** The block gives a head and five
 *   plates and no measure. The head is 33 m of orb on a 43 m beam, the
 *   five 17.2 down to 12.4 m long on beams of 38 down to 22 m, as drawn.
 *   The second build drew six plates alike and read on the lit sheet as a
 *   pillbug; a head nearly twice the length of the next plate is what
 *   keeps "shield" in the plan.
 * - **The crusher is to port**, as the Corvette's is (#2026).
 * - **The lip is the Dredge's ridge, moved**, as on the Corvette:
 *   `tergites` draws a `'ridge'` at 0.75 of the half-length aft and 0.92
 *   of the beam, which fills the waist in plan. Here it is at 0.72, where
 *   the plates cross, and 0.64 of the beam, so the join shows as a pale
 *   band in value and as a notch in the outline.
 * - **Five limbs a side, two of them on the head.** The law asks three
 *   standing 4 m clear. An earlier build stood four on the plates behind
 *   the head and left the head bare, which is a third of the hull's
 *   flank; this one roots two on the head and one on each of the next
 *   three plates. The last two plates carry the marginal spines instead:
 *   a pair of 9 m limbs is nearly a 21 m plate's own width again.
 * - **Where the limbs and the spines went.** The block before #2027 asked
 *   for "spines off the shield's rim at different stations each side" and
 *   "folded walking limbs", which the model drew under the shield. The law
 *   pairs the limbs across the keel and stands them clear, so the unpaired
 *   stations moved to the crest spines, port and starboard by turns, and
 *   to the marginal spines, 1.6 m apart across the keel on each plate.
 * - **The rack follows the plates.** Seven cells as before — the stat is
 *   a cooldown, not a magazine. Five are on the head at a 7 m pitch, the
 *   port rank half a pitch aft of the starboard, so no cell answers
 *   another across the keel; the sixth and seventh are on plates 4 and 3,
 *   one a side, each on the middle of its plate's deck: the run between
 *   two lips is 8.3 m there, room for one 5.5 m collar in a rank. The
 *   ranks stand at 0.33 and 0.38 of the half-beam. The collars are sunk
 *   1.8 m (`chargeRack` `sink`): at the rule's 1.2 two of them showed
 *   0.1 and 0.2 m of daylight under the downhill edge on the plates as
 *   cut.
 * - **The gun points forward, as it did.** The block before #2027 said
 *   "no muzzle faces forward" of the rack, with the gun's barrel forward
 *   on the model; the block now says so: "no cell faces forward" and the
 *   gun "laid forward". The gun is 5 m where the model before it had
 *   8 m, so that its breech clears the foremost collar and its muzzle
 *   ends half a metre past the head's edge; its mount is set 1.25 m under
 *   the barrel, not `spineGun`'s 0.2, because the plate falls 2 m across
 *   the mount's footprint there.
 * - **The telson is a spike, point aft.** The navy's `telson` is a blunt
 *   cone, base at the stern; the block says "telson spike" and a plan
 *   that tapers to a tail ends in a point, so it is one `spineRank` spine
 *   laid along the keel.
 * - **Which eye is the larger.** The block says two, unequal, on the
 *   head's shoulders: the port one, on the crusher's side. The four marginal spines, which the block asks
 *   for, are what bring the hull's unlit panels from a median edge of
 *   3.3 m to 2.5 m, inside the navy's 1 to 3 m; the eyes move it 0.01 m.
 * - **Pale where it bites, black where it does not.** Lips, fingers and
 *   eyes are `horn_pale`; rostrum, limbs, spines, keel and telson are
 *   `shell_black`; the rack and the gun are `weld_steel` over black
 *   (#2248). Nothing on the hull but its lamps is a colour a lamp could be.
 *
 * THE LIGHT. "Dim: rows of photophores on the plates' flanks near their
 * rims in a pattern that repeats on neither side, the cells dark": twelve
 * marks, each a rank of three points 0.62 m square and 1.26 m apart since
 * #2248 (`pointRank`), where a pad 1.4 m square stood, seven down the
 * starboard side and five down the port. To starboard two are on the head and one on each
 * plate behind it; to port one is on the head and one on each of plates 4
 * to 1. Each lies on its plate's own facet at 0.7 of the flank's
 * half-beam at its station (`photophores` `rest`, kit.mjs `seat`), tilted
 * 17 to 28° off level, on an upward face, since the maps look straight
 * down (docs/models-plan.md §3.2 rule 5). "Near their rims" is as near the
 * rim as a mark can lie flat: at 0.8 the facet under it is the plate's
 * steep third band, about 50° off level, which the map draws at two
 * thirds the size and the conn view's camera, looking from +Z at 55°, sees
 * nearly edge-on on the port side.
 *
 * Unpaired, and measured so: the starboard marks stand at x = +27.5,
 * +17.5, +6.2, −5.0, −15.0, −25.3 and −34.5, the port at +22.5, +0.5,
 * −10.2, −19.6 and −29.8. Every port mark is between two starboard
 * stations, 4.5 to 5.7 m from each, and the port side has none between
 * +22.5 and +0.5, where the starboard has two. `photophores` `apart`
 * refuses any pair closer than 4 m across the keel.
 *
 * The light audit reads 14.0 m² facing up at 1.7 times the strength, none
 * hidden and none floating. The bake at E(16) = 1.41 read raw E = 3.95 and
 * dimmed it ×0.357 (`tools/hull-maps/models.mjs`, sig 16). As pads they read
 * 24.4 m² at 1, 6.90 and ×0.204. Nothing else is lit.
 *
 * THE SIDES. Port is −z: the bow is on +X and Y is up, so +z is starboard
 * (kit.mjs `bothSides`, #642). `claw_p`, `limb_p*`, `cell_p*`, `eye_p`,
 * `rim_spine_p*` and `photophore_p*` are all at −z, and so is the gun.
 *
 * FACETS (#919). One facet edge of 2 m on odd counts, five to fifteen
 * (docs/asset-prompts-3d.md Block 2c; directorate.mjs `cut`), asked in
 * metres and settled on each part as placed: the six plates and their
 * lips fifteen round and seven down; the crusher's hand thirteen and the
 * cutter's nine; the keel eleven, its ribs thirteen, eleven and nine round
 * a five-sided tube; the lids nine and the wells seven; the arms, the
 * fingers, the limbs, the spines, the rostrum, the telson, the gun and the
 * hinges five; the eyes five by three. `node tools/hull-models/facets.mjs
 * directorate --parts` names no ring of this hull, and reads its unlit
 * panels at a median edge inside the navy's 1 to 3 m.
 *
 * Every part comes from `factions/directorate.mjs` as it stood: nothing
 * was added to it or to kit.mjs for this hull.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 105;
const BOW = L / 2;
const STERN = -L / 2;
// The Listening's facet rule for a hull drawn in metres (directorate.mjs `cut`, #919).
const cut = directorate.cut();

/**
 * The carapace, stern first: `[x, half-length, half-height, half-beam]`,
 * the scales the orbs are drawn at (hulls/precentor.mjs). Six plates
 * growing toward the bow, the head shield the last and the widest.
 */
const SEGMENTS = [
  [-36, 6.2, 4.2, 11],
  [-26.8, 6.8, 5.2, 13.8],
  [-17.1, 7.4, 5.9, 15.9],
  [-6.8, 8, 6.5, 17.6],
  [4.2, 8.6, 7, 19],
  [21.5, 16.5, 8.6, 21.5],
];
const HEAD = SEGMENTS.length - 1;

/**
 * The trailing lip: the Dredge's ridge (`TERGITE_RIDGE`) moved to the join
 * and drawn inside the plan — 0.64 of the beam where the plate itself is
 * 0.69 — so it marks the waist in value and does not fill it (the
 * Corvette's rule, #2026).
 */
const RIDGE = { at: -0.72, size: [0.13, 0.8, 0.64], lift: 0.4 };

/** Where the shell's crown is at `(x, z)`, lips included, and its flank at `(x, y)`. */
const crown = (x, z) => directorate.tergiteCrown(SEGMENTS, x, z, RIDGE);
const rim = (x, y) => directorate.tergiteFlank(SEGMENTS, x, y, RIDGE);
const PLATES = SEGMENTS.map((_, i) => `tergite_${i}`);
const SHELL = SEGMENTS.flatMap((_, i) => [`tergite_${i}`, `tergite_ridge_${i}`]);

/**
 * A plate's deck, `[aft, fore]`: the run of its back between its own lip
 * and the lip of the plate ahead, which is where a cell can be let in. The
 * head's runs to its nose.
 */
const lipOf = (i) => {
  const [x, sx] = SEGMENTS[i];
  const at = x + RIDGE.at * sx;
  return [at - RIDGE.size[0] * sx, at + RIDGE.size[0] * sx];
};
const deck = (i) => [lipOf(i)[1], i === HEAD ? SEGMENTS[i][0] + SEGMENTS[i][1] : lipOf(i + 1)[0]];

const { violet, black, horn, steel } = directorate.hullSkins();
const LIGHT = directorate.pointRank({ size: 1.4, shell: SEGMENTS });
const crimson = directorate.ink.biolightCrimson(LIGHT.strength);

const root = new THREE.Group();
root.name = 'directorate_thurible';

// Six plates, violet and black turn about from the stern, each trailing a
// pale lip at its join with the plate astern.
directorate.tergites(root, { violet, red: black, black, lip: horn }, {
  segments: SEGMENTS,
  lip: 'ridge',
  ridge: RIDGE,
  cut,
});

// The rostrum's point is the bow at +52.5; its base is inside the head.
directorate.rostrum(root, black, { tip: BOW, r: 1.5, length: 17, cut });

// The telson: a spike from inside the last plate, its point the stern.
const TELSON = 14;
directorate.spineRank(root, {
  name: 'telson',
  spines: [['spike', black, 2.6, TELSON, [STERN + TELSON, 0, 0], [-1, 0, 0]]],
});

// The claws, each by its own joints (`clawReach`): the crusher to port and
// the cutter to starboard, either side of the rostrum.
const CLAWS = {
  p: {
    shoulder: [33.5, -1, 9.5],
    arm: { r: [1.3, 1.15], length: 7.5, splay: 0.42 },
    hand: { r: [1.3, 4.0], length: 7.5, bend: 0.25 },
    fixed: { r: 2.0, to: 51.6 },
    dactyl: { r: 1.6, length: 4.8, close: -0.1 },
  },
  s: {
    shoulder: [33.5, -1, 9.5],
    arm: { r: [1.15, 1.0], length: 7, splay: 0.42 },
    hand: { r: [1.15, 2.8], length: 6.2, bend: 0.25 },
    fixed: { r: 1.4, to: 50.6 },
    dactyl: { r: 1.1, length: 5.2, close: -0.1 },
  },
};
for (const side of ['p', 's'])
  directorate.claw(
    root,
    { steel: violet, black, tip: horn },
    { side, name: `claw_${side}`, ...directorate.clawReach(side, CLAWS[side]), cut }
  );

// The limb ranks: five a side, two pairs on the head and a pair on each of
// the three plates behind it, at the plate's widest station. `limbs` takes
// a limb's centre and asks the flank half a length back along the fold, so
// each centre is set that far ahead of its root.
const LIMB = { length: 9, fold: 0.5 };
const LIMB_ROOTS = [25, 14.5, SEGMENTS[4][0], SEGMENTS[3][0], SEGMENTS[2][0]];
directorate.limbs(root, black, {
  xs: LIMB_ROOTS.map((x) => x + (LIMB.length / 2) * Math.sin(LIMB.fold)),
  y: -2,
  rim,
  sink: 1.2,
  r: [1.2, 0.7],
  ...LIMB,
  cut,
});

// The charge rack: seven cells in two ranks. Five on the head at one
// pitch from the first clear of its lip, the port rank half a pitch aft of
// the starboard; then one to starboard on plate 4 and one to port on plate
// 3, each on the middle of its deck, the ranks drawing in with the plates.
const RANK = { s: 0.33, p: 0.38 };
const CELL = 2.8;
const PITCH = 7;
const cell = (side, i, x = (deck(i)[0] + deck(i)[1]) / 2) => ({ side, x, z: RANK[side] * SEGMENTS[i][3] });
const FIRST = deck(HEAD)[0] + CELL + 0.7;
directorate.chargeRack(root, { steel, black }, {
  crown,
  cells: [
    cell('s', HEAD, FIRST + 2 * PITCH),
    cell('s', HEAD, FIRST + PITCH),
    cell('s', HEAD, FIRST),
    cell('s', 4),
    cell('p', HEAD, FIRST + 1.5 * PITCH),
    cell('p', HEAD, FIRST + 0.5 * PITCH),
    cell('p', 3),
  ],
  r: CELL,
  sink: 1.8,
  cut,
});

// "One small spine-gun off the centreline ahead of the rack": on the head,
// in the port rank's line, its breech 0.25 m ahead of the foremost collar
// and on the shell. The plate falls 2 m across the mount's footprint here,
// so the mount is set 1.25 m under the barrel, not the rule's 0.2: its aft
// end is in the plate, its low corner on it, and the barrel lies in its top.
const GUN = { breech: FIRST + 2 * PITCH + CELL + 0.2, length: 5, z: -RANK.p * SEGMENTS[HEAD][3] };
GUN.y = crown(GUN.breech, GUN.z) + 0.4;
directorate.spineGun(
  root,
  { steel, black },
  {
    x: GUN.breech + GUN.length / 2,
    y: GUN.y,
    z: GUN.z,
    r: [0.6, 0.45],
    length: GUN.length,
    mount: { x: GUN.breech, y: GUN.y - 1.25 },
    cut,
  }
);

// The ribbed pressure keel, from under the head's shoulders to the last plate.
directorate.keel(root, black, {
  x: -5.5,
  y: -5,
  radii: [3.8, 2.4],
  length: 65,
  ribs: { count: 7, mat: steel, tube: 0.35, proud: 0.25, inset: 3 },
  cut,
});

// A spine on the crest of each plate, leaning aft and to port and starboard by turns.
directorate.spineRank(root, {
  name: 'dorsal_spine',
  on: PLATES,
  spines: SEGMENTS.map(([x, , , sz], i) => {
    const side = i % 2 ? 1 : -1;
    const z = side * 0.05 * sz;
    const sx = x + 1.6;
    const length = 2.4 + 0.26 * sz;
    return [i, black, 0.9, length, [sx, crown(sx, z), z], [-0.5, 0.84, 0.2 * side]];
  }),
});

// Marginal spines off the last two plates' rims, where no limb stands: one
// a side on each, raked aft, the two of a plate at different stations.
const MARGIN = 0.8;
directorate.rimSpines(root, black, {
  rim,
  spines: [
    { side: 's', x: SEGMENTS[1][0] + MARGIN, length: 5 },
    { side: 'p', x: SEGMENTS[1][0] - MARGIN, length: 5 },
    { side: 'p', x: SEGMENTS[0][0] + MARGIN, length: 4.4 },
    { side: 's', x: SEGMENTS[0][0] - MARGIN, length: 4.4 },
  ],
  r: 0.9,
  rake: 0.6,
  cant: 1.05,
  sink: 0.8,
});

// Two eyes on the head's shoulders, the port one the larger.
directorate.eyes(root, horn, {
  cut,
  eyes: [
    ['eye_p', 1.5, { at: [29, crown(29, -15) - 0.2, -15] }],
    ['eye_s', 1.15, { at: [31.5, crown(31.5, 12.6) - 0.2, 12.6] }],
  ],
});

// The photophores: seven to starboard and five to port, each three points named by its
// station and laid at 0.7 of the flank's half-beam there (the header).
const at = (name, x, side, share = 0.7) => [name, x, 12, (side === 'p' ? -1 : 1) * share * rim(x, 0)];
directorate.photophores(root, crimson, {
  spots: [
    at('photophore_s0', 27.5, 's'),
    at('photophore_s1', 17.5, 's'),
    at('photophore_s2', 6.2, 's'),
    at('photophore_s3', -5, 's'),
    at('photophore_s4', -15, 's'),
    at('photophore_s5', -25.3, 's'),
    at('photophore_s6', -34.5, 's'),
    at('photophore_p0', 22.5, 'p'),
    at('photophore_p1', 0.5, 'p'),
    at('photophore_p2', -10.2, 'p'),
    at('photophore_p3', -19.6, 'p'),
    at('photophore_p4', -29.8, 'p'),
  ],
  points: LIGHT,
  rest: SHELL,
  apart: 4,
});

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'thurible-directorate.glb');
