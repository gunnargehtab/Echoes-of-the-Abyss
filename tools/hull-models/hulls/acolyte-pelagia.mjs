/**
 * The Acolyte, the Commune's — the ears that sit still, 58 m
 * (docs/units.md; the Acolyte block of docs/asset-prompts-3d.md Block 3,
 * read with the Commune's FACTION block and docs/factions.md "Silhouette
 * law"). A dormant variant since #1582: the kind is the Directorate's
 * alone and nothing loads this file (docs/models-plan.md §3.4). The law
 * counts its map all the same.
 *
 * The block is quoted below as it stood when this file was rebuilt. #2066
 * has since redrawn it, and the Directorate's model, to that navy's own
 * rule — hips paired across the keel, a fore pair planted ahead of the
 * head as the fork, the great ear and every other knee lit — and this
 * variant keeps the plan it was given; `93413ab84` has both as they
 * were.
 *
 * "… the ears that sit still, 58 m — the Listening made a hull that holds
 * a chokepoint rather than driving past it (SIG 10 idle, 20 cruise; no
 * weapon; HYD 60 under way, 85 stationary; …). A squat three-tergite
 * carapace, wider in its limbs than in its shell, with six hydrophone
 * limbs walked out and planted — three a side, stout and jointed, the
 * forward pair raked ahead and the aft pair astern — a short rostrum, a
 * telson, and a listening dome sunk low into the middle tergite. The
 * limbs are the array and the model shows them down, … which is the
 * posture it hears at 85 in; under way they fold flat under the shell.
 * Nearly black: a photophore on each limb's knee, in a pattern the stance
 * keeps from repeating on either side." — said the Commune's way: "In
 * plan, one smooth body, or buds with open stem between them, never a row
 * of segments; a few large fins or leaves trailing aft with open water
 * between them and the body; no bristled edge; symmetric as a fish is,
 * paired fins at one station with one of the pair the larger, and a
 * stem's leaves alternating a side at a time."
 *
 * The block is quoted with three ellipses: for its label, "UNIT — Acolyte
 * (pair with Directorate):"; for "PR 2, 3 under the Directorate's
 * baseline; 40 m/s; 90 nodules and 15 Biomass", which is a pressure
 * rating, a speed and a price; and for "planted in a hexapod's tripod
 * stance — fore and hind together a side, the middle limb a half-stride
 * the other way —", the Directorate's stance, which is that navy's way of
 * planting six limbs. The FACTION block is quoted in its plan sentence,
 * its last, whole. The law says what the Commune makes of the block's two
 * hard nouns (docs/factions.md "The Commune"): "Where a Block 3 kind asks
 * for segments, the Commune draws them as growth rings inside a smooth
 * outline, in value, not in the outline", and "No rank of three or more
 * small parts runs along a flank. … Where a shared kind's plan gives
 * limbs, as the Chorister's folded walking limbs, the Commune grows them
 * as one pair of fins." Six limbs, three a side, walked out of the shell
 * and standing off its outline, are that rank, read on the outline as
 * this navy's other rite hulls read it (hulls/thurible-pelagia.mjs, THE
 * RACK IN THE CONN VIEW). So the array is one pair of listening pads.
 * That reading is the law's (docs/factions.md, "No bristled edge"), and
 * THE CONN VIEW, below, measures this hull at its pitch.
 *
 * Accent: the starboard listening pad, `listening_pad_s` — its after end drawn out 6.0 m to a drip tip.
 *
 * Rebuilt to the silhouette law (#2028, off #2023). The hull #1439 built
 * was three lobes in a row with six jointed limbs planted from their
 * flanks, each its own way: the law's measure read its mirror at 0.71
 * under a band of 0.85, two shallow waists of 13 and 15 %, no accent, and
 * its nearest plan the Directorate's Acolyte, over the 0.85 at which two
 * kinds read as one. The block did not move; every number below is a
 * shape decision, and "WHAT THE BLOCK DID NOT SAY" lists them. Metre-true
 * at 58 m along +X, the hull axis at y = 0: the body's own points are the
 * bow at +29 and the stern at −29, 49.0 m across the pads' margins and
 * 9.30 m from the keel to the crest of the dome's ring. 13 parts, 4,010
 * triangles, four materials: `chitin_hull`, `growth_ridge`,
 * `algae_membrane`, and `bio_light` at the 0.3 main's knees burned at.
 * Built in its listening state, as docs/models-plan.md §3.5 says a stated
 * hull is: the pads out.
 *
 * Every figure here was read off the built file on 4 December 2026, after
 * the last change to its geometry: a part's box from its vertices in the
 * model's frame; a depth inside the skin by a ray along z from the vertex
 * to the body; a height over the back by a ray down onto the body; a
 * width in plan, and the open water between two parts, by rays down every
 * 2 cm across a station. What was not read off the built file is the 2D
 * study's figures (2D STUDY) and what this header says of main's model
 * and of this hull's first build.
 *
 * WHAT IT IS, from the bow:
 *
 * - **One body, a squat seed with a root**: a lathe through ten knots
 *   faired on a monotone cubic (`fairedProfile`), pressed to half its
 *   beam in height, 58 m from point to point and closed at both, 17.0 m
 *   across and 8.5 m deep where it is fullest at x = +6. The short
 *   rostrum is its own bow. Abaft x = −17 it is under a quarter of its
 *   beam: the telson is a root 12 m long, 3.0 m across at x = −19 and
 *   1.2 m at −25, drawn to the stern's point.
 * - **Two growth rings** round it at x = +15.5 and −6, which make its
 *   three tergites: ridges 1.2 and 1.4 m long, let inside the skin at the
 *   beam so the outline from above is the body's own. By a ray along z
 *   from each ring vertex within a metre of the axis's height to the
 *   body, none comes nearer the skin than 0.25 and 0.27 m; from above,
 *   the ring's outline stays 0.37 and 0.31 m inside the body's at the
 *   least. They are pressed less than the body, so they stand 0.60 and
 *   0.51 m over the back at the most and as much under the belly at their
 *   stations (`growthRings`). (This hull's first build let them 0.15 m
 *   inside the body's ideal section, which its facets' own sag took back:
 *   the review found a vertex 0.003 m proud at the beam.)
 * - **The listening dome**, sunk in the middle tergite (`sensoryDome`):
 *   a lobe of membrane 7.6 m long, 6.4 tall and 7.2 across, centred at
 *   x = +6 and 0.9 m to starboard of the keel line, its crown 0.85 m
 *   over the back under it, so that 5.2 by 5.2 m of it shows.
 *   `dome_ring`, a ridge round it 1.6 m abaft its centre, stands 0.41 m
 *   over the dome under its top vertex and is the hull's highest point.
 *   No lamp.
 * - **One pair of listening pads at one station**, x = +3 (`padPair`,
 *   `padLeaf`): each a round pad on a petiole, one plate of ridge. The
 *   petiole is 1.4 m across, rooted 0.4 m over the axis with its root
 *   corners 0.24 to 0.75 m inside the flank; it leaves the flank nearly
 *   square, turns aft, and reaches the pad's neck 7 m abaft its root and
 *   18 m off the keel. From the neck the pad runs 14.5 m straight aft,
 *   to x = −18.5: 13.0 m across at x = −11.75, its outboard margin
 *   24.5 m off the keel, round at its after end. The starboard pad's
 *   round end carries a drip tip, grown out of it to a point at
 *   x = −24.5: the pad is 4.1 m across at x = −18.4, where the port one
 *   is 1.3 m and about to end, 2.5 m at −20 and 1.4 m at −22. Each is
 *   dipped 0.06 rad, outboard margin down.
 * - **On each pad**: `_rib`, the petiole in the round, a tube of ridge
 *   0.8 m through from the root to 5.5 m down the pad's axis, where it
 *   ends under the drum; `_drum`, the hydrophone, a low dome of ridge 4.9
 *   by 4.7 m across, centred at x = −11.4 and 18.0 m off the keel, its
 *   crest 0.47 m over the pad's face; and `_bud`, the knee's photophore,
 *   below.
 *
 * LARGE PARTS (docs/factions.md: "At most four fins, leaves or fronds
 * are large, each at least 15 % of the length"): two, the pads, 22.2 and
 * 28.2 m along the keel from root to after end of 58. Each tapers to a
 * round or a point, has its after end 21.5 and 27.5 m aft of its root,
 * and leaves open water between itself and the body: at every station
 * from the neck aft the pad's inboard margin stands 6.8 m or more off
 * the body's edge by rays down: 6.8 m at x = −10 and 7.2 m at −12 on
 * both sides, and at −18, where the port pad has begun to round in and
 * the starboard has not, 13.1 m to starboard and 13.5 m to port.
 * Nothing else reaches the outline.
 *
 * THE PLAN, as `node tools/hull-models/plans.mjs acolyte-pelagia` read
 * the baked map on 4 December 2026: mirror 0.97; fill 0.33; no waist; no
 * forked reach; one part a side standing 4 m clear, 19.0 m to port and
 * 19.0 m to starboard; nearest plan the Commune's Cruiser, its nearest
 * kin, then the Chorister, the Thurible and the Abyssal Submersible. The
 * command reads the nearest plan live. The measure counts waists over the middle
 * 70 % of the length. Sliced by hand over all of it, rays down on the
 * body every 0.25 m, the beam only rises from the stern to x = +6 and
 * only falls from there to the bow: no station of 232 reverses by a
 * centimetre, and the root is a taper, not a stock behind a notch. The
 * nearest of another navy's was the Directorate's Chorister, then the
 * Knights' Harvester and Thurible, all well under the Cruiser; since
 * #2027 redrew the Chorister, the Knights' Harvester was the nearest,
 * then the Consortium's Thurible once #2029 redrew it, and since #2031
 * redrew the Knights' Thurible that hull is. What the measure asks
 * of the shape is in pelagia.mjs, over the builders: a stalk under 1.74 m
 * here (3 % of the length), and the petiole is that stalk.
 *
 * WHAT KEEPS IT OFF A TURTLE, in the outline's own terms. A shell with
 * paddles round it is the animal this plan could borrow, and #2028's
 * earlier rounds refused a hull for it. Five things here are not that
 * animal's. Two parts stand off the body, at one station, where a turtle
 * has four at two. Each joins the body through 1.4 m of petiole and
 * nowhere else, with 6.8 m of water or more between it and the body
 * along its whole inboard margin, where a flipper is rooted on the shell
 * by its full width. Each pad lies wholly abaft its own root, the neck
 * 7 m aft of it, and nothing but the body is forward of the body's
 * widest station: no head, no fore limb. The body does not end round:
 * its last 12 m, 0.21 of the length, is a root under a quarter of its
 * beam. And the plan is 49.0 m across on a body of 17.0, 0.35 of it,
 * where a turtle's shell is most of its span. What it is instead is a
 * rooted seed with two floating leaves on their petioles, and at the
 * floor (0.5 px/m) two rounds 6.5 px across standing off a body 8.5 px
 * wide: ears.
 *
 * 2D STUDY. The study's rasters are not kept in the repository: its
 * figures, here and wherever this header quotes them, are the author's
 * record and not a reading a command reproduces. The plan was drawn in 2D
 * and read against the live roster before a part was built. It predicted
 * mirror 0.962 and the bake reads 0.966. It predicted the Cruiser, then
 * the Abyssal Submersible, nearest, and the Knights' Thurible the nearest
 * of another navy's; the bake read the Directorate's Chorister there. The body, the
 * pads' size and the neck's station are the study's. The petiole is not:
 * the study drew it bowed from the root to a point 1.5 m inside the pad,
 * and it is built as a quarter turn that arrives at the neck running aft,
 * so that the petiole's line and the pad's axis are one curve. Nor is the
 * drip tip: the study tapered the round end into it, the first build did
 * the same, and the review measured 4.5 m² of the port pad outside the
 * starboard pad's mirror image. It is built growing out of the round end
 * (`stalkedPad` `drawn`), which took the mirror from 0.952 to 0.966.
 *
 * WHAT THE BLOCK DID NOT SAY, and the script decided:
 *
 * - **The six limbs are two pads** (the law, above). "wider in its limbs
 *   than in its shell" holds, 49.0 m on 17.0. "stout and jointed" is the
 *   petiole's rib and the bud on its knee.
 * - **A pad, not a blade.** The array is the hull's ears, and a round
 *   leaf on a petiole is the round thing a grown navy has
 *   (factions/pelagia.mjs `stalkedPad`). The pad is membrane, and its
 *   petiole and its drum are ridge, the navy's pale: until #2280, when
 *   ridge was a green a step off the shell, the pad was ridge and the
 *   drum membrane.
 * - **Starboard the larger, by a drip tip.** Both pads are one outline
 *   forward of their fullest station, and abaft it the starboard one's
 *   holds the port one's mirror image: 173.4 m² in plan against 161.5,
 *   rays down on a 5 cm grid. The port pad's mirror image lies outside
 *   the starboard pad by about 0.02 m² on that grid, in single cells on
 *   the petiole's and the margins' edges and none at the drawn tip, so
 *   the pair differs by the drip tip alone. The tip runs 6.0 m abaft the
 *   port one's round end, 3 px at the floor.
 * - **The tergites are rings, the rostrum the body's bow, the telson its
 *   root.**
 * - **The dome keeps main's size and its place off the keel line**, at
 *   the body's fullest station.
 * - **What went.** The three lobes as lobes, `rostrum` and `stem_tail`,
 *   and the six limbs' thirty-six parts, hips, femurs, knees, buds,
 *   tibias and feet.
 * - **What moved, declared.** Six lamps are two (THE LIGHT). The dome is
 *   at x = +6 where it was at −1.
 * - **What it cost, declared.** 13 parts where there were 46 and 3,916
 *   triangles where there were 1,842 (13 and 4,010 now). The baked map is
 *   232 by 196 px where it was 232 by 141, and the plan 923 m² where it
 *   was 707 m², counted on the baked albedo's alpha at 128 of 255 and
 *   over. The model is 9.30 m from keel to top where it was 10.84 m over
 *   its planted feet, and the mean of the rim wash term, 0.55 (1 − h)³
 *   (packages/frontend/src/game/bake.ts), is 0.041 where it was 0.024:
 *   the pads lie low, under the back's height. This variant carries no
 *   generated outline.
 *
 * THE VALUE. 0.31 of the plan is brighter than a linear luminance of 0.1
 * on the baked albedo since #2280, where it was 0.060 and main's 0.034.
 * The pads were ridge then, a dark green, so that a hull this quiet
 * stayed this dark. It is its lamps that say quiet: in the conn view bone
 * stands at 0.16, and a skin under its sheet averages 0.07 and stands at
 * 0.19 where a lip is at full light (rosterModels.ts `recolor`).
 * The two drums are 2.5 px across at the floor; a first cut drew them
 * 6.2 m across.
 *
 * THE LIGHT. SIG 10 is the glow table's first band, "Nearly black;
 * navigation marks only, barely visible", and the block's "a photophore
 * on each limb's knee, in a pattern the stance keeps from repeating on
 * either side": two buds of `bio_light`, one on each petiole's knee,
 * 0.94 by 1.01 m across, the top of each 0.31 m over the plate's face.
 * `listening_pad_s_bud` sits half way along its petiole, at x = +0.9
 * and 15.5 m off the keel; `listening_pad_p_bud` at 0.72 of its own, at
 * x = −0.9 and 17.2 m off. So neither answers the other across the
 * keel (`padPair` refuses the same share twice).
 *
 * Resting strengths against main's: `bio_light` burns at 0.3, the figure
 * main's six knee buds burned at, and the conn view keeps that as each
 * lamp's resting glow (rosterModels.ts `recolor`). There are two lamps
 * where there were six, since there are two knees. The audit reads
 * 0.8 m² facing up from two lit parts and names none hidden or floating.
 * The bake at E(10) = 0.92 reads a raw E of 0.51 and applies ×1.803,
 * where main's read 4.31 and ×0.216: the band is kept, the gain is over
 * 1 because E is per pixel of a plan a third larger with a third of the
 * lamps, and it is 35 times under the ×64 cap.
 *
 * THE CONN VIEW. The law reads the third rule's rank on the outline:
 * three or more small parts down one flank that stand on the hull's
 * outline or clear of it, from above or from the conn view at its home
 * pitch. The conn view is read at its home pitch only, 55° below the
 * horizontal (`HOME_PITCH_DEG`,
 * packages/frontend/src/game/PerspectiveView.ts). The camera pitches from
 * 10° to 88° on a map (`PITCH_MIN_DEG` and `PITCH_MAX_DEG` there), and
 * from −60°, looking up, in the free-water study (`STUDY_PITCH_MIN_DEG`),
 * which this file does not read. At 55° a knee bud stands outside its
 * silhouette, and under 55° more parts. It was read again on 5 December
 * 2026 on a raster: every part drawn orthographic at 0.02 m a pixel against the
 * silhouette of `pod_body` and the two pads with their ribs and drums,
 * the hull turned to twelve bearings 30° apart, at 55, 50, 45, 35 and 20°
 * of pitch. At bearing 0° the camera is on +Z, off the starboard beam; at
 * 90° it is astern, and at 180° on −Z. A part stands outside when a pixel
 * of it is off the silhouette. Six parts are neither the body nor a pad:
 * the two rings, the dome, its ring and the two knee buds.
 *
 * - **At 55°** one knee bud stands outside from six of the twelve
 *   bearings, 0° to 150°: `listening_pad_p_bud` from 0° to 60° and
 *   `listening_pad_s_bud` from 90° to 150°, by one to three pixels,
 *   0.02 to 0.05 m, and 0.06 m at the bud's farthest vertex. From the
 *   other six all six parts lie wholly inside. One part at a bearing is
 *   no rank by the law's reading.
 * - **At 50°** one knee bud stands outside from eight of the twelve, 0°
 *   to 210°, by 0.08 m at the most.
 * - **At 45°** a knee bud from eleven of the twelve, all but 270°, and
 *   `growth_ring_0` with it from three, 0°, 30° and 330°: up to two
 *   parts at one bearing, 0.12 m at the most.
 * - **At 35°** growth rings and knee buds, from every bearing: up to four
 *   parts, the farthest 0.28 m. From +Z they are both rings and the port
 *   bud, three small parts outside at once: read at 35°, they would be a
 *   rank, and the law reads 55°.
 * - **At 20°** the dome and its ring too: all six from −Z, the farthest
 *   0.50 m.
 *
 * CONTACTS (`node tools/hull-models/contacts.mjs acolyte-pelagia`): 19
 * pairs meet and every one is a mount: the body with each ring, the
 * dome, its ring, each pad and each rib; the dome with its ring; each
 * pad with its rib, its drum and its bud; each rib with the drum it
 * ends under and the bud on it. Nothing is sealed inside another part:
 * every part's vertices were tested by ray parity against the body, the
 * dome, the pads and the drums, and the largest share inside is the
 * dome ring's, 38 of 45 in the body and the dome with its crest out.
 *
 * THE SIDES. −z is port (kit.mjs `bothSides`, #642): `listening_pad_p`
 * and its rib, drum and bud are at −z.
 *
 * FACETS (#919). The Commune's rule, a chord of 1.5 m, asked in metres
 * through `pelagia.cut`: `node tools/hull-models/facets.mjs pelagia
 * --parts` lists every ring off the rule and every hull whose panel edge
 * is outside the band of 1.5 to 5 m, and names this hull in neither
 * list.
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as pelagia from '../factions/pelagia.mjs';

/** The design length (UNIT_STATS hullLengthM, silhouettes.ts); the file is drawn to it. */
const L = 58;
const BOW = L / 2;
const STERN = -L / 2;

/** How the knee buds burn (the header): the figure main's six burned at. */
const KNEE = 0.3;

const chitin = pelagia.ink.chitinHull();
const ridge = pelagia.ink.growthRidge();
const membrane = pelagia.ink.algaeMembrane();
const knee = pelagia.ink.bioLight(KNEE);

// The Commune's facet rule, a chord of 1.5 m, asked in metres (pelagia.mjs `cut`, #919).
const cut = pelagia.cut();

const root = new THREE.Group();
root.name = 'commune_acolyte';

/**
 * The body's knots, `[x, r]` stern first: a squat seed, fullest forward of
 * amidships, drawn down astern into a root that runs to the stern.
 */
const SQUASH = 0.5;
const PROFILE = pelagia.fairedProfile([
  [STERN, 0],
  [-25, 0.6],
  [-19, 1.5],
  [-12, 4.25],
  [-2, 7.9],
  [6, 8.5],
  [15, 7.48],
  [23, 4.08],
  [27, 1.7],
  [BOW, 0],
]);
const rAt = (x) => pelagia.radiusAt(PROFILE, x);
const FACETS = cut.lathe(PROFILE, { scale: [1, SQUASH, 1] });
/** The body's back at `(x, z)`, on its facets as cut. */
const backAt = (x, z = 0) => pelagia.latheBack(rAt(x), SQUASH, FACETS, z);

pelagia.podBody(root, chitin, { profile: PROFILE, squash: SQUASH, cut });

// "A squat three-tergite carapace", in value: two growth rings round the
// one body, let inside the skin at the beam so the outline from above is
// the body's own. The inset is off the body's ideal section, and its
// sixteen facets sag 0.14 m inside that at mid-chord here, so 0.15 m of
// inset is none (the header).
const RING = { tube: 0.45, inset: 0.4 };
pelagia.growthRings(root, ridge, {
  stations: [15.5, -6].map((x) => [x, rAt(x) - RING.tube - RING.inset]),
  squash: SQUASH * 1.22,
  tube: RING.tube,
  wobble: 0.05,
  ring: { rise: 0.45 },
  cut,
});

// "a listening dome sunk low into the middle tergite": a lobe of membrane
// in the back, off the keel line, with a growth ring round it and no lamp.
const DOME = { x: 6, z: 0.9, radii: [3.8, 3.2, 3.6], proud: 0.85 };
const domeRing = (() => {
  const [rx, , rz] = DOME.radii;
  const dx = -1.6;
  const crown = rz * Math.sqrt(1 - (dx / rx) ** 2) + 0.4;
  return { dx, crown, shoulder: crown - 0.6, halfWidth: 0.5 };
})();
pelagia.sensoryDome(
  root,
  { skin: membrane, ridge },
  {
    at: [DOME.x, backAt(DOME.x, DOME.z) + DOME.proud - DOME.radii[1], DOME.z],
    radii: DOME.radii,
    ring: domeRing,
    cut,
  }
);

// "six hydrophone limbs walked out and planted", grown as the law grows a
// shared kind's limbs: one pair of pads at one station, each on a petiole
// out from the flank and trailing aft, a pale drum in its middle and a
// photophore on the petiole's knee. Starboard's is drawn out to a drip tip.
const PAD = { x: 3, y: 0.4, in: 0.6 };
pelagia.padPair(
  root,
  { skin: membrane, ridge, drum: ridge, light: knee },
  {
    name: 'listening_pad',
    larger: 's',
    drawn: 6,
    root: [PAD.x, PAD.y, rAt(PAD.x) - PAD.in],
    neck: [-4, 18],
    length: 14.5,
    width: 13,
    full: 0.55,
    stalk: { width: 1.4, square: 0.9 },
    t: 0.5,
    bevel: 0.2,
    dip: 0.06,
    midrib: { r: 0.4, to: 0.38 },
    drum: { r: 2.6, squash: 0.22, at: 0.52, sink: 0.1 },
    bud: { r: 0.6, squash: 0.6, sink: 0.05 },
    budAt: { s: 0.5, p: 0.72 },
    cut,
  }
);

// Built in metres from the start; this guards the length and centres it.
metreTrue(root, L, { drawn: L });
await exportGlb(root, 'acolyte-pelagia.glb', { trim: pelagia.TRIM });
