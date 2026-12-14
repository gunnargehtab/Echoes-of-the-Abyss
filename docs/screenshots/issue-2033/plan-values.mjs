/**
 * #2033's Consortium sheet: each hull's baked plan map in its authored
 * colour, over the same map with the hue taken away.
 *
 *   node docs/screenshots/issue-2033/plan-values.mjs <out.png>
 *
 * The game keeps a finish's value and never its hue (docs/asset-prompts-3d.md
 * Block 2b), so the lower tile is what a plate can say there. A picture, like
 * tools/hull-renders: plate-shares.mjs beside it is the reading.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { UNITS } from '../../../tools/hull-maps/models.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(`${execSync('npm root -g', { encoding: 'utf8' }).trim()}/playwright`);

const out = process.argv[2];
if (!out) throw new Error('usage: plan-values.mjs <out.png>');
const MAPS = new URL('../../../packages/frontend/src/assets/hulls/maps/', import.meta.url);
const slugs = UNITS.filter((u) => u.model.endsWith('-bathyarch.glb')).map((u) => u.slug);

const cell = (slug) => {
  const b64 = readFileSync(new URL(`${slug}-albedo.png`, MAPS)).toString('base64');
  const img = (filter) =>
    `<div class="b"><img src="data:image/png;base64,${b64}" style="filter:${filter}"></div>`;
  return `<td><div class="n">${slug}</div>${img('none')}${img('grayscale(1)')}</td>`;
};
const rows = [];
for (let i = 0; i < slugs.length; i += 5)
  rows.push(
    `<tr>${slugs
      .slice(i, i + 5)
      .map(cell)
      .join('')}</tr>`
  );
const html = `<style>
  body { background: #0d1117; color: #c9d1d9; font: 13px sans-serif; margin: 16px; }
  td { padding: 6px; vertical-align: top; }
  .n { color: #8b949e; }
  .b { background: #5a5f68; width: 310px; height: 128px; margin-top: 4px;
       display: flex; align-items: center; justify-content: center; }
  img { max-width: 300px; max-height: 120px; }
</style>
<h3>Consortium hulls: baked plan maps, authored colour over value only (#2033)</h3>
<table>${rows.join('')}</table>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1680, height: 900 } });
await page.setContent(html);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
