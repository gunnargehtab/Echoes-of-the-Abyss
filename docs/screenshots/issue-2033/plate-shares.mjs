/**
 * #2033's Consortium reading: how much of each hull's plan is each plate.
 *
 *   node docs/screenshots/issue-2033/plate-shares.mjs
 *
 * Every opaque pixel of a Consortium hull's baked albedo map goes to the
 * nearest of the navy's four claddings and its lamp base, by distance in
 * sRGB, and the table is each one's share of the plan in per cent. The bake
 * shades a plate, so a share is a reading and not an area. docs/factions.md
 * asks for two plate values a step apart from above; the last column is the
 * chart's value for each finish, 0.22 + 0.3 of its luma (bake.ts).
 */
import { readFileSync } from 'node:fs';
import { decodeRgba } from '../../../tools/hull-models/png.mjs';
import { UNITS } from '../../../tools/hull-maps/models.mjs';

const MAPS = new URL('../../../packages/frontend/src/assets/hulls/maps/', import.meta.url);
const INKS = Object.entries({
  hull_black: '#0E1418',
  oxide_rust: '#3D2B1F',
  iron_grey: '#8C8378',
  hazard_amber: '#F2B233',
  lamp_base: '#1A1408',
}).map(([name, h]) => [name, [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))]);
const value = ([r, g, b]) => 0.22 + (0.3 * (0.299 * r + 0.587 * g + 0.114 * b)) / 255;

const col = (s) => String(s).padStart(13);
console.log(`${'hull'.padEnd(30)}${INKS.map(([name]) => col(name)).join('')}`);
for (const { slug } of UNITS.filter((u) => u.model.endsWith('-bathyarch.glb'))) {
  const { width, height, pixels } = decodeRgba(readFileSync(new URL(`${slug}-albedo.png`, MAPS)));
  const count = INKS.map(() => 0);
  let total = 0;
  for (let i = 0; i < width * height; i++) {
    if (pixels[4 * i + 3] < 128) continue;
    total++;
    const d = INKS.map(([, c]) => c.reduce((sum, v, k) => sum + (pixels[4 * i + k] - v) ** 2, 0));
    count[d.indexOf(Math.min(...d))]++;
  }
  console.log(
    `${slug.padEnd(30)}${count.map((n) => col(((100 * n) / total).toFixed(1))).join('')}`
  );
}
console.log(`${'chart value'.padEnd(30)}${INKS.map(([, c]) => col(value(c).toFixed(3))).join('')}`);
