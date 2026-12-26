/**
 * The wreck — 80 m of footprint, a Surface Age ore hauler with her back
 * broken (#2371). "Wrecks and dead pipelines → industry that stopped,
 * wherever it stopped" (docs/environments.md, "Environmental
 * Storytelling").
 *
 * "Industrial scrap (any biome) | env-wreck-hauler | 80 m | 14 m |
 * ≤ 2,400 | none" (docs/asset-prompts-3d.md, Block 4), under the
 * dead-works variant of ENV STYLE: a manufactured thing, "stopped long
 * ago: broken, listing, half buried, grown over", with no navy's palette,
 * grammar or markings, and nothing that reads as a live hull. Two
 * materials, 1,398 triangles, 13.65 m tall by 80 by 37.1 across by
 * intake's measure (`sizeM`), which takes `--footprint-m 80 --max-tris
 * 2400` for this row, over its default of 800.
 *
 * Authored as a formula: there is no export. She is drawn as the ship she
 * was, 88 m from transom to stem, and every figure in the comments below
 * is in that frame; the two sections are then posed, cut at the floor
 * (seabed.mjs `inter`) and held at the footprint by ×0.9106, so the file's
 * own figures are the comments' times that. What stands:
 *
 * - The after section, stations 0 to 32, in `structure_rib`: upright,
 *   listing to port and down by the stern, one closed skin whose break is
 *   a mouth turned in down the hold. On her deck a two-tier house under
 *   one sloped roof, the stump of a funnel open at the top, a hatch coaming and
 *   one cover askew on it.
 * - The forward section, stations 40 to 88, in `structure_rib`: on her
 *   starboard side with her deck to +z, swung off the after section's
 *   line. Eight web frames (seabed.mjs `hoop`) and twenty-six strakes of
 *   plate (`hexa`): two holds open in her deck with a bulkhead between
 *   them, four bays of her port side and two of its bilge gone, so the
 *   frames and two stringers show from above. The strake she lies on is
 *   under the floor and is not built.
 * - Between them, where stations 32 to 40 were: three plates and two
 *   lengths of frame flat on the floor.
 * - In `silt_drift`: six drifts, two along the after section's +z side
 *   and two along the forward one's, each turned to its section's
 *   heading, one in the break and one heaped under the stem; and thirteen crusts on her upper edges.
 *   The growth wears the silt's token because the cap is two materials.
 *
 * What keeps her from reading as a hull a player could meet: a surface
 * ship's box section and deckhouse where every navy's hull is a
 * submarine's, two pieces on two headings with one on her side, no
 * propeller, rudder, lamp or housing for one, and no emissive.
 * `contacts.mjs` lists no part that meets nothing.
 */
import { THREE, add, exportGlb } from '../kit.mjs';
import * as seabed from '../seabed.mjs';

const FOOTPRINT = 80;
const MAX_TRIS = 2400;

const steel = seabed.ground.structureRib();
const silt = seabed.ground.siltDrift();
const rnd = seabed.seeded(23711);

const wreck = new THREE.Group();
wreck.name = 'env_wreck_hauler';

// ---------------------------------------------------------------------------
// The ship she was, in her own frame: x from the transom at 0 to the stem
// at 88, y up from the keel, +z starboard. A box of a hull, 15 m in beam
// and 9 m from keel to deck over her whole midbody.
// ---------------------------------------------------------------------------
const DEPTH = 9;
const BEAM = 7.5;
const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
/** Half the beam at station `x`: pinched to the transom aft of 8 and to the stem forward of 70. */
const halfBeam = (x) =>
  x < 8
    ? lerp(5.4, BEAM, x / 8)
    : x <= 70
      ? BEAM
      : x <= 76
        ? lerp(BEAM, 6.3, (x - 70) / 6)
        : x <= 82
          ? lerp(6.3, 3.9, (x - 76) / 6)
          : lerp(3.9, 0.5, (x - 82) / 6);
/** The keel's height at `x`: a counter under the stern, a rise to the stem. */
const keel = (x) => (x < 8 ? lerp(2.6, 0, x / 8) : x > 76 ? lerp(0, 1.6, (x - 76) / 12) : 0);
/**
 * The section at `x`, six corners: keel to port and to starboard, the
 * starboard bilge, the starboard and port deck edges, the port bilge.
 * `inset` draws it that far inside the plate, toward the middle of the
 * section.
 */
function section(x, inset = 0) {
  const b = halfBeam(x);
  const k = keel(x);
  const corners = [
    [k, -0.62 * b],
    [k, 0.62 * b],
    [k + 2.2, b],
    [DEPTH, b],
    [DEPTH, -b],
    [k + 2.2, -b],
  ];
  const mid = (k + DEPTH) / 2;
  return corners.map(([y, z]) => {
    const d = Math.hypot(y - mid, z);
    const f = 1 - Math.min(0.8, inset / d);
    return [x, mid + (y - mid) * f, z * f];
  });
}
// The six strakes round a section, by the corner each starts at.
const BOTTOM = 0;
const BILGE_S = 1;
const SIDE_S = 2;
const DECK = 3;
const SIDE_P = 4;
const BILGE_P = 5;

const v3 = (p) => new THREE.Vector3(...p);
const lay = (name, geo, frame, mat = steel) => add(wreck, name, geo.applyMatrix4(frame), mat);
const toWorld = (frame, p) => v3(p).applyMatrix4(frame);
const pose = (at, [rx, ry, rz], about) =>
  new THREE.Matrix4()
    .compose(
      v3(at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YZX')),
      v3([1, 1, 1])
    )
    .multiply(new THREE.Matrix4().makeTranslation(-about[0], -about[1], -about[2]));

// ---------------------------------------------------------------------------
// The after section: transom to the break at station 32, a third of her.
// Upright, listing 15° to port and down 4° by the stern, 2.6 m into the
// floor. One closed skin: the hull's sections, then in at the break over a
// 0.6 m wall and 6 m back down the hold, so the break is a mouth. The
// break's corners stand at their own stations, 29.6 to 33.4, a torn edge.
// ---------------------------------------------------------------------------
const AFT = pose([-27, -2.6, -6.5], [-0.26, 0.3, 0.07], [16, 0, 0]);
{
  const TORN = [31.8, 33.4, 30.4, 32.6, 29.6, 32.9];
  const torn = (inset) => section(32, inset).map(([, y, z], i) => [TORN[i], y, z]);
  lay(
    'aft_hull',
    seabed.shaft([section(0), section(8), section(20), torn(0), torn(0.6), section(26, 0.6)], {
      wound: true,
    }),
    AFT
  );
  // The house: two tiers on the after deck, the upper one under a single
  // roof that slopes down to starboard; and the stump of a funnel, open at the top.
  const quad = (y, [x0, x1], [z0, z1]) => [
    [x0, y, z0],
    [x1, y, z0],
    [x1, y, z1],
    [x0, y, z1],
  ];
  lay(
    'house_lower',
    seabed.hexa(
      quad(DEPTH - 0.2, [2.5, 12.5], [-5.6, 5.6]),
      quad(DEPTH + 3.2, [2.5, 12.5], [-5.6, 5.6])
    ),
    AFT
  );
  lay(
    'house_upper',
    seabed.hexa(quad(DEPTH + 3.1, [3.6, 10.6], [-4.4, 4.0]), [
      [3.6, DEPTH + 6.4, -4.4],
      [10.6, DEPTH + 6.0, -4.4],
      [10.6, DEPTH + 4.3, 4.0],
      [3.6, DEPTH + 5.2, 4.0],
    ]),
    AFT
  );
  lay(
    'funnel_stump',
    seabed.pipe([6.4, DEPTH + 4.4, 0.6], [5.6, DEPTH + 9.2, -0.2], 1.5, 6, {
      open: ['b'],
      depth: 2.4,
    }),
    AFT
  );
  // A hatch coaming on the hold abaft the break, and one cover left askew on it.
  const coaming = (inset) => [
    [15 + inset, DEPTH + 0.5, -4.6 + inset],
    [27 - inset, DEPTH + 0.5, -4.6 + inset],
    [27 - inset, DEPTH + 0.5, 4.6 - inset],
    [15 + inset, DEPTH + 0.5, 4.6 - inset],
  ];
  lay('aft_coaming', seabed.hoop(coaming(0), coaming(0.9), 1.4, [0, 1, 0]), AFT);
  lay(
    'hatch_cover',
    seabed.hexa(
      [
        [14.2, DEPTH + 1.15, -5.4],
        [20.6, DEPTH + 1.15, -3.2],
        [19.0, DEPTH + 1.15, 3.0],
        [12.8, DEPTH + 1.15, 0.9],
      ],
      [
        [14.2, DEPTH + 1.7, -5.4],
        [20.6, DEPTH + 1.7, -3.2],
        [19.0, DEPTH + 1.7, 3.0],
        [12.8, DEPTH + 1.7, 0.9],
      ]
    ),
    AFT
  );
}

// ---------------------------------------------------------------------------
// The forward section: station 40 to the stem, over half of her, lying on
// her starboard side 1.8 m into the floor and swung 46° off the after
// section's line, her deck to +z. Built as she was built, frames and then
// plate, so that where plate is gone the frames show: a web frame every
// 6 m, and a strake of plate between two frames wherever one is listed.
// A midbody strake runs as many frames as its plate is whole for.
// ---------------------------------------------------------------------------
const FWD = pose([19, 6.2, 5], [1.43, -0.5, 0], [64, DEPTH / 2, 0]);
{
  const FRAMES = [40, 46, 52, 58, 64, 70, 76, 82];
  for (const x of FRAMES)
    lay(`frame_${x}`, seabed.hoop(section(x, 0.05), section(x, 1.25), 0.55, [1, 0, 0]), FWD);
  const strake = (name, panel, x0, x1) => {
    const [a, b] = [section(x0), section(x1)];
    const [ai, bi] = [section(x0, 0.32), section(x1, 0.32)];
    const q = (panel + 1) % 6;
    lay(
      name,
      seabed.hexa([a[panel], a[q], b[q], b[panel]], [ai[panel], ai[q], bi[q], bi[panel]]),
      FWD
    );
  };
  const PLATE = [
    // Her bottom, to −z, whole but for the first bay at the break.
    ['bottom_mid', BOTTOM, 46, 70],
    ['bottom_70', BOTTOM, 70, 76],
    ['bottom_76', BOTTOM, 76, 82],
    ['bottom_82', BOTTOM, 82, 88],
    // The starboard bilge, and the side she lies on from station 70
    // forward, where it turns in off the floor; its midbody strake is under
    // the floor whole and is not built.
    ['bilge_s_mid', BILGE_S, 40, 70],
    ['bilge_s_70', BILGE_S, 70, 76],
    ['bilge_s_76', BILGE_S, 76, 82],
    ['bilge_s_82', BILGE_S, 82, 88],
    ['side_s_70', SIDE_S, 70, 76],
    ['side_s_76', SIDE_S, 76, 82],
    ['side_s_82', SIDE_S, 82, 88],
    // Her deck, to +z: two holds open where their hatches were.
    ['deck_40', DECK, 40, 46],
    ['deck_52', DECK, 52, 58],
    ['deck_64', DECK, 64, 70],
    ['deck_70', DECK, 70, 76],
    ['deck_76', DECK, 76, 82],
    ['deck_82', DECK, 82, 88],
    // The port side, uppermost: four bays of it gone, and two of its bilge.
    ['side_p_46', SIDE_P, 46, 52],
    ['side_p_64', SIDE_P, 64, 70],
    ['side_p_76', SIDE_P, 76, 82],
    ['side_p_82', SIDE_P, 82, 88],
    ['bilge_p_46', BILGE_P, 46, 58],
    ['bilge_p_64', BILGE_P, 64, 70],
    ['bilge_p_70', BILGE_P, 70, 76],
    ['bilge_p_76', BILGE_P, 76, 82],
    ['bilge_p_82', BILGE_P, 82, 88],
  ];
  for (const row of PLATE) strake(...row);
  // A bulkhead between her two open holds, and two stringers along the
  // port side that the bare frames still hang from.
  lay('bulkhead_58', seabed.shaft([section(57.6, 0.3), section(58.4, 0.3)]), FWD);
  for (const [name, y] of [
    ['stringer_upper', 7.4],
    ['stringer_lower', 4.2],
  ])
    lay(
      name,
      seabed.girder([40.5, y, -BEAM + 0.5], [76, y, -halfBeam(76) + 0.5], 0.7, 0.9, {
        up: [0, 0, 1],
      }),
      FWD
    );
}

// ---------------------------------------------------------------------------
// What fell between the two: three plates and two lengths of frame on the
// floor where stations 32 to 40 were, each lying flat.
// ---------------------------------------------------------------------------
function fallen(name, [w, h, d], [x, z], bearing, tip = 0) {
  const m = new THREE.Matrix4().compose(
    v3([x, h / 2 + 0.05, z]),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, bearing, 0, 'YXZ')),
    v3([1, 1, 1])
  );
  const q = (y) => [
    [-w / 2, y, -d / 2],
    [w / 2, y, -d / 2],
    [w / 2, y, d / 2],
    [-w / 2, y, d / 2],
  ];
  add(wreck, name, seabed.hexa(q(-h / 2), q(h / 2)).applyMatrix4(m), steel);
}
fallen('plate_fallen_a', [6.5, 0.5, 4.6], [-7.5, 3.5], 0.5, 0.1);
fallen('plate_fallen_b', [5.2, 0.5, 3.4], [-4.5, -5.5], -0.7, -0.12);
fallen('plate_fallen_c', [4.2, 0.5, 3.0], [-9.5, -8.0], 1.2);
fallen('frame_fallen_a', [8.5, 0.9, 0.9], [-5.5, -1.2], 0.25, 0.05);
fallen('frame_fallen_b', [6.0, 0.9, 0.9], [-8.5, 7.0], -1.0);

// ---------------------------------------------------------------------------
// The silt, drifted against the +z side of both sections, each drift
// turned to its section's own heading so it lies along the hull, and into
// the break, and the growth on her upper edges. Both in `silt_drift`: the cap
// is two materials, so what has grown on her is the colour of what has
// settled on her, and reads as growth by its shape. Drawn from the stream
// in this order.
// ---------------------------------------------------------------------------
const floorOf = (frame, p) => {
  const w = toWorld(frame, p);
  return [w.x, w.z];
};
const heap = (name, opts) => add(wreck, name, seabed.drift(rnd, opts), silt);
heap('silt_aft_quarter', {
  at: floorOf(AFT, [8, 0, 8.2]),
  rx: 10.5,
  rz: 4.4,
  h: 3.8,
  n: 10,
  yaw: 0.3,
  lean: [1, -2.6],
});
heap('silt_aft_break', {
  at: floorOf(AFT, [25, 0, 8.4]),
  rx: 8.5,
  rz: 4.2,
  h: 3.2,
  n: 10,
  yaw: 0.3,
  lean: [-1, -2.4],
});
heap('silt_break', { at: [-7, -1], rx: 7.5, rz: 10, h: 2.0, n: 10, yaw: 0.3, lean: [0.5, -1] });
heap('silt_fwd_hold', {
  at: floorOf(FWD, [50, DEPTH + 1.6, 0]),
  rx: 10.5,
  rz: 4.6,
  h: 4.2,
  n: 10,
  yaw: -0.5,
  lean: [0, -2.6],
});
heap('silt_fwd_bow', {
  at: floorOf(FWD, [73, DEPTH + 1.4, 0]),
  rx: 11,
  rz: 4.4,
  h: 3.4,
  n: 10,
  yaw: -0.5,
  lean: [1, -2.4],
});
heap('silt_stem', {
  at: floorOf(FWD, [84.5, 4.5, 0]),
  rx: 5,
  rz: 6.4,
  h: 5.4,
  n: 8,
  yaw: -0.5,
  lean: [-0.8, 0],
});

/** A crust: a squashed polyhedron laid at a world point with its flat axis up, spun and tipped. */
function crust(name, shape, size, at, spin, tip = 0.15) {
  add(wreck, name, shape(), silt, [at.x, at.y, at.z], [tip, spin, -tip], size);
}
// On the forward section's upper edges: the port deck edge and the port
// bilge, where plate stands, and the heads of two bare frames.
const deckEdge = (x, lift = 0.1) => toWorld(FWD, [x, DEPTH - 0.6, -halfBeam(x) - lift]);
const bilgeEdge = (x, lift = 0.1) => toWorld(FWD, [x, keel(x) + 2.0, -halfBeam(x) - lift]);
crust('coral_01', seabed.ico, [2.3, 0.7, 1.7], deckEdge(48.5), 0.4);
crust('coral_02', seabed.octa, [1.8, 0.6, 1.4], bilgeEdge(50.5), 1.1);
crust('coral_03', seabed.octa, [1.5, 0.7, 1.2], deckEdge(58, -0.5), 2.0);
crust('coral_04', seabed.ico, [2.5, 0.8, 1.9], deckEdge(66.5), 0.9);
crust('coral_05', seabed.octa, [1.9, 0.6, 1.5], bilgeEdge(68), 2.6);
crust('coral_06', seabed.octa, [1.6, 0.6, 1.3], bilgeEdge(73.5), 0.2);
crust('coral_07', seabed.ico, [2.1, 0.7, 1.6], deckEdge(79), 1.7);
crust('coral_08', seabed.octa, [1.4, 0.5, 1.1], bilgeEdge(84.5), 0.7);
// On the after section: the house's high side, the funnel's lip, the
// starboard deck edge the list lifted.
crust('coral_09', seabed.ico, [2.2, 0.7, 1.7], toWorld(AFT, [5.2, DEPTH + 6.2, -3.6]), 0.3);
crust('coral_10', seabed.octa, [1.6, 0.6, 1.3], toWorld(AFT, [11.6, DEPTH + 3.3, 4.6]), 1.5);
crust('coral_11', seabed.octa, [1.7, 0.6, 1.3], toWorld(AFT, [22, DEPTH + 0.1, 6.9]), 2.2);
crust('coral_12', seabed.ico, [2.0, 0.6, 1.5], toWorld(AFT, [29.5, DEPTH + 0.1, 6.6]), 0.8);
crust('coral_13', seabed.octa, [1.3, 0.5, 1.0], toWorld(AFT, [5.4, DEPTH + 9.1, -1.5]), 1.9);

const { fit, buried } = seabed.inter(wreck, FOOTPRINT);
if (buried.length) throw new Error(`env_wreck_hauler: the floor took ${buried.join(', ')} whole`);
const t = seabed.tally(wreck);
const size = new THREE.Box3().setFromObject(wreck).getSize(new THREE.Vector3());
if (t.tris > MAX_TRIS)
  throw new Error(`env_wreck_hauler: ${t.tris} tris over the row's ${MAX_TRIS}`);
if (Math.abs(t.lowest) > 1e-4) throw new Error(`env_wreck_hauler: lowest vertex at ${t.lowest}`);
if ([...t.materials].sort().join() !== 'silt_drift,structure_rib')
  throw new Error(`env_wreck_hauler: materials ${[...t.materials]}`);
seabed.stand(wreck, FOOTPRINT, { drawn: FOOTPRINT });
console.log(
  `env_wreck_hauler: fit ×${fit.toFixed(4)}, ${size.x.toFixed(2)} by ${size.z.toFixed(2)} m, ` +
    `${size.y.toFixed(2)} m tall, ${t.tris} tris`
);
await exportGlb(wreck, 'env-wreck-hauler.glb');
