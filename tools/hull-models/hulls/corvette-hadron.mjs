/**
 * The Corvette, the Order's — 80 m (docs/units.md; the Corvette block of
 * docs/asset-prompts-3d.md Block 3, read with the Hadron FACTION block,
 * the Knights' SIZE CLASS block and docs/factions.md "Silhouette law").
 *
 * "Small fast-attack skirmisher (SIG 28 cruise). Compact aggressive
 * silhouette, visible torpedo hardpoints; dim accent running lights along
 * the hull line" — said the Order's way: "in plan, mirrored about the keel
 * and drawn in straight edges; pale alloy is the body and the crystal its
 * accent; every hull carries an instrument (a fork, a horn, a ring or a
 * bar) beside its blade."
 *
 * Built, not ported (#2032, off #2023). Until then this file was a port of
 * the approved export — an indigo blade edged in alloy, a guard wing each
 * side, four fins and two lance prongs 1 m across — and the law's measure
 * read it over the band of 0.75 like the Cruiser and like the Light
 * Scout. Every number below is a shape decision, and "WHAT THE BLOCK DID
 * NOT SAY" lists them. Metre-true at 80 m along +X, the hull axis at
 * y = 0: the tines' two points are on the bow at +40 and the drive
 * prism's on the stern at −40, 25.8 m across the tines' outer edges and
 * 8.7 m from the keel blade's foot to the fin's head. 24 parts, 264
 * triangles, four materials: `pale_alloy`, `shadow_indigo`,
 * `resonance_crystal`, and `crystal_seam` at the 1.6 the export burned at.
 * No accent: the Knights' symmetry is the one nothing breaks, and every
 * pair below is the kit's `bothSides`, starboard first, port at −z (#642).
 *
 * THE PLAN FEATURE THE OTHER TWO LACK (docs/factions.md, rule 3; the
 * Knights' SIZE CLASS block): the fork — "two straight tines parallel to
 * the keel, one each side of the bow, each carried clear of the blade on a
 * pylon with open water between tine and blade". Measured off the model:
 *
 * - `tine_s` and `tine_p` lie on axes 10.6 m either side of the keel and
 *   parallel to it. Each is 38 m from the point of its heel at x = +2 to
 *   its crystal point on the bow at +40, 9 m ahead of the blade's own
 *   point at +31.
 * - Each tine is widest at its root, x = +5: 4.60 m across and 1.6 m
 *   deep. It draws in straight to 3.20 m at x = +30, where the crystal
 *   point, `tine_point_s` and `tine_point_p`, takes it 10 m to nothing.
 *   The baked map reads the root 4.5 m at 4 px/m.
 * - Each pylon, `tine_pylon_s` and `tine_pylon_p`, is one shadow-indigo
 *   plate 0.7 m thick and 5.5 m fore and aft, rooted inside the blade
 *   from x = −1 to +4.5 and raked 6 m forward to meet the tine from +5 to
 *   +10.5.
 * - The water. From x = +8.8, where the pylon's leading edge meets the
 *   tine's inboard edge, nothing lies between tine and blade: the water
 *   is 4.85 m wide there, 5.08 m at x = +10, 6.96 m at +20 and 8.84 m at
 *   +30, and the blade ends at +31. Abaft +8.8 the pylon's raked leading
 *   edge closes it to a point on the blade's chine at x = +5.4, and that
 *   wedge is under 4 m wide for its after 2.8 m, from +5.4 to +8.2. The
 *   block does not count it: it reads the water where it runs from tine
 *   to blade, and not the corner where a pylon meets the blade (the
 *   owner, 8 December 2026, #2032).
 * - Neither of the other two carries it. The Light Scout stands nothing
 *   ahead of amidships beside its blade, and the Cruiser's ring closes
 *   across its hull ahead and astern.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The fork**, above. The tines' points are the bow.
 * - **The blade**, `blade_fore` and `blade_aft` (`kiteBlade`): two
 *   four-sided prisms on their corners, base to base. A true point at
 *   x = +31; widest 9 m abaft amidships, 12.8 m in beam and 4.6 m deep;
 *   drawn in to 5.2 m at x = −34.5. Pale alloy, a ridge on the crown and
 *   a knife edge at each chine.
 * - **The canopy**, a shadow-indigo prism let into the crown from x = +3
 *   to +12, 4.8 m across at its after end, where it stands 0.75 m over
 *   the ridge, and drawn in to 0.6 m forward.
 * - **Four torpedoes**, the hardpoints: two on each pylon's back, en
 *   echelon with its rake, `torpedo_0_*` 5.3 m off the keel and
 *   `torpedo_1_*` 7.2 m. Each is an alloy prism 4.4 m long and 1.0 m
 *   across, its point forward, let 0.15 m into the plate and wholly
 *   inside the pylon's outline. The inboard one clears the blade's chine
 *   by 0.06 m at its after end and the outboard one the tine by 0.6 m.
 * - **The spine's ridge**, `spine_ridge`: shadow indigo, 0.8 m wide, on
 *   the blade's ridge from x = −31 to −10 and 0.35 m proud of it.
 * - **The fin and the keel blade**, 0.5 m plates on the centreline
 *   (`finAndKeel`): the fin over x = −31 to −23, its head 4.9 m over the
 *   axis and its foot in the spine's ridge; the keel blade under x = −21
 *   to +1, its foot 3.8 m under. Each is a line on the keel from above.
 * - **The drive**: `drive_collar`, a square alloy collar 5.8 m across
 *   that closes the blade from x = −34.5 to −36.3, and `drive_prism`,
 *   crystal, 4.4 m across at the collar and drawn to a point on the stern.
 * - **Four running lights**, below.
 *
 * LIGHT. SIG 28 is the band "16–35, dim running lights" and the block's
 * clause is "dim accent running lights along the hull line", so the
 * resting light is four runs of `crystal_seam`, each 0.5 m wide on a
 * ridge: `seam_aft`, 8 m on the spine's ridge from x = −21 to −13, ahead
 * of the fin; `seam_fore`, 7 m on the blade's ridge from +15 to +22; and
 * `tine_seam_s` and `tine_seam_p`, 8 m on each tine's ridge from +14 to
 * +22. All four face up. Two of the four are on the tines and not on the
 * blade: "along the hull line" is read as the lines this hull draws fore
 * and aft, and it draws three, the blade's ridge and the two tines'. The
 * tines are the hull's outline from x = +2 forward and its bow, so a light
 * on each marks the beam and the reach, which the keel line alone would
 * leave dark. All four run parallel to the keel. `node
 * tools/hull-maps/build.mjs corvette-hadron` on 8 December 2026: raw E
 * 18.88, calibrated 3.33 against a target of 3.33, gain ×0.175, and no
 * line from the light audit.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs corvette-hadron` read
 * the baked map on 8 December 2026: mirror 0.99; fill 0.39; one waist of
 * 23 %, the notch between the shoulder and the pylons; forked reach 19 %
 * of the length, the tines; nearest plan the Cruiser, its nearest kin and
 * its nearest size class, then the Herald; the nearest of another navy's
 * is the Directorate's Light Scout since #2075 redrew that navy's Cruiser,
 * and its own Light Scout reads further off. The same
 * command reads the nearest plan live. The measure counts one part standing 4 m clear to
 * starboard and none to port, 5.75 m against 0.75 m: it strips the two
 * pylons from the body differently by a pixel of the map, and the model
 * is the same either side of the keel to the millimetre.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The body is pale alloy.** The export's blade was shadow indigo under
 *   an alloy edge; the law's value rule makes alloy the body and the
 *   lightest thing in the plan. The pylons are the indigo, so the tines
 *   read as carried and not as the blade's own wings.
 * - **The blade stops 9 m short of the bow.** "One each side of the bow"
 *   is drawn as the tines reaching past the blade's point, so the fork is
 *   open at its mouth and the blade is the shortest thing forward.
 * - **The beam is 0.16 of the length**, broader than the Light Scout's:
 *   the block's "compact", and the proportion rule 3 asks beside the
 *   feature. The Cruiser is no slimmer for its length than this hull by
 *   the owner's decision on 8 December 2026 (#2032), so the fork
 *   and not the beam parts those two. A blade 14.4 m in beam read nearer
 *   the Consortium's Corvette, as #2029 found it, than the Herald, so it
 *   is 12.8 m; it has not been read since #2029 redrew that hull.
 * - **The tines taper.** The block's 4 m is "each tine at its root". Each
 *   is 4.60 m there and under 4 m forward of x = +15.7.
 * - **The pylons are raked forward**, 6 m in 7.6 m of span. A pylon square
 *   to the keel is a bar across the blade, and the bar is the Light
 *   Scout's. The rake is why the water behind the pylon's leading edge is
 *   a wedge, above.
 * - **The hardpoints are torpedoes on the pylons.** The export's were its
 *   two lance prongs, which the tines replace. Four torpedoes lie inside
 *   the pylons' outlines and move no edge of the plan.
 * - **Crystal is the two tine points and the drive**, and nothing else.
 * - **What went.** The guard wings, the two lateral fins, the ventral
 *   fin, the canopy's alloy frame and the alloy edge prisms.
 */
import { THREE, add, box, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 80;
const BOW = L / 2;
const STERN = -L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
// The running lights at the 1.6 the approved export's seams burned at: the
// bake caps a lamp at 1 and calibrates the map, so the figure is the conn
// view's alone.
const seam = hadron.ink.crystalSeam(1.6);

const root = new THREE.Group();
root.name = 'hadron_corvette';

// The blade: a dagger, its point 9 m short of the tines' (the header).
const blade = hadron.kiteBlade(root, alloy, {
  bow: 31,
  shoulder: { x: -9, half: 6.4, height: 2.3 },
  stern: { x: -34.5, half: 2.6 },
});

// The fork (THE PLAN FEATURE, the header).
const TINE = { z: 10.6, chord: [4.6, 3.2], height: 1.6, shaft: [5, 30], tip: BOW, heel: 3 };
hadron.forkTines(
  root,
  { alloy, crystal, shadow, seam },
  {
    ...TINE,
    pylon: { blade: [-1, 4.5], tine: [5, 10.5], inner: 3, t: 0.7 },
    hardpoints: { z: [5.3, 7.2], r: 0.5, length: 4.4, sink: 0.15 },
    light: { run: [14, 22], size: [0.3, 0.5], proud: 0.2 },
  }
);

// The accents on the back: the canopy forward and the spine's ridge aft.
hadron.prism(root, shadow, {
  name: 'canopy',
  fore: 0.2,
  aft: 1.6,
  length: 9,
  at: [7.5, blade.crown(3) - 0.45, 0],
  scale: [1, 0.75, 1.5],
});
hadron.ridgeRun(root, 'spine_ridge', shadow, blade, {
  from: -31,
  to: -10,
  size: [0.7, 0.8],
  proud: 0.35,
});

// The fin and the keel, on the centreline.
hadron.finAndKeel(root, alloy, {
  fin: { x: -27, y: 3.1, length: 8, height: 3.6 },
  keel: { x: -10, y: -2.6, length: 22, height: 2.4 },
  t: 0.5,
});

// The drive: the square collar that closes the blade, and the crystal prism
// drawn astern to a point, which is the stern.
add(root, 'drive_collar', box(1.8, 2.6, 5.8), alloy, [-35.4, 0, 0]);
hadron.prism(root, crystal, {
  name: 'drive_prism',
  fore: 2.2,
  aft: 0,
  length: 4.5,
  at: [STERN + 2.25, 0, 0],
  scale: [1, 0.55, 1],
});

// Running lights along the hull line: a seam on the spine aft and one on
// the blade's ridge ahead of the canopy. The tines carry the other two.
hadron.ridgeRun(root, 'seam_aft', seam, blade, {
  from: -21,
  to: -13,
  size: [0.3, 0.5],
  proud: 0.6,
});
hadron.ridgeRun(root, 'seam_fore', seam, blade, {
  from: 15,
  to: 22,
  size: [0.3, 0.5],
  proud: 0.2,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'corvette-hadron.glb');
