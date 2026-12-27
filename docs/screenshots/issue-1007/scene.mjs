/**
 * What both pages draw, built from one copy of the code: the small frame the
 * two renderers are compared on, and the draws the timing counts. `THREE` is
 * the page's own build, WebGL's or WebGPU's.
 */

export const SIZE = 128;
/** One over the fog's reach in world units: the far ground loses about nine tenths of its light. */
export const FOG_DENSITY = 1 / 1400;

/**
 * Low's five kinds of ending in one frame: ground that fogs and takes no tone
 * curve, a lit hull that takes the curve, a lamp whose glow is added after it,
 * an unlit mark that takes neither, and a glow blended on the canvas.
 */
export function smallFrame(THREE) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0x88aacc, 0x102030, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(1, 2, 1);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 20000);
  camera.position.set(0, 300, 700);
  camera.lookAt(0, -420, -300);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(9000, 9000),
    new THREE.MeshBasicMaterial({ color: 0x8a7a60, toneMapped: false })
  );
  // Tilted, so the water it stands in deepens across the frame.
  ground.rotation.set(-Math.PI / 2, 0.05, 0);
  ground.position.y = -400;
  const hull = new THREE.Mesh(
    new THREE.SphereGeometry(110, 48, 32),
    new THREE.MeshStandardMaterial({ color: 0x5a6a78, roughness: 0.5, metalness: 0.2 })
  );
  hull.position.set(190, -190, -60);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(90, 48, 32),
    new THREE.MeshStandardMaterial({ color: 0x222831, emissive: 0xffa030, emissiveIntensity: 1.6 })
  );
  lamp.position.set(-190, -190, 0);
  const mark = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    new THREE.MeshBasicMaterial({ color: 0x40d0ff, toneMapped: false, fog: false })
  );
  mark.position.set(0, -40, 60);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 160),
    new THREE.MeshBasicMaterial({
      color: 0x402010,
      toneMapped: false,
      fog: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.position.set(60, -260, 120);
  scene.add(ground, hull, lamp, mark, glow);
  return { scene, camera, lamp };
}

/** How water.ts `blendSwimByCoverage` blends a glass roof: by a constant share, here a half. */
export const CONSTANT_BLEND = (THREE) => ({
  transparent: true,
  blending: THREE.CustomBlending,
  blendSrc: THREE.ConstantAlphaFactor,
  blendDst: THREE.OneMinusConstantAlphaFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneMinusConstantAlphaFactor,
  blendAlpha: 0.5,
});

/** What the light patch adds, as hullLight.ts does: ambient, what a face mirrors, and one beam. */
export const ADDED = {
  irradiance: [0.4, 0.3, 0.1],
  radiance: [0.02, 0.05, 0.1],
  beam: { towards: [-1, 0.4, 0.6], colour: [1.2, 0.9, 0.4] },
};

/** A half-metal ball under one light, wearing `material`. */
export function litBall(THREE, material) {
  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.position.set(1, 2, 1);
  Object.assign(material, { color: new THREE.Color(0x8899aa), metalness: 0.5, roughness: 0.4 });
  return new THREE.Scene().add(
    key,
    new THREE.Mesh(new THREE.SphereGeometry(0.8, 48, 32), material)
  );
}

/** A metal ball under `environment` and no light, so what it shows is the bake. */
export function metalBall(THREE, environment) {
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 48, 32),
    new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.2 })
  );
  const scene = new THREE.Scene().add(ball);
  scene.environment = environment;
  return scene;
}

/**
 * `draws` draws, each with its own geometry and its own lit material, as an own
 * model's parts have (rosterBatches.ts). `shape` is `instanced`, four instances
 * a draw as the game batches its models, or `plain`, a mesh a draw. `moving` is
 * the share that moves every frame, and `lamps` the share that marks the canvas
 * stencil and draws last, as an own model's lamps do (lampHaloPass.ts
 * `markLamp`). `bundled` records the draws once (`BundleGroup`, three's WebGPU
 * build alone), all but the lamps, which a bundle cannot hold: those come back
 * in `after`, a scene of their own to draw second.
 */
export function manyDraws(THREE, { draws, shape, moving, lamps = 0, bundled = false }) {
  const lit = () => {
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x02101a, 0.0004);
    scene.add(new THREE.HemisphereLight(0x88aacc, 0x102030, 1));
    for (const [x, y, z] of [
      [1, 2, 1],
      [-1, 1, -2],
    ]) {
      const light = new THREE.DirectionalLight(0xffffff, 1.2);
      light.position.set(x, y, z);
      scene.add(light);
    }
    return scene;
  };
  const scene = lit();
  scene.background = new THREE.Color(0x02101a);
  const after = bundled && lamps > 0 ? lit() : null;
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 10000);
  camera.position.set(0, 900, 900);
  camera.lookAt(0, 0, 0);

  const holder = bundled ? new THREE.BundleGroup() : new THREE.Group();
  scene.add(holder);
  const side = Math.ceil(Math.sqrt(draws));
  const matrix = new THREE.Matrix4();
  const place = (node, x, z) => {
    if (!node.isInstancedMesh) return void node.position.set(x, 0, z);
    for (let k = 0; k < 4; k++) node.setMatrixAt(k, matrix.makeTranslation(x + k * 3, 0, z));
    node.instanceMatrix.needsUpdate = true;
  };
  const nodes = Array.from({ length: draws }, (_, i) => {
    const geometry = new THREE.BoxGeometry(8, 8, 8);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(i / draws, 0.5, 0.5),
      roughness: 0.5,
      metalness: 0.4,
    });
    const node =
      shape === 'instanced'
        ? new THREE.InstancedMesh(geometry, material, 4)
        : new THREE.Mesh(geometry, material);
    if (node.isInstancedMesh) node.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // Spread evenly, so as many lamps move as anything else.
    const lamp = Math.floor((i + 1) * lamps) > Math.floor(i * lamps);
    if (lamp) {
      Object.assign(material, { stencilWrite: true, stencilRef: 1 });
      material.stencilZPass = THREE.ReplaceStencilOp;
      node.renderOrder = 1;
    }
    const x = ((i % side) / side - 0.5) * 700;
    const z = (Math.floor(i / side) / side - 0.5) * 700;
    place(node, x, z);
    (lamp && after !== null ? after : holder).add(node);
    return { node, x, z };
  });
  const movers = nodes.slice(0, Math.round(draws * moving));
  const step = (t) => {
    for (const { node, x, z } of movers) place(node, x + Math.sin(t), z);
  };
  return { scene, after, camera, step };
}

/**
 * How long the page's own thread spends inside one `draw`, in milliseconds.
 * `settle` waits for the GPU between frames, outside the clock, so no frame
 * is timed while an earlier one is still queued.
 */
export async function timeFrames({ step, draw, settle }, { warm = 60, frames = 120 } = {}) {
  const times = [];
  let first = 0;
  for (let f = 0; f < warm + frames; f++) {
    step(f * 0.05);
    const start = performance.now();
    draw();
    const took = performance.now() - start;
    if (f === 0) first = took;
    if (f >= warm) times.push(took);
    await settle();
    await new Promise((done) => setTimeout(done, 0));
  }
  times.sort((a, b) => a - b);
  return { first, median: times[frames >> 1], p95: times[Math.floor(frames * 0.95)] };
}
