/**
 * How much of a navy's models each cladding covers, seen straight down (#2258).
 *
 *   node docs/screenshots/issue-2258/plan-share.mjs <hadron|directorate> [revision]
 *
 * Reads the models as they stand, or as they stood at a revision, by what is topmost in each cell of
 * the plan. A lamp is left out of the whole, so the shares are of the cladding.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { boundsOf, readGlb, topDown } = await import(
  pathToFileURL(resolve('tools/hull-models/glb.mjs')).href
);
const { STRUCTURES } = await import(pathToFileURL(resolve('tools/hull-maps/models.mjs')).href);
const [navy, rev] = process.argv.slice(2);
if (!navy) throw new Error('usage: plan-share.mjs <hadron|directorate> [revision]');
const DIR = 'docs/concept-art/models';
const yards = new Set(STRUCTURES.map(({ model }) => model));
const scratch = mkdtempSync(join(tmpdir(), 'plan-share-'));
const lit = (part) => (part.finish?.emissive ?? []).some((c) => c > 0);
const rows = readdirSync(DIR)
  .filter((file) => file.endsWith(`-${navy}.glb`))
  .map((file) => {
    let path = join(DIR, file);
    if (rev) {
      path = join(scratch, file);
      writeFileSync(
        path,
        execFileSync('git', ['show', `${rev}:${DIR}/${file}`], { maxBuffer: 1 << 28 })
      );
    }
    const { parts } = readGlb(path);
    const { min, max } = boundsOf(parts);
    const { owner } = topDown(parts, 1200 / Math.max(max[0] - min[0], max[2] - min[2]));
    const cells = {};
    let all = 0;
    for (const at of owner) {
      if (at < 0 || lit(parts[at])) continue;
      cells[parts[at].material] = (cells[parts[at].material] ?? 0) + 1;
      all++;
    }
    const shares = Object.entries(cells)
      .sort((a, b) => b[1] - a[1])
      .map(([name, n]) => `${name} ${Math.round((100 * n) / all)} %`);
    return `${yards.has(file) ? 'yard' : 'ship'}  ${file.replace('.glb', '').padEnd(28)} ${shares.join(', ')}`;
  });
rmSync(scratch, { recursive: true });
console.log(rows.sort().join('\n'));
