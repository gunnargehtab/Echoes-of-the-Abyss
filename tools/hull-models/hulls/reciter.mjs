/**
 * The Reciter — the Order's precise one, 100 m (docs/units.md, "Reciter
 * (Slipway)").
 *
 * "The precise one, 100 m — the Clarion's forward spine drawn out further
 * still into a lance (SIG 90 ahead, 9 astern; a 1,000 m gun). A long blade
 * hull with a low ridge down its back, two facets a side from a knife chine,
 * and swept guard wings aft, each ground thin from a ridge to its leading
 * edge, with a crystal stone along its tip and one lamp on a level seat
 * inboard of it. Four pointed crystal stones are set along the ridge in
 * shadow indigo, each shorter than the one astern of it, and the gun rail
 * runs on from them the length of the lance to a muzzle crystal; a raked fin
 * above and a raked keel blade below. Lit from the bow back and dark astern:
 * the quarter it is loud in is the quarter it faces, and the rail is the
 * light."
 * (docs/asset-prompts-3d.md, Block 3, the rung's roster.)
 *
 * CUT (#2273). The Reciter wears the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md; "The cut", factions/hadron.mjs) on the plan, the
 * lamps and the lance it had. The needle, the rail, the lance's crystal and
 * seams, the muzzle and the drive are as they were. Measured on the file, in
 * metres, which are 0.935 of the script's units:
 *
 * - `blade_hull` is a ridge on the spar's seven stations, in a section of
 *   its own (`shoulder` 0.86, `slope` 42.1° and 14°): the crown 1.82 m over
 *   the chine at its fullest and the keel line 1.96 m under. So the crown
 *   stands 7 % under where the plate's top stood, where CUT's section would
 *   stand 40 % over it and into the drive seam. The shoulder turns 28.1° to
 *   28.3° and the crown 27.9° to 28.0°. Its joins lie square to the keel
 *   (`rake` 0), as the Lance's do: the needle is this hull's one line, and
 *   square joins hold every crease within half a degree.
 * - Four stones, 9.3, 7.5, 5.6 and 3.7 m long and a quarter as wide, stand
 *   at x −23.6 to 6.8, each shorter than the one astern. They lie on the
 *   needle's line and shorten toward it, so the row draws to the muzzle as
 *   the hull does. Their spokes turn 27.0° to 27.5° (`nose` 0.24).
 * - Ahead of the stones the channel rises to the old spine's top, 2.5 m, from
 *   x 14 to 19, and falls to the needle as that spine did. The rail lies in
 *   it there, so as much of the rail shows as did: from x 21.5 on.
 * - Each wing is ground thin: its ridge stands 0.49 m over its plane at the
 *   root (`rise` 0.065, where CUT's is 0.12). At 0.07 the wing stands
 *   through the lamp's seat. Its root is carried in to z 2.01, 0.10 m under
 *   the skin (`root`): at z 2.38 the hull covered it by 3 mm, and its pale
 *   edge came through. The strip along the tip is a stone (`cutTipStone`).
 * - Each wing lamp is where it was, on a level seat of shadow indigo 0.1 m
 *   round it, its top at y 1.03 where the plate's top was. The lamp beds
 *   0.10 m in it and stands 0.18 m out, as it did on the plate.
 * - The four wing seams are bands round the wing's section (`wingSeams`),
 *   5 cm proud above and below, on the plans they had.
 * - The drive seam is where #907 laid it, to the digit, on a seat of shadow
 *   indigo level with its underside (`lampSeat`). The crown is 3 cm under
 *   it. A channel cannot reach there: it stands 0.2 m over a crown.
 * - The fin and the keel are raked blades rooted in the hull; the boxes
 *   stood clear of a ground back and hung under the belly. The fin stands on
 *   x −39.3 to −28.0 and ends at y 7.2 on x −41.2 to −37.3, 0.8 m ahead of
 *   the drive seam, so it hides none of it from above. The keel stands on
 *   x −28.0 to −5.6 and ends at y −5.6 on x −29.3 to −15.8.
 * - 33 parts, 1004 triangles, six finishes (`satin_table` is new). No lamp
 *   moved, and none shows less from above, near, low or abeam (held.mjs).
 *   From 18° to 30° abaft the beam and under 25° up, the fin hides some or
 *   all of the far wing lamp, which the box fin did not (the review of
 *   #2273). From near the hull shows 87 % of what the plates and boxes
 *   showed, from low 79 % and from abeam 78 %.
 *
 * A port of the approved binary (#586), and until the cut part for part and
 * in its order: the Clarion's body and spine cut a little longer and the
 * lance in place of the horn. The lance is `lance` in
 * `factions/hadron.mjs` — the needle, its
 * rail, the crystal, a seam each side and the muzzle point — for the reason
 * the Lance's own block gives: "nothing of the Lance's chevron or the
 * Reciter's needle" is only enforceable when the needle is a shape the module
 * draws.
 *
 * The wing lamp sits at y 1.15, where the approved model has it: 0.2 m proud
 * of the plate and inboard of the edge strip, so it shows from above and the
 * export's light audit counts it. #594 lifted it half a metre because its edge
 * was a 3 m box that buried the lamp; the approved edge is a 1 m strip along
 * the tip, and the lamp was never under it.
 *
 * The glow bakes at 40.5 — the compass average of the listed 90
 * (tools/hull-maps/models.mjs), not `sigIdle` — and the light is on the lance:
 * the rail, the two seams and the muzzle. The wing lamps and the drive seam
 * are navigation lights, and are 3 m and 2 m long for that reason.
 *
 * LAMPS THAT FLOAT (#907, from #894's measure; the plate is cut since, and
 * the seam keeps the place this gave it, CUT above). `drive_seam`, the one mark
 * astern, hung 0.93 m over the hull's back at x −46 — abaft the spine's
 * end at −44 and 2 m ahead of the prism's tip, at the height a seam sits
 * over a spine, with no spine under it. It lies on the back now, dropped
 * from its own station with its underside on the top flat and pitched
 * with the flat's fall toward the stern (`drive` `mark.on`, kit.mjs
 * `seat`), 1.1 m lower and showing from above. Same name, size and
 * material; `diff.mjs reciter-hadron` lists it and no other part.
 *
 * PANELS (#919; the seams are bands since the cut, CUT above, and the counts
 * below are the plate's). The median unlit part from above read 6.14 m on
 * a side
 * over eleven, the lance crystal, against the hulls' band of 2–6
 * (docs/asset-prompts-3d.md Block 2c; hadron.mjs `ceramicSeams`, "Panels"),
 * one part over the edge. Four seams of shadow across the pale wings, two
 * a wing in a mirrored pair, each 0.5 units wide standing 0.2 proud and
 * laid on the wing under it: chordwise at z 7 from x −33.4 to −19.0 and
 * at z 10.5 from −39.0 to −26.0, a unit short of the swept trailing and
 * leading edges along the seam, every corner 0.2–0.7 m inside them, and
 * clear of the edge strip and the wing lamp. They show 6.0–6.8 m² each
 * under the root's squeeze, so the median lands on the
 * starboard wing's edge at 3.17 m over fifteen; no part moved, no lamp's plan
 * changed, and the outline is what it was. 19 parts and 288 triangles
 * become 23 and 336; `diff.mjs reciter-hadron` lists the four added and
 * the seam above.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). The approved export had the two the other way
 * round, an indigo blade under an alloy ridge: `blade_hull` is pale alloy
 * and `blade_spine` shadow indigo, the swap the owner picked on the
 * Clarion. The lance's needle stays alloy, the blade's own value carried
 * forward. No part moved and no lamp changed; `diff.mjs reciter-hadron`
 * lists those two finishes and nothing else.
 */
import { THREE, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

/**
 * The design length (HULL_LENGTH_M, silhouettes.ts) and the length the
 * approved export was actually drawn at, drive base to muzzle tip.
 *
 * The two disagree because the export was drawn 107 m long against a design
 * length of 100, so intake and the runtime have both been squeezing this hull
 * by 0.935 since it landed. The numbers below are the approved model's own,
 * and the root carries that one squeeze, which makes the file metre-true
 * (kit.mjs) and leaves the shipped maps exactly where they were.
 */
const L = 100;
const DRAWN = 107;

/** The blade every rung hull is cut to: a four-facet section pressed to 0.55 tall by 1.5 wide. */
const BLADE = [0.55, 1.5];

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const seam = hadron.ink.crystalSeam();
const node = hadron.ink.resonanceNode();
const table = hadron.ink.satinTable();

/** The top of the pressed spar's back at a body radius: where its flat lay, and the crown lies now. */
const TOP = BLADE[0] * Math.SQRT1_2;
/** The body's radius over the stern, from its first two stations. */
const tailR = (x) => 0.2 + ((2.2 - 0.2) * (x + 50)) / 8;
/**
 * The drive seam, where #907 laid it on the plate: at x -46, its underside
 * on the plate's top and pitched with the fall toward the stern.
 */
const SEAM = { size: [2, 0.4, 0.8], pitch: Math.atan((TOP * (2.2 - 0.2)) / 8) };
SEAM.x = -46 - (SEAM.size[1] / 2) * Math.sin(SEAM.pitch);
SEAM.y = TOP * tailR(-46) + (SEAM.size[1] / 2) * Math.cos(SEAM.pitch);
/** The old spine's top at a station: the rail lay in it to x 23, and the channel is brought up to it. */
const RIDGE = (r) => 2.0 + r * 0.7 * Math.SQRT1_2;

const root = new THREE.Group();
root.name = 'hadron_reciter';
root.scale.setScalar(L / DRAWN);

// The body: 80 m of spar carrying 26 m of lance, on the Clarion's stations —
// this hull is longer, not fatter — ground to a section of its own (the
// header).
const back = hadron.bladeBody(root, alloy, {
  profile: [
    [-50, 0.2],
    [-42, 2.2],
    [-28, 4.4],
    [-10, 5.4],
    [8, 4.8],
    [24, 3.2],
    [30, 2.2],
  ],
  facets: 4,
  flat: BLADE,
  ground: { rake: 0, shoulder: 0.86, slope: [42.1, 14] },
});
// The spine's channel, brought up to the old spine's top where the rail
// lies in it, and four stones that shorten toward the needle (the header).
hadron.spine(
  root,
  { ridge: shadow, crystal, table },
  {
    on: back,
    profile: [
      [-44, 0.2],
      [-30, 1.4],
      [10, 1.4],
      [15, 1.4, RIDGE(1.4)],
      [20, 1.4, RIDGE(1.4)],
      [29.95, 0.6, RIDGE(0.6)],
    ],
    flat: [0.7, 1],
    inlay: {
      profile: [
        [-26, 0.6],
        [8, 0.6],
      ],
    },
    stones: [10, 8, 6, 4],
    stone: { aspect: 0.25, nose: 0.24 },
  }
);
// The lance, and the hull's whole argument: a needle in section, not a
// barrel, running from the waist to 7 m past the bow.
hadron.lance(
  root,
  { alloy, crystal, seam, node },
  {
    needle: {
      profile: [
        [24, 2.0],
        [40, 1.4],
        [50, 0.2],
      ],
      y: 1.2,
      flat: [0.8, 1],
    },
    rail: { x: 30, y: 2.4, length: 30, section: [0.35, 0.9] },
    crystal: {
      profile: [
        [26, 2.4],
        [32, 2.8],
        [38, 2.2],
      ],
      y: 1.6,
      flat: [0.8, 1],
    },
    seams: { x: 30, y: 1.9, z: 1.8, length: 22, section: [0.3, 0.4] },
    muzzle: { x: 50.5, y: 1.2, r: 0.8, length: 3 },
  }
);
// Beam is wing, further aft than the Clarion's and narrower, ground thin, the
// crystal edge a stone along the tip and one navigation lamp on a seat inboard
// of it (the header). `t` is the plate's: the seat's top is half of it over `y`.
const wing = hadron.wings(
  root,
  { alloy, crystal, seam },
  {
    ground: { rise: 0.065 },
    on: back,
    // The cover alone stopped the root at z 2.38, 3 mm under the skin, and its pale edge came
    // through the back for 3 m a side. From 2.15 it is carried to z 2.01, 0.10 m under.
    root: 2.15,
    outline: [
      [-28, 3],
      [-10, 3],
      [-34, 15],
      [-44, 13],
    ],
    t: 0.9,
    y: 0.65,
    edge: {
      outline: [
        [-44, 13],
        [-34, 15],
        [-33.5, 14],
        [-43, 12],
      ],
      t: 1.4,
      y: 0.8,
    },
    lamp: { size: [3, 0.3, 0.6], x: -37, y: 1.15, z: 12.5, seat: { mat: shadow } },
  }
);
hadron.finAndKeel(root, alloy, {
  on: back,
  cut: { rake: 0.3, tip: 0.35, keel: { rake: 0.3, tip: 0.6 } },
  fin: { x: -36, y: 4.95, length: 12, height: 5.5 },
  keel: { x: -18, y: -4.5, length: 24, height: 3 },
  t: 0.8,
});

// The crystal point astern and the one seam abaft it, where #907 laid it on
// the plate (`SEAM`, the header); everything else lit on this hull is
// forward of the waist, which is where the 90 is.
hadron.drive(
  root,
  { shadow, crystal, node },
  {
    x: -52,
    r: 2.2,
    facets: 4,
    taper: 0,
    length: 6,
    mat: crystal,
    ring: false,
    mark: { name: 'drive_seam', mat: seam, ...SEAM },
  }
);

// The seat under the drive seam, level with its underside: the crown
// stands where the plate's top stood (the header).
hadron.lampSeat(root, 'drive_seat', shadow, { on: back, lamp: SEAM });

// Seams along the wings (PANELS, the header): two a wing, chordwise, from
// short of the trailing edge to short of the leading edge, in the file's
// units like everything above.
hadron.wingSeams(root, shadow, {
  name: 'wing_seam',
  on: wing,
  w: 0.5,
  pairs: [
    ['0', [-33.4, 7], [-19.0, 7]],
    ['1', [-39.0, 10.5], [-26.0, 10.5]],
  ],
});

await exportGlb(root, 'reciter-hadron.glb');
