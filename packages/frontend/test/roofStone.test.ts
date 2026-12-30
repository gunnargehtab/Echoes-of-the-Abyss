/**
 * The grain of a passage's roof (roofStone.ts; docs/art-direction.md,
 * "Reading the Sea Floor", #2373): its biome's shape in the stone's own ink.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MeshBasicMaterial, ShaderLib } from 'three';
import { Biome, SEABED_DETAIL, TERRAIN_LIFT } from '@echoes/shared';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { installLitRoof } from '../src/game/litGround.ts';
import { KEY_LIGHT, RELIEF_DEPTH, RELIEF_REFERENCE_M } from '../src/game/palette.ts';
import { buildRoofGeometry, roofedPassages } from '../src/game/passages.ts';
import { buildHeightGrid, rockTopDepthM } from '../src/game/perspectiveTerrain.ts';
import {
  installRoofStone,
  ROOF_GRAIN_ATTRIBUTE,
  ROOF_STONE_PARS,
  ROOF_TILT,
  roofStoneMain,
} from '../src/game/roofStone.ts';
import {
  BIOME_RELIEF,
  BLOCK_M,
  FAST_WAVELENGTH_M,
  LIT_ALBEDO_GAIN,
  MOTTLE_FAST_WAVELENGTH_M,
  MOTTLE_WAVELENGTH_M,
  ROCK_RELIEF,
  seabedSeed,
  WAVELENGTH_M,
} from '../src/game/seabed.ts';
import { groundNoisePixels } from '../src/game/seabedDetail.ts';
import { installDisplayVeil, VEIL_SHADE_ATTRIBUTE } from '../src/game/veilShading.ts';
import { createHost, HeadlessWebGLRenderer } from './support/headless.ts';

/** A six-cell passage under 520 m, its west half ruins and its east half Resonance Field. */
function twoBiomes(): TerrainPayload {
  const [cols, rows] = [8, 5];
  const cells = cols * rows;
  const terrain: TerrainPayload = {
    cols,
    rows,
    cellM: 250,
    biomes: new Array(cells).fill(Biome.OpenWater),
    floor: new Array(cells).fill(1800),
    ceiling: new Array(cells).fill(0),
  };
  for (let col = 1; col < 7; col++) {
    const i = 2 * cols + col;
    terrain.biomes[i] = col < 4 ? Biome.CoralRuins : Biome.ResonanceField;
    terrain.ceiling[i] = 520;
    terrain.floor[i] = 1400;
  }
  return terrain;
}

function compiled(material: MeshBasicMaterial) {
  const shader = {
    uniforms: {},
    vertexShader: ShaderLib.basic.vertexShader,
    fragmentShader: ShaderLib.basic.fragmentShader,
  };
  material.onBeforeCompile(shader as never, {} as never);
  return shader as typeof shader & { uniforms: Record<string, { value: unknown }> };
}

describe('the grain of a roof (#2373)', () => {
  it('is the relief row of the ground each part of it stands in', () => {
    const terrain = twoBiomes();
    const seed = seabedSeed(terrain);
    const rockTop = rockTopDepthM(terrain);
    const grid = buildHeightGrid(terrain, seed, rockTop);
    const roof = buildRoofGeometry(terrain, roofedPassages(terrain).list[0]!, grid, seed, rockTop);
    assert.equal(roof.grain.length, roof.positions.length, 'a row for every vertex');
    const rows = new Map<string, Set<number>>();
    for (let v = 0; v < roof.grain.length; v += 3) {
      const row = [...roof.grain.slice(v, v + 3)].map((n) => n.toFixed(3)).join(' ');
      const side = roof.positions[v]! / 250;
      if (Math.abs(side - 4) < 1e-6) continue; // the shared edge holds both
      rows.set(row, (rows.get(row) ?? new Set()).add(side < 4 ? 0 : 1));
    }
    const want = (biome: Biome) => {
      const { amplitudeM, roughness, blockiness } = BIOME_RELIEF[biome];
      return [amplitudeM, roughness, blockiness].map((n) => n.toFixed(3)).join(' ');
    };
    assert.deepEqual(
      [...rows.keys()].sort(),
      [want(Biome.CoralRuins), want(Biome.ResonanceField)].sort()
    );
    assert.deepEqual([...rows.get(want(Biome.CoralRuins))!], [0], 'the ruins’ blocks on the ruins');
    assert.deepEqual(
      [...rows.get(want(Biome.ResonanceField))!],
      [1],
      'and the field’s on the field'
    );
  });

  it('is one gain on all three channels, so a roof never takes a biome’s hue', () => {
    const main = roofStoneMain();
    const writes = main.match(/diffuseColor[^\n]*=[^\n]*/g);
    assert.deepEqual(writes, [
      `diffuseColor.rgb = roofScale(diffuseColor.rgb, min(gGain, ${1 + TERRAIN_LIFT.BAKE}));`,
    ]);
    assert.match(main, /float gGain = /, 'a number, never a colour');
    assert.ok(!/0x|uBiome|fill/i.test(ROOF_STONE_PARS), 'and nothing in it knows a colour');
  });

  it('averages to the stone’s fill or under it, and lifts no pixel past the bake’s share', () => {
    // docs/art-direction.md: "No texture averages brighter than its fill." The
    // shader's own arithmetic over its own noise, 6 km of roof at a bake pixel.
    const size = SEABED_DETAIL.NOISE_SIZE;
    const bytes = groundNoisePixels();
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const noise = (x: number, y: number, channel: number) => {
      const [ix, iy] = [Math.floor(x), Math.floor(y)];
      const [fx, fy] = [smooth(x - ix), smooth(y - iy)];
      const wrap = (n: number) => ((n % size) + size) % size;
      const at = (i: number, j: number) => bytes[(wrap(j) * size + wrap(i)) * 4 + channel]! / 255;
      const across = (j: number) => at(ix, j) + (at(ix + 1, j) - at(ix, j)) * fx;
      return across(iy) + (across(iy + 1) - across(iy)) * fy;
    };
    const snap = (v: number) => {
      const u = v / BLOCK_M;
      const f = u - Math.floor(u);
      return (Math.floor(u) + smooth(Math.min(1, Math.max(0, (f - 0.35) / 0.3)))) * BLOCK_M;
    };
    for (const biome of [Biome.CoralRuins, Biome.ResonanceField]) {
      const { amplitudeM, roughness, blockiness } = BIOME_RELIEF[biome];
      const detail = (x: number, y: number) => {
        const [qx, qy] = [x + (snap(x) - x) * blockiness, y + (snap(y) - y) * blockiness];
        const slow = 2 * noise(qx / WAVELENGTH_M, qy / WAVELENGTH_M, 0) - 1;
        const fast = 2 * noise(qx / FAST_WAVELENGTH_M + 37, qy / FAST_WAVELENGTH_M + 37, 1) - 1;
        return amplitudeM * (slow * (1 - roughness) + fast * roughness);
      };
      let sum = 0;
      let n = 0;
      let most = 0;
      let least = 1;
      for (let x = 0; x < 6000; x += 31) {
        for (let y = 0; y < 6000; y += 31) {
          const here = detail(x, y);
          const turn = 250 / RELIEF_REFERENCE_M / 7.8;
          const nx = (detail(x + 7.8, y) - here) * turn;
          const ny = (detail(x, y + 7.8) - here) * turn;
          const lit =
            (nx * KEY_LIGHT.x + ny * KEY_LIGHT.y + KEY_LIGHT.z) /
            (Math.hypot(nx, ny, 1) * KEY_LIGHT.z);
          const speck =
            1.3 * noise(x / MOTTLE_WAVELENGTH_M + 53, y / MOTTLE_WAVELENGTH_M + 53, 2) +
            0.7 * noise(x / MOTTLE_FAST_WAVELENGTH_M + 11, y / MOTTLE_FAST_WAVELENGTH_M + 11, 3);
          const gain = Math.min(
            1 + TERRAIN_LIFT.BAKE,
            (1 - 0.5 * ROCK_RELIEF.mottle * (speck - 1)) *
              (1 - RELIEF_DEPTH * (1 - Math.max(0, lit)))
          );
          sum += gain;
          n++;
          most = Math.max(most, gain);
          least = Math.min(least, gain);
        }
      }
      const name = Biome[biome];
      assert.ok(sum / n <= 1.001, `${name} averages ${(sum / n).toFixed(4)} of its fill`);
      assert.ok(sum / n >= 0.95, `${name} averages ${(sum / n).toFixed(4)}: a texture, not a dye`);
      assert.ok(most <= 1 + TERRAIN_LIFT.BAKE, `${name} lifts ${most}`);
      assert.ok(least < 0.93, `${name} never darkens past ${least.toFixed(3)}: a blank slab still`);
    }
  });

  it('is on every roof a match draws, Sorrowgate’s with the rest', () => {
    for (const look of ['standard', 'sorrowgate'] as const) {
      const view = new PerspectiveView(look);
      const gl = new HeadlessWebGLRenderer();
      const host = createHost(1280, 720) as unknown as HTMLElement;
      view.mount(host, () => gl.asRenderer(), gl.environment);
      try {
        view.setTerrain(twoBiomes());
        const { roofs } = view as unknown as { roofs: { material: MeshBasicMaterial }[] };
        assert.ok(roofs.length > 0, 'the premise: a roof stands');
        for (const { material } of roofs) {
          assert.match(material.customProgramCacheKey(), /:roof-stone-/, look);
        }
      } finally {
        view.destroy();
      }
    }
  });

  it('lands under the veil, and hands the light its slope', () => {
    const roof = new MeshBasicMaterial({ vertexColors: true });
    installDisplayVeil(roof);
    installRoofStone(roof);
    installLitRoof(roof, LIT_ALBEDO_GAIN);
    const { vertexShader, fragmentShader, uniforms } = compiled(roof);
    assert.ok(vertexShader.includes(`attribute vec3 ${ROOF_GRAIN_ATTRIBUTE};`));
    assert.ok(vertexShader.includes(VEIL_SHADE_ATTRIBUTE));
    assert.ok(
      fragmentShader.indexOf('roofScale(diffuseColor.rgb') <
        fragmentShader.indexOf('echoesDisplayVeil( diffuseColor.rgb'),
      'the veil drains the finished stone'
    );
    assert.ok('uRoofNoise' in uniforms);
    const [declared, laid, read] = [
      fragmentShader.indexOf(`vec3 ${ROOF_TILT} = vec3( 0.0 );`),
      fragmentShader.indexOf(`  ${ROOF_TILT} = gPlan`),
      fragmentShader.indexOf(`normalize( litFace + ${ROOF_TILT} )`),
    ];
    assert.ok(declared > 0 && declared < laid && laid < read, 'declared, laid, then lit by');
  });
});
