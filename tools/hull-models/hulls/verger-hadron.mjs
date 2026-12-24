/**
 * The Verger, the Order's — 100 m (docs/units.md, "The transports"; the
 * Verger block of docs/asset-prompts-3d.md Block 3, read with the Hadron
 * FACTION block on the Chorister's rule — "a navy rendering for one fields
 * it in its own shape language: the same cohort plan … with only the light
 * kept dim").
 *
 * The block, and the line of the paragraph under it quoted above, stand here
 * as they did when this file was built, and "the Directorate's" throughout
 * is the model hulls/verger.mjs wrote then. #2027 redrew that block and that
 * model to docs/factions.md's silhouette law — antennae, waists between the
 * bay plates and a limb rank are the Directorate's own rule — and this
 * variant keeps the plan it was given; `5b8176ab6` has both as they were.
 *
 * "The cohort's way down, 100 m — four berths of hull taken below the Shelf
 * line at PR-3 (SIG 14 idle, 26 cruise, 38 with a full hold; no weapon; 800
 * hull). A deep-pressure hull, ribbed and domed like the Precentor's, with
 * four cohort bays set into its belly behind pressure hatches low on the
 * flanks, a listening dome forward, ballast tanks flanking a heavy keel, and
 * a single ducted drive. Lit low and cold at the hatch rims and at a boss on
 * the dome's crown; the doors behind the rims stay dark until the bays are
 * occupied, when they glow through their hatches."
 *
 * Built, not ported (#1438, on models-plan.md §3.4): the Order's variant of
 * a kind whose canonical model is the Directorate's (hulls/verger.mjs), drawn
 * from the module's vocabulary with no approved binary behind it, so every
 * number here is a decision, and this header says which ones the block did
 * not make. Metre-true at 100 with no root scale: the bow prism's tip is the
 * bow at x 50 and the duct's after face the stern at −50. The bake's SIG is
 * the kind's 14 (tools/hull-maps/models.mjs), not a cone figure: the
 * Verger's row is the Directorate's, and the variant takes the Chorister's
 * rule — the plan kept, the light kept at the Directorate's band.
 *
 * CUT (#2274). The hull wears the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md; "The cut", factions/hadron.mjs). It is a hold
 * and not a blade, so the cut gives way to
 * what the hold carries: a ridge over a flank wall the hatches keep, long
 * stones that count the bays between the frames, and a broad fin over a keel
 * that stays a spar. Measured on the file:
 * - `blade_hull` keeps the spar's plan and is a hold in section
 *   (`groundHold`). At its fullest, x −4, the crown stands 2.85 m over the
 *   axis, where the flat top stood 2.72. A facet at 14° falls to a shoulder
 *   5.58 m out and one at 60° to the wall's top at 0.14 m. The wall is the
 *   spar's own flank plane, 1.90 m tall, down to −1.76. A bilge facet falls
 *   to a flat belly 4.82 m out, at the spar's depth, −2.72. The crown turns
 *   27.5° to 28.0°, the shoulder 45.2° to 46.0°, the wall's top 27.7° to
 *   30.0°, its foot 53.7° to 58.0° and the bilge 32.0°. The joins run
 *   square across the back, as the frames do, and turn 0.8° to 13.7°.
 * - The hatches did not move: each is seated on the same flank plane. A
 *   collar is taller than the wall, so its upper corner passes through the
 *   60° facet and up to 0.3 m of its foot shows under the bilge.
 * - The belly is flat for the pods and the keel, which are sheared to it.
 *   The keel stays a spar: it is the block's "heavy keel".
 * - `pressure_rib_0` to `_2` are cut to the hold's own section at their
 *   stations, read off the hold (`pressureRibs` `on`). A pressed hoop stood
 *   up to 2.0 m off the cut roof at its corners. Each is a closed tube laid
 *   corner-on, its middle line 0.10 m off the skin all round, 0.25 m under
 *   it and 0.45 m over, 0.7 m fore and aft. The beam is the pressed hoop's,
 *   13.5 m at x −6. Over the crown it stands 0.46 m, where the pressed one
 *   stood 0.19 over its flat top, and it passes over the channel's neck.
 * - `blade_spine` runs x −41 to 37.4, 5 cm proud of the crown and not the
 *   cut's 20: the old spine fell faster than the crown does toward the bow,
 *   and the bow mark lies on it. From x 35.4 to 36.7 the channel is a seat
 *   on the old spine's plane, 23 cm over the crown aft and 7 cm forward, and
 *   `nav_bow` is dropped on it where it lay.
 * - Three stones, `spine_inlay_0` to `_2`: 13, 13 and 12 m long and a fifth
 *   as wide, at x −20 to −7, −5 to 8 and 10 to 22, each point 0.15 of the
 *   length. One lies over each bay abaft the dome, and their settings meet
 *   under the hoops at x −6 and 9 and end under the third at 23. The dome is
 *   the fourth bay's stone. The tables stand 3.94, 4.00 and 3.86 m up. A
 *   setting's wall is 0.49 m at most.
 * - `guard_wing_s` and `_p` are ground on a ridge 0.08 of the chord, for
 *   the cut's 0.12: 1.88 m over the plane at the root, 0.62 m at the tip,
 *   the bevel's line turning 27.5°. Each root is carried in from z 2 to the
 *   keel line, so the hull covers its end. The wing's plane is y −0.4,
 *   where the plate's was 0.4: at 0.4 the wing stood up to 0.70 m over the
 *   back's shoulder line and hid 15 m of it a side. Now it is 0.10 m under
 *   that line at the nearest, x −23.6, and the line runs whole. Its ridge is
 *   at y 1.48 at the root and its underside comes to −1.25, inside the hull.
 *   Each `guard_edge` keeps its plan:
 *   walls 0.5 m at the corners and 1.06 m at the ridge, 1.95 m through.
 * - `dorsal_fin` is rooted at y 2.04 on x −31 to −23 and ends at y 6.83 on
 *   x −31.6 to −25.6: a lean of 0.12 and a tip chord 0.75 of the foot's,
 *   broader and more upright than the Clarion's, on a hull that carries.
 * - No lamp moved, and the plan from above is the same to the cell.
 *   `listening_dome`, the two pods and the keel are open lathes still.
 *
 * THE PLAN KEPT. Three decisions hulls/verger.mjs took for the kind stand
 * here, in the Order's shapes: the bays open low on the FLANKS, not under
 * the belly, because the chart bakes straight down and the conn view looks
 * down at 55°; the hatch RIM is the lit part, because a ring has a face at
 * every angle; and the dome's light is a boss on its crown, not the dome.
 *
 * THE SHAPES TRANSLATED. "Ribbed and domed like the Precentor's" is the
 * Directorate's language; the Order has none of it, and says the same plan
 * as a crystal held in a frame, which is how hulls/chorister-hadron.mjs
 * says its bladder:
 *
 * - **The body is the family's blade** (`bladeBody`), cut from a four-facet
 *   spar (CUT, above): 88 m from x −45 to 43, on stations pressed 0.6 tall
 *   by 1.4 wide on 6.4 m of radius at the fullest, x −4 — 12.7 m in beam,
 *   the Chorister's own press (its segments are `[0.6, 1.4]`). A first cut
 *   put four berths' volume into a hexagon as tall as it was wide, 13 m
 *   on 14, and review read it as a barrel with a cone on it (B1): neither
 *   view rewards depth, and no approved Order body stands taller for its
 *   beam. So
 *   the hold is the Chorister's framed segment at the Verger's length, and
 *   the four facets laid on a flat gave the hull a vertical flank facet,
 *   which is where a hatch goes. The cut keeps 1.9 m of it.
 * - **Four hatches, two mirrored pairs** (`pressureHatches`), on that flank
 *   facet at x 2 and 16, half a metre under the axis: six-facet alloy
 *   collars 1.9 m in radius standing 1.4 m proud and sunk 0.7, each with a
 *   dark door and a lit rim, the rim's ring a hexagon like the collar's.
 *   The Directorate's Verger alternates its four hatches from starboard,
 *   the Listening's rule; the FACTION block makes this navy "the only
 *   faction with" precise bilateral symmetry, and the approved Chorister
 *   follows its faction block over the kind's asymmetric photophores
 *   (hulls/chorister-hadron.mjs). So here the Verger's four are two pairs,
 *   as that header's reasoning says they must be. Both pairs sit forward
 *   of amidships, in the full section, because an Order hull is lit from
 *   the bow back and dark astern (every Order block): the rims are the
 *   hull's flank light and they are its forward half's. "Low on the
 *   flanks": the collar's centre is 0.5 m under the axis, two fifths up
 *   from the keel as the Directorate's is.
 * - **Three pressure ribs** (`pressureRibs`): shadow-indigo hoops round the
 *   hold's section at x −6, 9 and 23 — one abaft the after pair, one
 *   between the pairs, one ahead of the forward pair — so the bays read
 *   as held between frames. Each passes over the crown and the channel's neck,
 *   and the two amidships land on the keel under the belly:
 *   the keel runs x −34 to 20, both hoops' lower runs cross its sunk top
 *   inside its width, and 0.45 m of each shows on the keel's flank where
 *   the belly falls away. Nothing else crosses a hoop (the pods end 0.65 m
 *   short of the after one).
 * - **The listening dome** (`listeningDome`) is a crystal cut stone on the
 *   ridge at x 30, where the spar's flat top put it: a dome of 3.4 m
 *   pressed 0.9, six facets round and two down, sunk 0.6 and drawn past its equator so its skirt is
 *   inside the hull, and on its pole the lit boss, a four-sided point
 *   1.2 m in half-diagonal and 1.0 m tall with its base sunk 0.45 under
 *   the pole.
 * - **Ballast tanks flanking a heavy keel**: the block's literal tanks,
 *   two four-facet alloy pods (`ballastPods`) 22 m long on 1.3 m of radius
 *   under the belly either side of the keel, x −32 to −7 at z ±2.8, their
 *   axes sheared to the belly line 0.6 m under it so their tops are sunk
 *   0.3 m the whole way; and the keel a four-facet alloy spar (`spar`,
 *   sheared) 54 m long between them, pressed 1.1 tall by 0.45 wide on
 *   1.6 m, its axis a metre under the belly at every station, so its top
 *   is sunk and its bottom hangs 2.8 m under the hull amidships. Neither
 *   the chart nor the conn camera sees under a flat belly, so the tanks
 *   and the keel show in no game view, as the Directorate's do not
 *   (hulls/verger.mjs, "a keel is a side-elevation feature and shows on no
 *   map"); they are here because the block names them, and the inspect
 *   sheet's bow and stern three-quarters show them under the chine. A
 *   first cut hung alloy pods on the flanks under the wing roots and
 *   claimed the conn view saw them; review measured 7 m² of a 53 m²
 *   footprint clear of the wing and a 6 m sliver in the conn view, 7 m
 *   from the keel they were said to flank (B2). The block's placement is
 *   the honest one.
 * - **The ducted drive** (`ductedDrive`): a six-facet shadow-indigo duct
 *   9 m long on the stern, 3.0 m outside and 2.3 inside, with a crystal
 *   point for a hub, its base the stern and its tip inside the body's
 *   tail, and two alloy vanes at the beam. The body closes to a point at
 *   x −45 inside the hub, and the duct's forward face meets the body's
 *   flanks at x −41, where the body stands 0.1 m into the wall at the
 *   beam. Dark: the block lights nothing astern.
 *
 * And the family's parts the block does not name, which every Order hull
 * carries (the Herald's header, same reasoning): a spine channel with
 * stones along the crown; swept guard wings with a crystal stone along
 * each tip, about a plane at y −0.4, 21 m to the tip — the hull's beam,
 * 42 m, is wing; a dorsal fin on the spine at x −31..−23; and the Cantus's
 * answer to an unarmed Order bow, a plain alloy
 * point with one mark 6 m ahead of the dome, between it and the prism
 * (hulls/antiphon.mjs: no array, "no weapon").
 *
 * Resting light: the four rims, the dome boss and the bow mark — the
 * block's "lit low and cold at the hatch rims and at a boss on the dome's
 * crown", and the band table's licence for a mark at every band. Nothing
 * astern, nothing on the wings, the doors clad in the lamp's unlit finish.
 * Figures measured (`lightAudit`, printed by `exportGlb`; the intake bake):
 * six lit parts, 14.1 m² facing up — the four rims 2.6 to 2.7 m² each,
 * the boss 2.5, the mark 1.0 — every one resting on what is under it, none
 * hidden. 14.1 m² on 1,496 m² of plan (the bake's 5,982 mask px at 2 px/m).
 * The bake at E(14) = 1.22 reads raw E 8.54 and dims by ×0.143: nine times
 * clear of the ×1/64 floor the quiet end must not touch, and nowhere near
 * the ×64 ceiling a light-starved hull runs into. Rims first, the boss
 * second, the mark last — the block's own order. 39 parts, 1,562 triangles,
 * bounds x ±50, y −5.0..6.8, z ±21.
 *
 * FACETS and PANELS (Block 2c; `node tools/hull-models/facets.mjs hadron`):
 * no ring off the rule. The keel, the pods, the bow prism,
 * the hub and the boss are the diamond, and the body is cut from one (CUT,
 * above), no ring the measure reads, as the ribs are cut round it; the dome six
 * round and two down; the collars, doors, duct and rims six; the rim and
 * rib tubes four. The median unlit part from above is 3.2 m on a side over
 * twenty-three, inside the hulls' 2–6 m band, so the hull carries no seams: a
 * rib, a collar and the dome each divide the plan where a seam would.
 *
 * Contacts (`node tools/hull-models/contacts.mjs verger-hadron`): 59 pairs,
 * every one a mount — each part on the body it is seated in or rooted
 * under; the ribs round the hold and over the channel, landing on the
 * keel's sunk top; each stone in its setting and each table in its stone; each door's edge
 * inside its rim's tube; the hub, the vanes and the duct's forward face on
 * the body's tail; the boss on the dome's pole. No lamp is hidden and none
 * floats (`exportGlb`, no warning).
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). Until then the blade was shadow indigo under
 * an alloy ridge and alloy ribs. `blade_hull` is pale alloy and
 * `blade_spine` shadow indigo, the swap the owner picked on the Clarion.
 * The three `pressure_rib` hoops took the indigo with the ridge, which is
 * this script's reading of that pick and not the owner's own: alloy hoops
 * on an alloy blade would read in relief only, and the bays are to "read
 * as held between frames" from above. The duct stays indigo and the
 * collars alloy. No part moved and no lamp changed; `diff.mjs
 * verger-hadron` lists those five finishes and nothing else.
 */
import { THREE, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 100;
const BOW = L / 2;
const STERN = -L / 2;

/** The hold's section: the Chorister's blade, four facets pressed 0.6 tall by 1.4 wide. */
const HOLD = [0.6, 1.4];
/** A four-facet spar's flat is at cos 45° of its radius (`spar`, "four facets sit on a flat"). */
const FLAT = Math.SQRT1_2;

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const table = hadron.ink.satinTable();
const seam = hadron.ink.crystalSeam();
const unlit = hadron.ink.satinSeam();
const cut = hadron.cut();

const root = new THREE.Group();
root.name = 'hadron_verger';

/**
 * The body's stations, stern first: fullest at x −4, closed to a point at
 * −45 inside the drive's hub and drawn in fast ahead of x 34 so the nose
 * sits inside the bow prism's base at 40.
 */
const BODY = [
  [-45, 0.3],
  [-40, 2.6],
  [-32, 4.7],
  [-20, 6.0],
  [-4, 6.4],
  [12, 6.3],
  [24, 5.5],
  [34, 3.8],
  [40, 1.2],
  [43, 0.5],
];
/** The body's radius at `x`, between its stations. */
const radius = (x) => {
  const k = BODY.findIndex(([sx]) => sx >= x);
  if (k <= 0) return BODY[Math.max(k, 0)][1];
  const [x0, r0] = BODY[k - 1];
  const [x1, r1] = BODY[k];
  return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0);
};
/**
 * The pressed spar's flat top at `x`, and its belly the mirror. The belly is
 * still there. The top is not, but the dome, the fin's tip and the bow mark
 * were placed by it and stay where it put them.
 */
const crown = (x) => radius(x) * FLAT * HOLD[0];

// The hold, cut: the spar's plan, its flank kept as a wall for the hatches
// and its belly as a table for the pods and the keel, under a ridge. The
// joins run square across the back, as the frames do (`rake: 0`).
const back = hadron.bladeBody(root, alloy, {
  profile: BODY,
  facets: 4,
  flat: HOLD,
  ground: { hold: { crown: 1.05, bilge: [0.76, 0.65] }, slope: [60, 14], shoulder: 0.88, rake: 0 },
});

// The old spine's flat top, which the bow mark was dropped onto: its axis ran
// 0.2 m under the pressed crown, from 1.4 m of radius at x 34 to 0.3 at 38.
const spineTop = (x) => {
  const at = (sx, r) => crown(sx) - 0.2 + r * 0.7 * FLAT;
  return at(34, 1.4) + ((at(38, 0.3) - at(34, 1.4)) * (x - 34)) / 4;
};
/** The bow mark's seat: the old top's own plane, from abaft the mark to ahead of it. */
const SEAT = [35.4, 36.7];

// The channel along the crown, and three stones, one over each bay the frames
// divide the back into abaft the dome: their settings meet on the ribs at
// x −6 and 9 and end on the third at 23. Under the bow mark the channel is a
// seat on the old spine's plane, so the mark lies where it lay.
const SPINE_X = [-40, -32, 24, 34];
const channel = hadron.spine(
  root,
  { ridge: shadow, crystal, table },
  {
    on: back,
    profile: [
      [-41, 0.3],
      ...SPINE_X.map((x) => [x, 1.4]),
      ...SEAT.map((x) => [x, 1.0, spineTop(x)]),
      [37.4, 0.3],
    ],
    flat: [0.7, 1],
    inlay: {
      profile: [
        [-21, 0.3],
        [23, 0.3],
      ],
    },
    stones: [13, 13, 12],
    stone: { aspect: 1 / 5, nose: 0.15 },
    cut: { proud: 0.05 },
  }
);
for (const x of SEAT)
  if (Math.abs(channel.top(x) - spineTop(x)) > 1e-9)
    throw new Error(`verger: the crown stands through the bow mark's seat at x ${x}`);

// The bow: a plain alloy point, its tip the bow at x 50, and one mark on
// the spine's flat top ahead of the dome, between it and the prism — the
// Cantus's answer for an Order hull with no weapon (the header).
hadron.bowPrism(
  root,
  { alloy, seam },
  {
    x: BOW - 5,
    r: 2.2,
    length: 10,
    mark: { size: [1.0, 0.4, 0.8], x: 36, y: crown(36) + 1, on: 'blade_spine' },
  }
);

// The listening dome on the crown's flat at x 30, sunk 0.6 into the body
// so its skirt, drawn past the equator, is inside the hull; the lit boss
// on its pole (the header).
hadron.listeningDome(
  root,
  { crystal, seam },
  {
    x: 30,
    y: crown(30) - 0.6,
    r: 3.4,
    press: 0.9,
    boss: { r: 1.2, h: 1.0, sink: 0.45 },
  }
);

// Three pressure ribs, each a hoop cut to the hold's own section at its
// station and standing one stand-off from it all round (the header).
hadron.pressureRibs(root, shadow, {
  on: back,
  stations: [-6, 9, 23],
  tube: 0.35,
  lift: 0.1,
  flat: HOLD,
});

// The four cohort bays: two mirrored pairs of hatches on the vertical flank
// facet, half a metre under the axis (the header says why pairs, and why
// forward). Alloy collar, dark door, lit rim.
hadron.pressureHatches(
  root,
  { collar: alloy, door: unlit, rim: seam },
  {
    on: 'blade_hull',
    hatches: [
      [2, -0.5],
      [16, -0.5],
    ],
    r: 1.9,
    proud: 1.4,
    sink: 0.7,
    tube: 0.35,
    cut,
  }
);

// Beam is wing, as on every Order hull: the guards, swept aft, their roots
// inside the body from x −38 to −12, the crystal edge a stone along the tip.
hadron.wings(
  root,
  { alloy, crystal },
  {
    ground: { rise: 0.08 },
    tip: { crest: 0.4, low: 0.25, cover: 0.08 },
    name: 'guard_wing',
    edgeName: 'guard_edge',
    // The root is carried in to the keel line along the wing's own two edges
    // (from z 2), so the hull covers its whole end: the lines all run to one
    // point, and the wing outside the hull is the same.
    outline: [
      [-38 - (5 / 18) * 2, 0],
      [-12 + (12 / 19) * 2, 0],
      [-24, 21],
      [-33, 20],
    ],
    t: 0.9,
    y: -0.4,
    edge: {
      outline: [
        [-33, 20],
        [-24, 21],
        [-23.6, 19.9],
        [-32.2, 18.9],
      ],
      t: 1.4,
      y: -0.25,
    },
  }
);

// The ballast pods under the belly either side of the keel, each sheared
// to the belly line so its top is sunk 0.3 m the whole way (the header).
const belly = (x, sunk) => -crown(x) - sunk;
hadron.ballastPods(root, alloy, {
  profile: [
    [-32, 0.3, belly(-32, 0.4)],
    [-29, 1.3, belly(-29, 0.6)],
    [-20, 1.3, belly(-20, 0.6)],
    [-10, 1.3, belly(-10, 0.6)],
    [-7, 0.3, belly(-7, 0.4)],
  ],
  y: 0,
  z: 2.8,
});

// The heavy keel: a four-facet alloy spar under the belly, its axis a metre
// under the belly line at every station it crosses, so it is sunk the whole
// way and hangs 2.8 m under the hull amidships (the header).
hadron.spar(root, 'keel', alloy, {
  profile: [
    [-34, 0.3, belly(-34, 0.4)],
    [-30, 1.6, belly(-30, 1)],
    [-20, 1.6, belly(-20, 1)],
    [-4, 1.6, belly(-4, 1)],
    [12, 1.6, belly(12, 1)],
    [20, 0.3, belly(20, 0.4)],
  ],
  flat: [1.1, 0.45],
});

// The dorsal fin on the spine's flat top, abaft the wing roots: its base at
// the spine's top at x −31 and sunk into the climb of it forward.
hadron.finAndKeel(root, alloy, {
  on: back,
  fin: { x: -27, y: crown(-31) + 0.29 + 2.25, length: 8, height: 4.5 },
  t: 0.8,
  cut: { rake: 0.12, tip: 0.75 },
});

// The ducted drive on the stern, dark (the header).
hadron.ductedDrive(
  root,
  { duct: shadow, crystal, alloy },
  {
    x: STERN,
    length: 9,
    r: 3.0,
    wall: 0.7,
    hub: { r: 1.8, length: 9 },
    vanes: { x: -45.5, z: 1.55, chord: 2.4, t: 0.3, span: 1.9 },
  }
);

await exportGlb(root, 'verger-hadron.glb');
