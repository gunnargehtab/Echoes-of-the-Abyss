/**
 * The Drifter — the Commune's transport, 62 m (docs/units.md, "The
 * transports"; the Drifter block of docs/asset-prompts-3d.md Block 3, read
 * with the Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "The quiet way in, 62 m — two berths of hull at 90 m/s and SIG 10 (4 idle;
 * 10 cruise; 16 with a full hold; no weapon; 300 hull). A slim seed-pod hull
 * of grown shell, the two berths as a pair of swelling bays amidships under
 * valves of grown shell that open like a bivalve, the membrane showing at
 * their lips, a single muscle-drive fluke astern and trim vanes rather than
 * planes. Almost dark: a faint bioluminescent seam along each bay,
 * brightening only as it opens, and one navigation mark at the bow." — said
 * the Commune's way: "in plan, one smooth body … a few
 * large fins or leaves trailing aft with open water between them and the
 * body; no bristled edge; symmetric as a fish is, paired fins at one
 * station with one of the pair the larger."
 *
 * Accent: the starboard trim vane, `trim_vane_s` — the larger of the pair.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). The hull #783 built to
 * this block was a pod with its two bays standing out of the flanks as
 * lobes, three vanes none of which answered another, and a fluke on a
 * waisted stock: the law's measure read a body waist on it. The block
 * moved in one clause, which "THE BLOCK CHANGED" gives; every number below
 * is a shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them.
 * Metre-true at 62 m along +X, the hull axis at
 * y = 0: the body's nose is on the bow at +31 and the fluke's two points
 * on the stern at −31, 30.2 m across the vanes' margins and 9.94 m from
 * the keel to the lips' crests. 21 parts, 4,436 triangles, five
 * materials: `chitin_hull`, `growth_ridge`, `algae_membrane`, `bio_vein`
 * at 0.2 and `bio_light`. Built in its resting state, as
 * docs/models-plan.md §3.5 says a stated hull is: the valves shut, the
 * membrane's lips closed on the seam where they meet.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over the back by a ray down onto the body; a
 * leaf's run and widths in plan, square to the line from its root to its
 * tip.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, the seed pod**: a lathe through eleven knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.6 of its beam in
 *   height, 58 m from the nose at +31 to its tail point at −27 and closed
 *   at both, 14.0 m across and 8.4 m deep where it is fullest at x = +3,
 *   a little forward of amidships, and drawn out long astern.
 * - **Four growth rings** round it at x = +22.5, +14.5, −13 and −20, two
 *   either side of the bays: ridges let 0.06 to 0.17 m inside the skin at
 *   the beam, so the outline from above is the body's own, and pressed
 *   less than the body so they stand 0.30, 0.46, 0.35 and 0.18 m over the
 *   back and as much under the keel (`growthRings`).
 * - **The two bays on the back amidships**, one a side of the keel line
 *   (`cargoLobes`): the port one 16 m long from x = −6.5 to +9.5, the
 *   starboard 15 m from −4.5 to +10.5, each an orb of chitin sunk in the
 *   shoulder under it, its crown 1.2 m over the body's and its flank
 *   6.7 m off the keel where the body is 7.0 m — wholly inside the
 *   outline. Over each, the valves shut: two quarter-shells of ridge
 *   hinged at the bay's waterline and meeting on its crown (`bayValves`).
 *   Along that crown the membrane shows as two lips, a roll either side
 *   of the line the valves part on, each 0.91 m across from above on the
 *   crown and drawn thin to 0.36 m at its ends, its inner edge 0.12 to
 *   0.15 m from that line the whole way on each bay's −z roll and 0.19
 *   to 0.21 m on its +z roll: from above the pair is a lens,
 *   2.15 m across amidships and 1.1 m a metre inside either end of the
 *   15.4 m that shows to port and the 14.5 m to starboard (rays cast
 *   down every 5 cm), the crests 0.18 m over the valves' crown, run down
 *   the shell into the body at both ends, where each end is 0.57 m and
 *   more under the skin (`bayLips`); and between the lips the seam,
 *   14.6 m long to port and 13.7 m to starboard (`baySeams`).
 * - **One pair of trim vanes at one station**, x = −9, abaft the bays
 *   (`finPair`, `leafFin`): each a leaf on a narrow stalk, rooted 0.6 m
 *   under the axis with its root corners 0.33 m and more inside the flank,
 *   dipped 0.08 rad, trailing aft. The starboard leaf runs 16.7 m from
 *   root to tip, 6.6 m across its blade and 1.4 m across its stalk, to
 *   x = −23 and 15.6 m off the keel; the port one is the same leaf at 0.9
 *   of it — 15.1 m, 5.9 m and 1.2 m, to x = −21.6 and 14.5 m off the
 *   keel. Each carries a ridge midrib.
 * - **The drive fluke**, `drive_fluke`: one plate lying flat, rooted 1.4 m
 *   across at x = −24.9 with its root corners 0.17 m inside the tail,
 *   spreading to 12.5 m across at its two points on the stern, the
 *   trailing margin between them a shallow crescent in to x = −29.2 on
 *   the keel line (`tailFluke`).
 * - **Three lights**, below.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs drifter` read the baked
 * map on 3 December 2026: mirror 0.94; no waist; no forked reach; one part
 * a side standing 4 m clear, 10.9 m to port and 12.3 m to starboard;
 * nearest plan the Commune's Verger at 0.77, its nearest kin, under the
 * 0.85 at which two kinds read as one; the nearest of another navy's is
 * the Consortium's Cruiser at 0.68. What the measure asks of the shape is
 * in pelagia.mjs, over the builders: a stalk under 1.86 m here (3 % of
 * the length), and a fluke rooted in the last 15 % of the length, where
 * the measure counts no waist.
 *
 * That nearest plan is a hull nobody meets. The Commune's Verger is a
 * dormant variant, which nothing loads (docs/models-plan.md §3.4). Of
 * the plans a player can field the nearest to this one is the Commune's
 * Chorister at 0.718, read on 4 December 2026, since #2028's last
 * instalment rebuilt that hull as a bluff-bowed seed with one pair of fins
 * (hulls/chorister-pelagia.mjs says what tells the two apart). Until
 * then it was another navy's, the Consortium's Cruiser at 0.680, with
 * the nearest fielded Commune one the Runner's at 0.613; both still read
 * so. The law counts the dormant maps, so the band held either way.
 * #2028's third instalment twice drew the Harvester on this
 * skeleton to give this hull a fielded Commune neighbour, at 0.74 and
 * 0.76, and both read as an animal; that hull is a wide pod now and
 * overlaps this one 0.47 (hulls/harvester-pelagia.mjs).
 *
 * The Verger is this skeleton at another beam — one pod, one pair of
 * leaves abaft the bays — and the two are told apart by four things a
 * player can point at. The Drifter's body is 0.23 of its length across
 * and the Verger's 0.27. Its vanes are slim, two and a half times as long
 * as they are wide, where the Verger's are paddles under twice as long as
 * wide. It ends in a crescent fluke 12.5 m across where the Verger's
 * tail draws down to a siphon's mouth 4.8 m across. And its bays are two
 * long swellings on the back, under valves, where the Verger's four are
 * hatch rings low on the flanks under a dome.
 *
 * THE BLOCK CHANGED, and why (#2028). It put the bays "under a membrane
 * that opens like a bivalve", and the hull #783 built to it clad both
 * valves of each bay in `algae_membrane`. On this body, with the bays on
 * the back, that laid two pale patches 16 by 6.8 m face up on the
 * roster's quietest hull (THE VALUE, below). A bivalve's valves are shell
 * and its soft margin shows where they gape, so the block now asks for
 * "valves of grown shell that open like a bivalve, the membrane showing
 * at their lips", and that is what is built: the shells in
 * `growth_ridge`, the membrane the two lips along the seam. Nothing else
 * in the block moved.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The fin is a fluke** (#783): one horizontal paddle spanning the
 *   keel, the tail every other Commune block calls a fluke, and not a
 *   fish's vertical caudal, because a fin that is to be read in plan has
 *   to have plan area. A shallow crescent, where the Light Scout's forks
 *   deep and the Corvette's is one round.
 * - **One pair of vanes, at one station.** "Trim vanes rather than planes"
 *   was three leaves, none a pair; the law asks for paired fins at one
 *   station with one the larger, so the plural is the pair. Starboard the
 *   larger, by a ninth, the smaller drawn inside the larger's mirror image
 *   (`finPair`). They sit abaft the bays and not forward where a
 *   submarine carries its bow planes: a leaf trails aft, and one rooted
 *   forward would lie along the bays.
 * - **The bays are on the back, not in the flanks**, so the outline is one
 *   smooth body, and they are not quite a pair: the port bay is a metre
 *   the longer and sits a metre and a half further aft, the starboard is
 *   the fuller. Pods sit where they grew (`cargoLobes` refuses a matched
 *   pair). They are 16 and 15 m long where main's were 18 and 16.8 m:
 *   at main's lengths on this body the two inboard valves were the
 *   median panel the facet audit reads from above and its edge was 5.2 m
 *   against a band of 1.5 to 5; it reads 4.0 m over 16 panels now.
 * - **How slim "slim" is.** The body is 14.0 m across where it was
 *   11.2 m, a quarter wider, so the length is 4.4 beams where it was
 *   5.5, against a block whose first adjective is "slim". The beam is
 *   what the bays cost once they left the outline: two swellings 6.4 and
 *   6.6 m across ride side by side on the back, inside it. At 0.23 of
 *   its length across the body sits with the Spinner's at 0.22, wider
 *   than the Blight's slim pod at 0.17 and slimmer than the Verger's at
 *   0.27; it is the wide end of slim, and said here so it is not found.
 * - **The lips are a lens.** Two rolls of one girth either side of the
 *   seam were two pairs of parallel pale bars from above, a pair of
 *   rails. Each is fullest on the crown and drawn thin to its ends, the
 *   inner edge kept straight along the seam so the seam's light is not
 *   covered, and the outer edge drawn in: a mouth shut, its corners
 *   closed.
 * - **A bow mark** (#783). The block names no light but the two seams;
 *   the band table's floor row is "navigation marks only", which licenses
 *   a mark at every band (docs/asset-prompts-3d.md, "Glow encodes
 *   loudness"), and a pair of seams says nothing about which way the hull
 *   is facing. It burns at strength 1 where the seams burn at a fifth
 *   (`SEAM` below): a mark dimmed with the seams would read as a third
 *   seam.
 * - **What went.** The dorsal vane, `trim_vane_dorsal`, and the two
 *   forward vanes' places and shapes; the bays' lobes in the outline.
 * - **What it cost, declared.** 21 parts where there were 18, the two
 *   midribs and the two bays' lips in and the dorsal vane out, and 4,436
 *   triangles where there were 1,752. The three lamps keep their names;
 *   `nav_bow` is at x = +24.8 where it was at +27, and the seams are on
 *   the back, 3.4 and 3.5 m off the keel, where they were 4.1 and 4.2 m.
 *   The generated outline keeps its 19 vertices. The baked map is 248 by
 *   121 px where it was 248 by 66, and the plan 720 m² where it was
 *   586 m². The model is 9.94 m from keel to top where it was 8.9 m, so
 *   the sprite's relief is spread over a taller range
 *   (packages/frontend/src/game/bake.ts) and the mean of the rim wash
 *   term, 0.55 (1 − h)³, is 0.051 where it was 0.029: the vanes lie low
 *   in it.
 * - **What moved, declared.** The body's tail point is at x = −27 where
 *   it was at −25. `growth_ring_0` and `growth_ring_1` changed places:
 *   `_0` is the forward one now, at x = +22.5, and `_1` at +14.5, where
 *   `_0` was at +13.5 and `_1` at +22.5. The fluke is 6.15 m long and
 *   12.5 m across, the same either side of the keel, where it was 8.7 m
 *   long and 9.5 m across with its starboard lobe half a metre the
 *   wider. And the two vanes are blades to the client's High surface
 *   where no part of this hull was: each is 2.62 depths long, over the
 *   2.35 `SURFACE` draws its line at (factions/pelagia.mjs), so the
 *   membrane's rays run along their midribs. The lips are not: both
 *   rolls of a bay are one part, 0.50 of its depth through.
 *
 * The valves are the one thing here that is a state made into geometry
 * (§3.5): what parts when a bay opens is the seam, and the seam is where
 * the light is. The membrane's *opening* is a later band and is not
 * modelled (§3.2 rule 2): the valves and their lips are cladding, unlit,
 * and only the seam carries a lamp. Single-sided, as `growth_ridge` and
 * `algae_membrane` both are (factions/pelagia.mjs); each shell's one open
 * edge is its equator, facing down, and it nests 4 % proud of a closed
 * lobe, so there is no hole to see into from above the waterline (#891
 * checked the four shells as #783 built them).
 *
 * THE VALUE. The quietest hull in the roster should be the darkest plan
 * in it, and a first cut under #2028 was not: with the valves clad in
 * `algae_membrane` two pale patches 16 by 6.8 m lay face up on the back,
 * and 0.39 of the plan was brighter than a linear luminance of 0.1 on
 * the baked albedo where main's was 0.34. With the valves' faces in
 * ridge and the membrane at the lips it is 0.27, the vanes, the fluke
 * and the lips being what is left of it. The game's own frame does not
 * show that change: tools/hull-renders scene.html, at SIG 4 in the
 * Commune's water, reads 8,671 of the hull's pixels over 0.1 against
 * 6,482 for main's hull and 8,512 for the membrane valves, because under
 * its key every cladding on this hull lights to about one value and the
 * body is a quarter wider. What the valves' ink changes is the chart's
 * sprite, which is drawn from the albedo.
 *
 * THE LIGHT. SIG 4 is the glow table's first band, "nearly black,
 * navigation marks only", and this block's "almost dark": two
 * `bay_seam_*` beads of `bio_vein` on the valves' crowns, burning at a
 * fifth of the Spinner's vein (`SEAM` below says why), and one `nav_bow`
 * of `bio_light`, a bud of 0.45 m seated on the back with its centre a
 * quarter-metre over the skin (`lightBuds` `on`). The audit reads
 * bay_seam_p 3.50 m², bay_seam_s 4.25 m² and nav_bow 0.31 m² — 8.1 m²
 * facing up from three lit parts, and names none hidden or floating. The
 * bake at E(4) = 0.60 reads a raw E of 3.93 and applies ×0.153: the
 * quietest hull in the roster, its gain 9.8 times the ×1/64 floor
 * docs/models-plan.md §3.2 warns the quiet end about.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `trim_vane_p`,
 * `cargo_lobe_p`, `bay_valve_*_p`, `bay_lips_p` and `bay_seam_p` are at
 * −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 62;
const BOW = L / 2;
const STERN = -L / 2;

/**
 * How faintly the seams burn: a fifth of the Spinner's vein. The bake dims
 * a map onto E(4) whatever the file says; the conn view does not — its
 * `recolor` keeps the file's `emissiveIntensity` and `applyLiveGlow` writes
 * that times the SIG factor (rosterModels.ts) — so there the fifth is a
 * fifth, linear: at strength 1 these two seams would burn as the Spinner's
 * vein does on a hull half as loud. "Faint" is the conn view's number, and
 * the conn view is where it holds.
 */
const SEAM = 0.2;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const vein = pelagia.ink.bioVein(SEAM);
const light = pelagia.ink.bioLight();

const root = new THREE.Group();
root.name = 'pelagia_drifter';

/**
 * The body's knots, `[x, r]` stern first: a seed pod, fullest forward of
 * amidships where the bays ride and drawn out long astern to the stock
 * the fluke grows from.
 */
const SQUASH = 0.6;
const PROFILE = pelagia.fairedProfile([
  [-27, 0],
  [-25.2, 0.95],
  [-21.5, 2.2],
  [-15, 4.3],
  [-6, 6.3],
  [3, 7.0],
  [12, 6.5],
  [20, 4.9],
  [26, 2.7],
  [29.6, 1.0],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// Four growth rings, two either side of the bays: ridges round the body,
// let inside the skin at the beam so the outline stays the body's own, and
// pressed a little less than it so they stand proud of the back and keel.
const RING = { tube: 0.4, inset: 0.14 };
pelagia.growthRings(root, ridge, {
  stations: [22.5, 14.5, -13, -20].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.15,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.4 },
  cut,
});

// The two bays: a pair of swellings on the back amidships, one a side of
// the keel line, each an orb of chitin sunk in the shoulder under it and
// wholly inside the body's outline from above.
const BAYS = [
  { side: 'p', at: [1.5, 1.5, -3.5], radii: [8.0, 3.9, 3.2] },
  { side: 's', at: [3.0, 1.6, 3.4], radii: [7.5, 3.8, 3.3] },
];
pelagia.cargoLobes(root, chitin, {
  lobes: BAYS.map(({ side, at, radii }) => [side, ...at, ...radii]),
  cut,
});
// The valves over each, shut: two shells of ridge meeting on the crown, and
// along the line they meet on, the membrane's lips (the header, THE BLOCK
// CHANGED).
pelagia.bayValves(root, ridge, { bays: BAYS, cut });
pelagia.bayLips(root, membrane, { bays: BAYS, cut });

// "Trim vanes rather than planes": one pair of leaves at one station abaft
// the bays, each on a narrow stalk and trailing aft, starboard the larger.
const VANE = { x: -9, y: -0.6, in: 0.8, t: 0.3, bevel: 0.12 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'trim_vane',
    larger: 's',
    ratio: 0.9,
    root: [VANE.x, VANE.y, rAt(VANE.x) - VANE.in],
    tip: [-23, 14.5],
    width: 6.4,
    sweep: 0.2,
    stalk: { width: 1.3, length: 0.2 },
    t: VANE.t,
    bevel: VANE.bevel,
    dip: 0.08,
    midrib: { r: 0.2 },
    cut,
  }
);

// The single muscle-drive fluke: one plate lying flat off the tail stock,
// a shallow crescent, its two points on the stern.
pelagia.tailFluke(root, membrane, {
  name: 'drive_fluke',
  at: -25,
  tip: STERN,
  cleft: -29.2,
  span: 12.5,
  stock: 1.6,
  lead: 0.35,
  trail: -0.15,
  t: 0.4,
  bevel: 0.15,
});

// "Almost dark": a faint seam of vein along each bay's crown where the
// valves meet, and one bow mark. That is the whole resting light of the
// quietest hull in the roster.
pelagia.baySeams(root, vein, { bays: BAYS, cut });
pelagia.lightBuds(root, light, {
  cut,
  buds: [['nav_bow', 0.45, { at: [25, 3, 0], on: 'pod_body' }]],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'drifter-pelagia.glb');
