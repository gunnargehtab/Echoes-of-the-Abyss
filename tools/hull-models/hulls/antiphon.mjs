/**
 * The Antiphon — the Order's transport, 110 m (docs/units.md, "Antiphon
 * (Slipway)").
 *
 * "The Order's way of arriving, 110 m — three berths of hull, and what it
 * lands, lands with +1 PR for twenty seconds (SIG 12 idle, 35 cruise ahead,
 * 3.5 astern; 44 ahead with a full hold; no weapon; 700 hull). A blade hull
 * in the Clarion's family with a low ridge down its back and flanks ground to
 * a knife chine, and a wide three-bay landing deck across the back, the three
 * bays let into it, a crystal resonator ring lying flat around the deck that
 * is the grant made visible. Three cut crystal stones run from the deck's
 * nose toward the bow, each shorter than the last, set in a channel of shadow
 * indigo that runs on to the bow mark; a bare channel runs from the deck's
 * tail to the drive in the spine. Swept guard wings framing the deck, ground
 * from a ridge to the leading edge, one long crystal stone along each tip; a
 * broad raked fin and a raked keel blade. Lit from the bow back like every
 * Order hull — a navigation mark at the bow and on each shoulder of the deck
 * — and dark astern; the resonator ring flares when the deck opens."
 * (docs/asset-prompts-3d.md, Block 3, the transports.)
 *
 * CUT (#2274). The hull wears the Knights' cut ("The Knights' cut",
 * docs/asset-prompts-3d.md). The back of this hull belongs to the deck, so
 * the back is low and broad to carry it, the stones lie forward of it alone,
 * and the fin keeps the box's side view. Measured on the file, in metres:
 *
 * - `blade_hull` keeps the spar's plan. Its crown stands 2.50 m over a knife
 *   chine at the fullest station, 0.92 of the old flat back's 2.72, and its
 *   keel line 2.72 under. The deck's underside is at 2.4 and the bay floors'
 *   tops at 2.8, so the crown bites 0.10 m into the deck and passes 0.30 m
 *   under the floors. The default section would stand it at 4.1. Two facets
 *   lie at 8° and fold 14.2° to 16.3° along the keel line, a join with no
 *   line, which the channels and the deck cover. The flank is ground at 37°
 *   to a shoulder at 0.71 of the half-beam, which turns 27.6° to 29.4°. The
 *   joins sweep aft by the navy's 0.3.
 * - `blade_spine` is the fore channel, x 10 to 43.6, 5 cm proud of the crown.
 *   Three stones of 7, 5.5 and 4 m lie in it from x 14.25 to 31.75, each
 *   0.25 m inside its setting at the points; their tables top out at y 3.21,
 *   2.79 and 2.42, under the deck's 3.6. From x 41.4 to 42.6 the channel is
 *   a seat on the old back's plane, and `nav_bow` lies on it as it lay on
 *   the back: no corner moved. The channel is 5 cm proud and not 20, or the
 *   crown under the seat would stand through the mark's underside.
 * - `blade_spine_aft` is a bare channel from x −48.6, inside the drive, to
 *   −22, under the deck's tail. It follows the crown, so the pitch the old
 *   ridge was given by hand is the back's own.
 * - `guard_wing_s` and `_p` lie in the chine's plane, y 0, where the plates
 *   lay under the deck at 1.95. Each root is carried in from z 2.5 to the
 *   keel line along the wing's own two edges, so the hull covers its whole
 *   end: this is what step 1 left open. The ridge is 0.07 of the chord, 1.96 m
 *   over the plane on the keel line and 0.88 under, inside the hull's 2.38
 *   and 2.57 there. The wing's top is 0.44 m or more under the deck.
 * - Each `guard_edge` stone keeps its plan. It is 1.29 m through its crest.
 * - `dorsal_fin` is rooted at y 0.69 on x −45 to −33 and ends at y 5.5 on
 *   x −45.96 to −37.56: a lean of 0.2 and a tip chord 0.7 of the foot's. The
 *   `keel` is rooted at y −2.39 on x −24 to 0 and ends at y −5.2 on x −24.56
 *   to −2.96. Both far ends are the boxes'.
 * - `wing_seam_0` is 5.4 m long, z 7.4 to 12.8, where it was 13.1: it stops
 *   short of the wing's ridge, so each seam lies on one face. The other two
 *   keep their plans, and their inboard ends are in the hull's flank.
 * - 36 parts, 1,200 triangles, five finishes: `satin_table` is new. No lamp
 *   moved and the plan is the same to the cell. From below the bay floors
 *   show flush in the deck's underside, where the flat back hid them.
 *
 * Built, not ported (#783, off #540 Phase 4): the first Order hull drawn from
 * the module's vocabulary with no approved binary behind it, so every number
 * here is a decision, and this header says which ones the block did not
 * make. Metre-true at 110 with no root scale: the bow prism's tip is the bow
 * at x 55 and the drive prism's base the stern at −55.
 *
 * The body has the plan of the rung's blade — a four-facet spar laid flat,
 * the Cantus's section of 0.55 by 1.6, until the cut ground it (CUT) — 96 m
 * long, 15.8 m in beam and 5.2 m tall at its fullest station, where the spar
 * was 5.4, a beam-to-length of 0.144, broader than the Clarion's. Everything wider than that is
 * a planar surface, which is the module's rule for this navy, and there are
 * two of them:
 *
 * - The landing deck (`landingDeck`) is one faceted plate, an elongated
 *   hexagon 36 m long and 34 m across, 1.2 m thick, laid over the crown
 *   from x 12 to −24 so the blade's back disappears under it; and the three
 *   bays are wells cut through it, 7.5 by 6.5 m each and 0.8 m deep to a
 *   shadow-indigo floor. "Let into its back" is what the wells do; the deck
 *   itself is *on* the back, because a lathe cannot be cut, and the ring's
 *   rim is what makes the deck read as sunk between things taller than it.
 *   The three bays sit one forward on the centreline and two abeam aft
 *   rather than three abreast, because a circle encloses a triangle and not
 *   a row, and "precise bilateral symmetry" (Block 2) keeps one on the
 *   centreline; the beam still opens wide amidships for them, which is what
 *   the hand-drawn outline this model replaces said it must do, and the
 *   generated outline says it: the deck's hexagon is a flat run at ±0.152
 *   of the length from x 0.04 to −0.15.
 * - The resonator ring (`deckRing`) lies flat around the three wells: an
 *   alloy ring 32 m across the outside of its tube, its crystal inner ring
 *   inside it, both resting on the deck. Outside the alloy ring the apron
 *   is 1 m at the flanks and 2 m at the nose and tail. It is a ring on its
 *   side where the Responsory's are canted shoulders, and it is the one
 *   thing on the hull an enemy's track will show that is not a blade. The
 *   crystal is `satin_crystal` clad, not a lamp: the block flares it
 *   "when the deck opens", the resting bake is the state the chart shows,
 *   and a lamp dark at rest is a lamp this pipeline never shows
 *   (models-plan.md §3.2; the Responsory's header, twice).
 *
 * The guard wings are the Clarion's wing under the Cantus's name: swept
 * plates 0.9 m thick until the cut ground them (CUT), 23 m to the tip, the
 * crystal edge along it and no lamp. They run beside the deck rather than behind it — the root from
 * x −4 to −38 with the leading edge coming out from under the apron's flank
 * at its after corner and sweeping to the tip at x −22 — so that the
 * outline widens once, at the deck, and never narrows between the deck and
 * the wing: a first cut with the wings wholly aft of the deck left a waist
 * of 11 m between the two, and a plan that read as two hulls. The plates
 * sat with their top face against the deck's underside; ground, they lie in
 * the chine's plane (CUT), and frame the deck in plan as the block asks. The tip is at 23 m and not 21, a shape decision taken at
 * review: at 21 the wings stood 4 m beyond a 34 m deck and the track's
 * beam read as the deck, against the module's own rule that on an Order
 * hull the beam is wing; at 23 the outline's tips are ±0.208 over the
 * deck's ±0.152, and the wing owns it.
 *
 * The bow is the Cantus's: a plain alloy point where the Clarion has its
 * horn, and one navigation mark abaft it. `bowArray` is the Order's gun
 * idiom — its approved callers are the Clarion and the Responsory, both
 * hulls whose blocks name an array — and this hull has "no weapon" in its
 * block, in the transports' preamble and in docs/units.md. A first cut put
 * a smaller horn here on the argument that a cone figure means something
 * projecting forward; review turned that down, correctly, because
 * docs/systems-echo.md §8 makes the cone a property of every Knight hull and
 * not of a bow part, and the Cantus has already settled how an unarmed
 * Order hull ends: "the hull saying it has no array, in the place a Knight
 * would look for one" (hulls/cantus.mjs). So the prism is 10 m of alloy
 * point on the blade's nose, and the mark 3 m abaft its base, on the fore
 * channel's seat (CUT).
 *
 * The spine is in two pieces because the deck cuts it, and since the cut
 * both are channels bedded in the back (CUT). What follows is the pressed
 * hull's, kept for its reasons: a fore ridge with
 * its crystal inlay from under the deck's nose out to x 31, where the crown
 * is still under it, and an after ridge from under the deck's tail down
 * onto the drive prism, which is a four-facet crystal point 10 m long
 * lifted 0.4 m off the axis so the ridge's end lies inside its base — "the
 * drive in the spine". The after ridge is the one spar in the navy whose
 * axis is pitched (`spar`, a station's third number), and the crown is why:
 * it climbs from 0.47 at x −49 to 2.49 at the deck's tail, and the first
 * cut's level axis at 1.3 stood 1.1 m proud at −42 and was under the skin
 * from −30, 6 m short of the tail this paragraph named (#897, off #896's
 * height map). #897 offered amending this paragraph to say the ridge shows
 * from −30; the paragraph stands, because the deck cuts one spine and the
 * fore ridge already reaches its side of it. Nor was extending or lifting
 * alone enough: extended on the level, the crown still outclimbs it;
 * lifted whole to the fore ridge's 2.2, its stern end floats 1.4 m over
 * the blade. So the axis is a straight line from 0.85 inside the drive's
 * base to 2.47 under the deck's tail, 0.06 a metre, and the ridge stands
 * 0.6 to 1.0 m proud the whole way, the fore ridge's 0.7 to 1.0: out from
 * under the tail at 0.2 m, as the fore ridge is from under the nose at 0.1,
 * and up out of the drive's back between −48 and −47. Its width is the
 * fore ridge's 1.6 too, where the first cut had 2.0 — one spine cut by a
 * deck is one width. No ring, no stern mark: the block says dark astern
 * and stops, where the Clarion's says "dark astern but for one mark", and
 * 3.5 is the quietest quarter in the navy.
 *
 * Resting light, all of it forward, and the kit's audit clean: the bow
 * mark, 1.0 m² facing up, and one navigation mark each side on the deck's
 * forward shoulders, 0.75 each — the band table's floor row, "navigation
 * marks only, barely visible", and the family's licence at every band.
 * 2.5 m² on 2,109 m² of plan (the bake's 33,747 mask px at 4 px/m). The
 * bake reads raw E 1.16 and dims by ×0.570 onto 0.66, inside its ×1/64..×64
 * range with room either way. 21 parts, 1,280 triangles, bounds x ±55,
 * y −5.2..5.6, z ±23.
 *
 * FACETS (#919). The deck ring and the crystal ring inside it are the
 * rule's twelve round on a tube of four (hadron.mjs `deckRing`, `cut`),
 * where each was twenty-eight on eight: a dodecagon with a vertex on the
 * keel line fore and aft. The bays' outboard corners stand half a metre
 * inside the crystal ring's flats, where they had a metre inside its
 * circle. 21 parts and 1,280 triangles become 21 and 576.
 *
 * PANELS (#919). The median unlit part from above read 6.98 m on a side
 * over seventeen, a bay floor, against the hulls' band of 2–6
 * (docs/asset-prompts-3d.md Block 2c; hadron.mjs `ceramicSeams`, "Panels"),
 * and the deck and the guard wings were the barest things on the hull. Ten
 * seams, each 0.4 m wide standing 0.2 proud and laid on the plate under
 * it, shadow indigo across pale plate: four across the deck — athwart at
 * x 5, −5.5 and −16.5 inside the crystal ring and clear of the bays by a
 * metre and a quarter, and one along the keel between the two after bays,
 * alloy across a shadow deck until #2033 (VALUE, below) — and three
 * across each wing, athwart at x −22, −28 and −34 from the
 * spine or the body's flank outboard — to 1.35 m short of the edge strip
 * at −22 (to z 12.8 since the cut: CUT), 0.4 short of it at −28, and at −34, where no strip runs, to a
 * metre short of the swept trailing edge on the seam's centreline, its
 * corners 0.3–0.7 inside it. They show 3.5–12 m² each, so the median
 * lands on the fore spine at 4.27 m
 * over twenty-seven; no part moved, no lamp's plan changed, and the
 * outline is what it was. 21 parts and 576 triangles become 31 and 696.
 *
 * VALUE (#2033, off #2023). "Pale alloy is the body and the lightest value
 * in the plan", and shadow indigo an accent on it (docs/factions.md, the
 * Knights' value rule). Until then the blade and the deck were shadow
 * indigo under alloy ridges, alloy bay floors and alloy deck seams. The
 * owner picked both swaps from sheets of options: the blade alloy under an
 * indigo ridge, on the Clarion, and a deck alloy over dark wells, here and
 * on the Offertory, since a deck is body. So `blade_hull` and
 * `landing_deck` are pale alloy, and `blade_spine`, `blade_spine_aft`, the
 * three `bay_floor` plates and the four `deck_seam` strips shadow indigo.
 * The resonator's alloy ring lies on an alloy deck now and reads in relief;
 * the crystal ring inside it still reads in value. No part moved and no
 * lamp changed; `diff.mjs antiphon-hadron` lists those eleven finishes and
 * nothing else.
 */
import { THREE, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 110;
const BOW = L / 2;
const STERN = -L / 2;

/** The blade the Cantus is cut to: a four-facet section pressed to 0.55 tall by 1.6 wide. */
const BLADE = [0.55, 1.6];
/**
 * The back's section, this hull's own (CUT, the header). The crown stands at
 * 0.32 of the half-beam, under the bay floors' tops and through the deck's
 * underside. Its two facets lie at 8°, so the fold along the keel line is a
 * join of 16° that draws no line, and the flank is ground at 37° up to a
 * shoulder that turns 29°. The shoulder's place is whatever those three leave.
 */
const CROWN = 0.32;
const [STEEP, SHALLOW] = [37, 8];
const tan = (deg) => Math.tan((deg * Math.PI) / 180);
const SHOULDER = (tan(STEEP) - CROWN) / (tan(STEEP) - tan(SHALLOW));

const shadow = hadron.ink.satinIndigo();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const table = hadron.ink.satinTable();
const seam = hadron.ink.crystalSeam();
const node = hadron.ink.resonanceNode();

/** The bow mark, where it has always lain. The fore channel comes up under it. */
const MARK = { size: [1, 0.4, 0.8], x: 42, y: 1.15 };
/** The pressed spar's flat back on its run from x 38 to 44, which the mark lay on. */
const oldBack = (x) => (3.6 + ((1.8 - 3.6) * (x - 38)) / 6) * BLADE[0] * Math.SQRT1_2;
/** The channel's seat under the mark: that plane, from abaft the mark to ahead of it. */
const SEAT = [MARK.x - 0.6, MARK.x + 0.6];

const root = new THREE.Group();
root.name = 'hadron_antiphon';

// The body: 96 m of blade from x −49 to 47, on the stations the pressed spar
// had, fullest at x −6 under the deck, each end inside the prism that takes
// over. The back's section is this hull's own (CUT, the header): the crown
// has to pass under the bay floors and still carry the deck.
const back = hadron.bladeBody(root, alloy, {
  profile: [
    [-49, 1.2],
    [-44, 2.4],
    [-36, 4.6],
    [-24, 6.4],
    [-6, 7.0],
    [12, 6.3],
    [28, 5.0],
    [38, 3.6],
    [44, 1.8],
    [47, 0.8],
  ],
  facets: 4,
  flat: BLADE,
  ground: { slope: [STEEP, SHALLOW], shoulder: SHOULDER },
});

// The fore channel, from under the deck's nose to the bow mark's seat, and
// the stones where the inlay ran. A station stands on each of the crown's
// knots between the stones and the seat, or the channel would dip there.
const FORE = { proud: 0.05 };
const channel = hadron.spine(
  root,
  { ridge: shadow, crystal, table },
  {
    on: back,
    profile: [
      [10, 0.3],
      [13, 1.6],
      [33, 1.6],
      [35, 1.0],
      ...back.knots.filter((x) => x > 35.5 && x < SEAT[0] - 0.5).map((x) => [x, 1.0]),
      ...SEAT.map((x) => [x, 1.0, oldBack(x)]),
      [43.6, 0.3],
    ],
    flat: [0.7, 1],
    inlay: {
      profile: [
        [14, 0.4],
        [32, 0.4],
      ],
    },
    stones: [7, 5.5, 4],
    cut: FORE,
  }
);
for (const x of SEAT)
  if (Math.abs(channel.top(x) - oldBack(x)) > 1e-9)
    throw new Error(`antiphon: the crown stands through the bow mark's seat at x ${x}`);
// The after channel, from under the deck's tail down into the drive's back.
// It is bare: the fin stands in it and the stern is dark.
hadron.spine(
  root,
  { ridge: shadow, crystal },
  {
    on: back,
    name: 'blade_spine_aft',
    profile: [
      [-48.6, 0.4],
      [-44, 1.6],
      [-28, 1.6],
      [-22, 0.3],
    ],
    flat: [0.7, 1],
    cut: FORE,
  }
);

// The bow: a plain alloy point where the Clarion has its horn, and one mark
// abaft it — the Cantus's answer for an Order hull with no weapon (the
// header). The point's tip is the bow at x 55.
hadron.bowPrism(root, { alloy, seam }, { x: BOW - 5, r: 2.2, length: 10, mark: MARK });

// The landing deck: a hexagonal plate over the crown, its top at y 3.6,
// and the three wells through it to floors 0.8 m down. The ring's centre
// is x −6, and the bays sit inside its crystal inner ring with a metre to
// spare at their outboard corners.
const DECK_X = -6;
hadron.landingDeck(
  root,
  { deck: alloy, floor: shadow },
  {
    outline: [
      [12, 0],
      [4, 17],
      [-16, 17],
      [-24, 0],
      [-16, -17],
      [4, -17],
    ],
    y: 3.6,
    t: 1.2,
    bays: [
      { name: 'fwd', x: DECK_X + 5.5, z: 0, size: [7.5, 6.5] },
      { name: 's', x: DECK_X - 4.5, z: 5.0, size: [7.5, 6.5] },
      { name: 'p', x: DECK_X - 4.5, z: -5.0, size: [7.5, 6.5] },
    ],
    floor: { y: 2.6, t: 0.4 },
  }
);
// The resonator ring around the deck, cold (the header).
hadron.deckRing(
  root,
  { alloy, crystal },
  { x: DECK_X, y: 3.6, r: 15, tube: 1.0, inner: { r: 13.2, tube: 0.55 } }
);

// Beam is wing, as on every Order hull: the guards, swept aft of the deck
// and cupping it, ground to an edge in the chine's plane, a long stone along
// each tip. Each root is carried in from z 2.5 to the keel line along the
// wing's own two edges, so the hull covers its whole end.
hadron.wings(
  root,
  { alloy, crystal },
  {
    ground: { rise: 0.07 },
    name: 'guard_wing',
    edgeName: 'guard_edge',
    outline: [
      [-38 - (8 / 19.5) * 2.5, 0],
      [-4 + (18 / 20.5) * 2.5, 0],
      [-22, 23],
      [-30, 22],
    ],
    t: 0.9,
    y: 0,
    edge: {
      outline: [
        [-30, 22],
        [-22, 23],
        [-21.6, 21.9],
        [-29.2, 20.9],
      ],
      t: 1.4,
      y: 2.1,
    },
  }
);
// The fin and the keel, ground: thin raked blades rooted in the hull, on the
// stations and to the far ends the boxes had.
hadron.finAndKeel(root, alloy, {
  on: back,
  fin: { x: -39, y: 3.0, length: 12, height: 5 },
  keel: { x: -12, y: -3.7, length: 24, height: 3 },
  t: 0.8,
  cut: { rake: 0.2, tip: 0.7 },
});

// The drive: a crystal point in the spine's line, its base the stern at
// x −55; no ring and no mark — dark astern.
hadron.drive(
  root,
  { shadow, crystal, node },
  {
    x: STERN + 5,
    y: 0.4,
    r: 3.2,
    facets: 4,
    taper: 0,
    length: 10,
    mat: crystal,
    ring: false,
    mark: null,
  }
);

// Two navigation marks on the deck's forward shoulders, outboard of the
// ring — with the bow mark, the whole of the resting light.
hadron.navMarkPair(root, seam, { x: 2, y: 3.75, z: 15.2 });

// Seams across the deck and the guard wings (PANELS, the header), shadow
// across pale plate: on the deck inside the crystal ring and between the
// bays, and across the wings athwart from the spine or the body to short
// of the edge strip.
hadron.ceramicSeams(root, shadow, {
  name: 'deck_seam',
  on: 'landing_deck',
  singles: [
    ['0', [5, -5.7], [5, 5.7]],
    ['1', [-5.5, -12], [-5.5, 12]],
    ['2', [-16.5, -6.5], [-16.5, 6.5]],
    ['3', [-14, 0], [-7, 0]],
  ],
});
hadron.ceramicSeams(root, shadow, {
  name: 'wing_seam',
  on: ['guard_wing_s', 'guard_wing_p'],
  pairs: [
    ['0', [-22, 7.4], [-22, 12.8]],
    ['1', [-28, 3.0], [-28, 20.7]],
    ['2', [-34, 3.0], [-34, 11.0]],
  ],
});

await exportGlb(root, 'antiphon-hadron.glb');
