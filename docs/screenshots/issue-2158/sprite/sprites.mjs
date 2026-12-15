/**
 * #2158's sprite frames: named hulls' chart sprites at their own pixels, drawn
 * by the game's own sprite code (hullTextures.ts `hullSpriteCanvas`), as
 * tools/hull-maps/sheet.mjs draws the roster sheet, without the sheet's fit
 * to a cell.
 *
 *   node docs/screenshots/issue-2158/sprite/sprites.mjs <tree> <out.png>
 *
 * `<tree>` is a checkout whose sprite code and maps are drawn: this one, or
 * a worktree of the base (`git worktree add <dir> <sha>`). The bundle takes
 * its packages from this checkout's install, and @echoes/shared from its
 * build output, which the change does not touch. One row, left to right: the
 * Responsory and the Clarion in the Knights' ink, the Reed in the Commune's,
 * the Caisson in the Consortium's, each on the chart's black, two pixels
 * between.
 */
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../../..');
const [treeArg, outArg] = process.argv.slice(2);
if (!treeArg || !outArg) throw new Error('usage: sprites.mjs <tree> <out.png>');
const tree = resolve(treeArg);
const game = join(tree, 'packages/frontend/src/game');

const HULLS = [
  ['Responsory', 'Hadron'],
  ['Clarion', 'Hadron'],
  ['Reed', 'Pelagia'],
  ['Caisson', 'Bathyarch'],
];

// The page: decode each hull's maps, bake its sprite, and lay them in a row.
const scratch = mkdtempSync(join(tmpdir(), 'sprites-2158-'));
const entry = join(scratch, 'page.mjs');
writeFileSync(
  entry,
  `import { Faction, UnitKind } from '@echoes/shared';
import { hullSpriteCanvas, loadHullArt } from ${JSON.stringify(join(game, 'hullTextures.ts'))};
const HULLS = ${JSON.stringify(HULLS)};
globalThis.drawSprites = async () => {
  const hulls = HULLS.map(([kind, faction]) => [UnitKind[kind], Faction[faction]]);
  await Promise.all(hulls.map(([kind, faction]) => loadHullArt(kind, faction)));
  const sprites = hulls.map(([kind, faction]) => hullSpriteCanvas(kind, faction));
  if (sprites.some((s) => s === null)) throw new Error('a hull has no sprite');
  const canvas = document.createElement('canvas');
  canvas.width = sprites.reduce((w, s) => w + s.width + 2, -2);
  canvas.height = Math.max(...sprites.map((s) => s.height));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#070a10';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let x = 0;
  for (const s of sprites) {
    ctx.drawImage(s, x, (canvas.height - s.height) / 2);
    x += s.width + 2;
  }
  return canvas.toDataURL('image/png');
};
`
);

try {
  const require = createRequire(import.meta.url);
  const esbuild = await import('esbuild');
  const bundle = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    loader: { '.png': 'dataurl', '.jpg': 'dataurl' },
    nodePaths: [join(repo, 'node_modules')],
    alias: { '@echoes/shared': join(repo, 'packages/shared/dist/index.js') },
    logLevel: 'warning',
  });

  const root = execSync('npm root -g', { encoding: 'utf8' }).trim();
  let playwright;
  try {
    playwright = require(`${root}/playwright`);
  } catch {
    playwright = require(`${root}/playwright-core`);
  }
  const browser = await playwright.chromium.launch({ args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const png = await page.evaluate(() => globalThis.drawSprites());
    if (errors.length > 0) throw new Error(`the page threw: ${errors.join('; ')}`);
    writeFileSync(outArg, Buffer.from(png.split(',')[1], 'base64'));
    console.log(`wrote ${outArg}`);
  } finally {
    await browser.close();
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
