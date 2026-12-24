/**
 * The Slipway, Bathyarch Consortium — 340 m of footprint (2 × `radiusM` 170,
 * packages/shared/src/structures.ts; tools/hull-maps/models.mjs), SIG 30 idle.
 *
 * "The second yard, the rung — a longer hall than the Foundry (340 m to its
 * 320) with the slip cut through its whole length and open at both ends, so
 * a hull is laid at the head gate, walked down the line under three
 * gantries, and launched out of the mouth (SIG 30 idle, 70 while the line
 * runs — the loudest line in the base). Two halls flank the slip, each
 * grown in the navy's own architecture; a keel on blocks two thirds down
 * the slip. Dim at rest: the line lights along the slip floor, the gantry
 * working lights and the launch sill; floodlit when a hull is on the line"
 * (docs/asset-prompts-3d.md, STRUCTURE — Slipway). One prompt block, four
 * scripts, and the per-navy difference is the hull on the blocks, the posts
 * and the two halls.
 *
 * A port of the approved export (docs/concept-art/models/slipway-bathyarch.glb
 * at f7cce0f) — an r169 export, 172 parts, 2,684 triangles — part for part
 * in its order, every number the export's own, read off parts.mjs. The bed,
 * the three gantry frames and the head gate are the kit's `slipwayBed`,
 * `slipwayGantry` and `slipwayHeadGate` — the faction-neutral skeleton all
 * four files share (#652, after the Vent Tap's #608) — in the Klaxon's hull
 * `ink`, which the file's six materials match to the value with no
 * emissive strength written. What is the Klaxon's comes from
 * `factions/bathyarch.mjs`: an iron box of a hull on the blocks under a
 * rust deck, square iron legs with rust brace collars, black square pylons,
 * and the riveted shed of a hall — body, roof, ridge, eight pilasters with
 * their roof vents, three banded stacks, two patches, a hazard stripe, the
 * slip apron with six floods, four tanks and a rank of twenty-four rivets.
 *
 * THE FILE IS X-LONG, so nothing here is yawed: the export lies along +X
 * with the mouth at −x and the head gate at +x, and every part is placed by
 * kit `add` in the file's own frame. THE SCALE is the footprint's: drawn
 * 344 across by the measure the bake takes (the slab's chamfer, corner to
 * corner; kit.mjs `fitFootprint`) and priced at 340 m by the table, so the
 * root carries that one scale, as the Vent Taps do, and intake reports
 * ×1.000 where the approved bake reported ×0.988.
 *
 * Nothing here is a shape decision but the crosses' station (#890, the last
 * bullet); where the export is odd the script is odd with it:
 *
 * - RELABELLED, as #642 relabelled the eleven `bothSides` hulls and the
 *   Choristers' ports relabelled them again: the file's `line_light_p`,
 *   `gantry_leg_p`, `gantry_leg_brace_p`, `head_pylon_p` and the `hall_p`
 *   frame all sit at +z, which is starboard, and are written `_s`; their
 *   `_s` twins at −z are written `_p`. Every buffer stays where it is and
 *   in the file's order — the +z part of every pair is still written
 *   before the −z one — and only the names turn; nothing is mirrored.
 *   `diff.mjs` matches by name, so it lists those sixteen parts as moved
 *   by the width of the slip; that is the relabel and the whole of it.
 * - The slab is an un-centred extrusion, its lower chamfer at −2 and its
 *   top at +7 about a node at −8 (kit.mjs `slipwayBed`).
 * - Each hall's rivets are numbered from the hall's own child count, 39,
 *   so both halls run `rivet_39..62` (factions/bathyarch.mjs `rivetRow`).
 * - The trolley sits 6 to starboard on the outer gantries and 8 to port
 *   on the middle one; the worklight hangs a metre beyond the beam's +x
 *   face.
 * - `line_cross_5`, which the light audit named and #645 carried: the
 *   1.6 × 36 m lit cross at x 90 lay under gantry 2's beam and trolley,
 *   so the top-down bake never saw it. The crosses are the resting
 *   clause's "line lights along the slip floor", so they stay lit and the
 *   whole rank slides 8 m aft, to −148 at the same 46, so that no rung
 *   lies under a gantry's beam or trolley (kit.mjs `slipwayBed`, one
 *   decision for all four yards; docs/models-plan.md §3.2 rule 5; #890).
 *   `diff.mjs` lists the seven crosses, moved by that 8 m and nothing
 *   else.
 *
 * FACETS (#919). The Klaxon's rule is one facet edge of 2.5 m (docs/asset-prompts-3d.md Block 2c; bathyarch.mjs `cut`),
 * asked at this file's scale, and the pass re-cut the one round family the
 * yard carries: the halls' eight tanks fourteen at 5.9 m, where the export
 * had ten. The gantry cables are the kit's four-sided ones, the navy's one
 * section. 172 parts and 2,684 triangles become 172 and 2,812.
 */
import {
  THREE,
  group,
  bothSides,
  slipwayBed,
  slipwayGantry,
  slipwayHeadGate,
  fitFootprint,
  exportGlb,
} from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 340;
/** Drawn across by the measure the fit takes (header); the facet rule is asked at this scale and the fit is asserted against it. */
const DRAWN = 344;
// The Klaxon's facet rule at this file's scale (bathyarch.mjs `cut`, #919):
// the halls' tanks are the one round part the Klaxon's yard carries, and
// the rule is a chord in metres. Asserted after the fit, since the fit is
// what sets the scale.
const cut = bathyarch.cut(L / DRAWN);

const black = bathyarch.ink.hullBlack();
const rust = bathyarch.ink.oxideRust();
const flood = bathyarch.ink.amberFlood();
const grey = bathyarch.ink.ironGrey();
const amber = bathyarch.ink.hazardAmber();
const lampM = bathyarch.ink.amberLamp();

const root = new THREE.Group();
root.name = 'slipway_bathyarch';

// The bed: black slab, rust floor, the line in amber flood, black keel
// blocks, and the Klaxon's iron hull on them under its rust deck.
slipwayBed(
  root,
  { slab: black, floor: rust, line: flood, keel: black },
  { hull: (r) => bathyarch.slipwayHull(r, { hull: grey, deck: rust }) }
);

// Three gantries: iron legs with rust collars, an iron beam, an amber
// trolley on a black cable, and the worklight along the beam.
for (const index of [0, 1, 2])
  slipwayGantry(
    root,
    { beam: grey, trolley: amber, cable: black, worklight: lampM },
    { index, leg: bathyarch.slipwayLeg(grey), ornament: bathyarch.slipwayBrace(rust) }
  );

// The head gate: two black pylons under a rust lintel.
slipwayHeadGate(root, rust, { pylon: bathyarch.slipwayPylon(black) });

// Two halls, the +z one first as the file writes it (starboard, `hall_s`).
bothSides((tag, sgn) =>
  bathyarch.slipwayHall(group(root, `hall_${tag}`), { black, grey, rust, amber, flood }, { sgn, cut })
);

const size = fitFootprint(root, L);
if (Math.abs(Math.max(size.x, size.z) - DRAWN) > 1e-3)
  throw new Error(
    `${root.name}: drawn ${Math.max(size.x, size.z).toFixed(4)} across; the facet rule was asked at ${DRAWN}`
  );

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^gantry_(leg|beam|trolley)/);
bathyarch.assetNumber(root, '034', {
  deck: { on: 'hall_roof', at: [39.5, 67.1], tall: 17 },
});

await exportGlb(root, 'slipway-bathyarch.glb', { trim: bathyarch.YARD_TRIM });
