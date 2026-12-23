/**
 * What High draws on the Knights' hulls, read off the client's own code (#2255).
 *
 *   cd packages/frontend && node --import tsx --import ./test/support/viteAssets.mjs \
 *     ../../docs/screenshots/issue-2255/step-1/high.mjs 237d37798
 *
 * First the ground edge. A place on a facet should carry the line when it stands within the
 * line's half-width of a crease of that facet. The script asks at random places on every face
 * of the alloy and the crystal, two ways: as the client draws it (`groundEdges`), and as the
 * mock-up did, each triangle reading its own three sides. What is counted is area. A step under
 * 6 cm is counted as a crease here, so the Offertory reads a little short.
 *
 * Then the vertices and bytes of the twenty High templates, now and from the models at a
 * revision, whose finishes have no surface and no edge.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from '../../../../packages/frontend/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { Faction, UnitKind } from '../../../../packages/shared/dist/index.js';
import { bakeTransform } from '../../../../packages/frontend/src/game/bakeTransform.ts';
import {
  GROUND_EDGE_ATTRIBUTE,
  groundEdges,
} from '../../../../packages/frontend/src/game/groundEdge.ts';
import { NAVY_EDGES } from '../../../../packages/frontend/src/game/navySurfaces.generated.ts';
import { ACTIVE_PALETTE } from '../../../../packages/frontend/src/game/palette.ts';
import { buildTemplate, slugFor } from '../../../../packages/frontend/src/game/rosterModels.ts';

const rev = process.argv[2];
if (!rev) throw new Error('usage: high.mjs <revision>');
const HULLS = (
  'LightScout Corvette Harvester Chorister Cruiser Clarion Cantus Reciter Responsory Lance ' +
  'Tocsin Offertory Antiphon Herald AbyssalSubmersible Versicle Verger Acolyte Thurible Lure'
).split(' ');
const root = new URL('../../../../', import.meta.url);
const fileOf = (hull) =>
  `docs/concept-art/models/${slugFor({ unit: UnitKind[hull], faction: Faction.Hadron })}.glb`;
const parse = async (bytes) => {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(buffer, '')).scene;
};

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const key = (p) => p.map((v) => Math.round(v * 2000)).join();
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A part's area in reach of a crease, and how much of it each way leaves bare. */
function measure(geometry, rule) {
  const edged = groundEdges(geometry, rule);
  const [at, edge] = ['position', GROUND_EDGE_ATTRIBUTE].map((name) => edged.getAttribute(name));
  const corner = (i) => [at.getX(i), at.getY(i), at.getZ(i)];
  const faces = [];
  const met = new Map();
  for (let i = 0; i < at.count; i += 3) {
    const corners = [corner(i), corner(i + 1), corner(i + 2)];
    const n = cross(sub(corners[1], corners[0]), sub(corners[2], corners[0]));
    const size = Math.hypot(...n);
    if (size < 1e-9) continue;
    const face = { i, corners, area: size / 2, n: n.map((v) => v / size), sides: [], facet: null };
    face.facet = face;
    faces.push(face);
    for (let k = 0; k < 3; k++) {
      const [p, q] = [corners[(k + 1) % 3], corners[(k + 2) % 3]];
      const id = [key(p), key(q)].sort().join('|');
      if (key(p) === key(q)) continue;
      face.sides.push({ id, p, q });
      met.set(id, [...(met.get(id) ?? []), face]);
    }
  }
  const top = (face) => (face.facet === face ? face : top(face.facet));
  for (const [a, ...rest] of met.values())
    for (const b of rest) if (dot(a.n, b.n) > Math.cos(Math.PI / 180)) top(b).facet = top(a);
  const alike = Math.cos((rule.deg * Math.PI) / 180);
  const creases = new Map();
  for (const face of faces) {
    face.own = face.sides.filter(({ id, p }) => {
      const mates = met.get(id).filter((mate) => mate !== face);
      return (
        mates.length === 0 ||
        mates.some((mate) => {
          const middle = [0, 1, 2].map((k) => mate.corners.reduce((s, c) => s + c[k], 0) / 3);
          return dot(face.n, mate.n) <= alike && dot(sub(middle, p), face.n) < -1e-5;
        })
      );
    });
    creases.set(top(face), [...(creases.get(top(face)) ?? []), ...face.own]);
  }
  const off = (place, { p, q }) => {
    const along = sub(q, p);
    const t = Math.max(0, Math.min(1, dot(sub(place, p), along) / dot(along, along)));
    return Math.hypot(
      ...sub(
        place,
        p.map((v, k) => v + t * along[k])
      )
    );
  };
  const sum = { band: 0, built: 0, mock: 0 };
  for (const face of faces) {
    const places = Math.max(4, Math.min(400, Math.round(face.area * 40)));
    for (let m = 0; m < places; m++) {
      let [u, v] = [random(), random()];
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      const w = [1 - u - v, u, v];
      const place = [0, 1, 2].map((k) => w.reduce((s, x, c) => s + x * face.corners[c][k], 0));
      if (!creases.get(top(face)).some((side) => off(place, side) < rule.halfM)) continue;
      sum.band += face.area / places;
      const reads = [0, 1, 2, 3].map((slot) =>
        w.reduce((s, x, c) => s + x * edge.getComponent(face.i + c, slot), 0)
      );
      if (Math.min(...reads) >= rule.halfM) sum.built += face.area / places;
      if (!face.own.some((side) => off(place, side) < rule.halfM)) sum.mock += face.area / places;
    }
  }
  return sum;
}

const share = (part, whole) => `${((100 * part) / whole).toFixed(1)} %`;
const navy = { band: 0, built: 0, mock: 0 };
let worst = { share: 0 };
for (const hull of HULLS) {
  const scene = await parse(readFileSync(new URL(fileOf(hull), root)));
  scene.updateMatrixWorld(true);
  scene.traverse((mesh) => {
    const rule = mesh.isMesh && NAVY_EDGES.hadron[mesh.material.name];
    if (!rule) return;
    const sum = measure(bakeTransform(mesh.geometry.clone(), mesh.matrixWorld), rule);
    for (const what of Object.keys(navy)) navy[what] += sum[what];
    // A part with less line than a hatch says nothing about a hull.
    if (sum.band > 1 && sum.mock / sum.band > worst.share)
      worst = { share: sum.mock / sum.band, name: `${hull}'s ${mesh.name}` };
  });
}
console.log(
  `line in all: ${navy.band.toFixed(0)} m² of alloy and crystal, either side of a crease`
);
console.log(`lost as the mock-up drew it: ${share(navy.mock, navy.band)}`);
console.log(`  worst part: ${share(worst.share, 1)}, the ${worst.name}`);
console.log(`lost as built: ${share(navy.built, navy.band)}`);

const templates = async (read) => {
  const sum = { vertices: 0, bytes: 0 };
  for (const hull of HULLS) {
    const unit = { unit: UnitKind[hull], faction: Faction.Hadron };
    const model = buildTemplate(
      await parse(read(fileOf(hull))),
      unit,
      'standard',
      ACTIVE_PALETTE,
      true
    );
    model.root.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { attributes, index } = mesh.geometry;
      sum.vertices += attributes.position.count;
      for (const buffer of [...Object.values(attributes), index])
        if (buffer) sum.bytes += buffer.array.byteLength;
    });
  }
  return `${sum.vertices.toLocaleString('en')} vertices, ${(sum.bytes / 1e6).toFixed(2)} MB`;
};
const then = (file) =>
  execFileSync('git', ['show', `${rev}:${file}`], { cwd: root, maxBuffer: 1 << 28 });
console.log(`High templates at ${rev}: ${await templates(then)}`);
console.log(`High templates now: ${await templates((file) => readFileSync(new URL(file, root)))}`);
