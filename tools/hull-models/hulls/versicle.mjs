/**
 * The Versicle — the Order's craft, 22 m (docs/units.md, "The craft"), the
 * one the Offertory's deck builds and launches.
 *
 * "UNIT — Versicle (pair with Hadron Knights): the craft, 22 m — the
 * Offertory's, and the hardest craft in the roster: built by a deck,
 * ordered by nobody, crewed by nobody, and launched only at what its
 * carrier faces" (docs/asset-prompts-3d.md, Block 3, the carriers — the
 * block is written from this script, #840). Figures: SIG 20 idle, 50 cruise as cone
 * figures; 45 on the energy class at 500 m every 2.6 s; 150 hull; 80 m/s;
 * PR 2; no price, no yard, no crew.
 *
 * Built, not ported (#840): no approved binary behind it, so every number
 * here is a decision. Metre-true at 22 with no root scale: the emitter's
 * point is the bow at x 11 and the drive prism's base the stern at −11
 * (`metreTrue` asserts it), and its plan is `hadron.VERSICLE_PLAN` — the
 * Offertory's cradles are cut to that outline, so the build asserts its own
 * bounds against it and fails rather than outgrow its cradle.
 *
 * CUT (#2273). The Versicle wears the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md; "The cut", factions/hadron.mjs) on the plan, the
 * lamp and the instruments it had. The point and the drive are as they were.
 * Measured on the file:
 *
 * - The cut's metres are the Clarion's at this craft's share of 90 m, and
 *   none under 5 cm (`hadron.cutScaled`): a setting stands 0.10 m out round
 *   its stone where a line hull's stands 0.4, and the channel 5 cm over the
 *   crown. Unscaled, a setting would be wider than the stone in it.
 * - `blade_hull` is a ridge on the spar's eight stations: the crown 0.98 m
 *   over the chine at x −1.5 and the keel line 0.70 m under. The plan from
 *   above is the spar's to the pixel. Its joins lie square to the keel
 *   (`rake` 0), as the Lance's do: the guard's 45° is the one angle. The
 *   shoulder turns 28.7° to 29.0° and the crown 29.7° to 30.0°.
 * - Three stones, 1.8, 2.6 and 3.4 m long and 0.40, 0.57 and 0.75 m wide,
 *   stand at x −5.9 to 2.4, from abaft the guard to ahead of it. Each is
 *   longer than the one astern, so the row widens toward the point: a craft
 *   is thrown one way, where the Lance's four are equal and the Clarion's
 *   swell amidships. The run starts at x −6, clear of the fin's foot, where
 *   the fuller ran from −7. Their points are a fifth of their length
 *   (`nose` 0.21), so their spokes turn 27.6° to 29.8° and take the pale
 *   line.
 * - Each guard blade is ground: its ridge stands 0.22 m over its plane at
 *   the root, which the hull covers where it is. The strip along its leading
 *   edge is a sheath over the grind (`cutSheath`), 5 cm off the wing at its
 *   inner line and ending in the wing's own knife edge; the alloy under it
 *   stops 5 cm short of that edge. 2.6 m² of unlit seam shows from above
 *   where 2.5 did.
 * - The fin and the keel are raked blades, blunter than the Lance's barbs: a
 *   tip chord under half a metre is narrower than the two pale lines that
 *   run its edges. The fin stands on x −8.6 to −6.2 and ends at y 1.6 on
 *   x −9.0 to −7.9, a chord of 1.2 m. The keel stands on x −5 to 0 and ends
 *   at y −1.4 on x −5.3 to −1.8.
 * - 16 parts, 604 triangles, six finishes (`satin_table` is new). The
 *   emitter did not move and shows as much from every camera. From low the
 *   craft shows 76 % of what the plates and boxes showed, and from near and
 *   abeam 84 %.
 * - `cut.test.mjs` refuses the settings: it asks 0.2 m of setting beside a
 *   stone and 0.2 m of lit rim from the home camera, in metres a line hull
 *   set. This craft's widest stone is 0.75 m.
 *
 * A dagger, and the Lance's cone at 22 m: a point, a blade, a guard and a
 * grip, bow to stern, and the plan reads as all four.
 *
 * - **The blade** is the rung's four-facet spar's plan, pressed to 0.55 by
 *   1.5 as the Lance and the Herald are, 19.4 m from inside the drive at
 *   x −10.2 to its nose inside the emitter at 9.2: fullest at x −1.5 where
 *   the guard leaves it, 3.8 m in beam and 1.7 m tall, and drawn from there
 *   to the
 *   point along a straight flank, so ahead of the guard the plan is a
 *   blade's long triangle and not a fish's lens. On a hull of 90 m that
 *   beam-to-length of 0.17 would be a slab; on one of 22 it is the least a
 *   hull can be and still carry an emitter and a drive, and the beam is
 *   still guard.
 * - **The point** is the emitter crystal, one whole lamp in the node's
 *   violet — the Herald's throat crystal and the Lance's collar, not the gun
 *   hulls' clad crystal with a lit core (`bowArray`): at this scale a core
 *   standing proud of its crystal is a sliver under the light audit's floor,
 *   and a horn round it is a part the chart cannot see. A four-sided
 *   pyramid 2.1 m long on a base 0.9 m across, its base over the blade's
 *   nose. It is the craft's gun and its resting light.
 * - **The guard** is `wings` under the Lance's names at the Lance's angle:
 *   each blade rooted along the flank, its leading edge at exactly 45° to
 *   the keel from (−1.0, 1.5) to the tip at (−3.7, 4.2) — so the two open to
 *   the right angle the Lance's crossguard draws, the cone's own 90° — a
 *   bevel back to (−4.7, 3.9) and the trailing edge swept forward home to
 *   the flank at (−3.4, 1.3), so each is a bar drawn to a point and not a
 *   fin: a first cut with a 6 m root chord and the trailing edge swept aft
 *   made two diamonds on a lens, which from above was a fish. 8.4 m across,
 *   0.38 of the length, the widest thing on the craft. Along each leading
 *   edge a strip 0.4 m wide in the seam's unlit finish
 *   (`ink.satinSeam`, through `edge.mat`), because the block lights
 *   the guard's leading edges under way and a lamp dark at rest is a lamp
 *   this pipeline never shows (models-plan.md §3.2, rule 2).
 * - **The grip** is the same spar drawn in behind the guard to 2.5 m of
 *   beam, and the drive prism at its end is the pommel: a crystal point
 *   2.2 m long, its base the flat stern and a hand wider than the grip.
 *
 * WHAT THE BLOCK DOES NOT SAY — decided here:
 *
 * - **Nothing aboard that a crew would need.** No canopy (the Order's Light
 *   Scout has one), no hatch, no ports, no navigation marks, no stern mark:
 *   "a hull nobody crews" is drawn as what is missing. The craft has no
 *   depth drive either (§15, "The band"), which a plan cannot show and a
 *   keel blade does not deny.
 * - **A spine set with cold stones, a dorsal fin and a keel**, the three every
 *   Order hull but the Light Scout carries, at craft scale — the blade's
 *   ridge and its stones, the fin 1.1 m high over the grip, the keel 0.9 m
 *   under the guard, none of them a lamp. They are what makes a 22 m sliver
 *   read as the family from the conn view.
 * - **Dark astern with no mark.** The block's astern is 2 at rest and 5
 *   under way; the Antiphon, at 3.5, carries none, and a craft that is
 *   never ordered and never navigates has less use for one.
 *
 * Resting light: the emitter crystal alone, 0.88 m² facing up — nothing on
 * the flanks, nothing on the guard — and the kit's audit clean. The bake at
 * E(9) = 0.856 — the compass average of the idle 20 (models-plan.md §3.3) —
 * reads raw E 14.90 at the shipped 4 px/m and dims by ×0.057 onto it
 * (13.32 and ×0.065 at intake's 2 px/m): 3.6 times the ×1/64 floor, nearer
 * it than the Lance and the Herald, because a craft's plan is small and
 * any lamp a chart can see is a large share of it. 11 parts, 216
 * triangles, 200 until #2255 stepped each guard blade in under its edge
 * strip, bounds x ±11, y −1.4..1.6, z ±4.2. 22 m is 22 px on the chart
 * at 1 px/m and 88 at the shipped 4.
 *
 * PANELS (#919). The one Order model the panel pass leaves outside its
 * band, and `facets.mjs hadron` still names it: the median unlit part
 * from above is 1.3 m on a side over twelve since the cut, under the
 * hulls' floor of 2 (docs/asset-prompts-3d.md Block 2c). The count is
 * what settles it, as it stood before the cut. Two parts showed 4 m² or
 * more — the blade at 39 and the
 * spine at 7 — and seven showed less: the two guard blades, the two edge
 * strips, the inlay, the drive and the fin, 0.6–2.6 m² each, every one a
 * part the family's hulls carry at craft scale. A median at the floor
 * needs more parts at 4 m² or over than under it — six new ones at 4 m²,
 * or five at 5.4 with the median landing on one — and the crown has no
 * room for them: outside the spine it is 0.6–1.4 m wide a side, 32 m² in
 * all, and only one mirrored pair of panels on it reaches 4 m² (x −5.5 to
 * −2, where the crown is fullest), before any seam is left between them.
 * Five or six would plate most of the crown and the craft would be its
 * panels; a fitting that stands past the crown's edge grows the plan the
 * Offertory's cradles are cut to (`VERSICLE_PLAN`, the assertion at the
 * foot), which #919 rules out. So it takes none — a call taken in the
 * open, in the pull request's Options (#1053) — and the band is read as
 * what it is: the median of a hull whose fittings are a tenth of its
 * plan, on a craft whose every fitting is.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). Until then the blade was shadow indigo under an
 * alloy ridge: `blade_hull` is pale alloy and `blade_spine` shadow indigo,
 * the swap the owner picked on the Clarion, and the block's "a shadow
 * indigo ridge down its back" since the same change. No part moved and no
 * lamp changed; `diff.mjs versicle-hadron` lists those two finishes and
 * nothing else.
 */
import { THREE, exportGlb, metreTrue, bounds } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 22;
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

/** The cut's metres at this craft's size (`hadron.cutScaled`). */
const RULE = hadron.cutScaled(L);

const root = new THREE.Group();
root.name = 'hadron_versicle';

// The blade: a straight taper from the guard to the nose inside the
// emitter's base, fullest at x −1.5 where the guard leaves it, and the grip
// drawn in behind the guard to the drive's point at x −10.2.
const back = hadron.bladeBody(root, alloy, {
  profile: [
    [-10.2, 0.75],
    [-8.5, 1.0],
    [-5.5, 1.2],
    [-3.5, 1.75],
    [-1.5, 1.8],
    [3, 1.3],
    [7, 0.75],
    [9.2, 0.3],
  ],
  facets: 4,
  flat: BLADE,
  ground: { rake: 0 },
});

// The spine's channel, from over the drive forward to where the blade falls
// away toward the point, and three stones in it, each longer than the one
// astern (the header). They are crystal clad and cold, as the Clarion's are.
hadron.spine(
  root,
  { ridge: shadow, crystal, table },
  {
    on: back,
    profile: [
      [-9.5, 0.15],
      [-8.5, 0.5],
      [-2, 0.45],
      [3, 0.5],
      [6, 0.15],
    ],
    flat: [0.7, 1],
    inlay: {
      profile: [
        [-6, 0.24],
        [2.5, 0.24],
      ],
    },
    stones: [1.8, 2.6, 3.4],
    cut: RULE.spine,
    stone: { ...RULE.stone, aspect: 0.22, nose: 0.21 },
  }
);

// The guard: the Lance's crossguard at 22 m, ground, the leading edge at 45°
// to the keel and the strip along it a sheath in the seam's unlit finish (the
// header). `t` and the edge's `t` and `y` are the plate's old numbers, which a
// ground wing and a sheath do not read.
hadron.wings(
  root,
  { alloy, crystal },
  {
    ground: true,
    on: back,
    lead: RULE.lead,
    name: 'guard_blade',
    edgeName: 'guard_edge',
    outline: [
      [-3.4, 1.3],
      [-1.0, 1.5],
      [-3.7, 4.2],
      [-4.7, 3.9],
    ],
    t: 0.35,
    y: 0.05,
    edge: {
      mat: unlit,
      outline: [
        [-1.0, 1.5],
        [-3.7, 4.2],
        [-4.135, 4.069],
        [-1.55, 1.49],
      ],
      t: 0.5,
      y: 0.1,
    },
  }
);

// The point: the emitter crystal, a lamp whole, its base over the blade's
// nose and its point the bow at x 11.
hadron.point(root, 'emitter_crystal', node, { x: BOW - 1.05, y: 0.05, r: 0.45, length: 2.1 });

// The fin over the grip, the keel under the guard, both this craft's own cut
// (the header).
hadron.finAndKeel(root, alloy, {
  on: back,
  cut: { sink: RULE.sink, rake: 0.4, tip: 0.5, keel: { rake: 0.3, tip: 0.7 } },
  fin: { x: -7.4, y: 1.05, length: 2.4, height: 1.1 },
  keel: { x: -2.5, y: -0.95, length: 5, height: 0.9 },
  t: 0.25,
});

// The drive: a crystal point in the spine's line, its base the flat stern
// at x −11 and a hand wider than the grip — the pommel; no ring and no
// mark — dark astern.
hadron.drive(
  root,
  { shadow, crystal, node },
  {
    x: STERN + 1.1,
    y: 0.1,
    r: 1.1,
    facets: 4,
    taper: 0,
    length: 2.2,
    mat: crystal,
    ring: false,
    mark: null,
  }
);

// Metre-true as drawn: 22 from the drive's base to the emitter's point.
metreTrue(root, L, { drawn: L });

// The cradle is cut to VERSICLE_PLAN (factions/hadron.mjs): the craft may
// not be wider than the plan says, or longer, or it no longer fits its deck.
{
  const b = bounds(root);
  const plan = hadron.VERSICLE_PLAN;
  const halfBeam = Math.max(...plan.map(([, z]) => z));
  const [bow, stern] = [plan[0][0], plan[plan.length - 1][0]];
  const off = (a, e) => Math.abs(a - e) > 0.051;
  if (off(b.z[1], halfBeam) || off(-b.z[0], halfBeam) || off(b.x[1], bow) || off(b.x[0], stern))
    throw new Error(
      `versicle: built x ${b.x.join('..')} z ${b.z.join('..')}, but VERSICLE_PLAN is ` +
        `x ${stern}..${bow} z ±${halfBeam} — the Offertory's cradles are cut to the plan`
    );
}

await exportGlb(root, 'versicle-hadron.glb');
