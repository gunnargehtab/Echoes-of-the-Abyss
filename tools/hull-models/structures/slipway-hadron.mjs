/**
 * The Slipway, Hadron Knights — 340 m of footprint (2 × `radiusM` 170,
 * packages/shared/src/structures.ts; tools/hull-maps/models.mjs), SIG 30 idle.
 *
 * "The second yard, the rung — a longer hall than the Foundry (340 m to its
 * 320) with the slip cut through its whole length and open at both ends, so
 * a hull is laid at the head gate, walked down the line under three
 * gantries, and launched out of the mouth ... Two halls flank the slip, each
 * grown in the navy's own architecture; a keel on blocks two thirds down
 * the slip. Dim at rest: the line lights along the slip floor, the gantry
 * working lights and the launch sill" (docs/asset-prompts-3d.md, STRUCTURE
 * — Slipway). One prompt block, four scripts, and the per-navy difference
 * is the hull on the blocks, the posts and the two halls.
 *
 * A port of the approved export (docs/concept-art/models/slipway-hadron.glb
 * at f7cce0f) — an r169 export, 82 parts, 1,016 triangles — part for part
 * in its order, every number the export's own, read off parts.mjs. The bed,
 * the three gantry frames and the head gate are the kit's `slipwayBed`,
 * `slipwayGantry` and `slipwayHeadGate` — the faction-neutral skeleton all
 * four files share (#652, after the Vent Tap's #608) — in the Order's
 * `ink`, the file's lamps to the value with no emissive strength written, and
 * the ships' own claddings since #2258: alloy for the slab and the beams,
 * indigo for the slip's floor, the blocks and the trolleys, the resonance
 * node for the line and the sill, the crystal seam for the worklights. The
 * file had the slab indigo. What is the Order's
 * comes from `factions/hadron.mjs`: a spar of a hull on the blocks (the
 * blade every Order hull is), pyramids for posts — alloy legs with crystal
 * finials, taller alloy pylons under a crystal lintel — and the blade hall:
 * an alloy spar laid on its side with an indigo crest, five crystal spines on
 * lit seams, a lit lip, four indigo buttresses. The file had the hall indigo,
 * and the crest and the buttresses alloy (`slipwayHall`).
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
 *   `gantry_leg_p`, `gantry_finial_p`, `head_pylon_p` and the `hall_p`
 *   frame all sit at +z, which is starboard, and are written `_s`; their
 *   `_s` twins at −z are written `_p`. Every buffer stays where it is and
 *   in the file's order — the +z part of every pair is still written
 *   before the −z one — and only the names turn; nothing is mirrored.
 *   `diff.mjs` matches by name, so it lists those sixteen parts as moved
 *   by the width of the slip; that is the relabel and the whole of it.
 * - The slab is an un-centred extrusion, its lower chamfer at −2 and its
 *   top at +7 about a node at −8 (kit.mjs `slipwayBed`).
 * - The buttresses reach outward from each hall, so the −z hall's four are
 *   drawn with the reach negated — their own buffers, as the file has them.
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
 * PANELS (#919). The median unlit part from above read 4.24 m on a side
 * over fifty-four, a crystal spine, against the structures' band of
 * 5.5–16 (docs/asset-prompts-3d.md Block 2c; hadron.mjs `ceramicSeams`,
 * "Panels"): thirty-one parts under 30 m² — the spines, the posts, the
 * finials, the trolleys and the lesser keel blocks — against twenty-three
 * over, on two halls of 8,000 m² each whose backs were bare. Sixteen seams
 * across the halls, indigo on alloy since #2258, eight a hall (`slipwayHall`
 * `panelSeams`), each 2.6 units wide standing 0.8 proud and laid on the
 * blade under it, at x ±25 and ±75 between the spines: one from the
 * slip-side edge to half a unit short of the crest and one from the crest
 * to the outer edge. They show 32.5–35.8 m² each, so the median lands on a
 * seam at 5.70 m over seventy; no part moved, no lamp's plan changed, and
 * the footprint is what it was. 82 parts and 1,016 triangles become 98
 * and 1,208.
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
import * as hadron from '../factions/hadron.mjs';

const L = 340;

const shadow = hadron.ink.satinIndigo();
const node = hadron.ink.resonanceNode();
const alloy = hadron.ink.satinAlloy();
const crystal = hadron.ink.satinCrystal();
const seam = hadron.ink.crystalSeam();

const root = new THREE.Group();
root.name = 'slipway_hadron';

// The bed: an alloy slab, shadow floor and keel blocks, the line in the node's
// violet, and the Order's alloy spar on the blocks under a shadow deck.
slipwayBed(
  root,
  { slab: alloy, floor: shadow, line: node, keel: shadow },
  { hull: (r) => hadron.slipwayHull(r, { hull: alloy, deck: shadow }) }
);

// Three gantries: pyramid legs with crystal finials, an alloy beam, a
// shadow trolley on a shadow cable, and the worklight as a lit seam.
for (const index of [0, 1, 2])
  slipwayGantry(
    root,
    { beam: alloy, trolley: shadow, cable: shadow, worklight: seam },
    { index, leg: hadron.slipwayLeg(alloy), ornament: hadron.slipwayFinial(crystal) }
  );

// The head gate: two alloy pyramids under a crystal lintel.
slipwayHeadGate(root, crystal, { pylon: hadron.slipwayPylon(alloy) });

// Two halls, the +z one first as the file writes it (starboard, `hall_s`),
// each with the panel pass's eight seams across its back (PANELS, the header).
bothSides((tag, sgn) =>
  hadron.slipwayHall(
    group(root, `hall_${tag}`),
    { shadow, alloy, crystal, seam },
    {
      sgn,
      panelSeams: {
        stations: [-75, -25, 25, 75],
        w: 2.6,
        h: 0.8,
        inboard: [35.7, 49.0],
        outboard: [59.0, 72.3],
      },
    }
  )
);

fitFootprint(root, L);
await exportGlb(root, 'slipway-hadron.glb');
