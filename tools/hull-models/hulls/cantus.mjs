/**
 * The Cantus — the Order's early tempo tool, 80 m (docs/units.md, "Cantus
 * (Foundry)").
 *
 * "A resonance node on a hull, 80 m — the Sounding Spire's grant made mobile
 * (SIG 10 moving; 80 singing, in every quarter; no weapon). A faceted lozenge
 * blade with a low ridge down its back, bilaterally symmetric, carrying an
 * octahedral crystal amidships in a four-strut alloy cradle. A level rail of
 * shadow indigo along the crown and no stones on it: the node is the stone.
 * Guard blades aft, ground to an edge above and below, a long crystal stone
 * along each tip; a raked dorsal fin, drive prism astern.
 * Nearly black at rest — the node's four ridges barely marked — because the
 * node is the light when it sings, and dark when it does not."
 * (docs/asset-prompts-3d.md, Block 3, the rung's roster.)
 *
 * CUT (#2274). The hull wears the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md). The back of this hull belongs to the node, so
 * the cut sets no stones on it and keeps low: a lozenge blade in one plane
 * with its guard blades, and a rail that carries the seams. Measured on the
 * file, in the script's units, which the root scales by 80 / 91:
 *
 * - `blade_hull` keeps the spar's plan. Its crown stands 2.65 m over a knife
 *   chine at the fullest station, where the flat back stood 2.18, and its
 *   keel line 2.18 under. The section is two facets a side, 20° and 14.2°,
 *   stood taller by a share that grows toward the rail's ends (`swell`):
 *   1.43 amidships, 27.5° and 19.9°; 1.65 at x ±20; 2.0 at ±33.2, 36.1° and
 *   26.9°; and 1 from x ±36.4 out. So the crown falls from 2.65 to 1.68 at
 *   ±33 while the beam falls by more than half, and the facets are twisted
 *   between stations. The shoulder turns 3.9° to 18.0° and draws no line.
 *   The crown turns 39.9° to 53.7°, and 26.8° to 28.3° on the last runs to
 *   the points. The keel line turns 37.6° to 37.9°. The joins run square and
 *   the stations are the same fore and aft, as the node is. A twisted facet
 *   is two triangles split one way, so the skins ahead and astern differ by
 *   up to 0.11 m, and where the two turn a degree or more the chine's pale
 *   line stops short: 1.3 of the 51 m that shows from home. From x ±36.4
 *   out the crown is the first cut's, 0.85 of the old flat back, because the
 *   bow mark lies on that back's plane and a crown over it would bury it.
 * - `blade_spine` is a level rail at y 2.71, the old spine's flat top, from
 *   x −33.2 to 33.2. It stands 0.06 m over the crown amidships, 0.20 m at
 *   x ±20, 0.77 m at ±29 and 1.03 m at ±33; on the first cut's back it stood
 *   0.86, 1.19, 1.66 and 1.86 m. The forward seam lies on it and the node's
 *   two lower points bed in it, as before. It falls to a seat on the old
 *   back's plane from x 36.4 to 37.6, where `nav_bow` is dropped as it lay.
 *   The old spine's ends hung clear of the hull: its bow point stood 1.5 m
 *   over the back.
 * - `guard_blade_s` and `_p` lie in the chine's plane, y 0, where they lay
 *   at 0.8, as they were cut for the first, lower back. Each is
 *   a lozenge too, a ridge 0.66 m over and under at the root, 0.06 of the
 *   chord. The bevel's line turns 29.8°. Each root is carried in from z 3
 *   to the keel line, so the hull covers its whole end.
 * - Each `guard_edge` stone keeps its plan, which runs 2 m past the blade's
 *   aft tip: a spur closes it there (`cutPastTip`). Walls 0.34 m at the
 *   corners and 0.85 m at the ridge, 1.3 m through its crest.
 * - `dorsal_fin` is rooted at y 1.24 on x −34.1 to −22.6 and ends at y 7.5
 *   on x −35.7 to −29.1: the blade the first cut rooted at 0.69, a lean of
 *   0.25 and a tip chord 0.55 of its 12 m foot, the same over the back to
 *   the vertex. The after seam passes through it 0.44 m over the rail, and
 *   at 80 m 2.8 m² of its 5.2 show from above, ahead of the fin's ridge and
 *   in a sliver each side of it, where the box fin left 1.1. There is no keel.
 * - 27 parts, 712 triangles, five finishes: no stone, so no table. No lamp
 *   moved or shows less, and the plan is the same to the cell. The four
 *   cradle feet touch nothing, as in the approved model, and the struts stand clear of the
 *   hull, as they did.
 *
 * Until the cut this was a port of the approved binary (#586), part for part
 * and in its order, and the node, the cradle, the seams, the ridges, the
 * drive and the bow prism still are. The body was the Clarion's blade drawn
 * symmetric end to end, the spine has no inlay, and the node that takes the array's place is `resonanceNode` in
 * `factions/hadron.mjs`: two flattened four-facet lozenges, a point at the
 * apex, four legs and their feet, two lit seams on the spine, four lit ridges
 * — strut then foot a leg at a time, seams next, ridges last, which is the
 * order the file was written in. The guard blades are the wing builder under
 * their own names.
 *
 * Three things a reader will want to check are the approved model's, not this
 * script's: the legs taper from 0.7 to 0.9 m and lean 0.45 rad about X and
 * then about Z as Euler angles, so they do not lie on the diagonals; the
 * ridges are turned atan2(12.5, 11) about Y and dipped 0.55 rad; and the aft
 * pair of ridges carries that dip with its sign reversed, rising toward the
 * flank where the forward pair falls. All three reproduce the binary to six
 * decimals. #594 straightened the cradle to bilateral, and that was a shape
 * decision, not a port.
 *
 * SIG 10 in `units.ts` and in the bake table alike, the quietest figure in the
 * navy: the light budget is the apex, the two spine seams, the four ridges and
 * the bow mark — nothing on the flanks and nothing astern.
 *
 * LAMPS THAT FLOAT (#907, from #894's measure). Two of the eight rested on
 * nothing: `seam_fore` hung 0.39 m over the spine's top flat, and `nav_bow`
 * 0.44 m abaft the prism's base with the spine's tip 0.5 m over one end of
 * it and the hull's back 0.7 m under it. Each lies on what was under it
 * now, dropped from its own station with its underside on the facet and
 * pitched with it (kit.mjs `seat`, `drop`): the forward seam on the spine
 * (`resonanceNode` `spineSeams.on`, by name — `seam_aft` passes through the
 * dorsal fin, rests by the measure, and is not moved), and the mark on the
 * hull's back (`bowPrism` `mark.on`), where its 8° of pitch is the back's
 * own fall toward the prism. Since the cut that back is the spine's seat on
 * the same plane (CUT, above). Not on the prism: the prism's section is a
 * diamond with a ridge on the crown, and a box dropped on a ridge takes
 * one facet's 45° of roll, which no centreline mark on a bilateral hull can
 * carry; and "abaft it" is the block's word for where the mark is. Same
 * names, sizes and material; `diff.mjs cantus-hadron` lists the two and no
 * other part.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). The approved export had the two the other way
 * round, an indigo blade under an alloy ridge: `blade_hull` is pale alloy
 * and `blade_spine` shadow indigo, the swap the owner picked on the
 * Clarion. The cradle's struts stay alloy and its feet indigo. No part
 * moved and no lamp changed; `diff.mjs cantus-hadron` lists those two
 * finishes and nothing else.
 */
import { THREE, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

/**
 * The design length (HULL_LENGTH_M, silhouettes.ts) and the length the
 * approved export was actually drawn at, drive base to bow prism tip.
 *
 * The two disagree because the export was drawn 91 m long against a design
 * length of 80, so intake and the runtime have both been squeezing this hull
 * by 0.879 since it landed — the widest of the rung's three. The numbers
 * below are the approved model's own, and the root carries that one squeeze,
 * which makes the file metre-true (kit.mjs) and leaves the shipped maps
 * exactly where they were.
 */
const L = 80;
const DRAWN = 91;

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const seam = hadron.ink.crystalSeam();
const node = hadron.ink.resonanceNode();

/** The press the spar was laid to, which the ground blade reads for its plan and its keel line. */
const PRESS = [0.55, 1.6];
/**
 * The back's two slopes, degrees: 20 from the chine to a shoulder at 0.65 of
 * the half-beam, and from there whatever puts the crown at 0.85 of the pressed
 * spar's half-depth, 14.2. That is under the old flat back, so the bow mark's
 * seat clears the crown, and the shoulder is a join of 6° that draws no line.
 */
const SHOULDER = 0.65;
const STEEP = 20;
const SHALLOW =
  (Math.atan(
    ((0.85 * PRESS[0]) / PRESS[1] - (1 - SHOULDER) * Math.tan((STEEP * Math.PI) / 180)) / SHOULDER
  ) *
    180) /
  Math.PI;
/** The old spine's flat top: its axis at 2.2 and 1.2 m of radius pressed 0.6. */
const RAIL = 2.2 + 1.2 * 0.6 * Math.SQRT1_2;
/** The pressed spar's flat back on its last run to the bow, where the bow mark was dropped. */
const oldBack = (x) => (2.4 + ((0.2 - 2.4) * (x - 34)) / 6) * PRESS[0] * Math.SQRT1_2;
/** The bow mark's seat: that plane, from abaft the mark to ahead of it. */
const SEAT = [36.4, 37.6];

/** Where the level rail ends, fore and aft. */
const RAIL_END = 33.2;
/**
 * How much taller the back stands than that section, by station (`swell`):
 * 1 from the bow mark's seat out, so the seat clears the crown, and more
 * toward each end of the rail, so the crown falls less than the beam does and
 * the rail's wall stays low.
 */
const SWELL = [
  [-SEAT[0], 1],
  [-RAIL_END, 2.0],
  [-20, 1.65],
  [-8, 1.43],
  [8, 1.43],
  [20, 1.65],
  [RAIL_END, 2.0],
  [SEAT[0], 1],
];

const root = new THREE.Group();
root.name = 'hadron_cantus';
root.scale.setScalar(L / DRAWN);

// The body: 80 m of blade, symmetric about the node, 12.7 m in beam, on the
// stations the pressed spar had. Its back is low, two facets a side that meet
// at a soft shoulder, and its joins run square across it, at the same
// stations fore and aft, as the node is.
const BODY = [
  [-40, 0.2],
  [-34, 2.4],
  [-20, 4.6],
  [-8, 5.6],
  [8, 5.6],
  [20, 4.6],
  [34, 2.4],
  [40, 0.2],
];
const back = hadron.bladeBody(root, alloy, {
  profile: BODY,
  facets: 4,
  flat: PRESS,
  ground: {
    slope: [STEEP, SHALLOW],
    shoulder: SHOULDER,
    rake: 0,
    swell: SWELL,
    joins: [-SEAT[0], -RAIL_END, RAIL_END, SEAT[0]],
  },
});
// No stones: the back of this hull belongs to the node. The channel is a level
// rail at the old spine's height, which the two seams and the node's points
// lie on, and it falls at the bow to a seat on the old back's plane under the
// bow mark. A station stands on each of the crown's knots, or the rail would
// dip to the crown there.
const rail = (x) => [x, 1.2, RAIL];
const channel = hadron.spine(
  root,
  { ridge: shadow, crystal },
  {
    on: back,
    profile: [
      [-36, 0.2],
      rail(-RAIL_END),
      ...back.knots.filter((x) => Math.abs(x) < 33).map(rail),
      rail(RAIL_END),
      ...SEAT.map((x) => [x, 1.0, oldBack(x)]),
      [38.2, 0.2],
    ],
    flat: [0.6, 1],
    cut: { proud: 0.05 },
  }
);
for (const x of SEAT)
  if (Math.abs(channel.top(x) - oldBack(x)) > 1e-9)
    throw new Error(`cantus: the crown stands through the bow mark's seat at x ${x}`);

// The node, and the hull's whole argument.
hadron.resonanceNode(
  root,
  { shadow, alloy, crystal, seam, node },
  {
    lower: {
      profile: [
        [-13, 0.2],
        [0, 11.5],
        [13, 0.2],
      ],
      y: 2.5,
      flat: [0.55, 1],
    },
    upper: {
      profile: [
        [-12.5, 0.2],
        [0, 11.0],
        [12.5, 0.2],
      ],
      y: 3.2,
      flat: [0.7, 1],
    },
    apex: { r: 1.4, length: 4, y: 10.5 },
    cradle: {
      at: [9, 4, 9],
      r: [0.7, 0.9],
      length: 14,
      lean: 0.45,
      foot: { at: [12.15, 2.8, 12.15], size: [3, 1.5, 3] },
    },
    // The forward seam on the spine's flat; the after one through the fin,
    // where the file has it (the header).
    spineSeams: { x: 26, y: 3.3, length: 14, section: [0.3, 0.5], on: { fore: 'blade_spine' } },
    ridges: { at: [5.8, 6.2, 5.1], size: [0.7, 0.4, 12.6], pitch: 0.55, yaw: Math.atan2(12.5, 11) },
  }
);

// Guard blades in place of wings: the same plane, shorter and swept harder,
// standing off the node rather than carrying the hull.
hadron.wings(
  root,
  { alloy, crystal },
  {
    ground: { rise: 0.06, under: 1 },
    name: 'guard_blade',
    edgeName: 'guard_edge',
    // The root is carried in to the keel line along the blade's own two
    // edges (from z 3), so the hull covers its whole end: the lines all run
    // to one point, and the blade outside the hull is the same.
    outline: [
      [-30 - (10 / 9) * 3, 0],
      [-18 - (4 / 9) * 3, 0],
      [-14, 12],
      [-20, 12],
    ],
    t: 0.8,
    y: 0,
    edge: {
      outline: [
        [-22, 12],
        [-14, 12],
        [-14.5, 11],
        [-21, 11],
      ],
      t: 1.2,
      y: 0.8,
    },
  }
);
// The fin is the blade the first cut drew, which stood on a lower back: a
// foot of 12 m at y 0.693 on x −34 to −22, 0.8 m thick there, its trailing
// edge leaning 0.25 and its tip at y 7.5 a chord of 0.55. The back is higher
// now, so the builder is handed that blade's own section at the height it
// will root it, and the blade over the back is the same to the vertex: the
// after seam passes through it and shows the two runs it showed.
{
  const OLD = { root: 0.693, tip: 7.5, aft: -34, fore: -22, t: 0.8, rake: 0.25, share: 0.55 };
  const SINK = 0.1;
  const tall = OLD.tip - OLD.root;
  const chord = OLD.fore - OLD.aft;
  /** That blade's section at a height: its two stations, its thickness, and its tip's share. */
  const at = (y) => {
    const f = (y - OLD.root) / tall;
    const aftAt = OLD.aft - OLD.rake * (y - OLD.root);
    const long = chord * (1 - (1 - OLD.share) * f);
    return { aft: aftAt, fore: aftAt + long, t: OLD.t * (1 - (1 - OLD.share) * f), f };
  };
  // The builder roots a fin `sink` under the lowest skin beneath its foot.
  let rootY = OLD.root;
  for (let i = 0; i < 20; i++) {
    const foot = at(rootY);
    const ridge = foot.fore - 0.45 * (foot.fore - foot.aft);
    const under = [
      back.height(foot.aft, 0),
      back.height(foot.fore, 0),
      back.height(ridge, foot.t / 2),
      ...back.knots.filter((k) => k > foot.aft && k < foot.fore).map((k) => back.height(k, 0)),
    ];
    rootY = Math.min(...under) - SINK;
  }
  const foot = at(rootY);
  hadron.finAndKeel(root, alloy, {
    on: back,
    fin: {
      x: (foot.aft + foot.fore) / 2,
      y: (rootY + OLD.tip) / 2,
      length: foot.fore - foot.aft,
      height: OLD.tip - rootY,
    },
    t: foot.t,
    cut: { rake: OLD.rake, tip: (OLD.share * chord) / (foot.fore - foot.aft), sink: SINK },
  });
}
// A crystal point with neither ring nor mark: the stern of this hull shows no light at all.
hadron.drive(
  root,
  { shadow, crystal, node },
  { x: -42, r: 2.4, facets: 4, taper: 0, length: 6, mat: crystal, ring: false, mark: null }
);
// The bow: a plain alloy point where the Clarion has its horn, and one mark
// abaft it — the hull saying it has no array, in the place a Knight would look
// for one — lying on the hull's back under its station (the header).
hadron.bowPrism(
  root,
  { alloy, seam },
  {
    x: 42,
    r: 2.0,
    length: 8,
    mark: { size: [1, 0.4, 0.8], x: 37, y: 1.6, on: 'blade_spine' },
  }
);

await exportGlb(root, 'cantus-hadron.glb');
