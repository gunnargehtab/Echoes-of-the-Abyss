/**
 * A browser module of this directory's, bundled for the page that loads it.
 *
 * frame.mjs, trimSheets.mjs and surface.mjs import the client's own TypeScript
 * rather than write it a second time, and a page cannot read that, so its driver
 * bundles each with esbuild and serves the result. three stays external: the
 * page's importmap gives the bundle and the page one three, the version the
 * client ships, where two would fail every `instanceof` between them.
 * `@echoes/shared` resolves to its build output, so it must be built.
 */
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SHARED = resolve(here, '../../packages/shared/dist/index.js');

/** The bytes of `<name>.mjs` as one ES module a page imports. */
export async function bundle(name) {
  if (!existsSync(SHARED))
    throw new Error('packages/shared/dist is missing — run `npm run build:shared` first.');
  const { build } = await import('esbuild');
  const { outputFiles } = await build({
    entryPoints: [join(here, `${name}.mjs`)],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    external: ['three', 'three/*'],
    write: false,
    logLevel: 'error',
  });
  return outputFiles[0].contents;
}
