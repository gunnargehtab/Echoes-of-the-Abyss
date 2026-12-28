/**
 * Sorrowgate's arch falling apart (archFall.ts, risingRock.ts):
 * docs/sorrowgate-arch-study.md §8 and §12, "The fall of the stones"; #2435.
 *
 * What a GPU-less runner can hold: that the stones are the arch until one lets
 * go, by running the program's own text on what the draw hands it; where they
 * go and when they are gone; how the drawn rock comes up and that it ends on
 * the ground; and when the layer and the view play it, and when they cut to the
 * ruin. How it looks is docs/screenshots/issue-2435/.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, describe, it, mock } from 'node:test';
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  FrontSide,
  InstancedMesh,
  Matrix4,
  Object3D,
  Points,
  Ray,
  RedFormat,
  ShaderLib,
  Triangle,
  Vector3,
  type Group,
  type Material,
  type Mesh,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Faction, HIGH_GRAPHICS, PUBLIC_LANDMARKS, UnitKind, WORLD_REGIONS } from '@echoes/shared';
import { missionMapById, terrainFor } from '../../backend/src/sim/maps/index.ts';
import { PROLOGUE_SORROWGATE } from '../../backend/src/sim/missions/index.ts';
import {
  ARCH_FALL_SECONDS,
  ArchFall,
  STONE_FALL_GLSL,
  STONE_HEART,
  STONE_TURN,
  STONE_WAY,
  type StonePart,
} from '../src/game/archFall.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import { ENVIRONMENT_PROPS, PUBLIC_LANDMARK_SPECS } from '../src/game/environment.ts';
import type { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import {
  buildTemplate,
  primeEnvTemplate,
  resetEnvironmentModels,
  templateLighting,
} from '../src/game/environmentModels.ts';
import { intersectGroundGrid } from '../src/game/groundRay.ts';
import { WORLD_LAYER } from '../src/game/highFrame.ts';
import {
  buildLandmarkTemplate,
  primeLandmarkTemplate,
  resetLandmarkModels,
  type LandmarkTemplate,
} from '../src/game/landmarkModels.ts';
import {
  heightsBefore,
  paintBefore,
  RisingRock,
  ROCK_WHOLE_S,
  type GroundBefore,
} from '../src/game/risingRock.ts';
import { glslProgram } from './support/glslRun.ts';
import { depthToWorldY, type HeightGrid } from '../src/game/perspectiveTerrain.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';
import { boot } from './support/rendererSmoke.ts';

const SPEC = HIGH_GRAPHICS.ARCH_FALL;
const ARCH = PUBLIC_LANDMARKS['sorrowgate']![0]!;
const ROW = PUBLIC_LANDMARK_SPECS.find(({ slug }) => slug === ARCH.slug)!;
const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);

async function modelOf(slug: string): Promise<Group> {
  const bytes = readFileSync(new URL(`${slug}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(buffer, '')).scene;
}

const at = (geometry: BufferGeometry, name: string, v: number): number[] => {
  const attribute = geometry.getAttribute(name);
  return Array.from({ length: attribute.itemSize }, (_, k) => attribute.getComponent(v, k));
};
const program = glslProgram(STONE_FALL_GLSL);
/** A stone's functions as the vertex program has them, `s` seconds after the change. */
const vertex = (geometry: BufferGeometry, v: number, s: number) =>
  program({
    uBreakS: s,
    [STONE_HEART]: at(geometry, STONE_HEART, v),
    [STONE_WAY]: at(geometry, STONE_WAY, v),
    [STONE_TURN]: at(geometry, STONE_TURN, v),
  }).call as Record<string, (of: number[]) => number[]>;

/** Every corner of a part, where it is `s` seconds after the change. */
function cornersAt({ geometry }: StonePart, s: number): number[][] {
  return Array.from({ length: geometry.getAttribute('position').count }, (_, v) =>
    vertex(geometry, v, s).stoneAt!(at(geometry, 'position', v))
  );
}

function area(geometry: BufferGeometry): number {
  const position = geometry.getAttribute('position');
  const corners = [new Vector3(), new Vector3(), new Vector3()] as const;
  let sum = 0;
  for (let v = 0; v < position.count; v += 3) {
    corners.forEach((corner, k) => corner.fromBufferAttribute(position, v + k));
    sum += new Triangle(...corners).getArea();
  }
  return sum;
}

describe('the stones the arch comes apart into', () => {
  let template: LandmarkTemplate;
  let parts: readonly StonePart[];
  before(async () => {
    template = buildLandmarkTemplate(await modelOf(ARCH.slug), ROW, 'sorrowgate', { high: true });
    parts = new ArchFall().of(template, ROW);
  });

  it('are the arch, cut: the same faces, and none of its lamps', () => {
    const standing = template.states.intact.parts.filter(
      ({ material }) => material.name !== 'civic_lamp'
    );
    assert.deepEqual(
      parts.map(({ material }) => material.name),
      standing.map(({ material }) => material.name)
    );
    standing.forEach(({ geometry }, k) => {
      const cut = parts[k]!.geometry;
      assert.ok(Math.abs(area(cut) / area(geometry) - 1) < 1e-5, 'as much stone as there was');
      geometry.computeBoundingBox();
      cut.computeBoundingBox();
      for (const end of ['min', 'max'] as const) {
        const apart = cut.boundingBox![end].distanceTo(geometry.boundingBox![end]);
        assert.ok(apart < 1e-3, `in the same place: ${apart}`);
      }
    });
    // What §12 and gate 6 say it costs.
    const triangles = parts.map(({ geometry }) => geometry.getAttribute('position').count / 3);
    assert.deepEqual([parts.length, triangles.reduce((sum, n) => sum + n)], [3, 4186]);
  });

  it('stand exactly where the arch stood until one lets go', () => {
    for (const part of parts) {
      cornersAt(part, 0).forEach((corner, v) =>
        assert.deepEqual(corner, at(part.geometry, 'position', v))
      );
    }
  });

  it('wear the standing arch’s own materials, turned with them, both faces drawn', () => {
    const fall = new ArchFall();
    for (const { material } of fall.of(template, ROW)) {
      const worn = template.states.intact.parts.find(
        (part) => part.material.name === material.name
      )!;
      const given = { ...ShaderLib.standard, uniforms: {} as Record<string, { value: unknown }> };
      const stood = { ...ShaderLib.standard, uniforms: {} as Record<string, { value: unknown }> };
      material.onBeforeCompile(given as never, null as never);
      worn.material.onBeforeCompile(stood as never, null as never);
      // `clone` drops them, and one compiles in the court's light on the arch.
      assert.deepEqual(material.defines, worn.material.defines);
      assert.ok('ARCH_BOUNCE' in material.defines!);
      const { uBreakS, ...rest } = given.uniforms;
      assert.deepEqual(Object.keys(rest), Object.keys(stood.uniforms));
      // The lamps, the sway and the debris's clock are the template's, and the stones read the same.
      for (const [name, uniform] of Object.entries(template.uniforms!)) {
        if (name in stood.uniforms) assert.equal(rest[name], uniform, name);
      }
      // The one clock, which every stone's program reads.
      fall.start();
      fall.tick(0);
      fall.tick(1500);
      assert.equal(uBreakS!.value, 1.5);
      fall.stop();
      assert.equal(given.fragmentShader, stood.fragmentShader);
      const [before, main] = given.vertexShader.split('void main() {') as [string, string];
      assert.ok(before.includes(STONE_FALL_GLSL.trim()));
      const at = (text: string) => {
        assert.equal(main.split(text).length, 2, text);
        return main.indexOf(text);
      };
      assert.ok(
        at('objectNormal = stoneTurned( objectNormal );') > at('#include <beginnormal_vertex>')
      );
      assert.ok(at('transformed = stoneAt( transformed );') > at('#include <begin_vertex>'));
      assert.equal(material.side, DoubleSide, 'a cut stone shows its inside');
      assert.equal(worn.material.side, FrontSide);
      assert.notEqual(material.customProgramCacheKey(), worn.material.customProgramCacheKey());
    }
  });

  it('come down to the floor in 4 s, and never onto the flight', () => {
    let last = Infinity;
    for (let s = 0; s <= SPEC.END_S; s += 0.25) {
      const corners = parts.flatMap((part) => cornersAt(part, s));
      const most = (k: number) => corners.reduce((top, c) => Math.max(top, c[k]!), -Infinity);
      // The ruin's own rubble ends at Z +150, and the flight's seats begin at Z +155.
      assert.ok(most(2) <= 150 + 1e-6, `${s} s: a corner at Z ${most(2)}`);
      assert.ok(most(1) <= last + 1, `${s} s: ${most(1)} over ${last}`);
      last = most(1);
    }
    assert.equal(SPEC.END_S, 4);
    // The court's floor is drawn 25 m over the arch's foot.
    assert.ok(last < 25, `${last} m over the foot at the end`);
  });

  it('let go from the crown down: the sides stand a moment, and the feet go last', () => {
    const ways = parts.flatMap(({ geometry, stones }) => {
      const first = new Map<string, number>();
      for (let v = 0; v < geometry.getAttribute('position').count; v++) {
        const heart = at(geometry, STONE_HEART, v).join();
        if (!first.has(heart)) first.set(heart, at(geometry, STONE_WAY, v)[0]!);
      }
      assert.equal(first.size, stones.length);
      return [...first].map(([heart, startS]) => {
        const [x, y] = heart.split(',').map(Number) as [number, number];
        return { x: Math.abs(x), y, startS };
      });
    });
    assert.equal(ways.length, 218);
    const starts = (of: typeof ways) => of.map(({ startS }) => startS);
    const crown = starts(ways.filter(({ x, y }) => y > 240 && x < 70));
    const sides = starts(ways.filter(({ x, y }) => y > 110 && x > 110));
    const feet = starts(ways.filter(({ y }) => y < 100));
    assert.ok(crown.length > 5 && sides.length > 20 && feet.length > 40);
    assert.ok(Math.max(...crown) < 0.2, 'the crown at once');
    assert.ok(Math.min(...sides) > 0.8, 'the sides after it');
    assert.ok(Math.min(...feet) >= SPEC.LETS_GO_S.PIERS[0] - 1e-6, 'and the feet after them');
    const pierTops = starts(ways.filter(({ y }) => y > 80 && y < 105));
    const footings = starts(ways.filter(({ y }) => y < 0));
    const mean = (all: number[]) => all.reduce((sum, s) => sum + s, 0) / all.length;
    assert.ok(mean(pierTops) < mean(footings), 'from their tops down');
  });

  it('go by the numbers their doc prints, all of them, and within its bounds', () => {
    const doc = readFileSync(
      new URL('../../../docs/sorrowgate-arch-study.md', import.meta.url),
      'utf8'
    );
    const from = doc.indexOf('\n### The fall of the stones\n');
    const part = doc.slice(from, doc.indexOf('\n### ', from + 1));
    const printed = [...part.matchAll(/^\| .+ \| `([A-Z._0-9]+)` \| ([-\d., ]+) \|$/gm)].map(
      ([, path, value]) => [path, value!.split(',').map(Number)]
    );
    const held: [string, number[]][] = [];
    const walk = (value: object, path: string[]): void => {
      for (const [key, of] of Object.entries(value)) {
        if (typeof of === 'number') held.push([[...path, key].join('.'), [of]]);
        else if (Array.isArray(of)) held.push([[...path, key].join('.'), of as number[]]);
        else walk(of as object, [...path, key]);
      }
    };
    walk(SPEC, []);
    assert.deepEqual(printed, held);
    assert.equal(ROCK_WHOLE_S.toFixed(2), '5.05', 'within §8’s 5.1 s');
    assert.equal(
      (ROCK_WHOLE_S - SPEC.ROCK.ALONG_S).toFixed(2),
      '4.45',
      'and beside the arch in 4.5'
    );
  });
});

describe('the clock of a fall', () => {
  it('runs from its first frame till the last of the rock is up, whatever that frame’s time', () => {
    const fall = new ArchFall();
    assert.equal(fall.tick(1000), false, 'nothing falls');
    assert.equal(fall.seconds, null);
    fall.start();
    assert.equal(fall.seconds, 0, 'from the change on');
    assert.equal(fall.tick(9000), true);
    assert.equal(fall.seconds, 0, 'and its clock from the frame after');
    assert.equal(fall.tick(9000 + 3900), true);
    assert.equal(fall.tick(9000 + 4000), false, 'the stones are gone');
    assert.equal(fall.seconds, 4, 'and the rock still coming');
    fall.tick(9000 + 1000 * ARCH_FALL_SECONDS);
    assert.equal(fall.seconds, null);
  });

  it('is held at a second for a camera, turned back, and runs on when let go', () => {
    const fall = new ArchFall();
    fall.start();
    fall.tick(0);
    assert.equal(fall.tick(10, 6), false);
    assert.equal(fall.seconds, 6, 'held past its end it is not over');
    assert.equal(fall.tick(20, 2), true);
    assert.equal(fall.seconds, 2);
    fall.tick(3000);
    assert.equal(fall.seconds, 3);
  });
});

describe('the rock drawn catching up with the ground', () => {
  /** A floor of 20 cells by 6, 8 vertices a cell, whose third row turns to rock. */
  const STEP = 31.25;
  const [VERTS_X, VERTS_Z] = [161, 49];
  const [WIDTH, HEIGHT] = [64, 24];
  const FLOOR_Y = -327;
  function change() {
    const geometry = new BufferGeometry();
    const positions = new BufferAttribute(new Float32Array(VERTS_X * VERTS_Z * 3), 3);
    geometry.setAttribute('position', positions);
    const now = new Float32Array(positions.count);
    for (let v = 0; v < now.length; v++) {
      const [x, z] = [(v % VERTS_X) * STEP, Math.floor(v / VERTS_X) * STEP];
      positions.setXYZ(v, x, FLOOR_Y, z);
      now[v] = z >= 500 && z <= 750 ? -42 - 0.01 * x : FLOOR_Y;
    }
    const paint = new DataTexture(new Uint8Array(WIDTH * HEIGHT * 4).fill(200), WIDTH, HEIGHT);
    const cells = new DataTexture(new Uint8Array(20 * 6).fill(200), 20, 6, RedFormat);
    const before: GroundBefore = {
      cells: new Set(Array.from({ length: 20 }, (_, col) => 2 * 20 + col)),
      grid: {
        y: new Float32Array(now.length).fill(FLOOR_Y),
        floor: new Float32Array(now.length),
        vertsX: VERTS_X,
        vertsZ: VERTS_Z,
        stepM: STEP,
        widthM: (VERTS_X - 1) * STEP,
        heightM: (VERTS_Z - 1) * STEP,
      },
      heightAt: () => FLOOR_Y,
      meshes: [heightsBefore(geometry)],
      paints: [paintBefore(paint, 4, 16), paintBefore(cells, 1, 4)],
    };
    // What the view's own patches write: the row's heights, its paint and its cells' amounts.
    const pixels = paint.image.data as Uint8Array;
    now.forEach((y, v) => positions.setY(v, y));
    for (let row = 8; row < 12; row++) {
      pixels.fill(20, (row * WIDTH + 3) * 4, (row * WIDTH + 60) * 4);
    }
    (cells.image.data as Uint8Array).fill(0, 40, 60);
    const after = [pixels.slice(), (cells.image.data as Uint8Array).slice()];
    return { positions, now, paint, cells, before, after };
  }
  const heights = (positions: BufferAttribute) =>
    Float32Array.from({ length: positions.count }, (_, v) => positions.getY(v));

  it('starts on the old ground and ends on the new one, to the bit', () => {
    const { positions, now, paint, cells, before, after } = change();
    const drawn = [paint, cells].map(({ image }) => image.data as Uint8Array);
    const rock = new RisingRock(before, now, 2550);
    assert.deepEqual(heights(positions), before.grid.y);
    for (const data of drawn)
      assert.ok(
        data.every((byte) => byte === 200),
        'and in its paint'
      );
    for (const s of [ROCK_WHOLE_S, Infinity]) {
      rock.draw(0);
      rock.draw(s);
      assert.deepEqual(heights(positions), now);
      assert.deepEqual(drawn, after);
    }
  });

  it('comes up beside the arch first, in lumps, and never drops back', () => {
    const { positions, now, before } = change();
    const rock = new RisingRock(before, now, 2550);
    const share = (x: number) => {
      const v = 20 * VERTS_X + Math.round(x / STEP);
      return (positions.getY(v) - FLOOR_Y) / (now[v]! - FLOOR_Y);
    };
    const along = (from: number) => Array.from({ length: 16 }, (_, i) => share(from + 33 * i));
    const mean = (all: number[]) => all.reduce((sum, u) => sum + u, 0) / all.length;
    rock.draw(SPEC.ROCK.STARTS_S);
    let last = heights(positions);
    assert.deepEqual(last, before.grid.y, 'nothing before it starts');
    for (let s = SPEC.ROCK.STARTS_S; s <= ROCK_WHOLE_S; s += 0.1) {
      rock.draw(s);
      const drawn = heights(positions);
      assert.ok(
        drawn.every((y, v) => y >= last[v]! - 1e-3),
        `${s}`
      );
      last = drawn;
    }
    rock.draw(SPEC.ROCK.STARTS_S + SPEC.ROCK.RISES_S / 2);
    const [near, far] = [along(2300), along(4400)];
    assert.ok(mean(near) > mean(far) + 0.1);
    assert.ok(Math.max(...near) - Math.min(...near) > 0.1, 'not as one lid');
  });

  it('hands the card only what it moved, and says how far under the ground it is', () => {
    const { positions, now, paint, cells, before } = change();
    const rock = new RisingRock(before, now, 2550);
    assert.deepEqual(paint.updateRanges, [], 'whole, the first time');
    positions.clearUpdateRanges();
    rock.draw(3);
    const [first, end] = [16 * VERTS_X, 25 * VERTS_X];
    assert.deepEqual(positions.updateRanges, [{ start: first * 3, count: (end - first) * 3 }]);
    assert.deepEqual(
      paint.updateRanges,
      [8, 9, 10, 11].map((row) => ({ start: (row * WIDTH + 3) * 4, count: 57 * 4 }))
    );
    assert.deepEqual(cells.updateRanges, [], 'a texture of one channel goes whole');
    for (const v of [18 * VERTS_X + 40, 20 * VERTS_X + 81, 24 * VERTS_X + 3]) {
      const [x, z] = [(v % VERTS_X) * STEP, Math.floor(v / VERTS_X) * STEP];
      assert.ok(Math.abs(rock.lagAt(x, z) - (now[v]! - positions.getY(v))) < 1e-2);
    }
    assert.equal(rock.lagAt(2550, 1200), 0, 'and nothing where the ground did not change');
  });

  it('keeps what stands on it in the old floor till it comes, by the ground it stands on', () => {
    const { now, before } = change();
    const rock = new RisingRock(before, now, 2550);
    // On the rock's last few metres, which its drawn edge slopes away under.
    const [x, z, y] = [2550, 770, -42];
    const rise = y - FLOOR_Y;
    assert.ok(rock.lagAt(x, z) < rise / 2, 'the premise');
    assert.ok(Math.abs(rock.sunkAt(x, z, y) - rise * (1 + SPEC.ROCK.BURIES)) < 1e-6);
    assert.equal(rock.sunkAt(x, z, FLOOR_Y), 0, 'what stands as low as before stays');
    rock.draw(3);
    const half = rock.sunkAt(x, z, y);
    assert.ok(half > 0 && half < rise);
    rock.draw(ROCK_WHOLE_S);
    assert.equal(rock.sunkAt(x, z, y), 0);
  });
});

/**
 * Sorrowgate's ground, and the change its arch falls on, both the mission's own: the arch's row
 * turns to rock, and the Service Lock is cut back through it in the same tick.
 */
function sorrowgate() {
  const ground = terrainFor(missionMapById(PROLOGUE_SORROWGATE.mapId)!);
  const terrain = ground.serialize();
  const painted = ground.revision;
  const shapes = PROLOGUE_SORROWGATE.beats.filter((beat) => beat.kind === 'ground');
  const { atTick } = shapes.find(({ region }) => region === 'arch-span')!;
  for (const beat of shapes.filter((other) => other.atTick === atTick)) {
    const { x, y, widthM, heightM } = PROLOGUE_SORROWGATE.regions.find(
      ({ id }) => id === beat.region
    )!;
    ground.fillGround(x, y, widthM, heightM, beat);
  }
  const fallen = ground.changesSince(painted);
  assert.equal(fallen.length, 22, 'the row, and the lock’s two cells again');
  return { terrain, fallen };
}

/** `run`, six seconds on by the page's clock: every fall under way has run out. */
function sixSecondsOn(run: () => void): void {
  const now = performance.now;
  const clock = mock.method(performance, 'now', () => now.call(performance) + 6000);
  try {
    run();
  } finally {
    clock.mock.restore();
  }
}

/** The same numbers to the bit. A failed `deepEqual` of a whole picture runs out of memory. */
function identical(a: ArrayLike<number>, b: ArrayLike<number>, why: string): void {
  assert.equal(a.length, b.length, why);
  let off = 0;
  while (off < a.length && Object.is(a[off], b[off])) off++;
  assert.ok(off === a.length, `${why}: ${a[off]} for ${b[off]} at ${off} of ${a.length}`);
}

describe('when the view plays it', () => {
  let high: LandmarkTemplate;
  before(async () => {
    const scene = await modelOf(ARCH.slug);
    primeLandmarkTemplate(buildLandmarkTemplate(scene, ROW, 'sorrowgate'), 'sorrowgate');
    high = buildLandmarkTemplate(scene, ROW, 'sorrowgate', { high: true });
    primeLandmarkTemplate(high, 'sorrowgate', false, true);
    // And every prop the map can stand, for what comes up with the rock and what does not.
    for (const spec of ENVIRONMENT_PROPS) {
      const lit = templateLighting(spec, true);
      const model = await modelOf(spec.slug);
      const { footprintM, swayM, slug } = spec;
      primeEnvTemplate(
        slug,
        buildTemplate(model, footprintM, swayM, 'sorrowgate', lit),
        'sorrowgate',
        lit
      );
    }
  });
  after(() => {
    resetLandmarkModels();
    resetEnvironmentModels();
  });

  interface View {
    /** The ground as the changes have left it. */
    terrain: TerrainPayload;
    environment: EnvironmentLayer;
    terrainMesh: Mesh;
    terrainGrid: HeightGrid;
    groundYAt(xM: number, zM: number): number;
    drawnYAt(xM: number, zM: number): number;
  }
  interface VolumeAttributes {
    getAttribute(name: 'aCentre'): { data: { array: Float32Array; count: number } };
  }
  /** What a placed view draws its ground from, and the ground round it. */
  interface Placed {
    environment: EnvironmentLayer;
    rising: RisingRock | null;
    searchGround: DataTexture;
    pools: DataTexture;
    apronPools: { value: DataTexture };
    embers: Points;
    high: { volumes: { geometry: BufferGeometry & VolumeAttributes } };
    sources: { texture: DataTexture };
    groundYAt(xM: number, zM: number): number;
    terrainMesh: Mesh;
    litSurface: { albedo: DataTexture; relief: DataTexture };
    detailTexture: DataTexture;
    basaltTexture: DataTexture;
    edges: { positions: BufferAttribute }[];
    apron: {
      mesh: Mesh;
      lit: {
        surface: { albedo: DataTexture; relief: DataTexture };
        silt: { strengthTexture: DataTexture; basaltTexture: DataTexture };
      };
    };
  }
  type Probes = {
    __perspectiveQuality: (quality: 'low' | 'high') => string;
    __archStudy: (switches: { fallS: number | null }) => unknown;
    __perspectiveCamera: (
      xM: number,
      zM: number,
      distance: number,
      aim: { pitchDeg: number; yawDeg: number; focusDepthM: number | null }
    ) => unknown;
  };
  /** The prologue at one quality on its first ground, and what the tests read off it. */
  async function prologue(quality: 'low' | 'high', cameraFeel = false) {
    const world = await boot({ look: 'sorrowgate', cameraFeel });
    const probes = (globalThis as unknown as { window: Probes }).window;
    assert.equal(probes.__perspectiveQuality(quality), quality);
    const view = world.conn as unknown as View;
    const { terrain, fallen } = sorrowgate();
    const frames = (n: number) => {
      world.gl.finishLinking();
      world.frame(n);
    };
    return {
      ...world,
      view,
      terrain,
      fallen,
      frames,
      stand: () => {
        // The ground first: the arch stands from what a session's own ground says.
        world.conn.setTerrain(terrain);
        world.conn.setMap('sorrowgate');
        frames(2);
      },
      hold: (fallS: number | null) => probes.__archStudy({ fallS }),
      camera: probes.__perspectiveCamera,
      quality: (to: 'low' | 'high') => probes.__perspectiveQuality(to),
      /** The drawn ground's height at the vertex nearest a place. */
      drawnY: (xM: number, zM: number) => {
        const positions = view.terrainMesh.geometry.getAttribute('position');
        let best = 0;
        let near = Infinity;
        for (let v = 0; v < positions.count; v++) {
          const off = Math.hypot(positions.getX(v) - xM, positions.getZ(v) - zM);
          if (off < near) [near, best] = [off, positions.getY(v)];
        }
        return best;
      },
      /** The stones the last frame drew. */
      stones: () =>
        world.gl.frameDraws.flat().filter((object: Object3D) => object.name.includes(':stones:')),
    };
  }
  /** Under the arch's crown, in the middle of its row. */
  const UNDER = [2550, 2125] as const;

  it('draws the old ground under the falling stones, and answers by the new', async () => {
    const it = await prologue('high');
    // The stones whose programs are asked for as the world pass draws them: into its
    // target, and on its layer. three keys a program by the lights that layer sees, so
    // one asked for on another is one nothing draws, and links again as the arch falls.
    const linked = new Set<string>();
    const compile = it.gl.compile.bind(it.gl);
    it.gl.compile = (scene, camera) => {
      const materials = compile(scene, camera);
      const { layers, target } = it.gl.compileAsks.at(-1)!;
      if (target && layers === 1 << WORLD_LAYER) {
        scene.traverse(({ name }) => void (name.includes(':stones:') && linked.add(name)));
      }
      return materials;
    };
    it.gl.extensionNames.add('KHR_parallel_shader_compile');
    try {
      it.stand();
      const floor = it.drawnY(...UNDER);
      assert.equal(it.stones().length, 0, 'none is drawn while the arch stands');
      assert.equal(linked.size, 3, 'and each one’s program has linked');
      it.hold(0);
      it.conn.applyGround(it.fallen);
      it.frames(2);
      assert.equal(it.stones().length, 3, 'one draw a material');
      assert.ok(Math.abs(it.drawnY(...UNDER) - floor) < 1e-3, 'the floor it stood on');
      const rock = it.view.groundYAt(...UNDER);
      assert.ok(rock > floor + 200, 'what the client tells of the ground is the rock at once');

      it.hold(3);
      it.frames(2);
      const rising = it.drawnY(...UNDER);
      assert.ok(rising > floor + 20 && rising < rock - 20, `${floor} ${rising} ${rock}`);
      it.hold(SPEC.END_S);
      it.frames(2);
      assert.equal(it.stones().length, 0, 'the last is under the floor');
      it.hold(ROCK_WHOLE_S);
      it.frames(2);
      assert.ok(Math.abs(it.drawnY(...UNDER) - rock) < 1);
    } finally {
      it.teardown();
    }
  });

  it('cuts to the ruin on a reload or a reconnection, in a hidden page, under reduced motion, at Low, and on a switch of the quality', async () => {
    const cases = {
      reload: async () => {
        const it = await prologue('high');
        for (const { index, ceilingM } of it.fallen) it.terrain.ceiling[index] = ceilingM;
        it.stand();
        return it;
      },
      // The page keeps its view: the opening ground comes again, and its history in the same task.
      reconnection: async () => {
        const it = await prologue('high');
        it.stand();
        it.conn.applyGround(it.fallen);
        it.frames(2);
        assert.equal(it.stones().length, 3);
        sixSecondsOn(() => it.frames(2));
        it.conn.setTerrain(it.terrain);
        it.conn.applyGround(it.fallen);
        assert.equal(it.view.environment.fall, null);
        return it;
      },
      // The connection was lost before the change and is back after it: the arch last shown still stood.
      'a reconnection across it': async () => {
        const it = await prologue('high');
        it.stand();
        it.conn.setTerrain(it.terrain);
        it.conn.applyGround(it.fallen);
        assert.equal(it.view.environment.fall, null);
        assert.equal(it.view.environment.stats().dustPuffs, 0);
        return it;
      },
      'a reconnection across it, at Low': async () => {
        const it = await prologue('low');
        it.stand();
        it.conn.setTerrain(it.terrain);
        it.conn.applyGround(it.fallen);
        assert.equal(it.view.environment.stats().cloudMotes, 0);
        return it;
      },
      // No frame is drawn while the page is hidden: the first comes long after the change.
      'a hidden page': async () => {
        const it = await prologue('high');
        it.stand();
        it.conn.applyGround(it.fallen);
        sixSecondsOn(() => it.frames(1));
        assert.equal(it.view.environment.fall, null);
        assert.ok(
          Math.abs(it.view.environment.dust.seconds! - 6) < 0.1,
          'its dust as old as the change'
        );
        return it;
      },
      'reduced motion': async () => {
        const it = await prologue('high');
        it.stand();
        it.view.environment.setReducedMotion(true);
        it.hold(1);
        it.conn.applyGround(it.fallen);
        return it;
      },
      'reduced motion, halfway': async () => {
        const it = await prologue('high');
        it.stand();
        it.hold(1);
        it.conn.applyGround(it.fallen);
        it.frames(2);
        assert.equal(it.stones().length, 3);
        it.view.environment.setReducedMotion(true);
        return it;
      },
      Low: async () => {
        const it = await prologue('low');
        it.stand();
        it.hold(1);
        it.conn.applyGround(it.fallen);
        return it;
      },
      'a switch': async () => {
        const it = await prologue('high');
        it.stand();
        it.hold(1);
        it.conn.applyGround(it.fallen);
        it.frames(2);
        it.quality('low');
        it.frames(2);
        it.quality('high');
        return it;
      },
    };
    for (const [name, play] of Object.entries(cases)) {
      const it = await play();
      try {
        it.frames(2);
        assert.equal(it.stones().length, 0, name);
        assert.ok(Math.abs(it.drawnY(...UNDER) - it.view.groundYAt(...UNDER)) < 1, name);
      } finally {
        it.teardown();
      }
    }
  });

  /** The parts of the view and the chart that draw on the ground under the arch. */
  interface Drawn {
    camera: { position: Vector3 };
    units: { id: number; x: number; y: number; depth: number }[];
    unitHandles: Map<number, { drawnX: number; drawnY: number; drawnZ: number }>;
    syncEntities(): void;
    seabedDepthAt(xM: number, yM: number): number;
    projectPoint(xM: number, yM: number, depthM: number | null): { x: number; y: number };
  }

  it('leaves the camera and the foot of a mark on the ground it draws, and tells the new one', async () => {
    // The focus on the floor under the arch, and raised into the water there.
    for (const focusDepthM of [null, 1400]) {
      const it = await prologue('high');
      try {
        it.stand();
        const inside = it.conn as unknown as Drawn;
        it.camera(...UNDER, 1400, { pitchDeg: 45, yawDeg: 0, focusDepthM });
        it.frames(3);
        const read = () => ({
          eye: inside.camera.position.y,
          foot: inside.projectPoint(...UNDER, null).y,
        });
        const before = read();
        const told = inside.seabedDepthAt(...UNDER);
        it.hold(0);
        it.conn.applyGround(it.fallen);
        assert.ok(inside.seabedDepthAt(...UNDER) < told - 1000, 'the rock is told at once');
        it.frames(2);
        const first = read();
        // The camera's own slow sway is a metre or two of this.
        assert.ok(Math.abs(first.eye - before.eye) < 5, `the eye goes ${first.eye - before.eye} m`);
        assert.ok(
          Math.abs(first.foot - before.foot) < 5,
          `the mark, ${first.foot - before.foot} px`
        );
        it.hold(3);
        it.frames(2);
        const half = read();
        it.hold(ROCK_WHOLE_S);
        it.frames(2);
        const last = read();
        const goes = last.eye - before.eye;
        // With no easing a raised focus is held to the ground as it is moved, and not between.
        if (focusDepthM !== null) assert.ok(Math.abs(goes) < 5, `the raised focus goes ${goes} m`);
        else {
          assert.ok(goes > 100, `and the camera is over it: ${goes} m`);
          assert.ok(half.eye > first.eye + 10 && half.eye < last.eye - 10, 'by degrees');
        }
      } finally {
        it.teardown();
      }
    }
  });

  it('brings a hull it closes over out from under it before it comes up, at its own depth', async () => {
    interface Placing extends Drawn {
      drawScale: number;
      sceneGrew: boolean;
      trackHandles: Map<number, { drawnX: number; drawnZ: number }>;
      drawnInWater(
        xM: number,
        yM: number,
        depthM: number,
        out: { x: number; y: number }
      ): { x: number; y: number };
    }
    const it = await prologue('high');
    try {
      it.stand();
      const inside = it.conn as unknown as Placing;
      const unit = inside.units[0]!;
      // The flight's own depth, seated under the arch.
      const depth = 1450;
      Object.assign(unit, { x: UNDER[0], y: UNDER[1], depth });
      // And an enemy's hull there at Tier 4, that no snapshot moves in the fall.
      const [id, kind, faction] = [900, UnitKind.Corvette, Faction.Hadron];
      it.conn.setTracks([{ id, kind, faction, x: UNDER[0], y: UNDER[1], depth, heading: 0 }]);
      it.conn.setTracks = () => {};
      inside.syncEntities();
      it.frames(2);
      const at = () => {
        const { drawnX: x, drawnY: y, drawnZ: z } = inside.unitHandles.get(unit.id)!;
        const track = inside.trackHandles.get(id)!;
        assert.deepEqual([track.drawnX, track.drawnZ], [x, z], 'an enemy’s goes the same way');
        return { x, y, z };
      };
      const before = at();
      assert.deepEqual([before.x, before.z], UNDER, 'the premise: it is drawn where it is');
      // Nor does the change move one anywhere else, in open water or beside an old wall.
      const everywhere = () =>
        Array.from({ length: 50 * 40 * 2 }, (_, i) => {
          const [col, row] = [i % 50, Math.floor(i / 50) % 40];
          const [xM, yM, depthM] = [col * 100 + 37, row * 100 + 37, i < 2000 ? depth : 1100];
          const { x, y } = inside.drawnInWater(xM, yM, depthM, { x: 0, y: 0 });
          return { x, y, off: Math.hypot(x - xM, y - yM) };
        });
      const stood = everywhere();
      assert.ok(
        stood.filter(({ off }) => off > 0).length > 50,
        'the premise: some stand by a wall'
      );
      it.hold(0);
      it.conn.applyGround(it.fallen);
      it.frames(2);
      assert.deepEqual(at(), before, 'and is in the frame of the change');
      assert.deepEqual(everywhere(), stood);
      // What any wall may lift one it stands beside: the 5 m it may stand over the keel
      // (`BESIDE_WALL.OVER_M`), the clearance a hull has of the ground, and the ground's bumps.
      const mostM = 5 + 4 * inside.drawScale + 2;
      let last = before;
      for (let s = 0; s < ROCK_WHOLE_S + 0.05; s += 0.05) {
        it.hold(s);
        it.frames(1);
        const now = at();
        const goes = Math.hypot(now.x - last.x, now.z - last.z);
        assert.ok(goes < 12, `by degrees: ${goes} m in the 50 ms to ${s}`);
        if (s >= SPEC.ROCK.STARTS_S + 0.05) assert.equal(goes, 0, `it is there by then: ${s}`);
        const lifted = now.y - before.y;
        assert.ok(lifted >= 0 && lifted < mostM, `at its own depth: ${lifted} m over it at ${s}`);
        last = now;
      }
      // Everywhere in the row, but for the Service Lock's two columns, which stay open.
      const off = { x: 0, y: 0 };
      let caught = 0;
      for (let xM = 20; xM < 5000; xM += 40) {
        if (xM > 1700 && xM < 2300) continue;
        for (let yM = 2005; yM < 2250; yM += 15) {
          inside.drawnInWater(xM, yM, depth, off);
          const over = it.view.drawnYAt(off.x, off.y) - before.y;
          assert.ok(over < 10, `${xM}, ${yM}: ${over} m of rock over it at ${off.x}, ${off.y}`);
          caught++;
        }
      }
      assert.ok(caught > 1500, `${caught} places`);
      // What an enemy's model brings that lands in the fall is linked before a frame draws it.
      it.gl.extensionNames.add('KHR_parallel_shader_compile');
      const asks = it.gl.compileAsks.length;
      it.hold(2);
      it.frames(1);
      assert.equal(it.gl.compileAsks.length, asks, 'the premise: a frame links nothing itself');
      inside.sceneGrew = true;
      it.frames(1);
      assert.ok(it.gl.compileAsks.length > asks);
      // And nothing moves as the fall ends: that is where any wall has it drawn.
      sixSecondsOn(() => {
        it.hold(null);
        it.frames(2);
      });
      assert.deepEqual(at(), last);
    } finally {
      it.teardown();
    }
  });

  it('lays a hull’s shadow on the ground it draws, vertex for vertex', async () => {
    interface Shadows extends Drawn {
      groundShadows: { uniforms: { tGroundY: { value: DataTexture } }; tiled: number };
      laidShadows: { x: number; z: number; topY: number }[];
    }
    const it = await prologue('high');
    try {
      it.stand();
      const inside = it.conn as unknown as Shadows;
      const unit = inside.units[0]!;
      Object.assign(unit, { x: UNDER[0], y: UNDER[1], depth: 1700 });
      // A sprite here has no size, and what has none throws no shadow.
      Object.assign(inside.unitHandles.get(unit.id)!, { widthM: 100, heightM: 30 });
      inside.syncEntities();
      it.frames(2);
      const { terrainMesh, terrainGrid } = it.view;
      const texture = () => inside.groundShadows.uniforms.tGroundY.value;
      const lies = (when: string) => {
        const [y, drawn] = [
          texture().image.data as Float32Array,
          heightsBefore(terrainMesh.geometry),
        ];
        identical(y, drawn.y, when);
        assert.ok(inside.groundShadows.tiled > 0, when);
        const { stepM, vertsX } = terrainGrid;
        const under = (xM: number, zM: number) =>
          y[Math.round(zM / stepM) * vertsX + Math.round(xM / stepM)]!;
        // One whose ground is over the hull's top is not drawn (`OVERHEAD_M`).
        const { drawnX, drawnZ } = inside.unitHandles.get(unit.id)!;
        const laid = inside.laidShadows.find(({ x, z }) => x === drawnX && z === drawnZ)!;
        const ground = under(drawnX, drawnZ);
        assert.ok(laid.topY > ground, `${when}: the ground at ${ground} over ${laid.topY}`);
        return under(...UNDER);
      };
      const before = lies('standing');
      it.hold(0);
      it.conn.applyGround(it.fallen);
      it.frames(2);
      assert.equal(lies('the frame of the change'), before);
      const { version } = texture();
      it.hold(3);
      it.frames(2);
      const half = lies('halfway');
      assert.ok(half > before + 20, 'it goes up with the rock');
      assert.ok(texture().version > version, 'and the card is handed it');
      it.hold(ROCK_WHOLE_S);
      it.frames(2);
      assert.ok(lies('the rock whole') > half + 20);
      sixSecondsOn(() => {
        it.hold(null);
        it.frames(2);
      });
      assert.equal(texture().image.data, terrainGrid.y, 'and then on the ground’s own again');
      lies('settled');
    } finally {
      it.teardown();
    }
  });

  it('ends a contact’s column, a shot, a lost hull’s sinking, a beam and the scope’s box on it too', async () => {
    interface Placing extends Omit<Drawn, 'unitHandles'> {
      unitHandles: Map<number, { model: unknown; mesh: Object3D }>;
      ordnance: { x: number; y: number; depth: number }[];
      ordnanceLayer: { sync(items: unknown[], at: (item: unknown) => { groundY: number }): void };
      wrecks: {
        tick(
          ms: number,
          scale: number,
          floorAt: (x: number, z: number) => number,
          still: boolean
        ): void;
      };
      aimSearchlights(): void;
      searchReading: { lights: { y: number; dy: number }[] };
      groundQuad(): { x: number; y: number }[];
    }
    const it = await prologue('high');
    try {
      it.stand();
      const inside = it.conn as unknown as Placing;
      const chart = it.chart as unknown as {
        contactColumn(at: { x: number; y: number }): { y: number }[];
      };
      const [x, y] = UNDER;
      const unit = inside.units[0]!;
      const floorY = it.view.drawnYAt(x, y);
      it.camera(x, y, 1400, { pitchDeg: 45, yawDeg: 0, focusDepthM: null });
      // What a shot over the row hangs above, one the rock does not come up to.
      let shot = 0;
      const { sync } = inside.ordnanceLayer;
      inside.ordnanceLayer.sync = function (...args) {
        shot = args[1]({ ...inside.ordnance[0]!, id: -1, x, y, depth: 150 }).groundY;
        sync.apply(this, args);
      };
      // The lowest a lost hull there may sink to (hullWreck.ts).
      let sinks = 0;
      const { tick } = inside.wrecks;
      inside.wrecks.tick = function (...args) {
        sinks = args[2](x, y);
        tick.apply(this, args);
      };
      /** The beam of a hull low there, had its model landed: its lamp keeps clear of the ground, and looks at it. */
      const beam = () => {
        const handle = inside.unitHandles.get(unit.id)!;
        const { model } = handle;
        const root = new Object3D();
        root.position.set(x, floorY, y);
        root.updateMatrixWorld();
        const lamps = { bow: new Vector3() };
        Object.assign(handle, { model: { template: { hullLamps: lamps }, root, heightM: 0 } });
        handle.mesh.visible = false;
        inside.aimSearchlights();
        handle.mesh.visible = true;
        Object.assign(handle, { model });
        return inside.searchReading.lights[0]!;
      };
      const read = () => {
        it.frames(2);
        const [{ y: lamp, dy }, quad] = [beam(), inside.groundQuad()];
        return {
          shot,
          sinks,
          lamp,
          looks: dy * 100,
          column: chart.contactColumn({ x, y }).at(-1)!.y,
          box: quad[0]!.y,
          far: quad[2]!.y,
        };
      };
      const before = read();
      it.hold(0);
      it.conn.applyGround(it.fallen);
      const first = read();
      it.hold(3);
      const half = read();
      for (const part of Object.keys(before) as (keyof typeof before)[]) {
        // The camera's own slow sway is a few pixels, and a few metres of the box, of this.
        const goes = first[part] - before[part];
        assert.ok(Math.abs(goes) < 12, `${part} goes ${goes} in the frame of the change`);
        if (part !== 'looks') assert.notEqual(half[part], first[part], `${part} with the rock`);
      }
      assert.ok(half.shot > first.shot + 20 && half.lamp > first.lamp + 20);
    } finally {
      it.teardown();
    }
  });

  it('stands what is on the rock on it as it is drawn, between its corners too', async () => {
    const it = await prologue('high');
    try {
      it.stand();
      it.hold(0);
      it.conn.applyGround(it.fallen);
      const { terrainMesh, terrainGrid } = it.view;
      const down = new Vector3(0, -1, 0);
      for (const s of [0, 2, 2.5, 3, 3.5, 4, ROCK_WHOLE_S]) {
        it.hold(s);
        it.frames(2);
        let [worst, where] = [0, ''];
        for (let xM = 2300; xM <= 2800; xM += 12.5) {
          for (let zM = 2070; zM <= 2180; zM += 10) {
            const ray = new Ray(new Vector3(xM, 1000, zM), down);
            const mesh = intersectGroundGrid(ray, terrainMesh, terrainGrid)!.point.y;
            const off = Math.abs(it.view.drawnYAt(xM, zM) - mesh);
            if (off > worst) [worst, where] = [off, `${xM}, ${zM}`];
          }
        }
        assert.ok(worst < 2, `${worst} m off the rock at ${where}, ${s} s after the change`);
      }
    } finally {
      it.teardown();
    }
  });

  it('eases, glides and follows on the ground it draws, as a match’s camera does', async () => {
    interface Feel extends Drawn {
      target: Vector3;
      focusDepthM: number | null;
      motion: { reset(): void; record(units: unknown[], nowMs: number): void };
    }
    // Three of the page's frames in one, 50 ms: the rock lifts nothing over 9 m in that.
    const page = performance.now;
    const clock = mock.method(performance, 'now', () => page.call(performance) * 3);
    const it = await prologue('high', true);
    try {
      it.stand();
      const inside = it.conn as unknown as Feel;
      const unit = inside.units[0]!;
      Object.assign(unit, { x: UNDER[0], y: UNDER[1], depth: 1560, vx: 0, vy: 0 });
      inside.motion.reset();
      inside.motion.record(inside.units, performance.now());
      inside.syncEntities();
      /** The most the eye rises or sinks in one of the next frames, and how far it goes. */
      const goes = (frames: number, act = () => {}) => {
        const from = inside.camera.position.y;
        let [last, most] = [from, 0];
        act();
        for (let n = 0; n < frames; n++) {
          it.frames(1);
          const { y } = inside.camera.position;
          most = Math.max(most, Math.abs(y - last));
          last = y;
        }
        return { most, by: last - from };
      };
      const over = (depthM: number | null, yawDeg = 0) => {
        it.camera(...UNDER, 1400, { pitchDeg: 55, yawDeg, focusDepthM: depthM });
        goes(4);
      };

      // Following a hull in the span, from before the change until the rock is whole.
      over(null);
      goes(20, () => it.conn.follow([unit.id]));
      const lifted = goes(20 * ARCH_FALL_SECONDS + 4, () => it.conn.applyGround(it.fallen));
      assert.ok(lifted.most < 15, `it leaps ${lifted.most} m in a frame`);
      const { drawnX, drawnZ } = inside.unitHandles.get(unit.id)!;
      const off = Math.hypot(inside.target.x - drawnX, inside.target.z - drawnZ);
      assert.ok(
        drawnZ > UNDER[1] + 100 && off < 5,
        `and ends at the hull, beside the rock: ${off} m`
      );

      // The fall once more, held halfway: every hand on the camera starts from the drawn ground.
      it.conn.setTerrain(sorrowgate().terrain);
      it.frames(2);
      it.hold(2.5);
      it.conn.applyGround(it.fallen);
      it.frames(2);
      // And a hull as deep as the rock has come by then, which is drawn beside it.
      unit.depth = it.view.drawnYAt(...UNDER) / depthToWorldY(1);
      inside.motion.reset();
      inside.motion.record(inside.units, performance.now());
      const hands: [string, () => void][] = [
        ['a notch', () => it.conn.stepFocusBy(50)],
        ['a drag', () => it.conn.raiseFocusBy(50)],
        ['Home', () => it.conn.home()],
        ['a press on the scope', () => it.conn.glideTo(UNDER[0] - 150, UNDER[1])],
        ['F on a hull', () => it.conn.follow([unit.id])],
      ];
      for (const [hand, act] of hands) {
        over(null, 40);
        const { most, by } = goes(16, act);
        assert.ok(most < 15, `${hand} leaps ${most} m in a frame`);
        assert.ok(Math.abs(by) < 60, `${hand} ends ${by} m away`);
      }
      // Home from a raised focus lands it on the drawn ground, by degrees.
      over(900);
      const lands = goes(16, () => it.conn.home());
      assert.equal(inside.focusDepthM, null);
      assert.ok(lands.most < 15 && lands.by < 0, `it sinks ${lands.by} m, ${lands.most} at most`);

      // And a raised focus stays at its depth until the rock has come up to it.
      it.hold(0);
      it.frames(2);
      over(1400);
      assert.equal(inside.focusDepthM, 1400);
      it.hold(ROCK_WHOLE_S);
      it.frames(2);
      assert.ok(inside.focusDepthM! < 300, `${inside.focusDepthM} m`);
    } finally {
      it.teardown();
      clock.mock.restore();
    }
  });

  it('holds a low eye, a raised focus and a building over the row to it too', async () => {
    interface Drawn {
      camera: { position: Vector3 };
      pitch: number;
      focusDepthM: number | null;
      structures: { id: number; x: number; y: number; depth: number }[];
      structureHandles: Map<number, { drawnY: number }>;
      syncEntities(): void;
      clampTarget(): void;
    }
    const it = await prologue('high');
    try {
      it.stand();
      const inside = it.conn as unknown as Drawn;
      const yard = inside.structures[0]!;
      Object.assign(yard, { x: UNDER[0], y: UNDER[1], depth: 1600 });
      inside.syncEntities();
      // From the row, looking south: the eye is low over the row itself, and nearly level.
      it.camera(2550, 2350, 300, { pitchDeg: 5, yawDeg: 180, focusDepthM: null });
      it.frames(3);
      const read = () => ({
        eye: inside.camera.position.y,
        tilt: inside.pitch,
        yard: inside.structureHandles.get(yard.id)!.drawnY,
      });
      const before = read();
      assert.ok(inside.camera.position.z < 2150, 'the premise: it is over the row');
      it.hold(0);
      it.conn.applyGround(it.fallen);
      assert.ok(Math.abs(read().yard - before.yard) < 0.01, 'the building, before any snapshot');
      inside.syncEntities();
      assert.ok(Math.abs(read().yard - before.yard) < 0.01, 'and after one');
      it.frames(2);
      const first = read();
      assert.ok(Math.abs(first.eye - before.eye) < 2, `the eye goes ${first.eye - before.eye} m`);
      assert.ok(Math.abs(first.tilt - before.tilt) < 1e-6);
      it.hold(ROCK_WHOLE_S);
      it.frames(2);
      const top = it.view.groundYAt(inside.camera.position.x, inside.camera.position.z);
      assert.ok(read().eye > top, 'and the rock lifts it');
      // A focus raised into the water under the arch, and panned: the drawn floor holds it, not the rock to come.
      it.hold(0);
      it.frames(2);
      it.camera(...UNDER, 1400, { pitchDeg: 45, yawDeg: 0, focusDepthM: 1400 });
      it.frames(2);
      inside.clampTarget();
      assert.equal(inside.focusDepthM, 1400);
      it.hold(ROCK_WHOLE_S);
      it.frames(2);
      inside.clampTarget();
      assert.ok(inside.focusDepthM! < 300, 'which it is held by once it has come');
      sixSecondsOn(() => {
        it.hold(null);
        it.frames(2);
      });
      assert.ok(read().yard > before.yard + 100, 'and the building stands on it, with no snapshot');
    } finally {
      it.teardown();
    }
  });

  it('dresses the ground again in the materials it had, so that no program links in the fall', async () => {
    interface Dressed extends Drawn {
      roofs: { material: Material }[];
      embers: Points;
      openRoofs(): void;
    }
    const it = await prologue('high');
    try {
      it.stand();
      const inside = it.conn as unknown as Dressed;
      const { casters } = it.view.environment;
      // A hull in the service lock, whose roof turns to glass over it.
      const lock = PROLOGUE_SORROWGATE.regions.find(({ id }) => id === 'service-lock')!;
      const at = { x: lock.x + lock.widthM / 2, y: lock.y + lock.heightM / 2, depth: 1450 };
      Object.assign(inside.units[0]!, at);
      inside.openRoofs();
      const worn = () => [
        ...inside.roofs.map(({ material }) => material),
        inside.embers.material as Material,
      ];
      /** What a beam is stopped by: one material, since no prop sways here. */
      const casting = () =>
        new Set(casters.group.children.map((part) => (part as InstancedMesh).material as Material));
      const [before, cast] = [worn(), casting()];
      const standing = inside.embers;
      assert.ok(before.length > 1, 'the premise: the lock has its roof');
      assert.equal(cast.size, 1);
      const glass = before[0]!.opacity;
      assert.ok(glass < 1, 'the premise: it is glass');
      const gone = new Set<Material>();
      for (const material of [...before, ...cast]) {
        material.addEventListener('dispose', () => void gone.add(material));
      }
      const same = (when: string) => {
        const now = worn();
        assert.equal(now.length, before.length, when);
        assert.ok(
          now.every((material, i) => material === before[i]),
          when
        );
        assert.equal(now[0]!.opacity, glass, `${when}: the roof stays glass over the hull`);
        const casts = casting();
        assert.ok(
          [...cast].every((material) => casts.has(material)),
          `${when}: what stops a beam`
        );
        assert.equal(gone.size, 0, `${when}: none is let go`);
      };
      it.hold(0);
      it.conn.applyGround(it.fallen);
      it.frames(2);
      assert.notEqual(inside.embers, standing, 'the premise: it is dressed again');
      same('the frame of the change');
      sixSecondsOn(() => {
        it.hold(null);
        it.frames(2);
      });
      same('the rock whole');
      // Another ground, or another quality's, wears its own, and nothing stops a beam at Low.
      it.quality('low');
      it.frames(2);
      assert.equal(gone.size, before.length + cast.size);
      assert.ok(worn().every((material) => !before.includes(material)));
      assert.equal(casting().size, 0);
    } finally {
      it.teardown();
    }
  });

  it('stops no beam while it falls, and does again once it lies there', async () => {
    const it = await prologue('high');
    try {
      it.stand();
      const { environment } = it.view;
      const solid = (state: string) =>
        environment.group.children
          .filter((child): child is InstancedMesh =>
            child.name.startsWith(`${ARCH.slug}:${state}:`)
          )
          .map(({ name }) => name);
      const casters = () => {
        const { batches } = environment.casters as unknown as {
          batches: { parts: InstancedMesh[] }[];
        };
        const of = (parts: LandmarkTemplate['states']['intact']['parts']) =>
          batches.filter(({ parts: cast }) =>
            cast.some(({ geometry }) => parts.some((part) => part.geometry === geometry))
          ).length;
        return [of(high.states.intact.parts), of(high.states.ruined.parts)];
      };
      assert.deepEqual([solid('intact').length > 0, casters()], [true, [1, 0]]);
      it.hold(0);
      it.conn.applyGround(it.fallen);
      it.frames(2);
      assert.deepEqual([solid('ruined').length > 0, casters()], [true, [0, 0]]);
      environment.rebuild(it.view.terrain, (x, z) => it.view.groundYAt(x, z));
      assert.deepEqual([solid('ruined').length > 0, casters()], [true, [0, 0]], 'nor stood again');
      sixSecondsOn(() => {
        it.hold(null);
        it.frames(2);
      });
      assert.deepEqual(casters(), [0, 1]);
    } finally {
      it.teardown();
    }
  });

  it('keeps the ruin and what stands on the rock down until the rock is up', async () => {
    const it = await prologue('high');
    try {
      it.stand();
      it.hold(0);
      it.conn.applyGround(it.fallen);
      it.frames(2);
      const { group } = it.view.environment;
      const drawn = (name: string) =>
        group.children.filter((child): child is InstancedMesh => child.name.includes(name));
      const ruin = drawn(':ruined:');
      assert.equal(ruin.length, 3, 'the premise: the ruin stands, a draw a material');
      const debris = () => {
        const shader = { ...ShaderLib.standard, uniforms: {} as Record<string, { value: number }> };
        (ruin[0]!.material as Material).onBeforeCompile(shader as never, null as never);
        return shader.uniforms.uFallT!.value;
      };
      // Every prop, on the new rock and off it: where each instance is drawn.
      const props = group.children.flatMap((child) =>
        !(child instanceof InstancedMesh) || child.name.includes(ARCH.slug)
          ? []
          : Array.from({ length: child.count }, (_, k) => () => {
              const place = new Matrix4();
              child.getMatrixAt(k, place);
              const [x, y, z] = place.elements.slice(12) as [number, number, number];
              return { x, y, z };
            })
      );
      it.hold(ROCK_WHOLE_S);
      it.frames(2);
      // What stands on the rock once that is up, a crag to a cell or two, and all the rest.
      const onRock = ({ y, z }: { y: number; z: number }) => z >= 2000 && z < 2250 && y > -100;
      const risers = props.filter((prop) => onRock(prop()));
      const others = props.filter((prop) => !onRock(prop()));
      assert.ok(risers.length > 20 && others.length > 300, `${risers.length} and ${others.length}`);
      const at = (s: number) => {
        it.hold(s);
        it.frames(2);
        return {
          risers: risers.map((prop) => prop()),
          others: others.map((prop) => prop()),
          heap: ruin.map(({ position }) => position.y),
          debris: debris(),
        };
      };
      const end = at(ROCK_WHOLE_S);
      assert.deepEqual(end.heap, [0, 0, 0]);
      assert.equal(end.debris, 1);
      const start = at(0);
      assert.deepEqual(start.heap, [
        -SPEC.RUBBLE.UNDER_M,
        -SPEC.RUBBLE.UNDER_M,
        -SPEC.RUBBLE.UNDER_M,
      ]);
      assert.ok(start.debris < 0, 'none of its last pieces hangs in the water yet');
      assert.deepEqual(start.others, end.others, 'on another cell nothing moves');
      start.risers.forEach(({ x, y, z }, i) => {
        const floor = it.drawnY(x, z);
        assert.ok(y < floor - 60, `one stands in the open at ${x}, ${z}: ${y} on ${floor}`);
        assert.ok(end.risers[i]!.y > floor + 100, 'and on the rock at the end');
      });
      const half = at(3);
      assert.ok(half.heap[0]! < -1 && half.heap[0]! > -SPEC.RUBBLE.UNDER_M + 1);
      assert.ok(half.debris > 0.5 && half.debris < 1);
      risers.forEach((_, i) => {
        const [from, y, to] = [start, half, end].map((when) => when.risers[i]!.y);
        assert.ok(y! > from! && y! < to!);
      });
      assert.deepEqual(at(0), start, 'and a clock turned back puts them back');
    } finally {
      it.teardown();
    }
  });

  it('draws the stones in the veil the arch stood in', async () => {
    const it = await prologue('high');
    try {
      it.stand();
      const { environment } = it.view;
      environment.setShade((_x, _y, out) => void out.setRGB(0.4, 0.5, 0.6));
      const shade = (of: string) =>
        environment.group.children
          .filter((child): child is InstancedMesh => child.name.includes(of))
          .map(({ instanceColor }) => [...instanceColor!.array].map((c) => +c.toFixed(3)));
      assert.deepEqual(shade(':stones:'), [
        [0.4, 0.5, 0.6],
        [0.4, 0.5, 0.6],
        [0.4, 0.5, 0.6],
      ]);
      assert.deepEqual(shade(':intact:')[0], shade(':stones:')[0]);
    } finally {
      it.teardown();
    }
  });

  /** The prologue as the campaign stands it: at High, in its place on the map, with ground all round it. */
  function placed(moves: boolean) {
    const home = WORLD_REGIONS.find(({ id }) => id === 'sorrowgate')!;
    const view = new PerspectiveView('sorrowgate', home);
    const gl = new HeadlessWebGLRenderer();
    const host = createHost(1280, 720) as unknown as HTMLElement;
    assert.ok(view.mount(host, () => gl.asRenderer(), gl.environment));
    view.setGraphicsQuality('high');
    view.setActive(true);
    pumpAnimationFrames();
    const { terrain, fallen } = sorrowgate();
    view.setTerrain({ ...terrain, region: home.id });
    view.setMap('sorrowgate');
    pumpAnimationFrames(2);
    const inside = view as unknown as Placed;
    if (!moves) inside.environment.setReducedMotion(true);
    const probes = (globalThis as unknown as { window: Probes }).window;
    return {
      terrain,
      fallen,
      rising: () => inside.rising,
      /** How many heights of the ground are read from here on. */
      countHeights: () => {
        const read = inside.groundYAt.bind(view);
        let count = 0;
        inside.groundYAt = (xM, zM) => {
          count++;
          return read(xM, zM);
        };
        return () => count;
      },
      change: (cells: typeof fallen) => view.applyGround(cells),
      at: (fallS: number | null) => {
        probes.__archStudy({ fallS });
        pumpAnimationFrames(2);
      },
      ground: () => groundOf(inside),
      dressing: () => dressingOf(inside),
      clear: () => view.clearTerrain(),
      destroy: () => view.destroy(),
    };
  }

  /** Everything the change writes that a frame draws the ground from. */
  function groundOf(view: Placed) {
    const { terrainMesh, apron, litSurface, detailTexture, basaltTexture, edges } = view;
    const pixels = ({ image }: DataTexture) => (image.data as Uint8Array).slice();
    const { surface, silt } = apron.lit;
    return {
      floor: heightsBefore(terrainMesh.geometry).y,
      ring: heightsBefore(apron.mesh.geometry).y,
      rim: Float32Array.from(edges.flatMap(({ positions }) => [...positions.array])),
      paint: [litSurface.albedo, litSurface.relief, detailTexture, basaltTexture].map(pixels),
      ringPaint: [surface.albedo, surface.relief, silt.strengthTexture, silt.basaltTexture].map(
        pixels
      ),
    };
  }

  type Ground = ReturnType<typeof groundOf>;
  /** The same ground to the bit, but for the rim, which is hung on it and may round by a hair. */
  const same = ({ rim, ...drawn }: Ground, wanted: Ground, why: string) => {
    for (const part of Object.keys(drawn) as (keyof typeof drawn)[]) {
      const [now, then] = [drawn[part], wanted[part]].map((data) => [data].flat());
      now!.forEach((data, k) => identical(data, then![k]!, `${why}: ${part} ${k}`));
    }
    assert.ok(
      rim.every((m, i) => Math.abs(m - wanted.rim[i]!) < 1e-4),
      `the rim: ${why}`
    );
  };

  /** What stands and shines on that ground, and its heights as a beam and a hull read them. */
  function dressingOf(view: Placed) {
    const { environment, embers, high, pools, apronPools, searchGround, sources } = view;
    const place = new Matrix4();
    const glows = high.volumes.geometry.getAttribute('aCentre').data;
    return {
      props: environment.group.children.flatMap((child) =>
        !(child instanceof InstancedMesh) || child.name.includes(':stones:')
          ? []
          : Array.from({ length: child.count }, (_, k) => {
              child.getMatrixAt(k, place);
              return [...place.elements];
            })
      ),
      embers: [...embers.geometry.getAttribute('position').array],
      smoke: environment.ventSites.map(({ x, y, z }) => [x, y, z]),
      /** A light in the water: where, how far, and its colour. */
      glows: Array.from({ length: glows.count }, (_, k) =>
        [...glows.array.slice(k * 8, k * 8 + 7)].map(Number)
      ),
      pools: (pools.image.data as Uint16Array).slice(),
      past: (apronPools.value.image.data as Uint16Array).slice(),
      heights: (searchGround.image.data as Uint16Array).slice(),
      /** The lights as a hull beside them takes them. */
      sources: (sources.texture.image.data as Float32Array).slice(),
    };
  }

  it('takes the map’s edge and the ground round it with it, and ends where a cut ends', () => {
    const cuts = placed(false);
    const [was, cut] = [cuts.ground(), (cuts.change(cuts.fallen), cuts.ground())];
    cuts.destroy();
    const falls = placed(true);
    try {
      const before = falls.ground();
      assert.deepEqual(before, was, 'the premise: two views of one ground');
      for (const part of ['floor', 'ring', 'rim'] as const) {
        assert.notDeepEqual(cut[part], before[part], `the premise: the change moves the ${part}`);
      }
      falls.at(0);
      falls.change(falls.fallen);
      falls.at(0);
      same(falls.ground(), before, 'the old ground, all of it, in the first frame');
      falls.at(3);
      for (const part of ['floor', 'ring', 'rim'] as const) {
        const now = falls.ground()[part];
        const moving = now.filter((y, v) => y > before[part][v]! + 1 && y < cut[part][v]! - 1);
        assert.ok(moving.length > 0, `the ${part} is on its way`);
      }
      identical(falls.rising()!.drawnY, falls.ground().floor, 'a shadow’s ground is the map’s own');
      falls.at(ROCK_WHOLE_S);
      same(falls.ground(), cut, 'the ground a cut gives');
    } finally {
      falls.destroy();
    }
  });

  it('bakes no paint in the frame of the change, a little in each after it, and all before the rock starts', () => {
    const falls = placed(true);
    try {
      const reads = falls.countHeights();
      falls.at(0);
      falls.change(falls.fallen);
      const calls = falls.rising()!.waiting;
      // The arch's row and the ring round it: a column of cells a call, and as many pixels of the ground beyond.
      assert.ok(calls > 20, `${calls} calls wait`);
      // The heights the searchlights' shadow and the light pools read, of the cells the change moves alone.
      const cells = falls.terrain.cols * 3;
      assert.ok(reads() < 1.2 * cells * 16 ** 2, `${reads()} heights read for ${cells} cells`);
      const starts = SPEC.ROCK.STARTS_S - SPEC.ROCK.PAINT_AHEAD_S;
      let last = calls;
      for (let frame = 1; frame <= 60 * starts; frame++) {
        falls.at(frame / 60);
        const { waiting } = falls.rising()!;
        assert.ok(last - waiting <= 1, `frame ${frame} makes ${last - waiting} calls`);
        last = waiting;
      }
      assert.equal(last, 0, 'and the paint is ready when the rock is');
    } finally {
      falls.destroy();
    }
  });

  it('keeps what stood and shone on the old floor till the rock is over it, and ends where a cut ends', () => {
    const cuts = placed(false);
    cuts.change(cuts.fallen);
    pumpAnimationFrames(2);
    const cut = cuts.dressing();
    cuts.destroy();
    const falls = placed(true);
    try {
      const before = falls.dressing();
      const changed = new Set(falls.fallen.map(({ index }) => index));
      for (const { index, ceilingM } of falls.fallen) {
        if (falls.terrain.ceiling[index] === ceilingM) changed.delete(index);
      }
      assert.equal(changed.size, 18, 'the premise: the lock is as it was');
      const on = (x: number, z: number) =>
        changed.has(Math.floor(z / 250) * 20 + Math.floor(x / 250));
      const stoodOn = before.props.filter(([, , , , , , , , , , , , x, , z]) => on(x!, z!));
      const shoneOn = before.glows.filter(
        ([x, , z, , r, g]) => on(x!, z!) && !(r! > g! && g! > 0.3 * r!)
      );
      const sparks = Array.from({ length: before.embers.length / 3 }, (_, k) =>
        before.embers.slice(k * 3, k * 3 + 3)
      ).filter(([x, , z]) => on(x!, z!));
      assert.ok(stoodOn.length > 9 && shoneOn.length > 6 && sparks.length > 2, 'the premise');
      const held = (all: number[][], one: number[]) =>
        all.some((other) => other.every((m, i) => Object.is(m, one[i])));

      falls.at(0);
      falls.change(falls.fallen);
      falls.at(0);
      const first = falls.dressing();
      for (const prop of stoodOn)
        assert.ok(held(first.props, prop), `${prop.slice(12, 15)} stands`);
      for (const spark of sparks) {
        assert.ok(first.embers.some((_, i) => spark.every((m, k) => first.embers[i + k] === m)));
      }
      const smoked = before.smoke.filter(([x, , z]) => on(x!, z!));
      assert.equal(smoked.length, 1);
      assert.ok(held(first.smoke, smoked[0]!), 'a chimney smokes on');
      identical(first.heights, before.heights, 'the heights a beam is cut by');
      identical(first.past, before.past, 'the light past the map’s edge');
      // The pools too, but where the arch's lamps shone, which go out at once.
      const wide = falls.terrain.cols * 16 * 4;
      for (let i = 0; i < first.pools.length; i++) {
        const xM = (((i % wide) >> 2) / 16) * 250;
        if (Math.abs(xM - 2550) < 500) continue;
        assert.equal(first.pools[i], before.pools[i], `the pools at ${xM}`);
      }
      const glowAt = ({ glows }: typeof first, [x, y, z]: number[]) =>
        glows.find((glow) => glow[0] === x && glow[1] === y && glow[2] === z)!;
      /** The green a hull takes from the light at a place, off the first cell's list it is on; null for none. */
      const greenAt = ({ sources }: typeof first, [x, y, z]: number[]) => {
        for (let i = 0; i < sources.length; i += 4) {
          if (sources[i] === x && sources[i + 1] === y && sources[i + 2] === z)
            return sources[i + 5]!;
        }
        return null;
      };
      for (const glow of shoneOn) {
        assert.deepEqual(glowAt(first, glow), glow, 'a light in the water');
        assert.ok(greenAt(before, glow)! > 0, 'the premise');
        assert.equal(greenAt(first, glow), greenAt(before, glow), 'and on a hull beside it');
      }

      falls.at(3);
      const half = falls.dressing();
      for (const glow of shoneOn) {
        const share = (glowAt(half, glow)[5]! + 1e-9) / (glow[5]! + 1e-9);
        assert.ok(share > 0 && share < 1, `goes out as the rock comes: ${share}`);
      }

      // The rock is up: nothing is left to see of it, though its props stand yet.
      falls.at(ROCK_WHOLE_S);
      const up = falls.dressing();
      for (const glow of shoneOn) {
        assert.deepEqual(glowAt(up, glow).slice(4), [0, 0, 0]);
        assert.equal(greenAt(up, glow), 0);
      }
      // The pools' light alone: the ground's heights beside it follow with the dressing.
      const lit = (pools: Uint16Array) => pools.filter((_, i) => i % 4 !== 3);
      for (const part of ['pools', 'past'] as const) identical(lit(up[part]), lit(cut[part]), part);
      identical(up.heights, cut.heights, 'the heights a beam is cut by');
      const { floor } = falls.ground();
      /** The drawn ground at a place, between its vertices, four to a cell each way. */
      const drawnAt = (x: number, z: number) => {
        const [u, w] = [x / 62.5, z / 62.5];
        const [col, row] = [Math.floor(u), Math.floor(w)];
        const y = (dx: number, dz: number) =>
          floor[(row + dz) * (falls.terrain.cols * 4 + 1) + col + dx]!;
        const [north, south] = [0, 1].map((dz) => y(0, dz) + (y(1, dz) - y(0, dz)) * (u - col));
        return north! + (south! - north!) * (w - row);
      };
      for (const [, , , , , , , , , , , , x, y, z] of stoodOn) {
        const over = drawnAt(x!, z!) - y!;
        assert.ok(over > 100, `${over} m of rock over the foot of the one at ${x}, ${z}`);
      }

      // And with the fall over, the dressing is the one a cut lays.
      sixSecondsOn(() => falls.at(null));
      assert.equal(falls.rising(), null);
      const last = falls.dressing();
      for (const part of ['props', 'embers', 'smoke', 'glows'] as const) {
        identical(last[part].flat(), cut[part].flat(), part);
      }
      for (const part of ['pools', 'past', 'heights', 'sources'] as const) {
        identical(last[part], cut[part], part);
      }
    } finally {
      falls.destroy();
    }
  });

  it('lets a fall go with the session’s ground', () => {
    const falls = placed(true);
    try {
      falls.at(2);
      falls.change(falls.fallen);
      falls.at(2);
      assert.ok(falls.rising() !== null, 'the premise');
      falls.clear();
      assert.equal(falls.rising(), null);
      pumpAnimationFrames(2);
    } finally {
      falls.destroy();
    }
  });

  it('takes a second change into the fall under way', () => {
    const cuts = placed(false);
    const [first, second] = [cuts.fallen.slice(5), cuts.fallen.slice(0, 5)];
    cuts.change(first);
    const firstAlone = cuts.ground().floor;
    cuts.change(second);
    const cut = cuts.ground();
    cuts.destroy();
    const falls = placed(true);
    try {
      falls.at(2.5);
      falls.change(first);
      falls.at(2.5);
      const halfway = falls.ground().floor;
      falls.change(second);
      falls.at(2.5);
      const both = falls.ground().floor;
      const ofFirst = both.filter((_, v) => firstAlone[v] === cut.floor[v]);
      assert.deepEqual(
        ofFirst,
        halfway.filter((_, v) => firstAlone[v] === cut.floor[v]),
        'what was going up goes on from where it was'
      );
      assert.notDeepEqual(both, halfway, 'and the rest joins it');
      falls.at(ROCK_WHOLE_S);
      same(falls.ground(), cut, 'the ground a cut gives');
    } finally {
      falls.destroy();
    }
  });
});
