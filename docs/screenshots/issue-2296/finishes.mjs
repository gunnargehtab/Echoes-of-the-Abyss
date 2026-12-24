/**
 * What the Consortium's hulls and yards are drawn in, seen from above (#2296): the share of each
 * model's plan every finish shows, and the brightness the recolour gives it at High.
 *
 *   cd packages/frontend
 *   node --import tsx --import ./test/support/viteAssets.mjs \
 *     ../../docs/screenshots/issue-2296/finishes.mjs [bathyarch|pelagia|directorate|hadron]
 *
 * A lit part is marked with a star.
 */
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const at = (path) => fileURLToPath(new URL(`../../../${path}`, import.meta.url));
const load = (path) => import(pathToFileURL(at(path)).href);
const three = createRequire(at('packages/frontend/package.json'));
const { GLTFLoader } = await import(
  pathToFileURL(three.resolve('three/examples/jsm/loaders/GLTFLoader.js')).href
);
const { Faction, StructureKind, UnitKind } = await load('packages/shared/dist/index.js');
const { ACTIVE_PALETTE } = await load('packages/frontend/src/game/palette.ts');
const { buildTemplate, slugFor } = await load('packages/frontend/src/game/rosterModels.ts');
const { readGlb, topDown } = await load('tools/hull-models/glb.mjs');
globalThis.self = globalThis;

const faction = {
  bathyarch: Faction.Bathyarch,
  pelagia: Faction.Pelagia,
  directorate: Faction.Directorate,
  hadron: Faction.Hadron,
}[process.argv[2] ?? 'bathyarch'];
const kinds = (of) => Object.values(of).filter((v) => typeof v === 'number');
const keys = [
  ...kinds(UnitKind).map((unit) => ({ unit, faction })),
  ...kinds(StructureKind).map((structure) => ({ structure, faction })),
];
const light = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const total = { hulls: new Map(), yards: new Map() };
for (const key of keys) {
  const file = at(`docs/concept-art/models/${slugFor(key)}.glb`);
  if (!existsSync(file)) continue;
  const bytes = readFileSync(file);
  const { scene } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    ''
  );
  const drawn = new Map();
  buildTemplate(scene, key, 'standard', ACTIVE_PALETTE, true).root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const { name, emissive, color } = mesh.material;
    drawn.set(name + (emissive.getHex() ? '*' : ''), light(color));
  });
  const { parts } = readGlb(file);
  let half = 0;
  for (const { positions } of parts)
    for (let i = 0; i < positions.length; i += 3) half = Math.max(half, Math.abs(positions[i]));
  const cells = new Map();
  let sum = 0;
  for (const owner of topDown(parts, Math.min(8, 600 / half)).owner) {
    if (owner < 0) continue;
    const { material, finish } = parts[owner];
    const name = material + ((finish?.emissive ?? []).some((c) => c > 0) ? '*' : '');
    cells.set(name, (cells.get(name) ?? 0) + 1);
    sum++;
  }
  const mean = total['unit' in key ? 'hulls' : 'yards'];
  const row = [...cells].sort((a, b) => b[1] - a[1]);
  for (const [name, n] of row) {
    const seen = mean.get(name) ?? { share: 0, drawn: [] };
    seen.share += (100 * n) / sum;
    seen.drawn.push(drawn.get(name) ?? 0);
    mean.set(name, seen);
  }
  console.log(
    slugFor(key).padEnd(30),
    row
      .map(([name, n]) => {
        const at = drawn.get(name)?.toFixed(3) ?? '?';
        return `${name} ${((100 * n) / sum).toFixed(0)}% @${at}`;
      })
      .join(' · ')
  );
}
for (const [which, mean] of Object.entries(total)) {
  const models = [...mean.values()].reduce((s, { share }) => s + share, 0) / 100;
  console.log(`\nmean over the ${which}`);
  for (const [name, seen] of [...mean].sort((a, b) => b[1].share - a[1].share)) {
    const [from, to] = [Math.min(...seen.drawn), Math.max(...seen.drawn)];
    console.log(
      `  ${name.padEnd(20)}${(seen.share / models).toFixed(1).padStart(5)} %  drawn at`,
      `${from.toFixed(3)} to ${to.toFixed(3)} on ${seen.drawn.length}`
    );
  }
}
