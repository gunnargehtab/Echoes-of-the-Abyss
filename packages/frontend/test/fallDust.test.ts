/**
 * The dust of the arch's fall at High (fallDust.ts): docs/sorrowgate-arch-study.md
 * §12, "The dust of the fall"; #2429.
 *
 * What a GPU-less runner can hold: where the puffs stand and for how long, as
 * that part writes it; the light a pixel takes, by running the program's own
 * text; when the layer raises it, holds it and lets it go; and which pass of
 * which quality draws it. How it looks is docs/screenshots/issue-2429/.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  CustomBlending,
  DepthTexture,
  OneFactor,
  PerspectiveCamera,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Matrix4,
  type Mesh,
  type Object3D,
  type ShaderMaterial,
  type Vector2,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HIGH_GRAPHICS, paintGround, PUBLIC_LANDMARKS, SORROWGATE_GROUND } from '@echoes/shared';
import { PUBLIC_LANDMARK_SPECS } from '../src/game/environment.ts';
import { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import { FALL_DUST_SECONDS, FallDust, fallDustPuffs, PUFF_STRIDE } from '../src/game/fallDust.ts';
import { CLOUD_MOTE_CAP } from '../src/game/landmarkSift.ts';
import {
  buildLandmarkTemplate,
  primeLandmarkTemplate,
  resetLandmarkModels,
} from '../src/game/landmarkModels.ts';
import { waterTransmittance } from '../src/game/water.ts';
import { glslProgram, type GlslFunctions } from './support/glslRun.ts';
import { HeadlessWebGLRenderer } from './support/headless.ts';
import { boot } from './support/rendererSmoke.ts';

const { PUFFS, HANG, ROLL } = HIGH_GRAPHICS.FALL_DUST;
const ARCH = PUBLIC_LANDMARKS['sorrowgate']![0]!;
const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
/** The arch's own foot, 570 m of it, on a floor drawn 352 m down. */
const FOOT_Y = -352;
const FOOT = [new Vector3(2265, FOOT_Y, 2250), new Vector3(2835, FOOT_Y, 2250)] as const;
const SOUTH = new Vector3(0, 0, 1);

/** One puff's floats by name, as the vertex program reads them. */
function puffsOf(floats: Float32Array) {
  return Array.from({ length: floats.length / PUFF_STRIDE }, (_, i) => {
    const [x, y, z, starts, outX, outZ, climbs, sinks, lasts, from, to, veil, shown] =
      floats.subarray(i * PUFF_STRIDE, (i + 1) * PUFF_STRIDE) as unknown as number[];
    return { x, y, z, starts, outX, outZ, climbs, sinks, lasts, from, to, veil, shown } as Record<
      string,
      number
    >;
  });
}

describe('where the dust stands, and for how long', () => {
  const puffs = puffsOf(fallDustPuffs(FOOT, SOUTH));
  const rolls = puffs.slice(0, PUFFS / 2);
  const hangs = puffs.slice(PUFFS / 2);
  const within = (value: number, low: number, high: number) =>
    assert.ok(value >= low - 1e-3 && value <= high + 1e-3, `${value} is not in ${low} to ${high}`);

  it('hangs half of it in the arch’s outline, and brings that down', () => {
    assert.equal(puffs.length, 384);
    const middle: number[] = [];
    const piers: number[] = [];
    for (const puff of hangs) {
      const across = Math.abs((puff.x! - 2550) / 285);
      within(across, 0, HANG.ALONG);
      const high = puff.y! - FOOT_Y;
      (across < 0.35 ? middle : across > 0.8 ? piers : []).push(high);
      // The outline falls away from the crown to what the piers keep.
      within(high, 0, HANG.TOP_M * (1 - (1 - HANG.PIER) * Math.min(1, across) ** 1.6));
      within(puff.sinks!, 0.8 * high, 0.8 * high);
      assert.equal(puff.climbs, 0);
      within(puff.starts!, 0, HANG.LAG_S);
      within(puff.shown!, 0, 0.5);
      within(Math.hypot(puff.outX!, puff.outZ!), 0, HANG.OUT_M);
    }
    assert.ok(Math.max(...middle) > 0.85 * HANG.TOP_M, 'it stands as tall as the arch did');
    assert.ok(Math.max(...piers) < 0.5 * HANG.TOP_M, 'and as low at its ends');
  });

  it('rolls the rest out from the wall’s foot over the floor', () => {
    for (const puff of rolls) {
      within(puff.y! - FOOT_Y, 0, ROLL.FROM_M);
      within(puff.climbs!, 0, ROLL.RISE_M);
      assert.equal(puff.sinks, 0);
      within(puff.starts!, ROLL.LAG_S[0], ROLL.LAG_S[1]);
      assert.equal(puff.shown, puff.starts);
      assert.ok(puff.outZ! > 0, 'out from the face, never into the rock behind it');
    }
    assert.ok(Math.max(...rolls.map((p) => p.outZ!)) > 0.85 * ROLL.OUT_M);
  });

  it('goes the way the wall faces, wherever that is', () => {
    const along = [new Vector3(100, 0, 40), new Vector3(100, 0, 610)] as const;
    for (const puff of puffsOf(fallDustPuffs(along, new Vector3(-1, 0, 0)))) {
      assert.ok(puff.outX! < 0);
      assert.equal(puff.x, 100);
    }
  });

  it('stands by the numbers its doc prints, all of them', () => {
    const doc = readFileSync(
      new URL('../../../docs/sorrowgate-arch-study.md', import.meta.url),
      'utf8'
    );
    const part = doc.slice(
      doc.indexOf('\n### The dust of the fall\n'),
      doc.indexOf('\n## Related\n')
    );
    const printed = [...part.matchAll(/^\| .+ \| `([A-Z._]+)` \| ([\d., ]+) \|$/gm)].map(
      ([, path, value]) => [path, value!.split(',').map(Number)]
    );
    const held = Object.entries(HIGH_GRAPHICS.FALL_DUST).flatMap(([key, value]) =>
      typeof value === 'object'
        ? Object.entries(value).map(([name, number]) => [`${key}.${name}`, [number].flat()])
        : [[key, [value]]]
    );
    assert.deepEqual(printed, held);
  });

  it('has settled 20.5 s after the change, and is the same on every client', () => {
    assert.equal(FALL_DUST_SECONDS, 20.5);
    for (const { starts, lasts } of puffs) assert.ok(starts! + lasts! <= FALL_DUST_SECONDS);
    assert.deepEqual(fallDustPuffs(FOOT, SOUTH), fallDustPuffs(FOOT, SOUTH));
  });
});

/**
 * One camera over some dust, and the light a pixel would take of one puff: the
 * program's own text, run (support/glslRun.ts) on the uniforms the draw set.
 */
function rendered(dust: FallDust, camera: PerspectiveCamera, second: number, reachM = 0) {
  camera.updateMatrixWorld(true);
  const gl = new HeadlessWebGLRenderer();
  const [target, depth] = [new WebGLRenderTarget(960, 540), new DepthTexture(1920, 1080)];
  dust.tick(0, second);
  dust.render(gl.asRenderer(), camera, depth, target, reachM);
  assert.equal(gl.getRenderTarget(), target);
  assert.equal(gl.autoClear, false, 'the light already in the target stays');
  const mesh = dust.scene.children[0] as Mesh;
  const { vertexShader, fragmentShader, uniforms } = mesh.material as ShaderMaterial;
  const position = mesh.geometry.getAttribute('position');
  const puffs = (
    mesh.geometry.getAttribute('aHome') as unknown as { data: { array: Float32Array } }
  ).data.array;
  const set = {
    uDustS: uniforms.uDustS!.value as number,
    uReachM: uniforms.uReachM!.value as number,
    uEye: (uniforms.uEye!.value as Vector3).toArray(),
    uTexel: (uniforms.uTexel!.value as Vector2).toArray(),
    uInvViewProj: (uniforms.uInvViewProj!.value as Matrix4).elements,
  };
  assert.equal(uniforms.tDepth!.value, depth);
  const vertex = glslProgram(
    `attribute vec3 position;\nuniform mat4 viewMatrix;\nuniform mat4 projectionMatrix;\n${vertexShader}`
  );
  const fragment = glslProgram(`uniform vec4 gl_FragCoord;\n${fragmentShader}`);
  const inverse = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).invert();
  /** A run of one of the two programs, by what it leaves. */
  const run = (program: (bound: Record<string, never>) => GlslFunctions, bound: object) => {
    const { call, out } = program({ ...set, ...bound } as unknown as Record<string, never>);
    call.main!();
    return out();
  };
  /** One puff's vertex program at one corner of the shape it is drawn as. */
  const corner = (puff: number, at: number) => {
    const f = puffs.subarray(puff * PUFF_STRIDE, (puff + 1) * PUFF_STRIDE);
    return run(vertex, {
      position: [position.getX(at), position.getY(at), 0],
      aHome: [...f.subarray(0, 4)],
      aWay: [...f.subarray(4, 8)],
      aPuff: [...f.subarray(8, 12)],
      aShown: f[12],
      viewMatrix: camera.matrixWorldInverse.elements,
      projectionMatrix: camera.projectionMatrix.elements,
    });
  };
  return {
    /** The puff's own heart, radius and light, which every corner carries. */
    ball(puff: number) {
      const { vCentre, vRadius, vLight } = corner(puff, 0) as Record<string, never>;
      return {
        centre: vCentre as number[],
        radius: vRadius as number,
        light: vLight as number[],
      };
    },
    /**
     * The corners of the shape it is drawn as, each as the way to it from the
     * eye, or null for a puff that is not drawn. Never by the screen: a near
     * shape has corners behind the eye's plane, which the GPU clips.
     */
    shape(puff: number): Vector3[] | null {
      // The first is its heart, and the last its first again.
      const corners = Array.from(
        { length: position.count - 2 },
        (_, k) => corner(puff, k + 1).gl_Position as number[]
      );
      if (corners.every(([x, y, z, w]) => x === 2 && y === 2 && z === 2 && w === 1)) return null;
      return corners.map((clip) => {
        const at = new Vector4(...clip).applyMatrix4(inverse);
        return new Vector3(at.x, at.y, at.z).divideScalar(at.w).sub(camera.position);
      });
    },
    /** What the pixel at `ndc` takes of a ball, with the world `worldM` along its sight line. */
    pixel(
      ball: { centre: number[]; radius: number; light: number[] },
      ndc: number[],
      worldM: number
    ) {
      const ray = new Vector3(ndc[0], ndc[1], 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
      const world = ray.clone().multiplyScalar(worldM).add(camera.position).project(camera);
      const color = run(fragment, {
        vCentre: ball.centre,
        vRadius: ball.radius,
        vLight: ball.light,
        tDepth: () => [world.z * 0.5 + 0.5, 0, 0, 1],
        gl_FragCoord: [480 * (ndc[0]! + 1), 270 * (ndc[1]! + 1), 0, 1],
      }).gl_FragColor as number[] | undefined;
      return { light: color ?? [0, 0, 0, 0], ray };
    },
  };
}

/** The conn view's lens, off the court by `at` and looking at `on`. */
function lens(at: Vector3, on: Vector3): PerspectiveCamera {
  const camera = new PerspectiveCamera(40, 16 / 9, 10, 60_000);
  camera.position.copy(at);
  camera.lookAt(on);
  return camera;
}

describe('the light of the dust', () => {
  const raised = () => {
    const dust = new FallDust();
    dust.raise(FOOT, SOUTH);
    return dust;
  };

  it('sums a puff along the sight line, up to the world in front of it', () => {
    // A ball of radius 60 m, its heart 200 m ahead. Its density is ( 1 - r² )²,
    // and the light it gives is the density's sum over the line inside the ball
    // and in front of the world, of the sum through its heart.
    const reachM = 900;
    const view = rendered(raised(), lens(new Vector3(0, 0, 0), new Vector3(0, 0, -1)), 4, reachM);
    const ball = { centre: [0, 0, -200], radius: 60, light: [0.3, 0.2, 0.1] };
    for (const [ndc, worldM] of [
      [[0, 0], 5000],
      [[0, 0], 200],
      [[0, 0], 171],
      [[0.2, 0.4], 5000],
      [[-0.3, 0.3], 210],
      [[0, 0], 139],
      [[0.9, 0.9], 5000],
    ] as const) {
      const { light, ray } = view.pixel(ball, [...ndc], worldM);
      let sum = 0;
      let first = Infinity;
      let last = 0;
      const step = 0.05;
      for (let m = step / 2; m < worldM; m += step) {
        const r2 =
          ray
            .clone()
            .multiplyScalar(m)
            .add(new Vector3(0, 0, 200))
            .lengthSq() / 3600;
        if (r2 >= 1) continue;
        sum += (1 - r2) ** 2 * step;
        first = Math.min(first, m);
        last = m;
      }
      const share = sum / ((16 / 15) * ball.radius);
      const swim = sum > 0 ? waterTransmittance((first + last) / 2, reachM) : 0;
      ball.light.forEach((c, k) =>
        assert.ok(Math.abs(light[k]! - c * share * swim) < 2e-4, `${ndc} at ${worldM}: ${light}`)
      );
    }
    // From inside it, the half ahead alone.
    const within = view.pixel({ ...ball, centre: [0, 0, 0] }, [0, 0], 5000).light[0]!;
    assert.ok(Math.abs(within / 0.3 - 0.5) < 0.01, `${within}`);
  });

  it('draws each puff out to where its light can be seen, from near and far, and from inside', () => {
    // A quarter of a step of the display in water as dark as the court's: the
    // least light the program calls seen.
    const unseen = 0.0002;
    let cut = 0;
    let shown = 0;
    for (const [at, on] of [
      [new Vector3(2550, 1400, 4100), new Vector3(2550, -330, 2553)],
      [new Vector3(2330, -230, 2580), new Vector3(2330, -315, 2265)],
      [new Vector3(2470, -310, 2330), new Vector3(2550, -300, 2255)],
    ] as const) {
      const camera = lens(at, on);
      for (const second of [0.4, 4, 11, 16]) {
        const view = rendered(raised(), camera, second);
        for (let puff = 0; puff < PUFFS; puff += 13) {
          const ball = view.ball(puff);
          const corners = view.shape(puff);
          for (let x = -0.95; x <= 0.96; x += 0.19) {
            for (let y = -0.95; y <= 0.96; y += 0.19) {
              const { light: rgb, ray } = view.pixel(ball, [x, y], 50_000);
              const light = Math.max(...rgb.slice(0, 3));
              const inside =
                corners !== null &&
                corners.every((from, k) => {
                  const to = corners[(k + 1) % corners.length]!;
                  // Counter-clockwise from the eye, as the driver takes a face's front.
                  return from.clone().cross(to).dot(ray) <= 0;
                });
              if (inside) shown++;
              else if (light > 0) cut++;
              assert.ok(
                inside || light <= unseen,
                `puff ${puff} at ${second} s gives ${light} at ${x}, ${y}, where it is not drawn`
              );
            }
          }
        }
      }
    }
    assert.ok(shown > 1000 && cut > 100, `${shown} drawn, ${cut} left out: the sample holds both`);
  });

  it('comes up in a third of a second, comes down, and leaves nothing behind it', () => {
    const at = (second: number) =>
      rendered(raised(), lens(new Vector3(2550, 0, 4000), new Vector3(2550, -300, 2250)), second);
    const hung = PUFFS - 1;
    const [early, late] = [at(4), at(12)];
    assert.ok(late.ball(hung).centre[1]! < early.ball(hung).centre[1]!, 'what hung comes down');
    assert.ok(late.ball(0).centre[2]! > early.ball(0).centre[2]! + 20, 'what rolls goes out');
    const drawn = (second: number) => {
      const view = at(second);
      return Array.from({ length: PUFFS }, (_, i) => view.shape(i)).filter((s) => s !== null)
        .length;
    };
    assert.equal(drawn(0), 0, 'nothing in the frame of the change');
    assert.ok(drawn(0.6) >= PUFFS / 2, 'the arch’s outline is there at once');
    assert.equal(drawn(4), PUFFS);
    assert.equal(drawn(FALL_DUST_SECONDS), 0);
  });

  it('adds light and hides nothing', () => {
    const material = (raised().scene.children[0] as Mesh).material as ShaderMaterial;
    assert.deepEqual(
      [material.blending, material.blendSrc, material.blendDst, material.depthWrite],
      [CustomBlending, OneFactor, OneFactor, false]
    );
  });

  it('takes the veil’s shade where each puff started', () => {
    const dust = new FallDust();
    dust.raise(FOOT, SOUTH, (xM, _yM, out) => void out.setRGB(xM > 2550 ? 0.4 : 1, 1, 1));
    const read = () =>
      puffsOf(
        (
          (dust.scene.children[0] as Mesh).geometry.getAttribute('aHome') as unknown as {
            data: { array: Float32Array };
          }
        ).data.array
      );
    for (const { x, veil } of read()) assert.ok(Math.abs(veil! - (x! > 2550 ? 0.8 : 1)) < 1e-6);
    dust.setShade(null);
    for (const { veil } of read()) assert.equal(veil, 1);
  });
});

function sorrowgate() {
  const cells = paintGround(SORROWGATE_GROUND);
  return {
    cols: cells.cols,
    rows: cells.rows,
    cellM: cells.cellM,
    biomes: Array.from(cells.biomes),
    floor: Array.from(cells.floor),
    ceiling: Array.from(cells.ceiling),
  };
}

/** The cells of the ground change the arch falls on: its row, solid at every depth. */
function fallenCells(terrain: ReturnType<typeof sorrowgate>) {
  return Array.from({ length: terrain.cols }, (_, col) => {
    const index = ARCH.cells.row * terrain.cols + col;
    const floorM = terrain.floor[index]!;
    return { index, floorM, ceilingM: floorM + 1, biome: terrain.biomes[index]! };
  });
}

/** The arch's template at both qualities, from the committed file, for as long as `run` takes. */
async function withArch(run: () => void | Promise<void>): Promise<void> {
  const bytes = readFileSync(new URL(`${ARCH.slug}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene } = await new GLTFLoader().parseAsync(buffer, '');
  const spec = PUBLIC_LANDMARK_SPECS.find(({ slug }) => slug === ARCH.slug)!;
  primeLandmarkTemplate(buildLandmarkTemplate(scene, spec, 'sorrowgate'), 'sorrowgate');
  primeLandmarkTemplate(
    buildLandmarkTemplate(scene, spec, 'sorrowgate', { high: true }),
    'sorrowgate',
    false,
    true
  );
  try {
    await run();
  } finally {
    resetLandmarkModels();
  }
}

describe('when the layer raises it', () => {
  const stand = (high: boolean) => {
    const layer = new EnvironmentLayer('sorrowgate');
    layer.setLandmarks([ARCH]);
    layer.setWorldPass(high);
    const terrain = sorrowgate();
    const rebuild = () => layer.rebuild(terrain, () => -999);
    const fall = () => {
      for (const { index, ceilingM } of fallenCells(terrain)) terrain.ceiling[index] = ceilingM;
      rebuild();
    };
    return { layer, rebuild, fall };
  };

  it('is on the ground change it received, through a rebuild, for its 20.5 s', () =>
    withArch(() => {
      for (const high of [true, false]) {
        const { layer, rebuild, fall } = stand(high);
        rebuild();
        layer.tick(0);
        assert.equal(layer.stats().dustPuffs, 0, 'none while the arch stands');
        fall();
        layer.tick(10_000);
        assert.deepEqual([layer.stats().dustPuffs, layer.dust.seconds], [PUFFS, 0]);
        // At High it stands in for the motes, which Low alone raises.
        assert.equal(layer.stats().cloudMotes, high ? 0 : CLOUD_MOTE_CAP);
        assert.equal(layer.group.children.includes(layer.cloud.points), !high);
        rebuild();
        layer.tick(16_000);
        assert.deepEqual([layer.stats().dustPuffs, layer.dust.seconds], [PUFFS, 6]);
        layer.tick(10_000 + 20_400);
        assert.equal(layer.stats().dustPuffs, PUFFS);
        layer.tick(10_000 + 20_500);
        assert.equal(layer.stats().dustPuffs, 0);
      }
    }));

  it('is never on a reload, and never under reduced motion', () =>
    withArch(() => {
      const reloaded = stand(true);
      reloaded.fall();
      assert.equal(reloaded.layer.stats().dustPuffs, 0, 'a first ground that holds the ruin');

      const still = stand(true);
      still.layer.setReducedMotion(true);
      still.rebuild();
      still.fall();
      assert.equal(still.layer.stats().dustPuffs, 0, 'reduced motion cuts to the ruin');

      const stilled = stand(true);
      stilled.rebuild();
      stilled.fall();
      stilled.layer.tick(0);
      stilled.layer.setReducedMotion(true);
      assert.equal(stilled.layer.stats().dustPuffs, 0, 'and clears what is aloft');
    }));

  it('is held at a second for a harness, and runs on when let go', () =>
    withArch(() => {
      const { layer, rebuild, fall } = stand(true);
      rebuild();
      layer.tick(0);
      assert.equal(layer.setStudySwitches({ fallS: 4 }).fallS, 4);
      fall();
      for (const now of [1000, 9000, 90_000]) {
        layer.tick(now);
        assert.deepEqual([layer.stats().dustPuffs, layer.dust.seconds], [PUFFS, 4]);
      }
      layer.setStudySwitches({ fallS: null });
      layer.tick(90_100);
      assert.equal(layer.stats().dustPuffs, 0, 'its own clock had run out');
    }));
});

describe('which pass draws it', () => {
  it('is High’s scatter pass, one draw while any is aloft, linked with the ground', () =>
    withArch(async () => {
      type Probes = {
        __perspectiveQuality: (quality: 'low' | 'high') => string;
        __perspectiveSplit: (on: boolean) => string;
        __archStudy: (switches: { fallS: number | null }) => unknown;
      };
      const world = await boot({ look: 'sorrowgate' });
      try {
        const probes = (globalThis as unknown as { window: Probes }).window;
        const { dust } = (world.conn as unknown as { environment: EnvironmentLayer }).environment;
        /** The pass of the last frame that drew the dust, by its target's name, and how often. */
        const passes = () =>
          world.gl.frameDraws.flatMap((drawn: Object3D[], k) =>
            drawn
              .filter((object) => object === dust.scene.children[0])
              .map(() => world.gl.frameTargets[k]?.texture.name ?? 'canvas')
          );
        world.gl.extensionNames.add('KHR_parallel_shader_compile');
        assert.equal(probes.__perspectiveQuality('high'), 'high');
        world.gl.compiles.length = 0;
        const terrain = sorrowgate();
        world.conn.setMap('sorrowgate');
        world.conn.setTerrain(terrain);
        world.frame(1);
        world.gl.finishLinking();
        world.frame(2);
        assert.ok(
          world.gl.compiles.includes(dust.scene),
          'its program links while the arch still stands'
        );
        assert.deepEqual(passes(), [], 'and nothing is drawn of it');

        probes.__archStudy({ fallS: 4 });
        world.conn.applyGround(fallenCells(terrain));
        world.gl.finishLinking();
        world.frame(2);
        assert.equal(dust.puffs, PUFFS);
        assert.deepEqual(passes(), ['high-scatter']);
        assert.equal(world.gl.autoClear, true, 'and the passes after it clear their targets');

        // Low draws none of it, and High finds it again where it would be.
        assert.equal(probes.__perspectiveQuality('low'), 'low');
        world.gl.finishLinking();
        world.frame(2);
        assert.deepEqual(passes(), []);
        world.gl.compiles.length = 0;
        assert.equal(probes.__perspectiveQuality('high'), 'high');
        assert.ok(world.gl.compiles.includes(dust.scene), 'and links it with the rest of High');
        world.gl.finishLinking();
        world.frame(2);
        assert.deepEqual([passes(), dust.seconds], [['high-scatter'], 4]);
      } finally {
        world.teardown();
      }
    }));
});
