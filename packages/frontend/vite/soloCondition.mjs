/**
 * The build gate on the page that plays with no server (#2515).
 *
 * `npm run build:solo` differs from the ordinary build by one import condition,
 * `solo`, which each package's `imports` table answers with the browser's half of
 * what it swaps. A build that lost the condition would still succeed: the page
 * would hold the half that throws, or a worker built on Colyseus, and nobody would
 * know until a player pressed Descend. Vite has changed what sets a condition
 * before, in its sixth major.
 *
 * So the graph is asked rather than trusted, in the page's build and again in the
 * worker's own: none of the server's halves may be in it. The list is the two
 * tables themselves, so a swap added to either is held from the day it is made.
 */

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** The two packages a solo page is built from. */
const PACKAGES = [resolve(here, '..'), resolve(here, '../../backend')];

/**
 * The file each swap answers with where there is a server, by its path.
 *
 * @param {string[]} [packages] the packages' directories; a test hands in its own.
 * @returns {string[]}
 */
export function serverHalves(packages = PACKAGES) {
  return packages.flatMap((directory) => {
    const { imports = {} } = JSON.parse(readFileSync(resolve(directory, 'package.json'), 'utf8'));
    return Object.values(imports)
      .filter((target) => target.solo !== undefined)
      .map((target) => resolve(directory, target.default));
  });
}

/** The gate itself: a Vite plugin for the solo build and for its worker's. */
export function soloConditionGate() {
  return {
    name: 'echoes:solo-condition',
    /** @this {{ getModuleIds(): Iterable<string>, error(message: string): never }} */
    buildEnd(error) {
      if (error) return;
      const built = new Set(this.getModuleIds());
      const wrong = serverHalves().filter((file) => built.has(file));
      if (wrong.length === 0) return;
      this.error(
        `the solo page was built without its condition: it holds ${wrong.join(', ')}, ` +
          'which only a page with a server can use (packages/frontend/vite.config.ts)'
      );
    },
  };
}
