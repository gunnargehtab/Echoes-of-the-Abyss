/**
 * Ribs on a worn wall (docs/art-direction.md, "Ribs on a worn wall"; #2424):
 * where the bake says a wall is, and what the carving may do to its light. How
 * it looks is the frames in docs/screenshots/issue-2424.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { MeshBasicMaterial, ShaderLib } from 'three';
import { Biome } from '@echoes/shared';
import { MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import {
  installLitGround,
  LIT_GROUND_GLSL,
  LIT_GROUND_RIBBED_GLSL,
  litGroundSurface,
} from '../src/game/litGround.ts';
import { rockTopDepthM } from '../src/game/perspectiveTerrain.ts';
import { CONN_FOV_DEG } from '../src/game/readability.ts';
import {
  ERODED_MAPS,
  SEABED_PX_PER_CELL,
  seabedRange,
  seabedSeed,
  shadeSeabed,
} from '../src/game/seabed.ts';
import { WALL_RIBS, WALL_RIBS_MEAN, wallRibsGlsl, wallShare } from '../src/game/wallRibs.ts';

const terrain: TerrainPayload = terrainFor(
  MAPS.find((map) => map.id === 'kelp-labyrinth')!
).serialize();
const cells = terrain.cols * terrain.rows;
const width = terrain.cols * SEABED_PX_PER_CELL;

/** The map's lit pixels over a rectangle of cells, as the view at High bakes them. */
function bake(ribbed: boolean, detail = true, rect = whole()) {
  const surface = litGroundSurface(terrain, 1);
  shadeSeabed(terrain, seabedSeed(terrain), seabedRange(terrain), rect, [], {
    detail,
    lit: surface.bake,
    eroded: { rockTopM: rockTopDepthM(terrain), benched: false, ribbed },
  });
  return surface.bake;
}
const whole = () => ({ col0: 0, row0: 0, col1: terrain.cols - 1, row1: terrain.rows - 1 });
const cellOf = (pixel: number): number =>
  Math.floor((pixel % width) / SEABED_PX_PER_CELL) +
  Math.floor(Math.floor(pixel / width) / SEABED_PX_PER_CELL) * terrain.cols;

/**
 * The ribs' shader in JS: `echoesWallHash`, `echoesWallNoise`, `echoesWallCut`
 * and the steps `echoesWallRibs` carries the noise. No shader runs in a test, so
 * what this file measures is this copy, and "are the shader this file measures a
 * copy of" holds the two together a line at a time.
 */
type Vec3 = [number, number, number];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const fract = (v: number) => v - Math.floor(v);
function hash(x: number, y: number, z: number): number {
  let [a, b, c] = [fract(x * 0.1031), fract(y * 0.103), fract(z * 0.0973)];
  const d = a * (b + 33.33) + b * (a + 33.33) + c * (c + 33.33);
  [a, b, c] = [a + d, b + d, c + d];
  return fract((a + b) * c);
}
/** The noise at a point, and how fast it climbs along each axis. */
function noise(x: number, y: number, z: number): { value: number; slope: Vec3 } {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const climb = (t: number) => 12 * t * (1 - t);
  let sum = 0;
  const slope: Vec3 = [0, 0, 0];
  for (let n = 0; n < 8; n++) {
    const [p, q, r] = [n & 1, (n >> 1) & 1, n >> 2];
    const at = hash(i + p, j + q, k + r);
    const [a, b, c] = [p ? u : 1 - u, q ? v : 1 - v, r ? w : 1 - w];
    sum += a * b * c * at;
    slope[0] += (p ? 1 : -1) * b * c * at;
    slope[1] += (q ? 1 : -1) * a * c * at;
    slope[2] += (r ? 1 : -1) * a * b * at;
  }
  slope[0] *= climb(x - i);
  slope[1] *= climb(y - j);
  slope[2] *= climb(z - k);
  return { value: sum * 2 - 1, slope };
}
/** What the crack and the seam take where their noises read so, 0 to 1 each, and how deep it is cut. */
function cutOf(crackAt: number, seamAt: number, cracks = 1, seams = 1) {
  const r = WALL_RIBS;
  const taken = (sharp: number, v: number) => 1 - Math.sqrt(Math.min(1, sharp * Math.abs(v)));
  const [crack, seam] = [taken(r.CRACK_SHARP, crackAt), taken(r.SEAM_SHARP, seamAt)];
  const mix = (mean: number, value: number, near: number) => mean + (value - mean) * near;
  const cut =
    r.CRACK * mix(WALL_RIBS_MEAN.CRACK, crack, cracks) +
    r.SEAM * mix(WALL_RIBS_MEAN.SEAM, seam, seams);
  return { crack, seam, cut };
}
/** The cut at a point of a face, and what a step off it reads, carried on the noises' slopes. */
function cutAt(x: number, y: number, z: number, cracks = 1, seams = 1) {
  const r = WALL_RIBS;
  const lean = (salt: number) =>
    noise(x / r.LEAN_M + salt, y / r.LEAN_M + salt, z / r.LEAN_M + salt);
  const [leanX, leanZ] = [lean(31), lean(57)];
  const [a, b, c] = [
    x / r.WIDTH_M + r.LEAN * leanX.value,
    y / r.CLIMB / r.WIDTH_M,
    z / r.WIDTH_M + r.LEAN * leanZ.value,
  ];
  const [along, down] = r.SEAM_FINER;
  const crack = noise(a + 7, b + 7, c + 7);
  const seam = noise(a * along + 19, b * down + 19, c * along + 19);
  const cutAfter = (step: Vec3): number => {
    const turn = r.LEAN / r.LEAN_M;
    const q: Vec3 = [
      step[0] / r.WIDTH_M + turn * dot(leanX.slope, step),
      step[1] / r.CLIMB / r.WIDTH_M,
      step[2] / r.WIDTH_M + turn * dot(leanZ.slope, step),
    ];
    const finer: Vec3 = [q[0] * along, q[1] * down, q[2] * along];
    return cutOf(
      crack.value + dot(crack.slope, q),
      seam.value + dot(seam.slope, finer),
      cracks,
      seams
    ).cut;
  };
  return { ...cutOf(crack.value, seam.value, cracks, seams), cutAfter };
}
/** The share of its light a wall keeps there: the last line of `echoesWallRibs`. */
const share = (cut: number): number => Math.max(WALL_RIBS.LEAST, 1 - WALL_RIBS.SHADE * cut);

/** The lines of one of the shader's functions, its signature first and its comments aside. */
function lines(name: string): string[] {
  const glsl = wallRibsGlsl();
  const from = glsl.search(new RegExp(`^(float|vec4) ${name}\\(`, 'm'));
  assert.ok(from >= 0, `wallRibs.ts lost ${name}`);
  return glsl
    .slice(from, glsl.indexOf('\n}', from))
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('//'));
}

describe('ribs on a worn wall (#2424)', () => {
  const ribbed = bake(true);

  it('are cut where the ground itself is a scarp, and never in a reef’s blocks', () => {
    // A block's side is steep in its relief, and the ground under it is not.
    const bare = bake(true, false);
    let walls = 0;
    let blocks = 0;
    for (let i = 0; i < cells * SEABED_PX_PER_CELL ** 2; i++) {
      assert.equal(ribbed.albedo[4 * i + 3], bare.albedo[4 * i + 3], 'relief made or hid a wall');
      if (ribbed.albedo[4 * i + 3]! < 128) walls++;
      const [x, z] = [ribbed.relief[4 * i]! / 127.5 - 1, ribbed.relief[4 * i + 2]! / 127.5 - 1];
      const steep = wallShare(Math.sqrt(Math.max(0, 1 - x * x - z * z))) > 0.5;
      const reef = terrain.biomes[cellOf(i)] === Biome.CoralRuins;
      if (steep && reef && ribbed.albedo[4 * i + 3] === 255) blocks++;
    }
    const share = walls / (cells * SEABED_PX_PER_CELL ** 2);
    assert.ok(share > 0.08 && share < 0.15, `${(100 * share).toFixed(1)} % of the map is wall`);
    assert.ok(blocks > 5000, `the premise: ${blocks} steep pixels are a reef's blocks alone`);
  });

  it('move nothing else the bake writes, and every other bake leaves its alpha whole', () => {
    const plain = bake(false);
    assert.deepEqual(plain.relief, ribbed.relief);
    for (let i = 0; i < plain.albedo.length; i += 4) {
      assert.equal(plain.albedo[i + 3], 255);
      for (let k = 0; k < 3; k++) assert.equal(plain.albedo[i + k], ribbed.albedo[i + k]);
    }
  });

  it('are the same where a ground delta bakes a few cells again', () => {
    const rect = { col0: 9, row0: 9, col1: 13, row1: 12 };
    const patch = bake(true, true, rect);
    let walls = 0;
    for (let i = 0; i < cells * SEABED_PX_PER_CELL ** 2; i++) {
      const col = cellOf(i) % terrain.cols;
      const row = Math.floor(cellOf(i) / terrain.cols);
      if (col < rect.col0 || col > rect.col1 || row < rect.row0 || row > rect.row1) continue;
      assert.equal(patch.albedo[4 * i + 3], ribbed.albedo[4 * i + 3], `pixel ${i}`);
      if (patch.albedo[4 * i + 3]! < 128) walls++;
    }
    assert.ok(walls > 1000, 'the premise: a wall crosses the patch');
  });

  it('are drawn by the numbers their section prints', () => {
    const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
    const from = doc.indexOf('#### Ribs on a worn wall');
    const section = doc.slice(from, doc.indexOf('#### A mark on the lit world', from));
    const printed = [...section.matchAll(/\| `WALL_RIBS\.(\w+)` \| ([\d., ]+) \|/g)].map(
      ([, name, value]) => [name, value!.split(', ').map(Number)]
    );
    assert.deepEqual(
      Object.fromEntries(printed),
      Object.fromEntries(Object.entries(WALL_RIBS).map(([name, value]) => [name, [value].flat()]))
    );
    assert.equal(printed.length, Object.keys(WALL_RIBS).length, 'and prints each once');
  });

  it('are the shader this file measures a copy of', () => {
    // A change to the shader is a change to the copy above, or what follows
    // is measured on ribs nothing draws.
    const r = WALL_RIBS;
    const num = (value: number) => value.toFixed(6);
    const [along, down] = r.SEAM_FINER;
    assert.deepEqual(lines('echoesWallHash'), [
      'float echoesWallHash( vec3 p ) {',
      'p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );',
      'p += dot( p, p.yxz + 33.33 );',
      'return fract( ( p.x + p.y ) * p.z );',
    ]);
    assert.deepEqual(lines('echoesWallNoise'), [
      'vec4 echoesWallNoise( vec3 p ) {',
      'vec3 i = floor( p );',
      'vec3 t = fract( p );',
      'vec3 slope = 12.0 * t * ( 1.0 - t );',
      't = t * t * ( 3.0 - 2.0 * t );',
      'vec4 near = vec4( echoesWallHash( i ), echoesWallHash( i + vec3( 1, 0, 0 ) ),',
      'echoesWallHash( i + vec3( 0, 1, 0 ) ), echoesWallHash( i + vec3( 1, 1, 0 ) ) );',
      'vec4 far = vec4( echoesWallHash( i + vec3( 0, 0, 1 ) ), echoesWallHash( i + vec3( 1, 0, 1 ) ),',
      'echoesWallHash( i + vec3( 0, 1, 1 ) ), echoesWallHash( i + vec3( 1, 1, 1 ) ) );',
      'vec4 a = mix( near, far, t.z );',
      'vec2 b = mix( a.xy, a.zw, t.y );',
      'vec2 c = a.zw - a.xy;',
      'vec4 d = far - near;',
      'vec2 e = mix( d.xy, d.zw, t.y );',
      'return vec4( slope * vec3( b.y - b.x, mix( c.x, c.y, t.x ), mix( e.x, e.y, t.x ) ),',
      'mix( b.x, b.y, t.x ) * 2.0 - 1.0 );',
    ]);
    assert.deepEqual(lines('echoesWallCut'), [
      'float echoesWallCut( vec2 at, float cracks, float seams ) {',
      `float crack = 1.0 - sqrt( min( 1.0, ${num(r.CRACK_SHARP)} * abs( at.x ) ) );`,
      `float seam = 1.0 - sqrt( min( 1.0, ${num(r.SEAM_SHARP)} * abs( at.y ) ) );`,
      `return ${num(r.CRACK)} * mix( ${num(WALL_RIBS_MEAN.CRACK)}, crack, cracks ) + ${num(r.SEAM)} * mix( ${num(WALL_RIBS_MEAN.SEAM)}, seam, seams );`,
    ]);
    // How near the eye is, 0 to 1 of each; the cut; the normal a beam reads;
    // and the share, which is 1 on ground that is no wall.
    assert.deepEqual(lines('echoesWallRibs'), [
      'float echoesWallRibs( inout vec3 normal, vec3 at, float wall ) {',
      'float mpp = length( fwidth( at ) );',
      'if ( wall <= 0.0 ) return 1.0;',
      `float cracks = 1.0 - smoothstep( ${r.CRACK_FADE_M.map(num).join(', ')}, mpp );`,
      `float seams = 1.0 - smoothstep( ${r.SEAM_FADE_M.map(num).join(', ')}, mpp );`,
      `vec3 finer = vec3( ${num(along)}, ${num(down)}, ${num(along)} );`,
      `vec4 leanX = echoesWallNoise( at / ${num(r.LEAN_M)} + 31.0 );`,
      `vec4 leanZ = echoesWallNoise( at / ${num(r.LEAN_M)} + 57.0 );`,
      `vec3 q = vec3( at.x, at.y / ${num(r.CLIMB)}, at.z ) / ${num(r.WIDTH_M)};`,
      `q.xz += ${num(r.LEAN)} * vec2( leanX.w, leanZ.w );`,
      'vec4 crack = echoesWallNoise( q + 7.0 );',
      'vec4 seam = echoesWallNoise( q * finer + 19.0 );',
      'vec2 here = vec2( crack.w, seam.w );',
      'float cut = echoesWallCut( here, cracks, seams );',
      'float reach = max( 1.5, mpp );',
      'vec3 along = normalize( vec3( normal.z, 0.0, - normal.x ) + vec3( 1e-5, 0.0, 0.0 ) );',
      'vec3 down = cross( normal, along );',
      `vec3 qAlong = vec3( along.x, along.y / ${num(r.CLIMB)}, along.z ) / ${num(r.WIDTH_M)};`,
      `vec3 qDown = vec3( down.x, down.y / ${num(r.CLIMB)}, down.z ) / ${num(r.WIDTH_M)};`,
      `qAlong.xz += ${num(r.LEAN)} / ${num(r.LEAN_M)} * vec2( dot( leanX.xyz, along ), dot( leanZ.xyz, along ) );`,
      `qDown.xz += ${num(r.LEAN)} / ${num(r.LEAN_M)} * vec2( dot( leanX.xyz, down ), dot( leanZ.xyz, down ) );`,
      'vec2 toAlong = reach * vec2( dot( crack.xyz, qAlong ), dot( seam.xyz, qAlong * finer ) );',
      'vec2 toDown = reach * vec2( dot( crack.xyz, qDown ), dot( seam.xyz, qDown * finer ) );',
      'float cutAlong = echoesWallCut( here + toAlong, cracks, seams ) - cut;',
      'float cutDown = echoesWallCut( here + toDown, cracks, seams ) - cut;',
      `normal = normalize( normal + wall * ${num(r.STANDS_M)} / reach * ( along * cutAlong + down * cutDown ) );`,
      `return mix( 1.0, max( ${num(r.LEAST)}, 1.0 - ${num(r.SHADE)} * cut ), wall );`,
    ]);
  });

  it('take light where they are cut, and none from the stone between', () => {
    // docs/art-direction.md, "Ribs on a worn wall": a crack loses most of its
    // light and nothing lifts, and a whole face keeps about 0.80 of bare
    // rock's, near or too far off to show its cracks.
    const far = share(cutAt(0, 0, 0, 0, 0).cut);
    const mean = { crack: 0, seam: 0, kept: 0 };
    let [least, whole, n] = [Infinity, 0, 0];
    for (let x = 0; x < 8000; x += 97.3) {
      for (let z = 0; z < 8000; z += 103.7) {
        const y = -100 - ((x * 7 + z * 3) % 300);
        const { crack, seam, cut } = cutAt(x, y, z);
        assert.ok(cut >= 0, `the stone at ${x}, ${z} is lifted by ${-cut}`);
        assert.equal(share(cutAt(x, y, z, 0, 0).cut), far, 'a face too far off is one tone');
        const kept = share(cut);
        least = Math.min(least, kept);
        if (kept === 1) whole++;
        mean.crack += crack;
        mean.seam += seam;
        mean.kept += kept;
        n++;
      }
    }
    assert.ok(least < 0.2, `the darkest crack keeps ${least} of its light`);
    assert.ok(whole / n > 0.2, `${whole / n} of a face is stone no crack touches`);
    assert.ok(Math.abs(mean.crack / n - WALL_RIBS_MEAN.CRACK) < 0.01, `crack ${mean.crack / n}`);
    assert.ok(Math.abs(mean.seam / n - WALL_RIBS_MEAN.SEAM) < 0.01, `seam ${mean.seam / n}`);
    assert.ok(Math.abs(mean.kept / n - 0.8) < 0.01, `a face keeps ${mean.kept / n} of its light`);
    assert.ok(Math.abs(far - mean.kept / n) < 0.01, `and ${far} from too far off`);
  });

  it('show whole in the picture the owner picked them from, and fade past it', () => {
    // docs/screenshots/issue-2424/target.jpg, 675 px high: its farthest view,
    // over the maze, stands 2,600 m off. On a face square to the eye a pixel
    // runs as far down as across, and `echoesWallRibs` reads the two together.
    const acrossM = (2 * 2600 * Math.tan(((CONN_FOV_DEG / 2) * Math.PI) / 180)) / 675;
    const mpp = Math.hypot(acrossM, acrossM);
    for (const [whole, gone] of [WALL_RIBS.CRACK_FADE_M, WALL_RIBS.SEAM_FADE_M]) {
      assert.ok(mpp < whole, `faded from ${whole} m a pixel, and there it is ${mpp}`);
      assert.ok(whole < gone, `a fade from ${whole} to ${gone} m a pixel runs backwards`);
    }
  });

  it('give a beam back about three quarters of what bare rock would', () => {
    // docs/art-direction.md, "Ribs on a worn wall": a beam on a wall loses
    // what the cracks take and what their turned sides do.
    // Head on to a plumb wall facing east, whose face runs along z.
    const REACH_M = 1.5;
    const stands = WALL_RIBS.STANDS_M / REACH_M;
    let [back, n] = [0, 0];
    for (let x = 500; x < 8000; x += 750) {
      for (let z = 0; z < 2000; z += 23.7) {
        for (let y = -500; y < -100; y += 61.3) {
          const { cut, cutAfter } = cutAt(x, y, z);
          const along = cutAfter([0, 0, -REACH_M]) - cut;
          const down = cutAfter([0, REACH_M, 0]) - cut;
          back += share(cut) / Math.hypot(1, stands * along, stands * down);
          n++;
        }
      }
    }
    assert.ok(Math.abs(back / n - 0.75) < 0.03, `a beam gets ${back / n} of it back`);
  });

  it('turn a beam by four reads of the noise, as reading it again a step away would', () => {
    // #2447: the noise is carried a step on its own slope, not read there.
    const reads =
      lines('echoesWallRibs')
        .join('\n')
        .match(/echoesWallNoise\(/g) ?? [];
    assert.equal(reads.length, 4, 'and every one of them is paid by each pixel of a wall');
    assert.ok(!lines('echoesWallCut').join('\n').includes('echoesWallNoise('));
    // The plumb wall of the test above: at the least step, which any near view
    // takes, and where the seams start to fade. A longer step bends more.
    for (const [reach, share] of [
      [1.5, 0.1],
      [WALL_RIBS.SEAM_FADE_M[0], 0.3],
    ] as const) {
      const stands = WALL_RIBS.STANDS_M / reach;
      let [off, turned] = [0, 0];
      for (let x = 500; x < 8000; x += 750) {
        for (let z = 0; z < 2000; z += 23.7) {
          for (let y = -500; y < -100; y += 61.3) {
            const { cut, cutAfter } = cutAt(x, y, z);
            const side = (along: number, down: number): Vec3 => {
              const [a, d] = [stands * (along - cut), stands * (down - cut)];
              const long = Math.hypot(1, a, d);
              return [1 / long, a / long, d / long];
            };
            const carried = side(cutAfter([0, 0, -reach]), cutAfter([0, reach, 0]));
            const again = side(cutAt(x, y, z - reach).cut, cutAt(x, y + reach, z).cut);
            const degrees = (a: Vec3, b: Vec3) =>
              (Math.acos(Math.min(1, dot(a, b))) * 180) / Math.PI;
            off += degrees(carried, again);
            turned += degrees([1, 0, 0], again);
          }
        }
      }
      assert.ok(off < share * turned, `${off / turned} of the ribs' turn is lost at ${reach} m`);
    }
  });

  it('change the lit sum in four lines, which lay no silt on a wall and lift nothing', () => {
    // The glow and the pools are read as on any lit ground, by the wall's own
    // slope: a tilt could lift the glow past the stone beside it. Only a beam
    // reads the turned normal. The share the cracks leave is at most 1, as the
    // silt's is (seabedDetail.test.ts), so no wall is lit past what bare
    // ground is, which litGround.test.ts holds to the marks (limit 6).
    const sum = (text: string) => text.slice(text.indexOf('vec3 echoesLitGround(')).split('\n');
    const [plain, carved] = [sum(LIT_GROUND_GLSL), sum(LIT_GROUND_RIBBED_GLSL)];
    assert.deepEqual(
      carved.filter((line) => !plain.includes(line)),
      [
        '  vec3 carved = normal;',
        '  float ribs = echoesWallRibs( carved, world, echoesWall );',
        '  irradiance += echoesSearchlight( world, carved, 0.0, echoesSearchFirst( gl_FragCoord.xy ) );',
        '  return albedo * irradiance * relief.g * ribs * mix( echoesLitSky, 1.0, echoesWall ) * 0.3183098861837907;',
      ]
    );
    assert.deepEqual(
      plain.filter((line) => !carved.includes(line)),
      [
        '  irradiance += echoesSearchlight( world, normal, 0.0, echoesSearchFirst( gl_FragCoord.xy ) );',
        '  return albedo * irradiance * relief.g * echoesLitSky * 0.3183098861837907;',
      ]
    );
  });

  it('are a program of their own, so no other ground compiles or pays for them', () => {
    assert.ok(LIT_GROUND_RIBBED_GLSL.includes(wallRibsGlsl()));
    assert.ok(!LIT_GROUND_GLSL.includes('echoesWall'));
    const surface = litGroundSurface({ ...terrain, cols: 1, rows: 1 }, 1);
    const patched = (carved: boolean) => {
      const material = new MeshBasicMaterial({ map: surface.albedo });
      installLitGround(material, surface.relief, { value: surface.relief }, carved);
      const shader = {
        uniforms: {},
        vertexShader: ShaderLib.basic.vertexShader,
        fragmentShader: ShaderLib.basic.fragmentShader,
      };
      material.onBeforeCompile(shader as never, null as never);
      return { key: material.customProgramCacheKey(), text: shader.fragmentShader };
    };
    const [plain, carved] = [patched(false), patched(true)];
    assert.notEqual(plain.key, carved.key);
    assert.ok(plain.text.includes(LIT_GROUND_GLSL) && !plain.text.includes('echoesWall'));
    assert.ok(carved.text.includes(LIT_GROUND_RIBBED_GLSL), 'the ribs never reach the program');
    // And nothing else tells the two apart, so nothing lifts a wall on the way in.
    assert.equal(
      carved.text
        .replace(LIT_GROUND_RIBBED_GLSL, () => LIT_GROUND_GLSL)
        .replace('echoesWall = 1.0 - diffuseColor.a;\n', ''),
      plain.text
    );
    // The bake's share is read before three makes the ground's alpha whole.
    const read = carved.text.indexOf('echoesWall = 1.0 - diffuseColor.a;');
    assert.ok(read > 0 && read < carved.text.indexOf('#include <opaque_fragment>'));
    assert.ok(ERODED_MAPS.has('kelp-labyrinth'));
  });
});
