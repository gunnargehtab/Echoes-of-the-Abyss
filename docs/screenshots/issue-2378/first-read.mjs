/**
 * What is read first at H and C: the light round each of the arch's lamps against the escorts'
 * laminate (docs/sorrowgate-arch-study.md §12), by mean luma, from the readings
 * issue-1674/capture.mjs writes.
 *
 *   node docs/screenshots/issue-2378/first-read.mjs <dir>/<tag> [<dir>/<tag> …]
 */
import { readFileSync } from 'node:fs';

for (const set of process.argv.slice(2)) {
  for (const station of ['H', 'C']) {
    const { conn, arch } = JSON.parse(readFileSync(`${set}-${station}-on.json`, 'utf8'))
      .readings[0];
    const lamps = Object.values(conn.windows).map((window) => window.meanLuma.toFixed(0));
    const hulls = arch.masks.laminate.meanLuma?.toFixed(0) ?? 'not read';
    console.log(`${set} ${station}: lamps ${lamps.join(', ')}; the escorts' laminate ${hulls}`);
  }
}
