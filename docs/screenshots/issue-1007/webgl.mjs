/** The control: three's WebGLRenderer, with the game's own fog and lamp patches. */
import * as THREE from 'three';
import {
  createWaterEnvironment,
  keepGlowOutsideToneMapping,
} from '../../../packages/frontend/src/game/modelLighting.ts';
import { installWaterFog } from '../../../packages/frontend/src/game/water.ts';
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

const made = (size = SIZE) => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true });
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  return renderer;
};

/** WebGL hands rows back bottom first, and WebGPU top first: turned to match. */
function topFirst(up, w, h) {
  const down = new up.constructor(up.length);
  for (let y = 0; y < h; y++)
    down.set(up.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  return down;
}

function readCanvas(renderer) {
  const gl = renderer.getContext();
  const { drawingBufferWidth: w, drawingBufferHeight: h } = gl;
  const px = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return topFirst(px, w, h);
}

const flat = () => {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  camera.position.z = 5;
  return camera;
};
const quad = (material) =>
  new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

/** A pane over blue, half of it by a constant, as `blendSwimByCoverage` blends a glass roof. */
function constantPane() {
  const scene = quad(new THREE.MeshBasicMaterial({ color: 0x0000ff, toneMapped: false }));
  const pane = new THREE.MeshBasicMaterial({ color: 0xff0000, toneMapped: false });
  Object.assign(pane, CONSTANT_BLEND(THREE));
  const over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pane);
  over.position.z = 1;
  return scene.add(over);
}

/** The centre pixel, and how many pixels a scene lit at all. */
function shot(scene) {
  const renderer = made();
  renderer.render(scene, flat());
  const px = readCanvas(renderer);
  const at = (SIZE / 2) * (SIZE + 1) * 4;
  let lit = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 60) lit++;
  return { centre: [...px.slice(at, at + 3)], lit };
}

/** A scene's light in a float target, before any curve or encode. */
function linear(renderer, scene) {
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType });
  renderer.setRenderTarget(target);
  renderer.render(scene, flat());
  const px = new Float32Array(SIZE * SIZE * 4);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px);
  return [...topFirst(px, SIZE, SIZE)];
}

function environment() {
  const renderer = made();
  const baked = createWaterEnvironment(renderer);
  return {
    ball: linear(renderer, metalBall(THREE, baked.texture)),
    bytes: baked.width * baked.height * 8,
  };
}

/** Light added inside three's own light sums, where hullLight.ts adds a hull's. */
function addedLight() {
  const vec = (v) => `vec3( ${v.map((x) => x.toFixed(4)).join(', ')} )`;
  const material = new THREE.MeshStandardMaterial();
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      `#include <lights_fragment_begin>
      irradiance += ${vec(ADDED.irradiance)};
      radiance += ${vec(ADDED.radiance)};
      IncidentLight beam;
      beam.color = ${vec(ADDED.beam.colour)};
      beam.direction = normalize( ( viewMatrix * vec4( ${vec(ADDED.beam.towards)}, 0.0 ) ).xyz );
      beam.visible = true;
      RE_Direct( beam, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`
    );
  };
  return linear(made(), litBall(THREE, material));
}

window.checks = async () => {
  const RED = 'gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );';
  const patched = new THREE.MeshBasicMaterial({ color: 0x0000ff, toneMapped: false });
  patched.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', RED);
  };
  const point = new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0], 3)
    ),
    new THREE.PointsMaterial({ size: 20, sizeAttenuation: false, toneMapped: false })
  );
  const loop = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.5, -0.5, 0),
      new THREE.Vector3(0.5, -0.5, 0),
      new THREE.Vector3(0, 0.5, 0),
    ]),
    new THREE.LineBasicMaterial({ color: 0xffffff, toneMapped: false })
  );
  const out = {
    environment: environment(),
    addedLight: addedLight(),
    patch: shot(quad(patched)),
    shaderMaterial: shot(
      quad(new THREE.ShaderMaterial({ fragmentShader: `void main() { ${RED} }` }))
    ),
    point: shot(new THREE.Scene().add(point)),
    lineLoop: { lit: shot(new THREE.Scene().add(loop)).lit },
    constantPane: shot(constantPane()).centre,
  };
  installWaterFog();
  const { scene, camera, lamp } = smallFrame(THREE);
  scene.fog = new THREE.FogExp2(0x000000, FOG_DENSITY);
  keepGlowOutsideToneMapping(lamp.material);
  const renderer = made();
  renderer.render(scene, camera);
  return { ...out, frame: [...readCanvas(renderer)] };
};

window.timing = async (options) => {
  const renderer = made(64);
  document.body.append(renderer.domElement);
  const { scene, camera, step } = manyDraws(THREE, options);
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  return timeFrames({
    step,
    draw: () => renderer.render(scene, camera),
    settle: async () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px),
  });
};
window.ready = true;
