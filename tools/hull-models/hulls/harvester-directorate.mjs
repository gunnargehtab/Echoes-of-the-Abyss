/**
 * The Harvester, the Directorate's — 75 m (docs/units.md; the Harvester
 * block of docs/asset-prompts-3d.md Block 3, read with the Directorate
 * FACTION block).
 *
 * "Industrial nodule-mining vessel (SIG 18 idle; mining follows the
 * throttle, up to 68 at Overdrive). Wide cargo body, external intake
 * dredge gear; dim at rest — running lights or marks along the hull, the
 * dredge gear dark or marked no brighter — floodlit when it mines, the
 * same lamps brighter, which reads as its loud state" (as #893 amended
 * it) — said the Directorate's way: "spiked, insectoid,
 * segmented crustacean forms — asymmetric, yet regimented". A cargo gut —
 * one wide orb of a belly, 44 units long and 23 across, banded three times
 * in violet; five plates of carapace laid over it, violet and chitin turn
 * about, each with a red rim along its lower edge; a dorsal dome with four
 * four-sided nubs alternating sides; seven skirt plates hung off the
 * flanks, four to port and three to starboard, each with a spike off its
 * outer edge; at the bow the mill — a housing, an eight-sided mouth and
 * six teeth in a ring — with a jointed claw either side of it, the port a
 * fifth larger than the starboard; three tail plates, the first with its
 * lip, and four paddles fanned about the stern; and the light — three seam
 * strips along the belly's bands, a strip down each flank (the port the
 * longer), a bar over the maw and a ring round it, and three domes at the
 * bow, the port flank and the tail — the running lights and marks of a
 * hull that idles at SIG 18, floodlit when it mines. Nothing on it mirrors.
 *
 * A port of the approved export
 * (docs/concept-art/models/harvester-directorate.glb at 3e15409), part for
 * part in its order, every number the export's own. Every part comes from
 * `factions/directorate.mjs` or is a kit box. Nothing here is a shape
 * decision; where the export is odd the script is odd with it: the `_p`
 * parts sit at the export's +x, which is the kit's -z once the file is
 * turned onto its length, and -z is port (#642), so the names are right;
 * the first tail plate's lip is 3 tall on a 3.8 plate — not the 0.8 the
 * Cruiser's follows, and the Corvette's did until #2026 — and is a box of its own here, and
 * the second and third tail plates carry none; the three light domes are
 * one buffer in the file and share one geometry here, the skirts, their
 * tips and the teeth are a buffer each, and the four paddles are a buffer
 * each in the file but share one geometry here.
 *
 * THE LIGHT the top-down maps could not see. The export lit three seam
 * strips along the belly's bands, *under* the carapace, where the maps see
 * nothing of them: the light audit named those three, and the approved
 * bake never saw them. They stay lit where the file has them (#890 review,
 * rulings 1 and 2): the approved model lights them at rest, and "floodlit
 * when it mines, the same lamps brighter" is the one-glow-factor reading
 * of the working band — the same lamps, scaled — not a later band that
 * clads them. No upward face of a band exists to carry
 * them: each band is a box across the cargo gut whose ends stand a little
 * proud of the gut's flank at its own station — 10.75 of half-width
 * against the gut's 10.18 at band a, 11.25 against 10.69 at b, 9.75
 * against 8.10 at c, the gut measured on its built ten-meridian orb where
 * it meets each band's plane (the ideal orb is 10.71, 11.31 and 8.87
 * there) — but under the carapace's overhang, whose plates reach 11.5 to
 * 13.15 either side of the keel over the bands, and the gut's crown is
 * under the carapace on every band's length. RESIDUAL AUDIT LINES:
 * `seam_strip_bow`, `seam_strip_mid`, `seam_strip_aft` show nothing from
 * above, under the carapace, and the export warns on each. #890 asked
 * whether a belly seam belongs to the resting set at all; #893 settled it
 * by naming the set — "running lights or marks along the hull, the
 * dredge gear dark or marked no brighter" — the seam strips and the flank
 * strips among the marks along the hull, the maw's bar and ring the marks
 * on the gear, the three domes the running lights. Nothing moved.
 *
 * THE BOW DOME (#907, from #894's resting measure). `dome_bow` hung 1.28 m
 * over the first carapace plate — the file's node at y 12.5 over a plate
 * whose upper face is at 10.3. It is seated on `carapace_0` from its own
 * station, half its radius in (`photophoreDomes` `on`, kit.mjs `seat`):
 * the same bud on the plate's upper face, 1.65 m lower, and `diff.mjs`
 * lists it and no other part. The flank and tail domes rested and stay.
 *
 * THE SCALE is the one hulls/light-scout-pelagia.mjs states for all six
 * shared kinds: drawn along Z, 80.81 units long tip to tip, hull axis at
 * y = 3.6 (the cargo gut's); built here metre-true at 75 m along +X,
 * centred on its length, the axis at y = 0. `DRAWN` is the length as
 * intake measures it — the parts' boxes — which the port claw's tip, laid
 * across the bow and yawed 0.15 with its node, overhangs at the bow, and
 * the paddles' boxes, each rolled and pitched with its node, overhang at
 * the stern: 81.0244 over the vertices' 80.81 since the facet pass (81.0323
 * before it; the port claw's five-sided tip reaches a hair less far than
 * the square did). Every number below is the export's, through kit.mjs
 * `drawn`.
 *
 * FACETS (#919). The Directorate's rule is one facet edge of 2 m on odd
 * counts, five to fifteen (docs/asset-prompts-3d.md Block 2c;
 * directorate.mjs `cut`), asked at this file's scale — 0.93 m a unit — for
 * each part as its node presses it, and the pass re-cut what was off it: the
 * cargo gut fifteen round at 19.8 m where the file had ten, on its seven
 * stacks as before; the mill's mouth and the maw ring seven-sided at
 * 2.4–2.55 m where they were eight; the four nubs, the seven skirt tips and
 * the two claw tips five-sided, the rule's floor, where the file cut them
 * four — parts the square section does not name (Block 2c); the three light
 * domes five round by three down at 0.74 m where they were eight by six. The
 * six mill teeth keep their square, the section the rule names on a `tooth`.
 * Twenty-two of the file's twenty-nine rings were off the rule and none is;
 * 1,304 triangles became 1,228. One part moved: `dome_flank_p`, the five-by-
 * three bud, stood 0.035 m off `carapace_1` where the file's eight-by-six
 * rested on it, so it is seated on that plate from its station as the bow
 * dome is (`on`), 0.38 m in; it shows 0.38 m² from above (1.00 before, 0.63
 * unseated), the bow dome 0.94 (1.50), the tail dome 0.69 (1.06), all over
 * the audit's quarter metre. `diff.mjs` lists it and the re-cut parts.
 */
import { THREE, box, part, drawn, metreTrue, exportGlb } from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 75;
const DRAWN = 81.0244;
const DATUM = 3.6;
// The navy's facet rule at this file's scale (FACETS, the header).
const cut = directorate.cut(L / DRAWN);

const violet = directorate.ink.bruiseViolet();
const red = directorate.ink.abyssalRed();
const chitin = directorate.ink.trenchChitin();
// `red_photophore` until #891: the token in `color` anchored the register
// (the module's `biolightCrimson`). The strength is the file's own.
const photophore = directorate.ink.biolightCrimson(2.4);

const root = new THREE.Group();
root.name = 'directorate_harvester';
const bar = (name, mat, size, t, e) => part(root, name, box(...size), mat, drawn(t, e));

// The cargo gut: one unit orb drawn 23 × 8.4 × 44 by its node and yawed
// 0.02 — the rule's counts on the orb as pressed since #919 (the file's ten
// meridians and seven stacks) — and three violet bands round it, each
// leaned its own way.
directorate.carapaceOrbs(
  root,
  { skin: chitin },
  {
    name: 'cargo_gut',
    cut,
    plates: [{ r: 1, ...drawn([0.2, 3.6, -4], [0, 0.02, 0], [11.5, 4.2, 22]) }],
  }
);
bar('gut_band_a', violet, [21.5, 1.1, 2.6], [0.2, 3.2, 4], [0, 0.02, 0]);
bar('gut_band_b', violet, [22.5, 1.1, 2.6], [0.2, 3.1, -8], [0, -0.015, 0]);
bar('gut_band_c', violet, [19.5, 1.1, 2.4], [0.2, 3.3, -18], [0, 0.02, 0]);

// The carapace over it: five plates from the bow, the third the widest,
// each yawed and rolled a few hundredths its own way, each with a red rim
// 96 % of its width and 1 tall seated 0.6 above its lower face, a tenth
// inside its forward face.
directorate.plateSegments(root, red, {
  name: 'carapace',
  first: 0,
  lip: { name: 'carapace_rim', ratio: [0.96], height: 1, thickness: 0.55, inset: 0.1, seat: 0.6 },
  segments: [
    { skin: violet, size: [20, 4.6, 10], ...drawn([-0.4, 8, 16], [0, 0.025, 0.02]) },
    { skin: chitin, size: [24, 5.2, 10.5], ...drawn([0.5, 8, 7], [0, -0.03, -0.025]) },
    { skin: violet, size: [25.5, 5.4, 10.5], ...drawn([-0.4, 8.5, -3], [0, 0.02, 0.03]) },
    { skin: chitin, size: [23.5, 5, 10.5], ...drawn([0.5, 8, -13], [0, -0.035, -0.02]) },
    { skin: violet, size: [19.5, 4.4, 9.5], ...drawn([-0.4, 8, -22.5], [0, 0.03, 0.025]) },
  ],
});

// The dorsal dome along the back, and four nubs off it, each its own
// height, leaned 0.35 aft and alternating sides — five-sided since #919,
// the rule's floor, where the file cut them four (a `nub` is no part the
// square section names; Block 2c).
bar('dorsal_dome', chitin, [10, 2.2, 26], [0.1, 11.3, -3], [0, 0.015, 0]);
const nub = (name, length, t, e) => ({
  name,
  radii: [0.02, 0.85],
  length,
  ...drawn(t, e),
});
directorate.spikes(root, red, {
  spikes: [
    nub('nub_0', 2.2, [1, 13.3, 12], [0.35, 0, 0.25]),
    nub('nub_1', 2.6, [-0.8, 13.5, 2], [0.35, 0, -0.25]),
    nub('nub_2', 2, [1.2, 13.2, -9], [0.35, 0, 0.25]),
    nub('nub_3', 2.4, [-0.6, 13.4, -19], [0.35, 0, -0.25]),
  ],
});

// "External intake dredge gear": seven skirt plates of one size hung off
// the flanks, four to port at a 10 pitch and three to starboard set 4
// forward of them, violet and chitin turn about, each leaned half a radian
// down and yawed 0.12, each with a spike 3.1 outboard of it leaned 1.15
// out and 0.2 aft — five-sided since #919, the rule's floor, where the
// file cut the tips four (Block 2c).
const skirt = (name, skin, sgn, x, z) => ({
  name,
  skin,
  ...drawn([sgn * x, 5.6, z], [0, sgn * 0.12, -sgn * 0.5]),
  tip: drawn([sgn * (x + 3.1), 3.6, z], [0.2, 0, -sgn * 1.15]),
});
directorate.skirtPlates(
  root,
  { tip: red },
  {
    cut,
    size: [6.5, 1.6, 5.5],
    tip: { radii: [0.02, 0.7], length: 3.2 },
    plates: [
      skirt('p0', violet, 1, 11.5, 12),
      skirt('p1', chitin, 1, 12.5, 2),
      skirt('p2', violet, 1, 11.5, -8),
      skirt('p3', chitin, 1, 12.5, -18),
      skirt('s0', violet, -1, 11.5, 8),
      skirt('s1', chitin, -1, 12.5, -2),
      skirt('s2', violet, -1, 11.5, -12),
    ],
  }
);

// The mill at the bow: the housing, the mouth stood on its face (seven-sided
// since #919, the rule's at 2.4 m; the file's eight), and six four-sided
// teeth in a ring 1.7 out from the mouth's axis, leaned 0.3 back — a
// `tooth` keeps its square, a section the rule names.
directorate.millMouth(
  root,
  { housing: violet, mouth: chitin, teeth: red },
  {
    cut,
    housing: { size: [9, 6.5, 5], ...drawn([0.2, 5.6, 23], [0, 0.02, 0]) },
    mouth: { r: 2.6, h: 2.2, ...drawn([0.2, 5.2, 25.6], [Math.PI / 2, 0, 0]) },
    teeth: {
      count: 6,
      r: 1.7,
      at: [0.2, 5.2, 26.2],
      tilt: Math.PI / 2 + 0.3,
      radii: [0.02, 0.55],
      length: 1.8,
      facets: 4,
    },
  }
);

// Two jointed claws either side of the mouth — a shoulder, an arm, a hand,
// two fingers, a tip (five-sided since #919, the rule's floor; the file's
// four, on a part the square section does not name) and a knuckle — drawn
// from one set of sizes, the port claw at 1.2 and the starboard at 0.95,
// the starboard set 1.2 further aft; each joint placed by its own node.
const claw = (prefix, scale, [shoulder, arm, hand, fingerUp, fingerLo, tip, knuckle]) =>
  directorate.jointedLimb(root, {
    prefix,
    scale,
    cut,
    joints: [
      { name: 'shoulder', skin: violet, size: [3.2, 4.2, 5], ...shoulder },
      { name: 'arm', skin: chitin, size: [2.6, 3, 9], ...arm },
      { name: 'hand', skin: violet, size: [3.6, 4.4, 8.5], ...hand },
      { name: 'finger_up', skin: chitin, size: [2.2, 1.9, 7], ...fingerUp },
      { name: 'finger_lo', skin: chitin, size: [2, 1.7, 6.4], ...fingerLo },
      { name: 'tip', skin: red, r: 0.9, length: 4.2, ...tip },
      { name: 'knuckle', skin: red, size: [0.7, 2.6, 0.7], ...knuckle },
    ],
  });
claw('claw_p', 1.2, [
  drawn([8.2, 6.2, 16], [0, 0, 0.2]),
  drawn([9.4, 5.2, 21], [-0.06, -0.25, 0]),
  drawn([6.8, 5.4, 27.5], [0, -0.5, 0.06]),
  drawn([3.4, 6.6, 32], [-0.12, -0.72, 0]),
  drawn([3.5, 4.2, 31.5], [0.1, -0.72, 0]),
  drawn([1.5, 5.3, 34.5], [Math.PI / 2 - 0.06, 0, 0.15]),
  drawn([8.9, 7.6, 24.5], [0, 0, 0.3]),
]);
claw('claw_s', 0.95, [
  drawn([-8.2, 6.2, 14.8], [0, 0, -0.2]),
  drawn([-9.4, 5.2, 19.8], [-0.06, 0.25, 0]),
  drawn([-6.8, 5.4, 26.3], [0, 0.5, -0.06]),
  drawn([-3.4, 6.6, 30.8], [-0.12, 0.72, 0]),
  drawn([-3.5, 4.2, 30.3], [0.1, 0.72, 0]),
  drawn([-1.5, 5.3, 33.3], [Math.PI / 2 - 0.06, 0, -0.15]),
  drawn([-8.9, 7.6, 23.3], [0, 0, -0.3]),
]);

// The tail: three plates narrowing astern, the first with a lip of its
// own and the other two pitched up; then four paddles of one size fanned
// about one point — chitin, violet, chitin, violet.
bar('tail_1', violet, [13, 3.8, 6], [-0.2, 5.2, -30], [0, -0.04, 0]);
bar('tail_1_edge', red, [11.7, 3, 0.4], [-0.2, 5.4, -27.1], [0, -0.04, 0]);
bar('tail_2', chitin, [9.5, 2.8, 5], [0.3, 4.6, -34.5], [0.18, 0.05, 0]);
bar('tail_3', violet, [6.5, 2, 4], [-0.2, 3.8, -38], [0.34, -0.05, 0]);
directorate.telsonFan(root, [chitin, violet], {
  name: 'paddle',
  size: [0.4, 2.6, 5],
  blades: [
    drawn([0, 3.2, -41], [0.5, 0.09, -0.7]),
    drawn([0, 3.2, -41], [0.5, 0.03, -0.25]),
    drawn([0, 3.2, -41], [0.5, -0.045, 0.2]),
    drawn([0, 3.2, -41], [0.5, -0.12, 0.6]),
  ],
});

// "Running lights or marks along the hull, the dredge gear ... marked no
// brighter", floodlit when it mines: a seam strip along each of the gut's
// three bands — under the carapace, residual audit lines (#890, the
// header) — a strip down each flank — 22 to port, 15 to starboard, neither
// where the other is — a bar over the maw and a ring round its mouth, the
// gear's marks, and three domes: bow, port flank, tail — the bow one on
// its plate (`on`, #907; the header).
bar('seam_strip_bow', photophore, [20.8, 0.45, 0.5], [0.2, 3.85, 4], [0, 0.02, 0]);
bar('seam_strip_mid', photophore, [21.8, 0.45, 0.5], [0.2, 3.75, -8], [0, -0.015, 0]);
bar('seam_strip_aft', photophore, [18.8, 0.45, 0.5], [0.2, 3.95, -18], [0, 0.02, 0]);
bar('flank_strip_p', photophore, [0.5, 0.5, 22], [12.6, 7.9, -2], [0, 0.03, 0]);
bar('flank_strip_s', photophore, [0.5, 0.5, 15], [-12.7, 7.6, -9], [0, -0.03, 0]);
bar('maw_bar', photophore, [8.2, 1.1, 0.6], [0.2, 8.6, 25.6], [0, 0.02, 0]);
directorate.drums(root, photophore, {
  cut,
  drums: [
    {
      name: 'maw_ring',
      radii: [2.75, 2.75],
      length: 0.7,
      ...drawn([0.2, 5.2, 26.5], [Math.PI / 2, 0, 0]),
    },
  ],
});
directorate.photophoreDomes(root, photophore, {
  cut,
  r: 0.8,
  domes: [
    ['dome_bow', { ...drawn([0.2, 12.5, 16]), on: 'carapace_0' }],
    // Seated since #919: the rule's five-by-three bud is narrower at the
    // plate's edge than the file's eight-by-six, and stood 0.035 m off
    // `carapace_1` where the file's rested on it (FACETS, the header).
    ['dome_flank_p', { ...drawn([13.2, 7.2, 8]), on: 'carapace_1' }],
    ['dome_tail', drawn([0.3, 6.4, -33.2])],
  ],
});

metreTrue(root, L, { drawn: DRAWN, datum: DATUM });
await exportGlb(root, 'harvester-directorate.glb');
