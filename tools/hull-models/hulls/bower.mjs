/**
 * The Bower — the Commune's anchor, 105 m (docs/units.md, "The line hulls,
 * and the anchor"; the Bower block of docs/asset-prompts-3d.md Block 3,
 * read with the Commune's FACTION block and docs/factions.md "Silhouette
 * law"; #787, off #540 Phase 4).
 *
 * "The anchor a swarm forms around, 105 m — a Spore Veil with a drive:
 * slow, quiet, no gun, and stationary for 30 s it grows out a cloud at
 * half the Veil's radius, 175 m, that suppresses everything inside it,
 * itself included, and it is a nursery for Spinner magazines within 300 m
 * whether it is moving or not (SIG 10 idle, 16 cruise, 45 grown out and
 * heard at 18; HYD 40, 5 grown out; no weapon; 620 hull; 40 m/s; PR 1; 360
 * nodules). The Veil Mother's bed with a drive: a broad low grown body, an
 * oval in plan and the broadest hull the Commune has grown as one body,
 * drawn down astern to the stock its fluke grows from; four broad lobes
 * grown out from its edge on narrow stalks and trailing aft, two a flank
 * at two stations, the longer of each pair on the other side from the last
 * — starboard forward, port aft; a blunt grown nose; and a broad short
 * muscle-drive fluke astern. Paired gill organs let into the back along
 * each flank with vent slits, exhaling the haze; slender spore stalks
 * standing off the back in a swaying rank, as the Veil's do; and the
 * nursery low along each flank — brood pouches showing through the shell
 * as rows of paler nubs, where a Spinner's mine regrows. No gun, no arm,
 * no sac, no bloom-bed: this is the Veil's own bed and not the Sower's
 * leaf, and nothing on it points at anything. The model is the hull grown
 * out — lobes spread, stalks standing, gills open and the haze rising —
 * which is the state it anchors in; under way the lobes fold in over the
 * bed, the stalks lie flat along the back, the gills close, and it is a
 * seed again. Nearly black at rest, navigation marks only; under way a dim
 * breathing line around each gill; grown out, sustained glow — the
 * breathing lines lit around the gills, the stalk tips lit, the brood nubs
 * faint along the flanks — and all of it seen through its own haze,
 * because the 45 is heard as 18 and the cloud is what does that: fog over
 * the light, never less light, and the haze is drawn around the hull and
 * not on it."
 *
 * Accent: the starboard forward lobe, `fore_lobe_s`, and the port after lobe, `aft_lobe_p` — each tip drawn out aft past its partner's.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). The hull #787 built to
 * this block was a superellipse table with nine lobes half buried in its
 * rim, alternating a side at a time: a scalloped edge all round, which is
 * the bristled edge the law refuses, and a filled plan whose nearest was
 * another navy's, the Consortium's Bulwark at 0.82. The block moved in two
 * clauses, which "THE BLOCK CHANGED" gives; every number below is a shape
 * decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true at
 * 105 m along +X, the bed's axis at y = 0: the nose's pole is on the bow
 * at +52.5 and the fluke's two points on the stern at −52.5, 75.6 m
 * across the lobes' margins and 21.6 m from the keel to the tallest
 * stalk's tip. 131 parts, 8,414 triangles, six materials: `chitin_hull`,
 * `growth_ridge`, `algae_membrane`, `spore_pod`, `bio_vein_unlit` and
 * `bio_light`. Built in its state, as docs/models-plan.md §3.5 says a
 * stated hull is: the lobes spread, the stalks standing, the gills open.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over the back by a ray down onto the body.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the bed**: a lathe through sixteen knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.19 of its beam in
 *   height. 95.3 m from its own bow at +52.3 to its tail point at −43,
 *   52.0 m across and 9.9 m deep where it is fullest at x = +14, closing
 *   bluntly forward as an ellipse does and drawn down aft, from x = −20,
 *   to a stock 8 m across at −26. An oval, and the broadest body the
 *   Commune has grown: the Sower's `bloom_bed` is 51.2 m, the Cruiser's
 *   leaf 40 m and the Harvester's pod 22.4 m.
 * - **The nose**: `grown_nose`, a cap of ridge grown over the bed's bow.
 *   Its root is 1.6 m inside the skin at x = +38.6; from +40.6 forward
 *   its knots are the bed's own 0.18 m further out, it stands up to
 *   0.56 m over the bed's back, and its pole is the bow.
 * - **Four lobes in two pairs** (`finPair`, `leafFin`), `fore_lobe_*` at
 *   x = +18 and `aft_lobe_*` at −8: each a leaf of ridge 10 m across on a
 *   stalk 2.6 m across, rooted 2 m inside the rim and 0.4 to 1.6 m inside
 *   the skin, running 19 m aft and 11 m out, with a chitin midrib. All
 *   four are one leaf. The forward pair's port lobe ends at x = −1.0 and
 *   its starboard one is drawn out to −9.8; the after pair's starboard
 *   lobe ends at −27.0 and its port one is drawn out to −35.8. They reach
 *   37.6 to 38.0 m off the keel forward and 33.5 to 33.9 m aft.
 * - **Four gill organs let into the back**, two a flank and none opposite
 *   another: starboard at x = +22 and −4, port at +9 and −13
 *   (`gillOrgan`). Each is the Spore Veil's own organ at a hull's size, a
 *   membrane mound 12.4 by 8.8 m sunk a metre into the back with four
 *   vent slits and a clad breathing line beside each.
 * - **Six spore stalks** standing off the back, 7.3 to 11.7 m, each its
 *   own height and lean, weaving across the keel line from x = +30 to
 *   −23.5 (`sporeStalk` at ×5). Their tips are clad.
 * - **The nursery**: twelve brood pouches, seven to starboard and five to
 *   port, 1.0 to 1.8 m, half sunk in the bilge at 0.88 of the beam
 *   (`broodNubs`). All lie inside the bed's outline from above, so the row
 *   reads in the conn view and not on the chart.
 * - **Forty-three algae mats** over the back in ridge, 1.2 to 2 m
 *   (`grownNubs`), in colonies clear of the organs, the stalks' feet, the
 *   marks and the nose.
 * - **The tail**: `tail_stock`, a round root of ridge 29.6 m long, 6.8 m
 *   across and 4.0 m deep, its head buried in the bed and its length
 *   lying inside the bed's own flat stock from above; and `drive_fluke`,
 *   one membrane plate lying flat off it, a shallow fork 32.1 m across
 *   and 11.8 m long, its root 0.73 m inside the stock at x = −40.7.
 * - **Four marks**, buds of 0.8 to 0.95 m: on the nose at x = +41.6, on
 *   the starboard back at +10, on the port back at −8 and on the stock at
 *   −33. None is opposite another and none is on the keel line.
 *
 * THE PLAN (`node tools/hull-models/plans.mjs`, off the baked map): mirror
 * 0.94, fill 0.52, no waist. The nearest plan is the Sower's at 0.74, its
 * own navy's and a hull a player fields. The nearest of another navy's is
 * the Consortium's Thurible at 0.67, a dormant variant, and the nearest a
 * player fields the Bulwark at 0.66, where it was the nearest of all at
 * 0.82. Read in 2D against the live roster before a part was built: an
 * oval with single lobes alternating a side at a time mirrored 0.78 to
 * 0.84, under the band's 0.85, since a lobe with no partner costs the
 * mirror its whole area; two pairs with the longer lobe alternating
 * mirrored 0.94.
 *
 * THE BLOCK CHANGED, and why (#2028). It asked for an edge "made of
 * overlapping lobes that alternate a side at a time" and put the nursery
 * "under the lobes along each flank". An edge made of lobes is the
 * bristled edge docs/factions.md's Commune rule refuses, and lobes that
 * alternate one at a time cannot mirror (THE PLAN). So the block now asks
 * for "four broad lobes grown out from its edge on narrow stalks and
 * trailing aft, two a flank at two stations, the longer of each pair on
 * the other side from the last — starboard forward, port aft", for a bed
 * "drawn down astern to the stock its fluke grows from", and for the
 * nursery "low along each flank". The lobes stay, as the brief the hull
 * was given says they must, and the rhythm is still an alternation: it
 * is the longer lobe that changes sides. Nothing else in the block moved.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The bed is a lathe now.** #787 drew it as a `grownBody` table
 *   because a pressed circle "cannot be an oval in plan"; it can, since a
 *   lathe's plan is its profile, and the faired profile gives the one
 *   smooth outline the law asks for.
 * - **The lobes are leaves of ridge, not membrane.** The block keeps this
 *   hull "nearly black at rest", and four membrane leaves 10 m across
 *   would be the palest things on it (THE VALUE).
 * - **The nose is a cap on the bed** and not a second body standing out
 *   of it, so the bow is one round.
 * - **The stock is two parts.** The bed is 0.19 of its beam deep, so its
 *   own stock is 1.5 m thick; the round `tail_stock` is the muscle, and
 *   what the fluke's root is buried in.
 * - **No haze on the hull** (#787): `gillOrgan` is passed none, since
 *   "the haze is drawn around the hull and not on it".
 * - **The stalks' scale** (#787): `sporeStalk`'s rule is absolute in its
 *   own frame, so the rank is taken to a hull's size by the frame's ×5.
 * - **Four marks** (#787): the band's "navigation marks only" leaves the
 *   count to the hull, and four of these sizes put the bake's gain under
 *   1, dimming rather than lifting (THE LIGHT).
 * - **Nothing points at anything.** No gun, no arm, no sac, no bloom-bed.
 * - **What went.** The nine `edge_lobe_*`; the table and its formula; the
 *   nose as a lathe 14.5 m long standing 6 m out of the bow.
 * - **What moved, declared.** The bed's part is `bed` where it was
 *   `hull`. The four marks keep their names and are buds where they were
 *   boxes: `nav_bow` at x = +41.6 where it was at +38.1, `nav_tail` on
 *   the stock at (−33, z −0.9) where it was on the fluke at (−46, −4),
 *   the two beam marks where they were. The gill organs are at x = +22,
 *   +9, −4 and −13 where they were at +22, +9, −14 and −25, and the last
 *   stalk at −23.5 where it was at −29: the bed is drawn down from −20.
 *   The pouches are at 0.88 of the beam where they were at 0.93, and
 *   sixteen of the mats moved onto the bed that is left.
 * - **What it cost, declared.** 131 parts where there were 131 and 8,414
 *   triangles where there were 6,078, the bed's 1,920 and the leaves'
 *   being most of the rise. It is 75.6 m across where it was 58.2 m,
 *   0.72 of its length where it was 0.55. The generated outline is 26
 *   vertices where it was 29. The baked map is 420 by 303 px where it
 *   was 420 by 246, and the plan 4,110 m² where it was 4,445. The bed is
 *   9.9 m from keel to crown where it was 9.1 m, and the mean of the rim
 *   wash term, 0.55 (1 − h)³ (packages/frontend/src/game/bake.ts), is
 *   0.146 where it was 0.138. The fluke is a blade to the client's High
 *   surface where it was not, 2.72 depths long over the 2.35 `SURFACE`
 *   draws its line at (factions/pelagia.mjs), where it was 1.78: the
 *   membrane's rays run across the keel along it. The gill mounds and
 *   the stalks' upper stems are the other membrane parts and are not
 *   blades, as before.
 *
 * THE VALUE. 0.100 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo where #787's was 0.108: the fluke and the four
 * mounds are the membrane, as they were.
 *
 * THE LIGHT. SIG 10 is the glow table's first band, "nearly black,
 * navigation marks only": four buds of `bio_light` seated on the skin
 * half their radius in (`lightBuds` `on`). The audit reads 5.6 m² facing
 * up from four lit parts and names none hidden or floating. The bake at
 * E(10) = 0.92 reads a raw E of 1.16 and applies ×0.795. Nothing else is
 * lit: the breathing lines and the stalk tips are `bio_vein_unlit`, the
 * block lighting them only under way and grown out (docs/models-plan.md
 * §3.2 rule 2).
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs bower-pelagia`): 179
 * pairs meet and every one is a mount: the bed with the nose, the stock,
 * each lobe and midrib, each pouch, mound, mat, stalk foot and mark; the
 * nose with the forward starboard pouch under it and its mark; the stock
 * with the fluke and its mark; each organ's and each stalk's own parts.
 * No lobe meets another.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `fore_lobe_p`,
 * `aft_lobe_p`, `gill_*_p0` and `_p1`, `brood_nub_p_*` and `nav_beam_p`
 * are at −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list. The mats are the panel pass's: forty-three low domes in the ridge
 * finish, none under 1.2 m, since a mat that size is cut as a pentagon of
 * three rows whose plan is 1.78 r², under the band's 2.25 m² below 1.12 m
 * of radius, and none over 2 m, since their triangles are gate 6's.
 */
import { THREE, exportGlb, metreTrue } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (HULL_LENGTH_M, silhouettes.ts); the file is drawn to it. */
const L = 105;
const BOW = L / 2;
const STERN = -L / 2;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const spore = pelagia.ink.sporePod();
const veinUnlit = pelagia.ink.bioVeinUnlit();
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_bower';

// The Commune's facet rule, a chord of 1.5 m (docs/asset-prompts-3d.md Block
// 2c; pelagia.mjs `cut`, #919), asked in metres since the file is drawn in them.
const cut = pelagia.cut();

/**
 * The bed's knots, `[x, r]` stern first: an oval, fullest at x 14 on 26 m
 * of half-beam, closing bluntly at the bow as an ellipse does and drawn
 * down aft, from x −20, to the stock the fluke grows from. Pressed to
 * `SQUASH`, a bed being low. Its own bow is 0.2 m inside the nose's.
 */
const SQUASH = 0.19;
const BED = pelagia.fairedProfile([
  [-43, 0],
  [-42.4, 2.0],
  [-40, 3.0],
  [-36, 3.3],
  [-26, 4.0],
  [-20, 14.1],
  [-14, 18.7],
  [-6, 22.5],
  [4, 25.2],
  [14, 26],
  [21.7, 25.5],
  [29.4, 23.8],
  [37.1, 20.8],
  [44, 16.3],
  [48.65, 11.3],
  [51.3, 6.2],
  [BOW - 0.2, 0],
]);
const rAt = (x) => pelagia.radiusAt(BED, x);
const FACETS = cut.lathe(BED, { scale: [1, SQUASH, 1] });
/** The back's height over the plan point `(x, z)`, on the bed's facets as cut. */
const backAt = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);
/** The skin's depth under the axis at `out` of the beam, on the ideal section. */
const bilgeAt = (x, out) => -SQUASH * rAt(x) * Math.sqrt(1 - out * out);

pelagia.podBody(root, chitin, { name: 'bed', profile: BED, squash: SQUASH, cut });

// "A blunt grown nose": a cap grown over the bed's bow in the ridge finish,
// rising out of the skin at x 40 and proud of it from there to its pole,
// which is the bow.
const NOSE = { from: 38.6, proud: 0.18, squash: 0.2 };
pelagia.podBody(root, ridge, {
  name: 'grown_nose',
  squash: NOSE.squash,
  cut,
  profile: pelagia.fairedProfile([
    [NOSE.from, rAt(NOSE.from) - 1.6],
    [40.6, rAt(40.6) + NOSE.proud],
    [44, rAt(44) + NOSE.proud],
    [48.65, rAt(48.65) + NOSE.proud],
    [51.3, rAt(51.3) + NOSE.proud],
    [BOW, 0],
  ]),
});

// The tail stock: the muscle the fluke grows from, a round root in the
// ridge finish lying inside the bed's own stock from above and standing
// proud of its flat back and keel, its head buried in the bed.
pelagia.podBody(root, ridge, {
  name: 'tail_stock',
  squash: 0.6,
  cut,
  profile: pelagia.fairedProfile([
    [-42.6, 0],
    [-42, 1.5],
    [-40.5, 2.3],
    [-38, 2.7],
    [-30, 3.1],
    [-24, 3.4],
    [-18, 2.6],
    [-13, 0],
  ]),
});

// "Four broad lobes grown out from its edge on narrow stalks and trailing
// aft, two a flank at two stations, the longer of each pair on the other
// side from the last — starboard forward, port aft": two pairs of leaves
// (docs/factions.md, the Commune's third and fourth rules), one leaf all
// four, the starboard forward one's tip and the port after one's drawn out.
const LOBE = { in: 2, run: 19, reach: 9, y: -0.3, t: 1.1, bevel: 0.35 };
for (const [name, x, larger] of [
  ['fore_lobe', 18, 's'],
  ['aft_lobe', -8, 'p'],
])
  pelagia.finPair(
    root,
    { membrane: ridge, ridge: chitin },
    {
      name,
      larger,
      drawn: { from: 0.6, by: 9 },
      root: [x, LOBE.y, rAt(x) - LOBE.in],
      tip: [x - LOBE.run, rAt(x) + LOBE.reach],
      width: 10,
      at: 0.55,
      sweep: 0.16,
      stalk: { width: 2.6, length: 0.32 },
      t: LOBE.t,
      bevel: LOBE.bevel,
      dip: 0.05,
      midrib: { r: 0.4 },
      cut,
    }
  );

// Gill organs let into the back, two a flank, with their vent slits and a
// breathing line beside each — clad, because the block lights them only
// under way. No haze: the cloud is drawn around the hull and never on it.
const ORGANS = [
  ['s0', 22, 0.62, -0.22, 1],
  ['p0', 9, 0.62, 0.18, -1],
  ['s1', -4, 0.6, -0.3, 1],
  ['p1', -13, 0.56, 0.26, -1],
];
for (const [side, x, out, yaw, sgn] of ORGANS) {
  const z = sgn * out * rAt(x);
  pelagia.gillOrgan(
    root,
    { mound: membrane, slit: chitin, breath: veinUnlit },
    {
      side,
      sep: '_',
      cut,
      at: [x, backAt(x, z) - 1.0, z],
      yaw,
      mound: { scale: [6.2, 2.1, 4.4], roll: sgn * 0.14 },
      slits: {
        count: 4,
        yaw0: -0.5,
        pitch: 0.34,
        reach: [4.2, 4.5],
        y: [1.25, 1.35],
        lift: 2.6,
        sink: 1.2,
        slit: [0.45, 1.5, 3.2],
        breath: [0.22, 1.6, 2.9],
      },
    }
  );
}

// A swaying rank of spore stalks standing off the back, each its own height
// and leaned its own way. Their tips are clad: a grown-out lamp, not a
// resting one. The stalk's rule is absolute in its own frame, so the rank
// is taken down to a hull's size by the frame's scale rather than by H.
const STALK_SCALE = 5.0;
const STALKS = [
  [1, 2.2, 30, -5, [-0.1, 0, 0.16]],
  [2, 1.68, 17, 6, [0.2, 0, -0.08]],
  [3, 2.34, 4, -8, [0.07, 0, 0.22]],
  [4, 1.46, -6, 7, [-0.18, 0, -0.14]],
  [5, 1.98, -17, -4, [-0.05, 0, 0.09]],
  [6, 2.24, -23.5, 4.2, [0.24, 0, 0.11]],
];
for (const [n, h, x, z, lean] of STALKS)
  pelagia.sporeStalk(
    root,
    { lower: ridge, upper: membrane, pod: spore, tip: veinUnlit },
    {
      name: `stalk_${n}`,
      sep: '_',
      cut,
      H: h,
      ...pelagia.verbatim([x, backAt(x, z) - 0.3, z], lean, [
        STALK_SCALE,
        STALK_SCALE,
        STALK_SCALE,
      ]),
    }
  );

// The nursery: brood pouches showing through the shell as rows of paler
// nubs low along each flank, half-sunk in the bilge at 0.88 of the beam and
// so inside the bed's outline from above. Seven to starboard, five to port.
const NUB_OUT = 0.88;
const nubRow = (sgn, row) =>
  row.map(([x, r]) => [x, bilgeAt(x, NUB_OUT), sgn * NUB_OUT * rAt(x), r]);
pelagia.broodNubs(root, spore, {
  cut,
  rows: [
    {
      side: 's',
      squash: 0.55,
      nubs: nubRow(1, [
        [42, 1.0],
        [33, 1.5],
        [25, 1.7],
        [11, 1.8],
        [1, 1.7],
        [-13.5, 1.5],
        [-19, 1.2],
      ]),
    },
    {
      side: 'p',
      squash: 0.52,
      nubs: nubRow(-1, [
        [37, 1.3],
        [26, 1.6],
        [9, 1.75],
        [-1.5, 1.55],
        [-16, 1.25],
      ]),
    },
  ],
});

// The muscle-drive fluke astern: broad and short, one plate lying flat off
// the stock, a shallow fork, its two points on the stern.
pelagia.tailFluke(root, membrane, {
  name: 'drive_fluke',
  at: -41,
  tip: STERN,
  cleft: -48.5,
  span: 32,
  stock: 3.2,
  lead: 0.3,
  trail: -0.2,
  t: 0.7,
  bevel: 0.3,
});

// PANELS (#919): algae mats over the back, in six colonies (the header).
// `[r, [x, z]]` each.
const MATS = [
  [1.36, [34.7, -7.1]],
  [1.69, [34.6, -11.1]],
  [1.73, [33, -2.7]],
  [1.68, [30, -8.2]],
  [1.41, [30, -12]],
  [1.9, [28.8, 0]],
  [1.67, [25.5, -3.3]],
  [1.99, [25.1, -8.2]],
  [1.33, [25.1, -12.1]],
  [1.27, [23.6, -0.4]],
  [1.79, [21.4, -3.5]],
  [1.39, [14.9, 8]],
  [1.43, [14.2, 16.9]],
  [1.95, [13.3, 12.3]],
  [1.24, [13.1, 4.1]],
  [1.8, [10.7, 6.9]],
  [1.76, [7.3, 11.5]],
  [1.4, [5.9, -4.7]],
  [1.64, [1.3, -9.8]],
  [1.91, [-0.3, -14.6]],
  [1.75, [-0.3, -6.1]],
  [1.87, [-3.5, -9.9]],
  [1.29, [-4.6, -6.2]],
  [1.77, [-5.3, -13.8]],
  [1.26, [-10.8, 13.2]],
  [1.56, [-8.7, 8.6]],
  [1.92, [-8.8, 3.6]],
  [1.35, [-4.5, 4.8]],
  [1.21, [-11.9, 1]],
  [1.94, [-15.5, -0.4]],
  [1.51, [-20.2, -9.4]],
  [1.46, [-17.8, 3.1]],
  [1.47, [-19.5, -1.1]],
  [1.5, [-19.9, -5.2]],
  [1.72, [-21, 5.2]],
  [1.3, [-20.6, 9.3]],
  [1.61, [-14, 3.6]],
  [1.63, [-11.9, -2.6]],
  [1.65, [-14.4, 12.5]],
  [1.88, [-5.5, 0.5]],
  [1.86, [2, 9.4]],
  [1.34, [-8.4, -3.6]],
  [1.7, [-0.6, 5.7]],
];
pelagia.grownNubs(root, ridge, {
  name: 'algae_mat',
  on: 'bed',
  squash: 0.4,
  drop: true,
  cut,
  nubs: MATS.map(([r, [x, z]]) => [r, [x, 0, z]]),
});

// "Nearly black at rest, navigation marks only": four buds on a hull this
// broad — nose, both beams and stock — each its own size, none opposite
// another and none on the keel line.
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['nav_bow', 0.95, { at: [41.5, backAt(41.5, 1.6), 1.6], on: 'grown_nose' }],
    ['nav_beam_s', 0.9, { at: [10, backAt(10, 16.5), 16.5], on: 'bed' }],
    ['nav_beam_p', 0.85, { at: [-8, backAt(-8, -17.2), -17.2], on: 'bed' }],
    ['nav_tail', 0.8, { at: [-33, 2, -0.9], on: 'tail_stock' }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'bower-pelagia.glb');
