/**
 * The Attending 6, read and run — docs/mission-conclave-attending.md.
 *
 * `missions.test.ts` holds every mission to campaign.md §10's conventions; this
 * file holds Conclave to the things only its own document claims, and to the
 * four it claims that nothing but a running match can establish:
 *
 * - **The water changes under it** (§11, §13). Two `ground` beats at 11:00 take
 *   both gallery benches to floor 2,900 and Abyssal Trench, and the axis strip
 *   between them is named by neither and is still 3,400 m at the close. The
 *   first shipped mission to spend the repaint, so the assertion is made
 *   against the terrain the match is actually holding rather than against the
 *   beat that asked for it.
 * - **The line both arrivals run is the terrace's own floor** (§11, §13). At
 *   2,800 m a colossus crosses the Cantorate and reaches the head of the
 *   crossing; at the 3,000 m the plan carried and §13 rejects it stalls against
 *   the terrace's southern face at y 3,250 and never arrives — and it stalls
 *   *silently*, because `Terrain.resolveStep` retries a blocked step on the x
 *   axis first and a due-north line has no x to retry. Both are driven here,
 *   because the difference between a mission and a colossus parked at a wall is
 *   two hundred metres of authored depth.
 * - **The dome is taken down by arithmetic rather than by a beat** (§9, §13).
 *   The line is 75 m off it, the reach is a body's 37.5 plus the Cantor's 80,
 *   and 1,327 damage crosses 1,200 hit points a second and a half before the
 *   First Cantor names it. Run, so that moving either coordinate is understood
 *   to move the fall.
 * - **The calling runs its length** (§9, §13). Both terminal rows are met the
 *   moment `the-calling` is revealed over a column already standing in the
 *   axis, and the mission still closes at 20:00 — which is 19:00, Ossary's last
 *   line, and the ending.
 *
 * And one thing the document claims that the engine does not do, asserted here
 * as measured rather than as authored: §4 says the cells "can be entered only
 * by a hull that has crossed more than three quarters of that water", and the
 * dome is not a hull. It is an ear on the player's own slot with HYD 80,
 * standing 527 and 631 m from the second and third rows, and it enters both of
 * them on the first pass with nothing having moved. The literal transcribes §8's
 * count of three anyway — the document owns the number — and this file pins what
 * that count actually costs, so the day either the count or the dome's seat
 * moves, the reason is in a test rather than in a playthrough.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { defineQuery } from 'bitecs';

import {
  Biome,
  DRIFT,
  Faction,
  FaunaSpecies,
  FaunaStage,
  MISSION,
  MissionOutcome,
  ObjectiveStatus,
  PROPAGATION_FACTOR,
  ResolutionTier,
  SILENT_RUNNING,
  SIM,
  STRUCTURE_AURAS,
  StructureKind,
  TIER_THRESHOLD_MULTIPLIER,
  UnitKind,
  detectionRatio,
  faunaStatsFor,
  statsFor,
  structureStatsFor,
  type EchoSnapshot,
} from '@echoes/shared';
import { Fauna, Health, Position, StaticEmitter } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { UPPER_TERRACES, mapById, missionMapById, terrainFor } from '../src/sim/maps/index.ts';
import type { MapDefinition, MapRect } from '../src/sim/maps/types.ts';
import { ATTENDING_CONCLAVE, MISSIONS } from '../src/sim/missions/index.ts';
import { Pathfinder } from '../src/sim/pathfinding.ts';
import { shapeContains } from '../src/sim/terrain.ts';
import { spawnFauna } from '../src/sim/world.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const ECHO_TICK_INTERVAL = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;
const PLAYER = ATTENDING_CONCLAVE.playerSlot;

const CHORISTER = statsFor(UnitKind.Chorister);
const SUBMERSIBLE = statsFor(UnitKind.AbyssalSubmersible);
const CANTOR = structureStatsFor(StructureKind.Cantor);
const SOUNDER = faunaStatsFor(FaunaSpecies.Sounder);
const TRENCH_PF = PROPAGATION_FACTOR[Biome.AbyssalTrench];
const RUINS_PF = PROPAGATION_FACTOR[Biome.CoralRuins];

/** §11 — the axis, where the column is counted, and the marker's own point. */
const AXIS = { x: 2500, y: 3625 };
/** §3, §11 — the dome, and the line the first arrival runs 75 m to the east of it. */
const DOME = { x: 1950, y: 3400, depthM: 2900 };
/** §9 — the first arrival's line, and §13's rejected one. */
const SILL = { x: 2025, y: 3875 };
/** §11 — the Cantorate terrace's southern face: where a line too deep stops. */
const TERRACE_FACE_Y = 3250;

const player = ATTENDING_CONCLAVE.parties.find((party) => party.slot === PLAYER)!;
const cells = ATTENDING_CONCLAVE.parties.find((party) => party.slot !== PLAYER)!;
const byId = (id: string) => ATTENDING_CONCLAVE.objectives.find((o) => o.id === id)!;

/** Where in the 3–8 band a hull sits while silent — `acoustics.ts`' own line. */
function silentSig(idleSig: number): number {
  const t = Math.min(1, Math.max(0, idleSig / 60));
  return SILENT_RUNNING.SIG_MIN + (SILENT_RUNNING.SIG_MAX - SILENT_RUNNING.SIG_MIN) * t;
}

/** The range at which SIG through water of `pf` reaches HYD at a tier's multiple. */
function rangeAt(sig: number, hyd: number, multiple: number, pf = TRENCH_PF): number {
  let low = 1;
  let high = 40000;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (detectionRatio(sig, pf, mid, hyd) >= multiple) low = mid;
    else high = mid;
  }
  return Math.round(low);
}

interface Run {
  outcome: MissionOutcome;
  epilogue: string;
  resolvedAtTick: number;
  lines: { tick: number; speaker: string; text: string }[];
  objectives: { id: string; status: ObjectiveStatus }[];
  counters: Map<string, { done: number; of: number }>;
  /** The tick the player's own snapshot stopped carrying the dome. */
  domeLostAtTick: number | null;
  match: Match;
}

/**
 * Run the calling out, letting `drive` give orders on the Echo ticks it wants —
 * the cadence the player's own snapshot arrives at, so the test plays a game
 * somebody can play.
 */
function runOut(drive?: (own: EchoSnapshot, match: Match) => void): Run {
  const map = missionMapById(ATTENDING_CONCLAVE.mapId)!;
  const match = new Match(map, { mission: ATTENDING_CONCLAVE, fauna: false, seed: 6 });
  const lines: Run['lines'] = [];
  const counters = new Map<string, { done: number; of: number }>();
  let domeLostAtTick: number | null = null;
  for (let tick = 0; tick <= T(20, 30); tick++) {
    const snapshots = match.update(STEP_MS);
    const own = snapshots?.get(PLAYER);
    if (own !== undefined) {
      drive?.(own, match);
      if (domeLostAtTick === null && own.structures.length === 0) domeLostAtTick = match.world.tick;
    }
    const view = match.takeMissionView();
    for (const objective of view?.objectives ?? []) {
      if (objective.progress !== undefined) counters.set(objective.id, objective.progress);
    }
    for (const line of match.takeMissionLines()) lines.push(line);
    if (match.missionOver !== null) break;
  }
  const over = match.missionOver;
  assert.ok(over !== null, 'the calling never closed');
  return {
    outcome: over.outcome,
    epilogue: over.epilogue,
    resolvedAtTick: match.world.tick,
    lines,
    objectives: over.objectives,
    counters,
    domeLostAtTick,
    match,
  };
}

let passive: Run | null = null;
/**
 * The calling played the way the Cantorate plays it: nobody is ordered
 * anywhere and nothing is toggled, so what this run reads is what the mission
 * does on its own. Memoised because two suites below ask the same twenty
 * minutes two different questions, and a second identical match would buy
 * nothing but three seconds.
 */
function passiveRun(): Run {
  passive ??= runOut();
  return passive;
}

/**
 * A colossus driven north up the axis at an authored depth, held the way
 * `holdCommitments` holds one, and reported on after `seconds`.
 *
 * The mission's own beat with the runtime taken out of it, so the two lines
 * §13 compares can be compared without authoring the rejected one.
 */
function driveNorth(depthM: number, seconds: number): { y: number; depthM: number } {
  const map = missionMapById(ATTENDING_CONCLAVE.mapId)!;
  const match = new Match(map, { fauna: false, seed: 4, terrain: terrainFor(map) });
  const eid = spawnFauna(match.world, {
    species: FaunaSpecies.Sounder,
    x: SILL.x,
    y: SILL.y,
    depth: depthM,
  });
  const hold = (): void => {
    Fauna.homeX[eid] = SILL.x;
    Fauna.homeY[eid] = 2000;
    Fauna.homeDepth[eid] = depthM;
    Fauna.targetEid[eid] = 0;
    Fauna.stage[eid] = FaunaStage.Committed;
    // Deaf and unkillable for the length of the drive, as the runtime pins it.
    Fauna.senseS[eid] = 1e9;
    Fauna.driven[eid] = 1;
    Fauna.quietS[eid] = 0;
    Fauna.coolingS[eid] = DRIFT.COOLING_S;
  };
  hold();
  for (let tick = 0; tick < seconds * SIM.TICK_HZ; tick++) {
    match.update(STEP_MS);
    if (tick % ECHO_TICK_INTERVAL === 0) hold();
  }
  return { y: Position.y[eid]!, depthM: Position.depth[eid]! };
}

describe('The Upper Terraces, as docs/mission-conclave-attending.md §11 paints it', () => {
  it('transcribes §11 row for row, on the cell grid, in the table order', () => {
    // Painting order is load-bearing (`terrainFor` writes later regions over
    // earlier ones): the head first, and the axis last, which is what makes
    // the galleries two benches for the ground beats to name. Four boxes and
    // two polygons, since #1156 slanted the terraces' outer ends.
    assert.deepEqual(
      UPPER_TERRACES.regions.map((region) => [
        region.shape === 'polygon'
          ? region.points
          : [region.x, region.y, region.widthM, region.heightM],
        region.biome,
        region.floorM,
      ]),
      [
        [[0, 0, 5000, 4000], Biome.AbyssalTrench, 3400],
        [
          [
            [1000, 0],
            [4000, 0],
            [3750, 750],
            [1250, 750],
          ],
          Biome.CoralRuins,
          2750,
        ],
        [[1000, 750, 3000, 1750], Biome.AbyssalTrench, 3400],
        [
          [
            [1250, 2500],
            [3750, 2500],
            [4000, 3250],
            [1000, 3250],
          ],
          Biome.CoralRuins,
          2800,
        ],
        [[1250, 3250, 2500, 500], Biome.CoralRuins, 3000],
        [[2000, 3250, 1000, 750], Biome.AbyssalTrench, 3400],
      ]
    );
    for (const region of UPPER_TERRACES.regions) {
      const metres =
        region.shape === 'polygon'
          ? region.points.flat()
          : [region.x, region.y, region.widthM, region.heightM];
      for (const value of metres) {
        assert.equal(value % UPPER_TERRACES.cellM, 0, `${region.note}: off the 250 m cell grid`);
      }
    }
    assert.equal(UPPER_TERRACES.floorM, 3400, '§11: base floor 3,400');
    assert.deepEqual(
      UPPER_TERRACES.spawns.map((spawn) => [spawn.x, spawn.y]),
      [[2500, 375]],
      '§11: one spawn, on the Undermarshalcy'
    );
    assert.deepEqual(UPPER_TERRACES.resources, [], '§11: no resources');
    assert.deepEqual(UPPER_TERRACES.hazards, [], '§11: no hazard sites');
    assert.equal(ATTENDING_CONCLAVE.fauna, false, '§11: both colossi are authored');
  });

  it('makes the crossing carry and the terraces not, which is the whole mission', () => {
    // §1: the terraces are cut structure at 0.80 and the water between them is
    // trench at 1.60, so during a conclave a cohort under way is the only sound
    // there is — and the map is 4,000 m from the Undermarshalcy's back wall to
    // the sill against 4,515 m of contact on a cruising Chorister.
    assert.equal(RUINS_PF, 0.8, '§1: cut structure');
    assert.equal(TRENCH_PF, 1.6, '§1: the crossing');
    assert.equal(
      rangeAt(CHORISTER.sigCruise, SUBMERSIBLE.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT),
      4515
    );
    assert.equal(
      rangeAt(CHORISTER.sigCruise, SUBMERSIBLE.hyd, TIER_THRESHOLD_MULTIPLIER.BEARING),
      3504
    );
    assert.ok(
      4515 > UPPER_TERRACES.heightM,
      '§1: there is no station on this chart from which a crossing is inaudible'
    );
    // §7: a colossus calling at 100 is heard at more than twice the map's width
    // by both hulls, which is why neither arrival needs a beat to announce it.
    assert.equal(
      rangeAt(SOUNDER.sigActive, CHORISTER.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT),
      10187
    );
    assert.equal(
      rangeAt(SOUNDER.sigActive, SUBMERSIBLE.hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT),
      11016
    );
  });

  it('admits the terrace floor exactly, which is what lets a colossus cross it', () => {
    // §11, §13: 2,800 m is the deepest line that gets from the sill to the
    // crossing, and it gets there because `admits` is inclusive of the floor.
    // One metre deeper is a wall.
    const terrain = terrainFor(UPPER_TERRACES);
    assert.equal(
      terrain.floorAt(SILL.x, 3000),
      2800,
      '§11: the Cantorate stands on the sill’s line'
    );
    assert.equal(terrain.admits(SILL.x, 3000, 2800), true, 'the line the document authors');
    assert.equal(terrain.admits(SILL.x, 3000, 2801), false, 'and one metre under it');
    assert.equal(terrain.floorAt(AXIS.x, AXIS.y), 3400, "§11: the Ninth's channel");
  });

  it('is a mission map and is not in the public catalogue', () => {
    assert.equal(UPPER_TERRACES.seats, 1, '§11: one seat, not balanced');
    assert.equal(mapById('upper-terraces'), undefined, 'the skirmish screen would offer it');
    assert.equal(missionMapById('upper-terraces'), UPPER_TERRACES, 'resolved by mission id only');
  });
});

describe('the ground the calling stands on — §11, drawn in shapes (#1156)', () => {
  // The regions as 443bcb9b drew them, before #1156 slanted the terraces'
  // outer ends: written out rather than read from the literal, so the
  // reference cannot move with the map it checks.
  const RECTANGLES: MapRect[] = [
    { x: 0, y: 0, widthM: 5000, heightM: 4000, biome: Biome.AbyssalTrench, floorM: 3400 },
    { x: 1000, y: 0, widthM: 3000, heightM: 750, biome: Biome.CoralRuins, floorM: 2750 },
    { x: 1000, y: 750, widthM: 3000, heightM: 1750, biome: Biome.AbyssalTrench, floorM: 3400 },
    { x: 1000, y: 2500, widthM: 3000, heightM: 750, biome: Biome.CoralRuins, floorM: 2800 },
    { x: 1250, y: 3250, widthM: 2500, heightM: 500, biome: Biome.CoralRuins, floorM: 3000 },
    { x: 2000, y: 3250, widthM: 1000, heightM: 750, biome: Biome.AbyssalTrench, floorM: 3400 },
  ];
  const map = missionMapById(ATTENDING_CONCLAVE.mapId)!;
  const boxes: MapDefinition = { ...map, regions: RECTANGLES };
  const ground = terrainFor(map);
  const was = terrainFor(boxes);
  // Asked of the cell, never the point: a point inside a polygon can stand in
  // a cell the polygon does not claim (terrain.ts, `shapeContains`).
  const centre = (m: number) => (Math.floor(m / map.cellM) + 0.5) * map.cellM;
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
  const everyCell = (visit: (x: number, y: number) => void): void => {
    for (let y = map.cellM / 2; y < map.heightM; y += map.cellM) {
      for (let x = map.cellM / 2; x < map.widthM; x += map.cellM) visit(x, y);
    }
  };
  const missions = MISSIONS.filter((mission) => mission.mapId === map.id);
  const arrivals = ATTENDING_CONCLAVE.beats.flatMap((beat) =>
    beat.kind === 'creature' ? [beat] : []
  );
  /** The four cells §11 names: one at each end of each terrace, against the crossing. */
  const SLANTED = ['1125,625', '3875,625', '1125,2625', '3875,2625'];

  it('is played by Conclave alone', () => {
    // Every block below reads its points off this one mission; a second
    // mission on this map would need its own points pinned before it shipped.
    assert.deepEqual(
      missions.map((mission) => mission.id),
      [ATTENDING_CONCLAVE.id]
    );
  });

  it('seats the called, the dome, the cells and both arrivals on the ground §11 gives them', () => {
    const UNDERMARSHALCY = ['The Undermarshalcy', 'CoralRuins', 2750, 0];
    const points: [string, number, number, unknown[]][] = [];
    for (const spawn of map.spawns) {
      points.push(['the spawn', spawn.x, spawn.y, UNDERMARSHALCY]);
      const foundry = [spawn.x + spawn.foundryOffsetX, spawn.y + spawn.foundryOffsetY] as const;
      points.push(['its Foundry', ...foundry, UNDERMARSHALCY]);
    }
    for (const party of ATTENDING_CONCLAVE.parties) {
      for (const unit of party.units) points.push([unit.tag!, unit.x, unit.y, UNDERMARSHALCY]);
      for (const site of party.structures ?? []) {
        points.push([
          site.tag!,
          site.x,
          site.y,
          ['The Attending Galleries', 'CoralRuins', 3000, 0],
        ]);
      }
      for (const emitter of party.emitters ?? []) {
        points.push([emitter.tag, emitter.x, emitter.y, ['The Cantorate', 'CoralRuins', 2800, 0]]);
      }
    }
    const axis = ['The Axis', 'AbyssalTrench', 3400, 0];
    const terrace = ['The Cantorate', 'CoralRuins', 2800, 0];
    for (const marker of ATTENDING_CONCLAVE.markers) {
      const ground = marker.id === 'axis' ? axis : terrace;
      points.push([`the ${marker.id} marker`, marker.x, marker.y, ground]);
    }
    for (const beat of arrivals) {
      points.push([`the ${beat.atTick} arrival's sill`, beat.spawnAt!.x, beat.spawnAt!.y, axis]);
      const crossing = ['The Crossing', 'AbyssalTrench', 3400, 0];
      points.push([`the ${beat.atTick} arrival's hold`, beat.driveTo.x, beat.driveTo.y, crossing]);
    }
    assert.equal(points.length, 31, 'the mission grew or lost a point');
    for (const [what, x, y, expected] of points) {
      assert.deepEqual(groundAt(x, y), expected, `${what} at ${x},${y}`);
      assert.deepEqual(groundAt(x, y).slice(1), groundWas(x, y), `${what} moved off its ground`);
    }
  });

  it('keeps every cell of the three mission regions on the ground it had in rectangles', () => {
    // Both benches are the galleries' own cells either side of the Axis, and
    // `the-axis` is the Axis's rectangle; the ground beats repaint the first
    // two, so all three stay boxes.
    let cells = 0;
    for (const region of ATTENDING_CONCLAVE.regions) {
      // The fourth is a rule's and no beat's: who has not left by 18:00 (#2641). A terrace is drawn
      // in a shape, so its two slanted corners are the Head's.
      if (region.id === 'north-terrace') continue;
      const painted = region.id === 'the-axis' ? 'The Axis' : 'The Attending Galleries';
      everyCell((x, y) => {
        if (!shapeContains(region, x, y)) return;
        cells++;
        assert.equal(regionAt(x, y), painted, `${region.id} at ${x},${y}`);
        assert.deepEqual(groundAt(x, y).slice(1), groundWas(x, y), `${region.id} at ${x},${y}`);
      });
    }
    assert.equal(cells, 24, 'the mission regions grew or shrank');
  });

  it('hands the Head four cells, one at each terrace end, and changes no other', () => {
    // §11: each slant gives the trench the terrace's cell on the row against
    // the crossing — 2,750 m and 2,800 m of cut structure become 3,400 m of
    // trench, PF 0.80 to 1.60 — and no ceiling moves.
    const changed: string[] = [];
    everyCell((x, y) => {
      if (groundAt(x, y).slice(1).join() === groundWas(x, y).join()) return;
      changed.push(`${x},${y}`);
      const terrace = y < 1625 ? 2750 : 2800;
      assert.deepEqual(groundWas(x, y), ['CoralRuins', terrace, 0], `${x},${y} was terrace`);
      assert.deepEqual(groundAt(x, y), ['The Head', 'AbyssalTrench', 3400, 0], `${x},${y}`);
      // Deeper than the terrace's floor the cell now admits a hull it refused;
      // at the terrace's floor and above it admits as it did.
      for (let depthM = 0; depthM <= 3400; depthM += 25) {
        const now = ground.admits(x, y, depthM);
        assert.equal(now, true, `${x},${y} refuses ${depthM} m`);
        assert.equal(was.admits(x, y, depthM), depthM <= terrace, `${x},${y} at ${depthM} m`);
      }
    });
    assert.deepEqual(changed, SLANTED, 'a cell moved that §11 does not name');
  });

  it('crosses no slanted cell on a line from a hull or the dome to the far party', () => {
    // §11: every party stands between x 1,500 and 3,700, so none of the lines
    // the called and the dome hear the cells and the arrivals along meets a
    // cell whose biome changed. Sampled every 10 m.
    const player = ATTENDING_CONCLAVE.parties.find(
      (p) => p.slot === ATTENDING_CONCLAVE.playerSlot
    )!;
    const ears = [...player.units, ...(player.structures ?? [])];
    const far: { x: number; y: number }[] = ATTENDING_CONCLAVE.parties.flatMap((party) =>
      party === player ? [] : [...party.units, ...(party.emitters ?? [])]
    );
    for (const beat of arrivals) far.push(beat.spawnAt!, beat.driveTo);
    let lines = 0;
    for (const from of ears) {
      for (const to of far) {
        lines++;
        const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 10);
        for (let i = 0; i <= steps; i++) {
          const x = from.x + ((to.x - from.x) * i) / steps;
          const y = from.y + ((to.y - from.y) * i) / steps;
          assert.equal(ground.biomeAt(x, y), was.biomeAt(x, y), `${x},${y} on a line`);
        }
        assert.equal(
          ground.pathPropagation(from.x, from.y, to.x, to.y),
          was.pathPropagation(from.x, from.y, to.x, to.y)
        );
      }
    }
    assert.equal(lines, 170, 'seventeen ears and ten far points');
  });

  it('joins the four cells to water that was already joined, at every depth a hull reaches', () => {
    // §11: they open no crossing. Asked at every 25 m from the surface to the
    // 3,000 m a depth order and a floor-following hull both stop at (#1179),
    // the water a hull may enter is one body in rectangles and in shapes.
    const bodies = (terrain: typeof ground, depthM: number): number => {
      const seen = new Set<string>();
      let count = 0;
      everyCell((x0, y0) => {
        if (seen.has(`${x0},${y0}`) || !terrain.admits(x0, y0, depthM)) return;
        count++;
        const queue = [[x0, y0] as const];
        seen.add(`${x0},${y0}`);
        while (queue.length > 0) {
          const [x, y] = queue.pop()!;
          for (const [nx, ny] of [
            [x + map.cellM, y],
            [x - map.cellM, y],
            [x, y + map.cellM],
            [x, y - map.cellM],
          ] as const) {
            if (nx < 0 || ny < 0 || nx >= map.widthM || ny >= map.heightM) continue;
            if (seen.has(`${nx},${ny}`) || !terrain.admits(nx, ny, depthM)) continue;
            seen.add(`${nx},${ny}`);
            queue.push([nx, ny]);
          }
        }
      });
      return count;
    };
    for (let depthM = 0; depthM <= 3000; depthM += 25) {
      assert.equal(bodies(was, depthM), 1, `the rectangles' water parts at ${depthM} m`);
      assert.equal(bodies(ground, depthM), 1, `the shapes' water parts at ${depthM} m`);
    }
  });

  it('drives both arrivals the way the rectangles drove them', () => {
    // The mission authors no hull move; its scripted legs are the two
    // arrivals, driven at 2,800 m from the sill. Each is asked from every
    // 125 m of its leg, straight and planned, against the rectangles.
    for (const mission of missions) {
      assert.equal(mission.beats.filter((b) => b.kind === 'move').length, 0, 'a scripted move');
    }
    assert.equal(arrivals.length, 2);
    const pathfinder = new Pathfinder(ground.cols, ground.rows);
    const route: number[] = [];
    const before: number[] = [];
    for (const beat of arrivals) {
      const from = beat.spawnAt!;
      const to = beat.driveTo;
      const depthM = to.depthM!;
      assert.equal(from.depthM, depthM, 'a drive that changes depth needs every 25 m of it asked');
      const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 125));
      for (let i = 0; i <= n; i++) {
        const x = from.x + ((to.x - from.x) * i) / n;
        const y = from.y + ((to.y - from.y) * i) / n;
        const where = `the ${beat.atTick} arrival from ${x},${y}`;
        const straight = ground.segmentAdmits(x, y, to.x, to.y, depthM);
        assert.equal(straight, was.segmentAdmits(x, y, to.x, to.y, depthM), where);
        const reached = pathfinder.findPath(ground, x, y, to.x, to.y, depthM, route);
        const reachedWas = pathfinder.findPath(was, x, y, to.x, to.y, depthM, before);
        assert.equal(reached, reachedWas, where);
        assert.deepEqual(route, before, where);
      }
    }
  });

  it('plays an idle calling on the tracks the rectangles gave it', () => {
    // Every positioned entity every 5 s, with its hit points, and every line
    // the mission speaks, keyed by eid less the run's smallest: bitecs numbers
    // entities across worlds, so the second run's eids start where the first's
    // stopped. The whole twenty minutes, because it plays in about two seconds.
    const positioned = defineQuery([Position]);
    const replay = (on: MapDefinition) => {
      const match = new Match(on, { mission: ATTENDING_CONCLAVE, fauna: false, seed: 77 });
      const tracks: string[][] = [];
      const lines: string[] = [];
      let base = -1;
      for (let tick = 0; tick <= T(20, 30) && match.missionOver === null; tick++) {
        match.update(STEP_MS);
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
    assert.ok(after.over !== null, 'the calling never closed');
    assert.equal(after.tracks[0]!.length, 23, 'sixteen hulls, the dome and six cells');
    assert.ok(
      after.tracks.some((sample) => sample.length > 23),
      'no arrival took the water, so the tracks prove nothing about it'
    );
    assert.equal(after.tracks.length, before.tracks.length, 'the calling ran a different length');
    for (let i = 0; i < before.tracks.length; i++) {
      assert.deepEqual(after.tracks[i], before.tracks[i], `the tracks part at ${i * 5}s`);
    }
    assert.deepEqual(after.lines, before.lines, 'the mission spoke differently');
    assert.deepEqual(after.over, before.over, 'the calling closed differently');
  });
});

describe('the called, as docs/mission-conclave-attending.md §2 and §3 seat them', () => {
  const choristers = player.units.filter((unit) => unit.kind === UnitKind.Chorister);
  const standing = player.units.filter((unit) => unit.kind === UnitKind.AbyssalSubmersible);

  it('is twelve and four, one role, all sixteen armed, and one lent dome', () => {
    assert.equal(player.units.length, 16, '§2: sixteen hulls');
    assert.equal(choristers.length, 12, '§2: twelve of them the cheapest bodies the faction owns');
    assert.equal(standing.length, 4, '§2: and the heavy half');
    for (const unit of player.units) {
      assert.equal(unit.role, 'called', '§2: all sixteen carry one role');
      assert.equal(unit.armed, true, '§2: weapons and torpedoes are live');
      assert.equal(unit.depthM, 2700, '§3: seated at 2,700 m over a floor of 2,750');
    }
    assert.equal(player.structures?.length, 1, '§3: the dome, and nothing else');
    assert.equal(player.emitters, undefined, '§5: the cells are not the player’s');
  });

  it('refits the cheap hull to the band it is seated in and leaves the roster alone', () => {
    // §3, §11: "the literal test reads `statsFor(kind).pressureRating` and not
    // the Directorate's baseline", so the refit is authored per hull. The
    // Chorister everybody else fields is still PR-2.
    assert.equal(CHORISTER.pressureRating, 2, '§2: PR-2 on the roster');
    for (const unit of choristers) assert.equal(unit.pressureRating, 3, '§3: refit to 3');
    assert.equal(SUBMERSIBLE.pressureRating, 3, '§2: PR-3 on the roster');
    for (const unit of standing) {
      assert.equal(unit.pressureRating, undefined, '§3: needing no refit');
    }
  });

  it('seats the cohort row and the standing cohort where §3 puts them', () => {
    assert.deepEqual(
      choristers.map((unit) => [unit.x, unit.y]),
      [1500, 1700, 1900, 2100, 2300, 2500, 2700, 2900, 3100, 3300, 3500, 3700].map((x) => [x, 375])
    );
    assert.deepEqual(
      standing.map((unit) => [unit.x, unit.y]),
      [1800, 2266, 2732, 3198].map((x) => [x, 525])
    );
  });

  it('stands the dome where the galleries stand, and out of reach of the called', () => {
    const dome = player.structures![0]!;
    assert.equal(dome.tag, ATTENDING_CONCLAVE.arrayTag, '§3: the array is the dome');
    assert.equal(dome.kind, StructureKind.Cantor);
    assert.deepEqual([dome.x, dome.y, dome.depthM], [DOME.x, DOME.y, DOME.depthM]);
    // §3: the aura is a 1,200 m disc measured horizontally, so the called —
    // seated 2,875 and 3,025 m off — get nothing at all, and the instrument is
    // worth something only to a hull that has already crossed.
    const nearest = Math.min(
      ...player.units.map((unit) => Math.hypot(unit.x - DOME.x, unit.y - DOME.y))
    );
    assert.ok(nearest > STRUCTURE_AURAS.CANTOR.RADIUS_M, '§3: nothing seated is inside the disc');
    assert.equal(Math.round(nearest), 2879, '§3: the standing cohort, 2,875 m up the chart');
    assert.equal(STRUCTURE_AURAS.CANTOR.RADIUS_M, 1200);
    // §3's arithmetic read the other way: +25 on a Chorister's 75 buys sixteen
    // per cent of range and on a Submersible's 85 it buys seven, because the
    // bonus runs into its own cap.
    const capped = (hyd: number): number =>
      Math.min(hyd + STRUCTURE_AURAS.CANTOR.HYD_BONUS, STRUCTURE_AURAS.CANTOR.HYD_CAP);
    const gain = (hyd: number): number =>
      rangeAt(3, capped(hyd), TIER_THRESHOLD_MULTIPLIER.CONTACT) /
        rangeAt(3, hyd, TIER_THRESHOLD_MULTIPLIER.CONTACT) -
      1;
    assert.equal(
      Math.round(gain(CHORISTER.hyd) * 100),
      16,
      '§3: sixteen per cent to the cheap hull'
    );
    assert.equal(Math.round(gain(SUBMERSIBLE.hyd) * 100), 7, '§3: seven to the expensive one');
  });

  it('withholds the ping, the yard and everything left in the water', () => {
    const locked = new Set(ATTENDING_CONCLAVE.locks.map((lock) => lock.ability));
    assert.ok(locked.has('activeSonar'), '§2: aboard and not used');
    assert.ok(locked.has('construction'), '§2: nothing is built during a calling');
    assert.ok(locked.has('mines'), '§2: nothing is left in the water the cohorts sleep over');
    assert.ok(locked.has('depthCharges'), '§2: the same reason, said once');
    assert.ok(!locked.has('weapons'), '§2: weapons are live');
    assert.ok(!locked.has('torpedoes'), '§2: and torpedoes with them');
    assert.ok(!locked.has('noisemakers'), '§2: the noisemaker is priced, not locked');
    for (const lock of ATTENDING_CONCLAVE.locks) {
      assert.ok(lock.reason.trim().length > 0, `${lock.ability} is refused without a reason`);
    }
    // §2: a ping would reach the thing in the trench at ninety-five times three
    // for the emission and four tenths for the faction — nobody says so, and
    // the lock's reason is the older one, but the number is why §2 mentions it.
    const ping = 95 * 3 * DRIFT.DIRECTORATE_AGGRO_MULTIPLIER;
    assert.equal(ping, 114, '§2: an effective 114');
    assert.equal(rangeAt(ping, SOUNDER.hyd, SOUNDER.interest), 1012, '§2: Interest inside 1,012 m');
    assert.equal(rangeAt(ping, SOUNDER.hyd, SOUNDER.commit), 834, '§2: and Commit inside 834');
  });
});

describe('the order, as docs/mission-conclave-attending.md §4 and §6 price it', () => {
  it('makes the budget and the silence order the same number, for the second time in the bible', () => {
    // §4, §9: twenty-five, and the same figure as the galleries' own order.
    // Sorrowgate is the only mission before this one where the two agree, and
    // §4 says the coincidence is the design rather than a tuning accident.
    assert.equal(ATTENDING_CONCLAVE.sigBudget, 25);
    assert.equal(ATTENDING_CONCLAVE.silenceCeilingSig, 25);
    assert.equal(ATTENDING_CONCLAVE.sigBudget, ATTENDING_CONCLAVE.silenceCeilingSig);
    assert.equal(ATTENDING_CONCLAVE.silenceRole, 'called', '§4: the ledger measures the roster');
    assert.equal(ATTENDING_CONCLAVE.debtCapS, 45, '§5: unchanged from Attendance');
    assert.equal(ATTENDING_CONCLAVE.arrayTag, 'dome', '§5: the dome is what is withdrawn');
    assert.equal(ATTENDING_CONCLAVE.escortRadiusM, 0, 'no held freight');
  });

  it('sorts the roster into twelve that can cross and four that cannot, by SIG alone', () => {
    // §4, §6: the whole mission, as four numbers against one ceiling.
    const ceiling = ATTENDING_CONCLAVE.silenceCeilingSig;
    assert.equal(CHORISTER.sigCruise, 24, '§6: under, by one');
    assert.ok(CHORISTER.sigCruise < ceiling);
    assert.equal(SUBMERSIBLE.sigCruise, 28, '§6: three over');
    assert.ok(SUBMERSIBLE.sigCruise > ceiling);
    assert.equal(CHORISTER.sigCruise + CHORISTER.sigFiringBurst, 39, '§4: firing puts it at 39');
    assert.equal(SUBMERSIBLE.sigCruise + SUBMERSIBLE.sigFiringBurst, 48, '§4: and the heavy at 48');
    assert.equal(SILENT_RUNNING.BREAK_SILENCE_SIG_SPIKE, 40, '§4: forty for two seconds on top');
    // §2, §4: a silent hull is far under, and the band is scaled by idle SIG.
    assert.equal(Number(silentSig(CHORISTER.sigIdle).toFixed(1)), 4.3);
    assert.equal(Number(silentSig(SUBMERSIBLE.sigIdle).toFixed(1)), 4.8);
  });

  it('prices the crossing in seconds, and the bite in metres', () => {
    // §4, §6: 1,750 m of the loudest water in the bible, four ways. Measured
    // on the painted ground down the axis's line, between the terraces: the
    // trench cells north of the Cantorate's face that the Undermarshalcy does
    // not claim.
    const terrain = terrainFor(UPPER_TERRACES);
    const cellM = UPPER_TERRACES.cellM;
    let crossingM = 0;
    for (let y = cellM / 2; y < TERRACE_FACE_Y; y += cellM) {
      if (terrain.biomeAt(AXIS.x, y) === Biome.AbyssalTrench) crossingM += cellM;
    }
    assert.equal(crossingM, 1750, '§11: the crossing, y 750 to y 2,500');
    assert.equal(terrain.biomeAt(AXIS.x, 750 - cellM / 2), Biome.CoralRuins, 'the north terrace');
    assert.equal(terrain.biomeAt(AXIS.x, 2500), Biome.CoralRuins, 'the south terrace');
    const seconds = (speed: number): number => Math.round(crossingM / speed);
    assert.equal(seconds(CHORISTER.speed), 44, '§4: forty-four seconds at cruise');
    assert.equal(
      seconds(CHORISTER.speed * SILENT_RUNNING.SPEED_MULTIPLIER),
      80,
      '§4: eighty silent'
    );
    assert.equal(seconds(SUBMERSIBLE.speed), 29, '§4: twenty-nine for a Submersible');
    assert.equal(
      seconds(SUBMERSIBLE.speed * SILENT_RUNNING.SPEED_MULTIPLIER),
      53,
      '§4: fifty-three'
    );
    // §4, §6: the half that can cross is the half a colossus cannot bite.
    assert.equal(CHORISTER.hullLengthM, 50);
    assert.ok(
      CHORISTER.hullLengthM < DRIFT.TRANSIT_MIN_HULL_M,
      '§4: forty-five short of the grind'
    );
    assert.equal(SUBMERSIBLE.hullLengthM, DRIFT.TRANSIT_MIN_HULL_M, '§6: ninety-five exactly');
    // §6: 520 HP against 220 a second inside 85 m of the line — 2.4 s of a
    // 5.7-second pass.
    const reach = SOUNDER.lengthM / 2 + SUBMERSIBLE.hullLengthM / 2;
    assert.equal(reach, 85);
    assert.equal(Number((SUBMERSIBLE.maxHp / SOUNDER.damagePerS).toFixed(1)), 2.4);
    assert.equal(Number(((2 * reach) / SOUNDER.speed).toFixed(1)), 5.7);
  });

  it('leaves a firing Chorister beneath the colossus’ notice, and twelve of them lethal', () => {
    // §6: at its own full reach a Chorister firing reads 27.5 against an
    // Interest of 55 and does not register at all — so the half that can cross
    // is also the half that can render the thing in the crossing.
    const heard = detectionRatio(
      (CHORISTER.sigCruise + CHORISTER.sigFiringBurst) * DRIFT.DIRECTORATE_AGGRO_MULTIPLIER,
      TRENCH_PF,
      CHORISTER.attackRangeM,
      SOUNDER.hyd
    );
    assert.equal(Number(heard.toFixed(1)), 27.5);
    assert.ok(heard < SOUNDER.interest, '§6: it does not register at all');
    // Damage a second, not damage a shell: the cohort's cycle is 1.5 s, so
    // dividing by `attackDamage` alone silently assumed a one-second gun and
    // read the same until #463 stretched every cycle by half.
    const cohortDps = (hulls: number) =>
      (hulls * CHORISTER.attackDamage) / CHORISTER.attackCooldownS;
    assert.equal(SOUNDER.maxHp / cohortDps(12), 56.25, '§6: twelve, in 56.25 seconds');
    assert.equal(
      Number((SOUNDER.maxHp / cohortDps(8)).toFixed(2)),
      84.38,
      '§6: and eight in eighty-four'
    );
    // §6: what it does grow interested in is the half that cannot cross.
    assert.equal(
      rangeAt(
        SUBMERSIBLE.sigCruise * DRIFT.DIRECTORATE_AGGRO_MULTIPLIER,
        SOUNDER.hyd,
        SOUNDER.interest
      ),
      237
    );
    assert.equal(
      rangeAt(
        SUBMERSIBLE.sigIdle * DRIFT.DIRECTORATE_AGGRO_MULTIPLIER,
        SOUNDER.hyd,
        SOUNDER.interest
      ),
      204
    );
  });

  it('wears the terrace’s two Drift cells at the rate §11 prices, and never pays for it', () => {
    // §11's arithmetic, from the roster: seated silent the two cells sum 31 and
    // 40 against a threshold of 60 and wear nothing; sitting idle-loud they sum
    // 124 and 156 and are Strained at 13:32 and 09:01, neither of them dying
    // inside the tide. Nothing on this map pays Biomass, so what a loud terrace
    // wears is owed to nobody — but a reader is entitled to check it.
    //
    // Re-derived when #520 calibrated the drain: before that both cells were
    // dead inside seventy seconds, which made the silence order's whole value
    // a formality on ground that was going to die either way.
    const cellWidth = UPPER_TERRACES.widthM / DRIFT.HEALTH_REGIONS;
    assert.equal(cellWidth, 1250);
    assert.equal(UPPER_TERRACES.heightM / DRIFT.HEALTH_REGIONS, 1000);
    const sums = (sig: (unit: (typeof player.units)[number]) => number): number[] => {
      const totals = [0, 0];
      for (const unit of player.units) {
        totals[Math.floor(unit.x / cellWidth) - 1] =
          (totals[Math.floor(unit.x / cellWidth) - 1] ?? 0) + sig(unit);
      }
      return totals.map((total) => Math.round(total));
    };
    assert.deepEqual(
      sums((unit) => silentSig(statsFor(unit.kind).sigIdle)),
      [31, 40]
    );
    assert.deepEqual(
      sums((unit) => statsFor(unit.kind).sigIdle),
      [124, 156]
    );
    const wear = (sum: number): number =>
      (sum - DRIFT.HEALTH_SIG_THRESHOLD) * DRIFT.HEALTH_SIG_DRAIN_PER_S;
    assert.equal(wear(124), 0.016);
    assert.equal(Number(wear(156).toFixed(3)), 0.024);
    const strained = (sum: number): number =>
      Math.round((DRIFT.HEALTH_START - DRIFT.HEALTH_STRAINED) / wear(sum));
    assert.equal(strained(124), 813, 'Strained at 13:33');
    assert.equal(strained(156), 542, 'and at 09:02');
    for (const sum of [124, 156]) {
      assert.ok(
        DRIFT.HEALTH_START / wear(sum) > MISSION.LENGTH_MAX_S,
        `a terrace at ${sum} wears its cell and does not kill it inside a tide`
      );
    }
    assert.ok(
      sums((unit) => silentSig(statsFor(unit.kind).sigIdle)).every(
        (sum) => sum < DRIFT.HEALTH_SIG_THRESHOLD
      )
    );
  });
});

describe('the cells, as docs/mission-conclave-attending.md §5 authors them', () => {
  const emitters = cells.emitters ?? [];

  it('is six sounds and no hulls, on a slot the called can hear', () => {
    // §5: a friendly scripted party carrying hulls is auto-acquired by the
    // player's own guns, so the half of the army the player does not have is a
    // sound in a room. And it is not on the player's own slot, which is the one
    // slot that could never hear it.
    assert.equal(cells.units.length, 0, '§5: no hulls');
    assert.equal(cells.faction, Faction.Directorate, '§5: called, and not assigned');
    assert.notEqual(cells.slot, PLAYER);
    assert.notEqual(cells.slot, ATTENDING_CONCLAVE.courtSlot, '§2: the court stays empty');
    // §2, in as many words: "the called on slot 0, the cells on slot 2 … and
    // nothing on slot 1, which is the court's".
    assert.deepEqual(
      [ATTENDING_CONCLAVE.playerSlot, ATTENDING_CONCLAVE.courtSlot, cells.slot],
      [0, 1, 2]
    );
    assert.equal(ATTENDING_CONCLAVE.parties.length, 2, '§2: two parties in the water');
    assert.equal(emitters.length, 6, '§5: six rows');
    assert.deepEqual(
      emitters.map((emitter) => [emitter.x, emitter.y, emitter.depthM]),
      [1500, 1900, 2300, 2700, 3100, 3500].map((x) => [x, 2875, 2800])
    );
    for (const emitter of emitters) {
      assert.equal(emitter.sig, 3, '§4, §5: the return’s own figure, spent on breathing');
      assert.equal(emitter.periodTicks, 20 * SIM.TICK_HZ, '§5: period 20 s');
      assert.equal(emitter.onTicks, emitter.periodTicks, '§5: sustained — on for all of it');
      assert.equal(emitter.hp, 5000, '§5, §13: an ordered shot at a resolved contact does land');
      assert.equal(emitter.fromTick, undefined, 'sounding from the first tick to the last');
      assert.equal(emitter.untilTick, undefined);
    }
  });

  it('gives every row its own two sentences, so the count is a count', () => {
    // §5: six emitters sharing one string would append the same pair up to six
    // times and read as one row heard three times. The ordinal is what makes
    // three rows three rows.
    const entered = emitters.map((emitter) => emitter.reading!.entered);
    const gaps = emitters.map((emitter) => emitter.reading!.gap);
    assert.equal(new Set(entered).size, 6, '§5: six distinguishable entered lines');
    assert.equal(new Set(gaps).size, 6, '§5: and six gap lines');
    for (const [index, ordinal] of [
      'first',
      'second',
      'third',
      'fourth',
      'fifth',
      'sixth',
    ].entries()) {
      assert.equal(
        entered[index],
        `Entered: the ${ordinal} row of the second cohort, in its cells. Called; not assigned; breathing.`,
        '§5, verbatim'
      );
      assert.equal(
        gaps[index],
        `Not entered: the ${ordinal} row. The record notes that the First Cantor was present.`,
        '§5, verbatim — the Cantorate’s sentence riding on every row that did not answer'
      );
    }
  });

  it('is inaudible from anywhere the column starts, and read only from across the water', () => {
    // §4, exactly: through the real paths — the terrace's 0.80 and the
    // crossing's 1.60 — a Chorister holds one cell at Bearing only from
    // y ≥ 2,200, and from the north terrace's own edge the ratio is 0.33.
    const terrain = terrainFor(UPPER_TERRACES);
    const ratioFrom = (y: number, hyd: number): number =>
      detectionRatio(3, terrain.pathPropagation(1950, 2875, 1950, y), 2875 - y, hyd);
    assert.equal(Number(ratioFrom(2200, CHORISTER.hyd).toFixed(2)), 1.54, '§4: 675 m off');
    assert.ok(ratioFrom(2200, CHORISTER.hyd) >= TIER_THRESHOLD_MULTIPLIER.BEARING);
    assert.ok(ratioFrom(2325, CHORISTER.hyd) >= TIER_THRESHOLD_MULTIPLIER.BEARING);
    assert.ok(ratioFrom(2100, SUBMERSIBLE.hyd) >= TIER_THRESHOLD_MULTIPLIER.BEARING, '§4: y 2,100');
    assert.ok(ratioFrom(2100, CHORISTER.hyd) < TIER_THRESHOLD_MULTIPLIER.BEARING);
    assert.equal(
      Number(ratioFrom(750, CHORISTER.hyd).toFixed(2)),
      0.33,
      '§4: 2,125 m out, nothing'
    );
    // §4: what the dome's +25 buys on that one line is the third row at y 2,200
    // instead of at y 2,325 — and the disc reaches the crossing only that far.
    assert.equal(DOME.y - STRUCTURE_AURAS.CANTOR.RADIUS_M, 2200, '§3: 300 m north of the terrace');
    assert.ok(ratioFrom(2200, STRUCTURE_AURAS.CANTOR.HYD_CAP) > ratioFrom(2200, CHORISTER.hyd));
  });

  it('is entered twice over by the dome before anybody moves — §4’s one wrong sentence', () => {
    // A finding against the document rather than against the engine, and the
    // reason it is here rather than in the literal: §4 argues that the cells
    // "can be entered only by a hull that has crossed more than three quarters
    // of that water", and `attend` counts what the observer's *slot* resolved.
    // The dome is on that slot. It is an ear with HYD 80 standing 527 and 631 m
    // from the second and third rows through cut structure, so two of the six
    // are entered on the first pass with nothing having moved, and the count of
    // three costs one row rather than three.
    //
    // The literal transcribes §8's three anyway — the document owns the number
    // — and this pins what it actually asks for, so the day the count or the
    // dome's seat moves, the reason is here rather than in a playthrough.
    const terrain = terrainFor(UPPER_TERRACES);
    const heardByDome = (emitter: { x: number; y: number }): number => {
      const range = Math.hypot(emitter.x - DOME.x, emitter.y - DOME.y);
      return detectionRatio(
        3,
        terrain.pathPropagation(emitter.x, emitter.y, DOME.x, DOME.y),
        range,
        CANTOR.hyd
      );
    };
    const bearing = emitters.filter(
      (emitter) => heardByDome(emitter) >= TIER_THRESHOLD_MULTIPLIER.BEARING
    );
    assert.deepEqual(
      bearing.map((emitter) => emitter.tag),
      ['cell-two', 'cell-three'],
      'the second and third rows, from a structure that cannot cross anything'
    );
    assert.equal(CANTOR.hyd, 80, 'the dome hears, and §4 reasons only about hulls');

    // And measured rather than modelled, because the arithmetic above is only
    // the reason: played out with nobody ordered anywhere, the tally is two of
    // three from the first mission pass, and §9's condition-fired line — "the
    // first moment a hull has gone far enough to hear who did not answer" —
    // lands on that same pass, with no hull having gone anywhere.
    const run = passiveRun();
    assert.deepEqual(
      run.counters.get('the-cells'),
      { done: 2, of: 3 },
      '§4: two of the six rows are entered by the lent instrument, not by a crossing'
    );
    const entered = run.lines.find((line) =>
      line.text.startsWith('Entered: the cells, breathing')
    )!;
    assert.equal(
      entered.tick,
      ECHO_TICK_INTERVAL,
      '§9: the conditional fires on the first pass, not on the first crossing'
    );
    // The count is still not met from the terrace, which is what keeps §8's
    // three an objective rather than a formality: the third row costs a hull.
    assert.equal(
      run.objectives.find((objective) => objective.id === 'the-cells')?.status,
      ObjectiveStatus.Pending,
      '§8: three rows are not entered by standing still'
    );
  });
});

describe('the arrivals, as docs/mission-conclave-attending.md §9 drives them', () => {
  const arrivals = ATTENDING_CONCLAVE.beats.filter((beat) => beat.kind === 'creature');
  const call = ATTENDING_CONCLAVE.beats.find(
    (beat) => beat.kind === 'say' && beat.atTick === T(9, 40) && beat.speaker === 'The stalls'
  )!;
  const resolve = ATTENDING_CONCLAVE.beats.find((beat) => beat.kind === 'resolve')!;

  it('arrives twice, at 10:40 and 16:00, and the sill calls the first sixty seconds out', () => {
    assert.equal(arrivals.length, 2, '§5: two Sounders, and no second navy');
    assert.deepEqual(
      arrivals.map((beat) => beat.atTick),
      [T(10, 40), T(16)]
    );
    for (const beat of arrivals) {
      if (beat.kind !== 'creature') continue;
      assert.equal(beat.species, FaunaSpecies.Sounder);
      assert.equal(beat.loud, true, '§9: the loudest sound in the bible');
      assert.equal(beat.spawnAt?.y, SILL.y, '§9: the same sill, twice');
      assert.equal(beat.spawnAt?.depthM, 2800, '§11: spawned at the terrace’s own floor');
      assert.equal(
        beat.driveTo.depthM,
        2800,
        '§13: driven at 2,800 rather than at the species’ own'
      );
      assert.equal(beat.driveTo.x, beat.spawnAt?.x, '§9: due north, up the axis');
      assert.ok(beat.driveTo.y < beat.spawnAt!.y);
    }
    // §9's two lines, to the metre. The first is what puts the dome 75 m off
    // the transit and therefore what brings it down, and the second is what
    // stops the column's door being blocked by something standing in it — so
    // these four coordinates are the mission and not decoration.
    assert.deepEqual(
      arrivals.map((beat) =>
        beat.kind === 'creature'
          ? [
              beat.spawnAt!.x,
              beat.spawnAt!.y,
              beat.spawnAt!.depthM,
              beat.driveTo.x,
              beat.driveTo.y,
              beat.driveTo.depthM,
            ]
          : []
      ),
      [
        [2025, 3875, 2800, 2025, 2000, 2800],
        [2500, 3875, 2800, 2500, 2250, 2800],
      ],
      "§9: the sill's western side to the head of the crossing, and its middle to the southern edge"
    );
    assert.match(
      call.kind === 'say' ? call.text : '',
      /It is not the return\./,
      '§12: named by what it is not'
    );
    assert.equal(
      (arrivals[0]!.atTick - call.atTick) / SIM.TICK_HZ,
      MISSION.FAILURE_TELEGRAPH_S,
      '§8: the rite’s own sixty seconds, spent on something that is not the return'
    );
    // §9: the telegraph is 240 seconds — the second arrival against the close,
    // four times §10's sixty, and the close is a conclusion besides.
    assert.equal((resolve.atTick - arrivals[1]!.atTick) / SIM.TICK_HZ, 240);
    assert.equal(resolve.kind === 'resolve' ? resolve.conclusion : undefined, true);
    // §9, §12: the second gets no line, from anybody.
    assert.equal(
      ATTENDING_CONCLAVE.beats.filter((beat) => beat.kind === 'say' && beat.atTick === T(16))
        .length,
      0
    );
  });

  it('spawns both a hundred metres below the band the bestiary gives the species', () => {
    // §11, §13: a finding, authored on purpose. The band is a species stat and
    // not a placement rule, and the document pays for the liberty by never
    // explaining either arrival.
    assert.equal(SOUNDER.workingDepthM, 2000);
    assert.equal(SOUNDER.workingDepthM + SOUNDER.depthBandM, 2700, 'bestiary.md §4’s floor');
    for (const beat of arrivals) {
      if (beat.kind !== 'creature') continue;
      assert.equal(beat.spawnAt!.depthM - (SOUNDER.workingDepthM + SOUNDER.depthBandM), 100);
    }
    // §6: and when the commitment lapses the runtime hands back the species'
    // own working depth, so each arrival rises eight hundred metres out of the
    // cohorts' band and comes back down only to 2,700 — the seat, to the metre.
    assert.equal(2800 - SOUNDER.workingDepthM, 800);
    assert.equal(DRIFT.VERTICAL_SPEED_MPS, 12, '§6: at 12 m/s');
    assert.equal(SOUNDER.workingDepthM + SOUNDER.depthBandM, player.units[0]!.depthM);
  });

  it('crosses the Cantorate at 2,800 and stalls against it at the 3,000 §13 rejects', () => {
    // §13's row, run rather than reasoned about: `faunaSystem` moves every
    // creature through `Terrain.resolveStep`, and a step into water the mover's
    // depth does not fit is not taken. Both lines run due north, so there is no
    // x component for the slide to use and a refused step is a stall rather
    // than a detour — which is why the two hundred metres between these two
    // numbers is the difference between a transit and a colossus at a wall.
    const crossed = driveNorth(2800, 40);
    assert.equal(crossed.y, SILL.y - 40 * SOUNDER.speed, '§9: full speed, the whole way');
    assert.ok(crossed.y < TERRACE_FACE_Y, 'and through the terrace');
    const stalled = driveNorth(3000, 40);
    assert.equal(stalled.y, TERRACE_FACE_Y, '§13: stopped against the terrace’s southern face');
    assert.equal(stalled.depthM, 3000, 'and never lifted, because ground does not lift a creature');
  });

  it('reaches the head of the crossing at 11:41.2 and the southern edge at 16:52.8', () => {
    // §9's two no-beat rows, which are facts about arithmetic rather than about
    // the schedule: 30 m/s from the sill, stopping 40 m short of the point the
    // beat named (`pursue`'s own hold). **§9 rounds both up by about a second**
    // — it writes 11:42 and 16:54 — so the assertions below are the arithmetic
    // and the title is the arithmetic, not the table. Nothing downstream turns
    // on the difference: §8's dependent sentence, that the second holds before
    // Korrin closes the calling, is true by 7.2 s rather than by six.
    const first = arrivals[0]!;
    const second = arrivals[1]!;
    assert.ok(first.kind === 'creature' && second.kind === 'creature', 'both are transits');
    const seconds = (beat: typeof first): number =>
      beat.kind === 'creature'
        ? (Math.abs(beat.spawnAt!.y - beat.driveTo.y) - 40) / SOUNDER.speed
        : NaN;
    const arrivesAtS = (beat: typeof first): number =>
      Number((beat.atTick / SIM.TICK_HZ + seconds(beat)).toFixed(1));
    assert.equal(arrivesAtS(first), T(11, 41.2) / SIM.TICK_HZ, '11:41.2, which §9 writes 11:42');
    assert.equal(arrivesAtS(second), T(16, 52.8) / SIM.TICK_HZ, '16:52.8, which §9 writes 16:54');
    // §9, §8: both hold before they are needed — the first for its commitment's
    // last eighteen seconds, the second six before Korrin closes the calling —
    // seven, in fact, which is the same rounding read forward.
    assert.equal(first.untilTick, T(12), '§9: the commitment lapses at 12:00');
    assert.equal(second.untilTick, T(18), '§9: and the second’s at 18:00, where it stands');
    assert.equal(
      Number((T(17) / SIM.TICK_HZ - arrivesAtS(second)).toFixed(1)),
      7.2,
      '§8: it is standing in the crossing before Korrin closes the calling'
    );
  });
});

describe('the water changes under it — §11 and §13, the repaint’s first spend', () => {
  it('names the two benches and never the strip between them', () => {
    const ground = ATTENDING_CONCLAVE.beats.filter((beat) => beat.kind === 'ground');
    assert.equal(ground.length, 2, '§11: one beat per bench, at one tick');
    for (const beat of ground) {
      if (beat.kind !== 'ground') continue;
      assert.equal(beat.atTick, T(11), '§9: 11:00');
      assert.equal(beat.floorM, 2900, '§11: a hundred metres of rubble');
      assert.equal(beat.biome, Biome.AbyssalTrench, '§11: 0.80 becomes 1.60');
      assert.equal(beat.ceilingM, undefined, 'nothing is roofed');
      assert.equal(beat.pressureBonus, undefined, 'and nothing is rated: this is not a furrow');
    }
    assert.deepEqual(
      ground.map((beat) => (beat.kind === 'ground' ? beat.region : '')),
      ['galleries-west', 'galleries-east']
    );
    assert.ok(
      ATTENDING_CONCLAVE.regions.every((region) => region.pressureBonus === undefined),
      '§11: no manufactured habitable water on this chart'
    );
    // §11: the benches are drawn either side of the axis strip, and the strip
    // is the door the column leaves by.
    const west = ATTENDING_CONCLAVE.regions.find((region) => region.id === 'galleries-west')!;
    const east = ATTENDING_CONCLAVE.regions.find((region) => region.id === 'galleries-east')!;
    const axis = ATTENDING_CONCLAVE.regions.find((region) => region.id === 'the-axis')!;
    assert.equal(west.x + west.widthM, axis.x, 'the strip starts where the western bench ends');
    assert.equal(axis.x + axis.widthM, east.x, 'and ends where the eastern one begins');
  });

  it('brings the dome down at about 10:58, and repaints both benches at 11:00', () => {
    // The two halves of §9's middle, run: the fall is geometry — a 181 m chord
    // at 30 m/s and 220 a second against 1,200 hit points — and the ground is a
    // beat. The dome is gone before the beat lands, which is why §11 says the
    // repaint "finds the bench with nothing on it but rubble to raise".
    const offset = Math.abs(SILL.x - DOME.x);
    const reach = SOUNDER.lengthM / 2 + CANTOR.radiusM;
    assert.equal(offset, 75, '§9: the line runs 75 m off the dome');
    assert.equal(reach, 117.5, '§13: a body’s 37.5 plus the target’s radius');
    assert.ok(Math.abs(DOME.depthM - 2800) < reach, '§11: and the reach is vertical too');
    const chord = 2 * Math.sqrt(reach * reach - offset * offset);
    assert.equal(Math.round(chord), 181, '§13: a 181 m chord');
    assert.equal(Number((chord / SOUNDER.speed).toFixed(1)), 6.0, '§13: six seconds at 30 m/s');
    assert.equal(CANTOR.maxHp, 1200, '§13: what a Cantor has to lose');
    assert.equal(
      Math.round((chord / SOUNDER.speed) * SOUNDER.damagePerS),
      1327,
      '§13: 1,327 against 1,200 — the margin is 127, and moving the line spends it'
    );
    assert.ok((chord / SOUNDER.speed) * SOUNDER.damagePerS > CANTOR.maxHp);

    const run = passiveRun();
    assert.ok(run.domeLostAtTick !== null, 'the dome survived the transit');
    const lostAtS = run.domeLostAtTick! / SIM.TICK_HZ;
    assert.ok(
      lostAtS > T(10, 50) / SIM.TICK_HZ && lostAtS < T(11) / SIM.TICK_HZ,
      `dome at ${lostAtS}s`
    );
    assert.ok(
      T(11) / SIM.TICK_HZ - lostAtS < 2,
      '§9: as close as authored geometry and an authored beat can be made to stand'
    );
    // §11, and the row campaign.md §10 has been carrying: the benches are
    // trench now and the strip between them is not.
    const terrain = run.match.world.terrain;
    assert.equal(terrain.floorAt(1500, 3400), 2900, 'the western bench');
    assert.equal(terrain.floorAt(3400, 3400), 2900, 'the eastern bench');
    assert.equal(terrain.floorAt(AXIS.x, 3400), 3400, '§11: the strip keeps its floor');
    // The grid stores propagation as float32, so the comparison is to a
    // tolerance rather than to the constant: what is being asserted is that the
    // benches are trench water now, not that a Float32Array can hold 1.6.
    assert.ok(
      Math.abs(terrain.propagationAt(1500, 3400) - TRENCH_PF) < 1e-6,
      '§11: the shadows go'
    );
    assert.ok(Math.abs(terrain.propagationAt(3400, 3400) - TRENCH_PF) < 1e-6);
    assert.ok(
      Math.abs(terrain.propagationAt(AXIS.x, 3400) - TRENCH_PF) < 1e-6,
      'the strip always was'
    );
    // And the calling runs its length: seated and silent, the muster is met
    // from tick zero and the mission still closes on the resolve beat.
    assert.equal(run.resolvedAtTick, T(20), '§9: the cycle ends at 20:00');
    assert.equal(run.outcome, MissionOutcome.Partial, '§8: the muster, and no column');
  });
});

describe('the objective, as docs/mission-conclave-attending.md §8 counts it', () => {
  it('counts the column and the muster, and reads the cells and the crossing out', () => {
    assert.deepEqual(
      ATTENDING_CONCLAVE.objectives.map((objective) => objective.id),
      ['the-calling', 'the-muster', 'the-cells', 'the-crossing'],
      '§8’s table order, which is also the order the close reads the readings in'
    );
    // §8's own text column. Shown verbatim and never templated
    // (docs/campaign.md §10), so the sentence the player reads is the
    // document's and an edit to either has to move both.
    assert.deepEqual(
      ATTENDING_CONCLAVE.objectives.map((objective) => objective.text),
      [
        'What is assigned descends when the calling closes, and eight of sixteen is a column.',
        'Twelve of sixteen. The Undermarshalcy does not round up.',
        'The calling is put. Who attends it is entered, and who does not.',
        'The stalls are under the terraces. A hull under way between them is the only sound there is.',
      ],
      '§8, verbatim'
    );
    const terminal = ATTENDING_CONCLAVE.objectives.filter(
      (objective) => objective.terminal === true
    );
    assert.deepEqual(
      terminal.map((objective) => objective.id),
      ['the-calling', 'the-muster'],
      '§8: two terminal rows and no keystone'
    );
    for (const objective of terminal) {
      assert.notEqual(objective.keystone, true, '§8: a short column and a whole muster read alike');
      assert.equal(
        objective.reading,
        undefined,
        '§8: Korrin’s three Results are the whole reading'
      );
    }
    assert.deepEqual(byId('the-calling').predicate, {
      kind: 'extract',
      role: 'called',
      region: 'the-axis',
      count: 8,
    });
    assert.deepEqual(byId('the-muster').predicate, { kind: 'survive', role: 'called', count: 12 });
    assert.deepEqual(byId('the-cells').predicate, { kind: 'attend', count: 3 });
    assert.deepEqual(byId('the-crossing').predicate, {
      kind: 'quiet',
      role: 'called',
      ceilingSig: 25,
    });
    for (const id of ['the-cells', 'the-crossing']) {
      assert.notEqual(byId(id).terminal, true, '§8: read out, never ranked');
      assert.ok(byId(id).reading !== undefined, '§8: and both pairs are authored');
    }
    // §8's two bullets, verbatim — the four sentences the close appends under
    // whichever of Korrin's three Results the count earned.
    assert.deepEqual(byId('the-cells').reading, {
      met: 'Entered: the second cohort, in its cells, three rows or more, breathing. Not assigned. The First Cantor was present.',
      unmet:
        'Not entered: the cells. The calling was put and the north terrace did not go far enough across to hear who did not answer it.',
    });
    assert.deepEqual(byId('the-crossing').reading, {
      met: 'The order stands at the close.',
      unmet: 'The crossing was heard the length of the trench, and the debt is written.',
    });
    assert.equal(
      byId('the-crossing').debtText,
      'The called owe the stalls a silence.',
      '§8, §12 — it replaces the objective’s own line while the debt stands'
    );
    assert.equal(byId('the-cells').debtText, undefined, 'one rule reads twice; the others do not');
  });

  it('stands all four rows on the panel from the first tick, and asks for the column at 17:00', () => {
    // §8, §9 (#2641): the order is Korrin's at 17:00, and the row has named that hour since 00:00.
    // The count itself is read at 20:00 (`standing`, #1886), which the test below drives.
    for (const { id, revealAtTick } of ATTENDING_CONCLAVE.objectives)
      assert.equal(revealAtTick, undefined, `§8: ${id} stands from the first tick`);
    const beat = ATTENDING_CONCLAVE.beats.find((candidate) => candidate.atTick === T(17))!;
    assert.match(beat.kind === 'say' ? beat.text : '', /Eight of sixteen is a column\./, '§12');
    const asks = byId('the-calling').states!.find(({ fromTick }) => fromTick === T(17))!;
    assert.match(asks.gloss!, /^Send the 12 Choristers to the axis now and leave them awake/);
    assert.match(
      byId('the-calling').gloss!,
      /^Between T\+17:00 and T\+18:00 send the 12 Choristers/
    );
    assert.deepEqual(
      ATTENDING_CONCLAVE.markers.map(({ id, x, y, radiusM }) => [id, x, y, radiusM]),
      [
        ['axis', AXIS.x, AXIS.y, 375],
        ['south-terrace', 3300, 2650, 125],
      ],
      '§8: two markers'
    );
    assert.deepEqual(
      ATTENDING_CONCLAVE.objectives.map(({ markerId }) => markerId),
      ['axis', undefined, 'south-terrace', undefined]
    );
  });

  it('says the cells’ line on the first row entered, and asks for three', () => {
    // §9's two conditional beats: this one is fired by the tally rather than by the clock, and the
    // other by who is still at home.
    const conditionals = ATTENDING_CONCLAVE.conditionalBeats ?? [];
    assert.equal(conditionals.length, 2, '§9: two condition-fired lines');
    const cells = conditionals.find(({ when }) => when.kind === 'attend')!;
    assert.deepEqual(cells.when, { kind: 'attend', count: 1 });
    assert.equal(cells.kind, 'say');
    assert.equal(cells.choiceGroup, undefined, 'nothing retires it');
  });

  it('counts the column in the axis when the cycle closes, not the one that passed through it', () => {
    // §8 (#1886): `the-calling` is authored `standing`. Latched, a column in
    // the axis on the 17:00 reveal would meet it for good, and one that then
    // climbed out of the axis would still be the column at 20:00.
    const axis = ATTENDING_CONCLAVE.regions.find((r) => r.id === 'the-axis')!;
    let phase = 0;
    const run = runOut((own, match) => {
      if (phase === 0 && match.world.tick >= T(1)) {
        for (const unit of own.units) {
          match.setSilentRunning(PLAYER, unit.id, false);
          match.orderMove(PLAYER, unit.id, AXIS.x + (unit.id % 5) * 50 - 100, AXIS.y, false);
        }
        phase = 1;
      } else if (phase === 1 && match.world.tick >= T(17, 5)) {
        for (const unit of own.units) {
          match.orderMove(PLAYER, unit.id, unit.x, axis.y - 400, false);
        }
        phase = 2;
      }
    });
    assert.equal(run.resolvedAtTick, T(20), '§9: the calling closes when the cycle closes');
    const status = (id: string) => run.objectives.find((o) => o.id === id)!.status;
    assert.equal(status('the-calling'), ObjectiveStatus.Pending, 'the column left the axis');
    assert.equal(status('the-muster'), ObjectiveStatus.Met, 'twelve of sixteen, only elsewhere');
    assert.equal(run.outcome, MissionOutcome.Partial, '§8: the muster, and no column');
    assert.equal(byId('the-calling').standing, true, '§8: read at the close');
  });

  it('runs its length over a column that is already standing in the axis', () => {
    // §9, §13, and the row this mission spends for the second time in the
    // campaign: `the-muster` is met from tick zero — sixteen being at least
    // twelve — so the moment `the-calling` is revealed at 17:00 over a column
    // in the axis, both terminal rows are met on one pass and the court's
    // default rule would resolve there, costing 19:00 and Ossary at 20:00.
    assert.equal(ATTENDING_CONCLAVE.runsItsLength, true);
    let sent = false;
    const run = runOut((own, match) => {
      if (sent || match.world.tick < T(1)) return;
      for (const unit of own.units) {
        match.setSilentRunning(PLAYER, unit.id, false);
        match.orderMove(PLAYER, unit.id, AXIS.x + (unit.id % 5) * 50 - 100, AXIS.y, false);
      }
      sent = true;
    });
    assert.equal(run.resolvedAtTick, T(20), '§9: the calling closes when the cycle closes');
    assert.equal(run.counters.get('the-calling')?.done, 8, '§8: eight of sixteen is a column');
    assert.equal(run.outcome, MissionOutcome.Complete);
    assert.deepEqual(
      run.objectives
        .filter((objective) => objective.status === ObjectiveStatus.Met)
        .map((o) => o.id),
      ['the-calling', 'the-muster', 'the-cells', 'the-crossing']
    );
    // §8's second named row: `quiet` is standing and reads the water at the
    // tick it is asked, so a column that shoved on the way across and is quiet
    // at the close reads met. What carries the history is the debt, and the
    // document would rather it were not fixed.
    assert.equal(
      run.objectives.find((objective) => objective.id === 'the-crossing')?.status,
      ObjectiveStatus.Met,
      '§8: a breach that happened is not a predicate this union has'
    );
    // §8: Ossary's last line is not part of the epilogue string — it is the
    // `say` beat at 20:00, one beat before the resolve on the same tick.
    const last = run.lines[run.lines.length - 1]!;
    assert.equal(last.tick, T(20));
    assert.equal(last.speaker, 'First Cantor Vehl Ossary');
    assert.match(last.text, /^Nothing\. The record notes that the First Cantor was present\.$/);
    // Searched on the whole line and not on its second sentence, which every
    // gap reading carries too: a substring the cells already print would pass
    // this whether Ossary's line were in the count or not.
    assert.ok(!run.epilogue.includes(last.text), '§8: it is in the log, not in the count');
    // §8's stated order for the close: Korrin's Result, then `the-cells`'
    // reading, then `the-crossing`'s, then the six cells' own lines beneath —
    // `objectiveReadings` walks the authored objective list and `transcript`
    // the authored emitter list, so the order is the literal's table order.
    const [result, appended, ...rest] = run.epilogue.split('\n\n');
    assert.equal(result, ATTENDING_CONCLAVE.epilogue[MissionOutcome.Complete]);
    assert.deepEqual(rest, [], 'one reading and one block, and nothing after it');
    const beneath = appended!.split('\n');
    assert.deepEqual(
      beneath.slice(0, 2),
      [byId('the-cells').reading!.met, byId('the-crossing').reading!.met],
      '§8: the cells’ line before the crossing’s'
    );
    assert.equal(beneath.length, 2 + 6, '§8: and the six cells’ own lines under both');
    for (const [index, emitter] of (cells.emitters ?? []).entries()) {
      const line = beneath[2 + index]!;
      assert.ok(
        line === emitter.reading!.entered || line === emitter.reading!.gap,
        `${emitter.tag}: the close entered a line that row does not own`
      );
    }
  });

  it('reads all three of Korrin’s results, in the register, with the readings beneath', () => {
    assert.match(
      ATTENDING_CONCLAVE.epilogue[MissionOutcome.Complete],
      /^The column is at the axis/
    );
    assert.match(ATTENDING_CONCLAVE.epilogue[MissionOutcome.Partial], /^You were sufficient/);
    assert.match(ATTENDING_CONCLAVE.epilogue[MissionOutcome.Lost], /^No column and no muster/);
    assert.match(
      ATTENDING_CONCLAVE.epilogue[MissionOutcome.Lost],
      /not a failure of the called/,
      '§8: it is a calling put at the wrong cycle'
    );
  });
});

describe('what is heard, as docs/mission-conclave-attending.md §7 mixes it', () => {
  it('says nothing crosses three times, in sentences that get shorter', () => {
    const stalls = ATTENDING_CONCLAVE.beats.filter(
      (beat) => beat.kind === 'say' && beat.speaker === 'The stalls' && beat.atTick <= T(14)
    );
    const nothing = stalls.filter(
      (beat) =>
        beat.kind === 'say' && /Nothing (crosses|of the second cohort has crossed)/.test(beat.text)
    );
    assert.deepEqual(
      nothing.map((beat) => beat.atTick),
      [T(2), T(5), T(14)],
      '§7, §9: at 02:00, at 05:00 and at 14:00'
    );
    const lengths = nothing.map((beat) => (beat.kind === 'say' ? beat.text.length : 0));
    assert.ok(lengths[0]! > lengths[1]!, 'the second is shorter than the first');
    assert.equal(
      nothing[2]!.kind === 'say' ? nothing[2]!.text : '',
      'Nothing of the second cohort has crossed. The record notes it.',
      '§12, verbatim — the third, and the mission’s actual thesis'
    );
  });

  it('opens on the formula and closes on a silence entered as a presence', () => {
    // §12: the watch's formula, unchanged and unabridged, spoken over a
    // calling; and Ossary answering a building coming down on his own
    // congregation with the same formula and one substituted noun.
    const ossary = ATTENDING_CONCLAVE.beats.filter(
      (beat) => beat.kind === 'say' && beat.speaker === 'First Cantor Vehl Ossary'
    );
    assert.deepEqual(
      ossary.map((beat) => beat.atTick),
      [0, T(11), T(20)],
      '§9: three times, and the third says nothing'
    );
    assert.equal(
      ossary[0]!.kind === 'say' ? ossary[0]!.text : '',
      'The stalls are open. The cohorts are seated. Nothing is expected of the watch but sufficiency, and sufficiency is not a small thing to be expected of.'
    );
    assert.equal(
      ossary[1]!.kind === 'say' ? ossary[1]!.text : '',
      'The dome is down. The stalls are seated. Nothing is expected of the stalls but sufficiency.',
      '§12: the formula with one noun substituted, for a congregation under rubble'
    );
    // §12: Korrin's one permitted lapse, and it stops one clause short.
    const lapse = ATTENDING_CONCLAVE.beats.find(
      (beat) => beat.kind === 'say' && beat.atTick === T(9, 40) && beat.speaker.includes('Korrin')
    )!;
    assert.match(
      lapse.kind === 'say' ? lapse.text : '',
      /It is not asked what it thinks the thing is\. Nobody is\.$/
    );
  });

  it('sets the sixteen silent at 00:30, one beat per hull and none for the dome', () => {
    const silent = ATTENDING_CONCLAVE.beats.filter((beat) => beat.kind === 'silent');
    assert.equal(silent.length, 16, '§9: one per hull');
    for (const beat of silent) {
      if (beat.kind !== 'silent') continue;
      assert.equal(beat.atTick, T(0, 30), '§9: when the calling is put');
      assert.equal(beat.active, true, '§2: seated under Silent Running');
    }
    assert.deepEqual(
      silent.map((beat) => (beat.kind === 'silent' ? beat.tag : '')).sort(),
      player.units.map((unit) => unit.tag).sort(),
      'every hull and nothing else — a structure has no posture to set'
    );
  });
});

describe('the rows, obeyed as they read — docs/mission-conclave-attending.md §8, §12 (#2641)', () => {
  const ring = (id: string) => ATTENDING_CONCLAVE.markers.find((marker) => marker.id === id)!;

  function day(seed = 6) {
    const match = new Match(missionMapById(ATTENDING_CONCLAVE.mapId)!, {
      mission: ATTENDING_CONCLAVE,
      fauna: false,
      seed,
    });
    let own: EchoSnapshot | undefined;
    const lines: { text: string; tick: number }[] = [];
    const until = (tick: number, done?: () => boolean): void => {
      while (match.world.tick < tick && match.missionOver === null && done?.() !== true) {
        own = match.update(STEP_MS)?.get(PLAYER) ?? own;
        for (const { text } of match.takeMissionLines())
          lines.push({ text, tick: match.world.tick });
      }
    };
    until(ECHO_TICK_INTERVAL * 5);
    const of = (kind: UnitKind) => own!.units.filter((unit) => unit.kind === kind);
    /** A click on the ground there, as the shell sends it: the floor, and no deeper than 3,000 m. */
    const send = (hulls: readonly { id: number }[], x: number, y: number): void => {
      const depthM = Math.min(match.world.terrain.floorAt(x, y), 3000);
      match.orderMoves(
        PLAYER,
        hulls.map(({ id }) => id),
        x,
        y,
        false,
        depthM
      );
    };
    const sendTo = (hulls: readonly { id: number }[], id: string, turn = 0, out = 0): void => {
      const { x, y, radiusM } = ring(id);
      send(hulls, x + Math.cos(turn) * out * radiusM, y + Math.sin(turn) * out * radiusM);
    };
    return {
      match,
      until,
      send,
      sendTo,
      lines,
      units: () => own!.units,
      contacts: () => own!.contacts,
      choristers: () => of(UnitKind.Chorister),
      subs: () => of(UnitKind.AbyssalSubmersible),
      row: (id: string) => match.missionView!.objectives.find((o) => o.id === id)!,
    };
  }
  type Day = ReturnType<typeof day>;
  const gloss = (d: Day, id: string): string => d.row(id).gloss!;
  const inside = (d: Day): number =>
    d.match.missionOver!.objectives.find(({ id }) => id === 'the-calling')!.progress!.done;

  it('brings a column of eight to the axis from any second of its hour, by any click in the ring', () => {
    for (const [start, turn, out] of [
      [T(17, 1), 0, 0],
      [T(17, 20), 1, 0.95],
      [T(17, 38), 3, 0.95],
      [T(17, 59), 5, 0.95],
    ] as const) {
      const d = day();
      d.until(start);
      // From 17:40 the line sends the four as well. The twelve alone are in time to 18:00, as the
      // line of the seventeen minutes before says.
      assert.match(gloss(d, 'the-calling'), start < T(17, 40) ? THE_TWELVE : EVERY_HULL);
      d.sendTo(d.choristers(), 'axis', turn, out);
      d.until(T(19, 59));
      assert.match(
        gloss(d, 'the-calling'),
        /^At least 8 hulls are inside the axis: keep them there until/
      );
      d.until(T(20, 1));
      assert.ok(inside(d) >= 8, `${inside(d)} inside, from ${start / SIM.TICK_HZ} s`);
      assert.equal(d.match.missionOver?.outcome, MissionOutcome.Complete);
      assert.equal(d.units().length, 16);
    }
  });

  it('says awake because a silent column of the same start is not there when it is counted', () => {
    // A first player keeps every row: read for twenty seconds, sent, and silent again after the dive.
    const d = day();
    d.until(T(17, 20));
    d.sendTo(d.choristers(), 'axis');
    d.until(T(17, 40));
    for (const { id } of d.choristers()) d.match.setSilentRunning(PLAYER, id, true);
    d.until(T(20, 1));
    assert.ok(inside(d) < 8, `the premise: ${inside(d)} were inside`);
    assert.equal(d.match.missionOver?.outcome, MissionOutcome.Partial);
  });

  const TOO_LATE =
    /^It is too late to leave the north terrace: send every hull that has left it on to the axis/;
  const EVERY_HULL =
    /^Send every hull to the axis now, in one group and awake, though the 4 Submersibles go over SIG 25/;
  const THE_TWELVE = /^Send the 12 Choristers to the axis now and leave them awake/;
  const AFLOAT = /^Keep at least 12 of your 16 hulls afloat\.$/;
  const SILENT_FOUR = /^Send all that has crossed .*, and keep the 4 Submersibles silent/;

  it('says that it is too late when it is, and not before, and to nobody on the way', () => {
    const gone = day();
    gone.until(T(17, 20));
    gone.sendTo(gone.choristers(), 'axis');
    for (const at of [T(17, 50), T(18, 40)]) {
      gone.until(at);
      assert.match(gloss(gone, 'the-calling'), THE_TWELVE, 'the twelve are on their way');
      assert.match(gloss(gone, 'the-muster'), SILENT_FOUR);
      assert.ok(!gone.lines.some(({ text }) => /all of it/.test(text)), 'nor is anybody called');
    }

    // It said so from 18:00 to who had sent nobody, and a click on all of them won until 18:05.
    const d = day();
    d.until(T(17, 39));
    assert.match(gloss(d, 'the-calling'), THE_TWELVE);
    d.until(T(18, 5));
    assert.match(gloss(d, 'the-calling'), EVERY_HULL);
    d.sendTo(d.units(), 'axis');
    d.until(T(20, 1));
    assert.ok(inside(d) >= 8, `${inside(d)} were inside`);
    assert.equal(d.match.missionOver?.outcome, MissionOutcome.Complete);

    const late = day();
    late.until(T(18, 11));
    assert.match(gloss(late, 'the-calling'), TOO_LATE);
    late.sendTo(late.units(), 'axis');
    late.until(T(20, 1));
    assert.ok(inside(late) < 8, `and it is: ${inside(late)} were inside`);

    // By the Choristers at home, and not by the hulls: with the four in the axis since 05:00 it asked
    // for the twelve to 18:35, and five were inside.
    const four = day();
    four.until(T(5));
    four.sendTo(four.subs(), 'axis');
    four.until(T(18, 11));
    assert.match(gloss(four, 'the-calling'), TOO_LATE);
    four.sendTo(four.choristers(), 'axis');
    four.until(T(20, 1));
    assert.ok(inside(four) < 8, `and it is: ${inside(four)} were inside`);
  });

  it('lets the order give way to the column once the calling closes, debt or none', () => {
    const d = day();
    d.until(T(16, 59));
    assert.match(gloss(d, 'the-crossing'), /^Keep every hull at SIG 25 or less/);
    d.until(T(17, 2));
    const first =
      /^From T\+17:00 the way to the axis comes before SIG 25: leave awake whoever is on it/;
    assert.match(gloss(d, 'the-crossing'), first);
    d.sendTo(d.choristers(), 'axis');
    d.until(T(17, 12));
    assert.ok(d.match.missionView!.debtS > 0, 'the premise: the dive owes');
    assert.match(gloss(d, 'the-crossing'), first, 'and nobody is asked to lie silent for it');
    // Before that hour a debt reads as it did.
    const early = day();
    early.until(T(3));
    early.sendTo(early.choristers().slice(0, 1), 'axis');
    early.until(T(3, 10));
    assert.match(gloss(early, 'the-crossing'), /^A hull went over SIG 25\. What is owed runs down/);
  });

  it('goes on asking for every hull once it has, and turns nobody round on the way', () => {
    // As the last Chorister left the terrace, row two asked for the four to lie silent again. Both
    // rows obeyed, each time either of them changed, and ten seconds after: ten days of forty short.
    for (const boxed of [0, 2, 5]) {
      const d = day();
      d.until(T(17, 15));
      if (boxed > 0) d.sendTo(d.choristers().slice(0, boxed), 'axis', 1, 0.5);
      const read: Record<string, string> = {};
      const due: [number, () => void][] = [];
      const changes: string[] = [];
      while (d.match.world.tick < T(20, 1) && d.match.missionOver === null) {
        d.until(d.match.world.tick + ECHO_TICK_INTERVAL);
        for (const id of ['the-calling', 'the-muster']) {
          const line = gloss(d, id);
          if (read[id] === undefined || d.match.world.tick < T(17, 40)) read[id] = line;
          if (read[id] === line) continue;
          read[id] = line;
          changes.push(line);
          due.push([
            d.match.world.tick + 20 * SIM.TICK_HZ,
            () => {
              if (EVERY_HULL.test(line)) d.sendTo(d.units(), 'axis', 2, 0.6);
              if (THE_TWELVE.test(line)) d.sendTo(d.choristers(), 'axis', 2, 0.6);
              if (!SILENT_FOUR.test(line)) return;
              for (const { id: eid } of d.subs()) d.match.setSilentRunning(PLAYER, eid, true);
            },
          ]);
        }
        while (due[0] !== undefined && due[0][0] <= d.match.world.tick) due.shift()![1]();
      }
      assert.equal(d.match.missionOver?.outcome, MissionOutcome.Complete, `${boxed} boxed`);
      const asked = changes.filter((line) => THE_TWELVE.test(line) || SILENT_FOUR.test(line));
      assert.deepEqual(asked, [], `${boxed} boxed: the rows turned back`);
    }
  });

  it('asks for every hull while a Chorister is still at home, and one click wins from any state', () => {
    // It asked for the twelve, or for the four, by how many of the sixteen were at home. So it was
    // wrong wherever one of them was neither at home nor on its way.
    const box = (d: Day, many: number): void => {
      d.until(T(17, 20));
      d.sendTo(
        d
          .choristers()
          .filter(({ y }) => y < 750)
          .slice(0, many),
        'axis',
        2,
        0.5
      );
    };
    const lose = (d: Day): void => void (Health.hp[d.subs()[1]!.id] = 0);
    const states: readonly (readonly [string, (d: Day) => void, number])[] = [
      ['four of the twelve are away', (d) => box(d, 4), T(18, 34)],
      ['seven are', (d) => box(d, 7), T(18, 20)],
      [
        'four are, and the Submersibles lie on the trench’s bed',
        (d) => {
          d.until(T(5));
          d.send(d.subs(), 2500, 1500);
          box(d, 4);
        },
        T(18, 30),
      ],
      [
        'one lies on the south terrace, and seven are away',
        (d) => {
          d.until(T(1));
          d.sendTo(d.choristers().slice(0, 1), 'south-terrace');
          box(d, 7);
        },
        T(18, 30),
      ],
      [
        'a Submersible is lost, and seven are away',
        (d) => {
          d.until(T(12));
          lose(d);
          box(d, 7);
        },
        T(18, 30),
      ],
      [
        'eight left at 17:57',
        (d) => {
          d.until(T(17, 57));
          d.sendTo(d.choristers().slice(4), 'axis', 3, 0.5);
        },
        T(18, 30),
      ],
      [
        'three Submersibles are at the axis and the fourth is lost',
        (d) => {
          d.until(T(5));
          d.sendTo(d.subs(), 'axis');
          d.until(T(12));
          lose(d);
        },
        T(18, 2),
      ],
    ];
    for (const [name, before, at] of states) {
      const d = day();
      before(d);
      d.until(T(17, 46));
      assert.match(gloss(d, 'the-calling'), EVERY_HULL, name);
      d.until(at);
      assert.match(gloss(d, 'the-calling'), EVERY_HULL, `${name}, at the click`);
      assert.match(gloss(d, 'the-muster'), AFLOAT, `${name}: and nobody is to lie silent`);
      const afloat = d.units().length;
      d.sendTo(d.units(), 'axis', 4, 0.5);
      d.until(T(20, 1));
      assert.ok(inside(d) >= 8, `${name}: ${inside(d)} were inside`);
      assert.equal(d.match.missionOver?.outcome, MissionOutcome.Complete, name);
      assert.equal(d.units().length, afloat, `${name}: nobody is lost on the way`);
    }
    const late = day();
    late.until(T(17, 20));
    late.sendTo(late.choristers().slice(0, 4), 'axis');
    late.until(T(18, 36));
    assert.match(gloss(late, 'the-calling'), TOO_LATE);
  });

  it('lets a column that goes early stay, and nothing that comes up the trench reaches it', () => {
    for (const silent of [true, false]) {
      const d = day();
      d.until(T(0, 40));
      d.sendTo(d.units(), 'axis', 1, 0.9);
      d.until(T(4));
      for (const { id } of d.units()) d.match.setSilentRunning(PLAYER, id, silent);
      d.until(T(5));
      assert.match(
        gloss(d, 'the-calling'),
        /^At least 8 hulls are inside the axis: keep them there until/
      );
      d.until(T(20, 1));
      assert.equal(d.match.missionOver?.outcome, MissionOutcome.Complete);
      assert.equal(d.units().length, 16, silent ? 'silent' : 'awake');
    }
  });

  it('sends away in one group whatever lies across, and loses nobody of it', () => {
    const d = day();
    d.until(T(9, 39));
    assert.match(gloss(d, 'the-muster'), /^Keep at least 12 of your 16 hulls afloat\.$/);
    d.until(T(9, 41));
    assert.match(
      gloss(d, 'the-muster'),
      /^Send all that has crossed to the axis in one group, and keep the 4 Submersibles silent: what/
    );
    d.until(T(20, 1));
    assert.equal(d.subs().length, 4, 'and who has not crossed is in nobody’s way');

    // All sixteen across early, which is the slip the line is for, and then as it reads.
    for (const seed of [1, 2, 3]) {
      const across = day(seed);
      across.until(T(3));
      across.send(across.units(), 2300 + 90 * seed, 2700);
      across.until(T(9, 52));
      across.sendTo(across.units(), 'axis', seed, 0.5);
      across.until(T(11, 30));
      for (const { id } of across.subs()) across.match.setSilentRunning(PLAYER, id, true);
      across.until(T(20, 1));
      assert.equal(across.units().length, 16, `seed ${seed}`);
      assert.equal(across.match.missionOver?.outcome, MissionOutcome.Complete);
    }

    // The control: silent, in the way of the second, which nobody announces.
    const south = day();
    south.until(T(0, 40));
    south.send(south.subs(), 2500, 2650);
    south.until(T(4));
    for (const { id } of south.subs()) south.match.setSilentRunning(PLAYER, id, true);
    south.until(T(17));
    assert.ok(south.subs().length < 4, 'the premise: nothing was crushed');
    assert.equal(south.choristers().length, 12);
  });

  it('has the third cell from one Chorister, by any click in the south terrace’s ring', () => {
    for (const turn of [0, 2, 4]) {
      const d = day();
      d.until(T(0, 45));
      assert.equal(d.row('the-cells').progress!.done, 2, 'the dome has two');
      d.sendTo([d.choristers()[turn * 2]!], 'south-terrace', turn, 0.95);
      d.until(T(2), () => d.row('the-cells').status === ObjectiveStatus.Met);
      assert.equal(d.row('the-cells').status, ObjectiveStatus.Met, `by ${turn}`);
      // Left there awake, it fires at nothing: under either arrival's line it broke the order.
      d.until(T(3));
      let loudest = 0;
      while (d.match.world.tick < T(16, 59)) {
        d.until(d.match.world.tick + ECHO_TICK_INTERVAL);
        loudest = Math.max(loudest, ...d.units().map(({ sig }) => sig));
      }
      assert.ok(loudest <= 25, `SIG ${loudest}, by ${turn}`);
    }
  });

  it('says that the sixteen are silent in the second they go silent', () => {
    const d = day();
    d.until(T(0, 29));
    assert.ok(
      d.units().every(({ silentRunning }) => !silentRunning),
      'the premise'
    );
    d.until(T(0, 31));
    assert.ok(d.units().every(({ silentRunning }) => silentRunning));
    assert.ok(
      d.lines.some(({ text, tick }) => /and they are silent/.test(text) && tick >= T(0, 30))
    );
  });

  it('has hulls sent at a cell go to it and hold their fire, and calls it by its row', () => {
    // The two first playthroughs that crossed: a right click on the cell the row sends to is an
    // attack order, and four Submersibles stopped 600 m off and opened fire on the second cohort.
    const d = day();
    const cell = cells.emitters!.find(({ tag }) => tag === 'cell-three')!;
    d.until(T(0, 35));
    const heard = d.contacts().find(({ x, y }) => Math.hypot(x - cell.x, y - cell.y) < 400)!;
    assert.equal(heard.tier, ResolutionTier.Bearing);
    assert.equal(heard.place, undefined, 'and at Bearing nothing says whose it is');
    for (const { id } of d.units()) d.match.orderAttackContact(PLAYER, id, heard.id);
    let loudest = 0;
    while (d.match.world.tick < T(3)) {
      d.until(d.match.world.tick + ECHO_TICK_INTERVAL);
      loudest = Math.max(loudest, ...d.units().map(({ sig }) => sig));
    }
    assert.ok(loudest < 30, `a silent column went there on a level order and read SIG ${loudest}`);
    // Past where their guns would have stopped them, which is 600 m off.
    for (const { x, y } of d.subs()) {
      const offM = Math.round(Math.hypot(x - cell.x, y - cell.y));
      assert.ok(offM < 500, `one lies ${offM} m off`);
    }
    const named = d.contacts().filter(({ place }) => place !== undefined);
    assert.ok(named.some(({ place }) => place === 'Cells, third row'));
    const sounds = defineQuery([StaticEmitter, Health])(d.match.world);
    assert.deepEqual(
      [...sounds].map((eid) => Health.hp[eid]),
      [5000, 5000, 5000, 5000, 5000, 5000]
    );
  });

  it('goes to a cell from any posture as the hull would go anywhere, and stays there', () => {
    // invariants row 93, "the hull goes to where the sound was shown". The order set a course and
    // nothing else: one on an attack-move turned round at the cell and went on to where that had
    // been bound, one on hold left its post, and one in the trench pressed on the terrace's face at
    // SIG 28 until the close.
    const cell = cells.emitters!.find(({ tag }) => tag === 'cell-three')!;
    const sentAt = (before: (d: Day, id: number) => void, queued = false) => {
      const d = day();
      d.until(T(0, 40));
      const { id } = d.subs()[1]!;
      before(d, id);
      const from = { ...d.units().find((unit) => unit.id === id)! };
      const heard = d.contacts().find(({ x, y }) => Math.hypot(x - cell.x, y - cell.y) < 400)!;
      assert.equal(heard.tier, ResolutionTier.Bearing, 'the premise: nothing says whose it is');
      d.match.orderAttackContact(PLAYER, id, heard.id, queued);
      d.until(d.match.world.tick + T(2, 30));
      const at = d.units().find((unit) => unit.id === id)!;
      return {
        at,
        offM: Math.hypot(at.x - heard.x, at.y - heard.y),
        movedM: Math.hypot(at.x - from.x, at.y - from.y),
      };
    };
    const engaged = sentAt((d, id) => {
      d.match.orderAttackMove(PLAYER, id, 3600, 600, false, 2700);
      d.until(d.match.world.tick + T(0, 8));
    });
    assert.ok(engaged.offM <= 10, `off an attack-move it ended ${engaged.offM.toFixed(0)} m off`);
    for (const queued of [false, true]) {
      const held = sentAt((d, id) => d.match.orderHold(PLAYER, id, true), queued);
      assert.ok(
        held.at.holding && held.movedM <= 10,
        `on hold it went ${held.movedM.toFixed(0)} m`
      );
    }
    for (const queued of [false, true]) {
      const deep = sentAt((d, id) => {
        d.send([{ id }], 2238, 1500);
        d.until(d.match.world.tick + T(1, 50));
        assert.ok(d.units().find((unit) => unit.id === id)!.depth > 2950, 'the premise');
      }, queued);
      assert.ok(deep.offM <= 10, `out of the trench it ended ${deep.offM.toFixed(0)} m off`);
      assert.ok(deep.at.sig < 28, `and lies there at SIG ${deep.at.sig}`);
    }
    // On its way down it is above that ground yet, and bound under it: read by where it was, it dived
    // on and pressed on the face. Sent to the axis and called to a cell, 9 to 11 of sixteen did.
    for (const afterS of [4, 5, 10]) {
      const diving = sentAt((d, id) => {
        d.send([{ id }], 2238, 1500);
        d.until(d.match.world.tick + T(0, afterS));
      });
      const when = `called back ${afterS} s into its dive`;
      assert.ok(diving.offM <= 10, `${when} it ended ${diving.offM.toFixed(0)} m off`);
      assert.ok(diving.at.sig < 28, `${when} it lies there at SIG ${diving.at.sig}`);
    }
    // And one on its way up from there keeps the depth it is bound for.
    const rising = sentAt((d, id) => {
      d.send([{ id }], 2238, 1500);
      d.until(d.match.world.tick + T(1, 50));
      d.match.orderDepth(PLAYER, id, 600);
      d.until(d.match.world.tick + T(0, 10));
    });
    assert.ok(rising.offM <= 10, `on its way up it ended ${rising.offM.toFixed(0)} m off`);
    assert.ok(Math.abs(rising.at.depth - 600) <= 10, `at ${rising.at.depth.toFixed(0)} m`);
  });
});
