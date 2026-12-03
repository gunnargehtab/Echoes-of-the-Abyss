/**
 * The Harvester — the Commune's nodule miner, 75 m (docs/units.md; the
 * Harvester block of docs/asset-prompts-3d.md Block 3, read with the
 * Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "Industrial nodule-mining vessel (SIG 18 idle; mining follows the
 * throttle, up to 68 at Overdrive). Wide cargo body, external intake dredge
 * gear; dim at rest — running lights or marks along the hull, the dredge
 * gear dark or marked no brighter — floodlit when it mines, the same lamps
 * brighter, which reads as its loud state." — said the Commune's way: "in
 * plan, one smooth body … a few large fins or leaves trailing aft with
 * open water between them and the body; no bristled edge; symmetric as a
 * fish is, paired fins at one station with one of the pair the larger."
 *
 * Accent: the starboard vane, `trim_vane_s` — its tip drawn out aft past the port's.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). The hull #649 ported
 * was a `grownBody` orb 33 m across under four hoops, a neck, a tail cone,
 * three paddles and two fluke blades, none answering another: the law's
 * measure read a mirror of 0.85 on it, no accent, and its nearest plan the
 * dormant Thurible's. The block did not move; every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true
 * at 75 m along +X, the hull axis at y = 0: the body's nose is on the bow
 * at +37.5 and the fluke's two points on the stern at −37.5, 37.5 m across
 * the vanes' margins and 16.1 m from the mid tendril's foot to the brow
 * light. 28 parts, 3,184 triangles, four materials: `chitin_hull`,
 * `growth_ridge`, `algae_membrane` and `bio_light` at 0.9.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over the back by a ray down onto the body.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, a grazer's pod**: a lathe through eleven knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.62 of its beam in
 *   height, 70.5 m from the nose at +37.5 to its tail point at −33 and
 *   closed at both. Blunt at the mouth, 22.4 m across and 13.9 m deep
 *   where it is fullest at x = +20, right abaft the mouth, and drawn down
 *   all the way from there to the stock the fluke grows from: no two
 *   stations of the flank are parallel and none is narrower than the one
 *   abaft it.
 * - **The intake, under the upper lip**: `intake_scoop`, the lower jaw, a
 *   crescent 9.6 m across from x = +28.5 to +36, hung from y = −1.6 down
 *   to −4.8; seven `baleen_plate_*` raked across its mouth from x = +32.1
 *   to +36.3, the middle one the tallest at 4.3 m; and three
 *   `feed_tendril_*` trailing aft from under it, 3.5, 4 and 5 m, the mid
 *   one's foot at y = −8.5, the lowest point of the hull. All of it lies
 *   inside the body's outline from above and 1.2 m abaft the bow.
 * - **Four growth rings**, two on the head at x = +27 and +18.5 and two on
 *   the tail at −17 and −24: ridges let 0.15 to 0.31 m inside the skin at
 *   the beam, so the outline is the body's own, and pressed less than the
 *   body so they stand 0.66, 0.63, 0.21 and 0.09 m over the back and as
 *   much under the keel (`growthRings`).
 * - **The hold, two lobes slung along the bilges** (`cargoLobes`): the
 *   port one 24 m long from x = −6 to +18 and down to y = −8.0, a metre
 *   under the keel; the starboard 20 m from −1 to +19 and down to −7.0.
 *   Their flanks are 8.6 and 8.2 m off the keel where the body is 10 m and
 *   more: wholly inside the outline.
 * - **One pair of trim vanes at one station**, x = −10 (`finPair`,
 *   `leafFin`): each a leaf on a stalk 1.6 m across, rooted 0.5 to 0.6 m
 *   inside the flank and a metre under the axis, its tip aft. Both are
 *   one leaf, 7.5 m across the blade and 18.7 m off the keel; the port one
 *   ends at x = −28.0 and the starboard one's tip is drawn out to −33.9.
 * - **The fluke**: `tail_fluke`, one plate lying flat off the stock, a
 *   shallow crescent 14.6 m across and 7.25 m long, its root 0.63 m inside
 *   the body at x = −30.25 and its two points on the stern.
 * - **Five running lights** along the back, buds of 0.5 to 0.7 m: on the
 *   brow at x = +30.6, to port at +12, to starboard at +3, to port again
 *   at −8 and on the tail at −27. No two answer across the keel.
 *
 * THE PLAN (`node tools/hull-models/plans.mjs`, off the baked map): mirror
 * 0.96, fill 0.49, no waist, one limb a side. The nearest plan is the
 * Drifter's at 0.74, its own navy's and a hull a player fields; the
 * dormant Verger's is next at 0.71. The nearest of another navy's is the
 * Consortium's Caisson at 0.70, then the Knights' Harvester at 0.65.
 *
 * It shares the Drifter's skeleton, and says so: one pod, one pair of
 * leaves abaft amidships, a crescent fluke. That is on purpose, since the
 * Drifter's nearest fielded plan was another navy's until this hull (the
 * Consortium's Cruiser at 0.68; hulls/drifter.mjs). Four things a player
 * can point at tell them apart at the floor. The Harvester's bow is blunt
 * and its body fullest in the forward third, where the Drifter is pointed
 * at both ends and fullest amidships. Its body is 0.30 of its length
 * across and the Drifter's 0.23. It is 37.5 px long there and the Drifter
 * 31. And its back is bare between the rings, where the Drifter carries
 * two bays under valves.
 *
 * THE BLOCK CHANGED: nothing. It is the one block four navies answer.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **How wide "wide" is.** The body is 22.4 m across where the port's was
 *   33 m: 0.30 of the length where it was 0.44, 3.3 beams long where it
 *   was 2.3, against a block whose first adjective is "wide". It is what
 *   the plan cost. Read in 2D against the live roster before a part was
 *   built, a blunt pod with one pair of vanes and a fluke sat at 0.76 to
 *   the Drifter at 0.27 of its length across, 0.73 at 0.30, and 0.64 at
 *   0.33 and wider, where its nearest plan became the Consortium's
 *   Caisson at 0.71 to 0.72. So 0.30 is the widest this hull can be and
 *   keep a Commune neighbour, and it is still the widest pod the navy
 *   fields: the Verger's is 0.27, the Drifter's 0.23, the Spinner's 0.22.
 * - **Where the dredge gear is.** Slung under the upper lip and inside the
 *   outline. A first cut carried the scoop out past the nose, and its
 *   square corners in plan read as the Consortium's bow. So the gear does
 *   not show from straight above, and from the conn's 55° only the jaw's
 *   rim shows under the lip; it is seen from the bow quarter and abeam.
 *   The blunt bow is what says "intake" on the chart.
 * - **One pair of vanes, at one station.** The port had a dorsal blade and
 *   two paddles, none a pair. The law asks for paired fins at one station
 *   with one the larger: both are one leaf and the starboard tip is drawn
 *   out 5.9 m, which is 3 px at the floor (0.5 px/m). They sit abaft
 *   amidships since a leaf trails aft.
 * - **The drive is a fluke**, one plate, where the port had a neck, a
 *   capped cone and two blades.
 * - **What went.** The neck and tail cone; `dorsal_blade`, `paddle_port`,
 *   `paddle_starboard`, `tail_fluke_upper` and `tail_fluke_lower`; the
 *   four hoops as hoops; the export's two point lights (`glow`), which no
 *   map baked and the conn view did not load.
 * - **What moved, declared.** All five lamps keep their names and none is
 *   where it was: `brow_light` at x = +30.6 where it was at +27;
 *   `flank_light_port` at (+12, z −6.5) where it was at (+8.2, −12.5);
 *   `flank_light_starboard` at (+3, +5.8) where it was at (+7.4, +11.8);
 *   `cargo_light` on the back at (−8, −1.6) where it was under the port
 *   bilge at (+1.2, −16.2), y −3.6, unseen from above; `tail_light` at
 *   −27 where it was at −30.1.
 * - **What it cost, declared.** 28 parts where there were 30 and 3,184
 *   triangles where there were 3,396. The generated outline is 21
 *   vertices where it was 33. The baked map is 300 by 151 px where it was
 *   300 by 211, and the plan 1,388 m² where it was 1,576. The model is
 *   16.1 m from foot to top where it was 34.6, so the sprite's relief is
 *   spread over half the range (packages/frontend/src/game/bake.ts) and
 *   the mean of the rim wash term, 0.55 (1 − h)³, is 0.027 where it was
 *   0.046. The two vanes are blades to the client's High surface, 3.43
 *   and 2.78 depths long over the 2.35 `SURFACE` draws its line at
 *   (factions/pelagia.mjs), as the port's three paddles and two fluke
 *   blades were; the fluke is not, at 2.01.
 *
 * THE VALUE. 0.19 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo where the port's was 0.07: the two vanes and the
 * fluke are `algae_membrane` lying face up, where two of the port's
 * three paddles and both its fluke blades stood on edge. The block's rest state is "dim", not
 * "nearly black", and the Drifter reads 0.27 at SIG 4; it is said here so
 * it is not found.
 *
 * THE LIGHT. SIG 18 is the glow table's second band, "dim — running
 * lights or marks", and that is what is here: five buds of `bio_light` at
 * 0.9, the port's strength, seated on the back half their radius in
 * (`lightBuds` `on`). The audit reads 3.4 m² facing up from five lit
 * parts and names none hidden or floating. The bake at E(18) = 1.63 reads
 * a raw E of 1.95 and applies ×0.836.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs harvester-pelagia`): 29
 * pairs meet and every one is a mount: the body with each ring, lobe,
 * tendril, vane, midrib and lamp, with the scoop and with the fluke; the
 * scoop with its seven plates; each vane with its midrib.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `trim_vane_p`,
 * `cargo_lobe_p`, `flank_light_port` and `feed_tendril_port` are at −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither list.
 * The port's body was a table the rule could not reach, and its two rings
 * were the measure's; both are gone.
 */
import { THREE, drawn, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 75;
const BOW = L / 2;
const STERN = -L / 2;

/** The running lights' strength: the approved export's own (#888), kept. */
const LAMP = 0.9;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const light = pelagia.ink.bioLight(LAMP);

const root = new THREE.Group();
root.name = 'pelagia_harvester';

/**
 * The body's knots, `[x, r]` stern first: a grazer. Blunt at the mouth,
 * fullest right abaft it and drawn down all the way from there to the
 * stock the fluke grows from, so no two stations of the flank are
 * parallel. The upper lip is the profile's own closing round at the bow; the
 * lower jaw, the scoop, is slung under it and inside its outline.
 */
const SQUASH = 0.62;
const PROFILE = pelagia.fairedProfile([
  [-33, 0],
  [-31, 1.3],
  [-25, 3.2],
  [-15, 6.0],
  [-3, 8.8],
  [10, 10.6],
  [20, 11.2],
  [28, 10.6],
  [33.5, 8.6],
  [36.4, 5.2],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The back's height at `(x, z)`, on the body's facets as cut. */
const backAt = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);
/** The flank's reach off the keel at `x`, `y` under the axis: the ideal section's. */
const flankAt = (x, y) => rAt(x) * Math.sqrt(1 - (y / (rAt(x) * SQUASH)) ** 2);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// Four growth rings, two on the head and two on the tail: ridges round the
// body, let inside the skin at the beam so the outline stays the body's
// own, and pressed a little less than it so they stand proud of the back
// and of the keel.
const RING = { tube: 0.5, inset: 0.3 };
pelagia.growthRings(root, ridge, {
  stations: [27, 18.5, -17, -24].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.12,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.5 },
  cut,
});

// "Wide cargo body": the hold shows as two lobes slung low along the
// bilges, the port one the larger and lower, each inside the body's outline
// from above.
pelagia.cargoLobes(root, chitin, {
  lobes: [
    ['p', 6, -3.8, -4.4, 12, 4.2, 4.2, 0.06],
    ['s', 9, -3.4, 4.6, 10, 3.6, 3.6, -0.05],
  ],
  cut,
});

// "External intake dredge gear": the lower jaw, a scoop slung under the
// upper lip; seven baleen plates
// raked across its mouth, the middle one the tallest; and three feed
// tendrils hanging from under it, trailing aft, no two alike.
const JAW = { halfWidth: 4.8, outer: 6.4, inner: 3.0, from: 28.5, to: 36, y: -1.6 };
pelagia.intakeScoop(root, ridge, {
  halfWidth: JAW.halfWidth,
  outer: JAW.outer,
  inner: JAW.inner,
  depth: JAW.to - JAW.from,
  ...drawn([0, JAW.y, JAW.from]),
});
pelagia.baleen(root, ridge, {
  rank: {
    count: 7,
    pitch: 1.2,
    at: [0, -1.7, 34.2],
    t: 0.45,
    h: 3.4,
    taper: 0.22,
    d: 3.2,
    rake: -0.35,
    splay: 0.045,
  },
});
pelagia.tendrils(root, ridge, {
  cut,
  tendrils: [
    ['starboard', [31, -4.6, 2.6], 4, 0.34, 0.5],
    ['mid', [32.5, -5.4, 0.4], 5, 0.38, 0.55],
    ['port', [30.5, -4.8, -2.4], 3.5, 0.3, 0.45],
  ],
});

// One pair of vanes at one station abaft amidships, each a leaf on a
// narrow stalk trailing aft; one leaf both sides, the starboard one's tip
// drawn out aft.
const VANE = { x: -10, y: -1.0, in: 0.9, t: 0.45, bevel: 0.15 };
pelagia.finPair(
  root,
  { membrane, ridge },
  {
    name: 'trim_vane',
    larger: 's',
    drawn: { from: 0.7, by: 6 },
    root: [VANE.x, VANE.y, flankAt(VANE.x, VANE.y) - VANE.in],
    tip: [-28, 17.2],
    width: 7.5,
    sweep: 0.2,
    stalk: { width: 1.6, length: 0.2 },
    t: VANE.t,
    bevel: VANE.bevel,
    dip: 0.07,
    midrib: { r: 0.22 },
    cut,
  }
);

// The muscle-drive fluke: one plate lying flat off the tail stock, a
// shallow crescent, its two points on the stern.
pelagia.tailFluke(root, membrane, {
  name: 'tail_fluke',
  at: -30.4,
  tip: STERN,
  cleft: -34.6,
  span: 14.6,
  stock: 2.0,
  lead: 0.35,
  trail: -0.15,
  t: 0.45,
  bevel: 0.15,
});

// "Dim at rest — running lights or marks along the hull": five buds along
// the back, brow to tail, no two answering across the keel.
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['brow_light', 0.7, { at: [30.5, backAt(30.5), 0], on: 'pod_body' }],
    ['flank_light_port', 0.6, { at: [12, backAt(12, -6.4), -6.4], on: 'pod_body' }],
    ['flank_light_starboard', 0.6, { at: [3, backAt(3, 5.6), 5.6], on: 'pod_body' }],
    ['cargo_light', 0.6, { at: [-8, backAt(-8, -1.6), -1.6], on: 'pod_body' }],
    ['tail_light', 0.5, { at: [-27, backAt(-27), 0], on: 'pod_body' }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'harvester-pelagia.glb');
