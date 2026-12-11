/**
 * The Thurible, the Order's — 105 m (docs/units.md, "The ordnance hulls";
 * the Thurible block of docs/asset-prompts-3d.md Block 3 and the paragraph
 * under it, read with the Hadron FACTION block and docs/factions.md
 * "Silhouette law").
 *
 * "The censer, 105 m — a PR-3 hull that bombs upward … and a modest gun so
 * it is not helpless between racks (SIG 16 idle, 28 cruise; 85 at every
 * detonation, and that is the charge's …) … a rostrum on the keel … then a
 * broad domed head shield, the widest plate … and five shell plates behind
 * it … drawn down to a telson spike, so the plan is a shield tapering to a
 * tail … the charge rack let into the back as open-topped cells in two
 * ranks, each a round well with a hinged lid, the lids standing open
 * upward because up is the way this hull fires — a rack, not a tube, and
 * no cell faces forward; one small spine-gun … ahead of the rack, laid
 * forward … a ribbed pressure keel under all of it. Dim: rows of
 * photophores on the plates' flanks near their rims … the cells dark" —
 * said the Order's way: "in plan, mirrored about the keel and drawn in
 * straight edges; pale alloy is the body and the crystal its accent; every
 * hull carries an instrument (a fork, a horn, a ring or a bar) beside its
 * blade."
 *
 * Built, not ported (#2031, off #2023), and the Order's variant of a kind
 * that is the Directorate's alone since #1582 (docs/models-plan.md §3.4):
 * dormant, and redrawn all the same, since the law's measure reads every
 * map. Until then this file drew the plan the block gave every navy before
 * #2027: a shadow-indigo shield over a tail of three indigo segments with a
 * waist at each join, four limbs folded under each flank and two blades
 * off each rim. A waist between plates and a limb rank are the
 * Directorate's rule, indigo is no body for this navy, and the measure
 * read the plan nearest a Commune craft. The owner's reading, 10 December
 * 2026 (#2031), "Straight shield, wait on #2067": the shield and the tail
 * redrawn in straight edges with no limbs and no rim blades, keeping the
 * block's plan, a shield tapering to a tail. Every number below is a shape
 * decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true at
 * 105 m along +X, the hull axis at y = 0: the rostrum's point is on the
 * bow at +52.5 and the telson's on the stern at −52.5, 42.0 m across the
 * shield's shoulder, and 19.2 m from the lowest keel hoop to the top of
 * the tallest lid. 65 parts, 1,540 triangles, five materials:
 * `pale_alloy`, `shadow_indigo`, `resonance_crystal`, `dark_steel`, and
 * `crystal_seam` at strength 1. No accent: the Knights' symmetry is the
 * one nothing breaks, and every pair below is the kit's `bothSides`,
 * starboard first, port at −z (#642).
 *
 * THE PLAN'S NEAREST IS A KNIGHTS HULL SINCE #2067. Until then the law's
 * measure read this plan nearest the Runner, the Commune's 14 m craft,
 * which was itself outside its navy's bands. The owner was told that a
 * shield over a tail reads so and picked the plan all the same, and
 * nothing here was bent to move it. #2067 redrew that craft with its two
 * leaves on stalks clear of its body, and this hull's nearest plan is its
 * nearest kin, the Offertory. `node tools/hull-models/plans.mjs
 * thurible-hadron` reads both live.
 *
 * THE INSTRUMENT (docs/factions.md, "The Knights": "a fork, a horn, a ring
 * or a bar"): the block's own, the charge rack, which is the censer. The
 * law's four do not name a rack. It is read here as the ring, eight of
 * them in two ranks: a round appears in this navy's plan only as a crystal
 * ring, and each cell is one, a crystal collar cut six round a dark bore.
 * And the rack is not beside the blade. Every ring lies inside the
 * shield's outline, so the flat black plan the law tests is the shield and
 * the tail alone, and the rack reads from above in value only: crystal and
 * dark steel on pale alloy. The plan the owner picked draws no part beside
 * the blade, and on 10 December 2026 the owner kept the rack as this
 * hull's instrument, read as the ring, knowing the flat plan is blade
 * alone; the law's Knights rule names the hull for it (#2031). Measured
 * off the model (`chargeWells`):
 *
 * - **Eight cells**, four a side, 7.5 m off the keel at x = +25, +15, +5
 *   and −5: a 10 m pitch, and 34.8 m of the shield's back from the first
 *   collar's fore flat to the last one's after flat.
 * - Each **collar**, `cell_<i>_<side>_collar`, is a six-sided crystal ring
 *   with a flat fore and aft: 5.6 m from point to point across the beam
 *   and 4.85 m across the flats, round a bore 4.0 m from point to point.
 *   The ring is 0.7 to 0.8 m wide from above. It stands upright on a
 *   flank that falls 16.5° under the two after cells of a side and 17.5°
 *   under the two fore ones, so its top is 2.4 m over the skin at its
 *   centre, 1.6 m at its inboard point and 3.2 m at its outboard one.
 * - The collar's foot is 1.2 m under the skin at the centre. At the
 *   outboard point, where the skin is lowest, the foot is still 0.40 m
 *   under it, and it is 2.27 m or more over the shield's lower skin at
 *   every corner. The builder throws on a foot that shows.
 * - Each **floor**, `_well`, is a six-sided dark-steel plate 0.3 m thick
 *   across the bore, its top 1.2 m under the collar's. Its underside is
 *   0.9 m over the skin at the centre and 0.33 m over it at the inboard
 *   point, where the skin is highest: the flank does not come through the
 *   floor, and the builder throws where it would. The cells are never lit.
 * - Each **lid**, `_lid`, is a six-sided shadow-indigo plate of the
 *   collar's size, 0.25 m thick, hinged along the collar's after flat and
 *   standing 1.35 rad, 77°, open: forward and upward. From above it is a
 *   band 1.3 m wide across the collar's after edge. The second pair's lids
 *   are the top of the model, 10.74 m over the axis. `_hinge` is the pin
 *   along the flat, shadow indigo, 0.4 m thick; the lid meets the pin and
 *   the pin the collar.
 * - Nothing on the rack points along the hull, and no cell faces forward.
 *
 * WHAT IT IS, from the bow:
 *
 * - **The shield**, one blade laid flat and drawn through five knuckles
 *   (`knuckleBlade`): five four-sided prisms on their corners, base to
 *   base, pressed alike, pale alloy. A ridge on the crown, a knife edge at
 *   each chine, and a flank that falls 0.286 for every metre off the ridge.
 *   `rostrum` is drawn from 4.0 m in beam at x = +46 to a true point on the
 *   bow. `shield_nose` widens from there to 16.0 m at x = +40.
 *   `shield_fore` widens to the shoulder at x = +12, 42.0 m in beam and
 *   12.0 m deep, the widest and deepest station of the hull.
 *   `shield_aft` narrows to 30.0 m at x = −9. `shield_step` rakes in from
 *   there to 8.0 m at x = −11: the shield's trailing edge, raked in over
 *   2 m of the hull's length. A beam of 0.40 of the length,
 *   narrower than the Tocsin's bell, the navy's widest by order.
 * - **The gun**, `spine_gun_mount`, `spine_gun`, `rail_s` and `rail_p`
 *   (`spineGun`), shadow indigo, on the centreline ahead of the rack and
 *   laid forward. The mount is a block 2.4 m square and 1.8 m tall on the
 *   ridge at x = +31, its foot 0.8 m under the ridge and its four lower
 *   corners 0.30 m or more under the skin. The barrel is four-sided, 10 m
 *   long from x = +31 to +41, level, 4.48 m over the axis, tapering from
 *   0.85 m across its flats to 0.64 m. The ridge falls away under it: the
 *   muzzle's underside is 2.16 m over the ridge. A rail lies each side of
 *   the barrel from x = +30.5 to +38.5, 0.5 m square, its after end in
 *   the mount.
 * - **The spine's ridge**, shadow indigo, in three runs astride the
 *   crown. `spine_ridge_fore` runs from the shoulder to x = +30.4, inside
 *   the gun's mount, and `spine_ridge_aft` from x = −8.5 to the shoulder:
 *   both 0.8 m wide and 0.3 m proud, and they meet end to end at the
 *   shoulder. `spine_ridge_tail` runs from x = −13 to −44 on the tail,
 *   0.7 m wide and 0.25 m proud. Each run's lower corners lie 0.07 m or
 *   more under the skin.
 * - **The rack**, above, abreast the two shield runs.
 * - **The tail**, `tail_blade` (`tailBlade`): one four-sided alloy prism,
 *   straight-edged, from x = −7 to −46. Its root is inside the shield,
 *   9.5 m in beam and 4.8 m deep where the shield round it is 31.1 m and
 *   8.9 m: its ridge is 2.05 m under the shield's and its chines 3.09 m
 *   under the shield's skin, and the builder throws on a root that stands
 *   out. Its ridge comes out of the step's facets at x = −10.3, and from
 *   above its chine meets the step's edge at x = −10.9, 4.5 m off the
 *   keel. So it trails from the shield 9.0 m in beam and is drawn down to
 *   5.0 m at x = −46, 2.5 m deep there. No knuckle and no waist.
 * - **The fin**, `dorsal_fin` (`finAndKeel`): a 0.6 m alloy plate on the
 *   tail's centreline over x = −31 to −23, its head 5.52 m over the axis.
 *   Its foot passes through the spine's ridge into the tail: 0.18 m
 *   under the tail's own ridge at its after end and 0.42 m at its fore
 *   end. It is a break in the indigo line from above.
 * - **The telson**, `telson`: a four-sided crystal point 7 m long, pressed
 *   as the tail is. Its base is 4.2 m across and 2.1 m deep, 0.5 m inside
 *   the tail's end, where the tail is 5.1 m and 2.6 m. Its point is the
 *   stern. It is the hull's drive too, as every Order stern ends in a
 *   crystal prism. Unlit.
 * - **The keel**, `keel` (`spar`): a four-sided alloy spar under the hull
 *   from x = −39 to +33, 1.0 m wide and 2.5 m deep, sheared to follow the
 *   lower ridge of the shield and of the tail. Its top is 0.34 m over
 *   that ridge, inside the hull, at every station between its tapered
 *   ends, and its foot 2.1 m under it: 8.14 m under the axis at the
 *   shoulder. It climbs the step between x = −9 and −10.5. Five alloy
 *   hoops round it, `pressure_rib_0` to `_4` (`pressureRibs`), at x = +24,
 *   +12, 0, −20 and −30, each four-sided on a 0.35 m tube, its upper run
 *   passing into the hull. The lowest point of the model is the hoop's
 *   foot at the shoulder, 8.49 m under the axis.
 * - **Twelve marks**, below.
 *
 * LIGHT. SIG 16 is the band "16–35, dim running lights" (the bake's
 * figure is the kind's, tools/hull-maps/models.mjs). The block
 * lights "rows of photophores on the plates' flanks near their rims in a
 * pattern that repeats on neither side"; that is the Directorate's rule,
 * and this navy pairs its lights. So the whole resting light is twelve
 * marks of `crystal_seam`, six mirrored pairs, each 1.2 m square and 0.3 m
 * tall, lying on the facet under it and tilted with it (`rimMarkPairs`,
 * kit.mjs `seat`). `rim_mark_0` to `_3`, `_s` and `_p`, lie on the
 * shield's flanks at x = +30, +20, +8 and −4, each 0.8 of the half-beam
 * out: 10.1, 13.8, 15.9 and 13.1 m off the keel. `tail_mark_0` and `_1`
 * lie on the tail's flanks at x = −20 and −34, half the half-beam out:
 * 2.0 and 1.6 m off the keel. A shield flank falls 16.5° abaft the
 * shoulder and 17.5° ahead of it, and a tail flank 26.8°. Nothing else is
 * lit: not the cells, the gun, the spine or the telson, nothing on the
 * centreline, and nothing abaft x = −35. The light audit (`exportGlb`)
 * reads twelve lit parts and 16.4 m² facing up, and prints no warning:
 * none hidden, none floating. The plan is 1,946 m², the baked albedo's
 * area at alpha half or more, at 4 px/m. `node
 * tools/hull-maps/build.mjs thurible-hadron` on 10 December 2026: raw E
 * 8.96, calibrated 1.40 against a target of 1.41, gain ×0.159. The plan
 * this replaces carried sixteen marks, 20.5 m² by the same audit on a
 * plan of 2,221 m² by the same measure, and baked a raw E of 9.28 the
 * same day.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs thurible-hadron` read the
 * baked map on 11 December 2026: mirror 1.00; fill 0.44; no waist; no
 * forked reach; no limb, since nothing stands clear of the body; nearest
 * plan and nearest kin the Offertory, so it is outside no band. On
 * 10 December the nearest plan was the Commune's Runner, another navy's,
 * as #2067 found that craft. The command reads those live, and nothing
 * reads a ranking past them.
 *
 * AT THE CHART'S FLOOR, half a pixel a metre (docs/factions.md, "The
 * test"; docs/screenshots/issue-2031/thurible-floor-test.png), the baked
 * albedo map, 420 by 168, averaged eight pixels to one is 53 by 21. The
 * grid begins at the map's stern edge and at its port edge; a grid begun
 * elsewhere moves every figure here. A pixel is inked when half or more of
 * its 64 map pixels have alpha over half. Rows are counted across the beam
 * and columns from the stern, both from 0, so the keel runs down the
 * middle of row 10.
 *
 * - **The keel's row**, row 10, is inked in 51 columns, 1 to 51: the
 *   telson's point and the rostrum's each leave one column open.
 * - **The tail** is rows 9 to 11, three pixels thick from column 3 to the
 *   shield. Rows 8 and 12 ink its forward six columns, 15 to 20.
 * - **The shield** inks all 21 rows. Its trailing edge is column 21 in
 *   rows 4 to 7 and 13 to 16, clear of the tail. Columns 30 to 32 ink
 *   every row, and rows 0 and 20 ink those three alone. By column 48 it is
 *   drawn in to rows 9 to 11, and row 10 alone runs on to column 51.
 * - Every inked pixel has its partner across the keel.
 * - At all 64 grid offsets the tail is two pixels thick or more at every
 *   column between x = −44 and −13; the shield is 20 or 21 pixels across;
 *   and the telson and the rostrum each ink at least one column beyond the
 *   tail's end and the shield's nose.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **No segments and no waists.** The block's "five shell plates behind
 *   it, each overlapped by the plate ahead and narrower than it, a waist at
 *   every join … a shield tapering to a tail by scallops" are not drawn:
 *   by the owner's reading the tail is straight-edged, and a waist between
 *   plates is the Directorate's rule. One blade narrows from the shield to
 *   the telson with no step in it.
 * - **No claws, no eyes, no limb rank and no rim spines.** The claws
 *   reaching ahead of the head are the Directorate's forked reach and its
 *   limb rank the Directorate's band; its eyes are unequal and its rim
 *   spines stand at different stations each side, and nothing here is
 *   unpaired. Nothing stands off the shield's rim.
 * - **The shield is a blade, not a dome.** "A broad domed head shield" is
 *   the Directorate's language. This navy has no dome: the shield is a
 *   kite with a ridge, 12 m deep on 42 m of beam, knife-edged at the rim.
 *   A wide body is ordered by the block, and the ridge and the knife edge
 *   are what keep it off the slab factions/hadron.mjs forbids.
 * - **The body is pale alloy.** The plan this replaces was shadow indigo
 *   under an alloy spine; the law's value rule makes alloy the body and
 *   the lightest thing in the plan. The indigo is the spine's ridge, the
 *   gun, and the lids with their pins; the crystal is the eight collars
 *   and the telson; the dark steel is the eight floors.
 * - **The gun and the lids changed value with the shield.** Both were
 *   alloy on an indigo shield. On an alloy one they are indigo, so that
 *   each still steps in value from what it stands on.
 * - **Eight cells, mirrored.** The block draws "two ranks" and the
 *   Directorate's model seven cells staggered. A mirrored rack is an even
 *   count, and four a side on a 10 m pitch is the rack this file carried
 *   before, moved 1 m forward so the after pair stands clear of the
 *   shield's trailing edge. The collar's wall is 0.8 m where it was
 *   0.55 m, so the ring is 3 px wide on the baked map.
 * - **The gun is on the centreline**, where the block lays it "off the
 *   centreline": nothing on an Order hull is off it alone
 *   (hulls/chorister-hadron.mjs).
 * - **The plan is the owner's sketch**, and these moved from it. The tail
 *   trails from the shield 9.0 m in beam and ends 5.0 m, where the sketch
 *   drew 7 m and 4 m. The shield's trailing corners are 15 m off the keel
 *   at x = −9, where the sketch drew 17 m at x = −10, and its trailing
 *   edge runs in to x = −11, not −12. With the sketch's own numbers a
 *   Commune hull, its Abyssal Submersible, read nearer than any Knights
 *   hull as well as the Runner; with these the Offertory reads ahead of
 *   it (10 December 2026). The rostrum is 4.0 m across at its base where
 *   the sketch drew 3 m: a part under 4 m is under 2 px at the chart's
 *   floor. The shoulder, the nose's knuckle and the rostrum's base are
 *   where the sketch put them, and its point and the telson's are the
 *   sketch's ends.
 * - **One fin for the spines.** The block stands "a spine on the crest of
 *   each plate leaning to port and to starboard by turns". Here one
 *   upright fin stands on the tail's centreline, as the plan this replaces
 *   carried one.
 * - **The telson is the drive.** The block's "telson spike" is the
 *   crystal point every Order stern ends in.
 * - **The keel is kept**, the block's "ribbed pressure keel under all of
 *   it": a spar and five hoops under the shield and the tail, where no
 *   game view sees them.
 * - **Twelve marks, mirrored**, where the block repeats none. They are
 *   1.2 m square so that the raw E sits under what this file baked before
 *   and under the Order's Chorister's, a hull of the same SIG, and over
 *   the Order's Lure's, a quieter one.
 * - **What went.** The indigo shield, the three segments, the two alloy
 *   spine runs, the bow prism and the drive prism, the four rim blades,
 *   the eight folded limbs with their hips, knees and claws, and the
 *   sixteen marks, for twelve at new stations.
 *
 * FACETS and PANELS (Block 2c; `node tools/hull-models/facets.mjs hadron`):
 * every ring is on the rule: the shield's five prisms, the tail, the
 * telson, the barrel, the keel and the five hoops four-sided, and the
 * collars, floors, lids and pins six. The median unlit part from above is
 * 2.7 m on a side over 39, inside the hulls' band of 2 to 6 m; the plan
 * this replaces read 2.1 m over 77, on the band's floor.
 *
 * Contacts (`node tools/hull-models/contacts.mjs thurible-hadron`): 81
 * pairs, every one a mount. The shield's five prisms base to base, four
 * joins; the tail in the step and in the after run; the telson in the
 * tail. On the tail its ridge run, the fin and its two pairs of marks, and
 * the fin in the ridge run. On the shield's after and fore runs the two
 * ridge runs, each touching both at the shoulder and each other there;
 * the gun's mount on the fore run and round the ridge run's end; the
 * barrel and both rails in the mount, and each rail against the barrel's
 * flank; four collars in each run and four marks on each. In each cell the
 * floor in its collar, the pin on the collar, and the lid on the pin. The
 * keel under the step, both shield runs and the tail, with its five hoops:
 * one into the fore run, one into both runs at the shoulder, one into the
 * after run and two into the tail. No lid meets a collar and no floor
 * meets the shield. Thirteen parts reach under y = 0, which on a hull is
 * the axis and not the ground: the six prisms of the shield and the
 * tail, the telson, and the keel and its five hoops down to −8.49.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 105;
const BOW = L / 2;
const STERN = -L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
const seam = hadron.ink.crystalSeam();
const dark = hadron.ink.darkSteel();

const root = new THREE.Group();
root.name = 'hadron_thurible';

// The shield: one blade laid flat and drawn through five knuckles, stern
// first. The step that rakes in to the tail, the after run out to the
// shoulder, the fore run in to the nose, the nose, and the rostrum drawn to
// its point, which is the bow.
const shield = hadron.knuckleBlade(root, alloy, {
  names: ['shield_step', 'shield_aft', 'shield_fore', 'shield_nose', 'rostrum'],
  stations: [
    [-11, 4],
    [-9, 15],
    [12, 21],
    [40, 8],
    [46, 2],
    [BOW, 0],
  ],
  height: 6,
});

// The tail: one blade rooted in the shield and drawn down astern, and the
// crystal telson on its end, whose point is the stern. `tailBlade` throws
// if the root stands out of the shield.
const TELSON = { length: 7, inset: 0.4, sink: 0.5 };
const tail = hadron.tailBlade(
  root,
  { alloy, crystal },
  {
    stations: [
      [STERN + TELSON.length - TELSON.sink, 2.5],
      [-7, 4.75],
    ],
    height: 2.4,
    host: shield,
    telson: TELSON,
  }
);

// The accents on the back: the spine's ridge in three runs, two on the
// shield either side of its shoulder and one down the tail, and the fin
// standing in the tail's.
const RIDGE = { size: [0.5, 0.8], proud: 0.3 };
hadron.ridgeRun(root, 'spine_ridge_tail', shadow, tail, {
  from: -44,
  to: -13,
  size: [0.5, 0.7],
  proud: 0.25,
});
hadron.ridgeRun(root, 'spine_ridge_aft', shadow, shield, { from: -8.5, to: 12, ...RIDGE });
hadron.ridgeRun(root, 'spine_ridge_fore', shadow, shield, { from: 12, to: 30.4, ...RIDGE });
hadron.finAndKeel(root, alloy, {
  fin: { x: -27, y: tail.crown(-27) + 1.7, length: 8, height: 4.0 },
  t: 0.6,
});

// The spine-gun on the centreline ahead of the rack, laid forward: the
// mount on the ridge at the breech, the barrel level over the nose's fall,
// a rail either side of it. Shadow indigo on the alloy shield.
hadron.spineGun(root, shadow, {
  x: 31,
  y: shield.crown(31),
  host: shield,
  mount: { size: [2.4, 1.8, 2.4], sink: 0.8 },
});

// The charge rack: eight cells in two mirrored ranks of four, each seated
// on the flank's facet where it is. `chargeWells` throws on a collar whose
// foot shows or a floor the facet comes through.
hadron.chargeWells(
  root,
  { collar: crystal, floor: dark, lid: shadow },
  {
    crown: shield.skin,
    belly: shield.belly,
    proud: 2.4,
    wall: 0.8,
    pairs: [25, 15, 5, -5].map((x) => ({ x, z: 7.5 })),
  }
);

// The ribbed pressure keel: a four-facet alloy spar sheared under the belly
// of the shield and the tail, with five alloy hoops.
const KEEL = [1.1, 0.45];
const belly = (x) => Math.min(shield.belly(x, 0) || 0, tail.belly(x, 0) || 0);
const keelAxis = (x, under = 0.9) => belly(x) - under;
const KEEL_STATIONS = [-36, -12, -11, -10.5, -10, -9.5, -9, 12, 30];
const KEEL_PROFILE = [
  [-39, 0.3, keelAxis(-39, 0.2)],
  ...KEEL_STATIONS.map((x) => [x, 1.6, keelAxis(x)]),
  [33, 0.3, keelAxis(33, 0.2)],
];
hadron.spar(root, 'keel', alloy, { profile: KEEL_PROFILE, flat: KEEL });
hadron.pressureRibs(root, alloy, {
  stations: [24, 12, 0, -20, -30].map((x) => [x, 1.6, keelAxis(x)]),
  tube: 0.35,
  lift: 0.1,
  flat: KEEL,
  facets: 4,
});

// "Rows of photophores on the plates' flanks near their rims": six mirrored
// pairs of crystal_seam marks, four on the shield's flanks and two on the
// tail's, each dropped onto the facet under it.
const MARK = [1.2, 0.3, 1.2];
hadron.rimMarkPairs(root, seam, {
  name: 'rim_mark',
  on: ['shield_aft', 'shield_fore'],
  spots: [30, 20, 8, -4].map((x) => [x, 0.8 * shield.halfBeam(x)]),
  size: MARK,
});
hadron.rimMarkPairs(root, seam, {
  name: 'tail_mark',
  on: 'tail_blade',
  spots: [-20, -34].map((x) => [x, 0.5 * tail.halfBeam(x)]),
  size: MARK,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'thurible-hadron.glb');
