/**
 * The Light Scout, the Order's — 60 m (docs/units.md; the Light Scout block
 * of docs/asset-prompts-3d.md Block 3, read with the Hadron FACTION block,
 * the Knights' SIZE CLASS block and docs/factions.md "Silhouette law").
 *
 * "Tiny, very fast recon vessel, fragile and nearly silent (SIG 6 idle).
 * Sleek darting silhouette built for kelp and thermal-vein cover; nearly
 * black, navigation marks only" — said the Order's way: "in plan, mirrored
 * about the keel and drawn in straight edges; pale alloy is the body and
 * the crystal its accent; every hull carries an instrument (a fork, a
 * horn, a ring or a bar) beside its blade."
 *
 * Built, not ported (#2032, off #2023). Until then this file was a port of
 * the approved export — an indigo blade edged in alloy, a guard wing each
 * side and four fins — which was the Corvette's plan and the Cruiser's at
 * a smaller scale: the law's measure read it over a band of 0.75 against
 * the Corvette. Every number below is a shape decision, and "WHAT THE
 * BLOCK DID NOT SAY" lists them. Metre-true at 60 m along +X, the hull
 * axis at y = 0: the blade's point is on the bow at +30 and the drive
 * prism's on the stern at −30, 27.0 m across the bar from point to point
 * and 4.8 m from the keel blade's foot to the fin's head. 14 parts, 164
 * triangles, four materials: `pale_alloy`, `shadow_indigo`,
 * `resonance_crystal`, and `crystal_seam` at the 1.6 the export burned at.
 * No accent: the Knights' symmetry is the one nothing breaks, and every
 * pair below is the kit's `bothSides`, starboard first, port at −z (#642).
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3; the
 * Knights' SIZE CLASS block): the bar — "one straight hydrophone bar at
 * right angles to the keel abaft amidships, standing clear of the blade on
 * both sides and drawn to a point at each end". Measured off the model:
 *
 * - `hydrophone_bar` lies square to the keel on x = −3.5 and is wholly
 *   abaft amidships: its leading edge is 1.3 m abaft and its trailing edge
 *   5.7 m.
 * - It is 4.40 m across, fore and aft, from the keel out to 9.5 m on each
 *   side — where it crosses the blade included, and the blade is 6.2 m in
 *   beam there. The baked map reads it 4.5 m at 4 px/m.
 * - Each end is a crystal point 4.0 m long, `hydrophone_s` and
 *   `hydrophone_p`, so the bar is 27.0 m from point to point, 13.5 m each
 *   side of the keel.
 * - The blade's chine is 3.12 m off the keel on the bar's axis (3.00 m at
 *   the bar's trailing edge, 3.13 m at its leading one), so each end
 *   stands 10.4 m clear of the blade, 6.4 m of that at the full 4.40 m.
 * - Neither of the other two carries it. The Corvette's pylons are raked
 *   and end on its tines; the Cruiser's spokes end on its ring.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The blade**, `blade_fore` and `blade_aft` (`kiteBlade`): two
 *   four-sided prisms on their corners, base to base. A true point on the
 *   bow; widest 2 m abaft amidships, 6.4 m in beam and 2.5 m deep; drawn
 *   in to 3.8 m at x = −25.5. Pale alloy, a ridge on the crown and a knife
 *   edge at each chine.
 * - **The canopy**, a shadow-indigo prism let into the crown from x = +2
 *   to +9, 3.0 m across at its after end, where it stands 0.40 m over
 *   the ridge, and drawn in to 0.3 m forward.
 * - **The bar**, above.
 * - **The spine's ridge**, `spine_ridge`: shadow indigo, 0.5 m wide, on
 *   the blade's ridge from x = −22 to −12.6 and 0.25 m proud of it.
 * - **The fin and the keel blade**, 0.4 m plates on the centreline
 *   (`finAndKeel`): the fin over x = −23 to −18, its head 2.8 m over the
 *   axis; the keel blade under x = −15 to −1, its foot 2.0 m under. Each
 *   is a line on the keel from above.
 * - **The drive**: `drive_collar`, a square alloy collar 4.2 m across that
 *   closes the blade from x = −25.5 to −26.9, and `drive_prism`, crystal,
 *   3.2 m across at the collar and drawn to a point on the stern.
 * - **Three navigation marks**, below.
 *
 * LIGHT. SIG 6 is the band "0–15, nearly black" and the block's clause is
 * "navigation marks only", so the whole resting light is three marks of
 * `crystal_seam`: `nav_mark_s` and `nav_mark_p` on the bar's ridge, 0.5 by
 * 1.2 m, 7.7 to 8.9 m off the keel and inboard of each hydrophone, and
 * `nav_mark_stern`, 1.0 by 0.5 m on the blade's ridge at x = −24.6 to
 * −23.6. All three face up. `node tools/hull-maps/build.mjs
 * light-scout-hadron` on 8 December 2026: raw E 5.37, calibrated 0.69
 * against a target of 0.69, gain ×0.128, and no line from the light audit.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs light-scout-hadron` read
 * the baked map on 8 December 2026: mirror 0.99; fill 0.20; no waist; no
 * forked reach; nearest plan the Lance, its nearest kin; nearest size
 * class the Cruiser, then the Corvette; the nearest of another navy's is
 * the Commune's Weaver since #2075 redrew the Directorate's Cruiser. The
 * command reads the nearest plan live.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The body is pale alloy.** The export's blade was shadow indigo under
 *   an alloy edge; the law's value rule makes alloy the body and the
 *   lightest thing in the plan, with indigo and crystal riding on it. The
 *   block's "nearly black" is the glow band's, and the lamps answer it.
 * - **The blade is the Lance's body, and the bar's points lie over the
 *   tips of the Lance's guard blades** when the two are drawn to one
 *   length: the bar's reach 0.225 of the length off the keel, just past
 *   the guard blades'. The Lance's nearest plan was this hull, with the
 *   Directorate's Light Scout close behind it as that hull was drawn
 *   until #2075. A slimmer blade with the
 *   bar at x = −10 read far further from the Lance and left the
 *   Lance nearest another navy's. So the shoulder is 2 m abaft amidships
 *   at 6.4 m, the stern 3.8 m, and the bar as far forward as "abaft
 *   amidships" allows with 1.3 m to spare.
 * - **The bar's chord and span.** 4.40 m is a tenth over the block's 4 m;
 *   27.0 m is 0.45 of the length.
 * - **Crystal is the two hydrophones and the drive**, and nothing else.
 * - **What went.** The guard wings, the two lateral fins, the ventral fin
 *   and the alloy edge prisms. The lit seam on the spine became the three
 *   marks: the block says marks.
 * - **The canopy and the spine's ridge** are the indigo on the back, and
 *   both lie inside the blade's outline.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 60;
const BOW = L / 2;
const STERN = -L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
// The marks at the 1.6 the approved export's seam burned at: the bake caps a
// lamp at 1 and calibrates the map, so the figure is the conn view's alone.
const seam = hadron.ink.crystalSeam(1.6);

const root = new THREE.Group();
root.name = 'hadron_light_scout';

// The blade: a dart, 6.4 m in beam on 60 m, widest 2 m abaft amidships.
const blade = hadron.kiteBlade(root, alloy, {
  bow: BOW,
  shoulder: { x: -2, half: 3.2, height: 1.25 },
  stern: { x: -25.5, half: 1.9 },
});

// The bar (THE PLAN FEATURE, the header).
const BAR = { x: -3.5, half: 9.5, tip: 4, chord: 4.4, height: 1.3 };
hadron.hydrophoneBar(root, { alloy, crystal }, BAR);

// The accents on the back: the canopy forward, an indigo prism let into the
// crown, and the spine's ridge abaft the bar.
hadron.prism(root, shadow, {
  name: 'canopy',
  fore: 0.1,
  aft: 1,
  length: 7,
  at: [5.5, blade.crown(2) - 0.3, 0],
  scale: [1, 0.7, 1.5],
});
hadron.ridgeRun(root, 'spine_ridge', shadow, blade, {
  from: -22,
  to: -12.6,
  size: [0.5, 0.5],
  proud: 0.25,
});

// The fin and the keel, on the centreline.
hadron.finAndKeel(root, alloy, {
  fin: { x: -20.5, y: 1.7, length: 5, height: 2.2 },
  keel: { x: -8, y: -1.3, length: 14, height: 1.4 },
  t: 0.4,
});

// The drive: the square collar that closes the blade, and the crystal prism
// drawn astern to a point, which is the stern.
add(root, 'drive_collar', box(1.4, 1.7, 4.2), alloy, [-26.2, 0, 0]);
hadron.prism(root, crystal, {
  name: 'drive_prism',
  fore: 1.6,
  aft: 0,
  length: 3.5,
  at: [STERN + 1.75, 0, 0],
  scale: [1, 0.5, 1],
});

// Navigation marks, the whole resting light: one on the bar inboard of each
// hydrophone, astride its ridge, and one on the spine astern.
hadron.navMarkPair(root, seam, {
  x: BAR.x,
  y: BAR.height / 2 + 0.05,
  z: BAR.half - 1.2,
  size: [0.5, 0.3, 1.2],
});
hadron.ridgeRun(root, 'nav_mark_stern', seam, blade, {
  from: -24.6,
  to: -23.6,
  size: [0.3, 0.5],
  proud: 0.15,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'light-scout-hadron.glb');
