/**
 * The Chorister, the Order's — 50 m (docs/units.md; the Chorister block of
 * docs/asset-prompts-3d.md Block 3, read with the Hadron FACTION block —
 * "the Chorister carries no faction lock, so a navy rendering for one fields
 * it in its own shape language").
 *
 * "The cohort hull, 50 m — the shortest and cheapest hull in the roster,
 * grown chitin over a pressure bladder (SIG 16 idle, 24 cruise). Three
 * overlapping segments with the bladder showing through the middle one as a
 * paler dome, a rostrum, a telson, folded walking limbs, one small dorsal
 * spine-gun off the centreline. Dim" — said the Order's way: "precise
 * bilateral symmetry; blade-like, crystalline silhouettes". Three segments
 * on one axis, four-facet spars laid flat and pressed wide, the outer two
 * of pale alloy and the middle one of resonance crystal, which is the
 * bladder showing through; a spine of shadow indigo over the outer two, a
 * rail on each that dies into the crystal; a cage of four alloy struts
 * leaned in over the segments; a bow prism for a rostrum and a drive prism
 * for a telson, four-sided points both; a guard plate and a canard each side, thin alloy plans, for the
 * limbs; a dorsal fin; and the spine-gun — a rail each side of the spine
 * with the lit seam between them — with a navigation mark and a stern mark
 * riding the spine's two ends, three dim lamps in all.
 *
 * CUT (#2274). The hull wears the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md) on the plan, the lamps and the instruments it
 * had. It is no blade, so each spar is cut as what it is. Measured on the
 * file, in metres:
 *
 * - `segment_0` and `segment_2` are ridges on the spar's plan
 *   (`groundBlade`): the crown 1.87 m over a knife chine, the keel line
 *   1.56 m under, 7.3 m in beam. The shoulder turns 29.0° and the crown
 *   30.0°, and on each point's run the shoulder turns 26.1°. Joins run
 *   square (`rake` 0): swept, a join on so short a point turned 23.5°.
 * - `segment_1` is one great stone (`greatStone`), the long crystal and the
 *   dome: 15.6 m by 9.7 m on the spar's plan, a girdle wall from y −0.41 to
 *   0.25, eight facets at 40° to 53° up to a top at 2.70, and the same down
 *   to a flat at the spar's depth, −2.09. `segment_1_table` is its table in
 *   `satin_table`, 9.5 m by 5.9 m and 4 cm proud. Its spokes turn 27.9° to
 *   38.1°. Each strut passes through the girdle where it stood, its foot
 *   under it. No row of small stones: the hull has one crystal body.
 * - The spine is two rails (`spineRail`), `spine_fore` and `spine_aft`, on
 *   the old spar's top line and plan: level at y 2.55, 0.68 m over the
 *   crowns and 0.16 m under the table, so each dies into a point of the
 *   stone, at x 4.6 and −5.4. One rail over all three would cross the table.
 *   A rail is bedded 0.12 m under what is beneath it: a web over each joint
 *   and a post under each mark, where the spar's ends hung clear, and a
 *   stem raked down into each prism. The drive prism touched nothing before.
 * - The guards and the canards lie in the chine's plane, y 0, ground: a
 *   ridge 0.76 m over it at the guard's root and 0.28 m at the canard's,
 *   bevels of 30.0° and 28.6°. The canard's root is under the skin. The
 *   guard's is as drawn, since carried in it adds 0.18 m² to the plan: about
 *   1.2 m of its closed end shows ahead of x −9.8, where the plate's corner did.
 * - `dorsal_fin` is a raked blade rooted in the after rail at y 2.38 on
 *   x −18.4 to −11.9, ending at y 4.92 on x −19.1 to −15.5: a lean of 0.25
 *   and a tip chord 0.55 of the foot's.
 * - 22 parts, 660 triangles, five finishes (`satin_table` is new). No lamp
 *   moved or shows less, and the plan is the same to the cell. `rail_s` and
 *   `rail_p` touch nothing, as in the approved model.
 *
 * Until the cut this was a port of the approved export
 * (docs/concept-art/models/chorister-hadron.glb at 3e15409), part for part
 * in its order, and the cage, the two prisms, the rails and the three lamps
 * still are, every number the export's own, read off its nodes and its
 * buffers. Where the export is odd the script is odd with it, and the
 * Chorister is odd in more ways than its four Z-long siblings:
 *
 * - IT IS X-LONG. This is an r169 export of the early pass — the same pass
 *   as the eleven hulls `bothSides` names — drawn bow on +X at 61 units for
 *   50 m, hull axis at y = 0 and nearly centred (x from -30 to 31). So
 *   nothing here is yawed: every part is placed with the kit's `add` in the
 *   export's own frame, with the node's numbers verbatim, and only
 *   `metreTrue` is applied, which scales it to 50 m and moves it half a
 *   unit to centre the length — the same three things the bake and the
 *   runtime do to every file, and nothing either can see.
 * - ITS SIDES ARE RELABELLED (#642). The early pass named its +z parts `_p`,
 *   as the eleven did, and +z is starboard. The part the file writes as
 *   `guard_p` at +z is written here as `guard_s`, and the one at -z as
 *   `guard_p`; the canards and the rails the same. Every buffer stays in
 *   the file's order and on the file's side; only the names turn round.
 *   `wings` draws +z first, as the file does.
 * - The five plates were `plan` extrusions seated on y = 0 with the node
 *   carrying the height (`wings` and `finAndKeel`, `seated`), the dorsal
 *   fin an 8 × 0.8 plan raised 4. The cut grinds all five from the same
 *   plans (CUT).
 * - The bow and drive prisms are born apex-up and laid forward by -π/2
 *   (`point`, `tipUp`): the drive's point faces forward into the hull.
 * - The seam is `ink.crystalSeam`, the Clarion's near-black-based lamp at
 *   strength 1 — the scout's is the same lamp at 1.6 since #888 — and all
 *   three lamps sit on the centreline. The Chorister block asks for
 *   photophores "in a pattern that repeats on neither side"; the FACTION
 *   block says the Order is "the only faction with" exact bilateral
 *   symmetry, and the approved model follows the faction. The spine-gun is
 *   on the centreline for the same reason.
 *
 * LIGHT (#890). "Dim" is the block's resting clause, and the three lamps are
 * its photophores said the Order's way, so all three stay lit; two were
 * hidden from above, and rule 5 of models-plan.md §3.2 moves them:
 * - `nav_bow` and `stern_mark` sat at y 1.4, buried in the bow and drive
 *   prisms under the spine's tapering ends, and showed 0.13 m² each from
 *   #649 to #890. Each is lifted to y 3.03 at its own x, its underside on
 *   the spine's flat top at x ±24 (2.83 there, 0.03 either way along the
 *   taper) — the hull's crown, an upward face — and shows 0.56 m².
 *   `diff.mjs` lists the two (1.34 m at 50 m) and nothing else.
 *
 * THE SCALE is the one hulls/light-scout-pelagia.mjs states for all six
 * shared kinds, applied to a file that already lies along X: 61 units long
 * from the drive prism's base to the bow prism's point, hull axis at y = 0;
 * built here metre-true at 50 m along +X, centred on its length. No part's
 * box overhangs either end, so `DRAWN` is the vertex extent.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). The approved export had the two the other way
 * round, indigo outer segments under an alloy spine: `segment_0` and
 * `segment_2` are pale alloy and `spine` shadow indigo, the swap the owner
 * picked on the Clarion. The block's "paler dome" is then said the other
 * way round, by the owner's call on this hull: the crystal middle segment
 * is the dome, set off darker against pale segments, since nothing on an
 * Order hull is paler than its alloy (the note under the block). Those were
 * the finish decisions in a file that was otherwise a port. No part moved
 * and no lamp changed; `diff.mjs chorister-hadron` listed those three
 * finishes and nothing else.
 */
import { THREE, add, box, bothSides, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 50;
const DRAWN = 61;
const DATUM = 0;
/** Script units to a metre: the hull is drawn at 61 for 50 m. */
const U = DRAWN / L;

const shadow = hadron.ink.satinIndigo();
const crystal = hadron.ink.satinCrystal();
const alloy = hadron.ink.satinAlloy();
const seam = hadron.ink.crystalSeam();
const table = hadron.ink.satinTable();

/** The cut's metres at this hull's 50 m (`hadron.cutScaled`), in the script's units. */
const inUnits = (rule) =>
  Object.fromEntries(
    Object.entries(rule).map(([k, v]) => [k, typeof v === 'number' ? v * U : inUnits(v)])
  );
const RULE = inUnits(hadron.cutScaled(L));

const root = new THREE.Group();
root.name = 'hadron_chorister';

/** The press all three segments were laid to, which the cut reads for plan and depth. */
const PRESS = [0.6, 1.4];
// The outer segments: one table at two stations, 16 long on a radius of 4.5,
// each a ridge on its own plan (the header).
const OUTER = [
  [-8, 0.3],
  [-4, 4.5],
  [4, 4.5],
  [8, 0.3],
];
const fore = hadron.groundBlade(root, 'segment_0', alloy, {
  profile: OUTER,
  x: 15,
  flat: PRESS,
  rake: 0,
});
// The middle segment: the great stone, 19 long on a radius of 6, its table
// over the rail's top so each rail dies into a point of it.
const STONE = { girdle: [-0.5, 0.3], crown: 3.3, share: 0.62 };
const stone = hadron.greatStone(
  root,
  'segment_1',
  { crystal, table },
  {
    profile: [
      [-9.5, 0.3],
      [-4.75, 6],
      [4.75, 6],
      [9.5, 0.3],
    ],
    flat: PRESS,
    ...STONE,
    step: RULE.stone.step,
    rebate: 0.05 * U,
  }
);
const aft = hadron.groundBlade(root, 'segment_2', alloy, {
  profile: OUTER,
  x: -16,
  flat: PRESS,
  rake: 0,
});

// The rostrum and the telson: an alloy point at the bow and a crystal one
// at the stern, both born apex-up. Each is a back for the rail's end.
const BOW = { x: 27, r: 2.2, length: 8 };
const DRIVE = { x: -27, r: 1.8, length: 6 };

// The spine: the old spar's top line and plan, as a rail bedded in whatever
// is under it. `SPINE` is the spar's table; a station reads its top and its
// half-width off it.
const SPINE = { y: 2.6, r: 1.2, flat: 20, end: 26, tip: 0.2, press: 0.6 };
const spineR = (x) =>
  SPINE.r -
  ((SPINE.r - SPINE.tip) * Math.max(0, Math.abs(x) - SPINE.flat)) / (SPINE.end - SPINE.flat);
const spineTop = (x) => SPINE.y + spineR(x) * SPINE.press * Math.SQRT1_2;
const spineHalf = (x) => spineR(x) * Math.SQRT1_2;
/** A station on the old spar: its top there, and a wall that leans in over the full run. */
const onSpar = (x, batter = 0.85) => [x, spineTop(x), spineHalf(x) * batter, spineHalf(x)];
/** The two lamps' ends along the keel, where the rail keeps the spar's line under them. */
const MARK = [23.55, 24.45];
const rail = (sgn, name, segment, point, bodyKnots) =>
  hadron.spineRail(root, name, shadow, {
    on: [segment, stone, hadron.pointBack(point)],
    sink: 0.15,
    stations: [
      // Its inner end, inside the stone under the table.
      onSpar(sgn * 4.4),
      ...bodyKnots.map((x) => onSpar(x)),
      onSpar(sgn * 20),
      // Upright under the mark and on to where the point is wider than the spar was.
      onSpar(sgn * MARK[0], 1),
      onSpar(sgn * MARK[1], 1),
      onSpar(sgn * 25.2, 1),
      // The stem: raked down from there into the point's ridge.
      [sgn * 27.4, 0.75, 0.12],
    ],
  });
rail(1, 'spine_fore', fore, BOW, [7, 8.6, 9.5, 11, 19, 23]);
const spineAft = rail(-1, 'spine_aft', aft, DRIVE, [-8, -9, -9.5, -12, -23.95]);

// The cage: four struts over the middle segment, leaned half a radian in.
hadron.cage(root, alloy, { r: [0.4, 0.5], length: 8, at: [5, 2, 4], lean: 0.5 });

hadron.point(root, 'bow_prism', alloy, { ...BOW, tipUp: true });
hadron.point(root, 'drive_prism', crystal, { ...DRIVE, tipUp: true });

// The limbs: a guard blade aft and a canard forward each side, ground to an
// edge in the chine's plane. The canard's root is under its segment's skin as
// drawn. The guard's is not carried in (no `on`): see the header.
hadron.wings(
  root,
  { alloy },
  {
    ground: true,
    name: 'guard',
    outline: [
      [-18, 3],
      [-10, 3],
      [-8, 10],
      [-12, 10],
    ],
    y: 0,
  }
);
hadron.wings(
  root,
  { alloy },
  {
    ground: true,
    on: fore,
    name: 'canard',
    outline: [
      [14, 3],
      [10, 7],
      [7, 6.5],
      [10, 3],
    ],
    y: 0,
  }
);
// The dorsal fin: a raked blade rooted in the after rail, on the old plan's
// foot and to its height.
hadron.finAndKeel(root, alloy, {
  on: spineAft,
  fin: { x: -18, y: 4, length: 8, height: 4 },
  t: 0.8,
  cut: { sink: RULE.sink, rake: 0.25, tip: 0.55 },
});

// The spine-gun: a rail each side of the spine forward — starboard first —
// and the lit seam between them; then the marks on the spine's two ends (see
// LIGHT). "Dim": three lamps, and that is the whole resting light.
bothSides((side, sgn) => add(root, `rail_${side}`, box(12, 0.5, 0.5), alloy, [18, 2.8, sgn * 1.6]));
add(root, 'rail_seam', box(8, 0.3, 0.4), seam, [18, 3.15, 0]);
add(root, 'nav_bow', box(0.9, 0.4, 0.8), seam, [24, 3.03, 0]);
add(root, 'stern_mark', box(0.9, 0.4, 0.8), seam, [-24, 3.03, 0]);

metreTrue(root, L, { drawn: DRAWN, datum: DATUM });
await exportGlb(root, 'chorister-hadron.glb');
