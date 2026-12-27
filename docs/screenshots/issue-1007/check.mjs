/**
 * What docs/webgpu-feasibility.md says three's WebGPU renderer does, run
 * rather than read. Not the game: two pages draw the same small scenes, one
 * through WebGLRenderer with the game's own patches and one through
 * WebGPURenderer, on the client's own copy of three.
 *
 *   node docs/screenshots/issue-1007/check.mjs            # what the renderer does
 *   node docs/screenshots/issue-1007/check.mjs --timing   # the CPU time of many draws
 *   … --headed --channel msedge                           # on a GPU
 *
 * Prints a table and writes the same readings to `checks.json` or
 * `timing.json` beside `--out`, which defaults to `.dev-loop/webgpu`.
 */
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..', '..');
const THREE_DIR = join(root, 'packages/frontend/node_modules/three');
const flag = (name) => process.argv.includes(`--${name}`);
const value = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? fallback : process.argv[at + 1];
};
const OUT = resolve(value('out', join(root, '.dev-loop', 'webgpu')));

function playwright() {
  const global = execSync('npm root -g', { encoding: 'utf8' }).trim();
  for (const name of ['playwright', `${global}/playwright/index.js`]) {
    try {
      return require(name);
    } catch {
      continue;
    }
  }
  throw new Error('Could not load Playwright; install it globally (`npm i -g playwright`).');
}

/** One page's script, bundled against the client's three and never the root's r169. */
async function bundle(page) {
  const { outputFiles } = await require('esbuild').build({
    entryPoints: [join(here, `${page}.mjs`)],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    logLevel: 'error',
    alias: {
      'three/webgpu': join(THREE_DIR, 'build/three.webgpu.js'),
      'three/tsl': join(THREE_DIR, 'build/three.tsl.js'),
      three: join(THREE_DIR, 'build/three.module.js'),
    },
  });
  return outputFiles[0].text;
}
const SCRIPT = { webgl: await bundle('webgl'), webgpu: await bundle('webgpu') };

/**
 * Headless Chromium has no WebGPU adapter unless asked, and its default flags
 * lose the GPU process on the first WebGPU canvas: SwiftShader has to draw
 * both APIs. A headed browser on a GPU takes none of this.
 */
const SOFTWARE = [
  '--enable-unsafe-webgpu',
  '--use-angle=vulkan',
  '--enable-features=Vulkan',
  '--use-vulkan=swiftshader',
  '--use-webgpu-adapter=swiftshader',
  '--ignore-gpu-blocklist',
];

let drawnBy = null;
/** Run `name` in a browser of its own, so no page inherits another's GPU process. */
async function inPage(page, name, options = {}, query = '') {
  const browser = await playwright().chromium.launch({
    headless: !flag('headed'),
    channel: value('channel', undefined),
    args: flag('headed') ? [] : SOFTWARE,
  });
  try {
    const tab = await browser.newPage();
    const said = [];
    tab.on('console', (m) => /error|warn/.test(m.type()) && said.push(m.text().slice(0, 160)));
    // Cross-origin isolation gives performance.now() its 5 µs step.
    const headers = {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    };
    await tab.route('**/*', (route) =>
      route.request().url().endsWith('/page.js')
        ? route.fulfill({ contentType: 'text/javascript', body: SCRIPT[page], headers })
        : route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><body></body><script src="/page.js"></script>',
            headers,
          })
    );
    await tab.goto(`http://localhost:9/${query}`);
    await tab.waitForFunction(() => window.ready);
    const got = await tab.evaluate(([fn, o]) => window[fn](o), [name, options]);
    drawnBy ??= {
      browser: browser.version(),
      gpu: await tab.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        const named = gl?.getExtension('WEBGL_debug_renderer_info');
        return named ? gl.getParameter(named.UNMASKED_RENDERER_WEBGL) : 'unnamed';
      }),
    };
    // A readback's performance note is the harness's own, and a refused copy is in `errors`.
    const heard = [...new Set(said)].filter(
      (line) =>
        !/ReadPixels|CopyFramebuffer|sample count|CommandBuffer|RenderPipeline|inter-stage/i.test(
          line
        )
    );
    return { ...got, said: heard };
  } finally {
    await browser.close();
  }
}

/**
 * How far frame `b` is from frame `a`: the most any channel differs, how many
 * pixels differ by more than 1, and how many of those lie on no edge of `a`,
 * where a pixel is an edge's when a neighbour differs from it by more than 8.
 */
function differ(a, b) {
  const pixels = a.length / 4;
  const side = Math.sqrt(pixels);
  const apart = (p, i, q, j) => Math.max(...[0, 1, 2].map((k) => Math.abs(p[i + k] - q[j + k])));
  const inside = (v) => Math.min(side - 1, Math.max(0, v));
  const onEdge = (x, y) =>
    [-1, 0, 1].some((dy) =>
      [-1, 0, 1].some((dx) => {
        const beside = (inside(y + dy) * side + inside(x + dx)) * 4;
        return apart(a, (y * side + x) * 4, a, beside) > 8;
      })
    );
  let most = 0;
  let past = 0;
  let offEdges = 0;
  for (let n = 0; n < pixels; n++) {
    const d = apart(a, n * 4, b, n * 4);
    most = Math.max(most, d);
    if (d <= 1) continue;
    past++;
    if (!onEdge(n % side, Math.floor(n / side))) offEdges++;
  }
  return { mostOf255: most, pixelsPastOne: past, ofThoseOffEdges: offEdges, pixels };
}

/** How far two linear pictures of one ball are apart, in percent of the first, where it is lit. */
function apart(a, b) {
  const off = [];
  for (let i = 0; i < a.length; i++)
    if (i % 4 !== 3 && a[i] > 0.002) off.push(100 * Math.abs(b[i] / a[i] - 1));
  const mean = off.reduce((sum, v) => sum + v, 0) / off.length;
  return { mean: Number(mean.toFixed(2)), most: Number(Math.max(...off).toFixed(2)) };
}

async function checks() {
  const [webgl, webgpu, fallback] = await Promise.all([
    inPage('webgl', 'checks'),
    inPage('webgpu', 'checks'),
    inPage('webgpu', 'checks', {}, '?fallback=1'),
  ]);
  const frames = {
    webgpu: differ(webgl.frame, webgpu.frame),
    fallback: differ(webgl.frame, fallback.frame),
    fallbackThroughTarget: differ(webgl.frame, fallback.frameThroughTarget),
  };
  const offPercent = {
    environment: apart(webgl.environment.ball, webgpu.environment.ball),
    addedLight: apart(webgl.addedLight, webgpu.addedLight),
  };
  for (const page of [webgl, webgpu, fallback]) {
    delete page.frame;
    delete page.frameThroughTarget;
    delete page.environment?.ball;
    delete page.addedLight;
  }
  return { frameAgainstWebGL: frames, offPercent, webgl, webgpu, fallback };
}

const RENDERERS = {
  WebGLRenderer: ['webgl', {}, ''],
  'WebGPURenderer, its default': ['webgpu', { direct: false }, ''],
  'WebGPURenderer, direct': ['webgpu', { direct: true }, ''],
  'WebGPURenderer on WebGL 2': ['webgpu', { direct: false }, '?fallback=1'],
};
/** 166 of the 591 draws of one of each own model at Low are lamps, which mark the stencil. */
const LAMPS = 0.28;
const SHAPES = [
  { shape: 'instanced', moving: 0.5, lamps: LAMPS, draws: 70 },
  { shape: 'instanced', moving: 0.5, lamps: LAMPS, draws: 270 },
  { shape: 'instanced', moving: 0.5, lamps: LAMPS, draws: 270, bundled: true },
  { shape: 'plain', moving: 0, draws: 270 },
  { shape: 'plain', moving: 0, draws: 270, bundled: true },
];

async function timing() {
  const only = value('shapes', SHAPES.map((_, i) => i).join(','))
    .split(',')
    .map(Number);
  const rows = [];
  for (const i of only) {
    for (const [name, [page, options, query]] of Object.entries(RENDERERS)) {
      // Only three's WebGPU build records a bundle, and only its direct route is timed on one.
      if (SHAPES[i].bundled && !options.direct) continue;
      const runs = [];
      // One browser at a time: two would time each other.
      for (let r = 0; r < Number(value('runs', 3)); r++)
        runs.push(await inPage(page, 'timing', { ...SHAPES[i], ...options }, query));
      const medians = runs.map((run) => Number(run.median.toFixed(3)));
      const firsts = runs.map((run) => Number(run.first.toFixed(1)));
      rows.push({ ...SHAPES[i], renderer: name, medianMs: medians, firstMs: firsts });
      console.log(JSON.stringify(rows.at(-1)));
    }
  }
  return rows;
}

const { version } = JSON.parse(readFileSync(join(THREE_DIR, 'package.json'), 'utf8'));
const readings = flag('timing') ? { rows: await timing() } : await checks();
const got = JSON.stringify({ three: version, ...drawnBy, ...readings }, null, 2);
if (!flag('timing')) console.log(got);
mkdirSync(OUT, { recursive: true });
const file = join(OUT, flag('timing') ? 'timing.json' : 'checks.json');
// One row or one short list a line: the readings are read as a table.
const compact = got.replace(
  /\[\s+([^[\]{}]*?)\s+\]/g,
  (_, list) => `[${list.replace(/\s+/g, ' ')}]`
);
writeFileSync(file, `${compact}\n`);
console.log(`wrote ${file}`);
