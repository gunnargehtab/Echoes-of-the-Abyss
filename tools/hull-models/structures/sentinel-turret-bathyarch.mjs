/**
 * The Sentinel Turret, Bathyarch Consortium — 120 m of footprint (2 ×
 * `radiusM` 60, packages/shared/src/structures.ts), SIG 12 idle.
 *
 * "Compact static-defence mount and barrel on a reinforced base. Nearly black
 * — an ambush predator, navigation marks only until it fires"
 * (docs/asset-prompts-3d.md, STRUCTURE — Sentinel Turret). One prompt block,
 * four scripts; the per-navy difference is docs/art-direction.md's.
 *
 * This is the one of the four that does not share the others' skeleton. The
 * Commune, the Directorate and the Order all grow the same mound, collar,
 * head and barrel; the Klaxon's approved turret is from an earlier authoring
 * pass and is a bolted raft under a riveted drum under a housing, with a
 * short thick gun on it. That is not a defect to be reconciled — it is the
 * navy's own language, "boxy, riveted, over-engineered rectangles and
 * cylinders" — so the port keeps it and the vocabulary stays its own.
 *
 * A port of the approved export
 * (docs/concept-art/models/sentinel-turret-bathyarch.glb at 0522b01~1), part
 * for part in its order, every number the export's own (#639 — the first
 * port, #553, moved 30 of 30 parts, and widened the glacis by half again to
 * keep the lamp in the open; that was a decision, this reverts it, and the
 * lamp is in the open regardless). A frustum of a raft with a foot and a bolt
 * on each diagonal; a nine-facet drum under a five-by-twelve ring, six
 * five-by-four rivets from 0.2 rad round, a patch; the housing, glacis and
 * roof patch; the gun; the feed pipe stood between two points; and the lamp,
 * a six-by-four sphere on its bracket, which is the whole resting light of
 * SIG 12.
 *
 * One pass over the export, and it is this file's only departure from it
 * (#645, off #540 Phase 6): the gun and the glacis are turned the way their
 * own numbers say. The export put every part of the gun at a round distance
 * out along `BEARING` and turned each tube `[π/2 − 0.06, BEARING, 0]`, and
 * three's XYZ order yaws before it lays the tube down, so breech, jacket,
 * barrel and brake lay parallel to +Z each on its own axis, the brake 17 m
 * off the barrel's at 120 m; the glacis, turned the same way, was rolled
 * 0.16 rad out of the housing's plane. `heavyBarrel` now lays every tube
 * along one axis through the breech's centre and the brake's, both where
 * the export has them, so the gun droops the 0.055 rad its own centres
 * step, and the barrel and the jacket come onto that axis by 0.17 m and
 * 0.44 m; `turretHouse` pitches the glacis about its own beam; and the one
 * lamp, a third of which the gun on its axis would otherwise cover, steps
 * 3.1 m outboard with its bracket (the note at `baseLamp` below). The port
 * carried the stagger (#639) because a port must; this is the pass it
 * deferred it to. `node tools/hull-models/diff.mjs sentinel-turret-bathyarch
 * 0522b01~1` lists those eight parts — five tubes, the glacis, the lamp and
 * its bracket — and nothing else: 30 parts, 796 triangles, one uniform
 * scale, one shift. (The tool's default revision is the parent of the last
 * commit that touched the file, which here is the first port's file rather
 * than the export; name `0522b01~1` to read against the approved binary.)
 *
 * THE FRAME is the one every turret here keeps: metre-true at 120 m with the
 * muzzle on +X, which is what the bake and the runtime canonicalise a Z-long
 * export to (see sentinel-turret-hadron.mjs). Drawn along Z, `DRAWN` units
 * long by three's `Box3.setFromObject` — over the 3.9348 of its vertices by
 * the turned tubes' boxes, which is why the figure moved from 3.8894 when
 * the tubes turned onto the bearing — the ground at y = 0. Every number
 * below is the export's, through kit.mjs `drawn`.
 *
 * FACETS (#919). The counts in the paragraphs above are the export's; the
 * Klaxon's rule is one facet edge of 2.5 m (docs/asset-prompts-3d.md Block 2c; bathyarch.mjs `cut`), asked at this file's
 * scale, and the pass re-cut what was off it: the raft fourteen at 32 m,
 * where the export had eight; the mount drum fourteen at 21 m and its ring
 * fourteen on a tube of six, where they were nine and five by twelve; the
 * breech fourteen at 6.1 m, the jacket and brake twelve at 4.7–4.9 and the
 * barrel ten at 4, where all were eight, the recoil cylinder six as it was;
 * the six rivets and the work lamp orbs of six by three, where they were
 * five by four and six by four. `DRAWN` holds: no re-cut tube reaches past
 * the box the eight-sided ones measured. 30 parts and 796 triangles become
 * 30 and 904.
 *
 * PANELS (#919). The Klaxon's structure band is a median unlit part of
 * 2–5.5 m on a side from above (Block 2c; bathyarch.mjs `panels`), and this
 * turret read 10.2 m over 25 parts: a bare raft under a drum under a housing,
 * with nothing on the raft's top but the lamp's bracket. The pass dressed
 * the raft's top ring — the 6 m annulus between the drum's foot and the rim —
 * with four kerb posts of 1.8 m radius, three plates of the other two
 * finishes 3 by 3.7 m, and two dogged hatches of 2 m radius, each seated on
 * the raft under its station (bathyarch.mjs `deckPosts`, `deckPlates`,
 * `deckHatches`; kit.mjs `seat`), on the bearings the gun, its glacis and
 * the counterweight leave clear from above (the comment at the call says
 * which) — eleven parts of 2.3–12 m² in plan. The median reads 3.11 m over
 * 36. 30 parts and 904 triangles become 41 and 1,228; `DRAWN` holds, since
 * every fitting stands inside the raft's rim.
 */
import { THREE, drawn, metreTrue, exportGlb } from '../kit.mjs';
import * as bathyarch from '../factions/bathyarch.mjs';

const L = 120;
const DRAWN = 3.9425;
const BEARING = 0.5;
// The Klaxon's facet rule at this file's scale (bathyarch.mjs `cut`, #919):
// the builders are handed the export's units and the rule is a chord in
// metres.
const cut = bathyarch.cut(L / DRAWN);

// The three claddings were this turret's own `structureInk` until #888 —
// the hulls' hexes at 0.3/0.45, 0.3/0.52 and 0.1/0.75, an earlier pass's
// finish — and are `ink`'s now, the hulls' 0.25/0.85, 0.32/0.72 and
// 0.1/0.95, one value a name. The lamp is `amber_lamp` since #891 — the
// export's `work_lamp` was the token through and through, and on the
// navy's near-black base it is the navy's plain amber fixture (the module's
// `amberLamp` says what that moved) — at the export's 2.4.
const black = bathyarch.ink.hullBlack();
const grey = bathyarch.ink.ironGrey();
const rust = bathyarch.ink.oxideRust();
const work = bathyarch.ink.amberLamp(2.4);

const root = new THREE.Group();
root.name = 'bathyarch_sentinel_turret';

// The raft, its four feet and the bolt outboard of each.
bathyarch.anchoredRaft(
  root,
  { black, rust, grey },
  {
    at: [0, 0.175, 0],
    r: 1.05,
    rTop: 0.9,
    height: 0.35,
    foot: { radius: 1.05, size: [0.34, 0.2, 0.5] },
    bolt: { radius: 1.18, r: 0.05, height: 0.26 },
    cut,
  }
);

// The drum the housing turns on: ring, a rank of six rivets, one older patch.
bathyarch.mountDrum(
  root,
  { black, grey, rust },
  {
    at: [0, 0.6, 0],
    r: [0.62, 0.7],
    height: 0.5,
    ring: { r: 0.64, t: 0.06, y: 0.83 },
    rivets: { count: 6, from: 0.2, radius: 0.67, y: 0.6, r: 0.045 },
    patch: { size: [0.34, 0.3, 0.05], at: [-0.42, 0.58, 0.45], rot: [0, 0.85, 0] },
    cut,
  }
);

// The housing, its glacis, and the plate riveted over the roof — all trained
// with the gun.
bathyarch.turretHouse(
  root,
  { black, grey, rust },
  {
    bearing: BEARING,
    housing: { size: [0.85, 0.5, 0.95], at: [0, 1.08, 0] },
    glacis: { size: [0.8, 0.34, 0.3], along: 0.52, y: 1.05, pitch: -0.35 },
    roofPatch: { size: [0.4, 0.05, 0.5], at: [-0.15, 1.35, -0.1] },
  }
);

// A short thick gun on one axis — through the breech's centre and the
// brake's, both the export's own, so it droops 0.055 rad from breech to
// muzzle — and the counterweight that lets it train.
bathyarch.heavyBarrel(
  root,
  { black, grey, rust },
  {
    bearing: BEARING,
    breech: { r: [0.17, 0.2], length: 0.55, along: 0.55, y: 1.12 },
    barrel: { r: [0.11, 0.13], length: 2.3, along: 1.9 },
    jacket: { r: [0.145, 0.155], length: 0.7, along: 1.35 },
    brake: { r: [0.16, 0.14], length: 0.3, along: 3.05, y: 0.982 },
    recoil: { r: [0.06, 0.06], length: 0.9, along: 0.95, y: 0.93 },
    counterweight: { size: [0.45, 0.4, 0.35], along: -0.6, y: 1.05 },
    cut,
  }
);

// The feed, from the drum's foot up toward the housing.
bathyarch.feedPipe(root, rust, { from: [0.5, 0.4, -0.45], to: [0.2, 0.95, -0.25], r: 0.05, cut });

// The whole resting light budget: one work lamp on its bracket, on the raft
// where the top-down bake can see it — the approved turret's emissive map is
// this one lamp and nothing else. The export had it at (0.55, 0.42, 0.7),
// in the open only because the staggered tubes ran wide of it; the gun on
// its axis passes over that spot — the barrel most of all — and shaded a
// third of the lamp (5.9 m² facing up of the 8.4 the audit reads clear; a
// six-by-four sphere's plan is a hexagon). It stands 0.103 units — 3.1 m —
// outboard of there now, square off the gun's axis (2.74 m of that on x,
// which is the figure `diff.mjs` prints), over the raft's corner with its
// bracket under it, and the whole sphere faces up again.
bathyarch.baseLamp(
  root,
  { lampMat: work, black },
  {
    r: 0.06,
    at: [0.64, 0.42, 0.65],
    bracket: { at: [0.59, 0.32, 0.59], size: [0.08, 0.14, 0.06] },
    cut,
  }
);

// PANELS (#919, header): the raft's top ring dressed to the band — the
// 6 m annulus between the mount drum's foot (r 0.7) and the raft's rim
// (0.9), at r 0.78 — with four kerb posts, three plates and two dogged
// hatches, on the bearings the gun, the lamp and the counterweight leave
// clear from above. Bearings are the export's plan, `atan2(z, x)`, read
// off the bake's own raster (glb.mjs `topDown`) at r 0.78: the breech
// shades 0.9–1.2 and the glacis's corners 0.6 and 1.5–1.6, the lamp stands
// at 0.79 off the rim, and the counterweight's corners hang over 4.0–4.1
// and 4.4–4.5 — a post first set at 1.2 read nothing from above, one at
// 4.45 a third. So nothing stands between 0.55 and 1.75 or between 3.9 and
// 4.6. Every station is the export's, through `drawn`, as the feet are.
{
  const ring = (a) => drawn([0.78 * Math.cos(a), 0, 0.78 * Math.sin(a)]).at;
  bathyarch.deckPosts(root, grey, {
    on: 'base_raft',
    r: 0.06,
    h: 0.1,
    posts: [1.95, 2.95, 4.75, 5.75].map((a, i) => [`kerb_post_${i + 1}`, ring(a)]),
    cut,
  });
  bathyarch.deckPlates(root, { grey, rust }, {
    metre: DRAWN / L,
    on: 'base_raft',
    t: 0.012,
    plates: [
      ['raft_plate_1', 'rust', [0.1, 0.12], ring(2.45)],
      ['raft_plate_2', 'grey', [0.12, 0.1], ring(3.45)],
      ['raft_plate_3', 'rust', [0.1, 0.12], ring(5.25)],
    ],
  });
  bathyarch.deckHatches(
    root,
    { hatch: grey, wheel: rust },
    {
      on: 'base_raft',
      r: 0.065,
      h: 0.02,
      wheel: { R: 0.035, t: 0.007 },
      hatches: [
        ['raft_hatch_1', ring(6.05)],
        ['raft_hatch_2', ring(0.25)],
      ],
      cut,
    }
  );
}

metreTrue(root, L, { drawn: DRAWN });

// What it works with, and the number it is entered under (#2296).
bathyarch.workingYellow(root, /^barrel/);
bathyarch.assetNumber(root, '012', {
  deck: { on: 'turret_housing', at: [-24.8, -9.1], tall: 6, turn: -29 },
});

await exportGlb(root, 'sentinel-turret-bathyarch.glb', { trim: bathyarch.YARD_TRIM });
