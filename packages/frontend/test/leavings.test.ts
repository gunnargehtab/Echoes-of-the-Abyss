/**
 * Where the five storytelling props stand (leavings.ts; docs/environments.md,
 * "Where they stand", #2371), on every shipped map.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Biome, BLOOM_SHARE, CRYSTAL, ECONOMY, ResourceKind } from '@echoes/shared';
import type { ResourceNodeInfo } from '@echoes/shared';
import { MAPS, MISSION_MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import {
  ENVIRONMENT_PROPS,
  fieldRadiusM,
  kelpBeds,
  type PropPlacement,
  placeProps,
  propSpec,
  scatterProps,
  type TerrainGrid,
} from '../src/game/environment.ts';
import { LEAVINGS, leavings, planCorners, STORIES } from '../src/game/leavings.ts';

/** Every map in the standard look: Sorrowgate keeps the dressing it was accepted in. */
const maps = [...MAPS, ...MISSION_MAPS]
  .filter((map) => map.id !== 'sorrowgate')
  .map((map) => {
    const terrain = terrainFor(map).serialize();
    const fields = map.resources.map((node, i): ResourceNodeInfo => ({
      id: i + 1,
      x: node.x,
      y: node.y,
      depth: 0,
      kind: node.kind,
      initialAmount:
        node.kind === ResourceKind.ResonanceCrystal
          ? CRYSTAL.FIELD_STARTING_AMOUNT
          : ECONOMY.NODE_STARTING_AMOUNT,
    }));
    const beds = kelpBeds([
      ...map.hazards,
      ...(map.blooms ?? []).map(({ x, y }) => ({
        x,
        y,
        radiusM: BLOOM_SHARE.TEND_RADIUS_M,
        kind: 'kelp-entanglement',
      })),
    ]);
    const standing = [...scatterProps(terrain)];
    const always =
      beds.length > 0 ? [...scatterProps(terrain, undefined, 'standard', 'thinned')] : standing;
    return { id: map.id, terrain, fields, beds, standing, always };
  });
const SLUGS = new Set(ENVIRONMENT_PROPS.filter((s) => s.lies !== undefined).map((s) => s.slug));
const quarterOf = (terrain: TerrainGrid, index: number) =>
  `${Math.floor((index % terrain.cols) / LEAVINGS.QUARTER)},${Math.floor(Math.floor(index / terrain.cols) / LEAVINGS.QUARTER)}`;

const cornersOf = (p: PropPlacement) => planCorners(p, propSpec(p.slug)!.lies!);

describe('what people left on the seabed (#2371)', () => {
  it('is one of each story to a quarter of the chart at most, on that story’s own ground', () => {
    const seen = new Set<string>();
    for (const { id, ...map } of maps) {
      const { terrain } = map;
      const stories = leavings(map, ENVIRONMENT_PROPS);
      assert.equal(stories.length, STORIES.length);
      stories.forEach((quarters, s) => {
        const held = quarters.map((placements) => quarterOf(terrain, placements[0]!.cellIndex));
        assert.equal(new Set(held).size, held.length, `${id}: a quarter holds story ${s} twice`);
        for (const placement of quarters.flat()) {
          seen.add(placement.slug);
          const biome = terrain.biomes[placement.cellIndex] as Biome;
          assert.ok(
            STORIES[s]!.grounds.some((ground) => ground.biome === biome),
            `${id}: ${placement.slug} stands in ${Biome[biome]}`
          );
        }
      });
      const cells = stories.flat().map((placements) => placements[0]!.cellIndex);
      assert.equal(new Set(cells).size, cells.length, `${id}: two stories share a cell`);
    }
    assert.deepEqual([...seen].sort(), [...SLUGS].sort(), 'each of the five stands somewhere');
  });

  it('gives every map something somebody left', () => {
    for (const { id, ...map } of maps) {
      const stood = leavings(map, ENVIRONMENT_PROPS).flat(2);
      assert.ok(stood.length > 0, `${id} says nobody was ever there`);
    }
  });

  it('stands by a light wherever the quarter has one on the story’s ground', () => {
    // A dead thing carries no light, and the first cut of this rule stood the
    // rig on an unlit vein floor, where it could not be seen from 330 m.
    let beside = 0;
    let dark = 0;
    for (const { id, ...map } of maps) {
      leavings(map, ENVIRONMENT_PROPS).forEach((quarters, s) => {
        const light = STORIES[s]!.grounds.find((ground) => ground.beside !== undefined)?.beside;
        if (light === undefined) return;
        for (const [first] of quarters) {
          const lights = map.always.filter(({ placement }) => placement.slug === light.slug);
          const nearest = Math.min(
            ...lights.map(({ placement }) =>
              Math.hypot(placement.xM - first!.xM, placement.yM - first!.yM)
            )
          );
          if (nearest <= light.farM) beside++;
          else {
            dark++;
            const quarter = quarterOf(map.terrain, first!.cellIndex);
            const passed = lights.filter(
              ({ placement }) =>
                placement.glow !== 0 && quarterOf(map.terrain, placement.cellIndex) === quarter
            );
            // Passed over only where the ground round every one refused it.
            assert.ok(
              passed.length < 9,
              `${id}: ${first!.slug} stands dark in a quarter with ${passed.length} lights`
            );
          }
        }
      });
    }
    assert.ok(beside >= 20, `${beside} stand by a light and ${dark} without`);
  });

  it('lies on level ground of its own, clear of the scatter, live ore and marked kelp', () => {
    for (const { id, ...map } of maps) {
      const { terrain, fields, beds, standing } = map;
      const { cols, cellM } = terrain;
      for (const p of leavings(map, ENVIRONMENT_PROPS).flat(2)) {
        const at = `${id}: ${p.slug} at ${Math.round(p.xM)}, ${Math.round(p.yM)}`;
        for (const [x, y] of cornersOf(p)) {
          const [col, row] = [Math.floor(x / cellM), Math.floor(y / cellM)];
          const own = row * cols + col;
          assert.equal(terrain.biomes[own], terrain.biomes[p.cellIndex], `${at} crosses a coast`);
          for (const [dc, dr] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
            [0, 0],
          ]) {
            const i = (row + dr!) * cols + col + dc!;
            assert.equal(terrain.ceiling[i], 0, `${at} is under a roof or against rock`);
            const step = Math.abs(terrain.floor[i]! - terrain.floor[own]!);
            assert.ok(step <= LEAVINGS.STEP_M, `${at} lies on a slope`);
          }
        }
        for (const field of fields) {
          const rim = Math.hypot(field.x - p.xM, field.y - p.yM) - fieldRadiusM(field);
          assert.ok(rim > 0, `${at} lies in live ore`);
        }
        for (const bed of beds) {
          const rim = Math.hypot(bed.x - p.xM, bed.y - p.yM) - bed.radiusM;
          assert.ok(rim > 0, `${at} lies in a marked bed, where it would mark nothing`);
        }
        const [long, across] = propSpec(p.slug)!.lies!;
        for (const { placement, spec } of standing) {
          const [dx, dy] = [placement.xM - p.xM, placement.yM - p.yM];
          const [cos, sin] = [Math.cos(p.yawRad), Math.sin(p.yawRad)];
          const gap = Math.hypot(
            Math.max(0, Math.abs(dx * cos - dy * sin) - (long * p.scale) / 2),
            Math.max(0, Math.abs(dx * sin + dy * cos) - (across * p.scale) / 2)
          );
          assert.ok(gap > (spec.footprintM * placement.scale) / 2, `${at} meets ${spec.slug}`);
        }
      }
    }
  });

  it('runs a rig’s pipe away from it on one line, parted once', () => {
    let runs = 0;
    for (const { id, ...map } of maps) {
      for (const [rig, first, second] of leavings(map, ENVIRONMENT_PROPS)[0]!) {
        assert.deepEqual(
          [rig!.slug, first!.slug, second!.slug],
          ['env-mining-rig', 'env-dead-pipeline', 'env-dead-pipeline']
        );
        const end = (p: PropPlacement, way: 1 | -1): [number, number] => [
          p.xM + way * 35 * Math.cos(p.yawRad),
          p.yM - way * 35 * Math.sin(p.yawRad),
        ];
        const between = (a: [number, number], b: [number, number]) =>
          Math.hypot(a[0] - b[0], a[1] - b[1]);
        // It leaves the rig's side, and its second length takes up the line
        // where the first went down, a few degrees off it.
        const away = between([rig!.xM, rig!.yM], end(first!, -1));
        assert.ok(away > 18 && away < 40, `${id}: the pipe starts ${away.toFixed(0)} m off`);
        const joint = between(end(first!, 1), end(second!, -1));
        assert.ok(joint < 6, `${id}: ${joint.toFixed(1)} m between the two lengths`);
        const bend = Math.abs(
          Math.atan2(
            Math.sin(second!.yawRad - first!.yawRad),
            Math.cos(second!.yawRad - first!.yawRad)
          )
        );
        assert.ok(bend > 0.05 && bend < 0.2, `${id}: bent ${((bend * 180) / Math.PI).toFixed(0)}°`);
        runs++;
      }
    }
    assert.ok(runs > 10, `${runs} rigs stand over the whole game`);
  });

  it('stands Low the first of each story and High the rest, and moves nothing for it', () => {
    const bare = ENVIRONMENT_PROPS.filter((spec) => !SLUGS.has(spec.slug));
    for (const { id, terrain, fields, beds } of maps) {
      const at = (high: boolean, specs = ENVIRONMENT_PROPS) =>
        placeProps(terrain, specs, 'standard', fields, [], { beds, high });
      const [low, high] = [at(false), at(true)];
      const left = (list: PropPlacement[]) => list.filter((p) => SLUGS.has(p.slug));
      const lowKeys = new Set(left(high).map((p) => JSON.stringify(p)));
      for (const p of left(low)) {
        assert.ok(lowKeys.has(JSON.stringify(p)), `${id}: a quality switch moved ${p.slug}`);
      }
      // The scatter is the scatter, with them or without: it is they that give way.
      assert.deepEqual(
        low.filter((p) => !SLUGS.has(p.slug)),
        at(false, bare),
        `${id}: something else moved to make room`
      );
    }
  });
});
