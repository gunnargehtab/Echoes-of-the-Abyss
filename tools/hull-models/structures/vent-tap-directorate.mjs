/**
 * The Vent Tap, Abyssal Directorate — 180 m of footprint (2 × `radiusM` 90,
 * packages/shared/src/structures.ts), SIG 55 idle.
 *
 * "The power source, bolted to a hydrothermal vent on Thermal Vein ground and
 * never quiet ... A basalt chimney at the centre with a wellhead clamp and a
 * draw manifold over its mouth, four radial draw pipes running out to heat
 * exchangers on the corners, anchor feet into the scorched ground. Burning
 * bright: the vent's ember mouth under the manifold, floodlit working
 * platforms around the wellhead, lamps along every pipe run"
 * (docs/asset-prompts-3d.md, STRUCTURE — Vent Tap). One prompt block, four
 * scripts, and the per-navy difference is the exchanger alone.
 *
 * The chimney, the clamp, the manifold, the four arms and the eight floods
 * are the kit's `ventWellhead`, `ventDrawArm` and `wellheadFloods` — the
 * faction-neutral skeleton every navy bolts on the same way (#608) — in the
 * ships' finishes since #2258 (`hullSkins`): steel for the pipework, a violet
 * platform, crimson lamps and the gullet glow for the floods. The rock is black
 * under a name of its own, which is drawn darker (`ink.groundBlack`). What is
 * the Directorate's is the exchanger: a carapace alternating black and violet
 * arm to arm, its horn seam, three spines, four photophores and a horn claw,
 * from `factions/directorate.mjs`.
 *
 * THE LIGHT the top-down maps could not see. The export lit the sixteen
 * exchanger photophores at y 8 and 9, inside their carapace orbs — the
 * light audit named fourteen at nothing from above, and only `photophore_3`
 * on the first two arms ever showed, and that one because it hung in the
 * air past the shell's nose. They are the last lamps of each pipe run —
 * "lamps along every pipe run", one reading for all four navies, as the
 * Knights' `exchanger_seam` (#890 review, ruling 5) — so all sixteen stay
 * lit in `biolight_crimson` and every one now sits on its exchanger's upper
 * face: each rank keeps the file's stagger, 8 either side of the arm in
 * global z, and its stations along the arm, and `carapaceHead` seats each
 * stud on the built face under that station — a ray cast onto the shells
 * as they stand, not the ideal orb, whose faces lie inside it — laid to
 * that face's slope with its underside in the face's plane. The lift
 * along the face's normal moves every centre 0.17 to 0.23 m off its old
 * plan position. Two stations on each of the first two arms fall off the
 * carapace: `photophore_0` lands on the seam orb and sits there, at its
 * own station, 0.23 m from its old spot; `photophore_3` falls past the
 * nose over nothing and is the one stud drawn back along the arm, 5.2 m
 * in plan, to three quarters of the shell's reach at that beam. Every stud
 * shows from above, 4.1 to 4.4 m² each. A stud is a flat box on a convex
 * faceted shell, so where its station lies near a facet edge one corner
 * hangs over the neighbouring face, by up to 0.5 m; its centre and the
 * corners on its own face touch.
 *
 * The frame is the approved export's own: drawn 141.34 across by the measure
 * the bake takes — a yawed orb measures wider than its vertices (kit.mjs
 * `fitFootprint`) — and priced at 180 m by the table, so the root carries
 * that one scale, as hulls/sower.mjs does. By its vertices the approved file
 * was 1.3 longer on Z than on X — the photophores' global-z stagger, which
 * reached past the shells — and #608 expected intake to yaw it on that; by
 * the measure intake actually takes it is square, the four carapaces
 * setting every edge, and the approved bake did not yaw it. Neither does
 * this file, and since #890 seated the studs on the shells its vertices are
 * square too: 166.77 m on both axes at 180 m, the four anchor claws setting
 * every edge. The arms sit on the diagonals, 45° and every quarter turn
 * from it, as the approved file has them; 141.34 since the facet pass
 * re-cut the shells and claws whose boxes set it (`DRAWN`).
 *
 * FACETS (#919). The Directorate's rule is one facet edge of 2 m on the odd
 * lattice, five to fifteen (docs/asset-prompts-3d.md Block 2c;
 * directorate.mjs `cut`), asked at the fitted footprint's scale (`DRAWN`,
 * 1.274 m a unit) and settled on each part as pressed. The pass re-cut
 * what was off it, 51 of this file's 67 rings: the four carapaces, their
 * seams and the kit's five basalt lobes to fifteen round and seven down
 * (the file's 12 × 6, 8 × 6 and 8 × 6), the chimney ten to fifteen, the
 * apron, clamp and manifold sixteen to fifteen, the ember twelve to
 * fifteen — and from the kit's 11.5 to 12 in radius, the rim's own, since
 * inside a fifteen-sided rim the smaller lid rested on nothing (the
 * sweep named it 0.64 m clear) — the draw pipes eight to eleven at 3.3 m,
 * the risers eight to nine, the valve stems and platform legs six to five.
 * The twelve spines and four claws keep their five, the navy's section.
 * Triangles 2,800 → 3,996. `facets.mjs` names no ring here; the sweep
 * drops one pair, `wellhead_flood_2` on the manifold ring at exactly
 * 0.000 m, which its box test does not count (#746).
 *
 * WELLHEAD (#2195). The clamp's throat down to the chimney's lip, the
 * manifold's sleeve seated in it and the draw pipes run 6 m on into the
 * rock are the kit's (kit.mjs `ventWellhead`, `ventDrawArm`). No part
 * moves; 4,056 triangles become 4,146.
 */
import {
  THREE,
  exportGlb,
  radialSeries,
  ventWellhead,
  ventDrawArm,
  wellheadFloods,
  fitFootprint,
} from '../kit.mjs';
import * as directorate from '../factions/directorate.mjs';

const L = 180;
/** The plan's side as built: the exchangers' claws, box to box (kit.mjs `fitFootprint`). */
const DRAWN = 141.3357;
// The Directorate's facet rule at this file's scale (directorate.mjs `cut`,
// #919): the model is drawn 141.34 across and priced at 180 m, and the rule
// is a chord in metres. Asserted after the fit, since the fit is what sets
// the scale.
const cut = directorate.cut(L / DRAWN);
/** The kit's own lobe, pressed 14 × 6 × 10, so the rule reads it as laid (kit.mjs `ventWellhead`). */
const LOBE = [14, 6, 10];

// Two blacks of one colour: the shell's, which wears the ships' ribs at High,
// on the even carapaces and every spine, and the ground's, which wears none and
// is drawn darker, on the chimney, its lobes and the apron. Those are rock, and
// `wellhead_flood_0` throws its pool on them.
const { violet, black, horn, steel } = directorate.hullSkins();
const ground = directorate.ink.groundBlack();
const crimson = directorate.ink.biolightCrimson();
const gullet = directorate.ink.gulletGlow();

const root = new THREE.Group();
root.name = 'vent_tap_directorate';

// The rock in black, the clamp and the manifold in steel, the mouth a
// gullet — every round part on the rule's count at its own radius (kit.mjs
// `asked`, #919).
ventWellhead(
  root,
  { rock: ground, mouth: gullet, steel, clamp: steel },
  {
    chimney: { facets: cut.round },
    lobes: { size: LOBE, facets: () => cut.orb(1, { scale: LOBE }) },
    // The ember is the lid in the chimney's mouth: at the kit's 11.5 inside
    // the rule's fifteen-sided rim it rested on nothing, 0.64 m clear (the
    // sweep named it), so it is drawn at the rim's own 12, corner to corner,
    // as the Commune's tap draws its lid (vent-tap-pelagia.mjs).
    ember: { r: 12, facets: cut.round },
    apron: { facets: cut.round },
    clamp: { facets: cut.round },
    manifold: { facets: cut.round },
  }
);

// Four arms on the diagonals, each with a carapace on its end — black on the
// even arms, violet on the odd, as the plates alternate along a hull; the
// carapace's four photophores on its upper face, the run's last lamps (#890,
// the header).
radialSeries({ count: 4, phase: Math.PI / 4 }, (a, i) => {
  ventDrawArm(
    root,
    { rock: steel, steel, deck: violet, lamp: crimson, flood: gullet },
    {
      bearing: a,
      pipe: { facets: cut.round },
      riser: { facets: cut.round },
      // The kit's own valve and legs, asked for the rule's count (kit.mjs `ventDrawArm`, #919).
      valve: { at: 30, block: 6, stem: { r: 0.8, h: 6, y: 25, facets: cut.round } },
      legs: { spread: 6, r: [0.9, 1.1], h: 10, y: 2.5, facets: cut.round },
    }
  );
  directorate.carapaceHead(
    root,
    { skin: i % 2 ? violet : black, black, horn, crimson },
    {
      cut,
      bearing: a,
      at: 74,
      carapace: { y: 5, r: [15, 8, 12] },
      seam: { at: 62, y: 5, r: [4, 7.5, 11] },
      spines: { from: -6, pitch: 6, y: 14, r: 1.2, lengths: [8, 10, 12], stagger: [-3, 4, -3], rake: -0.3 },
      photophores: { from: -8, pitch: 5.5, count: 4, stagger: 8, size: 1.6, h: 0.5 },
      claw: { at: 88, y: 0, r: 2.4, length: 16, raise: 0.8 },
    }
  );
});

// Eight floods round the manifold — with the platform floods and the mouth,
// the "burning bright" of a structure at SIG 55, in the gullet's glow.
wellheadFloods(root, gullet);

const size = fitFootprint(root, L);
if (Math.abs(Math.max(size.x, size.z) - DRAWN) > 1e-3)
  throw new Error(`${root.name}: drawn ${Math.max(size.x, size.z)}, DRAWN says ${DRAWN}`);
await exportGlb(root, 'vent-tap-directorate.glb');
