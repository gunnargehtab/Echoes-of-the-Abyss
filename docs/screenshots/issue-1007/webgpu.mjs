/** three's WebGPURenderer, drawing what webgl.mjs draws, and the routes the note names. */
import * as THREE from 'three/webgpu';
import {
  Fn,
  cameraViewMatrix,
  emissive,
  float,
  frontFacing,
  instancedBufferAttribute,
  max,
  mix,
  output,
  positionGeometry,
  positionView,
  positionWorld,
  select,
  smoothstep,
  texture,
  toneMapping,
  uv,
  varying,
  vec3,
  vec4,
  workingToColorSpace,
} from 'three/tsl';
import { ShaderMaterial } from '../../../packages/frontend/node_modules/three/src/materials/ShaderMaterial.js';
import { waterEnvironmentSource } from '../../../packages/frontend/src/game/modelLighting.ts';
import { DEPTH_VISUAL_M_PER_M } from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { WATER_RAMP_DEPTHS_M, waterColorAt } from '../../../packages/frontend/src/game/water.ts';
import {
  ADDED,
  CONSTANT_BLEND,
  FOG_DENSITY,
  SIZE,
  litBall,
  manyDraws,
  metalBall,
  smallFrame,
  timeFrames,
} from './scene.mjs';

const errors = [];
const options = Object.fromEntries(new URLSearchParams(location.search));

async function made(size = SIZE, more = {}) {
  const renderer = new THREE.WebGPURenderer({
    antialias: true,
    stencil: true,
    forceWebGL: options.fallback === '1',
    ...more,
  });
  renderer.setSize(size, size, false);
  await renderer.init();
  renderer.backend.device?.addEventListener('uncapturederror', ({ error }) =>
    errors.push(error.message.replace(/\s+/g, ' ').slice(0, 200))
  );
  return renderer;
}

/** The WebGL 2 fallback hands rows back bottom first, as WebGL does: turned to match. */
function topFirst(up, w, h) {
  const down = new up.constructor(up.length);
  for (let y = 0; y < h; y++)
    down.set(up.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  return down;
}

/** The canvas as bytes, top row first, copied by hand in the task that drew it. */
async function readCanvas(renderer) {
  const { backend } = renderer;
  const { width: w, height: h } = renderer.domElement;
  if (!backend.isWebGPUBackend) {
    const { gl } = backend;
    const px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return topFirst(px, w, h);
  }
  const { device } = backend;
  const drawn = backend.context.getCurrentTexture();
  const bytesPerRow = Math.ceil((w * 4) / 256) * 256;
  const buffer = device.createBuffer({
    size: bytesPerRow * h,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
  });
  const encoder = device.createCommandEncoder();
  encoder.copyTextureToBuffer({ texture: drawn }, { buffer, bytesPerRow }, [w, h]);
  device.queue.submit([encoder.finish()]);
  await buffer.mapAsync(GPUMapMode.READ);
  const rows = new Uint8Array(buffer.getMappedRange());
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    out.set(rows.subarray(y * bytesPerRow, y * bytesPerRow + w * 4), y * w * 4);
  if (drawn.format === 'bgra8unorm')
    for (let i = 0; i < out.length; i += 4) [out[i], out[i + 2]] = [out[i + 2], out[i]];
  return out;
}

const flat = () => {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  camera.position.z = 5;
  return camera;
};
const quad = (material) =>
  new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

async function shot(scene) {
  const renderer = await made();
  renderer.render(scene, flat());
  const px = await readCanvas(renderer);
  const at = (SIZE / 2) * (SIZE + 1) * 4;
  let lit = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 60) lit++;
  return { centre: [...px.slice(at, at + 3)], lit };
}

/** The water's colour at a depth: the game's own table by water.ts's own chain of mixes. */
const waterColor = (depthM) => {
  const stops = WATER_RAMP_DEPTHS_M.map((d) => Object.values(waterColorAt(d)));
  const d = depthM.clamp(0, WATER_RAMP_DEPTHS_M.at(-1));
  return stops
    .slice(1)
    .reduce(
      (c, stop, i) =>
        mix(c, vec3(...stop), smoothstep(WATER_RAMP_DEPTHS_M[i], WATER_RAMP_DEPTHS_M[i + 1], d)),
      vec3(...stops[0])
    );
};
const encode = (rgb) => workingToColorSpace(vec4(rgb, 1), THREE.SRGBColorSpace).rgb;

/**
 * Low's whole ending as one node, which DirectRenderPipeline puts at the end of
 * every material: the curve on surface light with the glow added after it
 * (modelLighting.ts), the encode, then the water's fog over encoded values
 * (water.ts). A material opts out by the flags it already carries.
 */
const lowEnding = Fn((_, { material }) => {
  const c = output.rgb.toVar();
  if (material.toneMapped !== false) {
    const surface = vec4(output.rgb.sub(emissive).max(0), 1);
    c.assign(toneMapping(THREE.ACESFilmicToneMapping, float(1), surface).rgb.add(emissive));
    c.divAssign(max(1, max(c.r, max(c.g, c.b))));
  }
  c.assign(encode(c));
  if (material.fog === true) {
    const swim = positionView.z.mul(FOG_DENSITY);
    const water = waterColor(positionWorld.y.div(DEPTH_VISUAL_M_PER_M).negate());
    c.assign(mix(c, encode(water), swim.mul(swim).negate().exp().oneMinus()));
  }
  return vec4(c, output.a);
});

const lowPipeline = (renderer) => {
  const pipeline = new THREE.DirectRenderPipeline(renderer, lowEnding());
  pipeline.outputColorTransform = false;
  return pipeline;
};

/** Read one texel of a float target: `x` and `y` as shares of it, from the top left. */
async function texel(renderer, target, x, y) {
  const { width: w, height: h } = target;
  const px = await renderer.readRenderTargetPixelsAsync(target, 0, 0, w, h);
  const at = (Math.floor(y * h) * w + Math.floor(x * w)) * 4;
  return [...px.slice(at, at + 4)].map((v) => Number(v.toFixed(4)));
}

/** A quad over the left half of the view, half way into its depth. */
const leftHalf = (material) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 2), material);
  mesh.position.x = -0.5;
  return new THREE.Scene().add(mesh);
};
/** A full-screen draw that writes `node` as it is, into a float target. */
async function writeOut(renderer, node) {
  const material = new THREE.NodeMaterial();
  material.fragmentNode = node;
  material.depthTest = false;
  const target = new THREE.RenderTarget(32, 32, { type: THREE.FloatType });
  renderer.setRenderTarget(target);
  renderer.render(quad(material), flat());
  renderer.setRenderTarget(null);
  return {
    left: await texel(renderer, target, 0.25, 0.5),
    right: await texel(renderer, target, 0.75, 0.5),
  };
}

/** The halo's and the colour split's copies, taken inside the canvas pass. */
async function canvasCopies() {
  const renderer = await made(32);
  const depth = new THREE.DepthTexture(32, 32, THREE.UnsignedInt248Type);
  depth.format = THREE.DepthStencilFormat;
  const colour = new THREE.FramebufferTexture(32, 32);
  const scene = leftHalf(new THREE.MeshBasicMaterial({ color: 0x40d0ff, toneMapped: false }));
  scene.children[0].onAfterRender = () => {
    renderer.copyFramebufferToTexture(depth);
    renderer.copyFramebufferToTexture(colour);
  };
  const pipeline = lowPipeline(renderer);
  for (const child of scene.children) child.material.fog = false;
  pipeline.render(scene, flat());
  const held = renderer.backend.get(depth).texture;
  const read = await writeOut(renderer, vec4(texture(depth, uv()).r, 0, 0, 1));
  const painted = await writeOut(renderer, texture(colour, uv()));
  return {
    depthSamples: held.sampleCount,
    depthFormat: held.format,
    depthRead: [read.left[0], read.right[0]],
    colourRead: painted.left.map((v) => Math.round(v * 255)),
    errors: errors.splice(0),
  };
}

/**
 * The halo's composite: a second draw onto the canvas, kept off what a lamp
 * marked in the stencil by the first. And the same depth copy asked for once
 * the canvas pass has ended, which is when the client takes it today.
 */
async function laterDraw() {
  const renderer = await made(32);
  const lamp = new THREE.MeshBasicMaterial({ color: 0x40d0ff, toneMapped: false, fog: false });
  Object.assign(lamp, { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp });
  lowPipeline(renderer).render(leftHalf(lamp), flat());
  const add = new THREE.NodeMaterial();
  add.fragmentNode = vec4(1, 0, 0, 1);
  add.depthTest = false;
  Object.assign(add, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
  const asWritten = new THREE.DirectRenderPipeline(renderer);
  asWritten.outputColorTransform = false;
  renderer.autoClear = false;
  asWritten.render(quad(add), flat());
  const px = await readCanvas(renderer);
  const at = (x) => [...px.slice((16 * 32 + x) * 4, (16 * 32 + x) * 4 + 3)];
  const depth = new THREE.DepthTexture(32, 32, THREE.UnsignedInt248Type);
  depth.format = THREE.DepthStencilFormat;
  let copyAfterThePass = 'ran';
  try {
    renderer.copyFramebufferToTexture(depth);
    const read = await writeOut(renderer, vec4(texture(depth, uv()).r, 0, 0, 1));
    copyAfterThePass = [read.left[0], read.right[0]];
  } catch (error) {
    copyAfterThePass = error.message.slice(0, 160);
  }
  return { marked: at(8), unmarked: at(24), copyAfterThePass, errors: errors.splice(0) };
}

/** High's world target: four samples of half-float with a depth texture, alpha a hair under zero. */
async function worldTarget() {
  const renderer = await made(32);
  const target = new THREE.RenderTarget(32, 32, {
    samples: 4,
    type: THREE.HalfFloatType,
    depthTexture: new THREE.DepthTexture(32, 32, THREE.UnsignedIntType),
  });
  const alphaOf = async (material) => {
    renderer.setRenderTarget(target);
    renderer.render(leftHalf(material), flat());
    renderer.setRenderTarget(null);
    return (await writeOut(renderer, vec4(texture(target.texture, uv()).a, 0, 0, 1))).left[0];
  };
  const raw = new THREE.NodeMaterial();
  raw.fragmentNode = vec4(0, 0, 0, -0.01);
  const basic = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.NoBlending });
  basic.opacityNode = float(-0.01);
  const alphaByFragmentNode = await alphaOf(raw);
  const alphaByOpacity = await alphaOf(basic);
  const read = await writeOut(renderer, vec4(texture(target.depthTexture, uv()).r, 0, 0, 1));
  return {
    depthSamples: renderer.backend.get(target.depthTexture).texture.sampleCount,
    depthRead: [read.left[0], read.right[0]],
    alphaByFragmentNode,
    alphaByOpacity,
    errors: errors.splice(0),
  };
}

/** A thousand sized points as one instanced sprite. */
async function sprites() {
  const renderer = await made();
  const places = new Float32Array(3000).map(() => Math.random() * 2 - 1);
  const material = new THREE.PointsNodeMaterial({ size: 4, sizeAttenuation: false });
  material.positionNode = instancedBufferAttribute(new THREE.InstancedBufferAttribute(places, 3));
  const cloud = new THREE.Sprite(material);
  cloud.count = 1000;
  cloud.frustumCulled = false;
  renderer.info.autoReset = false;
  const pipeline = lowPipeline(renderer);
  material.fog = false;
  pipeline.render(new THREE.Scene().add(cloud), flat());
  const { drawCalls, triangles } = renderer.info.render;
  return { drawCalls, triangles, errors: errors.splice(0) };
}

/** A scene's light in a float target, before any curve or encode. */
async function linear(renderer, scene) {
  const target = new THREE.RenderTarget(SIZE, SIZE, { type: THREE.FloatType });
  renderer.setRenderTarget(target);
  renderer.render(scene, flat());
  return [...(await renderer.readRenderTargetPixelsAsync(target, 0, 0, SIZE, SIZE))];
}

/** The client's environment, baked by the same call, on a metal ball that shows little else. */
async function environment() {
  const renderer = await made();
  const baked = new THREE.PMREMGenerator(renderer).fromEquirectangular(waterEnvironmentSource());
  return {
    ball: await linear(renderer, metalBall(THREE, baked.texture)),
    bytes: baked.width * baked.height * 8,
  };
}

/** Light added inside three's own light sums, by a lighting node the material returns. */
class AddedLight extends THREE.LightingNode {
  setup(builder) {
    const { irradiance, radiance } = builder.context;
    irradiance.addAssign(vec3(...ADDED.irradiance));
    radiance.addAssign(vec3(...ADDED.radiance));
    builder.lightsNode.setupDirectLight(builder, this, {
      lightDirection: cameraViewMatrix.mul(vec4(...ADDED.beam.towards, 0)).xyz.normalize(),
      lightColor: vec3(...ADDED.beam.colour),
    });
  }
}
class WorldLitMaterial extends THREE.MeshStandardNodeMaterial {
  setupMaterialLightings(builder) {
    return [...super.setupMaterialLightings(builder), new AddedLight()];
  }
}

/**
 * How many pipelines the first frame still builds after `compileAsync`, over
 * the ground, the hull and the lamp, which take two between them. The default
 * route builds one, its own output pass. The direct route has no compile of
 * its own: `own` sets round the compile what its `render` sets round the draw.
 */
async function builtByTheFirstFrame(route) {
  const renderer = await made(32);
  const { device } = renderer.backend;
  const make = device.createRenderPipeline.bind(device);
  let built = 0;
  device.createRenderPipeline = (descriptor) => (built++, make(descriptor));
  const pipeline = new THREE.DirectRenderPipeline(renderer);
  const { scene, camera } = smallFrame(THREE);
  scene.children.splice(-2);
  const { contextNode, outputColorSpace } = renderer;
  if (route === 'own') {
    pipeline._update();
    renderer.contextNode = pipeline._contextNode;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  }
  await renderer.compileAsync(scene, camera);
  Object.assign(renderer, { contextNode, outputColorSpace });
  built = 0;
  if (route === 'default') renderer.render(scene, camera);
  else pipeline.render(scene, camera);
  return built;
}

/** The small frame by the direct route again, into a 4-sample target rather than the canvas. */
async function frameThroughTarget() {
  const renderer = await made();
  const target = new THREE.RenderTarget(SIZE, SIZE, { samples: 4 });
  renderer.setOutputRenderTarget(target);
  renderer.setRenderTarget(target);
  const { scene, camera } = smallFrame(THREE);
  lowPipeline(renderer).render(scene, camera);
  const px = await renderer.readRenderTargetPixelsAsync(target, 0, 0, SIZE, SIZE);
  return [...(renderer.backend.isWebGPUBackend ? px : topFirst(px, SIZE, SIZE))];
}

/**
 * An instanced quad in a recorded bundle, moved from side to side of the view
 * on each of ten frames: whether every frame drew it where it stood, and on
 * which frames the bundle was recorded.
 */
async function bundleMoves() {
  const renderer = await made(32);
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 2),
    new THREE.MeshBasicMaterial({ color: 0x40d0ff, toneMapped: false, fog: false }),
    1
  );
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const group = new THREE.BundleGroup();
  group.add(mesh);
  const scene = new THREE.Scene().add(group);
  const recordedOn = [];
  let frame = 0;
  const begin = renderer.backend.beginBundle.bind(renderer.backend);
  renderer.backend.beginBundle = (context) => (recordedOn.push(frame), begin(context));
  const pipeline = lowPipeline(renderer);
  // One camera throughout: a bundle is kept a camera, as well as a group.
  const camera = flat();
  let drawnInPlace = 0;
  for (; frame < 10; frame++) {
    const right = frame % 2 === 1;
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(right ? 0.5 : -0.5, 0, 0));
    mesh.instanceMatrix.needsUpdate = true;
    pipeline.render(scene, camera);
    const px = await readCanvas(renderer);
    const lit = [8, 24].map((at) => px[(16 * 32 + at) * 4 + 2] > 200);
    if (lit[0] === !right && lit[1] === right) drawnInPlace++;
  }
  return { frames: frame, drawnInPlace, recordedOn, errors: errors.splice(0) };
}

/**
 * A recorded model in a frame with something else in it: a mark blended in
 * front of it, and the depth copy the halo takes from the last draw. Drawn in
 * the pass with the rest, and then in a `render()` of its own before them.
 * `counted` is what `renderer.info` reads on the second frame, when the bundle
 * is replayed.
 */
async function bundleAmong({ bundled, apart }) {
  const renderer = await made(32);
  const paint = (color, more) =>
    new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false, ...more });
  const model = leftHalf(paint(0x2040ff)).children[0];
  const holder = bundled ? new THREE.BundleGroup() : new THREE.Group();
  holder.add(model);
  const mark = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    paint(0xff0000, { transparent: true, opacity: 0.5, depthWrite: false })
  );
  mark.position.z = 1;
  const depth = new THREE.DepthTexture(32, 32, THREE.UnsignedInt248Type);
  depth.format = THREE.DepthStencilFormat;
  mark.onAfterRender = () => renderer.copyFramebufferToTexture(depth);
  const first = new THREE.Scene().add(holder);
  const rest = apart ? new THREE.Scene().add(mark) : first.add(mark);
  const pipeline = lowPipeline(renderer);
  const camera = flat();
  renderer.info.autoReset = false;
  let counted = 0;
  for (let frame = 0; frame < 2; frame++) {
    renderer.info.reset();
    renderer.autoClear = true;
    pipeline.render(first, camera);
    if (apart) {
      renderer.autoClear = false;
      pipeline.render(rest, camera);
    }
    counted = renderer.info.render.drawCalls;
  }
  const px = await readCanvas(renderer);
  const read = await writeOut(renderer, vec4(texture(depth, uv()).r, 0, 0, 1));
  return {
    markShowsOverIt: px[(16 * 32 + 8) * 4] > 100,
    depthCopied: read.left[0],
    counted,
    errors: errors.splice(0),
  };
}

/**
 * A lamp that marks the stencil, a nearer plate that hides it, and the halo's
 * composite, kept off what is marked: does the composite land on the plate, as
 * it must? `lamp` and `plate` say where each draws: in the bundle, loose in the
 * `render()` that replays it, or in a second one.
 */
async function hiddenLamp({ lamp: lampAt, plate: plateAt }) {
  const renderer = await made(32);
  const paint = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false });
  const lamp = leftHalf(paint(0x40d0ff)).children[0];
  Object.assign(lamp.material, { stencilWrite: true, stencilRef: 1 });
  lamp.material.stencilZPass = THREE.ReplaceStencilOp;
  lamp.renderOrder = 1;
  const plate = leftHalf(paint(0x204020)).children[0];
  plate.position.z = 1;
  const bundle = new THREE.BundleGroup();
  const first = new THREE.Scene().add(bundle);
  const second = new THREE.Scene();
  const home = { bundle, first, second };
  home[plateAt].add(plate);
  home[lampAt].add(lamp);
  const pipeline = lowPipeline(renderer);
  const camera = flat();
  try {
    pipeline.render(first, camera);
    renderer.autoClear = false;
    pipeline.render(second, camera);
  } catch (error) {
    errors.length = 0;
    return error.message;
  }
  const add = new THREE.NodeMaterial();
  add.fragmentNode = vec4(1, 0, 0, 1);
  add.depthTest = false;
  Object.assign(add, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc });
  pipeline.render(quad(add), camera);
  const px = await readCanvas(renderer);
  return px[(16 * 32 + 8) * 4] > 200 ? 'lands' : 'a hole';
}

/**
 * How many values a vertex program may hand a fragment one: WebGPU promises 16,
 * and three asks the device for no more unless told to.
 */
async function handedOver(count, { requiredLimits, facing = false } = {}) {
  const renderer = await made(32, { requiredLimits });
  let sum = vec4(0);
  for (let i = 0; i < count; i++) sum = sum.add(varying(vec4(positionGeometry, i).mul(0.01)));
  await writeOut(renderer, facing ? select(frontFacing, sum, sum.mul(0.5)) : sum);
  await new Promise((done) => setTimeout(done, 50));
  return { drew: errors.splice(0).length === 0 };
}

/** A pane over blue, half of it by a constant, as `blendSwimByCoverage` blends a glass roof. */
function constantPane(more = {}) {
  const scene = quad(new THREE.MeshBasicMaterial({ color: 0x0000ff, toneMapped: false }));
  const pane = new THREE.MeshBasicMaterial({ color: 0xff0000, toneMapped: false });
  Object.assign(pane, CONSTANT_BLEND(THREE), more);
  const over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pane);
  over.position.z = 1;
  return scene.add(over);
}

/** What a scene draws by the direct route: calls, triangles, and its centre. */
async function drawn(scene) {
  const renderer = await made(32);
  renderer.info.autoReset = false;
  lowPipeline(renderer).render(scene, flat());
  const px = await readCanvas(renderer);
  const { drawCalls, triangles } = renderer.info.render;
  return {
    drawCalls,
    triangles,
    centre: [...px.slice((16 * 32 + 16) * 4, (16 * 32 + 16) * 4 + 3)],
  };
}

/** One grey through `colorNode`, which takes the pipeline's ending, and through `fragmentNode`. */
async function endingOn() {
  const grey = (material) => drawn(quad(material)).then(({ centre }) => centre[0]);
  const byColour = new THREE.MeshBasicNodeMaterial({ toneMapped: false, fog: false });
  byColour.colorNode = vec3(0.25);
  const byFragment = new THREE.NodeMaterial();
  byFragment.fragmentNode = vec4(0.25, 0.25, 0.25, 1);
  return { colorNode: await grey(byColour), fragmentNode: await grey(byFragment) };
}

async function timestamps() {
  const renderer = await made(32, { trackTimestamp: true });
  renderer.render(quad(new THREE.MeshBasicMaterial()), flat());
  const ms = await renderer.resolveTimestampsAsync('render');
  return typeof ms === 'number' && ms > 0;
}

window.checks = async () => {
  const RED = 'gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );';
  let hookRan = false;
  const patched = new THREE.MeshBasicMaterial({ color: 0x0000ff, toneMapped: false });
  patched.onBeforeCompile = (shader) => {
    hookRan = true;
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', RED);
  };
  const point = new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0], 3)
    ),
    new THREE.PointsMaterial({ size: 20, sizeAttenuation: false, toneMapped: false })
  );
  const out = {
    backend: (await made()).backend.isWebGPUBackend ? 'webgpu' : 'webgl2',
    patch: { ...(await shot(quad(patched))), hookRan },
    shaderMaterial: await shot(
      quad(new ShaderMaterial({ fragmentShader: `void main() { ${RED} }` }))
    ),
    point: await shot(new THREE.Scene().add(point)),
  };
  const { scene, camera } = smallFrame(THREE);
  const renderer = await made();
  lowPipeline(renderer).render(scene, camera);
  out.frame = [...(await readCanvas(renderer))];
  out.errors = errors.splice(0);
  const loop = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.5, -0.5, 0),
      new THREE.Vector3(0.5, -0.5, 0),
      new THREE.Vector3(0, 0.5, 0),
    ]),
    new THREE.LineBasicMaterial({ color: 0xffffff })
  );
  out.lineLoop = { lit: (await shot(new THREE.Scene().add(loop))).lit };
  out.constantPane = (await drawn(constantPane())).centre;
  const share = new THREE.Color().setRGB(0.5, 0.5, 0.5);
  out.constantPaneWithColour = (await drawn(constantPane({ blendColor: share }))).centre;
  const backed = quad(new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }));
  backed.background = new THREE.Color(0x02101a);
  out.backgroundColour = { triangles: (await drawn(backed)).triangles };
  out.frameThroughTarget = await frameThroughTarget();
  if (out.backend === 'webgl2') return out;
  return {
    ...out,
    canvasCopies: await canvasCopies(),
    laterDraw: await laterDraw(),
    worldTarget: await worldTarget(),
    sprites: await sprites(),
    environment: await environment(),
    addedLight: await linear(await made(), litBall(THREE, new WorldLitMaterial())),
    builtByTheFirstFrame: {
      default: await builtByTheFirstFrame('default'),
      direct: await builtByTheFirstFrame('direct'),
      directCompiledUnderItsContext: await builtByTheFirstFrame('own'),
    },
    bundleMoves: await bundleMoves(),
    bundleAmongOthers: {
      unbundled: await bundleAmong({ bundled: false, apart: false }),
      inThePass: await bundleAmong({ bundled: true, apart: false }),
      inARenderOfItsOwn: await bundleAmong({ bundled: true, apart: true }),
    },
    compositeOverAPlateThatHidesALamp: {
      nothingBundled: await hiddenLamp({ lamp: 'first', plate: 'first' }),
      bothBundled: await hiddenLamp({ lamp: 'bundle', plate: 'bundle' }),
      plateBundledLampBesideIt: await hiddenLamp({ lamp: 'first', plate: 'bundle' }),
      plateBundledLampAfter: await hiddenLamp({ lamp: 'second', plate: 'bundle' }),
      plateLooseLampAfter: await hiddenLamp({ lamp: 'second', plate: 'first' }),
    },
    valuesHandedOver: {
      sixteen: await handedOver(16),
      seventeen: await handedOver(17),
      sixteenAndTheFacing: await handedOver(16, { facing: true }),
      seventeenAskedFor: await handedOver(17, {
        requiredLimits: { maxInterStageShaderVariables: 17 },
      }),
    },
    endingSkipsFragmentNode: await endingOn(),
    timestamps: await timestamps(),
  };
};

window.timing = async ({ direct, ...shape }) => {
  const renderer = await made(64);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.body.append(renderer.domElement);
  const { scene, after, camera, step } = manyDraws(THREE, shape);
  const pipeline = direct ? new THREE.DirectRenderPipeline(renderer) : null;
  const { backend } = renderer;
  const px = new Uint8Array(4);
  const draw = () => {
    if (pipeline === null) return renderer.render(scene, camera);
    renderer.autoClear = true;
    pipeline.render(scene, camera);
    if (after === null) return;
    renderer.autoClear = false;
    pipeline.render(after, camera);
  };
  return timeFrames({
    step,
    draw,
    settle: backend.isWebGPUBackend
      ? () => backend.device.queue.onSubmittedWorkDone()
      : async () =>
          backend.gl.readPixels(0, 0, 1, 1, backend.gl.RGBA, backend.gl.UNSIGNED_BYTE, px),
  });
};
window.ready = true;
