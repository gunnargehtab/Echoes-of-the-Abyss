/**
 * Silt detail — docs/art-direction.md "Silt detail and seated stones — SPEC" (#1083).
 *
 * What a GPU-less runner can hold: the switch, the table's bound against the
 * hillshade, the doc's table against the constants, each term's centre against
 * the mean it promises (#1103), the per-cell texture and its ground-delta
 * locality, and the shader text's order, cap and hash. Whether it
 * compiles and how it looks are the run-game frames in
 * docs/screenshots/issue-1083/.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  LinearFilter,
  MeshBasicMaterial,
  NoColorSpace,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  ShaderLib,
  UnsignedByteType,
} from 'three';
import { Biome, HIGH_GRAPHICS, MAP_HEADERS, SEABED_DETAIL, TERRAIN_LIFT } from '@echoes/shared';
import {
  DETAIL_LIFT,
  detailStrengths,
  DUNE_LIT_SCALE,
  duneSource,
  GRAIN_MEAN,
  groundBasaltCells,
  groundBasaltTexture,
  groundDetailCells,
  groundDetailTexture,
  groundNoisePixels,
  groundNoiseTexture,
  installGroundDetail,
  NOISE_SIZE,
  patchGroundBasaltCells,
  patchGroundDetailCells,
  RIPPLE_MEAN,
  SCOUR_MEAN,
  seabedDetailEnabled,
  STRENGTH_SCALE,
} from '../src/game/seabedDetail.ts';
import { RELIEF_DEPTH } from '../src/game/palette.ts';
import { ENVIRONMENT_PROPS } from '../src/game/environment.ts';
import { installSurveyInk, surveyCellClasses, surveyCellTexture } from '../src/game/surveyInk.ts';
import type { TerrainPayload } from '../src/net/GameClient.ts';

const ROWS = [...Object.values(SEABED_DETAIL.STRENGTH), SEABED_DETAIL.ROCK_STRENGTH];
const sum = (row: readonly number[]) => row.reduce((a, b) => a + b, 0);

/** A 6×5 map with every biome, and rock. */
function demoTerrain(): TerrainPayload {
  const cols = 6;
  const rows = 5;
  const biomes = Array.from({ length: cols * rows }, (_, i) => i % 6) as Biome[];
  const floor = new Array(cols * rows).fill(1800);
  const ceiling = new Array(cols * rows).fill(0);
  ceiling[15] = 3000; // rock
  return { cols, rows, cellM: 250, biomes, floor, ceiling };
}

function compile(material: MeshBasicMaterial) {
  const shader = { ...ShaderLib.basic, uniforms: {} as Record<string, unknown> };
  material.onBeforeCompile(shader as never, {} as never);
  return shader;
}

describe('the silt detail switch', () => {
  it('draws in every match, and only a development build can take it out', () => {
    assert.equal(seabedDetailEnabled(false, ''), true);
    assert.equal(seabedDetailEnabled(true, ''), true);
    assert.equal(seabedDetailEnabled(true, '?seabed-detail=1'), true);
    assert.equal(seabedDetailEnabled(true, '?dream-loop=1'), true);
    assert.equal(seabedDetailEnabled(true, '?map=ventfront-divide&seabed-detail=0'), false);
    // No shipped build can turn it off.
    assert.equal(seabedDetailEnabled(false, '?seabed-detail=0'), true);
  });
});

describe('the strength table', () => {
  it('never lets the detail out-shade an authored step', () => {
    // Every term is signed in [-1, 1], so a pixel loses at most its row's
    // sum. The darkest it may leave is still lighter than a full-strength
    // authored face, 1 - RELIEF_DEPTH, in the same encoded units.
    assert.ok(1 - SEABED_DETAIL.MAX_SUM > 1 - RELIEF_DEPTH, 'MAX_SUM reaches a full face');
    for (const row of ROWS) {
      for (const strength of row) {
        assert.ok(strength >= 0, `negative strength in ${row}`);
        assert.ok(strength <= STRENGTH_SCALE, `${strength} is past what a texel can store`);
      }
      assert.ok(
        sum(row) <= SEABED_DETAIL.MAX_SUM + 1e-9,
        `${row} darkens by ${sum(row)}, past ${SEABED_DETAIL.MAX_SUM}`
      );
    }
  });

  it('reads the water: silt drifts where the current runs, not on vents, rock or in the trench', () => {
    const s = SEABED_DETAIL.STRENGTH;
    for (const row of ROWS)
      assert.ok(s[Biome.OpenWater][0] >= row[0], 'open water carries the most dunes');
    assert.deepEqual(s[Biome.ThermalVein].slice(0, 2), [0, 0], 'basalt has no silt to drift');
    assert.deepEqual(SEABED_DETAIL.ROCK_STRENGTH.slice(0, 2), [0, 0], 'rock admits no water');
    assert.equal(s[Biome.AbyssalTrench][1], 0, 'the trench is still water: no ripples');
    assert.ok(s[Biome.KelpForest][0] < s[Biome.OpenWater][0], 'kelp baffles the current');
  });

  it('is the table the SPEC section prints', () => {
    const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
    const section = doc.slice(doc.indexOf('#### Silt detail and seated stones'));
    const names: Record<string, readonly number[]> = {
      'Open Water': SEABED_DETAIL.STRENGTH[Biome.OpenWater],
      'Kelp Forest': SEABED_DETAIL.STRENGTH[Biome.KelpForest],
      'Thermal Vein': SEABED_DETAIL.STRENGTH[Biome.ThermalVein],
      'Abyssal Trench': SEABED_DETAIL.STRENGTH[Biome.AbyssalTrench],
      'Resonance Field': SEABED_DETAIL.STRENGTH[Biome.ResonanceField],
      'Coral Ruins': SEABED_DETAIL.STRENGTH[Biome.CoralRuins],
      Rock: SEABED_DETAIL.ROCK_STRENGTH,
    };
    for (const [name, row] of Object.entries(names)) {
      const line = section.split('\n').find((l) => l.startsWith(`| ${name} |`));
      assert.ok(line !== undefined, `the SPEC table has no ${name} row`);
      const cells = line
        .split('|')
        .slice(2, 7)
        .map((c) => Number(c.trim()));
      assert.deepEqual(cells.slice(0, 4), [...row], `${name}: doc and constants disagree`);
      assert.ok(Math.abs(cells[4]! - sum(row)) < 1e-9, `${name}: the doc's sum is wrong`);
    }
    assert.match(section, new RegExp(`whole through ${SEABED_DETAIL.FADE_M_PER_PX[0]} m a pixel`));
    assert.match(section, new RegExp(`gone by ${SEABED_DETAIL.FADE_M_PER_PX[1]}`));
  });

  it('prints every SPEC number the constants hold', () => {
    // The prose wraps, so read it as one line. A number moved in one place and
    // not the other fails here, which is what makes it SPEC rather than TUNABLE.
    const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
    const start = doc.indexOf('#### Silt detail and seated stones');
    const prose = doc
      .slice(start, doc.indexOf('### Reading the Water', start))
      .replace(/\s+/g, ' ');
    const d = SEABED_DETAIL;
    assert.equal(d.PATCH_FLOOR, 0.25, 'the prose says a quarter');
    const phrases = [
      `No row may exceed **${d.MAX_SUM.toFixed(2)}**`,
      `crests ${d.DUNE_M} m apart`,
      `meandering over ${d.MEANDER_M} m`,
      `the far ${d.DUNE_LEE * 100} % of each dune`,
      `one ${d.DUNE_SOURCE_NORTH_M.toLocaleString('en-US')} m north of its centre`,
      `the meander's ${d.MEANDER_M} m lattice`,
      'down to a quarter of their strength',
      `lie ${d.RIPPLE_M} m apart`,
      `spans ${d.RIPPLE_PX[1]} pixels and is gone at ${d.RIPPLE_PX[0]}`,
      `on a ${d.SCOUR_M} m field`,
      `${d.SCOUR_STRETCH} times longer along the current`,
      `runs at ${d.GRAIN_M} m and ${d.GRAIN_FINE_M} m`,
      `whole from ${d.GRAIN_PX[1]} pixels and gone at ${d.GRAIN_PX[0]}`,
      `darkens to ${d.STONE_SCOUR_GAIN} at and under the stone`,
      `recovers by ${d.STONE_SCOUR_REACH} radii`,
      `runs ${d.STONE_SCOUR_LEE} times further on the lee`,
      `a ${d.NOISE_SIZE} × ${d.NOISE_SIZE} lattice`,
      ...ENVIRONMENT_PROPS.filter((spec) => (spec.buryFraction ?? 0) > 0).map(
        (spec) => `\`${spec.slug}\` ${spec.buryFraction} (`
      ),
    ];
    for (const phrase of phrases) {
      assert.ok(prose.includes(phrase), `the SPEC no longer says "${phrase}"`);
    }
  });
});

describe("the dunes' current (#1560)", () => {
  const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
  const section = doc.slice(doc.indexOf('#### Silt detail and seated stones'));
  const metres = (cell: string) => Number(cell.trim().replace(/,/g, '').replace('−', '-'));

  it('is the source table the SPEC section prints, one row a catalogue map', () => {
    for (const map of MAP_HEADERS) {
      const source = SEABED_DETAIL.DUNE_SOURCE[map.id];
      assert.ok(source !== undefined, `${map.id} has no source`);
      const line = section.split('\n').find((l) => l.trim().startsWith(`| ${map.name} |`));
      assert.ok(line !== undefined, `the SPEC table has no ${map.name} row`);
      const cells = line.trim().split('|');
      assert.deepEqual([metres(cells[2]!), metres(cells[3]!)], [...source], map.name);
    }
  });

  it('stands every source at least 2 km off its map, so no crest closes into a ring', () => {
    for (const map of MAP_HEADERS) {
      const [x, y] = SEABED_DETAIL.DUNE_SOURCE[map.id]!;
      const dx = Math.max(0 - x, 0, x - map.widthM);
      const dy = Math.max(0 - y, 0, y - map.heightM);
      assert.ok(Math.hypot(dx, dy) >= 2000, `${map.id}'s source is ${Math.hypot(dx, dy)} m out`);
    }
  });

  it('turns the crests across each catalogue map, so plateaus do not share one line', () => {
    // The crest bearing is square to the line from the source. Across the
    // map's four corners it must turn by at least 20°.
    for (const map of MAP_HEADERS) {
      const [x, y] = SEABED_DETAIL.DUNE_SOURCE[map.id]!;
      const bearings = [
        [0, 0],
        [map.widthM, 0],
        [0, map.heightM],
        [map.widthM, map.heightM],
      ].map(([cx, cy]) => (Math.atan2(cy! - y, cx! - x) * 180) / Math.PI);
      const turn = Math.max(...bearings) - Math.min(...bearings);
      assert.ok(turn >= 20, `${map.id}'s crests turn ${turn.toFixed(1)}° across it`);
    }
  });

  it('falls back far north: crests within 6° of east–west across 10 km', () => {
    const terrain = { cols: 40, rows: 40, cellM: 250 };
    assert.deepEqual(duneSource('a-mission-map', terrain), duneSource(null, terrain));
    const [x, y] = duneSource(null, terrain);
    assert.equal(x, 5000);
    for (const [cx, cy] of [
      [0, 0],
      [10000, 0],
      [0, 10000],
      [10000, 10000],
    ]) {
      const fromSouth = Math.abs(Math.atan2(cx! - x, cy! - y)) * (180 / Math.PI);
      assert.ok(fromSouth <= 6, `a crest ${fromSouth.toFixed(2)}° off east–west at ${cx}, ${cy}`);
    }
    const [vx, vy] = SEABED_DETAIL.DUNE_SOURCE['ventfront-divide']!;
    assert.deepEqual(duneSource('ventfront-divide', terrain), [vx, vy]);
  });
});

/** The shader's dune slope over one cycle, `gSlope`, at t in [0, 1). */
function duneSlope(t: number): number {
  const lee = SEABED_DETAIL.DUNE_LEE;
  const stoss = 1 - lee;
  if (t >= stoss) {
    const fall = (t - stoss) / lee;
    return (-6 * fall * (1 - fall)) / lee;
  }
  const rise = t / stoss;
  return (6 * rise * (1 - rise)) / stoss;
}

/** One lattice channel read as the shader's `groundNoise` reads it. */
function latticeNoise(pixels: Uint8Array, channel: number) {
  const at = (x: number, y: number) => {
    const ix = ((x % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE;
    const iy = ((y % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE;
    return pixels[(iy * NOISE_SIZE + ix) * 4 + channel]! / 255;
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const tx = smooth(x - ix);
    const ty = smooth(y - iy);
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * tx;
    const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * tx;
    return top + (bottom - top) * ty;
  };
}

describe('the centred terms (#1103)', () => {
  const d = SEABED_DETAIL;
  const pixels = groundNoisePixels();

  it('leaves the bake and the detail together inside the terrain cap', () => {
    assert.ok((1 + TERRAIN_LIFT.BAKE) * (1 + DETAIL_LIFT) <= 1 + TERRAIN_LIFT.MAX + 1e-12);
    assert.ok(DETAIL_LIFT > 0 && TERRAIN_LIFT.BAKE > 0, 'each pass keeps a share of the lift');
  });

  it('keeps every dune cycle at or under the fill, at every heading the meander gives it', () => {
    // The term is DUNE_CONTRAST * patch * slope * (cycle gradient . light) *
    // leeNorm. The meander's gradient is clamped at 3 / MEANDER_FINE_M, so the
    // heading and patch fold into one scale a in [-A, A].
    const leeNorm = (d.DUNE_M * d.DUNE_LEE) / 1.5;
    const A = d.DUNE_CONTRAST * (1 / d.DUNE_M + 3 / d.MEANDER_FINE_M) * leeNorm;
    const n = 512;
    const cycleMean = (a: number, k: number) => {
      let total = 0;
      for (let i = 0; i < n; i++) {
        const x = Math.max(-1, Math.min(1, a * duneSlope((i + 0.5) / n)));
        total += x < 0 ? k * x : x;
      }
      return total / n;
    };
    const worst = (k: number) => {
      let least = Infinity;
      for (let j = 0; j <= 400; j++) least = Math.min(least, cycleMean(-A + (2 * A * j) / 400, k));
      return least;
    };
    assert.ok(worst(DUNE_LIT_SCALE) >= 0, `a dune cycle averages bright: ${worst(DUNE_LIT_SCALE)}`);
    // And no darker than it has to be: the scale is the most the bound allows.
    assert.ok(worst(DUNE_LIT_SCALE + 0.01) < 0, 'DUNE_LIT_SCALE leaves lift on the table');
  });

  it('centres a ripple over its own cycle', () => {
    const lee = d.RIPPLE_LEE;
    const n = 100000;
    let total = 0;
    for (let i = 0; i < n; i++) {
      const r = (i + 0.5) / n;
      total += (r >= 1 - lee ? Math.sin((Math.PI * (r - (1 - lee))) / lee) : 0) - RIPPLE_MEAN;
    }
    assert.ok(Math.abs(total / n) < 1e-6, `a ripple averages ${total / n}`);
  });

  it('centres the scours on the lattice share of hollow, rounded toward dark', () => {
    const red = latticeNoise(pixels, 0);
    const green = latticeNoise(pixels, 1);
    const smoothstep = (x: number) => {
      const t = Math.max(0, Math.min(1, (x - 0.52) / (0.78 - 0.52)));
      return t * t * (3 - 2 * t);
    };
    const m = 512;
    let total = 0;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        const u = ((i + 0.37) * NOISE_SIZE) / m;
        const v = ((j + 0.61) * NOISE_SIZE) / m;
        total += smoothstep(0.65 * red(u, v) + 0.35 * green(u * 2.3 + 11, v * 2.3 + 11));
      }
    }
    const mean = total / (m * m);
    assert.ok(mean >= SCOUR_MEAN, `SCOUR_MEAN ${SCOUR_MEAN} is past the mean ${mean}`);
    assert.ok(mean - SCOUR_MEAN < 0.005, `SCOUR_MEAN ${SCOUR_MEAN} is far under ${mean}`);
  });

  it("centres the grain on the lattice's mean byte, rounded toward dark", () => {
    // Value noise over a whole lattice period averages its lattice points.
    for (const [k, channel] of [
      [0, 2],
      [1, 3],
    ] as const) {
      let total = 0;
      for (let i = 0; i < NOISE_SIZE * NOISE_SIZE; i++) total += pixels[i * 4 + channel]! / 255;
      const mean = total / (NOISE_SIZE * NOISE_SIZE);
      assert.ok(mean >= GRAIN_MEAN[k], `GRAIN_MEAN[${k}] is past the mean ${mean}`);
      assert.ok(mean - GRAIN_MEAN[k] < 0.002, `GRAIN_MEAN[${k}] is far under ${mean}`);
    }
  });
});

describe('the per-cell strengths', () => {
  it('stores each cell its own row, rock as rock, never above the table', () => {
    const terrain = demoTerrain();
    const cells = groundDetailCells(terrain);
    assert.equal(cells.length, terrain.cols * terrain.rows * 4);
    for (let i = 0; i < terrain.cols * terrain.rows; i++) {
      const row = detailStrengths(terrain, i);
      assert.deepEqual(
        row,
        i === 15 ? SEABED_DETAIL.ROCK_STRENGTH : SEABED_DETAIL.STRENGTH[terrain.biomes[i] as Biome]
      );
      const stored = [0, 1, 2, 3].map((k) => (cells[i * 4 + k]! / 255) * STRENGTH_SCALE);
      for (let k = 0; k < 4; k++) {
        assert.ok(stored[k]! <= row[k]! + 1e-12, `cell ${i} stores more than its strength`);
        assert.ok(row[k]! - stored[k]! < STRENGTH_SCALE / 255, `cell ${i} lost a step`);
      }
      assert.ok(sum(stored) <= SEABED_DETAIL.MAX_SUM + 1e-9);
    }
  });

  it('patches a ground delta exactly as a rebuild would, and touches nothing else', () => {
    const terrain = demoTerrain();
    const cells = groundDetailCells(terrain);
    const before = cells.slice();
    const changed = demoTerrain();
    changed.ceiling[8] = 3000; // a span collapses into rock
    changed.biomes[9] = Biome.ThermalVein;
    patchGroundDetailCells(cells, changed, { col0: 2, row0: 1, col1: 3, row1: 1 });
    assert.deepEqual(cells, groundDetailCells(changed));
    for (let i = 0; i < terrain.cols * terrain.rows; i++) {
      if (i === 8 || i === 9) continue;
      assert.deepEqual(cells.subarray(i * 4, i * 4 + 4), before.subarray(i * 4, i * 4 + 4));
    }
  });

  it('calls an open Thermal Vein basalt, and no other floor (#2227)', () => {
    const terrain = demoTerrain();
    terrain.ceiling[7] = 3000; // a Thermal Vein cell under solid rock
    const basalt = groundBasaltCells(terrain);
    assert.equal(terrain.biomes[7], Biome.ThermalVein);
    for (let i = 0; i < terrain.cols * terrain.rows; i++) {
      const open = terrain.biomes[i] === Biome.ThermalVein && i !== 7;
      assert.equal(basalt[i], open ? 255 : 0, `cell ${i}`);
    }
  });

  it('patches the basalt with the same delta, exactly as a rebuild would', () => {
    const terrain = demoTerrain();
    const basalt = groundBasaltCells(terrain);
    const changed = demoTerrain();
    changed.ceiling[13] = 3000; // a Thermal Vein cell collapses into rock
    changed.biomes[14] = Biome.ThermalVein;
    patchGroundBasaltCells(basalt, changed, { col0: 1, row0: 2, col1: 2, row1: 2 });
    assert.deepEqual(basalt, groundBasaltCells(changed));
    assert.deepEqual([basalt[13], basalt[14]], [0, 255]);
  });

  it('is linear data the GPU blends between cell centres, with no mipmaps', () => {
    const terrain = demoTerrain();
    for (const [texture, format] of [
      [groundDetailTexture(terrain, groundDetailCells(terrain)), RGBAFormat],
      [groundBasaltTexture(terrain, groundBasaltCells(terrain)), RedFormat],
    ] as const) {
      assert.equal(texture.image.width, terrain.cols);
      assert.equal(texture.image.height, terrain.rows);
      assert.equal(texture.format, format);
      assert.equal(texture.type, UnsignedByteType);
      assert.equal(texture.magFilter, LinearFilter);
      assert.equal(texture.minFilter, LinearFilter);
      assert.equal(texture.generateMipmaps, false);
      assert.equal(texture.colorSpace, NoColorSpace);
      assert.equal(texture.flipY, false);
      texture.dispose();
    }
  });
});

describe('the noise lattice', () => {
  it('is four independent channels of the same bytes on every client', () => {
    const a = groundNoisePixels();
    const b = groundNoisePixels();
    assert.deepEqual(a, b);
    assert.equal(a.length, NOISE_SIZE * NOISE_SIZE * 4);
    // Independent channels: no two correlate, and each spans the byte.
    const n = NOISE_SIZE * NOISE_SIZE;
    const mean = [0, 1, 2, 3].map((c) => {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += a[i * 4 + c]!;
      return sum / n;
    });
    for (let c = 0; c < 4; c++) assert.ok(Math.abs(mean[c]! - 127.5) < 4, `channel ${c} is biased`);
    for (let c = 0; c < 4; c++) {
      for (let d = c + 1; d < 4; d++) {
        let cov = 0;
        let vc = 0;
        let vd = 0;
        for (let i = 0; i < n; i++) {
          const x = a[i * 4 + c]! - mean[c]!;
          const y = a[i * 4 + d]! - mean[d]!;
          cov += x * y;
          vc += x * x;
          vd += y * y;
        }
        assert.ok(Math.abs(cov / Math.sqrt(vc * vd)) < 0.05, `channels ${c} and ${d} correlate`);
      }
    }
  });

  it('is one page-lifetime texture: linear, repeating, no mipmaps', () => {
    const texture = groundNoiseTexture();
    assert.equal(groundNoiseTexture(), texture, 'one texture a page, never one a match');
    assert.equal(texture.image.width, NOISE_SIZE);
    assert.equal(texture.wrapS, RepeatWrapping);
    assert.equal(texture.wrapT, RepeatWrapping);
    assert.equal(texture.magFilter, LinearFilter);
    assert.equal(texture.minFilter, LinearFilter);
    assert.equal(texture.generateMipmaps, false);
    assert.equal(texture.colorSpace, NoColorSpace);
  });
});

describe('the silt detail shader', () => {
  const terrain = demoTerrain();
  const material = new MeshBasicMaterial({ vertexColors: true });
  const surveyCells = surveyCellTexture(terrain, surveyCellClasses(terrain));
  installSurveyInk(material, terrain, surveyCells);
  const texture = groundDetailTexture(terrain, groundDetailCells(terrain));
  installGroundDetail(material, terrain, texture);
  const shader = compile(material);
  const fragment = shader.fragmentShader;

  it('chains the survey ink, keeps its cells, and keys itself apart', () => {
    assert.equal(material.customProgramCacheKey(), 'survey-ink:seabed-detail-5');
    assert.equal((shader.uniforms.uSurveyCells as { value: unknown }).value, surveyCells);
    assert.equal((shader.uniforms.uGroundDetail as { value: unknown }).value, texture);
    assert.deepEqual((shader.uniforms.uGroundDetailSize as { value: unknown }).value, [1500, 1250]);
    assert.equal((shader.uniforms.uGroundNoise as { value: unknown }).value, groundNoiseTexture());
    assert.deepEqual(
      (shader.uniforms.uDuneSource as { value: unknown }).value,
      duneSource(null, terrain)
    );
  });

  it('lays dunes and ripples on the distance from the source, not on a map axis (#1560)', () => {
    const flat = fragment.replace(/\s+/g, ' ');
    assert.ok(flat.includes('vec2 gFrom = gp - uDuneSource;'));
    assert.ok(flat.includes(`float gCycle = gReach / ${SEABED_DETAIL.DUNE_M}.0 + gWarp;`));
    assert.match(flat, /float gRCycle = \(gReach \+ gWarp/);
    assert.doesNotMatch(flat, /gp\.y \//, 'a crest still runs along the map x axis');
  });

  it("stretches the scours along the flow at the map's centre, one frame a map (#1573)", () => {
    const flat = fragment.replace(/\s+/g, ' ');
    assert.ok(flat.includes('vec2 gFlow = normalize(0.5 * uGroundDetailSize - uDuneSource);'));
    assert.ok(flat.includes('vec2 gDown = vec2(gp.x * gFlow.y - gp.y * gFlow.x, dot(gp, gFlow));'));
    assert.match(flat, /\(gDown \/ vec2\(/, 'the scours are stretched off the flow frame');
  });

  it('turns the scours down the Rift and leaves them north–south elsewhere (#1573)', () => {
    // The shader's gFlow, for each catalogue map and the fallback: the doc
    // says the Rift's run east–west and the other two's north–south.
    const flow = (id: string | null, widthM: number, heightM: number) => {
      const [sx, sy] = duneSource(id, { cols: widthM / 250, rows: heightM / 250, cellM: 250 });
      const [x, y] = [widthM / 2 - sx, heightM / 2 - sy];
      return [x / Math.hypot(x, y), y / Math.hypot(x, y)];
    };
    const near = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!) < 1e-12;
    for (const map of MAP_HEADERS) {
      const expected = map.id === 'abyssal-rift-corridor' ? [1, 0] : [0, 1];
      assert.ok(near(flow(map.id, map.widthM, map.heightM), expected), map.id);
    }
    assert.ok(near(flow(null, 5000, 3000), [0, 1]), 'a mission map keeps them north–south');
  });

  it('shades after the bake and the veil, before the ink and the fog', () => {
    const colour = fragment.indexOf('#include <color_fragment>');
    const detail = fragment.indexOf(
      'diffuseColor.rgb = surveyDecode(surveyEncode(diffuseColor.rgb) * gGain)'
    );
    const ink = fragment.indexOf('diffuseColor.rgb = surveyDecode( mix(');
    const fog = fragment.indexOf('#include <fog_fragment>');
    assert.ok(colour > 0 && detail > colour, 'the detail must follow the bake and vertex colour');
    assert.ok(ink > detail, 'the ink must be drawn over the detail');
    assert.ok(fog > ink, 'the fog must still fade both');
  });

  it('moves all three channels by one gain, capped, and fades with distance', () => {
    // The clamp is the structural half of the dark bound: no term past 1 either
    // way. The min is the lift's cap.
    assert.match(
      fragment,
      /vec4 gTerms = clamp\(vec4\(gDune, gRipple, gScour, gGrain\), -1\.0, 1\.0\);/
    );
    const cap = fragment.match(
      /float gGain = min\(1\.0 - gFade \* dot\(gStrength, gTerms\), ([0-9.]+)\);/
    );
    assert.ok(cap !== null, 'the gain has lost its cap');
    assert.ok(Math.abs(Number(cap[1]) - (1 + DETAIL_LIFT)) < 1e-12, `the cap is ${cap[1]}`);
    // Scaled in encoded space, as the bake scales its bytes: RELIEF_DEPTH's units.
    assert.match(fragment, /surveyDecode\(surveyEncode\(diffuseColor\.rgb\) \* gGain\)/);
    const [near, far] = SEABED_DETAIL.FADE_M_PER_PX;
    assert.match(fragment, new RegExp(`smoothstep\\(${near}\\.0, ${far}\\.0, gMpp\\)`));
    for (const term of ['gDune', 'gRipple', 'gScour', 'gGrain']) {
      assert.match(fragment, new RegExp(`float ${term} =`), `${term} is never computed`);
    }
    assert.match(fragment, /float gDune = clamp\(/, 'the dune term must stay in [-1, 1]');
    assert.ok(
      fragment.includes(`gDune = gDune < 0.0 ? ${DUNE_LIT_SCALE} * gDune : gDune;`),
      "the dune's lit side has lost its scale"
    );
    const flat = fragment.replace(/\s+/g, ' ');
    for (const centre of [RIPPLE_MEAN, SCOUR_MEAN, ...GRAIN_MEAN]) {
      assert.ok(flat.includes(`- ${centre}`), `the centre ${centre} is not subtracted`);
    }
  });

  it('hashes nothing, fetches seven times, and takes derivatives before any branch', () => {
    // The lattice is a texture of propHash bytes. A shader hash either loses
    // bits at map coordinates (a sine) or costs the named GPU a millisecond
    // (integer multiplies, the first cut), so neither may come back.
    const main = fragment.slice(fragment.indexOf('vec2 gp = vSurveyXZ;'));
    assert.doesNotMatch(fragment, /\buint\b|\buvec2\b|43758/);
    assert.doesNotMatch(main.slice(0, main.indexOf('float gGain')), /\bsin\(dot/);
    const detail = main.slice(0, main.indexOf('diffuseColor.rgb = surveyDecode'));
    const fetches = (detail.match(/texture2D\(|groundNoise\(/g) ?? []).length;
    assert.ok(fetches <= 7, `${fetches} fetches a fragment, past seven`);
    const branch = main.search(/\?|\bif\b/);
    for (const derivative of ['dFdx(gp)', 'dFdy(gp)', 'dFdx(gWarp)', 'dFdy(gWarp)']) {
      const at = main.indexOf(derivative);
      assert.ok(
        at > 0 && at < branch,
        `${derivative}: derivatives in non-uniform flow are undefined`
      );
    }
  });

  it('leaves the material unlit and its other hooks in place', () => {
    assert.equal(material.type, 'MeshBasicMaterial');
    assert.match(shader.vertexShader, /vSurveyXZ = /);
    assert.match(shader.vertexShader, /#include <color_vertex>/);
  });
});

describe('the silt detail as relief, on the lit ground (#1801, #2227)', () => {
  // docs/art-direction.md, "What is built at High": at High the lit ground
  // takes the silt as relief under the Lid's glow, not as the hillshade Low
  // paints, and "Long ridges and cracked basalt" gives that relief its shape.
  const { RIDGE, CRACK, GROUND } = HIGH_GRAPHICS;
  const terrain = demoTerrain();
  const basalt = groundBasaltTexture(terrain, groundBasaltCells(terrain));
  const build = (lit: boolean) => {
    const material = new MeshBasicMaterial({ vertexColors: true });
    installSurveyInk(material, terrain, surveyCellTexture(terrain, surveyCellClasses(terrain)));
    const texture = groundDetailTexture(terrain, groundDetailCells(terrain));
    if (lit) installGroundDetail(material, terrain, texture, duneSource(null, terrain), basalt);
    else installGroundDetail(material, terrain, texture);
    const shader = compile(material);
    return { material, uniforms: shader.uniforms, fragment: shader.fragmentShader };
  };
  const relief = build(true);
  const paint = build(false);
  // The relief's own lines: from its first hollow to the albedo it leaves.
  const tail = relief.fragment.slice(
    relief.fragment.indexOf('float gFoot'),
    relief.fragment.indexOf('* gGain);') + 9
  );
  const flat = tail.replace(/\s+/g, ' ');
  const glsl = (value: number) => (Number.isInteger(value) ? `${value}.0` : `${value}`);

  it('keys itself apart, and leaves the painted layer’s program alone', () => {
    // Low is High's control and does not move: nothing of the relief's, and
    // none of its numbers, is in the program Low draws.
    assert.equal(relief.material.customProgramCacheKey(), 'survey-ink:seabed-detail-5-relief-3');
    assert.equal(paint.material.customProgramCacheKey(), 'survey-ink:seabed-detail-5');
    assert.equal((relief.uniforms.uGroundBasalt as { value: unknown }).value, basalt);
    assert.equal(paint.uniforms.uGroundBasalt, undefined);
    assert.doesNotMatch(
      paint.fragment,
      /echoesLitSky|basalt|gRidge|gCrack|texelFetch\(uGroundNoise/i
    );
    assert.ok(paint.fragment.includes('dot(gStrength, gTerms)'), 'and paints all four terms');
    assert.ok(paint.fragment.includes(`gReach / ${glsl(SEABED_DETAIL.DUNE_M)} + gWarp`));
    assert.ok(relief.fragment.includes(`gReach / ${glsl(RIDGE.SPACING_M)} + gWarp`));
  });

  it('hands the light a share of the water above, from the hollows alone', () => {
    // A ridge's foot over the dunes, a ripple's lee, a scour and a crack,
    // through one falloff.
    assert.ok(
      flat.includes(
        'dot(gStrength.rgb, vec3(gSiltHollow, gRippleHollow, gScourHollow)) + gCrackHollow,'
      ),
      'the grain is no hollow'
    );
    assert.ok(
      flat.includes(`echoesLitSky = exp(-${glsl(GROUND.HOLLOW)} * gFade * gHollow);`),
      'and fades with the layer'
    );
  });

  it('never lifts: no hollow is negative, so the share is at most 1', () => {
    // A crest and the middle of a plate then take what level ground takes, and
    // the brightest ground the Lid lights is still the bake's
    // (test/litGround.test.ts). The scour's centre is added back, so its
    // hollow is the smoothstep's own, from 0.
    assert.ok(flat.includes(`gQuiet) * (gScour + ${glsl(SCOUR_MEAN)})`));
    assert.match(flat, /\? sin\(PI \* \(gR - [0-9.]+\) \/ [0-9.]+\) : 0\.0\)/);
    assert.ok(flat.includes('float gFoot = clamp(1.0 - gProfile, 0.0, 1.0);'));
    const { DEPTH, LIP, DUNES, SCOUR } = RIDGE;
    for (const share of [GROUND.HOLLOW, DEPTH, LIP, DUNES, SCOUR, CRACK.DEPTH, CRACK.EDGE])
      assert.ok(share > 0);
    assert.ok(RIDGE.SKIRT >= 0 && RIDGE.SKIRT <= 1, 'the ridge is a mix of two powers of its foot');
  });

  it('stays inside the layer’s cap on every ground, and its silt no deeper than before', () => {
    // art-direction.md, "Silt detail": no row passes MAX_SUM. The relief's
    // rows are Low's strengths, its scour a share of Low's, and basalt has
    // its cracks besides. And a ridge is nowhere deeper than a dune's trough
    // was at the same height up its slope, nor a ridge and a dune together
    // than a dune's trough at its foot.
    for (const share of [RIDGE.SCOUR, RIDGE.DEPTH, RIDGE.DUNES]) assert.ok(share <= 1);
    const ridgeAt = (foot: number) =>
      RIDGE.DEPTH * ((1 - RIDGE.SKIRT) * foot ** RIDGE.LIP + RIDGE.SKIRT * foot ** 2);
    for (let foot = 0; foot <= 1; foot += 0.01) {
      const ridge = ridgeAt(foot);
      assert.ok(ridge <= foot ** 2 + 1e-12, `a ridge ${ridge} deep at ${foot}`);
    }
    const both = ridgeAt(1) + (1 - ridgeAt(1)) * RIDGE.DUNES;
    assert.ok(both <= 1, `a dune's foot in a ridge's, ${both} of a dune's old trough`);
    for (const [name, row] of Object.entries(SEABED_DETAIL.STRENGTH)) {
      const cracks = Number(name) === Biome.ThermalVein ? CRACK.DEPTH + CRACK.EDGE : 0;
      const darkest = row[0] + row[1] + RIDGE.SCOUR * row[2] + row[3] + cracks;
      assert.ok(
        darkest <= SEABED_DETAIL.MAX_SUM + 1e-9,
        `${Biome[Number(name)]} darkens by ${darkest.toFixed(3)}`
      );
    }
  });

  it('lays Low’s dunes between the ridges, shallower than a ridge (#2247)', () => {
    // "Between them lie the old dunes, at 0.45 of their depth." The wave is
    // Low's own, spacing, meander, lee and fading patches, and the ridge takes
    // its share of the hollow first.
    const { DUNE_M, DUNE_LEE, MEANDER_CYCLES, MEANDER_FINE_CYCLES } = SEABED_DETAIL;
    assert.ok(
      flat.includes(
        `fract(gReach / ${glsl(DUNE_M)} + ${glsl(MEANDER_CYCLES)} * gN1.r + ` +
          `${glsl(MEANDER_FINE_CYCLES)} * gN2.r);`
      ),
      'the dunes’ own spacing and meander'
    );
    const stoss = glsl(1 - DUNE_LEE);
    assert.ok(
      flat.includes(
        `float gDuneFoot = 1.0 - (gDuneT < ${stoss} ? smoothstep(0.0, ${stoss}, gDuneT) : ` +
          `1.0 - smoothstep(${stoss}, 1.0, gDuneT));`
      ),
      'and their lee'
    );
    assert.ok(
      flat.includes(`gDuneHollow = ${glsl(RIDGE.DUNES)} * gPatch * gDuneFoot * gDuneFoot;`)
    );
    assert.ok(
      flat.includes('gSiltHollow = gRidgeHollow + (1.0 - gRidgeHollow) * gDuneHollow;'),
      'never more than the two apart, nor than a whole trough'
    );
    assert.ok(flat.includes(`gRidgeHollow = ${glsl(RIDGE.DEPTH)} * smoothstep(`));
    assert.ok(RIDGE.DUNES < RIDGE.DEPTH, 'a ridge stands out of the swell');
  });

  it('holds that cap where two floors blend, as well as on each alone', () => {
    // A cell's strengths blend into its neighbour's, and a crack stands whole
    // on basalt the silt still half covers. A ridge's foot in a scour there
    // asked for more than the cap, so the program ends on the cap itself, less
    // the grain that is painted beside the hollow.
    const held =
      /float gHollow = min\( dot\([^;]+ \+ gCrackHollow, ([0-9.]+) - gStrength\.a\);/.exec(flat);
    assert.ok(held, 'the sum is held to the cap less the grain');
    assert.equal(Number(held[1]), SEABED_DETAIL.MAX_SUM);
    assert.equal(flat.match(/\bgHollow\b/g)!.length, 2, 'written once, and read by the falloff');
  });

  it('quiets the scours of silt and basalt, and leaves rock as it was', () => {
    // "It keeps a quarter of its scours ... Rock ... keeps its scours whole."
    const least = /gQuiet = min\(1\.0, gStrength\.r \/ ([0-9.]+) \+ gBasalt\);/.exec(flat);
    assert.ok(least, 'what a floor drifts, or its basalt, is what quiets it');
    assert.ok(flat.includes(`mix(1.0, ${glsl(RIDGE.SCOUR)}, gQuiet)`));
    const quiet = (drift: number, basalt: number) => Math.min(1, drift / Number(least[1]) + basalt);
    for (const [name, row] of Object.entries(SEABED_DETAIL.STRENGTH)) {
      const vein = Number(name) === Biome.ThermalVein;
      assert.equal(quiet(row[0], vein ? 1 : 0), 1, `${Biome[Number(name)]} is quiet`);
    }
    assert.equal(quiet(SEABED_DETAIL.ROCK_STRENGTH[0], 0), 0, 'rock is not');
  });

  it('draws with the numbers its section prints', () => {
    // TUNABLE until a frame is accepted, and printed meanwhile: a number moved
    // in one place alone is a disagreement, whatever its tag.
    const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
    const start = doc.indexOf('#### Long ridges and cracked basalt');
    const section = doc.slice(start, doc.indexOf('#### A mark on the lit world', start));
    const printed = Object.fromEntries(
      [...section.matchAll(/^\| .+ \| `(RIDGE|CRACK)\.([A-Z_]+)` \| ([0-9., ]+) \|$/gm)].map(
        ([, block, key, value]) => [`${block}.${key}`, value!.split(',').map(Number)]
      )
    );
    const held = Object.fromEntries(
      Object.entries({ RIDGE, CRACK }).flatMap(([block, numbers]) =>
        Object.entries(numbers).map(([key, value]) => [`${block}.${key}`, [value].flat()])
      )
    );
    assert.deepEqual(printed, held);
  });

  it('stands no light in a quarter: the relief reads no heading', () => {
    // art-direction.md limit 1: "No sun below the Lid". Low's hillshade turns
    // a face from the key light; the relief's hollows read no heading at all.
    assert.ok(relief.fragment.includes('vec2 gLight ='), 'the painted terms above still do');
    assert.doesNotMatch(tail, /gLight|gAway|gDune\b|gRipple\b/);
  });

  it('paints the grain alone into the albedo, under the lift’s cap', () => {
    // The grain is the silt's own colour, not relief.
    const gain =
      /float gGain = min\(1\.0 - gFade \* gStrength\.a \* clamp\(gGrain, -1\.0, 1\.0\), ([0-9.]+)\);/.exec(
        tail
      );
    assert.ok(gain, 'the grain’s gain');
    assert.ok(Math.abs(Number(gain[1]) - (1 + DETAIL_LIFT)) < 1e-9);
    assert.match(tail, /surveyDecode\(surveyEncode\(diffuseColor\.rgb\) \* gGain\)/);
  });

  it('keeps every ridge on the map’s current, as the dunes are (#1560)', () => {
    // The crests are arcs about the same source, so the floor still never
    // says the water runs the other way: one wave under both programs.
    const wave = (text: string) =>
      text.slice(text.indexOf('vec2 gFrom ='), text.indexOf('float gCycle ='));
    assert.equal(wave(relief.fragment), wave(paint.fragment));
    assert.ok(RIDGE.SPACING_M > 2 * SEABED_DETAIL.DUNE_M, 'a few long ridges, not even dunes');
  });

  // Every catalogue map and a mission's, each with its own current's source,
  // and how far a wave is carried off its arc there, in its own spacings.
  const lattice = groundNoisePixels();
  const [red, green] = [latticeNoise(lattice, 0), latticeNoise(lattice, 1)];
  const { MEANDER_M, MEANDER_FINE_M } = SEABED_DETAIL;
  const maps = [...MAP_HEADERS, { id: 'a-mission-map', widthM: 8000, heightM: 8000 }].map(
    ({ id, widthM, heightM }) => {
      const grid = { cols: widthM / 250, rows: heightM / 250, cellM: 250 };
      return { id, widthM, heightM, source: duneSource(id, grid) };
    }
  );
  const meander =
    ([coarse, fine]: readonly number[]) =>
    (x: number, y: number) =>
      coarse! * red(x / MEANDER_M, y / MEANDER_M) +
      fine! * red(x / MEANDER_FINE_M + 37, y / MEANDER_FINE_M + 37);
  const dunesMeander = [SEABED_DETAIL.MEANDER_CYCLES, SEABED_DETAIL.MEANDER_FINE_CYCLES];

  it('runs the middle ridge longer than the middle dune ran, and ends it', () => {
    // "The middle ridge runs 1.3 to 1.5 km at half its strength or more, where
    // the middle dune's crest ran 0.9 to 1.0." Every crest is walked across
    // its map, and a run is as far as it goes at that strength.
    const [starts, whole] = RIDGE.FADE;
    assert.ok(
      flat.includes(
        `groundNoise(vec2(gDown.x / ${glsl(RIDGE.RUN_M)}, floor(gCycle + ${glsl(RIDGE.LEE)}))).g`
      ),
      'one row of the lattice a ridge, read across the current'
    );
    assert.ok(flat.includes(`smoothstep(${glsl(starts)}, ${glsl(whole)}, gRun)`));
    type Stands = (x: number, y: number, crest: number, across: number) => boolean;
    const walk = (
      map: (typeof maps)[number],
      spacingM: number,
      warp: (x: number, y: number) => number,
      stands: Stands
    ) => {
      const [sx, sy] = map.source;
      const [mx, my] = [map.widthM / 2 - sx, map.heightM / 2 - sy];
      const centreM = Math.hypot(mx, my);
      const crests = new Map<number, { step: number; x: number; y: number; on: boolean }[]>();
      const stepM = 25;
      const reachM = Math.hypot(map.widthM, map.heightM);
      // Rays from the source: along one the phase only grows (the ring test,
      // below), so it meets each crest once.
      for (let step = Math.ceil(-reachM / stepM); step * stepM < reachM; step++) {
        const turn = (step * stepM) / centreM;
        const ux = (mx * Math.cos(turn) - my * Math.sin(turn)) / centreM;
        const uy = (mx * Math.sin(turn) + my * Math.cos(turn)) / centreM;
        let last: number | null = null;
        for (let r = Math.max(stepM, centreM - reachM / 2); r < centreM + reachM / 2; r += stepM) {
          const [x, y] = [sx + r * ux, sy + r * uy];
          if (x < 0 || y < 0 || x > map.widthM || y > map.heightM) {
            last = null;
            continue;
          }
          const crest = Math.floor(r / spacingM + warp(x, y));
          if (last !== null && crest > last) {
            const on = stands(x, y, crest, (x * my - y * mx) / centreM);
            if (!crests.has(crest)) crests.set(crest, []);
            crests.get(crest)!.push({ step, x, y, on });
          }
          last = crest;
        }
      }
      const runs: number[] = [];
      let [onM, allM] = [0, 0];
      for (const points of crests.values()) {
        let run = 0;
        points.forEach((point, i) => {
          const next = points[i + 1];
          const joined = next !== undefined && next.step === point.step + 1;
          const lengthM = joined ? Math.hypot(next.x - point.x, next.y - point.y) : 0;
          allM += lengthM;
          if (point.on) {
            onM += lengthM;
            run += lengthM;
          }
          if (run > 0 && (!joined || !next.on)) {
            runs.push(run);
            run = 0;
          }
        });
      }
      runs.sort((a, b) => a - b);
      return { median: runs[Math.floor(runs.length / 2)]!, on: onM / allM };
    };
    for (const map of maps) {
      const ridges = walk(
        map,
        RIDGE.SPACING_M,
        meander(RIDGE.MEANDER),
        (_x, _y, crest, across) => green(across / RIDGE.RUN_M, crest) >= (starts + whole) / 2
      );
      const dunes = walk(map, SEABED_DETAIL.DUNE_M, meander(dunesMeander), (x, y) => {
        const { PATCH_FLOOR } = SEABED_DETAIL;
        return PATCH_FLOOR + (1 - PATCH_FLOOR) * green(x / MEANDER_M, y / MEANDER_M) >= 0.5;
      });
      const said = `${map.id}: ridges run ${ridges.median.toFixed(0)} m, dunes ${dunes.median.toFixed(0)}`;
      assert.ok(ridges.median > 1.3 * dunes.median, said);
      assert.ok(
        ridges.on > 0.4 && ridges.on < 0.75,
        `${map.id}: ${ridges.on.toFixed(2)} of a crest`
      );
    }
  });

  it('never bends a crest back into a ring, by about the margin the dunes keep', () => {
    // A crest is a line of one phase, and closes only where the phase stops
    // growing down-current. The meander is what can stop it, so its slope
    // against the wave's is read.
    const least = (spacingM: number, warp: (x: number, y: number) => number) => {
      let slowest = Infinity;
      for (const map of maps) {
        const [sx, sy] = map.source;
        for (let y = 10; y < map.heightM; y += 20) {
          for (let x = 10; x < map.widthM; x += 20) {
            const reach = Math.hypot(x - sx, y - sy);
            const [ux, uy] = [(x - sx) / reach, (y - sy) / reach];
            // The phase gained over a metre down-current, as a share of the
            // plain wave's.
            const gained = warp(x + ux / 2, y + uy / 2) - warp(x - ux / 2, y - uy / 2);
            slowest = Math.min(slowest, 1 + spacingM * gained);
          }
        }
      }
      return slowest;
    };
    const ridges = least(RIDGE.SPACING_M, meander(RIDGE.MEANDER));
    const dunes = least(SEABED_DETAIL.DUNE_M, meander(dunesMeander));
    assert.ok(dunes > 0.3, `the dunes grow at ${dunes.toFixed(2)} of the plain wave`);
    assert.ok(ridges >= dunes - 0.02, `the ridges at ${ridges.toFixed(2)}, the dunes ${dunes}`);
  });

  it('spends two fetches more than the painted layer, and nine where the ground cracks', () => {
    // A ridge's own field, and where the floor is basalt.
    const fetches = (s: string) => (s.match(/texture2D\(|groundNoise\(/g) ?? []).length;
    assert.equal(fetches(relief.fragment), fetches(paint.fragment) + 2);
    // The plates' nine come off the same lattice, inside the one branch the
    // silt never enters, and take no derivative there.
    assert.equal((relief.fragment.match(/texelFetch\(uGroundNoise/g) ?? []).length, 1);
    const [from, to] = ['vec2 basaltCrack(', 'float nearest ='].map((s) =>
      relief.fragment.indexOf(s)
    );
    assert.ok(from! >= 0 && to! > from!, 'the loop that fetches ends before the one that asks');
    const plates = relief.fragment.slice(from, to);
    assert.match(plates, /k < 9; k\+\+\) \{\s+vec2 beside[\s\S]*texelFetch\(uGroundNoise/);
    const branch = tail.slice(tail.indexOf('if (gBasalt'), tail.indexOf('float gHollow ='));
    assert.ok(branch.includes('basaltCrack('));
    assert.doesNotMatch(branch, /dFdx|dFdy|fwidth|texture2D|groundNoise/);
  });
});

describe('the plates a Thermal Vein cracks into (#2227)', () => {
  const { JITTER, HALF_M, MEET, PLATE_M } = HIGH_GRAPHICS.CRACK;
  const pixels = groundNoisePixels();
  /**
   * The shader's `basaltCrack` at a point, in plates, looking `reach` cells
   * out: how far the nearest crack is, and half that crack's width here.
   */
  const crackAt = (x: number, y: number, reach: number) => {
    const [cx, cy] = [Math.floor(x), Math.floor(y)];
    const middles: { x: number; y: number; off: number; number: number }[] = [];
    for (let j = -reach; j <= reach; j++) {
      for (let i = -reach; i <= reach; i++) {
        const at = (n: number) => ((n % NOISE_SIZE) + NOISE_SIZE) % NOISE_SIZE;
        const texel = (at(cy + j) * NOISE_SIZE + at(cx + i)) * 4;
        const mx = cx + i + (1 - JITTER) / 2 + (JITTER * pixels[texel]!) / 255;
        const my = cy + j + (1 - JITTER) / 2 + (JITTER * pixels[texel + 1]!) / 255;
        const number = pixels[texel + 2]! / 255;
        middles.push({ x: mx, y: my, off: Math.hypot(mx - x, my - y), number });
      }
    }
    const home = middles.reduce((a, b) => (b.off < a.off ? b : a));
    // The shader's second loop: every border with `home`, and what each has
    // to say about the width.
    let near = Infinity;
    let [sum, said] = [0, 0];
    for (const m of middles) {
      if (m === home) continue;
      const away = (m.off ** 2 - home.off ** 2) / 2 / Math.hypot(m.x - home.x, m.y - home.y);
      const say = Math.max(1 / Math.max(away, 1e-4) - 1 / MEET, 0) ** 2;
      sum += say * ((m.number + home.number) % 1);
      said += say;
      near = Math.min(near, away);
    }
    const number = sum / Math.max(said, 1e-6);
    return { near, half: (HALF_M[0] + (HALF_M[1] - HALF_M[0]) * number ** 2) / PLATE_M };
  };

  it('holds every plate beside a crack inside the nine the shader reads', () => {
    // A point's own plate has its middle in the point's own cell or nearer,
    // so no further than that cell's far corner of the jitter; a crack stands
    // as far from both its plates, and is half as wide as HALF_M's widest.
    // Every middle closer than the window's near edge is inside the window.
    const farthest = (Math.SQRT2 * (1 + JITTER)) / 2 + HALF_M[1] / PLATE_M;
    const window = 1 + (1 - JITTER) / 2;
    assert.ok(farthest <= window, `a plate ${farthest.toFixed(3)} off, the window ${window}`);
  });

  it('draws the cracks a wider search would, over the lattice it is given', () => {
    // The arithmetic above, on the bytes: wherever a crack is drawn, nine
    // middles and forty-nine agree on how far off it is.
    let cracked = 0;
    for (let k = 0; k < 40000; k++) {
      const x = ((k * 0.7548776662466927) % 1) * NOISE_SIZE;
      const y = ((k * 0.5698402909980532) % 1) * NOISE_SIZE;
      const { near } = crackAt(x, y, 1);
      if (near > HALF_M[1] / PLATE_M) continue;
      cracked++;
      assert.ok(Math.abs(near - crackAt(x, y, 3).near) < 1e-9, `at ${x}, ${y}`);
    }
    assert.ok(cracked > 4000, `only ${cracked} points on a crack`);
  });

  it('never jumps a crack from one width to another', () => {
    // "A wide one narrows where it meets another." Ten kilometres of straight
    // line, 10 cm a step. Where the width moves fast inside a crack the step
    // is taken again in twenty: a slope spreads over them, a jump stays in one.
    const stepP = 0.1 / PLATE_M;
    let [cracked, fast] = [0, 0];
    for (let line = 0; line < 10; line++) {
      const turn = line * 2.399963;
      const [ux, uy] = [Math.cos(turn), Math.sin(turn)];
      const [x0, y0] = [(line * 13.7) % NOISE_SIZE, (line * 47.3) % NOISE_SIZE];
      const at = (p: number) => crackAt(x0 + p * ux, y0 + p * uy, 1);
      let last = at(0);
      for (let i = 1; i <= 10000; i++) {
        const here = at(i * stepP);
        const inside = here.near < here.half || last.near < last.half;
        const moved = Math.abs(here.half - last.half);
        if (inside) cracked++;
        if (inside && moved * PLATE_M > 0.4) {
          fast++;
          let most = 0;
          let before = last.half;
          for (let j = 1; j <= 20; j++) {
            const { half } = at((i - 1 + j / 20) * stepP);
            most = Math.max(most, Math.abs(half - before));
            before = half;
          }
          assert.ok(most < moved / 2, `${(moved * PLATE_M).toFixed(2)} m at once, line ${line}`);
        }
        last = here;
      }
    }
    assert.ok(cracked > 5000, `only ${cracked} steps on a crack`);
    assert.ok(fast > 0, 'and some of them where the width moves fast');
  });
});
