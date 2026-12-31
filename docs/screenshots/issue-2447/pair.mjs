/**
 * The ribs before #2447 and after it, in one frame of one match: another
 * drive's steps are run as they are, and each picture they take is drawn three
 * times with the page's clock stopped, by the old text, the new and the old again.
 *
 *   OUT_DIR=<dir> STEPS=docs/screenshots/issue-2424/beam.mjs VIEW_W=1600 VIEW_H=900 \
 *     node .claude/skills/run-game/scripts/drive.mjs --out <dir> \
 *     --url 'http://localhost:5173/?map=kelp-labyrinth' \
 *     --steps docs/screenshots/issue-2447/pair.mjs
 *
 * STEPS is that, or docs/screenshots/issue-2368/reef/walls.mjs with
 * WAYS=drawn CAMS="corridor overview arch". It writes the world's canvas alone,
 * as `<name>-before.png`, `-after.png` and `-again.png`, for
 * tools/render-stack/framediff.mjs. The old text is `BASE`'s, out of git.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const OUT = process.env.OUT_DIR;
/** The last commit whose wall reads the noise twelve times. */
const BASE = process.env.BASE ?? '8d36e5abe';

const source = execFileSync('git', ['show', `${BASE}:packages/frontend/src/game/wallRibs.ts`], {
  encoding: 'utf8',
});
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const old = (
  await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
).wallRibsGlsl();
const steps = (await import(pathToFileURL(resolve(process.env.STEPS)).href)).default;

/** Finds the world view and teaches its ribbed ground to compile either text. */
const arm = (page) =>
  page.evaluate(async (old) => {
    const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
    let node = document.querySelector('canvas');
    while (node && !key(node, '__reactFiber$')) node = node.parentElement;
    let conn;
    let fiber = node?.[key(node, '__reactFiber$')];
    for (let up = 0; fiber && up < 60 && !conn; up++, fiber = fiber.return)
      for (
        let hook = fiber.memoizedState, i = 0;
        hook && typeof hook === 'object' && i < 300;
        i++, hook = hook.next
      )
        for (const held of [hook.memoizedState, hook.memoizedState?.current])
          conn ??= held?.renderer?.conn ?? (held?.conn?.environment ? held.conn : undefined);
    const now = (await import('/src/game/wallRibs.ts')).wallRibsGlsl();
    if (now === old) throw new Error('this tree still draws the old text');
    const ribbed = new Set();
    conn.scene.traverse(({ material }) => {
      for (const one of [material].flat())
        if (one?.customProgramCacheKey().includes(':lit-ground-ribbed-')) ribbed.add(one);
    });
    if (ribbed.size === 0) throw new Error('no ribbed ground is drawn');
    const pair = { conn, ribbed, old: false, swapped: 0 };
    for (const material of ribbed) {
      const [compile, name] = [material.onBeforeCompile, material.customProgramCacheKey];
      material.onBeforeCompile = function (shader, renderer) {
        compile.call(this, shader, renderer);
        if (!shader.fragmentShader.includes(now))
          throw new Error('the ribs are not in the program');
        if (!pair.old) return;
        shader.fragmentShader = shader.fragmentShader.replace(now, () => old);
        pair.swapped++;
      };
      material.customProgramCacheKey = function () {
        return `${name.call(this)}${pair.old ? ':before-2447' : ''}`;
      };
    }
    window.__pair = pair;
  }, old);

/** One frame, drawn by each text in turn with nothing let move between them. */
const frames = (page) =>
  page.evaluate(() => {
    const { conn, ribbed } = window.__pair;
    const stopped = performance.now();
    performance.now = () => stopped;
    try {
      const draw = (old) => {
        window.__pair.old = old;
        for (const material of ribbed) material.needsUpdate = true;
        conn.renderFrame();
        return conn.renderer.domElement.toDataURL('image/png').split(',')[1];
      };
      // Once unread, so whatever a stopped clock settles has settled.
      draw(false);
      const taken = { before: draw(true), after: draw(false), again: draw(true) };
      draw(false);
      return { taken, swapped: window.__pair.swapped };
    } finally {
      delete performance.now;
    }
  });

export default async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  let armed = false;
  const shot = async (name) => {
    if (!armed) await arm(page);
    armed = true;
    const { taken, swapped } = await frames(page);
    if (swapped === 0) throw new Error('the old text was never compiled');
    for (const [side, png] of Object.entries(taken))
      writeFileSync(join(OUT, `${name}-${side}.png`), Buffer.from(png, 'base64'));
    console.log('pair', name, 'old text compiled', swapped);
  };
  await steps({ page, shot });
};
