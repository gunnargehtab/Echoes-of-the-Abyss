// Low's ground program, as the text three compiles and the texel a cell it reads, hashed.
// Issue #2227 changes the relief half of seabedDetail.ts, which only High's lit ground
// compiles: this prints the same line on `main` and on the branch.
//
//   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
//     docs/screenshots/issue-2227/low-program.mjs [<another checkout, installed>]
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? '.');
const load = (path) => import(pathToFileURL(resolve(root, path)).href);
const { MeshBasicMaterial, ShaderLib } = await load('node_modules/three/build/three.module.js');
const detail = await load('packages/frontend/src/game/seabedDetail.ts');
const ink = await load('packages/frontend/src/game/surveyInk.ts');

// Every biome, on open ground: the fill each cell's strengths go by.
const terrain = {
  cols: 6,
  rows: 5,
  cellM: 250,
  biomes: Array.from({ length: 30 }, (_, i) => i % 6),
  floor: new Array(30).fill(1800),
  ceiling: new Array(30).fill(0),
};
const material = new MeshBasicMaterial({ vertexColors: true });
const cells = detail.groundDetailCells(terrain);
ink.installSurveyInk(
  material,
  terrain,
  ink.surveyCellTexture(terrain, ink.surveyCellClasses(terrain))
);
detail.installGroundDetail(material, terrain, detail.groundDetailTexture(terrain, cells));
const shader = { ...ShaderLib.basic, uniforms: {} };
material.onBeforeCompile(shader, {});
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 16);
console.log(
  `${material.customProgramCacheKey()} fragment ${hash(shader.fragmentShader)}` +
    ` vertex ${hash(shader.vertexShader)} cells ${hash(cells)}`
);
