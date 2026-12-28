/**
 * The world's own light sources at the High graphics quality
 * (docs/art-direction.md, "Two layers, two laws": what the world layer may do
 * at High, and limits 2 to 4; #1801).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Color, DataUtils, FloatType, NearestFilter } from 'three';
import { Biome, HIGH_GRAPHICS } from '@echoes/shared';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import {
  PALETTES,
  setActivePalette,
  WORLD_LIGHT,
  type WorldLightFamily,
} from '../src/game/palette.ts';
import {
  lampLights,
  lightWindow,
  POOL_PX_PER_CELL,
  poolIrradiance,
  poolTexture,
  reefGlows,
  reefLights,
  relightPools,
  SOURCE_TEXELS_WIDE,
  sourceCells,
  sourceIrradiance,
  sourceReachM,
  VOLUME_STRIDE,
  volumeInstances,
  worldLightsOf,
  type SourceCells,
  type WorldLight,
  type WorldLightSite,
  type PoolImage,
} from '../src/game/worldLights.ts';

const flat = () => -100;

/** The sources a hull at a plan place reads, as hullLight.ts walks the texture. */
function readCell(cells: SourceCells, xM: number, zM: number): number[][] {
  const data = cells.texture.image.data as Float32Array;
  assert.equal(cells.texture.image.width, SOURCE_TEXELS_WIDE);
  const texel = (i: number): number[] => [...data.subarray(i * 4, i * 4 + 4)];
  const clamp = (v: number, last: number) =>
    Math.min(Math.max(Math.floor(v / cells.cellM), 0), last);
  const cell = clamp(zM, cells.rows - 1) * cells.cols + clamp(xM, cells.cols - 1);
  const [from, count] = texel(cell) as [number, number];
  return Array.from({ length: count }, (_, n) => [
    ...texel(from + 2 * n),
    ...texel(from + 2 * n + 1),
  ]);
}

describe('the world’s own lights at High (#1801)', () => {
  it('wears each family’s own token: the table’s five in the standard palette', () => {
    // style-neon-noir.md "World light": the five tokens, one a family.
    assert.deepEqual(WORLD_LIGHT, {
      vent: 0xe06a2b,
      flora: 0x2e8c74,
      crystal: 0x5b4a8c,
      ore: 0x7a5634,
      civic: 0xb8875a,
    });
  });

  it('stands its lights in the active palette’s tokens, at the same power (#1854)', () => {
    // style-neon-noir.md "Rule 5 in the colour-vision palettes": what pools
    // on the ground and scatters in the water is the palette's own token.
    const sites: WorldLightSite[] = [
      { family: 'vent', xM: 100, yM: 100 },
      { family: 'flora', xM: 900, yM: 100 },
      { family: 'crystal', xM: 100, yM: 900 },
      { family: 'ore', xM: 900, yM: 900 },
    ];
    const standard = worldLightsOf(sites, flat);
    try {
      setActivePalette('deuteranopia');
      const worn = worldLightsOf(sites, flat);
      assert.equal(worn.length, standard.length);
      for (const light of worn) {
        const spec = HIGH_GRAPHICS.WORLD_LIGHT[light.family];
        const token = new Color(PALETTES.deuteranopia.worldLight[light.family]);
        assert.ok(Math.abs(light.r - token.r * spec.POWER) < 1e-9, `${light.family} red`);
        assert.ok(Math.abs(light.b - token.b * spec.POWER) < 1e-9, `${light.family} blue`);
        const before = standard.find((other) => other.family === light.family)!;
        assert.notDeepEqual([light.r, light.g, light.b], [before.r, before.g, before.b]);
        // Only the hue: the palette's token keeps its luminance, so the light's does.
        const y = (l: { r: number; g: number; b: number }) =>
          0.2126 * l.r + 0.7152 * l.g + 0.0722 * l.b;
        assert.ok(Math.abs(y(light) / y(before) - 1) < 0.02, `${light.family} luminance`);
      }
    } finally {
      setActivePalette('standard');
    }
  });

  it('stands one light a site, its family’s height over the ground, in its token', () => {
    const [light] = worldLightsOf([{ family: 'flora', xM: 400, yM: 900 }], flat);
    assert.ok(light);
    const spec = HIGH_GRAPHICS.WORLD_LIGHT.flora;
    assert.deepEqual([light.x, light.y, light.z], [400, -100 + spec.HEIGHT_M, 900]);
    assert.equal(light.radiusM, spec.RADIUS_M);
    const token = new Color(WORLD_LIGHT.flora).multiplyScalar(spec.POWER);
    assert.ok(Math.abs(light.r - token.r) < 1e-9 && Math.abs(light.g - token.g) < 1e-9);
  });

  it('is a pure function of the sites: the same lights in any order, every time (limit 4)', () => {
    const sites: WorldLightSite[] = [];
    for (let i = 0; i < 40; i++) {
      sites.push({
        family: (['flora', 'vent', 'civic'] as const)[i % 3]!,
        xM: (i * 137) % 2000,
        yM: (i * 251) % 2000,
        scale: 0.8 + (i % 5) * 0.1,
      });
    }
    const forward = worldLightsOf(sites, flat);
    assert.deepEqual(worldLightsOf([...sites].reverse(), flat), forward);
    assert.deepEqual(worldLightsOf(sites, flat), forward);
  });

  it('lights a landmark’s lamps where they hang, two on a pier as two in one place (#2378)', () => {
    const { POWER, RADIUS_M, HEIGHT_M } = HIGH_GRAPHICS.WORLD_LIGHT.civic;
    // The arch's four: two on each pier, 45 m apart, the piers 400 m apart.
    const places = [-245, -200, 200, 245].map((x) => ({ x, y: -322, z: 80 }));
    const lights = lampLights(places);
    assert.deepEqual(
      lights.map(({ x, y, z }) => ({ x, y, z })),
      places,
      'at the glass, not over the ground'
    );
    const energy = ({ r, g, b }: WorldLight) => r + g + b;
    const token = new Color(WORLD_LIGHT.civic);
    const lamp = POWER * (token.r + token.g + token.b);
    const pier = energy(lights[0]!) + energy(lights[1]!);
    const [merged] = worldLightsOf(
      [0, 1].map((i) => ({ family: 'civic' as const, xM: 10 + i, yM: 10 })),
      flat
    );
    assert.ok(
      Math.abs(pier - energy(merged!)) < 1e-9,
      'a pier gives what a pair on the ground does'
    );
    assert.ok(pier < 2 * lamp && pier > lamp);
    for (const light of lights) {
      assert.deepEqual([light.radiusM, light.heightM], [RADIUS_M, HEIGHT_M]);
    }
    assert.ok(Math.abs(energy(lampLights([places[0]!])[0]!) - lamp) < 1e-9, 'one alone is a lamp');
    assert.deepEqual(lampLights([]), [], 'and a ruin has none');
  });

  it('merges a thicket into one brighter light, short of the sum, and caps the count', () => {
    const spec = HIGH_GRAPHICS.WORLD_LIGHT.flora;
    const near = (n: number): WorldLightSite[] =>
      Array.from({ length: n }, (_, i) => ({ family: 'flora', xM: 10 + i, yM: 10 }));
    const [one] = worldLightsOf(near(1), flat);
    const four = worldLightsOf(near(4), flat);
    assert.equal(four.length, 1, 'four stands inside half a radius are one light');
    assert.ok(Math.abs(four[0]!.g / one!.g - 2) < 1e-9, 'twice as bright, not four times');
    assert.ok(Math.abs(four[0]!.x - 11.5) < 1e-9, 'at their centroid');
    // Far more sites than the cap, a radius apart: the cap holds.
    const spread: WorldLightSite[] = Array.from({ length: 400 }, (_, i) => ({
      family: 'flora',
      xM: (i % 20) * spec.RADIUS_M,
      yM: Math.floor(i / 20) * spec.RADIUS_M,
    }));
    assert.equal(worldLightsOf(spread, flat).length, HIGH_GRAPHICS.WORLD_LIGHT.MAX);
  });

  it('spends the cap on each square’s best of each family, then on the brightest left (#2373)', () => {
    // A vent field with more than the cap's worth of bright stacks, and far
    // from it one lone plant, one ore bed and one crystal, each dimmer than any
    // of them. Brightest first alone kept the field and left all three dark.
    const { MAX, FAIR_M, vent } = HIGH_GRAPHICS.WORLD_LIGHT;
    const field = Array.from({ length: MAX * 2 }, (_, i) => ({
      family: 'vent' as const,
      xM: (i % 24) * vent.RADIUS_M,
      yM: Math.floor(i / 24) * vent.RADIUS_M,
      scale: 1.2,
    }));
    const lone = (['flora', 'ore', 'crystal'] as const).map((family, i) => ({
      family,
      xM: 12 * FAIR_M + i * 40,
      yM: 12 * FAIR_M,
      scale: 0.8,
    }));
    const lights = worldLightsOf([...field, ...lone], flat);
    assert.equal(lights.length, MAX, 'the premise: the cap still holds');
    for (const { family } of lone) {
      assert.equal(lights.filter((l) => l.family === family).length, 1, `${family} went dark`);
    }
    // The rest of the cap goes by brightness, wherever it stands. With half the
    // field dim, a dim source is kept only as its own square's one share.
    const half = field.map((site, i) => ({ ...site, scale: i % 24 < 12 ? 1.2 : 0.6 }));
    const dimmest = worldLightsOf([{ ...field[0]!, scale: 0.6 }], flat)[0]!.g * 1.01;
    const dim = worldLightsOf([...half, ...lone], flat).filter(
      (l) => l.family === 'vent' && l.g <= dimmest
    );
    const squares = dim.map((l) => `${Math.floor(l.x / FAIR_M)}:${Math.floor(l.z / FAIR_M)}`);
    assert.ok(dim.length > 0, 'the premise: some squares hold only dim ones');
    assert.equal(new Set(squares).size, dim.length, 'a second dim one outlasted a bright one');
    // Still listed brightest first, and under the cap nothing is dropped.
    const energy = lights.map((l) => l.r + l.g + l.b);
    assert.deepEqual(
      energy,
      [...energy].sort((a, b) => b - a)
    );
    assert.equal(worldLightsOf(lone, flat).length, 3);
  });

  it('pools on the ground: its power directly under it, nothing at its radius', () => {
    const [light] = worldLightsOf([{ family: 'vent', xM: 0, yM: 0 }], flat);
    assert.equal(poolIrradiance(light!, 0), 1, 'the family’s POWER is the level under the source');
    assert.equal(poolIrradiance(light!, light!.radiusM), 0);
    assert.equal(lightWindow(0, 100), 1);
    assert.equal(lightWindow(150, 100), 0);
    let last = Infinity;
    for (let d = 0; d <= light!.radiusM; d += 5) {
      const e = poolIrradiance(light!, d);
      assert.ok(e <= last, 'and falls the whole way out');
      last = e;
    }
  });

  it('bakes the pools to a plan texture, lit under a source and dark away from it', () => {
    const terrain: TerrainPayload = {
      cols: 4,
      rows: 4,
      cellM: 250,
      biomes: new Array(16).fill(Biome.KelpForest),
      floor: new Array(16).fill(400),
      ceiling: new Array(16).fill(0),
    };
    const lights = worldLightsOf([{ family: 'flora', xM: 500, yM: 500 }], flat);
    const texture = poolTexture(terrain, lights);
    assert.equal(texture.image.width, 4 * POOL_PX_PER_CELL);
    assert.equal(texture.flipY, false);
    const data = texture.image.data as Uint16Array;
    const green = (xM: number, yM: number) => {
      const mPerPx = 250 / POOL_PX_PER_CELL;
      const i = Math.floor(yM / mPerPx) * texture.image.width + Math.floor(xM / mPerPx);
      return DataUtils.fromHalfFloat(data[i * 4 + 1]!);
    };
    assert.ok(green(505, 505) > 0.5 * lights[0]!.g, 'lit under the source');
    assert.equal(green(900, 900), 0, 'dark past its radius');
    assert.ok(green(505, 505) > green(560, 505), 'and falling with distance');
    // No source, no light: the texture is black, not absent.
    const none = poolTexture(terrain, []).image.data as Uint16Array;
    assert.ok(none.every((v, i) => i % 4 === 3 || v === 0));
  });

  it('lays them again where a light came or went, to the bit what laying them all gives', () => {
    const terrain = { cols: 8, rows: 8, cellM: 250 } as TerrainPayload;
    const at = (sites: [WorldLightFamily, number, number][]) =>
      worldLightsOf(
        sites.map(([family, xM, yM]) => ({ family, xM, yM })),
        () => -300
      );
    // Thirty that stay, over one another; some that go and one that comes, one at the map's corner.
    const families = ['vent', 'flora', 'civic'] as const;
    const stay = Array.from({ length: 30 }, (_, i): [WorldLightFamily, number, number] => [
      families[i % 3]!,
      (i * 631) % 2000,
      (i * 1163) % 2000,
    ]);
    const was = at([...stay, ['civic', 960, 1030], ['flora', 300, 1500], ['vent', 4, 1996]]);
    const now = at([...stay, ['crystal', 700, 480]]);
    const [pools, before, after] = [was, was, now].map(
      (lights) => poolTexture(terrain, lights).image as PoolImage
    );
    const off = (wanted: PoolImage) => pools!.data.findIndex((half, i) => half !== wanted.data[i]);
    assert.notEqual(off(after!), -1, 'the premise');
    relightPools(pools!, terrain.cellM, was, now);
    assert.equal(off(after!), -1);
    relightPools(pools!, terrain.cellM, now, was);
    assert.equal(off(before!), -1, 'and back');
  });

  it('lays a light out for the volume pass: centre and reach, then colour', () => {
    const lights = worldLightsOf([{ family: 'civic', xM: 30, yM: 40 }], flat);
    const data = volumeInstances(lights);
    assert.equal(data.length, VOLUME_STRIDE);
    const l = lights[0]!;
    assert.deepEqual(
      [...data].map((v) => Number(v.toFixed(4))),
      [l.x, l.y, l.z, l.radiusM, l.r, l.g, l.b, 0].map((v) => Number(Math.fround(v).toFixed(4)))
    );
  });

  describe('holds what gathers in the water (#2366)', () => {
    // docs/art-direction.md, "The world's own sources light the world": what
    // the glows of one family would give at a source comes down to
    // `VOLUME_HOLD` of its sources, and nothing but the water is held.
    const { VOLUME_HOLD, flora } = HIGH_GRAPHICS.WORLD_LIGHT;
    const plant = (xM: number, scale = 1): WorldLightSite => ({
      family: 'flora',
      xM,
      yM: 30,
      scale,
    });
    /** Each light of a family, in the water, in that family's sources. */
    const levels = (
      sites: readonly WorldLightSite[],
      family: WorldLight['family'] = 'flora'
    ): number[] => {
      const lights = worldLightsOf(sites, flat);
      const data = volumeInstances(lights);
      const token = new Color(WORLD_LIGHT[family]);
      const one = (token.r + token.g + token.b) * HIGH_GRAPHICS.WORLD_LIGHT[family].POWER;
      return lights.flatMap((light, i) => {
        const at = i * VOLUME_STRIDE;
        return light.family === family
          ? [(data[at + 4]! + data[at + 5]! + data[at + 6]!) / one]
          : [];
      });
    };
    const close = (got: number, want: number, what: string) =>
      assert.ok(Math.abs(got - want) < 1e-4, `${what}: ${got} for ${want}`);

    it('leaves a lone plant its own light, and holds a grove’s heart to the limit', () => {
      close(levels([plant(30)])[0]!, 1, 'a lone plant');
      // A heart carries the light of the plants it stands for (`GROVE_LIT`).
      close(levels([plant(30, 2)])[0]!, Math.SQRT2, 'two plants’ worth, under the limit');
      close(levels([plant(30, 3)])[0]!, VOLUME_HOLD, 'three plants’ worth, over it');
    });

    it('shares the limit among glows that overlap, by how near they stand', () => {
      // Two apart by more than the reach do not meet.
      const apart = levels([plant(30), plant(30 + flora.RADIUS_M + 1)]);
      apart.forEach((level) => close(level, 1, 'a plant past the reach'));
      // A row of them half a reach apart: each has its two neighbours' light,
      // and the two at its ends have one's.
      const row = Array.from({ length: 9 }, (_, i) => plant(30 + (i * flora.RADIUS_M) / 2));
      const w = lightWindow(flora.RADIUS_M / 2, flora.RADIUS_M);
      assert.ok(1 + w > VOLUME_HOLD, 'the premise: even an end is over the limit');
      const held = levels(row);
      const lights = worldLightsOf(row, flat);
      lights.forEach((light, i) => {
        const end = light.x === row[0]!.xM || light.x === row.at(-1)!.xM;
        close(held[i]!, VOLUME_HOLD / (1 + (end ? 1 : 2) * w), `the plant at ${light.x} m`);
      });
      // So in the row's middle they give the limit together, and no more.
      const mid = lights.find((light) => light.x === row[4]!.xM)!;
      const together = lights.reduce(
        (sum, { x }, i) => sum + held[i]! * lightWindow(Math.abs(x - mid.x), flora.RADIUS_M),
        0
      );
      close(together, VOLUME_HOLD, 'the middle of the row');
    });

    it('holds each family against its own alone', () => {
      const vent: WorldLightSite = { family: 'vent', xM: 30, yM: 30 };
      close(levels([plant(30), vent])[0]!, 1, 'a plant beside a vent');
      close(levels([plant(30), vent], 'vent')[0]!, 1, 'the vent beside it');
    });

    it('leaves a field’s ore its whole glow, which a player finds the field by', () => {
      const beds = Array.from({ length: 6 }, (_, i): WorldLightSite => ({
        family: 'ore',
        xM: 30 + i * 40,
        yM: 30,
      }));
      const reach = HIGH_GRAPHICS.WORLD_LIGHT.ore.RADIUS_M;
      assert.ok(1 + 2 * lightWindow(40, reach) > VOLUME_HOLD, 'the premise: they gather');
      levels(beds, 'ore').forEach((level) => close(level, 1, 'a bed of ore'));
    });

    it('holds nothing but the water: the pools and the hulls take the lights as they stood', () => {
      const lights = worldLightsOf([plant(30, 3), plant(90, 3)], flat);
      const before = structuredClone(lights);
      volumeInstances(lights);
      assert.deepEqual(lights, before);
      const token = new Color(WORLD_LIGHT.flora);
      close(lights[0]!.g / (token.g * flora.POWER), Math.sqrt(3), 'a heart’s light on the ground');
    });
  });

  describe('lights a kelp wall’s face from the reef at its foot (#2368)', () => {
    // docs/art-direction.md, "Environmental Shapes": the tips of each growth
    // glow in the water by it, and a colony throws one wide light up the face.
    const { WALL_REEF, WORLD_LIGHT: family } = HIGH_GRAPHICS;
    const growth = (xM: number, reef: number, scale = 1): WorldLightSite => ({
      family: 'flora',
      xM,
      yM: 500,
      scale,
      reef,
    });
    const colony = [growth(500, 1.25, 2.4), growth(530, 0, 1.2), growth(560, 0)];
    const plants = Array.from({ length: family.MAX + 20 }, (_, i): WorldLightSite => ({
      family: 'flora',
      xM: 130 * i,
      yM: 4000,
    }));

    it('takes no light from the rest of the map, past the cap or under it', () => {
      assert.deepEqual(worldLightsOf([...colony, ...plants], flat), worldLightsOf(plants, flat));
      assert.deepEqual(worldLightsOf(colony, flat), []);
      assert.deepEqual([reefLights(plants, flat), reefGlows(plants, flat)], [[], []]);
    });

    it('throws one light a colony at its heart, by its size, past the wall’s top', () => {
      const lights = reefLights([...plants, ...colony], flat);
      assert.equal(lights.length, 1);
      const [light] = lights;
      const token = new Color(WORLD_LIGHT.flora);
      assert.ok(Math.abs(light!.g - token.g * WALL_REEF.POWER * 1.25) < 1e-6);
      assert.deepEqual(
        [light!.x, light!.y, light!.z],
        [500, -100 + WALL_REEF.STANDS_M, 500],
        'over the heart'
      );
      // The face is a cell across in plan, and the heart 45 m up it at least.
      assert.ok(poolIrradiance(light!, 250 - 45) > 0.03, 'the pool reaches the top of the face');
    });

    it('glows at every growth’s tips, off the slope it leans with', () => {
      const slope = (_: number, yM: number) => 0.75 * yM;
      const [heart, second] = reefGlows(colony, slope);
      const up = WALL_REEF.TIP_UP_M * 2.4;
      // A 3-4-5 slope that rises south: its normal leans a 0.6 north and 0.8 up.
      const off = [heart!.x - 500, heart!.y - slope(0, 500), heart!.z - 500];
      [0, 0.8 * up, -0.6 * up].forEach((want, i) => assert.ok(Math.abs(off[i]! - want) < 1e-6));
      assert.equal(heart!.radiusM, WALL_REEF.TIP_RADIUS_M * 2.4);
      assert.equal(second!.radiusM, WALL_REEF.TIP_RADIUS_M * 1.2);
      assert.equal(reefGlows(colony, slope).length, 3);
    });

    it('lights a wall from its vents in their own colour, and glows over each foot (#2455)', () => {
      const vents = colony.map((site) => ({ ...site, family: 'vent' as const }));
      const token = new Color(WORLD_LIGHT.vent);
      const [light, ...more] = reefLights(vents, flat);
      assert.equal(more.length, 0, 'one a group');
      const of = [light!.r / token.r, light!.g / token.g, light!.b / token.b];
      for (const share of of) assert.ok(Math.abs(share - WALL_REEF.POWER * 1.25) < 1e-4);
      // A chimney stands plumb on the slope a growth leans with.
      const slope = (_: number, yM: number) => 0.75 * yM;
      const [heart] = reefGlows(vents, slope);
      assert.deepEqual([heart!.x, heart!.z], [500, 500]);
      assert.ok(Math.abs(heart!.y - slope(0, 500) - WALL_REEF.TIP_UP_M * 2.4) < 1e-6);
      assert.ok(Math.abs(heart!.r - token.r * family.vent.POWER) < 1e-6);
    });

    it('holds a colony’s glows among themselves, and leaves a plant’s beside them alone', () => {
      const thicket = Array.from({ length: 6 }, (_, i) => growth(500 + 4 * i, i === 0 ? 1 : 0));
      const plant: WorldLightSite = { family: 'flora', xM: 510, yM: 500 };
      const lights = worldLightsOf([plant], flat);
      const data = volumeInstances(lights, reefGlows(thicket, flat));
      const level = (i: number) =>
        data[i * VOLUME_STRIDE + 5]! / (new Color(WORLD_LIGHT.flora).g * family.flora.POWER);
      assert.equal(data.length, 7 * VOLUME_STRIDE);
      assert.ok(Math.abs(level(0) - 1) < 1e-6, 'the plant keeps its whole glow');
      for (let i = 1; i <= 6; i++) assert.ok(level(i) < family.VOLUME_HOLD / 3, `growth ${i}`);
    });

    it('counts a neighbour’s glow as far as the neighbour’s reaches, and not the growth’s own', () => {
      const glows = reefGlows([growth(500, 1, 2.4), growth(525, 0)], flat);
      const [heart, small] = glows;
      const offM = Math.hypot(heart!.x - small!.x, heart!.y - small!.y);
      assert.ok(offM > small!.radiusM && offM < heart!.radiusM, 'the premise: one is in the other');
      const data = volumeInstances(glows);
      const kept = glows.map(({ g }, i) => data[i * VOLUME_STRIDE + 5]! / g);
      assert.ok(Math.abs(kept[0]! - 1) < 1e-6, `the heart keeps ${kept[0]} of its glow`);
      const gathered = 1 + lightWindow(offM, heart!.radiusM);
      assert.ok(gathered > family.VOLUME_HOLD, 'the premise: at the small one they gather');
      assert.ok(Math.abs(kept[1]! - family.VOLUME_HOLD / gathered) < 1e-6, `and it ${kept[1]}`);
    });
  });

  it('lights a hull beside a source past the pool’s edge, and never over its share (#2216)', () => {
    const [vent] = worldLightsOf([{ family: 'vent', xM: 0, yM: 0 }], flat);
    const light: WorldLight = vent!;
    const { SHARE, REACH } = HIGH_GRAPHICS.HULL_SOURCE;
    assert.equal(sourceIrradiance(light, 0), SHARE);
    assert.equal(sourceReachM(light), light.radiusM * REACH);
    assert.equal(sourceIrradiance(light, sourceReachM(light)), 0);
    let last = Infinity;
    for (let d = 0; d <= sourceReachM(light); d += 2) {
      const e = sourceIrradiance(light, d);
      assert.ok(e <= last && e <= SHARE, `rises at ${d} m`);
      last = e;
    }
    // The owner's frame: a hull 164 m off a vent whose pool ends at 160 m.
    assert.equal(poolIrradiance(light, 164), 0);
    assert.ok(sourceIrradiance(light, 168) > 0);
  });

  it('gives each plan cell every source that can light a hull over it (#2216)', () => {
    // Far from the origin, where half a float would hold a place to 4 m.
    const terrain = { cols: 40, rows: 36, cellM: 250 } as TerrainPayload;
    const sites: WorldLightSite[] = Array.from({ length: 150 }, (_, i) => ({
      family: (['vent', 'flora', 'ore', 'crystal', 'civic'] as const)[i % 5]!,
      xM: 6000 + ((i * 397) % 4000),
      yM: 5000 + ((i * 611) % 4000),
    }));
    const lights = worldLightsOf(sites, flat);
    const cells = sourceCells(terrain, lights);
    assert.equal(cells.texture.type, FloatType);
    assert.equal(cells.texture.magFilter, NearestFilter);
    let lit = 0;
    for (let i = 0; i < 600; i++) {
      const at = [5700 + ((i * 173.7) % 4300), 4700 + ((i * 291.3) % 4300)] as const;
      const run = readCell(cells, ...at);
      assert.ok(run.length <= cells.most);
      const near = (x: number, z: number) => Math.hypot(x - at[0], z - at[1]);
      const reaching = lights.filter((l) => near(l.x, l.z) < sourceReachM(l));
      lit += reaching.length;
      for (const l of reaching) {
        const held = run.find((r) => Math.abs(r[0]! - l.x) < 0.01 && Math.abs(r[2]! - l.z) < 0.01);
        assert.ok(held, `a ${l.family} ${near(l.x, l.z).toFixed(0)} m off is missing`);
        assert.equal(held[3], Math.fround(sourceReachM(l)));
        assert.equal(held[4], Math.fround(l.r * HIGH_GRAPHICS.HULL_SOURCE.SHARE));
      }
    }
    assert.ok(lit > 600, 'the points barely met a source');
  });

  it('holds an empty run in every cell of a ground with no source (#2216)', () => {
    const cells = sourceCells({ cols: 2, rows: 3, cellM: 250 } as TerrainPayload, []);
    assert.equal(cells.most, 0);
    assert.deepEqual(readCell(cells, 100, 700), []);
    // A hull past the map's edge reads the nearest cell, never past the list.
    assert.deepEqual(readCell(cells, -900, 5000), []);
  });
});
