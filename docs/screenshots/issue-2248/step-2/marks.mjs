/**
 * How much of each light shows from the target's cameras (#2268): the fourteen committed models
 * beside the same files at a revision.
 *
 *   node docs/screenshots/issue-2248/step-2/marks.mjs 871fc2e33
 *
 * ../step-1/held.mjs reads the light from straight above, where little stands in front of a lamp.
 * Here a ray runs from four points of every lit face that looks at the eye, 250 m off at
 * ../capture.mjs's angles, and a point shows when no other part is in its way. A rank of three
 * points is one mark. Printed are the marks that showed 40 % or more and show under 20 % now, with
 * the parts in front of them, and then the fleet's mean over every lit part.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlb } from '../../../../tools/hull-models/glb.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const rev = process.argv[2];
if (!rev) throw new Error('usage: marks.mjs <revision>');
const HULLS = (
  'light-scout corvette cruiser harvester chorister acolyte precentor verger ' +
  'abyssal-submersible lure dredge thurible succentor treble'
).split(' ');
// Yaw and pitch in degrees. The bow is +x and the eye stands to starboard, +z, as in the frames.
const CAMERAS = { near: [0, 55], low: [38, 24], side: [0, 18] };
const EYE_M = 250;
// Where on a face the four rays start, as weights of its second and third corners.
const POINTS = [
  [1 / 3, 1 / 3],
  [0.15, 0.15],
  [0.7, 0.15],
  [0.15, 0.7],
];

const isLit = (part) => (part.finish?.emissive ?? []).some((c) => c > 0);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;
const markOf = (name) => name.replace(/_(mid|aft)$/, '');

/** Every face of a model as a corner, its two edges and the part it belongs to. */
function facesOf(parts) {
  const faces = [];
  parts.forEach(({ positions: v }, part) => {
    for (let i = 0; i < v.length; i += 9) {
      const at = [v[i], v[i + 1], v[i + 2]];
      const e1 = sub([v[i + 3], v[i + 4], v[i + 5]], at);
      const e2 = sub([v[i + 6], v[i + 7], v[i + 8]], at);
      faces.push({ at, e1, e2, part });
    }
  });
  return faces;
}

/** The part nearest a point on its way to the eye, or -1: Moller and Trumbore's test. */
function blocker(faces, from, toward, far, own) {
  let nearest = far;
  let found = -1;
  for (const { at, e1, e2, part } of faces) {
    if (part === own) continue;
    const p = cross(toward, e2);
    const det = dot(e1, p);
    if (Math.abs(det) < 1e-10) continue;
    const s = sub(from, at);
    const u = dot(s, p) / det;
    if (u < 0 || u > 1) continue;
    const q = cross(s, e1);
    const w = dot(toward, q) / det;
    if (w < 0 || u + w > 1) continue;
    const away = dot(e2, q) / det;
    if (away > 1e-3 && away < nearest) [nearest, found] = [away, part];
  }
  return found;
}

/** For each lit part and camera, the share of it that shows, in per cent, and what hides the rest. */
function shown(parts) {
  const faces = facesOf(parts);
  const out = [];
  for (const [camera, degrees] of Object.entries(CAMERAS)) {
    const [yaw, pitch] = degrees.map((d) => (d * Math.PI) / 180);
    const eye = [
      EYE_M * Math.cos(pitch) * Math.sin(yaw),
      EYE_M * Math.sin(pitch),
      EYE_M * Math.cos(pitch) * Math.cos(yaw),
    ];
    parts.forEach((part, own) => {
      if (!isLit(part)) return;
      let area = 0;
      let seen = 0;
      const hiders = new Set();
      for (const { at, e1, e2 } of faces.filter((face) => face.part === own)) {
        const normal = cross(e1, e2);
        for (const [a, b] of POINTS) {
          const from = [0, 1, 2].map((k) => at[k] + a * e1[k] + b * e2[k]);
          const way = sub(eye, from);
          const far = Math.hypot(...way);
          const toward = way.map((c) => c / far);
          const facing = dot(normal, toward);
          if (facing <= 0) continue;
          area += facing;
          const hit = blocker(faces, from, toward, far, own);
          if (hit < 0) seen += facing;
          else hiders.add(parts[hit].name);
        }
      }
      if (area > 0) out.push({ camera, name: part.name, share: (100 * seen) / area, hiders });
    });
  }
  return out;
}

const scratch = mkdtempSync(join(tmpdir(), 'marks-'));
const fleet = Object.fromEntries(Object.keys(CAMERAS).map((c) => [c, { was: [], now: [] }]));
for (const hull of HULLS) {
  const file = `docs/concept-art/models/${hull}-directorate.glb`;
  const old = join(scratch, `${hull}.glb`);
  writeFileSync(
    old,
    execFileSync('git', ['show', `${rev}:${file}`], { cwd: root, maxBuffer: 1 << 28 })
  );
  const was = shown(readGlb(old).parts);
  const now = shown(readGlb(join(root, file)).parts);
  for (const camera of Object.keys(CAMERAS)) {
    const of = (list, mark) =>
      list.filter((l) => l.camera === camera && (!mark || markOf(l.name) === mark));
    fleet[camera].was.push(...of(was).map((l) => l.share));
    fleet[camera].now.push(...of(now).map((l) => l.share));
    for (const mark of new Set(of(now).map((l) => markOf(l.name)))) {
      if (!of(was, mark).length) continue;
      const [before, after] = [was, now].map((list) => mean(of(list, mark).map((l) => l.share)));
      if (before < 40 || after >= 20) continue;
      const hiders = new Set(of(now, mark).flatMap((l) => [...l.hiders]));
      console.log(
        `${hull} ${mark} from ${camera}: ${before.toFixed(0)} % to ${after.toFixed(0)} %, ` +
          `behind ${[...hiders].join(', ')}`
      );
    }
  }
}
for (const [camera, { was, now }] of Object.entries(fleet))
  console.log(
    `the fleet from ${camera}: ${mean(was).toFixed(1)} % to ${mean(now).toFixed(1)} % of a lit part, ` +
      `over ${now.length} parts`
  );
rmSync(scratch, { recursive: true });
