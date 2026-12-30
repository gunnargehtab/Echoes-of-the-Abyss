/**
 * What an own blast adds to a pixel at High (blastLight.ts, blastMatter.ts):
 * docs/art-direction.md "UI FX", "Two layers, two laws"; #2512.
 *
 * Every pixel here is the shipped programs' own text, run (support/glslRun.ts): that with
 * no blast in it the composite gives what the ordinary one gives; that the front's wash
 * ends where the blast does harm; that a quieter bang lights less; that no mark is bent,
 * since the depth handed to the pass that draws them is the pixel's own; that the water
 * between takes its share; and that the silt lies round the blast on every side, so it states
 * no current, and on no ground well past the blast's reach.
 */

import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import {
  type InstancedBufferGeometry,
  type Mesh,
  PerspectiveCamera,
  type ShaderMaterial,
  Vector3,
  Vector4,
} from 'three';
import {
  DEPTH_VISUAL_M_PER_M,
  HIGH_GRAPHICS,
  ORDNANCE,
  OrdnanceKind,
  type OwnOrdnance,
} from '@echoes/shared';
import { BLAST_UNIFORMS } from '../src/game/blastLight.ts';
import { BLAST_LIFE_S } from '../src/game/blastTime.ts';
import { HighFrame } from '../src/game/highFrame.ts';
import { blastStrength, OwnBlasts } from '../src/game/ownBlast.ts';
import { glslProgram } from './support/glslRun.ts';

const { BLAST } = HIGH_GRAPHICS;
const FLOOR_Y = -140;
const REACH_M = ORDNANCE.MINE.BLAST_RADIUS_M;
/** Where the blast under test went off: 9 drawn metres over a level floor. */
const HEART = new Vector3(1700, FLOOR_Y + 9, 1900);

interface Pixel {
  /** What the world's surface sends, and what the water adds before it. */
  world: number[];
  water: number[];
  /** The depth handed to the tactical pass. */
  depth: number;
}

/** A composite's own text over a level lit floor, seen from `eye`. */
function composite(which: 'material' | 'blastMaterial', eye: Vector3, reachM = 2400) {
  const material = (new HighFrame() as unknown as Record<string, ShaderMaterial>)[which]!;
  const { fragmentShader } = material;
  const program = glslProgram(fragmentShader.slice(0, fragmentShader.indexOf('void main() {')));
  const camera = new PerspectiveCamera(50, 16 / 9, 1, 60_000);
  camera.position.copy(eye);
  camera.lookAt(HEART);
  camera.updateMatrixWorld();
  const unproject = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
  const project = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
  BLAST_UNIFORMS.uBlastViewProj.value.copy(project);
  /** The floor under a point of the frame, or null over the horizon. */
  const floorAt = ([u, v]: number[]): Vector3 | null => {
    const far = new Vector3(u! * 2 - 1, v! * 2 - 1, 0.5).unproject(camera).sub(eye).normalize();
    return far.y >= -1e-4 ? null : eye.clone().addScaledVector(far, (FLOOR_Y - eye.y) / far.y);
  };
  const depthAt = (uv: number[]): number => {
    const at = floorAt(uv);
    return at === null ? 1 : at.project(camera).z * 0.5 + 0.5;
  };
  const blast = Object.fromEntries(
    Object.entries(BLAST_UNIFORMS).map(([name, { value }]) => [name, value])
  );
  const slots = (name: string) =>
    (blast[name] as Vector4[]).map((slot) => slot.toArray() as number[]);
  return (uv: number[]): Pixel => {
    const { call, out } = program({
      tWorld: () => [0.02, 0.024, 0.022, floorAt(uv) === null ? 0 : 0.8],
      tDepth: (at) => [depthAt(at), 0, 0, 1],
      tScatter: () => [0, 0, 0, 1],
      tOcclusion: () => [1, 1, 1, 1],
      tWaterHue: () => [0.1, 0.4, 0.5, 1],
      uOcclusionTexel: [0, 0],
      uWorldTexel: [1 / 1280, 1 / 760],
      uWaterMapM: [8000, 8000],
      uBorderRect: [0, 0, 1, 1],
      uBorderStrength: 0,
      uInvViewProj: unproject.elements,
      uEye: eye.toArray(),
      uFocusDepthM: 600,
      uReachM: reachM,
      vUv: uv,
      vFarPoint: new Vector4(uv[0]! * 2 - 1, uv[1]! * 2 - 1, 1, 1)
        .applyMatrix4(unproject)
        .toArray(),
      uBlastLit: BLAST_UNIFORMS.uBlastLit.value,
      uBlastAt: slots('uBlastAt'),
      uBlastGlow: slots('uBlastGlow'),
      uBlastFront: slots('uBlastFront'),
      uBlastGas: slots('uBlastGas'),
      uBlastSkin: slots('uBlastSkin'),
      uBlastInk: BLAST_UNIFORMS.uBlastInk.value.toArray(),
      uBlastViewProj: project.elements,
    });
    const world = call.echoesHighLight!() as number[];
    const { medium, depth } = out();
    return { world, water: medium as number[], depth: depth as number };
  };
}

/** One own mine at each of `places`, `s` seconds after they all went off, written as a frame is. */
function burn(
  s: number,
  places: Vector3[] = [HEART],
  sig: number = ORDNANCE.MINE.SIG_DETONATION,
  groundAt: (x: number, z: number) => number = () => FLOOR_Y
): OwnBlasts {
  const blasts = new OwnBlasts();
  const pieces = places.map((at, id): OwnOrdnance => ({
    id,
    kind: OrdnanceKind.Mine,
    x: at.x,
    y: at.z,
    depth: 0,
    heading: 0,
    sig,
    remainingS: 1,
  }));
  blasts.hear(
    pieces,
    0,
    ({ id }) => ({ x: places[id]!.x, y: places[id]!.y, z: places[id]!.z, shade: 1 }),
    groundAt
  );
  const camera = new PerspectiveCamera(50, 16 / 9, 1, 60_000);
  camera.position.copy(ABOVE);
  camera.lookAt(HEART);
  camera.updateMatrixWorld();
  blasts.tick(s * 1000, { camera, heightPx: 760, scale: 1, reachM: 2400, glow: 0xffb040 });
  return blasts;
}

const sum = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0);
const ABOVE = new Vector3(HEART.x, HEART.y + 700, HEART.z + 420);
const LOW = new Vector3(HEART.x + 330, HEART.y + 90, HEART.z + 380);
/** Points of the frame, corner to corner. */
const GRID = Array.from({ length: 81 }, (_, i) => [
  0.05 + 0.1125 * (i % 9),
  0.05 + 0.1125 * ((i / 9) | 0),
]);

describe('an own blast in the composite', () => {
  beforeEach(() => {
    BLAST_UNIFORMS.uBlastLit.value = 0;
  });

  it('gives what the ordinary composite gives where no blast is lit', () => {
    for (const eye of [ABOVE, LOW]) {
      const [plain, blasts] = [composite('material', eye), composite('blastMaterial', eye)];
      for (const uv of GRID) assert.deepEqual(blasts(uv), plain(uv), `${uv}`);
    }
  });

  it('adds light and takes none, and bends no mark', () => {
    for (const eye of [ABOVE, LOW]) {
      for (const s of [0.03, 0.2, 0.5, 0.9, 1.4, 2.2]) {
        burn(s);
        const [plain, blast] = [composite('material', eye), composite('blastMaterial', eye)];
        for (const uv of GRID) {
          const [was, is] = [plain(uv), blast(uv)];
          assert.equal(is.depth, was.depth, `${s} s at ${uv}: the depth the marks are drawn over`);
          for (const c of [...is.world, ...is.water])
            assert.ok(Number.isFinite(c), `${s} s at ${uv}`);
          // On a level floor of one colour the lens reads the same colour, so what is left
          // is what the blast adds.
          assert.ok(sum(is.world) >= sum(was.world) - 1e-9, `${s} s at ${uv}`);
          assert.ok(sum(is.water) >= sum(was.water) - 1e-3, `${s} s at ${uv}`);
        }
      }
    }
  });

  /** The light the lit blasts add to the floor `awayM` east of the heart, seen from above. */
  const floorLight = (awayM: number): number => {
    const camera = new PerspectiveCamera(50, 16 / 9, 1, 60_000);
    camera.position.copy(ABOVE);
    camera.lookAt(HEART);
    camera.updateMatrixWorld();
    const at = new Vector3(HEART.x + awayM, FLOOR_Y, HEART.z).project(camera);
    const uv = [at.x * 0.5 + 0.5, at.y * 0.5 + 0.5];
    const [lit, none] = [composite('blastMaterial', ABOVE)(uv), composite('material', ABOVE)(uv)];
    return sum(lit.world) - sum(none.world);
  };

  it('washes the floor out to the blast’s own reach, and not past it', () => {
    // The front has just come to stand, and its flash is all but gone.
    burn(BLAST.FRONT.RUNS_S + 0.02);
    // It is a lens, so off the floor it meets the floor a little short of its reach.
    const gapM = (HEART.y - FLOOR_Y) / DEPTH_VISUAL_M_PER_M;
    const meetsM = Math.sqrt(REACH_M ** 2 - gapM ** 2);
    const whole = [-12, 3, 12].map((past) => floorLight(meetsM + past));
    BLAST_UNIFORMS.uBlastFront.value[0]!.y = 0;
    const flash = [-12, 3, 12].map((past) => floorLight(meetsM + past));
    assert.ok(whole[0]! > flash[0]! * 1.5, `${whole[0]} with its wash, ${flash[0]} without`);
    // Past it the wash adds nothing. What is left is a lens before the floor, no light.
    for (const k of [1, 2]) {
      assert.ok(Math.abs(whole[k]! / flash[k]! - 1) < 0.1, `${whole[k]} beside ${flash[k]}`);
    }
  });

  it('lights less for a quieter bang, everywhere', () => {
    const charge = blastStrength(ORDNANCE.DEPTH_CHARGE.SIG_DETONATION);
    for (const s of [0.03, 0.2, 0.44]) {
      for (const awayM of [0, 60, 150, 190, 300]) {
        burn(s);
        const mine = floorLight(awayM);
        burn(s, [HEART], ORDNANCE.DEPTH_CHARGE.SIG_DETONATION);
        const less = floorLight(awayM);
        assert.ok(Math.abs(less - mine * charge) < 1e-6 + mine * 0.02, `${s} s, ${awayM} m`);
      }
    }
  });

  it('adds up two blasts that light one floor', () => {
    /** The floor half way to the second, by the flashes alone: a front would bend the line to it. */
    const between = (places: Vector3[]): number => {
      // Before the gas falls in, whose flashes the two share three a second between them.
      burn(0.3, places);
      for (const front of BLAST_UNIFORMS.uBlastFront.value) front.y = 0;
      return floorLight(60);
    };
    const alone = between([HEART]);
    const both = between([HEART, HEART.clone().add(new Vector3(120, 0, 0))]);
    assert.ok(alone > 1e-3);
    assert.ok(Math.abs(both / alone - 2) < 0.01, `${both} beside ${alone}`);
  });

  it('burns through the water between, as any light there does', () => {
    // The flash alone, the front and the gas, and the gas falling in.
    for (const s of [0.03, 0.3, 0.56]) {
      burn(s);
      for (const awayM of [600, 1500, 2700]) {
        const eye = HEART.clone().add(new Vector3(0, 0.2, 1).normalize().multiplyScalar(awayM));
        const adds = (reachM: number): number => {
          const [lit, none] = (['blastMaterial', 'material'] as const).map((which) =>
            sum(composite(which, eye, reachM)([0.5, 0.5]).water)
          );
          return lit! - none!;
        };
        const left = adds(900) / adds(0);
        // No part of it is nearer or farther than its front.
        const [near, far] = [-REACH_M, REACH_M].map((m) => Math.exp(-(((awayM + m) / 900) ** 2)));
        assert.ok(left < near! && left > far!, `${s} s, ${awayM} m: ${left} of it gets here`);
      }
    }
  });

  it('marches the gas a sight line meets first', () => {
    const s = 0.25;
    burn(s);
    const near = composite('blastMaterial', LOW)([0.5, 0.52]);
    const behind = HEART.clone().add(HEART.clone().sub(LOW).normalize().multiplyScalar(260));
    // The same line with a second gas body behind the first gives what the first hides of it.
    burn(s, [HEART, behind]);
    const both = composite('blastMaterial', LOW)([0.5, 0.52]);
    const { value: gas } = BLAST_UNIFORMS.uBlastGas;
    gas.find((slot) => slot.x === behind.x)!.w = 0;
    const lightOnly = composite('blastMaterial', LOW)([0.5, 0.52]);
    assert.deepEqual(both.water, lightOnly.water, 'the farther body adds none of its own');
    assert.ok(sum(near.water) > 0.1);
  });
});

describe('the silt an own blast throws', () => {
  /** The silt's own program, looked down on from straight above: the light of a point of the floor. */
  const seen = (blasts: OwnBlasts, groundAt: (x: number, z: number) => number = () => FLOOR_Y) => {
    const silt = blasts.matter.scene.children[0] as Mesh<InstancedBufferGeometry, ShaderMaterial>;
    assert.equal(silt.material.name, 'blast-silt');
    const program = glslProgram(`uniform vec4 gl_FragCoord;\n${silt.material.fragmentShader}`);
    const eye = new Vector3(HEART.x, FLOOR_Y + 1200, HEART.z);
    const camera = new PerspectiveCamera(30, 1, 1, 60_000);
    camera.position.copy(eye);
    camera.up.set(0, 0, -1);
    camera.lookAt(HEART.x, FLOOR_Y, HEART.z);
    camera.updateMatrixWorld();
    const unproject = camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse);
    const slots = (name: keyof typeof BLAST_UNIFORMS) =>
      (BLAST_UNIFORMS[name].value as Vector4[]).map((slot) => slot.toArray() as number[]);
    return (eastM: number, southM: number): number => {
      const [x, z] = [HEART.x + eastM, HEART.z + southM];
      const at = new Vector3(x, groundAt(x, z), z).project(camera);
      const { call, out } = program({
        gl_FragCoord: [at.x * 0.5 + 0.5, at.y * 0.5 + 0.5, 0, 1],
        tDepth: () => [at.z * 0.5 + 0.5, 0, 0, 1],
        tSearchGround: ([u, v]) => [groundAt(u! * 8000, v! * 8000), 0, 0, 1],
        uSearchMap: [8000, 8000],
        uInvViewProj: unproject.elements,
        uEye: eye.toArray(),
        uTexel: [1, 1],
        uReachM: 0,
        uBlastInk: BLAST_UNIFORMS.uBlastInk.value.toArray(),
        uBlastAt: slots('uBlastAt'),
        uBlastGlow: slots('uBlastGlow'),
        uBlastSkin: slots('uBlastSkin'),
        uBlastSilt: slots('uBlastSilt'),
        uBlastSkirt: slots('uBlastSkirt'),
        uBlastReach: BLAST_UNIFORMS.uBlastReach.value,
        vBlast: 0,
      });
      call.main!();
      const colour = out().gl_FragColor as number[] | undefined;
      if (colour === undefined) return 0;
      for (const c of colour) assert.ok(Number.isFinite(c) && c >= 0, `${eastM}, ${southM}: ${c}`);
      return sum(colour.slice(0, 3));
    };
  };
  const RINGS = Array.from({ length: 14 }, (_, k) => 10 + 20 * k);
  const TURNS = Array.from({ length: 24 }, (_, k) => (k / 24) * Math.PI * 2);

  it('lies round the blast on every side, so it states no current', () => {
    // docs/map-visuals.md §8: it goes outward on every side at once. So its light has its
    // middle where the blast went off, whenever it is looked at, for any blast.
    let [east, south, looks] = [0, 0, 0];
    for (const s of [0.4, 0.8, 1.6, 3, 5]) {
      // Three blasts, each with a turn of its own.
      for (const turned of [0.7, 2.9, 5.3]) {
        const blasts = burn(s);
        BLAST_UNIFORMS.uBlastSkin.value[0]!.w = turned;
        const light = seen(blasts);
        let [whole, x, z] = [0, 0, 0];
        for (const r of RINGS) {
          for (const turn of TURNS) {
            const [dx, dz] = [Math.cos(turn) * r, Math.sin(turn) * r];
            const l = light(dx, dz) * r;
            whole += l;
            x += l * dx;
            z += l * dz;
          }
        }
        assert.ok(whole > 0, `${s} s: it shows`);
        const off = Math.hypot(x, z) / whole;
        const lipM = BLAST_UNIFORMS.uBlastSilt.value[0]!.x;
        assert.ok(off < lipM * 0.2, `${s} s: its middle is ${off} m off, its lip ${lipM} m out`);
        east += x / whole / lipM;
        south += z / whole / lipM;
        looks++;
        blasts.dispose();
      }
    }
    const drift = Math.hypot(east, south) / looks;
    assert.ok(drift < 0.06, `all of them together lean ${drift} of a lip to one side`);
  });

  it('starts as clods with clear water between them, and joins into one cloud', () => {
    /** The share of the ground inside its lip where it all but does not show. */
    const clear = (s: number): number => {
      const blasts = burn(s);
      const light = seen(blasts);
      const lipM = BLAST_UNIFORMS.uBlastSilt.value[0]!.x;
      const shows = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65].flatMap((x) =>
        TURNS.map((turn) => light(Math.cos(turn) * x * lipM, Math.sin(turn) * x * lipM))
      );
      blasts.dispose();
      const most = Math.max(...shows);
      return shows.filter((l) => l < most / 20).length / shows.length;
    };
    const [clods, cloud] = [clear(0.4), clear(HIGH_GRAPHICS.BLAST.SILT.THICKENS_S)];
    assert.ok(clods > 0.4, `${clods} of it is clear water at first`);
    assert.ok(cloud < clods / 2, `${cloud} of it still is once it has joined`);
  });

  it('lies on no ground well past the blast’s reach, however near it is on the map', () => {
    /** The most it shows by on the west side and on the east, where the ground steps by so many metres of depth. */
    const sides = (stepM: number, rings = [80, 110, 140]): [number, number] => {
      const groundAt = (x: number) =>
        FLOOR_Y + (x > HEART.x + 60 ? stepM * DEPTH_VISUAL_M_PER_M : 0);
      const blasts = burn(2, [HEART], ORDNANCE.MINE.SIG_DETONATION, groundAt);
      const light = seen(blasts, groundAt);
      const most = (side: number) =>
        Math.max(
          ...rings.flatMap((r) => [-60, -20, 20, 60].map((south) => light(side * r, south)))
        );
      const shows: [number, number] = [most(-1), most(1)];
      blasts.dispose();
      return shows;
    };
    const [level] = sides(0);
    assert.ok(level > 0);
    for (const stepM of [1000, 400, -400, -1000]) {
      const [west, east] = sides(stepM);
      assert.ok(Math.abs(west / level - 1) < 0.1, `${west} on the floor beside a step, ${level}`);
      assert.equal(east, 0, `${east} on ground ${stepM} m of depth away`);
    }
    // And it does lie on a ledge that is in reach. One the blast only just reaches has it on
    // the near side, and not along the rest.
    assert.ok(sides(60)[1] > level / 3);
    const along = [165, 180];
    assert.ok(sides(0, along)[1] > 0 && sides(250, [75, 90])[1] > 0);
    assert.equal(sides(250, along)[1], 0);
  });

  it('is thrown once: a floor others have just stirred gives less', () => {
    /** What the silt of mines that went off together at these places, metres east, shows by. */
    const strengths = (...east: number[]): number[] => {
      burn(
        2,
        east.map((m) => HEART.clone().add(new Vector3(m, 0, 0)))
      ).dispose();
      const at = BLAST_UNIFORMS.uBlastAt.value.map(({ x }) => x);
      return east.map((m) => BLAST_UNIFORMS.uBlastSilt.value[at.indexOf(HEART.x + m)]!.z);
    };
    const [alone] = strengths(0) as [number];
    assert.ok(alone > 0);
    // Farther apart than the two reach, each has a floor of its own.
    assert.deepEqual(strengths(0, 2 * REACH_M), [alone, alone]);
    const [first, second] = strengths(0, 100) as [number, number];
    assert.ok(first === alone && second < alone * 0.6, `${second} after ${first}`);
    // A minefield's worth over one floor is a cloud, and no fog.
    const field = Array.from({ length: BLAST.MAX }, (_, i) => i);
    const all = sum(strengths(...field));
    assert.ok(all > alone && all < 2.5 * alone, `${all} from twelve, ${alone} from one`);
  });

  it('shows nothing past the box that holds it, and has gone by when it is let go', () => {
    const blasts = burn(2);
    const light = seen(blasts);
    const past = BLAST_UNIFORMS.uBlastSkirt.value[0]!.z;
    for (const turn of TURNS) assert.equal(light(Math.cos(turn) * past, Math.sin(turn) * past), 0);
    blasts.dispose();
    // The last frame that draws it: nothing is there to go out between that and the next.
    const settled = burn(BLAST_LIFE_S - 0.01);
    assert.ok(BLAST_UNIFORMS.uBlastSilt.value[0]!.z < HIGH_GRAPHICS.BLAST.SILT.ALBEDO / 1000);
    settled.dispose();
  });
});
