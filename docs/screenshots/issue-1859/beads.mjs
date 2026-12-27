// What writing the lanterns' beads cost a frame (#1859), before the step that
// stopped drawing them again and after it. The river stands 120 whole lanterns
// beside the fleet's five, and each hangs 331 points, which were written on the
// CPU every frame (jellyLight.ts `writeJellyLights`). The card hangs them since
// #2367 (docs/screenshots/issue-2367/lanterns.mjs), so both writers here are read
// out of git.
//
//   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
//     docs/screenshots/issue-1859/beads.mjs
//
// It reads the writer as it stood on `main` before the step (`BASE`, ba9b6ba0 by
// default) and as it last stood there (`AFTER`) into `.dev-loop/`, which is
// ignored, and runs both over 125 jellies: that every light agrees, and the
// milliseconds a frame each takes here. A stopwatch on this machine, in Node, and
// no budget.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { Matrix4, Vector3 } from 'three';
import { FREE_WATER_HIGH_LIFE } from '../../../packages/shared/dist/index.js';

const BASE = process.env.BASE ?? 'ba9b6ba0';
const AFTER = process.env.AFTER ?? 'c26359113';
const JELLIES = FREE_WATER_HIGH_LIFE.JELLIES.SLOTS.length + FREE_WATER_HIGH_LIFE.BLOOM.COUNT;
const root = resolve(import.meta.dirname, '../../..');
const game = resolve(root, 'packages/frontend/src/game');
mkdirSync(resolve(root, '.dev-loop'), { recursive: true });
const writerAt = async (commit) => {
  const args = ['show', `${commit}:packages/frontend/src/game/jellyLight.ts`];
  const text = execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const copy = resolve(root, `.dev-loop/jellyLight.${commit}.ts`);
  writeFileSync(
    copy,
    text.replace(/'\.\/(\w+)\.ts'/g, (_, name) =>
      JSON.stringify(pathToFileURL(resolve(game, `${name}.ts`)).href)
    )
  );
  return (await import(pathToFileURL(copy).href)).writeJellyLights;
};
const [written, writeJellyLights] = [await writerAt(BASE), await writerAt(AFTER)];

const shape = { lipY: 1.6, lipR: 3, crownY: 5.5 };
const seats = Array.from({ length: 6 }, (_, i) => new Vector3(Math.cos(i), 1.6, Math.sin(i)));
const matrix = new Matrix4().makeRotationY(0.7).setPosition(100, -30, 200);

let worst = 0;
let compared = 0;
for (const moves of [true, false]) {
  for (const time of [0, 3.3, 17.9, 250.25, 4000.5]) {
    for (const index of [0, 4, 37, JELLIES - 1]) {
      const [now, then] = [[], []];
      writeJellyLights(shape, seats, matrix, index, time, moves, (p, s, l) =>
        now.push(p.x, p.y, p.z, s, l)
      );
      written(shape, seats, matrix, index, time, moves, (p, s, l) =>
        then.push(p.x, p.y, p.z, s, l)
      );
      if (now.length !== then.length) throw new Error('the two writers hang different lights');
      now.forEach((value, i) => {
        worst = Math.max(worst, Math.abs(value - then[i]) / Math.max(1, Math.abs(then[i])));
      });
      compared += now.length / 5;
    }
  }
}
console.log(
  `${compared} lights, as ${BASE} and ${AFTER} wrote them: they differ by ${worst.toExponential(1)} at most, of their own size`
);

const light = () => {};
for (const [name, write] of [
  [`as ${BASE} wrote them`, written],
  [`as ${AFTER} wrote them`, writeJellyLights],
]) {
  for (const moves of [true, false]) {
    for (let warm = 0; warm < 30; warm++) {
      for (let i = 0; i < JELLIES; i++) write(shape, seats, matrix, i, warm / 60, moves, light);
    }
    const frames = 300;
    const from = performance.now();
    for (let f = 0; f < frames; f++) {
      for (let i = 0; i < JELLIES; i++) write(shape, seats, matrix, i, 10 + f / 60, moves, light);
    }
    console.log(
      `${JELLIES} jellies, ${name}, ${moves ? 'moving' : 'held'}: ` +
        `${((performance.now() - from) / frames).toFixed(2)} ms a frame`
    );
  }
}
