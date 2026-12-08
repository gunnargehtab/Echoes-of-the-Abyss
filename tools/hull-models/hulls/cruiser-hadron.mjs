/**
 * The Cruiser, the Order's — 130 m (docs/units.md; the Cruiser block of
 * docs/asset-prompts-3d.md Block 3, read with the Hadron FACTION block,
 * the Knights' SIZE CLASS block and docs/factions.md "Silhouette law").
 *
 * "Heavy fleet anchor and command vessel (SIG 55 sustained with systems
 * live). Large layered hull, prominent sensor arrays and fixed hydrophone
 * masts; sustained glow from vents, sensor arrays and lit ports — this is a
 * loud ship and it looks it" — said the Order's way: "in plan, mirrored
 * about the keel and drawn in straight edges; pale alloy is the body and
 * the crystal its accent; every hull carries an instrument (a fork, a
 * horn, a ring or a bar) beside its blade."
 *
 * Built, not ported (#2032, off #2023). Until then this file was a port of
 * the approved export — an indigo blade edged in alloy, a guard wing each
 * side, four fins, five pairs of armour plates and two forked masts — and
 * the law's measure read it 0.83 like the Corvette under a band of 0.75.
 * Every number below is a shape decision, and "WHAT THE BLOCK DID NOT SAY"
 * lists them. Metre-true at 130 m along +X, the hull axis at y = 0: the
 * hull's point is on the bow at +65 and the drive prism's on the stern at
 * −65, 44.0 m across the ring and 17.0 m from the keel blade's foot to the
 * masts' finials. 40 parts, 664 triangles, five materials: `pale_alloy`,
 * `shadow_indigo`, `resonance_crystal`, `crystal_seam` at 4.5 and
 * `crystal_panel_glow` at 3.2, the two strengths the export burned at
 * (#649, #891). No accent: the Knights' symmetry is the one nothing
 * breaks, and every pair below is the kit's `bothSides`, starboard first,
 * port at −z (#642).
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3; the
 * Knights' SIZE CLASS block): the ring — "one crystal ring about the
 * blade, carried clear of it on spokes, with open water between ring and
 * blade in every quarter". Measured off the model:
 *
 * - `crystal_ring` is one twelve-sided band of resonance crystal lying
 *   flat about a vertical axis on the keel at x = +24, 24 m ahead of
 *   amidships. It is 44.0 m across its flats, from x = +2.0 to +46.0 and
 *   22.0 m either side of the keel, with a flat across the keel ahead and
 *   astern and one facing each beam.
 * - The band is 4.44 m across each flat in plan and 4.60 m at a corner,
 *   1.4 m deep, a ridge on its crown. The baked map reads it 4.5 m at
 *   4 px/m.
 * - It rides clear of the hull. Its underside is 2.70 m over the axis; the
 *   hull's ridge is 2.14 m where the band crosses it astern and 0.75 m
 *   where it crosses ahead, so the band's middle line stands 0.56 m and
 *   1.95 m over the hull, its nearest edge 0.485 m and 1.88 m, and it
 *   touches the hull nowhere.
 * - What carries it: `ring_spoke_s` and `ring_spoke_p`, an alloy spoke on
 *   each beam at x = +24, from inside the hull's flank 2.2 m off the keel
 *   to 0.9 m inside the band's inner flat, 3.0 m across at the hull and
 *   2.0 m at the ring; and `ring_post_fore` and `ring_post_aft`, an alloy
 *   post 1.8 m across on the keel under each crossing, at x = +43.8 and
 *   +4.2, hidden under the band from above.
 * - The water. The hull is 9.46 m in beam at the spokes and the band's
 *   inner flat is 17.58 m off the keel, so each spoke crosses 12.85 m of
 *   open water. The two spokes and the hull's two crossings quarter it:
 *   on the baked map each after quarter holds a circle 10.3 m across and
 *   each forward one 11.4 m. Between ring and hull it is 4 m wide or more
 *   from x = +9.7 to +40.3. Astern it closes to nothing against the
 *   hull's chine at +7.5, where the band crosses; ahead it ends on the
 *   band's inner flat at +41.6, still 2.0 m wide on each side of the
 *   hull. The block does not count either corner, where the band meets
 *   the blade, though the forward one does not close to a point (the
 *   owner, 8 December 2026, #2032).
 * - Neither of the other two carries it: no part of the Light Scout or
 *   the Corvette closes round water.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The hull**, `hull_fore` and `hull_aft` (`kiteBlade`): two four-sided
 *   prisms on their corners, base to base. A true point on the bow;
 *   widest 26 m abaft amidships, 21.0 m in beam and 6.4 m deep; drawn in
 *   to 8.0 m at x = −57.5. Pale alloy, a ridge on the crown and a knife
 *   edge at each chine.
 * - **The ring**, above, with `ring_thread`: a lit band 0.58 m across
 *   riding the ring's ridge all the way round.
 * - **The citadel**, a shadow-indigo prism at the ring's hub from x = +17
 *   to +31, 6.0 m across at its after end, where it stands 1.40 m over
 *   the ridge, and drawn in to 1.2 m forward.
 * - **Two fixed hydrophone masts** (`hydrophoneMasts`), `mast_s` and
 *   `mast_p`: upright four-sided alloy spars at x = +18, 4.0 m either side
 *   of the keel, 1.4 m across at the foot and 10.2 m tall, inside the ring
 *   and abaft its spokes. Each carries a lit crystal finial,
 *   `mast_finial_*`, whose head at 11.74 m over the axis is the highest
 *   point on the model and 7.6 m over the ring's crown.
 * - **Three courses of armour a flank** (`armourCourses`), the layers:
 *   alloy plates 0.5 m thick, 12 by 4.4 m at x = −15, 11 by 4.2 m at −33
 *   and 8 by 2.6 m at −47, each on a shadow-indigo bed 0.5 m wider all
 *   round and laid on the facet under it.
 * - **Eight lit ports**, four a flank (`rimMarkPairs`): `port_0_*` to
 *   `port_3_*`, 5 by 1 m, at x = −33, −15, 0 and +14, each laid on the
 *   flank's facet 7.3, 7.2, 5.4 and 3.8 m off the keel. The after two
 *   lie outboard of the armour and the forward one inside the ring.
 * - **The crystal spine**, lit, in three runs on the hull's ridge:
 *   `crystal_spine_aft` from x = −41 to −27 and `crystal_spine_mid` from
 *   −25 to +1, each 1.0 m wide, and `crystal_spine_bow` from +47 to +60,
 *   0.6 m wide, ahead of the ring.
 * - **The fin and the keel blade**, 0.6 m plates on the centreline
 *   (`finAndKeel`): the fin over x = −54 to −44, its head 7.2 m over the
 *   axis; the keel blade under x = −35 to +5, its foot 5.3 m under. Each
 *   is a line on the keel from above.
 * - **The drive**: `drive_collar`, a square alloy collar 8.8 m across
 *   that closes the hull from x = −57.5 to −60.1, and `drive_prism`, lit,
 *   6.8 m across at the collar and drawn to a point on the stern.
 *
 * LIGHT. SIG 55 is the band "36 and over, sustained glow and brighter"
 * and the block's clause is "sustained glow from vents, sensor arrays and
 * lit ports", so fifteen parts are lamps. On `crystal_seam`: the vent,
 * `drive_prism`; the sensor arrays, `ring_thread` and the two mast
 * finials; and the three runs of the spine. On `crystal_panel_glow`: the
 * eight ports. Every one shows from above. `node tools/hull-maps/build.mjs
 * cruiser-hadron` on 8 December 2026: raw E 87.51, calibrated 22.90
 * against a target of 22.88, gain ×0.261, and no line from the light
 * audit. The export's lit run under the keel, the one lamp the audit named
 * on every build (#890), is not drawn.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs cruiser-hadron` read the
 * baked map on 8 December 2026: mirror 0.99; fill 0.35; one waist of
 * 30 %, the hull between its shoulder and the ring; no forked reach;
 * nearest plan the Corvette at 0.66 (0.663), its nearest kin and its
 * nearest size class; the Light Scout at 0.49.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The body is pale alloy.** The export's hull was shadow indigo under
 *   an alloy edge; the law's value rule makes alloy the body and the
 *   lightest thing in the plan. The indigo is the citadel and the joint
 *   round each armour plate.
 * - **The hull is 21.0 m in beam on 130 m, 0.162 of the length.** The
 *   owner's decision on 8 December 2026 (#2032): the heavy hull is no
 *   slimmer for its length than the Corvette, 12.8 m on 80 m and 0.160.
 *   It was built first at 19.0 m, 0.146, and read slimmer for its length
 *   than the Corvette. It is no wider because 25 m and 28 m, all else as
 *   built, read nearest the Consortium's Corvette as #2029 found it, at
 *   0.68 and 0.70: another navy's, which rule 2 refuses. Neither beam has
 *   been read since #2029 redrew that hull. "Large" is answered by the
 *   length, the armour and a ring 44 m across, more than twice the beam.
 * - **The ring is forward, on x = +24**, about the citadel and the masts:
 *   it is the command hull's instrument and it stands where the hull
 *   commands from. Its radius, 20.5 m to the band's middle line, is what
 *   leaves 12.85 m of water at each spoke.
 * - **The ring rides over the hull** and does not pass through it, so the
 *   band is whole from above and reads as one part. That is what the two
 *   posts are for; the block allows a post under the band where it
 *   crosses the blade (the owner, 8 December 2026, #2032).
 * - **Two spokes, athwartships.** With the hull they quarter the water,
 *   which is the block's "every quarter". From above they are a cross
 *   inside the ring: each is 3.0 m across and under, a metre short of the
 *   block's 4 m, and ends on the ring, so it is no bar.
 * - **Twelve sides** is the rule's count for the ring's radius (`cut`,
 *   #919), and "a round only as the crystal ring" is drawn as the rule
 *   draws every round of this navy's.
 * - **The masts are single upright spars.** The export's each carried a
 *   fork of two arms, and the fork is the Corvette's.
 * - **Three courses of armour, not five pairs**, and no ribs across the
 *   spine: each course is a pale plate inside a dark joint, so the layers
 *   read in value from above.
 * - **What went.** The guard wings, the two lateral fins, the ventral
 *   fin, the bow's alloy cap, the citadel's frame, the alloy edge prisms
 *   and the lit run under the keel.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 130;
const BOW = L / 2;
const STERN = -L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
// The lamps at the strengths the approved export burned at (#649, #891):
// 4.5 on the seam, 3.2 on the ports. The bake caps a lamp at 1 and
// calibrates the map, so both figures are the conn view's alone.
const core = hadron.ink.crystalSeam(4.5);
const panel = hadron.ink.crystalPanelGlow(3.2);

const root = new THREE.Group();
root.name = 'hadron_cruiser';

// The hull: a long blade, 21 m in beam on 130 m, widest 26 m abaft amidships.
const hull = hadron.kiteBlade(root, alloy, {
  name: 'hull',
  bow: BOW,
  shoulder: { x: -26, half: 10.5, height: 3.2 },
  stern: { x: -57.5, half: 4 },
});
const ON = ['hull_fore', 'hull_aft'];

// The layers: three courses of armour a flank, pale plate on an indigo bed.
hadron.armourCourses(
  root,
  { alloy, shadow },
  {
    on: ON,
    t: 0.5,
    bed: { margin: 0.5, t: 0.4 },
    plates: [
      { x: -15, z: 3.9, size: [12, 4.4] },
      { x: -33, z: 3.8, size: [11, 4.2] },
      { x: -47, z: 2.9, size: [8, 2.6] },
    ],
  }
);

// The ring (THE PLAN FEATURE, the header).
const RING = { x: 24, y: 3.4, r: 20.5, band: 4.6, height: 1.4 };
const FLAT = Math.cos(Math.PI / 12);
hadron.crystalRing(
  root,
  { crystal, alloy, seam: core },
  {
    ...RING,
    thread: { width: 0.6, height: 0.3 },
    spoke: { r: [1.5, 1.0], press: 0.7, from: [0.5, 2.4], into: 0.8 },
    post: {
      r: 0.9,
      fore: hull.crown(RING.x + RING.r * FLAT) - 0.5,
      aft: hull.crown(RING.x - RING.r * FLAT) - 0.5,
    },
  }
);

// The citadel at the ring's hub, and the two hydrophone masts at its
// shoulders.
hadron.prism(root, shadow, {
  name: 'citadel',
  fore: 0.4,
  aft: 2,
  length: 14,
  at: [24, hull.crown(17) - 0.4, 0],
  scale: [1, 0.9, 1.5],
});
hadron.hydrophoneMasts(
  root,
  { alloy, crystal: core },
  { x: 18, y: 0, z: 4, r: [0.7, 0.3], height: 10.2, finial: { r: 0.6, tall: 1.6, seat: 0.6 } }
);

// The fin and the keel, on the centreline.
hadron.finAndKeel(root, alloy, {
  fin: { x: -49, y: 4.2, length: 10, height: 6 },
  keel: { x: -15, y: -3.6, length: 40, height: 3.4 },
  t: 0.6,
});

// The drive: the square collar that closes the hull, and the crystal prism
// drawn astern to a point, lit.
add(root, 'drive_collar', box(2.6, 3.6, 8.8), alloy, [-58.8, 0, 0]);
hadron.prism(root, core, {
  name: 'drive_prism',
  fore: 3.4,
  aft: 0,
  length: 5.5,
  at: [STERN + 2.75, 0, 0],
  scale: [1, 0.5, 1],
});

// The lit crystal spine, in three runs on the ridge: abaft the shoulder,
// ahead of it to the ring, and on the bow ahead of the ring.
hadron.ridgeRun(root, 'crystal_spine_aft', core, hull, {
  from: -41,
  to: -27,
  size: [0.6, 1],
  proud: 0.3,
});
hadron.ridgeRun(root, 'crystal_spine_mid', core, hull, {
  from: -25,
  to: 1,
  size: [0.6, 1],
  proud: 0.3,
});
hadron.ridgeRun(root, 'crystal_spine_bow', core, hull, {
  from: 47,
  to: 60,
  size: [0.4, 0.6],
  proud: 0.2,
});

// The lit ports: four a flank, each laid on the facet under it.
hadron.rimMarkPairs(root, panel, {
  name: 'port',
  on: ON,
  spots: [
    [-33, 7.3],
    [-15, 7.2],
    [0, 5.4],
    [14, 3.8],
  ],
  size: [5, 0.3, 1],
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'cruiser-hadron.glb');
