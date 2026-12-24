/**
 * The Herald — the Order's scout, 65 m (docs/units.md, "Herald (Foundry)").
 *
 * "The scout that scouts by leaving, 65 m — the cone with its mouth open
 * (SIG 14 idle; 45 cruise ahead, 15.8 on the beam, 4.5 astern; no weapon;
 * HYD 55; 100 m/s). A short blade hull, bilaterally symmetric, forked at the
 * bow into two crystal-edged tines with an emitter crystal standing in the
 * throat between them — the fork is the horn and the slot is the cone's
 * mouth. Each tine is ground from a ridge to its three edges, and the outer
 * edge is the crystal's. The hull has a ridge down its back, two facets a
 * side from a knife chine, whose joins sweep forward as they run out, as the
 * tines do, and two long pointed crystal stones set along the ridge in
 * shadow indigo, a pair as the tines are. It is widest just abaft the fork
 * and drawn aft to a flat transom in the hull's own section with the drive
 * prism in the spine; a raked fin above and a keel blade below: no guard
 * wings, no canards, nothing astern to hear. Nearly black at rest but for
 * the crystal in the throat and the one mark astern; under way, sustained
 * glow along the tines' inner edges, thrown forward out of the fork, and
 * dark astern but for that mark — the quarter it is loud in is the quarter
 * it faces, and the quarter it shows you is the one it runs in."
 * (docs/asset-prompts-3d.md, Block 3, the scouts, as #784 amended it and
 * #2273 cut it)
 *
 * Built, not ported (#784, off #540 Phase 4): drawn from the module's
 * vocabulary with no approved binary behind it, so every number here is a
 * decision, and this header says which ones the block did not make.
 * Metre-true at 65 with no root scale: the tines' tips are the bow at x 32.5
 * and the drive's base the stern at −32.5. Built in a state (models-plan.md
 * §3.5): the mouth open, which is the only state the fork has.
 *
 * CUT (#2273). The Herald wears the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md; "The cut", factions/hadron.mjs) on the plan and
 * the lamps it had. The emitter, the drive and the mark are as they were.
 * Measured on the file:
 *
 * - `blade_hull` is a ridge on the spar's eight stations: at x 6 the crown is
 *   2.19 m over the chine and the keel line 1.63 m under. The plan from above
 *   is the spar's to the pixel. Its joins sweep forward as they run out
 *   (`rake` −0.4), where the Clarion's sweep aft: every line on this back
 *   opens toward the bow, as the fork does. The shoulder turns 26.8° to 32.7°
 *   and the crown 26.7° to 30.0°. A sweep aft of 0.4 left creases of 15° to
 *   26.4° by the throat, and one of 0.5 either way is refused.
 * - Each tine is a hipped roof on four corners (`forkedBow` with `ground`):
 *   tip, shoulder, heel, and a foot at (−3, 1.29) where the inner edge,
 *   carried aft, comes to the heel's station inside the body. A face rises
 *   14.7° from each of the three edges. They meet 0.95 m up at (8.6, 6.2).
 *   The ridge from there to the tip turns 29.0°, the one aft to the root
 *   28.8°, and the hip to the shoulder 9.7°. The underside is the same roof
 *   0.43 m deep. The edges lie at y 0, the chine's level, where the plate lay
 *   from 0 to 0.8: at 0.4 the heel and the throat hung 0.3 m over the flank.
 * - The crystal strip and the unlit seam are sheaths over the grind
 *   (`cutSheath`), 5 cm off the tine inboard and ending in its knife edge,
 *   on the plans they had; the alloy under each stops 5 cm short of that
 *   edge. The crystal runs to the tip and is the bow. 16.6 m² of seam shows
 *   from above, as before. From the side the crystal edge is a line where it
 *   was a band 1.2 m tall.
 * - Two stones, each 10 m by 1.8 m, stand at x −18.4 to 3.9 between the fin
 *   and the throat: a pair, as the tines are, and long, as they are. The run
 *   starts at x −19.5, clear of the fin's foot, where the inlay ran from −22.
 *   Their points are 1.7 m (`nose` 0.17), so their spokes turn 32.6° to 33.0°.
 * - The cut's metres are taken at 65 m of 90 (`hadron.cutScaled`): a setting
 *   0.29 m round its stone and the channel 0.14 m over the crown. At CUT's
 *   own 0.4 m the two settings would be 2.6 m wide on a back of 7.8.
 * - The transom is the body's end section as a frame (`transom` with `on`),
 *   crown at y 1.31 and keel line at −0.94, 5.1 m across as the box was. The
 *   box's corners stood 1 m over the chine of a ridged section.
 * - The fin's leading edge is raked and its trailing edge nearly upright
 *   (`rake` 0.2, `tip` 0.3): its tip ends at x −26.7, 0.3 m ahead of the
 *   stern mark, so it hides none of the mark from above. The keel stands on
 *   x −13 to 1 and ends at y −3.8 on x −13.8 to −6.8.
 * - Under the stern mark the spine is a level seat at y 1.75, 0.3 m over the
 *   crown, and the mark beds 5 cm in it. No lamp moved.
 * - 18 parts, 620 triangles, seven finishes (`satin_table` is new). From
 *   near the hull shows 86 % of what the plates showed, from low 77 % and
 *   from abeam 75 %. The two lamps show 4.9 m² from abeam where they showed 4.2.
 *
 * The body is the rung's blade's plan — a four-facet spar's, the Clarion's
 * section of 0.55 by 1.5 — 46 m long from the transom to the throat floor,
 * 8.9 m in beam and 3.8 m tall at its fullest station, x 6, which is 6.5 m
 * abaft the throat: "widest just abaft the fork". Its beam-to-length is
 * 0.137, between the Clarion's and the Antiphon's. It keeps 4.9 m
 * of beam to the stern and ends square (`transom`), where every other Order
 * hull draws to a point buried in its drive: "a flat transom", and the one
 * that says so is the block. The drive prism sits in the transom's upper
 * half, a four-facet crystal point 8 m long lifted 0.6 m off the axis so the
 * spine's after end lies inside its base — "the drive prism in the spine",
 * the Antiphon's idiom — with no ring.
 *
 * The fork (`forkedBow`) is the whole of the hull's argument, and it is the
 * thing the module could not draw until now. Two tines, each ground (CUT,
 * above): rooted along the body's flank from x −3 to the throat at
 * 12.5, the shoulder at x 8 and z ±10 — the hull's beam, 20 m on 65, and
 * the beam is blade as it is on every Order hull; with no wing, the blade
 * is the tine — and each drawn forward to a point at x 32.5, z ±5.2, so
 * the tips are 10.4 m apart. The slot between them is the mouth: 6 m wide
 * at the throat and 10.4 m at the lips, flaring forward as a horn does, and
 * 20 m deep. Abaft the shoulder each tine ends in a barb, the trailing edge
 * running 11 m back into the flank at x −3, and no further: a first cut
 * took it to x −8, and the plate that left aft of the shoulder read from
 * above as a swept guard wing, which the block refuses by name. A tine's
 * mass is ahead of its root. Along each outer edge a crystal strip, the
 * Clarion's wing edge on a blade that points forward; along each inner edge
 * a seam in the lamp family's unlit finish (`ink.satinSeam`, new for
 * this hull), because the block lights the inner edges under way and a
 * lamp dark at rest is a lamp this pipeline never shows (§3.2, rule 2). The
 * emitter crystal stands in the throat on the axis, a crystal point 6.5 m
 * long from its base seated in the body's nose at x 13 to its tip at 19.5,
 * and it is the resting light: a lamp, whole, as the Cantus's apex is, not
 * the gun hulls' clad crystal with a lit core (`bowArray`), which the
 * Antiphon's review settled is an idiom for a hull whose block names an
 * array. This block names one crystal and "no weapon".
 *
 * WHAT THE BLOCK, AS FIRST WRITTEN, DID NOT SAY — decided here, and the
 * first written into it in #784:
 *
 * - **The stern mark is a resting lamp.** The block put "dark astern but
 *   for one mark" in its under-way clause only, so read strictly the
 *   resting state was the crystal alone. The band table's floor row is
 *   "navigation marks only", which licenses a mark at every band (the
 *   Antiphon's and the Drifter's headers, #775 on the Responsory's), and a
 *   plan §4 names "the throat crystal and one stern mark" as the resting
 *   lamps. The block now says so in both clauses.
 * - **A spine with an unlit inlay, a dorsal fin and a keel.** The block
 *   names none of them; the Clarion's and Antiphon's blocks name none of
 *   theirs either, and every Order hull but the Light Scout carries the
 *   three. They are what makes a bare spar read as the family from the
 *   conn view, and none is a lamp. The fin stands astern, which "nothing
 *   astern to hear" does not forbid — a fin is not heard. It is 6 m long
 *   from x −26 to −20, and the stern mark sits on the spine's crown at
 *   x −28..−27, a metre ahead of its leading edge: a first cut ran the fin
 *   from −28 through the mark, and review found the mark on the shipped
 *   emissive as two one-pixel dashes either side of the fin's root — one
 *   light named, none on the chart (§3.2, rule 1). The Clarion keeps 2 m
 *   between its fin and its mark; this keeps 1 at the foot, and the mark
 *   stands 0.35 m proud of its seat with the drive prism's ridge 0.4 m under
 *   it.
 * - **The slot flares.** "The slot is the cone's mouth" says what it is and
 *   not its shape; a mouth widens toward its lips, so the inner edges
 *   diverge forward from ±3 at the throat to ±5.2 at the tips while the
 *   outer edges converge, and each tine draws to a point.
 * - **What the track shows.** `outlines.mjs` cuts the widest thing at every
 *   station, so a slot between two tines is not a shape it can write: the
 *   generated outline is the hand-drawn one without its notch — a lip
 *   ±0.082 of the length across at the bow, the shoulders at ±0.151 at
 *   x 0.138, a knee at x −0.05 where the barbs meet the flank, and the
 *   body's taper to ±0.039 at the transom, against the hand-drawn ±0.12,
 *   ±0.2 and ±0.06 with its notch to x 0.16. The fork is the model's and
 *   the conn view's; the track is a clipped dart, and it reads bow-forward
 *   because the lip is twice the transom.
 *
 * Resting light, all of it on the axis, and the kit's audit clean: the
 * emitter crystal, 5.0 m² facing up, and the stern mark on the spine's
 * crown, 1.0 m², one patch with nothing over it and the fin clear of it —
 * nothing on the flanks, nothing on the tines. 6.0 m² on 595 m² of plan
 * (the bake's 9,521 mask px at 4 px/m). On the shipped emissive at that
 * density the mark is one 4 by 4 pixel patch either side of the keel and
 * the crystal one of 25 by 6. The bake at E(6.3) = 0.71 — the compass
 * average of the idle 14, as every Order row bakes (models-plan.md §3.3) —
 * reads raw E 9.62 and dims by ×0.073 onto 0.71, four and a half times
 * above the ×1/64 floor the quiet end has to stay clear of and nowhere
 * near the ×64 ceiling. 15 parts, 272 triangles, bounds x ±32.5,
 * y −3.8..4.9, z ±10: 256 until #2255 stepped each tine in under its two
 * strips (`rebate`), and stood the transom 5 cm inside the drive's own face.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). Until then the blade was shadow indigo under an
 * alloy ridge: `blade_hull` and the `transom` that closes it are pale
 * alloy and `blade_spine` shadow indigo, the swap the owner picked on the
 * Clarion. No part moved and no lamp changed; `diff.mjs herald-hadron`
 * lists those three finishes and nothing else.
 */
import { THREE, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 65;
const BOW = L / 2;
const STERN = -L / 2;

/** The blade every rung hull is cut to: a four-facet section pressed to 0.55 tall by 1.5 wide. */
const BLADE = [0.55, 1.5];

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const seam = hadron.ink.crystalSeam();
const unlit = hadron.ink.satinSeam();
const node = hadron.ink.resonanceNode();
const table = hadron.ink.satinTable();

/** The cut's metres at this hull's size (`hadron.cutScaled`). */
const RULE = hadron.cutScaled(L);

/** The stern mark, where it was. The spine is brought up under it. */
const MARK = { size: [1.0, 0.4, 0.8], x: -27.5, y: 1.9 };

const root = new THREE.Group();
root.name = 'hadron_herald';

// The body: 46 m of spar from the transom at x −32 to the throat floor at
// 14, fullest at x 6 just abaft the throat, keeping its section to the stern
// where the transom closes it and drawn in fast ahead of the throat so the
// nose sits under the emitter's base.
const back = hadron.bladeBody(root, alloy, {
  profile: [
    [-32.0, 2.3],
    [-26, 2.8],
    [-14, 3.5],
    [-2, 4.1],
    [6, 4.2],
    [10, 3.6],
    [12.5, 2.8],
    [14, 0.6],
  ],
  facets: 4,
  flat: BLADE,
  ground: { rake: -0.4 },
});
// The flat transom: the body's own section at the last station, a hand's
// breadth over (the header). Its face stands 5 cm inside the stern, which is
// the drive's base: two finishes in one plane flicker (#2251).
hadron.transom(root, alloy, { on: back, x: STERN + 0.05, t: 0.75, halfBeam: 2.55 });

// The spine's channel, from inside the drive's base forward to where the
// crown falls away at the throat, with a seat under the stern mark, and two
// long stones between the fin and the throat (the header).
hadron.spine(
  root,
  { ridge: shadow, crystal, table },
  {
    on: back,
    profile: [
      [-31, 0.3],
      [MARK.x - MARK.size[0] / 2, 0.85, MARK.y - MARK.size[1] / 2 + 0.05],
      [MARK.x + MARK.size[0] / 2, 0.95, MARK.y - MARK.size[1] / 2 + 0.05],
      [-26, 1.2],
      [9, 0.3],
    ],
    flat: [0.7, 1],
    inlay: {
      profile: [
        [-19.5, 0.3],
        [5, 0.3],
      ],
    },
    stones: [10, 10],
    cut: RULE.spine,
    stone: { ...RULE.stone, aspect: 0.18, nose: 0.17 },
  }
);

// The fork, and the hull's whole argument (the header): two tines rooted
// along the flank and ground, the crystal edge outboard, the unlit seam
// inboard, and the emitter crystal standing in the throat with its base in
// the nose. `inner`, `t` and the strips' `t` are the plate's old numbers,
// which a ground tine does not read; `y` is the emitter's alone.
hadron.forkedBow(
  root,
  { alloy, crystal, unlit, node },
  {
    ground: true,
    lead: RULE.lead,
    tip: [BOW, 5.2],
    shoulder: [8, 10],
    heel: [-3, 4.2],
    throat: [12.5, 3.0],
    inner: 1.0,
    t: 0.8,
    y: 0.4,
    edge: { width: 0.6, t: 1.2, short: 2.5 },
    seam: { width: 0.5, t: 1.1, short: 3.5 },
    emitter: { x: 16.25, r: 0.8, length: 6.5 },
  }
);

// The fin's foot starts at x −26, a metre abaft the stern mark's forward
// face: a first cut ran it from −28 and buried the mark inside it. Its tip
// ends at −26.7, still clear of the mark (the header).
hadron.finAndKeel(root, alloy, {
  on: back,
  cut: { sink: RULE.sink, rake: 0.2, tip: 0.3, keel: { rake: 0.3, tip: 0.5 } },
  fin: { x: -23, y: 3.2, length: 6, height: 3.4 },
  keel: { x: -6, y: -2.6, length: 14, height: 2.4 },
  t: 0.6,
});

// The drive: a crystal point in the spine's line, its base in the transom's
// upper half at the stern; no ring, and the one mark astern on the spine's
// crown at x −27.5 — the seat is at y 1.75 there and the prism's ridge
// 0.4 m under it — the only light on the hull that is not in the throat.
hadron.drive(
  root,
  { shadow, crystal, node },
  {
    x: STERN + 4,
    y: 0.6,
    r: 2.0,
    facets: 4,
    taper: 0,
    length: 8,
    mat: crystal,
    ring: false,
    mark: { mat: seam, ...MARK },
  }
);

await exportGlb(root, 'herald-hadron.glb');
