/**
 * Ribs on a worn wall (docs/art-direction.md, "Ribs on a worn wall"; #2424):
 * where the bake says a wall is, and what the carving may do to its light. How
 * it looks is the frames in docs/screenshots/issue-2424.
 */

import assert from 'node:assert/strict';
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
import {
  ERODED_MAPS,
  SEABED_PX_PER_CELL,
  seabedRange,
  seabedSeed,
  shadeSeabed,
} from '../src/game/seabed.ts';
import {
  WALL_RIBS,
  WALL_RIBS_LIFT,
  WALL_RIBS_MEAN,
  wallRibsGlsl,
  wallShare,
} from '../src/game/wallRibs.ts';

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

/** The shader's noise, as wallRibs.ts writes it. */
const fract = (v: number) => v - Math.floor(v);
function hash(x: number, y: number, z: number): number {
  let [a, b, c] = [fract(x * 0.1031), fract(y * 0.103), fract(z * 0.0973)];
  const d = a * (b + 33.33) + b * (a + 33.33) + c * (c + 33.33);
  [a, b, c] = [a + d, b + d, c + d];
  return fract((a + b) * c);
}
function noise(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  let sum = 0;
  for (let n = 0; n < 8; n++) {
    const [p, q, r] = [n & 1, (n >> 1) & 1, n >> 2];
    sum += (p ? u : 1 - u) * (q ? v : 1 - v) * (r ? w : 1 - w) * hash(i + p, j + q, k + r);
  }
  return sum * 2 - 1;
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

  it('are dark where they are cut, and leave the whole face its light', () => {
    // docs/art-direction.md, "Ribs on a worn wall": a crack only loses light,
    // and the buttresses take what the cracks lose.
    const r = WALL_RIBS;
    for (const cut of [r.CRACK, r.SEAM, r.SHADE]) assert.ok(cut >= 0);
    assert.ok(r.LEAST > 0 && r.LEAST < 1);
    const glsl = wallRibsGlsl();
    const num = (value: number) => value.toFixed(6);
    // The share kept is 1 where nothing is cut, and no cut is less than nothing.
    assert.ok(
      glsl.includes(`return mix( 1.0, max( ${num(r.LEAST)}, 1.0 - ${num(r.SHADE)} * cut ), wall );`)
    );
    for (const [name, sharp] of [
      ['crack', r.CRACK_SHARP],
      ['seam', r.SEAM_SHARP],
    ] as const)
      assert.ok(
        glsl.includes(`float ${name} = 1.0 - sqrt( min( 1.0, ${num(sharp)} * abs( `),
        `the ${name}'s cut runs from 0 to 1`
      );
    // `hash` and `noise` above are these lines.
    for (const of of [
      'p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );',
      'p += dot( p, p.yxz + 33.33 );',
      'return fract( ( p.x + p.y ) * p.z );',
      't = t * t * ( 3.0 - 2.0 * t );',
      'vec4 a = mix( near, far, t.z );',
      'vec2 b = mix( a.xy, a.zw, t.y );',
      'return mix( b.x, b.y, t.x ) * 2.0 - 1.0;',
    ])
      assert.ok(glsl.includes(of), of);
    // What each takes on average, and what a face keeps with its buttresses
    // lifted, over a face's worth of points on many faces.
    const mean = { crack: 0, seam: 0, kept: 0 };
    let n = 0;
    for (let x = 0; x < 8000; x += 97.3) {
      for (let z = 0; z < 8000; z += 103.7) {
        const y = -100 - ((x * 7 + z * 3) % 300);
        const lean = (salt: number) =>
          r.LEAN * noise(x / r.LEAN_M + salt, y / r.LEAN_M + salt, z / r.LEAN_M + salt);
        const [a, b, c] = [
          x / r.WIDTH_M + lean(31),
          y / r.CLIMB / r.WIDTH_M,
          z / r.WIDTH_M + lean(57),
        ];
        const [along, down] = r.SEAM_FINER;
        const cut = (sharp: number, v: number) => 1 - Math.sqrt(Math.min(1, sharp * Math.abs(v)));
        const crack = cut(r.CRACK_SHARP, noise(a + 7, b + 7, c + 7));
        const seam = cut(r.SEAM_SHARP, noise(a * along + 19, b * down + 19, c * along + 19));
        mean.crack += crack;
        mean.seam += seam;
        mean.kept += Math.max(r.LEAST, 1 - r.SHADE * (r.CRACK * crack + r.SEAM * seam));
        n++;
      }
    }
    assert.ok(Math.abs(mean.crack / n - WALL_RIBS_MEAN.CRACK) < 0.01, `crack ${mean.crack / n}`);
    assert.ok(Math.abs(mean.seam / n - WALL_RIBS_MEAN.SEAM) < 0.01, `seam ${mean.seam / n}`);
    const kept = (WALL_RIBS_LIFT * mean.kept) / n;
    assert.ok(Math.abs(kept - 1) < 0.01, `a face keeps ${kept} of its light`);
    assert.ok(Math.abs(WALL_RIBS_LIFT - 1.24) < 0.005, `the doc's 1.24 is ${WALL_RIBS_LIFT}`);
  });

  it('lift the world’s light on a wall, and never a beam', () => {
    const lines = (text: string, of: string) => text.split('\n').filter((l) => l.includes(of));
    // The glow and the pools are read as on any lit ground, by the wall's own
    // slope: a tilt could lift the glow past the buttress beside it.
    const [sum] = lines(LIT_GROUND_GLSL, 'vec3 irradiance = ');
    assert.deepEqual(lines(LIT_GROUND_RIBBED_GLSL, 'irradiance'), [
      sum,
      `  irradiance *= mix( 1.0, ${WALL_RIBS_LIFT.toFixed(6)}, echoesWall );`,
      '  irradiance += echoesSearchlight( world, carved, 0.0, echoesSearchFirst( gl_FragCoord.xy ) );',
      '  return albedo * irradiance * relief.g * ribs * echoesLitSky * 0.3183098861837907;',
    ]);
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
    assert.ok(!plain.text.includes('echoesWall'));
    // The bake's share is read before three makes the ground's alpha whole.
    const read = carved.text.indexOf('echoesWall = 1.0 - diffuseColor.a;');
    assert.ok(read > 0 && read < carved.text.indexOf('#include <opaque_fragment>'));
    assert.ok(ERODED_MAPS.has('kelp-labyrinth'));
  });
});
