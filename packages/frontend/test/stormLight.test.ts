/**
 * What a resonance storm adds to a pixel (stormLight.ts, stormBank.ts, stormBodies.ts):
 * docs/art-direction.md "A storm", "Two layers, two laws"; #2643.
 *
 * Every pixel here is the shipped programs' own text, run (support/glslRun.ts): that with no
 * storm in it the composite gives what the ordinary one gives; that the storm ends at the rim
 * it takes hull within; that its charge lies on the floor and on no hull; that no mark is bent;
 * that its bank stands along the edge, leaves a hull in it a shape, and states no current; and
 * that its debris hangs where it is.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';
import {
  type BufferGeometry,
  Matrix4,
  type Mesh,
  PerspectiveCamera,
  type ShaderMaterial,
  Vector3,
  Vector4,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  HazardPhase,
  HAZARDS,
  HIGH_GRAPHICS,
  type HazardState,
  statsFor,
  type UnitKind,
} from '@echoes/shared';
import { propSpec } from '../src/game/environment.ts';
import { buildTemplate } from '../src/game/environmentModels.ts';
import { HighFrame } from '../src/game/highFrame.ts';
import { HULL_LENGTH_M } from '../src/game/silhouettes.ts';
import { STORM_BANK_FRAGMENT } from '../src/game/stormBank.ts';
import { SHARD_VERTEX } from '../src/game/stormBodies.ts';
import { STORM_UNIFORMS, stormLattice } from '../src/game/stormLight.ts';
import { CRYSTAL_TALL_M, STORM_SHAKE_GLSL } from '../src/game/stormShake.ts';
import { Storms } from '../src/game/storms.ts';
import { glslProgram, type GlslSampler, type GlslValue } from './support/glslRun.ts';

const { BANK, CHARGE, RING, SHARDS } = HIGH_GRAPHICS.STORM;
const { WARNING_S, ACTIVE_S } = HAZARDS.STORM;
const FLOOR_Y = -308;
const R = 900;
const MIDDLE = new Vector3(3000, FLOOR_Y, 3000);
const MAP_M: [number, number] = [10_000, 6_000];

/** The storm's own noise as a card reads it: between eight texels, past the lattice's end round again. */
const LATTICE = stormLattice();
const SIDE = Math.round(Math.cbrt(LATTICE.length));
const noise: GlslSampler = (at) => {
  const p = at.map((c) => c * SIDE - 0.5);
  const i = p.map(Math.floor);
  const f = p.map((c, k) => c - i[k]!);
  const texel = (...c: number[]): number =>
    LATTICE[c.reduceRight((sum, v, k) => sum * SIDE + ((((i[k]! + v) % SIDE) + SIDE) % SIDE), 0)]! /
    255;
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
  const plane = (z: number): number =>
    mix(
      mix(texel(0, 0, z), texel(1, 0, z), f[0]!),
      mix(texel(0, 1, z), texel(1, 1, z), f[0]!),
      f[1]!
    );
  return [mix(plane(0), plane(1), f[2]!), 0, 0, 1];
};

const ABOVE = new Vector3(MIDDLE.x, MIDDLE.y + 1900, MIDDLE.z + 700);
const LOW = new Vector3(MIDDLE.x + 1300, MIDDLE.y + 210, MIDDLE.z + 900);

const looking = (eye: Vector3, at: Vector3 = MIDDLE): PerspectiveCamera => {
  const camera = new PerspectiveCamera(50, 16 / 9, 1, 60_000);
  camera.position.copy(eye);
  camera.lookAt(at);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
};

/** One storm over a level floor, `t` seconds after it began to gather, written as a frame is. */
function storm(t: number, { still = false } = {}): Storms {
  const storms = new Storms();
  storms.setReducedMotion(still);
  const stands = [
    [-420, 60],
    [-120, -330],
    [180, 260],
    [390, -140],
  ].map(([dx, dz]) => ({ xM: MIDDLE.x + dx!, yM: MIDDLE.z + dz!, scale: 1 }));
  storms.stand(stands, () => FLOOR_Y, ...MAP_M);
  const [phase, progress] =
    t < WARNING_S
      ? [HazardPhase.Warning, t / WARNING_S]
      : [HazardPhase.Active, (t - WARNING_S) / ACTIVE_S];
  const hazard: HazardState = {
    id: 1,
    kind: 'resonance-storm',
    x: MIDDLE.x,
    y: MIDDLE.z,
    radiusM: R,
    phase,
    progress,
    remainingS: 1,
  };
  storms.hear([hazard], 1000);
  storms.tick(1000, { camera: looking(ABOVE), heightPx: 760, reachM: 0 });
  assert.equal(storms.count, 1);
  return storms;
}

/** A uniform as the runner takes it. */
const bound = (value: unknown): GlslValue | GlslValue[] => {
  if (typeof value === 'number') return value;
  if (Array.isArray(value)) return value.map(bound) as GlslValue[];
  if (value instanceof Matrix4) return value.elements;
  const { toArray } = (value ?? {}) as { toArray?: () => number[] };
  return toArray === undefined ? 0 : toArray.call(value);
};
const boundAll = (uniforms: Record<string, { value: unknown }>) =>
  Object.fromEntries(Object.entries(uniforms).map(([name, { value }]) => [name, bound(value)]));

/** Where a point of the frame looks, and how deep the level floor lies there. */
function floorUnder(camera: PerspectiveCamera, [u, v]: number[]) {
  const ray = new Vector3(u! * 2 - 1, v! * 2 - 1, 0.5)
    .unproject(camera)
    .sub(camera.position)
    .normalize();
  if (ray.y >= -1e-4) return { at: null, depth: 1 };
  const far = (FLOOR_Y - camera.position.y) / ray.y;
  const at = camera.position.clone().addScaledVector(ray, far);
  return { at, depth: at.clone().project(camera).z * 0.5 + 0.5 };
}

/** A composite's own text over that floor, seen from `eye`, with no bank before it. */
function composite(which: 'material' | 'stormMaterial', eye: Vector3) {
  const material = (new HighFrame() as unknown as Record<string, ShaderMaterial>)[which]!;
  const { fragmentShader, uniforms } = material;
  const program = glslProgram(fragmentShader.slice(0, fragmentShader.indexOf('void main() {')));
  const camera = looking(eye);
  const unproject = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
  const project = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  return (uv: number[]) =>
    program({
      ...boundAll(uniforms),
      tWorld: (at) => [0.02, 0.024, 0.022, floorUnder(camera, at).at === null ? 0 : 0.8],
      tDepth: (at) => [floorUnder(camera, at).depth, 0, 0, 1],
      tScatter: () => [0, 0, 0, 1],
      tOcclusion: () => [1, 1, 1, 1],
      tWaterHue: () => [0.1, 0.4, 0.5, 1],
      tStorm: () => [0, 0, 0, 1],
      tStormNoise: noise,
      uWorldTexel: [1 / 1280, 1 / 760],
      uWaterMapM: MAP_M,
      uInvViewProj: unproject.elements,
      uStormViewProj: project.elements,
      uEye: eye.toArray(),
      uReachM: 2400,
      vUv: uv,
      vFarPoint: new Vector4(uv[0]! * 2 - 1, uv[1]! * 2 - 1, 1, 1)
        .applyMatrix4(unproject)
        .toArray(),
    });
}
const pixel = (of: ReturnType<typeof composite>, uv: number[]) => {
  const { call, out } = of(uv);
  const world = call.echoesHighLight!() as number[];
  return { world, water: out().medium as number[], depth: out().depth as number };
};

const sum = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0);
/** Points of the frame, corner to corner. */
const GRID = Array.from({ length: 49 }, (_, i) => [
  0.05 + 0.15 * (i % 7),
  0.05 + 0.15 * ((i / 7) | 0),
]);
/** Every sixth of a turn round the storm, a little off the axes. */
const TURNS = Array.from({ length: 24 }, (_, i) => 0.1 + (i / 24) * Math.PI * 2);
const round = (turn: number, r: number, up = 0): number[] => [
  MIDDLE.x + Math.cos(turn) * r,
  FLOOR_Y + up,
  MIDDLE.z + Math.sin(turn) * r,
];

describe('a storm in the composite', () => {
  afterEach(() => {
    STORM_UNIFORMS.uStorms.value = STORM_UNIFORMS.uStormArcs.value = 0;
    STORM_UNIFORMS.uStormRings.value = 0;
  });

  it('gives what the ordinary composite gives with no storm in the frame', () => {
    for (const eye of [ABOVE, LOW]) {
      const [plain, storms] = [composite('material', eye), composite('stormMaterial', eye)];
      for (const uv of GRID) assert.deepEqual(pixel(storms, uv), pixel(plain, uv), `${uv}`);
    }
  });

  it('adds light to the floor, and hands the marks the depth they had', () => {
    for (const t of [3, 13.4, 20, 31]) {
      storm(t);
      for (const eye of [ABOVE, LOW]) {
        const [plain, storms] = [composite('material', eye), composite('stormMaterial', eye)];
        let added = 0;
        for (const uv of GRID) {
          const [was, is] = [pixel(plain, uv), pixel(storms, uv)];
          assert.equal(is.depth, was.depth, `${t} s at ${uv}: what the marks are drawn over`);
          for (const c of [...is.world, ...is.water]) assert.ok(Number.isFinite(c), `${t} s`);
          // On a level floor of one colour a bent line reads the same colour.
          assert.ok(sum(is.world) >= sum(was.world) - 1e-9, `${t} s at ${uv}`);
          added += sum(is.world) - sum(was.world);
        }
        assert.ok(added > 0, `${t} s: it does light it`);
      }
    }
  });

  /** What the storm throws on a place, as its own half of the composite has it. */
  const thrown = (at: number[], facing = [0, 1, 0]): number => {
    const { call } = composite('stormMaterial', ABOVE)([0.5, 0.5]);
    return sum(call.echoesStormOnWorld!([0.02, 0.024, 0.022], at, facing) as number[]);
  };

  it('charges its floor to its rim, and not a metre past it', () => {
    storm(20);
    STORM_UNIFORMS.uStormArcs.value = STORM_UNIFORMS.uStormRings.value = 0;
    STORM_UNIFORMS.uStormFlood.value[0]!.z = 0;
    const at = (r: number): number[] => TURNS.map((turn) => thrown(round(turn, r)));
    assert.ok(sum(at(R * 0.6)) > 0, 'its floor is charged');
    assert.ok(
      at(R * 0.985).every((light) => light > 0),
      'all the way round, its edge is lit'
    );
    for (const past of [1, 20, 400]) assert.equal(sum(at(R + past)), 0, `${past} m past the rim`);
  });

  it('charges its floor, and no hull over it', () => {
    storm(20);
    STORM_UNIFORMS.uStormArcs.value = STORM_UNIFORMS.uStormRings.value = 0;
    STORM_UNIFORMS.uStormFlood.value[0]!.z = 0;
    for (const turn of TURNS) {
      assert.equal(thrown(round(turn, R * 0.95, CHARGE.UP_M[1] + 1)), 0);
    }
  });

  it('lights a hull by its strikes, and the more the nearer', () => {
    // The moment one floods it.
    const moments = Array.from({ length: 300 }, (_, i) => WARNING_S + i / 15);
    const strikes = moments.filter((t) => {
      storm(t);
      return STORM_UNIFORMS.uStormFlood.value[0]!.z > 0.6;
    });
    assert.ok(strikes.length > 3);
    storm(strikes[0]!);
    const { x, y: z } = STORM_UNIFORMS.uStormFlood.value[0]!;
    const [near, far] = [60, 800].map((m) => thrown([x + m, FLOOR_Y + 50, z]));
    assert.ok(near! > far! * 3, `${near} beside it and ${far} far off`);
    assert.ok(far! > 0);
  });

  it('bends the floor under a ring of sound, and no hull, and nothing at its rim', () => {
    const bend = (at: number[]): number => {
      const { call } = composite('stormMaterial', ABOVE)([0.5, 0.5]);
      return Math.hypot(...(call.echoesStormBend!(at) as number[]));
    };
    storm(20);
    // One ring, near the edge: it dies short of the rim, so it never draws the edge inward.
    STORM_UNIFORMS.uStormRings.value = 1;
    STORM_UNIFORMS.uStormRing.value[0]!.set(MIDDLE.x + 500, MIDDLE.z, 200, 1);
    const on = (r: number, up = 0): number[] => [
      MIDDLE.x + 500 + Math.cos(2) * r,
      FLOOR_Y + up,
      MIDDLE.z + Math.sin(2) * r,
    ];
    assert.ok(bend(on(190)) > 1e-4, 'its crest bends the floor');
    assert.equal(bend(on(190, CHARGE.UP_M[1] + 1)), 0, 'and no hull over it');
    assert.equal(bend(on(200 + RING.WAVE_M * 2)), 0, 'nor what it has not come to');
    for (const past of [RING.DIES[1], 1, 1.2]) {
      STORM_UNIFORMS.uStormRing.value[0]!.set(MIDDLE.x + R * past - 190, MIDDLE.z, 200, 1);
      assert.equal(bend([MIDDLE.x + R * past, FLOOR_Y, MIDDLE.z]), 0, `at ${past} of the radius`);
    }
  });
});

describe('the bank along a storm’s edge', () => {
  const program = glslProgram(`uniform vec4 gl_FragCoord;\n${STORM_BANK_FRAGMENT}`);
  /** What the bank's own program draws at a point of the frame, over the level floor. */
  const bank = (storms: Storms, camera: PerspectiveCamera, uv: number[], read = noise) => {
    const unproject = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
    const { call, out } = program({
      ...boundAll(storms.bank.material.uniforms),
      tDepth: (at) => [floorUnder(camera, at).depth, 0, 0, 1],
      tStormNoise: read,
      tSearchGround: () => [FLOOR_Y, 0, 0, 1],
      uSearchMap: MAP_M,
      uInvViewProj: unproject.elements,
      uEye: camera.position.toArray(),
      uReachM: 0,
      vUv: uv,
      gl_FragCoord: [uv[0]! * 640, uv[1]! * 380, 0, 1],
    });
    call.main!();
    const [r, g, b, through] = out().gl_FragColor as number[];
    return { light: r! + g! + b!, through: through! };
  };
  /** Straight down on a place of the storm. */
  const over = (storms: Storms, at: number[], read = noise) => {
    const camera = looking(new Vector3(at[0]!, FLOOR_Y + 900, at[2]! + 0.5), new Vector3(...at));
    return bank(storms, camera, [0.5, 0.5], read);
  };

  it('stands along the edge, over clear water, and ends with the storm', () => {
    const storms = storm(20, { still: true });
    const at = (r: number): number[] => TURNS.map((turn) => over(storms, round(turn, r)).through);
    for (const through of at(R * (BANK.FROM[0] - 0.05))) assert.equal(through, 1, 'clear water');
    const stands = at(R * 0.94);
    assert.ok(stands.filter((through) => through < 0.9).length > TURNS.length * 0.6, `${stands}`);
    for (const past of [1, 15, 300]) {
      for (const through of at(R + past)) assert.equal(through, 1, `${past} m past the rim`);
    }
  });

  it('leaves what stands in it a shape, from every side', () => {
    const storms = storm(20, { still: true });
    let least = 1;
    for (const eye of [ABOVE, LOW, new Vector3(...round(0.4, R * 0.94, 40))]) {
      for (const uv of GRID) {
        const { light, through } = bank(storms, looking(eye), uv);
        assert.ok(Number.isFinite(light) && light >= 0, `${uv}`);
        assert.ok(through <= 1);
        least = Math.min(least, through);
      }
    }
    assert.ok(least >= BANK.THROUGH - 1e-6 && least < BANK.THROUGH + 0.05, `${least} let through`);
  });

  it('boils where it stands, and states no current', () => {
    /** Every place its noise is read at, back out of the turn it is read through. */
    const reads = (t: number): number[][] => {
      const at: number[][] = [];
      const storms = storm(t);
      STORM_UNIFORMS.uStormArcs.value = 0;
      over(storms, round(1, R * 0.94), (uvw) => {
        const [x, y, z] = uvw.map((c) => c * SIDE);
        at.push([0.36 * x! - 0.8 * y! + 0.48 * z!, -0.8 * x! + 0.6 * z!]);
        return [0.6, 0, 0, 1];
      });
      return at;
    };
    const [now, later] = [reads(20), reads(23)];
    assert.ok(now.length > 10 && now.length === later.length);
    // The smoothing inside a texel moves a read by under one of them, whichever way it climbs.
    for (const [i, [x, z]] of now.entries()) {
      assert.ok(Math.hypot(x! - later[i]![0]!, z! - later[i]![1]!) < 1.2, `read ${i}`);
    }
  });
});

describe('a crystal stand in a storm', () => {
  afterEach(() => {
    STORM_UNIFORMS.uStorms.value = 0;
  });
  const program = glslProgram(STORM_SHAKE_GLSL);
  const shaken = (at: number[], stands: number[]): number[] => {
    const { uStormAt, uStormNow, uStorms, uStormShake } = STORM_UNIFORMS;
    return program(boundAll({ uStormAt, uStormNow, uStorms, uStormShake })).call.echoesStormShaken!(
      at,
      stands
    ) as number[];
  };

  it('shakes at its tip and stands on its foot, inside a storm and nowhere else', () => {
    const [within, without] = [
      [MIDDLE.x + 300, MIDDLE.z],
      [MIDDLE.x + R + 1, MIDDLE.z],
    ];
    const tip = [1, CRYSTAL_TALL_M, 2];
    let most = 0;
    for (let t = 20; t < 21; t += 1 / 60) {
      storm(t);
      const [x, y, z] = shaken(tip, within);
      most = Math.max(most, Math.abs(x! - tip[0]!), Math.abs(z! - tip[2]!));
      assert.equal(y, tip[1]);
      assert.deepEqual(shaken([1, 0, 2], within), [1, 0, 2], 'its foot');
      assert.deepEqual(shaken(tip, without), tip, 'past the rim');
    }
    const { SHAKE_M } = HIGH_GRAPHICS.STORM;
    assert.ok(most > 0.95 * SHAKE_M && most <= SHAKE_M, `${most} m`);
    STORM_UNIFORMS.uStorms.value = 0;
    assert.deepEqual(shaken(tip, within), tip, 'with no storm in the frame');
  });

  it('is as tall as its file has it, so a bolt leaves its tip', async () => {
    const slug = 'env-resonance-crystal';
    const file = new URL(`../../../docs/concept-art/models/${slug}.glb`, import.meta.url);
    const { buffer, byteOffset, byteLength } = readFileSync(file);
    const bytes = buffer.slice(byteOffset, byteOffset + byteLength) as ArrayBuffer;
    const { scene } = await new GLTFLoader().parseAsync(bytes, '');
    const { footprintM, swayM } = propSpec(slug)!;
    const { heightM } = buildTemplate(scene, footprintM, swayM, 'standard', 'stand');
    assert.ok(Math.abs(heightM - CRYSTAL_TALL_M) < 0.5, `${heightM} m`);
  });
});

describe('the debris in a storm', () => {
  const program = glslProgram(
    [
      'attribute vec3 position;',
      'attribute vec3 normal;',
      'uniform mat4 viewMatrix;',
      'uniform mat4 projectionMatrix;',
      SHARD_VERTEX,
    ].join('\n')
  );
  /** The middle of each of the first storm's pieces, or null where one is not there. */
  const pieces = (t: number, level = 1) => {
    const storms = storm(t);
    STORM_UNIFORMS.uStormAt.value[0]!.w = level;
    const debris = storms.bodies.group.children.find(({ name }) => name === 'storm-shards') as Mesh<
      BufferGeometry,
      ShaderMaterial
    >;
    const [own, of] = ['aShard', 'aStorm'].map((name) => debris.geometry.getAttribute(name)!);
    const uniforms = boundAll(debris.material.uniforms);
    return Array.from({ length: SHARDS.EACH }, (_, i) => {
      const { call, out } = program({
        ...uniforms,
        position: [0, 0, 0],
        normal: [0, 1, 0],
        viewMatrix: new Matrix4().elements,
        projectionMatrix: new Matrix4().elements,
        tSearchGround: () => [FLOOR_Y, 0, 0, 1],
        uSearchMap: MAP_M,
        aShard: [own!.getX(i), own!.getY(i), own!.getZ(i), own!.getW(i)],
        aStorm: of!.getX(i),
      });
      call.main!();
      const clip = out().gl_Position as number[];
      const nowhere = clip.every((c, k) => c === [2, 2, 2, 1][k]);
      return nowhere ? null : { at: out().vAt as number[], sizeM: own!.getW(i) };
    });
  };

  it('hangs where it is, and goes nowhere', () => {
    const [now, ...later] = [14, 17.3, 25, 38].map((t) => pieces(t));
    assert.ok(now!.filter((piece) => piece !== null).length > SHARDS.EACH * 0.8);
    for (const other of later) {
      for (const [i, piece] of now!.entries()) {
        if (piece === null) continue;
        const [x, , z] = other[i]!.at;
        const gone = Math.hypot(x! - piece.at[0]!, z! - piece.at[2]!);
        assert.ok(gone < 3 * SHARDS.STARTS_M, `piece ${i} went ${gone} m`);
      }
    }
  });

  it('comes up off the floor as the storm gathers, and out of nowhere else', () => {
    const seen = new Set<number>();
    for (let level = 0.02; level <= 1; level += 0.02) {
      for (const [i, piece] of pieces(6, level).entries()) {
        if (piece === null || seen.has(i)) continue;
        seen.add(i);
        assert.ok(piece.at[1]! - FLOOR_Y < 10, `piece ${i} began ${piece.at[1]! - FLOOR_Y} m up`);
      }
    }
    assert.ok(seen.size > SHARDS.EACH * 0.8);
  });

  it('hangs inside the storm, and nothing big enough to hide a hull hangs high', () => {
    // The smallest a player orders: a deck's craft go where their carrier sends them.
    const kinds = Object.keys(HULL_LENGTH_M).map(Number) as UnitKind[];
    const craft = new Set(kinds.map((kind) => statsFor(kind).flight?.craft));
    const hulls = kinds.filter((kind) => !craft.has(kind));
    const smallest = Math.min(...hulls.map((kind) => HULL_LENGTH_M[kind]));
    for (const piece of pieces(20)) {
      if (piece === null) continue;
      const [x, y, z] = piece.at;
      assert.ok(Math.hypot(x! - MIDDLE.x, z! - MIDDLE.z) < R * 0.95);
      if (y! - FLOOR_Y > 60) {
        assert.ok(piece.sizeM < smallest / 3, `${piece.sizeM} m beside a hull of ${smallest}`);
      }
    }
  });
});
