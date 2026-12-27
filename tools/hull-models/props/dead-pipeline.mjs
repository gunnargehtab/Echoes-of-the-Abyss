/**
 * The dead pipeline — 70 m of footprint, one run of large pipe on its
 * saddles, parted (#2371). "Wrecks and dead pipelines → industry that
 * stopped, wherever it stopped" (docs/environments.md, "Environmental
 * Storytelling").
 *
 * "Industrial scrap (any biome) | env-dead-pipeline | 70 m | 6 m |
 * ≤ 1,000 | none" (docs/asset-prompts-3d.md, Block 4), under the
 * dead-works variant of ENV STYLE. Two materials, 660 triangles, 5.88 m
 * tall by 70 by 17.2 across by intake's measure (`sizeM`), which takes
 * `--footprint-m 70 --max-tris 1000` for this row.
 *
 * Authored as a formula: there is no export. Drawn at its size and held
 * at the footprint by ×1.0039 after the floor's cut (seabed.mjs `inter`),
 * so the comments' figures are the file's to that factor. The run is on
 * x. What stands, in `structure_rib`:
 *
 * - `pipe_standing`: 22.6 m on two saddles, an open mouth at the −x end
 *   of the file and another at the parted joint.
 * - `pipe_dropped`: its −x end off the joint and down on the floor to
 *   starboard of the line, its +x end still carried. The saddle that
 *   held the dropped end lies on its side to port.
 * - `pipe_sinking`: from the joint down into the floor, veering to port;
 *   its two saddles went down with it, the further one to its cheeks, its
 *   footing under the floor whole and out of the file.
 * - Four flanges, one at each mouth's lip and one at the standing joint.
 *
 * And five drifts in `silt_drift`, one closed over the sunk end.
 *
 * Two of these laid end to end read as one line that broke: the file
 * begins on an open standing mouth at x −35, 3.5 m up, and ends under
 * silt at x +35, so the next one's mouth stands past this one's burial.
 * No lamp, valve wheel or marking; no emissive. `contacts.mjs` lists no
 * part that meets nothing.
 */
import { THREE, add, exportGlb } from '../kit.mjs';
import * as seabed from '../seabed.mjs';

const FOOTPRINT = 70;
const MAX_TRIS = 1000;

const steel = seabed.ground.structureRib();
const silt = seabed.ground.siltDrift();
const rnd = seabed.seeded(2371);

const line = new THREE.Group();
line.name = 'env_dead_pipeline';

// The pipe: eight-sided, 4.2 m across its corners, its axis 3.5 m over the
// floor where a saddle still carries it.
const R = 2.1;
const N = 8;
const H = 3.5;
const FLAT = R * Math.cos(Math.PI / N);

const v3 = (p) => new THREE.Vector3(...p);
/** A point `d` metres along the run from `a` toward `b`. */
const along = (a, b, d) =>
  v3(a)
    .addScaledVector(v3(b).sub(v3(a)).normalize(), d)
    .toArray();

/** A flange: a short closed drum round the pipe, `d` metres along the run from `a`. */
function flange(name, a, b, d, { r = R + 0.45, len = 0.7 } = {}) {
  add(line, name, seabed.pipe(along(a, b, d - len / 2), along(a, b, d + len / 2), r, N), steel);
}

/**
 * A saddle: a footing 5.6 m across the run and 2.4 m along it, tapered to
 * its top 1.6 m up, and two cheeks to 3.7 m that the pipe lies between.
 * Built about the origin with the run on x, then turned (`rot`, an XYZ
 * Euler) and set down at `at`; one sunk past its footing is cut at the
 * floor with everything else.
 */
function saddle(name, at, rot = [0, 0, 0]) {
  const m = new THREE.Matrix4().compose(
    v3(at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(1, 1, 1)
  );
  const quad = (y, hx, hz, z0 = 0) => [
    [-hx, y, z0 - hz],
    [hx, y, z0 - hz],
    [hx, y, z0 + hz],
    [-hx, y, z0 + hz],
  ];
  const parts = [
    ['foot', seabed.hexa(quad(0, 1.2, 2.8), quad(1.6, 0.95, 2.6))],
    ['cheek_p', seabed.hexa(quad(1.5, 0.95, 0.45, -2.25), quad(3.7, 0.7, 0.3, -2.3))],
    ['cheek_s', seabed.hexa(quad(1.5, 0.95, 0.45, 2.25), quad(3.7, 0.7, 0.3, 2.3))],
  ];
  for (const [part, geo] of parts) add(line, `${name}_${part}`, geo.applyMatrix4(m), steel);
}

// ---------------------------------------------------------------------------
// The standing length: an open mouth at the −x end of the run, two saddles,
// and the parted joint at its +x end, open too.
// ---------------------------------------------------------------------------
const S1 = [
  [-35, H, 0],
  [-12.4, H, 0],
];
add(line, 'pipe_standing', seabed.pipe(...S1, R, N, { open: ['a', 'b'] }), steel);
flange('flange_mouth', ...S1, 1.0);
flange('flange_parted_a', ...S1, 22.6 - 0.9);
saddle('saddle_1', [-29, 0, 0]);
saddle('saddle_2', [-17.5, 0, 0]);

// ---------------------------------------------------------------------------
// The dropped length: its −x end off the joint and down on the floor, 1.7 m
// to starboard of the line, its +x end still in a saddle. The saddle that
// carried the dropped end lies on its side to port of where it stood.
// ---------------------------------------------------------------------------
const S2 = [
  [-10.2, FLAT + 0.1, 2.7],
  [9.7, H - 0.15, 0.25],
];
add(line, 'pipe_dropped', seabed.pipe(...S2, R, N, { open: ['a'] }), steel);
flange('flange_parted_b', ...S2, 0.9);
saddle('saddle_3', [6.2, 0, 0.3]);
saddle('saddle_fallen', [-6.5, 1.9, -6.2], [1.42, 0.5, 0.12]);

// ---------------------------------------------------------------------------
// The sinking length: from the joint over the third saddle down into the
// floor, 2.4 m to port by the time the silt closes over it. Its two saddles
// went down with it, the further one to its cheeks.
// ---------------------------------------------------------------------------
const S3 = [
  [9.9, H - 0.2, 0.25],
  [32.5, -1.6, -2.4],
];
add(line, 'pipe_sinking', seabed.pipe(...S3, R, N), steel);
flange('flange_joint', ...S3, 0.15, { r: R + 0.55, len: 1.3 });
const drop = (x) => S3[0][1] + ((x - S3[0][0]) * (S3[1][1] - S3[0][1])) / (S3[1][0] - S3[0][0]);
const veer = (x) => S3[0][2] + ((x - S3[0][0]) * (S3[1][2] - S3[0][2])) / (S3[1][0] - S3[0][0]);
const pitch = Math.atan2(S3[1][1] - S3[0][1], S3[1][0] - S3[0][0]);
for (const [name, x, roll] of [
  ['saddle_4', 16.5, 0.06],
  ['saddle_5', 24.5, -0.11],
])
  saddle(name, [x, drop(x) - H + 0.1, veer(x)], [roll, -0.1, pitch]);

// ---------------------------------------------------------------------------
// The silt: over the sunk end, against the dropped end, against the fallen
// saddle, and banked on the first saddle's −z side. Drawn from the stream
// in this order.
// ---------------------------------------------------------------------------
add(
  line,
  'silt_end',
  seabed.drift(rnd, { at: [30.2, -2.2], rx: 5.2, rz: 4.6, h: 2.7, lean: [0.6, 0.3], yaw: 0.1 }),
  silt
);
add(
  line,
  'silt_dropped',
  seabed.drift(rnd, { at: [-10.8, 4.7], rx: 3.4, rz: 2.6, h: 1.5, lean: [0.5, -0.6], yaw: -0.3 }),
  silt
);
add(
  line,
  'silt_fallen',
  seabed.drift(rnd, { at: [-6.2, -7.4], rx: 3.2, rz: 2.0, h: 1.3, lean: [0, 0.5], yaw: 0.5 }),
  silt
);
add(
  line,
  'silt_saddle',
  seabed.drift(rnd, { at: [-29.3, -3.4], rx: 3.0, rz: 2.2, h: 1.4, lean: [0.2, 0.7] }),
  silt
);
add(
  line,
  'silt_sunk',
  seabed.drift(rnd, { at: [23.6, 2.2], rx: 3.6, rz: 2.4, h: 1.2, lean: [0.2, -0.8], yaw: -0.2 }),
  silt
);

const { fit, buried } = seabed.inter(line, FOOTPRINT);
if (buried.join() !== 'saddle_5_foot')
  throw new Error(`env_dead_pipeline: the floor took ${buried.join(', ') || 'nothing'} whole`);
const t = seabed.tally(line);
const size = new THREE.Box3().setFromObject(line).getSize(new THREE.Vector3());
if (t.tris > MAX_TRIS)
  throw new Error(`env_dead_pipeline: ${t.tris} tris over the row's ${MAX_TRIS}`);
if (Math.abs(t.lowest) > 1e-4) throw new Error(`env_dead_pipeline: lowest vertex at ${t.lowest}`);
if ([...t.materials].sort().join() !== 'silt_drift,structure_rib')
  throw new Error(`env_dead_pipeline: materials ${[...t.materials]}`);
seabed.stand(line, FOOTPRINT, { drawn: FOOTPRINT });
console.log(
  `env_dead_pipeline: fit ×${fit.toFixed(4)}, ${size.x.toFixed(2)} by ${size.z.toFixed(2)} m, ` +
    `${size.y.toFixed(2)} m tall, ${t.tris} tris`
);
await exportGlb(line, 'env-dead-pipeline.glb');
