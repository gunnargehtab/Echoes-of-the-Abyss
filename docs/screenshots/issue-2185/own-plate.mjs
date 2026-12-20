// How much of its own beam each hull's cladding stands in (#2185), over every
// committed model: what a beam loses to its own hull once the hull shadows it.
//
//   cd packages/frontend && node --import tsx --import ./test/support/viteAssets.mjs \
//     ../../docs/screenshots/issue-2185/own-plate.mjs > ../../docs/screenshots/issue-2185/own-plate.md
//
// Rays leave the seat the client measures, down the beam's cone, 28 degrees under
// the level, about where a hull on station looks, and a Harvester's work light at its
// own steepest (#2197). Metres at the class's design
// length. A lamp is no caster, so only parts that emit nothing are asked. Each
// column leaves out plate nearer the lamp than it says, as the lamp's housing.
import { readFileSync } from 'node:fs';
import { stripImages } from '../../../tools/hull-models/images.mjs';
import { Faction, HIGH_GRAPHICS, statsFor, UnitKind, unitAvailableTo } from '@echoes/shared';
import { HULL_LAMP_PARTS } from '../../../packages/frontend/src/game/hullLampSeats.ts';
import { ACTIVE_PALETTE } from '../../../packages/frontend/src/game/palette.ts';
import { buildTemplate, slugFor } from '../../../packages/frontend/src/game/rosterModels.ts';
import { isWorkLit } from '../../../packages/frontend/src/game/searchlights.ts';

const THREE = new URL('../../../packages/frontend/node_modules/three/', import.meta.url);
const { Box3, DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } = await import(
  new URL('build/three.module.js', THREE).href
);
const { GLTFLoader } = await import(new URL('examples/jsm/loaders/GLTFLoader.js', THREE).href);
const MODELS = new URL('../../concept-art/models/', import.meta.url);
const { INNER_DEG, OUTER_DEG } = HIGH_GRAPHICS.SEARCHLIGHT;
const DOWN = 28;
const WORK_DOWN = HIGH_GRAPHICS.LAMPS.WORK.DEPRESSION_DEG[1];
const HOUSING = [HIGH_GRAPHICS.CAST.NEAR_M, HIGH_GRAPHICS.LAMPS.FITTING_M, 4, 8, 12];
const rad = (deg) => (deg * Math.PI) / 180;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

async function parse(slug) {
  const bytes = readFileSync(new URL(`${slug}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
}

// Rings of even solid angle out to the cone's edge, each ray by the light it carries.
const RAYS = [];
for (let ring = 0; ring < 8; ring++) {
  const off = Math.acos(1 - ((ring + 0.5) / 8) * (1 - Math.cos(rad(OUTER_DEG))));
  const weight = smooth(Math.cos(rad(OUTER_DEG)), Math.cos(rad(INNER_DEG)), Math.cos(off));
  for (let turn = 0; turn < 16; turn++) RAYS.push({ off, turn: (turn / 16) * 2 * Math.PI, weight });
}
const WHOLE = RAYS.reduce((sum, ray) => sum + ray.weight, 0);

const rows = [];
for (const faction of [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron]) {
  for (const unit of Object.values(UnitKind).filter((v) => typeof v === 'number')) {
    if (!unitAvailableTo(unit, faction)) continue;
    const key = { unit, faction };
    const slug = slugFor(key);
    if (HULL_LAMP_PARTS[slug] === undefined) continue;
    const template = buildTemplate(await parse(slug), key, 'standard', ACTIVE_PALETTE, true);
    const local = template.hullLamps.bow;
    if (local === undefined) continue;
    const scale = template.baseScale;
    const seat = local.clone().multiplyScalar(scale);
    const scene = await parse(slug);
    const raw = new Box3().setFromObject(scene).getSize(new Vector3());
    if (raw.z > raw.x) scene.rotation.y = Math.PI / 2;
    const yawed = new Group();
    yawed.add(scene);
    const middle = new Box3().setFromObject(yawed).getCenter(new Vector3());
    scene.position.sub(middle);
    const world = new Group();
    world.add(yawed);
    world.scale.setScalar(scale);
    world.updateMatrixWorld(true);
    const plate = [];
    world.traverse((part) => {
      if (!(part instanceof Mesh) || part.material.emissive?.getHex() > 0) return;
      part.material = new MeshBasicMaterial({ side: DoubleSide });
      plate.push(part);
    });
    const down = rad(isWorkLit(unit) ? WORK_DOWN : DOWN);
    const cells = HOUSING.map((near) => {
      const aim = new Vector3(Math.cos(down), -Math.sin(down), 0);
      const side = new Vector3(0, 0, 1);
      const up = new Vector3().crossVectors(side, aim);
      let lost = 0;
      for (const { off, turn, weight } of RAYS) {
        const to = aim
          .clone()
          .multiplyScalar(Math.cos(off))
          .addScaledVector(side, Math.sin(off) * Math.cos(turn))
          .addScaledVector(up, Math.sin(off) * Math.sin(turn));
        const hit = new Raycaster(seat, to, near).intersectObjects(plate, false)[0];
        if (hit === undefined) continue;
        lost += weight;
      }
      return lost / WHOLE;
    });
    rows.push({ slug, part: HULL_LAMP_PARTS[slug].bow, cells });
  }
}
rows.sort((a, b) => b.cells[1] - a.cells[1] || b.cells[0] - a.cells[0]);
const shut = HOUSING.map((_, i) => rows.filter(({ cells }) => cells[i] >= 0.9).length);
const open = HOUSING.map((_, i) => rows.filter(({ cells }) => cells[i] < 0.1).length);
const line = (cells) => `| ${cells.join(' | ')} |`;
console.log(`# What each hull's own plate takes of its beam (#2185)

Written by [own-plate.mjs](own-plate.mjs) from the committed models; do not edit it by
hand. Each share is of the beam's light that meets the hull's own cladding before open
water: ${DOWN} degrees under the level, and ${WORK_DOWN} for a Harvester's work light (#2197). The ground behind it keeps a quarter of that light. Each
column leaves out plate nearer the lamp than its metres, at the class's design length:
\`LAMPS.FITTING_M\` is ${HIGH_GRAPHICS.LAMPS.FITTING_M}.
`);
console.log(line(['Model', 'Lamp', ...HOUSING.map((m) => `Past ${m} m`)]));
console.log(line(['---', '---', ...HOUSING.map(() => '---')]));
for (const { slug, part, cells } of rows)
  console.log(line([slug, `bow, \`${part}\``, ...cells.map((c) => `${(100 * c).toFixed(0)}%`)]));
console.log(line([`**${rows.length} models**, shut: 90% and over`, 'any', ...shut]));
console.log(line(['Open: under 10%', 'any', ...open]));
