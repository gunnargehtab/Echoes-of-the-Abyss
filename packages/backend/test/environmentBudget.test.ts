/**
 * The environment prop reservation, summed over the shipped maps
 * (docs/graphics-standards.md gate 6: "a test sums the registry's worst case
 * over the shipped maps so the reservation cannot be exceeded by accretion").
 *
 * The frontend enforces the caps by construction — `placeProps` stops
 * spending at the instance and triangle reservations — but a registry whose
 * demand *reaches* the cap is still a bug: the spend is row-major, so the
 * cut would dress the north of a map and leave the south bare. This test
 * lives on the backend because the maps do, and it reads the frontend's
 * registry from source so a density tune and a new map are judged together.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BLOOM_SHARE,
  CRYSTAL,
  ECONOMY,
  GARDEN_MAPS,
  ResourceKind,
  type ResourceNodeInfo,
} from '@echoes/shared';
import { MAPS, MISSION_MAPS, terrainFor } from '../src/sim/maps/index.ts';
import type { MapDefinition } from '../src/sim/maps/types.ts';
import {
  ENVIRONMENT_PROPS,
  BED_CLUSTERS,
  BED_STANDS,
  FIELD_PROP_SLUG,
  kelpBeds,
  placeProps,
  propSpec,
  PROP_INSTANCE_CAP,
  PROP_TRI_RESERVATION,
} from '../../frontend/src/game/environment.ts';

/**
 * The fields a match on this map publishes — position, kind and starting
 * stock as `Match.seedResourceNodes` sets them. The id is the match's entity
 * number and the depth the field's band, and placement reads neither
 * (`scatterFields`), so the numbers here need only be well-formed. The ore the
 * layer stands at the fields spends from the same reservation (#1555), so the
 * worst case is the map's scatter plus its fields.
 */
function fieldsOf(map: MapDefinition): ResourceNodeInfo[] {
  return map.resources.map((node, i) => ({
    id: i + 1,
    x: node.x,
    y: node.y,
    kind: node.kind,
    depth:
      node.depthM ??
      (node.kind === ResourceKind.ResonanceCrystal
        ? CRYSTAL.FIELD_DEPTH_M
        : ECONOMY.NODULE_FIELD_DEPTH_M),
    initialAmount:
      node.amount ??
      (node.kind === ResourceKind.ResonanceCrystal
        ? CRYSTAL.FIELD_STARTING_AMOUNT
        : ECONOMY.NODE_STARTING_AMOUNT),
  }));
}

/** The kelp beds the room publishes with this map (`MatchRoom.sendMapData`). */
function bedsOf(map: MapDefinition) {
  return kelpBeds([
    ...map.hazards,
    ...(map.blooms ?? []).map(({ x, y }) => ({
      x,
      y,
      radiusM: BLOOM_SHARE.TEND_RADIUS_M,
      kind: 'kelp-entanglement',
    })),
  ]);
}

/** What a map's dressing reads beside its cells and its fields, as the view hands it over. */
function dressingOf(map: MapDefinition) {
  return { beds: bedsOf(map), garden: GARDEN_MAPS.has(map.id) };
}

describe('environment prop budget over the shipped maps', () => {
  const heaviest = Math.max(
    ...ENVIRONMENT_PROPS.filter((spec) => spec.density > 0).map((spec) => spec.triBudget)
  );

  for (const map of [...MAPS, ...MISSION_MAPS]) {
    it(`${map.id} dresses inside the gate-6 reservation without a cut`, () => {
      const placements = placeProps(
        terrainFor(map).serialize(),
        ENVIRONMENT_PROPS,
        'standard',
        fieldsOf(map),
        [],
        dressingOf(map)
      );
      const tris = placements.reduce(
        (sum, p) => sum + (ENVIRONMENT_PROPS.find((s) => s.slug === p.slug)?.triBudget ?? 0),
        0
      );
      // Strictly inside, with room for one more of the heaviest prop: a
      // placement list that ends exactly at the cap is one that was cut.
      assert.ok(
        placements.length < PROP_INSTANCE_CAP,
        `${map.id}: ${placements.length} props hit the ${PROP_INSTANCE_CAP} instance cap`
      );
      assert.ok(
        tris + heaviest <= PROP_TRI_RESERVATION,
        `${map.id}: ${tris} triangles leave no room under the ${PROP_TRI_RESERVATION} reservation`
      );
    });
  }

  it('stands ore at every field on every map', () => {
    // A field with nothing standing in it is the chart's rim over bare ground:
    // the pre-#1555 look, which a map seating a field in a wall would restore.
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const fields = fieldsOf(map);
      const placements = placeProps(
        terrainFor(map).serialize(),
        ENVIRONMENT_PROPS,
        'standard',
        fields
      );
      for (const field of fields) {
        const slug = FIELD_PROP_SLUG[field.kind];
        const near = placements.filter(
          (p) => p.slug === slug && Math.hypot(p.xM - field.x, p.yM - field.y) <= 200
        );
        assert.ok(
          near.length > 0,
          `${map.id}: field ${field.id} at ${field.x},${field.y} stands bare`
        );
      }
    }
  });

  it('grows every marked kelp bed on every map, at both qualities (#2366)', () => {
    // A bed drags, hides and pays (docs/hazards.md §4, docs/systems-flora.md
    // §1), so a bare one is a rule the player cannot see. The scatter's luck
    // stood 2 to 5 plants in Ventfront's four and none on its gardens.
    let beds = 0;
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const marked = bedsOf(map);
      const placed = placeProps(
        terrainFor(map).serialize(),
        ENVIRONMENT_PROPS,
        'standard',
        fieldsOf(map),
        [],
        { ...dressingOf(map), high: true }
      );
      for (const [i, bed] of marked.entries()) {
        beds++;
        const grown = (slug: string) => placed.filter((p) => p.bed === i && p.slug === slug).length;
        const where = `${map.id}: the bed at ${bed.x},${bed.y}`;
        assert.ok(grown(BED_CLUSTERS.slug) >= 12, `${where} grows ${grown(BED_CLUSTERS.slug)}`);
        assert.ok(grown(BED_STANDS.slug) >= 3, `${where} stands ${grown(BED_STANDS.slug)}`);
      }
      // Marr Plateau's three gardens lie over one another, and two of its 120 m
      // stands grew 24 m apart, through each other.
      for (const { slug, apartM } of [BED_CLUSTERS, BED_STANDS]) {
        const plants = placed.filter((p) => p.bed !== undefined && p.slug === slug);
        for (const [i, a] of plants.entries()) {
          for (const b of plants.slice(i + 1)) {
            const m = Math.hypot(a.xM - b.xM, a.yM - b.yM);
            assert.ok(m >= apartM, `${map.id}: two ${slug} stand ${m.toFixed(0)} m apart`);
          }
        }
      }
    }
    assert.equal(beds, 11, 'six on Ventfront Divide, two in the maze, three on Marr Plateau');
  });

  it('opens every skirmish seat on something lit, and stands little under its buildings (#2373)', () => {
    // Props gather (`PLACES`), so a layout can leave an opening bare or stand
    // a grove through a Bastion. The opening frame looks at the base from
    // 2,600 m at 55 degrees (`HOME_DOLLY_M`): over the console it shows the
    // ground from about 330 m south of the base to past 800 m north of it, and
    // 1,250 m either side at its narrowest.
    const lit = new Set(
      ENVIRONMENT_PROPS.filter((spec) => !['none', 'ore'].includes(spec.worldLight)).map(
        (spec) => spec.slug
      )
    );
    const lone = (p: { slug: string; glow?: number }) =>
      p.slug === BED_CLUSTERS.slug && p.glow === undefined;
    for (const high of [false, true]) {
      // What gathers: a lone plant of High's under a Bastion is hidden by it,
      // and a grove would stand through it.
      let under = 0;
      for (const map of MAPS) {
        const placed = placeProps(
          terrainFor(map).serialize(),
          ENVIRONMENT_PROPS,
          'standard',
          fieldsOf(map),
          [],
          { ...dressingOf(map), high }
        ).filter((p) => !Object.values(FIELD_PROP_SLUG).includes(p.slug));
        for (const [seat, spawn] of map.spawns.entries()) {
          const yard = { x: spawn.x + spawn.foundryOffsetX, y: spawn.y + spawn.foundryOffsetY };
          const mid = { x: (spawn.x + yard.x) / 2, y: (spawn.y + yard.y) / 2 };
          const fromBase = (p: { xM: number; yM: number }) =>
            Math.min(
              Math.hypot(p.xM - spawn.x, p.yM - spawn.y),
              Math.hypot(p.xM - yard.x, p.yM - yard.y)
            );
          const shown = placed.filter(
            (p) =>
              lit.has(p.slug) &&
              p.glow !== 0 &&
              fromBase(p) >= 170 &&
              Math.abs(p.xM - mid.x) < 1250 &&
              p.yM > mid.y - 800 &&
              p.yM < mid.y + 330
          );
          assert.ok(
            shown.length >= 2,
            `${map.id} seat ${seat + 1} opens on ${shown.length} lit props at ${high ? 'High' : 'Low'}`
          );
          under += placed.filter((p) => !lone(p) && fromBase(p) < 170).length;
        }
      }
      assert.ok(under <= 4, `${under} props stand under the ten seats' twenty buildings`);
    }
  });

  it('leaves nothing of people’s within 330 m of a seat’s buildings, on any map (#2371)', () => {
    // A wreck under a Foundry is no story. The client is never told where the
    // other seats are, so the layout is picked for it (leavings.ts `SALT`).
    let stood = 0;
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const left = placeProps(
        terrainFor(map).serialize(),
        ENVIRONMENT_PROPS,
        map.id === 'sorrowgate' ? 'sorrowgate' : 'standard',
        fieldsOf(map),
        [],
        { ...dressingOf(map), high: true }
      ).filter((p) => propSpec(p.slug)?.lies !== undefined);
      stood += left.length;
      for (const spawn of map.spawns) {
        for (const [x, y] of [
          [spawn.x, spawn.y],
          [spawn.x + spawn.foundryOffsetX, spawn.y + spawn.foundryOffsetY],
        ]) {
          for (const p of left) {
            const off = Math.hypot(p.xM - x!, p.yM - y!);
            assert.ok(off >= 330, `${map.id}: ${p.slug} lies ${off.toFixed(0)} m off a building`);
          }
        }
      }
    }
    assert.ok(stood > 100, `${stood} pieces stand over every map`);
  });

  it('dresses every skirmish map with something', () => {
    // The other half of the contract: densities low enough to fit must still
    // put geometry on the ground — an empty layer is the pre-asset state, not
    // a tuning outcome.
    for (const map of MAPS) {
      assert.ok(placeProps(terrainFor(map).serialize()).length > 0, `${map.id} stands bare`);
    }
  });
});
