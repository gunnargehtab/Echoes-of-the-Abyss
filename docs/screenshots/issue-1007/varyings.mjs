/**
 * How many values each own model's cladding hands from its vertex program to
 * its fragments at High, against the 16 WebGPU promises. Every committed hull
 * and yard is built as the game builds it (rosterModels.ts `buildTemplate`),
 * its patches run over three's standard program, and the varyings its fragments
 * read counted: a `mat3` is three, everything else one.
 *
 * From packages/frontend, which holds the client's three and its test loader:
 *
 *   node --import tsx --import ./test/support/viteAssets.mjs \
 *     ../../docs/screenshots/issue-1007/varyings.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';

const FRONTEND = new URL('../../../packages/frontend/', import.meta.url);
const MODELS = new URL('../../concept-art/models/', import.meta.url);
const from = (path) => import(new URL(path, FRONTEND));
const { DoubleSide, ShaderChunk, ShaderLib, Texture } = await from(
  'node_modules/three/build/three.module.js'
);
const { GLTFLoader } = await from('node_modules/three/examples/jsm/loaders/GLTFLoader.js');
const { buildTemplate } = await from('src/game/rosterModels.ts');
const { installWaterFog } = await from('src/game/water.ts');
const { Faction } = await import('@echoes/shared');

const NAVY = {
  bathyarch: Faction.Bathyarch,
  directorate: Faction.Directorate,
  hadron: Faction.Hadron,
  pelagia: Faction.Pelagia,
};
installWaterFog();

const withIncludes = (source) =>
  source.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, name) => withIncludes(ShaderChunk[name]));

/** The lines a GLSL compiler would keep, given what the program defines. */
function preprocess(source, defined) {
  const kept = [];
  const branches = [];
  const live = () => branches.every((branch) => branch.live);
  const holds = (expression) => {
    const known = expression
      .replace(/\/\/.*$/, '')
      .replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, name) => (defined.has(name) ? 1 : 0))
      .replace(/\b[A-Za-z_]\w*\b/g, (name) => defined.get(name) || 0);
    return Boolean(new Function(`return (${known})`)());
  };
  for (const line of source.split('\n')) {
    const [, word, rest] = /^\s*#\s*(\w+)\s*(.*)$/.exec(line) ?? [];
    if (word === undefined) {
      if (live()) kept.push(line);
    } else if (word === 'if' || word === 'ifdef' || word === 'ifndef') {
      const outer = live();
      const met = word === 'if' ? () => holds(rest) : () => defined.has(rest.trim().split(/\s/)[0]);
      const now = outer && met() === (word !== 'ifndef');
      branches.push({ live: now, taken: now || !outer });
    } else if (word === 'elif' || word === 'else') {
      const { taken } = branches.pop();
      const now = live() && !taken && (word === 'else' || holds(rest));
      branches.push({ live: now, taken: taken || now });
    } else if (word === 'endif') {
      branches.pop();
    } else if (word === 'define' && live()) {
      const [name, ...text] = rest.trim().split(/\s+/);
      defined.set(name.replace(/\(.*/, ''), text.join(' '));
    }
  }
  return kept.join('\n');
}

/** The varyings a cladding material's fragments read, once every patch has run. */
function handedOver(material) {
  const { vertexShader, fragmentShader } = ShaderLib.physical;
  const shader = { uniforms: {}, vertexShader, fragmentShader };
  material.onBeforeCompile(shader, null);
  const on = 'STANDARD USE_FOG FOG_EXP2 USE_INSTANCING OPAQUE USE_ENVMAP ENVMAP_TYPE_CUBE_UV';
  const defined = new Map(on.split(' ').map((name) => [name, '']));
  defined.set('NUM_DIR_LIGHTS', '2');
  if (material.side === DoubleSide) defined.set('DOUBLE_SIDED', '');
  for (const [map, name] of [
    ['map', 'MAP'],
    ['aoMap', 'AOMAP'],
    ['normalMap', 'NORMALMAP'],
  ]) {
    if (material[map] === null) continue;
    defined.set(`USE_${name}`, '');
    defined.set(`${name}_UV`, material[map].channel === 0 ? 'uv' : `uv${material[map].channel}`);
  }
  const program = preprocess(withIncludes(shader.fragmentShader), defined);
  const read = new Map();
  for (const [, type, name] of program.matchAll(/varying\s+(?:highp\s+)?(\w+)\s+(\w+)\s*;/g))
    if (program.match(new RegExp(`\\b${name}\\b`, 'g')).length > 1)
      read.set(name, type === 'mat3' ? 3 : 1);
  return read;
}

const loader = new GLTFLoader();
// Node decodes no image, and only whether a material has one is read here.
loader.register(() => ({ name: 'no-images', loadTexture: async () => new Texture() }));
for (const [navy, faction] of Object.entries(NAVY)) {
  const tally = {};
  let most = { count: 0 };
  for (const file of readdirSync(MODELS).filter((name) => name.endsWith(`-${navy}.glb`))) {
    if (file.startsWith('env-')) continue;
    const { buffer, byteOffset, byteLength } = readFileSync(new URL(file, MODELS));
    const { scene } = await loader.parseAsync(
      buffer.slice(byteOffset, byteOffset + byteLength),
      ''
    );
    const { world } = buildTemplate(scene, { faction, unit: 0 }, 'standard', undefined, true);
    for (const material of world) {
      const read = handedOver(material);
      const count = [...read.values()].reduce((sum, n) => sum + n, 0);
      tally[count] = (tally[count] ?? 0) + 1;
      if (count > most.count)
        most = { count, file, material: material.name, names: [...read.keys()] };
    }
  }
  console.log(`${navy}: values handed over, by how many materials: ${JSON.stringify(tally)}`);
  console.log(`  most: ${most.count}, ${most.file} ${most.material}: ${most.names.join(' ')}`);
}
