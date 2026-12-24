/**
 * The Harvester — the Commune's nodule miner, 75 m (docs/units.md; the
 * Harvester block of docs/asset-prompts-3d.md Block 3, read with the
 * Commune's FACTION block and docs/factions.md "Silhouette law").
 *
 * "Industrial nodule-mining vessel (SIG 18 idle; mining follows the
 * throttle, up to 68 at Overdrive). Wide cargo body, external intake dredge
 * gear, one work lamp hung under the bow on a short mount, its face down at
 * the floor the gear works; dim at rest — running lights or marks along the
 * hull, the dredge gear dark or marked no brighter, the work lamp as the
 * running lights — floodlit when it mines, the same lamps brighter, which
 * reads as its loud state." — said the Commune's way: "in
 * plan, one smooth body … a few large fins or leaves trailing aft with
 * open water between them and the body; no bristled edge; symmetric as a
 * fish is, paired fins at one station with one of the pair the larger."
 *
 * Accent: the starboard hold lobe, `cargo_lobe_s` — drawn out 10.4 m aft past the port's.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). The hull #649 ported
 * was a `grownBody` orb 33 m across under five hoops, a neck, a tail cone,
 * three paddles and two fluke blades, none answering another: the law's
 * measure read a mirror of 0.85 on it, no accent, and its nearest plan the
 * dormant Thurible's. The block did not move; every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true
 * at 75 m along +X, the hull axis at y = 0: the dredge fan's middle
 * scallop is on the bow at +37.5 and the paddle's round on the stern at
 * −37.5, 36 m across the two hold lobes and 15.4 m from the foot of
 * `growth_ring_2` under the keel to the top of `cargo_light`. 29 parts,
 * 4,190 triangles, four materials: `chitin_hull`, `growth_ridge`,
 * `algae_membrane` and `bio_light` at 0.9.
 *
 * Every figure here was read off the built file on 3 December 2026, after
 * the last change to its geometry before the work lamp: a part's box from
 * its vertices in the model's frame; a root's depth inside the body from
 * its vertices against the body's rings; a map figure on the baked
 * albedo's alpha over 16 of 255. The work lamp's were read the same way
 * on 20 December 2026, and the part and triangle counts with them.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The dredge fan**, `dredge_fan`: one pale plate across the bow with
 *   a veined leaf let into its top face, 32.4 m across and 10.8 m long,
 *   1.3 m thick over its bevel and lying 1.35 to 2.65 m under the axis.
 *   Its back edge is square to the keel at x = +26.7, let into the nose,
 *   with both corners rounded; its front is a half-oval of seven scallops
 *   0.9 m deep, the middle one on the bow. It stands 8.9 m outboard of
 *   the pod each side where they meet and 4.2 m, 2.1 px at the floor
 *   (0.5 px/m), outboard of the pod's widest beam, so it is the bow there
 *   as well as from the conn.
 * - **Seven fan ribs**, `fan_rib_1..7`: one along each scallop in the
 *   body's own darker skin, 4.1 to 6.2 m long, standing 0.3 m over the
 *   plate. None is inside the body.
 * - **Three feed tendrils**, `feed_tendril_*`: hung from under the fan's
 *   front and trailing aft, 3.6, 4.2 and 5.2 m, the mid one's foot at
 *   y = −5.4. None is inside the body. They show from abeam and from
 *   below the bow, not from above.
 * - **One body, a pod**: a lathe through fifteen knots faired on a
 *   monotone cubic (`fairedProfile`), pressed to 0.58 of its beam in
 *   height, 58.5 m from its blunt nose at +30 to its tail point at −28.5
 *   and closed at both. 24 m across and 13.9 m deep where it is fullest
 *   at x = +4, and drawn down aft to a stock 7 m across from x = −22.
 * - **The hold, one lobe on each flank** (`cargoLobes`), in the pod's own
 *   chitin: orbs 16 m across and 10 m deep with their centres 10 m off
 *   the keel, so each reaches 18 m off it, 6 m (3 px) outboard of the
 *   pod, and the hold is the widest thing on the hull. Both start at
 *   x = +19. `cargo_lobe_p` is 26.0 m long, to −7.0; `cargo_lobe_s` is
 *   36.4 m, to −17.4.
 * - **Five growth rings** at x = +22.5, +12, +1, −10.5 and −20.5: ridges
 *   1.7 to 2.3 m wide, let 0.35 m inside the pod's skin at the beam and
 *   pressed less than it, so they stand 0.3 to 0.8 m over the back and
 *   as much under the keel (`growthRings`). The second and third run
 *   from one hold lobe across the back to the other, and the fourth
 *   meets the starboard lobe alone.
 * - **The drive**: `drive_paddle`, one pale plate lying flat off the
 *   stock with a veined leaf let into its top face, round, no fork and no
 *   points, 15.7 m across and 11.3 m long, its root 0.70 m inside the pod
 *   at x = −26.6 and its round on the stern.
 * - **Five running lights**, buds of 0.55 to 0.8 m: on the back ahead of
 *   the hold at x = +25.6; on the port hold lobe at (+9, z −11); on the
 *   back between the lobes at (+5.5, −1.6); on the starboard hold lobe
 *   at (−7, +11.7); on the stock at −23.5. No two answer across the keel.
 * - **The work lamp**, under the nose: THE WORK LAMP, below.
 *
 * LARGE PARTS (docs/factions.md, at most four fins, leaves or fronds of
 * 0.15 of the length, 11.25 m, and over): one, the paddle at 15.7 m
 * across. The fan is not counted: it is the block's "external intake
 * dredge gear", a working part rooted through the nose and lying across
 * the bow, and the rule binds fins, leaves and fronds, which trail. The
 * two hold lobes are 26.0 and 36.4 m and are not counted either: they
 * are the body's own swellings, sessile along their whole length.
 * Counted every way a reader might, the total is four.
 *
 * THE PLAN (`node tools/hull-models/plans.mjs`, off the baked map): mirror
 * 0.90, fill 0.64, no waist, no limb. The nearest plan is the Bower's,
 * its own navy's and a hull a player fields; the Sower's is the next of
 * its own navy's. The nearest of another navy's is the Consortium's
 * Freighter, then its Derrick, since #2030 redrew them (its Bulwark, then
 * its Beacon, before): both clear under the Bower, and over the Sower.
 * `node tools/hull-models/plans.mjs harvester` reads the nearest plan
 * live.
 *
 * THE 2D STUDY, read against the live roster before a part was built and
 * read again once the Bower's plan had settled (the nearest Commune plan,
 * then the nearest of another navy's). The Bower's lobes were closed up
 * after that, which moved the built hull's reading of it a little. The
 * Consortium hulls it names are those hulls as they stood before #2030
 * redrew them:
 *
 * - The pod alone, 26 m across, with a paddle, or with a fan head and no
 *   hold, read nearest the Caisson as it stood before #2030 redrew it. A
 *   wide pod is a yard hull's plan
 *   whatever is put on its bow.
 * - With a hold lobe on each flank and no fan it read the Sower barely
 *   over the Beacon. The hold pair is what buys the Commune neighbour,
 *   and only at this size: lobes 11 m long read the Caisson over the
 *   Bower.
 * - A fan drawn as a sector from a centre abaft the forward 0.15 of the
 *   length leaves a notch 30 to 38 % deep between itself and the hold,
 *   which is the shallow waist the law refuses.
 *   A fan whose back edge is square to the keel inside the forward 0.15
 *   leaves none the measure counts. Sliced by hand off the built file,
 *   the pod is 14.7 m across at x = +26.6 against the fan's 32.4 m, a
 *   notch 55 % deep, and 5.3 m across at x = −26.8 against the paddle's
 *   15.7 m, 66 %: neither is in the 10 to 35 % the law calls a segment
 *   join, and both are over the 40 % it allows a stem.
 * - That fan, a 24 m pod, hold lobes 14 m across, a forked paddle read
 *   the Bower over the Beacon. A siphon for the paddle read the Bower
 *   over the Beacon and the Directorate's Harvester; on the sector fan
 *   the Directorate's Harvester was the nearest plan of all. A round
 *   paddle and lobes 16 m across, built, read the Bower over the Bulwark.
 * - The fan from 30 to 36 m across barely moved the Bower or the
 *   Bulwark. 32.4 m is built, the least that stands 2 px outboard of the
 *   pod's widest beam.
 * - The accent: one lobe larger all round by a quarter mirrored 0.87 and
 *   stood 3 m further out, 1.5 px, with the Bower close to the 0.85 that
 *   reads two kinds as one; by 0.4, mirror 0.79, under the band. One
 *   lobe drawn out aft and no wider, built: mirror 0.90 and 10.4 m,
 *   5.2 px.
 *
 * THE BLOCK CHANGED: nothing in #2028. It is the one block four navies
 * answer, and #2197 gave it the work lamp's clause for all four.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **How wide "wide" is.** 36 m across the hold, 0.48 of the length,
 *   where the port's orb was 33 m and 0.44. The pod is 24 m, 0.32.
 * - **Where the hold is.** On the outline, as a pair, so the role reads
 *   from the plan alone. Two lobes and not three a flank: a rank is the
 *   Directorate's.
 * - **What the dredge gear is.** A fan across the bow, broader than the
 *   pod, with ribs and tendrils. The port's was a square scoop on rails,
 *   and a square corner in plan is the Consortium's bow; the fan's two
 *   back corners are rounded and its front is scalloped.
 * - **The drive is a round paddle**, the Bower's family and not a tail
 *   fin: no fork, no crescent, no points.
 * - **Nothing trails.** No vane, no fin pair. The law allows "at most
 *   four" large trailing parts and asks for none.
 * - **What it is not.** Two earlier cuts of this rebuild were a blunt
 *   pod with a fin pair abaft amidships and a crescent fluke, and read
 *   as a whale whatever was put on the back. Nothing here is a head or
 *   a pectoral. The paddle on a stock is the navy's shared drive, as
 *   the Bower carries it, drawn round here with no fork, crescent or
 *   point. No part is named for an animal's but the lamp `brow_light`,
 *   which is the port's name kept.
 * - **What went.** The neck and tail cone; `dorsal_blade`, `paddle_port`,
 *   `paddle_starboard`, `tail_fluke_upper` and `tail_fluke_lower`; the
 *   five hoops as hoops; `intake_scoop` and the seven `baleen_plate_*`;
 *   the export's two point lights (`glow`), which no map baked and the
 *   conn view did not load.
 * - **What moved, declared.** All five lamps keep their names and none is
 *   where it was: `brow_light` at x = +25.6 where it was at +27;
 *   `flank_light_port` on the port hold lobe at (+9, z −11) where it was
 *   at (+8.2, −12.5); `flank_light_starboard` on the starboard hold lobe
 *   at (−7, +11.7) where it was at (+7.4, +11.8); `cargo_light` on the
 *   back at (+5.5, −1.6) where it was under the port bilge at
 *   (+1.2, −16.2), y −3.6, unseen from above; `tail_light` at −23.5
 *   where it was at −30.1. `cargo_lobe_p` and `cargo_lobe_s` keep the
 *   sides the port's `cargo_lobe_port` and `_starboard` had, and the
 *   three tendrils keep their names.
 * - **What it cost, declared.** 25 parts where there were 30 and 3,900
 *   triangles where there were 3,396 (29 and 4,190 now, with #2197's work
 *   lamp and its stalk and #2280's two leaves). The generated outline is
 *   32 vertices where it was 33. The baked map is 300 by 144 px where it
 *   was 300 by 211, and the plan 1,750 m² where it was 1,588. The model
 *   is 15.4 m from foot to top where it was 34.6, so the sprite's relief
 *   is spread over less than half the range
 *   (packages/frontend/src/game/bake.ts) and the mean of the rim wash
 *   term, 0.55 (1 − h)³, is 0.035 where it was 0.049.
 * - **How the work lamp hangs** (#2197). The block says under the bow, on
 *   a short mount, face down. Decided here: a bud as the running lights
 *   are buds, 0.05 m under the brow light's radius; a stalk of the pod's
 *   own skin and not a tendril of the fan's ridge, since it grows from
 *   the body; under the pod's nose and not under the fan, whose plate is
 *   the gear the beam lights the floor for.
 *
 * THE VALUE. 0.23 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo since #2280, where it was 0.074: the five rings,
 * the rims of the fan and the paddle, and the lips of the growth zones
 * down the pod and the hold. The hold is the pod's own skin and tells
 * from it by relief and by its own zones, and the gear tells by its pale
 * rim. The block's rest state is "dim", which is its lamps.
 *
 * THE LIGHT. SIG 18 is the glow table's second band, "dim — running
 * lights or marks", and that is what is here: five buds of `bio_light` at
 * 0.9, the port's strength, seated half their radius in (`lightBuds`
 * `on`), three on the pod and one on each hold lobe. The fan carries
 * none: "the dredge gear dark". The work lamp is the sixth lit part. The
 * audit reads 3.8 m² facing up from six lit parts, names `work_lamp`
 * hidden and none floating. The bake at E(18) = 1.63 reads a raw E of
 * 1.86 and applies ×0.878, as it did before the work lamp: the four maps
 * came out byte for byte what they were.
 *
 * THE WORK LAMP (#2197, the owner's pick of 20 December 2026;
 * docs/art-direction.md "A Harvester's work light"). Measured off the
 * model:
 *
 * - `work_lamp`: one bud of `bio_light` at the running lights' 0.9, an orb
 *   of 0.75 m radius cut five round by three down, so 1.24 m by 1.17 m
 *   across and 1.5 m deep. It hangs on the keel line at x = +27, where the
 *   pod's keel is 4.12 m under the axis and the fan's back edge lies 2 m
 *   over the bulb's crown. Its underside is at y = −6.13, 1.56 m over the
 *   foot of `growth_ring_2`, the model's lowest point, so the model is no
 *   deeper.
 * - `work_lamp_stalk`: a lobe of the pod's own `chitin_hull`, 0.66 m
 *   across and 1.3 m long, its head 0.42 m inside the pod's keel and its
 *   foot 0.375 m inside the bulb, half the bulb's radius. 0.5 m of it
 *   shows between the keel and the bulb's crown. It touches the pod and
 *   the bulb and nothing else (`contacts.mjs`).
 * - Both lie under the pod's plan, so nothing of either shows from above:
 *   the bounds, the outline and the maps did not move.
 * - The beam's cone, from the middle of the bulb's underside, 78° under
 *   the level toward the bow, 17° of half-angle: 1,153 rays met no unlit
 *   part of the hull, and none out to 42°. The fan lies over the lamp, and
 *   the mid tendril's foot, the nearest part ahead, is 0.77 m over the
 *   bulb's underside and 4.2 m ahead of it.
 *
 * RESIDUAL AUDIT LINE: `work_lamp` shows nothing from above and the export
 * warns on it. It cannot face up: it is the lamp a Harvester's beam leaves
 * by its underside, at the floor under the bow. No map reads it and gate 3
 * does not count it.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs harvester-pelagia`): 35
 * pairs meet and every one is a mount: the body with each ring, each hold
 * lobe, the fan, the paddle and three lamps; the middle three rings with
 * the hold lobes they run into, five pairs; each hold lobe with its lamp;
 * the fan with its three tendrils and its leaf, and that leaf with the
 * seven ribs; the paddle with its leaf, and both leaves with the body; the
 * body with the work lamp's stalk and the stalk with its bulb. The body is
 * not a closed part, so that tool cannot say a part is inside it: the fan,
 * ribs and tendrils were read vertex by vertex against it instead, and no
 * vertex of any is inside. The fan is rooted through the nose all the same.
 * The fan's plan is 268.0 m², the exact area of its triangles from above;
 * drawn on a 0.05 m raster, 34.8 m² of it lies inside `pod_body`'s plan,
 * between x = +26.70 and +29.95; and the plate's mid-plane at y = −2 is
 * inside the pod's own section over 25.4 m² of that, which is its mount. No
 * vertex of it is inside only because its back edge has none there.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `cargo_lobe_p`,
 * `flank_light_port` and `feed_tendril_port` are at −z.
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
 * at x = +4 and drawn down aft to the short stock the paddle grows from.
 * Its nose stops 7.5 m short of the bow, over the dredge fan.
 */
const SQUASH = 0.58;
const NOSE = BOW - 7.5;
const PROFILE = pelagia.fairedProfile([
  [-28.5, 0],
  [-27.7, 2.1],
  [-25, 3.2],
  [-22, 3.5],
  [-18.4, 7.0],
  [-14.2, 9.0],
  [-9, 10.6],
  [-2.5, 11.6],
  [4, 12],
  [10.5, 11.7],
  [17, 10.8],
  [22.2, 9.5],
  [26.4, 7.5],
  [29, 4.9],
  [NOSE, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The back's height at `(x, z)`, on the body's facets as cut. */
const backAt = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// Five growth rings, one ahead of the hold, three across the back between
// its two lobes and one on the stock: ridges round the body, let inside
// the skin at the beam and pressed less than it, so they stand proud of
// the back and of the keel, where a ring is seen from above.
const RING = { tube: 0.7, inset: 0.35 };
pelagia.growthRings(root, ridge, {
  stations: [22.5, 12, 1, -10.5, -20.5].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.15,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.5 },
  cut,
});

// "Wide cargo body": the hold is a pair of lobes in the pod's own skin, one
// swelling out of each flank and carrying the outline 6 m past the pod's
// own beam. Both stand as far off the keel and start at one station; the
// starboard one is drawn out aft, which is the accent.
// `[side, x, y, z, rx, ry, rz, roll]` (pelagia.mjs `cargoLobes`).
const HOLD = { z: 10, y: -0.5, ry: 5, rz: 8, fore: 19 };
const HOLD_P = { rx: 13 };
const HOLD_S = { rx: 18.2 };
pelagia.cargoLobes(root, chitin, {
  lobes: [
    ['p', HOLD.fore - HOLD_P.rx, HOLD.y, -HOLD.z, HOLD_P.rx, HOLD.ry, HOLD.rz, 0.05],
    ['s', HOLD.fore - HOLD_S.rx, HOLD.y, HOLD.z, HOLD_S.rx, HOLD.ry * 0.96, HOLD.rz, -0.04],
  ],
  cut,
});
/** A hold lobe's top over the plan point `(x, z)`, on the ideal orb. */
const holdTop = (side, x, z) => {
  const rx = side === 's' ? HOLD_S.rx : HOLD_P.rx;
  const ry = side === 's' ? HOLD.ry * 0.96 : HOLD.ry;
  const sgn = side === 's' ? 1 : -1;
  const u = (x - (HOLD.fore - rx)) / rx;
  const v = (z - sgn * HOLD.z) / HOLD.rz;
  return HOLD.y + ry * Math.sqrt(1 - u * u - v * v);
};

// "External intake dredge gear": the dredge fan, one pale plate across the
// bow with a leaf let into it, broader than the pod, its back edge square
// to the keel and let into the nose, its two corners rounded, and its
// front a half-oval of seven scallops to the bow; a rib in the body's own
// skin lying along each scallop; and three feed tendrils hung from under
// its front, trailing aft, no two alike.
const FAN = { x: 27, y: -2.0, t: 0.7, bevel: 0.3, half: 16.3, notch: 0.9 };
const FAN_REACH = BOW - FAN.x - FAN.bevel;
/** A point of the fan's front: `deg` off the keel, `k` of the way out. */
const fanAt = (deg, k = 1) => {
  const a = (deg * Math.PI) / 180;
  return [FAN.x + k * FAN_REACH * Math.cos(a), k * FAN.half * Math.sin(a)];
};
const SCALLOPS = [72, 48, 24, 0, -24, -48, -72];
const inFrom = (deg, d) => fanAt(deg, 1 - d / FAN_REACH);
pelagia.driveFluke(
  root,
  { membrane, ridge },
  {
    name: 'dredge_fan',
    y: FAN.y,
    t: FAN.t,
    bevel: FAN.bevel,
    outline: [
      [FAN.x, FAN.half - 3.2],
      [FAN.x + 0.6, FAN.half - 1.1],
      ...SCALLOPS.flatMap((deg) => [
        inFrom(deg + 12, FAN.notch),
        fanAt(deg + 6, 0.995),
        fanAt(deg),
        fanAt(deg - 6, 0.995),
      ]),
      inFrom(-84, FAN.notch),
      [FAN.x + 0.6, -(FAN.half - 1.1)],
      [FAN.x, -(FAN.half - 3.2)],
    ],
  }
);
// `[deg, half-length, half-width]`: a rib lying along its scallop and
// ending 0.6 m inside its tip, each its own.
const RIBS = [
  [72, 2.3, 0.5],
  [48, 2.7, 0.6],
  [24, 3.0, 0.66],
  [0, 3.2, 0.7],
  [-24, 2.9, 0.62],
  [-48, 2.6, 0.56],
  [-72, 2.2, 0.48],
];
RIBS.forEach(([deg, half, w], i) => {
  const [tx, tz] = fanAt(deg);
  const len = Math.hypot(tx - FAN.x, tz);
  const k = (len - 0.6 - half) / len;
  const yaw = Math.atan2(tz, tx - FAN.x);
  pelagia.lobe(root, chitin, {
    name: `fan_rib_${i + 1}`,
    cut,
    at: [FAN.x + k * (tx - FAN.x), FAN.y + FAN.t / 2 + 0.05, k * tz],
    rot: [0, -yaw, 0],
    scale: [half, 0.55, w],
  });
});
const hang = (deg) => {
  const [x, z] = inFrom(deg, FAN.notch + 0.3);
  return [x, FAN.y - FAN.t / 2 + 0.1, z];
};
pelagia.tendrils(root, ridge, {
  cut,
  tendrils: [
    ['starboard', hang(36), 4, 0.34, 0.5],
    ['mid', hang(-12), 5, 0.38, 0.55],
    ['port', hang(-60), 3.5, 0.3, 0.45],
  ],
});

// The drive: one round paddle lying flat off the stock, no fork and no
// points, the starboard side a little the fuller.
const PADDLE = { y: 0, t: 0.5, bevel: 0.2 };
pelagia.driveFluke(
  root,
  { membrane, ridge },
  {
    name: 'drive_paddle',
    y: PADDLE.y,
    t: PADDLE.t,
    bevel: PADDLE.bevel,
    outline: [
      [-26.4, 1.9],
      [-29.5, 5.6],
      [-32, 7.5],
      [-34.5, 7.8],
      [-36.4, 6.4],
      [STERN + PADDLE.bevel, 3.4],
      [STERN + PADDLE.bevel, -3.2],
      [-36.3, -6.2],
      [-34.4, -7.5],
      [-31.9, -7.2],
      [-29.4, -5.3],
      [-26.6, -1.9],
    ],
  }
);

// "Dim at rest — running lights or marks along the hull": five buds, no
// two answering across the keel — one on the back ahead of the hold, one
// on each hold lobe, one on the back between them and one on the stock.
const FLANK_P = [9, -11];
const FLANK_S = [-7, 11.5];
pelagia.lightBuds(root, light, {
  cut,
  buds: [
    ['brow_light', 0.8, { at: [25.5, backAt(25.5), 0], on: 'pod_body' }],
    [
      'flank_light_port',
      0.65,
      { at: [FLANK_P[0], holdTop('p', ...FLANK_P) - 0.1, FLANK_P[1]], on: 'cargo_lobe_p' },
    ],
    [
      'flank_light_starboard',
      0.6,
      { at: [FLANK_S[0], holdTop('s', ...FLANK_S) - 0.1, FLANK_S[1]], on: 'cargo_lobe_s' },
    ],
    ['cargo_light', 0.65, { at: [5.5, backAt(5.5, -1.6), -1.6], on: 'pod_body' }],
    ['tail_light', 0.55, { at: [-23.5, backAt(-23.5), 0], on: 'pod_body' }],
  ],
});

// "One work lamp hung under the bow on a short mount, its face down at the
// floor the gear works" (#2197): a bulb on a short stalk grown from the
// pod's skin under the nose, on the keel line below the fan's back edge.
// The stalk is the body's own skin, rooted `root` inside the keel, which is
// the back's height turned over; the bulb is seated half its radius up the
// stalk's foot, as a bud is in a skin. Nothing of either shows from above
// (THE WORK LAMP, the header).
const WORK = { x: 27, r: 0.75, stalk: [0.4, 0.65], root: 0.42 };
const STALK_Y = -backAt(WORK.x) + WORK.root - WORK.stalk[1];
pelagia.lobe(root, chitin, {
  name: 'work_lamp_stalk',
  cut,
  at: [WORK.x, STALK_Y, 0],
  scale: [WORK.stalk[0], WORK.stalk[1], WORK.stalk[0]],
});
pelagia.lightBuds(root, light, {
  cut,
  buds: [['work_lamp', WORK.r, { at: [WORK.x, STALK_Y - WORK.stalk[1] - WORK.r / 2, 0] }]],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'harvester-pelagia.glb', { trim: pelagia.TRIM });
