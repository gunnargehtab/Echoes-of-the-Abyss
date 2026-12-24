/**
 * The Abyssal Submersible, the Commune's — the deep raider, 95 m
 * (docs/units.md; the Abyssal Submersible block of docs/asset-prompts-3d.md
 * Block 3, read with the Commune's FACTION block and docs/factions.md
 * "Silhouette law").
 *
 * "… mid-size deep-raiding hull, 95 m, born to crush depth (Pressure
 * Rating 3, SIG 22 idle). Heavy segmented pressure carapace: … Folded
 * manipulator limbs: … Dim red photophores. … another navy's has a fainter
 * light along the plate rims, the tail joints, the rostrum and the claws." —
 * in the Commune's own light, and said the Commune's way: "in plan, one smooth
 * body … a few large fins or leaves trailing aft with open water between
 * them and the body; no bristled edge; symmetric as a fish is, paired
 * fins at one station with one of the pair the larger."
 *
 * The block is quoted in the clauses every navy answers, with an ellipsis
 * for its label and for each run of detail #2027 added when it redrew the block and the
 * Directorate's model to the same law. That detail draws the
 * Directorate's hull: the waist at every join, the pair carried ahead of
 * the head, one of them the crusher, and the rank with its elbows clear
 * are that navy's rule (docs/factions.md "Silhouette law"). The other
 * navies say the heavy segmented pressure carapace and the folded
 * manipulator limbs their own way, as the paragraph after the block has
 * it, and a Commune body has no waist and no rank.
 *
 * Accent: the starboard flipper, `flipper_s` — its tip drawn out aft past the port's.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). The hull #649 ported
 * was an orb under six hoops, three of them membrane, with a keel, a
 * beak, four tendrils, two aft pods and two fins standing out of it: 60 m
 * across and 53 m tall on 95 m of length. The law's measure read no
 * accent on it and a limb to port with none to starboard. The block did
 * not move; every number below is a shape decision, and "WHAT THE BLOCK
 * DID NOT SAY" lists them. Metre-true at 95 m along +X, the hull axis at
 * y = 0: the seed's beak is on the bow at +47.5 and the awn's point on
 * the stern at −47.5, 55.7 m across the flippers' margins and 28.4 m from
 * keel to crown over the rings. 33 parts, 5,606 triangles, six materials:
 * `chitin_hull`, `growth_ring_dark`, `growth_ridge`, `algae_membrane`,
 * `bio_vein` at 0.35 and `bio_light`.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over the back by a ray down onto the body.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, a pressure seed**: a lathe through fifteen knots faired on
 *   a monotone cubic (`fairedProfile`), pressed to 0.78 of its beam in
 *   height, since a pressure hull is nearly round. 74.5 m from the beak at
 *   +47.5 to its tail point at −27 and closed at both, 35.0 m across and
 *   27.3 m deep where it is fullest at x = +10. It is the deepest body the
 *   Commune fields, 0.29 of its length.
 * - **Five carapace rings**, `carapace_ring_0..4`, at x = +33, +23.5,
 *   +14.5, −1.5 and −12: ridges 3 m wide in `growth_ring_dark`, a step
 *   darker than the skin (a linear luminance of 0.036 against
 *   `chitin_hull`'s 0.18; the skin was the darker of the two, at 0.014,
 *   until #2280), let 0.23 to 0.52 m inside it at the beam, so the
 *   outline is the seed's own, and pressed less than the seed so they
 *   stand 0.47 to 0.73 m over the back and as much under the keel
 *   (`growthRings`). The block's segments, in value and relief and not in
 *   the outline.
 * - **Five rim veins**, `rim_vein_0..4`, one 2.3 m abaft each ring: a lit
 *   bead of `bio_vein` round the seed, let 0.21 to 0.33 m in at the beam
 *   and 0.22 to 0.45 m proud of the back. The block's plate rims.
 * - **Six knots and a nub** (`grownNubs`): `carapace_knot_0..5` on the
 *   rings, 1.35 to 1.85 m of radius, each at a bearing of its own in the
 *   upper quarters, and `bow_nub_0` of 1.3 m on the port bow at x = +41.
 *   None reaches the outline: the widest, `carapace_knot_2`, stands
 *   15.7 m off the keel where the seed is 17.3 m.
 * - **Four lamps on the bow**: three photophores clustered to starboard
 *   at x = +36.5 to +39.8, 1.0, 0.75 and 0.6 m, and `rostrum_mark` of
 *   0.5 m on the beak at +43.6. Unpaired; nothing answers them to port.
 * - **One pair of flippers at one station**, x = +8 (`finPair`,
 *   `leafFin`): the block's folded limbs. Each a leaf on a stalk 2.2 m
 *   across, rooted 0.11 to 0.22 m inside the flank and 2 m under the
 *   axis, laid back along the after flank with its tip aft. Both are one
 *   leaf, 7.5 m across the blade and 27.8 m off the keel; the port one
 *   ends at x = −19.0 and the starboard one's tip is drawn out to −25.0.
 *   A lit vein runs down the outer half of each leading margin: the
 *   block's claws.
 * - **The awn**: the seed's own point drawn out astern, a tapered lathe
 *   27 m long from inside the seed at x = −20.5 to the stern, 3.1 m
 *   across at its root, with two strands twined round it from x = −24 to
 *   −40 and to −33.5 and a lit bud on the end of each (`twinedWhip`). The
 *   block's tail joints, and the drive.
 *
 * THE PLAN (`node tools/hull-models/plans.mjs`, off the baked map):
 * mirror 0.97, fill 0.42, no waist, one limb a side. The nearest plan is
 * the Commune's Cruiser, a hull a player fields, then the navy's dormant
 * Thurible since #2028 redrew it as a seed with two pods
 * (hulls/thurible-pelagia.mjs argues the pair apart), then the Harvester
 * and the Sower. The nearest of another navy's is the Knights' Thurible, a
 * dormant variant; the nearest a player fields was the Directorate's
 * Harvester until #2027 redrew it, then the Consortium's Caisson until
 * #2030 redrew that, and is the Consortium's Freighter. The
 * measure reads the nearest plan live: `node tools/hull-models/plans.mjs
 * abyssal-submersible-pelagia`.
 *
 * It shares the Cruiser's skeleton, and says so: one body pointed at both
 * ends, one pair of leaves, a whip astern. Read in 2D against the live
 * roster before a part was built, the other tails this seed could carry
 * each put its nearest plan in another navy: a siphon at 0.40 of the
 * length across read nearest the Directorate's Succentor, a stock and
 * fluke too, and flippers trailing past the seed had no Commune
 * neighbour at all. Four things a player can point at tell the two apart
 * at the floor. The seed is 0.37 of its length across, broader than the
 * Cruiser's leaf. It is 47.5 px long there, shorter than the Cruiser. Its
 * back is banded across, five rings proud of the skin and a step darker
 * than it, where the Cruiser's is three lit curves running fore and aft.
 * And from the conn it stands 27 m deep, nearly round, where the Cruiser
 * lies flat. The pair sit under the band's 0.85 and are the closest pair
 * of fielded Commune kinds.
 *
 * THE BLOCK CHANGED: nothing. Every feature it names is on the hull, in
 * the Commune's ink.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The limbs are flippers and the claws their veins.** The Commune
 *   grows no jointed limb (docs/factions.md): a folded manipulator is a
 *   leaf laid back along the flank, and its working end the lit outer
 *   half of its leading margin.
 * - **One pair, the least finned hull of the four.** Both are one leaf
 *   and the starboard tip is drawn out 6.0 m, which is 3 px at the floor
 *   (0.5 px/m).
 * - **The tail is an awn**, for the plan's reason above, and the tail
 *   joints its two strands' lit ends.
 * - **Three photophores, to starboard.** Each its own size; the port's
 *   three eye sacs were there and keep the side.
 * - **What went.** `dorsal-keel`, `prow-beak`, the four tendrils, the two
 *   aft pods, `fin-port` and `fin-stb`; the six hoops as hoops and the
 *   three of them clad in membrane; `spine-vein`, `nozzle-throat`,
 *   `fin-vein` and the five `vein-ring-*`; the export's two point lights
 *   (`glow`); `spore_pod` from the materials. Every part name is new: the
 *   port's were hyphenated, the export's own.
 * - **What moved, declared.** No lamp is where one was. Eleven lit parts
 *   are thirteen: five rim veins for five vein rings, at `bio_vein` 0.35
 *   where the rings burned at `bio_light` 2.2; three photophores at
 *   x = +36.5 to +39.8 for three eye sacs at +28.5 to +32.9; the rostrum
 *   mark, the two strand tips and the two flipper veins new.
 * - **What it cost, declared.** 33 parts where there were 48 and 5,354
 *   triangles where there were 7,116 (33 and 5,606 now). The baked map is
 *   380 by 223 px where it was 380 by 268, and the plan 2,262 m² where it
 *   was 3,323, counted on the baked albedo's alpha over 16 of 255. The
 *   model is 28.4 m from keel to crown where it was 53.2 m over its keel
 *   and tendrils, and the mean of the rim wash term, 0.55 (1 − h)³
 *   (packages/frontend/src/game/bake.ts), is 0.028 where it was 0.033
 *   over the same pixels. This variant carries no generated outline: the
 *   kind's is cut from the Directorate's file. The two flippers' leaves
 *   are the hull's only membrane.
 *
 * THE VALUE. 0.14 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo, where this hull's first build read 0.12 and the
 * port's 0.37: three of the port's six hoops were `algae_membrane`. The
 * carapace is chitin under the navy's growth zones (#2280), over that
 * line at a zone's lip alone, and the five rings are a step darker. The
 * block asks for a heavy carapace and dim lamps, and the darker plan is
 * the block's.
 *
 * THE LIGHT. SIG 22 is the glow table's second band, "dim — running
 * lights or marks", and the block's "dim photophores, and a fainter
 * [light] along the plate rims, the tail joints, the rostrum and the
 * claws": the photophores, the mark and the strand tips in `bio_light`,
 * and the rims and claws in `bio_vein` at 0.35 (`RIM` below says what
 * that is in the conn view). The audit reads 56.8 m² facing up from
 * thirteen lit parts and names none hidden or floating. The bake at
 * E(22) = 2.17 reads a raw E of 11.66 and applies ×0.183, 11.7 times the
 * ×1/64 floor.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs
 * abyssal-submersible-pelagia`): 40 pairs meet and every one is a mount:
 * the seed with each ring, rim, knot, flipper and lamp and with the awn
 * and its strands; each ring with its knots; each flipper with its leaf,
 * and the leaf with the vein; the awn with its strands and their tips. No
 * photophore meets a ring or a rim.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `flipper_p` is at
 * −z, and the three photophores are to starboard, at +z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m. It names no ring of this hull, and it
 * names the hull: 5.3 m over 20 panels. The two flippers' midribs, 3.6 m
 * each, held it at 3.6 m until #2280 let a leaf into each plate. The leaf
 * draws its midrib and side veins on the sheet, and the reader counts
 * parts. Without the knots and the nub it read 5.9 m over 13 panels, the
 * seed's rings being most of what the chart counts; they are the panel
 * pass's own answer on the port (`grownNubs`), seven where it grew
 * thirteen.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 95;
const BOW = L / 2;
const STERN = -L / 2;

/**
 * How the lamps burn against each other: the photophores and the marks at
 * `bio_light`'s 1, and the rims "fainter", the vein at 0.35. The conn view
 * keeps each lamp's own luminance (rosterModels.ts `recolor`), where
 * `bio_vein` at 1 is 0.33 of white and `bio_light` 0.62, so there a rim is
 * under a fifth of a photophore, a pixel at a time.
 */
const RIM = 0.35;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const dark = pelagia.ink.growthRingDark();
const membrane = pelagia.ink.algaeMembrane();
const vein = pelagia.ink.bioVein(RIM);
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_abyssal_submersible';

/**
 * The seed's knots, `[x, r]` stern first: heavy, fullest forward of its own
 * middle, drawn to a beak at the bow and to a point astern inside the awn's
 * root. Pressed to `SQUASH`, a pressure hull being nearly round.
 */
const SQUASH = 0.78;
const TAIL = -27;
const SEED = pelagia.fairedProfile([
  [TAIL, 0],
  [-25.4, 1.3],
  [-22, 5.4],
  [-18.5, 8.7],
  [-13, 12.2],
  [-6.3, 15],
  [1.5, 16.85],
  [10, 17.5],
  [18.25, 17],
  [25.75, 15.5],
  [32.5, 13.25],
  [38.5, 10.2],
  [43, 6.9],
  [46, 3.55],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(SEED, x);
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();
const FACETS = cut.lathe(SEED, { scale: [1, SQUASH, 1] });
/** The back's height at `(x, z)`, on the seed's facets as cut. */
const backAt = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);
/** The flank's reach off the keel at `x`, `y` under the axis: the ideal section's. */
const flankAt = (x, y) => rAt(x) * Math.sqrt(1 - (y / (rAt(x) * SQUASH)) ** 2);

pelagia.podBody(root, chitin, { name: 'seed_hull', profile: SEED, squash: SQUASH, cut });

// "Heavy segmented pressure carapace", grown: five broad growth rings
// round the seed in `growth_ring_dark`, a step darker than the skin, let
// inside it at the beam so the outline stays the seed's own and pressed
// less than it so they stand proud of the back and of the keel. Segments in
// value, not in the outline (docs/factions.md, the Commune's first rule).
const BAND = { tube: 0.9, inset: 0.45, halfWidth: 1.5 };
const BANDS = [33, 23.5, 14.5, -1.5, -12];
pelagia.growthRings(root, dark, {
  name: 'carapace_ring',
  stations: BANDS.map((x) => [x, rAt(x) - BAND.tube - BAND.inset]),
  squash: SQUASH * 1.08,
  tube: BAND.tube,
  wobble: 0.03,
  ring: { rise: 0.8, halfWidth: BAND.halfWidth },
  cut,
});

// PANELS (#919): the carapace knotted where it grew. Six knots in the
// rings' finish on the five rings and one nub on the port bow, each its own size and at a
// bearing of its own in the upper quarters, `deg` off the crown with port
// negative and none past 58°, so none stands proud of the plan; seated on
// its ring or the seed half its height in (pelagia.mjs `grownNubs`). A
// seed sits a tenth outside the ring at its bearing.
const onRing = (n, deg) => {
  const a = (deg * Math.PI) / 180;
  const k = 1.1 * (rAt(BANDS[n]) - BAND.inset);
  return [BANDS[n], k * SQUASH * 1.08 * Math.cos(a), k * Math.sin(a)];
};
pelagia.grownNubs(root, dark, {
  name: 'carapace_knot',
  on: BANDS.map((_, i) => `carapace_ring_${i}`),
  squash: 0.7,
  cut,
  nubs: [
    [1.35, onRing(0, -40)],
    [1.7, onRing(1, 52)],
    [1.5, onRing(2, -58)],
    [1.85, onRing(3, 36)],
    [1.4, onRing(3, -47)],
    [1.6, onRing(4, 50)],
  ],
});
pelagia.grownNubs(root, dark, {
  name: 'bow_nub',
  on: 'seed_hull',
  squash: 0.7,
  cut,
  nubs: [[1.3, [41, 1.1 * SQUASH * rAt(41) * Math.cos(-0.6), 1.1 * rAt(41) * Math.sin(-0.6)]]],
});

// "A fainter [light] along the plate rims": a vein round the seed abaft
// each ring, let in at the beam and proud of the back as the rings are.
const RIMS = { tube: 0.24, inset: 0.3, aft: 2.3 };
pelagia.growthRings(root, vein, {
  name: 'rim_vein',
  stations: BANDS.map((x) => [x - RIMS.aft, rAt(x - RIMS.aft) - RIMS.tube - RIMS.inset]),
  squash: SQUASH * 1.05,
  tube: RIMS.tube,
  wobble: 0.012,
  ring: { rise: 0.24 },
  cut,
});

// "Folded manipulator limbs", grown as one pair of fins (docs/factions.md,
// the Commune's third rule): two flippers at one station, each a leaf on a
// narrow stalk laid back along the after flank, one leaf both sides and the
// starboard one's tip drawn out aft.
const FLIPPER = { x: 8, y: -2, in: 1.2, t: 0.6, bevel: 0.2 };
pelagia.finPair(
  root,
  { membrane, ridge, vein },
  {
    name: 'flipper',
    larger: 's',
    drawn: { from: 0.7, by: 6 },
    root: [FLIPPER.x, FLIPPER.y, flankAt(FLIPPER.x, FLIPPER.y) - FLIPPER.in],
    tip: [-19, 24.5],
    width: 7.5,
    at: 0.55,
    sweep: 0.2,
    stalk: { width: 2.2, length: 0.22 },
    t: FLIPPER.t,
    bevel: FLIPPER.bevel,
    dip: 0.08,
    // "A fainter [light] along ... the claws": the limb's working end, a
    // vein down the outer half of each flipper's leading margin.
    vein: { r: 0.16, inset: 0.5, from: 0.5 },
    cut,
  }
);

// The drive, and "the tail joints": an awn, the seed's own point drawn out
// astern, with two strands of it twined round its root and a lit bud on
// each strand's end.
pelagia.twinedWhip(
  root,
  { stalk: chitin, line: ridge, tip: light },
  {
    name: 'awn',
    profile: pelagia.fairedProfile([
      [STERN, 0],
      [-45.5, 0.4],
      [-40, 0.75],
      [-33, 1.15],
      [-26.5, 1.55],
      [-23, 1.6],
      [-20.5, 0],
    ]),
    squash: SQUASH,
    phase: -Math.PI / 2,
    r: 0.3,
    tipR: 0.5,
    lines: [
      { name: 'awn_strand_1', from: -24, to: -40, phase: 0.5, turns: 1.75 },
      { name: 'awn_strand_2', from: -24, to: -33.5, phase: 0.5 + Math.PI, turns: 1.25 },
    ],
    cut,
  }
);

// "Dim photophores", unpaired: three clustered on the starboard bow, each
// its own size, and one mark on the beak, the block's rostrum.
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['photophore_1', 1.0, { at: [37.2, backAt(37.2, 5.2), 5.2], on: 'seed_hull' }],
    ['photophore_2', 0.75, { at: [36.4, backAt(36.4, 8), 8], on: 'seed_hull' }],
    ['photophore_3', 0.6, { at: [39.7, backAt(39.7, 6.5), 6.5], on: 'seed_hull' }],
    ['rostrum_mark', 0.5, { at: [43.5, backAt(43.5), 0], on: 'seed_hull' }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'abyssal-submersible-pelagia.glb', { trim: pelagia.TRIM });
