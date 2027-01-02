/**
 * The Second Chord 3, read — docs/mission-nineteen.md.
 *
 * `missions.test.ts` holds every mission to campaign.md §10's conventions; this
 * file holds Nineteen to the things only its own document claims, and to the
 * arithmetic that decides whether the mission is the one the document describes:
 *
 * - **The reach is 497 m, and it is a subtraction the map cannot state** (§4).
 *   `DRIFT.HOLLOW_TRIGGER_RANGE_M` is 500 m measured in three dimensions, and a
 *   party working at 1,750 m over coils held at 1,700 spends fifty of it on the
 *   vertical: √(500² − 50²) = 497.5 m across the ground. Nine of the nineteen
 *   points stand inside that and ten do not, the document says which nine, and
 *   nothing but this test re-derives it from the authored coordinates.
 * - **The stand-off is a race between two hearings** (§4). A Corvette
 *   classifies a coil at 498.3 m against a reach of 497.5 — less than a metre —
 *   and the Voice classifies one at 587 and tracks it at 438. Every one of
 *   those is quoted from the shipped propagation model rather than invented,
 *   and re-derived here so §4's table and the roster cannot drift apart.
 * - **A hull is a name and its intervals go down with it** (§4.4, §6). Six
 *   roles, one hull each, six standing `survive` rows; nineteen soundings whose
 *   carriers are fixed at authoring, distributed one, four, four, four, three
 *   and three. The Third's four are all contested and the Fifth's three are all
 *   free, which is the mission's argument stated as a roster.
 * - **The close is a failure, not a conclusion** (§8, §9). Ninety seconds
 *   between a basin that lifts off the Deep End calling at 100 and a `resolve`
 *   that is not marked a conclusion, against §10's sixty.
 * - **The basin stands clear of the watch, which §11's own coordinate does
 *   not** (§5, §9, §13). A placed Sounder is released to its own trigger model
 *   on the first mission pass and hears a Submersible idle at 22 from 362 m;
 *   §11 seats it 141 m from the watch's station and on the line the watch
 *   walks at 01:00, which eats both hulls by 00:12 and takes the legs, the
 *   Watch-Speaker, the sweep and `the-count` with them. The literal seats it
 *   south instead and this file states the rule §11 needed and did not.
 *
 * Three blocks step a match and nothing else does. The sweep block plays the
 * watch for five minutes, because the bend it guards is a runtime behaviour a
 * table cannot show; the #1157 block plays an idle committal on the shapes and
 * on the old rectangles, because a reshape that keeps every point can still
 * move a route; and the #2668 block plays whole committals by what the orders
 * panel says, because that is the claim. Everywhere else the row above is why not stepping is a
 * decision rather than a policy: the seating rule is a *static* form of
 * something only a run showed, written as a distance because a distance is
 * what an author can check. The three claims that still need a run — that the sweep files, that a
 * wounded coil closes, that a lost carrier resets its ledger — belong to
 * systems with their own suites (`hollow.test.ts`, `missionIntake.test.ts`,
 * `missions.test.ts`). What is unique to this mission is a table of
 * coordinates and the arithmetic over it, and that is what is checked.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { EchoSnapshot, MissionView } from '@echoes/shared';

import {
  ACTIVE_SONAR,
  Biome,
  DEPTH,
  DEPTH_BANDS,
  DIRECTIONAL_SIGNATURE,
  DRIFT,
  DepthBand,
  FACTION_COMBAT,
  FOLLOW_FLOOR,
  Faction,
  FaunaSpecies,
  MISSION,
  MissionOutcome,
  ObjectiveStatus,
  PROPAGATION_FACTOR,
  ResolutionTier,
  SILENT_RUNNING,
  SIM,
  TIER_THRESHOLD_MULTIPLIER,
  UnitKind,
  crushAttritionPerSecond,
  detectionRatio,
  faunaStatsFor,
  requiredPressureRating,
  statsFor,
  thermoclineFactor,
} from '@echoes/shared';

import { defineQuery, removeEntity } from 'bitecs';
import { Health, Owner, Position, Unit } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { THE_REST, mapById, missionMapById, terrainFor } from '../src/sim/maps/index.ts';
import type { MapDefinition, MapRect } from '../src/sim/maps/types.ts';
import { MISSIONS, type MissionLine } from '../src/sim/missions/index.ts';
import { ROLL_ROW_ID } from '../src/sim/missions/view.ts';
import { CHORD_NINETEEN } from '../src/sim/missions/nineteen.ts';
import { isStanding } from '../src/sim/missions/predicates.ts';
import { soundingHolds, standApproach } from '../src/sim/missions/sounding.ts';
import { Pathfinder } from '../src/sim/pathfinding.ts';
import { shapeContains } from '../src/sim/terrain.ts';

const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

const HOLLOW = faunaStatsFor(FaunaSpecies.Hollow);
const SOUNDER = faunaStatsFor(FaunaSpecies.Sounder);
const CRUISER = statsFor(UnitKind.Cruiser);
const CORVETTE = statsFor(UnitKind.Corvette);
const SUBMERSIBLE = statsFor(UnitKind.AbyssalSubmersible);
const TRENCH_PF = PROPAGATION_FACTOR[Biome.AbyssalTrench];

/**
 * §6, §12 — the bench. It is a figure of the *briefing* and not of the literal:
 * `MissionSounding` is a point, a radius and a bow and carries no depth (§13),
 * so 1,750 m is where the Order is told to stand rather than where the format
 * keeps it. Every number below that quotes a vertical offset quotes this one.
 */
const BENCH_DEPTH_M = 1750;

/** §5, §11 — the watch's water, on station and on every leg. */
const WATCH_DEPTH_M = 2100;

/**
 * §4 — the strike's five hundred metres are measured like a bite, in three
 * dimensions, so a party fifty metres above a coil has 497 m of ground left.
 * The whole mission turns on this subtraction and no table states it.
 */
const REACH_M = Math.sqrt(
  DRIFT.HOLLOW_TRIGGER_RANGE_M ** 2 - (BENCH_DEPTH_M - HOLLOW.workingDepthM) ** 2
);

/** The range at which SIG through trench water reaches HYD at a tier's multiple. */
function rangeAt(sig: number, hyd: number, multiple: number): number {
  let low = 1;
  let high = 40000;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    if (detectionRatio(sig, TRENCH_PF, mid, hyd) >= multiple) low = mid;
    else high = mid;
  }
  return low;
}

/** The player's own six, in the order the literal seats them. */
const party = CHORD_NINETEEN.parties.find((p) => p.slot === CHORD_NINETEEN.playerSlot)!;
const soundings = CHORD_NINETEEN.soundings ?? [];
const coils = CHORD_NINETEEN.beats.filter(
  (beat) => beat.kind === 'creature' && beat.species === FaunaSpecies.Hollow
);
/** Every coil, as a plan position — what §4's arithmetic is measured against. */
const coilPoints = coils.map((beat) =>
  beat.kind === 'creature' ? { x: beat.spawnAt!.x, y: beat.spawnAt!.y } : { x: NaN, y: NaN }
);
const nearestCoilM = (x: number, y: number): number =>
  Math.min(...coilPoints.map((coil) => Math.hypot(coil.x - x, coil.y - y)));

const objective = (id: string) => CHORD_NINETEEN.objectives.find((o) => o.id === id)!;

/** §9's 00:00 `creature` beat for the basin — the placed one, not the transit. */
const placedBasin = (): { x: number; y: number; depthM: number } => {
  const beat = CHORD_NINETEEN.beats.find(
    (b) => b.kind === 'creature' && b.tag === 'the-basin' && b.atTick === 0
  )!;
  return beat.kind === 'creature' && beat.spawnAt !== undefined
    ? beat.spawnAt
    : { x: NaN, y: NaN, depthM: NaN };
};

/**
 * The course one watch hull actually flies — its seat, then every authored
 * `move` for its tag in beat order. The legs are segments, not points, and a
 * patrol is dangerous along its whole length.
 */
const legsOf = (tag: string): { x: number; y: number }[] => {
  const seat = CHORD_NINETEEN.parties.flatMap((p) => p.units).find((unit) => unit.tag === tag)!;
  const path = [{ x: seat.x, y: seat.y }];
  for (const beat of CHORD_NINETEEN.beats) {
    if (beat.kind === 'move' && beat.tag === tag) path.push({ x: beat.x, y: beat.y });
  }
  return path;
};

/** Closest approach of a point to a segment, in plan. */
const toSegmentM = (
  px: number,
  py: number,
  a: { x: number; y: number },
  b: { x: number; y: number }
): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2));
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
};

describe('the Rest, as docs/mission-nineteen.md §11 gives it to the mission', () => {
  it('spreads the public header this literal is offered under', () => {
    assert.equal(CHORD_NINETEEN.id, 'chord-nineteen', '§1: namespaced by campaign');
    assert.equal(CHORD_NINETEEN.campaign, 'chord');
    assert.equal(CHORD_NINETEEN.ordinal, 3, 'campaign.md §7: the third of the Knight campaign');
    assert.equal(CHORD_NINETEEN.mapId, THE_REST.id);
    assert.equal(CHORD_NINETEEN.doc, 'docs/mission-nineteen.md');
    assert.equal(CHORD_NINETEEN.playerFaction, Faction.Hadron);
  });

  it('is a mission map and is not in the public catalogue', () => {
    assert.equal(THE_REST.seats, 1, '§11: one seat, not balanced');
    assert.equal(mapById('the-rest'), undefined, 'the skirmish screen would offer it');
    assert.equal(missionMapById('the-rest'), THE_REST, 'resolved by mission id only');
  });

  it('puts the floor four hundred metres under the bench and six-fifty at the east', () => {
    // §1, §11: "The party can stand over every metre of the trench and enter
    // none of it." The floor under both sounding rows is 2,150 m and 2,400 m
    // where the trench falls into the Deep End, against a party working at
    // 1,750 — so no route, bearing or corner gets it nearer than four hundred
    // metres, and the three easternmost names are six hundred and fifty away.
    const terrain = terrainFor(THE_REST);
    for (const sounding of soundings) {
      const floor = terrain.floorAt(sounding.x, sounding.y);
      const drop = floor - BENCH_DEPTH_M;
      assert.ok(
        drop === 400 || drop === 650,
        `${sounding.id}: the floor is ${drop} m under the bench, and §11 authors 400 or 650`
      );
    }
    const eastern = soundings.filter(
      (sounding) => terrain.floorAt(sounding.x, sounding.y) - BENCH_DEPTH_M === 650
    );
    assert.equal(eastern.length, 3, '§6: the last three, over the Deep End');
  });

  it('seats the party, the watch and the animals in water each of them is rated for', () => {
    // §11's table, row by row, and the one thing `missions.test.ts` checks
    // generically restated against the document's own claims: the bench is
    // the last fifty metres of a PR-2 rating, and the floor is 350 m outside
    // it for eighteen minutes.
    assert.equal(requiredPressureRating(BENCH_DEPTH_M), 2, '§11: the band’s last fifty metres');
    assert.equal(DEPTH_BANDS[DepthBand.MidWater].max, 1800, '§1: Mid-Water ends here');
    for (const unit of party.units) {
      assert.equal(unit.depthM, 1600, '§11: the party is seated at the Head');
      assert.equal(statsFor(unit.kind).pressureRating, 2, '§3: PR-2, and no refit');
      assert.equal(unit.pressureRating, undefined, '§3: the rating is the roster’s');
    }
    const watch = CHORD_NINETEEN.parties.find((p) => p.slot !== CHORD_NINETEEN.playerSlot)!;
    for (const unit of watch.units) {
      assert.equal(unit.depthM, 2100, '§5, §11: the watch works at 2,100 m');
      assert.equal(requiredPressureRating(unit.depthM), 3);
      assert.equal(statsFor(unit.kind).pressureRating, 3, '§5: PR-3');
    }
  });

  it('never crushes anybody, and prices the order it neither asks for nor blocks', () => {
    // §11's third argument: nothing on this map crushes anybody at any depth
    // the mission authors, and a descent order buys 4 HP/s no repair touches.
    for (const unit of [...party.units]) {
      assert.equal(
        crushAttritionPerSecond(2, unit.depthM),
        0,
        `${unit.tag}: crushed where it sits`
      );
    }
    assert.equal(
      crushAttritionPerSecond(2, BENCH_DEPTH_M),
      0,
      '§11: fifty metres inside the rating'
    );
    const belowFloor = crushAttritionPerSecond(2, 2150);
    assert.equal(belowFloor, 4, '§11: 4 HP/s one band under');
    assert.equal(CORVETTE.maxHp / belowFloor, 105, '§11: 105 seconds for a Corvette');
    assert.equal(CRUISER.maxHp / belowFloor, 300, '§11: 300 for the Voice');
  });

  it('keeps every pair Below-to-Below, so the layer says nothing', () => {
    // §7, §11: "the shallowest ground is 1,600 m and the duct ends at 1,300, so
    // every pair on this map is Below-to-Below and the layer's factor is 1
    // throughout" — arranged so the mission's one system is the only system
    // talking. Sampled over every depth the mission authors.
    const depths = [1600, BENCH_DEPTH_M, HOLLOW.workingDepthM, 1800, 2000, 2100];
    for (const a of depths) {
      for (const b of depths) {
        assert.equal(thermoclineFactor(a, b), 1, `${a} m against ${b} m is not one layer`);
      }
    }
  });
});

describe('the ground the committal stands on — §11, drawn in shapes (#1157)', () => {
  // The regions as 443bcb9b drew them, before #1157 redrew the Head, both
  // walls and the Deep End in shapes: written out rather than read from the
  // literal, so the reference cannot move with the map it checks.
  const RECTANGLES: MapRect[] = [
    { x: 0, y: 0, widthM: 5000, heightM: 4000, biome: Biome.ResonanceField, floorM: 1700 },
    { x: 2000, y: 0, widthM: 1000, heightM: 750, biome: Biome.ResonanceField, floorM: 1600 },
    { x: 0, y: 1000, widthM: 5000, heightM: 2000, biome: Biome.AbyssalTrench, floorM: 2150 },
    { x: 0, y: 1000, widthM: 5000, heightM: 500, biome: Biome.AbyssalTrench, floorM: 2050 },
    { x: 0, y: 2500, widthM: 5000, heightM: 500, biome: Biome.AbyssalTrench, floorM: 2050 },
    { x: 4250, y: 1250, widthM: 750, heightM: 1500, biome: Biome.AbyssalTrench, floorM: 2400 },
  ];
  const map = THE_REST;
  const boxes: MapDefinition = { ...map, regions: RECTANGLES };
  const ground = terrainFor(map);
  const was = terrainFor(boxes);
  const cell = map.cellM;
  type Point = { x: number; y: number };
  const xy = (at: string) => at.split(',').map(Number) as [number, number];
  /** Points from a to b, both ends included, no further apart than `stepM`. */
  const along = (a: Point, b: Point, stepM: number): Point[] => {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / stepM));
    const out: Point[] = [];
    for (let i = 0; i <= n; i++) {
      out.push({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n });
    }
    return out;
  };
  // Asked of the cell, never the point: a point inside a polygon can stand in
  // a cell the polygon does not claim (terrain.ts, `shapeContains`).
  const centre = (m: number) => (Math.floor(m / cell) + 0.5) * cell;
  /** The region that painted the cell under a point: the last whose shape holds its centre. */
  const regionAt = (x: number, y: number): string => {
    let name = '';
    for (const region of map.regions) {
      if (shapeContains(region, centre(x), centre(y))) name = region.note!.split(' — ')[0]!;
    }
    return name;
  };
  const groundAt = (x: number, y: number): unknown[] => [
    regionAt(x, y),
    Biome[ground.biomeAt(x, y)],
    ground.floorAt(x, y),
    ground.ceilingAt(x, y),
  ];
  const groundWas = (x: number, y: number): unknown[] => [
    Biome[was.biomeAt(x, y)],
    was.floorAt(x, y),
    was.ceilingAt(x, y),
  ];
  const cells = (): [number, number][] => {
    const out: [number, number][] = [];
    for (let y = cell / 2; y < map.heightM; y += cell) {
      for (let x = cell / 2; x < map.widthM; x += cell) out.push([x, y]);
    }
    return out;
  };
  const missions = MISSIONS.filter((mission) => mission.mapId === map.id);

  // §11's twelve moved cells, by centre: the Head's two southern corners, the
  // six rim cells each wall's slant takes from the shoulder, and the four wall
  // cells the Deep End's slants take.
  const HEAD_CORNERS = ['2125,625', '2875,625'];
  const RIM = ['4375,875', '4625,875', '4875,875', '4375,3125', '4625,3125', '4875,3125'];
  const DEEP = ['4625,1125', '4875,1125', '4625,2875', '4875,2875'];

  /**
   * Every scripted move on the map, as a leg from where its mover stands to
   * where it is sent, with the depths it holds: the watch's twelve and the
   * basin's transit, read off the beats rather than restated.
   */
  const legs = () => {
    const out: { what: string; from: Point; to: Point; depths: number[] }[] = [];
    for (const mission of missions) {
      const at = new Map<string, Point & { depthM: number }>();
      for (const unit of mission.parties.flatMap((p) => p.units ?? [])) {
        at.set(unit.tag!, { x: unit.x, y: unit.y, depthM: unit.depthM! });
      }
      for (const beat of mission.beats) {
        if (beat.kind === 'move') {
          const from = at.get(beat.tag)!;
          out.push({
            what: `${beat.tag} at ${beat.atTick}`,
            from,
            to: beat,
            depths: [from.depthM],
          });
          at.set(beat.tag, { x: beat.x, y: beat.y, depthM: from.depthM });
        } else if (beat.kind === 'creature') {
          const from = beat.spawnAt ?? at.get(beat.tag!)!;
          const to = beat.driveTo!;
          const toDepth = to.depthM ?? from.depthM;
          at.set(beat.tag!, { x: to.x, y: to.y, depthM: toDepth });
          if (from.x === to.x && from.y === to.y) continue;
          const depths: number[] = [];
          const high = Math.max(from.depthM, toDepth);
          for (let depthM = Math.min(from.depthM, toDepth); depthM <= high; depthM += 25) {
            depths.push(depthM);
          }
          if (!depths.includes(toDepth)) depths.push(toDepth);
          out.push({ what: `${beat.tag} at ${beat.atTick}`, from, to, depths });
        }
      }
    }
    return out;
  };

  it('is played by Nineteen alone, whose regions are two places the panel asks after', () => {
    // Every block below reads its points off this one mission; a second
    // mission on this map would need its own points pinned before it shipped.
    assert.deepEqual(
      missions.map((mission) => mission.id),
      [CHORD_NINETEEN.id]
    );
    assert.deepEqual(
      CHORD_NINETEEN.regions.map(({ id, x, y, widthM, heightM }) => [id, x, y, widthM, heightM]),
      [
        ['the-head', 2000, 0, 1000, 750],
        ['the-middle', 0, 1600, 5000, 800],
      ],
      '§11: the Head, and the middle of the trench between the two rows'
    );
  });

  it('seats every authored point of the mission on the ground §11 gives it', () => {
    const HEAD = ['The Head', 'ResonanceField', 1600, 0];
    const REST = ['The Rest', 'AbyssalTrench', 2150, 0];
    const DEEP_END = ['The Deep End', 'AbyssalTrench', 2400, 0];
    const trench = (x: number) => (x >= 4250 ? DEEP_END : REST);
    const wall = (y: number) => [
      y < 2000 ? 'The North Wall' : 'The South Wall',
      'AbyssalTrench',
      2050,
      0,
    ];
    const points: [string, number, number, unknown[]][] = [];
    for (const spawn of map.spawns) {
      points.push(['the spawn', spawn.x, spawn.y, HEAD]);
      const foundry = [spawn.x + spawn.foundryOffsetX, spawn.y + spawn.foundryOffsetY] as const;
      points.push(['its Foundry', ...foundry, HEAD]);
    }
    for (const side of CHORD_NINETEEN.parties) {
      const mine = side.slot === CHORD_NINETEEN.playerSlot;
      for (const unit of side.units ?? []) {
        points.push([unit.tag!, unit.x, unit.y, mine ? HEAD : trench(unit.x)]);
      }
      assert.equal((side.structures ?? []).length + (side.emitters ?? []).length, 0);
    }
    for (const sounding of soundings) {
      points.push([sounding.id, sounding.x, sounding.y, trench(sounding.x)]);
    }
    for (const marker of CHORD_NINETEEN.markers ?? []) {
      points.push([`the ${marker.id} marker`, marker.x, marker.y, trench(marker.x)]);
    }
    for (const beat of CHORD_NINETEEN.beats) {
      if (beat.kind === 'move') points.push([beat.tag, beat.x, beat.y, trench(beat.x)]);
      if (beat.kind !== 'creature') continue;
      const hollow = beat.species === FaunaSpecies.Hollow;
      for (const [how, at] of [
        ['seated', beat.spawnAt],
        ['driven', beat.driveTo],
      ] as const) {
        if (at === undefined) continue;
        points.push([`${beat.tag} ${how}`, at.x, at.y, hollow ? wall(at.y) : trench(at.x)]);
      }
    }
    assert.equal(points.length, 79, 'the mission grew or lost a point');
    for (const [what, x, y, expected] of points) {
      assert.deepEqual(groundAt(x, y), expected, `${what} at ${x},${y}`);
      assert.deepEqual(groundAt(x, y).slice(1), groundWas(x, y), `${what} moved off its ground`);
    }
  });

  it('moves the twelve cells §11 names, every one deeper, and changes biome on six', () => {
    const moved: string[] = [];
    for (const [x, y] of cells()) {
      if (JSON.stringify(groundAt(x, y).slice(1)) === JSON.stringify(groundWas(x, y))) continue;
      moved.push(`${x},${y}`);
      assert.ok(ground.floorAt(x, y) > was.floorAt(x, y), `${x},${y} went shallower`);
      const biomeMoved = ground.biomeAt(x, y) !== was.biomeAt(x, y);
      assert.equal(biomeMoved, RIM.includes(`${x},${y}`), `${x},${y}: biome`);
    }
    assert.deepEqual(moved.sort(), [...HEAD_CORNERS, ...RIM, ...DEEP].sort());
    const shoulder = ['The Shoulders', 'ResonanceField', 1700, 0];
    for (const at of HEAD_CORNERS) assert.deepEqual(groundAt(...xy(at)), shoulder, at);
    for (const at of RIM) {
      assert.deepEqual(groundAt(...xy(at)).slice(1), ['AbyssalTrench', 2050, 0], at);
      assert.deepEqual(groundWas(...xy(at)), shoulder.slice(1), at);
    }
    for (const at of DEEP) {
      assert.deepEqual(groundAt(...xy(at)), ['The Deep End', 'AbyssalTrench', 2400, 0], at);
    }
  });

  it('keeps both walls’ inner edges straight, 250 m in plan from each sounding row', () => {
    // §1, §11: the offset is the number the mission turns on, so the row of
    // cells beside each sounding row is the Rest's, or the Deep End's at the
    // east, in every column, and the row beyond it is a wall's or the Deep End's.
    for (let x = cell / 2; x < map.widthM; x += cell) {
      for (const [inside, beyond] of [
        [1625, 1375],
        [2375, 2625],
      ] as const) {
        assert.ok(['The Rest', 'The Deep End'].includes(regionAt(x, inside)), `${x},${inside}`);
        assert.ok(ground.floorAt(x, inside) >= 2150, `${x},${inside}`);
        const wall = regionAt(x, beyond);
        assert.ok(wall.endsWith(' Wall') || wall === 'The Deep End', `${x},${beyond}`);
      }
    }
  });

  it('admits a hull at more depths, never fewer, and only on the twelve cells', () => {
    // §11, "What it costs a hull following the floor": every floor moved
    // deeper and no ceiling moved, so no crossing is lost. Swept from the
    // surface to the 3,000 m a depth order reaches.
    const named = [...HEAD_CORNERS, ...RIM, ...DEEP];
    for (const [x, y] of cells()) {
      for (let depthM = 0; depthM <= DEPTH.MAX_M; depthM += 25) {
        const now = ground.admits(x, y, depthM);
        const then = was.admits(x, y, depthM);
        if (now === then) continue;
        const where = `${x},${y} at ${depthM} m`;
        assert.ok(named.includes(`${x},${y}`), where);
        assert.ok(now && depthM > was.floorAt(x, y) && depthM <= ground.floorAt(x, y), where);
      }
    }
  });

  it('moves a party hull following the floor only where §11 says it does', () => {
    // §11: 1,670 m over the Head's lost corners where it held 1,570; the order
    // dropped over the six rim cells, where it held 1,670; and dropped over
    // the Deep End's four new cells before and after. A hull drops the order
    // where the floor less the clearance would crush it (`systems/depth.ts`).
    const rating = statsFor(UnitKind.Corvette).pressureRating;
    assert.equal(statsFor(UnitKind.Cruiser).pressureRating, rating, '§3: one rating, PR-2');
    const holds = (terrain: typeof ground, at: string): number | 'dropped' => {
      const target = Math.min(terrain.floorAt(...xy(at)) - FOLLOW_FLOOR.CLEARANCE_M, DEPTH.MAX_M);
      return crushAttritionPerSecond(rating, target) > 0 ? 'dropped' : target;
    };
    const pair = (at: string) => [holds(was, at), holds(ground, at)];
    for (const at of HEAD_CORNERS) assert.deepEqual(pair(at), [1570, 1670], at);
    for (const at of RIM) assert.deepEqual(pair(at), [1670, 'dropped'], at);
    for (const at of DEEP) assert.deepEqual(pair(at), ['dropped', 'dropped'], at);
  });

  it('crosses no changed biome on a line from the party to anybody else', () => {
    // §11: the six rim cells are the only biome that moved, and no straight
    // line from a seat of the party to the watch, a coil, the basin, or a
    // point every 25 m along an authored leg crosses one. Sampled every 10 m.
    const others: Point[] = CHORD_NINETEEN.parties
      .filter((side) => side.slot !== CHORD_NINETEEN.playerSlot)
      .flatMap((side) => side.units ?? []);
    for (const beat of CHORD_NINETEEN.beats) {
      if (beat.kind === 'creature' && beat.spawnAt !== undefined) others.push(beat.spawnAt);
    }
    for (const { from, to } of legs()) others.push(...along(from, to, 25));
    for (const hull of party.units) {
      for (const other of others) {
        const crossed = along(hull, other, 10).some(
          (at) => ground.biomeAt(at.x, at.y) !== was.biomeAt(at.x, at.y)
        );
        assert.ok(!crossed, `${hull.tag} to ${other.x},${other.y} crosses a changed biome`);
      }
    }
  });

  it('routes every scripted move the way it was routed in rectangles', () => {
    // A move whose straight line is refused takes a `findPath` route, and a
    // partial route ends at the reachable cell nearest the goal, so each leg
    // is asked from every 25 m of its length at every 25 m of the depths it
    // spans, and every cell it crosses keeps its ground.
    const scripted = legs();
    assert.equal(scripted.length, 13, '§9: the watch’s twelve legs and the basin’s transit');
    const pathfinder = new Pathfinder(ground.cols, ground.rows);
    const route: number[] = [];
    const before: number[] = [];
    for (const { what, from, to, depths } of scripted) {
      for (const at of along(from, to, 10)) {
        assert.deepEqual(groundAt(at.x, at.y).slice(1), groundWas(at.x, at.y), `${what} crosses`);
      }
      for (const depthM of depths) {
        for (const at of along(from, to, 25)) {
          const where = `${what} from ${Math.round(at.x)},${Math.round(at.y)} at ${depthM} m`;
          const straight = ground.segmentAdmits(at.x, at.y, to.x, to.y, depthM);
          assert.equal(straight, was.segmentAdmits(at.x, at.y, to.x, to.y, depthM), where);
          const reached = pathfinder.findPath(ground, at.x, at.y, to.x, to.y, depthM, route);
          const reachedWas = pathfinder.findPath(was, at.x, at.y, to.x, to.y, depthM, before);
          assert.equal(reached, reachedWas, where);
          assert.deepEqual(route, before, where);
        }
      }
    }
  });

  it('plays an idle committal on the tracks the rectangles gave it', () => {
    // Every positioned entity every 5 s, with its depth and hit points, and
    // every line the mission speaks, keyed by eid less the run's smallest:
    // bitecs numbers entities across worlds, so the second run's eids start
    // where the first's stopped. The whole eighteen minutes, because both runs
    // together take a few seconds.
    const positioned = defineQuery([Position]);
    const replay = (on: MapDefinition) => {
      const match = new Match(on, { mission: CHORD_NINETEEN, fauna: false, seed: 77 });
      const tracks: string[][] = [];
      const lines: string[] = [];
      let base = -1;
      for (let tick = 0; tick <= T(18, 30) && match.missionOver === null; tick++) {
        match.update(1000 / SIM.TICK_HZ);
        match.takeMissionView();
        for (const line of match.takeMissionLines()) lines.push(`${tick} ${line.text}`);
        if (tick % (5 * SIM.TICK_HZ) !== 0) continue;
        const eids = [...positioned(match.world)].sort((a, b) => a - b);
        if (base < 0) base = eids[0]!;
        tracks.push(
          eids.map((e) => {
            const at = `${Position.x[e]},${Position.y[e]}@${Position.depth[e]}`;
            return `${e - base} ${at} hp ${Health.hp[e]}`;
          })
        );
      }
      return { tracks, lines, over: match.missionOver };
    };
    const before = replay(boxes);
    const after = replay(map);
    assert.ok(after.over !== null, 'the committal never closed');
    const last = after.tracks.at(-1)!;
    assert.equal(last.length, 16, 'six hulls, the watch, seven coils and the basin');
    assert.notDeepEqual(last, after.tracks[1], 'nothing moved, so the tracks prove nothing');
    assert.equal(after.tracks.length, before.tracks.length, 'the committal ran a different length');
    for (let i = 0; i < before.tracks.length; i++) {
      assert.deepEqual(after.tracks[i], before.tracks[i], `the tracks part at ${i * 5}s`);
    }
    assert.deepEqual(after.lines, before.lines, 'the mission spoke differently');
    assert.deepEqual(after.over, before.over, 'the committal closed differently');
  });
});

describe('the committal party, as docs/mission-nineteen.md §2 and §3 field it', () => {
  it('is six named hulls, thirty-seven souls, and every one of them armed', () => {
    assert.equal(party.units.length, 6, '§3: one Cruiser and five Corvettes');
    assert.equal(party.units[0]!.kind, UnitKind.Cruiser, '§3: the Voice');
    for (const unit of party.units.slice(1)) {
      assert.equal(unit.kind, UnitKind.Corvette, '§3: the working hulls');
    }
    for (const unit of party.units) {
      assert.equal(unit.armed, true, '§3: weapons live — the Order arranged this fight');
    }
    // §3: souls 12 and 5, and thirty-seven aboard. Read out nowhere, because
    // Sull reads hulls and refuses to read people (§13) — the field is the
    // document's, and this is the only place the arithmetic is checked.
    assert.equal(party.units[0]!.souls, 12);
    assert.deepEqual(
      party.units.slice(1).map((unit) => unit.souls),
      [5, 5, 5, 5, 5]
    );
    assert.equal(
      party.units.reduce((total, unit) => total + (unit.souls ?? 0), 0),
      37,
      '§3: thirty-seven aboard the party'
    );
    assert.equal(party.structures, undefined, '§3: no refit and no Spire');
    assert.equal(party.emitters, undefined);
  });

  it('gives every hull its own name, its own row and its own role', () => {
    // §4.1, and the first document in the bible to want `MissionUnit.role`'s
    // singular half six times over. Six roles, one hull each, and the count
    // each row asks for is one.
    const roles = party.units.map((unit) => unit.role);
    assert.deepEqual(roles, ['voice', 'first', 'second', 'third', 'fourth', 'fifth']);
    assert.equal(new Set(roles).size, 6, '§4: a loss is read alone');
    for (const role of roles) {
      const named = CHORD_NINETEEN.objectives.filter(
        (o) => o.predicate.kind === 'survive' && o.predicate.role === role
      );
      assert.equal(named.length, 1, `${role}: one row, and exactly one`);
    }
  });

  it('seats the watch as two weapons-cold hulls with no role and no faction of the player’s', () => {
    // §5: the watch is right, and the mission never lets it become an attack.
    // The roles rule from the other side — a role here would put another party
    // inside a counter the player is shown.
    const watch = CHORD_NINETEEN.parties.find((p) => p.slot !== CHORD_NINETEEN.playerSlot)!;
    assert.equal(CHORD_NINETEEN.parties.length, 2, '§2: three slots, and the court is empty');
    assert.equal(watch.faction, Faction.Directorate);
    assert.equal(watch.units.length, 2, '§5: two Abyssal Submersibles');
    for (const unit of watch.units) {
      assert.equal(unit.armed, undefined, '§5: weapons-cold');
      assert.equal(unit.role, undefined, '§5: it is not in the count');
    }
    assert.equal(SUBMERSIBLE.sigIdle, 22, '§5: 22 idle');
    assert.equal(SUBMERSIBLE.sigCruise, 28, '§5: 28 under way');
    assert.equal(SUBMERSIBLE.hyd, 85, '§5: HYD 85');
  });

  it('hands over the ping, strikes the yard, and orders no silence', () => {
    // §3, §13's "seven locks" row: one is authored and the six that are not
    // are the point. campaign.md §10 withholds the ping until mission 3 of
    // every campaign, and this is mission 3.
    const locked = new Set(CHORD_NINETEEN.locks.map((lock) => lock.ability));
    assert.deepEqual([...locked], ['construction'], '§3: a committal builds nothing');
    for (const ability of [
      'activeSonar',
      'weapons',
      'torpedoes',
      'mines',
      'depthCharges',
      'noisemakers',
    ] as const) {
      assert.ok(!locked.has(ability), `§3 leaves ${ability} unstruck and the literal strikes it`);
    }
    assert.equal(CHORD_NINETEEN.sigBudget, 80, '§4, §9: the interval’s own figure');
    assert.equal(CHORD_NINETEEN.silenceCeilingSig, 100, '§9: no silence order');
    assert.equal(CHORD_NINETEEN.debtCapS, 0);
    assert.equal(CHORD_NINETEEN.escortRadiusM, 0);
    assert.equal(CHORD_NINETEEN.arrayTag, undefined, '§9: no array to lend');
    assert.equal(CHORD_NINETEEN.startingNodules, 0, '§3: nothing to buy and nothing to spend');
    assert.equal(CHORD_NINETEEN.fauna, false, '§2: every animal here is authored');
  });

  it('prices Silent Running twice, exactly as §3 does', () => {
    // §3's fifth item, and the reason the button is a bad trade in this water:
    // a hull at 8 is heard by a Hollow at Interest from 203 m and the same
    // hull showing its wake at cruise from 105 — silence is *louder to the
    // walls than facing is*. And a hull that runs quiet to play an interval
    // loses the interval, which `applySoundings` enforces rather than this.
    const wake = CORVETTE.sigCruise * DIRECTIONAL_SIGNATURE.WAKE;
    assert.equal(wake.toFixed(1), '2.8', '§3: the wake at 2.8');
    assert.equal(Math.round(rangeAt(SILENT_RUNNING.SIG_MAX, HOLLOW.hyd, HOLLOW.interest)), 203);
    assert.equal(Math.round(rangeAt(wake, HOLLOW.hyd, HOLLOW.interest)), 105);
    assert.ok(
      rangeAt(SILENT_RUNNING.SIG_MAX, HOLLOW.hyd, HOLLOW.interest) >
        rangeAt(wake, HOLLOW.hyd, HOLLOW.interest),
      '§3: silence is louder to the walls than facing is'
    );
    // §3's one correction against mission 1: the Knight energy term replaces
    // the hull's own burst rather than scaling it, so a Corvette firing shows
    // 38 in the cone and not 53.
    assert.equal(FACTION_COMBAT.ENERGY.FACTION, Faction.Hadron);
    assert.equal(FACTION_COMBAT.ENERGY.FIRING_SIG, 10, '§3: +10 and not +25');
    assert.equal(CORVETTE.sigCruise + FACTION_COMBAT.ENERGY.FIRING_SIG, 38);
  });
});

describe('the nineteen, as docs/mission-nineteen.md §6 lays them out', () => {
  it('is nineteen points in two rows, at 400 m, twenty seconds, and the eightieth', () => {
    assert.equal(soundings.length, 19, '§6: nineteen soundings, nineteen names');
    for (const sounding of soundings) {
      assert.equal(sounding.radiusM, 400, '§6: within four hundred metres');
      assert.equal(sounding.holdTicks, 20 * SIM.TICK_HZ, '§6: held twenty seconds');
      assert.equal(sounding.sig, 80, '§6: at SIG 80, Aptitude’s figure unchanged');
    }
    const north = soundings.filter((sounding) => sounding.y === 1750);
    const south = soundings.filter((sounding) => sounding.y === 2250);
    assert.equal(north.length, 10, '§6: ten at y 1,750');
    assert.equal(south.length, 9, '§6: nine at y 2,250');
    assert.deepEqual(
      north.map((sounding) => sounding.x),
      [250, 750, 1250, 1750, 2250, 2750, 3250, 3750, 4250, 4750],
      '§6: from x 250 in steps of 500'
    );
    assert.deepEqual(
      south.map((sounding) => sounding.x),
      [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500],
      '§6: from x 500 in steps of 500'
    );
    // §6: "Neighbours are 500 m apart along a row and 559 m across the rows."
    assert.equal(Math.hypot(250, 500).toFixed(0), '559');
  });

  it('gives the Voice one interval, and the Corvettes four, four, four, three and three', () => {
    // §4.4 — an interval is played by the hull it was given to, and a hull the
    // mission has lost takes its intervals with it. The distribution is the
    // mission's argument stated as a roster rather than as a sentence.
    const byCarrier = new Map<string, number>();
    for (const sounding of soundings) {
      byCarrier.set(sounding.tag, (byCarrier.get(sounding.tag) ?? 0) + 1);
    }
    assert.deepEqual(
      party.units.map((unit) => byCarrier.get(unit.tag) ?? 0),
      [1, 4, 4, 4, 3, 3],
      '§4.4: the Voice one, the Corvettes four, four, four, three and three'
    );
    assert.equal(
      [...byCarrier.values()].reduce((a, b) => a + b, 0),
      19,
      'every interval has a carrier and nobody carries a nineteenth'
    );
  });

  it('puts a coil inside nine of the nineteen metres, and outside ten', () => {
    // §4, §6 — the number the whole mission turns on, re-derived from the
    // authored coordinates rather than read off §6's last column: 500 m in
    // three dimensions, less fifty of vertical, is 497.5 m across the ground.
    assert.equal(REACH_M.toFixed(3), '497.494', '§4: 497 m horizontal');
    assert.equal(DRIFT.HOLLOW_TRIGGER_RANGE_M, 500, '§4: the strike, measured like a bite');
    const inside = soundings.filter((s) => nearestCoilM(s.x, s.y) < REACH_M);
    const free = soundings.filter((s) => nearestCoilM(s.x, s.y) >= REACH_M);
    assert.equal(inside.length, 9, '§4: nine of the nineteen have a coil inside their own metre');
    assert.equal(free.length, 10, '§6: and ten are free at the point');
    assert.deepEqual(
      inside.map((s) => s.id),
      [
        'ilar-orme',
        'wen-brannock',
        'marek-vale',
        'fen-tessaly',
        'ottiline-orme',
        'talin-vale',
        'yorrick-tessaly',
        'aled-orme',
        'roelle-vale',
      ],
      '§6 says which nine, and this is them'
    );
    // §6's own distances, to the metre.
    assert.equal(Math.round(nearestCoilM(750, 1750)), 350, '§6 row 2');
    assert.equal(Math.round(nearestCoilM(1250, 1750)), 372, '§6 row 3');
    assert.equal(Math.round(nearestCoilM(1750, 1750)), 430, '§6 row 4');
    assert.equal(Math.round(nearestCoilM(4750, 1750)), 1134, '§6 row 10: the furthest metre');
    assert.equal(Math.round(nearestCoilM(4500, 2250)), 610, '§6 row 19');
    // §6 row 4: "inside by sixty-seven metres. The widest of the nine."
    assert.equal(Math.round(REACH_M - nearestCoilM(1750, 1750)), 67);
    // §6 row 2, corrected: eighty-three is 433 − 350, the reach the document
    // carried while its coils were at 2,000 m. At 1,700 the coil reaches 147 m
    // beyond the point, and the row's own 350 is unchanged.
    assert.equal(Math.round(REACH_M - nearestCoilM(750, 1750)), 147);
  });

  it('leaves every interval playable from the far edge of its own disc', () => {
    // §4: "Every interval is playable from the far edge of its own 400 m disc,
    // bow at the wall, and every one of the nine is fatal from the point
    // itself." A standing on the far side of the point from the nearest coil
    // is nearest + radius away from it, and that has to clear the reach — or
    // the mission would have authored a name nobody can enter.
    for (const sounding of soundings) {
      const nearest = nearestCoilM(sounding.x, sounding.y);
      assert.ok(
        nearest + sounding.radiusM > REACH_M,
        `${sounding.id}: no standing inside its disc is outside a coil's reach`
      );
    }
    // And the other half: the ten free points are free *at the point* and not
    // in their discs. §6's closing paragraph calls the nearest free point "610
    // m off its coil, which is two hundred and ten metres of drift" — 610 −
    // 400, measured to the edge of the disc rather than to the reach. The
    // number that decides anything is 610.3 − 497.5, so the mission's quiet
    // cruelty is 113 m and nearly twice what the sentence claims.
    const nearestFree = Math.min(
      ...soundings.map((s) => nearestCoilM(s.x, s.y)).filter((d) => d >= REACH_M)
    );
    assert.equal(Math.round(nearestFree), 610);
    assert.equal(Math.round(nearestFree - REACH_M), 113, '§6, corrected: not two hundred and ten');
  });

  it('rings a stand for each, and no way to one goes near enough a wall to be struck (#2668)', () => {
    // §6. The stand-off was the briefing's to give and the player's to work out, over marks nobody
    // had shown. Each ring is where to lie for one name, 600 m off every coil. A coil strikes a hull
    // within 500 m that is Commit-loud to it: a tone is, and a Corvette under way is from 336 m.
    const marker = (id: string) => CHORD_NINETEEN.markers.find((candidate) => candidate.id === id)!;
    const underWay = rangeAt(CORVETTE.sigCruise, HOLLOW.hyd, HOLLOW.commit);
    assert.equal(Math.round(underWay), 336, '§4');
    const middle = marker('the-middle');
    const from = [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => ({
      x: middle.x + Math.cos((deg * Math.PI) / 180) * middle.radiusM,
      y: middle.y + Math.sin((deg * Math.PI) / 180) * middle.radiusM,
    }));
    for (const sounding of soundings) {
      const ring = marker(sounding.markerId!);
      assert.deepEqual([ring.x, ring.y], [sounding.x, 2000], `${sounding.id}: not abreast of it`);
      const seats = soundings.map(({ markerId }) => marker(markerId!));
      for (const start of [...from, ...seats]) {
        const way = [start, ...standApproach(sounding, ring, { ...start, holds: false })];
        for (let i = 1; i < way.length; i++) {
          const [a, b] = [way[i - 1]!, way[i]!];
          const last = i === way.length - 1;
          for (const coil of coilPoints) {
            const offM = toSegmentM(coil.x, coil.y, a, b);
            const clearM = last ? DRIFT.HOLLOW_TRIGGER_RANGE_M : underWay;
            assert.ok(offM > clearM + 40, `${sounding.id}: ${offM.toFixed(0)} m off a coil`);
          }
        }
        const [out, rest] = [way.at(-2)!, way.at(-1)!];
        const bow = Math.atan2(rest.y - out.y, rest.x - out.x);
        assert.ok(soundingHolds(sounding, bow, rest.x, rest.y, 1670), `${sounding.id}: bow off it`);
      }
      for (const other of soundings) {
        if (other === sounding) continue;
        const apartM = Math.abs(marker(other.markerId!).x - ring.x);
        assert.ok(apartM >= 2 * ring.radiusM, `${sounding.id}: one click in two rings`);
      }
    }
  });

  it('finds room beside a stand that one of its own lies on, and keeps the name in its cone', () => {
    const sounding = soundings.find(({ id }) => id === 'yorrick-tessaly')!;
    const ring = CHORD_NINETEEN.markers.find(({ id }) => id === sounding.id)!;
    const hull = { x: 3000, y: 2000, holds: false };
    for (let at = -150; at <= 150; at += 10) {
      const parked = { x: ring.x + at, y: 2000 };
      const clear = (...places: { x: number; y: number }[]): boolean =>
        places.every(({ x, y }) => Math.hypot(x - parked.x, y - parked.y) > 90);
      const [out, rest] = standApproach(sounding, ring, hull, clear);
      assert.ok(clear(out!, rest!), `one at ${at} m: no room was found`);
      const bow = Math.atan2(rest!.y - out!.y, rest!.x - out!.x);
      assert.ok(soundingHolds(sounding, bow, rest!.x, rest!.y, 1670), `one at ${at} m: bow off it`);
    }
    const lies = standApproach(sounding, ring, { ...hull, holds: true }, () => false);
    assert.deepEqual(lies, [{ x: 3000, y: 2000 }], 'and one that holds its tone stays where it is');
  });

  it('gives the Voice the nearest free point to the Head, which is not the nearest point', () => {
    // §6 row 6 calls Ando Kalliso's "the point nearest the Head", and it is a
    // tie rather than a description: Fen Tessaly's point is exactly as far
    // from the spawn, to the metre, and both sit inside the Head's own span.
    // What is true of row 6 alone is that it is the nearest *free* point — row
    // 5 is one of the nine — which is what makes it the first interval a
    // competent party plays and the Voice's only one.
    const spawn = THE_REST.spawns[0]!;
    const fromSpawn = (s: { x: number; y: number }): number =>
      Math.hypot(s.x - spawn.x, s.y - spawn.y);
    const ando = soundings.find((s) => s.id === 'ando-kalliso')!;
    const fen = soundings.find((s) => s.id === 'fen-tessaly')!;
    assert.equal(Math.round(fromSpawn(ando)), Math.round(fromSpawn(fen)), '§6 row 6: a tie');
    assert.ok(nearestCoilM(fen.x, fen.y) < REACH_M, 'and the other half of it is contested');
    const free = soundings.filter((s) => nearestCoilM(s.x, s.y) >= REACH_M);
    assert.equal(
      free.reduce((best, s) => (fromSpawn(s) < fromSpawn(best) ? s : best)).id,
      'ando-kalliso',
      '§6 row 6, corrected: the nearest free point to the Head'
    );
    assert.equal(ando.tag, 'the-voice', '§6: and the Voice carries it');
  });

  it('shares one coil between two names twice, and one with nobody once', () => {
    // §6's rows 4 and 5, 15 and 16, and 3: "clearing it buys two names", twice,
    // and "the one no other interval shares", once. The count of names whose
    // nearest coil is a given coil is what those sentences are about.
    const buyers = coilPoints.map(
      (coil) =>
        soundings.filter((s) => {
          const nearest = nearestCoilM(s.x, s.y);
          return (
            nearest < REACH_M && Math.abs(Math.hypot(coil.x - s.x, coil.y - s.y) - nearest) < 1
          );
        }).length
    );
    assert.equal(buyers.filter((n) => n === 2).length, 2, '§6: two coils buy two names each');
    assert.equal(
      buyers.filter((n) => n === 1).length,
      5,
      '§6: and the other five contested coils buy one apiece'
    );
    assert.equal(
      buyers.reduce((a, b) => a + b, 0),
      9,
      'nine names, and every one of them accounted to a coil'
    );
    // §6's row 3 in its stronger reading, which is the one that distinguishes
    // it: five contested coils buy one name apiece, so "buys this name and
    // nothing else" is true of all five. What is true of Wen Brannock's coil
    // alone is that no *other* interval, contested or free, has it as its
    // nearest — every other coil on the map is the nearest coil of two names
    // or more. Asserted over all nineteen rather than over the nine, or the
    // row's own claim goes unchecked.
    const nearestTo = coilPoints.map(
      (coil) =>
        soundings.filter(
          (s) => Math.abs(Math.hypot(coil.x - s.x, coil.y - s.y) - nearestCoilM(s.x, s.y)) < 1
        ).length
    );
    const lonely = nearestTo.filter((n) => n === 1);
    assert.equal(lonely.length, 1, '§6: one coil, and only one, is nearest to a single interval');
    const wenCoil = coilPoints.findIndex((coil) => coil.x === 1375 && coil.y === 1400);
    assert.equal(nearestTo[wenCoil], 1, '§6 row 3: and it is the one Wen Brannock stands under');
  });
});

describe('the walls, as docs/mission-nineteen.md §4 prices them', () => {
  it('places seven coils on two walls, at the species’ own working depth, undriven', () => {
    assert.equal(coils.length, 7, '§1, §5: seven coil on the two walls');
    for (const beat of coils) {
      if (beat.kind !== 'creature') continue;
      assert.equal(beat.atTick, 0, '§9: placed with the map');
      assert.equal(beat.spawnAt?.depthM, HOLLOW.workingDepthM, '§13: 1,700 m and no other');
      assert.equal(beat.spawnAt?.depthM, 1700);
      // Placed and not driven: committed to its own spawn for no ticks at all,
      // which hands it straight back to its trigger model (§9, §13).
      assert.deepEqual(beat.driveTo, { x: beat.spawnAt!.x, y: beat.spawnAt!.y });
      assert.equal(beat.untilTick, 0);
      assert.equal(beat.loud, false, 'nothing about a coiled animal is a precursor');
    }
    assert.equal(coilPoints.filter((coil) => coil.y === 1400).length, 4, '§11: four on the north');
    assert.equal(coilPoints.filter((coil) => coil.y === 2600).length, 3, '§11: three on the south');
    // §11: fifty metres above the water the party has to work in, which is
    // what makes 497 the number rather than 500.
    assert.equal(BENCH_DEPTH_M - HOLLOW.workingDepthM, 50);
    // §1: the band straddles the Mid-Water line, 1,250-2,150 m.
    assert.equal(HOLLOW.workingDepthM - HOLLOW.depthBandM, 1250);
    assert.equal(HOLLOW.workingDepthM + HOLLOW.depthBandM, 2150);
  });

  it('classifies a coil with less than a metre to spare from a Corvette', () => {
    // §4's second movement, quoted from the shipped model: SIG 3 in PF 1.60.
    // The Corvette's Classification at 498.3 m against a reach of 497.5 is the
    // whole stand-off, and its Track at 371 is a hundred and twenty-six metres
    // too late.
    const T4 = TIER_THRESHOLD_MULTIPLIER;
    assert.equal(HOLLOW.sigIdle, 3, '§4: coiled at three');
    assert.equal(rangeAt(HOLLOW.sigIdle, CORVETTE.hyd, T4.CLASSIFICATION).toFixed(1), '498.3');
    assert.ok(
      rangeAt(HOLLOW.sigIdle, CORVETTE.hyd, T4.CLASSIFICATION) - REACH_M < 1,
      '§4: less than a metre to spare'
    );
    assert.equal(Math.round(rangeAt(HOLLOW.sigIdle, CORVETTE.hyd, T4.TRACK)), 371);
    assert.equal(Math.round(REACH_M - rangeAt(HOLLOW.sigIdle, CORVETTE.hyd, T4.TRACK)), 126);
    assert.equal(Math.round(rangeAt(HOLLOW.sigIdle, CORVETTE.hyd, T4.CONTACT)), 883);
  });

  it('hears one ninety metres earlier from the Voice, which is two seconds', () => {
    const T4 = TIER_THRESHOLD_MULTIPLIER;
    assert.equal(Math.round(rangeAt(HOLLOW.sigIdle, CRUISER.hyd, T4.CONTACT)), 1041);
    assert.equal(Math.round(rangeAt(HOLLOW.sigIdle, CRUISER.hyd, T4.BEARING)), 808);
    assert.equal(Math.round(rangeAt(HOLLOW.sigIdle, CRUISER.hyd, T4.CLASSIFICATION)), 587);
    assert.equal(Math.round(rangeAt(HOLLOW.sigIdle, CRUISER.hyd, T4.TRACK)), 438);
    const earlier =
      rangeAt(HOLLOW.sigIdle, CRUISER.hyd, T4.CLASSIFICATION) -
      rangeAt(HOLLOW.sigIdle, CORVETTE.hyd, T4.CLASSIFICATION);
    assert.equal(Math.round(earlier), 89, '§4’s ninety metres, to the metre it actually is');
    assert.equal(Math.round(earlier / CRUISER.speed), 2, '§4: two seconds at the Voice’s 45 m/s');
    assert.equal(
      Math.round(REACH_M - rangeAt(HOLLOW.sigIdle, CRUISER.hyd, T4.TRACK)),
      60,
      '§4: her Track is sixty metres inside the reach'
    );
  });

  it('costs 640 HP to clear, which is 3.6 seconds under six guns and 23 under one', () => {
    // §4: "Clearing one is 640 HP." The guns are the roster's, so the arithmetic
    // moves if the roster does — which is the point of deriving it here.
    assert.equal(HOLLOW.maxHp, 640);
    const cruiserDps = CRUISER.attackDamage / CRUISER.attackCooldownS;
    const corvetteDps = CORVETTE.attackDamage / CORVETTE.attackCooldownS;
    assert.equal(cruiserDps, 40, '§4: 40/s from the Voice');
    assert.equal(corvetteDps.toFixed(1), '27.8', '§4: 27.8/s from each Corvette');
    const array = cruiserDps + 5 * corvetteDps;
    assert.equal(Math.round(array), 179, '§4: 179/s together');
    assert.equal((HOLLOW.maxHp / array).toFixed(1), '3.6', '§4: 3.6 seconds under all six guns');
    assert.equal((HOLLOW.maxHp / corvetteDps).toFixed(1), '23.0', '§4: 23.0 under one Corvette');
    // §4: a wound springs the strike, the lunge covers 400 m in 5.3 seconds,
    // and the strike is 55/s.
    assert.equal(HOLLOW.speed, 75);
    assert.equal((400 / HOLLOW.speed).toFixed(1), '5.3');
    assert.equal(HOLLOW.damagePerS, 55);
    assert.equal((CORVETTE.maxHp / HOLLOW.damagePerS).toFixed(1), '7.6', '§4: a Corvette dies');
    assert.equal((CRUISER.maxHp / HOLLOW.damagePerS).toFixed(1), '21.8', '§4: and the Voice');
  });

  it('is inaudible from anywhere the party has not already nearly reached', () => {
    // §7's inverse of Intake's opening: the player crosses this map hearing a
    // coil only when already inside a Classification of it. The nearest coil
    // to the Head is further than the Voice can hear one.
    const T4 = TIER_THRESHOLD_MULTIPLIER;
    const head = { x: 2500, y: 375 };
    const nearest = nearestCoilM(head.x, head.y);
    assert.ok(
      nearest > rangeAt(HOLLOW.sigIdle, CRUISER.hyd, T4.CONTACT),
      `§7: the walls are ${Math.round(nearest)} m off the spawn against 1,041 m of contact`
    );
    // §7: a strike is heard everywhere. SIG 60 reaches the Voice from 6,769 m
    // against a map whose longest diagonal is 6,403.
    assert.equal(HOLLOW.sigActive, 60);
    assert.equal(Math.round(rangeAt(HOLLOW.sigActive, CRUISER.hyd, T4.CONTACT)), 6769);
    assert.ok(
      rangeAt(HOLLOW.sigActive, CRUISER.hyd, T4.CONTACT) >
        Math.hypot(THE_REST.widthM, THE_REST.heightM)
    );
    assert.equal(Math.round(Math.hypot(THE_REST.widthM, THE_REST.heightM)), 6403);
  });
});

describe('the instrument, as docs/mission-nineteen.md §4 prices the ping', () => {
  it('hands over nine hundred metres for three seconds, and triples what hears it', () => {
    assert.equal(
      ACTIVE_SONAR.REVEAL_RADIUS_M,
      900,
      '§4, §12: nine hundred metres of wall, exactly'
    );
    assert.equal(ACTIVE_SONAR.REVEAL_DURATION_S, 3, '§4: for three seconds');
    assert.equal(ACTIVE_SONAR.EMITTER_SIG, 95, 'systems-echo.md §5: SIG 95 omnidirectional');
    assert.equal(ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER, 3, '§4: fauna aggro is tripled');
    assert.equal(ACTIVE_SONAR.EMITTER_SIG * ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER, 285);
  });

  it('makes the pinger Commit-loud to a wall at 1,434 m and to the basin at 1,479', () => {
    // §4's third movement, and the three numbers the briefing quotes. `heard`
    // is a detection ratio scaled by the ping multiplier (`fauna.ts`), so the
    // range is where the unscaled ratio reaches the threshold over three.
    const ping = (hyd: number, threshold: number): number =>
      rangeAt(ACTIVE_SONAR.EMITTER_SIG, hyd, threshold / ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER);
    assert.equal(
      Math.round(ping(HOLLOW.hyd, HOLLOW.commit)),
      1434,
      '§4, §12: fourteen thirty-four'
    );
    assert.equal(Math.round(ping(HOLLOW.hyd, HOLLOW.interest)), 1891);
    assert.equal(Math.round(ping(SOUNDER.hyd, SOUNDER.commit)), 1479, '§4: the basin, from a ping');
    assert.equal(
      Math.round(
        rangeAt(ACTIVE_SONAR.EMITTER_SIG, SUBMERSIBLE.hyd, TIER_THRESHOLD_MULTIPLIER.TRACK)
      ),
      4486,
      '§4: the watch resolves the pinger at Track from the whole trench'
    );
  });

  it('does not arm the trench, because Commit-loud is not a state a wall stays in', () => {
    // §4's rule, stated as the geometry it rests on: `hollowStage` reads Commit
    // *and* the 500 m in three dimensions together, so a hull that is
    // Commit-loud from a kilometre away is a hull the wall watches and does
    // not answer. The ping's Commit range is nearly three times the trigger.
    const commitRange = rangeAt(
      ACTIVE_SONAR.EMITTER_SIG,
      HOLLOW.hyd,
      HOLLOW.commit / ACTIVE_SONAR.FAUNA_AGGRO_MULTIPLIER
    );
    assert.ok(
      commitRange > DRIFT.HOLLOW_TRIGGER_RANGE_M * 2,
      'proximity is the trigger; loudness alone never springs one'
    );
    // And the same rule from the sounding's side (§4): a tone at 80 commits a
    // coil from 648 m and interests it from 855, and a Corvette at cruise
    // commits one from 336 — every one of them outside the 500 m trigger, or
    // well inside it, and none of them a state.
    assert.equal(Math.round(rangeAt(80, HOLLOW.hyd, HOLLOW.commit)), 648);
    assert.equal(Math.round(rangeAt(80, HOLLOW.hyd, HOLLOW.interest)), 855);
    assert.equal(Math.round(rangeAt(CORVETTE.sigCruise, HOLLOW.hyd, HOLLOW.commit)), 336);
  });
});

describe('the objective, as docs/mission-nineteen.md §8 chooses it', () => {
  it('is eight rows, seven terminal, and not one of them a keystone', () => {
    assert.equal(CHORD_NINETEEN.objectives.length, 8, '§8: eight rows');
    const terminal = CHORD_NINETEEN.objectives.filter((o) => o.terminal === true);
    assert.deepEqual(
      terminal.map((o) => o.id),
      [
        'the-nineteen',
        'the-voice-answers',
        'first-answers',
        'second-answers',
        'third-answers',
        'fourth-answers',
        'fifth-answers',
      ],
      '§8: seven terminal, in the document’s order'
    );
    for (const o of CHORD_NINETEEN.objectives) {
      assert.notEqual(o.keystone, true, '§8: the Order does not rank a rest against a hull');
      assert.ok(o.reading !== undefined, `${o.id}: read out at the close`);
      assert.equal(o.revealAtTick, undefined, '§9: all eight rows are on the panel at 00:00');
    }
    assert.deepEqual(objective('the-nineteen').predicate, { kind: 'sound', count: 19 });
    assert.equal(objective('the-nineteen').markerId, 'the-rest');
    assert.equal(CHORD_NINETEEN.markers[0]!.radiusM, 2250, '§8: one circle over the whole trench');
    assert.equal(
      CHORD_NINETEEN.markers.length,
      21,
      '§11: and the middle of it, and nineteen stands'
    );
  });

  it('makes the six named rows standing, which is the substitution §8 is about', () => {
    // §8: an `extract` row over a region the party is seated in latches Met on
    // the first pass and is never re-derived, so a hull the walls took at 09:00
    // would read *home* at 18:00 beside a wreck. Only `quiet` and `survive` are
    // standing, so `survive` is the row that can say *is home* and mean *now*.
    for (const id of [
      'the-voice-answers',
      'first-answers',
      'second-answers',
      'third-answers',
      'fourth-answers',
      'fifth-answers',
    ]) {
      const row = objective(id);
      assert.equal(row.predicate.kind, 'survive', '§8: survive and not extract');
      assert.equal(row.predicate.kind === 'survive' ? row.predicate.count : NaN, 1);
      assert.ok(isStanding(row.predicate), '§8: able to go from Met back to Pending');
      // §4.1: the player is shown all six at 00:00, all six reading Met.
      assert.equal(row.initial, ObjectiveStatus.Met);
      assert.match(row.reading!.met, /is home\.$/);
      assert.match(row.reading!.unmet, /Say the name to the house yourself/);
    }
    assert.ok(
      !isStanding(objective('the-nineteen').predicate),
      'the count is a thing that happened'
    );
  });

  it('runs its full eighteen minutes without the flag, because the count is terminal', () => {
    // §9: "The court's rule is in force — `runsItsLength` is omitted." Six
    // standing rows read Met at tick zero, so the only thing between this
    // literal and a mission that closes on its first pass is the count, which
    // is terminal and cannot be met before a twenty-second hold has run.
    assert.equal(CHORD_NINETEEN.runsItsLength, undefined, '§9: the court’s rule is in force');
    const terminalMetAtZero = CHORD_NINETEEN.objectives
      .filter((o) => o.terminal === true)
      .filter((o) => o.initial === ObjectiveStatus.Met);
    assert.equal(terminalMetAtZero.length, 6, 'the six named rows, and only those');
    const count = objective('the-nineteen');
    assert.equal(count.terminal, true);
    assert.equal(count.initial, ObjectiveStatus.Pending, 'so tick zero is not a close');
  });

  it('reads the count out and never ranks it', () => {
    // §8, §9: the tolerance is sixty seconds at Classification, read out at the
    // close and unable to touch Complete, Partial or Lost. Nothing else keys on
    // it — the only mechanism attached to it is a sentence.
    const row = objective('the-count');
    assert.notEqual(row.terminal, true, '§8: read out, never ranked');
    assert.deepEqual(row.predicate, {
      kind: 'tolerance',
      ticks: 60 * SIM.TICK_HZ,
      tier: ResolutionTier.Classification,
    });
    assert.equal(row.predicate.kind === 'tolerance' ? row.predicate.ticks : NaN, 3600);
  });

  it('reads all three of Sull’s results, in the register', () => {
    assert.match(CHORD_NINETEEN.epilogue[MissionOutcome.Complete], /^Nineteen\. Entered, and six/);
    assert.match(CHORD_NINETEEN.epilogue[MissionOutcome.Complete], /Go and be dry\.$/);
    assert.match(CHORD_NINETEEN.epilogue[MissionOutcome.Partial], /^What was played is entered\./);
    assert.match(CHORD_NINETEEN.epilogue[MissionOutcome.Partial], /it is not mine to say\.$/);
    assert.match(
      CHORD_NINETEEN.epilogue[MissionOutcome.Lost],
      /^The trench has kept a count it was not owed\./
    );
    // §8's middle rung is wide on purpose: seven terminal rows and no keystone
    // means Partial covers nineteen names and five hulls home as well as no
    // names and one hull home, and the Order does not grade inside it.
    assert.equal(
      CHORD_NINETEEN.objectives.filter((o) => o.terminal === true).length,
      7,
      'seven rungs and one middle'
    );
  });
});

describe('the beat table, as docs/mission-nineteen.md §9 clocks it', () => {
  const beats = CHORD_NINETEEN.beats;
  const moves = beats.filter((beat) => beat.kind === 'move');
  const resolve = beats.find((beat) => beat.kind === 'resolve')!;
  const transit = beats.find(
    (beat) => beat.kind === 'creature' && beat.tag === 'the-basin' && beat.loud
  )!;

  it('walks the watch six legs on the axis, at 60 m/s, both hulls together', () => {
    // §7, §9: six authored legs, 1,300 m in twenty-two seconds, then two and a
    // half minutes of standing. The pair is authored rather than an AI patrol
    // for mission-sorrowgate.md §9's standing reason: the trench is why, and
    // the beats are when.
    assert.equal(moves.length, 12, '§9: six legs, two hulls each');
    const ticks = [...new Set(moves.map((beat) => beat.atTick))];
    assert.deepEqual(ticks, [T(1), T(4), T(7), T(10), T(13), T(15)], '§9: the six leg times');
    const lead = moves.filter((beat) => beat.kind === 'move' && beat.tag === 'watch-one');
    assert.deepEqual(
      lead.map((beat) => (beat.kind === 'move' ? beat.x : NaN)),
      [3500, 2000, 1000, 2000, 3500, 4800],
      '§9: west to a thousand, back east, and station resumed'
    );
    for (const beat of moves) {
      if (beat.kind !== 'move') continue;
      assert.equal(beat.y, beat.tag === 'watch-one' ? 2000 : 2080, '§9: the pair keeps its offset');
      assert.equal(beat.depthM, undefined, '§11: every leg is flown at the seated 2,100 m');
    }
    // §9: 1,300 m in twenty-two seconds at the roster's 60 m/s.
    assert.equal(SUBMERSIBLE.speed, 60);
    assert.equal(Math.round((4800 - 3500) / SUBMERSIBLE.speed), 22);
    // §9: 250 m from the north row in plan and 350 m below it, at the closest.
    assert.equal(2000 - 1750, 250);
    assert.equal(2100 - BENCH_DEPTH_M, 350);
  });

  it('listens in two windows totalling eleven minutes, and files on what it hears', () => {
    const sweep = CHORD_NINETEEN.sweep!;
    assert.deepEqual(sweep.tags, ['watch-one', 'watch-two'], '§5: both hulls listen');
    assert.deepEqual(sweep.windows, [
      { fromTick: T(1), untilTick: T(7) },
      { fromTick: T(10), untilTick: T(15) },
    ]);
    const minutes = sweep.windows.reduce(
      (total, pass) => total + (pass.untilTick - pass.fromTick) / (60 * SIM.TICK_HZ),
      0
    );
    assert.equal(minutes, 11, '§8: two windows totalling eleven minutes');
    assert.equal(sweep.scene, undefined, 'the Order is never shown the record it is entered in');
    assert.match(sweep.filedReading, /^Intervals were heard entered over the axis/, '§8, verbatim');
    // §8: the sweep files on every run and the document says so rather than
    // pretending it is a risk — a working hull at Contact from nine and a half
    // kilometres, on a map 5 km wide.
    assert.equal(Math.round(rangeAt(80, SUBMERSIBLE.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT)), 9582);
    assert.equal(
      Math.round(rangeAt(80, SUBMERSIBLE.hyd, TIER_THRESHOLD_MULTIPLIER.CLASSIFICATION)),
      5404
    );
    assert.ok(rangeAt(80, SUBMERSIBLE.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT) > THE_REST.widthM);
  });

  it('lifts the basin at 16:30 and closes ninety seconds later, which is not a conclusion', () => {
    // §8, §9: the close is a failure the player can hear coming, so the resolve
    // is *not* marked a conclusion and campaign.md §10's sixty seconds are paid
    // out of the transit rather than waived.
    assert.equal(transit.atTick, T(16, 30), '§9: the basin lifts off the Deep End');
    assert.equal(transit.kind === 'creature' ? transit.loud : false, true);
    assert.equal(resolve.atTick, T(18), '§9: the close');
    assert.equal(resolve.kind === 'resolve' ? resolve.conclusion : true, undefined);
    const leadS = (resolve.atTick - transit.atTick) / SIM.TICK_HZ;
    assert.equal(leadS, 90, '§8: ninety seconds against §10’s sixty');
    assert.ok(leadS >= MISSION.FAILURE_TELEGRAPH_S);
    // §9: driven west along the axis at 1,800 m, fifty metres under the bench,
    // and at x ≈ 2,000 when Sull reads the count — which is under the Head.
    const drive = transit.kind === 'creature' ? transit.driveTo : { x: NaN, y: NaN, depthM: NaN };
    assert.deepEqual(drive, { x: 200, y: 2000, depthM: 1800 });
    assert.equal(1800 - BENCH_DEPTH_M, 50, '§8: fifty metres under the bench');
    assert.equal(SOUNDER.speed, 30);
    // §8, §9: "at 30 m/s the basin is at x ≈ 2,000 when she does, which is
    // under the Head". Derived along the authored line rather than off §11's
    // x alone, because the basin is not seated on the axis — see the seating
    // test below and the note on `BASIN` in the literal — so the ninety
    // seconds are 2,700 m of a diagonal that converges on the axis rather
    // than 2,700 m down it. It still stands under the Head at the close.
    const spawn = placedBasin();
    const runM = SOUNDER.speed * leadS;
    const legM = Math.hypot(drive.x - spawn.x, drive.y - spawn.y);
    const atCloseX = spawn.x + ((drive.x - spawn.x) * runM) / legM;
    // The Head's span is read off the painted ground, every cell at its
    // 1,600 m, because §11 draws it as a spur rather than a box (#1157).
    const terrain = terrainFor(THE_REST);
    const headColumns: number[] = [];
    for (let y = THE_REST.cellM / 2; y < THE_REST.heightM; y += THE_REST.cellM) {
      for (let x = THE_REST.cellM / 2; x < THE_REST.widthM; x += THE_REST.cellM) {
        if (terrain.floorAt(x, y) === 1600) headColumns.push(x);
      }
    }
    const headWest = Math.min(...headColumns) - THE_REST.cellM / 2;
    const headEast = Math.max(...headColumns) + THE_REST.cellM / 2;
    assert.equal(Math.round(runM), 2700, '§9: ninety seconds at the roster’s 30 m/s');
    assert.ok(
      atCloseX >= headWest && atCloseX <= headEast,
      `§8: the basin is at x ${atCloseX.toFixed(0)} at 18:00, and the Head spans ` +
        `${headWest}–${headEast}`
    );
    assert.equal(Math.round(atCloseX / 100) * 100, 2000, '§8: x ≈ 2,000');
    // §8: it takes the Voice and no Corvette. The footprint is a body plus a
    // hull radius, and the Corvette is under the threshold entirely.
    assert.ok(CRUISER.hullLengthM >= DRIFT.TRANSIT_MIN_HULL_M, '§8: the Voice at 130 m is ground');
    assert.ok(CORVETTE.hullLengthM < DRIFT.TRANSIT_MIN_HULL_M, '§8: and no Corvette is');
    assert.equal(SOUNDER.lengthM / 2 + CRUISER.hullLengthM / 2, 102.5, '§8: 102 m either side');
    // §7: calling at 100, which is the loudest thing in the game.
    assert.equal(SOUNDER.sigActive, 100);
    assert.equal(
      Math.round(rangeAt(SOUNDER.sigActive, CRUISER.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT)),
      9316
    );
    assert.equal(
      Math.round(rangeAt(SOUNDER.sigIdle, CRUISER.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT)),
      5655,
      '§7: and cruising at 45 before that'
    );
  });

  it('places the basin at its own working depth and drives it at an authored one', () => {
    // §13's seam: a *placed* animal holds `workingDepthM` and no other, and the
    // only thing that holds an authored depth is a driven creature. So the
    // basin sits at 2,000 m until 16:30 and runs its transit at 1,800.
    const placed = beats.find(
      (beat) => beat.kind === 'creature' && beat.tag === 'the-basin' && beat.atTick === 0
    )!;
    assert.equal(placed.kind === 'creature' ? placed.spawnAt?.depthM : NaN, SOUNDER.workingDepthM);
    assert.equal(SOUNDER.workingDepthM, 2000);
    assert.equal(placed.kind === 'creature' ? placed.untilTick : NaN, 0, 'placed and not driven');
    assert.equal(placed.kind === 'creature' ? placed.loud : true, false);
    // §11: the Sounder's band reaches the Deep End's floor and the bench alike.
    assert.equal(SOUNDER.workingDepthM - SOUNDER.depthBandM, 1300);
    assert.equal(SOUNDER.workingDepthM + SOUNDER.depthBandM, 2700);
  });

  it('seats the basin out of the watch’s hearing, which §11’s own coordinate is not', () => {
    // **The one place this literal does not transcribe §11**, and the test
    // that says why. §11 seats the basin at (4,700, 2,000): a hundred metres
    // from the watch's station and squarely on the line the watch walks west
    // at 01:00. A placed Sounder is released to its own trigger model on the
    // first mission pass (§9, §13), and it hears a Submersible idle at 22
    // from 362 m, commits from 298, reaches 260 and does 220 a second — so
    // from §11's coordinate the basin has eaten both watch hulls by 00:12 of
    // every run, which takes the six legs, the Watch-Speaker's 04:00 line,
    // the sweep's filing and `the-count` down with them. Nothing in §8, §9 or
    // §12 survives that, and no reading of the table catches it.
    //
    // So the rule this holds is the one §11 needed and did not state: the
    // basin stands clear of every metre of the watch's authored patrol by
    // more than a Submersible under way can reach.
    const basin = placedBasin();
    assert.equal(
      basin.depthM,
      SOUNDER.workingDepthM,
      '§13: a placed animal keeps this and no other'
    );
    const terrain = terrainFor(THE_REST);
    assert.equal(terrain.floorAt(basin.x, basin.y), 2400, '§5, §11: in the Deep End');
    assert.ok(terrain.admits(basin.x, basin.y, basin.depthM));
    const interestM = rangeAt(SUBMERSIBLE.sigCruise, SOUNDER.hyd, SOUNDER.interest);
    assert.equal(Math.round(interestM), 421, 'a Submersible under way, at the basin’s Interest');
    for (const tag of ['watch-one', 'watch-two']) {
      const path = legsOf(tag);
      assert.equal(path.length, 7, '§9: a seat and six legs');
      for (let i = 1; i < path.length; i++) {
        const plan = toSegmentM(basin.x, basin.y, path[i - 1]!, path[i]!);
        const solid = Math.hypot(plan, WATCH_DEPTH_M - basin.depthM);
        assert.ok(
          solid > interestM,
          `${tag} leg ${i} passes ${solid.toFixed(0)} m from the basin, inside its ` +
            `${interestM.toFixed(0)} m of Interest`
        );
        assert.ok(solid > SOUNDER.attackRangeM * 2, `${tag} leg ${i} is inside twice its reach`);
      }
    }
  });

  it('speaks three times on the clock, and five times on a standing rule', () => {
    // §9, §12. Kalliso speaks exactly twice in the whole mission: on the first interval, whenever
    // the party plays it, and once past the middle of the nineteen, or at 09:00 where it is not past
    // it yet. That one was on the clock alone, and a committal whose marks are shown can be over by
    // 03:00 (#2668).
    const says = beats.filter((beat) => beat.kind === 'say');
    assert.deepEqual(
      says.map((beat) => beat.atTick),
      [0, T(4), T(12), T(16, 45)],
      '§9: the committal order, the watch, Sull, and the basin'
    );
    const conditionals = CHORD_NINETEEN.conditionalBeats ?? [];
    assert.equal(conditionals.length, 5, '§9: five conditional beats, in no order');
    for (const beat of conditionals) {
      assert.equal(beat.kind, 'say', '§9: no conditional beat touches the walls');
    }
    const kalliso = conditionals.filter(
      (beat) => beat.kind === 'say' && beat.speaker.includes('Kalliso')
    );
    assert.deepEqual(
      kalliso.map((beat) => [beat.when, beat.notBeforeTick, beat.choiceGroup !== undefined]),
      [
        [{ kind: 'sound', count: 1 }, undefined, false],
        [{ kind: 'sound', count: 10 }, undefined, true],
        [{ kind: 'sound', count: 0 }, T(9), true],
      ],
      '§2, §9: the first interval, and the tenth or the ninth minute'
    );
    for (const beat of kalliso) assert.equal(beat.whileAfloat, 'the-voice', '§2: it is her hull');
    const [first, tenth, ninth] = kalliso.map((beat) => (beat.kind === 'say' ? beat.text : ''));
    assert.match(first!, /^That is one of them\./, '§12, on the tally rather than the clock');
    assert.match(
      tenth!,
      /^Nineteen\. We can replace the hulls in a season and the Knights in never\.$/,
      '§12, verbatim'
    );
    assert.equal(tenth, ninth, 'one line, by whichever comes first');
    assert.deepEqual(
      conditionals.filter((beat) => !kalliso.includes(beat)).map((beat) => beat.when),
      [
        { kind: 'sound', count: 19 },
        { kind: 'tolerance', ticks: 60 * SIM.TICK_HZ, tier: ResolutionTier.Classification },
      ],
      '§9: on the nineteenth, and on sixty seconds at Classification'
    );
  });

  it('arrives on the bench announced and climbs home silent', () => {
    // §7's last row: 1,600 m to 1,750 is 150 m at 45 m/s — three and a third
    // seconds at a SIG floor of 72 — which is a Track to the watch from
    // 3,772 m. The Order arrives announced, every time, and the climb is free.
    assert.equal(DEPTH.DESCENT_RATE_MPS, 45);
    assert.equal(DEPTH.DESCENT_SIG, 72);
    assert.equal(DEPTH.ASCENT_RATE_MPS, 15, '§7: and the climb home is silent');
    assert.equal(((BENCH_DEPTH_M - 1600) / DEPTH.DESCENT_RATE_MPS).toFixed(2), '3.33');
    assert.equal(
      Math.round(rangeAt(DEPTH.DESCENT_SIG, SUBMERSIBLE.hyd, TIER_THRESHOLD_MULTIPLIER.TRACK)),
      3772
    );
  });
});

/**
 * The sweep, played — and the reason `MISSION.SWEEP_BEND_DEG` exists.
 *
 * `MissionRuntime.file` used to order the sweeping hulls *to* the position they
 * heard, and this is the map where that stopped being a detail: the first
 * window opens at 01:00, the pair hears the party from anywhere on the Rest,
 * and both hulls then flew 2,800 m into six armed Knight hulls that auto-engage
 * on slot alone. A run in which the player did nothing had no watch by 02:30,
 * and the watch is the only observer here that can classify anybody — so §8's
 * count could not be met by playing well or by playing at all.
 *
 * docs/mission-tend.md §6 had always said the course "bends a few degrees",
 * so the fix was to make the runtime do what the bible already specified.
 * These two cases are what would notice it being undone.
 */
describe('the sweep bends and does not intercept — docs/mission-tend.md §6', () => {
  const hulls = defineQuery([Unit, Owner, Position, Health]);
  const STEP_MS = 1000 / SIM.TICK_HZ;

  const played = (seconds: number) => {
    const match = new Match(missionMapById(CHORD_NINETEEN.mapId)!, {
      mission: CHORD_NINETEEN,
      fauna: false,
      seed: 4,
    });
    const world = (match as unknown as { world: Parameters<typeof hulls>[0] }).world;
    const watch = hulls(world).filter((eid) => Owner.slot[eid] !== CHORD_NINETEEN.playerSlot);
    const seats = watch.map((eid) => ({ x: Position.x[eid]!, y: Position.y[eid]! }));
    for (let tick = 0; tick < seconds * SIM.TICK_HZ; tick++) {
      match.update(STEP_MS);
      match.takeMissionView();
    }
    return { watch, seats };
  };

  it('leaves the watch alive through a run in which the player gives no order', () => {
    // Five minutes, which is past the first window at 01:00 and past the leg
    // that used to end in the player's guns at about 02:30.
    const { watch } = played(300);
    assert.equal(watch.length, 2, '§5: the two hulls of the watch');
    for (const eid of watch) {
      assert.ok(
        Health.hp[eid]! > 0,
        `§5: the watch never fires and is never fired on — hull ${eid} is at ${Health.hp[eid]}`
      );
    }
  });

  it('keeps the bent pair on their own chart rather than on the party', () => {
    // The bend is bounded, so after it the pair is still in the eastern half of
    // the map it patrols. The party opens in the west, and the old behaviour put
    // both hulls within a few hundred metres of it.
    const { watch } = played(150);
    for (const eid of watch) {
      assert.ok(
        Position.x[eid]! > 2500,
        `§9: the watch holds its own water — hull ${eid} is at x ${Position.x[eid]!.toFixed(0)}`
      );
    }
    assert.ok(MISSION.SWEEP_BEND_DEG > 0 && MISSION.SWEEP_BEND_DEG <= 15, '§6: a few degrees');
  });
});

/**
 * #1319 — a phantom claims a seat from the order of battle, never a skirmish's
 * hull. The Rest is crystal country (§11) and §3 unlocks the ping, so the
 * Voice's returns from the Shoulders carry phantoms; the only other party
 * seats two Abyssal Submersibles at 2,100 m, and that is the only thing a
 * phantom here may claim. On main they claimed hulls from the roster at their
 * delivery depth, a Corvette or a Chorister at 600 m among them, which no party fields.
 */
describe('phantoms claim the order of battle — docs/systems-echo.md §3, #1319', () => {
  const hulls = defineQuery([Unit, Owner, Position]);
  /** Shoulder water beside the Deep End: scattered, and within a ping of 2,100 m water. */
  const SHOULDER = { x: 4800, y: 600 };

  function ping(seed: number, at: { x: number; y: number } | null, withoutWatch = false) {
    const match = new Match(THE_REST, { mission: CHORD_NINETEEN, seed, fauna: false });
    const player = CHORD_NINETEEN.playerSlot;
    const all = hulls(match.world);
    const voice = all.find((e) => Owner.slot[e] === player && Unit.kind[e] === UnitKind.Cruiser)!;
    if (withoutWatch) {
      for (const eid of all) if (Owner.slot[eid] !== player) removeEntity(match.world, eid);
    }
    if (at !== null) {
      Position.x[voice] = at.x;
      Position.y[voice] = at.y;
    }
    assert.ok(
      match.world.terrain.scatterAt(Position.x[voice]!, Position.y[voice]!),
      'the premise: the Voice pings from scattered water'
    );
    match.activeSonar(player, voice);
    const contacts =
      match.echo
        .run(
          match.world,
          CHORD_NINETEEN.parties.map((p) => p.slot)
        )
        .contactsBySlot.get(player) ?? [];
    return contacts.filter((c) => match.echo.entityForHandle(player, c.id) === undefined);
  }

  function assertSeats(phantoms: ReturnType<typeof ping>, seed: number): void {
    for (const phantom of phantoms) {
      assert.equal(phantom.faction, Faction.Directorate, `seed ${seed}: the watch's navy`);
      assert.equal(phantom.kind, UnitKind.AbyssalSubmersible, `seed ${seed}: the watch's hull`);
      assert.equal(phantom.depth, WATCH_DEPTH_M, `seed ${seed}: the watch's seat depth`);
    }
  }

  it('claims only the watch, at its seat depth, from the Shoulders', () => {
    let seen = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const phantoms = ping(seed, SHOULDER);
      seen += phantoms.length;
      assertSeats(phantoms, seed);
    }
    assert.ok(seen > 0, 'the premise: the Shoulders beside the Deep End return phantoms');
  });

  it('places none from the Head, where no water in reach holds 2,100 m', () => {
    // The Voice's own seat at 1,600 m. Every water within the ping's reach is
    // the Shoulders, the Head or the North Wall, none with a floor deeper than
    // 2,050 m: a Submersible there is a lie the mission file disproves, so it
    // is redrawn and then not placed.
    for (const seed of [1, 2, 3, 4, 5]) assert.deepEqual(ping(seed, null), [], `seed ${seed}`);
  });

  it('reads the mission file, not the map: the seats outlive the watch', () => {
    let seen = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const phantoms = ping(seed, SHOULDER, true);
      seen += phantoms.length;
      assertSeats(phantoms, seed);
    }
    assert.ok(seen > 0, 'a watch gone from the water is still in the order of battle');
  });
});

/**
 * The committal, played by what its panel, its chart and its hint say, and by nothing else (#2668).
 * Blind, at 11a3ed241, it gave one name of nineteen by chance and a hull at 00:43.
 */
describe('the committal, obeyed as it reads — docs/mission-nineteen.md §6, §8, §12 (#2668)', () => {
  const STEP_MS = 1000 / SIM.TICK_HZ;
  const TAGS = party.units.map(({ tag }) => tag);

  class Day {
    readonly match: Match;
    own!: EchoSnapshot;
    view!: MissionView;
    readonly lines: MissionLine[] = [];
    private random: number;

    constructor(seed = 7, spent: ReadonlySet<string> = new Set()) {
      const map = missionMapById(CHORD_NINETEEN.mapId)!;
      this.match = new Match(map, { mission: CHORD_NINETEEN, fauna: false, seed, spent });
      this.random = seed;
      // The first draws of a small seed are next to nought: every descent was clicked due east.
      this.roll();
      this.roll();
      while (this.own === undefined || this.view === undefined) this.step();
    }
    get tick(): number {
      return this.match.world.tick;
    }
    get over() {
      return this.match.missionOver;
    }
    get runtime() {
      return (this.match as unknown as { missionRuntime: unknown }).missionRuntime as {
        eidOf(world: Match['world'], tag: string): number;
        soundedIds: ReadonlySet<string>;
        exposedByTier: readonly number[];
      };
    }
    step(): boolean {
      if (this.over !== null) return false;
      this.own = this.match.update(STEP_MS)?.get(CHORD_NINETEEN.playerSlot) ?? this.own;
      this.view = this.match.takeMissionView() ?? this.view;
      this.lines.push(...this.match.takeMissionLines());
      return this.over === null;
    }
    until(tick: number, each?: () => void): void {
      while (this.tick < tick && this.step()) each?.();
    }
    roll(): number {
      this.random = (this.random * 16807) % 2147483647;
      return this.random / 2147483647;
    }
    eid(tag: string): number {
      return this.runtime.eidOf(this.match.world, tag);
    }
    hull(tag: string) {
      return this.own.units.find(({ id }) => id === this.eid(tag));
    }
    ids(tags: readonly string[] = TAGS): number[] {
      return tags.map((tag) => this.eid(tag)).filter((eid) => eid !== 0);
    }
    row(id: string) {
      return this.view.objectives.find((row) => row.id === id);
    }
    marker(id: string) {
      return this.view.markers.find((marker) => marker.id === id);
    }
    /** A right click on the ground, anywhere in a ring of the chart. */
    into(tags: readonly string[], ring: { x: number; y: number; radiusM: number }): void {
      const [turn, out] = [this.roll() * 2 * Math.PI, Math.sqrt(this.roll()) * ring.radiusM];
      this.click(tags, ring.x + Math.cos(turn) * out, ring.y + Math.sin(turn) * out);
    }
    click(tags: readonly string[], x: number, y: number): void {
      const floorM = this.match.world.terrain.floorAt(x, y);
      this.match.orderMoves(CHORD_NINETEEN.playerSlot, this.ids(tags), x, y, false, floorM);
    }
    /** All six down to the middle of the trench, and there. */
    down(tags: readonly string[] = TAGS): void {
      this.until(this.tick + T(0, 4));
      this.into(tags, this.marker('the-middle')!);
      this.until(this.tick + T(0, 45));
    }
    /** Every hull that has a ring of its own and holds no tone goes to the nearest of them. */
    play(lateS: number): () => void {
      const due = new Map<string, number>();
      return () => {
        if (this.tick % 12 !== 0) return;
        for (const tag of TAGS) {
          const unit = this.hull(tag);
          if (unit === undefined) continue;
          const mine = this.view.markers.filter(({ taker }) => taker?.unitId === unit.id);
          if (unit.sounding !== undefined || mine.length === 0) {
            due.delete(tag);
            continue;
          }
          const at = due.get(tag) ?? this.tick + lateS * SIM.TICK_HZ;
          due.set(tag, at);
          if (this.tick < at) continue;
          const [near] = mine.sort((a, b) => Math.abs(a.x - unit.x) - Math.abs(b.x - unit.x));
          this.into([tag], near!);
          // And again where the tone has not begun by then.
          due.set(tag, this.tick + T(0, 50));
        }
      };
    }
    sink(tag: string): void {
      Health.hp[this.eid(tag)] = 0;
    }
    spentS(): number {
      const { exposedByTier } = this.runtime;
      return exposedByTier.slice(ResolutionTier.Classification).reduce((a, b) => a + b, 0) / 60;
    }
  }

  it('gives all nineteen and six hulls to whoever does what it says, early or late', () => {
    for (const [lateS, seed] of [
      [3, 7],
      [3, 8],
      [20, 9],
    ] as const) {
      const day = new Day(seed);
      assert.match(day.row('the-nineteen')!.gloss!, /^Send every hull into the ring in the middle/);
      day.down();
      assert.match(day.row('the-nineteen')!.gloss!, /^Each hull has its own rings/);
      day.until(T(12), day.play(lateS));
      assert.ok(day.over !== null, `seed ${seed}: not over by 12:00`);
      assert.equal(day.runtime.soundedIds.size, 19, `seed ${seed}`);
      assert.equal(day.own.units.length, 6, `seed ${seed}: a hull was lost by the lines`);
      assert.equal(day.over.outcome, MissionOutcome.Complete);
    }
  });

  it('brings all six down unhurt by one click anywhere in the ring, each with its rings on the chart', () => {
    // The ring was 150 m round the trench's own middle. From its south edge a hull came to rest 468 m
    // from a coil with its bow on a name: the tone begins by itself, and the Third was lost by 00:36.
    // From its north edge one came to rest outside the middle, and had no ring and no line to say so.
    const ring = CHORD_NINETEEN.markers.find(({ id }) => id === 'the-middle')!;
    for (let turn = 0; turn < 8; turn++) {
      const day = new Day(20 + turn);
      const angle = (turn * Math.PI) / 4;
      day.until(T(0, 4));
      const out = ring.radiusM - 1;
      day.click(TAGS, ring.x + Math.cos(angle) * out, ring.y + Math.sin(angle) * out);
      day.until(T(1));
      const where = `clicked ${turn * 45}° round its edge`;
      assert.equal(day.own.units.length, 6, where);
      for (const tag of TAGS) {
        const unit = day.hull(tag)!;
        assert.equal(unit.hp, unit.maxHp, `${tag} is hurt, ${where}`);
        const rings = day.view.markers.filter(({ taker }) => taker?.unitId === unit.id);
        assert.ok(rings.length > 0, `${tag} lies at y ${unit.y.toFixed(0)} with no ring, ${where}`);
      }
    }
  });

  it('loses nobody on the way down, hull by hull or one a minute after the rest', () => {
    for (const seed of [3, 4]) {
      const apart = new Day(seed);
      for (const tag of TAGS) {
        apart.until(apart.tick + T(0, 2));
        apart.into([tag], apart.marker('the-middle')!);
      }
      apart.until(apart.tick + T(1));
      assert.equal(apart.own.units.length, 6, 'sent two seconds apart');
    }
    for (const left of ['the-voice', 'the-first']) {
      const day = new Day(5);
      day.down(TAGS.filter((tag) => tag !== left));
      const row = day.row('the-nineteen')!;
      const named = left === 'the-voice' ? /^Send the Voice, your Cruiser, / : /^Send the First, /;
      assert.match(row.gloss!, named, 'and the line is about the one left behind');
      assert.equal(row.markerId, 'the-middle');
      const rings = day.view.markers.filter(({ taker }) => taker?.unitId === day.eid(left));
      assert.equal(rings.length, 0, 'it has no ring before it is down');
      day.into([left], day.marker('the-middle')!);
      day.until(day.tick + T(1));
      assert.equal(day.own.units.length, 6, `${left}, sent alone a minute after`);
      assert.match(day.row('the-nineteen')!.gloss!, /^Each hull has its own rings/);
    }
  });

  it('sends down nobody that has played its names and gone back to the Head', () => {
    const day = new Day(5);
    const voice = ['the-voice'];
    day.down();
    day.into(voice, day.marker('ando-kalliso')!);
    day.until(day.tick + T(0, 50));
    assert.ok(day.runtime.soundedIds.has('ando-kalliso'), 'the premise: hers is played');
    day.click(voice, 2625, 900);
    day.click(voice, 2500, 400);
    day.until(day.tick + T(0, 50));
    assert.ok(day.hull('the-voice')!.y < 750, 'the premise: she is at the Head');
    assert.match(day.row('the-nineteen')!.gloss!, /^Each hull has its own rings/);
  });

  it('rings each name for its own hull, in the middle of the trench, and says what it faces', () => {
    const day = new Day();
    const rings = () => day.view.markers.filter(({ taker }) => taker !== undefined);
    assert.equal(rings().length, 0, 'clicked from the Head, the way to one is through a wall');
    day.down();
    assert.equal(rings().length, 19);
    for (const ring of rings()) {
      const sounding = soundings.find(({ markerId }) => markerId === ring.id)!;
      assert.equal(ring.taker!.unitId, day.eid(sounding.tag), ring.id);
      assert.deepEqual(ring.taker!.faces, { x: sounding.x, y: sounding.y });
      assert.equal(ring.name!.toLowerCase().replace(' ', '-'), ring.id, 'by the name it is for');
    }
  });

  it('keeps the rest of a squad off the one that plays', () => {
    // Clicked into the ring together, five of them had shoved it off its bow on more than half of
    // the clicks: fourteen names of nineteen by 18:00, for a party that had only kept together.
    const day = new Day(6);
    day.down();
    // The Third's, and out of its reach from where it comes down: one before its bow there is played.
    for (const id of ['aled-orme', 'ottiline-orme']) {
      day.into(TAGS, day.marker(id)!);
      const due = day.tick + T(0, 45);
      day.until(due, () => undefined);
      assert.ok(day.runtime.soundedIds.has(id), `${id}: not played by 45 s, six clicked together`);
      const ring = CHORD_NINETEEN.markers.find((marker) => marker.id === id)!;
      for (const tag of TAGS) {
        if (tag === 'the-third') continue;
        const { x, y } = day.hull(tag)!;
        assert.ok(Math.hypot(x - ring.x, y - ring.y) > 120, `${tag} lies on the stand`);
      }
    }
  });

  it('reads the six as one while they hold, and a lost one for itself', () => {
    const day = new Day();
    const rows = () => day.view.objectives.map(({ id }) => id);
    assert.deepEqual(rows(), ['the-nineteen', ROLL_ROW_ID, 'the-count']);
    const whole = day.row(ROLL_ROW_ID)!;
    assert.equal(whole.gloss, CHORD_NINETEEN.roll!.all.gloss);
    assert.deepEqual(whole.progress, { done: 6, of: 6 });
    assert.equal(whole.status, ObjectiveStatus.Met);
    day.sink('the-third');
    day.until(day.tick + T(0, 1));
    assert.deepEqual(rows(), ['the-nineteen', ROLL_ROW_ID, 'third-answers', 'the-count']);
    assert.equal(day.row(ROLL_ROW_ID)!.gloss, CHORD_NINETEEN.roll!.some.gloss);
    assert.deepEqual(day.row(ROLL_ROW_ID)!.progress, { done: 5, of: 5 });
    const lost = day.row('third-answers')!;
    assert.equal(lost.status, ObjectiveStatus.Pending, 'a rule that is broken');
    assert.equal(lost.text, 'The Third does not answer the count.');
    for (const tag of TAGS) if (day.eid(tag) !== 0) day.sink(tag);
    day.until(day.tick + T(0, 1));
    assert.ok(!rows().includes(ROLL_ROW_ID), 'nobody is left to answer');
    assert.equal(rows().filter((id) => id.endsWith('-answers')).length, 6);
  });

  it('says of a hull an earlier run lost that it was lost then, and of one lost here that it is', () => {
    // §12, "Plain lines when an earlier run has kept a hull" (#2566). The reading for a hull that is
    // gone said *here* of both, and hid the sentence written for the other.
    const rows = (day: Day) => day.view.objectives.map(({ id }) => id);
    const day = new Day(8, new Set(['third']));
    assert.deepEqual(rows(day), ['the-nineteen', ROLL_ROW_ID, 'third-answers', 'the-count']);
    assert.equal(day.row(ROLL_ROW_ID)!.gloss, CHORD_NINETEEN.roll!.some.gloss);
    const before = {
      text: 'The Third does not answer the count.',
      gloss:
        'The Third was lost in an earlier run of Nineteen and does not sail; nothing here brings it back.',
    };
    const said = (id: string) => ({ text: day.row(id)!.text, gloss: day.row(id)!.gloss });
    assert.deepEqual(said('third-answers'), before);
    // The count says where the five go next, as to a whole party, and that it is short once they are
    // where their rings are.
    assert.match(said('the-nineteen').gloss!, /^Send every hull into the ring in the middle/);
    day.down();
    assert.match(said('the-nineteen').gloss!, /^A lost hull took its names with it\./);
    day.sink('the-first');
    day.until(day.tick + T(0, 1));
    assert.equal(
      said('first-answers').gloss,
      'The First is lost, here and for the rest of the campaign.'
    );
    assert.deepEqual(said('third-answers'), before, 'beside one that was lost here');

    // And with nobody left to sail, what it can end as, and then that it has.
    const nobody = new Day(8, new Set(party.units.map(({ cadre }) => cadre!)));
    assert.match(
      nobody.row('the-nineteen')!.gloss!,
      /^This mission can only end lost: all six hulls/
    );
    assert.ok(!rows(nobody).includes(ROLL_ROW_ID));
    nobody.until(T(3));
    assert.equal(nobody.over?.outcome, MissionOutcome.Lost);
  });

  it('says the count is short while there is more to play, and reads the day when there is not', () => {
    const day = new Day(8);
    day.down();
    day.sink('the-third');
    day.until(day.tick + T(0, 1));
    const row = () => day.row('the-nineteen')!;
    assert.match(row().gloss!, /^A lost hull took its names with it\./);
    assert.equal(row().status, ObjectiveStatus.Pending, 'each one more is counted all the same');
    const played = day.play(3);
    day.until(T(12), () => {
      if (day.row('last-call') === undefined) played();
    });
    assert.equal(day.runtime.soundedIds.size, 15, 'all but the Third’s four');
    assert.equal(day.over!.outcome, MissionOutcome.Partial);
    const last = day.lines.at(-1)!;
    assert.match(last.text, /^That is all there is to enter\./);
    assert.ok(Math.abs(day.tick - last.tick - T(1)) <= SIM.TICK_HZ, 'a minute after it is said');
    const card = day.over!.objectives.find(({ id }) => id === 'the-nineteen')!;
    assert.equal(card.status, ObjectiveStatus.Failed);
    assert.deepEqual(card.progress, { done: 15, of: 19 });
    assert.equal(card.text, objective('the-nineteen').playedOut!.text);
    assert.equal(day.over!.objectives.length, 8, 'and the card lists every hull');
  });

  it('runs on for one that has a name to play, and reads a party that is gone in a minute', () => {
    const waits = new Day(8);
    waits.down();
    waits.sink('the-third');
    waits.until(T(6));
    assert.equal(waits.over, null, 'fifteen names are left to play');
    const gone = new Day(8);
    gone.until(T(0, 30));
    for (const tag of TAGS) gone.sink(tag);
    gone.until(T(3));
    assert.equal(gone.over?.outcome, MissionOutcome.Lost, 'nobody afloat has a name to play');
    const spoke = gone.lines.filter(({ tick }) => tick > T(0, 31)).map(({ speaker }) => speaker);
    assert.ok(!spoke.some((who) => who.includes('Kalliso')), 'nor has she anything to say');
    // Nor is anybody bidden home at 16:45 where the last of them went down a minute before.
    const late = new Day(8);
    late.until(T(16, 20));
    for (const tag of TAGS) late.sink(tag);
    late.until(T(17, 50));
    assert.equal(late.over?.outcome, MissionOutcome.Lost);
    assert.ok(late.tick > T(16, 50), 'the minute ran past the line');
    assert.ok(!late.lines.some(({ text }) => text.includes('Bring the rest home')));
  });

  it('hands each hull the last of the names by name, and sends no one home through the walls', () => {
    const day = new Day(9);
    day.down();
    const played = day.play(2);
    const all = day.view.markers;
    day.until(T(12), () => {
      // Everybody but the Fifth, which is held back.
      const view = day.view;
      day.view = {
        ...view,
        markers: view.markers.filter(({ taker }) => taker?.unitId !== day.eid('the-fifth')),
      };
      played();
      day.view = view;
    });
    assert.ok(all.length > 0);
    assert.equal(day.runtime.soundedIds.size, 16, 'the premise: the Fifth’s three are left');
    assert.match(day.row('the-nineteen')!.gloss!, /^Send the Fifth, a Corvette, into the rings/);
    day.until(T(16, 46));
    assert.match(day.lines.at(-1)!.text, /Bring the rest home\.$/, 'the premise: what Sull says');
    const row = day.row('the-nineteen')!;
    assert.match(row.gloss!, /every hull afloat at T\+18:00 is home where it lies/);
    assert.equal(row.markerId, undefined, 'and no ring to go to');
    day.until(T(19));
    assert.equal(day.own.units.length, 6, 'where they lie, nothing takes them');
  });

  it('starts no record before anybody has sailed', () => {
    // §11. All six are built lying east, which is bow-on to the watch: the Voice was classified
    // from 2,816 m in the first pass, and sixty seconds of it were spent at 01:00.
    const day = new Day();
    day.until(T(5));
    assert.equal(day.spentS(), 0);
    for (const unit of party.units) {
      assert.deepEqual(unit.facing, { x: unit.x, y: 0 }, 'bow to the house, stern to the trench');
    }
  });

  it('opens on nothing that is left alone, until it turns on somebody', () => {
    // §4, §5. *It answers being stood next to*, and being shot at: a Corvette at rest 545 m off a
    // coil shot at it unasked, and was dead in 14 s. So was the Voice at the eastern end in 84, whose
    // gun had opened on the basin's nine thousand hit points.
    const lay = (day: Day, tag: string, x: number, y: number): void => {
      const eid = day.eid(tag);
      [Position.x[eid], Position.y[eid], Position.depth[eid]] = [x, y, 1670];
    };
    const day = new Day();
    day.until(T(5));
    lay(day, 'the-first', 1375, 1400 + 545);
    lay(day, 'the-voice', 4750, 2000);
    day.until(T(8));
    assert.equal(Health.hp[day.eid('coil-north-two')], HOLLOW.maxHp, 'a coil nobody stood next to');
    assert.equal(Health.hp[day.eid('the-basin')], SOUNDER.maxHp, 'and the basin');
    assert.equal(day.own.units.length, 6);
    // Stood next to, it strikes, and then every gun in reach answers.
    lay(day, 'the-voice', 1375, 1400 + 430);
    lay(day, 'the-second', 1275, 1400 + 430);
    day.until(T(9));
    assert.equal(day.eid('coil-north-two'), 0, 'three guns end it');
    assert.equal(day.own.units.length, 6);
    // And an order to shoot is the player's to give.
    lay(day, 'the-third', 750, 1400 + 545);
    day.until(day.tick + T(0, 5));
    const coil = day.own.contacts.find(({ x, y }) => Math.hypot(x - 750, y - 1400) < 200)!;
    assert.ok(coil !== undefined, 'the premise: it is heard');
    day.match.orderAttackContact(CHORD_NINETEEN.playerSlot, day.eid('the-third'), coil.id);
    day.until(day.tick + T(0, 4));
    assert.ok(Health.hp[day.eid('coil-north-one')]! < HOLLOW.maxHp, 'ordered, it is shot at');
  });

  it('has Kalliso say it once, past the middle of the nineteen or at the ninth minute', () => {
    const said = (day: Day) => day.lines.filter(({ text }) => text.startsWith('Nineteen. We can'));
    const quick = new Day(7);
    quick.down();
    quick.until(T(12), quick.play(3));
    assert.equal(said(quick).length, 1);
    assert.ok(said(quick)[0]!.tick < T(4), 'on the tenth name');
    const slow = new Day(7);
    slow.until(T(10));
    assert.deepEqual(
      said(slow).map(({ tick }) => Math.round(tick / T(1))),
      [9]
    );
    const bereft = new Day(7);
    bereft.until(T(0, 30));
    bereft.sink('the-voice');
    bereft.until(T(10));
    assert.equal(said(bereft).length, 0, '§2: the Voice is her hull');
  });
});
