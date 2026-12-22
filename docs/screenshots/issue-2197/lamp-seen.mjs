// How a Harvester's work lamp shows from above, and what its cone meets (#2197).
//
//   node docs/screenshots/issue-2197/lamp-seen.mjs docs/concept-art/models/harvester-bathyarch.glb
//
// Rays leave the lamp's faces toward an eye 15 degrees of bearing apart at each pitch,
// and leave the middle of its underside down the beam's cone, past 2 m of housing.
// Lit parts are no casters. Metres at the model's own size.
import { readFileSync } from 'node:fs';
import { stripImages } from '../../../tools/hull-models/images.mjs';

const THREE = new URL('../../../packages/frontend/node_modules/three/', import.meta.url);
const { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } = await import(
  new URL('build/three.module.js', THREE).href
);
const { GLTFLoader } = await import(new URL('examples/jsm/loaders/GLTFLoader.js', THREE).href);

const file = process.argv[2];
const bytes = readFileSync(file);
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const scene = (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
scene.updateMatrixWorld(true);
const whole = new Box3().setFromObject(scene);
const centre = whole.getCenter(new Vector3());
const mat = new MeshBasicMaterial({ side: DoubleSide });
const plate = [];
let lampBox;
scene.traverse((p) => {
  if (!(p instanceof Mesh)) return;
  if (p.name === 'work_lamp') { lampBox = new Box3().setFromObject(p, true); return; }
  if (p.material.emissive?.getHex() > 0) return;
  p.material = mat;
  plate.push(p);
});
const size = lampBox.getSize(new Vector3()).toArray();
const at = lampBox.getCenter(new Vector3()).toArray();
const f = (v) => v.map((n) => n.toFixed(2)).join(', ');
console.log(`model box ${f(whole.min.toArray())} .. ${f(whole.max.toArray())}, centre ${f(centre.toArray())}`);
console.log(`work_lamp box size ${f(size)}, centre ${f(at)} (hull frame), ${f(lampBox.getCenter(new Vector3()).sub(centre).toArray())} (box-centred)`);
const seat = new Vector3(at[0], lampBox.min.y, at[2]);
console.log(`seat ${f(seat.toArray())} (hull frame), ${f(seat.clone().sub(centre).toArray())} (box-centred)`);

function seen(d) {
  const N = 24;
  let vis = 0, full = 0;
  for (const a of [0, 1, 2]) for (const s of [-1, 1]) {
    const n = new Vector3(); n.setComponent(a, s);
    const facing = n.dot(d);
    if (facing <= 1e-6) continue;
    const [u, v] = [0, 1, 2].filter((k) => k !== a);
    const cell = (size[u] / N) * (size[v] / N) * facing;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = new Vector3(...at);
      p.setComponent(a, at[a] + (s * size[a]) / 2 + s * 1e-3);
      p.setComponent(u, at[u] - size[u] / 2 + ((i + 0.5) * size[u]) / N);
      p.setComponent(v, at[v] - size[v] / 2 + ((j + 0.5) * size[v]) / N);
      full += cell;
      if (!new Raycaster(p, d, 0.01).intersectObjects(plate, false)[0]) vis += cell;
    }
  }
  return [vis, full];
}
const dir = (yaw, pitch) => {
  const y = (yaw * Math.PI) / 180, p = (pitch * Math.PI) / 180;
  return new Vector3(Math.cos(y) * Math.cos(p), Math.sin(p), Math.sin(y) * Math.cos(p));
};
console.log('visible lit m2 by bearing of the eye (0 ahead, 90 starboard), step 15:');
for (const pitch of [40, 55, 65, 90]) {
  let line = '', min = 9, sum = 0, n = 0, shown = 0;
  for (let yaw = 0; yaw < 360; yaw += 15) {
    const [v] = seen(dir(yaw, pitch));
    line += ` ${v.toFixed(2)}`; min = Math.min(min, v); sum += v; n++; if (v >= 0.5) shown++;
    if (pitch === 90) break;
  }
  console.log(`  pitch ${pitch}:${line}  | least ${min.toFixed(2)}, mean ${(sum / n).toFixed(2)}, ${shown}/${n} at 0.5 m2 or more`);
}
const down = (78 * Math.PI) / 180;
const aim = new Vector3(Math.cos(down), -Math.sin(down), 0);
const side = new Vector3(0, 0, 1);
const up = new Vector3().crossVectors(side, aim);
const first = new Map();
let rays = 0, inCone = 0;
for (let off = 0; off <= 60 + 1e-9; off += 0.5) {
  const o = (off * Math.PI) / 180;
  const turns = off === 0 ? 1 : 72;
  for (let t = 0; t < turns; t++) {
    const a = (t / turns) * 2 * Math.PI;
    const ray = aim.clone().multiplyScalar(Math.cos(o)).addScaledVector(side, Math.sin(o) * Math.cos(a)).addScaledVector(up, Math.sin(o) * Math.sin(a));
    rays++; if (off <= 17) inCone++;
    const hit = new Raycaster(seat, ray, 2).intersectObjects(plate, false)[0];
    if (hit && !first.has(hit.object.name)) first.set(hit.object.name, off);
  }
}
console.log(`cone: ${inCone} rays to 17 degrees, ${rays} to 60; first met past 2 m: ${JSON.stringify([...first]) }`);
const over = new Raycaster(seat, new Vector3(0, 1, 0)).intersectObjects(plate, false)[0];
console.log(`over the seat: ${over?.object.name} at ${over?.distance.toFixed(2)} m`);
