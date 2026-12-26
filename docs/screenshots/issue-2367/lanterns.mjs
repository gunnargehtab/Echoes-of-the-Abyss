// Whether the card hangs a lantern's lights where the page's thread used to write them,
// one at a time (#2367; jellyLight.ts `JellyLights`).
//
//   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
//     docs/screenshots/issue-2367/lanterns.mjs
//
// It reads the writer as it last stood on `main` out of git (`BASE`) into `.dev-loop/`,
// which is ignored, and runs it over 24 jellies at six moments. Then a headless Chromium
// compiles the points' own material, with one change at its end: each light's place and
// level go into a pixel of their own, which are read back. Slot 20 is one the ground
// refuses, and no light of it may shine.
import { execFileSync, execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';

const BASE = process.env.BASE ?? 'c26359113';
const root = resolve(import.meta.dirname, '../../..');
const game = resolve(root, 'packages/frontend/src/game');
const scratch = resolve(root, '.dev-loop');
mkdirSync(scratch, { recursive: true });
const writer = resolve(scratch, 'jellyLight.base.ts');
writeFileSync(
  writer,
  execFileSync('git', ['show', `${BASE}:packages/frontend/src/game/jellyLight.ts`], {
    cwd: root,
    encoding: 'utf8',
  }).replace(/'\.\/(\w+)\.ts'/g, (_, name) =>
    JSON.stringify(pathToFileURL(resolve(game, `${name}.ts`)).href)
  )
);
const { writeJellyLights, jellyWaveGain } = await import(pathToFileURL(writer).href);

const JELLIES = 24;
const NEAR = 15; // the ones after these take the far bloom's softer wave
const REFUSED = 20;
const shape = { lipY: 1.7, lipR: 3.2, crownY: 5.1 };
const seats = Array.from({ length: 6 }, (_, i) => {
  const bearing = (i * Math.PI) / 3;
  return [shape.lipR * Math.cos(bearing), shape.lipY, shape.lipR * Math.sin(bearing)];
});
let seed = 11;
const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const matrices = Array.from({ length: JELLIES }, (_, i) =>
  i === REFUSED
    ? new Matrix4().makeScale(0, 0, 0).setPosition(5, 6, 7)
    : new Matrix4().compose(
        new Vector3(next() * 8000, -next() * 300, next() * 8000),
        new Quaternion().setFromEuler(new Euler(next(), next() * 6, next())),
        new Vector3().setScalar(0.6 + next())
      )
);
const moments = [0, 3.7, 61.25, 912.4, 3599.9].map((timeS) => ({ timeS, moves: true }));
moments.push({ timeS: 50, moves: false });

const page = `
import * as T from 'three';
import { JellyLights, jellyUniforms } from ${JSON.stringify(resolve(game, 'jellyLight.ts'))};
window.read = ({ shape, seats, matrices, near, moments }) => {
  const renderer = new T.WebGLRenderer();
  if (!renderer.getContext().getExtension('EXT_color_buffer_float')) throw new Error('no float target');
  const cloud = new JellyLights();
  const bells = new T.InstancedBufferAttribute(Float32Array.from(matrices.flat()), 16);
  cloud.hang(shape, seats.map((at) => new T.Vector3(...at)), bells);
  const { geometry, material } = cloud.points;
  const each = geometry.getAttribute('position').count;
  const [wide, high] = [512, Math.ceil((each * matrices.length) / 512)];
  const { vertexShader: source, fragmentShader } = T.ShaderLib.points;
  const shader = { vertexShader: source, fragmentShader, uniforms: T.UniformsUtils.clone(T.ShaderLib.points.uniforms) };
  material.onBeforeCompile(shader);
  const end = shader.vertexShader.lastIndexOf('}');
  const probe = new T.ShaderMaterial({
    glslVersion: T.GLSL3,
    uniforms: shader.uniforms,
    depthTest: false,
    vertexShader: 'flat out vec4 vRead;\\n' + shader.vertexShader.slice(0, end) + \`
      vRead = vec4( transformed, aGlow.y * jellyLit.w );
      int slot = gl_InstanceID * \${each} + gl_VertexID;
      vec2 at = ( vec2( slot % \${wide}, slot / \${wide} ) + 0.5 ) / vec2( \${wide}, \${high} );
      gl_Position = vec4( at * 2.0 - 1.0, 0.0, 1.0 );
      gl_PointSize = 1.0;
    }\`,
    fragmentShader: 'flat in vec4 vRead; out vec4 light; void main() { light = vRead; }',
  });
  const target = new T.WebGLRenderTarget(wide, high, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const points = new T.Points(geometry, probe);
  points.frustumCulled = false;
  const scene = new T.Scene().add(points);
  renderer.setRenderTarget(target);
  return moments.map(({ timeS, moves }) => {
    const uniforms = jellyUniforms(shape);
    uniforms.uJellyTime.value = timeS;
    uniforms.uJellyMoves.value = moves ? 1 : 0;
    uniforms.uJellyNear.value = near;
    cloud.update(uniforms, matrices.length, matrices.length);
    renderer.render(scene, new T.OrthographicCamera());
    const pixels = new Float32Array(wide * high * 4);
    renderer.readRenderTargetPixels(target, 0, 0, wide, high, pixels);
    return Array.from(pixels.subarray(0, each * matrices.length * 4));
  });
};`;
const bundle = resolve(scratch, 'lanterns.js');
await build({
  stdin: { contents: page, resolveDir: resolve(root, 'packages/frontend'), loader: 'js' },
  bundle: true,
  format: 'iife',
  outfile: bundle,
  logLevel: 'error',
});
const global = execSync('npm root -g').toString().trim();
const { chromium } = createRequire(import.meta.url)(`${global}/playwright/index.js`);
const browser = await chromium.launch();
const tab = await browser.newPage();
tab.on('pageerror', (error) => console.error(String(error)));
await tab.setContent('<html></html>');
await tab.addScriptTag({ path: bundle });
const read = await tab.evaluate((job) => window.read(job), {
  shape,
  seats,
  matrices: matrices.map((matrix) => matrix.toArray()),
  near: NEAR,
  moments,
});
await browser.close();

let [compared, farthestM, level, shining] = [0, 0, 0, 0];
moments.forEach(({ timeS, moves }, m) => {
  let slot = 0;
  for (let i = 0; i < JELLIES; i++) {
    const compare = (at, _sizeM, written) => {
      const [x, y, z, drawn] = read[m].slice(slot * 4, slot * 4 + 4);
      slot++;
      if (i === REFUSED) {
        if (drawn !== 0) shining++;
        return;
      }
      farthestM = Math.max(farthestM, Math.hypot(x - at.x, y - at.y, z - at.z));
      level = Math.max(level, Math.abs(drawn - written));
      compared++;
    };
    const at = seats.map((seat) => new Vector3(...seat));
    writeJellyLights(shape, at, matrices[i], i, timeS, moves, compare, jellyWaveGain(i >= NEAR));
  }
});
console.log(
  `${compared} lights on the card and as ${BASE} wrote them: ${(farthestM * 1000).toFixed(1)} mm apart at most, ` +
    `on a map 8 km wide; levels ${level.toExponential(1)} apart; ${shining} lights of the refused slot shine`
);
