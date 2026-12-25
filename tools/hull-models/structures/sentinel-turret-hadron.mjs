/**
 * The Sentinel Turret, Hadron Knights — 120 m of footprint (2 × `radiusM` 60,
 * packages/shared/src/structures.ts), SIG 12 idle.
 *
 * "Compact static-defence mount and barrel on a reinforced base. Nearly black
 * — an ambush predator, navigation marks only until it fires"
 * (docs/asset-prompts-3d.md, STRUCTURE — Sentinel Turret). The per-navy
 * difference is docs/art-direction.md's, not a fourfold block's: one prompt,
 * four scripts.
 *
 * The Order's is the one that reads as an *instrument* — an exact bilateral
 * emplacement, a crested head, and a straight vaned rail instead of a tube.
 *
 * A port of the approved export
 * (docs/concept-art/models/sentinel-turret-hadron.glb at 0522b01~1), part for
 * part in its order, every number the export's own (#639 — the first port,
 * #553, reproportioned it: 27 of 27 parts moved and the scale came out 7 %
 * apart across the axes). A twelve-facet frustum turned an eighth on its
 * node, under a twelve-facet collar; six skirt blades that are four-sided
 * pyramids stood off one anchor circle; two six-facet recoil struts; a
 * `turret_head` node at 2.6 carrying a six-facet frustum of a wedge squeezed
 * to 0.8 across, a visor box and a pyramid crest, and inside it a
 * `barrel_group` pitched 0.12 with the rail's two bars, a crystal vane each
 * side, a pyramid tip and a four-by-two orb of a pip; four such orbs
 * for marks; two six-facet feed pipes and two capsules for magazines. Where
 * the export is odd the script is odd with it: the third pair of blades has
 * its `_r` at the export's -x, and the pods are a later three's
 * `CapsuleGeometry`, degenerate pole fans and all (kit.mjs `capsule`).
 *
 * THE FRAME is the one every turret here keeps: metre-true at 120 m with the
 * muzzle on +X, which is what the bake and the runtime both canonicalise a
 * Z-long export to (rosterModels.ts yaws when the raw Z extent exceeds X,
 * then scales the long axis to the design size). Drawn along Z, `DRAWN`
 * units long by the measure those two take — three's `Box3.setFromObject`,
 * each part's box through its node, and the turned frustum's box overhangs
 * its vertices by a third, which is why the approved bake reported ×10.242
 * against a vertex length of 10.482 (×10.239 since #919, FACETS below) — the ground at y = 0. Every number below
 * is the export's, through kit.mjs `drawn`; `metreTrue` measures the same
 * way, so intake reports ×1.000 and the maps land where the approved
 * export's did.
 *
 * LAMPS THAT FLOAT (#907, from #894's measure). All four marks rested on
 * nothing: the file hung `nav_mark_fore_r` and `_l` 1.4 m off the first
 * skirt blades and 3 m off the frustum's flank at 120 m, and
 * `nav_mark_aft_r` and `_l` at the frustum's rim height, 6 m outside it,
 * over the ammo pods' after ends. Each is a bud on the frustum now, seated
 * on the nearest of its facets from its own station and sunk half its
 * radius (`navMarks` `on`, kit.mjs `seat`): the fore pair on the flank at
 * bearing 27°, 2 m in from where it hung, at the foot of the first blades
 * and 1.1 m from them; the aft pair on the flank at −50°, 4.3 m in, a
 * third of a unit under the rim, 4.9 m inboard of the pods and clear of
 * them from above. "Flat on an upward face": the flank rises 56° and each
 * mark shows 1.6 m² from above. Same names, radius and material; `diff.mjs
 * sentinel-turret-hadron` lists the four and no other part.
 *
 * FACETS (#919). The counts in the paragraph above are the pass's, not the
 * export's (docs/asset-prompts-3d.md Block 2c; hadron.mjs `cut`): the
 * collar twelve round on a tube of four, where the file had nine on five;
 * the recoil struts the Order's hexagonal rod, where it had five; the pip
 * and the four marks orbs of four by two, octahedra at 0.82 m, where it had
 * five by four; the pods ten round, where it had seven; and the frustum
 * twelve, where it had eight, still turned the file's eighth — which keeps
 * the turned box `DRAWN` measures and gives up the frustum's mirror, port
 * to starboard (hadron.mjs `emplacement`; the owner's call, #919 round
 * two). The four nav marks stand on that frustum's skin, so they moved
 * with it, 0.4 to 1.3 m, and no longer mirror port to starboard either.
 * One count did not move: the pods' caps keep three steps, a segment
 * over the rule's odd share of a half turn, which no capsule draws
 * (`magazine`). The pip is
 * the bow end of the same measure: an octahedron has a vertex on the axis
 * where the five-sided orb had a flat 0.004 short of it, so `DRAWN` is
 * 11.7204 where the export's was 11.7165, the scale ×10.239 where it was
 * ×10.242, and every part 0.03 % smaller — 4 cm on the 120 m. 27 parts and
 * 704 triangles become 27 and 708.
 *
 * PANELS (#919). The median unlit part from above read 4.48 m on a side
 * over twenty, a skirt blade, against the structures' band of 5.5–16
 * (docs/asset-prompts-3d.md Block 2c; hadron.mjs `facetPlates`, "Panels"),
 * on a frustum of 2,006 m² whose flank is facets and not plates. So the
 * facets are made to show — "cut in flat facets" (Block 2) — with a plate of
 * alloy on each: 10 m along the facet by 6.5 up its slope, 0.3
 * proud, its long side level, seated on the facet it faces from y 8.7 to
 * 14.3 of the 15.4 m flank — its foot 1.1–1.2 m clear of the fore marks
 * and the after one on facet 6, its head a metre under the rim. The frustum is turned the file's eighth
 * (FACETS above), so no facet has a mirror and the plates go on every one
 * nothing stands before, eight of the twelve: not facets 3, 4 and 7, where
 * an ammo pod or an aft mark stands on the flank, and not facet 8, which
 * the starboard pod's after end reaches. Seven show 37.4–37.6 m² each
 * and `mirror_plate_11`, under the rail, 21, so the median lands on a
 * plate at 6.12 m over twenty-eight; the plates ring the flank under the
 * collar and inside the base, so no part moved, no mark's plan changed,
 * and the plan is what it was. 27 parts and 708 triangles become 35 and
 * 804. A first cut yawed each plate the wrong way about its seat and six
 * climbed their facets past the rim (hull-reviewer, round one).
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 120;
const DRAWN = 11.7204;

// The Order's facet rule at this file's scale (hadron.mjs `cut`, #919): the
// builders are handed the export's units and the rule is a chord in metres.
const cut = hadron.cut(L / DRAWN);

// The claddings are the ships' own since #2258 (hadron.mjs `ink`). "Nearly
// black" (the block) was a dulled alloy of this turret's own until then,
// `alloy_dim`. The ships' alloy stands lower than that did: matte, it is drawn
// at 0.9 of the register the polished one topped, and it mirrors no light.
const shadow = hadron.ink.satinIndigo();
const steel = hadron.ink.satinSteel();
const alloy = hadron.ink.satinAlloy();
// The two emissive strengths are the approved export's own floats, not the
// round 0.8 and 0.9 they plainly started as: the file carries them through a
// float path, and a port types what the file has (#639 review, N1).
const crystal = hadron.ink.resonanceCrystalDim(0.800134217970087);
const navLight = hadron.ink.navLight(0.9002684359401738);

const root = new THREE.Group();
root.name = 'sentinel_turret_hadron';

// The emplacement: the frustum, its collar, and three mirrored pairs of skirt
// blades at 0.55, 1.5 and 2.45 rad round the anchor circle.
hadron.emplacement(
  root,
  { shadow, steel, alloy },
  {
    at: [0, 0.75, 0],
    yaw: Math.PI / 8,
    r: 3.2,
    rTop: 2.2,
    height: 1.5,
    collar: { r: 1.5, t: 0.18, y: 1.65 },
    cut,
    blades: {
      r: 0.2,
      anchor: [2.9, 0.55],
      lift: 0.55,
      seat: 0.35,
      each: [
        [0.55, 1.3],
        [1.5, 1.0],
        [2.45, 1.2],
      ],
    },
  }
);

// The recoil struts, then the head that trains: wedge, visor and the crest
// that makes the kind readable from above.
const head = hadron.gunHead(
  root,
  { shadow, steel, alloy },
  {
    at: [0, 2.6, 0],
    struts: { r: [0.08, 0.1], length: 1.5, at: [0.65, 2.55, 1.65], rot: [0.9, 0, 0.5] },
    wedge: { r: [1.15, 1.5], height: 1.4, scale: [1, 1, 0.8] },
    visor: { size: [1.9, 0.5, 1.3], at: [0, 0.55, 0.75], rot: [0.3, 0, 0] },
    crest: { r: 0.22, length: 2.2, at: [0, 1.5, -0.5], rot: [-0.35, 0, 0] },
  }
);

// The rail, hung off the head: one straight run, vaned in crystal, pip on
// the end.
hadron.railGun(
  head,
  { steel, alloy, vane: crystal, pip: navLight },
  {
    at: [0, 0.25, 0.6],
    pitch: -0.12,
    root: { size: [0.5, 0.6, 3], z: 1.5 },
    mid: { size: [0.32, 0.42, 2.8], z: 4.2 },
    vanes: { size: [0.1, 0.28, 2.2], x: 0.28, z: 4.1 },
    tip: { r: 0.24, length: 1.3, z: 6.2 },
    pip: { r: 0.08, z: 6.9 },
    cut,
  }
);

// The whole resting light budget: four marks on the emplacement, each a bud
// on the frustum's flank seated from the file's station (the header).
// Everything else stays dark until it fires.
hadron.navMarks(root, navLight, {
  r: 0.08,
  on: 'base_frustum',
  cut,
  marks: [
    ['fore', 2.6, 0.9, 1.4],
    ['aft', 1.9, 1.5, -2.2],
  ],
});

// Magazines abaft the emplacement, feeding up into the collar.
hadron.magazine(root, steel, {
  pipe: { r: [0.12, 0.15], length: 2.1, at: [1.4, 1.5, -0.9], rot: [0.2, 0, 0.5] },
  pods: { r: 0.5, waist: 1, at: [2.3, 0.7, -1.2], rot: [Math.PI / 2, 0, 0.3] },
  cut,
});

// Mirror plates on the frustum's facets (PANELS, the header): one on each
// of the twelve but the four a pod or an aft mark stands before, 10 by
// 6.5 m of alloy, seated on the facet it faces.
hadron.facetPlates(root, alloy, {
  name: 'mirror_plate',
  on: 'base_frustum',
  size: [0.977, 0.635],
  t: 0.03,
  rho: 2.5,
  y: 0.75 + 0.45,
  stations: 12,
  phase: Math.PI / 8,
  holes: [3, 4, 7, 8],
});

metreTrue(root, L, { drawn: DRAWN });
await exportGlb(root, 'sentinel-turret-hadron.glb');
