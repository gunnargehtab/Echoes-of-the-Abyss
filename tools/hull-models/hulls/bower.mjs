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
 * its edge made of overlapping lobes that alternate a side at a time, no
 * two alike in size or spacing and one of them grown out well past the
 * rest, a blunt grown nose, and a broad short muscle-drive fluke astern
 * on the short stock the bed is drawn down to. Paired gill organs let
 * into the back along each flank with vent slits, exhaling the haze;
 * slender spore stalks standing off the back in a swaying rank, as the
 * Veil's do; and the nursery under the lobes along each flank — brood
 * pouches showing through the shell as rows of paler nubs, where a
 * Spinner's mine regrows. No gun, no arm, no sac, no bloom-bed: this is
 * the Veil's own bed and not the Sower's leaf, and nothing on it points
 * at anything. The model is the hull grown out — lobes spread, stalks
 * standing, gills open and the haze rising — which is the state it
 * anchors in; under way the lobes fold in over the bed, the stalks lie
 * flat along the back, the gills close, and it is a seed again. Nearly
 * black at rest, navigation marks only; under way a dim breathing line
 * around each gill; grown out, sustained glow — the breathing lines lit
 * around the gills, the stalk tips lit, the brood nubs faint along the
 * flanks — and all of it seen through its own haze, because the 45 is
 * heard as 18 and the cloud is what does that: fog over the light, never
 * less light, and the haze is drawn around the hull and not on it."
 *
 * Accent: the grown lobe, `edge_lobe_s_3` — the starboard lobe amidships, standing 7.8 m proud of the rim and 6.1 m past its opposite number.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). The hull #787 built to
 * this block was a superellipse table with nine lobes half buried in its
 * rim in an even rank, a nose standing out of its bow and a fluke on its
 * stern: a filled plan whose nearest was another navy's, the Consortium's
 * Bulwark as that hull then stood. The lobes are the hull's brief and stay
 * lobes; what
 * changed is their rhythm and the stern. The block moved in two clauses,
 * which "THE BLOCK CHANGED" gives; every number below is a shape
 * decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true at
 * 105 m along +X, the bed's axis at y = 0: the bed's own bow is on the
 * bow at +52.5 and the fluke's lobes on the stern at −52.5, 58.7 m from
 * the port margin at z = −28.1 to the grown lobe's at +30.6, and 21.3 m
 * from the keel to the tallest stalk's tip. 132 parts, 8,836 triangles,
 * six materials: `chitin_hull`, `growth_ridge`, `algae_membrane`,
 * `spore_pod`, `bio_vein_unlit` and `bio_light`. Built in its state, as
 * docs/models-plan.md §3.5 says a stated hull is: the lobes spread, the
 * stalks standing, the gills open.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a root's depth inside a lathe from its vertices against
 * the lathe's own rings; a map figure on the baked albedo's alpha over 16
 * of 255.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the bed**: a lathe through seventeen knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.19 of its beam in
 *   height. 94 m from the bow at +52.5 to its tail point at −41.5, 50 m
 *   across and 9.5 m deep where it is fullest at x = +18, closing bluntly
 *   forward as an ellipse does, which is the block's nose, and drawn
 *   down aft in one hollow curve to a stock 10 m across from x = −30.
 *   An oval, and the broadest body the Commune has grown second to
 *   the Sower's `bloom_bed`, broader than the Cruiser's leaf and the
 *   Harvester's pod.
 * - **Eleven lobes round the rim**, `edge_lobe_s_0..5` and
 *   `edge_lobe_p_0..4` (`lobe`): sessile, each an orb pressed flat and
 *   set its own way. Ten have 0.2 to 0.4 of their half-width buried in
 *   the bed and the rest standing 2.4 to 3.8 m proud of the rim at their
 *   station. They alternate a side at a time from x = +34.2 to −18.9,
 *   in both finishes, and no two share a size or a spacing: 10.1 to
 *   15.3 m long, every one under 0.15 of the length both ways, and ten
 *   different steps from one station to the next: 4.2, 5.4, 4.4, 6.6,
 *   5.2, 8.1, 3.3, 7.6, 2.3 and 6.0 m.
 *   Every lobe overlaps the next on its flank in plan, outboard of the
 *   rim: nine pairs, each sharing 1.2 to 3.4 m² of open plan, the join
 *   between two lobes never less than 1.0 m past the rim. So the margin
 *   is lobes from x = +39.7 to −24.0 to starboard and +36.2 to −19.6 to
 *   port, and the bed's own rim is the outline only forward of the
 *   first lobe and abaft the last on each flank.
 * - **The grown lobe**, `edge_lobe_s_3`, the fourth to starboard, at
 *   x = +0.3: no longer than the longest of the rest, 15.2 m, and nearly round,
 *   15.6 m across, with its centre on the rim, so it stands 7.8 m proud
 *   where the others stand 3.8 m at most. It reaches 30.6 m off the
 *   keel where `edge_lobe_p_3`, its opposite number, reaches 24.5 m:
 *   6.1 m further, 3 px at the floor (0.5 px/m). It is 2.9 m past
 *   `edge_lobe_s_2`, the next on its flank, and 2.4 m past
 *   `edge_lobe_p_1`, the widest to port.
 * - **Four gill organs let into the back**, two a flank and none opposite
 *   another: starboard at x = +26 and −12, port at +11 and −5
 *   (`gillOrgan`). Each is the Spore Veil's own organ at a hull's size, a
 *   membrane mound 12.4 by 8.8 m sunk a metre into the back with four
 *   vent slits and a clad breathing line beside each.
 * - **Six spore stalks** standing off the back, 7.3 to 11.7 m, each its
 *   own height and lean, weaving across the keel line from x = +36 to
 *   −22.5 (`sporeStalk` at ×5). Their tips are clad.
 * - **The nursery**: eleven brood pouches, six to starboard and five to
 *   port, 0.85 to 1.4 m, half sunk in the bilge under the lobes at 0.71
 *   to 0.86 of the half-beam (`broodNubs`): each under a lobe's buried inner
 *   edge, where the lobe is thin and the bilge is deeper than its
 *   underside, and the largest under the grown one. Drawn from above,
 *   ten lie wholly under a lobe and `brood_nub_p_2` 99 % under one;
 *   `brood_nub_p_0` is wholly under `edge_lobe_p_1` and 46 % under
 *   `p_0`, where the two overlap. None is inside a lobe, meets one or
 *   comes within 0.15 m of one. They sit on the bilge 1.7 to 3.9 m
 *   under the axis and inside the bed's outline, so they show from
 *   abeam and from below, and neither on the chart nor from the conn's
 *   55°, as on `main`.
 * - **Forty-three algae mats** over the back in ridge, 1.2 to 2 m
 *   (`grownNubs`), in colonies clear of the organs, the stalks' feet, the
 *   marks, the stock and the lobes.
 * - **The stern**: `tail_stock`, a round root of ridge 22.3 m long, 8.8 m
 *   across and 5.3 m deep, its head buried in the bed and its length
 *   lying inside the bed's own flat stock from above, 10 m of it showing
 *   abaft the bed's shoulder; and `drive_fluke`, one membrane paddle
 *   lying flat off it, two round lobes and a shallow notch, 26.6 m
 *   across and 13.2 m long, its root 0.58 m inside the stock at
 *   x = −39.8.
 * - **Four marks**, buds of 0.8 to 0.95 m: on the bow at x = +44, on the
 *   starboard back at +15, on the port back at −12 and on the stock at
 *   −32. None is opposite another and none is on the keel line.
 *
 * LARGE PARTS (docs/factions.md, at most four of 0.15 of the length,
 * 15.75 m, and over): one, the fluke at 26.6 m across. The eleven lobes
 * are 10.1 to 15.3 m, the grown one among them at 15.2 m by 15.6.
 *
 * THE PLAN (`node tools/hull-models/plans.mjs`, off the baked map): mirror
 * 0.94, fill 0.64, no waist. The nearest plans are the Sower's and the
 * Harvester's, both its own navy's and hulls a player fields. The nearest
 * of another navy's is the Consortium's Tender since #2030 redrew that
 * navy's large hulls. Before it was the Consortium's Bulwark, then its
 * Derrick and its Tender (its dormant Thurible stood second until #2029
 * redrew it), and for the hull #787 built the Bulwark was the nearest of
 * all.
 * `node tools/hull-models/plans.mjs bower` reads the nearest plan live.
 *
 * THE 2D STUDY, read against the live roster before a part was built
 * (Sower, then the nearest of another navy's). The Consortium hulls it
 * names are those hulls as they stood before #2030 redrew them:
 *
 * - Ten graded lobes on a bed carried to the fluke with no stock read
 *   the Bulwark over the Sower. These eleven on a bed 16 m across at the
 *   fluke read the Derrick over the Sower. Sessile lobes do not move the plan off the
 *   yard hulls however they are graded; the filled stern does that.
 * - These eleven, the bed drawn down to a stock 12 m across from
 *   x = −32, read the Sower barely over the Derrick. Drawn to 10 m across
 *   from −30, and to 9 m from −28, the Sower led clearly.
 * - So the stock is what buys the Commune neighbour, and it is drawn no
 *   further than 10 m from −30: the least that leads another navy
 *   clearly.
 * - A forked fluke 32 m across on that stock read about the same, and is
 *   a fish's tail. The paddle is `main`'s own outline, moved 2 m
 *   aft onto the stock.
 * - The mirror: 0.95 with ten graded lobes and none grown, 0.90 with one
 *   grown out to 25 m long. A lobe with no partner costs the mirror its
 *   area, so the accent is one lobe and no more.
 * - The study's eleven carried that 25 m lobe. The build keeps it under
 *   0.15 of the length and stands it further proud instead, and closes
 *   every join outboard of the rim, where the study's set left the rim
 *   showing at four: mirror 0.94 off the baked map, and the Sower nearest,
 *   clear of the Bulwark.
 *
 * THE BLOCK CHANGED, and why (#2028). Two clauses, against the block as
 * #787 wrote it:
 *
 * - "its edge made of overlapping lobes that alternate a side at a time"
 *   gained "no two alike in size or spacing and one of them grown out
 *   well past the rest". docs/factions.md's Commune rule reads "No rank
 *   of three or more small parts runs along a flank", and eleven lobes,
 *   each under 15 % of the length, are still such a rank by its letter:
 *   #2028 keeps them against that clause — "The Bower's grown-out lobes
 *   are its brief, so its fix is the outline rhythm, not the lobes" — and
 *   the law itself is not edited from a remodel. What the rhythm buys is
 *   a margin that does not read as a bristled row, and the law asks
 *   every Commune hull for one accent a player can point at. The lobes
 *   stay lobes and still alternate.
 * - "a broad short muscle-drive fluke astern" gained "on the short stock
 *   the bed is drawn down to". With the bed carried to the fluke the
 *   nearest plan is another navy's (THE 2D STUDY), and
 *   the law asks for a nearest plan of the hull's own navy. The fluke is
 *   as broad and as short as it was.
 *
 * Nothing else in the block moved. The nose is the block's "blunt grown
 * nose" and the bed's own bow: a cap or a second body there read as a
 * head.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The bed is a lathe now.** #787 drew it as a `grownBody` table
 *   because a pressed circle "cannot be an oval in plan"; it can, since a
 *   lathe's plan is its profile, and the faired profile gives the one
 *   smooth outline the law asks for.
 * - **Eleven lobes, six and five.** Strictly alternating from starboard
 *   at the bow, so the side with the grown lobe has the odd one.
 * - **Which lobe is grown.** The fourth to starboard, amidships, where
 *   the beam is widest and no organ or stalk is under it.
 * - **The stock is two parts.** The bed is 0.19 of its beam deep, so its
 *   own stock is 1.9 m thick; the round `tail_stock` is the muscle, and
 *   what the fluke's root is buried in.
 * - **No haze on the hull** (#787): `gillOrgan` is passed none, since
 *   "the haze is drawn around the hull and not on it".
 * - **The stalks' scale** (#787): `sporeStalk`'s rule is absolute in its
 *   own frame, so the rank is taken to a hull's size by the frame's ×5.
 * - **Four marks** (#787): the band's "navigation marks only" leaves the
 *   count to the hull, and four of these sizes put the bake's gain under
 *   1, dimming rather than lifting (THE LIGHT).
 * - **Nothing points at anything.** No gun, no arm, no sac, no bloom-bed.
 * - **What went.** The table and its formula; the nose as a lathe 14.5 m
 *   long standing 6 m out of the bow; the even rank.
 * - **What moved, declared.** The bed's part is `bed` where it was
 *   `hull`, and `tail_stock` is new. The lobes keep the name
 *   `edge_lobe_<side>_<n>` and are eleven where they were nine, none
 *   where one was. The four marks keep their names and are buds where
 *   they were boxes: `nav_bow` at x = +44 where it was at +38.1,
 *   `nav_beam_s` at (+15, z +13) where it was at (+10, +16.6),
 *   `nav_beam_p` at (−12, −13) where it was at (−8, −17.3), `nav_tail`
 *   on the stock at (−32, −0.9) where it was on the fluke at (−46, −4).
 *   The gill organs are at x = +26, +11, −5 and −12 where they were at
 *   +22, +9, −14 and −25, and the stalks run from +36 to −22.5: the bed
 *   is drawn down from −20. The pouches are eleven where they were
 *   twelve and 0.85 to 1.4 m where they were 0.8 to 1.8 m, the size that
 *   lies under a lobe without meeting it, and twenty-seven of the mats
 *   moved onto the bed that is left.
 *   The fluke's root is at x = −39.6 where it was at −38.
 * - **What it cost, declared.** 132 parts where there were 131 and 8,836
 *   triangles where there were 6,078: the bed is 2,048 where the table
 *   was 224 and the nose 192, the stock 768, the lobes 2,464 where they
 *   were 2,016, the pouches 220 where they were 342 and the marks 80
 *   where they were 48; the organs, the stalks, the mats and the fluke
 *   are as they were, 1,280, 480, 1,380 and 116. It is 58.7 m across
 *   where it was 58.2 m, 0.56 of its length where it was 0.55. The
 *   generated outline was 26 vertices where it was 29, and is 25 since
 *   #2136 mirrored the tool's two sides. The baked map is
 *   420 by 243 px where it was 420 by 246, and the plan 3,993 m² where
 *   it was 4,461. The bed is 9.5 m from keel to crown where the table
 *   was 9.1 m, and the mean of the rim wash term, 0.55 (1 − h)³
 *   (packages/frontend/src/game/bake.ts), is 0.143 where it was 0.139.
 *   The fluke is not a blade to the client's High surface, 2.01 depths
 *   long under the 2.35 `SURFACE` draws its line at
 *   (factions/pelagia.mjs), where it was 1.78; nor are the gill mounds
 *   and the stalks' upper stems, the other membrane parts, as before.
 *
 * THE VALUE. 0.118 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo where #787's was 0.108: the fluke and the four
 * mounds are the membrane, as they were, on a smaller plan.
 *
 * THE LIGHT. SIG 10 is the glow table's first band, "nearly black,
 * navigation marks only": four buds of `bio_light` seated on the skin
 * half their radius in (`lightBuds` `on`). The audit reads 5.5 m² facing
 * up from four lit parts and names none hidden or floating. The bake at
 * E(10) = 0.92 reads a raw E of 1.23 and applies ×0.746. Nothing else is
 * lit: the breathing lines and the stalk tips are `bio_vein_unlit`, the
 * block lighting them only under way and grown out (docs/models-plan.md
 * §3.2 rule 2).
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs bower-pelagia`): 183
 * pairs meet and every one is a mount or a lobe overlapping the next:
 * `bed · tail_stock` and `bed · drive_fluke`, the fluke's root lying in
 * the bed's flat stock as well as the round one; the bed with each
 * lobe, pouch, mound, mat and stalk foot and with three marks;
 * `tail_stock · drive_fluke` and `tail_stock · nav_tail`; nine pairs of
 * neighbouring lobes, `edge_lobe_s_0 · s_1` to `s_4 · s_5` and
 * `edge_lobe_p_0 · p_1` to `p_3 · p_4`; each organ's and each stalk's
 * own parts. No pouch, mat, mark or organ meets a lobe.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `edge_lobe_p_*`,
 * `gill_*_p0` and `_p1`, `brood_nub_p_*` and `nav_beam_p` are at −z.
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
 * The bed's knots, `[x, r]` stern first: an oval, fullest at x 18 on 25 m
 * of half-beam, closing bluntly at the bow, which is the block's nose, and
 * drawn down aft in one hollow curve to a short stock 10 m across from
 * x −30, where the fluke grows. Pressed to `SQUASH`, a bed being low.
 */
const SQUASH = 0.19;
const BED = pelagia.fairedProfile([
  [-41.5, 0],
  [-40.7, 3.0],
  [-38, 4.6],
  [-30, 5],
  [-25.2, 10.3],
  [-19.4, 14.4],
  [-10.8, 19.0],
  [-1.2, 22.4],
  [8.4, 24.4],
  [18, 25],
  [24.9, 24.6],
  [31.8, 23.3],
  [38.7, 20.9],
  [44.9, 17.2],
  [49.05, 12.9],
  [51.45, 8.1],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(BED, x);
const FACETS = cut.lathe(BED, { scale: [1, SQUASH, 1] });
/** The back's height over the plan point `(x, z)`, on the bed's facets as cut. */
const backAt = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);
/** The skin's depth under the axis at `out` of the beam, on the ideal section. */
const bilgeAt = (x, out) => -SQUASH * rAt(x) * Math.sqrt(1 - out * out);

pelagia.podBody(root, chitin, { name: 'bed', profile: BED, squash: SQUASH, cut });

// The tail stock: the muscle the fluke grows from, a round root in the
// ridge finish lying inside the bed's own flat stock from above and
// standing proud of its back and keel, its head buried in the bed.
pelagia.podBody(root, ridge, {
  name: 'tail_stock',
  squash: 0.6,
  cut,
  profile: pelagia.fairedProfile([
    [-41.3, 0],
    [-40.8, 2.2],
    [-40, 3.2],
    [-37, 4.0],
    [-30, 4.4],
    [-24, 3.4],
    [-19, 0],
  ]),
});

// The edge: eleven overlapping lobes grown out of the rim, alternating a
// side at a time from the bow aft, no two alike in size or spacing, each
// set its own way. `[side, x, [rx, ry, rz], yaw, roll, skin, bury]`: a lobe
// stands `1 − bury` of its half-width proud of the rim at its station and
// the rest buried in the bed. The fourth to starboard is the accent: no
// longer than the longest of the rest, nearly round, and its centre on the rim, so
// it stands twice as far proud as any other.
const LOBES = [
  ['s', 34.2, [5.6, 1.9, 3.4], 0.16, -0.07, chitin, 0.3],
  ['p', 30.0, [6.2, 2.2, 4.2], -0.11, 0.05, ridge, 0.3],
  ['s', 24.6, [7.3, 2.5, 5.0], 0.08, 0.09, ridge, 0.35],
  ['p', 20.2, [7.8, 2.8, 5.2], -0.19, -0.06, chitin, 0.4],
  ['s', 13.6, [7.7, 2.7, 4.8], 0.13, -0.1, chitin, 0.4],
  ['p', 8.4, [7.4, 2.4, 4.6], -0.06, 0.08, ridge, 0.3],
  ['s', 0.3, [7.6, 3.2, 7.8], 0.06, 0.04, ridge, 0],
  ['p', -3.0, [7.7, 2.2, 3.8], 0.1, -0.09, chitin, 0.31],
  ['s', -10.6, [7.0, 2.5, 5.1], 0.05, 0.12, chitin, 0.25],
  ['p', -12.9, [6.9, 2.1, 4.7], 0.25, 0.06, ridge, 0.3],
  ['s', -18.9, [5.2, 1.9, 3.8], 0.22, -0.05, ridge, 0.2],
];
const lobeCount = { s: 0, p: 0 };
for (const [side, x, scale, yaw, roll, skin, bury] of LOBES) {
  const sgn = side === 's' ? 1 : -1;
  pelagia.lobe(root, skin, {
    name: `edge_lobe_${side}_${lobeCount[side]++}`,
    cut,
    at: [x, -0.3, sgn * (rAt(x) - bury * scale[2])],
    rot: [roll, yaw, 0],
    scale,
  });
}

// Gill organs let into the back, two a flank, with their vent slits and a
// breathing line beside each — clad, because the block lights them only
// under way. No haze: the cloud is drawn around the hull and never on it.
const ORGANS = [
  ['s0', 26, 0.56, -0.22, 1],
  ['p0', 11, 0.6, 0.18, -1],
  ['s1', -12, 0.36, -0.3, 1],
  ['p1', -5, 0.56, 0.26, -1],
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
  [1, 2.2, 36, -5, [-0.1, 0, 0.16]],
  [2, 1.68, 17, 6, [0.2, 0, -0.08]],
  [3, 2.34, 22, -9, [0.07, 0, 0.22]],
  [4, 1.46, 3, 3, [-0.18, 0, -0.14]],
  [5, 1.98, -15, -5, [-0.05, 0, 0.09]],
  [6, 2.24, -22.5, 5.4, [0.24, 0, 0.11]],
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
// nubs under the lobes along each flank, half-sunk in the bed's bilge
// under a lobe's buried inner edge, where the lobe is thin and the bilge
// lies deeper than its underside, so each is under a lobe from above and
// none is sealed in one; the largest under the grown lobe. `[x, r, out]`,
// `out` the share of the half-beam a nub sits at. Six to starboard, five
// to port.
const nubRow = (sgn, row) => row.map(([x, r, out]) => [x, bilgeAt(x, out), sgn * out * rAt(x), r]);
pelagia.broodNubs(root, spore, {
  cut,
  rows: [
    {
      side: 's',
      squash: 0.55,
      nubs: nubRow(1, [
        [30.7, 0.9, 0.86],
        [22.6, 1.3, 0.79],
        [16.6, 1.0, 0.77],
        [2.3, 1.4, 0.71],
        [-7.6, 1.2, 0.71],
        [-14.9, 0.85, 0.73],
      ]),
    },
    {
      side: 'p',
      squash: 0.52,
      nubs: nubRow(-1, [
        [25.5, 1.05, 0.81],
        [19.7, 1.35, 0.76],
        [9.4, 1.1, 0.79],
        [1.0, 0.95, 0.82],
        [-10.4, 1.15, 0.71],
      ]),
    },
  ],
});

// The muscle-drive fluke astern: broad and short, one paddle lying flat
// off the stock, two round lobes and a shallow notch between them, the
// starboard lobe the fuller. The outline main drew, its root on the stock.
const BEVEL = 0.3;
pelagia.driveFluke(root, membrane, {
  y: -0.3,
  t: 0.7,
  bevel: BEVEL,
  outline: [
    [-39.6, 2.2],
    [-42.7, 7.8],
    [-45.5, 11.4],
    [-48.6, 13.1],
    [-51.1, 12.2],
    [STERN + BEVEL, 9.4],
    [STERN + BEVEL, 4.6],
    [-50.2, 0.8],
    [STERN + BEVEL, -4.2],
    [STERN + BEVEL, -9.2],
    [-50.8, -12.0],
    [-48.1, -12.8],
    [-45.2, -10.6],
    [-42.5, -6.6],
    [-39.8, -2.2],
  ],
});

// PANELS (#919): algae mats over the back, in colonies (the header).
// `[r, [x, z]]` each.
const MATS = [
  [1.36, [34.2, -7]],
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
  [1.95, [11.8, 12]],
  [1.24, [13.1, 4.1]],
  [1.8, [10.7, 6.9]],
  [1.76, [7.3, 11.5]],
  [1.4, [5.9, -4.7]],
  [1.64, [2.1, -10.4]],
  [1.91, [1.4, -16.1]],
  [1.75, [-0.3, -6.1]],
  [1.87, [-1.9, -2.1]],
  [1.29, [-4.6, -4.7]],
  [1.77, [-14.9, -10.9]],
  [1.26, [-10.6, 13.7]],
  [1.56, [-18.6, 9.9]],
  [1.92, [2.5, -1.7]],
  [1.35, [-4.5, 4.8]],
  [1.21, [-9.3, -0.5]],
  [1.94, [-12.1, -7.1]],
  [1.51, [-19.7, -9.5]],
  [1.46, [-16.7, -7.3]],
  [1.47, [-4.9, 8.5]],
  [1.5, [-19.8, -5.7]],
  [1.72, [-7.3, 12.5]],
  [1.3, [-3.4, 12.4]],
  [1.61, [-1.6, 2]],
  [1.63, [-11.9, -2.6]],
  [1.65, [0.1, 13.1]],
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
// broad — bow, both beams and stock — each its own size, none opposite
// another and none on the keel line.
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['nav_bow', 0.95, { at: [44, backAt(44, 1.6), 1.6], on: 'bed' }],
    ['nav_beam_s', 0.9, { at: [15, backAt(15, 13), 13], on: 'bed' }],
    ['nav_beam_p', 0.85, { at: [-12, backAt(-12, -13), -13], on: 'bed' }],
    ['nav_tail', 0.8, { at: [-32, 2.6, -0.9], on: 'tail_stock' }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'bower-pelagia.glb');
