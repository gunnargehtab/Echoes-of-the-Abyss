/**
 * The Tocsin — the Order's siege hull, 105 m (docs/units.md, "Tocsin
 * (Slipway)").
 *
 * "The bell, 105 m — an energy gun with 1,400 m of reach that fires only
 * while stationary, and stationary it is the loudest thing in the water
 * short of a ping: outranged by nothing, caught by anything that reaches it
 * (SIG 22 idle; 55 cruise ahead, 19.3 on the beam, 5.5 astern; 88 firing
 * ahead, 30.8 on the beam, 8.8 astern; a 70-damage gun that does 200 to a
 * structure at 1,400 m; 340 hull; 55 m/s; 340 nodules and 40 Resonance
 * Crystal). A bell in plan, bilaterally symmetric, laid on its side with
 * the crown forward and the mouth astern. The barrel stands out of the
 * crown: a faceted emitter rail on the centreline, a third of the length,
 * ending in a crystal muzzle collar. Behind it the whole hull is the bell,
 * drawn in straight runs that meet at points — a faceted skirt of pale
 * alloy that runs slender from the crown's shoulders, opens at a knee into
 * the sound-bow, and opens wider again down a rim band to a lip astern that
 * is the widest beam on any Order hull, each run steeper than the one
 * before it. The lip is cut back in a shallow V between its two corners, so
 * the mouth stands open from above; a violet crystal spine runs down the
 * back from the breech to the V's point, and at the lip's two corners brace
 * blades swing out and down when the hull stops, and lock; in the mouth of
 * the bell, the drive prism, dark, because a hull that is firing is a hull
 * that is not moving, and seen from above between the lip's corners. No
 * guard wings, no crossguard, no canards — nothing of the Lance's chevron
 * or the Reciter's needle: the barrel is thin and the hull is wide, and
 * neither is anything without the other. The model is the hull braced and
 * firing, which is the only state it fires in; under way the blades fold
 * flat along the skirt and the prism is lit. Dim at rest but for the crystal
 * in the collar and the one mark astern; under way, sustained glow up the
 * rail and along the crown's ridge seams, thrown forward, faint on the beam
 * and dark astern but for that mark; firing, burning bright — the rail lit
 * from breech to muzzle, the crystal spine lit down the skirt, heat-shimmer
 * about the collar — with the mouth of the bell still dark, because the
 * quarter it is loud in is the quarter it fires into."
 * (docs/asset-prompts-3d.md, Block 3, the siege hulls, as #786 and #2068
 * amended it)
 *
 * Built, not ported (#786, off #540 Phase 4): drawn from the module's
 * vocabulary with no approved binary behind it, so every number here is a
 * decision, and this header says which ones the block did not make.
 * Metre-true at 105 with no root scale: the collar's lip is the bow at
 * x 52.5 and the skirt's lip the stern at −52.5 (`metreTrue` asserts it).
 * Built in a state (models-plan.md §3.5): braced and firing — the blades
 * swung out and locked, the prism dark — because that is the only state it
 * fires in and the track an enemy sees while it does.
 *
 * REDRAWN TO THE SILHOUETTE LAW (#2068, off #2023). The law draws the Order
 * "in straight edges … straight lines meeting at points" (docs/factions.md,
 * "The Knights: blade and instrument, mirrored"). #786's skirt widened on
 * eight stations at an accelerating rate, a curve in plan from shoulders
 * to lip and 14.7 to 48 m of body the whole way, and the law's measure read
 * that plan nearest another navy's hull. The skirt is three straight runs
 * now, each steeper than the one ahead of it as a bell's flare is, and the
 * lip a shallow V, both below. What is kept: the length; the barrel, its
 * rail, both collars and the drive prism to the vertex; the lip's 48.0 m;
 * the pressing; the blades' outline and anhedral, and their hinges within
 * 0.14 m of where #786 hung them; every finish and both resting lamps.
 * `node tools/hull-models/plans.mjs tocsin` reads the plan's nearest live,
 * and its nearest is the Order's own.
 *
 * Three things in the block's order, and the plan reads as all three:
 *
 * - **The barrel** (`emitterRail`, new in the module) stands out of the
 *   crown's apex at x 17.5 and runs to the bow: 35 m in the open, a third
 *   of the length to the metre. It is a four-facet spar 39 m long from
 *   inside the crown at x 12 to inside the collar at 51.2, r 3.0 pressed to
 *   0.45 by 1.2 — 5.1 m wide and 1.9 m tall, a flat bar and not a tube,
 *   which is the Order's cut for a rail (`railGun`'s "a straight
 *   instrument, vaned in crystal, not a tube") and the width that survives
 *   the track: a first cut at 2.7 m came out of `outlines.mjs` at ±0.013 of
 *   the length, under a pixel at chart scale. The rail proper is a second
 *   four-facet spar let into the barrel's top, 30.8 m from the breech
 *   collar to the muzzle, 0.85 m wide and 0.3 m proud, in the seam
 *   family's unlit finish (`ink.crystalSeamUnlit`) for the reason below.
 *   A breech collar caps the crown's open apex where the barrel enters it:
 *   a six-facet ring 3 m long, 8.3 m across, in shadow indigo. The muzzle
 *   collar is the Lance's but for its bore — a six-facet crystal ring lathed bore
 *   and all, 2.2 m long from x 50.3 to the bow, r 3.4 aft to 3.9 at the
 *   lip on a bore of 1.96, a vertex on the crown pressed to 0.9 — 6.8 m
 *   across and 7.0 m tall at the lip, wider than the barrel by a third so
 *   the bow reads as a mouth, and the barrel's end stands 1.3 m inside it,
 *   filling the bore's width (LAMPS THAT FLOAT, below: #786 cut the bore
 *   at the Lance's 2.8, round a barrel it never met).
 * - **The bell** (`bell`, new) is two six-facet lathes pressed to 0.3 by 1
 *   that share a ring at the shoulders, x 10, so the skin is unbroken
 *   across it. The skirt runs 62.5 m from the lip forward to the shoulders
 *   in three straight runs, which meet at two points a flank, and each
 *   opens faster than the one ahead of it. The waist is the forward 26 m,
 *   from the shoulders at r 6.9 — 12.0 m in beam, 4.1 m tall — aft to the
 *   knee at x −16, r 7.5, 13.0 by 4.5 m: its half-beam grows 0.5 m, 1° off
 *   the keel. The sound-bow is the next 24 m, from the knee to the rim
 *   station at x −40, r 17.3 — 30.0 m in beam and 10.4 m tall: its
 *   half-beam grows 8.5 m, 19° off the keel. The rim band is the last
 *   12.5 m, out to the lip at r 27.7, 48.0 m between its corners: its
 *   half-beam grows 9.0 m, 36° off the keel. The crown is 7.5 m, one
 *   straight faceted cone from the shoulders to the apex at r 3.8, 6.6 m
 *   across, and its four shoulder ridges each carry a seam 6.3 m long, 0.4
 *   by 0.3 in section, laid along the ridge and half proud of it
 *   (`alongFrame`): the two upper ones show from above at the crown's plan
 *   edge and the two lower ones only from the conn view, as three of the
 *   Clarion's six horn seams show from nowhere.
 *
 *   The lip is a shallow V (`bell`'s `notch`). Its crown and keel points
 *   are drawn 8 m forward along their own ridges, so from above the lip
 *   runs straight from each corner, at x −52.5 and z ±24.0, to a point on
 *   the keel at x −44.5: 8 m deep on 48.0 m across, each edge 25.3 m in
 *   plan and 18° off the beam. Each corner is the flank's own facet, 8.3 m
 *   tall, and between it and the point the rim band's upper and lower
 *   facets each lose a triangle to the cut and keep the 4.5 m of their
 *   ridge ahead of it. The hull is tallest at the V's point, 12.6 m from
 *   keel to crown. The mouth is a mouth: the skirt's profile turns in at
 *   the lip and runs a bore 14.5 m forward to a bulkhead at x −38, 6.5 m
 *   ahead of the V's point, the wall 1.5 m of radius and about 1.3 m thick
 *   at the flank, drawn in the order that makes a lathe's inside face in.
 *   The bore's own crown point stands at x −44.9, where the cut's plane
 *   meets its ridge, so the lip's face is one plane a tail, and each
 *   carries vertices of its own with that plane's normal (`cutLip`). The
 *   drive prism sits in the mouth: a four-facet point 10 m long, r 4.5,
 *   its apex on the bulkhead and its base 4.5 m inside the lip's corners.
 *   Its after 3.1 m stand in the V on the centreline, 9.0 m across at the
 *   base where the V's inner edge is 18.4, so from above the mouth shows
 *   the prism dark between two pale tails with water either side of it.
 *
 *   The crystal spine is the Order's diamond section swept down the crown
 *   ridge (kit.mjs `sweep`) from inside the breech collar at x 17.2 to the
 *   V's point, 61.7 m, 0.8 m wide at the breech and 1.1 at x −43, 0.8
 *   tall, bedded 0.25 m into the ridge and drawn to a point on the skin at
 *   x −44.5, where the ridge it rides ends — `spineInlay` is a lathe at
 *   one height and this back rises 5.1 m from the breech to that point. At
 *   48.0 m, ±0.229 of the length, the lip is the widest beam on any Order
 *   hull by either measure, wider than the Antiphon's; since #2032 the
 *   Order's Light Scout comes close as a share of its length.
 * - **The brace blades** (`braceBlades`, new) hang from the lip's two
 *   corners. Each is one plane of the Order's wing thickness, 0.9 m, hinged
 *   along the rim band's flank — the 15.4 m of skin from the rim station
 *   to the lip, which runs 36° off the keel in plan — so the hinge is the
 *   skin's own edge and a blade folded flat would lie against it, span up
 *   the flat. Root chord 6 m along the hinge about x −49.8, span 14 m to a
 *   point with the bevel at 11.5, and the whole plane turned 40° down about
 *   the hinge: out and down in one motion, which is what one hinge gives.
 *   The tips reach z ±31.0 and y −9.3, 3.0 m below the skirt's keel at the
 *   V's point, and stand 9 m forward of the lip — the span is perpendicular
 *   to a hinge that is not fore-and-aft, so a swung blade points out and
 *   forward, and nothing on the hull stands aft of the lip. A six-facet
 *   pin 5 m long, r 0.6, lies in each hinge line half in the skin, and a
 *   crystal strip 0.6 m wide rides each blade's forward edge from the root
 *   to 1.4 m short of the tip, clad and cold. No wing, no canard, no fin:
 *   the two blades are the hull's vertical blades, and a dorsal fin would
 *   stand on the one ridge the block gives to the spine.
 *
 * WHAT THE BLOCK, AS FIRST WRITTEN, DID NOT SAY — decided here, and the
 * first written into it in #786:
 *
 * - **The stern mark is a resting lamp.** The block put "dark astern but
 *   for one mark" in its under-way clause only, as the Herald's and the
 *   Lance's did before #784 and #785 amended them; the band table's floor
 *   row is "navigation marks only", which licenses a mark at every band,
 *   and the plan's §4 bullet names "navigation marks as the band table
 *   licenses at every band" among the resting lamps. The block now says so
 *   in both clauses, as theirs do. It sits on the spine's ridge at x −42,
 *   on the rim band 2.5 m ahead of the V's point, 1.0 by 0.4 by 0.8,
 *   pitched 14° to the band's own slope (`drive`'s `mark.pitch`, new for
 *   this hull) so it lies on the crystal rather than floating off one end
 *   of it. Until #2068 it lay at x −46, on a ridge the V has since cut
 *   away.
 * - **What is unlit, and in what finish.** The rail, the crown's ridge
 *   seams and the crystal spine are lamps the block lights under way or
 *   firing, and never at rest; the prism is lit under way and the block
 *   calls it dark in the state that is modelled. All four are built as
 *   parts and carry the seam family's unlit finish (`ink.crystalSeamUnlit`),
 *   never a lamp — models-plan.md §3.2 rules 2 and 4, the Herald's tine
 *   seams and the Lance's runners before them. So the "violet crystal
 *   spine" is a near-black run in the resting bake: Block 2b's rule is
 *   that a hue never reaches a pixel and a value ratio does, and a dark
 *   line down a pale back is the ratio the resting state has. The brace
 *   edges are the only clad crystal on the hull, because the block lights
 *   nothing on the blades in any band.
 * - **The collar is the lamp, whole.** "The crystal in the collar" is read
 *   as the Lance's block was: the collar is crystal and lit, one whole
 *   lamp, not the gun hulls' clad crystal with a lit core (`bowArray`),
 *   which the Antiphon's review settled is an idiom for a hull whose block
 *   names an array. This block names a collar and a rail.
 * - **`railGun` is the idiom and not the builder.** The plan bullet names
 *   it; it is the Sentinel Turret's barrel in a Z-long export's frame,
 *   named `r`/`l`, ending in a pyramid tip and a sphere pip. The hull's
 *   barrel ends in a collar, is named for its sides the kit's way, and is
 *   `emitterRail` in the module, in `railGun`'s register.
 * - **The bell is pressed like a blade.** The block says faceted and says
 *   nothing of height. Six facets with a vertex on the crown is the Order's
 *   horn cut, and the pressing is what keeps a 48 m mouth from reading as
 *   a drum: 0.3 tall by 1 wide makes the bell 12.6 m tall at its tallest,
 *   which the Responsory's rings and the Order's Cruiser (since #2032)
 *   both stand over.
 * - **Which runs, and how deep a V** (#2068). The block names a waist, a
 *   knee, a sound-bow, a rim band and a shallow V, says each run is
 *   steeper than the one before it, and gives no station. The knee is at
 *   x −16 and the rim station at −40, and the runs open at 1°, 19° and
 *   36°. A first cut put the steep run in the middle and a near-parallel
 *   band behind it — 2°, 35° and 8°, the V as deep as the band — and drew
 *   a chevron on a stalk, which the block refuses by name and the hull
 *   review refused on sight; the block did not then say which run is
 *   steepest, and now does. A bell's flare is steepest at its lip, so the
 *   rim band is the steepest run and gains the most beam, last. The V is
 *   8 m deep on a 12.5 m band: its point may lie anywhere on the band's
 *   crown ridge and leave every facet a plane, and short of the rim
 *   station the band keeps 4.5 m of crown ahead of the cut, so the stern
 *   is a mouth with a lip round it and not a trailing edge. The shoulders
 *   came in from r 8.5 to 6.9, so the waist is a waist from its first
 *   metre.
 * - **What the track shows.** `outlines.mjs` cuts the widest thing at
 *   every station, so the V between the lip's corners is not a shape it
 *   can write, as the Herald's slot was not; the baked maps do carry it,
 *   and they are what the chart's sprite and the law's measure read. The
 *   generated outline is: the collar about ±0.03 of the length across at
 *   the bow, the barrel drawn straight at ±0.024 to x 0.188, the crown's
 *   shoulders at ±0.057 at x 0.088, the waist out to ±0.065 at x −0.162,
 *   the sound-bow as one edge to ±0.156 at x −0.400, out to the blades'
 *   ±0.287 about x −0.43, and back in to the lip's corners at the stern.
 *   The file's two sides are not written alike at the ends, on a skirt
 *   that mirrors to the vertex: its running median takes the upper of two
 *   stations at each end of a side, which is the wider to starboard and
 *   the narrower to port, so the bow reads +0.032 and −0.030 and the lip's
 *   corners +0.237 and −0.228, and the simplifier then keeps different
 *   points a side between the blades and the stern. Still a bell on its
 *   side, thinnest at the bow and widest astern, at the blades hung from
 *   its lip, and the pointed end still leads.
 *
 * LAMPS THAT FLOAT (#907, from #894's measure). The collar stood 0.59 m
 * off the barrel: #786 gave it the Lance's bore of 2.8 round a barrel
 * whose end is 3.4 wide and 1.3 tall, so the crystal ring hung in the
 * water about the muzzle with nothing meeting it. The bore is 1.96 now —
 * its six flats 1.70 from the axis, the barrel's own half-width at its
 * last station (r 2.0 on four facets pressed 1.2 wide) — so the barrel's
 * flanks, tapering in from 2.05 at the collar's after face, pass through
 * the bore's flats and the collar grows from the barrel's end. Same
 * stations, same outer radii, same forward face at the bow: nothing on
 * the collar's outside moved, `DRAWN` held, and the bake read the same
 * crown; only the bore, seen from dead ahead, closed onto the barrel.
 *
 * Resting light, on the axis and forward, and the kit's audit clean: the
 * muzzle collar, 14.1 m² facing up, and the stern mark on the spine,
 * 1.0 m² — nothing on the flanks, nothing on the skirt, nothing on the
 * blades. 15.1 m² on 1,531 m² of plan (the shipped albedo's 24,493 solid
 * px at 4 px/m). On the shipped emissive the collar is a patch of about 9
 * by 27 pixels at the bow and the mark one of 4 by 4 astern. The bake at
 * E(9.9) = 0.913 — the compass average of the idle 22, as every Order row
 * bakes (models-plan.md §3.3) — reads raw E 9.39 and dims by ×0.096 onto
 * it, six times above the ×1/64 floor the quiet end has to stay clear of
 * (the Lance and the Herald are dimmed further) and nowhere near the ×64
 * ceiling. 19 parts, 436 triangles, bounds x ±52.5, y −9.3..6.6, z ±32.7
 * as three's boxes measure a turned plate (the blades' vertices reach
 * ±31.0).
 */
import { THREE, exportGlb, metreTrue } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 105;
const BOW = L / 2;
const STERN = -L / 2;

/** The bell's pressing: a six-facet lathe at 0.3 tall by 1 wide, flatter than the rung's blade. */
const BELL = [0.3, 1];
/**
 * The muzzle collar's bore: a six-facet ring whose flats are 1.70 from the
 * axis, where the barrel's end is — r 2.0 on four facets pressed 1.2 wide
 * is a flat 1.697 out — so the ring grows from the barrel rather than
 * hanging round it (the header, LAMPS THAT FLOAT).
 */
const MUZZLE_BORE = 1.96;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
const seam = hadron.ink.crystalSeam();
const unlit = hadron.ink.crystalSeamUnlit();
const node = hadron.ink.resonanceNode();

const root = new THREE.Group();
root.name = 'hadron_tocsin';

// The skin's stations, lip forward to the apex the barrel stands out of:
// the rim band, the sound-bow, the waist and the crown, four straight runs
// and the three of the skirt each steeper than the one ahead of it (the
// header). The mouth's run from the bulkhead's centre aft to the lip's
// inner edge, the wall 1.5 m of radius throughout. The lip is the stern at
// x −52.5 and its V's point 8 m up the rim band's crown ridge.
const RIM = -40;
const KNEE = -16;
const POINT = STERN + 8;
const OUTER = [
  [STERN, 27.7],
  [RIM, 17.3],
  [KNEE, 7.5],
  [10, 6.9],
  [17.5, 3.8],
];
const BORE = [
  [-38, 0.001],
  [-38, 15.0],
  [RIM, 15.8],
  [STERN, 26.2],
];

// The bell: skirt and crown sharing the shoulder ring at x 10, the lip cut
// to its V, four seams on the crown's shoulder ridges, and the crystal
// spine swept down the crown ridge from inside the breech collar to the
// V's point — the seams and the spine in the unlit finish (the header).
hadron.bell(
  root,
  { alloy, unlit },
  {
    outer: OUTER,
    bore: BORE,
    shoulder: 10,
    flat: BELL,
    notch: POINT,
    seams: { from: 10.8, to: 16.7, section: [0.4, 0.3] },
    spine: {
      stations: [17.2, 10, KNEE, RIM, POINT + 1.5, POINT],
      halfBeam: [0.4, 0.6],
      halfHeight: 0.4,
      lift: 0.15,
    },
  }
);

// The barrel, and the hull's whole argument (the header): the flat spar
// from inside the crown to inside the collar, the breech collar capping the
// crown's apex, the rail let into the barrel's top in the unlit finish, and
// the muzzle collar whose forward face is the bow at x 52.5 — the resting
// light.
hadron.emitterRail(
  root,
  { alloy, shadow, unlit, node },
  {
    barrel: {
      profile: [
        [12, 2.6],
        [15, 3.0],
        [49, 3.0],
        [51.2, 2.0],
      ],
      facets: 4,
      flat: [0.45, 1.2],
    },
    breech: {
      profile: [
        [16.5, 3.3],
        [16.5, 4.8],
        [19.5, 4.8],
        [19.5, 3.3],
        [16.5, 3.3],
      ],
      flat: [0.45, 1],
    },
    rail: {
      profile: [
        [19.5, 0.6],
        [50.3, 0.6],
      ],
      y: 1.0,
      facets: 4,
      flat: [0.6, 1.0],
    },
    collar: {
      profile: [
        [50.3, MUZZLE_BORE],
        [50.3, 3.4],
        [BOW, 3.9],
        [BOW, MUZZLE_BORE],
        [50.3, MUZZLE_BORE],
      ],
      flat: [0.9, 1],
    },
  }
);

// The brace blades, swung out and locked: hinged along the rim band's
// flank, whose plan runs from the lip's corner to the rim station, the
// hinge centre 3.3 m up that edge from the corner, and turned 40° down
// about it. The root's after corner stays 0.3 m forward of the lip so
// nothing stands aft of the stern (the header).
const S60 = Math.sin(Math.PI / 3);
const FLANK = [RIM - STERN, (OUTER[1][1] - OUTER[0][1]) * S60];
const FLANK_M = Math.hypot(...FLANK);
hadron.braceBlades(
  root,
  { alloy, crystal, shadow },
  {
    hinge: {
      at: [STERN + (3.3 * FLANK[0]) / FLANK_M, OUTER[0][1] * S60 + (3.3 * FLANK[1]) / FLANK_M],
      along: FLANK,
    },
    anhedral: (40 * Math.PI) / 180,
    outline: [
      [3, 0],
      [-3, 0],
      [-1.5, 11.5],
      [0, 14],
      [1.5, 11.5],
    ],
    t: 0.9,
    pin: { r: 0.6, length: 5.0 },
    edge: { width: 0.6, short: 1.4, t: 1.2 },
  }
);

// The drive: a four-facet point in the mouth, its apex on the bulkhead at
// x −38 and its base at −48, dark — the unlit finish, no lamp (the header);
// and the one mark astern on the spine's ridge at x −42, laid to the rim
// band's slope of 0.25, the only light on the hull that is not in the
// collar.
hadron.drive(
  root,
  { shadow, crystal, node },
  {
    x: -43,
    r: 4.5,
    facets: 4,
    taper: 0,
    length: 10,
    mat: unlit,
    ring: false,
    mark: { mat: seam, size: [1.0, 0.4, 0.8], x: -42, y: 6.31, pitch: -0.245 },
  }
);

// Metre-true as drawn: 105 from the skirt's lip to the collar's, so the
// scale this returns is 1 and the root carries nothing.
metreTrue(root, L, { drawn: L });

await exportGlb(root, 'tocsin-hadron.glb');
