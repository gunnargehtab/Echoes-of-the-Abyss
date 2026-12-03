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
 * was a `grownBody` orb 33 m across under five hoops, a neck, a tail cone,
 * three paddles and two fluke blades, none answering another: the law's
 * measure read a mirror of 0.85 on it, no accent, and its nearest plan the
 * dormant Thurible's. The block did not move; every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true
 * at 75 m along +X, the hull axis at y = 0: the dredge fan's middle
 * scallop is on the bow at +37.5 and the fluke's two points on the stern
 * at −37.5, 37.5 m across the vanes' margins and 15.5 m from the foot of
 * `growth_ring_1` under the keel to the top of `cargo_lobe_fore`. 28
 * parts, 3,872 triangles, four materials: `chitin_hull`, `growth_ridge`,
 * `algae_membrane` and `bio_light` at 0.9.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a ring's let-in and its height over the back against the
 * body's own profile at its station; a root's depth inside the body from
 * its vertices against the body's rings; a map figure on the baked
 * albedo's alpha over 16 of 255.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The dredge fan**, `dredge_fan`: one plate in the ridge finish,
 *   grown out from under the nose and round ahead of it, 13.3 m long from
 *   x = +24.2 to the bow and 15.8 m across, 1.3 m thick over its bevel
 *   and lying 1.35 to 2.65 m under the axis. Its front edge is five
 *   scallops a metre deep. 6.0 m of it stands ahead of the nose and up
 *   to 2.8 m shows either side of it, so the fan and not the pod is the
 *   bow, from above and from the conn; its root is 4 m inside the body.
 * - **Five fan ribs**, `fan_rib_1..5`: one along each scallop in the
 *   body's own darker skin, 4.2 to 5.6 m long and 1.0 to 1.4 m across,
 *   standing 0.3 m over the plate. Wholly outside the body but the two
 *   outermost, whose inner ends run under the nose.
 * - **Three feed tendrils**, `feed_tendril_*`: hung from the notches
 *   between the scallops and trailing aft under the fan, 3.5, 4 and 5 m,
 *   the mid one's foot at y = −5.4. None is inside the body. They are
 *   seen from abeam and from below the bow, not from straight above.
 * - **One body, a pod**: a lathe through eleven knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.62 of its beam in
 *   height, 64.5 m from its blunt nose at +31.5 to its tail point at −33
 *   and closed at both. 22.4 m across and 13.9 m deep where it is
 *   fullest at x = +19, in the forward third, and drawn down all the way
 *   from there to the stock the fluke grows from: no two stations of the
 *   flank are parallel and none is narrower than the one abaft it.
 * - **Five growth rings**, two forward at x = +24 and +20 and three on
 *   the tail at −15.5, −20.5 and −25: ridges 1.6 to 2.3 m wide, let
 *   0.35 m inside the skin at the beam, so the outline is the body's
 *   own, and pressed less than the body so they stand 0.72, 0.79, 0.30,
 *   0.17 and 0.05 m over the back and as much under the keel
 *   (`growthRings`).
 * - **The hold, three lobes on the back** (`cargoLobes`), in the ridge
 *   finish, in single file between the rings and none on the keel line:
 *   `cargo_lobe_fore` 10.8 m long at x = +12.5 and 1.8 m to starboard,
 *   `cargo_lobe_mid` 9.6 m at +1.5 and 2 m to port, `cargo_lobe_aft`
 *   8.2 m at −8 and 1 m to starboard. Each is half sunk in the back and
 *   stands 1.2, 1.0 and 0.9 m over it. All lie inside the outline.
 * - **One pair of trim vanes at one station**, x = −10 (`finPair`,
 *   `leafFin`): each a leaf on a stalk 1.6 m across, rooted 0.5 to 0.6 m
 *   inside the flank and a metre under the axis, its tip aft. Both are
 *   one leaf, 7.5 m across the blade and 18.7 m off the keel; the port one
 *   ends at x = −28.0 and the starboard one's tip is drawn out to −33.9.
 * - **The fluke**: `tail_fluke`, one plate lying flat off the stock, a
 *   shallow crescent 14.6 m across and 7.25 m long, its root 0.49 m inside
 *   the body at x = −30.4 and its two points on the stern.
 * - **Five running lights**, buds of 0.5 to 0.7 m: on the back at
 *   x = +27.7, to port at +12, to starboard at +3, on the aft hold lobe
 *   at −8 and on the tail at −28.5. No two answer across the keel.
 *
 * LARGE PARTS (docs/factions.md, at most four of 0.15 of the length,
 * 11.25 m, and over): four. The two vanes, the fluke at 14.6 m across
 * and the fan at 15.8 m. The hold lobes are 8.2 to 10.8 m.
 *
 * THE PLAN (`node tools/hull-models/plans.mjs`, off the baked map): mirror
 * 0.96, fill 0.47, no waist, one limb a side. The nearest plan is the
 * Drifter's at 0.76, its own navy's and a hull a player fields; the
 * dormant Verger's is next at 0.74. The nearest of another navy's is the
 * Consortium's Caisson at 0.67, then the Knights' Harvester at 0.66.
 *
 * It shares the Drifter's skeleton, and says so: one pod, one pair of
 * leaves abaft amidships, a crescent fluke. That is on purpose, since the
 * Drifter's nearest fielded plan was another navy's until this hull (the
 * Consortium's Cruiser at 0.68; hulls/drifter.mjs). Four things a player
 * can point at tell them apart at the floor. The Harvester's bow is a
 * round fan under a blunt nose and its body fullest in the forward
 * third, where the Drifter is pointed at both ends and fullest
 * amidships. Its body is 0.30 of its length across and the Drifter's
 * 0.23. It is 37.5 px long there and the Drifter 31. And its hold is
 * three lobes in single file down the back between rings, where the
 * Drifter carries two bays side by side under valves.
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
 * - **What the dredge gear is, and where.** A fan, ribs and tendrils at
 *   the bow, outside the body. The port's was a square scoop on rails,
 *   and a square corner in plan is the Consortium's bow; this rebuild's
 *   first cut slung a scoop and a rank of plates under the nose, inside
 *   the outline, where the body sealed them and nothing showed. A fan is
 *   round in plan, and the scallops and ribs are what say it is gear and
 *   not skin. The scoop and the plates are gone.
 * - **Where the hold shows.** On the back, in relief and in the ridge
 *   finish, which the beam study does not read. The first cut hung two
 *   lobes under the bilges, unseen from above.
 * - **What it is not.** That first cut was a blunt pod, two fins and a
 *   crescent fluke with nothing on its back, and it read as a whale. The
 *   fan at the bow, the hold on the back and five rings are the answer,
 *   and no part is named for an animal's but the lamp `brow_light`,
 *   which is the port's name kept.
 * - **One pair of vanes, at one station.** The port had a dorsal blade and
 *   two paddles, none a pair. The law asks for paired fins at one station
 *   with one the larger: both are one leaf and the starboard tip is drawn
 *   out 5.9 m, which is 3 px at the floor (0.5 px/m). They sit abaft
 *   amidships since a leaf trails aft.
 * - **The drive is a fluke**, one plate, where the port had a neck, a
 *   capped cone and two blades.
 * - **What went.** The neck and tail cone; `dorsal_blade`, `paddle_port`,
 *   `paddle_starboard`, `tail_fluke_upper` and `tail_fluke_lower`; the
 *   five hoops as hoops; `intake_scoop` and the seven `baleen_plate_*`;
 *   `cargo_lobe_p` and `cargo_lobe_s`; the export's two point lights
 *   (`glow`), which no map baked and the conn view did not load.
 * - **What moved, declared.** All five lamps keep their names and none is
 *   where it was: `brow_light` at x = +27.7 where it was at +27, on the
 *   pod's back where it was on the orb's; `flank_light_port` at
 *   (+12, z −6.5) where it was at (+8.2, −12.5); `flank_light_starboard`
 *   at (+3, +5.8) where it was at (+7.4, +11.8); `cargo_light` on the aft
 *   hold lobe at (−8, +1) where it was under the port bilge at
 *   (+1.2, −16.2), y −3.6, unseen from above; `tail_light` at −28.5
 *   where it was at −30.1. The three tendrils keep their names and hang
 *   from the fan where they hung from the scoop.
 * - **What it cost, declared.** 28 parts where there were 30 and 3,872
 *   triangles where there were 3,396. The generated outline is 24
 *   vertices where it was 33. The baked map is 300 by 151 px where it was
 *   300 by 211, and the plan 1,356 m² where it was 1,588. The model is
 *   15.5 m from foot to top where it was 34.6, so the sprite's relief is
 *   spread over less than half the range
 *   (packages/frontend/src/game/bake.ts) and the mean of the rim wash
 *   term, 0.55 (1 − h)³, is 0.043 where it was 0.049. The two vanes are
 *   blades to the client's High surface, 3.43 and 2.78 depths long over
 *   the 2.35 `SURFACE` draws its line at (factions/pelagia.mjs), as the
 *   port's three paddles and two fluke blades were; the fluke is not, at
 *   2.01. The fan is ridge and not membrane, so that rule does not read
 *   it.
 *
 * THE VALUE. 0.20 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo where the port's was 0.07: the two vanes and the
 * fluke are `algae_membrane` lying face up, where two of the port's
 * three paddles and both its fluke blades stood on edge. The fan, the
 * rings and the hold are ridge, under that line. The block's rest state
 * is "dim", not "nearly black", and the Drifter reads 0.27 at SIG 4; it
 * is said here so it is not found.
 *
 * THE LIGHT. SIG 18 is the glow table's second band, "dim — running
 * lights or marks", and that is what is here: five buds of `bio_light` at
 * 0.9, the port's strength, seated half their radius in (`lightBuds`
 * `on`), four on the back and one on the aft hold lobe. The fan carries
 * none: "the dredge gear dark". The audit reads 3.6 m² facing up from
 * five lit parts and names none hidden or floating. The bake at
 * E(18) = 1.63 reads a raw E of 2.01 and applies ×0.809.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs harvester-pelagia`): 31
 * pairs meet and every one is a mount: the body with each ring, hold
 * lobe, vane and midrib, with four lamps, with the fan, with the fluke
 * and with the two outermost fan ribs; the fan with its five ribs and
 * three tendrils; `cargo_lobe_aft · cargo_light`; each vane with its
 * midrib. The body is not a closed part, so that tool cannot say a part
 * is inside it: the fan, ribs and tendrils were read vertex by vertex
 * against it instead, and are outside it but for the fan's root and the
 * two ribs' inner ends.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `trim_vane_p`,
 * `flank_light_port` and `feed_tendril_port` are at −z. `cargo_lobe_mid`
 * is the one hold lobe to port.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither list.
 * The port's body was a table the rule could not reach, and its two rings
 * were the measure's; both are gone.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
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
 * The body's knots, `[x, r]` stern first: one pod, blunt forward, fullest
 * in the forward third and drawn down all the way from there to the stock
 * the fluke grows from, so no two stations of the flank are parallel. Its
 * nose stops 6 m short of the bow: the dredge fan grows out from under
 * it and is the bow.
 */
const SQUASH = 0.62;
const NOSE = BOW - 6;
const PROFILE = pelagia.fairedProfile([
  [-33, 0],
  [-31, 1.3],
  [-25, 3.2],
  [-15, 6.0],
  [-3, 8.8],
  [10, 10.6],
  [19, 11.2],
  [25, 10.2],
  [28.5, 7.8],
  [30.6, 4.6],
  [NOSE, 0],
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

// Five growth rings, two forward and three on the tail: ridges round the
// body, let inside the skin at the beam so the outline stays the body's
// own, and pressed less than it so they stand proud of the back and of
// the keel, where a ring is seen from above.
const RING = { tube: 0.7, inset: 0.35 };
pelagia.growthRings(root, ridge, {
  stations: [24, 20, -15.5, -20.5, -25].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.15,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.5 },
  cut,
});

// "Wide cargo body": the hold shows on the back, three lobes in the ridge
// finish swelling out of it in single file between the rings, each its
// own size and none on the keel line, largest forward.
// `[name, x, z, [rx, ry, rz], roll]`; a lobe is sunk `HOLD_SUNK` of its
// height into the back under its station.
const HOLD_SUNK = 0.5;
const HOLD = [
  ['fore', 12.5, 1.8, [5.4, 2.6, 4.4], 0.05],
  ['mid', 1.5, -2.0, [4.8, 2.3, 3.8], -0.07],
  ['aft', -8, 1.0, [4.1, 2.0, 3.1], 0.04],
];
const holdY = (x, z, ry) => backAt(x, z) - HOLD_SUNK * ry;
pelagia.cargoLobes(root, ridge, {
  lobes: HOLD.map(([name, x, z, [rx, ry, rz], roll]) => [
    name,
    x,
    holdY(x, z, ry),
    z,
    rx,
    ry,
    rz,
    roll,
  ]),
  cut,
});

// "External intake dredge gear": the dredge fan, one plate in the ridge
// finish grown out from under the nose and round ahead of it, its front
// edge five scallops on the bow; a rib in the body's own skin lying along
// each scallop; and three feed tendrils hung from the notches between
// them, trailing aft under the fan, no two alike.
// The middle scallop's mitre stands 4 mm past the bevel, so the tip is
// drawn that much short of the bow.
const FAN = {
  x: 29,
  y: -2.0,
  t: 0.7,
  bevel: 0.3,
  tip: BOW - 29 - 0.3 - 0.0042,
  notch: 7.3,
  sweep: 78,
  root: [24.5, 4.6],
};
const fanAt = (deg, r) => [
  FAN.x + r * Math.cos((deg * Math.PI) / 180),
  r * Math.sin((deg * Math.PI) / 180),
];
const SCALLOPS = [60, 30, 0, -30, -60];
pelagia.driveFluke(root, ridge, {
  name: 'dredge_fan',
  y: FAN.y,
  t: FAN.t,
  bevel: FAN.bevel,
  outline: [
    FAN.root,
    fanAt(FAN.sweep, FAN.notch),
    ...SCALLOPS.flatMap((deg) => [
      fanAt(deg + 9, FAN.tip - 0.1),
      fanAt(deg, FAN.tip),
      fanAt(deg - 9, FAN.tip - 0.1),
      fanAt(deg - 15, FAN.notch),
    ]),
    [FAN.root[0], -FAN.root[1]],
  ],
});
// `[deg, half-length, half-width]`: a rib lying along its scallop and ending
// 0.5 m inside its tip, each its own.
const RIBS = [
  [60, 2.2, 0.55],
  [30, 2.6, 0.65],
  [0, 2.8, 0.7],
  [-30, 2.5, 0.6],
  [-60, 2.1, 0.5],
];
RIBS.forEach(([deg, half, w], i) => {
  const [x, z] = fanAt(deg, FAN.tip - 0.5 - half);
  pelagia.lobe(root, chitin, {
    name: `fan_rib_${i + 1}`,
    cut,
    at: [x, FAN.y + FAN.t / 2 + 0.05, z],
    rot: [0, (-deg * Math.PI) / 180, 0],
    scale: [half, 0.55, w],
  });
});
const hang = (deg) => {
  const [x, z] = fanAt(deg, FAN.notch - 0.2);
  return [x, FAN.y - FAN.t / 2 + 0.1, z];
};
pelagia.tendrils(root, ridge, {
  cut,
  tendrils: [
    ['starboard', hang(45), 4, 0.34, 0.5],
    ['mid', hang(-15), 5, 0.38, 0.55],
    ['port', hang(-45), 3.5, 0.3, 0.45],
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
// the back, bow to tail, no two answering across the keel; the fourth is
// on the aft hold lobe.
const [, HX, HZ, [, HRY]] = HOLD[2];
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['brow_light', 0.7, { at: [27.5, backAt(27.5), 0], on: 'pod_body' }],
    ['flank_light_port', 0.6, { at: [12, backAt(12, -6.4), -6.4], on: 'pod_body' }],
    ['flank_light_starboard', 0.6, { at: [3, backAt(3, 5.6), 5.6], on: 'pod_body' }],
    ['cargo_light', 0.6, { at: [HX, holdY(HX, HZ, HRY) + HRY - 0.1, HZ], on: 'cargo_lobe_aft' }],
    ['tail_light', 0.5, { at: [-28.5, backAt(-28.5), 0], on: 'pod_body' }],
  ],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'harvester-pelagia.glb');
