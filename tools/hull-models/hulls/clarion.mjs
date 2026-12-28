/**
 * The Clarion — the Order's line hull, 90 m (docs/units.md, "Clarion (Knights)").
 *
 * "The line hull, 90 m — the cone made a ship, a longer hull built around a
 * bow array (SIG 62 ahead, 6 astern; an energy weapon). A blade hull with a
 * ridge down its back, widest aft, bilaterally symmetric: two facets a side
 * rise from a knife chine to a crown on the keel line, and the joins between
 * them sweep aft. Five cut crystal stones stand along the crown, each
 * six-sided with a point fore and aft and a paler flat table, set in a
 * channel of shadow indigo that runs on to both ends. The bow flares into a
 * six-facet horn, its mouth a throat of shadow indigo with an emitter crystal
 * standing out of it. Canards at
 * the bow and swept guard wings aft, each ground from a ridge to its leading
 * edge, with one long crystal stone along each wing tip; a thin raked fin
 * above and a raked keel blade below. Lit at the horn's lip and along six
 * seams over the horn's back and shoulders, dark astern but for one mark —
 * louder than a Corvette in front, quieter behind."
 * (docs/asset-prompts-3d.md, Block 3.)
 *
 * CUT (#2272). The first hull to wear the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md; "The cut", factions/hadron.mjs). Until then this
 * was the port of the approved export (#586): a body, a spine and an inlay
 * that were three pressed lathes, wings and canards that were plates, a fin
 * and a keel that were boxes. The body, the spine, the wings, the fin and
 * the keel are cut now, from the tables the port had. The horn, its lip, the
 * emitter, the drive and the stern mark are the port's still, number for
 * number; the horn's throat and the seams' length are #2305's. What the
 * model does, measured on the file in the script's own units, which the
 * root scales by 90 / 98.5:
 *
 * - `blade_hull` runs x −45 to 30 on the pressed spar's six stations, 11.9 m
 *   in beam at x −16. Its crown stands 3.00 m over the chine at its highest,
 *   x −14.2, and its keel line 2.18 m under. From above its outline is the
 *   spar's: of the 14,898 pixels the hull's baked plan covers, two on the
 *   rim differ, each by a shade.
 * - The shoulder crease turns 27.4° to 29.0° from x −37.7 to the bow and
 *   26.9° on the run to the stern's point. The crown turns 27.1° to 30.1°
 *   forward of x −37.2 and 26.4° abaft it, where the blade closes. The joins
 *   that show are the two at the plan's knuckles, x −38 and −16, at 5° to
 *   8°, leaning aft 0.3 m a metre out.
 * - `blade_spine` is one solid from x −42 to 29, 0.2 m proud of the crown.
 *   Abaft the stones it is a wedge of indigo under the fin: from above its
 *   half-width is 0.59 m at x −39, 1.16 at −36, 1.55 at −33 and 1.38 at −27,
 *   and forward of them 1.17 at x 18, 0.96 at 24 and 0.40 at 27. Five
 *   settings fill x −23.7 to 13.3 and touch at their points, each 0.4 m
 *   past its stone on every side. A setting is level out to its rim, 5 cm
 *   over the crown at its highest station, on an upright wall. The wall is
 *   as tall as the back's fall under it: at most 0.35, 0.47, 0.55, 0.46 and
 *   0.38 m, stern to bow. From the home camera the middle stone shows 0.33 m
 *   of lit rim on the near side over 0.36 m of dark wall, and 0.20 m of rim
 *   on the far side.
 * - `spine_inlay_0` to `_4` are 5, 7, 9, 7 and 5 m long and a third as wide,
 *   and stand at x −23.3 to −18.3, −17.5 to −10.5, −9.7 to −0.7, 0.1 to 7.1
 *   and 7.9 to 12.9. Each point is 0.28 of the length. The two side facets
 *   lie at 60° and the four point facets at 47° to 50°; the spoke between a
 *   side facet and a point facet turns 27.0° to 27.6°. Each lies along its
 *   setting: 5 cm of girdle shows under the facets, 8 cm at most under the
 *   fourth and 21 cm at the ends of the second, where the crown's knuckle
 *   bows 16 cm under it. The middle one's table stands 4.15 m over the
 *   chine. Only the fin, the horn at 5.08 and its lip at 5.22 stand higher.
 *   Each `spine_table_<i>` is a slab 9 cm thick let 5 cm into its stone.
 * - Under the stern mark the spine is a level seat at y 1.45 from x −41 to
 *   −39.4, the mark's fore end, so the mark, whose underside is at 1.4, beds
 *   5 cm in it its whole length. Forward of the seat the spine drops 9.5 cm
 *   to its station at x −39 and climbs from there. The mark did not move. It
 *   hung 0.66 m over the hull before.
 * - `wing_s` and `wing_p` stand 1.03 m over their plane at the root's ridge
 *   and 0.69 m at the tip's, and 0.46 m under it at the root. The bevel is
 *   1.5 m wide square to the leading edge at the root, 2.8 m along the
 *   chord. Its line turns 28.0° and the ridge 13.4°; on the canards 28.3°
 *   and 13.8°. A canard's ridge stands 0.41 m over its plane.
 * - Each `wing_edge` stone keeps the old strip's plan, and is a lens about
 *   the wing's own section. Its outer wall, on the tip, is 0.35 m high at
 *   the fore and aft corners, 0.89 m where the bevel's line meets the tip
 *   and 1.16 m at the ridge. Its inner wall, a metre inboard, takes the
 *   wing's lines where they cross it, further forward: 0.61 m at its fore
 *   corner, which is already inside the bevel, 0.92 m at the bevel's line,
 *   1.19 m at the ridge and 0.35 m at its aft corner. Both stand 8 cm clear
 *   of the wing's skin, and none of the wing stands over the stone from
 *   above or below (test/cut.test.mjs, "a wing ends inside its tip
 *   stone"). A crest down the middle of the plan stands
 *   0.2 m over the taller wall and as far under, so the stone is 1.59 m
 *   through at its thickest, 1.01 m at its fore end and 0.75 m at its aft.
 * - `dorsal_fin` is rooted at y 1.23 on x −38 to −26 and ends at y 7.2 on
 *   x −40.4 to −35.4, 0.8 m thick at its root: its trailing edge leans aft
 *   0.4 m a metre up and its tip chord is 5/12 of its foot's, both this
 *   hull's own. Its tip stands over the stern mark's fore end, and 94 % of
 *   the mark shows from above.
 * - `keel` is rooted at y −1.44 on x −28 to −6 and ends at y −5.5 on x −28.6
 *   to −8.8: its tip chord is 0.9 of its foot's, both edges rake aft on the
 *   way down, and it is 0.72 m thick at its tip against 0.8 at its root. As
 *   a box it hung 0.3 m under the hull.
 * - 33 parts, 1,088 triangles, six finishes. Every part the cut draws is
 *   closed (the horn and its lip are open lathes, as they were, and the
 *   throat is a third), and `contacts.mjs` finds each joined to the
 *   hull, the emitter through the throat's seat since #2305: in the approved
 *   export it and its core touched only each other, and the horn had no
 *   inside, so from ahead they hung in open water.
 * - Nine lit parts, 26.3 m² facing up. The cut moved no lamp; #2305 drew
 *   the six seams' middles 2 m aft, from x 38 to 36, `horn_seam_1` the mast
 *   beam's seat among them, and what each shows from above is what it was.
 *
 * Three things about the parts the port still draws; the second is the
 * approved model's, the first and the third this script's own since #890
 * and #640:
 *
 * - The horn's seams are 10 m boxes at the radius the horn has at x 35.3, so
 *   the flare buries the forward end of each in the horn, most on the pair
 *   at ±60°, and the run reads as diving toward the lip. They were 14 m and ran on to the lip
 *   until #2305, their last 4 m inside the mouth. The approved file rolled them onto the
 *   horn's six edges as a ring, three of them under the horn, and the light
 *   audit named those three on every build from #586 to #890 — see LIGHT.
 * - The canard is drawn inside each wing's group, because the approved file
 *   writes the +z three (`wing_s wing_edge_s canard_s`, since #642) before the
 *   port three and
 *   `check.mjs` compares in order.
 * - The seams run straight along their edges. The approved model turned each
 *   a further 0.17 rad about its own radial axis, the same way round, so the
 *   ring spiralled: each seam's ends drifted across its facet — 2.37 m on
 *   the pre-port export, 2.16 m in the file this script replaced, one root
 *   scale apart — and no seam had a mirror partner, against Block 2's
 *   "precise bilateral symmetry (the only faction with it)". The port carried that, correctly — a port
 *   decides nothing — and #640 decided for the prose, which is canonical
 *   (docs/graphics-standards.md, "Where the GLB comes from"). Now the seam at
 *   a bearing is the seam at its mirror bearing rolled the other way, the
 *   crown's and the keel's are their own mirrors, and nothing else on the
 *   hull moves.
 *
 * LIGHT (#890). The block's resting clause lights the lip and the six seams,
 * so every seam stays lit, and rule 5 of models-plan.md §3.2 puts each on an
 * upward face:
 * - `horn_seam_3`, `horn_seam_4` and `horn_seam_5` rode the ridges at −120°,
 *   180° and 120°, under the horn, and showed nothing from above. The ring
 *   is now three mirrored pairs over the horn's upper half (`hornSeams`
 *   `bearings`): seams 0 and 2 on the shoulder ridges at ±60° where they
 *   were, 1 and 4 flanking the crown at ±20°, 3 and 5 at ∓40° between.
 *   Seam 1 left the crown because the crown and the keel are the only two
 *   bearings that mirror onto themselves: six seams in mirrored pairs with
 *   none on the keel leave none for the crown either, so the keel's seam
 *   pairs with the crown's and the two flank the crown. `diff.mjs` lists
 *   1, 3, 4 and 5 and nothing else; every seam shows 1.6–3.1 m², and the
 *   block reads "six seams over the horn's back and shoulders" since the
 *   same change, where it read "its ridge seams".
 *
 * The glow bakes at 27.9 — the compass average of the listed 62
 * (tools/hull-maps/models.mjs), not `sigIdle` — and every lit part but the
 * stern mark is forward of the waist: the lip, the emitter's core and the six
 * horn seams.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). The approved export had the two the other way
 * round, an indigo blade under an alloy ridge, and the owner picked the
 * swap from a lit sheet of three options: `blade_hull` is pale alloy and
 * `blade_spine` shadow indigo, cut or pressed.
 */
import { THREE, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

/**
 * The design length (HULL_LENGTH_M, silhouettes.ts) and the length the
 * approved export was actually drawn at, drive base to emitter core tip.
 *
 * The two disagree because the export was drawn 98.5 m long against a design
 * length of 90, so intake and the runtime have both been squeezing this hull
 * by 0.914 since it landed. The numbers below are the approved model's own,
 * and the root carries that one squeeze, which makes the file metre-true
 * (kit.mjs) and leaves the shipped maps exactly where they were. Do not "fix"
 * the drawn extent: `tools/hull-maps/build.mjs` normalises with the units
 * table's `lengthM` and `outlines.mjs` rescales to the same number, so both
 * consumers already ignore it.
 */
const L = 90;
const DRAWN = 98.5;

/**
 * The press every rung hull's spar was laid to, 0.55 tall by 1.5 wide. The
 * ground blade reads it for its plan and its keel line's depth.
 */
const BLADE = [0.55, 1.5];

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const table = hadron.ink.satinTable();
const seam = hadron.ink.crystalSeam();
const node = hadron.ink.resonanceNode();

/** The stern mark, where the approved file has it. The spine is brought up under it. */
const MARK = { size: [1.2, 0.4, 0.8], x: -40, y: 1.6 };

const root = new THREE.Group();
root.name = 'hadron_clarion';
root.scale.setScalar(L / DRAWN);

// The body: 75 m of blade from x −45 to 30, on the stations the pressed spar
// had, so the plan is the spar's. The back comes back from it, and the spine,
// the fin and the keel ask it where the skin is.
const back = hadron.bladeBody(root, alloy, {
  profile: [
    [-45, 0.2],
    [-38, 2.6],
    [-16, 5.6],
    [4, 4.8],
    [20, 3.4],
    [30, 2.6],
  ],
  facets: 4,
  flat: BLADE,
  ground: true,
});
// The spine's channel, brought up under the stern mark, and five stones where
// the inlay ran. The channel's stations fore and aft of the stones and the
// inlay's two ends are this hull's, set to the frame the owner picked: a broad
// wedge of indigo under the fin, and the stones from x −23.3 to 12.9, each
// 0.4 m inside its setting at the points as it is abeam.
hadron.spine(
  root,
  { ridge: shadow, crystal, table },
  {
    on: back,
    profile: [
      [-42, 0.2],
      [-41, 0.9, MARK.y - MARK.size[1] / 2 + 0.05],
      [MARK.x + MARK.size[0] / 2, 0.9, MARK.y - MARK.size[1] / 2 + 0.05],
      [-39, 0.88],
      [-34, 2.35],
      [-26.5, 2.05],
      [16.2, 1.84],
      [24, 1.43],
      [27, 0.6],
      [29, 0.3],
    ],
    flat: [0.7, 1],
    inlay: {
      profile: [
        [-23.7, 0.5],
        [-14, 1.7],
        [4, 1.7],
        [13.3, 0.5],
      ],
    },
    stones: [5, 7, 9, 7, 5],
  }
);

// The bow array, and with it the whole of a cone hull's resting light: the
// horn and its lit lip (six facets, a vertex on the crown, pressed to 0.7),
// the emitter crystal and its core as points, then the six seams over the
// horn's back and shoulders, numbered as the approved file numbered its ring
// (see LIGHT).
hadron.bowArray(
  root,
  { alloy, crystal, seam, node },
  {
    y: 0.6,
    horn: {
      profile: [
        [28, 2.2],
        [34, 3.2],
        [40, 5.0],
        [44.5, 6.4],
        [45, 6.0],
      ],
      flat: [0.7, 1],
    },
    lip: {
      mat: seam,
      profile: [
        [44.2, 6.3],
        [45.2, 6.6],
        [45.6, 5.8],
      ],
      flat: [0.7, 1],
    },
    // The mouth's wall, in the channel's indigo and unlit, so the emitter's core
    // is the one lamp in it: from the lip's inner edge in to a seat 3 m of radius at x 41,
    // closed there. The crystal's foot is at x 40.5, half a metre behind it.
    throat: {
      mat: shadow,
      profile: [
        [45.6, 5.8],
        [44, 5.2],
        [42, 3.8],
        [41, 3.0],
        [40.9, 0],
      ],
      flat: [0.7, 1],
    },
    ridges: false,
    emitter: { x: 44, r: 2.2, length: 7, core: { x: 46, r: 1.0, length: 5 } },
  }
);
// The seams end at x 41, the seat's station, behind the throat's wall and
// not in it: run on to the lip, their last 4 m stood in the mouth as six lit
// bars (#2305). The horn buried that end
// from above, so what they show there is what it was.
hadron.hornSeams(root, seam, {
  x: 36,
  y: 0.6,
  length: 10,
  section: [0.45, 0.3],
  halfHeight: 2.52,
  halfBeam: 3.6,
  bearings: [60, 20, -60, -40, -20, 40].map((deg) => (deg * Math.PI) / 180),
});

// Beam is wing, as it is on every Order hull: 34 m of it, ground from a ridge
// to its leading edge, a long stone along each tip, and the canard in each
// side's group. `t` is the plate's old thickness, which a ground wing does
// not read: its ridge is a share of its chord.
hadron.wings(
  root,
  { alloy, crystal },
  {
    ground: true,
    outline: [
      [-22, 3],
      [-6, 3],
      [-28, 17],
      [-36, 15],
    ],
    t: 0.9,
    y: 0.65,
    edge: {
      outline: [
        [-36, 15],
        [-28, 17],
        [-27.5, 16],
        [-35, 14],
      ],
      // The strip's old numbers. `t` caps the stone's walls at their tallest; `y` is not read.
      t: 1.4,
      y: 0.8,
    },
    canard: {
      outline: [
        [12, 2.5],
        [18, 2.5],
        [10, 8],
        [6, 7.5],
      ],
      t: 0.7,
      y: 0.65,
    },
  }
);
// The fin's rake and tip chord are this hull's own, set to the frame the owner
// picked: its tip runs x −40.4 to −35.4, over the stern mark's fore end. The
// keel keeps `CUT`'s.
hadron.finAndKeel(root, alloy, {
  on: back,
  fin: { x: -32, y: 4.7, length: 12, height: 5 },
  keel: { x: -17, y: -4, length: 22, height: 3 },
  t: 0.8,
  cut: { rake: 0.402, tip: 5 / 12, keel: { rake: hadron.CUT.fin.rake } },
});

// The drive is a single crystal point, no ring; the mark abaft the spine is
// the only light on the hull that is not forward of the waist.
hadron.drive(
  root,
  { shadow, crystal, node },
  {
    x: -47,
    r: 2.4,
    facets: 4,
    taper: 0,
    length: 6,
    mat: crystal,
    ring: false,
    mark: { mat: seam, ...MARK },
  }
);

await exportGlb(root, 'clarion-hadron.glb');
