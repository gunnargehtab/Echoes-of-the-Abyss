/**
 * What #2333 moved in the Commune's and the Knights' 56 committed models, each beside the same file at a
 * revision.
 *
 *   node docs/screenshots/issue-2333/built/moved.mjs origin/main
 *
 * issue-2296/step-3/moved.mjs's check, for two navies. A GLB is a list of what it holds and a block of
 * numbers, its corners, normals and UVs. The block must be the same byte for byte, and the list the same but
 * for the roughness of a finish that is lit. Anything else stops the script. It prints each lamp's finish,
 * from and to, and how many materials carry it.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const [rev] = process.argv.slice(2);
if (!rev) throw new Error('usage: moved.mjs <revision>');
const MODELS = 'docs/concept-art/models';
const read = (bytes) => {
  const end = 20 + bytes.readUInt32LE(12);
  return { list: JSON.parse(bytes.subarray(20, end).toString('utf8')), block: bytes.subarray(end) };
};

for (const navy of ['pelagia', 'hadron']) {
  const files = readdirSync(join(root, MODELS)).filter((file) => file.endsWith(`-${navy}.glb`));
  const moved = new Map();
  const held = new Map();
  for (const file of files) {
    const at = `${rev}:${MODELS}/${file}`;
    const was = read(execFileSync('git', ['show', at], { cwd: root, maxBuffer: 1 << 28 }));
    const now = read(readFileSync(join(root, MODELS, file)));
    if (!was.block.equals(now.block)) throw new Error(`${file}: its geometry moved`);
    now.list.materials.forEach((material, i) => {
      const [from, to] = [was.list.materials[i], material].map((m) => m.pbrMetallicRoughness);
      const lit = material.emissiveFactor !== undefined;
      if (from.roughnessFactor === to.roughnessFactor) {
        const stays = `${material.name}, ${to.roughnessFactor ?? 1}`;
        if (lit) held.set(stays, (held.get(stays) ?? 0) + 1);
        return;
      }
      if (!lit) throw new Error(`${file}: ${material.name} is no lamp, and moved`);
      const what = `${material.name}, ${from.roughnessFactor} to ${to.roughnessFactor}`;
      moved.set(what, (moved.get(what) ?? 0) + 1);
      to.roughnessFactor = from.roughnessFactor;
    });
    if (JSON.stringify(was.list) !== JSON.stringify(now.list))
      throw new Error(`${file}: more than a lamp's glass moved`);
  }
  console.log(`${navy}, ${files.length} models`);
  let all = 0;
  for (const [what, count] of moved) {
    console.log(`  ${what}: ${count} materials`);
    all += count;
  }
  for (const [what, count] of held) console.log(`  stays: ${what}: ${count} materials`);
  console.log(`  ${all} materials moved, and nothing else`);
}
