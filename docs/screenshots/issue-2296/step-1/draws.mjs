/**
 * What the Consortium's 28 models ask of a frame, read off the client's own code (#2296).
 *
 *   cd packages/frontend && node --import tsx --import ./test/support/viteAssets.mjs \
 *     ../../docs/screenshots/issue-2296/step-1/draws.mjs origin/main
 *
 * Builds each model's template as the client does, from the committed files and from the same
 * files at a revision, and sums the draw calls, the triangles, the vertices and their bytes. A
 * draw call is a finish a model carries (rosterModels.ts `mergeByMaterial`).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from '../../../../packages/frontend/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { Faction, StructureKind, UnitKind } from '../../../../packages/shared/dist/index.js';
import { ACTIVE_PALETTE } from '../../../../packages/frontend/src/game/palette.ts';
import { buildTemplate, slugFor } from '../../../../packages/frontend/src/game/rosterModels.ts';
import { stripImages } from '../../../../tools/hull-models/images.mjs';

const rev = process.argv[2];
if (!rev) throw new Error('usage: draws.mjs <revision>');
const faction = Faction.Bathyarch;
const HULLS = (
  'LightScout Corvette Cruiser AbyssalSubmersible Harvester Chorister Tender Bulwark Freighter ' +
  'Beacon Broadside Furnace Caisson Derrick Gantry Spark Acolyte Lure Thurible Verger'
).split(' ');
const YARDS =
  'Bastion Refinery Foundry SentinelTurret BaffleBarge Slipway VentTap BioReactor'.split(' ');
const keys = {
  hulls: HULLS.map((name) => ({ unit: UnitKind[name], faction })),
  yards: YARDS.map((name) => ({ structure: StructureKind[name], faction })),
};
const root = new URL('../../../../', import.meta.url);
// The Bulwark carries its occlusion map in the file, which nothing here can decode.
const parse = async (bytes) => {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
};
const fileOf = (key) => `docs/concept-art/models/${slugFor(key)}.glb`;
const now = (file) => readFileSync(new URL(file, root));
const then = (file) =>
  execFileSync('git', ['show', `${rev}:${file}`], { cwd: root, maxBuffer: 1 << 28 });

async function sum(of, read) {
  const total = { draws: 0, triangles: 0, vertices: 0, bytes: 0 };
  for (const key of of) {
    const model = buildTemplate(
      await parse(read(fileOf(key))),
      key,
      'standard',
      ACTIVE_PALETTE,
      true
    );
    model.root.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { attributes, index } = mesh.geometry;
      total.draws++;
      total.triangles += (index ?? attributes.position).count / 3;
      total.vertices += attributes.position.count;
      for (const buffer of [...Object.values(attributes), index])
        if (buffer) total.bytes += buffer.array.byteLength;
    });
  }
  const n = (v) => v.toLocaleString('en');
  return `${n(total.draws)} draw calls, ${n(total.triangles)} triangles, ${n(total.vertices)} vertices, ${(total.bytes / 1e6).toFixed(2)} MB`;
}
for (const [what, of] of Object.entries(keys)) {
  console.log(`${of.length} ${what} at ${rev}: ${await sum(of, then)}`);
  console.log(`${of.length} ${what} now: ${await sum(of, now)}`);
}
