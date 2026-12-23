/**
 * The Directorate's hull finish is SPEC since the owner accepted it on 23 December
 * 2026 (#2248): docs/asset-prompts-3d.md prints its numbers and
 * factions/directorate.mjs wears them. A number moves in the doc first and then in
 * the module, so one that moved in either alone is a disagreement, and fails here.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THREE } from '../kit.mjs';
import { SURFACE, hullSkins, pointRank } from '../factions/directorate.mjs';

const doc = readFileSync(new URL('../../../docs/asset-prompts-3d.md', import.meta.url), 'utf8');
const HEADING = "### The Directorate's hull finish — SPEC (#2248)";

/** The section's table, as `name -> value` in the doc's own words. */
function printed() {
  const from = doc.indexOf(HEADING);
  assert.ok(from >= 0, `no section headed ${HEADING}`);
  const section = doc.slice(from, doc.indexOf('\n### ', from + HEADING.length));
  const rows = [...section.matchAll(/^\| [^|]+ \| `(\w+)` \| ([^|]+) \|$/gm)];
  return new Map(rows.map(([, name, value]) => [name, value]));
}

test('the finishes a Directorate hull wears are the ones the doc prints', () => {
  const { violet, black, horn } = hullSkins();
  for (const material of [violet, black, horn]) {
    const hex = `#${material.color.getHexString(THREE.SRGBColorSpace).toUpperCase()}`;
    assert.equal(
      printed().get(material.name),
      `\`${hex}\`, metalness ${material.metalness}, roughness ${material.roughness}`,
      material.name
    );
  }
});

test('a light is split, and the shell is drawn at High, by the numbers the doc prints', () => {
  const table = printed();
  const pad = pointRank({ size: 1 });
  const { ribs, pits, tileM, ribM, scoreM, pitM } = SURFACE.materials.shell_violet;
  const held = {
    count: `${pad.count}`,
    strength: `${pad.strength}`,
    pitch: `${pad.pitch}`,
    tileM: `${tileM} m`,
    ribs: `${ribs}`,
    ribM: `${ribM} m`,
    scoreM: `${scoreM} m`,
    pits: `${pits}`,
    pitM: `${pitM} m`,
  };
  for (const [name, value] of Object.entries(held)) assert.equal(table.get(name), value, name);
  // And nothing is printed that no constant stands behind.
  const known = [...Object.keys(held), 'shell_violet', 'shell_black', 'horn_pale'];
  assert.deepEqual([...table.keys()].sort(), known.sort());
});
